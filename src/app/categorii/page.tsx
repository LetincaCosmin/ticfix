import {permanentRedirect} from 'next/navigation';
import {legacyCatalogUrl} from '@/lib/catalog-query';
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {permanentRedirect(legacyCatalogUrl(await searchParams));}
