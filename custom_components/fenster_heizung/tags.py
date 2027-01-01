"""„Tags & Karten“: RFID-Karten und NFC-Sticker lösen feste Aktionen aus (fest eingebaut, bis 2026.11.1b15 ein Lab).

Home Assistant meldet jeden Scan als Ereignis `tag_scanned` (Handy mit NFC, ESPHome PN532/RC522 und andere Leser).
Dieses Modul ordnet jedem angelernten Tag genau eine Aktion aus einer festen Liste zu. Es gibt bewusst keine freien
Dienstaufrufe und keine Aktionen, die einen Alarm entschärfen oder etwas aufschließen: Karten lassen sich kopieren.
Auch die NFC-Tags am Stellplatz des Luftentfeuchters (Modul 1) sind hier gespeichert, als Aktion „Entfeuchter steht hier“.
Die reinen Prüffunktionen stehen oben, der Manager (Ereignis, Aktionen, Speicher) unten.
"""
from __future__ import annotations

import logging
import re
import time
import uuid
from datetime import timedelta
from typing import Any

from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.util import dt as dt_util

from .backup import SafeStore
from .verlauf import merke
from .const import DOMAIN
from .diag import diag_log

_LOGGER = logging.getLogger(__name__)

DEBOUNCE_S = 3.0          # ein Tag zählt höchstens alle 3 Sekunden (Doppelscans)
LEARN_S = 30              # so lange wartet „Tag anlernen“ auf den nächsten Scan
LOG_KEEP = 30
UNKNOWN_KEEP = 8
MAX_TAGS = 40
OVERRIDE_H = 12           # „… ist zu Hause“ per Tag gilt höchstens so viele Stunden

_TID = re.compile(r"^[A-Za-z0-9_\-:.]{1,100}$")
_ENT = re.compile(r"^[a-z_]+\.[a-z0-9_]+$")
_HM = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
BINS = ("rest", "bio", "papier", "gelb")

# Aktion -> (Gruppe, Name, Zusatzangabe). Nur diese Liste ist erlaubt.
GROUPS = {
    "fh": "Modul 1 · Fenster & Heizung", "lf": "Modul 1 · Luftentfeuchter", "pe": "Personen", "ww": "Modul 2 · Warmwasser",
    "ev": "Modul 8 · Elektroauto", "sf": "Modul 11 · Sicherheit",
    "mu": "Modul 17 · Müllabfuhr", "li": "Modul 18 · Licht", "rb": "Modul 6 · Rollläden", "ab": "Modul 20 · Abrechnungen",
}
ACTIONS: dict[str, tuple[str, str, str | None]] = {
    "pres_home": ("fh", "Alle Räume auf „Zu Hause“", None),
    "pres_away": ("fh", "Alle Räume auf „Abwesend“", None),
    "pres_vac": ("fh", "Urlaub für mehrere Tage", "days"),
    "fh_on": ("fh", "Fensterregelung einschalten", None),
    "fh_off": ("fh", "Fensterregelung ausschalten", None),
    "plan_on": ("fh", "Heizpläne einschalten", None),
    "plan_off": ("fh", "Heizpläne ausschalten", None),
    "person_home": ("pe", "Person ist zu Hause", "person"),
    "person_away": ("pe", "Person ist unterwegs", "person"),
    "lf_here": ("lf", "Entfeuchter steht hier", "lfroom"),
    "lf_off": ("lf", "Entfeuchter heute aus", "lfdev"),
    "lf_tank": ("lf", "Wassertank geleert", "lfdev"),
    "ww_boost": ("ww", "Einmal aufheizen", None),
    "ww_circ": ("ww", "Zirkulation 5 Minuten", None),
    "ww_away_on": ("ww", "Warmwasser auf „Abwesend“", None),
    "ww_away_off": ("ww", "Warmwasser „Abwesend“ beenden", None),
    "ev_h1": ("ev", "Schnellstart: 1 Stunde voll", None),
    "ev_goal": ("ev", "Schnellstart: bis zum Ziel voll", None),
    "ev_sun": ("ev", "Schnellstart: heute nur Sonne", None),
    "ev_stop": ("ev", "Schnellstart stoppen", None),
    "sf_tested": ("sf", "Melder geprüft", "det"),
    "mu_done": ("mu", "Tonne ist draußen", "bin"),
    "mu_in": ("mu", "Tonne ist wieder drin", "bin"),
    "li_night": ("li", "Szene „Gute Nacht“", None),
    "li_arrive": ("li", "Szene „Ankommen“", None),
    "li_cozy": ("li", "Szene „Gemütlich“", None),
    "li_scene": ("li", "Lichtszene starten", "liscene"),
    "li_off": ("li", "Alle Lampen aus", None),
    "rb_zu": ("rb", "Alle Rollläden schließen", None),     # kein „alle öffnen“: Karten lassen sich kopieren
    "rb_schatten": ("rb", "Alle Rollläden auf Schatten", None),
    "rb_markise": ("rb", "Markise einfahren", None),
    "ab_read": ("ab", "Zählerstand erfassen", "abmeter"),
    "ab_fuel": ("ab", "Tankbeleg erfassen", "abcar"),
    "ab_take": ("ab", "Vorrat: 1 entnommen", "abitem"),
}
BIN_NAMES = {"rest": "Restmüll", "bio": "Bio", "papier": "Papier", "gelb": "Gelber Sack"}


