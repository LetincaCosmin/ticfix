import {providerRepository} from '@/server/provider-runtime';
import {DashboardFrame} from './dashboard-frame';
import {requireSessionRole} from '@/server/session';
import type {DashboardRole} from '@/lib/dashboards';
export async function DashboardLayout({role,children}:{role:DashboardRole;children:React.ReactNode}){const user=await requireSessionRole(role);return <DashboardFrame role={role} name={user.name} identity={role==='PROVIDER'?await providerRepository.identity(user.id):null}>{children}</DashboardFrame>;}
