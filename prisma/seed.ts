import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { createDatabaseClient } from '../src/server/database';
import { seedDevelopment } from './seed-data';

if (existsSync('.env')) loadEnvFile('.env');
const db = createDatabaseClient();
try {
  await seedDevelopment(db);
  console.log('Local seed ready: 3 test identities, 3 test businesses, 3 locations. No bookings created.');
} finally {
  await db.$disconnect();
}