def catalog() -> list[dict[str, Any]]:
    return [{"k": k, "g": g, "gn": GROUPS[g], "n": n, "arg": a} for k, (g, n, a) in ACTIONS.items()]


def default_cfg() -> dict[str, Any]:
    return {"tags": {}, "fb": {"notify": [], "tts": {"ent": "", "player": ""}, "light": ""}, "quick": []}


MAX_QUICK = 8
# Schnellaktionen, die auf der Startseite immer erst bestätigt werden (wirken auf das ganze Haus oder auf Sicherheit)
QUICK_CONFIRM = {"pres_home", "pres_away", "pres_vac", "fh_on", "fh_off", "plan_on", "plan_off", "sf_tested", "ww_away_on", "ev_h1", "ev_goal", "rb_zu"}


def clean_quick(raw: Any) -> list[dict[str, Any]]:
    """Schnellaktionen der Startseite: nur Aktionen aus ACTIONS, höchstens acht, keine doppelten."""
    out: list[dict[str, Any]] = []
    seen: set[str] = set()
    for q in raw if isinstance(raw, list) else []:
        c = clean_tag({"name": (q or {}).get("name") if isinstance(q, dict) else "", "act": q.get("act") if isinstance(q, dict) else None})
        if not c:
            continue
        key = f"{c['act']['k']}|{c['act']['arg']}"
        if key in seen:
            continue
        seen.add(key)
        out.append({"name": c["name"] if c["name"] != "Tag" else "", "act": c["act"]})
        if len(out) >= MAX_QUICK:
            break
    return out


def _hm(v: Any) -> str:
    return v if isinstance(v, str) and _HM.match(v) else ""


