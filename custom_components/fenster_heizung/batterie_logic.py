"""Modul 13 Batteriespeicher: reine Logik (ohne Home Assistant, damit testbar).

Fünf Betriebsarten gelten für jeden Speicher. Dazu kommt der Sparpilot: Er wählt Schritt für Schritt selbst eine davon (batterie_plan.py). Ein Treiber (batterie_treiber.py) übersetzt sie in Befehle. Die schnelle Regelung
auf den Zähler macht immer der Speicher selbst, Modul 13 wählt nur die Betriebsart.
"""
from __future__ import annotations

import re
from typing import Any

MODI = ("auto", "pv", "haus", "halten", "netz")
NAMEN = {"auto": "Automatik", "pv": "PV laden", "haus": "Haus aus Batterie", "halten": "Halten", "netz": "Netzladen", "plan": "Sparpilot"}
GRUND = ("auto", "plan", "pv", "haus", "halten")   # dauerhaft wählbar; Netzladen läuft nur bis zum Ziel
NETZ_MAX_H = 8                             # spätestens dann ist Schluss, auch wenn der Ladestand nicht ankommt
VERBUNDEN = (10, 11, 12)
P1_ALT_S = 300
TREIBER = ("zendure", "eigen")
STELLBAR = re.compile(r"^(select|input_select|switch|input_boolean|number|input_number|script)\.[a-z0-9_]{1,200}$")
MAX_SCHRITTE = 3
LEISTUNG = ("w", "-w")                     # Platzhalter in einem Schritt: eingestellte Ladeleistung, plus oder minus
Schritt = tuple[str, Any]                  # (Entität, Wert): Option, "on"/"off", Zahl oder "run" für ein Skript


def _i(v: Any, lo: int, hi: int, d: int) -> int:
    try:
        return int(min(hi, max(lo, float(v))))
    except (TypeError, ValueError, OverflowError):
        return d


def preis_sauber(raw: Any) -> dict[str, Any]:
    """Regeln des Sparpiloten."""
    r = raw if isinstance(raw, dict) else {}
    wirk = _i(r.get("wirk"), 60, 98, 80)
    art = r.get("wirk_art") if r.get("wirk_art") in ("auto", "selbst") else "selbst" if wirk != 80 else "auto"    # bis n20 gab es nur den Wert von Hand
    return {"vorteil": _i(r.get("vorteil"), 1, 30, 5), "wirk": wirk, "wirk_art": art,
            "raus_w": _i(r.get("raus_w"), 200, 20000, 3000)}


def wissen_sauber(raw: Any) -> dict[str, bool]:
    """Was der Sparpilot berücksichtigt, ab Werk alles."""
    r = raw if isinstance(raw, dict) else {}
    return {k: r.get(k) is not False for k in ("wetter", "messen", "prognose", "schonen", "negativ")}


def reserve_sauber(raw: Any) -> dict[str, Any]:
    r = raw if isinstance(raw, dict) else {}
    return {"an": r.get("an") is True, "pct": _i(r.get("pct"), 5, 80, 15), "sturm": _i(r.get("sturm"), 5, 100, 40)}


def groesse_sauber(raw: Any) -> dict[str, Any]:
    r = raw if isinstance(raw, dict) else {}
    try:
        kwh = round(min(200.0, max(0.0, float(r.get("kwh") or 0))), 2)
    except (TypeError, ValueError):
        kwh = 0.0
    return {"art": "selbst" if r.get("art") == "selbst" and kwh >= 0.3 else "auto", "kwh": kwh}


def melden_sauber(raw: Any) -> dict[str, Any]:
    """Meldungen aufs Handy: Störungen ab Werk an, „Netzladen fertig“ aus. Ohne Empfänger gelten die aus dem Hausplan oder Modul 8."""
    r = raw if isinstance(raw, dict) else {}
    to = r.get("to") if isinstance(r.get("to"), list) else []
    return {"an": r.get("an") is not False, "fertig": r.get("fertig") is True, "to": list(dict.fromkeys(x for x in to if isinstance(x, str) and re.match(r"^notify\.[a-z0-9_]{1,200}$", x)))[:6]}


