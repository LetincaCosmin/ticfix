import {AuthForm} from '@/components/auth-form';
export default async function Register({searchParams}:{searchParams:Promise<{usage?:string}>}){const usage=(await searchParams).usage==='provider'?'provider':'client';return <main className="container auth-page"><AuthForm mode="register" initialUsage={usage}/></main>;}