def clean_tag(raw: Any) -> dict[str, Any] | None:
    r = raw if isinstance(raw, dict) else {}
    act = r.get("act") if isinstance(r.get("act"), dict) else {}
    kind = act.get("k")
    if kind not in ACTIONS:
        return None
    arg = act.get("arg")
    need = ACTIONS[kind][2]
    if need == "days":
        try:
            arg = min(21, max(1, int(arg)))
        except (TypeError, ValueError):
            arg = 7
    elif need == "person":
        arg = arg if isinstance(arg, str) and re.match(r"^person\.[a-z0-9_]+$", arg) else ""
        if not arg:
            return None
    elif need == "bin":
        arg = arg if arg in BINS else "rest"
    elif need == "lfroom":  # Gerät|Raum
        arg = arg if isinstance(arg, str) and re.match(r"^d[0-9a-z]{1,10}\|(ms_[a-z0-9]{1,16}|[A-Za-z0-9]{8,40})$", arg) else ""
        if not arg:
            return None
    elif need == "lfdev":
        arg = arg if isinstance(arg, str) and re.match(r"^d[0-9a-z]{1,10}$", arg) else ""
        if not arg:
            return None
    elif need in ("abmeter", "abcar", "abitem"):  # Zähler, Fahrzeug oder Vorrat aus Modul 20
        arg = arg if isinstance(arg, str) and re.match(r"^[a-z0-9]{2,16}$", arg) else ""
        if not arg:
            return None
    elif need == "liscene":  # eigene Szene aus Modul 18
        arg = arg if isinstance(arg, str) and re.match(r"^[A-Za-z0-9_-]{1,20}$", arg) else ""
        if not arg:
            return None
    elif need == "det":  # ein Melder oder alle (leer)
        arg = arg if isinstance(arg, str) and re.match(r"^binary_sensor\.[a-z0-9_]+$", arg) else ""
    else:
        arg = None
    persons = [p for p in dict.fromkeys(r.get("persons") or []) if isinstance(p, str) and re.match(r"^person\.[a-z0-9_]+$", p)][:12]
    fb = r.get("fb") if isinstance(r.get("fb"), dict) else {}
    return {
        "name": (str(r.get("name") or "").strip()[:40] or "Tag"),
        "on": bool(r.get("on", True)),
        "act": {"k": kind, "arg": arg},
        "persons": persons,
        "fb": {"notify": bool(fb.get("notify", False)), "tts": bool(fb.get("tts", False)), "blink": bool(fb.get("blink", False))},
        "from": _hm(r.get("from")), "to": _hm(r.get("to")),
        **({"wart": True} if r.get("wart") is True else {}),   # vom Panel beschrieben, wartet auf den ersten Scan
    }


def clean_cfg(raw: Any) -> dict[str, Any]:
    d = default_cfg()
    r = raw if isinstance(raw, dict) else {}
    tags = r.get("tags") if isinstance(r.get("tags"), dict) else {}
    for tid, t in list(tags.items())[:MAX_TAGS]:
        if isinstance(tid, str) and _TID.match(tid):
            c = clean_tag(t)
            if c:
                d["tags"][tid] = c
    f = r.get("fb") if isinstance(r.get("fb"), dict) else {}
    to: list[str] = []
    for s in f.get("notify") if isinstance(f.get("notify"), list) else []:
        if isinstance(s, str) and _ENT.match(s) and s.startswith("notify.") and s not in to and len(to) < 10:
            to.append(s)
    t = f.get("tts") if isinstance(f.get("tts"), dict) else {}
    ent = lambda v, dom: v if isinstance(v, str) and _ENT.match(v) and v.split(".")[0] == dom else ""  # noqa: E731
    d["fb"] = {"notify": to, "tts": {"ent": ent(t.get("ent"), "tts"), "player": ent(t.get("player"), "media_player")}, "light": ent(f.get("light"), "light")}
    d["quick"] = clean_quick(r.get("quick"))
    return d


def in_window(frm: str, to: str, minute: int) -> bool:
    """Nur zwischen von und bis (über Mitternacht möglich). Ohne Angabe immer."""
    if not frm or not to:
        return True
    a = int(frm[:2]) * 60 + int(frm[3:])
    b = int(to[:2]) * 60 + int(to[3:])
    return a <= minute < b if a <= b else (minute >= a or minute < b)


def who_may(persons: list[str], who: str | None) -> bool:
    """Ist die Person, die gescannt hat, für diesen Tag zugelassen? Ohne Auswahl darf jeder."""
    return not persons or (who is not None and who in persons)


