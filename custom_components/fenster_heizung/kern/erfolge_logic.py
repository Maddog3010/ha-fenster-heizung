"""Erfolge 2.0 (Lounge 2.0, Stufe L4) – reine Logik, ohne Home Assistant.

Jeder Erfolg hat eine Messgröße (metrik) und bis zu vier Stufen (Plaketten). Stufen werden nie wieder weggenommen. Punkte zählen nur,
solange das Sponsoring läuft: was in einer Pause erreicht wird, bleibt gemerkt (s) und wird bei Verlängerung gutgeschrieben (sp).
Alle starten bei null; die Langzeitwerte geben nur einmalig den Veteranen-Bonus (höchstens BONUS_MAX Punkte, also nie mehr als Rang „Glut“).
"""
from __future__ import annotations

import hashlib
import json
from datetime import date, timedelta
from typing import Any

from .erfolge_katalog import ERFOLGE, KATEGORIEN, PUNKTE, STUFEN_PUNKTE

RAENGE = (("Funke", 0), ("Glut", 250), ("Flamme", 750), ("Sonne", 1500), ("Polarstern", 3000), ("Supernova", 5000))
BONUS_MAX = 650
CHALLENGE_PUNKTE = 15
BESUCHE_MAX = 800
EXPORT_VERSION = 1


def stufe_von(wert: float | None, schwellen: list[int] | None) -> int:
    """Erreichte Stufe (0–4) für einen Messwert."""
    if wert is None or not schwellen:
        return 0
    return sum(1 for s in schwellen if wert >= s)


def stufen_anzahl(e: dict[str, Any]) -> int:
    return 4 if e.get("stufen") else 1


def punkte_fuer(e: dict[str, Any], stufe: int) -> int:
    """Punkte, die eine erreichte Stufe insgesamt wert ist."""
    if stufe <= 0:
        return 0
    if e.get("stufen"):
        return sum(STUFEN_PUNKTE[: min(stufe, 4)])
    return PUNKTE.get(e.get("tier") or "b", 10)


def max_punkte(e: dict[str, Any]) -> int:
    return punkte_fuer(e, stufen_anzahl(e))


def rang(punkte: int) -> dict[str, Any]:
    """Rang zu den Punkten: Index, Name und der nächste Rang mit Schwelle."""
    i = max(i for i, (_, ab) in enumerate(RAENGE) if punkte >= ab)
    nxt = RAENGE[i + 1] if i + 1 < len(RAENGE) else None
    return {"i": i, "name": RAENGE[i][0], "ab": RAENGE[i][1], "next": nxt[0] if nxt else None, "next_ab": nxt[1] if nxt else None}


def ostern(jahr: int) -> date:
    """Ostersonntag (gregorianisch)."""
    a, b, c = jahr % 19, jahr // 100, jahr % 100
    d, e = b // 4, b % 4
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = c // 4, c % 4
    el = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * el) // 451
    mon = (h + el - 7 * m + 114) // 31
    return date(jahr, mon, (h + el - 7 * m + 114) % 31 + 1)


def adventssonntage(jahr: int) -> list[date]:
    """Die vier Adventssonntage (der 4. ist der letzte Sonntag vor dem 25. Dezember)."""
    w = date(jahr, 12, 24)
    vierter = w - timedelta(days=(w.weekday() + 1) % 7)
    return [vierter - timedelta(days=7 * n) for n in (3, 2, 1, 0)]


def _tag(s: str) -> date | None:
    try:
        return date.fromisoformat(s)
    except (TypeError, ValueError):
        return None


def saison_metriken(besuche: set[str] | list[str], seit: str = "") -> dict[str, int]:
    """Jahreszeiten-Erfolge aus den Tagen mit Besuch in der Lounge (nur Besuche seit dem Start der Erfolge)."""
    tage = {d for d in (_tag(x) for x in besuche) if d}
    out = {"s_nikolaus": 0, "s_silvester": 0, "s_schalttag": 0, "s_ostern": 0, "s_jahrestag": 0, "s_advent": 0}
    s0 = _tag(seit)
    for d in tage:
        md = (d.month, d.day)
        if md == (12, 6):
            out["s_nikolaus"] = 1
        elif md == (12, 31):
            out["s_silvester"] = 1
        elif md == (2, 29):
            out["s_schalttag"] = 1
        if d == ostern(d.year):
            out["s_ostern"] = 1
        if s0 and d.year > s0.year and md == (s0.month, s0.day):
            out["s_jahrestag"] = 1
    for j in {d.year for d in tage}:
        if all(a in tage for a in adventssonntage(j)):
            out["s_advent"] = 1
    return out


