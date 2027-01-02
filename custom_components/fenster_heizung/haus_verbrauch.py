"""Üblicher Verbrauch des Hauses je Stunde, gelernt aus dem Energiebuch (ohne die Stunden, in denen das Auto lud).
Eine Quelle für den Ladeplan (Modul 8) und den Hausplan. Modul 13 rechnet mit denselben Werten."""
from __future__ import annotations

import logging
from datetime import datetime
from typing import Any

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)
_KEY = "haus_verbrauch"


def _werte(hass: Any, heute: str) -> tuple[dict[int, float], dict[int, float], dict[int, float]]:
    from .batterie_plan import verbrauch  # noqa: PLC0415

    s = hass.data.get(DOMAIN, {})
    std, wb = getattr(s.get("ebuch"), "hours", None) or {}, s.get("wallbox")
    ohne = wb.lade_stunden() if wb is not None else set()
    return tuple(verbrauch(std, heute, ohne=ohne, frei=f) for f in (None, False, True))  # type: ignore[return-value]


def ueblich(hass: Any, jetzt: datetime) -> Any:
    """Funktion Zeitpunkt → kW oder None, solange noch zu wenig Tage aufgezeichnet sind. Werktag und Wochenende getrennt."""
    s = hass.data.setdefault(DOMAIN, {})
    k = jetzt.strftime("%Y-%m-%d %H")
    if (s.get(_KEY) or ("",))[0] != k:
        try:
            s[_KEY] = (k, _werte(hass, k[:10]))
        except Exception:  # noqa: BLE001 - dann gilt der feste Wert
            _LOGGER.debug("Üblicher Verbrauch nicht lesbar", exc_info=True)
            s[_KEY] = (k, ({}, {}, {}))
    alle, werk, frei = s[_KEY][1]
    if len(alle) < 20:  # ein paar Stunden reichen nicht für einen Tagesverlauf
        return None
    mittel = sum(alle.values()) / len(alle)
    return lambda t: (frei if t.weekday() > 4 else werk).get(t.hour, alle.get(t.hour, mittel))
