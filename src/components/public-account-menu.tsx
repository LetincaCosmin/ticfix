'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {ChevronDown,UserRound} from 'lucide-react';
import {BusinessAvatar} from './business-avatar';
import {LogoutButton} from './logout-button';
import {accountLinks} from '@/lib/public-account-navigation';
export function PublicAccountMenu({account}:{account:{name:string;role:string;image?:string|null}|null}){
 const [open,setOpen]=useState(false),root=useRef<HTMLDivElement>(null),toggle=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(!open)return;root.current?.querySelector('a')?.focus();const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[open]);
 return <div ref={root} className="public-account-menu" onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);toggle.current?.focus();}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}}><button ref={toggle} type="button" className="account" aria-label={account?`Meniul contului ${account.name}`:'Contul meu'} aria-expanded={open} aria-controls="public-account-options" onClick={()=>setOpen(!open)}><span className="account-avatar">{account&&(account.image||account.role==='PROVIDER')?<BusinessAvatar name={account.name} logo={account.image??undefined} size={27}/>:<UserRound size={19}/>}</span><span>{account?.name??'Contul meu'}</span><ChevronDown size={14}/></button>{open&&<div id="public-account-options" className="public-account-options"><strong>{account?.name??'Bine ai venit la TicFix'}</strong>{(account?accountLinks(account.role):[{href:'/login',label:'Autentificare'},{href:'/register',label:'Creare cont'}]).map(l=><Link key={l.href} href={l.href} onClick={()=>setOpen(false)}>{l.label}</Link>)}{account&&<LogoutButton/>}</div>}</div>;
}
