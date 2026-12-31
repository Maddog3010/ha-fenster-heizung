"""Modul 4: Gerätestrom – eigener Rechenkern (Solar / Batterie / Netz je Gerät, Kosten, Ersparnis, Verlauf)."""
from __future__ import annotations

import logging
import time
from datetime import datetime, timedelta
from typing import Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.helpers.event import async_track_point_in_utc_time, async_track_time_interval
from homeassistant.util import dt as dt_util

from .backup import SafeStore
from .const import DOMAIN
from .stromanbieter import ZEITREIHE, dienst
from .melden import empfaenger, senden
from .speicher import gesamt, leistung, liste
from .geraete_calc import (
    RUNS_KEEP, advice, best_start, clean_days, median, cover_pct, free_solar, grid_import_w, history, money, new_day,
    period_sum, rate_eur, solar_for_house, split_power, watts, DEFAULT_TYPICAL_W, restbedarf,
    BAT_EFF_DEFAULT, bat_cost_now, bat_day_add, bat_period, bat_price, bat_solar_pct, bat_step, charge_split, clean_bd, new_bat, pick_price, looks_permanent, runs_daily, learned_need, no_sun_ahead, NO_SUN,
)

_LOGGER = logging.getLogger(__name__)

TICK_SECONDS = 20
MAX_DT_S = 600.0
FC_REFRESH_S = 600.0  # Stundenprognose für die Startempfehlung alle 10 Minuten neu holen


RLOG_KEEP = 200  # Läufe für den Energie-Coach (etwa die letzten Wochen)
CURVE_KEEP = 6  # v1.3: so viele Programm-Kurven je Gerät bleiben gespeichert (Speicher klein halten)
SB_SPAN_S = 7 * 86400  # Standby: gleitendes Mittel über etwa 7 Tage
CURVE_MAX = 180  # höchstens so viele Punkte je Kurve
CURVE_STEP_S = 60  # ein Kurvenpunkt pro Minute: [Sekunden seit Start, Solar W, Batterie W, Netz W]
TYP_RUNS = 10  # typischer Lauf aus den letzten 10 Läufen
OUTLIER = 1.4  # ein Lauf mit 40 % mehr Energie als der Median gilt als Ausreißer (z. B. 90 °C)

class GeraeteManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_geraete")
        self.days: dict[str, dict[str, list[float]]] = {}
        self.last: dict[str, dict[str, Any]] = {}
        self.typ: dict[str, float] = {}
        self._run: dict[str, dict[str, Any]] = {}  # laufende Durchläufe
        self._live: dict[str, list[float]] = {}  # aktuelle Leistung je Gerät [s, b, g]
        self._tick_ts = 0.0
        self._solar_now = 0.0
        self._unsub: CALLBACK_TYPE | None = None
        self.durs: dict[str, list[float]] = {}  # v1.2: Laufzeiten (s) der letzten Läufe je Gerät
        self.remind: dict[str, float] = {}  # v1.2: Erinnerung „jetzt starten“ je Gerät (Unix-Zeit)
        self._rem_unsub: dict[str, CALLBACK_TYPE] = {}
        self.rlog: list[dict[str, Any]] = []  # S3: die letzten Läufe mit Startzeit und Netzanteil (für den Energie-Coach)
        self._fc: dict[int, float] = {}  # Stundenbeginn → erwartete Solarerzeugung (Wh)
        self._fc_ts = 0.0
        self._fc_src = ""  # v1.4: "Modul 16" (Prognose) oder "avg7" (Mittel der letzten 7 Tage)
        self._px: dict[int, float] = {}  # v1.4: Stundenbeginn → Strompreis in ct (Tibber)
        self.pvh: dict[str, dict[str, float]] = {}
        self.bd: dict[str, list[float]] = {}  # Speicher je Tag: [geladen kWh, davon Sonne kWh, Wert der Ladung €, entladen kWh]
        self.bat: dict[str, float] = new_bat()  # Speicher-Mischpreis: gespeicherte kWh, Wert (€), Anteil Sonne (kWh)
        self.einspeisung = 0.0  # letzter Takt: Leistung ins Netz (W), für „Starte bei Sonne“
        self._flow = (0.0, 0.0, 0.0, 0.0)  # letzter Takt: Ladeleistung, Entladeleistung, Solarleistung, Netzbezug (W)
        self.sb: dict[str, list[float]] = {}  # v1.5 W2: Standby je Gerät [Wh, Sekunden] außerhalb der Läufe (gleitend, etwa 7 Tage)
        self.zz: dict[str, list[float]] = {}  # Modul 15: je Gerät [Läufe, Betriebsstunden] fortlaufend, wird nie gekürzt
        self.yr: dict[str, dict[str, list[float]]] = {}  # v1.5 W7: je Jahr und Gerät [Läufe, Läufe mit Sonne (über 70 % eigen, Solar über 50 %), kWh, gespart €]  # v1.4: je Tag und Stunde die PV-Erzeugung in Wh (für die Prognose ohne Modul 16)

    # ---- Konfiguration aus dem Modul-Manager
    def _modules(self) -> dict[str, Any]:
        wm = self.hass.data.get(DOMAIN, {}).get("wasser")
        return wm.modules if wm is not None else {}

    def _cfg(self) -> dict[str, Any]:
        return self._modules().get("gs") or {"devices": [], "bat_cost": 0.0, "bat_mode": "auto", "bat_eff": BAT_EFF_DEFAULT, "forecast": "", "notify": []}

    def active(self) -> bool:
        m = self._modules()
        return bool(m.get("on", {}).get("gs", True)) and bool(self._cfg()["devices"])

    # ---- Start/Stop
    async def async_start(self) -> None:
        saved = await self._store.async_load() or {}
        raw = saved.get("days") if isinstance(saved.get("days"), dict) else {}
        self.days = {}
        for day, devs in raw.items():
            if isinstance(day, str) and isinstance(devs, dict):
                for did, row in devs.items():
                    ok = clean_days({day: row})
                    if ok:
                        self.days.setdefault(day, {})[str(did)] = ok[day]
        last = saved.get("last") if isinstance(saved.get("last"), dict) else {}
        self.last = {k: v for k, v in last.items() if isinstance(v, dict)}
        typ = saved.get("typ") if isinstance(saved.get("typ"), dict) else {}
        for k, v in typ.items():
            try:
                self.typ[str(k)] = max(float(v), 0.0)
            except (TypeError, ValueError):
                pass
        durs = saved.get("durs") if isinstance(saved.get("durs"), dict) else {}
        for k, v in durs.items():
            if isinstance(v, list):
                self.durs[str(k)] = [float(x) for x in v if isinstance(x, (int, float)) and x > 0][-RUNS_KEEP:]
        self.pvh = {str(k): {str(h): float(w) for h, w in (v or {}).items()} for k, v in (saved.get("pvh") or {}).items() if isinstance(v, dict)}
        self.sb = {str(k): [float(v[0]), float(v[1])] for k, v in (saved.get("sb") or {}).items() if isinstance(v, list) and len(v) == 2}
        self.yr = {str(y): {str(k): [float(x) for x in v][:4] for k, v in (d or {}).items() if isinstance(v, list) and len(v) >= 4} for y, d in (saved.get("yr") or {}).items() if isinstance(d, dict)}
        self.bd = clean_bd(saved.get("bd"))
        self.zz = {str(k): [max(float(v[0]), 0.0), max(float(v[1]), 0.0)] for k, v in (saved.get("zz") or {}).items() if isinstance(v, list) and len(v) == 2 and all(isinstance(x, (int, float)) for x in v)}
        bt = saved.get("bat") if isinstance(saved.get("bat"), dict) else {}
        try:
            e, v, es = (max(float(bt.get(k) or 0), 0.0) for k in ("e", "v", "es"))
            self.bat = {"e": e, "v": v, "es": min(es, e)} if e > 0 else new_bat()
        except (TypeError, ValueError):
            self.bat = new_bat()
        self.rlog = [r for r in (saved.get("rlog") or []) if isinstance(r, dict) and isinstance(r.get("t"), (int, float))][-RLOG_KEEP:]
        y0 = dt_util.now().strftime("%Y")
        if y0 not in self.yr:  # W7: das laufende Jahr aus den gespeicherten Läufen vorbelegen (Aufteilung gibt es seit v1.3)
            for r in self.rlog:
                if dt_util.as_local(dt_util.utc_from_timestamp(r["t"])).strftime("%Y") != y0 or r.get("s") is None or not r.get("kwh"):
                    continue
                y = self.yr.setdefault(y0, {}).setdefault(r["d"], [0.0, 0.0, 0.0, 0.0])
                y[0] += 1
                y[1] += 1 if (r["s"] + r.get("b", 0)) / r["kwh"] >= 0.7 and r["s"] / r["kwh"] >= 0.5 else 0
                y[2] = round(y[2] + r["kwh"], 3)
                y[3] = round(y[3] + r.get("sv", 0), 3)
        rem = saved.get("remind") if isinstance(saved.get("remind"), dict) else {}
        for k, v in rem.items():
            if isinstance(v, (int, float)) and v > time.time():
                self._schedule(str(k), float(v))
        self._drop_perm_reminders()
        self._tick_ts = time.time()
        self._unsub = async_track_time_interval(self.hass, self._tick, timedelta(seconds=TICK_SECONDS))
        self._kern_anmelden()

    def async_stop(self) -> None:
        if self._unsub:
            self._unsub()
            self._unsub = None
        kern = self.hass.data.get(DOMAIN, {}).get("kern")
        if kern is not None:
            try:
                kern.register.zurueckziehen("geraete")
            except Exception:  # noqa: BLE001 - Aufräumen darf nie stören
                _LOGGER.debug("Geräte: Kern-Abmeldung fehlgeschlagen", exc_info=True)
        for u in self._rem_unsub.values():
            u()
        self._rem_unsub.clear()

    def _save(self) -> None:
        self._store.async_delay_save(lambda: {"days": self.days, "last": self.last, "typ": self.typ, "durs": self.durs, "remind": self.remind, "rlog": self.rlog, "pvh": self.pvh, "sb": self.sb, "yr": self.yr, "bat": self.bat, "bd": self.bd, "zz": self.zz}, 30)

    async def async_config_changed(self) -> None:
        ids = {d["id"] for d in self._cfg()["devices"]}
        for k in [k for k in self._run if k not in ids]:
            del self._run[k]
        self._drop_perm_reminders()
        await self._tick(None)

    def _drop_perm_reminders(self) -> None:
        """Dauerverbraucher brauchen keine Startzeit: eine noch offene Erinnerung löschen."""
        gone = [d["id"] for d in self._cfg()["devices"] if d.get("perm") and d["id"] in self.remind]
        for did in gone:
            if did in self._rem_unsub:
                self._rem_unsub.pop(did)()
            self.remind.pop(did, None)
        if gone:
            self._save()

    # ---- Messwerte
    def _w(self, entity: str) -> float | None:
        if not entity:
            return None
        st = self.hass.states.get(entity)
        if st is None:
            return None
        return watts(st.state, st.attributes.get("unit_of_measurement"))

    def _dyn_price(self) -> float | None:
        """Aktueller Strompreis (€/kWh) aus Modul 14, wenn dort ein dynamischer Tarif läuft (Tibber oder Preis-Sensor, z. B. Octopus in
        Viertelstunden). Ohne dynamischen Tarif oder ohne Wert für diese Viertelstunde: None, dann gilt der Festpreis."""
        tm = self.hass.data.get(DOMAIN, {}).get("tarif")
        if tm is None or not tm.active() or getattr(tm, "src", "") not in ZEITREIHE:
            return None
        ct = tm.at()
        return None if ct is None else float(ct) / 100

    def _price(self, pv: dict[str, Any], mode: str, sensor: str, fix: str, dyn: float | None = None) -> float:
        """Reihenfolge: in den Haus-Werten gewählter Preis-Sensor, sonst dynamischer Preis aus Modul 14, sonst Festpreis."""
        ent: float | None = None
        if pv.get(mode) == "entity" and pv.get(sensor):
            st = self.hass.states.get(pv[sensor])
            if st is not None:
                try:
                    ent = rate_eur(float(str(st.state).replace(",", ".")), st.attributes.get("unit_of_measurement"))
                except ValueError:
                    ent = None
        return pick_price(ent, dyn, float(pv.get(fix) or 0) / 100)

    def _sources(self) -> tuple[float, float, float]:
        """Aktuell verfügbare Leistung (Watt): Solar fürs Haus, Batterie-Entladung, Netzbezug."""
        m = self._modules()
        en = m.get("energy") or {}
        ent = en.get("ent") or {}
        gen = self.hass.data.get(DOMAIN, {}).get("general")
        pvc = (gen.data.get("pv") if gen is not None else None) or {}
        sign = en.get("sign") or pvc.get("sign") or "export"
        pv = (self._w(ent.get("pv")) or 0.0) + (self._w(ent.get("pv2")) or 0.0)
        grid_v = self._w(ent.get("grid") or pvc.get("sensor"))
        grid = grid_import_w(grid_v, sign) if grid_v is not None else 0.0
        bats = liste(en)
        charge, dis = gesamt([leistung(b, self._w) for b in bats]) if bats else (0.0, 0.0)
        solar = solar_for_house(pv, charge, max(-grid, 0.0))
        self._flow, self.einspeisung = (charge, dis, pv, max(grid, 0.0)), max(-grid, 0.0)
        return solar, dis, max(grid, 0.0)

    # ---- Takt
    async def _tick(self, _now: Any) -> None:
        now = time.time()
        dt = min(max(now - self._tick_ts, 0.0), MAX_DT_S)
        self._tick_ts = now
        cfg = self._cfg()
        if not self.active():
            self._live.clear()
            return
        if now - self._fc_ts >= FC_REFRESH_S:
            self._fc_ts = now
            await self._load_forecast()
        s, b, n = self._sources()
        self._solar_now = s
        pv_all = self._pv_total()
        if pv_all is not None and dt > 0:  # v1.4: PV je Stunde merken (Prognose ohne Modul 16)
            ln = dt_util.now()
            rec = self.pvh.setdefault(ln.strftime("%Y-%m-%d"), {})
            rec[str(ln.hour)] = round(rec.get(str(ln.hour), 0.0) + pv_all * dt / 3600, 1)
            for k in sorted(self.pvh)[:-8]:
                del self.pvh[k]
        gen = self.hass.data.get(DOMAIN, {}).get("general")
        pvc = (gen.data.get("pv") if gen is not None else None) or {}
        price = self._price(pvc, "price_mode", "price_sensor", "price", self._dyn_price())
        feed = self._price(pvc, "feed_mode", "feed_sensor", "feed")
        chg_w, dis_w, pv_w, grid_w = self._flow
        if dt > 0 and (chg_w > 0 or dis_w > 0):  # Speicher-Mischpreis fortschreiben (Sonne = Einspeisevergütung, Netz = Strompreis, dazu Verlust)
            sh_, ck, dk = charge_split(chg_w, pv_w, grid_w), chg_w * dt / 3600 / 1000, dis_w * dt / 3600 / 1000
            bat_step(self.bat, ck, dk, sh_, price, feed, float(cfg.get("bat_eff") or BAT_EFF_DEFAULT))
            bat_day_add(self.bd.setdefault(dt_util.now().strftime("%Y-%m-%d"), [0.0, 0.0, 0.0, 0.0]), ck, dk, sh_, price, feed)
        bat_cost = bat_cost_now(cfg.get("bat_mode") or "fix", float(cfg.get("bat_cost") or 0) / 100, self.bat)
        day = dt_util.now().strftime("%Y-%m-%d")
        powers = {d["id"]: (self._w(d["ent"]) or 0.0) for d in cfg["devices"]}
        for d in cfg["devices"]:
            did, g = d["id"], max(powers[d["id"]], 0.0)
            run = self._run.get(did)
            if g >= d["thr"]:
                if run is None:
                    run = self._run[did] = {"start": now, "e": [0.0, 0.0, 0.0], "cost": 0.0, "saved": 0.0, "low": None, "peak": 0.0, "cv": []}
                run["low"] = None
            elif run is not None and run["low"] is None:
                run["low"] = now
            if run is None:
                self._live[did] = [0.0, 0.0, 0.0]
                w_sb = self._w(d["ent"]) if dt > 0 else None
                if w_sb is not None:  # v1.5 W2: Standby gleitend über etwa 7 Tage (ohne Messwert: nicht zählen)
                    acc = self.sb.setdefault(did, [0.0, 0.0])
                    k = max(0.0, 1 - dt / SB_SPAN_S)
                    acc[0] = acc[0] * k + max(w_sb, 0.0) * dt / 3600
                    acc[1] = acc[1] * k + dt
                continue
            # Quellen so aufteilen, dass andere laufende Geräte vorher abgezogen werden
            parts = split_power(g, s, b, n)
            self._live[did] = [parts["solar"], parts["battery"], parts["grid"]]
            cv = run.setdefault("cv", [])
            if not cv or now - run["start"] - cv[-1][0] >= CURVE_STEP_S:  # v1.3: Programm-Kurve nach Herkunft
                cv.append([int(now - run["start"]), round(parts["solar"]), round(parts["battery"]), round(parts["grid"])])
            row = self.days.setdefault(day, {}).setdefault(did, new_day())
            for i, src in enumerate(("solar", "battery", "grid")):
                kwh = parts[src] * dt / 3600 / 1000
                c, sv = money(kwh, src, price, feed, bat_cost)
                run["e"][i] += kwh
                run["cost"] += c
                run["saved"] += sv
                row[i] += kwh
                row[3] += c
                row[4] += sv
            run["peak"] = max(run["peak"], g)
            if run["low"] is None:     # Nachlauf bis zum erkannten Ende zählt nicht als Betrieb
                self.zz.setdefault(did, [0.0, 0.0])[1] += dt / 3600
            if run["low"] is not None and now - run["low"] >= d["end"] * 60:
                self._finish(d, run, row, now)
        self._prune()
        self._save()

    def _prune(self) -> None:
        today = dt_util.now().date().toordinal()
        for k in [k for k in self.days if _ord(k) < today - 800]:
            del self.days[k]
        for k in [k for k in self.bd if _ord(k) < today - 800]:
            del self.bd[k]

    def _finish(self, dev: dict[str, Any], run: dict[str, Any], row: list[float], now: float) -> None:
        did = dev["id"]
        self._run.pop(did, None)
        kwh = sum(run["e"])
        if kwh < 0.005:
            return
        row[5] += 1
        self.zz.setdefault(did, [0.0, 0.0])[0] += 1
        share = (run["e"][0] + run["e"][1]) / kwh * 100 if kwh else 0.0
        dur = max(now - run["start"] - dev["end"] * 60, 60.0)
        self.typ[did] = max(kwh * 3600 * 1000 / dur, 0.0)
        self.durs[did] = (self.durs.get(did, []) + [round(dur)])[-RUNS_KEEP:]
        ts = dt_util.now().isoformat(timespec="seconds")
        rec = {"d": did, "n": dev["name"], "t": int(run["start"]), "kwh": round(kwh, 3), "g": round(run["e"][2], 3), "c": round(run["cost"], 3),
               "s": round(run["e"][0], 3), "b": round(run["e"][1], 3), "sv": round(run["saved"], 3), "dur": round(dur), "cv": thin(run.get("cv") or [], CURVE_MAX)}
        self.rlog = (self.rlog + [rec])[-RLOG_KEEP:]
        y = self.yr.setdefault(dt_util.now().strftime("%Y"), {}).setdefault(did, [0.0, 0.0, 0.0, 0.0])  # v1.5 W7
        y[0] += 1
        y[1] += 1 if kwh > 0 and share >= 70 and run["e"][0] / kwh >= 0.5 else 0
        y[2] = round(y[2] + kwh, 3)
        y[3] = round(y[3] + run["saved"], 3)
        keep = 0
        for r in reversed(self.rlog):  # nur die letzten Kurven je Gerät behalten
            if r.get("d") == did and r.get("cv"):
                keep += 1
                if keep > CURVE_KEEP:
                    r.pop("cv", None)
        self.last[did] = {"cost": round(run["cost"], 4), "kwh": round(kwh, 4), "share": round(share, 1), "saved": round(run["saved"], 4), "ts": ts}
        data = {"device": dev["name"], "id": did, "kwh": round(kwh, 3), "cost": round(run["cost"], 2), "saved": round(run["saved"], 2), "share": round(share)}
        self.hass.bus.async_fire("geraetestrom_run_finished", data)
        msg = f"{kwh:.2f} kWh · {run['cost']:.2f} € · {share:.0f} % eigener Strom (gespart: {run['saved']:.2f} €)".replace(".", ",")
        for svc in empfaenger(self.hass, "geraet", self._cfg().get("notify", [])):
            domain, name = svc.split(".", 1)
            if self.hass.services.has_service(domain, name):
                self.hass.async_create_task(senden(self.hass, svc, {"title": f"{dev['name']} fertig", "message": msg}, "geraet"))

    # ---- v1.2: Stundenprognose (Forecast.Solar oder Sensor aus Modul 16) für die beste Startzeit
    async def _load_forecast(self) -> None:
        sm = self.hass.data.get(DOMAIN, {}).get("solar")
        wh: dict[Any, float] = {}
        if sm is not None:
            try:
                wh, _sites = await sm.prognose()  # gleiche Quelle wie Modul 16, auch wenn Modul 16 aus ist
            except Exception:  # noqa: BLE001 - ohne Prognose greift unten das 7-Tage-Mittel
                _LOGGER.debug("Gerätestrom: Solarprognose nicht verfügbar", exc_info=True)
        out: dict[int, float] = {}
        for k, v in (wh or {}).items():
            try:
                t = k if isinstance(k, datetime) else datetime.fromisoformat(str(k))
                h = int(t.timestamp() // 3600 * 3600)
                out[h] = out.get(h, 0.0) + float(v or 0)
            except (TypeError, ValueError):
                continue
        if out:
            self._fc, self._fc_src = out, "Modul 16"
        else:
            self._fc, self._fc_src = self._avg_fc(), "avg7" if self.pvh else ""
        tm = dienst(self.hass)
        self._px = {}
        if tm is not None:
            try:
                c = await tm.async_prices()
                acc: dict[int, list[float]] = {}
                for p in (c or {}).get("prices") or []:  # stündlich oder viertelstündlich: Mittel je Stunde
                    acc.setdefault(int(p["start"].timestamp() // 3600 * 3600), []).append(float(p["ct"]))
                self._px = {h: sum(v) / len(v) for h, v in acc.items()}
            except Exception:  # noqa: BLE001 - ohne Preis fällt das Preisband weg
                self._px = {}

    def _pv_total(self) -> float | None:
        ent = (self._modules().get("energy") or {}).get("ent") or {}
        vals = [self._w(ent.get(k)) for k in ("pv", "pv2") if ent.get(k)]
        vals = [v for v in vals if v is not None]
        return max(sum(vals), 0.0) if vals else None

    def _avg_fc(self) -> dict[int, float]:
        """Ohne Modul 16: Mittel der letzten 7 vollen Tage je Stunde als Prognose für heute und morgen."""
        now = dt_util.now()
        days = [k for k in sorted(self.pvh) if k < now.strftime("%Y-%m-%d")][-7:]
        if not days:
            return {}
        out: dict[int, float] = {}
        base = now.replace(minute=0, second=0, microsecond=0)
        for d in range(2):
            day0 = (base - timedelta(hours=base.hour)) + timedelta(days=d)
            for h in range(24):
                v = sum(self.pvh[k].get(str(h), 0.0) for k in days) / len(days)
                if v > 0:
                    out[int((day0 + timedelta(hours=h)).timestamp())] = v
        return out

    # ---- v1.2: Erinnern („jetzt starten“) über die Meldedienste von Modul 4
    def _schedule(self, did: str, ts: float) -> None:
        if did in self._rem_unsub:
            self._rem_unsub.pop(did)()
        self.remind[did] = ts

        async def _fire(_now: Any) -> None:
            self._rem_unsub.pop(did, None)
            self.remind.pop(did, None)
            self._save()
            dev = next((d for d in self._cfg()["devices"] if d["id"] == did), None)
            if dev is None or dev.get("perm"):
                return
            b = self._best(dev)
            msg = "Jetzt ist eine gute Zeit zum Starten" + (f" – etwa {b['pct']:.0f} % Solar erwartet." if b else ".")
            self.hass.bus.async_fire("geraetestrom_reminder", {"device": dev["name"], "id": did})
            for svc in empfaenger(self.hass, "geraet", self._cfg().get("notify", [])):
                domain, name = svc.split(".", 1)
                if self.hass.services.has_service(domain, name):
                    self.hass.async_create_task(senden(self.hass, svc, {"title": f"{dev['name']}: jetzt starten", "message": msg}, "geraet", sofort=True))   # selbst bestellt

        self._rem_unsub[did] = async_track_point_in_utc_time(self.hass, _fire, dt_util.utc_from_timestamp(ts))

    def set_remind(self, did: str, on: bool) -> dict[str, Any]:
        dev = next((d for d in self._cfg()["devices"] if d["id"] == did), None)
        if dev is None:
            return {"ok": False, "msg": "Gerät nicht gefunden"}
        if not on:
            if did in self._rem_unsub:
                self._rem_unsub.pop(did)()
            self.remind.pop(did, None)
            self._save()
            return {"ok": True}
        if not self._cfg().get("notify"):
            return {"ok": False, "msg": "Kein Meldedienst gewählt (Einstellungen → Modul 4 → Meldung)"}
        b = self._best(dev)
        if not b:
            return {"ok": False, "msg": "Für dieses Gerät ist gerade kein gutes Fenster in Sicht"}
        if b["ts"] <= time.time() + 60:
            return {"ok": False, "msg": "Gerade ist schon eine gute Zeit zum Starten"}
        self._schedule(did, b["ts"])
        self._save()
        return {"ok": True, "ts": b["ts"]}

    def _best(self, dev: dict[str, Any]) -> dict[str, Any] | None:
        if dev.get("perm"):  # Dauerverbraucher lassen sich nicht verschieben
            return None
        did = dev["id"]
        b = best_start(self._fc, time.time(), median(self.durs.get(did, [])) or 7200, self.typ.get(did) or DEFAULT_TYPICAL_W, self._px)
        if b:
            b["day"] = "today" if dt_util.as_local(dt_util.utc_from_timestamp(b["ts"])).date() == dt_util.now().date() else "tomorrow"
        return b

    # ---- Kern (nur in der next-Version vorhanden): Modul 4 bietet den Stand der Geräte an (nur lesend)
    def _kern_anmelden(self) -> None:
        """Neuaufbau P3c: Geräte-Übersicht und laufende Geräte für andere Module anbieten. Nur mit Sponsor Max in next; ohne Kern (beta) geschieht nichts."""
        kern = self.hass.data.get(DOMAIN, {}).get("kern")
        if kern is None:
            return
        try:
            r, bed = kern.register, kern.next_erlaubt
            r.anbieten("geraete.uebersicht", "geraete", self.kern_uebersicht, bedingung=bed)
            r.anbieten("geraete.laufend", "geraete", self.kern_laufend, bedingung=bed)
            r.anbieten("geraete.zaehler", "geraete", self.kern_zaehler, bedingung=bed)
            r.anbieten("geraete.laeufe_seit", "geraete", self.kern_laeufe_seit, bedingung=bed)
            r.anbieten("raum.karte", "geraete", self.raum_karte, rang=40)   # next2 N9, Regel R14
        except Exception:  # noqa: BLE001 - der Kern darf das Modul nie stören
            _LOGGER.debug("Geräte: Kern-Anmeldung fehlgeschlagen", exc_info=True)

    def raum_karte(self, _raum: dict[str, Any], ents: list[str]) -> dict[str, Any] | None:
        """Karte „Geräte“ auf der Raum-Seite (next2 N9, Regel R14)."""
        if not self.active():
            return None
        im = {d["id"] for d in self._cfg()["devices"] if d.get("ent") in ents}
        z = []
        for g in self.kern_uebersicht() or []:
            if g["id"] in im:
                h = g["heute"] or {}
                z.append({"s": "plug", "typ": g["typ"], "t": g["name"], "u": f"läuft mit {g['watt']} W" if g["laeuft"] else f"heute {h.get('kwh', 0):.1f} kWh".replace(".", ",") if h.get("kwh") else "heute nicht gelaufen",
                          "w": f"{h.get('cost', 0):.2f} €".replace(".", ",") if h.get("cost") else "", "art": "gut" if g["laeuft"] else ""})
        return {"modul": "gs", "titel": "Geräte", "symbol": "plug", "zeilen": z} if z else None

    def kern_uebersicht(self) -> list[dict[str, Any]] | None:
        """Alle Geräte mit Name, Typ, Lauf-Status, Leistung in W (Solar, Akku, Netz zusammen), Tagessumme {kwh, cost, saved, runs} und bestem Start (Zeit, Sonnenanteil in %); None, wenn das Modul aus ist oder keine Geräte hat."""
        if not self.active():
            return None
        d0 = dt_util.now().strftime("%Y-%m-%d")
        out = []
        for d in self._cfg()["devices"]:
            did = d["id"]
            run = self._run.get(did)
            days = {k: v[did] for k, v in self.days.items() if did in v}
            best = None if run else (self._best(d) or {})
            out.append({"id": did, "name": d["name"], "typ": d.get("typ", ""), "laeuft": run is not None, "seit": round(run["start"]) if run else None,
                        "watt": round(sum(self._live.get(did, [0.0, 0.0, 0.0]))), "heute": period_sum(days, d0),
                        "beste_start": (best or {}).get("ts"), "beste_anteil": (best or {}).get("pct")})
        return out

    def kern_zaehler(self) -> list[dict[str, Any]] | None:
        """Fortlaufende Zähler je Gerät für die Wartung: [{"id", "name", "laeufe", "stunden", "dauer"}]; None, wenn das Modul aus ist."""
        if not self.active():
            return None
        return [{"id": d["id"], "name": d["name"], "laeufe": int(self.zz.get(d["id"], [0, 0])[0]), "stunden": round(self.zz.get(d["id"], [0, 0])[1], 1), "dauer": bool(d.get("perm"))} for d in self._cfg()["devices"]]

    def kern_laeufe_seit(self, did: str, tag: str) -> int | None:
        """Läufe eines Geräts nach dem Tag (JJJJ-MM-TT); None, wenn die Aufzeichnung nicht so weit zurückreicht."""
        if not self.active() or not self.days or min(self.days) > tag:
            return None
        return int(sum(v[did][5] for k, v in self.days.items() if k > tag and did in v))

    def kern_laufend(self) -> list[dict[str, Any]] | None:
        """Nur die Geräte, die gerade laufen (gleiche Felder wie die Übersicht); leere Liste, wenn keines läuft; None, wenn das Modul aus ist."""
        alle = self.kern_uebersicht()
        return None if alle is None else [g for g in alle if g["laeuft"]]

    # ---- Abfrage
    def snapshot(self) -> dict[str, Any]:
        cfg = self._cfg()
        now = dt_util.now()
        d0, m0, y0 = now.strftime("%Y-%m-%d"), now.strftime("%Y-%m"), now.strftime("%Y")
        ready = self.active()
        devices: list[dict[str, Any]] = []
        hist: dict[str, Any] = {}
        running_solar = {k: v[0] for k, v in self._live.items()}
        for d in cfg["devices"]:
            did = d["id"]
            days = {k: v[did] for k, v in self.days.items() if did in v}
            run = self._run.get(did)
            others = sum(v for k, v in running_solar.items() if k != did)
            est = free_solar(self._solar_now, others)
            cover = cover_pct(est, self.typ.get(did) or DEFAULT_TYPICAL_W)
            perm = bool(d.get("perm"))
            best = None if run else self._best(d)
            adv = "" if perm else advice(cover)  # Dauerverbraucher: gar keine Start-Empfehlung
            if not perm and not run and cover < 30 and no_sun_ahead(self._fc, time.time(), best):
                adv = NO_SUN
            hint = "" if perm else "long" if looks_permanent(median(self.durs.get(did, [])), (time.time() - run["start"]) if run else None) \
                else "daily" if runs_daily([r for r in self.rlog if r.get("d") == did]) else ""
            devices.append({
                "id": did, "name": d["name"], "typ": d.get("typ", ""), "running": run is not None,
                "since": round(run["start"]) if run else None,
                "w": [round(x) for x in self._live.get(did, [0.0, 0.0, 0.0])],
                "e": [round(x, 4) for x in (run["e"] if run else [0.0, 0.0, 0.0])],
                "day": period_sum(days, d0), "month": period_sum(days, m0), "year": period_sum(days, y0), "total": period_sum(days, ""),
                "last": self.last.get(did), "cover": round(cover), "advice": adv,
                "runs": len(self.durs.get(did, [])), "med": round(median(self.durs.get(did, []))),
                "best": best, "remind": self.remind.get(did),
                "perm": perm, "perm_hint": hint,
                "sbw": round(self.sb[did][0] * 3600 / self.sb[did][1], 1) if did in self.sb and self.sb[did][1] >= 6 * 3600 else None,
                "yr": self.yr.get(now.strftime("%Y"), {}).get(did),
            })
            hist[did] = history(days)
        h0 = int((now.replace(hour=0, minute=0, second=0, microsecond=0)).timestamp())
        fc = [[h, round(v)] for h, v in sorted(self._fc.items()) if h0 <= h < h0 + 48 * 3600]
        px = [[h, round(v, 1)] for h, v in sorted(self._px.items()) if h0 <= h < h0 + 48 * 3600]
        mix = bat_price(self.bat)
        bat = {"mode": cfg.get("bat_mode") or "fix", "eff": cfg.get("bat_eff") or BAT_EFF_DEFAULT,
               "ct": round(mix * 100, 1) if mix is not None else None, "sun": round(bat_solar_pct(self.bat) or 0) if mix is not None else None,
               "kwh": round(self.bat["e"], 2), "fix": cfg.get("bat_cost") or 0.0,
               "today": bat_period(self.bd, d0), "month": bat_period(self.bd, m0)}
        return {"ready": ready, "devices": devices, "hist": hist, "fc": fc, "fc_src": self._fc_src if fc else "", "px": px, "bat": bat}


    def needs(self) -> dict[str, float]:
        """Gelernter Bedarf je Lauf (kWh) aller verschiebbaren Geräte, für Modul 16 und „Woche voraus“. Ohne genug Läufe fehlt das Gerät."""
        out = {}
        for d in self._cfg()["devices"]:
            n = None if d.get("perm") else learned_need([r for r in self.rlog if r.get("d") == d["id"]])
            if n is not None:
                out[d["id"]] = n
        return out

    def restbedarf(self, now: float | None = None) -> list[dict[str, Any]]:
        """Modul 13: laufende Geräte mit dem, was sie voraussichtlich noch brauchen. Dauerverbraucher fehlen, sie stecken schon im üblichen Verbrauch."""
        if not self.active():
            return []
        now, out = now or time.time(), []
        for d in self._cfg()["devices"]:
            did = d["id"]
            run = self._run.get(did)
            if run is None or d.get("perm") or looks_permanent(median(self.durs.get(did, [])), now - run["start"]):
                continue
            used = sum(run["e"])
            need = learned_need([r for r in self.rlog if r.get("d") == did])
            kwh, sek = restbedarf(need, median(self.durs.get(did, [])), used, now - run["start"], sum(self._live.get(did) or [0.0]))
            out.append({"id": did, "name": d["name"], "typ": d.get("typ", ""), "start": run["start"], "kwh": kwh, "ende": now + sek, "gesamt": used + kwh})
        return out

    def runs(self, did: str) -> dict[str, Any]:
        """v1.3 Geräte-Seite: Durchlauf-Protokoll (neueste zuerst), typischer Lauf und die Kurve des laufenden Durchlaufs."""
        L = [r for r in self.rlog if r.get("d") == did]
        last = L[-TYP_RUNS:]
        kw = sorted(r["kwh"] for r in last if r.get("kwh"))
        med_kwh = kw[len(kw) // 2] if kw else 0.0
        norm = [r for r in last if not med_kwh or r["kwh"] <= med_kwh * OUTLIER]
        durs = [r["dur"] for r in norm if r.get("dur")]
        typ = None
        if len(norm) >= 3:
            typ = {"n": len(norm), "dur": round(median(durs)) if durs else round(median(self.durs.get(did, []))),
                   "kwh": round(sum(r["kwh"] for r in norm) / len(norm), 3), "c": round(sum(r["c"] for r in norm) / len(norm), 3),
                   "sun": sum(1 for r in last if r.get("kwh") and (r.get("s", 0) + r.get("b", 0)) / r["kwh"] >= 0.7 and r.get("s", 0) / r["kwh"] >= 0.5),
                   "of": len(last), "out": len(last) - len(norm), "has_split": any("s" in r for r in last)}
        out = []
        for r in reversed(L[-20:]):
            o = {k: r.get(k) for k in ("t", "kwh", "g", "c", "s", "b", "sv", "dur")}
            o["x"] = bool(med_kwh and len(last) >= 3 and r["kwh"] > med_kwh * OUTLIER)
            o["cv"] = r.get("cv")
            out.append(o)
        run = self._run.get(did)
        live = {"t": int(run["start"]), "cv": run.get("cv") or [], "e": [round(x, 3) for x in run["e"]]} if run else None
        return {"runs": out, "typ": typ, "live": live}


def thin(cv: list[list[int]], n: int) -> list[list[int]]:
    """Kurve auf höchstens n Punkte ausdünnen (gleichmäßig, erster und letzter Punkt bleiben)."""
    if len(cv) <= n:
        return cv
    step = (len(cv) - 1) / (n - 1)
    return [cv[round(i * step)] for i in range(n)]


def _ord(key: str) -> int:
    from datetime import date
    try:
        return date.fromisoformat(key).toordinal()
    except ValueError:
        return 0
