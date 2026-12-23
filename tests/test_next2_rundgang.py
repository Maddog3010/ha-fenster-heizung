"""next2 N6.4a: Rundgang durch das Musterhaus – jedes Modul, jeder Reiter, jedes Einstellungen-Blatt, Tablet-Wände und
„Anpassen“, hell und dunkel, iMac und iPhone. Es darf kein JS-Fehler auftreten und keine Aktion darf scheitern."""
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402
import musterhaus as M  # noqa: E402
import barriere as B  # noqa: E402

# Alle Shadow-Roots durchsuchen
ALLE = """(sel) => { const out = []; const g = (r) => { for (const e of r.querySelectorAll('*')) { if (e.matches(sel)) out.push(e); if (e.shadowRoot) g(e.shadowRoot); } }; g(el.shadowRoot); return out; }"""
REITER = "() => { const out = []; const g = (r) => { for (const e of r.querySelectorAll('*')) { if (e.matches('[role=tab]:not([aria-selected=true])')) out.push(e); if (e.shadowRoot) g(e.shadowRoot); } }; g(el.shadowRoot); return out.length; }"
KLICK_REITER = "(i) => { const out = []; const g = (r) => { for (const e of r.querySelectorAll('*')) { if (e.matches('[role=tab]')) out.push(e); if (e.shadowRoot) g(e.shadowRoot); } }; g(el.shadowRoot); if (out[i]) out[i].click(); return out.length; }"
EINSTELLUNGEN = """() => { const g = (r) => { for (const e of r.querySelectorAll('sw-modulseite[einstellungen]')) return e;
  for (const e of r.querySelectorAll('*')) if (e.shadowRoot) { const x = g(e.shadowRoot); if (x) return x; } return null; };
  const ms = g(el.shadowRoot); if (!ms) return false;
  const b = ms.shadowRoot && [...ms.shadowRoot.querySelectorAll('button')].find((x) => /Einstellungen/.test((x.textContent || '') + (x.getAttribute('aria-label') || '')));
  if (b) b.click(); else ms.dispatchEvent(new CustomEvent('sw-einstellungen', { bubbles: true, composed: true, detail: { modul: ms.getAttribute('modul') } }));
  return true; }"""


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _haus(browser, geraet, hell=False):
    ctx, pg, fehler = U.neue_seite(browser, geraet)
    konsole = []
    pg.on("console", lambda m: konsole.append(m.text[:200]) if m.type == "error" else None)
    fehl = M.einrichten(pg)
    if hell:
        pg.evaluate(B.HELL)
    return ctx, pg, fehler, konsole, fehl


def test_musterhaus_laesst_sich_einrichten(browser):
    ctx, pg, fehler, konsole, fehl = _haus(browser, "imac")
    assert fehl == []
    raeume = pg.evaluate("() => el._collect(true).length")
    assert raeume >= 3
    assert pg.evaluate("() => el._mdList().length") >= 15
    ctx.close()


@pytest.mark.parametrize("geraet,hell", [("imac", False), ("imac", True), ("iphone", False)], ids=["imac-dunkel", "imac-hell", "iphone-dunkel"])
def test_rundgang_module_reiter_blaetter(browser, geraet, hell):
    ctx, pg, fehler, konsole, fehl = _haus(browser, geraet, hell)
    module = pg.evaluate("() => el._mdList().map((m) => m.id)")
    ohne, stumm = [], []
    for m in ["st"] + module:
        U.zeige(pg, m)
        n = pg.evaluate(KLICK_REITER, -1)
        for i in range(min(n, 8)):
            pg.evaluate(KLICK_REITER, i)
            pg.wait_for_timeout(120)
        if pg.evaluate(EINSTELLUNGEN):
            pg.wait_for_timeout(300)
            if not pg.evaluate("() => !!el._modal || !!el._stOpen || !!el._raB || !!el._pnB || !!(el._n2SaB) || [...el.shadowRoot.querySelectorAll('sw-blatt')].some((b) => b.offen)"):
                stumm.append(m)   # der Knopf muss etwas öffnen
            # Reiter im Einstellungen-Blatt
            # im Blatt: jeden Reiter und jeden zugeklappten Abschnitt einmal öffnen
            for sel in ("[role=tab]", "[aria-expanded=false]"):
                r = pg.evaluate("(s) => { const m = el.shadowRoot.querySelector('#modal'); return m ? m.querySelectorAll(s).length : 0; }", sel)
                for i in range(min(r, 10)):
                    pg.evaluate("([s, i]) => { const m = el.shadowRoot.querySelector('#modal'); const b = m && m.querySelectorAll(s)[i]; if (b) b.click(); }", [sel, i])
                    pg.wait_for_timeout(90)
            pg.evaluate("() => { el._modal = null; el._stOpen = false; el._raB = el._pnB = null; el.shadowRoot.querySelectorAll('sw-blatt').forEach((b) => { b.offen = false; }); el._renderModal(); el._render(); }")
        else:
            ohne.append(m)
    assert stumm == [], stumm
    assert set(ohne) <= {"st"}, ohne   # jedes Modul hat ein Einstellungen-Blatt (Start nicht)
    assert fehler == [], fehler
    assert [k for k in konsole if "fenster_heizung" in k or "Error" in k] == []
    ctx.close()


def test_rundgang_tablet_waende(browser):
    ctx, pg, fehler, konsole, fehl = _haus(browser, "ipad")
    pg.evaluate("() => { el._tmModeSet('on'); el._render(); }")
    pg.wait_for_timeout(1200)
    module = pg.evaluate("() => el._mdList().map((m) => m.id)")
    for m in ["st"] + module:
        pg.evaluate("(m) => { el._act('tmgo', { dataset: { k: m } }); }", m)
        pg.wait_for_timeout(250)
    assert fehler == [], fehler
    assert [k for k in konsole if "fenster_heizung" in k or "Error" in k] == []
    ctx.close()


def test_rundgang_anpassen(browser):
    ctx, pg, fehler, konsole, fehl = _haus(browser, "imac")
    pg.evaluate("() => { el._act('edit', { dataset: {} }); }")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => el._edit") is True
    pg.evaluate("() => { el._act('done', { dataset: {} }); }")
    pg.wait_for_timeout(300)
    assert fehler == [], fehler
    ctx.close()
