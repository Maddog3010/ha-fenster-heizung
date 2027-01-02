"""next2 N10 – Kern-Dienst „Hausplan“: sammelt die Eingaben, rechnet alle 15 Minuten neu und setzt nur um, was freigegeben ist.

Einer schaltet, nie zwei: Der Plan schaltet selbst keinen Heizstab, keine Wallbox und kein Thermostat. Er gibt dem Modul nur das Zeitfenster vor
(`ww()`, `auto()`, `heiz_delta()`), geschaltet wird im Modul mit allen Schutzregeln. Einzige Ausnahme sind Geräte aus Modul 4, die niemand sonst
startet: Dort drückt der Plan die hinterlegte Start-Taste – einmal, und nur wenn das Gerät bereit gemeldet ist.
Ohne Freigabe geht kein Befehl heraus.
"""
from __future__ import annotations

import logging
import re
import time
from datetime import datetime, timedelta
from statistics import median
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later, async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from ..backup import SafeStore
from ..const import DOMAIN
from . import hausplan_logic as H
from .abo_logic import signal
from ..melden import empfaenger, senden
from .protokoll import protokoll, rueckweg

_LOGGER = logging.getLogger(__name__)
NEU_S = 900
PUSH_MAX, PUSH_VON, PUSH_BIS = 3, 7, 21      # Vorschläge aufs Handy: höchstens drei am Tag, nie nachts
VERSCHIEBBAR = ("", "wasch", "trockner", "spuel", "ebike", "kmasch", "pool", "werk", "waschtro", "roller", "emobil", "akkuw", "eauto", "maeh", "whirl", "entf")   # Kochen und Fernsehen lässt sich nicht verschieben
WW_ARTEN = ("", "stab", "wp", "brenner")
HEIZ_ARTEN = ("", "wp", "strom", "brenner")
COP = {"wp": 3.0, "strom": 1.0, "stab": 1.0}
ACT = "SWHP_"
_NOTIFY = re.compile(r"^notify\.[a-z0-9_]+$")
_START = re.compile(r"^(button|input_button|script|switch|input_boolean)\.[a-z0-9_]+$")
_BEREIT = re.compile(r"^(binary_sensor|input_boolean|switch)\.[a-z0-9_]+$")


def _n(v: Any, lo: float, hi: float, d: float) -> float:
    try:
        return min(hi, max(lo, float(v)))
    except (TypeError, ValueError):
        return d


def sauber(raw: Any) -> dict[str, Any]:
    r = raw if isinstance(raw, dict) else {}
    st = r.get("stufen") if isinstance(r.get("stufen"), dict) else {}
    ww, hz = r.get("ww") if isinstance(r.get("ww"), dict) else {}, r.get("heizung") if isinstance(r.get("heizung"), dict) else {}
    von = _n(ww.get("von"), 0, 22, 9)
    gv = _n(hz.get("von"), 0, 22, 10)
    ger = r.get("geraete") if isinstance(r.get("geraete"), dict) else {}
    push = r.get("push") if isinstance(r.get("push"), dict) else {}
    stufen = {k: v for k, v in st.items() if v in H.STUFEN and (k in ("ww", "auto", "heizung") or (isinstance(k, str) and k.startswith("g:") and len(k) < 40))}
    return {
        "stufen": stufen, "grund": r.get("grund") if r.get("grund") in H.STUFEN[:2] else "vorschlagen",
        "ww": {"art": ww.get("art") if ww.get("art") in WW_ARTEN else "", "von": von, "bis": _n(ww.get("bis"), von + 1, 24, max(16, von + 1)), "max": _n(ww.get("max"), 40, 60, 55), "kw": _n(ww["kw"], 0.3, 12, 0) if ww.get("kw") else 0},
        "heizung": {"art": hz.get("art") if hz.get("art") in HEIZ_ARTEN else "", "von": gv, "bis": _n(hz.get("bis"), gv + 1, 24, max(16, gv + 1)), "k": _n(hz.get("k"), 0.5, 1, 1)},
        "geraete": {k: {"start": v["start"] if isinstance(v.get("start"), str) and _START.match(v["start"]) else "", "bereit": v["bereit"] if isinstance(v.get("bereit"), str) and _BEREIT.match(v["bereit"]) else ""}
                    for k, v in ger.items() if isinstance(v, dict) and isinstance(k, str) and len(k) < 40},
        "rang": H.reihenfolge(r.get("rang")),
        "push": {"an": bool(push.get("an")), "to": list(dict.fromkeys(x for x in (push.get("to") or []) if isinstance(x, str) and _NOTIFY.match(x)))[:6]},
    }


def aus_autopilot(d: Any) -> dict[str, Any]:
    """Umzug: War der Haus-Autopilot aus, zeigt der Plan nur an. Er steuert nach dem Update nie. Wer Meldungen hatte, behält sie."""
    c = d.get("cfg") if isinstance(d, dict) and isinstance(d.get("cfg"), dict) else {}
    aus, to = c.get("stage") == "off", c.get("notify") or []
    T = c.get("parts") if isinstance(c.get("parts"), dict) else {}
    st = {z: "zeigen" for t, z in (("car", "auto"), ("ww", "ww")) if T.get(t) is False}
    return sauber({"grund": "zeigen" if aus else "vorschlagen", "stufen": st, "push": {"an": bool(to) and not aus, "to": to}})


