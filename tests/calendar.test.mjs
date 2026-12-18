import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarWeek,calendarText,shiftCalendarDay} from '../calendar.mjs';
const task=(id,due,extra={})=>({id,due,title:'Entrega',course:'Curso',done:false,...extra});
test('la semana cruza el año y excluye vencidas, cerradas y otras semanas',()=>{
 const items=[task('late','2026-12-30'),task('today','2026-12-31'),task('sun','2027-01-03'),task('mon','2027-01-04'),task('done','2027-01-01',{done:true}),task('bad','2027-02-30')];
 const result=calendarWeek(items,'2027-01-01','2026-12-31');
 assert.deepEqual([result.start,result.end],['2026-12-28','2027-01-03']);
 assert.deepEqual(result.items.map(t=>t.id),['today','sun']);
 assert.equal(calendarWeek(items,'2027-02-30','2026-12-31'),null);
 assert.equal(calendarWeek(items,'2027-01-11','2026-12-31').items.length,0);
});
test('eventos de día completo con CRLF, texto escapado y pliegues en octetos',()=>{
 const title='Matemáticas 🧪; lista, 1\\2\n'+ 'á🧪'.repeat(30);
 const item=task('id\nBEGIN:VEVENT','2027-01-03',{title,course:'Ética; práctica'});
 const output=calendarText([item],new Date('2026-12-31T16:15:00Z'));
 assert(output.endsWith('END:VCALENDAR\r\n'));
 assert(!output.replaceAll('\r\n','').includes('\n'));
 assert(output.split('\r\n').every(line=>Buffer.byteLength(line,'utf8')<=75));
 const unfolded=output.replaceAll('\r\n ','');
 assert.notEqual(unfolded,output);
 assert(unfolded.includes('DTSTART;VALUE=DATE:20270103\r\n'));
 assert(unfolded.includes('DTSTAMP:20261231T161500Z\r\n'));
 assert(unfolded.includes('SUMMARY:Matemáticas 🧪\\; lista\\, 1\\\\2\\n'+'á🧪'.repeat(30)+'\r\n'));
 assert(unfolded.includes('DESCRIPTION:Curso: Ética\\; práctica\r\n'));
 assert.equal(unfolded.match(/^BEGIN:VEVENT$/gm)?.length,1);
 const other=calendarText([{...item,due:'2027-01-04',title:'Nuevo'}],new Date('2027-01-10T00:00:00Z')).replaceAll('\r\n ','');
 assert.equal(unfolded.match(/^UID:[^\r\n]+/m)[0],other.match(/^UID:[^\r\n]+/m)[0]);
});

test('navega por fechas civiles sin saltos de mes, año bisiesto ni cambios de hora',()=>{
 assert.equal(shiftCalendarDay('2026-12-30',1),'2027-01-06');
 assert.equal(shiftCalendarDay('2027-01-06',-1),'2026-12-30');
 assert.equal(shiftCalendarDay('2028-02-29',-1),'2028-02-22');
 assert.equal(shiftCalendarDay('2026-03-08',1),'2026-03-15');
 assert.equal(shiftCalendarDay('2026-11-01',-1),'2026-10-25');
});
test('no admite fechas incorrectas ni semanas fuera del calendario de cuatro dígitos',()=>{
 for(const day of ['', '2026-02-29','10000-01-01'])assert.equal(shiftCalendarDay(day,1),null);
 assert.equal(shiftCalendarDay('2026-12-30',0),null);
 assert.equal(shiftCalendarDay('9999-12-25',1),null);
 assert.equal(shiftCalendarDay('0001-01-08',-1),'0001-01-01');
 assert.equal(shiftCalendarDay('0001-01-01',-1),null);
});
