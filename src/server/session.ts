import 'server-only';
import {cache} from 'react';
import {notFound,redirect} from 'next/navigation';
import type {Role} from '@prisma/client';
import {db} from './db';
import {serverSupabase} from './supabase';
import {synchronizeProfile} from './auth-profile';
export const currentUser=cache(async()=>{
 const supabase=await serverSupabase();const {data,error}=await supabase.auth.getUser();
 if(error||!data.user?.email_confirmed_at)return null;
 return synchronizeProfile(db,data.user);
});
export async function requireSessionRole(role:Role){const user=await currentUser();if(!user)redirect('/login');if(!user.roles.some(r=>r.role===role))notFound();return user;}
export function userDestination(user:{roles:{role:string}[]}){return user.roles.some(r=>r.role==='ADMIN')?'/admin':user.roles.some(r=>r.role==='PROVIDER')?'/business':'/client';}
