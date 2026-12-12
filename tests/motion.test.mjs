import {test,beforeEach,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {spatialPointer,themeRevealCircle} from '../src/lib/motion.ts';
import {toggleThemeTransition,cancelThemeTransition} from '../src/lib/theme-transition.ts';
import {getTheme} from '../src/lib/theme.ts';

let reduced,transitions,saved,animations;
beforeEach(()=>{
 saved=new Map();transitions=[];animations=[];reduced=new EventTarget();reduced.matches=false;
 globalThis.window=new EventTarget();window.innerWidth=1366;window.innerHeight=768;window.matchMedia=()=>reduced;
 window.localStorage={setItem:(k,v)=>saved.set(k,v)};
 globalThis.document={visibilityState:'visible',documentElement:{dataset:{theme:'dark'},style:{},animate:(frames,options)=>{const a={frames,options,cancelled:false,cancel(){this.cancelled=true;}};animations.push(a);return a;}}};
});
afterEach(()=>cancelThemeTransition());
const button={getBoundingClientRect:()=>({left:1100,top:15,width:68,height:44})};
const tick=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve();};
function enableTransitions(){document.startViewTransition=update=>{let ready,finish,rejectReady;const transition={ready:new Promise((resolve,reject)=>{ready=resolve;rejectReady=reject;}),finished:new Promise(resolve=>{finish=resolve;}),skipTransition(){this.skipped=true;},update,readyNow:ready,finish,rejectReady};transitions.push(transition);return transition;};}

test('spatial tilt clamps to seven degrees, parallax stays bounded and optical magnet never exceeds 2.5px',()=>{
 const rect={left:20,top:30,width:200,height:100};
 assert.deepEqual(spatialPointer(rect,120,80),{rotateX:0,rotateY:0,objectX:0,objectY:0,lightX:50,lightY:50,magnetX:0,magnetY:0});
 for(const x of [-1000,20,120,220,10000])for(const y of [-1000,30,80,130,10000]){const p=spatialPointer(rect,x,y);assert.ok(Math.abs(p.rotateX)<=7&&Math.abs(p.rotateY)<=7);assert.ok(Math.abs(p.magnetX)<=2.5&&Math.abs(p.magnetY)<=2.5);assert.ok(p.lightX>=0&&p.lightX<=100);assert.ok(Math.abs(p.objectX)<=5&&Math.abs(p.objectY)<=4);}
 assert.ok(Number.isFinite(spatialPointer({left:0,top:0,width:0,height:0},1,1).rotateX));
});
test('theme reveal starts at control centre and covers every viewport corner on desktop and mobile',()=>{
 for(const [w,h] of [[375,812],[390,844],[1366,768],[1920,1080]]){
  const c=themeRevealCircle({left:w-100,top:10,width:68,height:44},w,h);assert.equal(c.x,w-66);assert.equal(c.y,32);
  for(const [x,y] of [[0,0],[w,0],[0,h],[w,h]])assert.ok(c.radius>=Math.hypot(x-c.x,y-c.y));
 }
});
test('unsupported browsers and reduced motion change theme immediately and retain storage preference',()=>{
 toggleThemeTransition(button);assert.equal(getTheme(),'light');assert.equal(saved.get('ticfix-theme'),'light');
 enableTransitions();reduced.matches=true;toggleThemeTransition(button);assert.equal(getTheme(),'dark');assert.equal(transitions.length,0);assert.equal(animations.length,0);
});
test('supported transition synchronizes DOM before circular animation and cleans its snapshot flag',async()=>{
 enableTransitions();toggleThemeTransition(button);assert.equal(getTheme(),'dark');const t=transitions[0];t.update();assert.equal(getTheme(),'light');t.readyNow();await tick();
 assert.equal(animations.length,1);assert.equal(animations[0].options.duration,580);assert.equal(animations[0].options.pseudoElement,'::view-transition-new(root)');assert.match(animations[0].frames.clipPath[0],/1134px 37px/);
 t.finish();await tick();assert.equal(document.documentElement.dataset.themeTransition,undefined);assert.equal(animations[0].cancelled,true);
});
test('rapid toggles skip stale snapshots and late callbacks cannot overwrite the newest request',async()=>{
 enableTransitions();toggleThemeTransition(button);const first=transitions[0];toggleThemeTransition(button);const second=transitions[1];assert.equal(first.skipped,true);
 second.update();first.update();assert.equal(getTheme(),'dark');first.readyNow();second.readyNow();await tick();assert.equal(animations.length,1);
 first.finish();await tick();assert.equal(document.documentElement.dataset.themeTransition,'circular');second.finish();await tick();assert.equal(document.documentElement.dataset.themeTransition,undefined);
});
test('failed View Transition and changing reduced-motion preference leave no stuck overlay',async()=>{
 enableTransitions();toggleThemeTransition(button);const failed=transitions[0];failed.rejectReady(new Error('unsupported capture'));await tick();assert.equal(getTheme(),'light');assert.equal(failed.skipped,true);failed.finish();await tick();
 toggleThemeTransition(button);const t=transitions[1];t.update();t.readyNow();await tick();reduced.matches=true;reduced.dispatchEvent(new Event('change'));assert.equal(t.skipped,true);assert.equal(getTheme(),'dark');assert.equal(document.documentElement.dataset.themeTransition,undefined);t.finish();await tick();
});
