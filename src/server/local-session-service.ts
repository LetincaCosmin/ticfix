import 'server-only';
import { db } from './db';
import { LocalSessionService } from './local-sessions';
export const localSessions = new LocalSessionService(db);
