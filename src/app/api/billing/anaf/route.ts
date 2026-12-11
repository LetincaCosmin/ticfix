import {currentUser} from '@/server/session';
import {assertSameOrigin} from '@/server/request-security';
import {anafLookup} from '@/server/billing-runtime';
import {DomainError} from '@/server/errors';
export async function POST(request:Request){try{assertSameOrigin(request);const user=await currentUser();if(!user)return new Response('Unauthorized',{status:401});const data=await request.json();return Response.json(await anafLookup(user.id,String(data.cui)),{headers:{'Cache-Control':'no-store'}});}catch(e){return Response.json({error:e instanceof DomainError?e.message:'Verificarea este indisponibilă. Completează manual datele.'},{status:e instanceof DomainError&&e.code==='FORBIDDEN'?403:400});}}
