import {requestOrigin} from '@/server/request-security';
import {NextResponse} from 'next/server';
import {serverSupabase} from '@/server/supabase';
import {safeReturnTo} from '@/lib/auth-redirect';
export async function GET(request:Request){
 const url=new URL(request.url),token_hash=url.searchParams.get('token_hash'),type=url.searchParams.get('type');
 if(token_hash&&(type==='signup'||type==='recovery'||type==='email_change')){
  const supabase=await serverSupabase();const {error}=await supabase.auth.verifyOtp({token_hash,type});
  if(!error)return NextResponse.redirect(new URL(type==='recovery'?'/reset-password':safeReturnTo(url.searchParams.get('next')),requestOrigin(request)));
 }
 return NextResponse.redirect(new URL('/login?error=link-invalid',requestOrigin(request)));
}
