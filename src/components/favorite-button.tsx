'use client';
import {useState} from 'react';
import Link from 'next/link';
import {Heart} from 'lucide-react';
export function FavoriteButton({businessId,name,initialFavorite=false,compact=false}:{businessId:string;name:string;initialFavorite?:boolean;compact?:boolean}){
 const [favorite,setFavorite]=useState(initialFavorite),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function toggle(){if(busy)return;setBusy(true);setError('');try{const r=await fetch('/api/favorites',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({businessId,favorite:!favorite})}),d=await r.json();if(!r.ok)throw Error(d.error??'Favorite indisponibile.');setFavorite(d.favorite);}catch(e){setError(e instanceof Error?e.message:'Favorite indisponibile.');}finally{setBusy(false);}}
 return <div className={compact?'card-favorite-control':'profile-favorite-control'}><button type="button" className={`${compact?'tf-card-favorite':'outline'} ${favorite?'is-favorite':''}`} aria-pressed={favorite} aria-label={`${favorite?'Elimină':'Adaugă'} ${name} la favorite`} disabled={busy} onClick={toggle}><Heart size={compact?17:18} fill={favorite?'currentColor':'none'}/>{!compact&&'Favorite'}</button>{error&&<p className="favorite-error" role="status">{error} <Link href="/cont">Contul meu</Link></p>}</div>;
}