def sauber(raw: Any) -> dict[str, Any]:
    """Einstellungen prüfen. Ohne ausdrückliches Einschalten steuert das Modul nichts."""
    r = raw if isinstance(raw, dict) else {}
    if r.get("modus", "auto") == "auto" and isinstance(r.get("preis"), dict) and r["preis"].get("stufe") == "steuern":
        r = {**r, "modus": "plan"}   # bis n14 war das ein Zusatz zur Automatik
    return {
        "steuern": r.get("steuern") is True,
        "modus": r.get("modus") if r.get("modus") in GRUND else "auto",
        "auto_sperre": r.get("auto_sperre") is not False,
        "auto_netz": r.get("auto_netz") is True,
        "melden": melden_sauber(r.get("melden")),
        "netz_w": _i(r.get("netz_w"), 100, 10000 if r.get("treiber") == "eigen" else 1200, 800),
        "netz_ziel": _i(r.get("netz_ziel"), 20, 100, 80),
        "preis": preis_sauber(r.get("preis")),
        "wissen": wissen_sauber(r.get("wissen")),
        "reserve": reserve_sauber(r.get("reserve")),
        "groesse": groesse_sauber(r.get("groesse")),
        "kauf": _i(r.get("kauf"), 0, 100000, 0),
        "treiber": r.get("treiber") if r.get("treiber") in TREIBER else "zendure",
        "eigen": eigen_sauber(r.get("eigen")),
    }


def schritte_sauber(raw: Any) -> list[dict[str, Any]]:
    """Schritte einer Betriebsart prüfen. Was nicht zur Art der Entität passt, fällt weg."""
    out: list[dict[str, Any]] = []
    for x in raw if isinstance(raw, list) else []:
        e, v = (x.get("e"), x.get("v")) if isinstance(x, dict) else (None, None)
        if not isinstance(e, str) or not STELLBAR.match(e):
            continue
        dom = e.split(".")[0]
        if dom == "script":
            v = "run"
        elif dom in ("switch", "input_boolean"):
            if v not in ("on", "off"):
                continue
        elif dom in ("number", "input_number"):
            if v not in LEISTUNG:
                try:
                    v = float(v)
                except (TypeError, ValueError):
                    continue
                if v != v or abs(v) > 1e6:
                    continue
        elif not isinstance(v, str) or not v or len(v) > 100:
            continue
        out.append({"e": e, "v": v})
    return out[:MAX_SCHRITTE]


def eigen_sauber(raw: Any) -> dict[str, Any]:
    r = raw if isinstance(raw, dict) else {}
    a = r.get("arten") if isinstance(r.get("arten"), dict) else {}
    return {"name": re.sub(r"[<>\"'&]", "", str(r.get("name") or "").strip())[:30], "arten": {m: s for m in MODI if (s := schritte_sauber(a.get(m)))}}


def eigen_soll(eigen: dict[str, Any], modus: str, watt: int, einheit: dict[str, str]) -> tuple[Schritt, ...] | None:
    """Schritte einer Betriebsart mit eingesetzter Ladeleistung (kW, wenn die Entität in kW zählt)."""
    S = eigen["arten"].get(modus)
    if not S:
        return None

    def wert(e: str, v: Any) -> Any:
        if v not in LEISTUNG:
            return v
        w = abs(float(watt)) / (1000 if einheit.get(e) == "kW" else 1)
        return -w if v == "-w" else w

    return tuple((x["e"], wert(x["e"], x["v"])) for x in S)


def gleich(ist: str | None, soll: Any) -> bool:
    """Steht die Entität schon auf dem gewünschten Wert?"""
    if ist is None:
        return False
    if isinstance(soll, (int, float)):
        try:
            return abs(float(ist) - soll) <= max(0.005, abs(soll) * 0.005)
        except ValueError:
            return False
    return ist == soll


