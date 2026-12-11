import {notFound,redirect} from 'next/navigation';
import {publicCatalog} from '@/server/public-catalog';
import {bookingPath,publicProfilePath} from '@/lib/public-business';
export const dynamic='force-dynamic';
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{serviceId?:string;date?:string}>}){const {id}=await params,q=await searchParams,data=await publicCatalog.getLocation(id);if(!data)notFound();if(q.serviceId){if(!data.branch.services.some(s=>s.id===q.serviceId))notFound();redirect(bookingPath(id,q.serviceId,q.date));}redirect(publicProfilePath(data.business)+'?'+new URLSearchParams({location:id,...(q.date?{date:q.date}:{})}));}
