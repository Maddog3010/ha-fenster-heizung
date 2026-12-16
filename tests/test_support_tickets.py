"""Support als Ticket-System: Integration (support.py) gegen einen nachgebauten Worker, ohne Home Assistant."""
from __future__ import annotations

import asyncio
import base64
import importlib.util
import pathlib
import sys
import types

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"


def _stub(name: str, **attrs):
    m = types.ModuleType(name)
    m.__dict__.update(attrs)
    sys.modules[name] = m
    return m


def _load():
    for n in ("homeassistant", "homeassistant.core", "homeassistant.helpers", "homeassistant.helpers.aiohttp_client",
              "homeassistant.helpers.event", "homeassistant.helpers.storage", "homeassistant.util", "homeassistant.util.dt"):
        sys.modules.pop(n, None)
    _stub("homeassistant")
    _stub("homeassistant.core", CALLBACK_TYPE=object, HomeAssistant=object)
    _stub("homeassistant.helpers")
    _stub("homeassistant.helpers.aiohttp_client", async_get_clientsession=lambda hass: None)
    _stub("homeassistant.helpers.event", async_call_later=lambda *a, **k: (lambda: None), async_track_time_interval=lambda *a, **k: (lambda: None))

    class Store:
        def __init__(self, *a): self.data = None
        async def async_load(self): return self.data
        def async_delay_save(self, fn, delay): self.data = fn()
    _stub("homeassistant.helpers.storage", Store=Store)
    _stub("homeassistant.util")
    _stub("homeassistant.util.dt", utcnow=lambda: __import__("datetime").datetime.now(__import__("datetime").timezone.utc))
    pkg = types.ModuleType("fhx")
    pkg.__path__ = [str(ROOT)]
    sys.modules["fhx"] = pkg
    for n in ("fhx.support", "fhx.const", "fhx.fehler_logic"):
        sys.modules.pop(n, None)
    c = importlib.util.spec_from_file_location("fhx.const", ROOT / "const.py")
    cm = importlib.util.module_from_spec(c); sys.modules["fhx.const"] = cm
    try:
        c.loader.exec_module(cm)
    except Exception:  # const braucht je nach Stand Home Assistant: nur DOMAIN wird gebraucht
        cm.DOMAIN = "fenster_heizung"; cm.PANEL_URL = "fenster-heizung"
    spec = importlib.util.spec_from_file_location("fhx.support", ROOT / "support.py")
    m = importlib.util.module_from_spec(spec); sys.modules["fhx.support"] = m
    spec.loader.exec_module(m)
    return m


class Hass:
    def __init__(self, tmp):
        self.data = {}
        self.calls = []
        self.config = types.SimpleNamespace(path=lambda *p: str(pathlib.Path(tmp, *p)), language="de", time_zone="Europe/Berlin")
        self.services = types.SimpleNamespace(async_services=lambda: {"notify": {"mobile_app_handy": 1}}, async_call=self._call)

    async def _call(self, domain, service, data=None, **kw):
        self.calls.append((domain, service, data))

    async def async_add_executor_job(self, fn, *a):
        return fn(*a)

    def async_create_task(self, coro):
        asyncio.get_event_loop().create_task(coro) if False else coro.close()


class Worker:
    """Winziger Ersatz für /v1/tickets/*"""
    def __init__(self):
        self.t = {}
        self.log = []

    async def call(self, path, body):
        self.log.append((path, body))
        if path == "/v1/tickets/new":
            if len(body["subject"]) < 3:
                return {"ok": False, "error": "subject"}
            tid = f"{len(self.t) + 1:010x}"
            self.t[tid] = {"id": tid, "subject": body["subject"], "cat": body["cat"], "status": "offen", "created": 1000, "updated": 1000, "msgs": [{"n": 1, "from": "me", "text": body["text"], "ts": 1000, "img": bool(body.get("image"))}]}
            return {"ok": True, "id": tid, "ts": 1000, "away": "Urlaub"}
        if path == "/v1/tickets/reply":
            t = self.t[body["id"]]; n = len(t["msgs"]) + 1
            t["msgs"].append({"n": n, "from": "me", "text": body["text"], "ts": 1100, "img": False}); t["status"], t["updated"] = "offen", 1100
            return {"ok": True, "n": n, "ts": 1100}
        if path == "/v1/tickets/close":
            t = self.t[body["id"]]; t["status"] = "offen" if body["open"] else "geloest"; t["updated"] = 1300
            return {"ok": True, "ts": 1300}
        if path == "/v1/tickets/poll":
            return {"ok": True, "tickets": [t for t in self.t.values() if t["updated"] > body["since"]], "away": ""}
        if path == "/v1/tickets/forget":
            self.t = {}
            return {"ok": True}
        return {"ok": False, "error": "unknown"}

    def dev_reply(self, tid, text, ts=1200, status="wartet"):
        t = self.t[tid]; t["msgs"].append({"n": len(t["msgs"]) + 1, "from": "dev", "text": text, "ts": ts, "img": False}); t["status"], t["updated"] = status, ts


def _chat(tmp):
    S = _load()
    h = Hass(tmp)
    sup = S.SupportChat(h)
    w = Worker()

    async def call(path, body):
        return await w.call(path, body)
    sup._call = call
    sup.privacy = S.PRIVACY_VERSION
    sup.diagnose = lambda: {"version": "x"}
    sup._proof = lambda: {"kind": "free"}
    return S, h, sup, w


