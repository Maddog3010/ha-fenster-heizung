"""next2 N4.4a: Modul 1 Fenster & Heizung in der Schablone. Seit n6 sechs Blöcke, Raum-Blatt und keine Pausenzeit mehr."""
from __future__ import annotations

import os
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import fh_daten as F  # noqa: E402
import umgebung as U  # noqa: E402

MOCK = """() => {
  const S = Object.assign({}, window.__states), E = {}, D = {};
  const st = (id, s, a) => { S[id] = { entity_id: id, state: String(s), attributes: a || {}, last_changed: new Date(Date.now() - 25 * 60000).toISOString(), last_updated: new Date(Date.now() - 25 * 60000).toISOString() }; };
  const R = [["wz", "Wohnzimmer", "regelung_aktiv", "off", 21.4, 21, 42, 0.31], ["bad", "Bad", "heizung_pausiert", "on", 18.2, 22, 25, 0.12], ["sz", "Schlafzimmer", "regelung_aktiv", "off", 17.9, 17, 0, 0], ["ku", "Küche", "regelung_aktiv", "off", 20.6, 21, 12, 0.05]];
  R.forEach(([k, n, mode, win, cur, ziel, min, gas]) => {
    D['dev_' + k] = { id: 'dev_' + k, name: n, model: 'Raum' };
    const add = (id, s, a) => { st(id, s, a); E[id] = { entity_id: id, platform: 'fenster_heizung', device_id: 'dev_' + k }; };
    st('binary_sensor.fenster_' + k, win, { device_class: 'window', friendly_name: 'Fenster ' + n });
    st('climate.' + k, 'heat', { current_temperature: cur, temperature: ziel, hvac_action: cur < ziel - 0.3 ? 'heating' : 'idle', friendly_name: 'Thermostat ' + n });
    add('sensor.modus_' + k, mode, { thermostate: { ['climate.' + k]: ziel }, fenster: ['binary_sensor.fenster_' + k], grund: mode === 'heizung_pausiert' ? ['Fenster seit 25 Min. offen'] : [], entry_id: 'e_' + k,
      ersparnis: { ...Object.fromEntries([['day', 1], ['month', 18], ['year', 140], ['total', 210]].map(([z, f]) => [z, [gas * f, gas * f * 10]])), brennstoff: 'erdgas', menge_pro_kwh: 0.1, pausen: 2, kw: 0.6, neu_ab: '2026-12-19' } });
  });
  window.__states = S; const h = window.__mkHass(S); h.entities = E; h.devices = D; el.hass = h;
  el._out = () => ({ t: 6.5, rh: 80, w: 'cloudy' });
  const all = [0, 1, 2, 3, 4, 5, 6]; el._cfg.plans = el._cfg.plans || {};
  ['e_bad', 'e_wz'].forEach((id) => { el._cfg.plans[id] = { enabled: true, entries: [{ days: all, time: '05:30', temp: 21 }, { days: all, time: '08:30', temp: 18 }, { days: all, time: '17:00', temp: 22 }, { days: all, time: '22:00', temp: 17 }] }; });
  const o = el._hass.callWS.bind(el._hass), t = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.getTime() / 1000; };
  el._hass.callWS = async (m) => m.type === 'history/history_during_period' ? { 'binary_sensor.fenster_bad': [{ s: 'off', lu: t(6, 0) }, { s: 'on', lu: t(9, 16) }], 'sensor.modus_bad': [{ s: 'regelung_aktiv', lu: t(6, 0) }, { s: 'heizung_pausiert', lu: t(9, 17) }] } : o(m);
}"""
MS = "el.shadowRoot.querySelector('sw-modulseite.n2fh')"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _seite(browser, groesse="imac"):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(MOCK)
    U.zeige(pg, "fh")
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(600)
    return ctx, pg, fehler


def _voll(browser, groesse="ipad", admin=True):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(MOCK)
    F.einrichten(pg, admin)
    U.zeige(pg, "fh")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _voll(browser, "imac")
    assert pg.evaluate(f"() => {MS}.satz") == "Bad: Fenster offen, die Heizung pausiert dort."
    w = pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2fh sw-bilanz').werte.map((x) => [x.titel, x.wert, x.vergleich])")
    assert w == [["Fenster offen", "1", "Bad"], ["Heizt gerade", "1", "Küche"], ["Wärme heute", "≈ 3,7", "gestern bis jetzt 4,3"]], w
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2fh .fhrk[data-act=fhraum]').length") == 4
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-kopf').daten.titel") == "Fenster & Heizung"
    txt = pg.evaluate("() => el.shadowRoot.querySelector('.n2fh').textContent")
    assert "Pausenzeit" not in txt and "Verbunden mit" not in txt
    assert not fehler, fehler
    ctx.close()


