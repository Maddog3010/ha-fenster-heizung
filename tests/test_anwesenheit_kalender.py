"""Anwesenheit: Belegung nach Kalender, Dienst anwesenheit_setzen – ohne Home Assistant."""
from __future__ import annotations

import asyncio
from datetime import date, datetime, timedelta, timezone
from types import SimpleNamespace

import importlib.util
import pathlib
import sys
import types
from unittest.mock import MagicMock

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
NOW = datetime(2026, 12, 8, 12, 0, tzinfo=timezone.utc)
_FREMD = ("homeassistant", "aiohttp", "voluptuous", "yaml")


def _lade(datei: str):
    """Lädt ein Modul des Pakets mit Platzhaltern für Home Assistant und Fremdpakete."""
    alt = {n: m for n, m in sys.modules.items() if n.split(".")[0] in _FREMD or n.startswith("fhanw")}
    try:
        for n in list(sys.modules):
            if n.startswith("fhanw"):
                del sys.modules[n]
        for n in ("homeassistant", "homeassistant.core", "homeassistant.helpers", "homeassistant.util", "homeassistant.util.dt", "homeassistant.helpers.event",
                  "homeassistant.helpers.dispatcher", "homeassistant.helpers.storage", "homeassistant.config_entries", "homeassistant.exceptions",
                  "homeassistant.helpers.aiohttp_client", "voluptuous", "homeassistant.components.http", "homeassistant.components.websocket_api", "homeassistant.const", "homeassistant.helpers.device_registry", "homeassistant.helpers.event", "homeassistant.helpers.restore_state", "homeassistant.components.persistent_notification", "homeassistant.helpers.entity_registry", "homeassistant.components", "aiohttp"):
            sys.modules[n] = MagicMock()
        sys.modules["homeassistant.util.dt"].now = lambda: NOW
        sys.modules["homeassistant.util.dt"].DEFAULT_TIME_ZONE = timezone.utc
        sys.modules["homeassistant.util.dt"].as_local = lambda d: d.astimezone(timezone.utc)
        sys.modules["homeassistant.util.dt"].utc_from_timestamp = lambda ts: datetime.fromtimestamp(ts, tz=timezone.utc)
        sys.modules["homeassistant.util.dt"].start_of_local_day = lambda d: datetime(d.year, d.month, d.day, tzinfo=timezone.utc)
        sys.modules["homeassistant.util"].dt = sys.modules["homeassistant.util.dt"]
        pkg = types.ModuleType("fhanw")
        pkg.__path__ = [str(ROOT)]
        sys.modules["fhanw"] = pkg
        sys.modules["fhanw.backup"] = types.SimpleNamespace(SafeStore=object)
        const = types.ModuleType("fhanw.const")
        const.DOMAIN = "fenster_heizung"
        const.__getattr__ = lambda name: name if name.isupper() else (_ for _ in ()).throw(AttributeError(name))
        sys.modules["fhanw.const"] = const
        spec = importlib.util.spec_from_file_location(f"fhanw.{datei[:-3]}", ROOT / datei)
        mod = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = mod
        spec.loader.exec_module(mod)
        return mod
    finally:
        for n in list(sys.modules):
            if n.split(".")[0] in _FREMD or n.startswith("fhanw"):
                del sys.modules[n]
        sys.modules.update(alt)


P = _lade("presence.py")


def st(state, start=None):
    return SimpleNamespace(state=state, attributes={"start_time": start} if start else {})


def test_calendar_busy():
    f = P.calendar_busy
    assert f(None, NOW, 120) is None and f(st("unavailable"), NOW, 120) is None
    assert f(st("on"), NOW, 0) is True
    soon = (NOW + timedelta(minutes=90)).strftime("%Y-%m-%d %H:%M:%S")
    later = (NOW + timedelta(hours=5)).strftime("%Y-%m-%d %H:%M:%S")
    assert f(st("off", soon), NOW, 120) is True      # beginnt innerhalb der Vorheizzeit
    assert f(st("off", soon), NOW, 60) is False
    assert f(st("off", later), NOW, 120) is False
    assert f(st("off"), NOW, 120) is False


def test_clean_keeps_calendar_fields():
    c = P.clean_presence({"cal": "calendar.ferienhaus", "cal_pre": 9999, "origin": "calendar", "cal_last": True})
    assert (c["cal"], c["cal_pre"], c["origin"], c["cal_last"]) == ("calendar.ferienhaus", 720, "calendar", True)
    assert P.clean_presence({"cal": "sensor.x", "origin": "hack"})["cal"] == "" and P.clean_presence({"origin": "hack"})["origin"] == "manual"


