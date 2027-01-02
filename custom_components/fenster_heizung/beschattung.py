"""Modul 6: Rollläden & Beschattung – auswählen, Fahrprobe, fahren, Schutz bei offener Tür, Frost und Sturm.

Regeln für jeden Rollladen:
- Gefahren wird nur, was in den Einstellungen ausgewählt ist. Tore und Türen lassen sich nicht auswählen.
- Ohne Fahrprobe fährt nichts, außer in der Probe selbst.
- Jede Fahrt wird geprüft: Kommt der Rollladen nicht an, folgt ein zweiter Versuch, danach eine Meldung.
- Von selbst fährt das Modul morgens und abends (beschattung_zeiten.py) und bei Sturm, beides nur, wenn es eingeschaltet ist.
- Bei Hitze und Kälte richtet es sich nach der Sonne, bei Rauch gehen alle hoch (beschattung_sonne.py).
- Die Markise hat eigene, strengere Regeln (beschattung_markise.py).
- Eigene Fahrten sind bekannt. Jede andere Bewegung gilt als Hand, dann ruht die Automatik für diesen Rollladen.
"""
from __future__ import annotations

import copy
import asyncio
import logging
import time
from datetime import timedelta
from typing import Any

from homeassistant.core import Context, Event, HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later, async_track_state_change_event, async_track_time_interval

from . import beschattung_logic as L
from .backup import SafeStore
from .verlauf import merke
from .const import CONF_WINDOWS, DOMAIN
from .kern.abo_logic import signal
from . import fassade_logic as FL
from .beschattung_markise import MarkiseTeil
from .beschattung_sonne import SonnenTeil
from .beschattung_zeiten import ZeitenTeil
from .kern.protokoll import protokoll, rueckweg, uhr

_LOGGER = logging.getLogger(__name__)
FEHLT = (None, "unavailable", "unknown")
POSITION, STOPP = 4, 8            # Fähigkeiten eines Antriebs (CoverEntityFeature)
PROBE_S = 2.5
TAKT_S, FAHRT_TAKT_S = 60, 5
SPAETESTENS_S = 120               # bis dahin muss eine Fahrt angekommen sein
TOLERANZ = 6
VERSATZ_S = 0.4                   # „Alle“: leicht versetzt, schont Sicherung und Funk


def wege(m: Any) -> tuple[Any, Any]:
    """Rückwege fürs Protokoll: zurücknehmen und „Wieder automatisch“ (beschattung_zeiten.py)."""
    return m.zurueck, m.wieder_automatisch


class Einwand(ValueError):
    """Es spricht etwas gegen die Fahrt. Mit „trotzdem“ geht sie."""


