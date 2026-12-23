"""Modul 1 (2027.1.1n6): Wärme-Kern – verbindet die reinen Rechnungen (kern/waerme_logic, ziel_logic, luft_logic) mit den Räumen.

`RaumWaerme` je Raum: Ziel-Kette, Vorlauf, Auskühlen, Pünktlichkeit, Raumluft, Heizung ohne Wirkung.
`HausTakt` fürs Haus: ein Minutentakt für alle Räume und der Abgleich mit dem Gaszähler.

Alte und neue Zielberechnung laufen nebeneinander. Gesteuert wird nach der neuen erst, wenn sie in den Einstellungen von Modul 1
(Bereich „Geräte“) eingeschaltet ist; bis dahin zeigt die Prüfung beide Werte.
"""
from __future__ import annotations

import logging
from datetime import timedelta
from typing import TYPE_CHECKING, Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_time_change
from homeassistant.util import dt as dt_util

from .backup import SafeStore
from .const import CONF_HUMIDITY, DOMAIN, PLAN_MAX_TEMP, PLAN_MIN_TEMP, SIGNAL_MINUTE
from .kern import luft_logic as LU, waerme_logic as W, ziel_logic as Z

if TYPE_CHECKING:
    from . import WindowController

_LOGGER = logging.getLogger(__name__)
WIRKUNG_MIN = 60       # so lange darf ein heizender Raum gleich kalt bleiben
PUENKTLICH_MAX = 180   # Minuten vor und nach dem Schaltpunkt, in denen „pünktlich warm“ gemessen wird
VH_MAX_NEU = 180.0     # „höchstens so früh“ ab Werk in der neuen Rechnung


def neu_aktiv(hass: HomeAssistant) -> bool:
    """Steuert die neue Zielberechnung?"""
    mgr = hass.data.get(DOMAIN, {}).get("general")
    return bool(mgr is not None and (mgr.data.get("kern") or {}).get("neu"))


def _zahl(v: Any) -> float | None:
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    return f if f == f and abs(f) != float("inf") else None


