"""Statistik Build 15: komplettes Fehlerprotokoll je Nutzer – Journal, Datei, einmal am Tag, Löschen, Abgleich mit dem Worker."""
from __future__ import annotations

import asyncio
import json
import logging
import pathlib
import shutil
import subprocess
import threading
import time
import types
from datetime import datetime, timedelta

import pytest

from test_fehler import L, _stub_ha

ID = "7f3c1e9a-4b2d-4c5e-9a1f-2d8b6e0c3a41"
NOW = datetime(2026, 12, 1, 8, 30)
WORKER = pathlib.Path(__file__).resolve().parents[1] / "statistik-worker"


def _st(proto=True, skip=()):
    st = L.empty()
    st["cfg"].update(on=True, id=ID, proto=proto, proto_asked=True, skip=list(skip))
    return st


def _entry(fp="0123456789ab", msg="KeyError: 'date'", **k):
    return {"fp": fp, "src": "backend", "mod": "Modul 17", "kind": "KeyError", "where": "addons/muell/logic.py:88 _read", "msg": msg,
            "chain": ["addons/muell/logic.py:88 _read", "addons/muell/manager.py:41 refresh"], **k}


def test_log_add_groups_same_error_in_one_hour_and_keeps_context():
    st = _st()
    L.log_add(st, _entry(), "2026-12-01T08:15", ["Sensor sensor.abc lieferte 21 Werte"])
    L.log_add(st, _entry(), "2026-12-01T08:40")                      # gleicher Fehler, gleiche Stunde → eine Zeile
    L.log_add(st, _entry(), "2026-12-01T09:05")                      # nächste Stunde → neue Zeile
    L.log_add(st, _entry(fp="aaaaaaaaaaaa"), "2026-12-01T09:06")
    log = st["log"]
    assert [(x["t"], x["fp"], x["n"]) for x in log] == [("2026-12-01T08:15", "0123456789ab", 2), ("2026-12-01T09:05", "0123456789ab", 1), ("2026-12-01T09:06", "aaaaaaaaaaaa", 1)]
    assert log[0]["ctx"] == ["Sensor sensor.* lieferte # Werte"] and log[0]["chain"][0].startswith("addons/muell")   # bereinigt (Entität, Zahl)
    for i in range(L.LOG_MAX + 50):
        L.log_add(st, _entry(fp=f"{i:012x}"), "2026-12-01T10:00")
    assert len(st["log"]) == L.LOG_MAX


def test_build_log_only_with_consent_last_24_hours_and_skip():
    st = _st()
    L.log_add(st, _entry(), "2026-11-30T07:00")                      # älter als 24 Stunden
    assert L.build_log(st, "2026.12.1b5", "2026.11.3", ["mu"], NOW) is None   # nichts Neues → keine Datei
    L.log_add(st, _entry(), "2026-11-30T09:00")
    L.log_add(st, _entry(fp="bbbbbbbbbbbb"), "2026-12-01T01:00")
    f = L.build_log(st, "2026.12.1b5", "2026.11.3", ["ev", "mu", "<x>"], NOW)
    assert f["schema"] == 1 and f["id"] == ID and f["day"] == "2026-12-01" and f["channel"] == "beta" and f["mods"] == ["ev", "mu"]
    assert [x["fp"] for x in f["entries"]] == ["0123456789ab", "bbbbbbbbbbbb"] and set(f) == {"schema", "id", "day", "version", "channel", "ha", "mods", "entries"}
    st["cfg"]["skip"] = ["bbbbbbbbbbbb"]                             # „Weglassen“ gilt auch im Protokoll
    assert [x["fp"] for x in L.build_log(st, "2026.12.1b5", "", [], NOW)["entries"]] == ["0123456789ab"]
    st["cfg"]["proto"] = False
    assert L.build_log(st, "2026.12.1b5", "", [], NOW) is None       # ohne Zustimmung nie
    assert L.build_log(st, "2026.12.1b5", "", [], NOW, real=False)["id"].startswith("7f3c")   # Vorschau mit Beispiel-Kennung
    L.log_prune(st, NOW); assert len(st["log"]) == 2


def test_clean_keeps_log_only_while_protocol_is_on():
    st = _st()
    L.log_add(st, _entry(), "2026-12-01T08:00", ["Hinweis"])
    again = L.clean(json.loads(json.dumps(st)))
    assert again["log"] == st["log"] and again["cfg"]["proto"] is True
    st["cfg"]["proto"] = False
    assert L.clean(json.loads(json.dumps(st)))["log"] == []
    st["cfg"].update(proto=True, on=False)                           # ohne Fehlerberichte gibt es kein Protokoll
    assert L.clean(json.loads(json.dumps(st)))["cfg"]["proto"] is False
    bad = {"cfg": st["cfg"] | {"on": True, "proto": True}, "items": {}, "log": [1, {"t": "x"}, {"t": "2026-12-01T08:00", "fp": "zz", "src": "backend"}, {"t": "2026-12-01T08:00", "fp": "0123456789ab", "src": "x"}]}
    assert L.clean(bad)["log"] == []
    assert 2 <= L.clean_cfg({"proto_h": 99})["proto_h"] <= 4 and L.clean_cfg({"proto_h": 0})["proto_h"] == 3


