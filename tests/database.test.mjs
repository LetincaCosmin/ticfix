import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createDatabaseClient, resolveDatabaseUrl } from '../src/server/database.ts';
import { seedDevelopment, seedIds } from '../prisma/seed-data.ts';
import { BusinessService } from '../src/server/business-service.ts';
import { LocalCatalogRepository } from '../src/server/catalog-repository.ts';
import { scheduleInput, serviceInput } from '../src/server/validation.ts';
import { LocalSessionService, assertSameOrigin } from '../src/server/local-sessions.ts';
import { PublicCatalogRepository } from '../src/server/public-catalog-repository.ts';
import { parseCatalogQuery, catalogUrl } from '../src/lib/catalog-query.ts';

let db, service, catalog, testDirectory, databaseUrl;
const testRoot = resolve('.test-data');

before(async () => {
  await mkdir(testRoot, { recursive: true });
  testDirectory = await mkdtemp(resolve(testRoot, 'database-'));
  databaseUrl = `file:${resolve(testDirectory, 'integration.db').replaceAll('\\', '/')}`;
  const sqlite = new DatabaseSync(resolve(testDirectory, 'integration.db'));
  sqlite.exec('PRAGMA journal_mode=WAL;');
  sqlite.close();
  // Exercise the real tracked migrations against a fresh, isolated file.
  execFileSync(process.execPath, [resolve('node_modules/prisma/build/index.js'), 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: databaseUrl, NODE_ENV: 'test' }, stdio: 'pipe',
  });
  db = createDatabaseClient(databaseUrl);
  assert.equal(await db.user.count(), 0);
  await seedDevelopment(db);
  service = new BusinessService(db);
  catalog = new LocalCatalogRepository(db);
});

after(async () => {
  await db?.$disconnect();
  if (testDirectory) {
    // Verify the exact deletion target is a freshly created direct child.
    assert.equal(dirname(resolve(testDirectory)), testRoot);
    await rm(testDirectory, { recursive: true, force: true });
  }
});

test('tracked migrations and seed create a persistent relational database', async () => {
  assert.equal(await db.user.count(), 3);
  assert.equal(await db.business.count(), 3);
  assert.equal(await db.businessLocation.count(), 3);
  assert.equal(await db.locality.count(), 42);
  assert.equal(await db.booking.count(), 0);
  assert.equal(await db.businessSchedule.count(), 21);
  assert.equal(await db.scheduleBreak.count(), 18);
  const secondConnection = createDatabaseClient(databaseUrl);
  try { assert.equal(await secondConnection.user.count(), 3); }
  finally { await secondConnection.$disconnect(); }
  assert.throws(() => resolveDatabaseUrl('https://example.invalid/db'));
});

test('the seed is idempotent and preserves edited local data', async () => {
  await db.service.update({ where: { id: 'local-service-styling' }, data: { priceBani: 13500 } });
  const counts = [await db.user.count(), await db.business.count(), await db.service.count(), await db.scheduleBreak.count()];
  await seedDevelopment(db);
  assert.deepEqual([await db.user.count(), await db.business.count(), await db.service.count(), await db.scheduleBreak.count()], counts);
  assert.equal((await db.service.findUniqueOrThrow({ where: { id: 'local-service-styling' } })).priceBani, 13500);
});

test('the seed refuses production execution', async () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try { await assert.rejects(seedDevelopment(db), /disabled in production/); }
  finally { if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous; }
});

test('new owner can save a draft without fiscal data and the creation is audited atomically',async()=>{
 const owner='database-new-owner';await db.user.create({data:{emailConfirmedAt:new Date('2020-01-01'),id:owner,email:'new-owner@example.invalid',name:'TEST OWNER',roles:{create:{role:'PROVIDER'}}}});
 const created=await service.create(owner,{name:'TEST DRAFT',slug:'transactional-test',categoryId:'category-beauty'});assert.equal(created.status,'DRAFT');assert.equal(created.published,false);assert.equal(created.fiscalProfileId,null);
 assert.equal(await db.auditLog.count({where:{entityId:created.id,action:'BUSINESS_CREATED'}}),1);
 await assert.rejects(service.create(owner,{name:'SECOND TEST',slug:'second-business-test',categoryId:'category-beauty'}),e=>e.code==='INVALID_STATE');
 await assert.rejects(service.moderate(seedIds.client,{businessId:created.id,decision:'APPROVED'}),e=>e.code==='FORBIDDEN');
});

