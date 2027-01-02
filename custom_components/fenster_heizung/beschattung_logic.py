"""Modul 6: reine Rechnung (ohne Home Assistant) – Einstellungen prüfen, Stellung umrechnen, Sonnenbahn, Schutzregeln.

Stellung: 0 = offen, 100 = zu, wie man es am Fenster sieht. Home Assistant zählt andersherum (100 = offen).
"""
from __future__ import annotations

import hashlib
import math
import re
from datetime import date, datetime, timedelta, timezone
from typing import Any

try:
    from .markise_logic import liste as _markisen
    from .fassade_logic import sauber as _haus
except ImportError:                     # im Test ohne Paket geladen
    from markise_logic import liste as _markisen  # type: ignore[no-redef]
    from fassade_logic import sauber as _haus  # type: ignore[no-redef]

SEITEN = ("O", "S", "W", "N")
RICHTUNGEN = {"N": 0, "NO": 45, "O": 90, "SO": 135, "S": 180, "SW": 225, "W": 270, "NW": 315}
STURM = ("aus", "naeher", "auf")
MAX = 40
STUFEN = ("aus", "zeigen", "steuern")
AUF, AB = ("hell", "zeit", "nie"), ("dunkel", "zeit", "nie")
QUELLEN = ("auto", "sensor", "pv", "wetter")   # woher Modul 6 weiß, ob die Sonne wirklich scheint
HELL = -3             # Sonnenhöhe in Grad, ab der es hell genug ist, etwa 20 Minuten vor Sonnenaufgang
RUHE_BIS_H = 4        # „bis zum nächsten Morgen“
LAENDER = ("", "BW", "BY", "BE", "BB", "HB", "HH", "HE", "MV", "NI", "NW", "RP", "SL", "SN", "ST", "SH", "TH", "AT", "-")   # "" = bundesweit, "-" = keine Feiertage
BREIT = 80            # so weit seitlich darf die Sonne noch auf ein Fenster scheinen, in Grad
FROST_C = 4           # Vorgabe: darunter fährt nach Nässe nichts von selbst (Anleitungen der Hersteller)
NASS_H = 12           # Vorgabe: so viele Stunden nach Regen oder Schnee
SCHNEE = ("snowy", "snowy-rainy", "hail")
KEIN_ROLLLADEN = ("garage", "gate", "door", "damper", "window")   # Geräteklassen, die nie gefahren werden
_TOR = re.compile(r"(?<!fenster)\btor\b|garagen?tor|hoftor|einfahrtstor|gartentor|garage|schranke|\bgate\b", re.I)
_MARKISE = re.compile(r"markise|awning|sonnensegel|pergola", re.I)
_JALOUSIE = re.compile(r"jalousie|raffstore|screen|stoffrollo|textil|zip", re.I)
_TUER = re.compile(r"t[üu]e?r|terrasse|balkon|door", re.I)
_UHR = re.compile(r"^([01]?\d|2[0-3]):([0-5]\d)(?::\d\d)?$")
_SENSOR = re.compile(r"^sensor\.[a-z0-9_]+$")
_COVER, _BIN = re.compile(r"^cover\.[a-z0-9_]+$"), re.compile(r"^binary_sensor\.[a-z0-9_]+$")


# ---------------------------------------------------------------- Einstellungen
def _zahl(v: Any, lo: float, hi: float, d: float) -> float:
    try:
        x = float(v)
    except (TypeError, ValueError):
        return d
    return min(hi, max(lo, x)) if math.isfinite(x) else d


