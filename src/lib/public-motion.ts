import type {gsap as Gsap} from 'gsap';
import {spatialPointer} from './motion';

const categorySelector='.public-discovery .tf-category';
// Intentionally exclude dashboards, administrative actions, authentication and receipt.
const liquidSelector='.public-discovery .primary,.public-discovery .bento-booking,.public-business-profile .bento-booking,.appointment-page .appointment-flow .primary';
const properties=['--motion-rx','--motion-ry','--motion-ox','--motion-oy','--motion-lift','--motion-object-lift','--motion-light-x','--motion-light-y','--motion-gloss','--motion-press','--motion-pulse','--motion-sweep','--motion-mx','--motion-my'];

export function attachPublicMotion(root:HTMLElement,gsap:typeof Gsap){
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)'),fine=window.matchMedia('(hover: hover) and (pointer: fine)');
 type State={element:HTMLElement;category:boolean;rect:DOMRect;quick:Record<string,ReturnType<typeof gsap.quickTo>>;reset?:ReturnType<typeof gsap.to>};
 const states=new Map<HTMLElement,State>();
 function dispose(state:State){gsap.killTweensOf(state.element);Object.values(state.quick).forEach(q=>q.tween.kill());properties.forEach(p=>state.element.style.removeProperty(p));delete state.element.dataset.motion;delete state.element.dataset.motionHover;states.delete(state.element);}
 function clear(){[...states.values()].forEach(dispose);}
 function target(event:Event){const element=event.target instanceof Element?event.target.closest<HTMLElement>(`${categorySelector},${liquidSelector}`):null;return element&&root.contains(element)&&!element.matches(':disabled,[aria-disabled=true],[aria-busy=true]')?element:null;}
 function create(element:HTMLElement){let state=states.get(element);if(state){state.reset?.kill();return state;}
  const category=element.matches(categorySelector);state={element,category,rect:element.getBoundingClientRect(),quick:{}};states.set(element,state);element.dataset.motion=category?'spatial':'liquid';
  gsap.set(element,{'--motion-press':1,'--motion-light-x':50,'--motion-light-y':40,'--motion-sweep':-150});
  for(const key of category?['--motion-rx','--motion-ry','--motion-ox','--motion-oy','--motion-light-x','--motion-light-y']:['--motion-light-x','--motion-light-y','--motion-mx','--motion-my'])state.quick[key]=gsap.quickTo(element,key,{duration:.28,ease:'power3.out'});
  return state;
 }
 function enter(event:PointerEvent){if(reduced.matches||!fine.matches||event.pointerType!=='mouse')return;const element=target(event);if(!element||element.contains(event.relatedTarget as Node))return;const state=create(element);state.rect=element.getBoundingClientRect();element.dataset.motionHover='true';
  gsap.to(element,{'--motion-lift':state.category?-4:0,'--motion-object-lift':state.category?-6:0,'--motion-gloss':1,duration:.3,ease:'power3.out',overwrite:'auto'});
  if(!state.category)gsap.fromTo(element,{'--motion-sweep':-150},{'--motion-sweep':150,duration:.75,ease:'power2.inOut',overwrite:'auto'});
 }
 function move(event:PointerEvent){if(reduced.matches||!fine.matches||event.pointerType!=='mouse')return;const element=target(event),state=element&&states.get(element);if(!state||!element.dataset.motionHover)return;const p=spatialPointer(state.rect,event.clientX,event.clientY);
  const values:Record<string,number>={'--motion-rx':p.rotateX,'--motion-ry':p.rotateY,'--motion-ox':p.objectX,'--motion-oy':p.objectY,'--motion-light-x':p.lightX,'--motion-light-y':p.lightY,'--motion-mx':p.magnetX,'--motion-my':p.magnetY};
  Object.entries(state.quick).forEach(([key,quick])=>quick(values[key]));
 }
 function leave(event:PointerEvent){const element=target(event)??(event.target instanceof Element?event.target.closest<HTMLElement>('[data-motion]'):null),state=element&&states.get(element);if(!state||element.contains(event.relatedTarget as Node))return;reset(state);}
 function reset(state:State){delete state.element.dataset.motionHover;Object.values(state.quick).forEach(q=>q.tween.pause());state.reset=gsap.to(state.element,{'--motion-rx':0,'--motion-ry':0,'--motion-ox':0,'--motion-oy':0,'--motion-lift':0,'--motion-object-lift':0,'--motion-gloss':0,'--motion-press':1,'--motion-mx':0,'--motion-my':0,duration:.55,ease:'back.out(1.15)',overwrite:true,onComplete:()=>dispose(state)});}
 function press(event:PointerEvent|KeyboardEvent){if(reduced.matches||('button'in event&&event.button!==0)||('key'in event&&(!['Enter',' '].includes(event.key)||event.repeat)))return;const element=target(event);if(!element)return;const state=create(element);
  gsap.fromTo(element,{'--motion-press':.97,'--motion-pulse':1},{'--motion-press':1,'--motion-pulse':0,duration:.42,ease:'back.out(1.4)',overwrite:'auto',onComplete:()=>{if(!element.dataset.motionHover)reset(state);}});
 }
 const release=()=>{for(const state of states.values())if(!state.element.isConnected)dispose(state);};
 const invalidate=()=>clear();
 root.addEventListener('pointerover',enter);root.addEventListener('pointermove',move,{passive:true});root.addEventListener('pointerout',leave);root.addEventListener('pointerdown',press);root.addEventListener('keydown',press);
 // Layout changes invalidate cached entry rectangles; never read layout per pointermove.
 window.addEventListener('scroll',invalidate,{passive:true});window.addEventListener('resize',invalidate);window.addEventListener('blur',invalidate);
 reduced.addEventListener('change',invalidate);fine.addEventListener('change',invalidate);
 const observer=new MutationObserver(release);observer.observe(root,{childList:true,subtree:true});
 return()=>{observer.disconnect();root.removeEventListener('pointerover',enter);root.removeEventListener('pointermove',move);root.removeEventListener('pointerout',leave);root.removeEventListener('pointerdown',press);root.removeEventListener('keydown',press);window.removeEventListener('scroll',invalidate);window.removeEventListener('resize',invalidate);window.removeEventListener('blur',invalidate);reduced.removeEventListener('change',invalidate);fine.removeEventListener('change',invalidate);clear();};
}
