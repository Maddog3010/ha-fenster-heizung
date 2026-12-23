"""Modul 1 (2027.1.1n6): Regeln fürs ganze Haus mit Abweichung je Raum, dazu der einmalige Abschied von den Pausen-Sensoren.

Der Haus-Wert steht hier, jeder Raum behält daneben seinen vollständigen Satz an Einstellungen. Ein Raum folgt dem Haus, solange sein
Wert gleich ist; ändert sich der Haus-Wert, ziehen genau diese Räume mit. So bleibt jeder Raum beim Update, wie er war, und auch eine
ältere Version findet alles wieder. Beim ersten Start wird der häufigste Wert der Räume zum Haus-Wert.
"""
from __future__ import annotations

import json
import logging
import re
from collections import Counter
from pathlib import Path
from typing import Any

from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_call_later

from .backup import SafeStore
from .const import CONF_THERMOSTATS, CONF_WINDOWS, DOMAIN
from .options import clean_options

_LOGGER = logging.getLogger(__name__)

REGELN = (
    "open_delay", "close_delay", "action", "setback_temp", "outdoor_max_temp", "block_from", "block_to",
    "notify_service", "notify_after", "notify_title", "notify_message", "air_every", "air_hint",
    "fuel", "energy_per_unit", "cop", "heat_load_w_m2", "design_temp",
    "pr_mode", "pr_on_delay", "pr_off_delay", "pr_idle", "pr_idle_after", "pr_in_away", "pr_turn_on",
)
LEBEND = frozenset((*REGELN, "weather_adj", "room_area", "heat_power_kw"))  # ändern sich, ohne dass der Raum neu geladen werden muss
PAUSEN = ("minutes_today", "minutes_month", "minutes_year", "minutes_total")
SUCHE_NACH = 180   # Sekunden nach dem Start: dann sind Automationen und Dashboards geladen
_MUSTER = {CONF_WINDOWS: ["binary_sensor.muster"], CONF_THERMOSTATS: ["climate.muster"]}


def saubere(werte: dict[str, Any]) -> dict[str, Any]:
    """Haus-Werte mit derselben Prüfung wie die Raumeinstellungen; wirft EingabeFehler."""
    voll = clean_options({**_MUSTER, **{k: v for k, v in werte.items() if k in REGELN}})
    return {k: voll[k] for k in REGELN}


def raum_werte(roh: dict[str, Any]) -> dict[str, Any]:
    """Was in diesem Raum gilt (fehlende Felder = Werkswert), in geprüfter Form."""
    try:
        return saubere(roh)
    except ValueError:
        aus = saubere({})
        for k in REGELN:   # ein einzelnes unbrauchbares Feld verdirbt nicht den Rest
            try:
                aus[k] = saubere({k: roh.get(k)})[k]
            except ValueError:
                continue
        return aus


def haeufigste(raeume: list[dict[str, Any]]) -> dict[str, Any]:
    """Je Feld der häufigste Wert; bei Gleichstand der des ersten Raums."""
    if not raeume:
        return saubere({})
    out = {}
    for k in REGELN:
        z = Counter(json.dumps(r[k], sort_keys=True) for r in raeume)
        out[k] = json.loads(z.most_common(1)[0][0])
    # Beginn und Ende der Sperrzeit gehören zusammen
    if bool(out["block_from"]) != bool(out["block_to"]):
        out["block_from"] = out["block_to"] = None
    return out


def altdaten(data: dict[str, Any], options: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]] | None:
    """Felder aus sehr alten Versionen einmalig umziehen: (data, options) neu oder None = nichts zu tun."""
    cfg = {**data, **options}
    neu: dict[str, Any] = dict(cfg)
    if "gas_kwh_per_m3" in neu:   # bis 2.3: galt nur für Erdgas
        wert = neu.pop("gas_kwh_per_m3")
        if not neu.get("energy_per_unit") and wert and neu.get("fuel", "erdgas") == "erdgas":
            neu["energy_per_unit"] = wert
    if isinstance(neu.get("notify_service"), str):   # früher ein Text mit Komma
        neu["notify_service"] = [x for x in re.split(r"[,;\s]+", neu["notify_service"]) if x]
    if neu == cfg:
        return None
    dazu = {k: v for k, v in neu.items() if cfg.get(k) != v}
    return {k: v for k, v in data.items() if k != "gas_kwh_per_m3"}, {**{k: v for k, v in options.items() if k != "gas_kwh_per_m3"}, **dazu}


