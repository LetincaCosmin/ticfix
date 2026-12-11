import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
import sharp from 'sharp';
import {createDatabaseClient} from '../src/server/database.ts';
const config=JSON.parse(await readFile('.test-data/http-audit-runtime.json','utf8'));assert.equal(dirname(resolve(config.folder)),resolve('.test-data'));assert.ok(config.folder.split(/[\\/]/).at(-1).startsWith('http-audit-'));
const db=createDatabaseClient(config.url),base='http://localhost:3000';
async function login(email){const r=await fetch(base+'/api/local-session',{method:'POST',redirect:'manual',headers:{origin:base,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({email})});assert.equal(r.status,303);return r.headers.get('set-cookie').split(';')[0];}
async function post(path,body,cookie){return fetch(base+path,{method:'POST',headers:{origin:base,cookie,'content-type':'application/json'},body:JSON.stringify(body)});}
async function upload(scope,cookie,businessId){const f=new FormData();f.set('scope',scope);if(businessId)f.set('businessId',businessId);f.set('file',new Blob([await sharp({create:{width:20,height:20,channels:3,background:'#f80101'}}).png().toBuffer()],{type:'image/png'}),'test.png');const r=await fetch(base+'/api/media',{method:'POST',headers:{origin:base,cookie},body:f});assert.equal(r.status,200,await r.clone().text());return r.json();}
try{
 const marker='[TEST LOCAL] Stage 2 audit '+Date.now();await db.service.update({where:{id:'local-service-hair'},data:{name:marker}});assert.ok((await(await fetch(base+'/afaceri/local-business-beauty')).text()).includes(marker),'Isolated database guard');
 const client=await login('client@ticfix.test'),provider=await login('business@ticfix.test'),admin=await login('admin@ticfix.test');
 for(const [cookie,root] of [[client,'client'],[provider,'business'],[admin,'admin']]){
  for(const path of ['','/profil','/setari','/notificari']){const r=await fetch(`${base}/${root}${path}`,{headers:{cookie}});assert.equal(r.status,200,`${root}${path}`);const html=await r.text();assert.ok(!html.includes('NEXT_HTTP_ERROR_FALLBACK;500'));}
  assert.equal((await post('/api/workspace',{operation:'profile',firstName:'Prenume',lastName:'Nume',phone:'0700000000',localityId:'resita-cs'},cookie)).status,200);
 }
 assert.equal((await post('/api/workspace',{operation:'profile',userId:'local-admin',name:'Forgery',phone:''},client)).status,400);
 const avatar=await upload('AVATAR',client);assert.equal((await fetch(base+avatar.url,{headers:{cookie:client}})).status,200);assert.equal((await fetch(base+avatar.url,{headers:{cookie:provider}})).status,404);assert.equal((await fetch(base+avatar.url)).status,404);
 const nextAvatar=await upload('AVATAR',client);assert.equal((await fetch(base+avatar.url,{headers:{cookie:client}})).status,404);
 assert.equal((await fetch(base+'/api/media',{method:'DELETE',headers:{cookie:client,origin:base,'content-type':'application/json'},body:JSON.stringify({scope:'AVATAR'})})).status,200);assert.equal((await fetch(base+nextAvatar.url,{headers:{cookie:client}})).status,404);
 const original=await db.business.findUnique({where:{id:'local-business-beauty'}});
 const details={operation:'business-details',businessId:original.id,name:original.name,description:'Profil HTTP complet',categoryId:original.categoryId,phone:'0700000000',publicEmail:'contact@test.invalid',website:'https://example.com',facebook:'',instagram:'',tiktok:'',otherLink:''};
 assert.equal((await post('/api/workspace',details,client)).status,403);assert.equal((await post('/api/workspace',details,provider)).status,200);
 assert.equal((await post('/api/workspace',{operation:'location-details',locationId:'local-location-resita',localityId:'resita-cs',name:'Locatie HTTP',street:'Strada test',streetNumber:'10',postalCode:'320001',addressDetails:'',address:'Adresa HTTP test',latitude:null,longitude:null,directionsUrl:'https://example.com/map',active:true},provider)).status,200);
 for(const scope of ['LOGO','COVER','GALLERY']){const asset=await upload(scope,provider,original.id);assert.equal((await fetch(base+asset.url)).status,200);}
 assert.ok((await(await fetch(base+'/afaceri/'+original.id)).text()).includes('contact@test.invalid'));
 for(const section of ['afaceri','locatii','servicii','galerie','program','calendar-programari'])assert.equal((await fetch(base+'/business/'+section,{headers:{cookie:provider}})).status,200,section);
 for(const old of ['calendar','programari']){const r=await fetch(base+`/business/${old}?date=2030-06-03&view=week&locationId=local-location-resita`,{headers:{cookie:provider},redirect:'manual'});assert.equal(r.status,307);assert.ok(r.headers.get('location').includes('/business/calendar-programari?'));assert.ok(r.headers.get('location').includes('view=week'));}
 const message={operation:'send',title:'Anunt HTTP de test',body:'Continut complet si privat',level:'URGENT',audience:'USERS',userIds:['local-client'],idempotencyKey:randomUUID()};
 assert.equal((await post('/api/notifications',message,client)).status,403);assert.equal((await post('/api/notifications',message,provider)).status,403);assert.equal((await post('/api/notifications',message,admin)).status,200);assert.equal((await post('/api/notifications',message,admin)).status,200);
 const notices=await(await fetch(base+'/api/notifications',{headers:{cookie:client}})).json();assert.ok(notices.unread>0);const notice=notices.items.find(n=>n.title===message.title);assert.ok(notice);assert.equal(await db.notification.count({where:{title:message.title}}),1);
 assert.equal((await fetch(base+'/notificari/'+notice.id,{headers:{cookie:client}})).status,200);assert.equal((await fetch(base+'/notificari/'+notice.id,{headers:{cookie:provider}})).status,404);
 assert.equal((await post('/api/notifications',{operation:'read',notificationId:notice.id},client)).status,200);assert.ok((await db.notification.findUnique({where:{id:notice.id}})).readAt);
 assert.equal((await post('/api/notifications',{operation:'archive',notificationId:notice.id,archived:true},client)).status,200);assert.ok((await db.notification.findUnique({where:{id:notice.id}})).archivedAt);
 let date=new Date(Date.now()+4*86400000).toISOString().slice(0,10),slots=[];for(let i=0;i<8&&!slots.length;i++){slots=(await(await fetch(base+'/api/availability?'+new URLSearchParams({locationId:'local-location-resita',serviceId:'local-service-hair',date}))).json()).slots;if(!slots.length)date=new Date(Date.parse(date)+86400000).toISOString().slice(0,10);}
 const bookingResult=await post('/api/bookings',{locationId:'local-location-resita',serviceId:'local-service-hair',startsAt:slots[0].startsAt,idempotencyKey:randomUUID()},client);assert.equal(bookingResult.status,200);const booking=await bookingResult.json();
 for(const view of ['month','week','day']){const html=await(await fetch(base+`/business/calendar-programari?date=${date}&view=${view}`,{headers:{cookie:provider}})).text();assert.ok(html.includes(booking.id));assert.ok(html.includes(view==='month'?'provider-month':'timeline-scroll'));}
 const manual=await post('/api/calendar',{operation:'manual',locationId:'local-location-resita',serviceId:'local-service-hair',startsAt:slots[4].startsAt,idempotencyKey:randomUUID(),clientName:'Client HTTP telefonic'},provider);assert.equal(manual.status,200);
 assert.ok(await db.notification.findFirst({where:{relatedId:booking.id,kind:'BOOKING_CREATED'}}));
 assert.equal((await fetch(base+'/api/notifications',{method:'POST',headers:{cookie:admin,origin:'https://invalid.example','content-type':'application/json'},body:JSON.stringify(message)})).status,403);
 console.log('Stage 2 HTTP audit passed: three dashboards/profiles/settings, protected avatar upload/replace/delete, business/location/contact/media, old route redirects, admin send/role denial/idempotency, private notice detail/read/archive, real month/week/day booking views and manual booking.');
}finally{await db.$disconnect();}
