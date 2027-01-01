"""next2 N7 – Modul 8 (Elektroauto & Wallbox): Start und Stopp der Ladung mit Grund ins Kern-Protokoll, dazu die Rückwege.

Laden gestartet (→ pausiert, bis abgesteckt oder „Wieder automatisch“), Laden pausiert (→ mit kleinstem Strom weiter, bis
abgesteckt oder Ziel erreicht). Nur „Warum?“: Ziel erreicht, von Hand gewählt, § 14a, Hausanschluss-Schutz, abgesteckt.
Strom und Phasen ändern sich laufend: Sie stehen als Untertext in der laufenden Entscheidung (höchstens alle 5 Minuten neu).
"""
from __future__ import annotations

import time
from typing import TYPE_CHECKING, Any

from homeassistant.util import dt as dt_util

from .kern.protokoll import Geaendert, NichtMoeglich, dienst, leise, protokoll, uhr
from .kern.protokoll_logic import grund, leistung, zahl
from .wallbox_calc import CAR_IDLE, VOLT

if TYPE_CHECKING:
    from .wallbox import WallboxManager

G = "laden"
NACHTRAG_S = 300


def _strom(w: dict[str, Any]) -> str:
    ph = w.get("ph") or (1 if w.get("psm") == 1 else 3)
    return f"{w.get('amp')} A auf {ph} {'Phase' if ph == 1 else 'Phasen'}"


def _unter(w: dict[str, Any]) -> str:
    s = w.get("surplus_w")
    return (f"{leistung(s)} Überschuss, " if w.get("state") == "pv" and s else "") + _strom(w)


def _bedingungen(mgr: WallboxManager, cfg: dict[str, Any], w: dict[str, Any]) -> list[dict[str, Any]]:
    out, s = [], w.get("surplus_w")
    ph = w.get("ph") or 1
    if s is not None:
        braucht = max(cfg["startW"], VOLT * ph * cfg["minA"])
        out.append(grund("Überschuss", f"mindestens {leistung(braucht)}", leistung(s), s >= cfg["minA"] * VOLT * ph))
    if cfg["batOn"]:
        ok = mgr._bat_ok()
        out.append(grund("Hausakku", f"mindestens {cfg['batSoc']} %", "voll genug" if ok else "lädt noch", ok))
    soc = mgr._soc()
    if soc is not None:
        out.append(grund("Ladestand", f"unter dem Ladelimit von {cfg['limit']} %", f"{round(soc)} %", soc < cfg["limit"]))
    return out


def _start(mgr: WallboxManager, w: dict[str, Any], cfg: dict[str, Any], name: str) -> None:
    why, st = str(w.get("reason") or ""), w.get("state")
    preis = mgr._price_now(dt_util.now())
    g = _bedingungen(mgr, cfg, w)
    hand = {"h1": "eine Stunde voll laden", "goal": "bis zum Ziel voll laden", "sun": "heute nur mit Sonne"}.get(str(w.get("quick") or ""))
    rueck = f"Das Laden pausiert. Das gilt, bis {name} abgesteckt wird oder du „Wieder automatisch“ wählst."
    k: dict[str, Any] = {"g": G, "frage": f"Warum lädt {name}?"}
    if hand:
        titel, satz, g, rueck = f"{name} lädt", f"Jemand hat „{hand}“ gewählt.", [x for x in g if x["n"] == "Ladestand"], ""
    elif "Ladeplan" in why or "Plan" in why:
        titel, satz = f"{name} lädt nach Plan", "Damit das Ziel bis zur Abfahrt erreicht ist, wird jetzt geladen."
        g = [grund("Ziel", f"bis {cfg['planTime']} Uhr", f"{cfg['planSoc']} %"), *[x for x in g if x["n"] == "Ladestand"]]
    elif "Strompreis" in why and preis is not None:
        titel, satz = f"{name} lädt günstig", "Der Strom ist gerade billig genug, deshalb wird auch ohne Sonne geladen."
        g = [grund("Strompreis", f"höchstens {zahl(cfg['priceMax'])} ct", f"{zahl(preis)} ct"), *[x for x in g if x["n"] == "Ladestand"]]
    elif st == "pv":
        titel, satz = f"{name} lädt mit Sonne", f"Die Sonne liefert mehr, als das Haus braucht. Der Rest geht in {name} statt ins Netz."
    elif st == "minpv":
        titel, satz = f"{name} lädt", f"So eingestellt: immer mindestens {cfg['minA']} A, mit Sonne mehr."
        g = [x for x in g if x["n"] == "Ladestand"]
    else:
        titel, satz = f"{name} lädt", why or "Der eingestellte Modus lädt sofort."
        g = [x for x in g if x["n"] == "Ladestand"]
    if st in ("gedimmt", "gedrosselt"):
        satz += f" {why}"
    protokoll(mgr.hass, "ev", "start", titel, _unter(w), satz=satz, gruende=[grund("Auto", "angesteckt", "ja"), *g], rueck=rueck, **k)


