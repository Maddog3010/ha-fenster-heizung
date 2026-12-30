"""Seite Energiebuch in der vollständigen Integration (echtes Home Assistant): Kacheln aus der echten Statistik, Summe, Befehl für die Oberfläche."""
from __future__ import annotations

import inspect
from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import patch

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.util import dt as dt_util  # noqa: E402
from test_protokoll_echt import D, haus  # noqa: E402, F401


def _tag(tage=0):
    return (dt_util.now() - timedelta(days=tage)).strftime("%Y-%m-%d")


async def _befehl(h, start, end):
    """Den angemeldeten Befehl aufrufen, wie es die Oberfläche tut."""
    from custom_components.fenster_heizung.api import ws_energiebuch_get as fn
    msg = {"id": 1, "type": "fenster_heizung/energiebuch_get", "start": start, "end": end}
    antwort = {}
    con = SimpleNamespace(send_result=lambda _i, r: antwort.update(r=r), send_error=lambda _i, c, _t: antwort.update(r=c))
    await inspect.unwrap(fn)(h, con, msg)
    return antwort["r"]


async def test_uebersicht_ueber_den_befehl(haus):  # noqa: F811
    h = haus.h
    eb, ef = h.data[D]["ebuch"], h.data[D]["fluss"]
    d1, d0 = _tag(2), _tag(1)
    v = [0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0]
    for d in (d1, d0):
        eb.hours[d] = {str(x): list(v) for x in range(24)}
        eb.days[d] = [x * 24 for x in v]
        eb.khours[d] = {str(x): [0.5 if x == 3 else 0.2, 0.0, 0.5 if x == 3 else 0.2, 1.0, 0.0, 1.0, 0.0] for x in range(24)}
        eb.kdays[d] = [5.1, 0.0, 5.1, 24.0, 0.0, 24.0, 0.0]
    eb.first = dt_util.start_of_local_day(dt_util.now() - timedelta(days=5)).timestamp()
    h.states.async_set("sensor.kuehl", "100", {"unit_of_measurement": "W", "state_class": "measurement"})
    from custom_components.fenster_heizung.hausfluss import clean_cfg
    ef.cfg = clean_cfg({"nodes": {"right_1": {"name": "Kühlschränke", "image": "hd:fridge", "flow": "consume", "power": "sensor.kuehl"}}})
    rufe = []

    def statistik(_h, a, b, ids, period, units, types):
        rufe.append((a, b, set(ids), period, units, types))
        t = a
        out = []
        while t < b:
            out.append({"start": t.timestamp(), "mean": 100.0})
            t += timedelta(hours=1)
        return {"sensor.kuehl": out}

    class Inst:
        async def async_add_executor_job(self, f, *a):
            return f(*a)
    with patch("homeassistant.components.recorder.get_instance", return_value=Inst()), patch("homeassistant.components.recorder.statistics.statistics_during_period", statistik):
        r = await _befehl(h, d1, _tag())
        z = {x["id"]: x for x in r["zeilen"]}
        assert z["ef"]["teile"][0]["name"] == "Kühlschränke" and z["ef"]["kwh"] == pytest.approx(4.8) and z["ef"]["eur"] == pytest.approx(2 * 0.1 * 5.1)
        assert r["haus"]["bez"] == pytest.approx(10.2) and sum(x["eur"] for x in r["zeilen"]) + r["rest"]["eur"] == pytest.approx(10.2) and not r["mehr"] and not r["ohne"]
        assert eb.kacheln[d1]["sensor.kuehl"][2] == pytest.approx(2.4), "abgeschlossene Tage bleiben gespeichert"
        n = len(rufe)
        await _befehl(h, d1, _tag())
        assert len(rufe) == n, "abgeschlossene Tage werden nicht noch einmal geholt"
        assert await _befehl(h, "2026-13-40", "2026-13-41") == "bad_date"


