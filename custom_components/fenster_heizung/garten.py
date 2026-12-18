"""Modul 10 (Garten & Bewässerung) · Build 2 bis 8: Gartendaten speichern und laden. Schaltet nichts."""
from __future__ import annotations

import logging
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant

from .backup import SafeStore
from .const import DOMAIN
from .garten_logic import VERSION, GartenFehler, clean_garten, pruefe_leitungen, pruefe_plan, pruefe_speichern

_LOGGER = logging.getLogger(__name__)


def _store(hass: HomeAssistant) -> SafeStore:
    d = hass.data.setdefault(DOMAIN, {})
    st = d.get("garten_store")
    if st is None:
        st = d["garten_store"] = SafeStore(hass, 1, f"{DOMAIN}_garten3")   # nicht „garten“: der Abbau löscht die alten Schlüssel
    return st


async def _laden(hass: HomeAssistant) -> dict[str, Any] | None:
    raw = await _store(hass).async_load()
    return clean_garten(raw) if isinstance(raw, dict) and raw.get("els") is not None else None


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/garten_get"})
@websocket_api.async_response
async def ws_garten_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Gespeicherter Garten; ohne Speicherung kommt None und die Oberfläche zeigt den Beispielgarten."""
    connection.send_result(msg["id"], await _laden(hass))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/garten_save", vol.Required("els"): list, vol.Optional("plot"): dict, vol.Optional("pipes"): list, vol.Optional("plan"): vol.Any(dict, None), vol.Optional("rev"): int})
@websocket_api.async_response
async def ws_garten_save(hass: HomeAssistant, connection, msg: dict) -> None:
    """Garten speichern (nur Administratoren). Meldet einen Konflikt, wenn er inzwischen woanders geändert wurde."""
    try:
        els, plot = pruefe_speichern(msg["els"], msg.get("plot"))
        pipes = pruefe_leitungen(msg.get("pipes"), els)
        plan = pruefe_plan(msg.get("plan"))
    except GartenFehler as e:
        connection.send_error(msg["id"], e.code, e.text)
        return
    alt = await _laden(hass)
    if alt is not None and msg.get("rev") is not None and msg["rev"] != alt["rev"]:
        connection.send_error(msg["id"], "konflikt", "Der Garten wurde inzwischen woanders geändert")
        return
    neu = {"v": VERSION, "rev": (alt["rev"] if alt else 0) + 1, "plot": plot, "els": els, "pipes": pipes, "plan": plan}
    await _store(hass).async_save(neu)
    connection.send_result(msg["id"], neu)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/garten_reset"})
@websocket_api.async_response
async def ws_garten_reset(hass: HomeAssistant, connection, msg: dict) -> None:
    """Zurücksetzen auf den Beispielgarten. Der Speicher bleibt bestehen (leer), damit die Sicherung ihn nicht wiederherstellt."""
    alt = await _laden(hass)
    await _store(hass).async_save({"v": VERSION, "rev": (alt["rev"] if alt else 0) + 1, "els": None})
    connection.send_result(msg["id"], None)
