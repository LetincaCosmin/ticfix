import assert from 'node:assert/strict';
import {test} from 'node:test';
import {rotateBusinesses,catalogRotationPeriod} from '../src/lib/catalog-rotation.ts';
import {calendarPopoverPosition} from '../src/lib/date-picker.ts';
test('daily rotation is stable, input-order independent and gives every business the first turn',()=>{
 const rows=[{id:'c',branchId:'c1'},{id:'a',branchId:'a2'},{id:'b',branchId:'b1'},{id:'a',branchId:'a1'}];
 const first=rotateBusinesses(rows,'2026-11-23');
 assert.deepEqual(first,rotateBusinesses([...rows].reverse(),'2026-11-23'));
 assert.deepEqual(first,rotateBusinesses(rows,'2026-11-23'));
 assert.equal(new Set(first.slice(0,3).map(b=>b.id)).size,3);
 const leaders=new Set(['2026-11-23','2026-11-24','2026-11-25'].map(day=>rotateBusinesses(rows,day)[0].id));assert.equal(leaders.size,3);
 assert.equal(first.length,rows.length);assert.deepEqual(rotateBusinesses([],'2026-11-23'),[]);
 assert.equal(catalogRotationPeriod(new Date('2026-11-22T22:30:00Z')),'2026-11-23');
});
test('popovers fit narrow mobile viewports and reserve fixed bars and keyboard space',()=>{
 for(const width of [320,360,375,390,414,430,768]){
  for(const height of [400,740,1024]){
   const topInset=92,bottomInset=88;
   const p=calendarPopoverPosition({right:width-16,top:210,bottom:256},{width,height,topInset,bottomInset});
   assert.ok(p.left>=12);assert.ok(p.left+p.width<=width-12);
   assert.ok(p.top>=topInset+12);assert.ok(p.top+Math.min(p.maxHeight,350)<=height-bottomInset-12);
  }
 }
});
