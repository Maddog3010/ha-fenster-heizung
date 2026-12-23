"""Reine Rechenfunktionen der Versions-Statistik (ohne Home Assistant, damit sie sich testen lassen)."""
from __future__ import annotations

import re
from typing import Any

SCHEMA = 4                 # Build 6: zusätzlich die Home-Assistant-Version ohne Patch-Stufe („2026.11“) · Build 20: dazu die Sponsor-Stufe
TIERS = ("none", "sponsor", "max")   # echte Stufe: ohne Adventskalender-Tagesschlüssel, ohne Entwickler-Zugang
# Module, deren Ein/Aus-Zustand gemeldet wird (Kurzzeichen wie in der Oberfläche). Eigene Erweiterungen (x…) nie.
MODULE_KEYS = ("ww", "en", "gs", "lu", "rb", "wp", "ev", "wx", "ga", "sf", "pl", "bt", "dt", "wa", "sp", "ef")
INTERVAL = 23 * 3600      # frühestens nach 23 Stunden wieder melden (Fehlversuche zählen mit)
_VER_RE = re.compile(r"^\d{4}\.\d{1,2}\.\d{1,2}(\.\d{1,2})?([bn]\d{1,3})?$")   # b = Beta, n = next (wie im Statistik-Worker ab Build 18); x (intern) sendet nichts
_ID_RE = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")


def channel_of(version: str) -> str:
    """„beta“ für Testversionen (2026.11.4b25), sonst „stable“."""
    return "beta" if re.search(r"[bnx]\d+$", version or "") else "stable"  # next (n) zählt als Testversion


def active_modules(on: Any) -> list[str]:
    """Kurzzeichen der eingeschalteten Module in fester Reihenfolge; nur bekannte Schlüssel, nur echtes True."""
    on = on if isinstance(on, dict) else {}
    return [k for k in MODULE_KEYS if on.get(k) is True]


def ha_minor(ha: Any) -> str:
    """Home-Assistant-Version ohne Patch-Stufe und ohne Beta/Dev-Zusatz: „2026.11.3“ → „2026.11“. Unbekannt → „“."""
    m = re.match(r"^(\d{4})\.(\d{1,2})(?:\D|$)", ha) if isinstance(ha, str) else None
    return f"{m.group(1)}.{int(m.group(2))}" if m else ""


def clean_tier(tier: Any) -> str:
    """Nur „none“, „sponsor“ oder „max“ – alles andere wird zu „none“ (nie ein Name, nie ein Schlüssel)."""
    return tier if isinstance(tier, str) and tier in TIERS else "none"


def tier_of_status(st: Any) -> str:
    """Aus dem Sponsor-Status (Schlüssel/GitHub, ohne Tagesschlüssel und ohne Entwickler-Zugang) die Stufe für die Statistik.
    Nur ein gültiger Status zählt; alles andere – auch unbekannte Werte – ist „none“."""
    return clean_tier(st.get("tier")) if isinstance(st, dict) and st.get("ok") is True else "none"


DEVS = ("pc", "tablet", "handy")


def _zahl(v: Any, hoch: float) -> float | None:
    if isinstance(v, bool) or not isinstance(v, (int, float)) or v != v or v < 0:
        return None
    return round(min(float(v), hoch), 1)


def clean_mess(dev: Any, werte: dict[str, Any]) -> dict[str, Any] | None:
    """next2 N1.6: Messpunkte eines Geräts – nur Zahlen in festen Grenzen, sonst nichts."""
    if dev not in DEVS or not isinstance(werte, dict):
        return None
    out: dict[str, Any] = {"dev": dev}
    for k, hoch in (("laden", 60000), ("neu_alt", 10000), ("neu_n2", 10000), ("fehler", 99)):
        z = _zahl(werte.get(k), hoch)
        if z is None:
            return None
        out[k] = int(z) if k in ("laden", "fehler") else z
    return out


def build_payload(inst_id: str, version: str, modules: Any = None, ha: Any = "", tier: Any = "none", mess: Any = None) -> dict[str, Any] | None:
    """Die komplette Meldung – oder None, wenn Kennung oder Version nicht gültig sind (dann wird nichts gesendet)."""
    if not _ID_RE.match(inst_id or "") or not _VER_RE.match(version or ""):
        return None
    mods = [k for k in MODULE_KEYS if isinstance(modules, (list, tuple, set)) and k in modules]
    out = {"schema": SCHEMA, "id": inst_id, "version": version, "channel": channel_of(version), "modules": mods, "ha": ha_minor(ha), "tier": clean_tier(tier)}
    m = [x for x in (clean_mess(d.get("dev"), d) for d in (mess or []) if isinstance(d, dict)) if x] if isinstance(mess, (list, tuple)) else []
    if m:
        out["mess"] = sorted(m, key=lambda x: DEVS.index(x["dev"]))[:3]   # optional, Schema bleibt 4: ältere Server lassen es weg
    return out


def next_due(last_ok: float, last_try: float) -> float:
    """Zeitpunkt der nächsten Meldung (Unix-Zeit). 0 = sofort."""
    last = max(float(last_ok or 0), float(last_try or 0))
    return last + INTERVAL if last else 0.0


def is_due(now: float, last_ok: float, last_try: float) -> bool:
    return now >= next_due(last_ok, last_try)
