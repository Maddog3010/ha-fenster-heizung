"""Modul 19 Hausfluss (Beta, nur für Sponsoren): Kacheln rund um das Haus mit Energiefluss.

Hier liegt nur die Einrichtung (Kacheln, Entitäten, Flussarten, Bilder). Die Werte liest das Dashboard live
aus Home Assistant, es wird nichts geschaltet.
"""
from __future__ import annotations

import logging
import re
import time
from datetime import timedelta
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_time_interval

from . import hausfluss_logic as L
from .backup import SafeStore
from .verlauf import merke
from .const import DOMAIN
from .geraete_calc import watts

_LOGGER = logging.getLogger(__name__)

SIGNAL_EF = f"{DOMAIN}_ef_update"   # v1.2: neue Flusswerte aus dem Backend (Abo `fenster_heizung/ef_live`, Sensoren)
TICK_S = 5
HEARTBEAT_S = 30                    # auch ohne Änderung alle 30 s senden, damit das Dashboard weiß: der Rechner läuft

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
MODE_SRC = ("auto", "einzel", "entity", "aus")
_MODE_E = re.compile(r"^(sensor|number|input_number|binary_sensor|switch|input_boolean)\.[a-z0-9_]+$")
MODES = ("pv", "halten", "haus", "netz")  # Akku-Modus: PV laden, Halten, Haus aus Batterie, Netzladen
FX = ("punkte", "teilchen")
VIEWS = ("brett", "neu")
# v0.8 Banner & Themen
BANNERS = ("band", "classic")
THEMES = ("nacht", "plan", "sterne", "garten")
SHAPES = ("kachel", "rund")
MOBILE = ("fluss", "raster", "brett")
LINKS = L.LINKS  # v1.2 B5: Kachel „aus den Haus-Werten“ (Einstellungen → Haus → Energiequellen)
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
        out["link"] = r.get("link") if r.get("link") in LINKS else ""
        try:
            rw = float(r.get("run_w", 10))
        except (TypeError, ValueError):
            rw = 10.0
        out["run_w"] = round(min(5000.0, max(1.0, rw)))
        out["pct"] = r.get("pct") if r.get("pct") in PCT else ""
        out["soc"] = _ent(r.get("soc"))  # Ladestand des Akkus in % (eigene Entität, hat Vorrang vor den Seiten-Feldern)
        try:
            cap = float(r.get("cap", 0))  # Kapazität des Akkus in kWh (optional, für „reicht bis …“)
        except (TypeError, ValueError):
            cap = 0.0
        out["cap"] = round(min(500.0, max(0.0, cap)), 1)
        xy = r.get("xy")  # freie Lage eines Kreises in der Neuen Ansicht: Anteil von Breite und Höhe (0 bis 1)
        try:
            out["xy"] = [round(min(1.0, max(0.0, float(xy[0]))), 3), round(min(1.0, max(0.0, float(xy[1]))), 3)] if isinstance(xy, (list, tuple)) and len(xy) == 2 else []
        except (TypeError, ValueError):
            out["xy"] = []
        out["status"] = r.get("status") if isinstance(r.get("status"), str) and _ST.match(r["status"]) else ""
        # v1.5 Akku-Modus: Entität mit dem Betriebsmodus und die Zuordnung ihrer Werte zu den vier Modi
        out["mode"] = r.get("mode") if isinstance(r.get("mode"), str) and _ST.match(r["mode"]) else ""
        # Quelle des Modus: auto (aus den Flüssen berechnet), einzel (je Modus ein eigener Wert), entity (eine Modus-Entität), aus
        out["mode_src"] = r.get("mode_src") if r.get("mode_src") in MODE_SRC else ("entity" if out["mode"] else "auto")
        me = r.get("mode_e") if isinstance(r.get("mode_e"), dict) else {}
        out["mode_e"] = {k: me[k] for k in ("pv", "netz", "haus") if isinstance(me.get(k), str) and _MODE_E.match(me[k])}
        try:
            th = float(r.get("mode_th", 15))
        except (TypeError, ValueError):
            th = 15.0
        out["mode_th"] = round(min(5000.0, max(1.0, th)))
        out["mode_goal"] = _ent(r.get("mode_goal"))  # Ziel-Ladestand in % (Zahl-Entität)
        mm = r.get("mode_map") if isinstance(r.get("mode_map"), dict) else {}
        out["mode_map"] = {str(k)[:60]: v for k, v in list(mm.items())[:16] if isinstance(k, str) and k and v in MODES} if out["mode"] else {}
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
        "fx": r.get("fx") if r.get("fx") in FX else "punkte",
        "view": r.get("view") if r.get("view") in VIEWS else "brett",
        "cvd": bool(r.get("cvd", False)),
        "sankey": bool(r.get("sankey", False)),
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
        self.rechner = L.Rechner()
        self.live: dict[str, Any] | None = None   # letzter gesendeter Stand des Fluss-Rechners
        self._sent = 0.0
        self._unsub: Any = None

    async def async_start(self) -> None:
        d = await self._store.async_load()
        self.cfg = clean_cfg(d)
        if self.cfg["hd_mig"] < HD_MIG:
            n = migrate_hd(self.cfg)
            await self._store.async_save(self.cfg)
            if n:
                _LOGGER.info("Hausfluss: %s Kachel(n) einmalig auf HD-Bilder umgestellt (Original in image_alt)", n)
        self._unsub = async_track_time_interval(self.hass, self._tick, timedelta(seconds=TICK_S))
        self._kern_anmelden()

    def async_stop(self) -> None:
        if self._unsub is not None:
            self._unsub()
            self._unsub = None
        kern = self.hass.data.get(DOMAIN, {}).get("kern")
        if kern is not None:
            try:
                kern.register.zurueckziehen("hausfluss")
            except Exception:  # noqa: BLE001 - Aufräumen darf nie stören
                _LOGGER.debug("Hausfluss: Kern-Abmeldung fehlgeschlagen", exc_info=True)

    # ------------------------------------------------------------------ Kern (nur in der next-Version vorhanden)
    def _kern_anmelden(self) -> None:
        """Neuaufbau: Fähigkeiten für andere Module anbieten (Flüsse, Bilanz, Quoten). Nur mit Sponsor Max in next; ohne Kern (beta) geschieht nichts."""
        kern = self.hass.data.get(DOMAIN, {}).get("kern")
        if kern is None:
            return
        try:
            r, bed = kern.register, kern.next_erlaubt
            r.anbieten("hausfluss.fluesse", "hausfluss", lambda: (self.live or {}).get("fluesse"), bedingung=bed)
            r.anbieten("hausfluss.bilanz", "hausfluss", lambda: (self.live or {}).get("bilanz"), bedingung=bed)
            r.anbieten("hausfluss.quote", "hausfluss", lambda: (self.live or {}).get("quote"), bedingung=bed)
        except Exception:  # noqa: BLE001 - der Kern darf das Modul nie stören
            _LOGGER.debug("Hausfluss: Kern-Anmeldung fehlgeschlagen", exc_info=True)

    # ------------------------------------------------------------------ Fluss-Rechner (v1.2)
    def _energy(self) -> dict[str, Any]:
        haus = self.hass.data.get(DOMAIN, {}).get("haus")
        en = ((haus.data if haus is not None else {}) or {}).get("energy")
        return en if isinstance(en, dict) else {}

    def _leser(self) -> L.Leser:
        def st(eid: str) -> Any:
            return self.hass.states.get(eid) if eid else None

        def w(eid: str) -> float | None:
            s = st(eid)
            return watts(s.state, s.attributes.get("unit_of_measurement")) if s is not None else None

        def unit(eid: str) -> str:
            s = st(eid)
            return str(s.attributes.get("unit_of_measurement") or "") if s is not None else ""

        return L.Leser(w, unit)

    def _nodes(self) -> dict[str, dict[str, Any]]:
        en = self._energy()
        return {p: L.resolve_link(n, en) for p, n in self.cfg["nodes"].items() if n.get("on")}

    def compute(self, force: bool = False) -> None:
        """Ein Takt: rechnen und – nur bei Änderung, spätestens alle 30 s – an Dashboard und Sensoren melden."""
        if not self.sponsor():
            if self.live is not None:
                self.live = None
                async_dispatcher_send(self.hass, SIGNAL_EF)
            return
        try:
            snap = self.rechner.takt(time.time(), self._nodes(), self.cfg["hub"], self._leser())
        except Exception:  # noqa: BLE001 - ein Rechenfehler darf nie bis ins Dashboard
            _LOGGER.debug("Hausfluss: Rechnen fehlgeschlagen", exc_info=True)
            return
        snap["preis"] = self._preis(time.time())
        snap["auto"] = self._auto()
        h = (snap.get("bilanz") or {}).get("hinweis") or {}
        fix = h.get("fix")
        if fix:  # Kachel aus den Haus-Werten: das Vorzeichen steht dort, nicht an der Kachel
            fix["link"] = bool((self.cfg["nodes"].get(fix["pos"]) or {}).get("link"))
        now = time.time()
        if force or not L.gleich(self.live, snap) or now - self._sent >= HEARTBEAT_S:
            self.live = snap
            self._sent = now
            async_dispatcher_send(self.hass, SIGNAL_EF)

    def _auto(self) -> dict[str, Any] | None:
        """Ladeart am Auto-Symbol aus Modul 8: pv = nur Sonne, minpv = Sonne mit Netz-Minimum, now = Voll. Nur, wenn ein Auto angesteckt ist."""
        wb = self.hass.data.get(DOMAIN, {}).get("wallbox")
        try:
            if wb is None or not wb.configured() or not wb.ok:
                return None
            car = (wb.info or {}).get("car")
            if car not in (2, 3, 4):  # lädt, wartet, fertig – sonst steckt nichts an
                return None
            mode = (wb._eff_cfg(wb.who) or {}).get("mode")
            q = getattr(wb, "_quick", None)
            if q:
                mode = "pv" if q.get("k") == "sun" else "now"
            return L.auto_ansicht(mode, car)
        except Exception:  # noqa: BLE001 - Zusatzanzeige, nie ein Grund für einen Fehler
            return None

    def _preis(self, jetzt: float) -> dict[str, Any] | None:
        """Strompreis jetzt (Modul 14, Preisdienst) mit Stufe im Vergleich zum Tag; alle 5 Minuten neu, sonst aus dem Zwischenspeicher."""
        zs = getattr(self, "_preis_zs", None)
        if zs is not None and jetzt - zs[0] < 300:
            return zs[1]
        out = None
        try:
            from . import preisdienst  # noqa: PLC0415
            from homeassistant.util import dt as dt_util  # noqa: PLC0415

            nun = dt_util.now()
            p = preisdienst.preis(self.hass, "strom", nun)
            if p and p.get("ct") is not None:
                tag = []
                for h in range(24):
                    q = preisdienst.preis(self.hass, "strom", nun.replace(hour=h, minute=30, second=0, microsecond=0))
                    tag.append(float(q["ct"]) if q and q.get("ct") is not None else None)
                out = {"ct": round(float(p["ct"]), 1), "stufe": L.preis_stufe(float(p["ct"]), tag), "dyn": bool(p.get("dyn"))}
        except Exception:  # noqa: BLE001 - der Preis ist ein Zusatz, nie ein Grund für einen Fehler
            out = None
        self._preis_zs = (jetzt, out)
        return out

    async def _tick(self, _now: Any = None) -> None:
        self.compute()

    def live_snapshot(self) -> dict[str, Any]:
        return self.live if self.live is not None else {"ok": False, "locked": not self.sponsor()}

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
        merke(self.hass, "hausfluss", self.cfg, cfg)
        self.cfg = cfg
        await self._store.async_save(self.cfg)
        self.compute(force=True)  # neue Kacheln sofort rechnen, das Dashboard wartet nicht auf den nächsten Takt
        return self.snapshot()
