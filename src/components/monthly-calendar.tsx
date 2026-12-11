'use client';
import {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {calendarMonth,shiftMonth,locationDate} from '@/lib/calendar';
export function MonthlyCalendar({locationId,serviceId,value,onChange,revision=0}:{locationId:string;serviceId:string;value:string;onChange:(date:string)=>void;revision?:number}){
 const [month,setMonth]=useState(()=>value.slice(0,7)||locationDate().slice(0,7));
 const [availability,setAvailability]=useState<{key:string;days:Record<string,boolean>;today:string}|null>(null),[error,setError]=useState('');
 const requestKey=`${locationId}|${serviceId}|${month}|${revision}`;
 useEffect(()=>{
  const controller=new AbortController();
  fetch(`/api/availability?${new URLSearchParams({locationId,serviceId,month})}`,{signal:controller.signal}).then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error??'Calendarul nu poate fi încărcat.');setAvailability({...data,key:requestKey});setError('');}).catch(e=>{if(e.name!=='AbortError')setError(e.message);});
  return()=>controller.abort();
 },[locationId,serviceId,month,revision,requestKey]);
 const current=availability?.key===requestKey?availability:null;
 const {offset,days}=calendarMonth(month);
 return <div className="monthly-calendar" aria-label="Calendar disponibilitate"><div className="month-heading"><button type="button" className="icon-button" aria-label="Luna anterioară" disabled={month<=locationDate().slice(0,7)} onClick={()=>setMonth(shiftMonth(month,-1))}><ChevronLeft/></button><h3 aria-live="polite">{new Date(`${month}-01T12:00Z`).toLocaleDateString('ro-RO',{month:'long',year:'numeric'})}</h3><button type="button" className="icon-button" aria-label="Luna următoare" disabled={month>=shiftMonth(locationDate().slice(0,7),12)} onClick={()=>setMonth(shiftMonth(month,1))}><ChevronRight/></button></div><div className="month-grid">{['Lu','Ma','Mi','Jo','Vi','Sâ','Du'].map(d=><span className="weekday" key={d}>{d}</span>)}{Array.from({length:offset},(_,i)=><span key={`empty-${i}`}/>)}{days.map(date=><button type="button" key={date} disabled={!current?.days[date]} className={`month-day ${current?.days[date]?'available':''} ${date===value?'chosen':''} ${date===locationDate()?'today':''}`} aria-label={new Date(`${date}T12:00Z`).toLocaleDateString('ro-RO',{dateStyle:'full'})} aria-pressed={date===value} onClick={()=>onChange(date)}>{Number(date.slice(-2))}</button>)}</div>{error?<p role="alert">{error}</p>:!current?<p className="muted" role="status">Se verifică disponibilitatea lunii…</p>:<p className="muted">Zilele evidențiate au ore disponibile.</p>}</div>;
}