def eigen_pruefen(eigen: dict[str, Any], stand: dict[str, dict[str, Any]], soc: float | None, akku_w: bool) -> list[dict[str, str]]:
    """Einrichtung eines eigenen Speichers. stand: Entität → {"da", "name", "opts"}."""
    out: list[dict[str, str]] = []
    A = eigen["arten"]
    if not A.get("auto"):
        out.append({"id": "auto", "art": "fehler", "t": "Automatik", "u": "Noch nicht zugeordnet. Ohne sie weiß Modul 13 nicht, wie dein Speicher wieder selbst regelt."})
    for e in dict.fromkeys(x["e"] for S in A.values() for x in S):
        s = stand.get(e) or {}
        if not s.get("da"):
            out.append({"id": e, "art": "fehler", "t": s.get("name") or e, "u": "Meldet sich gerade nicht oder fehlt in Home Assistant."})
            continue
        if weg := [x["v"] for S in A.values() for x in S if x["e"] == e and s.get("opts") is not None and x["v"] not in s["opts"]]:
            out.append({"id": e, "art": "fehler", "t": s.get("name") or e, "u": f"Die Option „{weg[0]}“ gibt es nicht mehr. Ordne sie neu zu."})
    if not out:
        out.append({"id": "arten", "art": "gut", "t": eigen["name"] or "Eigener Speicher", "u": "Zugeordnet: " + ", ".join(NAMEN[m] for m in A)})
    if soc is None:
        out.append({"id": "soc", "art": "warnung", "t": "Ladestand", "u": "Fehlt. Wähle ihn unter Haus › Energiequellen, sonst geht Netzladen nicht."})
    if A.get("netz") and not akku_w:
        out.append({"id": "akku", "art": "warnung", "t": "Leistung der Batterie", "u": "Fehlt unter Haus › Energiequellen. Modul 13 kann dann nicht prüfen, ob beim Netzladen wirklich geladen wird."})
    if any(x["e"].startswith("script.") for S in A.values() for x in S):
        out.append({"id": "skript", "art": "warnung", "t": "Skripte", "u": "Modul 13 startet sie, kann aber nicht prüfen, ob der Speicher folgt."})
    return out


def befehl(modus: str, optionen: list[str], watt: int = 0) -> tuple[str, int | None] | None:
    """Betriebsart → (Option des Zendure Managers, manuelle Leistung in W oder None). None = kann diese Version nicht.
    Vorzeichen der manuellen Leistung im Manager: plus = entladen, minus = laden."""
    wahl = {"auto": ("smart",), "pv": ("store_solar", "smart_charging"), "haus": ("smart_discharging",), "halten": ("manual",), "netz": ("manual",)}.get(modus, ())
    op = next((o for o in wahl if o in optionen), None)
    if op is None:
        return None
    return op, (-abs(int(watt)) if modus == "netz" else 0) if op == "manual" else None


def moeglich(optionen: list[str]) -> list[str]:
    return [m for m in MODI if befehl(m, optionen, 100) is not None]


def mit_plan(kann: list[str]) -> list[str]:
    """Der Sparpilot braucht die Automatik und mindestens einen Eingriff."""
    return [kann[0], "plan", *kann[1:]] if kann[:1] == ["auto"] and {"netz", "pv", "halten"} & set(kann) else kann


def erkennen(option: str | None, watt: float | None) -> str:
    """Was der Manager gerade tut, als Betriebsart (leer = aus oder eine Leistung, die wir nicht kennen)."""
    if option == "manual":
        return "halten" if not watt else "netz" if watt < 0 else ""
    return {"smart": "auto", "store_solar": "pv", "smart_charging": "pv", "smart_discharging": "haus"}.get(option or "", "")


def entscheiden(cfg: dict[str, Any], netz: dict[str, Any] | None, jetzt: float, soc: float | None, auto_laedt: bool, sperre_aus: bool = False, plan_haelt: str = "", reserve: str = "") -> tuple[str, str]:
    """(Betriebsart, Grund). Grund: wahl | auto_laedt | netz | preis (der Sparpilot hält oder lädt) | reserve. plan_haelt: Betriebsart zum Halten. Ein laufendes Netzladen pausiert, solange das Auto lädt,
    außer „auto_netz“ erlaubt beides zugleich (ins Auto entlädt er dabei nie)."""
    ziel = "netz" if netz else cfg["modus"]
    plan = ziel == "plan"
    if plan:
        ziel = "auto"
    if auto_laedt and cfg["auto_sperre"] and not sperre_aus and ziel in (("auto", "haus") if cfg.get("auto_netz") else ("auto", "haus", "netz")):
        return "halten", "auto_laedt"
    if reserve and ziel in ("auto", "haus"):    # Notfall-Reserve: nur noch laden, nichts abgeben
        return reserve, "reserve"
    if plan and plan_haelt:
        return plan_haelt, "preis"
    return ziel, ("preis" if netz.get("plan") else "netz") if netz else "wahl"


def netz_ende(netz: dict[str, Any] | None, jetzt: float, soc: float | None, p1_alt: float | None = 0) -> str:
    """Warum das Netzladen jetzt endet (leer = läuft weiter)."""
    if not netz:
        return ""
    if soc is None:
        return "Der Ladestand fehlt"
    if soc >= netz["ziel"]:
        return f"{netz['ziel']} % sind erreicht"
    if jetzt >= netz["bis"]:
        return "Das günstige Fenster ist vorbei" if netz.get("plan") else f"Nach {NETZ_MAX_H} Stunden ist Schluss"
    if (p1_alt or 0) > P1_ALT_S:   # der Manager schaltet nur, wenn der Zähler sich meldet
        return "Der Zähler meldet sich nicht mehr"
    return ""


