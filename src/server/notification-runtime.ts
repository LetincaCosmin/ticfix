import 'server-only';
import {db} from './db';
import {NotificationService} from './notification-service';
export const notifications=new NotificationService(db);
