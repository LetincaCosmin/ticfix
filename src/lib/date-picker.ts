export function calendarPopoverPosition(rect:{right:number;top:number;bottom:number},viewport:{width:number;height:number;topInset?:number;bottomInset?:number},measuredHeight=350){
 const topBound=(viewport.topInset??0)+12,bottomBound=viewport.height-(viewport.bottomInset??0)-12;
 const width=Math.min(300,viewport.width-24),maxHeight=Math.max(1,bottomBound-topBound),height=Math.min(measuredHeight,maxHeight);
 const below=bottomBound-rect.bottom,preferred=below>=height?rect.bottom+8:rect.top-height-8;
 return {left:Math.max(12,Math.min(rect.right-width,viewport.width-width-12)),top:Math.max(topBound,Math.min(preferred,bottomBound-height)),width,maxHeight};
}
/** Match the visible viewport, including the mobile keyboard and our fixed bars. */
export function browserPopoverPosition(rect:{right:number;top:number;bottom:number},measuredHeight?:number){
 const visual=window.visualViewport,offsetTop=visual?.offsetTop??0,offsetLeft=visual?.offsetLeft??0,width=visual?.width??window.innerWidth,height=visual?.height??window.innerHeight;
 const header=document.querySelector<HTMLElement>('header.header'),nav=document.querySelector<HTMLElement>('.mobile-nav');
 const topInset=header&&getComputedStyle(header).position==='fixed'?Math.max(0,header.getBoundingClientRect().bottom-offsetTop):0;
 const bottomInset=nav&&getComputedStyle(nav).display!=='none'?Math.max(0,offsetTop+height-nav.getBoundingClientRect().top):0;
 const position=calendarPopoverPosition({right:rect.right-offsetLeft,top:rect.top-offsetTop,bottom:rect.bottom-offsetTop},{width,height,topInset,bottomInset},measuredHeight);
 return {...position,left:position.left+offsetLeft,top:position.top+offsetTop};
}
