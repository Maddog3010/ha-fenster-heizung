"""Rangliste der Erfolge (Zweig next) – reine Logik, ohne Home Assistant.

Wer in der Lounge ausdrücklich zustimmt, schickt Spitzname, erreichte Stufen je Erfolg und das Startdatum an den Statistik-Worker
(POST /v1/rang/submit). Der Worker rechnet die Punkte aus den Stufen selbst nach. Gesendet wird nie: Energie-, Strom- oder Heizwerte,
Zählerstände, Räume, Geräte, Standort, Konto- oder Hausname. Von den geheimen Erfolgen nur die Anzahl je Wertung, nie welche.
"""
from __future__ import annotations

import re
import uuid
from collections import Counter
from typing import Any

from .erfolge_geheim import GEHEIM
from .erfolge_katalog import ERFOLGE, PUNKTE, STUFEN_PUNKTE

SCHEMA = 1
KATALOG = 1                 # Fassung des Erfolge-Katalogs, rein zur Information für den Server
EVERY = 6 * 3600            # höchstens alle 6 Stunden senden
RETRY = 1800                # nach einem Fehlschlag frühestens nach 30 Minuten wieder
CH_MAX = 540                # so viele Challenge-Punkte nimmt der Server höchstens an
ID_RE = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")
NAME_RE = re.compile(r"^[^\W_][\w -]{1,18}[^\W_]$", re.UNICODE)
_BY = {e["id"]: e for e in ERFOLGE}


def neue_kennung() -> str:
    """Zufallscode nur für die Rangliste – nicht die Kennung der Versions-Statistik und nicht der Umfragen."""
    return str(uuid.uuid4())


def sauberer_name(x: Any) -> str:
    """Spitzname: 3–20 Zeichen, Buchstaben, Ziffern, Leerzeichen, Bindestrich. Leer = ungültig (der Server vergibt dann einen)."""
    s = re.sub(r"\s+", " ", re.sub(r"[\x00-\x1f\x7f<>_]", " ", str(x or ""))).strip()
    return s if NAME_RE.match(s) and "_" not in s else ""


def build_payload(rid: str, name: str, version: str, start: str, stand: dict[str, dict[str, Any]], bonus: int, challenge: int, tier: str) -> dict[str, Any]:
    """Meldung an den Worker. Gezählt wird, was gutgeschrieben ist („sp“) – genau wie bei den Punkten in der Lounge."""
    stufen: dict[str, int] = {}
    for eid, st in stand.items():
        e = _BY.get(eid)
        sp = int(st.get("sp", 0)) if isinstance(st, dict) else 0
        if e and sp > 0:
            stufen[eid] = min(sp, 4 if e.get("stufen") else 1)
    geheim = Counter(g["tier"] for g in GEHEIM if int((stand.get(g["id"]) or {}).get("sp", 0)) > 0)
    return {"schema": SCHEMA, "rid": rid, "name": name, "version": version, "katalog": KATALOG, "start": start, "tier": tier if tier in ("none", "sponsor", "max") else "none",
            "stufen": dict(sorted(stufen.items())), "geheim": dict(sorted(geheim.items())), "bonus": max(0, min(650, int(bonus or 0))), "challenge": max(0, min(CH_MAX, int(challenge or 0)))}


def punkte_aus_payload(p: dict[str, Any]) -> int:
    """So rechnet der Worker nach (Kontrolle im Test, dass beide Seiten gleich rechnen)."""
    total = 0
    for eid, s in p["stufen"].items():
        e = _BY[eid]
        total += sum(STUFEN_PUNKTE[: int(s)]) if e.get("stufen") else PUNKTE.get(e.get("tier") or "b", 10)
    total += sum(PUNKTE[t] * n for t, n in p["geheim"].items())
    return total + p["bonus"] + p["challenge"]


def clean_view(d: Any) -> dict[str, Any] | None:
    """Antwort des Workers prüfen und auf das Nötige kürzen; None = unbrauchbar."""
    if not isinstance(d, dict) or d.get("ok") is not True or d.get("v") != 1 or not isinstance(d.get("top"), list) or not isinstance(d.get("me"), dict):
        return None
    txt = lambda x, n: re.sub(r"[\x00-\x1f\x7f<>]", " ", str(x or "")).strip()[:n]  # noqa: E731
    num = lambda x: x if isinstance(x, int) and not isinstance(x, bool) and 0 <= x <= 10**7 else 0  # noqa: E731
    top = [{"platz": num(x.get("platz")), "name": txt(x.get("name"), 20), "rang": txt(x.get("rang"), 12), "punkte": num(x.get("punkte")), "erfolge": num(x.get("erfolge")),
            "seit": txt(x.get("seit"), 7), "me": x.get("me") is True} for x in d["top"][:10] if isinstance(x, dict)]
    m = d["me"]
    platz, wuerde, nxt = m.get("platz"), m.get("wuerde_platz"), m.get("zum_naechsten")
    me = {"name": txt(m.get("name"), 20), "platz": num(platz) if platz is not None else None, "punkte": num(m.get("punkte")), "rang": txt(m.get("rang"), 12), "erfolge": num(m.get("erfolge")),
          "status": m.get("status") if m.get("status") in ("ok", "pruefung", "ohne_sponsor") else "ok", "wuerde_platz": num(wuerde) if wuerde is not None else None, "zum_naechsten": num(nxt) if nxt is not None else None}
    vor = m.get("vor")
    me["vor"] = vor if isinstance(vor, int) and not isinstance(vor, bool) and -5000 <= vor <= 5000 else None      # Platz gegenüber der Vorwoche: + = aufgestiegen
    sz = d.get("schluessel") if isinstance(d.get("schluessel"), dict) else {}
    schluessel = {"state": txt(sz.get("state"), 20), "bis": txt(sz.get("bis"), 10), "warte_tage": num(sz.get("warte_tage"))}
    return {"teilnehmer": num(d.get("teilnehmer")), "schluessel": schluessel, "top": top, "me": me, "monat": _monat(d.get("monat"), txt, num), "name_ok": d.get("name_ok") is not False}


def _monat(d: Any, txt: Any, num: Any) -> dict[str, Any]:
    """„Aufsteiger des Monats“ (Worker ab Build 27). Fehlt oder ist kaputt: leere Liste, die Karte zeigt dann nur die Gesamtwertung."""
    if not isinstance(d, dict) or not isinstance(d.get("top"), list):
        return {"top": [], "me": {"platz": None, "gewinn": 0}, "da": False}
    top = [{"platz": num(x.get("platz")), "name": txt(x.get("name"), 20), "rang": txt(x.get("rang"), 12), "gewinn": num(x.get("gewinn")), "neu": x.get("neu") is True, "me": x.get("me") is True}
           for x in d["top"][:10] if isinstance(x, dict)]
    m = d.get("me") if isinstance(d.get("me"), dict) else {}
    return {"top": top, "me": {"platz": num(m.get("platz")) if m.get("platz") is not None else None, "gewinn": num(m.get("gewinn"))}, "da": True}


def ist_faellig(jetzt: float, last_ok: float, last_try: float) -> bool:
    return jetzt - last_ok >= EVERY and jetzt - last_try >= RETRY


def maskiert(nachweis: dict[str, str]) -> dict[str, str]:
    """Für „Das wird gesendet“: Schlüssel und Token nur gekürzt zeigen."""
    kurz = lambda x: (x[:8] + "…" + x[-4:]) if len(x) > 16 else "…"  # noqa: E731
    return {k: kurz(v) for k, v in nachweis.items() if k in ("key", "gh")}
