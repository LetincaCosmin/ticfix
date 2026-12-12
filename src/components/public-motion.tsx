'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
import {attachPublicMotion} from '@/lib/public-motion';
import {cancelThemeTransition} from '@/lib/theme-transition';

export function PublicMotion(){
 const pathname=usePathname();
 useEffect(()=>{
  cancelThemeTransition();
  if(/^\/(business|admin|client|login|register|cont)(\/|$)/.test(pathname))return;
  let cancelled=false,dispose:(()=>void)|undefined;
  const root=document.querySelector<HTMLElement>('.site-shell');if(!root)return;
  // GSAP is loaded only for public motion; there is no animation loop at rest.
  void import('gsap').then(({gsap})=>{if(!cancelled)dispose=attachPublicMotion(root,gsap);}).catch(()=>{/* Native interactions remain usable if enhancement cannot load. */});
  return()=>{cancelled=true;dispose?.();cancelThemeTransition();};
 },[pathname]);
 return null;
}
