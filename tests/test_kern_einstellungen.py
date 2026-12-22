"""Einstellungen 3.0 (E3): gemeinsamer Speicherweg im Kern – ohne Home Assistant.
Ausführen: python3 -m pytest tests/test_kern_einstellungen.py"""
from __future__ import annotations

import asyncio
import importlib.util
import pathlib
import sys
import types

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
CC = ROOT / "custom_components" / "fenster_heizung"


def _load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


E = _load("fh_kern_einstellungen", CC / "kern" / "einstellungen_logic.py")


# ---------- reine Logik ----------
def test_katalog_pilot():
    assert E.bekannt("ev") and E.bekannt("mu") and not E.bekannt("ww")
    assert E.manager_key("ev") == "wallbox" and E.manager_key("mu") == "muell"
    assert E.name("mu") == "Müllabfuhr" and E.name("zz") == "zz"
    assert [E.manager_key(m) for m in ("wx", "sf", "dt", "sp")] == ["wetter", "sicherheit", "tarif", "solar"]
    assert E.gesperrt("sf", {"plan": {}, "bat": 1}) == [] and E.gesperrt("wx", {"plan": {}}) == []   # N9: der Fluchtplan steht bei den Räumen, nichts ist mehr gesperrt


def test_norm_ignores_key_order():
    assert E.norm({"a": 1, "b": [1, 2]}) == E.norm({"b": [1, 2], "a": 1})
    assert E.norm(1) != E.norm("1")


@pytest.mark.parametrize("p,ok", [
    ({"mode": "pv"}, True), ({}, False), (None, False), ([1], False),
    ({"": 1}, False), ({"x" * 61: 1}, False), ({f"k{i}": i for i in range(201)}, False), ({"big": "x" * 300_000}, False),
])
def test_pruefe_patch(p, ok):
    assert (E.pruefe_patch(p) is None) is ok


def test_konflikte():
    akt = {"mode": "fast", "amp": 16, "veh": [{"id": "a"}]}
    # Browser ging von "pv" aus, inzwischen steht "fast" – und er will "eco": Konflikt
    assert E.konflikte(akt, {"mode": "eco"}, {"mode": "pv"}) == ["mode"]
    # will genau den Wert, der jetzt schon gilt: kein Konflikt
    assert E.konflikte(akt, {"mode": "fast"}, {"mode": "pv"}) == []
    # Ausgangswert stimmt: kein Konflikt, auch bei verschachtelten Werten in anderer Reihenfolge
    assert E.konflikte(akt, {"veh": []}, {"veh": [{"id": "a"}]}) == []
    # ohne Basis oder ohne Ausgangswert keine Prüfung
    assert E.konflikte(akt, {"mode": "eco"}, None) == [] and E.konflikte(akt, {"mode": "eco"}, {"mode": None}) == []


def test_wirksam_und_geaendert():
    akt = {"a": 1, "b": {"x": 1}}
    assert E.wirksam(akt, {"a": 1, "b": {"x": 2}, "c": 3}) == {"b": {"x": 2}, "c": 3}
    assert E.geaendert(akt, {"a": 1, "b": {"x": 2}, "c": 3}) == ["b", "c"]


# ---------- Kern-Dienst mit Attrappen ----------
def _load_dienst():
    try:
        import homeassistant.core  # noqa: F401
    except ImportError:
        for n in ("homeassistant", "homeassistant.core"):
            sys.modules.setdefault(n, types.ModuleType(n))
        sys.modules["homeassistant.core"].HomeAssistant = object
    pkg = types.ModuleType("fhk")
    pkg.__path__ = [str(CC)]
    sub = types.ModuleType("fhk.kern")
    sub.__path__ = [str(CC / "kern")]
    sys.modules["fhk"], sys.modules["fhk.kern"] = pkg, sub
    log: list = []
    diag = types.ModuleType("fhk.diag")
    diag.diag_log = lambda hass, lvl, msg, **kw: log.append(msg)
    sys.modules["fhk.diag"] = diag
    for rel in ("const", "kern.module_logic", "kern.stufen_logic", "kern.einstellungen_logic", "kern.dienst"):
        _load("fhk." + rel, CC / (rel.replace(".", "/") + ".py"))
        if "." in rel:
            setattr(sys.modules["fhk.kern"], rel.split(".")[1], sys.modules["fhk." + rel])
    return sys.modules["fhk.kern.dienst"], sys.modules["fhk.const"].DOMAIN, log


