import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { registerHooks } from 'node:module';

// Resolve the application's extensionless TS imports with Node's native loader.
registerHooks({ resolve(specifier, context, nextResolve) {
  try { return nextResolve(specifier, context); }
  catch (error) {
    if (error.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
    throw error;
  }
} });

const { businesses } = await import('../src/lib/data.ts');
const { filterBusinesses } = await import('../src/lib/search.ts');
const { locations, DEFAULT_LOCATION_ID, resolveLocationId } = await import('../src/lib/locations.ts');
const { getAvailability } = await import('../src/lib/catalog.ts');
const store = await import('../src/lib/location-store.ts');
const base = { locationId: DEFAULT_LOCATION_ID, query: '', category: 'Toate', term: '', maxPrice: 350, minRating: 0, sort: 'recommended' };

let saved;
beforeEach(() => {
  saved = new Map();
  globalThis.window = new EventTarget();
  window.localStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) };
  store.selectLocation(DEFAULT_LOCATION_ID);
});

test('locality IDs are unique, real catalog entries and the configured default is present', () => {
  assert.equal(new Set(locations.map(l => l.id)).size, locations.length);
  assert.equal(locations.length, 42);
  assert.ok(locations.some(l => l.id === DEFAULT_LOCATION_ID));
  assert.equal(resolveLocationId('untrusted-id'), DEFAULT_LOCATION_ID);
  assert.equal(resolveLocationId(null), DEFAULT_LOCATION_ID);
});

test('location filtering never leaks the default-city fixtures into another city', () => {
  assert.equal(filterBusinesses(businesses, base).length, 6);
  for (const location of locations.filter(l => l.id !== DEFAULT_LOCATION_ID)) {
    assert.deepEqual(filterBusinesses(businesses, { ...base, locationId: location.id }), []);
  }
});

test('query, category, price and rating compose without mutating the source', () => {
  const initialIds = businesses.map(b => b.id);
  assert.deepEqual(filterBusinesses(businesses, { ...base, query: 'manichiura' }).map(b => b.id), ['bloom-beauty']);
  assert.deepEqual(filterBusinesses(businesses, { ...base, category: 'Auto & moto' }).map(b => b.id), ['autocare']);
  assert.deepEqual(filterBusinesses(businesses, { ...base, maxPrice: 50, minRating: 4.9 }).map(b => b.id), ['studio-noir']);
  assert.deepEqual(filterBusinesses(businesses, { ...base, category: 'Auto & moto', query: 'masaj' }), []);
  assert.equal(filterBusinesses(businesses, { ...base, sort: 'price' })[0].id, 'studio-noir');
  assert.equal(filterBusinesses(businesses, { ...base, sort: 'rating' })[0].id, 'zen');
  assert.deepEqual(businesses.map(b => b.id), initialIds);
});

test('location is persisted and restored by a fresh store instance', async () => {
  assert.equal(store.selectLocation('timisoara-tm'), true);
  assert.equal(saved.get(store.LOCATION_KEY), 'timisoara-tm');
  const freshStore = await import('../src/lib/location-store.ts?fresh');
  assert.equal(freshStore.getLocationSnapshot(), 'timisoara-tm');
  assert.equal(store.selectLocation('invalid-city'), false);
  assert.equal(store.getLocationSnapshot(), 'timisoara-tm');
});

test('location remains usable with storage blocked and updates subscribers', () => {
  window.localStorage.setItem = () => { throw new Error('Blocked'); };
  let changes = 0;
  const unsubscribe = store.subscribeLocation(() => changes++);
  store.selectLocation('cluj-napoca-cj');
  assert.equal(store.getLocationSnapshot(), 'cluj-napoca-cj');
  assert.equal(changes, 1);
  unsubscribe();
  store.selectLocation(DEFAULT_LOCATION_ID);
  assert.equal(changes, 1);
});

test('storage changes from another tab validate the locality before using it', () => {
  const unsubscribe = store.subscribeLocation(() => {});
  const event = new Event('storage');
  Object.assign(event, { key: store.LOCATION_KEY, newValue: 'invalid-id' });
  window.dispatchEvent(event);
  assert.equal(store.getLocationSnapshot(), DEFAULT_LOCATION_ID);
  unsubscribe();
});

test('no backend never returns a reservable time slot', () => {
  assert.deepEqual(getAvailability(), { status: 'unavailable', reason: 'backend-not-connected', slots: [] });
});
