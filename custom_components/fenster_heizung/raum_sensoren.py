"""Räume als Entitäten in Home Assistant (früher Modul 0, Build 9). Namen und Kennungen sind unverändert geblieben.

Je Raum entstehen auf Wunsch (Räume → „Raum-Sensoren“):
  sensor.strom_waerme_raum_<name>_flaeche, _temperatur, _luftfeuchte, _fensterflaeche, _zuletzt_belegt, _lampen_an
  binary_sensor.strom_waerme_raum_<name>_fenster_offen, _belegt
und einmal sensor.strom_waerme_haus_wohnflaeche. Räume und ihre Geräte kommen aus kern/raeume.py.
"""
from __future__ import annotations

import re
from datetime import timedelta
from typing import Any, Callable

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect, async_dispatcher_send

from .const import DOMAIN
from .kern.raeume import raeume

SIGNAL = "fenster_heizung_raum"
PRE = "strom_waerme"
DEVICE = {"identifiers": {(DOMAIN, "grundriss")}, "name": "Strom & Wärme · Räume", "manufacturer": "Strom & Wärme", "model": "Räume", "entry_type": "service"}
WIN_DC = ("window", "door", "opening", "garage_door")
OCC_DC = ("motion", "occupancy", "presence")
OUT_RE = re.compile(r"terrasse|balkon|garten|außen|aussen|hof|carport|einfahrt", re.I)
BK_RE = re.compile(r"terrasse|balkon|loggia", re.I)   # F1: zählen anteilig (Plan-Einstellung bk = 25 oder 50 %)
SENS = ("flaeche", "temperatur", "lampen_an", "luftfeuchte", "fensterflaeche", "zuletzt_belegt")
EVENT = "strom_waerme_raum_geaendert"   # v0.17 B8: feuert, wenn sich bei einem Raum Fenster, Belegung oder Lampen ändern
EVENT_KINDS = ("fenster_offen", "belegt", "lampen_an")
BINS = ("fenster_offen", "belegt")
LABEL = {"flaeche": "Fläche", "temperatur": "Temperatur", "lampen_an": "Lampen an", "fenster_offen": "Fenster offen", "belegt": "belegt", "luftfeuchte": "Luftfeuchte", "fensterflaeche": "Fensterfläche", "zuletzt_belegt": "zuletzt belegt"}


def _norm(s: Any) -> str:
    return re.sub(r"zimmer|raum|[^a-zäöüß0-9]", "", str(s or "").lower())


def slug(s: Any) -> str:
    t = str(s or "").lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss")
    return re.sub(r"[^a-z0-9]+", "_", t).strip("_")[:40] or "raum"


def raum_changes(prev: dict[str, Any] | None, new: dict[str, Any] | None) -> list[dict[str, Any]]:
    """v0.17 B8: Was hat sich zwischen zwei Berechnungen bei Fenster, Belegung und Lampen geändert? Beim ersten Mal (ohne Vorgänger) nichts."""
    out: list[dict[str, Any]] = []
    if not prev or not new:
        return out
    for k, r in new["rows"].items():
        o = prev["rows"].get(k)
        if r.get("kind") in EVENT_KINDS and o is not None and o.get("value") is not None and r.get("value") is not None and o["value"] != r["value"]:
            out.append({"raum_id": r["room"], "raum": r["name"].rsplit(" ", 1 if r["kind"] == "belegt" else 2)[0], "bereich": r.get("area", ""), "was": r["kind"], "alt": o["value"], "neu": r["value"]})
    return out


