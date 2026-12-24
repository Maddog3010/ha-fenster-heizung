"""Modul 1 · Automatisch abwesend: Die Wartezeit zählt ab dem Weggehen, nicht ab dem letzten Ortswechsel – ohne Home Assistant."""
from __future__ import annotations

import asyncio
import importlib.util
import pathlib
import sys
import types
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import MagicMock

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
T0 = datetime(2026, 12, 24, 14, 0, tzinfo=timezone.utc)
UHR = [T0]
G, Y = "device_tracker.mein_apfel", "device_tracker.galaxy26_ultra"
ZONE = {"lat": 50.0, "lon": 10.0, "r": 150}


def _lade():
    """presence.py mit Platzhaltern für Home Assistant laden, danach sys.modules wie vorher."""
    fremd = lambda n: n.split(".")[0] in ("homeassistant", "fhwarte")
    alt = {n: m for n, m in sys.modules.items() if fremd(n)}
    try:
        for n in ("homeassistant", "homeassistant.config_entries", "homeassistant.core", "homeassistant.helpers", "homeassistant.helpers.event",
                  "homeassistant.helpers.dispatcher", "homeassistant.util"):
            sys.modules[n] = MagicMock()
        sys.modules["homeassistant.util"].dt = SimpleNamespace(
            now=lambda: UHR[0], start_of_local_day=lambda d: datetime(d.year, d.month, d.day, tzinfo=timezone.utc))
        pkg = types.ModuleType("fhwarte")
        pkg.__path__ = [str(ROOT)]
        sys.modules["fhwarte"] = pkg
        sys.modules["fhwarte.backup"] = SimpleNamespace(SafeStore=Speicher)
        const = types.ModuleType("fhwarte.const")
        const.DOMAIN = "fenster_heizung"
        const.__getattr__ = lambda name: name if name.isupper() else (_ for _ in ()).throw(AttributeError(name))
        sys.modules["fhwarte.const"] = const
        spec = importlib.util.spec_from_file_location("fhwarte.presence", ROOT / "presence.py")
        mod = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = mod
        spec.loader.exec_module(mod)
        return mod
    finally:
        for n in [n for n in sys.modules if fremd(n)]:
            del sys.modules[n]
        sys.modules.update(alt)


class Speicher:
    inhalt: dict | None = None

    def __init__(self, *_a):
        pass

    async def async_load(self):
        return Speicher.inhalt

    async def async_save(self, d):
        Speicher.inhalt = d


P = _lade()


class Haus:
    """Zwei Personen mit je einer Ortung; die Uhr läuft in Minuten-Takten wie in Home Assistant."""

    def __init__(self, after=15, **extra):
        UHR[0] = T0
        self.st: dict = {}
        self.ort(G, "home")
        self.ort(Y, "home")
        Speicher.inhalt = {"mode": "home", "auto": True, "away_after": after, "zone": ZONE, "persons": ["person.gordon", "person.yvonne"],
                           "people": {"person.gordon": {"trackers": [G]}, "person.yvonne": {"trackers": [Y]}}, **extra}
        self.start()

    def start(self):
        hass = SimpleNamespace(states=SimpleNamespace(get=self.st.get, async_entity_ids=lambda _d: []), data={},
                               config_entries=SimpleNamespace(async_entries=lambda _d: []))
        self.m = P.PresenceManager(hass)

        async def ohne_raeume():
            return None

        self.m._sync = ohne_raeume
        asyncio.run(self.m.async_start())

    def ort(self, tid, state, **attrs):
        self.st[tid] = SimpleNamespace(state=state, attributes=attrs, last_changed=UHR[0])

    def warte(self, minuten):
        for _ in range(minuten):
            UHR[0] += timedelta(minutes=1)
            asyncio.run(self.m._tick(UHR[0]))

    @property
    def modus(self):
        return self.m.data["mode"]


