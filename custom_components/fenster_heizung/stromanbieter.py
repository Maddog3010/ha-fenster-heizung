"""Direkt verbundene Stromanbieter (Tibber, Octopus Energy): eine Stelle, die sagt, welcher gerade die Preise liefert.

Beide Dienste haben dieselbe Schnittstelle: connected, res, _cache, current_ct(), async_prices(), async_history() und view()."""
from __future__ import annotations

from typing import Any

DOMAIN = "fenster_heizung"
NAMEN = {"tibber": "Tibber", "octopus": "Octopus Energy"}
ZEITREIHE = ("tibber", "octopus", "sensor")  # Quellen von Modul 14 mit wechselnden Preisen (nicht der Festpreis)


def _nutzbar(d: Any) -> bool:
    return d is not None and bool(getattr(d, "connected", False)) and bool(getattr(d, "zeitvariabel", True))


def direkt(hass: Any, wunsch: str = "") -> tuple[str, Any] | None:
    """(Kennung, Dienst) des verbundenen Anbieters; None, wenn keiner verbunden ist.
    Sind beide verbunden, gilt der Wunsch, sonst die Wahl in Modul 14, sonst Tibber."""
    d = hass.data.get(DOMAIN, {})
    da = [k for k in NAMEN if _nutzbar(d.get(k))]
    if not da:
        return None
    if len(da) > 1:
        if wunsch not in da:
            wunsch = (getattr(d.get("tarif"), "cfg", None) or {}).get("src", "")
        if wunsch in da:
            return wunsch, d[wunsch]
    return da[0], d[da[0]]


def dienst(hass: Any) -> Any:
    x = direkt(hass)
    return x[1] if x else None
