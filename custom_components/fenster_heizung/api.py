"""WebSocket-Schnittstelle für das Dashboard (Heizplan, Anordnung, Anwesenheit)."""
from __future__ import annotations

import inspect
import json
import logging
import os
import re
from datetime import date
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect, async_dispatcher_send
from homeassistant.helpers.storage import Store

from .benutzer import apply_change, clean_user
from .verlauf import WHO
from .away_logic import clean_away
from .backup import SafeStore
from .kern import raetsel_ketten as RK
from .eingabe import EingabeFehler
from .const import (
    CONF_BLOCK_FROM,
    BACKUP_FORMAT,
    CONF_BLOCK_TO,
    DOMAIN,
    GROUP_ICON_IDS,
    MAX_GROUPS,
    MAX_PHOTO_CHARS,
    MAX_PHOTOS,
    PLAN_MODES,
    ROOM_ICON_IDS,
)
from .garten import ws_garten_get, ws_garten_reset, ws_garten_save
from .general import clean_general
from .options import clean_options, ohne_geraet
from .presence import clean_presence
from .wasser import clean_modules, clean_wasser

_LOGGER = logging.getLogger(__name__)

MP_BLOCKS = {
    "ww": ("speicher", "verlauf", "zeitplan", "zirk", "leg", "pv", "zustand"),
    "en": ("kacheln", "fluss", "verlauf", "verteilung", "kosten", "heizung", "hinweise"),
    "gs": ("kacheln", "fenster", "geraete", "verlauf", "jahr"),
}
_MP_DEV = re.compile(r"^[a-z0-9]{1,16}$")


def clean_layout(raw: Any) -> dict[str, Any]:
    """Anordnung und Symbole prüfen, unbekannte Werte verwerfen."""
    raw = raw if isinstance(raw, dict) else {}
    rooms: list[str] = []
    for r in raw.get("rooms") or []:
        if isinstance(r, str) and r not in rooms:
            rooms.append(r[:64])
    icons = {
        str(k)[:64]: v
        for k, v in (raw.get("icons") or {}).items()
        if isinstance(v, str) and v in ROOM_ICON_IDS
    }
    groups: list[dict[str, Any]] = []
    used: set[str] = set()
    seen_ids: set[str] = set()
    for g in (raw.get("groups") or [])[:MAX_GROUPS]:
        if not isinstance(g, dict):
            continue
        gid = str(g.get("id") or "")[:16]
        name = str(g.get("name") or "").strip()[:30]
        if not gid or not name or gid in seen_ids:
            continue
        seen_ids.add(gid)
        members: list[str] = []
        for r in g.get("rooms") or []:
            if isinstance(r, str) and r not in used and r not in members:
                members.append(r[:64])
        used.update(members)
        icon = g.get("icon")
        groups.append(
            {
                "id": gid,
                "name": name,
                "icon": icon if icon in GROUP_ICON_IDS else GROUP_ICON_IDS[0],
                "rooms": members,
            }
        )
    out: dict[str, Any] = {"rooms": rooms, "icons": icons, "groups": groups, "mess": clean_mess(raw.get("mess"))}
    out.update(_clean_look(raw))
    return out


BAT_ENT = re.compile(r"^(sensor|binary_sensor)\.[a-z0-9_]{1,200}$")
MAX_MESS = 20
_MS_ID = re.compile(r"^ms_[a-z0-9]{1,16}$")
_MS_ENT = re.compile(r"^(sensor|binary_sensor)\.[a-z0-9_]{1,200}$")


def clean_mess(raw: Any) -> list[dict[str, Any]]:
    """Messräume in Modul 1: Raum nur mit Temperatur und Luftfeuchte, steuert nichts.

    "parts" hält die Bausteine des Raums (heute nur "mess"), damit später Räume aus Bausteinen möglich sind.
    "loc": "in" (im Haus) oder "out" (draußen, z. B. Terrasse oder Carport): außen gibt es keinen Wohlfühlbereich und
    keinen Schimmelhinweis, dafür Frost; im Grundriss wird ein Außen-Messraum als Außenfläche gezeichnet.
    """
    out: list[dict[str, Any]] = []
    seen: set[str] = set()

    def num(v: Any, d: float, lo: float, hi: float) -> float:
        try:
            x = float(v)
        except (TypeError, ValueError):
            return d
        return d if x != x else min(max(x, lo), hi)

    def ent(v: Any, sensor_only: bool = True) -> str:
        if not isinstance(v, str) or not _MS_ENT.match(v):
            return ""
        return v if (v.startswith("sensor.") or not sensor_only) else ""

    for m in (raw if isinstance(raw, list) else [])[:MAX_MESS]:
        if not isinstance(m, dict):
            continue
        mid, name = str(m.get("id") or ""), str(m.get("name") or "").strip()[:30]
        temp, hum = ent(m.get("temp")), ent(m.get("hum"))
        if not _MS_ID.match(mid) or mid in seen or not name or not (temp or hum):
            continue
        seen.add(mid)
        t_lo, t_hi = num(m.get("t_lo"), 18, -20, 40), num(m.get("t_hi"), 24, -20, 40)
        h_lo, h_hi = num(m.get("h_lo"), 40, 0, 100), num(m.get("h_hi"), 60, 0, 100)
        if t_lo >= t_hi:
            t_lo, t_hi = 18.0, 24.0
        if h_lo >= h_hi:
            h_lo, h_hi = 40.0, 60.0
        out.append({
            "id": mid, "name": name, "parts": ["mess"], "temp": temp, "hum": hum, "bat": ent(m.get("bat"), False),
            "mm": m.get("mm") is not False, "dew": m.get("dew") is True, "mold": m.get("mold") is True,
            "t_lo": t_lo, "t_hi": t_hi, "h_lo": h_lo, "h_hi": h_hi, "stale": int(num(m.get("stale"), 60, 10, 1440)),
            "loc": "out" if m.get("loc") == "out" else "in",  # innen oder außen (2026.11.3b9)
        })
    return out


_HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
_PHOTO = re.compile(r"^data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$")


RK_TYPES = ("wohnen", "schlafen", "bad", "kind", "kueche", "buero", "flur", "esszimmer", "wintergarten", "hwr", "werkstatt", "fitness", "dachboden", "garage", "carport", "mess")


def _clean_look(raw: dict[str, Any]) -> dict[str, Any]:
    """Akzentfarbe, Raumfarben, Raumfotos und Wetteranzeige prüfen."""
    out: dict[str, Any] = {}
    accent = raw.get("accent")
    if isinstance(accent, str) and _HEX.match(accent):
        out["accent"] = accent.lower()
    colors = {
        str(k)[:64]: v.lower()
        for k, v in (raw.get("colors") or {}).items()
        if isinstance(raw.get("colors"), dict) and isinstance(v, str) and _HEX.match(v)
    }
    if colors:
        out["colors"] = colors
    photos: dict[str, str] = {}
    if isinstance(raw.get("photos"), dict):
        for k, v in raw["photos"].items():
            if len(photos) >= MAX_PHOTOS:
                break
            if isinstance(v, str) and len(v) <= MAX_PHOTO_CHARS and _PHOTO.match(v):
                photos[str(k)[:64]] = v
    if photos:
        out["photos"] = photos
    wx = raw.get("wx")
    if isinstance(wx, dict):
        clean: dict[str, Any] = {}
        ent = wx.get("entity")
        if isinstance(ent, str) and re.match(r"^weather\.[a-z0-9_]+$", ent):
            clean["entity"] = ent
        out_s = wx.get("outdoor")
        if isinstance(out_s, str) and re.match(r"^sensor\.[a-z0-9_]+$", out_s):
            clean["outdoor"] = out_s
        if clean:
            out["wx"] = clean
    # Einstellungen 3.0 (E5): Einfach / Experte für alle Seiten im Einstell-Menü
    if raw.get("stmode") in ("einfach", "experte"):
        out["stmode"] = raw["stmode"]
    # Sponsor-Lounge 2.0 (L1): neue Lounge (Seiten) oder „wie bisher“
    store = raw.get("store")
    if isinstance(store, dict):
        sc = {k: store[k] for k in ("icon", "tab") if isinstance(store.get(k), bool)}
        if sc:
            out["store"] = sc
    # Modul 1 · Raumkarte 2.0: Raumtyp je Raum und Bewegung
    rtype = raw.get("rtype")
    if isinstance(rtype, dict):
        rt = {str(k)[:64]: v for k, v in list(rtype.items())[:60] if v in RK_TYPES}
        if rt:
            out["rtype"] = rt
    rk = raw.get("rk")
    if isinstance(rk, dict):
        rc: dict[str, Any] = {}
        if rk.get("anim") in ("aus", "dezent", "voll"):
            rc["anim"] = rk["anim"]
        if rk.get("tanim") in ("aus", "dezent", "voll"):
            rc["tanim"] = rk["tanim"]
        if rc:
            out["rk"] = rc
    gmap = raw.get("gmap")  # Modul 1: Grundriss-Raum (Modul 11) -> Raum
    if isinstance(gmap, dict):
        gc = {str(k)[:32]: v[:64] for k, v in list(gmap.items())[:120] if isinstance(v, str) and v}
        if gc:
            out["gmap"] = gc
    m3 = raw.get("m3")  # Modul 3: neue Optik (Kacheln/Energiefluss wie bisher, Szene, Werte, Auto)
    if isinstance(m3, dict):
        mc = {k: m3[k] for k in ("old", "flow", "scene", "tags", "car") if isinstance(m3.get(k), bool)}
        if isinstance(m3.get("cost"), (int, float)) and not isinstance(m3.get("cost"), bool) and 0 < m3["cost"] <= 1_000_000:
            mc["cost"] = round(float(m3["cost"]))
        if isinstance(m3.get("since"), str) and re.fullmatch(r"\d{4}-\d{2}", m3["since"]):
            mc["since"] = m3["since"]
        num_ok = lambda v, hi: isinstance(v, (int, float)) and not isinstance(v, bool) and 0 < v <= hi  # noqa: E731
        if num_ok(m3.get("feed"), 100):
            mc["feed"] = round(float(m3["feed"]), 2)
        if num_ok(m3.get("run"), 100_000):
            mc["run"] = round(float(m3["run"]))
        if m3.get("bat") is False:
            mc["bat"] = False
        if isinstance(m3.get("py"), dict):  # Sparschwein: Bezugspreis je Jahr (ct/kWh)
            pyc = {str(y): round(float(v), 2) for y, v in list(m3["py"].items())[:40] if re.fullmatch(r"(19|20)\d{2}", str(y)) and num_ok(v, 200)}
            if pyc:
                mc["py"] = pyc
        if isinstance(m3.get("pre"), dict):  # Sparschwein: Jahreswerte vor der Aufzeichnung (kWh)
            prc = {}
            for y, v in list(m3["pre"].items())[:40]:
                if re.fullmatch(r"(19|20)\d{2}", str(y)) and isinstance(v, dict) and num_ok(v.get("pv"), 1_000_000):
                    o = {"pv": round(float(v["pv"]))}
                    if isinstance(v.get("exp"), (int, float)) and not isinstance(v.get("exp"), bool) and 0 <= v["exp"] <= 1_000_000:
                        o["exp"] = round(float(v["exp"]))
                    prc[str(y)] = o
            if prc:
                mc["pre"] = prc
        if mc:
            out["m3"] = mc
    hsx = raw.get("hsx")  # Sponsor-Extra W7: Haus-Stil und Himmel-Thema (Modul 1 und 3)
    if isinstance(hsx, dict):
        xc = {}
        if hsx.get("house") in ("klassisch", "modern", "skandi", "backstein", "mediterran"):
            xc["house"] = hsx["house"]
        if hsx.get("sky") in ("natur", "pastell", "nordlicht", "golden"):
            xc["sky"] = hsx["sky"]
        if xc:
            out["hsx"] = xc
    mu = raw.get("mu")
    if isinstance(mu, dict):
        mc: dict[str, Any] = {}
        for key in ("order", "hidden"):
            v = mu.get(key)
            if isinstance(v, list):
                mc[key] = [x for x in dict.fromkeys(v) if isinstance(x, str) and x in MU_BLOCKS]
        if mc:
            out["mu"] = mc
    mp = raw.get("mp")  # „Anpassen“ in Modul 2 bis 4: Reihenfolge und ausgeblendete Karten, in Modul 4 auch die Geräte
    if isinstance(mp, dict):
        mpo: dict[str, Any] = {}
        for mod, known in MP_BLOCKS.items():
            m = mp.get(mod)
            if not isinstance(m, dict):
                continue
            mc2: dict[str, Any] = {}
            for key in ("order", "hidden"):
                v = m.get(key)
                if isinstance(v, list):
                    mc2[key] = [x for x in dict.fromkeys(v) if isinstance(x, str) and x in known]
            if mod == "gs":
                for key in ("dev", "devhid"):
                    v = m.get(key)
                    if isinstance(v, list):
                        mc2[key] = [x for x in dict.fromkeys(v) if isinstance(x, str) and _MP_DEV.match(x)][:40]
            if mc2:
                mpo[mod] = mc2
        if mpo:
            out["mp"] = mpo
    li = raw.get("li")
    if isinstance(li, dict):
        lc2: dict[str, Any] = {}
        sce = li.get("scenes")
        if isinstance(sce, dict):
            lc2["scenes"] = {
                k: sce[k] for k in ("night", "arrive", "cozy")
                if isinstance(sce.get(k), str) and re.match(r"^(scene|script)\.[a-z0-9_]+$", sce[k])
            }
        if li.get("hours") in (1, 2, 4):
            lc2["hours"] = li["hours"]
        hid = li.get("hidden")
        if isinstance(hid, list):
            lc2["hidden"] = [x[:64] for x in dict.fromkeys(hid) if isinstance(x, str) and x][:60]
        if lc2:
            out["li"] = lc2
    start = raw.get("start")
    if isinstance(start, dict):
        sc2: dict[str, Any] = {k: start[k] for k in ("on", "greet", "qa") if isinstance(start.get(k), bool)}
        if start.get("open") in ("start", "last"):
            sc2["open"] = start["open"]
        if start.get("bat") in (5, 10, 15, 20) and not isinstance(start["bat"], bool):  # leere Batterien melden ab … Prozent
            sc2["bat"] = int(start["bat"])
        tiles = start.get("tiles")  # Modulkacheln am Wandtablet: Reihenfolge und ausgeblendete
        if isinstance(tiles, dict):
            sc2["tiles"] = {key: [x[:40] for x in dict.fromkeys(tiles[key]) if isinstance(x, str) and x][:60] for key in ("order", "hidden") if isinstance(tiles.get(key), list)}
        off = start.get("batoff")  # Akku-Hinweise, die abgeschaltet wurden
        if isinstance(off, list):
            sc2["batoff"] = list(dict.fromkeys(x for x in off if isinstance(x, str) and BAT_ENT.match(x)))[:200]
        thr = start.get("batthr")  # eigene Schwelle je Akku in Prozent (sonst 15 %)
        if isinstance(thr, dict):
            sc2["batthr"] = {k: int(v) for k, v in list(thr.items())[:200] if isinstance(k, str) and BAT_ENT.match(k) and isinstance(v, (int, float)) and not isinstance(v, bool) and 1 <= v <= 50}
        if sc2:
            out["start"] = sc2
    labs = raw.get("labs")
    if isinstance(labs, dict):
        lc: dict[str, Any] = {k: labs[k] for k in ("icon", "tab") if isinstance(labs.get(k), bool)}
        on = labs.get("on")
        if isinstance(on, list):
            lc["on"] = [x for x in dict.fromkeys(on) if isinstance(x, str) and x in LAB_IDS]
        cfg = labs.get("cfg")
        if isinstance(cfg, dict):
            lc["cfg"] = {k: float(v) for k, v in cfg.items() if k in LAB_NUM and isinstance(v, (int, float)) and not isinstance(v, bool) and -1e6 < v < 1e6}
            cal = cfg.get("lk_cal")
            if isinstance(cal, str) and re.match(r"^calendar\.[a-z0-9_]+$", cal):
                lc["cfg"]["lk_cal"] = cal
        out["labs"] = lc
    return out


MU_BLOCKS = {"tonnen", "next", "cal", "rem", "hint", "cost"}
LAB_IDS = {"lx", "ae", "wl", "st", "vh", "dz", "ld", "mm", "li"}  # ga (Haus-Akte) ist seit 2027.1.1n37 kein Lab mehr: Einstellungen › Verbinden › Haus-Akte; tg (Tags & Karten) seit 2026.11.1b16, lf (Lernfaktor, jetzt Modul 16) seit 2026.11.3b8 und lk (Ladeziel nach Kalender, jetzt Modul 8) seit 2026.11.3b22 fest eingebaut
LAB_NUM = {"lx_diff", "ae_cons", "ae_share", "wl_wind", "vh_dk", "vh_max", "dz_days", "dz_lead", "ld_wait", "ld_min", "lk_hi", "lk_dur"}


def _read_version() -> str:
    try:
        path = os.path.join(os.path.dirname(__file__), "manifest.json")
        with open(path, encoding="utf-8") as fh:
            return str(json.load(fh).get("version", ""))
    except (OSError, ValueError):
        return ""


async def _version(hass: HomeAssistant) -> str:
    cached = hass.data.get(f"{DOMAIN}_version")
    if cached is None:
        cached = await hass.async_add_executor_job(_read_version)
        hass.data[f"{DOMAIN}_version"] = cached
    return cached


async def _layout(hass: HomeAssistant) -> dict[str, Any]:
    store = hass.data.setdefault(DOMAIN, {})
    if "layout" not in store:
        s = SafeStore(hass, 1, f"{DOMAIN}_layout")
        store["layout_store"] = s
        store["layout"] = clean_layout(await s.async_load())
    return store["layout"]


def _presence_snapshot(hass: HomeAssistant) -> dict[str, Any]:
    mgr = hass.data.get(DOMAIN, {}).get("presence")
    if mgr is not None:
        return mgr.snapshot()
    return {**clean_presence({}), "effective": "home"}


def _general_snapshot(hass: HomeAssistant) -> dict[str, Any]:
    mgr = hass.data.get(DOMAIN, {}).get("general")
    if mgr is None:
        return {"general": clean_general({}), "status": None}
    return {"general": mgr.data, "status": mgr.status()}


async def _n2_user_store(hass: HomeAssistant) -> tuple[Any, dict[str, Any]]:
    store = hass.data.setdefault(DOMAIN, {})
    if "n2_user" not in store:
        s = SafeStore(hass, 1, f"{DOMAIN}_n2_user")
        raw = await s.async_load()
        store["n2_user_store"] = s
        store["n2_user"] = raw.get("users", {}) if isinstance(raw, dict) and isinstance(raw.get("users"), dict) else {}
    return store["n2_user_store"], store["n2_user"]


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/n2_user_get"})
@websocket_api.async_response
async def ws_n2_user_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Die Einstellungen der angemeldeten Person (neu = es gibt noch nichts, das Panel lädt dann seine Browser-Werte hoch)."""
    _s, users = await _n2_user_store(hass)
    uid = connection.user.id
    cur = users.get(uid)
    connection.send_result(msg["id"], {**clean_user(cur), "neu": cur is None})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/n2_user_set", vol.Optional("set"): dict, vol.Optional("remove"): list})
@websocket_api.async_response
async def ws_n2_user_set(hass: HomeAssistant, connection, msg: dict) -> None:
    s, users = await _n2_user_store(hass)
    uid = connection.user.id
    new = apply_change(users.get(uid) or {}, msg.get("set"), msg.get("remove"))
    if users.get(uid) != new:
        users[uid] = new
        s.async_delay_save(lambda: {"users": users}, 2)
    connection.send_result(msg["id"], {**new, "neu": False})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/get_general"})
@websocket_api.async_response
async def ws_get_general(hass: HomeAssistant, connection, msg: dict) -> None:
    connection.send_result(msg["id"], {**_general_snapshot(hass), "presence": _presence_snapshot(hass)})


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): "fenster_heizung/set_general", vol.Required("general"): dict}
)
@websocket_api.async_response
async def ws_set_general(hass: HomeAssistant, connection, msg: dict) -> None:
    _who(connection)
    mgr = hass.data.get(DOMAIN, {}).get("general")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Noch nicht bereit")
        return
    await mgr.async_set(msg["general"])
    connection.send_result(msg["id"], _general_snapshot(hass))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/beta_gate"})
@websocket_api.async_response
async def ws_beta_gate(hass: HomeAssistant, connection, msg: dict) -> None:
    """Beta-Freigabe (für alle Nutzer lesbar, nur Zeiten und Versionsnummern)."""
    current = await _version(hass)
    mgr = hass.data.get(DOMAIN, {}).get("general")
    connection.send_result(msg["id"], await mgr.async_beta_gate(current) if mgr else {"beta": False})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/settings_get", vol.Required("modul"): vol.All(str, vol.Length(max=8))})
@websocket_api.async_response
async def ws_settings_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Einstellungen 3.0 (E3): Einstellungen eines Moduls über den Kern lesen."""
    from .kern.dienst import EinstellFehler  # noqa: PLC0415

    kern = hass.data.get(DOMAIN, {}).get("kern")
    if kern is None:
        connection.send_error(msg["id"], "not_ready", "Kern ist noch nicht bereit")
        return
    try:
        connection.send_result(msg["id"], await kern.einstellungen_get(msg["modul"]))
    except EinstellFehler as e:
        connection.send_error(msg["id"], e.code, e.text)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/settings_patch", vol.Required("modul"): vol.All(str, vol.Length(max=8)),
                                  vol.Required("patch"): dict, vol.Optional("basis"): dict})
