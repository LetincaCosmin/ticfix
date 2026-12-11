import {NextResponse} from 'next/server';
import {serverSupabase} from '@/server/supabase';
import {assertSameOrigin,requestOrigin} from '@/server/request-security';
export async function POST(request:Request){
 if(process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED!=='true')return new Response('Not found',{status:404});
 try{assertSameOrigin(request);const supabase=await serverSupabase();const {data,error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:`${requestOrigin(request)}/auth/callback`}});if(!error&&data.url)return NextResponse.redirect(data.url,303);}catch{}
 return NextResponse.redirect(new URL('/login?error=oauth',request.url),303);
}