def laden_sauber(x: Any) -> dict[str, Any] | None:
    """Ein Rollladen: e Antrieb, seite "" = aus dem Raum, kontakt "" = aus dem Raum, probe "" (offen) | "ok" | "um" (läuft andersherum), zeit = Sekunden von oben bis unten."""
    if not isinstance(x, dict) or not isinstance(x.get("e"), str) or not _COVER.match(x["e"]):
        return None
    k = x.get("kontakt")
    return {"e": x["e"], "name": str(x.get("name") or "").strip()[:40], "seite": x.get("seite") if x.get("seite") in RICHTUNGEN else "",
            "kontakt": k if isinstance(k, str) and (k == "-" or _BIN.match(k)) else "", "tuer": bool(x.get("tuer")), "geschuetzt": bool(x.get("geschuetzt")),
            "probe": x.get("probe") if x.get("probe") in ("ok", "um") else "", "zeit": int(_zahl(x.get("zeit"), 0, 180, 0)), "hitze": x.get("hitze") is not False, "wind": int(_zahl(x.get("wind"), 0, 90, 0))}


def _wahl(v: Any, L: tuple[str, ...], d: str) -> str:
    return v if v in L else d


def _uhr(v: Any, d: str) -> str:
    m = _UHR.match(v) if isinstance(v, str) else None
    return f"{int(m[1]):02d}:{m[2]}" if m else d


def zeiten_sauber(z: Any, da: set[str]) -> dict[str, Any]:
    """Morgens und abends: Stufe, Zeiten fürs Haus, Ausnahmen je Rollladen (höchstens eine je Rollladen)."""
    z = z if isinstance(z, dict) else {}
    a, b = (z.get(k) if isinstance(z.get(k), dict) else {} for k in ("auf", "ab"))
    aus: list[dict[str, Any]] = []
    for x in z.get("aus") if isinstance(z.get("aus"), list) else []:
        if isinstance(x, dict) and x.get("e") in da and x["e"] not in {y["e"] for y in aus}:
            aus.append({"e": x["e"], "auf": _wahl(x.get("auf"), ("haus", *AUF), "haus"), "aufz": _uhr(x.get("aufz"), "07:30"), "ab": _wahl(x.get("ab"), ("haus", *AB), "haus"), "abz": _uhr(x.get("abz"), "19:30")})
    return {"stufe": _wahl(z.get("stufe"), STUFEN, "aus"), "auf": {"art": _wahl(a.get("art"), AUF, "hell"), "wk": _uhr(a.get("wk"), "06:45"), "we": _uhr(a.get("we"), "08:30")},
            "ab": {"art": _wahl(b.get("art"), AB, "dunkel"), "spaet": _uhr(b.get("spaet"), "22:00")}, "aus": aus}


def hitze_sauber(h: Any) -> dict[str, Any]:
    """Hitze: ab welchem Tageshöchstwert, wie weit zu, ab welcher Raumtemperatur, wie viele Minuten Wolken vor dem Öffnen."""
    h = h if isinstance(h, dict) else {}
    return {"stufe": _wahl(h.get("stufe"), STUFEN, "aus"), "ab": int(_zahl(h.get("ab"), 18, 38, 25)), "zu": int(_zahl(h.get("zu"), 30, 100, 70)), "raum": _zahl(h.get("raum"), 15, 30, 22),
            "weg": int(_zahl(h.get("weg"), 10, 120, 30))}


def waerme_sauber(w: Any) -> dict[str, Any]:
    w = w if isinstance(w, dict) else {}
    return {"stufe": _wahl(w.get("stufe"), STUFEN, "aus"), "unter": int(_zahl(w.get("unter"), 0, 20, 12))}


def frost_sauber(f: Any) -> dict[str, Any]:
    """Frost und Nässe: an, unter welcher Temperatur, wie viele Stunden nach Regen oder Schnee."""
    f = f if isinstance(f, dict) else {}
    return {"an": f.get("an") is not False, "unter": int(_zahl(f.get("unter"), 0, 5, FROST_C)), "std": int(_zahl(f.get("std"), 2, 12, NASS_H))}


def umzug_sauber(u: Any) -> dict[str, Any]:
    """Was Modul 9 vor dem Umzug gefahren hat, für den Rückweg."""
    u = u if isinstance(u, dict) else {}
    return {"liste": [e for e in u.get("liste") or [] if isinstance(e, str) and _COVER.match(e)][:MAX], "auto": bool(u.get("auto"))}


