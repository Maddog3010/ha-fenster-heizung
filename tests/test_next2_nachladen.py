"""next2 N6.1: Nachladepakete – Tablet-Teile stehen nicht in panel.js, sondern in lazy/<name>.<hash>.js und kommen erst bei Bedarf."""
import json
import pathlib
import re
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

FE = pathlib.Path(__file__).resolve().parent.parent / "custom_components" / "fenster_heizung" / "frontend"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _liste():
    t = (FE.parent.parent.parent / "frontend-src" / "parts" / "01a-nachladen-liste.js").read_text(encoding="utf-8")
    return json.loads(re.search(r"SW_LAZY = (\{.*?\});", t).group(1))


def test_tablet_teile_stehen_nicht_in_panel_js():
    p = (FE / "panel.js").read_text(encoding="utf-8")
    assert "const TM2IMG" not in p and "const CSS_TM2M" not in p
    f = FE / "lazy" / _liste()["tablet"]
    assert f.exists() and "const TM2IMG" in f.read_text(encoding="utf-8")
    assert [x.name for x in (FE / "lazy").glob("*.js")] == [f.name]   # keine alten Hash-Dateien


def test_name_enthaelt_hash_des_inhalts():
    import hashlib
    n = _liste()["tablet"]
    teile = (FE / "lazy" / n).read_bytes()
    assert re.fullmatch(r"tablet\.[0-9a-f]{8}\.js", n)
    assert hashlib.sha256(teile).hexdigest()[:8] == n.split(".")[1]


def test_ohne_tablet_wird_nichts_nachgeladen(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    anfragen = []
    pg.on("request", lambda r: anfragen.append(r.url))
    for m in ("lu", "wa", "en", "ev"):
        U.zeige(pg, m)
    assert not [u for u in anfragen if "/lazy/" in u]
    assert pg.evaluate("() => typeof TM2IMG") == "undefined"
    assert fehler == []
    ctx.close()


def test_tablet_laedt_paket_und_baut_danach_auf(browser):
    ctx, pg, fehler = U.neue_seite(browser, "ipad")
    anfragen = []
    pg.on("request", lambda r: anfragen.append(r.url))
    pg.evaluate("() => { el._tmModeSet('on'); el._render(); }")
    pg.wait_for_timeout(1800)
    assert len([u for u in anfragen if "/lazy/" in u]) == 1
    assert pg.evaluate("() => typeof TM2IMG") == "object"
    assert pg.evaluate("() => el.shadowRoot.querySelector('style').textContent.includes('.tm2tabs')") is True
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('.tm2h, .tmh')") is True
    assert fehler == []
    ctx.close()


def test_paket_wird_nur_einmal_geladen(browser):
    ctx, pg, fehler = U.neue_seite(browser, "ipad")
    anfragen = []
    pg.on("request", lambda r: anfragen.append(r.url))
    pg.evaluate("() => { el._tmModeSet('on'); el._render(); el._render(); el._render(); }")
    pg.wait_for_timeout(1500)
    pg.evaluate("() => { el._render(); }")
    assert len([u for u in anfragen if "/lazy/" in u]) == 1
    ctx.close()


def test_fehlgeschlagenes_laden_wiederholt_spaeter(browser):
    ctx, pg, fehler = U.neue_seite(browser, "ipad")
    n = []
    pg.route("http://sw.test/fenster_heizung_static/lazy/*", lambda r: (n.append(1), r.fulfill(status=404, body="")))
    pg.evaluate("() => { el._tmModeSet('on'); el._render(); }")
    pg.wait_for_timeout(600)
    assert pg.evaluate("() => typeof TM2IMG") == "undefined" and len(n) == 1
    pg.wait_for_timeout(5500)   # nach fünf Sekunden ein neuer Versuch, nicht früher
    assert len(n) == 2
    ctx.close()
