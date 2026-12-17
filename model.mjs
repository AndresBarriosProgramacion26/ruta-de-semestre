export const key='ruta-de-semestre.v1';
export const localDay=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const status=(task,today=localDay())=>task.done?'done':task.due<today?'overdue':'pending';
export const priorityLabels={high:'Alta',normal:'Normal',low:'Baja'};
const priorityRank={high:0,normal:1,low:2};
export const priorityOf=task=>typeof task.priority==='string'&&Object.hasOwn(priorityRank,task.priority)?task.priority:'normal';
const priorityDiff=(a,b)=>priorityRank[priorityOf(a)]-priorityRank[priorityOf(b)];
const dueDiff=(a,b)=>a.due.localeCompare(b.due);
const taskOrder=order=>(a,b)=>Number(a.done)-Number(b.done)||(a.done?dueDiff(a,b):order==='priority'?priorityDiff(a,b)||dueDiff(a,b):dueDiff(a,b)||priorityDiff(a,b));
export function validate({title,course,due,priority}){
 return (priority===undefined||(typeof priority==='string'&&Object.hasOwn(priorityRank,priority)))&&typeof title==='string'&&title.trim().length>0&&title.trim().length<=100&&typeof course==='string'&&course.trim().length>0&&course.trim().length<=60&&typeof due==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(due)&&!Number.isNaN(Date.parse(due))&&new Date(due).toISOString().slice(0,10)===due;
}
export function decode(raw){
 const list=JSON.parse(raw??'[]');if(!Array.isArray(list)||!list.every(x=>x&&typeof x.id==='string'&&typeof x.done==='boolean'&&validate({...x,priority:priorityOf(x)}))||new Set(list.map(x=>x.id)).size!==list.length)throw Error('Datos locales inválidos');return list.map(task=>task.priority===undefined||task.priority===priorityOf(task)?task:{...task,priority:'normal'});
}
const courseCollator=new Intl.Collator('es-CO');
export function courses(tasks){return [...new Set(tasks.map(x=>x.course))].sort(courseCollator.compare);}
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
