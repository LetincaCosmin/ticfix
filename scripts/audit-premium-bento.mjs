import assert from 'node:assert/strict';
import {loadEnvironment} from './load-environment.mjs';
import {createDatabaseClient} from '../src/server/database.ts';
import {PublicCatalogRepository} from '../src/server/public-catalog-repository.ts';
loadEnvironment();
const db=createDatabaseClient(),repo=new PublicCatalogRepository(db,'production'),base='http://localhost:3000';
try{
 const count=async()=>({users:await db.user.count(),businesses:await db.business.count(),bookings:await db.booking.count(),favorites:await db.favorite.count()}),before=await count();
 const index=await repo.profileIndex();assert.ok(index.length);
 for(const entry of index){
  const b=await repo.getBusiness(entry.slug);assert.ok(b);assert.ok(b.reviews.every(r=>Object.keys(r).sort().join(',')==='createdAt,id,rating'));
  const response=await fetch(base+'/afaceri/'+entry.slug);assert.equal(response.status,200);const html=await response.text();
  for(const name of ['bento-cover','bento-profile-grid','bento-profile-nav','bento-service','bento-rating-overview'])assert.ok(html.includes(name),name);
  if(!b.reviews.length){assert.ok(html.includes('Încă nu există evaluări'));assert.ok(!html.includes('aggregateRating'));}
  assert.ok(!html.includes('bento-sticky-booking'));assert.ok(html.includes('photo-lightbox'));assert.ok(!html.includes('class="public-review"'));
  const optimized=html.match(/(?:src|srcset)="([^\"]*\/_next\/image[^\"]*)"/g)??[];assert.ok(optimized.length,'Responsive images expected');
  const city=b.locations[0].localityId,home=await(await fetch(base+'/?city='+city)).text();assert.ok(home.includes('bento-business-card'));assert.ok(home.includes('/afaceri/'+entry.slug));
  for(const l of b.locations)for(const s of l.services){const stored=await db.service.findUniqueOrThrow({where:{id:s.id},include:{category:true}});assert.equal(s.price,stored.priceBani/100);assert.equal(s.duration,stored.durationMinutes);assert.equal(s.category.id,stored.categoryId);}
  console.log(JSON.stringify({profile:b.slug,photos:b.photos.length,reviews:b.reviews.length,locations:b.locations.length,actualServices:true,privateRatings:true,premiumProfile:true,premiumCards:true}));
 }
 assert.deepEqual(await count(),before);console.log('Real record counts and favorites unchanged during audit: PASS');
}catch(error){console.error('Bento audit failed:',error.message);process.exitCode=1;}finally{await db.$disconnect();}
