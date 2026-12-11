import {existsSync, readFileSync} from 'node:fs';
import {parseEnv} from 'node:util';

// Explicit process variables (isolated tests/CI) win; local file wins over .env.
export function loadEnvironment() {
  for (const file of ['.env.local','.env']) if(existsSync(file)) {
    for(const [key,value] of Object.entries(parseEnv(readFileSync(file,'utf8'))))
      if(process.env[key]===undefined) process.env[key]=value;
  }
}