def _mgr(cal_state, data):
    m = P.PresenceManager.__new__(P.PresenceManager)
    m.hass = SimpleNamespace(states=SimpleNamespace(get=lambda e: cal_state if e == "calendar.fh" else None))
    m.data = P.clean_presence(data)
    m.override, m._weg, m._da = {}, {}, set()
    saved = []

    async def save(d):
        saved.append(d)
    m._store = SimpleNamespace(async_save=save)

    async def nosync():
        return None
    m._sync = nosync
    return m, saved


def test_tick_switches_only_on_change():
    m, saved = _mgr(st("on"), {"cal": "calendar.fh", "mode": "away"})
    asyncio.run(m._tick(NOW))
    assert m.data["mode"] == "home" and m.data["origin"] == "calendar" and m.data["cal_last"] is True and saved
    m.data = {**m.data, "mode": "away", "origin": "manual"}  # von Hand umgestellt, Termin läuft weiter
    asyncio.run(m._tick(NOW))
    assert m.data["mode"] == "away"                          # bleibt bis zum nächsten Wechsel
    m.hass = SimpleNamespace(states=SimpleNamespace(get=lambda e: st("off")))
    m.data = {**m.data, "mode": "home"}
    asyncio.run(m._tick(NOW))
    assert m.data["mode"] == "away" and m.data["cal_last"] is False


def test_tick_leaves_vacation():
    m, _ = _mgr(st("on"), {"cal": "calendar.fh", "mode": "vacation", "from": "2026-12-01", "to": "2026-12-20", "preheat": False})
    asyncio.run(m._tick(NOW))
    assert m.data["mode"] == "vacation" and m.data["cal_last"] is True


def test_service_payload():
    f, today = P.service_payload, date(2026, 12, 8)
    assert f({"modus": "abwesend"}, {}, today) == {"mode": "away"}
    assert f({"modus": "Zu_Hause", "temperatur": 15}, {}, today) == {"mode": "home", "temp": 15}
    assert f({"modus": "urlaub", "bis": "2026-12-12"}, {}, today) == {"mode": "vacation", "from": "2026-12-08", "to": "2026-12-12"}
    assert f({"modus": "urlaub"}, {"from": "2026-12-20", "to": "2026-12-27"}, today)["from"] == "2026-12-20"
    for bad in ({"modus": "x"}, {"modus": "urlaub"}, {"modus": "urlaub", "von": "2026-12-10", "bis": "2026-12-09"}, {"modus": "urlaub", "von": "2026-11-01", "bis": "2026-11-02"}):
        try:
            f(bad, {}, today)
            raise AssertionError(bad)
        except ValueError:
            pass


def test_events_busy_with_keyword():
    iso = lambda m: (NOW + timedelta(minutes=m)).isoformat()
    ev = [{"summary": "Müll rausbringen", "start": iso(-30), "end": iso(30)},
          {"summary": "Belegung Krüger", "start": iso(100), "end": iso(3000)}]
    assert P.events_busy(ev, NOW, 120, "") is True             # ohne Stichwort zählt jeder Termin
    assert P.events_busy(ev, NOW, 120, "belegung") is True     # beginnt in 100 Min., Vorheizen 120
    assert P.events_busy(ev, NOW, 60, "belegung") is False
    assert P.events_busy(ev, NOW, 60, "Gast, müll") is True    # mehrere Stichwörter
    allday = [{"summary": "Belegung", "start": "2026-12-08", "end": "2026-12-09"}]
    assert P.events_busy(allday, NOW, 0, "Belegung") is True
    assert P.clean_presence({"cal_kw": "  Belegung ,  Gast  "})["cal_kw"] == "Belegung , Gast"


def test_tick_with_keyword_queries_events():
    calls = []
    iso = lambda m: (NOW + timedelta(minutes=m)).isoformat()

    async def call(domain, service, data, blocking, return_response):
        calls.append((domain, service, data["entity_id"]))
        return {"calendar.fh": {"events": [{"summary": "Geburtstag Oma", "start": iso(-10), "end": iso(50)}]}}
    m, _ = _mgr(st("on"), {"cal": "calendar.fh", "cal_kw": "Belegung", "mode": "home"})
    m.hass.services = SimpleNamespace(async_call=call)
    asyncio.run(m._tick(NOW))
    assert calls == [("calendar", "get_events", "calendar.fh")]
    assert m.data["mode"] == "away" and m.data["cal_last"] is False   # Termin ohne Stichwort zählt nicht
    asyncio.run(m._tick(NOW + timedelta(minutes=1)))
    assert len(calls) == 1                                              # Zwischenspeicher 5 Min.
