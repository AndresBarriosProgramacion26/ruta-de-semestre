import test from 'node:test';
import assert from 'node:assert/strict';
import {backupLimit, createBackup,parseBackup} from '../backup.mjs';

const task={id:'1',title:'Proyecto & diseño',course:'Programación',due:'2028-02-29',done:true,priority:'high'};
const wrapper=tasks=>JSON.stringify({format:'ruta-de-semestre',version:1,tasks});
test('copia versionada sin campos adicionales, conserva Unicode y prioridad',()=>{
 const raw=createBackup([{...task,extra:'no exportar'}]);
 assert.equal(JSON.parse(raw).format,'ruta-de-semestre');
 assert.equal(JSON.parse(raw).version,1);
 assert.deepEqual(parseBackup(raw),[task]);
 assert.deepEqual(parseBackup(createBackup([])),[]);
});
test('solo acepta copias compatibles y entregas completas y únicas',()=>{
 assert.throws(()=>parseBackup('{'),/JSON/);
 assert.throws(()=>parseBackup(JSON.stringify({format:'ruta-de-semestre',version:2,tasks:[]})),/compatible/i);
 assert.throws(()=>parseBackup(JSON.stringify([task])),/compatible/i);
 for(const rows of [[task,task],[null],[{...task,id:' '}],[{...task,done:'true'}],[{...task,due:'2027-02-29'}],[{...task,priority:'rara'}]]){
  assert.throws(()=>parseBackup(wrapper(rows)),/inválidas|repetidos/);
 }
});
test('normaliza prioridad ausente y no restaura campos extras',()=>{
 const {priority,...legacy}=task;
 assert.deepEqual(parseBackup(wrapper([{...legacy,extra:'peligro'}])),[{...legacy,priority:'normal'}]);
});
test('el límite se mide en bytes, no caracteres',()=>{
 assert.throws(()=>parseBackup('é'.repeat(backupLimit/2+1)),/2 MB/);
});