test('rejection stays private and records the reason and administrator', async () => {
  await service.moderate(seedIds.admin, { businessId: seedIds.pending, decision: 'REJECTED', reason: 'Local test rejection' });
  const rejected = await db.business.findUniqueOrThrow({ where: { id: seedIds.pending } });
  assert.equal(rejected.status, 'REJECTED');
  assert.equal(rejected.published, false);
  assert.equal(rejected.reviewedById, seedIds.admin);
  assert.equal(rejected.rejectionReason, 'Local test rejection');
  assert.ok(!(await catalog.listPublic()).some(b => b.id === seedIds.pending));
});

test('a second provider cannot read or change the first provider locations', async () => {
  await db.user.create({ data: {emailConfirmedAt:new Date('2020-01-01'), id: 'isolated-provider', email: 'isolation@ticfix.test', name: 'Isolation test only', isTestIdentity: true, roles: { create: { role: 'PROVIDER' } } } });
  assert.deepEqual(await service.listOwned('isolated-provider'), []);
  await assert.rejects(service.addLocation('isolated-provider', { businessId: seedIds.beauty, localityId: 'resita-cs', name: 'Unauthorized', address: 'Unauthorized test address', capacity: 1 }), error => error.code === 'FORBIDDEN');
  await assert.rejects(service.addService('isolated-provider', { locationId: seedIds.resita, categoryId: 'category-beauty', name: 'Unauthorized service', durationMinutes: 30, priceBani: 1000 }), error => error.code === 'FORBIDDEN');
});

test('server validation rejects forged publication and invalid financial/duration values', async () => {
  await assert.rejects(service.create(seedIds.provider, { name: 'Forged', slug: 'forged-test', categoryId: 'category-beauty', status: 'APPROVED', published: true }));
  await assert.rejects(service.create(seedIds.client, { name: 'Client creation', slug: 'client-test', categoryId: 'category-beauty' }), error => error.code === 'FORBIDDEN');
  assert.equal(serviceInput.safeParse({ locationId: seedIds.resita, categoryId: 'category-beauty', name: 'Invalid', durationMinutes: 0, priceBani: -1 }).success, false);
  assert.equal(scheduleInput.safeParse({ locationId: seedIds.resita, dayOfWeek: 1, opensMinute: 900, closesMinute: 500 }).success, false);
  await assert.rejects(db.businessLocation.update({ where: { id: seedIds.resita }, data: { capacity: 0 } }));
  await assert.rejects(db.service.update({ where: { id: 'local-service-hair' }, data: { priceBani: -1 } }));
  await assert.rejects(db.business.update({ where: { id: seedIds.pending }, data: { published: true } }));
});

test('catalog respects approval, publication, locality and active location/service', async () => {
  assert.ok((await catalog.listPublic('timisoara-tm')).every(b => b.status === 'APPROVED' && b.published && b.locations.every(l => l.localityId === 'timisoara-tm')));
  assert.deepEqual(await catalog.listPublic('iasi-is'), []);
  await db.businessLocation.update({ where: { id: seedIds.cluj }, data: { active: false } });
  assert.deepEqual(await catalog.listPublic('cluj-napoca-cj'), []);
  await db.businessLocation.update({ where: { id: seedIds.cluj }, data: { active: true } });
});

test('booking snapshots survive service edits; composite FK prevents service/location mismatch', async () => {
  const payload = {
    id: 'snapshot-booking', locationId: seedIds.resita, serviceId: 'local-service-hair', clientId: seedIds.client, createdById: seedIds.client,
    clientName: 'Local test', startsAt: new Date('2030-06-03T07:00:00Z'), endsAt: new Date('2030-06-03T07:45:00Z'),
    occupiedStartsAt: new Date('2030-06-03T07:00:00Z'), occupiedEndsAt: new Date('2030-06-03T08:00:00Z'),
    serviceNameSnapshot: 'Original test service', durationMinutes: 45, bufferAfterMinutes: 15, priceBani: 8500, isTestData: true,
  };
  await db.booking.create({ data: payload });
  await db.service.update({ where: { id: payload.serviceId }, data: { name: 'Edited name', durationMinutes: 90, priceBani: 19000 } });
  const booking = await db.booking.findUniqueOrThrow({ where: { id: payload.id } });
  assert.equal(booking.serviceNameSnapshot, payload.serviceNameSnapshot);
  assert.equal(booking.durationMinutes, 45);
  assert.equal(booking.priceBani, 8500);
  assert.equal(booking.endsAt.toISOString(), payload.endsAt.toISOString());
  await assert.rejects(db.booking.create({ data: { ...payload, id: 'invalid-location-booking', locationId: seedIds.timisoara } }));
});