def compute(raeume: list[dict[str, Any]], je: dict[str, list[str]], states: dict[str, tuple[str, dict]], anteil: int = 0) -> dict[str, Any]:
    """Alle Werte auf einmal. je: Raum → Entitäten, states: Entität → (Zustand, Attribute), anteil: Balkon und Terrasse in % der Wohnfläche."""
    rows: dict[str, dict[str, Any]] = {}
    watch: set[str] = set()
    used: set[str] = set()
    total = 0.0
    for r in raeume:
        name, rid = r["name"], r["id"]
        wm = float(r.get("wm2") or r.get("m2") or 0)
        if not OUT_RE.search(name):
            total += wm
        elif anteil in (25, 50) and BK_RE.search(name):
            total += wm * anteil / 100
        s = slug(name)
        while s in used:
            s += "_2"
        used.add(s)
        ents = je.get(rid, [])
        temps, wins, occ, lamps_on, lamps, hum = [], [], [], 0, 0, []
        for e in ents:
            st = states.get(e)
            if not st:
                continue
            val, attrs = st
            dom = e.split(".")[0]
            dc = attrs.get("device_class")
            if dom == "sensor" and dc in ("temperature", "humidity") and not e.startswith(f"sensor.{PRE}_raum_"):
                try:
                    (temps if dc == "temperature" else hum).append(float(val))
                    watch.add(e)
                except (TypeError, ValueError):
                    pass
            elif dom == "binary_sensor" and dc in (*WIN_DC, *OCC_DC) and not e.startswith(f"binary_sensor.{PRE}_"):
                watch.add(e)
                if val == "on":
                    (wins if dc in WIN_DC else occ).append(e)
            elif dom == "light":
                watch.add(e)
                lamps += 1
                lamps_on += 1 if val == "on" else 0
        da = bool(ents) or bool(r.get("bereich"))
        base = {"room": rid, "slug": s, "area": r.get("bereich") or "", "floor": r.get("etage", "")}

        def z(kind: str, wert: Any, **k: Any) -> None:
            rows[f"{rid}:{kind}"] = {**base, "kind": kind, "name": f"{name} {LABEL[kind]}", "value": wert, **k}  # noqa: B023 - wird sofort benutzt

        z("flaeche", r.get("m2") or None, unit="m²", icon="mdi:floor-plan", sc="measurement")
        z("temperatur", round(sum(temps) / len(temps), 1) if temps else None, unit="°C", dc="temperature", sc="measurement", attrs={"sensoren": len(temps)})
        z("luftfeuchte", round(sum(hum) / len(hum), 1) if hum else None, unit="%", dc="humidity", sc="measurement", attrs={"sensoren": len(hum)})
        z("fensterflaeche", r.get("fm2") or None, unit="m²", icon="mdi:window-closed-variant", sc="measurement")
        z("zuletzt_belegt", None, dc="timestamp", attrs={})
        z("lampen_an", lamps_on if da else None, icon="mdi:lightbulb-group", sc="measurement", attrs={"lampen": lamps})
        z("fenster_offen", bool(wins) if da else None, dc="window", attrs={"offen": wins})
        z("belegt", bool(occ) if da else None, dc="occupancy", attrs={"durch": occ})
    rows["haus:wohnflaeche"] = {"room": "", "slug": "haus", "kind": "wohnflaeche", "name": "Haus Wohnfläche", "value": round(total, 1), "unit": "m²", "icon": "mdi:home-floor-0", "sc": "measurement"}
    return {"rows": rows, "watch": sorted(watch)}


def entity_id_for(platform: str, key: str, row: dict[str, Any]) -> str:
    if key == "haus:wohnflaeche":
        return f"sensor.{PRE}_haus_wohnflaeche"
    return f"{platform}.{PRE}_raum_{row['slug']}_{row['kind']}"


# ---------------------------------------------------------------- Home Assistant
def _snapshot(hass: HomeAssistant) -> dict[str, Any] | None:
    d = raeume(hass)
    if d is None or not d.bereit or not d.d["sensoren"]:
        return None
    je: dict[str, list[str]] = {}
    for e, r in d.idx().items():
        je.setdefault(r, []).append(e)
    states = {s.entity_id: (s.state, dict(s.attributes)) for s in hass.states.async_all(["sensor", "binary_sensor", "light"]) if s.entity_id in d.idx()}
    return compute(d.liste(), je, states, d.d.get("anteil") or 0)


