'use client';
import {useState} from 'react';
import Link from 'next/link';
import {Clock3,ChevronRight} from 'lucide-react';
import {bookingPath} from '@/lib/public-business';
type Service={id:string;name:string;description?:string;duration:number;price:number;category?:{id:string;name:string}};
export function PublicServiceList({services,locationId,date,available}:{services:Service[];locationId:string;date?:string;available:boolean}){
 const [category,setCategory]=useState(''),categories=Array.from(new Map(services.filter(s=>s.category).map(s=>[s.category!.id,s.category!])).values());
 return <>{categories.length>1&&<div className="bento-pills" role="group" aria-label="Categorii de servicii"><button type="button" className={!category?'active':''} aria-pressed={!category} onClick={()=>setCategory('')}>Toate</button>{categories.map(c=><button key={c.id} type="button" className={category===c.id?'active':''} aria-pressed={category===c.id} onClick={()=>setCategory(c.id)}>{c.name}</button>)}</div>}<div className="bento-service-list">{services.filter(s=>!category||s.category?.id===category).map(s=>{const content=<><div className="bento-service-info"><h3>{s.name}</h3>{s.description&&<p>{s.description}</p>}<span><Clock3 size={15}/>{s.duration} min</span></div><strong className="bento-service-price">{s.price.toLocaleString('ro-RO')} lei</strong>{available&&<span className="bento-service-select" aria-hidden="true"><ChevronRight size={22}/></span>}</>;return available?<Link className="bento-service bento-service-link" key={s.id} href={bookingPath(locationId,s.id,date)} aria-label={`Programează ${s.name}, ${s.duration} minute, ${s.price} lei`}>{content}</Link>:<article className="bento-service" key={s.id}>{content}</article>;})}</div>{!services.length&&<p className="bento-muted">Nu există servicii disponibile la această locație.</p>}</>;
}