def tag_werte(v: list[float]) -> dict[str, float]:
    """Aus einer Energiebuch-Tageszeile (Reihenfolge pv, bat, net, exp, chg, gen, …; kWh) die Zähler des Tages."""
    try:
        pv, bat, net, exp, gen = float(v[0]), float(v[1]), float(v[2]), float(v[3]), float(v[5])
    except (IndexError, TypeError, ValueError):
        return {}
    use = pv + bat + net
    selbst = max(gen - exp, 0.0)
    return {"pv_kwh": max(gen, 0.0), "exp_kwh": max(exp, 0.0), "selbst_kwh": selbst,
            "autark90_tage": 1.0 if use > 0.5 and (pv + bat) / use >= 0.9 else 0.0}


def tag_flags(v: list[float]) -> dict[str, bool]:
    """Besondere Tage aus einer Energiebuch-Tageszeile: 100 % Autarkie (kein Netzbezug bei echtem Verbrauch), Nullsummen-Tag (Bezug und Einspeisung fast gleich)."""
    try:
        pv, bat, net, exp, imp = float(v[0]), float(v[1]), float(v[2]), float(v[3]), float(v[6])
    except (IndexError, TypeError, ValueError):
        return {}
    use = pv + bat + net
    return {"hundert": use > 1.0 and net <= 0.001 and imp <= 0.001, "nullsumme": exp > 0.5 and imp > 0.5 and abs(imp - exp) <= 0.1}


def verlauf_metriken(tage: dict[str, list[float]], start: str, heute: str) -> dict[str, float]:
    """Messgrößen, die über mehrere Tage entstehen – ohne Zustand aus dem Energiebuch gerechnet (nur abgeschlossene Tage seit dem Start).

    rekord_tage: Tage mit neuem PV-Tagesrekord (der erste Tag legt nur die Marke fest) · sonnenwochen: 7 Tage am Stück mit ≥ 70 % Autarkie
    (nicht überlappend) · speicher_tage: Tage, an denen der Speicher geladen wurde · eigen_monate: abgeschlossene Monate mit > 50 % Eigenverbrauch
    · s_neujahr / s_fruehling: Solarstrom am 1. Januar / erster Tag mit > 5 kWh nach dem 20. März · s_sonnenwende: bester Tag des Jahres zwischen
    dem 14. und 28. Juni · s_wintersonne: Januar-Ertrag über dem des Vorjahres (der Vorjahres-Januar darf vor dem Start liegen)."""
    out: dict[str, float] = {"rekord_tage": 0.0, "sonnenwochen": 0.0, "speicher_tage": 0.0, "eigen_monate": 0.0, "s_neujahr": 0.0, "s_fruehling": 0.0,
                             "s_sonnenwende": 0.0, "s_wintersonne": 0.0}
    mon: dict[str, list[float]] = {}
    pvmax, lauf, letzter, jahr_best = 0.0, 0, None, {}
    for tag in sorted(t for t in tage if start <= t < heute):
        d = _tag(tag)
        w = tag_werte(tage[tag])
        if not d or not w:
            continue
        gen = w["pv_kwh"]
        if pvmax > 0 and gen > pvmax:
            out["rekord_tage"] += 1
        pvmax = max(pvmax, gen)
        try:
            if float(tage[tag][4]) > 0.1:
                out["speicher_tage"] += 1
        except (IndexError, TypeError, ValueError):
            pass
        v = tage[tag]
        use = float(v[0]) + float(v[1]) + float(v[2])
        gut = use > 0.5 and (float(v[0]) + float(v[1])) / use >= 0.7
        lauf = (lauf + 1 if letzter is not None and (d - letzter).days == 1 else 1) if gut else 0
        letzter = d
        if lauf >= 7:
            out["sonnenwochen"] += 1
            lauf = 0
        m = mon.setdefault(tag[:7], [0.0, 0.0])
        m[0] += gen
        m[1] += w["selbst_kwh"]
        if (d.month, d.day) == (1, 1) and gen > 0:
            out["s_neujahr"] = 1.0
        if (3, 20) <= (d.month, d.day) <= (6, 20) and gen > 5:
            out["s_fruehling"] = 1.0
        b = jahr_best.get(d.year)
        if b is None or gen > b[0]:
            jahr_best[d.year] = (gen, (d.month, d.day))
    heute_m = heute[:7]
    out["eigen_monate"] = float(sum(1 for k, (g, s) in mon.items() if k < heute_m and g > 10 and s / g > 0.5))
    hd = _tag(heute)
    for j, (_g, md) in jahr_best.items():
        if hd and (hd.year > j or (hd.month, hd.day) > (6, 28)) and (6, 14) <= md <= (6, 28):
            out["s_sonnenwende"] = 1.0
    # Wintersonne: Januar-Summen aus allen vorhandenen Tagen (auch vor dem Start)
    jan: dict[int, list[float]] = {}
    for tag, v in tage.items():
        d = _tag(tag)
        w = tag_werte(v) if d else {}
        if d and w and d.month == 1:
            x = jan.setdefault(d.year, [0.0, 0])
            x[0] += w["pv_kwh"]
            x[1] += 1
    for j, (summe, n) in jan.items():
        vor = jan.get(j - 1)
        if hd and hd >= date(j, 2, 1) and start and tag_ok(start, j) and n >= 25 and vor and vor[1] >= 25 and summe > vor[0]:
            out["s_wintersonne"] = 1.0
    return out


