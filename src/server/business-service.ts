import {randomUUID} from 'node:crypto';
import {businessSlug} from '../lib/business-slug';
import {assertBeautyCategories,assignCategories,refreshPublication} from './business-lifecycle';
import {deliverNotification} from './notification-service';
import {isPostgresClient} from './database-kind';
import type { PrismaClient,Prisma } from '@prisma/client';
import { businessInput, locationInput, serviceInput, moderationInput } from './validation';
import { requireBusinessMember, requireLocationMember, requireRole } from './permissions';
import { DomainError } from './errors';

let businessWrites:Promise<unknown>=Promise.resolve();
export class BusinessService {
  private readonly database: PrismaClient;
  constructor(database: PrismaClient) { this.database = database; }

  private write<T>(work:(tx:Prisma.TransactionClient)=>Promise<T>):Promise<T>{const run=()=>this.database.$transaction(work,{timeout:20000,...(isPostgresClient(this.database)?{isolationLevel:'ReadCommitted' as const}:{})});if(isPostgresClient(this.database))return run();const result=businessWrites.then(run,run);businessWrites=result.catch(()=>{});return result;}
  async create(actorId: string, input: unknown) {
    const data = businessInput.parse(input);const base=businessSlug(data.name)||'afacere';data.slug=base;
    for(let attempt=0;attempt<4;attempt++){try{return await this.write(async tx => {
      await requireRole(tx, actorId, 'PROVIDER');
      data.slug=attempt?`${base.slice(0,100)}-${randomUUID().slice(0,8)}`:base;if(await tx.business.findUnique({where:{slug:data.slug}}))data.slug=`${base.slice(0,100)}-${randomUUID().slice(0,8)}`;
      const actor = await tx.user.update({where:{id:actorId},data:{updatedAt:new Date()}});
      if(await tx.businessMember.count({where:{userId:actorId,role:'OWNER'}}))throw new DomainError('INVALID_STATE','Contul poate deține o singură afacere. Adaugă o locație la afacerea existentă.');
      await assertBeautyCategories(tx,[data.categoryId,...data.categoryIds],data.name+' '+data.description);
      const rate=await tx.billingRate.findFirst({where:{effectiveAt:{lte:new Date()}},orderBy:{effectiveAt:'desc'}});
      const category = await tx.category.findFirst({ where: { id: data.categoryId, active: true } });
      if (!category) throw new DomainError('NOT_FOUND', 'Categoria activă nu a fost găsită.');
      const {categoryIds,...values}=data;
      const business = await tx.business.create({ data: { ...values,status:'DRAFT',commercialModel:'WELCOME_V2',billingWelcomeLimit:rate?.welcomeCount??0, createdById: actorId, isTestData: actor.isTestIdentity, members: { create: { userId: actorId, role: 'OWNER' } } } });
      await tx.auditLog.create({ data: { actorId, action: 'BUSINESS_CREATED', entityType: 'Business', entityId: business.id } });
      await assignCategories(tx,business.id,[data.categoryId,...categoryIds]);
      const similar=await tx.business.findMany({where:{id:{not:business.id},name:{equals:data.name,}},select:{id:true},take:10});
      if(similar.length)await tx.auditLog.create({data:{actorId,action:'POSSIBLE_DUPLICATE_BUSINESS',entityType:'Business',entityId:business.id,metadata:{similarIds:similar.map(b=>b.id)}}});
      return business;
    });}catch(error){if(attempt===3||!(error&&typeof error==='object'&&'code' in error&&error.code==='P2002'))throw error;}}throw new DomainError('CONFLICT','Afacerea nu a putut fi creată. Reîncearcă.');
  }

  async slugAvailability(actorId:string,value:string,businessId?:string){await requireRole(this.database,actorId,'PROVIDER');if(businessId)await requireBusinessMember(this.database,actorId,businessId);const slug=businessSlug(value);if(!slug||slug!==value)return {slug:value,available:false};const found=await this.database.business.findUnique({where:{slug}});return {slug,available:!found||found.id===businessId};}
  async listOwned(actorId: string) {
    await requireRole(this.database, actorId, 'PROVIDER');
    return this.database.business.findMany({ where: { members: { some: { userId: actorId } } }, include: { locations: true }, orderBy: { createdAt: 'asc' } });
  }

  async addLocation(actorId: string, input: unknown) {
    const data = locationInput.parse(input);
    return this.write(async tx => {
      await requireBusinessMember(tx, actorId, data.businessId);
      if (!await tx.locality.findUnique({ where: { id: data.localityId } })) throw new DomainError('NOT_FOUND', 'Localitatea nu a fost găsită.');
      const location = await tx.businessLocation.create({ data });
      await tx.auditLog.create({ data: { actorId, action: 'LOCATION_CREATED', entityType: 'BusinessLocation', entityId: location.id } });
      await refreshPublication(tx,data.businessId,actorId);
      return location;
    });
  }

  async addService(actorId: string, input: unknown) {
    const data = serviceInput.parse(input);
    return this.write(async tx => {
      await requireLocationMember(tx, actorId, data.locationId);
      await assertBeautyCategories(tx,[data.categoryId],data.name+' '+data.description);
      if (!await tx.category.findFirst({ where: { id: data.categoryId, active: true } })) throw new DomainError('NOT_FOUND', 'Categoria activă nu a fost găsită.');
      const service = await tx.service.create({ data });
      await tx.auditLog.create({ data: { actorId, action: 'SERVICE_CREATED', entityType: 'Service', entityId: service.id } });
      await refreshPublication(tx,(await tx.businessLocation.findUniqueOrThrow({where:{id:data.locationId}})).businessId,actorId);
      return service;
    });
  }

  async moderate(actorId: string, input: unknown) {
    const data = moderationInput.parse(input);
    return this.write(async tx => {
      await requireRole(tx, actorId, 'ADMIN');
      await tx.business.update({where:{id:data.businessId},data:{updatedAt:new Date()}});
      const previous = await tx.business.findUnique({ where: { id: data.businessId } });
      if (!previous) throw new DomainError('NOT_FOUND', 'Afacerea nu a fost găsită.');
      
      if (previous.status !== 'PENDING') throw new DomainError('INVALID_STATE', 'Numai afacerile aflate în verificare pot fi aprobate manual.');
      const business = await tx.business.update({ where: { id: previous.id }, data: { status: data.decision, reviewedById: actorId, reviewedAt: new Date(), rejectionReason: data.decision === 'REJECTED' ? data.reason : null, published: data.decision === 'APPROVED' } });
      await tx.auditLog.create({ data: { actorId, action: `BUSINESS_${data.decision}`, entityType: 'Business', entityId: business.id, metadata: { from: previous.status, to: data.decision, reason: data.decision === 'REJECTED' ? data.reason : null } } });
      const members=await tx.businessMember.findMany({where:{businessId:business.id}});
      for(const member of members)await deliverNotification(tx,{userId:member.userId,kind:`BUSINESS_${data.decision}`,title:data.decision==='APPROVED'?'Afacerea a fost aprobată.':'Afacerea a fost respinsă.',body:`${business.name}\n${data.decision==='REJECTED'?data.reason:'Profilul aprobat poate fi afișat în catalog.'}`,relatedType:'Business',relatedId:business.id,eventKey:`BUSINESS:${business.id}:${data.decision}:${business.updatedAt.toISOString()}`});
      return business;
    });
  }
}
