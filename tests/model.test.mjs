import test from 'node:test';import assert from 'node:assert/strict';
import {validate,decode,status,view,demo} from '../model.mjs';
const t={id:'x',title:'Entrega',course:'Curso',due:'2027-02-28',done:false};
test('valida fecha y título',()=>{assert(validate(t));assert(!validate({...t,due:'2027-02-30'}));assert(!validate({...t,title:' '}));});
test('mantiene vencidas en pendientes',()=>{const all=[t,{...t,id:'y',done:true}];assert.equal(status(t,'2027-03-01'),'overdue');assert.equal(view(all,'pending','2027-03-01').length,1);assert.equal(view(all,'done','2027-03-01').length,1);});
test('rechaza corrupción en almacenamiento',()=>{assert.deepEqual(decode(JSON.stringify([t])),[t]);assert.throws(()=>decode('{'));assert.throws(()=>decode(JSON.stringify([t,t])));});
test('muestra fijada tiene distintos estados',()=>{const items=demo(new Date(2027,2,3));assert(items.every(validate));assert.equal(status(items[0],'2027-03-03'),'overdue');assert(items.some(i=>i.done));});
