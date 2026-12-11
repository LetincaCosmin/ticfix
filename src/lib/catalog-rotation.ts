import {locationDate} from './calendar';
/** Each eligible business gets the first position in turn; branches are interleaved. */
export function rotateBusinesses<T extends {id:string;branchId?:string}>(items:readonly T[],period:string){
 const groups=new Map<string,T[]>();for(const item of items){const group=groups.get(item.id)??[];group.push(item);groups.set(item.id,group);}
 const ids=[...groups.keys()].sort();if(!ids.length)return [];
 const offset=((Math.floor(Date.parse(`${period}T00:00Z`)/86400000)%ids.length)+ids.length)%ids.length;
 const order=[...ids.slice(offset),...ids.slice(0,offset)];
 for(const group of groups.values())group.sort((a,b)=>(a.branchId??'').localeCompare(b.branchId??'','en'));
 const result:T[]=[];let index=0,remaining=true;
 while(remaining){remaining=false;for(const id of order){const item=groups.get(id)![index];if(item){result.push(item);remaining=true;}}index++;}
 return result;
}
export const catalogRotationPeriod=(now:Date)=>locationDate(now,'Europe/Bucharest');
