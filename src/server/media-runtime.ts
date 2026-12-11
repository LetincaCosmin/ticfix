import 'server-only';
import {db} from './db';
import {MediaService} from './media-service';
import {supabaseMediaStore} from './supabase-media-store';
export const media=new MediaService(db,undefined,supabaseMediaStore);
