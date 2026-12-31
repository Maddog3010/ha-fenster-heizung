"""Strom & Wärme: Fenster, Heizung, Warmwasser und Energie."""
from __future__ import annotations

import logging
import os
import re
from datetime import date, timedelta
from typing import Any

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.const import STATE_OFF, STATE_ON
from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import (
    async_call_later,
    async_track_state_change_event,
)
from homeassistant.util import dt as dt_util

from .fehler_logic import scrub
from .api import _version as _api_version, async_register_api
from .module_fest import FesteModule, async_register as async_register_module
from .diag import DiagManager, diag_expect, diag_log
from .general import GeneralManager
from .haus import HausManager
from .verlauf import Verlauf
from .messwerk import Messwerk
from . import heizung_protokoll
from .geraete import GeraeteManager
from .hersteller import logic as hs_logic, lookup as hs_lookup
from .kern.fuehler_logic import KONTAKT_HALT, PAUSEN, alt as fuehler_alt, kontakt_offen, merke
from .kern.ziel_logic import text as kette_text
from .raumregeln import LEBEND, Raumregeln, altdaten
from .waermekern import HausTakt, RaumWaerme
from .kern.waerme_logic import Tageswaerme, leistung, median, minuten_je_grad, mittel, nachheizen, pause_spart
from .mx_logic import valve as oeffnung
from .raumregelung import RoomRegulator
from .praesenz import RoomPresence
from .sicherheit import SicherheitManager, async_register_services as sf_services
from .labs import LabsManager
from .entfeuchter import EntfeuchterManager
from .hausfluss import FlussManager
from .tags import TagManager
from .sponsor import SponsorManager
from .tablet import TabletManager
from .solar import SolarManager
from .wetter import WetterManager
from .wasser import WasserManager
from .heater import HeaterRoom, PvManager, geraetefehler
from .presence import PresenceManager
from .octopus import OctopusManager
from .tibber import TibberManager
from .extbackup import ExtBackup
from .tikko import TikkoManager
from .wallbox import WallboxManager
from .backup import SafeStore, async_alle_fertig
from .eingabe import EingabeFehler
from .const import (
    is_heating, heat_cool_single,
    ACTION_KEEP,
    ACTION_OFF,
    CONF_ACTION,
    CONF_ROOM_TEMP,
    CONF_BLOCK_FROM,
    CONF_BLOCK_TO,
    CONF_CLOSE_DELAY,
    CONF_DESIGN_TEMP,
    CONF_COP,
    CONF_ENERGY_PER_UNIT,
    CONF_FUEL,
    CONF_HEAT_LOAD,
    CONF_HEAT_POWER,
    CONF_HEATING_ENTITY,
    CONF_HEATING_OFF_STATES,
    CONF_NOTIFY_AFTER,
    CONF_NOTIFY_MESSAGE,
    CONF_NOTIFY_SERVICE,
    CONF_NOTIFY_TITLE,
    CONF_OPEN_DELAY,
    CONF_OUTDOOR_MAX,
    CONF_OUTDOOR_SENSOR,
    CONF_ROOM_AREA,
    CONF_SETBACK_TEMP,
    CONF_THERMOSTATS,
    CONF_WINDOWS,
    DEFAULT_CLOSE_DELAY,
    DEFAULT_DESIGN_TEMP,
    DEFAULT_COP,
    DEFAULT_FUEL,
    FUELS,
    DEFAULT_HEAT_LOAD,
    DEFAULT_HEAT_POWER,
    DEFAULT_HEATING_OFF_STATES,
    DEFAULT_NOTIFY_MESSAGE,
    DEFAULT_OPEN_DELAY,
    DEFAULT_OUTDOOR_MAX,
    DEFAULT_SETBACK_TEMP,
    DOMAIN,
    HEATING_MODES,
    LEARN_KEEP_DAYS,
    LEARN_MAX_SAMPLES,
    LEARN_MIN_DELTA,
    MODE_ACTIVE,
    MODE_DISABLED,
    MODE_PAUSED,
    MODE_WINDOW_ONLY,
    PANEL_URL,
    PLAN_MAX_TEMP,
    PLAN_MIN_TEMP,
    PLAN_MODES,
    SIGNAL_UPDATE,
    STATIC_URL,
)

_LOGGER = logging.getLogger(__name__)
PLATFORMS = ["switch", "sensor", "binary_sensor", "button", "select", "calendar"]
RECHECK_SECONDS = 300
PENDING_SECONDS = 60  # so oft wird ein Thermostat, das beim Zurückstellen nicht erreichbar war, erneut versucht
PENDING_TRIES = 120  # … höchstens so oft (2 Stunden)
VERIFY_SECONDS = 90  # so lange nach dem Zurückstellen wird geprüft, ob die Absenkung wirklich weg ist
CMD_RETRY = (10, 60)  # Sekunden bis zum zweiten und dritten Versuch, wenn ein Thermostat den Befehl ablehnt


class _SafeDict(dict):
    """Unbekannte Platzhalter bleiben unverändert stehen."""

    def __missing__(self, key: str) -> str:
        return "{" + key + "}"


def _render(template: str, values: dict[str, Any]) -> str:
    try:
        return template.format_map(_SafeDict(values))
    except Exception:  # noqa: BLE001
        return template


def _to_min(value: str) -> int:
    try:
        h, m = str(value).split(":")
        return int(h) * 60 + int(m)
    except (ValueError, TypeError):
        return 0


def normalize_entries(raw: Any) -> list[dict[str, Any]]:
    """Schaltpunkte prüfen und vereinheitlichen. Wirft ValueError bei Fehlern."""
    out: list[dict[str, Any]] = []
    for e in raw or []:
        days = sorted({int(d) for d in e.get("days", []) if 0 <= int(d) <= 6})
        if not days:
            continue
        m = re.fullmatch(r"([01]?\d|2[0-3]):([0-5]\d)", str(e.get("time", "")))
        if not m:
            raise EingabeFehler(f"Ungültige Uhrzeit: {e.get('time')}")
        temp = round(float(e.get("temp")) * 2) / 2
        if not PLAN_MIN_TEMP <= temp <= PLAN_MAX_TEMP:
            raise EingabeFehler(f"Temperatur außerhalb {PLAN_MIN_TEMP}-{PLAN_MAX_TEMP} °C: {temp}")
        out.append(
            {
                "id": str(e.get("id") or f"e{len(out)}")[:16],
                "days": days,
                "time": f"{int(m[1]):02d}:{m[2]}",
                "temp": temp,
            }
        )
    out.sort(key=lambda e: (e["days"][0], e["time"]))
    return out


