import {invalidatePublicCatalog} from '@/server/catalog-invalidation';
import {management} from '@/server/management-runtime';
import {currentUser} from '@/server/session';
import {assertSameOrigin} from '@/server/request-security';
import {DomainError} from '@/server/errors';
export async function POST(request:Request){
 
 try{assertSameOrigin(request);const user=await currentUser();if(!user)return Response.json({error:'Sesiune necesară.'},{status:401});const {operation,...input}=await request.json();const result=await management.execute(user.id,operation,input);invalidatePublicCatalog();return Response.json(result,{headers:{'Cache-Control':'no-store'}});
 }catch(e){return Response.json({error:e instanceof DomainError?e.message:String(e).includes('Unique constraint')?'Există deja o înregistrare cu aceste date.':'Date invalide sau operațiune indisponibilă.'},{status:e instanceof DomainError&&e.code==='FORBIDDEN'?403:400});}
}
