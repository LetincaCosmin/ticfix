import {reserveWelcome,benefitNotice,newBookingAccess,NEW_BOOKINGS_UNAVAILABLE} from './welcome-benefit';
import {recordBillingEvent,ensureFinancialAccess} from './billing-ledger';
import type { Prisma, PrismaClient, Booking } from '@prisma/client';
import { z } from 'zod';
import { calculateSlots, localParts, validDate } from './availability';
import { requireLocationMember, requireRole } from './permissions';
import {deliverNotification} from './notification-service';
import { DomainError } from './errors';
import {isPostgresClient} from './database-kind';
import {calendarMonth} from '../lib/calendar';

type Tx = Prisma.TransactionClient;
const id = z.string().min(1).max(100);
const date = z.string().refine(validDate, 'Data este invalidă.');
const instant = z.string().datetime();
export const availabilityInput = z.object({ locationId:id, serviceId:id, date, excludeBookingId:id.optional() }).strict();
const createInput = z.object({ locationId:id, serviceId:id, startsAt:instant, idempotencyKey:z.string().uuid(), clientName:z.string().trim().min(2).max(100).optional(), clientPhone:z.string().trim().max(30).optional(), internalNotes:z.string().trim().max(2000).optional() }).strict();
const changeInput = z.object({ bookingId:id, action:z.enum(['cancel','reschedule','complete','no-show']), startsAt:instant.optional(), reason:z.string().trim().max(1000).default('') }).strict();
// better-sqlite3 is synchronous: avoid one local connection blocking the event
// loop while another local transaction is awaiting its next statement.
let writeQueue:Promise<unknown>=Promise.resolve();

export class BookingService {
  private db: PrismaClient;
  private clock: () => Date;
  constructor(db:PrismaClient, clock:()=>Date = () => new Date()) { this.db=db; this.clock=clock; }

  /** First UPDATE holds the location row lock until commit on PostgreSQL.
   * READ COMMITTED reads availability after the lock, including the previous commit.
   * SQLite retains its first-write lock and local queue solely for isolated tests.
   * Every booking/calendar/service/capacity mutation shares this resource lock. */
  async transaction<T>(locationId:string, work:(tx:Tx)=>Promise<T>):Promise<T> {
    if(isPostgresClient(this.db))return this.lockedTransaction(locationId,work);
    const previous=writeQueue;
    let release!:()=>void;
    writeQueue=new Promise<void>(resolve=>{release=resolve;});
    await previous;
    try { return await this.lockedTransaction(locationId,work); } finally { release(); }
  }
  private async lockedTransaction<T>(locationId:string,work:(tx:Tx)=>Promise<T>):Promise<T> {
    for (let attempt=0;;attempt++) {
      try { return await this.db.$transaction(async tx => {
        await tx.businessLocation.update({ where:{id:locationId}, data:{calendarVersion:{increment:1}} });
        return work(tx);
      }, {maxWait:10_000,timeout:20_000,...(isPostgresClient(this.db)?{isolationLevel:'ReadCommitted' as const}:{})}); }
      catch (error) {
        const message = String(error);
        if (attempt>=3 || !/SQLITE_BUSY|database is locked|write conflict|P2034|P2028|P1008|40001|40P01|deadlock|timed out/i.test(message)) throw error;
        await new Promise(resolve => setTimeout(resolve, 30*(attempt+1)));
      }
    }
  }

  async slots(input:unknown, actorId?:string) {
    const data=availabilityInput.parse(input);
    let snapshot: Booking | undefined;
    if(data.excludeBookingId) {
      if(!actorId) throw new DomainError('FORBIDDEN','Autentificare necesară.');
      const booking=await this.db.booking.findUnique({where:{id:data.excludeBookingId}});
      if(!booking || booking.locationId!==data.locationId || booking.serviceId!==data.serviceId) throw new DomainError('NOT_FOUND','Programare inexistentă.');
      await this.authorize(this.db,actorId,booking);
      snapshot=booking;
    }
    return this.available(this.db,data,snapshot);
  }

