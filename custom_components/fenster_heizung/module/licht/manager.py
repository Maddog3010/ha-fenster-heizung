"""Modul 18 Licht & Lampen: Hintergrund-Teil des Moduls (ab v0.2 Build 2).

Ab Build 8: Regeln – Bewegung → Licht, Alle weg → Alle aus, Alarm in Modul 11 → Licht an, Abends → Licht an. Die Regeln laufen hier im
Python-Teil (auch ohne offenes Dashboard), schalten nur Lampen, die sie selbst angemacht haben, wieder aus und schreiben ein kurzes
Protokoll (letzte 40 Einträge). Pausieren geht für alle Regeln auf einmal.

Ab Build 18: Eine feste Reihenfolge je Lampe. Alarm schlägt alles, dann Hand und Szene (self.halt, bis der Raum leer ist, ohne Melder bis
zum nächsten Morgen), dann Bewegung und Tür, zuletzt „Abends“. Geht eine Regel aus, übernimmt die nächste, die das Licht noch will (_erbe).

Ab Build 17: Szenen – im Modul angelegt (Zustand je Lampe) oder mit einer Szene oder einem Skript aus Home Assistant verknüpft. Starten und
„Zurück“ darf jeder, ändern nur ein Administrator. Die drei Knöpfe von früher werden beim ersten Start übernommen.

Ab Build 15: Von Hand ausgeschaltetes Licht bleibt aus, bis der Raum leer ist. Der Stand der Regeln (was sie angemacht haben, letzte
Bewegung, Licht vor dem Alarm) übersteht einen Neustart. Nach einem Alarm kommt jede Lampe zurück, wie sie war. „Licht lange an“ wird
hier geprüft und geht über die Meldestelle aufs Handy. Die Nachtzeit ist einstellbar, ohne Angabe gilt die Ruhezeit.

Ab Build 6: „Meine Lampen“ – Liste mit eigenem Namen, Raum (Bereich), Art und „bei Alle aus“, Modus auto/mine, Testen (Blinken) und
der letzte Fehler je Lampe (z. B. Overkiz „No such command“), bis das Schalten wieder klappt.


Bis Build 1 lief das Modul nur im Dashboard. Ab Build 2 merkt sich der Python-Teil:
  * seit wann jede Lampe an ist – auch über einen Neustart von Home Assistant (vorher kam „an seit“ aus last_changed)
  * die Brennstunden je Lampe und Tag (90 Tage)
  * die Ansicht und den Schalter „Optik wie bisher“
und schaltet Räume über eine passende Lichtgruppe, damit alle Lampen gleichzeitig reagieren.
Ausgeblendete Räume und „Licht lange an“ stehen im Layout (layout.li). Beim ersten Start legt das Modul eine Kopie davon in seinem Speicher ab (Umzug ab Build 6).

Speicher: fenster_heizung_addon_licht, Schema 1. Sensoren: sensor.strom_waerme_licht_* (über licht_ent im Kern).
"""
from __future__ import annotations

import asyncio
import logging
import re
import time
from datetime import datetime
from typing import Any

from homeassistant.core import Event, callback
from homeassistant.util import dt as dt_util

from custom_components.fenster_heizung.modul_basis import ModulFehler, FestesModul
from custom_components.fenster_heizung.const import DOMAIN, PANEL_URL
from custom_components.fenster_heizung.melden import empfaenger, senden

from custom_components.fenster_heizung.kern.raeume import raeume, raum_liste

from . import logic as L

_LOGGER = logging.getLogger(__name__)
_ENT = re.compile(r"^light\.[a-z0-9_]+$")
SCHEMA = 1
ON = "on"
EIGEN_S = 30            # so lange gilt eine Änderung als Folge des eigenen Schaltbefehls
ACT_AUS = "fh_li_aus_"  # Knopf „Ausschalten“ in der Meldung


