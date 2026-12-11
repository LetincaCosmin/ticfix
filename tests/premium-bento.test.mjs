import assert from 'node:assert/strict';
import {test} from 'node:test';
import {galleryPhotos,gallerySwipe} from '../src/lib/public-gallery.ts';
import {reviewSummary,bookingPath} from '../src/lib/public-business.ts';
test('gallery preserves selected cover and order, avoids duplicate URLs and never adds fictional photographs',()=>{
 const photos=Array.from({length:12},(_,i)=>({id:String(i),url:'/image-'+i,alt:''}));
 const ordered=galleryPhotos([...photos,photos[0]],photos[3].url,'Business');assert.equal(ordered.length,10);assert.equal(ordered[0].id,'3');assert.equal(new Set(ordered.map(p=>p.url)).size,10);assert.equal(ordered[1].id,'0');
 assert.deepEqual(galleryPhotos([],'','No photos'),[]);assert.equal(galleryPhotos([],'/existing-cover','Business')[0].url,'/existing-cover');
});
test('horizontal gallery swipes advance in both directions but vertical scroll and small gestures do not',()=>{
 assert.equal(gallerySwipe({x:200,y:100},{x:80,y:110}),1);assert.equal(gallerySwipe({x:80,y:100},{x:200,y:110}),-1);
 assert.equal(gallerySwipe({x:80,y:100},{x:150,y:240}),0);assert.equal(gallerySwipe({x:80,y:100},{x:110,y:100}),0);assert.equal(gallerySwipe(null,{x:200,y:100}),0);
});
test('rating distribution derives only from real valid stars and no-rating state has zero count',()=>{
 assert.equal(reviewSummary([]).count,0);const s=reviewSummary([{rating:5},{rating:4},{rating:4},{rating:1},{rating:0},{rating:6}]);assert.equal(s.count,4);assert.equal(s.average,3.5);assert.deepEqual(s.distribution.map(r=>r.count),[1,2,0,0,1]);
 const url=new URL(bookingPath('branch','service','2026-12-14'),'https://ticfix.invalid');assert.deepEqual(Object.fromEntries(url.searchParams),{locationId:'branch',serviceId:'service',date:'2026-12-14'});
});
