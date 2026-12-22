"""Kern-Dienst „kern“ in hass.data: eine Stelle für „Ist Modul X an?“ und „Welche Stufe hat der Nutzer?“.

Phase P1: der Dienst liest weiter die bisherigen Quellen (Modul-Liste in wasser.py, Stufe in sponsor.py). Module fragen künftig hier an,
statt einzeln auf den Warmwasser- oder Sponsor-Manager zuzugreifen. Fällt eine Quelle aus, antwortet der Dienst „aus“ bzw. „frei“ – nie mit einer Ausnahme.
"""
from __future__ import annotations

import json
import logging
import pathlib
from datetime import timedelta
from typing import Any

from homeassistant.core import HomeAssistant

from ..const import DOMAIN
from . import einstellungen_logic as E
from . import lounge_logic as LG
from . import module_logic as M
from . import stufen_logic as S
from . import ueberschuss_logic as U
from .faehigkeiten_logic import Register

MANIFEST = pathlib.Path(__file__).resolve().parent.parent / "manifest.json"


def manifest_version(path: pathlib.Path = MANIFEST) -> str:
    """Installierte Version aus manifest.json (leer, wenn nicht lesbar)."""
    try:
        return str(json.loads(path.read_text(encoding="utf-8")).get("version") or "")
    except (OSError, ValueError, AttributeError):
        return ""

_LOGGER = logging.getLogger(__name__)


class EinstellFehler(Exception):
    """Fehler beim gemeinsamen Speicherweg; code wird an den Browser gemeldet."""

    def __init__(self, code: str, text: str, felder: list[str] | None = None) -> None:
        super().__init__(text)
        self.code, self.text, self.felder = code, text, felder or []


