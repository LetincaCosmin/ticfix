import {NotificationDetail} from '@/components/notification-center';
import {notificationDetailData} from '@/server/notification-pages';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{id:string}>}){return <main className="container account-page"><NotificationDetail {...await notificationDetailData((await params).id)}/></main>;}
