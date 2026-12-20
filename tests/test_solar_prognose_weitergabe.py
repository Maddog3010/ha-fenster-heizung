"""Modul 16 → Modul 4, Briefing, Wächter, Autopilot: Die Stundenprognose kommt über SolarManager.prognose() an.

Hintergrund (Ticket 20.12.2026): Seit 2026.11.3b7 ist SolarManager._wh ein Dictionary, die anderen Module riefen
aber noch sm._wh() auf. Der TypeError wurde still abgefangen, Modul 4 zeigte keine beste Startzeit, und auch das
7-Tage-Mittel als Rückfall lief nicht. Ohne Home Assistant ausführbar.
"""
from __future__ import annotations

import asyncio
import importlib.util
import pathlib
import re
import sys
import types
from datetime import datetime, timedelta, timezone

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from test_solar import S  # noqa: E402  (lädt solar.py mit Platzhaltern)


def _stub(name: str, **attrs) -> None:
    m = sys.modules.get(name) or types.ModuleType(name)
    for k, v in attrs.items():
        setattr(m, k, v)
    sys.modules[name] = m


def _load_geraete():
    if "fhpkg.geraete" in sys.modules:
        return sys.modules["fhpkg.geraete"]
    # Andere Tests ersetzen diese Module teils schon vorher – fehlende Namen hier ergänzen
    core = sys.modules.get("homeassistant.core") or types.ModuleType("homeassistant.core")
    for k in ("CALLBACK_TYPE", "HomeAssistant"):
        if not hasattr(core, k):
            setattr(core, k, object)
    sys.modules["homeassistant.core"] = core
    ev = sys.modules.get("homeassistant.helpers.event") or types.ModuleType("homeassistant.helpers.event")
    for k in ("async_track_time_interval", "async_track_point_in_utc_time"):
        if not hasattr(ev, k):
            setattr(ev, k, lambda *a, **k: None)
    sys.modules["homeassistant.helpers.event"] = ev
    for k, v in {"backup": {"SafeStore": object}, "const": {"DOMAIN": "fenster_heizung"}}.items():
        m = sys.modules.get(f"fhpkg.{k}") or types.ModuleType(f"fhpkg.{k}")
        for a, w in v.items():
            if not hasattr(m, a):
                setattr(m, a, w)
        sys.modules[f"fhpkg.{k}"] = m
    for name in ("geraete_calc",):
        spec = importlib.util.spec_from_file_location(f"fhpkg.{name}", ROOT / f"{name}.py")
        mod = importlib.util.module_from_spec(spec)
        sys.modules[f"fhpkg.{name}"] = mod
        spec.loader.exec_module(mod)
    spec = importlib.util.spec_from_file_location("fhpkg.geraete", ROOT / "geraete.py")
    mod = importlib.util.module_from_spec(spec)
    sys.modules["fhpkg.geraete"] = mod
    try:
        spec.loader.exec_module(mod)
    except Exception:
        sys.modules.pop("fhpkg.geraete", None)
        raise
    return mod


def _solar_mit(wh, fehler=False):
    sm = S.SolarManager.__new__(S.SolarManager)
    sm._wh, sm._sites = dict(wh), ["Dach"]

    async def _fetch(force=False):
        if fehler:
            raise RuntimeError("Abruf kaputt")
    sm._fetch = _fetch
    return sm


def test_prognose_liefert_stundenwerte_und_anlagen():
    sm = _solar_mit({"2026-12-20T11:00:00+01:00": 800.0})
    wh, sites = asyncio.run(sm.prognose())
    assert wh == {"2026-12-20T11:00:00+01:00": 800.0} and sites == ["Dach"]
    wh["x"] = 1  # Kopie: andere Module verändern den Stand von Modul 16 nicht
    assert "x" not in sm._wh


def test_prognose_bei_fehlgeschlagenem_abruf_letzter_stand():
    sm = _solar_mit({"2026-12-20T12:00:00+01:00": 500.0}, fehler=True)
    wh, _ = asyncio.run(sm.prognose())
    assert wh == {"2026-12-20T12:00:00+01:00": 500.0}


def test_kein_modul_ruft_mehr_wh_als_methode_auf():
    treffer = [f"{p.name}:{i}" for p in ROOT.rglob("*.py") for i, z in enumerate(p.read_text(encoding="utf-8").splitlines(), 1)
               if re.search(r"\._wh\(\)", z)]
    assert treffer == [], treffer


def _geraete(sm, pvh=None):
    G = _load_geraete()
    gm = G.GeraeteManager.__new__(G.GeraeteManager)
    gm.hass = types.SimpleNamespace(data={"fenster_heizung": {"solar": sm} if sm else {}})
    gm.pvh = pvh or {}
    gm._fc, gm._fc_src, gm._px = {}, "", {}
    return gm


def test_modul4_bekommt_die_prognose_aus_modul16():
    t = datetime(2026, 12, 20, 11, 0, tzinfo=timezone(timedelta(hours=1)))
    gm = _geraete(_solar_mit({t.isoformat(): 900.0}))
    asyncio.run(gm._load_forecast())
    assert gm._fc_src == "Modul 16" and gm._fc == {int(t.timestamp()): 900.0}


def test_modul4_faellt_ohne_prognose_auf_7_tage_mittel_zurueck():
    for sm in (_solar_mit({}, fehler=True), None):
        gm = _geraete(sm, pvh={"2020-01-01": {"12": 400.0}})
        gm._avg_fc = lambda: {123: 400.0}
        asyncio.run(gm._load_forecast())
        assert gm._fc_src == "avg7" and gm._fc == {123: 400.0}


if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"):
            f()
    print("ok")
