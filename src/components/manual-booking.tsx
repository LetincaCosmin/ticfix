'use client';
import {Button} from './ui';
import {locationDate,validCalendarDate} from '@/lib/calendar';
import {createRequestId} from '@/lib/request-id';
import {useEffect,useState,useRef} from 'react';
import {useRouter} from 'next/navigation';
import {calendarCommand,type CalendarLocation} from './schedule-editor';
import {MonthlyCalendar} from './monthly-calendar';
import {AvailableSlots,type AvailableSlot} from './available-slots';
export type ManualSelection={date?:string;locationId?:string;serviceId?:string;startsAt?:string};
export function ManualBooking({locations,selection={},onSaved}:{locations:Pick<CalendarLocation,'id'|'name'|'services'>[];selection?:ManualSelection;onSaved:()=>void}){
 const first=locations.find(l=>l.id===selection.locationId)??locations[0];
 const requestKey=useRef({signature:'',key:''}),saving=useRef(false),router=useRouter();
 const [locationId,setLocation]=useState(first?.id??''),[serviceId,setService]=useState(first?.services.find(s=>s.id===selection.serviceId&&s.active)?.id??first?.services.find(s=>s.active)?.id??'');
 const [date,setDate]=useState(validCalendarDate(selection.date)?selection.date:locationDate()),[startsAt,setStart]=useState(selection.startsAt??''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[revision,setRevision]=useState(0);
 const [availability,setAvailability]=useState<{key:string;slots:AvailableSlot[];error:string}|null>(null);
 const key=[locationId,serviceId,date,revision].join('|'),current=availability?.key===key?availability:null;
 const service=locations.find(l=>l.id===locationId)?.services.find(s=>s.id===serviceId);
 useEffect(()=>{
  if(!date||!serviceId||!locationId)return;
  const controller=new AbortController();
  fetch(`/api/availability?${new URLSearchParams({locationId,serviceId,date})}`,{signal:controller.signal,cache:'no-store'}).then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error??'Disponibilitatea nu poate fi verificată.');setAvailability({key,slots:data.slots??[],error:''});}).catch(e=>{if(e.name!=='AbortError')setAvailability({key,slots:[],error:e.message});});
  return()=>controller.abort();
 },[date,serviceId,locationId,key]);
 function reset(){setStart('');setMessage('');}
 async function save(form:FormData){
  if(saving.current||!current?.slots.some(s=>s.startsAt===startsAt))return;
  saving.current=true;setBusy(true);setMessage('');
  try{
   const payload={locationId,serviceId,startsAt,clientName:String(form.get('name')??''),clientPhone:String(form.get('phone')??''),internalNotes:String(form.get('notes')??'')};
   const signature=JSON.stringify(payload);if(requestKey.current.signature!==signature)requestKey.current={signature,key:createRequestId()};
   await calendarCommand('manual',{...payload,idempotencyKey:requestKey.current.key});
   window.dispatchEvent(new Event('ticfix:notifications'));window.dispatchEvent(new Event('ticfix:bookings-updated'));router.refresh();onSaved();
  }catch(e){setMessage(e instanceof Error?e.message:'Programarea nu a putut fi salvată.');setStart('');setRevision(n=>n+1);}
  finally{saving.current=false;setBusy(false);}
 }
 return <form className="workspace-form appointment-manual-form" onSubmit={e=>{e.preventDefault();void save(new FormData(e.currentTarget));}}>
  {locations.length>1&&<label>Locație<select disabled={busy} value={locationId} onChange={e=>{const l=locations.find(l=>l.id===e.target.value);setLocation(e.target.value);setService(l?.services.find(s=>s.active)?.id??'');reset();}}>{locations.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>}
  <label>Serviciu<select required disabled={busy} value={serviceId} onChange={e=>{setService(e.target.value);reset();}}><option value="">Alege serviciul</option>{locations.find(l=>l.id===locationId)?.services.filter(s=>s.active).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
  {service&&<><p className="appointment-service-meta">{service.durationMinutes!=null&&`${service.durationMinutes} min`}{service.priceBani!=null&&` · ${(service.priceBani/100).toLocaleString('ro-RO')} lei`}</p><h3>Data programării</h3><fieldset disabled={busy}><MonthlyCalendar key={serviceId+locationId} locationId={locationId} serviceId={serviceId} value={date} revision={revision} onChange={value=>{setDate(value);reset();}}/></fieldset>
  <h3>Ora programării · {new Date(`${date}T12:00Z`).toLocaleDateString('ro-RO')}</h3>{!current?<p role="status">Se verifică orele disponibile…</p>:current.error?<p role="alert">{current.error}</p>:current.slots.length?<AvailableSlots slots={current.slots} value={startsAt} disabled={busy} onChange={value=>{setStart(value);}}/>:<p className="appointment-empty">Nu există ore disponibile în această zi. Alege altă zi din calendar.</p>}</>}
  <label>Nume client<input name="name" required minLength={2} maxLength={100} disabled={busy}/></label><label>Telefon (opțional)<input name="phone" type="tel" maxLength={30} disabled={busy}/></label><label>Observații interne (opțional)<textarea name="notes" maxLength={2000} disabled={busy}/></label>
  {message&&<p role="alert">{message}</p>}<Button type="submit" className="appointment-save" loading={busy} disabled={!current?.slots.some(s=>s.startsAt===startsAt)}>{busy?'Se salvează…':'Salvează programarea'}</Button>
 </form>;
}
