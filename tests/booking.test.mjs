import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {createDatabaseClient} from '../src/server/database.ts';
import {seedDevelopment,seedIds} from '../prisma/seed-data.ts';
import {BookingService} from '../src/server/booking-service.ts';
import {CalendarService} from '../src/server/calendar-service.ts';
import {ManagementService} from '../src/server/management-service.ts';
import {PublicCatalogRepository} from '../src/server/public-catalog-repository.ts';
import {calculateSlots,hasCapacity} from '../src/server/availability.ts';
let db,second,engine,folder,url;
const root=resolve('.test-data');let now=new Date('2030-06-01T00:00:00Z');
const input=(startsAt)=>({locationId:seedIds.resita,serviceId:'local-service-hair',startsAt,idempotencyKey:randomUUID()});
before(async()=>{
 await mkdir(root,{recursive:true});folder=await mkdtemp(resolve(root,'bookings-'));url=`file:${resolve(folder,'db.sqlite').replaceAll('\\','/')}`;
 const sqlite=new DatabaseSync(resolve(folder,'db.sqlite'));sqlite.exec('PRAGMA journal_mode=WAL');sqlite.close();
 execFileSync(process.execPath,[resolve('node_modules/prisma/build/index.js'),'migrate','deploy'],{env:{...process.env,DATABASE_URL:url},stdio:'pipe'});
 db=createDatabaseClient(url);second=createDatabaseClient(url);await seedDevelopment(db);engine=new BookingService(db,()=>now);
});
after(async()=>{await db?.$disconnect();await second?.$disconnect();if(folder){assert.equal(dirname(folder),root);await rm(folder,{recursive:true,force:true});}});
test('capacity sweep checks partial overlaps without counting disjoint reservations together',()=>{
 assert.equal(hasCapacity({start:0,end:60},[{start:0,end:30},{start:30,end:60}],2),true);
 assert.equal(hasCapacity({start:0,end:60},[{start:10,end:40},{start:30,end:50}],2),false);
 assert.equal(hasCapacity({start:0,end:60},[{start:10,end:40},{start:30,end:50}],3),true);
 assert.equal(hasCapacity({start:60,end:90},[{start:0,end:60}],1),true);
});
test('normal hours, breaks, buffers, holidays, variable duration and past rejection',async()=>{
 const read=()=>engine.slots({locationId:seedIds.resita,serviceId:'local-service-hair',date:'2030-06-03'});
 const initial=await read();assert.equal(initial.slots[0].startsAt,'2030-06-03T06:00:00.000Z');
 assert.ok(!initial.slots.some(s=>s.startsAt==='2030-06-03T09:15:00.000Z')); // buffer crosses 13h break
 assert.equal((await engine.slots({locationId:seedIds.resita,serviceId:'local-service-hair',date:'2030-06-02'})).slots.length,0);
 const block=await db.calendarBlock.create({data:{locationId:seedIds.resita,createdById:seedIds.provider,startsAt:new Date('2030-06-03T00:00Z'),endsAt:new Date('2030-06-04T00:00Z'),reason:'Concediu'}});
 assert.equal((await read()).slots.length,0);await db.calendarBlock.delete({where:{id:block.id}});
 await db.service.update({where:{id:'local-service-hair'},data:{durationMinutes:30}});
 assert.equal(Date.parse((await read()).slots[0].endsAt)-Date.parse((await read()).slots[0].startsAt),30*60_000);
 await db.service.update({where:{id:'local-service-hair'},data:{durationMinutes:45}});
 await assert.rejects(engine.create(seedIds.client,input('2030-05-31T06:00:00.000Z')),e=>e.code==='CONFLICT');
});
test('monthly availability is derived from real daily slots and respects full-day blocks',async()=>{
 const month=await engine.month({locationId:seedIds.resita,serviceId:'local-service-hair',month:'2030-06'});
 assert.equal(month.days['2030-06-02'],false);assert.equal(month.days['2030-06-03'],true);
 assert.equal(Object.keys(month.days).length,30);
 const block=await db.calendarBlock.create({data:{locationId:seedIds.resita,createdById:seedIds.provider,startsAt:new Date('2030-06-03T00:00Z'),endsAt:new Date('2030-06-04T00:00Z'),reason:'Calendar test'}});
 assert.equal((await engine.month({locationId:seedIds.resita,serviceId:'local-service-hair',month:'2030-06'})).days['2030-06-03'],false);
 await db.calendarBlock.delete({where:{id:block.id}});
 await assert.rejects(engine.month({locationId:seedIds.resita,serviceId:'local-service-hair',month:'2030-13'}));
});
test('DST skips nonexistent local times and distinguishes both autumn occurrences',()=>{
 const base={timeZone:'Europe/Bucharest',now:0,step:15,capacity:1,schedule:{closed:false,opensMinute:120,closesMinute:300,breaks:[]},duration:45,before:0,after:0,blocks:[],bookings:[]};
 const spring=calculateSlots({...base,date:'2030-03-31'});
 assert.ok(!spring.some(s=>s.label.startsWith('03:')));
 const autumn=calculateSlots({...base,date:'2030-10-27'});
 const repeated=autumn.filter(s=>s.label.startsWith('03:00'));assert.equal(repeated.length,2);assert.notEqual(repeated[0].startsAt,repeated[1].startsAt);
 for(const s of [...spring,...autumn])assert.equal(Date.parse(s.endsAt)-Date.parse(s.startsAt),45*60_000);
});