def wege(dienst: HausplanDienst) -> tuple[Any, Any]:
    """Rückwege fürs Protokoll: zurücknehmen und wieder erlauben."""
    return dienst._zurueck, dienst._wieder  # noqa: SLF001


class HausplanDienst:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_hausplan")
        self.cfg = sauber({})
        self.plan: dict[str, Any] = {}
        self.ein: dict[str, Any] = {}
        self.fehlt: list[dict[str, str]] = []
        self.ja: dict[str, str] = {}        # "ww|2026-12-23" → wer hat zugesagt
        self.nein: list[str] = []
        self.aus: list[str] = []            # für diesen Tag zurückgenommen
        self.getan: dict[str, float] = {}   # Block begonnen: Schlüssel → Ende
        self.gemeldet: list[str] = []
        self.stopp: dict[str, Any] | None = None   # Not-Aus
        self._unsubs: list[Any] = []
        self._sig: Any = None
        self._neu_ts = 0.0
        self._aktiv: dict[str, dict[str, Any]] = {}
        self._rechnet = False
        self.bereit = False

    # ---- Start, Stopp, Speichern
    async def async_start(self) -> None:
        d = await self._store.async_load()
        if isinstance(d, dict):
            self.cfg = sauber(d.get("cfg"))
            self.ja = {str(k): str(v) for k, v in (d.get("ja") or {}).items()}
            self.nein, self.aus, self.gemeldet = ([str(x) for x in d.get(k) or []] for k in ("nein", "aus", "gemeldet"))
            self.getan = {str(k): float(v) for k, v in (d.get("getan") or {}).items()}
            self.stopp = d.get("stopp") if isinstance(d.get("stopp"), dict) else None
            fest = [b for b in d.get("bloecke") or [] if isinstance(b, dict) and b.get("e", 0) > time.time()]
            self.plan = {"bloecke": fest} if fest else {}   # nach einem Neustart läuft ein begonnener Block weiter
        else:
            alt = await Store(self.hass, 1, f"{DOMAIN}_autopilot").async_load()
            self.cfg = aus_autopilot(alt)
            self._speichern(0)
        self._unsubs += [async_track_time_interval(self.hass, self._takt, timedelta(seconds=60)), async_call_later(self.hass, 45, self._takt),
                         self.hass.bus.async_listen("mobile_app_notification_action", self._knopf)]
        rueckweg(self.hass, "pn", *wege(self))

    def async_stop(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs = []

    def _daten(self) -> dict[str, Any]:
        return {"cfg": self.cfg, "ja": self.ja, "nein": self.nein, "aus": self.aus, "getan": self.getan, "gemeldet": self.gemeldet, "stopp": self.stopp,
                "bloecke": [b for b in self.plan.get("bloecke") or [] if self._frei(b)]}

    def _speichern(self, delay: float = 3) -> None:
        self._store.async_delay_save(self._daten, delay)

    def _melden(self) -> None:
        async_dispatcher_send(self.hass, signal("hausplan"))

    def _mgr(self, k: str) -> Any:
        return self.hass.data.get(DOMAIN, {}).get(k)

    def _kern(self) -> Any:
        return self._mgr("kern")

    # ---- Stufen
    def sponsor(self) -> bool:
        k = self._kern()
        return bool(k and k.stufe()[1])

    def stufe(self, zeile: str) -> str:
        if zeile == "akku":
            return "zeigen"   # reine Anzeige, gesteuert wird der Akku in Modul 13
        s = self.cfg["stufen"].get(zeile) or self.cfg["grund"]
        return "vorschlagen" if s == "steuern" and not self.sponsor() else s

    @staticmethod
    def _tag(t: float) -> str:
        return dt_util.as_local(dt_util.utc_from_timestamp(t)).date().isoformat()

    def _k(self, b: dict[str, Any]) -> str:
        return f"{b['zeile']}|{self._tag(b['s'])}"

    def _frei(self, b: dict[str, Any]) -> bool:
        """Darf der Plan diesen Block umsetzen?"""
        if self.stopp or b["zeile"] == "akku" or self._k(b) in self.aus:
            return False
        return self.stufe(b["zeile"]) == "steuern" or self._k(b) in self.ja

    def _jetzt(self, zeile: str) -> dict[str, Any] | None:
        now = time.time()
        return next((b for b in self.plan.get("bloecke") or [] if b["zeile"] == zeile and b["s"] <= now < b["e"] and self._frei(b)), None)

    def _weg(self) -> bool:
        p = self._mgr("presence")
        return bool(p is not None and p.effective() in ("away", "vacation"))

    # ---- Fragen der Module (dürfen nie stören)
    def ww(self) -> dict[str, Any] | None:
        """Warmwasser: läuft gerade ein Block? Dann {"temp": höchstens, "stab": Heizstab, "sonne": nur bei eigenem Strom}."""
        b = None if self._weg() else self._jetzt("ww")
        return {"temp": float(self.cfg["ww"]["max"]), "stab": self._ww_art() == "stab", "sonne": b["quelle"] == "sonne"} if b else None

    def auto(self) -> list[tuple[float, float]] | None:
        """Ladezeiten für das Auto [(von, bis)]; None = Modul 8 wählt selbst."""
        B = [b for b in self.plan.get("bloecke") or [] if b["zeile"] == "auto" and b["e"] > time.time()]
        return [(b["s"], b["e"]) for b in B] if B and all(self._frei(b) for b in B) else None

    def heiz_delta(self) -> float:
        return float(self.cfg["heizung"]["k"]) if not self._weg() and self._jetzt("heizung") else 0.0

    # ---- Eingaben sammeln
    def _ww_art(self) -> str:
        if self.cfg["ww"]["art"]:
            return self.cfg["ww"]["art"]
        w = self._mgr("wasser")
        return "stab" if w is not None and w.cfg["ent"].get("rod") else ""

    async def _sammeln(self) -> dict[str, Any]:
        kern, now = self._kern(), dt_util.now()
        self.fehlt = []

        def q(name: str, *a: Any) -> Any:
            r = kern.register.frage(name, *a)
            return r.wert if r.ok else None

        d0 = now.replace(hour=0, minute=0, second=0, microsecond=0)
        ein: dict[str, Any] = {"jetzt": now.timestamp(), "tz": now.tzinfo, "reihenfolge": self.cfg["rang"], "weg": self._weg(), "geraete": []}
        for tag in (0, 1):
            std = q("solar.stunden", tag)
            if std:
                t0 = d0 + timedelta(days=tag)
                ein.setdefault("pv", {}).update({int((t0 + timedelta(hours=r["h"])).timestamp()): r["kwh"] for r in std})
            elif tag == 0 or "pv" in ein:
                self._fehlt("sun", "Solar-Prognose" if tag == 0 else "Prognose für morgen", "Der Plan rechnet ohne Sonne. Einrichten in Modul 16." if tag == 0 else "Der Plan rechnet für morgen ohne sie.", "sp")
        P = q("tarif.verlauf", 30)
        ein["preis"] = [x for x in P if x["d"] <= 7200] if P else None   # ein Festpreis kommt als eine lange Scheibe
        try:
            ein["fix"] = (kern._preis("strom") or {}).get("ct")  # noqa: SLF001
            ein["einspeise"] = (kern._preis("einspeisung") or {}).get("ct")  # noqa: SLF001
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Hausplan: Preis nicht lesbar", exc_info=True)
        if not ein["preis"] and ein.get("fix") is None:
            self._fehlt("price", "Strompreis", "Der Plan rechnet mit 30 ct. Eintragen unter Einstellungen › Haus.", "dt")
        elif ein["preis"] and ein["preis"][-1]["s"] + ein["preis"][-1]["d"] < now.timestamp() + 20 * 3600:
            self._fehlt("price", "Preise für morgen", "Sie kommen meist gegen 13 Uhr. Bis dahin zählt der Durchschnitt.", "dt")
        from ..haus_verbrauch import ueblich  # noqa: PLC0415
        from ..wallbox_plan import zusammenlegen  # noqa: PLC0415

        ein["glatt"] = zusammenlegen
        if (fn := ueblich(self.hass, now)) is not None:
            t0 = now.replace(minute=0, second=0, microsecond=0)
            ein["grund"] = {int((t0 + timedelta(hours=h)).timestamp()): fn(t0 + timedelta(hours=h)) for h in range(25)}
        for f in (self._e_akku, self._e_auto, self._e_ww, self._e_heizung, self._e_geraete):
            try:
                r = f(ein, now)
                if hasattr(r, "__await__"):
                    await r
            except Exception:  # noqa: BLE001 - fehlt eine Eingabe, fehlt nur ihr Anteil
                _LOGGER.debug("Hausplan: %s nicht lesbar", f.__name__, exc_info=True)
        return ein

    def _fehlt(self, symbol: str, titel: str, text: str, modul: str = "") -> None:
        self.fehlt.append({"s": symbol, "t": titel, "u": text, "m": modul})

    def _e_akku(self, ein: dict[str, Any], _now: datetime) -> None:
        soc, _laden, cap = self._kern()._akku()  # noqa: SLF001
        if soc is not None and not cap:   # Modul 13 kennt die Größe oft selbst (gemeldet, gemessen oder dort festgelegt)
            b = self._mgr("batterie")
            cap = b.cap() if b is not None else None
        if soc is not None and cap:
            ein["akku"] = {"soc": soc, "cap": cap}
        elif soc is not None:
            self._fehlt("battery", "Größe des Akkus", "Eintragen unter Einstellungen › Haus › Energiequellen.", "hs:en")

    async def _e_auto(self, ein: dict[str, Any], now: datetime) -> None:
        w = self._mgr("wallbox")
        if w is None or not w.regelt() or w.cfg.get("alarm"):
            return
        ein["grund_kw"] = float(w.cfg.get("baseW") or 400) / 1000
        if not w.cfg.get("baseAuto", True):
            ein.pop("grund", None)
        if (w.info or {}).get("car") in (None, 1):
            return
        await w.forecast()
        p, cfg = w.plan_view(), w._eff_cfg(w.who)  # noqa: SLF001
        if not cfg.get("planOn"):
            self._fehlt("car", "Abfahrt des Autos", "Ohne Abfahrt und Ziel lädt es wie in Modul 8 eingestellt.", "ev")
            return
        if not p.get("ok"):
            self._fehlt("car", "Ladestand des Autos", "Der Plan rechnet ohne das Auto.", "ev")
            return
        if not p.get("day_ok") or p["need"] < 0.3:
            return
        bis = datetime.fromisoformat(p["deadline"]).timestamp()
        sl = w._slots  # noqa: SLF001
        eigen = [[sl[x["s"]]["t"].timestamp(), sl[x["e"] - 1]["t"].timestamp() + sl[x["e"] - 1]["h"] * 3600] for x in p["wins"] if x["s"] < len(sl)]
        ein["auto"] = {"kwh": p["need"], "bis": bis, "kw": p["pmax"], "name": p["veh"] or "Auto", "ziel": round(p["target"]), "ohne": eigen or None}

    def _e_ww(self, ein: dict[str, Any], now: datetime) -> None:
        w = self._mgr("wasser")
        if w is None or not w.active() or w.state.get("away"):
            return
        art, c = self._ww_art(), self.cfg["ww"]
        if art == "brenner":
            return
        if not art:
            if w.cfg["ent"].get("src"):
                self._fehlt("boiler", "Wie wird dein Wasser warm?", "Wähle es unter Freigaben. Erst dann kann der Plan die Zeit legen.", "ww")
            return
        t = [v for v in (w._val(w.cfg["ent"][k]) for k in ("top", "mid", "bot")) if v is not None]  # noqa: SLF001
        if not t:
            self._fehlt("boiler", "Temperatur im Speicher", "Der Plan rechnet ohne Warmwasser.", "ww")
            return
        waerme = float(w.cfg["size"]) * 1.163 / 1000 * max(0.0, c["max"] - sum(t) / len(t))
        if waerme < 0.8:
            return
        kw = c["kw"] or (float(w.cfg["pv"]["watt"]) / 1000 if art == "stab" else 0.8)
        kwh = min(waerme / COP[art], kw * 6)
        ein["ww"] = {"kwh": kwh, "kw": kw, "von": c["von"], "bis": c["bis"], "ziel": c["max"], "ohne": self._ww_ohne(w, now, kwh / kw), "ab": self._morgen(now) if f"ww|{now.date()}" in self.getan else 0}

    @staticmethod
    def _morgen(now: datetime) -> float:
        return (now.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)).timestamp()

    @staticmethod
    def _ww_ohne(w: Any, now: datetime, std: float) -> list[list[float]] | None:
        """Ohne Plan heizt der Zeitplan zu Beginn des nächsten Zeitfensters."""
        for t in range(2):
            tag = (now + timedelta(days=t)).replace(hour=0, minute=0, second=0, microsecond=0)
            for f in w.cfg["heat"]["we" if tag.weekday() >= 5 else "wd"]:
                h, m = (int(x) for x in f["from"].split(":"))
                a = tag.replace(hour=h, minute=m)
                if a > now:
                    return [[a.timestamp(), a.timestamp() + std * 3600]]
        return None

    def _raeume(self) -> list[Any]:
        """Räume mit Heizplan, die gerade wirklich heizen dürfen."""
        out = []
        for e in self.hass.config_entries.async_entries(DOMAIN):
            c = getattr(e, "runtime_data", None)
            if e.state is ConfigEntryState.LOADED and c is not None and c._plan_enabled() and c.away_temp is None:  # noqa: SLF001
                out.append(c)
        return out

    def _e_heizung(self, ein: dict[str, Any], now: datetime) -> None:
        g, c = self._mgr("general"), self.cfg["heizung"]
        L = [] if g is not None and g.summer else self._raeume()
        if not L or c["art"] == "brenner":
            return
        if not c["art"]:
            self._fehlt("radiator", "Womit heizt du?", "Wähle es unter Freigaben. Vorheizen lohnt sich nur mit Wärmepumpe oder Strom.", "fh")
            return
        kw = sum(x.room_power_kw() for x in L) / COP[c["art"]]
        if kw < 0.2:
            return
        kw = max(0.5, kw * 1.4)   # beim Vorheizen läuft mehr als im Beharren
        abend = now.replace(hour=18, minute=0, second=0, microsecond=0)
        abend = abend if abend > now else abend + timedelta(days=1)
        ein["heizung"] = {"kwh": kw * 2 * c["k"], "kw": kw, "k": c["k"], "von": c["von"], "bis": c["bis"], "ohne": [[abend.timestamp(), abend.timestamp() + 7200]], "ab": self._morgen(now) if f"heizung|{now.date()}" in self.getan else 0}

    def _e_geraete(self, ein: dict[str, Any], now: datetime) -> None:
        g = self._mgr("geraete")
        if g is None or not g.active():
            return
        bedarf, heute = g.needs(), now.date().isoformat()
        for d in g._cfg()["devices"]:  # noqa: SLF001
            did, L = d["id"], [r for r in g.rlog if r.get("d") == d["id"]]
            if did not in bedarf or d.get("typ", "") not in VERSCHIEBBAR or did in g._run or f"g:{did}|{heute}" in self.nein or any(self._tag(r["t"]) == heute for r in L):  # noqa: SLF001
                continue
            tage = sorted({self._tag(r["t"]): r["t"] for r in L[-12:]}.values())
            pause = (tage[-1] - tage[0]) / max(1, len(tage) - 1)
            if now.timestamp() - tage[-1] < 0.6 * pause or now.timestamp() - tage[-1] > max(4 * pause, 14 * 86400):   # noch nicht wieder dran, oder lange nicht mehr benutzt
                continue
            dauer = median(g.durs.get(did) or [7200])
            std = median([(x := dt_util.as_local(dt_util.utc_from_timestamp(r["t"]))).hour + x.minute / 60 for r in L[-10:]])
            a = now.replace(hour=int(std), minute=int(std % 1 * 60), second=0, microsecond=0)
            a = a if a > now else a + timedelta(days=1)
            ein["geraete"].append({"id": did, "name": d["name"], "typ": d.get("typ", ""), "kwh": bedarf[did], "min": max(15, dauer / 60), "ohne": [[a.timestamp(), a.timestamp() + dauer]]})
        ein["geraete"] = ein["geraete"][:5]

    # ---- Rechnen
    def _fest(self) -> dict[str, dict[str, Any]]:
        """Begonnene und zugesagte Blöcke bleiben, wo sie sind (das Auto rechnet mit dem Rest neu)."""
        now, out = time.time(), {}
        for b in self.plan.get("bloecke") or []:
            z = b["zeile"]
            if z in ("auto", "akku") or b["e"] <= now or not self._frei(b):
                continue
            if b["s"] <= now or self._k(b) in self.ja:
                out.setdefault(z, b)
        return out

    async def rechnen(self) -> None:
        if self._rechnet or self._kern() is None:
            return
        self._rechnet = True
        try:
            ein = await self._sammeln()
            ein["fest"] = self._fest()
            self.plan, self.ein, self._neu_ts = H.planen(ein), ein, time.time()
            self.bereit = True
            self._speichern()
        except Exception:  # noqa: BLE001 - ohne Plan laufen alle Module wie eingestellt
            _LOGGER.exception("Hausplan: Rechnen fehlgeschlagen")
        finally:
            self._rechnet = False
        self._melden()

    def _lage(self) -> tuple[Any, ...]:
        """Große Änderungen, nach denen sofort neu gerechnet wird: Auto angesteckt, jemand kommt heim oder geht, Prognose stark anders."""
        w, p = self._mgr("wallbox"), self._mgr("presence")
        r = self._kern().register.frage("solar.prognose")
        kwh = float((r.wert or {}).get("heute") or 0) if r.ok else 0.0
        alt = self._sig[2] if self._sig else kwh
        return ((w.info or {}).get("car") not in (None, 1) if w is not None else False, p.effective() if p is not None else "", kwh if abs(kwh - alt) > max(1.0, alt * 0.25) else alt)

    # ---- Takt: neu rechnen, Blöcke beginnen und beenden
    async def _takt(self, _now: Any = None) -> None:
        try:
            now, sig = time.time(), self._lage()
            if now - self._neu_ts >= NEU_S - 5 or sig != self._sig:
                self._sig = sig
                await self.rechnen()
                await self._vorschlagen()
            await self._umsetzen()
            self._aufraeumen()
        except Exception:  # noqa: BLE001 - der Takt darf nie abbrechen
            _LOGGER.exception("Hausplan: Takt fehlgeschlagen")

    def _aufraeumen(self) -> None:
        ab = (dt_util.now().date() - timedelta(days=1)).isoformat()
        alt = lambda k: k.rsplit("|", 1)[-1] < ab  # noqa: E731
        if any(alt(k) for k in (*self.ja, *self.nein, *self.aus, *self.getan, *self.gemeldet)):
            self.ja, self.getan = {k: v for k, v in self.ja.items() if not alt(k)}, {k: v for k, v in self.getan.items() if not alt(k)}
            self.nein, self.aus, self.gemeldet = ([k for k in L if not alt(k)] for L in (self.nein, self.aus, self.gemeldet))
            self._speichern()

    async def _umsetzen(self) -> None:
        """Beginn und Ende der freigegebenen Blöcke: den Modulen Bescheid geben, ins Protokoll schreiben."""
        now = time.time()
        jetzt = {b["zeile"]: b for b in self.plan.get("bloecke") or [] if b["s"] <= now < b["e"] and self._frei(b) and not (self._weg() and b["zeile"] in ("ww", "heizung"))}
        neu, weg = [z for z in jetzt if z not in self._aktiv], [z for z in self._aktiv if z not in jetzt]
        self._aktiv = jetzt
        for z in neu:
            b, k = jetzt[z], self._k(jetzt[z])
            if k in self.getan and (z != "auto" or self.getan[k] >= b["s"]):   # schon begonnen (Neustart, neu gerechnet)
                if z.startswith("g:"):   # nie zweimal am Tag drücken, auch nicht nach einem Neustart
                    continue
            elif z.startswith("g:") and not await self._starten(b):
                self._aktiv.pop(z, None)   # noch nicht bereit: im nächsten Takt wieder
                continue
            else:
                self._eintrag(b)
                self._ersparnis(b)
            self.getan[k] = b["e"]
            self._speichern()
        if neu or weg:
            await self._anstossen({*neu, *weg})
            self._melden()

    def _ersparnis(self, b: dict[str, Any]) -> None:
        """Für den Monatsbericht: was die gleiche Menge Strom „wie gewohnt“ gekostet hätte, minus was der Block kostet."""
        er = getattr(self._mgr("kern"), "ergebnisse", None)
        try:
            if er is not None and er.bereit:
                er.gespart(H.ersparnis(self.ein, self.plan.get("ohne") or [], b))
        except Exception:  # noqa: BLE001 - nur für den Bericht
            _LOGGER.debug("Hausplan: Ersparnis nicht berechnet", exc_info=True)

    async def _anstossen(self, zeilen: set[str]) -> None:
        """Module neu rechnen lassen; sie fragen dabei ww(), auto() und heiz_delta()."""
        for z, m in (("ww", "wasser"), ("auto", "wallbox")):
            if z in zeilen and self._mgr(m) is not None:
                await self._mgr(m)._tick(None)  # noqa: SLF001
        if "heizung" in zeilen:
            for e in self.hass.config_entries.async_entries(DOMAIN):
                c = getattr(e, "runtime_data", None)
                if c is not None:
                    await c.async_general_changed()

    async def _starten(self, b: dict[str, Any]) -> bool:
        """Gerät mit Fernstart: nur drücken, wenn eine Start-Taste hinterlegt ist und das Gerät bereit ist (Sensor oder „Ja“ von heute)."""
        did = b["zeile"][2:]
        c, g = self.cfg["geraete"].get(did) or {}, self._mgr("geraete")
        eid = c.get("start") or ""
        if not eid:
            if self._k(b) in self.ja:   # ohne Fernstart ist „Ja“ eine Erinnerung
                await self._senden(b["titel"].replace(" starten", ": jetzt starten"), b.get("text") or "", f"swhp_{did}")
                return True
            return False
        st, be = self.hass.states.get(eid), self.hass.states.get(c["bereit"]) if c.get("bereit") else None
        if st is None or st.state == "unavailable" or (g is not None and did in g._run):  # noqa: SLF001
            return False
        if not (self._k(b) in self.ja if be is None else be.state == "on"):
            return False
        dom = eid.split(".")[0]
        await self.hass.services.async_call(dom, "press" if dom in ("button", "input_button") else "turn_on", {"entity_id": eid}, blocking=True)
        return True

    # ---- Protokoll und Rückgängig
    NAME = {"ww": "Warmwasser", "auto": "E-Auto", "heizung": "Heizung", "akku": "Akku"}

    def name(self, zeile: str) -> str:
        if zeile.startswith("g:"):
            g = self._mgr("geraete")
            return next((d["name"] for d in (g._cfg()["devices"] if g is not None else []) if d["id"] == zeile[2:]), "Gerät")  # noqa: SLF001
        return self.NAME.get(zeile, zeile)

    def _eintrag(self, b: dict[str, Any]) -> None:
        z, tz = b["zeile"], dt_util.now().tzinfo
        rueck = {"ww": "Das Warmwasser heizt wieder nur nach deinem Zeitplan.", "auto": "Das Auto lädt wieder so, wie es in Modul 8 eingestellt ist.", "heizung": "Alle Räume gehen zurück auf ihren Heizplan."}.get(z, "")
        protokoll(self.hass, "pn", "start", {"ww": "Warmwasser heizt nach Plan", "auto": f"{b['titel']} nach Plan", "heizung": f"Räume {H._z(b.get('k') or 1)} °C wärmer".replace(",0", "")}.get(z, f"{self.name(z)} gestartet"),  # noqa: SLF001
                  f"bis {H._uhr(b['e'], tz)} Uhr, {b['sonne']} % Sonne" if b["sonne"] >= 50 else f"bis {H._uhr(b['e'], tz)} Uhr, {H._z(b['ct'])} ct",  # noqa: SLF001
                  g=z, frage=f"Warum {self.name(z)} jetzt?", satz=b.get("text") or "", gruende=b.get("gruende") or [], rueck=f"{rueck} Das gilt für heute." if rueck else "", bis=b["e"], daten={"k": self._k(b)})

    async def _zurueck(self, e: dict[str, Any]) -> tuple[str, float | None]:
        k = str(e["daten"].get("k") or "")
        self.ja.pop(k, None)
        if k and k not in self.aus:
            self.aus.append(k)
        await self._umsetzen()
        await self.rechnen()
        ende = dt_util.now().replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)
        return "Der Plan lässt dieses Gerät heute in Ruhe", ende.timestamp()

    async def _wieder(self, e: dict[str, Any]) -> str:
        k = str(e["daten"].get("k") or "")
        self.aus = [x for x in self.aus if x != k]
        self.getan.pop(k, None)
        await self.rechnen()
        await self._umsetzen()
        return "Der Plan darf wieder"

    # ---- Vorschläge: „Ja“ und „Heute nicht“
    def wartet(self) -> list[dict[str, Any]]:
        """Was ein Mensch entscheiden kann: je Gerät der nächste Block, der nur vorgeschlagen ist."""
        out, gesehen = [], set()
        if self.stopp:
            return out
        for b in self.plan.get("bloecke") or []:
            z, k = b["zeile"], self._k(b)
            bereit_fehlt = z.startswith("g:") and self.stufe(z) == "steuern" and not (self.cfg["geraete"].get(z[2:]) or {}).get("bereit") and k not in self.ja
            if z in gesehen or b["e"] <= time.time() or k in self.nein or k in self.aus or (self._frei(b) and not bereit_fehlt) or (self.stufe(z) != "vorschlagen" and not bereit_fehlt):
                continue
            gesehen.add(z)
            out.append({**b, "grad": b.get("k"), "k": k, "laden": bereit_fehlt, "fern": bool((self.cfg["geraete"].get(z[2:]) or {}).get("start")) if z.startswith("g:") else True})
        return out

    async def antwort(self, k: str, ja: bool, wer: str = "") -> None:
        b = next((x for x in self.wartet() if x["k"] == k), None)
        if b is None:
            raise ValueError("Diesen Vorschlag gibt es nicht mehr")
        if ja:
            if b["zeile"] == "auto" and any(x["zeile"] == "auto" for x in self.plan["bloecke"]):
                for x in self.plan["bloecke"]:   # das Auto lädt oft in mehreren Teilen, auch über Mitternacht
                    if x["zeile"] == "auto":
                        self.ja[self._k(x)] = wer or "Hand"
            self.ja[k] = wer or "Hand"
        else:
            self.nein.append(k)
        await self.rechnen()
        await self._umsetzen()

    def _empfaenger(self) -> list[str]:
        g = self._mgr("geraete")
        L = self.cfg["push"]["to"] or (g._cfg().get("notify") if g is not None else None) or []  # noqa: SLF001
        return [x for x in L if self.hass.services.has_service(*x.split(".", 1))]

    async def _senden(self, titel: str, text: str, tag: str, knoepfe: list[dict[str, str]] | None = None) -> None:
        for svc in empfaenger(self.hass, "plan", self._empfaenger()):
            try:
                await senden(self.hass, svc, {"title": titel, "message": text, "data": {"tag": tag, **({"actions": knoepfe} if knoepfe else {})}}, "plan", bis=time.time() + 3600)
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Hausplan: Meldung über %s fehlgeschlagen: %s", svc, err)

    async def _vorschlagen(self) -> None:
        """Vorschläge aufs Handy: nur auf Wunsch, höchstens drei am Tag, nie nachts."""
        now = dt_util.now()
        heute = [k for k in self.gemeldet if k.endswith(now.date().isoformat())]
        if not self.cfg["push"]["an"] or not self.cfg["push"]["to"] or not PUSH_VON <= now.hour < PUSH_BIS:
            return
        for b in self.wartet():
            if len(heute) >= PUSH_MAX:
                return
            if b["k"] in self.gemeldet or self._tag(b["s"]) != now.date().isoformat():
                continue
            self.gemeldet.append(b["k"])
            heute.append(b["k"])
            await self._senden(f"{b['titel']} um {H._uhr(b['s'], now.tzinfo)}?", b.get("text") or "", f"swhp_{b['zeile']}",  # noqa: SLF001
                               [{"action": f"{ACT}JA_{b['k']}", "title": "Ja"}, {"action": f"{ACT}NEIN_{b['k']}", "title": "Heute nicht"}])
            self._speichern()

    async def _knopf(self, event: Any) -> None:
        a = str((event.data or {}).get("action") or "")
        if not a.startswith(ACT):
            return
        art, _, k = a[len(ACT):].partition("_")
        nutzer = await self.hass.auth.async_get_user(event.context.user_id) if event.context.user_id else None
        if nutzer is None or not nutzer.is_admin:   # wie auf der Seite: nur Administratoren geben etwas frei
            return
        try:
            await self.antwort(k, art == "JA", nutzer.name or "")
        except ValueError:
            _LOGGER.debug("Hausplan: Vorschlag %s gibt es nicht mehr", k)

    # ---- Not-Aus
    async def not_aus(self, wer: str = "") -> None:
        """Alles zurücknehmen, was der Plan angestoßen hat, und ihn anhalten. Alarm, Heizplan, Frost- und Legionellenschutz laufen weiter."""
        if self.stopp:
            return
        T = {"ww": "heizt wieder nach Zeitplan", "auto": "lädt wieder wie in Modul 8 eingestellt", "heizung": "läuft wieder nach Heizplan"}
        zu = [{"zeile": z, "n": self.name(z), "t": T.get(z, "läuft zu Ende, der Plan startet nichts mehr")} for z in dict.fromkeys(b["zeile"] for b in self.plan.get("bloecke") or [] if self._frei(b))]
        self.stopp = {"t": time.time(), "wer": str(wer)[:40], "zu": zu}
        self.ja = {}
        await self._umsetzen()
        protokoll(self.hass, "pn", "notaus", "Not-Aus: der Hausplan ist angehalten", f"von {wer or 'Hand'}", g="notaus", frage="Warum steht der Hausplan still?",
                  satz="Jemand hat den Not-Aus gedrückt. Alles läuft nach deinen normalen Einstellungen. Einschalten kann ihn ein Administrator.", gruende=[])
        await self._store.async_save(self._daten())
        self._melden()

    async def wieder_an(self, wer: str = "") -> None:
        if not self.stopp:
            return
        self.stopp = None
        protokoll(self.hass, "pn", "an", "Hausplan wieder eingeschaltet", f"von {wer or 'Hand'}", g="notaus", frage="Warum läuft der Hausplan wieder?", satz="Ein Administrator hat ihn wieder eingeschaltet.", gruende=[])
        await self.rechnen()
        await self._umsetzen()

    # ---- Einstellungen
    async def einstellen(self, raw: dict[str, Any]) -> None:
        st = raw.get("stufen")
        if isinstance(st, dict) and "steuern" in st.values() and not self.sponsor():
            raise ValueError("Steuern gehört zu den Sponsor-Funktionen. Vorschläge bekommst du auch ohne.")
        for k, v in (st or {}).items():
            if k.startswith("g:") and v == "steuern" and not ((raw.get("geraete") or self.cfg["geraete"]).get(k[2:]) or {}).get("start"):
                raise ValueError(f"{self.name(k)}: Ohne Fernstart kann der Plan das Gerät nur vorschlagen.")
        self.cfg = sauber({**self.cfg, **{k: v for k, v in raw.items() if k in self.cfg}})
        await self._store.async_save(self._daten())
        await self.rechnen()
        await self._umsetzen()

    # ---- Oberfläche
    def stand(self) -> dict[str, Any]:
        P = {k: v for k, v in self.plan.items()} if self.bereit else {}
        zeilen = list(dict.fromkeys(["ww", *(f"g:{g['id']}" for g in self.ein.get("geraete") or []), "heizung", "akku", "auto"]))
        B = P.get("bloecke") or []
        typ = {d["id"]: d.get("typ", "") for d in (self._mgr("geraete")._cfg()["devices"] if self._mgr("geraete") is not None else [])}  # noqa: SLF001
        return {"bereit": self.bereit, "t": P.get("t"), "von": P.get("von"), "bis": P.get("bis"), "satz": P.get("satz") or "", "kurve": P.get("kurve"), "bilanz": P.get("bilanz"), "ohne": P.get("ohne") or [],
                "bloecke": [{**b, "grad": b.get("k"), "k": self._k(b), "stufe": self.stufe(b["zeile"]), "frei": self._frei(b), "ja": self._k(b) in self.ja} for b in B],
                "zeilen": [{"id": z, "name": self.name(z), "stufe": self.stufe(z), "typ": typ.get(z[2:], "") if z.startswith("g:") else ""} for z in zeilen if any(b["zeile"] == z for b in B)],
                "wartet": self.wartet(), "fehlt": self.fehlt, "stopp": self.stopp, "sponsor": self.sponsor(), "erinnern": bool(self._empfaenger()), "cfg": self.cfg}

    def freigaben(self) -> dict[str, Any]:
        """Für das Blatt „Freigaben“: alle Geräte des Hauses mit Stufe, auch wenn sie heute keinen Block haben."""
        g, w = self._mgr("geraete"), self._mgr("wasser")
        ger = [{"id": d["id"], "name": d["name"], "typ": d.get("typ", "")} for d in (g._cfg()["devices"] if g is not None and g.active() else []) if not d.get("perm") and d.get("typ", "") in VERSCHIEBBAR]  # noqa: SLF001
        fn = lambda s: s.attributes.get("friendly_name") or s.entity_id  # noqa: E731
        tasten = sorted(({"e": s.entity_id, "n": fn(s)} for s in self.hass.states.async_all(("button", "input_button", "script")) if not s.entity_id.startswith(f"button.{DOMAIN}")), key=lambda x: x["n"].lower())
        melder = sorted(({"e": s.entity_id, "n": fn(s)} for s in self.hass.states.async_all(("binary_sensor", "input_boolean")) if re.search(r"start|remote|fern|bereit|ready|beladen", f"{s.entity_id} {fn(s)}", re.I)), key=lambda x: x["n"].lower())
        return {"cfg": self.cfg, "sponsor": self.sponsor(), "da": {"ww": bool(w is not None and w.active()), "auto": bool(self._mgr("wallbox") is not None and self._mgr("wallbox").cfg.get("enabled")), "heizung": bool(self._raeume()), "akku": bool(self._kern()._akku()[0] is not None)},  # noqa: SLF001
                "stufen": {z: self.stufe(z) for z in ("ww", "auto", "heizung", *(f"g:{d['id']}" for d in ger))}, "ww_art": self._ww_art(), "geraete": ger, "tasten": tasten[:200], "melder": melder[:60],
                "dienste": sorted(f"notify.{s}" for s in self.hass.services.async_services().get("notify", {}) if s not in ("send_message", "persistent_notification", "notify", "reload")), "rang_namen": H.RANG_NAME}
