import { DashboardView } from '@/components/dashboard-view';
export default async function Page({params}:{params:Promise<{section:string}>}) { const {section}=await params; return <DashboardView role="CLIENT" section={section}/>; }
