"""Tests für Modul 18 Licht & Lampen (module/licht) ohne Home Assistant.

Ausführen: python3 -m pytest tests  oder  python3 tests/test_licht.py
Geprüft werden (Build 2): Lichtfarbe aus Kelvin, hs, xy und rgb, Mischfarbe nach Helligkeit, Erkennung von Lichtgruppen
und Schalten über eine genau passende Gruppe, Brennstunden über Mitternacht und Zeitumstellung, Einschaltzeit über einen
Neustart (kurze und lange Lücke), Aufräumen nach 90 Tagen, Einstellungen und Kopie des Layouts, dazu der Python-Teil mit
Ersatz-Home-Assistant: Sensorwerte, Schalten über die Gruppe, Rechte und Neustart; ab Build 4 die Grundriss-Zuordnung.
"""
from __future__ import annotations

import asyncio
import importlib.util
import pathlib
import sys
import types
from datetime import datetime
from zoneinfo import ZoneInfo

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "module" / "licht"
TZ = ZoneInfo("Europe/Berlin")


def _load(name: str, path: pathlib.Path, pkg: str | None = None):
    spec = importlib.util.spec_from_file_location(name, path, submodule_search_locations=None)
    m = importlib.util.module_from_spec(spec)
    if pkg:
        m.__package__ = pkg
    sys.modules[name] = m
    spec.loader.exec_module(m)
    return m


L = _load("licht_logic_test", ROOT / "logic.py")


def ts(*a) -> float:
    return datetime(*a, tzinfo=TZ).timestamp()


# ------------------------------------------------------------------ Farbe
def test_kelvin_warm_und_kalt():
    r, g, b = L.kelvin_rgb(2700)
    assert r == 255 and 150 < g < 190 and b < 120          # warm: viel Rot, wenig Blau
    r2, g2, b2 = L.kelvin_rgb(6500)
    assert r2 > 240 and g2 > 240 and b2 > 240              # fast weiß
    assert L.kelvin_rgb(500) == L.kelvin_rgb(1000)         # Grenzen


def test_lampenfarbe_nach_modus():
    assert L.lamp_rgb({"color_mode": "color_temp", "color_temp_kelvin": 2700, "rgb_color": [1, 2, 3]}) == L.kelvin_rgb(2700)
    assert L.lamp_rgb({"color_mode": "rgb", "rgb_color": [167, 139, 250]}) == (167, 139, 250)
    assert L.lamp_rgb({"color_mode": "hs", "hs_color": [0, 100]}) == (255, 0, 0)
    r, g, b = L.lamp_rgb({"color_mode": "xy", "xy_color": [0.15, 0.06]})   # Blau
    assert b == 255 and r < 120 and g < 60
    assert L.lamp_rgb({}) == L.WARM
    assert L.lamp_rgb({"rgb_color": "kaputt"}) == L.WARM


def test_mischfarbe_gewichtet():
    assert L.mix([]) is None
    assert L.mix([((255, 0, 0), 0)]) is None
    assert L.mix([((255, 0, 0), 100), ((0, 0, 255), 100)]) == (128, 0, 128)
    assert L.mix([((255, 0, 0), 75), ((0, 0, 255), 25)]) == (191, 0, 64)
    assert L.hex_rgb((255, 179, 107)) == "#ffb36b" and L.hex_rgb(None) == ""


# ------------------------------------------------------------------ Gruppen
def test_gruppen_erkennen_und_waehlen():
    assert L.members({"entity_id": ["light.a", "light.b", "switch.x"]}) == ["light.a", "light.b"]
    assert L.members({"friendly_name": "x"}) == []
    G = {"light.wohnen": ["light.a", "light.b", "light.c"], "light.ab": ["light.a", "light.b"], "light.ab2": ["light.b", "light.a"]}
    assert L.group_for(["light.c", "light.b", "light.a"], G) == "light.wohnen"
    assert L.group_for(["light.a", "light.b"], G) == "light.ab"          # stabil: kleinster Name
    assert L.group_for(["light.a"], G) is None                           # eine Lampe braucht keine Gruppe
    assert L.plan_switch(["light.a", "light.b", "light.c"], G) == ["light.wohnen"]
    assert L.plan_switch(["light.a", "light.b", "light.d"], G) == ["light.ab", "light.d"]
    assert L.plan_switch(["light.d", "light.d"], G) == ["light.d"]


# ------------------------------------------------------------------ Brennstunden
def test_tage_zerlegen_mitternacht_und_zeitumstellung():
    p = L.split_days(ts(2026, 11, 21, 23, 30), ts(2026, 11, 22, 0, 45), TZ)
    assert p == [("2026-11-21", 1800.0), ("2026-11-22", 2700.0)]
    p = L.split_days(ts(2026, 10, 24, 23, 0), ts(2026, 10, 25, 23, 0), TZ)   # Umstellung auf Winterzeit: Tag hat 25 Std.
    assert p[0] == ("2026-10-24", 3600.0) and p[1] == ("2026-10-25", 25 * 3600 - 3600.0)


def test_brenndauer_start_tick_stop():
    B = L.Burn(TZ)
    B.start("light.a", ts(2026, 11, 22, 18, 0))
    B.start("light.a", ts(2026, 11, 22, 18, 5))                    # doppelt: Einschaltzeit bleibt
    B.tick(ts(2026, 11, 22, 19, 0))
    assert B.today(ts(2026, 11, 22, 19, 0)) == {"light.a": 3600.0}
    B.stop("light.a", ts(2026, 11, 22, 19, 30))
    assert B.today(ts(2026, 11, 22, 20, 0)) == {"light.a": 5400.0} and "light.a" not in B.on
    B.stop("light.a", ts(2026, 11, 22, 21, 0))                     # schon aus: nichts passiert
    assert B.today(ts(2026, 11, 22, 21, 0))["light.a"] == 5400.0
    w = B.week(ts(2026, 11, 22, 21, 0))
    assert len(w) == 7 and w[-1] == {"day": "2026-11-22", "h": 1.5} and w[0]["h"] == 0


