import assert from 'node:assert/strict';
import {loadEnvironment} from './load-environment.mjs';
import {createDatabaseClient} from '../src/server/database.ts';
import {PublicCatalogRepository} from '../src/server/public-catalog-repository.ts';
loadEnvironment();
const db=createDatabaseClient(),repo=new PublicCatalogRepository(db,'production'),base='http://localhost:3000';
try{
 const counts=async()=>({users:await db.user.count(),businesses:await db.business.count(),bookings:await db.booking.count(),favorites:await db.favorite.count()}),before=await counts();
 const index=await repo.profileIndex();assert.ok(index.length,'A real public profile is required');
 for(const entry of index){
  const b=await repo.getBusiness(entry.slug);assert.ok(b);const response=await fetch(base+'/afaceri/'+entry.slug);assert.equal(response.status,200);const html=await response.text();
  assert.equal(html.includes('id="despre"'),Boolean(b.description?.trim()),'About only exists for a real description');
  assert.equal(html.includes('Telefon necompletat'),false);
  const branch=b.locations[0],phone=branch.phone?.trim()||b.phone?.trim();
  assert.equal(html.includes('href="tel:'),Boolean(phone),'Phone link only exists when configured');
  assert.ok(html.includes('id="adresa"')&&html.includes('Indicații de orientare'));
  if(branch.newBookingsAvailable&&branch.services.length)assert.ok(html.includes('class="bento-service bento-service-link"'),'Whole service is a native accessible link');
  if(!b.reviews.length)assert.ok(html.includes('bento-no-ratings')&&!html.includes('aggregateRating'));
  const home=await(await fetch(base+'/?city='+branch.localityId)).text();assert.equal((home.match(/class="tf-category /g)??[]).length,12);
  assert.ok(home.includes('ticfix-hero.png'));assert.ok(!home.includes('new-booking-button'));
  console.log(JSON.stringify({profile:b.slug,conditionalAbout:true,conditionalPhone:true,serviceSurfaceLink:true,directions:true,categories:12}));
 }
 assert.deepEqual(await counts(),before);console.log('Motion 6.1 HTTP audit: PASS; real record counts unchanged');
}catch(error){console.error('Motion 6.1 audit failed:',error.message);process.exitCode=1;}finally{await db.$disconnect();}
