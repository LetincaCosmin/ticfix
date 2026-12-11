import {loadEnvironment} from './load-environment.mjs';
import {Client} from 'pg';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
loadEnvironment();
const url=new URL(process.env.DIRECT_URL);for(const k of ['sslmode','sslrootcert'])url.searchParams.delete(k);
const client=new Client({connectionString:url.toString(),connectionTimeoutMillis:10000,ssl:{rejectUnauthorized:true,ca:readFileSync(process.env.SUPABASE_DB_CA_FILE??resolve('config/certs/supabase-ca.crt'),'utf8')}});
try{
 await client.connect();
 const summary={at:new Date().toISOString()};
 for(const [key,sql] of Object.entries({
  counts:'SELECT (SELECT count(*) FROM public."User") users,(SELECT count(*) FROM public."Business") businesses,(SELECT count(*) FROM public."Booking") bookings',
  rls:"SELECT count(*) filter(where rowsecurity) secured,count(*) total FROM pg_tables WHERE schemaname='public'",
  apiGrants:"SELECT grantee,table_name,privilege_type FROM information_schema.role_table_grants WHERE table_schema='public' AND grantee IN ('anon','authenticated','PUBLIC')",
  migrations:'SELECT migration_name,finished_at IS NOT NULL applied FROM public._prisma_migrations',
  constraints:"SELECT contype,count(*) FROM pg_constraint WHERE connamespace='public'::regnamespace GROUP BY contype",
  billingSettings:'SELECT "automaticPreparationEnabled","restrictionsEnabled","fiscalConfigured","approvedAt" IS NOT NULL approved FROM public."BillingSettings"',
  financialBucket:"SELECT id,public,file_size_limit FROM storage.buckets WHERE id='ticfix-financial'",
  bucket:"SELECT id,public,file_size_limit,allowed_mime_types FROM storage.buckets WHERE id='ticfix-media'",
  runtimeRole:'SELECT current_user,rolbypassrls FROM pg_roles WHERE rolname=current_user',
 }))summary[key]=(await client.query(sql)).rows;
 const headers={apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY};
 const settings=await (await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+'/auth/v1/settings',{headers})).json();
 summary.auth={emailEnabled:settings.external?.email,googleEnabled:settings.external?.google,emailAutoconfirm:settings.mailer_autoconfirm};
 summary.anonymousDataApi={};
 for(const name of ['User','Booking','Notification','Business'])summary.anonymousDataApi[name]=(await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+'/rest/v1/'+name+'?select=id&limit=1',{headers})).status;
 await client.query('BEGIN');await client.query('SET LOCAL ROLE authenticated');
 try{await client.query('SELECT id FROM public."User" LIMIT 1');summary.authenticatedSqlRead='UNEXPECTED_ACCESS';}catch(e){summary.authenticatedSqlRead=e.code;}
 await client.query('ROLLBACK');
 console.log(JSON.stringify(summary,null,2));
}catch(e){console.error('Audit failed:',e.code??'UNEXPECTED_ERROR');process.exitCode=1;}finally{await client.end();}
