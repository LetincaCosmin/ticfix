import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {mkdtemp,mkdir,rm,readdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import sharp from 'sharp';
import {createDatabaseClient} from '../src/server/database.ts';
import {seedDevelopment,seedIds} from '../prisma/seed-data.ts';
import {ProfileService} from '../src/server/profile-service.ts';
import {MediaService,cleanImage} from '../src/server/media-service.ts';
import {NotificationService} from '../src/server/notification-service.ts';
import {BookingService} from '../src/server/booking-service.ts';
import {BusinessService} from '../src/server/business-service.ts';
import {PublicCatalogRepository} from '../src/server/public-catalog-repository.ts';
import {bookingsOnDay,timelineLanes,weekDays,minuteOfDay} from '../src/lib/provider-calendar.ts';
let db,folder,profiles,media,notifications,image,engine;const root=resolve('.test-data');
before(async()=>{await mkdir(root,{recursive:true});folder=await mkdtemp(resolve(root,'stage2-'));const file=resolve(folder,'db.sqlite'),sqlite=new DatabaseSync(file);sqlite.exec('PRAGMA journal_mode=WAL');sqlite.close();const url='file:'+file.replaceAll('\\','/');execFileSync(process.execPath,[resolve('node_modules/prisma/build/index.js'),'migrate','deploy'],{env:{...process.env,DATABASE_URL:url},stdio:'pipe'});db=createDatabaseClient(url);await seedDevelopment(db);profiles=new ProfileService(db);media=new MediaService(db,resolve(folder,'media'));notifications=new NotificationService(db);image=await sharp({create:{width:12,height:12,channels:3,background:'#f80101'}}).png().toBuffer();engine=new BookingService(db,()=>new Date('2030-06-01T00:00Z'));await db.user.create({data:{emailConfirmedAt:new Date('2020-01-01'),id:'second-provider',name:'Other Provider',email:'other@test.invalid',roles:{create:[{role:'PROVIDER'},{role:'CLIENT'}]}}});});
after(async()=>{await db?.$disconnect();if(folder){assert.equal(dirname(folder),root);await rm(folder,{recursive:true,force:true});}});
test('personal profile/settings persist by actor, validate city and reject user-id forgery',async()=>{
 for(const userId of [seedIds.client,seedIds.provider,seedIds.admin]){await profiles.save(userId,{firstName:'Prenume',lastName:'Nume',phone:'0700000000',localityId:'timisoara-tm'});const user=await db.user.findUnique({where:{id:userId}});assert.equal(user.firstName,'Prenume');assert.equal(user.localityId,'timisoara-tm');}
 await assert.rejects(profiles.save(seedIds.client,{firstName:'Forged',lastName:'Other',phone:'',localityId:'missing'}));
 await assert.rejects(profiles.save(seedIds.client,{firstName:'Forged',lastName:'Other',phone:'',userId:seedIds.admin}));
 await profiles.settings(seedIds.client,{preferredTheme:'light',notifyBookings:false,notifyBusiness:true,notifyAdmin:false});assert.equal((await db.user.findUnique({where:{id:seedIds.client}})).notifyBookings,false);
});
test('avatar real file upload, replace, protected read and remove; malformed images rejected',async()=>{
 const original=await media.upload(seedIds.client,{scope:'AVATAR'},image);assert.equal((await media.read(original.id,seedIds.client)).mimeType,'image/webp');
 await assert.rejects(media.read(original.id,seedIds.provider),e=>e.code==='FORBIDDEN');
 await assert.rejects(media.read(original.id,seedIds.admin),e=>e.code==='FORBIDDEN');
 await assert.rejects(media.upload(seedIds.client,{scope:'AVATAR',businessId:seedIds.beauty},image),e=>e.code==='FORBIDDEN');
 const replacement=await media.upload(seedIds.client,{scope:'AVATAR'},image);await assert.rejects(media.read(original.id,seedIds.client),e=>e.code==='NOT_FOUND');
 assert.equal((await db.user.findUnique({where:{id:seedIds.client}})).avatarUrl,replacement.url);
 await media.remove(seedIds.client,{scope:'AVATAR'});assert.equal((await db.user.findUnique({where:{id:seedIds.client}})).avatarUrl,null);await assert.rejects(media.read(replacement.id,seedIds.client));
 await assert.rejects(cleanImage(Buffer.from('<svg><script>alert(1)</script></svg>')));
 await assert.rejects(cleanImage(Buffer.alloc(5_000_001)));
 const corrupt=Buffer.from([137,80,78,71,13,10,26,10,0,0,0,0,1,2,3]);await assert.rejects(cleanImage(corrupt));
});
const businessDetails=()=>({businessId:seedIds.beauty,name:'[TEST LOCAL] Studio TicFix',categoryId:'category-beauty',description:'Descriere completata',phone:'0700000000',publicEmail:'contact@test.invalid',website:'https://example.com',facebook:'',instagram:'https://instagram.com/example',tiktok:'',otherLink:''});
test('business contacts, structured location and image ownership, publication and gallery limit',async()=>{
 const initial=await db.business.findUnique({where:{id:seedIds.beauty}});const details={...businessDetails(),name:initial.name};
 await assert.rejects(profiles.business('second-provider',details),e=>e.code==='FORBIDDEN');
 await assert.rejects(profiles.business(seedIds.provider,{...details,website:'javascript:alert(1)'}));
 await profiles.business(seedIds.provider,details);assert.equal((await db.business.findUnique({where:{id:seedIds.beauty}})).status,'APPROVED');
 await profiles.location(seedIds.provider,{locationId:seedIds.resita,localityId:'resita-cs',name:'Locatie actualizata',street:'Strada test',streetNumber:'12',postalCode:'320001',addressDetails:'Etaj 1',address:'Adresa completa de test',latitude:45.3,longitude:21.8,directionsUrl:'https://example.com/map',active:true});
 assert.equal((await db.businessLocation.findUnique({where:{id:seedIds.resita}})).postalCode,'320001');
 await assert.rejects(profiles.location('second-provider',{locationId:seedIds.resita,localityId:'resita-cs',name:'Forged',street:'',streetNumber:'',postalCode:'',addressDetails:'',address:'',latitude:null,longitude:null,directionsUrl:'',active:true}),e=>e.code==='FORBIDDEN');
 await assert.rejects(media.upload(seedIds.client,{scope:'LOGO',businessId:seedIds.beauty},image),e=>e.code==='FORBIDDEN');
 const logo=await media.upload(seedIds.provider,{scope:'LOGO',businessId:seedIds.beauty},image);assert.ok((await media.read(logo.id)).bytes.length);
 await media.upload(seedIds.provider,{scope:'COVER',businessId:seedIds.beauty},image);
 for(let i=0;i<9;i++)await media.upload(seedIds.provider,{scope:'GALLERY',businessId:seedIds.beauty,alt:'Imagine '+i},image);
 const beforeFiles=await readdir(resolve(folder,'media'));await assert.rejects(media.upload(seedIds.provider,{scope:'GALLERY',businessId:seedIds.beauty},image),e=>e.code==='INVALID_STATE');assert.equal((await readdir(resolve(folder,'media'))).length,beforeFiles.length);
 const photo=await db.businessPhoto.findFirst({where:{businessId:seedIds.beauty}});await media.upload(seedIds.provider,{scope:'GALLERY',businessId:seedIds.beauty,replacePhotoId:photo.id},image);assert.equal(await db.businessPhoto.count({where:{businessId:seedIds.beauty}}),10);
 await media.remove(seedIds.provider,{scope:'GALLERY',businessId:seedIds.beauty,photoId:photo.id});assert.equal(await db.businessPhoto.count({where:{businessId:seedIds.beauty}}),9);
 const shared=await media.upload(seedIds.provider,{scope:'GALLERY',businessId:seedIds.beauty,cover:true},image);await media.remove(seedIds.provider,{scope:'COVER',businessId:seedIds.beauty});assert.ok((await media.read(shared.id)).bytes.length);const sharedPhoto=await db.businessPhoto.findFirst({where:{url:shared.url}});await media.remove(seedIds.provider,{scope:'GALLERY',businessId:seedIds.beauty,photoId:sharedPhoto.id});await assert.rejects(media.read(shared.id));
 const publicBusiness=await new PublicCatalogRepository(db,'development').getBusiness(seedIds.beauty);assert.equal(publicBusiness.publicEmail,details.publicEmail);assert.equal(publicBusiness.locations[0].directionsUrl,'https://example.com/map');
 await profiles.business(seedIds.provider,{...details,name:'Nume sensibil modificat'});assert.equal((await db.business.findUnique({where:{id:seedIds.beauty}})).status,'APPROVED');await db.business.update({where:{id:seedIds.beauty},data:{status:'PENDING',published:false}});assert.equal(await new PublicCatalogRepository(db,'development').getBusiness(seedIds.beauty),null);await assert.rejects(media.read(logo.id));assert.ok(await media.read(logo.id,seedIds.provider));
 assert.ok(await media.read(logo.id,seedIds.admin));await assert.rejects(media.read(logo.id,seedIds.client));
 await new BusinessService(db).moderate(seedIds.admin,{businessId:seedIds.beauty,decision:'APPROVED'});
});
test('admin notices enforce role, audience, preferences, idempotency and private read/archive',async()=>{
 const body={title:'Anunt de test',body:'Continut complet de test',audience:'ALL',level:'INFO',userIds:[],idempotencyKey:randomUUID()};
 for(const actor of [seedIds.client,seedIds.provider])await assert.rejects(notifications.send(actor,body),e=>e.code==='FORBIDDEN');
 const result=await notifications.send(seedIds.admin,body);assert.equal(result.sent,3);assert.equal((await notifications.send(seedIds.admin,body)).sent,3);
 // PostgreSQL JSONB does not preserve object key order. Retry must compare values.
 const audit=await db.auditLog.findFirstOrThrow({where:{entityId:body.idempotencyKey,action:'ADMIN_NOTICE_SENT'}});
 const reordered=Object.fromEntries(Object.entries(audit.metadata).reverse());
 await db.auditLog.update({where:{id:audit.id},data:{metadata:reordered}});
 assert.equal((await notifications.send(seedIds.admin,body)).repeated,true);

 assert.equal(await db.notification.count({where:{kind:'ADMIN_NOTICE',eventKey:`ADMIN:${seedIds.admin}:${body.idempotencyKey}`}}),3);
 await assert.rejects(notifications.send(seedIds.admin,{...body,title:'Different'}),e=>e.code==='CONFLICT');
 const urgent={...body,title:'Urgent local test',level:'URGENT',idempotencyKey:randomUUID()};assert.equal((await notifications.send(seedIds.admin,urgent)).sent,4);
 const item=await db.notification.findFirst({where:{userId:seedIds.client,kind:'ADMIN_NOTICE'}});await assert.rejects(notifications.open(seedIds.provider,item.id),e=>e.code==='NOT_FOUND');
 assert.ok((await notifications.open(seedIds.client,item.id)).readAt);const before=await notifications.unread(seedIds.client);await notifications.archive(seedIds.client,{notificationId:item.id,archived:true});assert.ok((await notifications.list(seedIds.client,true)).some(n=>n.id===item.id));assert.equal(await notifications.unread(seedIds.client),before);await notifications.archive(seedIds.client,{notificationId:item.id,archived:false});
 const targeted={...body,audience:'USERS',userIds:[seedIds.client,seedIds.client,seedIds.provider],level:'IMPORTANT',idempotencyKey:randomUUID()};assert.equal((await notifications.send(seedIds.admin,targeted)).sent,2);
 const providers={...body,audience:'PROVIDERS',idempotencyKey:randomUUID()};assert.equal((await notifications.send(seedIds.admin,providers)).sent,2);
});
test('booking notifications have real details, avoid duplicate confirms and honor preferences',async()=>{
 const input={locationId:seedIds.resita,serviceId:'local-service-hair',startsAt:'2030-06-03T06:00:00.000Z',idempotencyKey:randomUUID()};
 const booking=await engine.create(seedIds.client,input);await engine.create(seedIds.client,input);
 assert.equal(await db.notification.count({where:{relatedId:booking.id,userId:seedIds.client}}),0);
 const notice=await db.notification.findFirst({where:{relatedId:booking.id,userId:seedIds.provider}});assert.ok(notice.body.includes('Adresa completa de test'));assert.ok(notice.body.includes('85.00 lei'));assert.ok(notice.body.includes('45 minute'));assert.equal(await db.notification.count({where:{relatedId:booking.id,userId:seedIds.provider}}),1);
 await profiles.settings(seedIds.client,{preferredTheme:'dark',notifyBookings:true});await engine.change(seedIds.client,{bookingId:booking.id,action:'reschedule',startsAt:'2030-06-04T06:00:00.000Z'});assert.ok(await db.notification.findFirst({where:{relatedId:booking.id,userId:seedIds.client,kind:'BOOKING_RESCHEDULED'}}));
 const noticesBeforeRetry=await db.notification.count({where:{relatedId:booking.id}});await engine.change(seedIds.client,{bookingId:booking.id,action:'reschedule',startsAt:'2030-06-04T06:00:00.000Z'});assert.equal(await db.notification.count({where:{relatedId:booking.id}}),noticesBeforeRetry);
 await engine.change(seedIds.client,{bookingId:booking.id,action:'cancel'});assert.equal((await db.booking.findUnique({where:{id:booking.id}})).status,'CANCELLED_BY_CLIENT');
 const cancelledNotices=await db.notification.count({where:{relatedId:booking.id}});await engine.change(seedIds.client,{bookingId:booking.id,action:'cancel'});assert.equal(await db.notification.count({where:{relatedId:booking.id}}),cancelledNotices);
 const manual=await engine.create(seedIds.provider,{...input,startsAt:'2030-06-05T06:00:00.000Z',idempotencyKey:randomUUID(),clientName:'Client telefonic'},true);assert.equal(manual.source,'MANUAL');assert.equal(manual.clientId,null);
});
test('provider month/day/week helpers preserve dates, chronology and non-overlapping lanes',()=>{
 const items=[{id:'c',startsAt:'2030-06-03T07:00:00Z',endsAt:'2030-06-03T08:00:00Z',timeZone:'Europe/Bucharest'},{id:'a',startsAt:'2030-06-03T06:00:00Z',endsAt:'2030-06-03T07:00:00Z',timeZone:'Europe/Bucharest'},{id:'b',startsAt:'2030-06-03T06:30:00Z',endsAt:'2030-06-03T07:30:00Z',timeZone:'Europe/Bucharest'}];
 assert.deepEqual(bookingsOnDay(items,'2030-06-03').map(b=>b.id),['a','b','c']);assert.equal(bookingsOnDay(items,'2030-06-02').length,0);
 const lanes=timelineLanes(items);assert.equal(lanes.columns,2);assert.equal(lanes.lanes.get('a'),lanes.lanes.get('c'));assert.notEqual(lanes.lanes.get('b'),lanes.lanes.get('c'));
 assert.deepEqual(weekDays('2030-06-05'),['2030-06-03','2030-06-04','2030-06-05','2030-06-06','2030-06-07','2030-06-08','2030-06-09']);assert.equal(minuteOfDay('2030-06-03T06:30Z','Europe/Bucharest'),570);
});
