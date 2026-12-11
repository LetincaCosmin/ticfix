import {requestOrigin} from '@/server/request-security';
import {NextResponse} from 'next/server';
import {serverSupabase} from '@/server/supabase';
import {safeReturnTo} from '@/lib/auth-redirect';
export async function GET(request:Request){
 const url=new URL(request.url),code=url.searchParams.get('code');
 if(code){const supabase=await serverSupabase();const {error}=await supabase.auth.exchangeCodeForSession(code);if(!error)return NextResponse.redirect(new URL(url.searchParams.get('next')==='/reset-password'?'/reset-password':safeReturnTo(url.searchParams.get('next')),requestOrigin(request)));}
 return NextResponse.redirect(new URL('/login?error=link-invalid',requestOrigin(request)));
}
