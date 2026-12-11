import { bookings } from '@/server/booking-runtime';
import { currentUser } from '@/server/session';
import { assertSameOrigin } from '@/server/request-security';
import { DomainError } from '@/server/errors';
async function mutate(request:Request,change:boolean) {
  
  try {
    assertSameOrigin(request); const user=await currentUser();
    if(!user)return Response.json({error:'Autentifica-te pentru a continua.'},{status:401});
    const body=await request.json();
    const result=change?await bookings.change(user.id,body):await bookings.create(user.id,body);
    return Response.json({id:result.id,status:result.status,startsAt:result.startsAt.toISOString(),durationMinutes:result.durationMinutes,priceBani:result.priceBani,serviceName:result.serviceNameSnapshot},{headers:{'Cache-Control':'no-store'}});
  } catch(error) {return Response.json({error:error instanceof DomainError?error.message:'Date invalide. Reîncarcă intervalele.'},{status:error instanceof DomainError&&error.code==='FORBIDDEN'?403:error instanceof DomainError&&error.code==='CONFLICT'?409:400});}
}
export const POST=(request:Request)=>mutate(request,false);
export const PATCH=(request:Request)=>mutate(request,true);
