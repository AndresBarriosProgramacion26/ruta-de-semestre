"""Browser smoke test for list/agenda and existing local data."""
import json
import os
import re
from contextlib import contextmanager
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


@contextmanager
def serve():
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}"
    finally:
        server.shutdown()
        server.server_close()
        thread.join()


with serve() as url, sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH"),
        args=["--no-sandbox"],
    )
    page = browser.new_page(viewport={"width": 390, "height": 844},
                            timezone_id="America/Bogota")
    page.clock.set_fixed_time(datetime(2026, 12, 17, 0, 15, tzinfo=timezone.utc))
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    export = page.get_by_role("button", name="Descargar .ics")
    expect(export).to_be_hidden()
    page.get_by_label("Vista").select_option("agenda")
    expect(export).to_be_disabled()
    page.get_by_label("Vista").select_option("list")
    page.get_by_role("button", name="Cargar ejemplos ficticios").click()
    expect(page.locator("#items li")).to_have_count(4)
    expect(page.locator("#items").get_by_role("heading", name="Mapa de conceptos")).to_be_visible()
    courses = page.locator("#course-filter")
    vista = page.get_by_label("Vista")
    estado = page.get_by_label("Estado")
    for width in (390, 1280):
        page.set_viewport_size({"width": width, "height": 844})
        vista.focus()
        vista.press("End")
        vista.press("ArrowUp")
        expect(vista).to_have_value("courses")
        expect(vista).to_be_focused()
        expect(export).to_be_hidden()
        expect(page.locator("#items h3")).to_have_text([
            "Fundamentos · 1 entrega", "Ingeniería de software · 1 entrega",
            "Matemáticas · 1 entrega", "Programación · 1 entrega",
        ])
        expect(page.locator("#items h4")).to_have_count(4)
        estado.select_option("done")
        expect(page.locator("#items h3")).to_have_text(["Fundamentos · 1 entrega"])
        expect(page.locator("#pending")).to_have_text("3")
        estado.select_option("all")
        courses.select_option("Programación")
        expect(page.locator("#items h3")).to_have_text(["Programación · 1 entrega"])
        page.get_by_role("button", name="Completar Práctica de funciones").press("Enter")
        reopen=page.get_by_role("button", name="Reabrir Práctica de funciones")
        expect(reopen).to_be_focused()
        reopen.press("Enter")
        expect(page.get_by_role("button",name="Completar Práctica de funciones")).to_be_focused()
        expect(page.locator("#pending")).to_have_text("3")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        courses.select_option("")
        vista.select_option("list")
    page.set_viewport_size({"width":390,"height":844})
    courses.select_option("Programación")
    expect(page.locator("#items li")).to_have_count(1)
    expect(page.locator("#items li").first).to_contain_text("Práctica de funciones")
    expect(page.locator("#pending")).to_have_text("3")
    page.get_by_label("Estado").select_option("done")
    expect(page.locator("#items li")).to_have_count(0)
    expect(page.locator("#empty")).to_contain_text("Cambia el estado o el curso")
    page.get_by_label("Estado").select_option("all")
    page.get_by_label("Vista").select_option("agenda")
    expect(page.get_by_role("heading", name="Vencidas", exact=True)).to_have_count(0)
    courses.select_option("Matemáticas")
    expect(export).to_be_enabled()
    page.get_by_label("Vista").select_option("list")
    courses.select_option("")
    view = page.get_by_label("Vista")
    view.focus()
    view.press("ArrowDown")
    expect(view).to_have_value("agenda")
    expect(page.get_by_role("heading", name="Vencidas", exact=True)).to_be_visible()
    expect(page.get_by_role("heading", name="Completadas", exact=True)).to_be_visible()
    expect(page.get_by_role("heading", name="Esta semana ·", exact=False)).to_be_visible()
    expect(page.get_by_role("heading", name=re.compile(r"^Semana ·"))).to_be_visible()
    expect(export).to_be_enabled()
    with page.expect_download() as download:
        export.press("Enter")
    first = download.value
    assert first.suggested_filename == "ruta-de-semestre-2026-12-14.ics"
    data = first.path().read_bytes()
    assert data.count(b"BEGIN:VEVENT\r\n") == 1
    assert b"DTSTART;VALUE=DATE:20261218\r\n" in data
    assert "Práctica de funciones".encode() in data
    assert b"Mapa de conceptos" not in data
    day = page.get_by_label("Día de la semana a exportar")
    day.fill("2026-12-21")
    expect(page.locator("#calendar-summary")).to_contain_text("1 entrega pendiente")
    with page.expect_download() as download:
        export.click()
    assert download.value.suggested_filename == "ruta-de-semestre-2026-12-21.ics"
    assert b"DTSTART;VALUE=DATE:20261221\r\n" in download.value.path().read_bytes()
    day.fill("2026-12-16")
    page.get_by_label("Estado").select_option("pending")
    expect(page.locator("#items li")).to_have_count(3)
    expect(page.get_by_role("heading", name="Completadas", exact=True)).to_have_count(0)
    page.get_by_role("button", name="Completar Práctica de funciones").press("Enter")
    expect(page.locator("#items li")).to_have_count(2)
    expect(page.get_by_label("Estado")).to_be_focused()
    expect(page.locator("#announce")).to_have_text("Entrega completada.")
    expect(export).to_be_disabled()
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.reload()
    view.select_option("agenda")
    expect(page.get_by_role("button", name="Reabrir Práctica de funciones")).to_be_visible()
    expect(page.locator("#items li")).to_have_count(4)
    page.get_by_label("Vista").select_option("list")
    page.get_by_role("button", name="Editar Lectura de la unidad 2").press("Enter")
    priority = page.get_by_role("combobox",name="Prioridad",exact=True)
    expect(priority).to_have_value("normal")
    priority.select_option("high")
    page.get_by_role("button", name="Guardar cambios").press("Enter")
    order = page.get_by_role("combobox",name="Orden",exact=True)
    expect(page.locator("#items li").first).to_contain_text("Mapa de conceptos")
    order.select_option("priority")
    expect(page.locator("#items li").first).to_contain_text("Lectura de la unidad 2")
    expect(page.locator("#items li").first).to_contain_text("Prioridad alta")
    expect(page.locator("#next-title")).to_have_text("Mapa de conceptos")
    page.get_by_label("Vista").select_option("agenda")
    expect(page.get_by_role("heading", name="Vencidas", exact=True)).to_be_visible()
    page.reload()
    page.get_by_role("button", name="Editar Lectura de la unidad 2").press("Enter")
    expect(priority).to_have_value("high")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.set_viewport_size({"width": 1280, "height": 900})
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    for width in (390, 1280):
        search_page = browser.new_page(viewport={"width": width, "height": 844})
        search_page.on("pageerror", lambda error: errors.append(str(error)))
        search_page.goto(url)
        search_page.get_by_role("button", name="Cargar ejemplos ficticios").click()
        before = search_page.evaluate("localStorage.getItem('ruta-de-semestre.v1')")
        query = search_page.get_by_role("searchbox", name="Buscar por título o curso")
        query.fill("PRACTICA programacion")
        expect(search_page.locator("#items li")).to_have_count(1)
        expect(search_page.locator("#items li")).to_contain_text("Práctica de funciones")
        for mode in ("agenda", "courses"):
            search_page.locator("#view").select_option(mode)
            expect(search_page.locator("#items li")).to_have_count(1)
        search_page.locator("#filter").select_option("done")
        expect(search_page.locator("#items li")).to_have_count(0)
        expect(search_page.locator("#search-status")).to_have_text("0 entregas coinciden.")
        search_page.locator("#filter").select_option("all")
        search_page.locator("#view").select_option("month")
        query.fill("no coincide con nada")
        expect(search_page.locator("#empty")).to_contain_text("Cambia la búsqueda")
        search_page.get_by_role("button", name="Limpiar búsqueda").press("Enter")
        expect(query).to_be_focused()
        expect(query).to_have_value("")
        expect(search_page.locator("#pending")).to_have_text("3")
        assert search_page.evaluate("localStorage.getItem('ruta-de-semestre.v1')") == before
        assert search_page.evaluate("document.documentElement.scrollWidth === innerWidth")
        search_page.close()
    print("Búsqueda local: combinaciones, teclado, resumen y datos intactos a 390/1280 px")
    assert not errors, errors
    for width in (390, 1280):
        backup = browser.new_page(viewport={"width": width, "height": 844})
        backup.on("pageerror", lambda error: errors.append(str(error)))
        backup.goto(url)
        backup.get_by_role("button", name="Cargar ejemplos ficticios").click()
        backup.locator("#course-filter").select_option("Programación")
        expect(backup.locator("#items li")).to_have_count(1)
        backup.locator(".backup summary").press("Enter")
        save_copy = backup.get_by_role("button", name="Descargar copia JSON")
        with backup.expect_download() as download:
            save_copy.press("Enter")
        saved = json.loads(download.value.path().read_bytes())
        assert saved["version"] == 1 and len(saved["tasks"]) == 4
        assert download.value.suggested_filename.startswith("ruta-de-semestre-respaldo-")
        source = backup.get_by_label("Seleccionar copia JSON")
        confirm = backup.get_by_role("button", name="Reemplazar mis entregas")

        def load_copy(buffer):
            source.set_input_files({"name": "copia.json", "mimeType": "application/json", "buffer": buffer})

        load_copy(b"{broken")
        expect(backup.locator("#backup-status")).to_contain_text("No se cambió tu lista")
        expect(confirm).to_be_hidden()
        edited = [{**saved["tasks"][0], "title": "Entrega restaurada", "priority": "high"}]
        payload = json.dumps({**saved, "tasks": edited}).encode()
        load_copy(payload)
        expect(backup.locator("#backup-status")).to_contain_text("reemplazarás las 4 entregas actuales")
        expect(backup.locator("#items")).not_to_contain_text("Entrega restaurada")
        backup.get_by_role("button", name="Cancelar restauración").press("Enter")
        expect(source).to_be_focused()
        expect(confirm).to_be_hidden()

        load_copy(payload)
        expect(confirm).to_be_visible()
        backup.evaluate("""() => {
            const key = 'ruta-de-semestre.v1';
            localStorage.setItem(key, JSON.stringify(JSON.parse(localStorage.getItem(key)).slice(1)));
        }""")
        confirm.press("Enter")
        expect(backup.locator("#backup-status")).to_contain_text("otra pestaña")
        backup.reload()
        backup.locator(".backup summary").press("Enter")
        load_copy(payload)
        expect(confirm).to_be_visible()
        confirm.press("Enter")
        expect(save_copy).to_be_focused()
        expect(backup.locator("#items li")).to_have_count(1)
        expect(backup.locator("#items")).to_contain_text("Prioridad alta")
        expect(backup.locator("#backup-status")).to_have_text("Copia restaurada: 1 entrega.")
        assert backup.evaluate("document.documentElement.scrollWidth === innerWidth")
        backup.reload()
        expect(backup.locator("#items").get_by_role("heading", name="Entrega restaurada")).to_be_visible()
        backup.close()
    for width in (390, 1280):
        month = browser.new_page(viewport={"width": width, "height": 844},
                                 timezone_id="America/Bogota")
        month.on("pageerror", lambda error: errors.append(str(error)))
        month.clock.set_fixed_time(datetime(2027, 1, 1, 0, 15, tzinfo=timezone.utc))
        month.goto(url)
        for title, course, due in [
            ("Entrega diciembre", "A", "2026-12-31"),
            ("Otra materia", "B", "2026-12-31"),
            ("Entrega enero", "A", "2027-01-01"),
        ]:
            month.locator("#title").fill(title)
            month.locator("#course").fill(course)
            month.locator("#due").fill(due)
            month.locator("#save").press("Enter")
        read = "() => localStorage.getItem('ruta-de-semestre.v1')"
        before = month.evaluate(read)
        month.locator("#view").select_option("month")
        expect(month.locator("#month-title")).to_have_text("diciembre de 2026")
        expect(month.locator("#items li")).to_have_count(2)
        expect(month.locator("#calendar-export")).to_be_hidden()
        month.locator("#course-filter").select_option("A")
        expect(month.locator("#items li")).to_have_count(1)
        next_month = month.get_by_role("button", name="Mes siguiente")
        next_month.press("Enter")
        expect(next_month).to_be_focused()
        expect(month.locator("#month-title")).to_have_text("enero de 2027")
        expect(month.locator("#items li")).to_contain_text("Entrega enero")
        next_month.press("Enter")
        expect(month.locator("#empty")).to_contain_text("No hay entregas visibles este mes")
        month.get_by_role("button", name="Volver a este mes").press("Enter")
        expect(month.locator("#month-title")).to_have_text("diciembre de 2026")
        assert month.evaluate(read) == before
        month.get_by_role("button", name="Editar Entrega diciembre").press("Enter")
        month.locator("#due").fill("2027-01-02")
        month.locator("#save").press("Enter")
        expect(month.locator("#month-title")).to_have_text("enero de 2027")
        expect(month.locator("#items li")).to_have_count(2)
        assert month.evaluate("document.documentElement.scrollWidth === innerWidth")
        month.locator("#view").select_option("agenda")
        expect(month.locator("#month-picker")).to_be_hidden()
        expect(month.locator("#calendar-export")).to_be_visible()
        month.close()
    for width in (390, 1280):
        weekly = browser.new_page(viewport={"width": width, "height": 844},
                                  timezone_id="America/Bogota")
        weekly.on("pageerror", lambda error: errors.append(str(error)))
        weekly.clock.set_fixed_time(datetime(2026, 12, 17, 0, 15, tzinfo=timezone.utc))
        weekly.goto(url)
        weekly.get_by_label("Vista").select_option("agenda")
        for title, minutes in [("Con estimación", "90"), ("Sin estimación", "")]:
            weekly.locator("#title").fill(title)
            weekly.locator("#course").fill("Cálculo")
            weekly.locator("#due").fill("2026-12-18")
            weekly.locator("#estimate").fill(minutes)
            weekly.locator("#save").click()
        expect(weekly.locator("#calendar-workload")).to_have_text("Trabajo estimado: 1 h 30 min · 1 sin estimar.")
        weekly.reload()
        weekly.get_by_label("Vista").select_option("agenda")
        row = weekly.locator("#items li").filter(has_text="Con estimación")
        expect(row).to_contain_text("1 h 30 min")
        row.get_by_role("button", name="Editar", exact=False).click()
        expect(weekly.locator("#estimate")).to_have_value("90")
        weekly.locator("#estimate").fill("")
        weekly.locator("#save").click()
        expect(weekly.locator("#calendar-workload")).to_have_text("Trabajo estimado: sin estimación · 2 sin estimar.")
        weekly.locator("#title").fill("Prueba semanal")
        weekly.locator("#course").fill("Álgebra")
        weekly.locator("#due").fill("2026-12-19")
        weekly.locator("#estimate").fill("45")
        weekly.locator("#save").press("Enter")
        panel=weekly.locator("#course-workload")
        daily=weekly.locator("#day-workload")
        daily.locator("summary").press("Enter")
        expect(daily.locator("summary")).to_be_focused()
        expect(daily.locator("li")).to_have_count(2)
        expect(daily.locator("li").nth(0)).to_contain_text("viernes")
        expect(daily.locator("li").nth(1)).to_contain_text("sábado")
        expect(daily.locator("li").nth(0)).to_contain_text("2 pendientes · sin estimación · 2 sin estimar")
        expect(daily.locator("li").nth(1)).to_contain_text("1 pendiente · 45 min")
        exp=weekly.locator("#calendar-export")
        with weekly.expect_download() as baseline:
            exp.press("Enter")
        ics=baseline.value.path().read_bytes()
        panel.locator("summary").press("Enter")
        expect(panel.locator("li")).to_have_count(2)
        expect(panel.locator("li").nth(0)).to_have_text("Álgebra · 1 pendiente · 45 min")
        expect(panel.locator("li").nth(1)).to_have_text("Cálculo · 2 pendientes · sin estimación · 2 sin estimar")
        weekly.locator("#course-filter").select_option("Álgebra")
        expect(panel.locator("li")).to_have_count(2)
        expect(daily.locator("li")).to_have_count(2)
        with weekly.expect_download() as filtered:
            exp.press("Enter")
        assert ics == filtered.value.path().read_bytes()
        week_date=weekly.locator("#calendar-day")
        week_date.fill("2026-12-24")
        expect(panel).to_be_hidden()
        expect(daily).to_be_hidden()
        expect(daily.locator("li")).to_have_count(0)
        expect(exp).to_be_disabled()
        week_date.fill("2026-12-18")
        expect(panel).to_be_visible()
        expect(panel.locator("li")).to_have_count(2)
        expect(daily.locator("li")).to_have_count(2)
        stored_weekly = weekly.evaluate("localStorage.getItem('ruta-de-semestre.v1')")
        next_week = weekly.get_by_role("button", name="Semana siguiente")
        next_week.focus()
        next_week.press("Enter")
        expect(next_week).to_be_focused()
        expect(week_date).to_have_value("2026-12-25")
        expect(exp).to_be_disabled()
        expect(panel).to_be_hidden()
        weekly.get_by_role("button", name="Semana anterior").click()
        expect(week_date).to_have_value("2026-12-18")
        expect(exp).to_be_enabled()
        weekly.get_by_role("button", name="Volver a esta semana").click()
        expect(week_date).to_have_value("2026-12-16")
        expect(exp).to_be_enabled()
        expect(weekly.locator("#course-filter")).to_have_value("Álgebra")
        assert weekly.evaluate("localStorage.getItem('ruta-de-semestre.v1')") == stored_weekly
        weekly.get_by_role("button", name="Semana anterior").click()
        expect(week_date).to_have_value("2026-12-09")
        expect(exp).to_be_disabled()
        assert weekly.evaluate("document.documentElement.scrollWidth === innerWidth")
        weekly.close()
    assert not errors, errors
    browser.close()
    print("Ruta: agenda, grupos, filtros, teclado, foco datos persistentes, .ics y copias JSON vista mensual y carga semanal a 390/1280 px")
