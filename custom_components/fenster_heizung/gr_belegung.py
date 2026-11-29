"""Modul 0 · D7 Belegung je Raum (Vorbereitung, v0.18): liest den Verlauf der Bewegungs-/Präsenzmelder je Plan-Raum (über den Home-Assistant-Bereich,
wie die Raum-Sensoren) und rechnet ihn mit belegung_logic aus. Websocket: fenster_heizung/gr_belegung."""
from __future__ import annotations

import logging
from datetime import timedelta
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from . import belegung_logic as BL
from .const import DOMAIN
from .gr_ent import OCC_DC, PRE, WIN_DC, area_of

_LOGGER = logging.getLogger(__name__)


def occ_entities(plan: dict[str, Any], rooms: dict[str, str], areas: dict[str, str], ent_area: dict[str, str], dcs: dict[str, str], dom: str = "binary_sensor", wanted: tuple[str, ...] = OCC_DC) -> dict[str, list[str]]:
    """Plan-Raum-ID → Entitäten der Art (Standard: Melder mit Bewegung/Belegung/Präsenz) im Bereich des Raums. dcs: Entität → device_class."""
    by_area: dict[str, list[str]] = {}
    for e, a in ent_area.items():
        if e.startswith(dom + ".") and not e.startswith(f"{dom}.{PRE}_") and dcs.get(e) in wanted:
            by_area.setdefault(a, []).append(e)
    out: dict[str, list[str]] = {}
    for r in plan.get("items") or []:
        if r.get("t") != "r" or r.get("ds") or not str(r.get("n") or "").strip():
            continue
        aid = area_of(r, rooms, areas)
        out[str(r.get("id"))] = list(by_area.get(aid, [])) if aid else []
    return out


async def collect(hass: HomeAssistant, days: int = 7) -> dict[str, Any]:
    gm = hass.data.get(DOMAIN, {}).get("grundriss")
    if gm is None:
        return {"days": days, "rooms": {}}
    from homeassistant.helpers import area_registry as ar, device_registry as dr, entity_registry as er
    areas = {a.id: a.name for a in ar.async_get(hass).async_list_areas()}
    devs = dr.async_get(hass)
    ent_area: dict[str, str] = {}
    for e in er.async_get(hass).entities.values():
        a = e.area_id or ((devs.async_get(e.device_id).area_id if e.device_id and devs.async_get(e.device_id) else None))
        if a:
            ent_area[e.entity_id] = a
    dcs = {s.entity_id: str(s.attributes.get("device_class") or "") for s in hass.states.async_all(["binary_sensor"]) if s.entity_id in ent_area}
    mp = occ_entities(gm.plan, gm.rooms, areas, ent_area, dcs)
    end = dt_util.utcnow()
    start = end - timedelta(days=max(1, min(30, int(days))))
    hist = await _history(hass, sorted({e for v in mp.values() for e in v}), start, end)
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


async def _history(hass: HomeAssistant, ents: list[str], start, end) -> dict[str, list[tuple[float, str]]]:
    if not ents:
        return {}
    try:
        from homeassistant.components.recorder import get_instance, history

        def job() -> dict[str, list[Any]]:
            return history.get_significant_states(hass, start, end, ents, include_start_time_state=True, significant_changes_only=False, no_attributes=True)

        r = await get_instance(hass).async_add_executor_job(job)
    except Exception:  # noqa: BLE001 - ohne Recorder gibt es keine Belegung
        _LOGGER.debug("Belegung: Verlauf nicht lesbar", exc_info=True)
        return {}
    out: dict[str, list[tuple[float, str]]] = {}
    for e, rows in (r or {}).items():
        out[e] = [((s.last_changed or s.last_updated).timestamp(), s.state) for s in rows if s is not None]
    return out


async def collect_day(hass: HomeAssistant, day_offset: int = 0, step_min: int = 15) -> dict[str, Any]:
    """D2 Zeitreise: je Plan-Raum Temperatur, offene Fenster und Bewegung für einen ganzen Tag (lokal, 0 Uhr bis 24 Uhr), in Schritten von step_min Minuten.
    day_offset 0 = heute, 1 = gestern …"""
    gm = hass.data.get(DOMAIN, {}).get("grundriss")
    if gm is None:
        return {"rooms": {}}
    from homeassistant.helpers import area_registry as ar, device_registry as dr, entity_registry as er
    areas = {a.id: a.name for a in ar.async_get(hass).async_list_areas()}
    devs = dr.async_get(hass)
    ent_area: dict[str, str] = {}
    for e in er.async_get(hass).entities.values():
        a = e.area_id or ((devs.async_get(e.device_id).area_id if e.device_id and devs.async_get(e.device_id) else None))
        if a:
            ent_area[e.entity_id] = a
    dcs = {s.entity_id: str(s.attributes.get("device_class") or "") for s in hass.states.async_all(["binary_sensor", "sensor"]) if s.entity_id in ent_area}
    occ = occ_entities(gm.plan, gm.rooms, areas, ent_area, dcs)
    win = occ_entities(gm.plan, gm.rooms, areas, ent_area, dcs, "binary_sensor", WIN_DC)
    tmp = occ_entities(gm.plan, gm.rooms, areas, ent_area, dcs, "sensor", ("temperature",))
    day0 = dt_util.start_of_local_day() - timedelta(days=max(0, min(30, int(day_offset))))
    start, end = dt_util.as_utc(day0), dt_util.as_utc(day0 + timedelta(days=1))
    step = max(5, min(60, int(step_min))) * 60
    n = int((end.timestamp() - start.timestamp()) // step)   # Tage mit Zeitumstellung sind 23 oder 25 Stunden lang
    ents = sorted({e for m in (occ, win, tmp) for v in m.values() for e in v})
    hist = await _history(hass, ents, start - timedelta(hours=6), end)   # Vorlauf, damit der Zustand um 0 Uhr bekannt ist
    t0 = start.timestamp()
    rooms: dict[str, Any] = {}
    for rid in occ:
        rooms[rid] = {
            "temp": BL.combine([BL.sample_num(hist.get(e, []), t0, step, n) for e in tmp.get(rid, [])], "mean"),
            "win": BL.combine([BL.sample_bool(hist.get(e, []), t0, step, n) for e in win.get(rid, [])], "sum"),
            "occ": BL.combine([BL.sample_bool(hist.get(e, []), t0, step, n) for e in occ.get(rid, [])], "max"),
        }
    return {"t0": t0, "step": step, "n": n, "rooms": rooms}