class _Wallbox:  # snapshot() wie Modul 8: ohne await
    def __init__(self, cfg):
        self.cfg, self.calls = dict(cfg), []

    def snapshot(self):
        return {"cfg": dict(self.cfg), "ok": True}

    async def async_set(self, raw):
        self.calls.append(raw)
        self.cfg = {**self.cfg, **raw}
        return self.snapshot()


class _Muell(_Wallbox):  # snapshot() wie Modul 17: mit await
    async def snapshot(self):
        return {"cfg": dict(self.cfg)}

    async def async_set(self, raw):
        self.calls.append(raw)
        self.cfg = {**self.cfg, **raw}
        return await self.snapshot()


def _dienst(data):
    mod, dom, log = _load_dienst()
    h = types.SimpleNamespace(data={dom: data})
    return mod, mod.KernDienst(h), log


def run(c):
    return asyncio.run(c)


def test_get_sync_and_async_snapshot():
    _m, d, _l = _dienst({"wallbox": _Wallbox({"mode": "pv"}), "muell": _Muell({"kinds": []})})
    assert run(d.einstellungen_get("ev")) == {"modul": "ev", "name": "Elektroauto & Wallbox", "cfg": {"mode": "pv"}}
    assert run(d.einstellungen_get("mu"))["cfg"] == {"kinds": []}


def test_unknown_and_not_ready():
    m, d, _l = _dienst({})
    with pytest.raises(m.EinstellFehler) as e:
        run(d.einstellungen_get("ww"))
    assert e.value.code == "unknown"
    with pytest.raises(m.EinstellFehler) as e:
        run(d.einstellungen_patch("ev", {"mode": "pv"}))
    assert e.value.code == "not_ready"


def test_patch_saves_only_changed_fields_and_logs():
    wb = _Wallbox({"mode": "pv", "amp": 16})
    _m, d, log = _dienst({"wallbox": wb})
    r = run(d.einstellungen_patch("ev", {"mode": "fast", "amp": 16}, {"mode": "pv", "amp": 16}, "Max"))
    assert wb.calls == [{"mode": "fast"}] and r["geaendert"] == ["mode"] and r["snap"]["cfg"]["mode"] == "fast"
    assert log and "1 Wert(e) gespeichert (mode)" in log[0] and "von Max" in log[0]


def test_patch_nothing_to_do():
    wb = _Wallbox({"mode": "pv"})
    _m, d, log = _dienst({"wallbox": wb})
    r = run(d.einstellungen_patch("ev", {"mode": "pv"}))
    assert wb.calls == [] and r["geaendert"] == [] and r["snap"]["cfg"] == {"mode": "pv"} and log == []


def test_patch_conflict_does_not_write():
    mu = _Muell({"push": {"on": True}, "kinds": [1]})
    m, d, _l = _dienst({"muell": mu})
    with pytest.raises(m.EinstellFehler) as e:
        run(d.einstellungen_patch("mu", {"push": {"on": False}}, {"push": {"on": False, "x": 1}}))
    assert e.value.code == "konflikt" and e.value.felder == ["push"] and mu.calls == []


def test_patch_invalid():
    m, d, _l = _dienst({"wallbox": _Wallbox({})})
    with pytest.raises(m.EinstellFehler) as e:
        run(d.einstellungen_patch("ev", {}))
    assert e.value.code == "invalid"


def test_patch_blocks_foreign_fields(monkeypatch):
    sf = _Muell({"plan": {"a": 1}, "bat": {"on": True}})
    m, d, _l = _dienst({"sicherheit": sf})
    monkeypatch.setitem(sys.modules["fhk.kern.einstellungen_logic"].GESPERRT, "sf", frozenset({"plan"}))
    with pytest.raises(m.EinstellFehler) as e:
        run(d.einstellungen_patch("sf", {"plan": {}}))
    assert e.value.code == "invalid" and sf.calls == []
    r = run(d.einstellungen_patch("sf", {"bat": {"on": False}}, {"bat": {"on": True}}))
    assert sf.calls == [{"bat": {"on": False}}] and r["geaendert"] == ["bat"]


def test_inplace_change_still_detected():
    class InPlace(_Wallbox):  # ändert verschachtelte Werte direkt im gespeicherten Objekt
        async def async_set(self, raw):
            self.calls.append(raw)
            for k, v in raw.items():
                if isinstance(self.cfg.get(k), dict):
                    self.cfg[k].update(v)
                else:
                    self.cfg[k] = v
            return {"cfg": self.cfg}

        def snapshot(self):
            return {"cfg": self.cfg}
    wx = InPlace({"warn": {"a": 1}})
    _m, d, _l = _dienst({"wetter": wx})
    r = run(d.einstellungen_patch("wx", {"warn": {"a": 2}}))
    assert r["geaendert"] == ["warn"]