def test_log_due_once_per_day_at_random_hour_with_retry_pause():
    st = _st(); st["cfg"]["proto_h"] = 3
    L.log_add(st, _entry(), "2026-12-01T01:00")
    at = lambda h: NOW.replace(hour=h, minute=0)
    assert not L.log_due(st, at(2), 1e9) and L.log_due(st, at(3), 1e9) and L.log_due(st, at(23), 1e9)
    st["cfg"]["proto_try"] = 1e9 - 600; assert not L.log_due(st, at(5), 1e9)          # nach einem Fehlversuch eine Stunde Pause
    assert L.log_due(st, at(5), 1e9 + 3600)
    st["cfg"]["proto_day"] = "2026-12-01"; assert not L.log_due(st, at(5), 1e9 + 3600)   # heute schon gesendet
    st["cfg"]["proto_day"] = "2026-11-30"; assert L.log_due(st, at(5), 1e9 + 3600)       # gestern → heute wieder
    st["log"] = []; assert not L.log_due(st, at(5), 1e9 + 3600)                          # ohne Fehler keine Datei
    st["cfg"]["proto"] = False; L.log_add(st, _entry(), "2026-12-01T01:00"); assert not L.log_due(st, at(5), 1e9 + 3600)


def _manager():
    F = _stub_ha()
    clock = {"now": NOW}
    F.dt_util.now = lambda: clock["now"]
    F.async_call_later = lambda *a, **k: (lambda: None)
    hass = types.SimpleNamespace(data={"fenster_heizung": {}}, loop=types.SimpleNamespace(call_soon_threadsafe=lambda f: f()))
    m = F.FehlerSammler.__new__(F.FehlerSammler)
    m.hass, m._st, m._lock, m._version, m._rep, m._unsubs, m._busy = hass, L.empty(), threading.Lock(), "2026.12.1b5", [], [], False
    m._store = types.SimpleNamespace(async_delay_save=lambda *a, **k: None)
    m.hass.data["fenster_heizung"] = {}
    calls, status = [], {"v": 200}

    async def post(path, body):
        calls.append((path, body)); return status["v"]

    async def post_json(path, body):
        st = await post(path, body); return st, {"ok": True, "status": {}} if st == 200 else None
    m._post, m._post_json = post, post_json
    m._mods = lambda: ["mu"]
    return F, m, clock, calls, status


def test_handler_adds_warnings_before_an_error_as_context_and_writes_the_journal():
    F, m, clock, calls, status = _manager()

    async def run():
        await m.async_answer(True)
        await m.async_proto(True)
        h = F._Handler(m)
        lg = logging.getLogger("custom_components.fenster_heizung.muell_ent")
        w = logging.LogRecord(lg.name, logging.WARNING, "/x/custom_components/fenster_heizung/addons/muell/logic.py", 12, "Sensor %s liefert nichts (%d)", ("sensor.papier", 3), None)
        e = logging.LogRecord(lg.name, logging.ERROR, "/x/custom_components/fenster_heizung/addons/muell/logic.py", 88, "Abruf gescheitert", (), None)
        h.emit(w); h.emit(e)
        log = m._st["log"]
        assert len(log) == 1 and log[0]["kind"] == "Fehler" and log[0]["ctx"] == ["Sensor sensor.* liefert nichts (#)"], log   # nur die Warnung davor, nicht der Fehler selbst
        assert log[0]["t"] == "2026-12-01T08:30" and log[0]["mod"] == "Modul 17"
        # ohne Zustimmung zum Protokoll wird nichts mitgeschrieben
        await m.async_proto(False)
        h.emit(e); assert m._st["log"] == [] and m._st["cfg"]["proto"] is False
    asyncio.run(run())


