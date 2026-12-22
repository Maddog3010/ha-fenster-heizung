"""Belegung je Raum (Sponsor Max) aus dem Verlauf der Bewegungs- und Präsenzmelder, ausgerechnet mit belegung_logic. Befehl: raeume_belegung."""
from __future__ import annotations

import logging
from datetime import timedelta
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from . import belegung_logic as BL
from .kern.raeume import raeume
from .raum_sensoren import OCC_DC, PRE

_LOGGER = logging.getLogger(__name__)


async def collect(hass: HomeAssistant, days: int = 7) -> dict[str, Any]:
    d = raeume(hass)
    if d is None:
        return {"days": days, "rooms": {}}
    dc = {s.entity_id: s.attributes.get("device_class") for s in hass.states.async_all(["binary_sensor"])}
    mp: dict[str, list[str]] = {r["id"]: [] for r in d.liste()}
    for e, r in d.idx().items():
        if dc.get(e) in OCC_DC and not e.startswith(f"binary_sensor.{PRE}_") and r in mp:
            mp[r].append(e)
    end = dt_util.utcnow()
    start = end - timedelta(days=max(1, min(30, int(days))))
    hist = await history(hass, sorted({e for v in mp.values() for e in v}), start, end)
    t0, t1 = start.timestamp(), end.timestamp()
    off = dt_util.now().utcoffset().total_seconds() if dt_util.now().utcoffset() else 0.0
    rooms: dict[str, Any] = {}
    for rid, ents in mp.items():
        if not ents:
            rooms[rid] = {"sensors": 0}
            continue
        iv = BL.union(BL.intervals(hist.get(e, []), t0, t1) for e in ents)
        rooms[rid] = {"sensors": len(ents), **BL.summarize(iv, t0, t1, off)}
    return {"days": max(1, min(30, int(days))), "rooms": rooms}


async def history(hass: HomeAssistant, ents: list[str], start, end) -> dict[str, list[tuple[float, str]]]:
    if not ents:
        return {}
    try:
        from homeassistant.components.recorder import get_instance, history as H

        def job() -> dict[str, list[Any]]:
            return H.get_significant_states(hass, start, end, ents, include_start_time_state=True, significant_changes_only=False, no_attributes=True)

        r = await get_instance(hass).async_add_executor_job(job)
    except Exception:  # noqa: BLE001 - ohne Recorder gibt es keine Belegung
        _LOGGER.debug("Belegung: Verlauf nicht lesbar", exc_info=True)
        return {}
    out: dict[str, list[tuple[float, str]]] = {}
    for e, rows in (r or {}).items():
        out[e] = [((s.last_changed or s.last_updated).timestamp(), s.state) for s in rows if s is not None]
    return out
