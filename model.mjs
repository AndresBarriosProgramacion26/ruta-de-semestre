export const key='ruta-de-semestre.v1';
export const localDay=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const status=(task,today=localDay())=>task.done?'done':task.due<today?'overdue':'pending';
export const priorityLabels={high:'Alta',normal:'Normal',low:'Baja'};
const priorityRank={high:0,normal:1,low:2};
export const priorityOf=task=>typeof task.priority==='string'&&Object.hasOwn(priorityRank,task.priority)?task.priority:'normal';
const priorityDiff=(a,b)=>priorityRank[priorityOf(a)]-priorityRank[priorityOf(b)];
const dueDiff=(a,b)=>a.due.localeCompare(b.due);
const taskOrder=order=>(a,b)=>Number(a.done)-Number(b.done)||(a.done?dueDiff(a,b):order==='priority'?priorityDiff(a,b)||dueDiff(a,b):dueDiff(a,b)||priorityDiff(a,b));
export function formatMinutes(minutes){
 const hours=Math.floor(minutes/60),rest=minutes%60;
 return hours?(rest?`${hours} h ${rest} min`:`${hours} h`):`${rest} min`;
}
export function workload(tasks){
 let minutes=0,missing=0;
 for(const task of tasks){
  if(task.estimate===undefined)missing++;else minutes+=task.estimate;
 }
 return {minutes,missing};
}
export function validate({title,course,due,priority,estimate}){
 return (estimate===undefined||(Number.isInteger(estimate)&&estimate>=1&&estimate<=1440))&&(priority===undefined||(typeof priority==='string'&&Object.hasOwn(priorityRank,priority)))&&typeof title==='string'&&title.trim().length>0&&title.trim().length<=100&&typeof course==='string'&&course.trim().length>0&&course.trim().length<=60&&typeof due==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(due)&&!Number.isNaN(Date.parse(due))&&new Date(due).toISOString().slice(0,10)===due;
}
export function decode(raw){
 const list=JSON.parse(raw??'[]');if(!Array.isArray(list)||!list.every(x=>x&&typeof x.id==='string'&&typeof x.done==='boolean'&&validate({...x,priority:priorityOf(x)}))||new Set(list.map(x=>x.id)).size!==list.length)throw Error('Datos locales inválidos');return list.map(task=>task.priority===undefined||task.priority===priorityOf(task)?task:{...task,priority:'normal'});
}
const courseCollator=new Intl.Collator('es-CO');
export function courses(tasks){return [...new Set(tasks.map(x=>x.course))].sort(courseCollator.compare);}
export function workloadByCourse(items){
 return groupByCourse(items).map(({name,items:courseItems})=>({name,count:courseItems.length,...workload(courseItems)}));
}
// Use civil date keys so ordering does not depend on the device's time zone.
export function workloadByDay(items){
 const byDay=new Map();
 for(const task of items){
  if(!byDay.has(task.due))byDay.set(task.due,[]);
  byDay.get(task.due).push(task);
 }
 return [...byDay].sort(([a],[b])=>a<b?-1:a>b?1:0)
  .map(([due,dayItems])=>({due,count:dayItems.length,...workload(dayItems)}));
}
const searchKey=value=>value.normalize('NFD').toLowerCase().replace(/([aeiou])\u0301/g,'$1').replace(/u\u0308/g,'u').normalize('NFC');
export function searchTasks(tasks,query=''){
 const words=searchKey(query).split(/\s+/u).filter(Boolean);
 return words.length?tasks.filter(({title,course})=>{
  const text=searchKey(title+' '+course);
  return words.every(word=>text.includes(word));
 }):tasks;
}
export function view(tasks,filter='all',today=localDay(),order='date',course=''){return tasks.filter(x=>(!course||x.course===course)&&(filter==='all'||(filter==='pending'?!x.done:status(x,today)===filter))).sort(taskOrder(order));}
// The caller supplies the filtered and ordered items; grouping preserves that order.
export function groupByCourse(items){
 const groups=new Map();
 for(const task of items){
  if(!groups.has(task.course))groups.set(task.course,[]);
  groups.get(task.course).push(task);
 }
 return [...groups].sort(([a],[b])=>courseCollator.compare(a,b)).map(([name,items])=>({name,items}));
}
export function demo(now=new Date()){return [['Mapa de conceptos','Ingeniería de software',-2,false],['Práctica de funciones','Programación',2,false],['Lectura de la unidad 2','Matemáticas',5,false],['Presentación del curso','Fundamentos',-4,true]].map(([title,course,offset,done],i)=>{const date=new Date(now);date.setDate(date.getDate()+offset);return {id:`demo-${i}`,title,course,due:localDay(date),done};});}
const isoDay=d=>d.toISOString().slice(0,10);
function monday(day) {
 const d=new Date(day+'T00:00:00Z');
 d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));
 return isoDay(d);
}
export function agenda(tasks,filter='all',today=localDay(),order='date',course=''){
 const overdue=[],done=[],weeks=new Map(),thisWeek=monday(today);
 for(const task of view(tasks,filter,today,order,course)){
  if(task.done){done.push(task);continue;}
  if(task.due<today){overdue.push(task);continue;}
  const start=monday(task.due),within=weeks.get(start)??[];
  within.push(task);weeks.set(start,within);
 }
 const buckets=Array.from(weeks).sort(([a],[b])=>a.localeCompare(b)).map(([start,items])=>{
  const end=new Date(start+'T00:00:00Z');end.setUTCDate(end.getUTCDate()+6);
  return {key:start,start,end:isoDay(end),current:start===thisWeek,items:items.sort(taskOrder(order))};
 });
 if(overdue.length)buckets.unshift({key:'overdue',items:overdue.sort(taskOrder(order))});
 if(done.length)buckets.push({key:'done',items:done.slice().reverse()});
 return buckets;
}

// Month navigation uses civil year/month values, independent of offsets and DST.
export function shiftMonth(month, offset){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!Number.isInteger(offset))return null;
 const [year,value]=month.split('-').map(Number),index=year*12+value-1+offset;
 if(index<0||index>=10000*12)return null;
 return `${String(Math.floor(index/12)).padStart(4,'0')}-${String(index%12+1).padStart(2,'0')}`;
}
export function groupByMonthDay(items,month){
 if(shiftMonth(month,0)===null)return [];
 const days=new Map();
 for(const task of items){
  if(task.due.slice(0,7)!==month)continue;
  if(!days.has(task.due))days.set(task.due,[]);
  days.get(task.due).push(task);
 }
 return [...days].sort(([a],[b])=>a.localeCompare(b)).map(([day,items])=>({day,items}));
}
