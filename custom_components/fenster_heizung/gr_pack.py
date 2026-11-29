"""Gegenstands-Pakete für Modul 0 (Konzept F2).

Ein Paket ist eine kleine Datei (items.json) mit Gegenständen: Name, Kategorie, Größe in cm, Bild von oben (SVG) und optional
den Gerätearten aus Home Assistant, mit denen sich ein Gegenstand verbinden lässt. Pakete kommen als Addon aus dem Katalog-Repo
(signiert, Ordner <id>/www/items.json) oder als eigene Datei („Eigene“). Hier wird alles streng geprüft: Das Bild darf nur einfache
Formen enthalten, nie Skripte, Links oder fremde Attribute.

Farben im Bild: ``F`` = Füllung und ``S`` = Linie des Plan-Stils (so passt das Bild zu hell und dunkel), sonst ein #-Farbwert oder none.
Das Bild liegt in einer Fläche von 100 × 100 und wird auf die Größe des Gegenstands gezogen.
"""
from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from typing import Any

ITEMS_MAX = 80
SVG_MAX = 3000
PACKS_OWN_MAX = 12
_PID = re.compile(r"^[a-z][a-z0-9]{1,11}$")
_IID = re.compile(r"^[a-z][a-z0-9]{1,23}$")
_VAL = re.compile(r"^[A-Za-z0-9 .,#()%:+\-]{0,400}$")
TAGS = ("rect", "circle", "ellipse", "line", "polyline", "polygon", "path", "g")
ATTRS = ("x", "y", "width", "height", "rx", "ry", "cx", "cy", "r", "x1", "y1", "x2", "y2", "points", "d", "fill", "stroke",
         "stroke-dasharray", "fill-opacity", "stroke-opacity", "opacity", "transform")
_COL = re.compile(r"^(F|S|none|#[0-9a-fA-F]{3,8})$")
_DOM = re.compile(r"^[a-z_]{2,24}(:[a-z_]{2,24})?$")


def _num(v: Any, lo: float, hi: float, dflt: float) -> float:
    try:
        f = float(v)
    except (TypeError, ValueError):
        return dflt
    return min(hi, max(lo, f)) if f == f else dflt


def _walk(el: ET.Element, out: list[str], depth: int) -> bool:
    tag = el.tag.split("}")[-1]
    if tag not in TAGS or depth > 4 or len(out) > 200:
        return False
    attrs = []
    for k, v in el.attrib.items():
        if k not in ATTRS or not _VAL.match(v):
            return False
        if k in ("fill", "stroke") and not _COL.match(v):
            return False
        if k == "transform" and not re.match(r"^(translate|rotate|scale)\([0-9 .,\-]+\)( (translate|rotate|scale)\([0-9 .,\-]+\))*$", v):
            return False
        attrs.append(f'{k}="{v}"')
    out.append(f"<{tag}{(' ' + ' '.join(attrs)) if attrs else ''}>")
    for ch in el:
        if not _walk(ch, out, depth + 1):
            return False
    out.append(f"</{tag}>")
    return True


def clean_svg(raw: Any) -> str:
    """Bild prüfen und neu schreiben; bei allem Unerlaubten ein leerer Text."""
    if not isinstance(raw, str) or not raw.strip() or len(raw) > SVG_MAX or "<!" in raw or "<?" in raw:
        return ""
    try:
        root = ET.fromstring(f"<g>{raw}</g>")
    except ET.ParseError:
        return ""
    out: list[str] = []
    for ch in root:
        if not _walk(ch, out, 0):
            return ""
    s = "".join(out)
    return s if s and len(s) <= SVG_MAX * 2 else ""


def clean_pack(raw: Any, pid: str = "") -> dict[str, Any] | None:
    """Ein Paket aus items.json oder einer eingelesenen Datei → geprüftes Paket oder None."""
    if not isinstance(raw, dict):
        return None
    pid = pid or str(raw.get("id") or "")
    if not _PID.match(pid):
        return None
    items, seen = [], set()
    for x in raw.get("items") if isinstance(raw.get("items"), list) else []:
        if not isinstance(x, dict) or len(items) >= ITEMS_MAX:
            continue
        iid = str(x.get("id") or "")
        if not _IID.match(iid) or iid in seen:
            continue
        svg = clean_svg(x.get("svg"))
        if not svg:
            continue
        seen.add(iid)
        it = {"id": iid, "n": str(x.get("n") or iid).strip()[:30] or iid, "cat": str(x.get("cat") or "").strip()[:24],
              "w": int(_num(x.get("w"), 10, 1500, 60)), "h": int(_num(x.get("h"), 10, 1500, 60)), "svg": svg}
        d = [str(v) for v in x.get("d") or [] if isinstance(v, str) and _DOM.match(v)][:4] if isinstance(x.get("d"), list) else []
        if d:
            it["d"] = d
        items.append(it)
    if not items:
        return None
    return {"id": pid, "name": str(raw.get("name") or pid).strip()[:40] or pid, "v": str(raw.get("v") or "1")[:12], "items": items}


def clean_packs(raw: Any) -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    for k, v in (raw.items() if isinstance(raw, dict) else []):
        p = clean_pack(v, k if isinstance(k, str) else "")
        if p and len(out) < PACKS_OWN_MAX:
            out[p["id"]] = p
    return out
