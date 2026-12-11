import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bookingPath,publicProfilePath,reviewSummary,welcomeCardState,businessInitials} from '../src/lib/public-business.ts';
import {configuredSiteOrigin,safeStructuredJson,publicBusinessStructuredData} from '../src/lib/business-seo.ts';
test('profile and reservation routes preserve explicit location, service and date',()=>{
 assert.equal(publicProfilePath({id:'private-id',slug:'salon-test'}),'/afaceri/salon-test');
 const u=new URL(bookingPath('branch','service','2026-12-10'),'http://localhost');
 assert.equal(u.pathname,'/rezervare');assert.deepEqual(Object.fromEntries(u.searchParams),{locationId:'branch',serviceId:'service',date:'2026-12-10'});
 assert.equal(businessInitials('  Ana Beauty '),'AB');
});
test('welcome distinguishes reservations, consumption and paid readiness',()=>{
 const partial=welcomeCardState({limit:10,used:2,reserved:1,paidReady:false});assert.equal(partial.available,7);assert.equal(partial.segments.filter(s=>s==='reserved').length,1);
 assert.equal(welcomeCardState({limit:10,used:7,reserved:3,paidReady:true}).financial,false);
 assert.equal(welcomeCardState({limit:10,used:10,reserved:0,paidReady:true}).financial,true);
 assert.equal(welcomeCardState({limit:10,used:10,reserved:0,paidReady:false}).needsBilling,true);
});
test('ratings exclude invalid values and zero reviews create no aggregate',()=>{
 assert.equal(reviewSummary([]).average,0);assert.deepEqual(reviewSummary([{rating:5},{rating:4},{rating:0},{rating:8}]).distribution.map(r=>r.count),[1,1,0,0,0]);
 const b={id:'a',slug:'salon',name:'Salon',description:'',categories:['Frizerie'],category:'Frizerie',locations:[],reviews:[],image:'',logo:'',publicEmail:'',phone:'',isTestData:false};
 assert.equal('aggregateRating' in publicBusinessStructuredData(b,'https://example.test'),false);
 assert.equal('url' in publicBusinessStructuredData(b,null),false);
});
test('SEO never invents an origin and JSON-LD cannot break out of a script',()=>{
 assert.equal(configuredSiteOrigin(''),null);assert.equal(configuredSiteOrigin('javascript:alert(1)'),null);assert.equal(configuredSiteOrigin('https://user:pass@example.test'),null);
 const s=safeStructuredJson({name:'</script><script>alert(1)</script>'});assert.equal(s.includes('<'),false);assert.equal(JSON.parse(s).name,'</script><script>alert(1)</script>');
});
