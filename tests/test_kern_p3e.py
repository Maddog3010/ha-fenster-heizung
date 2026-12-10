"""Kern (P3e): Garten (10), Sicherheit (11), Wartung (15), Anwesenheit, Entfeuchter, Wächter, Autopilot, Add-ons, Coach, Briefing und Messwerk bieten ihre Daten an, nur lesend."""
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
    alt = {n: m for n, m in sys.modules.items() if n.split(".")[0] in _FREMD or n.startswith("fhp3e")}
    try:
        for n in list(sys.modules):
            if n.startswith("fhp3e"):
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
        pkg = types.ModuleType("fhp3e")
        pkg.__path__ = [str(ROOT)]
        sys.modules["fhp3e"] = pkg
        sys.modules["fhp3e.backup"] = types.SimpleNamespace(SafeStore=object)
        const = types.ModuleType("fhp3e.const")
        const.DOMAIN = "fenster_heizung"
        const.__getattr__ = lambda name: name if name.isupper() else (_ for _ in ()).throw(AttributeError(name))
        sys.modules["fhp3e.const"] = const
        spec = importlib.util.spec_from_file_location(f"fhp3e.{datei[:-3]}", ROOT / datei)
        mod = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = mod
        spec.loader.exec_module(mod)
        return mod
    finally:
        for n in list(sys.modules):
            if n.split(".")[0] in _FREMD or n.startswith("fhp3e"):
                del sys.modules[n]
        sys.modules.update(alt)


def _register():
    spec = importlib.util.spec_from_file_location("fhp3e_reg", ROOT / "kern" / "faehigkeiten_logic.py")
    mod = importlib.util.module_from_spec(spec)
    sys.modules["fhp3e_reg"] = mod
    spec.loader.exec_module(mod)
    return mod.Register()


def _hass(reg=None):
    d = {"kern": types.SimpleNamespace(register=reg, next_erlaubt=lambda: True)} if reg is not None else {}
    return types.SimpleNamespace(data={"fenster_heizung": d})


# ---------------------------------------------------------------- Garten (Modul 10)
def test_kern_bietet_garten():
    G = _lade("garten.py")
    pkg = types.ModuleType("fhp3e")  # die Kern-Anmeldung importiert DOMAIN erst beim Aufruf
    pkg.__path__ = [str(ROOT)]
    const = types.ModuleType("fhp3e.const")
    const.DOMAIN = "fenster_heizung"
    sys.modules.update({"fhp3e": pkg, "fhp3e.const": const})
    reg = _register()
    m = G.GartenManager.__new__(G.GartenManager)
    m.hass = _hass(reg)
    t = time.time()
    m.st = {"zones": [{"id": "z1", "name": "Rasen", "kind": "lawn"}, {"id": "z2", "name": "Beet", "kind": "bed"}], "pause_until": t + 3600, "liters": {}}
    m.runs = {"z1": {"until": t + 120, "start": t}}
    m.queue = [{"zid": "z2"}]
    m._now_local = lambda: NOW
    m._winter_now = lambda: False
    m._rain24 = lambda nl: 1.5
    m._kern_anmelden()
    assert reg.anbieter("garten.zonen") == ["garten"] and reg.anbieter("garten.status") == ["garten"]
    z = reg.frage("garten.zonen").wert
    assert z[0]["laeuft"] and 100 <= z[0]["rest_s"] <= 120 and not z[0]["eingereiht"]
    assert not z[1]["laeuft"] and z[1]["eingereiht"]
    s = reg.frage("garten.status").wert
    assert s["winter"] is False and s["regen24"] == 1.5 and s["liter"]["today"] == 0 and s["pause_bis"] > t
    m.st["pause_until"] = 0
    assert reg.frage("garten.status").wert["pause_bis"] is None
    m.st["zones"] = []
    assert not reg.frage("garten.zonen").ok and not reg.frage("garten.status").ok
    sys.modules.pop("fhp3e", None)
    sys.modules.pop("fhp3e.const", None)


