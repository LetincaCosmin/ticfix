import {test} from 'node:test';
import assert from 'node:assert/strict';
import {groupOpeningHours} from '../src/lib/opening-hours.ts';
const day=(day,overrides={})=>({day,closed:false,opens:540,closes:1080,breaks:[],...overrides});
test('groups matching weekdays but preserves different Saturday and closed Sunday',()=>{
 const groups=groupOpeningHours([day(0,{closed:true}),day(6,{closes:840}),...[5,3,1,4,2].map(n=>day(n))]);
 assert.deepEqual(groups.map(g=>g.label),['Luni – Vineri','Sâmbătă','Duminică']);
 assert.equal(groups[2].schedule.closed,true);
});
test('does not merge across missing days or differing breaks',()=>{
 assert.equal(groupOpeningHours([day(1),day(3)]).length,2);
 assert.equal(groupOpeningHours([day(1),day(2,{breaks:[{starts:720,ends:780}]})]).length,2);
 assert.equal(groupOpeningHours([day(1,{closed:true}),day(2,{closed:true,opens:0,closes:0})]).length,1);
});
