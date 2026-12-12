'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSyncExternalStore, useState, useEffect, useRef } from 'react';
import { Search, Sun, Moon, UserRound, House, Heart, CalendarDays, X, LayoutGrid, Store, Info, Menu } from 'lucide-react';
import type {CalendarLocation} from './schedule-editor';
import {NotificationBell} from './notification-center';
import {useHomepageNavigation} from './use-homepage-navigation';
import {homepageLinks} from '@/lib/homepage-navigation';
import {PublicAccountMenu} from './public-account-menu';
import {accountLinks} from '@/lib/public-account-navigation';
import { Logo } from './logo';
import { getTheme, subscribeTheme } from '@/lib/theme';
import {toggleThemeTransition} from '@/lib/theme-transition';
import {PublicMotion} from './public-motion';

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const headerRef=useRef<HTMLElement>(null);
  useEffect(()=>{const header=headerRef.current;if(!header)return;const measure=()=>document.documentElement.style.setProperty('--site-header-height',`${header.getBoundingClientRect().height}px`);measure();const observer=new ResizeObserver(measure);observer.observe(header);return()=>observer.disconnect();},[]);
  const [account,setAccount]=useState<{name:string;destination:string;role:string;image?:string|null;locations:Pick<CalendarLocation,'id'|'name'|'services'>[]}|null>(null);
  useEffect(()=>{let active=true,revision=0;const load=()=>{const current=++revision;fetch('/api/auth/session',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{if(active&&current===revision)setAccount(data?.user??null);}).catch(()=>{});};load();window.addEventListener('ticfix:business-updated',load);return()=>{active=false;window.removeEventListener('ticfix:business-updated',load);};},[pathname]);
  const dark = useSyncExternalStore(subscribeTheme, getTheme, () => 'dark') === 'dark';
  const [menu, setMenu] = useState(false);
  const toggleRef=useRef<HTMLButtonElement>(null),menuRef=useRef<HTMLElement>(null);
  const {intend}=useHomepageNavigation(pathname);
  const active=pathname==='/'?'home':pathname==='/despre'?'about':pathname==='/cautare'||pathname.startsWith('/categorii')?'services':null;
  const links=[{id:'home',label:'Acasă',href:homepageLinks.home,Icon:House},{id:'services',label:'Explorează',href:homepageLinks.services,Icon:LayoutGrid},{id:'about',label:'Despre TicFix',href:homepageLinks.about,Icon:Info}] as const;
  function navigate(id:typeof links[number]['id']){if(id==='home')intend(id);setMenu(false);}
  useEffect(()=>{
    if(!menu)return;
    menuRef.current?.querySelector('a')?.focus();
    const keyboard=(e:KeyboardEvent)=>{if(e.key==='Escape'){setMenu(false);toggleRef.current?.focus();}};
    const outside=(e:PointerEvent)=>{if(!menuRef.current?.contains(e.target as Node)&&!toggleRef.current?.contains(e.target as Node))setMenu(false);};
    const desktop=window.matchMedia('(min-width: 801px)');const resize=()=>{if(desktop.matches)setMenu(false);};
    document.addEventListener('keydown',keyboard);document.addEventListener('pointerdown',outside);desktop.addEventListener('change',resize);
    return()=>{document.removeEventListener('keydown',keyboard);document.removeEventListener('pointerdown',outside);desktop.removeEventListener('change',resize);};
  },[menu]);
  const dashboard=/^\/(business|admin|client)(\/|$)/.test(pathname);
  return <div id="top" className={pathname === '/' ? 'site-shell home-shell' : 'site-shell'}>
    <header ref={headerRef} className="header premium-header"><div className="header-inner">
      <Logo />
      <nav className="desktop-links" aria-label="Navigație principală">
        {links.map(({id,label,href,Icon})=><Link key={id} href={href} className={active===id?'nav-active':''} aria-current={active===id?'location':undefined} onClick={e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&e.button===0)navigate(id);}}><Icon size={17}/>{label}</Link>)}
      </nav>
      <div className="header-actions">
        <button type="button" className="icon-button theme-toggle theme-capsule" data-dark={dark} onClick={event=>toggleThemeTransition(event.currentTarget)} aria-pressed={dark} title={dark ? 'Treci la Light Mode' : 'Treci la Dark Mode'} aria-label={dark ? 'Activează tema luminoasă' : 'Activează tema întunecată'}><span className="theme-capsule-thumb" aria-hidden="true"/><span className="theme-day" aria-hidden="true"><Sun size={21}/></span><span className="theme-night" aria-hidden="true"><Moon size={23} fill="currentColor"/></span></button>
        {(!account||account.role==='CLIENT')&&<Link className="icon-button header-favorites" href={account?'/client/favorite':'/login?returnTo=%2Fclient%2Ffavorite'} aria-label="Favorite" title="Favorite"><Heart size={23}/></Link>}<NotificationBell/>
        <PublicAccountMenu key={pathname} account={account}/>
        <button ref={toggleRef} type="button" aria-controls="main-mobile-menu" className="icon-button mobile-menu-toggle" aria-label={menu ? 'Închide meniul' : 'Deschide meniul'} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={23} /> : <Menu size={23} />}</button>
      </div>
    </div>{menu && <nav ref={menuRef} id="main-mobile-menu" className="mobile-menu" aria-label="Meniu mobil">{links.map(({id,label,href,Icon})=><Link key={id} href={href} aria-current={active===id?'location':undefined} className={active===id?'nav-active':''} onClick={()=>navigate(id)}><Icon size={18}/>{label}</Link>)}<Link href="/pentru-afaceri" onClick={()=>setMenu(false)}><Store size={18}/>Pentru afaceri</Link>{(account?accountLinks(account.role):[{href:'/login',label:'Autentificare'},{href:'/register',label:'Creare cont'}]).map(l=><Link key={l.href} href={l.href} onClick={()=>setMenu(false)}><UserRound size={18}/>{l.label}</Link>)}</nav>}</header>
    <PublicMotion/>{children}
    {!dashboard&&<footer><Logo /><p>Tic. Exact la Fix.</p><small>© {new Date().getFullYear()} TicFix</small><nav className="footer-links" aria-label="Informații"><Link href="/pentru-afaceri">Pentru afaceri</Link><Link href="/contact">Contact</Link><Link href="/legal/termeni">Termeni</Link><Link href="/legal/confidentialitate">Confidențialitate</Link><Link href="/legal/cookies">Cookies</Link></nav></footer>}
    {!dashboard&&<nav className="mobile-nav" aria-label="Navigație mobilă"><Link className={active==='home' ? 'nav-active' : ''} href={homepageLinks.home} onClick={()=>navigate('home')}><House size={22} />Acasă</Link><Link className={active==='services'?'nav-active':''} href="/cautare" onClick={()=>setMenu(false)}><Search size={22} />Explorează</Link>{account?.role==='PROVIDER'?<><Link href="/business/calendar-programari"><CalendarDays size={22}/>Programări</Link><Link href="/business/afaceri"><Store size={22}/>Afaceri</Link><Link href="/business"><UserRound size={22}/>Cont</Link></>:account?.role==='ADMIN'?<><Link href="/admin"><LayoutGrid size={22}/>Administrare</Link><Link href="/cont"><UserRound size={22}/>Cont</Link></>:account?<><Link href="/client/programari"><CalendarDays size={22}/>Programări</Link><Link href="/client/favorite"><Heart size={22}/>Favorite</Link><Link href="/client"><UserRound size={22}/>Cont</Link></>:<><Link href="/login"><UserRound size={22}/>Autentificare</Link><Link href="/register"><UserRound size={22}/>Creare cont</Link></>}</nav>}
  </div>;
}

