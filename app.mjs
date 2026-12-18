import {calendarWeek,calendarText,shiftCalendarDay} from './calendar.mjs';
import {backupLimit,createBackup,parseBackup} from './backup.mjs';
import {key,localDay,status,validate,decode,view,demo,agenda,priorityOf,priorityLabels,courses,groupByCourse,shiftMonth,groupByMonthDay,searchTasks,formatMinutes,workload,workloadByCourse,workloadByDay} from './model.mjs';
const e=id=>document.getElementById(id), fields=['title','course','due','priority'], states={pending:'Pendiente',overdue:'Vencida',done:'Completada'};
let tasks=[],editing=null,stored=null,restoreCandidate=null,backupRead=0,shownMonth=localDay().slice(0,7);
try{stored=localStorage.getItem(key);tasks=decode(stored);}catch{e('storage-warning').hidden=false;}
function clearRestore(){
 backupRead++;restoreCandidate=null;e('backup-confirm').hidden=true;e('backup-file').value='';
}
function persist(){
 if(restoreCandidate||e('backup-file').value){
  clearRestore();e('backup-status').textContent='La lista cambió. Selecciona la copia de nuevo para revisarla.';
 }
 try{const raw=JSON.stringify(tasks);localStorage.setItem(key,raw);stored=raw;}catch{e('storage-warning').hidden=false;}
}
function node(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
const dayFormat=new Intl.DateTimeFormat('es-CO',{dateStyle:'medium',timeZone:'UTC'});
const workloadDayFormat=new Intl.DateTimeFormat('es-CO',{weekday:'long',day:'numeric',month:'short',timeZone:'UTC'});
const monthFormat=new Intl.DateTimeFormat('es-CO',{month:'long',year:'numeric',timeZone:'UTC'});
function date(value){return dayFormat.format(new Date(value+'T12:00:00Z'));}
function renderMonth(){
 e('month-title').textContent=monthFormat.format(new Date(shownMonth+'-01T12:00:00Z'));
 e('month-prev').disabled=shiftMonth(shownMonth,-1)===null;
 e('month-next').disabled=shiftMonth(shownMonth,1)===null;
}
function reset(){editing=null;e('task-form').reset();e('form-title').textContent='Nueva entrega';e('save').textContent='Guardar entrega';e('cancel').hidden=true;e('error').textContent='';}
function edit(t){editing=t.id;for(const f of fields)e(f).value=f==='priority'?priorityOf(t):t[f];e('estimate').value=t.estimate??'';e('form-title').textContent='Editar entrega';e('save').textContent='Guardar cambios';e('cancel').hidden=false;e('title').focus();}
function renderWorkloadBreakdown(panelId,listId,rows,label){
 const panel=e(panelId);
 if(!rows.length&&panel.contains(document.activeElement))e('calendar-day').focus();
 panel.hidden=!rows.length;
 e(listId).replaceChildren(...rows.map(row=>{
  const {count,minutes,missing}=row, item=node('li');
  item.append(node('strong',label(row)+' · '),node('span',`${count} ${count===1?'pendiente':'pendientes'} · ${minutes?formatMinutes(minutes):'sin estimación'}${missing?` · ${missing} sin estimar`:''}`));
  return item;
 }));
}
function renderCalendar(today=localDay()){
 const selected=e('calendar-day').value,anchor=selected||today;
 for(const [id,offset] of [['week-prev',-1],['week-next',1]])e(id).disabled=shiftCalendarDay(anchor,offset)===null;
 const week=calendarWeek(tasks,selected,today),count=week?.items.length??0;
 const {minutes,missing}=workload(week?.items??[]);
 e('calendar-workload').textContent=count?`Trabajo estimado: ${minutes?formatMinutes(minutes):'sin estimación'}${missing?` · ${missing} sin estimar`:''}.`:'';
 const items=week?.items??[];
 renderWorkloadBreakdown('course-workload','course-workload-list',workloadByCourse(items),row=>row.name);
 renderWorkloadBreakdown('day-workload','day-workload-list',workloadByDay(items),row=>workloadDayFormat.format(new Date(row.due+'T12:00:00Z')));
 e('calendar-export').disabled=!count;
 e('calendar-summary').textContent=week?`${date(week.start)} a ${date(week.end)} · ${count===1?'1 entrega pendiente':`${count} entregas pendientes`}`:'Selecciona un día para elegir la semana.';
}
function renderCourses(){
 const select=e('course-filter'), list=courses(tasks), selected=select.value;
 if(select.options.length!==list.length+1||list.some((course,index)=>select.options[index+1].value!==course)){
  const all=node('option','Todos los cursos');all.value='';
  select.replaceChildren(all,...list.map(course=>{const option=node('option',course);option.value=course;return option;}));
 }
 select.value=list.includes(selected)?selected:'';
 return select.value;
}
function render(){
 const today=localDay(), order=e('sort-order').value,course=renderCourses(),query=e('search-tasks').value.trim(),matched=searchTasks(tasks,query),current=view(matched,e('filter').value,today,order,course), active=view(tasks,'pending',today);
 const mode=e('view').value,calendar=e('calendar-title').closest('section');calendar.hidden=mode!=='agenda';if(!calendar.hidden)renderCalendar(today);
 e('month-picker').hidden=mode!=='month';if(mode==='month')renderMonth();
 e('pending').textContent=active.length;e('late').textContent=tasks.filter(x=>status(x,today)==='overdue').length;e('done').textContent=tasks.length-active.length;
 e('next-title').textContent=active[0]?.title??'Tu lista está al día.';e('next-meta').textContent=active.length?`${active[0].course} · ${date(active[0].due)}`:'Añade una entrega para empezar.';
 const groups=mode==='agenda'?agenda(matched,e('filter').value,today,order,course):mode==='courses'?groupByCourse(current):mode==='month'?groupByMonthDay(current,shownMonth):[{items:current}];
 e('items').replaceChildren();e('empty').hidden=groups.some(group=>group.items.length);
 const displayed=groups.reduce((sum,group)=>sum+group.items.length,0);
 e('clear-search').disabled=!e('search-tasks').value;
 const searchStatus=query?(displayed===1?'Una entrega coincide.':displayed+' entregas coinciden.'):'';
 if(e('search-status').textContent!==searchStatus)e('search-status').textContent=searchStatus;
 e('empty').textContent=!tasks.length?'Añade una entrega o carga ejemplos.':query?'No hay entregas visibles con esa búsqueda. Cambia la búsqueda o los filtros.':mode==='month'?'No hay entregas visibles este mes. Cambia el mes, el estado o el curso.':'No hay entregas con estos filtros. Cambia el estado o el curso.';
 for(const group of groups){
  if(!group.items.length)continue;
  if(mode!=='list'){
   const label=mode==='month'?date(group.day):mode==='courses'?`${group.name} · ${group.items.length===1?'1 entrega':group.items.length+' entregas'}`:group.key==='overdue'?'Vencidas':group.key==='done'?'Completadas': (group.current?'Esta semana · ':'Semana · ')+date(group.start)+' a '+date(group.end);
   e('items').append(node('h3',label,'agenda-heading'));
  }
  const list=node('ul');list.setAttribute('role','list');e('items').append(list);
  for(const t of group.items){
  const st=status(t,today),li=node('li'),copy=node('div'),actions=node('div',null,'actions');
  copy.append(node('span',states[st],'badge '+st),node(mode==='list'?'h3':'h4',t.title,'task-title'),node('p',`${t.course} · ${date(t.due)} · Prioridad ${priorityLabels[priorityOf(t)].toLowerCase()}${t.estimate===undefined?'':' · ' + formatMinutes(t.estimate)}`));li.append(copy,actions);
  for(const [label,action] of [[t.done?'Reabrir':'Completar',()=>{t.done=!t.done;persist();render();(e('items').querySelector(`[data-token="${CSS.escape(t.id)}"]`)??e('filter')).focus();e('announce').textContent=t.done?'Entrega completada.':'Entrega reabierta.';}],['Editar',()=>edit(t)]]){
   const b=node('button',label,'secondary');b.type='button';b.setAttribute('aria-label',`${label} ${t.title}`);if(label!=='Editar')b.dataset.token=t.id;b.addEventListener('click',action);actions.append(b);
  }list.append(li);
  }
 }
}
e('task-form').addEventListener('submit',event=>{event.preventDefault();const data=Object.fromEntries(fields.map(x=>[x,e(x).value.trim()]));const estimate=e('estimate').value;if(estimate!=='')data.estimate=e('estimate').valueAsNumber;if(!validate(data)){e('error').textContent='Revisa el título, el curso, la fecha, la prioridad y los minutos estimados.';return;}
 const old=tasks.find(t=>t.id===editing);if(old){Object.assign(old,data);if(estimate==='')delete old.estimate;}else tasks.push({...data,id:crypto.randomUUID?.()??`${Date.now()}-${Math.random()}`,done:false});
 if(e('view').value==='month')shownMonth=data.due.slice(0,7);
 persist();reset();e('filter').value='all';e('course-filter').value='';e('search-tasks').value='';render();e('title').focus();e('announce').textContent=old?'Cambios guardados.':'Entrega añadida.';
});
for(const id of ['hero-add','cancel'])e(id).addEventListener('click',()=>{reset();e('title').focus();});
e('filter').addEventListener('change',render);
e('search-tasks').addEventListener('input',render);
e('clear-search').addEventListener('click',()=>{e('search-tasks').value='';e('search-tasks').focus();render();e('announce').textContent='Búsqueda limpiada.';});
e('course-filter').addEventListener('change',()=>{const value=e('course-filter').value;render();e('announce').textContent=value?`Mostrando entregas de ${value}.`:'Mostrando todos los cursos.';});
e('sort-order').addEventListener('change',()=>{render();e('announce').textContent=e('sort-order').value==='priority'?'Orden por prioridad y fecha.':'Orden por fecha y prioridad.';});
e('view').addEventListener('change',()=>{
 render();e('announce').textContent={agenda:'Agenda semanal activa.',courses:'Vista agrupada por curso activa.',month:`Vista mensual: ${e('month-title').textContent}.`,list:'Vista de lista activa.'}[e('view').value];
});
for(const [id,offset] of [['month-prev',-1],['month-next',1],['month-now',0]])e(id).addEventListener('click',()=>{
 const next=offset?shiftMonth(shownMonth,offset):localDay().slice(0,7);
 if(next===null)return;
 shownMonth=next;render();if(e(id).disabled)e('month-now').focus();
 e('announce').textContent=`Mostrando ${e('month-title').textContent}.`;
});
e('demo').addEventListener('click',()=>{const used=new Set(tasks.map(x=>x.id)), examples=demo().filter(x=>!used.has(x.id));tasks.push(...examples);shownMonth=localDay().slice(0,7);persist();e('filter').value='all';e('course-filter').value='';e('search-tasks').value='';render();e('announce').textContent=examples.length?'Ejemplos añadidos.':'Los ejemplos ya están en la lista.';e('entregas').focus();});
e('calendar-day').value=localDay();
e('calendar-day').addEventListener('change',()=>renderCalendar());
for(const [id,offset] of [['week-prev',-1],['week-next',1],['week-now',0]])e(id).addEventListener('click',()=>{
 const input=e('calendar-day'),today=localDay();
 const next=offset?shiftCalendarDay(input.value||today,offset):today;
 if(next===null)return;
 input.value=next;renderCalendar(today);
 if(e(id).disabled)e('week-now').focus();
});
e('calendar-export').addEventListener('click',()=>{
 const week=calendarWeek(tasks,e('calendar-day').value);
 if(!week?.items.length){renderCalendar();return;}
 const url=URL.createObjectURL(new Blob([calendarText(week.items)],{type:'text/calendar;charset=utf-8'}));
 const link=node('a');link.href=url;link.download=`ruta-de-semestre-${week.start}.ics`;
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 e('announce').textContent='Archivo de calendario preparado para descargar.';
});
e('backup-download').addEventListener('click',()=>{
 try{
  const url=URL.createObjectURL(new Blob([createBackup(tasks)],{type:'application/json;charset=utf-8'}));
  const link=node('a');link.href=url;link.download=`ruta-de-semestre-respaldo-${localDay()}.json`;
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  e('backup-status').textContent='Copia preparada. Contiene los títulos, cursos y fechas de todas tus entregas.';
 }catch(error){e('backup-status').textContent=error.message;}
});
e('backup-file').addEventListener('change',async()=>{
 const file=e('backup-file').files[0],request=++backupRead;
 restoreCandidate=null;e('backup-confirm').hidden=true;
 e('backup-status').textContent=file?'Validando copia…':'';
 if(!file)return;
 try{
  if(file.size>backupLimit)throw Error('La copia supera los 2 MB.');
  const incoming=parseBackup(await file.text());
  if(request!==backupRead)return;
  restoreCandidate=incoming;
  e('backup-status').textContent=`La copia tiene ${incoming.length} entregas. Al confirmar, reemplazarás las ${tasks.length} entregas actuales.`;
  e('backup-confirm').hidden=false;
 }catch(error){
  if(request!==backupRead)return;
  clearRestore();e('backup-status').textContent=`${error.message} No se cambió tu lista.`;
 }
});
e('backup-cancel').addEventListener('click',()=>{
 clearRestore();e('backup-status').textContent='Restauración cancelada. Tu lista no cambió.';e('backup-file').focus();
});
e('backup-restore').addEventListener('click',()=>{
 if(restoreCandidate===null)return;
 try{
  if(localStorage.getItem(key)!==stored){
   clearRestore();e('backup-status').textContent='Hay cambios guardados en otra pestaña. Recarga antes de restaurar.';e('backup-file').focus();return;
  }
  const raw=JSON.stringify(restoreCandidate);
  localStorage.setItem(key,raw);stored=raw;tasks=restoreCandidate;
 }catch{
  clearRestore();e('backup-status').textContent='No se pudo guardar la copia. Tu lista no cambió.';e('backup-file').focus();return;
 }
 clearRestore();reset();e('filter').value='all';e('course-filter').value='';e('search-tasks').value='';render();
 e('storage-warning').hidden=true;
 e('backup-status').textContent=tasks.length===1?'Copia restaurada: 1 entrega.':`Copia restaurada: ${tasks.length} entregas.`;e('backup-download').focus();
});
window.addEventListener('focus',render);render();
