import {redirect} from 'next/navigation';
import {currentUser,userDestination} from '@/server/session';
import {safeReturnTo} from '@/lib/auth-redirect';
export const dynamic='force-dynamic';
export default async function Account({searchParams}:{searchParams:Promise<{returnTo?:string}>}){const target=safeReturnTo((await searchParams).returnTo);const user=await currentUser();if(!user)redirect('/login?returnTo='+encodeURIComponent(target));redirect(target==='/cont'?userDestination(user):target);}
