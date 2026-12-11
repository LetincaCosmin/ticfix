import Link from 'next/link';
import {CalendarDays} from 'lucide-react';
import {Panel} from './ui';
export function BentoPanel({id,className='',children}:{id?:string;className?:string;children:React.ReactNode}){return <Panel id={id} tabIndex={id?-1:undefined} className={`bento-panel ${className}`}>{children}</Panel>;}
export function BentoBookingButton({href,children='Programează-te',compact=false}:{href:string;children?:React.ReactNode;compact?:boolean}){return <Link className={`bento-booking ${compact?'bento-booking-compact':''}`} href={href}><CalendarDays size={compact?17:21}/><span>{children}</span></Link>;}
