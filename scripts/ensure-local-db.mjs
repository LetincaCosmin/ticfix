import { existsSync, mkdirSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { loadEnvFile } from 'node:process';
import { DatabaseSync } from 'node:sqlite';

if (existsSync('.env')) loadEnvFile('.env');
const url = process.env.DATABASE_URL ?? 'file:./dev.db';
if (!url.startsWith('file:') || url.includes('?')) throw new Error('Expected a local SQLite filename.');
const filename = url.slice(5);
if (!filename) throw new Error('Expected a local SQLite filename.');
const file = isAbsolute(filename) ? filename : resolve('prisma', filename);
mkdirSync(dirname(file), { recursive: true });
// Opens or creates the file, never deletes, resets or overwrites existing tables.
const sqlite = new DatabaseSync(file);
sqlite.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
sqlite.close();
console.log('Local SQLite file ready (WAL enabled).');
