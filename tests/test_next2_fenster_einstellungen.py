"""Modul 1 (2027.1.1n6): alle Einstellungen in einem Blatt, auf der Modulseite und unter Einstellungen › Module."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import fh_daten as F  # noqa: E402
import test_next2_fenster as T  # noqa: E402
import umgebung as U  # noqa: E402

ACT = "([a, k]) => { const b = document.createElement('button'); if (k) b.dataset.k = k; el._act(a, b); }"
WERTE = "(k) => Object.fromEntries(Object.entries(el._fhE.R).map(([i, x]) => [i, x.d[k]]))"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


@pytest.fixture
def seite(browser):
    auf = []

    def neu(groesse="ipad", admin=True, bereich=None):
        ctx, pg, fehler = U.neue_seite(browser, groesse)
        auf.append((ctx, fehler))
        pg.evaluate(T.MOCK)
        F.einrichten(pg, admin)
        U.zeige(pg, "fh")
        if bereich is not None:
            pg.evaluate("(s) => el._fhxAuf(s)", bereich)
            pg.wait_for_timeout(400)
        return pg
    yield neu
    for ctx, fehler in auf:
        assert not fehler, fehler
        ctx.close()


def _typ(pg, feld, wert):
    pg.fill(feld, wert)
    pg.keyboard.press("Tab")
    pg.wait_for_timeout(150)


def _speichern(pg):
    pg.evaluate("() => { window.__fhw.length = 0; }")
    pg.click("[data-act=fhxok]")
    pg.wait_for_timeout(1400)
    return pg.evaluate("() => window.__fhw")


def test_knopf_und_einstellungen_zeigen_dasselbe(seite):
    pg = seite("imac")
    pg.locator("sw-modulseite.n2fh .ek").click()
    pg.wait_for_timeout(500)
    blatt = pg.locator("#modal .fhxl button b").all_inner_texts()
    assert blatt == ["Heizplan", "Fenster", "Anwesenheit", "Wetter & Sommer", "Meldungen", "Verbrauch & Kosten", "Räume", "Geräte", "Ansicht"]
    pg.evaluate(ACT, ["close", ""])
    pg.evaluate(ACT, ["mdst", ""])
    pg.evaluate(ACT, ["fhset", "fen"])
    pg.wait_for_timeout(500)
    assert pg.locator(".stpage .fhxl button b").all_inner_texts() == blatt
    assert pg.locator(".stpage [data-k=open_delay]").count() >= 1


def test_oeffnen_aendert_nichts(seite):
    pg = seite(bereich="fen")
    for s in ("plan", "anw", "wet", "mel", "kos", "rau", "ger", "ans"):
        pg.evaluate("(s) => el._fhxAuf(s)", s)
        pg.wait_for_timeout(150)
        assert pg.evaluate("() => el._fhxN()") == 0, s


def test_haus_wert_laesst_abweichende_raeume_in_ruhe(seite):
    pg = seite(bereich="fen")
    _typ(pg, "[data-k=open_delay][data-r='']", "3")
    assert pg.evaluate(WERTE, "open_delay") == {"e_wz": 180, "e_bad": 180, "e_sz": 900, "e_ku": 180}
    assert "Schlafzimmer weicht ab: 15 Min." in pg.locator(".fhxc").inner_text()
    w = _speichern(pg)
    assert [(x["type"].split("/")[1], x["werte"]) for x in w] == [("raumregeln_set", {"open_delay": 180})], "eine Änderung fürs Haus, die Räume zieht das Backend nach"
    opt = pg.evaluate("() => window.__opt")
    assert opt["e_sz"]["open_delay"] == 900
    bad = opt["e_bad"]
    assert bad["open_delay"] == 180 and bad["action"] == "setback" and bad["room_temp_sensor"] == "sensor.temp_bad" and bad["room_area"] == 8
    assert pg.evaluate("() => el._fhxN()") == 0


def test_angleichen_und_wieder_wie_im_haus(seite):
    pg = seite(bereich="fen")
    pg.click("[data-act=fhxgleich][data-k=action]")
    assert set(pg.evaluate(WERTE, "action").values()) == {"off"}
    pg.click("[data-act=fhxno]")
    pg.wait_for_timeout(300)
    assert pg.evaluate(WERTE, "action")["e_bad"] == "setback"
    pg.evaluate("() => el._fhxAuf('rau', 'e_bad')")
    pg.wait_for_timeout(300)
    pg.click("[data-act=fhxhaus][data-k=action]")
    assert pg.evaluate(WERTE, "action")["e_bad"] == "off"


def test_abgeschaltete_fuehlernutzung_bleibt_und_ist_sofort_sichtbar(seite):
    pg = seite()
    pg.evaluate("() => { el._fhxAuf('rau', 'e_sz'); }")
    pg.wait_for_timeout(400)
    assert pg.locator("[data-k=rt_dew]").first.is_visible() and not pg.locator("[data-k=rt_learn]").first.is_visible()
    pg.evaluate("() => el._fhxNimm('notify_after', 'e_sz', 5)")
    assert _speichern(pg)[0]["options"]["rt_dew"] == "off"


def test_nichts_geht_still_verloren(seite):
    pg = seite(bereich="fen")
    _typ(pg, "[data-k=open_delay][data-r='']", "3")
    for a in ("close", "ortopen", "mdsta"):
        pg.evaluate(ACT, [a, "md"])
        assert pg.evaluate("() => el._modal && el._modal.type") == "fh", a
    assert "Bitte erst speichern oder verwerfen" in pg.locator(".fhxf").inner_text()
    pg.click("[data-act=fhxno]")
    pg.evaluate(ACT, ["close", ""])
    assert pg.evaluate("() => el._modal") is None


def test_raum_ohne_thermostat_wird_nicht_gespeichert(seite):
    pg = seite()
    pg.evaluate("() => el._fhxAuf('rau', 'e_ku')")
    pg.wait_for_timeout(300)
    pg.click("[data-act=fhxweg][data-k=thermostats]")
    assert _speichern(pg) == []
    assert "Hier fehlt ein Thermostat" in pg.locator(".fhxc").inner_text()


def test_raeume_ohne_thermostat_halten_andere_nicht_auf(seite):
    """Ticket 517ae21932: Flur EG und Küche hatten nie ein Thermostat. Trotzdem muss sich das Schlafzimmer speichern lassen – und der Raum selbst."""
    pg = seite()
    pg.evaluate("() => { window.__opt.e_ku.thermostats = []; window.__opt.e_bad.window_sensors = []; el._fhE = null; el._fhxAuf('rau', 'e_sz'); }")
    pg.wait_for_timeout(300)
    pg.evaluate("() => el._fhxNimm('notify_after', 'e_sz', 5)")
    w = _speichern(pg)
    assert [x["entry_id"] for x in w] == ["e_sz"] and pg.evaluate("() => window.__opt.e_sz.notify_after") == 5
    pg.evaluate("() => { el._fhxAuf('rau', 'e_ku'); }")
    pg.wait_for_timeout(300)
    t = pg.locator(".fhxc").inner_text()
    assert "Ohne Thermostat meldet dieser Raum nur offene Fenster" in t and pg.locator(".fhxc .omiss").count() == 0
    pg.evaluate("() => { el._fhxNimm('notify_after', 'e_ku', 7); el._fhxNimm('action', 'e_bad', 'off'); }")
    assert len(_speichern(pg)) == 2 and pg.evaluate("() => [window.__opt.e_ku.notify_after, window.__opt.e_ku.thermostats, window.__opt.e_bad.action]") == [7, [], "off"]
    # Haus-Wert geht weiter an alle, auch an diese Räume
    pg.evaluate("() => el._fhxNimm('open_delay', '', 120)")
    _speichern(pg)
    assert pg.evaluate("() => [window.__opt.e_ku.open_delay, window.__opt.e_bad.open_delay]") == [120, 120]


def test_erstes_thermostat_laesst_sich_zuruecknehmen(seite):
    pg = seite()
    pg.evaluate("() => { window.__opt.e_ku.thermostats = []; el._fhE = null; el._fhxAuf('rau', 'e_ku'); }")
    pg.wait_for_timeout(300)
    pg.evaluate("() => el._fhxNimm('thermostats', 'e_ku', ['climate.neu'])")
    _speichern(pg)
    assert pg.evaluate("() => window.__opt.e_ku.thermostats") == ["climate.neu"]
    pg.get_by_text("Rückgängig").first.click()
    pg.wait_for_timeout(800)
    assert pg.evaluate("() => window.__opt.e_ku.thermostats") == []


@pytest.mark.parametrize("groesse", ["imac", "ipad", "iphone"])
@pytest.mark.parametrize("ziel", ["[data-act=fhxauf][data-k=notify_service]", "[data-act=fhxauf][data-k=air_every]", "[data-act=pkopen] >> nth=2"])
def test_antippen_springt_nicht_nach_oben(seite, groesse, ziel):
    pg = seite(groesse)
    pg.evaluate("() => el._fhxAuf('rau', 'e_bad')")
    pg.wait_for_timeout(500)
    f = pg.locator(".fhxc").locator(ziel).first
    f.evaluate("(e) => e.scrollIntoView({ block: 'center' })")
    pg.wait_for_timeout(150)
    vor, y = pg.evaluate("() => el.shadowRoot.querySelector('.fhxc').scrollTop"), f.bounding_box()["y"]
    assert vor > 20
    f.click()
    pg.wait_for_timeout(500)
    assert abs(pg.evaluate("() => el.shadowRoot.querySelector('.fhxc').scrollTop") - vor) < 3 and abs(f.bounding_box()["y"] - y) < 3
    if groesse != "iphone":   # anderer Bereich beginnt weiter oben
        pg.click(".fhxl [data-k=mel]")
        pg.wait_for_timeout(200)
        assert pg.evaluate("() => el.shadowRoot.querySelector('.fhxc').scrollTop") == 0


def test_fehler_beim_speichern_behaelt_den_rest(seite):
    pg = seite(bereich="fen")
    pg.evaluate("() => { el._fhxNimm('open_delay', 'e_wz', 180); el._fhxNimm('open_delay', 'e_ku', 180); }")
    pg.evaluate("() => { window.__fehlOpt = 'e_ku'; }")
    _speichern(pg)
    assert pg.evaluate("() => el._fhxN()") == 1 and pg.evaluate("() => Object.keys(el._fhxGeaendert().R)") in (["e_ku"], ["e_ku", "e_wz"])
    pg.evaluate("() => { window.__fehlOpt = ''; }")
    _speichern(pg)
    assert pg.evaluate("() => el._fhxN()") == 0
    assert pg.evaluate("() => [window.__opt.e_wz, window.__opt.e_ku, window.__opt.e_bad].map((o) => o.open_delay)") == [180, 180, 300]


def test_alles_zusammen_speichern_und_zurueck(seite):
    pg = seite(bereich="anw")
    _typ(pg, "[data-f=fhxp][data-k=temp]", "15")
    pg.evaluate("() => el._fhxAuf('plan')")
    pg.wait_for_timeout(400)
    pg.click(".n2sav button >> nth=2")
    pg.wait_for_timeout(300)
    pg.evaluate("() => { el._fhxNimm('notify_after', '', 30); }")
    w = _speichern(pg)
    assert [x["type"].split("/")[1] for x in w] == ["saetze_set", "raumregeln_set", "set_presence"]
    assert w[2]["presence"] == {"temp": 15, "keep_mode": True}
    pg.evaluate("() => { window.__fhw.length = 0; }")
    pg.get_by_text("Rückgängig").first.click()
    pg.wait_for_timeout(800)
    z = pg.evaluate("() => window.__fhw")
    assert z[0]["type"].endswith("saetze_zurueck") and next(x for x in z if "presence" in x)["presence"]["temp"] == 16
    assert pg.evaluate("() => new Set(Object.values(window.__opt).map((o) => o.notify_after)).size") == 1
    assert pg.evaluate("() => window.__opt.e_wz.notify_after") == 20


def test_unterfenster_kommt_zurueck(seite):
    pg = seite()
    pg.evaluate("() => el._fhxAuf('rau', 'e_bad')")
    pg.wait_for_timeout(300)
    pg.click("[data-act=fhxplan]")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._modal.type") == "plan"
    pg.evaluate(ACT, ["close", ""])
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => [el._modal.type, el._modal.r]") == ["fh", "e_bad"]


def test_ohne_adminrechte_nur_ansicht(seite):
    pg = seite(admin=False)
    pg.locator("sw-modulseite.n2fh .ek").click()
    pg.wait_for_timeout(400)
    assert pg.locator(".fhxl").count() == 0 and pg.locator("#modal .fhxk h3").inner_text() == "Ansicht"
    assert pg.locator("#modal [data-f=fhx]").count() == 0 and pg.locator("[data-act=fhxgrp]").count() == 0


@pytest.mark.parametrize(("alt", "neu"), [("rg", "wet"), ("gr", "ger"), ("lb", "ger")])
def test_alte_ziele_landen_richtig(seite, alt, neu):
    pg = seite()
    pg.evaluate(ACT, ["fhset", alt])
    assert pg.evaluate("() => el._modal.s") == neu


def test_iphone_liste_dann_bereich(seite):
    pg = seite("iphone", bereich="")
    assert pg.locator(".fhxl button").count() == 9 and pg.locator(".fhxc").count() == 0
    pg.click(".fhxl [data-k=mel]")
    pg.wait_for_timeout(200)
    assert pg.locator(".fhxl").count() == 0 and pg.locator(".fhxk h3").inner_text() == "Meldungen"
    pg.click(".fhxk [data-act=fhxgo]")
    pg.wait_for_timeout(200)
    assert pg.locator(".fhxl button").count() == 9


def test_rueckgaengig_laesst_eigene_werte_stehen(seite):
    """Ein Raum, der schon vorher den neuen Wert hatte, darf beim Zurücknehmen nicht auf den alten Haus-Wert springen."""
    pg = seite(bereich="fen")
    _typ(pg, "[data-k=open_delay][data-r='']", "15")
    _speichern(pg)
    assert pg.evaluate("() => new Set(Object.values(window.__opt).map((o) => o.open_delay)).size") == 1
    pg.get_by_text("Rückgängig").first.click()
    pg.wait_for_timeout(800)
    assert pg.evaluate("() => Object.fromEntries(Object.entries(window.__opt).map(([k, o]) => [k, o.open_delay]))") == {"e_wz": 300, "e_bad": 300, "e_sz": 900, "e_ku": 300}
    assert pg.evaluate("() => window.__haus.open_delay") == 300


def test_neue_berechnung_wird_verglichen_und_eingeschaltet(seite):
    pg = seite(bereich="ger")
    t = pg.locator(".fhxv").inner_text()
    assert "17,5 °C" in t and "75 Min." in t and "110 Min." in t and "Gerade 2 Räume anders" in pg.locator(".fhxc").inner_text()
    pg.click("[data-act=fhxkern]")
    w = _speichern(pg)
    assert w[0]["type"].endswith("set_general") and w[0]["general"]["kern"] == {"neu": True}


def test_praesenz_regeln_nur_mit_melder(seite):
    pg = seite(bereich="anw")
    assert "Präsenzmelder in den Räumen" not in pg.locator(".fhxc").inner_text()
    pg.evaluate("() => { el._fhxNimm('pr_entity', 'e_bad', 'binary_sensor.praesenz_bad'); el._fhxAuf('anw'); }")
    pg.wait_for_timeout(200)
    assert "PRÄSENZMELDER IN DEN RÄUMEN" in pg.locator(".fhxc").inner_text().upper() and pg.locator("[data-k=pr_off_delay][data-r='']").count() == 1
