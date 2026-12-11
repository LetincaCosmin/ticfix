import 'server-only';
import { cookies } from 'next/headers';
import { parseCatalogQuery } from '@/lib/catalog-query';
import { DEFAULT_LOCATION_ID } from '@/lib/locations';
import { publicCatalog } from './public-catalog';
import { favoriteIds } from './favorites';

export async function loadCatalog(input: Record<string, string | string[] | undefined>,homepage=false) {
  const saved = (await cookies()).get('ticfix-location')?.value;
  const localities = await publicCatalog.localities();
  const preferred = localities.find(l=>l.id===saved)?.id ?? DEFAULT_LOCATION_ID;
  const parsed = (() => { try { return { filters: parseCatalogQuery(input, preferred), error: '' }; } catch { return { filters: parseCatalogQuery({}, preferred), error: 'Filtre invalide. Verifică prețurile, evaluarea și parametrii căutării.' }; } })();
  const catalog = await publicCatalog.search(parsed.filters,{homepage});
  if(!localities.some(l=>l.id===parsed.filters.city))parsed.error='Localitatea nu este disponibilă. Alege o localitate din listă.';
  if(parsed.filters.category&&!catalog.categories?.some(c=>c.slug===parsed.filters.category))parsed.error='Categoria nu este disponibilă. Alege o categorie activă.';
  const withFavorites = { ...catalog,  favoriteIds: await favoriteIds() };
  return { catalog: parsed.error ? { ...withFavorites, businesses: [], total: 0 } : withFavorites, error: parsed.error };
}

