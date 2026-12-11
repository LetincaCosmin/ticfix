import 'server-only';
import { db } from './db';
import { PublicCatalogRepository } from './public-catalog-repository';
export const publicCatalog = new PublicCatalogRepository(db);
