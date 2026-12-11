import 'server-only';
import { db } from './db';
import { requireSessionRole } from './session';
import type { DashboardRole } from '@/lib/dashboards';

export async function loadDashboard(role: DashboardRole, section: string) {
  const user = await requireSessionRole(role);
  const ownBusiness = { members: { some: { userId: user.id } } };
  const rows: { id: string; title: string; detail: string; state?: string }[] = [];
  if (section === 'profil') rows.push({ id: user.id, title: user.name, detail: `${user.email} · ${user.phone ?? 'Telefon necompletat'}` });
  else if (section === 'setari') rows.push({ id: 'theme', title: 'Aspect și sesiune', detail: 'Tema se schimbă din header și este păstrată local. Sesiunea contului este gestionata prin Supabase Auth.' });
  else if (section === 'programari') {
    const items = await db.booking.findMany({ where: role === 'CLIENT' ? { clientId: user.id } : role === 'PROVIDER' ? { location: { business: ownBusiness } } : {}, include: { location: true }, orderBy: { startsAt: 'desc' }, take: 100 });
    rows.push(...items.map(b => ({ id: b.id, title: b.serviceNameSnapshot, detail: `${b.location.name} · ${b.startsAt.toLocaleString('ro-RO', { timeZone: 'Europe/Bucharest' })}`, state: b.status })));
  } else if (role === 'CLIENT' && section === 'favorite') {
    const items = await db.favorite.findMany({ where: { userId: user.id, business: { status: 'APPROVED', published: true } }, include: { business: true } });
    rows.push(...items.map(f => ({ id: f.businessId, title: f.business.name, detail: f.business.description })));
  } else if (role === 'CLIENT' && (section === 'notificari' || section === '')) {
    const items = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 50 });
    rows.push(...items.map(n => ({ id: n.id, title: n.title, detail: n.body, state: n.readAt ? 'Citită' : 'Nouă' })));
  } else if (role === 'PROVIDER' && ['locatii', 'program', 'calendar'].includes(section)) {
    const items = await db.businessLocation.findMany({ where: { business: ownBusiness }, include: { locality: true, schedules: true } });
    rows.push(...items.map(l => ({ id: l.id, title: l.name, detail: `${l.address}, ${l.locality.name} · capacitate ${l.capacity}${section === 'program' ? ` · ${l.schedules.filter(s => !s.closed).length} zile lucrătoare configurate` : ''}`, state: l.active ? 'Activă' : 'Inactivă' })));
  } else if (role === 'PROVIDER' && section === 'servicii') {
    const items = await db.service.findMany({ where: { location: { business: ownBusiness } }, include: { location: true } });
    rows.push(...items.map(s => ({ id: s.id, title: s.name, detail: `${s.location.name} · ${s.durationMinutes} min · ${(s.priceBani / 100).toFixed(2)} lei`, state: s.active ? 'Activ' : 'Inactiv' })));
  } else if (role === 'ADMIN' && section === 'utilizatori') {
    const items = await db.user.findMany({ include: { roles: true } });
    rows.push(...items.map(u => ({ id: u.id, title: u.name, detail: u.email, state: u.roles.map(r => r.role).join(', ') })));
  } else if (role === 'ADMIN' && section === 'categorii') {
    const items = await db.category.findMany({ orderBy: { name: 'asc' } });
    rows.push(...items.map(c => ({ id: c.id, title: c.name, detail: c.slug, state: c.active ? 'Activă' : 'Inactivă' })));
  } else if (role !== 'CLIENT') {
    const items = await db.business.findMany({ where: role === 'PROVIDER' ? ownBusiness : section === 'aprobari' ? { status: 'PENDING' } : {}, include: { locations: true }, orderBy: { createdAt: 'desc' } });
    rows.push(...items.map(b => ({ id: b.id, title: b.name, detail: `${b.locations.length} locații · ${b.description}`, state: b.status })));
  }
  return { user: { id: user.id, name: user.name, email: user.email }, rows };
}
