import {timingSafeEqual} from 'node:crypto';
import {appointmentJobs} from '@/server/appointment-jobs';
export async function POST(request:Request){
 const secret=process.env.BILLING_CRON_SECRET;
 if(!secret||secret.length<32)return new Response('Not configured',{status:503});
 const supplied=request.headers.get('authorization')??'',expected=`Bearer ${secret}`;
 if(Buffer.byteLength(supplied)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(expected)))return new Response('Unauthorized',{status:401});
 try{const result=await appointmentJobs();return Response.json(result,{status:result.disabled?503:200,headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'Automatizarea nu a fost finalizată.'},{status:500});}
}
