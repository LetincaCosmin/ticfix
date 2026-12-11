import {refreshPublication} from './business-lifecycle';
import type {PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {BookingService} from './booking-service';
import {requireLocationMember} from './permissions';
import {DomainError} from './errors';
import {deliverNotification} from './notification-service';
import {localParts, hasCapacity, civilInstant} from './availability';
const id=z.string().min(1).max(100);
const day=z.object({dayOfWeek:z.number().int().min(0).max(6),opensMinute:z.number().int().min(0).max(1439),closesMinute:z.number().int().min(1).max(1440),closed:z.boolean(),breaks:z.array(z.object({startsMinute:z.number().int().min(0).max(1439),endsMinute:z.number().int().min(1).max(1440),label:z.string().trim().min(1).max(100)}).strict()).max(12)}).strict().refine(d=>d.closed||d.opensMinute<d.closesMinute).refine(d=>d.breaks.every(b=>!d.closed&&b.startsMinute>=d.opensMinute&&b.endsMinute<=d.closesMinute&&b.startsMinute<b.endsMinute));
const config=z.object({locationId:id,capacity:z.number().int().min(1).max(50),slotStepMinutes:z.number().int().min(5).max(120),days:z.array(day).length(7)}).strict().refine(v=>new Set(v.days.map(d=>d.dayOfWeek)).size===7);
const blockTime=z.string().max(40).refine(v=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)||z.string().datetime().safeParse(v).success);
const blockInput=z.object({locationId:id,startsAt:blockTime,endsAt:blockTime,reason:z.string().trim().min(3).max(1000)}).strict();
export class CalendarService{
 private db:PrismaClient;private engine:BookingService;
 constructor(db:PrismaClient){this.db=db;this.engine=new BookingService(db);}
 async configure(actorId:string,input:unknown){
  const data=config.parse(input);
  return this.engine.transaction(data.locationId,async tx=>{
   await requireLocationMember(tx,actorId,data.locationId);
   await tx.businessLocation.update({where:{id:data.locationId},data:{capacity:data.capacity,slotStepMinutes:data.slotStepMinutes}});
   for(const d of data.days){
    const previous=await tx.businessSchedule.findUnique({where:{locationId_dayOfWeek:{locationId:data.locationId,dayOfWeek:d.dayOfWeek}}});
    if(previous)await tx.scheduleBreak.deleteMany({where:{scheduleId:previous.id}});
    const {breaks,...values}=d;
    const saved=await tx.businessSchedule.upsert({where:{locationId_dayOfWeek:{locationId:data.locationId,dayOfWeek:d.dayOfWeek}},create:{...values,locationId:data.locationId},update:values});
    if(breaks.length)await tx.scheduleBreak.createMany({data:breaks.map(b=>({...b,scheduleId:saved.id}))});
   }
   await tx.auditLog.create({data:{actorId,action:'CALENDAR_CONFIGURED',entityType:'BusinessLocation',entityId:data.locationId,metadata:{capacity:data.capacity,slotStepMinutes:data.slotStepMinutes}}});
   await refreshPublication(tx,(await tx.businessLocation.findUniqueOrThrow({where:{id:data.locationId}})).businessId,actorId);
   // Existing bookings remain untouched. Report potential schedule/capacity conflicts.
   const pending=await tx.booking.findMany({where:{locationId:data.locationId,status:'CONFIRMED',endsAt:{gt:new Date()}}});
   const location=await tx.businessLocation.findUniqueOrThrow({where:{id:data.locationId}});
   const conflicts=pending.filter(b=>{
    const p=localParts(+b.occupiedStartsAt,location.timeZone),q=localParts(+b.occupiedEndsAt-1,location.timeZone),d=data.days.find(x=>x.dayOfWeek===new Date(p.date).getUTCDay())!;
    const capacityOk=hasCapacity({start:+b.occupiedStartsAt,end:+b.occupiedEndsAt},pending.filter(x=>x.id!==b.id).map(x=>({start:+x.occupiedStartsAt,end:+x.occupiedEndsAt})),data.capacity);
    return d.closed||p.date!==q.date||p.minute<d.opensMinute||q.minute>=d.closesMinute||d.breaks.some(x=>p.minute<x.endsMinute&&q.minute>=x.startsMinute)||!capacityOk;
   });
   return {conflicts:conflicts.map(b=>b.id)};
  });
 }
 async block(actorId:string,input:unknown){const data=blockInput.parse(input);return this.engine.transaction(data.locationId,async tx=>{
  const location=await requireLocationMember(tx,actorId,data.locationId);
  let startsAt:Date,endsAt:Date;
  try { startsAt=data.startsAt.endsWith('Z')?new Date(data.startsAt):civilInstant(data.startsAt,location.timeZone);endsAt=data.endsAt.endsWith('Z')?new Date(data.endsAt):civilInstant(data.endsAt,location.timeZone); } catch(e){throw new DomainError('INVALID_STATE',String(e));}
  if(startsAt>=endsAt)throw new DomainError('INVALID_STATE','Sfârșitul trebuie să fie după început.');
  const saved=await tx.calendarBlock.create({data:{...data,startsAt,endsAt,createdById:actorId}});
  const conflicts=await tx.booking.findMany({where:{locationId:data.locationId,status:'CONFIRMED',occupiedStartsAt:{lt:saved.endsAt},occupiedEndsAt:{gt:saved.startsAt}},select:{id:true,clientId:true,startsAt:true,serviceNameSnapshot:true}});
  const members=await tx.businessMember.findMany({where:{businessId:location.businessId}});
  for(const booking of conflicts){
   const users=new Set([...members.map(m=>m.userId),...(booking.clientId?[booking.clientId]:[])]);
   for(const userId of users)await deliverNotification(tx,{userId,kind:'BOOKING_BLOCK_CONFLICT',title:'O perioadă blocată afectează o programare existentă.',body:`${booking.serviceNameSnapshot} · ${new Intl.DateTimeFormat('ro-RO',{timeZone:location.timeZone,dateStyle:'long',timeStyle:'short'}).format(booking.startsAt)}\nProgramarea rămâne confirmată. Contactați-vă pentru stabilirea unei alternative.`,relatedType:'Booking',relatedId:booking.id,eventKey:`BLOCK:${saved.id}:${booking.id}`});
  }
  await tx.auditLog.create({data:{actorId,action:'CALENDAR_BLOCK_CREATED',entityType:'CalendarBlock',entityId:saved.id,metadata:{reason:data.reason}}});
  return {id:saved.id,conflicts:conflicts.map(b=>b.id)};
 });}
 async removeBlock(actorId:string,input:unknown){const {blockId}=z.object({blockId:id}).strict().parse(input);const block=await this.db.calendarBlock.findUnique({where:{id:blockId}});if(!block)throw new DomainError('NOT_FOUND','Blocare inexistentă.');return this.engine.transaction(block.locationId,async tx=>{await requireLocationMember(tx,actorId,block.locationId);await tx.calendarBlock.delete({where:{id:blockId}});await tx.auditLog.create({data:{actorId,action:'CALENDAR_BLOCK_REMOVED',entityType:'CalendarBlock',entityId:blockId}});return {id:blockId};});}
}
