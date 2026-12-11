// Isolated-process integration worker; never uses the development database.
import {createDatabaseClient} from '../src/server/database.ts';
import {BookingService} from '../src/server/booking-service.ts';
import {randomUUID} from 'node:crypto';
const db=createDatabaseClient(process.env.BOOKING_TEST_DATABASE_URL);
try{
 const b=await new BookingService(db,()=>new Date('2030-06-01T00:00Z')).create('local-client',{locationId:'local-location-resita',serviceId:'local-service-hair',startsAt:'2030-06-18T06:00:00.000Z',idempotencyKey:randomUUID()});
 process.stdout.write(JSON.stringify({id:b.id}));
}catch(e){process.stdout.write(JSON.stringify({code:e.code??'UNKNOWN',message:String(e)}));}
finally{await db.$disconnect();}
