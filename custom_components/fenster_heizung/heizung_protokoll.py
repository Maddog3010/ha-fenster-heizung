"""next2 N7 – Modul 1 (Heizung): Entscheidungen mit Grund ins Kern-Protokoll, dazu die Rückwege.

Raum:  Fenster-Pause (→ Raum heizt weiter, bis das Fenster einmal zu war), Heizplan (→ vorherige Temperatur bis zum nächsten
       Schaltpunkt), Präsenz und Wetter (nur „Warum?“). Haus: Absenkung (→ normaler Heizplan, bis jemand kommt und wieder geht).
"""
from __future__ import annotations

import time
from datetime import timedelta
from typing import TYPE_CHECKING, Any

from homeassistant.util import dt as dt_util

from . import klima_protokoll
from .const import CONF_WINDOWS, DOMAIN
from .kern.protokoll import Geaendert, NichtMoeglich, leise, protokoll, uhr
from .kern.protokoll_logic import grad, grund

if TYPE_CHECKING:
    from . import WindowController
    from .presence import PresenceManager


def _dauer(sek: float) -> str:
    return f"{int(sek)} Sek." if sek < 60 else f"{int(round(sek / 60))} Min."


def _fenster(ctrl: WindowController) -> list[tuple[str, Any]]:
    out = []
    for eid in ctrl.cfg.get(CONF_WINDOWS) or []:
        st = ctrl.hass.states.get(eid)
        if st is not None and st.state in ("on", "open"):
            out.append((str(st.attributes.get("friendly_name", eid)), dt_util.as_local(st.last_changed)))
    return sorted(out, key=lambda x: x[1])


@leise
def pausiert(ctrl: WindowController, verzoegerung: float, aussen: float | None, grenze: float | None, sperre: str) -> None:
    offen, raum = _fenster(ctrl), ctrl.entry.title
    seit = uhr(offen[0][1]) if offen else uhr(time.time())
    name = offen[0][0] if offen else "Fenster"
    G = [grund(name, f"länger als {_dauer(verzoegerung)} offen", f"seit {seit}")]
    if aussen is not None and grenze is not None:
        G.append(grund("Außentemperatur", f"unter {grad(grenze)}", grad(aussen)))
    if sperre:
        G.append(grund("Sperrzeit", f"nicht zwischen {sperre}", "frei"))
    protokoll(ctrl.hass, "fh", "pause", f"{raum}: Heizung pausiert", f"Fenster seit {seit} offen", g=f"fenster:{ctrl.entry.entry_id}",
              frage=f"{raum}: Warum pausiert die Heizung?", satz=f"Seit {seit} Uhr ist ein Fenster offen. Damit die Wärme nicht nach draußen geht, wartet die Heizung.",
              gruende=G, rueck="Der Raum heizt weiter, obwohl das Fenster offen ist. Das gilt, bis das Fenster einmal zu war.",
              daten={"raum": ctrl.entry.entry_id})


@leise
def heizt_wieder(ctrl: WindowController, minuten: float) -> None:
    raum, zu = ctrl.entry.title, uhr(time.time())
    protokoll(ctrl.hass, "fh", "weiter", f"{raum}: heizt wieder", f"Fenster zu, {_dauer(max(60, minuten * 60))} pausiert", g=f"fenster:{ctrl.entry.entry_id}",
              frage=f"{raum}: Warum heizt es wieder?", satz=f"Alle Fenster sind zu. Seit {zu} Uhr gilt wieder die normale Temperatur.",
              gruende=[grund("Fenster", "alle geschlossen", "zu")], daten={"raum": ctrl.entry.entry_id})


def _teile(key: Any) -> tuple[str, str]:
    """Merker des Ziels in Schaltpunkt und Zusatz (Präsenz) zerlegen: "1800:+1|pr:21" → ("1800:+1", "pr:21")."""
    basis, _, zusatz = str(key).partition("|")
    return ("", basis) if basis.startswith("pr:") else (basis, zusatz)


