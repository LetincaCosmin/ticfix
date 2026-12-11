import 'server-only';
import {db} from './db';
import {CalendarService} from './calendar-service';
export const calendar=new CalendarService(db);
export async function providerCalendarData(actorId:string){
 const locations=await db.businessLocation.findMany({where:{business:{members:{some:{userId:actorId}}}},include:{services:true,schedules:{include:{breaks:true}},blocks:true,business:{select:{name:true}}}});
 return locations.map(l=>({id:l.id,businessId:l.businessId,businessName:l.business.name,name:`${l.business.name} · ${l.name}`,timeZone:l.timeZone,capacity:l.capacity,slotStepMinutes:l.slotStepMinutes,services:l.services.map(s=>({id:s.id,name:s.name,active:s.active,durationMinutes:s.durationMinutes,priceBani:s.priceBani})),days:Array.from({length:7},(_,i)=>{const d=l.schedules.find(d=>d.dayOfWeek===i);return {dayOfWeek:i,opensMinute:d?.opensMinute??540,closesMinute:d?.closesMinute??1080,closed:d?.closed??true,breaks:d?.breaks.map(b=>({startsMinute:b.startsMinute,endsMinute:b.endsMinute,label:b.label}))??[]};}),blocks:l.blocks.map(b=>({id:b.id,startsAt:b.startsAt.toISOString(),endsAt:b.endsAt.toISOString(),reason:b.reason}))}));
}
