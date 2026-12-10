"""Kern (P3c): das Energiebuch (Module 3 und 19) und Modul 4 (Geräte) bieten ihre Daten an, nur lesend."""
from __future__ import annotations

import importlib.util
import pathlib
import sys
import types
from datetime import date, datetime, timedelta, timezone

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
NOW = datetime(2026, 12, 8, 12, 0, tzinfo=timezone.utc)
_NAMEN = ("homeassistant", "homeassistant.core", "homeassistant.helpers", "homeassistant.helpers.event", "homeassistant.util", "homeassistant.util.dt", "fhke", "fhke.backup", "fhke.const")


def _lade(datei: str, name: str):
    alt = {n: sys.modules.get(n) for n in _NAMEN}
    try:
        for n in _NAMEN:
            sys.modules[n] = types.ModuleType(n)
        sys.modules["homeassistant.core"].HomeAssistant = object
        sys.modules["homeassistant.core"].CALLBACK_TYPE = object
        sys.modules["homeassistant.helpers.event"].async_track_time_interval = lambda *a, **k: (lambda: None)
        sys.modules["homeassistant.helpers.event"].async_track_point_in_utc_time = lambda *a, **k: (lambda: None)
        dt = sys.modules["homeassistant.util.dt"]
        dt.now = lambda: NOW
        sys.modules["homeassistant.util"].dt = dt
        sys.modules["fhke"].__path__ = [str(ROOT)]
        sys.modules["fhke.backup"].SafeStore = object
        sys.modules["fhke.const"].DOMAIN = "fenster_heizung"
        spec = importlib.util.spec_from_file_location(f"fhke.{name}", ROOT / datei)
        mod = importlib.util.module_from_spec(spec)
        sys.modules[f"fhke.{name}"] = mod
        spec.loader.exec_module(mod)
        return mod
    finally:
        for n, v in alt.items():
            if v is None:
                sys.modules.pop(n, None)
            else:
                sys.modules[n] = v


E = _lade("energiebuch.py", "energiebuch")
G = _lade("geraete.py", "geraete")


def _register():
    spec = importlib.util.spec_from_file_location("fhke_reg", ROOT / "kern" / "faehigkeiten_logic.py")
    mod = importlib.util.module_from_spec(spec)
    sys.modules["fhke_reg"] = mod
    spec.loader.exec_module(mod)
    return mod.Register()


def _hass(reg=None):
    d = {"kern": types.SimpleNamespace(register=reg, next_erlaubt=lambda: True)} if reg is not None else {}
    return types.SimpleNamespace(data={"fenster_heizung": d})


# ---------------------------------------------------------------- Energiebuch
def _buch(ok=True):
    reg = _register()
    m = E.EnergiebuchManager.__new__(E.EnergiebuchManager)
    m.hass, m.ok, m.hours = _hass(reg), ok, {}
    row = lambda pv: [pv, 0.0, 1.0, 0.5, 0.0, pv + 0.5, 1.0, 0.0, 0.5, 0.0, 0.0]  # noqa: E731
    m.days = {"2026-12-06": row(2.0), "2026-12-07": row(3.0), "2026-12-08": row(4.0)}
    return m, reg


def test_kern_bietet_energiesummen_und_tage():
    m, reg = _buch()
    assert not reg.vorhanden("energie.summe")
    m._kern_anmelden()
    assert reg.anbieter("energie.summe") == ["energiebuch"] and reg.vorhanden("energie.tage")
    heute = reg.frage("energie.summe")
    assert heute.ok and heute.wert["pv"] == 4.0 and heute.wert["use"] == 5.0
    woche = reg.frage("energie.summe", von="2026-12-06", bis="2026-12-09")
    assert woche.ok and woche.wert["pv"] == 9.0
    t = reg.frage("energie.tage", anzahl=2)
    assert t.ok and [x["d"] for x in t.wert] == ["2026-12-07", "2026-12-08"] and t.wert[1]["v"]["pv"] == 4.0
    assert len(reg.frage("energie.tage").wert) == 3


def test_kern_energie_ungueltige_angaben_keine_antwort():
    m, reg = _buch()
    m._kern_anmelden()
    for kw in ({"von": "morgen"}, {"von": "2026-12-09", "bis": "2026-12-08"}, {"von": "2020-01-01", "bis": "2026-12-08"}):
        assert not reg.frage("energie.summe", **kw).ok, kw
    assert not reg.frage("energie.tage", anzahl="x").ok
    m2, reg2 = _buch(ok=False)
    m2._kern_anmelden()
    assert not reg2.frage("energie.summe").ok and not reg2.frage("energie.tage").ok


def test_kern_energiebuch_ohne_kern_geschieht_nichts():
    m, _ = _buch()
    m.hass = _hass()
    m._kern_anmelden()


# ---------------------------------------------------------------- Geräte (Modul 4)
def _geraete(on=True):
    reg = _register()
    m = G.GeraeteManager.__new__(G.GeraeteManager)
    m.hass = _hass(reg)
    m.active = lambda: on
    m._cfg = lambda: {"devices": [{"id": "wm", "name": "Waschmaschine", "typ": "wash"}, {"id": "tr", "name": "Trockner", "typ": "dry"}]}
    m._run = {"wm": {"start": 1000.4, "e": [0, 0, 0]}}
    m._live = {"wm": [100.0, 0.0, 50.0]}
    m.days = {"2026-12-08": {"wm": [0.5, 0.2, 0.1, 0.3, 0.2, 1, 0]}, "2026-12-07": {"wm": [9, 0, 0, 9, 9, 9, 0]}}
    return m, reg


def test_kern_bietet_geraete():
    m, reg = _geraete()
    m._best = lambda d: {"ts": 5000, "pct": 80}
    m._kern_anmelden()
    assert reg.anbieter("geraete.uebersicht") == ["geraete"] and reg.vorhanden("geraete.laufend")
    u = reg.frage("geraete.uebersicht").wert
    assert [g["id"] for g in u] == ["wm", "tr"] and u[0]["laeuft"] and u[0]["watt"] == 150 and u[0]["seit"] == 1000
    assert round(u[0]["heute"]["kwh"], 3) == 0.8 and not u[1]["laeuft"] and u[1]["heute"]["kwh"] == 0
    assert u[0]["beste_start"] is None and u[1]["beste_start"] == 5000  # läuft: kein Startvorschlag
    assert u[0]["beste_anteil"] is None and u[1]["beste_anteil"] == 80  # Sonnenanteil im besten Fenster (für den Autopiloten)
    assert [g["id"] for g in reg.frage("geraete.laufend").wert] == ["wm"]
    m._run = {}
    assert reg.frage("geraete.laufend").ok and reg.frage("geraete.laufend").wert == []


def test_kern_geraete_modul_aus_keine_antwort():
    m, reg = _geraete(on=False)
    m._kern_anmelden()
    assert not reg.frage("geraete.uebersicht").ok and not reg.frage("geraete.laufend").ok


def test_kern_geraete_ohne_kern_geschieht_nichts():
    m, _ = _geraete()
    m.hass = _hass()
    m._kern_anmelden()
