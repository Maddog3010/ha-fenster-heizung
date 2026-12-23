"""next2 N17 – Fehler-Check: Bewerten, Kurznamen und Bericht (rein, ohne Home Assistant).

Jedes Problem läuft durch dieselben fünf Glieder: Messwert → Einstellung → Rechnung → Befehl → Gerät. Das erste, das nicht stimmt, ist der Fund.
Texte enthalten Marken statt Namen (⟦r1⟧). Der Nutzer liest sie mit echten Namen, im Bericht stehen Kurznamen („Raum A“, „Thermostat 1“).
"""
from __future__ import annotations

import json
import re
from typing import Any

from ..fehler_logic import scrub

SCHEMA = 1
MAX_ZEICHEN = 40_000
MAX_FUNDE = 8
GLIEDER = (("messwert", "Messwert"), ("einstellung", "Einstellung"), ("rechnung", "Rechnung"), ("befehl", "Befehl"), ("geraet", "Gerät"))
ARTEN = ("ok", "info", "na", "warn", "bad")
ERGEBNIS = {
    "einstellung": ("Einstellung", "An einer Einstellung klemmt es."),
    "geraet": ("Gerät", "Ein Gerät oder Home Assistant liefert nicht, was gebraucht wird."),
    "eingriff": ("Eingriff von außen", "Etwas anderes steuert hier mit."),
    "programm": ("Verdacht auf Programmfehler", "Das liegt wahrscheinlich an Strom & Wärme, nicht an dir."),
    "nichts": ("Nichts gefunden", "Alles, was geprüft werden konnte, ist in Ordnung."),
}
_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ"
_KENN = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"
_ART = {"climate": "Thermostat", "binary_sensor": "Kontakt", "sensor": "Sensor", "switch": "Schalter", "light": "Lampe", "person": "Person", "device_tracker": "Handy",
        "weather": "Wetterdienst", "calendar": "Kalender", "vacuum": "Saugroboter", "number": "Zahlenfeld", "select": "Auswahlfeld", "notify": "Meldedienst",
        "water_heater": "Wasserbereiter", "input_boolean": "Helfer", "input_number": "Helfer", "script": "Skript", "scene": "Szene", "cover": "Rollladen"}
