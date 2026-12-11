import {publicationRequirements} from '../lib/publication';
import {deliverNotification} from './notification-service';
import type {Prisma} from '@prisma/client';
import {DomainError} from './errors';
import {normalizeSearch} from '../lib/catalog-query';

export async function assertBeautyCategories(tx:Prisma.TransactionClient,ids:string[],text=''){
 const unique=[...new Set(ids)];if(!unique.length||unique.length>12)throw new DomainError('INVALID_STATE','Alege între una și 12 categorii Beauty & Wellness.');
 const categories=await tx.category.findMany({where:{id:{in:unique},active:true,beautyAllowed:true}});
 if(categories.length!==unique.length)throw new DomainError('INVALID_STATE','Alege numai categorii active Beauty & Wellness.');
 if(/\b(medical|medicale|kineto\w*|stomatolog\w*|inject\w*|botox|chirurg\w*|vulcaniz\w*|auto|reparatii|consultanta|programare it|instalatii|locuinte)\b/.test(normalizeSearch(text)))throw new DomainError('INVALID_STATE','„Alte servicii” acceptă numai servicii complementare Beauty & Wellness, fără servicii medicale sau industrii excluse.');
 return categories;
}
export async function assignCategories(tx:Prisma.TransactionClient,businessId:string,ids:string[]){
 await tx.businessCategory.deleteMany({where:{businessId}});
 await tx.businessCategory.createMany({data:[...new Set(ids)].map(categoryId=>({businessId,categoryId}))});
}
export async function refreshPublication(tx:Prisma.TransactionClient,businessId:string,actorId:string){
 const business=await tx.business.update({where:{id:businessId},data:{updatedAt:new Date()},include:{category:true,categories:{include:{category:true}},members:{where:{role:'OWNER'},include:{user:{select:{emailConfirmedAt:true}}}},locations:{include:{locality:true,services:{include:{category:true}},schedules:true}}}});
 const policy=publicationRequirements(business);
 if(policy.blocked){if(business.published){const saved=await tx.business.update({where:{id:businessId},data:{published:false}});await tx.auditLog.create({data:{actorId,action:'BUSINESS_PUBLICATION_BLOCKED',entityType:'Business',entityId:businessId}});return saved;}return business;}
 const categoryId=policy.categoryId??business.categoryId,status=policy.ready?'APPROVED' as const:'DRAFT' as const;
 const needsReclassification=policy.categoryId?false:business.needsReclassification;
 if(business.published===policy.ready&&business.status===status&&business.categoryId===categoryId&&business.needsReclassification===needsReclassification)return business;
 const saved=await tx.business.update({where:{id:businessId},data:{published:policy.ready,status,categoryId,needsReclassification}});
 const audit=await tx.auditLog.create({data:{actorId,action:policy.ready?'BUSINESS_AUTO_PUBLISHED':'BUSINESS_CONFIGURATION_REQUIRED',entityType:'Business',entityId:businessId,metadata:{missing:policy.missing,previousStatus:business.status}}});
 if(policy.ready&&!business.published)for(const member of await tx.businessMember.findMany({where:{businessId,role:'OWNER'}}))await deliverNotification(tx,{userId:member.userId,kind:'BUSINESS_PUBLISHED',title:'Afacerea ta este publică',body:'Configurarea este completă. Poți primi programări fără aprobarea manuală standard.',relatedType:'Business',relatedId:businessId,eventKey:`BUSINESS_PUBLICATION:${audit.id}`});
 return saved;
}
