"""Modul 13 Batteriespeicher: steuert den Speicher über die Zendure-Integration (HACS „Zendure-HA“).

Wer macht was: Der Zendure Manager regelt jede Sekunde auf den Zähler. Modul 13 stellt nur seinen Betriebsmodus und, für Halten und
Netzladen, die manuelle Leistung. Regeln:
- Ohne „Steuerung an“ geht kein Befehl heraus.
- Einer steuert: Stellt jemand den Manager von Hand um, pausiert Modul 13, bis man es wieder übernehmen lässt.
- Netzladen endet beim Ziel, spätestens nach acht Stunden. Endet die Steuerung, bleibt nie eine feste Leistung stehen.
"""
from __future__ import annotations

import logging
import time
from datetime import timedelta
from typing import Any

from homeassistant.const import EVENT_HOMEASSISTANT_STOP
from homeassistant.core import Context, Event, HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later, async_track_state_change_event, async_track_time_interval
from homeassistant.util import dt as dt_util

from . import batterie_logic as L
from .backup import SafeStore
from .const import DOMAIN
from .kern.abo_logic import signal
from .kern.protokoll import protokoll, rueckweg
from .wallbox_calc import CAR_CHARGING

_LOGGER = logging.getLogger(__name__)
PLATTFORM = "zendure_ha"
TAKT_S = 30
PRUEF_S = 75           # so lange hat der Manager Zeit, einen Befehl zu zeigen
AUTO_NACH_S = 180      # das Auto macht oft kurze Pausen
FREMD_MAX, FREMD_S = 3, 1800
FEHLT = (None, "unavailable", "unknown")
# Schlüssel der Zendure-Entitäten (translation_key bzw. Ende der unique_id)
MGR = {"operation": "op", "manual_power": "watt", "operation_state": "zustand"}
GER = {"fuse_group": "sicherung", "connection_status": "status", "electric_level": "soc", "min_soc": "min", "grid_input_power": "rein",
       "output_home_power": "raus", "solar_input_power": "sonne", "output_pack_power": "laden", "pack_input_power": "entladen"}


def wege(b: BatterieManager) -> tuple[Any, Any]:
    """Rückwege fürs Protokoll: Sperre beim Autoladen zurücknehmen und wieder erlauben."""
    return b._zurueck, b._wieder  # noqa: SLF001


class BatterieManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_batterie")
        self.cfg = L.sauber(None)
        self.netz: dict[str, Any] | None = None      # {"start", "bis", "ziel", "w"}
        self.pause: dict[str, Any] | None = None     # {"t", "text"}
        self.fehler = ""
        self.ents: dict[str, str] = {}
        self.geraete: list[dict[str, Any]] = []
        self._unsubs: list[Any] = []
        self._hoert: Any = None
        self._ziele: tuple[str, ...] = ()
        self._eigene: list[str] = []                 # Kontexte unserer Befehle
        self._soll: tuple[str, int | None] | None = None
        self._geschickt = 0.0
        self._versuche = 0
        self._fremd: list[float] = []
        self._auto_ts = 0.0
        self._sperre_aus = False                     # „Rückgängig“: für diese Ladung nicht halten
        self._grund = ""
        self._verdreht = 0
        self._lief = False                           # steuerte das Modul zuletzt?
        self._arbeitet = False
        self._nochmal = False
        self._schlecht = 0                           # so viele Takte hintereinander fehlt etwas
        self._zu = False                             # wird gerade beendet

    # ---- Start, Stopp, Speichern
    async def async_start(self) -> None:
        d = await self._store.async_load()
        if isinstance(d, dict):
            self.cfg = L.sauber(d.get("cfg"))
            n = d.get("netz")
            if isinstance(n, dict) and all(isinstance(n.get(k), (int, float)) for k in ("start", "bis", "ziel", "w")):
                self.netz = n
            self.pause = d.get("pause") if isinstance(d.get("pause"), dict) else None
        self._lief = self._an()
        self._unsubs += [async_track_time_interval(self.hass, self._takt, timedelta(seconds=TAKT_S)), async_call_later(self.hass, 20, self._takt),
                         self.hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, self._ende)]
        rueckweg(self.hass, "bt", *wege(self))

    async def async_stop(self) -> None:
        """Integration wird entladen: Der Speicher regelt danach selbst weiter."""
        for u in self._unsubs:
            u()
        self._unsubs = []
        if self._hoert:
            self._hoert()
            self._hoert = None
        self._ziele, self._zu = (), True
        if self._an() and not self.pause:
            await self._rueckfall()

    async def _ende(self, _ev: Event) -> None:
        """Home Assistant fährt herunter: Eine feste Leistung würde im Speicher sonst weiterlaufen. „Aus“ stoppt sie sofort."""
        self._zu = True
        if self._an() and not self.pause and self._op() == "manual" and (self._watt() or 0) != 0:
            await self._schicke("off", None)

    def _speichern(self) -> None:
        self._store.async_delay_save(lambda: {"cfg": self.cfg, "netz": self.netz, "pause": self.pause}, 1)

    def _melden(self) -> None:
        async_dispatcher_send(self.hass, signal("batterie"))

    # ---- Lage
    def _mgr(self, k: str) -> Any:
        return self.hass.data.get(DOMAIN, {}).get(k)

    def _modul_an(self) -> bool:
        k = self._mgr("kern")
        return bool(k is not None and k.modul_aktiv("bt"))

    def _an(self) -> bool:
        return self.cfg["steuern"] and self._modul_an()

    def _wert(self, eid: str | None) -> str | None:
        st = self.hass.states.get(eid) if eid else None
        return None if st is None or st.state in FEHLT else st.state

    def _zahl(self, eid: str | None) -> float | None:
        v = self._wert(eid)
        try:
            return float(v) if v is not None else None
        except ValueError:
            return None

    def _op(self) -> str | None:
        return self._wert(self.ents.get("op"))

    def _watt(self) -> float | None:
        return self._zahl(self.ents.get("watt"))

    def _optionen(self) -> list[str]:
        st = self.hass.states.get(self.ents["op"]) if self.ents.get("op") else None
        return list(st.attributes.get("options") or []) if st is not None else []

    def _soc(self) -> float | None:
        """Ladestand des Zendure-Speichers (bei mehreren Geräten der Durchschnitt), sonst der aus den Haus-Werten."""
        w = [v for g in self.geraete if (v := self._zahl(g["e"].get("soc"))) is not None]
        if w:
            return sum(w) / len(w)
        k = self._mgr("kern")
        try:
            return k._akku()[0] if k is not None else None  # noqa: SLF001
        except Exception:  # noqa: BLE001
            return None

    @callback
    def _finden(self) -> None:
        """Manager und Geräte über das Entitäts-Register finden, unabhängig von Namen und Sprache."""
        reg, je = er.async_get(self.hass), {}
        for e in reg.entities.values():
            if e.platform == PLATTFORM and e.device_id and not e.disabled_by:
                je.setdefault(e.device_id, []).append(e)

        def suche(E: list[Any], K: dict[str, str]) -> dict[str, str]:
            out: dict[str, str] = {}
            for e in E:
                for key, name in K.items():
                    if e.translation_key == key or (not e.translation_key and e.unique_id.endswith(f"_{key}")):
                        out.setdefault(name, e.entity_id)
            return out

        ents, ger = {}, []
        for dev, E in je.items():
            m = suche(E, MGR)
            if m.get("op", "").startswith("select.") and m.get("watt", "").startswith("number."):
                ents = m
                continue
            g = suche(E, GER)
            if "sicherung" in g:
                d = dr.async_get(self.hass).async_get(dev)
                ger.append({"name": (d.name_by_user or d.name if d else "") or "Speicher", "e": g})
        self.ents, self.geraete = ents, sorted(ger, key=lambda x: x["name"])
        ziele = tuple(x for x in (ents.get("op"), ents.get("watt")) if x)
        if ziele != self._ziele:
            if self._hoert:
                self._hoert()
            self._ziele = ziele
            self._hoert = async_track_state_change_event(self.hass, list(ziele), self._geaendert) if ziele else None

    def _p1(self) -> dict[str, Any]:
        eid = next((str(e.data.get("p1meter") or "") for e in self.hass.config_entries.async_entries(PLATTFORM)), "")
        st = self.hass.states.get(eid) if eid else None
        if st is None:
            return {"ent": eid, "da": False, "w": None}
        w = self._zahl(eid)
        if w is not None and str(st.attributes.get("unit_of_measurement") or "W") in ("kW", "kilowatt", "kilowatts"):
            w *= 1000
        return {"ent": eid, "da": True, "w": w, "name": st.name, "alt": (dt_util.utcnow() - st.last_reported).total_seconds()}

    def _bezug(self) -> float | None:
        """Netzleistung aus den Haus-Werten, Bezug positiv."""
        from .geraete_calc import watts  # noqa: PLC0415

        h = self._mgr("haus")
        try:
            en = h.snapshot()["energy"] if h is not None and h.ready else {}
            st = self.hass.states.get(en["ent"]["grid"]) if en and en["ent"].get("grid") else None
            w = watts(st.state, st.attributes.get("unit_of_measurement")) if st is not None else None
        except Exception:  # noqa: BLE001 - nur für die Prüfung
            return None
        return None if w is None else -w if en.get("sign") != "import" else w

    def _lage(self) -> dict[str, Any]:
        G = []
        for g in self.geraete:
            e = g["e"]
            s = self._zahl(e.get("status"))
            G.append({"name": g["name"], "sicherung": self._wert(e.get("sicherung")), "status": int(s) if s is not None else None,
                      "soc": self._zahl(e.get("soc")), "min": self._zahl(e.get("min")),
                      **{k: self._zahl(e.get(k)) for k in ("rein", "raus", "sonne", "laden", "entladen")}})
        return {"manager": bool(self.ents), "op": self._op(), "p1": self._p1(), "geraete": G, "soc": self._soc(), "verdreht": self._verdreht >= 4}

    def _auto_laedt(self) -> bool:
        w = self._mgr("wallbox")
        if w is not None and w.cfg.get("enabled") and (w.info or {}).get("car") == CAR_CHARGING:
            self._auto_ts = time.time()
        return time.time() - self._auto_ts < AUTO_NACH_S

    # ---- Takt
    async def _takt(self, _now: Any = None) -> None:
        if self._zu:
            return
        if self._arbeitet:   # gleich noch einmal, damit kein Tippen verloren geht
            self._nochmal = True
            return
        self._arbeitet = True
        try:
            self._nochmal = True
            while self._nochmal:
                self._nochmal = False
                await self._schritt()
        except Exception:  # noqa: BLE001 - der Takt darf nie abbrechen
            _LOGGER.exception("Batterie: Takt fehlgeschlagen")
        finally:
            self._arbeitet = False
        self._melden()

    async def _schritt(self) -> None:
        self._finden()
        p, b = self._p1(), self._bezug()
        if p.get("w") is not None and b is not None and min(abs(p["w"]), abs(b)) >= 200:
            self._verdreht = min(8, self._verdreht + 1) if L.vorzeichen_falsch(p["w"], b) else max(0, self._verdreht - 2)
        if not self._an():
            if self._lief:
                self._lief = False
                self.netz, self.fehler, self._grund = None, "", ""
                self._speichern()
                if not self.pause:
                    await self._rueckfall()
                self.pause = None
            return
        self._lief = True
        if self.pause:
            return
        lage, jetzt, laedt = self._lage(), time.time(), self._auto_laedt()
        if not laedt and self._sperre_aus:
            self._sperre_aus = False
            k = self._mgr("kern")
            if k is not None and k.protokoll is not None:
                k.protokoll.wieder("bt", "auto")
        if warum := L.netz_ende(self.netz, jetzt, lage["soc"], lage["p1"].get("alt")):
            self.netz = None
            self._speichern()
            await self._rueckfall()
            protokoll(self.hass, "bt", "netz_ende", "Netzladen beendet", warum, g="netz", satz=f"{warum}. Es gilt wieder: {L.NAMEN[self.cfg['modus']]}.")
        P = L.pruefen(lage)
        if not L.bereit(P):
            self._schlecht += 1
            if self._schlecht >= 4 and self.netz:   # nie blind weiter aus dem Netz laden
                f = next(x for x in P if x["art"] == "fehler")
                self.netz, self.fehler = None, f"Netzladen wurde gestoppt. {f['t']}: {f['u']}"
                self._speichern()
                await self._rueckfall()
            return
        self._schlecht = 0
        modus, grund = L.entscheiden(self.cfg, self.netz, jetzt, lage["soc"], laedt, self._sperre_aus)
        soll = L.befehl(modus, self._optionen(), (self.netz or {}).get("w", 0))
        if soll is None:
            self.fehler = f"Deine Zendure-Integration kann „{L.NAMEN[modus]}“ nicht."
            return
        if self.fehler.startswith("Deine Zendure"):
            self.fehler = ""
        self._erklaeren(grund)
        await self._stellen(soll, jetzt)
        if modus == "netz" and self._zahl(self.ents.get("zustand")) == 2 and jetzt - self._geschickt > PRUEF_S and self._soll == soll:
            self.netz = None   # ältere Zendure-Integrationen zählen andersherum
            self.fehler = "Beim Netzladen hat der Speicher entladen. Netzladen wurde gestoppt."
            self._speichern()
            await self._rueckfall()

    def _erklaeren(self, grund: str) -> None:
        if grund == self._grund:
            return
        alt, self._grund = self._grund, grund
        if grund == "auto_laedt":
            protokoll(self.hass, "bt", "halten", "Akku hält, solange das Auto lädt", "sonst fließt er ins Auto", g="auto", frage="Warum hält der Akku?",
                      satz="Das Auto lädt. Damit sich der Hausspeicher nicht ins Auto entlädt, hält er seinen Ladestand.",
                      gruende=[{"n": "Auto lädt", "soll": "ja", "ist": "ja", "ok": True}, {"n": "Akku beim Autoladen sperren", "soll": "an", "ist": "an", "ok": True}],
                      rueck="Der Akku arbeitet wieder wie gewählt. Das gilt, bis das Auto fertig ist.")
        elif alt == "auto_laedt" and not self._sperre_aus:
            protokoll(self.hass, "bt", "frei", "Akku arbeitet wieder", "das Auto lädt nicht mehr", g="auto", satz=f"Das Auto lädt nicht mehr. Es gilt wieder: {L.NAMEN['netz' if self.netz else self.cfg['modus']]}.")

    async def _stellen(self, soll: tuple[str, int | None], jetzt: float) -> None:
        if L.passt(self._op(), self._watt(), soll):
            self._soll, self._versuche = soll, 0
            if self.fehler.startswith("Der Zendure Manager"):
                self.fehler = ""
            return
        if soll == self._soll:
            if jetzt - self._geschickt < PRUEF_S:
                return
            if self._versuche >= 2:
                self.fehler = "Der Zendure Manager übernimmt den Befehl nicht."
                if jetzt - self._geschickt < 900:   # danach alle 15 Minuten ein neuer Versuch
                    return
        else:
            self._versuche = 0
        self._soll, self._geschickt, self._versuche = soll, jetzt, self._versuche + 1
        await self._schicke(*soll)

    async def _schicke(self, op: str, watt: int | None) -> None:
        """Erst die Leistung, dann der Modus: So läuft nie kurz eine alte Leistung."""
        ctx = Context()
        self._eigene = [*self._eigene[-19:], ctx.id]
        try:
            if watt is not None and self.ents.get("watt") and self._watt() != watt:
                await self.hass.services.async_call("number", "set_value", {"entity_id": self.ents["watt"], "value": watt}, blocking=True, context=ctx)
            if self.ents.get("op") and self._op() != op:
                await self.hass.services.async_call("select", "select_option", {"entity_id": self.ents["op"], "option": op}, blocking=True, context=ctx)
        except Exception as err:  # noqa: BLE001 - Dienst der Zendure-Integration
            self.fehler = "Der Zendure Manager hat den Befehl abgelehnt."
            _LOGGER.warning("Batterie: Befehl %s (%s W) fehlgeschlagen: %s", op, watt, err)

    async def _rueckfall(self) -> None:
        """Nur wenn eine feste Leistung (Halten, Netzladen) steht: zurück auf die Automatik des Speichers."""
        self._soll = None
        if self._op() == "manual" and "smart" in self._optionen():
            if (self._watt() or 0) != 0:   # „Aus“ stoppt sofort, alles andere erst mit dem nächsten Zählerwert
                await self._schicke("off", 0)
            await self._schicke("smart", None)

    # ---- Eingriffe von außen
    @callback
    def _geaendert(self, ev: Event) -> None:
        neu, alt = ev.data.get("new_state"), ev.data.get("old_state")
        if neu is None or neu.state in FEHLT or alt is None or alt.state in FEHLT or alt.state == neu.state or ev.context.id in self._eigene:
            self._melden()
            return
        if self._an() and not self.pause and self._soll is not None and not L.passt(self._op(), self._watt(), self._soll):
            jetzt = time.time()
            self._fremd = [t for t in self._fremd if jetzt - t < FREMD_S] + [jetzt]
            if ev.context.user_id:
                self._pausieren("Der Zendure Manager wurde von Hand umgestellt.")
            elif len(self._fremd) >= FREMD_MAX:
                self._pausieren("Etwas anderes stellt den Zendure Manager immer wieder um, zum Beispiel eine Automation.")
        self.hass.async_create_task(self._takt())

    def _pausieren(self, text: str) -> None:
        self.pause, self.netz, self._soll, self._grund = {"t": time.time(), "text": text}, None, None, ""
        self._speichern()
        protokoll(self.hass, "bt", "pause", "Steuerung pausiert", "von außen umgestellt", g="pause", satz=f"{text} Modul 13 schaltet nichts, bis du es wieder übernehmen lässt.")

    async def _zurueck(self, e: dict[str, Any]) -> tuple[str, float | None]:
        self._sperre_aus, self._grund = True, ""
        await self._takt()
        return "Der Akku arbeitet wieder wie gewählt, bis das Auto fertig ist", None

    async def _wieder(self, e: dict[str, Any]) -> str:
        self._sperre_aus = False
        await self._takt()
        return "Der Akku hält wieder, solange das Auto lädt"

    # ---- Bedienen
    async def tun(self, act: str, d: dict[str, Any]) -> None:
        if act == "einstellen":
            self.cfg = L.sauber({**self.cfg, **{k: v for k, v in d.items() if k in ("auto_sperre", "netz_w", "netz_ziel")}})
        elif act == "steuern":
            if d.get("an") is True:
                self._finden()
                if schlecht := [x for x in L.pruefen(self._lage()) if x["art"] == "fehler"]:
                    raise ValueError(f"{schlecht[0]['t']}: {schlecht[0]['u']}")
            self.cfg["steuern"], self.fehler, self._soll = d.get("an") is True, "", None
            if d.get("an") is True:
                self.pause, self._fremd = None, []
        elif act == "weiter":
            self.pause, self._fremd, self.fehler, self._soll = None, [], "", None
        elif not self._an():
            raise ValueError("Schalte zuerst die Steuerung ein")
        elif self.pause:
            raise ValueError("Die Steuerung ist pausiert")
        elif act == "modus":
            m = d.get("modus")
            if m not in L.MODI or m not in L.moeglich(self._optionen()):
                raise ValueError("Diese Betriebsart kann dein Speicher nicht")
            if m == "netz":
                soc, ziel = self._soc(), self.cfg["netz_ziel"]
                if soc is None:
                    raise ValueError("Der Ladestand fehlt")
                if soc >= ziel:
                    raise ValueError(f"Der Akku hat schon {round(soc)} %, das Ziel ist {ziel} %")
                self.netz = {"start": time.time(), "bis": time.time() + L.NETZ_MAX_H * 3600, "ziel": ziel, "w": self.cfg["netz_w"]}
            else:
                self.cfg["modus"], self.netz = m, None
            self.fehler, self._soll = "", None
        elif act == "netz_stopp":
            self.netz = None
        self._speichern()
        await self._takt()

    # ---- Stand für die Oberfläche
    def snapshot(self) -> dict[str, Any]:
        lage = self._lage()
        P, op = L.pruefen(lage), self._op()
        laedt = time.time() - self._auto_ts < AUTO_NACH_S
        soll, grund = L.entscheiden(self.cfg, self.netz, time.time(), lage["soc"], laedt, self._sperre_aus)
        p1 = lage["p1"]
        return {"cfg": self.cfg, "an": self._an(), "bereit": L.bereit(P), "pruefung": P, "moeglich": L.moeglich(self._optionen()), "netz": self.netz, "pause": self.pause,
                "fehler": self.fehler, "ist": L.erkennen(op, self._watt()), "op": op, "soll": soll, "grund": grund, "soc": lage["soc"],
                "geraete": lage["geraete"], "p1": {"ent": p1["ent"], "w": round(p1["w"]) if p1.get("w") is not None else None}, "wallbox": bool((w := self._mgr("wallbox")) is not None and w.cfg.get("enabled"))}
