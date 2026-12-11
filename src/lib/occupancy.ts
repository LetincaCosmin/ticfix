import {localParts} from '../server/availability';
import type {CalendarLocation} from '../components/schedule-editor';
import type {BookingRow} from '../components/booking-list';
export function dailyOccupancy(locations:CalendarLocation[],bookings:BookingRow[],day:string){
 let possible=0,occupied=0;
 for(const l of locations){const schedule=l.days.find(d=>d.dayOfWeek===new Date(day).getUTCDay());if(!schedule||schedule.closed)continue;const rows=bookings.filter(b=>b.locationId===l.id&&['CONFIRMED','COMPLETED','NO_SHOW'].includes(b.status)),midnight=Date.parse(day+'T00:00Z');
  // Iterate actual UTC minutes so DST and overlapping blocks cannot inflate capacity.
  for(let t=midnight-14*3600000;t<midnight+38*3600000;t+=60000){const p=localParts(t,l.timeZone);if(p.date!==day||p.minute<schedule.opensMinute||p.minute>=schedule.closesMinute||schedule.breaks.some(b=>p.minute>=b.startsMinute&&p.minute<b.endsMinute)||l.blocks.some(b=>t>=Date.parse(b.startsAt)&&t<Date.parse(b.endsAt)))continue;possible+=l.capacity;occupied+=Math.min(l.capacity,rows.filter(b=>t>=Date.parse(b.occupiedStartsAt??b.startsAt)&&t<Date.parse(b.occupiedEndsAt??b.endsAt)).length);}
 }
 return possible?Math.round(occupied*100/possible):null;
}
