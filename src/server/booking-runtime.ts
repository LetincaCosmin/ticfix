import 'server-only';
import { db } from './db';
import { BookingService } from './booking-service';
export const bookings = new BookingService(db);
