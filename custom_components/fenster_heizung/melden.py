"""next2 N11 – Handy-Meldungen der Module: Empfänger und Senden über die Meldestelle (kern/meldestelle.py).

Fehlt der Kern (Einzeltests, Start), geht die Meldung direkt an den Dienst. Eine Meldung wird nie wegen eines Fehlers hier verschluckt.
"""
from __future__ import annotations

import logging
from typing import Any

DOMAIN = "fenster_heizung"
_LOGGER = logging.getLogger(__name__)


def _dienst(hass: Any) -> Any:
    d = getattr(((getattr(hass, "data", None) or {}).get(DOMAIN) or {}).get("kern"), "meldungen", None)
    return d if d is not None and d.bereit else None


def empfaenger(hass: Any, art: str, ziele: list[str]) -> list[str]:
    d = _dienst(hass)
    try:
        return d.empfaenger(art, list(ziele or [])) if d is not None else list(ziele or [])
    except Exception:  # noqa: BLE001
        _LOGGER.debug("Meldestelle: Empfänger", exc_info=True)
        return list(ziele or [])


async def senden(hass: Any, svc: str, data: dict[str, Any], art: str, *, sofort: bool = False, bis: float | None = None, themen: list[str] | None = None, blocking: bool = False) -> bool:
    """True, wenn die Meldung gesendet wurde oder nach der Ruhezeit kommt. `bis` = danach ist sie überholt. Fehler des Dienstes gehen an den Aufrufer."""
    d = _dienst(hass)
    weg = False
    if d is not None:
        try:
            weg = d.vorher(svc, data, art, sofort, bis, themen or [])
        except Exception:  # noqa: BLE001 - im Zweifel lieber eine Meldung zu viel
            _LOGGER.debug("Meldestelle: Prüfung fehlgeschlagen", exc_info=True)
    if weg:
        return weg == "wartet"
    await hass.services.async_call(*svc.split(".", 1), data, blocking=blocking)
    return True