  async month(input:unknown){
    const data=z.object({locationId:id,serviceId:id,month:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)}).strict().parse(input);
    const location=await this.db.businessLocation.findUnique({where:{id:data.locationId}});
    if(!location)throw new DomainError('NOT_FOUND','Locație inexistentă.');
    const today=localParts(+this.clock(),location.timeZone).date;
    const days:Record<string,boolean>={};
    // Use the same availability engine, never a second implementation of rules.
    for(const date of calendarMonth(data.month).days){
      if(date<today||Date.parse(date)-+this.clock()>365*86_400_000){days[date]=false;continue;}
      days[date]=(await this.slots({locationId:data.locationId,serviceId:data.serviceId,date})).slots.length>0;
    }
    return {days,today,timeZone:location.timeZone};
  }

  private async available(tx:Tx, data:z.infer<typeof availabilityInput>, snapshot?:Booking) {
    const location=await tx.businessLocation.findUnique({where:{id:data.locationId},include:{business:true,schedules:{include:{breaks:true}},services:{where:{id:data.serviceId},include:{category:true}}}});
    const service=location?.services[0];
    if(!location || !location.active || location.business.status!=='APPROVED' || !location.business.published || !service?.active||!service.category.active||!service.category.beautyAllowed) throw new DomainError('NOT_FOUND','Serviciul nu este disponibil pentru rezervări.');
    if(!snapshot&&!await newBookingAccess(tx,location.business,location.fiscalProfileId))throw new DomainError('INVALID_STATE',NEW_BOOKINGS_UNAVAILABLE);
    if(!snapshot){try{await ensureFinancialAccess(tx,location.businessId,this.clock());}catch{throw new DomainError('INVALID_STATE',NEW_BOOKINGS_UNAVAILABLE);}}
    const now=this.clock();
    if(Math.abs(Date.parse(data.date)-now.getTime())>366*86_400_000) throw new DomainError('INVALID_STATE','Alege o dată în următoarele 12 luni.');
    const start=new Date(Date.parse(data.date)-86_400_000), end=new Date(Date.parse(data.date)+2*86_400_000);
    const [blocks,bookings]=await Promise.all([
      tx.calendarBlock.findMany({where:{locationId:location.id,startsAt:{lt:end},endsAt:{gt:start}}}),
      tx.booking.findMany({where:{locationId:location.id,id:data.excludeBookingId?{not:data.excludeBookingId}:undefined,status:{in:['CONFIRMED','COMPLETED','NO_SHOW']},occupiedStartsAt:{lt:end},occupiedEndsAt:{gt:start}}})
    ]);
    const slots=calculateSlots({date:data.date,timeZone:location.timeZone,now:now.getTime(),step:location.slotStepMinutes,capacity:location.capacity,schedule:location.schedules.find(s=>s.dayOfWeek===new Date(data.date).getUTCDay()),duration:snapshot?.durationMinutes??service.durationMinutes,before:snapshot?.bufferBeforeMinutes??service.bufferBeforeMinutes,after:snapshot?.bufferAfterMinutes??service.bufferAfterMinutes,blocks:blocks.map(b=>({start:+b.startsAt,end:+b.endsAt})),bookings:bookings.map(b=>({start:+b.occupiedStartsAt,end:+b.occupiedEndsAt}))});
    return {slots,timeZone:location.timeZone,service,location};
  }

  async create(actorId:string,input:unknown,manual=false) {
    const data=createInput.parse(input);
    if(!manual && (data.clientName || data.clientPhone || data.internalNotes)) throw new DomainError('FORBIDDEN','Datele clientului provin din sesiune.');
    return this.transaction(data.locationId,async tx=>{
      if(manual) await requireLocationMember(tx,actorId,data.locationId); else await requireRole(tx,actorId,'CLIENT');
      const existing=await tx.booking.findUnique({where:{createdById_idempotencyKey:{createdById:actorId,idempotencyKey:data.idempotencyKey}}});
      if(existing) {
        if(existing.locationId!==data.locationId || existing.serviceId!==data.serviceId || existing.startsAt.toISOString()!==data.startsAt) throw new DomainError('CONFLICT','Cheia de confirmare a fost deja utilizată.');
        return existing;
      }
      if(await tx.booking.count({where:{createdById:actorId,createdAt:{gte:new Date(+this.clock()-60000)}}})>=50)throw new DomainError('INVALID_STATE','Prea multe programări într-un interval scurt. Încearcă din nou peste un minut.');
      const actor=await tx.user.findUniqueOrThrow({where:{id:actorId}});
      const branch=await tx.businessLocation.findUniqueOrThrow({where:{id:data.locationId}});
      
      if(manual && !data.clientName) throw new DomainError('INVALID_STATE','Completează numele clientului.');
      const location=await tx.businessLocation.findUniqueOrThrow({where:{id:data.locationId}});
      const result=await this.available(tx,{locationId:data.locationId,serviceId:data.serviceId,date:localParts(Date.parse(data.startsAt),location.timeZone).date});
      const slot=result.slots.find(s=>s.startsAt===data.startsAt);
      if(!slot) throw new DomainError('CONFLICT','Intervalul nu mai este disponibil. Alege altă oră.');
      const welcomeReserved=await reserveWelcome(tx,branch.businessId,branch.fiscalProfileId);
      try{await ensureFinancialAccess(tx,branch.businessId,this.clock());}catch{throw new DomainError('INVALID_STATE',NEW_BOOKINGS_UNAVAILABLE);}
      const s=result.service;
      const booking=await tx.booking.create({data:{welcomeReserved,createdAt:this.clock(),locationId:data.locationId,serviceId:s.id,clientId:manual?null:actorId,createdById:actorId,clientName:manual?data.clientName!:actor.name,clientPhone:manual?data.clientPhone:actor.phone,source:manual?'MANUAL':'ONLINE',internalNotes:manual?data.internalNotes??'':'',startsAt:new Date(slot.startsAt),endsAt:new Date(slot.endsAt),occupiedStartsAt:new Date(Date.parse(slot.startsAt)-s.bufferBeforeMinutes*60_000),occupiedEndsAt:new Date(Date.parse(slot.endsAt)+s.bufferAfterMinutes*60_000),serviceNameSnapshot:s.name,durationMinutes:s.durationMinutes,bufferBeforeMinutes:s.bufferBeforeMinutes,bufferAfterMinutes:s.bufferAfterMinutes,priceBani:s.priceBani,currency:s.currency,idempotencyKey:data.idempotencyKey,isTestData:actor.isTestIdentity || result.location.business.isTestData}});
      await this.record(tx,booking,actorId,'CREATED',null,'Rezervare confirmată');
      await benefitNotice(tx,branch.businessId);
      return booking;
    });
  }

  private async authorize(tx:Tx,actorId:string,booking:Booking) {
    if(booking.clientId===actorId) { await requireRole(tx,actorId,'CLIENT'); return 'CLIENT' as const; }
    await requireLocationMember(tx,actorId,booking.locationId); return 'PROVIDER' as const;
  }

  async change(actorId:string,input:unknown) {
    const data=changeInput.parse(input);
    const initial=await this.db.booking.findUnique({where:{id:data.bookingId}});
    if(!initial) throw new DomainError('NOT_FOUND','Programare inexistentă.');
    return this.transaction(initial.locationId,async tx=>{
      const old=await tx.booking.findUniqueOrThrow({where:{id:data.bookingId}});
      const role=await this.authorize(tx,actorId,old), now=this.clock();
      if(role==='PROVIDER' && !data.reason.trim())throw new DomainError('INVALID_STATE','Completează motivul intervenției.');
      if(role==='CLIENT' && (data.action!=='cancel' && data.action!=='reschedule')) throw new DomainError('FORBIDDEN','Acțiune nepermisă.');
      if(data.action==='cancel'&&old.status===(role==='CLIENT'?'CANCELLED_BY_CLIENT':'CANCELLED_BY_PROVIDER'))return old;
      if(data.action==='reschedule'&&old.status==='CONFIRMED'&&data.startsAt===old.startsAt.toISOString())return old;
      if(role==='PROVIDER'&&((data.action==='complete'&&old.status==='COMPLETED')||(data.action==='no-show'&&old.status==='NO_SHOW')))return old;
      if(role==='CLIENT' && +old.startsAt-+now<24*60*60_000) throw new DomainError('INVALID_STATE','Modificările sunt permise cu minimum 24 de ore înainte. Contactează furnizorul.');
      if(data.action==='reschedule' || data.action==='cancel') {
        if(old.status!=='CONFIRMED') throw new DomainError('INVALID_STATE','Doar o programare confirmată poate fi modificată.');
      } else {
        if(+old.endsAt>+now || !['CONFIRMED','COMPLETED','NO_SHOW'].includes(old.status) || !data.reason.trim()) throw new DomainError('INVALID_STATE','Corecția necesită o programare încheiată și un motiv.');
      }
      let update:Prisma.BookingUpdateInput;
      if(data.action==='reschedule') {
        if(!data.startsAt) throw new DomainError('INVALID_STATE','Alege o oră nouă.');
        const location=await tx.businessLocation.findUniqueOrThrow({where:{id:old.locationId}});
        const result=await this.available(tx,{locationId:old.locationId,serviceId:old.serviceId,date:localParts(Date.parse(data.startsAt),location.timeZone).date,excludeBookingId:old.id},old);
        const slot=result.slots.find(s=>s.startsAt===data.startsAt);
        if(!slot) throw new DomainError('CONFLICT','Intervalul nu mai este disponibil.');
        update={startsAt:new Date(slot.startsAt),endsAt:new Date(slot.endsAt),occupiedStartsAt:new Date(Date.parse(slot.startsAt)-old.bufferBeforeMinutes*60_000),occupiedEndsAt:new Date(Date.parse(slot.endsAt)+old.bufferAfterMinutes*60_000)};
      } else update={status:data.action==='cancel'?(role==='CLIENT'?'CANCELLED_BY_CLIENT':'CANCELLED_BY_PROVIDER'):data.action==='complete'?'COMPLETED':'NO_SHOW'};
      const booking=await tx.booking.update({where:{id:old.id},data:update});
      await this.record(tx,booking,actorId,data.action==='reschedule'?'RESCHEDULED':data.action==='cancel'?'CANCELLED':data.action==='complete'?'COMPLETED':'NO_SHOW',old,data.reason,now);
      return booking;
    });
  }

  private async record(tx:Tx,b:Booking,actorId:string,action:'CREATED'|'RESCHEDULED'|'CANCELLED'|'COMPLETED'|'NO_SHOW',old:Booking|null,reason:string,occurredAt=this.clock()) {
    const history=await tx.bookingStatusHistory.create({data:{createdAt:occurredAt,bookingId:b.id,actorId,action,fromStatus:old?.status,toStatus:b.status,reason,previousStartsAt:old?.startsAt,previousEndsAt:old?.endsAt}});
    await tx.auditLog.create({data:{actorId,action:`BOOKING_${action}`,entityType:'Booking',entityId:b.id,metadata:{reason,from:old?.status??null,to:b.status,startsAt:b.startsAt.toISOString()}}});
    await recordBillingEvent(tx,b,history);
    const members=await tx.businessMember.findMany({where:{business:{locations:{some:{id:b.locationId}}}}});
    const users=new Set([...members.map(m=>m.userId),...(b.clientId?[b.clientId]:[])]);
    const location=await tx.businessLocation.findUniqueOrThrow({where:{id:b.locationId},include:{business:true,locality:true}});
    const title=action==='CREATED'?'Programarea ta a fost confirmată.':action==='RESCHEDULED'?'Programarea ta a fost reprogramată.':action==='CANCELLED'?'Programarea ta a fost anulată.':'Statusul programării a fost actualizat.';
    const when=new Intl.DateTimeFormat('ro-RO',{timeZone:location.timeZone,dateStyle:'long',timeStyle:'short'}).format(b.startsAt);
    const body=[title,location.business.name,'Serviciu: '+b.serviceNameSnapshot,'Data și ora: '+when,'Durata: '+b.durationMinutes+' minute','Preț: '+(b.priceBani/100).toFixed(2)+' lei','Adresă: '+location.address+', '+location.locality.name,reason?'Motiv: '+reason:''].filter(Boolean).join('\n');
    for(const userId of users)await deliverNotification(tx,{userId,kind:'BOOKING_'+action,title,body,relatedType:'Booking',relatedId:b.id,eventKey:'BOOKING:'+history.id});
  }

  /** Lazy reconciliation on authenticated dashboard reads; no external scheduler. */
  async remindUpcoming(actorId:string) {
    const now=this.clock(),admin=await this.db.userRole.findUnique({where:{userId_role:{userId:actorId,role:'ADMIN'}}});
    const upcoming=await this.db.booking.findMany({where:{status:'CONFIRMED',startsAt:{gt:now,lte:new Date(+now+2*60*60_000)},OR:admin?undefined:[{clientId:actorId},{location:{business:{members:{some:{userId:actorId}}}}}]},take:200});
    for(const item of upcoming)await this.transaction(item.locationId,async tx=>{
      const b=await tx.booking.findUniqueOrThrow({where:{id:item.id}});
      if(b.status!=='CONFIRMED'||b.startsAt<=this.clock()||+b.startsAt>+this.clock()+2*60*60_000)return;
      const location=await tx.businessLocation.findUniqueOrThrow({where:{id:b.locationId},include:{business:true,locality:true}});
      const members=await tx.businessMember.findMany({where:{businessId:location.businessId}});
      for(const userId of new Set([...members.map(m=>m.userId),...(b.clientId?[b.clientId]:[])]))await deliverNotification(tx,{userId,kind:'BOOKING_REMINDER',title:'Se apropie programarea ta.',body:`${location.business.name} · ${b.serviceNameSnapshot}\n${new Intl.DateTimeFormat('ro-RO',{timeZone:location.timeZone,dateStyle:'long',timeStyle:'short'}).format(b.startsAt)}\n${location.address}, ${location.locality.name}`,relatedType:'Booking',relatedId:b.id,eventKey:`REMINDER_2H:${b.id}:${b.startsAt.toISOString()}`});
    });
    return {checked:upcoming.length};
  }

  async completeElapsed(actorId:string) {
    const admin=await this.db.userRole.findUnique({where:{userId_role:{userId:actorId,role:'ADMIN'}}});
    const pending=await this.db.booking.findMany({where:{status:'CONFIRMED',endsAt:{lte:this.clock()},OR:admin?undefined:[{clientId:actorId},{location:{business:{members:{some:{userId:actorId}}}}} ]},take:200});
    for(const item of pending) await this.transaction(item.locationId,async tx=>{
      const current=await tx.booking.findUniqueOrThrow({where:{id:item.id}});
      if(current.status!=='CONFIRMED' || current.endsAt>this.clock()) return;
      const updated=await tx.booking.update({where:{id:item.id},data:{status:'COMPLETED'}});
      await this.record(tx,updated,actorId,'COMPLETED',current,'Finalizare automată la consultarea dashboardului.');
    });
  }
}
