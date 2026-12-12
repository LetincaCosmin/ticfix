import Image from 'next/image';
import {BeautyIcon} from './beauty-icon';
import {categoryArtworkPath} from '@/lib/category-artwork';
export function CategoryArtwork({slug,icon}:{slug:string;icon?:string}){
 const src=categoryArtworkPath(slug);
 return <span className="category-art" aria-hidden="true">{src?<Image src={src} alt="" width={113} height={106} sizes="(max-width:800px) 82px,94px" quality={85}/>:<BeautyIcon name={icon} categorySlug={slug}/>}</span>;
}
