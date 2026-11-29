"""Modul 0 · B5: Hintergrundbilder des Grundrisses als Dateien.

Bisher steckten die Bilder (Data-URL je Etage) im Plan-Speicher. Jetzt liegt jedes Bild als Datei im Ordner
<Konfiguration>/.storage/fenster_heizung_bg/ (Name = Prüfsumme + Endung, gleiche Bilder teilen sich eine Datei). Der Plan-Speicher
hält nur noch den Verweis je Etage („bgf“). Im Arbeitsspeicher und für die Oberfläche bleibt alles wie vorher: plan["bg"][etage] ist
die Data-URL, damit sich am Zeichnen nichts ändert. Die reinen Dateifunktionen hier laufen ohne Home Assistant (und im Test).
"""
from __future__ import annotations

import base64
import hashlib
import os
import re
from typing import Any

EXT = {"jpeg": "jpg", "png": "png", "webp": "webp"}
_URL = re.compile(r"^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$")
_NAME = re.compile(r"^[0-9a-f]{20}\.(jpg|png|webp)$")


def bg_name(data: str) -> str:
    """Dateiname zu einer Data-URL (leer, wenn sie ungültig ist)."""
    m = _URL.match(data) if isinstance(data, str) else None
    return f"{hashlib.sha1(data.encode()).hexdigest()[:20]}.{EXT[m.group(1)]}" if m else ""


def bg_names(bg: dict[str, str]) -> dict[str, str]:
    """Etage → Dateiname für alle gültigen Bilder."""
    return {k: n for k, v in (bg or {}).items() if (n := bg_name(v))}


def write_files(folder: str, bg: dict[str, str]) -> dict[str, str]:
    """Fehlende Dateien schreiben, nicht mehr gebrauchte löschen. Gibt Etage → Dateiname zurück."""
    names = bg_names(bg)
    os.makedirs(folder, exist_ok=True)
    for k, n in names.items():
        p = os.path.join(folder, n)
        if os.path.exists(p):
            continue
        m = _URL.match(bg[k])
        tmp = p + ".tmp"
        with open(tmp, "wb") as f:
            f.write(base64.b64decode(m.group(2)))
        os.replace(tmp, p)
    keep = set(names.values())
    for f in os.listdir(folder):
        if f not in keep and (_NAME.match(f) or f.endswith(".tmp")):
            try:
                os.remove(os.path.join(folder, f))
            except OSError:
                pass
    return names


def read_files(folder: str, refs: Any) -> dict[str, str]:
    """Etage → Data-URL aus den Dateien. Fehlende oder kaputte Dateien werden übersprungen."""
    out: dict[str, str] = {}
    for k, n in (refs.items() if isinstance(refs, dict) else []):
        if not isinstance(k, str) or not isinstance(n, str) or not _NAME.match(n):
            continue
        try:
            with open(os.path.join(folder, n), "rb") as f:
                raw = f.read()
        except OSError:
            continue
        mime = {"jpg": "jpeg", "png": "png", "webp": "webp"}[n.rsplit(".", 1)[1]]
        out[k] = f"data:image/{mime};base64," + base64.b64encode(raw).decode()
    return out