def sauber(c: Any) -> dict[str, Any]:
    c = c if isinstance(c, dict) else {}
    L: list[dict[str, Any]] = []
    for x in c.get("laeden") if isinstance(c.get("laeden"), list) else []:
        s = laden_sauber(x)
        if s and s["e"] not in {y["e"] for y in L} and len(L) < MAX:
            L.append(s)
    h = c.get("weg") if isinstance(c.get("weg"), dict) else {}
    mk = _markisen(c.get("markisen"))
    return {"haus": _haus(c.get("haus"), L, mk), "laeden": L, "schatten": int(_zahl(c.get("schatten"), 30, 90, 70)), "sturm": c.get("sturm") if c.get("sturm") in STURM else "aus",
            "weg": {s: int(_zahl(h.get(s), 0, 60, 0)) for s in SEITEN}, "melden": bool(c.get("melden", True)),
            "hinweis": bool(c.get("hinweis")), "pause": _wahl(c.get("pause"), ("morgen", "naechste"), "morgen"), "land": _wahl(c.get("land"), LAENDER, ""),
            "frost": frost_sauber(c.get("frost")), "hitze": hitze_sauber(c.get("hitze")), "waerme": waerme_sauber(c.get("waerme")), "rauch": bool(c.get("rauch")),
            "urlaub": {"stufe": _wahl((c.get("urlaub") if isinstance(c.get("urlaub"), dict) else {}).get("stufe"), STUFEN, "aus")}, "markisen": mk,
            "quelle": _wahl(c.get("quelle"), QUELLEN, "auto"), "sensor": c["sensor"] if isinstance(c.get("sensor"), str) and _SENSOR.match(c["sensor"]) else "",
            "umzug": _wahl(c.get("umzug"), ("", "nein", "ja"), ""), "umzug_alt": umzug_sauber(c.get("umzug_alt")),
            "zeiten": zeiten_sauber(c.get("zeiten"), {x["e"] for x in L})}


# ---------------------------------------------------------------- Antriebe
def ist_tor(klasse: Any, *namen: str) -> bool:
    """Tore, Türen und Klappen werden nie angeboten und nie gefahren. Im Zweifel gilt es als Tor."""
    if klasse in KEIN_ROLLLADEN:
        return True
    return klasse not in ("shutter", "blind", "shade", "curtain", "awning") and bool(_TOR.search(" ".join(n.replace("_", " ").replace(".", " ") for n in namen)))


def ist_markise(klasse: Any, *namen: str) -> bool:
    return klasse == "awning" or bool(_MARKISE.search(" ".join(namen)))


def windgrenze(klasse: Any, *namen: str) -> int:
    """Vorschlag für Außenjalousien und Stoffrollos: Sie vertragen weniger Wind als Rollläden. 0 = keine eigene Grenze."""
    return 45 if klasse in ("blind", "shade") or (klasse != "shutter" and _JALOUSIE.search(" ".join(namen))) else 0


def ist_tuer(*namen: str) -> bool:
    return bool(_TUER.search(" ".join(namen)))


def zu(zustand: str, position: Any, um: bool = False) -> int | None:
    """Wie weit zu, 0–100. Ohne Prozentangabe nur 0 oder 100, None = unbekannt."""
    if isinstance(position, (int, float)) and not isinstance(position, bool) and 0 <= position <= 100:
        return round(position if um else 100 - position)
    w = {"open": 0, "closed": 100}.get(zustand)
    return None if w is None else 100 - w if um else w


def position(ziel: int, um: bool = False) -> int:
    """Ziel „zu %“ → Position für Home Assistant."""
    return ziel if um else 100 - ziel


def dienst(runter: bool, um: bool = False) -> str:
    return "close_cover" if runter != um else "open_cover"


