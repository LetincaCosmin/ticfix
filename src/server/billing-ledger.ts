import {settleReserved,benefitNotice,paidReady} from './welcome-benefit';
import type {Prisma,Booking,BookingStatusHistory} from '@prisma/client';
import {billableEvent,billingPeriod} from '../lib/billing';
type Tx=Prisma.TransactionClient;
export async function allocateBillingCredit(tx:Tx,business:{id:string;billingWelcomeLimit:number|null;billingWelcomeUsed:number},rate:{welcomeCount:number;priceBani:number},when:Date){
 const limit=business.billingWelcomeLimit??rate.welcomeCount;
 if(business.billingWelcomeUsed+(await tx.booking.count({where:{location:{businessId:business.id},welcomeReserved:true}}))<limit){await tx.business.update({where:{id:business.id},data:{billingWelcomeLimit:limit,billingWelcomeUsed:{increment:1}}});return {state:'WELCOME',reason:'Programare eligibilă gratuită de bun venit',amountBani:0,welcomeUsed:true,promotionId:undefined as string|undefined};}
 const promotions=await tx.billingPromotion.findMany({where:{businessId:business.id,effectiveAt:{lte:when},OR:[{expiresAt:null},{expiresAt:{gt:when}}]},orderBy:{createdAt:'asc'}}),promotion=promotions.find(p=>p.used<p.quantity);
 if(promotion){await tx.billingPromotion.update({where:{id:promotion.id},data:{used:{increment:1}}});return {state:'PROMOTION',reason:promotion.name,amountBani:0,welcomeUsed:false,promotionId:promotion.id};}
 return {state:'CHARGED',reason:'Programare eligibilă',amountBani:rate.priceBani,welcomeUsed:false,promotionId:undefined as string|undefined};
}
export async function recordBillingEvent(tx:Tx,booking:Booking,history:BookingStatusHistory){
 const event=billableEvent(booking.status,history.createdAt,history.previousStartsAt??booking.startsAt);if(!event)return;
 const settings=await tx.billingSettings.findUnique({where:{id:'main'}});if(!settings)return;
 const location=await tx.businessLocation.findUniqueOrThrow({where:{id:booking.locationId}});
 // Serializes welcome credits across all locations of a business, not per location.
 const business=await tx.business.update({where:{id:location.businessId},data:{updatedAt:new Date()}});
 if(await tx.billingEntry.findUnique({where:{bookingId:booking.id}}))return;
 const rate=await tx.billingRate.findFirst({where:{effectiveAt:{lte:history.createdAt}},orderBy:{effectiveAt:'desc'}});
 const fiscalProfileId=location.fiscalProfileId??business.fiscalProfileId;
 let state=event.eligible?'CHARGED':'NON_BILLABLE',reason=event.reason,amountBani=event.eligible?(rate?.priceBani??0):0,welcomeUsed=false,promotionId:string|undefined;
 const closed=event.eligible&&fiscalProfileId?await tx.invoice.findFirst({where:{businessId:business.id,fiscalProfileId,periodKey:billingPeriod(history.createdAt),OR:[{documentKind:'FISCAL'},{documentPath:{not:null}}]}}):null;
 const moved=event.eligible?[]:await tx.bookingStatusHistory.findMany({where:{bookingId:booking.id,action:'RESCHEDULED'}});
 const reservedUsed=business.commercialModel==='WELCOME_V2'?await settleReserved(tx,booking,event.eligible):false;
 if(reservedUsed){state='WELCOME';reason='Programare eligibilă gratuită de bun venit';amountBani=0;welcomeUsed=true;}
 else if(closed||moved.some(h=>h.previousStartsAt&&+h.previousStartsAt-+h.createdAt<86400000)){state='REVIEW';reason='Reprogramare apropiată de ora inițială sau perioadă închisă; verificare administrativă, fără taxare automată.';amountBani=0;}
 else if(event.eligible&&(!rate||!fiscalProfileId||!business.commercialAcceptedAt||(business.commercialModel==='WELCOME_V2'?!await paidReady(tx,business,location.fiscalProfileId):booking.createdAt<business.commercialAcceptedAt))){
  state='REVIEW';reason='Necesită verificarea condițiilor comerciale și a profilului fiscal; nu se taxează automat.';amountBani=0;
 }else if(event.eligible){
  const allocation=await allocateBillingCredit(tx,business,rate!,history.createdAt);state=allocation.state;if(state!=='CHARGED')reason=allocation.reason;amountBani=allocation.amountBani;welcomeUsed=allocation.welcomeUsed;promotionId=allocation.promotionId;
 }
 await tx.billingEntry.create({data:{bookingId:booking.id,businessId:business.id,fiscalProfileId,rateId:rate?.id,state,reason,periodKey:billingPeriod(history.createdAt),occurredAt:history.createdAt,priceBani:rate?.priceBani??0,amountBani,welcomeUsed,promotionId,historyId:history.id}});
 await benefitNotice(tx,business.id);
}
export async function ensureFinancialAccess(tx:Tx,businessId:string,now=new Date()){
 const settings=await tx.billingSettings.findUnique({where:{id:'main'}});if(!settings?.restrictionsEnabled)return;
 const invoices=await tx.invoice.findMany({where:{businessId,documentKind:'FISCAL',status:{in:['ISSUED','AWAITING_PAYMENT','OVERDUE']},dueAt:{lt:now}},include:{payments:true}});
 if(invoices.some(i=>i.totalBani>i.payments.reduce((s,p)=>s+p.amountBani,0)))throw new Error('FINANCIAL_RESTRICTION');
}