async def test_auswertung_und_merken(haus):  # noqa: F811
    from custom_components.fenster_heizung import api
    h = haus.h
    eb = h.data[D]["ebuch"]
    eb.first = dt_util.start_of_local_day(dt_util.now() - timedelta(days=5)).timestamp()
    for i in (2, 1):
        d, v = _tag(i), [0.5, 0.0, 1.0, 0.0, 0.0, 0.5, 1.0, 0.0, 0.0, 0.0, 0.0]
        eb.hours[d] = {str(x): list(v) for x in range(24)}
        eb.days[d] = [x * 24 for x in v]
        eb.khours[d] = {str(x): [0.2, 0.0, 0.3, 1.0, 0.0, 1.5, 0.0] for x in range(24)}
        eb.kdays[d] = [4.8, 0.0, 7.2, 24.0, 0.0, 36.0, 0.0]

    async def ruf(fn, nutzer="u1", **k):
        antwort = {}
        con = SimpleNamespace(user=SimpleNamespace(id=nutzer), send_result=lambda _i, r: antwort.update(r=r), send_error=lambda _i, c, _t: antwort.update(r=c))
        await inspect.unwrap(fn)(h, con, {"id": 1, **k})
        return antwort["r"]
    r = await ruf(api.ws_energiebuch_auswertung, start=_tag(2), end=_tag(-3), je="tag")
    assert len(r["b"]) == 3 and r["b"][0]["s"] == _tag(2) and r["merk"] == [] and r["ab"]["alle"] == _tag(5), "Tage in der Zukunft entstehen nicht"
    s = sum(w[0] for b in r["b"] for i, w in b["w"].items() if ":" not in i)
    ueb = await _befehl(h, _tag(2), _tag(-1))
    assert s == pytest.approx(ueb["haus"]["bez"]) and s >= 9.6
    u = await ruf(api.ws_energiebuch_auswertung, start=_tag(2), end=_tag(), je="uhrzeit")
    assert u["tage"] == 2 and u["b"][7]["w"]["alle"] == pytest.approx([0.4, 2, 1, 0, 0.2])
    assert await ruf(api.ws_energiebuch_auswertung, start=_tag(), end=_tag(1), je="tag") == "bad_date"
    x = {"name": "Mein Auto", "was": "eur", "von": "ev", "wann": "jahr", "je": "monat", "mit": ""}
    assert api._EB_SATZ({**x, "name": " Mein Auto "}) == x
    await ruf(api.ws_energiebuch_merken, liste=[x])
    assert (await ruf(api.ws_energiebuch_auswertung, start=_tag(2), end=_tag(), je="tag"))["merk"] == [x] and eb.merk == {"u1": [x]}
    assert (await ruf(api.ws_energiebuch_auswertung, "u2", start=_tag(2), end=_tag(), je="tag"))["merk"] == []
    await ruf(api.ws_energiebuch_merken, liste=[])
    assert eb.merk == {}


async def test_weitere_kosten_und_buchungen(haus):  # noqa: F811
    from custom_components.fenster_heizung import api
    from custom_components.fenster_heizung.module.abrechnung import logic as L
    h = haus.h
    eb, wa = h.data[D]["ebuch"], h.data[D]["wartung"]
    eb.first = dt_util.start_of_local_day(dt_util.now() - timedelta(days=5)).timestamp()
    wa.tasks.append({"id": "x1", "name": "Filter", "hist": [{"d": _tag(1), "cost": 14.95}]})
    ab = SimpleNamespace(data=L.clean_data({"contracts": [{"id": "st1", "sparte": "strom", "beginn": _tag(400), "periods": [{"ab": _tag(400), "ap": 30, "gp": 10}]}]}))
    alt = h.data[D].get("abrechnung")
    h.data[D]["abrechnung"] = ab
    try:
        with patch("custom_components.fenster_heizung.modul_basis.modul_an", return_value=True):
            r = await _befehl(h, _tag(2), _tag(-1))
            x = {w["id"]: w["eur"] for w in r["weitere"]}
            assert x["wartung"] == 14.95 and x["strom"] == pytest.approx(10 * 12 * 3 / 365, abs=0.001)
            antwort = {}
            con = SimpleNamespace(send_result=lambda _i, z: antwort.update(r=z), send_error=lambda _i, c, _t: antwort.update(r=c))
            await inspect.unwrap(api.ws_energiebuch_buchungen)(h, con, {"id": 1, "start": _tag(2), "end": _tag(-1)})
            assert [b["name"] for b in antwort["r"]["b"] if b["m"] == "wa"] == ["Filter"] and antwort["r"]["fest"][0]["name"] == "Grundpreis Strom"
            await inspect.unwrap(api.ws_energiebuch_auswertung)(h, con, {"id": 1, "start": _tag(2), "end": _tag(-1), "je": "tag"})
            assert sum(b["w"]["wk"][0] for b in antwort["r"]["b"]) == pytest.approx(sum(x.values()), abs=0.001) and "wk:strom" in antwort["r"]["namen"]
    finally:
        wa.tasks.pop()
        h.data[D].pop("abrechnung", None)
        if alt is not None:
            h.data[D]["abrechnung"] = alt