# ---------------------------------------------------------------- Sonne
def sonne(ts: float, breite: float, laenge: float) -> tuple[float, float]:
    """(Höhe, Azimut) in Grad, Azimut 0 = Norden, 90 = Osten. Genau auf etwa 0,3 Grad, das reicht für Fenster."""
    t = datetime.fromtimestamp(ts, timezone.utc)
    n = ts / 86400 + 2440587.5 - 2451545.0
    L, g = math.radians((280.460 + 0.9856474 * n) % 360), math.radians((357.528 + 0.9856003 * n) % 360)
    lam, eps = L + math.radians(1.915 * math.sin(g) + 0.020 * math.sin(2 * g)), math.radians(23.439 - 0.0000004 * n)
    ra, dek = math.atan2(math.cos(eps) * math.sin(lam), math.cos(lam)), math.asin(math.sin(eps) * math.sin(lam))
    gmst = (6.697375 + 0.0657098242 * n + t.hour + t.minute / 60 + t.second / 3600) % 24
    w, b = math.radians(gmst * 15 + laenge) - ra, math.radians(breite)
    h = math.asin(math.sin(b) * math.sin(dek) + math.cos(b) * math.cos(dek) * math.cos(w))
    a = math.atan2(-math.sin(w), math.tan(dek) * math.cos(b) - math.sin(b) * math.cos(w))
    return math.degrees(h), math.degrees(a) % 360


def mond(ts: float, breite: float, laenge: float) -> tuple[float, float, float]:
    """(Höhe, Azimut, Alter) in Grad. Alter = Abstand zur Sonne auf der Ekliptik: 0 Neumond, 90 zunehmender Halbmond, 180 Vollmond, 270 abnehmender Halbmond.

    Kurze Reihe aus dem Astronomical Almanac, genau auf etwa 0,3 Grad. Der Mond ist nah, deshalb zählt auch, wo auf der Erde man steht (Parallaxe)."""
    n = ts / 86400 + 2440587.5 - 2451545.0
    T, r = n / 36525, math.radians
    s, c = lambda a, b: math.sin(r((a + b * T) % 360)), lambda a, b: math.cos(r((a + b * T) % 360))  # noqa: E731
    lam = 218.32 + 481267.881 * T + 6.29 * s(135.0, 477198.87) - 1.27 * s(259.3, -413335.36) + 0.66 * s(235.7, 890534.22) + 0.21 * s(269.9, 954397.74) - 0.19 * s(357.5, 35999.05) - 0.11 * s(186.5, 966404.03)
    bet = 5.13 * s(93.3, 483202.02) + 0.28 * s(228.2, 960400.89) - 0.28 * s(318.3, 6003.15) - 0.17 * s(217.6, -407332.21)
    par = 0.9508 + 0.0518 * c(135.0, 477198.87) + 0.0095 * c(259.3, -413335.36) + 0.0078 * c(235.7, 890534.22) + 0.0028 * c(269.9, 954397.74)
    g = r((357.528 + 0.9856003 * n) % 360)
    so = 280.460 + 0.9856474 * n + 1.915 * math.sin(g) + 0.020 * math.sin(2 * g)
    eps, L, B = r(23.439 - 0.0000004 * n), r(lam % 360), r(bet)
    x, y, z = math.cos(B) * math.cos(L), math.cos(eps) * math.cos(B) * math.sin(L) - math.sin(eps) * math.sin(B), math.sin(eps) * math.cos(B) * math.sin(L) + math.cos(eps) * math.sin(B)
    ort, b, e = r((280.46062 + 360.98564737 * n + laenge) % 360), r(breite), math.sin(r(par))      # vom Erdmittelpunkt zum Standort
    x, y, z = x - e * math.cos(b) * math.cos(ort), y - e * math.cos(b) * math.sin(ort), z - e * math.sin(b)
    w, dek = ort - math.atan2(y, x), math.atan2(z, math.hypot(x, y))
    h = math.asin(max(-1.0, min(1.0, math.sin(b) * math.sin(dek) + math.cos(b) * math.cos(dek) * math.cos(w))))
    a = math.atan2(-math.sin(w), math.tan(dek) * math.cos(b) - math.sin(b) * math.cos(w))
    return math.degrees(h), math.degrees(a) % 360, (lam - so) % 360


