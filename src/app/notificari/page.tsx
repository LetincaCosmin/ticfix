import {NotificationCenter} from '@/components/notification-center';
import {notificationComposerData} from '@/server/notification-pages';
export const dynamic='force-dynamic';
export default async function Page(){const data=await notificationComposerData();return <main className="container account-page"><h1>Centrul de notificări</h1><NotificationCenter {...data}/></main>;}
