"""Modul 8: Wallbox lesen und regeln – go-e Charger direkt (lokale HTTP-API v2) oder jede Wallbox über Home Assistant."""
from __future__ import annotations

import asyncio
import json
import logging
import re
import time
from collections import deque
from datetime import date, datetime, timedelta
from typing import Any
from urllib.parse import quote

from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .backup import SafeStore
from .verlauf import merke
from .const import DOMAIN
from .melden import empfaenger, senden
from .haus_verbrauch import ueblich
from .stromanbieter import NAMEN, ZEITREIHE, direkt
from .speicher import gesamt, leistung, liste, soc_jetzt
from .geraete_calc import grid_import_w, rate_eur, watts
from . import keba
try:
    from .kern import sonne
except ImportError:  # Einzeltests ohne Home Assistant
    sonne = None  # type: ignore[assignment]
from .wallbox_adapter import DIRECT, KNOWN, WALLBOXISH, known_names, GoeAdapter, HaAdapter, KebaAdapter, WallboxError, guess_roles, manual_change
from .wallbox_calc import (
    CAR_CHARGING, CAR_DONE, CAR_IDLE, CAR_WAIT, EXTERN_HOLD_S, SCHEMA, VOLT, cal_pick, clean_wb, clean_wbx, commands, decide, guard_limit, guard_phases, migrate_v2, migrate_v4, parse_nrg,
    plan_due, price_lock, resolve_who, valid_host, wbx_ready, dim_amp, surplus_adj,
    CMD_RETRIES, CMD_WAIT_S, MODE_NAMES, cmd_match, plug_target, soc_guess,
)
STALE_S = 180  # B6: so alt darf der Netz-Sensor sein, sonst wird nicht mehr erhöht
from .wallbox_plan import (
    add_energy, add_km, add_temp, build_slots, odo_history, odo_manual, clean_stats, close_session, day_ok, deadline, einmal_gueltig, est_add, est_set, nach_hausplan, plan_calc, plan_mode, prices_from_attr, prune, pv_from_wh, session_edit, session_tick, assign_unknown,
    stats_view, import_plan, import_apply, UNKNOWN, sessions_bulk, sessions_clear, reconcile_days, eta, eta_learn, eta_note, fenster_aus, lade_vorschau,
)

EVENT_DONE = "fenster_heizung_ladung_beendet"
SIGNAL_EV = f"{DOMAIN}_wallbox_update"

_LOGGER = logging.getLogger(__name__)

TICK_SECONDS = 10
SAVE_DELAY_S, SAVE_LOAD_S, SAVE_IDLE_S = 25, 55, 900  # Ladestatistik: beim Laden spätestens nach einer Minute auf der Platte, sonst viertelstündlich
ALARM_ARTEN = ("smoke", "heat", "gas")  # Melder aus Modul 11, die das Laden stoppen
BLIND_GRACE_S, BLIND_NOTE_S = 60, 300  # Hausanschluss-Schutz ohne Messwert: so lange gilt der letzte Wert, danach Mindeststrom, dann Meldung
LOG_MAX = 200  # Build 10: so viele Entscheidungen werden gespeichert
TIMEOUT_S = 5
KEYS = ("car", "amp", "psm", "frc", "nrg", "wh", "eto", "fwv", "sse", "typ", "fna", "err", "alw", "acu", "pnp", "cbl", "ama", "trx", "cards", "acs", "dwo")
CAR_TEXT = {0: "Unbekannt", 1: "Nicht angesteckt", 2: "Lädt", 3: "Wartet aufs Auto", 4: "Fertig geladen", 5: "Fehler"}


def _log_kind(text: str) -> str:
    """Art eines alten Protokolleintrags (ohne „k“) am Text erkennen – für den Filter."""
    t = text.lower()
    if any(w in t for w in ("fehlgeschlagen", "nicht erreichbar", "kommt nicht an", "fehler")):
        return "err"
    if any(w in t for w in ("karte", "angesteckt", "abgesteckt", "gastfahrzeug")):
        return "card"
    if any(w in t for w in ("laden an", "laden aus", "wallbox frei", " a,", " a.", "phase")):
        return "cmd"
    return "info"


class GoeError(WallboxError):
    """go-e nicht erreichbar oder Antwort unbrauchbar."""


class GoeClient:
    """Lokale HTTP-API v2 der go-e Charger (siehe github.com/goecharger/go-eCharger-API-v2)."""

    def __init__(self, hass: HomeAssistant, host: str) -> None:
        self._s = async_get_clientsession(hass)
        self.host = valid_host(host)

    async def _get(self, path: str) -> Any:
        if not self.host:
            raise GoeError("Ungültige Adresse")
        try:
            async with asyncio.timeout(TIMEOUT_S):
                async with self._s.get(f"http://{self.host}{path}") as r:
                    if r.status != 200:
                        raise GoeError(f"HTTP {r.status}")
                    return json.loads(await r.text())
        except (TimeoutError, OSError, ValueError) as err:
            raise GoeError(str(err) or err.__class__.__name__) from err
        except GoeError:
            raise
        except Exception as err:  # aiohttp-Fehler
            raise GoeError(str(err) or err.__class__.__name__) from err

    async def status(self) -> dict[str, Any]:
        try:
            data = await self._get("/api/status?filter=" + ",".join(KEYS))
        except GoeError:
            # ältere Firmware (bis 051.3) erwartet das Filter als JSON-Liste
            data = await self._get("/api/status?filter=" + quote(json.dumps(list(KEYS[:10]), separators=(",", ":"))))
        if not isinstance(data, dict):
            raise GoeError("Unerwartete Antwort")
        return data

    async def set(self, values: dict[str, int]) -> None:
        q = "&".join(f"{k}={json.dumps(None if v is None else int(v))}" for k, v in values.items() if k in ("frc", "amp", "psm", "dwo"))
        if not q:
            return
        res = await self._get("/api/set?" + q)
        bad = {k: v for k, v in (res.items() if isinstance(res, dict) else []) if v is not True}
        if bad:
            raise GoeError(f"Wallbox hat abgelehnt: {bad}")


def summarize(st: dict[str, Any]) -> dict[str, Any]:
    """Status der Wallbox für die Oberfläche."""
    n = parse_nrg(st.get("nrg"))
    car = st.get("car") if isinstance(st.get("car"), int) else None
    trx = st.get("trx") if isinstance(st.get("trx"), int) and not isinstance(st.get("trx"), bool) else None
    cards = []
    for i, c in enumerate(st.get("cards") if isinstance(st.get("cards"), list) else [], 1):
        if isinstance(c, dict) and c.get("cardId") and i <= 10:
            try:
                kwh = round(float(c.get("energy") or 0) / 1000, 1)
            except (TypeError, ValueError):
                kwh = 0.0
            cards.append({"i": i, "n": str(c.get("name") or f"Karte {i}")[:30], "kwh": kwh})
    return {
        "car": car, "car_text": CAR_TEXT.get(car, "–"), "amp": st.get("amp"), "psm": st.get("psm"), "frc": st.get("frc"),
        "power": n["power"], "cur": n["amp"], "phases": n["phases"], "session_wh": st.get("wh"), "total_wh": st.get("eto"),
        "fw": st.get("fwv"), "serial": st.get("sse"), "type": st.get("typ"), "name": st.get("fna"), "err": st.get("err"),
        "dwo": st.get("dwo"), "cable": st.get("cbl"), "ama": st.get("ama"), "trx": trx, "cards": cards,
        "acs": st.get("acs") if isinstance(st.get("acs"), int) and not isinstance(st.get("acs"), bool) else None,  # Kartenpflicht: 0 offen, 1 Karte nötig
    }


class WallboxManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_wallbox")
        self.cfg: dict[str, Any] = clean_wb({})
        self.info: dict[str, Any] = {}  # letzter Status
        self.ok = False
        self.err = ""
        self.want: dict[str, Any] = {}
        self.log: deque[dict[str, Any]] = deque(maxlen=LOG_MAX)
        self._log_store = Store(hass, 1, f"{DOMAIN}_wallbox_log")  # Build 10: Entscheidungen überstehen einen Neustart (ohne Sicherungen, nur ein Protokoll)
        self._mem: dict[str, Any] = {"above_since": None, "below_since": None, "ph_change_ts": None, "ph_set": None, "chg_ts": None, "done_since": None}
        self._last_set: dict[str, int] = {}
        self._hold_until = 0.0
        self._restore = False
        self._regelte: bool | None = None   # hat Strom & Wärme im letzten Takt geregelt? (Modul 8 ausgeschaltet = nein)
        self._card: int | None = None  # Karte der laufenden Ladung
        self.who: dict[str, Any] | None = None
        self._unsub: CALLBACK_TYPE | None = None
        self._busy = False
        self._st_store = SafeStore(hass, 1, f"{DOMAIN}_wallbox_stats")
        self._st: dict[str, Any] = clean_stats(None)
        self._last_ts: float | None = None
        self._ueb: list[tuple[float, float]] = []   # Überschuss der letzten Sekunden
        self._ph1_ts: float | None = None
        self._dwo = False   # eigene Energiegrenze in der go-e gesetzt
        self._st_day = ""
        self._fc: tuple[float, dict[str, Any]] | None = None  # Zwischenspeicher der Vorhersage
        self._fc_busy = False
        self._slots: list[dict[str, Any]] = []
        self._slot_res = "h"
        self._quick: dict[str, Any] | None = None  # Schnellstart (einmalig, nicht gespeichert)
        self.guard: dict[str, Any] | None = None  # Hausanschluss-Schutz: letzte Messung
        self._plan_late = False
        self._lock_free = False  # Preissperre von Hand aufgehoben („Trotzdem laden“), gilt bis zum Abstecken
        self._lock_seen = False
        self._lock_warn = ""
        self._prev_car: int | None = None
        self._fail = 0
        self._n = {"start": False, "goal": False, "plan": False, "off": False, "long": False}
        self._ext: list[float] = []  # Keba: Zeitpunkte, an denen die Freigabe von außen geändert wurde
        self._keba: KebaAdapter | None = None  # behält report 1 (Gerät, Firmware) zwischen den Takten
        self._plug_ts: float | None = None
        self._charged = False
        self._set_ts = 0.0  # Zeit des letzten eigenen Befehls (für Wallboxen über Home Assistant)
        self._grid_last: Any = None
        self._grid_stale = False
        self.dimmed = False
        self._skip = 0  # B6: bei Funkstille seltener fragen
        self._last_veh = ""  # zuletzt erkanntes Fahrzeug (für die Anzeige nach dem Abstecken)
        self._cal: dict[str, tuple[float, list[dict[str, Any]]]] = {}  # Kalender-Termine je Kalender (5 Minuten zwischengespeichert)
        self._cal_said = ""
        self._once: dict[str, Any] | None = None  # next2 N2.7: „Auto bis 7 Uhr laden“ – einmalige Abfahrt {"at": ISO, "soc": %}
        self._who_seen = False
        self._calm_until = 0.0  # kurz nach einer verspäteten Bestätigung nicht „von Hand umgestellt“ melden
        self._cmd_note_ts = 0.0  # letzte Handy-Meldung „Wallbox reagiert nicht“
        self._cap_said = False
        self._who_set: str | None = None  # von Hand gewählt, wer gerade lädt („guest“ oder Fahrzeug-ID) – gilt bis zum Abstecken
        self.lock_open = False  # „Nur mit Karte“ an, aber die Wallbox lädt auch ohne Karte (Kartenpflicht aus)
        self._lock_said = False
        # Build 10
        self._plug_new = False  # echtes Anstecken gesehen, Modus beim Anstecken noch nicht angewendet
        self.plug_info: dict[str, Any] | None = None  # zuletzt angewendeter Modus beim Anstecken (Anzeige im Register „Laden“)
        self._pend: dict[str, Any] | None = None  # gesendeter, noch nicht bestätigter Befehl
        self._cmd = {"day": "", "ok": 0, "fail": 0, "last": None}
        self._soc_trk: dict[str, dict[str, Any]] = {}  # je Fahrzeug: Zeitstempel des Ladestand-Sensors und seither geladene kWh
        self.soc_est: dict[str, dict[str, Any]] = {}  # je Fahrzeug: Ladestand ist veraltet, es wird geschätzt
        self.check: dict[str, Any] = {"t": None, "fixed": 0, "ok": True}
        # next2 N7: „Warum?“ und „Rückgängig“ (wallbox_protokoll.py)
        self._eingriff = ""  # "pause" (Start zurückgenommen) oder "weiter" (Pause zurückgenommen), gilt bis zum Abstecken
        self._prot_bereit, self._prot_an, self._prot_name = False, None, ""
        self._prot_strom: tuple[Any, Any, float] = (None, None, 0.0)
        self._hand_ts = 0.0  # zuletzt von Hand umgestellt
        self._hand: dict[str, Any] | None = None  # was von Hand eingestellt wurde (gilt während der Pause, soweit der Schutz es zulässt)
        self._st_due = 0.0  # ab wann die Ladestatistik wieder zum Speichern vorgemerkt wird
        self._st_chg = False
        self._guard_last: tuple[float, dict[str, Any]] | None = None
        self._blind_ts: float | None = None
        self._blind_said = False
        self._unsub_sf: CALLBACK_TYPE | None = None

    async def async_start(self) -> None:
        self.cfg = clean_wb(await self._store.async_load())
        self._st = clean_stats(await self._st_store.async_load())
        lg = await self._log_store.async_load()
        if isinstance(lg, list):
            self.log.extend(e for e in lg[:LOG_MAX] if isinstance(e, dict) and isinstance(e.get("x"), str) and isinstance(e.get("t"), str))
        try:  # „Unterwegs“ für Modul 20 und das Energiebuch bereithalten
            from .api import _away_store
            await _away_store(self.hass)
        except Exception:  # noqa: BLE001 - dann kommt es mit dem ersten Öffnen der Auswertung
            _LOGGER.debug("Unterwegs-Einträge nicht geladen", exc_info=True)
        try:
            fixed = reconcile_days(self._st)  # b33: Fahrzeug-Werte der Tage an die Ladungen angleichen
            self.check = {"t": dt_util.now().isoformat(timespec="minutes"), "fixed": fixed, "ok": True}
            if fixed:
                _LOGGER.info("Ladestatistik: %d Fahrzeug-Werte an die Ladungen angeglichen", fixed)
                self._st_store.async_delay_save(lambda: self._st, 5)
        except Exception:  # noqa: BLE001 - der Abgleich darf den Start nie verhindern
            _LOGGER.exception("Ladestatistik-Abgleich fehlgeschlagen")
            self.check = {"t": dt_util.now().isoformat(timespec="minutes"), "fixed": 0, "ok": False}
        self._unsub = async_track_time_interval(self.hass, self._tick, timedelta(seconds=TICK_SECONDS))
        self._unsub_sf = self.hass.bus.async_listen(f"{DOMAIN}_sicherheit", self._on_sicherheit)
        self._kern_anmelden()

    def async_stop(self) -> None:
        if self._unsub:
            self._unsub()
            self._unsub = None
        if self._unsub_sf:
            self._unsub_sf()
            self._unsub_sf = None
        kern = self.hass.data.get(DOMAIN, {}).get("kern")
        if kern is not None:
            try:
                kern.register.zurueckziehen("wallbox")
            except Exception:  # noqa: BLE001 - Aufräumen darf nie stören
                _LOGGER.debug("Wallbox: Kern-Abmeldung fehlgeschlagen", exc_info=True)
        close_session(self._st)
        self.hass.async_create_task(self._st_store.async_save(self._st))
        self.hass.async_create_task(self._log_store.async_save(list(self.log)))
        keba.close(self.hass)

    async def async_set(self, raw: Any) -> dict[str, Any]:
        old = self.cfg
        self.cfg = clean_wb({**self.cfg, **raw} if isinstance(raw, dict) else raw)  # fehlende Felder (alter Browser) behalten ihren Stand
        self._start_neu(old)
        self.cfg["vs"] = max(old.get("vs", 1), self.cfg["vs"])  # die Übernahme läuft nur einmal
        self.cfg["alarm"] = old.get("alarm") if self.cfg["smoke"] else None  # nur „Entwarnung“ oder der Schalter heben den Stopp auf
        if (old.get("wbx") or {}).get("kind") != self.cfg["wbx"]["kind"] or old.get("ip") != self.cfg["ip"]:
            self._last_set, self._hold_until = {}, 0.0
        if not self.cfg["enabled"]:
            self._quick = None
            self._pend = None
        if old["enabled"] and not self.cfg["enabled"]:
            self._restore = True  # Wallbox wieder auf „neutral“ stellen
        if self.cfg["enabled"] != old["enabled"] or self.cfg["mode"] != old["mode"]:
            self._hold_until = 0.0
            self._prot("beenden")
            mn = MODE_NAMES.get(self.cfg["mode"], self.cfg["mode"])
            self._add(f"Regelung {'ein' if self.cfg['enabled'] else 'aus'}. Modus „{mn}“.")
        merke(self.hass, "wallbox", old, self.cfg)
        await self._store.async_save(self.cfg)
        if old["batProtect"] != self.cfg["batProtect"] or (isinstance(raw, dict) and raw.get("sperre13")):   # sperre13: im Blatt angetippt
            await self._speicher_sperre(self.cfg["batProtect"])
        self._fc = None
        await self._tick(None)
        return self.snapshot()

    def _start_neu(self, old: dict[str, Any]) -> None:
        """Ein neues „Startet mit“ gilt sofort, außer das Auto hängt gerade an der Wallbox. Dann gilt es ab dem nächsten Anstecken."""
        steckt = (self.info or {}).get("car") not in (None, CAR_IDLE)
        da = (self.who or {}).get("id") if steckt else None
        alt = {v["id"]: v["plug"] for v in old["vehicles"]}
        for v in self.cfg["vehicles"]:
            if v["id"] in alt and v["plug"] != alt[v["id"]] and v["plug"] != "last" and v["id"] != da:
                v["mode"] = v["plug"]
        g = self.cfg["guest"]
        if g["plug"] != old["guest"]["plug"] and g["plug"] != "last" and not (steckt and (self.who or {}).get("kind") == "guest"):
            g["mode"] = g["plug"]

    def _speicher(self) -> Any:
        """Modul 13, wenn es den Akku wirklich steuert."""
        b = self.hass.data.get(DOMAIN, {}).get("batterie")
        try:
            return b if b is not None and b.cfg["steuern"] and b._modul_an() else None  # noqa: SLF001
        except Exception:  # noqa: BLE001 - ohne Modul 13 gilt nur die eigene Einstellung
            return None

    async def _speicher_sperre(self, an: bool) -> None:
        """„Akku nicht ins Auto entladen“ ist ein Schalter für Modul 8 und Modul 13."""
        b = self._speicher()
        if b is None or b.cfg.get("auto_sperre") == an:
            return
        try:
            await b.tun("einstellen", {"auto_sperre": an})
        except Exception:  # noqa: BLE001 - die Wallbox speichert trotzdem
            _LOGGER.warning("Wallbox: „Akku nicht ins Auto entladen“ konnte in Modul 13 nicht gesetzt werden", exc_info=True)

    async def sperre_von_speicher(self, an: bool) -> None:
        """Modul 13 hat denselben Schalter geändert."""
        if self.cfg["batProtect"] != an:
            old, self.cfg = self.cfg, {**self.cfg, "batProtect": an}
            merke(self.hass, "wallbox", old, self.cfg)
            await self._store.async_save(self.cfg)

    # ---- Rauchalarm aus Modul 11
    async def _on_sicherheit(self, event: Any) -> None:
        """Ein Rauch-, Hitze- oder Gasmelder löst aus: Laden sofort stoppen. Weiter erst nach „Entwarnung“ oder einem bestätigten Fehlalarm."""
        d = getattr(event, "data", None) or {}
        if d.get("art") == "alarm" and d.get("art_melder") in ALARM_ARTEN and self.cfg["smoke"] and self.regelt():
            if not self.cfg["alarm"]:
                self.cfg["alarm"] = {"t": dt_util.now().isoformat(timespec="minutes"), "name": str(d.get("name") or "Melder")[:60], "n": False}
                self._quick = None
                self._add(f"Rauchalarm ({self.cfg['alarm']['name']}): Das Laden ist gestoppt, bis du „Entwarnung“ tippst.", "err")
                await self._store.async_save(self.cfg)
            await self._tick(None)
        elif d.get("art") == "verstanden" and d.get("fehlalarm") and self.cfg["alarm"] and not self._melder_aktiv(d.get("melder")):
            await self._entwarnung("Fehlalarm bestätigt")

    def _melder_aktiv(self, ausser: Any = None) -> bool:
        """Löst in Modul 11 noch ein Rauch-, Hitze- oder Gasmelder aus (bestätigte Fehlalarme zählen nicht)?"""
        sf = self.hass.data.get(DOMAIN, {}).get("sicherheit")
        try:
            return sf is not None and sf.active() and any(v.get("a") and not v.get("why") and k != ausser and sf._kind(k) in ALARM_ARTEN for k, v in sf.st.items())
        except Exception:  # noqa: BLE001 - im Zweifel lässt sich der Stopp aufheben
            return False

    async def _entwarnung(self, wie: str) -> None:
        self.cfg["alarm"] = None
        self._add(f"Entwarnung ({wie}): Die Wallbox regelt wieder.")
        await self._store.async_save(self.cfg)
        await self._tick(None)

    async def _rauch_stopp(self, cl: Any, cur: dict[str, Any], now_ts: float) -> None:
        al, car = self.cfg["alarm"], self.info.get("car")
        self._pend_check(cur, cl.kind, now_ts)
        self._hold_until, self._hand = 0.0, None
        self._mem.update(above_since=None, below_since=None, frc_prev=1)
        self.who = self._who_override(self.cfg) or resolve_who(self.cfg, self._card)
        why = f"Rauchalarm ({al['name']}): Das Laden ist gestoppt, bis du „Entwarnung“ tippst."
        self.want = {"frc": 1, "amp": self.cfg["minA"], "psm": 2, "state": "rauch", "reason": why, "surplus_w": self.surplus(self.info.get("power") or 0.0)}
        if self.who is not None:
            self.want["who"] = self.who
        if cur.get("frc") != 1:
            await self._apply(cl, {"frc": 1}, why)
        if not al["n"] and car not in (None, CAR_IDLE):  # erst melden, wenn ein Auto davon betroffen ist
            al["n"] = True
            await self._store.async_save(self.cfg)
            await self._notify("off", "Laden gestoppt: Rauchalarm", f"{al['name']} hat ausgelöst. Das Auto lädt erst weiter, wenn du in Modul 8 „Entwarnung“ tippst.", sofort=True)

    def warum_nicht(self) -> str:
        """Warum sich gerade keine Ladung starten lässt, als kurzer Satz. Leer = es geht."""
        if not self.configured():
            return "Es ist keine Wallbox verbunden."
        if not self.cfg["enabled"]:
            return "Die Laderegelung ist aus."
        if not self.regelt():
            return "Modul 8 ist ausgeschaltet."
        if self.cfg["alarm"]:
            return "Nach einem Rauchalarm ist das Laden gestoppt."
        if not self.ok:
            return "Die Wallbox ist nicht erreichbar."
        if not self.info.get("ctrl", True):
            return "Diese Wallbox lässt sich nicht steuern."
        return ""

    def configured(self) -> bool:
        return wbx_ready(self.cfg)

    def _adapter(self) -> GoeAdapter | HaAdapter | KebaAdapter:
        w = self.cfg["wbx"]
        if w["kind"] == "ha":
            return HaAdapter(self.hass, w)
        if w["kind"] == "keba":
            if self._keba is None or self._keba._cl.host != valid_host(self.cfg["ip"]) or self._keba.wbx != w:
                self._keba = KebaAdapter(keba.KebaClient(self.hass, valid_host(self.cfg["ip"])), w)
            return self._keba
        return GoeAdapter(GoeClient(self.hass, self.cfg["ip"]), summarize)

    async def async_ha_test(self, raw: Any) -> dict[str, Any]:
        """Andere Wallbox: gewählte Entitäten einmal lesen (ohne zu speichern)."""
        w = clean_wbx({**(raw if isinstance(raw, dict) else {}), "kind": "ha"})
        try:
            r = await HaAdapter(self.hass, w).read()
        except WallboxError as err:
            return {"ok": False, "error": str(err)}
        return {"ok": True, **r["info"], "on": r["cur"]["frc"] == 2, "set_a": r["cur"]["amp"]}

    async def async_keba_test(self, host: str, free: bool = False) -> dict[str, Any]:
        """KEBA: einmal lesen (ohne zu speichern). free: vorher die Freigabe senden („Jetzt freigeben“)."""
        h = valid_host(host)
        if not h:
            return {"ok": False, "error": "Nur Adressen im lokalen Netz sind erlaubt (zum Beispiel 192.168.1.45)."}
        cur = self._keba if self._keba is not None and self._keba._cl.host == h else None
        ad = cur or KebaAdapter(keba.KebaClient(self.hass, h), {**self.cfg["wbx"], "kind": "keba"})
        try:
            if free:
                await ad.set({"frc": 2}, 6)
                self._add("KEBA: Freigabe von Hand gesendet („Jetzt freigeben“).", "cmd")
                await asyncio.sleep(1.5)
            r = await ad.read()
        except WallboxError as err:
            return {"ok": False, "error": str(err)}
        return {"ok": True, **r["info"], "on": r["cur"]["frc"] == 2, "set_a": r["cur"]["amp"]}

    def scan(self) -> list[dict[str, Any]]:
        """Wallbox-Integrationen in Home Assistant finden und Entitäten je Rolle vorschlagen."""
        from homeassistant.helpers import device_registry as dr, entity_registry as er
        reg, dreg = er.async_get(self.hass), dr.async_get(self.hass)
        by: dict[str, list[Any]] = {}
        for e in reg.entities.values():
            if e.disabled_by is None and e.platform and e.platform != DOMAIN:
                by.setdefault(e.platform, []).append(e)
        out: list[dict[str, Any]] = []
        for plat, items in by.items():
            doms = {x.entity_id.split(".")[0] for x in items}
            txt = " ".join(f"{x.entity_id} {x.original_name or ''}" for x in items)
            if plat not in KNOWN and not (doms & {"switch", "number"} and WALLBOXISH.search(plat + " " + txt)):
                continue
            ents = []
            for x in items[:200]:
                st = self.hass.states.get(x.entity_id)
                a = st.attributes if st is not None else {}
                try:
                    float(str(st.state)) if st is not None else None
                    num = st is not None
                except ValueError:
                    num = False
                ents.append({"eid": x.entity_id, "name": str(a.get("friendly_name") or x.original_name or x.entity_id), "unit": a.get("unit_of_measurement") or "",
                             "dc": a.get("device_class") or x.original_device_class or "", "num": num, "opts": list(a.get("options") or [])[:12]})
            dev = dreg.async_get(items[0].device_id) if items[0].device_id else None
            g = guess_roles(ents)
            out.append({"plat": plat, "name": KNOWN.get(plat) or plat.replace("_", " ").title(), "known": plat in KNOWN, "direct": DIRECT.get(plat, ""),
                        "dev": re.sub(r"[<>\"'&]", "", str((dev.name_by_user or dev.name) if dev else ""))[:40],
                        "guess": g, "ctrl": bool(g.get("switch")), "ents": [{k: e[k] for k in ("eid", "name", "unit")} for e in ents]})
        out.sort(key=lambda x: (not x["known"], not x["ctrl"], x["name"]))
        return out[:12]

    async def async_test(self, host: str) -> dict[str, Any]:
        if not valid_host(host):
            return {"ok": False, "error": "Nur Adressen im lokalen Netz sind erlaubt (zum Beispiel 192.168.1.45)."}
        try:
            return {"ok": True, **summarize(await GoeClient(self.hass, host).status())}
        except GoeError as err:
            return {"ok": False, "error": str(err)}

    def _add(self, text: str, k: str = "") -> None:
        """Protokoll „Letzte Entscheidungen“. k: cmd (Befehl), err (Fehler), card (Karte/Fahrzeug), sonst Hinweis."""
        self.log.appendleft({"t": dt_util.now().isoformat(timespec="seconds"), "x": text, "k": k or _log_kind(text)})
        self._log_store.async_delay_save(lambda: list(self.log), 30)

    # ---- Messwerte
    def regelt(self) -> bool:
        """Laderegelung eingeschaltet und Modul 8 an. Ein ausgeschaltetes Modul schaltet nichts (vor 2027.1.1n31 lief die Regelung weiter)."""
        on = self._modules().get("on")
        return bool(self.cfg["enabled"]) and (not isinstance(on, dict) or on.get("ev") is True)

    async def async_modul(self) -> None:
        """Modul 8 wurde ein- oder ausgeschaltet: sofort anwenden, nicht erst im nächsten Takt."""
        if self._regelte is not None and self._regelte != self.regelt():
            self._skip = 0
            await self._tick(None)

    def _modules(self) -> dict[str, Any]:
        wm = self.hass.data.get(DOMAIN, {}).get("wasser")
        return wm.modules if wm is not None else {}

    def _num(self, entity: str | None) -> float | None:
        st = self.hass.states.get(entity) if entity else None
        if st is None:
            return None
        try:
            return float(str(st.state).replace(",", "."))
        except ValueError:
            return None

    def _pv_cfg(self) -> dict[str, Any]:
        gen = self.hass.data.get(DOMAIN, {}).get("general")
        return (gen.data.get("pv") if gen is not None else None) or {}

    def _haus(self) -> dict[str, Any]:
        """Haus-Werte (zentral unter Einstellungen → Haus). Leer, solange sie nicht bereit sind – dann gelten die alten Orte."""
        h = self.hass.data.get(DOMAIN, {}).get("haus")
        return h.data if h is not None and getattr(h, "ready", False) and isinstance(getattr(h, "data", None), dict) else {}

    def _grid_src(self) -> tuple[str, str]:
        """Netz-Sensor und Vorzeichen: Haus-Werte, sonst Modul 3, sonst Photovoltaik in Modul 1."""
        he = (self._haus().get("energy") or {})
        if (he.get("ent") or {}).get("grid"):
            return he["ent"]["grid"], he.get("sign") or "export"
        en = self._modules().get("energy") or {}
        pvc = self._pv_cfg()
        return (en.get("ent") or {}).get("grid") or pvc.get("sensor") or "", en.get("sign") or pvc.get("sign") or "export"

    def _grid_import(self) -> float | None:
        """Netzbezug in Watt (negativ = Einspeisung). B6: Ein Sensor, der seit Minuten nichts meldet, zählt als unbekannt."""
        ent, sign = self._grid_src()
        st = self.hass.states.get(ent) if ent else None
        if st is None:
            return None
        lu = getattr(st, "last_reported", None) or getattr(st, "last_updated", None)
        try:
            if lu is not None and (dt_util.utcnow() - lu).total_seconds() > STALE_S and str(st.state) == str(getattr(self, "_grid_last", None)):
                self._grid_stale = True
                return None
        except TypeError:
            pass
        self._grid_last, self._grid_stale = st.state, False
        w = watts(st.state, st.attributes.get("unit_of_measurement"))
        return None if w is None else grid_import_w(w, sign)

    def _bat(self) -> tuple[float, float]:
        """Hausakku (Laden W, Entladen W) aus den Haus-Werten bzw. Modul 3. Mehrere Speicher zusammen."""
        en = self._haus().get("energy") or self._modules().get("energy") or {}
        w = lambda eid: (lambda st: watts(st.state, st.attributes.get("unit_of_measurement")) if st is not None else None)(self.hass.states.get(eid) if eid else None)  # noqa: E731
        bats = liste(en)
        return gesamt([leistung(b, w) for b in bats]) if bats else (0.0, 0.0)

    def _pv_w(self) -> float | None:
        """Solarleistung jetzt (W) aus den Haus-Werten (eine oder zwei Anlagen). None = kein Sensor gewählt."""
        en = self._haus().get("energy") or self._modules().get("energy") or {}
        e, tot, any_ = en.get("ent") or {}, 0.0, False
        for k in ("pv", "pv2"):
            st = self.hass.states.get(e[k]) if e.get(k) else None
            w = watts(st.state, st.attributes.get("unit_of_measurement")) if st is not None else None
            if w is not None:
                tot, any_ = tot + max(0.0, w), True
        return tot if any_ else None

    def sun_for_stats(self, wb_power: float) -> float | None:
        """Sonnen-Anteil für die Ladestatistik (W): Überschuss, aber nie mehr, als die Solaranlage gerade erzeugt.
        Nachts zählt damit nichts als Sonne – auch nicht Strom aus dem Hausakku oder kurze Messabweichungen am Netz-Sensor.
        Ohne Solar-Sensor: nach Sonnenuntergang 0."""
        raw = self.surplus_raw(wb_power)
        if raw is None:
            return None
        pv = self._pv_w()
        if pv is not None:
            return min(raw, pv)
        sun = self.hass.states.get("sun.sun")
        return 0.0 if sun is not None and sun.state == "below_horizon" else raw

    def surplus_raw(self, wb_power: float) -> float | None:
        imp = self._grid_import()
        return None if imp is None else max(-imp + wb_power, 0.0)

    def surplus(self, wb_power: float) -> float | None:
        """Überschuss in Watt: Einspeisung ins Netz plus die Leistung der Wallbox – ohne das, was der Hausakku gerade abgibt (v0.9)."""
        chg, dis = self._bat()
        s = surplus_adj(self.surplus_raw(wb_power), chg, dis, self.cfg["batProtect"], self.cfg["carFirst"])
        return None if s is None else s + (sonne.dazu(self.hass, "auto") if sonne else 0.0)   # wer im Hausplan weiter hinten steht, macht Platz

    def _ruhig(self, surplus: float | None, now_ts: float) -> float | None:
        """Kleinster Überschuss der letzten 20 Sekunden: Kurze Spitzen und ein träger Netz-Sensor lösen nichts aus, Rückgänge gelten sofort."""
        if surplus is None:
            self._ueb = []
            return None
        self._ueb = [x for x in self._ueb if 0 <= now_ts - x[0] < 20] + [(now_ts, surplus)]
        return min(x[1] for x in self._ueb)

    def _akku_fuer_stats(self, wb_power: float, sonne: float | None) -> float:
        """Hausakku-Anteil für die Ladestatistik (W): was weder aus dem Netz noch von der Sonne kommt, höchstens was der Akku abgibt."""
        raw = self.surplus_raw(wb_power)
        return 0.0 if raw is None else min(self._bat()[1], max(0.0, raw - (sonne or 0.0)))

    def _feed_ct(self) -> float | None:
        """Einspeisevergütung in ct/kWh (Vertrag oder Haus-Werte)."""
        try:
            from .preisdienst import preis
            p = preis(self.hass, "einspeisung")
            return float(p["ct"]) if p and p.get("ct") is not None else None
        except Exception:  # noqa: BLE001 - ohne Vergütung entgeht nichts
            return None

    def _price_ct(self) -> float | None:
        pvc = {**self._pv_cfg(), **(self._haus().get("price") or {})}
        if pvc.get("price_mode") == "entity" and pvc.get("price_sensor"):
            st = self.hass.states.get(pvc["price_sensor"])
            if st is not None:
                try:
                    return rate_eur(float(str(st.state).replace(",", ".")), st.attributes.get("unit_of_measurement")) * 100
                except ValueError:
                    return None
        return None

    def _direkt(self) -> tuple[str, Any] | None:
        """(Name, Dienst) des direkt verbundenen Anbieters: Tibber oder Octopus Energy."""
        x = direkt(self.hass, self.cfg["planSrc"])
        return (NAMEN[x[0]], x[1]) if x else None

    def _use_direkt(self) -> tuple[str, Any] | None:
        return self._direkt() if self.cfg["planSrc"] != "sensor" else None

    def _m14(self) -> Any:
        """Modul 14 mit laufender Preisreihe: ein Preis für alle, samt Aufschlägen, Steuer und Netzentgelt-Zeiten. Nicht beim Festpreis."""
        tm = self.hass.data.get(DOMAIN, {}).get("tarif") if self.cfg["planSrc"] == "auto" else None
        return tm if tm is not None and getattr(tm, "src", "") in ZEITREIHE and getattr(tm, "series", None) else None

    def _price_now(self, now: Any) -> float | None:
        """Aktueller Preis in ct/kWh: gemeinsame Preisreihe (Modul 14), sonst vom Anbieter (Tibber, Octopus), sonst aus dem Preis-Sensor von Modul 1."""
        tm = self._m14()
        if tm is not None and (v := tm.at(now)) is not None:
            return float(v)
        an = self._use_direkt()
        if an is not None:
            v = an[1].current_ct(now)
            if v is not None:
                return v
        return self._price_ct()

    def _preisdienst(self, now: Any) -> dict[str, Any] | None:
        """Gemeinsamer Preisdienst: Vertrag aus Modul 20, Stromtarif, Haus-Werte (auch Festpreis)."""
        try:
            kern = self.hass.data.get(DOMAIN, {}).get("kern")
            a = kern.register.frage("preis.jetzt", sparte="strom") if kern is not None else None
            if a is not None and a.ok:  # Pilot (P3f): der Preisdienst antwortet über den Kern
                return a.wert
            from .preisdienst import preis
            return preis(self.hass, "strom", now)
        except Exception:  # noqa: BLE001 - der Preis darf die Regelung nie stören
            return None

    def _cost_ct(self, now: Any) -> float | None:
        """Preis für die Ladestatistik. Anders als _price_now auch Festpreis und Vertrag – die Preisgrenzen der Regelung bleiben davon unberührt."""
        ct = self._price_now(now)
        if ct is None:
            p = self._preisdienst(now)
            ct = float(p["ct"]) if p and p.get("ct") is not None else None
        return ct

    def _price_view(self) -> dict[str, Any] | None:
        """Strompreis für den Chip im Banner (v0.9 Build 4): ct/kWh, Stufe und Quelle.
        Zuerst der Preis, mit dem die Regelung rechnet; sonst der Preisdienst (Modul 20, Haus-Werte, auch Festpreis)."""
        now = dt_util.now()
        ct, src, lvl, an, tm = self._price_now(now), "", "", self._use_direkt(), None
        if ct is not None:
            tm = self._m14()
            src = tm.src_name if tm is not None and tm.at(now) is not None else an[0] if an is not None and an[1].current_ct(now) is not None else "Preis-Sensor"
        else:
            p = self._preisdienst(now)
            if not p or p.get("ct") is None:
                return None
            ct, src = float(p["ct"]), {"modul20": "Vertrag", **NAMEN, "haus": "Haus-Werte"}.get(p.get("src"), "")
            if not p.get("dyn"):
                return {"ct": round(ct, 1), "lvl": "fix", "src": "Festpreis" if src == "Haus-Werte" else src}
        if self.cfg["priceOn"] and ct <= self.cfg["priceMax"]:
            lvl = "billig"
        elif tm is not None and tm.at(now) is not None:
            lvl = {"cheap": "guenstig", "neg": "guenstig", "dear": "teuer"}.get((tm.kern_jetzt() or {}).get("stufe"), "normal")
        elif an is not None and src == an[0]:
            c = an[1]._cache or {}
            day = [p["ct"] for p in c.get("prices") or [] if p["start"].astimezone(now.tzinfo).date() == now.date()]
            if len(day) >= 4:
                avg = sum(day) / len(day)
                lvl = "guenstig" if ct <= avg * 0.9 else "teuer" if ct >= avg * 1.1 else "normal"
        return {"ct": round(ct, 1), "lvl": lvl, "src": src}

    def _eff_view(self) -> dict[str, Any]:
        """Eingestellte Leistung, die gerade gilt (für den Überschuss-Balken): Ladestrom, Phasen, Startschwelle, Verzögerungen."""
        c = self._eff_cfg(self.who)
        return {k: c[k] for k in ("minA", "maxA", "ph", "startW", "onMin", "offMin", "mode")}

    # ---- Fahrzeuge
    def _vehicle(self, vid: str | None) -> dict[str, Any] | None:
        return next((v for v in self.cfg["vehicles"] if v["id"] == vid), None) if vid else None

    def _who_override(self, cfg: dict[str, Any]) -> dict[str, Any] | None:
        """Von Hand gewählt: Gastfahrzeug oder ein bestimmtes Fahrzeug für die laufende Ladung (bis zum Abstecken)."""
        k = self._who_set
        if not k:
            return None
        if k == "guest":
            g = cfg["guest"]
            return {"kind": "guest", "name": "Gastfahrzeug", "card": self._card, "mode": g["mode"], "limit": g["limit"], "plug": g.get("plug", "last"), "set": True}
        v = self._vehicle(k)
        if v is None:
            self._who_set = None
            return None
        return {"kind": "vehicle", "id": v["id"], "name": v["name"], "card": self._card, "mode": v["mode"], "limit": v["limit"], "dep": v.get("dep"), "plug": v.get("plug", "last"), "set": True}

    async def async_who(self, k: str) -> dict[str, Any]:
        """„Wer lädt gerade?“ von Hand: "" = automatisch (Karte), "guest" = Gastfahrzeug, sonst eine Fahrzeug-ID."""
        k = str(k or "")
        if k and k != "guest" and self._vehicle(k) is None:
            raise ValueError("Fahrzeug nicht gefunden")
        self._who_set = k or None
        self._who_seen = self.info.get("car") not in (None, CAR_IDLE)
        o = self._who_override(self.cfg)
        self._add(f"Von Hand umgestellt: Es lädt {'das Gastfahrzeug' if k == 'guest' else '„' + o['name'] + '“'} (bis zum Abstecken)." if o else "Wieder automatisch: Das Fahrzeug wird an der Karte erkannt.")
        self._hold_until = 0.0
        await self._tick(None)
        return self.snapshot()

    def cur_vehicle(self) -> dict[str, Any] | None:
        """Das Fahrzeug, das gerade gilt: an der Karte erkannt, sonst das Fahrzeug ohne Karte, sonst das einzige
        bzw. das zuletzt erkannte, sonst das erste mit Ladestand-Sensor (so wie bisher, als es nur einen Sensor gab)."""
        vs = self.cfg["vehicles"]
        w = self.who
        if w and w.get("kind") == "vehicle":
            v = self._vehicle(w.get("id")) or next((x for x in vs if x["name"] == w.get("name")), None)
            if v:
                return v
        if w and w.get("kind") == "guest":
            return None
        v = self._vehicle(self.cfg.get("defVeh")) or (vs[0] if len(vs) == 1 else None) or self._vehicle(self._last_veh)
        return v or next((x for x in vs if x["ent"].get("soc")), None)

    def _legacy_ent(self, k: str) -> str:
        return ((self._modules().get("ev") or {}).get("ent") or {}).get(k) or ""

    def veh_soc(self, v: dict[str, Any] | None) -> float | None:
        """Ladestand vom Sensor des Fahrzeugs, sonst (B4) der geschätzte Ladestand."""
        eid = (v or {}).get("ent", {}).get("soc") if v else (self._legacy_ent("soc") if not self.cfg["vehicles"] else "")
        x = self._num(eid)
        if x is not None and 0 <= x <= 100:
            g = self._soc_aged(v, eid, x) if v else None
            return g if g is not None else x
        e = self._st["est"].get(v["id"]) if v and not eid else None
        return round(e["soc"], 1) if e else None

    def _soc_aged(self, v: dict[str, Any], eid: str, x: float) -> float | None:
        """Build 10: Ladestand aus der Auto-Cloud veraltet und seither geladen? Dann Sensorwert plus geladene Energie.

        Als Alter zählt der letzte Bericht des Sensors (last_reported, sonst last_updated). Rückgabe None = Sensorwert gilt.
        """
        st = self.hass.states.get(eid)
        if st is None:
            return None
        upd = getattr(st, "last_reported", None) or st.last_updated
        trk = self._soc_trk.get(v["id"])
        if trk is None or trk["upd"] != upd:
            trk = self._soc_trk[v["id"]] = {"upd": upd, "kwh": 0.0}
        lim = int(self.cfg.get("socAge") or 0)
        age = (dt_util.utcnow() - upd).total_seconds() if upd else 0.0
        if not lim or age < lim * 60 or trk["kwh"] < 0.05:
            self.soc_est.pop(v["id"], None)
            return None
        cap = float(v.get("cap") or self.cfg["cap"])
        g = soc_guess(x, trk["kwh"], cap)
        self.soc_est[v["id"]] = {"sensor": x, "soc": g, "min": round(age / 60), "kwh": round(trk["kwh"], 1)}
        return max(g or x, x)

    def veh_est(self, v: dict[str, Any] | None) -> dict[str, Any] | None:
        """B4: Schätzung für ein Fahrzeug ohne Ladestand-Sensor (soc, set, stale) oder None."""
        if not v or v["ent"].get("soc"):
            return None
        return self._st["est"].get(v["id"])

    async def async_est(self, vid: str, soc: float) -> dict[str, Any]:
        """B4: „Auto hat jetzt … %“ – Startwert der Schätzung (nur für Fahrzeuge ohne Ladestand-Sensor)."""
        v = self._vehicle(vid)
        if v is not None:
            est_set(self._st, vid, soc, dt_util.now())
            self._st_store.async_delay_save(lambda: self._st, 2)
            self._add(f"Ladestand von {v['name']} eingegeben: {round(soc)} %. Ab jetzt wird beim Laden geschätzt.")
        return self.snapshot()

    async def async_odo(self, vid: str, km: float) -> dict[str, Any]:
        """Kilometerstand von Hand für ein Fahrzeug ohne Kilometer-Sensor (Statistik)."""
        v = self._vehicle(vid)
        if v is None:
            return {"ok": False, "err": "Fahrzeug nicht gefunden."}
        if v["ent"].get("odo"):
            return {"ok": False, "err": "Dieses Fahrzeug hat einen Kilometer-Sensor."}
        r = odo_manual(self._st, vid, v["name"], km, dt_util.now().date())
        if r["ok"]:
            self._st_store.async_delay_save(lambda: self._st, 2)
            self._add(f"Kilometerstand von {v['name']}: {round(km)} km" + ("" if r["base"] else f", {round(r['km'])} km auf {r['days']} Tage verteilt") + ".")
        return {**r, "snap": self.snapshot()}

    async def async_odo_hist(self, vid: str, rows: list[tuple[date, float]]) -> dict[str, Any]:
        """Kilometerstände nachtragen/korrigieren (z. B. wenn der Sensor tagelang keinen Wert lieferte)."""
        v = self._vehicle(vid)
        if v is None:
            return {"ok": False, "err": "Fahrzeug nicht gefunden."}
        r = odo_history(self._st, v["name"], rows, dt_util.now().date(), only=len(self.cfg["vehicles"]) <= 1)
        if r["ok"]:
            last = max(rows, key=lambda x: x[0])
            o = self._st["odoset"].get(vid)
            if not v["ent"].get("odo") and (o is None or o["d"] <= last[0].isoformat()):
                self._st["odoset"][vid] = {"km": float(last[1]), "d": last[0].isoformat()}
                self._st["odos"][vid] = float(last[1])
            self._st_store.async_delay_save(lambda: self._st, 2)
            self._add(f"Kilometerstände von {v['name']} nachgetragen: {round(r['km'])} km auf {r['days']} Tage (vorher {round(r['old'])} km).")
        return {**r, "snap": self.snapshot()}

    async def async_assign(self, d0: str, d1: str, to: str) -> dict[str, Any]:
        """Ladestatistik: „Unbekannt“ im Zeitraum einem Fahrzeug zuordnen."""
        r = assign_unknown(self._st, d0, d1, to, dt_util.now())
        self._st_store.async_delay_save(lambda: self._st, 2)
        if r["kwh"] > 0 or r["n"]:
            self._add(f"{str(round(r['kwh'], 1)).replace('.', ',')} kWh „Unbekannt“ an {to} zugeordnet ({r['n']} Ladungen).")
        return self.stats()

    async def async_session(self, start: str, ch: dict[str, Any]) -> dict[str, Any]:
        """Ladestatistik: eine abgeschlossene Ladung bearbeiten oder löschen."""
        r = session_edit(self._st, start, ch, dt_util.now())
        if r is None:
            raise ValueError("Ladung nicht gefunden")
        self._st_store.async_delay_save(lambda: self._st, 2)
        t = start[:16].replace("T", " ")
        self._add(f"Ladung vom {t} gelöscht." if r.get("deleted") else f"Ladung vom {t} mit dem Teil davor zusammengeführt." if ch.get("merge") else f"Ladung vom {t} bearbeitet.")
        return self.stats()

    # ---- Import aus dem go-e-Ladelog (CSV aus der go-e-App, im Panel gelesen)
    def _import_rows(self, rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Fahrzeug je Zeile über den Namen der Karte (wie in der go-e-App), sonst das Fahrzeug „ohne Karte“."""
        cards = {str(c.get("n", "")).strip().lower(): c.get("i") for c in self.info.get("cards") or []}
        cfg_cards = {str(n).strip().lower(): i for i, n in enumerate(self.cfg.get("cardNames") or [], 1) if n}
        out = []
        for r in rows[:500]:
            card = str(r.get("card") or "").strip()[:30]
            idx = cards.get(card.lower()) or cfg_cards.get(card.lower()) if card else None
            w = resolve_who(self.cfg, idx) if (idx or not card) else None
            assigned = bool(w and w.get("kind") == "vehicle")
            ov = str(r.get("veh_set") or "")[:30]
            if ov and ov in {v["name"] for v in self.cfg.get("vehicles") or []}:
                w, assigned = {"name": ov}, True
            out.append({"gid": re.sub(r"[^0-9A-Za-z_-]", "", str(r.get("gid") or ""))[:20], "start": str(r.get("start") or "")[:32], "end": str(r.get("end") or "")[:32],
                        "kwh": float(r.get("kwh") or 0), "pv": float(r.get("pv") or 0), "pvest": bool(r.get("pvest")), "card": card,
                        "veh": w["name"] if w else UNKNOWN, "known_card": bool(idx) or not card, "assigned": assigned})
        return out

    async def _hist_prices(self, hours: list[int]) -> dict[int, tuple[float, str]]:
        """Damalige Strompreise je Stunde (ct/kWh): Vertrag aus Modul 20, Tibber oder Octopus, Verlauf des Preis-Sensors, Festpreis."""
        out: dict[int, tuple[float, str]] = {}
        if not hours:
            return out
        tz = dt_util.now().tzinfo
        store = self.hass.data.get(DOMAIN, {})
        anb = store.get("preis_anbieter")
        if anb is not None:
            for h in hours:
                try:
                    r = anb.preis("strom", datetime.fromtimestamp(h, tz), False)
                    if r and r.get("ct") is not None:
                        out[h] = (float(r["ct"]), "Vertrag")
                except Exception:  # noqa: BLE001
                    break
        start, end = datetime.fromtimestamp(min(hours), tz), datetime.fromtimestamp(max(hours) + 3600, tz)
        an = self._direkt()
        if an is not None and any(h not in out for h in hours):
            try:
                hist = await an[1].async_history(start, end)
            except Exception:  # noqa: BLE001
                hist = {}
            for h in hours:
                if h not in out and h in hist:
                    out[h] = (hist[h], an[0])
        pvc = {**self._pv_cfg(), **(self._haus().get("price") or {})}
        eid = pvc.get("price_sensor") if pvc.get("price_mode") == "entity" else ""
        if eid and any(h not in out for h in hours):
            try:
                from homeassistant.components.recorder import get_instance
                from homeassistant.components.recorder.statistics import statistics_during_period
                res = await get_instance(self.hass).async_add_executor_job(statistics_during_period, self.hass, start, end, {eid}, "hour", None, {"mean"})
                unit = (self.hass.states.get(eid).attributes.get("unit_of_measurement") if self.hass.states.get(eid) else None)
                for x in res.get(eid) or []:
                    t = x.get("start")
                    ts = int(t.timestamp() if hasattr(t, "timestamp") else float(t)) // 3600 * 3600
                    if ts in hours and ts not in out and x.get("mean") is not None:
                        out[ts] = (rate_eur(float(x["mean"]), unit) * 100, "Preis-Sensor")
            except Exception as err:  # noqa: BLE001 - ohne Statistik bleibt es beim Festpreis bzw. heutigen Preis
                _LOGGER.debug("Preis-Verlauf: %s", err)
        if pvc.get("price_mode") != "entity" and pvc.get("price") is not None:
            try:
                fix = float(pvc["price"])
                fix = fix * 100 if fix < 5 else fix
                for h in hours:
                    out.setdefault(h, (fix, "Festpreis"))
            except (TypeError, ValueError):
                pass
        return out

    async def _price_rows(self, plan: list[dict[str, Any]], rows: list[dict[str, Any]]) -> None:
        """Kosten neuer Ladungen mit den damaligen Preisen je Stunde (Netzanteil der Stunde × Preis)."""
        by_gid = {str(r.get("gid") or "") + str(r.get("start") or ""): r for r in rows}
        need = sorted({int(h[0]) // 3600 * 3600 for p in plan if p["st"] in ("new", "restore") for h in (by_gid.get(p["gid"] + p["start"], {}).get("hours") or []) if isinstance(h, list) and len(h) == 3})
        hp = await self._hist_prices(need[:2000])
        now_ct = self._cost_ct(dt_util.now())
        for p in plan:
            if p["st"] not in ("new", "restore"):
                continue
            hrs = [h for h in (by_gid.get(p["gid"] + p["start"], {}).get("hours") or []) if isinstance(h, list) and len(h) == 3]
            cost = full = kwh_g = kwh_all = 0.0
            srcs: dict[str, float] = {}
            miss = 0.0
            for ts, kwh, pv in hrs:
                ts = int(ts) // 3600 * 3600
                kwh, pv = max(0.0, float(kwh)), max(0.0, float(pv))
                grid = max(0.0, kwh - pv)
                if ts in hp:
                    ct, src = hp[ts]
                    srcs[src] = srcs.get(src, 0.0) + kwh
                elif now_ct is not None:
                    ct, src = now_ct, "heute"
                    miss += kwh
                else:
                    ct, src = 0.0, "keiner"
                    miss += kwh
                cost += grid * ct / 100
                full += kwh * ct / 100
                kwh_g += grid
                kwh_all += kwh
            p["cost"], p["full"] = round(cost, 4), round(full, 4)
            p["ct"] = round(full / kwh_all * 100, 2) if kwh_all > 0 else (now_ct or 0.0)
            p["psrc"] = max(srcs, key=srcs.get) if srcs and miss < kwh_all / 2 else ("Preis von heute" if now_ct is not None else "kein Preis")

    def import_preview(self, rows: list[dict[str, Any]]) -> dict[str, Any]:
        plan = import_plan(self._st, self._import_rows(rows))
        return {"rows": plan, "ct": self._price_now(dt_util.now())}

    async def async_import_preview(self, rows: list[dict[str, Any]]) -> dict[str, Any]:
        plan = import_plan(self._st, self._import_rows(rows))
        await self._price_rows(plan, rows)
        return {"rows": plan, "ct": self._price_now(dt_util.now())}

    async def async_import(self, rows: list[dict[str, Any]], take_kwh: bool) -> dict[str, Any]:
        now = dt_util.now()
        ct = self._cost_ct(now) or 0.0
        plan = [{**r, "ct": ct} for r in import_plan(self._st, self._import_rows(rows))]
        await self._price_rows(plan, rows)
        res = import_apply(self._st, plan, take_kwh, now)
        self._st_store.async_delay_save(lambda: self._st, 2)
        self._add(f"Aus go-e importiert: {res['new']} neue Ladungen" + (f", {res['restored']} wiederhergestellt" if res.get("restored") else "") + (f", {res['fixed']} Mengen angeglichen" if res["fixed"] else "") + ".")
        return {**res, **self.stats()}

    async def async_sessions(self, act: str, starts: list[str], veh: str = "", mode: str = "list") -> dict[str, Any]:
        """Ladestatistik: mehrere Ladungen löschen oder umbuchen, alle Ladungen löschen."""
        if act == "clear":
            n = sessions_clear(self._st, "all" if mode == "all" else "list")
            self._add(f"Alle {n} Ladungen gelöscht" + (" (mit Tageswerten)." if mode == "all" else " (Tageswerte bleiben)."))
        else:
            n = sessions_bulk(self._st, act, starts, dt_util.now(), str(veh or "")[:30])
            self._add(f"{n} Ladungen gelöscht." if act == "delete" else f"{n} Ladungen dem Fahrzeug {veh} zugeordnet.")
        self._st_store.async_delay_save(lambda: self._st, 2)
        return {"n": n, **self.stats()}

    def _soc(self) -> float | None:
        return self.veh_soc(self.cur_vehicle())

    def _cap(self) -> float:
        v = self.cur_vehicle()
        return float(v["cap"]) if v and v.get("cap") else float(self.cfg["cap"])

    def _verbrauch_view(self) -> dict[str, Any] | None:
        """Gelernter Verbrauch für die Einstellungen: {"w": Mittel in Watt, "von", "bis"}; None, solange Tage fehlen."""
        f = ueblich(self.hass, dt_util.now())
        if f is None:
            return None
        d0 = dt_util.now().replace(hour=0, minute=0, second=0, microsecond=0)
        L = [f(d0 + timedelta(hours=h)) * 1000 for h in range(24)]
        return {"w": round(sum(L) / 24), "von": round(min(L)), "bis": round(max(L))}

    def _eta(self) -> tuple[float, bool]:
        """(Anteil der geladenen Energie, der im Auto ankommt, gelernt?)"""
        v = self.cur_vehicle()
        return eta(self._st, v["id"] if v else "")

    def _einphasig(self) -> bool:
        v = self.cur_vehicle()
        return bool(v and v["id"] in (self._st.get("ph1") or []))

    def _phasen_lernen(self, cur: dict[str, Any], now_ts: float) -> None:
        """Lädt ein Auto trotz drei freier Phasen zwei Minuten lang nur auf einer, merkt sich das Modul 8. Mit drei Phasen gemessen: wieder vergessen."""
        v, i, L = self.cur_vehicle(), self.info, self._st.get("ph1") or []
        if v is None or i.get("car") != CAR_CHARGING or cur.get("psm") != 2 or (i.get("power") or 0) < 1000 or i.get("phases") not in (1, 3):
            self._ph1_ts = None
        elif i["phases"] == 3:
            self._ph1_ts = None
            if v["id"] in L:
                L.remove(v["id"])
        elif v["id"] not in L:
            self._ph1_ts = self._ph1_ts or now_ts
            if now_ts - self._ph1_ts >= 120:
                self._st["ph1"] = [*L, v["id"]]
                self._add(f"{v['name']} lädt nur mit einer Phase. Modul 8 regelt jetzt auf dieser Phase mit mehr Strom.")

    async def _eigengrenze(self, cl: Any, cfg: dict[str, Any]) -> None:
        """Ladelimit auch in der go-e hinterlegen (Energiegrenze in Wh), damit es ohne Home Assistant gilt. 5 % Reserve; nach dem Abstecken wieder frei."""
        if cl.kind != "goe" or "dwo" not in self.info:
            return
        alt, soc, wh = self.info["dwo"], self._soc(), self.info.get("session_wh")
        an = cfg["selfLimit"] and self.regelt() and self.info.get("car") not in (None, CAR_IDLE)
        if not an or soc is None or wh is None or cfg["limit"] >= 100:
            neu = None
            if alt is None or not (cfg["selfLimit"] or self._dwo):
                return  # eine Grenze aus der go-e-App bleibt unangetastet
        else:
            neu = round((float(wh) + max(0.0, cfg["limit"] - soc) / 100 * cfg["cap"] * 1000 / cfg["eta"] * 1.05) / 500 + 0.5) * 500
            if alt is not None and abs(neu - alt) < 1000:
                return
        try:
            await cl.set({"dwo": neu}, self.cfg["maxA"])
            self._dwo = neu is not None
        except WallboxError as err:
            _LOGGER.debug("Wallbox: eigene Grenze nicht gesetzt: %s", err)

    def _bat_ok(self) -> bool:
        if not self.cfg["batOn"]:
            return True
        h = self._haus()
        v = soc_jetzt(h.get("energy"), h.get("soc") or self._pv_cfg().get("soc_sensor") or "", self._num)
        return v is None or v >= self.cfg["batSoc"]

    # ---- Abfahrt aus dem Kalender (v0.9 Build 4, vorher Lab „Ladeziel nach Kalender“)
    async def _cal_refresh(self) -> None:
        """Termine der nächsten 36 Stunden je Kalender holen (calendar.get_events, höchstens alle 5 Minuten)."""
        now, ts = dt_util.now(), time.time()
        for cal in {(v.get("dep") or {}).get("cal") for v in self.cfg["vehicles"]} - {"", None}:
            got = self._cal.get(cal)
            if got and ts - got[0] < 300:
                continue
            evs: list[dict[str, Any]] = []
            try:
                res = await self.hass.services.async_call("calendar", "get_events", {"entity_id": cal, "start_date_time": now.isoformat(),
                                                          "end_date_time": (now + timedelta(hours=36)).isoformat()}, blocking=True, return_response=True)
                for e in ((res or {}).get(cal) or {}).get("events") or []:
                    st, en = dt_util.parse_datetime(str(e.get("start") or "")), dt_util.parse_datetime(str(e.get("end") or ""))
                    if st is None or "T" not in str(e.get("start") or ""):
                        continue  # ganztägig: keine Uhrzeit, keine Abfahrt
                    evs.append({"summary": e.get("summary") or "", "start": dt_util.as_local(st), "end": dt_util.as_local(en) if en else None})
            except Exception as err:  # noqa: BLE001 - ohne Kalender gilt einfach der normale Plan
                st = self.hass.states.get(cal)  # Rückfall: nächster Termin aus den Attributen
                a = st.attributes if st is not None else {}
                s0, e0 = dt_util.parse_datetime(str(a.get("start_time") or "")), dt_util.parse_datetime(str(a.get("end_time") or ""))
                if s0 is not None and not a.get("all_day"):
                    tz = now.tzinfo
                    evs.append({"summary": a.get("message") or "", "start": s0.replace(tzinfo=s0.tzinfo or tz), "end": e0.replace(tzinfo=e0.tzinfo or tz) if e0 else None})
                _LOGGER.debug("Modul 8: Kalender %s: %s", cal, err)
            self._cal[cal] = (ts, evs)

    def _cal_trip(self, v: dict[str, Any] | None) -> dict[str, Any] | None:
        dp = (v or {}).get("dep") or {}
        if not dp.get("cal"):
            return None
        return cal_pick((self._cal.get(dp["cal"]) or (0, []))[1], dp, dt_util.now())

    def _eff_cfg(self, who: dict[str, Any] | None) -> dict[str, Any]:
        """Einstellungen, die gerade gelten: Modus/Limit/Abfahrt des Fahrzeugs, Lab „Ladeziel nach Kalender“, feste Phasen."""
        cfg = {**self.cfg, "cap": self._cap(), "eta": self._eta()[0]}
        if cfg["ph"] == "auto" and self._einphasig():
            cfg["ph"] = "1"  # dieses Auto nutzt nur eine Phase: dort mit vollem Strom statt auf dreien mit wenig
        if cfg["vs"] >= 4:   # „Rechtzeitig fertig“ steht am Fahrzeug. „Sonne + Netz“ und „Voll“ laden ohnehin weiter, dort zählt nur der späteste Start
            an = who is not None and who["kind"] == "vehicle" and bool((who.get("dep") or {}).get("on"))
            cfg.update(plan=an, planOn=an and who["mode"] == "pv", planStrat="mix")
        if who is not None:
            cfg = {**cfg, "mode": who["mode"], "limit": who["limit"]}
            dp = who.get("dep") or {}
            if who["kind"] == "vehicle" and dp.get("on"):  # eigene Abfahrt dieses Fahrzeugs
                cfg = {**cfg, "planSoc": dp["soc"], "planTime": dp["time"], "planDays": dp["days"]}
        v = self._vehicle(who.get("id")) if who is not None and who.get("kind") == "vehicle" else (self.cur_vehicle() if who is None else None)
        trip = self._cal_trip(v)
        if trip is not None:  # Abfahrt aus dem Kalender: gilt, wenn keine normale Abfahrt früher kommt
            now = dt_util.now()
            reg = deadline(now, cfg["planTime"]) if cfg["planOn"] or cfg["plan"] else None
            if reg is not None and not day_ok(cfg["planDays"], reg):
                reg = None
            if reg is None or trip["at"] <= reg:
                at = trip["at"].isoformat(timespec="minutes")
                cfg = {**cfg, "planOn": True, "planSoc": trip["soc"], "planTime": trip["at"].strftime("%H:%M"), "planAt": at, "planDays": "all",
                       "planCal": {"msg": trip["msg"], "start": trip["start"].isoformat(timespec="minutes"), "at": at}}
                key = f"{trip['msg']}|{at}"
                if key != self._cal_said:
                    self._cal_said = key
                    self._add(f"Abfahrt aus dem Kalender: „{trip['msg'] or 'Termin'}“, losfahren {trip['at'].strftime('%d.%m. %H:%M')} Uhr, Ziel {trip['soc']} %.")
        profil = getattr(self.hass.data.get(DOMAIN, {}).get("kern"), "profil", None)
        if profil is not None:  # next2 N8: Haus-Profil (Sparen, Urlaub, Gäste) liegt über den Einstellungen
            cfg = profil.ev(cfg, bool(who and who.get("kind") == "guest"))
        if self._once is not None:  # einmalige Abfahrt aus einem Befehl: gilt vor Kalender und fester Abfahrt, bis sie vorbei ist
            if not einmal_gueltig(self._once, dt_util.now()):
                self._once = None
            else:
                at = self._once["at"]
                cfg = {**cfg, "planOn": True, "planSoc": self._once["soc"], "planTime": datetime.fromisoformat(at).strftime("%H:%M"), "planAt": at, "planDays": "all", "planOnce": dict(self._once)}
        w = cfg["wbx"]
        if (w["kind"] == "ha" and not w["ent"].get("phase")) or w["kind"] == "keba":
            cfg = {**cfg, "ph": "1" if w["ph"] == 1 else "3"}  # diese Wallbox kann die Phasen nicht umschalten
        return cfg

    # ---- Takt
    async def _migrate(self) -> None:
        """Schema 2: Sensoren und Aussehen je Fahrzeug. Läuft einmal, sobald die Moduleinstellungen geladen sind.
        Schema 3: Lab „Ladeziel nach Kalender“ wird zur Abfahrt aus dem Kalender an den Fahrzeugen."""
        if self.cfg.get("vs", 1) < 2:
            wm = self.hass.data.get(DOMAIN, {}).get("wasser")
            if wm is None or not getattr(wm, "modules", None):
                return
            self.cfg, txt = migrate_v2(self.cfg, wm.modules.get("ev"))
            await self._store.async_save(self.cfg)
            if txt:
                self._add(txt + ".")
                _LOGGER.info("Modul 8: %s", txt)
        if self.cfg.get("vs", 1) < 3:
            if self.hass.data.get(DOMAIN, {}).get("layout") is None:
                return  # Einstellungen noch nicht geladen
            from .labs import labs_cfg  # noqa: PLC0415
            lc = labs_cfg(self.hass)
            on, lv = "lk" in (lc.get("on") or []), lc.get("cfg") or {}
            cal = lv.get("lk_cal") if isinstance(lv.get("lk_cal"), str) else ""
            vs = [dict(v) for v in self.cfg["vehicles"]]
            moved = on and cal.startswith("calendar.") and vs and not any((v.get("dep") or {}).get("cal") for v in vs)
            if moved:
                for v in vs:
                    v["dep"] = {**(v.get("dep") or {}), "cal": cal, "calSoc": lv.get("lk_hi", 90), "calDur": lv.get("lk_dur", 2), "calLead": 30}
            self.cfg = clean_wb({**self.cfg, "vehicles": vs, "vs": 3})
            await self._store.async_save(self.cfg)
            if moved:
                self._add("Lab „Ladeziel nach Kalender“ übernommen: Abfahrt aus dem Kalender an den Fahrzeugen.")
        if self.cfg.get("vs", 1) == 3:
            alt = self.cfg
            self.cfg, txt = migrate_v4(alt)
            self.cfg["alarm"] = alt.get("alarm")
            merke(self.hass, "wallbox", alt, self.cfg)
            await self._store.async_save(self.cfg)
            if txt:
                self._add(txt + ".")

    async def _tick(self, _now: Any) -> None:
        if self._busy:
            return
        self._busy = True
        try:
            if self.cfg.get("vs", 1) < SCHEMA:
                await self._migrate()
            await self._run()
            if sonne:
                sonne.melden(self.hass, "auto", self._sonne_last())
            self._prot("takt")
        finally:
            self._busy = False

    def _prot(self, was: str) -> None:
        """next2 N7: Entscheidungs-Protokoll; darf die Regelung nie stören und fehlt ohne Kern."""
        if self.hass.data.get(DOMAIN, {}).get("kern") is None:
            return
        try:
            from . import wallbox_protokoll  # noqa: PLC0415

            getattr(wallbox_protokoll, was)(self)
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Wallbox: Protokoll (%s) fehlgeschlagen", was, exc_info=True)

    async def _run(self) -> None:
        cfg = self.cfg
        an = self.regelt()
        if self._regelte is not None and an != self._regelte and cfg["enabled"]:   # nur das Modul wurde umgeschaltet
            self._hold_until = 0.0
            self._add("Modul 8 eingeschaltet, die Laderegelung läuft wieder." if an else "Modul 8 ausgeschaltet, die Laderegelung ruht.")
            if not an:
                self._quick, self._pend, self._restore = None, None, True
            else:
                self._restore = False
        self._regelte = an
        if any((v.get("dep") or {}).get("cal") for v in cfg["vehicles"]):
            await self._cal_refresh()
        if not wbx_ready(cfg):
            self.ok, self.info = False, {}
            return
        if self._skip > 0:
            self._skip -= 1
            return
        cl = self._adapter()
        try:
            rd = await cl.read()
        except WallboxError as err:
            if self.ok or not self.err:
                self._add(f"Wallbox nicht erreichbar: {err}", "err")
            self.ok, self.err = False, str(err)
            self._fail += 1
            self._skip = 2 if self._fail >= 30 else 0  # nach 5 Minuten Funkstille nur noch alle 30 Sekunden fragen
            if self._fail >= 6 and not self._n["off"]:
                self._n["off"] = True
                await self._notify("off", "Wallbox nicht erreichbar", f"Die Wallbox antwortet seit einer Minute nicht: {err}")
            return
        self._fail, self._skip = 0, 0
        self._n["off"] = False
        self.ok, self.err = True, ""
        self.guard = None
        self.info = rd["info"]
        self._count(st_car=self.info["car"])
        await self._events(time.time())
        self._quick_check(self.info["car"], time.time())
        if self._restore:
            self._restore = False
            await self._apply(cl, {"frc": 0}, "Regelung aus: Die Wallbox ist wieder auf „neutral“.")
            return
        if self._who_set:  # Auswahl von Hand: darf vor dem Anstecken gesetzt werden und endet mit dem Abstecken
            if self.info.get("car") not in (None, CAR_IDLE):
                self._who_seen = True
            elif self._who_seen:
                self._who_set, self._who_seen = None, False
        if self._lock_free:  # endet mit dem Abstecken
            if self.info.get("car") not in (None, CAR_IDLE):
                self._lock_seen = True
            elif self._lock_seen:
                self._lock_free, self._lock_seen = False, False
        self._lock_warn = ""
        if not an:
            self.want = {}
            self.who = self._who_override(cfg) or resolve_who(cfg, self._card)
            return
        if not self.info.get("ctrl", True):
            self.want = {"state": "anzeige", "reason": "Diese Wallbox hat keine Schalter-Entität. Strom & Wärme zeigt nur an und regelt nicht."}
            return
        now_ts = time.time()
        cur = dict(rd["cur"])
        if self.cfg["alarm"]:  # geht allem anderen vor, auch Einstellungen von Hand und „Voll“
            await self._rauch_stopp(cl, cur, now_ts)
            return
        # Fahrzeug an der Karte erkennen (trx = Kartennummer, 0 = ohne Karte, leer = keine Ladung)
        trx, car = self.info.get("trx"), self.info["car"]
        if trx is not None and trx >= 1:
            if self._card != trx:
                self._add(f"Karte {trx} erkannt.")
            self._card = trx
        if car == CAR_IDLE and (self._card is not None or cur.get("frc") == 2) and cfg["reset"]:
            self._card = None
            self.who = None
            self._mem.update(above_since=None, below_since=None)
            await self._eigengrenze(cl, self._eff_cfg(None))
            if cur.get("frc") != 0:
                await self._apply(cl, {"frc": 0}, "Abgesteckt: Die Wallbox ist wieder auf „neutral“.")
            return
        who = self._who_override(cfg) or resolve_who(cfg, self._card)
        self.who = who
        if who and who.get("kind") == "vehicle":
            self._last_veh = who.get("id") or ""
        if cfg["lock"] and who is None and cl.rfid:
            # „Nur mit Karte“ wirkt nur, wenn die Wallbox selbst eine Karte verlangt. Ist die Kartenpflicht in der go-e-App aus
            # (acs = 0) oder lädt das Auto schon ohne Karte (trx = 0), würde die Wallbox sonst ungeregelt bis 100 % laden.
            # Dann wird wie ohne „Nur mit Karte“ geregelt: Fahrzeug „ohne Karte“ mit seinem Ladelimit.
            acs, open_tx = self.info.get("acs"), car == CAR_CHARGING and trx == 0
            if acs == 0 or open_tx:
                who = resolve_who({**cfg, "lock": False}, None)
                self.who = who
                self.lock_open = True
                if not self._lock_said:
                    self._lock_said = True
                    self._add(("Kartenpflicht in der go-e-App ist aus" if acs == 0 else "Das Auto lädt ohne Karte")
                              + f": Es wird trotzdem geregelt{' wie „' + who['name'] + '“' if who else ''}, damit das Ladelimit gilt.")
            else:
                self.lock_open = False
                self.want = {"state": "gesperrt", "reason": "Wartet auf eine Karte. Die Wallbox lädt erst, wenn eine Karte angelegt wird."}
                return
        else:
            self.lock_open, self._lock_said = False, False
        if self._plug_new and who is not None:  # Build 10: Modus beim Anstecken, sobald klar ist, wer lädt
            who = await self._plug_apply(who)
            self.who = who
        self._phasen_lernen(cur, now_ts)
        cfg = self._eff_cfg(who)
        await self._eigengrenze(cl, cfg)
        # Jemand hat von Hand umgestellt: nicht dagegen regeln
        pending = self._pend_check(cur, cl.kind, now_ts)
        if not pending and now_ts >= self._calm_until and manual_change(self._last_set, cur, cl.kind, self._set_ts, now_ts):
            self._hold_until = now_ts + EXTERN_HOLD_S
            self._hand_ts = now_ts
            self._last_set = {}
            self._hand = None
            if cl.kind == "keba":
                self._ext = [t for t in self._ext if now_ts - t < 86400] + [now_ts]
                if len(self._ext) == 1:
                    self._n["ext"] = False
                self._add("KEBA: Freigabe oder Ladestrom wurde von außen geändert. Steuert noch ein anderes System die Wallbox "
                          "(z. B. SolarEdge-App, evcc, HA-Automation)? Die Regelung pausiert 30 Minuten, Ladelimit und Schutz gelten weiter.")
                if len(self._ext) >= 3 and not self._n.get("ext"):
                    self._n["ext"] = True
                    await self._notify("off", "Zweite Steuerung an der Wallbox?",
                                       "Die KEBA wurde heute dreimal von außen umgestellt. Zwei Systeme geben ihr gegensätzliche Befehle. "
                                       "Bitte nur ein System die Wallbox steuern lassen.")
            else:
                self._add("Wallbox von Hand umgestellt: Die Regelung pausiert 30 Minuten, Ladelimit und Schutz gelten weiter.")
        if now_ts < self._hold_until:
            await self._hand_schutz(cl, cfg, cur, pending)
            return
        self._hand = None
        wb_w = self.info["power"] or 0.0
        if self._eingriff == "pause" and car != CAR_IDLE:  # next2 N7: Start zurückgenommen
            self._mem.update(above_since=None, below_since=None)
            self.want = {"frc": 1, "amp": cfg["minA"], "psm": 2, "state": "zurueck", "surplus_w": self.surplus(wb_w),
                         "reason": "Laden zurückgenommen: pausiert, bis das Auto abgesteckt wird oder „Wieder automatisch“ gewählt ist."}
            if who is not None:
                self.want["who"] = who
            cmd = commands(self.want, cur)
            if cmd:
                await self._apply(cl, cmd, self.want["reason"])
            return
        plan_txt = ""
        self._plan_late = False
        q = self._quick
        if q:  # Schnellstart: einmalig, ohne Modus und Planung zu ändern
            cfg = {**cfg, "mode": "pv" if q["k"] == "sun" else "now", "plan": False, "priceOn": False}
        price = self._price_now(dt_util.now())
        lst = price_lock(cfg, price, self._lock_free)
        planned = broke = False
        if cfg["planOn"] and not q and not (who is not None and who["mode"] == "off"):
            pm = await self._plan_now(cfg, dt_util.now())
            if pm is not None:
                planned = True
                warn = self._lock_reach(cfg, dt_util.now())
                if pm["mode"] is None and self._eingriff == "weiter":
                    pm = {**pm, "mode": "pv"}  # next2 N7: Pause zurückgenommen – nicht auf das Ladefenster warten
                if pm["mode"] is None:
                    self._mem.update(above_since=None, below_since=None)
                    self.want = {"frc": 1, "amp": cfg["minA"], "psm": 2, "state": pm["state"], "reason": pm["reason"], "surplus_w": self.surplus(wb_w)}
                    self._lock_view(cfg, lst, price, warn)
                    if who is not None:
                        self.want["who"] = who
                    cmd = commands(self.want, cur)
                    if cmd:
                        await self._apply(cl, cmd, pm["reason"])
                    return
                cfg = {**cfg, "mode": pm["mode"]}
                plan_txt = pm["reason"] + " "
                self._plan_late = bool(pm.get("late"))
                if lst == "locked":
                    if cfg["priceLockPlan"]:
                        broke = True
                    elif pm["mode"] != "pv":
                        cfg = {**cfg, "mode": "pv"}
                        plan_txt = "Ladeplan: Wegen der Preissperre nur mit Sonne. "
                        self._plan_late = False
                    cfg = {**cfg, "plan": False}  # die Planung ersetzt die Standard-Abfahrt
        user_full = cfg["mode"] == "now" and not planned  # „Voll“ und Schnellstart wählt man bewusst: nie gesperrt
        locked = lst == "locked" and not user_full and not broke
        inp = {
            "car": self.info["car"], "surplus_w": self._ruhig(self.surplus(wb_w), now_ts), "soc": self._soc(), "bat_ok": self._bat_ok(),
            "price_ct": price, "cur_ph": {1: 1, 2: 3}.get(cur.get("psm")) or self.info["phases"], "locked": locked,
            "ruhig": True, "amp_now": cur.get("amp") if cur.get("frc") == 2 and not locked else None,
        }
        self.want = decide(cfg, inp, self._mem, now_ts, dt_util.now())
        if self._eingriff == "weiter":  # next2 N7: Pause zurückgenommen – kleinster Strom, bis Ziel oder abgesteckt
            if self.want["state"] in ("limit", "fertig"):
                self._prot("beenden")
            elif self.want["frc"] == 1 and self.want["state"] != "aus":
                eine = cfg["ph"] != "3"
                self.want.update(frc=2, amp=cfg["minA"], psm=1 if eine else 2, ph=1 if eine else 3, state="zurueck",
                                 reason=f"Pause zurückgenommen: lädt mit kleinstem Strom ({cfg['minA']} A) weiter, bis das Auto abgesteckt wird oder das Ziel erreicht ist.")
                plan_txt = ""
        warn = self._lock_reach(cfg, dt_util.now()) if planned else ""
        if self.want.pop("lock_due", False) and not planned:
            warn = f"Ziel von {cfg['planSoc']} % bis {cfg['planTime']} Uhr wird eventuell nicht erreicht."
            self._lock_warn = warn
        if lst == "locked" and user_full:
            lst = "over"
        elif broke:
            lst = "plan"
        self._lock_view(cfg, lst, price, warn)
        if plan_txt:
            self.want["reason"] = plan_txt + self.want["reason"]
        if who is not None:
            self.want["who"] = who
        self.want["surplus_w"] = inp["surplus_w"]
        if self.want.get("pause"):
            self.info["car_text"] = "kurze Pause"  # go-e meldet „fertig“, das Auto startet aber gleich wieder
        self._guard(cfg, wb_w)
        self._dim()
        self._cap_want(cl)
        if q:
            self.want["quick"] = q["k"]
        cmd = commands(self.want, cur)
        if cmd:
            if "psm" in cmd:
                self._mem["ph_change_ts"] = now_ts
                self._mem["ph_set"] = 1 if cmd["psm"] == 1 else 3
            await self._apply(cl, cmd, self.want["reason"])

    def _sonne_last(self) -> float:
        """Watt, die das Auto gerade wegen der Sonne zieht. „Voll“, Ladeplan und günstiger Strom machen keinen Platz."""
        i = self.info if self.ok else {}
        return float(i.get("power") or 0.0) if i.get("car") == CAR_CHARGING and (self.want or {}).get("state") == "pv" else 0.0

    def _count(self, st_car: int | None) -> None:
        """Ladestatistik: Energie dieses Taktes auf Sonne und Netz aufteilen und mit dem aktuellen Preis bewerten."""
        now, ts = dt_util.now(), time.time()
        dt = min(ts - self._last_ts, 60.0) if self._last_ts else 0.0
        self._last_ts = ts
        charging = st_car == CAR_CHARGING
        power = (self.info.get("power") or 0.0) if charging else 0.0
        trx = self.info.get("trx")
        w = self._who_override(self.cfg) or resolve_who(self.cfg, trx if isinstance(trx, int) and trx >= 1 else self._card)
        veh = w["name"] if w else "Unbekannt"
        card = next((c["n"] for c in self.info.get("cards") or [] if w and c["i"] == w.get("card")), "") if w and w.get("card") else ""
        cv = self.cur_vehicle()
        w = self.cfg["wbx"]  # Stecker nur verlässlich, wenn die Wallbox ihn meldet (go-e immer, andere mit Status- oder Stecker-Entität)
        sure = self.ok and st_car is not None and (w["kind"] != "ha" or bool(w["ent"].get("plug") or w["ent"].get("status")))
        if (x := self._zaehler(ts)) is not None:   # Funkstille: Der Zähler der Wallbox weiß, wie viel geladen wurde
            sek, avg, ab = x
            if not self._st.get("open"):
                session_tick(self._st, dt_util.as_local(dt_util.utc_from_timestamp(ab)), True, max(avg, 201.0), None, self._odo())
            s = self.sun_for_stats(power)
            add_energy(self._st, now, sek, avg, s, self._cost_ct(now), veh, card, self._akku_fuer_stats(power, s), self._feed_ct())
            self._add(f"{sek / 60:.0f} Min. ohne Verbindung: {f'{avg * sek / 3.6e6:.1f}'.replace('.', ',')} kWh laut Zähler der Wallbox nachgetragen.")
            dt = 0.0
        if cv and charging:
            eta_note(self._st, cv["id"], self._num(cv["ent"].get("soc") or ""), self._cap())
        merk = (self._st.get("open") or {}).get("eta")
        done = session_tick(self._st, now, charging, power, (st_car != CAR_IDLE) if sure else None, self._odo())
        if done:
            eta_learn(self._st, merk)
            self._fire_done(done)
        add_km(self._st, now, self._odo(), cv["id"] if cv else "", cv["name"] if cv else "")
        gm = self.hass.data.get(DOMAIN, {}).get("general")
        if gm is not None and dt > 0:
            try:
                add_temp(self._st, now, gm.outdoor()[0], dt)
            except Exception:  # noqa: BLE001 - die Temperatur ist nur für die Statistik
                pass
        if charging and power > 0 and dt > 0:
            s = self.sun_for_stats(power)
            add_energy(self._st, now, dt, power, s, self._cost_ct(now), veh, card, self._akku_fuer_stats(power, s), self._feed_ct())  # Sonne = Überschuss, höchstens die Solarleistung
            if cv and not cv["ent"].get("soc"):
                est_add(self._st, cv["id"], power * dt / 3.6e6, self._cap())
            elif cv and cv["id"] in self._soc_trk:  # Build 10: für den Fall, dass der Ladestand-Sensor veraltet
                self._soc_trk[cv["id"]]["kwh"] += power * dt / 3.6e6
        day = now.date().isoformat()
        if day != self._st_day:
            self._st_day = day
            prune(self._st, now.date())
        self._stats_sichern(ts, charging, bool(done))

    def _zaehler(self, ts: float) -> tuple[float, float, float] | None:
        """(Sekunden, mittlere Watt, Beginn) einer Lücke ohne Verbindung, wenn der Zähler der Wallbox weitergelaufen ist. Sonst None."""
        tot, alt = self.info.get("total_wh"), self._st.get("zt")
        if not isinstance(tot, (int, float)) or tot <= 0:
            return None
        self._st["zt"] = {"wh": float(tot), "ts": ts}
        if not alt:
            return None
        sek, wh = ts - alt["ts"], tot - alt["wh"]
        return (sek, wh / sek * 3600, alt["ts"]) if 60 < sek <= 86400 and 50 <= wh <= sek / 3600 * 25000 else None

    def _stats_sichern(self, ts: float, charging: bool, done: bool) -> None:
        """Ladestatistik regelmäßig schreiben. Ein vorgemerktes Speichern wird nicht jeden Takt neu verschoben –
        sonst käme es im Betrieb nie dran, und nach einem Stromausfall fehlten die Ladungen seit dem letzten Start."""
        if done or (self._st_chg and not charging):
            self._st_store.async_delay_save(lambda: self._st, 1)
            self._st_due = ts + SAVE_LOAD_S
        elif ts >= self._st_due or (charging and not self._st_chg):
            self._st_store.async_delay_save(lambda: self._st, SAVE_DELAY_S)
            self._st_due = ts + (SAVE_LOAD_S if charging else SAVE_IDLE_S)
        self._st_chg = charging

    def _fire_done(self, ses: dict[str, Any]) -> None:
        """B9: Ereignis „Ladung beendet“ für eigene Automationen (kWh, Sonne, Kosten, Fahrzeug, Karte)."""
        kwh = ses.get("kwh") or 0.0
        self.hass.bus.async_fire(EVENT_DONE, {"fahrzeug": ses.get("veh"), "karte": ses.get("card") or None, "kwh": round(kwh, 2), "sonne_kwh": round(ses.get("pv") or 0.0, 2),
                                              "sonnenanteil": round((ses.get("pv") or 0.0) / kwh * 100) if kwh > 0 else 0, "kosten_eur": round(ses.get("cost") or 0.0, 2),
                                              "minuten": round(ses.get("min") or 0.0), "start": ses.get("start")})

    def ev_values(self) -> dict[str, Any]:
        """B9: Werte für die Sensoren von Modul 8 (Ladestand, fertig um, nächster Ladestart, Sonne jetzt)."""
        v = self.cur_vehicle()
        soc = self._soc()
        i, w = self.info or {}, self.want or {}
        pw = (i.get("power") or 0.0) if i.get("car") == CAR_CHARGING else 0.0
        cfg = self._eff_cfg(self.who)
        goal = cfg["planSoc"] if cfg["planOn"] or cfg["plan"] else cfg["limit"]
        goal = min(goal, cfg["limit"])
        need = max(0.0, (goal - soc) / 100 * self._cap()) / cfg["eta"] if soc is not None else None
        done = dt_util.now() + timedelta(hours=need / (pw / 1000)) if need and pw > 500 else None
        nxt = None
        if cfg["planOn"] and self._slots:
            pv = self.plan_view()
            st = [self._slots[x["s"]]["t"] for x in pv.get("wins") or [] if x["s"] < len(self._slots)]
            nxt = next((t for t in st if t > dt_util.now()), None)
        sun = round(min(100.0, max(0.0, (w.get("surplus_w") or 0.0) / pw * 100))) if pw > 0 and w.get("surplus_w") is not None else None
        return {"ok": self.configured() or bool(v), "soc": soc, "est": self.veh_est(v) is not None, "veh": v["name"] if v else None, "goal": goal, "need": round(need, 1) if need is not None else None,
                "done": done, "next": nxt, "sun": sun, "power": round(pw / 1000, 2), "state": w.get("state"), **self.meter_values()}

    def meter_values(self) -> dict[str, Any]:
        """Messwerte der Wallbox selbst (Ladeleistung, Energie dieser Ladung, Zählerstand, Stecker) – für eigene Dashboards,
        das Energie-Dashboard und Automationen. Gilt für go-e, KEBA direkt und Wallboxen über Home Assistant."""
        i = self.info if self.ok else {}
        car = i.get("car")
        kp = i.get("plug")  # nur KEBA: 0 frei, 1/3 Kabel nur an der Wallbox, 5/7 Auto angesteckt
        plug = (car in (CAR_CHARGING, CAR_WAIT, CAR_DONE)) if car in (CAR_IDLE, CAR_CHARGING, CAR_WAIT, CAR_DONE) else (kp >= 5 if isinstance(kp, int) else None)
        pw, se, to = i.get("power"), i.get("session_wh"), i.get("total_wh")
        return {"m_power": round(max(float(pw), 0.0)) if pw is not None else None,
                "m_session": round(float(se) / 1000, 3) if se is not None else None,
                "m_total": round(float(to) / 1000, 3) if to is not None and float(to) > 0 else None,
                "m_plug": plug, "m_car": i.get("car_text"), "m_ok": bool(self.ok)}

    def stats(self) -> dict[str, Any]:
        return {**stats_view(self._st), "odoset": dict(self._st.get("odoset") or {}), "odos": {k: round(v, 1) for k, v in (self._st.get("odos") or {}).items()}}

    # ---- Planung nach Preis und PV-Prognose
    async def _pv_forecast(self, now: Any) -> tuple[dict[Any, float], dict[str, Any], str]:
        """Überschuss-kW je Stunde aus Forecast.Solar (Aktion forecast_solar.get_forecast) oder aus einem eigenen Sensor."""
        fest, gelernt = self.cfg["baseW"] / 1000, ueblich(self.hass, now) if self.cfg["baseAuto"] else None
        base_kw = gelernt or fest
        info: dict[str, Any] = {"found": False}
        wh: dict[Any, float] = {}
        src = self.cfg["pvSrc"]
        if src in ("auto", "m16"):
            sm = self.hass.data.get(DOMAIN, {}).get("solar")
            m16 = dict(getattr(sm, "_wh", {}) or {}) if sm is not None and sm.active() else {}
            if m16:
                v = sm.values()
                info = {"found": True, "m16": True, "sites": [{"name": re.sub(r"[<>\"'&]", "", str(n))[:30], "kwp": 0.0} for n in (v.get("sites") or [])],
                        "today": v.get("today"), "tomorrow": v.get("tomorrow"), "corr": v.get("corr")}
                return pv_from_wh(m16, base_kw, now.tzinfo), info, "Modul 16 · Solar-Prognose"
            if src == "m16":
                return {}, {"found": False, "m16": True}, "Modul 16 · Solar-Prognose (keine Daten)"
            src = "forecast"  # Rückfall: Forecast.Solar direkt
        if src == "forecast":
            entries = self.hass.config_entries.async_entries("forecast_solar")
            sites = []
            for e in entries:
                try:
                    resp = await self.hass.services.async_call(
                        "forecast_solar", "get_forecast", {"config_entry": e.entry_id, "resolution": "hourly"}, blocking=True, return_response=True)
                except Exception as err:  # Dienst fehlt (ältere HA-Version) oder Abruf begrenzt
                    _LOGGER.debug("Forecast.Solar: %s", err)
                    continue
                if isinstance(resp, dict) and "wh_period" not in resp and len(resp) == 1:
                    resp = next(iter(resp.values()))
                part = (resp or {}).get("wh_period") if isinstance(resp, dict) else None
                if not isinstance(part, dict):
                    continue
                for k, v in part.items():
                    wh[k] = wh.get(k, 0.0) + float(v or 0)
                kwp = None
                try:
                    kwp = float((e.options or {}).get("modules_power") or (e.options or {}).get("modules power") or 0) / 1000 or None
                except (TypeError, ValueError):
                    kwp = None
                sites.append({"name": re.sub(r"[<>\"'&]", "", str(e.title or "Anlage"))[:30], "kwp": kwp or 0.0})
            if sites:
                def day_kwh(d: Any) -> float:
                    tot = 0.0
                    for k, v in wh.items():
                        try:
                            t = k if hasattr(k, "date") else datetime.fromisoformat(str(k))
                            if t.astimezone(now.tzinfo).date() == d:
                                tot += v
                        except ValueError:
                            continue
                    return round(tot / 1000, 1)
                info = {"found": True, "sites": sites, "today": day_kwh(now.date()), "tomorrow": day_kwh(now.date() + timedelta(days=1))}
            label = "Forecast.Solar"
        else:
            ent = self._pv_cfg().get("forecast_sensor")
            st = self.hass.states.get(ent) if ent else None
            part = st.attributes.get("wh_period") if st is not None else None
            if isinstance(part, dict):
                wh = {k: float(v or 0) for k, v in part.items()}
            label = str(ent or "–")
        return pv_from_wh(wh, base_kw, now.tzinfo), info, label

    async def _price_list(self, now: Any) -> tuple[list[dict[str, Any]], str, str]:
        """Preise je Stunde oder Viertelstunde: (Liste, Quelle, Auflösung h/q/lvl)."""
        tm = self._m14()
        if tm is not None and (rows := tm.kern_verlauf_fein(48)):
            return ([{"start": dt_util.as_local(dt_util.utc_from_timestamp(x["s"])), "ct": x["ct"], "level": None} for x in rows], f"Modul 14 · {tm.src_name}",
                    "q" if any(x["d"] == 900 for x in rows) else "h")
        an = self._use_direkt()
        if an is not None:
            tb = an[1]
            d = await tb.async_prices()
            if d and d.get("prices"):
                return d["prices"], an[0] + (f" · {tb.view()['home']}" if tb.view().get("home") else ""), tb.res
        pvc = self._pv_cfg()
        ent = pvc.get("price_sensor")
        st = self.hass.states.get(ent) if ent else None
        if st is not None:
            lst = prices_from_attr(dict(st.attributes))
            if lst:
                return lst, str(ent), "h"
        return [], str(ent or "–"), "h"

    async def forecast(self, force: bool = False) -> dict[str, Any]:
        """Vorhersage und Plan für die Oberfläche und die Steuerung (Zwischenspeicher: 2 Minuten)."""
        ts = time.time()
        if self._fc and not force and ts - self._fc[0] < 120:
            return {**self._fc[1], "plan": self.plan_view()}
        now = dt_util.now()
        pv, fs, pv_label = await self._pv_forecast(now)
        prices, price_src, res = await self._price_list(now)
        slot_min = 15 if res == "q" else 60
        flat = self._price_now(now)
        slots = build_slots(now, pv, prices, slot_min, flat_ct=flat)
        out: dict[str, Any] = {
            "hours": [{"t": x["t"].isoformat(timespec="minutes"), "pv": x["pv"], "price": x["price"] if x["price"] is not None else 0.0, "level": x["level"]} for x in slots],
            "slot_min": slot_min, "price_src": price_src, "pv_src": pv_label, "fs": fs, "has_price": any(x["price"] is not None for x in slots),
            "has_pv": any(x["pv"] > 0 for x in slots),
        }
        self._fc = (ts, out)
        self._slots = slots
        self._slot_res = res
        return {**out, "plan": self.plan_view()}

    def plan_view(self) -> dict[str, Any]:
        """B1: Der Plan, den die Regelung wirklich nutzt – für die Oberfläche (keine zweite Rechnung im Browser)."""
        now = dt_util.now()
        who = self.who if self.who is not None else resolve_who(self.cfg, self._card)
        cfg = self._eff_cfg(who)
        v = self.cur_vehicle()
        own = bool(who and who.get("kind") == "vehicle" and (who.get("dep") or {}).get("on"))
        base = {"veh": v["name"] if v else "", "vid": v["id"] if v else "", "own": own, "est": self.veh_est(v) is not None, "target": cfg["planSoc"], "until": cfg["planTime"],
                "days": cfg["planDays"], "strat": cfg["planStrat"], "cap": cfg["cap"], "cal": cfg.get("planCal"), "once": cfg.get("planOnce")}
        soc = self._soc()
        if soc is None:
            return {"ok": False, "why": "soc", **base}
        if not self._slots:
            return {"ok": False, "why": "fc", **base, "soc": soc}
        o = self._plan_opts(cfg, soc, self._slot_res)
        R = plan_calc(self._slots, now, o)
        pm = plan_mode(self._slots, R, now, o)
        wins: list[dict[str, Any]] = []
        for i in sorted(R["sel"]):
            e, sl = R["sel"][i], self._slots[i]
            kw = e / sl["h"]
            share = min(1.0, sl["pv"] / kw) if kw > 0 else 0.0
            if wins and wins[-1]["e"] == i:
                w = wins[-1]
                w["e"], w["kwh"], w["pv"], w["cost"] = i + 1, w["kwh"] + e, w["pv"] + e * share, w["cost"] + e * (1 - share) * (sl["price"] or 0) / 100
            else:
                wins.append({"s": i, "e": i + 1, "kwh": e, "pv": e * share, "cost": e * (1 - share) * (sl["price"] or 0) / 100})
        r2 = lambda x: round(x, 3)  # noqa: E731
        return {
            "ok": True, **base, "soc": soc, "pmax": o["pmax"], "need": r2(R["need"]), "left": r2(R["left"]),
            "deadline": R["deadline"].isoformat(timespec="minutes"), "day_ok": day_ok(cfg["planDays"], R["deadline"]),
            "sel": {str(i): r2(e) for i, e in R["sel"].items()}, "plan": {k: r2(x) for k, x in R["plan"].items()}, "imm": {k: r2(x) for k, x in R["imm"].items()},
            "wins": [{"s": w["s"], "e": w["e"], "kwh": r2(w["kwh"]), "share": round(w["pv"] / w["kwh"] * 100) if w["kwh"] > 0 else 0, "cost": r2(w["cost"])} for w in wins],
            "now": {"mode": pm["mode"], "state": pm["state"], "reason": pm["reason"]},
        }

    def _plan_opts(self, cfg: dict[str, Any], soc: float, res: str) -> dict[str, Any]:
        ph = 1 if cfg["ph"] == "1" else 3
        lock = cfg["priceLockMax"] if cfg["priceLock"] and not cfg["priceLockPlan"] and not self._lock_free else None
        return {"lock": lock, "strat": cfg["planStrat"], "target": cfg["planSoc"], "soc": soc, "cap": cfg["cap"], "until": cfg.get("planAt") or cfg["planTime"],
                "pmax": round(cfg["maxA"] * VOLT * ph / 1000, 2), "minkw": max(1.4, cfg["startW"] / 1000), "rank": "level" if res == "lvl" else "price", "eta": cfg.get("eta") or 1.0, "feed": self._feed_ct() or 0.0}

    async def _plan_now(self, cfg: dict[str, Any], now: Any) -> dict[str, Any] | None:
        """Planung für jetzt. None = nicht planbar (zum Beispiel Ladestand unbekannt) – dann gilt der normale Modus."""
        soc = self._soc()
        if soc is None:
            return None
        if not day_ok(cfg["planDays"], deadline(now, cfg.get("planAt") or cfg["planTime"])):
            return None  # an diesem Tag ist keine Abfahrt geplant
        await self.forecast()
        slots = self._slots
        if not slots:
            return None
        o = self._plan_opts(cfg, soc, self._slot_res)
        R = plan_calc(slots, now, o)
        hp = getattr(self.hass.data.get(DOMAIN, {}).get("kern"), "hausplan", None)
        try:
            zeiten = hp.auto() if hp is not None else None
        except Exception:  # noqa: BLE001 - im Zweifel der eigene Ladeplan
            zeiten = None
        if zeiten:
            R = nach_hausplan(slots, R, zeiten, o)   # next2 N10: der Hausplan gibt die Zeit vor, das Ziel zur Abfahrt geht vor
        return plan_mode(slots, R, now, o)

    async def vorschau(self) -> dict[str, Any] | None:
        """Was das angesteckte Auto als Nächstes lädt, für die Zeitleiste von Modul 13. None ohne geregelte Wallbox.
        {"steckt", "laedt", "name", "art": plan | h1 | goal | sun | off | pv | minpv | now | fertig, "fenster": [{"s", "e", "kwh"}], "abfahrt", "ziel", "geschaetzt"}"""
        if not self.configured() or not self.regelt() or not self.ok:
            return None
        car, now = (self.info or {}).get("car"), dt_util.now()
        if car in (None, CAR_IDLE):
            return {"steckt": False}
        cfg, v, q, soc = self._eff_cfg(self.who), self.cur_vehicle(), self._quick, self._soc()
        out: dict[str, Any] = {"steckt": True, "laedt": car == CAR_CHARGING, "name": v["name"] if v else "Auto", "art": "off", "fenster": [], "abfahrt": None, "ziel": None, "geschaetzt": False}
        if (self.want or {}).get("state") in ("limit", "fertig", "gesperrt", "rauch"):
            return {**out, "art": "fertig"}
        await self.forecast()
        if not self._slots:
            return out
        o = self._plan_opts(cfg, soc if soc is not None else 0.0, self._slot_res)
        if cfg["planOn"] and not q and soc is not None and cfg["mode"] != "off" and day_ok(cfg["planDays"], deadline(now, cfg.get("planAt") or cfg["planTime"])):
            R = plan_calc(self._slots, now, o)
            try:
                zeiten = self.hass.data[DOMAIN]["kern"].hausplan.auto()
            except Exception:  # noqa: BLE001 - ohne Hausplan der eigene Ladeplan
                zeiten = None
            if zeiten:
                R = nach_hausplan(self._slots, R, zeiten, o)
            F = fenster_aus(self._slots, R["sel"], now)
            if R["left"] > 0.05 and o["pmax"] > 0:   # die Notladung vor der Abfahrt
                F.append({"s": max(now.timestamp(), R["deadline"].timestamp() - R["left"] / o["pmax"] * 3960 - 300), "e": R["deadline"].timestamp(), "kwh": round(R["left"], 2)})
            return {**out, "art": "plan" if R["need"] > 0.05 else "fertig", "fenster": F, "abfahrt": R["deadline"].timestamp(), "ziel": round(cfg["planSoc"])}
        k = q["k"] if q else ""
        art = {"h1": "now", "goal": "now", "sun": "pv"}.get(k) or cfg["mode"]
        if art not in ("pv", "minpv", "now"):
            return out
        rest = max(0.0, (cfg["limit"] - soc) / 100 * cfg["cap"]) if soc is not None else 10.0   # ohne Ladestand eine übliche Menge annehmen
        bis = dt_util.as_local(dt_util.utc_from_timestamp(q["until"])) if q and q.get("until") else None
        return {**out, "art": k or art, "ziel": round(cfg["limit"]), "geschaetzt": soc is None, "fenster": fenster_aus(self._slots, lade_vorschau(self._slots, now, o, art, rest, bis), now)}

    def lade_stunden(self) -> set[tuple[str, int]]:
        """(Tag, Stunde), in denen eine Ladung lief – für Module, die den üblichen Verbrauch ohne Auto lernen."""
        out: set[tuple[str, int]] = set()
        o = self._st.get("open")
        for s in [*(self._st.get("sessions") or []), *([{"start": o["start"], "min": (time.time() - datetime.fromisoformat(o["start"]).timestamp()) / 60}] if o else [])]:
            try:
                t, n = datetime.fromisoformat(s["start"]).replace(minute=0, second=0), float(s.get("min") or 0)
                ende = datetime.fromisoformat(s["start"]) + timedelta(minutes=min(n, 4320))
            except (KeyError, TypeError, ValueError):
                continue
            while t <= ende:
                out.add((t.date().isoformat(), t.hour))
                t += timedelta(hours=1)
        return out

    def _lock_reach(self, cfg: dict[str, Any], now: Any) -> str:
        """Preissperre und Ladeplan: Warnung, wenn das Ziel ohne teuren Netzstrom nicht erreicht wird."""
        self._lock_warn = ""
        soc = self._soc()
        if not cfg["priceLock"] or cfg["priceLockPlan"] or self._lock_free or soc is None or not self._slots:
            return ""
        o = self._plan_opts(cfg, soc, self._slot_res)
        R = plan_calc(self._slots, now, o)
        if R["left"] <= 0.5 or not o["cap"]:
            return ""
        reach = max(soc, o["target"] - R["left"] / o["cap"] * 100)
        self._lock_warn = (f"Ziel bis {R['deadline'].strftime('%H:%M')} Uhr wird eventuell nicht erreicht: "
                           f"voraussichtlich {round(reach)} % statt {round(o['target'])} %.")
        return self._lock_warn

    def _lock_view(self, cfg: dict[str, Any], st: str, price: float | None, warn: str) -> None:
        """Stand der Preissperre für die Oberfläche."""
        if not cfg["priceLock"] or not (st or warn):
            return
        if not warn and self.want.get("state") in ("aus", "limit", "fertig"):
            return  # es soll ohnehin nicht geladen werden
        mx = cfg["priceLockMax"]
        btn = st == "locked" and (cfg["mode"] == "minpv" or cfg["planOn"] or cfg["plan"] or cfg["priceOn"])
        self.want["lock"] = {"st": st or "ok", "ct": None if price is None else round(price), "max": mx, "warn": warn, "btn": bool(btn)}

    def _odo(self) -> float | None:
        v = self.cur_vehicle()
        eid = v["ent"].get("odo") if v else (self._legacy_ent("odo") if not self.cfg["vehicles"] else "")
        x = self._num(eid)
        return x if x is not None and x >= 0 else None

    async def _hand_schutz(self, cl: Any, cfg: dict[str, Any], cur: dict[str, Any], pending: bool) -> None:
        """Während der Pause nach einer Umstellung von Hand gilt die Einstellung von Hand – Ladelimit, Hausanschluss und § 14a aber weiter.

        Greift der Schutz nicht (mehr) ein, wird genau das wiederhergestellt, was von Hand eingestellt war. Ohne Eingriff kein Befehl."""
        if self._hand is None or (not self._last_set and not pending):
            self._hand = {k: cur.get(k) for k in ("frc", "amp", "psm")}
        h = self._hand
        laden = h["frc"] != 1
        self.want = {"frc": 2 if laden else 1, "amp": h["amp"] or cfg["maxA"], "psm": h["psm"], "state": "pausiert",
                     "reason": "Von Hand umgestellt. Die Regelung pausiert kurz, Ladelimit und Schutz gelten weiter."}
        soc = self._soc()
        if laden and soc is not None and soc >= cfg["limit"]:
            self.want.update(frc=1, state="limit", reason=f"Ladelimit von {cfg['limit']} % erreicht. Es gilt auch nach einer Umstellung von Hand.")
        else:
            self._guard(cfg, self.info["power"] or 0.0)
            self._dim()
        if self.who is not None:
            self.want["who"] = self.who
        self._mem["frc_prev"] = self.want["frc"]  # „fertig“ nach unserem Stopp kommt nicht vom Auto
        frc = 1 if self.want["frc"] == 1 else h["frc"]
        cmd: dict[str, int] = {}
        if frc is not None and frc != cur.get("frc"):
            cmd["frc"] = frc
        if frc != 1 and h["amp"] is not None and self.want["amp"] != cur.get("amp"):
            cmd["amp"] = self.want["amp"]
        if cmd:
            await self._apply(cl, cmd, self.want["reason"])

    def _phase_amps(self, g: dict[str, Any]) -> list[float] | None:
        """Strom je Phase am Hausanschluss (A) aus drei Sensoren. Leistung mit Vorzeichen wie beim Netz-Sensor, Ampere als Betrag."""
        out = []
        for eid in g["ph"]:
            st = self.hass.states.get(eid)
            unit = str((st.attributes.get("unit_of_measurement") if st is not None else "") or "")
            try:
                v = float(str(st.state).replace(",", ".")) if st is not None else None
            except ValueError:
                v = None
            if v is None or v != v:
                return None
            if unit in ("A", "mA"):
                out.append(abs(v) / (1000 if unit == "mA" else 1))
            else:
                w = watts(st.state, unit)
                if w is None:
                    return None
                out.append(grid_import_w(w, self._grid_src()[1]) / VOLT)
        return out

    def _guard_read(self, g: dict[str, Any], wb_w: float) -> dict[str, Any] | None:
        """Belastung des Hausanschlusses: je Phase gemessen, sonst aus dem Netzbezug geschätzt. None = kein Messwert."""
        if all(g["ph"]):
            amps = self._phase_amps(g)
            return None if amps is None else guard_phases(g, amps, wb_w, self.info.get("phases"), 1 if self.want.get("psm") == 1 else 3)
        imp = self._grid_import()
        return None if imp is None else guard_limit(g, imp, wb_w, self.info.get("phases"))

    def _guard_blind(self, cfg: dict[str, Any], now_ts: float) -> dict[str, Any] | None:
        """Kein Messwert: eine Minute gilt der letzte weiter, danach lädt die Wallbox nur mit dem Mindeststrom und es kommt eine Meldung."""
        self._blind_ts = self._blind_ts or now_ts
        last = self._guard_last
        if last is not None and now_ts - last[0] < BLIND_GRACE_S:
            return dict(last[1])
        w, mn = self.want, cfg["minA"]
        lim = w.get("frc") == 2 and w.get("amp", 0) > mn
        if lim:
            w.update(amp=mn, state="gedrosselt", reason=f"Hausanschluss-Schutz ohne Messwert: nur {mn} A. " + w.get("reason", ""))
        self.guard = {"blind": True, "limited": lim, "max_a": int(cfg["guard"]["maxA"])}
        if not self._blind_said and self.info.get("car") == CAR_CHARGING and now_ts - self._blind_ts >= BLIND_NOTE_S:
            self._blind_said = True
            txt = f"Der Zähler am Hausanschluss liefert keinen Wert. Die Wallbox lädt deshalb nur mit {mn} A. Bitte den Netz-Sensor prüfen."
            self._add("Hausanschluss-Schutz: " + txt, "err")
            self.hass.async_create_task(self._notify("off", "Hausanschluss-Schutz ohne Messwert", txt))
        return None

    def _guard(self, cfg: dict[str, Any], wb_w: float) -> None:
        """Hausanschluss-Schutz: Die Wallbox drosseln, wenn Haus und Wallbox zusammen die Grenze überschreiten würden."""
        g = cfg["guard"]
        self.guard = None
        if not g["on"]:
            return
        now_ts = time.time()
        r = self._guard_read(g, wb_w)
        if r is None:
            r = self._guard_blind(cfg, now_ts)
            if r is None:
                return
        else:
            self._guard_last, self._blind_ts, self._blind_said = (now_ts, r), None, False
            r = dict(r)
        r["limited"] = False
        w = self.want
        if w.get("frc") == 2 and w.get("amp", 0) > r["allowed_a"]:
            r["limited"] = True
            if r["allowed_a"] >= cfg["minA"]:
                w["amp"] = r["allowed_a"]
                w["state"] = "gedrosselt"
                w["reason"] = f"Hausanschluss-Schutz: Die Wallbox wird auf {r['allowed_a']} A gedrosselt. " + w.get("reason", "")
            else:
                w.update(frc=1, state="gedrosselt", reason=f"Hausanschluss-Schutz: Das Haus braucht gerade {r['house_a']} A von {r['max_a']} A. Die Wallbox pausiert.")
        self.guard = r

    def _dim(self) -> None:
        """B7 § 14a EnWG: Ist das Signal des Netzbetreibers an, höchstens die vorgegebene Leistung."""
        d = self.cfg["dim"]
        st = self.hass.states.get(d["ent"]) if d["on"] and d["ent"] else None
        self.dimmed = bool(st is not None and str(st.state).lower() in ("on", "true", "1", "aktiv", "active"))
        w = self.want
        if not self.dimmed or w.get("frc") != 2:
            return
        ph = 1 if w.get("psm") == 1 else 3
        mx = dim_amp(d["kw"], ph)
        if w.get("amp", 0) > mx:
            w["amp"] = mx
            w["state"] = "gedimmt"
            w["reason"] = f"§ 14a: Der Netzbetreiber dimmt auf {str(d['kw']).replace('.', ',')} kW – höchstens {mx} A. " + w.get("reason", "")

    def _quick_check(self, car: int | None, now_ts: float) -> None:
        q = self._quick
        if not q:
            return
        if car is not None and car != CAR_IDLE:
            q["seen"] = True
        done = car == CAR_DONE and (self.want or {}).get("state") == "fertig"  # nicht bei der kurzen Pause nach dem Umschalten
        if (car == CAR_IDLE and q["seen"]) or done or (q["until"] and now_ts > q["until"]):
            self._quick = None
            self._add("Schnellstart beendet.")

    async def async_quick(self, kind: str) -> dict[str, Any]:
        """Schnellstart: h1 = 1 Stunde voll, goal = bis zum Ziel voll, sun = heute nur Sonne. Leer = Stopp.
        unlock = Preissperre bis zum Abstecken aufheben, relock = Sperre wieder einschalten."""
        if kind in ("unlock", "relock"):
            self._lock_free = kind == "unlock" and self.regelt()
            self._lock_seen = self.info.get("car") not in (None, CAR_IDLE)
            self._add("Preissperre bis zum Abstecken aufgehoben." if self._lock_free else "Preissperre wieder aktiv.")
            self._hold_until = 0.0
            await self._tick(None)
            return self.snapshot()
        if kind == "clear":
            if self.cfg["alarm"] and not self._melder_aktiv():
                await self._entwarnung("von Hand")
            return self.snapshot()
        if kind in ("h1", "goal", "sun") and self.regelt() and not self.cfg["alarm"]:
            now = dt_util.now()
            self._prot("beenden")
            until = time.time() + 3600 if kind == "h1" else (now.replace(hour=23, minute=59, second=59, microsecond=0).timestamp() if kind == "sun" else None)
            self._quick = {"k": kind, "until": until, "seen": self.info.get("car") not in (None, CAR_IDLE)}
            self._add({"h1": "Schnellstart: 1 Stunde voll laden.", "goal": "Schnellstart: bis zum Ziel voll laden.", "sun": "Schnellstart: heute nur mit Sonne."}[kind])
        elif self._quick:
            self._quick = None
            self._add("Schnellstart gestoppt.")
        self._hold_until = 0.0
        await self._tick(None)
        return self.snapshot()

    async def async_once(self, at: str = "", soc: int | None = None, dry: bool = False, off: bool = False) -> dict[str, Any]:
        """next2 N2.7: einmalige Abfahrt („Auto bis 7 Uhr laden“). dry = nur rechnen (Bestätigung mit Zeitraum und Kosten), off = aufheben."""
        if off:
            if self._once is not None:
                self._once = None
                self._add("Einmalige Abfahrt aufgehoben.")
            self._hold_until = 0.0
            await self._tick(None)
            return self.snapshot()
        now = dt_util.now()
        ziel = deadline(now, at)
        neu = {"at": ziel.isoformat(timespec="minutes"), "soc": int(max(10, min(100, soc if soc is not None else self.cfg["planSoc"])))}
        if dry:
            alt = self._once
            self._once = neu
            try:
                await self.forecast()
                pv = self.plan_view()
            finally:
                self._once = alt
            slots = self._slots or []
            return {"plan": pv, **neu, "enabled": bool(self.cfg["enabled"]), "t": [x["t"].isoformat(timespec="minutes") for x in slots],
                    "slot_min": round(slots[0]["h"] * 60) if slots else 60}   # Ladefenster: plan.wins[].s/.e zeigen auf diese Zeiten
        self._once = neu
        self._add(f"Einmal laden: bis {ziel.strftime('%d.%m. %H:%M')} Uhr auf {neu['soc']} %.")
        self._hold_until = 0.0
        await self._tick(None)
        return self.snapshot()

    async def _notify(self, kind: str, title: str, msg: str, sofort: bool = False) -> None:
        n = self.cfg["notify"]
        if not n.get(kind):
            return
        for svc in empfaenger(self.hass, "auto", n["to"]):
            name = svc.split(".", 1)[1]
            if not self.hass.services.has_service("notify", name):
                continue
            try:
                await senden(self.hass, svc, {"title": title, "message": msg}, "auto", sofort=sofort or kind == "plan")   # Abfahrt in Gefahr: nicht bis morgens warten
            except Exception as err:  # Dienst fehlerhaft: nie die Regelung stören
                _LOGGER.debug("Benachrichtigung %s: %s", svc, err)

    async def _events(self, now_ts: float) -> None:
        """Meldungen aufs Handy: Ladung gestartet, Ziel erreicht, Plan reicht nicht, lange ohne Ladung."""
        car, prev = self.info.get("car"), self._prev_car
        self._prev_car = car
        if prev == CAR_IDLE and car not in (None, CAR_IDLE):
            self._plug_new = True  # Build 10: echtes Anstecken (nach einem Neustart ist prev None und zählt nicht)
        who = self.who["name"] if self.who else "Das Auto"
        if car == CAR_CHARGING and prev is not None and prev != CAR_CHARGING and not self._n["start"]:
            self._n["start"] = True
            await self._notify("start", "Ladung gestartet", f"{who} lädt mit {round((self.info.get('power') or 0) / 1000, 1)} kW.")
        if car == CAR_IDLE:
            if prev is not None and prev != CAR_IDLE:  # abgesteckt: das Auto fährt, die Schätzung stimmt nicht mehr sicher
                for e in self._st["est"].values():
                    e["stale"] = True
            self._plug_ts, self._charged = None, False
            self._plug_new, self._pend = False, None
            self._n.update(start=False, goal=False, plan=False, long=False)
            return
        if self._plug_ts is None:
            self._plug_ts = now_ts
        if car == CAR_CHARGING:
            self._charged = True
        w = self.want or {}
        if ((car == CAR_DONE and w.get("state") == "fertig") or w.get("state") == "limit") and not self._n["goal"]:
            self._n["goal"] = True
            await self._notify("goal", "Ladeziel erreicht", f"{who} ist fertig geladen.")
        if self._lock_warn and not self._n["plan"]:
            self._n["plan"] = True
            await self._notify("plan", "Preissperre: Ladeziel in Gefahr", self._lock_warn)
        if self._plan_late and not self._n["plan"]:
            self._n["plan"] = True
            await self._notify("plan", "Ladeplan braucht Netzstrom", "Die Sonne reicht nicht bis zur Abfahrt. Es wird mit Netzstrom nachgeladen.")
        if not self._charged and not self._n["long"] and now_ts - self._plug_ts > 12 * 3600:
            self._n["long"] = True
            await self._notify("long", "Auto steckt ohne Ladung", f"{who} steckt seit über 12 Stunden an der Wallbox und hat nicht geladen.")

    def _amp_cap(self) -> int | None:
        """Höchststrom, den die go-e selbst zulässt: eingestellter Höchststrom (ama) und Ladekabel (cbl). None = unbekannt."""
        vals = []
        for k in ("ama", "cable"):
            v = self.info.get(k)
            if isinstance(v, (int, float)) and not isinstance(v, bool) and 6 <= v <= 80:
                vals.append(int(v))
        return min(vals) if vals else None

    def _cap_want(self, cl: Any) -> None:
        """Nie mehr Strom verlangen, als die go-e selbst zulässt (Höchststrom in der App, Ladekabel) – sonst kommt der Befehl nie an."""
        cap = self._amp_cap() if cl.kind in ("goe", "keba") else None
        w = self.want
        if cap is not None and isinstance(w.get("amp"), int) and w["amp"] > cap:
            w["amp"] = cap
            if not self._cap_said:
                self._cap_said = True
                self._add(f"Die KEBA lässt höchstens {cap} A zu (DIP-Schalter bzw. Ladekabel). Es wird mit {cap} A statt mehr geladen." if cl.kind == "keba"
                          else f"Die go-e lässt höchstens {cap} A zu (Höchststrom in der go-e-App bzw. Ladekabel). Es wird mit {cap} A statt mehr geladen.")

    def _resend_wait(self, cmd: dict[str, int]) -> bool:
        """Derselbe Befehl kam noch nicht an: nicht in jedem Takt neu senden (vorher alle 10 s – 49 gleiche Einträge).
        Erst nach 8 s, ab dem 3. Versuch jede Minute. „Laden aus“ wird weiter alle 8 s wiederholt (Ladelimit)."""
        p = self._pend
        if not p:
            return False
        keep = {k: v for k, v in cmd.items() if (k == "frc" and v in (1, 2)) or (k == "amp" and cmd.get("frc") != 1)}
        if keep != p["cmd"]:
            return False
        if p["cmd"].get("frc") == 1:
            return time.time() - p["ts"] < CMD_WAIT_S  # „Laden aus“ (z. B. am Ladelimit) weiter zügig wiederholen
        gap = 60 if p["tries"] >= CMD_RETRIES else CMD_WAIT_S
        return time.time() - p["ts"] < gap

    async def _apply(self, cl: GoeAdapter | HaAdapter, cmd: dict[str, int], why: str) -> None:
        if self._resend_wait(cmd):
            return
        try:
            await cl.set(cmd, self.cfg["maxA"])
        except WallboxError as err:
            self._add(f"Befehl fehlgeschlagen: {err}", "err")
            self._pend_try(cmd, why)
            return
        self._set_ts = time.time()
        self._last_set.update({k: v for k, v in cmd.items() if k in ("frc", "amp")})
        self._pend_try(cmd, why)
        names = {"frc": {0: "Wallbox frei", 1: "Laden aus", 2: "Laden an"}, "amp": None, "psm": {1: "1 Phase", 2: "3 Phasen"}}
        txt = ", ".join(names[k][v] if names[k] else f"{v} A" for k, v in cmd.items())
        self._add(f"{txt}. {why}".strip(), "cmd")

    # ---- Build 10: Befehls-Rückmeldung
    def _cmd_day(self) -> None:
        d = dt_util.now().date().isoformat()
        if self._cmd["day"] != d:
            self._cmd.update(day=d, ok=0, fail=0)

    def _pend_try(self, cmd: dict[str, int], why: str) -> None:
        """Gesendeten Befehl merken. Derselbe Befehl noch einmal zählt als weiterer Versuch."""
        keep = {k: v for k, v in cmd.items() if (k == "frc" and v in (1, 2)) or (k == "amp" and cmd.get("frc") != 1)}  # wie cmd_match: nur Prüfbares
        if not keep:
            self._pend = None if cmd.get("frc") == 0 else self._pend  # „neutral“ ersetzt einen offenen Befehl
            return
        p = self._pend
        if p and p["cmd"] == keep:
            p["tries"] += 1
            p["ts"] = time.time()
        else:
            self._pend = {"cmd": keep, "ts": time.time(), "first": time.time(), "tries": 1, "why": why, "warned": False}

    def _pend_check(self, cur: dict[str, Any], kind: str, now_ts: float) -> bool:
        """Hat die Wallbox den letzten Befehl übernommen? True, solange er noch aussteht.

        Solange ein Befehl aussteht, gilt eine Abweichung nicht als „von Hand umgestellt“ – sonst würde z. B. ein nicht
        angekommenes „Laden aus“ am Ladelimit die Regelung 30 Minuten pausieren und das Auto weiterladen.
        """
        p = self._pend
        if not p:
            return False
        self._cmd_day()
        if cmd_match(p["cmd"], cur, kind):
            self._pend = None
            self._cmd["ok"] += 1
            self._cmd["last"] = {"t": dt_util.now().isoformat(timespec="seconds"), "ok": True, "s": round(now_ts - p["first"], 1), "tries": p["tries"]}
            if p["warned"]:
                self._add("Befehl jetzt übernommen – die Wallbox reagiert wieder.", "cmd")
            # Was die Wallbox jetzt meldet, ist unser Stand – sonst wertet der nächste Vergleich einen älteren Wunsch als „von Hand umgestellt“
            self._last_set = {k: cur[k] for k in ("frc", "amp") if cur.get(k) is not None}
            if p["tries"] > 1:  # nur nach einer verspäteten Bestätigung kurz Ruhe
                self._calm_until = now_ts + 120
            return False
        wait = CMD_WAIT_S if kind == "goe" else 25 if kind == "keba" else 45  # Werte von Wallboxen über Home Assistant kommen verzögert
        if now_ts - p["ts"] < wait and p["tries"] < CMD_RETRIES:
            return True
        if p["tries"] >= CMD_RETRIES and now_ts - p["first"] >= 2 * wait and not p["warned"]:
            p["warned"] = True
            self._cmd["fail"] += 1
            self._cmd["last"] = {"t": dt_util.now().isoformat(timespec="seconds"), "ok": False, "s": round(now_ts - p["first"], 1), "tries": p["tries"]}
            what = "Laden aus" if p["cmd"].get("frc") == 1 else "Laden an" if p["cmd"].get("frc") == 2 else f"{p['cmd'].get('amp')} A"
            seen = f"Die Wallbox meldet weiter {cur.get('amp')} A" if "amp" in p["cmd"] and cur.get("amp") is not None else ""
            if "amp" in p["cmd"] and self.info.get("ama") is not None:
                seen += f" (Höchststrom in der go-e-App {self.info.get('ama')} A{', Ladekabel ' + str(self.info.get('cable')) + ' A' if self.info.get('cable') else ''})"
            self._add(f"Befehl „{what}“ kommt nicht an ({p['tries']} Versuche). {seen + '. ' if seen else ''}Es wird {'weiter' if p['cmd'].get('frc') == 1 else 'jede Minute'} erneut gesendet.", "err")
            if now_ts - self._cmd_note_ts > 3 * 3600:  # höchstens alle 3 Stunden aufs Handy, nicht bei jedem Versuch
                self._cmd_note_ts = now_ts
                self.hass.async_create_task(self._notify("cmd", "Wallbox reagiert nicht",
                                                         f"Der Befehl „{what}“ kam nach {p['tries']} Versuchen nicht an. " + (seen + ". " if seen else "")
                                                         + ("Das Auto lädt womöglich über das Ladelimit. Bitte die Wallbox prüfen." if p["cmd"].get("frc") == 1 else "Bitte die Wallbox prüfen.")))
        self._last_set = {}  # nicht als Handumstellung werten – der nächste Takt sendet erneut
        return True

    async def _plug_apply(self, who: dict[str, Any]) -> dict[str, Any]:
        """Build 10: Modus beim Anstecken auf das erkannte Fahrzeug bzw. das Gastfahrzeug anwenden (einmal je Anstecken)."""
        self._plug_new = False
        r = plug_target(self.cfg, who)
        if r is None:
            if (who.get("plug") or "last") != "last":
                self.plug_info = {"t": dt_util.now().isoformat(timespec="minutes"), "veh": who.get("name"), "mode": who.get("mode"), "prev": who.get("mode")}
            return who
        cfg, txt = r
        self.plug_info = {"t": dt_util.now().isoformat(timespec="minutes"), "veh": who.get("name"), "mode": who["plug"], "prev": who.get("mode")}
        self.cfg = clean_wb(cfg)
        await self._store.async_save(self.cfg)
        self._add(txt, "card")
        return {**who, "mode": who["plug"]}

    # ---- Kern (nur in der next-Version vorhanden): Wallbox bietet seine Daten an (nur lesend)
    def _kern_anmelden(self) -> None:
        """Neuaufbau P3d: Den Stand von Modul 8 für andere Module anbieten. Nur mit Sponsor Max in next; ohne Kern (beta) geschieht nichts."""
        kern = self.hass.data.get(DOMAIN, {}).get("kern")
        if kern is None:
            return
        try:
            r, bed = kern.register, kern.next_erlaubt
            r.anbieten("auto.status", "wallbox", self.kern_status, bedingung=bed)
            r.anbieten("auto.km", "wallbox", self.kern_km, bedingung=bed)
            r.anbieten("wallbox.plan", "wallbox", self.kern_plan, bedingung=bed)   # next2 N3.1: für den Tagesplan
            from .kern.protokoll import rueckweg  # noqa: PLC0415 - next2 N7
            from .wallbox_protokoll import wege  # noqa: PLC0415

            rueckweg(self.hass, "ev", *wege(self))
            self._prot("uebernehmen")
            self._prot("wiederherstellen")
        except Exception:  # noqa: BLE001 - der Kern darf das Modul nie stören
            _LOGGER.debug("Wallbox: Kern-Anmeldung fehlgeschlagen", exc_info=True)

    def kern_plan(self) -> dict[str, Any] | None:
        """next2 N3.1: Ladeplan mit Zeiten: {"veh", "soc", "target", "deadline", "fenster": [{"s", "e", "kwh", "share", "cost"}], "once"}; None ohne Wallbox, ohne Plan oder ohne aktive Abfahrt."""
        if not self.configured() or not self.regelt() or self.cfg.get("alarm"):
            return None
        cfg = self._eff_cfg(self.who if self.who is not None else resolve_who(self.cfg, self._card))
        if not (cfg.get("planOn") or cfg.get("plan")):
            return None
        pv = self.plan_view()
        if not pv.get("ok"):
            return None
        sl, h = self._slots or [], (self._slots[0]["h"] if self._slots else 1.0)
        fenster = []
        for w in pv.get("wins") or []:
            if 0 <= w["s"] < len(sl) and 0 < w["e"] <= len(sl):
                fenster.append({"s": sl[w["s"]]["t"].isoformat(timespec="minutes"), "e": (sl[w["e"] - 1]["t"] + timedelta(hours=h)).isoformat(timespec="minutes"),
                                "kwh": w["kwh"], "share": w["share"], "cost": w["cost"]})
        return {"veh": pv.get("veh") or "", "soc": pv.get("soc"), "target": pv.get("target"), "deadline": pv.get("deadline"), "fenster": fenster, "once": pv.get("once")}

    def kern_km(self) -> list[dict[str, Any]] | None:
        """Kilometerstand je Fahrzeug, vom Sensor oder von Hand: [{"id", "name", "km"}]; None ohne einen Stand."""
        out = []
        for v in self.cfg["vehicles"]:
            km = self._num(v["ent"].get("odo")) if v["ent"].get("odo") else None
            km = km if km is not None and km > 0 else (self._st.get("odos") or {}).get(v["id"])
            if km:
                out.append({"id": v["id"], "name": v["name"], "km": round(float(km))})
        return out or None

    def kern_status(self) -> dict[str, Any] | None:
        """Stand von Wallbox und Fahrzeug: {"ok", "fahrzeug", "ladestand", "ladung_faellig", "bedarf_kwh", "start", "nur_anzeige", "an", "steckt", "modus", "schnellstart", "ziel", "abfahrt", "fertig_um", "kosten"}; None, wenn Modul 8 nicht eingerichtet ist.
        Es gilt, was für das erkannte Fahrzeug wirklich gerade gilt (eigener Modus, eigene Abfahrt, Kalender, Haus-Profil)."""
        if not self.configured():
            return None
        now, soc = dt_util.now(), self._soc()
        cfg = self._eff_cfg(self.who if self.who is not None else resolve_who(self.cfg, self._card))
        q, rauch = getattr(self, "_quick", None), bool(cfg.get("alarm"))
        due, ab, kosten = plan_due({**cfg, "cap": self._cap()}, soc, now), None, None
        pv: dict[str, Any] = {}
        if cfg.get("planOn"):  # der Ladeplan ersetzt die einfache Abfahrt; ohne Vorhersage gilt sie weiter
            try:
                pv = self.plan_view() if self._slots else {}
            except Exception:  # noqa: BLE001 - dann ohne Plan
                pv = {}
            if pv.get("ok"):
                due = (False, 0.0, None)
            if pv.get("ok") and pv.get("day_ok"):
                starts = [self._slots[w["s"]]["t"] for w in pv["wins"] if w["s"] < len(self._slots)]
                due = (pv["now"]["mode"] == "now", pv["need"], max(starts[0], now) if starts else None)
                ab, kosten = pv["deadline"], round(pv["plan"].get("cost") or 0.0, 2)
        if ab is None and due[2] is not None:
            ab = cfg.get("planAt") or deadline(now, cfg["planTime"]).isoformat(timespec="minutes")
        ev = self.ev_values() if self.info else {}
        fertig = ev.get("done")
        return {"ok": bool(self.ok), "fahrzeug": (self.cur_vehicle() or {}).get("id") or "", "ladestand": soc,
                "ladung_faellig": bool(due[0]) and not rauch, "bedarf_kwh": round(due[1], 1), "start": due[2].isoformat(timespec="minutes") if due[2] else None,
                "nur_anzeige": self.want.get("state") == "anzeige",
                "an": self.regelt(), "steckt": (self.info or {}).get("car") not in (None, 1), "modus": "off" if rauch else {"sun": "pv", "h1": "now", "goal": "now"}.get((q or {}).get("k"), cfg.get("mode")), "schnellstart": bool(q),
                "ziel": ev.get("goal"), "abfahrt": ab, "fertig_um": fertig.isoformat(timespec="minutes") if fertig else None, "kosten": kosten}

    def snapshot(self) -> dict[str, Any]:
        due = plan_due({**self._eff_cfg(self.who if self.who is not None else resolve_who(self.cfg, self._card)), "cap": self._cap()}, self._soc(), dt_util.now())
        return {
            "cfg": self.cfg, "ok": self.ok, "error": self.err, "info": self.info, "want": self.want, "log": list(self.log)[:50], "known": known_names(),
            "who": self.who, "soc": self._soc(), "plan": {"due": due[0], "need_kwh": round(due[1], 1), "start": due[2].isoformat(timespec="minutes") if due[2] else None},
            "hold": max(0, int(self._hold_until - time.time())), "eingriff": self._eingriff,
            "quick": {"k": self._quick["k"], "until": self._quick["until"]} if self._quick else None, "guard": self.guard, "once": self._once,
            "veh": (self.cur_vehicle() or {}).get("id") or "", "socs": {v["id"]: self.veh_soc(v) for v in self.cfg["vehicles"]},
            "est": {v["id"]: self.veh_est(v) for v in self.cfg["vehicles"] if self.veh_est(v)},
            "price": self._price_view(), "eff": self._eff_view(),
            "ready": self.configured(), "kind": self.cfg["wbx"]["kind"], "lock_open": self.lock_open, "who_set": self._who_set or "", "dimmed": self.dimmed, "stale": self._grid_stale,
            "bat": dict(zip(("chg", "dis"), self._bat())),
            # Build 10
            "plugInfo": self.plug_info if self.info.get("car") not in (None, CAR_IDLE) else None,
            "cmd": {**{k: self._cmd[k] for k in ("ok", "fail", "last")}, "pend": bool(self._pend and self._pend["warned"])},
            "socEst": self.soc_est, "check": self.check,
            "eta": dict(zip(("v", "gelernt"), self._eta(), strict=True)), "einphasig": self._einphasig(), "preisM14": self._m14() is not None, "hausplan": bool(sonne and sonne.aktiv(self.hass)),
            "verbrauch": self._verbrauch_view(),
            "planAn": bool(self._eff_cfg(self.who if self.who is not None else resolve_who(self.cfg, self._card))["planOn"]),
            "sperre13": b.cfg.get("auto_sperre") if (b := self._speicher()) is not None else None,
        }
