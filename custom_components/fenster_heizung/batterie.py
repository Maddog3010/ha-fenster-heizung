"""Modul 13 Batteriespeicher: wählt die Betriebsart und lässt sie vom Treiber des Speichers umsetzen (batterie_treiber.py).

Wer macht was: Auf den Zähler regelt immer der Speicher selbst. Modul 13 stellt nur seine Betriebsart um. Regeln für jeden Speicher:
- Ohne „Steuerung an“ geht kein Befehl heraus.
- Einer steuert: Stellt jemand den Speicher von Hand um, pausiert Modul 13, bis man es wieder übernehmen lässt.
- Netzladen endet beim Ziel, spätestens nach acht Stunden. Endet die Steuerung, bleibt nie eine feste Leistung stehen.
"""
from __future__ import annotations

import logging
import time
from datetime import timedelta
from typing import Any

from homeassistant.const import EVENT_HOMEASSISTANT_STOP
from homeassistant.core import Context, Event, HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later, async_track_state_change_event, async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import batterie_logic as L
from . import batterie_plan as P
from .backup import SafeStore
from .batterie_treiber import FEHLT, TREIBER, Basis, Soll, ZendureTreiber
from .batterie_verlauf import Verlauf, aufteilen
from .const import DOMAIN
from .kern.abo_logic import signal
from .kern.protokoll import protokoll, rueckweg
from .melden import empfaenger, senden
from .wallbox_calc import CAR_CHARGING

_LOGGER = logging.getLogger(__name__)
TAKT_S = 30
PRUEF_S = 75           # so lange hat der Speicher Zeit, einen Befehl zu zeigen
AUTO_NACH_S = 180      # das Auto macht oft kurze Pausen
FREMD_MAX, FREMD_S = 3, 1800
PLAN_S = 900
LADE_S = 300           # so lange darf beim Netzladen nichts ankommen
STILL_S = 600          # so lange darf der Speicher fehlen, bevor es eine Meldung gibt


def wege(b: BatterieManager) -> tuple[Any, Any]:
    """Rückwege fürs Protokoll: Sperre beim Autoladen zurücknehmen und wieder erlauben."""
    return b._zurueck, b._wieder  # noqa: SLF001


class BatterieManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_batterie")
        self._vstore = Store(hass, 1, f"{DOMAIN}_batterie_verlauf")
        self.verlauf = Verlauf()
        self._vgespeichert = 0.0
        self.cfg = L.sauber(None)
        self.netz: dict[str, Any] | None = None      # {"start", "bis", "ziel", "w"}
        self.pause: dict[str, Any] | None = None     # {"t", "text"}
        self.fehler = ""
        self._fart = ""                              # befehl | kann | netz: wann der Fehler von selbst verschwindet
        self.zuletzt = ""                            # zuletzt eingestellte Betriebsart (auch nach einem Neustart)
        self.tr: Basis = ZendureTreiber(hass, self)
        self._zendure = self.tr
        self._unsubs: list[Any] = []
        self._hoert: Any = None
        self._ziele: tuple[str, ...] = ()
        self._eigene: list[str] = []                 # Kontexte unserer Befehle
        self._soll: Soll | None = None
        self._skripte: Soll | None = None            # für diesen Befehl liefen die Skripte schon
        self._geschickt = 0.0
        self._versuche = 0
        self._fremd: list[float] = []
        self._auto_ts = 0.0
        self._sperre_aus = False                     # „Rückgängig“: für diese Ladung nicht halten
        self._grund = ""
        self._lief = False                           # steuerte das Modul zuletzt?
        self._arbeitet = False
        self._nochmal = False
        self._schlecht = 0                           # so viele Takte hintereinander fehlt etwas
        self._zu = False                             # wird gerade beendet
        self.plan: dict[str, Any] | None = None      # Laden und Halten nach Preis (batterie_plan.py)
        self.plan_fehlt: list[str] = []
        self._plan_ts = 0.0
        self.weg: list[int] = []                     # Stunden, in denen der Plan nicht eingreifen soll
        self.plan_aus = 0.0                          # bis dahin greift der Plan nicht ein (zurückgenommen oder etwas ging schief)
        self._haelt_bis = 0.0
        self.auto: dict[str, Any] | None = None      # was das Auto vorhat (Modul 8)
        self._auto_key: Any = None
        self._lade_seit = 0.0                        # seit wann beim Netzladen nichts ankommt
        self._lade_neu = False                       # schon ein zweiter Versuch?
        self._still_seit = 0.0
        self._gemeldet: set[str] = set()
        self._haelt_art = ""                         # „pv“ (Überschuss lädt weiter) oder „halten“

    # ---- Start, Stopp, Speichern
    async def async_start(self) -> None:
        d = await self._store.async_load()
        if isinstance(d, dict):
            self.cfg = L.sauber(d.get("cfg"))
            n = d.get("netz")
            if isinstance(n, dict) and all(isinstance(n.get(k), (int, float)) for k in ("start", "bis", "ziel", "w")):
                self.netz = n
            self.pause = d.get("pause") if isinstance(d.get("pause"), dict) else None
            self.plan_aus = float(d["plan_aus"]) if isinstance(d.get("plan_aus"), (int, float)) else 0.0
            self.weg = [int(x) for x in d.get("weg") or [] if isinstance(x, (int, float))][:96]
            self.zuletzt = d.get("zuletzt") if d.get("zuletzt") in L.MODI else ""
        self.verlauf.laden(await self._vstore.async_load())
        self._treiber()
        self._lief = self._an()
        self._unsubs += [async_track_time_interval(self.hass, self._takt, timedelta(seconds=TAKT_S)), async_call_later(self.hass, 20, self._takt),
                         self.hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, self._ende)]
        rueckweg(self.hass, "bt", *wege(self))

    def _treiber(self) -> None:
        if self.tr.id != self.cfg["treiber"]:
            self.tr = self._zendure if self.cfg["treiber"] == "zendure" else TREIBER[self.cfg["treiber"]](self.hass, self)

    async def async_stop(self) -> None:
        """Integration wird entladen: Der Speicher regelt danach selbst weiter."""
        for u in self._unsubs:
            u()
        self._unsubs = []
        if self._hoert:
            self._hoert()
            self._hoert = None
        self._ziele, self._zu = (), True
        await self._vstore.async_save(self.verlauf.daten())
        if self._an() and not self.pause:
            await self._rueckfall()
            await self._store.async_save(self._daten())

    async def _ende(self, _ev: Event) -> None:
        """Home Assistant fährt herunter: Eine feste Leistung würde im Speicher sonst weiterlaufen."""
        self._zu = True
        self._vstore.async_delay_save(self.verlauf.daten, 0)
        if self._an() and not self.pause:
            for s in self.tr.halt():
                await self._schicke(s)

    def _daten(self) -> dict[str, Any]:
        return {"cfg": self.cfg, "netz": self.netz, "pause": self.pause, "zuletzt": self.zuletzt, "plan_aus": self.plan_aus, "weg": self.weg}

    def _speichern(self) -> None:
        self._store.async_delay_save(self._daten, 1)

    def _melden(self) -> None:
        async_dispatcher_send(self.hass, signal("batterie"))

    # ---- Haus: von den Treibern genutzt
    def _mgr(self, k: str) -> Any:
        return self.hass.data.get(DOMAIN, {}).get(k)

    def _energie(self) -> tuple[dict[str, Any], str]:
        h = self._mgr("haus")
        d = h.snapshot() if h is not None and h.ready else {}
        return (d or {}).get("energy") or {}, (d or {}).get("soc") or ""

    def _w(self, eid: str) -> float | None:
        from .geraete_calc import watts  # noqa: PLC0415

        st = self.hass.states.get(eid) if eid else None
        return watts(st.state, st.attributes.get("unit_of_measurement")) if st is not None else None

    def bezug(self) -> float | None:
        """Netzleistung aus den Haus-Werten, Bezug positiv."""
        try:
            en, _ = self._energie()
            w = self._w((en.get("ent") or {}).get("grid") or "")
        except Exception:  # noqa: BLE001 - nur für Anzeige und Prüfung
            return None
        return None if w is None else -w if en.get("sign") != "import" else w

    def haus_soc(self) -> float | None:
        k = self._mgr("kern")
        try:
            return k._akku()[0] if k is not None else None  # noqa: SLF001
        except Exception:  # noqa: BLE001
            return None

    def haus_akku(self) -> tuple[float, float] | None:
        """(Laden W, Entladen W) aus den Haus-Werten, None ohne Leistungssensor."""
        from .speicher import gesamt, leistung, liste  # noqa: PLC0415

        try:
            B = liste(*self._energie())
            if not B or all(self._w(b[k]) is None for b in B for k in ("bat", "bchg", "bdis")):
                return None
            return gesamt([leistung(b, self._w) for b in B])
        except Exception:  # noqa: BLE001
            return None

    def haus_cap(self) -> float | None:
        k = self._mgr("kern")
        try:
            return k._akku()[2] if k is not None else None  # noqa: SLF001
        except Exception:  # noqa: BLE001
            return None

    # ---- Meldungen aufs Handy
    def _an_wen(self) -> list[str]:
        if to := self.cfg["melden"]["to"]:
            return to
        for f in (lambda: self._mgr("kern").hausplan.cfg["push"]["to"], lambda: self._mgr("wallbox").cfg["notify"]["to"]):
            try:
                if to := f():
                    return list(to)
            except Exception:  # noqa: BLE001 - dieses Modul ist nicht eingerichtet
                continue
        return []

    async def _push(self, k: str, titel: str, text: str, stoerung: bool = True) -> None:
        """Eine Störung meldet sich einmal, bis sie vorbei ist (`_wieder_gut`)."""
        if k in self._gemeldet or not self.cfg["melden"]["an" if stoerung else "fertig"]:
            return
        if stoerung:
            self._gemeldet.add(k)
        for svc in empfaenger(self.hass, "akku", self._an_wen()):
            if not self.hass.services.has_service(*svc.split(".", 1)):
                continue
            try:
                await senden(self.hass, svc, {"title": titel, "message": text}, "akku")
            except Exception as err:  # noqa: BLE001 - nie die Steuerung stören
                _LOGGER.debug("Meldung über %s: %s", svc, err)

    def _wieder_gut(self, *k: str) -> None:
        self._gemeldet -= set(k)

    # ---- Auto (Modul 8)
    async def _auto_holen(self) -> None:
        """Angesteckt, abgesteckt oder anders geplant: Die Zeitleiste wird sofort neu gerechnet."""
        w, a = self._mgr("wallbox"), None
        try:
            a = await w.vorschau() if w is not None else None
        except Exception:  # noqa: BLE001 - ohne Modul 8 plant die Zeitleiste ohne Auto
            _LOGGER.debug("Batterie: Ladeplan des Autos nicht lesbar", exc_info=True)
        steckt = bool(a and a["steckt"])
        key = (a["name"], a["art"], a["abfahrt"], a["ziel"], tuple((round(f["e"] / 900), round(f["kwh"])) for f in a["fenster"])) if steckt else None
        vorher, self.auto = bool(self.auto and self.auto["steckt"]), a
        if key != self._auto_key:
            self._auto_key, self._plan_ts = key, 0.0
            if steckt != vorher and self._an() and self.cfg["modus"] == "plan":
                F = [f for f in a["fenster"] if f["e"] > time.time()] if steckt else []
                uhr = lambda t: dt_util.as_local(dt_util.utc_from_timestamp(t)).strftime("%-H:%M")  # noqa: E731
                protokoll(self.hass, "bt", "auto_plan", "Zeitleiste neu gerechnet", f"{a['name']} angesteckt" if steckt else "das Auto ist abgesteckt", g="auto",
                          satz=(f"{a['name']} ist angesteckt und lädt voraussichtlich ab {uhr(F[0]['s'])} Uhr {sum(f['kwh'] for f in F):.0f} kWh. Der Akku plant darum herum." if F
                                else f"{a['name']} ist angesteckt, Modul 8 hat aber keine Ladung vor." if steckt else "Das Auto ist abgesteckt. Der Akku plant wieder ohne es."))

    # ---- Spar-Automatik: Zeitleiste rechnen und umsetzen
    @staticmethod
    def _tagesende() -> float:
        return (dt_util.now().replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)).timestamp()

    def _planen(self, soc: float | None) -> None:
        """Alle 15 Minuten neu. Rechnet als Vorschau auch in den anderen Betriebsarten, geschaltet wird hier nichts."""
        jetzt, c = time.time(), self.cfg["preis"]
        if jetzt - self._plan_ts < PLAN_S and self.plan is not None and int(jetzt // 3600) == int(self._plan_ts // 3600):
            return
        k, d, fehlt = self._mgr("kern"), self.tr.daten(), []

        def q(name: str, *a: Any) -> Any:
            r = k.register.frage(name, *a) if k is not None else None
            return r.wert if r is not None and r.ok else None

        preise = P.stundenpreise(q("tarif.verlauf", P.MAX_H + 1) or [], jetzt)
        pr = (k._preis("strom") or {}) if k is not None else {}  # noqa: SLF001
        if fest := len(preise) < 2 and not pr.get("dyn") and bool(pr.get("ct")):   # Festpreis: Zeitleiste nur mit Sonne und Verbrauch
            preise = [(int(jetzt // 3600) * 3600 + i * 3600, float(pr["ct"])) for i in range(24)]
        if len(preise) < 2:
            fehlt.append("Strompreise je Stunde. Einrichten in Modul 14 mit einem dynamischen Tarif.")
        if not d["cap"]:
            fehlt.append("Größe des Speichers. Eintragen unter Haus › Energiequellen.")
        if soc is None:
            fehlt.append("Ladestand des Speichers.")
        self.plan_fehlt = fehlt
        if fehlt:
            self.plan = None
            return
        d0, pv = dt_util.now().replace(hour=0, minute=0, second=0, microsecond=0), {}
        for tag in (0, 1):
            for r in q("solar.stunden", tag) or []:
                pv[int((d0 + timedelta(days=tag)).replace(hour=int(r["h"])).timestamp())] = float(r["kwh"])
        eb = self._mgr("ebuch")
        std, heute, w = getattr(eb, "hours", None) or {}, d0.date().isoformat(), self._mgr("wallbox")
        try:
            wb = w.lade_stunden() if w is not None else set()
        except Exception:  # noqa: BLE001
            wb = set()
        alle, werk, frei = (P.verbrauch(std, heute, ohne=wb, frei=f) for f in (None, False, True))   # ohne die Stunden, in denen das Auto lud
        last = {}
        for s, _ in preise:
            t = dt_util.as_local(dt_util.utc_from_timestamp(s))
            if (v := (frei if t.weekday() > 4 else werk).get(t.hour, alle.get(t.hour))) is not None:
                last[s] = v
        self.weg = [s for s in self.weg if s + 3600 > jetzt]
        kann = self.tr.moeglich()
        self.plan = {"t": jetzt, "fest": fest, "sonne": bool(pv), "gelernt": len(alle) >= 20, **P.planen({
            "jetzt": jetzt, "preise": preise, "pv": pv, "last": last, "uhr": lambda t: t,
            "soc": max(0.0, min(100.0, soc)), "cap": d["cap"], "min": d["min"] if d["min"] is not None else 10, "ziel": self.cfg["netz_ziel"],
            "lade": self.cfg["netz_w"] / 1000, "raus": d["raus"] or 0.8, "wirk": c["wirk"] / 100, "vorteil": c["vorteil"],
            "ladepv": max(1.2, self.cfg["netz_w"] / 1000), "pvhalt": "pv" in kann, "weg": self.weg,
            "auto": (self.auto or {}).get("fenster") or [], "autohalt": self.cfg["auto_sperre"] and "halten" in kann, "autonetz": self.cfg["auto_netz"]})}
        self._plan_ts = jetzt

    def plan_steuert(self) -> bool:
        return self.cfg["modus"] == "plan" and time.time() >= self.plan_aus

    def _nach_plan(self, soc: float | None) -> str:
        """Den Block umsetzen, der gerade gilt. Laden läuft als normales Netzladen mit allen Schutzregeln. Rückgabe: Betriebsart zum Halten oder leer."""
        jetzt = time.time()
        if not self.plan_steuert() or not self.plan or (self.netz and not self.netz.get("plan")):
            self._haelt_bis = 0.0
            return ""
        b = next((x for x in self.plan["bloecke"] if x["s"] <= jetzt < x["e"]), None)
        kann = self.tr.moeglich()
        if b and b["art"] == "netz" and not self.netz and soc is not None and soc < self.cfg["netz_ziel"] - 1 and "netz" in kann:
            ziel = max(round(soc) + 2, min(self.cfg["netz_ziel"], b["soc"] + 2))
            self.netz = {"start": jetzt, "bis": b["e"], "ziel": ziel, "w": self.cfg["netz_w"], "plan": True}
            self._haelt_bis = 0.0
            self._speichern()
            sp = b["spaeter"]
            uhr = lambda t: dt_util.as_local(dt_util.utc_from_timestamp(t)).strftime("%-H:%M")  # noqa: E731
            protokoll(self.hass, "bt", "preis_laden", "Akku lädt günstigen Strom", f"bis {uhr(b['e'])} Uhr, {b['ct']:.0f} ct", g="preis", frage="Warum lädt der Akku aus dem Netz?",
                      satz=f"Strom kostet gerade {b['ct']:.0f} ct, um {uhr(sp['s'])} Uhr {sp['ct']:.0f} ct. Auch mit den Verlusten im Akku lohnt sich das Laden.",
                      gruende=[{"n": "Preis jetzt", "soll": "", "ist": f"{b['ct']:.0f} ct", "ok": True}, {"n": f"Preis um {uhr(sp['s'])} Uhr", "soll": "", "ist": f"{sp['ct']:.0f} ct", "ok": True},
                               {"n": "Ladestand", "soll": f"bis {ziel} %", "ist": f"{soc:.0f} %", "ok": True}],
                      rueck="Der Akku lädt nicht weiter aus dem Netz. Die Spar-Automatik greift bis Mitternacht nicht ein.", bis=b["e"])
        art = next((m for m in ("pv", "halten") if m in kann), "")   # „PV laden“ entlädt auch nicht, nimmt aber Überschuss mit
        if b and b["art"] == "halten" and art and jetzt >= self._haelt_bis:
            self._haelt_art = art
            self._haelt_bis = (int(jetzt // 3600) + 1) * 3600   # eine angefangene Stunde bleibt, sonst springt es alle 15 Minuten
        return self._haelt_art if jetzt < self._haelt_bis and not self.netz else ""

    # ---- Lage
    def _modul_an(self) -> bool:
        k = self._mgr("kern")
        return bool(k is not None and k.modul_aktiv("bt"))

    def _an(self) -> bool:
        return self.cfg["steuern"] and self._modul_an()

    @callback
    def _finden(self) -> None:
        self._treiber()
        self.tr.finden()
        if self.tr is not self._zendure:
            self._zendure.finden()   # für die Anzeige „Zendure gefunden“
        ziele = self.tr.ziele()
        if ziele != self._ziele:
            if self._hoert:
                self._hoert()
            self._ziele = ziele
            self._hoert = async_track_state_change_event(self.hass, list(ziele), self._geaendert) if ziele else None

    def _auto_laedt(self) -> bool:
        w = self._mgr("wallbox")
        if w is not None and w.cfg.get("enabled") and (w.info or {}).get("car") == CAR_CHARGING:
            self._auto_ts = time.time()
        return time.time() - self._auto_ts < AUTO_NACH_S

    def _schritt_steht(self, s: L.Schritt, soll: Soll) -> bool:
        if s[0].startswith("script."):   # ein Skript hat keinen Zustand, es läuft je Befehl einmal
            return self._skripte == soll
        return L.gleich(self.tr.wert(s[0]), s[1])

    def steht(self, soll: Soll) -> bool:
        return all(self._schritt_steht(s, soll) for s in soll)

    # ---- Takt
    async def _takt(self, _now: Any = None) -> None:
        if self._zu:
            return
        if self._arbeitet:   # gleich noch einmal, damit kein Tippen verloren geht
            self._nochmal = True
            return
        self._arbeitet = True
        self._zaehlen()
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

    @callback
    def _zaehlen(self) -> None:
        """Verlauf mitschreiben, auch wenn das Modul nicht steuert. Ein Fehler hier darf die Steuerung nie stören."""
        if not self._modul_an():
            return
        try:
            k, now, lage = self._mgr("kern"), time.time(), self.tr.lage()
            G = lage["geraete"]

            def sm(f: str) -> float | None:
                w = [g[f] for g in G if g.get(f) is not None]
                return sum(w) if w else None

            rein, raus, bezug, w = sm("laden"), sm("entladen"), self.bezug(), None
            if bezug is None:
                bezug = lage["p1"].get("w")
            if (rein is not None or raus is not None) and bezug is not None:
                w = aufteilen(rein or 0.0, raus or 0.0, bezug, sm("sonne") or 0.0)
            ct = {s: (k._preis(s) or {}).get("ct") for s in ("strom", "einspeisung")}  # noqa: SLF001
            self.verlauf.zaehlen(now, dt_util.now().date().isoformat(), w, ct["strom"], ct["einspeisung"], lage["soc"])
            if now - self._vgespeichert >= 600:
                self._vgespeichert = now
                self._vstore.async_delay_save(self.verlauf.daten, 5)
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Batterie: Verlauf nicht gezählt", exc_info=True)

    def verlauf_stand(self) -> dict[str, Any]:
        h = dt_util.now().date()
        monate = [f"{(h.year * 12 + h.month - 1 - i) // 12}-{(h.year * 12 + h.month - 1 - i) % 12 + 1:02d}" for i in range(11, -1, -1)]
        return self.verlauf.stand(h.isoformat(), [(h - timedelta(days=i)).isoformat() for i in range(29, -1, -1)], monate, time.time(), self.tr.daten()["cap"])

    async def _netz_aus(self, fehler: str = "") -> None:
        self.netz = None
        if fehler:
            self.fehler, self._fart = fehler, "netz"
            await self._push("netz", "Netzladen abgebrochen", fehler)
            self._wieder_gut("netz")   # beim nächsten Versuch wieder melden
            self.plan_aus = self._tagesende()   # nicht gleich wieder versuchen
        await self._rueckfall()
        self._speichern()

    async def _schritt(self) -> None:
        self._finden()
        await self._auto_holen()
        if self._modul_an() and (not (self.netz and self.netz.get("plan")) or not self._plan_ts):   # während der Plan lädt, bleibt er stehen
            try:
                self._planen(self.tr.lage()["soc"])
            except Exception:  # noqa: BLE001 - ohne Plan läuft alles andere weiter
                self.plan, self._plan_ts = None, 0.0
                _LOGGER.exception("Batterie: Plan nicht berechnet")
        if not self._an():
            if self._lief:
                self._lief = False
                self.netz, self.fehler, self._grund = None, "", ""
                if not self.pause:
                    await self._rueckfall()
                self.pause = None
                self._speichern()
            return
        self._lief = True
        if self.pause:
            return
        lage, jetzt, laedt = self.tr.lage(), time.time(), self._auto_laedt() and "halten" in self.tr.moeglich()   # ohne „Halten“ keine Sperre
        if not laedt and self._sperre_aus:
            self._sperre_aus = False
            k = self._mgr("kern")
            if k is not None and k.protokoll is not None:
                k.protokoll.wieder("bt", "auto")
        if warum := L.netz_ende(self.netz, jetzt, lage["soc"], lage["p1"].get("alt")):
            await self._netz_aus()
            protokoll(self.hass, "bt", "netz_ende", "Netzladen beendet", warum, g="netz", satz=f"{warum}. Es gilt wieder: {L.NAMEN[self.cfg['modus']]}.")
            await self._push("fertig", "Netzladen beendet", f"{warum}. Der Akku steht bei {round(lage['soc'])} %." if lage["soc"] is not None else f"{warum}.", stoerung=False)
        pr = self.tr.pruefen(lage)
        if not L.bereit(pr):
            self._schlecht += 1
            if self._schlecht >= 4 and self.netz:   # nie blind weiter aus dem Netz laden
                f = next(x for x in pr if x["art"] == "fehler")
                await self._netz_aus(f"Netzladen wurde gestoppt. {f['t']}: {f['u']}")
            self._still_seit = self._still_seit or jetzt
            if jetzt - self._still_seit >= STILL_S:
                f = next(x for x in pr if x["art"] == "fehler")
                await self._push("still", "Batteriespeicher wird nicht gesteuert", f"{f['t']}: {f['u']}")
            return
        self._schlecht, self._still_seit = 0, 0.0
        self._wieder_gut("still")
        haelt = self._nach_plan(lage["soc"])
        modus, grund = L.entscheiden(self.cfg, self.netz, jetzt, lage["soc"], laedt, self._sperre_aus, haelt)
        soll = self.tr.soll(modus, (self.netz or {}).get("w", 0))
        if soll is None:
            self.fehler, self._fart = f"„{L.NAMEN[modus]}“ kann {self.tr.name} nicht.", "kann"
            return
        if self._fart == "kann":
            self.fehler = self._fart = ""
        self._erklaeren(grund)
        await self._stellen(modus, soll, jetzt)
        if modus == "netz" and self.tr.entlaedt() and jetzt - self._geschickt > 2 * PRUEF_S and self._soll == soll:   # falsches Vorzeichen
            await self._netz_aus("Beim Netzladen hat der Speicher entladen. Netzladen wurde gestoppt.")
        elif modus == "netz":
            await self._laedt_wirklich(lage, jetzt)
        else:
            self._lade_seit = 0.0
        if self._fart == "befehl" and self._versuche >= 2:
            await self._push("befehl", "Batteriespeicher folgt nicht", self.fehler)
        elif not self._fart:
            self._wieder_gut("befehl")

    async def _laedt_wirklich(self, lage: dict[str, Any], jetzt: float) -> None:
        """Netzladen ist befohlen: Kommt auch Strom an? Einmal neu versuchen, dann stoppen und melden."""
        w = [g["laden"] for g in lage["geraete"] if g.get("laden") is not None]
        if not self.netz or not self._soll or not self.steht(self._soll) or not L.laedt_zu_wenig(sum(w) if w else None, self.netz["w"], lage["soc"], self.netz["ziel"]):
            self._lade_seit = 0.0
            if w and self._soll and self.steht(self._soll):
                self._lade_neu = False
            return
        self._lade_seit = self._lade_seit or jetzt
        if jetzt - self._lade_seit < LADE_S:
            return
        self._lade_seit = 0.0
        if not self._lade_neu:
            self._lade_neu = True
            await self._rueckfall()
            self._nochmal = True
            return
        self._lade_neu = False
        await self._netz_aus(f"Beim Netzladen kam fast nichts im Akku an ({round(sum(w))} statt {self.netz['w']} W). Netzladen wurde gestoppt.")

    def _erklaeren(self, grund: str) -> None:
        if grund == self._grund:
            return
        alt, self._grund = self._grund, grund
        if grund == "auto_laedt":
            protokoll(self.hass, "bt", "halten", "Akku hält, solange das Auto lädt", "sonst fließt er ins Auto", g="auto", frage="Warum hält der Akku?",
                      satz="Das Auto lädt. Damit sich der Hausspeicher nicht ins Auto entlädt, hält er seinen Ladestand.",
                      gruende=[{"n": "Auto lädt", "soll": "ja", "ist": "ja", "ok": True}, {"n": "Akku beim Autoladen sperren", "soll": "an", "ist": "an", "ok": True}],
                      rueck="Der Akku arbeitet wieder wie gewählt. Das gilt, bis das Auto fertig ist.")
        elif grund == "preis" and not self.netz:
            protokoll(self.hass, "bt", "preis_halten", "Akku spart sich für teure Stunden auf", "hält, bis Strom teurer wird", g="preis", frage="Warum hält der Akku?",
                      satz="Später ist Strom deutlich teurer als jetzt. Damit dann noch genug im Akku ist, entlädt er jetzt nicht. Überschuss von der Sonne lädt weiter." if self._haelt_art == "pv" else "Später ist Strom deutlich teurer als jetzt. Damit dann noch genug im Akku ist, hält er jetzt seinen Ladestand.",
                      rueck="Der Akku versorgt das Haus wieder. Die Spar-Automatik greift bis Mitternacht nicht ein.", bis=self._haelt_bis)
        elif alt == "auto_laedt" and not self._sperre_aus:
            protokoll(self.hass, "bt", "frei", "Akku arbeitet wieder", "das Auto lädt nicht mehr", g="auto", satz=f"Das Auto lädt nicht mehr. Es gilt wieder: {L.NAMEN['netz' if self.netz else self.cfg['modus']]}.")

    async def _stellen(self, modus: str, soll: Soll, jetzt: float) -> None:
        if modus != self.zuletzt:
            self.zuletzt = modus
            self._speichern()
        if self.steht(soll):
            self._soll, self._versuche = soll, 0
            if self._fart == "befehl":
                self.fehler = self._fart = ""
            return
        if soll == self._soll:
            if jetzt - self._geschickt < PRUEF_S:
                return
            if self._versuche >= 2:
                self.fehler, self._fart = f"{self.tr.steller} übernimmt den Befehl nicht.", "befehl"
                if jetzt - self._geschickt < 900:   # danach alle 15 Minuten ein neuer Versuch
                    return
        else:
            self._versuche = 0
        self._soll, self._geschickt, self._versuche = soll, jetzt, self._versuche + 1
        await self._schicke(soll)

    async def _schicke(self, soll: Soll) -> None:
        """Schritte in ihrer Reihenfolge, nur was noch nicht stimmt."""
        ctx = Context()
        self._eigene = [*self._eigene[-19:], ctx.id]
        DIENST = {"select": "select_option", "input_select": "select_option", "number": "set_value", "input_number": "set_value"}
        skripte = self._skripte == soll
        try:
            for eid, v in soll:
                dom = eid.split(".")[0]
                if (skripte if dom == "script" else L.gleich(self.tr.wert(eid), v)):
                    continue
                daten = {"entity_id": eid, **({"option": v} if dom.endswith("select") else {"value": v} if dom.endswith("number") else {})}
                await self.hass.services.async_call(dom, DIENST.get(dom, "turn_off" if v == "off" else "turn_on"), daten, blocking=True, context=ctx)
            self._skripte = soll
        except Exception as err:  # noqa: BLE001 - Dienst der fremden Integration
            self.fehler, self._fart = f"{self.tr.steller} hat den Befehl abgelehnt.", "befehl"
            _LOGGER.warning("Batterie: Befehl %s fehlgeschlagen: %s", soll, err)

    async def _rueckfall(self) -> None:
        """Zurück auf die Automatik des Speichers."""
        self._soll = None
        for s in self.tr.zurueck():
            await self._schicke(s)
        self.zuletzt = "auto" if self.zuletzt else ""

    # ---- Eingriffe von außen
    @callback
    def _geaendert(self, ev: Event) -> None:
        neu, alt = ev.data.get("new_state"), ev.data.get("old_state")
        if neu is None or neu.state in FEHLT or alt is None or alt.state in FEHLT or alt.state == neu.state or ev.context.id in self._eigene:
            self._melden()
            return
        if self._an() and not self.pause and self._soll is not None and not self.steht(self._soll):
            jetzt = time.time()
            self._fremd = [t for t in self._fremd if jetzt - t < FREMD_S] + [jetzt]
            if ev.context.user_id:
                self._pausieren(f"{self.tr.steller} wurde von Hand umgestellt.")
            elif len(self._fremd) >= FREMD_MAX:
                self._pausieren(f"{self.tr.steller} wird immer wieder von etwas anderem umgestellt, zum Beispiel von einer Automation.")
        self.hass.async_create_task(self._takt())

    def _pausieren(self, text: str) -> None:
        self.pause, self.netz, self._soll, self._skripte, self._grund = {"t": time.time(), "text": text}, None, None, None, ""
        self._speichern()
        self.hass.async_create_task(self._push("pause", "Speicher-Steuerung pausiert", f"{text} Modul 13 schaltet nichts, bis du es wieder übernehmen lässt."))
        protokoll(self.hass, "bt", "pause", "Steuerung pausiert", "von außen umgestellt", g="pause", satz=f"{text} Modul 13 schaltet nichts, bis du es wieder übernehmen lässt.")

    async def _zurueck(self, e: dict[str, Any]) -> tuple[str, float | None]:
        if e.get("g") == "preis":
            self.plan_aus, self._haelt_bis = self._tagesende(), 0.0
            if self.netz and self.netz.get("plan"):
                await self._netz_aus()
            self._speichern()
            await self._takt()
            return "Die Spar-Automatik greift bis Mitternacht nicht ein", self.plan_aus
        self._sperre_aus, self._grund = True, ""
        await self._takt()
        return "Der Akku arbeitet wieder wie gewählt, bis das Auto fertig ist", None

    async def _wieder(self, e: dict[str, Any]) -> str:
        if e.get("g") == "preis":
            self.plan_aus = 0.0
            self._speichern()
            await self._takt()
            return "Die Spar-Automatik arbeitet wieder"
        self._sperre_aus = False
        await self._takt()
        return "Der Akku hält wieder, solange das Auto lädt"

    # ---- Bedienen
    async def _einstellen(self, d: dict[str, Any]) -> None:
        neu = L.sauber({**self.cfg, **{k: v for k, v in d.items() if k in ("auto_sperre", "auto_netz", "melden", "netz_w", "netz_ziel", "treiber", "eigen", "preis")}})
        if neu["treiber"] != self.cfg["treiber"] or (neu["treiber"] == "eigen" and neu["eigen"] != self.cfg["eigen"]):
            # Anderer Speicher oder andere Befehle: erst den alten sauber zurückstellen, dann muss man neu einschalten
            if self._an() and not self.pause:
                await self._rueckfall()
            neu["steuern"], neu["modus"] = False, "auto"
            self.netz = self.pause = self._skripte = None
            self.fehler, self.zuletzt, self._lief = "", "", False
        self.cfg, self._plan_ts, self._haelt_bis = neu, 0.0, 0.0

    async def tun(self, act: str, d: dict[str, Any]) -> None:
        if act == "einstellen":
            await self._einstellen(d)
        elif act == "auslassen":
            await self._auslassen(d)
        elif act == "plan_frei":
            self.weg, self.plan_aus, self._plan_ts = [], 0.0, 0.0
        elif act == "steuern":
            if d.get("an") is True:
                self._finden()
                if schlecht := [x for x in self.tr.pruefen(self.tr.lage()) if x["art"] == "fehler"]:
                    raise ValueError(f"{schlecht[0]['t']}: {schlecht[0]['u']}")
            self.cfg["steuern"], self.fehler, self._soll = d.get("an") is True, "", None
            if d.get("an") is True:
                self.pause, self._fremd = None, []
                self._wieder_gut("pause", "still")
        elif act == "weiter":
            self.pause, self._fremd, self.fehler, self._soll = None, [], "", None
            self._wieder_gut("pause")
        elif not self._an():
            raise ValueError("Schalte zuerst die Steuerung ein")
        elif self.pause:
            raise ValueError("Die Steuerung ist pausiert")
        elif act == "modus":
            m = d.get("modus")
            if m not in L.mit_plan(self.tr.moeglich()):
                raise ValueError("Diese Betriebsart kann dein Speicher nicht")
            if m == "netz":
                soc, ziel = self.tr.lage()["soc"], self.cfg["netz_ziel"]
                if soc is None:
                    raise ValueError("Der Ladestand fehlt")
                if soc >= ziel:
                    raise ValueError(f"Der Akku hat schon {round(soc)} %, das Ziel ist {ziel} %")
                self.netz = {"start": time.time(), "bis": time.time() + L.NETZ_MAX_H * 3600, "ziel": ziel, "w": self.cfg["netz_w"]}
            else:
                self.cfg["modus"], self.netz, self._haelt_bis = m, None, 0.0
                if m == "plan":
                    self.plan_aus = 0.0
            self.fehler, self._soll = "", None
        elif act == "netz_stopp":
            if self.netz and self.netz.get("plan"):
                self.plan_aus = self._tagesende()
            self.netz = None
        self._speichern()
        await self._takt()

    async def _auslassen(self, d: dict[str, Any]) -> None:
        """Einen Eingriff der Zeitleiste überspringen. Der Rest wird neu gerechnet."""
        s, e = L._i(d.get("s"), 0, 2**40, 0) // 3600 * 3600, L._i(d.get("e"), 0, 2**40, 0)  # noqa: SLF001
        if not s or not s < e <= s + 48 * 3600:
            raise ValueError("Diesen Abschnitt gibt es nicht mehr")
        self.weg = sorted({*self.weg, *range(s, e, 3600)})
        if self.netz and self.netz.get("plan") and s <= time.time() < e:
            await self._netz_aus()
        self._plan_ts, self._haelt_bis = 0.0, 0.0

    # ---- Stand für die Oberfläche
    def snapshot(self) -> dict[str, Any]:
        lage = self.tr.lage()
        pr = self.tr.pruefen(lage)
        laedt = time.time() - self._auto_ts < AUTO_NACH_S and "halten" in self.tr.moeglich()
        soll, grund = L.entscheiden(self.cfg, self.netz, time.time(), lage["soc"], laedt, self._sperre_aus, self._haelt_art if time.time() < self._haelt_bis and self.plan_steuert() else "")
        p1, w = lage["p1"], self._mgr("wallbox")
        return {"cfg": self.cfg, "an": self._an(), "bereit": L.bereit(pr), "pruefung": pr, "moeglich": L.mit_plan(self.tr.moeglich()), "netz": self.netz, "pause": self.pause,
                "fehler": self.fehler, "ist": self.tr.ist(), "aus": lage.get("op") == "off", "soll": soll, "grund": grund, "soc": lage["soc"],
                "geraete": lage["geraete"], "p1": {"ent": p1["ent"], "w": round(p1["w"]) if p1.get("w") is not None else None},
                "plan": self.plan, "plan_fehlt": self.plan_fehlt, "plan_aus": self.plan_aus if self.plan_aus > time.time() else None, "weg": len([s for s in self.weg if s + 3600 > time.time()]),
                "treiber": {"id": self.tr.id, "name": self.tr.name, "steller": self.tr.steller, "zendure": bool(self._zendure.ziele())},
                "wallbox": bool(w is not None and w.cfg.get("enabled")), "auto": self.auto if self.auto and self.auto["steckt"] else None, "an_wen": self._an_wen()}
