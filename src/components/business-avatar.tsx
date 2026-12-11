import Image from 'next/image';
import {businessInitials} from '@/lib/public-business';
export function BusinessAvatar({name,logo,size=38}:{name:string;logo?:string;size?:number}){return logo?<Image unoptimized className="business-avatar" src={logo} alt={`Logo ${name}`} width={size} height={size}/>:<span className="business-avatar business-initials" role="img" aria-label={`Inițialele ${name}`} style={{width:size,height:size}}>{businessInitials(name)}</span>;}