# ---------------------------------------------------------------- Sicherheit (Modul 11)
def test_kern_bietet_sicherheitsstatus():
    S = _lade("sicherheit.py")
    reg = _register()
    m = S.SicherheitManager.__new__(S.SicherheitManager)
    m.hass = _hass(reg)
    m.active = lambda: True
    m._known = {"binary_sensor.a", "binary_sensor.b"}
    m.st = {"binary_sensor.a": {"a": True, "since": "2026-12-08T11:00"}, "binary_sensor.b": {"a": False, "since": ""}}
    m.last_alarm = {"t": "2026-12-08T11:00", "melder": "binary_sensor.a", "name": "Flur", "raum": "Flur"}
    m._name = lambda e: "Flur" if e.endswith("a") else "Küche"
    m._kern_anmelden()
    assert reg.anbieter("sicherheit.status") == ["sicherheit"]
    s = reg.frage("sicherheit.status").wert
    assert s["melder"] == 2 and s["alarm"] is True and s["alarme"] == [{"id": "binary_sensor.a", "name": "Flur", "seit": "2026-12-08T11:00"}]
    assert s["letzter_alarm"]["name"] == "Flur"
    m.last_alarm = {}
    assert reg.frage("sicherheit.status").wert["letzter_alarm"] is None
    m.active = lambda: False
    assert not reg.frage("sicherheit.status").ok


# ---------------------------------------------------------------- Wartung (Modul 15)
def test_kern_bietet_wartungstermine():
    W = _lade("wartung.py")
    reg = _register()
    m = W.WartungManager.__new__(W.WartungManager)
    m.hass = _hass(reg)
    m._today = lambda: NOW.date()
    base = {"every": 1, "unit": "y", "lead": 14}
    m.tasks = [
        {**base, "id": "a", "name": "Heizung", "first": "2026-12-20"},   # soon
        {**base, "id": "b", "name": "Filter", "first": "2027-06-01"},    # ok
        {**base, "id": "c", "name": "Rauchmelder", "first": "2026-12-01"},  # überfällig
        {**base, "id": "d", "name": "Aus", "first": "2026-12-09", "off": True},
        {**base, "id": "e", "name": "Neu"},
    ]
    m._kern_anmelden()
    assert reg.anbieter("wartung.termine") == ["wartung"] and reg.anbieter("wartung.zusammenfassung") == ["wartung"]
    alle = reg.frage("wartung.termine").wert
    assert [x["id"] for x in alle] == ["c", "a", "b"]
    assert alle[0]["ampel"] in ("due", "over") and alle[0]["tage"] < 0
    nur = reg.frage("wartung.termine", nur_faellig=True).wert
    assert [x["id"] for x in nur] == ["c", "a"]
    z = reg.frage("wartung.zusammenfassung").wert
    assert z["total"] == 5 and z["off"] == 1
    m.tasks = []
    assert not reg.frage("wartung.termine").ok and not reg.frage("wartung.zusammenfassung").ok


# ---------------------------------------------------------------- Anwesenheit
def test_kern_bietet_anwesenheit():
    P = _lade("presence.py")
    reg = _register()
    m = P.PresenceManager.__new__(P.PresenceManager)
    m.hass = _hass(reg)
    m.data = {"mode": "away", "origin": "auto", "since": "2026-12-08T09:00", "from": None, "to": None}
    m.effective = lambda now=None: "away"
    m._person_states = lambda: [(True, "x"), (False, "y"), (False, "z")]
    m._kern_anmelden()
    assert reg.anbieter("anwesenheit.status") == ["anwesenheit"]
    assert reg.frage("anwesenheit.status").wert == {"modus": "away", "herkunft": "auto", "seit": "2026-12-08T09:00", "von": None, "bis": None, "personen": 3, "zuhause": 1}


# ---------------------------------------------------------------- Entfeuchter
def test_kern_bietet_entfeuchter():
    E = _lade("entfeuchter.py")
    reg = _register()
    m = E.EntfeuchterManager.__new__(E.EntfeuchterManager)
    m.hass = _hass(reg)
    m.cfg = {"devs": [{"id": "d1", "name": "Keller"}, {"id": "d2", "name": "Bad"}]}
    m.live = {"d1": {"on": True, "running": True, "hum": 61, "power": 180, "today_min": 42.5, "loc_name": "Keller", "full": False}}
    m._kern_anmelden()
    assert reg.anbieter("entfeuchter.liste") == ["entfeuchter"]
    l = reg.frage("entfeuchter.liste").wert
    assert l[0] == {"id": "d1", "name": "Keller", "ort": "Keller", "an": True, "laeuft": True, "feuchte": 61, "watt": 180, "heute_min": 42.5, "tank_voll": False}
    assert l[1]["laeuft"] is False and l[1]["an"] is None and l[1]["ort"] == ""
    m.cfg = {"devs": []}
    assert not reg.frage("entfeuchter.liste").ok