class Modul(FestesModul):
    async def async_setup(self) -> None:
        self.store = self.core.store(SCHEMA)
        d = await self.store.async_load()
        d = d if isinstance(d, dict) else {}
        self.burn = L.Burn(dt_util.DEFAULT_TIME_ZONE, d.get("burn"))
        self.prefs = L.clean_prefs(d.get("prefs"))
        self.legacy = L.clean_legacy(d.get("legacy"))
        self.lamps = L.clean_lamps(d.get("lamps"))
        self.mode = d.get("mode") if d.get("mode") in L.MODES else ""
        self.ignored = L.clean_ignored(d.get("ignored"))
        self.errs: dict[str, dict[str, str]] = {}
        self.started = d.get("started") or dt_util.now().date().isoformat()
        self.rules = L.clean_rules(d.get("rules"))                       # Build 8
        self.rlog: list[dict[str, Any]] = [x for x in d.get("rlog") or [] if isinstance(x, dict)][: L.LOG_MAX]
        self.rpause = float(d.get("rpause") or 0)                         # Regeln pausiert bis (Zeitstempel), 0 = aktiv
        self.rsun: dict[str, dict[str, str]] = d.get("rsun") if isinstance(d.get("rsun"), dict) else {}
        # Laufzeit je Regel: mine (selbst angemacht), hand (von Hand aus), last (Bewegung), prev (Licht vor dem Alarm)
        self._rs: dict[str, dict[str, Any]] = L.clean_rst(d.get("rst"), [r["id"] for r in self.rules])
        for rs in self._rs.values():   # die Wartezeit beginnt neu: Melder sind nach dem Start oft noch nicht da
            rs["last"] = time.time() if rs["mine"] or rs["hand"] else None
        # Hand und Szene je Lampe; bis v0.10 stand „von Hand aus“ bei der Regel
        self.halt: dict[str, dict[str, Any]] = {e: {"w": "hand", "an": False, "t": time.time(), "n": "", "fest": False} for rs in self._rs.values() for e in rs["hand"]} | L.clean_halt(d.get("halt"))
        self.szenen = L.clean_szenen(d["szenen"]) if isinstance(d.get("szenen"), list) else L.szenen_aus_layout(await self._alte_knoepfe())
        self.szlast: dict[str, Any] = d["szlast"] if isinstance(d.get("szlast"), dict) else {}   # zuletzt gestartet: {id, t, prev}
        self._eigen: dict[str, tuple[bool, float]] = {}                   # eigene Schaltbefehle: Lampe → (an, bis wann)
        self.lsent: dict[str, float] = {str(k): float(v) for k, v in (d.get("lsent") or {}).items() if isinstance(v, (int, float))} if isinstance(d.get("lsent"), dict) else {}
        self.long: dict[str, float] = {}
        self._away_since: float | None = None
        self._watch: dict[str, list[str]] = {}
        now = time.time()
        self.burn.resume({e: self._lc(e) for e in self._lamps() if self._is_on(e)}, now)
        self.burn.prune(now)
        for c in ("get", "set", "act"):
            self.core.cmd(c, getattr(self, f"_c_{c}"))
        self.core.on_unload(self.hass.bus.async_listen("state_changed", self._on_state))
        self.core.every(60, self._tick)
        self.core.every(20, self._rules_tick)
        self.core.on_unload(self.hass.bus.async_listen(f"{DOMAIN}_sicherheit", self._on_sf))
        self.core.on_unload(self.hass.bus.async_listen("mobile_app_notification_action", self._on_knopf))
        self.core.every(60, self._lang_tick)
        self._rewatch()
        self.core.provide("licht", self)
        self._save(1)
        self._push()

    async def async_unload(self) -> None:
        self.burn.tick(time.time())
        await self.store.async_save(self._daten())   # sofort: Beim Neuladen liest das Modul den Stand gleich wieder

    def _save(self, delay: float = 10) -> None:
        self.store.async_delay_save(self._daten, delay)

    def _daten(self) -> dict[str, Any]:
        return {"burn": self.burn.dump(), "prefs": self.prefs, "lamps": self.lamps, "mode": self.mode, "ignored": self.ignored, "legacy": self.legacy, "started": self.started,
                "rules": self.rules, "rlog": self.rlog, "rpause": self.rpause, "rsun": self.rsun, "rst": L.dump_rst(self._rs), "lsent": self.lsent,
                "szenen": self.szenen, "szlast": self.szlast, "halt": self.halt}

    def _rt(self, rid: str) -> dict[str, Any]:
        return self._rs.setdefault(rid, {"mine": set(), "hand": set(), "last": None, "prev": {}})

    # ---- Lampen
    def _lamps(self) -> list[str]:
        """Lampen des Moduls: mit „Meine Lampen“ nur die hinzugefügten (auch Gruppen), sonst alle einzelnen Lampen (ohne Lichtgruppen)."""
        st = self.hass.states
        if self.mode == "mine":
            return sorted(x["e"] for x in self.lamps if st.get(x["e"]) is not None)
        return sorted(e for e in st.async_entity_ids("light") if not L.members((st.get(e).attributes if st.get(e) else {})))

    def _groups(self) -> dict[str, list[str]]:
        st = self.hass.states
        out = {}
        for e in st.async_entity_ids("light"):
            s = st.get(e)
            m = L.members(s.attributes) if s else []
            if m:
                out[e] = m
        return out

    def _is_on(self, e: str) -> bool:
        s = self.hass.states.get(e)
        return bool(s and s.state == ON)

    def _lc(self, e: str) -> float | None:
        s = self.hass.states.get(e)
        try:
            return s.last_changed.timestamp() if s else None
        except Exception:  # noqa: BLE001
            return None

    @callback
    def _on_state(self, ev: Event) -> None:
        eid = ev.data.get("entity_id") or ""
        if eid in self._watch or eid.startswith("person."):
            self.hass.async_create_task(self._rules_eval(eid))
        if not eid.startswith("light."):
            return
        new, old = ev.data.get("new_state"), ev.data.get("old_state")
        self._geschaltet(eid, old.state if old else "", new.state if new else "",
                         bool(new and getattr(getattr(new, "context", None), "parent_id", None)))
        if new is not None and L.members(new.attributes):
            return  # Gruppen zählen nicht doppelt
        was, now_on = bool(old and old.state == ON), bool(new and new.state == ON)
        if was == now_on:
            return
        t = time.time()
        if now_on:
            self.burn.start(eid, t)
        else:
            self.burn.stop(eid, t)
            if self.long:   # Hinweis gleich aktualisieren, nicht erst mit dem nächsten Takt
                self._lang_tick()
        self._save()
        self._push()

    @callback
    def _geschaltet(self, eid: str, alt: str, neu: str, auto: bool = False) -> None:
        """Wer hat geschaltet? Hat es nicht das Modul getan, war es eine Hand, ein Wandschalter oder eine fremde Automation (auto):
        Das gilt dann, bis der Raum leer ist. „Nicht erreichbar“ ist kein Ausschalten."""
        if neu not in (ON, "off") or neu == alt:
            return
        t = time.time()
        soll, bis = self._eigen.pop(eid, (None, 0.0))   # gilt für genau eine Änderung
        eigen = soll is (neu == ON) and t <= bis
        for rs in self._rs.values():
            if neu != ON:
                rs["mine"].discard(eid)
                rs.get("ton", {}).pop(eid, None)
        if neu == ON and any(r["on"] and r["t"] == "tone" for r in self.rules):
            self.hass.async_create_task(self._ton(eid))
        if alt not in (ON, "off") or eigen:
            return
        vorher = self.halt.get(eid)
        self.halt[eid] = {"w": "ha" if auto else "hand", "an": neu == ON, "t": t, "n": "", "fest": False}
        if self._frei(eid):   # niemand da: gleich wieder der Automatik überlassen
            del self.halt[eid]
            return
        r = next((r for r in self.rules if r["on"] and r["t"] in ("motion", "door") and eid in self._rule_lamps(r)), None)
        if neu != ON and r and not (vorher and not vorher["an"]):
            self._log(r, f"{'Von einer Automation' if auto else 'Von Hand'} aus: {self._names([eid])} bleibt aus, bis {'die Tür zu ist' if r['t'] == 'door' else 'der Raum leer ist'}")

    def _melder(self, eid: str) -> tuple[bool | None, float | None, float]:
        """Ist beim Licht gerade jemand? (aktiv oder None ohne Melder, zuletzt, Wartezeit) aus den Regeln der Lampe, sonst aus den Meldern im Raum."""
        W = [(e, (r.get("off_min") or (0 if r["t"] == "door" else L.HAND_MIN)) * 60) for r in self.rules if r["on"] and r["t"] in ("motion", "door") and eid in self._rule_lamps(r) for e in r.get("sensors") or []]
        if not W and (raum := self._area(eid)):
            W = [(x.entity_id, L.HAND_MIN * 60) for x in self.hass.states.async_all("binary_sensor") if x.attributes.get("device_class") in ("motion", "occupancy", "presence") and self._area(x.entity_id) == raum]
        W = [(e, w) for e, w in W if not self._weg(e)]
        if not W:
            return None, None, 0
        zuletzt = [x for e, _ in W if (x := self._lc(e)) is not None]
        return any(self._sensor_on(e) for e, _ in W), max(zuletzt) if zuletzt else None, max(w for _, w in W)

    def _frei(self, eid: str) -> bool:
        h = self.halt[eid]
        aktiv, letzte, warte = self._melder(eid)
        return L.halt_frei(h, time.time(), aktiv, letzte, warte, L.naechster_morgen(datetime.fromtimestamp(h["t"], dt_util.DEFAULT_TIME_ZONE), self._nacht()[1]).timestamp())

    def _halt_pruefen(self) -> None:
        for e in [e for e in self.halt if self.hass.states.get(e) is not None and self._frei(e)]:
            del self.halt[e]
            self._save(5)

    def _sperre(self) -> set[str]:
        return {e for e, h in self.halt.items() if not h["an"]}

    @callback
    def _tick(self, _now: Any = None) -> None:
        t = time.time()
        self.burn.tick(t)
        lamps = set(self._lamps())
        self.burn.prune(t, keep=lambda e: e in lamps and self._is_on(e))
        self._save(30)
        self._push()

    def _push(self) -> None:
        f = self.hass.data.get(DOMAIN, {}).get("licht_push")
        if f:
            try:
                f()
            except Exception:  # noqa: BLE001
                _LOGGER.debug("licht_push fehlgeschlagen", exc_info=True)

    # ---- Sensoren (licht_ent im Kern liest das hier)
    def values(self) -> dict[str, Any]:
        t = time.time()
        lamps = self._lamps()
        on = [e for e in lamps if self._is_on(e)]
        st = self.hass.states
        fn = lambda e: (st.get(e).attributes.get("friendly_name") if st.get(e) else None) or e  # noqa: E731
        today = self.burn.today(t)
        h = round(sum(today.values()) / 3600, 2)
        top = sorted(today.items(), key=lambda x: -x[1])[:5]
        lon = min(on, key=lambda e: self.burn.on.get(e, t)) if on else None
        mins = round((t - self.burn.on.get(lon, t)) / 60) if lon else 0
        return {"keys": ["lampen_an", "licht_heute", "laengste_an"], "sensor": {
            "lampen_an": {"name": "Lampen an", "icon": "mdi:lightbulb-group", "value": len(on), "sc": "measurement",
                          "attrs": {"lampen": [fn(e) for e in on], "von": len(lamps)}},
            "licht_heute": {"name": "Licht heute", "icon": "mdi:lightbulb-on-outline", "unit": "h", "value": h, "sc": "measurement",
                            "attrs": {"meiste": [{"lampe": fn(e), "stunden": round(s / 3600, 2)} for e, s in top]}},
            "laengste_an": {"name": "Längste an", "icon": "mdi:timer-outline", "unit": "min", "dc": "duration", "value": mins,
                            "attrs": {"lampe": fn(lon) if lon else None, "seit": dt_util.utc_from_timestamp(self.burn.on[lon]).isoformat() if lon else None}},
        }}

    # ---- Befehle der Seite
    def _floors(self) -> dict[str, str]:
        try:
            from homeassistant.helpers import floor_registry as fr
            return {f.floor_id: f.name for f in fr.async_get(self.hass).async_list_floors()}
        except Exception:  # noqa: BLE001 - ältere Home-Assistant-Versionen ohne Etagen
            return {}

    def _state(self) -> dict[str, Any]:
        t = time.time()
        return {"ver": 2, "on": {e: round(v) for e, v in self.burn.on.items()}, "today": {e: round(s) for e, s in self.burn.today(t).items()},
                "week": self.burn.week(t), "groups": self._groups(), "prefs": self.prefs, "lamps": self.lamps, "mode": self.mode, "ignored": self.ignored, "errs": self.errs, "legacy": bool(self.legacy),
                "areas": raum_liste(self.hass, self.core.areas()), "floors": self._floors(), "since": self.started,
                "rules": self.rules, "rlog": self.rlog, "rpause": self.rpause if self._paused() else 0, "rinfo": self._rinfo(),
                "szenen": self.szenen, "szlast": {"id": self.szlast.get("id") or "", "t": self.szlast.get("t") or 0, "back": bool(self.szlast.get("prev"))},
                "halt": self.halt, "nacht": list(self._nacht()), "ruhe": list(self._ruhe())}

    async def _c_get(self, data: dict[str, Any], admin: bool) -> dict[str, Any]:
        if self.legacy is None and admin:  # Kopie der bisherigen Einstellungen, einmal
            leg = L.clean_legacy(data.get("legacy"))
            if leg is not None:
                self.legacy = leg
                self._save(1)
        return self._state()

    async def _c_set(self, data: dict[str, Any], admin: bool) -> dict[str, Any]:
        if not admin:
            raise ModulFehler("Nur Administratoren können das ändern")
        self.prefs = L.clean_prefs({**self.prefs, **(data.get("prefs") or {})})
        if "lamps" in data:   # Meine Lampen (Build 6): ganze Liste
            self.lamps = L.clean_lamps(data.get("lamps"))
        if data.get("mode") in L.MODES:
            self.mode = data["mode"]
        if "ignored" in data:
            self.ignored = L.clean_ignored(data.get("ignored"))
        if "szenen" in data:   # ganze Liste
            self.szenen = L.clean_szenen(data.get("szenen"))
        if "rules" in data:   # Regeln (Build 8): ganze Liste
            self.rules = L.clean_rules(data.get("rules"))
            ids = {r["id"] for r in self.rules}
            self._rs = {k: v for k, v in self._rs.items() if k in ids}
            self.rsun = {k: v for k, v in self.rsun.items() if k in ids}
            self._rewatch()
        self._save(2)
        return self._state()

    async def _c_act(self, data: dict[str, Any], admin: bool) -> dict[str, Any]:
        """Schalten über die Seite. a = "switch": ids (Lampen), on (bool), optional brightness_pct.
        Passt eine Lichtgruppe genau, wird über sie geschaltet (alle Lampen gleichzeitig, weniger Funkverkehr)."""
        a = data.get("a")
        if a == "test":   # kurz blinken lassen, damit man weiß, welche Lampe welche ist
            e = data.get("e")
            if not (isinstance(e, str) and _ENT.match(e) and self.hass.states.get(e) is not None):
                raise ModulFehler("Lampe nicht gefunden")
            await self._test(e)
            return {"ok": True}
        if a in ("szene", "szene_back"):
            msg = await (self.szene_start(str(data.get("id") or "")) if a == "szene" else self._szene_zurueck())
            return {**self._state(), "msg": msg}
        if a == "aus_lassen":   # „Aus lassen“ bei einer Regel: wie von Hand ausgeschaltet
            rs = self._rs.get(str(data.get("id") or "")) or {}
            ids = [e for e in rs.get("mine") or () if self._is_on(e)]
            if not ids:
                raise ModulFehler("Hier ist nichts mehr an")
            if weg := await self._schalte([(e, False, {}) for e in ids]):
                raise ModulFehler(f"{self._names(weg)} hat nicht reagiert")
            for e in ids:
                self.halt[e] = {"w": "hand", "an": False, "t": time.time(), "n": "", "fest": False}
            rs["mine"].clear()
            self._save(2)
            return self._state()
        if a == "probe":
            if not admin:
                raise ModulFehler("Nur Administratoren können das")
            return await self._probe(data.get("rule"))
        if a in ("rule_test", "rules_pause"):
            if not admin:
                raise ModulFehler("Nur Administratoren können das ändern")
            if a == "rule_test":
                await self._rule_test(str(data.get("id") or ""))
            else:
                mins = int(data.get("min") or 0)
                self.rpause = time.time() + max(0, min(7 * 1440, mins)) * 60 if mins > 0 else 0
                self._save(1)
            return self._state()
        if a != "switch":
            raise ModulFehler("Unbekannte Aktion")
        lamps = set(self._lamps())
        ids = [e for e in data.get("ids") or [] if isinstance(e, str) and _ENT.match(e) and e in lamps][:200]
        if not ids:
            raise ModulFehler("Keine Lampe gewählt")
        target = L.plan_switch(ids, self._groups())
        svc = "turn_on" if data.get("on") else "turn_off"
        sd: dict[str, Any] = {"entity_id": target}
        if svc == "turn_on" and data.get("brightness_pct") is not None:
            try:
                sd["brightness_pct"] = max(1, min(100, int(data["brightness_pct"])))
            except (TypeError, ValueError):
                pass
        try:  # warten, damit ein Fehler der Integration (z. B. „No such command“) auf der Seite ankommt
            await self.hass.services.async_call("light", svc, sd, blocking=True)
        except Exception as err:  # noqa: BLE001
            msg = str(err)[:160]
            for e in ids:   # Fehler an der Lampe merken, bis es wieder klappt
                self.errs[e] = {"t": dt_util.now().isoformat(), "msg": msg, "svc": svc}
            raise ModulFehler(f"Integration meldet: {msg}"[:200]) from err
        for e in ids:
            self.errs.pop(e, None)
        return {"via": target}

    async def _test(self, e: str) -> None:
        """Blinken: mit flash, wenn die Lampe es kann, sonst zweimal kurz umschalten und den alten Zustand wiederherstellen."""
        st = self.hass.states.get(e)
        was_on = bool(st and st.state == ON)
        try:
            await self.hass.services.async_call("light", "turn_on", {"entity_id": e, "flash": "short"}, blocking=True)
            return
        except Exception:  # noqa: BLE001 - flash wird nicht überall unterstützt
            pass
        try:
            for _ in range(2):
                await self.hass.services.async_call("light", "turn_off" if was_on else "turn_on", {"entity_id": e}, blocking=True)
                await asyncio.sleep(0.6)
                await self.hass.services.async_call("light", "turn_on" if was_on else "turn_off", {"entity_id": e}, blocking=True)
                await asyncio.sleep(0.6)
            self.errs.pop(e, None)
        except Exception as err:  # noqa: BLE001
            self.errs[e] = {"t": dt_util.now().isoformat(), "msg": str(err)[:160], "svc": "test"}
            raise ModulFehler(f"Integration meldet: {str(err)[:160]}") from err

    # ---- Szenen
    async def _alte_knoepfe(self) -> dict[str, Any]:
        try:
            from custom_components.fenster_heizung.api import _layout
            sc = ((await _layout(self.hass)).get("li") or {}).get("scenes")
        except Exception:  # noqa: BLE001
            sc = None
        return sc or (self.legacy or {}).get("scenes") or {}

    async def _schalte(self, teile: list[tuple[str, bool, dict[str, Any]]]) -> list[str]:
        """Viele Lampen auf einmal, jede Gruppe gleicher Ziele in einem Aufruf. Gibt die Lampen zurück, bei denen es nicht ging."""
        G = self._groups()
        for e, an, d in teile:
            self._eigen[e] = (an, time.time() + EIGEN_S + (d.get("transition") or 0))

        async def eins(an: bool, d: dict[str, Any], ids: list[str]) -> list[str]:
            async def ruf(ziel: list[str]) -> str:
                try:
                    await self.hass.services.async_call("light", "turn_on" if an else "turn_off", {"entity_id": ziel, **d}, blocking=True)
                    return ""
                except Exception as err:  # noqa: BLE001
                    return str(err)[:160] or "keine Antwort"
            if not await ruf(L.plan_switch(ids, G)):
                for e in ids:
                    self.errs.pop(e, None)
                return []
            schlecht = []   # einzeln: Eine Lampe, die nicht antwortet, hält die anderen nicht auf
            for e in ids:
                if msg := await ruf([e]):
                    self.errs[e] = {"t": dt_util.now().isoformat(), "msg": msg, "svc": "szene"}
                    schlecht.append(e)
            return schlecht
        return [e for r in await asyncio.gather(*(eins(*x) for x in L.buendeln(teile))) for e in r]

    async def szene_start(self, sid: str) -> str:
        z = next((x for x in self.szenen if x["id"] == sid), None)
        if z is None:
            raise ModulFehler("Diese Szene gibt es nicht mehr")
        st = self.hass.states
        if z["ha"]:
            s = st.get(z["ha"])
            if s is None:
                raise ModulFehler(f"„{z['n']}“: {z['ha']} gibt es in Home Assistant nicht mehr")
            ids = [e for e in L.members(s.attributes) if e.startswith("light.")]   # ein Skript sagt nicht, was es schaltet
        else:
            ids = [x["e"] for x in z["s"]]
        da = [e for e in ids if st.get(e) is not None and not self._weg(e)]
        prev = {e: L.merken(st.get(e).state, st.get(e).attributes) for e in da}
        if self.szlast.get("id") == sid and self.szlast.get("prev") and time.time() - float(self.szlast.get("t") or 0) < 60:
            prev = self.szlast["prev"]   # zweimal getippt: „Zurück“ meint weiter das Licht davor
        if z["ha"]:
            try:
                await self.hass.services.async_call(z["ha"].split(".")[0], "turn_on", {"entity_id": z["ha"]}, blocking=False)
            except Exception as err:  # noqa: BLE001
                raise ModulFehler(f"„{z['n']}“ ließ sich nicht starten: {str(err)[:120]}") from err
            weg: list[str] = []
        else:
            if not da:
                raise ModulFehler(f"„{z['n']}“: Keine Lampe ist erreichbar")
            weg = [e for e in ids if e not in da]
            weg += await self._schalte([(x["e"], x["an"], L.szene_daten(x, st.get(x["e"]).attributes, z["fade"])) for x in z["s"] if x["e"] in da])
            if len(weg) >= len(ids):
                raise ModulFehler(f"„{z['n']}“: Keine Lampe hat reagiert")
        for x in z["s"]:   # die Szene gilt jetzt: Regeln schalten hier nichts um, bis der Raum leer ist
            if x["e"] in da and x["e"] not in weg:
                self.halt[x["e"]] = {"w": "szene", "an": x["an"], "t": time.time(), "n": z["n"], "fest": bool(x.get("kel") or x.get("rgb"))}
                for rs in self._rs.values():
                    rs["mine"].discard(x["e"])
        self.szlast = {"id": sid, "t": round(time.time()), "prev": prev}
        self._save(2)
        return f"{z['n']} läuft" + (f", {self._names(weg)} nicht erreichbar" if weg else "")

    async def _szene_zurueck(self) -> str:
        prev = self.szlast.get("prev") or {}
        if not prev:
            raise ModulFehler("Es gibt nichts zurückzustellen")
        weg = await self._schalte([(e, bool(p.get("an")), {k: v for k, v in p.items() if k != "an"}) for e, p in prev.items() if self.hass.states.get(e) is not None and not self._weg(e)])
        for e, p in prev.items():
            self.halt[e] = {"w": "hand", "an": bool(p.get("an")), "t": time.time(), "n": "", "fest": False}
        self.szlast = {}
        self._save(2)
        return "Das Licht ist wie vorher" + (f", {self._names(weg)} nicht erreichbar" if weg else "")

    # ---- Regeln (Build 8)
    def _rewatch(self) -> None:
        w: dict[str, list[str]] = {}
        for r in self.rules:
            for e in (r.get("sensors") or []) + ([r["lux"]] if r.get("lux") else []):
                w.setdefault(e, []).append(r["id"])
        self._watch = w

    def _rule_lamps(self, r: dict[str, Any]) -> list[str]:
        """Lampen einer Regel: ausgewählte, sonst alle Lampen im Raum, bei Alarm ohne Auswahl alle Lampen."""
        lamps = self._lamps()
        if r.get("lamps"):
            return [e for e in r["lamps"] if self.hass.states.get(e) is not None]
        if r.get("room"):
            return [e for e in lamps if self._area(e) == r["room"]]
        return lamps if r["t"] in ("alarm", "away", "tone") else []

    def _area(self, e: str) -> str:
        c = next((x for x in self.lamps if x["e"] == e), None) if self.mode == "mine" else None
        if c and c.get("room"):
            return c["room"]
        r = raeume(self.hass)
        if r is not None and r.von(e):   # next2 N9: gemeinsame Raumliste
            return r.schluessel(r.von(e))
        try:
            from homeassistant.helpers import device_registry as dr, entity_registry as er
            ent = er.async_get(self.hass).async_get(e)
            if ent is None:
                return ""
            if ent.area_id:
                return ent.area_id
            dev = dr.async_get(self.hass).async_get(ent.device_id) if ent.device_id else None
            return (dev.area_id if dev else "") or ""
        except Exception:  # noqa: BLE001
            return ""

    # ---- Nachtzeit
    def _ruhe(self) -> tuple[str, str]:
        """Ruhezeit der Mitteilungen (auch wenn sie dort aus ist, passen die Uhrzeiten)."""
        try:
            q = self.hass.data[DOMAIN]["kern"].meldungen.cfg["ruhe"]
            return q["von"], q["bis"]
        except Exception:  # noqa: BLE001 - ohne Meldestelle gilt die feste Vorgabe
            return L.NIGHT

    def _ruhig(self) -> bool:
        """Gerade Ruhezeit? Dann wartet der Hinweis hier: Ist das Licht am Morgen längst aus, soll auch keine Meldung mehr kommen."""
        try:
            from custom_components.fenster_heizung.kern.meldung_logic import ruhig
            return ruhig(self.hass.data[DOMAIN]["kern"].meldungen.cfg, dt_util.now())
        except Exception:  # noqa: BLE001
            return False

    def _nacht(self) -> tuple[str, str]:
        n = self.prefs["nacht"]
        return (n["von"], n["bis"]) if n["von"] else self._ruhe()

    # ---- „Licht lange an“: Prüfung und Meldung
    async def _lang(self) -> dict[str, float]:
        """Räume mit vergessenem Licht, in denen gerade niemand ist. Merkt sich, welche schon gemeldet sind."""
        try:
            from custom_components.fenster_heizung.api import _layout
            li = L.clean_legacy((await _layout(self.hass)).get("li") or {}) or {}
        except Exception:  # noqa: BLE001
            li = self.legacy or {}
        rooms: dict[str, list[str]] = {}
        for e in self._lamps():
            rooms.setdefault(self._area(e) or "_", []).append(e)
        ohne = {x["e"] for x in self.lamps if not x["alloff"]}                                                    # soll bei „Alle aus“ an bleiben
        ohne |= {e for r in self.rules if r["on"] and r["t"] == "sun" for e in (self._rs.get(r["id"]) or {}).get("mine") or ()}   # Abendlicht
        alle = L.lange_an(rooms, self.burn.on, time.time(), li.get("hours", 2), li.get("hidden", ()), ohne)
        self.lsent = {k: v for k, v in self.lsent.items() if k in alle}
        da = self._belegt()
        return {k: v for k, v in alle.items() if k not in da}

    def _belegt(self) -> set[str]:
        out = set()
        for s in self.hass.states.async_all("binary_sensor"):
            if s.state == ON and s.attributes.get("device_class") in ("motion", "occupancy", "presence"):
                out.add(self._area(s.entity_id))
        return out - {""}

    def _rname(self, k: str) -> str:
        return next((a["name"] for a in raum_liste(self.hass, self.core.areas()) if a.get("id") == k), "") if k != "_" else ""

    @callback
    def _lang_tick(self, _now: Any = None) -> None:
        self.hass.async_create_task(self._lang_pruefen())

    async def _lang_pruefen(self) -> None:
        self.long = await self._lang()
        for k in [k for k in self.long if k in self.prefs["aus"]]:
            seit, ids, vor = self.long.pop(k), [e for e in self._lamps() if (self._area(e) or "_") == k and self._is_on(e)], {}
            vor = {e: L.merken(ON, self.hass.states.get(e).attributes) for e in ids}
            if await self._raum_aus(k, True):
                raum = self._rname(k) or "Lampe ohne Raum"
                self._log({"id": "", "n": "Vergessenes Licht", "t": "lang"}, f"{raum}: seit {L.dauer(time.time() - seit)} an, niemand da → aus")
                self._proto(f"lang:{k}", f"{raum}: Licht ausgeschaltet", "Vergessen", "Warum ging das Licht aus?", f"Es brannte seit {L.dauer(time.time() - seit)}, und niemand war im Raum.", "Schaltet das Licht wieder an.", vor)
        if self._ruhig():
            return
        for k, seit in self.long.items():
            if k in self.lsent:
                continue
            self.lsent[k] = seit
            self._save(5)
            raum, d = self._rname(k), {"tag": f"fh_li_{k}", "url": f"/{PANEL_URL}?modul=li", "clickAction": f"/{PANEL_URL}?modul=li",
                                       "actions": [{"action": f"{ACT_AUS}{k}", "title": "Ausschalten"}]}
            txt = f"Seit {L.dauer(time.time() - seit)} an, und niemand ist im Raum." if k in self._mit_melder() else f"Seit {L.dauer(time.time() - seit)} an."
            for svc in empfaenger(self.hass, "licht", self.prefs["an"]):
                try:
                    await senden(self.hass, svc, {"title": f"{raum or 'Lampe ohne Raum'}: Licht brennt noch", "message": txt, "data": d}, "licht")
                except Exception as err:  # noqa: BLE001 - ein fehlender Dienst darf nichts blockieren
                    _LOGGER.warning("Modul 18: Meldung über %s nicht möglich: %s", svc, err)

    def _mit_melder(self) -> set[str]:
        return {self._area(s.entity_id) for s in self.hass.states.async_all("binary_sensor") if s.attributes.get("device_class") in ("motion", "occupancy", "presence")} - {""}

    @callback
    def _on_knopf(self, ev: Event) -> None:
        a = str(ev.data.get("action") or "")
        if a.startswith(ACT_AUS):
            self.hass.async_create_task(self._raum_aus(a[len(ACT_AUS):]))

    async def _raum_aus(self, k: str, eigen: bool = False) -> bool:
        """Alle Lampen eines Raums aus. eigen = das Modul entscheidet, sonst hat jemand in der Meldung getippt."""
        halten = {x["e"] for x in self.lamps if not x["alloff"]}
        if eigen:   # Abendlicht brennt mit Absicht
            halten |= {e for r in self.rules if r["on"] and r["t"] == "sun" for e in (self._rs.get(r["id"]) or {}).get("mine") or ()}
        ids = [e for e in self._lamps() if (self._area(e) or "_") == k and self._is_on(e) and e not in halten]
        if not ids:
            return False
        weg = await self._schalte([(e, False, {}) for e in ids])
        for e in ids:
            self.halt.pop(e, None)
            if not eigen and e not in weg:
                self.halt[e] = {"w": "hand", "an": False, "t": time.time(), "n": "", "fest": False}
        return len(weg) < len(ids)

    def _paused(self) -> bool:
        return self.rpause > time.time()

    def _log(self, r: dict[str, Any], txt: str) -> None:
        self.rlog = ([{"t": dt_util.now().isoformat(), "id": r["id"], "n": r.get("n") or "", "rt": r["t"], "txt": txt[:140]}] + self.rlog)[: L.LOG_MAX]
        self._save(5)

    async def _rule_switch(self, r: dict[str, Any], ids: list[str], on: bool, bri: int | None = None) -> bool:
        if not ids:
            return False
        G = self._groups()
        sd: dict[str, Any] = {"entity_id": L.plan_switch(ids, G)}
        if on and bri:
            sd["brightness_pct"] = bri
        bis = time.time() + EIGEN_S
        for e in {*ids, *sd["entity_id"], *(m for g in (*ids, *sd["entity_id"]) for m in G.get(g, ()))}:
            self._eigen[e] = (on, bis)
        try:
            await self.hass.services.async_call("light", "turn_on" if on else "turn_off", sd, blocking=True)
        except Exception as err:  # noqa: BLE001
            for e in ids:
                self.errs[e] = {"t": dt_util.now().isoformat(), "msg": str(err)[:160], "svc": "regel"}
            self._log(r, f"Schalten hat nicht geklappt: {str(err)[:90]}")
            return False
        return True

    def _names(self, ids: list[str]) -> str:
        st = self.hass.states
        nm = [next((x["n"] for x in self.lamps if x["e"] == e and x["n"]), None) or (st.get(e).attributes.get("friendly_name") if st.get(e) else None) or e for e in ids]
        return ", ".join(nm[:3]) + (f" und {len(nm) - 3} weitere" if len(nm) > 3 else "")

    def _sensor_on(self, e: str) -> bool:
        s = self.hass.states.get(e)
        return bool(s and s.state == ON)

    def _weg(self, e: str) -> bool:
        s = self.hass.states.get(e)
        return s is None or s.state in ("unavailable", "unknown")

    def _lux(self, e: str) -> float | None:
        s = self.hass.states.get(e) if e else None
        try:
            return float(s.state) if s else None
        except (TypeError, ValueError):
            return None

    def _dunkel(self, r: dict[str, Any]) -> bool:
        sun = self.hass.states.get("sun.sun")
        return L.is_dark(sun.state if sun else None, self._lux(r.get("lux") or ""), r.get("lux_max", 30))

    def _erbe(self, e: str, ohne: str) -> str:
        """Welche andere Regel will diese Lampe gerade anhaben? Erst Bewegung und Tür, dann „Abends“. So geht das Licht nicht aus und gleich wieder an."""
        if e in self._sperre():
            return ""
        for r in self.rules:
            if r["on"] and r["id"] != ohne and r["t"] in ("motion", "door") and e in self._rule_lamps(r) and (r.get("cond") != "dark" or self._dunkel(r)) and any(self._sensor_on(x) for x in r.get("sensors") or []):
                return r["id"]
        for r in self.rules:
            d = self.rsun.get(r["id"]) or {}
            if r["on"] and r["id"] != ohne and r["t"] == "sun" and d.get("on") and d.get("off") != d["on"] and e in self._rule_lamps(r):
                return r["id"]
        return ""

    async def _aus(self, r: dict[str, Any], ids: list[str], txt: str) -> None:
        """Eine Regel ist fertig: Was eine andere noch braucht, geht an sie über, der Rest geht aus."""
        rs, rest = self._rt(r["id"]), []
        for e in ids:
            if k := self._erbe(e, r["id"]):
                self._rt(k)["mine"].add(e)
                self._rt(k)["last"] = self._rt(k)["last"] or time.time()
                rs["mine"].discard(e)
            else:
                rest.append(e)
        if not rest or await self._rule_switch(r, rest, False):
            rs["mine"].difference_update(ids)
            if rest:
                self._log(r, f"{txt} → aus: {self._names(rest)}")

    async def _rules_eval(self, eid: str | None = None) -> None:
        self._halt_pruefen()
        if self._paused():
            return
        now, now_dt = time.time(), dt_util.now()
        if eid is None:
            await self._ton()
        for r in self.rules:
            if not r["on"]:
                continue
            rs = self._rt(r["id"])
            if r["t"] in ("motion", "door") and (eid is None or eid in (r.get("sensors") or []) or eid == r.get("lux")):
                tuer = r["t"] == "door"
                motion = any(self._sensor_on(e) for e in r.get("sensors") or [])
                if motion:
                    rs["last"] = now
                lamps = self._rule_lamps(r)
                st = {e: self._is_on(e) for e in lamps if not self._weg(e)}   # was nicht erreichbar ist, wird nicht dauernd neu geschaltet
                if tuer:
                    step = L.tuer_step({**r, "lamps": lamps}, now, motion, rs["last"], self._dunkel(r), st, rs["mine"], self._sperre(), L.is_night(now_dt, *self._nacht()))
                else:
                    step = L.motion_step({**r, "lamps": lamps}, now, now_dt, motion, rs["last"], self._dunkel(r), st, rs["mine"], self._sperre(), self._nacht())
                if step and step[0] == "forget" and any(self._weg(e) for e in rs["mine"]):
                    step = None   # Lampe gerade nicht erreichbar (zum Beispiel kurz nach dem Start): später noch einmal
                if step and step[0] == "on" and await self._rule_switch(r, step[1], True, step[2]):
                    rs["mine"].update(step[1])
                    self._log(r, f"{'Tür auf' if tuer else 'Bewegung'} → an: {self._names(step[1])}" + (f" ({step[2]} %)" if step[2] else ""))
                elif step and step[0] == "off":
                    await self._aus(r, step[1], "Tür zu" if tuer else f"Keine Bewegung seit {r['off_min']} Min.")
                elif step and step[0] == "forget":
                    rs["mine"].clear()
            elif r["t"] == "away" and (eid is None or eid.startswith("person.")):
                persons = [s for s in self.hass.states.async_all("person")]
                home = sum(1 for s in persons if s.state == "home")
                if home or not persons:
                    self._away_since, rs["fired"] = None, False
                elif self._away_since is None:
                    self._away_since = now
                if L.away_step(r, home, len(persons), self._away_since, now, bool(rs.get("fired"))):
                    rs["fired"] = True
                    alloff = {x["e"]: x["alloff"] for x in self.lamps}
                    ids = [e for e in self._rule_lamps(r) if self._is_on(e) and alloff.get(e, True)]
                    prev = {e: L.merken(ON, self.hass.states.get(e).attributes) for e in ids}
                    if ids and await self._rule_switch(r, ids, False):
                        for e in ids:
                            self.halt.pop(e, None)
                        self._log(r, f"Alle weg → aus: {self._names(ids)}")
                        self._proto("weg", "Licht ausgeschaltet", "Alle weg", "Warum ging das Licht aus?", f"Seit {r.get('delay_min') or 0} Min. ist niemand zu Hause. Aus gingen {self._names(ids)}.", "Schaltet diese Lampen wieder an.", prev)
                    elif not ids:
                        self._log(r, "Alle weg – es war schon alles aus")
            elif r["t"] == "sun" and eid is None:
                done = self.rsun.setdefault(r["id"], {})
                ss, sr = self._sun_events(now_dt)
                act = L.sun_step(r, now_dt, ss, sr, done)
                lamps = self._rule_lamps(r)
                if act == "on" and r.get("zeit") == "weihnachten" and not L.weihnachtszeit(now_dt.date()):
                    act = None
                if act == "on":
                    done["on"] = now_dt.date().isoformat()
                    sperre = self._sperre()
                    ids = [e for e in lamps if not self._is_on(e) and not self._weg(e) and e not in sperre]
                    if ids and await self._rule_switch(r, ids, True):
                        rs["mine"].update(ids)
                        self._log(r, f"Sonnenuntergang → an: {self._names(ids)}")
                        self._proto(f"abend:{r['id']}", "Abendlicht an", self._names(ids), "Warum ist das Licht an?", f"Zum Sonnenuntergang gehen an: {self._names(ids)}." + (f" Aus geht es um {r['off']} Uhr." if ":" in (r.get("off") or "") else ""), "Schaltet diese Lampen aus.", {e: {} for e in ids})
                    self._save(2)
                elif act == "off":
                    done["off"] = done.get("on", "")
                    ids = [e for e in lamps if self._is_on(e) and e in rs["mine"]]   # von Hand oder per Szene Angemachtes bleibt an
                    await self._aus(r, ids, "Feierabend fürs Licht")
                    rs["mine"].clear()
                    self._save(2)

    async def _ton(self, nur: str | None = None) -> None:
        """Weißton nach Tageszeit: nur Lampen, die an sind und weiß leuchten. Wer den Ton selbst verstellt, behält ihn, bis die Lampe aus war."""
        R = [r for r in self.rules if r["on"] and r["t"] == "tone"]
        if not R or self._paused():
            return
        now, jetzt = time.time(), dt_util.now()
        auf, unter = self._sonne(jetzt.date())
        teile = []
        for r in R:
            ton = self._rt(r["id"]).setdefault("ton", {})
            soll0 = L.weisston(jetzt, auf, unter, self._nacht(), r["tag"], r["abend"])
            for e in self._rule_lamps(r):
                s = self.hass.states.get(e)
                a = s.attributes if s else {}
                if (nur and e != nur) or not s or s.state != ON or "color_temp" not in (a.get("supported_color_modes") or []) or a.get("color_mode") in ("hs", "xy", "rgb", "rgbw", "rgbww") or (self.halt.get(e) or {}).get("fest"):
                    continue
                ist, soll = a.get("color_temp_kelvin"), max(int(a.get("min_color_temp_kelvin") or 1000), min(int(a.get("max_color_temp_kelvin") or 12000), soll0))
                k, t = ton.get(e, (0, 0.0))
                if k < 0 or (k and ist and abs(ist - k) > 150 and now - t > 90):
                    ton[e] = (-1, now)   # von Hand verstellt
                    continue
                if abs(soll - (k or ist or 0)) < 75:
                    continue
                ton[e] = (soll, now)
                teile.append((e, True, {"color_temp_kelvin": soll, **({"transition": 2 if nur else 15} if int(a.get("supported_features") or 0) & 32 else {})}))
        if teile:
            await self._schalte(teile)

    def _sonne(self, tag: Any) -> tuple[Any, Any]:
        try:
            from homeassistant.helpers.sun import get_astral_event_date
            a, u = (get_astral_event_date(self.hass, x, tag) for x in ("sunrise", "sunset"))
            return (dt_util.as_local(a) if a else None, dt_util.as_local(u) if u else None)
        except Exception:  # noqa: BLE001
            return (None, None)

    async def _probe(self, raw: Any) -> dict[str, Any]:
        """„So wäre gestern gelaufen“: die Regel gegen den echten Verlauf ihrer Melder gerechnet."""
        r = next(iter(L.clean_rules([raw])), None)
        if r is None or r["t"] not in ("motion", "door") or not r.get("sensors"):
            return {"probe": None}
        from datetime import timedelta
        ende = dt_util.now().replace(hour=0, minute=0, second=0, microsecond=0)
        ab = ende - timedelta(days=1)
        Z: list[tuple[float, float]] = []
        da = False
        try:
            from homeassistant.components.recorder import get_instance, history
            for e in r["sensors"]:
                H = await get_instance(self.hass).async_add_executor_job(lambda e=e: history.state_changes_during_period(self.hass, ab, ende, e, no_attributes=True, include_start_time_state=True))
                S = list((H or {}).get(e) or [])
                da = da or bool(S)
                for i, x in enumerate(S):
                    if x.state == ON:
                        Z.append((max(ab.timestamp(), x.last_changed.timestamp()), S[i + 1].last_changed.timestamp() if i + 1 < len(S) else ende.timestamp()))
        except Exception:  # noqa: BLE001 - ohne Verlauf gibt es einfach keine Vorschau
            _LOGGER.debug("Modul 18: Verlauf nicht lesbar", exc_info=True)
        if not da:
            return {"probe": None}
        auf, unter = self._sonne(ab.date())
        dunkel = [(ab.timestamp(), auf.timestamp()), (unter.timestamp(), ende.timestamp())] if r["cond"] == "dark" and auf and unter else None
        n, sek = L.probe(Z, r["off_min"], dunkel, ende.timestamp())
        return {"probe": {"n": n, "s": round(sek), "melder": len(Z), "nie": r["t"] == "motion" and not r["off_min"], "lux": bool(r.get("lux"))}}

    # ---- Protokoll des Hauses: nur, was selten ist und überrascht. Bewegung und Tür stehen in der Ansicht „Automatik“.
    def _proto(self, g: str, titel: str, unter: str, frage: str, satz: str, rueck: str, vor: dict[str, dict[str, Any]]) -> None:
        try:
            from custom_components.fenster_heizung.kern.protokoll import protokoll, rueckweg
            rueckweg(self.hass, "li", self._proto_zurueck, self._proto_auto)
            protokoll(self.hass, "li", g.split(":")[0], titel, unter, g=g, frage=frage, satz=satz, rueck=rueck, bis=time.time() + 6 * 3600, daten={"vor": vor})
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Modul 18: Protokoll nicht geschrieben", exc_info=True)

    async def _proto_zurueck(self, e: dict[str, Any]) -> tuple[str, float | None]:
        vor = {x: p for x, p in ((e.get("daten") or {}).get("vor") or {}).items() if not self._weg(x)}
        weg = await self._schalte([(x, bool(p.get("an")), {k: v for k, v in p.items() if k != "an"}) for x, p in vor.items()])
        for x, p in vor.items():
            self.halt[x] = {"w": "hand", "an": bool(p.get("an")), "t": time.time(), "n": "", "fest": False}
            for rs in self._rs.values():
                rs["mine"].discard(x)
        self._save(2)
        return ("Licht ist wieder wie vorher" + (f", {self._names(weg)} hat nicht reagiert" if weg else ""), None)

    async def _proto_auto(self, e: dict[str, Any]) -> str:
        for x in (e.get("daten") or {}).get("vor") or {}:
            self.halt.pop(x, None)
        return "Die Automatik gilt wieder"

    def _sun_events(self, now_dt: Any) -> tuple[Any, Any]:
        try:
            from datetime import timedelta
            from homeassistant.helpers.sun import get_astral_event_date
            ss = get_astral_event_date(self.hass, "sunset", now_dt.date())
            sr = get_astral_event_date(self.hass, "sunrise", now_dt.date() + timedelta(days=1))
            return (dt_util.as_local(ss) if ss else None, dt_util.as_local(sr) if sr else None)
        except Exception:  # noqa: BLE001
            return (None, None)

    @callback
    def _rules_tick(self, _now: Any = None) -> None:
        if self.rules:
            self.hass.async_create_task(self._rules_eval(None))

    @callback
    def _on_sf(self, ev: Event) -> None:
        art = ev.data.get("art")
        if art in ("alarm", "ende"):   # schlägt alles, auch eine Pause der Automatik
            self.hass.async_create_task(self._rules_alarm(art, ev.data))

    async def _rules_alarm(self, art: str, data: dict[str, Any]) -> None:
        for r in self.rules:
            if r["t"] != "alarm" or not (r["on"] or art == "ende"):
                continue
            rs = self._rt(r["id"])
            st = self.hass.states
            if art == "alarm":
                ids = self._rule_lamps(r)   # alle auf volle Helligkeit; vorher merken, wie sie waren
                for e in ids:
                    if e not in rs["prev"] and not self._weg(e):   # beim zweiten Melder gilt weiter der Stand vor dem ersten
                        rs["prev"][e] = L.merken(st.get(e).state, st.get(e).attributes)
                self._save(0)
                if await self._rule_switch(r, ids, True, 100):
                    self._log(r, f"Alarm ({data.get('name') or 'Melder'}) → {len(ids)} Lampen auf 100 %")
            elif rs["prev"]:
                prev, rs["prev"] = rs["prev"], {}
                if r.get("off_end"):
                    aus, an = L.nach_alarm(prev, {e: (st.get(e).state, st.get(e).attributes) for e in prev if st.get(e) is not None})
                    ok = await self._rule_switch(r, aus, False) if aus else True
                    for e, d in an:
                        try:
                            await self.hass.services.async_call("light", "turn_on", {"entity_id": e, **d}, blocking=True)
                        except Exception as err:  # noqa: BLE001
                            ok = False
                            self.errs[e] = {"t": dt_util.now().isoformat(), "msg": str(err)[:160], "svc": "regel"}
                    if ok:
                        self._log(r, f"Alarm vorbei → wie vorher: {len(aus)} aus, {len(an)} zurückgestellt")
                self._save(2)

    def _rinfo(self) -> dict[str, Any]:
        out = {}
        persons = self.hass.states.async_all("person")
        for r in self.rules:
            rs = self._rs.get(r["id"]) or {}
            lamps = self._rule_lamps(r)
            out[r["id"]] = {"lamps": lamps, "mine": sorted(rs.get("mine") or []), "hand": sorted(e for e in lamps if e in self._sperre()) if r["t"] in ("motion", "door") else [], "last": rs.get("last"),
                            "warn": ("Keine Bewegungsmelder gewählt" if r["t"] == "motion" and not r.get("sensors") else
                                     "Keine Tür gewählt" if r["t"] == "door" and not r.get("sensors") else
                                     "Keine Lampe kann den Weißton ändern" if r["t"] == "tone" and lamps and not any("color_temp" in (self.hass.states.get(e).attributes.get("supported_color_modes") or []) for e in lamps if self.hass.states.get(e)) else
                                     "Keine Lampen" if not lamps else
                                     "Keine Personen in Home Assistant" if r["t"] == "away" and not persons else
                                     "Modul 11 ist aus" if r["t"] == "alarm" and self.hass.data.get(DOMAIN, {}).get("sicherheit") is None else "")}
        return out

    async def _rule_test(self, rid: str) -> None:
        r = next((x for x in self.rules if x["id"] == rid), None)
        if r is None:
            raise ModulFehler("Regel nicht gefunden")
        lamps = self._rule_lamps(r)
        if not lamps:
            raise ModulFehler("Die Regel hat keine Lampen")
        if r["t"] == "tone":
            self._rt(rid)["ton"] = {}
            await self._ton()
            self._log(r, "Test → Weißton gesetzt")
            return
        on = r["t"] != "away"
        ids = [e for e in lamps if self._is_on(e) != on]
        if ids and await self._rule_switch(r, ids, on, 100 if r["t"] == "alarm" else (r.get("bri") or None)):
            if on:
                self._rt(r["id"])["mine"].update(ids)
                self._rt(r["id"])["last"] = time.time()
            self._log(r, f"Test → {'an' if on else 'aus'}: {self._names(ids)}")

    def summary(self) -> dict[str, Any]:
        lamps = self._lamps()
        n = sum(1 for e in lamps if self._is_on(e))
        t = time.time()
        hints = [{"i": "lamp", "t": f"{self._rname(k) or 'Lampe ohne Raum'}: Licht brennt noch", "s": f"seit {L.dauer(t - v)} an", "c": "wa"} for k, v in sorted(self.long.items(), key=lambda x: x[1])][:3]
        return {"info": f"{len(lamps)} Lampen", "hints": hints, "tile": {"sub": f"{n} von {len(lamps)} an" if lamps else "Keine Lampen", "c": "wa" if n else ""}}