def test_ortswechsel_startet_wartezeit_nicht_neu():
    h = Haus()
    h.ort(G, "not_home")
    h.ort(Y, "not_home")
    h.warte(8)
    h.ort(G, "Arbeit Gordon")
    h.ort(Y, "Sport")
    h.warte(7)
    assert h.modus == "home"
    h.warte(1)
    assert h.modus == "away" and h.m.data["origin"] == "auto"


def test_staendige_wechsel_und_ausfall_der_ortung():
    h = Haus()
    for i in range(16):  # jede Minute ein anderer Zustand, auch „unavailable“
        h.ort(G, ("not_home", "Arbeit Gordon", "unavailable", "Tanken")[i % 4])
        h.ort(Y, ("Sport", "not_home")[i % 2])
        h.warte(1)
    assert h.modus == "away"


def test_nie_vor_ablauf_und_die_letzte_person_zaehlt():
    h = Haus()
    h.ort(G, "Arbeit Gordon")
    h.warte(300)
    assert h.modus == "home"
    h.ort(Y, "not_home")
    h.warte(15)
    assert h.modus == "home"
    h.warte(1)
    assert h.modus == "away"


def test_rueckkehr_setzt_zurueck():
    h = Haus()
    h.ort(G, "not_home")
    h.ort(Y, "not_home")
    h.warte(10)
    h.ort(Y, "home")
    h.warte(2)
    h.ort(Y, "not_home")
    h.warte(15)
    assert h.modus == "home"
    h.warte(1)
    assert h.modus == "away"
    h.ort(G, "home")
    h.warte(1)
    assert h.modus == "home"


def test_neustart_beginnt_nicht_von_vorn():
    h = Haus(after=30)
    h.ort(G, "not_home")
    h.ort(Y, "not_home")
    h.warte(25)
    h.ort(G, "unavailable")  # Neustart: Ortung erst weg, dann mit neuem last_changed wieder da
    h.ort(Y, "unavailable")
    h.start()
    h.warte(2)
    h.ort(G, "Arbeit Gordon")
    h.ort(Y, "Sport")
    h.warte(4)
    assert h.modus == "away"


def test_eigene_home_zone_schaltet_nicht_sofort():
    """Zustand bleibt „not_home“, nur die eigene Home-Zone wird verlassen: früher war last_changed uralt und es schaltete sofort um."""
    h = Haus()
    for t in (G, Y):
        h.ort(t, "not_home", latitude=50.0, longitude=10.0, gps_accuracy=20)
    h.warte(120)
    assert h.modus == "home"
    for t in (G, Y):
        h.st[t].attributes = {"latitude": 50.1, "longitude": 10.0, "gps_accuracy": 20}
    h.warte(15)
    assert h.modus == "home"
    h.warte(1)
    assert h.modus == "away"


def test_von_hand_zu_hause_wartet_neu():
    h = Haus()
    h.ort(G, "not_home")
    h.ort(Y, "not_home")
    h.warte(20)
    assert h.modus == "away"
    asyncio.run(h.m.async_set({"mode": "home"}))
    h.warte(14)
    assert h.modus == "home"
    h.warte(1)
    assert h.modus == "away"


def test_automatik_aus_und_wieder_an():
    h = Haus()
    h.ort(G, "not_home")
    h.ort(Y, "not_home")
    h.warte(5)
    asyncio.run(h.m.async_set({"auto": False}))
    assert not h.m._weg
    h.warte(60)
    assert h.modus == "home"


def test_gespeicherte_zeiten_werden_geprueft():
    f = P.clean_weg
    ok = (T0 - timedelta(hours=1)).isoformat()
    assert list(f({"person.a": ok, "person.b": "x", "person.c": (T0 + timedelta(hours=1)).isoformat(), "sensor.d": ok, "person.e": None}, T0)) == ["person.a"]
    assert f(None, T0) == {} and "weg" not in Haus().m.snapshot()
