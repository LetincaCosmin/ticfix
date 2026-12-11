import type {PrismaClient} from '@prisma/client';
import {PDFDocument} from 'pdf-lib';
type Attachment={filename:string;bytes:Uint8Array};
export async function dispatchTransactionalEmails(db:PrismaClient,transport:typeof fetch=fetch,attachmentLoader?:(invoiceId:string)=>Promise<Attachment|undefined>){
 const key=process.env.RESEND_API_KEY,from=process.env.TICFIX_EMAIL_FROM,origin=process.env.TICFIX_APP_URL;
 if(process.env.TICFIX_EMAIL_ENABLED!=='true'||!key||!from||!origin?.startsWith('https://'))return {disabled:true,sent:0};
 const messages=await db.transactionalEmail.findMany({where:{status:{in:['HELD','QUEUED','RETRY']},attempts:{lt:3},createdAt:{gt:new Date(Date.now()-12*60*60*1000)},OR:[{nextAttemptAt:null},{nextAttemptAt:{lte:new Date()}}]},orderBy:{createdAt:'asc'},take:20});let sent=0;
 for(const message of messages){
  const owner=await db.user.findUnique({where:{id:message.userId}});if(!owner){await db.transactionalEmail.update({where:{id:message.id},data:{status:'REVIEW',lastError:'RECIPIENT_UNAVAILABLE'}});continue;}
  const verification=message.eventKey.startsWith('VERIFY_BILLING_EMAIL:');if(verification&&+message.createdAt<Date.now()-3600000){await db.transactionalEmail.update({where:{id:message.id},data:{status:'EXPIRED'}});continue;}
  if(message.fiscalProfileId){const profile=await db.fiscalProfile.findUnique({where:{id:message.fiscalProfileId}});if(profile?.useAccountEmail&&owner.email!==message.to){await db.transactionalEmail.update({where:{id:message.id},data:{status:'REVIEW',lastError:'RECIPIENT_CHANGED'}});continue;}if(profile&&!profile.useAccountEmail&&((!verification&&!profile.emailVerifiedAt)||profile.billingEmail!==message.to)){await db.transactionalEmail.update({where:{id:message.id},data:{status:'UNVERIFIED'}});continue;}}
  const claimed=await db.transactionalEmail.updateMany({where:{id:message.id,status:{in:['HELD','QUEUED','RETRY']}},data:{status:'SENDING',attempts:{increment:1}}});if(!claimed.count)continue;
  try{
   let attachments:{filename:string;content:string}[]|undefined;
   if(message.invoiceId&&attachmentLoader){const file=await attachmentLoader(message.invoiceId);if(file){if(file.bytes.length>5000000)throw Error('INVALID_PDF');await PDFDocument.load(file.bytes);attachments=[{filename:file.filename,content:Buffer.from(file.bytes).toString('base64')}];}}
   const response=await transport('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json','Idempotency-Key':message.id},body:JSON.stringify({from,to:[message.to],subject:message.subject,html:message.html,...(attachments?{attachments}:{})}),signal:AbortSignal.timeout(7000)});
   if(response.status>=500||response.status===429){await db.transactionalEmail.update({where:{id:message.id},data:{status:'RETRY',nextAttemptAt:new Date(Date.now()+30000*2**message.attempts),lastError:'TEMPORARY_PROVIDER_ERROR'}});continue;}
   const data=await response.json();if(!response.ok||typeof data.id!=='string')throw Error('PROVIDER_REJECTED');
   await db.transactionalEmail.update({where:{id:message.id},data:{status:'SENT',providerId:data.id,sentAt:new Date(),lastError:null}});sent++;
  }catch{await db.transactionalEmail.update({where:{id:message.id},data:{status:'REVIEW',lastError:'UNCONFIRMED_DELIVERY_OR_INVALID_DOCUMENT'}});}
 }
 return {disabled:false,sent};
}
