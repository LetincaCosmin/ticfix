import {mkdtemp,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {execFileSync} from 'node:child_process';
import {createDatabaseClient} from '../src/server/database.ts';
import {seedDevelopment} from '../prisma/seed-data.ts';
if(process.env.NODE_ENV==='production')throw Error('HTTP audit preparation is development-only.');
await mkdir('.test-data',{recursive:true});
const folder=await mkdtemp(resolve('.test-data/http-audit-')),file=resolve(folder,'audit.db');
const sqlite=new DatabaseSync(file);sqlite.exec('PRAGMA journal_mode=WAL');sqlite.close();
const url=`file:${file.replaceAll('\\','/')}`;
execFileSync(process.execPath,[resolve('node_modules/prisma/build/index.js'),'migrate','deploy'],{env:{...process.env,DATABASE_URL:url},stdio:'pipe'});
const db=createDatabaseClient(url);
try{await seedDevelopment(db);}finally{await db.$disconnect();}
await writeFile('.test-data/http-audit-runtime.json',JSON.stringify({folder,url}));
console.log('Isolated database ready. Start dev with DATABASE_URL from .test-data/http-audit-runtime.json, then run scripts/audit-booking-http.mjs.');
