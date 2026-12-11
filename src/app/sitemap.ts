import type {MetadataRoute} from 'next';
import {configuredSiteOrigin} from '@/lib/business-seo';
import {publicProfilePath} from '@/lib/public-business';
import {publicCatalog} from '@/server/public-catalog';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const origin=configuredSiteOrigin();if(!origin)return [];
 return [{url:origin+'/'},...(await publicCatalog.profileIndex()).map(b=>({url:origin+publicProfilePath(b),lastModified:b.updatedAt}))];
}
