"""next2 N7 – Modul 2 (Warmwasser): Entscheidungen mit Grund ins Kern-Protokoll, dazu die Rückwege.

Soll:      Zeitplan hebt oder senkt (→ vorheriges Soll bis zum nächsten Schaltpunkt); Aufheizen von Hand, Legionellenschutz,
           Abwesend und gelernte Duschzeiten nur mit „Warum?“.
Heizstab:  an (→ aus bis 22 Uhr), aus (→ noch einmal an, höchstens bis zur eingestellten Temperatur, eine Stunde).
           Verbrühschutz und „warm genug“ nur mit „Warum?“.
Nicht im Protokoll: die Zirkulationspumpe. Sie schaltet bis zu 48-mal am Tag, ihr Zustand steht in der Karte „Zirkulation“.
"""
from __future__ import annotations

import time
from datetime import datetime, timedelta
from typing import TYPE_CHECKING, Any

from homeassistant.util import dt as dt_util

from .kern.protokoll import Geaendert, NichtMoeglich, leise, protokoll, uhr
from .kern.protokoll_logic import grad, grund, leistung

if TYPE_CHECKING:
    from .wasser import WasserManager

STAB_AUS_BIS = 22        # Uhr
STAB_AN_S = 3600
STAB_AUS_GILT_S = 2 * 3600   # so lange lässt sich „Heizstab aus“ zurücknehmen
NOCHMAL_S = 1800   # reagiert der Heizstab nicht, wird derselbe Befehl wiederholt: kein neuer Eintrag
PLAN = ("plan", "gehalten")