def tag_ok(start: str, jahr: int) -> bool:
    """Der Start der Erfolge liegt nicht nach dem 1. Januar des Jahres (sonst fehlt ein Teil des Januars)."""
    s = _tag(start)
    return bool(s and s <= date(jahr, 1, 1))


def veteranen_bonus(tage: dict[str, list[float]]) -> dict[str, Any]:
    """Einmaliger Bonus aus dem vorhandenen Verlauf: 1 Punkt je 250 kWh PV (höchstens 150), 25 Punkte je volles Jahr Aufzeichnung (höchstens 100).
    Quelle ist das Energiebuch (bis 800 Tage). Nur Punkte, keine Erfolge – gedeckelt auf BONUS_MAX."""
    pv = 0.0
    for v in tage.values():
        w = tag_werte(v)
        pv += w.get("pv_kwh", 0.0)
    jahre = len(tage) // 365
    teile = {"sonne": min(150, int(pv / 250)), "messung": min(100, 25 * jahre)}
    return {"punkte": min(BONUS_MAX, sum(teile.values())), "teile": teile, "tage": len(tage)}


def auswerten(metriken: dict[str, float], stand: dict[str, dict[str, Any]], aktiv: bool, heute: str, katalog: list[dict[str, Any]] = ERFOLGE) -> tuple[dict[str, dict[str, Any]], list[str]]:
    """Neuer Stand und die ids, die eine neue Stufe erreicht haben. Stufen sinken nie; ohne aktives Sponsoring wird nur gemerkt (s), nicht gutgeschrieben (sp)."""
    neu = {k: dict(v) for k, v in stand.items()}
    erreicht: list[str] = []
    for e in katalog:
        m = e.get("metrik")
        if not m or m not in metriken:
            continue
        s = stufe_von(metriken[m], e.get("schwellen"))
        alt = neu.get(e["id"], {"s": 0, "sp": 0})
        if s > alt.get("s", 0):
            alt = {**alt, "s": s, "am": heute}
            erreicht.append(e["id"])
        if aktiv:
            alt["sp"] = alt.get("s", 0)
        alt.setdefault("sp", 0)
        if alt.get("s", 0) > 0 or e["id"] in neu:
            neu[e["id"]] = alt
    return neu, erreicht


