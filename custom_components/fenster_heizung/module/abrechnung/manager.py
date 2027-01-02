"""Modul 20 Abrechnungen: Home-Assistant-Teil des Moduls.

Speichert Verträge und Zähler (eigener Speicher mit Sicherung), meldet sich als Preis-Anbieter am Preisdienst des Kerns an,
gibt die Zähler-Sensoren ans Messwerk und spiegelt den festen Vertragspreis in die Haus-Werte, damit alle Module mit ihm rechnen.
Gerechnet wird ausschließlich in logic.py.
"""
from __future__ import annotations

import base64
import logging
import os
import re
import secrets
import time
from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.util import dt as dt_util

from custom_components.fenster_heizung.modul_basis import ModulFehler, FestesModul
from custom_components.fenster_heizung.const import DOMAIN, PANEL_URL
from custom_components.fenster_heizung.melden import empfaenger, senden
from custom_components.fenster_heizung.stromanbieter import NAMEN, dienst, direkt

from . import logic as L

_LOGGER = logging.getLogger(__name__)

BELEG_MAX = 3_000_000  # Byte; die Websocket-Nachricht von Home Assistant darf höchstens 4 MB groß sein (Base64 + 33 %)
BELEG_EXT = {"application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/heic": "heic", "image/webp": "webp"}
WHY = {"strom_bezug": "Zählerstand Strom Bezug", "strom_einsp": "Zählerstand Strom Einspeisung", "gas": "Zählerstand Gas (m³)", "wasser": "Zählerstand Wasser", "garten": "Unterzähler Garten"}


def _now() -> datetime:
    return dt_util.now().replace(tzinfo=None)


