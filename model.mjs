export const key='ruta-de-semestre.v1';
export const localDay=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const status=(task,today=localDay())=>task.done?'done':task.due<today?'overdue':'pending';
export function validate({title,course,due}){
 return typeof title==='string'&&title.trim().length>0&&title.trim().length<=100&&typeof course==='string'&&course.trim().length>0&&course.trim().length<=60&&typeof due==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(due)&&!Number.isNaN(Date.parse(due))&&new Date(due).toISOString().slice(0,10)===due;
}
export function decode(raw){
 const list=JSON.parse(raw??'[]');if(!Array.isArray(list)||!list.every(x=>x&&typeof x.id==='string'&&typeof x.done==='boolean'&&validate(x))||new Set(list.map(x=>x.id)).size!==list.length)throw Error('Datos locales inválidos');return list;
}
export function view(tasks,filter='all',today=localDay()){return tasks.filter(x=>filter==='all'||(filter==='pending'?!x.done:status(x,today)===filter)).sort((a,b)=>Number(a.done)-Number(b.done)||a.due.localeCompare(b.due));}
export function demo(now=new Date()){return [['Mapa de conceptos','Ingeniería de software',-2,false],['Práctica de funciones','Programación',2,false],['Lectura de la unidad 2','Matemáticas',5,false],['Presentación del curso','Fundamentos',-4,true]].map(([title,course,offset,done],i)=>{const date=new Date(now);date.setDate(date.getDate()+offset);return {id:`demo-${i}`,title,course,due:localDay(date),done};});}
