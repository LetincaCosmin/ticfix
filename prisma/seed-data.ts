import {isPostgresClient} from '../src/server/database-kind';
import type { PrismaClient } from '@prisma/client';
import { locations } from '../src/lib/locations';

export const seedIds = {
  client: 'local-client', provider: 'local-provider', admin: 'local-admin',
  beauty: 'local-business-beauty', auto: 'local-business-auto', pending: 'local-business-pending',
  resita: 'local-location-resita', timisoara: 'local-location-timisoara', cluj: 'local-location-cluj',
};

// Create-only upserts preserve user operations when the seed is run again.
export async function seedDevelopment(db: PrismaClient) {
  if (process.env.NODE_ENV === 'production'||(isPostgresClient(db)&&process.env.TICFIX_PG_TEST!=='1')) throw new Error('Development seed is disabled in production.');
  await db.$transaction(async tx => {
    for (const [id, email, name, roles] of [
      [seedIds.client, 'client@ticfix.test', 'Client local de test', ['CLIENT']],
      [seedIds.provider, 'business@ticfix.test', 'Furnizor local de test', ['CLIENT', 'PROVIDER']],
      [seedIds.admin, 'admin@ticfix.test', 'Administrator local de test', ['CLIENT', 'ADMIN']],
    ] as const) {
      await tx.user.upsert({ where: { id }, update: {}, create: { id, email, name,emailConfirmedAt:new Date('2020-01-01'),isTestIdentity: true } });
      for (const role of roles) await tx.userRole.upsert({ where: { userId_role: { userId: id, role } }, update: {}, create: { userId: id, role } });
    }
    for (const location of locations) await tx.locality.upsert({ where: { id: location.id }, update: {}, create: { id: location.id, name: location.name, county: location.county, country: location.countryCode } });
    for (const [id, slug, name] of [
      ['category-beauty', 'beauty-wellness', 'Beauty & wellness'], ['category-auto', 'auto-moto', 'Auto & moto'],
      ['category-health', 'sanatate', 'Sănătate'], ['category-home', 'casa-gradina', 'Casă & grădină'],
      ['category-fitness', 'sport-fitness', 'Sport & fitness'], ['category-pets', 'animale', 'Animale de companie'],
    ]) await tx.category.upsert({ where: { id }, update: {}, create: { id, slug, name,beautyAllowed:true } });

    for (const business of [
      { id: seedIds.beauty, slug: 'studio-local-test', name: '[TEST LOCAL] Studio TicFix', categoryId: 'category-beauty', status: 'APPROVED' as const, published: true },
      { id: seedIds.auto, slug: 'atelier-local-test', name: '[TEST LOCAL] Atelier auto', categoryId: 'category-auto', status: 'APPROVED' as const, published: true },
      { id: seedIds.pending, slug: 'cerere-locala-test', name: '[TEST LOCAL] Cerere în așteptare', categoryId: 'category-health', status: 'PENDING' as const, published: false },
    ]) {
      await tx.business.upsert({ where: { id: business.id }, update: {}, create: { ...business, description: 'Afacere fictivă exclusiv pentru operațiuni în mediul local de test.', createdById: seedIds.provider, isTestData: true, ...(business.status === 'APPROVED' ? { reviewedById: seedIds.admin, reviewedAt: new Date('2026-01-01T00:00:00.000Z') } : {}) } });
      await tx.businessMember.upsert({ where: { businessId_userId: { businessId: business.id, userId: seedIds.provider } }, update: {}, create: { businessId: business.id, userId: seedIds.provider, role: 'OWNER' } });
    }

    for (const location of [
      { id: seedIds.resita, businessId: seedIds.beauty, localityId: 'resita-cs', name: 'Locație de test Reșița', address: 'Adresă de test, fără activitate comercială', capacity: 2 },
      { id: seedIds.timisoara, businessId: seedIds.beauty, localityId: 'timisoara-tm', name: 'Locație de test Timișoara', address: 'Adresă de test, fără activitate comercială', capacity: 1 },
      { id: seedIds.cluj, businessId: seedIds.auto, localityId: 'cluj-napoca-cj', name: 'Locație de test Cluj-Napoca', address: 'Adresă de test, fără activitate comercială', capacity: 1 },
    ]) {
      await tx.businessLocation.upsert({ where: { id: location.id }, update: {}, create: location });
      for (let dayOfWeek = 0; dayOfWeek <= 6; dayOfWeek++) {
        const scheduleId = `${location.id}-day-${dayOfWeek}`;
        await tx.businessSchedule.upsert({ where: { locationId_dayOfWeek: { locationId: location.id, dayOfWeek } }, update: {}, create: { id: scheduleId, locationId: location.id, dayOfWeek, opensMinute: 540, closesMinute: 1080, closed: dayOfWeek === 0 } });
        if (dayOfWeek !== 0) await tx.scheduleBreak.upsert({ where: { id: `${scheduleId}-break` }, update: {}, create: { id: `${scheduleId}-break`, scheduleId, startsMinute: 780, endsMinute: 840, label: 'Pauză de prânz — test' } });
      }
    }
    for (const service of [
      { id: 'local-service-hair', locationId: seedIds.resita, categoryId: 'category-beauty', name: 'Tuns — serviciu local de test', durationMinutes: 45, priceBani: 8500, bufferAfterMinutes: 15 },
      { id: 'local-service-styling', locationId: seedIds.timisoara, categoryId: 'category-beauty', name: 'Styling — serviciu local de test', durationMinutes: 60, priceBani: 12000, bufferAfterMinutes: 0 },
      { id: 'local-service-auto', locationId: seedIds.cluj, categoryId: 'category-auto', name: 'Diagnoză — serviciu local de test', durationMinutes: 30, priceBani: 10000, bufferAfterMinutes: 0 },
    ]) await tx.service.upsert({ where: { id: service.id }, update: {}, create: service });

    await tx.notification.upsert({ where: { id: 'local-initial-notification' }, update: {}, create: { id: 'local-initial-notification', userId: seedIds.client, kind: 'LOCAL_ENVIRONMENT', title: 'Mediu local de test', body: 'Date fictive. Aceste identități nu reprezintă autentificare securizată.' } });
    await tx.auditLog.upsert({ where: { id: 'local-initial-audit' }, update: {}, create: { id: 'local-initial-audit', actorId: seedIds.admin, action: 'LOCAL_SEED_CREATED', entityType: 'Environment', entityId: 'local', metadata: { isTestData: true } } });
  }, { timeout: 30_000 });
}
