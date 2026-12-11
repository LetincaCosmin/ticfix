import type {PrismaClient} from '@prisma/client';
import type {User} from '@supabase/supabase-js';
export async function synchronizeProfile(db:PrismaClient,identity:User){
 if(!identity.email||!identity.email_confirmed_at)throw new Error('Email confirmation required.');
 return db.$transaction(async tx=>{
  const intent=await tx.authRegistrationIntent.findUnique({where:{authId:identity.id}});
  const firstName=intent?.firstName??String(identity.user_metadata?.given_name??'').slice(0,100);
  const lastName=intent?.lastName??String(identity.user_metadata?.family_name??'').slice(0,100);
  const user=await tx.user.upsert({where:{authId:identity.id},create:{emailConfirmedAt:new Date(identity.email_confirmed_at!),authId:identity.id,email:identity.email!,name:[firstName,lastName].filter(Boolean).join(' ')||identity.email!.split('@')[0],firstName,lastName,phone:intent?.phone,isTestIdentity:false},update:{email:identity.email!,emailConfirmedAt:new Date(identity.email_confirmed_at!) }});
  await tx.userRole.createMany({data:[{userId:user.id,role:'CLIENT'},...(intent?.usage==='provider'?[{userId:user.id,role:'PROVIDER' as const}]:[])],skipDuplicates:true});
  if(intent)await tx.authRegistrationIntent.deleteMany({where:{authId:identity.id}});
  return tx.user.findUniqueOrThrow({where:{id:user.id},include:{roles:true}});
 });
}
