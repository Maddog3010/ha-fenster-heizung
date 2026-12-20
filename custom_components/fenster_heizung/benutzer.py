"""next2 N5.1: Einstellungen je Home-Assistant-Benutzer.

Die Werte, die das Panel bisher nur im Browser (localStorage) hielt und die zur Person gehören (Favoriten, Reiter, Ansichten),
liegen jetzt je Benutzer im Backend. Das Panel gleicht beim Start ab und schreibt Änderungen gebündelt zurück.
Hier steht nur die reine Logik (Bereinigen, Zusammenführen), der Speicher hängt in api.py.
"""
from __future__ import annotations

import re
import time
from typing import Any

MAX_KEYS = 120
MAX_VALUE = 20000
KEY_RE = re.compile(r"^[A-Za-z0-9_.\-]{1,48}$")


def clean_values(raw: Any) -> dict[str, str]:
    """Nur gültige Schlüssel mit Text-Werten in vernünftiger Größe."""
    out: dict[str, str] = {}
    if not isinstance(raw, dict):
        return out
    for k, v in raw.items():
        if not isinstance(k, str) or not KEY_RE.match(k) or not isinstance(v, str) or len(v) > MAX_VALUE:
            continue
        out[k] = v
        if len(out) >= MAX_KEYS:
            break
    return out


def clean_user(raw: Any) -> dict[str, Any]:
    r = raw if isinstance(raw, dict) else {}
    t = r.get("t")
    return {"v": clean_values(r.get("v")), "t": int(t) if isinstance(t, (int, float)) and t > 0 else 0}


def apply_change(cur: dict[str, Any], set_: Any, remove: Any, now: float | None = None) -> dict[str, Any]:
    """Setzen und Entfernen anwenden; ändert sich nichts, bleibt der Zeitstempel."""
    cur = clean_user(cur)
    v = dict(cur["v"])
    before = dict(v)
    for k, val in clean_values(set_).items():
        if k in v or len(v) < MAX_KEYS:
            v[k] = val
    for k in remove if isinstance(remove, list) else []:
        if isinstance(k, str):
            v.pop(k, None)
    if v == before:
        return cur
    return {"v": v, "t": int(now if now is not None else time.time())}
