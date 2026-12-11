'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useState} from 'react';
export function FavoriteList({items}:{items:{id:string;title:string;detail:string}[]}){
 const router=useRouter();const [message,setMessage]=useState('');
 async function remove(businessId:string){try{const r=await fetch('/api/favorites',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({businessId,favorite:false})});const data=await r.json();if(!r.ok)throw Error(data.error);router.refresh();}catch(e){setMessage(String(e));}}
 return <><p role="status">{message}</p><div className="workspace-records">{items.map(item=><article key={item.id}><Link href={`/afaceri/${item.id}`}><h3>{item.title}</h3><p>{item.detail}</p></Link><button className="outline" onClick={()=>remove(item.id)}>Elimină din favorite</button></article>)}</div>{!items.length&&<p>Nicio afacere salvată.</p>}</>;
}