def test_neustart_kurze_und_lange_luecke():
    B = L.Burn(TZ)
    B.start("light.a", ts(2026, 11, 22, 17, 0))
    B.start("light.b", ts(2026, 11, 22, 17, 0))
    B.start("light.c", ts(2026, 11, 22, 17, 0))
    B.tick(ts(2026, 11, 22, 18, 0))
    data = B.dump()
    # Neustart: a ist nach 10 Min. noch an, c ist jetzt aus, d war unbekannt
    B2 = L.Burn(TZ, data)
    B2.resume({"light.a": ts(2026, 11, 22, 18, 9), "light.d": ts(2026, 11, 22, 18, 5)}, ts(2026, 11, 22, 18, 10))
    assert B2.on["light.a"] == ts(2026, 11, 22, 17, 0)             # Einschaltzeit übersteht den Neustart
    assert B2.today(ts(2026, 11, 22, 18, 10))["light.a"] == 3600 + 600   # kurze Lücke zählt mit
    assert "light.c" not in B2.on and "light.b" not in B2.on
    assert B2.on["light.d"] == ts(2026, 11, 22, 18, 5)             # unbekannt: an seit last_changed
    # lange Lücke (2 Std.) zählt nicht
    B3 = L.Burn(TZ, data)
    B3.resume({"light.a": None}, ts(2026, 11, 22, 20, 0))
    assert B3.today(ts(2026, 11, 22, 20, 0))["light.a"] == 3600 and B3.cut["light.a"] == ts(2026, 11, 22, 20, 0)


def test_aufraeumen_und_kaputte_daten():
    B = L.Burn(TZ, {"on": {"light.a": "x", "light.b": 5.0}, "days": {"2026-01-01": {"light.a": 10}, "kaputt": {}, "2026-11-20": {"light.a": -3}}})
    assert B.on == {"light.b": 5.0} and "kaputt" not in B.days and B.days["2026-11-20"] == {}
    B.prune(ts(2026, 11, 22, 12, 0), keep=lambda e: False)
    assert "2026-01-01" not in B.days and B.on == {}


def test_meine_lampen_pruefen():
    L2 = L.clean_lamps([{"e": "light.a", "n": "  Decke Wohnen  ", "room": "wohnen", "k": "spot", "alloff": False},
                        {"e": "light.a", "n": "doppelt"}, {"e": "switch.x"}, "kaputt", {"e": "light.b", "room": "bad id!", "k": "laser"}])
    assert L2 == [{"e": "light.a", "n": "Decke Wohnen", "room": "wohnen", "k": "spot", "alloff": False},
                  {"e": "light.b", "n": "", "room": "", "k": "decke", "alloff": True}]
    assert len(L.clean_lamps([{"e": f"light.l{i}"} for i in range(400)])) == L.LAMPS_MAX
    assert L.guess_kind("LED-Streifen Sofa") == "streifen" and L.guess_kind("Stehlampe") == "steh" and L.guess_kind("Connectivity kit-ledBox") == "streifen"
    assert L.guess_kind("Nachttisch") == "tisch" and L.guess_kind("Wandlampe Terrasse") == "aussen" and L.guess_kind("H70D1") == "decke"
    assert L.clean_ignored(["light.x", "sensor.y", 3]) == ["light.x"]


def test_einstellungen_und_layout_kopie():
    assert L.clean_prefs(None) == {"nacht": {"von": "", "bis": ""}, "aus": [], "an": []}
    assert L.clean_prefs({"view": "list", "optik": "alt"}) == {"nacht": {"von": "", "bis": ""}, "aus": [], "an": []}
    assert L.clean_prefs({"view": "karte", "optik": 1}) == {"nacht": {"von": "", "bis": ""}, "aus": [], "an": []}
    assert L.clean_legacy("x") is None
    leg = L.clean_legacy({"scenes": {"night": "scene.nacht", "evil": "x"}, "hours": 3, "hidden": ["garten", 5]})
    assert leg == {"scenes": {"night": "scene.nacht", "arrive": "", "cozy": ""}, "hours": 2, "hidden": ["garten"]}


# ------------------------------------------------------------------ Python-Teil mit Ersatz-Home-Assistant
class _State:
    def __init__(self, eid, state, attrs=None, lc=None):
        self.entity_id, self.state, self.attributes = eid, state, attrs or {}
        self.last_changed = datetime.fromtimestamp(lc or ts(2026, 11, 22, 18, 0), TZ)


class _States:
    def __init__(self):
        self.d: dict[str, _State] = {}

    def get(self, e):
        return self.d.get(e)

    def async_entity_ids(self, dom):
        return [e for e in self.d if e.startswith(dom + ".")]

    def async_all(self, dom):
        return [v for e, v in self.d.items() if e.startswith(dom + ".")]


class _Services:
    def __init__(self):
        self.calls = []

    async def async_call(self, dom, svc, data, blocking=False):
        self.calls.append((dom, svc, data))
        if "light.kaputt" in data.get("entity_id", []):
            raise RuntimeError("No such command : on on device ogp://x (ogp:Light)")


class _Bus:
    def __init__(self):
        self.cbs = {}

    @property
    def cb(self):
        return self.cbs.get("state_changed")

    def async_listen(self, ev, cb):
        self.cbs[ev] = cb
        return lambda: None


class _Hass:
    def __init__(self):
        self.states, self.services, self.bus, self.data, self.tasks = _States(), _Services(), _Bus(), {}, []

    def async_create_task(self, coro):
        self.tasks.append(coro)

    def run(self):
        while self.tasks:
            asyncio.run(self.tasks.pop(0))


class _StoreX:
    DATA: dict = {}

    def __init__(self, key):
        self.key = key

    async def async_load(self):
        import json
        d = _StoreX.DATA.get(self.key)
        return json.loads(json.dumps(d)) if d is not None else None

    async def async_save(self, d):
        import json
        _StoreX.DATA[self.key] = json.loads(json.dumps(d))

    def async_delay_save(self, fn, delay=0):
        _StoreX.DATA[self.key] = fn()


class _Core:
    def __init__(self, hass):
        self.hass, self.cmds, self.provided = hass, {}, {}

    def store(self, v=1):
        return _StoreX("licht")

    def cmd(self, n, h):
        self.cmds[n] = h

    def on_unload(self, u):
        pass

    def every(self, s, cb):
        return lambda: None

    def provide(self, k, o):
        self.hass.data.setdefault("fenster_heizung", {})[k] = o

    def areas(self):
        return [{"id": "wohnen", "name": "Wohnzimmer", "floor": "eg", "icon": ""}]


NOW = [ts(2026, 11, 22, 19, 0)]


