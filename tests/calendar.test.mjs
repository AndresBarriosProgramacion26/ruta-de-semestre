import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarWeek,calendarText} from '../calendar.mjs';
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
