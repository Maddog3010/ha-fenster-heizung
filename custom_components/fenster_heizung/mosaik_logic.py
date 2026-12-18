"""Mosaik: eigene Seite mit beliebigen Teilen (Kacheln) aus allen Modulen.

Das Layout liegt im Layout-Speicher unter dem Schlüssel "mosaik" (Version 1):

    {"v": 1, "show": true, "name": "Mosaik", "pos": {"k": "start", "after": ""}, "head": true, "qa": true,
     "look": "mod", "secs": [{"id": "ms_ab12", "name": "Zuhause", "col": "orange",
                              "tiles": [{"id": "mt_cd34", "m": "fh", "b": "wert", "sz": 1, "c": "", "st": "grad"}]}]}

Hier wird nur geprüft und begrenzt, nichts berechnet: Die Werte der Kacheln liefert das Dashboard aus den Modulen.
`clean_mosaik` prüft die Form (immer, auch beim Laden). `enforce` begrenzt beim Speichern nach Stufe: Basis hat bis zu
6 Kacheln, Sponsor bis zu 40. Wer von Sponsor auf Basis zurückfällt, behält sein Layout (es wird nicht gekürzt), kann aber
nichts Neues hinzufügen.
"""
from __future__ import annotations

import re
from typing import Any

MK_VERSION = 1
MAX_TILES = 40          # harte Grenze (Sponsor)
BASIS_TILES = 6         # Basis
MAX_SECS = 8
MAX_NAME = 20
MAX_SEC_NAME = 30
SIZES = (1, 2, 4)
POS_KINDS = ("front", "start", "after", "end")
BLOCKS = ("wert", "ampel", "balken", "verlauf")
SPONSOR_BLOCKS = ("verlauf",)
COLORS = ("orange", "gelb", "gruen", "tuerkis", "blau", "violett", "rosa", "rot")
STYLES = ("grad", "fill", "frame")
LOOKS = ("mod", "one", "calm")
DEFAULT = {"v": MK_VERSION, "show": True, "name": "Mosaik", "pos": {"k": "start", "after": ""}, "head": True, "qa": True, "look": "mod", "secs": []}

_ID = re.compile(r"^[a-z0-9_]{1,24}$")
_MOD = re.compile(r"^[a-z0-9_]{1,16}$")
_SEC_DEFAULT = "Zuhause"


def _id(v: Any, prefix: str) -> str:
    s = str(v or "")
    return s if _ID.match(s) and s.startswith(prefix) else ""


def clean_tile(raw: Any) -> dict[str, Any] | None:
    if not isinstance(raw, dict):
        return None
    tid, mod, blk = _id(raw.get("id"), "mt_"), str(raw.get("m") or ""), str(raw.get("b") or "wert")
    if not tid or not _MOD.match(mod) or mod in ("st", "mk"):
        return None
    if blk not in BLOCKS:
        blk = "wert"
    try:
        sz = int(raw.get("sz") or 1)
    except (TypeError, ValueError):
        sz = 1
    col = raw.get("c") if raw.get("c") in COLORS else ""
    st = raw.get("st") if raw.get("st") in STYLES else "grad"
    return {"id": tid, "m": mod, "b": blk, "sz": sz if sz in SIZES else 1, "c": col, "st": st}


def clean_mosaik(raw: Any) -> dict[str, Any]:
    """Form prüfen, Unbekanntes verwerfen. Fehlt alles, kommt die leere Standardseite zurück."""
    raw = raw if isinstance(raw, dict) else {}
    pos = raw.get("pos") if isinstance(raw.get("pos"), dict) else {}
    k = pos.get("k") if pos.get("k") in POS_KINDS else "start"
    after = str(pos.get("after") or "")
    out: dict[str, Any] = {
        "v": MK_VERSION,
        "show": raw.get("show") is not False,
        "name": (str(raw.get("name") or "").strip()[:MAX_NAME] or DEFAULT["name"]),
        "pos": {"k": k, "after": after if (k == "after" and _MOD.match(after)) else ""},
        "head": raw.get("head") is not False,
        "qa": raw.get("qa") is not False,
        "look": raw.get("look") if raw.get("look") in LOOKS else "mod",
        "secs": [],
    }
    if k == "after" and not out["pos"]["after"]:
        out["pos"]["k"] = "start"
    seen_s: set[str] = set()
    seen_t: set[str] = set()
    total = 0
    for s in (raw.get("secs") if isinstance(raw.get("secs"), list) else [])[:MAX_SECS]:
        if not isinstance(s, dict):
            continue
        sid = _id(s.get("id"), "ms_")
        if not sid or sid in seen_s:
            continue
        seen_s.add(sid)
        tiles: list[dict[str, Any]] = []
        for t in (s.get("tiles") if isinstance(s.get("tiles"), list) else []):
            ct = clean_tile(t)
            if ct is None or ct["id"] in seen_t or total >= MAX_TILES:
                continue
            seen_t.add(ct["id"])
            tiles.append(ct)
            total += 1
        out["secs"].append({"id": sid, "name": str(s.get("name") or "").strip()[:MAX_SEC_NAME] or _SEC_DEFAULT,
                            "col": s.get("col") if s.get("col") in COLORS else "orange", "tiles": tiles})
    return out


def count_tiles(mk: Any) -> int:
    return sum(len(s.get("tiles") or []) for s in ((mk or {}).get("secs") or []))


def enforce(new: dict[str, Any], old: Any, sponsor: bool) -> dict[str, Any]:
    """Grenzen der Stufe beim Speichern. Sponsor: nichts. Basis: höchstens 6 neue Kacheln insgesamt, keine Sponsor-Bausteine,
    keine eigenen Farben und Stile, die nicht schon im alten Layout standen. Was schon da war, bleibt (kein Kürzen)."""
    if sponsor:
        return new
    old_tiles = {t["id"]: t for s in ((old or {}).get("secs") or []) for t in (s.get("tiles") or [])}
    allowed = max(BASIS_TILES, count_tiles(old))
    n = 0
    for s in new.get("secs", []):
        keep: list[dict[str, Any]] = []
        for t in s["tiles"]:
            prev = old_tiles.get(t["id"])
            if prev is None:
                if n >= allowed:
                    continue
                if t["b"] in SPONSOR_BLOCKS:
                    t = {**t, "b": "wert"}
                t = {**t, "c": "", "st": "grad"}
            else:
                t = {**t, "c": t["c"] if t["c"] == prev.get("c") else "", "st": t["st"] if t["st"] == prev.get("st") else "grad",
                     "b": t["b"] if (t["b"] not in SPONSOR_BLOCKS or prev.get("b") == t["b"]) else "wert"}
            keep.append(t)
            n += 1
        s["tiles"] = keep
    return new