def _manager():
    """manager.py mit Ersatzmodulen laden (eigene Module, keine fremden Testdateien überschreiben)."""
    saved = {k: sys.modules.get(k) for k in ("homeassistant", "homeassistant.core", "homeassistant.util", "homeassistant.util.dt",
                                               "custom_components", "custom_components.fenster_heizung", "custom_components.fenster_heizung.modul_basis",
                                               "custom_components.fenster_heizung.const", "custom_components.fenster_heizung.melden", "custom_components.fenster_heizung.kern", "custom_components.fenster_heizung.kern.raeume", "licht_pkg", "licht_pkg.logic")}

    def stub(name, **a):
        m = types.ModuleType(name)
        m.__dict__.update(a)
        sys.modules[name] = m
        return m

    class ModulFehler(Exception):
        pass

    class FestesModul:
        def __init__(self, core):
            self.core, self.hass = core, core.hass

    stub("homeassistant"); stub("homeassistant.core", Event=object, callback=lambda f: f); stub("homeassistant.util")
    stub("homeassistant.util.dt", DEFAULT_TIME_ZONE=TZ, now=lambda: datetime.fromtimestamp(NOW[0], TZ),
         utc_from_timestamp=lambda t: datetime.fromtimestamp(t, ZoneInfo("UTC")))
    stub("custom_components"); stub("custom_components.fenster_heizung")
    stub("custom_components.fenster_heizung.modul_basis", ModulFehler=ModulFehler, FestesModul=FestesModul)
    stub("custom_components.fenster_heizung.const", DOMAIN="fenster_heizung", PANEL_URL="fenster-heizung")

    async def senden(hass, svc, data, art, **k):
        await hass.services.async_call(*svc.split(".", 1), data)
        return True
    stub("custom_components.fenster_heizung.melden", senden=senden, empfaenger=lambda hass, art, ziele: list(ziele))
    stub("custom_components.fenster_heizung.kern"); stub("custom_components.fenster_heizung.kern.raeume", raeume=lambda hass: None, raum_liste=lambda hass, b: b)
    pkg = stub("licht_pkg"); pkg.__path__ = [str(ROOT)]
    _load("licht_pkg.logic", ROOT / "logic.py", "licht_pkg")
    M = _load("licht_pkg.manager", ROOT / "manager.py", "licht_pkg")
    M.time = types.SimpleNamespace(time=lambda: NOW[0])
    for k, v in saved.items():  # Ersatzmodule wieder entfernen
        if v is None:
            sys.modules.pop(k, None)
        else:
            sys.modules[k] = v
    return M, ModulFehler


def _haus(H):
    S = H.states.d
    S["light.decke"] = _State("light.decke", "on", {"friendly_name": "Decke", "color_mode": "color_temp", "color_temp_kelvin": 2700, "brightness": 153}, ts(2026, 11, 22, 17, 0))
    S["light.steh"] = _State("light.steh", "on", {"friendly_name": "Stehlampe"}, ts(2026, 11, 22, 18, 30))
    S["light.bad"] = _State("light.bad", "off", {"friendly_name": "Bad"})
    S["light.wohnen"] = _State("light.wohnen", "on", {"friendly_name": "Wohnen (Gruppe)", "entity_id": ["light.decke", "light.steh"]})


def test_python_teil_sensoren_schalten_neustart():
    M, ModulFehler = _manager()
    _StoreX.DATA.clear()
    H = _Hass(); _haus(H)
    A = M.Modul(_Core(H))
    asyncio.run(A.async_setup())
    v = A.values()
    assert v["sensor"]["lampen_an"]["value"] == 2 and v["sensor"]["lampen_an"]["attrs"]["von"] == 3   # Gruppe zählt nicht
    assert v["sensor"]["laengste_an"]["value"] == 120 and v["sensor"]["laengste_an"]["attrs"]["lampe"] == "Decke"
    st = asyncio.run(A.core.cmds["get"]({"legacy": {"scenes": {"night": "scene.nacht"}, "hours": 4}}, True))
    assert st["groups"] == {"light.wohnen": ["light.decke", "light.steh"]} and st["legacy"] is True and A.legacy["hours"] == 4
    # Raum schalten: Gruppe passt genau
    r = asyncio.run(A.core.cmds["act"]({"a": "switch", "ids": ["light.steh", "light.decke"], "on": False}, False))
    assert r["via"] == ["light.wohnen"] and H.services.calls[-1] == ("light", "turn_off", {"entity_id": ["light.wohnen"]})
    asyncio.run(A.core.cmds["act"]({"a": "switch", "ids": ["light.bad", "light.unbekannt"], "on": True, "brightness_pct": 400}, False))
    assert H.services.calls[-1] == ("light", "turn_on", {"entity_id": ["light.bad"], "brightness_pct": 100})
    H.states.d["light.kaputt"] = _State("light.kaputt", "off", {"friendly_name": "LED-Box"})
    try:   # Fehler der Integration kommt als verständliche Meldung an
        asyncio.run(A.core.cmds["act"]({"a": "switch", "ids": ["light.kaputt"], "on": True}, False)); assert False
    except ModulFehler as e:
        assert "Integration meldet" in str(e) and "No such command" in str(e)
    H.states.d.pop("light.kaputt")
    try:
        asyncio.run(A.core.cmds["set"]({"prefs": {"an": ["notify.mobile_app_x"]}}, False)); assert False
    except ModulFehler:
        pass
    assert asyncio.run(A.core.cmds["set"]({"prefs": {"an": ["notify.mobile_app_x"]}}, True))["prefs"]["an"] == ["notify.mobile_app_x"]
    # Ereignis: Decke geht aus
    NOW[0] = ts(2026, 11, 22, 19, 30)
    old, H.states.d["light.decke"] = H.states.d["light.decke"], _State("light.decke", "off")
    H.bus.cb(types.SimpleNamespace(data={"entity_id": "light.decke", "old_state": old, "new_state": H.states.d["light.decke"]}))
    assert "light.decke" not in A.burn.on and A.burn.today(NOW[0])["light.decke"] == 9000   # 17:00–19:30
    # Neustart nach 5 Min.: Stehlampe behält „an seit 18:30“
    asyncio.run(A.async_unload())
    NOW[0] = ts(2026, 11, 22, 19, 35)
    A2 = M.Modul(_Core(H)); asyncio.run(A2.async_setup())
    assert A2.burn.on["light.steh"] == ts(2026, 11, 22, 18, 30) and A2.prefs["an"] == ["notify.mobile_app_x"] and A2.legacy["hours"] == 4
    # Build 6: Meine Lampen
    st = asyncio.run(A2.core.cmds["set"]({"mode": "mine", "lamps": [{"e": "light.steh", "n": "Leselicht"}, {"e": "light.wohnen"}], "ignored": ["light.bad"]}, True))
    assert st["mode"] == "mine" and [x["e"] for x in st["lamps"]] == ["light.steh", "light.wohnen"] and st["ignored"] == ["light.bad"]
    assert A2._lamps() == ["light.steh", "light.wohnen"]                        # nur hinzugefügte, Gruppen erlaubt
    assert A2.values()["sensor"]["lampen_an"]["attrs"]["von"] == 2
    try:   # nicht hinzugefügte Lampe lässt sich über das Modul nicht schalten
        asyncio.run(A2.core.cmds["act"]({"a": "switch", "ids": ["light.bad"], "on": True}, False)); assert False
    except ModulFehler:
        pass
    # Fehler an der Lampe merken und nach Erfolg vergessen
    H.states.d["light.kaputt"] = _State("light.kaputt", "off", {"friendly_name": "LED-Box"})
    asyncio.run(A2.core.cmds["set"]({"lamps": [{"e": "light.steh"}, {"e": "light.kaputt"}]}, True))
    try:
        asyncio.run(A2.core.cmds["act"]({"a": "switch", "ids": ["light.kaputt"], "on": True}, False)); assert False
    except ModulFehler:
        pass
    assert "No such command" in A2.errs["light.kaputt"]["msg"] and asyncio.run(A2.core.cmds["get"]({}, True))["errs"]["light.kaputt"]
    asyncio.run(A2.core.cmds["act"]({"a": "test", "e": "light.steh"}, False))
    assert H.services.calls[-1] == ("light", "turn_on", {"entity_id": "light.steh", "flash": "short"})
    asyncio.run(A2.async_unload())
    A3 = M.Modul(_Core(H)); asyncio.run(A3.async_setup())
    assert A3.mode == "mine" and [x["e"] for x in A3.lamps] == ["light.steh", "light.kaputt"] and A3.errs == {}   # Liste bleibt, Fehler sind nur bis zum Neustart
    assert round(A2.values()["sensor"]["licht_heute"]["value"], 2) == round((9000 + 65 * 60) / 3600, 2)


