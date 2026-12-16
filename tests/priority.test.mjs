import test from 'node:test';
import assert from 'node:assert/strict';
import {decode,validate,priorityOf,view,agenda} from '../model.mjs';
import {calendarText,calendarWeek} from '../calendar.mjs';
const today='2026-12-31';
const mk=(id,due,priority,done=false)=>({id,title:id,course:'Curso',due,priority,done});
const old=mk('antigua',today);
const list=[mk('baja','2027-01-03','low'),old,mk('otra semana','2027-01-04','high'),mk('alta','2027-01-03','high'),mk('vencida','2026-12-30','low'),mk('cerrada','2026-12-28','high',true)];
const ids=rows=>rows.map(x=>x.id);
test('lee datos viejos y mantiene prioridad y validación explícitas',()=>{
 assert.equal(priorityOf(decode(JSON.stringify([old]))[0]),'normal');
 assert.equal(decode(JSON.stringify([mk('futura',today,'hola')]))[0].priority,'normal');
 assert(!validate(mk('inválida',today,['high'])));
 assert.equal(decode(JSON.stringify([mk('alta',today,'high')]))[0].priority,'high');
});
test('ordena por fecha o prioridad sin mezclar las semanas ni tocar el calendario',()=>{
 assert.deepEqual(ids(view(list,'all',today)),['vencida','antigua','alta','baja','otra semana','cerrada']);
 assert.deepEqual(ids(view(list,'all',today,'priority')),['alta','otra semana','antigua','vencida','baja','cerrada']);
 const groups=agenda(list,'all',today,'priority');
 assert.deepEqual(groups.map(g=>g.key),['overdue','2026-12-28','2027-01-04','done']);
 assert.deepEqual(ids(groups[1].items),['alta','antigua','baja']);
 const stamp=new Date('2026-12-31T22:00:00Z');
 assert.equal(calendarText(calendarWeek(list,today,today).items,stamp),calendarText(calendarWeek(list.map(x=>({...x,priority:'low'})),today,today).items,stamp));
});
