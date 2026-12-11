
'use client';
import {useSyncExternalStore} from 'react';
import {ProviderNav} from './provider-nav';
import type {ProviderIdentity} from '@/lib/provider-navigation';
import {DashboardNav} from './dashboard-nav';
import type {DashboardRole} from '@/lib/dashboards';
let sidebarMemory=false;
const sidebarSubscribe=(listener:()=>void)=>{window.addEventListener('ticfix:sidebar',listener);window.addEventListener('storage',listener);return()=>{window.removeEventListener('ticfix:sidebar',listener);window.removeEventListener('storage',listener);};};
const sidebarSnapshot=()=>{try{return localStorage.getItem('ticfix-sidebar')==='collapsed';}catch{return sidebarMemory;}};
export function DashboardFrame({role,name,children,identity=null}:{role:DashboardRole;name:string;children:React.ReactNode;identity?:ProviderIdentity|null}){
 const collapsed=useSyncExternalStore(sidebarSubscribe,()=>role==='PROVIDER'?(()=>{try{return localStorage.getItem('ticfix-provider-sidebar')==='collapsed';}catch{return sidebarMemory;}})():sidebarSnapshot(),()=>false);
 function toggle(){sidebarMemory=!collapsed;try{localStorage.setItem(role==='PROVIDER'?'ticfix-provider-sidebar':'ticfix-sidebar',sidebarMemory?'collapsed':'expanded');}catch{}window.dispatchEvent(new Event('ticfix:sidebar'));}
 return <div className={`dashboard-shell role-${role.toLowerCase()} ${role==='PROVIDER'?'provider-dashboard':''} ${collapsed?'sidebar-collapsed':''}`}><main className="workspace">{role==='PROVIDER'?<ProviderNav identity={identity} collapsed={collapsed} onToggle={toggle}/>:<DashboardNav role={role} name={name} collapsed={collapsed} onToggle={toggle}/>}<div className="workspace-content">{children}</div></main></div>;
}
