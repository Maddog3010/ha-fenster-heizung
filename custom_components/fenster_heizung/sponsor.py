"""Sponsor-Bereich: Schlüssel prüfen und Sponsoren verwalten.

Ein Schlüssel ist ein kurzer Text mit digitaler Unterschrift (Ed25519). Die Integration prüft die Unterschrift mit dem
öffentlichen Schlüssel unten, ganz ohne Server. Erzeugen kann einen Schlüssel nur, wer den privaten Schlüssel hat. Der
private Schlüssel gehört dem Entwickler und liegt nie im Repo. Wer ihn im Sponsor-Bereich einträgt, bekommt die Verwaltung.

Schlüsselformat: "FH1-" + base64url(Daten als JSON) + "." + base64url(Unterschrift).
Daten: n = Name, s = Stufe (sponsor oder max), b = gültig bis (JJJJ-MM-TT), i = Nummer, a = ausgestellt am,
sb = nur bei Max: bis wann danach noch „Sponsor“ gilt (das Sponsor-Jahr). Schlüssel ohne s gelten als „sponsor“.
"""
from __future__ import annotations

import base64
import json
import logging
import re
from datetime import date, timedelta
from typing import Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_call_later, async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import KAFFEE_POOL_ENDE as POOL_ENDE
from .sponsor_github import GithubLink, clean_stufen
from .kern import lounge_logic as _LG

_LOGGER = logging.getLogger(__name__)

