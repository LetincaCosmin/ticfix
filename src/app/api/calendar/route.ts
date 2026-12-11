import {invalidatePublicCatalog} from '@/server/catalog-invalidation';
import {calendar} from '@/server/calendar-runtime';
import {bookings} from '@/server/booking-runtime';
import {currentUser} from '@/server/session';
import {assertSameOrigin} from '@/server/request-security';
import {DomainError} from '@/server/errors';
export async function POST(request:Request){
 
 try{assertSameOrigin(request);const user=await currentUser();if(!user)return Response.json({error:'Sesiune necesară.'},{status:401});
 const {operation,...input}=await request.json();
 const result=operation==='configure'?await calendar.configure(user.id,input):operation==='block'?await calendar.block(user.id,input):operation==='remove-block'?await calendar.removeBlock(user.id,input):operation==='manual'?await bookings.create(user.id,input,true):null;
 if(!result)throw new DomainError('INVALID_STATE','Operațiune invalidă.');invalidatePublicCatalog();return Response.json(result,{headers:{'Cache-Control':'no-store'}});
 }catch(e){return Response.json({error:e instanceof DomainError?e.message:'Date invalide. Verifică orele și pauzele.'},{status:e instanceof DomainError&&e.code==='FORBIDDEN'?403:e instanceof DomainError&&e.code==='CONFLICT'?409:400});}
}
