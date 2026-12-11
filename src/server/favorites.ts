import 'server-only';
import { db } from './db';
import { currentUser } from './session';
import { z } from 'zod';
import { DomainError } from './errors';

export async function favoriteIds() {
  const user = await currentUser();
  if (!user) return [];
  return (await db.favorite.findMany({ where: { userId: user.id }, select: { businessId: true } })).map(f => f.businessId);
}
export async function updateFavorite(input: unknown) {
  const user = await currentUser();
  if (!user?.roles.some(r => r.role === 'CLIENT')) throw new DomainError('FORBIDDEN', 'Autentifica-te pentru a salva favorite.');
  const { businessId, favorite } = z.object({ businessId: z.string().min(1).max(100), favorite: z.boolean() }).strict().parse(input);
  if (!await db.business.findFirst({ where: { id: businessId, status: 'APPROVED', published: true } })) throw new DomainError('NOT_FOUND', 'Afacere indisponibilă.');
  if (favorite) await db.favorite.upsert({ where: { userId_businessId: { userId: user.id, businessId } }, create: { userId: user.id, businessId }, update: {} });
  else await db.favorite.deleteMany({ where: { userId: user.id, businessId } });
  return { favorite };
}
