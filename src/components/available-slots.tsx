'use client';
import {romanianTime} from '@/lib/calendar';
export type AvailableSlot={startsAt:string;endsAt?:string;label:string};
export function AvailableSlots({slots,value,onChange,disabled=false}:{slots:AvailableSlot[];value:string;onChange:(value:string)=>void;disabled?:boolean}){
 const counts=new Map<string,number>();for(const slot of slots){const label=romanianTime(slot.startsAt);counts.set(label,(counts.get(label)??0)+1);}
 return <div className="appointment-slots" aria-label="Ore disponibile">{[{name:'Dimineață',from:0,to:12},{name:'După-amiază',from:12,to:18},{name:'Seară',from:18,to:24}].map(group=>{
  const items=slots.filter(s=>{const hour=Number(romanianTime(s.startsAt).split(':')[0]);return hour>=group.from&&hour<group.to;});
  return items.length>0&&<div className="appointment-slot-group" key={group.name}><h4>{group.name}</h4><div className="slot-grid">{items.map(s=><button type="button" disabled={disabled} key={s.startsAt} className={s.startsAt===value?'primary':'outline'} aria-pressed={s.startsAt===value} onClick={()=>onChange(s.startsAt)}>{(counts.get(romanianTime(s.startsAt))??0)>1?s.label:romanianTime(s.startsAt)}</button>)}</div></div>;
 })}</div>;
}
