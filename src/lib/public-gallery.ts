export type GalleryPhoto={id:string;url:string;alt:string};
export function galleryPhotos(photos:GalleryPhoto[],mainImage:string,name:string){return [...(mainImage?[photos.find(p=>p.url===mainImage)??{id:'main',url:mainImage,alt:name}]:[]),...photos].filter((p,i,all)=>p.url&&all.findIndex(o=>o.url===p.url)===i).slice(0,10);}
export function gallerySwipe(start:{x:number;y:number}|null,end:{x:number;y:number}){if(!start)return 0;const dx=end.x-start.x,dy=end.y-start.y;return Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3?(dx<0?1:-1):0;}
