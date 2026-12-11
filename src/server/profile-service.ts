import {assertBeautyCategories,assignCategories,refreshPublication} from './business-lifecycle';
import type {PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {requireBusinessMember,requireLocationMember} from './permissions';
import {DomainError} from './errors';
const text=z.string().trim().max(250),id=z.string().min(1).max(100);
export const publicUrl=z.string().trim().max(500).refine(value=>{if(!value)return true;try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password;}catch{return false;}},'Introdu un URL http/https valid.');
export class ProfileService{
 private db:PrismaClient;
 constructor(db:PrismaClient){this.db=db;}
 async save(actorId:string,input:unknown){
  const data=z.object({firstName:text.optional(),lastName:text.optional(),name:text.optional(),phone:z.string().trim().max(30),localityId:text.optional()}).strict().parse(input);
  const old=await this.db.user.findUniqueOrThrow({where:{id:actorId}});
  const firstName=data.firstName??(data.name?data.name.split(' ')[0]:old.firstName),lastName=data.lastName??(data.name?data.name.split(' ').slice(1).join(' '):old.lastName);
  if(firstName.length<2||(!data.name&&lastName.length<2))throw new DomainError('INVALID_STATE','Completează numele și prenumele.');
  if(data.localityId&&!await this.db.locality.findUnique({where:{id:data.localityId}}))throw new DomainError('INVALID_STATE','Localitate invalidă.');
  return this.db.$transaction(async tx=>{const user=await tx.user.update({where:{id:actorId},data:{firstName,lastName,name:[firstName,lastName].filter(Boolean).join(' '),phone:data.phone,localityId:data.localityId===undefined?undefined:data.localityId||null}});await tx.auditLog.create({data:{actorId,action:'PROFILE_UPDATED',entityType:'User',entityId:actorId}});return {name:user.name,phone:user.phone};});
 }
 async settings(actorId:string,input:unknown){const data=z.object({preferredTheme:z.enum(['dark','light']),notifyBookings:z.boolean().optional(),notifyBusiness:z.boolean().optional(),notifyAdmin:z.boolean().optional()}).strict().parse(input);return this.db.user.update({where:{id:actorId},data,select:{preferredTheme:true,notifyBookings:true,notifyBusiness:true,notifyAdmin:true}});}
 async business(actorId:string,input:unknown){
  const data=z.object({businessId:id,name:z.string().trim().min(2).max(100),description:z.string().trim().max(3000),categoryId:id,categoryIds:z.array(id).max(12).default([]),phone:text,publicEmail:z.string().trim().max(254).refine(v=>!v||z.email().safeParse(v).success),website:publicUrl,facebook:publicUrl,instagram:publicUrl,tiktok:publicUrl,otherLink:publicUrl}).strict().parse(input);
  return this.db.$transaction(async tx=>{await requireBusinessMember(tx,actorId,data.businessId);await tx.business.update({where:{id:data.businessId},data:{updatedAt:new Date()}});if(!await tx.category.findFirst({where:{id:data.categoryId,active:true}}))throw new DomainError('INVALID_STATE','Categorie inactivă.');
   
   await assertBeautyCategories(tx,[data.categoryId,...data.categoryIds],data.name+' '+data.description);const {businessId,categoryIds,...values}=data;await assignCategories(tx,businessId,[data.categoryId,...categoryIds]);
   const saved=await tx.business.update({where:{id:businessId},data:{...values,needsReclassification:false}});
   await tx.auditLog.create({data:{actorId,action:'BUSINESS_PROFILE_UPDATED',entityType:'Business',entityId:businessId,metadata:{requiresReview:false}}});await refreshPublication(tx,businessId,actorId);return {id:saved.id,warning:'Profil salvat.'};
  });
 }
 async location(actorId:string,input:unknown){
  const data=z.object({locationId:id,phone:text.default(''),publicEmail:z.string().trim().email().or(z.literal('')).default(''),localityId:id,name:z.string().trim().min(2).max(100),street:text,streetNumber:text,postalCode:z.string().trim().max(10).refine(v=>!v||/^\d{6}$/.test(v)),addressDetails:text,address:z.string().trim().max(500),latitude:z.number().min(-90).max(90).nullable(),longitude:z.number().min(-180).max(180).nullable(),directionsUrl:publicUrl,active:z.boolean()}).strict().refine(v=>(v.latitude===null)===(v.longitude===null),'Completează ambele coordonate.').parse(input);
  return this.db.$transaction(async tx=>{await requireLocationMember(tx,actorId,data.locationId);if(!await tx.locality.findUnique({where:{id:data.localityId}}))throw new DomainError('INVALID_STATE','Localitate invalidă.');const {locationId,...values}=data;const address=data.address||[data.street,data.streetNumber,data.addressDetails].filter(Boolean).join(', ');const saved=await tx.businessLocation.update({where:{id:locationId},data:{...values,address}});await tx.auditLog.create({data:{actorId,action:'LOCATION_PROFILE_UPDATED',entityType:'BusinessLocation',entityId:locationId}});await refreshPublication(tx,saved.businessId,actorId);return {id:saved.id};});
 }
}