# ------------------------------------------------------------------ Regeln (Build 8)
def test_regeln_pruefen():
    R = L.clean_rules([
        {"id": "r1", "t": "motion", "sensors": ["binary_sensor.flur", "light.x"], "lamps": ["light.flur", "sensor.y"], "off_min": 999, "cond": "nie", "bri": -5},
        {"id": "r1", "t": "away"}, {"id": "bad id!", "t": "away"}, {"id": "r2", "t": "laser"},
        {"id": "r3", "t": "sun", "off": "25:00", "offset": -500}, {"id": "r4", "t": "sun", "off": "sunrise"}, {"id": "r5", "t": "alarm", "on": False}])
    assert [r["id"] for r in R] == ["r1", "r3", "r4", "r5"]
    m = R[0]
    assert m["sensors"] == ["binary_sensor.flur"] and m["lamps"] == ["light.flur"] and m["off_min"] == 120 and m["cond"] == "dark" and m["bri"] == 0 and m["on"]
    assert R[1]["off"] == "23:00" and R[1]["offset"] == -120 and R[2]["off"] == "sunrise"
    assert R[3]["on"] is False and R[3]["off_end"] is True
    assert L.rule_text(m, 1, "Flur") == "Bewegung · Flur → 1 Lampe an, wenn dunkel, aus nach 120 Min. ohne Bewegung"
    assert L.rule_text({"t": "away", "delay_min": 10}, 0, "") == "Alle weg seit 10 Min. → Alle aus"
    assert L.rule_text(R[2], 2, "") == "Sonnenuntergang → 2 Lampen an, aus bei Sonnenaufgang"


def test_bewegung_schritt():
    r = {"t": "motion", "lamps": ["light.a", "light.b"], "cond": "dark", "off_min": 5, "bri": 80, "night_bri": 20}
    abend, nacht = datetime(2026, 11, 22, 19, 0, tzinfo=TZ), datetime(2026, 11, 22, 23, 30, tzinfo=TZ)
    t = ts(2026, 11, 22, 19, 0)
    assert L.motion_step(r, t, abend, True, t, True, {"light.a": False, "light.b": True}, set()) == ("on", ["light.a"], 80)
    assert L.motion_step(r, t, nacht, True, t, True, {"light.a": False, "light.b": False}, set()) == ("on", ["light.a", "light.b"], 20)
    assert L.motion_step(r, t, abend, True, t, False, {"light.a": False, "light.b": False}, set()) is None            # hell: nichts
    assert L.motion_step({**r, "cond": "always"}, t, abend, True, t, False, {"light.a": False, "light.b": False}, set())[0] == "on"
    # ohne Bewegung: erst nach 5 Min. aus, und nur, was die Regel selbst angemacht hat
    assert L.motion_step(r, t + 240, abend, False, t, True, {"light.a": True, "light.b": True}, {"light.a"}) is None
    assert L.motion_step(r, t + 300, abend, False, t, True, {"light.a": True, "light.b": True}, {"light.a"}) == ("off", ["light.a"], None)
    assert L.motion_step(r, t + 300, abend, False, t, True, {"light.a": False, "light.b": True}, {"light.a"}) == ("forget", [], None)
    assert L.motion_step({**r, "off_min": 0}, t + 9999, abend, False, t, True, {"light.a": True}, {"light.a"}) is None   # nie aus
    assert L.is_dark("above_horizon", None, 30) is False and L.is_dark("below_horizon", None, 30) is True
    assert L.is_dark("above_horizon", 12.0, 30) is True and L.is_dark("below_horizon", 80.0, 30) is False                  # Lux gewinnt


def test_alle_weg_und_abends():
    r = {"t": "away", "delay_min": 10}
    t = ts(2026, 11, 22, 8, 0)
    assert L.away_step(r, 0, 2, t, t + 599, False) is False and L.away_step(r, 0, 2, t, t + 600, False) is True
    assert L.away_step(r, 1, 2, t, t + 9999, False) is False and L.away_step(r, 0, 0, t, t + 9999, False) is False
    assert L.away_step(r, 0, 2, t, t + 9999, True) is False                                                             # nur einmal
    s = {"t": "sun", "offset": 15, "off": "23:00"}
    ss, sr = datetime(2026, 11, 22, 16, 30, tzinfo=TZ), datetime(2026, 11, 23, 7, 50, tzinfo=TZ)
    done: dict = {}
    assert L.sun_step(s, datetime(2026, 11, 22, 16, 40, tzinfo=TZ), ss, sr, done) is None
    assert L.sun_step(s, datetime(2026, 11, 22, 16, 45, tzinfo=TZ), ss, sr, done) == "on"
    done["on"] = "2026-11-22"
    assert L.sun_step(s, datetime(2026, 11, 22, 20, 0, tzinfo=TZ), ss, sr, done) is None                               # schon an
    assert L.sun_step(s, datetime(2026, 11, 22, 23, 0, tzinfo=TZ), ss, sr, done) == "off"
    done["off"] = "2026-11-22"
    assert L.sun_step(s, datetime(2026, 11, 22, 23, 30, tzinfo=TZ), ss, sr, done) is None
    s2 = {"t": "sun", "offset": 0, "off": "sunrise"}
    d2 = {"on": "2026-11-22"}
    assert L.sun_step(s2, datetime(2026, 11, 23, 7, 55, tzinfo=TZ), ss, sr, d2) == "off"


