import {loadEnvironment} from './load-environment.mjs';
import {Client} from 'pg';
import {readFileSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
loadEnvironment();
const u=new URL(process.env.DIRECT_URL);for(const k of ['sslmode','sslrootcert'])u.searchParams.delete(k);
const c=new Client({connectionString:u.toString(),ssl:{rejectUnauthorized:true,ca:readFileSync('config/certs/supabase-ca.crt','utf8')}});
try{await c.connect();await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');const tables=(await c.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows.map(x=>x.tablename);const snapshot={at:new Date().toISOString(),version:(await c.query('SHOW server_version')).rows,tables:{},columns:(await c.query("SELECT table_name,column_name,data_type,is_nullable,column_default FROM information_schema.columns WHERE table_schema='public' ORDER BY table_name,ordinal_position")).rows,indexes:(await c.query("SELECT indexdef FROM pg_indexes WHERE schemaname='public'")).rows};for(const table of tables){if(!/^[A-Za-z_]+$/.test(table))throw Error('Unexpected table identifier');snapshot.tables[table]=(await c.query(`SELECT * FROM public."${table}"`)).rows;}await c.query('COMMIT');const dir=resolve('.backups','postgres-'+new Date().toISOString().replaceAll(/[:.]/g,'-'));await mkdir(dir,{recursive:true});const bytes=Buffer.from(JSON.stringify(snapshot,null,2));await writeFile(resolve(dir,'application-snapshot.json'),bytes);await writeFile(resolve(dir,'manifest.json'),JSON.stringify({sha256:createHash('sha256').update(bytes).digest('hex'),transaction:'REPEATABLE READ READ ONLY',authAndStorageInternalTablesExcluded:true}));console.log('Application PostgreSQL snapshot saved:',dir,'Tables:',tables.length);}catch(e){console.error('Backup stopped:',e.code??'UNEXPECTED_ERROR');process.exitCode=1;}finally{await c.end();}
