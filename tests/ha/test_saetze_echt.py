"""next2 N8 – Sätze, Vorlagen, „Immer so“ und Haus-Profile in der vollständigen Integration in einem echten Home Assistant."""
from __future__ import annotations

import copy
from datetime import timedelta
from unittest.mock import patch

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from test_protokoll_echt import D, _auto, _wasser, haus  # noqa: E402, F401
from homeassistant.util import dt as dt_util  # noqa: E402


@pytest.fixture
async def alles(haus):  # noqa: F811
    """Alle zwölf Module mit Daten: Warmwasser, Wallbox mit Fahrzeug, Energie, Geräte, Müll, Abrechnungen."""
    h, S = haus.h, haus.h.data[D]
    await _wasser(haus)
    await _auto(haus)
    ww = S["wasser"]
    h.states.async_set("switch.pumpe", "off")
    await ww.async_set_cfg({**ww.cfg, "ent": {**ww.cfg["ent"], "pump": "switch.pumpe"}})
    await ww.async_set_modules({**copy.deepcopy(ww.modules), "gs": {"devices": [{"id": "wm", "name": "Waschmaschine", "ent": "sensor.wm", "thr": 5, "end": 3}]}})
    await S["haus"].async_set({"energy": {"ent": {"pv": "sensor.pv", "grid": "sensor.netz", "bat": "sensor.akku"}}})
    await S["wallbox"].async_set({"vehicles": [{"id": "id4", "name": "ID.4", "ids": [], "mode": "pv", "limit": 80}], "defVeh": "id4"})
    A = S["module_fest"]
    await ww.async_set_modules({**ww.modules, "on": {**ww.modules["on"], "mu": True, "abrechnung": True}})
    await h.async_block_till_done()
    assert {"muell", "abrechnung"} <= set(A.live), A.err
    await S["muell"].async_set({**S["muell"].cfg, "push": {"on": False, "to": ["notify.alex"], "btn": True}})
    with patch.object(type(S["fluss"]), "sponsor", lambda self: True):
        yield haus


ALLE = ["fh", "ww", "ev", "wx", "en", "gs", "sf", "dt", "sp", "mu", "ef", "abrechnung"]


def _drin(alt, neu, pfad=""):
    """Alles aus `alt` steht unverändert in `neu`. Felder, die ein Modul beim ersten Speichern selbst ergänzt, zählen nicht."""
    if isinstance(alt, dict) and isinstance(neu, dict):
        return [x for k in alt if k != "since" for x in _drin(alt[k], neu.get(k), f"{pfad}.{k}")]
    return [] if alt == neu else [(pfad, alt, neu)]


def _anders(fd):
    """Ein anderer gültiger Wert für dieses Feld."""
    v = fd["v"]
    if fd["art"] == "zeit":
        h, m = v.split(":")
        return f"{h}:{(int(m) + 5) % 60:02d}"
    if fd["art"] == "zahl":
        n = v + fd["step"]
        n = n if n <= fd["max"] else v - fd["step"]
        return round(n, 2)
    if fd["art"] == "wahl":
        return next(w for w, _ in fd["opt"] if w != v)
    return "sensor.neu"


def _felder(b):
    return [t for s in b["saetze"] for t in s["teile"] if isinstance(t, dict) and "p" in t]


@pytest.mark.parametrize("modul", ALLE)
async def test_jedes_feld_speichert_und_laesst_sich_zuruecknehmen(alles, modul):
    S = alles.h.data[D]["kern"].saetze
    vorher = await S.stand(modul)
    b = await S.blatt(modul)
    assert b["saetze"] and not b["geaendert"] and not b["fehler"]
    assert (await S.setzen(modul, {}, {}, "Alex"))["id"] is None and await S.stand(modul) == vorher   # Öffnen ändert nichts
    felder = _felder(b)
    assert felder
    for fd in felder:
        neu = _anders(fd)
        e = await S.blatt(modul, {fd["p"]: neu})
        assert not e["fehler"], (fd, neu, e["fehler"])
        assert e["geaendert"] and e["neu"], (fd["p"], e["neu"])
        assert not _drin(vorher, await S.stand(modul)), "Entwurf darf nichts speichern"
        r = await S.setzen(modul, {fd["p"]: neu}, {fd["p"]: fd["v"]}, "Alex")
        await alles.h.async_block_till_done()
        n = await S.blatt(modul)
        jetzt = next((x for x in _felder(n) if x["p"] == fd["p"]), None)
        assert jetzt and jetzt["v"] == neu, (fd["p"], neu, jetzt)
        assert n["zuletzt"]["wer"] == "Alex" and n["zuletzt"]["text"]
        await S.zurueck(r["id"])
        await alles.h.async_block_till_done()
        assert not _drin(vorher, await S.stand(modul)), fd["p"]


