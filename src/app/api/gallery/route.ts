import {media} from '@/server/media-runtime';
import {currentUser} from '@/server/session';
import {assertSameOrigin} from '@/server/request-security';
import {DomainError} from '@/server/errors';
/** Compatibility endpoint: same gallery workflow, now using protected media storage. */
export async function POST(request:Request){
 
 try{assertSameOrigin(request);const user=await currentUser();if(!user)return new Response('Unauthorized',{status:401});if(Number(request.headers.get('content-length'))>5_500_000)throw new DomainError('INVALID_STATE','Maximum 5 MB.');const form=await request.formData(),file=form.get('file');if(!(file instanceof File)||file.size>5_000_000)throw new DomainError('INVALID_STATE','Selectează o imagine de maximum 5 MB.');
 return Response.json(await media.upload(user.id,{scope:'GALLERY',businessId:String(form.get('businessId')),alt:String(form.get('alt')??''),cover:form.get('cover')==='on'},Buffer.from(await file.arrayBuffer())));
 }catch(e){return Response.json({error:e instanceof DomainError?e.message:'Imagine invalidă.'},{status:e instanceof DomainError&&e.code==='FORBIDDEN'?403:400});}
}
