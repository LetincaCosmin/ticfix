import {currentUser} from '@/server/session';
import {businessSlugAvailability} from '@/server/management-runtime';
export async function GET(request:Request){const user=await currentUser();if(!user)return new Response('Unauthorized',{status:401});try{const q=new URL(request.url).searchParams;return Response.json(await businessSlugAvailability(user.id,(q.get('value')??'').slice(0,120),q.get('businessId')??undefined),{headers:{'Cache-Control':'private, no-store'}});}catch{return new Response('Acces interzis',{status:403});}}
