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
    assert sorted(x["entry_id"] for x in w) == ["e_bad", "e_ku", "e_wz"], "Schlafzimmer wird nicht einmal geschrieben"
    bad = next(x for x in w if x["entry_id"] == "e_bad")["options"]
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


def test_abgeschaltete_fuehlernutzung_bleibt_und_ist_in_einfach_sichtbar(seite):
    pg = seite()
    pg.evaluate("() => { el._stModeSet('einfach'); el._fhxAuf('rau', 'e_sz'); }")
    pg.wait_for_timeout(400)
    assert pg.locator("[data-k=rt_dew]").count() >= 1 and pg.locator("[data-k=rt_learn]").count() == 0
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
    assert "Mindestens ein Thermostat" in pg.locator(".fhxc").inner_text()


def test_fehler_beim_speichern_behaelt_den_rest(seite):
    pg = seite(bereich="fen")
    _typ(pg, "[data-k=open_delay][data-r='']", "3")
    pg.evaluate("() => { window.__fehlOpt = 'e_ku'; }")
    _speichern(pg)
    assert pg.evaluate("() => el._fhxN()") == 1 and pg.evaluate("() => Object.keys(el._fhxGeaendert().R)") in (["e_ku"], ["e_ku", "e_wz"])
    pg.evaluate("() => { window.__fehlOpt = ''; }")
    _speichern(pg)
    assert pg.evaluate("() => el._fhxN()") == 0
    assert pg.evaluate("() => Object.values(window.__opt).map((o) => o.open_delay).sort()") == [180, 180, 180, 900]


def test_alles_zusammen_speichern_und_zurueck(seite):
    pg = seite(bereich="anw")
    _typ(pg, "[data-f=fhxp][data-k=temp]", "15")
    pg.evaluate("() => el._fhxAuf('plan')")
    pg.wait_for_timeout(400)
    pg.click(".n2sav button >> nth=2")
    pg.wait_for_timeout(300)
    pg.evaluate("() => { el._fhxNimm('notify_after', '', 30); }")
    w = _speichern(pg)
    assert [x["type"].split("/")[1] for x in w] == ["saetze_set", "set_presence"] + ["set_options"] * 4
    assert w[1]["presence"] == {"temp": 15, "keep_mode": True}
    pg.evaluate("() => { window.__fhw.length = 0; }")
    pg.get_by_text("Rückgängig").first.click()
    pg.wait_for_timeout(800)
    z = pg.evaluate("() => window.__fhw")
    assert z[0]["type"].endswith("saetze_zurueck") and z[1]["presence"]["temp"] == 16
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
