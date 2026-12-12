"""Rätselkette R1 „Nachtwache“ (Lounge 2.0, Stufe L5) – reine Logik, ohne Home Assistant.

Ablauf (die Lösung steht nur hier im Backend, die Oberfläche bekommt nur den Stand):
  1  Mond in der Lounge-Szene antippen – nur nachts (22–5 Uhr). Danach beobachtet das Haus.
  2a Nach einer Nacht steht im Protokoll (Diagnose) eine Zeile mit drei Ziffern (Spur A).
  2b In einer Nacht mit zunehmendem Mond steht dort eine zweite Zeile mit drei Ziffern (Spur B).
  3  Konto › Siegel: Spur A eingeben. Das Siegel öffnet frühestens am Tag danach.
  4  Offenes Siegel: nachts (0–5 Uhr) zeigt es eine Zahl (Spitzen) – sie ist der Schlüssel zur Tastatur am Mond.
  5  Tastatur am Mond: sechs Ziffern (A und B). Nur mit Spur A: Hinweis auf B nach 24 h (dann Gold), mit beiden Spuren Platin.
Fehlversuche sperren 1 Minute, 1 Stunde, danach 24 Stunden.
"""
from __future__ import annotations

import hashlib
from datetime import date, datetime, timedelta
from typing import Any

SPERREN = (60, 3600, 86400)
NACHT_ENDE_6H = 6 * 3600
HINWEIS_NACH = 24 * 3600


def ist_nacht(stunde: int) -> bool:
    return stunde >= 22 or stunde < 5


def tiefe_nacht(stunde: int) -> bool:
    return 0 <= stunde < 5


def mondphase(tag: date | datetime) -> float:
    """Phase 0…1 (0 = Neumond, 0,5 = Vollmond), genähert über die mittlere Mondperiode."""
    d = tag.date() if isinstance(tag, datetime) else tag
    jd = d.toordinal() + 1721424.5  # Julianisches Datum um 0 Uhr
    return ((jd - 2451550.1) / 29.530588853) % 1.0


def mond_zunehmend(phase: float) -> bool:
    return 0.03 < phase < 0.47


def vollmond(phase: float) -> bool:
    return abs(phase - 0.5) < 0.03


def tage_bis_zunehmend(tag: date | datetime) -> int:
    """Tage bis zur nächsten Nacht mit zunehmendem Mond (0 = heute Nacht). Nur zur Anzeige."""
    d = tag.date() if isinstance(tag, datetime) else tag
    for n in range(0, 31):
        if mond_zunehmend(mondphase(d + timedelta(days=n))):
            return n
    return 0


def ziffern(seed: int, name: str, n: int = 3) -> str:
    """n Ziffern, die zu diesem Haus (Seed) gehören und sich nie ändern."""
    h = hashlib.sha256(f"{seed}|{name}".encode()).hexdigest()
    return "".join(str(int(h[i * 2: i * 2 + 2], 16) % 10) for i in range(n))


def spitzen(seed: int) -> int:
    return int(hashlib.sha256(f"{seed}|spitzen".encode()).hexdigest()[:4], 16) % 9 + 1  # 1…9


def sperre_nach(fehl: int) -> int:
    return SPERREN[min(max(fehl, 1), len(SPERREN)) - 1]


def neu() -> dict[str, Any]:
    return {"teil": 0, "t1": 0.0, "a_am": 0.0, "b_am": 0.0, "siegel_tag": "", "siegel_ts": 0.0, "schluessel": False, "key_ts": 0.0,
            "fehl": 0, "sperre": 0.0, "hinweis_b": False, "fertig": False}


def sauber(raw: Any) -> dict[str, Any]:
    """Gespeicherten Stand prüfen: nur bekannte Felder mit passendem Typ übernehmen."""
    z = neu()
    if isinstance(raw, dict):
        for k, v in z.items():
            w = raw.get(k)
            if isinstance(v, bool):
                ok = isinstance(w, bool)
            elif isinstance(v, str):
                ok = isinstance(w, str)
            else:
                ok = isinstance(w, (int, float)) and not isinstance(w, bool)
            if ok:
                z[k] = w
    z["teil"] = max(0, min(int(z["teil"]), 5))
    z["fehl"] = max(0, int(z["fehl"]))
    return z


def _fehl(z: dict[str, Any], jetzt: float) -> dict[str, Any]:
    z["fehl"] = int(z["fehl"]) + 1
    z["sperre"] = jetzt + sperre_nach(z["fehl"])
    return {"ok": False, "code": "falsch", "sperre": sperre_nach(z["fehl"])}


def gesperrt(z: dict[str, Any], jetzt: float) -> float:
    return max(0.0, float(z.get("sperre", 0)) - jetzt)


