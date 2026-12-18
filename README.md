# Ruta de Semestre
Planeador independiente de entregas por curso. Permite añadir, editar, completar y reabrir una entrega y filtrar por estado. No está afiliado a la UNAD; la muestra es ficticia y el almacenamiento no se sincroniza.

- Ejecuta `python3 -m http.server 8000 --bind 127.0.0.1` y abre `http://127.0.0.1:8000`.
- Pruebas del modelo: `node --test`. Para probar el flujo real con Python y Playwright: `python tests/smoke.py` (Chromium instalado o ruta en `CHROMIUM_PATH`).
- [Mapa de diseño y evolución](docs/DESIGN.md).

**Agenda semanal:** cambia **Vista → Agenda semanal** para separar las entregas vencidas, las de cada semana (lunes a domingo) y las completadas. Puedes combinarla con cualquier filtro; no modifica las fechas ni el almacenamiento.

**Exportar al calendario:** en **Agenda semanal**, elige cualquier día de la semana y pulsa **Descargar .ics**. Se incluyen solo las entregas pendientes sin vencer de esa semana, sin importar el filtro visual. Son eventos de día completo. Importa el archivo en tu calendario: es una copia local, no una sincronización automática.

**Carga semanal:** asigna entre 1 y 1440 minutos estimados por entrega. En **Agenda semanal**, el selector de fecha suma solo las entregas pendientes sin vencer en esa semana e indica cuántas no tienen estimación. Las estimaciones se guardan en la copia JSON; no alteran los eventos .ics.

**Prioridades:** al crear o editar una entrega, marca Alta, Normal o Baja. En **Orden**, puedes dejar la fecha primero o mostrar primero las entregas más prioritarias y, entre ellas, las más próximas. La agenda conserva el orden de las semanas y separa vencidas y completadas; la exportación .ics conserva sus fechas. Las entregas guardadas antes de esta función se muestran con prioridad Normal.

**Filtro por curso:** combina «Curso de la lista» con Estado y Orden en la lista o la agenda. El resumen, la próxima entrega y el archivo de calendario siguen incluyendo todos los cursos. Al guardar una entrega o cargar ejemplos, se restablecen los filtros para que puedas ver el cambio.

**Copias y restauración:** descarga un JSON versionado con todas tus entregas, incluidas las completadas y las ocultas por los filtros. Para restaurar, abre **Copias y restauración**, selecciona el archivo y revisa el conteo antes de pulsar **Reemplazar mis entregas**. El archivo no se sube a ningún servidor; conserva una copia aparte si quieres mantener tu lista actual. Los JSON inválidos, incompatibles o de más de 2 MB no cambian la lista.

**Vista por curso:** selecciona **Vista → Por curso** para ver las entregas agrupadas por curso, con conteo de las visibles. Los cursos se ordenan alfabéticamente y las entregas de cada curso respetan los filtros y el orden elegidos. El resumen y la próxima entrega se calculan sobre la lista completa; la exportación .ics sigue en Agenda semanal.

**Vista mensual:** elige **Vista → Mes** para ver las entregas del mes ordenadas por día. Usa **Mes anterior**, **Mes siguiente** o **Volver a este mes**. Puedes filtrar y editar como en la lista; al guardar, se muestra el mes de la fecha elegida. Navegar entre meses no modifica las entregas y no cambia la exportación semanal.

**Buscar una entrega:** escribe palabras del título o el curso, sin importar mayúsculas ni acentos vocálicos. La búsqueda se combina con los filtros y funciona en las cuatro vistas. No cambia el resumen, la copia JSON ni el calendario.

**Trabajo por día:** abre **Trabajo de esta semana por día** en la agenda para comparar cuántas entregas pendientes y minutos estimados tienes en cada fecha. Solo aparecen días con entregas pendientes sin vencer; el resumen no cambia al filtrar la lista ni modifica la descarga .ics.

**Trabajo por curso:** en la agenda semanal, abre **Trabajo de esta semana por curso** para ver los minutos estimados, el número de pendientes y los que aún no has estimado. El resumen respeta la semana seleccionada, no los filtros de la lista, y el archivo .ics no cambia.

**Navegar por semanas:** en el panel de exportación de la Agenda semanal, usa **Semana anterior**, **Semana siguiente** o **Volver a esta semana**. Cambian solo la semana del resumen de trabajo y del archivo .ics; no reorganizan la lista ni guardan cambios.
