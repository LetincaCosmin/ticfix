import assert from 'node:assert/strict';
import {test} from 'node:test';
import {legacyCatalogUrl,catalogUrl,parseCatalogQuery} from '../src/lib/catalog-query.ts';
import {accountLinks} from '../src/lib/public-account-navigation.ts';
import {dashboardSections,dashboardRoot} from '../src/lib/dashboards.ts';
test('legacy category links preserve filters and ignore redirect injection',()=>{
 const target=legacyCatalogUrl({city:'timisoara-tm',category:'old',date:'2030-06-03',sort:'price',page:'2',next:'https://invalid.example'},'coafor-hairstyling');
 const url=new URL(target,'https://ticfix.invalid');assert.equal(url.pathname,'/cautare');
 assert.deepEqual(Object.fromEntries(url.searchParams),{city:'timisoara-tm',category:'coafor-hairstyling',date:'2030-06-03',sort:'price',page:'2'});
 assert.equal(legacyCatalogUrl({}),'/cautare');
});
test('date removal, category deselection and history URLs retain all other search choices',()=>{
 const before=parseCatalogQuery({city:'timisoara-tm',category:'coafor-hairstyling',date:'2030-06-03',sort:'rating',min:'25'});
 const original=catalogUrl('/cautare',before),cleared=catalogUrl('/cautare',{...before,date:'',category:''});
 const parse=url=>parseCatalogQuery(Object.fromEntries(new URL(url,'https://ticfix.invalid').searchParams));
 assert.deepEqual(parse(original),before);assert.equal(parse(cleared).date,'');assert.equal(parse(cleared).category,'');assert.equal(parse(cleared).min,25);assert.equal(parse(cleared).city,before.city);assert.equal(parse(cleared).sort,'rating');
 assert.throws(()=>parseCatalogQuery({date:'2030-02-31'}));assert.throws(()=>parseCatalogQuery({min:'100',max:'20'}));
});
test('account navigation uses existing routes and separates client provider and admin actions',()=>{
 for(const role of ['CLIENT','PROVIDER','ADMIN'])for(const link of accountLinks(role)){
  assert.ok(link.href.startsWith(dashboardRoot[role]));const section=link.href.slice(dashboardRoot[role].length).replace(/^\//,'');assert.ok(dashboardSections[role].some(s=>s.slug===section));
 }
 assert.ok(accountLinks('CLIENT').some(l=>l.href==='/client/favorite'));
 assert.ok(accountLinks('PROVIDER').some(l=>l.href==='/business/calendar-programari'));
 assert.equal(accountLinks('CLIENT').some(l=>l.href.startsWith('/business')),false);
 assert.equal(accountLinks('ADMIN')[0].href,'/admin');
});