class WindowController:
    """Steuert die Thermostate eines Raums anhand der Fenstersensoren."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass = hass
        self.entry = entry
        self.stand = dict(self.cfg)  # Einstellungen, mit denen der Raum gerade läuft
        self.enabled = True
        self.active = False  # True = Heizung gerade pausiert
        self._saved: dict[str, dict[str, Any]] = {}
        self._timer: CALLBACK_TYPE | None = None
        self._pending_timer: CALLBACK_TYPE | None = None  # Zurückstellen eines nicht erreichbaren Thermostats wiederholen
        self._pending_n = 0
        self._last_restored: dict[str, Any] = {}
        self._verify_timer: CALLBACK_TYPE | None = None
        self._retry: dict[tuple[str, str], CALLBACK_TYPE] = {}  # ausstehende Wiederholungen je Gerät und Befehl
        self._notify_timer: CALLBACK_TYPE | None = None
        self._notified = False
        self._unsub: CALLBACK_TYPE | None = None
        self._unsub_t: CALLBACK_TYPE | None = None
        self._unsub_h: CALLBACK_TYPE | None = None
        self._store = SafeStore(hass, 1, f"{DOMAIN}_{entry.entry_id}")
        # Statistik "pausiert heute"
        self._day = dt_util.now().date().isoformat()
        self._seconds = 0.0
        self._pauses = 0
        self._paused_since = None
        self._history: dict[str, float] = {}  # abgeschlossene Tage -> Sekunden
        self._archived = 0.0  # Sekunden älterer Tage (> 400 Tage)
        self._kwh = 0.0  # geschätzte Energie heute
        self._kwh_history: dict[str, float] = {}
        self._kwh_archived = 0.0
        self._last_tick = None
        self._w_tick = None
        self._plan: dict[str, Any] = {"enabled": False, "entries": [], "mode": "heat"}
        self._plan_key: int | str | None = None  # zuletzt angewandter Schaltpunkt
        self._away_temp: float | None = None  # Absenkung bei Abwesenheit oder Urlaub
        self._away_saved: dict[str, float] = {}  # Solltemperaturen vor der Absenkung
        self._learn: list[dict[str, Any]] = []  # gelernte Aufheizphasen
        self._phase: dict[str, Any] | None = None
        self._last_aired: str | None = None  # Zeitpunkt, zu dem zuletzt ein Fenster geschlossen wurde
        self._was_open = False
        self._weiter = False  # next2 N7: Pause zurückgenommen – heizt weiter, bis alle Fenster einmal zu waren
        self._halten: dict[str, Any] | None = None  # next2 N7: Heizplan zurückgenommen {"punkt", "temp", "bis"}
        self._win: dict[str, dict[str, Any]] = {}  # Fensterkontakt -> letzter echter Stand {"offen", "weg"}
        self._fg: dict[str, Any] = {"pausen": []}  # Lebenszeichen des Raumfühlers {"pausen", "zuletzt", "alt"}
        self.waerme = Tageswaerme()  # Wärme je Tag (geschätzt)
        self._pause: dict[str, Any] = {}  # laufende Fensterpause {"temp", "kwh"}: Temperatur vorher, bisher gezählte Ersparnis
        self._spar_neu: str | None = None  # ab diesem Tag zählt die Ersparnis nach der neuen Rechnung
        self.wk = RaumWaerme(self)  # Wärme-Kern: Ziel-Kette, Vorlauf, Auskühlen, Raumluft
        self.heater = HeaterRoom(self)
        self.rt = RoomRegulator(self)  # Regelung mit Raumsensor (Offset-Ausgleich, Abschalten bei Ziel)
        self.pr = RoomPresence(self)  # Präsenzmelder: Mensch im Raum = heizen auf … °C

    @property
    def cfg(self) -> dict[str, Any]:
        return {**self.entry.data, **self.entry.options}

    async def async_start(self) -> None:
        data = await self._store.async_load() or {}
        if "saved" in data:
            self._saved = data.get("saved") or {}
            self._day = data.get("day") or self._day
            self._seconds = float(data.get("seconds") or 0)
            self._pauses = int(data.get("pauses") or 0)
            self._history = {k: float(v) for k, v in (data.get("history") or {}).items()}
            self._archived = float(data.get("archived") or 0)
            self._kwh = float(data.get("kwh") or 0)
            self._kwh_history = {
                k: float(v) for k, v in (data.get("kwh_history") or {}).items()
            }
            self._kwh_archived = float(data.get("kwh_archived") or 0)
            try:
                raw = data.get("plan") or {}
                self._plan = {
                    "enabled": bool(raw.get("enabled")),
                    "entries": normalize_entries(raw.get("entries")),
                    "mode": raw.get("mode") if raw.get("mode") in PLAN_MODES else "heat",
                }
            except (ValueError, TypeError):
                _LOGGER.warning("Gespeicherter Heizplan ist ungültig und wird ignoriert")
            self._plan_key = data.get("plan_key")
            self._weiter = bool(data.get("weiter"))
            h = data.get("halten")
            self._halten = h if isinstance(h, dict) and isinstance(h.get("temp"), (int, float)) else None
            la = data.get("last_aired")
            self._last_aired = la if isinstance(la, str) and dt_util.parse_datetime(la) else None
            self.heater.load(data.get("heater"))
            self.waerme.laden(data.get("waerme"))
            self.wk.laden(data.get("wk"))
            self._spar_neu = data.get("spar_neu") if isinstance(data.get("spar_neu"), str) else None
            p = data.get("pause")
            self._pause = p if isinstance(p, dict) else {}
            self._win = {k: {"offen": True, "weg": None} for k in (data.get("win_offen") or []) if isinstance(k, str)}
            self._fg["pausen"] = [float(x) for x in (data.get("fg_pausen") or []) if isinstance(x, (int, float))][-PAUSEN:]
            self.rt.load(data.get("rt"))
            self.pr.load(data.get("pr"))
            self._learn = [x for x in (data.get("learn") or []) if isinstance(x, dict)][-LEARN_MAX_SAMPLES:]
            at = data.get("away_temp")
            self._away_temp = float(at) if isinstance(at, (int, float)) else None
            self._away_saved = {k: float(v) for k, v in (data.get("away_saved") or {}).items()}
            if data.get("paused_since"):
                self._paused_since = dt_util.parse_datetime(data["paused_since"])
            if self._spar_neu is None:   # einmalig: Tage aus alten Versionen ohne eigenen Energiewert mit der festen Leistung umrechnen
                for tag, sek in self._history.items():
                    self._kwh_history.setdefault(tag, round(sek / 3600 * self._fixed_kw(), 3))
        self._spar_neu = self._spar_neu or dt_util.now().date().isoformat()
        self.active = bool(self._saved)
        if self.active and self._paused_since is None:
            self._paused_since = dt_util.now()
        self._roll()
        follow = self.rt.comp_on or self.rt.ext_on
        if follow != bool(self.rt.sent):
            # Ausgleich gerade ein- oder ausgeschaltet: Ziel beim nächsten Takt neu setzen
            self._plan_key = None
            if not follow:
                self.rt.sent, self.rt.when = {}, {}
        self._unsub = async_track_state_change_event(
            self.hass, self.cfg[CONF_WINDOWS], self._window_changed
        )
        self._unsub_t = async_track_state_change_event(
            self.hass, self.cfg[CONF_THERMOSTATS], self._thermostat_changed
        )
        if self.cfg.get(CONF_HEATING_ENTITY):
            self._unsub_h = async_track_state_change_event(
                self.hass, [self.cfg[CONF_HEATING_ENTITY]], self._heating_changed
            )
        self._last_tick = dt_util.now() if self.active else None
        self._w_tick = dt_util.now()
        takt = self.hass.data.setdefault(DOMAIN, {}).get("takt")
        if takt is None:   # ein Minutentakt fürs ganze Haus
            takt = self.hass.data[DOMAIN]["takt"] = HausTakt(self.hass)
            await takt.async_start()
        takt.raeume[self.entry.entry_id] = self
        self._was_open = self._any_open()
        self.pr.start()
        self._evaluate()

    async def async_stop(self) -> None:
        if (takt := self.hass.data.get(DOMAIN, {}).get("takt")) is not None:
            takt.raeume.pop(self.entry.entry_id, None)
        await self.heater.async_frost_off()  # Zusatzheizung nie ohne Regelung weiterlaufen lassen
        self.pr.stop()
        self._cancel_timer()
        self._cancel_pending()
        self._retry_clear()
        self._cancel_notify()
        for attr in ("_unsub", "_unsub_t", "_unsub_h"):
            unsub = getattr(self, attr)
            if unsub:
                unsub()
                setattr(self, attr, None)

    # --- Zustand für Sensoren ----------------------------------------------
    def mode(self) -> str:
        if not self.enabled:
            return MODE_DISABLED
        if self.active:
            return MODE_PAUSED
        if self.heater.thermo_off_active:
            return MODE_ACTIVE  # Thermostate ruhen nur, solange der Elektroheizer läuft
        if self._heating_off():
            return MODE_WINDOW_ONLY
        for eid in self.cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            if st is not None and is_heating(st):
                return MODE_ACTIVE
        return MODE_WINDOW_ONLY

    def _heating_off(self) -> bool:
        """Eigener Sensor: Zustand aus der Liste -> Heizung aus, nur Fenstermeldung."""
        eid = self.cfg.get(CONF_HEATING_ENTITY)
        if not eid:
            return False
        st = self.hass.states.get(eid)
        if st is None or st.state in ("unavailable", "unknown"):
            return False
        raw = self.cfg.get(CONF_HEATING_OFF_STATES) or DEFAULT_HEATING_OFF_STATES
        off = {x.strip().lower() for x in re.split(r"[,;]", raw) if x.strip()}
        return st.state.lower() in off

    def heating_source(self) -> str | None:
        eid = self.cfg.get(CONF_HEATING_ENTITY)
        if not eid:
            return None
        st = self.hass.states.get(eid)
        return f"{eid}: {st.state if st else 'unbekannt'}"

    @callback
    def _heating_changed(self, event: Event) -> None:
        if self._heating_off() and self.active:
            self.hass.async_create_task(self._release())
        self._evaluate()
        self._signal()

    async def _release(self) -> None:
        """Heizung ging aus: Pause beenden. Die Thermostate werden trotzdem auf ihren früheren Stand gestellt, sonst bleiben sie
        auf Absenkung (z. B. 5 °C), wenn die Heizung später wieder startet."""
        self._cancel_timer()
        self._retry_clear()
        self._last_restored = {e: d.get("temperature") for e, d in self._saved.items()}
        pending = await self._restore_thermostats()
        self._energy_step()
        self._pause_ende()
        now = self._roll()
        if self._paused_since:
            self._seconds += max((now - self._paused_since).total_seconds(), 0)
            self._paused_since = None
        self._saved = pending
        self.active = False
        await self._save()
        self._signal()
        self._after_restore(pending)

    def thermostat_states(self) -> dict[str, str]:
        out = {}
        for eid in self.cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            out[eid] = st.state if st else "unbekannt"
        return out

    def _fixed_kw(self) -> float:
        return float(self.cfg.get(CONF_HEAT_POWER, DEFAULT_HEAT_POWER))

    def _roll(self):
        """Tageswechsel: abgeschlossene Tage in den Verlauf schreiben."""
        now = dt_util.now()
        today = now.date()
        cur = date.fromisoformat(self._day)
        while cur < today:
            day_start = dt_util.start_of_local_day(cur)
            end = dt_util.start_of_local_day(cur + timedelta(days=1))
            secs = self._seconds
            if self._paused_since:
                begin = max(self._paused_since, day_start)
                secs += max((end - begin).total_seconds(), 0)
                self._paused_since = end
            if secs > 0:
                self._history[cur.isoformat()] = round(secs, 1)
            if self._kwh > 0:
                self._kwh_history[cur.isoformat()] = round(self._kwh, 3)
            self._seconds = 0.0
            self._kwh = 0.0
            self._pauses = 0
            cur += timedelta(days=1)
        self._day = today.isoformat()
        cutoff = (today - timedelta(days=400)).isoformat()
        for key in [k for k in self._history if k < cutoff]:
            self._archived += self._history.pop(key)
        for key in [k for k in self._kwh_history if k < cutoff]:
            self._kwh_archived += self._kwh_history.pop(key)
        return now

    def seconds(self, scope: str) -> float:
        """Pausenzeit in Sekunden: day, month, year oder total."""
        now = self._roll()
        total = self._seconds
        if self._paused_since:
            total += max((now - self._paused_since).total_seconds(), 0)
        if scope == "day":
            return total
        if scope == "total":
            return total + sum(self._history.values()) + self._archived
        prefix = now.strftime("%Y-%m" if scope == "month" else "%Y")
        return total + sum(v for k, v in self._history.items() if k.startswith(prefix))

    def kwh(self, scope: str) -> float:
        """Geschätzte eingesparte Energie (kWh)."""
        now = self._roll()
        total = self._kwh
        if scope == "day":
            return total
        if scope == "total":
            return total + sum(self._kwh_history.values()) + self._kwh_archived
        prefix = now.strftime("%Y-%m" if scope == "month" else "%Y")
        return total + sum(v for k, v in self._kwh_history.items() if k.startswith(prefix))

    def kwh_prefix(self, prefix: str) -> float:
        """Eingesparte Wärme (kWh) für einen Monat „JJJJ-MM“ aus den Tageswerten (S3 Monatsbericht); laufender Tag inklusive."""
        now = self._roll()
        total = sum(v for d, v in self._kwh_history.items() if d.startswith(prefix))
        if now.strftime("%Y-%m") == prefix:
            total += self._kwh
        return total

    def fuel_info(self) -> dict[str, Any]:
        """Brennstoff, Einheit und Umrechnung von kWh Wärme in Menge."""
        cfg = self.cfg
        fuel = cfg.get(CONF_FUEL)
        if fuel not in FUELS:
            fuel = DEFAULT_FUEL
        unit, default = FUELS[fuel]
        per_unit = cfg.get(CONF_ENERGY_PER_UNIT)
        per_unit = float(per_unit or default) or default
        cop = 1.0
        if fuel == "strom":
            cop = float(cfg.get(CONF_COP) or DEFAULT_COP) or DEFAULT_COP
        return {
            "brennstoff": fuel,
            "einheit": unit,
            "energie_pro_einheit": per_unit,
            "cop": cop,
            "faktor": 1.0 / (per_unit * cop),
        }

    def saved_gas(self, scope: str) -> dict[str, Any]:
        """Grobe Schätzung des eingesparten Brennstoffs."""
        kwh = self.kwh(scope)
        info = self.fuel_info()
        amount = round(kwh * info["faktor"], 2)
        out: dict[str, Any] = {
            "gespart_menge": amount,
            "einheit": info["einheit"],
            "brennstoff": info["brennstoff"],
            "menge_pro_kwh": round(info["faktor"], 5),
            "gespartes_gas_kwh": round(kwh, 2),
        }
        if info["brennstoff"] == "strom":
            out["cop"] = info["cop"]
        return out

    def _indoor_target(self) -> float:
        temps = [
            d.get("temperature")
            for d in self._saved.values()
            if isinstance(d.get("temperature"), (int, float))
        ]
        return sum(temps) / len(temps) if temps else 20.0

    def _outdoor_temp(self) -> float | None:
        eid = self.cfg.get(CONF_OUTDOOR_SENSOR)
        st = self.hass.states.get(eid) if eid else None
        try:
            return float(st.state)
        except (AttributeError, ValueError, TypeError):
            return None

    def room_power_kw(self, innen: float | None = None) -> float:
        """Aktuelle Heizleistung des Raums.

        Mit Raumfläche: Fläche x spezifische Heizlast bei Auslegungstemperatur,
        skaliert mit (innen - außen) / (innen - Auslegung). Sonst feste Leistung. Ein Rechenweg für alle: kern/waerme_logic.py.
        """
        cfg = self.cfg
        return leistung(float(cfg.get(CONF_ROOM_AREA) or 0), float(cfg.get(CONF_HEAT_LOAD, DEFAULT_HEAT_LOAD)), self._fixed_kw(),
                        self._indoor_target() if innen is None else innen, self._outdoor_now(), float(cfg.get(CONF_DESIGN_TEMP, DEFAULT_DESIGN_TEMP)))

    def ventil_auf(self) -> float:
        """Wie weit heizt der Raum gerade (0–1)? Mittel aller Thermostate, ohne Ventilwert zählt „heizt“ als ganz offen."""
        if self.active or self._heating_off():
            return 0.0
        sts = [self.hass.states.get(e) for e in self.cfg[CONF_THERMOSTATS]]
        return mittel(oeffnung(st.state, {**st.attributes, "valve_position": v / 100} if (v := self.rt.valve_of(st.entity_id, st.attributes)) is not None else dict(st.attributes))
                      if st is not None and is_heating(st) else 0.0 for st in sts)

    def power_info(self) -> dict[str, Any]:
        area = float(self.cfg.get(CONF_ROOM_AREA) or 0)
        return {
            "aktuelle_leistung_kw": round(self.room_power_kw(), 2),
            "berechnung": "Raumfläche und Außentemperatur" if area > 0 else "feste Leistung",
        }

    # --- Heizplan ----------------------------------------------------------
    def plan_dict(self) -> dict[str, Any]:
        return {
            "enabled": bool(self._plan["enabled"]),
            "entries": [dict(e) for e in self._plan["entries"]],
            "mode": self._plan.get("mode", "heat"),
        }

    @property
    def plan_enabled_flag(self) -> bool:
        return bool(self._plan["enabled"])

    def _plan_enabled(self) -> bool:
        return bool(self._plan["enabled"] and self._plan["entries"])

    def _plan_points(self) -> list[tuple[int, float]]:
        pts: list[tuple[int, float]] = []
        for e in self._plan["entries"]:
            minute = _to_min(e["time"])
            pts.extend((d * 1440 + minute, float(e["temp"])) for d in e["days"])
        return sorted(pts)

    @staticmethod
    def _week_minute(now) -> int:
        return now.weekday() * 1440 + now.hour * 60 + now.minute

    def plan_current(self, now=None) -> tuple[int, float] | None:
        """Der zuletzt erreichte Schaltpunkt der Woche (mit Umbruch zur Vorwoche)."""
        pts = self._plan_points()
        if not pts:
            return None
        w = self._week_minute(now or dt_util.now())
        cur = pts[-1]
        for point in pts:
            if point[0] <= w:
                cur = point
            else:
                break
        return cur

    def plan_next(self, now=None):
        """Nächster Schaltpunkt und Minuten bis dahin."""
        pts = self._plan_points()
        if not pts:
            return None
        w = self._week_minute(now or dt_util.now())
        for point in pts:
            if point[0] > w:
                return point, point[0] - w
        return pts[0], pts[0][0] + 10080 - w

    def plan_target(self) -> float | None:
        if not self._plan_enabled():
            return None
        cur = self.plan_current()
        return cur[1] if cur else None

    def plan_info(self) -> dict[str, Any]:
        mgr = self._general()
        info: dict[str, Any] = {"heizplan_aktiv": self._plan_enabled()}
        if mgr is not None:
            info["sommermodus"] = mgr.summer
            info["wetter_anpassung"] = mgr.delta_for(self.cfg)
        nxt = self.plan_next()
        if nxt:
            (_, temp), mins = nxt
            start = dt_util.now().replace(second=0, microsecond=0)
            info["naechste_aenderung"] = (start + timedelta(minutes=mins)).isoformat()
            info["naechste_temperatur"] = temp
        return info

    @property
    def away_temp(self) -> float | None:
        return self._away_temp

    def _current_target(self):
        """Ziel mit Präsenzmelder: Mensch im Raum hebt an, langer Leerstand senkt ab."""
        return self.pr.adjust(self._current_target_base())

    def _current_target_base(self):
        """Was soll gerade gelten? Absenkung bei Abwesenheit hat Vorrang vor dem Heizplan."""
        self.wk.ohne_ziel()
        if self._away_temp is not None:
            return "away", self._away_temp, False
        mgr = self._general()
        if mgr is not None and mgr.summer:
            return None  # Sommermodus: Heizplan ruht
        profil = getattr(self.hass.data.get(DOMAIN, {}).get("kern"), "profil", None)  # next2 N8: Haus-Profile
        gast = profil.gast_wie(self.entry.entry_id) if profil is not None else None
        if gast is not None and (z := gast.plan_target()) is not None:
            return f"gast:{z:g}", z, True
        if self._plan_enabled():
            cur = self.plan_current()
            lab = self.hass.data.get(DOMAIN, {}).get("labs")
            if cur and lab is not None:
                cur = lab.vh_point(self, cur) or cur  # Lab „Smart Vorheizen“: Plan früher starten
            if cur and self._haelt(cur[0]):
                return f"halt:{cur[0]}:{self._halten['temp']:g}", float(self._halten["temp"]), self._plan.get("mode", "heat") in HEATING_MODES
            if cur:
                hp = getattr(self.hass.data.get(DOMAIN, {}).get("kern"), "hausplan", None)
                wetter = mgr is not None and self.cfg.get("weather_adj") != "off"
                delta, temp = self.wk.ziel(cur, mgr.delta_alt if wetter else 0.0, mgr.delta_neu if wetter else 0.0, profil.heiz_delta() if profil is not None else 0.0,
                                           hp.heiz_delta() if hp is not None else 0.0)   # Fenster, Abwesend und Frostschutz gehen vor
                key = f"{cur[0]}:{delta:+g}" if delta else cur[0]
                return key, temp, self._plan.get("mode", "heat") in HEATING_MODES
        return None

    # --- next2 N7: Rückgängig ------------------------------------------------
    def _haelt(self, punkt: int) -> bool:
        """Gilt für diesen Schaltpunkt noch die vorherige Temperatur (Heizplan zurückgenommen)?"""
        h = self._halten
        return bool(h and h.get("punkt") == punkt and (h.get("bis") is None or dt_util.now().timestamp() < h["bis"]))

    async def async_halten(self, temp: float | None, bis: float | None = None) -> None:
        """Heizplan bis zum nächsten Schaltpunkt aussetzen und `temp` halten; None = wieder nach Plan."""
        alt = self._current_target_base()
        punkt = str(alt[0]).removeprefix("halt:").split(":")[0] if alt else ""
        self._halten = {"punkt": int(punkt), "temp": float(temp), "bis": bis} if temp is not None and punkt.isdigit() else None
        await self._plan_apply_if_due(force=True)
        await self._save()
        self._signal()

    async def async_weiterheizen(self, an: bool = True) -> None:
        """Fenster-Pause zurücknehmen: Der Raum heizt weiter, bis alle Fenster einmal zu waren."""
        self._weiter = an and self._any_open()
        self._cancel_timer()
        if an and self.active:
            await self._restore(None)
        else:
            self._evaluate()
        await self._save()
        self._signal()

    def pause_geaendert(self):
        """Zeitpunkt, zu dem jemand ein pausiertes Thermostat von Hand verstellt hat (None: niemand)."""
        since = self._paused_since
        if not self.active or since is None:
            return None
        aus = self.cfg.get(CONF_ACTION, ACTION_OFF) == ACTION_OFF
        for eid in self._saved:
            st = self.hass.states.get(eid)
            if st is None or not is_heating(st) or st.last_updated <= since + timedelta(seconds=30):
                continue
            t, mn = st.attributes.get("temperature"), st.attributes.get("min_temp")
            tief = float(self.cfg.get(CONF_SETBACK_TEMP, DEFAULT_SETBACK_TEMP))
            if aus:
                tief = float(mn) if isinstance(mn, (int, float)) else 5.0
            if isinstance(t, (int, float)) and t > tief + 0.6:
                if aus and STATE_OFF in (st.attributes.get("hvac_modes") or []) and st.last_changed <= since + timedelta(seconds=30):
                    continue  # hat das „Aus“ nie übernommen: kein Eingriff von Hand
                return st.last_updated
        return None

    def soll_geaendert(self, soll: float):
        """Zeitpunkt, zu dem jemand die Solltemperatur von Hand verstellt hat, nachdem der Heizplan `soll` gesetzt hat (None: niemand)."""
        if self.active:
            return None
        for eid in self.cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            t = st.attributes.get("temperature") if st is not None else None
            if st is None or not is_heating(st) or not isinstance(t, (int, float)):
                continue
            erwartet = min(max(self.rt.sent.get(eid, soll), st.attributes.get("min_temp") or -99), st.attributes.get("max_temp") or 99)
            if abs(t - erwartet) > 0.6:
                return st.last_updated
        return None

    def _soll_jetzt(self) -> float | None:
        """Solltemperatur, die gerade am Thermostat steht (ohne Raumsensor-Ausgleich)."""
        for eid in self.cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            t = st.attributes.get("temperature") if st is not None else None
            if st is not None and is_heating(st) and isinstance(t, (int, float)):
                return round((float(t) - self.rt.offset(eid)) * 2) / 2
        return None

    def window_open(self) -> bool:
        return self._any_open()

    def sensor_temp(self, use: str | None = None) -> float | None:
        """Wert des optionalen Raumtemperatur-Sensors (None: nicht gesetzt, aus, ausgefallen oder unplausibel)."""
        eid = self.cfg.get(CONF_ROOM_TEMP)
        if not eid or (use and self.cfg.get(use) == "off") or self.sensor_alt():
            return None
        st = self.hass.states.get(eid)
        if st is None or st.state in ("unknown", "unavailable", ""):
            return None
        try:
            val = float(st.state)
        except (TypeError, ValueError):
            return None
        unit = str(st.attributes.get("unit_of_measurement") or "")
        if unit in ("°F", "F"):
            val = (val - 32) * 5 / 9
        elif unit == "K":
            val -= 273.15
        return round(val, 2) if -20 <= val <= 50 else None

    def _lebenszeichen(self) -> float | None:
        """Zeitstempel der letzten Meldung des Raumfühler-Geräts. None: unbekannt, zum Beispiel Helfer und Vorlagen ohne Gerät."""
        eid = self.cfg.get(CONF_ROOM_TEMP)
        reg = er.async_get(self.hass)
        ent = reg.async_get(eid) if eid else None
        if ent is None or not ent.device_id:
            return None
        zeiten = []
        for e in er.async_entries_for_device(reg, ent.device_id):
            st = self.hass.states.get(e.entity_id)
            if st is not None and st.state not in ("unavailable", "unknown"):
                zeiten.append((getattr(st, "last_reported", None) or st.last_updated).timestamp())
        return max(zeiten) if zeiten else None

    def sensor_alt(self) -> bool:
        """Raumfühler ohne Lebenszeichen (Batterie leer, Funkloch): Sein alter Wert zählt nicht mehr."""
        return bool(self._fg.get("alt"))

    def _fuehler_pruefen(self) -> None:
        """Jede Minute: Funkstille des Raumfühlers messen, übliche Pausen lernen, Ausfall und Rückkehr melden."""
        z, fg = self._lebenszeichen(), self._fg
        if z is None:
            fg["alt"] = False
            return
        if (vor := fg.get("zuletzt")) is not None and z > vor:
            fg["pausen"] = merke(fg["pausen"], z - vor)
        fg["zuletzt"] = z
        neu = fuehler_alt(dt_util.now().timestamp() - z, fg["pausen"])
        if neu != bool(fg.get("alt")):
            fg["alt"] = neu
            eid = self.cfg.get(CONF_ROOM_TEMP)
            if neu:
                diag_log(self.hass, "warning", f"Raumfühler meldet sich nicht mehr (Batterie leer oder Funkloch?): {eid}. Das Thermostat regelt wieder allein.", entity=eid, room=self.entry.title)
            else:
                diag_log(self.hass, "info", f"Raumfühler meldet sich wieder: {eid}", entity=eid, room=self.entry.title)
            self._signal()

    def thermostat_temperature(self) -> float | None:
        for eid in self.cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            cur = st.attributes.get("current_temperature") if st else None
            if isinstance(cur, (int, float)):
                return float(cur)
        return None

    def room_temperature(self, use: str = "rt_heater") -> float | None:
        """Raumtemperatur: Raumsensor (falls gesetzt und für diesen Zweck aktiv), sonst erstes Thermostat."""
        val = self.sensor_temp(use)
        return val if val is not None else self.thermostat_temperature()

    @property
    def last_aired(self) -> str | None:
        return self._last_aired

    def _general(self):
        return self.hass.data.get(DOMAIN, {}).get("general")

    async def async_general_changed(self) -> None:
        """Sommermodus oder Wetter-Anpassung haben sich geändert: Ziel neu setzen."""
        self._plan_key = None
        self._signal()
        await self._plan_apply_if_due(force=True)

    async def async_regeln_geaendert(self) -> None:
        """Regeln (Haus oder Raum) wurden geändert: ohne Neuladen übernehmen."""
        self._evaluate()
        await self.async_general_changed()

    # --- Lernende Aufheizzeit ------------------------------------------------
    def _room_temps(self) -> tuple[float, float] | None:
        for eid in self.cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            if st is None or not is_heating(st):
                continue
            cur, tgt = st.attributes.get("current_temperature"), st.attributes.get("temperature")
            if isinstance(cur, (int, float)) and isinstance(tgt, (int, float)):
                own = self.sensor_temp("rt_learn")
                return (own if own is not None else float(cur)), float(tgt)
        return None

    def _outdoor_now(self) -> float | None:
        temp = self._outdoor_temp()
        if temp is None:
            mgr = self._general()
            temp = mgr.outdoor()[0] if mgr is not None else None
        return temp

    def _learn_step(self) -> None:
        """Jede Minute: Aufheizphasen erkennen und ihre Dauer pro Kelvin merken."""
        now = dt_util.now()
        temps = None if self.active or (self.cfg.get(CONF_ACTION) == ACTION_KEEP and self._any_open()) else self._room_temps()
        if temps is None:
            self._phase = None
            return
        cur, tgt = temps
        ph = self._phase
        if ph is None:
            if tgt - cur >= LEARN_MIN_DELTA:
                self._phase = {"t": now.isoformat(), "c": cur, "g": tgt, "o": self._outdoor_now()}
            return
        if abs(tgt - ph["g"]) > 0.01:
            self._phase = None  # Ziel geändert: Messung verwerfen
            return
        start = dt_util.parse_datetime(ph["t"])
        hours = (now - start).total_seconds() / 3600 if start else 99.0
        if cur >= tgt - 0.2:
            gain = cur - ph["c"]
            if hours >= 10 / 60 and gain >= 0.8:
                cutoff = (now - timedelta(days=LEARN_KEEP_DAYS)).isoformat()
                self._learn = [x for x in self._learn if str(x.get("t", "")) >= cutoff]
                self._learn.append({
                    "t": ph["t"], "min_per_k": round(hours * 60 / gain, 1),
                    "out": ph["o"], "gain": round(gain, 1),
                })
                self._learn = self._learn[-LEARN_MAX_SAMPLES:]
                self._store.async_delay_save(self._data, 60)
            self._phase = None
        elif hours > 6:
            self._phase = None

    def learning_info(self) -> dict[str, Any] | None:
        """Gelernte Aufheizzeit für den Bericht (mindestens 3 Phasen), sonst None."""
        rows = [x for x in self._learn if isinstance(x.get("min_per_k"), (int, float)) and x["min_per_k"] > 0]
        if len(rows) < 3:
            return None
        med, jetzt = median, minuten_je_grad(rows, self._outdoor_now())

        bands = []
        for label, lo, hi in (("Frost (unter 0 °C)", -99, 0), ("Kühl (0 bis 10 °C)", 0, 10), ("Mild (über 10 °C)", 10, 99)):
            sel = [x["min_per_k"] for x in rows if isinstance(x.get("out"), (int, float)) and lo <= x["out"] < hi]
            if sel:
                bands.append({"label": label, "min_per_k": round(med(sel)), "n": len(sel)})
        first = min(str(x["t"]) for x in rows)
        start = dt_util.parse_datetime(first)
        days = max(1, (dt_util.now() - start).days + 1) if start else 1
        return {
            "days": min(days, LEARN_KEEP_DAYS),
            "samples": len(rows),
            "rate": round(60 / med([x["min_per_k"] for x in rows]), 2),
            "rate_jetzt": round(60 / jetzt, 2),   # passend zur Außentemperatur
            "bands": bands,
        }

    async def _plan_apply(self, temp: float, turn_on: bool = True) -> None:
        """Temperatur setzen; ausgeschaltete Thermostate je nach Einstellung einschalten."""
        mode = self._plan.get("mode", "heat") if turn_on else "keep"
        for eid in self.cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            if st is None:
                continue
            if not is_heating(st):
                if st.state != "off" or mode not in HEATING_MODES:
                    continue  # anderer Modus (z. B. cool) oder "nicht einschalten"
                modes = st.attributes.get("hvac_modes") or []
                target = next((m for m in (mode, "heat", "auto") if m in modes), None)
                if target is None and heat_cool_single(st.attributes):
                    target = "heat_cool"
                if target is None:
                    continue
                await self._call("set_hvac_mode", eid, hvac_mode=target)
            value = temp
            lo, hi = st.attributes.get("min_temp"), st.attributes.get("max_temp")
            if isinstance(lo, (int, float)):
                value = max(value, lo)
            if isinstance(hi, (int, float)):
                value = min(value, hi)
            value = self.rt.clamp(st, round((value + self.rt.offset(eid)) * 2) / 2) if self.rt.offset(eid) else value
            await self._call("set_temperature", eid, temperature=value)
            self.rt.noted(eid, value)

    async def _plan_apply_if_due(self, force: bool = False) -> None:
        """Plan- oder Absenktemperatur setzen, wenn sich das Ziel geändert hat."""
        target = self._current_target()
        if target is None:
            return
        key, temp, turn_on = target
        if self.active or self._heating_off() or self.heater.thermo_off_active or self.rt.cutting:
            return  # Fenster offen, Heizung aus, Elektroheizer läuft oder Ziel erreicht: später erneut prüfen
        if not force and key == self._plan_key:
            return
        vorher, alter_key = self._soll_jetzt(), None if force else self._plan_key
        await self._plan_apply(temp, turn_on)
        self._plan_key = key
        heizung_protokoll.ziel(self, alter_key, key, vorher, temp)   # next2 N7
        await self._save()
        self._signal()

    async def async_set_away(self, temp: float | None) -> None:
        """Absenkung bei Abwesenheit oder Urlaub ein- oder ausschalten."""
        if temp is None:
            if self._away_temp is None:
                return
            saved, self._away_saved, self._away_temp = self._away_saved, {}, None
            self._plan_key = None
            await self._save()
            self._signal()
            if self._plan_enabled():
                await self._plan_apply_if_due(force=True)
            elif not self.active and not self._heating_off():
                for eid, value in saved.items():  # ohne Plan: vorherige Temperaturen zurück
                    st = self.hass.states.get(eid)
                    if st is not None and is_heating(st):
                        await self._call("set_temperature", eid, temperature=value)
            return
        if self._away_temp is None:  # Eintritt: aktuelle Solltemperaturen merken
            self._away_saved = {}
            for eid in self.cfg[CONF_THERMOSTATS]:
                st = self.hass.states.get(eid)
                value = st.attributes.get("temperature") if st else None
                if st is not None and is_heating(st) and isinstance(value, (int, float)):
                    self._away_saved[eid] = float(value)
        self._away_temp = float(temp)
        self._plan_key = None
        await self._save()
        self._signal()
        await self._plan_apply_if_due(force=True)

    def reasons(self) -> list[dict[str, str]]:
        """Gründe für den aktuellen Zustand, für den Knopf „Warum?“ im Dashboard."""
        cfg, hass, now = self.cfg, self.hass, dt_util.now()
        out: list[dict[str, str]] = []

        def add(level: str, text: str) -> None:
            out.append({"s": level, "t": text})

        def span(seconds: float) -> str:
            return f"{int(seconds)} Sek." if seconds < 60 else f"{int(round(seconds / 60))} Min."

        def deg(value: float) -> str:
            return f"{value:.1f} °C".replace(".", ",")

        blocked, cold = self._blocked_now(), self._outdoor_ok()
        if not self.enabled:
            add("warn", "Der Schalter „Fensterregelung“ ist ausgeschaltet")
        opened = []
        for eid in cfg[CONF_WINDOWS]:
            st = hass.states.get(eid)
            if st and st.state in (STATE_ON, "open"):
                opened.append((st.attributes.get("friendly_name", eid), dt_util.as_local(st.last_changed)))
        delay = float(cfg.get(CONF_OPEN_DELAY, DEFAULT_OPEN_DELAY))
        explained = False  # Sperrzeit bzw. Außentemperatur wurden schon als Grund genannt
        if opened:
            for name, since in opened[:3]:
                add("warn", f"{name} ist seit {since:%H:%M} Uhr offen ({span(max((now - since).total_seconds(), 0))})")
            if self.active and self._paused_since:
                since = dt_util.as_local(self._paused_since)
                add("ok", f"Verzögerung von {span(delay)} erreicht: Heizung pausiert seit {since:%H:%M} Uhr")
            elif self.enabled:
                if self._weiter:
                    add("info", "Die Pause wurde zurückgenommen: Der Raum heizt weiter, bis das Fenster einmal zu war")
                    explained = True
                elif blocked:
                    add("info", "Sperrzeit ist aktiv: Die Heizung wird nicht pausiert")
                    explained = True
                elif not cold:
                    add("info", "Es ist draußen nicht kalt genug: Die Heizung wird nicht pausiert")
                    explained = True
                elif self._heating_off():
                    add("info", "Der Heizungs-Sensor meldet „Heizung aus“: Es wird nichts pausiert")
                else:
                    left = max(delay - (now - min(s for _, s in opened)).total_seconds(), 0)
                    if cfg.get(CONF_ACTION) == ACTION_KEEP:
                        add("info", "Die Heizung bleibt bei offenem Fenster unverändert (so eingestellt)")
                    else:
                        add("info", f"Die Heizung pausiert in etwa {span(left)}" if left else "Die Heizung wird gleich pausiert")
        elif weg := self._kontakte_weg():
            add("warn", f"Fensterkontakt ohne Verbindung: Das Fenster war zuletzt offen und gilt 30 Minuten weiter als offen ({len(weg)} {'Kontakt' if len(weg) == 1 else 'Kontakte'})")
        else:
            add("ok", "Alle Fenster sind geschlossen")
            if self.active:
                add("info", f"Die Heizung startet nach {span(float(cfg.get(CONF_CLOSE_DELAY, DEFAULT_CLOSE_DELAY)))} wieder")
        if cfg.get(CONF_OUTDOOR_SENSOR) and not explained:
            out_t = self._outdoor_temp()
            if out_t is not None:
                limit = float(cfg.get(CONF_OUTDOOR_MAX, DEFAULT_OUTDOOR_MAX))
                if out_t < limit:
                    add("ok" if opened else "info", f"Außentemperatur {deg(out_t)} liegt unter der Schwelle von {deg(limit)}")
                else:
                    add("info", f"Außentemperatur {deg(out_t)} liegt nicht unter der Schwelle von {deg(limit)}: Es wird nicht pausiert")
        if cfg.get(CONF_BLOCK_FROM) and cfg.get(CONF_BLOCK_TO) and not (blocked and explained):
            span_txt = f"{str(cfg[CONF_BLOCK_FROM])[:5]} bis {str(cfg[CONF_BLOCK_TO])[:5]} Uhr"
            add("info", f"Sperrzeit {span_txt} ist {'aktiv' if blocked else 'nicht aktiv'}")
        states = [hass.states.get(e) for e in cfg[CONF_THERMOSTATS]]
        heating = [s for s in states if s is not None and is_heating(s)]
        if heating:
            add("info", f"{len(heating)} von {len(states)} Thermostaten im Heizbetrieb")
        elif not self.active:
            add("info", "Die Thermostate stehen auf „aus“, es gibt nichts zu regeln")
        if self.wk.ohne_wirkung:
            add("warn", "Es heizt seit einer Stunde, aber der Raum wird nicht wärmer: Ventil klemmt oder die Heizung ist kalt")
        if self._heating_off() and not opened:
            add("info", "Der Heizungs-Sensor meldet „Heizung aus“: Es bleibt nur die Fenstermeldung")
        if self.rt.cutting:
            add("ok", "Raumsensor hat das Ziel erreicht: Thermostate sind aus, ab 0,5 K darunter heizen sie wieder")
        if self.rt.comp_on and self.sensor_temp() is not None and not self.rt.cutting:
            offs = [self.rt.offset(e) for e in cfg[CONF_THERMOSTATS] if e in self.rt.ema and not self.rt.ext_active(e)]
            if self._current_target() is None:
                add("info", "Offset-Ausgleich wartet: Er wirkt nur mit Heizplan oder Abwesenheit")
            elif offs:
                big = max(offs, key=abs)
                add("info", f"Offset-Ausgleich: Thermostat misst {abs(big):.1f} K {'mehr' if big >= 0 else 'weniger'} als der Raum, Soll wird angepasst".replace(".", ","))
        if any(self.rt.ext_active(e) for e in cfg[CONF_THERMOSTATS]):
            add("info", "Der Raumsensor wird an das Thermostat gesendet, es bekommt das echte Ziel")
        if self.sensor_alt():
            std = round((now.timestamp() - (self._fg.get("zuletzt") or now.timestamp())) / 3600)
            add("warn", f"Raumfühler meldet sich seit {std} Stunden nicht: Das Thermostat regelt allein, bitte Batterie prüfen")
        elif (self.rt.comp_on or self.rt.cut_on or self.rt.ext_on) and cfg.get(CONF_ROOM_TEMP) and self.sensor_temp() is None:
            add("warn", "Raumsensor liefert keinen Wert: Die Thermostate regeln wieder allein")
        if self._away_temp is not None:
            add("warn", f"Abwesenheit oder Urlaub: Absenkung auf {deg(self._away_temp)}")
        self.pr.reasons(add)
        if self._plan["entries"]:
            if self._plan["enabled"] and self._halten and (p := self.plan_current()) and self._haelt(p[0]):
                add("info", f"Heizplan zurückgenommen: bleibt auf {deg(self._halten['temp'])} bis zum nächsten Schaltpunkt")
            if self._plan["enabled"]:
                cur, nxt = self.plan_current(), self.plan_next()
                if cur and nxt:
                    (_, ntemp), mins = nxt
                    when = now.replace(second=0, microsecond=0) + timedelta(minutes=mins)
                    gap = (when.date() - now.date()).days
                    day = "" if gap == 0 else "morgen " if gap == 1 else ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"][when.weekday()] + " "
                    if self.wk.kette and self.wk.kette["schritte"]:
                        add("info", kette_text(self.wk.kette))
                    add("info", f"Heizplan: aktuell {deg(cur[1])}, ab {day}{when:%H:%M} Uhr {deg(ntemp)}")
            else:
                add("info", "Der Heizplan ist ausgeschaltet")
        else:
            add("info", "Kein Heizplan eingerichtet")
        return out[:8]

    async def async_minute(self, now) -> None:
        """Einmal je Minute vom Haus-Takt (waermekern.HausTakt)."""
        await self._plan_tick(now)
        self._energy_tick(now)
        if self.wk.minute():
            if self.wk.ohne_wirkung:
                diag_log(self.hass, "warning", "Der Raum wird trotz Heizen seit einer Stunde nicht wärmer: Ventil oder Heizung prüfen.", entity=self.cfg[CONF_THERMOSTATS][0], room=self.entry.title)
            self._signal()

    async def _plan_tick(self, _now) -> None:
        self._fuehler_pruefen()
        self._kontakte_pruefen()
        self._learn_step()
        await self.pr.step()
        await self._plan_apply_if_due()
        await self.rt.tick()

    async def async_set_plan(self, enabled: bool, entries: Any, mode: str | None = None) -> None:
        clean = normalize_entries(entries)
        mode = mode if mode in PLAN_MODES else self._plan.get("mode", "heat")
        self._plan = {"enabled": bool(enabled and clean), "entries": clean, "mode": mode}
        self._plan_key = self._halten = None
        await self._save()
        self._signal()
        await self._plan_apply_if_due(force=True)

    async def async_set_plan_enabled(self, enabled: bool) -> None:
        self._plan["enabled"] = bool(enabled and self._plan["entries"])
        self._plan_key = None
        await self._save()
        self._signal()
        await self._plan_apply_if_due(force=True)

    def _energy_step(self) -> None:
        """Energie seit dem letzten Schritt aufaddieren (nur während einer Pause)."""
        now = self._roll()
        last, self._last_tick = self._last_tick, now
        if not self.active or last is None:
            return
        dt = min(max((now - last).total_seconds(), 0.0), 300.0)
        soll = self._indoor_target()
        plus = pause_spart(self.room_power_kw(), dt / 3600, self.room_temperature(), soll)
        self._kwh += plus
        self._pause["kwh"] = float(self._pause.get("kwh") or 0.0) + plus

    def _pause_ende(self) -> None:
        """Nach dem Lüften holt der Raum Wärme nach: Sie wird von der Ersparnis dieser Pause abgezogen."""
        ab = min(nachheizen(float(self.cfg.get(CONF_ROOM_AREA) or 0), self._pause.get("temp"), self.room_temperature()), float(self._pause.get("kwh") or 0.0))
        self._kwh, self._pause = max(self._kwh - ab, 0.0), {}

    def spar_info(self) -> dict[str, Any]:
        """Geschätzte Ersparnis durch Fensterpausen für die Oberfläche: Menge und kWh je Zeitraum."""
        f = self.fuel_info()
        z = {k: [round(self.kwh(k) * f["faktor"], 2), round(self.kwh(k), 2)] for k in ("day", "month", "year", "total")}
        return {**z, "brennstoff": f["brennstoff"], "menge_pro_kwh": round(f["faktor"], 5), "pausen": self.pauses_today, "kw": round(self.room_power_kw(), 2), "neu_ab": self._spar_neu}

    def _waerme_step(self) -> None:
        """Jede Minute: Wärme zählen, die der Raum gerade bekommt (Schätzung aus Ventilöffnung und Heizleistung)."""
        now = dt_util.now()
        dt, self._w_tick = min(max((now - (self._w_tick or now)).total_seconds(), 0.0), 300.0), now
        self.waerme.wechsel(now.date().isoformat(), (now.date() - timedelta(days=1)).isoformat())
        auf, aussen, innen = self.ventil_auf(), self._outdoor_now(), self.room_temperature()
        takt = self.hass.data.get(DOMAIN, {}).get("takt")
        f = takt.faktor if takt is not None and self.fuel_info()["brennstoff"] == "erdgas" else 1.0   # Abgleich mit dem Gaszähler
        kw = self.room_power_kw(innen if innen is not None else 20.0) * f
        self.waerme.plus(now.hour, kw * auf * dt / 3600, aussen)
        if auf > 0 or now.minute == 0:
            self._store.async_delay_save(self._data, 300)

    def waerme_info(self, tage: int = 14) -> dict[str, Any]:
        now = dt_util.now()
        g = self.waerme.gestern_bis(now.hour, now.minute)
        return {"heute": round(self.waerme.heute(), 2), "gestern_bis": round(g, 2) if g is not None else None,
                "kern": self.wk.info(), "tage": self.waerme.verlauf([(now.date() - timedelta(days=i)).isoformat() for i in range(tage - 1, 0, -1)])}

    @callback
    def _energy_tick(self, _now) -> None:
        self._energy_step()
        self._waerme_step()
        if self.active:
            self._store.async_delay_save(self._data, 120)
            self._signal()

    @property
    def pauses_today(self) -> int:
        self._roll()
        return self._pauses

    @property
    def paused_since(self):
        return self._paused_since

    def _signal(self) -> None:
        async_dispatcher_send(self.hass, SIGNAL_UPDATE.format(self.entry.entry_id))

    def _data(self) -> dict[str, Any]:
        return {
            "saved": self._saved,
            "paused_since": self._paused_since.isoformat() if self._paused_since else None,
            "day": self._day,
            "seconds": self._seconds,
            "pauses": self._pauses,
            "history": self._history,
            "archived": self._archived,
            "kwh": round(self._kwh, 4),
            "kwh_history": self._kwh_history,
            "kwh_archived": round(self._kwh_archived, 4),
            "plan": self._plan,
            "plan_key": self._plan_key,
            "away_temp": self._away_temp,
            "away_saved": self._away_saved,
            "weiter": self._weiter,
            "halten": self._halten,
            "learn": self._learn,
            "last_aired": self._last_aired,
            "heater": self.heater.data(),
            "waerme": self.waerme.daten(),
            "wk": self.wk.daten(),
            "spar_neu": self._spar_neu,
            "pause": self._pause,
            "win_offen": [k for k, v in self._win.items() if v.get("offen")],
            "fg_pausen": self._fg["pausen"],
            "rt": self.rt.data(),
            "pr": self.pr.data(),
        }

    async def _save(self) -> None:
        await self._store.async_save(self._data())

    # --- Logik -------------------------------------------------------------
    def _any_open(self) -> bool:
        """Ist ein Fenster offen? Ein Kontakt ohne Verbindung behält 30 Minuten seinen letzten Stand (kern/fuehler_logic.py)."""
        jetzt, offen = dt_util.now().timestamp(), False
        for eid in self.cfg[CONF_WINDOWS]:
            st = self.hass.states.get(eid)
            z, w = st.state if st else None, self._win.setdefault(eid, {"offen": False, "weg": None})
            if z in (None, "unavailable", "unknown"):
                if w["weg"] is None:
                    w["weg"] = jetzt
            else:
                w["offen"], w["weg"] = z in (STATE_ON, "open"), None
            offen = kontakt_offen(z, w["offen"], jetzt - w["weg"] if w["weg"] is not None else None) or offen
        return offen

    def _kontakte_weg(self) -> list[str]:
        """Kontakte ohne Verbindung, deren Fenster zuletzt offen war."""
        return [e for e in self.cfg[CONF_WINDOWS] if (w := self._win.get(e)) and w["offen"] and w["weg"] is not None]

    def _kontakte_pruefen(self) -> None:
        """Jede Minute: Ist die Frist für einen Kontakt ohne Verbindung abgelaufen, gilt das Fenster nicht mehr als offen."""
        jetzt = dt_util.now().timestamp()
        ab = [e for e in self._kontakte_weg() if jetzt - self._win[e]["weg"] >= KONTAKT_HALT]
        if not ab:
            return
        for e in ab:
            self._win[e]["offen"] = False
        diag_log(self.hass, "warning", f"Fensterkontakt seit 30 Minuten nicht erreichbar: {', '.join(ab)}. Die Heizung richtet sich nicht mehr nach ihm.", entity=ab[0], room=self.entry.title)
        self._was_open = self._any_open()
        self._evaluate()
        self._signal()

    @callback
    def _window_changed(self, event: Event) -> None:
        is_open = self._any_open()
        if self._was_open and not is_open:  # gelüftet: Zeitpunkt merken (übersteht Neustarts)
            self._last_aired = dt_util.now().isoformat()
            self._store.async_delay_save(self._data, 30)
            self._signal()
        self._was_open = is_open
        if is_open and self.heater.stage > 0:  # Elektroheizer sofort stoppen
            pv = self.hass.data.get(DOMAIN, {}).get("pv")
            if pv is not None:
                self.hass.async_create_task(pv.async_evaluate())
        self._evaluate()

    @callback
    def _thermostat_changed(self, event: Event) -> None:
        self._signal()

    @callback
    def _evaluate(self) -> None:
        self._cancel_timer()
        self._update_notify()  # Fenstermeldung gilt auch, wenn die Heizung aus ist
        if not self.enabled:
            return
        is_open = self._any_open()
        if self._weiter and not is_open and all((st := self.hass.states.get(e)) is not None and st.state not in ("unavailable", "unknown") for e in self.cfg[CONF_WINDOWS]):
            self._weiter = False  # Fenster war einmal zu: ab jetzt zählt es wieder
            self._store.async_delay_save(self._data, 30)
        if is_open and not self.active and not self._heating_off() and not self._weiter:
            delay = self.cfg.get(CONF_OPEN_DELAY, DEFAULT_OPEN_DELAY)
            self._timer = async_call_later(self.hass, delay, self._suppress)
        elif not is_open and self.active:
            delay = self.cfg.get(CONF_CLOSE_DELAY, DEFAULT_CLOSE_DELAY)
            self._timer = async_call_later(self.hass, delay, self._restore)

    def _cancel_timer(self) -> None:
        if self._timer:
            self._timer()
            self._timer = None

    def _blocked_now(self) -> bool:
        """Sperrzeit: in dieser Zeit wird nichts abgeschaltet."""
        start = self.cfg.get(CONF_BLOCK_FROM)
        end = self.cfg.get(CONF_BLOCK_TO)
        if not start or not end or start == end:
            return False
        now = dt_util.now().strftime("%H:%M:%S")
        if start < end:
            return start <= now < end
        return now >= start or now < end

    def _outdoor_ok(self) -> bool:
        """True, wenn es draußen kalt genug ist (oder kein Sensor gewählt)."""
        eid = self.cfg.get(CONF_OUTDOOR_SENSOR)
        if not eid:
            return True
        st = self.hass.states.get(eid)
        try:
            return float(st.state) < float(
                self.cfg.get(CONF_OUTDOOR_MAX, DEFAULT_OUTDOOR_MAX)
            )
        except (AttributeError, ValueError, TypeError):
            return True

    def _cancel_notify(self) -> None:
        if self._notify_timer:
            self._notify_timer()
            self._notify_timer = None

    def _update_notify(self) -> None:
        minutes = self.cfg.get(CONF_NOTIFY_AFTER) or 0
        if not minutes or not self.cfg.get(CONF_NOTIFY_SERVICE) or not self.enabled:
            self._cancel_notify()
            return
        if self._any_open():
            if self._notify_timer is None and not self._notified:
                self._notify_timer = async_call_later(
                    self.hass, float(minutes) * 60, self._send_notify
                )
        else:
            self._cancel_notify()
            self._notified = False

    async def _send_notify(self, _now) -> None:
        self._notify_timer = None
        if not self._any_open():
            return
        self._notified = True
        raw = self.cfg[CONF_NOTIFY_SERVICE]
        if isinstance(raw, str):  # ältere Einträge: Text mit Komma
            raw = re.split(r"[,;\s]+", raw)
        services = [x for x in raw if x]
        minutes = int(float(self.cfg.get(CONF_NOTIFY_AFTER) or 0))
        open_names = []
        for eid in self.cfg[CONF_WINDOWS]:
            st = self.hass.states.get(eid)
            if st and st.state in (STATE_ON, "open"):
                open_names.append(st.attributes.get("friendly_name", eid))
        values = {
            "raum": self.entry.title,
            "minuten": minutes,
            "fenster": ", ".join(open_names),
        }
        template = self.cfg.get(CONF_NOTIFY_MESSAGE) or DEFAULT_NOTIFY_MESSAGE
        payload: dict[str, Any] = {"message": _render(template, values)}
        title = _render(self.cfg.get(CONF_NOTIFY_TITLE) or "", values).strip()
        if title:
            payload["title"] = title
        from .melden import empfaenger, senden  # noqa: PLC0415 - next2 N11

        for service in empfaenger(self.hass, "fenster", [x if "." in x else f"notify.{x}" for x in services]):
            domain, _, name = service.partition(".")
            if not self.hass.services.has_service(domain, name):
                # Dienst gibt es nicht (mehr), z. B. Handy-App neu eingerichtet: kein Fehlerbericht, nur ein Hinweis im Raum
                _LOGGER.warning("Benachrichtigung: %s.%s gibt es nicht mehr – bitte im Raum %s neu wählen", domain, name, self.entry.title)
                diag_log(self.hass, "warning", f"Benachrichtigungsdienst {domain}.{name} gibt es nicht mehr – bitte in den Raum-Einstellungen neu wählen", room=self.entry.title)
                continue
            try:
                await senden(self.hass, service, payload, "fenster", themen=[f"fenster:{n}" for n in open_names], blocking=True)
            except Exception:  # noqa: BLE001
                _LOGGER.exception("Benachrichtigung über %s fehlgeschlagen", service)
                diag_log(self.hass, "error", f"Benachrichtigung über {service} fehlgeschlagen", room=self.entry.title)

    async def async_set_enabled(self, enabled: bool) -> None:
        self.enabled = enabled
        if not enabled and self.active:
            self._cancel_timer()
            await self._restore(None)
        else:
            self._evaluate()
        self._signal()

    async def _suppress(self, _now) -> None:
        self._timer = None
        if not self.enabled or not self._any_open() or self._heating_off() or self._weiter:
            return
        if self.cfg.get(CONF_ACTION, ACTION_OFF) == ACTION_KEEP:
            self._signal()  # nur Fenstermeldung: Thermostate, Heizplan und Abwesenheit bleiben, wie sie sind
            return
        if self.heater.thermo_off_active:  # Thermostate wurden für den Elektroheizer abgestellt
            await self.heater.restore_thermostats()
        if self._blocked_now() or not self._outdoor_ok():
            # später erneut prüfen, solange das Fenster offen bleibt
            self._timer = async_call_later(self.hass, RECHECK_SECONDS, self._suppress)
            return
        self._retry_clear()  # nichts aus der Zeit davor nachschicken
        self._cancel_pending()
        cfg = self.cfg
        for eid in cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            # nur Thermostate im Heizbetrieb (heat/auto) werden angefasst;
            # "off" und alle anderen Modi bleiben unberührt
            if st is None or not is_heating(st):
                continue
            # Ein Thermostat, das vom letzten Mal noch vorgemerkt ist (war beim Zurückstellen nicht erreichbar), behält seinen echten
            # früheren Stand; sonst würde die Absenkung (z. B. 5 °C) als „früherer Stand“ gemerkt.
            self._saved.setdefault(eid, {
                "hvac_mode": st.state,
                "temperature": st.attributes.get("temperature"),
            })
            if cfg.get(CONF_ACTION, ACTION_OFF) == ACTION_OFF and STATE_OFF in (
                st.attributes.get("hvac_modes") or []
            ):
                await self._call("set_hvac_mode", eid, hvac_mode=STATE_OFF)
            elif cfg.get(CONF_ACTION, ACTION_OFF) == ACTION_OFF and hs_logic(hs_lookup(self.hass, eid))["off_min"]:
                # Gerät ohne echten Aus-Zustand (z. B. Homematic IP, Shelly TRV, Danfoss Ally): kleinste Temperatur
                low = st.attributes.get("min_temp")
                await self._call("set_temperature", eid, temperature=low if isinstance(low, (int, float)) else 5)
            else:
                await self._call(
                    "set_temperature",
                    eid,
                    temperature=cfg.get(CONF_SETBACK_TEMP, DEFAULT_SETBACK_TEMP),
                )
        if self._saved and not self.active:
            self.active = True
            self._paused_since = self._roll()
            self._last_tick = self._paused_since
            self._pause = {"temp": self.room_temperature(), "kwh": 0.0}
            self._pauses += 1
            sperre = f"{str(cfg[CONF_BLOCK_FROM])[:5]} und {str(cfg[CONF_BLOCK_TO])[:5]} Uhr" if cfg.get(CONF_BLOCK_FROM) and cfg.get(CONF_BLOCK_TO) else ""
            heizung_protokoll.pausiert(self, float(cfg.get(CONF_OPEN_DELAY, DEFAULT_OPEN_DELAY)), self._outdoor_temp() if cfg.get(CONF_OUTDOOR_SENSOR) else None,
                                       float(cfg.get(CONF_OUTDOOR_MAX, DEFAULT_OUTDOOR_MAX)), sperre)   # next2 N7
        await self._save()
        self._signal()

    async def _restore_thermostats(self) -> dict[str, dict[str, Any]]:
        """Gemerkte Thermostate auf ihren früheren Stand stellen. Zurück kommen die, die gerade nicht erreichbar waren: Sie bleiben vorgemerkt."""
        pending: dict[str, dict[str, Any]] = {}
        for eid, data in self._saved.items():
            st = self.hass.states.get(eid)
            if st is None or st.state in ("unavailable", "unknown"):
                pending[eid] = data
                continue
            resume = data["hvac_mode"] == "auto" and "auto" in (st.attributes.get("hvac_modes") or []) and hs_logic(hs_lookup(self.hass, eid))["auto_resume"]
            if st.state != data["hvac_mode"] or resume:
                # Zeitplan-Geräte (tado, Homematic IP, FRITZ!): Automatik erneut setzen beendet die manuelle Übersteuerung
                await self._call("set_hvac_mode", eid, hvac_mode=data["hvac_mode"])
            if resume:
                continue
            if data.get("temperature") is not None:
                await self._call("set_temperature", eid, temperature=data["temperature"])
        return pending

    def _cancel_pending(self) -> None:
        for attr in ("_pending_timer", "_verify_timer"):
            t = getattr(self, attr)
            if t:
                t()
                setattr(self, attr, None)

    def _after_restore(self, pending: dict[str, dict[str, Any]]) -> None:
        """Nach dem Zurückstellen: nicht erreichbare Thermostate später noch einmal, alle anderen zur Kontrolle prüfen."""
        self._cancel_pending()
        if pending:
            diag_log(self.hass, "warning", f"Thermostat nicht erreichbar, wird später zurückgestellt: {', '.join(pending)}", room=self.entry.title)
            self._pending_timer = async_call_later(self.hass, PENDING_SECONDS, self._retry_pending)
        else:
            self._pending_n = 0
            self._verify_timer = async_call_later(self.hass, VERIFY_SECONDS, self._verify)

    async def _retry_pending(self, _now) -> None:
        """Ein beim Zurückstellen nicht erreichbares Thermostat noch einmal zurückstellen, solange das Fenster zu ist."""
        self._pending_timer = None
        if self.active or not self._saved:
            return
        if self._any_open():  # Fenster wieder offen: der nächste Durchlauf stellt alle gemeinsam zurück
            return
        self._pending_n += 1
        pending = await self._restore_thermostats()
        self._saved = pending
        await self._save()
        self._signal()
        if pending and self._pending_n < PENDING_TRIES:
            self._pending_timer = async_call_later(self.hass, PENDING_SECONDS, self._retry_pending)
        else:
            self._pending_n = 0
            self._saved = {}
            await self._save()

    async def _verify(self, _now) -> None:
        """Prüft, ob nach dem Zurückstellen keine Absenkung hängen geblieben ist (manche Geräte übernehmen den Befehl nicht)."""
        self._verify_timer = None
        if not self.enabled or self.active or self._any_open() or self._heating_off():
            return
        low = self.cfg.get(CONF_SETBACK_TEMP, DEFAULT_SETBACK_TEMP)
        for eid in self.cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            if st is None or not is_heating(st):
                continue
            cur, want = st.attributes.get("temperature"), self._last_restored.get(eid)
            mn = st.attributes.get("min_temp")
            if not isinstance(cur, (int, float)) or not isinstance(want, (int, float)) or want <= cur + 0.4:
                continue
            if cur <= low + 0.1 or (isinstance(mn, (int, float)) and cur <= mn + 0.1):  # hängt noch auf der Absenkung, nicht vom Nutzer verstellt
                diag_log(self.hass, "warning", f"{eid} stand nach dem Fenster noch auf {cur} °C, wird erneut auf {want} °C gestellt", entity=eid, room=self.entry.title)
                await self._call("set_temperature", eid, temperature=want)

    async def _restore(self, _now) -> None:
        self._timer = None
        self._retry_clear()  # ein noch offenes „Aus“ darf nicht nach dem Zurückstellen ankommen
        self._last_restored = {e: d.get("temperature") for e, d in self._saved.items()}
        pending = await self._restore_thermostats()
        self._energy_step()
        self._pause_ende()
        now = self._roll()
        pause_min = (now - self._paused_since).total_seconds() / 60 if self._paused_since else 0
        if self._paused_since:
            self._seconds += max((now - self._paused_since).total_seconds(), 0)
            self._paused_since = None
        self._saved = pending
        self.active = False
        await self._save()
        self._signal()
        self._after_restore(pending)
        if self.enabled and not self._any_open():
            heizung_protokoll.heizt_wieder(self, pause_min)   # next2 N7
        await self._plan_apply_if_due()  # nach dem Fenster gilt der aktuelle Plan

    async def _call(self, service: str, entity_id: str, *, attempt: int = 0, before: Any = None, **data: Any) -> None:
        key = (entity_id, service)
        pending = self._retry.pop(key, None)  # ein neuer Befehl ersetzt den ausstehenden alten
        if pending:
            pending()
        if attempt == 0:
            before = self._cmd_mark(service, entity_id)
        try:
            await self.hass.services.async_call(
                "climate", service, {"entity_id": entity_id, **data}, blocking=True
            )
        except Exception as err:  # noqa: BLE001
            if geraetefehler(err) and not isinstance(err, ServiceValidationError):
                self._call_rejected(service, entity_id, attempt, before, err, data)
                return
            _LOGGER.exception("climate.%s für %s fehlgeschlagen", service, entity_id)
            diag_log(self.hass, "error", f"climate.{service} für {entity_id} fehlgeschlagen: {err}", entity=entity_id, room=self.entry.title)
        else:
            if service == "set_temperature":
                diag_expect(self.hass, entity_id, temperature=data.get("temperature"))
            elif service == "set_hvac_mode":
                diag_expect(self.hass, entity_id, hvac_mode=data.get("hvac_mode"))

    def _cmd_mark(self, service: str, entity_id: str) -> Any:
        """Der Wert, den der Befehl ändern soll – None, solange das Gerät nicht erreichbar ist."""
        st = self.hass.states.get(entity_id)
        if st is None or st.state in ("unavailable", "unknown"):
            return None
        return st.state if service == "set_hvac_mode" else st.attributes.get("temperature")

    def _call_rejected(self, service: str, entity_id: str, attempt: int, before: Any, err: Any, data: dict[str, Any]) -> None:
        """Gerät oder Integration lehnt ab (Funk, Hub, Cloud): kein Programmfehler. Später noch einmal versuchen."""
        if attempt >= len(CMD_RETRY):
            _LOGGER.warning("climate.%s für %s nach %s Versuchen fehlgeschlagen: %s", service, entity_id, attempt + 1, scrub(err))
            diag_log(self.hass, "error", f"climate.{service} für {entity_id} nach {attempt + 1} Versuchen fehlgeschlagen: {err}", entity=entity_id, room=self.entry.title)
            return
        wait = CMD_RETRY[attempt]
        _LOGGER.warning("climate.%s für %s abgelehnt, neuer Versuch in %s s: %s", service, entity_id, wait, scrub(err))

        async def _again(_now) -> None:
            self._retry.pop((entity_id, service), None)
            mark = self._cmd_mark(service, entity_id)
            if self._heating_off() or (before is not None and mark is not None and mark != before):
                return  # inzwischen anders verstellt: nichts mehr nachschicken
            if mark is None:  # noch nicht erreichbar: zählt als Fehlversuch
                self._call_rejected(service, entity_id, attempt + 1, before, err, data)
                return
            await self._call(service, entity_id, attempt=attempt + 1, before=before, **data)

        self._retry[(entity_id, service)] = async_call_later(self.hass, wait, _again)

    def _retry_clear(self) -> None:
        for cancel in self._retry.values():
            cancel()
        self._retry.clear()


async def _async_register_panel(hass: HomeAssistant) -> None:
    """Dashboard als Eintrag in der Seitenleiste bereitstellen."""
    store = hass.data.setdefault(DOMAIN, {})
    if not store.get("api"):
        async_register_api(hass)
        async_register_module(hass)
        from .musik import async_register_musik_api  # Modul 23 · Musik (v0.1)
        async_register_musik_api(hass)
        store["api"] = True
    path = os.path.join(os.path.dirname(__file__), "frontend")
    if not store.get("static"):
        try:   # next2 N14: gepackt ausliefern, sonst wie bisher
            from .pack import packen
            await hass.async_add_executor_job(packen, path)
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Oberfläche nicht gepackt", exc_info=True)
        try:
            await hass.http.async_register_static_paths(
                [StaticPathConfig(STATIC_URL, path, True)]
            )
        except RuntimeError:  # Pfad ist bereits registriert
            pass
        store["static"] = True
    if store.get("panel"):
        return
    version = await hass.async_add_executor_job(
        lambda: int(os.path.getmtime(os.path.join(path, "panel.js")))
    )
    try:
        await panel_custom.async_register_panel(
            hass,
            webcomponent_name="fenster-heizung-panel",
            frontend_url_path=PANEL_URL,
            module_url=f"{STATIC_URL}/panel.js?v={version}",
            sidebar_title="Strom & Wärme",
            sidebar_icon="mdi:home-lightning-bolt",
            require_admin=False,
            config={},
            embed_iframe=False,
        )
    except ValueError:  # Panel existiert bereits
        pass
    store["panel"] = True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    if (alt := altdaten(dict(entry.data), dict(entry.options))) is not None:   # Felder aus sehr alten Versionen, einmalig
        hass.config_entries.async_update_entry(entry, data=alt[0], options=alt[1])
    if "raumregeln" not in hass.data.setdefault(DOMAIN, {}):   # Regeln fürs Haus: vor den Räumen, sie bestimmen auch, welche Sensoren es noch gibt
        hass.data[DOMAIN]["raumregeln"] = Raumregeln(hass)
        await hass.data[DOMAIN]["raumregeln"].async_start()
    controller = WindowController(hass, entry)
    entry.runtime_data = controller
    await controller.async_start()
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_reload))
    await _async_register_panel(hass)
    store = hass.data.setdefault(DOMAIN, {})
    if "kern" not in store:  # Neuaufbau P1: gemeinsamer Kern-Dienst (Module an/aus, Stufen); liest die bisherigen Quellen
        from .kern.dienst import KernDienst
        store["kern"] = KernDienst(hass)
        await store["kern"].async_start()
    try:  # Elektroheizer 2.0: Geräteliste; beim ersten Start werden alle Räume übernommen, danach je Raum abgeglichen
        if "heizer" not in store:
            from .heizer import HeizerManager
            store["heizer"] = HeizerManager(hass)
            await store["heizer"].async_start()
        else:
            await store["heizer"].async_sync_room(entry)
    except Exception:  # noqa: BLE001 - die Liste ist ein Verzeichnis, die Regelung läuft auch ohne sie
        _LOGGER.warning("Geräteliste der Elektroheizer nicht abgeglichen", exc_info=True)
    from .garten_abbau import async_abbau  # Modul 10 wird neu gebaut: Ventile aus, alte Daten einmalig löschen
    await async_abbau(hass)
    if "verlauf" not in store:
        store["verlauf"] = Verlauf(hass)
        await store["verlauf"].async_start()
    if "presence" not in store:
        store["presence"] = PresenceManager(hass)
        await store["presence"].async_start()
        try:
            from .presence import async_register_services as pres_services
            pres_services(hass)  # Dienst anwesenheit_setzen für eigene Automationen
        except Exception:  # noqa: BLE001 - Dienste sind ein Zusatz, der Start darf daran nie scheitern
            _LOGGER.warning("Dienst anwesenheit_setzen nicht angemeldet", exc_info=True)
    if "general" not in store:
        store["general"] = GeneralManager(hass)
        await store["general"].async_start()
    if "diag" not in store:
        store["diag"] = DiagManager(hass)
        await store["diag"].async_start()
    if "pv" not in store:
        store["pv"] = PvManager(hass)
        await store["pv"].async_start()
    if "wasser" not in store:
        store["wasser"] = WasserManager(hass)
        await store["wasser"].async_start()
    if "musik" not in store:  # Modul 23 · Musik (v0.1): Datenbank, Stream-Adresse, Musik-Backend in der Seitenleiste
        try:
            from .musik import MusikKern
            store["musik"] = MusikKern(hass)
            await store["musik"].async_start()
        except Exception:  # noqa: BLE001 – Musik ist optional, der Rest läuft weiter
            _LOGGER.warning("Musik-Kern nicht gestartet", exc_info=True)
    if "geraete" not in store:
        store["geraete"] = GeraeteManager(hass)
        await store["geraete"].async_start()
    if "tibber" not in store:
        store["tibber"] = TibberManager(hass)
        await store["tibber"].async_start()
    if "octopus" not in store:
        store["octopus"] = OctopusManager(hass)
        await store["octopus"].async_start()
    if "extbak" not in store:
        store["extbak"] = ExtBackup(hass)
        await store["extbak"].async_start()
    if "tikko" not in store:
        store["tikko"] = TikkoManager(hass)
        await store["tikko"].async_start()
    if "wallbox" not in store:
        store["wallbox"] = WallboxManager(hass)
        await store["wallbox"].async_start()
    if "wetter" not in store:
        store["wetter"] = WetterManager(hass)
        await store["wetter"].async_start()
    if "haus" not in store:  # nach general, wasser und wetter: übernimmt deren Werte einmalig
        store["haus"] = HausManager(hass)
        await store["haus"].async_start(await _api_version(hass))
    if "tarif" not in store:  # Modul 14: Tarif-Dienst, nach Tibber und Haus-Werten
        from .tarif import TarifManager
        store["tarif"] = TarifManager(hass)
        await store["tarif"].async_start()
    if "solar" not in store:
        store["solar"] = SolarManager(hass)
        await store["solar"].async_start()
    if "batterie" not in store:  # Modul 13: Speicher über den Zendure Manager steuern (braucht Haus-Werte und Wallbox)
        from .batterie import BatterieManager
        store["batterie"] = BatterieManager(hass)
        await store["batterie"].async_start()
    if "beschattung" not in store:  # Modul 6: Rollläden (braucht Räume und Wetter)
        from .beschattung import BeschattungManager
        store["beschattung"] = BeschattungManager(hass)
        await store["beschattung"].async_start()
    if "labs" not in store:
        store["labs"] = LabsManager(hass)
        await store["labs"].async_start()
    if "entfeuchter" not in store:
        store["entfeuchter"] = EntfeuchterManager(hass)
        await store["entfeuchter"].async_start()
    if "fluss" not in store:
        store["fluss"] = FlussManager(hass)
        await store["fluss"].async_start()
    if "tags" not in store:
        store["tags"] = TagManager(hass)
        await store["tags"].async_start()
    if "tablet" not in store:
        store["tablet"] = TabletManager(hass)
        await store["tablet"].async_start()
    if "sponsor" not in store:
        store["sponsor"] = SponsorManager(hass)
        await store["sponsor"].async_start()
    if "erfolge" not in store:  # Lounge 2.0 (L4): Erfolge zählen ab dem Start, Bonus einmalig aus dem Verlauf
        from .erfolge import ErfolgeManager
        store["erfolge"] = ErfolgeManager(hass)
        await store["erfolge"].async_start()
    if "rangliste" not in store:  # Rangliste der Erfolge: nur nach ausdrücklicher Zustimmung in der Lounge
        from .rangliste import Rangliste
        store["rangliste"] = Rangliste(hass)
        await store["rangliste"].async_start()
    if "wishes" not in store:  # Lounge 2.0 (L6): Wünsche, Abstimmung, „Was kommt“ (Abruf nur beim Öffnen der Seite)
        from .wishes import WishesManager
        store["wishes"] = WishesManager(hass)
        await store["wishes"].async_start()
    if "bilder" not in store:  # Lounge 2.0 (L3): Meine Bilder (eigener Ordner, nur über angemeldete Befehle)
        from .bilder import BilderManager
        store["bilder"] = BilderManager(hass)
    if "ebuch" not in store:  # Haus-Energiebuch (alle 20 s), braucht die Haus-Werte
        from .energiebuch import EnergiebuchManager
        store["ebuch"] = EnergiebuchManager(hass)
        await store["ebuch"].async_start()
    if "support" not in store:
        from .support import SupportChat
        store["support"] = SupportChat(hass)
        await store["support"].async_start()
    if "fehler" not in store:  # Fehler-Statistik Build 1: Programmfehler lokal sammeln (Fehlerprotokoll), früh starten
        from .fehler import FehlerSammler
        store["fehler"] = FehlerSammler(hass)
        await store["fehler"].async_start()
    if "stats" not in store:  # Versions-Statistik (freiwillig, anonym; sendet nur nach Zustimmung)
        from .stats import VersionStats
        store["stats"] = VersionStats(hass)
        await store["stats"].async_start()
    if "fehlercheck" not in store:  # next2 N17: Fehler-Check, liest nur und läuft nur auf Knopfdruck
        from .fehlercheck import FehlerCheck
        store["fehlercheck"] = FehlerCheck(hass)
    if "fernschalter" not in store:  # Fernschalter: Funktionen ohne Release abschalten (nur Abruf, keine Kennung)
        from .fernschalter import Fernschalter
        store["fernschalter"] = Fernschalter(hass)
        await store["fernschalter"].async_start()
    if "surveys" not in store:  # Umfragen (Abruf abschaltbar; Antworten nur nach „Absenden“)
        from .surveys import Surveys
        store["surveys"] = Surveys(hass)
        await store["surveys"].async_start()
    if "autopilot" not in store:
        from .autopilot import AutopilotManager
        store["autopilot"] = AutopilotManager(hass)
        await store["autopilot"].async_start()
    if "waechter" not in store:
        from .waechter import WaechterManager
        store["waechter"] = WaechterManager(hass)
        await store["waechter"].async_start()
    if "coach" not in store:
        from .coach import CoachManager
        store["coach"] = CoachManager(hass)
        await store["coach"].async_start()
    if "briefing" not in store:
        from .briefing import BriefingManager
        store["briefing"] = BriefingManager(hass)
        await store["briefing"].async_start()
    if "sicherheit" not in store:
        store["sicherheit"] = SicherheitManager(hass)
        await store["sicherheit"].async_start()
        try:
            sf_services(hass)  # Modul 11: Dienste quittieren, Melder geprüft, Selbsttest
        except Exception:  # noqa: BLE001 - Dienste sind ein Zusatz, der Start darf daran nie scheitern
            _LOGGER.warning("Dienste von Modul 11 nicht angemeldet", exc_info=True)
    if "mxx" not in store:  # Sponsor-Max-Extras (2026.11.4.4b4): Wohnklima-Zeugnis, Heizkosten je Raum, Wand-Tablet-Extras
        from .mx_extras import MxExtrasManager
        store["mxx"] = MxExtrasManager(hass)
        await store["mxx"].async_start()
        store["mxx"].sync_later(20)
    if "wartung" not in store:
        from .wartung import WartungManager
        store["wartung"] = WartungManager(hass)
        await store["wartung"].async_start()
        from .wartung_ent import async_register_services as wa_services
        wa_services(hass)
    if "saison" not in store:  # Weihnachts-Theme (Build 1): Saison, Kerzen, Countdown, Datum simulieren
        from .saison import SaisonManager
        store["saison"] = SaisonManager(hass)
        await store["saison"].async_start()
    if "advent" not in store:  # Weihnachts-Theme (Build 2): Adventskalender
        from .advent import AdventManager, async_register_services as advent_services
        store["advent"] = AdventManager(hass)
        await store["advent"].async_start()
        try:
            advent_services(hass)  # advent_tuer_oeffnen, advent_zuruecksetzen
        except Exception:  # noqa: BLE001 - Dienste sind ein Zusatz, der Start darf daran nie scheitern
            _LOGGER.warning("Dienste des Adventskalenders nicht angemeldet", exc_info=True)
    if "messwerk" not in store:  # liest alle anderen Speicher, deshalb als Letztes
        store["messwerk"] = Messwerk(hass)
        await store["messwerk"].async_start()
    if "module_fest" not in store:  # Module 17, 18, 20, 21 zuletzt: sie nutzen die Dienste aller anderen Module
        store["module_fest"] = FesteModule(hass)
        await store["module_fest"].async_start()
    return True


async def async_alles_neu_laden(hass: HomeAssistant) -> None:
    """Nach dem Einlesen einer Sicherung: alle Räume entladen, offene Schreibaufträge abschließen, alles neu laden.

    Die Seite in der Seitenleiste bleibt stehen, sonst verlöre der Browser sie mitten im Neuladen."""
    store = hass.data.setdefault(DOMAIN, {})
    store["neuladen"] = True
    dran = [e for e in hass.config_entries.async_entries(DOMAIN) if e.state is ConfigEntryState.LOADED]
    weg = []
    try:
        for e in dran:
            if await hass.config_entries.async_unload(e.entry_id):
                weg.append(e)
        await async_alle_fertig(hass)
        for k in ("layout", "layout_store", "n2_user", "n2_user_store", "away", "away_store", "mess_ignore"):   # wird beim nächsten Zugriff frisch gelesen
            store.pop(k, None)
        from .api import _layout  # noqa: PLC0415

        await _layout(hass)
    finally:
        for e in weg:
            try:
                await hass.config_entries.async_setup(e.entry_id)
            except Exception:  # noqa: BLE001 - ein Raum darf die übrigen nicht aufhalten
                _LOGGER.exception("%s ließ sich nach dem Einlesen der Sicherung nicht laden", e.title)
        store.pop("neuladen", None)


async def _reload(hass: HomeAssistant, entry: ConfigEntry) -> None:
    if hass.data.get(DOMAIN, {}).get("neuladen"):   # gleich wird ohnehin alles neu geladen
        return
    ctrl = getattr(entry, "runtime_data", None)
    if ctrl is not None and entry.state is ConfigEntryState.LOADED:
        neu = {**entry.data, **entry.options}
        anders = {k for k in {*neu, *ctrl.stand} if neu.get(k) != ctrl.stand.get(k)}
        if anders <= LEBEND:   # nur Regeln: gelten sofort, die Entitäten des Raums bleiben ohne Unterbrechung da
            ctrl.stand = neu
            if anders:
                await ctrl.async_regeln_geaendert()
            return
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if ok:
        await entry.runtime_data.async_stop()
        if hass.data.get(DOMAIN, {}).get("sp_sensor_owner") == entry.entry_id:  # Solar-Sensoren gehen beim nächsten Laden an diesen oder den nächsten Raum
            hass.data[DOMAIN].pop("sp_sensor_owner", None)
        if hass.data.get(DOMAIN, {}).get("bs_owner") == entry.entry_id:
            hass.data[DOMAIN].pop("bs_owner", None)
        others = [
            e
            for e in hass.config_entries.async_entries(DOMAIN)
            if e.entry_id != entry.entry_id and e.state is ConfigEntryState.LOADED
        ]
        if not others:  # letzter Raum entfernt: Seitenleisten-Eintrag wieder löschen
            if not hass.data.get(DOMAIN, {}).get("neuladen"):
                frontend.async_remove_panel(hass, PANEL_URL, warn_if_unknown=False)
                hass.data.get(DOMAIN, {}).pop("panel", None)
            mk = hass.data.get(DOMAIN, {}).pop("musik", None)
            if mk is not None:  # Modul 23: Datenbank schließen, Musik-Backend aus der Seitenleiste
                await mk.async_stop()
            regeln = hass.data.get(DOMAIN, {}).pop("raumregeln", None)
            if regeln is not None:
                regeln.async_stop()
            takt = hass.data.get(DOMAIN, {}).pop("takt", None)
            if takt is not None:
                takt.async_stop()
            mgr = hass.data.get(DOMAIN, {}).pop("presence", None)
            if mgr is not None:
                mgr.async_stop()
            btm = hass.data.get(DOMAIN, {}).pop("batterie", None)   # vor dem Kern: stellt den Speicher zurück auf Automatik
            if btm is not None:
                await btm.async_stop()
            rbm = hass.data.get(DOMAIN, {}).pop("beschattung", None)   # vor dem Kern: hält eine Fahrt nach Zeit an
            if rbm is not None:
                await rbm.async_stop()
            kern = hass.data.get(DOMAIN, {}).pop("kern", None)
            if kern is not None:
                kern.async_stop()
                if kern.protokoll is not None:
                    await kern.protokoll.async_stop()
            gen = hass.data.get(DOMAIN, {}).pop("general", None)
            if gen is not None:
                gen.async_stop()
            dgm = hass.data.get(DOMAIN, {}).pop("diag", None)
            if dgm is not None:
                dgm.async_stop()
            pvm = hass.data.get(DOMAIN, {}).pop("pv", None)
            if pvm is not None:
                pvm.async_stop()
            wwm = hass.data.get(DOMAIN, {}).pop("wasser", None)
            if wwm is not None:
                wwm.async_stop()
            gsm = hass.data.get(DOMAIN, {}).pop("geraete", None)
            if gsm is not None:
                gsm.async_stop()
            wbm = hass.data.get(DOMAIN, {}).pop("wallbox", None)
            if wbm is not None:
                wbm.async_stop()
            wxm = hass.data.get(DOMAIN, {}).pop("wetter", None)
            if wxm is not None:
                wxm.async_stop()
            tfm = hass.data.get(DOMAIN, {}).pop("tarif", None)
            if tfm is not None:
                tfm.async_stop()
            spm = hass.data.get(DOMAIN, {}).pop("solar", None)
            if spm is not None:
                spm.async_stop()
            lbm = hass.data.get(DOMAIN, {}).pop("labs", None)
            if lbm is not None:
                lbm.async_stop()
            lfm = hass.data.get(DOMAIN, {}).pop("entfeuchter", None)
            if lfm is not None:
                lfm.async_stop()
            tgm = hass.data.get(DOMAIN, {}).pop("tags", None)
            if tgm is not None:
                tgm.async_stop()
            flm = hass.data.get(DOMAIN, {}).pop("fluss", None)
            if flm is not None:
                flm.async_stop()
            hzm = hass.data.get(DOMAIN, {}).pop("heizer", None)
            if hzm is not None:
                hzm.async_stop()
            tbm = hass.data.get(DOMAIN, {}).pop("tablet", None)
            if tbm is not None:
                tbm.async_stop()
            ebm = hass.data.get(DOMAIN, {}).pop("ebuch", None)
            if ebm is not None:
                ebm.async_stop()
            hass.data.get(DOMAIN, {}).pop("fehlercheck", None)
            sup = hass.data.get(DOMAIN, {}).pop("support", None)
            if sup is not None:
                sup.async_stop()
            fsw = hass.data.get(DOMAIN, {}).pop("fernschalter", None)
            if fsw is not None:
                fsw.async_stop()
            srv = hass.data.get(DOMAIN, {}).pop("surveys", None)
            if srv is not None:
                srv.async_stop()
            sts = hass.data.get(DOMAIN, {}).pop("stats", None)
            if sts is not None:
                sts.async_stop()
            fhs = hass.data.get(DOMAIN, {}).pop("fehler", None)
            if fhs is not None:
                fhs.async_stop()
            wsh = hass.data.get(DOMAIN, {}).pop("wishes", None)
            if wsh is not None:
                wsh.async_stop()
            rgl = hass.data.get(DOMAIN, {}).pop("rangliste", None)
            if rgl is not None:
                rgl.async_stop()
            erf = hass.data.get(DOMAIN, {}).pop("erfolge", None)
            if erf is not None:
                erf.async_stop()
            spn = hass.data.get(DOMAIN, {}).pop("sponsor", None)
            if spn is not None:
                spn.async_stop()
            apm = hass.data.get(DOMAIN, {}).pop("autopilot", None)
            if apm is not None:
                apm.async_stop()
            wam = hass.data.get(DOMAIN, {}).pop("waechter", None)
            if wam is not None:
                wam.async_stop()
            cch = hass.data.get(DOMAIN, {}).pop("coach", None)
            if cch is not None:
                cch.async_stop()
            mxx = hass.data.get(DOMAIN, {}).pop("mxx", None)
            if mxx is not None:
                mxx.async_stop()
            brf = hass.data.get(DOMAIN, {}).pop("briefing", None)
            if brf is not None:
                brf.async_stop()
            adm = hass.data.get(DOMAIN, {}).pop("module_fest", None)
            if adm is not None:
                await adm.async_stop()
            hass.data.get(DOMAIN, {}).pop("haus", None)
            hass.data.get(DOMAIN, {}).pop("verlauf", None)
            hass.data.get(DOMAIN, {}).pop("messwerk", None)
            wtm = hass.data.get(DOMAIN, {}).pop("wartung", None)
            if wtm is not None:
                wtm.async_stop()
            szm = hass.data.get(DOMAIN, {}).pop("saison", None)
            if szm is not None:
                szm.async_stop()
            adv = hass.data.get(DOMAIN, {}).pop("advent", None)
            if adv is not None:
                adv.async_stop()
            sfm = hass.data.get(DOMAIN, {}).pop("sicherheit", None)
            if sfm is not None:
                sfm.async_stop()
            hass.data.get(DOMAIN, {}).pop("tibber", None)
            hass.data.get(DOMAIN, {}).pop("octopus", None)
            hass.data.get(DOMAIN, {}).pop("tikko", None)
            ebm = hass.data.get(DOMAIN, {}).pop("extbak", None)
            if ebm is not None:
                ebm.async_stop()
    return ok
