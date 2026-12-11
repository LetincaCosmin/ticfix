import {media} from '@/server/media-runtime';
import {currentUser} from '@/server/session';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 
 try{const asset=await media.read((await params).id,(await currentUser())?.id);return new Response(new Uint8Array(asset.bytes),{headers:{'Content-Type':asset.mimeType,'Cache-Control':asset.private?'private, no-store':'no-store','X-Content-Type-Options':'nosniff'}});}catch{return new Response('Not found',{status:404});}
}
