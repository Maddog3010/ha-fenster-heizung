"""Modul 10 (Garten & Bewässerung) wird neu aufgebaut: einmaliges Aufräumen beim ersten Start nach dem Abbau.

Zuerst werden alle Ventile, Pumpen und Nebeldüsen, die der alte Garten kannte und die noch an sind, ausgeschaltet,
danach werden die gespeicherten Garten-Daten gelöscht. Die Marke verhindert, dass der Neuaufbau später noch einmal gelöscht wird.
"""
from __future__ import annotations

import logging
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)
MARKE = f"{DOMAIN}_garten_abbau"
ALT = ("garten", "garten_bak", "garten2", "garten2_bak", "garten2_quellen", "garten2_quellen_bak")


def _entitaeten(daten: Any) -> list[str]:
    """Alle Schalter aus dem alten Garten (Zonen, Pumpe, Nebel, Dosierpumpe, Beleuchtung)."""
    out: list[str] = []
    if not isinstance(daten, dict):
        return out
    st = daten.get("data") if isinstance(daten.get("data"), dict) else daten
    for z in st.get("zones") or []:
        out.append(str((z or {}).get("entity") or ""))
    out.append(str((st.get("pump") or {}).get("entity") or ""))
    out.append(str((st.get("duenger") or {}).get("pumpe") or ""))
    for c in st.get("klima") or []:
        out.append(str((c or {}).get("nebel") or ""))
    out.extend(str(e) for e in ((st.get("light") or {}).get("entities") or []))
    return [e for e in dict.fromkeys(out) if "." in e]


async def async_abbau(hass: HomeAssistant) -> None:
    marke = Store(hass, 1, MARKE)
    try:
        if await marke.async_load():
            return
        raw = await Store(hass, 1, f"{DOMAIN}_{ALT[0]}").async_load()
        for e in _entitaeten(raw):
            s = hass.states.get(e)
            if s is not None and s.state == "on":
                try:
                    await hass.services.async_call("homeassistant", "turn_off", {"entity_id": e}, blocking=True)
                except Exception:  # noqa: BLE001
                    _LOGGER.warning("Garten-Abbau: %s ließ sich nicht ausschalten", e, exc_info=True)
        for k in ALT:
            await Store(hass, 1, f"{DOMAIN}_{k}").async_remove()
        await marke.async_save({"done": True})
        _LOGGER.info("Garten-Abbau: gespeicherte Daten von Modul 10 gelöscht")
    except Exception:  # noqa: BLE001 - der Rest der Integration läuft weiter
        _LOGGER.warning("Garten-Abbau fehlgeschlagen", exc_info=True)
