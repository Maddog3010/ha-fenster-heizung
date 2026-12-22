"""Gemeinsame Grundlage der vier großen Einzelmodule 17 Müllabfuhr, 18 Licht & Lampen, 20 Abrechnungen und 21 Saugroboter
(next2 N9c, vorher Addons). Jedes liegt als Paket unter module/<id>/ und bekommt über ``ModulKern`` Speicher, Befehle für seine
Seite, Beobachter und Timer. Beim Ausschalten löst der Kern alles wieder. Die Speicher heißen wie bisher, damit keine Daten verloren gehen."""
from __future__ import annotations

import logging
from datetime import timedelta
from typing import Any, Awaitable, Callable

from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_track_state_change_event, async_track_time_interval

from .backup import SafeStore
from .const import DOMAIN
from .melden import empfaenger, senden
from .diag import diag_log

_LOGGER = logging.getLogger(__name__)

Handler = Callable[[dict[str, Any], bool], Awaitable[Any]]


class ModulFehler(Exception):
    """Fehler, den die Seite als Text anzeigen darf."""


class ModulKern:
    """Was der Kern einem Modul anbietet. Jedes Modul bekommt seine eigene Instanz."""

    def __init__(self, hass: HomeAssistant, meta: dict[str, Any]) -> None:
        self.hass = hass
        self.meta = meta
        self.id: str = meta["id"]
        self._cmds: dict[str, Handler] = {}
        self._unsubs: list[CALLBACK_TYPE] = []
        self._provided: list[str] = []

    # ---- Speicher
    def store(self, version: int = 1, name: str = "", legacy: str = "") -> SafeStore:
        """Eigener Speicher. Der Name stammt aus der Zeit als Addon und bleibt, damit alle Daten erhalten sind."""
        key = legacy or (f"{DOMAIN}_addon_{self.id}" + (f"_{name}" if name else ""))
        return SafeStore(self.hass, version, key)

    def provide(self, key: str, obj: Any) -> None:
        """Unter hass.data[DOMAIN][key] bereitstellen, wie es ein Modul im Kern tat (Start, Tags, Messwerk finden es dort)."""
        self.hass.data.setdefault(DOMAIN, {})[key] = obj
        self._provided.append(key)

    # ---- Befehle für die Seite
    def cmd(self, name: str, handler: Handler) -> None:
        self._cmds[name] = handler

    async def async_call(self, name: str, data: dict[str, Any], admin: bool) -> Any:
        h = self._cmds.get(name)
        if h is None:
            raise ModulFehler(f"Unbekannter Befehl {name}")
        return await h(data, admin)

    # ---- Beobachten, Timer
    def track_state(self, entities: list[str], cb: Callable[[Event], Any]) -> CALLBACK_TYPE:
        u = async_track_state_change_event(self.hass, entities, cb)
        self._unsubs.append(u)
        return u

    def every(self, seconds: float, cb: Callable[[Any], Any]) -> CALLBACK_TYPE:
        u = async_track_time_interval(self.hass, cb, timedelta(seconds=seconds))
        self._unsubs.append(u)
        return u

    def on_unload(self, u: CALLBACK_TYPE) -> None:
        self._unsubs.append(u)

    @callback
    def release(self) -> None:
        for u in self._unsubs:
            try:
                u()
            except Exception:  # noqa: BLE001
                pass
        self._unsubs.clear()
        self._cmds.clear()
        for k in self._provided:
            self.hass.data.get(DOMAIN, {}).pop(k, None)
        self._provided.clear()

    # ---- Haus
    def areas(self) -> list[dict[str, Any]]:
        """Bereiche (Räume) aus Home Assistant mit Etage."""
        reg = ar.async_get(self.hass)
        out = [{"id": a.id, "name": a.name, "floor": getattr(a, "floor_id", None) or "", "icon": a.icon or ""} for a in reg.async_list_areas()]
        return sorted(out, key=lambda x: x["name"].lower())

    def device_entities(self, entity_id: str) -> list[er.RegistryEntry]:
        """Alle Entitäten, die zum selben Gerät gehören wie ``entity_id``."""
        reg = er.async_get(self.hass)
        ent = reg.async_get(entity_id)
        if ent is None or not ent.device_id:
            return []
        return [e for e in er.async_entries_for_device(reg, ent.device_id) if not e.disabled]

    def device_info(self, entity_id: str) -> dict[str, str]:
        reg = er.async_get(self.hass)
        ent = reg.async_get(entity_id)
        if ent is None or not ent.device_id:
            return {"platform": ent.platform if ent else "", "model": "", "maker": ""}
        dev = dr.async_get(self.hass).async_get(ent.device_id)
        return {"platform": ent.platform, "model": (dev.model if dev else "") or "", "maker": (dev.manufacturer if dev else "") or "", "area": (dev.area_id if dev else "") or ""}

    # ---- Meldungen, Protokoll
    async def notify(self, title: str, message: str, to: list[str]) -> int:
        n = 0
        for svc in empfaenger(self.hass, "geraet", to):
            dom, _, name = svc.partition(".")
            if dom != "notify" or not name or not self.hass.services.has_service("notify", name):
                continue
            try:
                await senden(self.hass, svc, {"title": title, "message": message}, "geraet")
                n += 1
            except Exception:  # noqa: BLE001
                diag_log(self.hass, "warn", f"Modul {self.meta.get('n')}: Meldung an {svc} fehlgeschlagen")
        return n

    def log(self, level: str, msg: str, entity: str | None = None) -> None:
        diag_log(self.hass, level, f"Modul {self.meta.get('n')} {self.meta.get('name')}: {msg}", entity=entity)


def modul_an(hass: HomeAssistant, aid: str) -> bool:
    """Läuft das Modul gerade?"""
    mgr = hass.data.get(DOMAIN, {}).get("module_fest")
    return bool(mgr is not None and aid in getattr(mgr, "live", {}))


class FestesModul:
    """Basisklasse. Ein Modul überschreibt async_setup und meist summary()."""

    def __init__(self, core: ModulKern) -> None:
        self.core = core
        self.hass = core.hass

    async def async_setup(self) -> None:
        """Speicher laden, Befehle anmelden, beobachten."""

    async def async_unload(self) -> None:
        """Wird beim Ausschalten gerufen. Timer und Beobachter löst der Kern selbst."""

    def faehigkeiten(self) -> dict[str, Any]:
        """Fähigkeiten für den Kern: {"<id>.<name>": Funktion}."""
        return {}

    def messwerk(self) -> list[dict[str, Any]]:
        """Sensoren für das Messwerk: [{"id", "name", "eid", "why", "group", "unit", "where", "tab"}]. tab = Reiter der Einstellungen."""
        return []

    def summary(self) -> dict[str, Any]:
        """Kurzfassung für Start, Tablet und Einstellungen: {"tile": {...}, "hints": [...], "info": "..."}"""
        return {}
