import type {PrismaClient,Prisma} from '@prisma/client';
import {z} from 'zod';
import {requireBusinessMember} from './permissions';
import {DomainError} from './errors';
import {isPostgresClient} from './database-kind';
export const photoOrder=[{sortOrder:'asc' as const},{createdAt:'asc' as const},{id:'asc' as const}];
let writes:Promise<unknown>=Promise.resolve();
export function mediaWrite<T>(db:PrismaClient,work:(tx:Prisma.TransactionClient)=>Promise<T>){const run=()=>db.$transaction(work,{timeout:20000,...(isPostgresClient(db)?{isolationLevel:'ReadCommitted' as const}:{})});if(isPostgresClient(db))return run();const result=writes.then(run,run);writes=result.catch(()=>{});return result;}
export async function removePhoto(tx:Prisma.TransactionClient,businessId:string,photoId:string){
 const b=await tx.business.update({where:{id:businessId},data:{updatedAt:new Date()}}),photo=await tx.businessPhoto.findFirst({where:{id:photoId,businessId}});if(!photo)throw new DomainError('NOT_FOUND','Fotografia nu a fost găsită.');
 await tx.businessPhoto.delete({where:{id:photo.id}});await tx.businessLocation.updateMany({where:{businessId,imageUrl:photo.url},data:{imageUrl:null}});if(b.imageUrl===photo.url){const next=await tx.businessPhoto.findFirst({where:{businessId},orderBy:photoOrder});await tx.business.update({where:{id:businessId},data:{imageUrl:next?.url??null}});}
 return photo;
}
export class GalleryService{
 private db:PrismaClient;
 constructor(db:PrismaClient){this.db=db;}
 async execute(actorId:string,input:unknown){const d=z.discriminatedUnion('action',[
  z.object({action:z.literal('main'),businessId:z.string().min(1),photoId:z.string().min(1)}).strict(),
  z.object({action:z.literal('reorder'),businessId:z.string().min(1),photoIds:z.array(z.string().min(1)).max(1000)}).strict()
 ]).parse(input);return mediaWrite(this.db,async tx=>{await requireBusinessMember(tx,actorId,d.businessId);await tx.business.update({where:{id:d.businessId},data:{updatedAt:new Date()}});const photos=await tx.businessPhoto.findMany({where:{businessId:d.businessId},orderBy:photoOrder});
 if(d.action==='main'){const photo=photos.find(p=>p.id===d.photoId);if(!photo)throw new DomainError('FORBIDDEN','Fotografie nepermisă.');await tx.business.update({where:{id:d.businessId},data:{imageUrl:photo.url}});}
 else{if(new Set(d.photoIds).size!==photos.length||d.photoIds.length!==photos.length||photos.some(p=>!d.photoIds.includes(p.id)))throw new DomainError('CONFLICT','Galeria s-a schimbat. Reîncarcă pagina înainte de reordonare.');for(const [sortOrder,id]of d.photoIds.entries())await tx.businessPhoto.update({where:{id},data:{sortOrder}});}
 await tx.auditLog.create({data:{actorId,action:d.action==='main'?'GALLERY_MAIN_SELECTED':'GALLERY_REORDERED',entityType:'Business',entityId:d.businessId}});return {message:'Galeria a fost actualizată.'};});}
}
