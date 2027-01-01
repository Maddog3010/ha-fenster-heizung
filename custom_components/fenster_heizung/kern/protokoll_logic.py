"""next2 N7 – Entscheidungs-Protokoll: „Warum?“ und „Rückgängig“ (reine Logik, ohne Home Assistant, damit testbar).

Jedes Modul, das von selbst schaltet, schreibt einen Eintrag: wann, was, warum (Bedingungen mit Soll und Ist) und – wenn es
geht – was „Rückgängig“ tut und wie lange das gilt. Der Rückweg selbst gehört dem Modul (kern/protokoll.py), hier steht nur,
ob er gerade erlaubt ist:

- Nur die jüngste Entscheidung einer Gruppe (z. B. „Heizstab“, „Raum Bad“) lässt sich zurücknehmen; eine neuere löst sie ab.
- Nach Ablauf (`bis`) oder wenn schon zurückgenommen, geht es nicht mehr.

Behalten werden 30 Tage, höchstens 2.000 Einträge. Kleine Schritte desselben Vorgangs (Wallbox-Strom) werden zusammengefasst.
"""
from __future__ import annotations

from datetime import datetime, tzinfo
from typing import Any

TAGE = 30
MAX = 2000
MODULE = ("fh", "ww", "ev", "hp", "pn", "gs", "bt", "rb", "li")   # hp = Haus-Profile (N8), pn = Hausplan (N10), gs = Starte bei Sonne (N11b)
MAX_GRUENDE = 6
TEXT = 200


def _t(x: Any, n: int = TEXT) -> str:
    return str(x if x is not None else "").strip()[:n]


def grund(name: str, soll: str = "", ist: str = "", ok: bool = True) -> dict[str, Any]:
    """Eine Bedingung: „Überschuss“, Soll „mindestens 2,0 kW“, Ist „2,6 kW“."""
    return {"n": _t(name, 60), "soll": _t(soll, 90), "ist": _t(ist, 40), "ok": bool(ok)}


def zahl(v: float, nk: int = 1) -> str:
    """Deutsche Schreibweise; volle Zahlen ohne Nachkommastelle („21“ statt „21,0“)."""
    s = f"{float(v):.{nk}f}"
    if nk and s.endswith("." + "0" * nk):
        s = s[: -(nk + 1)]
    return "0" if s == "-0" else s.replace(".", ",")


def grad(v: float) -> str:
    return f"{zahl(v)} °C"


def leistung(w: float) -> str:
    """Watt lesbar: 850 W, 2,6 kW."""
    return f"{round(w)} W" if abs(w) < 1000 else f"{zahl(w / 1000)} kW"


