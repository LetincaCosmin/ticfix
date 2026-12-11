import 'server-only';
import {db} from './db';
import {ProviderRepository} from './provider-repository';
export const providerRepository=new ProviderRepository(db);
