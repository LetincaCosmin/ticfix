import { Discover } from '@/components/discover';
import { loadCatalog } from '@/server/catalog-page';
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) { const {catalog,error}=await loadCatalog(await searchParams); return <Discover key={JSON.stringify(catalog.filters)} catalog={catalog} error={error} showHero={false}/>; }
