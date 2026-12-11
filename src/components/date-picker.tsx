'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {CalendarDays,ChevronLeft,ChevronRight} from 'lucide-react';
import {calendarMonth,locationDate,shiftMonth,validCalendarDate} from '@/lib/calendar';
import {browserPopoverPosition} from '@/lib/date-picker';
function addDays(date:string,delta:number){return new Date(Date.parse(`${date}T12:00Z`)+delta*86400000).toISOString().slice(0,10);}
export function DatePicker({value,onChange,label='Data programării',name}:{value:string;onChange:(date:string)=>void;label?:string;name?:string}){
 const today=locationDate(),id=useId(),root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),dialog=useRef<HTMLDivElement>(null);
 const [open,setOpen]=useState(false),[month,setMonth]=useState(validCalendarDate(value)?value.slice(0,7):today.slice(0,7)),[focused,setFocused]=useState(validCalendarDate(value)&&value>=today?value:today),[placement,setPlacement]=useState({left:12,top:80,width:300,maxHeight:400});
 const last=addDays(today,365),cells=calendarMonth(month);
 function positionPopover(){const rect=trigger.current?.getBoundingClientRect();if(rect)setPlacement(browserPopoverPosition(rect,dialog.current?.getBoundingClientRect().height));}

 const valid=(date:string)=>date>=today&&date<=last;
 function close(){setOpen(false);trigger.current?.focus();}
 function choose(date:string){if(valid(date)){onChange(date);close();}}
 useEffect(()=>{
  if(!open)return;
  dialog.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus();
 },[open,focused,month]);
 useEffect(()=>{
  if(!open)return;
  const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};
  document.addEventListener('pointerdown',outside);window.addEventListener('resize',positionPopover);window.visualViewport?.addEventListener('resize',positionPopover);window.visualViewport?.addEventListener('scroll',positionPopover);window.addEventListener('scroll',positionPopover,true);return()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',positionPopover);window.visualViewport?.removeEventListener('resize',positionPopover);window.visualViewport?.removeEventListener('scroll',positionPopover);window.removeEventListener('scroll',positionPopover,true);};
 },[open]);
 function toggle(){if(open){close();return;}const date=validCalendarDate(value)&&valid(value)?value:today;setMonth(date.slice(0,7));setFocused(date);positionPopover();setOpen(true);}
 function move(date:string){const next=date<today?today:date>last?last:date;setMonth(next.slice(0,7));setFocused(next);}
 function page(delta:number){const next=shiftMonth(month,delta),day=Math.min(Number(focused.slice(-2)),calendarMonth(next).days.length);move(`${next}-${String(day).padStart(2,'0')}`);}
 return <div className="date-picker tf-field" ref={root} onBlur={e=>{if(!root.current?.contains(e.relatedTarget))setOpen(false);}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}}}>{name&&<input type="hidden" name={name} value={value}/>}<button ref={trigger} type="button" className="date-trigger" aria-label={label+(validCalendarDate(value)?': '+new Date(`${value}T12:00Z`).toLocaleDateString('ro-RO'):'')} aria-haspopup="dialog" aria-expanded={open} aria-controls={id} onClick={toggle}><CalendarDays size={18}/><span>{validCalendarDate(value)?new Date(`${value}T12:00Z`).toLocaleDateString('ro-RO',{day:'2-digit',month:'2-digit',year:'numeric'}):'Alege data'}</span></button>{open&&<div id={id} ref={dialog} className="date-popover" style={placement} role="dialog" aria-label="Alege data programării"><div className="month-heading"><button type="button" className="icon-button" aria-label="Luna anterioară" disabled={month<=today.slice(0,7)} onClick={()=>page(-1)}><ChevronLeft size={18}/></button><h3 aria-live="polite">{new Date(`${month}-01T12:00Z`).toLocaleDateString('ro-RO',{month:'long',year:'numeric'})}</h3><button type="button" className="icon-button" aria-label="Luna următoare" disabled={month>=last.slice(0,7)} onClick={()=>page(1)}><ChevronRight size={18}/></button></div><div className="month-grid" role="group" aria-label="Zilele lunii">{['Lu','Ma','Mi','Jo','Vi','Sâ','Du'].map(d=><span className="weekday" key={d}>{d}</span>)}{Array.from({length:cells.offset},(_,i)=><span key={`blank-${i}`}/>)}{cells.days.map(date=><button key={date} type="button" data-date={date} tabIndex={date===focused?0:-1} className={`month-day ${valid(date)?'available':''} ${date===value?'chosen':''}`} disabled={!valid(date)} aria-label={new Date(`${date}T12:00Z`).toLocaleDateString('ro-RO',{dateStyle:'full'})} aria-pressed={date===value} onClick={()=>choose(date)} onKeyDown={e=>{const moves:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};if(e.key in moves){e.preventDefault();move(addDays(date,moves[e.key]));}else if(e.key==='PageUp'||e.key==='PageDown'){e.preventDefault();page(e.key==='PageUp'?-1:1);}else if(e.key==='Home'||e.key==='End'){e.preventDefault();const weekday=(new Date(`${date}T12:00Z`).getUTCDay()+6)%7;move(addDays(date,e.key==='Home'?-weekday:6-weekday));}}}>{Number(date.slice(-2))}</button>)}</div><p className="date-picker-help">Săgeți: navigare · Enter: selectare · Escape: închidere</p></div>}</div>;
}
