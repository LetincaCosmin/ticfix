'use client';
import {Button,Feedback} from './ui';
import {useState} from 'react';
import Link from 'next/link';
import {Eye,EyeOff} from 'lucide-react';
import {authValidation} from '@/lib/auth-validation';
type Mode='login'|'register'|'forgot-password';
export function AuthForm({mode,initialUsage='client',initialMessage=''}:{mode:Mode;initialUsage?:'client'|'provider';initialMessage?:string}){
 const [visible,setVisible]=useState(false),[message,setMessage]=useState(initialMessage);
 const register=mode==='register',forgot=mode==='forgot-password';
 const [busy,setBusy]=useState(false);
 async function submit(form:FormData){
  const error=authValidation(mode,form);if(error){setMessage(error);return;}
  setBusy(true);setMessage('');
  try{const response=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...Object.fromEntries(form),mode,returnTo:new URLSearchParams(window.location.search).get('returnTo')??''})});const data=await response.json();setMessage(data.error??data.message??'');if(data.redirect)window.location.assign(data.redirect);}
  catch{setMessage('Conexiune indisponibilă. Încearcă din nou.');}finally{setBusy(false);}
 }

 return <section className="auth-card"><span className="eyebrow">CONTUL TĂU TICFIX</span><h1>{register?'Creează un cont':forgot?'Recuperează parola':'Bine ai revenit'}</h1><p className="muted">Confirmă adresa de email pentru a-ți proteja contul.</p><form action={submit} className="workspace-form">{register&&<><label>Nume<input name="lastName" autoComplete="family-name" minLength={2} maxLength={100} required/></label><label>Prenume<input name="firstName" autoComplete="given-name" minLength={2} maxLength={100} required/></label></>}<label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required/></label>{register&&<label>Telefon<input name="phone" type="tel" autoComplete="tel" maxLength={20} required/></label>}{!forgot&&<label>Parolă<span className="password-field"><input name="password" type={visible?'text':'password'} autoComplete={register?'new-password':'current-password'} minLength={8} required/><button type="button" className="icon-button" aria-label={visible?'Ascunde parola':'Afișează parola'} onClick={()=>setVisible(v=>!v)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button></span></label>}{register&&<><label>Confirmă parola<input name="confirmPassword" type={visible?'text':'password'} autoComplete="new-password" minLength={8} required/></label><label>Cum vei folosi TicFix?<select name="usage" defaultValue={initialUsage}><option value="client">Client</option><option value="provider">Furnizor</option></select></label><p className="muted">Un cont poate avea ambele roluri. Vei putea deveni furnizor ulterior, folosind același cont.</p><label className="terms-check"><input name="terms" type="checkbox" required/><span>Accept <Link href="/legal/termeni">termenii</Link> și <Link href="/legal/confidentialitate">politica de confidențialitate</Link>.</span></label></>}<Button type="submit" loading={busy}>{busy?'Se procesează…':forgot?'Trimite linkul de recuperare':register?'Creează cont':'Autentifică-te'}</Button><Feedback>{message}</Feedback></form>{!forgot&&process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED==='true'&&<form action="/auth/google" method="post"><button className="outline">Continuă cu Google</button></form>}<nav className="auth-links">{!register&&<Link href="/register">Creează cont</Link>}{mode!=='login'&&<Link href="/login">Autentificare</Link>}{mode==='login'&&<Link href="/forgot-password">Ai uitat parola?</Link>}</nav></section>;
}
