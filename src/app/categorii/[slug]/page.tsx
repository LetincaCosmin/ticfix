import {notFound,permanentRedirect} from 'next/navigation';
import {publicCatalog} from '@/server/public-catalog';
import {legacyCatalogUrl} from '@/lib/catalog-query';
export default async function Page({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}) {const {slug}=await params;if(!(await publicCatalog.categories()).some(c=>c.slug===slug))notFound();permanentRedirect(legacyCatalogUrl(await searchParams,slug));}