def laedt_zu_wenig(ist: float | None, soll_w: float, soc: float | None, ziel: float) -> bool:
    """Kommt beim Netzladen nichts an? Kurz vor voll drosselt jeder Akku, das zählt nicht."""
    return ist is not None and soc is not None and soc < min(ziel - 2, 90) and ist < max(40.0, soll_w * 0.25)


def vorzeichen_falsch(p1_w: float | None, bezug_w: float | None) -> bool:
    """Zählt der P1-Sensor andersherum als die Netzleistung aus den Haus-Werten? Nur bei klaren Werten."""
    return p1_w is not None and bezug_w is not None and min(abs(p1_w), abs(bezug_w)) >= 200 and p1_w * bezug_w < 0


def pruefen(d: dict[str, Any]) -> list[dict[str, str]]:
    """Einrichtungs-Prüfung: [{"id", "art": gut|warnung|fehler, "t", "u"}]. Bei „fehler“ wird nichts geschaltet."""
    out: list[dict[str, str]] = []

    def z(i: str, art: str, t: str, u: str) -> None:
        out.append({"id": i, "art": art, "t": t, "u": u})

    if not d.get("manager"):
        z("manager", "fehler", "Zendure Manager", "Nicht gefunden. Installiere die Zendure-Integration über HACS und melde den Speicher dort an.")
        return out
    if d.get("op") in (None, "unavailable", "unknown"):
        z("manager", "fehler", "Zendure Manager", "Meldet sich gerade nicht.")
    else:
        z("manager", "gut", "Zendure Manager", "Gefunden")
    p = d.get("p1") or {}
    if not p.get("ent"):
        z("p1", "fehler", "Zähler im Zendure Manager", "In den Optionen der Zendure-Integration ist kein P1-Sensor eingetragen.")
    elif not p.get("da"):
        z("p1", "fehler", "Zähler im Zendure Manager", f"{p['ent']} gibt es nicht. Trage in den Optionen der Zendure-Integration deinen Netz-Sensor ein.")
    elif p.get("w") is None:
        z("p1", "fehler", "Zähler im Zendure Manager", f"{p.get('name') or p['ent']} liefert gerade keine Zahl.")
    elif d.get("verdreht"):
        z("p1", "fehler", "Zähler im Zendure Manager", "Das Vorzeichen ist verdreht. Bezug muss plus sein, Einspeisung minus.")
    elif (p.get("alt") or 0) > P1_ALT_S:
        z("p1", "warnung", "Zähler im Zendure Manager", f"Letzter Wert vor {round(p['alt'] / 60)} Minuten. Ohne neue Werte regelt der Speicher nicht.")
    else:
        w = round(p["w"])
        z("p1", "gut", "Zähler im Zendure Manager", f"{p.get('name') or p['ent']}: {'Bezug' if w >= 0 else 'Einspeisung'} {abs(w)} W")
    G = d.get("geraete") or []
    if not G:
        z("geraet", "fehler", "Speicher", "Der Zendure Manager kennt noch kein Gerät.")
    for g in G:
        n, s = g["name"], g.get("status")
        if g.get("sicherung") == "unused":
            z("sicherung", "fehler", f"{n}: Sicherungsgruppe", "Steht auf „Nicht verwendet“. Ohne Gruppe lässt der Manager das Gerät aus.")
        elif s == 2:
            z("hems", "fehler", f"{n}: HEMS", "In der Zendure-App regelt noch HEMS. Schalte es dort aus, sonst arbeiten zwei gegeneinander.")
        elif s == 1:
            z("geraet", "warnung", n, "Kalibriert sich gerade und folgt so lange nicht.")
        elif s in VERBUNDEN:
            z("geraet", "gut", n, "Verbunden")
        else:
            z("geraet", "fehler", n, "Nicht verbunden")
    if d.get("soc") is None:
        z("soc", "warnung", "Ladestand", "Fehlt. Netzladen geht erst mit Ladestand.")
    return out


def bereit(P: list[dict[str, str]]) -> bool:
    return not any(x["art"] == "fehler" for x in P)
