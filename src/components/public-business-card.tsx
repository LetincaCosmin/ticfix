import Image from 'next/image';
import Link from 'next/link';
import {MapPin,Star,Store} from 'lucide-react';
import type {Business} from '@/lib/catalog';
import {publicProfilePath,bookingPath} from '@/lib/public-business';
import {BusinessAvatar} from './business-avatar';
import {FavoriteButton} from './favorite-button';
import {BentoBookingButton} from './bento-ui';
export function BusinessCard({business:b,initialFavorite=false,date='',query=''}:{business:Business;initialFavorite?:boolean;date?:string;query?:string}){
 const profile=publicProfilePath(b)+(b.branchId?'?'+new URLSearchParams({location:b.branchId}):'');
 const cheapest=[...b.services].sort((a,c)=>a.price-c.price||a.duration-c.duration)[0],chosen=b.services.find(s=>query&&s.name.toLocaleLowerCase('ro').includes(query.toLocaleLowerCase('ro')))??cheapest;
 return <article className="tf-card bento-business-card bento-scope"><div className="bento-card-photo">{b.image?<Image src={b.image} alt={b.name} fill sizes="(max-width:599px) 100vw, (max-width:999px) 50vw, (max-width:1279px) 33vw, 25vw"/>:<div className="bento-card-placeholder"><Store size={32}/><span>Fotografie neadăugată</span></div>}</div><div className="bento-card-info"><div className="bento-card-identity"><BusinessAvatar name={b.name} logo={b.logo} size={44}/><div><h3><Link className="bento-card-main-link" href={profile}>{b.name}</Link></h3><p>{b.categories?.join(' · ')||b.category}</p></div></div><div className="bento-card-meta"><span>{b.reviews>0?<><Star size={15} fill="currentColor"/><strong>{b.rating}</strong><small>({b.reviews})</small></>:<small>Încă nu există evaluări</small>}</span><span><MapPin size={14}/>{b.city}</span></div>{cheapest&&<div className="bento-card-price"><span>de la <strong>{cheapest.price.toLocaleString('ro-RO')} lei</strong></span><span>{cheapest.duration} min</span></div>}<div className="bento-card-booking"><BentoBookingButton compact href={b.branchId?bookingPath(b.branchId,chosen?.id,date):profile}/></div></div><FavoriteButton businessId={b.id} name={b.name} initialFavorite={initialFavorite} compact/></article>;
}
