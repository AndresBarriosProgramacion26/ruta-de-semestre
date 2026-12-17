import test from 'node:test';
import assert from 'node:assert/strict';
import {groupByMonthDay,shiftMonth,view} from '../model.mjs';

test('civil months cross year boundaries and reject invalid navigation',()=>{
 assert.equal(shiftMonth('2026-12',1),'2027-01');
 assert.equal(shiftMonth('2027-01',-1),'2026-12');
 assert.equal(shiftMonth('0001-01',-1),'0000-12');
 assert.equal(shiftMonth('0000-01',-1),null);
 assert.equal(shiftMonth('9999-12',1),null);
 assert.equal(shiftMonth('2026-13',0),null);
 assert.equal(shiftMonth('2026-12',0.5),null);
});
test('month groups are chronological and keep prefiltered ordering within each day',()=>{
 const tasks=[
  {id:'jan',course:'A',due:'2027-01-01',priority:'high',done:false},
  {id:'late-month',course:'A',due:'2026-12-31',priority:'high',done:false},
  {id:'low',course:'A',due:'2026-12-01',priority:'low',done:false},
  {id:'high',course:'A',due:'2026-12-01',priority:'high',done:false},
  {id:'another-course',course:'B',due:'2026-12-01',priority:'high',done:false},
  {id:'done',course:'A',due:'2026-12-15',priority:'normal',done:true},
 ];
 const before=JSON.stringify(tasks);
 const groups=groupByMonthDay(view(tasks,'pending','2026-12-16','priority','A'),'2026-12');
 assert.deepEqual(groups.map(x=>[x.day,x.items.map(t=>t.id)]),[
  ['2026-12-01',['high','low']],['2026-12-31',['late-month']],
 ]);
 assert.deepEqual(groupByMonthDay(tasks,'2027-02'),[]);
 assert.deepEqual(groupByMonthDay(tasks,'2026-00'),[]);
 assert.equal(JSON.stringify(tasks),before);
});
