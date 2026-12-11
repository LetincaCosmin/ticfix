import {mkdir,cp,readdir,readFile,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import Database from 'better-sqlite3';
const root=resolve('.backups',new Date().toISOString().replaceAll(/[:.]/g,'-'));
await mkdir(root,{recursive:true});
const source=new Database('prisma/dev.db');await source.backup(join(root,'dev.db'));source.close();
const restored=new Database(join(root,'dev.db'),{readonly:true});const integrity=restored.pragma('integrity_check');restored.close();
if(integrity.some(x=>x.integrity_check!=='ok'))throw Error('Backup integrity failed.');
for(const name of ['prisma/schema.prisma','prisma/sqlite','prisma/migrations','prisma.config.ts','package.json','package-lock.json','next.config.ts','tsconfig.json','eslint.config.mjs','config/certs','src','scripts','docs','.local-media','public'])if(existsSync(name))await cp(name,join(root,name),{recursive:true});
const hashes={};
async function hash(dir,prefix=''){for(const entry of await readdir(dir,{withFileTypes:true})){const relative=join(prefix,entry.name);if(entry.isDirectory())await hash(join(dir,entry.name),relative);else hashes[relative]=createHash('sha256').update(await readFile(join(dir,entry.name))).digest('hex');}}
await hash(root);await writeFile(join(root,'manifest.json'),JSON.stringify({createdAt:new Date().toISOString(),integrity,envIncluded:false,hashes},null,2));
console.log('Verified local backup:',root);
