import 'server-only';
import {notFound,redirect} from 'next/navigation';
import {currentUser} from './session';
import {db} from './db';
export async function notificationViewer(){const user=await currentUser();if(!user)redirect('/cont');return user;}
export async function notificationDetailData(id:string){const user=await notificationViewer();const item=await db.notification.findFirst({where:{id,userId:user.id}});if(!item)notFound();const provider=user.roles.some(r=>r.role==='PROVIDER'),admin=user.roles.some(r=>r.role==='ADMIN');let relatedHref:string|undefined;
 if(item.relatedType==='Booking'&&item.relatedId){const booking=await db.booking.findUnique({where:{id:item.relatedId},include:{location:true}});if(booking){const date=new Intl.DateTimeFormat('en-CA',{timeZone:booking.location.timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(booking.startsAt);relatedHref=`${booking.clientId===user.id?'/client/programari':provider?'/business/calendar-programari':admin?'/admin/programari':'/client/programari'}?${new URLSearchParams({bookingId:booking.id,date})}`;}}
 if(item.relatedType==='Invoice')relatedHref=`${admin?'/admin/facturare':'/business/facturare'}?tab=facturi&invoiceId=${encodeURIComponent(item.relatedId??'')}`;
 if(item.relatedType==='Billing')relatedHref=admin?'/admin/facturare':'/business/facturare';
 if(item.relatedType==='Business')relatedHref=admin?'/admin/afaceri':provider?'/business/afaceri':`/afaceri/${item.relatedId}`;
 return {notice:{...item,createdAt:item.createdAt.toISOString(),readAt:item.readAt?.toISOString()??null,archivedAt:item.archivedAt?.toISOString()??null},relatedHref};}
export async function notificationComposerData(){const user=await notificationViewer();const canSend=user.roles.some(r=>r.role==='ADMIN');return {canSend,users:canSend?await db.user.findMany({select:{id:true,name:true,email:true},orderBy:{name:'asc'}}):[]};}