class Modul(FestesModul):
    async def async_setup(self) -> None:
        self.store = self.core.store(1)  # Speicher-Version bleibt 1, die Datenstufe steht in data["v"] (clean_data stellt um)
        self.data = L.clean_data(await self.store.async_load())
        self._day = _now().date().isoformat()
        self._dyn: dict[str, Any] = {"t": 0.0, "res": None, "busy": False}
        for c in ("get", "contract", "contract_del", "meter", "meter_del", "check", "read", "read_del", "swap", "opts", "abplan", "pay", "pay_del", "vgl",
                  "inv", "inv_del", "inv_learn", "beleg_get", "car", "car_del", "entry", "entry_del", "item", "item_del", "book", "book_del", "switch", "m3", "imp", "entries", "gem", "gem_check", "gem_del"):
            self.core.cmd(c, getattr(self, f"_c_{c}"))
        self.core.provide("preis_anbieter", self)
        self.core.provide("abrechnung", self)  # für Tags & Karten (Zählerstand, Tankbeleg, Vorrat entnommen)
        self._vals: dict[str, Any] = {"sensor": {}, "keys": []}
        self._vals_t = 0.0
        self._energy: dict[str, Any] = {}
        self._temps: dict[str, Any] = {"t": None, "ent": "", "day": ""}
        if "m3b33" not in self.data["fixes"]:
            # Gasverträge aus Modul 3 (b31/b32): Brennwert, Grundpreis und abweichende Monate nachträglich richtigstellen
            for c in self.data["contracts"]:
                if c["sparte"] == "gas" and (c.get("tarif") == "aus Modul 3" or any(p.get("note") == "aus Modul 3" for p in c["periods"])):
                    done = L.fix_m3_import(c, self.data.get("gas_prev"))
                    if done:
                        self.core.log("info", "Modul 20: Gasvertrag aus Modul 3 berichtigt – " + ", ".join(done))
            self.data["fixes"].append("m3b33")
            self._save(0)
        if "vb46" not in self.data["fixes"]:
            done = L.fix_verbrauch(self.data["opts"]["verbrauch"])
            if done:
                self.core.log("info", "Modul 20: üblicher Jahresverbrauch berichtigt – " + ", ".join(L.SP_NAME[k] for k in done))
            self.data["fixes"].append("vb46")
            self._save(0)
        self.core.every(300, self._tick)
        await self._mirror()
        self.hass.async_create_task(self._energy_check())
        self.hass.async_create_task(self._temps_load())

    async def async_unload(self) -> None:
        self._save(0)

    def _save(self, delay: float = 3) -> None:
        self.store.async_delay_save(lambda: self.data, delay)
        self._ha_push()

    # ---- v0.9: Sensoren für Home Assistant (Kern: abr_ent.py, sensor.strom_waerme_abrechnung_…)
    def values(self) -> dict[str, Any]:
        if not self.data["opts"]["sensoren"]:
            return {"sensor": {}, "keys": []}
        if time.time() - self._vals_t > 240:
            try:
                self._vals = L.ha_values(self._view())
            except Exception:  # noqa: BLE001 - Sensoren sind ein Zusatz
                _LOGGER.exception("Modul 20: Werte für die Sensoren")
            self._vals_t = time.time()
        return self._vals

    def _ha_push(self) -> None:
        self._vals_t = 0.0
        f = self.hass.data.get(DOMAIN, {}).get("abr_push")
        if callable(f):
            try:
                f()
            except Exception:  # noqa: BLE001
                _LOGGER.debug("Modul 20: Sensoren nicht aktualisiert", exc_info=True)

    async def _energy_check(self) -> None:
        """Welche Preis-Entitäten nutzt das Energie-Dashboard von Home Assistant? Nur lesen, nie ändern."""
        try:
            from homeassistant.components.energy.data import async_get_manager
            mgr = await async_get_manager(self.hass)
            src = (mgr.data or {}).get("energy_sources") or []
        except Exception:  # noqa: BLE001 - Energie-Dashboard nicht eingerichtet oder andere HA-Version
            self._energy = {"ok": False}
            return
        self._energy = {"ok": True, "used": L.energy_used(src), "types": sorted({str(x.get("type")) for x in src if isinstance(x, dict)})}

    # ---- Preis-Anbieter für den Preisdienst des Kerns
    def _dyn_ct(self, when: datetime) -> float | None:
        tb = dienst(self.hass)
        try:
            return tb.current_ct(when) if tb is not None else None
        except Exception:  # noqa: BLE001
            return None

    def _dyn_avg(self) -> float | None:
        """Für Kosten und Hochrechnung eines dynamischen Vertrags: Ø Börsenpreis der letzten 30 Tage, gewichtet mit dem eigenen Bezug
        (ohne Aufschlag – den rechnet logic.py dazu). Ohne Vergleichsdaten der Preis der aktuellen Stunde wie bisher."""
        r = self._dyn.get("res")
        if r and r.get("abdeckung", 0) >= 70:
            return r["avg_ct"] - r.get("auf", 0.0)
        return self._dyn_ct(dt_util.now())

    def _dyn_src(self) -> dict[str, Any]:
        """Woher der Preis eines dynamischen Vertrags kommt: „30d“ = Ø der letzten 30 Tage (Energiebuch × Tibber), „stunde“ = aktuelle Stunde, „“ = keiner."""
        r = self._dyn.get("res")
        if r and r.get("abdeckung", 0) >= 70:
            return {"src": "30d", "tage": r.get("tage"), "abdeckung": r.get("abdeckung")}
        return {"src": "stunde" if self._dyn_ct(dt_util.now()) is not None else ""}

    # ---- v0.7: Ladungen aus Modul 8
    def _m8(self) -> tuple[list[str], list[dict[str, Any]]]:
        wb = self.hass.data.get(DOMAIN, {}).get("wallbox")
        if wb is None:
            return [], []
        try:
            names = [str(v.get("name") or "") for v in (getattr(wb, "cfg", None) or {}).get("vehicles") or []]
            return [n for n in names if n], list(wb.stats().get("sessions") or [])
        except Exception:  # noqa: BLE001 - Modul 8 darf die Seite nicht sperren
            _LOGGER.debug("Modul 20: Ladungen aus Modul 8 nicht lesbar", exc_info=True)
            return [], []

    def _solar_ct(self, today: date) -> float:
        """Bewertung des Solarstroms beim Laden zuhause: 0 €, entgangene Einspeisevergütung oder Bezugspreis laut Vertrag."""
        how = self.data["opts"]["solar"]
        if how == "null":
            return 0.0
        sp = "einspeisung" if how == "einsp" else "strom"
        return float((L.preis(self.data, sp, today, False, self._dyn_avg() if sp == "strom" else None) or {}).get("ct") or 0.0)

    def _car_entries(self, v: dict[str, Any], sessions: list[dict[str, Any]], solar_ct: float) -> list[dict[str, Any]]:
        if not v.get("m8") or v["antrieb"] not in ("elektro", "hybrid"):
            return v["eintraege"]
        orig = next((x for x in self.data["fahrzeuge"] if x["id"] == v["id"]), v)
        weg = L.weg_aus_m8(orig, self.data["fahrzeuge"], self._weg_rows())
        return sorted([*L.merge_m8(v["eintraege"], L.m8_entries(sessions, v["m8"], solar_ct)), *weg], key=lambda x: x["t"])

    def _weg_rows(self) -> list[dict[str, Any]]:
        """Unterwegs geladen, eingetragen in Modul 8."""
        return list((self.hass.data.get(DOMAIN, {}).get("away") or {}).get("rows") or [])

    def weg_fuer_m8(self) -> list[dict[str, Any]]:
        return L.weg_fuer_m8(self.data["fahrzeuge"], self._weg_rows())

    def mit_weg(self) -> dict[str, Any]:
        """Daten für das Energiebuch: dazu, was in Modul 8 als „Unterwegs“ eingetragen ist."""
        F = self.data["fahrzeuge"]
        return {**self.data, "fahrzeuge": [{**v, "eintraege": sorted([*v["eintraege"], *L.weg_aus_m8(v, F, self._weg_rows())], key=lambda x: x["t"])} for v in F]}

    async def _dyn_refresh(self) -> None:
        """Stundenvergleich dynamisch/fest: Netzbezug je Stunde aus dem Haus-Energiebuch, Börsenpreise je Stunde aus dem Tibber-Verlauf.
        Höchstens alle 6 Stunden, nur mit dynamischem Stromvertrag. Ohne Energiebuch oder Tibber bleibt der Vergleich leer."""
        st = self.hass.data.get(DOMAIN, {})
        today = _now().date()
        c = L.active_contract(self.data["contracts"], "strom", today)
        p = L.period_at(c, today) if c else None
        tb, eb = dienst(self.hass), st.get("ebuch")
        if self._dyn["busy"] or not p or p.get("mode") != "dyn" or tb is None or eb is None or not getattr(tb, "connected", False):
            if not (p and p.get("mode") == "dyn"):
                self._dyn.update(t=time.time(), res=None)
            return
        if time.time() - self._dyn["t"] < 6 * 3600 and self._dyn["res"] is not None:
            return
        self._dyn["busy"] = True
        try:
            d0 = today - timedelta(days=30)
            q = eb.query(d0.isoformat(), today.isoformat(), "hour")
            i = list(q.get("fields") or []).index("imp")
            hours: list[tuple[int, float]] = []
            for row in q.get("rows") or []:
                # Energiebuch zählt nach Ortszeit (Tag + Stunde), Tibber nach Zeitstempel: beides auf die volle Stunde in Sekunden
                ts = datetime.fromisoformat(f"{row['d']}T{int(row['h']):02d}:00").replace(tzinfo=dt_util.DEFAULT_TIME_ZONE).timestamp()
                hours.append((int(ts) // 3600 * 3600, float(row["v"][i])))
            prices = await tb.async_history(dt_util.start_of_local_day(datetime.combine(d0, datetime.min.time())), dt_util.start_of_local_day(datetime.combine(today, datetime.min.time())))
            u = L.unit_price(c, today, 0.0) or {}
            auf = (u.get("ct") or 0.0)  # mit Börsenpreis 0 bleibt genau der Aufschlag (brutto) übrig
            res = L.dyn_compare(hours, prices, auf, u.get("grund", 0.0), self.data["opts"].get("vgl"))
            if res:
                res["auf"] = round(auf, 4)
                res["von"] = d0.isoformat()
            self._dyn.update(t=time.time(), res=res)
        except Exception:  # noqa: BLE001 - der Vergleich ist ein Zusatz
            _LOGGER.debug("Modul 20: Vergleich dynamisch/fest nicht möglich", exc_info=True)
            self._dyn.update(t=time.time())
        finally:
            self._dyn["busy"] = False

    def preis(self, sparte: str, when: datetime, mit_grundpreis: bool = False) -> dict[str, Any] | None:
        dyn = self._dyn_ct(when) if sparte == "strom" else None
        return L.preis(self.data, sparte, when.date(), mit_grundpreis, dyn)

    def preis_mit(self, sparte: str, when: datetime, basis_ct: float | None) -> dict[str, Any] | None:
        """Wie preis(), aber ein dynamischer Vertrag rechnet mit dem übergebenen Preis (für vergangene Stunden: der von damals)."""
        return L.preis(self.data, sparte, when.date(), False, basis_ct)

    # ---- Haus-Werte: fester Vertragspreis für alle Module (Konzept F, Entscheidung 4)
    async def _mirror(self) -> list[str]:
        """Strompreis und Einspeisevergütung aus dem Vertrag in die Haus-Werte schreiben. Der Stand davor wird gemerkt und beim Ausschalten zurückgegeben."""
        haus = self.hass.data.get(DOMAIN, {}).get("haus")
        if haus is None:
            return []
        cur = dict((getattr(haus, "data", None) or {}).get("price") or {})
        today = _now().date()
        want: dict[str, Any] = {}
        if self.data["opts"]["mirror"]:
            s = L.active_contract(self.data["contracts"], "strom", today)
            u = L.unit_price(s, today) if s else None
            if u and not u["dyn"] and u["ct"] is not None:
                want.update(price=round(min(100.0, u["ct"]), 2), price_mode="fix")
            e = L.active_contract(self.data["contracts"], "einspeisung", today)
            u = L.unit_price(e, today) if e else None
            if u and u["ct"] is not None:
                want.update(feed=round(min(100.0, u["ct"]), 2), feed_mode="fix")
        gas_want = None
        if self.data["opts"]["mirror"]:
            g = L.active_contract(self.data["contracts"], "gas", today)
            if g is not None and g["periods"]:
                gas_want = L.gas_mirror(g, today)
        await self._mirror_gas(haus, gas_want)
        prev = self.data.get("haus_prev") or {}
        # Was nicht mehr gespiegelt wird, bekommt seinen alten Wert zurück
        back = {k: v for k, v in prev.items() if k not in want and cur.get(k) != v}
        for k in list(prev):
            if k not in want:
                prev.pop(k)
        for k in want:
            prev.setdefault(k, cur.get(k))
        self.data["haus_prev"] = prev or None
        diff = {k: v for k, v in {**back, **want}.items() if cur.get(k) != v}
        if not diff:
            return []
        try:
            await haus.async_set({"price": diff})
        except Exception:  # noqa: BLE001 - Haus-Werte sind ein Zusatz, das Modul läuft auch ohne
            _LOGGER.exception("Modul 20: Haus-Werte konnten nicht aktualisiert werden")
            return []
        self._save()
        return sorted(diff)

    async def _mirror_gas(self, haus: Any, want: dict[str, Any] | None) -> None:
        """Gasvertrag → Haus-Werte „gas“ (Modul 3). Der Stand davor wird gemerkt und beim Ausschalten oder Löschen des Vertrags zurückgegeben."""
        cur = dict((getattr(haus, "data", None) or {}).get("gas") or {})
        gp = self.data.get("gas_prev")
        if want is None:
            if gp is None:
                return
            back = {k: gp[k] for k in L.GAS_KEYS if k in gp}
            self.data["gas_prev"] = None
        else:
            if gp is None:
                self.data["gas_prev"] = {k: cur.get(k) for k in L.GAS_KEYS if k in cur}
            back = {k: v for k, v in want.items() if cur.get(k) != v}
        if not back:
            return
        try:
            await haus.async_set({"gas": back})
        except Exception:  # noqa: BLE001
            _LOGGER.exception("Modul 20: Gaspreis für Modul 3 konnte nicht gesetzt werden")
            return
        self._save()

    def _gas_m3(self) -> dict[str, Any] | None:
        """Modul 3: ist ein Gaszähler eingerichtet? Dann zeigt die Vertragsseite „Modul 3 rechnet mit diesem Vertrag“."""
        haus = self.hass.data.get(DOMAIN, {}).get("haus")
        g = ((getattr(haus, "data", None) or {}).get("gas") or {}) if haus is not None else {}
        return {"ent": g.get("ent") or ""} if g else None

    def managed(self) -> dict[str, bool]:
        p = self.data.get("haus_prev") or {}
        return {"price": "price" in p, "feed": "feed" in p, "gas": self.data.get("gas_prev") is not None}

    # ---- Tagesstand der Zähler mit Sensor (0 Uhr) und Preiswechsel am Stichtag
    def _sensor_val(self, eid: str) -> float | None:
        st = self.hass.states.get(eid) if eid else None
        try:
            v = float(st.state) if st is not None else None
        except ValueError:
            return None
        return v if v is not None and v == v and v >= 0 else None

    def _meter_val(self, m: dict[str, Any]) -> float | None:
        """Zählerstand aus dem Sensor in der Einheit des Zählers: Wh und MWh → kWh, Liter → m³."""
        v = self._sensor_val(m["sensor"])
        if v is None:
            return None
        st = self.hass.states.get(m["sensor"])
        u = str((st.attributes or {}).get("unit_of_measurement") or "") if st is not None else ""
        return v * {"Wh": 0.001, "MWh": 1000.0, "L": 0.001}.get(u, 1.0)

    async def _tick(self, _now_: Any = None) -> None:
        self._ha_push()  # Preis der Stunde, Termine
        if int(time.time() // 300) % 12 == 0:
            self.hass.async_create_task(self._energy_check())
        if self._temps.get("day") != _now().date().isoformat():
            self.hass.async_create_task(self._temps_load())
        now = _now()
        day = now.date().isoformat()
        if day == self._day:
            return
        self._day = day
        ts = datetime.combine(now.date(), datetime.min.time())
        n = 0
        for m in self.data["meters"]:
            v = self._meter_val(m)
            if v is None:
                continue
            if L.check_reading(m, v, ts, now)["level"] == "bad":
                self.core.log("warn", f"Tagesstand von {m['name']} nicht gespeichert: {v} passt nicht zum Verlauf", m["sensor"])
                continue
            L.add_reading(m, L.clean_reading({"t": ts.isoformat(), "v": v, "src": "sensor"}))
            n += 1
        n += self._stock_from_sensors(now)
        if n:
            self._save()
        await self._mirror()  # Preisperiode kann heute wechseln
        await self._dyn_refresh()
        await self._remind(now)

    # ---- Ansicht für die Seite
    def _view(self) -> dict[str, Any]:
        now = _now()
        today = now.date()
        mets = {m["id"]: m for m in self.data["meters"]}
        cards: dict[str, Any] = {}
        if self._dyn["res"] is None and time.time() - self._dyn["t"] > 600:
            self.hass.async_create_task(self._dyn_refresh())
        for sp in L.SPARTEN:
            c = L.active_contract(self.data["contracts"], sp, today)
            if c is None:
                cards[sp] = None
                continue
            dyn = self._dyn_ct(dt_util.now()) if sp == "strom" else None
            avg = self._dyn_avg() if sp == "strom" else None
            u = L.unit_price(c, today, avg)
            if u is not None and u.get("dyn"):
                jetzt = L.unit_price(c, today, dyn)
                u = {**u, "jetzt": jetzt["ct"] if jetzt else None, **self._dyn_src()}
            start = L.billing_start(c, today)
            ms = [mets[i] for i in c["meters"] if i in mets]
            k = L.cost(c, L.abr_meters(ms, today), start, today + timedelta(days=1), avg) if ms else None
            try:
                fc = L.forecast(c, ms, today, self.data["opts"]["verbrauch"][sp], avg, self._temps.get("t") if sp == "gas" else None)
            except Exception:  # noqa: BLE001 - eine fehlerhafte Hochrechnung darf die Seite nicht sperren
                _LOGGER.exception("Modul 20: Hochrechnung %s", sp)
                fc = None
            cards[sp] = {"id": c["id"], "u": u, "eff": L.eff_price(c, today, self.data["opts"]["verbrauch"][sp], avg), "start": start.isoformat(), "cost": k, "term": L.term(c, today), "fc": fc}
        meters = []
        for m in self.data["meters"]:
            last = m["readings"][-1] if m["readings"] else None
            live = self._meter_val(m)
            meters.append({**{k: v for k, v in m.items() if k != "readings"}, "n": len(m["readings"]), "last": last, "live": live, "rate": L.rate(m),
                           "expect": L.expect(m, now), "rows": L.daily(m)[-40:][::-1], **self._gem_view(m, today), "used": [c["id"] for c in self.data["contracts"] if m["id"] in c["meters"]]})
        d_now, d_avg, d_src = self._dyn_ct(dt_util.now()), self._dyn_avg(), self._dyn_src()
        def u_of(c: dict[str, Any]) -> dict[str, Any] | None:
            if c["sparte"] != "strom":
                return L.unit_price(c, today)
            u = L.unit_price(c, today, d_avg)
            if u is not None and u.get("dyn"):
                j = L.unit_price(c, today, d_now)
                u = {**u, "jetzt": j["ct"] if j else None, **d_src}
            return u
        contracts = [{**c, "changes": L.price_changes(c), "term": L.term(c, today), "u": u_of(c),
                      "eff": L.eff_price(c, today, self.data["opts"]["verbrauch"][c["sparte"]], d_avg if c["sparte"] == "strom" else None),
                      "aktiv": (L.active_contract(self.data["contracts"], c["sparte"], today) or {}).get("id") == c["id"]} for c in self.data["contracts"]]
        haus = self.hass.data.get(DOMAIN, {}).get("haus")
        tol = self.data["opts"]["tol"]
        invs = []
        for c in self.data["contracts"]:
            ms = [mets[i] for i in c["meters"] if i in mets]
            fc = (cards.get(c["sparte"]) or {}).get("fc") if (cards.get(c["sparte"]) or {}).get("id") == c["id"] else None
            for r in c["rechnungen"]:
                try:
                    invs.append(L.invoice_view(c, ms, r, tol, today, fc))
                except Exception:  # noqa: BLE001
                    _LOGGER.exception("Modul 20: Rechnungsprüfung %s", r["id"])
        invs.sort(key=lambda x: x["bis"], reverse=True)
        cars = []
        m8_names, m8_ses = self._m8()
        sol = self._solar_ct(today)
        for v in self.data["fahrzeuge"]:
            v = {**v, "eintraege": self._car_entries(v, m8_ses, sol)}
            skm = self._sensor_val(v["sensor"])
            sst = self.hass.states.get(v["sensor"]) if v["sensor"] else None
            if skm is not None and sst is not None and (sst.attributes or {}).get("unit_of_measurement") == "mi":
                skm *= 1.609344  # Meilen → km
            y0 = today.replace(month=1, day=1)
            cars.append({**{k: x for k, x in v.items() if k != "eintraege"}, "eintraege": v["eintraege"][-60:][::-1], "n": len(v["eintraege"]), "km_live": skm,
                         "m8_n": sum(1 for e in v["eintraege"] if e["src"] == "modul8"),
                         "monat": L.vehicle_stats(v, today.replace(day=1), L.add_months(today.replace(day=1), 1), now, skm),
                         "jahr": L.vehicle_stats(v, y0, y0.replace(year=y0.year + 1), now, skm),
                         "d30": L.vehicle_stats(v, today - timedelta(days=90), today + timedelta(days=1), now, skm)})
        home_ct = (L.preis(self.data, "strom", today, False, self._dyn_avg()) or {}).get("ct")
        items = [{**{k: x for k, x in it.items() if k != "buchungen"}, "buchungen": it["buchungen"][-40:][::-1], "st": L.stock(it, today), "live": self._sensor_val(it["sensor"])} for it in self.data["vorraete"]]
        return {"now": now.isoformat(timespec="minutes"), "rechnungen": invs, "fahrzeuge": cars, "vorraete": items, "home_ct": home_ct,
                "notify_svc": sorted(n for n in (self.hass.services.async_services().get("notify") or {}) if n not in ("notify", "persistent_notification"))[:30] if hasattr(self.hass.services, "async_services") else [],
                "todos": sorted(s.entity_id for s in self.hass.states.async_all("todo"))[:20] if hasattr(self.hass.states, "async_all") else [], "today": today.isoformat(), "opts": self.data["opts"], "cards": cards, "contracts": contracts, "meters": meters,
                "events": L.events(self.data, today), "managed": self.managed(), "haus": dict((getattr(haus, "data", None) or {}).get("price") or {}),
                "tibber": self._dyn_ct(dt_util.now()) is not None, "m8": m8_names, "energy": self._energy, "max": self._is_max(), "m3gas": bool(self._m3_gas()), "imp_n": sum(1 for x in self._imp_items() if x["ok"]), "geraete": self._devices(today), "outdoor": self._temps.get("ent") or "", "muell": self._muell(), "muell_on": self.hass.data.get(DOMAIN, {}).get("muell") is not None, "ha_n": len(self._vals.get("keys") or []), "ents": bool(self.hass.data.get(DOMAIN, {}).get("abr_ent")), "gas_m3": self._gas_m3(), "dyncmp": self._dyn.get("res"), "sum": self._sum(cards),
                "ebuch": DOMAIN in self.hass.data and "ebuch" in self.hass.data[DOMAIN]}

    def _gem_view(self, m: dict[str, Any], today: Any) -> dict[str, Any]:
        """Gemeldete Stände mit dem eigenen Stand daneben und die Stichtage, für die gemeldet werden kann."""
        c = self._gem_contract(m, today)
        gem = []
        for x in reversed(m["gemeldet"]):
            chk = L.check_gemeldet(m, x, _now())
            gem.append({**x, "wert": L.abr_wert(m, x, today), "mess": chk.get("mess"), "diff": chk.get("diff")})
        return {"gemeldet": gem, "stich": L.stichtage(c, today) if c else []}

    def _gem_contract(self, m: dict[str, Any], today: Any) -> dict[str, Any] | None:
        c = L.active_contract(self.data["contracts"], L.ARTEN[m["art"]][0], today)
        return c if c is not None and m["id"] in c["meters"] else None

    @staticmethod
    def _sum(cards: dict[str, Any]) -> dict[str, Any]:
        """Banner: erwartetes Ergebnis über alle Sparten mit Abschlag (+ Guthaben, – Nachzahlung) und die Gutschrift der Einspeisung."""
        parts = [(sp, X["fc"]) for sp, X in cards.items() if X and X.get("fc") and X["fc"].get("ergebnis") is not None]
        e = cards.get("einspeisung")
        return {"ergebnis": round(sum(f["ergebnis"] for _, f in parts), 2) if parts else None, "lo": round(sum(f["erg_lo"] for _, f in parts), 2) if parts else None,
                "hi": round(sum(f["erg_hi"] for _, f in parts), 2) if parts else None, "teile": [sp for sp, _ in parts],
                "einspeisung": e["fc"]["total"] if e and e.get("fc") else None}

    def _need_admin(self, admin: bool) -> None:
        if not admin:
            raise ModulFehler("Nur Administratoren können Verträge und Zähler ändern.")

    def _meter(self, mid: Any) -> dict[str, Any]:
        m = next((x for x in self.data["meters"] if x["id"] == mid), None)
        if m is None:
            raise ModulFehler("Zähler nicht gefunden.")
        return m

    def _new_id(self, pre: str) -> str:
        have = {x["id"] for x in self.data["contracts"] + self.data["meters"]}
        while True:
            i = pre + secrets.token_hex(3)
            if i not in have:
                return i

    # ---- Befehle
    async def _c_get(self, data: dict[str, Any], admin: bool) -> Any:
        return self._view()

    async def _c_contract(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        raw = dict(data.get("contract") or {})
        if not raw.get("id"):
            raw["id"] = self._new_id("c")
        c = L.clean_contract(raw)
        if c is None:
            raise ModulFehler("Der Vertrag ist unvollständig (Sparte fehlt).")
        if not c["periods"]:
            raise ModulFehler("Bitte mindestens einen Preis mit „gültig ab“ angeben.")
        ids = {m["id"] for m in self.data["meters"]}
        c["meters"] = [m for m in c["meters"] if m in ids]
        cs = self.data["contracts"]
        i = next((k for k, x in enumerate(cs) if x["id"] == c["id"]), None)
        if i is None:
            if len(cs) >= 24:
                raise ModulFehler("Mehr als 24 Verträge sind nicht möglich.")
            cs.append(c)
        else:
            cs[i] = c
        self._save()
        ch = await self._mirror()
        return {**self._view(), "saved": c["id"], "mirrored": ch}

    async def _c_contract_del(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        n = len(self.data["contracts"])
        self.data["contracts"] = [c for c in self.data["contracts"] if c["id"] != data.get("id")]
        if len(self.data["contracts"]) == n:
            raise ModulFehler("Vertrag nicht gefunden.")
        self._save()
        await self._mirror()
        return self._view()

    async def _c_meter(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        raw = dict(data.get("meter") or {})
        old = next((x for x in self.data["meters"] if x["id"] == raw.get("id")), None)
        if not raw.get("id"):
            raw["id"] = self._new_id("m")
        raw["readings"] = old["readings"] if old else []
        raw["gemeldet"] = old["gemeldet"] if old else []
        m = L.clean_meter(raw)
        if m is None:
            raise ModulFehler("Bitte die Art des Zählers wählen.")
        if old:
            self.data["meters"][self.data["meters"].index(old)] = m
        else:
            if len(self.data["meters"]) >= 16:
                raise ModulFehler("Mehr als 16 Zähler sind nicht möglich.")
            self.data["meters"].append(m)
            sp = L.ARTEN[m["art"]][0]  # neuen Zähler gleich dem laufenden Vertrag der Sparte zuordnen
            c = L.active_contract(self.data["contracts"], sp, _now().date())
            if c is not None and m["id"] not in c["meters"]:
                c["meters"].append(m["id"])
        self._save()
        return {**self._view(), "saved": m["id"]}

    async def _c_meter_del(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        m = self._meter(data.get("id"))
        self.data["meters"].remove(m)
        for c in self.data["contracts"]:
            c["meters"] = [x for x in c["meters"] if x != m["id"]]
        self._save()
        return self._view()

    def _parse(self, data: dict[str, Any]) -> tuple[dict[str, Any], float, datetime]:
        m = self._meter(data.get("id"))
        try:
            v = float(data.get("v"))
        except (TypeError, ValueError) as e:
            raise ModulFehler("Bitte einen Zählerstand als Zahl eingeben.") from e
        ts = L.parse_ts(data.get("t")) or _now().replace(second=0, microsecond=0)
        if v < 0:
            raise ModulFehler("Ein Zählerstand kann nicht negativ sein.")
        return m, v, ts

    async def _c_check(self, data: dict[str, Any], admin: bool) -> Any:
        """Prüfung beim Tippen, ohne zu speichern."""
        m, v, ts = self._parse(data)
        return L.check_reading(m, v, ts, _now())

    async def _c_read(self, data: dict[str, Any], admin: bool) -> Any:
        """Ablesung speichern. Ablesen dürfen alle Nutzer, Warnungen brauchen eine Bestätigung (force)."""
        m, v, ts = self._parse(data)
        chk = L.check_reading(m, v, ts, _now())
        if chk["level"] == "bad" or (chk["level"] == "warn" and not data.get("force")):
            return {"check": chk, "saved": False}
        from custom_components.fenster_heizung.verlauf import WHO
        r = L.clean_reading({"t": ts.isoformat(), "v": v, "src": data.get("src") if data.get("src") in ("manuell", "nfc", "foto", "rechnung") else "manuell", "who": WHO.get(""), "note": data.get("note")})
        L.add_reading(m, r)
        self._save()
        return {**self._view(), "check": chk, "saved": True}

    async def _c_read_del(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        m = self._meter(data.get("id"))
        n = len(m["readings"])
        m["readings"] = [r for r in m["readings"] if r["t"] != data.get("t")]
        if len(m["readings"]) == n:
            raise ModulFehler("Ablesung nicht gefunden.")
        self._save()
        return self._view()

    # ---- Gemeldete Stände: damit rechnet die Jahresabrechnung am Stichtag
    def _gem_parse(self, data: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
        m, v, ts = self._parse(data)
        x = next(iter(L.clean_gemeldet([{**data, "v": v, "t": ts.isoformat()}])), None)
        c = self._gem_contract(m, _now().date())
        if c is None:
            raise ModulFehler("Der Zähler gehört zu keinem laufenden Vertrag. Ordne ihn zuerst beim Vertrag zu.")
        if x is None or x["d"] not in [*(s["d"] for s in L.stichtage(c, _now().date())), *(y["d"] for y in m["gemeldet"])]:
            raise ModulFehler("Bitte den Stichtag wählen.")
        return m, x

    async def _c_gem_check(self, data: dict[str, Any], admin: bool) -> Any:
        """Prüfung beim Tippen, ohne zu speichern. eur: Wert der Abweichung zum Arbeitspreis."""
        m, x = self._gem_parse(data)
        chk = L.check_gemeldet(m, x, _now())
        today = _now().date()
        c = self._gem_contract(m, today)
        u = L.unit_price(c, today, self._dyn_avg() if c["sparte"] == "strom" else None)
        if chk.get("diff") is not None and u and u.get("ct") is not None:
            chk["eur"] = round(abs(chk["diff"]) * u["ct"] / 100 * (L.gas_factor(c) if c["sparte"] == "gas" else 1), 2)
        return chk

    async def _c_gem(self, data: dict[str, Any], admin: bool) -> Any:
        """Gemeldeten Stand speichern (je Stichtag einer). Ohne Sensor zählt er auch als Ablesung am Ablesetag."""
        self._need_admin(admin)
        m, x = self._gem_parse(data)
        chk = L.check_gemeldet(m, x, _now())
        if chk["level"] == "bad" or (chk["level"] == "warn" and not data.get("force")):
            return {"check": chk, "saved": False}
        self._gem_weg(m, x["d"])
        if not m["sensor"] and not any(r["t"][:10] == x["t"][:10] and abs(r["v"] - x["v"]) < 1e-9 for r in m["readings"]):
            from custom_components.fenster_heizung.verlauf import WHO  # noqa: PLC0415
            L.add_reading(m, L.clean_reading({"t": x["t"], "v": x["v"], "src": "manuell", "gm": x["d"], "who": WHO.get(""), "note": "dem Versorger gemeldet"}))
        m["gemeldet"] = L.clean_gemeldet([*m["gemeldet"], x])
        self._save()
        return {**self._view(), "check": chk, "saved": True}

    @staticmethod
    def _gem_weg(m: dict[str, Any], d: str) -> None:
        m["gemeldet"] = [y for y in m["gemeldet"] if y["d"] != d]
        m["readings"] = [r for r in m["readings"] if r.get("gm") != d]

    async def _c_gem_del(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        m = self._meter(data.get("id"))
        if not any(y["d"] == data.get("d") for y in m["gemeldet"]):
            raise ModulFehler("Gemeldeter Stand nicht gefunden.")
        self._gem_weg(m, data["d"])
        self._save()
        return self._view()

    async def _c_swap(self, data: dict[str, Any], admin: bool) -> Any:
        """Zählerwechsel: Endstand des alten und Anfangsstand des neuen Zählers, neue Nummer und Eichfrist."""
        self._need_admin(admin)
        m = self._meter(data.get("id"))
        ts = L.parse_ts(data.get("t")) or _now().replace(second=0, microsecond=0)
        try:
            end, start = float(data.get("end")), float(data.get("start") or 0)
        except (TypeError, ValueError) as e:
            raise ModulFehler("Bitte Endstand und Anfangsstand als Zahl eingeben.") from e
        if m["readings"] and (ts.isoformat(timespec="minutes") <= m["readings"][-1]["t"]):
            raise ModulFehler("Der Wechsel muss nach der letzten Ablesung liegen.")
        chk = L.check_reading(m, end, ts, _now())
        if chk["level"] == "bad":
            raise ModulFehler(f"Endstand: {chk['msg']}")
        L.add_reading(m, L.clean_reading({"t": ts.isoformat(), "v": end, "src": "manuell", "note": "Endstand vor Zählerwechsel"}))
        L.add_reading(m, L.clean_reading({"t": (ts + timedelta(minutes=1)).isoformat(), "v": start, "src": "start", "start": True, "note": "Anfangsstand neuer Zähler"}))
        if data.get("nr") is not None:
            m["nr"] = L._t(data.get("nr"), 30)  # noqa: SLF001
        if data.get("eich"):
            m["eich"] = int(L._f(data.get("eich"), 0, 2100, 0))  # noqa: SLF001
        self._save()
        return self._view()

    async def _c_opts(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        o = data.get("opts") if isinstance(data.get("opts"), dict) else {}
        cur = self.data["opts"]
        merged = {**cur, **{k: o[k] for k in ("mirror", "notify", "remind", "tol", "todo", "solar", "sensoren", "muell", "vgl") if k in o},
                  "verbrauch": {**cur["verbrauch"], **(o.get("verbrauch") if isinstance(o.get("verbrauch"), dict) else {})}}
        self.data["opts"] = L.clean_data({"opts": merged})["opts"]
        self._save()
        if self.data["opts"]["vgl"] != cur["vgl"]:
            self._dyn["t"] = 0.0
            await self._dyn_refresh()
        ch = await self._mirror()
        return {**self._view(), "mirrored": ch}

    def _contract(self, cid: Any) -> dict[str, Any]:
        c = next((x for x in self.data["contracts"] if x["id"] == cid), None)
        if c is None:
            raise ModulFehler("Vertrag nicht gefunden.")
        return c

    async def _c_abplan(self, data: dict[str, Any], admin: bool) -> Any:
        """Abschlag ändern: neuer Betrag ab einem Tag (Rhythmus, Fälligkeitstag). del=True entfernt die Änderung an diesem Tag."""
        self._need_admin(admin)
        c = self._contract(data.get("id"))
        ab = L.parse_date(data.get("ab"))
        if ab is None:
            raise ModulFehler("Bitte „gültig ab“ als Datum angeben.")
        rest = [x for x in c["abplan"] if x["ab"] != ab.isoformat()]
        if not data.get("del"):
            rest.append({"ab": ab.isoformat(), "betrag": data.get("betrag"), "rhythmus": data.get("rhythmus") or c["abschlag"]["rhythmus"], "tag": data.get("tag") or c["abschlag"]["tag"], "note": data.get("note")})
        c["abplan"] = L.clean_abplan(rest)
        cur = L.abschlag_at(c, _now().date())
        c["abschlag"] = {"betrag": cur["betrag"], "rhythmus": cur["rhythmus"], "tag": cur["tag"]}  # der heute gültige Abschlag steht auch im Vertrag
        self._save()
        return self._view()

    async def _c_pay(self, data: dict[str, Any], admin: bool) -> Any:
        """Zahlung buchen: am Tag eines geplanten Abschlags ersetzt sie ihn (0 € = ausgefallen), sonst Sonderzahlung."""
        self._need_admin(admin)
        c = self._contract(data.get("id"))
        if not L.parse_date(data.get("d")):
            raise ModulFehler("Bitte das Datum der Zahlung angeben.")
        try:
            float(data.get("betrag"))
        except (TypeError, ValueError) as e:
            raise ModulFehler("Bitte den Betrag als Zahl eingeben.") from e
        c["zahlungen"] = L.clean_pays([x for x in c["zahlungen"] if x["d"] != str(data.get("d"))[:10]] + [{"d": data.get("d"), "betrag": data.get("betrag"), "note": data.get("note")}])
        self._save()
        return self._view()

    async def _c_pay_del(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        c = self._contract(data.get("id"))
        n = len(c["zahlungen"])
        c["zahlungen"] = [x for x in c["zahlungen"] if x["d"] != data.get("d")]
        if len(c["zahlungen"]) == n:
            raise ModulFehler("Buchung nicht gefunden.")
        self._save()
        return self._view()

    async def _c_vgl(self, data: dict[str, Any], admin: bool) -> Any:
        """Fester Vergleichspreis für den dynamischen Stromvertrag (leer = kein Vergleich)."""
        self._need_admin(admin)
        self.data["opts"]["vgl"] = L.clean_data({"opts": {"vgl": data.get("vgl") or {}}})["opts"]["vgl"]
        self._save()
        self._dyn["t"] = 0.0
        await self._dyn_refresh()
        return self._view()

    # ---- v0.5 Rechnungen und Belege
    def _beleg_dir(self) -> str:
        return self.hass.config.path("strom_waerme", "belege")

    async def _beleg_put(self, cid: str, iid: str, raw: dict[str, Any]) -> dict[str, Any]:
        typ = str(raw.get("type") or "")
        ext = BELEG_EXT.get(typ)
        if ext is None:
            raise ModulFehler("Als Beleg gehen PDF, JPG, PNG, HEIC oder WebP.")
        try:
            blob = base64.b64decode(str(raw.get("data") or ""), validate=True)
        except (ValueError, TypeError) as e:
            raise ModulFehler("Der Beleg ließ sich nicht lesen.") from e
        if not blob or len(blob) > BELEG_MAX:
            raise ModulFehler("Der Beleg ist größer als 3 MB. Fotos werden vorher verkleinert, bei PDF bitte eine kleinere Datei wählen.")
        name = f"{cid}_{iid}.{ext}"
        folder = self._beleg_dir()

        def _write() -> None:
            os.makedirs(folder, exist_ok=True)
            for old in os.listdir(folder):  # alter Beleg derselben Rechnung mit anderer Endung
                if old.startswith(f"{cid}_{iid}.") and old != name:
                    os.remove(os.path.join(folder, old))
            with open(os.path.join(folder, name), "wb") as fh:
                fh.write(blob)
        await self.hass.async_add_executor_job(_write)
        return {"name": L._t(raw.get("name"), 80) or name, "file": name, "size": len(blob), "type": typ}  # noqa: SLF001

    async def _beleg_del(self, b: dict[str, Any] | None) -> None:
        if not b or not b.get("file"):
            return
        path = os.path.join(self._beleg_dir(), b["file"])
        await self.hass.async_add_executor_job(lambda: os.path.exists(path) and os.remove(path))

    def _inv(self, cid: Any, iid: Any) -> tuple[dict[str, Any], dict[str, Any]]:
        c = self._contract(cid)
        r = next((x for x in c["rechnungen"] if x["id"] == iid), None)
        if r is None:
            raise ModulFehler("Rechnung nicht gefunden.")
        return c, r

    async def _c_inv(self, data: dict[str, Any], admin: bool) -> Any:
        """Rechnung anlegen oder ändern, optional mit neuem Beleg (Base64)."""
        self._need_admin(admin)
        c = self._contract(data.get("cid"))
        raw = dict(data.get("inv") or {})
        old = next((x for x in c["rechnungen"] if x["id"] == raw.get("id")), None)
        if not raw.get("id"):
            raw["id"] = "r" + secrets.token_hex(3)
        raw["beleg"] = old["beleg"] if old else None
        raw["gelernt"] = old["gelernt"] if old else False
        r = L.clean_invoice(raw)
        if r is None:
            raise ModulFehler("Bitte den Zeitraum der Rechnung angeben (von und bis).")
        if isinstance(data.get("beleg"), dict) and data["beleg"].get("data"):
            await self._beleg_del(r["beleg"])
            r["beleg"] = await self._beleg_put(c["id"], r["id"], data["beleg"])
        elif data.get("beleg_del"):
            await self._beleg_del(r["beleg"])
            r["beleg"] = None
        c["rechnungen"] = sorted([x for x in c["rechnungen"] if x["id"] != r["id"]] + [r], key=lambda x: x["bis"])[-30:]
        self._save()
        return {**self._view(), "saved": r["id"]}

    async def _c_inv_del(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        c, r = self._inv(data.get("cid"), data.get("id"))
        await self._beleg_del(r["beleg"])
        c["rechnungen"].remove(r)
        self._save()
        return self._view()

    async def _c_inv_learn(self, data: dict[str, Any], admin: bool) -> Any:
        """Aus der Rechnung lernen: Brennwert/Zustandszahl, neuer Abschlag ab dem nächsten Termin, Zählerstände als Ablesung (Quelle Rechnung)."""
        self._need_admin(admin)
        c, r = self._inv(data.get("cid"), data.get("id"))
        keys = set(data.get("keys") or [])
        today = _now().date()
        done = []
        if "bw" in keys and c["sparte"] == "gas" and r["brennwert"]:
            c["brennwert"], c["zustand"] = r["brennwert"], r["zustand"] or c["zustand"]
            done.append("Brennwert")
        if "ab" in keys and r["neu_abschlag"]:
            cur = L.abschlag_at(c, today)
            nx = next((x for x in L.schedule(c, today + timedelta(days=1), L.add_months(today, 4)) if x["src"] == "plan"), None)
            ab = nx["d"] if nx else L.add_months(today.replace(day=1), 1).replace(day=cur["tag"]).isoformat()
            c["abplan"] = L.clean_abplan([x for x in c["abplan"] if x["ab"] != ab] + [{"ab": ab, "betrag": r["neu_abschlag"], "rhythmus": cur["rhythmus"], "tag": cur["tag"], "note": "laut Rechnung"}])
            done.append("Abschlag")
        if "st" in keys:
            mets = [m for m in self.data["meters"] if m["id"] in c["meters"] and m["art"] != "garten"]
            if len(mets) == 1:
                m = mets[0]
                for d, v in ((r["von"], r["anfang"]), (L.parse_date(r["bis"]) + timedelta(days=1), r["ende"])):
                    if v is None:
                        continue
                    ts = L._day0(L.parse_date(d))  # noqa: SLF001
                    near = any(abs((L.parse_ts(x["t"]) - ts).total_seconds()) < 86400 for x in m["readings"])
                    if not near and L.check_reading(m, v, ts, _now())["level"] != "bad":
                        L.add_reading(m, L.clean_reading({"t": ts.isoformat(), "v": v, "src": "rechnung", "note": "laut Rechnung"}))
                done.append("Zählerstände")
        r["gelernt"] = True
        self._save()
        return {**self._view(), "done": done}

    async def _c_beleg_get(self, data: dict[str, Any], admin: bool) -> Any:
        _, r = self._inv(data.get("cid"), data.get("id"))
        b = r["beleg"]
        if not b:
            raise ModulFehler("Zu dieser Rechnung gibt es keinen Beleg.")
        path = os.path.join(self._beleg_dir(), b["file"])

        def _read() -> bytes | None:
            if not os.path.exists(path):
                return None
            with open(path, "rb") as fh:
                return fh.read()
        blob = await self.hass.async_add_executor_job(_read)
        if blob is None:
            raise ModulFehler("Die Datei des Belegs fehlt (Ordner strom_waerme/belege).")
        return {"name": b["name"], "type": b["type"], "data": base64.b64encode(blob).decode()}

    # ---- v0.5 Fahrtkosten
    def _car(self, vid: Any) -> dict[str, Any]:
        v = next((x for x in self.data["fahrzeuge"] if x["id"] == vid), None)
        if v is None:
            raise ModulFehler("Fahrzeug nicht gefunden.")
        return v

    # ---- 1.1: Gas aus Modul 3 übernehmen
    def _m3_gas(self) -> dict[str, Any] | None:
        """Modul 3 hat einen Gaszähler mit eigenen Preisen, Modul 20 noch keinen Gasvertrag? Dann lässt sich beides übernehmen."""
        if any(c["sparte"] == "gas" for c in self.data["contracts"]):
            return None
        haus = self.hass.data.get(DOMAIN, {}).get("haus")
        g = dict(((getattr(haus, "data", None) or {}).get("gas") or {})) if haus is not None else {}
        if not g.get("ent"):
            return None
        st = self.hass.states.get(g["ent"])
        u = str((st.attributes or {}).get("unit_of_measurement") or "").replace("m3", "m³") if st is not None else ""
        return {**g, "unit": u, "sensor_ok": u in ("m³", "L"), "name": str((st.attributes or {}).get("friendly_name") or g["ent"]) if st is not None else g["ent"]}

    async def _m3_reads(self, eid: str, unit: str, months: int = 36) -> list[dict[str, Any]]:
        """Monatsstände aus der Langzeitstatistik von Home Assistant (state am Ende jedes Monats)."""
        now = dt_util.now()
        start = (now.replace(day=1, hour=0, minute=0, second=0, microsecond=0) - timedelta(days=31 * months)).replace(day=1)
        try:
            from homeassistant.components.recorder import get_instance
            from homeassistant.components.recorder.statistics import statistics_during_period

            def job() -> dict[str, list[Any]]:
                return statistics_during_period(self.hass, dt_util.as_utc(start), dt_util.as_utc(now), {eid}, "month", None, {"state"})

            res = await get_instance(self.hass).async_add_executor_job(job)
        except Exception:  # noqa: BLE001 - ohne Recorder oder ohne Statistik gibt es keine Stände
            _LOGGER.debug("Modul 20: Statistik für %s nicht lesbar", eid, exc_info=True)
            return []
        rows = []
        tz = dt_util.DEFAULT_TIME_ZONE
        for x in (res or {}).get(eid) or []:
            try:
                t = x.get("end") or x["start"]
                t = datetime.fromtimestamp(t, tz) if isinstance(t, (int, float)) else (t if isinstance(t, datetime) else datetime.fromisoformat(str(t))).astimezone(tz)
                if x.get("end") is None:
                    t = (t.replace(day=28) + timedelta(days=4)).replace(day=1)
                if t > now:
                    continue  # laufender Monat: der Tagesstand kommt wie gewohnt aus dem Sensor
                rows.append((t, float(x["state"])))
            except (KeyError, TypeError, ValueError):
                continue
        return L.stats_readings(rows, L.UNIT_F.get(unit, 1.0))

    async def _c_m3(self, data: dict[str, Any], admin: bool) -> Any:
        """Gas aus Modul 3 übernehmen: ohne go nur die Vorschau, mit go anlegen. Modul 3 bekommt danach den Vertrag zurück (gespiegelt)."""
        self._need_admin(admin)
        g = self._m3_gas()
        if g is None:
            raise ModulFehler("In Modul 3 ist kein Gaszähler eingerichtet, oder Modul 20 hat schon einen Gasvertrag.")
        today = _now().date()
        reads = await self._m3_reads(g["ent"], g["unit"]) if g["sensor_ok"] else []
        r = L.from_modul3(g, today, "c" + secrets.token_hex(3), "m" + secrets.token_hex(3), reads, g["sensor_ok"])
        c, m = r["contract"], r["meter"]
        if not data.get("go"):
            u = L.unit_price(c, today) or {}
            return {"preview": {"beginn": c["beginn"], "abr": c["abr"], "perioden": [{"ab": p["ab"], "ap": p["ap"], "gp": p["gp"], "brutto": p["brutto"], "ust": p["ust"]} for p in c["periods"]],
                                "ct": u.get("ct"), "grund": u.get("grund"), "brennwert": c["brennwert"], "zustand": c["zustand"], "abschlag": c["abschlag"], "abplan": c["abplan"],
                                "sensor": m["sensor"], "sensor_name": g["name"], "unit": g["unit"], "n_reads": len(m["readings"]),
                                "von": m["readings"][0]["t"][:10] if m["readings"] else None, "bis": m["readings"][-1]["t"][:10] if m["readings"] else None,
                                "monate_abweichend": r["monate_abweichend"]}}
        self.data["meters"].append(m)
        self.data["contracts"].append(c)
        self._save()
        await self._mirror()
        return {**self._view(), "saved": c["id"]}

    # ---- 1.3: genauer rechnen – Außentemperatur (Modul 9) und Gerätestrom (Modul 4)
    def _outdoor(self) -> str:
        d = self.hass.data.get(DOMAIN, {})
        lay = ((d.get("layout") or {}).get("wx") or {}) if isinstance(d.get("layout"), dict) else {}
        H = (getattr(d.get("haus"), "data", None) or {}) if d.get("haus") is not None else {}
        return str(lay.get("outdoor") or (H.get("wx") or {}).get("outdoor") or "")

    async def _temps_load(self) -> None:
        """Tagesmittel der Außentemperatur der letzten 130 Tage aus der Langzeitstatistik (Außenfühler aus Modul 9 bzw. Haus-Werten)."""
        eid = self._outdoor()
        self._temps = {"t": None, "ent": eid, "day": _now().date().isoformat()}
        if not eid or not any(c["sparte"] == "gas" for c in self.data["contracts"]):
            return
        now = dt_util.now()
        start = (now - timedelta(days=130)).replace(hour=0, minute=0, second=0, microsecond=0)
        try:
            from homeassistant.components.recorder import get_instance
            from homeassistant.components.recorder.statistics import statistics_during_period

            def job() -> dict[str, list[Any]]:
                return statistics_during_period(self.hass, dt_util.as_utc(start), dt_util.as_utc(now), {eid}, "day", None, {"mean"})

            res = await get_instance(self.hass).async_add_executor_job(job)
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Modul 20: Außentemperatur %s nicht lesbar", eid, exc_info=True)
            return
        tz, out = dt_util.DEFAULT_TIME_ZONE, {}
        for x in (res or {}).get(eid) or []:
            try:
                t = x["start"]
                t = datetime.fromtimestamp(t, tz) if isinstance(t, (int, float)) else (t if isinstance(t, datetime) else datetime.fromisoformat(str(t))).astimezone(tz)
                if x.get("mean") is not None:
                    out[t.date().isoformat()] = round(float(x["mean"]), 2)
            except (KeyError, TypeError, ValueError):
                continue
        self._temps["t"] = out or None
        self._ha_push()

    def _devices(self, today: Any) -> dict[str, Any] | None:
        """Modul 4: Strom je Gerät im laufenden Abrechnungszeitraum des Stromvertrags."""
        gm = self.hass.data.get(DOMAIN, {}).get("geraete")
        c = L.active_contract(self.data["contracts"], "strom", today)
        if gm is None or c is None:
            return None
        try:
            names = {d["id"]: d["name"] for d in (gm._cfg().get("devices") or [])}  # noqa: SLF001
            days = dict(getattr(gm, "days", {}) or {})
        except Exception:  # noqa: BLE001
            return None
        if not names:
            return None
        s, _e = L.bounds(c, today)
        mets = {m["id"]: m for m in self.data["meters"]}
        k = L.cost(c, [mets[i] for i in c["meters"] if i in mets], s, today + timedelta(days=1)) if c["meters"] else None
        return L.device_split(days, names, s, today + timedelta(days=1), (k or {}).get("menge"))

    def _muell(self) -> dict[str, Any] | None:
        """Modul 17: Leerungen und Zusatzkosten Restmüll, dazu die Grundgebühr aus den Einstellungen von Modul 20."""
        mm = self.hass.data.get(DOMAIN, {}).get("muell")
        info = None
        if mm is not None and hasattr(mm, "cost_info"):
            try:
                info = mm.cost_info()
            except Exception:  # noqa: BLE001
                info = None
        if mm is None:
            return None
        return L.muell_costs(info, self.data["opts"]["muell"]["grund"])

    # ---- 1.2: aus den Modulen übernehmen (Strom, Einspeisung, Gas, Fahrzeuge)
    def _unit(self, eid: str) -> str:
        st = self.hass.states.get(eid) if eid else None
        return str((st.attributes or {}).get("unit_of_measurement") or "").replace("m3", "m³") if st is not None else ""

    def _fname(self, eid: str) -> str:
        st = self.hass.states.get(eid) if eid else None
        return str((st.attributes or {}).get("friendly_name") or eid) if st is not None else eid

    def _imp_items(self) -> list[dict[str, Any]]:
        """Was sich aus den anderen Modulen übernehmen lässt. ok = möglich, on = vorausgewählt."""
        d = self.hass.data.get(DOMAIN, {})
        H = (getattr(d.get("haus"), "data", None) or {}) if d.get("haus") is not None else {}
        en, pr = (H.get("energy") or {}).get("ent") or {}, H.get("price") or {}
        arts = {m["art"] for m in self.data["meters"]}
        sps = {c["sparte"] for c in self.data["contracts"]}
        out: list[dict[str, Any]] = []
        for key, art, ek, nm in (("zb", "strom_bezug", "imp", "Stromzähler Bezug"), ("ze", "strom_einsp", "exp", "Stromzähler Einspeisung")):
            eid, u = en.get(ek) or "", self._unit(en.get(ek) or "")
            if art in arts:
                continue
            ok = bool(eid) and u in ("kWh", "Wh", "MWh")
            out.append({"k": key, "g": "zaehler", "t": nm, "s": f"{self._fname(eid)} · Monatsstände aus der Statistik" if ok else ("Sensor misst nicht in kWh" if eid else "In Modul 3 unter Haus → Energiequellen kein Zähler gewählt"),
                        "src": "Modul 3 · Energiequellen", "ok": ok, "on": ok, "eid": eid, "unit": u})
        if "strom" not in sps:
            an = direkt(self.hass)
            dyn, anb = an is not None, NAMEN[an[0]] if an else ""
            fix = pr.get("price_mode", "fix") == "fix"
            ok = dyn or (fix and float(pr.get("price") or 0) > 0)
            out.append({"k": "vs", "g": "vertrag", "t": "Stromvertrag", "s": f"{anb} · Endpreis des Anbieters" if dyn else f"Festpreis {L._n(float(pr.get('price') or 0), 2)} ct/kWh" if ok else "Preis kommt aus einem Sensor – bitte selbst anlegen",
                        "src": f"Modul 14 · {anb}" if dyn else "Haus-Werte", "ok": ok, "on": ok, "dyn": dyn, "anb": anb, "ct": float(pr.get("price") or 0)})
        if "einspeisung" not in sps:
            ok = pr.get("feed_mode", "fix") == "fix" and float(pr.get("feed") or 0) > 0
            out.append({"k": "ve", "g": "vertrag", "t": "Einspeisevergütung", "s": f"{L._n(float(pr.get('feed') or 0), 2)} ct/kWh" if ok else "Keine feste Vergütung in den Haus-Werten",
                        "src": "Haus-Werte", "ok": ok, "on": ok, "ct": float(pr.get("feed") or 0)})
        g = self._m3_gas()
        if g is not None:
            out.append({"k": "gas", "g": "vertrag", "t": "Gasvertrag und Gaszähler", "s": f"{self._fname(g['ent'])} · Preise, Brennwert, Abschlag" + ("" if g["sensor_ok"] else " · Zähler ohne Sensor (kWh)"),
                        "src": "Modul 3 · Gaszähler", "ok": True, "on": True})
        wb = d.get("wallbox")
        have = {v.get("m8") for v in self.data["fahrzeuge"]} | {v["name"] for v in self.data["fahrzeuge"]}
        for v in ((getattr(wb, "cfg", None) or {}).get("vehicles") or []) if wb is not None else []:
            if v.get("name") in have:
                continue
            odo = (v.get("ent") or {}).get("odo") or ""
            out.append({"k": "car:" + str(v.get("id")), "g": "fahrzeug", "t": str(v.get("name")), "s": " · ".join(x for x in (f"Akku {L._n(v['cap'], 1)} kWh" if v.get("cap") else "", "Kilometerstand " + self._fname(odo) if odo else "ohne Kilometer-Sensor", "Ladungen verknüpft") if x),
                        "src": "Modul 8 · Wallbox", "ok": len(self.data["fahrzeuge"]) < 8, "on": bool(v.get("cap") or odo), "v": v})  # Gastfahrzeuge ohne Daten nicht vorauswählen
        return out

    async def _c_imp(self, data: dict[str, Any], admin: bool) -> Any:
        """Ohne go: Liste, was sich übernehmen lässt. Mit go und keys: anlegen – erst Zähler, dann Verträge (mit den Zählern verknüpft), dann Fahrzeuge."""
        self._need_admin(admin)
        items = self._imp_items()
        if not data.get("go"):
            return {"items": [{k: v for k, v in x.items() if k not in ("v", "eid", "unit", "ct", "dyn")} for x in items]}
        want = {str(k) for k in data.get("keys") or []}
        sel = [x for x in items if x["ok"] and x["k"] in want]
        if not sel:
            raise ModulFehler("Nichts ausgewählt.")
        today = _now().date()
        done: list[str] = []
        new_m: dict[str, str] = {}
        for x in [x for x in sel if x["g"] == "zaehler"]:
            art = "strom_bezug" if x["k"] == "zb" else "strom_einsp"
            mid = "m" + secrets.token_hex(3)
            reads = await self._m3_reads(x["eid"], x["unit"])
            m = L.clean_meter({"id": mid, "art": art, "name": "Strom Bezug" if art == "strom_bezug" else "Strom Einspeisung", "sensor": x["eid"], "readings": reads})
            self.data["meters"].append(m)
            new_m[art] = mid
            done.append(f"{x['t']} ({len(m['readings'])} Monatsstände)")
        by_art = lambda a: [m["id"] for m in self.data["meters"] if m["art"] == a][:1]  # noqa: E731
        for x in sel:
            if x["k"] == "vs":
                c = L.strom_from_haus("c" + secrets.token_hex(3), today, x["dyn"], x["ct"], by_art("strom_bezug"), x.get("anb") or "Tibber")
            elif x["k"] == "ve":
                c = L.einsp_from_haus("c" + secrets.token_hex(3), today, x["ct"], by_art("strom_einsp"))
            elif x["k"] == "gas":
                g = self._m3_gas()
                if g is None:
                    continue
                reads = await self._m3_reads(g["ent"], g["unit"]) if g["sensor_ok"] else []
                r = L.from_modul3(g, today, "c" + secrets.token_hex(3), "m" + secrets.token_hex(3), reads, g["sensor_ok"])
                self.data["meters"].append(r["meter"])
                c = r["contract"]
            elif x["g"] == "fahrzeug":
                v = L.car_from_m8("v" + secrets.token_hex(3), x["v"])
                if v is not None and len(self.data["fahrzeuge"]) < 8:
                    self.data["fahrzeuge"].append(v)
                    done.append(f"Fahrzeug {v['name']}")
                continue
            else:
                continue
            if c is not None:
                self.data["contracts"].append(c)
                done.append(x["t"])
        self._save()
        await self._mirror()
        return {**self._view(), "done": done}

    def _is_max(self) -> bool:
        sm = self.hass.data.get(DOMAIN, {}).get("sponsor")
        try:
            return bool(sm and sm.is_max())
        except Exception:  # noqa: BLE001
            return False

    async def _c_switch(self, data: dict[str, Any], admin: bool) -> Any:
        """Tarifwechsel-Rechner (Sponsor Max): rechnet nur, speichert nichts."""
        if not self._is_max():
            raise ModulFehler("Der Tarifwechsel-Rechner gehört zu Sponsor Max.")
        c = self._contract(data.get("cid"))
        if c["sparte"] not in ("strom", "gas"):
            raise ModulFehler("Vergleichen lassen sich Strom- und Gasverträge.")
        o = L.clean_offer(data.get("offer"))
        if o is None:
            raise ModulFehler("Bitte einen Arbeitspreis eintragen.")
        today = _now().date()
        ms = [m for m in self.data["meters"] if m["id"] in c["meters"]]
        avg = self._dyn_avg() if c["sparte"] == "strom" else None
        try:
            fc = L.forecast(c, ms, today, self.data["opts"]["verbrauch"][c["sparte"]], avg, self._temps.get("t") if c["sparte"] == "gas" else None)
            menge = fc.get("jahr_v") or self.data["opts"]["verbrauch"][c["sparte"]]
        except Exception:  # noqa: BLE001
            menge = self.data["opts"]["verbrauch"][c["sparte"]]
        pm = L._f(data.get("menge"), 0, 1e6, 0.0)  # eigener Jahresverbrauch statt Hochrechnung
        if pm > 0:
            menge = pm
        return {"res": L.switch_calc(c, float(menge), o, today, avg), "offer": o}

    async def _c_car(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        raw = dict(data.get("car") or {})
        old = next((x for x in self.data["fahrzeuge"] if x["id"] == raw.get("id")), None)
        if not raw.get("id"):
            raw["id"] = "v" + secrets.token_hex(3)
        raw["eintraege"] = old["eintraege"] if old else []
        v = L.clean_vehicle(raw)
        if old:
            self.data["fahrzeuge"][self.data["fahrzeuge"].index(old)] = v
        else:
            if len(self.data["fahrzeuge"]) >= 8:
                raise ModulFehler("Mehr als 8 Fahrzeuge sind nicht möglich.")
            self.data["fahrzeuge"].append(v)
        self._save()
        return {**self._view(), "saved": v["id"]}

    async def _c_car_del(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        self.data["fahrzeuge"].remove(self._car(data.get("id")))
        self._save()
        return self._view()

    async def _c_entry(self, data: dict[str, Any], admin: bool) -> Any:
        """Tanken, Laden (zuhause/unterwegs), Kilometerstand oder Fixkosten. Erfassen dürfen alle, ändern nur Administratoren."""
        v = self._car(data.get("vid"))
        raw = dict(data.get("entry") or {})
        if raw.get("id") and not admin:
            raise ModulFehler("Nur Administratoren können Einträge ändern.")
        if not raw.get("id"):
            raw["id"] = "e" + secrets.token_hex(3)
        e = L.clean_entry(raw)
        if e is None:
            raise ModulFehler("Bitte Art und Datum angeben.")
        if e["art"] in ("tanken", "laden_haus", "laden_weg") and (e["menge"] is None or e["betrag"] is None):
            raise ModulFehler("Bitte zwei von drei Werten eingeben: Menge, Preis, Betrag.")
        if e["art"] == "km" and not e["km"]:
            raise ModulFehler("Bitte den Kilometerstand eingeben.")
        prev = [x for x in v["eintraege"] if x["km"] and x["t"] < e["t"] and x["id"] != e["id"]]
        if e["km"] and prev and e["km"] < prev[-1]["km"]:
            raise ModulFehler(f"Der Kilometerstand ist kleiner als am {L._de(prev[-1]['t'])} ({int(prev[-1]['km'])} km).")  # noqa: SLF001
        v["eintraege"] = sorted([x for x in v["eintraege"] if x["id"] != e["id"]] + [e], key=lambda x: x["t"])[-600:]
        self._save()
        return {**self._view(), "saved": e["id"]}

    async def _c_entries(self, data: dict[str, Any], admin: bool) -> Any:
        """Alle Einträge je Fahrzeug (die Ansicht „get“ schickt nur die letzten 60) – für „Alle Einträge“ im Register Fahrtkosten."""
        m8_names, m8_ses = self._m8()
        sol = self._solar_ct(_now().date())
        return {"fahrzeuge": [{"id": v["id"], "eintraege": self._car_entries(v, m8_ses, sol)[::-1]} for v in self.data["fahrzeuge"]]}

    async def _c_entry_del(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        v = self._car(data.get("vid"))
        v["eintraege"] = [x for x in v["eintraege"] if x["id"] != data.get("id")]
        self._save()
        return self._view()

    # ---- v0.5 Vorräte
    def _item(self, iid: Any) -> dict[str, Any]:
        it = next((x for x in self.data["vorraete"] if x["id"] == iid), None)
        if it is None:
            raise ModulFehler("Vorrat nicht gefunden.")
        return it

    async def _c_item(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        raw = dict(data.get("item") or {})
        old = next((x for x in self.data["vorraete"] if x["id"] == raw.get("id")), None)
        if not raw.get("id"):
            raw["id"] = "s" + secrets.token_hex(3)
        raw["buchungen"] = old["buchungen"] if old else []
        it = L.clean_item(raw)
        if it is None:
            raise ModulFehler("Bitte die Art des Vorrats wählen.")
        if not old and data.get("start") not in (None, ""):
            it["buchungen"].append({"id": "b" + secrets.token_hex(3), "t": _now().isoformat(timespec="minutes"), "art": "zaehlung", "menge": L._f(data.get("start"), 0, 1e6, 0.0), "betrag": 0.0, "liefer": "", "note": "Startbestand", "src": "manuell"})  # noqa: SLF001
        if old:
            self.data["vorraete"][self.data["vorraete"].index(old)] = it
        else:
            if len(self.data["vorraete"]) >= 30:
                raise ModulFehler("Mehr als 30 Vorräte sind nicht möglich.")
            self.data["vorraete"].append(it)
        self._save()
        return {**self._view(), "saved": it["id"]}

    async def _c_item_del(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        self.data["vorraete"].remove(self._item(data.get("id")))
        self._save()
        return self._view()

    def _book(self, it: dict[str, Any], art: str, menge: float, betrag: float = 0.0, liefer: str = "", note: str = "", src: str = "manuell") -> None:
        it["buchungen"] = sorted(it["buchungen"] + [{"id": "b" + secrets.token_hex(3), "t": _now().isoformat(timespec="minutes"), "art": art, "menge": menge, "betrag": betrag,
                                                     "liefer": liefer, "note": note, "src": src}], key=lambda x: x["t"])[-500:]

    async def _c_book(self, data: dict[str, Any], admin: bool) -> Any:
        """Einkauf (Bestand steigt, Durchschnittspreis neu), Entnahme oder Zählung. Entnehmen und zählen dürfen alle."""
        it = self._item(data.get("id"))
        art = data.get("art")
        if art not in L.BUCH_ART:
            raise ModulFehler("Unbekannte Buchung.")
        if art == "kauf" and not admin:
            raise ModulFehler("Nur Administratoren können Einkäufe buchen.")
        try:
            menge = float(str(data.get("menge")).replace(",", "."))
        except (TypeError, ValueError) as e:
            raise ModulFehler("Bitte die Menge als Zahl eingeben.") from e
        if menge < 0 or (art != "zaehlung" and menge == 0):
            raise ModulFehler("Die Menge muss größer als 0 sein.")
        betrag = L._f(data.get("betrag"), 0, 1e6, 0.0) if art == "kauf" else 0.0  # noqa: SLF001
        if art == "kauf" and betrag <= 0:
            raise ModulFehler("Bitte den Betrag des Einkaufs eingeben.")
        t = L.parse_ts(data.get("t"))
        self._book(it, art, menge, betrag, L._t(data.get("liefer"), 40), L._t(data.get("note"), 60), "liste" if data.get("src") == "liste" else "manuell")  # noqa: SLF001
        if t:
            it["buchungen"][-1]["t"] = t.isoformat(timespec="minutes")
            it["buchungen"].sort(key=lambda x: x["t"])
        self._save()
        return self._view()

    async def _c_book_del(self, data: dict[str, Any], admin: bool) -> Any:
        self._need_admin(admin)
        it = self._item(data.get("id"))
        it["buchungen"] = [x for x in it["buchungen"] if x["id"] != data.get("bid")]
        self._save()
        return self._view()

    def _stock_from_sensors(self, now: datetime) -> int:
        """Vorräte mit Füllstand-Sensor: einmal am Tag eine Zählung, wenn sich der Bestand geändert hat (Liter oder % × Lagergröße)."""
        n = 0
        for it in self.data["vorraete"]:
            v = self._sensor_val(it["sensor"])
            if v is None:
                continue
            if it["pct"] and it["lager"]:
                v = it["lager"] * min(100.0, v) / 100
            cur = L.stock(it, now.date())["bestand"]
            if abs(v - cur) >= max(0.001, (it["lager"] or 1) * 0.002):
                self._book(it, "zaehlung", round(v, 3), note="Füllstand-Sensor", src="sensor")
                n += 1
        return n

    # ---- v0.5 Erinnerungen: Stichtag, Mindestbestand
    async def _push(self, title: str, msg: str, url: str, key: str) -> int:
        n = 0
        for svc in empfaenger(self.hass, "wartung", self.data["opts"]["notify"]):
            name = svc.split(".", 1)[1]
            if not self.hass.services.has_service("notify", name):
                continue
            try:
                await senden(self.hass, svc, {"title": title, "message": msg, "data": {"tag": f"fh_abr_{key}", "url": url, "clickAction": url}}, "wartung", sofort=key.startswith("nfc_"))
                n += 1
            except Exception:  # noqa: BLE001
                self.core.log("warn", f"Meldung an {svc} fehlgeschlagen")
        return n

    def _url(self, **q: str) -> str:
        return f"/{PANEL_URL}?modul=abrechnung" + "".join(f"&{k}={v}" for k, v in q.items())

    async def _remind(self, now: datetime) -> None:
        today = now.date()
        sent = self.data["sent"]
        o = self.data["opts"]
        if o["remind"]["on"]:
            for c in self.data["contracts"]:
                if c["sparte"] == "einspeisung" or c.get("zahl") == "monat" or (c["ende"] and c["ende"] < today.isoformat()):
                    continue
                _, e = L.bounds(c, today)
                stich = e - timedelta(days=1)
                if (stich - today).days != o["remind"]["tage"]:
                    continue
                for mid in c["meters"]:
                    m = next((x for x in self.data["meters"] if x["id"] == mid), None)
                    key = f"st_{mid}_{stich.isoformat()}"
                    if m is None or key in sent or L.gemeldet_am(m, e) or (m["sensor"] and not m["gemeldet"]):
                        continue
                    when = "heute" if o["remind"]["tage"] == 0 else f"am {stich.strftime('%d.%m.')}"
                    if m["gemeldet"]:  # hier wurde schon einmal gemeldet: gleich die Eingabe für den gemeldeten Stand öffnen
                        await self._push(f"Zählerstand {m['name']}", f"Stichtag {when}: Bitte den Stand dem Versorger melden und hier eintragen.", self._url(abr="gem", m=mid), key)
                    else:
                        await self._push(f"Zählerstand {m['name']}", f"Stichtag {when}: Bitte den Zähler ablesen – ein Tipp öffnet die Eingabe.", self._url(abr="read", m=mid), key)
                    sent[key] = today.isoformat()
        for it in self.data["vorraete"]:
            st = L.stock(it, today)
            key = f"min_{it['id']}"
            if st["unter_min"] and key not in sent:
                await self._push(f"{it['name']} nachkaufen", f"Bestand {L._n(st['bestand'], 1)} {it['unit']} – Mindestbestand {L._n(it['min'], 1)} {it['unit']}.", self._url(abr="stock", s=it["id"]), key)  # noqa: SLF001
                if o["todo"] and self.hass.states.get(o["todo"]) is not None:
                    try:
                        await self.hass.services.async_call("todo", "add_item", {"entity_id": o["todo"], "item": f"{it['name']} (Strom & Wärme)"}, blocking=False)
                    except Exception:  # noqa: BLE001
                        self.core.log("warn", f"To-do-Liste {o['todo']}: Eintrag nicht möglich")
                sent[key] = today.isoformat()
            elif not st["unter_min"] and key in sent:
                sent.pop(key)  # wieder aufgefüllt: beim nächsten Unterschreiten erneut melden
        if len(sent) > 200:
            for k in sorted(sent, key=lambda k: sent[k])[:-200]:
                sent.pop(k)
        self._save()

    # ---- v0.5 Tags & Karten
    def tag_lists(self) -> dict[str, list[dict[str, str]]]:
        return {"meters": [{"id": m["id"], "name": m["name"]} for m in self.data["meters"]], "cars": [{"id": v["id"], "name": v["name"]} for v in self.data["fahrzeuge"]],
                "items": [{"id": i["id"], "name": i["name"]} for i in self.data["vorraete"]]}

    async def async_tag(self, kind: str, arg: str, who: str = "") -> tuple[bool, str]:
        """Aktion eines NFC-Tags: Zählerstand oder Tankbeleg erfassen (Handy-Mitteilung mit Link direkt in die Eingabe), Vorrat entnommen (sofort gebucht)."""
        if kind == "read":
            m = next((x for x in self.data["meters"] if x["id"] == arg), None)
            if m is None:
                return False, "Den Zähler gibt es nicht mehr"
            n = await self._push(f"Zählerstand {m['name']}", "Tippen, um den Stand einzugeben.", self._url(abr="read", m=arg, src="nfc"), f"nfc_{arg}")
            return (True, "Eingabe ans Handy geschickt") if n else (False, "Kein Handy für Modul 20 eingetragen (Einstellungen → Modul 20)")
        if kind == "fuel":
            v = next((x for x in self.data["fahrzeuge"] if x["id"] == arg), None)
            if v is None:
                return False, "Das Fahrzeug gibt es nicht mehr"
            n = await self._push(f"Tankbeleg {v['name']}", "Tippen, um Liter, Preis und Kilometerstand einzugeben.", self._url(abr="fuel", v=arg), f"nfc_{arg}")
            return (True, "Eingabe ans Handy geschickt") if n else (False, "Kein Handy für Modul 20 eingetragen (Einstellungen → Modul 20)")
        if kind == "take":
            it = next((x for x in self.data["vorraete"] if x["id"] == arg), None)
            if it is None:
                return False, "Den Vorrat gibt es nicht mehr"
            if L.stock(it, _now().date())["bestand"] < 1:
                return False, f"{it['name']}: kein Bestand mehr"
            self._book(it, "entnahme", 1.0, note=f"per Tag{' · ' + who if who else ''}", src="nfc")
            self._save()
            await self._remind(_now())
            return True, f"{it['name']}: 1 {it['unit']} entnommen"
        return False, "Unbekannte Aktion"

    # ---- Messwerk, Start, Einstellungen
    def faehigkeiten(self) -> dict[str, Any]:
        return {"wartung.quelle": self.kern_wartung}

    def kern_wartung(self) -> dict[str, Any]:
        """Eichfristen und Stichtage zum Ablesen als Termine für Modul 15."""
        from custom_components.fenster_heizung.wartung_quellen import zaehler  # noqa: PLC0415

        return zaehler(self.data, _now().date(), L)

    def messwerk(self) -> list[dict[str, Any]]:
        return [{"id": m["id"], "name": f"Zähler · {m['name']}", "eid": m["sensor"], "why": WHY[m["art"]], "group": "strom" if m["art"].startswith("strom") else "wasser", "unit": m["unit"], "tab": "meter"} for m in self.data["meters"] if m["sensor"]]

    def summary(self) -> dict[str, Any]:
        today = _now().date()
        nc = sum(1 for c in self.data["contracts"] if not c["ende"] or c["ende"] >= today.isoformat())
        nm = len(self.data["meters"])
        hints = [{"i": "clock", "t": e["t"], "s": f"in {e['tage']} Tagen · {e['s']}" if e["tage"] > 0 else f"heute · {e['s']}", "c": "wa"} for e in L.events(self.data, today) if e["k"] == "frist" and e["tage"] <= 30][:2]
        for it in self.data["vorraete"]:
            st = L.stock(it, today)
            if st["unter_min"] or (st.get("bestellen_bis") and st["bestellen_bis"] <= (today + timedelta(days=7)).isoformat()):
                hints.append({"i": "package", "t": f"{it['name']} nachkaufen", "s": f"Bestand {L._n(st['bestand'], 1)} {it['unit']}" + (f" · reicht bis {L._de(st['reicht_bis'])}" if st.get("reicht_bis") else ""), "c": "wa"})  # noqa: SLF001
        sub = f"{nc} {'Vertrag' if nc == 1 else 'Verträge'} · {nm} Zähler" if nc or nm else "Noch nichts angelegt"
        c = ""
        try:
            mets = {m["id"]: m for m in self.data["meters"]}
            erg = []
            for sp in ("strom", "gas", "wasser"):
                k = L.active_contract(self.data["contracts"], sp, today)
                if k:
                    f = L.forecast(k, [mets[i] for i in k["meters"] if i in mets], today, self.data["opts"]["verbrauch"][sp], self._dyn_avg() if sp == "strom" else None, self._temps.get("t") if sp == "gas" else None)
                    if f.get("ergebnis") is not None:
                        erg.append(f["ergebnis"])
            if erg:
                x = round(sum(erg))
                sub = f"{'+' if x >= 0 else '−'}{abs(x)} € {'voraussichtlich zurück' if x >= 0 else 'Nachzahlung erwartet'}"
                c = "ok" if x >= 0 else "wa"
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Modul 20: Kurzfassung ohne Hochrechnung", exc_info=True)
        return {"tile": {"sub": sub, "c": c}, "hints": hints, "info": sub, "managed": self.managed()}
