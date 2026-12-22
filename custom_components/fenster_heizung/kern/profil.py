"""next2 N8 – Kern-Dienst „Haus-Profile“: Normal, Sparen, Urlaub, Gäste. Regeln in profil_logic.py."""
from __future__ import annotations

import logging
import time
from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from ..const import DOMAIN
from . import profil_logic as P
from .abo_logic import signal
from .protokoll import protokoll, rueckweg
from .protokoll_logic import grund

_LOGGER = logging.getLogger(__name__)
KAL_S = 1800
STICHWORT = "urlaub"


class ProfilDienst:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = Store(hass, 1, f"{DOMAIN}_profil")
        self.d = P.clean({})
        self._unsub: Any = None
        self._zuletzt: str | None = None   # zuletzt an die Module gemeldetes Profil
        self._kal_ts = 0.0

    async def async_start(self) -> None:
        self.d = P.clean(await self._store.async_load())
        self._unsub = async_track_time_interval(self.hass, self._tick, timedelta(seconds=60))

    def async_stop(self) -> None:
        if self._unsub:
            self._unsub()
            self._unsub = None

    def _mgr(self, k: str) -> Any:
        return self.hass.data.get(DOMAIN, {}).get(k)

    def anmelden(self) -> None:
        rueckweg(self.hass, "hp", self._zurueck, self._automatik)

    # ---- Fragen der Module (dürfen nie stören)
    def jetzt(self) -> str:
        """Welches Profil gilt? Urlaub (Anwesenheit) geht vor."""
        pr = self._mgr("presence")
        if pr is not None and pr.effective() == "vacation":
            return "urlaub"
        if self.d["aktiv"] and self.d["bis"] is not None and time.time() >= self.d["bis"]:
            return ""
        return self.d["aktiv"]

    def _letzter(self) -> date | None:
        try:
            return date.fromisoformat(self._mgr("presence").data["to"])
        except (AttributeError, KeyError, TypeError, ValueError):
            return None

    def ww(self, cfg: dict[str, Any]) -> dict[str, Any]:
        p = self.jetzt()
        return P.ww(cfg, p, dt_util.now().date(), self._letzter()) if p else cfg

    def ev(self, cfg: dict[str, Any], gast: bool) -> dict[str, Any]:
        return P.ev(cfg, self.jetzt(), gast)

    def heiz_delta(self) -> float:
        return P.heiz_delta(self.jetzt())

    def gast_wie(self, rid: str) -> Any:
        """Gästezimmer: Regler des Raums, dessen Plan gerade gelten soll (sonst None)."""
        if self.d["gast"] != rid or not self.d["wie"] or self.d["wie"] == rid or self.jetzt() != "gaeste":
            return None
        e = self.hass.config_entries.async_get_entry(self.d["wie"])
        return getattr(e, "runtime_data", None) if e is not None else None

    def alarm_an(self, to: list[str]) -> list[str]:
        """Im Urlaub gehen Alarme an alle Handys mit der Home-Assistant-App."""
        if self.jetzt() != "urlaub":
            return to
        return list(dict.fromkeys([*to, *(f"notify.{s}" for s in self.hass.services.async_services().get("notify", {}) if s.startswith("mobile_app_"))]))

    # ---- Oberfläche
    def sponsor(self) -> bool:
        k = self._mgr("kern")
        return bool(k and k.stufe()[1])

    def snapshot(self) -> dict[str, Any]:
        pr = self._mgr("presence")
        d = pr.data if pr is not None else {}
        geplant = bool(d.get("mode") == "vacation" and self.jetzt() != "urlaub")
        return {**{k: self.d[k] for k in ("von", "bis", "wer", "gast", "wie", "auto", "selbst")}, "aktiv": self.jetzt(), "urlaub": {"geplant": geplant, "from": d.get("from"), "to": d.get("to")} if d.get("mode") == "vacation" else None,
                "sponsor": self.sponsor(), "raeume": [{"id": e.entry_id, "name": e.title} for e in self.hass.config_entries.async_entries(DOMAIN)],
                "zeilen": {p: P.zeilen(p, float(d.get("temp") or 16)) for p in P.PROFILE}}

    async def async_set(self, raw: dict[str, Any], wer: str = "", selbst: bool = False, still: bool = False) -> dict[str, Any]:
        """Profil wählen (profil, tage, von, bis) oder Einstellungen dazu ändern (gast, wie, auto)."""
        neu = dict(self.d)
        if "auto" in raw:
            neu["auto"] = {**neu["auto"], **(raw["auto"] if isinstance(raw["auto"], dict) and self.sponsor() else {})}
        for k in ("gast", "wie"):
            if k in raw:
                neu[k] = raw[k]
        if "profil" in raw:
            p, pr = raw["profil"], self._mgr("presence")
            if p == "urlaub":
                a, b = date.fromisoformat(str(raw.get("von"))), date.fromisoformat(str(raw.get("bis")))
                if b < a or b < dt_util.now().date():
                    raise ValueError("Das Ende muss nach dem Beginn liegen und darf nicht vorbei sein.")
                await pr.async_set({"mode": "vacation", "from": a.isoformat(), "to": b.isoformat()}, origin="automation" if selbst else "manual")
            else:
                if p not in ("", "sparen", "gaeste"):
                    raise ValueError("Dieses Profil gibt es nicht.")
                if pr is not None and pr.data["mode"] == "vacation" and not selbst:   # anderes Profil gewählt: Urlaub ist zu Ende
                    await pr.async_set({"mode": "home"})
                tage = raw.get("tage")
                neu.update(aktiv=p, von=time.time() if p else None, bis=time.time() + min(max(int(tage), 1), P.MAX_TAGE) * 86400 if p and tage else None, wer=wer, selbst=selbst)
        self.d = P.clean(neu)
        await self._store.async_save(self.d)
        await self._melden(still, wer)
        return self.snapshot()

    async def _melden(self, still: bool = False, wer: str = "") -> None:
        """Profil hat gewechselt: Module rechnen neu, das Protokoll bekommt einen Eintrag."""
        p, alt = self.jetzt(), self._zuletzt
        async_dispatcher_send(self.hass, signal("profil"))
        if p == alt:
            return
        self._zuletzt = p
        if alt is None:
            return   # Start: nichts Neues
        for e in self.hass.config_entries.async_entries(DOMAIN):
            c = getattr(e, "runtime_data", None)
            if c is not None:
                await c.async_general_changed()
        if self._mgr("wasser") is not None:   # Wechsel durch das Profil: kein eigener Eintrag, nichts mehr festhalten
            self._mgr("wasser")._prot_soll, self._mgr("wasser").state["halten"] = None, None
        for k in ("wasser", "wallbox"):
            if self._mgr(k) is not None:
                await self._mgr(k)._tick(None)
        if still:
            return
        if p == "urlaub" or (alt == "urlaub" and not p):
            return   # steht schon als Absenkung der Heizung im Protokoll
        zu = {"g": "profil", "daten": {"vorher": alt if alt != "urlaub" else "", "war_bis": None}}
        if p:
            bis = f"bis {datetime.fromtimestamp(self.d['bis'], dt_util.now().tzinfo):%d.%m., %H:%M} Uhr" if self.d["bis"] else "bis zum Ausschalten"
            protokoll(self.hass, "hp", "an", f"Profil „{P.NAMEN[p]}“ eingeschaltet", "Alle sind weg" if self.d["selbst"] else f"von {wer or 'Hand'}, {bis}", frage=f"Warum gilt „{P.NAMEN[p]}“?",
                      satz="Alle sind weg, deshalb spart das Haus." if self.d["selbst"] else "Jemand hat das Profil gewählt. Danach gelten wieder deine normalen Einstellungen.",
                      gruende=[grund(z["n"], "", z["t"]) for z in P.zeilen(p, 16)], rueck="Es gelten sofort wieder deine normalen Einstellungen.", **zu)
        else:
            protokoll(self.hass, "hp", "aus", f"Profil „{P.NAMEN[alt]}“ beendet", "Wieder normal", frage="Warum ist das Profil zu Ende?", satz="Es gelten wieder deine normalen Einstellungen.", gruende=[], **zu)

    async def _zurueck(self, _e: dict[str, Any]) -> tuple[str, float | None]:
        await self.async_set({"profil": ""}, still=True)
        return "Es gelten wieder deine normalen Einstellungen", time.time()   # kein „Wieder automatisch“: das Profil lässt sich neu wählen

    async def _automatik(self, _e: dict[str, Any]) -> str:
        return "Es gelten deine normalen Einstellungen"

    # ---- Takt: Ablauf und Automatik (Sponsor)
    async def _tick(self, _now: Any = None) -> None:
        try:
            if self.d["aktiv"] and self.d["bis"] is not None and time.time() >= self.d["bis"]:
                await self.async_set({"profil": ""})
            pr = self._mgr("presence")
            if pr is not None and self.sponsor():
                weg = pr.effective() == "away"
                if self.d["auto"]["weg"] and weg and not self.d["aktiv"]:
                    p = getattr(self._mgr("kern"), "protokoll", None)
                    e = p.p.juengster("hp", "profil") if p is not None else None
                    zurueckgenommen = bool(e and e["a"] == "an" and e.get("weg") and e["weg"]["t"] >= _seit(pr.data.get("since")))
                    if not zurueckgenommen:   # in dieser Abwesenheit schon zurückgenommen: nicht gleich wieder einschalten
                        await self.async_set({"profil": "sparen"}, selbst=True)
                elif self.d["selbst"] and self.d["aktiv"] and not weg:
                    await self.async_set({"profil": ""})
                if self.d["auto"]["kal"] and time.time() - self._kal_ts > KAL_S:
                    self._kal_ts = time.time()
                    await self._kalender(pr)
            await self._melden()
        except Exception:  # noqa: BLE001 - der Takt darf nie abbrechen
            _LOGGER.exception("Haus-Profile: Takt fehlgeschlagen")

    async def _kalender(self, pr: Any) -> None:
        """Termin mit „Urlaub“ im Titel: Urlaub unter Anwesenheit planen, sobald er höchstens zwei Tage entfernt ist."""
        kal, now = self.d["auto"]["kal"], dt_util.now()
        res = await self.hass.services.async_call("calendar", "get_events", {"entity_id": kal, "start_date_time": now.isoformat(), "end_date_time": (now + timedelta(days=2)).isoformat()}, blocking=True, return_response=True)
        for ev in ((res or {}).get(kal) or {}).get("events") or []:
            if STICHWORT not in str(ev.get("summary") or "").lower():
                continue
            a, b = str(ev["start"])[:10], str(ev["end"])[:10]
            if len(str(ev["end"])) == 10:   # ganztägig: das Ende ist der Tag danach
                b = (date.fromisoformat(b) - timedelta(days=1)).isoformat()
            if self.d["kal_bis"] == b or date.fromisoformat(b) < now.date():
                return   # schon übernommen: Wer den Urlaub von Hand beendet, bekommt ihn nicht gleich wieder
            self.d["kal_bis"] = b
            await self.async_set({"profil": "urlaub", "von": a, "bis": b}, selbst=True)
            return


def _seit(iso: Any) -> float:
    try:
        return datetime.fromisoformat(str(iso)).timestamp()
    except ValueError:
        return 0.0