# ---------------------------------------------------------------- Wächter, Autopilot, Add-ons
def test_kern_bietet_waechterfunde():
    W = _lade("waechter.py")
    reg = _register()
    m = W.WaechterManager.__new__(W.WaechterManager)
    m.hass = _hass(reg)
    m.findings = lambda: [{"k": "dev:d1", "kind": "dev", "t": "Heizer brauchte mehr", "eur": 0.8}, {"k": "inv", "kind": "inv", "t": "PV liefert nichts"}]
    m._kern_anmelden()
    assert reg.anbieter("waechter.funde") == ["waechter"]
    l = reg.frage("waechter.funde").wert
    assert l[0] == {"id": "dev:d1", "art": "dev", "text": "Heizer brauchte mehr", "eur": 0.8} and l[1]["eur"] == 0
    m.findings = lambda: []
    assert not reg.frage("waechter.funde").ok


def test_kern_bietet_autopilotvorschlaege():
    A = _lade("autopilot.py")
    reg = _register()
    m = A.AutopilotManager.__new__(A.AutopilotManager)
    m.hass = _hass(reg)
    m.allowed = lambda: True
    m.props = {"b": {"id": "b", "kind": "car", "t": "Auto nur mit Sonne laden", "state": "new", "at": 20}, "a": {"id": "a", "kind": "ww", "t": "Warmwasser mit PV", "act": "Haken", "state": "done", "at": 10}}
    m._kern_anmelden()
    assert reg.anbieter("autopilot.vorschlaege") == ["autopilot"]
    l = reg.frage("autopilot.vorschlaege").wert
    assert [x["id"] for x in l] == ["a", "b"] and l[0]["aktion"] == "Haken" and l[1]["zustand"] == "new"
    m.allowed = lambda: False
    assert not reg.frage("autopilot.vorschlaege").ok
    m.allowed = lambda: True
    m.props = {}
    assert not reg.frage("autopilot.vorschlaege").ok


def test_kern_bietet_addonliste():
    D = _lade("addon_manager.py")
    reg = _register()
    m = D.AddonManager.__new__(D.AddonManager)
    m.hass = _hass(reg)
    m.avail = {"muell": {"name": "Müllabfuhr", "version": "0.2.0", "build": 6}}
    m.inst = {"muell": {"v": "0.2.0"}, "saug": {"v": "0.1.2", "paused": True}, "weg": {"v": "0.1.0"}}
    m.live = {"muell": object()}
    m._kern_anmelden()
    assert reg.anbieter("addons.liste") == ["addons"]
    l = reg.frage("addons.liste").wert
    assert [x["id"] for x in l] == ["muell", "saug", "weg"]
    assert l[0] == {"id": "muell", "name": "Müllabfuhr", "version": "0.2.0", "build": 6, "status": "on"}
    assert l[1]["status"] == "paused" and l[1]["version"] == "0.1.2" and l[2]["status"] == "error"
    m.inst = {}
    assert not reg.frage("addons.liste").ok


# ---------------------------------------------------------------- Coach, Briefing, Messwerk
def test_kern_bietet_coachtipps():
    C = _lade("coach.py")
    reg = _register()
    m = C.CoachManager.__new__(C.CoachManager)
    m.hass = _hass(reg)
    m._allowed = lambda: True
    m.res = {"week": 49, "from": "2026-12-01", "to": "2026-12-08", "tips": [{"k": "dev", "t": "Gerät X nachts aus", "eur": 1.5}], "eur": 1.5, "learn": False}
    m._kern_anmelden()
    assert reg.anbieter("coach.tipps") == ["coach"]
    assert reg.frage("coach.tipps").wert == {"woche": 49, "von": "2026-12-01", "bis": "2026-12-08", "tipps": [{"art": "dev", "text": "Gerät X nachts aus", "eur": 1.5}], "eur": 1.5, "lernt": False}
    m._allowed = lambda: False
    assert not reg.frage("coach.tipps").ok
    m._allowed = lambda: True
    m.res = {}
    assert not reg.frage("coach.tipps").ok