def test_python_teil_regeln():
    M, ModulFehler = _manager()
    _StoreX.DATA.clear()
    NOW[0] = ts(2026, 11, 22, 19, 0)
    H = _Hass(); S = H.states.d
    S["light.flur"] = _State("light.flur", "off", {"friendly_name": "Flur"})
    S["light.wohnen"] = _State("light.wohnen", "on", {"friendly_name": "Wohnen"})
    S["binary_sensor.flur_bew"] = _State("binary_sensor.flur_bew", "off")
    S["sun.sun"] = _State("sun.sun", "below_horizon")
    S["person.anna"] = _State("person.anna", "home")
    A = M.Modul(_Core(H)); asyncio.run(A.async_setup())
    st = asyncio.run(A.core.cmds["set"]({"rules": [
        {"id": "m1", "t": "motion", "sensors": ["binary_sensor.flur_bew"], "lamps": ["light.flur"], "off_min": 2, "n": "Flur"},
        {"id": "a1", "t": "away", "delay_min": 5}, {"id": "x1", "t": "alarm", "lamps": ["light.flur"]}]}, True))
    assert [r["id"] for r in st["rules"]] == ["m1", "a1", "x1"] and st["rinfo"]["m1"]["lamps"] == ["light.flur"]
    # Bewegung → Flur an
    old, S["binary_sensor.flur_bew"] = S["binary_sensor.flur_bew"], _State("binary_sensor.flur_bew", "on")
    H.bus.cb(types.SimpleNamespace(data={"entity_id": "binary_sensor.flur_bew", "old_state": old, "new_state": S["binary_sensor.flur_bew"]})); H.run()
    assert H.services.calls[-1] == ("light", "turn_on", {"entity_id": ["light.flur"]}) and A._rs["m1"]["mine"] == {"light.flur"}
    assert A.rlog[0]["id"] == "m1" and "Bewegung → an: Flur" in A.rlog[0]["txt"]
    S["light.flur"] = _State("light.flur", "on")
    # Bewegung weg, nach 2 Min. aus
    S["binary_sensor.flur_bew"] = _State("binary_sensor.flur_bew", "off")
    NOW[0] += 60; asyncio.run(A._rules_eval(None)); n = len(H.services.calls)
    NOW[0] += 61; asyncio.run(A._rules_eval(None))
    assert len(H.services.calls) == n + 1 and H.services.calls[-1] == ("light", "turn_off", {"entity_id": ["light.flur"]}) and not A._rs["m1"]["mine"]
    # Pause: nichts passiert
    asyncio.run(A.core.cmds["act"]({"a": "rules_pause", "min": 60}, True))
    S["binary_sensor.flur_bew"] = _State("binary_sensor.flur_bew", "on"); S["light.flur"] = _State("light.flur", "off")
    n = len(H.services.calls); asyncio.run(A._rules_eval("binary_sensor.flur_bew"))
    assert len(H.services.calls) == n
    asyncio.run(A.core.cmds["act"]({"a": "rules_pause", "min": 0}, True))
    # Alle weg: nach 5 Min. aus (Wohnen ist an)
    S["person.anna"] = _State("person.anna", "not_home")
    asyncio.run(A._rules_eval("person.anna"))
    NOW[0] += 301; S["binary_sensor.flur_bew"] = _State("binary_sensor.flur_bew", "off")
    asyncio.run(A._rules_eval(None))
    assert ("light", "turn_off", {"entity_id": ["light.wohnen"]}) in H.services.calls[-2:] and "Alle weg" in A.rlog[0]["txt"]
    # Alarm aus Modul 11 → an mit 100 %, Ende → wieder aus
    S["light.flur"] = _State("light.flur", "off")
    H.bus.cbs["fenster_heizung_sicherheit"](types.SimpleNamespace(data={"art": "alarm", "name": "Rauchmelder Küche"})); H.run()
    assert H.services.calls[-1] == ("light", "turn_on", {"entity_id": ["light.flur"], "brightness_pct": 100})
    S["light.flur"] = _State("light.flur", "on")
    H.bus.cbs["fenster_heizung_sicherheit"](types.SimpleNamespace(data={"art": "ende"})); H.run()
    assert H.services.calls[-1] == ("light", "turn_off", {"entity_id": ["light.flur"]})
    try:
        asyncio.run(A.core.cmds["act"]({"a": "rule_test", "id": "m1"}, False)); assert False
    except ModulFehler:
        pass
    asyncio.run(A.async_unload())
    A2 = M.Modul(_Core(H)); asyncio.run(A2.async_setup())
    assert [r["id"] for r in A2.rules] == ["m1", "a1", "x1"] and len(A2.rlog) >= 4   # Regeln und Protokoll überstehen den Neustart


# ------------------------------------------------------------------ Build 15: Hand, Neustart, Alarm, Nachtzeit, langes Licht
def _regelhaus(rules, **st):
    M, _ = _manager()
    _StoreX.DATA.clear()
    NOW[0] = ts(2026, 11, 22, 19, 0)
    H = _Hass(); S = H.states.d
    S["light.flur"] = _State("light.flur", "off", {"friendly_name": "Flur"})
    S["binary_sensor.flur"] = _State("binary_sensor.flur", "off", {"device_class": "motion"})
    S["sun.sun"] = _State("sun.sun", "below_horizon")
    for e, x in st.items():
        S[e.replace("__", ".")] = _State(e.replace("__", "."), *x)
    A = M.Modul(_Core(H)); asyncio.run(A.async_setup()); H.run()
    asyncio.run(A.core.cmds["set"]({"rules": rules}, True))
    return M, H, A


def _setze(H, e, zustand, attrs=None):
    """Zustand ändern und das Ereignis auslösen, so wie Home Assistant es täte."""
    S = H.states.d
    old = S.get(e)
    S[e] = _State(e, zustand, attrs if attrs is not None else dict(old.attributes) if old else {}, NOW[0])
    H.bus.cb(types.SimpleNamespace(data={"entity_id": e, "old_state": old, "new_state": S[e]})); H.run()


FLUR = {"id": "m1", "t": "motion", "sensors": ["binary_sensor.flur"], "lamps": ["light.flur"], "off_min": 5}


def _takt(A, s=20):
    NOW[0] += s
    asyncio.run(A._rules_eval(None))


def test_von_hand_aus_bleibt_aus_bis_der_raum_leer_ist():
    _, H, A = _regelhaus([FLUR])
    _setze(H, "binary_sensor.flur", "on")
    assert H.services.calls[-1][1] == "turn_on"
    _setze(H, "light.flur", "on")
    NOW[0] += 60; _setze(H, "light.flur", "off")                       # jemand drückt den Schalter, Bewegung läuft weiter
    n = len(H.services.calls)
    for _ in range(30):
        _takt(A)
    assert len(H.services.calls) == n and set(A.halt) == {"light.flur"} and "Von Hand aus" in A.rlog[0]["txt"]
    assert asyncio.run(A.core.cmds["get"]({}, True))["rinfo"]["m1"]["hand"] == ["light.flur"]
    _setze(H, "binary_sensor.flur", "off")
    NOW[0] += 100; _setze(H, "binary_sensor.flur", "on")               # nach 2 Min. zurück: gilt noch
    assert len(H.services.calls) == n
    _setze(H, "binary_sensor.flur", "off"); _takt(A, 301)              # 5 Min. leer
    _setze(H, "binary_sensor.flur", "on")
    assert len(H.services.calls) == n + 1 and H.services.calls[-1][1] == "turn_on"


