"""next2 N6.4b: Neuzeichnen nur, wenn sich etwas Gelesenes ändert – und jede geänderte Anzeige zieht nach."""
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

# Energiequellen einrichten; Home Assistant liefert bei jeder Änderung ein neues Objekt für den geänderten Sensor
MOCK = """() => { const S = { ...window.__states }, add = (id, v) => { S[id] = { entity_id: id, state: String(v), attributes: { unit_of_measurement: 'W', device_class: 'power' } }; };
  add('sensor.pv', 3000); add('sensor.netz', -500); add('sensor.haus', 2500); window.__states = S; el.hass = window.__mkHass(S);
  const E = el._enState(); E.ent = Object.assign({}, E.ent, { pv: 'sensor.pv', grid: 'sensor.netz', house: 'sensor.haus' }); swMethodenSync(); el._render(); }"""
SETZE = """([id, v]) => { const S = { ...window.__states }; S[id] = { ...(S[id] || { entity_id: id, attributes: { unit_of_measurement: 'W' } }), state: String(v) }; window.__states = S; el.hass = window.__mkHass(S); }"""
SOLAR = "() => (el.shadowRoot.querySelector('sw-kennzahl[titel=\"Solar jetzt\"]') || {}).wert || ''"
AUFBAU = "() => swNext2.messung.alt"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _seite(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.evaluate(MOCK)
    pg.wait_for_timeout(300)
    return ctx, pg, fehler


def test_angezeigter_sensor_zieht_nach(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate(SOLAR).startswith("3")
    pg.evaluate(SETZE, ["sensor.pv", 5200])
    pg.wait_for_timeout(200)
    assert pg.evaluate(SOLAR).startswith("5,2")
    assert fehler == []
    ctx.close()


def test_fremder_sensor_baut_nicht_neu(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => el._render()")
    a = pg.evaluate(AUFBAU)
    for i in range(10):
        pg.evaluate(SETZE, ["sensor.irgendwas_im_haus", i])   # neuer Sensor beim ersten Mal, danach nur Änderungen
    b = pg.evaluate(AUFBAU)
    assert b - a <= 1                                           # höchstens einmal: der Sensor kam neu dazu
    assert pg.evaluate("() => swNext2.messung.gespart") >= 9
    ctx.close()


def test_neuer_sensor_baut_neu_wenn_die_seite_sucht(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => el._render()")
    assert pg.evaluate("() => el._lesAlleZuletzt") is True       # die Startseite sucht z. B. nach Wetter und Personen
    a = pg.evaluate(AUFBAU)
    pg.evaluate("""() => { const S = { ...window.__states }; S['weather.zuhause'] = { entity_id: 'weather.zuhause', state: 'sunny', attributes: { temperature: 4 } }; window.__states = S; el.hass = window.__mkHass(S); }""")
    assert pg.evaluate(AUFBAU) >= a + 1                          # neu gezeichnet (die Wetter-Anzeige zieht danach selbst noch einmal nach)
    ctx.close()


def test_sicherheitsnetz_nach_30_sekunden(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => el._render()")
    a = pg.evaluate(AUFBAU)
    pg.evaluate("() => { el.hass = window.__mkHass(window.__states); }")
    assert pg.evaluate(AUFBAU) == a                              # nichts geändert
    pg.evaluate("() => { el._lesT = Date.now() - 31000; el.hass = window.__mkHass(window.__states); }")
    assert pg.evaluate(AUFBAU) == a + 1
    ctx.close()


def test_thema_und_benutzer_bauen_neu(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => el._render()")
    a = pg.evaluate(AUFBAU)
    pg.evaluate("() => { const h = window.__mkHass(window.__states); h.themes = { darkMode: false }; el.hass = h; }")
    assert pg.evaluate(AUFBAU) == a + 1
    assert pg.evaluate("() => el.hasAttribute('hell')") is True
    pg.evaluate("() => { const h = window.__mkHass(window.__states); h.user = { is_admin: false, id: 'u2', name: 'Gast' }; el.hass = h; }")
    assert pg.evaluate(AUFBAU) == a + 2
    ctx.close()


def test_seite_ohne_gelesene_sensoren_zeichnet_immer(browser):
    """Liest eine Seite beim Zeichnen gar nichts aus hass.states, wird bei jeder Aktualisierung neu gezeichnet (sicherer Rückfall)."""
    ctx, pg, fehler = _seite(browser)
    for m in ("st", "fh", "en", "gs", "ev", "wx", "sf", "ef"):
        U.zeige(pg, m)
        leer = pg.evaluate("() => !el._lesSet || el._lesSet.size === 0")
        a = pg.evaluate(AUFBAU)
        pg.evaluate("() => { el.hass = window.__mkHass({ ...window.__states }); }")
        if leer:
            assert pg.evaluate(AUFBAU) == a + 1, m
    ctx.close()


def test_paket_in_haeppchen():
    fe = pathlib.Path(__file__).resolve().parent.parent / "custom_components" / "fenster_heizung" / "frontend" / "lazy"
    m = next(fe.glob("methoden.*.js")).read_text(encoding="utf-8")
    teile = m.split("\n//@@TEIL@@\n")
    assert len(teile) >= 4
    assert max(len(t) for t in teile) < 0.5 * len(m)
    assert '["methoden"] = 1' in teile[-1] and all('["methoden"] = 1' not in t for t in teile[:-1])


def test_haeppchen_im_leerlauf_und_sofort_bei_bedarf(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.wait_for_function("() => (globalThis.__swLazy || {}).methoden", timeout=15000)   # von selbst im Leerlauf
    assert fehler == []
    ctx.close()
    ctx, pg, fehler = U.neue_seite(browser, "imac", init="window.__swKeinVorladen = true")
    pg.evaluate("() => swMethoden()")                        # Häppchen laufen an …
    pg.evaluate("() => el._n2HwAussen && el._n2HwAussen()")  # … eine Methode wird vorher gebraucht: Rest sofort
    assert pg.evaluate("() => !!(globalThis.__swLazy || {}).methoden") is True
    assert fehler == []
    ctx.close()
