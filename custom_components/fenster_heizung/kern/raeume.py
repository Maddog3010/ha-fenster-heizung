"""next2 N9 – Kern-Dienst „Räume“: die eine Raumliste für alle Module. Regeln in raeume_logic.py.

Lesen:      raeume(hass).liste(), .von(entität), .entitaeten(raum), .name(raum), .raum_heizung(eintrag)
Karten:     jedes Modul bietet `raum.karte` an: fn(raum, entitäten) → {"modul", "titel", "symbol", "zeilen": [...]} oder None (Regel R14)
Home Assistant bleibt unberührt: Bereiche werden gelesen, nie geändert. Räume mit Thermostat oder Fensterkontakt haben einen Eintrag
in Modul 1; alle anderen stehen nur hier. Gelöschte Räume liegen 30 Tage im Papierkorb, ihr Eintrag in Modul 1 ist so lange abgeschaltet.
"""
from __future__ import annotations

import html
import json
import logging
import pathlib
import secrets
import time
from datetime import timedelta
from typing import Any

from homeassistant.config_entries import SIGNAL_CONFIG_ENTRY_CHANGED, ConfigEntryDisabler, ConfigEntryState
from homeassistant.const import CONF_NAME, EVENT_STATE_CHANGED
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect, async_dispatcher_send
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from ..backup import SafeStore
from ..const import CONF_THERMOSTATS, CONF_WINDOWS, DOMAIN
from . import raeume_logic as R, riss_logic
from .abo_logic import signal
from .raum_karten import anmelden

_LOGGER = logging.getLogger(__name__)
FENSTER = ("window", "door", "opening", "garage_door")
BEWEGUNG = ("motion", "occupancy", "presence")
MELDER = ("smoke", "gas", "carbon_monoxide", "moisture", "safety", "heat", "tamper")
AUS = ("unavailable", "unknown", "", None)
EIGEN = "strom_waerme_"   # eigene Sensoren zählen nie als Fühler eines Raums


class RaumFehler(ValueError):
    """Eingabe passt nicht (Text für den Nutzer)."""


def _num(v: Any) -> float | None:
    try:
        return float(v) if v not in AUS else None
    except (TypeError, ValueError):
        return None