def _stopp(mgr: WallboxManager, w: dict[str, Any], cfg: dict[str, Any], name: str) -> None:
    why, st = str(w.get("reason") or ""), w.get("state")
    k: dict[str, Any] = {"g": G, "satz": why, "frage": f"Warum lädt {name} nicht mehr?"}
    g = _bedingungen(mgr, cfg, w)
    if st in ("limit", "fertig"):
        soc = mgr._soc()
        protokoll(mgr.hass, "ev", "ziel", "Laden beendet", f"Ziel {cfg['limit']} % erreicht" if st == "limit" else f"{name} ist voll",
                  gruende=[grund("Ladestand", f"Ladelimit {cfg['limit']} %", f"{round(soc)} %")] if soc is not None else [], **k)
    elif st == "aus":
        protokoll(mgr.hass, "ev", "aus", "Laden beendet", "Modus „Aus“", **k)
    elif st == "rauch":
        protokoll(mgr.hass, "ev", "schutz", "Laden gestoppt", "Rauchalarm", **k)
    elif st in ("gedrosselt", "gedimmt"):
        protokoll(mgr.hass, "ev", "schutz", "Laden pausiert", "Hausanschluss-Schutz" if st == "gedrosselt" else "§ 14a: Netzbetreiber dimmt", **k)
    else:
        unter = "Preissperre" if "Preissperre" in why else "Hausakku lädt zuerst" if "Hausbatterie" in why else "Nach Ladeplan" if "plan" in why.lower() else "Zu wenig Überschuss"
        protokoll(mgr.hass, "ev", "stopp", "Laden pausiert", unter, gruende=g,
                  rueck=f"{name} lädt mit kleinstem Strom ({cfg['minA']} A) weiter, auch mit Netzstrom. Das gilt, bis {name} abgesteckt wird oder das Ziel erreicht ist.", **k)


@leise
def takt(mgr: WallboxManager) -> None:
    """Nach jedem Takt: Hat die Regelung das Laden begonnen oder beendet?"""
    d = dienst(mgr.hass)
    car = (mgr.info or {}).get("car") if mgr.ok else None
    if d is None or car is None:
        return   # Wallbox nicht erreichbar: Stand behalten
    if not mgr._prot_bereit:   # erster Takt nach dem Start: laufende Ladung nicht noch einmal melden
        mgr._prot_bereit = True
        e = d.p.juengster("ev", G)
        mgr._prot_an = True if e and e["a"] == "start" and not e.get("weg") else None
    name = (mgr.who or {}).get("name") or mgr._prot_name or "Das Auto"
    if car == CAR_IDLE:
        if mgr._prot_an:
            protokoll(mgr.hass, "ev", "ab", "Laden beendet", "Abgesteckt", g=G, frage="Warum ist das Laden beendet?", satz=f"{mgr._prot_name or name} wurde abgesteckt.")
        mgr._prot_an, mgr._prot_name = None, ""
        if mgr._eingriff:
            mgr._eingriff = ""
            d.wieder("ev", G)
        return
    mgr._prot_name = name
    w = mgr.want or {}
    frc = w.get("frc")
    if frc not in (1, 2):   # Regelung aus, wartet auf Karte oder pausiert nach Handumstellung
        return
    an = frc == 2
    if w.get("state") == "zurueck":   # zurückgenommen: steht schon am alten Eintrag
        mgr._prot_an = an
        return
    cfg = mgr._eff_cfg(mgr.who)
    if an != mgr._prot_an:
        erster, mgr._prot_an = mgr._prot_an is None, an
        mgr._prot_strom = (w.get("amp"), w.get("psm"), time.time())
        if an:
            _start(mgr, w, cfg, name)
        elif not erster:   # angesteckt und noch nie geladen: keine Entscheidung
            _stopp(mgr, w, cfg, name)
        return
    a, p, t = mgr._prot_strom
    if an and (w.get("amp"), w.get("psm")) != (a, p) and time.time() - t >= NACHTRAG_S:
        mgr._prot_strom = (w.get("amp"), w.get("psm"), time.time())
        d.nachtrag("ev", G, "start", _unter(w))