def test_eigenes_ausschalten_und_nicht_erreichbar_sind_keine_hand():
    _, H, A = _regelhaus([FLUR])
    _setze(H, "binary_sensor.flur", "on"); _setze(H, "light.flur", "on"); _setze(H, "binary_sensor.flur", "off")
    _setze(H, "light.flur", "unavailable"); _setze(H, "light.flur", "on")
    assert A._rs["m1"]["mine"] == {"light.flur"} and not A._sperre()
    _takt(A, 300)
    assert H.services.calls[-1][1] == "turn_off"
    _setze(H, "light.flur", "off")                                      # Rückmeldung auf den eigenen Befehl
    assert not A._sperre()
    _setze(H, "binary_sensor.flur", "on")
    assert H.services.calls[-1][1] == "turn_on"
    _setze(H, "light.flur", "on"); _setze(H, "light.flur", "off"); assert A._sperre()
    _setze(H, "light.flur", "on"); assert not A._sperre()      # von Hand wieder an


def test_neustart_vergisst_nicht():
    M, H, A = _regelhaus([FLUR])
    _setze(H, "binary_sensor.flur", "on"); _setze(H, "light.flur", "on"); _setze(H, "binary_sensor.flur", "off")
    asyncio.run(A.async_unload())
    NOW[0] += 60
    lampe = H.states.d.pop("light.flur"); melder = H.states.d.pop("binary_sensor.flur")   # beim Start noch nicht da
    B = M.Modul(_Core(H)); asyncio.run(B.async_setup())
    n = len(H.services.calls)
    for _ in range(20):
        _takt(B)
    assert B._rs["m1"]["mine"] == {"light.flur"} and len(H.services.calls) == n
    H.states.d["light.flur"], H.states.d["binary_sensor.flur"] = lampe, melder
    _takt(B)
    assert len(H.services.calls) == n + 1 and H.services.calls[-1][1] == "turn_off"
    # Lampe war beim Start da: Die Wartezeit beginnt neu, statt sofort auszuschalten
    M, H, A = _regelhaus([FLUR])
    _setze(H, "binary_sensor.flur", "on"); _setze(H, "light.flur", "on"); _setze(H, "binary_sensor.flur", "off")
    asyncio.run(A.async_unload()); NOW[0] += 3600
    B = M.Modul(_Core(H)); asyncio.run(B.async_setup()); n = len(H.services.calls)
    _takt(B); assert len(H.services.calls) == n
    _takt(B, 300); assert H.services.calls[-1][1] == "turn_off"


def test_alarm_stellt_licht_wieder_her():
    W = {"friendly_name": "Wohnen", "brightness": 102, "color_mode": "color_temp", "color_temp_kelvin": 2400}
    B = {"friendly_name": "Büro", "brightness": 50, "color_mode": "hs", "rgb_color": (139, 92, 246)}
    M, H, A = _regelhaus([{"id": "x", "t": "alarm"}], light__wohnen=("on", W), light__buero=("on", B), light__kind=("on", {"brightness": 80}))
    sf = lambda **d: (H.bus.cbs["fenster_heizung_sicherheit"](types.SimpleNamespace(data=d)), H.run())  # noqa: E731
    sf(art="alarm", name="Küche")
    assert H.services.calls[-1][2]["brightness_pct"] == 100 and len(H.services.calls[-1][2]["entity_id"]) == 4
    for e in ("light.wohnen", "light.buero", "light.kind", "light.flur"):
        _setze(H, e, "on", {**H.states.d[e].attributes, "brightness": 255})
    sf(art="alarm", name="Flur")                                        # zweiter Melder überschreibt das Gemerkte nicht
    asyncio.run(A.async_unload()); A = M.Modul(_Core(H)); asyncio.run(A.async_setup())   # Neustart während des Alarms
    _setze(H, "light.kind", "off")                                      # hat jemand inzwischen ausgemacht
    asyncio.run(A.core.cmds["act"]({"a": "rules_pause", "min": 60}, True))
    n = len(H.services.calls); sf(art="ende")
    key = lambda c: str(c[2]["entity_id"])  # noqa: E731
    assert sorted(H.services.calls[n:], key=key) == sorted([("light", "turn_off", {"entity_id": ["light.flur"]}),
                                    ("light", "turn_on", {"entity_id": "light.wohnen", "brightness": 102, "color_temp_kelvin": 2400}),
                                    ("light", "turn_on", {"entity_id": "light.buero", "brightness": 50, "rgb_color": [139, 92, 246]})], key=key)
    assert "wie vorher" in A.rlog[0]["txt"] and not A._rs["x"]["prev"]
    n = len(H.services.calls); sf(art="ende"); assert len(H.services.calls) == n


def test_nachtzeit():
    d = lambda h, m=0: datetime(2026, 11, 22, h, m, tzinfo=TZ)  # noqa: E731
    assert L.is_night(d(22)) and L.is_night(d(5, 59)) and not L.is_night(d(6))
    assert L.is_night(d(6, 15), "22:00", "06:30") and not L.is_night(d(13), "22:00", "06:30") and L.is_night(d(1), "00:30", "05:00") and not L.is_night(d(23), "00:30", "05:00")
    P = L.clean_prefs({"nacht": {"von": "23:00", "bis": "05:30"}, "an": ["notify.mobile_app_a", "light.x", 3]})
    assert P["nacht"] == {"von": "23:00", "bis": "05:30"} and P["an"] == ["notify.mobile_app_a"]
    assert L.clean_prefs({"nacht": {"von": "25:00", "bis": "05:30"}})["nacht"] == {"von": "", "bis": ""} == L.clean_prefs({"nacht": {"von": "05:00", "bis": "05:00"}})["nacht"]
    _, H, A = _regelhaus([{**FLUR, "bri": 80, "night_bri": 10}])
    asyncio.run(A.core.cmds["set"]({"prefs": {"nacht": {"von": "18:30", "bis": "06:00"}}}, True))
    _setze(H, "binary_sensor.flur", "on")
    assert H.services.calls[-1][2]["brightness_pct"] == 10
    H.data["fenster_heizung"]["kern"] = types.SimpleNamespace(meldungen=types.SimpleNamespace(cfg={"ruhe": {"an": False, "von": "21:00", "bis": "07:00"}}))
    st = asyncio.run(A.core.cmds["set"]({"prefs": {"nacht": {"von": "", "bis": ""}}}, True))
    assert st["nacht"] == ["21:00", "07:00"]


