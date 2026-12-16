"""Browser smoke test for list/agenda and existing local data."""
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
    assert not errors, errors
    browser.close()
    print("Ruta: agenda, grupos, filtros, teclado, foco y datos persistentes y descargas .ics a 390 px")