def test_ohne_waerme_dienst_keine_erfundene_zahl(browser):
    ctx, pg, fehler = _seite(browser)
    w = pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2fh sw-bilanz').werte[2]")
    assert w["wert"] == "–", "die geschätzte Ersparnis (4,8) darf hier nie wieder als Wärme stehen"
    assert not fehler, fehler
    ctx.close()


def test_jetzt_wichtig_eine_meldung_rest_auf_tipp(browser):
    ctx, pg, fehler = _voll(browser)
    pg.evaluate("() => { window.__states['sensor.modus_ku'].attributes.raumtemperatur_alt = true; el.hass = window.__mkHass(window.__states); el._render(); }")
    pg.wait_for_timeout(200)
    assert pg.locator(".fhw1").count() == 1 and "genug gelüftet, Fenster schließen" in pg.locator(".fhw1").inner_text()
    pg.click("[data-act=fhmehr]")
    pg.wait_for_timeout(200)
    assert "Küche: Temperaturfühler meldet sich nicht" in pg.locator(".fhwi").inner_text()
    assert not fehler, fehler
    ctx.close()


def test_stummer_fuehler_zeigt_thermostatwert(browser):
    ctx, pg, _f = _voll(browser)
    pg.evaluate("() => { const S = window.__states; S['sensor.temp_wz'].state = '12.0'; S['sensor.modus_wz'].attributes.raumtemperatur_alt = true; el.hass = window.__mkHass(S); }")
    assert pg.evaluate("() => el._rt(el._collect().find((r) => r.id === 'e_wz'), 'show').t") == 21.4
    ctx.close()


def test_raum_blatt_mit_drei_reitern(browser):
    ctx, pg, fehler = _voll(browser)
    pg.click(".fhrk[data-id=e_bad]")
    pg.wait_for_timeout(500)
    txt = pg.locator("#modal .fhr").inner_text()
    assert "18,2°" in txt and "Ziel 22,0 °C" in txt and "Fenster seit 25 Min. offen" in txt
    pg.click("[data-act=fhrtab][data-k=p]")
    lab = pg.locator("#modal .n2fhp").get_attribute("aria-label")
    assert lab == "Heizplan heute: 00:00 17,0 Grad, 05:30 21,0 Grad, 08:30 18,0 Grad, 17:00 22,0 Grad, 22:00 17,0 Grad", lab
    assert pg.locator("#modal .n2fhp em").count() == 1, "Jetzt-Strich"
    pg.click("[data-act=fhrtab][data-k=v]")
    pg.wait_for_timeout(500)
    assert pg.locator("#modal .rdays").count() == 1
    pg.click("#modal [data-act=fhxopen]")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => [el._modal.type, el._modal.s, el._modal.r]") == ["fh", "rau", "e_bad"]
    assert not fehler, fehler
    ctx.close()


def test_auswertung_reiter(browser):
    ctx, pg, fehler = _voll(browser)
    assert pg.locator(".fhwb i").count() == 14 and pg.locator(".fhwb i.l").count() == 3, "nicht gezählte Tage bleiben leer"
    pg.click("[data-act=fhtabw][data-k=e]")
    pg.wait_for_timeout(200)
    assert "grobe Schätzung" in pg.locator(".fhau").inner_text()
    pg.click("[data-act=fhtabw][data-k=v]")
    pg.wait_for_timeout(200)
    assert pg.locator("[data-act=n2pev]").count() >= 1
    assert not fehler, fehler
    ctx.close()


def test_kein_anpassen_modus_mehr(browser):
    ctx, pg, fehler = _voll(browser)
    pg.evaluate("() => { el._edit = true; el._render(); }")
    pg.wait_for_timeout(300)
    assert pg.evaluate(f"() => !!{MS}") and pg.evaluate("() => el._edit") is False
    assert pg.locator("#main [data-act=edit]").count() == 0
    assert not fehler, fehler
    ctx.close()


def test_ziel_kette_im_raum_blatt(browser):
    ctx, pg, fehler = _voll(browser)
    pg.click(".fhrk[data-id=e_wz]")
    pg.wait_for_timeout(400)
    assert pg.locator("#modal .fhk span").all_inner_texts() == ["Heizplan\n18°", "Haus-Profil\n−1°", "Wetter\n+0,5°", "Ziel\n17,5°"]
    ctx.close()


