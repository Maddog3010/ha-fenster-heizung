"""Regelung mit Raumsensor (Modul 1).

Ein Heizkörperthermostat misst direkt am Heizkörper und hält sich dort oft für wärmer (oder kälter),
als der Raum wirklich ist. Mit einem eigenen Raumsensor gibt es zwei Hilfen, beide je Raum wählbar:

A  Offset-Ausgleich: Die Solltemperatur wird um den geglätteten Unterschied zwischen Thermostat
   und Raumsensor verschoben (höchstens ±3 K). Das Thermostat regelt weiter selbst, nur mit
   korrigiertem Ziel. Wirkt nur, wenn die Integration das Ziel kennt (Heizplan oder Abwesenheit),
   und nur, solange niemand die Temperatur am Gerät von Hand geändert hat.
B  Abschalten bei Ziel: Erreicht der Raumsensor das Ziel, werden die Thermostate ausgeschaltet
   (Geräte ohne Aus-Zustand: kleinste Temperatur). Erst 0,5 K unter dem Ziel geht es wieder an.

C  Raumsensor ans Thermostat: Hat das Gerät einen Eingang für eine externe Temperatur (z. B. Shelly
   BLU TRV über Zigbee2MQTT), wird der Sensorwert dorthin geschrieben. Das Thermostat bekommt dann
   das echte Ziel, der Offset-Ausgleich entfällt für dieses Gerät.

Bei offenem Fenster, „Heizung aus“ oder laufendem Elektroheizer wird nichts verändert. Fällt der
Raumsensor aus, werden ausgeschaltete Thermostate sofort wieder eingeschaltet.
"""
from __future__ import annotations

import logging
from typing import Any

from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from .fehler_logic import scrub
from .const import ACTION_KEEP, CONF_ACTION, DOMAIN, is_heating, CONF_THERMOSTATS, HEATING_MODES
from .hersteller import logic as hs_logic, lookup as hs_lookup
from .pvlogic import warm_state

_LOGGER = logging.getLogger(__name__)

COMP_MAX = 3.0  # größte Verschiebung in Kelvin
COMP_ALPHA = 0.1  # Glättung je Minute (etwa 10 Minuten Zeitkonstante)
COMP_EVERY = 600  # frühestens alle 10 Minuten nachstellen (schont die Batterie)
VALVE_ATTRS = ("valve_position", "pi_heating_demand", "valve_opening", "valve", "position")

EXT_STEP = 0.2  # erst ab dieser Änderung in Kelvin neu senden
EXT_EVERY = 300  # frühestens alle 5 Minuten (schont die Batterie)
EXT_KEEP = 1800  # spätestens nach 30 Minuten auffrischen


def device_entity(entries, domains: tuple[str, ...], keys: tuple[str, ...]) -> str | None:
    """Erste aktive Entität eines Geräts, deren eindeutige ID eines der Merkmale enthält."""
    for key in keys:
        for e in entries:
            if e.domain in domains and not e.disabled_by and key in str(e.unique_id).lower():
                return e.entity_id
    return None


def ext_due(value: float, last: tuple[float, float] | None, now: float) -> bool:
    if last is None:
        return True
    age = now - last[1]
    return age >= EXT_KEEP or (age >= EXT_EVERY and abs(value - last[0]) >= EXT_STEP - 0.001)


def _half(value: float) -> float:
    return round(value * 2) / 2


