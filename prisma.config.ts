import {defineConfig} from 'prisma/config';
import {resolve,isAbsolute} from 'node:path';
import {loadEnvironment} from './scripts/load-environment.mjs';
loadEnvironment();
const sqlite=process.env.DATABASE_URL?.startsWith('file:');
const migrationUrl=process.env.DIRECT_URL??process.env.DATABASE_URL;
let pgUrl=migrationUrl;
if(migrationUrl?.startsWith('postgres')){const u=new URL(migrationUrl);u.searchParams.set('sslmode','verify-full');u.searchParams.set('sslrootcert',resolve(process.env.SUPABASE_DB_CA_FILE??'config/certs/supabase-ca.crt').replaceAll('\\','/'));pgUrl=u.toString();}
const file=process.env.DATABASE_URL?.slice(5)??'';
export default defineConfig({
 schema:sqlite?'prisma/sqlite/schema.prisma':'prisma/schema.prisma',
 migrations:{path:sqlite?'prisma/sqlite/migrations':'prisma/migrations'},
 datasource:{url:sqlite?`file:${isAbsolute(file)?file:resolve('prisma',file)}`:pgUrl},
});
