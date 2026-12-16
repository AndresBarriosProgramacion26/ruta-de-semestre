import {test} from 'node:test';
import assert from 'node:assert/strict';
import {agenda,courses,view} from '../model.mjs';
const tasks=[
 {id:'1',course:'Programación',due:'2026-12-18',priority:'high',done:false},
 {id:'2',course:'Arte',due:'2026-12-15',priority:'normal',done:false},
 {id:'3',course:'Programación',due:'2026-12-15',priority:'normal',done:true},
 {id:'4',course:'Arte',due:'2026-12-19',priority:'low',done:false},
];
const today='2026-12-17';
test('lists unique courses in Spanish sort order',()=>{
 assert.deepEqual(courses(tasks),['Arte','Programación']);
 assert.deepEqual(courses([]),[]);
});
test('combines exact course, state and order without touching source',()=>{
 assert.deepEqual(view(tasks,'pending',today,'priority','Arte').map(x=>x.id),['2','4']);
 assert.deepEqual(view(tasks,'done',today,'date','Programación').map(x=>x.id),['3']);
 assert.deepEqual(view(tasks,'all',today,'date','Progra'),[]);
 assert.deepEqual(tasks.map(x=>x.id),['1','2','3','4']);
});
test('agenda omits groups without a matching course',()=>{
 assert.deepEqual(agenda(tasks,'all',today,'date','Programación').map(g=>g.key),['2026-12-14','done']);
 assert.deepEqual(agenda(tasks,'done',today,'date','Arte'),[]);
});