def test_licht_lange_an_wird_einmal_gemeldet():
    _, H, A = _regelhaus([{"id": "s", "t": "sun", "lamps": ["light.terrasse"]}], light__terrasse=("off", {"friendly_name": "Terrasse"}))
    H.data["fenster_heizung"]["kern"] = types.SimpleNamespace(meldungen=types.SimpleNamespace(cfg={"ruhe": {"an": False, "von": "22:00", "bis": "06:30"}}))
    A._area = lambda e: {"light.flur": "wohnen", "binary_sensor.flur": "wohnen", "light.terrasse": "garten"}.get(e, "")
    asyncio.run(A.core.cmds["set"]({"prefs": {"an": ["notify.mobile_app_a"]}}, True))
    meld = lambda: [c for c in H.services.calls if c[0] == "notify"]  # noqa: E731
    _setze(H, "light.flur", "on"); _setze(H, "light.terrasse", "on"); A._rt("s")["mine"].add("light.terrasse")
    NOW[0] += 7000; A._lang_tick(); H.run(); assert not meld()
    _setze(H, "binary_sensor.flur", "on"); NOW[0] += 600; A._lang_tick(); H.run(); assert not meld()   # jemand ist da
    _setze(H, "binary_sensor.flur", "off"); A._lang_tick(); H.run()
    assert len(meld()) == 1 and "Wohnzimmer" in meld()[0][2]["title"] and "2 Std." in meld()[0][2]["message"]   # Abendlicht (Terrasse) zählt nicht
    assert A.summary()["hints"][0]["t"].startswith("Wohnzimmer")
    for _ in range(5):
        NOW[0] += 600; A._lang_tick(); H.run()
    assert len(meld()) == 1
    H.bus.cbs["mobile_app_notification_action"](types.SimpleNamespace(data={"action": meld()[0][2]["data"]["actions"][0]["action"]})); H.run()
    assert H.services.calls[-1] == ("light", "turn_off", {"entity_id": ["light.flur"]})
    _setze(H, "light.flur", "off"); assert not A.long and not A.lsent and not A.summary()["hints"]


if __name__ == "__main__":
    n = 0
    for k, f in list(globals().items()):
        if k.startswith("test_") and callable(f):
            f(); n += 1
    print(f"{n} Tests ok")


def test_szenen_pruefen_und_alte_knoepfe():
    Z = L.clean_szenen([{"id": "a", "n": " Film ", "i": "x", "room": "wohnen", "fade": 7, "s": [{"e": "light.a", "an": True, "br": 400, "rgb": [1, 2, 999], "kel": 2700}, {"e": "switch.b", "an": True}, {"e": "light.c", "br": 5}]},
                        {"id": "a", "ha": "scene.x"}, {"id": "b", "ha": "light.x"}, {"id": "c", "ha": "script.kino", "s": [{"e": "light.a", "an": True}]}, "x"])
    assert [z["id"] for z in Z] == ["a", "c"] and Z[1]["s"] == [] and Z[1]["ha"] == "script.kino"
    assert Z[0] == {"id": "a", "n": "Film", "i": "palette", "room": "wohnen", "ha": "", "fade": 0, "kn": True, "s": [{"e": "light.a", "an": True, "br": 100, "rgb": [1, 2, 255]}, {"e": "light.c", "an": False}]}
    alt = L.szenen_aus_layout({"night": "scene.nacht", "arrive": "", "cozy": "script.gem"})
    assert [(z["id"], z["n"], z["ha"]) for z in alt] == [("night", "Gute Nacht", "scene.nacht"), ("cozy", "Gemütlich", "script.gem")] and L.szenen_aus_layout(None) == []


def test_szene_schickt_nur_was_die_lampe_kann():
    x = {"e": "light.a", "an": True, "br": 40, "kel": 1500}
    assert L.szene_daten(x, {"supported_color_modes": ["onoff"]}, 5) == {}
    assert L.szene_daten(x, {"supported_color_modes": ["color_temp"], "min_color_temp_kelvin": 2200, "supported_features": 32}, 5) == {"transition": 5, "brightness_pct": 40, "color_temp_kelvin": 2200}
    assert L.szene_daten({**x, "rgb": [1, 2, 3]}, {"supported_color_modes": ["brightness"]}) == {"brightness_pct": 40}
    assert L.buendeln([("light.a", True, {"b": 1}), ("light.b", False, {}), ("light.c", True, {"b": 1})]) == [(True, {"b": 1}, ["light.a", "light.c"]), (False, {}, ["light.b"])]


# ------------------------------------------------------------------ Build 18: Reihenfolge, Tür, Weißton, Vergessen
def _an(H, *e):
    """Die Lampen folgen dem letzten Befehl."""
    for x in e:
        _setze(H, x, "on")


def test_bewegung_gibt_an_das_abendlicht_ab_und_umgekehrt():
    sonne = {"id": "s", "t": "sun", "lamps": ["light.flur"], "off": "23:00"}
    _, H, A = _regelhaus([FLUR, sonne])
    A._sun_events = lambda d: (d.replace(hour=20, minute=0), None)
    A.core.hass = H
    _setze(H, "binary_sensor.flur", "on"); _an(H, "light.flur")
    NOW[0] = ts(2026, 11, 22, 20, 1); _takt(A, 0)                       # Sonnenuntergang, Licht brennt schon durch Bewegung
    _setze(H, "binary_sensor.flur", "off"); n = len(H.services.calls)
    _takt(A, 301)
    assert len(H.services.calls) == n and A._rs["s"]["mine"] == {"light.flur"} and not A._rs["m1"]["mine"]   # übergeben statt aus
    NOW[0] = ts(2026, 11, 22, 22, 59); _setze(H, "binary_sensor.flur", "on"); NOW[0] += 120; _takt(A, 0)
    assert len(H.services.calls) == n and A._rs["m1"]["mine"] == {"light.flur"}                              # 23 Uhr, aber es ist jemand da
    _setze(H, "binary_sensor.flur", "off"); _takt(A, 301)
    assert H.services.calls[-1][1] == "turn_off"


