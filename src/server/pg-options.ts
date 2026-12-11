import {readFileSync,existsSync} from 'node:fs';
import type {PoolConfig} from 'pg';

export function postgresOptions(value:string):PoolConfig {
  let url:URL;try{url=new URL(value);}catch{throw new Error('Invalid PostgreSQL configuration.');}
  if(!['postgres:','postgresql:'].includes(url.protocol)) throw new Error('PostgreSQL connection required.');
  const local=['localhost','127.0.0.1','::1'].includes(url.hostname);
  const ca=existsSync('config/certs/supabase-ca.crt')?readFileSync('config/certs/supabase-ca.crt','utf8'):undefined;
  for(const name of ['sslmode','sslrootcert','sslcert','sslkey','pgbouncer','connection_limit','pool_timeout'])url.searchParams.delete(name);
  return {connectionString:url.toString(),max:3,connectionTimeoutMillis:10000,idleTimeoutMillis:30000,
    ssl:local&&process.env.TICFIX_PG_TEST==='1'?false:{rejectUnauthorized:true,...(ca?{ca}:{})}};
}
