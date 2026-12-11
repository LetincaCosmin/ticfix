import {loadEnvironment} from './load-environment.mjs';
import {Client} from 'pg';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
loadEnvironment();
const url=new URL(process.env.DIRECT_URL);for(const k of ['sslmode','sslrootcert'])url.searchParams.delete(k);
const c=new Client({connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca:readFileSync(process.env.SUPABASE_DB_CA_FILE??resolve('config/certs/supabase-ca.crt'),'utf8')}});
try{
 const data=JSON.parse(readFileSync('prisma/reference-data.json','utf8'));await c.connect();await c.query('BEGIN');
 for(const l of data.localities)await c.query('INSERT INTO public."Locality"(id,name,county,country) VALUES($1,$2,$3,$4) ON CONFLICT(id) DO NOTHING',[l.id,l.name,l.county,l.country]);
 for(const x of data.categories)await c.query('INSERT INTO public."Category"(id,name,slug,active,"beautyAllowed","sortOrder",icon) VALUES($1,$2,$3,true,true,$4,$5) ON CONFLICT(id) DO NOTHING',[x.id,x.name,x.slug,x.sortOrder,x.icon]);
 await c.query('COMMIT');console.log('Reference localities/categories initialized. No users, businesses or bookings transferred.');
}catch{await c.query('ROLLBACK').catch(()=>{});console.error('Reference initialization failed. No credentials logged.');process.exitCode=1;}finally{await c.end();}
