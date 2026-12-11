import {mediaWrite,removePhoto} from './gallery-service';
import type {MediaStore} from './media-store';
import type {PrismaClient} from '@prisma/client';
import {randomUUID} from 'node:crypto';
import {mkdir,writeFile,readFile,unlink} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import sharp from 'sharp';
import {z} from 'zod';
import {requireBusinessMember} from './permissions';
import {DomainError} from './errors';
const uploadInput=z.object({scope:z.enum(['AVATAR','LOGO','COVER','GALLERY']),businessId:z.string().min(1).max(100).optional(),locationId:z.string().min(1).max(100).optional(),alt:z.string().trim().max(150).default(''),replacePhotoId:z.string().max(100).optional(),cover:z.boolean().default(false)}).strict();
export async function cleanImage(buffer:Buffer){
 if(buffer.length>5_000_000||buffer.length<12)throw new DomainError('INVALID_STATE','Imaginea trebuie să aibă maximum 5 MB.');
 try{const image=sharp(buffer,{limitInputPixels:16_000_000,animated:false});const metadata=await image.metadata();if(!['png','jpeg','webp'].includes(metadata.format??'')||!metadata.width||!metadata.height||(metadata.pages??1)>1)throw Error('format');return await image.rotate().resize({width:2000,height:2000,fit:'inside',withoutEnlargement:true}).webp({quality:88}).toBuffer();}
 catch{throw new DomainError('INVALID_STATE','Fișier invalid. Folosește PNG, JPEG sau WebP static, maximum 16 megapixeli.');}
}
export class MediaService{
 private db:PrismaClient;private root:string;private store?:MediaStore;
 constructor(db:PrismaClient,root=resolve('.local-media'),store?:MediaStore){this.db=db;this.root=root;this.store=store;}
 async upload(actorId:string,input:unknown,bytes:Buffer){
  const parsed=uploadInput.parse(input),data={...parsed,scope:parsed.scope==='COVER'?'GALLERY' as const:parsed.scope,cover:parsed.cover||parsed.scope==='COVER'};const actor=await this.db.user.findUniqueOrThrow({where:{id:actorId}});
  if(data.scope!=='AVATAR'){if(!data.businessId)throw new DomainError('INVALID_STATE','Alege afacerea.');await requireBusinessMember(this.db,actorId,data.businessId);}else if(data.businessId||data.replacePhotoId)throw new DomainError('FORBIDDEN','Avatarul aparține numai profilului curent.');
  if(data.locationId&&!await this.db.businessLocation.findFirst({where:{id:data.locationId,businessId:data.businessId}}))throw new DomainError('FORBIDDEN','Locație nepermisă.');
  const buffer=await cleanImage(bytes),assetId=randomUUID(),filename=this.store?`${actor.authId}/${data.scope}/${data.businessId??'self'}/${assetId}.webp`:`${assetId}.webp`,url=`/api/media/${assetId}`;
  if(this.store&&!actor.authId)throw new DomainError('FORBIDDEN','Identitate reala necesara.');
  const path=join(this.root,filename);if(this.store)await this.store.put(filename,buffer);else{await mkdir(this.root,{recursive:true});await writeFile(path,buffer,{flag:'wx'});}
  try{const result=await mediaWrite(this.db,async tx=>{
   if(data.scope==='AVATAR')await tx.user.update({where:{id:actorId},data:{avatarUrl:url}});
   else{
    await requireBusinessMember(tx,actorId,data.businessId!);
    await tx.business.update({where:{id:data.businessId!},data:{updatedAt:new Date()}});
    if(data.scope==='GALLERY'){
     const business=await tx.business.findUniqueOrThrow({where:{id:data.businessId!}});
     if(data.replacePhotoId){const old=await tx.businessPhoto.findFirst({where:{id:data.replacePhotoId,businessId:data.businessId}});if(!old)throw new DomainError('FORBIDDEN','Fotografie nepermisă.');await tx.businessPhoto.update({where:{id:old.id},data:{url,alt:data.alt||'Fotografie afacere'}});if(business.imageUrl===old.url)await tx.business.update({where:{id:business.id},data:{imageUrl:url}});}
     else{const count=await tx.businessPhoto.count({where:{businessId:data.businessId}});if(count>=10)throw new DomainError('INVALID_STATE','Galeria poate avea maximum 10 fotografii în total per afacere.');const last=await tx.businessPhoto.findFirst({where:{businessId:data.businessId},orderBy:{sortOrder:'desc'}});await tx.businessPhoto.create({data:{businessId:data.businessId!,locationId:data.locationId,url,alt:data.alt||'Fotografie afacere',sortOrder:(last?.sortOrder??-1)+1}});if(count===0||!business.imageUrl)await tx.business.update({where:{id:business.id},data:{imageUrl:url}});}
     if(data.cover)await tx.business.update({where:{id:data.businessId!},data:{imageUrl:url}});
    }else await tx.business.update({where:{id:data.businessId!},data:data.scope==='LOGO'?{logoUrl:url}:{imageUrl:url}});
   }
   await tx.mediaAsset.create({data:{id:assetId,ownerId:actorId,businessId:data.scope==='AVATAR'?null:data.businessId,scope:data.scope,filename,mimeType:'image/webp',size:buffer.length}});
   await tx.auditLog.create({data:{actorId,action:'MEDIA_UPLOADED',entityType:'MediaAsset',entityId:assetId,metadata:{scope:data.scope}}});return {url,id:assetId};
  });await this.cleanup(actorId).catch(()=>{});return result;}catch(e){if(this.store)await this.store.remove(filename).catch(()=>{});else await unlink(path).catch(()=>{});throw e;}
 }
 async remove(actorId:string,input:unknown){
  const data=z.object({scope:z.enum(['AVATAR','LOGO','COVER','GALLERY']),businessId:z.string().optional(),photoId:z.string().optional()}).strict().parse(input);
  const result=await mediaWrite(this.db,async tx=>{let url:string|null=null;
   if(data.scope==='AVATAR'){if(data.businessId||data.photoId)throw new DomainError('FORBIDDEN','Acces nepermis.');const user=await tx.user.update({where:{id:actorId},data:{avatarUrl:null}}); // resolve old reference below via owned active assets
    void user;await tx.mediaAsset.updateMany({where:{ownerId:actorId,scope:'AVATAR',removedAt:null},data:{removedAt:new Date()}});
   }else{if(!data.businessId)throw new DomainError('INVALID_STATE','Alege afacerea.');await requireBusinessMember(tx,actorId,data.businessId);const b=await tx.business.findUniqueOrThrow({where:{id:data.businessId}});
    if(data.scope==='GALLERY'){const p=await removePhoto(tx,b.id,data.photoId??'');url=p.url;}
    else{url=data.scope==='LOGO'?b.logoUrl:b.imageUrl;await tx.business.update({where:{id:b.id},data:data.scope==='LOGO'?{logoUrl:null}:{imageUrl:null}});}
    if(url?.startsWith('/api/media/')){const current=await tx.business.findUniqueOrThrow({where:{id:b.id},include:{photos:true}});if(![current.imageUrl,current.logoUrl,...current.photos.map(p=>p.url)].includes(url))await tx.mediaAsset.updateMany({where:{id:url.split('/').at(-1),businessId:b.id},data:{removedAt:new Date()}});}
   }
   await tx.auditLog.create({data:{actorId,action:'MEDIA_REMOVED',entityType:'User',entityId:actorId,metadata:{scope:data.scope}}});return {removed:true};
  });await this.cleanup(actorId).catch(()=>{});return result;
 }
 async cleanup(actorId:string){
  if(!this.store)return;
  const assets=await this.db.mediaAsset.findMany({where:{ownerId:actorId}});
  for(const a of assets){const url=`/api/media/${a.id}`;const used=a.scope==='AVATAR'?await this.db.user.count({where:{avatarUrl:url}}):await this.db.business.count({where:{OR:[{imageUrl:url},{logoUrl:url},{photos:{some:{url}}}]}});if(used)continue;await this.db.mediaAsset.update({where:{id:a.id},data:{removedAt:a.removedAt??new Date()}});await this.store.remove(a.filename).catch(()=>{});}
 }
 async read(assetId:string,actorId?:string){
  const asset=await this.db.mediaAsset.findFirst({where:{id:assetId,removedAt:null}});if(!asset)throw new DomainError('NOT_FOUND','Imagine inexistentă.');
  if(asset.scope==='AVATAR'){if(asset.ownerId!==actorId)throw new DomainError('FORBIDDEN','Imagine privată.');const user=await this.db.user.findUnique({where:{id:asset.ownerId}});if(user?.avatarUrl!==`/api/media/${asset.id}`)throw new DomainError('NOT_FOUND','Imagine înlocuită.');}
  else{const business=await this.db.business.findUnique({where:{id:asset.businessId??''},include:{photos:true}});if(!business||![business.imageUrl,business.logoUrl,...business.photos.map(p=>p.url)].includes(`/api/media/${asset.id}`))throw new DomainError('NOT_FOUND','Imagine înlocuită.');if(business.status!=='APPROVED'||!business.published){if(!actorId)throw new DomainError('FORBIDDEN','Imagine nepublicată.');const admin=await this.db.userRole.findUnique({where:{userId_role:{userId:actorId,role:'ADMIN'}}});if(!admin)await requireBusinessMember(this.db,actorId,business.id);}}
  if(!(this.store?/^[a-f0-9-]+\/(AVATAR|LOGO|COVER|GALLERY)\/[a-zA-Z0-9_-]+\/[a-f0-9-]+\.webp$/:/^[a-f0-9-]+\.webp$/).test(asset.filename))throw new DomainError('NOT_FOUND','Imagine invalidă.');
  return {bytes:this.store?await this.store.read(asset.filename):await readFile(join(this.root,asset.filename)),mimeType:asset.mimeType,private:asset.scope==='AVATAR'};
 }
}