class RaumDienst:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_raeume")
        self.d = R.sauber({})
        self.bereit = False
        self._idx: dict[str, str] | None = None
        self._ber: dict[str, dict[str, Any]] = {}
        self._unsubs: list[Any] = []
        self._hoerer: list[Any] = []
        self._beob: set[str] = set()
        self._still = False   # während „Raum anlegen“ und „Löschen“ kein Abgleich dazwischen

    # ---- Start und Umzug
    async def async_start(self) -> None:
        roh = await self._store.async_load()
        self.d = R.sauber(roh)
        self.bereit = True
        kern = self.hass.data.get(DOMAIN, {}).get("kern")
        if kern is not None:
            anmelden(self.hass, self, kern.register)
        bus = self.hass.bus
        for ev in ("area_registry_updated", "entity_registry_updated", "device_registry_updated", "floor_registry_updated"):
            self._unsubs.append(bus.async_listen(ev, self._frisch))
        self._unsubs.append(bus.async_listen(EVENT_STATE_CHANGED, self._zustand))
        self._unsubs.append(async_dispatcher_connect(self.hass, SIGNAL_CONFIG_ENTRY_CHANGED, self._eintrag))
        self._unsubs.append(async_track_time_interval(self.hass, self._taeglich, timedelta(hours=6)))
        if not self.d["umzug"]:
            await self._umziehen()
        if not self.d["rissda"]:
            await self._risse()
        self.abgleich()

    def async_stop(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs = []

    async def _umziehen(self) -> None:
        """Einmal: Modul 1, früherer Grundriss und Bereiche zusammenführen. Der alte Speicher bleibt liegen (Rückkehr zur alten Version)."""
        alt = await self._alter_plan()
        plan = alt.get("plan") if isinstance(alt.get("plan"), dict) else {}
        bereiche, ent_b = self._bereiche(), self._ent_bereich()
        etagen, praeume = self._aus_plan(plan, alt, bereiche)
        if not etagen:
            etagen = self._etagen_ha()
        m1 = []
        for e in self._eintraege():
            c = {**e.data, **e.options}
            ents = [*(c.get(CONF_THERMOSTATS) or []), *(c.get(CONF_WINDOWS) or [])]
            zaehl: dict[str, int] = {}
            for x in ents:
                if ent_b.get(x):
                    zaehl[ent_b[x]] = zaehl.get(ent_b[x], 0) + 1
            b = max(zaehl, key=zaehl.get) if zaehl else next((k for k, v in bereiche.items() if R.norm(v["name"]) == R.norm(e.title)), "")
            m1.append({"id": e.entry_id, "name": e.title, "bereich": b, "m2": R._zahl(c.get("room_area"), 0.5, 1000)})
        neu = R.umzug(m1, praeume, etagen, bereiche)
        self.d = R.sauber({**self.d, **neu, "umzug": dt_util.now().isoformat(timespec="seconds"), "sensoren": (alt.get("meta") or {}).get("ent") == "1",
                          "anteil": plan.get("bk") if plan.get("bk") in (25, 50) else 0})
        await self._messraeume()
        if plan.get("items"):
            self._idx = None
            zu = self._zu_aus_plan(plan)
            self.d = R.sauber({**self.d, "zu": {**self.d["zu"], **zu}, "notfall": self._notfall_aus_plan(plan, alt)})
            try:
                self.d["sicherung"] = await self.hass.async_add_executor_job(self._sichern, plan)
            except OSError:
                _LOGGER.warning("Räume: Der frühere Plan konnte nicht als Datei gesichert werden", exc_info=True)
        await self._store.async_save(self.d)

    async def _risse(self) -> None:
        """Einmal: die Umrisse aus dem früheren Grundriss an die Räume übernehmen (gleiche Raum-ID). Eigene Zeichnungen bleiben."""
        plan = (await self._alter_plan()).get("plan")
        if isinstance(plan, dict):
            for r in self.d["raeume"]:
                if r["riss"] is None:
                    try:
                        r["riss"] = riss_logic.aus_plan(plan, r["id"])
                    except Exception:  # noqa: BLE001 - ein unlesbarer Raum hält den Start nicht auf
                        _LOGGER.warning("Räume: Grundriss von %s nicht lesbar", r["name"], exc_info=True)
        self.d["rissda"] = True
        await self._store.async_save(self.d)

    async def _messraeume(self) -> None:
        """Messräume aus Modul 1 (nur Temperatur und Feuchte) werden Räume ohne Heizung."""
        lay = await Store(self.hass, 1, f"{DOMAIN}_layout").async_load()
        for m in (lay or {}).get("mess") or [] if isinstance(lay, dict) else []:
            n, mid = str(m.get("name") or "").strip(), str(m.get("id") or "")
            if not n or not mid:
                continue
            r = next((x for x in self.d["raeume"] if R.norm(x["name"]) == R.norm(n)), None)
            if r is None:
                r = R.raum_sauber({"id": mid, "name": n, "bild": "aussen" if m.get("loc") == "out" else None})
                if r is None:
                    continue
                self.d["raeume"].append(r)
            self.d["zu"].update({m[k]: r["id"] for k in ("temp", "hum") if m.get(k)})
        self.d = R.sauber(self.d)

    async def _alter_plan(self) -> dict[str, Any]:
        """Speicher des früheren Moduls 0, sonst der Plan, der bis 2026.11 in Modul 11 lag. Wird nur gelesen."""
        for name in ("grundriss", "sicherheit_plan", "sicherheit"):
            try:
                d = await Store(self.hass, 1, f"{DOMAIN}_{name}").async_load()
            except Exception:  # noqa: BLE001 - nicht lesbar heißt: ohne Plan umziehen
                _LOGGER.warning("Räume: Speicher %s nicht lesbar", name, exc_info=True)
                continue
            if isinstance(d, dict) and name == "sicherheit":
                d = {"plan": (d.get("cfg") or {}).get("plan")}
            if isinstance(d, dict) and isinstance(d.get("plan"), dict) and d["plan"].get("items"):
                return d
        return {}

    def _aus_plan(self, plan: dict[str, Any], alt: dict[str, Any], bereiche: dict[str, dict[str, Any]]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
        import math  # noqa: PLC0415

        items = [i for i in plan.get("items") or [] if isinstance(i, dict)]
        sc = float(plan.get("scale") or 40) or 40.0
        zu_b, zu_m = alt.get("rooms") or {}, alt.get("m1") or {}
        nord = float(plan.get("north") or 0)
        rooms = [i for i in items if i.get("t") == "r" and not i.get("ds") and str(i.get("n") or "").strip()]
        benutzt = {r.get("fl") for r in rooms}
        fl = [f for f in plan.get("floors") or [] if isinstance(f, dict) and f.get("id") in benutzt]
        art = {"keller": -1, "k": -1, "ug": -1, "eg": 0, "og": 1, "dg": 3, "dach": 3}
        et = [{"id": f["id"], "name": {"EG": "Erdgeschoss", "OG": "Obergeschoss", "KG": "Keller", "UG": "Keller", "DG": "Dachgeschoss"}.get(str(f.get("n")), str(f.get("n") or "Etage")),
               "stufe": art.get(str(f.get("n") or "").lower(), art.get(str(f.get("k") or ""), n))} for n, f in enumerate(fl)]
        out = []
        for r in rooms:
            b = zu_b.get(r["id"])
            if not b:
                b = next((k for k, v in bereiche.items() if R.norm(v["name"]) == R.norm(r["n"])), "")
            mx, my = float(r.get("x") or 0) + float(r.get("w") or 0) / 2, float(r.get("y") or 0) + float(r.get("h") or 0) / 2
            ri: dict[str, float] = {}
            fm: list[float] = []
            for w in items:
                if w.get("t") != "f" or w.get("fl") != r.get("fl"):
                    continue
                dx, dy = float(w.get("x") or 0) + float(w.get("w") or 0) / 2 - mx, float(w.get("y") or 0) + float(w.get("h") or 0) / 2 - my
                bw, bh = float(r.get("w") or 1) / 2, float(r.get("h") or 1) / 2
                if abs(dx) > bw + 12 or abs(dy) > bh + 12:
                    continue
                v = (math.copysign(1, dx), 0) if abs(dx) / bw >= abs(dy) / bh else (0, math.copysign(1, dy))   # an welcher Wand?
                grad = (math.degrees(math.atan2(v[0], -v[1])) - nord) % 360
                k = R.RICHTUNGEN[1:][int(((grad + 22.5) % 360) // 45)]
                ri[k] = ri.get(k, 0) + float(w.get("b") or 90)
                fm.append(float(w.get("b") or 90) * float(w.get("hh") or 120) / 10000)
            out.append({"id": str(r["id"]), "name": str(r["n"]).strip(), "etage": str(r.get("fl") or ""), "m2": R.flaeche(r, sc), "wm2": R.wohnflaeche(r, sc), "fm2": round(sum(fm), 2), "hoehe": r.get("hh") or 0,
                        "richtung": max(ri, key=ri.get) if ri else "", "bereich": "" if b == "-" else (b if b in bereiche else ""), "m1": "" if zu_m.get(r["id"]) == "-" else zu_m.get(r["id"]) or ""})
        ids = {e.entry_id for e in self._eintraege()}
        for p in out:
            if p["m1"] not in ids:
                p["m1"] = ""
        return et, out

    def _zu_aus_plan(self, plan: dict[str, Any]) -> dict[str, str]:
        """Was im früheren Plan in einem Raum stand, gehört in diesen Raum – auch wenn der Bereich in Home Assistant anders ist."""
        ids = {r["id"] for r in self.d["raeume"]}
        idx = self.idx()
        out = {}
        for i in plan.get("items") or []:
            e = i.get("e") if isinstance(i, dict) else None
            if not e or i.get("t") == "r":
                continue
            r = R.plan_raum(plan, i)
            if r in ids and idx.get(e) != r:
                out[e] = r
        return out

    @staticmethod
    def _notfall_aus_plan(plan: dict[str, Any], alt: dict[str, Any]) -> dict[str, str]:
        art = {"haupthahn_w": "Wasser", "haupthahn_g": "Gas", "sicherung": "Strom"}
        ab, treff = [], ""
        for i in plan.get("items") or []:
            if not isinstance(i, dict) or i.get("t") != "h":
                continue
            n = str(i.get("tx") or i.get("n") or "").strip()
            if i.get("hk") in art:
                ab.append(f"{art[i['hk']]}: {n or R.plan_raum(plan, i, True) or 'vorhanden'}")
            elif i.get("hk") == "sammelpunkt":
                treff = n
        return {"absperren": ", ".join(ab), "treffpunkt": treff}

    def _sichern(self, plan: dict[str, Any]) -> str:
        o = pathlib.Path(self.hass.config.path("strom_waerme_sicherung"))
        o.mkdir(exist_ok=True)
        n = f"grundriss-{dt_util.now():%Y-%m-%d}"
        (o / f"{n}.json").write_text(json.dumps(plan, ensure_ascii=False), encoding="utf-8")
        (o / f"{n}.svg").write_text(R.plan_svg(plan, html.escape), encoding="utf-8")
        return n

    # ---- Quellen in Home Assistant (nur lesen)
    def _eintraege(self) -> list[Any]:
        return [e for e in self.hass.config_entries.async_entries(DOMAIN) if e.disabled_by is None]

    def _etagen_ha(self) -> list[dict[str, Any]]:
        try:
            from homeassistant.helpers import floor_registry as fr  # noqa: PLC0415

            F = list(fr.async_get(self.hass).async_list_floors())
        except Exception:  # noqa: BLE001 - ältere Fassungen kennen keine Etagen
            F = []
        return [{"id": f.floor_id, "name": f.name, "stufe": f.level if f.level is not None else n} for n, f in enumerate(F)]

    def _bereiche(self) -> dict[str, dict[str, Any]]:
        from homeassistant.helpers import area_registry as ar  # noqa: PLC0415

        return {a.id: {"name": a.name, "etage": getattr(a, "floor_id", None) or ""} for a in ar.async_get(self.hass).async_list_areas()}

    def _ent_bereich(self) -> dict[str, str]:
        from homeassistant.helpers import device_registry as dr, entity_registry as er  # noqa: PLC0415

        devs = dr.async_get(self.hass)
        out: dict[str, str] = {}
        for e in er.async_get(self.hass).entities.values():
            if e.disabled_by:
                continue
            a = e.area_id or ((d.area_id if (d := devs.async_get(e.device_id)) else None) if e.device_id else None)
            if a:
                out[e.entity_id] = a
        return out

    def _m1_ents(self) -> dict[str, str]:
        out = {}
        for e in self._eintraege():
            c = {**e.data, **e.options}
            for k in (CONF_THERMOSTATS, CONF_WINDOWS):
                out.update({x: e.entry_id for x in c.get(k) or []})
            for k in ("humidity_sensor", "room_temp_sensor", "htr_entity"):
                if isinstance(c.get(k), str) and c[k]:
                    out[c[k]] = e.entry_id
        return out

    @callback
    def _eintrag(self, _art: Any, e: Any) -> None:
        """Ein Raum in Modul 1 ist dazugekommen, umbenannt oder entfernt worden – egal, von wo aus."""
        if getattr(e, "domain", "") == DOMAIN and not self._still:
            self.abgleich()

    @callback
    def _frisch(self, *_a: Any) -> None:
        self._idx = None
        self._melden()

    @callback
    def _zustand(self, ev: Any) -> None:
        if self._beob and ev.data.get("entity_id") in self._beob:
            async_dispatcher_send(self.hass, signal("raeume"))

    def _melden(self) -> None:
        async_dispatcher_send(self.hass, signal("raeume"))
        for f in list(self._hoerer):
            f()

    def listen(self, cb: Any) -> Any:
        """Meldet Änderungen der Raumliste (nicht der Werte)."""
        self._hoerer.append(cb)
        return lambda: self._hoerer.remove(cb) if cb in self._hoerer else None

    async def _sp(self) -> None:
        self.d = R.sauber(self.d)
        self._idx = None
        await self._store.async_save(self.d)
        self._melden()

    @callback
    def abgleich(self) -> None:
        """Räume, die woanders entstanden sind (Integration hinzufügen, Assistent), nachtragen; Namen folgen Modul 1."""
        if not self.bereit or not self.d["umzug"]:
            return
        E = {e.entry_id: e for e in self._eintraege()}
        weg = {w["raum"]["heizung"] for w in self.d["weg"]}
        da, neu = set(), False
        for r in self.d["raeume"]:
            if r["heizung"] and r["heizung"] not in E and self.hass.config_entries.async_get_entry(r["heizung"]) is None:
                r["heizung"], neu = "", True
            elif r["heizung"] in E:
                da.add(r["heizung"])
                if r["name"] != E[r["heizung"]].title[:40]:
                    r["name"], neu = E[r["heizung"]].title[:40], True
        eb, ber = None, None
        for eid, e in E.items():
            if eid in da or eid in weg:
                continue
            if eb is None:
                eb, ber = self._ent_bereich(), self._bereiche()
            c = {**e.data, **e.options}
            b = next((eb[x] for x in [*(c.get(CONF_THERMOSTATS) or []), *(c.get(CONF_WINDOWS) or [])] if eb.get(x)), "")
            frei = next((r for r in self.d["raeume"] if not r["heizung"] and (b and r["bereich"] == b or R.norm(r["name"]) == R.norm(e.title))), None)
            if frei is not None:
                frei["heizung"], frei["name"] = eid, e.title[:40]
            else:
                et = {x["id"] for x in self.d["etagen"]}
                self.d["raeume"].append({"id": f"r_{eid}"[:40], "name": e.title[:40], "bereich": b, "heizung": eid, "etage": ber.get(b, {}).get("etage", "") if ber.get(b, {}).get("etage") in et else "",
                                         "m2": c.get("room_area") or 0})
            neu = True
        if neu:
            self.d = R.sauber(self.d)
            self._store.async_delay_save(lambda: self.d, 2)
        self._idx = None
        self._melden()

    async def _taeglich(self, _now: Any = None) -> None:
        """Papierkorb nach 30 Tagen leeren."""
        grenze = time.time() - R.TAGE_WEG * 86400
        alt = [w for w in self.d["weg"] if w["t"] < grenze]
        if not alt:
            return
        self.d["weg"] = [w for w in self.d["weg"] if w["t"] >= grenze]
        await self._sp()
        for w in alt:
            e = self.hass.config_entries.async_get_entry(w["raum"]["heizung"]) if w["raum"]["heizung"] else None
            if e is not None and e.domain == DOMAIN and e.disabled_by is not None:
                await self.hass.config_entries.async_remove(e.entry_id)

    # ---- Fragen der Module
    def liste(self) -> list[dict[str, Any]]:
        return self.d["raeume"]

    def raum(self, rid: str) -> dict[str, Any] | None:
        return next((r for r in self.d["raeume"] if r["id"] == rid), None)

    def raum_heizung(self, eintrag: str) -> dict[str, Any] | None:
        return next((r for r in self.d["raeume"] if eintrag and r["heizung"] == eintrag), None)

    def idx(self) -> dict[str, str]:
        if self._idx is None:
            eb = self._ent_bereich()
            li = self.hass.data.get(DOMAIN, {}).get("licht")
            if li is not None and getattr(li, "mode", "") == "mine":   # Raum aus „Meine Lampen“ (Modul 18) hat Vorrang vor dem Bereich
                eb.update({x["e"]: x["room"] for x in li.lamps if x.get("room")})
            self._idx = R.index(self.d, self._m1_ents(), eb)
        return self._idx

    def von(self, ent: str) -> str:
        """Raum-ID einer Entität, leer wenn keiner."""
        return self.idx().get(ent, "")

    def name(self, rid: str) -> str:
        return (self.raum(rid) or {}).get("name", "")

    def schluessel(self, rid: str) -> str:
        """Module, die bisher mit Bereichen gerechnet haben (18, 21), nutzen den Bereich des Raums, sonst seine ID. So bleiben ihre Einstellungen gültig."""
        r = self.raum(rid)
        return (r["bereich"] or r["id"]) if r else ""

    def name_von(self, ent: str) -> str:
        return self.name(self.von(ent))

    def entitaeten(self, rid: str) -> list[str]:
        return [e for e, r in self.idx().items() if r == rid]

    # ---- Werte
    def werte(self, r: dict[str, Any], ents: list[str]) -> dict[str, Any]:
        S = self.hass.states
        t, h, co2, soll, offen, lampen, an, bew, alarm, seit = [], [], [], [], [], 0, 0, False, "", None
        heizt = False
        for e in ents:
            st = S.get(e)
            if st is None or st.state in AUS and not e.startswith("climate."):
                continue
            dom, a = e.split(".")[0], st.attributes
            dc = a.get("device_class")
            if EIGEN in e:
                continue
            if dom == "climate":
                if (x := _num(a.get("current_temperature"))) is not None:
                    t.append((1, x))
                if st.state not in ("off", *AUS) and (x := _num(a.get("temperature"))) is not None:
                    soll.append(x)
                heizt = heizt or a.get("hvac_action") == "heating"
            elif dom == "sensor" and dc in ("temperature", "humidity", "carbon_dioxide") and (x := _num(st.state)) is not None:
                if dc == "temperature" and -20 < x < 50 and a.get("unit_of_measurement") in ("°C", None):
                    t.append((0, x))
                elif dc == "humidity":
                    h.append(x)
                elif dc == "carbon_dioxide":
                    co2.append(x)
            elif dom == "light":
                lampen += 1
                an += st.state == "on"
            elif dom == "binary_sensor" and st.state == "on":
                if dc in FENSTER:
                    offen.append(e)
                    seit = min(seit, st.last_changed) if seit else st.last_changed
                elif dc in BEWEGUNG:
                    bew = True
        c = self._regler(r)
        fuehler = c.sensor_temp() if c is not None and hasattr(c, "sensor_temp") else None
        best = [x for k, x in t if k == 0] or [x for _, x in t]
        T = _num(fuehler) if fuehler is not None else round(sum(best) / len(best), 1) if best else None
        pausiert = bool(c is not None and c.active)
        if pausiert and c is not None:   # während der Pause steht das Thermostat auf Frostschutz: gewünscht ist, was vorher galt
            v = [_num((x or {}).get("temperature")) for x in c._saved.values() if isinstance(x, dict)]
            soll = [x for x in v if x is not None] or soll
        sf = self.hass.data.get(DOMAIN, {}).get("sicherheit")
        if sf is not None and sf.active():
            for e, v in sf.st.items():
                if v.get("a") and e in ents:
                    alarm = sf._name(e)
        f = round(sum(h) / len(h)) if h else None
        w = {"t": T, "soll": max(soll) if soll else None, "feuchte": f, "co2": round(sum(co2) / len(co2)) if co2 else None, "offen": offen,
             "seit": seit.timestamp() if seit else None, "seit_min": int((dt_util.utcnow() - seit).total_seconds() // 60) if seit else 0, "heizt": heizt,
             "pausiert": pausiert, "lampen": lampen, "an": an, "belegt": bew, "alarm": alarm}
        w["note"] = None if r["bild"] == "aussen" or not r["heizung"] else R.note(T, w["soll"], f, w["co2"])   # ohne Heizung keine Note (Entscheidung 29)
        return w

    def _regler(self, r: dict[str, Any]) -> Any:
        e = self.hass.config_entries.async_get_entry(r["heizung"]) if r["heizung"] else None
        return getattr(e, "runtime_data", None) if e is not None and e.state is ConfigEntryState.LOADED else None

    async def stand(self) -> dict[str, Any]:
        """Übersicht für die Seite „Räume“, „Heute“, Tablet und Suche (Abo „raeume“)."""
        idx, je = self.idx(), {}
        for e, r in idx.items():
            je.setdefault(r, []).append(e)
        self._beob = {e for e in idx if e.split(".")[0] in ("climate", "light", "binary_sensor") or e.startswith("sensor.") and EIGEN not in e
                      and (s := self.hass.states.get(e)) is not None and s.attributes.get("device_class") in ("temperature", "humidity", "carbon_dioxide")}
        out = []
        for r in self.d["raeume"]:
            w = self.werte(r, je.get(r["id"], []))
            w.pop("seit_min")
            out.append({**r, "ents": sorted(e for e in je.get(r["id"], [])), "w": w, "lage": R.lage(r["name"], {**w, "seit_min": int((time.time() - w["seit"]) // 60) if w["seit"] else 0})})
        hn = R.haus_note([(x["w"]["note"], x["m2"]) for x in out])
        return {"raeume": out, "etagen": self.d["etagen"], "note": hn, "fragen": [{k: f.get(k) for k in ("id", "art", "raum", "a", "b")} for f in self.d["fragen"]],
                "weg": [{"id": w["raum"]["id"], "name": w["raum"]["name"], "t": w["t"], "wer": w["wer"]} for w in self.d["weg"]], "umzug": bool(self.d["umzug"]),
                "sicherung": self.d["sicherung"], "sensoren": self.d["sensoren"]}

    def _relevant(self) -> dict[str, str]:
        """Geräte, die ein Modul nutzt und die in einen Raum gehören: Entität → Art."""
        out: dict[str, str] = {}
        for s in self.hass.states.async_all(["climate", "binary_sensor", "light", "sensor", "media_player"]):
            e, dc = s.entity_id, s.attributes.get("device_class")
            if EIGEN in e:
                continue
            dom = e.split(".")[0]
            art = {"climate": "thermostat", "light": "lampe", "media_player": "musik"}.get(dom) or (
                "fenster" if dc in FENSTER else "bewegung" if dc in BEWEGUNG else "melder" if dc in MELDER else "" if dom == "binary_sensor" else
                "fuehler" if dc in ("temperature", "humidity", "carbon_dioxide") else "")
            if art:
                out[e] = art
        S = self.hass.data.get(DOMAIN, {})
        try:
            for g in S["geraete"]._cfg()["devices"]:
                if g.get("ent"):
                    out[g["ent"]] = "geraet"
        except (KeyError, AttributeError, TypeError):
            pass
        for v in self.hass.states.async_all("vacuum"):
            out[v.entity_id] = "sauger"
        return out

    async def anlegen_daten(self) -> dict[str, Any]:
        """Für „Raum anlegen“ und „Raum einstellen“: Bereiche ohne Raum und alle zuordenbaren Geräte."""
        rel, eb, idx, ber = self._relevant(), self._ent_bereich(), self.idx(), self._bereiche()
        je: dict[str, list[str]] = {}
        for e in rel:
            if eb.get(e) and idx.get(e) is None:
                je.setdefault(eb[e], []).append(e)
        n = lambda e: (self.hass.states.get(e).attributes.get("friendly_name") if self.hass.states.get(e) else None) or e  # noqa: E731
        eigene = {e for e in rel if (s := self.hass.states.get(e)) is not None and s.state != "unavailable" or idx.get(e)}
        return {"vorschlaege": R.vorschlaege(self.d, ber, je), "etagen_ha": self._etagen_ha(), "bereiche": [{"id": k, "name": v["name"]} for k, v in ber.items()],
                "geraete": [{"e": e, "art": rel[e], "name": n(e), "raum": idx.get(e, ""), "bereich": ber.get(eb.get(e, ""), {}).get("name", "")} for e in sorted(eigene, key=lambda x: str(n(x)).lower())],
                "notfall": self.d["notfall"]}

    # ---- Ändern (nur Administratoren, geprüft in api.py)
    def _wer(self, wer: str) -> str:
        return str(wer or "")[:40]

    def _log(self, alt: Any, neu: Any) -> None:
        try:
            vl = self.hass.data.get(DOMAIN, {}).get("verlauf")
            if vl is not None:
                vl.record("Räume", alt, neu, undo=False)   # gelöschte Räume holt der Papierkorb zurück
        except Exception:  # noqa: BLE001 - der Verlauf ist ein Zusatz
            _LOGGER.debug("Räume: Verlauf nicht geschrieben", exc_info=True)

    async def _heizung(self, r: dict[str, Any], alle: list[str], soll: Any = None) -> None:
        """Modul 1 nachziehen: Thermostate und Fensterkontakte des Raums. Neuer Eintrag, wenn es noch keinen gibt und einer nötig ist."""
        rel = self._relevant()
        th = [e for e in alle if rel.get(e) == "thermostat"]
        wi = [e for e in alle if rel.get(e) == "fenster"]
        e = self.hass.config_entries.async_get_entry(r["heizung"]) if r["heizung"] else None
        if e is None:
            if not th and not wi:
                return
            erg = await self.hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"}, data={CONF_NAME: r["name"], CONF_WINDOWS: wi, CONF_THERMOSTATS: th, **self._vorgaben()})
            if str(erg.get("type")) not in ("create_entry", "FlowResultType.CREATE_ENTRY"):
                raise RaumFehler("Der Raum konnte in Modul 1 nicht angelegt werden.")
            r["heizung"] = erg["result"].entry_id
            return
        c = {**e.data, **e.options}
        neu = {}
        for k, L in ((CONF_THERMOSTATS, th), (CONF_WINDOWS, wi)):
            alt = list(c.get(k) or [])
            bleibt = [x for x in alt if x in L or x not in rel]   # Unbekanntes (gerade nicht erreichbar) nie entfernen
            z = bleibt + [x for x in L if x not in bleibt]
            if z != alt:
                neu[k] = z
        if r["m2"] and float(c.get("room_area") or 0) != r["m2"]:
            neu["room_area"] = r["m2"]
        kw: dict[str, Any] = {}
        if neu:
            kw["options"] = {**e.options, **neu}
        if e.title != r["name"]:
            kw["title"] = r["name"]
        if kw:
            self.hass.config_entries.async_update_entry(e, **kw)

    def _vorgaben(self) -> dict[str, Any]:
        """Ein neuer Raum übernimmt Verhalten bei offenem Fenster, Brennstoff und Außenfühler von einem vorhandenen."""
        from ..const import ACTION_OFF, DEFAULT_CLOSE_DELAY, DEFAULT_OPEN_DELAY, DEFAULT_SETBACK_TEMP  # noqa: PLC0415

        d = {"open_delay": DEFAULT_OPEN_DELAY, "close_delay": DEFAULT_CLOSE_DELAY, "action": ACTION_OFF, "setback_temp": DEFAULT_SETBACK_TEMP}
        E = self._eintraege()
        if E:
            c = {**E[0].data, **E[0].options}
            for k in ("open_delay", "close_delay", "action", "setback_temp", "fuel", "outdoor_sensor", "outdoor_max", "energy_per_unit", "notify_service", "notify_after"):
                if c.get(k) not in (None, ""):
                    d[k] = c[k]
        return d

    async def speichern(self, roh: dict[str, Any], wer: str = "") -> str:
        """Raum anlegen (ohne id) oder ändern. geraete: vollständige Liste der Entitäten, die in den Raum gehören (fehlt sie, bleibt die Zuordnung)."""
        alt = self.raum(str(roh.get("id") or "")) if roh.get("id") else None
        if roh.get("id") and alt is None:
            raise RaumFehler("Diesen Raum gibt es nicht mehr.")
        vorher = dict(alt) if alt else None
        rid = alt["id"] if alt else "r" + secrets.token_hex(4)
        r = R.raum_sauber({**(alt or {}), **{k: v for k, v in roh.items() if k in ("name", "etage", "bereich", "bild", "m2", "hoehe", "richtung", "weg")}, "id": rid,
                           **({"m2": riss_logic.inhalt(alt["riss"]["p"])} if alt and alt["riss"] else {})})
        if r is None:
            raise RaumFehler("Bitte gib dem Raum einen Namen.")
        if any(x["id"] != rid and x["name"].lower() == r["name"].lower() for x in self.d["raeume"]):
            raise RaumFehler(f"Einen Raum „{r['name']}“ gibt es schon.")
        if not alt and len(self.d["raeume"]) >= R.MAX_RAEUME:
            raise RaumFehler(f"Mehr als {R.MAX_RAEUME} Räume gehen nicht.")
        neu_et = str(roh.get("etage_neu") or "").strip()[:40]
        if neu_et:
            e = next((x for x in self.d["etagen"] if x["name"].lower() == neu_et.lower()), None)
            if e is None:
                k = neu_et.lower()
                st = -1 if "keller" in k or "unter" in k else 0 if "erd" in k else 5 if "dach" in k else 1 + max([x["stufe"] for x in self.d["etagen"] if x["stufe"] < 5] or [0])
                e = {"id": "e" + secrets.token_hex(3), "name": neu_et, "stufe": st}
                self.d["etagen"].append(e)
            r["etage"] = e["id"]
        if alt:
            alt.update(r)
            r = alt
        else:
            self.d["raeume"].append(r)
        self._idx = None
        if isinstance(roh.get("geraete"), list):
            want = {e for e in roh["geraete"] if isinstance(e, str)}
            idx, rel = self.idx(), self._relevant()
            for e in want:
                if idx.get(e) != rid:
                    self.d["zu"][e] = rid
            for e in rel:
                if idx.get(e) == rid and e not in want:
                    self.d["zu"][e] = "-"
            auto = R.index({**self.d, "zu": {}}, {}, self._ent_bereich())
            self.d["zu"] = {e: v for e, v in self.d["zu"].items() if not (v == auto.get(e) or v == "-" and e not in auto and e not in self._m1_ents())}
            self._idx = None
        else:
            want = set(self.entitaeten(rid))
        self._still = True
        try:
            await self._heizung(r, sorted(want))
        except RaumFehler:
            if not alt:
                self.d["raeume"].remove(r)
            raise
        finally:
            self._still = False
        await self._sp()
        self._log(vorher, dict(r))
        return rid

    async def riss(self, rid: str, roh: Any) -> None:
        """Grundriss eines Raums speichern (None = löschen). Die Fläche des Raums kommt danach aus der Zeichnung."""
        r = self.raum(rid)
        if r is None:
            raise RaumFehler("Diesen Raum gibt es nicht mehr.")
        neu = riss_logic.sauber(roh) if roh else None
        if roh and neu is None:
            raise RaumFehler("So wird daraus kein Raum. Wände dürfen sich nicht kreuzen, der Raum muss zwischen 60 cm und 30 m groß sein.")
        r["riss"] = neu
        m2 = riss_logic.inhalt(neu["p"]) if neu else 0
        if m2 >= 0.5 and abs(m2 - r["m2"]) > 0.05:
            if r["wm2"] and r["m2"]:   # Dachschräge: gleicher Anteil wie vorher
                r["wm2"] = round(r["wm2"] * m2 / r["m2"], 1)
            await self.speichern({"id": rid, "m2": m2})
        else:
            await self._sp()

    async def zuordnen(self, ent: str, rid: str) -> None:
        """Ein Gerät einem Raum geben („Noch ohne Raum“). Leer = keinem Raum."""
        if rid and self.raum(rid) is None:
            raise RaumFehler("Diesen Raum gibt es nicht mehr.")
        vor = self.von(ent)
        self.d["zu"][ent] = rid or "-"
        self._idx = None
        art = self._relevant().get(ent)
        for x in {vor, rid} - {""}:
            r = self.raum(x)
            if r and art in ("thermostat", "fenster"):
                await self._heizung(r, self.entitaeten(x))
        await self._sp()

    def nutzung(self, rid: str) -> dict[str, Any]:
        """Was hängt an diesem Raum? Steht vor dem Löschen da."""
        r = self.raum(rid)
        if r is None:
            raise RaumFehler("Diesen Raum gibt es nicht mehr.")
        rel, L = self._relevant(), self.entitaeten(rid)
        z = lambda a: sum(1 for e in L if rel.get(e) == a)  # noqa: E731
        c = self._regler(r)
        weg = [x for x in (("radiator", "Heizplan und Fensterregel", "Das Thermostat behält seine letzte Temperatur") if c is not None else None,
                           ("heart", "Komfort-Note und Raum-Sensoren", "bleiben 30 Tage aus") if c is not None or self.d["sensoren"] else None) if x]
        bleibt = [x for x in (("lamp", f"{z('lampe')} {'Lampe' if z('lampe') == 1 else 'Lampen'}", "ohne Raum") if z("lampe") else None,
                              ("shield", f"{z('melder')} {'Melder' if z('melder') == 1 else 'Melder'}", "wacht weiter" if z("melder") == 1 else "wachen weiter") if z("melder") else None,
                              ("plug", f"{z('geraet')} {'Gerät' if z('geraet') == 1 else 'Geräte'}", "ohne Raum") if z("geraet") else None) if x]
        letzter = bool(r["heizung"]) and len(self._eintraege()) <= 1
        return {"name": r["name"], "weg": weg, "bleibt": bleibt, "letzter": letzter}

    async def loeschen(self, rid: str, wer: str = "") -> None:
        r = self.raum(rid)
        if r is None:
            raise RaumFehler("Diesen Raum gibt es nicht mehr.")
        e = self.hass.config_entries.async_get_entry(r["heizung"]) if r["heizung"] else None
        if e is not None and len(self._eintraege()) <= 1:
            raise RaumFehler("Das ist der letzte Raum mit Heizung oder Fenster. Ohne ihn liefe Strom & Wärme nicht mehr. Lege zuerst einen anderen an.")
        zu = [k for k, v in self.d["zu"].items() if v == rid]
        self.d["raeume"].remove(r)
        self.d["zu"] = {k: v for k, v in self.d["zu"].items() if v != rid}
        self.d["weg"].append({"raum": r, "t": time.time(), "wer": self._wer(wer), "zu": zu})
        await self._sp()
        if e is not None:
            c = self._regler(r)
            if c is not None and c.active:   # gerade pausiert: Thermostate vorher zurückstellen, sonst bliebe die Heizung aus
                await c._restore_thermostats()
            S = self.hass.data[DOMAIN]
            traeger = e.entry_id in (S.get("bs_owner"), S.get("sp_sensor_owner"))   # trägt gemeinsame Sensoren (Müll, Räume, Solar)?
            await self.hass.config_entries.async_set_disabled_by(e.entry_id, ConfigEntryDisabler.USER)
            if traeger:
                await self.hass.config_entries.async_reload(self._eintraege()[0].entry_id)
        self._log(dict(r), None)

    async def zurueckholen(self, rid: str) -> None:
        w = next((x for x in self.d["weg"] if x["raum"]["id"] == rid), None)
        if w is None:
            raise RaumFehler("Dieser Raum lässt sich nicht mehr wiederherstellen.")
        r = w["raum"]
        namen = {x["name"].lower() for x in self.d["raeume"]}
        if r["name"].lower() in namen:
            r["name"] = f"{r['name']} (alt)"[:40]
        self.d["weg"].remove(w)
        self.d["raeume"].append(r)
        self.d["zu"].update({k: rid for k in w["zu"] if k not in self.d["zu"]})
        await self._sp()
        e = self.hass.config_entries.async_get_entry(r["heizung"]) if r["heizung"] else None
        if e is not None:
            if e.title != r["name"]:
                self.hass.config_entries.async_update_entry(e, title=r["name"])
            if e.disabled_by is not None:
                await self.hass.config_entries.async_set_disabled_by(e.entry_id, None)
        self._log(None, dict(r))

    async def umzug_antwort(self, antwort: dict[str, bool]) -> None:
        self.d = R.antworten(self.d, {k: bool(v) for k, v in antwort.items()})
        await self._sp()

    async def einstellen(self, d: dict[str, Any]) -> None:
        """Raum-Sensoren, Notfall-Angaben, Reihenfolge und Namen der Etagen."""
        if "sensoren" in d:
            self.d["sensoren"] = bool(d["sensoren"])
        if isinstance(d.get("notfall"), dict):
            self.d["notfall"] = {**self.d["notfall"], **d["notfall"]}
        if isinstance(d.get("etagen"), list):
            self.d["etagen"] = d["etagen"]
        if isinstance(d.get("wege"), dict):
            for r in self.d["raeume"]:
                if r["id"] in d["wege"]:
                    r["weg"] = str(d["wege"][r["id"]])
        await self._sp()

    # ---- Raum-Seite
    async def karten(self, rid: str) -> dict[str, Any]:
        """Alle Karten eines Raums (Fähigkeit raum.karte, Regel R14)."""
        r = self.raum(rid)
        if r is None:
            raise RaumFehler("Diesen Raum gibt es nicht mehr.")
        ents = self.entitaeten(rid)
        kern = self.hass.data.get(DOMAIN, {}).get("kern")
        out: list[dict[str, Any]] = []
        for k in kern.register.alle("raum.karte", r, sorted(ents)) if kern is not None else []:
            out.extend(k if isinstance(k, list) else [k])
        return {"id": rid, "karten": out}

    async def tag(self, rid: str, zurueck: int = 0) -> dict[str, Any]:
        """„Heute im Raum“: belegt, Fenster und Heizung als Zeitspannen [von, bis] in Stunden. Frühere Tage: Sponsor Max (geprüft in api.py)."""
        from ..raum_belegung import history  # noqa: PLC0415

        r = self.raum(rid)
        if r is None:
            raise RaumFehler("Diesen Raum gibt es nicht mehr.")
        S = self.hass.states
        dc = lambda e: (S.get(e).attributes.get("device_class") if S.get(e) else None)  # noqa: E731
        L = [e for e in self.entitaeten(rid) if EIGEN not in e]
        art = {"belegt": [e for e in L if e.startswith("binary_sensor.") and dc(e) in BEWEGUNG], "fenster": [e for e in L if e.startswith("binary_sensor.") and dc(e) in FENSTER]}
        heiz = self._heiz_sensor(r)
        t0 = dt_util.start_of_local_day() - timedelta(days=max(0, min(30, int(zurueck))))
        a, b = dt_util.as_utc(t0), min(dt_util.utcnow(), dt_util.as_utc(t0 + timedelta(days=1)))
        alle = [*art["belegt"], *art["fenster"], *([heiz] if heiz else [])]
        H = await history(self.hass, alle, a - timedelta(hours=6), b)
        out: dict[str, Any] = {"tag": t0.date().isoformat(), "bis": round((b - a).total_seconds() / 3600, 2)}
        for k, E in {**art, "heizung": [heiz] if heiz else []}.items():
            out[k] = R.spannen([H.get(e, []) for e in E], a.timestamp(), b.timestamp()) if E else None
        return out

    def _heiz_sensor(self, r: dict[str, Any]) -> str:
        """Entität „Heizung an“ des Raums (binary_sensor von Modul 1), wenn es sie gibt."""
        if not r["heizung"]:
            return ""
        from homeassistant.helpers import entity_registry as er  # noqa: PLC0415

        for e in er.async_entries_for_config_entry(er.async_get(self.hass), r["heizung"]):
            if e.unique_id.endswith("_heating"):
                return e.entity_id
        return ""


def raum_liste(hass: HomeAssistant, bereiche: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Räume in der Form [{"id", "name", "floor", …}] für Module 18 und 21. Bereiche ohne Raum bleiben dabei, damit nichts verschwindet."""
    d = raeume(hass)
    if d is None or not d.bereit or not d.liste():
        return bereiche
    et = {e["id"]: e["name"] for e in d.d["etagen"]}
    out = [{"id": d.schluessel(r["id"]), "name": r["name"], "floor": r["etage"], "etage": et.get(r["etage"], ""), "raum": r["id"], "icon": ""} for r in d.liste()]
    da = {x["id"] for x in out}
    return sorted([*out, *(b for b in bereiche if b["id"] not in da)], key=lambda x: x["name"].lower())


def raeume(hass: HomeAssistant) -> RaumDienst | None:
    return getattr(hass.data.get(DOMAIN, {}).get("kern"), "raeume", None)
