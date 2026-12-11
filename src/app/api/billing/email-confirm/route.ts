import {NextResponse} from 'next/server';
import {assertSameOrigin,requestOrigin} from '@/server/request-security';
import {confirmFinancialEmail} from '@/server/billing-runtime';
export async function POST(request:Request){try{assertSameOrigin(request);const token=String((await request.formData()).get('token'));await confirmFinancialEmail(token);return NextResponse.redirect(new URL('/billing/confirm-email?success=1',requestOrigin(request)),303);}catch{return new Response('Link invalid sau expirat. Solicită un link nou.',{status:400});}}
