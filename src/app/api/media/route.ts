import {media} from '@/server/media-runtime';
import {currentUser} from '@/server/session';
import {assertSameOrigin} from '@/server/request-security';
import {DomainError} from '@/server/errors';
export async function POST(request:Request){
 
 try{assertSameOrigin(request);const user=await currentUser();if(!user)return new Response('Unauthorized',{status:401});if(Number(request.headers.get('content-length'))>5_500_000)throw new DomainError('INVALID_STATE','Maximum 5 MB.');const form=await request.formData(),file=form.get('file');if(!(file instanceof File)||file.size>5_000_000)throw new DomainError('INVALID_STATE','Selectează o imagine de maximum 5 MB.');
 const result=await media.upload(user.id,{scope:form.get('scope'),...(form.get('businessId')?{businessId:form.get('businessId')}:{}),...(form.get('locationId')?{locationId:form.get('locationId')}:{}),...(form.get('replacePhotoId')?{replacePhotoId:form.get('replacePhotoId')}:{}),alt:String(form.get('alt')??'')},Buffer.from(await file.arrayBuffer()));return Response.json(result,{headers:{'Cache-Control':'no-store'}});
 }catch(e){return Response.json({error:e instanceof DomainError?e.message:'Imagine invalidă sau acces nepermis.'},{status:e instanceof DomainError&&e.code==='FORBIDDEN'?403:400});}
}
export async function DELETE(request:Request){try{assertSameOrigin(request);const user=await currentUser();if(!user)return new Response('Unauthorized',{status:401});return Response.json(await media.remove(user.id,await request.json()));}catch(e){return Response.json({error:e instanceof DomainError?e.message:'Operațiune invalidă.'},{status:e instanceof DomainError&&e.code==='FORBIDDEN'?403:400});}}
