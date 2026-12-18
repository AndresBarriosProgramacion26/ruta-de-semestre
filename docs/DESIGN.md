# Ruta de Semestre: diseño
Encabezado → próxima entrega → resumen → registro y lista → muestra. En móvil, el formulario se sitúa sobre la lista. **Guardar entrega** es la acción primaria del formulario; editar, completar y cargar ejemplo son secundarias. Sin tareas, la lista explica cómo empezar; sin resultados, apunta al selector. El foco se restaura al completar y el lector recibe el resultado. Tinta #251d39, fondo #fbf6ed y violeta #553482. Referencia: [botones de GOV.UK](https://design-system.service.gov.uk/components/button/).

Próximos hitos: probar lector de pantalla en Android y evaluar si una cuadrícula mensual mejora la agenda mensual disponible. Las copias locales, la agenda semanal y la agrupación por curso están disponibles.

**Agenda semanal (disponible):** selector nativo «Vista», al lado de Estado; en móvil, los dos selectores quedan en una línea bajo el título. La agenda muestra Vencidas → semanas (lunes a domingo, identifica «Esta semana») → Completadas; cada grupo tiene encabezado y no aparecen grupos vacíos. Lista sigue siendo la vista inicial, y los filtros, los botones y el retorno de foco funcionan en ambas vistas. Las fechas del calendario se tratan como días civiles, no como horas UTC de entrega.

**Exportación iCalendar:** acción secundaria en la agenda. La etiqueta explica el alcance; el resumen muestra las fechas y el total antes de descargar. Si no hay entregas pendientes sin vencer, no se crea un archivo vacío. No se solicitan permisos ni se envían datos. La copia se importa manualmente y no sincroniza cambios. Fechas de día completo y contenido UTF-8 según [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545).

**Prioridad:** alta/normal/baja en el formulario, visible como texto en cada entrega. Orden por fecha (desempate por prioridad) o por prioridad (desempate por fecha) para tareas abiertas. Las semanas conservan su orden y el cambio solo reorganiza sus elementos. Las tareas completadas conservan el orden anterior, la próxima entrega sigue guiada por la fecha, y el calendario exportado no cambia. No se altera la clave de almacenamiento ni se migran las fechas.

**Filtro por curso:** se construye con cursos de la lista local, sin duplicar nombres exactos. Se combina con Estado, Orden y Vista; la agenda conserva sus grupos. No cambia las métricas globales, la próxima entrega ni el alcance de iCalendar. Al guardar o cargar ejemplos, vuelve a mostrar todos los cursos.

### Copias y restauración
- El detalle desplegable mantiene la operación de respaldo fuera del flujo de edición y conserva el verde/rojo de estado de entregas.
- El JSON incluye solo campos de entrega y versión del formato. Antes de reemplazar la lista, se validan formato, fechas, estados, prioridades e IDs únicos.
- La selección del archivo no cambia datos. La confirmación explica que reemplaza, no combina, y el enfoque vuelve a un control visible después de cancelar o guardar.
- Si falla la escritura o cambió el almacenamiento desde otra pestaña, la restauración no reemplaza la lista. No hay sincronización entre dispositivos.

**Vista por curso:** presenta cursos como encabezados de nivel 3 y entregas como nivel 4. El encabezado incluye un conteo de las entregas visibles en cada curso. Conserva filtros, orden dentro del curso y acciones de teclado. El calendario sigue separado en la agenda, y esta vista no modifica fechas, respaldo ni almacenamiento.

**Vista mensual:** muestra solo los días con entregas para evitar una cuadrícula estrecha en móvil. Las fechas ordenan los encabezados; el orden seleccionado rige dentro de cada día. Los botones nativos conservan el foco al navegar y la región de estado anuncia el nuevo mes. Meses vacíos sugieren cambiar el mes o los filtros. El mes visible empieza en el mes local, no se guarda y no altera el resumen, el respaldo ni la exportación semanal.

**Búsqueda local:** control nativo con etiqueta junto a los filtros. El botón «Limpiar búsqueda» devuelve el foco al campo y la región de estado comunica el conteo. Las palabras deben aparecer en el título o curso combinados. Conserva la ñ y no escribe en el almacenamiento ni cambia la exportación.

**Desglose semanal por curso:** Agenda semanal → fecha de la semana → detalle plegable accesible por teclado, después del total. Agrupa solo entregas pendientes sin vencer, distingue tareas sin estimar y ordena los cursos alfabéticamente. Sin pendientes, se oculta el detalle; no cambia almacenamiento, filtros ni .ics.

**Navegación semanal del panel:** botones anterior, siguiente y volver a esta semana, agrupados después del campo de fecha con ajuste en móvil. Conservan el día de la semana al avanzar o retroceder; volver usa la fecha civil local. El resumen existente anuncia la selección sin duplicar avisos. El botón mantiene foco salvo en un límite del calendario, donde pasa a Volver. No cambia la agenda ni el almacenamiento.

**Carga por día:** debajo de la carga por curso, un panel plegable agrupa la semana de exportación por fechas civiles, en orden. Muestra pendientes y estimaciones faltantes por día, sin filas vacías. Al elegir una semana sin entregas, oculta ambos paneles y devuelve el foco al selector si estaba dentro. La lista y el archivo iCalendar no cambian.
