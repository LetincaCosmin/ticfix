import type {Prisma,PrismaClient} from '@prisma/client';
import {isDeepStrictEqual} from 'node:util';
import {z} from 'zod';
import {requireRole} from './permissions';
import {DomainError} from './errors';
type Tx=Prisma.TransactionClient;
type Notice={userId:string;kind:string;title:string;body:string;source?:string;level?:'INFO'|'IMPORTANT'|'URGENT';relatedType?:string;relatedId?:string;eventKey:string};
export async function deliverNotification(tx:Tx,data:Notice){
 const user=await tx.user.findUniqueOrThrow({where:{id:data.userId}});
 const allowed=data.kind.startsWith('BOOKING_')?user.notifyBookings:data.kind.startsWith('BUSINESS_')?user.notifyBusiness:data.kind==='ADMIN_NOTICE'?(data.level!=='INFO'||user.notifyAdmin):true;
 if(!allowed)return null;
 return tx.notification.upsert({where:{userId_eventKey:{userId:data.userId,eventKey:data.eventKey}},update:{},create:data});
}
export class NotificationService{
 private db:PrismaClient;
 constructor(db:PrismaClient){this.db=db;}
 async list(actorId:string,archived=false){return this.db.notification.findMany({where:{userId:actorId,archivedAt:archived?{not:null}:null},orderBy:{createdAt:'desc'}});}
 async unread(actorId:string){return this.db.notification.count({where:{userId:actorId,readAt:null,archivedAt:null}});}
 async open(actorId:string,notificationId:string){
  const item=await this.db.notification.findFirst({where:{id:notificationId,userId:actorId}});if(!item)throw new DomainError('NOT_FOUND','Notificare inexistentă.');
  if(!item.readAt)return this.db.notification.update({where:{id:item.id},data:{readAt:new Date()}});return item;
 }
 async archive(actorId:string,input:unknown){const {notificationId,archived}=z.object({notificationId:z.string().min(1).max(100),archived:z.boolean()}).strict().parse(input);const result=await this.db.notification.updateMany({where:{id:notificationId,userId:actorId},data:{archivedAt:archived?new Date():null}});if(!result.count)throw new DomainError('NOT_FOUND','Notificare inexistentă.');return result;}
 async send(actorId:string,input:unknown){
  const data=z.object({title:z.string().trim().min(3).max(150),body:z.string().trim().min(3).max(10000),level:z.enum(['INFO','IMPORTANT','URGENT']),audience:z.enum(['USERS','CLIENTS','PROVIDERS','ALL']),userIds:z.array(z.string().min(1).max(100)).max(1000).default([]),idempotencyKey:z.string().uuid()}).strict().parse(input);
  return this.db.$transaction(async tx=>{await requireRole(tx,actorId,'ADMIN');const sender=await tx.user.update({where:{id:actorId},data:{updatedAt:new Date()}});
   const key=`ADMIN:${actorId}:${data.idempotencyKey}`;
   const old=await tx.auditLog.findFirst({where:{actorId,action:'ADMIN_NOTICE_SENT',entityType:'NotificationBatch',entityId:data.idempotencyKey}});
   if(old){if(!isDeepStrictEqual(old.metadata,{title:data.title,body:data.body,level:data.level,audience:data.audience,userIds:[...new Set(data.userIds)].sort()}))throw new DomainError('CONFLICT','Cheia a fost deja folosită pentru alt anunț.');return {sent:await tx.notification.count({where:{eventKey:key}}),repeated:true};}
   if(data.audience==='USERS'&&!data.userIds.length)throw new DomainError('INVALID_STATE','Selectează destinatarii.');
   const users=await tx.user.findMany({where:data.audience==='USERS'?{id:{in:data.userIds}}:data.audience==='ALL'?{}:{roles:{some:{role:data.audience==='CLIENTS'?'CLIENT':'PROVIDER'}}}});
   if(data.audience==='USERS'&&users.length!==new Set(data.userIds).size)throw new DomainError('INVALID_STATE','Destinatar invalid.');
   let sent=0;for(const user of users)if(await deliverNotification(tx,{userId:user.id,kind:'ADMIN_NOTICE',title:data.title,body:data.body,level:data.level,source:`Administrația TicFix · ${sender.name}`,eventKey:key}))sent++;
   await tx.auditLog.create({data:{actorId,action:'ADMIN_NOTICE_SENT',entityType:'NotificationBatch',entityId:data.idempotencyKey,metadata:{title:data.title,body:data.body,level:data.level,audience:data.audience,userIds:[...new Set(data.userIds)].sort()}}});return {sent};
  });
 }
}
