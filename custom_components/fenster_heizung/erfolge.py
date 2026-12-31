"""Erfolge 2.0 (Lounge 2.0, Stufe L4): zählt aus den eigenen Daten, ohne etwas zu senden.

Alle starten bei null: gezählt wird ab dem Tag, an dem die Erfolge zum ersten Mal laufen. Aus dem vorhandenen Verlauf (Energiebuch)
gibt es einmalig den Veteranen-Bonus – nur Punkte, keine Plaketten. Erfolge zählen auch ohne Sponsoring (Vorschau „Du hättest schon …“),
Punkte aber nur mit; was in einer Pause erreicht wurde, wird bei Verlängerung gutgeschrieben.
"""
from __future__ import annotations

import logging
import secrets
from datetime import timedelta
from typing import Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.helpers.event import async_call_later, async_track_time_interval
from homeassistant.util import dt as dt_util

from .backup import SafeStore
from .const import DOMAIN
from .diag import diag_log
from .kern import erfolge_logic as E
from .kern import raetsel_ketten as RK
from .kern import raetsel_logic as RL
from .kern.erfolge_geheim import GEHEIM
from .kern.erfolge_katalog import ERFOLGE, KATEGORIEN

_LOGGER = logging.getLogger(__name__)

# Geheime Erfolge zählen wie die übrigen (nur ohne Messgröße; sie werden durch Ereignisse gefunden)
GEHEIM_KAT = [{"id": g["id"], "tier": g["tier"], "stufen": None, "metrik": None} for g in GEHEIM]
ALLE = ERFOLGE + GEHEIM_KAT
GEHEIM_BY = {g["id"]: g for g in GEHEIM}
EREIGNISSE = {"konami": "retro", "logo7": "kleiner_funke", "krone10": "kronjuwelen", "version3": "entwickler_modus", "hallowelt": "hallo_welt",
              "embleme6": "alle_sechs", "geduld": "geduldsprobe"}
SUMMEN = ("pv_kwh", "exp_kwh", "selbst_kwh", "autark90_tage", "rekord_tage", "sonnenwochen", "speicher_tage", "eigen_monate", "s_neujahr", "s_fruehling",
          "s_sonnenwende", "s_wintersonne", "challenges", "handy_tage", "tablet_tage", "farben", "geteilt", "stimmen")
# Zähler aus der Lounge selbst: Tage je Gerätetyp (einmal je Tag) und Mengen verschiedener Dinge (Stile, Wünsche)
TAGE_ZAEHLER = {"handy": "handy_tage", "tablet": "tablet_tage", "geteilt": "geteilt"}
MENGEN = {"farbe": ("farben", 12), "stimme": ("stimmen", 300)}
import re as _re
_MENGE_RE = _re.compile(r"^[a-z0-9_]{1,12}$")
CO2_KG_PRO_KWH = 0.4  # Schätzung: vermiedener Netzstrom (Mix)


class ErfolgeManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_erfolge")
        self.start = ""
        self.stand: dict[str, dict[str, Any]] = {}
        self.zaehler: dict[str, float] = {}
        self.tage_bis = ""
        self.besuche: list[str] = []
        self.bonus: dict[str, Any] = {}
        self.ch: dict[str, Any] = {}
        self.neu: list[str] = []  # seit dem letzten Abruf neu erreicht
        self.seed = 0  # macht Ziffern und Rätsel für jedes Haus einzigartig
        self.r1: dict[str, Any] = RL.neu()
        self.max_lauf: dict[str, Any] = {"tage": 0, "zuletzt": ""}
        self.mengen: dict[str, list[str]] = {}
        self.ketten: dict[str, dict[str, Any]] = {"r2": RK.neu(), "r3": RK.neu(), "r4": RK.neu()}
        self.ev_tage: dict[str, str] = {}
        self._unsubs: list[CALLBACK_TYPE] = []

    async def async_start(self) -> None:
        d = await self._store.async_load()
        if isinstance(d, dict):
            self.start = str(d.get("start") or "")[:10]
            self.stand = {k: v for k, v in (d.get("stand") or {}).items() if isinstance(v, dict)}
            self.zaehler = {k: float(v) for k, v in (d.get("zaehler") or {}).items() if isinstance(v, (int, float))}
            self.tage_bis = str(d.get("tage_bis") or "")[:10]
            self.besuche = [x for x in (d.get("besuche") or []) if isinstance(x, str)][-E.BESUCHE_MAX:]
            self.bonus = d.get("bonus") if isinstance(d.get("bonus"), dict) else {}
            self.ch = d.get("ch") if isinstance(d.get("ch"), dict) else {}
            self.neu = [x for x in (d.get("neu") or []) if isinstance(x, str)]
            self.seed = int(d["seed"]) if isinstance(d.get("seed"), int) else 0
            self.r1 = RL.sauber(d.get("r1"))
            ml = d.get("max_lauf")
            self.max_lauf = {"tage": int(ml.get("tage", 0)), "zuletzt": str(ml.get("zuletzt") or "")[:10]} if isinstance(ml, dict) else self.max_lauf
            kt = d.get("ketten")
            self.ketten = {k: RK.sauber(kt.get(k) if isinstance(kt, dict) else None) for k in ("r2", "r3", "r4")}
            if self.ketten["r2"]["v"] != 2 and not self.ketten["r2"]["fertig"]:   # Logbuch nach Konzept (6 Teile): ein altes, unfertiges Logbuch beginnt neu
                self.ketten["r2"] = RK.neu()
            mg = d.get("mengen")
            self.mengen = {k: [x for x in v if isinstance(x, str)][:300] for k, v in mg.items() if k in {m[0] for m in MENGEN.values()} and isinstance(v, list)} if isinstance(mg, dict) else {}
            ev = d.get("ev_tage")
            self.ev_tage = {k: str(v)[:10] for k, v in ev.items() if k in TAGE_ZAEHLER} if isinstance(ev, dict) else {}
        self._unsubs.append(async_call_later(self.hass, 120, self._tick))
        self._unsubs.append(async_track_time_interval(self.hass, self._tick, timedelta(hours=3)))

    def async_stop(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs = []

    def _save(self) -> None:
        self._store.async_delay_save(lambda: {"start": self.start, "stand": self.stand, "zaehler": self.zaehler, "tage_bis": self.tage_bis,
                                              "besuche": self.besuche, "bonus": self.bonus, "ch": self.ch, "neu": self.neu[-30:],
                                              "seed": self.seed, "r1": self.r1, "max_lauf": self.max_lauf, "mengen": self.mengen, "ev_tage": self.ev_tage, "ketten": self.ketten}, 5)

    # ------------------------------------------------------------ Quellen
    def _kern(self) -> Any:
        return self.hass.data.get(DOMAIN, {}).get("kern")

    def _sponsor(self) -> dict[str, Any]:
        sm = self.hass.data.get(DOMAIN, {}).get("sponsor")
        try:
            return sm.snapshot() if sm is not None else {}
        except Exception:  # noqa: BLE001 - die Erfolge dürfen nie an einer Abfrage scheitern
            return {}

    def _tagessummen(self, heute: str) -> None:
        """Abgeschlossene Tage seit dem Start aus dem Energiebuch dazuzählen (einmal je Tag, bleibt auch nach dem 800-Tage-Fenster)."""
        eb = self.hass.data.get(DOMAIN, {}).get("ebuch")
        if eb is None or not getattr(eb, "ok", False):
            return
        for tag in sorted(eb.days):
            if tag < self.start or tag >= heute or tag <= self.tage_bis:
                continue
            for k, v in E.tag_werte(eb.days[tag]).items():
                self.zaehler[k] = self.zaehler.get(k, 0.0) + v
            if tag[5:] == "12-24" and E.tag_werte(eb.days[tag]).get("pv_kwh", 0) > 0:
                self.zaehler["s_heiligabend"] = 1.0
            fl = E.tag_flags(eb.days[tag])
            if fl.get("hundert"):
                self.zaehler["g_hundert"] = 1.0
            if fl.get("nullsumme"):
                self.zaehler["g_nullsumme"] = 1.0
            self.tage_bis = tag
        for k, v in E.verlauf_metriken(eb.days, self.start, heute).items():   # Mehrtages-Größen: nie kleiner als bisher
            self.zaehler[k] = max(self.zaehler.get(k, 0.0), v)

    def _bonus_einmal(self) -> None:
        if self.bonus:
            return
        eb = self.hass.data.get(DOMAIN, {}).get("ebuch")
        tage = dict(eb.days) if eb is not None and getattr(eb, "ok", False) else {}
        b = E.veteranen_bonus(tage)
        self.bonus = {"punkte": b["punkte"], "teile": b["teile"], "tage": b["tage"], "am": self.start}

    async def _metriken(self, snap: dict[str, Any]) -> dict[str, float]:
        m: dict[str, float] = {k: self.zaehler.get(k, 0.0) for k in SUMMEN}
        m["co2_kg"] = m["selbst_kwh"] * CO2_KG_PRO_KWH
        m["s_heiligabend"] = self.zaehler.get("s_heiligabend", 0.0)
        aktiv, dev = bool(snap.get("active")), snap.get("state") == "dev"
        m["sponsor_aktiv"] = 1.0 if aktiv else 0.0
        m["max"] = 1.0 if aktiv and snap.get("tier") == "max" else 0.0
        m["github"] = 1.0 if aktiv and snap.get("source") == "github" else 0.0
        since = str(snap.get("since") or "")
        if aktiv and not dev and since:
            try:
                m["sponsor_tage"] = float((dt_util.now().date() - dt_util.parse_date(since)).days)
            except (TypeError, ValueError):
                pass
        m["besuchstage"] = float(len(self.besuche))
        kern = self._kern()
        if kern is not None:
            try:
                self.zaehler["module"] = max(self.zaehler.get("module", 0.0), float(len(kern.aktive_module())))
            except Exception:  # noqa: BLE001
                _LOGGER.debug("Module nicht lesbar", exc_info=True)
        m["module"] = self.zaehler.get("module", 0.0)
        wa = self.hass.data.get(DOMAIN, {}).get("wartung")   # „Wartungs-Held“: pünktlich erledigte Termine aus Modul 15
        self.zaehler["wartungen"] = max(self.zaehler.get("wartungen", 0.0), float(getattr(wa, "puenkt", 0) or 0))
        m["wartungen"] = self.zaehler["wartungen"]
        bm = self.hass.data.get(DOMAIN, {}).get("bilder")
        if bm is not None:
            try:
                n = len(await self.hass.async_add_executor_job(bm._lesen))
                self.zaehler["bilder"] = max(self.zaehler.get("bilder", 0.0), float(n))
            except Exception:  # noqa: BLE001
                _LOGGER.debug("Bilder nicht lesbar", exc_info=True)
        m["bilder"] = self.zaehler.get("bilder", 0.0)
        m.update({k: float(v) for k, v in E.saison_metriken(self.besuche, since).items()})
        return m

    # ------------------------------------------------------------ Auswerten
    async def aktualisieren(self) -> None:
        heute = dt_util.now().date().isoformat()
        if not self.start:
            self.start = heute
        self._tagessummen(heute)
        self._bonus_einmal()
        snap = self._sponsor()
        aktiv = bool(snap.get("active"))
        if aktiv:
            self.stand = E.gutschreiben(self.stand)
        m = await self._metriken(snap)
        self.stand, erreicht = E.auswerten(m, self.stand, aktiv, heute)
        # Rang als Messgröße („Aufgestiegen“) – zweiter Durchgang, weil er von den Punkten abhängt
        p = E.punkte(self.stand, int(self.bonus.get("punkte", 0)), int(self.ch.get("punkte", 0)), ALLE)
        self.stand, erreicht2 = E.auswerten({**m, "rang": float(E.rang(p)["i"])}, self.stand, aktiv, heute)
        self._challenge(m, heute[:7])
        erreicht2 += self._geheimes(snap, heute)
        for i in erreicht + erreicht2:
            if i not in self.neu:
                self.neu.append(i)
        self._save()

    def _challenge(self, m: dict[str, float], monat: str) -> None:
        by = {e["id"]: e for e in ERFOLGE}
        if self.ch.get("monat") != monat:
            self.ch = {"monat": monat, "id": E.challenge_waehlen(monat, self.stand) or "", "s0": 0, "fertig": False, "punkte": int(self.ch.get("punkte", 0)) if self.ch.get("monat") else 0}
            self.ch["s0"] = self.stand.get(self.ch["id"], {}).get("s", 0)
        e = by.get(self.ch.get("id", ""))
        if e and not self.ch.get("fertig") and self.stand.get(e["id"], {}).get("s", 0) > self.ch.get("s0", 0):
            self.ch["fertig"] = True
            self.zaehler["challenges"] = self.zaehler.get("challenges", 0.0) + 1
            self.ch["punkte"] = int(self.ch.get("punkte", 0)) + E.CHALLENGE_PUNKTE

    async def _tick(self, _now: Any = None) -> None:
        try:
            await self.aktualisieren()
        except Exception:  # noqa: BLE001 - Erfolge sind ein Zusatz und stören nie
            _LOGGER.debug("Erfolge konnten nicht aktualisiert werden", exc_info=True)

    async def besuch(self) -> None:
        jetzt = dt_util.now()
        heute = jetzt.date().isoformat()
        if self.start and self._ereignisse_besuch(jetzt):
            self._save()
        if self.start and heute >= self.start and heute not in self.besuche:
            self.besuche = (self.besuche + [heute])[-E.BESUCHE_MAX:]
            await self.aktualisieren()

    # ------------------------------------------------------------ Geheimes & Rätsel
    def _geheim_an(self) -> bool:
        p = self._sponsor().get("saved_prefs") or {}
        return p.get("geheim", True) is not False

    def _finde(self, gid: str, aktiv: bool | None = None) -> bool:
        """Geheimen Erfolg als gefunden eintragen (einmal). Ohne aktives Sponsoring wird gemerkt, aber erst bei Verlängerung gutgeschrieben."""
        if gid not in GEHEIM_BY or self.stand.get(gid, {}).get("s", 0) > 0:
            return False
        if aktiv is None:
            aktiv = bool(self._sponsor().get("active"))
        self.stand[gid] = {"s": 1, "sp": 1 if aktiv else 0, "am": dt_util.now().date().isoformat()}
        if gid not in self.neu:
            self.neu.append(gid)
        return True

    def _geheimes(self, snap: dict[str, Any], heute: str) -> list[str]:
        """Verborgene Erfolge, die sich aus den Daten ergeben (ohne dass man etwas tut). Aus-Schalter: dann zählt nichts."""
        if not self._geheim_an():
            return []
        aktiv, out = bool(snap.get("active")), []
        for flag, gid in (("g_hundert", "hundert_prozent"), ("g_nullsumme", "nullsummen_tag")):
            if self.zaehler.get(flag) and self._finde(gid, aktiv):
                out.append(gid)
        ml = self.max_lauf
        if aktiv and snap.get("tier") == "max" and snap.get("state") != "dev":
            if ml["zuletzt"] != heute:
                gestern = (dt_util.now().date() - timedelta(days=1)).isoformat()
                ml["tage"] = ml["tage"] + 1 if ml["zuletzt"] == gestern else 1
                ml["zuletzt"] = heute
        else:
            ml["tage"], ml["zuletzt"] = 0, ""
        if ml["tage"] >= 100 and self._finde("hundert_tage_max", aktiv):
            out.append("hundert_tage_max")
        z = self._r1_tick(dt_util.now())
        return out + z

    def _r1_tick(self, jetzt: Any) -> list[str]:
        if not self.seed:
            return []
        ts = jetzt.timestamp()
        spuren = RL.tick(self.r1, ts, jetzt.hour, RL.mond_zunehmend(RL.mondphase(jetzt)))
        for sp in spuren:
            if sp == "a":
                diag_log(self.hass, "info", f"Nachtwache · das Haus hat beobachtet: {' '.join(RL.ziffern(self.seed, 'a'))}")
            else:
                diag_log(self.hass, "info", f"Nachtwache · Mond nimmt zu: {' '.join(RL.ziffern(self.seed, 'b'))}")
        return []

    def _ereignisse_besuch(self, jetzt: Any) -> list[str]:
        """Besuch in der Lounge zu besonderen Zeiten."""
        if not self._geheim_an():
            return []
        out = []
        md, h = (jetzt.month, jetzt.day), jetzt.hour
        if h == 3 and self._finde("nachteule"):
            out.append("nachteule")
        if jetzt.weekday() == 4 and jetzt.day == 13 and self._finde("freitag_der_13"):
            out.append("freitag_der_13")
        if md in ((11, 11), (2, 22)) and self._finde("schnaps_datum"):
            out.append("schnaps_datum")
        if md in ((6, 20), (6, 21), (6, 22)) and h == 0 and self._finde("mitternachtssonne"):
            out.append("mitternachtssonne")
        return out

    def ereignis(self, typ: str) -> dict[str, Any]:
        """Ereignisse aus der Oberfläche (Easter Eggs). Nur bekannte Arten, Doppeltes zählt nicht."""
        if typ in TAGE_ZAEHLER or typ.partition(":")[0] in MENGEN:
            return self.zaehlen(typ)
        gid = EREIGNISSE.get(typ)
        if gid is None:
            return {"ok": False, "code": "unbekannt"}
        if not self._geheim_an():
            return {"ok": False, "code": "aus"}
        neu = self._finde(gid)
        if neu:
            self._save()
        return {"ok": True, "neu": [gid] if neu else []}

    def zaehlen(self, typ: str) -> dict[str, Any]:
        """Zähler aus der Lounge: „handy“, „tablet“, „geteilt“ (je Tag einmal) und „farbe:<stil>“, „stimme:<id>“ (verschiedene Dinge)."""
        heute = dt_util.now().date().isoformat()
        if typ in TAGE_ZAEHLER:
            if self.ev_tage.get(typ) == heute:
                return {"ok": True, "neu": []}
            self.ev_tage[typ] = heute
            k = TAGE_ZAEHLER[typ]
            self.zaehler[k] = self.zaehler.get(k, 0.0) + 1
        else:
            art, _, wert = typ.partition(":")
            if art not in MENGEN or not _MENGE_RE.match(wert):
                return {"ok": False, "code": "unbekannt"}
            name, grenze = MENGEN[art]
            liste = self.mengen.setdefault(name, [])
            if wert in liste or len(liste) >= grenze:
                return {"ok": True, "neu": []}
            liste.append(wert)
            self.zaehler[name] = float(len(liste))
        self._save()
        return {"ok": True, "neu": []}

    async def raetsel_aktion(self, aktion: str, wert: str = "") -> dict[str, Any]:
        """Kette R1: Mond, Siegel, Schlüssel, Code, Hinweis. Die Lösung bleibt im Backend."""
        if not self._geheim_an():
            return {"ok": False, "code": "aus"}
        if not self.seed:
            self.seed = secrets.randbelow(900_000) + 100_000
        jetzt = dt_util.now()
        ts, heute, wert = jetzt.timestamp(), jetzt.date().isoformat(), "".join(c for c in str(wert) if c.isdigit())[:8]
        z, sd = self.r1, self.seed
        a, b, k = RL.ziffern(sd, "a"), RL.ziffern(sd, "b"), RL.spitzen(sd)
        if aktion == "mond":
            r = RL.mond(z, ts, jetzt.hour)
        elif aktion == "siegel":
            r = RL.siegel(z, ts, heute, wert, a)
        elif aktion == "schluessel":
            r = RL.schluessel(z, ts, heute, wert, k)
        elif aktion == "code":
            r = RL.code(z, ts, wert, a, b)
        elif aktion == "hinweis":
            r = RL.hinweis(z, ts, b)
            if r.get("ok"):
                r["b"] = " ".join(r["b"])
        else:
            return {"ok": False, "code": "unbekannt"}
        for gid in r.get("neu", []):
            self._finde(gid)
        self._save()
        return r

    def _ketten_ctx(self) -> dict[str, Any]:
        erreicht = sum(1 for e in ERFOLGE if self.stand.get(e["id"], {}).get("s", 0) > 0)
        snap = self._sponsor()
        jetzt = dt_util.now()
        mitternacht = (jetzt.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)).timestamp() - jetzt.timestamp()
        return {"tag_n": jetzt.toordinal(), "bis_mitternacht": int(mitternacht) + 1, "spitzen": RL.spitzen(self.seed) if self.seed else 3, "erfolge": erreicht, "max": bool(snap.get("active") and snap.get("tier") == "max"),
                "wstart": RK.woche_start(dt_util.now()), "pv": self.zaehler.get("pv_kwh", 0.0) > 0, "heiz": True, "auto": self._hat_wallbox()}

    def _hat_wallbox(self) -> bool:
        try:
            return any("wallbox" in s.entity_id or "wallbox" in str(s.attributes.get("friendly_name", "")).lower() for s in self.hass.states.async_all())
        except Exception:  # noqa: BLE001 – ein Rätsel darf nie stören
            return False

    def _ketten_tick(self, j) -> None:
        RK.tick_r3(self.ketten["r3"], RK.woche_key(j))
        if self._kette_frei("r4"):
            RK.tick_r4(self.ketten["r4"], j)

    def _kette_frei(self, kette: str) -> bool:
        vor = {"r2": bool(self.r1.get("fertig")), "r3": bool(self.ketten["r2"]["fertig"]), "r4": bool(self.ketten["r3"]["fertig"])}
        return vor.get(kette, False)

    def kette_aktion(self, kette: str, aktion: str, wert: str = "") -> dict[str, Any]:
        """Ketten R2–R4: Antwort oder Hinweis. Ketten bauen aufeinander auf; die Lösung bleibt im Backend."""
        if not self._geheim_an():
            return {"ok": False, "code": "aus"}
        if kette not in self.ketten or not self.seed or not self._kette_frei(kette):
            return {"ok": False, "code": "nicht_jetzt"}
        j = dt_util.now()
        self._ketten_tick(j)
        ctx = self._ketten_ctx()
        if aktion == "support":
            r = RK.support_frage(self.ketten[kette], self.seed, ctx, j.timestamp(), j.hour, wert[:24]) if kette == "r2" else {"ok": False, "code": "nicht_jetzt"}
            for gid in r.get("neu", []):
                self._finde(gid)
            self._save()
            return r
        if aktion in ("farbe", "bild", "notiz"):   # Logbuch: Verlauf prüfen, Bild erzeugen, Fund ins Logbuch schreiben
            r = RK.r2_aktion(self.ketten[kette], self.seed, ctx, j.timestamp(), j.hour, aktion, wert[:24]) if kette == "r2" else {"ok": False, "code": "nicht_jetzt"}
            for gid in r.get("neu", []):
                self._finde(gid)
            self._save()
            return r
        if aktion == "vitrine":
            r = RK.vitrine_pruefen(self.ketten[kette], list(self._sponsor().get("saved_prefs", {}).get("vitrine") or [])) if kette == "r3" else {"ok": False, "code": "nicht_jetzt"}
            self._save()
            return r
        if aktion == "start":   # Test für den Entwickler: Reise jetzt starten
            if kette != "r4" or self._sponsor().get("state") != "dev":
                return {"ok": False, "code": "nicht_jetzt"}
            RK.test_start(self.ketten["r4"], j)
            self._save()
            return {"ok": True, "code": "gestartet"}
        if aktion == "hinweis":
            r = RK.hinweis(kette, self.ketten[kette], self.seed, ctx, j.timestamp(), j.hour)
        else:
            r = RK.antwort(kette, self.ketten[kette], self.seed, ctx, j.timestamp(), j.hour, wert[:24])
        for gid in r.get("neu", []):
            self._finde(gid)
        self._save()
        return r

    def fundstuecke(self, ort: str) -> dict[str, Any]:
        """Rätselketten (n71): was an diesem Ort liegt. Nur freigegebene Ketten, nur der Text der aktuellen Aufgabe."""
        if not self._geheim_an() or not self.seed:
            return {"funde": []}
        j = dt_util.now()
        self._ketten_tick(j)
        frei = {k: st for k, st in self.ketten.items() if self._kette_frei(k)}
        return {"funde": RK.fundstueck(frei, self.seed, self._ketten_ctx(), j.timestamp(), j.hour, ort)}

    def _ketten_info(self) -> list[dict[str, Any]]:
        if not self._geheim_an() or not self.seed:
            return []
        j = dt_util.now()
        self._ketten_tick(j)
        ctx = self._ketten_ctx()
        return [RK.kette_info(k, self.ketten[k], self.seed, ctx, j.timestamp(), j.hour) for k in ("r2", "r3", "r4") if self._kette_frei(k)]

    # ------------------------------------------------------------ Antworten
    def snapshot(self, neu_leeren: bool = False) -> dict[str, Any]:
        snap = self._sponsor()
        aktiv = bool(snap.get("active"))
        pkt = E.punkte(self.stand, int(self.bonus.get("punkte", 0)), int(self.ch.get("punkte", 0)), ALLE)
        r = E.rang(pkt)
        liste = []
        for e in ERFOLGE:
            st = self.stand.get(e["id"], {})
            s = st.get("s", 0)
            entry = {k: e[k] for k in ("id", "kat", "name", "icon", "text", "art", "stufen", "tier")}
            entry.update({"messbar": bool(e["metrik"]), "s": s, "sp": st.get("sp", 0), "am": st.get("am", ""), "schwellen": e["schwellen"]})
            if e["metrik"]:
                entry["wert"] = round(self._wert(e["metrik"]), 1)
            liste.append(entry)
        out = {"aktiv": aktiv, "start": self.start, "punkte": pkt, "rang": r, "pause": E.pausiert(self.stand, ALLE), "bonus": self.bonus,
               "erreicht": sum(1 for e in liste if e["s"] > 0), "messbar": sum(1 for e in liste if e["messbar"]), "gesamt": len(liste),
               "geheim": self._geheim_info(), "raetsel": self._raetsel_info(), "ketten": self._ketten_info(),
               "kategorien": KATEGORIEN, "liste": liste, "challenge": self.ch if self.ch.get("id") else None, "neu": list(self.neu)}
        if neu_leeren and self.neu:
            self.neu = []
            self._save()
        return out

    def _geheim_info(self) -> dict[str, Any]:
        """Nur Gefundenes wird verraten (Name, Bild, Text); sonst nur die Zahlen."""
        gef = [{**{k: g[k] for k in ("id", "name", "icon", "text", "tier", "art")}, "am": self.stand[g["id"]].get("am", "")} for g in GEHEIM if self.stand.get(g["id"], {}).get("s", 0) > 0]
        return {"an": self._geheim_an(), "gesamt": len(GEHEIM), "gefunden": len(gef), "messbar": sum(1 for g in GEHEIM if g["messbar"]), "liste": gef}

    def mond_info(self) -> dict[str, Any]:
        """Wetter › Mond (n70): Mondphase und – nur im Fenster – die Ziffern von Spur B. Ohne gestartete Nachtwache: nichts."""
        if not self._geheim_an() or not self.seed:
            return {"an": False}
        j = dt_util.now()
        vorher = (self.r1["a_am"], self.r1["b_am"])
        self._r1_tick(j)  # schreibt Spur A/B ins Protokoll, falls jetzt fällig
        if (self.r1["a_am"], self.r1["b_am"]) != vorher:
            self._save()
        info = RL.mond_info(self.r1, j.timestamp(), j.hour, RL.mondphase(j), self.seed, None if self.r1["b_am"] else RL.tage_bis_zunehmend(j))
        return {"an": info is not None, **(info or {})}

    def _raetsel_info(self) -> dict[str, Any] | None:
        if not self._geheim_an() or not self.seed:
            return None
        j = dt_util.now()
        return RL.oeffentlich(self.r1, j.timestamp(), j.date().isoformat(), j.hour, RL.spitzen(self.seed), RL.tage_bis_zunehmend(j))

    def _wert(self, metrik: str) -> float:
        if metrik == "co2_kg":
            return self.zaehler.get("selbst_kwh", 0.0) * CO2_KG_PRO_KWH
        if metrik == "besuchstage":
            return float(len(self.besuche))
        if metrik == "sponsor_tage":
            snap = self._sponsor()
            try:
                return float((dt_util.now().date() - dt_util.parse_date(str(snap.get("since") or ""))).days)
            except (TypeError, ValueError):
                return 0.0
        if metrik == "rang":
            return float(E.rang(E.punkte(self.stand, int(self.bonus.get("punkte", 0)), int(self.ch.get("punkte", 0)), ALLE))["i"])
        return self.zaehler.get(metrik, 0.0)

    def export(self) -> dict[str, Any]:
        return E.exportieren(self.start, self.stand, self.bonus, self.besuche, ALLE)

    async def importieren(self, daten: Any) -> str:
        neu, fehler = E.importieren(daten, self.stand, self.bonus, self.besuche, self.start or dt_util.now().date().isoformat(), ALLE)
        if neu is None:
            return fehler
        self.stand, self.bonus, self.besuche, self.start = neu["stand"], neu["bonus"], neu["besuche"], neu["start"]
        await self.aktualisieren()
        return ""
