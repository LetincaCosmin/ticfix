import 'server-only';
import { db } from './db';
import { bookings } from './booking-runtime';
import { requireSessionRole } from './session';
import type {DashboardRole} from '@/lib/dashboards';
export async function dashboardBookings(role:DashboardRole){
 const user=await requireSessionRole(role);await bookings.completeElapsed(user.id);
 const items=await db.booking.findMany({where:role==='CLIENT'?{clientId:user.id}:role==='PROVIDER'?{location:{business:{members:{some:{userId:user.id}}}}}:{},include:{location:true,history:{include:{actor:{select:{name:true}}},orderBy:{createdAt:'asc'}}},orderBy:{startsAt:'desc'}});
 return items.map(b=>({id:b.id,locationId:b.locationId,serviceId:b.serviceId,serviceNameSnapshot:b.serviceNameSnapshot,clientName:b.clientName,startsAt:b.startsAt.toISOString(),endsAt:b.endsAt.toISOString(),occupiedStartsAt:b.occupiedStartsAt.toISOString(),occupiedEndsAt:b.occupiedEndsAt.toISOString(),status:b.status,durationMinutes:b.durationMinutes,priceBani:b.priceBani,source:b.source,internalNotes:role==='PROVIDER'?b.internalNotes:undefined,timeZone:b.location.timeZone,locationName:b.location.name,history:b.history.map(h=>({id:h.id,action:h.action,createdAt:h.createdAt.toISOString(),reason:h.reason,actorName:h.actor.name}))}));
}

