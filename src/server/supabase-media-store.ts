import 'server-only';
import {serverSupabase} from './supabase';
import type {MediaStore} from './media-store';
const bucket='ticfix-media';
export const supabaseMediaStore:MediaStore={
 async put(path,bytes){const client=await serverSupabase();const {error}=await client.storage.from(bucket).upload(path,bytes,{contentType:'image/webp',upsert:false,cacheControl:'0'});if(error)throw new Error('Storage upload failed.');},
 async read(path){const client=await serverSupabase();const {data,error}=await client.storage.from(bucket).download(path);if(error||!data)throw new Error('Storage read failed.');return Buffer.from(await data.arrayBuffer());},
 async remove(path){const client=await serverSupabase();const {error}=await client.storage.from(bucket).remove([path]);if(error)throw new Error('Storage deletion pending.');},
};
