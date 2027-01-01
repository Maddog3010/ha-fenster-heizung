"""Kern (P3d): Haus (0), Elektroheizer (1), Warmwasser (2) und Wallbox (8) bieten ihre Daten an, nur lesend."""
from __future__ import annotations

import importlib.util
import pathlib
import sys
import time
import types
from datetime import datetime, timezone
from unittest.mock import MagicMock

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
NOW = datetime(2026, 12, 8, 12, 0, tzinfo=timezone.utc)
_FREMD = ("homeassistant", "aiohttp", "voluptuous", "yaml")


def _lade(datei: str):
    """Lädt ein Modul des Pakets mit Platzhaltern für Home Assistant und Fremdpakete."""
    alt = {n: m for n, m in sys.modules.items() if n.split(".")[0] in _FREMD or n.startswith("fhp3d")}
    try:
        for n in list(sys.modules):
            if n.startswith("fhp3d"):
                del sys.modules[n]
        for n in ("homeassistant", "homeassistant.core", "homeassistant.helpers", "homeassistant.util", "homeassistant.util.dt", "homeassistant.helpers.event",
                  "homeassistant.helpers.dispatcher", "homeassistant.helpers.storage", "homeassistant.config_entries", "homeassistant.exceptions",
                  "homeassistant.helpers.aiohttp_client", "homeassistant.helpers.entity_registry", "homeassistant.components", "aiohttp"):
            sys.modules[n] = MagicMock()
        sys.modules["homeassistant.util.dt"].now = lambda: NOW
        sys.modules["homeassistant.util"].dt = sys.modules["homeassistant.util.dt"]
        pkg = types.ModuleType("fhp3d")
        pkg.__path__ = [str(ROOT)]
        sys.modules["fhp3d"] = pkg
        sys.modules["fhp3d.backup"] = types.SimpleNamespace(SafeStore=object)
        const = types.ModuleType("fhp3d.const")
        const.DOMAIN = "fenster_heizung"
        const.__getattr__ = lambda name: name if name.isupper() else (_ for _ in ()).throw(AttributeError(name))
        sys.modules["fhp3d.const"] = const
        spec = importlib.util.spec_from_file_location(f"fhp3d.{datei[:-3]}", ROOT / datei)
        mod = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = mod
        spec.loader.exec_module(mod)
        return mod
    finally:
        for n in list(sys.modules):
            if n.split(".")[0] in _FREMD or n.startswith("fhp3d"):
                del sys.modules[n]
        sys.modules.update(alt)


def _register():
    spec = importlib.util.spec_from_file_location("fhp3d_reg", ROOT / "kern" / "faehigkeiten_logic.py")
    mod = importlib.util.module_from_spec(spec)
    sys.modules["fhp3d_reg"] = mod
    spec.loader.exec_module(mod)
    return mod.Register()


def _hass(reg=None):
    d = {"kern": types.SimpleNamespace(register=reg, next_erlaubt=lambda: True)} if reg is not None else {}
    return types.SimpleNamespace(data={"fenster_heizung": d})


# ---------------------------------------------------------------- Haus (Modul 0)
def test_kern_bietet_haus_werte():
    H = _lade("haus.py")
    reg = _register()
    m = H.HausManager.__new__(H.HausManager)
    m.hass, m.ready = _hass(reg), True
    m.data = {"energy": {"ent": {"pv": "sensor.pv"}}, "price": {"ct": 30}, "wx": {}, "gas": {}, "soc": 55, "mig": {"seen": False}}
    m._kern_anmelden()
    assert reg.anbieter("haus.werte") == ["haus"]
    alle = reg.frage("haus.werte").wert
    assert "mig" not in alle and alle["soc"] == 55
    e = reg.frage("haus.werte", bereich="energy").wert
    assert e == {"ent": {"pv": "sensor.pv"}}
    e["ent"]["pv"] = "x"  # nur eine Kopie
    assert m.data["energy"]["ent"]["pv"] == "sensor.pv"
    assert not reg.frage("haus.werte", bereich="mig").ok and not reg.frage("haus.werte", bereich="quatsch").ok
    m.ready = False
    assert not reg.frage("haus.werte").ok


def test_kern_haus_ohne_kern_geschieht_nichts():
    H = _lade("haus.py")
    m = H.HausManager.__new__(H.HausManager)
    m.hass = _hass()
    m._kern_anmelden()


