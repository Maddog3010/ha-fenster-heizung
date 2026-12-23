"""Support als Ticket-System (für alle, Sponsor Max bevorzugt).

Weg eines Tickets: Panel → diese Integration → Statistik-Worker (Cloudflare, stats.stromwaerme.dev, Tabellen
tickets/ticket_msgs) → Dashboard des Entwicklers (dash.stromwaerme.dev, Reiter „Tickets“). Der Entwickler antwortet im
Dashboard, diese Integration holt die Antworten im Hintergrund ab. Telegram meldet dem Entwickler nur „Neues Ticket“.

Der Worker prüft bei jedem neuen Ticket, ob ein Sponsoring besteht (Sponsor-Schlüssel, GitHub-Anmeldung oder – nur für den
Entwickler – Signatur mit dem privaten Verwaltungs-Schlüssel), und kennzeichnet Sponsor bzw. Sponsor Max (bevorzugt).

Gespeichert wird hier: eine zufällige Installations-Nummer mit Geheimnis, die Tickets samt Verlauf (höchstens 40 Tickets mit
je 200 Nachrichten), ob der Datenschutz-Hinweis bestätigt wurde und welche Tickets ungelesene Antworten haben.
"""
from __future__ import annotations

import base64
import binascii
import json
import logging
import os
import platform
import re
import secrets
import time
from datetime import timedelta
from typing import Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_call_later, async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .fehler_logic import scrub
from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

# Adresse des Statistik-Workers (Eingang). Leer = Support ist noch nicht eingerichtet.
SUPPORT_URL = "https://stats.stromwaerme.dev"
MAX_MSGS = 200      # Nachrichten je Ticket
MAX_TICKETS = 40    # Tickets, die hier gespeichert bleiben (die ältesten gelösten fallen zuerst heraus)
MAX_SUBJECT = 80
CATS = ("frage", "fehler", "wunsch")
STATUS = ("offen", "arbeit", "wartet", "geloest")
MAX_TEXT = 2000
POLL_BG_MIN = 15  # Hintergrund-Abfrage nach Antworten, in Minuten
PRIVACY_VERSION = 2   # 2: Bericht aus dem Fehler-Check (next2 N17)
MAX_IMG_B64 = 1_500_000  # Bild vom Nutzer (verkleinert im Panel, JPEG)
MAX_IMGS = 40            # so viele Bilder bleiben hier gespeichert, ältere werden gelöscht
IMG_DIR = "fenster_heizung_support_img"
_TID_RE = re.compile(r"^[0-9a-f]{10}$")
_KEY_RE = re.compile(r"^[0-9a-f]{10}_[0-9]{1,3}$")


