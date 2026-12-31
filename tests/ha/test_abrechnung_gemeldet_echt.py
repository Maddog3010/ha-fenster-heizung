"""Modul 20: gemeldete Zählerstände im echten Home Assistant – speichern, ändern, löschen, Rechte."""
from __future__ import annotations

from datetime import timedelta

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.util import dt as dt_util  # noqa: E402
from test_protokoll_echt import D, haus  # noqa: E402, F401


async def test_gemeldeter_stand(haus):  # noqa: F811
    from custom_components.fenster_heizung.modul_basis import ModulFehler
    S = haus.h.data[D]
    M, W = S["module_fest"], S["wasser"]
    await W.async_set_modules({**W.modules, "on": {**W.modules["on"], "abrechnung": True}})
    ruf = lambda cmd, d, adm=True: M.async_call("abrechnung", cmd, d, adm)  # noqa: E731
    heute = dt_util.now().date()
    j = heute.year
    await ruf("contract", {"contract": {"sparte": "strom", "beginn": f"{j - 2}-01-01", "abr": "01-01", "periods": [{"ab": f"{j - 2}-01-01", "ap": 30, "gp": 10}]}})
    r = await ruf("meter", {"meter": {"art": "strom_bezug", "name": "Strom", "digits": 6}})
    mid = r["saved"]
    st = r["meters"][0]["stich"]
    assert [x["k"] for x in st] == ["ende", "beginn", "vorjahr"]
    q = {"id": mid, "d": f"{j}-01-01", "t": f"{j - 1}-12-31T12:00", "v": 10000}
    with pytest.raises(ModulFehler):
        await ruf("gem", q, False)
    with pytest.raises(ModulFehler):
        await ruf("gem", {**q, "d": f"{j}-02-02"})
    r = await ruf("gem", q)
    m = r["meters"][0]
    assert r["saved"] and m["gemeldet"][0]["v"] == 10000 and m["n"] == 1      # ohne Sensor auch als Ablesung
    assert r["cards"]["strom"]["fc"]["gemeldet"][0]["k"] == "beginn"
    r = await ruf("gem", {**q, "v": 10020})      # berichtigen ersetzt Meldung und Ablesung
    assert r["saved"] and r["meters"][0]["n"] == 1 and r["meters"][0]["last"]["v"] == 10020
    r = await ruf("meter", {"meter": {"id": mid, "art": "strom_bezug", "name": "Neu", "digits": 6}})
    assert r["meters"][0]["gemeldet"][0]["v"] == 10020      # Bearbeiten des Zählers behält die Meldung
    if (heute - heute.replace(month=1, day=1)).days > 3:
        t = (dt_util.now() - timedelta(days=1)).replace(tzinfo=None).isoformat()
        assert (await ruf("read", {"id": mid, "v": 13000, "t": t, "force": True}))["saved"]
        c = await ruf("gem_check", {"id": mid, "d": f"{j}-01-01", "t": f"{j - 1}-12-31T12:00", "v": 9900})
        assert c["level"] in ("ok", "warn")
    assert M.live["abrechnung"][1].kern_wartung()["modul"] == "abrechnung"
    r = await ruf("gem_del", {"id": mid, "d": f"{j}-01-01"})
    assert r["meters"][0]["gemeldet"] == [] and all(x["v"] != 10020 for x in r["meters"][0]["rows"])