class RaumWaerme:
    def __init__(self, ctrl: WindowController) -> None:
        self.c = ctrl
        self.kette: dict[str, Any] | None = None       # letzte gültige Kette (die gerade steuert)
        self.vergleich: dict[str, Any] | None = None   # {"alt", "neu"} Ziel beider Rechnungen
        self._kuehl: dict[str, Any] | None = None      # laufende Phase ohne Heizung
        self.tau: list[float] = []                     # gelernte Auskühlzeiten in Stunden
        self._warm: dict[str, Any] | None = None       # Messung „pünktlich warm“
        self.puenktlich: list[list[Any]] = []          # [[Datum, Minuten], …], minus = früher warm
        self._ohne: dict[str, Any] | None = None       # heizt, wird aber nicht wärmer
        self.ohne_wirkung = False

    # --- speichern
    def daten(self) -> dict[str, Any]:
        return {"tau": self.tau, "puenktlich": self.puenktlich}

    def laden(self, d: Any) -> None:
        d = d if isinstance(d, dict) else {}
        self.tau = [float(x) for x in d.get("tau") or [] if isinstance(x, (int, float))][-30:]
        self.puenktlich = [x for x in d.get("puenktlich") or [] if isinstance(x, list) and len(x) == 2 and isinstance(x[1], (int, float))][-14:]

    # --- Ziel
    def ziel(self, cur: tuple[int, float], alt_wetter: float, neu_wetter: float, profil: float, hausplan: float) -> tuple[float, float]:
        """(Verschiebung, Ziel) für diesen Schaltpunkt; merkt sich beide Rechnungen."""
        d_alt = alt_wetter + profil + hausplan
        alt = min(max(cur[1] + d_alt, PLAN_MIN_TEMP), PLAN_MAX_TEMP)
        neu = Z.kette(cur[1], profil, neu_wetter, hausplan, PLAN_MIN_TEMP, PLAN_MAX_TEMP)
        an = neu_aktiv(self.c.hass)
        self.vergleich = {"alt": round(alt, 1), "neu": round(neu["ziel"], 1), "aktiv": "neu" if an else "alt"}
        self.kette = neu if an else {**Z.kette(cur[1], profil, alt_wetter, hausplan, PLAN_MIN_TEMP, PLAN_MAX_TEMP), "gedeckelt": False, "delta": d_alt, "ziel": alt}
        return (neu["delta"], neu["ziel"]) if an else (d_alt, alt)

    def ohne_ziel(self) -> None:
        self.kette = self.vergleich = None

    def vorlauf(self, neu: bool, hoechstens: float, hub_max: float) -> dict[str, Any] | None:
        """Nächster wärmerer Schaltpunkt mit Vorlauf: {"punkt", "in", "min", "je_k", "raum"}; None ohne Plan, Messungen oder Bedarf."""
        c = self.c
        cur, nxt, t = c.plan_current(), c.plan_next(), c.room_temperature()
        if not cur or not nxt or t is None or nxt[0][1] <= cur[1] or t >= nxt[0][1]:
            return None
        je = W.minuten_je_grad(c._learn, c._outdoor_now() if neu else None)
        if je is None:
            return None
        hub = nxt[0][1] - t
        return {"punkt": nxt[0], "in": nxt[1], "min": W.vorlauf(hub if neu else min(hub, hub_max), je, hoechstens), "je_k": je, "raum": t}

    # --- jede Minute
    def minute(self) -> bool:
        """Lernen und prüfen. True, wenn sich etwas zum Anzeigen geändert hat."""
        c, now = self.c, dt_util.now()
        t, aussen, auf = c.room_temperature(), c._outdoor_now(), c.ventil_auf()
        zu = not c.window_open()
        self._auskuehlen(now, t, aussen, auf, zu)
        self._messen(now, t, zu)
        return self._wirkung(now, t, auf, zu)

    def _auskuehlen(self, now, t: float | None, aussen: float | None, auf: float, zu: bool) -> None:
        ruht = zu and auf < 0.02 and self.c.heater.stage <= 0 and t is not None and aussen is not None
        p = self._kuehl
        if ruht and p is None:
            self._kuehl = {"t": now, "von": t, "aus": aussen}
        elif p is not None:
            std = (now - p["t"]).total_seconds() / 3600
            if ruht and std < 8:
                p["bis"] = t
                return
            tau = W.auskuehlzeit(p["von"], p.get("bis", p["von"]), (p["aus"] + (aussen if aussen is not None else p["aus"])) / 2, std)
            if tau is not None:
                self.tau = [*self.tau, tau][-30:]
            self._kuehl = None

    @property
    def auskuehl(self) -> float | None:
        """Gelernte Zeitkonstante (Stunden), ab drei Messungen."""
        return W.median(self.tau) if len(self.tau) >= 3 else None

    def _messen(self, now, t: float | None, zu: bool) -> None:
        """Pünktlich warm? Misst, wie weit vor oder nach dem Schaltpunkt der Raum seine Temperatur erreicht."""
        c, w = self.c, self._warm
        if not c._plan_enabled() or c.away_temp is not None or not zu:
            self._warm = None
            return
        cur, nxt = c.plan_current(now), c.plan_next(now)
        if w is None:
            if cur and nxt and nxt[1] <= PUENKTLICH_MAX and nxt[0][1] >= cur[1] + 0.5 and t is not None and t < nxt[0][1] - 0.5:
                self._warm = {"ziel": nxt[0][1], "um": now.replace(second=0, microsecond=0) + timedelta(minutes=nxt[1])}
            return
        diff = round((now - w["um"]).total_seconds() / 60)
        if t is not None and t >= w["ziel"] - 0.3:
            pass
        elif diff < PUENKTLICH_MAX:
            if diff > 0 and cur and abs(cur[1] - w["ziel"]) > 0.05:
                self._warm = None   # inzwischen gilt ein anderer Schaltpunkt
            return
        self.puenktlich = [*self.puenktlich, [w["um"].date().isoformat(), diff]][-14:]
        self._warm = None

    def _wirkung(self, now, t: float | None, auf: float, zu: bool) -> bool:
        """Heizt der Thermostat eine Stunde lang und der Raum wird nicht wärmer? Dann klemmt das Ventil oder die Heizung ist kalt."""
        c, vor = self.c, self.ohne_wirkung
        ziel = c._soll_jetzt()
        if t is None or ziel is None or not zu or c.active or auf < 0.3 or t >= ziel - 0.5:
            self._ohne, self.ohne_wirkung = None, False
        elif self._ohne is None or t >= self._ohne["von"] + 0.2:
            self._ohne, self.ohne_wirkung = {"t": now, "von": t}, False
        elif (now - self._ohne["t"]).total_seconds() >= WIRKUNG_MIN * 60:
            self.ohne_wirkung = True
        return vor != self.ohne_wirkung

    # --- Raumluft
    def luft(self) -> dict[str, Any] | None:
        c = self.c
        st = c.hass.states.get(c.cfg.get(CONF_HUMIDITY) or "")
        rh, t = _zahl(st.state) if st is not None else None, c.room_temperature("rt_dew")
        if rh is None or not 0 < rh <= 100 or t is None:
            return None
        mgr = c._general()
        return {"t": round(t, 1), "rh": round(rh, 1), **LU.luft(t, rh, c._outdoor_now(), mgr.outdoor_rh() if mgr is not None else None)}

    # --- Heizplan-Assistent: früher absenken
    def frueher_absenken(self, von: float, nach: float) -> tuple[int, float] | None:
        """(Minuten, kWh je Tag): So viel früher darf abgesenkt werden, ohne dass es ein halbes Grad kälter wird. None ohne Messung."""
        c, aussen = self.c, self.c._outdoor_now()
        if self.auskuehl is None or aussen is None or von - aussen < 3:
            return None
        minuten = min(90, W.restwaerme(von, aussen, self.auskuehl) // 15 * 15)
        return (minuten, c.room_power_kw() * minuten / 60 * min(1.0, (von - nach) / (von - aussen))) if minuten >= 15 else None

    def info(self) -> dict[str, Any]:
        self.c._current_target_base()   # beide Rechnungen auf den Stand von jetzt bringen
        lab = self.c.hass.data.get(DOMAIN, {}).get("labs")
        vl = {}
        if lab is not None:
            for k, n in (("alt", False), ("neu", True)):
                v = self.vorlauf(n, lab.vh_hoechstens(n), lab.vh_hub())
                vl[k] = v["min"] if v else None
        return {"kette": self.kette, "vergleich": self.vergleich, "vorlauf": vl, "auskuehl": self.auskuehl, "messungen": len(self.tau),
                "puenktlich": self.puenktlich[-1] if self.puenktlich else None, "ohne_wirkung": self.ohne_wirkung}


class HausTakt:
    """Ein Minutentakt für alle Räume, dazu der Abgleich der geschätzten Wärme mit dem Gaszähler des Hauses."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.raeume: dict[str, WindowController] = {}
        self._unsub: CALLBACK_TYPE | None = None
        self._store = SafeStore(hass, 1, f"{DOMAIN}_waermekern")
        self.gas: dict[str, Any] = {"faktor": 1.0, "tag": "", "start": None, "tage": []}

    async def async_start(self) -> None:
        d = await self._store.async_load() or {}
        if isinstance(d.get("gas"), dict):
            self.gas.update({k: d["gas"][k] for k in self.gas if k in d["gas"]})
        self._unsub = async_track_time_change(self.hass, self._takt, second=0)

    def async_stop(self) -> None:
        if self._unsub:
            self._unsub()
            self._unsub = None

    @callback
    def _takt(self, now) -> None:
        for ctrl in list(self.raeume.values()):   # je Raum eine Aufgabe: ein träger Thermostat hält die anderen nicht auf
            self.hass.async_create_task(self._raum(ctrl, now), f"{DOMAIN}_takt")
        if dt_util.as_local(now).minute % 10 == 5:
            try:
                self._gaszaehler()
            except Exception:  # noqa: BLE001 - der Abgleich ist ein Zusatz
                _LOGGER.debug("Gaszähler-Abgleich übersprungen", exc_info=True)

    async def _raum(self, ctrl: WindowController, now) -> None:
        await ctrl.async_minute(now)
        async_dispatcher_send(self.hass, SIGNAL_MINUTE.format(ctrl.entry.entry_id))

    @property
    def faktor(self) -> float:
        return float(self.gas["faktor"])

    def _gaszaehler(self) -> None:
        haus = self.hass.data.get(DOMAIN, {}).get("haus")
        g = haus.kern_werte("gas") if haus is not None else None
        st = self.hass.states.get(g["ent"]) if g and g.get("ent") else None
        stand = _zahl(st.state) if st is not None else None
        if stand is None:
            return
        einheit = str(st.attributes.get("unit_of_measurement") or "").lower()
        kwh = stand / 1000 if einheit == "wh" else stand if einheit == "kwh" else stand * float(g.get("brw") or 10.5)
        heute = dt_util.now().date().isoformat()
        if self.gas["tag"] == heute:
            return
        gestern, start = self.gas["tag"], self.gas["start"]
        if gestern and start is not None and kwh >= start and gestern == (dt_util.now().date() - timedelta(days=1)).isoformat():
            heizt = [c for c in self.raeume.values() if c.fuel_info()["brennstoff"] == "erdgas"]
            waerme = sum((c.waerme.tage.get(gestern) or [0.0])[0] or 0.0 for c in heizt)
            zaehler = (kwh - start) * 0.92   # Kessel mit Brennwert: rund 92 % kommen als Wärme an
            self.gas["tage"] = [*self.gas["tage"], [round(zaehler, 2), round(waerme, 2)]][-400:]
            self.gas["faktor"] = W.abgleich(self.faktor, waerme / max(self.faktor, 0.1), zaehler, W.warmwasser_je_tag(self.gas["tage"]))
        self.gas["tag"], self.gas["start"] = heute, kwh
        self._store.async_delay_save(lambda: {"gas": self.gas}, 30)