@pytest.mark.parametrize("modul,k", [(m, k) for m in ("fh", "ww", "ev") for k in ("komfort", "ausgewogen", "sparen")] + [("wx", k) for k in ("frueh", "ausgewogen", "ernst")])
async def test_jede_vorlage(alles, modul, k):
    S = alles.h.data[D]["kern"].saetze
    vorher = await S.stand(modul)
    leg = copy.deepcopy(alles.h.data[D]["wasser"].cfg["leg"])
    v = next(x for x in (await S.blatt(modul))["vorlagen"] if x["k"] == k)
    e = await S.blatt(modul, v["werte"])
    assert not e["fehler"], e["fehler"]
    r = await S.setzen(modul, v["werte"], {}, "Alex")
    await alles.h.async_block_till_done()
    b = await S.blatt(modul)
    assert [x["k"] for x in b["vorlagen"] if x["an"]] == [k]
    assert alles.h.data[D]["wasser"].cfg["leg"] == leg
    if r["id"]:
        await S.zurueck(r["id"])
        await alles.h.async_block_till_done()
        assert not _drin(vorher, await S.stand(modul))


async def test_vorlagenwerte_wie_vereinbart(alles):
    """Seite 3 der Vorschau vom 22.12.2026."""
    S, h = alles.h.data[D]["kern"].saetze, alles.h.data[D]
    v = {x["k"]: x["werte"] for x in (await S.blatt("ww"))["vorlagen"]}
    await S.setzen("ww", v["sparen"], {}, "A")
    c = h["wasser"].cfg
    assert c["heat"] == {"low": 42, "wd": [{"from": "05:30", "to": "07:00", "temp": 50}, {"from": "18:00", "to": "21:00", "temp": 50}], "we": [{"from": "07:30", "to": "09:30", "temp": 50}, {"from": "18:00", "to": "21:00", "temp": 50}]}
    assert c["circ"]["mode"] == "interval" and c["circ"]["every"] == 30
    v = {x["k"]: x["werte"] for x in (await S.blatt("fh"))["vorlagen"]}
    await S.setzen("fh", v["sparen"], {}, "A")
    assert [(e["time"], e["temp"]) for e in alles.raum["bad"].plan_dict()["entries"]] == [("06:00", 20), ("08:00", 17), ("16:00", 20), ("22:00", 17)] and h["presence"].data["temp"] == 15
    v = {x["k"]: x["werte"] for x in (await S.blatt("ev"))["vorlagen"]}
    await S.setzen("ev", v["komfort"], {}, "A")
    c = h["wallbox"].cfg
    assert (c["vehicles"][0]["mode"], c["plan"], c["planOn"], c["planTime"], c["planSoc"], c["batOn"]) == ("minpv", True, False, "07:00", 80, False)


async def test_raum_mit_abstand_und_raum_ohne_haekchen(alles):
    S = alles.h.data[D]["kern"].saetze
    tage = list(range(7))
    await alles.raum["flur"].async_set_plan(True, [{"days": tage, "time": "06:00", "temp": 19}, {"days": tage, "time": "22:00", "temp": 15}])
    b = await S.blatt("fh")
    assert [(r["name"], r["an"], r["kuehler"]) for r in b["raeume"]] == [("Bad", True, 0), ("Flur", True, 2.0)]
    e = await S.blatt("fh", {"plan.wk.0.temp": 20.0})
    assert e["anzahl"] == 2
    await S.setzen("fh", {"plan.wk.0.temp": 20.0}, {}, "A")
    assert [x["temp"] for x in alles.raum["bad"].plan_dict()["entries"]] == [20, 17] and [x["temp"] for x in alles.raum["flur"].plan_dict()["entries"]] == [18, 15]
    b = await S.blatt("fh")
    bad = next(r["id"] for r in b["raeume"] if r["name"] == "Bad")
    vor = alles.raum["flur"].plan_dict()
    await S.setzen("fh", {"plan.wk.0.temp": 22.0, "wahl": [bad]}, {}, "A")
    assert alles.raum["flur"].plan_dict() == vor and alles.raum["bad"].plan_dict()["entries"][0]["temp"] == 22


