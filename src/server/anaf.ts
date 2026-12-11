import type {PrismaClient,Prisma} from '@prisma/client';
import {validCui} from '../lib/billing';
import {locationDate} from '../lib/calendar';
import {requireRole} from './permissions';
import {DomainError} from './errors';
export async function lookupAnaf(db:PrismaClient,actorId:string,value:string,transport:typeof fetch=fetch){
 await requireRole(db,actorId,'PROVIDER');if(!validCui(value))throw new DomainError('INVALID_STATE','CUI/CIF invalid.');const cui=value.trim().toUpperCase().replace(/^RO\s*/,'');
 const cacheKey=`ANAF:${locationDate()}:${cui}`,cached=await db.billingJobRun.findUnique({where:{eventKey:cacheKey}});if(cached?.result)return cached.result;
 try{await db.billingJobRun.create({data:{eventKey:`ANAF_SLOT:${Math.floor(Date.now()/1000)}`,kind:'ANAF_RATE_LIMIT'}});}catch{throw new DomainError('CONFLICT','Așteaptă o secundă înainte de o nouă verificare.');}
 try{const response=await transport('https://webservicesp.anaf.ro/api/PlatitorTvaRest/v9/tva',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify([{cui:Number(cui),data:locationDate()}]),signal:AbortSignal.timeout(7000),cache:'no-store'});if(!response.ok)throw Error('upstream');const result=await response.json();const found=result.found?.find((x:{date_generale?:{cui?:number|string}})=>String(x.date_generale?.cui)===cui);if(!found?.date_generale?.denumire)throw Error('not-found');const g=found.date_generale,a=found.adresa_sediu_social??{};const data={cui,legalName:String(g.denumire),address:String(g.adresa??''),legalForm:String(g.forma_juridica??''),tradeRegister:String(g.nrRegCom??''),postalCode:String(a.scod_Postal??g.codPostal??''),county:String(a.sdenumire_Judet??''),locality:String(a.sdenumire_Localitate??''),vatStatus:[true,'true'].includes(found.inregistrare_scop_Tva?.scpTVA)?'REGISTERED':[false,'false'].includes(found.inregistrare_scop_Tva?.scpTVA)?'NOT_REGISTERED':'UNKNOWN',verifiedAt:new Date().toISOString()};await db.billingJobRun.upsert({where:{eventKey:cacheKey},create:{eventKey:cacheKey,kind:'ANAF_LOOKUP',result:data as Prisma.InputJsonValue},update:{result:data as Prisma.InputJsonValue}});return data;
 }catch{throw new DomainError('INVALID_STATE','Datele nu pot fi preluate acum de la ANAF. Poți continua prin completare manuală. Nu s-a confirmat verificarea fiscală.');}
}
