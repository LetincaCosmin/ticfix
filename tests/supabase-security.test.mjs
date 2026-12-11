import assert from 'node:assert/strict';
import {test} from 'node:test';
import {safeReturnTo} from '../src/lib/auth-redirect.ts';
import {synchronizeProfile} from '../src/server/auth-profile.ts';
import {postgresOptions} from '../src/server/pg-options.ts';

test('auth redirects reject external, protocol-relative and backslash destinations',()=>{
 for(const path of ['https://evil.invalid','//evil.invalid','/\\evil.invalid','/\nevil.invalid','javascript:alert(1)','/auth/callback','/api/auth'])assert.equal(safeReturnTo(path),'/cont');
 assert.equal(safeReturnTo('/rezervare?locationId=123&serviceId=456'),'/rezervare?locationId=123&serviceId=456');
});
test('unconfirmed Auth identities never provision a profile',async()=>{
 let touched=false;
 await assert.rejects(()=>synchronizeProfile({$transaction(){touched=true;}},{id:'u',email:'a@example.invalid',user_metadata:{role:'ADMIN'}}),/confirmation/);
 assert.equal(touched,false);
});
test('mutable Auth metadata cannot grant administrator or supplier roles; server intent can grant supplier only',async()=>{
 for(const usage of [undefined,'provider']){
  const roles=new Set();let intent=usage?{usage,firstName:'A',lastName:'B'}:null;
  const tx={authRegistrationIntent:{findUnique:async()=>intent,deleteMany:async()=>{intent=null;}},user:{upsert:async()=>({id:'app-id'}),findUniqueOrThrow:async()=>({id:'app-id',roles:[...roles]})},userRole:{createMany:async({data})=>{for(const r of data)roles.add(r.role);}}};
  const db={$transaction:async work=>work(tx)};
  const identity={id:'auth-id',email:'a@example.invalid',email_confirmed_at:'2030-01-01',user_metadata:{role:'ADMIN',usage:'provider',roles:['ADMIN']}};
  await synchronizeProfile(db,identity);await synchronizeProfile(db,identity);
  assert.deepEqual([...roles].sort(),usage?['CLIENT','PROVIDER']:['CLIENT']);
 }
});
test('PostgreSQL transport cannot disable TLS with connection-string sslmode',()=>{
 const config=postgresOptions('postgresql://test:placeholder@pooler.invalid:6543/postgres?sslmode=disable&pgbouncer=true');
 assert.equal(config.ssl.rejectUnauthorized,true);assert.ok(!config.connectionString.includes('sslmode'));
});