async def test_eigener_plan_je_tag_wird_nie_still_ueberschrieben(alles):
    S = alles.h.data[D]["kern"].saetze
    await alles.raum["flur"].async_set_plan(True, [{"days": [0], "time": "05:00", "temp": 24}, {"days": [1, 2, 3, 4, 5, 6], "time": "08:00", "temp": 20}])
    vor = alles.raum["flur"].plan_dict()
    b = await S.blatt("fh")
    r = next(x for x in b["raeume"] if x["name"] == "Flur")
    assert not r["an"] and r["unter"] == "eigener Plan"
    await S.setzen("fh", b["vorlagen"][2]["werte"], {}, "A")
    assert alles.raum["flur"].plan_dict() == vor


async def test_fehler_und_konflikt(alles):
    from custom_components.fenster_heizung.kern.saetze import SatzFehler
    S = alles.h.data[D]["kern"].saetze
    e = await S.blatt("ww", {"heat.wd.0.to": "04:00"})
    assert e["fehler"] == ["Speicher Montag bis Freitag: Das Ende muss nach dem Beginn liegen."]
    with pytest.raises(SatzFehler):
        await S.setzen("ww", {"heat.wd.0.to": "04:00"}, {}, "A")
    with pytest.raises(SatzFehler, match="Erlaubt sind 30 °C bis 55 °C"):
        await S.setzen("ww", {"heat.low": 90}, {}, "A")
    with pytest.raises(SatzFehler, match="Unbekanntes Feld"):
        await S.setzen("ww", {"leg.on": False}, {}, "A")        # Legionellenschutz ist hier nicht einstellbar
    with pytest.raises(SatzFehler, match="jemand anderes"):
        await S.setzen("ww", {"heat.low": 45}, {"heat.low": 40}, "A")
    r = await S.setzen("ww", {"heat.low": 45}, {"heat.low": 42}, "A")
    await S.setzen("ww", {"heat.low": 46}, {}, "B")
    with pytest.raises(SatzFehler, match="noch etwas geändert"):
        await S.zurueck(r["id"])


# ---------------------------------------------------------------- „Immer so“
async def _immer(haus, a, m=""):  # noqa: F811
    e = haus.p.p.finde(next(x["id"] for x in haus.liste(m) if x["a"] == a))
    S = haus.h.data[D]["kern"].saetze
    vorschau = await S.immer(e, "Alex")
    fest = await S.immer(e, "Alex", True)
    await haus.h.async_block_till_done()
    assert fest == vorschau
    return fest, S


async def test_immer_so_fenster(haus):  # noqa: F811
    haus.h.states.async_set("binary_sensor.bad", "on")
    await haus.vor(seconds=90)
    await haus.zurueck("pause")
    r, S = await _immer(haus, "pause")
    assert r["bisher"] == "Bad: Bei offenem Fenster pausiert die Heizung nach 1 Min." and "heizt es weiter" in r["neu"]
    e = next(x for x in haus.h.config_entries.async_entries(D) if x.title == "Bad")
    assert e.runtime_data.cfg["action"] == "keep"
    R = S.regeln()
    assert len(R) == 1 and R[0]["wer"] == "Alex" and R[0]["bisher"] == r["bisher"]
    await S.zurueck(R[0]["id"])
    await haus.h.async_block_till_done()
    e = next(x for x in haus.h.config_entries.async_entries(D) if x.title == "Bad")
    assert e.runtime_data.cfg["action"] == "off" and S.regeln() == []