class RoomRegulator:
    def __init__(self, ctrl) -> None:
        self.ctrl = ctrl
        self.hass = ctrl.hass
        self.ema: dict[str, float] = {}  # geglätteter Unterschied Thermostat − Raum je Gerät
        self.sent: dict[str, float] = {}  # zuletzt von uns gesetzte Solltemperatur je Gerät
        self.when: dict[str, str] = {}  # Zeitpunkt der letzten Nachstellung je Gerät
        self.satt: dict[str, dict[str, Any]] = {}  # wegen „Ziel erreicht“ ausgeschaltete Geräte
        self.warm = False
        self.ext_sent: dict[str, tuple[float, float]] = {}  # (Wert, Zeitpunkt) je Gerät

    # --- Einstellungen ---------------------------------------------------------
    @property
    def comp_on(self) -> bool:
        return self.ctrl.cfg.get("rt_comp") == "on"

    @property
    def cut_on(self) -> bool:
        return self.ctrl.cfg.get("rt_off") == "on"

    @property
    def cutting(self) -> bool:
        return bool(self.satt)

    @property
    def ext_on(self) -> bool:
        return self.ctrl.cfg.get("rt_ext") == "on"

    # --- Geräte-Entitäten ---------------------------------------------------------
    def _sibling(self, eid: str, domains: tuple[str, ...], keys: tuple[str, ...]) -> str | None:
        reg = er.async_get(self.hass)
        entry = reg.async_get(eid)
        if entry is None or not entry.device_id:
            return None
        return device_entity(er.async_entries_for_device(reg, entry.device_id), domains, keys)

    def ext_input(self, eid: str) -> str | None:
        return self._sibling(eid, ("number",), ("external_temperature", "external_temp_input"))

    def ext_active(self, eid: str) -> bool:
        return self.ext_on and self.ctrl.sensor_temp() is not None and self.ext_input(eid) is not None

    def valve_of(self, eid: str, attrs) -> float | None:
        """Ventilöffnung in Prozent: selbst gewählte Entität, sonst Thermostat-Attribut oder Entität desselben Geräts."""
        gen = self.hass.data.get(DOMAIN, {}).get("general")
        own = (((getattr(gen, "data", None) or {}).get("valve") or {}).get("vlvsrc") or {}).get(eid)
        if own == "none":
            return None
        if own:
            st = self.hass.states.get(own)
            try:
                return float(st.state) if st else None
            except (TypeError, ValueError):
                return None
        val = next((attrs[k] for k in VALVE_ATTRS if isinstance(attrs.get(k), (int, float))), None)
        if val is not None:
            return val
        other = self._sibling(eid, ("number", "sensor"), ("valve_position", "pi_heating_demand"))
        st = self.hass.states.get(other) if other else None
        try:
            return float(st.state) if st else None
        except (TypeError, ValueError):
            return None

    async def _extern(self, room: float) -> None:
        now = dt_util.now().timestamp()
        value = round(room, 1)
        for eid in self.ctrl.cfg[CONF_THERMOSTATS]:
            target = self.ext_input(eid)
            st = self.hass.states.get(target) if target else None
            if st is None or st.state == "unavailable" or not ext_due(value, self.ext_sent.get(eid), now):
                continue
            try:
                await self.hass.services.async_call("number", "set_value", {"entity_id": target, "value": value}, blocking=True)
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Raumtemperatur an %s nicht gesendet: %s", target, scrub(str(err)))
            self.ext_sent[eid] = (value, now)

    # --- Speichern ---------------------------------------------------------------
    def data(self) -> dict[str, Any]:
        return {
            "ema": {k: round(v, 2) for k, v in self.ema.items()},
            "sent": self.sent, "when": self.when, "satt": self.satt, "warm": self.warm,
        }

    def load(self, raw: Any) -> None:
        if not isinstance(raw, dict):
            return
        self.ema = {k: float(v) for k, v in (raw.get("ema") or {}).items() if isinstance(v, (int, float))}
        self.sent = {k: float(v) for k, v in (raw.get("sent") or {}).items() if isinstance(v, (int, float))}
        self.when = {k: str(v) for k, v in (raw.get("when") or {}).items()}
        self.satt = {k: v for k, v in (raw.get("satt") or {}).items() if isinstance(v, dict)}
        self.warm = bool(raw.get("warm"))

    # --- Offset-Ausgleich --------------------------------------------------------
    def offset(self, eid: str) -> float:
        """Verschiebung für ein Gerät; 0, wenn der Ausgleich aus ist oder kein Raumwert vorliegt."""
        if not self.comp_on or eid not in self.ema or self.ctrl.sensor_temp() is None or self.ext_active(eid):
            return 0.0
        return min(max(self.ema[eid], -COMP_MAX), COMP_MAX)

    def noted(self, eid: str, value: float) -> None:
        """Die Integration hat diese Solltemperatur gesetzt (Plan, Abwesenheit, Ausgleich)."""
        self.sent[eid] = float(value)
        self.when[eid] = dt_util.now().isoformat()

    def manual(self, eid: str, st) -> bool:
        """Wurde die Solltemperatur am Gerät (oder vom Gerätezeitplan) geändert?"""
        if eid not in self.sent:
            return True
        cur = st.attributes.get("temperature") if st else None
        if not isinstance(cur, (int, float)):
            return False
        return abs(float(cur) - self.sent[eid]) > 0.25

    def pausiert(self, eid: str) -> str:
        """Hat die Integration das Thermostat gerade selbst abgesenkt? „fenster“, „heizer“ oder „“."""
        if self.ctrl.active and eid in self.ctrl._saved:
            return "fenster"
        return "heizer" if eid in self.ctrl.heater.saved else ""

    def _learn(self, room: float) -> None:
        for eid in self.ctrl.cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            cur = st.attributes.get("current_temperature") if st else None
            if st is None or not is_heating(st) or not isinstance(cur, (int, float)) or self.ext_active(eid):
                continue
            raw = float(cur) - room
            old = self.ema.get(eid)
            self.ema[eid] = raw if old is None else old + (raw - old) * COMP_ALPHA

    async def _comp(self, base: float) -> None:
        now = dt_util.now()
        for eid in self.ctrl.cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            ext = self.ext_active(eid)
            if not (self.comp_on or ext) or st is None or not is_heating(st) or self.manual(eid, st):
                continue
            last = dt_util.parse_datetime(self.when.get(eid, "")) if self.when.get(eid) else None
            if last is not None and (now - last).total_seconds() < COMP_EVERY:
                continue
            value = self.clamp(st, base if ext else _half(base + self.offset(eid)))
            if abs(value - float(st.attributes.get("temperature") or 0)) < (0.05 if ext else 0.5):
                continue
            await self.ctrl._call("set_temperature", eid, temperature=value)
            self.noted(eid, value)

    @staticmethod
    def clamp(st, value: float) -> float:
        lo, hi = st.attributes.get("min_temp"), st.attributes.get("max_temp")
        if isinstance(lo, (int, float)):
            value = max(value, lo)
        if isinstance(hi, (int, float)):
            value = min(value, hi)
        return value

    # --- Abschalten bei Ziel ------------------------------------------------------
    def _target_b(self, base: float | None) -> float | None:
        if base is not None:
            return base
        for data in self.satt.values():
            if isinstance(data.get("temperature"), (int, float)):
                return float(data["temperature"])
        for eid in self.ctrl.cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            tgt = st.attributes.get("temperature") if st else None
            if st is not None and is_heating(st) and isinstance(tgt, (int, float)):
                return float(tgt)  # ohne Heizplan wird nichts verschoben
        return None

    async def _cut(self) -> None:
        for eid in self.ctrl.cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            if st is None or not is_heating(st):
                continue
            self.satt[eid] = {"hvac_mode": st.state, "temperature": st.attributes.get("temperature")}
            if "off" in (st.attributes.get("hvac_modes") or []) and not hs_logic(hs_lookup(self.hass, eid))["off_min"]:
                await self.ctrl._call("set_hvac_mode", eid, hvac_mode="off")
            else:
                low = st.attributes.get("min_temp")
                await self.ctrl._call("set_temperature", eid, temperature=low if isinstance(low, (int, float)) else 5)

    async def release(self) -> None:
        """Ausgeschaltete Thermostate wieder einschalten und das aktuelle Ziel setzen."""
        if not self.satt:
            return
        saved, self.satt = self.satt, {}
        self.warm = False
        ctrl = self.ctrl
        for eid, data in saved.items():
            st = self.hass.states.get(eid)
            if st is None or st.state == "unavailable":
                continue
            if data.get("hvac_mode") and st.state != data["hvac_mode"]:
                await ctrl._call("set_hvac_mode", eid, hvac_mode=data["hvac_mode"])
            if ctrl._current_target() is None and isinstance(data.get("temperature"), (int, float)):
                await ctrl._call("set_temperature", eid, temperature=data["temperature"])
        ctrl._plan_key = None
        await ctrl._save()
        ctrl._signal()
        await ctrl._plan_apply_if_due(force=True)

    # --- Minutentakt ----------------------------------------------------------------
    async def tick(self) -> None:
        ctrl = self.ctrl
        if not (self.comp_on or self.cut_on or self.ext_on):
            await self.release()
            return
        room = ctrl.sensor_temp()
        if self.ext_on and room is not None:
            await self._extern(room)
        if room is None:  # Sensor ausgefallen: lieber heizen als frieren
            await self.release()
            return
        if ctrl.active or ctrl._any_open() or ctrl._heating_off() or ctrl.heater.thermo_off_active:
            return
        if not self.satt:
            self._learn(room)
        tgt = ctrl._current_target()
        base = tgt[1] if tgt else None
        changed = False
        if self.cut_on:
            target = self._target_b(base)
            if target is not None:
                self.warm = warm_state(room, target, self.warm)
                if self.warm and not self.satt:
                    await self._cut()
                    changed = True
                elif not self.warm and self.satt:
                    await self.release()
                    return
        elif self.satt:
            await self.release()
            return
        if (self.comp_on or self.ext_on) and base is not None and not self.satt:
            await self._comp(base)
        if changed:
            await ctrl._save()
            ctrl._signal()
        else:
            ctrl._store.async_delay_save(ctrl._data, 300)

    # --- Diagnose ---------------------------------------------------------------------
    def diag(self) -> dict[str, Any]:
        ctrl = self.ctrl
        tgt = ctrl._current_target()
        rows = []
        for eid in ctrl.cfg[CONF_THERMOSTATS]:
            st = self.hass.states.get(eid)
            if st is None:
                continue
            a = st.attributes
            valve = self.valve_of(eid, a)
            pause = self.pausiert(eid)  # eigene Absenkung ist kein Eingriff von Hand
            rows.append({
                "e": eid,
                "modus": st.state,
                "soll": a.get("temperature") if isinstance(a.get("temperature"), (int, float)) else None,
                "ist": a.get("current_temperature") if isinstance(a.get("current_temperature"), (int, float)) else None,
                "diff": round(self.ema[eid], 1) if eid in self.ema else None,
                "ausgleich": round(self.offset(eid), 1),
                "ventil": valve,
                "extern": self.ext_active(eid),
                "gesendet": self.ext_sent[eid][0] if self.ext_active(eid) and eid in self.ext_sent else None,
                "gesendet_um": dt_util.as_local(dt_util.utc_from_timestamp(self.ext_sent[eid][1])).strftime("%H:%M") if self.ext_active(eid) and eid in self.ext_sent else None,
                "pause": pause,
                "manuell": bool(not pause and (self.comp_on or self.ext_active(eid)) and tgt and is_heating(st) and self.manual(eid, st)),
            })
        return {
            "ziel": tgt[1] if tgt else None,
            "raum": ctrl.sensor_temp(),
            "ausgleich": self.comp_on,
            "aus_bei_ziel": self.cut_on,
            "satt": bool(self.satt),
            "fenster_nichts": ctrl.cfg.get(CONF_ACTION) == ACTION_KEEP,
            "geraete": rows,
        }