@leise
def ziel(ctrl: WindowController, vorher_key: Any, key: Any, vorher: float | None, temp: float) -> None:
    """Neue Solltemperatur aus Heizplan, Präsenz oder Wetter. Nach Neustart oder Einstellung (kein alter Merker) kein Eintrag."""
    if vorher_key is None or str(key).startswith(("away", "halt:", "gast:")):
        return
    raum, rid = ctrl.entry.title, ctrl.entry.entry_id
    if vorher is not None and abs(vorher - temp) < 0.05:
        return
    (alt, altz), (neu, neuz) = _teile(vorher_key), _teile(key)
    tat = f"heizt auf {grad(temp)}" if vorher is None or temp > vorher else f"abgesenkt auf {grad(temp)}"
    kern = {"g": f"soll:{rid}", "frage": f"{raum}: Warum {grad(temp)}?", "daten": {"raum": rid, "soll": temp, "vorher": vorher}}
    bisher = [grund("Vorher", "", grad(vorher))] if vorher is not None else []
    if alt == neu:   # nur die Präsenz hat sich geändert
        if neuz.startswith("pr:"):
            unter, satz, g = "Jemand ist im Raum", "Der Präsenzmelder hat jemanden bemerkt.", grund("Präsenzmelder", "jemand im Raum", "ja")
        elif neuz.startswith("idle:"):
            unter, satz, g = "Der Raum ist länger leer", "Hier war länger niemand, deshalb reicht weniger Wärme.", grund("Präsenzmelder", "länger niemand im Raum", "leer")
        else:
            unter, satz, g = "Wieder nach Heizplan", "Es gilt wieder die Temperatur aus dem Heizplan.", grund("Präsenzmelder", "", "normal")
        protokoll(ctrl.hass, "fh", "praesenz", f"{raum}: {tat}", unter, satz=satz, gruende=[g, *bisher], zusammen=3 * 3600, **kern)
        return
    if alt.split(":")[0] == neu.split(":")[0]:   # gleicher Schaltpunkt, nur die Wetter-Anpassung ist anders
        protokoll(ctrl.hass, "fh", "wetter", f"{raum}: {tat}", "Anpassung ans Wetter", satz="Draußen hat sich das Wetter geändert, die Heizung passt die Temperatur an.",
                  gruende=[grund("Anpassung", "", (neu.partition(":")[2] or "0") + " °C"), *bisher], zusammen=6 * 3600, **kern)
        return
    punkt = None
    try:
        punkt = int(neu.split(":")[0])
        minute = punkt % 1440
        ab = f"{minute // 60}:{minute % 60:02d}"
    except ValueError:
        ab = uhr(time.time())
    nxt = ctrl.plan_next()
    bis_dt = dt_util.now().replace(second=0, microsecond=0) + timedelta(minutes=nxt[1]) if nxt else None
    if bis_dt is not None and nxt:
        tag = "" if bis_dt.date() == dt_util.now().date() else "morgen " if bis_dt.date() == dt_util.now().date() + timedelta(days=1) else f"{bis_dt:%d.%m.} "
        bisher.append(grund("Nächster Schaltpunkt", f"{tag}{uhr(bis_dt)} Uhr", grad(nxt[0][1])))
    protokoll(ctrl.hass, "fh", "plan", f"{raum}: {tat}", f"Heizplan ab {ab} Uhr", satz=f"So steht es im Heizplan: ab {ab} Uhr {grad(temp)}.",
              gruende=[grund("Heizplan", f"ab {ab} Uhr", grad(temp)), *bisher],
              rueck=(f"{raum} geht zurück auf {grad(vorher)}. Das gilt bis zum nächsten Schaltpunkt" + (f" ({tag}{uhr(bis_dt)} Uhr)." if bis_dt else ".")) if vorher is not None else "",
              bis=bis_dt.timestamp() if bis_dt else None, **{**kern, "daten": {**kern["daten"], "bis": bis_dt.timestamp() if bis_dt else None, "punkt": punkt}})


