"""Stromkosten zum Haus-Energiebuch: jede Stunde mit dem Preis, der damals galt.

Das Energiebuch zählt alle 20 Sekunden mit und bewertet den Takt gleich mit dem Preis von jetzt. Was vor diesem Zähler lag
(oder als kein Preis da war), rechnet `nachtragen` aus den Stundenwerten und dem Preisverlauf nach.

Je Stunde und je Tag werden gespeichert (Reihenfolge = KFELDER):
  bez   Netzbezug gesamt × Preis in € (auch der Teil in den Akku)
  ver   Einspeisung × Vergütung in €
  voll  ganzer Hausverbrauch × Preis in € – so viel hätte alles aus dem Netz gekostet
  imp / exp / use   die dabei bewerteten kWh (so ist zu sehen, was noch ohne Preis ist)
  est   davon Verbrauch in kWh, der nur mit einem Tagesschnitt bewertet ist (geschätzt)
"""
from __future__ import annotations

import logging
from collections.abc import Callable
from datetime import datetime, timedelta
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from .const import DOMAIN
from .stromanbieter import ZEITREIHE, dienst
from .geraete_calc import rate_eur

_LOGGER = logging.getLogger(__name__)

KFELDER = ("bez", "ver", "voll", "imp", "exp", "use", "est")
_K = len(KFELDER)
_PV, _BAT, _NET, _EXP, _IMP = 0, 1, 2, 3, 6  # Stellen in energiebuch.FIELDS
MIN_KWH = 0.0005


def zeile(r: Any) -> list[float] | None:
    """Gespeicherte Zeile prüfen; None, wenn sie nicht passt."""
    if not isinstance(r, list) or len(r) != _K:
        return None
    try:
        return [float(x) for x in r]
    except (TypeError, ValueError):
        return None


def werte(imp: float, exp: float, use: float, ct: float, feed: float, geschaetzt: bool = False) -> list[float]:
    """kWh → Zeile (KFELDER) mit Preis und Vergütung in ct/kWh. Negative Preise sind erlaubt."""
    return [imp * ct / 100, exp * feed / 100, use * ct / 100, imp, exp, use, use if geschaetzt else 0.0]


def dazu(ziel: list[float], z: list[float]) -> None:
    for i, x in enumerate(z):
        ziel[i] += x


def offen(v: list[float], k: list[float] | None) -> tuple[float, float, float]:
    """Noch nicht bewertete kWh eines Abschnitts (Bezug, Einspeisung, Verbrauch): Energiebuch minus schon Bewertetes."""
    k = k or [0.0] * _K
    r = (v[_IMP] - k[3], v[_EXP] - k[4], v[_PV] + v[_BAT] + v[_NET] - k[5])
    return tuple(x if x > MIN_KWH else 0.0 for x in r)  # type: ignore[return-value]


def nachtragen(hours: dict[str, dict[str, list[float]]], days: dict[str, list[float]], kh: dict[str, dict[str, list[float]]], kd: dict[str, list[float]],
               preis: Callable[[str, int], float | None], feed: Callable[[str], float], auslassen: tuple[str, int] | None = None) -> int:
    """Alle Stunden ohne (vollständige) Kosten nachrechnen. Rückgabe: Anzahl der ergänzten Abschnitte.

    preis(Tag, Stunde) liefert ct/kWh oder None. Fehlt nur diese Stunde, gilt der Schnitt des Tages („geschätzt“). Fehlt der Preis
    für den ganzen Tag, bleibt der Tag offen. Tage, von denen es nur noch die Tagessumme gibt, zählen ebenfalls mit dem Schnitt.
    auslassen: die laufende Stunde (sie wird gerade mitgezählt)."""
    n = 0
    for d, ges in days.items():
        rest = offen(ges, kd.get(d))
        if not any(rest):
            continue
        bekannt = [p for h in range(24) if (p := preis(d, h)) is not None]
        if not bekannt:
            continue
        schnitt, fd = sum(bekannt) / len(bekannt), feed(d)
        std = hours.get(d) or {}
        for h, v in std.items():
            if auslassen == (d, int(h)):
                continue
            o = offen(v, (kh.get(d) or {}).get(h))
            if not any(o):
                continue
            ct = preis(d, int(h))
            z = werte(*o, schnitt if ct is None else ct, fd, ct is None)
            dazu(kh.setdefault(d, {}).setdefault(h, [0.0] * _K), z)
            dazu(kd.setdefault(d, [0.0] * _K), z)
            n += 1
        if not std:
            dazu(kd.setdefault(d, [0.0] * _K), werte(*rest, schnitt, fd, True))
            n += 1
    return n


def summe(kd: dict[str, list[float]], start: str, end: str) -> dict[str, float]:
    t = [0.0] * _K
    for d, r in kd.items():
        if start <= d < end:
            dazu(t, r)
    return {k: round(x, 5) for k, x in zip(KFELDER, t)}


# ------------------------------------------------------------ Preise: jetzt und damals
def _haus_preis(hass: HomeAssistant) -> dict[str, Any]:
    haus = hass.data.get(DOMAIN, {}).get("haus")
    return (getattr(haus, "data", None) or {}).get("price") or {}