def test_kern_bietet_briefing():
    B = _lade("briefing.py")
    reg = _register()
    m = B.BriefingManager.__new__(B.BriefingManager)
    m.hass = _hass(reg)
    m._allowed = lambda: True
    m.last = {"kind": "morning", "title": "Guten Morgen", "lines": ["Sonne 12 kWh"], "ts": "2026-12-08T07:00", "sent": True, "test": False}
    m._kern_anmelden()
    assert reg.anbieter("briefing.letzte") == ["briefing"]
    l = reg.frage("briefing.letzte").wert
    assert l == {"art": "morning", "titel": "Guten Morgen", "zeilen": ["Sonne 12 kWh"], "zeit": "2026-12-08T07:00", "gesendet": True, "test": False}
    l["zeilen"].append("x")  # nur eine Kopie
    assert m.last["lines"] == ["Sonne 12 kWh"]
    m.last = {}
    assert not reg.frage("briefing.letzte").ok


def test_kern_bietet_messwerkzustand():
    M = _lade("messwerk.py")
    reg = _register()
    m = M.Messwerk.__new__(M.Messwerk)
    m.hass = _hass(reg)
    tasks = [{"id": "t%d" % i, "n": "Sensor %d" % i, "st": "dead"} for i in range(40)] + [{"id": "ok1", "n": "Gut", "st": "ok"}, {"id": "o1", "n": "Offen", "st": "open"}]
    m.snapshot = lambda: {"stats": {"sensors": 50, "tasks": 41, "ok": 1, "bad": 40, "open": 1}, "tasks": tasks}
    m._kern_anmelden()
    assert reg.anbieter("messwerk.zustand") == ["messwerk"]
    z = reg.frage("messwerk.zustand").wert
    assert (z["sensoren"], z["aufgaben"], z["ok"], z["fehler"], z["offen"]) == (50, 41, 1, 40, 1)
    assert len(z["probleme"]) == 30 and z["probleme"][0] == {"id": "t0", "name": "Sensor 0", "status": "dead"}


# ---------------------------------------------------------------- Pilot: das Briefing fragt den Kern (P3f)
def _briefing(D):
    B = _lade("briefing.py")
    m = B.BriefingManager.__new__(B.BriefingManager)
    m.hass = types.SimpleNamespace(data={"fenster_heizung": D})
    return B, m


def _run(coro):
    import asyncio
    return asyncio.new_event_loop().run_until_complete(coro)


def test_briefing_auto_und_warnung_ueber_kern_wie_vorher():
    reg = _register()
    reg.anbieten("auto.status", "wallbox", lambda: {"ladestand": 64.4})
    reg.anbieten("waechter.funde", "waechter", lambda: [{"id": "a", "art": "dev", "text": "Heizer brauchte mehr", "eur": 1}, {"id": "b", "art": "pv", "text": "PV schwach", "eur": 0}])
    wb = types.SimpleNamespace(_soc=lambda: 64.4)
    wa = types.SimpleNamespace(findings=lambda: [{"k": "a", "t": "Heizer brauchte mehr"}, {"k": "b", "t": "PV schwach"}])
    _, neu = _briefing({"kern": types.SimpleNamespace(register=reg)})
    _, alt = _briefing({"wallbox": wb, "waechter": wa})
    D_neu = neu.hass.data["fenster_heizung"]
    assert _run(neu._car(D_neu)) == "🚗 Auto 64 %" == _run(alt._car(alt.hass.data["fenster_heizung"]))
    assert _run(neu._warn(D_neu)) == "⚠️ Heizer brauchte mehr (+1 weitere)" == _run(alt._warn(alt.hass.data["fenster_heizung"]))


