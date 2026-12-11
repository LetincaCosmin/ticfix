import assert from 'node:assert/strict';
import {loadEnvironment} from './load-environment.mjs';
import {createDatabaseClient} from '../src/server/database.ts';
import {PublicCatalogRepository} from '../src/server/public-catalog-repository.ts';
import {parseCatalogQuery} from '../src/lib/catalog-query.ts';
loadEnvironment();
const db=createDatabaseClient(),repo=new PublicCatalogRepository(db,'production');
try{
 const index=await repo.profileIndex();assert.ok(index.length,'Existing public business required');
 for(const entry of index){
  const b=await repo.getBusiness(entry.slug);assert.ok(b);assert.equal((await repo.getBusiness(entry.id)).slug,entry.slug);
  assert.ok(!('fiscalProfile' in b)&&!('billingWelcomeUsed' in b));
  if(process.argv.includes('--http')){
   const base='http://localhost:3000',response=await fetch(base+'/afaceri/'+entry.slug);assert.equal(response.status,200);const html=await response.text();
   assert.ok(html.includes('public-business-profile'));assert.ok(html.includes('photo-lightbox'));assert.ok(!html.includes('class="booking-layout"'));
   const structured=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);assert.equal(structured.name,b.name);
   if(!b.reviews.length)assert.equal('aggregateRating' in structured,false);
   assert.ok(html.includes(b.logo.replaceAll('&','&amp;')));assert.ok(html.includes(b.image.replaceAll('&','&amp;')));
   for(const url of [b.logo,b.image].filter(Boolean))assert.equal((await fetch(new URL(url,base))).status,200);
   const legacy=await fetch(base+'/afaceri/'+entry.id,{redirect:'manual'});assert.equal(legacy.status,308);assert.equal(legacy.headers.get('location'),'/afaceri/'+entry.slug);
   const l=b.locations[0],s=l.services[0],params=new URLSearchParams({locationId:l.id,serviceId:s.id});
   const booking=await fetch(base+'/rezervare?'+params);assert.equal(booking.status,200);const bookingHtml=await booking.text();assert.ok(bookingHtml.includes('class="service selected"'));assert.ok(bookingHtml.includes(s.name));
   const home=await(await fetch(base+'/?city='+l.localityId)).text();assert.ok(home.includes('/afaceri/'+entry.slug));assert.ok(home.includes('/rezervare?locationId='+l.id));
   assert.equal((await fetch(base+'/sitemap.xml')).status,200);
   console.log('Anonymous profile, real images, homepage links, legacy redirect, service preselection and sitemap HTTP: PASS');
  }
  for(const l of b.locations){
   const results=await repo.search(parseCatalogQuery({city:l.localityId}));const card=results.businesses.find(c=>c.id===b.id&&c.branchId===l.id);assert.ok(card);
   assert.equal(card.slug,b.slug);assert.equal(card.logo,b.logo);assert.equal(card.image,b.image||l.image);
   for(const service of l.services){const dto=card.services.find(s=>s.id===service.id);assert.ok(dto);assert.equal(dto.price,service.price);assert.equal(dto.duration,service.duration);}
  }
  console.log(JSON.stringify({profile:entry.slug,locations:b.locations.length,photos:b.photos.length,reviews:b.reviews.length,logo:Boolean(b.logo),mainPhoto:Boolean(b.image),publicDtoVerified:true}));
 }
}catch(error){console.error('Public profile audit failed:',error.code??error.name);process.exitCode=1;}finally{await db.$disconnect();}