class KernDienst:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.version = ""
        self.register = Register()
        self.protokoll: Any = None   # next2 N7: „Warum?“ und „Rückgängig“ (kern/protokoll.py)
        try:  # schon hier, nicht erst in async_start: Räume starten gleichzeitig, die Module melden ihre Rückwege womöglich vor dem Laden an
            from .protokoll import ProtokollDienst  # noqa: PLC0415

            self.protokoll = ProtokollDienst(hass)
        except Exception:  # noqa: BLE001 - ohne Protokoll läuft alles andere weiter
            _LOGGER.warning("Entscheidungs-Protokoll nicht verfügbar", exc_info=True)
        self.saetze: Any = None   # next2 N8: Einstellen in Sätzen (kern/saetze.py)
        self.profil: Any = None   # next2 N8: Haus-Profile (kern/profil.py)
        self.raeume: Any = None   # next2 N9: die eine Raumliste (kern/raeume.py)
        try:
            from .raeume import RaumDienst  # noqa: PLC0415

            self.raeume = RaumDienst(hass)
        except Exception:  # noqa: BLE001 - ohne Raumliste laufen die Module einzeln weiter
            _LOGGER.warning("Räume nicht verfügbar", exc_info=True)
        try:
            from .profil import ProfilDienst  # noqa: PLC0415
            from .saetze import SatzDienst  # noqa: PLC0415

            self.saetze, self.profil = SatzDienst(hass), ProfilDienst(hass)
        except Exception:  # noqa: BLE001 - ohne sie gelten einfach die normalen Einstellungen
            _LOGGER.warning("Sätze und Haus-Profile nicht verfügbar", exc_info=True)
        self._unsubs: list[Any] = []
        self._ueb_last: tuple | None = None
        self._eingebaut()

    async def async_start(self) -> None:
        self.version = await self.hass.async_add_executor_job(manifest_version)
        if self.protokoll is not None:
            try:
                await self.protokoll.async_start()
            except Exception:  # noqa: BLE001
                _LOGGER.warning("Entscheidungs-Protokoll nicht geladen", exc_info=True)
        for d in (self.saetze, self.profil, self.raeume):
            if d is not None:
                try:
                    await d.async_start()
                except Exception:  # noqa: BLE001
                    _LOGGER.warning("%s nicht geladen", type(d).__name__, exc_info=True)
        if self.profil is not None:
            self.profil.anmelden()
        if S.kanal(self.version) == "next":  # Probelauf nur in der next-Version, schaltet nichts
            from homeassistant.helpers.event import async_call_later, async_track_time_interval  # noqa: PLC0415

            self._unsubs.append(async_call_later(self.hass, 90, self._ueb_tick))
            self._unsubs.append(async_track_time_interval(self.hass, self._ueb_tick, timedelta(minutes=2)))

    def async_stop(self) -> None:
        if self.raeume is not None:
            self.raeume.async_stop()
        if self.profil is not None:
            self.profil.async_stop()
        for u in self._unsubs:
            u()
        self._unsubs = []

    async def raeume_stand(self) -> dict[str, Any]:
        return await self.raeume.stand() if self.raeume is not None and self.raeume.bereit else {}

    async def profil_stand(self) -> dict[str, Any]:
        return self.profil.snapshot() if self.profil is not None else {}

    async def protokoll_stand(self) -> dict[str, Any]:
        return await self.protokoll.stand() if self.protokoll is not None else {"heute": []}

    # ---- Fähigkeiten (Register): die bisherigen Dienste zuerst als Anbieter eintragen
    def _eingebaut(self) -> None:
        r = self.register
        r.anbieten("modul.aktiv", "kern", self.modul_aktiv)
        r.anbieten("stufe.aktuell", "kern", lambda: self.stufe()[0] or "frei")
        r.anbieten("preis.aktuell", "preisdienst", self._preis, rang=10)
        r.anbieten("plan.heute", "kern", self.plan_heute, bedingung=self.next_erlaubt)   # next2 N3.1

    def _preis(self, sparte: str = "strom", when: Any = None) -> Any:
        from .. import preisdienst  # noqa: PLC0415 - erst bei Bedarf, der Dienst gehört zum bisherigen Code

        return preisdienst.preis(self.hass, sparte, when)

    # ---- Kanal next (Sponsor Max): neue Funktionen melden sich mit bedingung=kern.next_erlaubt an
    def next_erlaubt(self) -> bool:
        return S.kanal(self.version) != "next" or self.ist_max()

    def _mgr(self, key: str) -> Any:
        return self.hass.data.get(DOMAIN, {}).get(key)

    # ---- Module
    def module_on(self) -> dict[str, Any]:
        """Der Ein/Aus-Zustand je Kurzzeichen (bisher in Modul 2 abgelegt)."""
        wm = self._mgr("wasser")
        try:
            on = wm.modules.get("on") if wm is not None else None
        except AttributeError:
            return {}
        return on if isinstance(on, dict) else {}

    def modul_aktiv(self, key: str) -> bool:
        return M.ist_aktiv(self.module_on(), key)

    def aktive_module(self) -> list[str]:
        return M.aktive(self.module_on())

    # ---- Stufen
    def stufe(self) -> tuple[str, bool]:
        """(tier, aktiv): tier ist "", "sponsor" oder "max"."""
        sm = self._mgr("sponsor")
        if sm is None:
            return "", False
        try:
            snap = sm.snapshot()
        except Exception:  # noqa: BLE001 - die Stufen-Prüfung darf nie stören
            _LOGGER.debug("Stufe nicht lesbar", exc_info=True)
            return "", False
        active = bool(snap.get("active"))
        return (snap.get("tier") or "") if active else "", active

    def modul_erlaubt(self, key: str) -> bool:
        return M.darf_nutzen(key, self.stufe()[0])

    def ist_max(self) -> bool:
        tier, active = self.stufe()
        return bool(active and tier == "max")

    # ---- Sponsor-Lounge 2.0 (L2): Extras-Register, Stufe und Kanal aus einer Hand
    def lounge_get(self) -> dict[str, Any]:
        tier, aktiv = self.stufe()
        sm = self._mgr("sponsor")
        try:
            prefs = dict(sm.snapshot().get("prefs") or {}) if sm is not None else {}
        except Exception:  # noqa: BLE001 - die Lounge darf nie an einer Prefs-Abfrage scheitern
            prefs = {}
        return {"tier": tier, "aktiv": aktiv, "kanal": S.kanal(self.version), "version": self.version, "extras": LG.extras(tier, aktiv, prefs)}

    def zugang(self, version: str, erschienen_ms: float | None = None, jetzt_ms: float | None = None) -> str:
        tier, active = self.stufe()
        return S.zugang(version, tier, active, erschienen_ms, jetzt_ms)

    # ---- Einstellungen 3.0 (E3): gemeinsamer Weg zum Lesen und Speichern (Pilot Modul 8 und 17)
    async def _cfg_von(self, mgr: Any) -> tuple[dict[str, Any], dict[str, Any]]:
        snap = mgr.snapshot()
        if hasattr(snap, "__await__"):
            snap = await snap
        cfg = snap.get("cfg") if isinstance(snap, dict) else None
        try:  # tiefe Kopie: der Manager darf seine Einstellungen beim Speichern in place ändern, der Vergleich braucht den alten Stand
            cfg = json.loads(json.dumps(cfg, default=str)) if isinstance(cfg, dict) else {}
        except (TypeError, ValueError):
            cfg = dict(cfg) if isinstance(cfg, dict) else {}
        return cfg, (snap if isinstance(snap, dict) else {})

    def _einst_mgr(self, modul: str) -> Any:
        if not E.bekannt(modul):
            raise EinstellFehler("unknown", "Dieses Modul nutzt den gemeinsamen Speicherweg noch nicht")
        mgr = self._mgr(E.manager_key(modul))
        if mgr is None:
            raise EinstellFehler("not_ready", f"{E.name(modul)} ist noch nicht bereit")
        return mgr

    async def einstellungen_get(self, modul: str) -> dict[str, Any]:
        cfg, _snap = await self._cfg_von(self._einst_mgr(modul))
        return {"modul": modul, "name": E.name(modul), "cfg": cfg}

    async def einstellungen_patch(self, modul: str, patch: Any, basis: Any = None, wer: str = "") -> dict[str, Any]:
        mgr = self._einst_mgr(modul)
        fehler = E.pruefe_patch(patch)
        if fehler:
            raise EinstellFehler("invalid", fehler)
        g = E.gesperrt(modul, patch)
        if g:
            raise EinstellFehler("invalid", "Diese Felder gehören einem anderen Modul: " + ", ".join(g), g)
        alt, snap = await self._cfg_von(mgr)
        k = E.konflikte(alt, patch, basis if isinstance(basis, dict) else None)
        if k:
            raise EinstellFehler("konflikt", "Inzwischen woanders geändert: " + ", ".join(k), k)
        wirk = E.wirksam(alt, patch)
        if wirk:
            snap = await mgr.async_set(wirk)
        neu = dict((snap or {}).get("cfg") or {}) if isinstance(snap, dict) else {}
        felder = E.geaendert(alt, neu) if wirk else []
        if felder:
            from ..diag import diag_log  # noqa: PLC0415

            diag_log(self.hass, "info", f"Einstellungen {E.name(modul)}: {len(felder)} Wert(e) gespeichert ({', '.join(felder[:8])}{' …' if len(felder) > 8 else ''})"
                     + (f" von {wer}" if wer else ""), room="Kern")
        return {"modul": modul, "geaendert": felder, "snap": snap}

    # ---- Überschuss-Koordinator, Probelauf (nur Anzeige und Protokoll, schaltet nichts)
    def _export_w(self) -> float | None:
        """Einspeisung in W aus dem Netz-Sensor unter Haus → Energiequellen (wie Warmwasser), None ohne Sensor."""
        from ..pvlogic import grid_to_export  # noqa: PLC0415

        gen = self.hass.data.get(DOMAIN, {}).get("general")
        pv = dict((gen.data.get("pv") if gen else None) or {})
        st = self.hass.states.get(pv["sensor"]) if pv.get("sensor") else None
        try:
            val = float(st.state) if st is not None else None
        except (TypeError, ValueError):
            val = None
        if val is None:
            return None
        if st.attributes.get("unit_of_measurement") == "kW":
            val *= 1000
        return grid_to_export(val, pv.get("sign", "export"))

    def _verbraucher(self) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        store = self.hass.data.get(DOMAIN, {})
        try:  # Elektroheizer je Raum (nur mit PV-Regel)
            from homeassistant.config_entries import ConfigEntryState  # noqa: PLC0415

            for entry in self.hass.config_entries.async_entries(DOMAIN):
                ctrl = getattr(entry, "runtime_data", None)
                c = ctrl.heater.cfg() if ctrl is not None and entry.state is ConfigEntryState.LOADED else None
                if not c or c.get("mode") == "frost" or not c.get("steps"):
                    continue
                h = ctrl.heater
                run = h.pv_stage > 0
                out.append({"id": f"heizer:{entry.entry_id}", "modul": "heizer", "name": f"Heizer {entry.title}",
                            "watt": h.power(c, h.pv_stage) if run else float(c["steps"][0]), "laeuft": run, "prio": c.get("prio", 5)})
        except Exception:  # noqa: BLE001 - der Probelauf darf nie stören
            _LOGGER.debug("Überschuss: Heizer nicht lesbar", exc_info=True)
        try:  # Warmwasser-Heizstab (nur mit PV-Regel)
            ww = store.get("wasser")
            rod = ww.cfg["ent"].get("rod") if ww is not None else None
            if rod and ww.cfg["pv"].get("on"):
                out.append({"id": "ww:rod", "modul": "ww", "name": "Warmwasser-Heizstab", "watt": float(ww.cfg["pv"]["watt"]),
                            "laeuft": ww._is_on(rod), "prio": 1})
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Überschuss: Heizstab nicht lesbar", exc_info=True)
        return out

    # ---- next2 N3.1: Kern-Fähigkeit „plan.heute“ – der Tag des Hauses aus den Fähigkeiten der Module
    def _akku(self) -> tuple[float | None, float, float | None]:
        """(Ladestand %, Laden W, Kapazität kWh) aller Speicher aus Haus → Energiequellen; (None, 0, None) ohne Speicher."""
        from ..geraete_calc import watts  # noqa: PLC0415
        from ..speicher import gesamt, leistung, liste, soc_jetzt  # noqa: PLC0415

        hw = self.register.frage("haus.werte")
        d = hw.wert if hw.ok and isinstance(hw.wert, dict) else {}
        en, soc_ent = d.get("energy") or {}, d.get("soc") or ""
        speicher = liste(en, soc_ent)
        if not speicher:
            return None, 0.0, None

        def w(eid: str) -> float | None:
            st = self.hass.states.get(eid) if eid else None
            return watts(st.state, st.attributes.get("unit_of_measurement")) if st is not None else None

        def num(eid: str) -> float | None:
            st = self.hass.states.get(eid) if eid else None
            try:
                return float(st.state) if st is not None else None
            except (TypeError, ValueError):
                return None

        laden, _ = gesamt([leistung(b, w) for b in speicher])
        caps = [b.get("cap") for b in speicher if b.get("cap")]
        return soc_jetzt(en, soc_ent, num), laden, (sum(float(c) for c in caps) if caps else None)

    def plan_heute(self, tag: int = 0) -> dict[str, Any]:
        """Ereignisse des Tages (heute 0, morgen 1) aus Solar, Tarif, Wetter, Geräten, Wallbox und Speicher, dazu der Lage-Satz.
        Fehlt ein Modul, fehlen nur seine Ereignisse; `quellen` sagt, wer geantwortet hat."""
        from homeassistant.util import dt as dt_util  # noqa: PLC0415

        from . import plan_logic as PL  # noqa: PLC0415

        now, r, quellen = dt_util.now(), self.register, {}

        def q(name: str, *a: Any) -> Any:
            ant = r.frage(name, *a)
            quellen[name] = ant.ok
            return ant.wert if ant.ok else None

        tz = now.tzinfo
        tag = 1 if tag == 1 else 0
        teile = [PL.aus_solar(q("solar.stunden", tag), now, tag), PL.aus_wetter(q("wetter.vorhersage", 48), q("wetter.warnungen"), now), PL.aus_wallbox(q("wallbox.plan"))]
        if tag == 0:
            teile += [PL.aus_tarif(q("tarif.tagestief"), q("tarif.fenster"), tz), PL.aus_geraete(q("geraete.uebersicht"), now, tz)]
            try:
                teile.append(PL.aus_akku(*self._akku(), now))
                quellen["speicher"] = True
            except Exception:  # noqa: BLE001 - ohne Speicher eben ohne
                _LOGGER.debug("plan.heute: Speicher nicht lesbar", exc_info=True)
                quellen["speicher"] = False
        out = PL.sammeln(teile, now, tag)
        out["quellen"] = quellen
        return out

    def ueberschuss(self) -> dict[str, Any]:
        """Gedachte Verteilung des PV-Überschusses (Probelauf). Angeschlossen: Elektroheizer und Warmwasser-Heizstab."""
        p = U.plan(self._export_w(), self._verbraucher())
        p["angeschlossen"] = ["heizer", "ww"]
        p["offen"] = ["entfeuchter", "wallbox"]
        return p

    async def _ueb_tick(self, _now: Any = None) -> None:
        """Schreibt ins Diagnose-Protokoll, wenn sich die Abweichungen ändern (nicht bei jedem Takt)."""
        from ..diag import diag_log  # noqa: PLC0415

        try:
            p = self.ueberschuss()
        except Exception:  # noqa: BLE001
            return
        text = "; ".join(k["text"] for k in p["konflikte"])
        sig = (p["frei"] is None, tuple(z["id"] for z in p["zeilen"]), text)   # Watt ändern sich ständig und zählen nicht
        if sig == self._ueb_last:
            return
        self._ueb_last = sig
        if p["frei"] is None:
            msg = "Überschuss-Probelauf aktiv, aber der Netz-Sensor ist nicht lesbar (Haus → Energiequellen)"
        elif not p["zeilen"]:
            msg = f"Überschuss-Probelauf aktiv, frei {p['frei']} W, aber kein Elektroheizer und kein Heizstab mit PV-Regel gefunden"
        elif text:
            msg = f"Überschuss-Probelauf: {text} (frei {p['frei']} W)"
        else:
            msg = f"Überschuss-Probelauf: Verteilung stimmt mit dem Betrieb überein ({len(p['zeilen'])} Verbraucher, frei {p['frei']} W)"
        diag_log(self.hass, "info", msg, room="Kern")