def register(hass: HomeAssistant, platform: str, add: Callable[[list], None], make: Callable[[str], Any], on_unload: Callable[[Callable], None]) -> None:
    """Plattform anmelden (sensor oder binary_sensor). Neue Räume werden nachgelegt, entfernte werden „nicht verfügbar“."""
    from homeassistant.const import EVENT_STATE_CHANGED
    from homeassistant.helpers.event import async_call_later, async_track_time_interval

    store = hass.data.setdefault(DOMAIN, {})
    have: set[str] = set()
    kinds = ("flaeche", "temperatur", "lampen_an", "wohnflaeche", "luftfeuchte", "fensterflaeche", "zuletzt_belegt") if platform == "sensor" else BINS
    st: dict[str, Any] = {"watch": set(), "later": None, "gm": None}

    @callback
    def _sync(*_a) -> None:
        snap = _snapshot(hass)
        if snap:   # v0.17 B8: „zuletzt belegt“ merken (im Speicher, nach einem Neustart leer bis zur nächsten Belegung) und Änderungen als Ereignis melden
            from datetime import datetime, timezone
            last = store.setdefault("raum_last_occ", {})
            for k, r in snap["rows"].items():
                if r.get("kind") == "belegt" and r.get("value"):
                    last[r["room"]] = datetime.now(timezone.utc)
            for r in snap["rows"].values():
                if r.get("kind") == "zuletzt_belegt":
                    r["value"] = last.get(r["room"])
            for c in raum_changes(store.get("raum_vals"), snap):
                hass.bus.async_fire(EVENT, c)
        store["raum_vals"] = snap
        st["watch"] = set(snap["watch"]) if snap else set()
        if snap:
            new = [k for k, r in snap["rows"].items() if r["kind"] in kinds and k not in have]
            if new:
                have.update(new)
                add([make(k, entity_id_for(platform, k, snap["rows"][k])) for k in new])
        gm = raeume(hass)
        if gm is not None and st["gm"] is None:
            st["gm"] = gm.listen(_soon)
        async_dispatcher_send(hass, SIGNAL)

    @callback
    def _soon(*_a) -> None:
        if st["later"] is None:
            @callback   # 2026.11.4.3b2: ohne @callback lief _go in einem Hilfs-Thread → async_dispatcher_send aus fremdem Thread (RuntimeError)
            def _go(_now) -> None:
                st["later"] = None
                _sync()
            st["later"] = async_call_later(hass, 2, _go)

    @callback
    def _changed(ev) -> None:
        if ev.data.get("entity_id") in st["watch"]:
            _soon()

    store.setdefault("raum_sync", []).append(_soon)
    unsubs = [hass.bus.async_listen(EVENT_STATE_CHANGED, _changed), async_track_time_interval(hass, _sync, timedelta(minutes=5)),
              hass.bus.async_listen("area_registry_updated", _soon), hass.bus.async_listen("entity_registry_updated", _soon)]

    def _gone() -> None:
        for u in unsubs:
            u()
        if st["gm"]:
            st["gm"]()
        if st["later"]:
            st["later"]()
        try:
            store.get("raum_sync", []).remove(_soon)
        except ValueError:
            pass

    on_unload(_gone)
    _sync()


def poke(hass: HomeAssistant) -> None:
    """Nach dem Ein-/Ausschalten in Modul 0: sofort neu berechnen."""
    for f in list(hass.data.get(DOMAIN, {}).get("raum_sync", [])):
        f()


class Base:
    _attr_has_entity_name = False
    _attr_should_poll = False

    def __init__(self, key: str, eid: str) -> None:
        self._key = key
        self._attr_unique_id = f"{DOMAIN}_raum_{key.replace(':', '_')}"
        self._attr_device_info = DEVICE
        self.entity_id = eid

    def _row(self) -> dict[str, Any] | None:
        v = self.hass.data.get(DOMAIN, {}).get("raum_vals") if self.hass else None
        return (v or {}).get("rows", {}).get(self._key) if v else None

    @property
    def available(self) -> bool:
        r = self._row()
        return r is not None and r.get("value") is not None

    @property
    def name(self) -> str | None:
        return (self._row() or {}).get("name") or self._key

    @property
    def icon(self) -> str | None:
        return (self._row() or {}).get("icon")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        r = self._row() or {}
        return {**(r.get("attrs") or {}), **({"bereich": r["area"]} if r.get("area") else {})}

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(async_dispatcher_connect(self.hass, SIGNAL, self._refresh))

    @callback
    def _refresh(self, *_a) -> None:
        self.async_write_ha_state()
