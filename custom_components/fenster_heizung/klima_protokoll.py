"""next2 N10 – Elektroheizer und Luftentfeuchter (Modul 1): Entscheidungen mit Grund ins Kern-Protokoll, dazu die Rückwege.

Elektroheizer:   eingeschaltet (→ bleibt aus, bis er wieder freigegeben wird), ausgeschaltet (nur „Warum?“).
Luftentfeuchter: eingeschaltet (→ bleibt heute aus), ausgeschaltet (nur „Warum?“).
Notiert wird nur, was die Regelung selbst geschaltet hat, nicht was von Hand geschaltet wurde.
"""
from __future__ import annotations

from typing import TYPE_CHECKING, Any

from .const import DOMAIN
from .kern.protokoll import NichtMoeglich, leise, protokoll
from .kern.protokoll_logic import grad, grund
from .pvlogic import (
    FROST_AWAY,
    FROST_GRID,
    FROST_HEATOFF,
    FROST_LIMIT,
    FROST_MILD,
    FROST_PAUSE,
    FROST_PRICE,
    FROST_SENSOR,
    FROST_WARM,
    STATUS_JETZT,
    STATUS_OFF,
    STATUS_SOC,
    STATUS_TIME,
    STATUS_WARM,
    STATUS_WINDOW,
)

if TYPE_CHECKING:
    from .heater import HeaterRoom

AUS = {STATUS_WINDOW: "Fenster offen", STATUS_WARM: "Raum ist warm genug", STATUS_TIME: "außerhalb der erlaubten Zeit", STATUS_OFF: "von Hand gesperrt", STATUS_SOC: "Speicher zu leer",
       FROST_WARM: "Raum ist warm genug", FROST_MILD: "draußen nicht mehr kalt genug", FROST_PAUSE: "Pause nach langer Laufzeit", FROST_LIMIT: "Tageslimit erreicht", FROST_SENSOR: "Raumfühler ohne Werte",
       FROST_PRICE: "Strom zu teuer", FROST_GRID: "Grenze für Netzstrom erreicht", FROST_AWAY: "niemand da", FROST_HEATOFF: "Heizung ist aus"}


@leise
def heizer(h: HeaterRoom, c: dict[str, Any], frost: bool, export: float | None) -> None:
    """Elektroheizer ein oder aus; ein Wechsel der Stufe zählt nicht."""
    ctrl, an = h.ctrl, h.stage > 0
    raum, rid, t = ctrl.entry.title, ctrl.entry.entry_id, ctrl.room_temperature()
    kern = {"g": f"heizer:{rid}", "daten": {"raum": rid}}
    ist = [grund("Raum", f"bis {grad(c['frost']['target'] if frost else c['target'])}", grad(t))] if t is not None else []
    if not an:
        if h.status == STATUS_OFF:   # selbst gesperrt, zum Beispiel über „Rückgängig“: keine neue Entscheidung
            return
        warum = AUS.get(h.status, "kein Überschuss mehr")
        protokoll(ctrl.hass, "fh", "heizer_aus", f"{raum}: Elektroheizer aus", warum[0].upper() + warum[1:], frage=f"{raum}: Warum ist der Elektroheizer aus?",
                  satz=f"Der Elektroheizer ist aus: {warum}.", gruende=ist, zusammen=1800, **kern)
        return
    if h.status == STATUS_JETZT:
        G, unter, satz = ist, "Von Hand gestartet", "„Jetzt heizen“ wurde angetippt. Der Elektroheizer läuft bis zum Ende der Zeit oder bis zum Ziel, auch mit Netzstrom."
    elif frost:
        aussen = h.outdoor_temp()
        G = [*([grund("Außentemperatur", f"unter {grad(c['frost']['out'])}", grad(aussen))] if aussen is not None else []), *ist]
        unter, satz = "Zusatzheizung bei Frost", "Draußen ist es sehr kalt und der Raum wird allein nicht warm genug. Der Elektroheizer hilft mit Netzstrom."
    else:
        G = [grund("Einspeisung", "genug für den Heizer", f"{export / 1000:.1f} kW".replace(".", ","))] if export is not None else []
        G += ist
        unter, satz = "Solarstrom übrig", "Es ist mehr Solarstrom da, als das Haus gerade braucht. Der Elektroheizer macht daraus Wärme."
    protokoll(ctrl.hass, "fh", "heizer", f"{raum}: Elektroheizer an", f"{unter}, {h.power(c) / 1000:.1f} kW".replace(".", ","), frage=f"{raum}: Warum läuft der Elektroheizer?", satz=satz,
              gruende=G, rueck="Der Elektroheizer geht aus und bleibt aus, bis du ihn wieder freigibst.", zusammen=1800, **kern)


