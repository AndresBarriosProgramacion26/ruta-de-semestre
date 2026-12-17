import test from 'node:test';import assert from 'node:assert/strict';
import {validate,decode,status,view,demo,agenda,searchTasks} from '../model.mjs';
const t={id:'x',title:'Entrega',course:'Curso',due:'2027-02-28',done:false};
test('valida fecha y título',()=>{assert(validate(t));assert(!validate({...t,due:'2027-02-30'}));assert(!validate({...t,title:' '}));});
test('mantiene vencidas en pendientes',()=>{const all=[t,{...t,id:'y',done:true}];assert.equal(status(t,'2027-03-01'),'overdue');assert.equal(view(all,'pending','2027-03-01').length,1);assert.equal(view(all,'done','2027-03-01').length,1);});
test('rechaza corrupción en almacenamiento',()=>{assert.deepEqual(decode(JSON.stringify([t])),[t]);assert.throws(()=>decode('{'));assert.throws(()=>decode(JSON.stringify([t,t])));});
test('muestra fijada tiene distintos estados',()=>{const items=demo(new Date(2027,2,3));assert(items.every(validate));assert.equal(status(items[0],'2027-03-03'),'overdue');assert(items.some(i=>i.done));});
test('agenda separa vencidas y completadas y cruza año de lunes a domingo',()=>{
 const tasks=[{...t,id:'late',due:'2026-12-30'},{...t,id:'today',due:'2026-12-31'},{...t,id:'sun',due:'2027-01-03'},{...t,id:'mon',due:'2027-01-04'},{...t,id:'closed',due:'2026-12-12',done:true}];
 const groups=agenda(tasks,'all','2026-12-31');
 assert.deepEqual(groups.map(g=>g.key),['overdue','2026-12-28','2027-01-04','done']);
 assert.equal(groups[1].end,'2027-01-03');assert(groups[1].current);
 assert.deepEqual(groups[1].items.map(i=>i.id),['today','sun']);
 assert.deepEqual(agenda(tasks,'done','2026-12-31').map(g=>g.key),['done']);
 assert.equal(tasks[0].id,'late');assert.equal(agenda([],'all','2026-12-31').length,0);
});

test('busca por palabras en título y curso sin distinguir mayúsculas ni acentos vocálicos',()=>{
 const rows=[{...t,title:'Álgebra aplicada',course:'Ingeniería de Sistemas',id:'match'},
             {...t,title:'El año próximo',course:'Historia',id:'year'}];
 assert.deepEqual(searchTasks(rows,'  APLICADA   ingenieria ').map(x=>x.id),['match']);
 assert.deepEqual(searchTasks(rows,'an\u0303o').map(x=>x.id),['year']);
 assert.deepEqual(searchTasks(rows,'ano'),[]);
 assert.equal(searchTasks(rows,'  '),rows);
 assert.deepEqual(searchTasks(rows,'matemáticas'),[]);
 assert.equal(rows[0].title,'Álgebra aplicada');
});
