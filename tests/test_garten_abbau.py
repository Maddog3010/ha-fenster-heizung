"""Modul 10 Abbau: findet die alten Schalter und räumt die Daten genau einmal auf (ohne Home Assistant)."""
from __future__ import annotations

import asyncio
import importlib.util
import pathlib
import sys
import types

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"


def _laden():
    class Store:
        daten: dict = {}
        entfernt: list = []

        def __init__(self, hass, v, key):
            self.key = key

        async def async_load(self):
            return Store.daten.get(self.key)

        async def async_save(self, d):
            Store.daten[self.key] = d

        async def async_remove(self):
            Store.entfernt.append(self.key)
            Store.daten.pop(self.key, None)

    for n, attrs in (("homeassistant", {}), ("homeassistant.core", {"HomeAssistant": object}),
                     ("homeassistant.helpers", {}), ("homeassistant.helpers.storage", {"Store": Store})):
        sys.modules[n] = types.ModuleType(n)
        sys.modules[n].__dict__.update(attrs)
    pk = types.ModuleType("fh_t")
    pk.__path__ = [str(ROOT)]
    sys.modules["fh_t"] = pk
    c = types.ModuleType("fh_t.const")
    c.DOMAIN = "fenster_heizung"
    sys.modules["fh_t.const"] = c
    s = importlib.util.spec_from_file_location("fh_t.garten_abbau", ROOT / "garten_abbau.py")
    m = importlib.util.module_from_spec(s)
    sys.modules["fh_t.garten_abbau"] = m
    s.loader.exec_module(m)
    return m, Store


class _Hass:
    def __init__(self, an):
        self.aus: list[str] = []
        self.an = an
        self.states = types.SimpleNamespace(get=lambda e: types.SimpleNamespace(state="on") if e in an else None)
        self.services = types.SimpleNamespace(async_call=self._call)

    async def _call(self, dom, svc, data, blocking=False):
        self.aus.append(data["entity_id"])


def test_entitaeten_und_einmalig():
    m, Store = _laden()
    alt = {"data": {"zones": [{"entity": "switch.z1"}, {"entity": "switch.z2"}], "pump": {"entity": "switch.pumpe"},
                    "duenger": {"pumpe": "switch.dos"}, "klima": [{"nebel": "switch.nebel"}], "light": {"entities": ["light.beet"]}}}
    assert m._entitaeten(alt) == ["switch.z1", "switch.z2", "switch.pumpe", "switch.dos", "switch.nebel", "light.beet"]
    assert m._entitaeten(None) == [] and m._entitaeten({"data": {"zones": [{"entity": ""}]}}) == []
    Store.daten = {"fenster_heizung_garten": alt, "fenster_heizung_garten2": {"x": 1}}
    h = _Hass({"switch.z1", "switch.pumpe"})
    asyncio.run(m.async_abbau(h))
    assert h.aus == ["switch.z1", "switch.pumpe"]
    assert "fenster_heizung_garten" not in Store.daten and "fenster_heizung_garten2" not in Store.daten
    assert Store.daten[m.MARKE] == {"done": True}
    # zweiter Start: Marke da, der Neuaufbau (gleicher Schlüssel) bleibt unberührt
    Store.daten["fenster_heizung_garten2"] = {"neu": 1}
    h2 = _Hass(set())
    asyncio.run(m.async_abbau(h2))
    assert Store.daten["fenster_heizung_garten2"] == {"neu": 1}
