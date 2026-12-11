import type {PrismaClient} from '@prisma/client';
import {providerProfileInput} from '../lib/provider-profile';
import {requireBusinessMember} from './permissions';
import {assertBeautyCategories,assignCategories,refreshPublication} from './business-lifecycle';
export async function saveProviderProfile(db:PrismaClient,actorId:string,input:unknown){
 const {businessId,categoryIds,...data}=providerProfileInput.parse(input);
 return db.$transaction(async tx=>{await requireBusinessMember(tx,actorId,businessId);await tx.business.update({where:{id:businessId},data:{updatedAt:new Date()}});await assertBeautyCategories(tx,[data.categoryId,...categoryIds],data.name+' '+data.description);await assignCategories(tx,businessId,[data.categoryId,...categoryIds]);await tx.business.update({where:{id:businessId},data:{...data,needsReclassification:false}});await refreshPublication(tx,businessId,actorId);await tx.auditLog.create({data:{actorId,action:'BUSINESS_PROFILE_UPDATED',entityType:'Business',entityId:businessId}});return {saved:true};});
}
