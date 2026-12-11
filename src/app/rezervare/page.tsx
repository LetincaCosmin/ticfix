import Link from 'next/link';
import { notFound } from 'next/navigation';
import { publicCatalog } from '@/server/public-catalog';
import { branchPresentation } from '@/components/public-business';
import { Booking } from '@/components/booking';
import {publicProfilePath,bookingPath} from '@/lib/public-business';
export const dynamic = 'force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{locationId?:string;serviceId?:string;date?:string;startsAt?:string}>}) {
  const {locationId,serviceId,date,startsAt}=await searchParams;
  if(!locationId)return <main className="container account-page"><h1>Alege o locație și un serviciu</h1><Link href="/cautare" className="primary">Explorează serviciile</Link></main>;
  const data=await publicCatalog.getLocation(locationId);if(!data)notFound();if(serviceId&&!data.branch.services.some(s=>s.id===serviceId))notFound();
  return <main className="container detail appointment-page"><Link className="back" href={publicProfilePath(data.business)}>Înapoi la afacere</Link><h1>Programare</h1>{data.business.locations.length>1&&<nav className="appointment-locations" aria-label="Alege locația">{data.business.locations.map(l=><Link className={l.id===locationId?'primary':'outline'} aria-current={l.id===locationId?'location':undefined} href={bookingPath(l.id,undefined,date)} key={l.id}>{l.name} · {l.city}</Link>)}</nav>}<Booking key={[locationId,serviceId,date,startsAt].join('|')} business={branchPresentation(data.business,data.branch)} source="supabase" bookingFlow initialServiceId={serviceId} initialDate={date} initialStartsAt={startsAt}/></main>;
}
