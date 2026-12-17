import test from 'node:test';
import assert from 'node:assert/strict';
import {groupByCourse,view} from '../model.mjs';

const items=[
 {id:'a',course:'Zoología',title:'Lectura',due:'2026-12-16',done:false,priority:'low'},
 {id:'b',course:'Álgebra',title:'Taller',due:'2026-12-19',done:false,priority:'normal'},
 {id:'c',course:'Zoología',title:'Informe',due:'2026-12-20',done:false,priority:'high'},
 {id:'d',course:'Álgebra',title:'Resumen',due:'2026-12-15',done:true},
];

test('agrupa alfabéticamente sin perder el orden interno ni alterar datos',()=>{
 const sorted=view(items,'all','2026-12-17','priority');
 const groups=groupByCourse(sorted);
 assert.deepEqual(groups.map(g=>[g.name,g.items.map(t=>t.id)]),[
  ['Álgebra',['b','d']],['Zoología',['c','a']],
 ]);
 assert.deepEqual(items.map(x=>x.id),['a','b','c','d']);
 assert.deepEqual(sorted.map(x=>x.id),['c','b','a','d']);
});

test('no crea grupos vacíos y no confunde nombres con claves internas',()=>{
 const filtered=view(items,'overdue','2026-12-17','date','Zoología');
 assert.deepEqual(groupByCourse(filtered),[{name:'Zoología',items:[items[0]]}]);
 assert.deepEqual(groupByCourse([]),[]);
 const literal={...items[0],course:'all'};
 assert.deepEqual(groupByCourse([literal]),[{name:'all',items:[literal]}]);
});
