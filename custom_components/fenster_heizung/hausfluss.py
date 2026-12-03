"""Modul 19 Hausfluss (Beta, nur für Sponsoren): Kacheln rund um das Haus mit Energiefluss.

Hier liegt nur die Einrichtung (Kacheln, Entitäten, Flussarten, Bilder). Die Werte liest das Dashboard live
aus Home Assistant, es wird nichts geschaltet.
"""
from __future__ import annotations

import logging
import re
from typing import Any

from homeassistant.core import HomeAssistant

from .backup import SafeStore
from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

# v0.6: eingebaute Symbole (svg:…) → HD-Bilder aus der Grafik-Bibliothek (hd:…). Emojis, mdi und eigene Bilder bleiben.
HD_MAP = {
    "sonne": "pvRoof", "solar": "pvRoof", "haus": "house", "akku": "battery", "auto": "car", "wallbox": "wallbox",
    "steckdose": "plug", "waschmaschine": "washer", "trockner": "dryer", "kuehlschrank": "fridge", "wasser": "boiler",
    "blitz": "bolt", "heizung": "radiator", "netz": "grid", "lampe": "lamp",
}
HD_MIG = 2  # Stand der einmaligen Umstellung (2 = v0.7: Haus in der Mitte vom Emoji 🏠 auf das HD-Haus)

POSITIONS = ("top_1", "top_2", "left_1", "left_2", "left_3", "left_4", "right_1", "right_2", "right_3", "right_4", "bottom", "bottom_2")
FLOWS = ("consume", "supply", "both", "split")
SIDES = ("top", "bottom", "left", "right")
MAX_CHIPS = 4
_ENT = re.compile(r"^(sensor|number|input_number|counter)\.[a-z0-9_]+$")
# v0.7 Status-Punkt: Entität mit Zustand (läuft, wartet, Störung), auch Schalter, Auswahl und Geräte
_ST = re.compile(r"^(sensor|binary_sensor|switch|select|input_select|input_boolean|climate|vacuum|water_heater|fan|light|media_player|lawn_mower)\.[a-z0-9_]+$")
PCT = ("", "none", *("top", "bottom", "left", "right"))
LINES = ("mono", "grad")
# v0.8 Banner & Themen
BANNERS = ("band", "classic")
THEMES = ("nacht", "plan", "sterne", "garten")
SHAPES = ("kachel", "rund")
MOBILE = ("fluss", "raster", "brett")
_COLOR = re.compile(r"^#[0-9a-fA-F]{6}$")
_IMG = re.compile(r"^(svg:[a-z]{2,20}|hd:[A-Za-z]{2,24}|mdi:[a-z0-9-]{2,60}|/local/[A-Za-z0-9_./-]{1,150}|https://[^\s<>\"']{4,200})$")


def _ent(v: Any) -> str:
    return v if isinstance(v, str) and _ENT.match(v) else ""


def migrate_hd(cfg: dict[str, Any]) -> int:
    """Einmalig: eingebaute Symbole auf HD-Bilder umstellen, das Original bleibt in image_alt. Gibt die Zahl der Kacheln zurück."""
    if cfg.get("hd_mig", 0) >= HD_MIG:
        return 0
    n = 0
    hub = cfg["hub"]
    if cfg.get("hd_mig", 0) < 2 and hub.get("image") in ("🏠", "🏡") and not hub.get("image_alt"):
        hub["image_alt"], hub["image"] = hub["image"], "hd:house"
        n += 1
    for node in [hub, *cfg["nodes"].values()]:
        img = node.get("image", "")
        if img.startswith("svg:") and img[4:] in HD_MAP:
            node["image_alt"], node["image"] = img, "hd:" + HD_MAP[img[4:]]
            n += 1
    cfg["hd_mig"] = HD_MIG
    return n


def _img(v: Any, default: str) -> str:
    if not isinstance(v, str):
        return default
    v = v.strip()
    if re.match(r"^mdi\s*:", v, re.I):  # „Mdi:Solar_Panel“ → „mdi:solar-panel“
        v = "mdi:" + re.sub(r"[_\s]+", "-", re.sub(r"^mdi\s*:\s*", "", v, flags=re.I).lower())
    if v in ("", "none"):
        return default if v == "" else "none"
    if _IMG.match(v) or (1 <= len(v) <= 8 and not re.search(r"[<>\"'&\x00-\x1f]", v)):
        return v
    return default


def _label(v: Any) -> str:
    return re.sub(r"[<>\"'&]", "", str(v or "").strip())[:24]


def _name(v: Any, default: str) -> str:
    return re.sub(r"[<>\"'&]", "", str(v or "").strip())[:30] or default


HA_KINDS = ("solar", "speicher", "waermepumpe", "wallbox", "sonstiges")  # Zuordnung der Haus-Akte (ohne Rauchmelder)


