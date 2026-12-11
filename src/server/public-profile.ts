import 'server-only';
import {cache} from 'react';
import {publicCatalog} from './public-catalog';
export const loadPublicProfile=cache((id:string)=>publicCatalog.getBusiness(id));