def mond(z: dict[str, Any], jetzt: float, stunde: int) -> dict[str, Any]:
    """Schritt 1: Mond antippen."""
    if z["teil"] >= 1:
        return {"ok": True, "code": "schon"}
    if not ist_nacht(stunde):
        return {"ok": False, "code": "nicht_jetzt"}
    z["teil"], z["t1"] = 1, jetzt
    return {"ok": True, "code": "muster", "neu": ["der_erste_hinweis"]}


def tick(z: dict[str, Any], jetzt: float, stunde: int, zunehmend: bool) -> list[str]:
    """Spuren ins Protokoll legen: ['a'] und/oder ['b'] für die Zeilen, die jetzt geschrieben werden sollen."""
    out: list[str] = []
    if z["teil"] < 1 or jetzt < z["t1"] + NACHT_ENDE_6H:
        return out
    if not z["a_am"]:
        z["a_am"] = jetzt
        out.append("a")
    if not z["b_am"] and ist_nacht(stunde) and zunehmend:
        z["b_am"] = jetzt
        out.append("b")
    return out


def siegel(z: dict[str, Any], jetzt: float, heute: str, eingabe: str, a: str) -> dict[str, Any]:
    """Schritt 3: Spur A in das Siegel eingeben."""
    if z["teil"] < 1 or not z["a_am"]:
        return {"ok": False, "code": "nicht_jetzt"}
    if z["siegel_tag"]:
        return {"ok": True, "code": "schon"}
    if gesperrt(z, jetzt):
        return {"ok": False, "code": "sperre", "sperre": int(gesperrt(z, jetzt))}
    if eingabe != a:
        return _fehl(z, jetzt)
    z["teil"], z["siegel_tag"], z["siegel_ts"] = 3, heute, jetzt
    z["fehl"] = 0
    return {"ok": True, "code": "versiegelt"}


def siegel_offen(z: dict[str, Any], heute: str) -> bool:
    return bool(z["siegel_tag"]) and heute > z["siegel_tag"]


def schluessel(z: dict[str, Any], jetzt: float, heute: str, eingabe: str, k: int) -> dict[str, Any]:
    """Schritt 4: die Zahl der Spitzen eingeben – sie schaltet die Tastatur am Mond frei."""
    if not siegel_offen(z, heute):
        return {"ok": False, "code": "nicht_jetzt"}
    if z["schluessel"]:
        return {"ok": True, "code": "schon"}
    if gesperrt(z, jetzt):
        return {"ok": False, "code": "sperre", "sperre": int(gesperrt(z, jetzt))}
    if eingabe != str(k):
        return _fehl(z, jetzt)
    z["teil"], z["schluessel"], z["key_ts"], z["fehl"] = 4, True, jetzt, 0
    return {"ok": True, "code": "offen"}


def code(z: dict[str, Any], jetzt: float, eingabe: str, a: str, b: str) -> dict[str, Any]:
    """Schritt 5: sechs Ziffern (A und B) an der Tastatur."""
    if not z["schluessel"]:
        return {"ok": False, "code": "nicht_jetzt"}
    if z["fertig"]:
        return {"ok": True, "code": "schon"}
    if gesperrt(z, jetzt):
        return {"ok": False, "code": "sperre", "sperre": int(gesperrt(z, jetzt))}
    if eingabe != a + b:
        return _fehl(z, jetzt)
    z["teil"], z["fertig"], z["fehl"] = 5, True, 0
    return {"ok": True, "code": "geloest", "ohne_hinweis": not z["hinweis_b"], "neu": ["nachtwache"] + ([] if z["hinweis_b"] else ["zwei_wege"])}


def hinweis(z: dict[str, Any], jetzt: float, b: str) -> dict[str, Any]:
    """Wer nur Spur A hat, bekommt 24 Stunden nach dem Schlüssel die Ziffern von B."""
    if not z["schluessel"] or z["fertig"]:
        return {"ok": False, "code": "nicht_jetzt"}
    rest = z["key_ts"] + HINWEIS_NACH - jetzt
    if rest > 0:
        return {"ok": False, "code": "spaeter", "in": int(rest)}
    z["hinweis_b"] = True
    return {"ok": True, "code": "hinweis", "b": b}