async def test_immer_so_heizplan(haus):  # noqa: F811
    await haus.um(22)
    n = next(x["id"] for x in haus.liste("fh") if x["titel"].startswith("Bad"))
    await haus.p.zurueck(n, "Alex")
    S = haus.h.data[D]["kern"].saetze
    r = await S.immer(haus.p.p.finde(n), "Alex", True)
    assert r["bisher"] == "Bad: ab 22:00 Uhr 17 °C" and r["neu"] == "Bad: ab 22:00 Uhr 21 °C"
    assert [e["temp"] for e in haus.raum["bad"].plan_dict()["entries"]] == [21, 21]


async def test_immer_so_warmwasser_und_heizstab(haus):  # noqa: F811
    ww = await _wasser(haus)
    await haus.zurueck("stab_an")
    r, _ = await _immer(haus, "stab_an")
    assert ww.cfg["pv"]["on"] is False and "keinen Sonnenstrom" in r["neu"]
    await haus.um(12)
    await haus.zurueck("plan")
    r, _ = await _immer(haus, "plan", "ww")
    assert r == {"bisher": "Montag bis Freitag von 5:00 bis 12:00: 55 °C", "neu": "Montag bis Freitag von 5:00 bis 23:59: 55 °C", "modul": "ww"}
    assert ww.cfg["heat"]["wd"] == [{"from": "05:00", "to": "23:59", "temp": 55}]


# ---------------------------------------------------------------- Haus-Profile
async def test_profil_sparen_ueberdeckt_und_hinterlaesst_nichts(alles):
    K, h = alles.h.data[D]["kern"], alles.h.data[D]
    cfg = {m: await K.saetze.stand(m) for m in ("fh", "ww", "ev", "sf")}
    assert alles.soll() == 21
    s = await K.profil.async_set({"profil": "sparen", "tage": 3}, "Alex")
    await alles.vor(minutes=1)
    assert s["aktiv"] == "sparen" and alles.soll() == 20 and alles.soll("climate.flur") == 20
    assert h["wasser"].gilt()["heat"]["wd"][0]["temp"] == 50 and h["wallbox"]._eff_cfg(h["wallbox"].who)["mode"] == "pv"
    assert {m: await K.saetze.stand(m) for m in cfg} == cfg                    # gespeichert bleibt alles
    e = alles.e("an")
    assert e["titel"] == "Profil „Sparen“ eingeschaltet" and e["geht"]
    assert not [x for x in alles.liste("fh") if x["a"] in ("plan", "wetter")]   # kein zweiter Grund für dieselbe Sache
    alles.f.tick(timedelta(days=3))
    await alles.vor(minutes=2)
    assert K.profil.jetzt() == "" and alles.liste("hp")[0]["a"] == "aus"
    await alles.um(9)
    assert alles.soll() == 21 and {m: await K.saetze.stand(m) for m in cfg} == cfg


async def test_profil_rueckgaengig(alles):
    K = alles.h.data[D]["kern"]
    await K.profil.async_set({"profil": "sparen"}, "Alex")
    assert await alles.zurueck("an") == "Es gelten wieder deine normalen Einstellungen"
    assert K.profil.jetzt() == "" and alles.soll() == 21 and len(alles.liste("hp")) == 1 and not alles.e("an")["haelt"]


async def test_profil_urlaub_ist_der_urlaub_der_anwesenheit(alles):
    K, h = alles.h.data[D]["kern"], alles.h.data[D]
    heute = dt_util.now().date()
    h["presence"].data["temp"]
    await K.profil.async_set({"profil": "urlaub", "von": heute.isoformat(), "bis": (heute + timedelta(days=3)).isoformat()}, "Alex")
    await alles.vor(minutes=1)
    assert h["presence"].effective() == "vacation" and K.profil.jetzt() == "urlaub" and alles.soll() == 16
    g = h["wasser"].gilt()
    assert g["heat"]["wd"] == [] and g["circ"]["mode"] == "off" and h["wasser"]._info["want"] == 42 and g["leg"] == h["wasser"].cfg["leg"]
    alles.h.services.async_register("notify", "mobile_app_oma", lambda c: None)
    assert K.profil.alarm_an(["notify.alex"]) == ["notify.alex", "notify.mobile_app_oma"]
    alles.f.move_to(dt_util.now().replace(hour=8, minute=0) + timedelta(days=3))
    await alles.vor(minutes=1)
    g = h["wasser"].gilt()                                                     # Tag der Rückkehr
    assert g["heat"] == h["wasser"].cfg["heat"] and g["leg"]["day"] == dt_util.now().weekday()
    await alles.um(12, 1)
    assert K.profil.jetzt() == "" and alles.soll() == 21 and K.profil.alarm_an(["notify.alex"]) == ["notify.alex"]


