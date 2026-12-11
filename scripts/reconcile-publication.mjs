import {loadEnvironment} from './load-environment.mjs';
import {createDatabaseClient} from '../src/server/database.ts';
import {refreshPublication} from '../src/server/business-lifecycle.ts';
import {publicationRequirements} from '../src/lib/publication.ts';
loadEnvironment();
const id=process.argv.find(a=>a.startsWith('--business='))?.slice(11);
if(!id)throw Error('Provide exactly one --business=ID. Default mode is read-only.');
const db=createDatabaseClient();
try{
 const b=await db.business.findUniqueOrThrow({where:{id},include:{category:true,categories:{include:{category:true}},members:{where:{role:'OWNER'},include:{user:{select:{emailConfirmedAt:true}}}},locations:{include:{locality:true,services:{include:{category:true}},schedules:true}}}});
 const policy=publicationRequirements(b);console.log(JSON.stringify({businessId:id,name:b.name,before:{status:b.status,published:b.published},ready:policy.ready,missing:policy.missing,blocked:policy.blocked}));
 if(process.argv.includes('--apply')){
  if(!policy.ready||!b.members[0])throw Error('Not eligible. No publication change applied.');
  const saved=await db.$transaction(tx=>refreshPublication(tx,id,b.members[0].userId),{isolationLevel:'ReadCommitted',timeout:20000});
  console.log(JSON.stringify({after:{status:saved.status,published:saved.published},audited:true}));
 }
}finally{await db.$disconnect();}
