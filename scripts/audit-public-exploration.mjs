import assert from 'node:assert/strict';
import {loadEnvironment} from './load-environment.mjs';
import {createDatabaseClient} from '../src/server/database.ts';
import {PublicCatalogRepository} from '../src/server/public-catalog-repository.ts';
import {BookingService} from '../src/server/booking-service.ts';
import {parseCatalogQuery} from '../src/lib/catalog-query.ts';
loadEnvironment();
const db=createDatabaseClient(),repo=new PublicCatalogRepository(db,'production'),base='http://localhost:3000';
try{
 const before={users:await db.user.count(),businesses:await db.business.count(),bookings:await db.booking.count()};
 const categories=await repo.categories(),cities=await repo.localities(),index=await repo.profileIndex();
 assert.equal(categories.length,12);assert.ok(index.length);
 const business=await repo.getBusiness(index[0].slug),location=business.locations[0];
 const filters=parseCatalogQuery({city:location.localityId}),all=await repo.search(filters);
 assert.ok(all.businesses.some(b=>b.id===business.id));
 for(const category of categories){const result=await repo.search({...filters,category:category.slug});for(const card of result.businesses){assert.equal(card.locationId,location.localityId);assert.ok(card.services.length);}}
 const date=new Date(Date.now()+3*86400000).toISOString().slice(0,10),dated=await repo.search({...filters,date}),engine=new BookingService(db);
 for(const card of all.businesses){const eligible=[];for(const service of card.services){if((await engine.slots({locationId:card.branchId,serviceId:service.id,date})).slots.length)eligible.push(service.id);}const found=dated.businesses.find(b=>b.branchId===card.branchId);assert.equal(Boolean(found),eligible.length>0);if(found)assert.deepEqual(found.services.map(s=>s.id).sort(),eligible.sort());}
 const other=cities.find(c=>c.id!==location.localityId);if(other){const results=await repo.search({...filters,city:other.id});assert.ok(results.businesses.every(b=>b.locationId===other.id));}
 for(const path of ['/?city='+location.localityId,'/cautare?city='+location.localityId,'/cautare?city='+location.localityId+'&date='+date]){
  const response=await fetch(base+path);assert.equal(response.status,200);const html=await response.text();assert.ok(html.includes('explore-search'));assert.ok(!html.includes('tf-quick-booking'));assert.ok(!html.includes('Caută serviciu sau afacere'));for(const c of categories)assert.ok(html.includes(c.name.replaceAll('&','&amp;')));assert.ok(html.includes('Autentificare'));assert.ok(html.includes('Creare cont'));
 }
 const redirected=await fetch(base+'/categorii?city='+location.localityId+'&date='+date,{redirect:'manual'});assert.equal(redirected.status,308);assert.equal(redirected.headers.get('location'),'/cautare?city='+location.localityId+'&date='+date);
 const legacy=await fetch(base+'/categorii/'+categories[0].slug+'?city='+location.localityId,{redirect:'manual'});assert.equal(legacy.status,308);assert.equal(legacy.headers.get('location'),'/cautare?city='+location.localityId+'&category='+categories[0].slug);
 assert.equal((await fetch(base+'/categorii/unknown-category')).status,404);
 const after={users:await db.user.count(),businesses:await db.business.count(),bookings:await db.booking.count()};assert.deepEqual(after,before);
 console.log(JSON.stringify({business:business.slug,categories:categories.length,localities:cities.length,date,withoutDate:all.total,availableOnDate:dated.total,anonymousHTTP:true,legacyRedirects:true,recordsUnchanged:true}));
}catch(error){console.error('Exploration audit failed:',error.message);process.exitCode=1;}finally{await db.$disconnect();}