def gutschreiben(stand: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """Bei Verlängerung: alles in der Pause Erreichte zählt jetzt."""
    return {k: {**v, "sp": v.get("s", 0)} for k, v in stand.items()}


def punkte(stand: dict[str, dict[str, Any]], bonus: int = 0, challenge: int = 0, katalog: list[dict[str, Any]] = ERFOLGE) -> int:
    by = {e["id"]: e for e in katalog}
    return sum(punkte_fuer(by[k], v.get("sp", 0)) for k, v in stand.items() if k in by) + max(0, bonus) + max(0, challenge)


def pausiert(stand: dict[str, dict[str, Any]], katalog: list[dict[str, Any]] = ERFOLGE) -> int:
    """Punkte, die auf die Verlängerung warten (Vorschau: „Du hättest schon …“)."""
    by = {e["id"]: e for e in katalog}
    return sum(punkte_fuer(by[k], v.get("s", 0)) - punkte_fuer(by[k], v.get("sp", 0)) for k, v in stand.items() if k in by)


def challenge_waehlen(monat: str, stand: dict[str, dict[str, Any]], katalog: list[dict[str, Any]] = ERFOLGE) -> str | None:
    """Challenge des Monats: ein messbarer Erfolg, dessen nächste Stufe noch offen ist – für alle im selben Monat gleich gewählt (aus dem Monatsnamen)."""
    kand = sorted(e["id"] for e in katalog if e.get("metrik") and e.get("stufen") and stand.get(e["id"], {}).get("s", 0) < 4)
    if not kand:
        return None
    h = int(hashlib.sha256(monat.encode()).hexdigest(), 16)
    return kand[h % len(kand)]


def _kanon(d: Any) -> str:
    return json.dumps(d, sort_keys=True, ensure_ascii=False, separators=(",", ":"))


def pruefsumme(daten: dict[str, Any]) -> str:
    return hashlib.sha256(_kanon({k: v for k, v in daten.items() if k != "summe"}).encode()).hexdigest()[:16]


def exportieren(start: str, stand: dict[str, dict[str, Any]], bonus: dict[str, Any], besuche: list[str], katalog: list[dict[str, Any]] = ERFOLGE) -> dict[str, Any]:
    """Datei zum Sichern: nur Stände und Daten – keine Messwerte, kein Name, keine Sensoren."""
    ids = {e["id"] for e in katalog}
    d = {"v": EXPORT_VERSION, "start": start, "stand": {k: {"s": int(v.get("s", 0)), "am": str(v.get("am") or "")} for k, v in stand.items() if k in ids and v.get("s", 0) > 0},
         "bonus": {"punkte": int(bonus.get("punkte", 0)), "am": str(bonus.get("am") or "")} if bonus else {}, "besuche": sorted(besuche)[-BESUCHE_MAX:]}
    d["summe"] = pruefsumme(d)
    return d


def importieren(daten: Any, stand: dict[str, dict[str, Any]], bonus: dict[str, Any], besuche: list[str], start: str,
                katalog: list[dict[str, Any]] = ERFOLGE) -> tuple[dict[str, Any] | None, str]:
    """Datei einlesen: je Erfolg gilt der höhere Stand, nichts wird ersetzt; der Bonus wird nie doppelt vergeben. Rückgabe (neuer Zustand, Fehlertext)."""
    if not isinstance(daten, dict) or daten.get("v") != EXPORT_VERSION or not isinstance(daten.get("stand"), dict):
        return None, "Das ist keine Erfolge-Datei"
    if daten.get("summe") != pruefsumme(daten):
        return None, "Die Datei ist beschädigt (Prüfsumme stimmt nicht)"
    by = {e["id"]: e for e in katalog}
    neu = {k: dict(v) for k, v in stand.items()}
    for k, v in daten["stand"].items():
        if k not in by or not isinstance(v, dict):
            continue
        try:
            s = max(0, min(int(v.get("s", 0)), stufen_anzahl(by[k])))
        except (TypeError, ValueError):
            continue
        if s > neu.get(k, {}).get("s", 0):
            neu[k] = {"s": s, "sp": neu.get(k, {}).get("sp", 0), "am": str(v.get("am") or "")[:10]}
    b = dict(bonus)
    ib = daten.get("bonus") or {}
    if not b.get("punkte") and not b.get("am") and isinstance(ib, dict) and ib.get("punkte"):
        b = {"punkte": max(0, min(int(ib.get("punkte", 0)), BONUS_MAX)), "am": str(ib.get("am") or "")[:10], "teile": {}}
    tage = sorted({str(x)[:10] for x in list(besuche) + list(daten.get("besuche") or []) if _tag(str(x)[:10])})[-BESUCHE_MAX:]
    st = min([x for x in (start, str(daten.get("start") or "")[:10]) if _tag(x)] or [start])
    return {"stand": neu, "bonus": b, "besuche": tage, "start": st}, ""