EID = re.compile(r"^[a-z_]+\.[a-z0-9_]+$")
_MARKE = re.compile(r"⟦([a-z]\d+)⟧")
_WORT = re.compile(r"^[a-z0-9_\-:%/]{1,24}$")
_NETZ = [
    (re.compile(r"https?://\S+|wss?://\S+", re.I), "<adresse>"),
    (re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b"), "<adresse>"),
    (re.compile(r"\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?\b"), "<adresse>"),
    (re.compile(r"\b(?:[0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}\b"), "<adresse>"),
    (re.compile(r"\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b", re.I), "<id>"),
]
_ENTITAET = re.compile(r"\b(" + "|".join([*_ART, "fan", "button", "input_select", "input_text", "input_datetime", "media_player", "zone", "automation", "camera", "event", "todo", "update", "image", "siren", "valve", "humidifier", "text", "lock", "group"]) + r")\.[a-z0-9_]+\b")
# Diese Felder kommen nie in den Bericht, auch nicht gekürzt
_GEHEIM = re.compile(r"(token|secret|passw|pwd|pin$|api_?key|^key$|schluessel|url|^ip$|host|adresse|address|^lat|^lon|gps|zone|cards?$|karten?$|rfid|^uid|serial|email|mail|cal$|cals$|kalender|contact|kontakt|proto|person|webhook|hook|foto|^img|image|^bg$|hist)", re.I)
_NAME = re.compile(r"^(n|name|nm|label|title|titel|text|note|notiz|msg|message|room|raum|who|wer|desc)$", re.I)


def kennung(zufall: list[int]) -> str:
    return "FC-" + "".join(_KENN[z % len(_KENN)] for z in zufall[:4])


class Namen:
    """Marken für Räume, Geräte und Personen. Nach außen gehen nur Kurznamen."""

    def __init__(self) -> None:
        self._m: dict[str, str] = {}                 # Schlüssel -> Marke
        self.echt: dict[str, str] = {}               # Marke -> echter Name
        self.kurz: dict[str, str] = {}               # Marke -> Kurzname
        self._n: dict[str, int] = {}
        self._worte: list[tuple[str, str]] = []

    def _neu(self, schluessel: str, art: str, echt: str) -> str:
        m = self._m.get(schluessel)
        if m is None:
            n = self._n[art] = self._n.get(art, 0) + 1
            m = f"{'r' if art == 'Raum' else 'e'}{len(self._m) + 1}"
            self._m[schluessel] = m
            self.echt[m] = echt or schluessel
            self.kurz[m] = f"{art} {_ALPHABET[(n - 1) % 24]}{'' if n <= 24 else (n - 1) // 24}" if art == "Raum" else f"{art} {n}"
            for w in {echt, schluessel}:
                if w and len(w) >= 3:
                    self._worte.append((w, m))
            self._worte.sort(key=lambda x: -len(x[0]))
        return f"⟦{m}⟧"

    def raum(self, schluessel: str, name: str) -> str:
        return self._neu("raum:" + schluessel, "Raum", name)

    def geraet(self, eid: str, name: str = "") -> str:
        return self._neu(eid, _ART.get(eid.split(".", 1)[0], "Gerät"), name or eid)

    def ding(self, art: str, schluessel: str, name: str) -> str:
        """Etwas mit Namen, das keine Entität ist: Fahrzeug, Gerät aus Modul 4, Person."""
        return self._neu(f"{art}:{schluessel}", art, name)

    def marken(self, text: Any) -> str:
        """Bekannte Namen in einem fertigen Text durch Marken ersetzen (für Texte, die andere Module geschrieben haben)."""
        s = str(text or "")
        teile = _MARKE.split(s)   # vorhandene Marken bleiben, ersetzt wird nur dazwischen
        for i in range(0, len(teile), 2):
            t = teile[i]
            for w, m in self._worte:
                if w in t:
                    t = re.sub(rf"(?<!\w){re.escape(w)}(?!\w)", f"⟦{m}⟧", t)
            teile[i] = t
        return "".join(f"⟦{t}⟧" if i % 2 else t for i, t in enumerate(teile))

    def lesbar(self, text: str) -> str:
        return _MARKE.sub(lambda m: self.echt.get(m.group(1), "?"), text)

    def anonym(self, text: str, echt: bool = False) -> str:
        """Für den Bericht. Zugangsdaten und Adressen gehen nie raus, auch nicht mit echten Namen."""
        s = scrub(self.marken(text))
        for rx, rep in _NETZ:
            s = rx.sub(rep, s)
        s = _MARKE.sub(lambda m: (self.echt if echt else self.kurz).get(m.group(1), "?"), s)
        return s if echt else _ENTITAET.sub(r"\1.*", s)

    def alle(self, o: Any, fn: Any) -> Any:
        if isinstance(o, str):
            return fn(o)
        if isinstance(o, dict):
            return {k: self.alle(v, fn) for k, v in o.items()}
        if isinstance(o, (list, tuple)):
            return [self.alle(v, fn) for v in o]
        return o


def einstellungen(o: Any, namen: Namen, tiefe: int = 0) -> Any:
    """Einstellungen eines Moduls ohne Persönliches: Entitäten als Marke, Namen und freie Texte entfallen."""
    if o is None or isinstance(o, (bool, int)):
        return o
    if isinstance(o, float):
        return round(o, 4)
    if isinstance(o, str):
        if not o:
            return ""
        if EID.match(o) and not o.replace(".", "").isdigit():
            return namen.geraet(o)
        return o if _WORT.match(o) and namen.marken(o) == o else "<text>"
    if tiefe > 7:
        return "…"
    if isinstance(o, dict):
        out = {}
        for k, v in list(o.items())[:120]:
            k = str(k)
            if _GEHEIM.search(k):
                out[k] = "<entfernt>" if v not in (None, "", [], {}, False) else ""
                continue
            if _NAME.match(k) and isinstance(v, str):
                out[k] = "<text>" if v else ""
                continue
            out[namen.geraet(k) if EID.match(k) else k if _WORT.match(k.lower()) else "<text>"] = einstellungen(v, namen, tiefe + 1)
        return out
    if isinstance(o, (list, tuple, set)):
        L = list(o)
        return [einstellungen(v, namen, tiefe + 1) for v in L[:40]] + ([f"… {len(L) - 40} weitere"] if len(L) > 40 else [])
    return "<text>"


def fund(glied: str, art: str, text: str, erg: str = "", hilfe: str = "", go: list[str] | None = None) -> dict[str, Any]:
    """Ein Befund. `erg`: welches Ergebnis er bedeutet, `hilfe`: was der Nutzer tun kann, `go`: Knopf ([Aktion, Kürzel])."""
    out: dict[str, Any] = {"g": glied, "art": art, "text": text}
    if erg:
        out["erg"] = erg
    if hilfe:
        out["hilfe"] = hilfe
    if go:
        out["go"] = go
    return out


_STD = {"messwert": "geraet", "einstellung": "einstellung", "rechnung": "programm", "befehl": "programm", "geraet": "geraet"}


def bewerten(funde: list[dict[str, Any]], offen: list[str]) -> dict[str, Any]:
    """Befunde den fünf Gliedern zuordnen und das Ergebnis bestimmen."""
    glieder = []
    for k, name in GLIEDER:
        L, seen = [], set()
        for f in sorted((f for f in funde if f["g"] == k), key=lambda f: -ARTEN.index(f["art"])):
            if f["text"] not in seen:
                seen.add(f["text"])
                L.append(f)
        art = L[0]["art"] if L else "na"
        if art in ("ok", "info") and any(f["art"] == "na" for f in L):
            art = "ok"
        glieder.append({"k": k, "n": name, "art": "ok" if art == "info" else art, "funde": L[:MAX_FUNDE], "mehr": max(0, len(L) - MAX_FUNDE)})
    treffer = next((f for g in glieder for f in g["funde"] if f["art"] == "bad"), None) or next((f for g in glieder for f in g["funde"] if f["art"] == "warn"), None)
    if treffer is None:
        geprueft = sum(1 for g in glieder if g["art"] == "ok")
        t = ERGEBNIS["nichts"]
        return {"glieder": glieder, "ergebnis": {"art": "nichts", "titel": t[0], "text": t[1] if geprueft and not offen else "Was geprüft werden konnte, ist in Ordnung. Einiges ließ sich nicht prüfen.", "sicher": False}}
    art = treffer.get("erg") or _STD[treffer["g"]]
    t = ERGEBNIS[art]
    erg = {"art": art, "titel": t[0] if treffer["art"] == "bad" else {"programm": "Auffälligkeit im Programm"}.get(art, f"Hinweis: {t[0]}"), "text": t[1], "fund": treffer["text"], "glied": treffer["g"], "sicher": treffer["art"] == "bad"}
    for k in ("hilfe", "go"):
        if treffer.get(k):
            erg[k] = treffer[k]
    return {"glieder": glieder, "ergebnis": erg}


def panel_funde(p: Any, b: str) -> list[dict[str, Any]]:
    """Messung im Browser bewerten: Neuzeichnen, Platz, Kontrast, Tipps, Antwortzeit, Version."""
    if not isinstance(p, dict):
        return []
    out: list[dict[str, Any]] = []

    def z(k: str, hoch: float = 1e6) -> float:
        v = p.get(k)
        return min(float(v), hoch) if isinstance(v, (int, float)) and not isinstance(v, bool) and v == v else 0.0
    if p.get("fe") and p.get("be") and p["fe"] != p["be"]:
        out.append(fund("einstellung", "bad", "Im Browser läuft noch die alte Oberfläche, installiert ist schon eine andere Version.", "einstellung", "Lade die Seite neu. In der App: App ganz schließen und wieder öffnen.", ["fcxneu", ""]))
    if "A" in b and p.get("sek"):
        sek, neu, werte, spr = z("sek", 60), z("neu"), z("werte"), z("spruenge")
        if neu > max(6.0, werte * 1.5 + 4) and neu / max(sek, 1) >= 0.8:
            out.append(fund("rechnung", "bad", f"Die Seite wurde in {sek:.0f} Sekunden {neu:.0f}-mal neu gezeichnet, aus Home Assistant kamen aber nur {werte:.0f} Aktualisierungen.", "programm"))
        elif spr >= 4:
            out.append(fund("rechnung", "bad", f"Teile der Seite haben in {sek:.0f} Sekunden {spr:.0f}-mal ihre Größe geändert.", "programm"))
        else:
            out.append(fund("rechnung", "ok", f"Ruhig: In {sek:.0f} Sekunden {neu:.0f}-mal neu gezeichnet bei {werte:.0f} Aktualisierungen."))
        eng = [f"„{x['was']}“ ({x['wo']})" for x in p.get("eng") or []]
        if eng:
            out.append(fund("rechnung", "warn", f"{len(eng)} {'Text ist' if len(eng) == 1 else 'Texte sind'} breiter als der Platz: {', '.join(eng[:3])}.", "programm"))
        if z("ueber") > 2:
            out.append(fund("rechnung", "bad", f"Die Seite ist {z('ueber'):.0f} Pixel breiter als der Bildschirm.", "programm"))
        if z("bilder"):
            out.append(fund("rechnung", "bad", f"{z('bilder'):.0f} {'Bild lädt' if z('bilder') == 1 else 'Bilder laden'} nicht.", "programm"))
    if "H" in b and p.get("antwort") is not None:
        ms = z("antwort", 60000)
        out.append(fund("befehl", "bad" if ms >= 4000 else "warn" if ms >= 1200 else "ok", f"Home Assistant antwortet nach {ms:.0f} Millisekunden.", "geraet", "Das ist langsam. Prüfe die Verbindung und die Auslastung von Home Assistant." if ms >= 1200 else ""))
    if "T" in b and p.get("tipp"):
        t = p["tipp"] if isinstance(p["tipp"], dict) else {}
        was = str(t.get("was") or "")[:60]
        if t.get("fehler"):
            out.append(fund("befehl", "bad", f"Der Tipp auf „{was}“ hat einen Fehler ausgelöst: {scrub(t['fehler'])[:120]}", "programm"))
        elif not t.get("knopf"):
            out.append(fund("befehl", "warn", "An der angetippten Stelle liegt kein Knopf. Möglich ist, dass etwas darüber liegt.", "programm"))
        elif not t.get("wirkung") and t.get("unklar"):
            out.append(fund("befehl", "warn", f"Der Tipp auf „{was}“ kam an. Ob er etwas ausgelöst hat, ist unsicher, weil gleichzeitig neue Werte kamen.", "programm"))
        elif not t.get("wirkung"):
            out.append(fund("befehl", "bad", f"Der Tipp auf „{was}“ kam an, danach hat sich nichts geändert.", "programm"))
        else:
            out.append(fund("befehl", "ok", f"Der Tipp auf „{was}“ kam an und hat etwas ausgelöst."))
    return out


def bereinige_panel(p: Any) -> dict[str, Any]:
    """Nur bekannte Felder aus dem Browser übernehmen."""
    if not isinstance(p, dict):
        return {}
    out: dict[str, Any] = {}
    for k in ("sek", "neu", "werte", "spruenge", "ueber", "bilder", "antwort", "breite", "hoehe"):
        v = p.get(k)
        if isinstance(v, (int, float)) and not isinstance(v, bool) and v == v and abs(v) < 1e7:
            out[k] = round(v, 1)
    for k in ("fe", "be", "geraet", "browser", "thema", "seite"):
        if isinstance(p.get(k), str):
            out[k] = re.sub(r"[^\w .,;:/()+-]", "", p[k])[:60]
    wo = lambda x: re.sub(r"[^\w.-]", "", str(x or ""))[:60]  # noqa: E731
    out["eng"] = [{"was": re.sub(r"\s+", " ", str(x.get("t") or ""))[:50], "wo": wo(x.get("wo"))} for x in p["eng"] if isinstance(x, dict)][:6] if isinstance(p.get("eng"), list) else []
    if isinstance(p.get("tipp"), dict):
        t = p["tipp"]
        out["tipp"] = {"was": str(t.get("was") or "")[:60], "wo": wo(t.get("wo")), "knopf": bool(t.get("knopf")), "wirkung": bool(t.get("wirkung")), "unklar": bool(t.get("unklar")), "fehler": scrub(t.get("fehler") or "")[:160]}
    return out


def kuerzen(b: dict[str, Any], grenze: int = MAX_ZEICHEN) -> dict[str, Any]:
    """Zu lange Berichte: zuerst Messwerte, dann Protokoll, dann Einstellungen. Was fehlt, steht im Bericht."""
    laenge = lambda x: len(json.dumps(x, ensure_ascii=False))  # noqa: E731
    weg = []
    daten = b.get("daten") or {}
    for k in ("werte", "protokoll", "aenderungen", "einstellungen", "fehler"):
        if laenge(b) <= grenze:
            break
        v = daten.get(k)
        if isinstance(v, list) and len(v) > 20:
            daten[k] = v[:20]
            weg.append(f"{k} auf 20 gekürzt")
        if laenge(b) > grenze and v:
            daten[k] = [] if isinstance(v, list) else {}
            weg.append(f"{k} weggelassen")
    if weg:
        b["gekuerzt"] = weg
    return b


def als_text(b: dict[str, Any]) -> str:
    """Lesbarer Teil: zum Ansehen, Kopieren und als Text im Ticket."""
    p, e = b["problem"], b["ergebnis"]
    Z = {"ok": "ok", "warn": "Hinweis", "bad": "FEHLER", "na": "nicht geprüft"}
    out = [f"Fehler-Check {b['id']} · {b['zeit']} · Version {b['version']} · Home Assistant {b['ha']}", "",
           f"Problem: {p['modulname']} · {p['text']}" + (f" · {p['ort']}" if p.get("ort") else ""), f"Wann: {p['wann']}" + (f" · Davor: {p['davor']}" if p.get("davor") else "")]
    if p.get("erwartet"):
        out.append(f"Erwartet: {p['erwartet']}")
    out += ["", f"Ergebnis: {e['titel']}" + (f" – {e['fund']}" if e.get("fund") else f" – {e['text']}"), ""]
    for i, g in enumerate(b["glieder"], 1):
        out.append(f"{i}. {g['n']}: {Z[g['art']]}")
        out += [f"   - {f['text']}" for f in g["funde"] if f["art"] != "na"]
    for titel, k in (("Vorab", "vorab"), ("Nicht prüfbar", "offen")):
        L = [x["text"] if isinstance(x, dict) else x for x in b.get(k) or []]
        if L:
            out += ["", f"{titel}:"] + [f"- {x}" for x in L]
    return "\n".join(out)
