"""Wünsche (Lounge 2.0, L6): reine Prüfung der Server-Antwort – ohne Home Assistant."""
from __future__ import annotations

import re
from typing import Any

TEXT_MIN, TEXT_MAX = 8, 140
_WID = re.compile(r"^[0-9a-f]{10}$")
STATUS = ("offen", "arbeit", "geplant", "umgesetzt")


def clean_text(t: Any) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[\x00-\x1f\x7f<>]", " ", str(t or ""))).strip()


def clean_list(data: Any) -> dict[str, Any] | None:
    """Antwort des Servers prüfen: nur bekannte Felder, begrenzte Längen."""
    if not isinstance(data, dict) or data.get("ok") is not True:
        return None
    wishes = []
    for w in (data.get("wishes") or [])[:300]:
        if isinstance(w, dict) and _WID.match(str(w.get("id") or "")) and w.get("status") in STATUS:
            wishes.append({"id": w["id"], "text": clean_text(w.get("text"))[:TEXT_MAX], "status": w["status"],
                           "votes": max(0, int(w.get("votes") or 0)), "done_in": clean_text(w.get("done_in"))[:30],
                           "ts": re.sub(r"[^0-9-]", "", str(w.get("ts") or ""))[:10]})
    road = []
    for r in (data.get("roadmap") or [])[:40]:
        if isinstance(r, dict) and r.get("stufe") in ("beta", "next", "da"):
            road.append({"id": clean_text(r.get("id"))[:41], "name": clean_text(r.get("name"))[:120], "stufe": r["stufe"], "ab": clean_text(r.get("ab"))[:30], "modul": clean_text(r.get("modul"))[:20]})
    mine = [m for m in (data.get("mine") or []) if isinstance(m, str) and _WID.match(m)][:300]
    return {"wishes": wishes, "roadmap": road, "mine": mine, "pending": max(0, min(9, int(data.get("pending") or 0)))}