class BeschattungManager(MarkiseTeil, SonnenTeil, ZeitenTeil):
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_beschattung")
        self.cfg = L.sauber(None)
        self.nass = 0.0                               # zuletzt nass (Zeitstempel)
        self.nass_von = ""                            # wer Nässe meldet: "melder", "sensor" oder "" = Vorhersage
        self.fahrt: dict[str, dict[str, Any]] = {}    # Antrieb → {"ziel", "start", "versuch", "bis"}
        self.fehler: dict[str, str] = {}
        self._zeit: dict[str, asyncio.Task[Any]] = {}  # Fahrten nach Zeit (Antrieb ohne Prozentangabe)
        self._probe: dict[str, bool] = {}             # Antrieb → fuhr der Befehl „herunter“?
        self._geschaetzt: dict[str, int] = {}         # Stellung nach einer Fahrt nach Zeit
        self._geschaetzt_um: dict[str, float] = {}
        self._sturm_fertig: set[str] = set()
        self._unsubs: list[Any] = []
        self._hoert: Any = None
        self._ziele: tuple[str, ...] = ()
        self._weiter: Any = None
        self._eigen: dict[str, float] = {}            # bis dahin zählen Bewegungen noch als eigene Fahrt
        self._zu = False
        self._zeiten_start({})
        self._sonne_start({})
        self._markise_start({})
        self.fahrten: dict[str, int] = {}             # alle Fahrten je Antrieb seit der Einrichtung

    # ---- Start, Stopp, Speichern
    async def async_start(self) -> None:
        d = await self._store.async_load()
        if isinstance(d, dict):
            self.cfg = L.sauber(d.get("cfg"))
            self.nass = float(d["nass"]) if isinstance(d.get("nass"), (int, float)) else 0.0
            self._zeiten_start(d)
            self._sonne_start(d)
            self._markise_start(d)
            self.fahrten = {e: int(v) for e, v in (d.get("fahrten") or {}).items() if isinstance(v, (int, float))}
        self._unsubs += [async_track_time_interval(self.hass, self._takt, timedelta(seconds=TAKT_S)), async_call_later(self.hass, 15, self._takt), self.hass.bus.async_listen(f"{DOMAIN}_sicherheit", self._bei_alarm)]
        self._hoeren()
        rueckweg(self.hass, "rb", *wege(self))
        k = self._mgr("kern")
        if k is not None:
            k.register.anbieten("raum.karte", "beschattung", self.raum_karte, rang=40)
            k.register.anbieten("beschattung.status", "beschattung", self.kern_status)
            k.register.anbieten("beschattung.plan", "beschattung", self.kern_plan)
            k.register.anbieten("beschattung.sonne", "beschattung", self.kern_sonne)
            k.register.anbieten("beschattung.fahrten", "beschattung", self.kern_fahrten)
            k.register.anbieten("beschattung.oben", "beschattung", self.kern_oben)

    async def async_stop(self) -> None:
        self._zu = True
        for u in [*self._unsubs, self._hoert, self._weiter]:
            if u:
                u()
        self._unsubs, self._hoert, self._weiter = [], None, None
        for e in list(self._zeit):      # eine Fahrt nach Zeit nie ohne Stopp zurücklassen
            self._zeit.pop(e).cancel()
            await self._dienst(e, "stop_cover")
        k = self._mgr("kern")
        if k is not None:
            k.register.zurueckziehen("beschattung")

    def _daten(self) -> dict[str, Any]:
        return {"cfg": self.cfg, "nass": self.nass, **self._zeiten_daten(), **self._sonne_daten(), **self._markise_daten(), "fahrten": self.fahrten}

    def _speichern(self) -> None:
        self._store.async_delay_save(self._daten, 1)

    def _melden(self) -> None:
        async_dispatcher_send(self.hass, signal("beschattung"))

    def _mgr(self, k: str) -> Any:
        return self.hass.data.get(DOMAIN, {}).get(k)

    def aktiv(self) -> bool:
        k = self._mgr("kern")
        return bool(k is not None and k.modul_aktiv("rb"))

    # ---- Haus: Raum, Seite, Kontakt
    def _raeume(self) -> Any:
        return getattr(self._mgr("kern"), "raeume", None)

    def _raum(self, e: str) -> dict[str, Any] | None:
        r = self._raeume()
        return r.raum(r.von(e)) if r is not None else None

    def _kontakte(self, x: dict[str, Any], raum: dict[str, Any] | None) -> list[str]:
        """Eigener Kontakt, sonst die Fensterkontakte des Raums aus Modul 1."""
        if x["kontakt"]:
            return [] if x["kontakt"] == "-" else [x["kontakt"]]
        r = self._raeume()
        c = r._regler(raum) if r is not None and raum else None  # noqa: SLF001
        return list((getattr(c, "cfg", None) or {}).get(CONF_WINDOWS) or [])

    def _offen(self, K: list[str]) -> bool | None:
        """True offen, False zu (oder kein Kontakt), None = ein Kontakt antwortet nicht."""
        Z = [getattr(self.hass.states.get(k), "state", None) for k in K]
        return True if "on" in Z else None if any(z in FEHLT for z in Z) else False

    def _name(self, x: dict[str, Any], raum: dict[str, Any] | None = None) -> str:
        if x["name"]:
            return x["name"]
        st = self.hass.states.get(x["e"])
        return str((st.attributes.get("friendly_name") if st else "") or (raum or {}).get("name") or x["e"])

    def _x(self, e: str) -> dict[str, Any]:
        for x in self.cfg["laeden"]:
            if x["e"] == e:
                return x
        raise ValueError("Dieser Rollladen ist nicht ausgewählt.")

    # ---- Wetter
    def _wetter(self) -> tuple[bool, bool, float | None]:
        """(Sturm, Frost und Nässe, Außentemperatur) aus Modul 9."""
        from .wetter import wet_state  # noqa: PLC0415

        w = self._mgr("wetter")
        try:
            if w is None or not w.active():
                return False, False, None
            sturm = any(x["art"] == "storm" and not x.get("vorab") and not x.get("kommt") for x in w.kern_warnungen() or [])
            t = (w._now or {}).get("temp")  # noqa: SLF001
            regen = self.hass.states.get(w.cfg.get("wet") or "binary_sensor.-")
            menge = (w._now or {}).get("rain") if (w._now or {}).get("rain_src") == "sensor" else None  # noqa: SLF001
            nass, self.nass_von = L.niederschlag(wet_state(regen.state) if regen is not None else None, menge, (w.kern_vorhersage(1) or [{}])[0])
            if nass:
                if time.time() - self.nass > 600:
                    self.nass = time.time()
                    self._speichern()
            t = float(t) if isinstance(t, (int, float)) else None
            F = self.cfg["frost"]
            return sturm, F["an"] and t is not None and t < F["unter"] and time.time() - self.nass < F["std"] * 3600, t
        except Exception:  # noqa: BLE001 - ohne Wetter fährt man trotzdem von Hand
            _LOGGER.debug("Beschattung: Wetter nicht lesbar", exc_info=True)
            return False, False, None

    # ---- Antrieb
    def _st(self, e: str) -> tuple[Any, int]:
        st = self.hass.states.get(e)
        return st, int((st.attributes.get("supported_features") if st else 0) or 0)

    def ist(self, x: dict[str, Any]) -> int | None:
        st, _ = self._st(x["e"])
        if st is None or st.state in FEHLT:
            return None
        if "current_position" not in st.attributes and x["e"] in self._geschaetzt:
            return self._geschaetzt[x["e"]]
        return L.zu(st.state, st.attributes.get("current_position"), x["probe"] == "um")

    async def _dienst(self, e: str, was: str, **daten: Any) -> None:
        await self.hass.services.async_call("cover", was, {"entity_id": e, **daten}, blocking=False, context=Context())

    async def _schick(self, x: dict[str, Any], ziel: int) -> None:
        e, um = x["e"], x["probe"] == "um"
        st, kann = self._st(e)
        if st is None or st.state in FEHLT:
            raise ValueError(f"{self._name(x)} ist gerade nicht erreichbar.")
        self._zeit_weg(e)
        self._geschaetzt.pop(e, None)
        if ziel in (0, 100):
            await self._dienst(e, L.dienst(ziel == 100, um))
        elif kann & POSITION:
            await self._dienst(e, "set_cover_position", position=L.position(ziel, um))
        elif x["zeit"] and kann & STOPP:
            self._zeit[e] = self.hass.async_create_background_task(self._nach_zeit(x, ziel), f"beschattung {e}")
        else:
            raise ValueError("Dieser Antrieb kennt keine Prozente. Trag die Fahrzeit ein, dann geht auch Schatten.")

    def _zeit_weg(self, e: str) -> None:
        if t := self._zeit.pop(e, None):
            t.cancel()

    async def _nach_zeit(self, x: dict[str, Any], ziel: int) -> None:
        """Antrieb ohne Prozentangabe: erst ganz auf, dann so lange herunter, wie es dem Ziel entspricht."""
        e, um = x["e"], x["probe"] == "um"
        await self._dienst(e, L.dienst(False, um))
        await asyncio.sleep(x["zeit"] + 2)
        await self._dienst(e, L.dienst(True, um))
        await asyncio.sleep(x["zeit"] * ziel / 100)
        await self._dienst(e, "stop_cover")
        self._geschaetzt[e], self._geschaetzt_um[e] = ziel, time.time()
        self._zeit.pop(e, None)
        self._angekommen(e, self.fahrt.pop(e, None))
        self._melden()

    def schattenfaehig(self, x: dict[str, Any]) -> bool:
        kann = self._st(x["e"])[1]
        return bool(kann & POSITION or (x["zeit"] and kann & STOPP))

    def _angekommen(self, e: str, f: dict[str, Any] | None) -> None:
        self._eigen[e] = time.time() + 20
        self._merke(e, (f or {}).get("art", "hand"))

    # ---- Fahren
    async def fahre(self, e: str, ziel: int, trotzdem: bool = False) -> None:
        x = self._x(e)
        if not x["probe"]:
            raise ValueError("Mach zuerst die Fahrprobe. Sonst ist nicht sicher, wohin er fährt.")
        if not trotzdem:
            if self.rauch_seit and ziel:
                raise Einwand("Rauchalarm. Die Rollläden sind als Fluchtweg oben.")
            sturm, frost, _ = self._wetter()
            if t := L.einwand(x, self.ist(x), ziel, self._offen(self._kontakte(x, self._raum(e))), frost, sturm):
                raise Einwand(t)
        await self._starte(x, ziel)
        self._von_hand(e)

    async def _starte(self, x: dict[str, Any], ziel: int, versuch: int = 1, art: str = "hand") -> None:
        self.fehler.pop(x["e"], None)
        if versuch == 1:
            self.fahrten[x["e"]] = self.fahrten.get(x["e"], 0) + 1
        f = self.fahrt[x["e"]] = {"ziel": ziel, "start": time.time(), "versuch": versuch, "bis": time.time() + SPAETESTENS_S, "art": art, "von": self.ist(x)}
        try:
            await self._schick(x, ziel)
        except Exception:
            self.fahrt.pop(x["e"], None)
            raise
        if x["e"] in self._zeit:
            f["bis"] = time.time() + 2.2 * x["zeit"] + 10
        self._pruefer()
        self._melden()

    async def stopp(self, e: str) -> None:
        self._x(e)
        war = self.fahrt.pop(e, None)
        nach_zeit = e in self._zeit
        self._zeit_weg(e)
        _, kann = self._st(e)
        if not kann & STOPP:
            raise ValueError("Dieser Antrieb kann nicht anhalten.")
        await self._dienst(e, "stop_cover")
        if war and nach_zeit:
            self._geschaetzt.pop(e, None)
        self._eigen[e] = time.time() + 20
        self._von_hand(e)
        self._melden()

    async def alle(self, ziel: int | None) -> dict[str, Any]:
        """Alle Rollläden: None = Stopp. Was geschützt ist, bleibt stehen und wird genannt."""
        ok, nicht = 0, []
        for x in self.cfg["laeden"]:
            if not x["probe"]:
                continue
            try:
                if ziel is None:
                    await self.stopp(x["e"])
                else:
                    await self.fahre(x["e"], ziel)
                ok += 1
            except ValueError as err:
                nicht.append({"name": self._name(x), "text": str(err)})
            except Exception:  # noqa: BLE001 - ein Antrieb darf die anderen nicht aufhalten
                _LOGGER.warning("Beschattung: %s nicht gefahren", x["e"], exc_info=True)
                nicht.append({"name": self._name(x), "text": "Der Antrieb hat den Befehl abgelehnt."})
            if ziel is not None:
                await asyncio.sleep(VERSATZ_S)
        return {"ok": ok, "nicht": nicht}

    # ---- Ankunft prüfen
    @callback
    def _pruefer(self) -> None:
        if self.fahrt and self._weiter is None and not self._zu:
            self._weiter = async_call_later(self.hass, FAHRT_TAKT_S, self._pruefe)

    async def _pruefe(self, _now: Any = None) -> None:
        self._weiter = None
        for e, f in list(self.fahrt.items()):
            try:
                x = self._x(e)
            except ValueError:
                self.fahrt.pop(e, None)
                continue
            st, _ = self._st(e)
            z = self.ist(x)
            if e not in self._zeit and z is not None and abs(z - f["ziel"]) <= TOLERANZ and getattr(st, "state", "") not in ("opening", "closing"):
                self._angekommen(e, self.fahrt.pop(e, None))
            elif time.time() >= f["bis"]:
                self.fahrt.pop(e, None)
                await self._nicht_da(x, f)
        self._pruefer()
        self._melden()

    async def _nicht_da(self, x: dict[str, Any], f: dict[str, Any]) -> None:
        if f["versuch"] < 2:
            try:
                await self._starte(x, f["ziel"], 2, f["art"])
                return
            except Exception:  # noqa: BLE001 - dann eben als Fehler
                _LOGGER.debug("Beschattung: zweiter Versuch", exc_info=True)
        self._angekommen(x["e"], f)
        n = self._name(x, self._raum(x["e"]))
        self.fehler[x["e"]] = "Nicht angekommen. Prüfe Antrieb, Strom und Hindernisse."
        if self.cfg["melden"]:
            await self._nachricht(f"{n} ist nicht angekommen", "Der Rollladen steht nach zwei Versuchen nicht dort, wo er soll. Prüfe Antrieb, Strom und Hindernisse.")

    async def _nachricht(self, titel: str, text: str, sofort: bool = False) -> None:
        from .melden import empfaenger, senden  # noqa: PLC0415

        w = self._mgr("wetter")
        for svc in empfaenger(self.hass, "rollladen", (w.cfg.get("notify") or {}).get("to") or [] if w is not None else []):
            try:
                await senden(self.hass, svc, {"title": titel, "message": text}, "rollladen", sofort=sofort)
            except Exception:  # noqa: BLE001 - eine Meldung darf nie stören
                _LOGGER.debug("Beschattung: Meldung an %s", svc, exc_info=True)

    # ---- Fahrprobe
    async def probe(self, e: str) -> dict[str, Any]:
        """Kurz anfahren und anhalten. Steht er unten, geht es hoch, sonst herunter."""
        x = self._x(e)
        st, kann = self._st(e)
        if st is None or st.state in FEHLT:
            raise ValueError("Der Antrieb ist gerade nicht erreichbar.")
        if self._offen(self._kontakte(x, self._raum(e))) is True and x["tuer"]:
            raise ValueError("Schließ zuerst die Tür. Die Probe fährt den Rollladen ein Stück herunter.")
        if L.friert(x, self._wetter()[1]):
            raise ValueError("Es ist kalt und nass. Mach die Probe, wenn sicher nichts angefroren ist.")
        self._zeit_weg(e)
        self.fahrt.pop(e, None)
        p = st.attributes.get("current_position")
        zu = st.state == "closed" or (isinstance(p, (int, float)) and p < 50)
        self._probe[e] = not zu
        self._eigen[e] = time.time() + 60
        await self._dienst(e, L.dienst(not zu))
        if kann & STOPP:
            await asyncio.sleep(PROBE_S)
            await self._dienst(e, "stop_cover")
        return {"runter": not zu, "haelt": bool(kann & STOPP)}

    def probe_antwort(self, e: str, sah: str) -> None:
        x = self._x(e)
        if e not in self._probe:
            raise ValueError("Starte die Fahrprobe noch einmal.")
        runter = self._probe.pop(e)
        if sah == "nichts":
            x["probe"] = ""
            self.fehler[e] = "Bei der Fahrprobe hat sich nichts bewegt."
        else:
            x["probe"] = "ok" if (sah == "runter") == runter else "um"
            self.fehler.pop(e, None)
        self._neu_beginnen(e)

    # ---- Takt: Nässe merken, Sturm
    async def _takt(self, _now: Any = None) -> None:
        if self._zu:
            return
        if not self.aktiv():
            self._war_aus = True
            return
        if self._war_aus:             # frisch eingeschaltet: nichts von vorhin nachholen
            self._war_aus = False
            self._neu_beginnen()
        try:
            sturm, frost, _ = self._wetter()
            self._takt_beginn()
            if not self.rauch_seit:
                await self._bei_sturm(sturm, frost)
            await self._zeiten_takt(frost, sturm)
            await self._wind_takt(frost)
            await self._sonne_takt(sturm, frost)
        except Exception:  # noqa: BLE001 - der Takt darf nie abbrechen
            _LOGGER.exception("Beschattung: Takt fehlgeschlagen")
        try:                                                     # eigener Rahmen: Ein Fehler bei den Rollläden darf die Markise nie schutzlos lassen
            await self._markise_takt()
        except Exception:  # noqa: BLE001 - der Takt darf nie abbrechen
            _LOGGER.exception("Beschattung: Takt fehlgeschlagen")
        self._hoeren()
        self._melden()

    async def _bei_sturm(self, sturm: bool, frost: bool) -> None:
        if not sturm:
            self._sturm_fertig.clear()
            return
        if self.cfg["sturm"] == "aus":
            return
        gefahren = {0: [], 100: []}
        for x in self.cfg["laeden"]:
            e = x["e"]
            z = self.ist(x)
            if not x["probe"] or z is None or e in self.fahrt or e in self._sturm_fertig or L.friert(x, frost):
                continue
            offen = self._offen(self._kontakte(x, self._raum(e)))
            ziel = L.sturmziel(self.cfg["sturm"], z, offen is True, offen is None)
            if ziel is None:
                continue
            self._sturm_fertig.add(e)      # je Sturm einmal: Wer danach von Hand fährt, hat recht
            try:
                await self._starte(x, ziel, art="sturm")
                self.hitze.pop(e, None)
                gefahren[ziel].append(self._name(x, self._raum(e)))
            except Exception:  # noqa: BLE001
                _LOGGER.warning("Beschattung: %s bei Sturm nicht gefahren", e, exc_info=True)
        for ziel, N in gefahren.items():
            if N:
                w = "geöffnet" if ziel == 0 else "geschlossen"
                protokoll(self.hass, "rb", f"sturm_{w}", f"{N[0] if len(N) == 1 else f'{len(N)} Rollläden'} wegen Sturm {w}", "nie auf halber Höhe", g="sturm", frage=f"Warum wurde {w}?",
                          satz=f"Modul 9 meldet Sturm. Auf halber Höhe kann der Wind hinter den Rollladen greifen. Ganz {w}: {', '.join(N)}.",
                          gruende=[{"n": "Sturmwarnung", "soll": "", "ist": "aktiv", "ok": True}, {"n": "Stellung", "soll": "ganz auf oder zu", "ist": "auf halber Höhe", "ok": True}])

    # ---- Zuhören: die eigenen Antriebe und Kontakte
    @callback
    def _hoeren(self) -> None:
        z = {x["e"] for x in self.cfg["laeden"]}
        for x in self.cfg["laeden"]:
            z.update(self._kontakte(x, self._raum(x["e"])))
        if self.cfg["markisen"]:                                  # Böen und Regen zählen sofort, nicht erst zur vollen Minute
            z.update({m["e"] for m in self.cfg["markisen"]} | self._wetter_ents())
        ziele = tuple(sorted(z))
        if ziele == self._ziele and (self._hoert or not ziele):
            return
        if self._hoert:
            self._hoert()
        self._ziele = ziele
        self._hoert = async_track_state_change_event(self.hass, list(ziele), self._geaendert) if ziele else None

    @callback
    def _geaendert(self, ev: Event) -> None:
        e, neu, alt = ev.data.get("entity_id"), ev.data.get("new_state"), ev.data.get("old_state")
        # Fremde Fahrt: die Schätzung stimmt nicht mehr. Kurz nach dem eigenen Stopp melden sich viele Antriebe noch einmal, das zählt nicht.
        if e in self._geschaetzt and neu is not None and alt is not None and neu.state != alt.state and time.time() - self._geschaetzt_um.get(e, 0) > 15:
            self._geschaetzt.pop(e, None)
        if str(e).startswith("cover.") and neu is not None and alt is not None and neu.state not in FEHLT and alt.state not in FEHLT:
            if any(m["e"] == e for m in self.cfg["markisen"]):
                self.hass.async_create_task(self._markise_takt())
            else:
                self._bewegt(e, neu)
        elif str(e).startswith(("sensor.", "binary_sensor.")) and self.cfg["markisen"] and self.aktiv() and e in self._wetter_ents():
            self.hass.async_create_task(self._markise_takt())
            return                                               # der Windmesser meldet sich oft, dafür die Seite nicht jedes Mal neu
        self._melden()

    def _wetter_ents(self) -> set[str]:
        w = getattr(self._mgr("wetter"), "cfg", None) or {}
        return {k for k in (w.get("wind"), w.get("wet"), w.get("rainrate")) if k}

    @callback
    def _bewegt(self, e: str, neu: Any) -> None:
        """Eigene Fahrt oder fremde Hand (Schalter an der Wand, App des Herstellers, eigene Automation)?"""
        f, laeuft = self.fahrt.get(e), neu.state in ("opening", "closing")
        if f:
            if laeuft and e not in self._zeit and f["von"] is not None and f["von"] != f["ziel"] and time.time() - f["start"] > 3:
                runter = (neu.state == "closing") != (self._x(e)["probe"] == "um")
                if runter != (f["ziel"] > f["von"]):      # jemand schickt ihn zurück: nicht dagegen anfahren
                    self.fahrt.pop(e, None)
                    self._von_hand(e)
            return
        if e in self._zeit or laeuft:
            return
        eigen = time.time() < self._eigen.get(e, 0)
        if self._merke(e, "hand") and not eigen:
            self.fahrten[e] = self.fahrten.get(e, 0) + 1
            self._von_hand(e)

    # ---- Bedienen
    async def tun(self, act: str, d: dict[str, Any]) -> Any:
        r: Any = None
        e = str(d.get("e") or "")
        if act == "einstellen":
            alt = copy.deepcopy(self.cfg)
            self._einstellen(d)
            merke(self.hass, "beschattung", alt, self.cfg)
        elif act == "probe":
            r = await self.probe(e)
        elif act == "probe_antwort":
            if d.get("sah") not in ("runter", "hoch", "nichts"):
                raise ValueError("Diese Antwort gibt es nicht.")
            self.probe_antwort(e, d["sah"])
        elif not self.aktiv():
            raise ValueError("Schalte zuerst Modul 6 ein.")
        elif act == "fahren":
            z = self.cfg["schatten"] if d.get("ziel") == "schatten" else d.get("ziel")
            if isinstance(z, bool) or not isinstance(z, int) or not 0 <= z <= 100:
                raise ValueError("Dieses Ziel gibt es nicht.")
            await self.fahre(e, z, d.get("trotzdem") is True)
        elif act == "stopp":
            await self.stopp(e)
        elif act.startswith("markise_"):
            r = await self.mtun(act, d)
        elif act == "umzug":
            r = await self.umzug(str(d.get("antwort") or ""))
        elif act == "frei":
            self._x(e)
            self.hand.pop(e, None)
        elif act == "alle":
            r = await self.alle({"auf": 0, "zu": 100}.get(str(d.get("ziel"))))
        self._speichern()
        self._hoeren()
        self._melden()
        return r

    def _einstellen(self, d: dict[str, Any]) -> None:
        if "markisen" in d:
            self._markisen_setzen(d["markisen"])
        neu = L.sauber({**self.cfg, **{k: v for k, v in d.items() if k in ("laeden", "schatten", "sturm", "frost", "weg", "melden", "hinweis", "pause", "land", "zeiten", "hitze", "waerme", "rauch", "quelle", "sensor", "urlaub", "haus")}})
        alt = {x["e"]: x for x in self.cfg["laeden"]}
        for x in neu["laeden"]:
            st, _ = self._st(x["e"])
            n = str(st.attributes.get("friendly_name") or "") if st else ""
            if x["e"] not in alt and (st is None or L.ist_tor(st.attributes.get("device_class"), x["e"], n) or L.ist_markise(st.attributes.get("device_class"), x["e"], n)):
                raise ValueError("Tore, Türen und Markisen lassen sich hier nicht auswählen.")
            if any(m["e"] == x["e"] for m in self.cfg["markisen"]):
                raise ValueError("Das ist schon als Markise gewählt.")
            x["probe"] = alt[x["e"]]["probe"] if x["e"] in alt else ""     # die Probe kommt nur aus der Fahrprobe
        weg = set(alt) - {x["e"] for x in neu["laeden"]}
        for e in weg:
            self.fahrt.pop(e, None)
            self.fehler.pop(e, None)
            self._zeit_weg(e)
            self._ruhte.pop(e, None)
        FL.haus_gilt(neu) if "haus" in d else FL.seite_gilt(neu)
        frisch = any(neu[k] != self.cfg[k] for k in ("zeiten", "land"))
        self.cfg = neu
        for x in neu["laeden"]:
            if frisch or x["e"] not in alt:
                self._neu_beginnen(x["e"])

    # ---- Stand für die Oberfläche
    def gefunden(self) -> list[dict[str, Any]]:
        """Alles, was sich auswählen lässt, mit Vorschlag für Türen, Markisen und Windgrenze."""
        out, da = [], {x["e"] for x in self.cfg["laeden"]}
        for st in self.hass.states.async_all("cover"):
            n, dc = str(st.attributes.get("friendly_name") or st.entity_id), st.attributes.get("device_class")
            if L.ist_tor(dc, st.entity_id, n) or isinstance(st.attributes.get("entity_id"), (list, tuple)):   # Gruppen: die einzelnen stehen schon da
                continue
            r = self._raum(st.entity_id)
            out.append({"e": st.entity_id, "name": n, "raum": (r or {}).get("name") or "", "seite": (r or {}).get("richtung") or "", "tuer": L.ist_tuer(n, st.entity_id), "markise": L.ist_markise(dc, st.entity_id, n), "wind": L.windgrenze(dc, st.entity_id, n),
                        "da": st.entity_id in da or any(m["e"] == st.entity_id for m in self.cfg["markisen"])})
        return sorted(out, key=lambda x: (x["raum"] or "~", x["name"].lower()))

    def einer(self, x: dict[str, Any], jetzt: tuple[float, float], heute: dict[str, Any], morgen: dict[str, Any]) -> dict[str, Any]:
        r = self._raum(x["e"])
        st, kann = self._st(x["e"])
        K = self._kontakte(x, r)
        s = x["seite"] or (r or {}).get("richtung") or ""
        f = self.fahrt.get(x["e"])
        o = self._offen(K)
        st = self.hass.states.get(x["e"])
        return {"e": x["e"], "windvor": L.windgrenze(st.attributes.get("device_class") if st else None, x["e"], str(st.attributes.get("friendly_name") or "") if st else ""), "name": self._name(x, r), "raum": (r or {}).get("name") or "", "rid": (r or {}).get("id") or "", "bild": (r or {}).get("bild") or "raum",
                "richtung": s, "seite": L.hauptseite(s), "zu": self.ist(x), "da": st is not None and st.state not in FEHLT, "faehrt": f["ziel"] if f else None,
                "bewegt": getattr(st, "state", "") in ("opening", "closing"), "offen": o, "kontakt": bool(K), "tuer": x["tuer"], "probe": x["probe"],
                "sonne": L.scheint(*jetzt, s, self.cfg["weg"].get(L.hauptseite(s), 0)), "schatten": self.schattenfaehig(x), "prozent": bool(kann & POSITION),
                "halt": bool(kann & STOPP), "fehler": self.fehler.get(x["e"], ""), **self._zeiten_einer(x, heute, morgen)}

    def snapshot(self) -> dict[str, Any]:
        c, B = self.hass.config, self._bogen_am(0)[1]
        P = self._plan(0), self._plan(1)
        self._plan_heute = P[0]
        jetzt = L.sonne(time.time(), c.latitude, c.longitude)
        sturm, frost, t = self._wetter()
        w = self._mgr("wetter")
        return {"cfg": self.cfg, "an": self.aktiv(), "laeden": [self.einer(x, jetzt, *P) for x in self.cfg["laeden"]],
                "sonne": {"h": round(jetzt[0], 1), "a": round(jetzt[1], 1), "bogen": B, "seiten": {s: L.zeiten(B, s, self.cfg["weg"][s]) for s in L.SEITEN},
                          "richt": {r: L.zeiten(B, r, self.cfg["weg"][L.hauptseite(r)]) for r in L.RICHTUNGEN}},
                "mond": self._mond(), "wetter": {"da": bool(w is not None and w.active()), "sturm": sturm, "frost": frost, "t": t, "nass": int(self.nass), "nassq": self.nass_von}, "auto": self._zeiten_stand(), "hitze": self._sonne_stand(), "markisen": self._mstand_alle(), "mwetter": self._mwetter()}

    # ---- Kern (nur lesend)
    def kern_status(self) -> list[dict[str, Any]] | None:
        if not self.aktiv():
            return None
        return [{"ent": x["e"], "name": self._name(x), "zu": self.ist(x), "raum": (self._raum(x["e"]) or {}).get("id") or ""} for x in self.cfg["laeden"]]

    def raum_karte(self, raum: dict[str, Any], _ents: list[str]) -> dict[str, Any] | None:
        """Karte „Rollladen“ auf der Raum-Seite."""
        if not self.aktiv():
            return None
        z, P = [], self._plan(0)
        self._plan_heute = P
        for x in self.cfg["laeden"]:
            if (self._raum(x["e"]) or {}).get("id") != raum["id"]:
                continue
            p, f = self.ist(x), self.fehler.get(x["e"], "")
            offen = self._offen(self._kontakte(x, raum)) is True
            z.append({"s": "shutter", "t": self._name(x), "u": f or ("fährt gerade" if x["e"] in self.fahrt else "Tür ist offen" if offen and x["tuer"] else self._naechste(x, P)),
                      "w": "nicht erreichbar" if p is None else "offen" if p <= 3 else "zu" if p >= 97 else f"{p} % zu", "art": "warnung" if f or p is None else "gut"})
        return {"modul": "rb", "titel": "Rollladen", "symbol": "shutter", "zeilen": z} if z else None

    def _naechste(self, x: dict[str, Any], P: dict[str, Any]) -> str:
        """„schließt um 16:32 Uhr“ für die Raum-Karte."""
        K = [f for f in self._kommt(x, P, time.time()) if f[3]]
        return f"{'Schatten' if 0 < K[0][1] < 97 else 'schließt' if K[0][1] else 'öffnet'} um {uhr(K[0][0])} Uhr" if K else ""

    def kern_fahrten(self) -> list[dict[str, Any]] | None:
        """Gezählte Fahrten je Antrieb seit der Einrichtung, auch die von Hand: [{"e", "name", "n"}]. Modul 15 erinnert damit an die Wartung. None ohne Auswahl."""
        L_ = [{"e": x["e"], "name": self._name(x), "n": self.fahrten.get(x["e"], 0)} for x in self.cfg["laeden"]]
        return L_ + [{"e": m["e"], "name": self._mname(m), "n": self.fahrten.get(m["e"], 0)} for m in self.cfg["markisen"]] or None

    def kern_oben(self) -> list[dict[str, str]]:
        """Für die Abfahrt-Prüfung in Modul 11: Rollläden, die nicht unten sind, und Markisen, die draußen sind. [{"id", "name", "txt"}]"""
        if not self.aktiv():
            return []
        O = [{"id": x["e"], "name": self._name(x), "txt": "oben" if z <= 3 else f"{z} % zu"} for x in self.cfg["laeden"] if (z := self.ist(x)) is not None and z < 90]
        return O + [{"id": m["e"], "name": self._mname(m), "txt": "draußen"} for m in self.cfg["markisen"] if (self.mstand(m)["pos"] or 0) > 3]

    # ---- Tags & Karten, Schnellaktionen
    async def per_tag(self, k: str) -> tuple[bool, str]:
        if k == "rb_markise":
            M_ = [m for m in self.cfg["markisen"] if m["raus"]]
            if not M_:
                return False, "Es ist keine Markise eingerichtet"
            for m in M_:
                await self.mfahre(m["e"], 0)
            return True, ""
        r = await self.alle(self.cfg["schatten"] if k == "rb_schatten" else 100)
        self._speichern()
        if r["nicht"]:
            return False, "Nicht gefahren: " + ", ".join(f"{x['name']} ({x['text'].rstrip('.')})" for x in r["nicht"][:3]) + (f". {r['ok']} fahren" if r["ok"] else "")
        return (True, "") if r["ok"] else (False, "Kein Rollladen ist fahrbereit")
