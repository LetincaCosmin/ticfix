import {businessStatusLabel} from '@/lib/business-profile';
import Link from 'next/link';
import {WelcomeCard} from './welcome-card';
import {BusinessWorkspace} from './business-workspace';
import {FinanceView} from './finance-view';
import {notFound} from 'next/navigation';
import {dashboardSections,type DashboardRole} from '@/lib/dashboards';
import {loadDashboard} from '@/server/dashboard-data';
import {dashboardBookings} from '@/server/booking-dashboard';
import {providerCalendarData} from '@/server/calendar-runtime';
import {requireSessionRole} from '@/server/session';
import {workspaceData} from '@/server/management-runtime';
import {WorkspaceManager} from './workspace-manager';
import {BookingList} from './booking-list';
import {ProviderCalendar} from './provider-calendar';
import {DashboardOverview} from './dashboard-overview';
import {FavoriteList} from './favorite-list';
export async function DashboardView({role,section='',calendarQuery={}}:{role:DashboardRole;section?:string;calendarQuery?:Record<string,string>}){
 const definition=dashboardSections[role].find(s=>s.slug===section);if(!definition)notFound();
 const user=await requireSessionRole(role);
 if(section==='facturare'&&(role==='PROVIDER'||role==='ADMIN'))return <FinanceView admin={role==='ADMIN'} query={calendarQuery}/>;
 if(role==='PROVIDER'&&['afaceri','locatii','servicii','program','blocari','galerie'].includes(section))return <BusinessWorkspace actorId={user.id} section={section==='blocari'?'program':section} tab={calendarQuery.tab}/>;
 if(role==='PROVIDER'&&section==='calendar-programari'){
  const locations=await providerCalendarData(user.id);
  const items=await dashboardBookings(role);
  return <ProviderCalendar locations={locations} items={items} initial={calendarQuery}/>;
 }
 if(['programari','incidente'].includes(section)){const items=await dashboardBookings(role);return <section><h1>{definition.title}</h1>{role==='PROVIDER'&&section==='setari'&&<Link className="outline" href="/business/profil">Datele contului</Link>}{role==='ADMIN'&&section==='incidente'&&<WorkspaceManager data={await workspaceData(user.id,role)} role={role} section="sesizari"/>}<BookingList items={section==='incidente'?items.filter(b=>b.status.startsWith('CANCELLED')||b.status==='NO_SHOW'):items}/></section>;}
 if(role==='CLIENT'&&section==='favorite'){
  const data=await loadDashboard(role,section);return <section><h1>Favorite</h1><FavoriteList items={data.rows}/></section>;
 }
 const data=await workspaceData(user.id,role);
 const items=section===''?await dashboardBookings(role):[];
 if(section==='')return <>{role==='PROVIDER'&&<><div className="overview-heading provider-greeting"><div><h2>Bună, {data.user.firstName||data.user.name.split(' ')[0]}!</h2><p className="muted">Tot ce ai nevoie pentru ziua de lucru.</p></div><div className="provider-publication-summary">{data.businesses.map(b=><Link key={b.id} href="/business/afaceri"><span className={`status status-${b.status.toLowerCase()}`}>{b.status==='APPROVED'?(b.published?'Afacere publicată':'Afacere nepublicată'):businessStatusLabel(b.status)}</span></Link>)}</div></div><WelcomeCard actorId={user.id} bookings={items}/></>}<DashboardOverview role={role} data={data} bookings={items} locations={role==='PROVIDER'?await providerCalendarData(user.id):[]}/></>;
 return <section><h1>{definition.title}</h1>{role==='PROVIDER'&&section==='setari'&&<Link className="outline" href="/business/profil">Datele contului</Link>}{role==='ADMIN'&&['afaceri','aprobari','locatii','recenzii','incidente'].includes(section)&&<nav className="finance-tabs"><Link href="/admin/afaceri">Afaceri</Link><Link href="/admin/locatii">Locații</Link><Link href="/admin/recenzii">Recenzii</Link><Link href="/admin/incidente">Incidente și sesizări</Link></nav>}{role==='ADMIN'&&section==='setari'&&<Link className="outline" href="/admin/facturare?tab=configurare">Setări comerciale</Link>}<WorkspaceManager data={data} role={role} section={section}/></section>;
}
