import test from 'node:test';
import assert from 'node:assert/strict';
import {decode, formatMinutes, validate, workload, workloadByCourse, workloadByDay} from '../model.mjs';
import {createBackup, parseBackup} from '../backup.mjs';
import {calendarWeek} from '../calendar.mjs';

const task={id:'1',title:'Informe',course:'Cálculo',due:'2026-12-18',done:false,priority:'normal'};
test('estimate is optional, numeric, and bounded',()=>{
 for(const estimate of [undefined,1,90,1440])assert.ok(validate({...task,estimate}));
 for(const estimate of [0,-1,1.5,1441,'90',null,NaN])assert.equal(validate({...task,estimate}),false);
 assert.deepEqual(decode(JSON.stringify([task])),[task]);
});
test('estimated and legacy tasks survive export and restore',()=>{
 const tasks=[{...task,estimate:90},{...task,id:'2'}];
 assert.deepEqual(parseBackup(createBackup(tasks)),tasks);
 assert.throws(()=>parseBackup(createBackup([{...task,estimate:0}])),/inválidas/);
});
test('weekly total counts only actionable tasks and separates missing estimates',()=>{
 const week=calendarWeek([
  {...task,estimate:90},{...task,id:'2'},{...task,id:'3',done:true,estimate:40},
  {...task,id:'4',due:'2026-12-14',estimate:20},
  {...task,id:'5',due:'2026-12-21',estimate:100},
 ],'2026-12-17','2026-12-16');
 assert.deepEqual(workload(week.items),{minutes:90,missing:1});
 assert.deepEqual(workload([]),{minutes:0,missing:0});
 assert.deepEqual([45,60,90].map(formatMinutes),['45 min','1 h','1 h 30 min']);
});

test('course breakdown uses only the selected week and keeps literal names and missing estimates',()=>{
 const week=calendarWeek([
  {...task,estimate:45},{...task,id:'2',estimate:30},{...task,id:'3'},
  {...task,id:'4',course:'Arte'},{...task,id:'5',course:'Archivo',done:true,estimate:80},
  {...task,id:'6',course:'Otra semana',due:'2026-12-22',estimate:60},
  {...task,id:'7',course:'Vencidas',due:'2026-12-14'},
 ],'2026-12-17','2026-12-16');
 assert.deepEqual(workloadByCourse(week.items),[
  {name:'Arte',count:1,minutes:0,missing:1},
  {name:'Cálculo',count:3,minutes:75,missing:1},
 ]);
 assert.deepEqual(workloadByCourse([]),[]);
});

test('daily breakdown separates civil days, totals and unknown estimates',()=>{
 const rows=[
  {...task,id:'end',due:'2026-12-20',estimate:15},
  {...task,id:'start',due:'2026-12-14',estimate:75},
  {...task,id:'unknown',due:'2026-12-14'},
  {...task,id:'unknown-late',due:'2026-12-19'},
  {...task,id:'done',due:'2026-12-15',done:true,estimate:200},
  {...task,id:'other',due:'2026-12-21',estimate:60},
 ];
 const week=calendarWeek(rows,'2026-12-19','2026-12-14');
 const before=structuredClone(week.items);
 assert.deepEqual(workloadByDay([...week.items].reverse()),[
  {due:'2026-12-14',count:2,minutes:75,missing:1},
  {due:'2026-12-19',count:1,minutes:0,missing:1},
  {due:'2026-12-20',count:1,minutes:15,missing:0},
 ]);
 assert.deepEqual(week.items,before);
 assert.deepEqual(workloadByDay([]),[]);
});