@leise
def entfeuchter(hass: Any, dev: dict[str, Any], an: bool, code: str, why: list[str], raum: str, hum: float | None) -> None:
    if code in ("day_off", "pause"):   # von Hand für heute abgeschaltet
        return
    grenze = dev["hi"] if an else dev["lo"]
    regel = hum is not None and (code == "run" if an else hum <= dev["lo"])   # sonst hat etwas anderes entschieden (Fenster, Preis, Nacht)
    G = [grund("Luftfeuchte", f"{'über' if an else 'unter'} {grenze:.0f} %" if regel else "", f"{hum:.0f} %")] if hum is not None else []
    ort = f" ({raum})" if raum else ""
    satz = " ".join(x if x.endswith((".", "!", "?")) else x + "." for x in why[:2]) or ("Die Luft ist zu feucht." if an else "Die Luft ist trocken genug.")
    protokoll(hass, "fh", "trocken" if an else "trocken_aus", f"{dev['name']} {'an' if an else 'aus'}{ort}", (why[0].rstrip(".") if why else "")[:110], g=f"trocken:{dev['id']}",
              frage=f"{dev['name']}: Warum {'an' if an else 'aus'}?", satz=satz, gruende=G,
              rueck="Das Gerät geht aus und bleibt heute aus." if an else "", zusammen=1800, daten={"geraet": dev["id"]})


# --------------------------------------------------------------------------- Rückwege (aus heizung_protokoll.wege gerufen)
def _mgr(hass: Any) -> Any:
    m = (hass.data.get(DOMAIN) or {}).get("entfeuchter")
    if m is None:
        raise NichtMoeglich("Der Luftentfeuchter ist gerade nicht erreichbar.")
    return m


async def _heizer_frei(hass: Any, ctrl: Any, frei: bool) -> None:
    await ctrl.heater.async_set_manual(frei)
    pv = (hass.data.get(DOMAIN) or {}).get("pv")
    if pv is not None:
        await pv.async_evaluate()


async def zurueck(hass: Any, e: dict[str, Any], ctrl: Any) -> tuple[str, float | None]:
    if e["a"] == "heizer":
        await _heizer_frei(hass, ctrl, False)
        return f"{ctrl.entry.title}: Der Elektroheizer bleibt aus", None
    m, did = _mgr(hass), str((e.get("daten") or {}).get("geraet") or "")
    if m.dev(did) is None:
        raise NichtMoeglich("Dieses Gerät gibt es nicht mehr.")
    await m.async_cmd("off_today", "", did)
    return f"{m.dev(did)['name']} bleibt heute aus", None


async def automatik(hass: Any, e: dict[str, Any], ctrl: Any) -> str:
    if e["a"] == "heizer":
        await _heizer_frei(hass, ctrl, True)
        return f"{ctrl.entry.title}: Der Elektroheizer darf wieder"
    m, did = _mgr(hass), str((e.get("daten") or {}).get("geraet") or "")
    await m.async_cmd("on_today", "", did)
    return "Das Gerät regelt wieder von selbst"
