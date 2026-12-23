"""next2 N11b – Kern-Dienst „Können“: neue Fähigkeiten der Module 3, 4 und 16 (Rechnen in koennen_logic.py).

Modul 4:  Programme erkennen und benennen, „Starte bei Sonne“ (nur auf ausdrücklichen Wunsch je Gerät und Tag), Standby-Rangliste.
Modul 3:  Grundlast-Wächter, Kosten je Bereich, Vergleich mit dem Vorjahr (Sponsor).
Modul 16: Spanne um die Prognose, Monatsertrag gegen das Vorjahr oder die letzten Wochen.
Geschaltet wird nur bei „Starte bei Sonne“, und nur Geräte mit Start-Taste, die bereit sind. Jeder Start steht mit Grund im Protokoll.
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.helpers.event import async_track_time_change, async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from ..const import DOMAIN, PANEL_URL
from ..melden import empfaenger, senden
from . import ergebnis_logic as E
from . import koennen_logic as L
from .protokoll import protokoll
from .protokoll_logic import grund

_LOGGER = logging.getLogger(__name__)
SONNE_HALTEN = 3      # so viele Minuten muss der Überschuss reichen
SONNE_TEIL = 0.7      # so viel des üblichen Bedarfs muss die Sonne decken


class KoennenDienst:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = Store(hass, 1, f"{DOMAIN}_koennen")
        self.namen: dict[str, list[dict[str, Any]]] = {}     # Gerät → benannte Programme
        self.sb: dict[str, dict[str, float]] = {}            # Gerät → Tag → Standby in W
        self.sonne: dict[str, dict[str, Any]] = {}           # Gerät → {"bis": Zeitstempel}
        self.gl_gemeldet = ""
        self._zaehl: dict[str, int] = {}
        self.bereit = False
        self._unsubs: list[CALLBACK_TYPE] = []

    async def async_start(self) -> None:
        r = await self._store.async_load()
        r = r if isinstance(r, dict) else {}
        self.namen = {str(k): [x for x in v if isinstance(x, dict) and {"kwh", "dur", "name"} <= set(x)] for k, v in (r.get("namen") or {}).items() if isinstance(v, list)}
        self.sb = {str(k): {d: float(w) for d, w in v.items()} for k, v in (r.get("sb") or {}).items() if isinstance(v, dict)}
        self.sonne = {str(k): {"bis": float(v["bis"])} for k, v in (r.get("sonne") or {}).items() if isinstance(v, dict) and isinstance(v.get("bis"), (int, float))}
        self.gl_gemeldet = str(r.get("gl") or "")
        self.bereit = True
        self._unsubs += [async_track_time_interval(self.hass, self._minute, timedelta(seconds=60)), async_track_time_change(self.hass, self._abend, hour=23, minute=50, second=5),
                         async_track_time_change(self.hass, self._morgen, hour=7, minute=5, second=20)]

    def async_stop(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs = []
        if self.bereit:
            self._store.async_delay_save(self._daten, 0)

    def _daten(self) -> dict[str, Any]:
        return {"namen": self.namen, "sb": self.sb, "sonne": self.sonne, "gl": self.gl_gemeldet}

    def _mgr(self, k: str) -> Any:
        return self.hass.data.get(DOMAIN, {}).get(k)

    def _kern(self, k: str) -> Any:
        return getattr(self._mgr("kern"), k, None)

    def _ct(self) -> float:
        er = self._kern("ergebnisse")
        return er._preise()[0] if er is not None else 0.0  # noqa: SLF001

    # ---------------------------------------------------------------- Modul 4
    def _geraete(self) -> list[dict[str, Any]]:
        g = self._mgr("geraete")
        return list(g._cfg()["devices"]) if g is not None else []  # noqa: SLF001

    def _start_eid(self, did: str) -> str:
        hp = self._kern("hausplan")
        return str(((hp.cfg["geraete"].get(did) or {}) if hp is not None else {}).get("start") or "")

    def _bereit(self, did: str) -> bool:
        """Mit Bereit-Sensor muss er „an“ sein. Ohne Sensor gilt der Wunsch selbst als „Gerät ist vorbereitet“."""
        hp = self._kern("hausplan")
        eid = ((hp.cfg["geraete"].get(did) or {}) if hp is not None else {}).get("bereit")
        st = self.hass.states.get(eid) if eid else None
        return not eid or (st is not None and st.state == "on")

    def programme(self, did: str) -> list[dict[str, Any]]:
        g = self._mgr("geraete")
        return L.programme([r for r in g.rlog if r.get("d") == did], self.namen.get(did, [])) if g is not None else []

    def stand_gs(self) -> dict[str, Any]:
        g, jetzt = self._mgr("geraete"), dt_util.utcnow().timestamp()
        if g is None:
            return {"geraete": [], "standby": {"L": [], "w": 0, "eur": 0}}
        out, sb = [], []
        for d in self._geraete():
            did, dauer = d["id"], bool(d.get("perm"))
            P = [] if dauer else self.programme(did)
            run = g._run.get(did)  # noqa: SLF001
            laeuft = L.erkennen(run.get("cv") or [], P, jetzt - run["start"]) if run else None
            s = self.sonne.get(did)
            out.append({"id": did, "name": d["name"], "typ": d.get("typ", ""), "dauer": dauer, "programme": [{k: v for k, v in p.items() if k != "L"} for p in P], "laeuft": laeuft,
                        "an": run is not None, "sonne": s["bis"] if s else None, "start": bool(self._start_eid(did)), "bedarf": round(self._bedarf(did))})
            acc = g.sb.get(did)
            sb.append({"id": did, "name": d["name"], "typ": d.get("typ", ""), "dauer": dauer, "w": acc[0] / acc[1] * 3600 if acc and acc[1] > 21600 else None})
        return {"geraete": out, "standby": L.standby(sb, self.sb, self._ct()), "frei": round(self._frei())}

    def benennen(self, did: str, kwh: float, dur: float, name: str) -> None:
        if did not in {d["id"] for d in self._geraete()}:
            raise ValueError("Gerät nicht gefunden")
        self.namen[did] = L.benennen(self.namen.get(did, []), kwh, dur, name)
        self._store.async_delay_save(self._daten, 2)

    # ---- Starte bei Sonne
    def _bedarf(self, did: str) -> float:
        g = self._mgr("geraete")
        return max(300.0, min(float(g.typ.get(did, 0) or 0) if g is not None else 0, 2500.0))

    def _frei(self) -> float:
        """Überschuss in W: was gerade ins Netz geht oder in den Akku fließt."""
        g = self._mgr("geraete")
        if g is None:
            return 0.0
        _s, _b, netz = g._sources()  # noqa: SLF001
        charge, dis, _pv, _g = g._flow  # noqa: SLF001
        return max(0.0, g.einspeisung + charge - dis - netz)

    def sonne_setzen(self, did: str, bis: str) -> None:
        """`bis` = „HH:MM“, spätestens dann läuft es auch ohne Sonne. Leer = Wunsch löschen."""
        if did not in {d["id"] for d in self._geraete() if not d.get("perm")}:
            raise ValueError("Gerät nicht gefunden")
        self._zaehl.pop(did, None)
        if not bis:
            self.sonne.pop(did, None)
        else:
            h, m = (int(x) for x in bis.split(":"))
            n = dt_util.now()
            t = n.replace(hour=h, minute=m, second=0, microsecond=0)
            self.sonne[did] = {"bis": (t if t > n + timedelta(minutes=2) else t + timedelta(days=1)).timestamp()}
        self._store.async_delay_save(self._daten, 2)

    async def _minute(self, _now: datetime) -> None:
        if not self.sonne:
            return
        g, frei, jetzt = self._mgr("geraete"), None, dt_util.utcnow().timestamp()
        ids = {d["id"]: d["name"] for d in self._geraete()}
        for did in list(self.sonne):
            if did not in ids or g is None or did in g._run:  # noqa: SLF001 - weg oder schon selbst gestartet
                self._fertig(did)
                continue
            frei = self._frei() if frei is None else frei
            soll, spaet = self._bedarf(did) * SONNE_TEIL, jetzt >= self.sonne[did]["bis"]
            self._zaehl[did] = self._zaehl.get(did, 0) + 1 if frei >= soll else 0
            if not spaet and self._zaehl[did] < SONNE_HALTEN:
                continue
            try:
                await self._starten(did, ids[did], frei, soll, spaet)
            except Exception as err:  # noqa: BLE001 - ein Gerät darf die anderen nicht aufhalten
                _LOGGER.warning("Starte bei Sonne: %s nicht gestartet: %s", ids[did], err)
                await self._melden(did, f"{ids[did]}: Start hat nicht geklappt", "Bitte von Hand starten.")
            self._fertig(did)
            frei = max(0.0, frei - self._bedarf(did))   # das nächste Gerät rechnet mit dem Rest

    def _fertig(self, did: str) -> None:
        self.sonne.pop(did, None)
        self._zaehl.pop(did, None)
        self._store.async_delay_save(self._daten, 2)

    async def _starten(self, did: str, name: str, frei: float, soll: float, spaet: bool) -> None:
        eid = self._start_eid(did)
        warum = "Die gewählte Uhrzeit ist erreicht." if spaet and frei < soll else f"Gerade sind {round(frei)} W Überschuss da."
        if not eid:
            await self._melden(did, f"{name}: jetzt starten", warum)
            return
        st = self.hass.states.get(eid)
        if st is None or st.state == "unavailable" or not self._bereit(did):
            await self._melden(did, f"{name}: nicht gestartet", "Das Gerät ist nicht bereit. Bitte von Hand starten." if st is not None and st.state != "unavailable" else "Die Start-Taste ist nicht erreichbar. Bitte von Hand starten.")
            return
        dom = eid.split(".")[0]
        await self.hass.services.async_call(dom, "press" if dom in ("button", "input_button") else "turn_on", {"entity_id": eid}, blocking=True)
        protokoll(self.hass, "gs", "sonne", f"{name} gestartet", "Starte bei Sonne", satz=warum,
                  gruende=[grund("Überschuss", f"mindestens {round(soll)} W", f"{round(frei)} W", frei >= soll), grund("Spätestens", "die gewählte Uhrzeit", "erreicht" if spaet else "noch nicht nötig", True)])

    async def _melden(self, did: str, titel: str, text: str) -> None:
        g = self._mgr("geraete")
        url = f"/{PANEL_URL}?modul=gs"
        for svc in empfaenger(self.hass, "geraet", g._cfg().get("notify", []) if g is not None else []):  # noqa: SLF001
            try:
                await senden(self.hass, svc, {"title": titel, "message": text, "data": {"tag": f"sw_sonne_{did}", "url": url, "clickAction": url}}, "geraet", sofort=True)
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Meldung über %s fehlgeschlagen: %s", svc, err)

    # ---------------------------------------------------------------- Modul 3
    def grundlast(self) -> dict[str, Any]:
        eb = self._mgr("ebuch")
        return L.grundlast(getattr(eb, "hours", {}) if eb is not None else {}, dt_util.now().date(), self._ct())

    def _teile(self, ym: str) -> list[dict[str, Any]]:
        """Auto, Geräte und Elektroheizer eines Monats. Fehlt ein Modul oder ein Wert, fehlt nur dieser Teil."""
        T: list[dict[str, Any]] = []
        try:
            wb = self._mgr("wallbox")
            tage = [d for d in wb.stats()["days"] if d["d"][:7] == ym] if wb is not None else []
            if tage:
                T.append({"id": "ev", "name": "E-Auto", "kwh": sum(d["pv"] + d["grid"] for d in tage), "eur": sum(d["cost"] for d in tage)})
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Bereiche: E-Auto fehlt", exc_info=True)
        try:
            g, namen = self._mgr("geraete"), {d["id"] for d in self._geraete()}
            z = [r for tag, D in g.days.items() if tag[:7] == ym for did, r in D.items() if did in namen] if g is not None else []
            if z:
                T.append({"id": "gs", "name": "Geräte", "kwh": sum(r[0] + r[1] + r[2] for r in z), "eur": sum(r[3] for r in z)})
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Bereiche: Geräte fehlen", exc_info=True)
        try:
            k, heute = 0.0, dt_util.now().strftime("%Y-%m")
            for e in self.hass.config_entries.async_entries(DOMAIN):
                h = getattr(getattr(e, "runtime_data", None), "heater", None)
                if h is not None:
                    k += sum(v[0] for d, v in h.history.items() if d[:7] == ym) + (h.kwh if ym == heute else 0)
            if k > 0:
                T.append({"id": "fh", "name": "Elektroheizer", "kwh": k, "eur": None})
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Bereiche: Heizer fehlen", exc_info=True)
        return T

    def stand_en(self, ym: str = "") -> dict[str, Any]:
        er, heute = self._kern("ergebnisse"), dt_util.now().date()
        W = er.werte() if er is not None and er.bereit else {}
        sp = er.sponsor() if er is not None else False
        ym = ym or heute.isoformat()[:7]
        s = E.summe(W, ym)
        monate = sorted({d[:7] for d, t in W.items() if t.get("use", 0) > 0}, reverse=True)[:13]
        vj = []
        if sp:
            for i in range(11, -1, -1):
                m = E.monat_vor(heute.isoformat()[:7], i)
                lauf = i == 0
                a, b = E.summe(W, m), E.summe(W, E.monat_vor(m, 12), heute.day if lauf else None)
                vj.append({"ym": m, "name": E.mname(m)[:3], "use": a["use"] if a["tage"] else None, "vor": b["use"] if b["tage"] >= 5 else None, "eur": a["kosten"], "eur_vor": b["kosten"] if b["tage"] >= 5 else None, "lauf": lauf})
        return {"grundlast": self.grundlast(), "ym": ym, "name": E.mname(ym, True), "monate": [{"ym": m, "name": E.mname(m, True)} for m in monate], "use": s["use"] if s["tage"] else None, "eur": s["kosten"],
                "bereiche": L.bereiche(s["use"], s["kosten"], self._teile(ym)) if s["tage"] else [], "vorjahr": vj, "sponsor": sp}

    # ---------------------------------------------------------------- Modul 16
    def stand_sp(self) -> dict[str, Any]:
        sm, heute = self._mgr("solar"), dt_util.now().date()
        if sm is None:
            return {"spanne": None, "monat": None}
        return {"spanne": L.spanne(sm.hist, heute, sm.cfg.get("since") or ""), "monat": L.monatsertrag(sm.hist, heute)}

    def stand(self, teil: str, ym: str = "") -> dict[str, Any]:
        return self.stand_gs() if teil == "gs" else self.stand_en(ym) if teil == "en" else self.stand_sp()

    # ---------------------------------------------------------------- täglich
    async def _abend(self, _now: datetime) -> None:
        g = self._mgr("geraete")
        if g is None:
            return
        tag, ids = dt_util.now().strftime("%Y-%m-%d"), {d["id"] for d in self._geraete()}
        for did in ids:
            acc = g.sb.get(did)
            if acc and acc[1] > 21600:
                v = self.sb.setdefault(did, {})
                v[tag] = round(acc[0] / acc[1] * 3600, 2)
                for k in sorted(v)[:-60]:
                    del v[k]
        for did in [k for k in self.sb if k not in ids]:
            del self.sb[did]
        self._store.async_delay_save(self._daten, 5)

    async def _morgen(self, _now: datetime) -> None:
        """Grundlast deutlich gestiegen: einmal melden, erst nach 14 Tagen wieder. Nur an Handys, die „Briefing, Wächter und Tipps“ bestellt haben."""
        x, heute = self.grundlast(), dt_util.now().date()
        if not x["hoch"] or (self.gl_gemeldet and self.gl_gemeldet > (heute - timedelta(days=14)).isoformat()):
            return
        self.gl_gemeldet = heute.isoformat()
        self._store.async_delay_save(self._daten, 5)
        url = f"/{PANEL_URL}?modul=en"
        for svc in empfaenger(self.hass, "tipps", []):
            try:
                await senden(self.hass, svc, {"title": "Die Grundlast ist gestiegen", "message": f"Nachts braucht das Haus jetzt {x['w']} W statt {x['vor']} W. Das sind etwa {x['mehr_eur']} € mehr im Jahr.",
                                              "data": {"tag": "sw_grundlast", "url": url, "clickAction": url}}, "tipps")
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Grundlast-Meldung über %s fehlgeschlagen: %s", svc, err)
