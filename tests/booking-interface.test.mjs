import assert from 'node:assert/strict';
import {test} from 'node:test';
import {webcrypto} from 'node:crypto';
import {createRequestId} from '../src/lib/request-id.ts';
import {calendarMonth,shiftMonth,romanianTime,validCalendarDate,locationDate} from '../src/lib/calendar.ts';
import {parseCatalogQuery,catalogUrl} from '../src/lib/catalog-query.ts';
import {authValidation} from '../src/lib/auth-validation.ts';
test('HTTP LAN crypto without randomUUID still produces valid unique booking keys',()=>{
 const insecureContext={getRandomValues:webcrypto.getRandomValues.bind(webcrypto)};
 assert.equal(insecureContext.randomUUID,undefined);
 const keys=new Set(Array.from({length:100},()=>createRequestId(insecureContext)));
 assert.equal(keys.size,100);for(const key of keys)assert.match(key,/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
 assert.throws(()=>createRequestId({}),/Browserul/);
});
test('monthly calendar handles Monday alignment, leap February and year navigation',()=>{
 assert.equal(calendarMonth('2024-02').days.length,29);assert.equal(calendarMonth('2025-02').days.length,28);
 assert.equal(calendarMonth('2026-06').offset,0);assert.equal(calendarMonth('2026-11').offset,6);
 assert.equal(shiftMonth('2026-12',1),'2027-01');assert.equal(shiftMonth('2026-01',-1),'2025-12');
 assert.equal(romanianTime('2030-06-03T06:15:00Z'),'09:15');
 assert.equal(validCalendarDate('2030-02-30'),false);assert.equal(validCalendarDate(['2030-06-03']),false);
 assert.equal(locationDate(new Date('2030-06-03T22:30:00Z')),'2030-06-04');
});
test('quick booking date and city survive validated URL roundtrip without choosing a business',()=>{
 const filters=parseCatalogQuery({q:'Tuns',city:'timisoara-tm',date:'2030-06-03'});
 const url=new URL(catalogUrl('/cautare',filters),'http://localhost');
 assert.equal(url.pathname,'/cautare');assert.equal(url.searchParams.get('date'),'2030-06-03');assert.equal(url.searchParams.has('locationId'),false);
 assert.deepEqual(parseCatalogQuery(Object.fromEntries(url.searchParams)),filters);
 assert.throws(()=>parseCatalogQuery({date:'2030-02-30'}));
});
test('public auth forms validate locally without creating accounts or exposing admin registration',()=>{
 const form=new FormData();for(const [key,value] of Object.entries({email:'local@test.invalid',password:'example-only',confirmPassword:'example-only',firstName:'Test',lastName:'Local',phone:'0700000000',usage:'client',terms:'on'}))form.set(key,value);
 assert.equal(authValidation('register',form),'');form.set('usage','provider');assert.equal(authValidation('register',form),'');
 form.set('usage','admin');assert.notEqual(authValidation('register',form),'');form.set('usage','client');
 form.set('confirmPassword','mismatch');assert.notEqual(authValidation('register',form),'');form.set('confirmPassword','example-only');
 form.delete('terms');assert.notEqual(authValidation('register',form),'');
 const recovery=new FormData();recovery.set('email','local@test.invalid');assert.equal(authValidation('forgot-password',recovery),'');
 recovery.set('email','invalid');assert.notEqual(authValidation('forgot-password',recovery),'');
 assert.notEqual(authValidation('login',recovery),'');
});
