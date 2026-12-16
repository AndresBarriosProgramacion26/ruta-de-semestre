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
    page.get_by_role("button", name="Cargar ejemplos ficticios").click()
    expect(page.locator("#items li")).to_have_count(4)
    expect(page.locator("#items").get_by_role("heading", name="Mapa de conceptos")).to_be_visible()
    view = page.get_by_label("Vista")
    view.focus()
    view.press("ArrowDown")
    expect(view).to_have_value("agenda")
    expect(page.get_by_role("heading", name="Vencidas", exact=True)).to_be_visible()
    expect(page.get_by_role("heading", name="Completadas", exact=True)).to_be_visible()
    expect(page.get_by_role("heading", name="Esta semana ·", exact=False)).to_be_visible()
    expect(page.get_by_role("heading", name=re.compile(r"^Semana ·"))).to_be_visible()
    page.get_by_label("Estado").select_option("pending")
    expect(page.locator("#items li")).to_have_count(3)
    expect(page.get_by_role("heading", name="Completadas", exact=True)).to_have_count(0)
    page.get_by_role("button", name="Completar Práctica de funciones").press("Enter")
    expect(page.locator("#items li")).to_have_count(2)
    expect(page.get_by_label("Estado")).to_be_focused()
    expect(page.get_by_role("status")).to_have_text("Entrega completada.")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.reload()
    view.select_option("agenda")
    expect(page.get_by_role("button", name="Reabrir Práctica de funciones")).to_be_visible()
    expect(page.locator("#items li")).to_have_count(4)
    page.set_viewport_size({"width": 1280, "height": 900})
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    assert not errors, errors
    browser.close()
    print("Ruta: agenda, grupos, filtros, teclado, foco y datos persistentes a 390 px")
