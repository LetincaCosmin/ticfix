import type { Prisma, PrismaClient, Role } from '@prisma/client';
import { DomainError } from './errors';

type Database = PrismaClient | Prisma.TransactionClient;

// actorId must come from a server-validated local session in module 2, not a form.
export async function requireRole(db: Database, actorId: string, role: Role) {
  const granted = await db.userRole.findUnique({ where: { userId_role: { userId: actorId, role } } });
  if (!granted) throw new DomainError('FORBIDDEN', 'Nu ai permisiunea pentru această operațiune.');
}

export async function requireBusinessMember(db: Database, actorId: string, businessId: string) {
  await requireRole(db, actorId, 'PROVIDER');
  const membership = await db.businessMember.findUnique({ where: { businessId_userId: { businessId, userId: actorId } } });
  if (!membership) throw new DomainError('FORBIDDEN', 'Nu ai acces la această afacere.');
}

export async function requireLocationMember(db: Database, actorId: string, locationId: string) {
  const location = await db.businessLocation.findUnique({ where: { id: locationId } });
  if (!location) throw new DomainError('NOT_FOUND', 'Locația nu a fost găsită.');
  await requireBusinessMember(db, actorId, location.businessId);
  return location;
}