def describe(act: dict[str, Any], names: dict[str, str] | None = None) -> str:
    k, arg = act["k"], act.get("arg")
    n = ACTIONS[k][1]
    if k == "pres_vac":
        return f"Urlaub für {arg} {'Tag' if arg == 1 else 'Tage'}"
    if k in ("person_home", "person_away"):
        p = (names or {}).get(arg) or str(arg).split(".")[-1].capitalize()
        return f"{p} ist {'zu Hause' if k == 'person_home' else 'unterwegs'}"
    if k == "mu_done":
        return f"{(names or {}).get('bin:' + str(arg)) or BIN_NAMES.get(arg, 'Tonne')} ist draußen"
    if k == "mu_in":
        return f"{(names or {}).get('bin:' + str(arg)) or BIN_NAMES.get(arg, 'Tonne')} ist wieder drin"
    N = names or {}
    if k == "lf_here":
        did, _, room = str(arg).partition("|")
        return f"{N.get('lf:' + did, 'Entfeuchter')} steht in {N.get('room:' + room, 'einem Raum')}"
    if k in ("lf_off", "lf_tank"):
        dn = N.get("lf:" + str(arg), "Entfeuchter")
        return f"{dn} heute aus" if k == "lf_off" else f"{dn}: Wassertank geleert"
    if k == "li_scene":
        return f"Licht: {N.get('sz:' + str(arg), 'Szene')}"
    if k == "sf_tested":
        return f"{N.get(arg, 'Melder') if arg else 'Alle Melder'} geprüft"
    return n


