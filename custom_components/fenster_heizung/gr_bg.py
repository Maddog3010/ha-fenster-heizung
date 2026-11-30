"""Modul 0 · B5: Hintergrundbilder des Grundrisses als Dateien.

Bisher steckten die Bilder (Data-URL je Etage) im Plan-Speicher. Jetzt liegt jedes Bild als Datei im Ordner
<Konfiguration>/.storage/fenster_heizung_bg/ (Name = Prüfsumme + Endung, gleiche Bilder teilen sich eine Datei). Der Plan-Speicher
hält nur noch den Verweis je Etage („bgf“). Im Arbeitsspeicher und für die Oberfläche bleibt alles wie vorher: plan["bg"][etage] ist
die Data-URL, damit sich am Zeichnen nichts ändert. Die reinen Dateifunktionen hier laufen ohne Home Assistant (und im Test).

2026.11.5b38: Schreiben läuft nacheinander (Sperre), und eine nicht mehr genutzte Datei wird erst nach KEEP_S gelöscht. Vorher konnten
zwei gleichzeitige Schreibvorgänge sich gegenseitig frische Dateien löschen, und eine Sicherung des Plan-Speichers fand ihr Bild nicht mehr.
Genutzte Dateien bekommen bei jedem Schreiben einen neuen Zeitstempel („zuletzt gebraucht“).
"""
from __future__ import annotations

import base64
import hashlib
import os
import re
import threading
import time
from typing import Any

EXT = {"jpeg": "jpg", "png": "png", "webp": "webp"}
_URL = re.compile(r"^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$")
_NAME = re.compile(r"^[0-9a-f]{20}\.(jpg|png|webp)$")
KEEP_S = 30 * 86400   # so lange bleibt eine nicht mehr genutzte Bilddatei liegen (für Sicherungen des Plan-Speichers)
_LOCK = threading.Lock()


def bg_name(data: str) -> str:
    """Dateiname zu einer Data-URL (leer, wenn sie ungültig ist)."""
    m = _URL.match(data) if isinstance(data, str) else None
    return f"{hashlib.sha1(data.encode()).hexdigest()[:20]}.{EXT[m.group(1)]}" if m else ""


def bg_names(bg: dict[str, str]) -> dict[str, str]:
    """Etage → Dateiname für alle gültigen Bilder."""
    return {k: n for k, v in (bg or {}).items() if (n := bg_name(v))}


def write_files(folder: str, bg: dict[str, str], keep_s: float = KEEP_S) -> dict[str, str]:
    """Fehlende Dateien schreiben, lange nicht gebrauchte löschen. Gibt Etage → Dateiname zurück (nur Dateien, die jetzt sicher liegen).
    Wirft OSError, wenn ein Bild nicht geschrieben werden konnte – dann bleibt es im Plan-Speicher."""
    names = bg_names(bg)
    with _LOCK:
        os.makedirs(folder, exist_ok=True)
        now = time.time()
        for k, n in names.items():
            p = os.path.join(folder, n)
            if os.path.exists(p):
                try:
                    os.utime(p, (now, now))   # zuletzt gebraucht
                except OSError:
                    pass
                continue
            m = _URL.match(bg[k])
            tmp = p + ".tmp"
            with open(tmp, "wb") as f:
                f.write(base64.b64decode(m.group(2)))
                f.flush()
                os.fsync(f.fileno())
            os.replace(tmp, p)
        keep = set(names.values())
        for f in os.listdir(folder):
            if f in keep or not (_NAME.match(f) or f.endswith(".tmp")):
                continue
            p = os.path.join(folder, f)
            try:
                if f.endswith(".tmp") or now - os.path.getmtime(p) > keep_s:
                    os.remove(p)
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
