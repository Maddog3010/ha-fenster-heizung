"""next2 N5.2: Haus-Werte an einem Ort – Module zeigen die Verknüpfung statt eines zweiten Feldes."""
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import umgebung as U  # noqa: E402
import test_next2_sicherheit as S  # noqa: E402


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _frost(browser, wetter=True):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.evaluate(S.MOCK)
    pg.evaluate("""(w) => { const St = window.__states; St['weather.zuhause'] = {entity_id:'weather.zuhause', state:'cloudy', attributes:{temperature:2.4, friendly_name:'Zuhause'}}; el.hass = window.__mkHass(St);
      el._cfg.layout.wx = w ? {on:true, entity:'weather.zuhause'} : {on:true};
      const c = el._sfxD.d; c.cfg = Object.assign(c.cfg || {}, {depart:{on:true, ents:[], frost:{on:true, ent:'', below:3}}}); }""", wetter)
    U.zeige(pg, "sf"); pg.wait_for_timeout(500)
    pg.evaluate("() => { el._act('sfxopen', {dataset:{}}); el._sfSec = 'abf'; el._sfV = null; el._sfT = 'se'; el._render(); el._renderModal && el._renderModal(); }")
    pg.wait_for_timeout(500)
    return ctx, pg


def test_frost_zeigt_haus_wert(browser):
    ctx, pg = _frost(browser)
    t = pg.evaluate("() => el.shadowRoot.querySelector('.n2hw').innerText")
    assert "Außentemperatur" in t and "2,4 °C" in t and "aus Haus" in t
    assert pg.evaluate("() => !el.shadowRoot.querySelector('select[data-f=sfxfent], [data-act=sfxfent]')")
    ctx.close()


def test_ohne_haus_quelle_steht_nicht_gewaehlt(browser):
    ctx, pg = _frost(browser, wetter=False)
    assert "nicht gewählt" in pg.evaluate("() => el.shadowRoot.querySelector('.n2hw').innerText")
    ctx.close()


def test_knopf_oeffnet_haus_blatt(browser):
    ctx, pg = _frost(browser)
    pg.evaluate("() => el.shadowRoot.querySelector('.n2hw [data-act=n2hw]').click()")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => [el._stOpen, el._stA, el._stS]") == [True, "hs", "wx"]
    ctx.close()


def test_aussentemperatur_aus_haus(browser):
    ctx, pg = _frost(browser)
    assert pg.evaluate("() => el._n2HwAussen()") == "weather.zuhause"
    pg.evaluate("() => { el._cfg.layout.wx.outdoor = 'sensor.aussen'; }")
    assert pg.evaluate("() => el._n2HwAussen()") == "sensor.aussen"
    ctx.close()
