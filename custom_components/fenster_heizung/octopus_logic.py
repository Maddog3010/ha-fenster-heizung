"""Octopus Energy Deutschland: Verträge und Preise aus der Antwort der Schnittstelle lesen – reine Rechenlogik ohne Home-Assistant-Importe.

Drei Arten von Tarifen:
  dyn     – Preisliste je Zeitabschnitt (dynamischer Tarif)
  fenster – feste Preise nach Uhrzeit (zum Beispiel nachts günstiger)
  fest    – ein Preis rund um die Uhr"""
from __future__ import annotations

import re
from datetime import date, datetime, time, timedelta, timezone, tzinfo
from typing import Any

Q = 900
MIN_LISTE = 12  # so viele Abschnitte braucht eine Preisliste mindestens
FENSTER_NAMEN = {"GO": "Günstig", "STANDARD": "Standard", "HIGH": "Hoch", "LOW": "Niedrig", "PEAK": "Hoch", "OFF_PEAK": "Günstig"}


def _zeit(v: Any) -> datetime | None:
    try:
        d = datetime.fromisoformat(str(v))
    except (TypeError, ValueError):
        return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def _tag(v: Any) -> date | None:
    try:
        return date.fromisoformat(str(v)[:10])
    except (TypeError, ValueError):
        return None


def _ct(v: Any) -> float | None:
    try:
        x = float(v)
    except (TypeError, ValueError):
        return None
    return round(x, 4) if x == x and -500 < x < 1000 else None


def _uhr(v: Any) -> int | None:
    """„05:00:00“ → Minuten ab Mitternacht."""
    m = re.match(r"^(\d{1,2}):(\d{2})", str(v or ""))
    if not m or int(m[1]) > 24 or int(m[2]) > 59:
        return None
    return (int(m[1]) * 60 + int(m[2])) % 1440


def _text(v: Any, n: int = 60) -> str:
    return re.sub(r"[<>\"'&]", "", str(v or "")).strip()[:n]


def _raten(info: Any) -> list[dict[str, Any]]:
    """Preise eines Vertrags oder Abschnitts: [{"ct", "name", "regeln": [(von, bis)], "stand": [(ab, bis, ct)]}]."""
    if not isinstance(info, dict):
        return []
    liste = info.get("rates") if isinstance(info.get("rates"), list) else [info]
    out = []
    for r in liste:
        if not isinstance(r, dict):
            continue
        ct = _ct(r.get("latestGrossUnitRateCentsPerKwh"))
        if ct is None:
            continue
        regeln = []
        for x in r.get("timeslotActivationRules") or []:
            a, b = _uhr((x or {}).get("activeFromTime")), _uhr((x or {}).get("activeToTime"))
            if a is not None and b is not None:
                regeln.append((a, b))
        stand = []
        for g in r.get("grossRateInformation") or []:
            c, ab = _ct((g or {}).get("grossRate")), _tag((g or {}).get("date"))
            if c is not None and ab is not None:
                stand.append((ab, _tag(g.get("rateValidToDate")), c))
        n = str(r.get("timeslotName") or "")
        out.append({"ct": ct, "name": FENSTER_NAMEN.get(n.upper(), _text(n, 24)), "regeln": regeln, "stand": stand})
    return out


def _liste(ag: dict[str, Any]) -> list[tuple[int, int, float]]:
    """Preisliste [(Beginn, Ende, ct)]. Abschnitte mit mehreren verschiedenen Preisen sind keine Preisliste, sondern ein Tarif nach Uhrzeit."""
    out = []
    for x in ag.get("unitRateForecast") or []:
        a, b = _zeit((x or {}).get("validFrom")), _zeit((x or {}).get("validTo"))
        cts = {r["ct"] for r in _raten((x or {}).get("unitRateInformation"))}
        if a is None or b is None or b <= a or not cts:
            continue
        if len(cts) > 1:
            return []
        out.append((int(a.timestamp()), int(b.timestamp()), cts.pop()))
    out.sort()
    return out if len(out) >= MIN_LISTE else []


def aktiv(ag: dict[str, Any], now: datetime) -> bool:
    if ag.get("isActive") is False or ag.get("isRevoked") or ag.get("isTerminated"):
        return False
    a, b = _zeit(ag.get("validFrom")), _zeit(ag.get("validTo"))
    return a is not None and a <= now and (b is None or now < b)


def lese_konten(resp: Any) -> list[str]:
    acc = (((resp or {}).get("data") or {}).get("viewer") or {}).get("accounts") or []
    return [str(a["number"])[:40] for a in acc if isinstance(a, dict) and a.get("number")]


