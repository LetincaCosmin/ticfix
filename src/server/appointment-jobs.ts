import 'server-only';
import {db} from './db';
import {bookings} from './booking-runtime';
import {requireRole} from './permissions';
export async function appointmentJobs(){
 const settings=await db.billingSettings.findUnique({where:{id:'main'}});
 if(!settings?.jobActorId)return {disabled:true,reason:'Configurează actorul automatizărilor în administrare.'};
 await requireRole(db,settings.jobActorId,'ADMIN');
 await bookings.completeElapsed(settings.jobActorId);
 return {disabled:false,...await bookings.remindUpcoming(settings.jobActorId)};
}
