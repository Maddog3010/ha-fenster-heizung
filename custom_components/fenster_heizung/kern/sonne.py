"""Wer bekommt die Sonne? Wallbox, Heizstab, Elektroheizer und Entfeuchter sehen denselben Überschuss am Zähler.

Die Reihenfolge steht im Hausplan. Jeder meldet, wie viel Watt er gerade wegen der Sonne nimmt. Wer weiter vorne steht, darf diese Leistung
mitrechnen: Er startet, der Überschuss am Zähler wird kleiner, und wer weiter hinten steht, hört nach seinen eigenen Regeln auf.
Ohne Hausplan (oder nach „Alles stoppen“) bleibt es dabei, dass der Erste den Überschuss behält."""
from __future__ import annotations

import time
from typing import Any

from ..const import DOMAIN

ALT_S = 300  # so lange gilt eine Meldung
_KEY = "sonne_last"


def rechnen(rang: list[str], wer: str, lasten: dict[str, tuple[float, float]], jetzt: float) -> float:
    """Watt der laufenden Verbraucher, die in der Reihenfolge hinter „wer“ stehen."""
    if wer not in rang:
        return 0.0
    hinten = set(rang[rang.index(wer) + 1:])
    return sum(w for k, (w, t) in lasten.items() if k.split(":")[0] in hinten and w > 0 and jetzt - t <= ALT_S)


def melden(hass: Any, wer: str, watt: float) -> None:
    hass.data.setdefault(DOMAIN, {}).setdefault(_KEY, {})[wer] = (max(0.0, float(watt or 0.0)), time.time())


def aktiv(hass: Any) -> Any:
    """Hausplan, wenn seine Reihenfolge gilt, sonst None."""
    try:
        kern = hass.data.get(DOMAIN, {}).get("kern")
        hp = getattr(kern, "hausplan", None)
        return hp if hp is not None and not hp.stopp and kern.next_erlaubt() else None
    except Exception:  # noqa: BLE001 - im Zweifel wie ohne Hausplan
        return None


def dazu(hass: Any, wer: str) -> float:
    """So viel Watt darf „wer“ zusätzlich als Überschuss rechnen. 0 ohne Hausplan."""
    hp = aktiv(hass)
    return rechnen(hp.cfg["rang"], wer, hass.data.get(DOMAIN, {}).get(_KEY) or {}, time.time()) if hp is not None else 0.0
