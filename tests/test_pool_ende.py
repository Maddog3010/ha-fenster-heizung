"""PayPal-Pool in der Haus-Akte: Vor dem Ende bekommt nur der Entwickler eine Meldung."""
from __future__ import annotations

import asyncio
import importlib.util
import pathlib
import re
import sys
import types
from datetime import datetime, timedelta, timezone

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
NOW = [datetime(2027, 6, 1, 9, 0, tzinfo=timezone.utc)]


def _load():
    alt = {}

    def stub(name, **kw):
        alt[name] = sys.modules.get(name)
        m = types.ModuleType(name)
        m.__dict__.update(kw)
        sys.modules[name] = m
        return m
    for n in ("homeassistant", "homeassistant.helpers"):
        stub(n)
    stub("homeassistant.core", CALLBACK_TYPE=object, HomeAssistant=object, callback=lambda f: f)
    stub("homeassistant.helpers.aiohttp_client", async_get_clientsession=None)
    stub("homeassistant.helpers.event", async_call_later=None, async_track_time_interval=None)
    stub("homeassistant.helpers.storage", Store=lambda *a, **k: types.SimpleNamespace(async_delay_save=lambda *a: None))
    stub("homeassistant.util", dt=types.SimpleNamespace(now=lambda: NOW[0]))
    stub("fhpool").__path__ = [str(ROOT)]
    ende = re.search(r'KAFFEE_POOL_ENDE = "([\d-]+)"', (ROOT / "const.py").read_text(encoding="utf-8"))[1]
    stub("fhpool.const", KAFFEE_POOL_ENDE=ende)
    stub("fhpool.sponsor_github", GithubLink=lambda *a, **k: None, clean_stufen=None)
    stub("fhpool.kern", lounge_logic=None)
    spec = importlib.util.spec_from_file_location("fhpool.sponsor", ROOT / "sponsor.py")
    mod = importlib.util.module_from_spec(spec)
    try:
        spec.loader.exec_module(mod)
    finally:
        for n, m in alt.items():
            if m is None:
                sys.modules.pop(n, None)
            else:
                sys.modules[n] = m
    return mod, ende


S, ENDE = _load()
MGR = next(v for v in vars(S).values() if isinstance(v, type) and hasattr(v, "_pool_check"))


def _mgr(priv="x", svc=""):
    m = MGR.__new__(MGR)
    rufe = []

    async def ruf(dom, name, data, blocking=False):
        rufe.append((f"{dom}.{name}", data))
    m.hass = types.SimpleNamespace(services=types.SimpleNamespace(async_call=ruf))
    m.priv, m.prefs, m.remind_done, m._save = priv, {"remind_svc": svc}, [], lambda: None
    return m, rufe


def _lauf(m, von, bis):
    """Jeden Tag eine Prüfung; Abstand zum Ende in Tagen."""
    e = datetime.fromisoformat(ENDE).replace(hour=9, tzinfo=timezone.utc)
    for d in range(von, bis - 1, -1):
        NOW[0] = e - timedelta(days=d)
        asyncio.run(m._pool_check())


def test_nur_der_entwickler():
    m, rufe = _mgr(priv="")
    _lauf(m, 40, -10)
    assert rufe == [] and m._pool() is None


def test_stufen_je_einmal():
    m, rufe = _mgr(svc="notify.mobile_app_x")
    _lauf(m, 60, -70)
    t = [d["title"] for a, d in rufe if a == "notify.mobile_app_x"]
    assert t == ["PayPal-Pool endet in 30 Tagen", "PayPal-Pool endet in 14 Tagen", "PayPal-Pool endet in 7 Tagen", "PayPal-Pool endet morgen", "PayPal-Pool ist abgelaufen"]
    assert len([1 for a, _ in rufe if a == "persistent_notification.create"]) == 5


def test_spaet_eingeschaltet_nur_eine_meldung():
    m, rufe = _mgr()
    m.remind_done = ["2027-01-01|14"]
    _lauf(m, 5, 2)
    assert [d["title"] for _a, d in rufe] == ["Strom & Wärme: PayPal-Pool endet in 5 Tagen"] and "2027-01-01|14" in m.remind_done
