"""Modul 0 · D7 Belegung je Raum (Vorbereitung, v0.18): reine Rechenlogik ohne Home Assistant.

Aus den Zustandswechseln der Bewegungs-/Präsenzmelder eines Raums wird berechnet, wie oft und wann er genutzt wird: Anteil der Zeit, Stunden
pro Tag, Profil über die Tagesstunden (0–23) und die Spitzenstunden. Die Oberfläche (Ebene „Belegung“) und der Sponsor-Schalter folgen auf dieser Grundlage."""
from __future__ import annotations

from typing import Iterable, Sequence

ON = ("on", "home", "detected", "occupied")
HOUR = 3600.0
DAY = 86400.0


def intervals(changes: Sequence[tuple[float, str]], start: float, end: float) -> list[tuple[float, float]]:
    """Zeiträume, in denen ein Melder „an“ war. changes: (Zeitstempel, Zustand), aufsteigend; der erste Eintrag darf vor start liegen."""
    out: list[tuple[float, float]] = []
    on_since: float | None = None
    for ts, st in sorted(changes, key=lambda c: c[0]):
        t = min(max(ts, start), end)
        if str(st).lower() in ON:
            if on_since is None:
                on_since = t
        elif on_since is not None:
            if t > on_since:
                out.append((on_since, t))
            on_since = None
    if on_since is not None and end > on_since:
        out.append((on_since, end))
    return out


def union(lists: Iterable[Sequence[tuple[float, float]]]) -> list[tuple[float, float]]:
    """Vereinigung mehrerer Zeitraum-Listen (mehrere Melder im selben Raum)."""
    allv = sorted((a, b) for L in lists for a, b in L if b > a)
    out: list[list[float]] = []
    for a, b in allv:
        if out and a <= out[-1][1]:
            out[-1][1] = max(out[-1][1], b)
        else:
            out.append([a, b])
    return [(a, b) for a, b in out]


def profile(iv: Sequence[tuple[float, float]], start: float, end: float, tz_offset: float = 0.0) -> list[float]:
    """Belegte Minuten je Tagesstunde (0–23), gemittelt über die Tage des Zeitraums. tz_offset: Sekunden gegen UTC (feste Näherung)."""
    days = max(1.0, (end - start) / DAY)
    buckets = [0.0] * 24
    for a, b in iv:
        t = a
        while t < b:
            local = t + tz_offset
            hour = int((local % DAY) // HOUR)
            nxt = min(b, t + (HOUR - (local % HOUR)))
            buckets[hour] += (nxt - t) / 60.0
            t = nxt
    return [round(x / days, 1) for x in buckets]


def summarize(iv: Sequence[tuple[float, float]], start: float, end: float, tz_offset: float = 0.0) -> dict:
    """Kennzahlen je Raum: share (0–1), hours_per_day, sessions_per_day, profile (Minuten je Stunde, Tagesmittel), peak (bis zu 3 Spitzenstunden)."""
    total = max(1.0, end - start)
    occ = sum(b - a for a, b in iv)
    prof = profile(iv, start, end, tz_offset)
    top = sorted(range(24), key=lambda h: -prof[h])[:3]
    days = total / DAY
    return {
        "share": round(occ / total, 3),
        "hours_per_day": round(occ / HOUR / max(1.0, days), 2),
        "sessions_per_day": round(len(iv) / max(1.0, days), 1),
        "profile": prof,
        "peak": [h for h in sorted(top) if prof[h] > 0],
    }


# ---- D2 Zeitreise: Zustand je Zeitschritt ------------------------------------------------------------------------------
def _last_at(changes: Sequence[tuple[float, str]], t0: float, step: float, n: int):
    """Der letzte bekannte Zustand zu jedem der n Zeitpunkte t0, t0+step, … (None, solange noch nichts bekannt ist)."""
    ch = sorted(changes, key=lambda c: c[0])
    out, i, cur = [], 0, None
    for k in range(n):
        t = t0 + k * step
        while i < len(ch) and ch[i][0] <= t:
            cur = ch[i][1]
            i += 1
        out.append(cur)
    return out


def sample_bool(changes: Sequence[tuple[float, str]], t0: float, step: float, n: int) -> list[int | None]:
    return [None if s is None else (1 if str(s).lower() in ON else 0) for s in _last_at(changes, t0, step, n)]


def sample_num(changes: Sequence[tuple[float, str]], t0: float, step: float, n: int) -> list[float | None]:
    out: list[float | None] = []
    for s in _last_at(changes, t0, step, n):
        try:
            out.append(None if s is None else float(s))
        except (TypeError, ValueError):
            out.append(None)
    return out


def combine(series: Sequence[Sequence[float | int | None]], how: str = "mean") -> list[float | None]:
    """Mehrere Melder eines Raums zu einer Reihe: mean (Temperatur), sum (offene Fenster) oder max (Bewegung); ohne Wert bleibt None."""
    if not series:
        return []
    out: list[float | None] = []
    for vals in zip(*series):
        v = [x for x in vals if x is not None]
        if not v:
            out.append(None)
        elif how == "sum":
            out.append(float(sum(v)))
        elif how == "max":
            out.append(float(max(v)))
        else:
            out.append(round(sum(v) / len(v), 1))
    return out