class Protokoll:
    """Einträge aufsteigend nach Zeit. Zeiten sind Unix-Sekunden."""

    def __init__(self) -> None:
        self.liste: list[dict[str, Any]] = []
        self.nr = 0

    # ---- Laden und Speichern
    def laden(self, roh: Any, jetzt: float) -> None:
        frueh, self.liste, self.nr = self.liste, [], 0   # schon vor dem Laden geschrieben (Start)
        roh = roh if isinstance(roh, dict) else {}
        for e in roh.get("liste") or []:
            if isinstance(e, dict) and isinstance(e.get("id"), int) and isinstance(e.get("t"), (int, float)) and e.get("m") in MODULE and isinstance(e.get("titel"), str):
                self.liste.append(e)
        self.liste.sort(key=lambda e: (e["t"], e["id"]))
        try:
            nr = int(roh.get("nr") or 0)
        except (TypeError, ValueError):
            nr = 0
        self.nr = max([nr, *(e["id"] for e in self.liste)])
        for e in frueh:
            self.nr += 1
            self.liste.append({**e, "id": self.nr})
        self.kuerzen(jetzt)

    def daten(self) -> dict[str, Any]:
        return {"nr": self.nr, "liste": self.liste}

    def kuerzen(self, jetzt: float) -> None:
        ab = jetzt - TAGE * 86400
        if self.liste and (self.liste[0]["t"] < ab or len(self.liste) > MAX):
            self.liste = [e for e in self.liste if e["t"] >= ab][-MAX:]

    # ---- Schreiben
    def neu(self, jetzt: float, m: str, a: str, titel: str, unter: str = "", *, g: str = "", frage: str = "", satz: str = "",
            gruende: list[dict[str, Any]] | None = None, rueck: str = "", bis: float | None = None, zusammen: float = 0,
            daten: dict[str, Any] | None = None) -> dict[str, Any]:
        """Neue Entscheidung. `g` = Gruppe (was wird geschaltet), `rueck` = was „Rückgängig“ tut (leer: nur „Warum?“),
        `zusammen` = Sekunden: gleiche Handlung derselben Gruppe in dieser Zeit wird zusammengefasst statt neu geschrieben."""
        if m not in MODULE:
            raise ValueError(f"Unbekanntes Modul {m}")
        neu = {"m": m, "a": _t(a, 40), "g": _t(g or a, 80), "titel": _t(titel, 90), "unter": _t(unter, 120), "frage": _t(frage, 90) or _t(titel, 90),
               "satz": _t(satz, 400), "gruende": list(gruende or [])[:MAX_GRUENDE], "rueck": _t(rueck, 300), "bis": bis, "daten": daten or {}}
        alt = self.juengster(m, neu["g"])
        if zusammen and alt and alt["a"] == neu["a"] and not alt.get("weg") and jetzt - alt.get("t2", alt["t"]) <= zusammen:
            alt.update({**neu, "t2": jetzt, "n": alt.get("n", 1) + 1})
            return alt
        self.nr += 1
        e = {"id": self.nr, "t": jetzt, **neu}
        self.liste.append(e)
        self.kuerzen(jetzt)
        return e

    def juengster(self, m: str, g: str) -> dict[str, Any] | None:
        return next((e for e in reversed(self.liste) if e["m"] == m and e["g"] == g), None)

    def finde(self, nr: int) -> dict[str, Any] | None:
        return next((e for e in reversed(self.liste) if e["id"] == nr), None)

    # ---- Rückgängig
    def sperre(self, e: dict[str, Any], jetzt: float) -> str:
        """Warum sich ein Eintrag nicht (mehr) zurücknehmen lässt; leer = es geht."""
        if not e.get("rueck"):
            return "Diese Entscheidung lässt sich nicht zurücknehmen."
        if e.get("weg"):
            return "Schon zurückgenommen."
        if e.get("bis") is not None and jetzt >= e["bis"]:
            return "Schon vorbei."
        j = self.juengster(e["m"], e["g"])
        if j is not None and j["id"] != e["id"]:
            return "Inzwischen gibt es eine neuere Entscheidung."
        return ""

    def zurueckgenommen(self, e: dict[str, Any], jetzt: float, wer: str, text: str, haelt: float | None = None) -> None:
        """`haelt` = bis wann das Zurücknehmen gilt (None: bis das Modul es selbst beendet)."""
        e["weg"] = {"t": jetzt, "wer": _t(wer, 40), "text": _t(text, 160), "bis": haelt}

    def haelt(self, e: dict[str, Any] | None, jetzt: float) -> bool:
        """Gilt das Zurücknehmen noch? Dann bietet die Oberfläche „Wieder automatisch“ an."""
        w = (e or {}).get("weg")
        if not e or not w or w.get("auto") or (w.get("bis") is not None and jetzt >= w["bis"]):
            return False
        j = self.juengster(e["m"], e["g"])
        return j is not None and j["id"] == e["id"]

    def wieder(self, m: str, g: str) -> dict[str, Any] | None:
        """Die Automatik gilt wieder (von Hand oder weil das Modul das Zurücknehmen beendet hat)."""
        e = self.juengster(m, g)
        if e and e.get("weg") and not e["weg"].get("auto"):
            e["weg"]["auto"] = True
            return e
        return None

    def nachtrag(self, m: str, g: str, a: str, unter: str) -> bool:
        """Kleine Schritte (Ladestrom, Phasen): nur der Untertext der laufenden Entscheidung ändert sich."""
        e = self.juengster(m, g)
        if not e or e["a"] != a or e.get("weg") or e["unter"] == _t(unter, 120):
            return False
        e["unter"], e["n"] = _t(unter, 120), e.get("n", 1) + 1
        return True

    def uebernehmen(self, eintraege: list[dict[str, Any]], jetzt: float) -> int:
        """Alte Protokolle einmalig übernehmen (nur „Warum?“): danach nach Zeit sortiert und neu gezählt."""
        ab, n = jetzt - TAGE * 86400, 0
        for x in eintraege:
            if x["t"] < ab or x["m"] not in MODULE:
                continue
            self.liste.append({"id": 0, "t": x["t"], "m": x["m"], "a": _t(x["a"], 40), "g": _t(x["g"], 80), "titel": _t(x["titel"], 90), "unter": _t(x.get("unter"), 120),
                               "frage": _t(x["titel"], 90), "satz": _t(x.get("satz"), 400), "gruende": [], "rueck": "", "bis": None, "daten": {}, "alt": True})
            n += 1
        self.liste.sort(key=lambda e: e["t"])
        for i, e in enumerate(self.liste, 1):
            e["id"] = i
        self.nr = len(self.liste)
        self.kuerzen(jetzt)
        return n

    def geaendert(self, e: dict[str, Any], text: str) -> None:
        """Jemand hat inzwischen selbst umgestellt: Der Rückweg entfällt, der Grund dafür steht im Eintrag."""
        e["hin"], e["rueck"] = _t(text, 160), ""

    # ---- Ansicht für den Browser
    def sicht(self, e: dict[str, Any], jetzt: float) -> dict[str, Any]:
        out = {k: e[k] for k in ("id", "t", "m", "a", "titel", "unter", "frage", "satz", "gruende") if k in e}
        if e.get("n", 1) > 1:
            out["n"], out["t2"] = e["n"], e.get("t2")
        if e.get("weg"):
            out["weg"] = {k: v for k, v in e["weg"].items() if k in ("t", "wer", "text")}
            out["haelt"] = self.haelt(e, jetzt)
        if e.get("hin"):
            out["hin"] = e["hin"]
        j = self.juengster(e["m"], e["g"])
        if j is not None and j["id"] == e["id"] and not e.get("alt"):
            out["gilt"] = True   # noch die jüngste Entscheidung dieser Gruppe
        if e.get("bis") is not None:
            out["bis"] = e["bis"]
        warum = self.sperre(e, jetzt)
        if e.get("rueck"):
            out["rueck"], out["geht"] = e["rueck"], not warum
            if warum and not e.get("weg"):
                out["zu"] = warum
        return out

    def heute(self, jetzt: float, tz: tzinfo | None) -> list[dict[str, Any]]:
        """Einträge von heute, neueste zuerst."""
        tag = datetime.fromtimestamp(jetzt, tz).date()
        out = []
        for e in reversed(self.liste):
            if datetime.fromtimestamp(e["t"], tz).date() != tag:
                break
            out.append(self.sicht(e, jetzt))
        return out

    def verlauf(self, jetzt: float, modul: str = "", vor: int | None = None, anzahl: int = 100) -> dict[str, Any]:
        """Seite des Verlaufs, neueste zuerst. `vor` = ID, vor der es weitergeht."""
        L = [e for e in reversed(self.liste) if (not modul or e["m"] == modul) and (vor is None or e["id"] < vor)]
        n = max(1, min(200, anzahl))
        return {"liste": [self.sicht(e, jetzt) for e in L[:n]], "mehr": len(L) > n}
