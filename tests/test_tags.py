"""Tags & Karten (tags.py): neue Sticker, Testen des Entwurfs, erster Scan."""
from __future__ import annotations

import asyncio
import pathlib
import sys
import types

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components"


def _lade():
    import importlib.util

    alt = dict(sys.modules)
    def stub(name, **kw):
        m = types.ModuleType(name)
        m.__path__ = []
        m.__dict__.update(kw)
        sys.modules[name] = m
        return m
    try:
        stub("homeassistant"); stub("homeassistant.core", CALLBACK_TYPE=object, Event=object, HomeAssistant=object)
        dr = stub("homeassistant.helpers.device_registry", async_get=lambda h: None)
        stub("homeassistant.helpers", device_registry=dr)
        from datetime import datetime
        stub("homeassistant.util.dt", now=datetime.now)
        stub("homeassistant.util", dt=sys.modules["homeassistant.util.dt"])
        stub("fhx"); stub("fhx.const", DOMAIN="fenster_heizung"); stub("fhx.diag", diag_log=lambda *a, **k: None)
        stub("fhx.verlauf", merke=lambda *a, **k: None)
        stub("fhx.backup", SafeStore=lambda *a: types.SimpleNamespace(async_delay_save=lambda *a, **k: None))
        sp = importlib.util.spec_from_file_location("fhx.tags", ROOT / "fenster_heizung" / "tags.py")
        m = importlib.util.module_from_spec(sp)
        sys.modules["fhx.tags"] = m
        sp.loader.exec_module(m)
        return m
    finally:
        for k in list(sys.modules):
            if k not in alt:
                del sys.modules[k]
        sys.modules.update(alt)


T = _lade()


def _mgr():
    h = types.SimpleNamespace(data={}, states=types.SimpleNamespace(async_all=lambda d: []), config_entries=types.SimpleNamespace(async_entries=lambda d: []), services=types.SimpleNamespace(has_service=lambda *a: False))
    m = T.TagManager(h)
    m.lief = []

    async def _do(k, arg):
        m.lief.append((k, arg))
        return True, ""
    m._do = _do
    return m


def _scan(tid):
    return types.SimpleNamespace(data={"tag_id": tid}, context=None)


def test_neuer_sticker_wartet_auf_den_ersten_scan():
    m = _mgr()
    r = m.async_neu({"name": "Boiler", "act": {"k": "ww_boost"}})
    tid = r["neu"]
    assert len(tid) == 36 and m.cfg["tags"][tid]["wart"] is True and T._TID.match(tid)
    assert T.clean_cfg(m.cfg)["tags"][tid]["wart"] is True, "bleibt über einen Neustart"
    asyncio.run(m._on_scan(_scan(tid)))
    assert m.lief == [("ww_boost", None)] and "wart" not in m.cfg["tags"][tid]


def test_neuer_sticker_ohne_aktion_oder_ohne_platz():
    m = _mgr()
    assert m.async_neu({"name": "x"})["neu"] == "" and m.async_neu(None)["neu"] == ""
    for i in range(T.MAX_TAGS):
        m.cfg["tags"][f"t{i}"] = T.clean_tag({"act": {"k": "ww_boost"}})
    assert m.async_neu({"act": {"k": "ww_boost"}})["neu"] == ""


def test_testen_nimmt_den_entwurf():
    """Bis n29 lief beim Testen die gespeicherte Aktion, nicht die gerade eingestellte."""
    m = _mgr()
    m.cfg["tags"]["a"] = T.clean_tag({"name": "A", "act": {"k": "ww_boost"}})
    asyncio.run(m.async_test("a", {"name": "A", "act": {"k": "ww_circ"}}))
    asyncio.run(m.async_test("a"))
    assert m.lief == [("ww_circ", None), ("ww_boost", None)]
    assert asyncio.run(m.async_test("", {"act": {"k": "lf_here", "arg": ""}}))["test"]["ok"] is False
    assert m.cfg["tags"]["a"]["act"]["k"] == "ww_boost"
