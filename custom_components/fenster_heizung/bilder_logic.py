"""Meine Bilder (Lounge 2.0, Stufe L3) – reine Logik, ohne Home Assistant.

Die Lounge sammelt eigene Bilder (Monatsberichte, Jahres-Poster, Zeugnisse, Teilen-Karten). Jedes Bild ist eine PNG-Datei im eigenen
Ordner /config/strom_waerme/bilder (nicht im öffentlichen www); eine Liste (index.json) hält Name, Art, Datum und ein kleines Vorschaubild.
"""
from __future__ import annotations

import base64
import binascii
import re
from datetime import datetime
from typing import Any

ARTEN = ("bericht", "poster", "zeugnis", "karte", "sonstiges")
MAX_BILDER = 60
MAX_BYTES = 4_000_000
MAX_THUMB = 40_000
PNG = b"\x89PNG\r\n\x1a\n"
ID_RE = re.compile(r"^b\d{8}-\d{6}(-\d{1,2})?$")
_THUMB = re.compile(r"^data:image/(jpeg|png);base64,[A-Za-z0-9+/=]+$")


def clean_name(v: Any) -> str:
    t = re.sub(r"[\x00-\x1f<>\"']", "", str(v or "")).strip()
    return t[:60] or "Bild"


def clean_art(v: Any) -> str:
    return v if v in ARTEN else "sonstiges"


def decode_png(b64: Any) -> bytes | None:
    """PNG-Bytes aus Base64 (auch mit „data:image/png;base64,“ davor) – nur echte PNG-Dateien bis MAX_BYTES, sonst None."""
    if not isinstance(b64, str):
        return None
    if b64.startswith("data:"):
        b64 = b64.split(",", 1)[-1]
    if len(b64) > MAX_BYTES * 4 // 3 + 8:
        return None
    try:
        raw = base64.b64decode(b64, validate=True)
    except (binascii.Error, ValueError):
        return None
    return raw if raw.startswith(PNG) and 32 <= len(raw) <= MAX_BYTES else None


def clean_thumb(v: Any) -> str:
    return v if isinstance(v, str) and len(v) <= MAX_THUMB and _THUMB.match(v) else ""


def neue_id(vorhanden: set[str] | list[str], jetzt: datetime) -> str:
    basis = "b" + jetzt.strftime("%Y%m%d-%H%M%S")
    taken = set(vorhanden)
    if basis not in taken:
        return basis
    for i in range(1, 100):
        if f"{basis}-{i}" not in taken:
            return f"{basis}-{i}"
    return f"{basis}-99"


def meta(bild_id: str, name: Any, art: Any, jetzt: datetime, thumb: Any, groesse: int) -> dict[str, Any]:
    return {"id": bild_id, "name": clean_name(name), "art": clean_art(art), "am": jetzt.strftime("%Y-%m-%d"), "thumb": clean_thumb(thumb), "bytes": int(groesse)}


def kuerzen(liste: list[dict[str, Any]], maximal: int = MAX_BILDER) -> tuple[list[dict[str, Any]], list[str]]:
    """Neueste zuerst; was über das Maximum geht, wird entfernt (Rückgabe: Rest, zu löschende ids)."""
    liste = sorted(liste, key=lambda m: m.get("id", ""), reverse=True)
    return liste[:maximal], [m["id"] for m in liste[maximal:]]


def clean_index(raw: Any) -> list[dict[str, Any]]:
    out = []
    for m in raw if isinstance(raw, list) else []:
        if isinstance(m, dict) and ID_RE.match(str(m.get("id", ""))):
            out.append({"id": m["id"], "name": clean_name(m.get("name")), "art": clean_art(m.get("art")), "am": str(m.get("am") or "")[:10],
                        "thumb": clean_thumb(m.get("thumb")), "bytes": int(m.get("bytes") or 0)})
    return out