def test_hand_gewinnt_gegen_abends_und_gilt_ohne_melder_bis_morgen():
    _, H, A = _regelhaus([{"id": "s", "t": "sun", "lamps": ["light.garten"], "off": "23:00"}], light__garten=("off", {}))
    A._sun_events = lambda d: (d.replace(hour=19, minute=30), None)
    _an(H, "light.garten"); _setze(H, "light.garten", "off")             # 19:00 von Hand aus, kein Melder im Garten
    n = len(H.services.calls); NOW[0] = ts(2026, 11, 22, 19, 31); _takt(A, 0)
    assert len(H.services.calls) == n and A.halt["light.garten"]["w"] == "hand"
    NOW[0] = ts(2026, 11, 23, 5, 0); _takt(A, 0); assert A.halt
    NOW[0] = ts(2026, 11, 23, 6, 1); _takt(A, 0); assert not A.halt
    NOW[0] = ts(2026, 11, 23, 19, 31); _takt(A, 0); assert H.services.calls[-1][:2] == ("light", "turn_on")
    # Was vorher von Hand an war, geht um 23 Uhr nicht aus
    _, H, A = _regelhaus([{"id": "s", "t": "sun", "lamps": ["light.garten"], "off": "23:00"}], light__garten=("on", {}))
    A._sun_events = lambda d: (d.replace(hour=19, minute=30), None)
    NOW[0] = ts(2026, 11, 22, 19, 31); _takt(A, 0); NOW[0] = ts(2026, 11, 22, 23, 1); _takt(A, 0)
    assert not H.services.calls


def test_szene_sperrt_bewegung_bis_der_raum_leer_ist():
    _, H, A = _regelhaus([FLUR], light__steh=("off", {}))
    asyncio.run(A.core.cmds["set"]({"szenen": [{"id": "k", "n": "Kino", "s": [{"e": "light.flur", "an": False}, {"e": "light.steh", "an": True}]}]}, True))
    _setze(H, "binary_sensor.flur", "on"); _an(H, "light.flur")
    asyncio.run(A.core.cmds["act"]({"a": "szene", "id": "k"}, False))
    _setze(H, "light.flur", "off"); _an(H, "light.steh")                  # Rückmeldung der Lampen ist keine Hand
    assert A.halt["light.flur"]["w"] == "szene" and A.halt["light.steh"]["n"] == "Kino" and not A._rs["m1"]["mine"]
    n = len(H.services.calls); _takt(A); _takt(A); assert len(H.services.calls) == n
    _setze(H, "binary_sensor.flur", "off"); _takt(A, 301); _setze(H, "binary_sensor.flur", "on")
    assert len(H.services.calls) == n + 1 and H.services.calls[-1][1] == "turn_on"


def test_tuer_auf_licht_an():
    R = {"id": "t", "t": "door", "sensors": ["binary_sensor.keller"], "lamps": ["light.keller"], "off_min": 1}
    _, H, A = _regelhaus([R], light__keller=("off", {"friendly_name": "Keller"}), binary_sensor__keller=("off", {"device_class": "door"}))
    _setze(H, "binary_sensor.keller", "on"); assert H.services.calls[-1][1] == "turn_on" and "Tür auf" in A.rlog[0]["txt"]
    _an(H, "light.keller"); _takt(A, 3600); assert H.services.calls[-1][1] == "turn_on"   # solange offen
    _setze(H, "binary_sensor.keller", "off"); n = len(H.services.calls); _takt(A, 30); assert len(H.services.calls) == n
    _takt(A, 31); assert H.services.calls[-1][1] == "turn_off"


def test_alarm_schlaegt_die_pause():
    _, H, A = _regelhaus([{"id": "x", "t": "alarm"}])
    asyncio.run(A.core.cmds["act"]({"a": "rules_pause", "min": 60}, True))
    H.bus.cbs["fenster_heizung_sicherheit"](types.SimpleNamespace(data={"art": "alarm", "name": "Küche"})); H.run()
    assert H.services.calls[-1][2]["brightness_pct"] == 100


def test_weisston_verlauf_und_hand():
    d = lambda h, m=0: datetime(2026, 11, 22, h, m, tzinfo=TZ)  # noqa: E731
    w = lambda t: L.weisston(t, d(8), d(16), ("22:00", "06:30"), 4000, 2700)  # noqa: E731
    assert [w(d(7)), w(d(9)), w(d(12)), w(d(16)), w(d(18)), w(d(23))] == [2700, 3350, 4000, 3350, 2700, 2200]
    ct = {"supported_color_modes": ["color_temp"], "color_mode": "color_temp", "color_temp_kelvin": 4000, "min_color_temp_kelvin": 2000, "max_color_temp_kelvin": 6500}
    _, H, A = _regelhaus([{"id": "w", "t": "tone"}], light__buero=("on", ct), light__bunt=("on", {**ct, "color_mode": "hs"}), light__zu=("off", ct))
    A._sonne = lambda tag: (None, None)
    _takt(A)
    assert H.services.calls == [("light", "turn_on", {"entity_id": ["light.buero"], "color_temp_kelvin": 3350})]      # Farbe und ausgeschaltete Lampen bleiben
    _setze(H, "light.buero", "on", {**ct, "color_temp_kelvin": 3344}); _takt(A, 100); assert len(H.services.calls) == 1
    _setze(H, "light.buero", "on", {**ct, "color_temp_kelvin": 6000}); NOW[0] += 3600; _takt(A); assert len(H.services.calls) == 1   # selbst verstellt
    _setze(H, "light.buero", "off"); _setze(H, "light.buero", "on", {**ct, "color_temp_kelvin": 6000}); assert len(H.services.calls) == 2


def test_probe_und_weihnachtszeit():
    assert L.probe([(0, 60), (100, 160), (1000, 1010)], 1, None, 86400) == (2, 220 + 70)
    assert L.probe([(0, 60), (1000, 1100)], 1, [(1050, 5000)], 86400) == (1, 110)
    assert L.probe([(86000, 86400)], 5, None, 86400) == (1, 400)
    from datetime import date
    assert [L.weihnachtszeit(date(*x)) for x in ((2026, 11, 28), (2026, 11, 29), (2026, 12, 31), (2027, 1, 6), (2027, 1, 7), (2022, 11, 27), (2022, 11, 26))] == [False, True, True, True, False, True, False]


def test_vergessenes_licht_geht_von_selbst_aus_und_aus_lassen():
    _, H, A = _regelhaus([FLUR], light__bad=("on", {"friendly_name": "Bad"}))
    asyncio.run(A.core.cmds["set"]({"prefs": {"aus": ["_"]}}, True)); A.burn.on["light.bad"] = NOW[0] - 3 * 3600
    asyncio.run(A._lang_pruefen())
    assert H.services.calls[-1] == ("light", "turn_off", {"entity_id": ["light.bad"]}) and "niemand da" in A.rlog[0]["txt"] and not A.long
    _setze(H, "binary_sensor.flur", "on"); _an(H, "light.flur")
    asyncio.run(A.core.cmds["act"]({"a": "aus_lassen", "id": "m1"}, False)); _setze(H, "light.flur", "off")
    n = len(H.services.calls); _takt(A); assert len(H.services.calls) == n and A.halt["light.flur"]["w"] == "hand"