test('breaks, review eligibility and invoice-line totals are enforced by SQLite', async () => {
  await assert.rejects(db.scheduleBreak.create({ data: { scheduleId: `${seedIds.resita}-day-1`, startsMinute: 100, endsMinute: 200 } }));
  await assert.rejects(db.review.create({ data: { userId: seedIds.client, businessId: seedIds.beauty, bookingId: 'snapshot-booking', rating: 5, comment: 'Not completed yet' } }));
  const invoice = await db.invoice.create({ data: { businessId: seedIds.beauty, reference: 'TEST-DRAFT-ONLY', isTestData: true } });
  await assert.rejects(db.invoiceLine.create({ data: { invoiceId: invoice.id, description: 'Draft test', quantity: 2, unitPriceBani: 1000, totalBani: 1000 } }));
});

test('local identities persist via opaque tokens, rotate and expire', async () => {
  const sessions = new LocalSessionService(db, 'development');
  const first = await sessions.create({ email: 'client@ticfix.test' });
  assert.equal(first.destination, '/client');
  assert.equal((await sessions.resolve(first.token)).id, seedIds.client);
  assert.equal(await sessions.resolve(seedIds.admin), null);
  const stored = await db.localSession.findFirstOrThrow({ where: { userId: seedIds.client } });
  assert.notEqual(stored.tokenHash, first.token);
  const second = await sessions.create({ email: 'business@ticfix.test' }, first.token);
  assert.equal(second.destination, '/business');
  assert.equal(await sessions.resolve(first.token), null);
  assert.equal((await new LocalSessionService(db, 'development').resolve(second.token)).id, seedIds.provider);
  await db.localSession.updateMany({ where: { userId: seedIds.provider }, data: { expiresAt: new Date(0) } });
  assert.equal(await sessions.resolve(second.token), null);
  const admin = await sessions.create({ email: 'admin@ticfix.test' });
  assert.equal(admin.destination, '/admin');
  await sessions.revoke(admin.token);
  assert.equal(await sessions.resolve(admin.token), null);
});

test('identity switching is disabled in production and rejects forged fields and origins', async () => {
  const sessions = new LocalSessionService(db, 'development');
  await assert.rejects(sessions.create({ email: 'isolation@ticfix.test' }));
  await assert.rejects(sessions.create({ email: 'client@ticfix.test', role: 'ADMIN' }));
  const production = new LocalSessionService(db, 'production');
  await assert.rejects(production.create({ email: 'admin@ticfix.test' }), error => error.code === 'FORBIDDEN');
  assert.equal(await production.resolve('a'.repeat(64)), null);
  assert.throws(() => assertSameOrigin(new Request('http://localhost:3000/api/local-session', { headers: { origin: 'https://attacker.invalid' } })));
  assert.throws(() => assertSameOrigin(new Request('http://localhost:3000/api/local-session')));
  assert.doesNotThrow(() => assertSameOrigin(new Request('http://localhost:3000/api/local-session', { headers: { origin: 'http://localhost:3000' } })));
});

test('SQLite public search combines service, city, category and price without fabricated ratings', async () => {
  await db.service.update({ where: { id: 'local-service-hair' }, data: { name: 'Îngrijire păr — TEST', priceBani: 9000, durationMinutes: 45 } });
  const repository = new PublicCatalogRepository(db, 'development');
  const filters = parseCatalogQuery({ city: 'resita-cs', q: 'INGRIJIRE PAR', category: 'beauty-wellness', min: '89', max: '91' });
  const results = await repository.search(filters);
  assert.equal(results.businesses.length, 1);
  assert.equal(results.businesses[0].branchId, seedIds.resita);
  assert.equal(results.businesses[0].reviews, 0);
  assert.equal(results.businesses[0].rating, '');
  assert.equal(results.hasRatings, false);
  assert.equal((await repository.search({ ...filters, city: 'timisoara-tm' })).total, 0);
  assert.equal((await repository.search({ ...filters, min: 91 })).total, 0);
  const timisoara = await repository.search(parseCatalogQuery({ city: 'timisoara-tm', q: 'STYLING' }));
  assert.equal(timisoara.businesses[0].branchId, seedIds.timisoara);
  assert.ok((await repository.search(parseCatalogQuery({ city: 'resita-cs' }))).businesses.every(b => b.services.length > 0));
});

