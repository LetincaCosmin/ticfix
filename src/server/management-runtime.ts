import {photoOrder} from './gallery-service';
import 'server-only';
import {welcomeSituation,paidReady} from './welcome-benefit';
import {invoiceBalance} from '../lib/billing';
import {db} from './db';
import {ManagementService} from './management-service';
import type {DashboardRole} from '@/lib/dashboards';
import {bookings} from './booking-runtime';
export async function businessSlugAvailability(actorId:string,value:string,businessId?:string){const {BusinessService}=await import('./business-service');return new BusinessService(db).slugAvailability(actorId,value,businessId);}
export const management=new ManagementService(db);
export async function workspaceData(actorId:string,role:DashboardRole){
 await bookings.completeElapsed(actorId);
 const own={members:{some:{userId:actorId}}};
 const [businesses,categories,localities,user,notifications,reviewBookings,reviews,audit,users,bookingCounts]=await Promise.all([
  role==='CLIENT'?[]:db.business.findMany({where:role==='PROVIDER'?own:{},include:{locations:{include:{services:true,schedules:true}},photos:{orderBy:photoOrder},categories:true,members:true},orderBy:{createdAt:'desc'}}),
  db.category.findMany({orderBy:[{sortOrder:'asc'},{name:'asc'}]}),db.locality.findMany({orderBy:{name:'asc'}}),db.user.findUniqueOrThrow({where:{id:actorId}}),
  db.notification.findMany({where:{userId:actorId},orderBy:{createdAt:'desc'}}),
  db.booking.findMany({where:{clientId:actorId,status:'COMPLETED',review:null},select:{id:true,serviceNameSnapshot:true,startsAt:true}}),
  db.review.findMany({where:role==='CLIENT'?{userId:actorId}:role==='PROVIDER'?{business:own}:{},include:{business:{select:{name:true}}},orderBy:{createdAt:'desc'}}),
  role==='ADMIN'?db.auditLog.findMany({include:{actor:{select:{name:true}}},orderBy:{createdAt:'desc'},take:200}):[],
  role==='ADMIN'?db.user.findMany({include:{roles:true}}):[],
  db.booking.groupBy({by:['status'],where:role==='CLIENT'?{clientId:actorId}:role==='PROVIDER'?{location:{business:own}}:{},_count:true})
 ]);
 const enriched=await Promise.all(businesses.map(async b=>{const owners=b.members.filter(m=>m.role==='OWNER');const multipleOwnerBusinesses=await db.businessMember.count({where:{userId:{in:owners.map(m=>m.userId)},role:'OWNER',businessId:{not:b.id}}})>0;const due=await db.invoice.findMany({where:{businessId:b.id,documentKind:'FISCAL',dueAt:{lt:new Date()}},include:{payments:true}});return {...b,hasWorkingHours:b.locations.some(l=>l.active&&l.schedules.some(s=>!s.closed&&s.opensMinute<s.closesMinute)),benefit:await welcomeSituation(db,b),paidReady:await paidReady(db,b),overdue:due.some(i=>invoiceBalance(i)>0),multipleOwnerBusinesses};}));
 const reports=role==='ADMIN'?await db.businessReport.findMany({include:{business:{select:{name:true}},reporter:{select:{name:true}}},orderBy:{createdAt:'desc'},take:200}):[];
 const favorites=role==='CLIENT'?await db.favorite.findMany({where:{userId:actorId,business:{status:'APPROVED',published:true}},include:{business:{select:{id:true,name:true}}}}):[];
 return {reports:reports.map(r=>({id:r.id,business:r.business.name,reporter:r.reporter.name,reason:r.reason,status:r.status,resolution:r.resolution,createdAt:r.createdAt.toISOString()})),asOf:new Date().toISOString(),favorites:favorites.map(f=>f.business),businesses:enriched.map(b=>({...b,createdAt:b.createdAt.toISOString(),updatedAt:b.updatedAt.toISOString(),reviewedAt:b.reviewedAt?.toISOString()??null,photos:b.photos.map(p=>({...p,createdAt:p.createdAt.toISOString()})),locations:b.locations.map(l=>({...l,createdAt:l.createdAt.toISOString(),updatedAt:l.updatedAt.toISOString(),services:l.services.map(s=>({...s,createdAt:s.createdAt.toISOString(),updatedAt:s.updatedAt.toISOString()}))}))})),categories,localities:localities.map(l=>({id:l.id,name:l.name,county:l.county})),user:{name:user.name,email:user.email,phone:user.phone??'',preferredTheme:user.preferredTheme,firstName:user.firstName,lastName:user.lastName,localityId:user.localityId,avatarUrl:user.avatarUrl,notifyBookings:user.notifyBookings,notifyBusiness:user.notifyBusiness,notifyAdmin:user.notifyAdmin},notifications:notifications.map(n=>({...n,createdAt:n.createdAt.toISOString(),readAt:n.readAt?.toISOString()??null})),reviewBookings:reviewBookings.map(b=>({...b,startsAt:b.startsAt.toISOString()})),reviews:reviews.map(r=>({id:r.id,published:r.published,rating:r.rating,businessName:r.business.name,createdAt:r.createdAt.toISOString()})),audit:audit.map(a=>({id:a.id,action:a.action,actor:a.actor.name,entityType:a.entityType,entityId:a.entityId,createdAt:a.createdAt.toISOString(),metadata:JSON.stringify(a.metadata)})),users:users.map(u=>({id:u.id,name:u.name,email:u.email,roles:u.roles.map(r=>r.role).join(', ')})),statistics:bookingCounts.map(c=>({status:c.status,count:c._count}))};
}