@leise
def anwesenheit(mgr: PresenceManager, modus: str, raeume: int) -> None:
    """Absenkung für das ganze Haus: ein Eintrag, nicht einer je Raum."""
    if not raeume:
        return
    d, r = mgr.data, f"{raeume} {'Raum' if raeume == 1 else 'Räume'}"
    if modus == "home":
        protokoll(mgr.hass, "fh", "zurueck", "Heizung wieder normal", "Jemand ist zu Hause", g="absenkung", frage="Warum heizt das Haus wieder?",
                  satz="Es ist wieder jemand da. Alle Räume heizen nach ihrem Plan.", gruende=[grund("Räume", "", r)])
        return
    t = grad(d["temp"])
    if modus == "vacation":
        protokoll(mgr.hass, "fh", "urlaub", f"Heizung abgesenkt auf {t}", "Urlaub", g="absenkung", frage="Warum ist die Heizung abgesenkt?",
                  satz="Der eingestellte Urlaub hat begonnen. Beenden lässt er sich unter Anwesenheit.", gruende=[grund("Urlaub", f"{d.get('from') or ''} bis {d.get('to') or ''}", "läuft"), grund("Räume", "", r)])
        return
    st = mgr._person_states()
    quelle = {"auto": f"seit {d['away_after']} Min. niemand da", "calendar": "Kalender ohne Termin", "automation": "eigene Automation"}.get(d["origin"], "von Hand gewählt")
    G = [grund("Abwesend", quelle, "ja")]
    if st:
        G.append(grund("Personen zu Hause", "keine", f"{sum(1 for h, _ in st if h)} von {len(st)}"))
    G.append(grund("Räume", "", r))
    protokoll(mgr.hass, "fh", "absenkung", f"Heizung abgesenkt auf {t}", "Alle sind weg" if d["origin"] == "auto" else "Abwesend", g="absenkung", frage="Warum ist die Heizung abgesenkt?",
              satz="Solange niemand da ist, spart das Haus Wärme. Sobald jemand kommt, heizt es wieder normal.", gruende=G,
              rueck="Alle Räume heizen wieder nach ihrem normalen Plan. Das gilt, bis jemand kommt und wieder geht.", daten={"haus": True})


# --------------------------------------------------------------------------- Rückwege
def _raum(hass: Any, rid: str) -> WindowController:
    for entry in hass.config_entries.async_entries(DOMAIN):
        ctrl = getattr(entry, "runtime_data", None)
        if entry.entry_id == rid and ctrl is not None:
            return ctrl
    raise NichtMoeglich("Diesen Raum gibt es nicht mehr.")


def wege(hass: Any) -> tuple[Any, Any]:
    """(zurueck, automatik) für kern.protokoll.rueckweg("fh", …)."""
    async def zurueck(e: dict[str, Any]) -> tuple[str, float | None]:
        d = e.get("daten") or {}
        if e["a"] == "absenkung":
            await hass.data[DOMAIN]["presence"].async_lassen(True)
            return "Alle Räume heizen wieder nach Plan", None
        if e["a"] in ("heizer", "trocken"):
            return await klima_protokoll.zurueck(hass, e, _raum(hass, d.get("raum", "")) if e["a"] == "heizer" else None)
        ctrl = _raum(hass, d.get("raum", ""))
        if e["a"] == "pause":
            wann = ctrl.pause_geaendert()
            if wann is not None:
                raise Geaendert(f"Schon geändert um {uhr(wann)} Uhr")
            if not ctrl.active:
                raise NichtMoeglich("Die Heizung ist hier nicht mehr pausiert.")
            await ctrl.async_weiterheizen()
            return f"{ctrl.entry.title} heizt weiter, bis das Fenster einmal zu war", None
        if ctrl.away_temp is not None:
            raise NichtMoeglich("Gerade gilt die Absenkung, weil niemand da ist. Nimm zuerst diese zurück.")
        wann = ctrl.soll_geaendert(d["soll"])
        if wann is not None:
            raise Geaendert(f"Schon geändert um {uhr(wann)} Uhr")
        await ctrl.async_halten(d["vorher"], d.get("bis"))
        return f"{ctrl.entry.title} bleibt auf {grad(d['vorher'])}" + (f" bis {uhr(d['bis'])} Uhr" if d.get("bis") else ""), d.get("bis")

    async def automatik(e: dict[str, Any]) -> str:
        if e["a"] == "absenkung":
            await hass.data[DOMAIN]["presence"].async_lassen(False)
            return "Die Heizung ist wieder abgesenkt"
        if e["a"] in ("heizer", "trocken"):
            return await klima_protokoll.automatik(hass, e, _raum(hass, (e.get("daten") or {}).get("raum", "")) if e["a"] == "heizer" else None)
        ctrl = _raum(hass, (e.get("daten") or {}).get("raum", ""))
        if e["a"] == "pause":
            await ctrl.async_weiterheizen(False)
            return f"{ctrl.entry.title}: Das Fenster zählt wieder"
        await ctrl.async_halten(None)
        return f"{ctrl.entry.title} folgt wieder dem Heizplan"

    return zurueck, automatik