test('calendar blocks notify affected users without cancelling or billing their booking',async()=>{
 now=new Date('2030-06-01T00:00Z');
 const b=await engine.create(seedIds.client,input('2030-06-29T06:00:00.000Z'));
 const calendar=new CalendarService(db);
 const block=await calendar.block(seedIds.provider,{locationId:seedIds.resita,startsAt:'2030-06-29T08:30',endsAt:'2030-06-29T12:00',reason:'Concediu verificat'});
 assert.ok(block.conflicts.includes(b.id));
 assert.equal((await db.booking.findUnique({where:{id:b.id}})).status,'CONFIRMED');
 assert.ok(await db.notification.findFirst({where:{userId:seedIds.client,relatedId:b.id,kind:'BOOKING_BLOCK_CONFLICT'}}));
 assert.equal((await engine.slots({locationId:seedIds.resita,serviceId:'local-service-hair',date:'2030-06-29'})).slots.some(s=>s.startsAt===b.startsAt.toISOString()),false);
 await calendar.removeBlock(seedIds.provider,{blockId:block.id});
 await engine.change(seedIds.client,{bookingId:b.id,action:'cancel'});
});

test('two-hour internal reminders are scoped, idempotent and follow rescheduling',async()=>{
 now=new Date('2030-06-01T00:00Z');
 const b=await engine.create(seedIds.client,input('2030-06-28T06:00:00.000Z'));
 now=new Date('2030-06-28T03:59:59Z');await engine.remindUpcoming(seedIds.client);
 assert.equal(await db.notification.count({where:{relatedId:b.id,kind:'BOOKING_REMINDER'}}),0);
 now=new Date('2030-06-28T04:00:00Z');await engine.remindUpcoming(seedIds.client);await engine.remindUpcoming(seedIds.provider);
 assert.equal(await db.notification.count({where:{userId:seedIds.client,relatedId:b.id,kind:'BOOKING_REMINDER'}}),1);
 await engine.change(seedIds.provider,{bookingId:b.id,action:'reschedule',startsAt:'2030-06-28T07:00:00.000Z',reason:'Ora schimbată'});
 now=new Date('2030-06-28T05:00Z');await engine.remindUpcoming(seedIds.provider);
 assert.equal(await db.notification.count({where:{userId:seedIds.client,relatedId:b.id,kind:'BOOKING_REMINDER'}}),2);
 await engine.change(seedIds.provider,{bookingId:b.id,action:'cancel',reason:'Încheiere test'});
 now=new Date('2030-06-01T00:00Z');
});
test('independent SQLite connections serialize concurrent confirms at capacities 1, 2, 3',async()=>{
 for(const capacity of [1,2,3]){
   await db.businessLocation.update({where:{id:seedIds.resita},data:{capacity}});
   const other=new BookingService(second,()=>now);
   const startsAt=`2030-06-0${3+capacity}T06:00:00.000Z`;
   const results=await Promise.allSettled(Array.from({length:capacity+2},(_,i)=>(i%2?other:engine).create(seedIds.client,input(startsAt))));
   assert.equal(results.filter(r=>r.status==='fulfilled').length,capacity);
   for(const result of results.filter(r=>r.status==='rejected'))assert.equal(result.reason.code,'CONFLICT');
 }
});
test('idempotency, snapshots, rescheduling, 24-hour boundary, ownership, audit and notifications',async()=>{
 await db.businessLocation.update({where:{id:seedIds.resita},data:{capacity:1}});
 const data=input('2030-06-10T06:00:00.000Z');const booking=await engine.create(seedIds.client,data);
 assert.equal((await engine.create(seedIds.client,data)).id,booking.id);
 await assert.rejects(engine.change(seedIds.admin,{bookingId:booking.id,action:'cancel'}),e=>e.code==='FORBIDDEN');
 await db.service.update({where:{id:data.serviceId},data:{durationMinutes:90,priceBani:99999}});
 const moved=await engine.change(seedIds.client,{bookingId:booking.id,action:'reschedule',startsAt:'2030-06-11T06:00:00.000Z'});
 assert.equal(moved.durationMinutes,45);assert.equal(+moved.endsAt-+moved.startsAt,45*60_000);assert.equal(moved.priceBani,8500);
 now=new Date('2030-06-10T06:00:00.001Z');
 await assert.rejects(engine.change(seedIds.client,{bookingId:booking.id,action:'cancel'}),e=>e.code==='INVALID_STATE');
 now=new Date('2030-06-10T06:00:00.000Z');
 assert.equal((await engine.change(seedIds.client,{bookingId:booking.id,action:'cancel'})).status,'CANCELLED_BY_CLIENT');
 assert.equal(await db.bookingStatusHistory.count({where:{bookingId:booking.id}}),3);
 assert.ok(await db.notification.count({where:{userId:seedIds.client,kind:'BOOKING_RESCHEDULED'}}));
 now=new Date('2030-06-01T00:00Z');
 const manual=await engine.create(seedIds.provider,{...input('2030-06-12T06:00:00.000Z'),clientName:'Client telefonic',internalNotes:'Doar intern'},true);
 assert.equal(manual.clientId,null);assert.equal(manual.source,'MANUAL');
 now=new Date('2030-06-12T05:59Z');
 assert.equal((await engine.change(seedIds.provider,{bookingId:manual.id,action:'cancel',reason:'Indisponibilitate'})).status,'CANCELLED_BY_PROVIDER');
 now=new Date('2030-06-01T00:00Z');
 const done=await engine.create(seedIds.client,input('2030-06-13T06:00:00.000Z'));
 now=new Date('2030-06-13T10:00Z');await engine.completeElapsed(seedIds.client);
 assert.equal((await db.booking.findUnique({where:{id:done.id}})).status,'COMPLETED');
 assert.equal((await engine.change(seedIds.provider,{bookingId:done.id,action:'no-show',reason:'Client absent, verificat telefonic'})).status,'NO_SHOW');
});
test('calendar settings persist, respect ownership and warn without rewriting existing bookings',async()=>{
 const calendar=new CalendarService(db);
 now=new Date('2030-06-01T00:00Z');
 const future=await engine.create(seedIds.client,input('2030-06-24T06:00:00.000Z'));
 const days=Array.from({length:7},(_,dayOfWeek)=>({dayOfWeek,opensMinute:540,closesMinute:1080,closed:dayOfWeek===0,breaks:dayOfWeek===0?[]:[{startsMinute:780,endsMinute:840,label:'Pauza'}]}));
 await assert.rejects(calendar.configure(seedIds.client,{locationId:seedIds.resita,capacity:2,slotStepMinutes:30,days}),e=>e.code==='FORBIDDEN');
 const before=await db.booking.findMany({orderBy:{id:'asc'}});
 await calendar.configure(seedIds.provider,{locationId:seedIds.resita,capacity:2,slotStepMinutes:30,days});
 assert.equal((await db.businessLocation.findUnique({where:{id:seedIds.resita}})).slotStepMinutes,30);
 const closed=days.map(d=>({...d,closed:true,breaks:[]}));
 const result=await calendar.configure(seedIds.provider,{locationId:seedIds.resita,capacity:1,slotStepMinutes:15,days:closed});
 assert.deepEqual(await db.booking.findMany({orderBy:{id:'asc'}}),before);
 // Future persisted reservations are reported when they conflict; historical data is preserved too.
 assert.ok(result.conflicts.length>0);
 assert.ok(result.conflicts.includes(future.id));
 const block=await calendar.block(seedIds.provider,{locationId:seedIds.resita,startsAt:'2031-06-10T09:00',endsAt:'2031-06-11T09:00',reason:'Concediu'});
 assert.equal((await db.calendarBlock.findUnique({where:{id:block.id}})).startsAt.toISOString(),'2031-06-10T06:00:00.000Z');
 await assert.rejects(calendar.removeBlock(seedIds.admin,{blockId:block.id}),e=>e.code==='FORBIDDEN');
 await calendar.removeBlock(seedIds.provider,{blockId:block.id});
 await assert.rejects(calendar.block(seedIds.provider,{locationId:seedIds.resita,startsAt:'2030-03-31T03:15',endsAt:'2030-03-31T05:00',reason:'Invalid DST'}),e=>e.code==='INVALID_STATE');
 await assert.rejects(calendar.configure(seedIds.provider,{locationId:seedIds.resita,capacity:1,slotStepMinutes:15,days:days.map(d=>({...d,breaks:[{startsMinute:100,endsMinute:200,label:'Invalid'}]}))}));
});
test('separate Node processes cannot exceed SQLite capacity',async()=>{
 const calendar=new CalendarService(db);const days=Array.from({length:7},(_,dayOfWeek)=>({dayOfWeek,opensMinute:540,closesMinute:1080,closed:false,breaks:[]}));
 await calendar.configure(seedIds.provider,{locationId:seedIds.resita,capacity:2,slotStepMinutes:15,days});
 const run=promisify(execFile);
 const results=await Promise.all(Array.from({length:6},async()=>{
  const result=await run(process.execPath,['--experimental-strip-types','--import','./scripts/register-ts.mjs','scripts/booking-concurrency-worker.mjs'],{env:{...process.env,BOOKING_TEST_DATABASE_URL:url},timeout:60_000});return JSON.parse(result.stdout);
 }));
 assert.equal(results.filter(r=>r.id).length,2,JSON.stringify(results));
 for(const r of results.filter(r=>!r.id))assert.equal(r.code,'CONFLICT',JSON.stringify(r));
});
test('complete local lifecycle: draft, automatic publication, location/service/schedule, public search, booking, calendar, reschedule, cancellation, moderation',async()=>{
 const manager=new ManagementService(db),calendar=new CalendarService(db),catalog=new PublicCatalogRepository(db,'development');
 now=new Date('2030-06-01T00:00Z');
 await db.user.create({data:{emailConfirmedAt:new Date('2020-01-01'),id:'lifecycle-owner',email:'lifecycle-owner@example.invalid',name:'TEST OWNER',roles:{create:{role:'PROVIDER'}}}});await db.billingSettings.upsert({where:{id:'main'},create:{id:'main'},update:{}});await db.billingRate.create({data:{effectiveAt:new Date('2020-01-01'),priceBani:50,welcomeCount:10}});
 const b=await manager.execute('lifecycle-owner','create-business',{name:'Lifecycle local test',slug:'lifecycle-local-test',categoryId:'category-beauty',description:'Test integration'});
 assert.equal(await catalog.getBusiness(b.id),null);
 await assert.rejects(manager.execute('lifecycle-owner','moderate',{businessId:b.id,decision:'APPROVED'}),e=>e.code==='FORBIDDEN');
 
 const l=await manager.execute('lifecycle-owner','create-location',{businessId:b.id,localityId:'resita-cs',name:'Circuit location',address:'Test address',capacity:1});
 const s=await manager.execute('lifecycle-owner','create-service',{locationId:l.id,categoryId:'category-beauty',name:'Circuit service',durationMinutes:45,priceBani:10000});
 await calendar.configure('lifecycle-owner',{locationId:l.id,capacity:1,slotStepMinutes:15,days:Array.from({length:7},(_,dayOfWeek)=>({dayOfWeek,opensMinute:540,closesMinute:1080,closed:false,breaks:[]}))});
 assert.ok((await catalog.getBusiness(b.id)).locations[0].services.some(x=>x.id===s.id));
 const params={locationId:l.id,serviceId:s.id,startsAt:'2030-06-19T06:00:00.000Z',idempotencyKey:randomUUID()};
 const booking=await engine.create(seedIds.client,params);
 assert.equal(await db.booking.count({where:{id:booking.id,location:{business:{members:{some:{userId:'lifecycle-owner'}}}}}}),1);
 await assert.rejects(engine.create(seedIds.client,{...params,idempotencyKey:randomUUID(),startsAt:'2030-06-19T06:15:00.000Z'}),e=>e.code==='CONFLICT');
 await engine.change(seedIds.client,{bookingId:booking.id,action:'reschedule',startsAt:'2030-06-20T06:00:00.000Z'});
 await engine.change(seedIds.client,{bookingId:booking.id,action:'cancel'});
 assert.equal((await db.booking.findUnique({where:{id:booking.id}})).status,'CANCELLED_BY_CLIENT');
 await manager.execute(seedIds.admin,'moderate',{businessId:b.id,decision:'SUSPENDED',reason:'Verificare locală'});
 assert.equal(await catalog.getBusiness(b.id),null);
 await assert.rejects(engine.create(seedIds.client,{...params,idempotencyKey:randomUUID()}),e=>e.code==='NOT_FOUND');
 await manager.execute(seedIds.admin,'moderate',{businessId:b.id,decision:'REACTIVATE'});
 assert.ok(await catalog.getBusiness(b.id));
 await db.user.create({data:{emailConfirmedAt:new Date('2020-01-01'),id:'outsider',name:'Other provider',email:'other@test.invalid',roles:{create:[{role:'PROVIDER'},{role:'CLIENT'}]}}});
 await assert.rejects(manager.execute('outsider','edit-service',{serviceId:s.id,locationId:l.id,categoryId:s.categoryId,name:'Forged',durationMinutes:45,priceBani:1,active:true}),e=>e.code==='FORBIDDEN');
 await assert.rejects(engine.change('outsider',{bookingId:booking.id,action:'cancel'}),e=>e.code==='FORBIDDEN');
 const done=await engine.create(seedIds.client,{...params,idempotencyKey:randomUUID()});now=new Date('2030-06-19T07:00Z');await engine.completeElapsed(seedIds.client);
 await assert.rejects(manager.execute('outsider','review',{bookingId:done.id,rating:5}),e=>e.code==='FORBIDDEN');
 await assert.rejects(manager.execute(seedIds.client,'review',{bookingId:booking.id,rating:5}),e=>e.code==='FORBIDDEN');
 await manager.execute(seedIds.client,'review',{bookingId:done.id,rating:4});
 await assert.rejects(manager.execute(seedIds.client,'review',{bookingId:done.id,rating:3}));
 assert.equal((await catalog.getBusiness(b.id)).reviews[0].rating,4);
 await assert.rejects(manager.execute(seedIds.client,'category',{name:'Forged',slug:'forged',active:true}),e=>e.code==='FORBIDDEN');
 const c=await manager.execute(seedIds.admin,'category',{name:'Local category',slug:'local-category',active:true});
 await manager.execute(seedIds.admin,'category',{categoryId:c.id,name:c.name,slug:c.slug,active:false});
 assert.equal((await db.category.findUnique({where:{id:c.id}})).active,false);
 await manager.execute(seedIds.client,'profile',{name:'Client changed',phone:'0700000000'});
 await manager.execute(seedIds.client,'settings',{preferredTheme:'light'});
 assert.equal((await db.user.findUnique({where:{id:seedIds.client}})).preferredTheme,'light');
 const note=await db.notification.findFirst({where:{userId:'lifecycle-owner',kind:'BUSINESS_PUBLISHED'}});assert.ok(note);
 await manager.execute(seedIds.client,'read-notification',{notificationId:note.id});assert.equal((await db.notification.findUnique({where:{id:note.id}})).readAt,null);
 await manager.execute('lifecycle-owner','read-notification',{notificationId:note.id});assert.ok((await db.notification.findUnique({where:{id:note.id}})).readAt);
 assert.ok(await db.auditLog.count({where:{entityId:b.id,action:'BUSINESS_SUSPENDED'}}));
});