@websocket_api.async_response
async def ws_settings_patch(hass: HomeAssistant, connection, msg: dict) -> None:
    """Einstellungen 3.0 (E3): nur die geänderten Felder speichern; meldet einen Konflikt, wenn ein Feld inzwischen woanders geändert wurde."""
    from .kern.dienst import EinstellFehler  # noqa: PLC0415

    kern = hass.data.get(DOMAIN, {}).get("kern")
    if kern is None:
        connection.send_error(msg["id"], "not_ready", "Kern ist noch nicht bereit")
        return
    user = getattr(connection, "user", None)
    try:
        connection.send_result(msg["id"], await kern.einstellungen_patch(msg["modul"], msg["patch"], msg.get("basis"), (getattr(user, "name", "") or "")[:40]))
    except EinstellFehler as e:
        connection.send_error(msg["id"], e.code, e.text)


@websocket_api.require_admin
@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): "fenster_heizung/get_update", vol.Optional("force", default=False): bool}
)
@websocket_api.async_response
async def ws_get_update(hass: HomeAssistant, connection, msg: dict) -> None:
    current = await _version(hass)
    mgr = hass.data.get(DOMAIN, {}).get("general")
    connection.send_result(msg["id"], await mgr.async_update_info(current, msg.get("force", False)) if mgr else {"latest": current})


@websocket_api.websocket_command(
    {vol.Required("type"): "fenster_heizung/get_learning", vol.Required("entry_id"): str}
)
@websocket_api.async_response
async def ws_get_learning(hass: HomeAssistant, connection, msg: dict) -> None:
    entry = hass.config_entries.async_get_entry(msg["entry_id"])
    ctrl = getattr(entry, "runtime_data", None) if entry else None
    connection.send_result(msg["id"], ctrl.learning_info() if ctrl is not None else None)


def match_rooms(backup_rooms: dict[str, Any], entries: list[tuple[str, str]]) -> dict[str, str]:
    """Räume der Sicherung den vorhandenen zuordnen: erst nach ID, dann nach eindeutigem Namen."""
    ids = {eid for eid, _ in entries}
    by_name: dict[str, list[str]] = {}
    for eid, title in entries:
        by_name.setdefault(title.strip().lower(), []).append(eid)
    out: dict[str, str] = {}
    taken: set[str] = set()
    for old, info in backup_rooms.items():
        if old in ids and old not in taken:
            out[old] = old
            taken.add(old)
    for old, info in backup_rooms.items():
        if old in out:
            continue
        name = str((info or {}).get("name") or "").strip().lower()
        cand = [e for e in by_name.get(name, []) if e not in taken]
        if len(cand) == 1:
            out[old] = cand[0]
            taken.add(cand[0])
    return out


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): "fenster_heizung/restore", vol.Required("data"): dict}
)
@websocket_api.async_response
async def ws_restore(hass: HomeAssistant, connection, msg: dict) -> None:
    """Sicherung einspielen: Aussehen, Allgemeines, Anwesenheit, Heizpläne, Raumeinstellungen und alle Speicher. Danach lädt sich alles neu."""
    await _einspielen(hass, connection, msg["id"], msg["data"])


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/restore_teil", vol.Required("n"): vol.All(int, vol.Range(min=0, max=199)),
                                  vol.Required("von"): vol.All(int, vol.Range(min=1, max=200)), vol.Required("text"): vol.All(str, vol.Length(max=600_000))})
@websocket_api.async_response
async def ws_restore_teil(hass: HomeAssistant, connection, msg: dict) -> None:
    """Große Sicherungen in Stücken annehmen: Home Assistant trennt die Verbindung bei Nachrichten über 4 MB."""
    store = hass.data.setdefault(DOMAIN, {})
    if msg["n"] == 0:
        store["einlesen"] = []
    teile = store.get("einlesen")
    if teile is None or len(teile) != msg["n"] or msg["n"] >= msg["von"]:
        store.pop("einlesen", None)
        connection.send_error(msg["id"], "invalid_input", "Die Datei kam nicht vollständig an")
        return
    teile.append(msg["text"])
    if len(teile) < msg["von"]:
        connection.send_result(msg["id"], {"da": len(teile)})
        return
    store.pop("einlesen", None)
    try:
        data = json.loads("".join(teile))
    except ValueError:
        data = None
    await _einspielen(hass, connection, msg["id"], data if isinstance(data, dict) else {})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/backup_datei"})
@websocket_api.async_response
async def ws_backup_datei(hass: HomeAssistant, connection, msg: dict) -> None:
    """Sicherung als Datei: derselbe Inhalt wie auf dem Homeserver."""
    from .extbackup import build_payload

    d = await build_payload(hass, {"settings": True, "rooms": True, "stats": True, "bg": True}, await _version(hass))
    connection.send_result(msg["id"], {"data": json.loads(json.dumps({**d, "auto": False}, default=str))})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/bereit"})
@websocket_api.async_response
async def ws_bereit(hass: HomeAssistant, connection, msg: dict) -> None:
    """Fertig mit dem Neuladen nach dem Einlesen einer Sicherung?"""
    connection.send_result(msg["id"], {"bereit": not hass.data.get(DOMAIN, {}).get("neuladen")})


def _neu_laden(hass: HomeAssistant) -> None:
    from . import async_alles_neu_laden

    hass.data[DOMAIN]["neuladen"] = True
    hass.async_create_task(async_alles_neu_laden(hass), "strom_waerme_neu_laden")


async def _einspielen(hass: HomeAssistant, connection, mid: int, data: dict[str, Any]) -> None:
    _who(connection)
    if not isinstance(data.get("rooms"), dict) or data.get("app") != DOMAIN or data.get("format") != BACKUP_FORMAT:
        connection.send_error(mid, "invalid_input", "Das ist keine gültige Sicherung")
        return
    if hass.data[DOMAIN].get("neuladen"):
        connection.send_error(mid, "not_ready", "Es wird gerade schon etwas eingelesen")
        return
    hass.data[DOMAIN]["neuladen"] = True   # geänderte Räume laden sich nicht einzeln neu
    try:
        r = await _uebernehmen(hass, data)
    except Exception:
        hass.data[DOMAIN].pop("neuladen", None)
        raise
    connection.send_result(mid, r)
    _neu_laden(hass)


async def _uebernehmen(hass: HomeAssistant, data: dict[str, Any]) -> dict[str, Any]:
    rooms = data["rooms"]
    entries = hass.config_entries.async_entries(DOMAIN)
    mapping = match_rooms(rooms, [(e.entry_id, e.title) for e in entries])
    # Layout: Raum-IDs auf die vorhandenen Räume umschreiben
    layout = dict(data.get("layout") or {})

    def remap(ids):
        return [mapping[i] for i in ids if i in mapping]

    def remap_dict(d):
        # Messräume (ms_…) gehören zu keinem Home-Assistant-Eintrag und behalten ihre ID
        return {(k if k.startswith("ms_") else mapping[k]): v for k, v in (d or {}).items() if k in mapping or k.startswith("ms_")}

    layout["rooms"] = remap(layout.get("rooms") or [])
    for key in ("icons", "colors", "photos"):
        if isinstance(layout.get(key), dict):
            layout[key] = remap_dict(layout[key])
    layout["groups"] = [
        {**g, "rooms": remap(g.get("rooms") or [])} for g in layout.get("groups") or [] if isinstance(g, dict)
    ]
    await _layout(hass)
    store = hass.data[DOMAIN]
    store["layout"] = clean_layout(layout)
    await store["layout_store"].async_save(store["layout"])
    gen = hass.data[DOMAIN].get("general")
    if gen is not None and isinstance(data.get("general"), dict):
        g = data["general"]
        await gen.async_set(g["general"] if isinstance(g.get("general"), dict) else g)   # vom Homeserver kommt der ganze Speicher, nicht nur die Werte
    mgr = hass.data[DOMAIN].get("presence")
    if mgr is not None and isinstance(data.get("presence"), dict):
        await mgr.async_set(data["presence"])
    wmgr = hass.data[DOMAIN].get("wasser")
    if wmgr is not None:
        if isinstance(data.get("modules"), dict):
            await wmgr.async_set_modules(data["modules"])
        if isinstance(data.get("wasser"), dict):
            await wmgr.async_set_cfg(data["wasser"])
    hmgr = hass.data[DOMAIN].get("haus")
    if hmgr is not None and isinstance(data.get("haus"), dict):  # neuere Sicherung: Haus-Werte haben Vorrang
        await hmgr.async_set({k: data["haus"][k] for k in ("energy", "soc", "price", "wx", "gas") if k in data["haus"]})
    plans = data.get("plans") if isinstance(data.get("plans"), dict) else {}
    done = skipped_opts = 0
    for old, new in mapping.items():
        entry = hass.config_entries.async_get_entry(new)
        ctrl = getattr(entry, "runtime_data", None)
        plan = plans.get(old)
        if ctrl is not None and isinstance(plan, dict):
            try:
                await ctrl.async_set_plan(bool(plan.get("enabled")), plan.get("entries") or [], plan.get("mode"))
            except (ValueError, TypeError):
                pass
    for old, new in mapping.items():
        opts = (rooms.get(old) or {}).get("options")
        entry = hass.config_entries.async_get_entry(new)
        if entry is None or not isinstance(opts, dict):
            continue
        try:
            hass.config_entries.async_update_entry(entry, options=clean_options(opts, ohne_geraet(opts)))
            done += 1
        except ValueError:
            skipped_opts += 1  # Entitäten gibt es hier evtl. nicht: Raum behält seine Einstellungen
    staged = 0
    raw = data.get("stores")
    if isinstance(raw, dict):
        from .backup import stores as _stores
        for full, st in _stores(hass).items():
            key = full[len(DOMAIN) + 1:] if full.startswith(DOMAIN + "_") else full
            if key in ("sponsor", "tibber", "octopus", "extbak", "tikko", "layout") or len(key) > 20 or not isinstance(raw.get(key), (dict, list)):
                continue
            if await st.async_stage(raw[key]):
                staged += 1
    return {"rooms": len(mapping), "missing": len(rooms) - len(mapping), "options": done, "options_skipped": skipped_opts, "staged": staged}


def _modules_snapshot(hass: HomeAssistant) -> dict[str, Any]:
    mgr = hass.data.get(DOMAIN, {}).get("wasser")
    if mgr is None:
        return {"modules": clean_modules({}), "wasser": {"ww": clean_wasser({}), "status": {}}}
    snap = mgr.snapshot()
    return {"modules": snap["modules"], "wasser": {"ww": snap["ww"], "status": snap["status"]}}


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/get_state"})
@websocket_api.async_response
async def ws_get_state(hass: HomeAssistant, connection, msg: dict) -> None:
    layout = await _layout(hass)
    plans = {}
    for entry in hass.config_entries.async_entries(DOMAIN):
        ctrl = getattr(entry, "runtime_data", None)
        if ctrl is not None and entry.state is ConfigEntryState.LOADED:
            plans[entry.entry_id] = ctrl.plan_dict()
    connection.send_result(
        msg["id"],
        {
            "layout": layout,
            "plans": plans,
            "presence": _presence_snapshot(hass),
            "version": await _version(hass),
            "haus": _haus_snapshot(hass),
            **_general_snapshot(hass),
            **_modules_snapshot(hass),
        },
    )


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): "fenster_heizung/set_layout", vol.Required("layout"): dict}
)
@websocket_api.async_response
async def ws_set_layout(hass: HomeAssistant, connection, msg: dict) -> None:
    cur = await _layout(hass)
    store = hass.data[DOMAIN]
    # Schutz: Was im gesendeten Layout ganz fehlt (z. B. "mess", weil eine Seite vor dem Laden gespeichert hat), bleibt erhalten.
    # Gelöscht wird nur, was ausdrücklich leer geschickt wird (z. B. "mess": [] nach dem Löschen des letzten Messraums).
    raw = {**{k: v for k, v in (cur or {}).items() if k not in msg["layout"]}, **msg["layout"]}
    store["layout"] = clean_layout(raw)
    if len(store["layout"].get("mess") or []) < len((cur or {}).get("mess") or []):
        _LOGGER.info("Layout: Messräume %s -> %s", len((cur or {}).get("mess") or []), len(store["layout"].get("mess") or []))
    await store["layout_store"].async_save(store["layout"])
    if store.get("wetter") is not None:
        store["wetter"]._fc_ts = 0.0  # neue Wetter-Entität: Vorhersage neu holen
    if store.get("haus") is not None and isinstance(msg["layout"].get("wx"), dict):  # Wetterquelle gehört dem Haus
        await store["haus"].async_adopt("layout", store["layout"].get("wx") or {})
    connection.send_result(msg["id"], store["layout"])


def _who(connection) -> None:
    """Name des Benutzers für den Änderungsverlauf."""
    user = getattr(connection, "user", None)
    WHO.set((getattr(user, "name", "") or "Benutzer")[:40])


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mw_get"})
@websocket_api.async_response
async def ws_mw_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mw = hass.data.get(DOMAIN, {}).get("messwerk")
    if mw is None:
        connection.send_result(msg["id"], {"ready": False})
        return
    await _layout(hass)  # Messräume und Szenen stehen im Layout
    connection.send_result(msg["id"], {"ready": True, **mw.snapshot()})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/log_get"})
@websocket_api.async_response
async def ws_log_get(hass: HomeAssistant, connection, msg: dict) -> None:
    vl = hass.data.get(DOMAIN, {}).get("verlauf")
    connection.send_result(msg["id"], {"log": vl.snapshot() if vl is not None else []})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/log_undo", vol.Required("entry"): int})
@websocket_api.async_response
async def ws_log_undo(hass: HomeAssistant, connection, msg: dict) -> None:
    vl = hass.data.get(DOMAIN, {}).get("verlauf")
    if vl is None:
        connection.send_error(msg["id"], "not_ready", "Verlauf ist noch nicht bereit")
        return
    _who(connection)
    try:
        r = await vl.async_undo(msg["entry"])  # „id“ ist bei Home Assistant die Nachrichtennummer
    except ValueError as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], {**r, "haus": _haus_snapshot(hass), "layout": hass.data[DOMAIN].get("layout"), **_general_snapshot(hass), **_modules_snapshot(hass)})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/protokoll_get", vol.Optional("modul", default=""): vol.In(["", "fh", "ww", "ev", "gs", "bt", "rb", "li", "pn", "hp"]), vol.Optional("vor"): int})
@callback
def ws_protokoll_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """next2 N7: Verlauf der Entscheidungen (30 Tage, 100 je Seite). Lesen dürfen alle."""
    d = getattr(hass.data.get(DOMAIN, {}).get("kern"), "protokoll", None)
    connection.send_result(msg["id"], d.verlauf(msg["modul"], msg.get("vor")) if d is not None else {"liste": [], "mehr": False})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/protokoll_zurueck", vol.Required("nr"): int, vol.Optional("auto", default=False): bool})
@websocket_api.async_response
async def ws_protokoll_zurueck(hass: HomeAssistant, connection, msg: dict) -> None:
    """next2 N7: Entscheidung zurücknehmen, mit auto = „Wieder automatisch“. Nur Administratoren."""
    from .kern.protokoll import NichtMoeglich
    d = getattr(hass.data.get(DOMAIN, {}).get("kern"), "protokoll", None)
    if d is None:
        connection.send_error(msg["id"], "not_ready", "Das Protokoll ist noch nicht bereit")
        return
    user = getattr(connection, "user", None)
    try:
        r = await d.automatik(msg["nr"]) if msg["auto"] else await d.zurueck(msg["nr"], getattr(user, "name", "") or "Benutzer")
    except NichtMoeglich as err:
        connection.send_error(msg["id"], "nicht_moeglich", str(err))
        return
    connection.send_result(msg["id"], r)


# ---- next2 N8: Einstellen in Sätzen, „Immer so“, Haus-Profile
def _satz_befehl(fn):
    """Gemeinsamer Rahmen: Dienst holen, Fehlertexte für den Nutzer melden."""
    async def innen(hass: HomeAssistant, connection, msg: dict) -> None:
        from .kern.saetze import SatzFehler
        kern = hass.data.get(DOMAIN, {}).get("kern")
        if getattr(kern, "saetze", None) is None or kern.profil is None:
            connection.send_error(msg["id"], "not_ready", "Noch nicht bereit")
            return
        _who(connection)
        try:
            r = await fn(kern, msg, (getattr(getattr(connection, "user", None), "name", "") or "Benutzer")[:40])
        except SatzFehler as err:
            connection.send_error(msg["id"], err.code, str(err))
            return
        except EingabeFehler as err:
            connection.send_error(msg["id"], "invalid_input", str(err))
            return
        connection.send_result(msg["id"], r)
    return innen


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/saetze_get", vol.Required("modul"): str, vol.Optional("werte", default={}): dict})
@websocket_api.async_response
async def ws_saetze_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Sätze eines Moduls; mit `werte` als Entwurf (speichert nichts)."""
    await _satz_befehl(lambda k, m, _w: k.saetze.blatt(m["modul"], m["werte"]))(hass, connection, msg)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/saetze_set", vol.Required("modul"): str, vol.Required("werte"): dict, vol.Optional("basis", default={}): dict})
@websocket_api.async_response
async def ws_saetze_set(hass: HomeAssistant, connection, msg: dict) -> None:
    await _satz_befehl(lambda k, m, w: k.saetze.setzen(m["modul"], m["werte"], m["basis"], w))(hass, connection, msg)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/saetze_zurueck", vol.Required("nr"): int})
@websocket_api.async_response
async def ws_saetze_zurueck(hass: HomeAssistant, connection, msg: dict) -> None:
    await _satz_befehl(lambda k, m, _w: k.saetze.zurueck(m["nr"]))(hass, connection, msg)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/regeln_get"})
@websocket_api.async_response
async def ws_regeln_get(hass: HomeAssistant, connection, msg: dict) -> None:
    async def lesen(k, _m, _w):
        return {"regeln": k.saetze.regeln()}
    await _satz_befehl(lesen)(hass, connection, msg)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/protokoll_immer", vol.Required("nr"): int, vol.Optional("speichern", default=False): bool})
@websocket_api.async_response
async def ws_protokoll_immer(hass: HomeAssistant, connection, msg: dict) -> None:
    """„Immer so“: erst zeigen, was sich ändert, dann mit speichern=True ändern. Nur für zurückgenommene Entscheidungen."""
    async def tun(k, m, w):
        e = k.protokoll.p.finde(m["nr"]) if k.protokoll is not None else None
        return (await k.saetze.immer(e, w, m["speichern"]) if e and e.get("weg") else None) or {"neu": ""}
    await _satz_befehl(tun)(hass, connection, msg)


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/profil_get"})
@websocket_api.async_response
async def ws_profil_get(hass: HomeAssistant, connection, msg: dict) -> None:
    async def lesen(k, _m, _w):
        return k.profil.snapshot()
    await _satz_befehl(lesen)(hass, connection, msg)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/profil_set", vol.Required("daten"): dict})
@websocket_api.async_response
async def ws_profil_set(hass: HomeAssistant, connection, msg: dict) -> None:
    async def tun(k, m, w):
        try:
            return await k.profil.async_set(m["daten"], w)
        except (ValueError, TypeError) as err:
            raise EingabeFehler(str(err) if "Ende" in str(err) or "Profil" in str(err) else "Bitte Beginn und Ende angeben.") from None
    await _satz_befehl(tun)(hass, connection, msg)


# ---- next2 N11: Meldungen, Bericht und Ziele
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/meldungen_get", vol.Optional("tafel", default=False): bool})
@websocket_api.async_response
async def ws_meldungen_get(hass: HomeAssistant, connection, msg: dict) -> None:
    d = getattr(hass.data.get(DOMAIN, {}).get("kern"), "meldungen", None)
    if d is None:
        connection.send_error(msg["id"], "not_ready", "Die Meldestelle ist noch nicht bereit")
        return
    connection.send_result(msg["id"], d.tafel() if msg["tafel"] and connection.user and connection.user.is_admin else d.stand())


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/meldungen_act", vol.Required("act"): vol.In(["einstellen", "ruhe"]), vol.Optional("daten", default={}): dict, vol.Optional("an", default=False): bool})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_meldungen_act(hass: HomeAssistant, connection, msg: dict) -> None:
    d = getattr(hass.data.get(DOMAIN, {}).get("kern"), "meldungen", None)
    if d is None:
        connection.send_error(msg["id"], "not_ready", "Die Meldestelle ist noch nicht bereit")
        return
    _who(connection)
    await (d.ruhe(msg["an"]) if msg["act"] == "ruhe" else d.einstellen(msg["daten"]))
    connection.send_result(msg["id"], d.stand())


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/ergebnisse_get", vol.Optional("ym", default=""): vol.Any("", vol.Match(r"^20\d\d-(0[1-9]|1[0-2])$"))})
@websocket_api.async_response
async def ws_ergebnisse_get(hass: HomeAssistant, connection, msg: dict) -> None:
    d = getattr(hass.data.get(DOMAIN, {}).get("kern"), "ergebnisse", None)
    if d is None or not d.bereit:
        connection.send_error(msg["id"], "not_ready", "Der Bericht ist noch nicht bereit")
        return
    connection.send_result(msg["id"], d.stand(msg["ym"]))


@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/ergebnisse_act", vol.Required("act"): vol.In(["ziel", "ziel_weg", "tipp_aus"]),
    vol.Optional("daten", default={}): dict, vol.Optional("id_", default=""): str, vol.Optional("ym", default=""): vol.Any("", vol.Match(r"^20\d\d-(0[1-9]|1[0-2])$")),
})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_ergebnisse_act(hass: HomeAssistant, connection, msg: dict) -> None:
    d = getattr(hass.data.get(DOMAIN, {}).get("kern"), "ergebnisse", None)
    if d is None or not d.bereit:
        connection.send_error(msg["id"], "not_ready", "Der Bericht ist noch nicht bereit")
        return
    try:
        if msg["act"] == "ziel":
            await d.ziel(msg["daten"])
        elif msg["act"] == "ziel_weg":
            await d.ziel_weg(str(msg["daten"].get("art") or ""), str(msg["daten"].get("ym") or ""))
        else:
            await d.tipp_aus(msg["id_"])
    except ValueError as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], d.stand(msg["ym"]))


# ---- next2 N11b: neue Fähigkeiten der Module 3, 4 und 16
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/koennen_get", vol.Required("teil"): vol.In(["gs", "en", "sp"]),
                                  vol.Optional("ym", default=""): vol.Any("", vol.Match(r"^20\d\d-(0[1-9]|1[0-2])$"))})
@websocket_api.async_response
async def ws_koennen_get(hass: HomeAssistant, connection, msg: dict) -> None:
    d = getattr(hass.data.get(DOMAIN, {}).get("kern"), "koennen", None)
    if d is None or not d.bereit:
        connection.send_error(msg["id"], "not_ready", "Die Auswertung ist noch nicht bereit")
        return
    connection.send_result(msg["id"], d.stand(msg["teil"], msg["ym"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/waerme_get"})
@callback
def ws_waerme_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Modul 1: geschätzte Wärme je Raum – heute, gestern bis zur selben Uhrzeit und die letzten 13 Tage."""
    out = {}
    for entry in hass.config_entries.async_entries(DOMAIN):
        ctrl = getattr(entry, "runtime_data", None)
        if ctrl is not None and hasattr(ctrl, "waerme_info"):
            out[entry.entry_id] = ctrl.waerme_info()
    connection.send_result(msg["id"], {"raeume": out})