def benutzt(ids: list[str], ordner: Path) -> set[str]:
    """Welche dieser Entitäten kommen irgendwo in der Konfiguration vor (Automationen, Skripte, Dashboards, Helfer, Energie, eigene Dateien)?"""
    dateien = [p for m in ("*.yaml", "*.yml") for p in ordner.rglob(m) if not {"custom_components", "deps", "node_modules", ".git", "backups"} & set(p.relative_to(ordner).parts)]
    lager = ordner / ".storage"
    if lager.is_dir():
        dateien += [p for p in lager.iterdir() if p.is_file() and (p.name.startswith("lovelace") or p.name in ("core.config_entries", "energy", "automation", "script", "scene", "homeassistant.exposed_entities"))]
    dateien += [p for p in (ordner / "node-red" / "flows.json", ordner / "flows.json", ordner / "appdaemon" / "apps" / "apps.yaml") if p.is_file()]
    rest, da = set(ids), set()
    for p in dateien:
        if not rest:
            break
        if p.stat().st_size > 30_000_000:
            raise OSError(f"{p.name} ist zu groß zum Durchsuchen")
        text = p.read_text(encoding="utf-8", errors="ignore")
        if p.name == "homeassistant.exposed_entities":
            continue   # Freigabe für Sprachassistenten legt Home Assistant für alles an
        treffer = {e for e in rest if re.search(rf"(?<![a-z0-9_.]){re.escape(e)}(?![a-z0-9_])", text)}
        da |= treffer
        rest -= treffer
    return da


class Raumregeln:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_raumregeln")
        self.werte: dict[str, Any] = {}
        self.pausen: dict[str, list[str]] | None = None   # Raum -> Pausen-Sensoren, die bleiben; None = noch nicht geprüft
        self._ab = None

    def _raeume(self) -> list[Any]:
        return self.hass.config_entries.async_entries(DOMAIN)

    async def async_start(self) -> None:
        d = await self._store.async_load() or {}
        self.pausen = d.get("pausen") if isinstance(d.get("pausen"), dict) else None
        alt = d.get("werte") if isinstance(d.get("werte"), dict) else {}
        E = self._raeume()
        vor = haeufigste([raum_werte({**e.data, **e.options}) for e in E])
        self.werte = raum_werte({**vor, **{k: v for k, v in alt.items() if k in REGELN}})
        if alt != self.werte:
            await self._save()
        if self.pausen is None:
            if self.hass.is_running:
                self._ab = async_call_later(self.hass, SUCHE_NACH, self._pausen_pruefen)
            else:
                self._ab = self.hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, self._gestartet)

    def async_stop(self) -> None:
        if self._ab:
            self._ab()
            self._ab = None

    async def _save(self) -> None:
        await self._store.async_save({"werte": self.werte, "pausen": self.pausen})

    # --- Regeln
    async def async_setzen(self, teil: dict[str, Any]) -> dict[str, Any]:
        """Haus-Werte ändern. Räume, die bisher den alten Haus-Wert hatten, ziehen mit; Räume mit eigenem Wert bleiben."""
        alt = self.werte
        neu = saubere({**alt, **{k: v for k, v in teil.items() if k in REGELN}})
        anders = [k for k in REGELN if neu[k] != alt[k]]
        if not anders:
            return neu
        self.werte = neu
        await self._save()
        for e in self._raeume():
            cfg = {**e.data, **e.options}
            hat = raum_werte(cfg)
            mit = {k: neu[k] for k in anders if hat[k] == alt[k]}
            if mit:
                self.hass.config_entries.async_update_entry(e, options={**e.options, **mit})
        vl = self.hass.data.get(DOMAIN, {}).get("verlauf")
        if vl is not None:
            vl.record("raumregeln", alt, neu, undo=False)
        return neu

    # --- Pausen-Sensoren
    def pausen_sensoren(self, entry_id: str, neu: bool) -> list[str]:
        """Welche Pausen-Sensoren bekommt dieser Raum noch? Neue Räume keine; vor der Prüfung alle vorhandenen."""
        if self.pausen is None:
            return [] if neu else list(PAUSEN)
        return self.pausen.get(entry_id, [])

    def _gestartet(self, _event: Any) -> None:
        self._ab = async_call_later(self.hass, SUCHE_NACH, self._pausen_pruefen)

    async def _pausen_pruefen(self, _now: Any = None) -> None:
        """Einmal nach dem Update: unbenutzte Pausen-Sensoren entfernen, benutzte bleiben als „veraltet“. Im Zweifel bleiben alle."""
        self.async_stop()
        reg = er.async_get(self.hass)
        S = {}
        for e in self._raeume():
            for x in er.async_entries_for_config_entry(reg, e.entry_id):
                k = str(x.unique_id).removeprefix(f"{e.entry_id}_")
                if x.domain == "sensor" and k in PAUSEN:
                    S[x.entity_id] = (e.entry_id, k)
        try:
            bleibt = await self.hass.async_add_executor_job(benutzt, list(S), Path(self.hass.config.config_dir)) if S else set()
        except Exception:  # noqa: BLE001 - nicht lesbar heißt: nichts löschen, beim nächsten Start erneut prüfen
            _LOGGER.warning("Pausen-Sensoren nicht geprüft, sie bleiben vorerst erhalten", exc_info=True)
            return
        self.pausen = {}
        for eid, (rid, k) in S.items():
            if eid in bleibt:
                self.pausen.setdefault(rid, []).append(k)
            else:
                reg.async_remove(eid)
        await self._save()
        if S:
            _LOGGER.info("Pausen-Sensoren: %s entfernt, %s bleiben, weil sie benutzt werden", len(S) - len(bleibt), len(bleibt))
