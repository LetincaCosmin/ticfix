import {test} from 'node:test';
import assert from 'node:assert/strict';
import {attachPublicMotion} from '../src/lib/public-motion.ts';

function fixture(){
 class Element extends EventTarget{
  constructor(category=false){super();this.category=category;this.dataset={};this.isConnected=true;this.disabled=false;this.reads=0;this.properties=new Map();this.style={removeProperty:p=>this.properties.delete(p)};}
  matches(selector){return selector.startsWith(':disabled')?this.disabled:selector.includes('tf-category')?this.category:false;}
  closest(selector){return selector==='[data-motion]'?(this.dataset.motion?this:null):this;}
  contains(other){return other===this||this.children?.includes(other);}
  getBoundingClientRect(){this.reads++;return {left:20,top:20,width:200,height:140};}
 }
 globalThis.Element=Element;globalThis.window=new EventTarget();const reduced=new EventTarget(),fine=new EventTarget();reduced.matches=false;fine.matches=true;window.matchMedia=query=>query.includes('reduced')?reduced:fine;
 let observer;globalThis.MutationObserver=class{constructor(callback){this.callback=callback;observer={callback,disconnect:()=>{},get connected(){return this.connectedFlag;}};}observe(){observer.connectedFlag=true;}disconnect(){observer.connectedFlag=false;}};
 const root=new Element(),card=new Element(true),button=new Element();root.children=[card,button];let calls=0,kills=0;const tweens=[];
 const gsap={set:(element,vars)=>{calls++;Object.entries(vars).forEach(([k,v])=>element.properties.set(k,v));},quickTo:(element,key)=>{const q=value=>{calls++;element.properties.set(key,value);};q.tween={kill(){kills++;},pause(){}};return q;},to:(element,vars)=>{calls++;const tween={kill(){kills++;},element,vars};tweens.push(tween);return tween;},fromTo:(element,from,to)=>{calls++;const tween={kill(){kills++;},element,vars:to};tweens.push(tween);return tween;},killTweensOf:()=>{kills++;}};
 const fire=(type,target,extra={})=>{const e=new Event(type);Object.defineProperty(e,'target',{value:target});Object.assign(e,{pointerType:'mouse',button:0,clientX:60,clientY:70,relatedTarget:null,...extra});root.dispatchEvent(e);};
 const cleanup=attachPublicMotion(root,gsap);
 return {root,card,button,fire,reduced,fine,cleanup,tweens,get observer(){return observer;},get calls(){return calls;},get kills(){return kills;}};
}
test('pointer motion uses cached geometry, keeps hit-area transforms untouched, and fully detaches on cleanup',()=>{
 const f=fixture();f.fire('pointerover',f.card);assert.equal(f.card.dataset.motion,'spatial');const reads=f.card.reads;
 for(let i=0;i<80;i++)f.fire('pointermove',f.card,{clientX:i*3});assert.equal(f.card.reads,reads);assert.ok(f.card.properties.has('--motion-rx'));
 f.fire('pointerover',f.button);f.fire('pointermove',f.button);assert.ok(f.button.properties.has('--motion-mx'));assert.equal(f.button.properties.has('transform'),false);
 f.cleanup();assert.equal(f.observer.connected,false);assert.equal(f.card.properties.size,0);assert.equal(f.card.dataset.motion,undefined);const calls=f.calls;f.fire('pointerover',f.card);f.fire('pointermove',f.card);assert.equal(f.calls,calls);assert.ok(f.kills>0);
});
test('touch uses only a short press; disabled controls and reduced motion create no animations',()=>{
 const f=fixture();f.fire('pointerover',f.card,{pointerType:'touch'});assert.equal(f.calls,0);f.fire('pointerdown',f.card,{pointerType:'touch'});assert.equal(f.card.dataset.motionHover,undefined);assert.ok(f.tweens.some(t=>t.vars.duration===.42));
 f.reduced.matches=true;f.reduced.dispatchEvent(new Event('change'));assert.equal(f.card.properties.size,0);let calls=f.calls;f.fire('pointerdown',f.card);f.fire('pointerover',f.card);assert.equal(f.calls,calls);
 f.reduced.matches=false;f.button.disabled=true;calls=f.calls;f.fire('pointerover',f.button);f.fire('pointerdown',f.button);assert.equal(f.calls,calls);f.cleanup();
});
test('scroll, route disposal and removed nodes cancel work instead of retaining detached cards',()=>{
 const f=fixture();f.fire('pointerover',f.card);window.dispatchEvent(new Event('scroll'));assert.equal(f.card.dataset.motion,undefined);
 f.fire('pointerover',f.card);f.card.isConnected=false;f.observer.callback();assert.equal(f.card.dataset.motion,undefined);f.cleanup();
});
