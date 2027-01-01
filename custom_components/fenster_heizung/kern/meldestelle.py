"""next2 N11 – Meldestelle: Alle Module senden ihre Handy-Meldungen hierüber (Regeln in meldung_logic.py).

In einem Modul (melden.py):   for svc in empfaenger(hass, "auto", ziele):
                      if await senden(hass, svc, {"title": …, "message": …}, "auto"): …
Fehlt der Kern (Einzeltests, Start), geht die Meldung direkt an den Dienst. Eine Meldung wird nie wegen eines Fehlers hier verschluckt.
"""
from __future__ import annotations

import logging
import re
import time
from datetime import datetime, timedelta
from typing import Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.util import dt as dt_util

from ..backup import SafeStore
from ..const import CONF_NOTIFY_AFTER, CONF_NOTIFY_SERVICE, DOMAIN
from . import meldung_logic as L
from .abo_logic import signal

_LOGGER = logging.getLogger(__name__)
BESTAND_S = 900   # älter als das: Installation gab es schon vor diesem Schritt


class MeldestelleDienst:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_meldestelle")
        self.cfg = L.sauber(None)
        self.verlauf: list[dict[str, Any]] = []
        self.warte: list[dict[str, Any]] = []
        self.bereit = False
        self._unsub: CALLBACK_TYPE | None = None

    async def async_start(self) -> None:
        raw = await self._store.async_load()
        r = raw if isinstance(raw, dict) else {}
        self.cfg = L.sauber(r.get("cfg"), neu=not raw and not self._bestand())
        ok = lambda e: isinstance(e, dict) and isinstance(e.get("t"), (int, float)) and isinstance(e.get("an"), list)  # noqa: E731
        self.verlauf = [e for e in r.get("verlauf") or [] if ok(e)][-L.MAX:]
        self.warte = [w for w in r.get("warte") or [] if isinstance(w, dict) and isinstance(w.get("data"), dict) and w.get("svc")][-L.WARTE_MAX:]
        self.bereit = True
        self._unsub = async_track_time_interval(self.hass, self._takt, timedelta(minutes=1))
        if not raw:
            self._speichern(5)

    def _bestand(self) -> bool:
        alt = [getattr(e, "created_at", None) for e in self.hass.config_entries.async_entries(DOMAIN)]
        return any(a is None or (dt_util.utcnow() - a).total_seconds() > BESTAND_S for a in alt)

    def async_stop(self) -> None:
        if self._unsub:
            self._unsub()
            self._unsub = None
        if self.bereit:   # beim Entladen nichts verlieren, beim Beenden schreibt Home Assistant selbst
            self._speichern(0)

    def _daten(self) -> dict[str, Any]:
        return {"cfg": self.cfg, "verlauf": self.verlauf, "warte": self.warte}

    def _speichern(self, delay: float = 10) -> None:
        self._store.async_delay_save(self._daten, delay)

    # ---- vor dem Senden
    def empfaenger(self, art: str, ziele: list[str]) -> list[str]:
        return L.empfaenger(self.cfg, art, ziele)

    def _notiz(self, svc: str, data: dict[str, Any], art: str, st: str, themen: list[str]) -> None:
        L.notiere(self.verlauf, {"t": round(time.time()), "art": art, "titel": str(data.get("title") or "")[:120], "text": str(data.get("message") or "")[:400], "an": [svc], "st": st, **({"th": themen} if themen else {})})
        grenze = time.time() - L.TAGE * 86400
        self.verlauf = [e for e in self.verlauf if e["t"] > grenze]
        self._speichern()
        async_dispatcher_send(self.hass, signal("meldungen"))

    def vorher(self, svc: str, data: dict[str, Any], art: str, sofort: bool, bis: float | None, themen: list[str]) -> str:
        """'' = jetzt senden, 'wartet' = kommt nach der Ruhezeit, 'doppelt' = schon gemeldet."""
        titel, text = str(data.get("title") or "")[:120], str(data.get("message") or "")[:400]
        if not (sofort or L.ARTEN.get(art, ("", "", False))[2]):
            if L.doppelt(self.verlauf, self.cfg, svc, titel, text, themen, time.time()):
                return "doppelt"
            if L.ruhig(self.cfg, dt_util.now()):
                self.warte = [*self.warte, {"svc": svc, "data": data, "art": art, "t": time.time(), "bis": bis}][-L.WARTE_MAX:]
                self._notiz(svc, data, art, "wartet", themen)
                return "wartet"
        self._notiz(svc, data, art, "gesendet", themen)
        return ""

    async def _takt(self, _now: datetime | None = None) -> None:
        if self.warte and not L.ruhig(self.cfg, dt_util.now()):
            await self.nachholen()

    async def nachholen(self) -> None:
        w, self.warte = self.warte, []
        for svc in dict.fromkeys(x["svc"] for x in w):
            einzeln, rest = L.buendeln([x for x in w if x["svc"] == svc], time.time())
            daten = [x["data"] for x in einzeln]
            if rest:
                t, m = L.sammeltext(rest)
                daten.append({"title": t, "message": m})
            if not self.hass.services.has_service(*svc.split(".", 1)):
                continue
            for d in daten:
                try:
                    await self.hass.services.async_call(*svc.split(".", 1), d, blocking=False)
                except Exception as err:  # noqa: BLE001
                    _LOGGER.warning("Meldung nach der Ruhezeit über %s fehlgeschlagen: %s", svc, err)
        for e in self.verlauf:
            if e["st"] == "wartet":
                e["st"] = "nachgeholt"
        self._speichern()
        async_dispatcher_send(self.hass, signal("meldungen"))

    # ---- Wer bekommt was: Empfänger aus den Modulen lesen
    def heute(self, art: str) -> list[str]:
        D = self.hass.data.get(DOMAIN, {})

        def aus(k: str, f: Any) -> list[str]:
            m = D.get(k)
            try:
                return [x for x in (f(m) if m is not None else []) or [] if isinstance(x, str) and "." in x]
            except Exception:  # noqa: BLE001 - ein Modul ohne diese Einstellung hat keine Empfänger
                return []

        def raeume(nur_fenster: bool) -> list[str]:
            out: list[str] = []
            for e in self.hass.config_entries.async_entries(DOMAIN):
                c = getattr(getattr(e, "runtime_data", None), "cfg", None) or {}
                roh = c.get(CONF_NOTIFY_SERVICE) or []
                if nur_fenster and not c.get(CONF_NOTIFY_AFTER):
                    continue
                out += [x if "." in x else f"notify.{x}" for x in (re.split(r"[,;\s]+", roh) if isinstance(roh, str) else roh) if x]
            return out

        L_ = {
            "alarm": lambda: aus("sicherheit", lambda m: m.cfg["notify"]["to"] if m.cfg["notify"].get("alarm") else []),
            "wetter": lambda: aus("wetter", lambda m: m.cfg["notify"]["to"]),
            "fenster": lambda: raeume(True),
            "klima": lambda: raeume(False) + aus("entfeuchter", lambda m: [s for d in m.cfg["devs"] for s in d["ask"]["push"]]),
            "plan": lambda: aus("kern", lambda m: m.hausplan._empfaenger() if m.hausplan.cfg["push"]["an"] else []),  # noqa: SLF001
            "auto": lambda: aus("wallbox", lambda m: m.cfg["notify"]["to"]),
            "akku": lambda: aus("batterie", lambda m: m._an_wen() if m.cfg["melden"]["an"] else []),  # noqa: SLF001
            "tarif": lambda: aus("tarif", lambda m: m._targets()),  # noqa: SLF001
            "geraet": lambda: aus("geraete", lambda m: m._cfg().get("notify")),  # noqa: SLF001
            "muell": lambda: aus("muell", lambda m: m.cfg["push"]["to"]),
            "licht": lambda: aus("licht", lambda m: m.prefs["an"]),
            "wartung": lambda: aus("wartung", lambda m: [m.gar["notify"], *(m.mel["to"] if m.mel["an"] else [])]) + aus("sicherheit", lambda m: m.cfg["notify"]["to"]) + aus("abrechnung", lambda m: m.data["opts"]["notify"]),
            "tipps": lambda: aus("briefing", lambda m: m.cfg["notify"]) + aus("waechter", lambda m: m.cfg["notify"]),
        }
        try:
            return list(dict.fromkeys(L_[art]() if art in L_ else []))
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Meldestelle: Empfänger für %s nicht lesbar", art, exc_info=True)
            return []

    def dienste(self) -> list[str]:
        return sorted(f"notify.{s}" for s in self.hass.services.async_services().get("notify", {}) if s not in ("send_message", "persistent_notification", "notify", "reload"))

    async def einstellen(self, raw: dict[str, Any]) -> None:
        neu = L.sauber({**self.cfg, **raw, "gefragt": True})
        for a in list(neu["wer"]):   # Ausnahmen, die nur das Heutige wiederholen, werden nicht gespeichert
            h = self.heute(a)
            neu["wer"][a] = {s: an for s, an in neu["wer"][a].items() if an != (s in h)}
            if not neu["wer"][a]:
                neu["wer"].pop(a)
        self.cfg = neu
        await self._store.async_save(self._daten())
        await self._takt()
        async_dispatcher_send(self.hass, signal("meldungen"))

    async def ruhe(self, an: bool) -> None:
        """Antwort auf die einmalige Frage."""
        await self.einstellen({"ruhe": {**self.cfg["ruhe"], "an": an}})

    # ---- Oberfläche
    def stand(self) -> dict[str, Any]:
        return {"bereit": self.bereit, "ruhe": self.cfg["ruhe"], "jetzt": L.ruhig(self.cfg, dt_util.now()), "frage": self.bereit and not self.cfg["gefragt"] and bool(self.dienste()), "warten": len(self.warte),
                "verlauf": [{**{k: e[k] for k in ("t", "art", "titel", "text", "st")}, "an": [L.name(s) for s in e["an"]]} for e in reversed(self.verlauf[-80:])],
                "arten": {k: [v[0], v[1]] for k, v in L.ARTEN.items()}}

    def tafel(self) -> dict[str, Any]:
        alle = self.dienste()
        zeilen = []
        for a, (n, sym, sofort) in L.ARTEN.items():
            h = self.heute(a)
            alle += [s for s in h if s not in alle]
            zeilen.append({"id": a, "name": n, "s": sym, "sofort": sofort, "an": L.empfaenger(self.cfg, a, h), "modul": h})
        return {"cfg": self.cfg, "dienste": [{"id": s, "name": L.name(s), "da": self.hass.services.has_service(*s.split(".", 1))} for s in alle], "zeilen": zeilen}
