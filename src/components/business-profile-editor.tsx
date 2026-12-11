'use client';
import Link from 'next/link';
import type {workspaceData} from '@/server/management-runtime';
import {DataForm} from './mutation-form';
type Data=Awaited<ReturnType<typeof workspaceData>>;
export function BusinessProfileEditor({data,section}:{data:Data;section:string}){
 if(section==='locatii')return <>{data.businesses.flatMap(b=>b.locations.map(l=><details className="editor-panel" key={l.id}><summary>{b.name} · {l.name}</summary><DataForm operation="location-details" fields={[{name:'locationId',label:'',type:'hidden',value:l.id},{name:'name',label:'Numele locației',value:l.name},{name:'localityId',label:'Oraș și județ',options:data.localities,value:l.localityId},{name:'phone',label:'Telefon locație',value:l.phone,optional:true},{name:'publicEmail',label:'Email locație',value:l.publicEmail,optional:true},{name:'street',label:'Stradă',value:l.street,optional:true},{name:'streetNumber',label:'Număr',value:l.streetNumber,optional:true},{name:'postalCode',label:'Cod poștal',value:l.postalCode,optional:true},{name:'addressDetails',label:'Detalii suplimentare',value:l.addressDetails,optional:true},{name:'address',label:'Adresă completă',value:l.address,optional:true},{name:'latitude',label:'Latitudine (opțional)',type:'number',value:l.latitude??'',min:-90,max:90,optional:true},{name:'longitude',label:'Longitudine (opțional)',type:'number',value:l.longitude??'',min:-180,max:180,optional:true},{name:'directionsUrl',label:'Link pentru indicații (http/https)',value:l.directionsUrl,optional:true},{name:'active',label:'Locație activă',type:'checkbox',value:l.active}]}/><Link className="outline" href="/business/program">Program, pauze și capacitate</Link></details>))}</>;
 return null;
}
