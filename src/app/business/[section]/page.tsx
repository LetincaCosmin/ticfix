import {DashboardView} from '@/components/dashboard-view';
import {redirect} from 'next/navigation';
import {requireSessionRole} from '@/server/session';
export default async function Page({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {section}=await params;await requireSessionRole('PROVIDER');const input=await searchParams;
 const query=Object.fromEntries(Object.entries(input).filter((entry):entry is [string,string]=>typeof entry[1]==='string'&&['date','view','locationId','serviceId','businessId','status','bookingId','tab','period','page','q','sort','state','invoiceStatus','invoiceId'].includes(entry[0])));
 if(section==='recenzii')redirect('/business#evaluari');
 if(section==='calendar'||section==='programari')redirect(`/business/calendar-programari${Object.keys(query).length?'?'+new URLSearchParams(query):''}`);
 return <DashboardView role="PROVIDER" section={section} calendarQuery={query}/>;
}
