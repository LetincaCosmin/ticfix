import type { PrismaClient } from '@prisma/client';

export class LocalCatalogRepository {
  private readonly database: PrismaClient;
  constructor(database: PrismaClient) { this.database = database; }

  listPublic(localityId?: string) {
    return this.database.business.findMany({
      where: { status: 'APPROVED', published: true, locations: { some: { active: true, ...(localityId ? { localityId } : {}) } } },
      include: { category: true, locations: { where: { active: true, ...(localityId ? { localityId } : {}) }, include: { locality: true, services: { where: { active: true }, orderBy: { priceBani: 'asc' } } } } },
      orderBy: { name: 'asc' },
    });
  }
}
