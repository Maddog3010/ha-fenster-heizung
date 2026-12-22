"""next2 N9 – Raum-Karten von Modul 1 (Fenster, Heizung) und Modul 18 (Licht). Regel R14: Fähigkeit `raum.karte`.

fn(raum, entitäten) → {"modul", "titel", "symbol", "zeilen": [{"s" Symbol, "t" Titel, "u" Erklärung, "w" Wert, "art" gut|info|warnung|schlecht,
"ent" schaltbare Lampe, "warum" Gruppe im Protokoll}]} oder None, wenn das Modul in diesem Raum nichts hat. Mehrere Karten: Liste.
"""
from __future__ import annotations

from datetime import timedelta
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from ..const import CONF_THERMOSTATS

FENSTER = ("window", "door", "opening", "garage_door")


def _grad(v: float) -> str:
    return f"{v:.1f} °C".replace(".", ",").replace(",0 ", " ")


def _seit(t: Any) -> str:
    m = int((dt_util.utcnow() - t).total_seconds() // 60)
    return f"seit {m} Min." if m < 90 else f"seit {dt_util.as_local(t):%H:%M} Uhr" if m < 1440 else f"seit {m // 1440} {'Tag' if m < 2880 else 'Tagen'}"


def naechster_punkt(plan: dict[str, Any], jetzt: Any) -> tuple[Any, float] | None:
    """Nächster Schaltpunkt des Heizplans: (Zeitpunkt, Temperatur)."""
    if not plan.get("enabled"):
        return None
    best = None
    for e in plan.get("entries") or []:
        h, m = (int(x) for x in e["time"].split(":"))
        for d in range(8):
            t = (jetzt + timedelta(days=d)).replace(hour=h, minute=m, second=0, microsecond=0)
            if t.weekday() in e["days"] and t > jetzt and (best is None or t < best[0]):
                best = (t, float(e["temp"]))
    return best


def anmelden(hass: HomeAssistant, dienst: Any, register: Any) -> None:
    def fenster(raum: dict[str, Any], ents: list[str]) -> list[dict[str, Any]] | None:
        S, c, out = hass.states, dienst._regler(raum), []
        z = []
        for e in ents:
            st = S.get(e)
            if st is None or not e.startswith("binary_sensor.") or st.attributes.get("device_class") not in FENSTER or "strom_waerme_" in e:
                continue
            auf = st.state == "on"
            z.append({"s": "windowOpen" if auf else "window", "t": st.attributes.get("friendly_name") or e, "u": _seit(st.last_changed) if auf else "",
                      "w": "nicht erreichbar" if st.state in ("unavailable", "unknown") else "offen" if auf else "zu", "art": "info" if auf else "warnung" if st.state == "unavailable" else "gut"})
        if z:
            out.append({"modul": "fh", "titel": "Fenster", "symbol": "windowOpen", "zeilen": sorted(z, key=lambda x: x["w"] != "offen")})
        z = []
        for e in c.cfg.get(CONF_THERMOSTATS) or [] if c is not None else [x for x in ents if x.startswith("climate.")]:
            st = S.get(e)
            if st is None:
                continue
            a, soll = st.attributes, st.attributes.get("temperature")
            heizt = a.get("hvac_action") == "heating"
            txt = "nicht erreichbar" if st.state in ("unavailable", "unknown") else "pausiert, bis das Fenster zu ist" if c is not None and c.active else "heizt" if heizt else "aus" if st.state == "off" else "hält die Temperatur"
            z.append({"s": "radiator", "t": a.get("friendly_name") or e, "u": txt, "w": _grad(float(soll)) if isinstance(soll, (int, float)) and st.state != "off" else "",
                      "art": "warnung" if st.state == "unavailable" or c is not None and c.active else "gut" if heizt else "", **({"warum": 1} if c is not None and c.active else {})})
        p = naechster_punkt(c.plan_dict(), dt_util.now()) if c is not None else None
        if p:
            t = p[0]
            wann = f"{t:%H:%M} Uhr" if t.date() == dt_util.now().date() else f"morgen {t:%H:%M} Uhr" if (t.date() - dt_util.now().date()).days == 1 else f"{('Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So')[t.weekday()]} {t:%H:%M} Uhr"
            z.append({"s": "schedule", "t": f"Ab {wann}", "u": "nächster Schritt im Heizplan", "w": _grad(p[1]), "art": ""})
        if z:
            out.append({"modul": "fh", "titel": "Heizung", "symbol": "radiator", "zeilen": z})
        return out or None

    def licht(_raum: dict[str, Any], ents: list[str]) -> dict[str, Any] | None:
        z = []
        for e in ents:
            st = hass.states.get(e)
            if st is None or not e.startswith("light.") or isinstance(st.attributes.get("entity_id"), (list, tuple)):   # Gruppen: die einzelnen Lampen stehen schon da
                continue
            b = st.attributes.get("brightness")
            an = st.state == "on"
            z.append({"s": "lamp", "t": st.attributes.get("friendly_name") or e, "u": "nicht erreichbar" if st.state == "unavailable" else f"an, {round(b / 2.55)} %" if an and b else "an" if an else "aus",
                      "w": "", "art": "", **({"ent": e, "an": an} if st.state != "unavailable" else {})})
        return {"modul": "li", "titel": "Licht", "symbol": "lamp", "zeilen": z} if z else None

    register.anbieten("raum.karte", "heizung", fenster, rang=50)
    register.anbieten("raum.karte", "licht", licht, rang=30)


__all__ = ["anmelden", "naechster_punkt"]
