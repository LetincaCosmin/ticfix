import assert from 'node:assert/strict';
import {test} from 'node:test';
import {homepageLinks,activeHomeSection,anchorScrollTarget,sectionFromHash} from '../src/lib/homepage-navigation.ts';
import {calendarPopoverPosition} from '../src/lib/date-picker.ts';
test('homepage navigation destinations remain absolute from every route',()=>{
 for(const page of ['/','/despre','/business/profil','/categorii/beauty-wellness']){
  const base='http://localhost:3000'+page;
  assert.equal(new URL(homepageLinks.services,base).href,'http://localhost:3000/cautare');
  assert.equal(new URL(homepageLinks.business,base).href,'http://localhost:3000/pentru-afaceri');
  assert.equal(new URL(homepageLinks.home,base).href,'http://localhost:3000/#top');
  assert.equal(new URL(homepageLinks.about,base).pathname,'/despre');
 }
 assert.equal(sectionFromHash('#explore'),'services');assert.equal(sectionFromHash('#about'),'business');assert.equal(sectionFromHash('#top'),'home');assert.equal(sectionFromHash('#other'),null);
});
test('active section accounts for sticky header and short business section at scroll limit',()=>{
 const geometry={headerHeight:80,viewportHeight:800,documentHeight:2400,servicesTop:500,businessTop:2100};
 assert.equal(activeHomeSection({...geometry,scrollY:0}),'home');
 assert.equal(activeHomeSection({...geometry,scrollY:0,viewportHeight:2500}),'home');
 assert.equal(activeHomeSection({...geometry,scrollY:404}),'services');
 assert.equal(activeHomeSection({...geometry,scrollY:1200}),'services');
 assert.equal(activeHomeSection({...geometry,scrollY:1600}),'business');
 assert.equal(activeHomeSection({...geometry,headerHeight:68,scrollY:400}),'home');
 assert.equal(activeHomeSection({...geometry,headerHeight:68,scrollY:420}),'services');
 assert.equal(anchorScrollTarget(2100,80,2400,800),1600);
 assert.equal(anchorScrollTarget(500,80,2400,800),404);
 assert.equal(anchorScrollTarget(0,80,2400,800),0);
});
test('calendar popover stays within desktop, tablet, mobile and short viewport bounds',()=>{
 for(const viewport of [{width:1920,height:1080},{width:1366,height:768},{width:768,height:1024},{width:390,height:844},{width:320,height:450}]){
  for(const rect of [{right:viewport.width-20,top:40,bottom:86},{right:viewport.width-20,top:viewport.height-90,bottom:viewport.height-44},{right:150,top:180,bottom:226}]){
   const p=calendarPopoverPosition(rect,viewport);assert.ok(p.left>=12);assert.ok(p.left+p.width<=viewport.width-12);assert.ok(p.top>=12);assert.ok(p.top+Math.min(350,p.maxHeight)<=viewport.height-12);
  }
 }
});
