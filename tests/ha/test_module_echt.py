"""Einstellungen › Module im echten Home Assistant (2027.1.1n31): Ein ausgeschaltetes Modul schaltet und meldet nichts."""
from __future__ import annotations

from collections import defaultdict

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from test_protokoll_echt import D, haus  # noqa: E402, F401


class Box:
    """Wallbox, die gerade lädt; merkt sich, was gesetzt wird."""

    def __init__(self):
        self.kind = "goe"
        self.cur = {"frc": 2, "amp": 16, "psm": 2}

    async def read(self):
        return {"info": defaultdict(int, {"car": 2, "ctrl": True, "trx": None, "power": 11000}), "cur": dict(self.cur)}


async def _modul(S, k, an):
    M = S["wasser"].modules
    await S["wasser"].async_set_modules({**M, "on": {**M["on"], k: an}})


async def test_modul_8_aus_stoppt_die_laderegelung(haus, monkeypatch):  # noqa: F811
    h = haus.h
    S = h.data[D]
    w, box, gesetzt = S["wallbox"], Box(), []

    async def apply(cl, ziel, grund="", *a, **k):
        gesetzt.append(dict(ziel))
        box.cur.update(ziel)
        return True

    async def nichts(*a, **k):
        return None
    monkeypatch.setattr(w, "_adapter", lambda: box)
    monkeypatch.setattr(w, "_apply", apply)
    monkeypatch.setattr(w, "_events", nichts)
    monkeypatch.setattr(w, "_count", lambda **k: None)
    await _modul(S, "ev", True)
    await w.async_set({"enabled": True, "ip": "192.0.2.1", "mode": "now"})
    await w._tick(None)
    assert w.regelt() and w._regelte is True and w.want
    gesetzt.clear()
    await _modul(S, "ev", False)
    assert not w.regelt() and w.cfg["enabled"] is True   # die Einstellung bleibt, nur das Modul ruht
    assert gesetzt == [{"frc": 0}], gesetzt               # genau einmal zurück auf „neutral“
    await w._tick(None)
    await w._tick(None)
    assert gesetzt == [{"frc": 0}] and w.want == {} and await w.vorschau() is None and w.kern_plan() is None
    await w.async_quick("h1")
    assert w._quick is None, "Schnellstart regelt trotz ausgeschaltetem Modul"
    await _modul(S, "ev", True)
    assert w.regelt() and w.want, "Nach dem Einschalten geht es von selbst weiter"


async def test_modul_15_aus_meldet_nichts(haus, monkeypatch):  # noqa: F811
    S = haus.h.data[D]
    wt, n = S["wartung"], []

    async def notify(*a, **k):
        n.append(a)
    monkeypatch.setattr(wt, "_max", lambda: True)
    monkeypatch.setattr(wt, "_notify", notify)
    monkeypatch.setattr("custom_components.fenster_heizung.wartung.gar_to_notify", lambda *a, **k: ([{"name": "Trockner"}], set()))
    monkeypatch.setattr("custom_components.fenster_heizung.wartung.gar_message", lambda *a, **k: ("T", "X"))
    await _modul(S, "wa", False)
    assert await wt.gar_remind() == 0 and not n
    await _modul(S, "wa", True)
    assert await wt.gar_remind() == 1 and len(n) == 1


async def test_alte_eigene_module_verschwinden(haus):  # noqa: F811
    S = haus.h.data[D]
    await S["wasser"].async_set_modules({**S["wasser"].modules, "ext": [{"id": "xabc", "name": "Alt", "url": "/local/a.js", "on": True}]})
    assert S["wasser"].modules["ext"] == []
