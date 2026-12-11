type Schedule={day:number;closed:boolean;opens:number;closes:number;breaks:{starts:number;ends:number}[]};
const weekdays=['Duminică','Luni','Marți','Miercuri','Joi','Vineri','Sâmbătă'];

/** Group only adjacent days with identical opening hours and breaks. */
export function groupOpeningHours(schedules:Schedule[]){
 const groups:{first:number;last:number;label:string;schedule:Schedule;signature:string}[]=[];
 for(const schedule of [...schedules].sort((a,b)=>(a.day+6)%7-(b.day+6)%7)){
  const index=(schedule.day+6)%7;
  const breaks=[...schedule.breaks].sort((a,b)=>a.starts-b.starts||a.ends-b.ends);
  const signature=schedule.closed?'closed':JSON.stringify([schedule.opens,schedule.closes,breaks.map(p=>[p.starts,p.ends])]);
  const previous=groups.at(-1);
  if(previous&&previous.last+1===index&&previous.signature===signature){
   previous.last=index;
   previous.label=`${weekdays[(previous.first+1)%7]} – ${weekdays[schedule.day]}`;
  }else groups.push({first:index,last:index,label:weekdays[schedule.day],schedule:{...schedule,breaks},signature});
 }
 return groups;
}
