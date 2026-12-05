"""Kern-Dienst „kern“ in hass.data: eine Stelle für „Ist Modul X an?“ und „Welche Stufe hat der Nutzer?“.

Phase P1: der Dienst liest weiter die bisherigen Quellen (Modul-Liste in wasser.py, Stufe in sponsor.py). Module fragen künftig hier an,
statt einzeln auf den Warmwasser- oder Sponsor-Manager zuzugreifen. Fällt eine Quelle aus, antwortet der Dienst „aus“ bzw. „frei“ – nie mit einer Ausnahme.
"""
from __future__ import annotations

import json
import logging
import pathlib
from typing import Any

from homeassistant.core import HomeAssistant

from ..const import DOMAIN
from . import module_logic as M
from . import stufen_logic as S
from .faehigkeiten_logic import Register

MANIFEST = pathlib.Path(__file__).resolve().parent.parent / "manifest.json"


def manifest_version(path: pathlib.Path = MANIFEST) -> str:
    """Installierte Version aus manifest.json (leer, wenn nicht lesbar)."""
    try:
        return str(json.loads(path.read_text(encoding="utf-8")).get("version") or "")
    except (OSError, ValueError, AttributeError):
        return ""

_LOGGER = logging.getLogger(__name__)


class KernDienst:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.version = ""
        self.register = Register()
        self._eingebaut()

    async def async_start(self) -> None:
        self.version = await self.hass.async_add_executor_job(manifest_version)

    # ---- Fähigkeiten (Register): die bisherigen Dienste zuerst als Anbieter eintragen
    def _eingebaut(self) -> None:
        r = self.register
        r.anbieten("modul.aktiv", "kern", self.modul_aktiv)
        r.anbieten("stufe.aktuell", "kern", lambda: self.stufe()[0] or "frei")
        r.anbieten("preis.aktuell", "preisdienst", self._preis, rang=10)

    def _preis(self, sparte: str = "strom", when: Any = None) -> Any:
        from .. import preisdienst  # noqa: PLC0415 - erst bei Bedarf, der Dienst gehört zum bisherigen Code

        return preisdienst.preis(self.hass, sparte, when)

    # ---- Kanal next (Sponsor Max): neue Funktionen melden sich mit bedingung=kern.next_erlaubt an
    def next_erlaubt(self) -> bool:
        return S.kanal(self.version) != "next" or self.ist_max()

    def _mgr(self, key: str) -> Any:
        return self.hass.data.get(DOMAIN, {}).get(key)

    # ---- Module
    def module_on(self) -> dict[str, Any]:
        """Der Ein/Aus-Zustand je Kurzzeichen (bisher in Modul 2 abgelegt)."""
        wm = self._mgr("wasser")
        try:
            on = wm.modules.get("on") if wm is not None else None
        except AttributeError:
            return {}
        return on if isinstance(on, dict) else {}

    def modul_aktiv(self, key: str) -> bool:
        return M.ist_aktiv(self.module_on(), key)

    def aktive_module(self) -> list[str]:
        return M.aktive(self.module_on())

    # ---- Stufen
    def stufe(self) -> tuple[str, bool]:
        """(tier, aktiv): tier ist "", "sponsor" oder "max"."""
        sm = self._mgr("sponsor")
        if sm is None:
            return "", False
        try:
            snap = sm.snapshot()
        except Exception:  # noqa: BLE001 - die Stufen-Prüfung darf nie stören
            _LOGGER.debug("Stufe nicht lesbar", exc_info=True)
            return "", False
        active = bool(snap.get("active"))
        return (snap.get("tier") or "") if active else "", active

    def modul_erlaubt(self, key: str) -> bool:
        return M.darf_nutzen(key, self.stufe()[0])

    def ist_max(self) -> bool:
        tier, active = self.stufe()
        return bool(active and tier == "max")

    def zugang(self, version: str, erschienen_ms: float | None = None, jetzt_ms: float | None = None) -> str:
        tier, active = self.stufe()
        return S.zugang(version, tier, active, erschienen_ms, jetzt_ms)