def test_raumluft_kommt_aus_dem_backend(browser):
    ctx, pg, _f = _voll(browser)
    pg.evaluate("() => { const S = window.__states, m = S['sensor.modus_wz']; m.attributes.luft = { t: 21.4, rh: 46, taupunkt: 9.3, wand: 17, wandfeuchte: 82, stufe: 2, lueften_hilft: true, minuten: 8 }; m.attributes.ohne_wirkung = true; el.hass = window.__mkHass(S); el._fhMehr = true; el._render(); }")
    pg.wait_for_timeout(300)
    t = pg.locator(".fhwi").inner_text()
    assert "Wohnzimmer: Schimmelgefahr" in t and "Wohnzimmer: Es heizt, wird aber nicht wärmer" in t
    ctx.close()


def test_handy_zeilen_und_nichts_ragt_heraus(browser):
    ctx, pg, fehler = _voll(browser, "iphone")
    assert pg.evaluate("() => el.hasAttribute('n2schmal')") and pg.evaluate(f"() => {MS}.form") == "schmal"
    assert pg.locator(".fhrz").count() == 4 and pg.locator(".fhrk").count() == 0
    zu_breit = "() => [...el.shadowRoot.querySelectorAll('.n2fh *, #modal *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.right > innerWidth + 1; }).map((e) => e.className).slice(0, 5)"
    assert pg.evaluate(zu_breit) == []
    for s in ("", "plan", "fen", "anw", "wet", "mel", "kos", "rau", "ger", "ans"):
        pg.evaluate("(s) => el._fhxAuf(s)", s)
        pg.wait_for_timeout(250)
        assert pg.evaluate(zu_breit) == [], s
    assert not fehler, fehler
    ctx.close()


def test_tablet_modus_waerme_statt_pausenzeit(browser):
    ctx, pg, fehler = _voll(browser)
    pg.evaluate("() => { el._tmMode = () => 'on'; el._tmTouch = () => true; el._tm2T = { fh: 'stats' }; el._render(); }")
    pg.wait_for_timeout(500)
    pg.get_by_text("Heizung", exact=True).first.click()
    pg.wait_for_timeout(400)
    pg.get_by_text("Statistik", exact=True).first.click()
    pg.wait_for_timeout(900)
    t = pg.evaluate("() => el.shadowRoot.querySelector('.tm2stat').textContent")
    assert "Wärme pro Tag" in t and "≈ 1,7 kWh Wärme" in t and "Pausenzeit" not in t
    h = pg.evaluate("() => { const b = el.shadowRoot.querySelector('.tm2stat .fhwb').getBoundingClientRect(); return [b.height, b.bottom <= innerHeight]; }")
    assert h[0] >= 80 and h[1], h
    assert not fehler, fehler
    ctx.close()


def test_fensterschalter_und_eigene_absenkung_im_raum_blatt(browser):
    """Der Text am Schalter nennt den Zustand, der gerade gilt. Die eigene Absenkung heißt nicht „von Hand geändert“."""
    ctx, pg, fehler = _voll(browser)

    def blatt(an, reg, pause="", manuell=False):
        pg.evaluate("""([an, nichts, pause, manuell]) => { const c = el.constructor.prototype._collect;
          el._collect = function (...x) { return c.apply(this, x).map((r) => r.id === 'e_bad' ? { ...r, sw: 'switch.bad', on: an,
            reg: { ziel: 19, raum: 18.6, fenster_nichts: nichts, geraete: [{ e: 'climate.bad', modus: 'heat', soll: 12, ist: 18.7, ventil: 0, extern: true, pause, manuell }] } } : r); }; el._fhrAuf('e_bad'); }""", [an, reg, pause, manuell])
        pg.wait_for_timeout(300)
        return pg.locator("#modal .fhr").inner_text()

    t = blatt(True, False, "fenster")
    assert "Offene Fenster pausieren die Heizung in diesem Raum." in t and "abgesenkt: Fensterpause" in t and "von Hand" not in t, t
    assert "abgesenkt: Der Elektroheizer läuft" in blatt(True, False, "heizer")
    assert "von Hand geändert" in blatt(True, False, "", True)
    assert "„Nichts tun“ eingestellt" in blatt(True, True)
    assert "Die Heizung läuft hier auch bei offenem Fenster weiter." in blatt(False, False)
    blatt(True, False, "fenster")
    if z := os.environ.get("SW_BILD"):
        pg.evaluate("() => { const f = el.shadowRoot.querySelector('#modal .fhxg'); f.scrollIntoView({ block: 'end' }); }")
        pg.wait_for_timeout(300)
        pg.locator("#modal .fhr").screenshot(path=z)
    assert not fehler, fehler
    ctx.close()
