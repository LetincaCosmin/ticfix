import 'server-only';
import {db} from './db';
import {BillingService} from './billing-service';
export const billing=new BillingService(db);

export async function billingJobs(){const {runBillingJobs}=await import('./billing-jobs');return runBillingJobs(db);}

export async function anafLookup(actorId:string,cui:string){const {lookupAnaf}=await import('./anaf');return lookupAnaf(db,actorId,cui);}

export async function requestFinancialEmail(actorId:string,profileId:string){const {requestBillingEmailVerification}=await import('./billing-email-verification');return requestBillingEmailVerification(db,actorId,profileId);}
export async function confirmFinancialEmail(token:string){const {confirmBillingEmail}=await import('./billing-email-verification');return confirmBillingEmail(db,token);}

export async function dispatchBillingEmails(actorId?:string){
 const {dispatchTransactionalEmails}=await import('./transactional-email');
 let loader:((invoiceId:string)=>Promise<{filename:string;bytes:Uint8Array}|undefined>)|undefined;
 if(actorId){const {requireRole}=await import('./permissions');await requireRole(db,actorId,'ADMIN');loader=async invoiceId=>{const invoice=await db.invoice.findUnique({where:{id:invoiceId}});if(!invoice?.documentPath)return;const {serverSupabase}=await import('./supabase'),supabase=await serverSupabase(),{data,error}=await supabase.storage.from('ticfix-financial').download(invoice.documentPath);if(error||!data)throw Error('Document privat indisponibil.');return {filename:invoice.reference+'.pdf',bytes:new Uint8Array(await data.arrayBuffer())};};}
 const result=await dispatchTransactionalEmails(db,fetch,loader);return {...result,message:result.disabled?'Trimiterea emailurilor nu este activată. Nu a fost expediat niciun mesaj.':`${result.sent} mesaje confirmate de furnizorul de email. Verifică evidența pentru mesajele nereușite.`};
}
