import { createHash, randomBytes } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import {isPostgresClient} from './database-kind';
import { DomainError } from './errors';

export const SESSION_COOKIE = 'ticfix-local-session';
export const TEST_IDENTITIES = ['client@ticfix.test', 'business@ticfix.test', 'admin@ticfix.test'] as const;
export const sessionInput = z.object({ email: z.enum(TEST_IDENTITIES) }).strict();
const hash = (value: string) => createHash('sha256').update(value).digest('hex');

export {assertSameOrigin} from './request-security';

export class LocalSessionService {
  private db: PrismaClient;
  private mode: string | undefined;
  constructor(db: PrismaClient, mode = process.env.NODE_ENV) { this.db = db; this.mode = mode; }
  async create(input: unknown, previousToken?: string) {
    if (isPostgresClient(this.db)||this.mode !== 'development') throw new DomainError('FORBIDDEN', 'Identitățile locale sunt disponibile numai în development.');
    const { email } = sessionInput.parse(input);
    const user = await this.db.user.findFirst({ where: { email, isTestIdentity: true }, include: { roles: true } });
    if (!user) throw new DomainError('NOT_FOUND', 'Rulează seed-ul local pentru identitățile de test.');
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000);
    await this.db.$transaction(async tx => {
      if (previousToken && /^[a-f0-9]{64}$/.test(previousToken)) await tx.localSession.deleteMany({ where: { tokenHash: hash(previousToken) } });
      await tx.localSession.deleteMany({ where: { expiresAt: { lte: new Date() } } });
      await tx.localSession.create({ data: { userId: user.id, tokenHash: hash(token), expiresAt } });
    });
    return { token, expiresAt, destination: user.roles.some(r => r.role === 'ADMIN') ? '/admin' : user.roles.some(r => r.role === 'PROVIDER') ? '/business' : '/client' };
  }
  async resolve(token?: string) {
    if (isPostgresClient(this.db)||this.mode !== 'development' || !token || !/^[a-f0-9]{64}$/.test(token)) return null;
    const session = await this.db.localSession.findUnique({ where: { tokenHash: hash(token) }, include: { user: { include: { roles: true } } } });
    if (!session || session.expiresAt <= new Date() || !session.user.isTestIdentity || !TEST_IDENTITIES.some(email => email === session.user.email)) return null;
    return session.user;
  }
  async revoke(token?: string) {
    if (isPostgresClient(this.db)||this.mode !== 'development') throw new DomainError('FORBIDDEN', 'Mediu indisponibil.');
    if (token && /^[a-f0-9]{64}$/.test(token)) await this.db.localSession.deleteMany({ where: { tokenHash: hash(token) } });
  }
}
