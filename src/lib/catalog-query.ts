import { z } from 'zod';
import { DEFAULT_LOCATION_ID } from './locations';

export type PublicFilters = { date?:string; q: string; city: string; category: string; term: string; min: number; max: number; rating: number; sort: 'recommended' | 'price' | 'rating'; page: number };
const numeric = (fallback: number, max: number) => z.preprocess(value => value === undefined || value === '' ? fallback : Number(value), z.number().finite().min(0).max(max));
const querySchema = z.object({
  q: z.string().trim().max(120).default(''), city: z.string().max(100).default(DEFAULT_LOCATION_ID),
  date:z.string().default('').refine(v=>v===''||(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v),'Date invalide.'),
  category: z.string().max(100).default(''), term: z.string().trim().max(80).default(''),
  min: numeric(0, 1_000_000), max: numeric(1_000_000, 1_000_000), rating: numeric(0, 5),
  sort: z.enum(['recommended', 'price', 'rating']).default('recommended'), page: z.preprocess(value => value === undefined ? 1 : Number(value), z.number().int().min(1).max(1000)),
}).refine(value => value.min <= value.max, { message: 'Prețul minim trebuie să fie mai mic decât maximul.' });
export function parseCatalogQuery(input: Record<string, string | string[] | undefined>, preferredCity?: string): PublicFilters {
  const { city, ...rest } = input;
  return querySchema.parse({ ...rest, city: city ?? preferredCity ?? DEFAULT_LOCATION_ID });
}
export function catalogUrl(path: string, filters: Partial<PublicFilters>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value !== '' && value !== undefined && !(key === 'page' && value === 1)) params.set(key, String(value));
  return `${path}?${params.toString()}`;
}
export const normalizeSearch = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function legacyCatalogUrl(input: Record<string,string|string[]|undefined>,category?:string) {
 const params=new URLSearchParams();
 for(const key of ['q','city','category','term','date','min','max','rating','sort','page']) {
  const value=input[key];if(typeof value==='string')params.set(key,value);
 }
 if(category)params.set('category',category);
 return '/cautare'+(params.size?'?'+params.toString():'');
}

