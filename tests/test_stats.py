"""Tests für die Rechenfunktionen der Versions-Statistik (stats_logic.py) – ohne Home Assistant."""
from __future__ import annotations

import importlib.util
import pathlib
import sys

P = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "stats_logic.py"
spec = importlib.util.spec_from_file_location("fh_stats_logic", P)
L = importlib.util.module_from_spec(spec)
sys.modules["fh_stats_logic"] = L
spec.loader.exec_module(L)

GOOD_ID = "7f3c1e9a-4b2d-4c5e-9a1f-2d8b6e0c3a41"


def test_channel():
    assert L.channel_of("2026.11.4") == "stable"
    assert L.channel_of("2026.11.3.1") == "stable"
    assert L.channel_of("2026.11.4b25") == "beta"
    assert L.channel_of("") == "stable"


def test_payload_has_exactly_the_known_fields():
    p = L.build_payload(GOOD_ID, "2026.11.4", ["en", "ww"])
    assert p == {"schema": 4, "id": GOOD_ID, "version": "2026.11.4", "channel": "stable", "modules": ["ww", "en"], "ha": "", "tier": "none"}
    assert L.build_payload(GOOD_ID, "2026.11.4")["modules"] == []


def test_modules_only_known_keys():
    on = {"ww": True, "en": False, "gs": 1, "ev": True, "xmein": True, "wx": "ja", "ef": True, "evil": True}
    assert L.active_modules(on) == ["ww", "ev", "ef"]           # nur echtes True, nur bekannte Schlüssel, feste Reihenfolge
    assert L.active_modules(None) == [] and L.active_modules([1]) == []
    p = L.build_payload(GOOD_ID, "2026.11.4", ["ww", "xmein", "<b>", 7])
    assert p["modules"] == ["ww"]
    assert L.build_payload(GOOD_ID, "2026.11.4b3")["channel"] == "beta"


def test_payload_rejects_bad_input():
    assert L.build_payload("", "2026.11.4") is None
    assert L.build_payload("abc", "2026.11.4") is None
    assert L.build_payload(GOOD_ID.upper(), "2026.11.4") is None
    assert L.build_payload(GOOD_ID, "") is None
    assert L.build_payload(GOOD_ID, "3.0.7.7-dev") is None
    assert L.build_payload(GOOD_ID, "2026.11.4b") is None


def test_due():
    assert L.next_due(0, 0) == 0
    assert L.is_due(1000, 0, 0)
    t = 1_000_000.0
    assert not L.is_due(t + 3600, t, 0)
    assert L.is_due(t + 24 * 3600, t, 0)
    # Fehlversuch zählt mit: erst nach 23 h wieder
    assert not L.is_due(t + 3600, 0, t)
    assert L.is_due(t + 23 * 3600, 0, t)
    # später gelungener Versuch schiebt weiter
    assert not L.is_due(t + 24 * 3600, t, t + 20 * 3600)


def test_stats_start_with_saved_answer():
    """Nach einer Antwort (Ja oder Nein) und einem Neustart darf das Laden nicht scheitern (bis b37: _ID_RE fehlte im Import)."""
    import asyncio
    import types
    root = P.parent
    alt = {}

    def stub(name, **kw):
        alt.setdefault(name, sys.modules.get(name))
        m = types.ModuleType(name)
        m.__dict__.update(kw)
        sys.modules[name] = m
        return m

    class _Store:
        data = {"asked": True, "on": True, "id": "7f3c1e9a-4b2d-4c5e-9a1f-2d8b6e0c3a41", "last_ok": 0, "last_try": 0}

        def __init__(self, *a, **k):
            pass

        async def async_load(self):
            return dict(self.data)

    for n in ("aiohttp", "homeassistant", "homeassistant.helpers", "homeassistant.helpers.aiohttp_client"):
        stub(n)
    sys.modules["aiohttp"].ClientTimeout = lambda **k: None
    sys.modules["aiohttp"].ClientError = OSError
    stub("homeassistant.core", CALLBACK_TYPE=object, HomeAssistant=object)
    stub("homeassistant.const", __version__="2026.11.3")
    sys.modules["homeassistant.helpers.aiohttp_client"].async_get_clientsession = lambda h: None
    stub("homeassistant.helpers.event", async_call_later=lambda *a, **k: (lambda: None), async_track_time_interval=lambda *a, **k: (lambda: None))
    stub("homeassistant.helpers.storage", Store=_Store)
    pkg = stub("fhstats")
    pkg.__path__ = [str(root)]
    stub("fhstats.const", DOMAIN="fenster_heizung")
    try:
        for name in ("stats_logic", "stats"):
            sp = importlib.util.spec_from_file_location(f"fhstats.{name}", root / f"{name}.py")
            mod = importlib.util.module_from_spec(sp)
            sys.modules[f"fhstats.{name}"] = mod
            sp.loader.exec_module(mod)
    finally:
        for n, old in alt.items():
            if old is None:
                sys.modules.pop(n, None)
            else:
                sys.modules[n] = old
    vs = mod.VersionStats(types.SimpleNamespace(data={}))
    asyncio.new_event_loop().run_until_complete(vs.async_start())
    assert vs.on and vs.asked and vs.id.startswith("7f3c")


