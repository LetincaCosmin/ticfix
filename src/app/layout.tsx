import type { Metadata,Viewport } from 'next';
import { Shell } from '@/components/shell';
import './globals.css';
import './reference.css';
import './dark-home.css';
import './theme.css';
import './workspaces.css';
import './interactions.css';
import './dashboards-v2.css';
import './mobile-public.css';
import './finance.css';
import './beauty-workspace.css';
import './ux-corrections.css';
import './public-profiles.css';
import './provider-refinement.css';
import './discovery-stage2.css';
import './premium-bento.css';
import './premium-header.css';
import './button-finishes.css';
import './appointments-stage4.css';
import './design-tokens.css';
import './design-system.css';
import './motion-experience.css';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
export const metadata: Metadata = {title:'TicFix — Tic. Exact la Fix.',description:'Beauty & Wellness în România. Serviciile de care ai nevoie. La ora potrivită. Descoperă profesioniști din orașul tău.'};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover'};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="ro" data-scroll-behavior="smooth" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:THEME_INIT_SCRIPT}}/></head><body><Shell>{children}</Shell></body></html>;}

