import {invoiceParty,billingStateLabels} from '../lib/billing';
import 'server-only';
import {financeAudit} from './billing-service';
import {billing} from './billing-runtime';
import {requireRole} from './permissions';
import {db} from './db';
export async function exportFinancialCsv(actorId:string,query:Record<string,string>){await requireRole(db,actorId,'ADMIN');const d=await billing.data(actorId,true,query);await financeAudit(db,actorId,'BILLING_CSV_EXPORTED','export',{period:d.period,count:d.invoices.length});const cell=(v:unknown)=>{let s=String(v??'');if(/^\s*[=+@\-\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};return '\uFEFF'+[['Numar','Firma','CUI','Perioada','Fara TVA (bani)','TVA (bani)','Total (bani)','Status','Achitat (bani)'],...d.invoices.filter(i=>!query.q||[i.reference,invoiceParty(i).cui,invoiceParty(i).legalName].join(' ').toLowerCase().includes(query.q.toLowerCase())).filter(i=>!query.invoiceStatus||i.status===query.invoiceStatus).map(i=>[i.reference,invoiceParty(i).legalName,invoiceParty(i).cui,i.periodKey,i.subtotalBani,i.vatBani,i.totalBani,billingStateLabels[i.status]??i.status,i.payments.reduce((s,p)=>s+p.amountBani,0)])].map(row=>row.map(cell).join(';')).join('\r\n');}