def test_ha_minor_build6():
    """Build 6: Home-Assistant-Version nur als Jahr.Monat, ohne Patch-Stufe und ohne Beta/Dev-Zusatz."""
    assert L.ha_minor("2026.11.3") == "2026.11"
    assert L.ha_minor("2026.6.0b2") == "2026.6"
    assert L.ha_minor("2026.12.0.dev20261120") == "2026.12"
    assert L.ha_minor("2026.06.1") == "2026.6"
    for bad in ("", None, "abc", "26.11", 2026.11):
        assert L.ha_minor(bad) == ""
    p = L.build_payload(GOOD_ID, "2026.11.5b1", ["ev"], "2026.11.3")
    assert p == {"schema": 4, "id": GOOD_ID, "version": "2026.11.5b1", "channel": "beta", "modules": ["ev"], "ha": "2026.11", "tier": "none"}


def test_tier_build20():
    """Sponsor-Stufe: nur none/sponsor/max, nie ein Name oder Schlüssel; Tagesschlüssel und Entwickler zählen nicht."""
    assert L.SCHEMA == 4
    for t in ("none", "sponsor", "max"):
        assert L.build_payload(GOOD_ID, "2026.12.2b28", [], "2026.12", t)["tier"] == t
    for bad in ("Max", "gold", "", None, 1, ["max"], "Maddog3010", "FH1-abc.def"):
        assert L.build_payload(GOOD_ID, "2026.12.2b28", [], "2026.12", bad)["tier"] == "none"
    assert L.build_payload(GOOD_ID, "2026.12.2b28")["tier"] == "none"           # ohne Angabe
    assert set(L.build_payload(GOOD_ID, "2026.12.2b28", ["ww"], "2026.12", "max")) == {"schema", "id", "version", "channel", "modules", "ha", "tier"}
    # aus dem Sponsor-Status
    assert L.tier_of_status({"ok": True, "tier": "max", "name": "Anna"}) == "max"
    assert L.tier_of_status({"ok": True, "tier": "sponsor"}) == "sponsor"
    assert L.tier_of_status({"ok": True}) == "none"                              # ohne Stufe
    assert L.tier_of_status({"ok": False, "tier": "max"}) == "none"              # abgelaufen/ungültig
    for bad in (None, "max", [], 5, {}, {"ok": "yes", "tier": "max"}):
        assert L.tier_of_status(bad) == "none"


def test_stats_tier_excludes_dev_and_day_keys():
    """Der Entwickler-Zugang und Tagesschlüssel stehen nicht im kombinierten Status – sie können die Zahl nicht verfälschen."""
    import pathlib
    src = (pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "sponsor.py").read_text(encoding="utf-8")
    body = src.split("def stats_tier", 1)[1].split("def push", 1)[0]
    assert "tier_of_status(self.combined())" in body
    assert "self.priv" not in body and "tag_upgrade" not in body and "_tag_stufe" not in body
