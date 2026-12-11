import 'server-only';
import { createDatabaseClient } from './database';

const globalDatabase = globalThis as unknown as { ticfixDatabase?: ReturnType<typeof createDatabaseClient> };
export const db = globalDatabase.ticfixDatabase ?? createDatabaseClient();
if (process.env.NODE_ENV !== 'production') globalDatabase.ticfixDatabase = db;
