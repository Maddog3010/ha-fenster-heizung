"""Tikko am Wandtablet: 3D-Symbole aus Tikko (ab Tikko 3.3) statt Emojis des Geräts."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

WEBP = "data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=="
MOCK = """([cfg, bildMode]) => {
  window.__bild = [];
  el._hass.callWS = async (m) => {
    const t = m.type.replace('fenster_heizung/', '');
    if (t === 'tikko_get') return { cfg };
    if (t === 'tikko_bild') { window.__bild.push(m.codes); if (bildMode === 'leer') return { bilder: {} }; if (bildMode === 'fehler') throw new Error('x'); return { bilder: Object.fromEntries(m.codes.filter((c) => c !== 'ffff').map((c) => [c, WEBP])) }; }
    if (t === 'tikko_do') return { ok: true, version: '3.3.0', offen: 2, personen: [
      { id: 1, name: 'Papa', rolle: 'eltern', bild: '1f468', farbe: '#4C93FF', pin: true }, { id: 2, name: 'Mama', rolle: 'eltern', bild: '1f469', farbe: '#FF5FA8', pin: true },
      { id: 3, name: 'Tim', rolle: 'kind', bild: '1f468-200d-1f9b0', farbe: '#2CCB93', pin: false }, { id: 4, name: 'Ohne', rolle: 'kind', bild: 'ffff', farbe: '#F2C335', pin: false }] };
    if (t === 'get_modules') return { modules: { on: {}, ev: {}, energy: { ent: {} } }, wasser: { ww: {}, status: {} } };
    return {};
  };
  el._tmMode = () => 'on'; el._tmTouch = () => true; el._tk = null; el._render();
}""".replace("WEBP", repr(WEBP))
CFG = {"verbunden": True, "an": True, "zaehler": True, "bilder3d": True, "kind_s": 45, "eltern_s": 60, "url": "http://tikko:8080"}


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _tikko_offen(browser, cfg=CFG, modus="ok"):
    ctx, pg, fehler = U.neue_seite(browser, "fire")
    pg.evaluate(MOCK, [cfg, modus])
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._tkLoadCfg()")
    pg.wait_for_timeout(300)
    pg.evaluate("() => { el._tmView = 'tk'; el._tkBetreten(); el._render(); }")
    pg.wait_for_timeout(900)
    return ctx, pg, fehler


def test_bilder_aus_tikko(browser):
    ctx, pg, fehler = _tikko_offen(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.tkp').length") == 4, "vier Personen zur Wahl"
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.tkp .tkav img.tkb').length") == 3, "drei Gesichter als 3D-Bild"
    assert pg.evaluate("() => el.shadowRoot.querySelector('.tkp .tkav img.tkb').src.startsWith('data:image/webp;base64,')")
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.tkp .tkav')[3].textContent.trim().length > 0 && !el.shadowRoot.querySelectorAll('.tkp .tkav')[3].querySelector('img')"), "ohne 3D-Bild bleibt das Emoji"
    anfragen = pg.evaluate("() => window.__bild")
    assert len(anfragen) == 1 and sorted(anfragen[0]) == ["1f468", "1f468-200d-1f9b0", "1f469", "ffff"], "eine gemeinsame Anfrage, keine Doppelten"
    pg.evaluate("() => { el._render(); el._render(); }"); pg.wait_for_timeout(400)
    assert len(pg.evaluate("() => window.__bild")) == 1, "bekannte und fehlende Symbole werden nicht erneut erfragt"
    assert pg.evaluate("() => document.documentElement.scrollHeight <= innerHeight + 1")
    assert not fehler, fehler
    ctx.close()


def test_ausgeschaltet_und_ohne_antwort(browser):
    ctx, pg, fehler = _tikko_offen(browser, {**CFG, "bilder3d": False})
    assert pg.evaluate("() => window.__bild.length") == 0, "ausgeschaltet: nicht einmal fragen"
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.tkp .tkav img').length") == 0 and pg.evaluate("() => el.shadowRoot.querySelectorAll('.tkp').length") == 4
    ctx.close()
    for modus in ("leer", "fehler"):
        ctx, pg, fehler = _tikko_offen(browser, CFG, modus)
        assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.tkp .tkav img').length") == 0, f"{modus}: Emojis bleiben stehen"
        assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.tkp').length") == 4
        pg.evaluate("() => el._render()"); pg.wait_for_timeout(400)
        assert pg.evaluate("() => window.__bild.length") == 1, f"{modus}: keine Dauerschleife"
        assert not fehler, fehler
        ctx.close()


def test_einstellung_schalter(browser):
    ctx, pg, fehler = _tikko_offen(browser)
    pg.evaluate("() => { el._stOpen = true; el._render(); }")
    txt = pg.evaluate("() => el._tkSeite((h) => h, (h) => h, 0)")
    assert "3D-Symbole aus Tikko zeigen" in txt and 'data-act="tksetbild"' in txt and 'aria-checked="true"' in txt.split("tksetbild")[0].rsplit("<button", 1)[1]
    ctx.close()
