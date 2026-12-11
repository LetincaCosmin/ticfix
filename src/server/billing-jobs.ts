import {financialNotice} from './billing-notices';
import type {PrismaClient} from '@prisma/client';
import {BillingService,financeAudit} from './billing-service';
import {billingPeriod,shiftPeriod,invoiceBalance} from '../lib/billing';
import {deliverNotification} from './notification-service';
import {recordBillingEvent} from './billing-ledger';
import {requireRole} from './permissions';

export async function runBillingJobs(db:PrismaClient,now=new Date()){
 const settings=await db.billingSettings.findUnique({where:{id:'main'}});if(!settings?.approvedAt||!settings.jobActorId)return {disabled:true,reason:'Automatizările comerciale nu sunt aprobate.'};await requireRole(db,settings.jobActorId,'ADMIN');const actor=settings.jobActorId,day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Bucharest',year:'numeric',month:'2-digit',day:'2-digit'}).format(now),dayNumber=+day.slice(-2),service=new BillingService(db,()=>now);
 // Reconcile missing ledger events in chronological order. No fake bookings are created.
 const histories=await db.bookingStatusHistory.findMany({where:{action:{in:['COMPLETED','NO_SHOW','CANCELLED']},booking:{billingEntry:null}},orderBy:[{createdAt:'asc'},{id:'asc'}],take:500});
 for(const h of histories)await db.$transaction(async tx=>{const b=await tx.booking.findUniqueOrThrow({where:{id:h.bookingId}});await recordBillingEvent(tx,b,h);});
 if(dayNumber===1&&settings.automaticPreparationEnabled){await service.preparePeriod(actor,shiftPeriod(billingPeriod(now),-1));}
 const invoices=await db.invoice.findMany({where:{documentKind:'FISCAL',issuedAt:{not:null},status:{in:['ISSUED','AWAITING_PAYMENT','OVERDUE']}},include:{payments:true}});
 let notices=0;
 for(const invoice of invoices){if(invoiceBalance(invoice)<=0)continue;const issuePeriod=invoice.issuedAt?billingPeriod(invoice.issuedAt):null;if(issuePeriod!==billingPeriod(now)&&dayNumber<6)continue;
  if([1,4,5,6].includes(dayNumber))await db.$transaction(async tx=>{await tx.business.update({where:{id:invoice.businessId},data:{updatedAt:now}});const fresh=await tx.invoice.findUniqueOrThrow({where:{id:invoice.id},include:{payments:true}});if(invoiceBalance(fresh)<=0)return;const key=`FINANCE:${invoice.id}:${dayNumber}:${day}`;if(await tx.billingJobRun.findUnique({where:{eventKey:key}}))return;const title=dayNumber===1?'Factura ta este disponibilă':dayNumber===4?'Reamintire de plată':dayNumber===5?'Ultima zi de plată':settings.restrictionsEnabled?'Programările noi sunt restricționate financiar':'Factura are un sold restant';await financialNotice(tx,invoice,'REMINDER',title,`${invoice.reference}. Sold: ${(invoiceBalance(fresh)/100).toFixed(2)} lei.`,key);await tx.billingJobRun.create({data:{eventKey:key,kind:'FINANCIAL_NOTICE'}});await financeAudit(tx,actor,'BILLING_NOTICE_CREATED',invoice.id,{eventKey:key});notices++;});
 }
 if(settings.restrictionsEnabled){const businesses=await db.business.findMany({select:{id:true,financiallyRestricted:true}});for(const b of businesses)await db.$transaction(async tx=>{const locked=await tx.business.update({where:{id:b.id},data:{updatedAt:now}});const due=await tx.invoice.findMany({where:{businessId:b.id,documentKind:'FISCAL',dueAt:{lt:now},status:{notIn:['DRAFT','VOID','CORRECTED']}},include:{payments:true}});const restricted=due.some(i=>invoiceBalance(i)>0);if(restricted!==locked.financiallyRestricted){await tx.business.update({where:{id:b.id},data:{financiallyRestricted:restricted}});await financeAudit(tx,actor,restricted?'BILLING_RESTRICTED':'BILLING_REACTIVATED',b.id);const members=await tx.businessMember.findMany({where:{businessId:b.id,role:'OWNER'}});for(const m of members)await deliverNotification(tx,{userId:m.userId,kind:'FINANCE_STATE',title:restricted?'Programările noi sunt restricționate financiar':'Restricția financiară a fost ridicată',body:'Programările existente, documentele și accesul la cont sunt păstrate. Suspendările administrative se gestionează separat.',eventKey:`FINANCE_STATE:${b.id}:${restricted}:${day}`,relatedType:'Billing',relatedId:b.id,level:'IMPORTANT'});}});}
 return {reconciled:histories.length,notices};
}
