'use client';
import {useEffect,useRef,useState} from 'react';
import {activeHomeSection,anchorScrollTarget,sectionFromHash,type HomeSection} from '@/lib/homepage-navigation';
export function useHomepageNavigation(pathname:string){
 const [section,setSection]=useState<HomeSection>('home');
 const pending=useRef<HomeSection|null>(null);
 useEffect(()=>{
  if(pathname!=='/')return;
  let frame=0;
  const measure=()=>{
   frame=0;
   const headerHeight=document.querySelector('header.header')?.getBoundingClientRect().height??0;
   document.documentElement.style.setProperty('--site-header-height',`${headerHeight}px`);
   const top=(id:string)=>{const el=document.getElementById(id);return el?el.getBoundingClientRect().top+window.scrollY:undefined;};
   const servicesTop=top('explore'),businessTop=top('about'),documentHeight=document.documentElement.scrollHeight;
   if(pending.current){const target=pending.current==='home'?0:pending.current==='services'?servicesTop:businessTop;
    if(target===undefined)pending.current=null;
    else{setSection(pending.current==='business'?'services':pending.current);const expected=pending.current==='home'?0:anchorScrollTarget(target,headerHeight,documentHeight,window.innerHeight);if(Math.abs(window.scrollY-expected)<4)pending.current=null;return;}
   }
   const measured=activeHomeSection({scrollY:window.scrollY,headerHeight,viewportHeight:window.innerHeight,documentHeight,servicesTop});setSection(measured);
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
  const hash=()=>{pending.current=sectionFromHash(window.location.hash);schedule();};
  const manual=()=>{pending.current=null;schedule();};
  const key=(e:KeyboardEvent)=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))manual();};
  const ended=()=>{pending.current=null;schedule();};
  hash();
  window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);window.addEventListener('hashchange',hash);window.addEventListener('scrollend',ended);window.addEventListener('wheel',manual,{passive:true});window.addEventListener('touchstart',manual,{passive:true});window.addEventListener('keydown',key);
  const observer=new ResizeObserver(schedule);const page=document.querySelector('.discovery-page');if(page)observer.observe(page);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);window.removeEventListener('hashchange',hash);window.removeEventListener('scrollend',ended);window.removeEventListener('wheel',manual);window.removeEventListener('touchstart',manual);window.removeEventListener('keydown',key);};
 },[pathname]);
 return {section,intend:(target:HomeSection)=>{pending.current=target;setSection(target);}};
}