@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/koennen_act", vol.Required("act"): vol.In(["sonne"]), vol.Required("geraet"): vol.All(str, vol.Length(max=80)),
    vol.Optional("bis", default=""): vol.Any("", vol.Match(r"^([01]\d|2[0-3]):[0-5]\d$")),
})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_koennen_act(hass: HomeAssistant, connection, msg: dict) -> None:
    d = getattr(hass.data.get(DOMAIN, {}).get("kern"), "koennen", None)
    if d is None or not d.bereit:
        connection.send_error(msg["id"], "not_ready", "Die Auswertung ist noch nicht bereit")
        return
    try:
        d.sonne_setzen(msg["geraet"], msg["bis"])
    except ValueError as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], d.stand("gs"))


# ---- next2 N10: Hausplan
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/hausplan_get", vol.Optional("freigaben", default=False): bool})
@websocket_api.async_response
async def ws_hausplan_get(hass: HomeAssistant, connection, msg: dict) -> None:
    hp = getattr(hass.data.get(DOMAIN, {}).get("kern"), "hausplan", None)
    if hp is None:
        connection.send_error(msg["id"], "not_ready", "Der Hausplan ist noch nicht bereit")
        return
    connection.send_result(msg["id"], hp.freigaben() if msg["freigaben"] else hp.stand())


@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/hausplan_act", vol.Required("act"): vol.In(["ja", "nein", "notaus", "an", "einstellen", "neu"]),
    vol.Optional("k", default=""): str, vol.Optional("daten", default={}): dict,
})
@websocket_api.async_response
async def ws_hausplan_act(hass: HomeAssistant, connection, msg: dict) -> None:
    """Not-Aus darf jeder drücken. Zusagen, freigeben und wieder einschalten dürfen nur Administratoren."""
    hp, a, user = getattr(hass.data.get(DOMAIN, {}).get("kern"), "hausplan", None), msg["act"], connection.user
    if hp is None:
        connection.send_error(msg["id"], "not_ready", "Der Hausplan ist noch nicht bereit")
        return
    if a != "notaus" and not (user and user.is_admin):
        connection.send_error(msg["id"], "unauthorized", "Das dürfen nur Administratoren")
        return
    _who(connection)
    wer = (user.name if user else "") or ""
    try:
        if a in ("ja", "nein"):
            await hp.antwort(msg["k"], a == "ja", wer)
        elif a == "notaus":
            await hp.not_aus(wer)
        elif a == "an":
            await hp.wieder_an(wer)
        elif a == "einstellen":
            await hp.einstellen(msg["daten"])
        else:
            await hp.rechnen()
    except ValueError as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], hp.stand())


# ---- Modul 13: Batteriespeicher
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/batterie_get", vol.Optional("verlauf", default=False): bool,
                                 vol.Optional("zeit"): vol.In(["tag", "monat", "jahr"]), vol.Optional("k", default=""): vol.Match(r"^(\d{4}(-\d{2}){0,2})?$")})
@websocket_api.async_response
async def ws_batterie_get(hass: HomeAssistant, connection, msg: dict) -> None:
    b = hass.data.get(DOMAIN, {}).get("batterie")
    if b is None:
        connection.send_error(msg["id"], "not_ready", "Modul 13 ist noch nicht bereit")
        return
    connection.send_result(msg["id"], b.sparbuch(msg["zeit"], msg["k"]) if msg.get("zeit") else b.verlauf_stand() if msg["verlauf"] else b.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/batterie_act", vol.Required("act"): vol.In(["steuern", "modus", "netz_stopp", "weiter", "einstellen", "auslassen", "plan_frei", "ki_fragen", "ki_ja", "ki_nein", "ki_sagen", "ki_vergessen"]),
    vol.Optional("daten", default={}): dict,
})
@websocket_api.async_response
async def ws_batterie_act(hass: HomeAssistant, connection, msg: dict) -> None:
    b = hass.data.get(DOMAIN, {}).get("batterie")
    if b is None:
        connection.send_error(msg["id"], "not_ready", "Modul 13 ist noch nicht bereit")
        return
    _who(connection)
    try:
        await b.tun(msg["act"], msg["daten"])
    except ValueError as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], b.snapshot())


# ---- Modul 6: Rollläden & Beschattung
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/beschattung_get", vol.Optional("gefunden", default=False): bool})
@websocket_api.async_response
async def ws_beschattung_get(hass: HomeAssistant, connection, msg: dict) -> None:
    b = hass.data.get(DOMAIN, {}).get("beschattung")
    if b is None:
        connection.send_error(msg["id"], "not_ready", "Modul 6 ist noch nicht bereit")
        return
    connection.send_result(msg["id"], {"gefunden": b.gefunden()} if msg["gefunden"] else b.snapshot())


@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/beschattung_act", vol.Required("act"): vol.In(["einstellen", "probe", "probe_antwort", "fahren", "stopp", "alle", "frei", "umzug",
                                                                                                  "markise_probe", "markise_probe_antwort", "markise_lauf", "markise_fahren", "markise_stopp", "markise_frei"]),
    vol.Optional("daten", default={}): dict,
})
@websocket_api.async_response
async def ws_beschattung_act(hass: HomeAssistant, connection, msg: dict) -> None:
    """Fahren und Anhalten dürfen alle, die den Rollladen in Home Assistant bedienen dürfen. Einstellen und Fahrprobe nur Administratoren."""
    from homeassistant.auth.permissions.const import POLICY_CONTROL

    b = hass.data.get(DOMAIN, {}).get("beschattung")
    if b is None:
        connection.send_error(msg["id"], "not_ready", "Modul 6 ist noch nicht bereit")
        return
    u, act = connection.user, msg["act"]
    if act in ("einstellen", "probe", "probe_antwort", "umzug", "markise_probe", "markise_probe_antwort", "markise_lauf"):
        darf = u.is_admin
    else:
        E = [x["e"] for x in b.cfg["laeden"]] if act == "alle" else [str(msg["daten"].get("e") or "")]
        darf = all(u.permissions.check_entity(e, POLICY_CONTROL) for e in E)
    if not darf:
        connection.send_error(msg["id"], "unauthorized", "Das darf dein Benutzer nicht")
        return
    from .beschattung import Einwand

    try:
        r = await b.tun(act, msg["daten"])
    except Einwand as err:
        connection.send_error(msg["id"], "einwand", str(err))
        return
    except ValueError as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], {"stand": b.snapshot(), "ergebnis": r})


def _haus_snapshot(hass: HomeAssistant) -> dict[str, Any] | None:
    mgr = hass.data.get(DOMAIN, {}).get("haus")
    return mgr.snapshot() if mgr is not None and mgr.ready else None


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/haus_get"})
@websocket_api.async_response
async def ws_haus_get(hass: HomeAssistant, connection, msg: dict) -> None:
    connection.send_result(msg["id"], {"haus": _haus_snapshot(hass)})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/haus_set", vol.Required("haus"): dict})
@websocket_api.async_response
async def ws_haus_set(hass: HomeAssistant, connection, msg: dict) -> None:
    _who(connection)
    mgr = hass.data.get(DOMAIN, {}).get("haus")
    if mgr is None or not mgr.ready:
        connection.send_error(msg["id"], "not_ready", "Haus-Werte sind noch nicht bereit")
        return
    await mgr.async_set(msg["haus"])
    connection.send_result(msg["id"], {"haus": mgr.snapshot(), "layout": hass.data[DOMAIN].get("layout"), **_general_snapshot(hass), **_modules_snapshot(hass)})


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "fenster_heizung/set_plan",
        vol.Required("entry_id"): str,
        vol.Required("enabled"): bool,
        vol.Required("entries"): [dict],
        vol.Optional("mode"): vol.In(list(PLAN_MODES)),
    }
)
@websocket_api.async_response
async def ws_set_plan(hass: HomeAssistant, connection, msg: dict) -> None:
    entry = hass.config_entries.async_get_entry(msg["entry_id"])
    ctrl = getattr(entry, "runtime_data", None) if entry else None
    if entry is None or entry.domain != DOMAIN or ctrl is None:
        connection.send_error(msg["id"], "not_found", "Raum nicht gefunden")
        return
    try:
        await ctrl.async_set_plan(msg["enabled"], msg["entries"], msg.get("mode"))
    except (ValueError, TypeError) as err:
        connection.send_error(msg["id"], _eingabe_code(err), str(err))
        return
    connection.send_result(msg["id"], ctrl.plan_dict())


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): "fenster_heizung/set_presence", vol.Required("presence"): dict}
)
@websocket_api.async_response
async def ws_set_presence(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("presence")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Anwesenheit ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_set(msg["presence"]))


def _eingabe_code(err: Exception) -> str:
    """Hinweis zu einer Eingabe → "invalid_input" (kein Programmfehler). Alles Unerwartete bleibt "invalid_format"."""
    return "invalid_input" if isinstance(err, EingabeFehler) else "invalid_format"


def _current_options(entry) -> dict[str, Any]:
    """Aktuelle Einstellungen eines Raums (Daten und Optionen zusammengeführt)."""
    cur = {**entry.data, **entry.options}
    cur.pop("name", None)
    for key in (CONF_BLOCK_FROM, CONF_BLOCK_TO, "htr_from", "htr_to", "htr_frost_from", "htr_frost_to"):
        if isinstance(cur.get(key), str) and len(cur[key]) >= 5:
            cur[key] = cur[key][:5]
    return cur


def _room_entry(hass: HomeAssistant, entry_id: str):
    entry = hass.config_entries.async_get_entry(entry_id)
    return entry if entry is not None and entry.domain == DOMAIN else None


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): "fenster_heizung/get_options", vol.Required("entry_id"): str}
)
@websocket_api.async_response
async def ws_get_options(hass: HomeAssistant, connection, msg: dict) -> None:
    entry = _room_entry(hass, msg["entry_id"])
    if entry is None:
        connection.send_error(msg["id"], "not_found", "Raum nicht gefunden")
        return
    connection.send_result(msg["id"], {"name": entry.title, "options": _current_options(entry)})


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "fenster_heizung/set_options",
        vol.Required("entry_id"): str,
        vol.Required("options"): dict,
        vol.Optional("zurueck"): bool,   # Rückgängig: der Raum darf wieder so leer sein, wie er war
    }
)
@websocket_api.async_response
async def ws_set_options(hass: HomeAssistant, connection, msg: dict) -> None:
    entry = _room_entry(hass, msg["entry_id"])
    if entry is None:
        connection.send_error(msg["id"], "not_found", "Raum nicht gefunden")
        return
    try:
        cleaned = clean_options(msg["options"], ohne_geraet(msg["options"] if msg.get("zurueck") else _current_options(entry)))
    except ValueError as err:
        connection.send_error(msg["id"], _eingabe_code(err), str(err))
        return
    heater = cleaned.get("htr_entity")
    if heater and cleaned.get("htr_on") == "on":
        for other in hass.config_entries.async_entries(DOMAIN):
            used = {**other.data, **other.options}.get("thermostats") or []
            if other.entry_id != entry.entry_id and heater in used:
                connection.send_error(
                    msg["id"], "invalid_input",
                    f"Elektroheizer: {heater} ist Heizungsthermostat in „{other.title}“",
                )
                return
    # Speichern lädt den Raum über den Update-Listener neu
    hass.config_entries.async_update_entry(entry, options=cleaned)
    connection.send_result(msg["id"], {"options": _current_options(entry)})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/raumregeln_get"})
