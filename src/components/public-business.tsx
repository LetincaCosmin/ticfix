import Link from 'next/link';
import {MapPin,Star,CalendarDays,Phone,Globe,Mail} from 'lucide-react';
import type {PublicCatalogRepository} from '@/server/public-catalog-repository';
import type {Business} from '@/lib/catalog';
import {bookingPath,publicProfilePath,reviewSummary} from '@/lib/public-business';
import {PublicGallery} from './public-gallery';
import {BusinessAvatar} from './business-avatar';
import {FavoriteButton} from './favorite-button';
import {ProfileShare} from './profile-share';
import {BentoPanel,BentoBookingButton} from './bento-ui';
import {ProfileSectionNav} from './profile-section-nav';
import {PublicRatings} from './public-ratings';
import {PublicServiceList} from './public-service-list';
import {groupOpeningHours} from '@/lib/opening-hours';
type Details=NonNullable<Awaited<ReturnType<PublicCatalogRepository['getBusiness']>>>;
type Branch=Details['locations'][number];
export function branchPresentation(b:Details,branch:Branch):Business{return {slug:b.slug,logo:b.logo,categories:b.categories,newBookingsAvailable:branch.newBookingsAvailable,id:b.id,branchId:branch.id,name:b.name,category:b.category,specialty:branch.name,address:branch.address,city:branch.city,locationId:branch.localityId,image:b.image||branch.image,isTestData:b.isTestData,rating:'',reviews:b.reviews.length,services:branch.services};}
const time=(minute:number)=>`${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;
export function PublicBusiness({business:b,branch,initialDate,initialFavorite=false,preview=false}:{business:Details;branch?:Branch;initialServiceId?:string;initialDate?:string;initialFavorite?:boolean;preview?:boolean}){
 const selected=branch??b.locations[0],rating=reviewSummary(b.reviews),profile=publicProfilePath(b);if(!selected)return null;
 const direction=selected.directionsUrl||(selected.latitude!==null&&selected.longitude!==null?`https://www.openstreetmap.org/?mlat=${selected.latitude}&mlon=${selected.longitude}#map=16/${selected.latitude}/${selected.longitude}`:`https://www.openstreetmap.org/search?query=${encodeURIComponent(selected.address+', '+selected.city+', România')}`);
 const description=b.description?.trim()??'',phone=selected.phone?.trim()||b.phone?.trim(),email=selected.publicEmail||b.publicEmail,hasPhotos=Boolean(b.image||b.photos.length),booking=bookingPath(selected.id,selected.services[0]?.id,initialDate);
 const links=(['website','facebook','instagram','tiktok','otherLink'] as const).filter(key=>b[key]);
 const sections=[{id:'servicii',label:'Servicii'},...(description?[{id:'despre',label:'Despre'}]:[]),...(hasPhotos?[{id:'galerie',label:'Galerie'}]:[]),...(selected.schedules.length?[{id:'program',label:'Program'}]:[]),{id:'contact',label:'Contact'}];
 return <main className="container public-business-profile bento-scope"><PublicGallery privatePreview={preview} variant="cover" photos={b.photos} mainImage={b.image} name={b.name}><div className="bento-cover-identity"><BusinessAvatar name={b.name} logo={b.logo} size={142}/><div><h1>{b.name}</h1><p>{b.categories.join(' · ')||b.category}</p><div className="bento-cover-meta"><span><Star size={20} fill={rating.count?'currentColor':'none'}/>{rating.count?<><strong>{rating.average.toLocaleString('ro-RO',{minimumFractionDigits:1,maximumFractionDigits:1})}</strong>({rating.count} evaluări)</>:'Încă nu există evaluări'}</span><span><MapPin size={19}/>{selected.city}</span></div></div></div><div className="bento-cover-actions"><ProfileShare path={profile} name={b.name}/><FavoriteButton businessId={b.id} name={b.name} initialFavorite={initialFavorite}/>{selected.newBookingsAvailable&&<BentoBookingButton href={booking}/>}</div></PublicGallery>
 <ProfileSectionNav sections={sections}/>{b.locations.length>1&&<nav className="profile-location-selector bento-location-selector" aria-label="Alege locația">{b.locations.map(l=><Link className={l.id===selected.id?'bento-secondary selected':'bento-secondary'} aria-current={l.id===selected.id?'location':undefined} href={`${profile}?${new URLSearchParams({location:l.id,...(initialDate?{date:initialDate}:{})})}`} key={l.id}><MapPin size={16}/>{l.name} · {l.city}</Link>)}</nav>}
 {!selected.newBookingsAvailable&&<p className="bento-booking-status" role="status">Momentan, această afacere nu acceptă programări noi.</p>}
 <div className="bento-profile-grid"><div className="bento-main-column"><BentoPanel id="servicii" className="bento-services-panel"><h2>Alege un serviciu</h2><PublicServiceList key={selected.id} services={selected.services} locationId={selected.id} date={initialDate} available={selected.newBookingsAvailable}/></BentoPanel>{description&&<BentoPanel id="despre"><h2>Despre afacere</h2><p className="bento-description">{description}</p></BentoPanel>}</div><aside className="bento-side-column"><BentoPanel id="evaluari" className="bento-ratings-panel"><PublicRatings reviews={b.reviews.map(r=>({id:r.id,rating:r.rating,createdAt:r.createdAt}))}/></BentoPanel>
 <BentoPanel id="contact" className="bento-quick-facts bento-business-info">{selected.schedules.length>0&&<div id="program" tabIndex={-1} className="bento-info-hours"><CalendarDays/><strong>Program</strong><div className="bento-hours-list">{groupOpeningHours(selected.schedules).map(({first,label,schedule:s})=><div key={first}><span>{label}</span><span>{s.closed?'Închis':`${time(s.opens)} – ${time(s.closes)}`}{!s.closed&&s.breaks.map((p,i)=><small key={i}>Pauză {time(p.starts)} – {time(p.ends)}</small>)}</span></div>)}</div></div>}<a id="adresa" href={direction} target="_blank" rel="noopener noreferrer"><MapPin/><strong>Adresă</strong><span>{selected.address}<br/>{selected.city}, {selected.county}</span><small>Indicații de orientare ↗</small></a>{(phone||email||links.length>0)&&<div className="bento-info-phone">{phone?<Phone/>:email?<Mail/>:<Globe/>}<strong>{phone?'Telefon':'Contact'}</strong>{phone&&<a href={`tel:${phone}`}>{phone}</a>}{email&&<a href={`mailto:${email}`}><Mail size={14}/>{email}</a>}{links.map(key=><a href={b[key]} key={key} target="_blank" rel="noopener noreferrer"><Globe size={14}/>{key==='website'?'Website':key==='otherLink'?'Alt link':key.charAt(0).toUpperCase()+key.slice(1)}</a>)}</div>}</BentoPanel>
 {hasPhotos&&<BentoPanel id="galerie" className="bento-gallery-panel"><PublicGallery privatePreview={preview} photos={b.photos} mainImage={b.image} name={b.name}/></BentoPanel>}

</aside></div>
 </main>;
}
