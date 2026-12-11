export type Theme = 'light' | 'dark';
export const THEME_KEY = 'ticfix-theme';
const THEME_EVENT = 'ticfix:theme-change';

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  // A blocked storage API must never prevent changing the visible theme.
  try { window.localStorage.setItem(THEME_KEY, theme); } catch {}
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function toggleTheme() {
  setTheme(getTheme() === 'dark' ? 'light' : 'dark');
}

export function subscribeTheme(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_KEY) return;
    const theme = event.newValue === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    onChange();
  };
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener('storage', onStorage);
  };
}

// Run before paint, using the same key and fallback as the client controller.
export const THEME_INIT_SCRIPT = `(()=>{let t='dark';try{const s=localStorage.getItem('${THEME_KEY}');if(s==='light'||s==='dark')t=s}catch{}document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t})()`;
