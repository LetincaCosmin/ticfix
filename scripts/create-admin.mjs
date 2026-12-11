import {loadEnvironment} from './load-environment.mjs';
import {Client} from 'pg';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
loadEnvironment();
const id=process.argv[2];
if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id??''))throw Error('Usage: npm run db:admin -- <verified Supabase Auth UUID>');
const u=new URL(process.env.DIRECT_URL);for(const k of ['sslmode','sslrootcert'])u.searchParams.delete(k);
const c=new Client({connectionString:u.toString(),ssl:{rejectUnauthorized:true,ca:readFileSync(process.env.SUPABASE_DB_CA_FILE??resolve('config/certs/supabase-ca.crt'),'utf8')}});
try{
 await c.connect();await c.query('BEGIN');
 const identity=await c.query('SELECT id FROM auth.users WHERE id=$1::uuid AND email_confirmed_at IS NOT NULL',[id]);
 if(!identity.rowCount)throw Error('A confirmed Supabase identity is required.');
 const profile=await c.query('SELECT id FROM public."User" WHERE "authId"=$1::uuid AND NOT "isTestIdentity" FOR UPDATE',[id]);
 if(profile.rowCount!==1)throw Error('Log in to TicFix first to create the verified profile.');
 const actor=profile.rows[0].id;
 await c.query('INSERT INTO public."UserRole"("userId",role) VALUES($1,\'ADMIN\') ON CONFLICT DO NOTHING',[actor]);
 await c.query('INSERT INTO public."AuditLog"(id,"actorId",action,"entityType","entityId",metadata,"createdAt") VALUES($1,$2,\'ADMIN_BOOTSTRAP\',\'User\',$2,$3,now())',[randomUUID(),actor,JSON.stringify({method:'verified-auth-uuid-cli'})]);
 await c.query('COMMIT');console.log('Administrator role assigned to the verified UUID. No password created.');
}catch{await c.query('ROLLBACK').catch(()=>{});console.error('Admin bootstrap failed. Verify certificate, confirmed UUID and existing profile.');process.exitCode=1;}finally{await c.end();}
