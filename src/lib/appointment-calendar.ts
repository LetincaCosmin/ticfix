export function appointmentCalendarFile(booking:{id:string;startsAt:string;durationMinutes:number;businessName:string;serviceName:string;address:string}){
 const escape=(s:string)=>s.replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll(',','\\,').replaceAll(';','\\;').replaceAll('\r','');
 const stamp=(date:Date)=>date.toISOString().replaceAll('-','').replaceAll(':','').replace(/\.\d{3}/,'');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TicFix//Programari//RO','BEGIN:VEVENT',`UID:${escape(booking.id)}@ticfix`,`DTSTAMP:${stamp(new Date())}`,`DTSTART:${stamp(new Date(booking.startsAt))}`,`DTEND:${stamp(new Date(Date.parse(booking.startsAt)+booking.durationMinutes*60000))}`,`SUMMARY:${escape(booking.serviceName+' · '+booking.businessName)}`,`LOCATION:${escape(booking.address)}`,'END:VEVENT','END:VCALENDAR'];
 // RFC 5545 folds lines at 75 UTF-8 octets without splitting a code point.
 return lines.map(line=>{let result='',width=0;for(const char of line){const bytes=new TextEncoder().encode(char).length;if(width+bytes>75){result+='\r\n ';width=1;}result+=char;width+=bytes;}return result;}).join('\r\n')+'\r\n';
}
