"""next2 N6.3: helles Thema und Barrierefreiheit auf den wichtigsten Seiten (Kontrast 4,5 : 1, Fokus sichtbar, Tastatur, nicht nur Farbe)."""
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402
import barriere as B  # noqa: E402


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _seite(browser, geraet, hell, m):
    ctx, pg, fehler = U.neue_seite(browser, geraet)
    pg.evaluate("() => swMethodenSync()")
    if hell:
        pg.evaluate(B.HELL)
        pg.wait_for_timeout(300)
    if m == "ST":
        pg.evaluate("() => { el._stOpen = true; el._render(); }")
        pg.wait_for_timeout(700)
    elif m:
        U.zeige(pg, m)
    else:
        pg.evaluate("() => el._render()")
        pg.wait_for_timeout(700)
    return ctx, pg, fehler


@pytest.mark.parametrize("geraet,hell", [("imac", True), ("imac", False), ("iphone", True)], ids=["imac-hell", "imac-dunkel", "iphone-hell"])
def test_kontrast_tastatur_und_farbe(browser, geraet, hell):
    befund = {}
    for name, m in B.SEITEN:
        ctx, pg, fehler = _seite(browser, geraet, hell, m)
        r = pg.evaluate(B.PRUEF, {"seite": [250, 250, 250] if hell else [15, 20, 25]})
        assert r["texte"] > 5, name
        f = [f"{x['s']} „{x['t']}“ {x['k']}" for x in r["kontrast"]] + [f"ohne Tastatur: {s}" for s in r["klicklos"]] + [f"nur Farbe: {s}" for s in r["nurFarbe"]] + fehler
        if f:
            befund[name] = f
        ctx.close()
    assert befund == {}


@pytest.mark.parametrize("hell", [True, False], ids=["hell", "dunkel"])
def test_fokus_ist_sichtbar(browser, hell):
    ohne = []
    for name, m in B.SEITEN:
        ctx, pg, _ = _seite(browser, "imac", hell, m)
        gesehen = set()
        for _ in range(30):
            pg.keyboard.press("Tab")
            a = pg.evaluate("""() => { let a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
              if (!a || a === document.body) return null; const cs = getComputedStyle(a);
              const v = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== 'none');
              return [a.tagName + '.' + [...a.classList].join('.') + '|' + (a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 20), v]; }""")
            if a and a[0] not in gesehen:
                gesehen.add(a[0])
                if not a[1]:
                    ohne.append(f"{name}: {a[0]}")
        assert len(gesehen) >= 3, name
        ctx.close()
    assert ohne == []


def test_kennzahlen_mit_werten_per_tastatur(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.evaluate("""() => { const S = window.__states, add = (id, v) => { S[id] = {entity_id: id, state: String(v), attributes: {unit_of_measurement: 'W', device_class: 'power'}}; };
      add('sensor.pv', 3000); add('sensor.netz', -500); add('sensor.haus', 2500); el.hass = window.__mkHass(S);
      const E = el._enState(); E.ent = Object.assign({}, E.ent, {pv: 'sensor.pv', grid: 'sensor.netz', house: 'sensor.haus'}); swMethodenSync(); el._render(); }""")
    pg.wait_for_timeout(600)
    k = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.n2kz sw-kennzahl[data-act]')].map((x) => [x.getAttribute('tabindex'), x.getAttribute('role')])")
    if not k or k[0][0] is None:
        pytest.skip("Kennzahlen ohne Werte (leer) – Knopf darin übernimmt die Tastatur")
    assert all(t == "0" and r == "button" for t, r in k)
    pg.evaluate("() => { const x = el.shadowRoot.querySelector('.n2kz sw-kennzahl[data-act]'); x.focus(); }")
    pg.keyboard.press("Enter")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => el._mdActive()") in ("en", "ef")
    assert fehler == []
    ctx.close()


def test_eingabefelder_im_hellen_thema_hell():
    css = (pathlib.Path(__file__).resolve().parent.parent / "frontend-src" / "parts" / "03r-stile-unterwegs.js").read_text(encoding="utf-8")
    assert "var(--card2,var(--secondary-background-color,#0b1220))" in css