@websocket_api.async_response
async def ws_raumregeln_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Regeln fürs ganze Haus (Modul 1)."""
    r = hass.data.get(DOMAIN, {}).get("raumregeln")
    if r is None:
        connection.send_error(msg["id"], "not_ready", "Noch nicht bereit")
        return
    connection.send_result(msg["id"], {"werte": r.werte})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/raumregeln_set", vol.Required("werte"): dict})
@websocket_api.async_response
async def ws_raumregeln_set(hass: HomeAssistant, connection, msg: dict) -> None:
    """Haus-Werte ändern: Räume ohne eigene Abweichung ziehen mit."""
    r = hass.data.get(DOMAIN, {}).get("raumregeln")
    if r is None:
        connection.send_error(msg["id"], "not_ready", "Noch nicht bereit")
        return
    _who(connection)
    try:
        connection.send_result(msg["id"], {"werte": await r.async_setzen(msg["werte"])})
    except ValueError as err:
        connection.send_error(msg["id"], _eingabe_code(err), str(err))


# ---- Elektroheizer 2.0 (Modul 1): Geräteliste --------------------------------------------------------------
def _heizer(hass: HomeAssistant):
    return hass.data.get(DOMAIN, {}).get("heizer")


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/heizer_get"})
@websocket_api.async_response
async def ws_heizer_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _heizer(hass)
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Noch nicht bereit")
        return
    connection.send_result(msg["id"], _heizer_snapshot(hass, mgr))


def _heizer_snapshot(hass: HomeAssistant, mgr) -> dict:
    """Heizerliste samt Angaben für die Zusatzheizung bei Frost (Strompreis aus Modul 14)."""
    out = mgr.snapshot()
    pv = hass.data.get(DOMAIN, {}).get("pv")
    if pv is not None:
        out["frost"] = pv.frost_info()
    return out


async def _heizer_do(hass: HomeAssistant, connection, msg: dict, fn) -> None:
    _who(connection)
    mgr = _heizer(hass)
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Noch nicht bereit")
        return
    try:
        res = await fn(mgr)
    except ValueError as err:
        connection.send_error(msg["id"], _eingabe_code(err), f"Elektroheizer: {err}")
        return
    pv = hass.data.get(DOMAIN, {}).get("pv")
    if pv is not None:
        hass.async_create_task(pv.async_evaluate())  # gleich neu verteilen, nicht erst im nächsten Takt
    connection.send_result(msg["id"], {"result": res, **_heizer_snapshot(hass, mgr)})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/heizer_add", vol.Required("heater"): dict})
@websocket_api.async_response
async def ws_heizer_add(hass: HomeAssistant, connection, msg: dict) -> None:
    await _heizer_do(hass, connection, msg, lambda m: m.async_add(msg["heater"]))


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/heizer_update", vol.Required("hid"): str, vol.Required("heater"): dict,
})
@websocket_api.async_response
async def ws_heizer_update(hass: HomeAssistant, connection, msg: dict) -> None:
    await _heizer_do(hass, connection, msg, lambda m: m.async_update(msg["hid"], msg["heater"]))


# Automatik, „Jetzt heizen“ und Pause darf jeder im Haushalt (wie der Schalter „Elektroheizer aktiv“)
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/heizer_cmd", vol.Required("hid"): str,
    vol.Required("cmd"): vol.In(["auto", "jetzt", "pause"]), vol.Optional("arg", default=""): str,
})
@websocket_api.async_response
async def ws_heizer_cmd(hass: HomeAssistant, connection, msg: dict) -> None:
    await _heizer_do(hass, connection, msg, lambda m: m.async_cmd(msg["hid"], msg["cmd"], msg["arg"]))


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/heizer_remove", vol.Required("hid"): str, vol.Optional("keep_stats", default=True): bool,
})
@websocket_api.async_response
async def ws_heizer_remove(hass: HomeAssistant, connection, msg: dict) -> None:
    await _heizer_do(hass, connection, msg, lambda m: m.async_remove(msg["hid"], msg["keep_stats"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/get_diag"})
@websocket_api.async_response
async def ws_get_diag(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("diag")
    connection.send_result(msg["id"], mgr.snapshot() if mgr is not None else {"devices": [], "notify": [], "valves": [], "log": []})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/clear_diag"})
@websocket_api.async_response
async def ws_clear_diag(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("diag")
    if mgr is not None:
        mgr.clear()
    connection.send_result(msg["id"], {})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/get_modules"})
@websocket_api.async_response
async def ws_get_modules(hass: HomeAssistant, connection, msg: dict) -> None:
    connection.send_result(msg["id"], _modules_snapshot(hass))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/bak_list"})
@websocket_api.async_response
async def ws_bak_list(hass: HomeAssistant, connection, msg: dict) -> None:
    from .backup import describe, stores
    out = []
    for key, st in stores(hass).items():
        inf = st.info()
        if inf["snaps"]:
            name, grp = describe(hass, key)
            out.append({"key": key, "name": name, "grp": grp, "snaps": inf["snaps"]})
    out.sort(key=lambda x: x["name"].lower())
    connection.send_result(msg["id"], {"stores": out})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/bak_restore", vol.Required("key"): str, vol.Required("i"): int})
@websocket_api.async_response
async def ws_bak_restore(hass: HomeAssistant, connection, msg: dict) -> None:
    from .backup import stores
    st = stores(hass).get(msg["key"])
    ok = bool(st is not None and not hass.data[DOMAIN].get("neuladen") and await st.async_mark_restore(msg["i"]))
    connection.send_result(msg["id"], {"ok": ok})
    if ok:
        _neu_laden(hass)


async def _mess_ignored(hass: HomeAssistant) -> set[str]:
    """Messräume, für die „Nicht mehr fragen“ gewählt wurde."""
    data = hass.data.setdefault(DOMAIN, {})
    if "mess_ignore" not in data:
        st = Store(hass, 1, f"{DOMAIN}_mess_ignore")
        data["mess_ignore_store"] = st
        data["mess_ignore"] = set((await st.async_load() or {}).get("ids") or [])
    return data["mess_ignore"]


def _mess_rescue(hass: HomeAssistant) -> dict[str, Any] | None:
    """Messräume, die im aktuellen Layout fehlen, aber in einer Sicherung des Layouts (SafeStore) stehen – die neueste zuerst."""
    st = hass.data.get(DOMAIN, {}).get("layout_store")
    cur = hass.data.get(DOMAIN, {}).get("layout") or {}
    have = {m.get("id") for m in cur.get("mess") or []}
    have |= hass.data.get(DOMAIN, {}).get("mess_ignore") or set()
    for snap in getattr(st, "_snaps", None) or []:
        data = snap.get("data") if isinstance(snap, dict) else None
        if not isinstance(data, dict):
            continue
        miss = [m for m in clean_mess(data.get("mess")) if m["id"] not in have]
        if miss:
            return {"ts": snap.get("ts"), "mess": miss, "look": {k: {m["id"]: (data.get(k) or {})[m["id"]] for m in miss if m["id"] in (data.get(k) or {})} for k in ("icons", "colors", "photos")}}
    return None


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mess_rescue_get"})
@websocket_api.async_response
async def ws_mess_rescue_get(hass: HomeAssistant, connection, msg: dict) -> None:
    await _layout(hass)
    await _mess_ignored(hass)
    r = _mess_rescue(hass)
    connection.send_result(msg["id"], {"ts": r["ts"], "ids": [m["id"] for m in r["mess"]], "names": [m["name"] for m in r["mess"]]} if r else {"names": []})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mess_rescue_ignore", vol.Required("ids"): [str]})
@websocket_api.async_response
async def ws_mess_rescue_ignore(hass: HomeAssistant, connection, msg: dict) -> None:
    ignored = await _mess_ignored(hass)
    ignored.update(msg["ids"])
    await hass.data[DOMAIN]["mess_ignore_store"].async_save({"ids": sorted(ignored)})
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mess_rescue"})
@websocket_api.async_response
async def ws_mess_rescue(hass: HomeAssistant, connection, msg: dict) -> None:
    _who(connection)
    cur = await _layout(hass)
    await _mess_ignored(hass)
    r = _mess_rescue(hass)
    if not r:
        connection.send_error(msg["id"], "none", "In den Sicherungen sind keine fehlenden Messräume")
        return
    store = hass.data[DOMAIN]
    lay = {**cur, "mess": list(cur.get("mess") or []) + r["mess"]}
    for k, add in r["look"].items():
        if add:
            lay[k] = {**(cur.get(k) or {}), **add}
    store["layout"] = clean_layout(lay)
    await store["layout_store"].async_save(store["layout"])
    _LOGGER.warning("Layout: %s Messräume aus der Sicherung vom %s zurückgeholt", len(r["mess"]), r["ts"])
    connection.send_result(msg["id"], {"layout": store["layout"], "n": len(r["mess"])})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wa_get", vol.Optional("week"): bool})
@websocket_api.async_response
async def ws_wa_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Sponsor Max 2: Wächter-Funde und (optional) Woche voraus."""
    mgr = hass.data.get(DOMAIN, {}).get("waechter")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Der Wächter ist noch nicht bereit")
        return
    out = await mgr.snapshot()
    if msg.get("week") and mgr.allowed():
        out["week"] = await mgr.week()
    connection.send_result(msg["id"], out)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wa_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_wa_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("waechter")
    if mgr is None or not mgr.allowed():
        connection.send_error(msg["id"], "no_max", "Der Wächter gehört zu Sponsor Max")
        return
    connection.send_result(msg["id"], await mgr.async_set(msg["cfg"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/ap_get"})
@websocket_api.async_response
async def ws_ap_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Sponsor Max 3: Heizplan-Assistent."""
    mgr = hass.data.get(DOMAIN, {}).get("autopilot")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Der Heizplan-Assistent ist noch nicht bereit")
        return
    connection.send_result(msg["id"], mgr.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/ap_act", vol.Required("act"): vol.In(["hp", "hpno", "hpundo"]), vol.Optional("ref"): str,
})
@websocket_api.async_response
async def ws_ap_act(hass: HomeAssistant, connection, msg: dict) -> None:
    _who(connection)
    mgr = hass.data.get(DOMAIN, {}).get("autopilot")
    if mgr is None or not mgr.allowed():
        connection.send_error(msg["id"], "no_max", "Der Heizplan-Assistent gehört zu Sponsor Max")
        return
    a, ref = msg["act"], str(msg.get("ref") or "")[:120]
    if a == "hpno":
        mgr.heat_dismiss(ref)
        r = mgr.snapshot()
    elif a == "hp":
        res = await mgr.heat_apply(ref)
        r = {**mgr.snapshot(), "res": res}
    else:
        res = await mgr.heat_undo(ref)
        r = {**mgr.snapshot(), "res": res}
    connection.send_result(msg["id"], r)


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/coach_get", vol.Optional("run"): bool})
@websocket_api.async_response
async def ws_coach_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Sponsor-Extra Energie-Coach: Tipps der Woche (rechnet einmal neu, wenn noch nichts da ist)."""
    mgr = hass.data.get(DOMAIN, {}).get("coach")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Der Energie-Coach ist noch nicht bereit")
        return
    if msg.get("run") or not mgr.res:
        await mgr.async_run()
    connection.send_result(msg["id"], mgr.res or {"tips": [], "learn": True})


_YM = re.compile(r"^20\d\d-(0[1-9]|1[0-2])$")


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/report_get", vol.Required("ym"): str})
@websocket_api.async_response
async def ws_report_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Sponsor-Extra Monatsbericht: Wärme gespart (Modul 1) und Gerätestrom (Modul 4) für einen Monat."""
    mgr = hass.data.get(DOMAIN, {}).get("coach")
    if mgr is None or not _YM.match(msg["ym"]):
        connection.send_error(msg["id"], "invalid", "Monat nicht verfügbar")
        return
    connection.send_result(msg["id"], mgr.month(msg["ym"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/ebk_get"})
@websocket_api.async_response
async def ws_ebk_get(hass: HomeAssistant, connection, msg: dict) -> None:
    from .extbackup import public
    m = hass.data.get(DOMAIN, {}).get("extbak")
    connection.send_result(msg["id"], {"cfg": public(m.cfg)} if m is not None else {"cfg": None})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/ebk_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_ebk_set(hass: HomeAssistant, connection, msg: dict) -> None:
    m = hass.data.get(DOMAIN, {}).get("extbak")
    connection.send_result(msg["id"], {"cfg": await m.async_set(msg["cfg"])} if m is not None else {"cfg": None})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/ebk_test", vol.Optional("cfg"): dict})
@websocket_api.async_response
async def ws_ebk_test(hass: HomeAssistant, connection, msg: dict) -> None:
    m = hass.data.get(DOMAIN, {}).get("extbak")
    connection.send_result(msg["id"], await m.async_test(msg.get("cfg")) if m is not None else {"ok": False, "msg": "Nicht bereit"})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/ebk_run"})
@websocket_api.async_response
async def ws_ebk_run(hass: HomeAssistant, connection, msg: dict) -> None:
    from .extbackup import public
    m = hass.data.get(DOMAIN, {}).get("extbak")
    if m is None:
        connection.send_result(msg["id"], {"ok": False, "msg": "Nicht bereit"})
        return
    res = await m.run()
    connection.send_result(msg["id"], {"res": res, "cfg": public(m.cfg)})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/gs_runs", vol.Required("dev"): str})
@websocket_api.async_response
async def ws_gs_runs(hass: HomeAssistant, connection, msg: dict) -> None:
    """Modul 4 v1.3: Durchläufe, typischer Lauf und Programm-Kurven eines Geräts („dev“, weil „id“ die Nachrichtennummer ist)."""
    gm = hass.data.get(DOMAIN, {}).get("geraete")
    if gm is None:
        connection.send_error(msg["id"], "not_ready", "Gerätestrom ist noch nicht bereit")
        return
    connection.send_result(msg["id"], gm.runs(str(msg["dev"])[:16]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/gs_get"})
@websocket_api.async_response
async def ws_gs_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("geraete")
    connection.send_result(msg["id"], mgr.snapshot() if mgr is not None else {"ready": False, "devices": [], "hist": {}})


def _brf(hass: HomeAssistant, connection, msg: dict):
    mgr = hass.data.get(DOMAIN, {}).get("briefing")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Briefing ist noch nicht bereit")
    return mgr


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/brief_get"})
@websocket_api.async_response
async def ws_brief_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Sponsor Max: Morgen-Briefing (Einstellungen und letzte Meldung)."""
    mgr = _brf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], mgr.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/brief_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_brief_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _brf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_set(msg["cfg"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/brief_test", vol.Optional("kind"): vol.In(["morning", "evening"])})
@websocket_api.async_response
async def ws_brief_test(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _brf(hass, connection, msg)
    if mgr is None:
        return
    if not mgr._allowed():  # noqa: SLF001
        connection.send_error(msg["id"], "no_max", "Das Morgen-Briefing gehört zu Sponsor Max")
        return
    res = await mgr.async_send(msg.get("kind", "morning"), test=True)
    connection.send_result(msg["id"], {**res, **mgr.snapshot()})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/gs_remind", vol.Required("dev"): str, vol.Required("on"): bool})
@websocket_api.async_response
async def ws_gs_remind(hass: HomeAssistant, connection, msg: dict) -> None:
    """Modul 4 v1.2: Erinnerung „jetzt starten“ zur besten Startzeit setzen oder löschen."""
    mgr = hass.data.get(DOMAIN, {}).get("geraete")
    if mgr is None:
        connection.send_result(msg["id"], {"ok": False, "msg": "Gerätestrom ist noch nicht bereit"})
        return
    res = mgr.set_remind(msg["dev"][:16], msg["on"])  # „id“ ist bei Home Assistant die Nachrichtennummer
    connection.send_result(msg["id"], {**res, **mgr.snapshot()})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/set_modules", vol.Required("modules"): dict})
@websocket_api.async_response
async def ws_set_modules(hass: HomeAssistant, connection, msg: dict) -> None:
    _who(connection)
    mgr = hass.data.get(DOMAIN, {}).get("wasser")
    if mgr is not None:
        await mgr.async_set_modules(msg["modules"])
    mk = hass.data.get(DOMAIN, {}).get("musik")
    if mk is not None:  # Modul 23: Musik-Backend in der Seitenleiste ein- oder ausblenden
        await mk.async_sync_panel()
    connection.send_result(msg["id"], _modules_snapshot(hass))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/set_wasser", vol.Required("ww"): dict})
@websocket_api.async_response
async def ws_set_wasser(hass: HomeAssistant, connection, msg: dict) -> None:
    _who(connection)
    mgr = hass.data.get(DOMAIN, {}).get("wasser")
    if mgr is not None:
        await mgr.async_set_cfg(msg["ww"])
    connection.send_result(msg["id"], _modules_snapshot(hass))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): "fenster_heizung/wasser_cmd", vol.Required("cmd"): vol.In(("boost", "circ5", "away")), vol.Required("value"): bool}
)
@websocket_api.async_response
async def ws_wasser_cmd(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wasser")
    if mgr is not None:
        await mgr.async_command(msg["cmd"], msg["value"])
    connection.send_result(msg["id"], _modules_snapshot(hass))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_get"})
@websocket_api.async_response
async def ws_wb_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    connection.send_result(msg["id"], mgr.snapshot() if mgr is not None else {"cfg": None, "ok": False})


async def _away_store(hass: HomeAssistant) -> tuple[Any, dict[str, Any]]:
    store = hass.data.setdefault(DOMAIN, {})
    if "away" not in store:
        s = SafeStore(hass, 1, f"{DOMAIN}_away")
        store["away_store"] = s
        store["away"] = clean_away(await s.async_load())
    return store["away_store"], store["away"]


def _away_m20(hass: HomeAssistant) -> dict[str, Any]:
    """Unterwegs geladen, eingetragen in Modul 20 (nur zum Anzeigen und Mitrechnen), und ob Modul 20 die eigenen Einträge übernimmt."""
    from .modul_basis import modul_an  # noqa: PLC0415

    m = hass.data.get(DOMAIN, {}).get("abrechnung")
    try:
        if m is None or not modul_an(hass, "abrechnung"):
            return {"m20": [], "m20autos": []}
        return {"m20": m.weg_fuer_m8(), "m20autos": [v["m8"] for v in m.data["fahrzeuge"] if v.get("m8")]}
    except Exception:  # noqa: BLE001 - Modul 20 darf die Auswertung nicht sperren
        return {"m20": [], "m20autos": []}


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/away_get"})
@websocket_api.async_response
async def ws_away_get(hass: HomeAssistant, connection, msg: dict) -> None:
    _, data = await _away_store(hass)
    connection.send_result(msg["id"], {"ok": True, **data, **_away_m20(hass)})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/away_set", vol.Required("data"): dict})
@websocket_api.async_response
async def ws_away_set(hass: HomeAssistant, connection, msg: dict) -> None:
    s, _ = await _away_store(hass)
    data = clean_away(msg["data"])
    hass.data[DOMAIN]["away"] = data
    await s.async_save(data)
    connection.send_result(msg["id"], {"ok": True, **data, **_away_m20(hass)})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_wb_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_set(msg["cfg"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_test", vol.Required("ip"): str})
@websocket_api.async_response
async def ws_wb_test(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_test(msg["ip"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_keba_test", vol.Required("ip"): str, vol.Optional("free", default=False): bool})
@websocket_api.async_response
async def ws_wb_keba_test(hass: HomeAssistant, connection, msg: dict) -> None:
    """KEBA KeContact: Verbindung testen, auf Wunsch vorher freigeben („Jetzt freigeben“)."""
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_keba_test(msg["ip"], msg["free"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_est", vol.Required("vid"): str, vol.Required("soc"): vol.All(vol.Coerce(float), vol.Range(min=0, max=100))})
@websocket_api.async_response
async def ws_wb_est(hass: HomeAssistant, connection, msg: dict) -> None:
    """B4: Ladestand eines Fahrzeugs ohne Sensor von Hand angeben."""
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_est(msg["vid"], msg["soc"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_who", vol.Required("k"): vol.All(str, vol.Length(max=20))})
@websocket_api.async_response
async def ws_wb_who(hass: HomeAssistant, connection, msg: dict) -> None:
    """„Wer lädt gerade?“ von Hand: "" automatisch, "guest" Gastfahrzeug, sonst Fahrzeug-ID (bis zum Abstecken)."""
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    try:
        connection.send_result(msg["id"], await mgr.async_who(msg["k"]))
    except ValueError as e:
        connection.send_error(msg["id"], "not_found", str(e))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_odo_hist", vol.Required("vid"): str,
                                  vol.Required("rows"): vol.All([{vol.Required("d"): vol.Match(r"^\d{4}-\d{2}-\d{2}$"), vol.Required("km"): vol.All(vol.Coerce(float), vol.Range(min=0, max=4_999_999))}], vol.Length(min=2, max=400))})
@websocket_api.async_response
async def ws_wb_odo_hist(hass: HomeAssistant, connection, msg: dict) -> None:
    """Kilometerstände nachtragen oder korrigieren (Statistik Modul 8)."""
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    try:
        rows = [(date.fromisoformat(r["d"]), r["km"]) for r in msg["rows"]]
    except ValueError:
        connection.send_result(msg["id"], {"ok": False, "err": "Ungültiges Datum in der Liste."})
        return
    connection.send_result(msg["id"], await mgr.async_odo_hist(msg["vid"], rows))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_odo", vol.Required("vid"): str, vol.Required("km"): vol.All(vol.Coerce(float), vol.Range(min=0, max=4_999_999))})
@websocket_api.async_response
async def ws_wb_odo(hass: HomeAssistant, connection, msg: dict) -> None:
    """Kilometerstand eines Fahrzeugs ohne Sensor von Hand eintragen (Statistik)."""
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_odo(msg["vid"], msg["km"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_session", vol.Required("start"): str,
                                  vol.Optional("veh"): vol.All(str, vol.Length(max=30)), vol.Optional("kwh"): vol.All(vol.Coerce(float), vol.Range(min=0, max=300)),
                                  vol.Optional("card"): vol.All(str, vol.Length(max=30)), vol.Optional("note"): vol.All(str, vol.Length(max=80)),
                                  vol.Optional("biz"): bool, vol.Optional("delete"): bool, vol.Optional("merge"): bool,
                                  vol.Optional("ct"): vol.All(vol.Coerce(float), vol.Range(min=0, max=500)),
                                  vol.Optional("cost"): vol.All(vol.Coerce(float), vol.Range(min=0, max=1000)),
                                  vol.Optional("sun"): vol.All(vol.Coerce(float), vol.Range(min=0, max=100))})
@websocket_api.async_response
async def ws_wb_session(hass: HomeAssistant, connection, msg: dict) -> None:
    """Ladestatistik: Ladung bearbeiten (Fahrzeug, Menge, Karte, Notiz, dienstlich) oder löschen."""
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    try:
        res = await mgr.async_session(msg["start"], {k: msg[k] for k in ("veh", "kwh", "card", "note", "biz", "delete", "merge", "ct", "cost", "sun") if k in msg})
    except ValueError as e:
        connection.send_error(msg["id"], "not_found", str(e))
        return
    connection.send_result(msg["id"], res)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_import", vol.Required("rows"): [dict], vol.Optional("apply", default=False): bool, vol.Optional("take_kwh", default=False): bool})
@websocket_api.async_response
async def ws_wb_import(hass: HomeAssistant, connection, msg: dict) -> None:
    """Modul 8: Ladungen aus dem go-e-Ladelog (CSV) – Vorschau (apply=False) oder übernehmen."""
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    rows = msg["rows"][:500]
    connection.send_result(msg["id"], await mgr.async_import(rows, msg["take_kwh"]) if msg["apply"] else await mgr.async_import_preview(rows))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_sessions", vol.Required("act"): vol.In(["delete", "veh", "clear"]),
                                  vol.Optional("starts", default=[]): [str], vol.Optional("veh", default=""): vol.All(str, vol.Length(max=30)),
                                  vol.Optional("mode", default="list"): vol.In(["list", "all"])})
@websocket_api.async_response
async def ws_wb_sessions(hass: HomeAssistant, connection, msg: dict) -> None:
    """Modul 8: mehrere Ladungen löschen bzw. einem Fahrzeug zuordnen, oder alle gespeicherten Ladungen löschen."""
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_sessions(msg["act"], msg["starts"], msg["veh"], msg["mode"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/preise"})
@websocket_api.async_response
async def ws_preise(hass: HomeAssistant, connection, msg: dict) -> None:
    """Preisdienst: aktueller Preis je Sparte mit Quelle (Modul 20, Tibber oder Haus-Werte)."""
    from .preisdienst import alle
    connection.send_result(msg["id"], alle(hass))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_assign", vol.Required("d0"): vol.Match(r"^\d{4}-\d{2}-\d{2}$"),
                                  vol.Required("d1"): vol.Match(r"^\d{4}-\d{2}-\d{2}$"), vol.Required("to"): vol.All(str, vol.Length(min=1, max=30))})
@websocket_api.async_response
async def ws_wb_assign(hass: HomeAssistant, connection, msg: dict) -> None:
    """Ladestatistik: Energie ohne erkanntes Fahrzeug im Zeitraum einem Fahrzeug zuordnen."""
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_assign(msg["d0"], msg["d1"], msg["to"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_scan"})
@websocket_api.async_response
async def ws_wb_scan(hass: HomeAssistant, connection, msg: dict) -> None:
    """Andere Wallbox: Wallbox-Integrationen in Home Assistant finden, Entitäten vorschlagen."""
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    connection.send_result(msg["id"], {"items": mgr.scan() if mgr is not None else []})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_ha_test", vol.Required("wbx"): dict})
@websocket_api.async_response
async def ws_wb_ha_test(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_ha_test(msg["wbx"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_quick", vol.Required("kind"): vol.In(["", "h1", "goal", "sun", "unlock", "relock", "clear"])})
@websocket_api.async_response
async def ws_wb_quick(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_quick(msg["kind"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_once", vol.Optional("at", default=""): vol.Match(r"^([01]?\d|2[0-3]):[0-5]\d$|^$"),
                                  vol.Optional("soc"): vol.All(vol.Coerce(int), vol.Range(min=10, max=100)), vol.Optional("dry", default=False): bool, vol.Optional("off", default=False): bool})
@websocket_api.async_response
async def ws_wb_once(hass: HomeAssistant, connection, msg: dict) -> None:
    """next2 N2.7: Befehl „Auto bis 7 Uhr laden“ – einmalige Abfahrt setzen, nur rechnen (dry) oder aufheben (off)."""
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wallbox ist noch nicht bereit")
        return
    if not msg["off"] and not msg["at"]:
        connection.send_error(msg["id"], "invalid_input", "Uhrzeit fehlt")
        return
    connection.send_result(msg["id"], await mgr.async_once(msg["at"], msg.get("soc"), msg["dry"], msg["off"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/plan_heute", vol.Optional("tag", default=0): vol.In([0, 1])})
@callback
def ws_plan_heute(hass: HomeAssistant, connection, msg: dict) -> None:
    """next2 N3.1: Tagesplan des Hauses (Ereignisse und Lage-Satz) über die Kern-Fähigkeit „plan.heute“."""
    kern = hass.data.get(DOMAIN, {}).get("kern")
    if kern is None:
        connection.send_error(msg["id"], "not_ready", "Kern ist noch nicht bereit")
        return
    a = kern.register.frage("plan.heute", msg["tag"])
    if not a.ok:
        connection.send_error(msg["id"], "not_supported", "Tagesplan nur in next (Sponsor Max)" if a.fehler == "kein Anbieter" else a.fehler)
        return
    connection.send_result(msg["id"], a.wert)


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/eb_tage", vol.Optional("anzahl", default=7): vol.All(vol.Coerce(int), vol.Range(min=1, max=31))})
@callback
def ws_eb_tage(hass: HomeAssistant, connection, msg: dict) -> None:
    """next2 N3.2: Tageswerte des Energiebuchs für die Karte „Diese Woche“ (über die Kern-Fähigkeit „energie.tage“)."""
    kern = hass.data.get(DOMAIN, {}).get("kern")
    a = kern.register.frage("energie.tage", msg["anzahl"]) if kern is not None else None
    connection.send_result(msg["id"], {"tage": a.wert if a is not None and a.ok else []})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_stats"})
@websocket_api.async_response
async def ws_wb_stats(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    connection.send_result(msg["id"], mgr.stats() if mgr is not None else {"days": [], "sessions": []})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wb_forecast"})
@websocket_api.async_response
async def ws_wb_forecast(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wallbox")
    connection.send_result(msg["id"], await mgr.forecast() if mgr is not None else {"hours": []})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tb_get"})
@websocket_api.async_response
async def ws_tb_get(hass: HomeAssistant, connection, msg: dict) -> None:
    tb = hass.data.get(DOMAIN, {}).get("tibber")
    if tb is not None and tb.connected:
        await tb.async_prices()
    connection.send_result(msg["id"], tb.view() if tb is not None else {"connected": False})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tb_test", vol.Required("token"): str})
@websocket_api.async_response
async def ws_tb_test(hass: HomeAssistant, connection, msg: dict) -> None:
    tb = hass.data.get(DOMAIN, {}).get("tibber")
    if tb is None:
        connection.send_error(msg["id"], "not_ready", "Tibber ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await tb.async_test(msg["token"]))


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/tb_set", vol.Optional("token"): str, vol.Optional("home", default=""): str, vol.Optional("res", default="h"): str,
})
@websocket_api.async_response
async def ws_tb_set(hass: HomeAssistant, connection, msg: dict) -> None:
    tb = hass.data.get(DOMAIN, {}).get("tibber")
    if tb is None:
        connection.send_error(msg["id"], "not_ready", "Tibber ist noch nicht bereit")
        return
    await tb.async_set(msg.get("token"), msg["home"], msg["res"])
    wb = hass.data.get(DOMAIN, {}).get("wallbox")
    if wb is not None:
        wb._fc = None
    connection.send_result(msg["id"], tb.view())


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/oc_get"})
@websocket_api.async_response
async def ws_oc_get(hass: HomeAssistant, connection, msg: dict) -> None:
    oc = hass.data.get(DOMAIN, {}).get("octopus")
    if oc is not None and oc.connected:
        await oc.async_prices()
    v = oc.view() if oc is not None else {"connected": False}
    if not connection.user.is_admin:  # Konto- und Zählernummer gehen nur den Admin etwas an
        v = {k: x for k, x in v.items() if k not in ("user", "homes", "home_id")}
    connection.send_result(msg["id"], v)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/oc_test", vol.Optional("email", default=""): str, vol.Optional("pw", default=""): str})
@websocket_api.async_response
async def ws_oc_test(hass: HomeAssistant, connection, msg: dict) -> None:
    oc = hass.data.get(DOMAIN, {}).get("octopus")
    if oc is None:
        connection.send_error(msg["id"], "not_ready", "Octopus Energy ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await oc.async_test(msg["email"], msg["pw"]))


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/oc_set", vol.Optional("email"): str, vol.Optional("pw"): str, vol.Optional("home", default=""): str, vol.Optional("res", default="h"): str,
})
@websocket_api.async_response
async def ws_oc_set(hass: HomeAssistant, connection, msg: dict) -> None:
    oc = hass.data.get(DOMAIN, {}).get("octopus")
    if oc is None:
        connection.send_error(msg["id"], "not_ready", "Octopus Energy ist noch nicht bereit")
        return
    await oc.async_set(msg.get("email"), msg.get("pw"), msg["home"], msg["res"])
    await oc.async_prices()
    wb = hass.data.get(DOMAIN, {}).get("wallbox")
    if wb is not None:
        wb._fc = None
    connection.send_result(msg["id"], oc.view())


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wx_get"})
@websocket_api.async_response
async def ws_wx_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wetter")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wetter ist noch nicht bereit")
        return
    await _layout(hass)
    connection.send_result(msg["id"], await mgr.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wx_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_wx_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wetter")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wetter ist noch nicht bereit")
        return
    _who(connection)
    connection.send_result(msg["id"], await mgr.async_set(msg["cfg"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mu_get"})
@websocket_api.async_response
async def ws_mu_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("muell")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Müllabfuhr ist noch nicht bereit")
        return
    await _layout(hass)
    connection.send_result(msg["id"], await mgr.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mu_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_mu_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("muell")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Müllabfuhr ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_set(msg["cfg"]))
    _abo_melden(hass, "muell")


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mu_act", vol.Required("act"): vol.In(["done", "undo", "snooze", "in", "doneall", "skip", "unskip", "take", "bags"]), vol.Optional("bin"): str, vol.Optional("d"): str, vol.Optional("pid"): str, vol.Optional("n"): vol.Coerce(int)})
@websocket_api.async_response
async def ws_mu_act(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("muell")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Müllabfuhr ist noch nicht bereit")
        return
    act, k = msg["act"], str(msg.get("bin") or "")
    v2 = getattr(mgr, "api_v", 1) >= 2
    if (act in ("in", "doneall") and not hasattr(mgr, "async_in")) or (act in ("skip", "unskip", "take") and not v2) or (act == "bags" and not hasattr(mgr, "async_bags")):
        connection.send_error(msg["id"], "not_supported", "Bitte Modul 17 aktualisieren")
        return
    who = str(getattr(connection.user, "name", "") or "") if getattr(connection, "user", None) else ""
    if act == "done":
        res = await (mgr.async_done(k, "tipp", who) if v2 else mgr.async_done(k))
    elif act == "doneall":
        res = await (mgr.async_done_all("tipp", who) if v2 else mgr.async_done_all())
    elif act == "skip":
        res = await mgr.async_skip(k, who)
    elif act == "unskip":
        res = await mgr.async_unskip(k)
    elif act == "bags":
        res = await mgr.async_bags(int(msg.get("n") or 0))
    elif act == "take":
        res = await mgr.async_take(str(msg.get("d") or ""), str(msg.get("pid") or ""))
    else:
        res = await (mgr.async_undo(k) if act == "undo" else mgr.async_in(k) if act == "in" else mgr.async_snooze())
    connection.send_result(msg["id"], res)
    _abo_melden(hass, "muell")


def _abo_melden(hass: HomeAssistant, modul: str) -> None:
    """next2 N1.5: Abonnenten eines Moduls benachrichtigen (gebündelt im Abo selbst)."""
    from .kern.abo_logic import signal
    async_dispatcher_send(hass, signal(modul))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/abo", vol.Required("modul"): str})
@callback
def ws_abo(hass: HomeAssistant, connection, msg: dict) -> None:
    """next2 N1.5: Abo je Modul. Erst der aktuelle Stand, danach nur noch Änderungen – gebündelt und ohne Wiederholungen."""
    from homeassistant.helpers.event import async_call_later
    from .kern.abo_logic import QUELLEN, WARTEN, Drossel, signal
    modul = msg["modul"]
    if modul not in QUELLEN:
        connection.send_error(msg["id"], "not_supported", f"Kein Abo für „{modul}“")
        return
    key, meth, sig = QUELLEN[modul]
    dr = Drossel()
    halt: list = []
    gemeldet: list = []

    async def schicken() -> None:
        mgr = hass.data.get(DOMAIN, {}).get(key)
        if mgr is None:
            return
        try:
            daten = getattr(mgr, meth)()
            if inspect.isawaitable(daten):   # der Stand darf mit und ohne async geliefert werden
                daten = await daten
        except Exception:  # noqa: BLE001 - ein Fehler im Modul beendet das Abo nicht
            _LOGGER.log(logging.DEBUG if gemeldet else logging.WARNING, "Kein Stand für „%s“", modul, exc_info=True)
            gemeldet.append(1)   # einmal je Abo ins Protokoll, nicht bei jeder Änderung
            return
        nachricht = dr.senden(modul, daten)
        if nachricht is not None:
            connection.send_message(websocket_api.event_message(msg["id"], nachricht))

    @callback
    def faellig(_now=None) -> None:
        dr.faellig()
        hass.async_create_task(schicken())

    @callback
    def melden(*_a) -> None:
        if dr.melden():
            halt.append(async_call_later(hass, WARTEN, faellig))

    abmelden = [async_dispatcher_connect(hass, signal(modul), melden)]
    if sig:
        abmelden.append(async_dispatcher_connect(hass, sig, melden))

    @callback
    def ende() -> None:
        for f in abmelden + halt:
            try:
                f()
            except Exception:  # noqa: BLE001
                pass

    connection.subscriptions[msg["id"]] = ende
    connection.send_result(msg["id"])
    hass.async_create_task(schicken())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mu_test"})
@websocket_api.async_response
async def ws_mu_test(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("muell")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Müllabfuhr ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_test())


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/ef_get"})
@websocket_api.async_response
async def ws_ef_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("fluss")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Hausfluss ist noch nicht bereit")
        return
    connection.send_result(msg["id"], mgr.snapshot())


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/ef_live"})
@callback
def ws_ef_live(hass: HomeAssistant, connection, msg: dict) -> None:
    """Modul 19 v1.2: fertige Flüsse aus dem Fluss-Rechner im Backend – kommen von selbst, wenn sich etwas ändert (und alle 30 s als Lebenszeichen)."""
    from .hausfluss import SIGNAL_EF
    mgr = hass.data.get(DOMAIN, {}).get("fluss")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Hausfluss ist noch nicht bereit")
        return

    @callback
    def forward() -> None:
        connection.send_message(websocket_api.event_message(msg["id"], mgr.live_snapshot()))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_EF, forward)
    connection.send_result(msg["id"])
    forward()


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/ef_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_ef_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("fluss")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Hausfluss ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_set(msg["cfg"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tg_get"})
@websocket_api.async_response
async def ws_tg_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("tags")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Tags & Karten ist noch nicht bereit")
        return
    connection.send_result(msg["id"], mgr.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tg_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_tg_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("tags")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Tags & Karten ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_set(msg["cfg"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tg_act", vol.Required("act"): vol.In(["learn", "stop", "test", "forget", "neu"]), vol.Optional("tid"): str, vol.Optional("preset"): dict})
@websocket_api.async_response
async def ws_tg_act(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("tags")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Tags & Karten ist noch nicht bereit")
        return
    act, tid = msg["act"], str(msg.get("tid") or "")
    if act == "test":
        connection.send_result(msg["id"], await mgr.async_test(tid, msg.get("preset")))
    elif act == "neu":
        connection.send_result(msg["id"], mgr.async_neu(msg.get("preset")))
    elif act == "forget":
        connection.send_result(msg["id"], mgr.async_clear_unknown(tid))
    else:
        connection.send_result(msg["id"], mgr.async_learn(act == "learn", msg.get("preset")))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tg_quick_set", vol.Required("quick"): list})
@websocket_api.async_response
async def ws_tg_quick_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("tags")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Tags & Karten ist noch nicht bereit")
        return
    connection.send_result(msg["id"], mgr.async_quick_set(msg["quick"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tg_quick", vol.Required("idx"): int})
@websocket_api.async_response
async def ws_tg_quick(hass: HomeAssistant, connection, msg: dict) -> None:
    """Schnellaktion der Startseite. Für alle angemeldeten Benutzer, aber nur aus der vom Admin gewählten Liste."""
    mgr = hass.data.get(DOMAIN, {}).get("tags")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Tags & Karten ist noch nicht bereit")
        return
    user = connection.user.name if getattr(connection, "user", None) else ""
    connection.send_result(msg["id"], await mgr.async_quick(int(msg["idx"]), user or ""))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wx_test"})
@websocket_api.async_response
async def ws_wx_test(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wetter")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wetter ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_test())


def _wxwho(connection) -> str:
    return (getattr(getattr(connection, "user", None), "name", "") or "")[:40]


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wx_ack"})
@websocket_api.async_response
async def ws_wx_ack(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wetter")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wetter ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_ack(_wxwho(connection)))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wx_pause", vol.Required("minutes"): vol.All(int, vol.Range(min=0, max=1440))})
@websocket_api.async_response
async def ws_wx_pause(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wetter")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wetter ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_pause(msg["minutes"], _wxwho(connection)))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wx_close"})
@websocket_api.async_response
async def ws_wx_close(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wetter")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wetter ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_close_all(_wxwho(connection)))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wx_vor", vol.Required("k"): vol.In(["akku", "car", "heat_close", "heat_air"])})
@websocket_api.async_response
async def ws_wx_vor(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("wetter")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wetter ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_vor(msg["k"], _wxwho(connection)))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tarif_get"})
@websocket_api.async_response
async def ws_tarif_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("tarif")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Stromtarif ist noch nicht bereit")
        return
    connection.send_result(msg["id"], {**mgr.snapshot(), "found": mgr.found(), "datacheck": mgr.datacheck()})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tarif_check", vol.Optional("per", default="m"): vol.In(["m", "y"]), vol.Optional("ref", default=""): str})
@websocket_api.async_response
async def ws_tarif_check(hass: HomeAssistant, connection, msg: dict) -> None:
    """Modul 14 v0.9: „Lohnt sich dein Tarif?“ für einen Monat (ref JJJJ-MM) oder ein Jahr (ref JJJJ)."""
    mgr = hass.data.get(DOMAIN, {}).get("tarif")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Stromtarif ist noch nicht bereit")
        return
    from homeassistant.util import dt as dt_util  # noqa: PLC0415

    ref = str(msg.get("ref") or "")[:10] or dt_util.now().date().isoformat()
    connection.send_result(msg["id"], mgr.check(msg["per"], ref))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tarif_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_tarif_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("tarif")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Stromtarif ist noch nicht bereit")
        return
    _who(connection)
    connection.send_result(msg["id"], await mgr.async_set(msg["cfg"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tarif_remind", vol.Required("dev"): str, vol.Required("on"): bool})
@websocket_api.async_response
async def ws_tarif_remind(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("tarif")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Stromtarif ist noch nicht bereit")
        return
    r = mgr.set_remind(msg["dev"], msg["on"])
    connection.send_result(msg["id"], {**r, "snap": mgr.snapshot()})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tarif_test"})
@websocket_api.async_response
async def ws_tarif_test(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("tarif")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Stromtarif ist noch nicht bereit")
        return
    connection.send_result(msg["id"], {"sent": mgr.test_alarm()})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tarif_sub"})
@callback
def ws_tarif_sub(hass: HomeAssistant, connection, msg: dict) -> None:
    """A8: Push statt Abfrage – neue Preise oder eine neue Viertelstunde kommen von selbst."""
    from .tarif import SIGNAL_TARIF
    mgr = hass.data.get(DOMAIN, {}).get("tarif")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Stromtarif ist noch nicht bereit")
        return

    @callback
    def forward() -> None:
        connection.send_message(websocket_api.event_message(msg["id"], mgr.snapshot()))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_TARIF, forward)
    connection.send_result(msg["id"])
    forward()


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/sp_get"})
@websocket_api.async_response
async def ws_sp_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("solar")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Solar-Prognose ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.snapshot())


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/labs_get"})
@websocket_api.async_response
async def ws_labs_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("labs")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Labs sind noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/sp_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_sp_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("solar")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Solar-Prognose ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_set(msg["cfg"]))


def _wt(hass: HomeAssistant, connection, msg: dict):
    """Modul 15 · Wartung & Erinnerungen."""
    mgr = hass.data.get(DOMAIN, {}).get("wartung")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wartung ist noch nicht bereit")
    return mgr


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wt_get"})
@websocket_api.async_response
async def ws_wt_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _wt(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wt_save", vol.Required("task"): dict})
@websocket_api.async_response
async def ws_wt_save(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _wt(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_save_task(msg["task"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wt_act", vol.Required("act"): vol.In(["done", "undo", "later", "apt", "aptweg", "eintrag", "del"]), vol.Optional("nr"): int, vol.Required("tid"): str,
                                  vol.Optional("d"): str, vol.Optional("cost"): vol.Any(None, str, int, float), vol.Optional("note"): str, vol.Optional("sicher"): bool})
@websocket_api.async_response
async def ws_wt_act(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _wt(hass, connection, msg)
    if mgr is None:
        return
    if msg["act"] == "del" and not connection.user.is_admin:   # abhaken darf jeder im Haushalt, löschen nur Administratoren
        connection.send_error(msg["id"], "unauthorized", "Nur für Administratoren")
        return
    tid = str(msg["tid"])[:100]
    if msg["act"] == "done":
        res = await mgr.async_done(tid, str(msg.get("d") or ""), msg.get("cost"), str(msg.get("note") or ""), who=str(getattr(connection.user, "name", "") or ""), sicher=bool(msg.get("sicher")))
    elif msg["act"] == "undo":
        res = await mgr.async_undo(tid)
    elif msg["act"] == "eintrag":
        res = await mgr.async_eintrag(tid, msg.get("nr"), msg.get("cost"), str(msg.get("note") or ""))
    elif msg["act"] in ("apt", "aptweg"):
        res = await mgr.async_anmelden(tid, str(msg.get("d") or ""), str(msg.get("note") or ""), weg=msg["act"] == "aptweg")
    elif msg["act"] == "later":
        res = await mgr.async_spaeter(tid)
    else:
        res = await mgr.async_delete(tid)
    connection.send_result(msg["id"], res)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wt_vor", vol.Required("k"): str, vol.Required("was"): vol.In(["nie", "jahr", "fertig"])})
@websocket_api.async_response
async def ws_wt_vor(hass: HomeAssistant, connection, msg: dict) -> None:
    """Modul 15: einen Vorschlag abhaken, bis zur nächsten Saison oder dauerhaft ausblenden."""
    mgr = _wt(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_vorschlag(msg["k"], msg["was"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wt_quelle", vol.Required("modul"): str, vol.Required("an"): bool})
@websocket_api.async_response
async def ws_wt_quelle(hass: HomeAssistant, connection, msg: dict) -> None:
    """Modul 15: Termine eines anderen Moduls zeigen oder nicht."""
    mgr = _wt(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_quelle(msg["modul"], msg["an"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wt_mel", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_wt_mel(hass: HomeAssistant, connection, msg: dict) -> None:
    """Modul 15: wer an fällige Termine erinnert wird, Uhrzeit und Nachhaken."""
    mgr = _wt(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_mel_set(msg["cfg"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wt_gar", vol.Optional("on"): bool, vol.Optional("lead"): vol.Any(int, str), vol.Optional("notify"): str, vol.Optional("renew"): bool, vol.Optional("forget"): str})
@websocket_api.async_response
async def ws_wt_gar(hass: HomeAssistant, connection, msg: dict) -> None:
    """Modul 15: Verbindung zur Haus-Akte (Garantien) ein/aus, Vorlauf, Meldedienst, neue Adresse. Antwort enthält die Adresse, nur für Administratoren."""
    mgr = _wt(hass, connection, msg)
    if mgr is None:
        return
    res = await mgr.async_gar_set(msg.get("on"), msg.get("lead"), msg.get("notify"), bool(msg.get("renew")), str(msg.get("forget") or ""))
    path = mgr.gar_path()
    url = ""
    if path:
        try:
            from homeassistant.components import webhook
            url = webhook.async_generate_url(hass, mgr.gar["hook"])
        except Exception:  # noqa: BLE001 - ohne erreichbare Adresse zeigt die Oberfläche nur den Pfad
            url = ""
    connection.send_result(msg["id"], {**res, "path": path, "url": url})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wt_gar_addr"})
@websocket_api.async_response
async def ws_wt_gar_addr(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _wt(hass, connection, msg)
    if mgr is None:
        return
    path, url = mgr.gar_path(), ""
    if path:
        try:
            from homeassistant.components import webhook
            url = webhook.async_generate_url(hass, mgr.gar["hook"])
        except Exception:  # noqa: BLE001
            url = ""
    connection.send_result(msg["id"], {"path": path, "url": url})


def _sf(hass: HomeAssistant, connection, msg: dict):
    mgr = hass.data.get(DOMAIN, {}).get("sicherheit")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Sicherheit ist noch nicht bereit")
    return mgr


def _max(hass: HomeAssistant) -> bool:
    """Sponsor Max (der Entwickler-Zugang zählt dazu)."""
    sm = hass.data.get(DOMAIN, {}).get("sponsor")
    try:
        return bool(sm and sm.is_max())
    except Exception:  # noqa: BLE001
        return False


def _raum_befehl(fn):
    """next2 N9: gemeinsamer Rahmen der Raum-Befehle."""
    async def innen(hass: HomeAssistant, connection, msg: dict) -> None:
        from .kern.raeume import RaumFehler, raeume
        d = raeume(hass)
        if d is None or not d.bereit:
            connection.send_error(msg["id"], "not_ready", "Die Räume sind noch nicht bereit")
            return
        _who(connection)
        try:
            r = await fn(d, msg, (getattr(getattr(connection, "user", None), "name", "") or "Benutzer")[:40])
        except RaumFehler as err:
            connection.send_error(msg["id"], "invalid_input", str(err))
            return
        connection.send_result(msg["id"], r)
    return innen


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/raeume_get"})
@websocket_api.async_response
async def ws_raeume_get(hass: HomeAssistant, connection, msg: dict) -> None:
    await _raum_befehl(lambda d, _m, _w: d.stand())(hass, connection, msg)


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/raeume_karten", vol.Required("raum"): str})
@websocket_api.async_response
async def ws_raeume_karten(hass: HomeAssistant, connection, msg: dict) -> None:
    await _raum_befehl(lambda d, m, _w: d.karten(m["raum"]))(hass, connection, msg)


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/raeume_tag", vol.Required("raum"): str, vol.Optional("zurueck", default=0): vol.All(int, vol.Range(min=0, max=30))})
@websocket_api.async_response
async def ws_raeume_tag(hass: HomeAssistant, connection, msg: dict) -> None:
    """„Heute im Raum“. In früheren Tagen blättern gehört zu Sponsor Max."""
    if msg["zurueck"] and not _max(hass):
        connection.send_error(msg["id"], "no_max", "In früheren Tagen blättern gehört zu Sponsor Max")
        return
    await _raum_befehl(lambda d, m, _w: d.tag(m["raum"], m["zurueck"]))(hass, connection, msg)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/raeume_belegung", vol.Optional("days", default=7): vol.All(int, vol.Range(min=1, max=30))})
@websocket_api.async_response
async def ws_raeume_belegung(hass: HomeAssistant, connection, msg: dict) -> None:
    from . import raum_belegung
    if not _max(hass):
        connection.send_error(msg["id"], "no_max", "Die Belegung gehört zu Sponsor Max")
        return
    connection.send_result(msg["id"], await raum_belegung.collect(hass, msg["days"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/raeume_daten", vol.Optional("raum", default=""): str})
@websocket_api.async_response
async def ws_raeume_daten(hass: HomeAssistant, connection, msg: dict) -> None:
    """Anlegen, Einstellen und Löschen: Vorschläge, Geräte und (mit raum) was am Raum hängt."""
    async def lesen(d, m, _w):
        return {**await d.anlegen_daten(), **({"nutzung": d.nutzung(m["raum"])} if m["raum"] else {})}
    await _raum_befehl(lesen)(hass, connection, msg)


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/raeume_act", vol.Required("act"): vol.In(["speichern", "loeschen", "zurueckholen", "zuordnen", "umzug", "einstellen", "riss"]),
    vol.Optional("raum", default=""): str, vol.Optional("ent", default=""): str, vol.Optional("daten", default={}): dict,
})
@websocket_api.async_response
async def ws_raeume_act(hass: HomeAssistant, connection, msg: dict) -> None:
    async def tun(d, m, w):
        rid, a = m["raum"], m["act"]
        if a == "speichern":
            rid = await d.speichern({**m["daten"], **({"id": rid} if rid else {})}, w)
        elif a == "loeschen":
            await d.loeschen(rid, w)
        elif a == "zurueckholen":
            await d.zurueckholen(rid)
        elif a == "zuordnen":
            await d.zuordnen(m["ent"], rid)
        elif a == "umzug":
            await d.umzug_antwort(m["daten"])
        elif a == "riss":
            await d.riss(rid, m["daten"].get("riss"))
        else:
            await d.einstellen(m["daten"])
            from . import raum_sensoren
            raum_sensoren.poke(hass)
        return {"raum": rid, "stand": await d.stand()}
    await _raum_befehl(tun)(hass, connection, msg)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/raeume_plan", vol.Optional("art", default="svg"): vol.In(["svg", "json"])})
@websocket_api.async_response
async def ws_raeume_plan(hass: HomeAssistant, connection, msg: dict) -> None:
    """Der gesicherte frühere Grundriss als Bild oder Datei."""
    async def lesen(d, m, _w):
        import pathlib
        n = pathlib.Path(d.d["sicherung"]).name
        f = pathlib.Path(hass.config.path("strom_waerme_sicherung")) / f"{n}.{m['art']}"
        try:
            return {"name": f.name, "inhalt": await hass.async_add_executor_job(lambda: f.read_text(encoding="utf-8")) if n else ""}
        except OSError:
            return {"name": "", "inhalt": ""}
    await _raum_befehl(lesen)(hass, connection, msg)


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/sf_get"})
@websocket_api.async_response
async def ws_sf_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _sf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/sf_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_sf_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _sf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_set(msg["cfg"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/sf_test"})
@websocket_api.async_response
async def ws_sf_test(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _sf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_test())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/sf_tested", vol.Optional("ent"): str, vol.Optional("bat"): bool})
@websocket_api.async_response
async def ws_sf_tested(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _sf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_mark_tested(str(msg.get("ent") or "")[:80], bool(msg.get("bat"))))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/sf_press", vol.Required("ent"): str})
@websocket_api.async_response
async def ws_sf_press(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _sf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_press_test(msg["ent"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/sf_ack", vol.Optional("ent"): str, vol.Optional("why"): str})
@websocket_api.async_response
async def ws_sf_ack(hass: HomeAssistant, connection, msg: dict) -> None:
    """„Verstanden“ darf auch das Wandtablet ohne Admin-Rechte drücken."""
    mgr = _sf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_ack(str(msg.get("ent") or "")[:80], str(msg.get("why") or "")[:30], "Panel"))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/sf_selftest"})
@websocket_api.async_response
async def ws_sf_selftest(hass: HomeAssistant, connection, msg: dict) -> None:
    """Wochen-Selbsttest sofort (Knopf „Jetzt prüfen“)."""
    mgr = _sf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_selftest())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/sf_pause", vol.Required("ent"): str, vol.Optional("days"): int})
@websocket_api.async_response
async def ws_sf_pause(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _sf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_pause(msg["ent"][:80], int(msg.get("days") or 0)))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/sf_resume", vol.Required("ent"): str, vol.Optional("warn"): bool})
@websocket_api.async_response
async def ws_sf_resume(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _sf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_resume(msg["ent"][:80], bool(msg.get("warn"))))


def _tm(hass: HomeAssistant, connection, msg: dict):
    mgr = hass.data.get(DOMAIN, {}).get("tablet")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Tablet-Modus ist noch nicht bereit")
    return mgr


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tm_get"})
@websocket_api.async_response
async def ws_tm_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _tm(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], mgr.snapshot())


@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/tm_hello", vol.Required("tid"): str,
    vol.Optional("name"): str, vol.Optional("kind"): str, vol.Optional("size"): str,
})
@websocket_api.async_response
async def ws_tm_hello(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _tm(hass, connection, msg)
    if mgr is not None:
        r = mgr.hello(msg["tid"], msg.get("name", ""), msg.get("kind", ""), msg.get("size", ""))
        r.update(mgr.snapshot())
        connection.send_result(msg["id"], r)


def _tm_allowed(mgr, connection, msg: dict) -> bool:
    """Änderungen an einem Tablet mit PIN: Administrator oder richtige PIN."""
    t = mgr.tablets.get(msg["tid"])
    if t is None:
        return False
    if not t["pin"] or (connection.user and connection.user.is_admin):
        return True
    return bool(mgr.verify(msg["tid"], msg.get("pin", ""))["ok"])


@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/tm_set", vol.Required("tid"): str, vol.Required("cfg"): dict,
    vol.Optional("name"): str, vol.Optional("pin"): str,
})
@websocket_api.async_response
async def ws_tm_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _tm(hass, connection, msg)
    if mgr is None:
        return
    if not _tm_allowed(mgr, connection, msg):
        connection.send_error(msg["id"], "denied", "PIN falsch oder Tablet unbekannt")
        return
    if "name" in msg:
        mgr.set_name(msg["tid"], msg["name"])
    mgr.set_cfg(msg["tid"], msg["cfg"])
    connection.send_result(msg["id"], mgr.snapshot())


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tm_test", vol.Required("tid"): str, vol.Optional("pin"): str})
@websocket_api.async_response
async def ws_tm_test(hass: HomeAssistant, connection, msg: dict) -> None:
    """Display-Schalter des Tablets kurz aus- und wieder einschalten (wie tm_set: nur mit PIN, wenn eine gesetzt ist)."""
    mgr = _tm(hass, connection, msg)
    if mgr is None:
        return
    if not _tm_allowed(mgr, connection, msg):
        connection.send_error(msg["id"], "denied", "PIN falsch oder Tablet unbekannt")
        return
    connection.send_result(msg["id"], await mgr.async_test(msg["tid"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tm_check", vol.Required("tid"): str, vol.Required("pin"): str})
@websocket_api.async_response
async def ws_tm_check(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _tm(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], mgr.verify(msg["tid"], msg["pin"]))


@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/tm_pin", vol.Required("tid"): str, vol.Required("pin"): str, vol.Optional("old"): str,
})
@websocket_api.async_response
async def ws_tm_pin(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _tm(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], mgr.set_pin(msg["tid"], msg["pin"], msg.get("old"), False))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tm_reset", vol.Required("tid"): str})
@websocket_api.async_response
async def ws_tm_reset(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _tm(hass, connection, msg)
    if mgr is not None:
        mgr.reset_pin(msg["tid"])
        connection.send_result(msg["id"], mgr.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tm_del", vol.Required("tid"): str})
@websocket_api.async_response
async def ws_tm_del(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _tm(hass, connection, msg)
    if mgr is not None:
        mgr.remove(msg["tid"])
        connection.send_result(msg["id"], mgr.snapshot())


def _spn(hass: HomeAssistant, connection, msg: dict):
    mgr = hass.data.get(DOMAIN, {}).get("sponsor")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Sponsor-Bereich ist noch nicht bereit")
    return mgr


def _is_admin(connection) -> bool:
    return bool(connection.user and connection.user.is_admin)


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/spn_get"})
@websocket_api.async_response
async def ws_spn_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _spn(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], mgr.snapshot(_is_admin(connection)))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/lounge_get"})
@websocket_api.async_response
async def ws_lounge_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Sponsor-Lounge 2.0 (L2): Extras-Register mit Stufe, Kanal und aktuellen Werten (für alle lesbar, schreiben nur über settings_patch)."""
    kern = hass.data.get(DOMAIN, {}).get("kern")
    if kern is None:
        connection.send_error(msg["id"], "not_ready", "Kern ist noch nicht bereit")
        return
    connection.send_result(msg["id"], kern.lounge_get())


def _bilder(hass: HomeAssistant, connection, msg: dict):
    """Meine Bilder gehören zum Sponsoring (Sponsor oder Max, der Entwickler-Zugang zählt als Max)."""
    kern = hass.data.get(DOMAIN, {}).get("kern")
    mgr = hass.data.get(DOMAIN, {}).get("bilder")
    if kern is None or mgr is None:
        connection.send_error(msg["id"], "not_ready", "Meine Bilder sind noch nicht bereit")
        return None
    if not kern.stufe()[1]:
        connection.send_error(msg["id"], "no_sponsor", "Meine Bilder gibt es mit Sponsoring")
        return None
    return mgr


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/bilder_list"})
@websocket_api.async_response
async def ws_bilder_list(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _bilder(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_liste())


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/bilder_get", vol.Required("bild"): vol.All(str, vol.Length(max=24))})
@websocket_api.async_response
async def ws_bilder_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _bilder(hass, connection, msg)
    if mgr is not None:
        data = await mgr.async_holen(msg["bild"])
        if data is None:
            connection.send_error(msg["id"], "not_found", "Bild nicht gefunden")
            return
        connection.send_result(msg["id"], {"bild": msg["bild"], "data": data})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/bilder_save", vol.Required("data"): vol.All(str, vol.Length(max=5_500_000)),
                                  vol.Optional("name", default=""): vol.All(str, vol.Length(max=80)), vol.Optional("art", default="sonstiges"): str,
                                  vol.Optional("thumb", default=""): vol.All(str, vol.Length(max=45_000))})
@websocket_api.async_response
async def ws_bilder_save(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _bilder(hass, connection, msg)
    if mgr is None:
        return
    res = await mgr.async_speichern(msg["data"], msg["name"], msg["art"], msg["thumb"])
    if res is None:
        connection.send_error(msg["id"], "invalid", "Das ist kein gültiges PNG-Bild (oder zu groß)")
        return
    connection.send_result(msg["id"], res)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/bilder_delete", vol.Required("bild"): vol.All(str, vol.Length(max=24))})
@websocket_api.async_response
async def ws_bilder_delete(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _bilder(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.async_loeschen(msg["bild"]))


def _erf(hass: HomeAssistant, connection, msg: dict):
    mgr = hass.data.get(DOMAIN, {}).get("erfolge")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Erfolge sind noch nicht bereit")
    return mgr


def _rang(hass: HomeAssistant, connection, msg: dict):
    mgr = hass.data.get(DOMAIN, {}).get("rangliste")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Die Rangliste ist noch nicht bereit")
    return mgr


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/rangliste", vol.Required("aktion"): vol.In(["get", "join", "name", "leave", "refresh", "nachweis"]),
                                  vol.Optional("name", default=""): vol.All(str, vol.Length(max=40)), vol.Optional("ja", default=False): bool})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_rangliste(hass: HomeAssistant, connection, msg: dict) -> None:
    """Rangliste der Erfolge (freiwillig): get · join (Zustimmung, Name) · name · leave (Austreten und löschen) · refresh. Nur Administratoren."""
    mgr = _rang(hass, connection, msg)
    if mgr is None:
        return
    a = msg["aktion"]
    if a == "join":
        res = await mgr.async_join(msg["name"])
    elif a == "name":
        res = await mgr.async_set_name(msg["name"])
    elif a == "leave":
        res = await mgr.async_leave()
    elif a == "refresh":
        res = await mgr.async_refresh()
    elif a == "nachweis":
        res = await mgr.async_set_proof(msg["ja"])
    else:
        res = await mgr.snapshot()
    connection.send_result(msg["id"], res)


def _wsh(hass: HomeAssistant, connection, msg: dict):
    mgr = hass.data.get(DOMAIN, {}).get("wishes")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Wünsche sind noch nicht bereit")
    return mgr


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wishes_get", vol.Optional("neu", default=False): bool, vol.Optional("cache", default=False): bool})
@websocket_api.async_response
async def ws_wishes_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Lounge 2.0 (L6): Wünsche und „Was kommt“ (Abruf beim Öffnen der Seite, höchstens alle 10 Minuten)."""
    mgr = _wsh(hass, connection, msg)
    if mgr is not None:
        if not msg["cache"]:   # cache: nur den gespeicherten Stand zeigen, nichts abrufen
            await mgr.async_fetch(msg["neu"])
        connection.send_result(msg["id"], mgr.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wishes_vote", vol.Required("wid"): vol.All(str, vol.Length(max=12)), vol.Optional("on", default=True): bool})
@websocket_api.async_response
async def ws_wishes_vote(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _wsh(hass, connection, msg)
    if mgr is not None:
        r = await mgr.vote(msg["wid"], msg["on"])
        connection.send_result(msg["id"], {**r, "stand": mgr.snapshot()})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wishes_forget"})
@websocket_api.async_response
async def ws_wishes_forget(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _wsh(hass, connection, msg)
    if mgr is not None:
        r = await mgr.forget()
        connection.send_result(msg["id"], {**r, "stand": mgr.snapshot()})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/wishes_idea", vol.Required("text"): vol.All(str, vol.Length(max=400))})
@websocket_api.async_response
async def ws_wishes_idea(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _wsh(hass, connection, msg)
    if mgr is not None:
        r = await mgr.idea(msg["text"])
        connection.send_result(msg["id"], {**r, "stand": mgr.snapshot()})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/erfolge_get", vol.Optional("besuch", default=False): bool, vol.Optional("gesehen", default=False): bool})
@websocket_api.async_response
async def ws_erfolge_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Lounge 2.0 (L4): Erfolge, Punkte und Rang (zählen auch ohne Sponsoring, Punkte aber nur mit). besuch = heute in der Lounge gewesen; gesehen = Liste der neuen leeren."""
    mgr = _erf(hass, connection, msg)
    if mgr is None:
        return
    if msg["besuch"]:
        await mgr.besuch()
    connection.send_result(msg["id"], mgr.snapshot(msg["gesehen"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/erfolge_ereignis", vol.Required("art"): vol.All(str, vol.Length(max=24))})
@websocket_api.async_response
async def ws_erfolge_ereignis(hass: HomeAssistant, connection, msg: dict) -> None:
    """Lounge 2.0 (L5): Easter-Egg-Ereignis aus der Oberfläche (nur bekannte Arten)."""
    mgr = _erf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], mgr.ereignis(msg["art"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/raetsel_kette", vol.Required("kette"): vol.In(["r2", "r3", "r4"]), vol.Required("aktion"): vol.In(["antwort", "hinweis", "start", "support", "vitrine", "farbe", "bild", "notiz"]),
                                  vol.Optional("wert", default=""): vol.All(str, vol.Length(max=24))})
@websocket_api.async_response
async def ws_raetsel_kette(hass: HomeAssistant, connection, msg: dict) -> None:
    """Lounge 2.0 (L5-Nachtrag): Rätselketten R2–R4 – Lösungen werden nur hier im Backend geprüft."""
    mgr = _erf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], mgr.kette_aktion(msg["kette"], msg["aktion"], msg["wert"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/raetsel", vol.Required("aktion"): vol.In(["mond", "siegel", "schluessel", "code", "hinweis"]),
                                  vol.Optional("wert", default=""): vol.All(str, vol.Length(max=12))})
@websocket_api.async_response
async def ws_raetsel(hass: HomeAssistant, connection, msg: dict) -> None:
    """Lounge 2.0 (L5): Rätselkette R1 – Lösungen werden nur hier im Backend geprüft."""
    mgr = _erf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], await mgr.raetsel_aktion(msg["aktion"], msg["wert"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/raetsel_fund", vol.Required("ort"): vol.In(sorted(RK.ORTE))})
@websocket_api.async_response
async def ws_raetsel_fund(hass: HomeAssistant, connection, msg: dict) -> None:
    """Rätselketten (n71): Fundstücke eines Ortes. Ohne freigegebene Kette: leere Liste."""
    mgr = _erf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], mgr.fundstuecke(msg["ort"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/raetsel_mond"})
@websocket_api.async_response
async def ws_raetsel_mond(hass: HomeAssistant, connection, msg: dict) -> None:
    """Wetter › Mond (n70): ohne gestartete Nachtwache kommt nur {"an": false}; Ziffern nur im Fenster (nachts, Mond nimmt zu)."""
    mgr = _erf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], mgr.mond_info())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/erfolge_export"})
@websocket_api.async_response
async def ws_erfolge_export(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _erf(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], mgr.export())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/erfolge_import", vol.Required("daten"): dict})
@websocket_api.async_response
async def ws_erfolge_import(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _erf(hass, connection, msg)
    if mgr is None:
        return
    fehler = await mgr.importieren(msg["daten"])
    if fehler:
        connection.send_error(msg["id"], "invalid", fehler)
        return
    connection.send_result(msg["id"], mgr.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/spn_redeem", vol.Required("key"): str})
@websocket_api.async_response
async def ws_spn_redeem(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _spn(hass, connection, msg)
    if mgr is not None:
        r = mgr.redeem(msg["key"])
        connection.send_result(msg["id"], {"result": r, **mgr.snapshot(True)})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/spn_clear"})
@websocket_api.async_response
async def ws_spn_clear(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _spn(hass, connection, msg)
    if mgr is not None:
        mgr.clear()
        connection.send_result(msg["id"], mgr.snapshot(True))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/spn_prefs", vol.Required("prefs"): dict})
@websocket_api.async_response
async def ws_spn_prefs(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _spn(hass, connection, msg)
    if mgr is not None:
        mgr.set_prefs(msg["prefs"])
        mxx = hass.data.get(DOMAIN, {}).get("mxx")
        if mxx is not None:
            mxx.sync()  # Sponsor-Max-Extras: Entitäten anlegen bzw. entfernen
        connection.send_result(msg["id"], mgr.snapshot(True))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/spn_admin_get"})
@websocket_api.async_response
async def ws_spn_admin_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _spn(hass, connection, msg)
    if mgr is None:
        return
    if not mgr.priv:
        connection.send_result(msg["id"], {"setup": True})
        return
    connection.send_result(msg["id"], mgr.admin_list())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/spn_admin_setup", vol.Required("priv"): str})
@websocket_api.async_response
async def ws_spn_admin_setup(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _spn(hass, connection, msg)
    if mgr is not None:
        ok = mgr.setup(msg["priv"])
        connection.send_result(msg["id"], {"ok": ok, **(mgr.admin_list() if ok else {"setup": True})})


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/spn_admin_act", vol.Required("act"): vol.In(["create", "extend", "upgrade", "revoke", "unrevoke", "remove", "forget", "devoff", "notifysoon"]),
    vol.Optional("stufe"): vol.In(["sponsor", "max"]), vol.Optional("sid"): str, vol.Optional("name"): str, vol.Optional("bis"): str, vol.Optional("note"): str, vol.Optional("on"): bool,
})
@websocket_api.async_response
async def ws_spn_admin_act(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _spn(hass, connection, msg)
    if mgr is None:
        return
    if not mgr.priv:
        connection.send_error(msg["id"], "no_priv", "Verwaltung ist nicht eingerichtet")
        return
    act, sid, res = msg["act"], msg.get("sid", ""), {"ok": True}
    if act == "notifysoon":
        mgr.set_notify_soon(bool(msg.get("on")))
        connection.send_result(msg["id"], {"ok": True, **mgr.admin_list()})
        return
    if act == "devoff":  # Entwickler-Zugang zum Testen aus- oder wieder einschalten
        mgr.set_dev_off(bool(msg.get("on")))
        connection.send_result(msg["id"], {"ok": True, **mgr.snapshot(True)})
        return
    if act == "create":
        res = mgr.create(msg.get("name", ""), msg.get("bis", ""), msg.get("note", ""), msg.get("stufe", "sponsor"))
    elif act == "extend":
        res = mgr.extend(sid)
    elif act == "upgrade":
        res = mgr.upgrade(sid)
    elif act == "revoke":
        res = {"ok": mgr.revoke(sid, True)}
    elif act == "unrevoke":
        res = {"ok": mgr.revoke(sid, False)}
    elif act == "remove":
        res = {"ok": mgr.remove(sid)}
    elif act == "forget":
        mgr.forget_priv()
        connection.send_result(msg["id"], {"ok": True, "setup": True})
        return
    connection.send_result(msg["id"], {**res, **mgr.admin_list()})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/spn_gh", vol.Required("act"): vol.In(["start", "cancel", "check", "logout"])})
@websocket_api.async_response
async def ws_spn_gh(hass: HomeAssistant, connection, msg: dict) -> None:
    """Freischaltung über GitHub: Anmeldung per Gerätecode starten/abbrechen, jetzt prüfen, abmelden."""
    mgr = _spn(hass, connection, msg)
    if mgr is None:
        return
    act, res = msg["act"], {"ok": True}
    if act == "start":
        res = await mgr.gh.async_start()
    elif act == "cancel":
        mgr.gh.cancel()
    elif act == "check":
        res = await mgr.gh.async_check()
    elif act == "logout":
        mgr.gh.logout()
    connection.send_result(msg["id"], {"result": res, **mgr.snapshot(True)})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/lf_get"})
@websocket_api.async_response
async def ws_lf_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("entfeuchter")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Luftentfeuchter ist noch nicht bereit")
        return
    connection.send_result(msg["id"], mgr.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/lf_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_lf_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("entfeuchter")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Luftentfeuchter ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await mgr.async_set(msg["cfg"]))


# Standort setzen, heute aus/an und „Tank geleert“ darf jeder im Haushalt (tägliche Bedienung)
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/lf_cmd", vol.Required("cmd"): vol.In(["loc", "off_today", "on_today", "tank_empty", "filter_reset", "ask_test", "jetzt", "jetzt_aus"]), vol.Optional("arg", default=""): str, vol.Optional("dev", default=""): str})
@websocket_api.async_response
async def ws_lf_cmd(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = hass.data.get(DOMAIN, {}).get("entfeuchter")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Luftentfeuchter ist noch nicht bereit")
        return
    try:
        res = await mgr.async_cmd(msg["cmd"], msg.get("arg") or "", msg.get("dev") or "")
    except ValueError as err:
        connection.send_error(msg["id"], _eingabe_code(err), str(err))
        return
    connection.send_result(msg["id"], res)


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/ef_link", vol.Required("start"): str, vol.Required("end"): str})
@websocket_api.async_response
async def ws_ef_link(hass: HomeAssistant, connection, msg: dict) -> None:
    """Modul 19 ↔ Modul 4 und Modul 8: Tageswerte je Gerät bzw. der Wallbox für einen Zeitraum (start inkl., end exkl., JJJJ-MM-TT).

    Modul 4 liefert je Gerät Solar, Akku und Netz (kWh), Modul 8 Sonne und Netz der Ladungen. Der laufende Tag ist jeweils enthalten.
    """
    s, e = msg["start"][:10], msg["end"][:10]
    if not (re.match(r"^\d{4}-\d{2}-\d{2}$", s) and re.match(r"^\d{4}-\d{2}-\d{2}$", e)):
        connection.send_error(msg["id"], "bad_date", "Datum ungültig")
        return
    store = hass.data.get(DOMAIN, {})
    out: dict[str, Any] = {"gs": [], "wb": None}
    gs = store.get("geraete")
    if gs is not None and gs.active():
        for d in gs._cfg().get("devices") or []:
            did = d.get("id")
            sol = bat = grid = 0.0
            first = ""
            for day, row in gs.days.items():
                v = row.get(did) if isinstance(row, dict) else None
                if v is None:
                    continue
                if not first or day < first:
                    first = day
                if s <= day < e:
                    sol, bat, grid = sol + v[0], bat + v[1], grid + v[2]
            out["gs"].append({"id": did, "name": d.get("name", ""), "ent": d.get("ent", ""), "pv": round(sol, 4), "bat": round(bat, 4), "net": round(grid, 4), "first": first})
    wb = store.get("wallbox")
    if wb is not None and wb.configured():
        from .wallbox_plan import mitgebracht  # noqa: PLC0415
        days = wb._st.get("days") or {}
        pv = sum(v.get("pv", 0.0) for k, v in days.items() if s <= k < e)
        bat = sum(v.get("bat", 0.0) for k, v in days.items() if s <= k < e)
        grid = sum(v.get("grid", 0.0) for k, v in days.items() if s <= k < e) - bat
        o = wb._st.get("open")  # laufende Ladung ist schon in den Tageswerten, nicht doppelt zählen
        w = wb.cfg.get("wbx") or {}
        ents = [x for x in ((w.get("ent") or {}).get(r) for r in ("power", "energy", "total")) if x] if w.get("kind") == "ha" else []
        out["wb"] = {"pv": round(pv, 4), "bat": round(bat, 4), "net": round(grid, 4), "ents": ents, "first": min(days) if days else "", "live": bool(o),
                     "vor": mitgebracht(wb._st, s), "nach": mitgebracht(wb._st, e)}  # Ladungen über die Grenzen des Zeitraums
    connection.send_result(msg["id"], out)


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/ebuch", vol.Required("start"): str, vol.Required("end"): str, vol.Optional("res", default="hour"): vol.In(["hour", "day"])})
@websocket_api.async_response
async def ws_ebuch(hass: HomeAssistant, connection, msg: dict) -> None:
    """Haus-Energiebuch: Stunden- oder Tageswerte (Solar, Akku, Netz ins Haus, Einspeisung, Laden …) für einen Zeitraum."""
    eb = hass.data.get(DOMAIN, {}).get("ebuch")
    if eb is None:
        connection.send_result(msg["id"], {"ok": False, "first": 0, "rows": []})
        return
    connection.send_result(msg["id"], eb.query(msg["start"][:10], msg["end"][:10], msg["res"]))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/energiebuch_get", vol.Required("start"): vol.Match(r"^20\d\d-\d\d-\d\d$"), vol.Required("end"): vol.Match(r"^20\d\d-\d\d-\d\d$"), vol.Optional("ladungen", default=False): bool})
@websocket_api.async_response
async def ws_energiebuch_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Seite Energiebuch: Kosten nach Modulen für start (inkl.) bis end (exkl.)."""
    from .energiebuch_module import uebersicht  # noqa: PLC0415
    eb = hass.data.get(DOMAIN, {}).get("ebuch")
    if eb is None:
        connection.send_error(msg["id"], "not_ready", "Das Energiebuch ist noch nicht bereit")
        return
    try:
        connection.send_result(msg["id"], await uebersicht(hass, eb, msg["start"], msg["end"], bool(msg.get("ladungen"))))
    except ValueError:
        connection.send_error(msg["id"], "bad_date", "Datum ungültig")


def _eb_nutzer(connection) -> str:
    return str(getattr(getattr(connection, "user", None), "id", "") or "")


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/energiebuch_auswertung", vol.Required("start"): vol.Match(r"^20\d\d-\d\d-\d\d$"), vol.Required("end"): vol.Match(r"^20\d\d-\d\d-\d\d$"), vol.Required("je"): vol.In(["tag", "woche", "monat", "jahr", "uhrzeit"])})
@websocket_api.async_response
async def ws_energiebuch_auswertung(hass: HomeAssistant, connection, msg: dict) -> None:
    """Energiebuch, Auswertung: Werte je Abschnitt, Modul und Gerät für start (inkl.) bis end (exkl.), höchstens 800 Tage, je Monat und Jahr auch länger."""
    from .energiebuch_module import auswertung  # noqa: PLC0415
    eb = hass.data.get(DOMAIN, {}).get("ebuch")
    if eb is None:
        connection.send_error(msg["id"], "not_ready", "Das Energiebuch ist noch nicht bereit")
        return
    try:
        if not 0 < (date.fromisoformat(msg["end"]) - date.fromisoformat(msg["start"])).days <= (6000 if msg["je"] in ("monat", "jahr") else 800):
            raise ValueError
        connection.send_result(msg["id"], {**await auswertung(hass, eb, msg["start"], msg["end"], msg["je"]), "merk": eb.merk.get(_eb_nutzer(connection), [])})
    except ValueError:
        connection.send_error(msg["id"], "bad_date", "Zeitraum ungültig")


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/energiebuch_set", vol.Required("entg"): bool})
@websocket_api.async_response
async def ws_energiebuch_set(hass: HomeAssistant, connection, msg: dict) -> None:
    """Energiebuch: entgangene Einspeisevergütung für eigenen Solarstrom mitrechnen oder nicht."""
    eb = hass.data.get(DOMAIN, {}).get("ebuch")
    if eb is None:
        connection.send_error(msg["id"], "not_ready", "Das Energiebuch ist noch nicht bereit")
        return
    eb.entg = msg["entg"]
    eb._save(now=True)
    connection.send_result(msg["id"], {"entg": eb.entg})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/energiebuch_buchungen", vol.Required("start"): vol.Match(r"^20\d\d-\d\d-\d\d$"), vol.Required("end"): vol.Match(r"^20\d\d-\d\d-\d\d$")})
@websocket_api.async_response
async def ws_energiebuch_buchungen(hass: HomeAssistant, connection, msg: dict) -> None:
    """Energiebuch, Buchungen: jede Ladung, jeder Gerätelauf und jede Ausgabe für start (inkl.) bis end (exkl.)."""
    from .energiebuch_weitere import buchungen_get  # noqa: PLC0415
    eb = hass.data.get(DOMAIN, {}).get("ebuch")
    try:
        date.fromisoformat(msg["start"]), date.fromisoformat(msg["end"])
    except ValueError:
        connection.send_error(msg["id"], "bad_date", "Datum ungültig")
        return
    connection.send_result(msg["id"], buchungen_get(hass, msg["start"], msg["end"], eb.erster_tag() if eb is not None else ""))


_EB_SATZ = vol.Schema({vol.Required("name"): vol.All(str, vol.Strip, vol.Length(min=1, max=40)), **{vol.Required(k): vol.All(str, vol.Length(max=300)) for k in ("was", "von", "wann", "je", "mit")}, **{vol.Optional(k): vol.All(str, vol.Length(max=10)) for k in ("a", "b")}})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/energiebuch_merken", vol.Required("liste"): vol.All([_EB_SATZ], vol.Length(max=20))})
@websocket_api.async_response
async def ws_energiebuch_merken(hass: HomeAssistant, connection, msg: dict) -> None:
    """Gemerkte Auswertungen dieses Benutzers ersetzen. Jeder hat seine eigenen, auf allen Geräten dieselben."""
    eb = hass.data.get(DOMAIN, {}).get("ebuch")
    if eb is None:
        connection.send_error(msg["id"], "not_ready", "Das Energiebuch ist noch nicht bereit")
        return
    u = _eb_nutzer(connection)
    eb.merk.pop(u, None)
    if msg["liste"]:
        eb.merk[u] = msg["liste"]
    eb._save(now=True)
    connection.send_result(msg["id"], {"merk": msg["liste"]})


def _sup(hass: HomeAssistant, connection, msg: dict):
    sup = hass.data.get(DOMAIN, {}).get("support")
    if sup is None:
        connection.send_error(msg["id"], "not_ready", "Support ist noch nicht bereit")
    return sup


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/support",
    vol.Required("act"): vol.In(["get", "new", "reply", "close", "reopen", "poll", "read", "clear", "privacy", "diag", "opts", "img", "pushtest"]),
    vol.Optional("text"): str, vol.Optional("subject"): str, vol.Optional("cat"): str, vol.Optional("tid"): str, vol.Optional("n"): int,
    vol.Optional("diag"): bool, vol.Optional("notify"): bool, vol.Optional("url_dev"): str, vol.Optional("image"): str, vol.Optional("push"): str,
})
@websocket_api.async_response
async def ws_support(hass: HomeAssistant, connection, msg: dict) -> None:
    """Support-Tickets: Liste holen, Ticket anlegen, antworten, schließen, Antworten abholen, gelesen, Datenschutz, alles löschen."""
    sup = _sup(hass, connection, msg)
    if sup is None:
        return
    act, res = msg["act"], {"ok": True}
    tid = msg.get("tid", "")
    if act == "new":
        res = await sup.async_new(msg.get("subject", ""), msg.get("cat", "frage"), msg.get("text", ""), bool(msg.get("diag")), msg.get("image", ""))
    elif act == "reply":
        res = await sup.async_reply(tid, msg.get("text", ""), msg.get("image", ""))
    elif act in ("close", "reopen"):
        res = await sup.async_close(tid, reopen=act == "reopen")
    elif act == "poll":
        res = await sup.async_poll(opened=True)
    elif act == "read":
        sup.mark_read(tid)
    elif act == "clear":
        res = await sup.async_clear()
    elif act == "privacy":
        sup.accept_privacy()
    elif act == "diag":
        res = {"ok": True, "diag": sup.diagnose()}
    elif act == "opts":
        sup.set_opts(msg.get("notify"), msg.get("url_dev"), msg.get("push"))
    elif act == "img":  # einzelnes Bild nachladen (nicht in der Liste, damit sie klein bleibt)
        connection.send_result(msg["id"], {"ok": True, "tid": tid, "n": msg.get("n", 0), "img": await sup.async_img(tid, int(msg.get("n", 0)))})
        return
    elif act == "pushtest":
        res = {"ok": await sup.async_push("Strom & Wärme · Support", "So sieht eine neue Antwort auf dein Ticket aus.")}
    connection.send_result(msg["id"], {**sup.snapshot(), **res})


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/fehlercheck",
    vol.Required("act"): vol.In(["katalog", "pruefen", "bericht", "senden"]),
    vol.Optional("modul", default=""): str, vol.Optional("gruppe", default=""): str, vol.Optional("kennung", default=""): str, vol.Optional("ort", default=""): str,
    vol.Optional("wann", default="jetzt"): str, vol.Optional("um"): vol.Any(None, vol.Coerce(float)), vol.Optional("erwartet", default=""): str, vol.Optional("davor", default=""): str,
    vol.Optional("panel"): dict, vol.Optional("nr", default=""): str, vol.Optional("echt", default=False): bool, vol.Optional("zusatz", default=""): str,
    vol.Optional("tid", default=""): str, vol.Optional("image", default=""): str,
})
@websocket_api.async_response
async def ws_fehlercheck(hass: HomeAssistant, connection, msg: dict) -> None:
    """next2 N17: Fehler-Check – Katalog, Prüfen, Bericht ansehen, als Ticket senden. Liest nur."""
    fc = hass.data.get(DOMAIN, {}).get("fehlercheck")
    if fc is None:
        connection.send_error(msg["id"], "not_ready", "Der Fehler-Check ist noch nicht bereit")
        return
    act = msg["act"]
    try:
        if act == "katalog":
            res = fc.katalog()
        elif act == "pruefen":
            res = await fc.pruefen(msg["modul"], msg["gruppe"], msg["kennung"], msg["ort"], msg["wann"], msg.get("um"), msg["erwartet"], msg["davor"], msg.get("panel"))
        elif act == "bericht":
            b = fc.bericht(msg["nr"], msg["echt"])
            res = {"bericht": b, "text": fc.text(b)}
        else:
            res = await fc.senden(msg["nr"], msg["echt"], msg["zusatz"], msg["tid"], msg["image"])
    except KeyError:
        connection.send_error(msg["id"], "weg", "Dieser Bericht ist nicht mehr da. Bitte noch einmal prüfen.")
        return
    connection.send_result(msg["id"], res)


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/stats",
    vol.Required("act"): vol.In(["get", "answer", "reset", "send", "forget", "opts"]),
    vol.Optional("on"): bool, vol.Optional("url_dev"): str,
})
@websocket_api.async_response
async def ws_stats(hass: HomeAssistant, connection, msg: dict) -> None:
    """Versions-Statistik: Stand holen, Zustimmung geben/zurücknehmen, Kennung erneuern, jetzt senden, Daten löschen."""
    sts = hass.data.get(DOMAIN, {}).get("stats")
    if sts is None:
        connection.send_error(msg["id"], "not_ready", "Statistik ist noch nicht bereit")
        return
    act, res = msg["act"], {}
    if act == "answer":
        await sts.async_answer(bool(msg.get("on")))
    elif act == "reset":
        await sts.async_reset_id()
    elif act == "send":
        res = {"sent": await sts.async_send()}
    elif act == "forget":
        res = await sts.async_forget()
    elif act == "opts":
        sts.set_dev(msg.get("url_dev"))
    connection.send_result(msg["id"], {**(await sts.snapshot()), **res})


# ------------------------------------------------------------ Umfragen
@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/surveys",
    vol.Required("act"): vol.In(["get", "refresh", "opts", "code", "shown", "later", "never", "answer", "send", "withdraw", "forget", "img"]),
    vol.Optional("sid"): vol.All(str, vol.Match(r"^[0-9a-f]{12}$")), vol.Optional("iid"): vol.All(str, vol.Match(r"^[0-9a-f]{12}$")),
    vol.Optional("answers"): dict, vol.Optional("on"): bool, vol.Optional("popup"): bool, vol.Optional("code"): vol.All(str, vol.Length(max=20)),
})
@websocket_api.async_response
async def ws_surveys(hass: HomeAssistant, connection, msg: dict) -> None:
    """Umfragen: Stand holen, Popup/Karte merken, antworten, ändern, zurückziehen, Abruf ein- und ausschalten."""
    srv = hass.data.get(DOMAIN, {}).get("surveys")
    if srv is None:
        connection.send_error(msg["id"], "not_ready", "Umfragen sind noch nicht bereit")
        return
    act, sid, res = msg["act"], msg.get("sid", ""), {}
    if act == "img":
        connection.send_result(msg["id"], {"src": await srv.async_image(msg.get("iid", ""))})
        return
    if act == "refresh":
        res = await srv.async_refresh()
    elif act == "opts":
        await srv.async_opts(msg.get("on"), msg.get("popup"))
    elif act == "code":
        res = await srv.async_set_code(msg.get("code", ""))
    elif act == "shown":
        srv.shown(sid)
    elif act == "later":
        srv.later(sid)
    elif act == "never":
        srv.never(sid)
    elif act == "answer":
        res = await srv.async_answer(sid, msg.get("answers"))
    elif act == "send":
        res = await srv.async_send(sid)
    elif act == "withdraw":
        res = await srv.async_withdraw(sid)
    elif act == "forget":
        res = await srv.async_forget_all()
    connection.send_result(msg["id"], {**(await srv.snapshot()), **res})


# ------------------------------------------------------------ Fehler-Statistik (Build 1: lokal)
@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/err_list", vol.Optional("clear"): bool, vol.Optional("fp"): vol.All(str, vol.Length(max=12))})
@websocket_api.async_response
async def ws_err_list(hass: HomeAssistant, connection, msg: dict) -> None:
    """Fehlerprotokoll ansehen oder löschen (ganz oder einen Eintrag über fp)."""
    fhs = hass.data.get(DOMAIN, {}).get("fehler")
    if fhs is None:
        connection.send_error(msg["id"], "not_ready", "Fehlerprotokoll ist noch nicht bereit")
        return
    connection.send_result(msg["id"], await fhs.async_clear(msg.get("fp", "")) if msg.get("clear") else fhs.snapshot())


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/err_cfg",
    vol.Required("act"): vol.In(["answer", "send", "forget", "skip", "proto", "protoview", "protodel"]),
    vol.Optional("on"): bool, vol.Optional("fp"): vol.All(str, vol.Match(r"^[0-9a-f]{12}$")),
})
@websocket_api.async_response
async def ws_err_cfg(hass: HomeAssistant, connection, msg: dict) -> None:
    """Fehlerberichte (Build 2): Zustimmung, jetzt senden, auf dem Server löschen, einzelne Fehler weglassen."""
    fhs = hass.data.get(DOMAIN, {}).get("fehler")
    if fhs is None:
        connection.send_error(msg["id"], "not_ready", "Fehlerprotokoll ist noch nicht bereit")
        return
    act = msg["act"]
    if act == "answer":
        res = await fhs.async_answer(bool(msg.get("on")))
    elif act == "send":
        r = await fhs.async_send(force=True)
        res = {**fhs.snapshot(), "send": r}
    elif act == "forget":
        res = await fhs.async_forget()
    elif act == "proto":   # Build 15: vollständiges Tagesprotokoll ein/aus
        res = await fhs.async_proto(bool(msg.get("on")))
    elif act == "protoview":
        res = {**fhs.snapshot(), "view": fhs.proto_view()}
    elif act == "protodel":
        res = await fhs.async_proto_delete()
    else:
        if not msg.get("fp"):
            connection.send_error(msg["id"], "invalid_format", "fp fehlt")
            return
        res = await fhs.async_skip(msg["fp"], bool(msg.get("on", True)))
    connection.send_result(msg["id"], res)


@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/err_report",
    vol.Required("src"): vol.In(["befehl", "oberflaeche"]),
    vol.Required("kind"): vol.All(str, vol.Length(max=60)),
    vol.Optional("where", default=""): vol.All(str, vol.Length(max=120)),
    vol.Optional("msg", default=""): vol.All(str, vol.Length(max=600)),
    vol.Optional("cmd", default=""): vol.All(str, vol.Length(max=80)),
    vol.Optional("dev", default=""): vol.In(["", "handy", "tablet", "pc", "app"]),
    vol.Optional("fe", default=""): vol.All(str, vol.Length(max=20)),
})
@websocket_api.async_response
async def ws_err_report(hass: HomeAssistant, connection, msg: dict) -> None:
    """Fehler aus der Oberfläche melden (fehlgeschlagener Befehl, Anzeigefehler). Bleibt lokal.

    fe = Version der Oberfläche. Fehlt sie oder passt sie nicht zur installierten Version, läuft im Browser noch eine alte Seite
    (nach einem Update nicht neu geladen). Deren Fehler sind meist längst behoben und werden nicht eingetragen."""
    fhs = hass.data.get(DOMAIN, {}).get("fehler")
    if fhs is None:
        connection.send_result(msg["id"], {"ok": False})
        return
    stale = fhs.stale(msg["fe"])
    ok = False if stale else fhs.report(msg["src"], msg["kind"], msg["where"], msg["msg"], cmd=msg["cmd"], dev=msg["dev"])
    connection.send_result(msg["id"], {"ok": ok, "stale": stale})


@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/mess",
    vol.Required("dev"): vol.In(["pc", "tablet", "handy"]),
    vol.Required("laden"): vol.Coerce(float), vol.Required("neu_alt"): vol.Coerce(float),
    vol.Required("neu_n2"): vol.Coerce(float), vol.Required("fehler"): vol.Coerce(int),
})
@callback
def ws_mess(hass: HomeAssistant, connection, msg: dict) -> None:
    """next2 N1.6: Messpunkte der Oberfläche (erstes Bild, Neuaufbauten pro Minute, Fehler) für die Versions-Statistik."""
    sts = hass.data.get(DOMAIN, {}).get("stats")
    ok = bool(sts is not None and sts.messung(msg["dev"], msg))
    connection.send_result(msg["id"], {"ok": ok})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/ver"})
@websocket_api.async_response
async def ws_ver(hass: HomeAssistant, connection, msg: dict) -> None:
    """Installierte Version – die Oberfläche prüft damit nach einem Neustart, ob sie neu geladen werden muss."""
    connection.send_result(msg["id"], {"version": await _version(hass)})


# ------------------------------------------------------------ Weihnachts-Theme (Build 1)
def _sz(hass: HomeAssistant, connection, msg: dict):
    mgr = hass.data.get(DOMAIN, {}).get("saison")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Saison ist noch nicht bereit")
    return mgr


def _sz_dev(hass: HomeAssistant, connection) -> bool:
    """Entwickler-Zugang: Administrator und privater Schlüssel im Sponsor-Bereich eingetragen."""
    spn = hass.data.get(DOMAIN, {}).get("sponsor")
    return bool(connection.user and connection.user.is_admin and spn is not None and getattr(spn, "priv", ""))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/saison_get"})
@websocket_api.async_response
async def ws_saison_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _sz(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], mgr.snapshot(_sz_dev(hass, connection)))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/saison_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_saison_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _sz(hass, connection, msg)
    if mgr is not None:
        mgr.set_cfg(msg["cfg"])
        connection.send_result(msg["id"], mgr.snapshot(_sz_dev(hass, connection)))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/saison_sim", vol.Required("act"): vol.In(["on", "off"]),
                                  vol.Optional("at"): str, vol.Optional("minutes"): int})
@websocket_api.async_response
async def ws_saison_sim(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _sz(hass, connection, msg)
    if mgr is None:
        return
    if not _sz_dev(hass, connection):
        connection.send_error(msg["id"], "no_dev", "Nur mit Entwickler-Zugang")
        return
    if msg["act"] == "off":
        mgr.stop_sim()
    elif not mgr.set_sim(msg.get("at", ""), msg.get("minutes", 60)):
        connection.send_error(msg["id"], "bad_date", "Ungültiges Datum")
        return
    connection.send_result(msg["id"], mgr.snapshot(True))


# ------------------------------------------------------------ Adventskalender (Build 2)
def _adv(hass: HomeAssistant, connection, msg: dict):
    mgr = hass.data.get(DOMAIN, {}).get("advent")
    if mgr is None:
        connection.send_error(msg["id"], "not_ready", "Adventskalender ist noch nicht bereit")
    return mgr


def _adv_uid(connection) -> str | None:
    return connection.user.id if connection.user else None


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/advent_get"})
@websocket_api.async_response
async def ws_advent_get(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _adv(hass, connection, msg)
    if mgr is not None:
        connection.send_result(msg["id"], mgr.snapshot(_adv_uid(connection), _sz_dev(hass, connection)))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/advent_open", vol.Required("tag"): int})
@websocket_api.async_response
async def ws_advent_open(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _adv(hass, connection, msg)
    if mgr is None:
        return
    res = mgr.open(msg["tag"], _adv_uid(connection), connection.user.name if connection.user else "")
    connection.send_result(msg["id"], {**res, "kal": mgr.snapshot(_adv_uid(connection), _sz_dev(hass, connection))})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/advent_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_advent_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _adv(hass, connection, msg)
    if mgr is not None:
        mgr.set_cfg(msg["cfg"])
        connection.send_result(msg["id"], mgr.snapshot(_adv_uid(connection), _sz_dev(hass, connection)))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/advent_reset"})
@websocket_api.async_response
async def ws_advent_reset(hass: HomeAssistant, connection, msg: dict) -> None:
    mgr = _adv(hass, connection, msg)
    if mgr is None:
        return
    if not _sz_dev(hass, connection):
        connection.send_error(msg["id"], "no_dev", "Nur mit Entwickler-Zugang")
        return
    mgr.reset()
    connection.send_result(msg["id"], mgr.snapshot(_adv_uid(connection), True))


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/advent_key", vol.Required("act"): vol.In(["aktivieren", "danke"]), vol.Optional("key"): str})
@websocket_api.async_response
async def ws_advent_key(hass: HomeAssistant, connection, msg: dict) -> None:
    """Tagesschlüssel einlösen (jeder Nutzer, gilt für die ganze Installation) oder den Danke-Hinweis schließen."""
    mgr = _adv(hass, connection, msg)
    if mgr is None:
        return
    res = {"ok": True}
    if msg["act"] == "aktivieren":
        res = mgr.aktivieren(str(msg.get("key") or "")[:60], _sz_dev(hass, connection))
    else:
        mgr.danke()
    connection.send_result(msg["id"], {**res, "kal": mgr.snapshot(_adv_uid(connection), _sz_dev(hass, connection))})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/advent_sign"})
@websocket_api.async_response
async def ws_advent_sign(hass: HomeAssistant, connection, msg: dict) -> None:
    """Nur Entwickler: die vier Tages-Codes des Jahres mit dem privaten Schlüssel signieren (für advent_codes.json)."""
    mgr, spn = _adv(hass, connection, msg), hass.data.get(DOMAIN, {}).get("sponsor")
    if mgr is None:
        return
    if not (_sz_dev(hass, connection) and spn is not None):
        connection.send_error(msg["id"], "no_dev", "Nur mit Entwickler-Zugang")
        return
    connection.send_result(msg["id"], mgr.signieren(spn.priv))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/heizer_restore", vol.Required("hid"): str, vol.Optional("room"): str})
@websocket_api.async_response
async def ws_heizer_restore(hass: HomeAssistant, connection, msg: dict) -> None:
    await _heizer_do(hass, connection, msg, lambda m: m.async_restore(msg["hid"], msg.get("room")))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/heizer_purge", vol.Required("hid"): str})
@websocket_api.async_response
async def ws_heizer_purge(hass: HomeAssistant, connection, msg: dict) -> None:
    await _heizer_do(hass, connection, msg, lambda m: m.async_purge(msg["hid"]))


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "fenster_heizung/heizer_test", vol.Required("entity"): str, vol.Optional("seconds", default=30): int,
})
@websocket_api.async_response
async def ws_heizer_test(hass: HomeAssistant, connection, msg: dict) -> None:
    await _heizer_do(hass, connection, msg, lambda m: m.async_test(msg["entity"], msg["seconds"]))


# ---------------------------------------------------------------- Sponsor-Max-Extras (2026.11.4.4b4)
def _mxx(hass: HomeAssistant, connection, msg: dict):
    mm = hass.data.get(DOMAIN, {}).get("mxx")
    if mm is None:
        connection.send_error(msg["id"], "not_ready", "Die Sponsor-Max-Extras sind noch nicht bereit")
    return mm


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mx_get", vol.Optional("scope", default="month"): vol.In(["day", "week", "month", "season"])})
@websocket_api.async_response
async def ws_mx_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Wohnklima-Zeugnis, Heizkosten je Raum und Wand-Tablet-Einstellungen (Werte nur, wenn Sponsor Max und Extra an)."""
    mm = _mxx(hass, connection, msg)
    if mm is not None:
        connection.send_result(msg["id"], mm.snapshot(bool(connection.user and connection.user.is_admin), msg["scope"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mx_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_mx_set(hass: HomeAssistant, connection, msg: dict) -> None:
    mm = _mxx(hass, connection, msg)
    if mm is not None:
        if not mm.is_max():
            connection.send_error(msg["id"], "not_max", "Nur mit Sponsor Max")
            return
        connection.send_result(msg["id"], {"cfg": mm.set_cfg(msg["cfg"])})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mx_run", vol.Required("kind"): vol.In(["week", "month"])})
@websocket_api.async_response
async def ws_mx_run(hass: HomeAssistant, connection, msg: dict) -> None:
    """Zeugnis jetzt auslösen (Ereignis, Push) – für das Testlabor."""
    mm = _mxx(hass, connection, msg)
    if mm is not None:
        if not mm.on("wk"):
            connection.send_error(msg["id"], "off", "Wohnklima-Zeugnis ist aus")
            return
        connection.send_result(msg["id"], await mm.async_report(msg["kind"], force=True))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mx_demo"})
@websocket_api.async_response
async def ws_mx_demo(hass: HomeAssistant, connection, msg: dict) -> None:
    """Testlabor (nur Entwickler-Zugang): 35 Tage Beispielwerte für Zeugnis und Heizkosten."""
    mm = _mxx(hass, connection, msg)
    if mm is None:
        return
    sm = hass.data.get(DOMAIN, {}).get("sponsor")
    if sm is None or sm.snapshot().get("state") != "dev":
        connection.send_error(msg["id"], "dev_only", "Nur mit Entwickler-Zugang")
        return
    connection.send_result(msg["id"], {"rooms": mm.demo()})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mx_tb_set", vol.Required("tid"): str, vol.Required("cfg"): dict, vol.Optional("pin"): str})
@websocket_api.async_response
async def ws_mx_tb_set(hass: HomeAssistant, connection, msg: dict) -> None:
    """Wand-Tablet-Extras eines Tablets speichern – wie die Tablet-Einstellungen: Administrator oder PIN des Tablets."""
    mm, tm = _mxx(hass, connection, msg), hass.data.get(DOMAIN, {}).get("tablet")
    if mm is None:
        return
    if tm is None or not _tm_allowed(tm, connection, msg):
        connection.send_error(msg["id"], "denied", "PIN falsch oder Tablet unbekannt")
        return
    if not mm.is_max():
        connection.send_error(msg["id"], "not_max", "Nur mit Sponsor Max")
        return
    connection.send_result(msg["id"], {"cfg": mm.set_cfg({"tb": {msg["tid"]: msg["cfg"]}})})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/mx_tb", vol.Required("tid"): str, vol.Required("state"): str})
@websocket_api.async_response
async def ws_mx_tb(hass: HomeAssistant, connection, msg: dict) -> None:
    """Wand-Tablet meldet seinen Zustand (wach, ruhe, nacht, schlafen, alarm)."""
    mm = _mxx(hass, connection, msg)
    if mm is not None:
        ok = mm.on("tb") and mm.tb_set_state(msg["tid"], msg["state"])
        connection.send_result(msg["id"], {"ok": ok, "wake": mm.wake_ts.get(msg["tid"], 0)})


# --- Tikko im Tablet-Modus (Familien-Aufgaben am Wandtablet) ---
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tikko_get"})
@websocket_api.async_response
async def ws_tikko_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """Einstellungen von Tikko (ohne Schlüssel). Das Tablet braucht sie, um das Symbol zu zeigen."""
    m = hass.data.get(DOMAIN, {}).get("tikko")
    connection.send_result(msg["id"], {"cfg": m.public() if m is not None else None})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tikko_set", vol.Required("cfg"): dict})
@websocket_api.async_response
async def ws_tikko_set(hass: HomeAssistant, connection, msg: dict) -> None:
    from .tikko_logic import TikkoFehler
    m = hass.data.get(DOMAIN, {}).get("tikko")
    if m is None:
        connection.send_result(msg["id"], {"ok": False, "msg": "Nicht bereit"})
        return
    try:
        connection.send_result(msg["id"], {"ok": True, "cfg": m.set(msg["cfg"])})
    except TikkoFehler as e:
        connection.send_result(msg["id"], {"ok": False, "msg": str(e)})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tikko_test", vol.Optional("cfg"): dict})
@websocket_api.async_response
async def ws_tikko_test(hass: HomeAssistant, connection, msg: dict) -> None:
    m = hass.data.get(DOMAIN, {}).get("tikko")
    connection.send_result(msg["id"], await m.test(msg.get("cfg")) if m is not None else {"ok": False, "msg": "Nicht bereit"})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tikko_do", vol.Required("tun"): str, vol.Optional("d"): dict})
@websocket_api.async_response
async def ws_tikko_do(hass: HomeAssistant, connection, msg: dict) -> None:
    """Das Wandtablet fragt Tikko. PIN, Rechte und Abmeldezeit prüft Tikko selbst."""
    m = hass.data.get(DOMAIN, {}).get("tikko")
    connection.send_result(msg["id"], await m.do(msg["tun"], msg.get("d")) if m is not None else {"ok": False, "msg": "Nicht bereit", "code": 0})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/tikko_bild", vol.Required("codes"): list})
@websocket_api.async_response
async def ws_tikko_bild(hass: HomeAssistant, connection, msg: dict) -> None:
    """3D-Symbole für das Tikko-Tablet (Data-URLs). Tikko selbst bleibt hinter dem Backend."""
    m = hass.data.get(DOMAIN, {}).get("tikko")
    connection.send_result(msg["id"], {"bilder": await m.bilder(msg["codes"]) if m is not None else {}})


def async_register_api(hass: HomeAssistant) -> None:
    for command in (
        ws_get_state, ws_set_layout, ws_haus_get, ws_haus_set, ws_log_get, ws_log_undo, ws_mw_get, ws_set_plan, ws_set_presence, ws_get_options, ws_raumregeln_get, ws_raumregeln_set, ws_set_options, ws_heizer_get, ws_heizer_add, ws_heizer_update, ws_heizer_cmd, ws_heizer_remove, ws_heizer_restore, ws_heizer_purge, ws_heizer_test,
        ws_lounge_get, ws_erfolge_get, ws_wishes_get, ws_wishes_vote, ws_wishes_idea, ws_wishes_forget, ws_erfolge_ereignis, ws_raetsel, ws_raetsel_mond, ws_raetsel_fund, ws_raetsel_kette, ws_erfolge_export, ws_erfolge_import, ws_rangliste, ws_bilder_list, ws_bilder_get, ws_bilder_save, ws_bilder_delete, ws_get_general, ws_set_general, ws_get_update, ws_beta_gate, ws_settings_get, ws_settings_patch, ws_get_learning, ws_restore,
        ws_get_diag, ws_clear_diag, ws_get_modules, ws_bak_list, ws_bak_restore, ws_ebk_get, ws_ebk_set, ws_ebk_test, ws_ebk_run, ws_gs_get, ws_gs_runs, ws_gs_remind, ws_brief_get, ws_brief_set, ws_brief_test, ws_set_modules, ws_set_wasser, ws_wasser_cmd,
        ws_err_list, ws_err_cfg, ws_err_report, ws_ver, ws_mess, ws_wb_get, ws_wb_set, ws_away_get, ws_away_set, ws_wb_test, ws_wb_keba_test, ws_wb_scan, ws_wb_ha_test, ws_wb_est, ws_wb_odo, ws_wb_odo_hist, ws_wb_who, ws_wb_session, ws_wb_import, ws_wb_sessions, ws_wb_assign, ws_preise, ws_wb_quick, ws_wb_once, ws_plan_heute, ws_eb_tage, ws_wb_stats, ws_wb_forecast, ws_tb_get, ws_tb_test, ws_tb_set, ws_oc_get, ws_oc_test, ws_oc_set, ws_wx_get, ws_wx_set, ws_wx_test, ws_wx_ack, ws_wx_pause, ws_wx_close, ws_wx_vor, ws_tarif_get, ws_tarif_set, ws_tarif_sub, ws_tarif_remind, ws_tarif_test, ws_tarif_check,
        ws_wt_get, ws_wt_save, ws_wt_act, ws_wt_vor, ws_wt_quelle, ws_wt_mel, ws_wt_gar, ws_wt_gar_addr, ws_saison_get, ws_saison_set, ws_saison_sim, ws_advent_get, ws_advent_open, ws_advent_set, ws_advent_reset, ws_advent_key, ws_advent_sign, ws_raeume_get, ws_raeume_karten, ws_raeume_tag, ws_raeume_belegung, ws_raeume_daten, ws_raeume_act, ws_raeume_plan, ws_sf_get, ws_sf_set, ws_sf_test, ws_sf_tested, ws_sf_press, ws_sf_ack, ws_sf_pause, ws_sf_resume, ws_sf_selftest, ws_sp_get, ws_sp_set, ws_labs_get, ws_mu_get, ws_mu_set, ws_mu_act, ws_mu_test, ws_abo, ws_tg_get, ws_tg_set, ws_tg_act, ws_tg_quick_set, ws_tg_quick, ws_ef_get, ws_ef_set, ws_ef_live,
        ws_tm_get, ws_tm_hello, ws_tm_set, ws_tm_test, ws_tm_check, ws_tm_pin, ws_tm_reset, ws_tm_del, ws_lf_get, ws_lf_set, ws_lf_cmd,
        ws_mess_rescue_get, ws_mess_rescue, ws_mess_rescue_ignore, ws_coach_get, ws_report_get, ws_wa_get, ws_wa_set, ws_ap_get, ws_ap_act, ws_spn_get, ws_spn_redeem, ws_spn_clear, ws_spn_prefs, ws_spn_admin_get, ws_spn_admin_setup, ws_spn_admin_act, ws_spn_gh, ws_support, ws_fehlercheck, ws_stats, ws_surveys, ws_ef_link, ws_ebuch, ws_energiebuch_get, ws_energiebuch_auswertung, ws_energiebuch_merken, ws_energiebuch_buchungen, ws_energiebuch_set,
        ws_mx_get, ws_mx_set, ws_mx_run, ws_mx_demo, ws_mx_tb, ws_mx_tb_set,
        ws_garten_get, ws_garten_save, ws_garten_reset, ws_n2_user_get, ws_n2_user_set,
        ws_protokoll_get, ws_protokoll_zurueck, ws_protokoll_immer, ws_saetze_get, ws_saetze_set, ws_saetze_zurueck, ws_regeln_get, ws_profil_get, ws_profil_set, ws_hausplan_get, ws_hausplan_act, ws_batterie_get, ws_batterie_act, ws_beschattung_get, ws_beschattung_act,
        ws_restore_teil, ws_backup_datei, ws_bereit,
        ws_tikko_get, ws_tikko_set, ws_tikko_test, ws_tikko_do, ws_tikko_bild,
        ws_meldungen_get, ws_meldungen_act, ws_ergebnisse_get, ws_ergebnisse_act, ws_koennen_get, ws_koennen_act, ws_waerme_get,
    ):
        websocket_api.async_register_command(hass, command)
