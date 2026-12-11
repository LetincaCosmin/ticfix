import {saveProviderProfile} from './provider-profile-service';
import {GalleryService,mediaWrite,removePhoto} from './gallery-service';
import {assertBeautyCategories,assignCategories,refreshPublication} from './business-lifecycle';
import {deliverNotification} from './notification-service';
import type {PrismaClient,Prisma} from '@prisma/client';
import {z} from 'zod';
import {ProfileService} from './profile-service';
import {BusinessService} from './business-service';
import {BookingService} from './booking-service';
import {businessInput,locationInput,serviceInput} from './validation';
import {requireBusinessMember,requireLocationMember,requireRole} from './permissions';
import {DomainError} from './errors';
const id=z.string().min(1).max(100);
const photoPath=z.string().regex(/^\/uploads\/[a-f0-9-]+\.(png|jpg|webp)$/);
export class ManagementService{
 private db:PrismaClient;private businesses:BusinessService;private engine:BookingService;
 constructor(db:PrismaClient){this.db=db;this.businesses=new BusinessService(db);this.engine=new BookingService(db);}
 async execute(actorId:string,operation:string,input:unknown):Promise<unknown>{
  if(operation==='provider-profile')return saveProviderProfile(this.db,actorId,input);
  if(operation==='gallery')return new GalleryService(this.db).execute(actorId,input);
  if(operation==='create-business')return this.businesses.create(actorId,input);
  if(operation==='create-location')return this.businesses.addLocation(actorId,input);
  if(operation==='create-service')return this.businesses.addService(actorId,input);
  if(operation==='edit-service'){
   const {serviceId,...data}=serviceInput.extend({serviceId:id,active:z.boolean()}).parse(input);
   return this.engine.transaction(data.locationId,async tx=>{await requireLocationMember(tx,actorId,data.locationId);const old=await tx.service.findUnique({where:{id:serviceId}});if(!old||old.locationId!==data.locationId)throw new DomainError('FORBIDDEN','Serviciul nu aparține locației.');if(!await tx.category.findFirst({where:{id:data.categoryId,active:true}}))throw new DomainError('INVALID_STATE','Categorie inactivă.');await assertBeautyCategories(tx,[data.categoryId],data.name+' '+data.description);const saved=await tx.service.update({where:{id:serviceId},data});await refreshPublication(tx,(await tx.businessLocation.findUniqueOrThrow({where:{id:data.locationId}})).businessId,actorId);await this.audit(tx,actorId,'SERVICE_UPDATED','Service',serviceId);return saved;});
  }
  if(operation==='edit-business'){
   const {businessId,categoryIds,...data}=businessInput.extend({businessId:id}).parse(input);delete (data as {slug?:string}).slug;
   return this.db.$transaction(async tx=>{await requireBusinessMember(tx,actorId,businessId);await tx.business.update({where:{id:businessId},data:{updatedAt:new Date()}});if(!await tx.category.findFirst({where:{id:data.categoryId,active:true}}))throw new DomainError('INVALID_STATE','Categorie inactivă.');await assertBeautyCategories(tx,[data.categoryId,...categoryIds],data.name+' '+data.description);await assignCategories(tx,businessId,[data.categoryId,...categoryIds]);const saved=await tx.business.update({where:{id:businessId},data:{...data,needsReclassification:false}});await refreshPublication(tx,businessId,actorId);await this.audit(tx,actorId,'BUSINESS_UPDATED','Business',businessId);return saved;});
  }
  if(operation==='edit-location'){
   const {locationId,...data}=locationInput.extend({locationId:id,active:z.boolean()}).parse(input);
   return this.engine.transaction(locationId,async tx=>{const old=await requireLocationMember(tx,actorId,locationId);if(old.businessId!==data.businessId)throw new DomainError('FORBIDDEN','Locația nu poate fi transferată.');const saved=await tx.businessLocation.update({where:{id:locationId},data});await refreshPublication(tx,data.businessId,actorId);await this.audit(tx,actorId,'LOCATION_UPDATED','BusinessLocation',locationId);return {location:saved,warning:'Rezervările existente sunt păstrate; verifică calendarul după schimbarea capacității sau dezactivare.'};});
  }
  if(operation==='moderate'){
   const data=z.object({businessId:id,decision:z.enum(['APPROVED','REJECTED','SUSPENDED','REACTIVATE']),reason:z.string().trim().max(1000).default('')}).strict().parse(input);
   if(data.decision==='APPROVED')return this.businesses.moderate(actorId,{businessId:data.businessId,decision:'APPROVED'});
   if(data.decision==='REJECTED')return this.businesses.moderate(actorId,{businessId:data.businessId,decision:'REJECTED',reason:data.reason});
   return this.db.$transaction(async tx=>{await requireRole(tx,actorId,'ADMIN');const old=await tx.business.findUniqueOrThrow({where:{id:data.businessId}});
    const valid=data.decision==='REACTIVATE'?old.status==='SUSPENDED':data.decision==='SUSPENDED'?old.status==='APPROVED':old.status==='PENDING';
    if(!valid)throw new DomainError('INVALID_STATE','Tranziție de status nepermisă.');
    if(['REJECTED','SUSPENDED'].includes(data.decision)&&data.reason.length<3)throw new DomainError('INVALID_STATE','Completează motivul.');
    const status=data.decision==='REACTIVATE'?'APPROVED':data.decision;
    const saved=await tx.business.update({where:{id:old.id},data:{status,published:status==='APPROVED',reviewedById:actorId,reviewedAt:new Date(),rejectionReason:data.reason||null}});
    await this.audit(tx,actorId,`BUSINESS_${data.decision}`,'Business',old.id,{from:old.status,to:status,reason:data.reason});
    const members=await tx.businessMember.findMany({where:{businessId:old.id}});for(const member of members)await deliverNotification(tx,{userId:member.userId,kind:`BUSINESS_${data.decision}`,title:'Status afacere actualizat',body:`${old.name}\n${data.reason}`,relatedType:'Business',relatedId:old.id,eventKey:`BUSINESS:${old.id}:${data.decision}:${saved.updatedAt.toISOString()}`});
    await refreshPublication(tx,old.id,actorId);if(old.administrativelyHidden||old.needsReclassification)await tx.business.update({where:{id:old.id},data:{published:false}});return saved;
   });
  }
  if(operation==='business-control'){
   const d=z.object({businessId:id,acceptingBookings:z.boolean(),administrativelyHidden:z.boolean(),reason:z.string().trim().min(5).max(1000)}).strict().parse(input);
   return this.db.$transaction(async tx=>{await requireRole(tx,actorId,'ADMIN');const {businessId,reason,...values}=d;await tx.business.update({where:{id:businessId},data:values});await refreshPublication(tx,businessId,actorId);if(d.administrativelyHidden)await tx.business.update({where:{id:businessId},data:{published:false}});await this.audit(tx,actorId,'BUSINESS_ADMIN_CONTROL','Business',businessId,{...values,reason});return {message:'Controlul administrativ a fost actualizat.'};});
  }
  if(operation==='review-control'){const d=z.object({reviewId:id,published:z.boolean(),reason:z.string().trim().min(5).max(1000)}).strict().parse(input);return this.db.$transaction(async tx=>{await requireRole(tx,actorId,'ADMIN');await tx.review.update({where:{id:d.reviewId},data:{published:d.published}});await this.audit(tx,actorId,'REVIEW_MODERATED','Review',d.reviewId,{published:d.published,reason:d.reason});return {message:'Recenzia a fost moderată.'};});}
  if(operation==='report-business'){const d=z.object({businessId:id,reason:z.string().trim().min(10).max(2000)}).strict().parse(input);return this.db.$transaction(async tx=>{await tx.user.update({where:{id:actorId},data:{updatedAt:new Date()}});if(!await tx.business.findFirst({where:{id:d.businessId,published:true,status:'APPROVED'}}))throw new DomainError('NOT_FOUND','Afacere indisponibilă.');const existing=await tx.businessReport.findFirst({where:{businessId:d.businessId,reporterId:actorId,status:'OPEN'}});if(existing)return {id:existing.id,message:'Ai deja o sesizare deschisă pentru această afacere.'};if(await tx.businessReport.count({where:{reporterId:actorId,createdAt:{gte:new Date(Date.now()-86400000)}}})>=3)throw new DomainError('INVALID_STATE','Ai atins limita de sesizări pentru astăzi.');const report=await tx.businessReport.create({data:{...d,reporterId:actorId}});await this.audit(tx,actorId,'BUSINESS_REPORTED','BusinessReport',report.id);for(const admin of await tx.userRole.findMany({where:{role:'ADMIN'}}))await deliverNotification(tx,{userId:admin.userId,kind:'BUSINESS_REPORT',title:'Sesizare nouă',body:'O afacere a fost semnalată. Verifică sesizarea în panoul de administrare.',relatedType:'Business',relatedId:d.businessId,eventKey:`REPORT:${report.id}`});return {id:report.id,message:'Sesizarea a fost înregistrată.'};});}
  if(operation==='resolve-report'){const d=z.object({reportId:id,resolution:z.string().trim().min(10).max(2000)}).strict().parse(input);return this.db.$transaction(async tx=>{await requireRole(tx,actorId,'ADMIN');const report=await tx.businessReport.update({where:{id:d.reportId},data:{status:'RESOLVED',resolution:d.resolution,reviewedById:actorId,resolvedAt:new Date()}});await this.audit(tx,actorId,'REPORT_RESOLVED','BusinessReport',report.id,{resolution:d.resolution});return {message:'Sesizarea a fost soluționată.'};});}
  if(operation==='profile')return new ProfileService(this.db).save(actorId,input);
  if(operation==='settings')return new ProfileService(this.db).settings(actorId,input);
  if(operation==='business-details')return new ProfileService(this.db).business(actorId,input);
  if(operation==='location-details')return new ProfileService(this.db).location(actorId,input);
  if(operation==='read-notification'){
   const {notificationId}=z.object({notificationId:id}).strict().parse(input);
   return this.db.notification.updateMany({where:{id:notificationId,userId:actorId},data:{readAt:new Date()}});
  }
  if(operation==='review'){
   const {bookingId,rating}=z.object({bookingId:id,rating:z.number().int().min(1).max(5)}).strict().parse(input);
   return this.db.$transaction(async tx=>{await requireRole(tx,actorId,'CLIENT');const booking=await tx.booking.findFirst({where:{id:bookingId,clientId:actorId,status:'COMPLETED'},include:{location:true}});if(!booking)throw new DomainError('FORBIDDEN','Poți evalua numai propria programare finalizată.');const review=await tx.review.create({data:{userId:actorId,bookingId,businessId:booking.location.businessId,rating,comment:'',published:true}});await this.audit(tx,actorId,'REVIEW_CREATED','Review',review.id);return review;});
  }
  if(operation==='category'){
   const {categoryId,...data}=z.object({categoryId:id.optional(),name:z.string().trim().min(2).max(100),slug:z.string().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),active:z.boolean(),sortOrder:z.number().int().min(0).max(1000000).default(0)}).strict().parse(input);
   if(/\b(auto|medical|stomatologie|vulcanizare|consultanta|locuinte|it)\b/i.test(data.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'')))throw new DomainError('INVALID_STATE','Catalogul este dedicat exclusiv Beauty & Wellness.');
   if(data.slug==='alte-servicii')data.sortOrder=1000000;else if(data.sortOrder>=1000000)throw new DomainError('INVALID_STATE','Alte servicii rămâne ultima categorie.');
   return this.db.$transaction(async tx=>{await requireRole(tx,actorId,'ADMIN');const previous=categoryId?await tx.category.findUnique({where:{id:categoryId}}):null;if(previous?.slug==='alte-servicii'&&data.slug!=='alte-servicii')throw new DomainError('INVALID_STATE','Categoria Alte servicii trebuie păstrată ultima.');const category=categoryId?await tx.category.update({where:{id:categoryId},data:{...data,beautyAllowed:true}}):await tx.category.create({data:{...data,beautyAllowed:true}});await this.audit(tx,actorId,'CATEGORY_SAVED','Category',category.id);return category;});
  }
  if(operation==='photo'){
   const data=z.object({businessId:id,url:photoPath,alt:z.string().trim().min(2).max(150),cover:z.boolean()}).strict().parse(input);
   return mediaWrite(this.db,async tx=>{await requireBusinessMember(tx,actorId,data.businessId);const b=await tx.business.update({where:{id:data.businessId},data:{updatedAt:new Date()}});const count=await tx.businessPhoto.count({where:{businessId:data.businessId}});if(await tx.businessPhoto.count({where:{businessId:data.businessId}})>=10)throw new DomainError('INVALID_STATE','Maximum 10 de fotografii per afacere.');const photo=await tx.businessPhoto.create({data:{businessId:data.businessId,url:data.url,alt:data.alt}});if(data.cover||count===0||!b.imageUrl)await tx.business.update({where:{id:data.businessId},data:{imageUrl:data.url}});await this.audit(tx,actorId,'PHOTO_ADDED','BusinessPhoto',photo.id);return photo;});
  }
  if(operation==='remove-photo'){
   const {photoId}=z.object({photoId:id}).strict().parse(input);return this.db.$transaction(async tx=>{const photo=await tx.businessPhoto.findUniqueOrThrow({where:{id:photoId}});await requireBusinessMember(tx,actorId,photo.businessId);await removePhoto(tx,photo.businessId,photoId);await this.audit(tx,actorId,'PHOTO_REMOVED','BusinessPhoto',photoId);return {id:photoId};});
  }
  throw new DomainError('INVALID_STATE','Operațiune necunoscută.');
 }
 private async audit(tx:Prisma.TransactionClient,actorId:string,action:string,entityType:string,entityId:string,metadata?:Prisma.InputJsonValue){await tx.auditLog.create({data:{actorId,action,entityType,entityId,metadata}});}
}
