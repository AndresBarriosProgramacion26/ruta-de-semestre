import {localDay,validate} from './model.mjs';
const encoder=new TextEncoder();
const isDay=due=>validate({title:'x',course:'x',due});
const isoDay=d=>d.toISOString().slice(0,10);
const text=value=>value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,' ').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
const uid=id=>Array.from(id,c=>c.codePointAt(0).toString(16).padStart(6,'0')).join('')+'@ruta-de-semestre.invalid';
function fold(line){
 const parts=[];let current='',bytes=0;
 for(const character of line){
  const size=encoder.encode(character).length;
  if(bytes+size>75){parts.push(current);current=' ';bytes=1;}
  current+=character;bytes+=size;
 }
 parts.push(current);return parts.join('\r\n');
}
export function calendarWeek(tasks,selected,today=localDay()){
 if(!isDay(selected))return null;
 const startDate=new Date(selected+'T00:00:00Z');
 startDate.setUTCDate(startDate.getUTCDate()-((startDate.getUTCDay()+6)%7));
 const endDate=new Date(startDate);endDate.setUTCDate(endDate.getUTCDate()+6);
 const start=isoDay(startDate),end=isoDay(endDate);
 if(!isDay(start)||!isDay(end))return null;
 const items=tasks.filter(t=>!t.done&&isDay(t.due)&&t.due>=today&&t.due>=start&&t.due<=end)
  .sort((a,b)=>a.due.localeCompare(b.due)||(a.id<b.id?-1:a.id>b.id?1:0));
 return {start,end,items};
}
// Shift civil dates in UTC so daylight-saving changes cannot move the chosen weekday.
export function shiftCalendarDay(selected,direction){
 if(!isDay(selected)||selected.startsWith('0000-')||(direction!==-1&&direction!==1))return null;
 const target=new Date(selected+'T00:00:00Z');
 target.setUTCDate(target.getUTCDate()+direction*7);
 const day=isoDay(target);
 return !day.startsWith('0000-')&&calendarWeek([],day)?day:null;
}
export function calendarText(items,now=new Date()){
 const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ruta de Semestre//Entregas//ES','CALSCALE:GREGORIAN'];
 for(const t of items)lines.push('BEGIN:VEVENT',`UID:${uid(t.id)}`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${t.due.replace(/-/g,'')}`,`SUMMARY:${text(t.title)}`,`DESCRIPTION:${text('Curso: '+t.course)}`,'TRANSP:TRANSPARENT','END:VEVENT');
 lines.push('END:VCALENDAR');return lines.map(fold).join('\r\n')+'\r\n';
}
