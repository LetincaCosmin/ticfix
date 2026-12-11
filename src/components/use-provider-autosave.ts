'use client';
import {useEffect,useRef,useState} from 'react';
export function useProviderAutosave(value:unknown,valid:boolean,enabled:boolean,save:(snapshot:unknown)=>Promise<unknown>){
 const serialized=JSON.stringify(value),saved=useRef(serialized),latest=useRef(serialized),queue=useRef(Promise.resolve()),callback=useRef(save),[state,setState]=useState({value:serialized,text:''}),[retry,setRetry]=useState(0);
 useEffect(()=>{callback.current=save;latest.current=serialized;},[save,serialized]);
 useEffect(()=>{if(!enabled||saved.current===serialized)return;const statusTimer=setTimeout(()=>setState({value:serialized,text:valid?'Se salvează...':'Modificările nu au putut fi salvate. Verifică datele introduse.'}),0);const timer=valid?setTimeout(()=>{queue.current=queue.current.catch(()=>{}).then(async()=>{if(latest.current!==serialized||saved.current===serialized)return;try{await callback.current(JSON.parse(serialized));saved.current=serialized;if(latest.current===serialized)setState({value:serialized,text:'Modificări salvate'});}catch{if(latest.current===serialized)setState({value:serialized,text:'Modificările nu au putut fi salvate'});}finally{if(latest.current!==serialized)setRetry(n=>n+1);}});},800):undefined;return()=>{clearTimeout(statusTimer);clearTimeout(timer);};},[serialized,valid,enabled,retry]);
 return {status:state.value===serialized?state.text:'',retry:()=>setRetry(n=>n+1)};
}
