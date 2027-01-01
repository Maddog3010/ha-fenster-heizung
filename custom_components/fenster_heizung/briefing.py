"""Sponsor Max (Max 1): Morgen-Briefing und optionaler Abend-Rückblick.

Eine Meldung am Morgen zur gewählten Uhrzeit, gebaut aus den Daten, die die Integration schon hat: Solarprognose
(Modul 16 bzw. Forecast.Solar), Strompreis (Tibber), beste Startzeit der Geräte (Modul 4), Auto (Modul 8), Heizung und
Fenster (Modul 1) und Auffälligkeiten aus der Gerätediagnose. Jeder Baustein ist einzeln abschaltbar und fällt einfach
weg, wenn seine Daten fehlen. Es wird nichts geschaltet und nichts nach außen geschickt außer der Meldung selbst.
Nur aktiv mit einem gültigen Max-Schlüssel (oder dem Entwickler-Zugang).
"""
from __future__ import annotations

import logging
import re
from datetime import datetime, timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.helpers.event import async_track_time_change
from homeassistant.util import dt as dt_util

from .backup import SafeStore
from .const import DOMAIN
from .stromanbieter import dienst
from .melden import empfaenger, senden

_LOGGER = logging.getLogger(__name__)

BLOCKS = ("haus", "sun", "price", "dev", "car", "heat", "warn", "wart", "muell", "gar")  # muell und gar sind nicht vorgewählt
_TIME = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
_NOTIFY = re.compile(r"^notify\.[a-z0-9_]+$")


def default_cfg() -> dict[str, Any]:
    return {"on": False, "time": "06:30", "evening": False, "evening_time": "21:00",
            "blocks": ["haus", "sun", "price", "dev", "car", "heat", "warn", "wart"], "notify": [], "tablet": True}


def clean_cfg(raw: Any) -> dict[str, Any]:
    r = raw if isinstance(raw, dict) else {}
    d = default_cfg()
    out = {
        "on": bool(r.get("on", d["on"])),
        "time": r.get("time") if isinstance(r.get("time"), str) and _TIME.match(r["time"]) else d["time"],
        "evening": bool(r.get("evening", d["evening"])),
        "evening_time": r.get("evening_time") if isinstance(r.get("evening_time"), str) and _TIME.match(r["evening_time"]) else d["evening_time"],
        "blocks": [b for b in BLOCKS if b in (r.get("blocks") if isinstance(r.get("blocks"), list) else d["blocks"])],
        "notify": list(dict.fromkeys(n for n in (r.get("notify") or []) if isinstance(n, str) and _NOTIFY.match(n)))[:6],
        "tablet": bool(r.get("tablet", d["tablet"])),
    }
    return out


def _num(v: float, d: int = 1) -> str:
    return f"{v:.{d}f}".replace(".", ",")


class BriefingManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_briefing")
        self.cfg = default_cfg()
        self.last: dict[str, Any] = {}  # letzte Meldung (für Lounge und Tablet-Kachel)
        self._unsub: CALLBACK_TYPE | None = None

    async def async_start(self) -> None:
        d = await self._store.async_load() or {}
        cfg = d.get("cfg")
        if isinstance(cfg, dict) and isinstance(cfg.get("blocks"), list) and not d.get("wart"):   # neuer Baustein „Wartung“: einmal dazu, danach gilt die eigene Auswahl
            cfg = {**cfg, "blocks": [*cfg["blocks"], "wart"]}
        self.cfg = clean_cfg(cfg)
        self.last = d.get("last") if isinstance(d.get("last"), dict) else {}
        self._unsub = async_track_time_change(self.hass, self._tick, second=5)
        self._kern_anmelden()

    def async_stop(self) -> None:
        if self._unsub:
            self._unsub()
            self._unsub = None
        try:
            kern = self.hass.data.get(DOMAIN, {}).get("kern")
            if kern is not None:
                kern.register.zurueckziehen("briefing")
        except Exception:  # noqa: BLE001 - Aufräumen darf nie stören
            _LOGGER.debug("Briefing: Kern-Abmeldung fehlgeschlagen", exc_info=True)

    # ---- Kern (nur in der next-Version vorhanden): Briefing bietet seine Daten an (nur lesend)
    def _kern_anmelden(self) -> None:
        """Neuaufbau P3e: Die letzte Meldung des Morgen-Briefings für andere Module anbieten. Nur mit Sponsor Max in next; ohne Kern (beta) geschieht nichts."""
        try:
            kern = self.hass.data.get(DOMAIN, {}).get("kern")
            if kern is None:
                return
            r, bed = kern.register, kern.next_erlaubt
            r.anbieten("briefing.letzte", "briefing", self.kern_letzte, bedingung=bed)
        except Exception:  # noqa: BLE001 - der Kern darf das Modul nie stören
            _LOGGER.debug("Briefing: Kern-Anmeldung fehlgeschlagen", exc_info=True)

    def kern_letzte(self) -> dict[str, Any] | None:
        """Letzte Meldung des Briefings: {"art" (morning, evening), "titel", "zeilen", "zeit", "gesendet", "test"}; None, wenn es nicht erlaubt ist oder noch keine gab."""
        if not self._allowed() or not self.last:
            return None
        l = self.last
        return {"art": l.get("kind") or "", "titel": l.get("title") or "", "zeilen": list(l.get("lines") or []), "zeit": l.get("ts") or "",
                "gesendet": bool(l.get("sent")), "test": bool(l.get("test"))}

    def _save(self) -> None:
        self._store.async_delay_save(lambda: {"cfg": self.cfg, "last": self.last, "wart": True}, 5)

    def _allowed(self) -> bool:
        sm = self.hass.data.get(DOMAIN, {}).get("sponsor")
        try:
            return bool(sm and sm.is_max())
        except Exception:  # noqa: BLE001 - ohne Prüfung kein Briefing
            return False

    async def async_set(self, raw: Any) -> dict[str, Any]:
        self.cfg = clean_cfg({**self.cfg, **(raw if isinstance(raw, dict) else {})})
        self._save()
        return self.snapshot()

    def snapshot(self) -> dict[str, Any]:
        return {"cfg": self.cfg, "last": self.last, "allowed": self._allowed(), "blocks": list(BLOCKS)}

    async def _tick(self, now: datetime) -> None:
        if not self.cfg["on"] or not self._allowed():
            return
        hm = now.strftime("%H:%M")
        if hm == self.cfg["time"]:
            await self.async_send("morning")
        elif self.cfg["evening"] and hm == self.cfg["evening_time"]:
            await self.async_send("evening")

    # ------------------------------------------------------------ Inhalt
    async def build(self, kind: str = "morning") -> dict[str, Any]:
        D = self.hass.data.get(DOMAIN, {})
        lines: list[str] = []
        if kind == "evening":
            lines += [x for x in (self._evening(D),) if x]
            return {"title": "🌙 Abend-Rückblick", "lines": lines or ["Heute gab es nichts Besonderes."]}
        for b in self.cfg["blocks"]:
            try:
                fn = {"haus": self._haus, "sun": self._sun, "price": self._price, "dev": self._dev, "car": self._car, "heat": self._heat, "warn": self._warn, "wart": self._wart, "muell": self._muell, "gar": self._gar}[b]
                r = await fn(D)
            except Exception:  # noqa: BLE001 - ein fehlender Baustein darf das Briefing nicht verhindern
                _LOGGER.debug("Briefing-Baustein %s fehlgeschlagen", b, exc_info=True)
                r = None
            if r:
                lines.append(r)
        mxx = D.get("mxx")  # Sponsor-Max-Extras: Wochennote, Schimmelrisiko, Heizkosten von gestern (nur morgens)
        if mxx is not None and kind == "morning":
            try:
                lines += mxx.brief_lines()
            except Exception:  # noqa: BLE001
                _LOGGER.debug("Briefing: Max-Extras fehlgeschlagen", exc_info=True)
        return {"title": "☀️ Guten Morgen – dein Tag", "lines": lines or ["Heute liegen keine Daten für das Briefing vor."]}

    @staticmethod
    def _kern(D: dict, name: str, **kw: Any) -> Any:
        """Antwort einer Fähigkeit aus dem Kern (Neuaufbau P3f, Pilot); None, wenn es keinen Kern oder keine Antwort gibt. Dann gilt der bisherige Weg."""
        kern = D.get("kern")
        if kern is None:
            return None
        try:
            a = kern.register.frage(name, **kw)
        except Exception:  # noqa: BLE001 - der Kern darf das Briefing nie stören
            return None
        return a.wert if a.ok else None

    async def _sun(self, D: dict) -> str | None:
        from .solar import best_window, day_sums, hourly
        kp, ks = self._kern(D, "solar.prognose"), self._kern(D, "solar.stunden", tag=0)
        if kp is not None and ks is not None:  # Pilot: die Zahlen kommen über den Kern, gleiche Quelle wie Modul 16
            kwh, best = kp["heute"], best_window([[r["h"], r["kwh"]] for r in ks])
        else:
            sm = D.get("solar")
            if sm is None:
                return None
            wh, _ = await sm.prognose()  # gleiche Quelle wie Modul 16
            if not wh:
                return None
            now = dt_util.now()
            kwh = day_sums(wh, now.tzinfo, now.date())
            best = best_window(hourly(wh, now.tzinfo, now.date()))
        if kwh <= 0:
            return None
        line = f"☀️ Sonne: {_num(kwh)} kWh erwartet" + (f", am meisten {best['from']}–{best['to']} Uhr" if best else "")
        wa = D.get("waechter")
        if wa is not None and wa.allowed():  # Woche voraus: bester Tag der Woche
            try:
                tips = (await wa.week()).get("tips") or []
                if tips:
                    line += f" · {tips[0]}"
            except Exception:  # noqa: BLE001
                pass
        return line

    async def _price(self, D: dict) -> str | None:
        now = dt_util.now()
        kt = self._kern(D, "tarif.tagestief")
        if kt is not None and kt["quelle"] in ("tibber", "octopus"):  # Pilot: Preisreihe über den Kern, gleiche Tibber-Preise wie im Preisdienst
            start, ct = dt_util.as_local(dt_util.utc_from_timestamp(kt["s"])), kt["ct"]
            return f"€ Strom am günstigsten ab {start:%H:%M} Uhr ({_num(ct)} ct)"
        tm = dienst(self.hass)
        if tm is None:
            return None
        c = await tm.async_prices()
        if not c or not c.get("prices"):
            return None
        today = [p for p in c["prices"] if p["start"].astimezone(now.tzinfo).date() == now.date() and p["start"] >= now - timedelta(hours=1)]
        if not today:
            return None
        lo = min(today, key=lambda p: p["ct"])
        return f"€ Strom am günstigsten ab {lo['start'].astimezone(now.tzinfo):%H:%M} Uhr ({_num(lo['ct'])} ct)"

    async def _dev(self, D: dict) -> str | None:
        ku = self._kern(D, "geraete.uebersicht")
        if ku is not None:  # Pilot: Geräte über den Kern
            best = [(d["beste_start"], d["name"]) for d in ku if d.get("beste_start")]
        else:
            gm = D.get("geraete")
            if gm is None or not gm.active():
                return None
            snap = gm.snapshot()
            best = [(d["best"]["ts"], d["name"]) for d in snap.get("devices", []) if d.get("best") and not d.get("running")]
        if not best:
            return None
        ts, name = min(best)
        at = dt_util.as_local(dt_util.utc_from_timestamp(ts))
        if at.date() != dt_util.now().date():
            return None
        return f"🧺 {name} am besten ab {at:%H:%M} Uhr"

    async def _car(self, D: dict) -> str | None:
        ks = self._kern(D, "auto.status")
        if ks is not None:  # Pilot: Ladestand über den Kern
            soc = ks["ladestand"]
        else:
            wb = D.get("wallbox")
            if wb is None:
                return None
            soc = wb._soc()  # noqa: SLF001
        if soc is None:
            return None
        txt = f"🚗 Auto {round(soc)} %"
        ab = (ks or {}).get("abfahrt")
        if ab and (ks.get("bedarf_kwh") or 0) >= 0.3 and ks.get("ziel") and (t := dt_util.parse_datetime(str(ab))) is not None:
            txt += f", lädt bis {dt_util.as_local(t):%H:%M} Uhr auf {round(ks['ziel'])} %" + (f" für etwa {ks['kosten']:.2f} €".replace(".", ",") if ks.get("kosten") else "")
        return txt

    async def _heat(self, D: dict) -> str | None:
        rooms = opened = 0
        for entry in self.hass.config_entries.async_entries(DOMAIN):
            ctrl = getattr(entry, "runtime_data", None)
            if ctrl is None or entry.state is not ConfigEntryState.LOADED:
                continue
            rooms += 1
            try:
                opened += 1 if ctrl.window_open() else 0
            except Exception:  # noqa: BLE001
                continue
        if not rooms:
            return None
        pm = D.get("presence")
        ka = self._kern(D, "anwesenheit.status")  # Pilot: Anwesenheit über den Kern
        mode = {"away": "Abwesend", "vacation": "Urlaub"}.get(ka["modus"] if ka is not None else (pm.effective() if pm else "home"), "")
        txt = "alle Fenster zu" if not opened else f"{opened} {'Fenster' if opened == 1 else 'Fenster'} offen"
        return f"🔥 Heizung {'· ' + mode + ' · ' if mode else 'normal, '}{txt}"

    async def _warn(self, D: dict) -> str | None:
        dm, wa = D.get("diag"), D.get("waechter")
        kf = self._kern(D, "waechter.funde")
        funde = [f["text"] for f in kf] if kf is not None else [f["t"] for f in (wa.findings() if wa is not None else [])]  # Pilot: Funde über den Kern
        items = [p[2] for p in (dm.problems() if dm is not None else [])] + funde
        if not items:
            return None
        return f"⚠️ {items[0]}" + (f" (+{len(items) - 1} weitere)" if len(items) > 1 else "")

    async def _muell(self, D: dict) -> str | None:
        mm = D.get("muell")  # Modul 17, stellt seinen Manager unter „muell“ bereit
        if mm is None or not hasattr(mm, "briefing_line"):
            return None
        return mm.briefing_line()

    async def _wart(self, D: dict) -> str | None:
        wm = D.get("wartung")  # Modul 15: fällige Termine
        return wm.termin_zeile() if wm is not None else None

    async def _gar(self, D: dict) -> str | None:
        wm = D.get("wartung")  # Modul 15: Garantien aus der Haus-Akte (Lab, nur Sponsor Max)
        if wm is None or not hasattr(wm, "briefing_line"):
            return None
        return wm.briefing_line()

    def _haus_line(self, D: dict, day: str, label: str) -> str | None:
        """Haus-Energiebuch: Verbrauch, Solaranteil, Autarkie und Einspeisung eines Tages."""
        d = datetime.fromisoformat(day).date()
        end = (d + timedelta(days=1)).isoformat()
        voll, kt = self._kern(D, "energie.vollstaendig", tag=day), self._kern(D, "energie.summe", von=day, bis=end)
        if voll is not None and kt is not None:  # Pilot: Energiebuch über den Kern
            if not voll:
                return None  # Tag nicht vollständig gezählt
            t = kt
        else:
            eb = D.get("ebuch")
            if eb is None:
                return None
            if not eb.covers(dt_util.start_of_local_day(d).timestamp()):
                return None  # Tag nicht vollständig gezählt
            t = eb.totals(day, end)
        if t["use"] < 0.05:
            return None
        sol = round(t["pv"] / t["use"] * 100)
        aut = round((1 - t["net"] / t["use"]) * 100)
        exp = f" · {_num(t['exp'])} kWh eingespeist" if t["exp"] >= 0.1 else ""
        return f"🏠 {label}: {_num(t['use'])} kWh verbraucht · {sol} % Solar · Autarkie {aut} %{exp}"

    async def _haus(self, D: dict) -> str | None:
        y = (dt_util.now() - timedelta(days=1)).strftime("%Y-%m-%d")
        return self._haus_line(D, y, "Gestern")

    def _evening(self, D: dict) -> str | None:
        h = self._haus_line(D, dt_util.now().strftime("%Y-%m-%d"), "Heute")
        sv = self._evening_dev(D)
        if h and sv:
            sv = sv.replace("Heute ", "", 1)
        return " · ".join(x for x in (h, sv) if x) or None

    def _evening_dev(self, D: dict) -> str | None:
        gm = D.get("geraete")
        if gm is None or not gm.active():
            return None
        day = dt_util.now().strftime("%Y-%m-%d")
        sv = kwh = own = 0.0
        for row in (gm.days.get(day) or {}).values():
            kwh += row[0] + row[1] + row[2]
            own += row[0] + row[1]
            sv += row[4]
        if kwh <= 0:
            return None
        return f"Heute {_num(sv, 2)} € gespart · {round(own / kwh * 100)} % eigener Strom"

    async def async_send(self, kind: str = "morning", test: bool = False) -> dict[str, Any]:
        msg = await self.build(kind)
        text = "\n".join(msg["lines"])
        sent = 0
        for svc in empfaenger(self.hass, "tipps", self.cfg["notify"]):
            domain, name = svc.split(".", 1)
            if self.hass.services.has_service(domain, name):
                try:
                    await senden(self.hass, svc, {"title": msg["title"] + (" (Probe)" if test else ""), "message": text}, "tipps", sofort=True, blocking=True)   # Uhrzeit selbst gewählt
                    sent += 1
                except Exception as err:  # noqa: BLE001
                    _LOGGER.warning("Briefing über %s fehlgeschlagen: %s", svc, err)
        self.last = {"kind": kind, "title": msg["title"], "lines": msg["lines"], "ts": dt_util.now().isoformat(timespec="minutes"), "sent": sent, "test": test}
        self._save()
        return {"ok": sent > 0 or not self.cfg["notify"], "sent": sent, "msg": msg, "no_service": not self.cfg["notify"]}
