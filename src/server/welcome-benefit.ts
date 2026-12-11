import {COMMERCIAL_TERMS} from '../lib/billing';
import type {Prisma,Booking,Business} from '@prisma/client';
import {DomainError} from './errors';
import {deliverNotification} from './notification-service';
type Tx=Prisma.TransactionClient;
export const NEW_BOOKINGS_UNAVAILABLE='Momentan, această afacere nu acceptă programări noi.';
export async function welcomeSituation(tx:Tx,business:Business){
 const rate=await tx.billingRate.findFirst({where:{effectiveAt:{lte:new Date()}},orderBy:{effectiveAt:'desc'}});
 const limit=business.billingWelcomeLimit??rate?.welcomeCount??0;
 const reserved=await tx.booking.count({where:{location:{businessId:business.id},welcomeReserved:true,status:'CONFIRMED'}});
 return {limit,used:business.billingWelcomeUsed,reserved,available:Math.max(0,limit-business.billingWelcomeUsed-reserved)};
}
export async function paidReady(tx:Tx,business:Business,locationFiscalId?:string|null){
 if(business.commercialTermsVersion!==COMMERCIAL_TERMS||!business.commercialAcceptedAt||!business.commercialAcceptedById||!business.commercialRateId)return false;
 const profile=await tx.fiscalProfile.findUnique({where:{id:locationFiscalId??business.fiscalProfileId??''}});
 const owner=profile?await tx.businessMember.findUnique({where:{businessId_userId:{businessId:business.id,userId:profile.ownerId}}}):null;
 return Boolean(profile?.validationStatus==='VALIDATED'&&owner?.role==='OWNER');
}
export async function newBookingAccess(tx:Tx,business:Business,locationFiscalId?:string|null){
 if(!business.acceptingBookings||business.status==='SUSPENDED')return false;
 if(business.commercialModel!=='WELCOME_V2')return true;
 return (await welcomeSituation(tx,business)).available>0||await paidReady(tx,business,locationFiscalId);
}
export async function reserveWelcome(tx:Tx,businessId:string,locationFiscalId?:string|null){
 // The business row serializes all claims, including requests made at different locations.
 const b=await tx.business.update({where:{id:businessId},data:{updatedAt:new Date()}});
 if(!await newBookingAccess(tx,b,locationFiscalId))throw new DomainError('INVALID_STATE',NEW_BOOKINGS_UNAVAILABLE);
 if(b.commercialModel!=='WELCOME_V2')return false;
 const situation=await welcomeSituation(tx,b);
 if(b.billingWelcomeLimit===null)await tx.business.update({where:{id:b.id},data:{billingWelcomeLimit:situation.limit}});
 return situation.available>0;
}
export async function benefitNotice(tx:Tx,businessId:string){
 const b=await tx.business.findUniqueOrThrow({where:{id:businessId}});if(b.commercialModel!=='WELCOME_V2')return;
 const s=await welcomeSituation(tx,b),occupied=s.used+s.reserved;
 if(![7,9,s.limit].includes(occupied)||!s.limit)return;
 const body=s.available===0?'Ai atins limita programărilor gratuite disponibile. Completează datele de facturare pentru a continua să primești programări noi.':s.available===1?'Mai ai o singură programare gratuită disponibilă. Completează datele de facturare pentru a continua să primești programări.':`Mai ai ${s.available} programări gratuite disponibile. Poți completa oricând datele de facturare pentru a continua fără întreruperi.`;
 const owners=await tx.businessMember.findMany({where:{businessId,role:'OWNER'}});
 for(const owner of owners)await deliverNotification(tx,{userId:owner.userId,kind:'WELCOME_BENEFIT',title:'Beneficiu de bun venit',body:`${body}\n${s.used} utilizate · ${s.reserved} rezervate.`,eventKey:`WELCOME:${businessId}:${occupied}`,relatedType:'Billing',relatedId:businessId});
}
export async function settleReserved(tx:Tx,booking:Booking,eligible:boolean){
 if(!booking.welcomeReserved)return false;
 await tx.booking.update({where:{id:booking.id},data:{welcomeReserved:false}});
 if(eligible)await tx.business.update({where:{id:(await tx.businessLocation.findUniqueOrThrow({where:{id:booking.locationId}})).businessId},data:{billingWelcomeUsed:{increment:1}}});
 return eligible;
}