def test_briefing_faellt_ohne_antwort_auf_den_alten_weg_zurueck():
    reg = _register()  # kein Anbieter
    wb = types.SimpleNamespace(_soc=lambda: 80.0)
    _, m = _briefing({"kern": types.SimpleNamespace(register=reg), "wallbox": wb})
    D = m.hass.data["fenster_heizung"]
    assert _run(m._car(D)) == "🚗 Auto 80 %"
    reg.anbieten("auto.status", "wallbox", lambda: None)  # Anbieter ohne Antwort
    assert _run(m._car(D)) == "🚗 Auto 80 %"
    reg.anbieten("auto.status", "kaputt", lambda: 1 / 0)  # Anbieter mit Fehler stört nicht
    assert _run(m._car(D)) == "🚗 Auto 80 %"


def test_briefing_sonne_ueber_kern_wie_vorher():
    B, _ = _briefing({})
    S = _lade("solar.py")
    pkg = types.ModuleType("fhp3e")  # _sun importiert solar erst beim Aufruf
    pkg.__path__ = [str(ROOT)]
    sys.modules.update({"fhp3e": pkg, "fhp3e.solar": S})
    wh = {datetime(2026, 12, 8, h, tzinfo=timezone.utc): 1000.0 * k for h, k in ((9, 0.5), (10, 1.0), (11, 1.5), (12, 2.0), (13, 1.5), (14, 0.5))}
    tz = NOW.tzinfo
    kwh = S.day_sums(wh, tz, NOW.date())
    rows = S.hourly(wh, tz, NOW.date())
    reg = _register()
    reg.anbieten("solar.prognose", "solar", lambda: {"heute": kwh})
    reg.anbieten("solar.stunden", "solar", lambda tag=0: [{"h": int(h), "kwh": k} for h, k in rows])
    sm = types.SimpleNamespace(_wh=lambda: _coro((wh, None)))
    _, neu = _briefing({"kern": types.SimpleNamespace(register=reg)})
    _, alt = _briefing({"solar": sm})
    a, b = _run(neu._sun(neu.hass.data["fenster_heizung"])), _run(alt._sun(alt.hass.data["fenster_heizung"]))
    sys.modules.pop("fhp3e", None)
    sys.modules.pop("fhp3e.solar", None)
    assert a == b and "kWh erwartet" in a and "am meisten" in a


async def _coro(v):
    return v


def test_briefing_haus_zeile_und_heizung_ueber_kern_wie_vorher():
    first = datetime(2026, 12, 1, tzinfo=timezone.utc).timestamp()
    tot = {"use": 12.34, "pv": 6.0, "net": 3.0, "exp": 1.25}
    eb = types.SimpleNamespace(covers=lambda ts: first <= ts + 60, totals=lambda a, b: dict(tot))
    pm = types.SimpleNamespace(effective=lambda: "vacation")
    reg = _register()
    reg.anbieten("energie.vollstaendig", "energiebuch", lambda tag=None: first <= datetime.fromisoformat(tag).replace(tzinfo=timezone.utc).timestamp() + 60)
    reg.anbieten("energie.summe", "energiebuch", lambda von=None, bis=None: dict(tot))
    reg.anbieten("anwesenheit.status", "anwesenheit", lambda: {"modus": "vacation"})
    _, neu = _briefing({"kern": types.SimpleNamespace(register=reg)})
    _, alt = _briefing({"ebuch": eb, "presence": pm})
    Dn, Da = neu.hass.data["fenster_heizung"], alt.hass.data["fenster_heizung"]
    for tag in ("2026-12-05", "2026-11-20"):  # vollständig gezählt / noch nicht
        assert neu._haus_line(Dn, tag, "Gestern") == alt._haus_line(Da, tag, "Gestern")
    assert neu._haus_line(Dn, "2026-12-05", "Gestern").startswith("🏠 Gestern: 12.3 kWh") or "kWh verbraucht" in neu._haus_line(Dn, "2026-12-05", "Gestern")
    assert neu._haus_line(Dn, "2026-11-20", "Gestern") is None


def test_briefing_haus_zeile_ohne_kern_ohne_energiebuch():
    _, m = _briefing({})
    assert m._haus_line(m.hass.data["fenster_heizung"], "2026-12-05", "Gestern") is None