SPONSOR_URL = "https://github.com/sponsors/Maddog3010"
PUBLIC_KEY = "Ec624NzE6Y_YndUW4UbMOy3wYiIaNDTa_6URg33a_6Y"
REVOKED_URL = "https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/sponsor_gesperrt.json"
PREFIX = "FH1-"
PRIV_PREFIX = "FHPRIV1-"
KEY_MAX = 600
ID_RE = re.compile(r"^\d{4}$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
GRADS = ("none", "meer", "abend", "polar", "glut")  # Lounge 2.0 (L3): Polarlicht ab Sponsor, Glut nur Sponsor Max
CLOCKS = ("standard", "duenn", "kraeftig", "digital")
SOON_DAYS = 30
SOON_DAYS_MAX = 14
TIERS = ("sponsor", "max")
BADGES = ("heart", "gold", "sun", "snow")
MAX_SPONSORS = 200


def _b64e(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def _b64d(s: str) -> bytes:
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def _pub():
    from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
    return Ed25519PublicKey.from_public_bytes(_b64d(PUBLIC_KEY))


def clean_name(v: Any) -> str:
    s = re.sub(r"[\x00-\x1f<>]", "", str(v or "")).strip()
    return s[:40]


def verify_key(key: Any, today: date | None = None, revoked: set[str] | None = None) -> dict[str, Any]:
    """Prüft einen Schlüssel. state: ok, expired, revoked oder invalid."""
    today = today or dt_util.now().date()
    bad = {"state": "invalid", "ok": False}
    if not isinstance(key, str):
        return bad
    key = key.strip()
    if not key.startswith(PREFIX) or len(key) > KEY_MAX or "." not in key:
        return bad
    try:
        body, sig = key[len(PREFIX):].split(".", 1)
        raw = _b64d(body)
        _pub().verify(_b64d(sig), raw)
        d = json.loads(raw.decode())
        bis = str(d["b"])
        if not DATE_RE.match(bis):
            return bad
        until = date.fromisoformat(bis)
        sid = str(d["i"])
        if not ID_RE.match(sid):
            return bad
        name = clean_name(d.get("n"))
        stufe = str(d.get("s") or "sponsor")[:16]
        sb = str(d.get("sb") or "")
        since = str(d.get("a") or "")
    except Exception:  # noqa: BLE001 - jede Abweichung heißt ungültig
        return bad
    tier = stufe if stufe in TIERS else "sponsor"
    out = {"ok": True, "state": "ok", "name": name, "stufe": stufe, "tier": tier, "bis": bis, "id": sid, "days": (until - today).days,
           "since": since if DATE_RE.match(since) else ""}
    if revoked and sid in revoked:
        out.update(ok=False, state="revoked")
    elif until < today:
        # Max abgelaufen: bis zum Ende des Sponsor-Jahres gilt automatisch wieder „Sponsor“
        if tier == "max" and DATE_RE.match(sb) and date.fromisoformat(sb) >= today:
            out.update(tier="sponsor", bis=sb, days=(date.fromisoformat(sb) - today).days, max_ended=bis)
        else:
            out.update(ok=False, state="expired")
    return out


def make_key(priv: str, name: str, bis: str, sid: str, stufe: str = "sponsor", issued: str = "", sb: str = "") -> str:
    from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
    k = Ed25519PrivateKey.from_private_bytes(_b64d(priv[len(PRIV_PREFIX):]))
    d = {"n": name, "s": stufe, "b": bis, "i": sid, "a": issued}
    if sb:
        d["sb"] = sb
    raw = json.dumps(d, separators=(",", ":"), ensure_ascii=False).encode()
    return PREFIX + _b64e(raw) + "." + _b64e(k.sign(raw))


POOL_STUFEN = (1, 7, 14, 30)  # so viele Tage vor dem Ende des PayPal-Pools bekommt der Entwickler Bescheid


def priv_matches(priv: Any) -> bool:
    """Passt der private Schlüssel zum öffentlichen im Code?"""
    from cryptography.hazmat.primitives import serialization as S
    from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
    try:
        if not isinstance(priv, str) or not priv.startswith(PRIV_PREFIX) or len(priv) > 100:
            return False
        k = Ed25519PrivateKey.from_private_bytes(_b64d(priv.strip()[len(PRIV_PREFIX):]))
        pub = k.public_key().public_bytes(S.Encoding.Raw, S.PublicFormat.Raw)
        return _b64e(pub) == PUBLIC_KEY
    except Exception:  # noqa: BLE001
        return False


def default_prefs() -> dict[str, Any]:
    return {"badge": True, "grad": "none", "clock": "standard", "early": False, "badge_style": "gold", "name_head": False, "brief": True, "poster": True, "coach": True, "report": True, "mx_wk": False, "mx_hk": False, "mx_tb": False, "remind": True, "remind_svc": "", "vitrine": [], "geheim": True}


def clean_prefs(raw: Any, old: dict[str, Any] | None = None) -> dict[str, Any]:
    out = dict(old or default_prefs())
    raw = raw if isinstance(raw, dict) else {}
    if isinstance(raw.get("badge"), bool):
        out["badge"] = raw["badge"]
    if isinstance(raw.get("early"), bool):
        out["early"] = raw["early"]
    if raw.get("grad") in GRADS:
        out["grad"] = raw["grad"]
    if raw.get("clock") in CLOCKS:
        out["clock"] = raw["clock"]
    if raw.get("badge_style") in BADGES:
        out["badge_style"] = raw["badge_style"]
    for k in ("name_head", "brief", "poster", "coach", "report", "mx_wk", "mx_hk", "mx_tb", "remind", "geheim"):
        if isinstance(raw.get(k), bool):
            out[k] = raw[k]
    if isinstance(raw.get("vitrine"), list):  # Lounge 2.0 (L4): bis zu sechs Lieblings-Erfolge
        out["vitrine"] = [x for x in dict.fromkeys(raw["vitrine"]) if isinstance(x, str) and re.fullmatch(r"[a-z0-9_]{1,40}", x)][:6]
    if isinstance(raw.get("remind_svc"), str):
        out["remind_svc"] = _LG.notify_dienst(raw["remind_svc"])
    for k, v in default_prefs().items():
        out.setdefault(k, v)
    return out


def _plus_months(d: date, n: int) -> date:
    m = d.month - 1 + n
    y, m = d.year + m // 12, m % 12 + 1
    for day in (d.day, 30, 29, 28):
        try:
            return d.replace(year=y, month=m, day=day)
        except ValueError:
            continue
    return d


def _plus_year(d: date) -> date:
    try:
        return d.replace(year=d.year + 1)
    except ValueError:  # 29. Februar
        return d.replace(year=d.year + 1, day=28)


class SponsorManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store = Store(hass, 1, "fenster_heizung_sponsor")
        self.key = ""
        self.priv = ""
        self.sponsors: list[dict[str, Any]] = []
        self.remote_revoked: list[str] = []
        self.remote_ts = 0.0
        self.prefs = default_prefs()
        self.notify_soon = False  # Verwaltung: Meldung, wenn ein Schlüssel bald abläuft
        self._soon_day = ""
        self.remind_done: list[str] = []  # schon gemeldete Erinnerungen („Ablaufdatum|Tage“)
        self.dev_off = False  # Entwickler-Zugang zum Testen aus: alles wirkt wie ohne Sponsoring, die Verwaltung bleibt erreichbar
        self._unsubs: list[CALLBACK_TYPE] = []
        self.gh = GithubLink(hass, self._save)  # Freischaltung über GitHub (Stufe 2)

    async def async_start(self) -> None:
        d = await self._store.async_load()
        if isinstance(d, dict):
            self.key = str(d.get("key") or "")[:KEY_MAX]
            p = str(d.get("priv") or "")
            self.priv = p if priv_matches(p) else ""
            self.prefs = clean_prefs(d.get("prefs"))
            self.dev_off = bool(d.get("dev_off", False))
            self.notify_soon = bool(d.get("notify_soon", False))
            self.remind_done = [x for x in (d.get("remind_done") or []) if isinstance(x, str)][-12:]
            self.remote_revoked = [x for x in (d.get("remote_revoked") or []) if isinstance(x, str) and ID_RE.match(x)]
            self.remote_ts = float(d.get("remote_ts") or 0)
            self.gh.load(d.get("gh"))
            self.gh.stufen = clean_stufen(d.get("gh_stufen"))
            for s in (d.get("sponsors") or [])[:MAX_SPONSORS]:
                if isinstance(s, dict) and ID_RE.match(str(s.get("id", ""))) and verify_key(s.get("key"), date(2000, 1, 1))["ok"]:
                    self.sponsors.append({
                        "id": s["id"], "name": clean_name(s.get("name")), "bis": str(s.get("bis")), "since": str(s.get("since") or ""),
                        "note": str(s.get("note") or "")[:120], "key": s["key"],
                        "revoked": bool(s.get("revoked")), "revoked_at": str(s.get("revoked_at") or ""),
                        "stufe": s.get("stufe") if s.get("stufe") in TIERS else "sponsor", "sb": str(s.get("sb") or ""),
                        "up": str(s.get("up") or "")[:10],
                    })
        self._unsubs.append(async_call_later(self.hass, 30, self._refresh_cb))
        self._unsubs.append(async_track_time_interval(self.hass, self._refresh_cb, timedelta(hours=24)))

    def async_stop(self) -> None:
        self.gh.cancel()
        for u in self._unsubs:
            u()
        self._unsubs = []

    def _save(self) -> None:
        self._store.async_delay_save(lambda: {
            "key": self.key, "priv": self.priv, "prefs": self.prefs, "sponsors": self.sponsors,
            "remote_revoked": self.remote_revoked, "remote_ts": self.remote_ts, "dev_off": self.dev_off, "notify_soon": self.notify_soon, "remind_done": self.remind_done,
            "gh": self.gh.dump(), "gh_stufen": self.gh.stufen,
        }, 2)

    # ------------------------------------------------------------ Sperrliste
    async def _soon_check(self) -> None:
        """Einmal am Tag: Meldung in Home Assistant, wenn Sponsor-Schlüssel bald ablaufen (nur mit Verwaltung)."""
        today = dt_util.now().date().isoformat()
        if not (self.priv and self.notify_soon) or self._soon_day == today:
            return
        self._soon_day = today
        soon = [i for i in self.admin_list()["items"] if i["state"] == "soon"]
        if soon:
            txt = "\n".join(f"- {i['name']} ({'★ Max' if i['stufe'] == 'max' and not i['max_over'] else '♥ Sponsor'}): bis {i['sb'] if i['max_over'] else i['bis']}" for i in soon)
            await self.hass.services.async_call("persistent_notification", "create", {
                "notification_id": "fenster_heizung_sponsor_soon", "title": "Strom & Wärme: Sponsor-Schlüssel laufen bald ab",
                "message": txt + "\n\nVerlängern: Sponsor-Lounge → Sponsoren verwalten."}, blocking=False)

    def _pool(self) -> dict[str, Any] | None:
        """Nur mit Entwickler-Schlüssel: Ablauf des PayPal-Pools, der in der App Haus-Akte verlinkt ist (ab 30 Tage vorher, bis 60 Tage danach)."""
        if not self.priv:
            return None
        days = (date.fromisoformat(POOL_ENDE) - dt_util.now().date()).days
        return {"ende": POOL_ENDE, "days": days} if -60 <= days <= 30 else None

    async def _pool_check(self) -> None:
        """Einmal je Stufe (30, 14, 7 und 1 Tag vorher, einmal danach) eine Meldung an den Entwickler. Andere Installationen haben keinen Schlüssel."""
        p = self._pool()
        if p is None:
            return
        d = p["days"]
        stufe = -1 if d < 0 else min(s for s in POOL_STUFEN if s >= d)
        marke = f"pool:{POOL_ENDE}:{stufe}"
        if marke in self.remind_done:
            return
        tag = date.fromisoformat(POOL_ENDE).strftime("%d.%m.%Y")
        titel = "PayPal-Pool ist abgelaufen" if d < 0 else "PayPal-Pool endet heute" if d == 0 else "PayPal-Pool endet morgen" if d == 1 else f"PayPal-Pool endet in {d} Tagen"
        text = (f"Der „Strom & Wärme Pool“ nahm bis zum {tag} Geld an. Die Haus-Akte zeigt „Einen Kaffee spendieren“ nicht mehr an, bis ein neuer Pool in der App steht."
                if d < 0 else f"Der „Strom & Wärme Pool“ läuft am {tag} ab. Leg einen neuen an und trag ihn in die Haus-Akte ein, sonst verschwindet der Kaffee-Knopf in der App.")
        await self.hass.services.async_call("persistent_notification", "create", {"notification_id": "fenster_heizung_pool", "title": f"Strom & Wärme: {titel}", "message": text}, blocking=False)
        svc = self.prefs.get("remind_svc") or ""
        if svc:
            try:
                await self.hass.services.async_call(*svc.split(".", 1), {"title": titel, "message": text}, blocking=False)
            except Exception:  # noqa: BLE001 - die Meldung in Home Assistant steht schon
                _LOGGER.debug("Pool-Meldung über %s fehlgeschlagen", svc, exc_info=True)
        self.remind_done = [*[x for x in self.remind_done if not x.startswith("pool:")], *[f"pool:{POOL_ENDE}:{s}" for s in (*POOL_STUFEN, -1) if s >= stufe]][-12:]
        self._save()

    async def _remind_check(self) -> None:
        """Einmal am Tag: Erinnerung 14 und 3 Tage vor dem Ablauf des eigenen Sponsorings (läuft auch ohne geöffnetes Dashboard)."""
        snap = self.snapshot()
        if not (snap.get("active") and self.prefs.get("remind") and snap.get("state") != "dev" and not snap.get("monthly")):
            return
        faellig = _LG.erinnerung_faellig(snap.get("days"), str(snap.get("bis") or ""), self.remind_done)
        if faellig is None:
            return
        titel, text = _LG.erinnerung_text(faellig, snap.get("tier", "sponsor"), int(snap["days"]), str(snap["bis"]))
        svc = self.prefs.get("remind_svc") or ""
        try:
            if svc:
                dom, name = svc.split(".", 1)
                await self.hass.services.async_call(dom, name, {"title": titel, "message": text}, blocking=False)
            else:
                await self.hass.services.async_call("persistent_notification", "create", {"notification_id": "fenster_heizung_sponsor_ablauf", "title": titel, "message": text}, blocking=False)
        except Exception:  # noqa: BLE001 - Dienst weg oder falsch: Hinweis in Home Assistant statt gar keiner
            _LOGGER.debug("Erinnerung über %s fehlgeschlagen", svc, exc_info=True)
            await self.hass.services.async_call("persistent_notification", "create", {"notification_id": "fenster_heizung_sponsor_ablauf", "title": titel, "message": text}, blocking=False)
        bis = str(snap["bis"])
        self.remind_done = (self.remind_done + [_LG.erinnerung_marke(bis, s) for s in _LG.SCHWELLEN if s >= faellig])[-12:]
        self._save()

    async def _refresh_cb(self, _now: Any = None) -> None:
        try:
            await self._soon_check()
        except Exception:  # noqa: BLE001 - die Meldung ist nur ein Zusatz
            _LOGGER.debug("Ablauf-Meldung fehlgeschlagen", exc_info=True)
        try:
            await self._pool_check()
        except Exception:  # noqa: BLE001 - die Meldung ist nur ein Zusatz
            _LOGGER.debug("Pool-Meldung fehlgeschlagen", exc_info=True)
        try:
            await self._remind_check()
        except Exception:  # noqa: BLE001 - Erinnerung ist ein Zusatz
            _LOGGER.debug("Laufzeit-Erinnerung fehlgeschlagen", exc_info=True)
        await self.async_refresh_revoked()
        try:
            await self.gh.async_refresh()
        except Exception:  # noqa: BLE001 - ohne GitHub gilt der letzte Stand (Kulanz)
            _LOGGER.debug("GitHub-Prüfung fehlgeschlagen", exc_info=True)

    async def async_refresh_revoked(self) -> bool:
        try:
            session = async_get_clientsession(self.hass)
            async with session.get(REVOKED_URL, timeout=15) as r:
                if r.status != 200:
                    return False
                d = json.loads(await r.text())
            ids = [x for x in (d.get("gesperrt") or []) if isinstance(x, str) and ID_RE.match(x)][:1000]
        except Exception as err:  # noqa: BLE001 - ohne GitHub bleibt alles wie es war
            _LOGGER.debug("Sperrliste nicht geladen: %s", err)
            return False
        self.remote_revoked = ids
        st = clean_stufen(d.get("github_stufen"))
        if st:
            self.gh.stufen = st
        self.remote_ts = dt_util.utcnow().timestamp()
        self._save()
        return True

    def revoked_ids(self) -> set[str]:
        return set(self.remote_revoked) | {s["id"] for s in self.sponsors if s["revoked"]}

    # ------------------------------------------------------------ Abfragen
    def status(self) -> dict[str, Any]:
        if not self.key:
            return {"state": "none", "ok": False}
        return verify_key(self.key, None, set(self.remote_revoked))

    def combined(self) -> dict[str, Any]:
        """Schlüssel und GitHub zusammen: es gilt die höhere Stufe, bei gleicher Stufe das spätere Ende."""
        k, g = self.status(), self.gh.status()
        k["source"], g["source"] = "key", "github"
        if not g.get("ok"):
            return g if k.get("state") == "none" and g.get("state") not in ("none", "notfound") else k
        if not k.get("ok"):
            return g
        rank = {"max": 2, "sponsor": 1}
        if rank.get(g.get("tier"), 0) != rank.get(k.get("tier"), 0):
            return g if rank.get(g.get("tier"), 0) > rank.get(k.get("tier"), 0) else k
        if g.get("monthly") and g.get("state") == "ok":
            return g
        return g if str(g.get("bis") or "") >= str(k.get("bis") or "") else k

    def base_tier(self) -> str:
        """Stufe ohne Tagesschlüssel aus dem Adventskalender: '' · sponsor · max (Entwickler-Zugang = max)."""
        st = self.combined()
        if st.get("ok"):
            return st.get("tier", "sponsor")
        return "max" if self.priv and not self.dev_off else ""

    def nachweis(self) -> dict[str, str]:
        """Sponsor-Nachweis für die Rangliste (nur mit Zustimmung gesendet): Schlüssel und/oder GitHub-Token (nur Lesen).
        Der Server prüft beides selbst und speichert weder Schlüssel noch Token. Entwickler-Zugang und Tagesschlüssel zählen nicht."""
        out: dict[str, str] = {}
        if self.key.startswith("FH1-") and len(self.key) <= KEY_MAX:
            out["key"] = self.key
        tok = str(self.gh.data.get("token") or "")
        if tok and 20 <= len(tok) <= 255:
            out["gh"] = tok
        return out

    def stats_tier(self) -> str:
        """Echte Stufe für die anonyme Versions-Statistik: 'none' · 'sponsor' · 'max'.
        Ohne Tagesschlüssel aus dem Adventskalender und ohne den Entwickler-Zugang (beide würden die Zahl verfälschen)."""
        from .stats_logic import tier_of_status

        try:
            return tier_of_status(self.combined())
        except Exception:  # noqa: BLE001
            return "none"

    def push(self) -> None:
        """Dashboard informieren, dass sich die Stufe geändert hat (Tagesschlüssel)."""
        try:
            self.hass.bus.async_fire("fenster_heizung_sponsor", {"art": "stufe"})
        except Exception:  # noqa: BLE001
            pass

    def _tag_stufe(self) -> str | None:
        adv = self.hass.data.get("fenster_heizung", {}).get("advent") if self.hass is not None else None
        try:
            return adv.tag_stufe() if adv is not None else None
        except Exception:  # noqa: BLE001 - der Kalender darf das Sponsoring nie stören
            return None

    def snapshot(self, admin: bool = False) -> dict[str, Any]:
        st = self.combined()
        active = bool(st.get("ok"))
        if not active and self.priv and not self.dev_off:
            st = {"state": "dev", "ok": True, "name": "Entwickler", "bis": "", "days": None, "tier": "max"}
            active = True
        from .tagesschluessel import tag_upgrade

        st, active = tag_upgrade(st, active, self._tag_stufe(), dt_util.now().date().isoformat())
        tier = st.get("tier", "sponsor") if active else ""
        out: dict[str, Any] = {
            "url": SPONSOR_URL, "state": st["state"], "active": active, "name": st.get("name", ""), "tier": tier,
            "since": st.get("since", ""), "max_ended": st.get("max_ended", ""), "notify_soon": self.notify_soon,
            "bis": st.get("bis", ""), "days": st.get("days"),
            "prefs": ({**self.prefs, "grad": self.prefs["grad"] if self.prefs.get("grad") != "glut" or tier == "max" else "none"} if active else default_prefs()),
            "saved_prefs": self.prefs, "cfg": dict(self.prefs), "manage": bool(self.priv), "dev_off": bool(self.priv and self.dev_off),
            "source": st.get("source", ""), "monthly": bool(st.get("monthly")), "ended": st.get("ended", ""),
            "has_key": bool(self.key), "gh": self.gh.public(),
        }
        if admin and self.priv:
            out["pool"] = self._pool()
            out["soon"] = len([s for s in self.admin_list()["items"] if s["state"] == "soon"])
        return out

    def _item_state(self, s: dict[str, Any], today: date) -> tuple[str, int]:
        days = (date.fromisoformat(s["bis"]) - today).days
        if s["revoked"] or s["id"] in self.remote_revoked:
            return "revoked", days
        if days < 0 and s.get("stufe") == "max" and DATE_RE.match(s.get("sb") or "") and date.fromisoformat(s["sb"]) >= today:
            # Max vorbei, das Sponsor-Jahr läuft noch
            days = (date.fromisoformat(s["sb"]) - today).days
            return ("soon" if days <= SOON_DAYS else "ok"), days
        if days < 0:
            return "expired", days
        if days <= (SOON_DAYS_MAX if s.get("stufe") == "max" else SOON_DAYS):
            return "soon", days
        return "ok", days

    def admin_list(self) -> dict[str, Any]:
        today = dt_util.now().date()
        items = []
        for s in sorted(self.sponsors, key=lambda x: x["name"].lower()):
            state, days = self._item_state(s, today)
            max_over = s.get("stufe") == "max" and s["bis"] < today.isoformat()
            items.append({**s, "state": state, "days": days, "max_over": max_over})
        count = {k: len([i for i in items if i["state"] == k]) for k in ("ok", "soon", "expired", "revoked")}
        count["max"] = len([i for i in items if i.get("stufe") == "max" and not i["max_over"] and i["state"] in ("ok", "soon")])
        revoked = sorted(self.revoked_ids())
        return {
            "setup": False, "items": items, "count": count,
            "revoked_json": json.dumps({"gesperrt": revoked}, ensure_ascii=False),
        }

    # ------------------------------------------------------------ Änderungen (Nutzer)
    def redeem(self, key: Any) -> dict[str, Any]:
        st = verify_key(key, None, self.revoked_ids())
        if st["state"] in ("invalid", "revoked"):
            return st
        self.key = str(key).strip()
        self._save()
        return st

    def clear(self) -> None:
        self.key = ""
        self._save()

    def set_prefs(self, raw: Any) -> dict[str, Any]:
        self.prefs = clean_prefs(raw, self.prefs)
        self._save()
        return self.prefs

    async def async_set(self, patch: dict[str, Any]) -> dict[str, Any]:
        """Gemeinsamer Speicherweg des Kerns (settings_patch, Modul „lg“): nur bekannte Felder, danach Sponsor-Max-Extras abgleichen."""
        self.set_prefs({k: v for k, v in patch.items() if k in default_prefs()})
        mxx = self.hass.data.get("fenster_heizung", {}).get("mxx") if self.hass is not None else None  # DOMAIN war hier nicht importiert (NameError bei jedem Speichern, behoben 2026.12.2n56)
        if mxx is not None:
            mxx.sync()
        return {"cfg": dict(self.prefs)}

    # ------------------------------------------------------------ Änderungen (Verwaltung)
    def setup(self, priv: Any) -> bool:
        p = str(priv or "").strip()
        if not priv_matches(p):
            return False
        self.priv = p
        self._save()
        return True

    def set_notify_soon(self, on: bool) -> None:
        self.notify_soon = bool(on)
        self._soon_day = ""
        self._save()

    def is_max(self) -> bool:
        snap = self.snapshot()
        return bool(snap["active"] and snap["tier"] == "max")

    def set_dev_off(self, off: bool) -> None:
        self.dev_off = bool(off)
        self._save()

    def forget_priv(self) -> None:
        self.priv = ""
        self._save()

    def _next_id(self) -> str:
        used = {int(s["id"]) for s in self.sponsors}
        n = 1
        while n in used:
            n += 1
        return f"{n:04d}"

    def create(self, name: str, bis: str = "", note: str = "", stufe: str = "sponsor") -> dict[str, Any]:
        stufe = stufe if stufe in TIERS else "sponsor"
        if not self.priv:
            return {"ok": False, "error": "no_priv"}
        name = clean_name(name)
        if not name:
            return {"ok": False, "error": "name"}
        if len(self.sponsors) >= MAX_SPONSORS:
            return {"ok": False, "error": "too_many"}
        today = dt_util.now().date()
        if bis:
            if not DATE_RE.match(bis):
                return {"ok": False, "error": "date"}
            try:
                until = date.fromisoformat(bis)
            except ValueError:
                return {"ok": False, "error": "date"}
        else:
            until = _plus_months(today, 3) if stufe == "max" else _plus_year(today)
        if until < today:
            return {"ok": False, "error": "date"}
        sid = self._next_id()
        sb = _plus_year(today).isoformat() if stufe == "max" else ""
        key = make_key(self.priv, name, until.isoformat(), sid, stufe=stufe, issued=today.isoformat(), sb=sb)
        self.sponsors.append({
            "id": sid, "name": name, "bis": until.isoformat(), "since": today.isoformat(), "note": str(note or "")[:120],
            "key": key, "revoked": False, "revoked_at": "", "stufe": stufe, "sb": sb,
        })
        self._save()
        return {"ok": True, "id": sid, "key": key}

    def _find(self, sid: str) -> dict[str, Any] | None:
        return next((s for s in self.sponsors if s["id"] == sid), None)

    def extend(self, sid: str) -> dict[str, Any]:
        s = self._find(sid)
        if s is None or not self.priv:
            return {"ok": False, "error": "unknown"}
        today = dt_util.now().date()
        base = max(date.fromisoformat(s["bis"]), today)
        mx = s.get("stufe") == "max"
        if mx and date.fromisoformat(s["bis"]) < today and DATE_RE.match(s.get("sb") or ""):
            # Max ist vorbei, es läuft das Sponsor-Jahr: das Sponsor-Jahr verlängern, nicht Max
            s["sb"] = _plus_year(max(date.fromisoformat(s["sb"]), today)).isoformat()
            s["key"] = make_key(self.priv, s["name"], s["bis"], s["id"], stufe="max", issued=s.get("since") or today.isoformat(), sb=s["sb"])
            self._save()
            return {"ok": True, "id": sid, "key": s["key"]}
        until = _plus_months(base, 3) if mx else _plus_year(base)
        s["bis"] = until.isoformat()
        if mx and (not s.get("sb") or date.fromisoformat(s["sb"]) < until):
            s["sb"] = _plus_year(today).isoformat()
        s["key"] = make_key(self.priv, s["name"], s["bis"], s["id"], stufe=s.get("stufe", "sponsor"), issued=s.get("since") or today.isoformat(), sb=s.get("sb", "") if mx else "")
        self._save()
        return {"ok": True, "id": sid, "key": s["key"]}

    def upgrade(self, sid: str) -> dict[str, Any]:
        """Bestehenden Sponsor für 3 Monate auf Max hochstufen (gleicher Eintrag, neuer Schlüssel).

        Max gilt ab heute 3 Monate. Danach gilt wieder „Sponsor“ – bis zum bisherigen Ende,
        mindestens aber bis zum Ende von Max. Das Sponsor-Jahr wird also nie kürzer.
        """
        s = self._find(sid)
        if s is None or not self.priv:
            return {"ok": False, "error": "unknown"}
        if s.get("revoked") or s["id"] in self.remote_revoked:
            return {"ok": False, "error": "revoked"}
        today = dt_util.now().date()
        was_max = s.get("stufe") == "max"
        if was_max and s["bis"] >= today.isoformat():
            return {"ok": False, "error": "already"}
        max_end = _plus_months(today, 3)
        try:  # bisheriges Ende als Sponsor (bei abgelaufenem Max: Ende des Sponsor-Jahres)
            old = date.fromisoformat(s.get("sb") if was_max and DATE_RE.match(s.get("sb") or "") else s["bis"])
        except ValueError:
            old = today
        s.update(stufe="max", bis=max_end.isoformat(), sb=max(old, max_end).isoformat(), up=today.isoformat())
        s["key"] = make_key(self.priv, s["name"], s["bis"], s["id"], stufe="max", issued=s.get("since") or today.isoformat(), sb=s["sb"])
        self._save()
        return {"ok": True, "id": sid, "key": s["key"]}

    def revoke(self, sid: str, on: bool = True) -> bool:
        s = self._find(sid)
        if s is None:
            return False
        s["revoked"] = bool(on)
        s["revoked_at"] = dt_util.now().date().isoformat() if on else ""
        self._save()
        return True

    def remove(self, sid: str) -> bool:
        n = len(self.sponsors)
        self.sponsors = [s for s in self.sponsors if s["id"] != sid]
        self._save()
        return len(self.sponsors) != n
