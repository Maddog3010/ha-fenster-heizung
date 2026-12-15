"""Tests des Fernschalters (fernschalter.py): Prüfung der Antwort, Versionsgrenze, Abruf, Offline-Verhalten und die Sperre
von Umfragen-Abruf und Statistik-Meldung – ohne Home Assistant (kleine Attrappen wie in test_surveys.py)."""
from __future__ import annotations

import asyncio
import importlib
import json
import pathlib
import sys
import types

DIR = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
PKG = "fh_fsw_pkg"


class ClientError(Exception):
    pass


class FakeStore:
    saved: dict = {}

    def __init__(self, hass, version, key):
        self.key = key

    async def async_load(self):
        return json.loads(json.dumps(self.saved.get(self.key))) if self.key in self.saved else None

    def async_delay_save(self, func, delay=0):
        self.saved[self.key] = json.loads(json.dumps(func()))


def _load():
    names = ("homeassistant", "homeassistant.core", "homeassistant.helpers", "homeassistant.helpers.aiohttp_client",
             "homeassistant.helpers.event", "homeassistant.helpers.storage", "aiohttp")
    old = {n: sys.modules.get(n) for n in names}
    mods = {n: types.ModuleType(n) for n in names}
    mods["homeassistant.core"].CALLBACK_TYPE = object
    mods["homeassistant.core"].HomeAssistant = object
    mods["homeassistant.helpers.aiohttp_client"].async_get_clientsession = lambda hass: hass.session
    mods["homeassistant.helpers.event"].async_call_later = lambda *a: (lambda: None)
    mods["homeassistant.helpers.event"].async_track_time_interval = lambda *a: (lambda: None)
    mods["homeassistant.helpers.storage"].Store = FakeStore
    mods["aiohttp"].ClientError = ClientError
    mods["aiohttp"].ClientTimeout = lambda **kw: None
    pkg = types.ModuleType(PKG)
    pkg.__path__ = [str(DIR)]
    sys.modules[PKG] = pkg
    sys.modules.update(mods)
    try:
        return importlib.import_module(f"{PKG}.fernschalter"), importlib.import_module(f"{PKG}.surveys")
    finally:
        for n, m in old.items():
            if m is None:
                sys.modules.pop(n, None)
            else:
                sys.modules[n] = m


F, SV = _load()


class Resp:
    def __init__(self, status, data):
        self.status = status
        raw = data if isinstance(data, bytes) else json.dumps(data).encode()
        parts = [raw, b""]

        class C:
            async def read(self, n=-1):
                return parts.pop(0) if parts else b""
        self.content = C()

    async def __aenter__(self):
        return self

    async def __aexit__(self, *a):
        return False


class Server:
    def __init__(self):
        self.flags: dict = {}
        self.down = False
        self.raw = None
        self.calls: list = []

    def get(self, url, **kw):
        assert kw["headers"]["User-Agent"] == "Strom-und-Waerme"
        self.calls.append(url)
        if self.down:
            raise ClientError("weg")
        if self.raw is not None:
            return Resp(200, self.raw)
        return Resp(200, {"ok": True, "v": 1, "flags": self.flags})

    def request(self, method, url, **kw):   # für Umfragen
        self.calls.append(url)
        return Resp(200, {"ok": True, "surveys": []})


def make(version="2026.12.2b28"):
    FakeStore.saved = {}
    hass = types.SimpleNamespace(session=Server(), data={"fenster_heizung": {"stats": types.SimpleNamespace(url="https://stats.stromwaerme.dev")}})
    fs = F.Fernschalter(hass)

    async def ver():
        return version
    fs._version = ver
    hass.data["fenster_heizung"]["fernschalter"] = fs
    return fs, hass


def run(c):
    return asyncio.run(c)


def test_clean_and_applies():
    ok = F.clean({"ok": True, "v": 1, "flags": {"umfragen": {"msg": "aus <b>", "until": "2026.12.2b28"}, "Boese": {}, "x": {}, "statistik": {"until": "gestern"}}})
    assert set(ok) == {"umfragen", "statistik"} and "<" not in ok["umfragen"]["msg"] and ok["statistik"]["until"] == ""
    assert F.clean(None) is None and F.clean({"ok": True, "v": 2, "flags": {}}) is None and F.clean({"ok": False, "v": 1, "flags": {}}) is None
    assert F.clean({"ok": True, "v": 1, "flags": []}) is None
    assert F.applies({"msg": "", "until": ""}, "2026.11.1") and not F.applies(None, "2026.11.1")
    f = {"msg": "", "until": "2026.12.2b28"}
    assert F.applies(f, "2026.12.2b27") and F.applies(f, "2026.12.2b28") and F.applies(f, "2026.12.1")
    assert not F.applies(f, "2026.12.2b29") and not F.applies(f, "2026.12.2") and not F.applies(f, "2027.1.1")
    assert F.applies({"msg": "", "until": "2026.12.2"}, "2026.12.2b9")     # Beta liegt vor der stabilen Version


def test_fetch_and_offline_keeps_last_state():
    fs, hass = make()
    assert run(fs.async_fetch()) and not fs.is_off("umfragen")
    hass.session.flags = {"umfragen": {"msg": "Fehler wird behoben", "until": ""}}
    assert run(fs.async_fetch()) and fs.is_off("umfragen") and fs.message("umfragen") == "Fehler wird behoben"
    assert hass.session.calls[-1] == "https://stats.stromwaerme.dev/v1/flags"
    hass.session.down = True                                  # offline: alter Stand bleibt
    assert not run(fs.async_fetch()) and fs.is_off("umfragen")
    hass.session.down, hass.session.raw = False, b"kaputt"    # Unsinn: alter Stand bleibt
    assert not run(fs.async_fetch()) and fs.is_off("umfragen")
    hass.session.raw = None
    hass.session.flags = {}                                   # Schalter wieder ein
    assert run(fs.async_fetch()) and not fs.is_off("umfragen")


def test_restart_reads_saved_state():
    fs, hass = make()
    hass.session.flags = {"statistik": {"msg": "", "until": ""}}
    run(fs.async_fetch())
    fs2 = F.Fernschalter(hass)

    async def ver():
        return "2026.12.2b28"
    fs2._version = ver
    run(fs2.async_start())
    assert fs2.is_off("statistik") and fs2.last_ok > 0


def test_version_limit():
    fs, hass = make(version="2026.12.2b29")
    hass.session.flags = {"umfragen": {"msg": "", "until": "2026.12.2b28"}}
    run(fs.async_fetch())
    assert not fs.is_off("umfragen")     # neuere Version: Schalter gilt nicht mehr


def test_flag_off_helper_and_surveys_gate():
    fs, hass = make()
    assert not F.flag_off(hass, "umfragen")
    hass.session.flags = {"umfragen": {"msg": "", "until": ""}}
    run(fs.async_fetch())
    assert F.flag_off(hass, "umfragen") and not F.flag_off(hass, "statistik")
    assert not F.flag_off(types.SimpleNamespace(data={}), "umfragen")       # ohne Fernschalter nie gesperrt
    s = SV.Surveys(hass)
    hass.session.calls.clear()
    assert run(s.async_fetch()) is False and not any("/v1/surveys" in c for c in hass.session.calls)
    hass.session.flags = {}
    run(fs.async_fetch())
    assert run(s.async_fetch()) is True and any("/v1/surveys" in c for c in hass.session.calls)
