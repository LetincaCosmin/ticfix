import {civilInstant} from '../server/availability';
export const COMMERCIAL_TERMS='TICFIX-COMMERCIAL-2';
export function commercialInstant(value:string){return civilInstant(value,'Europe/Bucharest').toISOString();}
export function billingPeriod(value:Date){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Bucharest',year:'numeric',month:'2-digit'}).formatToParts(value);return `${p.find(x=>x.type==='year')!.value}-${p.find(x=>x.type==='month')!.value}`;}
export function shiftPeriod(period:string,delta:number){if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))throw Error('Perioadă invalidă.');const date=new Date(Date.UTC(+period.slice(0,4),+period.slice(5)-1+delta,1));return date.toISOString().slice(0,7);}
export function periodBounds(period:string){return {start:civilInstant(`${period}-01T00:00`,'Europe/Bucharest'),end:civilInstant(`${shiftPeriod(period,1)}-01T00:00`,'Europe/Bucharest')};}
export function paymentDeadline(period:string){return new Date(+civilInstant(`${shiftPeriod(period,1)}-06T00:00`,'Europe/Bucharest')-1);}
export function billableEvent(status:string,occurredAt:Date,scheduledStart:Date){
 if(status==='COMPLETED')return {eligible:true,reason:'Serviciu finalizat'};
 if(status==='NO_SHOW')return {eligible:true,reason:'Clientul nu s-a prezentat'};
 if(status.startsWith('CANCELLED'))return +scheduledStart-+occurredAt<86_400_000?{eligible:true,reason:'Anulare cu mai puțin de 24 de ore înainte'}:{eligible:false,reason:'Anulare cu minimum 24 de ore înainte'};
 return null;
}
export function estimateCost(total:number,nonBillable:number,freeRemaining:number,priceBani:number){if(![total,nonBillable,freeRemaining,priceBani].every(v=>Number.isSafeInteger(v)&&v>=0))throw Error('Valori invalide.');const excluded=Math.min(total,nonBillable),free=Math.min(total-excluded,freeRemaining),charged=total-excluded-free;return {total,nonBillable:excluded,free,charged,priceBani,costBani:charged*priceBani};}
export function money(value:number){return new Intl.NumberFormat('ro-RO',{minimumFractionDigits:2,maximumFractionDigits:2}).format(value/100)+' lei';}
export function parseBani(value:string){if(!/^\d{1,7}(?:[.,]\d{1,2})?$/.test(value))throw Error('Sumă invalidă.');const [whole,fraction='']=value.replace(',','.').split('.');return +whole*100+ +fraction.padEnd(2,'0');}
export function validCui(value:string){const s=value.trim().toUpperCase().replace(/^RO\s*/, '');if(!/^\d{2,10}$/.test(s)||s.startsWith('0'))return false;const digits=s.slice(0,-1).padStart(9,'0'),weights='753217532';let sum=0;for(let i=0;i<9;i++)sum+=+digits[i]*+weights[i];const control=(sum*10)%11;return (control===10?0:control)===+s.at(-1)!;}
export const billingStateLabels:Record<string,string>={CHARGED:'Taxată',WELCOME:'Gratuitate de bun venit',PROMOTION:'Gratuitate promoțională',NON_BILLABLE:'Nefacturabilă',REVIEW:'În verificare administrativă',ESTIMATED:'Estimată',DRAFT:'În pregătire',ISSUED:'Emisă',AWAITING_PAYMENT:'În așteptarea plății',PAID:'Achitată',OVERDUE:'Restantă',VOID:'Anulată',CORRECTED:'Corectată'};
export function invoiceBalance(invoice:{totalBani:number;status:string;documentKind:string;payments:{amountBani:number}[]}){return invoice.documentKind==='FISCAL'&&!['DRAFT','VOID','CORRECTED'].includes(invoice.status)?Math.max(0,invoice.totalBani-invoice.payments.reduce((s,p)=>s+p.amountBani,0)):0;}
export function invoiceParty(invoice:{fiscalSnapshot?:unknown;fiscalProfile?:{legalName:string;cui:string}|null}){const snapshot=invoice.fiscalSnapshot as Record<string,unknown>|null;return {legalName:typeof snapshot?.legalName==='string'?snapshot.legalName:invoice.fiscalProfile?.legalName??'',cui:typeof snapshot?.cui==='string'?snapshot.cui:invoice.fiscalProfile?.cui??''};}