def mondbahn(tag0: datetime, breite: float, laenge: float, minuten: int = 20) -> list[list[float]]:
    """[[Zeitstempel, Höhe, Azimut, Alter], …] von gestern Morgen bis übermorgen Mittag, damit jeder Bogen von Aufgang bis Untergang ganz drin ist."""
    a, out = tag0.timestamp() - 18 * 3600, []
    for i in range(60 * 60 // minuten + 1):
        t = a + i * minuten * 60
        out.append([int(t), *(round(v, 1) for v in mond(t, breite, laenge))])
    return out


def abstand(a: float, b: float) -> float:
    return abs((a - b + 180) % 360 - 180)


def hauptseite(richtung: str) -> str:
    """Fassade für ein Fenster: SO zählt zur Ostseite, SW zur Westseite, NO/NW zur Nordseite."""
    return {"N": "N", "NO": "N", "O": "O", "SO": "O", "S": "S", "SW": "W", "W": "W", "NW": "N"}.get(richtung, "")


def scheint(hoehe: float, azimut: float, richtung: str, weg: int = 0) -> bool:
    """Trifft die Sonne ein Fenster in dieser Richtung? weg = Höhe eines Hindernisses in Grad."""
    return richtung in RICHTUNGEN and hoehe > max(2, weg) and abstand(azimut, RICHTUNGEN[richtung]) < BREIT


def bogen(tag0: datetime, breite: float, laenge: float, minuten: int = 10) -> list[list[float]]:
    """Sonnenbahn eines Tages: [[Zeitstempel, Höhe, Azimut], …] in echter Zeit, auch bei der Zeitumstellung."""
    a, e = tag0.timestamp(), (tag0 + timedelta(days=1)).timestamp()
    out, t = [], a
    while t <= e:
        h, z = sonne(t, breite, laenge)
        out.append([int(t), round(h, 1), round(z, 1)])
        t += minuten * 60
    return out


def zeiten(B: list[list[float]], richtung: str, weg: int = 0) -> list[list[int]]:
    """Wann scheint die Sonne auf diese Richtung? [[von, bis], …]. An der Nordseite im Sommer morgens und abends."""
    out: list[list[int]] = []
    war = False
    for t, h, a in B:
        s = scheint(h, a, richtung, weg)
        if s and not war:
            out.append([int(t), int(t)])
        elif s:
            out[-1][1] = int(t)
        war = s
    return [x for x in out if x[1] - x[0] >= 900]


# ---------------------------------------------------------------- Schutz
def friert(x: dict[str, Any], frost: bool) -> bool:
    """Könnte dieser Rollladen angefroren sein? Wer vor Regen geschützt liegt, wird nicht nass."""
    return frost and not x.get("geschuetzt")


def niederschlag(melder: bool | None, menge: float | None, stunde: dict[str, Any]) -> tuple[bool, str]:
    """(nass?, wer es meldet). Was gemessen wird, zählt vor der Vorhersage. Schnee zählt immer, denn viele Regenmelder erkennen ihn nicht."""
    if melder is None and menge is None:
        return (stunde.get("regen") or 0) >= 0.1, ""
    return melder is True or (menge or 0) > 0.05 or stunde.get("bedingung") in SCHNEE, "melder" if melder is not None else "sensor"


def einwand(x: dict[str, Any], ist: int | None, ziel: int, offen: bool | None, frost: bool, sturm: bool) -> str:
    """Was gegen diese Fahrt spricht (Text) oder leer. offen None = Kontakt da, aber ohne Antwort. Rang: Tür, Frost, Sturm."""
    runter = ist is None or ziel > ist
    if runter and ziel > 0:
        if offen:
            return "Die Tür ist offen. Du könntest dich aussperren." if x["tuer"] else "Das Fenster ist offen."
        if offen is None and x["tuer"]:
            return "Der Kontakt an der Tür antwortet nicht. Ist sie wirklich zu?"
    if friert(x, frost):
        return "Es ist kalt und nass. Der Rollladen könnte angefroren sein."
    if sturm and 0 < ziel < 100:
        return "Bei Sturm soll ein Rollladen ganz offen oder ganz zu sein."
    return ""


def sturmziel(art: str, ist: int, offen: bool, kontakt_fehlt: bool) -> int | None:
    """Ziel bei Sturm für einen Rollladen auf halber Höhe, None = steht schon gut."""
    if art == "aus" or ist <= 5 or ist >= 95:
        return None
    return 0 if art == "auf" or offen or kontakt_fehlt or ist < 50 else 100


# ---------------------------------------------------------------- Morgens und abends
def ostern(j: int) -> date:
    a, b, c = j % 19, j // 100, j % 100
    h = (19 * a + b - b // 4 - (b - (b + 8) // 25 + 1) // 3 + 15) % 30
    i = (32 + 2 * (b % 4) + 2 * (c // 4) - h - c % 4) % 7
    m = (a + 11 * h + 22 * i) // 451
    n = h + i - 7 * m + 114
    return date(j, n // 31, n % 31 + 1)


def feiertag(t: date, land: str = "") -> str:
    """Name des Feiertags oder leer. Mariä Himmelfahrt gilt in Bayern in den meisten Gemeinden und zählt deshalb mit."""
    if land == "-":
        return ""
    tage = (t - ostern(t.year)).days
    fest = {(1, 1): "Neujahr", (5, 1): "Tag der Arbeit", (12, 25): "1. Weihnachtstag", (12, 26): "2. Weihnachtstag"}
    bew = {1: "Ostermontag", 39: "Christi Himmelfahrt", 50: "Pfingstmontag"}
    if land == "AT":
        fest |= {(1, 6): "Heilige Drei Könige", (8, 15): "Mariä Himmelfahrt", (10, 26): "Nationalfeiertag", (11, 1): "Allerheiligen", (12, 8): "Mariä Empfängnis"}
        bew[60] = "Fronleichnam"
    else:
        fest[(10, 3)] = "Tag der Deutschen Einheit"
        bew[-2] = "Karfreitag"
        for L, d, n in ((("BW", "BY", "ST"), (1, 6), "Heilige Drei Könige"), (("BE", "MV"), (3, 8), "Frauentag"), (("BY", "SL"), (8, 15), "Mariä Himmelfahrt"), (("TH",), (9, 20), "Weltkindertag"),
                        (("BB", "MV", "SN", "ST", "TH", "HB", "HH", "NI", "SH"), (10, 31), "Reformationstag"), (("BW", "BY", "NW", "RP", "SL"), (11, 1), "Allerheiligen")):
            if land in L:
                fest[d] = n
        if land in ("BW", "BY", "HE", "NW", "RP", "SL"):
            bew[60] = "Fronleichnam"
        if land == "SN" and t.month == 11 and t.weekday() == 2 and 16 <= t.day <= 22:
            return "Buß- und Bettag"
    return fest.get((t.month, t.day)) or bew.get(tage, "")


def daemmerung(B: list[list[float]]) -> tuple[int | None, int | None]:
    """(hell ab, dunkel ab) als Zeitstempel. None, wenn es an diesem Tag nie hell oder nie dunkel wird."""
    hell = dunkel = None
    for (t0, h0, _), (t1, h1, _) in zip(B, B[1:]):
        if (h0 < HELL) != (h1 < HELL):
            t = int(t0 + (t1 - t0) * (HELL - h0) / (h1 - h0))
            if h1 > h0 and hell is None:
                hell = t
            elif h1 < h0:
                dunkel = t
    return hell, dunkel


def um_uhr(tag0: datetime, uhr: str) -> int:
    h, m = (int(x) for x in uhr.split(":"))
    return int(tag0.replace(hour=h, minute=m, second=0, microsecond=0).timestamp())


def tagesplan(Z: dict[str, Any], laeden: list[str], tag0: datetime, B: list[list[float]], frei: bool) -> dict[str, list[list[Any]]]:
    """Fahrten eines Tages je Rollladen: [[Zeitstempel, Ziel, Grund], …]. Grund: hell, dunkel, zeit, frueh (hell, aber noch vor der Uhrzeit), spaet (noch hell, aber späteste Uhrzeit)."""
    hell, dunkel = daemmerung(B)
    A, U, aus = Z["auf"], Z["ab"], {x["e"]: x for x in Z["aus"]}
    grenze, spaet = um_uhr(tag0, A["we" if frei else "wk"]), um_uhr(tag0, U["spaet"])
    auf_h = None if A["art"] == "nie" else (grenze, "zeit") if A["art"] == "zeit" else None if hell is None else (hell, "hell") if hell > grenze else (grenze, "frueh")
    ab_h = None if U["art"] == "nie" else (spaet, "zeit") if U["art"] == "zeit" else (dunkel, "dunkel") if dunkel is not None and dunkel < spaet else (spaet, "spaet")
    out: dict[str, list[list[Any]]] = {}
    for e in laeden:
        x = aus.get(e)
        auf, ab = auf_h, ab_h
        if x and x["auf"] != "haus":
            auf = None if x["auf"] == "nie" else (um_uhr(tag0, x["aufz"]), "zeit") if x["auf"] == "zeit" else (hell, "hell") if hell is not None else None
        if x and x["ab"] != "haus":
            ab = None if x["ab"] == "nie" else (um_uhr(tag0, x["abz"]), "zeit") if x["ab"] == "zeit" else (dunkel, "dunkel") if dunkel is not None else None
        if auf and ab and auf[0] >= ab[0]:     # es wird dunkel, bevor geöffnet würde: dann bleibt er zu
            auf = None
        out[e] = [[t[0], ziel, t[1]] for t, ziel in ((auf, 0), (ab, 100)) if t]
    return out


def naechster_morgen(jetzt: datetime) -> datetime:
    t = jetzt.replace(hour=RUHE_BIS_H, minute=0, second=0, microsecond=0)
    return t if t > jetzt else t + timedelta(days=1)


def gruppen(E: list[tuple[Any, ...]]) -> list[dict[str, Any]]:
    """(Name, Zeit, Ziel, Grund[, echt]) → gemeinsame Fahrten nach Zeit sortiert. echt False = wird nur angezeigt."""
    G: dict[tuple[Any, ...], dict[str, Any]] = {}
    for name, t, ziel, grund, *echt in E:
        ja = echt[0] if echt else True
        G.setdefault((t // 60, ziel, grund, ja), {"t": t, "ziel": ziel, "grund": grund, "echt": ja, "namen": []})["namen"].append(name)
    return sorted(G.values(), key=lambda g: (g["t"], g["ziel"]))


# ---------------------------------------------------------------- Hitze und Sonnenwärme
SONNIG = {"sunny": True, "partlycloudy": True, "windy": True, "clear-night": True, "cloudy": False, "rainy": False, "pouring": False, "fog": False, "snowy": False, "snowy-rainy": False,
          "lightning": False, "lightning-rainy": False, "hail": False, "windy-variant": False, "exceptional": None}
PV_TAGE, PV_AB, PV_ANTEIL = 21, 5, 0.4      # so viele Tage merken, ab so vielen Tagen urteilen, Anteil am besten Wert dieser Stunde
WM2_AN, LUX_AN = 250, 25000


def sonnig_sensor(wert: Any, einheit: str) -> bool | None:
    try:
        v = float(wert)
    except (TypeError, ValueError):
        return None
    e = (einheit or "").lower()
    return v >= LUX_AN if e in ("lx", "lux") else v >= LUX_AN / 1000 if e in ("klx", "klux") else v >= WM2_AN if "w/m" in e else None


def sonnig_pv(watt: float | None, tage: dict[str, list[float]], stunde: int, heute: str) -> tuple[bool | None, float]:
    """(kommt die Sonne durch?, bester Wert dieser Stunde). Vergleicht mit den eigenen sonnigen Tagen: Das passt für jedes Dach, auch nach Osten oder Westen."""
    W = [L[stunde] for t, L in tage.items() if t != heute and len(L) == 24]
    best = max(W, default=0)
    if watt is None or len(W) < PV_AB or best < 150:
        return None, best
    return watt >= PV_ANTEIL * best, best


def verbinden(I: list[list[int]], luecke: int) -> list[list[int]]:
    """Abschnitte zusammenfassen, zwischen denen höchstens `luecke` Sekunden liegen."""
    out: list[list[int]] = []
    for a, b in sorted(I):
        if out and a - out[-1][1] <= luecke:
            out[-1][1] = max(out[-1][1], b)
        else:
            out.append([a, b])
    return out


def schnitt(A: list[list[int]], B: list[list[int]]) -> list[list[int]]:
    return sorted([max(a, c), min(b, d)] for a, b in A for c, d in B if min(b, d) > max(a, c))


def hitze_plan(H: dict[str, Any], F: list[list[Any]], I: list[list[int]], echt_z: bool, zu_nachts: bool = True) -> list[list[Any]]:
    """Fahrten von morgens und abends (F) und Sonnenzeiten an diesem Fenster (I) zu einem Tag verbinden: [[Zeit, Ziel, Grund, echt], …].
    Beschattet wird nur, während der Rollladen sonst offen wäre."""
    echt_h = H["stufe"] == "steuern"
    auf, ab = next((f for f in F if not f[1]), None), next((f for f in F if f[1]), None)
    a0, b0 = auf[0] if auf and zu_nachts else 0, ab[0] if ab else 10**12
    out = [[*f[:3], echt_z] for f in F]
    for a, b in I:
        a, b = max(a, a0), min(b, b0)
        if b - a < 900:
            continue
        if auf and a - auf[0] < 60 and echt_h and echt_z:
            out = [x for x in out if x[0] != auf[0] or x[1]]        # gleich in den Schatten fahren statt erst ganz auf
        out.append([a, H["zu"], "hitze", echt_h])
        if b < b0:
            out.append([b, 0, "sonneweg", echt_h])
    return sorted(out, key=lambda x: x[0])


def rueckblick(H: dict[str, Any], laeden: list[dict[str, Any]], B: list[list[float]], weg: dict[str, int], hoch: float | None, sonnig: list[list[int]], tag0: float) -> list[dict[str, Any]]:
    """Was der Hitzeschutz an einem vergangenen Tag getan hätte, je Seite des Hauses. laeden: [{"name", "richtung", "raum": [24 Werte oder None]}]."""
    if hoch is None or hoch < H["ab"]:
        return []
    G: dict[tuple[str, int, int], dict[str, Any]] = {}
    for x in laeden:
        seite = hauptseite(x["richtung"])
        for a, b in verbinden(schnitt(zeiten(B, x["richtung"], weg.get(seite, 0)), sonnig), H["weg"] * 60):
            while a < b and x["raum"] and (t := x["raum"][min(23, int((a - tag0) // 3600))]) is not None and t < H["raum"]:
                a = int(tag0 + ((a - tag0) // 3600 + 1) * 3600)     # erst wenn der Raum warm genug war
            if b - a >= 900:
                G.setdefault((seite, a // 600, b // 600), {"seite": seite, "von": a, "bis": b, "namen": []})["namen"].append(x["name"])
    return sorted(G.values(), key=lambda g: (g["von"], g["seite"]))


# ---------------------------------------------------------------- Urlaub
def unregelmaessig(F: list[list[Any]], e: str, tag: date) -> list[list[Any]]:
    """Im Urlaub jeden Tag anders, damit das Haus bewohnt wirkt: morgens bis 40 Minuten später, abends zwischen 25 Minuten früher und 35 später.
    Aus Antrieb und Datum gerechnet: Nach einem Neustart kommt dieselbe Zeit heraus."""
    out = []
    for f in F:
        z = int(hashlib.sha256(f"{e}|{tag.isoformat()}|{f[1]}".encode()).hexdigest()[:8], 16) / 0xFFFFFFFF
        out.append([f[0] + int(z * 2400 if not f[1] else z * 3600 - 1500), f[1], "urlaub", *f[3:]])
    return out
