'use client';
import {Button,Feedback} from './ui';
import {useRef,useState,useImperativeHandle,type Ref} from 'react';
import Link from 'next/link';
import {Plus,X} from 'lucide-react';
import {ManualBooking,type ManualSelection} from './manual-booking';
import type {CalendarLocation} from './schedule-editor';
export type ManualBookingHandle={open:(selection?:ManualSelection)=>void};
export function ManualBookingDrawer({locations,selection={},ref,onSaved}:{locations:Pick<CalendarLocation,'id'|'name'|'services'>[];selection?:ManualSelection;ref?:Ref<ManualBookingHandle>;onSaved?:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),[form,setForm]=useState({key:0,selection}),[notice,setNotice]=useState('');
 function open(value:ManualSelection=selection){setNotice('');setForm(old=>({key:old.key+1,selection:value}));dialog.current?.showModal();}
 useImperativeHandle(ref,()=>({open}));
 return <><Button type="button" className="new-booking-button" onClick={()=>open()}><Plus size={18}/><span>Programare nouă</span></Button>{notice&&<Feedback floating tone="success" onDismiss={()=>setNotice('')}>{notice}</Feedback>}<dialog className="manual-drawer appointment-drawer" ref={dialog} aria-labelledby="manual-booking-title" onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}><div className="manual-drawer-content"><div className="manual-drawer-heading"><div><span className="eyebrow">PROGRAMARE MANUALĂ</span><h2 id="manual-booking-title">Programare nouă</h2></div><button type="button" className="icon-button" aria-label="Închide formularul" onClick={()=>dialog.current?.close()}><X/></button></div>{locations.some(l=>l.services.some(s=>s.active))?<ManualBooking key={form.key} locations={locations} selection={form.selection} onSaved={()=>{dialog.current?.close();setNotice('Programarea a fost salvată. Calendarul și agenda au fost actualizate.');onSaved?.();}}/>:<p>Adaugă o locație și un serviciu activ în „Afacerea mea”. <Link className="text-button" href="/business/afaceri" onClick={()=>dialog.current?.close()}>Configurează afacerea</Link></p>}</div></dialog></>;
}