@leise
def uebernehmen(mgr: WallboxManager) -> None:
    """Beim ersten Start mit N7: „Laden an“ und „Laden aus“ aus dem bisherigen Wallbox-Protokoll übernehmen (nur „Warum?“)."""
    d = dienst(mgr.hass)
    if d is None or any(e["m"] == "ev" for e in d.p.liste):
        return
    out, vor = [], None
    for x in reversed(mgr.log):   # älteste zuerst
        kopf, _, rest = str(x.get("x") or "").partition(". ")
        an = "Laden an" in kopf
        if x.get("k") != "cmd" or not (an or "Laden aus" in kopf) or an == vor:
            continue
        t = dt_util.parse_datetime(str(x.get("t")))
        if t is None:
            continue
        vor = an
        out.append({"t": t.timestamp(), "m": "ev", "a": "start" if an else "stopp", "g": G, "titel": "Laden gestartet" if an else "Laden beendet", "unter": rest, "satz": rest})
    if out and d.p.uebernehmen(out, time.time()):
        d._melden()


@leise
def wiederherstellen(mgr: WallboxManager) -> None:
    """Nach einem Neustart gilt ein Zurücknehmen weiter (steht im Protokoll), bis abgesteckt wird."""
    d = dienst(mgr.hass)
    e = d.p.juengster("ev", G) if d is not None else None
    if d is not None and e and d.p.haelt(e, time.time()):
        mgr._eingriff = "pause" if e["a"] == "start" else "weiter"


def beenden(mgr: WallboxManager) -> None:
    """Der Nutzer gibt etwas Neues vor (Schnellstart, Modus) oder das Ziel ist erreicht: Das Zurücknehmen endet."""
    if mgr._eingriff:
        mgr._eingriff = ""
        d = dienst(mgr.hass)
        if d is not None:
            d.wieder("ev", G)


def wege(mgr: WallboxManager) -> tuple[Any, Any]:
    async def zurueck(e: dict[str, Any]) -> tuple[str, float | None]:
        if time.time() < mgr._hold_until:
            raise Geaendert(f"Schon geändert um {uhr(mgr._hand_ts or time.time())} Uhr")
        if not mgr.ok or not mgr.cfg["enabled"]:
            raise NichtMoeglich("Die Wallbox ist gerade nicht erreichbar oder die Regelung ist aus.")
        if (mgr.info or {}).get("car") in (None, CAR_IDLE):
            raise NichtMoeglich("Es ist kein Auto angesteckt.")
        start = e["a"] == "start"
        mgr._quick = None
        mgr._eingriff = "pause" if start else "weiter"
        await mgr._tick(None)
        return ("Laden pausiert, bis abgesteckt wird" if start else f"Lädt mit kleinstem Strom weiter ({mgr._eff_cfg(mgr.who)['minA']} A)"), None

    async def automatik(_e: dict[str, Any]) -> str:
        mgr._eingriff = ""
        await mgr._tick(None)
        return "Die Wallbox regelt wieder selbst"

    return zurueck, automatik
