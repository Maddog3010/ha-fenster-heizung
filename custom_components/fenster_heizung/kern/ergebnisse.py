"""next2 N11 – Kern-Dienst „Ergebnisse“: Monatsbericht und Ziele (Rechnen in ergebnis_logic.py).

Tageswerte kommen aus dem Energiebuch (800 Tage). Dazu merkt sich der Dienst selbst je Tag: Stromkosten zum Preis der Stunde, Komfort-Note des Hauses und
was der Hausplan gespart hat. Die Stromkosten kommen aus dem Energiebuch (Preis jeder Stunde, energiekosten.py), damit Bericht und Energiebuch dieselbe Zahl zeigen. Nur Tage ohne Kosten
dort rechnet der Dienst selbst, notfalls mit dem heutigen Strompreis. Am Ersten des Monats um 8 Uhr meldet er den Bericht, aber nur an Handys, die ihn bestellt haben.
"""
from __future__ import annotations

import logging
from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from ..const import DOMAIN, PANEL_URL
from ..melden import empfaenger, senden
from . import ergebnis_logic as L

_LOGGER = logging.getLogger(__name__)
TAGE = 800


class ErgebnisDienst:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = Store(hass, 1, f"{DOMAIN}_ergebnisse")
        self.tage: dict[str, dict[str, Any]] = {}   # {"eur", "h" (gezählte Stunden), "n" (Summe der Noten), "nz", "spar"}
        self.ziele: list[dict[str, Any]] = []
        self.aus: list[str] = []                     # Tipps des Coachs mit „Nicht mehr zeigen“
        self.gemeldet = ""
        self.bereit = False
        self._unsubs: list[CALLBACK_TYPE] = []

    async def async_start(self) -> None:
        r = await self._store.async_load()
        r = r if isinstance(r, dict) else {}
        self.tage = {d: t for d, t in (r.get("tage") or {}).items() if isinstance(t, dict)}
        self.ziele, self.aus, self.gemeldet = L.ziele_sauber(r.get("ziele")), [str(x) for x in r.get("aus") or []][-60:], str(r.get("gemeldet") or "")
        self.bereit = True
        self._unsubs += [async_track_time_change(self.hass, self._stunde, minute=2, second=10), async_track_time_change(self.hass, self._monat, hour=8, minute=0, second=30)]

    def async_stop(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs = []
        if self.bereit:
            self._store.async_delay_save(self._daten, 0)

    def _daten(self) -> dict[str, Any]:
        return {"tage": self.tage, "ziele": self.ziele, "aus": self.aus, "gemeldet": self.gemeldet}

    def _mgr(self, k: str) -> Any:
        return self.hass.data.get(DOMAIN, {}).get(k)

    def sponsor(self) -> bool:
        try:
            return bool(self._mgr("sponsor") and self._mgr("sponsor").snapshot()["active"])
        except Exception:  # noqa: BLE001
            return False

    # ---- Sammeln
    def _preise(self, wann: datetime | None = None) -> tuple[float, float]:
        from ..preisdienst import preis  # noqa: PLC0415

        p, f = preis(self.hass, "strom", wann), preis(self.hass, "einspeisung", wann)
        return float((p or {}).get("ct") or 0), float((f or {}).get("ct") or 0)

    async def _stunde(self, _now: datetime) -> None:
        """Die vergangene Stunde: Kosten zum damaligen Preis, dazu die Komfort-Note von jetzt."""
        alt = dt_util.now() - timedelta(hours=1)
        d, h = alt.strftime("%Y-%m-%d"), str(alt.hour)
        t = self.tage.setdefault(d, {})
        eb = self._mgr("ebuch")
        v = (getattr(eb, "hours", {}).get(d) or {}).get(h) if eb is not None else None
        if v:
            ct, ein = self._preise(alt)
            t["eur"] = round(t.get("eur", 0) + (v[6] * ct - v[3] * ein) / 100, 5)
            t["h"] = t.get("h", 0) + 1
        try:
            r = getattr(self._mgr("kern"), "raeume", None)
            note = (await r.stand()).get("note") if r is not None and r.bereit else None
        except Exception:  # noqa: BLE001
            note = None
        if note is not None:
            t["n"], t["nz"] = round(t.get("n", 0) + note, 2), t.get("nz", 0) + 1
        for k in sorted(self.tage)[:-TAGE]:
            del self.tage[k]
        self._store.async_delay_save(self._daten, 30)

    def gespart(self, eur: float) -> None:
        """Vom Hausplan: ein freigegebener Block hat begonnen (geschätzt gegen „wie gewohnt“)."""
        t = self.tage.setdefault(dt_util.now().strftime("%Y-%m-%d"), {})
        t["spar"] = round(t.get("spar", 0) + max(0.0, eur), 3)
        self._store.async_delay_save(self._daten, 30)

    def werte(self) -> dict[str, dict[str, Any]]:
        """Alle Tage: Energiebuch und eigene Werte zusammen."""
        eb = self._mgr("ebuch")
        out: dict[str, dict[str, Any]] = {}
        ct, ein = self._preise()
        if eb is not None:
            from ..energiebuch import FIELDS  # noqa: PLC0415

            for d, v in eb.days.items():
                t = L.tag_aus(dict(zip(FIELDS, v, strict=False)))
                e = self.tage.get(d) or {}
                n = len((eb.hours.get(d) or {}))
                eigene = e.get("eur") if e.get("h", 0) >= max(1, n - 1) else None   # nur, wenn (fast) der ganze Tag mit seinem Preis gezählt wurde
                k = getattr(eb, "kdays", {}).get(d)
                if k and k[3] >= t["imp"] - max(0.05, t["imp"] * 0.02):   # Bezug (fast) vollständig bewertet
                    eigene = k[0] - k[1]
                t["eur"] = eigene if eigene is not None else (t["imp"] * ct - t["exp"] * ein) / 100 if ct else None
                out[d] = t
        for d, e in self.tage.items():
            t = out.setdefault(d, {"use": 0})
            t["note"] = e["n"] / e["nz"] if e.get("nz") else None
            t["spar"] = e.get("spar")
        return out

    # ---- Oberfläche
    def tipp_id(self, t: dict[str, Any]) -> str:
        return f"{t.get('k') or t.get('art')}:{str(t.get('t') or t.get('text') or '').split(' lief ')[0].split(': Fenster')[0][:50]}"

    def tipps(self) -> list[dict[str, Any]]:
        c = self._mgr("coach")
        if c is None or not c._allowed():  # noqa: SLF001
            return []
        M = {"dev": ("gs", "washer"), "win": ("fh", "windowOpen"), "bat": ("en", "battery")}
        out = [{"id": self.tipp_id(t), "art": t["k"], "text": t["t"], "eur": t.get("eur") or 0, "modul": M.get(t["k"], ("en", ""))[0], "s": M.get(t["k"], ("", "coach"))[1]} for t in c.res.get("tips") or []]
        return [t for t in out if t["id"] not in self.aus]

    def stand(self, ym: str = "") -> dict[str, Any]:
        heute = dt_util.now().date()
        hm, W, sp = heute.isoformat()[:7], self.werte(), self.sponsor()
        mit = sorted({d[:7] for d, t in W.items() if t.get("use", 0) > 0})
        if not ym:   # in den ersten Tagen eines Monats ist der letzte der interessante
            ym = L.monat_vor(hm) if heute.day <= 7 and L.monat_vor(hm) in mit else hm
        b = L.bericht(W, ym, heute, sp)
        kosten = None
        mx = self._mgr("mxx")
        try:
            kosten = (mx.month(ym) or {}).get("hk") if mx is not None else None
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Bericht: Heizkosten fehlen", exc_info=True)
        z = [L.stand(W, x, heute) for x in self.ziele if x["ym"] >= L.monat_vor(hm, 2)] if sp else []
        return {"b": b, "monate": [{"ym": m, "name": L.mname(m, True)} for m in reversed(mit[-26:])], "heiz": kosten, "sponsor": sp, "ziele": z, "tipps": self.tipps(),
                "arten": {k: {x: v[x] for x in ("name", "einheit", "hoch", "von", "bis")} for k, v in L.ZIEL_ARTEN.items()},
                "vorschlag": {a: {m: L.vorschlag(W, a, m) for m in (hm, L.monat_vor(hm, -1))} for a in L.ZIEL_ARTEN} if sp else {}, "jetzt": hm, "naechster": L.monat_vor(hm, -1),
                "namen": {m: L.mname(m) for m in (hm, L.monat_vor(hm, -1))}}

    async def ziel(self, raw: Any) -> None:
        if not self.sponsor():
            raise ValueError("Ziele gehören zu den Sponsor-Funktionen")
        z = L.ziel_sauber(raw)
        if z is None:
            raise ValueError("Bitte Art, Wert und Monat prüfen")
        rest = [x for x in self.ziele if (x["art"], x["ym"]) != (z["art"], z["ym"])]
        if sum(1 for x in rest if x["ym"] == z["ym"]) >= L.MAX_ZIELE:
            raise ValueError("Mehr Ziele gehen in diesem Monat nicht")
        self.ziele = L.ziele_sauber([*rest, z])
        await self._store.async_save(self._daten())

    async def ziel_weg(self, art: str, ym: str) -> None:
        self.ziele = [x for x in self.ziele if (x["art"], x["ym"]) != (art, ym)]
        await self._store.async_save(self._daten())

    async def tipp_aus(self, tid: str) -> None:
        self.aus = [*(x for x in self.aus if x != tid), tid[:80]][-60:]
        await self._store.async_save(self._daten())

    # ---- am Ersten des Monats
    async def _monat(self, now: datetime) -> None:
        heute: date = dt_util.now().date()
        ym = L.monat_vor(heute.isoformat()[:7])
        if heute.day != 1 or self.gemeldet == ym:
            return
        await self._ebuch(ym)
        b = L.bericht(self.werte(), ym, heute, self.sponsor())
        if not b["s"]["tage"]:
            return
        self.gemeldet = ym
        self._store.async_delay_save(self._daten, 5)
        url = f"/{PANEL_URL}?modul=be"
        for svc in empfaenger(self.hass, "monat", []):
            try:
                await senden(self.hass, svc, {"title": f"Dein Bericht für {L.mname(ym)}", "message": b["satz"], "data": {"tag": "sw_bericht", "url": url, "clickAction": url}}, "monat")
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Monatsbericht über %s fehlgeschlagen: %s", svc, err)

    async def _ebuch(self, ym: str) -> None:
        """Der fertige Monat im Energiebuch, nur an Handys, die das unter Einstellungen › Mitteilungen bestellt haben."""
        ziele, eb = empfaenger(self.hass, "ebuch", []), self._mgr("ebuch")
        if not ziele or eb is None:
            return
        try:
            from ..energiebuch_module import uebersicht  # noqa: PLC0415
            r = await uebersicht(self.hass, eb, f"{ym}-01", f"{L.monat_vor(ym, -1)}-01")
        except Exception:  # noqa: BLE001
            _LOGGER.exception("Energiebuch: Meldung zum Monatsanfang fehlgeschlagen")
            return
        text = L.ebuch_text(r, ym)
        if not text:
            return
        self.gemeldet = ym
        self._store.async_delay_save(self._daten, 5)
        url = f"/{PANEL_URL}?modul=eb&zeit=vormonat"
        for svc in ziele:
            try:
                await senden(self.hass, svc, {"title": f"Energiebuch: {L.mname(ym)} ist fertig", "message": text, "data": {"tag": "sw_ebuch", "url": url, "clickAction": url}}, "ebuch")
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Energiebuch-Meldung über %s fehlgeschlagen: %s", svc, err)
