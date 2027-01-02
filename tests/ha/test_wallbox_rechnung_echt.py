"""Modul 8, Schritt 4, im echten Home Assistant: unterwegs Geladenes in Modul 20 und umgekehrt, die Reihenfolge aus dem Hausplan am Heizstab."""
import time

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.util import dt as dt_util  # noqa: E402
from test_protokoll_echt import D, _wasser, haus  # noqa: E402, F401


async def test_unterwegs_einmal_eintragen_genuegt(haus):  # noqa: F811
    from custom_components.fenster_heizung import energiebuch_weitere as EW
    from custom_components.fenster_heizung.api import _away_m20
    from custom_components.fenster_heizung.away_logic import clean_away
    S = haus.h.data[D]
    M, W = S["module_fest"], S["wasser"]
    await W.async_set_modules({**W.modules, "on": {**W.modules["on"], "abrechnung": True}})
    assert "away" in S, "beim Start geladen, nicht erst mit der Auswertung"
    ruf = lambda cmd, d: M.async_call("abrechnung", cmd, d, True)  # noqa: E731
    tag = dt_util.now().strftime("%Y-%m-%d")
    r = await ruf("car", {"car": {"name": "BYD", "antrieb": "elektro", "m8": "BYD"}})
    vid = r["saved"]
    S["away"] = clean_away({"rows": [{"id": "a1", "d": tag, "o": "Autohof", "kwh": 30, "eur": 15}]})
    alle = lambda r: {f["id"]: f["eintraege"] for f in r["fahrzeuge"]}  # noqa: E731
    e = alle(await ruf("entries", {}))[vid]
    assert [(x["art"], x["menge"], x["betrag"], x["src"]) for x in e] == [("laden_weg", 30.0, 15.0, "modul8")]
    assert EW.quelle(haus.h)["einzeln"][0]["art"] == "weg" and EW.quelle(haus.h)["einzeln"][0]["eur"] == 15
    assert _away_m20(haus.h) == {"m20": [], "m20autos": ["BYD"]}
    # in Modul 20 eingetragen: erscheint in Modul 8, aber nicht doppelt
    await ruf("entry", {"vid": vid, "entry": {"t": f"{tag}T18:00", "art": "laden_weg", "menge": 22, "betrag": 13}})
    assert [(x["kwh"], x["eur"], x["veh"]) for x in _away_m20(haus.h)["m20"]] == [(22.0, 13.0, "BYD")]
    await ruf("entry", {"vid": vid, "entry": {"t": f"{tag}T12:30", "art": "laden_weg", "menge": 30, "betrag": 15}})   # dieselbe Ladung noch einmal
    assert len(alle(await ruf("entries", {}))[vid]) == 2 and len(_away_m20(haus.h)["m20"]) == 1
    # zweites Auto: ohne Zuordnung zählt ein neuer Eintrag nirgends doppelt
    await ruf("car", {"car": {"name": "Zoe", "antrieb": "elektro", "m8": "Zoe"}})
    S["away"] = clean_away({"rows": [{"id": "b1", "d": tag, "kwh": 9, "eur": 4}, {"id": "b2", "d": tag, "kwh": 8, "eur": 3, "veh": "Zoe"}]})
    x = alle(await ruf("entries", {}))
    assert [len(v) for v in x.values()] == [2, 1]


async def test_heizstab_bekommt_die_sonne_vor_dem_auto(haus):  # noqa: F811
    h = haus.h
    await _wasser(haus)
    from custom_components.fenster_heizung.kern import sonne
    kern = h.data[D]["kern"]
    kern.next_erlaubt = lambda: True
    h.states.async_set("sensor.netz", "1500", {"unit_of_measurement": "W"})
    await haus.vor(minutes=8)
    assert h.states.get("switch.stab").state == "off"
    h.states.async_set("sensor.netz", "0", {"unit_of_measurement": "W"})
    assert h.data[D][sonne._KEY]["ww"][0] == 0   # noqa: SLF001
    wb = h.data[D].get("wallbox")
    alt, wb._sonne_last = wb._sonne_last, lambda: 2300.0   # das Auto nimmt gerade den ganzen Überschuss
    try:
        kern.hausplan.cfg["rang"] = ["auto", "akku", "ww", "geraete", "heizer", "entf", "einspeisen"]
        await haus.vor(minutes=6)
        assert h.states.get("switch.stab").state == "off", "das Auto steht vorne"
        kern.hausplan.cfg["rang"] = ["ww", "auto", "akku", "geraete", "heizer", "entf", "einspeisen"]
        await haus.vor(minutes=3)
        assert h.states.get("switch.stab").state == "on", "der Heizstab steht vorne, das Auto macht Platz"
        assert h.data[D][sonne._KEY]["ww"][0] == 2000 and time.time() - h.data[D][sonne._KEY]["ww"][1] < 120   # noqa: SLF001
        await kern.hausplan.not_aus("Alex")
        h.states.async_set("sensor.netz", "1500", {"unit_of_measurement": "W"})
        await haus.vor(minutes=8)
        assert h.states.get("switch.stab").state == "off", "nach „Alles stoppen“ gilt die Reihenfolge nicht"
    finally:
        wb._sonne_last = alt