async def test_profil_gaeste(alles):
    K, h = alles.h.data[D]["kern"], alles.h.data[D]
    ids = {e.title: e.entry_id for e in alles.h.config_entries.async_entries(D)}
    await alles.raum["flur"].async_set_plan(True, [{"days": list(range(7)), "time": "00:00", "temp": 15}])
    assert alles.soll("climate.flur") == 15
    await K.profil.async_set({"gast": ids["Flur"], "wie": ids["Bad"], "profil": "gaeste", "tage": 1}, "Alex")
    await alles.vor(minutes=1)
    assert alles.soll("climate.flur") == 21 and alles.soll() == 21
    assert h["wasser"].gilt()["heat"]["wd"] == [{"from": "05:00", "to": "22:00", "temp": 55}]
    assert h["wallbox"]._eff_cfg({"kind": "guest", "name": "Gast", "mode": "off", "limit": 80})["mode"] == "pv"
    await alles.um(22)
    assert alles.soll("climate.flur") == 17                                    # folgt dem Plan des anderen Raums
    await K.profil.async_set({"profil": ""}, "Alex")
    assert alles.soll("climate.flur") == 15


async def test_profil_automatik_nur_fuer_sponsoren(alles):
    K, h = alles.h.data[D]["kern"], alles.h.data[D]
    await K.profil.async_set({"auto": {"weg": True}})
    assert K.profil.d["auto"]["weg"] is False
    with patch.object(type(K.profil), "sponsor", lambda self: True):
        await K.profil.async_set({"auto": {"weg": True}})
        await alles.vor(minutes=1)
        await h["presence"].async_set({"mode": "away"})
        await alles.vor(minutes=2)
        assert K.profil.jetzt() == "sparen" and alles.e("an")["unter"] == "Alle sind weg"
        await alles.zurueck("an")
        await alles.vor(minutes=3)
        assert K.profil.jetzt() == ""                                          # zurückgenommen gilt für diese Abwesenheit
        await h["presence"].async_set({"mode": "home"})
        await alles.vor(minutes=2)
        await h["presence"].async_set({"mode": "away"})
        await alles.vor(minutes=2)
        assert K.profil.jetzt() == "sparen"
        await h["presence"].async_set({"mode": "home"})
        await alles.vor(minutes=2)
        assert K.profil.jetzt() == ""


async def test_profil_urlaub_aus_dem_kalender(alles):
    from homeassistant.core import SupportsResponse
    K, h = alles.h.data[D]["kern"], alles.h.data[D]
    morgen = dt_util.now().date() + timedelta(days=1)
    ende = morgen + timedelta(days=7)
    alles.h.services.async_register("calendar", "get_events", lambda c: {"calendar.fam": {"events": [{"summary": "Urlaub Ostsee", "start": morgen.isoformat(), "end": (ende + timedelta(days=1)).isoformat()}]}}, supports_response=SupportsResponse.ONLY)
    with patch.object(type(K.profil), "sponsor", lambda self: True):
        await K.profil.async_set({"auto": {"kal": "calendar.fam"}})
        await alles.vor(minutes=2)
        p = h["presence"].data
        assert (p["mode"], p["from"], p["to"]) == ("vacation", morgen.isoformat(), ende.isoformat()) and K.profil.snapshot()["urlaub"]["geplant"]
        await h["presence"].async_set({"mode": "home"})                       # von Hand beendet: kommt nicht wieder
        await alles.vor(minutes=40)
        assert h["presence"].data["mode"] == "home"