# ---------------------------------------------------------------- Elektroheizer (Modul 1)
def test_kern_bietet_heizerliste():
    Z = _lade("heizer.py")
    reg = _register()
    m = Z.HeizerManager.__new__(Z.HeizerManager)
    m.hass, m._domain = _hass(reg), "fenster_heizung"
    m.st = {"heaters": [{"id": "h1", "name": "Bad", "room": "r1", "cfg": {}}, {"id": "h2", "name": "Büro", "room": "r2", "cfg": {}}]}
    live = {"watt_now": 1499.6, "stufe": 2, "status": "heizt", "heute_kwh": 1.2}
    m._ctrl = lambda room: types.SimpleNamespace(heater=types.SimpleNamespace(attrs=lambda: live)) if room == "r1" else None
    m._entry = lambda room: types.SimpleNamespace(title="Bad oben") if room == "r1" else None
    assert not reg.vorhanden("heizer.liste")
    m._kern_anmelden()
    assert reg.anbieter("heizer.liste") == ["heizer"]
    l = reg.frage("heizer.liste").wert
    assert l[0] == {"id": "h1", "name": "Bad", "raum": "r1", "raum_name": "Bad oben", "watt": 1500, "stufe": 2, "status": "heizt", "heute_kwh": 1.2}
    assert l[1]["watt"] == 0 and l[1]["raum_name"] == ""
    m.st = {"heaters": []}
    assert not reg.frage("heizer.liste").ok


# ---------------------------------------------------------------- Warmwasser (Modul 2)
def test_kern_bietet_warmwasserstatus():
    W = _lade("wasser.py")
    reg = _register()
    m = W.WasserManager.__new__(W.WasserManager)
    m.hass, m.active = _hass(reg), (lambda: True)
    t = time.time()
    m.state = {"away": True, "boost_until": t + 600, "circ_until": t - 5, "leg_last": "2026-12-01", "leg_run": None}
    m._info = {"showers": 3}
    m.cfg = {"ent": {"rod": "switch.heizstab"}, "pv": {"on": False}}
    m._kern_anmelden()
    assert reg.anbieter("warmwasser.status") == ["warmwasser"]
    assert reg.frage("warmwasser.status").wert == {"weg": True, "boost": True, "zirkulation": False, "legionellen_zuletzt": "2026-12-01", "legionellen_laeuft": False, "duschen": 3,
                                                   "heizstab": True, "pv_ueberschuss": False}
    m.active = lambda: False
    assert not reg.frage("warmwasser.status").ok


# ---------------------------------------------------------------- Wallbox (Modul 8)
def test_kern_bietet_autostatus():
    B = _lade("wallbox.py")
    reg = _register()
    m = B.WallboxManager.__new__(B.WallboxManager)
    m.hass, m.cfg, m.ok, m.want = _hass(reg), {"enabled": True, "mode": "minpv"}, True, {"state": "anzeige"}
    m.info = {"car": 2}
    m.configured = lambda: True
    m._cap = lambda: 60.0
    m._soc = lambda: 42.0
    m.cur_vehicle = lambda: {"id": "id3"}
    m.who, m._eff_cfg, m.ev_values = {"id": "id3"}, lambda who: {"mode": "pv", "plan": True, "planTime": "13:00"}, lambda: {"goal": 80, "done": None}
    B.deadline = lambda now, t: NOW.replace(hour=13)
    B.plan_due = lambda cfg, soc, now: (True, 12.34, NOW)
    m._kern_anmelden()
    assert reg.anbieter("auto.status") == ["wallbox"]
    s = reg.frage("auto.status").wert
    assert s == {"ok": True, "fahrzeug": "id3", "ladestand": 42.0, "ladung_faellig": True, "bedarf_kwh": 12.3, "start": "2026-12-08T12:00+00:00", "nur_anzeige": True,
                 "an": True, "steckt": True, "modus": "pv", "schnellstart": False,
                 "ziel": 80, "abfahrt": "2026-12-08T13:00+00:00", "fertig_um": None, "kosten": None}, "es gilt der Modus des Fahrzeugs, nicht der allgemeine"
    m.configured = lambda: False
    assert not reg.frage("auto.status").ok
