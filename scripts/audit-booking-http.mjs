// Run only with the disposable database prepared in .test-data/http-audit-runtime.json.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {createDatabaseClient} from '../src/server/database.ts';
import {createRequestId} from '../src/lib/request-id.ts';
const config=JSON.parse(await readFile('.test-data/http-audit-runtime.json','utf8'));
assert.equal(dirname(resolve(config.folder)),resolve('.test-data'));
assert.ok(resolve(config.folder).split(/[\\/]/).at(-1).startsWith('http-audit-'));
const db=createDatabaseClient(config.url),base='http://192.168.178.22:3000';
const serviceId='local-service-hair',locationId='local-location-resita';
try{
 const marker='[TEST LOCAL] HTTP audit '+Date.now();
 await db.service.update({where:{id:serviceId},data:{name:marker}});
 await db.businessLocation.update({where:{id:locationId},data:{capacity:1}});
 const publicHtml=await (await fetch(base+'/afaceri/local-business-beauty')).text();
 assert.ok(publicHtml.includes(marker),'Server must point at the isolated database before mutating through HTTP.');
 assert.ok(publicHtml.includes('monthly-calendar'));assert.ok(publicHtml.includes('id="calendar"'));
 async function login(email){const r=await fetch(base+'/api/local-session',{method:'POST',headers:{origin:base,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({email}),redirect:'manual'});assert.equal(r.status,303);return r.headers.get('set-cookie').split(';')[0];}
 async function mutate(path,body,cookie,method='POST'){return fetch(base+path,{method,headers:{origin:base,cookie,'content-type':'application/json'},body:JSON.stringify(body)});}
 async function times(date){const r=await fetch(base+'/api/availability?'+new URLSearchParams({locationId,serviceId,date}));assert.equal(r.status,200);return (await r.json()).slots;}
 let date=new Date(Date.now()+4*86400000).toISOString().slice(0,10),slots=await times(date);
 while(!slots.length){date=new Date(Date.parse(date)+86400000).toISOString().slice(0,10);slots=await times(date);}
 const month=await (await fetch(base+'/api/availability?'+new URLSearchParams({locationId,serviceId,month:date.slice(0,7)}))).json();assert.equal(month.days[date],true);
 const cookie=await login('client@ticfix.test');
 const payload={locationId,serviceId,startsAt:slots[0].startsAt,idempotencyKey:createRequestId({getRandomValues:crypto.getRandomValues.bind(crypto)})};
 const confirmed=await mutate('/api/bookings',payload,cookie);assert.equal(confirmed.status,200);const receipt=await confirmed.json();
 assert.equal(receipt.status,'CONFIRMED');assert.equal(receipt.serviceName,marker);assert.equal(receipt.durationMinutes,45);assert.equal(receipt.priceBani,8500);
 assert.equal((await db.booking.findUnique({where:{id:receipt.id}})).clientId,'local-client');
 const repeated=await (await mutate('/api/bookings',payload,cookie)).json();assert.equal(repeated.id,receipt.id);assert.equal(await db.booking.count(),1);
 assert.equal((await mutate('/api/bookings',{...payload,idempotencyKey:createRequestId()},cookie)).status,409);
 assert.ok((await (await fetch(base+'/client/programari',{headers:{cookie}})).text()).includes(receipt.id));
 const provider=await login('business@ticfix.test');
 const calendarHtml=await (await fetch(base+'/business/calendar',{headers:{cookie:provider}})).text();assert.ok(calendarHtml.includes(receipt.id));
 assert.ok((await (await fetch(base+'/business/programari',{headers:{cookie:provider}})).text()).includes(receipt.id));
 assert.equal((await mutate('/api/bookings',{bookingId:receipt.id,action:'reschedule',startsAt:slots[1].startsAt},cookie,'PATCH')).status,200);
 assert.equal((await mutate('/api/bookings',{bookingId:receipt.id,action:'cancel'},cookie,'PATCH')).status,200);
 assert.equal((await db.booking.findUnique({where:{id:receipt.id}})).status,'CANCELLED_BY_CLIENT');
 assert.equal(await db.bookingStatusHistory.count({where:{bookingId:receipt.id}}),3);
 assert.ok(await db.notification.count({where:{userId:'local-client',kind:'BOOKING_CREATED'}}));
 const filtered=await (await fetch(base+'/cautare?'+new URLSearchParams({city:'resita-cs',q:marker,date}))).text();assert.ok(filtered.includes('#calendar'));assert.ok(filtered.includes('date='+date));
 const home=await (await fetch(base+'/?category=beauty-wellness&city=resita-cs')).text();assert.ok(home.includes('tf-hero-content'));assert.ok(home.includes('tf-category tf-category-beauty active'));
 for(const path of ['/login','/register','/forgot-password'])assert.equal((await fetch(base+path)).status,200,path);
 assert.equal((await mutate('/api/bookings',payload,'')).status,401);
 assert.equal((await fetch(base+'/api/bookings',{method:'POST',headers:{origin:'http://invalid.example',cookie,'content-type':'application/json'},body:JSON.stringify(payload)})).status,403);
 console.log('HTTP LAN audit passed: monthly/public calendar, confirm/receipt/SQLite, idempotency, capacity conflict, client/provider views, reschedule/cancel/history/notifications, quick date results, homepage hero/categories, auth pages, anonymous and CSRF protection.');
}finally{await db.$disconnect();}
