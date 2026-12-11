import { Discover } from '@/components/discover';
import { loadCatalog } from '@/server/catalog-page';
import {Suspense} from 'react';
import {DiscoverySkeleton} from '@/components/discovery-skeleton';
type HomeProps={searchParams:Promise<Record<string,string|string[]|undefined>>};
async function HomeResults({searchParams}:HomeProps){const {catalog,error}=await loadCatalog(await searchParams,true);return <Discover key={JSON.stringify(catalog.filters)} catalog={catalog} error={error}/>;}
export default function Home(props:HomeProps){return <Suspense fallback={<DiscoverySkeleton/>}><HomeResults {...props}/></Suspense>;}