async def test_monate_sichern_einstellung_und_meldung(haus):  # noqa: F811
    from custom_components.fenster_heizung import api, energiebuch_module as M
    from custom_components.fenster_heizung.kern import ergebnis_logic as L, ergebnisse as E
    h = haus.h
    eb = h.data[D]["ebuch"]
    heute = dt_util.now().date()
    vor = L.monat_vor(heute.isoformat()[:7])
    d = f"{vor}-10"
    eb.first = dt_util.start_of_local_day(dt_util.now() - timedelta(days=70)).timestamp()
    eb.days[d] = [10.0, 0.0, 24.0, 5.0, 0.0, 15.0, 24.0, 0.0, 5.0, 0.0, 0.0]
    eb.kdays[d] = [7.2, 0.4, 10.2, 24.0, 5.0, 34.0, 0.0]
    eb.mon_tag = ""
    assert await M.monate_sichern(h, eb) >= 1 and eb.monate[vor]["o"]["haus"]["bez"] == pytest.approx(7.2) and eb.monate[vor]["m"]["haus"]["entg"] == pytest.approx(0.8)
    assert await M.monate_sichern(h, eb) == 0, "nur einmal am Tag"
    antwort = {}
    con = SimpleNamespace(user=SimpleNamespace(id="u", is_admin=True), send_result=lambda _i, r: antwort.update(r=r), send_error=lambda _i, c, _t: antwort.update(r=c))
    await inspect.unwrap(api.ws_energiebuch_set)(h, con, {"id": 1, "entg": True})
    r = await _befehl(h, f"{vor}-01", f"{heute.isoformat()[:7]}-01")
    assert r["entg"] and r["haus"]["entg"] == pytest.approx(0.8)
    await inspect.unwrap(api.ws_energiebuch_set)(h, con, {"id": 1, "entg": False})
    await inspect.unwrap(api.ws_energiebuch_auswertung)(h, con, {"id": 1, "start": "2020-01-01", "end": _tag(-1), "je": "monat"})
    assert antwort["r"]["start"][:7] <= vor and antwort["r"]["start"] > "2020-01-01" and len(antwort["r"]["b"]) >= 2
    dienst = h.data[D]["kern"].ergebnisse
    assert dienst.werte()[d]["eur"] == pytest.approx(6.8), "der Bericht nimmt die Kosten aus dem Energiebuch"
    post = []

    async def senden(_h, svc, data, art, **_k):
        post.append((svc, data, art))
    with patch.object(E, "empfaenger", lambda _h, art, z: ["notify.handy"] if art == "ebuch" else []), patch.object(E, "senden", senden):
        await dienst._ebuch(vor)
    assert post[0][0] == "notify.handy" and "6,80 € für Strom" in post[0][1]["message"] and post[0][1]["data"]["url"].endswith("modul=eb&zeit=vormonat") and post[0][2] == "ebuch"
    del eb.days[d], eb.kdays[d]
    eb.monate.clear()