def naechster_wechsel(cfg: dict[str, Any], jetzt: datetime) -> datetime | None:
    """Nächster Zeitpunkt, zu dem der Zeitplan eine andere Temperatur verlangt (höchstens 8 Tage voraus)."""
    from .wasser import day_key, schedule_temp, tm  # noqa: PLC0415 - gegenseitiger Import

    ist = schedule_temp(cfg, jetzt.weekday(), jetzt.hour * 60 + jetzt.minute)
    for t in range(9):
        tag = (jetzt + timedelta(days=t)).replace(hour=0, minute=0, second=0, microsecond=0)
        for m in sorted({0, *(tm(w[k]) for w in cfg["heat"][day_key(tag.weekday())] for k in ("from", "to"))}):
            wann = tag.replace(hour=m // 60, minute=m % 60)
            if wann > jetzt and schedule_temp(cfg, tag.weekday(), m) != ist:
                return wann
    return None


@leise
def soll(mgr: WasserManager, want: float, ursache: str, control: float | None, jetzt: datetime) -> None:
    """Neues Soll. `ursache`: plan, gehalten, boost, legionellen, weg, duschzeit."""
    alt = mgr._prot_soll
    mgr._prot_soll = (want, ursache)
    if alt is None or alt == (want, ursache) or "hausplan" in (ursache, alt[1]) or ursache == "gehalten" or not mgr.cfg["ent"]["src"]:   # den Hausplan schreibt der Plan selbst
        return
    vorher, davor = alt
    oben = [grund("Oben im Speicher", "", grad(control))] if control is not None else []
    ab = uhr(jetzt)
    if ursache == "legionellen":
        leg = mgr.cfg["leg"]
        protokoll(mgr.hass, "ww", "legionellen", "Legionellenschutz läuft", f"Einmal auf {grad(leg['temp'])}", g="soll", frage="Warum läuft der Legionellenschutz?",
                  satz=f"Einmal in der Woche wird der ganze Speicher auf {grad(leg['temp'])} erhitzt, damit sich keine Keime vermehren.",
                  gruende=[grund("Wochentag und Uhrzeit", f"ab {leg['time']} Uhr", "erreicht"), grund("Halten", f"{leg['hold']} Minuten", grad(leg["temp"])), *oben])
        return
    if ursache == "boost":
        protokoll(mgr.hass, "ww", "boost", "Speicher wird voll aufgeheizt", "Von Hand gestartet", g="soll", frage="Warum wird der Speicher voll aufgeheizt?",
                  satz="Jemand hat „Jetzt voll aufheizen“ gewählt. Danach gilt wieder der Zeitplan.", gruende=[grund("Ziel", "", grad(want)), *oben])
        return
    if want == vorher:
        return
    tat = f"Warmwasser auf {grad(want)}" if want > vorher else f"Warmwasser abgesenkt auf {grad(want)}"
    if ursache == "weg":
        protokoll(mgr.hass, "ww", "weg", tat, "Abwesend", g="soll", frage="Warum ist das Warmwasser abgesenkt?", satz="Solange niemand da ist, bleibt der Speicher auf der Absenktemperatur.",
                  gruende=[grund("Abwesend", "eingeschaltet", "ja"), grund("Vorher", "", grad(vorher))])
        return
    if ursache == "duschzeit":
        protokoll(mgr.hass, "ww", "duschzeit", tat, "Gelernte Duschzeit", g="soll", frage=f"Warum {grad(want)} im Speicher?", satz="Um diese Zeit wird meistens geduscht. Der Speicher ist deshalb rechtzeitig warm.",
                  gruende=[grund("Duschzeit", "steht bevor", "ja"), grund("Vorher", "", grad(vorher)), *oben])
        return
    nxt = naechster_wechsel(mgr.gilt(), jetzt)
    bis = f"{'' if nxt.date() == jetzt.date() else 'morgen ' if nxt.date() == jetzt.date() + timedelta(days=1) else f'{nxt:%d.%m.} '}{uhr(nxt)} Uhr" if nxt else ""
    G = [grund("Zeitplan", f"ab {ab} Uhr", grad(want)), grund("Vorher", "", grad(vorher)), *oben]
    if bis:
        G.append(grund("Nächster Schaltpunkt", "", bis))
    kann = davor in PLAN
    protokoll(mgr.hass, "ww", "plan", tat, f"Zeitplan ab {ab} Uhr", g="soll", frage=f"Warum {grad(want)} im Speicher?", satz=f"So steht es im Zeitplan: ab {ab} Uhr {grad(want)}.", gruende=G,
              rueck=f"Das Soll geht zurück auf {grad(vorher)}. Das gilt bis zum nächsten Schaltpunkt{f' ({bis})' if bis else ''}." if kann else "",
              bis=nxt.timestamp() if nxt else None, daten={"vorher": vorher, "bis": nxt.timestamp() if nxt else None, "tag": jetzt.weekday(), "minute": jetzt.hour * 60 + jetzt.minute})


@leise
def stab(mgr: WasserManager, an: bool, control: float | None, avail: float | None, soc_ok: bool, weg: bool) -> None:
    """Heizstab geschaltet."""
    st = mgr.hass.states.get(mgr.cfg["ent"]["rod"])
    if st is None or st.state in ("unavailable", "unknown"):
        return   # nicht erreichbar: es wurde nichts geschaltet
    pv, u = mgr.gilt()["pv"], mgr._ueb
    soc = [grund("Akku", f"mindestens {round(u['soc_min'])} %", f"{round(u['soc'])} %", soc_ok)] if u.get("soc") is not None and u.get("soc_min") else []
    oben = [grund("Speicher oben", f"Sonne darf bis {grad(pv['max'])}", grad(control), control < pv["max"])] if control is not None else []
    if an:
        protokoll(mgr.hass, "ww", "stab_an", "Heizstab eingeschaltet", f"{leistung(avail or 0)} Überschuss" + (f", Akku bei {round(u['soc'])} %" if u.get("soc") is not None else ""),
                  g="stab", zusammen=NOCHMAL_S, frage="Warum heizt der Heizstab?", satz="Die Sonne liefert mehr, als das Haus braucht. Statt ins Netz geht der Strom in den Speicher.",
                  gruende=[grund("Überschuss", f"mindestens {leistung(pv['min'])}", leistung(avail or 0)), *soc, *oben, grund("Jemand ist zu Hause", "nicht abwesend", "ja")],
                  rueck=f"Der Heizstab geht aus und bleibt bis {STAB_AUS_BIS} Uhr aus, auch wenn die Sonne scheint.")
        return
    from .wasser import SAFE_MAX  # noqa: PLC0415

    kern: dict[str, Any] = {"g": "stab", "frage": "Warum ist der Heizstab aus?", "zusammen": NOCHMAL_S}
    if control is not None and control >= SAFE_MAX:
        protokoll(mgr.hass, "ww", "schutz", "Heizstab ausgeschaltet", "Verbrühschutz", satz=f"Ab {grad(SAFE_MAX)} wird immer abgeschaltet, damit sich niemand verbrüht.",
                  gruende=[grund("Speicher oben", f"unter {grad(SAFE_MAX)}", grad(control), False)], **kern)
    elif control is not None and control >= pv["max"]:
        protokoll(mgr.hass, "ww", "stab_voll", "Heizstab ausgeschaltet", f"Speicher hat {grad(control)}", satz="Der Speicher ist so warm, wie die Sonne ihn machen darf.", gruende=oben, **kern)
    elif weg:
        protokoll(mgr.hass, "ww", "stab_weg", "Heizstab ausgeschaltet", "Abwesend", satz="Solange niemand da ist, braucht es kein zusätzliches Warmwasser.", gruende=[grund("Abwesend", "eingeschaltet", "ja")], **kern)
    else:
        netto = (avail or 0) - pv["watt"]
        unter = f"Akku unter {round(u['soc_min'])} %" if not soc_ok and u.get("soc_min") else "Zu wenig Überschuss"
        protokoll(mgr.hass, "ww", "stab_aus", "Heizstab ausgeschaltet", unter,
                  satz="Der Akku ist zuerst dran." if not soc_ok else "Die Sonne reicht für den Heizstab nicht mehr. Er würde jetzt Strom aus dem Netz ziehen.",
                  gruende=[grund("Überschuss", f"Heizstab braucht {leistung(pv['watt'])}", leistung(max(0.0, avail or 0)), netto > -100), *soc, *oben],
                  rueck=f"Der Heizstab geht noch einmal an: höchstens eine Stunde und höchstens bis {grad(pv['max'])}. Fehlt die Sonne, kommt der Strom aus dem Akku oder dem Netz.",
                  bis=time.time() + STAB_AUS_GILT_S, **kern)


def wege(mgr: WasserManager) -> tuple[Any, Any]:
    async def zurueck(e: dict[str, Any]) -> tuple[str, float | None]:
        E, s, d = mgr.cfg["ent"], mgr.state, e.get("daten") or {}
        if not mgr.active():
            raise NichtMoeglich("Warmwasser ist gerade ausgeschaltet.")
        if e["a"] == "plan":
            wann = mgr.soll_geaendert()
            if wann is not None:
                raise Geaendert(f"Schon geändert um {uhr(wann)} Uhr")
            s["halten"] = {"want": float(d["vorher"]), "bis": d.get("bis")}
            await mgr.async_jetzt()
            return f"Warmwasser bleibt auf {grad(d['vorher'])}" + (f" bis {uhr(d['bis'])} Uhr" if d.get("bis") else ""), d.get("bis")
        an = e["a"] == "stab_an"
        st = mgr.hass.states.get(E["rod"]) if E["rod"] else None
        if st is None or st.state in ("unavailable", "unknown"):
            raise NichtMoeglich("Der Heizstab ist gerade nicht erreichbar.")
        if (st.state == "on") != an:
            raise Geaendert(f"Schon geändert um {uhr(st.last_changed)} Uhr")
        if an:
            jetzt = dt_util.now()
            bis = jetzt.replace(hour=STAB_AUS_BIS, minute=0, second=0, microsecond=0)
            bis = bis if bis > jetzt else bis + timedelta(days=1)
            s["stab_aus_bis"], s["stab_an_bis"] = bis.timestamp(), 0.0
            text, gilt = f"Heizstab aus, bleibt aus bis {STAB_AUS_BIS}:00", bis.timestamp()
        else:
            gilt = time.time() + STAB_AN_S
            s["stab_an_bis"], s["stab_aus_bis"] = gilt, 0.0
            text = f"Heizstab an, höchstens bis {uhr(gilt)} Uhr"
        await mgr.async_jetzt()
        return text, gilt

    async def automatik(e: dict[str, Any]) -> str:
        if e["a"] == "plan":
            mgr.state["halten"] = None
            await mgr.async_jetzt()
            return "Warmwasser folgt wieder dem Zeitplan"
        mgr.state["stab_aus_bis"] = mgr.state["stab_an_bis"] = 0.0
        await mgr.async_jetzt()
        return "Der Heizstab folgt wieder der Sonne"

    return zurueck, automatik