def run(c):
    return asyncio.new_event_loop().run_until_complete(c)


def test_ticket_anlegen_antworten_schliessen(tmp_path):
    S, h, sup, w = _chat(tmp_path)
    r = run(sup.async_new("ab", "frage", "x"))
    assert not r["ok"] and r["error"] == "subject"
    r = run(sup.async_new("Wallbox lädt nicht", "fehler", "Seit gestern nicht mehr.", diag=True))
    assert r["ok"]; tid = r["id"]
    assert w.log[-1][1]["diag"] == {"version": "x"} and w.log[-1][1]["cat"] == "fehler"
    snap = sup.snapshot()
    assert snap["tickets"][0]["subject"] == "Wallbox lädt nicht" and snap["unread"] == 0 and sup.away == "Urlaub"
    assert run(sup.async_reply(tid, "Noch ein Hinweis"))["ok"]
    assert [m["n"] for m in sup._ticket(tid)["msgs"]] == [1, 2]
    assert run(sup.async_close(tid))["ok"] and sup._ticket(tid)["status"] == "geloest"
    assert run(sup.async_close(tid, reopen=True))["ok"] and sup._ticket(tid)["status"] == "offen"
    assert not run(sup.async_reply("ffffffffff", "x"))["ok"]


def test_antwort_vom_entwickler_wird_ungelesen(tmp_path):
    S, h, sup, w = _chat(tmp_path)
    tid = run(sup.async_new("Frage zur Heizung", "frage", "Wie geht das?"))["id"]
    w.dev_reply(tid, "So geht das.")
    sup.push = "mobile_app_handy"
    r = run(sup.async_poll())
    assert r["ok"] and r["new"] == 1 and sup.unread == 1
    assert any(c[1] == "mobile_app_handy" for c in h.calls), "Mitteilung aufs Handy"
    assert any(c[0] == "persistent_notification" and c[1] == "create" for c in h.calls)
    assert sup._ticket(tid)["status"] == "wartet"
    # nochmal abfragen: nichts doppelt
    assert run(sup.async_poll())["new"] == 0 and len(sup._ticket(tid)["msgs"]) == 2
    sup.mark_read(tid)
    assert sup.unread == 0
    # geöffnetes Panel: neue Antwort ist sofort gesehen
    w.dev_reply(tid, "Noch etwas.", ts=1400)
    assert run(sup.async_poll(opened=True))["new"] == 1 and sup.unread == 0


def test_bild_nur_jpeg_und_nicht_zu_gross(tmp_path):
    S, h, sup, w = _chat(tmp_path)
    jpg = base64.b64encode(b"\xff\xd8\xff" + b"0" * 50).decode()
    assert run(sup.async_new("Mit Bild", "fehler", "Siehe Bild", image="data:image/jpeg;base64," + jpg))["ok"]
    tid = sup.tickets[0]["id"]
    assert sup.tickets[0]["msgs"][0]["img"] is True
    assert run(sup.async_img(tid, 1)) == jpg, "aus der Datei"
    png = base64.b64encode(b"\x89PNG0000").decode()
    assert run(sup.async_new("Falsches Bild", "frage", "x", image=png))["error"] == "bad_image"
    assert run(sup.async_new("Zu groß", "frage", "x", image="A" * (S.MAX_IMG_B64 + 1)))["error"] == "too_big"
    sup.privacy = 0
    assert run(sup.async_new("Ohne Hinweis", "frage", "x"))["error"] == "privacy"


def test_alle_loeschen_und_alter_chat_verlauf(tmp_path):
    S, h, sup, w = _chat(tmp_path)
    run(sup.async_new("Erstes Ticket", "frage", "x"))
    assert run(sup.async_clear())["ok"] and sup.tickets == [] and w.t == {}
    # Verlauf aus der Chat-Zeit wird beim Start nicht übernommen
    sup2 = S.SupportChat(Hass(tmp_path))
    sup2._store.data = {"inst": "0123456789abcdef", "secret": "s" * 24, "msgs": [{"id": "a", "from": "me", "text": "alt"}], "privacy": 1}
    run(sup2.async_start())
    assert sup2.tickets == [] and sup2.inst == "0123456789abcdef" and sup2.privacy == 1
    assert "msgs" not in sup2._store.data and sup2._store.data["tickets"] == []


def test_alte_test_adresse_wird_verworfen(tmp_path):
    S = _load()
    sup = S.SupportChat(Hass(tmp_path))
    sup._store.data = {"inst": "0123456789abcdef", "secret": "s" * 24, "tickets": [], "url_dev": "https://alt.workers.dev", "privacy": 1}
    run(sup.async_start())
    assert sup.url_dev == "" and sup.url == S.SUPPORT_URL.rstrip("/")
    sup.url_dev = "https://neu.example.dev"
    sup._save()
    sup2 = S.SupportChat(Hass(tmp_path))
    sup2._store.data = sup._store.data
    run(sup2.async_start())
    assert sup2.url_dev == "https://neu.example.dev", "danach bleibt eine neu gesetzte Adresse erhalten"