# --------------------------------------------------------------------------- Manager
class TagManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_tags")
        self.cfg = default_cfg()
        self.log: list[dict[str, Any]] = []
        self.unknown: dict[str, dict[str, Any]] = {}
        self._last: dict[str, float] = {}
        self.learn_until = 0.0
        self.learned: dict[str, Any] | None = None
        self.preset: dict[str, Any] | None = None   # Anlernen mit fester Aktion (z. B. vom Luftentfeuchter aus)
        self._unsub: CALLBACK_TYPE | None = None

    async def async_start(self) -> None:
        d = await self._store.async_load()
        if isinstance(d, dict):
            self.cfg = clean_cfg(d.get("cfg"))
            self.log = [x for x in d.get("log") or [] if isinstance(x, dict)][-LOG_KEEP:]
            self.unknown = {k: v for k, v in (d.get("unknown") or {}).items() if isinstance(k, str) and isinstance(v, dict)}
        self._adopt_entfeuchter()
        self._unsub = self.hass.bus.async_listen("tag_scanned", self._on_scan)

    def _adopt_entfeuchter(self) -> None:
        """Einmalig: NFC-Tags, die bis 2026.11.1b15 direkt beim Luftentfeuchter angelernt wurden, hierher übernehmen."""
        lm = self.hass.data.get(DOMAIN, {}).get("entfeuchter")
        if lm is None:
            return
        n = 0
        names = self._names()
        for dev in lm.cfg.get("devs") or []:
            for room, tid in list((dev.get("nfc") or {}).items()):
                if _TID.match(tid) and tid not in self.cfg["tags"] and len(self.cfg["tags"]) < MAX_TAGS:
                    t = clean_tag({"name": f"{dev['name']} · {names.get('room:' + room, 'Stellplatz')}"[:40], "act": {"k": "lf_here", "arg": f"{dev['id']}|{room}"}})
                    if t:
                        self.cfg["tags"][tid] = t
                        n += 1
            dev["nfc"] = {}
        if n:
            lm._save()
            self._save()
            _LOGGER.info("Tags & Karten: %s NFC-Tag(s) vom Luftentfeuchter übernommen", n)

    def async_stop(self) -> None:
        if self._unsub:
            self._unsub()
            self._unsub = None

    def _save(self) -> None:
        self._store.async_delay_save(lambda: {"cfg": self.cfg, "log": self.log[-LOG_KEEP:], "unknown": self.unknown}, 5)

    def active(self) -> bool:
        return True  # fest eingebaut

    # ---- Wer und wo
    def _bins(self) -> dict[str, str]:
        """Abfallarten aus Modul 17 (seit v0.3 frei wählbar), sonst die vier Grundtonnen."""
        mm = self.hass.data.get(DOMAIN, {}).get("muell")
        try:
            b = mm.bin_names() if mm is not None and hasattr(mm, "bin_names") else None
        except Exception:  # noqa: BLE001
            b = None
        return b or dict(BIN_NAMES)

    def _liszenen(self) -> list[dict[str, str]]:
        """Szenen aus Modul 18 für die Auswahl."""
        return [{"id": x["id"], "n": x["n"], "i": x["i"], "room": x["room"]} for x in getattr(self.hass.data.get(DOMAIN, {}).get("licht"), "szenen", None) or []]

    def _names(self) -> dict[str, str]:
        """Anzeigenamen: Personen, Melder, Entfeuchter (lf:<id>) und Räume (room:<id>)."""
        out = {s.entity_id: str(s.attributes.get("friendly_name") or s.entity_id) for s in self.hass.states.async_all("person")}
        for s in self.hass.states.async_all("binary_sensor"):
            if s.attributes.get("device_class") in ("smoke", "carbon_monoxide", "gas", "heat"):
                out[s.entity_id] = str(s.attributes.get("friendly_name") or s.entity_id)
        D = self.hass.data.get(DOMAIN, {})
        lm = D.get("entfeuchter")
        for dev in (lm.cfg.get("devs") or []) if lm is not None else []:
            out["lf:" + dev["id"]] = dev["name"]
        for e in self.hass.config_entries.async_entries(DOMAIN):
            out["room:" + e.entry_id] = e.title
        for m in (D.get("layout") or {}).get("mess") or []:
            out["room:" + str(m.get("id"))] = str(m.get("name") or "")
        out.update({"sz:" + x["id"]: x["n"] for x in self._liszenen()})
        for k, n in self._bins().items():
            out["bin:" + k] = n
        return out

    def _who(self, event: Event) -> str | None:
        uid = getattr(getattr(event, "context", None), "user_id", None)
        if not uid:
            return None
        for s in self.hass.states.async_all("person"):
            if s.attributes.get("user_id") == uid:
                return s.entity_id
        return None

    def _reader(self, event: Event, who: str | None) -> str:
        if who:
            return f"Handy {self._names().get(who, who)}"
        did = (event.data or {}).get("device_id")
        if did:
            try:
                dev = dr.async_get(self.hass).async_get(did)
                if dev:
                    return str(dev.name_by_user or dev.name or "Leser")[:40]
            except Exception:  # noqa: BLE001
                pass
        return "Leser"

    # ---- Scan
    async def _on_scan(self, event: Event) -> None:
        if not self.active():
            return
        tid = str((event.data or {}).get("tag_id") or "")
        if not _TID.match(tid):
            return
        now = time.time()
        if now - self._last.get(tid, 0.0) < DEBOUNCE_S:
            return
        self._last[tid] = now
        who = self._who(event)
        reader = self._reader(event, who)
        if now < self.learn_until:
            known = tid in self.cfg["tags"]
            self.learned = {"id": tid, "ts": now, "reader": reader, "known": known, "created": False}
            self.learn_until = 0.0
            if self.preset:  # Anlernen mit fester Aktion: Tag gleich anlegen (ein vorhandenes wird umgestellt)
                old = self.cfg["tags"].get(tid)
                t = clean_tag({**(old or {}), **self.preset})
                if t:
                    self.cfg["tags"][tid] = t
                    self.unknown.pop(tid, None)
                    self.learned.update(created=True, was=(old or {}).get("name") or "")
                    self._save()
                self.preset = None
            return
        t = self.cfg["tags"].get(tid)
        if t is None:
            self.unknown[tid] = {"ts": now, "reader": reader}
            for k in sorted(self.unknown, key=lambda x: self.unknown[x]["ts"])[:-UNKNOWN_KEEP]:
                self.unknown.pop(k, None)
            self._add(tid, tid[:14], reader, "unknown", "Unbekannt, nichts getan")
            return
        if t.pop("wart", None):
            self._save()
        if not t["on"]:
            self._add(tid, t["name"], reader, "off", "Tag ist ausgeschaltet")
            return
        if not who_may(t["persons"], who):
            self._add(tid, t["name"], reader, "deny", "Nicht für diese Person freigegeben")
            return
        m = dt_util.now()
        if not in_window(t["from"], t["to"], m.hour * 60 + m.minute):
            self._add(tid, t["name"], reader, "time", f"Außerhalb {t['from']}–{t['to']} Uhr")
            return
        ok, msg = await self.run(t["act"])
        self._add(tid, t["name"], reader, "ok" if ok else "fail", msg)
        await self._feedback(t, ok, msg)

    def _add(self, tid: str, name: str, reader: str, res: str, msg: str) -> None:
        self.log.append({"ts": time.time(), "id": tid, "name": name, "reader": reader, "res": res, "msg": msg})
        self.log = self.log[-LOG_KEEP:]
        self._save()
        if res in ("ok", "fail"):
            diag_log(self.hass, "info" if res == "ok" else "warning", f"Tag „{name}“: {msg}")

    # ---- Aktionen
    async def run(self, act: dict[str, Any]) -> tuple[bool, str]:
        k, arg = act["k"], act.get("arg")
        if k not in ACTIONS:
            return False, "Unbekannte Aktion"
        text = describe(act, self._names())
        try:
            ok, why = await self._do(k, arg)
        except Exception as err:  # noqa: BLE001 - ein Tag darf nie etwas Weiteres stören
            _LOGGER.debug("Tag-Aktion %s: %s", k, err)
            return False, f"{text}: fehlgeschlagen"
        return ok, f"{text} ausgeführt" if ok else f"{text}: {why}"

    def _rooms(self):
        from homeassistant.config_entries import ConfigEntryState
        return [e for e in self.hass.config_entries.async_entries(DOMAIN) if getattr(e, "runtime_data", None) is not None and e.state is ConfigEntryState.LOADED]

    async def _do(self, k: str, arg: Any) -> tuple[bool, str]:
        D = self.hass.data.get(DOMAIN, {})
        if k in ("pres_home", "pres_away", "pres_vac"):
            pm = D.get("presence")
            if pm is None:
                return False, "Anwesenheit nicht bereit"
            cur = dict(pm.data)
            if k == "pres_vac":
                a = dt_util.now().date()
                cur.update(mode="vacation", **{"from": a.isoformat(), "to": (a + timedelta(days=int(arg))).isoformat()})
            else:
                cur["mode"] = "home" if k == "pres_home" else "away"
            await pm.async_set(cur, origin="manual")
            return True, ""
        if k in ("person_home", "person_away"):
            pm = D.get("presence")
            if pm is None or not await pm.async_person(str(arg), k == "person_home", OVERRIDE_H):
                return False, "Anwesenheit nicht bereit"
            return True, ""
        if k in ("fh_on", "fh_off", "plan_on", "plan_off"):
            rooms, n = self._rooms(), 0
            for e in rooms:
                c = e.runtime_data
                if k.startswith("fh"):
                    await c.async_set_enabled(k == "fh_on")
                    n += 1
                elif k == "plan_off" or c.plan_dict()["entries"]:
                    await c.async_set_plan_enabled(k == "plan_on")
                    n += 1
            return (True, "") if n else (False, "Keine Räume oder Heizpläne vorhanden")
        if k.startswith("ww_"):
            wm = D.get("wasser")
            if wm is None:
                return False, "Modul 2 nicht bereit"
            cmd, val = {"ww_boost": ("boost", True), "ww_circ": ("circ5", True), "ww_away_on": ("away", True), "ww_away_off": ("away", False)}[k]
            await wm.async_command(cmd, val)
            return True, ""
        if k.startswith("ev_"):
            wb = D.get("wallbox")
            if wb is None or not wb.regelt():
                return False, "Die Wallbox-Regelung ist aus"
            await wb.async_quick({"ev_h1": "h1", "ev_goal": "goal", "ev_sun": "sun", "ev_stop": ""}[k])
            return True, ""
        if k.startswith("lf_"):
            lm = D.get("entfeuchter")
            did, _, room = str(arg).partition("|")
            if lm is None or lm.dev(did) is None:
                return False, "Dieser Luftentfeuchter ist nicht mehr eingerichtet"
            if k == "lf_here":
                if lm._room(room) is None:
                    return False, "Den Raum gibt es nicht mehr"
                await lm.async_cmd("loc", room, did, how="nfc")
            else:
                await lm.async_cmd("off_today" if k == "lf_off" else "tank_empty", "", did)
            return True, ""
        if k == "sf_tested":
            sm = D.get("sicherheit")
            if sm is None or not sm.active():
                return False, "Modul 11 ist aus"
            await sm.async_mark_tested(str(arg or ""))
            return True, ""
        if k == "mu_done":
            mm = D.get("muell")
            if mm is None:
                return False, "Modul 17 ist aus"
            await (mm.async_done(str(arg), "tag") if getattr(mm, "api_v", 1) >= 2 else mm.async_done(str(arg)))
            return True, ""
        if k == "mu_in":
            mm = D.get("muell")
            if mm is None or not hasattr(mm, "async_in"):
                return False, "Modul 17 ist aus oder zu alt"
            await mm.async_in(str(arg))
            return True, ""
        if k.startswith("ab_"):
            ab = D.get("abrechnung")
            from .modul_basis import modul_an
            if ab is None or not modul_an(self.hass, "abrechnung"):
                return False, "Modul 20 ist aus"
            return await ab.async_tag({"ab_read": "read", "ab_fuel": "fuel", "ab_take": "take"}[k], str(arg or ""))
        if k.startswith("rb_"):
            b = D.get("beschattung")
            if b is None or not b.aktiv():
                return False, "Modul 6 ist aus"
            return await b.per_tag(k)
        if k.startswith("li_"):
            from .modul_basis import modul_an
            if not modul_an(self.hass, "licht"):
                return False, "Modul 18 ist aus"
            if k == "li_off":
                ids = [s.entity_id for s in self.hass.states.async_all("light") if s.state == "on" and not isinstance(s.attributes.get("entity_id"), (list, tuple))]
                if ids:
                    await self.hass.services.async_call("light", "turn_off", {"entity_id": ids}, blocking=False)
                return True, ""
            li = D.get("licht")
            sid = str(arg or "") if k == "li_scene" else k[3:]   # li_night, li_arrive, li_cozy: die Kennungen sind geblieben
            if li is None or not any(x["id"] == sid for x in li.szenen):
                return False, "Diese Szene gibt es nicht mehr (Modul 18, Szenen)" if k == "li_scene" else "Keine Szene verknüpft (Modul 18, Szenen)"
            try:
                return True, await li.szene_start(sid)
            except Exception as err:  # noqa: BLE001
                return False, str(err)[:160]
        return False, "Unbekannte Aktion"

    # ---- Rückmeldung
    async def _feedback(self, t: dict[str, Any], ok: bool, msg: str) -> None:
        fb, cfg = t["fb"], self.cfg["fb"]
        S = self.hass.services
        try:
            if fb["notify"]:
                for svc in cfg["notify"]:
                    name = svc.split(".", 1)[1]
                    if S.has_service("notify", name):
                        await S.async_call("notify", name, {"title": "Strom & Wärme", "message": f"{t['name']}: {msg}"}, blocking=False)
            if fb["tts"] and cfg["tts"]["ent"] and cfg["tts"]["player"]:
                await S.async_call("tts", "speak", {"entity_id": cfg["tts"]["ent"], "media_player_entity_id": cfg["tts"]["player"], "message": msg}, blocking=False)
            if fb["blink"] and cfg["light"]:
                await S.async_call("light", "turn_on", {"entity_id": cfg["light"], "flash": "short", "rgb_color": [45, 212, 191] if ok else [251, 113, 133]}, blocking=False)
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug("Tag-Rückmeldung: %s", err)

    # ---- Schnittstelle zur Oberfläche
    async def async_set(self, raw: Any) -> dict[str, Any]:
        keep, alt = self.cfg.get("quick", []), self.cfg
        self.cfg = clean_cfg(raw)
        if not (isinstance(raw, dict) and "quick" in raw):
            self.cfg["quick"] = keep  # die Tag-Verwaltung schickt die Schnellaktionen nicht mit
        merke(self.hass, "tags", alt, self.cfg)
        for tid in self.cfg["tags"]:
            self.unknown.pop(tid, None)
        self._save()
        return self.snapshot()

    def async_learn(self, on: bool, preset: Any = None) -> dict[str, Any]:
        self.learned = None
        self.learn_until = time.time() + LEARN_S if on else 0.0
        p = preset if isinstance(preset, dict) else None
        self.preset = {"name": str(p.get("name") or "Tag")[:40], "act": p.get("act")} if on and p and clean_tag({"act": p.get("act")}) else None
        return self.snapshot()

    def async_quick_set(self, raw: Any) -> dict[str, Any]:
        self.cfg["quick"] = clean_quick(raw)
        self._save()
        return self.snapshot()

    async def async_quick(self, idx: int, user: str = "") -> dict[str, Any]:
        """Schnellaktion von der Startseite: nur Einträge der vom Admin gewählten Liste."""
        q = self.cfg.get("quick", [])
        if not 0 <= idx < len(q):
            return {**self.snapshot(), "quick_res": {"ok": False, "msg": "Diese Schnellaktion gibt es nicht mehr"}}
        ok, msg = await self.run(q[idx]["act"])
        self._add(f"quick{idx}", q[idx].get("name") or describe(q[idx]["act"], self._names()), "Startseite" + (f" · {user}" if user else ""), "ok" if ok else "fail", msg)
        return {**self.snapshot(), "quick_res": {"ok": ok, "msg": msg}}

    def async_neu(self, raw: Any) -> dict[str, Any]:
        """Neuer Sticker: Tag mit eigener Kennung anlegen. Beschrieben wird er von der Home-Assistant-App (Nachricht „tag/write“ im Panel)."""
        t = clean_tag({**raw, "wart": True}) if isinstance(raw, dict) else None
        if t is None or len(self.cfg["tags"]) >= MAX_TAGS:
            return {**self.snapshot(), "neu": "", "fehler": "Bitte eine Aktion wählen" if t is None else f"Mehr als {MAX_TAGS} Tags gehen nicht"}
        tid = str(uuid.uuid4())
        self.cfg["tags"][tid] = t
        self._save()
        return {**self.snapshot(), "neu": tid}

    async def async_test(self, tid: str, entwurf: Any = None) -> dict[str, Any]:
        """Aktion ausprobieren: der Entwurf aus dem Bearbeiten-Fenster, sonst der gespeicherte Tag."""
        t = clean_tag(entwurf) if isinstance(entwurf, dict) else self.cfg["tags"].get(tid)
        ok, msg = (await self.run(t["act"])) if t else (False, "Bitte die Aktion vollständig wählen" if isinstance(entwurf, dict) else "Tag nicht gefunden")
        self._add(tid, (t or {}).get("name", tid[:14]), "Test", "ok" if ok else "fail", msg)
        return {**self.snapshot(), "test": {"ok": ok, "msg": msg}}

    def async_clear_unknown(self, tid: str = "") -> dict[str, Any]:
        if tid:
            self.unknown.pop(tid, None)
        else:
            self.unknown.clear()
        self._save()
        return self.snapshot()

    def _ab_lists(self) -> dict[str, Any]:
        ab = self.hass.data.get(DOMAIN, {}).get("abrechnung")
        try:
            return ab.tag_lists() if ab is not None else {}
        except Exception:  # noqa: BLE001
            return {}

    def snapshot(self) -> dict[str, Any]:
        now = time.time()
        last: dict[str, dict[str, Any]] = {}
        for x in self.log:
            last[x["id"]] = x
        return {
            "on": self.active(), "cfg": self.cfg, "actions": catalog(), "groups": GROUPS, "bins": self._bins(), "confirm": sorted(QUICK_CONFIRM),
            "ab": self._ab_lists(), "liszenen": self._liszenen(),
            "last": last, "log": list(reversed(self.log)),
            "unknown": [{"id": k, **v} for k, v in sorted(self.unknown.items(), key=lambda i: -i[1]["ts"])],
            "learn": {"active": now < self.learn_until, "left": max(0, int(self.learn_until - now)), "found": self.learned},
            "now": now,
        }
