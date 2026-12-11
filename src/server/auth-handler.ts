import {z} from 'zod';
import {serverSupabase} from '@/server/supabase';
import {assertSameOrigin,requestOrigin} from './request-security';
import {authValidation} from '@/lib/auth-validation';
import {safeReturnTo} from '@/lib/auth-redirect';
import {synchronizeProfile} from '@/server/auth-profile';
import {userDestination} from '@/server/session';
import {db} from '@/server/db';
const modes=z.enum(['register','login','forgot-password','reset-password','logout']);
export async function handleAuth(request:Request){
 try{
  assertSameOrigin(request);
  if(Number(request.headers.get('content-length'))>20000)return Response.json({error:'Cerere prea mare.'},{status:413});
  const body=z.record(z.string(),z.string().max(2000)).parse(await request.json());const mode=modes.parse(body.mode);
  const supabase=await serverSupabase();
  if(mode==='logout'){const {error}=await supabase.auth.signOut();if(error)throw error;return Response.json({redirect:'/login'});}
  if(mode==='reset-password'){
   if(body.password.length<8||body.password!==body.confirmPassword)return Response.json({error:'Parolele trebuie să coincidă și să aibă minimum 8 caractere.'},{status:400});
   const {data}=await supabase.auth.getUser();if(!data.user)return Response.json({error:'Link expirat. Solicită un nou email de recuperare.'},{status:401});
   const {error}=await supabase.auth.updateUser({password:body.password});if(error)throw error;
   await supabase.auth.signOut();return Response.json({message:'Parola a fost actualizată. Autentifică-te cu parola nouă.',redirect:'/login?message=password-updated'});
  }
  const form=new FormData();for(const [k,v] of Object.entries(body))form.set(k,v);
  const validation=authValidation(mode,form);if(validation)return Response.json({error:validation},{status:400});
  const email=body.email.trim().toLowerCase(),origin=requestOrigin(request);
  const next=safeReturnTo(body.returnTo);
  if(mode==='forgot-password'){
   // Uniform response: no account enumeration, including provider errors.
   await supabase.auth.resetPasswordForEmail(email,{redirectTo:`${origin}/auth/callback?next=/reset-password`});
   return Response.json({message:'Dacă adresa poate primi un link de recuperare, vei primi un email. Verifică și dosarul spam.'});
  }
  if(mode==='register'){
   const {data,error}=await supabase.auth.signUp({email,password:body.password,options:{emailRedirectTo:`${origin}/auth/callback?next=${encodeURIComponent(next)}`}});
   if(error)return Response.json({error:'Înregistrarea nu a putut fi finalizată. Verifică datele sau încearcă mai târziu.'},{status:400});
   // Supabase returns an obfuscated user for existing accounts. Never overwrite an intent.
   if(data.user?.identities?.length){await db.authRegistrationIntent.upsert({where:{authId:data.user.id},create:{authId:data.user.id,usage:body.usage,firstName:body.firstName.trim(),lastName:body.lastName.trim(),phone:body.phone},update:{}});}
   return Response.json({message:'Verifică emailul pentru confirmarea contului. Dacă ai deja un cont, folosește autentificarea sau recuperarea parolei.'});
  }
  const {data,error}=await supabase.auth.signInWithPassword({email,password:body.password});
  if(error||!data.user.email_confirmed_at)return Response.json({error:'Autentificare nereușită. Verifică emailul, parola și confirmarea adresei.'},{status:400});
  const user=await synchronizeProfile(db,data.user);
  return Response.json({redirect:next==='/cont'?userDestination(user):next});
 }catch{return Response.json({error:'Operațiunea nu poate fi finalizată momentan. Încearcă din nou.'},{status:400});}
}
