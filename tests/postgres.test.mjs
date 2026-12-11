import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import pg from 'pg';
import {PrismaClient} from '@prisma/client';
import {PrismaPg} from '@prisma/adapter-pg';
import {markPostgres} from '../src/server/database-kind.ts';
import {BookingService} from '../src/server/booking-service.ts';
import {seedDevelopment,seedIds} from '../prisma/seed-data.ts';

test('PostgreSQL independent connections enforce capacity and idempotency', {skip:!process.env.TICFIX_PG_TEST_URL},async()=>{
 const url=new URL(process.env.TICFIX_PG_TEST_URL);
 assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname),'Only a separate LOCAL PostgreSQL test database is allowed.');
 const schema='ticfix_test_'+randomUUID().replaceAll('-','');
 const admin=new pg.Client({connectionString:url.toString()});await admin.connect();
 const clients=[];
 try{
  await admin.query(`CREATE SCHEMA "${schema}"`);await admin.query(`SET search_path TO "${schema}"`);
  const migration=(await readFile('prisma/migrations/20261203120000_postgres_supabase/migration.sql','utf8')).split('-- All instant columns')[0].replace('BEGIN;','').replace('CREATE SCHEMA IF NOT EXISTS "public";','');
  await admin.query(migration);
  const finance=(await readFile('prisma/migrations/20261203220000_commercial_billing/migration.sql','utf8')).split('ALTER TABLE public."FiscalProfile" ENABLE')[0].replace('BEGIN;','');
  await admin.query(finance);
  const beauty=(await readFile('prisma/migrations/20261204003000_beauty_activation/migration.sql','utf8')).split('UPDATE "Category"')[0].replace('BEGIN;','');await admin.query(beauty);await admin.query('ALTER TABLE "User" ADD COLUMN "emailConfirmedAt" TIMESTAMPTZ(3)');
  for(let i=0;i<5;i++){const client=new PrismaClient({adapter:new PrismaPg({connectionString:url.toString(),max:2},{schema})});markPostgres(client);clients.push(client);}
  process.env.TICFIX_PG_TEST='1';await seedDevelopment(clients[0]);
  for(const capacity of [1,2,3]){
   await clients[0].businessLocation.update({where:{id:seedIds.resita},data:{capacity}});
   const startsAt=`2030-06-${17+capacity}T06:00:00.000Z`;
   const results=await Promise.allSettled(Array.from({length:10},(_,i)=>new BookingService(clients[i%clients.length],()=>new Date('2030-06-01')).create(seedIds.client,{locationId:seedIds.resita,serviceId:'local-service-hair',startsAt,idempotencyKey:randomUUID()})));
   assert.equal(results.filter(r=>r.status==='fulfilled').length,capacity);
  }
  const engine=new BookingService(clients[0],()=>new Date('2030-06-01')),input={locationId:seedIds.resita,serviceId:'local-service-hair',startsAt:'2030-06-25T06:00:00.000Z',idempotencyKey:randomUUID()};
  const [a,b]=await Promise.all([engine.create(seedIds.client,input),new BookingService(clients[1],()=>new Date('2030-06-01')).create(seedIds.client,input)]);assert.equal(a.id,b.id);
 }finally{for(const c of clients)await c.$disconnect();assert.match(schema,/^ticfix_test_[a-f0-9]{32}$/);await admin.query(`DROP SCHEMA "${schema}" CASCADE`);await admin.end();delete process.env.TICFIX_PG_TEST;}
});