def test_kern_bietet_energiebuch_vollstaendig():
    E = _lade("energiebuch.py")
    reg = _register()
    m = E.EnergiebuchManager.__new__(E.EnergiebuchManager)
    m.hass = _hass(reg)
    m.ok = True
    m.first = datetime(2026, 12, 1, 12, tzinfo=timezone.utc).timestamp()
    m._kern_anmelden()
    assert reg.anbieter("energie.vollstaendig") == ["energiebuch"]
    assert reg.frage("energie.vollstaendig", tag="2026-12-05").wert is True
    assert reg.frage("energie.vollstaendig", tag="2026-11-01").wert is False
    assert not reg.frage("energie.vollstaendig", tag="quatsch").ok
    m.ok = False
    assert not reg.frage("energie.vollstaendig", tag="2026-12-05").ok


def test_kern_bietet_tagestief():
    T = _lade("tarif.py")
    reg = _register()
    m = T.TarifManager.__new__(T.TarifManager)
    m.hass, m.src = _hass(reg), "tibber"
    t0 = NOW.timestamp()
    m.series = [{"s": int(t0 - 7200), "d": 3600, "ct": 5.0}, {"s": int(t0 - 1800), "d": 3600, "ct": 20.0}, {"s": int(t0 + 3600), "d": 3600, "ct": 9.5}, {"s": int(t0 + 7200), "d": 3600, "ct": 9.5}]
    m._kern_anmelden()
    assert reg.anbieter("tarif.tagestief") == ["tarif"]
    a = reg.frage("tarif.tagestief").wert
    assert a == {"s": int(t0 + 3600), "ct": 9.5, "quelle": "tibber"}  # die Scheibe vor mehr als einer Stunde zählt nicht, bei Gleichstand die frühere
    m.series = []
    assert not reg.frage("tarif.tagestief").ok


def test_briefing_preis_und_geraete_ueber_kern_wie_vorher():
    t0 = NOW.timestamp()
    start = datetime.fromtimestamp(t0 + 3600, tz=timezone.utc)
    tb = types.SimpleNamespace(connected=True, async_prices=lambda: _coro({"prices": [{"start": datetime.fromtimestamp(t0 - 1800, tz=timezone.utc), "ct": 20.0}, {"start": start, "ct": 9.5}]}))
    gm = types.SimpleNamespace(active=lambda: True, snapshot=lambda: {"devices": [{"name": "Waschmaschine", "best": {"ts": t0 + 1800}, "running": False}, {"name": "Trockner", "best": {"ts": t0 + 900}, "running": True}]})
    reg = _register()
    reg.anbieten("tarif.tagestief", "tarif", lambda: {"s": int(t0 + 3600), "ct": 9.5, "quelle": "tibber"})
    reg.anbieten("geraete.uebersicht", "geraete", lambda: [{"name": "Waschmaschine", "beste_start": t0 + 1800}, {"name": "Trockner", "beste_start": None}])
    _, neu = _briefing({"kern": types.SimpleNamespace(register=reg)})
    _, alt = _briefing({"tibber": tb, "geraete": gm})
    Dn, Da = neu.hass.data["fenster_heizung"], alt.hass.data["fenster_heizung"]
    p_neu, p_alt = _run(neu._price(Dn)), _run(alt._price(Da))
    assert p_neu == p_alt and "9.5 ct" in p_neu.replace(",", ".")
    d_neu, d_alt = _run(neu._dev(Dn)), _run(alt._dev(Da))
    assert d_neu == d_alt and "Waschmaschine" in d_neu


def test_briefing_preis_andere_quelle_bleibt_auf_dem_alten_weg():
    reg = _register()
    reg.anbieten("tarif.tagestief", "tarif", lambda: {"s": 1, "ct": 1.0, "quelle": "sensor"})
    _, m = _briefing({"kern": types.SimpleNamespace(register=reg)})
    assert _run(m._price(m.hass.data["fenster_heizung"])) is None  # kein Tibber verbunden: wie bisher keine Zeile


def _preisdienst_stub(antwort):
    pkg = types.ModuleType("fhp3e")
    pkg.__path__ = [str(ROOT)]
    sys.modules.update({"fhp3e": pkg, "fhp3e.preisdienst": types.SimpleNamespace(preis=lambda hass, sparte="strom", when=None, mit=False: antwort(sparte, mit))})