def test_send_once_per_day_replace_delete_and_no_file_without_errors():
    F, m, clock, calls, status = _manager()

    async def run():
        await m.async_answer(True); ID = m._st["cfg"]["id"]   # beim Zustimmen entsteht eine eigene Kennung
        assert m.snapshot()["proto"] == {"asked": False, "on": False, "day": "", "err": "", "n": 0}
        assert (await m.async_send_log()) == {"sent": False, "why": "aus"}
        s = await m.async_proto(True); assert s["proto"]["on"] and s["proto"]["asked"] and 2 <= m._st["cfg"]["proto_h"] <= 4
        assert (await m.async_send_log()) == {"sent": False, "why": "nichts"} and not calls          # ohne Fehler keine Datei
        m.record_threadsafe("backend", "TypeError", "wallbox.py:1 x", "boom 5")
        assert m.snapshot()["proto"]["n"] == 1 and m.proto_view()["file"]["id"] == ID[:4] + "…" + ID[-4:]   # Ansicht ohne volle Kennung
        status["v"] = 403
        r = await m.async_send_log(); assert not r["sent"] and r["why"] == "noch kein Bericht" and calls[-1][0] == "/v1/errors/log"
        assert m._st["cfg"]["proto_day"] == "" and m._st["cfg"]["proto_try"] > 0                            # später erneut
        status["v"] = 503; assert (await m.async_send_log())["why"] == "noch nicht"
        status["v"] = 200
        r = await m.async_send_log(); assert r["sent"] and r["n"] == 1 and calls[-1][1]["entries"][0]["kind"] == "TypeError" and calls[-1][1]["id"] == ID
        assert m._st["cfg"]["proto_day"] == "2026-12-01" and m.snapshot()["proto"]["day"] == "2026-12-01"
        # 409 = „heute schon erhalten“: zählt als erledigt
        m._st["cfg"]["proto_day"] = ""; status["v"] = 409
        assert (await m.async_send_log())["sent"] and m._st["cfg"]["proto_day"] == "2026-12-01"
        # Datei auf dem Server löschen: Protokoll bleibt an, heute kommt keine neue
        status["v"] = 200
        d = await m.async_proto_delete()
        assert calls[-1] == ("/v1/errors/log/forget", {"schema": 1, "id": ID}) and d["deleted"] and d["proto"]["on"] and m._st["cfg"]["proto_day"] == "2026-12-01"
        # ausschalten: Datei auf dem Server weg, Journal leer
        d = await m.async_proto(False)
        assert calls[-1][0] == "/v1/errors/log/forget" and d["deleted"] and m._st["log"] == [] and not d["proto"]["on"]
        # Fehlerberichte ganz aus: Protokoll und Frage beginnen von vorn
        await m.async_proto(True); m.record_threadsafe("backend", "TypeError", "wallbox.py:1 x", "boom")
        f = await m.async_forget()
        assert not f["cfg"]["on"] and not f["proto"]["on"] and not f["proto"]["asked"] and m._st["log"] == []
        assert (await m.async_proto(True))["proto"]["on"] is False                                        # ohne Fehlerberichte gibt es kein Protokoll
    asyncio.run(run())


def test_tick_sends_the_file_after_the_random_hour_only():
    F, m, clock, calls, status = _manager()
    F.time = types.SimpleNamespace(time=lambda: 2e9, monotonic=time.monotonic)   # nur in fehler.py, nicht das echte Modul

    async def run():
        await m.async_answer(True); await m.async_proto(True)
        m._st["cfg"].update(proto_h=3, last_ok=2e9, last_try=2e9)   # Tagesbericht ist erledigt
        m.record_threadsafe("backend", "TypeError", "wallbox.py:1 x", "boom")
        clock["now"] = NOW.replace(hour=2, minute=50); await m._tick(); assert not calls
        clock["now"] = NOW.replace(hour=3, minute=5); await m._tick(); assert [c[0] for c in calls] == ["/v1/errors/log"]
        await m._tick(); assert len(calls) == 1                      # nie ein zweites Mal am selben Tag
        clock["now"] = NOW.replace(hour=3, minute=5) + timedelta(days=1)
        m.record_threadsafe("backend", "TypeError", "wallbox.py:1 x", "boom")
        await m._tick(); assert len(calls) == 2                      # am nächsten Tag wieder
    asyncio.run(run())


@pytest.mark.skipif(shutil.which("node") is None, reason="Node fehlt")
def test_python_file_passes_the_worker_validator_and_is_cleaned_twice():
    st = _st()
    L.log_add(st, _entry(), "2026-12-01T08:15", ["Warnung eins", "Warnung zwei"])
    L.log_add(st, {**_entry(fp="cccccccccccc", msg="Fehler <adresse> in sensor.*"), "src": "oberflaeche", "mod": "Weihnachts-Theme", "chain": []}, "2026-12-01T08:20")
    f = L.build_log(st, "2026.12.1b5", "2026.11.3", ["mu", "ev"], NOW)
    js = ("import { validLog } from './src/protokoll.js'; let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const p=validLog(JSON.parse(s));"
          "console.log(JSON.stringify(p&&{n:p.entries.length,mods:p.mods,ctx:p.entries[0].ctx}))})")
    out = subprocess.run(["node", "--input-type=module", "-e", js], input=json.dumps(f), capture_output=True, text=True, cwd=WORKER, check=True).stdout
    assert json.loads(out) == {"n": 2, "mods": ["ev", "mu"], "ctx": ["Warnung eins", "Warnung zwei"]}


@pytest.mark.skipif(shutil.which("node") is None, reason="Node fehlt")
def test_ui_question_switch_view_and_commands():
    part = pathlib.Path(__file__).resolve().parents[1] / "frontend-src" / "parts" / "12e6-fehlerprotokoll.js"
    r = subprocess.run(["node", str(pathlib.Path(__file__).with_name("fehlerprotokoll_tag_ui.js")), str(part)], capture_output=True, text=True)
    assert r.returncode == 0 and "ui ok" in r.stdout, r.stderr[-800:]
