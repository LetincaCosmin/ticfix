import type {PrismaClient} from '@prisma/client';
import {requireRole,requireBusinessMember} from './permissions';
import {publicProfilePath} from '../lib/public-business';
export class ProviderRepository{
 private db:PrismaClient;
 constructor(db:PrismaClient){this.db=db;}
 async identity(actorId:string){await requireRole(this.db,actorId,'PROVIDER');const b=await this.db.business.findFirst({where:{members:{some:{userId:actorId}}},select:{id:true,slug:true,name:true,logoUrl:true,published:true,status:true,administrativelyHidden:true,needsReclassification:true},orderBy:{createdAt:'asc'}});if(!b)return null;const published=b.published&&b.status==='APPROVED'&&!b.administrativelyHidden&&!b.needsReclassification;return {name:b.name,logo:b.logoUrl,profilePath:published?publicProfilePath(b):`/previzualizare/afacere/${encodeURIComponent(b.id)}`,published};}
 async ratings(actorId:string,businessId?:string){await requireRole(this.db,actorId,'PROVIDER');if(businessId)await requireBusinessMember(this.db,actorId,businessId);return this.db.review.findMany({where:{...(businessId?{businessId}:{}),published:true,booking:{status:'COMPLETED'},business:{members:{some:{userId:actorId}}}},select:{id:true,rating:true,createdAt:true},orderBy:{createdAt:'desc'}});}
}
