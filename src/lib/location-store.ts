import { DEFAULT_LOCATION_ID, locations, resolveLocationId, type Location } from './locations';

export const LOCATION_KEY = 'ticfix-location';
const LOCATION_EVENT = 'ticfix:location-change';
let memoryId: string | undefined;

export function getLocationSnapshot(): string {
  if (memoryId !== undefined) return memoryId;
  try { return resolveLocationId(window.localStorage.getItem(LOCATION_KEY)); }
  catch { return DEFAULT_LOCATION_ID; }
}
export function getServerLocationSnapshot(): string { return DEFAULT_LOCATION_ID; }

export function selectLocation(id: string, catalog: readonly Location[] = locations): boolean {
  if (!catalog.some(l=>l.id===id)) return false;
  memoryId = id;
  try { window.localStorage.setItem(LOCATION_KEY, id); } catch {}
  if (typeof document !== 'undefined') document.cookie = `${LOCATION_KEY}=${encodeURIComponent(id)}; Path=/; Max-Age=31536000; SameSite=Lax`;
  window.dispatchEvent(new Event(LOCATION_EVENT));
  return true;
}

export function subscribeLocation(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== LOCATION_KEY && event.key !== null) return;
    memoryId = resolveLocationId(event.newValue);
    onChange();
  };
  window.addEventListener(LOCATION_EVENT, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(LOCATION_EVENT, onChange);
    window.removeEventListener('storage', onStorage);
  };
}