test('only stored, published reviews affect ratings and only public locations resolve', async () => {
  await db.booking.update({ where: { id: 'snapshot-booking' }, data: { status: 'COMPLETED' } });
  await db.review.create({ data: { userId: seedIds.client, businessId: seedIds.beauty, bookingId: 'snapshot-booking', rating: 4, comment: 'Recenzie locală de test', published: true } });
  const repository = new PublicCatalogRepository(db, 'development');
  const result = await repository.search(parseCatalogQuery({ city: 'resita-cs', rating: '4', sort: 'rating' }));
  assert.equal(result.businesses.length, 1);
  assert.equal(result.businesses[0].rating, '4,0');
  assert.equal(result.businesses[0].reviews, 1);
  assert.equal((await repository.search(parseCatalogQuery({ city: 'resita-cs', rating: '4.5' }))).total, 0);
  assert.equal(await repository.getBusiness(seedIds.pending), null);
  const location = await repository.getLocation(seedIds.timisoara);
  assert.equal(location.branch.id, seedIds.timisoara);
  assert.equal(location.business.id, seedIds.beauty);
  assert.ok(location.branch.schedules.length > 0);
  await db.businessLocation.update({ where: { id: seedIds.cluj }, data: { active: false } });
  assert.equal(await repository.getLocation(seedIds.cluj), null);
  await db.businessLocation.update({ where: { id: seedIds.cluj }, data: { active: true } });
});

test('production excludes local test businesses and URL filters are validated/shareable', async () => {
  const repository = new PublicCatalogRepository(db, 'production');
  assert.equal((await repository.search(parseCatalogQuery({}))).total, 0);
  assert.equal(await repository.getBusiness(seedIds.beauty), null);
  assert.throws(() => parseCatalogQuery({ min: '100', max: '50' }));
  assert.throws(() => parseCatalogQuery({ q: ['duplicate', 'values'] }));
  assert.throws(() => parseCatalogQuery({ sort: 'arbitrary-sql', page: '-1' }));
  const filters = parseCatalogQuery({ city: 'timisoara-tm', q: 'păr', min: '10.5', max: '200', sort: 'price', page: '2' });
  const url = new URL(catalogUrl('/cautare', filters), 'http://localhost:3000');
  assert.deepEqual(parseCatalogQuery(Object.fromEntries(url.searchParams)), filters);
  await db.locality.create({ data: { id: 'campina-ph', name: 'Câmpina', county: 'Prahova', country: 'RO' } });
  assert.ok((await repository.localities()).some(l=>l.id==='campina-ph'));
});
test('homepage rotates only eligible city results and leaves explicit sorting and catalog search unchanged',async()=>{
 const repository=new PublicCatalogRepository(db,'development');
 for(let i=0;i<4;i++){
  const business=await db.business.create({data:{name:`[TEST] Rotation ${i}`,slug:`rotation-${i}`,categoryId:'category-beauty',status:i===3?'PENDING':'APPROVED',published:i!==3,isTestData:true,createdById:seedIds.provider,members:{create:{userId:seedIds.provider,role:'OWNER'}}}});
  const location=await db.businessLocation.create({data:{businessId:business.id,localityId:i===2?'timisoara-tm':'resita-cs',name:'Rotation location',address:'Test only address',capacity:1}});
  await db.businessSchedule.create({data:{locationId:location.id,dayOfWeek:1,opensMinute:540,closesMinute:1080,closed:false}});
  await db.service.create({data:{locationId:location.id,categoryId:'category-beauty',name:'Rotation service',durationMinutes:30,priceBani:1000+i*100}});
 }
 const filters=parseCatalogQuery({city:'resita-cs'}),day=new Date('2026-11-23T09:00Z');
 const a=await repository.search(filters,{homepage:true,now:day}),b=await repository.search(filters,{homepage:true,now:new Date('2026-11-23T19:00Z')});
 assert.equal(a.rotationPeriod,'2026-11-23');assert.deepEqual(a.businesses.map(b=>b.id),b.businesses.map(b=>b.id));
 assert.ok(!a.businesses.some(b=>b.name==='[TEST] Rotation 2'||b.name==='[TEST] Rotation 3'));assert.ok(a.businesses.every(b=>b.locationId==='resita-cs'));
 const tomorrow=await repository.search(filters,{homepage:true,now:new Date('2026-11-24T09:00Z')});assert.notEqual(a.businesses[0].id,tomorrow.businesses[0].id);
 const prices=await repository.search({...filters,sort:'price'},{homepage:true,now:day});assert.equal(prices.rotationPeriod,undefined);const minimums=prices.businesses.map(b=>Math.min(...b.services.map(s=>s.price)));assert.deepEqual(minimums,[...minimums].sort((a,b)=>a-b));
 const rating=await repository.search({...filters,sort:'rating'},{homepage:true,now:day});assert.equal(rating.rotationPeriod,undefined);assert.equal(rating.businesses[0].id,seedIds.beauty);
 assert.equal((await repository.search(filters)).rotationPeriod,undefined);
 assert.equal((await repository.search({...filters,q:'Rotation'},{homepage:true,now:day})).rotationPeriod,undefined);
});
