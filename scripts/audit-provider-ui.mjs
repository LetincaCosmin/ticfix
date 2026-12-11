import assert from 'node:assert/strict';
import {loadEnvironment} from './load-environment.mjs';
import {createDatabaseClient} from '../src/server/database.ts';
import {ProviderRepository} from '../src/server/provider-repository.ts';
import {PublicCatalogRepository} from '../src/server/public-catalog-repository.ts';
loadEnvironment();const db=createDatabaseClient();
try{
 const business=await db.business.findFirstOrThrow({where:{published:true,isTestData:false},select:{id:true,slug:true,name:true,logoUrl:true,members:{where:{role:'OWNER'},select:{userId:true}}}}),owner=business.members[0]?.userId;assert.ok(owner);
 const repo=new ProviderRepository(db),identity=await repo.identity(owner),ratings=await repo.ratings(owner,business.id),catalog=new PublicCatalogRepository(db,'production'),publicProfile=await catalog.getBusiness(business.slug),preview=await catalog.getOwnerPreview(owner,business.id);
 assert.equal(identity.name,business.name);assert.equal(identity.logo,business.logoUrl);assert.equal(identity.profilePath,'/afaceri/'+business.slug);assert.ok(publicProfile);assert.ok(preview.locations.every(l=>l.newBookingsAvailable===false));assert.equal(publicProfile.name,preview.name);assert.ok(ratings.every(r=>Object.keys(r).sort().join(',')==='createdAt,id,rating'));assert.equal(await db.category.count({where:{active:true,beautyAllowed:true}}),12);
 console.log(JSON.stringify({business:business.name,slug:business.slug,sidebarIdentity:true,publicProfile:true,ownerPreview:true,activeCategories:12,ratings:ratings.length,readOnly:true}));
}catch(error){console.error('Provider audit failed:',error.name,error.code??'');process.exitCode=1;}finally{await db.$disconnect();}
