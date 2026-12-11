import type { Business, Category } from './catalog';

export type SearchFilters = {
  locationId: string;
  query: string;
  category: Category;
  term: string;
  maxPrice: number;
  minRating: number;
  sort: 'recommended' | 'price' | 'rating';
};
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const price = (business: Business) => business.services.length ? Math.min(...business.services.map(s => s.price)) : Infinity;
const rating = (business: Business) => Number(business.rating.replace(',', '.')) || 0;

export function filterBusinesses(businesses: readonly Business[], filters: SearchFilters): Business[] {
  return businesses.filter(b => {
    const text = normalize([b.name, b.specialty, b.category, ...b.services.map(s => s.name)].join(' '));
    return b.locationId === filters.locationId && (filters.category === 'Toate' || b.category === filters.category) &&
      text.includes(normalize(filters.query)) && text.includes(normalize(filters.term)) &&
      price(b) <= filters.maxPrice && rating(b) >= filters.minRating;
  }).sort((a, b) => filters.sort === 'price' ? price(a) - price(b) : filters.sort === 'rating' ? rating(b) - rating(a) : 0);
}