class SupportChat:
    """Name aus der Chat-Zeit, damit alle Verweise (hass.data["support"]) gleich bleiben."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store = Store(hass, 1, "fenster_heizung_support")
        self.inst = ""
        self.secret = ""
        self.tickets: list[dict[str, Any]] = []
        self.since = 0     # bis wann der Worker alles geliefert hat (Sekunden)
        self.privacy = 0
        self.last_poll = 0.0
        self.url_dev = ""  # nur Entwickler: anderer Worker zum Testen
        self.err = ""
        self.notify = True
        self.push = ""     # notify-Dienst der Home-Assistant-App, z. B. mobile_app_iphone_tobias
        self.away = ""     # Abwesenheits-Hinweis des Entwicklers (im Dashboard gesetzt)
        self._unsubs: list[CALLBACK_TYPE] = []

    # ------------------------------------------------------------ Start, Speichern
    async def async_start(self) -> None:
        d = await self._store.async_load()
        old_chat = False
        if isinstance(d, dict):
            self.inst = str(d.get("inst") or "")[:40]
            self.secret = str(d.get("secret") or "")[:80]
            self.tickets = [t for t in (d.get("tickets") or []) if isinstance(t, dict) and _TID_RE.match(str(t.get("id") or ""))][:MAX_TICKETS]
            self.since = int(d.get("since") or 0)
            self.privacy = int(d.get("privacy") or 0)
            # Die Test-Adresse aus der Chat-Zeit zeigt auf den alten Telegram-Vermittler und kennt keine Tickets: einmal verwerfen
            self.url_dev = str(d.get("url_dev") or "")[:200] if d.get("tk") else ""
            self.notify = bool(d.get("notify", True))
            self.push = str(d.get("push") or "")[:80]
            self.away = str(d.get("away") or "")[:200]
            old_chat = "msgs" in d and "tickets" not in d
        if old_chat:  # alter Chat-Verlauf: wird nicht übernommen (die Tickets ersetzen den Chat)
            await self.hass.async_add_executor_job(self._img_wipe)
        if not self.inst or not re.match(r"^[0-9a-f]{16}$", self.inst):
            self.inst = secrets.token_hex(8)
            self.secret = secrets.token_urlsafe(24)
        self._save()
        self._unsubs.append(async_call_later(self.hass, 90, self._bg))
        self._unsubs.append(async_track_time_interval(self.hass, self._bg, timedelta(minutes=POLL_BG_MIN)))

    def async_stop(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()

    def _save(self) -> None:
        self._store.async_delay_save(lambda: {
            "inst": self.inst, "secret": self.secret, "tickets": self.tickets[:MAX_TICKETS], "since": self.since, "privacy": self.privacy,
            "url_dev": self.url_dev, "notify": self.notify, "push": self.push, "away": self.away, "tk": 1,
        }, 2)

    @property
    def unread(self) -> int:
        return sum(1 for t in self.tickets if t.get("unread"))

    # ------------------------------------------------------------ Bilder (als Dateien neben dem Speicher)
    def _img_path(self, key: str) -> str:
        return self.hass.config.path(".storage", IMG_DIR, f"{key}.jpg")

    def _img_write(self, key: str, raw: bytes) -> None:
        os.makedirs(self.hass.config.path(".storage", IMG_DIR), exist_ok=True)
        with open(self._img_path(key), "wb") as f:
            f.write(raw)

    def _img_read(self, key: str) -> str:
        try:
            with open(self._img_path(key), "rb") as f:
                return base64.b64encode(f.read()).decode()
        except OSError:
            return ""

    def _img_delete(self, keys: list[str]) -> None:
        for key in keys:
            try:
                os.remove(self._img_path(key))
            except OSError:
                pass

    def _img_wipe(self) -> None:
        d = self.hass.config.path(".storage", IMG_DIR)
        try:
            for n in os.listdir(d):
                if n.endswith(".jpg"):
                    os.remove(os.path.join(d, n))
        except OSError:
            pass

    async def async_img(self, tid: str, n: int) -> str:
        """Bild einer Nachricht: zuerst aus der Datei, sonst beim Worker holen und ablegen."""
        key = f"{tid}_{int(n)}"
        t = self._ticket(tid)
        if not _KEY_RE.match(key) or t is None or not any(m.get("n") == int(n) and m.get("img") for m in t.get("msgs") or []):
            return ""
        got = await self.hass.async_add_executor_job(self._img_read, key)
        if got:
            return got
        res = await self._call("/v1/tickets/img", {"inst": self.inst, "secret": self.secret, "id": tid, "n": int(n)})
        img = str(res.get("img") or "") if res.get("ok") else ""
        if img:
            try:
                await self.hass.async_add_executor_job(self._img_write, key, base64.b64decode(img, validate=True))
            except (binascii.Error, ValueError, OSError):
                return ""
        return img

    def _img_keys(self, t: dict[str, Any]) -> list[str]:
        return [f"{t['id']}_{m['n']}" for m in t.get("msgs") or [] if m.get("img")]

    def _ticket(self, tid: str) -> dict[str, Any] | None:
        return next((t for t in self.tickets if t.get("id") == tid), None)

    # ------------------------------------------------------------ Mitteilung aufs Handy
    def push_targets(self) -> list[str]:
        try:
            return sorted(k for k in (self.hass.services.async_services().get("notify") or {}) if k.startswith("mobile_app_"))
        except Exception:  # noqa: BLE001
            return []

    async def async_push(self, title: str, message: str) -> bool:
        if not self.push or self.push not in self.push_targets():
            return False
        from .const import PANEL_URL
        url = f"/{PANEL_URL}?support=1"
        try:
            await self.hass.services.async_call("notify", self.push, {
                "title": title, "message": message[:180],
                "data": {"url": url, "clickAction": url, "tag": "fenster_heizung_support", "group": "fenster_heizung_support"},
            })
            return True
        except Exception as e:  # noqa: BLE001
            _LOGGER.debug("Support-Tickets Push: %s", e)
            return False

    @property
    def url(self) -> str:
        return (self.url_dev or SUPPORT_URL).rstrip("/")

    # ------------------------------------------------------------ Sponsor-Nachweis
    def _spn(self):
        return self.hass.data.get(DOMAIN, {}).get("sponsor")

    def _proof(self) -> dict[str, Any]:
        """Nachweis für den Worker. Ohne Sponsoring: {"kind": "free"} – der Support steht allen offen."""
        mgr = self._spn()
        if mgr is None:
            return {"kind": "free"}
        st = mgr.combined()
        if st.get("ok"):
            if st.get("source") == "github" and mgr.gh.data.get("token"):
                return {"kind": "github", "token": mgr.gh.data["token"], "tier": st.get("tier", "sponsor"), "name": st.get("name", "")}
            if st.get("source") == "key" and mgr.key:
                return {"kind": "key", "key": mgr.key, "tier": st.get("tier", "sponsor"), "name": st.get("name", "")}
        if mgr.priv and not mgr.dev_off:  # Entwickler zum Testen: Signatur mit dem privaten Schlüssel
            from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
            from .sponsor import PRIV_PREFIX, _b64d, _b64e
            day = dt_util.utcnow().date().isoformat()
            raw = f"chat:{self.inst}:{day}".encode()
            k = Ed25519PrivateKey.from_private_bytes(_b64d(mgr.priv[len(PRIV_PREFIX):]))
            return {"kind": "dev", "day": day, "sig": _b64e(k.sign(raw)), "tier": "max", "name": "Entwickler (Test)"}
        return {"kind": "free"}

    def access(self) -> dict[str, Any]:
        mgr = self._spn()
        snap = mgr.snapshot() if mgr is not None else {"active": False, "tier": ""}
        return {"active": bool(snap.get("active")), "tier": snap.get("tier", ""), "name": snap.get("name", ""),
                "dev": bool(mgr is not None and mgr.priv)}

    # ------------------------------------------------------------ Zustand für das Panel
    def snapshot(self) -> dict[str, Any]:
        tix = sorted(self.tickets, key=lambda t: -float(t.get("updated") or 0))
        flat = [{"from": m.get("from"), "ts": m.get("ts"), "text": m.get("text", "")} for t in tix for m in t.get("msgs") or []]
        return {
            "ready": bool(self.url), "inst": self.inst[:4], "tickets": tix, "msgs": flat, "privacy": self.privacy >= PRIVACY_VERSION,
            "privacy_version": PRIVACY_VERSION, "unread": self.unread, "solved": sum(1 for t in tix if t.get("status") == "geloest"),
            "err": self.err, "last_poll": self.last_poll, "access": self.access(), "notify": self.notify,
            "url_dev": self.url_dev if self.access()["dev"] else "", "push": self.push, "push_targets": self.push_targets(), "away": self.away,
        }

    def accept_privacy(self) -> None:
        self.privacy = PRIVACY_VERSION
        self._save()

    def mark_read(self, tid: str = "") -> None:
        changed = False
        for t in self.tickets:
            if t.get("unread") and (not tid or t.get("id") == tid):
                t["unread"] = False
                changed = True
        if changed:
            self._save()
            if not self.unread:
                self.hass.async_create_task(self.hass.services.async_call(
                    "persistent_notification", "dismiss", {"notification_id": "fenster_heizung_support"}))

    def set_opts(self, notify: bool | None = None, url_dev: str | None = None, push: str | None = None) -> None:
        if notify is not None:
            self.notify = bool(notify)
        if push is not None:
            p = str(push)[:80]
            self.push = p if (not p or p in self.push_targets()) else self.push
        if url_dev is not None and self.access()["dev"]:
            u = str(url_dev).strip()[:200]
            self.url_dev = u if (not u or u.startswith("https://")) else self.url_dev
        self._save()

    # ------------------------------------------------------------ Diagnose
    def diagnose(self) -> dict[str, Any]:
        from homeassistant.const import __version__ as ha_version
        man = {}
        try:
            with open(__file__.rsplit("/", 1)[0] + "/manifest.json", encoding="utf-8") as f:
                man = json.load(f)
        except Exception:  # noqa: BLE001
            pass
        mods: list[str] = []
        try:
            w = self.hass.data.get(DOMAIN, {}).get("wasser")
            if w is not None:
                mods = sorted(str(k) for k, v in ((w.snapshot().get("modules") or {}).get("on") or {}).items() if v)
        except Exception:  # noqa: BLE001
            pass
        errs: list[str] = []
        try:
            sl = self.hass.data.get("system_log")
            recs = list(getattr(sl, "records", {}).values()) if sl is not None else []
            for r in recs:
                d = r.to_dict() if hasattr(r, "to_dict") else {}
                if "fenster_heizung" in str(d.get("name", "")):
                    msg = d.get("message") or [""]
                    errs.append(f"{d.get('level', '')}: {scrub(msg[0] if isinstance(msg, list) else msg)[:240]} (×{d.get('count', 1)})")
        except Exception:  # noqa: BLE001
            pass
        return {
            "version": man.get("version", "?"), "ha": ha_version, "python": platform.python_version(),
            "module": mods, "fehler": errs[-10:], "sprache": self.hass.config.language, "zeitzone": str(self.hass.config.time_zone),
        }

    async def _call(self, path: str, body: dict[str, Any]) -> dict[str, Any]:
        if not self.url:
            return {"ok": False, "error": "not_ready"}
        try:
            session = async_get_clientsession(self.hass)
            async with session.post(self.url + path, json=body, timeout=20) as r:
                data = await r.json(content_type=None)
                if not isinstance(data, dict):
                    _LOGGER.warning("Support-Tickets: %s%s antwortet mit %s, aber nicht mit JSON", self.url, path, r.status)
                    return {"ok": False, "error": "bad_reply"}
                if r.status >= 400 and "error" not in data:
                    data["error"] = f"http_{r.status}"
                if r.status >= 400:
                    _LOGGER.warning("Support-Tickets: %s%s antwortet mit %s (%s)", self.url, path, r.status, data.get("error"))
                data.setdefault("ok", r.status < 400)
                return data
        except Exception as e:  # noqa: BLE001
            _LOGGER.warning("Support-Tickets: %s%s nicht erreichbar: %s", self.url, path, e)
            return {"ok": False, "error": "offline"}

    @staticmethod
    def _decode_image(image: str) -> tuple[str, bytes] | None:
        """Bild aus dem Panel prüfen: nur JPEG, nicht zu groß → (Base64, Bytes), sonst None."""
        image = image.split(",", 1)[1] if image.startswith("data:") else image
        if len(image) > MAX_IMG_B64:
            return None
        try:
            raw = base64.b64decode(image, validate=True)
        except (binascii.Error, ValueError):
            return None
        return (image, raw) if raw[:3] == b"\xff\xd8\xff" else None

    async def _prepare(self, text: str, image: str) -> dict[str, Any]:
        text = str(text or "").strip()[:MAX_TEXT]
        img = None
        if image:
            img = self._decode_image(image)
            if img is None:
                return {"ok": False, "error": "too_big" if len(image) > MAX_IMG_B64 else "bad_image"}
        if not text and img is None:
            return {"ok": False, "error": "empty"}
        if self.privacy < PRIVACY_VERSION:
            return {"ok": False, "error": "privacy"}
        return {"ok": True, "text": text, "img": img}

    async def async_new(self, subject: str, cat: str, text: str, diag: bool = False, image: str = "",
                        bericht: dict[str, Any] | None = None, fc: str = "") -> dict[str, Any]:
        """Neues Ticket: Betreff, Art (Frage, Fehler, Wunsch), Text, optional Bild, Diagnose und Bericht aus dem Fehler-Check (fc = welche Auswahl)."""
        subject = re.sub(r"\s+", " ", str(subject or "")).strip()[:MAX_SUBJECT]
        if len(subject) < 3:
            return {"ok": False, "error": "subject"}
        p = await self._prepare(text, image)
        if not p["ok"]:
            return p
        body = {"inst": self.inst, "secret": self.secret, "subject": subject, "cat": cat if cat in CATS else "frage", "text": p["text"], "proof": self._proof()}
        if diag:
            body["diag"] = self.diagnose()
        if bericht:
            body["diag"] = {**(body.get("diag") or {}), "fehlercheck": bericht}
        if p["img"]:
            body["image"] = p["img"][0]
        res = await self._call("/v1/tickets/new", body)
        self.err = "" if res.get("ok") else str(res.get("error") or "")[:40]
        if not res.get("ok"):
            return {"ok": False, "error": self.err}
        tid, ts = str(res.get("id") or ""), int(res.get("ts") or time.time())
        if not _TID_RE.match(tid):
            return {"ok": False, "error": "bad_reply"}
        if "away" in res:
            self.away = str(res.get("away") or "")[:200]
        if p["img"]:
            await self.hass.async_add_executor_job(self._img_write, f"{tid}_1", p["img"][1])
        self.tickets.append({"id": tid, "subject": subject, "cat": body["cat"], "status": "offen", "created": ts, "updated": ts, "unread": False,
                             "msgs": [{"n": 1, "from": "me", "text": p["text"], "ts": ts, "img": bool(p["img"]), "diag": bool(diag), **({"fc": bericht["id"]} if bericht else {})}],
                             **({"fc": fc[:60]} if fc else {})})
        await self._trim()
        self._save()
        return {"ok": True, "id": tid}

    async def async_reply(self, tid: str, text: str, image: str = "", bericht: dict[str, Any] | None = None) -> dict[str, Any]:
        t = self._ticket(tid)
        if t is None:
            return {"ok": False, "error": "unknown"}
        p = await self._prepare(text, image)
        if not p["ok"]:
            return p
        body = {"inst": self.inst, "secret": self.secret, "id": tid, "text": p["text"]}
        if bericht:
            body["diag"] = {"fehlercheck": bericht}
        if p["img"]:
            body["image"] = p["img"][0]
        res = await self._call("/v1/tickets/reply", body)
        self.err = "" if res.get("ok") else str(res.get("error") or "")[:40]
        if not res.get("ok"):
            return {"ok": False, "error": self.err}
        n, ts = int(res.get("n") or (len(t.get("msgs") or []) + 1)), int(res.get("ts") or time.time())
        if p["img"]:
            await self.hass.async_add_executor_job(self._img_write, f"{tid}_{n}", p["img"][1])
        t.setdefault("msgs", []).append({"n": n, "from": "me", "text": p["text"], "ts": ts, "img": bool(p["img"]), **({"fc": bericht["id"]} if bericht else {})})
        t["msgs"] = t["msgs"][-MAX_MSGS:]
        t["status"], t["updated"] = "offen", ts
        self._save()
        return {"ok": True, "id": tid}

    async def async_close(self, tid: str, reopen: bool = False) -> dict[str, Any]:
        t = self._ticket(tid)
        if t is None:
            return {"ok": False, "error": "unknown"}
        res = await self._call("/v1/tickets/close", {"inst": self.inst, "secret": self.secret, "id": tid, "open": bool(reopen)})
        self.err = "" if res.get("ok") else str(res.get("error") or "")[:40]
        if not res.get("ok"):
            return {"ok": False, "error": self.err}
        t["status"], t["updated"], t["unread"] = ("offen" if reopen else "geloest"), int(res.get("ts") or time.time()), False
        self._save()
        return {"ok": True}

    async def _trim(self) -> None:
        """Mehr als MAX_TICKETS: zuerst die ältesten gelösten, dann die ältesten überhaupt entfernen (nur hier, beim Worker bleiben sie)."""
        while len(self.tickets) > MAX_TICKETS:
            pool = [t for t in self.tickets if t.get("status") == "geloest"] or self.tickets
            old = min(pool, key=lambda t: float(t.get("updated") or 0))
            self.tickets.remove(old)
            await self.hass.async_add_executor_job(self._img_delete, self._img_keys(old))

    async def async_poll(self, opened: bool = False) -> dict[str, Any]:
        if not self.url:
            return {"ok": True, "new": 0}
        if not self.tickets:
            if opened:  # noch kein Ticket: nur den Abwesenheits-Hinweis holen
                try:
                    session = async_get_clientsession(self.hass)
                    async with session.get(self.url + "/v1/tickets/away", timeout=15) as r:
                        data = await r.json(content_type=None)
                    if isinstance(data, dict) and data.get("ok"):
                        self.away = str(data.get("away") or "")[:200]
                        self._save()
                except Exception:  # noqa: BLE001
                    pass
            return {"ok": True, "new": 0}
        res = await self._call("/v1/tickets/poll", {"inst": self.inst, "secret": self.secret, "since": max(0, self.since - 1)})
        self.last_poll = time.time()
        if not res.get("ok"):
            self.err = str(res.get("error") or "")[:40]
            return {"ok": False, "error": self.err}
        self.err = ""
        self.away = str(res.get("away") or "")[:200]
        new, last = 0, None
        for r in res.get("tickets") or []:
            if not isinstance(r, dict) or not _TID_RE.match(str(r.get("id") or "")):
                continue
            self.since = max(self.since, int(r.get("updated") or 0))
            t = self._ticket(r["id"])
            if t is None:
                t = {"id": r["id"], "msgs": [], "unread": False}
                self.tickets.append(t)
            t["subject"] = str(r.get("subject") or "")[:MAX_SUBJECT]
            t["cat"] = r.get("cat") if r.get("cat") in CATS else "frage"
            t["status"] = r.get("status") if r.get("status") in STATUS else "offen"
            t["created"], t["updated"] = int(r.get("created") or 0), int(r.get("updated") or 0)
            have = {m.get("n"): m for m in t["msgs"]}
            for m in r.get("msgs") or []:
                n = int(m.get("n") or 0)
                if n <= 0:
                    continue
                if n in have:
                    have[n]["img"] = bool(m.get("img")) or have[n].get("img", False)
                    continue
                msg = {"n": n, "from": "dev" if m.get("from") == "dev" else "me", "text": str(m.get("text") or "")[:4000], "ts": int(m.get("ts") or 0), "img": bool(m.get("img"))}
                t["msgs"].append(msg)
                if msg["from"] == "dev":
                    new += 1
                    last = (t, msg)
                    t["unread"] = not opened or t.get("unread", False)
            t["msgs"] = sorted(t["msgs"], key=lambda x: x["n"])[-MAX_MSGS:]
        if new:
            await self._trim()
            if not opened and last is not None:
                body = last[1]["text"] or "🖼 Bild"
                await self.async_push("Strom & Wärme · Support", f"{last[0].get('subject', '')}: {body}"[:180])
                if self.notify:
                    n = self.unread
                    await self.hass.services.async_call("persistent_notification", "create", {
                        "notification_id": "fenster_heizung_support", "title": "Strom & Wärme: Antwort vom Support",
                        "message": f"Du hast {n} {'Ticket' if n == 1 else 'Tickets'} mit neuer Antwort (Sponsor-Lounge → Support)."})
        self._save()
        return {"ok": True, "new": new}

    async def async_clear(self) -> dict[str, Any]:
        """Alle Tickets hier und beim Worker löschen."""
        res = await self._call("/v1/tickets/forget", {"inst": self.inst, "secret": self.secret}) if self.url else {"ok": True}
        await self.hass.async_add_executor_job(self._img_wipe)
        self.tickets, self.since = [], 0
        self._save()
        return {"ok": True, "remote": bool(res.get("ok"))}

    async def _bg(self, _now: Any = None) -> None:
        try:
            await self.async_poll()
        except Exception as e:  # noqa: BLE001
            _LOGGER.debug("Support-Tickets Abfrage: %s", e)
