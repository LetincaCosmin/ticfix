import assert from 'node:assert/strict';
import {loadEnvironment} from './load-environment.mjs';
import {createDatabaseClient} from '../src/server/database.ts';
import {PublicCatalogRepository} from '../src/server/public-catalog-repository.ts';
import {BookingService} from '../src/server/booking-service.ts';
import {locationDate,shiftMonth} from '../src/lib/calendar.ts';
loadEnvironment();
const db=createDatabaseClient(),base='http://localhost:3000';
try{
 const counts=async()=>({bookings:await db.booking.count(),users:await db.user.count(),businesses:await db.business.count(),billing:await db.billingEntry.count()});
 const before=await counts(),repo=new PublicCatalogRepository(db,'production'),index=await repo.profileIndex();
 const entry=index[0];assert.ok(entry,'A real published business is required');
 const business=await repo.getBusiness(entry.slug),location=business.locations.find(l=>l.services.length&&l.newBookingsAvailable);assert.ok(location);
 const service=location.services[0],engine=new BookingService(db),today=locationDate();
 const month=await engine.month({locationId:location.id,serviceId:service.id,month:shiftMonth(today.slice(0,7),1)});
 const date=Object.keys(month.days).find(d=>month.days[d]);assert.ok(date,'A real available date is required');
 const actual=(await engine.slots({locationId:location.id,serviceId:service.id,date})).slots;
 const availability=await fetch(base+'/api/availability?'+new URLSearchParams({locationId:location.id,serviceId:service.id,date}));assert.equal(availability.status,200);assert.deepEqual((await availability.json()).slots,actual);
 const params=new URLSearchParams({locationId:location.id,serviceId:service.id,date,startsAt:actual[0].startsAt});
 const page=await fetch(base+'/rezervare?'+params);assert.equal(page.status,200);const html=await page.text();
 assert.ok(html.includes('appointment-steps'));assert.ok(html.includes('Verifică programarea'));assert.ok(html.includes('Confirmă programarea'));assert.ok(!html.includes('Confirmă programarea locală'));
 const navbar=html.match(/<header[\s\S]*?<\/header>/)?.[0]??'';assert.ok(!navbar.includes('new-booking-button'));
 const response=await fetch(base+'/api/bookings',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify({locationId:location.id,serviceId:service.id,startsAt:actual[0].startsAt,idempotencyKey:crypto.randomUUID()})});assert.equal(response.status,401);
 const cron=await fetch(base+'/api/bookings/cron',{method:'POST'});assert.ok([401,503].includes(cron.status));
 const legacy=await fetch(base+'/business/programari?date='+date,{redirect:'manual'});assert.ok([307,308].includes(legacy.status));
 assert.deepEqual(await counts(),before);
 console.log(JSON.stringify({business:business.name,date,availableSlots:actual.length,anonymousBooking:response.status,cronProtected:cron.status,recordCountsUnchanged:true}));
}finally{await db.$disconnect();}
