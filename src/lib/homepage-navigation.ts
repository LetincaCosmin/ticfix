export type HomeSection='home'|'services'|'business';
export const homepageLinks={home:'/#top',services:'/cautare',business:'/pentru-afaceri',about:'/despre'} as const;
export function sectionFromHash(hash:string):HomeSection|null{return hash==='#top'?'home':hash==='#explore'?'services':hash==='#about'?'business':null;}
export function activeHomeSection({scrollY,headerHeight,viewportHeight,documentHeight,servicesTop,businessTop}:{scrollY:number;headerHeight:number;viewportHeight:number;documentHeight:number;servicesTop?:number;businessTop?:number}):HomeSection{
 if(scrollY<2)return 'home';
 const line=scrollY+headerHeight+20;
 // A short section near the footer cannot always reach the sticky-header line.
 if(businessTop!==undefined&&(businessTop<=line||(scrollY+viewportHeight>=documentHeight-3&&businessTop<scrollY+viewportHeight)))return 'business';
 if(servicesTop!==undefined&&servicesTop<=line)return 'services';
 return 'home';
}
export function anchorScrollTarget(top:number,headerHeight:number,documentHeight:number,viewportHeight:number){return Math.max(0,Math.min(top-headerHeight-16,documentHeight-viewportHeight));}
