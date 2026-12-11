/** Pure time/capacity rules. Half-open intervals: an end may equal the next start. */
export type Interval = { start: number; end: number };
const minute = 60_000;
const formatters = new Map<string, Intl.DateTimeFormat>();
export function localParts(instant: number, timeZone: string) {
  let formatter = formatters.get(timeZone);
  if (!formatter) { formatter = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); formatters.set(timeZone, formatter); }
  const parts = formatter.formatToParts(instant);
  const get = (key: string) => parts.find(p => p.type === key)!.value;
  return { date: `${get('year')}-${get('month')}-${get('day')}`, minute: +get('hour') * 60 + +get('minute') };
}
export function validDate(date: string) { return /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date; }
export function civilInstant(value:string,timeZone:string) {
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)||!validDate(value.slice(0,10)))throw new Error('Dată invalidă.');
  const target=Date.parse(`${value}Z`), matches:number[]=[];
  for(let t=target-14*60*minute;t<=target+14*60*minute;t+=minute){const p=localParts(t,timeZone);if(p.date===value.slice(0,10)&&p.minute===+value.slice(11,13)*60+ +value.slice(14,16))matches.push(t);}
  if(matches.length!==1)throw new Error('Ora lipsește sau se repetă la schimbarea orei. Alege o oră din afara tranziției.');
  return new Date(matches[0]);
}
export function overlaps(a: Interval, b: Interval) { return a.start < b.end && b.start < a.end; }
export function hasCapacity(candidate: Interval, existing: Interval[], capacity: number) {
  const events: [number, number][] = [[candidate.start, 1], [candidate.end, -1]];
  for (const item of existing.filter(b => overlaps(candidate, b))) events.push([Math.max(item.start, candidate.start), 1], [Math.min(item.end, candidate.end), -1]);
  events.sort((a,b) => a[0]-b[0] || a[1]-b[1]);
  let occupied = 0;
  for (const [, delta] of events) { occupied += delta; if (occupied > capacity) return false; }
  return true;
}
export type AvailabilityRules = {
  date: string; timeZone: string; now: number; step: number; capacity: number;
  schedule?: { closed: boolean; opensMinute: number; closesMinute: number; breaks: { startsMinute: number; endsMinute: number }[] };
  duration: number; before: number; after: number; blocks: Interval[]; bookings: Interval[];
};
export function calculateSlots(r: AvailabilityRules) {
  if (!validDate(r.date) || !r.schedule || r.schedule.closed) return [];
  const schedule = r.schedule;
  const midnight = Date.parse(`${r.date}T00:00:00Z`);
  const slots: { startsAt: string; endsAt: string; label: string }[] = [];
  // Iterate real UTC minutes, then project into the location's civil day. This handles
  // both missing spring times and both occurrences of repeated autumn times.
  for (let t = midnight - 14*60*minute; t < midnight + 38*60*minute; t += minute) {
    const p = localParts(t, r.timeZone);
    if (p.date !== r.date || p.minute < schedule.opensMinute || (p.minute-schedule.opensMinute)%r.step || t <= r.now) continue;
    const end = t+r.duration*minute;
    const occupied = { start: t-r.before*minute, end: end+r.after*minute };
    let inside = true;
    // Every real minute of service + buffers must be working time, including DST edges.
    for (let m = occupied.start; m < occupied.end; m += minute) {
      const q = localParts(m, r.timeZone);
      if (q.date !== r.date || q.minute < schedule.opensMinute || q.minute >= schedule.closesMinute || schedule.breaks.some(b => q.minute >= b.startsMinute && q.minute < b.endsMinute)) { inside = false; break; }
    }
    if (!inside || r.blocks.some(b => overlaps(occupied,b)) || !hasCapacity(occupied,r.bookings,r.capacity)) continue;
    const label = new Intl.DateTimeFormat('ro-RO', {timeZone:r.timeZone,hour:'2-digit',minute:'2-digit',timeZoneName:'shortOffset'}).format(t);
    slots.push({ startsAt: new Date(t).toISOString(), endsAt: new Date(end).toISOString(), label });
  }
  return slots;
}