def _preisdienst_weg():
    sys.modules.pop("fhp3e", None)
    sys.modules.pop("fhp3e.preisdienst", None)


def test_kern_bietet_preis_jetzt():
    T = _lade("tarif.py")
    _preisdienst_stub(lambda s, mit: {"ct": 31.25, "unit": "kWh", "src": "haus", "name": "Haus-Werte", "dyn": False} if s == "strom" else None)
    try:
        reg = _register()
        m = T.TarifManager.__new__(T.TarifManager)
        m.hass = _hass(reg)
        m._kern_anmelden()
        assert reg.anbieter("preis.jetzt") == ["tarif"]
        assert reg.frage("preis.jetzt").wert["ct"] == 31.25
        assert reg.frage("preis.jetzt", sparte="strom", mit_grundpreis=True).ok
        assert not reg.frage("preis.jetzt", sparte="gas").ok  # keine Quelle: keine Antwort
        assert not reg.frage("preis.jetzt", sparte=5).ok
    finally:
        _preisdienst_weg()


def test_wallbox_preischip_ueber_kern_wie_vorher():
    B = _lade("wallbox.py")
    ant = {"ct": 31.25, "unit": "kWh", "src": "haus", "name": "Haus-Werte", "dyn": False}
    dyn = {"ct": 12.04, "unit": "kWh", "src": "tibber", "name": "Tibber", "dyn": True}
    _preisdienst_stub(lambda s, mit: ant)
    try:
        def baue(kern, p):
            m = B.WallboxManager.__new__(B.WallboxManager)
            m.hass = types.SimpleNamespace(data={"fenster_heizung": {**({"kern": kern} if kern else {}), "tibber": types.SimpleNamespace(_cache={"prices": []}, connected=False)}})
            m.cfg = {"priceOn": False, "priceMax": 0, "planSrc": "auto"}
            m._price_now = lambda now: None
            sys.modules["fhp3e.preisdienst"].preis = lambda hass, sparte="strom", when=None, mit=False: p
            return m
        reg = _register()
        for p in (ant, dyn):
            reg.anbieten("preis.jetzt", "tarif", lambda sparte="strom", p=p: p)
            neu = baue(types.SimpleNamespace(register=reg), p)._price_view()
            alt = baue(None, p)._price_view()
            assert neu == alt and neu is not None
            reg = _register()
        assert alt["src"] == "Tibber" and baue(None, ant)._price_view() == {"ct": 31.2, "lvl": "fix", "src": "Festpreis"}
        # ohne Antwort des Kerns gilt der direkte Weg
        leer = _register()
        assert baue(types.SimpleNamespace(register=leer), ant)._price_view() == {"ct": 31.2, "lvl": "fix", "src": "Festpreis"}
    finally:
        _preisdienst_weg()


# ---------------------------------------------------------------- P3f: der Autopilot fragt den Kern
def _autopilot(D, away=False):
    A = _lade("autopilot.py")
    m = A.AutopilotManager.__new__(A.AutopilotManager)
    m.hass = types.SimpleNamespace(data={"fenster_heizung": D})
    m.cfg = {"stage": "hint", "parts": {"dev": True, "car": True, "ww": True}, "notify": []}
    m.props, m.mine = {}, {"remind": [], "quick": False}
    m._away = lambda: away
    m._save = lambda: None
    m.allowed = lambda: True

    async def _push(items):
        return None
    m._push = _push
    return A, m