def lese_vertraege(resp: Any, konto: str, now: datetime) -> list[dict[str, Any]]:
    """Laufende Stromverträge eines Kontos. „id“ = Konto und Marktlokation; im Namen stehen nur die letzten vier Stellen."""
    acc = ((resp or {}).get("data") or {}).get("account") or {}
    out = []
    for p in acc.get("allProperties") or []:
        for m in (p or {}).get("electricityMalos") or []:
            ag = next((a for a in (m or {}).get("agreements") or [] if isinstance(a, dict) and aktiv(a, now)), None)
            if ag is None:
                continue
            pr, malo = ag.get("product") or {}, str(m.get("maloNumber") or "")
            liste, raten = _liste(ag), _raten(ag.get("unitRateInformation"))
            if liste:
                art = "dyn"
            elif len({r["ct"] for r in raten}) > 1 and any(r["regeln"] for r in raten):
                art = "fenster"
            elif raten:
                art = "fest"
            else:
                art = "leer"
            tarif = _text(pr.get("fullName") or pr.get("description") or pr.get("code") or "Stromtarif")
            ab = _zeit(ag.get("validFrom"))
            out.append({"id": f"{konto}|{malo}"[:64], "name": tarif + (f" · Zähler …{_text(malo[-4:])}" if malo else ""), "tarif": tarif, "code": _text(pr.get("code"), 80),
                        "art": art, "ab": int(ab.timestamp()), "liste": liste, "raten": raten})
    return out


def selbst_gesteuert(v: dict[str, Any]) -> bool:
    """Bei den „Intelligent“-Tarifen legt Octopus selbst fest, wann das Auto lädt."""
    return "intelligent" in f"{v.get('tarif', '')} {v.get('code', '')}".lower()


def _in(minute: int, a: int, b: int) -> bool:
    return a <= minute < b if a < b else (minute >= a or minute < b) if a > b else True


def _rate_ct(r: dict[str, Any], tag: date | None) -> float:
    """Preis der Rate an einem vergangenen Tag; ohne passenden Eintrag der jetzige."""
    if tag is not None:
        for ab, bis, ct in sorted(r["stand"], key=lambda x: x[0], reverse=True):
            if ab <= tag and (bis is None or tag <= bis):
                return ct
    return r["ct"]


def fenster_ct(raten: list[dict[str, Any]], minute: int, tag: date | None = None) -> float | None:
    """Preis zur Ortszeit (Minuten ab Mitternacht). Ganztägige Regeln gelten nur, wenn kein engeres Fenster passt."""
    ganz = None
    for r in raten:
        if not r["regeln"]:
            ganz = r if ganz is None else ganz
        for a, b in r["regeln"]:
            if a == b:
                ganz = r if ganz is None else ganz
            elif _in(minute, a, b):
                return _rate_ct(r, tag)
    return None if ganz is None else _rate_ct(ganz, tag)


def viertel(v: dict[str, Any], von: datetime, tz: tzinfo, tage: int = 2) -> list[dict[str, Any]]:
    """Viertelstundenpreise ab Mitternacht des Tages „von“: [{"start", "ct"}]. Lücken einer Preisliste bleiben Lücken."""
    d0 = von.astimezone(tz).date()
    a = int(datetime.combine(d0, time(), tz).timestamp())
    e = int(datetime.combine(d0 + timedelta(days=tage), time(), tz).timestamp())
    out: list[dict[str, Any]] = []

    def dazu(ts: int, ct: float | None) -> None:
        if ct is not None:
            x = datetime.fromtimestamp(ts, tz)
            out.append({"start": x.astimezone(timezone(x.utcoffset() or timedelta(0))), "ct": ct, "level": None})

    if v["art"] == "dyn":
        werte: dict[int, float] = {}
        for s, b, ct in v["liste"]:
            for ts in range(max(a, s - s % Q), min(e, b), Q):
                werte[ts] = ct
        for ts in sorted(werte):
            dazu(ts, werte[ts])
    elif v["art"] == "fenster":
        for ts in range(a, e, Q):
            x = datetime.fromtimestamp(ts, tz)
            dazu(ts, fenster_ct(v["raten"], x.hour * 60 + x.minute))
    return out


def stunden_damals(v: dict[str, Any], von: datetime, bis: datetime, tz: tzinfo) -> dict[int, float]:
    """Vergangene Stundenpreise eines Tarifs nach Uhrzeit oder eines Festpreises, frühestens ab Vertragsbeginn."""
    if v["art"] not in ("fenster", "fest"):
        return {}
    out: dict[int, float] = {}
    a = max(int(von.timestamp()) // 3600 * 3600, -(-v["ab"] // 3600) * 3600)
    for h in range(a, min(int(bis.timestamp()), a + 400 * 86400), 3600):
        w = []
        for ts in range(h, h + 3600, Q):
            x = datetime.fromtimestamp(ts, tz)
            ct = _rate_ct(v["raten"][0], x.date()) if v["art"] == "fest" else fenster_ct(v["raten"], x.hour * 60 + x.minute, x.date())
            if ct is not None:
                w.append(ct)
        if w:
            out[h] = sum(w) / len(w)
    return out


def fenster_liste(v: dict[str, Any]) -> list[dict[str, Any]]:
    """Für die Anzeige: Preis und Uhrzeiten, der günstigste zuerst."""
    if v["art"] != "fenster":
        return []
    t = lambda m: f"{m // 60:02d}:{m % 60:02d}"  # noqa: E731
    out = [{"name": r["name"] or "Preis", "ct": round(r["ct"], 2), "zeit": [f"{t(a)}–{'24:00' if b == 0 and a else t(b)}" for a, b in r["regeln"] if a != b]} for r in v["raten"]]
    return sorted(out, key=lambda x: x["ct"])
