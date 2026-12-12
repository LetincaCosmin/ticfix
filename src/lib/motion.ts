export type MotionRect={left:number;top:number;width:number;height:number};
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));

// Measure once on entry; pointer movement only updates transforms/custom properties.
export function spatialPointer(rect:MotionRect,clientX:number,clientY:number){
 const x=clamp((clientX-rect.left)/Math.max(1,rect.width),0,1),y=clamp((clientY-rect.top)/Math.max(1,rect.height),0,1);
 return {rotateX:(.5-y)*14,rotateY:(x-.5)*14,objectX:(x-.5)*10,objectY:(y-.5)*8,lightX:x*100,lightY:y*100,magnetX:(x-.5)*5,magnetY:(y-.5)*5};
}
export function themeRevealCircle(rect:MotionRect,width:number,height:number){
 const x=clamp(rect.left+rect.width/2,0,width),y=clamp(rect.top+rect.height/2,0,height);
 return {x,y,radius:Math.ceil(Math.hypot(Math.max(x,width-x),Math.max(y,height-y)))};
}
