"""next2 N2.7: Befehl „Auto bis 7 Uhr laden“ – einmalige Abfahrt in Modul 8 (Simulator ohne Home Assistant)."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

import test_wallbox_sim as S

W, make, run, CLOCK = S.W, S.make, S.run, S.CLOCK
P = __import__("sys").modules["fh8sim.wallbox_plan"]


def test_einmal_gueltig():
    now = datetime(2026, 12, 19, 20, 0, tzinfo=timezone.utc)
    assert P.einmal_gueltig({"at": "2026-12-20T07:00+00:00", "soc": 80}, now) is True
    assert P.einmal_gueltig({"at": "2026-12-19T19:00+00:00", "soc": 80}, now) is False
    assert P.einmal_gueltig({"at": "kaputt"}, now) is False
    assert P.einmal_gueltig(None, now) is False
    assert P.einmal_gueltig({"at": "2026-12-20T07:00"}, now) is True, "ohne Zeitzone: trotzdem vergleichbar"


def _ohne_prognose(m):
    async def nichts():
        return None
    m.forecast = nichts   # Solar-/Preisprognose braucht Home Assistant
    return m


def test_auto_bis_7_uhr_setzt_einmalige_abfahrt():
    CLOCK[0] = datetime(2026, 12, 19, 17, 0, tzinfo=timezone.utc)
    m, box, hass = make()
    _ohne_prognose(m)
    snap = run(m.async_once("07:00", 90))
    assert snap["once"] == {"at": "2026-12-20T07:00+00:00", "soc": 90}
    cfg = m._eff_cfg(None)
    assert (cfg["planOn"], cfg["planSoc"], cfg["planTime"], cfg["planAt"], cfg["planDays"]) == (True, 90, "07:00", "2026-12-20T07:00+00:00", "all")
    assert any("Einmal laden: bis 20.12. 07:00 Uhr auf 90 %" in e["x"] for e in m.log)
    # vorbei: gilt nicht mehr und wird vergessen
    CLOCK[0] = datetime(2026, 12, 20, 7, 1, tzinfo=timezone.utc)
    assert m._eff_cfg(None).get("planAt") is None and m._once is None


def test_nur_rechnen_aendert_nichts_und_aufheben():
    CLOCK[0] = datetime(2026, 12, 19, 5, 0, tzinfo=timezone.utc)
    m, box, hass = make(planSoc=70)
    _ohne_prognose(m)
    r = run(m.async_once("07:00", None, dry=True))
    assert r["at"] == "2026-12-19T07:00+00:00" and r["soc"] == 70 and "plan" in r, "noch heute, Ziel aus der Abfahrt"
    assert m._once is None
    run(m.async_once("07:30", 80))
    assert m._once is not None
    run(m.async_once(off=True))
    assert m._once is None and m.snapshot()["once"] is None
