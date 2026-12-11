import {loadEnvironment} from './load-environment.mjs';
import {Client} from 'pg';
import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
loadEnvironment();
const ca=process.env.SUPABASE_DB_CA_FILE??resolve('config/certs/supabase-ca.crt');
async function main(){
 if(!existsSync(ca))throw Object.assign(new Error(),{code:'CA_CERTIFICATE_REQUIRED'});
 const url=new URL(process.env.DIRECT_URL);
 if(url.port!=='5432'||!url.hostname.endsWith('.pooler.supabase.com'))throw Object.assign(new Error(),{code:'EXPECTED_SESSION_POOLER_5432'});
 for(const p of ['sslmode','sslrootcert','sslcert','sslkey'])url.searchParams.delete(p);
 const client=new Client({connectionString:url.toString(),connectionTimeoutMillis:10000,ssl:{rejectUnauthorized:true,ca:readFileSync(ca,'utf8')}});
 try{
  await client.connect();
  const tables=(await client.query("select tablename from pg_tables where schemaname='public' order by tablename")).rows.map(x=>x.tablename);
  // Fresh initial migration only. Existing deployment is inspected, never reset/baselined automatically.
  if(tables.length){
   if(!tables.includes('_prisma_migrations'))throw Object.assign(new Error(),{code:'UNEXPECTED_SCHEMA_REQUIRES_REVIEW'});
   const history=(await client.query('select migration_name,checksum,finished_at from public._prisma_migrations')).rows;
   const {createHash}=await import('node:crypto');
   if(!history.length||history.some(h=>!h.finished_at||!existsSync(`prisma/migrations/${h.migration_name}/migration.sql`)||createHash('sha256').update(readFileSync(`prisma/migrations/${h.migration_name}/migration.sql`)).digest('hex')!==h.checksum))throw Object.assign(new Error(),{code:'MIGRATION_HISTORY_REQUIRES_REVIEW'});
   const expected=history.flatMap(h=>[...readFileSync(`prisma/migrations/${h.migration_name}/migration.sql`,'utf8').matchAll(/CREATE TABLE \"([^\"\n]+)\"/g)].map(m=>m[1]));
   if(expected.some(t=>!tables.includes(t))||tables.some(t=>t!=='_prisma_migrations'&&!expected.includes(t)))throw Object.assign(new Error(),{code:'UNEXPECTED_SCHEMA_REQUIRES_REVIEW'});
   console.log('Existing application schema recognized; applied migration checksums verified.');
  }
  const buckets=await client.query("select id from storage.buckets where id='ticfix-media'");if(!tables.length&&buckets.rowCount)throw Object.assign(new Error(),{code:'EXISTING_BUCKET_REQUIRES_REVIEW'});
  console.log('TLS verified. Schema preflight passed. No resets or test data transfer.');
  if(process.argv.includes('--check'))return;
  const backups=await import('node:fs/promises');const folders=await backups.readdir('.backups');
  if(!folders.length)throw Object.assign(new Error(),{code:'VERIFIED_BACKUP_REQUIRED'});
  const manifests=await Promise.all(folders.map(f=>backups.readFile(resolve('.backups',f,'manifest.json'),'utf8').then(JSON.parse).catch(()=>null)));
  if(!manifests.some(m=>m?.integrity?.some(x=>x.integrity_check==='ok')))throw Object.assign(new Error(),{code:'BACKUP_INTEGRITY_REQUIRED'});
  url.searchParams.set('sslmode','verify-full');url.searchParams.set('sslrootcert',resolve(ca).replaceAll('\\','/'));
  try{execFileSync(process.execPath,[resolve('node_modules/prisma/build/index.js'),'migrate','deploy'],{env:{...process.env,DIRECT_URL:url.toString()},stdio:'pipe'});}catch{throw Object.assign(new Error(),{code:'PRISMA_MIGRATION_FAILED_REVIEW_DATABASE_BEFORE_RETRY'});}
  const result=await client.query("select count(*)::int tables,count(*) filter(where rowsecurity)::int secured from pg_tables where schemaname='public' and tablename<>'_prisma_migrations'");
  console.log('Migration applied:',result.rows[0]);
 }finally{await client.end();}
}
main().catch(e=>{console.error('Migration stopped:',e.code??'UNEXPECTED_ERROR','No credentials logged.');process.exitCode=1;});