def clean_node(raw: Any, hub: bool = False) -> dict[str, Any]:
    r = raw if isinstance(raw, dict) else {}
    out: dict[str, Any] = {
        "on": bool(r.get("on", True)),
        "name": _name(r.get("name"), "Haus" if hub else "Kachel"),
        "image": _img(r.get("image"), "hd:house" if hub else "⚡"),
        "image_alt": _img(r.get("image_alt"), ""),
        "color": r.get("color") if isinstance(r.get("color"), str) and _COLOR.match(r["color"]) else "",
    }
    for s in SIDES:
        out[s] = _ent(r.get(s))
        out[s + "_label"] = _label(r.get(s + "_label"))
    if hub:
        out["calc"] = "rest" if r.get("calc") == "rest" else "total"
        out["ring"] = r.get("ring") is not False
        out["chips"] = list(dict.fromkeys(e for e in (_ent(x) for x in (r.get("chips") or [])[:8] if isinstance(x, str)) if e))[:MAX_CHIPS]
    else:
        out["flow"] = r.get("flow") if r.get("flow") in FLOWS else "consume"
        out["power"] = _ent(r.get("power"))
        out["power_to_node"] = _ent(r.get("power_to_node"))
        out["power_to_house"] = _ent(r.get("power_to_house"))
        out["invert"] = bool(r.get("invert", False))
        try:
            rw = float(r.get("run_w", 10))
        except (TypeError, ValueError):
            rw = 10.0
        out["run_w"] = round(min(5000.0, max(1.0, rw)))
        out["pct"] = r.get("pct") if r.get("pct") in PCT else ""
        out["status"] = r.get("status") if isinstance(r.get("status"), str) and _ST.match(r["status"]) else ""
        # v0.9 W3 Gruppen-Kachel: mehrere Leistungssensoren als Summe
        out["group"] = list(dict.fromkeys(e for e in (_ent(x) for x in (r.get("group") or [])[:16] if isinstance(x, str)) if e))[:8]
        # Strom-Reiter: Werte von Modul 4/8 übernehmen ("" = automatisch, "own" = eigene Rechnung, "wb" = Modul 8, "gs:<id>" = Gerät in Modul 4)
        src = str(r.get("src") or "")
        out["src"] = src if (src in ("", "own", "wb") or re.match(r"^gs:[A-Za-z0-9_-]{1,40}$", src)) else ""
        # Haus-Akte (Lab, ab b24): Art des Geräts, damit die Kachel Garantie und Steckbrief aus der App zeigen kann ("" = keine)
        out["ha"] = r.get("ha") if r.get("ha") in HA_KINDS else ""
    return out


def clean_cfg(raw: Any) -> dict[str, Any]:
    r = raw if isinstance(raw, dict) else {}
    hero = r.get("hero") if isinstance(r.get("hero"), dict) else {}
    nodes_raw = r.get("nodes") if isinstance(r.get("nodes"), dict) else {}
    return {
        "hero": {"show": hero.get("show") is not False},
        "keep_old": bool(r.get("keep_old", False)),
        "lines": r.get("lines") if r.get("lines") in LINES else "mono",
        "banner": r.get("banner") if r.get("banner") in BANNERS else "band",
        "theme": r.get("theme") if r.get("theme") in THEMES else "nacht",
        "shape": r.get("shape") if r.get("shape") in SHAPES else "kachel",
        "mobile": r.get("mobile") if r.get("mobile") in MOBILE else "fluss",
        "today": r.get("today") is not False,
        "hd_mig": int(r.get("hd_mig") or 0) if str(r.get("hd_mig") or 0).isdigit() else 0,
        "hub": clean_node(r.get("hub"), hub=True),
        "nodes": {p: clean_node(nodes_raw[p]) for p in POSITIONS if isinstance(nodes_raw.get(p), dict)},
    }


class FlussManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_hausfluss")
        self.cfg = clean_cfg({})

    async def async_start(self) -> None:
        d = await self._store.async_load()
        self.cfg = clean_cfg(d)
        if self.cfg["hd_mig"] < HD_MIG:
            n = migrate_hd(self.cfg)
            await self._store.async_save(self.cfg)
            if n:
                _LOGGER.info("Hausfluss: %s Kachel(n) einmalig auf HD-Bilder umgestellt (Original in image_alt)", n)

    def sponsor(self) -> bool:
        sm = self.hass.data.get(DOMAIN, {}).get("sponsor")
        try:
            return bool(sm and sm.snapshot().get("active"))
        except Exception:  # noqa: BLE001 - ohne Sponsor-Prüfung bleibt das Modul zu
            return False

    def snapshot(self) -> dict[str, Any]:
        ok = self.sponsor()
        return {"locked": not ok, "cfg": self.cfg if ok else clean_cfg({})}

    async def async_set(self, raw: Any) -> dict[str, Any]:
        if not self.sponsor():
            return self.snapshot()
        cfg = clean_cfg(raw)
        cfg["hd_mig"] = max(cfg["hd_mig"], self.cfg.get("hd_mig", 0))  # die Umstellung läuft nur einmal
        self.cfg = cfg
        await self._store.async_save(self.cfg)
        return self.snapshot()
