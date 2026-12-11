import { bookings } from '@/server/booking-runtime';
import { currentUser } from '@/server/session';
import { DomainError } from '@/server/errors';
export async function GET(request:Request) {
  
  try {
    const input=Object.fromEntries(new URL(request.url).searchParams);
    if('month' in input)return Response.json(await bookings.month(input),{headers:{'Cache-Control':'no-store'}});
    const result=await bookings.slots(input,(await currentUser())?.id);
    return Response.json({slots:result.slots,timeZone:result.timeZone},{headers:{'Cache-Control':'no-store'}});
  } catch(error) { return Response.json({error:error instanceof DomainError?error.message:'Datele cererii sunt invalide.'},{status:error instanceof DomainError&&error.code==='FORBIDDEN'?403:400}); }
}
