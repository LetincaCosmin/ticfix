export function calendarMonth(month:string){
 const [year,m]=month.split('-').map(Number);
 const count=new Date(Date.UTC(year,m,0)).getUTCDate();
 return {offset:(new Date(`${month}-01T12:00Z`).getUTCDay()+6)%7,days:Array.from({length:count},(_,i)=>`${month}-${String(i+1).padStart(2,'0')}`)};
}
export function shiftMonth(month:string,delta:number){const [y,m]=month.split('-').map(Number);return new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,7);}
export function romanianTime(iso:string,timeZone='Europe/Bucharest'){return new Intl.DateTimeFormat('ro-RO',{timeZone,hour:'2-digit',minute:'2-digit'}).format(new Date(iso));}
export function validCalendarDate(value:unknown):value is string{return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;}
export function locationDate(instant:Date=new Date(),timeZone='Europe/Bucharest'){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(instant);
 return ['year','month','day'].map(type=>parts.find(p=>p.type===type)!.value).join('-');
}
