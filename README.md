# Ruta de Semestre
Planeador independiente de entregas por curso. Permite añadir, editar, completar y reabrir una entrega y filtrar por estado. No está afiliado a la UNAD; la muestra es ficticia y el almacenamiento no se sincroniza.

- Ejecuta `python3 -m http.server 8000 --bind 127.0.0.1` y abre `http://127.0.0.1:8000`.
- Pruebas del modelo: `node --test`. Para probar el flujo real con Python y Playwright: `python tests/smoke.py` (Chromium instalado o ruta en `CHROMIUM_PATH`).
- [Mapa de diseño y evolución](docs/DESIGN.md).

**Agenda semanal:** cambia **Vista → Agenda semanal** para separar las entregas vencidas, las de cada semana (lunes a domingo) y las completadas. Puedes combinarla con cualquier filtro; no modifica las fechas ni el almacenamiento.

**Exportar al calendario:** en **Agenda semanal**, elige cualquier día de la semana y pulsa **Descargar .ics**. Se incluyen solo las entregas pendientes sin vencer de esa semana, sin importar el filtro visual. Son eventos de día completo. Importa el archivo en tu calendario: es una copia local, no una sincronización automática.
