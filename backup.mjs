import {priorityOf, validate} from './model.mjs';

const format='ruta-de-semestre';
export const backupLimit=2*1024*1024;
const taskData=({id,title,course,due,done,priority,estimate})=>({id,title,course,due,done,priority,...(estimate===undefined?{}:{estimate})});
const byteSize=text=>new TextEncoder().encode(text).byteLength;
export function createBackup(tasks){
 const safe=tasks.map(t=>taskData({...t,priority:priorityOf(t)}));
 const text=JSON.stringify({format,version:1,tasks:safe},null,2)+'\n';
 if(byteSize(text)>backupLimit)throw Error('La copia supera los 2 MB.');
 return text;
}
export function parseBackup(text){
 if(typeof text!=='string'||byteSize(text)>backupLimit)throw Error('La copia supera los 2 MB.');
 let data;
 try{data=JSON.parse(text);}catch{throw Error('El archivo no es un JSON válido.');}
 if(data?.format!==format||data.version!==1||!Array.isArray(data.tasks))throw Error('Esta copia no tiene un formato compatible con Ruta de Semestre.');
 const ids=new Set();
 return data.tasks.map(t=>{
  if(!t||typeof t.id!=='string'||!t.id.trim()||typeof t.done!=='boolean'||!validate(t)||ids.has(t.id))throw Error('La copia contiene entregas inválidas o identificadores repetidos.');
  ids.add(t.id);
  return taskData({...t,priority:priorityOf(t)});
 });
}