def _vertrag(hass: HomeAssistant, when: datetime, basis: float | None) -> float | None:
    """Preis aus dem Stromvertrag in Modul 20; ein dynamischer Vertrag rechnet seinen Aufschlag auf `basis`. None ohne Vertrag."""
    anb = hass.data.get(DOMAIN, {}).get("preis_anbieter")
    if anb is None or not hasattr(anb, "preis_mit"):
        return None
    try:
        r = anb.preis_mit("strom", when, basis)
        return float(r["ct"]) if r and r.get("ct") is not None else None
    except Exception:  # noqa: BLE001 - die Kosten dürfen das Energiebuch nie stören
        return None


def _fest(hass: HomeAssistant) -> float | None:
    hp = _haus_preis(hass)
    if hp.get("price_mode") == "entity" or hp.get("price") is None:
        return None
    try:
        return float(hp["price"])
    except (TypeError, ValueError):
        return None


def feed_ct(hass: HomeAssistant, when: datetime | None = None) -> float:
    from .preisdienst import preis  # noqa: PLC0415
    try:
        p = preis(hass, "einspeisung", when)
        return float(p["ct"]) if p and p.get("ct") is not None else 0.0
    except Exception:  # noqa: BLE001
        return 0.0


def strom_ct(hass: HomeAssistant, when: datetime) -> float | None:
    """Preis von jetzt in ct/kWh: Modul 14 oder Tibber, sonst der Preis-Sensor, sonst der Festpreis – ein Vertrag aus Modul 20 geht vor."""
    from .preisdienst import tibber_ct  # noqa: PLC0415
    basis = None
    tm = hass.data.get(DOMAIN, {}).get("tarif")
    try:
        basis = tm.at(when) if tm is not None and tm.src in ZEITREIHE else None
    except Exception:  # noqa: BLE001
        basis = None
    if basis is None:
        basis = tibber_ct(hass, when)
    hp = _haus_preis(hass)
    if basis is None and hp.get("price_mode") == "entity" and hp.get("price_sensor"):
        st = hass.states.get(hp["price_sensor"])
        try:
            basis = rate_eur(float(str(st.state).replace(",", ".")), st.attributes.get("unit_of_measurement")) * 100 if st is not None else None
        except (TypeError, ValueError):
            basis = None
    ct = _vertrag(hass, when, basis)
    return ct if ct is not None else basis if basis is not None else _fest(hass)


async def verlauf(hass: HomeAssistant, tage: list[str]) -> Callable[[str, int], float | None]:
    """Damalige Stundenpreise für die Tage: Verlauf aus Modul 14, Lücken von Tibber oder Octopus, dann aus der Statistik des Preis-Sensors.
    Der heutige Preis wird nie für vergangene Stunden eingesetzt."""
    from .tarif import hour_prices  # noqa: PLC0415
    store = hass.data.get(DOMAIN, {})
    tm = store.get("tarif")
    hist = getattr(tm, "hist", None) or {}
    basis: dict[tuple[str, int], float] = {}
    for d in tage:
        for h, ct in hour_prices(hist.get(d) or []).items():
            basis[(d, h)] = ct
    fehlt = [d for d in tage if sum(1 for h in range(24) if (d, h) in basis) < 23]
    fest = _fest(hass)
    if fehlt and fest is None:
        tz = dt_util.DEFAULT_TIME_ZONE
        a = datetime.fromisoformat(min(fehlt)).replace(tzinfo=tz)
        b = min(datetime.fromisoformat(max(fehlt)).replace(tzinfo=tz) + timedelta(days=1), dt_util.now())
        dazu_h: dict[int, float] = {}
        tb = dienst(hass)
        if tb is not None:
            try:
                dazu_h = await tb.async_history(a, b)
            except Exception as err:  # noqa: BLE001
                _LOGGER.debug("Stromkosten: Verlauf des Anbieters: %s", err)
        eid = _haus_preis(hass).get("price_sensor") or ""
        if eid and len(dazu_h) < (b - a).total_seconds() / 3600 - 1:
            try:
                from homeassistant.components.recorder import get_instance  # noqa: PLC0415
                from homeassistant.components.recorder.statistics import statistics_during_period  # noqa: PLC0415
                res = await get_instance(hass).async_add_executor_job(statistics_during_period, hass, a, b, {eid}, "hour", None, {"mean"})
                st = hass.states.get(eid)
                unit = st.attributes.get("unit_of_measurement") if st is not None else None
                for x in res.get(eid) or []:
                    t = x.get("start")
                    if x.get("mean") is not None:
                        dazu_h.setdefault(int(t.timestamp() if hasattr(t, "timestamp") else float(t)), rate_eur(float(x["mean"]), unit) * 100)
            except Exception as err:  # noqa: BLE001 - ohne Statistik bleiben die Stunden offen
                _LOGGER.debug("Stromkosten: Preis-Statistik: %s", err)
        for ts, ct in dazu_h.items():
            t = datetime.fromtimestamp(ts, tz)
            basis.setdefault((t.strftime("%Y-%m-%d"), t.hour), ct)

    def preis(d: str, h: int) -> float | None:
        b = basis.get((d, h))
        ct = _vertrag(hass, datetime.fromisoformat(d), b)
        return ct if ct is not None else b if b is not None else fest

    return preis
