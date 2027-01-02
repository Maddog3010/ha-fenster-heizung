"""Haus-Energiebuch: Herkunft und Verbleib des Stroms im ganzen Haus, alle 20 Sekunden mitgezählt.

Stundenmittel aus der Langzeitstatistik verrechnen Bezug und Einspeisung bzw. Laden und Entladen innerhalb
derselben Stunde (kurz über der PV-Leistung laden → Akku/Netz, danach Überschuss → im Mittel „alles Solar“).
Das Energiebuch zählt deshalb selbst mit – mit den Sensoren aus Einstellungen → Haus → Energiequellen.

Je Abschnitt werden zehn Werte in kWh gezählt (Reihenfolge = FIELDS):
  pv     Solar direkt ins Haus           bat   Akku entladen ins Haus      net   Netzbezug ins Haus
  exp    Einspeisung                     chg   Akku geladen                gen   PV erzeugt (alle Anlagen)
  imp    Netzbezug gesamt                pvb   Solar in den Akku           pvx   Solar ins Netz
  nb     Netz in den Akku                gen2  davon zweite Anlage (z. B. Balkonkraftwerk)
Regeln wie in Modul 19: Solar deckt zuerst das Haus, Überschuss geht zuerst in den Akku, der Rest ins Netz;
was der Akku darüber hinaus lädt, kam aus dem Netz.

Dazu die Stromkosten je Stunde und Tag mit dem Preis, der gerade gilt (energiekosten.py).

Gespeichert: Stundenwerte 62 Tage, Tageswerte 800 Tage. Modul 19 (und später weitere Module) lesen sie über
fenster_heizung/ebuch.
"""
from __future__ import annotations

import logging
import time
from datetime import datetime, timedelta
from typing import Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.util import dt as dt_util

from . import energiekosten as K
from .backup import SafeStore
from .const import DOMAIN
from .geraete_calc import watts
from .speicher import gesamt, leistung, liste

_LOGGER = logging.getLogger(__name__)

FIELDS = ("pv", "bat", "net", "exp", "chg", "gen", "imp", "pvb", "pvx", "nb", "gen2")
_N = len(FIELDS)


def _pad(r: list) -> list[float] | None:
    """Ältere Zeilen (weniger Felder) mit Nullen auffüllen."""
    if not isinstance(r, list) or not 10 <= len(r) <= _N:
        return None
    try:
        return [float(x) for x in r] + [0.0] * (_N - len(r))
    except (TypeError, ValueError):
        return None
TICK_S = 20
MAX_DT_S = 120.0          # längere Lücken (Neustart, Sensor weg) werden nicht hochgerechnet
KEEP_HOURS_DAYS = 62
KEEP_DAYS = 800
SAVE_EVERY_S = 300
NACHTRAG_NACH_S = 90      # nach dem Start warten, bis Preise und Sensoren da sind
NACHTRAG_ALLE_S = 3600


def _vorladen() -> None:
    """Die übrigen Dateien des Energiebuchs gleich beim Start laden. Ersetzt HACS später den Ordner, läuft bis zum Neustart alles mit dem alten Stand weiter."""
    from . import energiebuch_module, energiebuch_weitere, modul_basis, wallbox_plan  # noqa: F401, PLC0415
    from .module.abrechnung import logic  # noqa: F401, PLC0415


def split_flows(pv: float, grid_import: float, charge: float, discharge: float, pv2: float = 0.0) -> list[float]:
    """Leistungen (W) → die Werte in W (Reihenfolge FIELDS). pv ist die Summe aller Anlagen, pv2 der Anteil der zweiten."""
    pv = max(pv, 0.0)
    imp, exp = max(grid_import, 0.0), max(-grid_import, 0.0)
    chg, dis = max(charge, 0.0), max(discharge, 0.0)
    pv_x = min(exp, pv)
    pv_b = min(chg, max(pv - pv_x, 0.0))
    pv_h = max(pv - pv_x - pv_b, 0.0)
    n_b = min(max(chg - pv_b, 0.0), imp)
    n_h = max(imp - n_b, 0.0)
    return [pv_h, dis, n_h, exp, chg, pv, imp, pv_b, pv_x, n_b, max(pv2, 0.0)]


class EnergiebuchManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_energiebuch")
        self.hours: dict[str, dict[str, list[float]]] = {}   # "JJJJ-MM-TT" → {"0".."23": [10 Werte]}
        self.days: dict[str, list[float]] = {}               # "JJJJ-MM-TT" → [10 Werte]
        self.first = 0.0                                     # Zeitpunkt des ersten gezählten Abschnitts
        self.ok = False                                      # Sensoren vorhanden?
        self.last_err = ""
        self.bdays: dict[str, dict[str, list[float]]] = {}   # je Speicher: "JJJJ-MM-TT" → {"b1": [geladen, entladen]}, nur bei mehreren Speichern
        self._bat_now: dict[str, tuple[float, float]] = {}
        self.khours: dict[str, dict[str, list[float]]] = {}  # Kosten je Stunde, Zeilen wie energiekosten.KFELDER
        self.kdays: dict[str, list[float]] = {}              # Kosten je Tag
        self.kacheln: dict[str, dict[str, list[float]]] = {} # Hausfluss-Kacheln je Tag: Entität → [Solar, Akku, Netz, Euro] (energiebuch_module.py)
        self.kacheln_offen: dict[str, dict[str, list[float]]] = {}  # dasselbe für heute, wird nicht gespeichert
        self.merk: dict[str, list[dict[str, Any]]] = {}      # gemerkte Auswertungen je Benutzer
        self.monate: dict[str, dict[str, Any]] = {}          # fertige Monate dauerhaft: "JJJJ-MM" → energiebuch_module.monat_sichern
        self.mon_tag = ""                                    # an diesem Tag zuletzt gesichert
        self.entg = False                                    # entgangene Einspeisevergütung mitrechnen
        self._nt_leer: set[str] = set()                      # Tage, für die es keinen Preis gibt – nicht jede Stunde neu fragen
        self._nt_ts = 0.0                                    # nächster Nachtrag (Kosten vergangener Stunden)
        self._ts = 0.0
        self._saved = 0.0
        self._unsubs: list[CALLBACK_TYPE] = []

    async def async_start(self) -> None:
        d = await self._store.async_load()
        if isinstance(d, dict):
            self.first = float(d.get("first") or 0)
            for k, v in (d.get("hours") or {}).items():
                if isinstance(v, dict):
                    self.hours[str(k)] = {str(h): p for h, r in v.items() if (p := _pad(r)) is not None}
            for k, v in (d.get("days") or {}).items():
                if (p := _pad(v)) is not None:
                    self.days[str(k)] = p
            for k, v in (d.get("bdays") or {}).items():
                if isinstance(v, dict):
                    self.bdays[str(k)] = {str(b): [float(r[0]), float(r[1])] for b, r in v.items() if isinstance(r, list) and len(r) == 2}
            for k, v in (d.get("khours") or {}).items():
                if isinstance(v, dict):
                    self.khours[str(k)] = {str(h): z for h, r in v.items() if (z := K.zeile(r)) is not None}
            for k, v in (d.get("kdays") or {}).items():
                if (z := K.zeile(v)) is not None:
                    self.kdays[str(k)] = z
            for k, v in (d.get("kacheln") or {}).items():
                if isinstance(v, dict):
                    self.kacheln[str(k)] = {str(e): [float(x) for x in r] for e, r in v.items() if isinstance(r, list) and len(r) == 4}
        if isinstance(d, dict) and isinstance(d.get("merk"), dict):
            self.merk = {str(u): [x for x in v if isinstance(x, dict)] for u, v in d["merk"].items() if isinstance(v, list)}
        if isinstance(d, dict):
            self.entg = d.get("entg") is True
            self.monate = {str(m): x for m, x in (d.get("monate") or {}).items() if isinstance(x, dict) and isinstance(x.get("o"), dict) and isinstance(x.get("m"), dict)}
        try:
            _vorladen()
        except ImportError as err:   # unvollständig kopiert oder mitten in einem Update: zählen geht trotzdem
            _LOGGER.warning("Energiebuch: Eine Datei fehlt (%s). Home Assistant neu starten, hilft das nicht, Strom & Wärme in HACS erneut herunterladen", err)
        self._ts = time.time()
        self._nt_ts = self._ts + NACHTRAG_NACH_S
        self._unsubs.append(async_track_time_interval(self.hass, self._tick, timedelta(seconds=TICK_S)))
        self._kern_anmelden()

    def async_stop(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()
        kern = self.hass.data.get(DOMAIN, {}).get("kern")
        if kern is not None:
            try:
                kern.register.zurueckziehen("energiebuch")
            except Exception:  # noqa: BLE001 - Aufräumen darf nie stören
                _LOGGER.debug("Energiebuch: Kern-Abmeldung fehlgeschlagen", exc_info=True)
        self._save(now=True)

    # ---- Kern (nur in der next-Version vorhanden): das Energiebuch (Module 3 und 19) bietet Summen und Tageswerte an (nur lesend)
    def _kern_anmelden(self) -> None:
        """Neuaufbau P3c: Summen und Tageswerte für andere Module anbieten. Nur mit Sponsor Max in next; ohne Kern (beta) geschieht nichts."""
        kern = self.hass.data.get(DOMAIN, {}).get("kern")
        if kern is None:
            return
        try:
            r, bed = kern.register, kern.next_erlaubt
            r.anbieten("energie.summe", "energiebuch", self.kern_summe, bedingung=bed)
            r.anbieten("energie.tage", "energiebuch", self.kern_tage, bedingung=bed)
            r.anbieten("energie.vollstaendig", "energiebuch", self.kern_vollstaendig, bedingung=bed)
        except Exception:  # noqa: BLE001 - der Kern darf das Modul nie stören
            _LOGGER.debug("Energiebuch: Kern-Anmeldung fehlgeschlagen", exc_info=True)

    @staticmethod
    def _tag(s: Any) -> str | None:
        try:
            return datetime.strptime(str(s), "%Y-%m-%d").strftime("%Y-%m-%d")
        except ValueError:
            return None

    def kern_summe(self, von: str | None = None, bis: str | None = None) -> dict[str, float] | None:
        """Summe der Tageswerte in kWh von `von` (inklusive) bis `bis` (exklusive), JJJJ-MM-TT; ohne Angabe heute. Namen wie FIELDS plus `use` (Hausverbrauch); None ohne Sensoren, mit ungültigem Datum oder über 800 Tage."""
        if not self.ok:
            return None
        heute = dt_util.now().date()
        a = self._tag(von) if von is not None else heute.isoformat()
        b = self._tag(bis) if bis is not None else (heute + timedelta(days=1)).isoformat()
        if a is None or b is None or not a < b or (datetime.fromisoformat(b) - datetime.fromisoformat(a)).days > KEEP_DAYS:
            return None
        return {k: round(v, 3) for k, v in self.totals(a, b).items()}

    def kern_vollstaendig(self, tag: str | None = None) -> bool | None:
        """Hat das Energiebuch den Tag (JJJJ-MM-TT, ohne Angabe heute) von Anfang an gezählt? None ohne Sensoren oder bei ungültigem Datum."""
        if not self.ok:
            return None
        t = self._tag(tag) if tag is not None else dt_util.now().date().isoformat()
        if t is None:
            return None
        return self.covers(dt_util.start_of_local_day(datetime.fromisoformat(t).date()).timestamp())

    def kern_tage(self, anzahl: int = 7) -> list[dict[str, Any]] | None:
        """Tageswerte der letzten `anzahl` Tage (1–60, heute eingeschlossen): [{"d", "v": {Name: kWh}}]; None ohne Sensoren oder ohne Werte."""
        if not self.ok:
            return None
        try:
            n = max(1, min(int(anzahl), 60))
        except (TypeError, ValueError):
            return None
        heute = dt_util.now().date()
        a, b = (heute - timedelta(days=n - 1)).isoformat(), (heute + timedelta(days=1)).isoformat()
        rows = [{"d": d, "v": {k: round(x, 3) for k, x in zip(FIELDS, v)}} for d, v in sorted(self.days.items()) if a <= d < b]
        return rows or None

    def _save(self, now: bool = False) -> None:
        self._saved = time.time()
        self._store.async_delay_save(lambda: {"first": self.first, "hours": self.hours, "days": self.days, "bdays": self.bdays, "khours": self.khours, "kdays": self.kdays, "kacheln": self.kacheln, "merk": self.merk, "monate": self.monate, "entg": self.entg}, 1 if now else 10)

    # ------------------------------------------------------------ Sensoren lesen (Einstellungen → Haus → Energiequellen)
    def _w(self, eid: str) -> float | None:
        if not eid:
            return None
        st = self.hass.states.get(eid)
        return watts(st.state, st.attributes.get("unit_of_measurement")) if st is not None else None

    def _powers(self) -> tuple[float, float, float, float, float] | None:
        haus = self.hass.data.get(DOMAIN, {}).get("haus")
        en = ((haus.data if haus is not None else {}) or {}).get("energy") or {}
        ent = en.get("ent") or {}
        pv1, pv2 = self._w(ent.get("pv", "")), self._w(ent.get("pv2", ""))
        g = self._w(ent.get("grid", ""))
        if (pv1 is None and pv2 is None) or g is None:
            return None  # ohne Solar- und Netzleistung lässt sich nichts zuordnen
        grid_import = g if en.get("sign") == "import" else -g
        bats = liste(en)
        self._bat_now = {b["id"]: leistung(b, self._w) for b in bats}
        chg, dis = gesamt(list(self._bat_now.values())) if bats else (0.0, 0.0)
        return (pv1 or 0.0) + (pv2 or 0.0), grid_import, chg, dis, (pv2 or 0.0)

    # ------------------------------------------------------------ Takt
    async def _tick(self, _now: Any = None) -> None:
        now = time.time()
        dt = now - self._ts
        self._ts = now
        if now >= self._nt_ts:
            self._nt_ts = now + NACHTRAG_ALLE_S
            self.hass.async_create_task(self.async_nachtrag())
        p = self._powers()
        self.ok = p is not None
        if p is None or dt <= 0 or dt > MAX_DT_S:
            return
        flows = split_flows(*p)
        ln = dt_util.now()
        day, hr = ln.strftime("%Y-%m-%d"), str(ln.hour)
        hrow = self.hours.setdefault(day, {}).setdefault(hr, [0.0] * _N)
        drow = self.days.setdefault(day, [0.0] * _N)
        for i, w in enumerate(flows):
            kwh = w * dt / 3_600_000
            hrow[i] += kwh
            drow[i] += kwh
        if len(self._bat_now) > 1:
            brow = self.bdays.setdefault(day, {})
            for bid, (c, d) in self._bat_now.items():
                r = brow.setdefault(bid, [0.0, 0.0])
                r[0] += c * dt / 3_600_000
                r[1] += d * dt / 3_600_000
        self._kosten(day, hr, ln, [w * dt / 3_600_000 for w in flows])
        if not self.first:
            self.first = now - dt
        self._prune(ln)
        if now - self._saved >= SAVE_EVERY_S:
            self._save()

    def _kosten(self, day: str, hr: str, ln: datetime, e: list[float]) -> None:
        """Diesen Takt gleich mit dem Preis von jetzt bewerten. Ohne Preis bleibt er offen, der Nachtrag holt ihn später."""
        ct = K.strom_ct(self.hass, ln)
        if ct is None:
            return
        z = K.werte(e[6], e[3], e[0] + e[1] + e[2], ct, K.feed_ct(self.hass, ln))
        K.dazu(self.khours.setdefault(day, {}).setdefault(hr, [0.0] * len(K.KFELDER)), z)
        K.dazu(self.kdays.setdefault(day, [0.0] * len(K.KFELDER)), z)

    async def async_nachtrag(self) -> int:
        """Kosten vergangener Stunden nachrechnen, soweit der damalige Preis bekannt ist."""
        ln = dt_util.now()
        n = await self._kosten_nachtrag(ln)
        try:
            from .energiebuch_module import kacheln_nachtragen  # noqa: PLC0415
            n += await kacheln_nachtragen(self.hass, self, sorted(self.hours))   # aufheben, bevor die Stundenwerte wegfallen
        except Exception:  # noqa: BLE001 - ohne Statistik fehlen nur die weiteren Geräte
            _LOGGER.debug("Energiebuch: Kacheln nachtragen fehlgeschlagen", exc_info=True)
        try:
            from .energiebuch_module import monate_sichern  # noqa: PLC0415
            n += await monate_sichern(self.hass, self)
        except Exception:  # noqa: BLE001 - morgen noch einmal
            _LOGGER.exception("Energiebuch: Monate sichern fehlgeschlagen")
            self.mon_tag = ln.strftime("%Y-%m-%d")
        if n:
            self._save()
        return n

    async def _kosten_nachtrag(self, ln: datetime) -> int:
        neu = (ln - timedelta(days=2)).strftime("%Y-%m-%d")
        tage = [d for d, v in self.days.items() if (d >= neu or d not in self._nt_leer) and any(K.offen(v, self.kdays.get(d)))]
        if not tage:
            return 0
        try:
            preis = await K.verlauf(self.hass, tage)
            n = K.nachtragen({d: self.hours.get(d) or {} for d in tage}, {d: self.days[d] for d in tage}, self.khours, self.kdays, preis,
                             lambda d: K.feed_ct(self.hass, datetime.fromisoformat(d)), (ln.strftime("%Y-%m-%d"), dt_util.now().hour))
        except Exception:  # noqa: BLE001 - die Kosten dürfen das Zählen nie stören
            _LOGGER.debug("Energiebuch: Kosten nachrechnen fehlgeschlagen", exc_info=True)
            return 0
        self._nt_leer.update(tage)
        return n

    def _prune(self, ln: datetime) -> None:
        cut_h = (ln - timedelta(days=KEEP_HOURS_DAYS)).strftime("%Y-%m-%d")
        cut_d = (ln - timedelta(days=KEEP_DAYS)).strftime("%Y-%m-%d")
        for k in [k for k in self.hours if k < cut_h]:
            del self.hours[k]
        for k in [k for k in self.khours if k < cut_h]:
            del self.khours[k]
        for k in [k for k in self.kdays if k < cut_d]:
            del self.kdays[k]
        for k in [k for k in self.kacheln if k < cut_d]:
            del self.kacheln[k]
        for k in [k for k in self.days if k < cut_d]:
            del self.days[k]
        for k in [k for k in self.bdays if k < cut_d]:
            del self.bdays[k]

    # ------------------------------------------------------------ Abfrage
    def erster_tag(self) -> str:
        """Erster Tag, den das Energiebuch von Anfang an gezählt hat, oder leer."""
        if not self.first:
            return ""
        f = dt_util.as_local(dt_util.utc_from_timestamp(self.first))
        return (f if f.hour == 0 and f.minute < 2 else f + timedelta(days=1)).strftime("%Y-%m-%d")

    def covers(self, start_ts: float) -> bool:
        """Hat das Energiebuch ab diesem Zeitpunkt (Sekunden) lückenlos gezählt?"""
        return bool(self.first) and self.first <= start_ts + 60

    def totals(self, start: str, end: str) -> dict[str, float]:
        """Summe der Tageswerte von start (inkl.) bis end (exkl.), JJJJ-MM-TT, als Name → kWh."""
        t = [0.0] * _N
        for day, v in self.days.items():
            if start <= day < end:
                for i, x in enumerate(v):
                    t[i] += x
        out = dict(zip(FIELDS, t))
        out["use"] = out["pv"] + out["bat"] + out["net"]
        return out

    def query(self, start: str, end: str, res: str) -> dict[str, Any]:
        """start/end JJJJ-MM-TT (end exklusiv). res „hour“: Stundenwerte, sonst Tageswerte."""
        rows: list[dict[str, Any]] = []
        if res == "hour":
            for day in sorted(k for k in self.hours if start <= k < end):
                for h, v in sorted(self.hours[day].items(), key=lambda x: int(x[0])):
                    rows.append({"d": day, "h": int(h), "v": [round(x, 5) for x in v]})
        else:
            for day in sorted(k for k in self.days if start <= k < end):
                rows.append({"d": day, "v": [round(x, 5) for x in self.days[day]]})
        bats: dict[str, list[float]] = {}
        for day, v in self.bdays.items():
            if start <= day < end:
                for bid, r in v.items():
                    t = bats.setdefault(bid, [0.0, 0.0])
                    t[0] += r[0]
                    t[1] += r[1]
        bats = {k: [round(x, 3) for x in v] for k, v in bats.items()}
        return {"ok": self.ok, "kosten": K.summe(self.kdays, start, end), "bats": bats, "bats_first": min(self.bdays) if self.bdays else "", "first": self.first, "fields": list(FIELDS), "rows": rows, "hours_from": min(self.hours) if self.hours else ""}
