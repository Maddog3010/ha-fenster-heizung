"""next2 H3-Nacharbeit: einheitliche Farben, Herkunft passt zur Autarkie, Breite, ein Name je Seite, schmale Handy-Kopfzeile."""
from __future__ import annotations

import pathlib
import re
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import umgebung as U  # noqa: E402
from test_next2_energie import MOCK as EN  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[1]
P = ROOT / "frontend-src" / "parts"


def test_akku_gruen_netz_rot_im_hausfluss():
    alle = "".join((P / f).read_text(encoding="utf-8") for f in ["02-konstanten.js", "12h2-fluss-optik.js", "12h3-fluss-strom.js", "12h5-fluss-neu.js"])
    assert '["bat", "Akku", "#34d399"]' in alle and 'GS_COL = ["#fbbf24", "#34d399", "#f87171"]' in alle
    assert '["Netz", T.imp, "#f87171"]' in alle
    assert not re.search(r'Akku[^\n]{0,40}#a78bfa', alle), "kein lila Akku mehr"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _en(browser, groesse):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(EN, "day")
    U.zeige(pg, "en")
    pg.wait_for_timeout(400)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(400)
    return ctx, pg, fehler


def test_herkunft_netz_passt_zur_autarkie(browser):
    ctx, pg, fehler = _en(browser, "imac")
    d = pg.evaluate("() => el.shadowRoot.querySelector('sw-energie').daten")
    H = d["herkunft"]
    s = H["sonne"] + H["akku"] + H["netz"]
    assert round(100 - H["netz"] / s * 100) == H["autarkie"], H
    assert not fehler, fehler
    ctx.close()


def test_breite_und_name_am_desktop(browser):
    ctx, pg, fehler = _en(browser, "imac")
    assert pg.evaluate("() => el.hasAttribute('n2mod')")
    assert pg.evaluate("() => getComputedStyle(el.shadowRoot.querySelector('#main .wrap')).maxWidth") == "1400px"
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-kopf').daten.titel") == "Energie"
    U.zeige(pg, "st")
    pg.wait_for_timeout(300)
    assert not pg.evaluate("() => el.hasAttribute('n2mod')")
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-kopf').daten.titel") == "Heute"
    assert not fehler, fehler
    ctx.close()


def test_schmale_kopfzeile_am_handy(browser):
    ctx, pg, fehler = _en(browser, "iphone")
    assert pg.evaluate("() => el.hasAttribute('n2schmal')")
    assert pg.evaluate("() => getComputedStyle(el.shadowRoot.querySelector('#main .bar nav.mrf')).display") == "none"
    assert pg.evaluate("() => el.shadowRoot.querySelector('#main .bar').getBoundingClientRect().height") < 80
    assert "Energie" == pg.evaluate("() => [...el.shadowRoot.querySelector('#main .bar .brand b').childNodes].find((x) => x.nodeType === 3 && x.textContent.trim()).textContent.trim()")
    U.zeige(pg, "fh")
    pg.wait_for_timeout(300)
    assert not pg.evaluate("() => el.hasAttribute('n2schmal')"), "andere Module (noch alt) behalten ihre Kopfzeile"
    assert not fehler, fehler
    ctx.close()