def _ap_quellen():
    """Gleiche Lage einmal als Module (direkter Weg) und einmal als Kern-Antworten: 20 kWh Sonne, Spülmaschine am besten um 13 Uhr,
    Auto steckt und lädt mit Netz, Heizstab da, aber PV-Überschuss in Modul 2 aus."""
    S = _lade("solar.py")
    wh = {datetime(2026, 12, 8, h, tzinfo=timezone.utc): 4000.0 for h in (10, 11, 12, 13, 14)}
    kwh = S.day_sums(wh, NOW.tzinfo, NOW.date())
    t13 = datetime(2026, 12, 8, 13, tzinfo=timezone.utc).timestamp()
    gm = types.SimpleNamespace(active=lambda: True, snapshot=lambda: {"devices": [
        {"id": "sp", "name": "Spülmaschine", "running": False, "best": {"ts": t13, "pct": 70}},
        {"id": "wm", "name": "Waschmaschine", "running": True, "best": None}]})
    wb = types.SimpleNamespace(cfg={"enabled": True, "mode": "now"}, info={"car": 2}, _quick=None)
    wm = types.SimpleNamespace(cfg={"ent": {"rod": "switch.heizstab"}, "pv": {"on": False}}, modules={"on": {"ww": True}})
    sm = types.SimpleNamespace(_wh=lambda: _coro((wh, None)))
    reg = _register()
    reg.anbieten("solar.prognose", "solar", lambda: {"heute": kwh})
    reg.anbieten("geraete.uebersicht", "geraete", lambda: [
        {"id": "sp", "name": "Spülmaschine", "laeuft": False, "beste_start": t13, "beste_anteil": 70},
        {"id": "wm", "name": "Waschmaschine", "laeuft": True, "beste_start": None, "beste_anteil": None}])
    reg.anbieten("auto.status", "wallbox", lambda: {"an": True, "steckt": True, "modus": "now", "schnellstart": False})
    reg.anbieten("warmwasser.status", "warmwasser", lambda: {"heizstab": True, "pv_ueberschuss": False})
    return S, {"solar": sm, "geraete": gm, "wallbox": wb, "wasser": wm}, reg


def _ap_plan(m, S):
    pkg = types.ModuleType("fhp3e")  # plan importiert solar erst beim Aufruf
    pkg.__path__ = [str(ROOT)]
    sys.modules.update({"fhp3e": pkg, "fhp3e.solar": S})
    try:
        out = _run(m.plan())
    finally:
        sys.modules.pop("fhp3e", None)
        sys.modules.pop("fhp3e.solar", None)
    return {k: (v["kind"], v["t"], v.get("act")) for k, v in out.items()}


def test_autopilot_ueber_kern_wie_vorher():
    S, direkt, reg = _ap_quellen()
    _, alt = _autopilot(direkt)
    _, neu = _autopilot({"kern": types.SimpleNamespace(register=reg)})
    a, n = _ap_plan(alt, S), _ap_plan(neu, S)
    assert a == n
    assert sorted(v[0] for v in n.values()) == ["car", "dev", "ww"]
    assert "Spülmaschine um 13:00 starten – dann deckt die Sonne ca. 70 %" in [v[1] for v in n.values()]
    assert not any("Waschmaschine" in v[1] for v in n.values())  # läuft schon: kein Vorschlag


def test_autopilot_faellt_ohne_antwort_auf_den_alten_weg_zurueck():
    S, direkt, _ = _ap_quellen()
    leer = _register()  # Kern ohne Anbieter
    _, m = _autopilot({**direkt, "kern": types.SimpleNamespace(register=leer)})
    _, alt = _autopilot(direkt)
    assert _ap_plan(m, S) == _ap_plan(alt, S)
    kaputt = _register()  # Anbieter mit Fehler stören nicht
    for f in ("solar.prognose", "geraete.uebersicht", "auto.status", "warmwasser.status"):
        kaputt.anbieten(f, "kaputt", lambda **_: 1 / 0)
    _, k = _autopilot({**direkt, "kern": types.SimpleNamespace(register=kaputt)})
    assert _ap_plan(k, S) == _ap_plan(alt, S)


def test_autopilot_kern_keine_vorschlaege_wenn_nichts_passt():
    S, _, _ = _ap_quellen()
    reg = _register()
    reg.anbieten("solar.prognose", "solar", lambda: {"heute": 20.0})
    reg.anbieten("geraete.uebersicht", "geraete", lambda: [])
    reg.anbieten("auto.status", "wallbox", lambda: {"an": True, "steckt": True, "modus": "now", "schnellstart": True})  # Schnellstart läuft schon
    reg.anbieten("warmwasser.status", "warmwasser", lambda: {"heizstab": True, "pv_ueberschuss": True})  # PV-Überschuss schon an
    _, m = _autopilot({"kern": types.SimpleNamespace(register=reg)})
    assert _ap_plan(m, S) == {}
