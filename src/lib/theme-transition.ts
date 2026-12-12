import {flushSync} from 'react-dom';
import {getTheme,setTheme,type Theme} from './theme';
import {themeRevealCircle} from './motion';

type Transition={ready:Promise<void>;finished:Promise<void>;skipTransition:()=>void};
type ThemeDocument=Document&{startViewTransition?:(update:()=>void)=>Transition};
let active:{transition:Transition;animation?:Animation;target:Theme;cleanup:()=>void}|undefined;
let revision=0;

export function cancelThemeTransition(){
 revision++;
 if(!active)return;
 // Commit the latest requested preference before cancelling the visual snapshot.
 const previous=active;active=undefined;
 previous.transition.skipTransition();previous.animation?.cancel();previous.cleanup();
 if(getTheme()!==previous.target)flushSync(()=>setTheme(previous.target));
}

export function toggleThemeTransition(button:HTMLElement){
 const target:Theme=(active?.target??getTheme())==='dark'?'light':'dark';
 cancelThemeTransition();
 const current=++revision,root=document.documentElement,doc=document as ThemeDocument;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const apply=()=>{if(current===revision)flushSync(()=>setTheme(target));};
 if(!doc.startViewTransition||reduced.matches||document.visibilityState==='hidden'){apply();return;}
 const circle=themeRevealCircle(button.getBoundingClientRect(),window.innerWidth,window.innerHeight);
 root.dataset.themeTransition='circular';
 let transition:Transition;
 try{transition=doc.startViewTransition(apply);}catch{delete root.dataset.themeTransition;apply();return;}
 const stop=()=>{if(current===revision)cancelThemeTransition();};
 const cleanup=()=>{reduced.removeEventListener('change',stop);window.removeEventListener('pagehide',stop);if(current===revision||!active)delete root.dataset.themeTransition;};
 const state={transition,target,cleanup,animation:undefined as Animation|undefined};active=state;
 reduced.addEventListener('change',stop);window.addEventListener('pagehide',stop);
 void transition.ready.then(()=>{
  if(current!==revision)return;
  state.animation=root.animate({clipPath:[`circle(0px at ${circle.x}px ${circle.y}px)`,`circle(${circle.radius}px at ${circle.x}px ${circle.y}px)`]},
   {duration:580,easing:'cubic-bezier(.22,.68,.2,1)',fill:'both',pseudoElement:'::view-transition-new(root)'});
 }).catch(()=>{if(current===revision){transition.skipTransition();apply();}});
 void transition.finished.catch(()=>{}).finally(()=>{if(active===state){active=undefined;state.animation?.cancel();cleanup();}});
}
