import 'server-only';
import {db} from './db';
import {billing} from './billing-runtime';
import {paidReady,welcomeSituation} from './welcome-benefit';
import {welcomeCardState} from '../lib/public-business';
export async function providerWelcomeCards(actorId:string){const data=await billing.data(actorId,false),result=[];for(const b of data.businesses){const s=await welcomeSituation(db,b),ready=b.locations.length?(await Promise.all(b.locations.map(l=>paidReady(db,b,l.fiscalProfileId)))).every(Boolean):await paidReady(db,b),summary=data.businesses.length===1?data.summary:(await billing.data(actorId,false,{businessId:b.id})).summary;result.push({businessId:b.id,name:b.name,locationIds:b.locations.map(l=>l.id),...s,...welcomeCardState({limit:s.limit,used:s.used,reserved:s.reserved,paidReady:ready}),summary:{costBani:summary.costBani,charged:summary.charged,overdueBani:summary.overdueBani,unpaid:summary.unpaid}});}return result;}