def schritte(z: dict[str, Any], heute: str) -> dict[str, str]:
    """Stand je Schritt für die Karte: done (geschafft) · now (jetzt dran) · wait (läuft/Zeit) · lock (noch nicht).
    Schlüssel: 1 Mond, 2a Spur A, 2b Spur B, 3 Siegel, 4 Schlüssel, 5 Code, 6 Ziel. Keine Ziffern, keine Lösung."""
    offen = siegel_offen(z, heute)
    s = {"1": "done" if z["teil"] >= 1 else "lock",
         "2a": "done" if z["a_am"] else ("wait" if z["teil"] >= 1 else "lock"),
         "2b": "done" if z["b_am"] else ("wait" if z["teil"] >= 1 else "lock")}
    s["3"] = "done" if z["siegel_tag"] else ("now" if z["a_am"] else "lock")
    s["4"] = "done" if z["schluessel"] else ("now" if offen else ("wait" if z["siegel_tag"] else "lock"))
    s["5"] = "done" if z["fertig"] else ("now" if z["schluessel"] else "lock")
    s["6"] = "done" if z["fertig"] else "lock"
    return s


def teile_fertig(z: dict[str, Any]) -> int:
    """„Teil x von 6“: Mond, Spuren (A gefunden), Siegel, Schlüssel, Code, Ziel – so viele sind geschafft."""
    return sum(1 for ok in (z["teil"] >= 1, bool(z["a_am"]), bool(z["siegel_tag"]), bool(z["schluessel"]), bool(z["fertig"]), bool(z["fertig"])) if ok)


def oeffentlich(z: dict[str, Any], jetzt: float, heute: str, stunde: int, k: int, b_tage: int | None = None) -> dict[str, Any] | None:
    """Was die Oberfläche sehen darf – ohne Ziffern und Lösungen (außer der Spitzenzahl, die nur nachts am offenen Siegel erscheint).
    b_tage: Tage bis zur nächsten Nacht mit zunehmendem Mond (nur Anzeige)."""
    if z["teil"] < 1:
        return None
    offen = siegel_offen(z, heute)
    a_in = None if z["a_am"] else max(0, int(z["t1"] + NACHT_ENDE_6H - jetzt))
    return {"kette": "r1", "teil": z["teil"], "siegel": bool(z["a_am"]) and not z["siegel_tag"], "versiegelt": bool(z["siegel_tag"]) and not offen,
            "offen": offen, "spitzen": k if offen and not z["schluessel"] and tiefe_nacht(stunde) else None, "schluessel": z["schluessel"],
            "tastatur": z["schluessel"] and not z["fertig"], "fertig": z["fertig"], "sperre": int(gesperrt(z, jetzt)),
            "hinweis_in": max(0, int(z["key_ts"] + HINWEIS_NACH - jetzt)) if z["schluessel"] and not z["fertig"] else None, "hinweis_b": z["hinweis_b"],
            "teile": teile_fertig(z), "von": 6, "schritte": schritte(z, heute),
            "zeiten": {"a_in": a_in, "b_tage": None if z["b_am"] else b_tage, "sperre": int(gesperrt(z, jetzt))}}


MOND_NAMEN = ((0.03, "Neumond"), (0.22, "Zunehmende Sichel"), (0.28, "Erstes Viertel"), (0.47, "Zunehmender Mond"), (0.53, "Vollmond"),
              (0.72, "Abnehmender Mond"), (0.78, "Letztes Viertel"), (0.97, "Abnehmende Sichel"), (1.01, "Neumond"))


def mond_name(phase: float) -> str:
    for grenze, name in MOND_NAMEN:
        if phase < grenze:
            return name
    return "Neumond"


def tage_bis_vollmond(phase: float) -> int:
    return int(round(((0.5 - phase) % 1.0) * 29.530588853))


def spur_b_lesbar(z: dict[str, Any], jetzt: float, stunde: int, zunehmend: bool) -> bool:
    """Spur B ist lesbar: Nachtwache läuft, 6 Stunden nach dem Mond-Antippen, nachts bei zunehmendem Mond (dieselbe Regel wie tick)."""
    return z["teil"] >= 1 and jetzt >= z["t1"] + NACHT_ENDE_6H and ist_nacht(stunde) and zunehmend


def mond_info(z: dict[str, Any], jetzt: float, stunde: int, phase: float, seed: int, b_tage: int | None = None) -> dict[str, Any] | None:
    """Für Wetter › Mond. Ohne gestartete Nachtwache gibt es nichts zu sehen (None).
    Die drei Ziffern von Spur B stehen nur im Fenster darin (nachts, Mond nimmt zu), sonst nur Mondphase und nächstes Fenster."""
    if z["teil"] < 1:
        return None
    zun = mond_zunehmend(phase)
    lesbar = spur_b_lesbar(z, jetzt, stunde, zun)
    return {"name": mond_name(phase), "phase": round(phase, 3), "zunehmend": zun, "vollmond_in": tage_bis_vollmond(phase), "lesbar": lesbar,
            "b": ziffern(seed, "b") if lesbar else None, "b_tage": b_tage, "fertig": bool(z["fertig"])}
