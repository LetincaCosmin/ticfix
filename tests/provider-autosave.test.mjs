import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';
const code=ts.transpileModule(await readFile('src/components/use-provider-autosave.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
// Minimal hook/clock harness: requests execute the actual hook, never a real API.
function harness(save){
 const slots=[],timers=new Map(),exports={};let cursor=0,effects=[],dirty=false,now=0,id=0,props,result;
 const react={
  useRef(initial){const i=cursor++;return slots[i]??(slots[i]={current:initial});},
  useState(initial){const i=cursor++,cell=slots[i]??(slots[i]={value:typeof initial==='function'?initial():initial});return [cell.value,value=>{cell.value=typeof value==='function'?value(cell.value):value;dirty=true;}];},
  useEffect(fn,deps){const i=cursor++,old=slots[i];if(!old||deps.some((d,j)=>!Object.is(d,old.deps[j]))){const cell={deps,cleanup:old?.cleanup};slots[i]=cell;effects.push(()=>{cell.cleanup?.();cell.cleanup=fn();});}}
 };
 vm.runInNewContext(code,{exports,require:()=>react,setTimeout:(fn,delay)=>{timers.set(++id,{fn,at:now+delay});return id;},clearTimeout:key=>timers.delete(key)});
 function render(value=props?.value,valid=props?.valid??true){props={value,valid};cursor=0;effects=[];dirty=false;result=exports.useProviderAutosave(value,valid,true,save);for(const effect of effects)effect();return result;}
 async function settle(){for(let i=0;i<15;i++){await Promise.resolve();if(dirty)render();}}
 async function tick(ms){const end=now+ms;await settle();for(;;){const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();await settle();}now=end;await settle();}
 return {render,tick,settle,get current(){return result;}};
}
test('debounce saves only the latest valid profile snapshot',async()=>{const calls=[],h=harness(async value=>calls.push(value.name));h.render({name:'A'});h.render({name:'B'});await h.tick(300);h.render({name:'C'});await h.tick(799);assert.equal(calls.length,0);await h.tick(1);assert.deepEqual(calls,['C']);assert.equal(h.current.status,'Modificări salvate');});
test('reverting edits before debounce cancels the write and clears the saving indicator',async()=>{const calls=[],h=harness(async value=>calls.push(value));h.render({name:'A'});h.render({name:'B'});await h.tick(1);assert.equal(h.current.status,'Se salvează...');h.render({name:'A'});await h.tick(1000);assert.equal(calls.length,0);assert.equal(h.current.status,'');});
test('reverting during an in-flight save eventually restores the last chosen value',async()=>{const calls=[];let release;const h=harness(async value=>{calls.push(value.name);if(value.name==='B')await new Promise(resolve=>release=resolve);});h.render({name:'A'});h.render({name:'B'});await h.tick(800);assert.deepEqual(calls,['B']);h.render({name:'A'});release();await h.settle();await h.tick(800);assert.deepEqual(calls,['B','A']);assert.equal(h.current.status,'Modificări salvate');});
test('invalid input never saves and a failed request can be retried',async()=>{let calls=0;const h=harness(async()=>{calls++;if(calls===1)throw Error('offline');});h.render({name:'A'});h.render({name:''},false);await h.tick(1000);assert.equal(calls,0);h.render({name:'B'},true);await h.tick(800);assert.equal(h.current.status,'Modificările nu au putut fi salvate');h.current.retry();await h.settle();await h.tick(800);assert.equal(calls,2);assert.equal(h.current.status,'Modificări salvate');});
