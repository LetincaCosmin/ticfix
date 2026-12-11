import {PrismaClient} from '@prisma/client';
import {PrismaPg} from '@prisma/adapter-pg';
import {PrismaBetterSqlite3} from '@prisma/adapter-better-sqlite3';
import {createRequire} from 'node:module';
import {isAbsolute,resolve} from 'node:path';
import {markPostgres} from './database-kind';
import {postgresOptions} from './pg-options';
export function resolveDatabaseUrl(value=process.env.DATABASE_URL??''){
 if(value===':memory:')return value;
 if(!value.startsWith('file:')||value.includes('?'))throw new Error('An isolated SQLite file is required.');
 const file=value.slice(5);if(!file)throw new Error('A SQLite filename is required.');
 return `file:${isAbsolute(file)?file:resolve(process.cwd(),'prisma',file)}`;
}
export function createDatabaseClient(url?:string):PrismaClient {
 const value=url??process.env.DATABASE_URL??'';
 if(value.startsWith('file:')||value===':memory:'){
  if(!url&&process.env.NODE_ENV!=='test')throw new Error('SQLite is isolated to explicit test clients.');
  const require=createRequire(resolve(process.cwd(),'package.json'));
  const LocalClient=require('./generated/sqlite').PrismaClient;
  return new LocalClient({adapter:new PrismaBetterSqlite3({url:resolveDatabaseUrl(value),timeout:5000})}) as PrismaClient;
 }
 const client=new PrismaClient({adapter:new PrismaPg(postgresOptions(value))});markPostgres(client);return client;
}
