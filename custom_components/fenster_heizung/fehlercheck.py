"""next2 N17 – Fehler-Check (Home-Assistant-Teil): Der Nutzer klickt sein Problem an, hier wird geprüft und der Bericht gebaut.

Es wird nur gelesen: kein Schalten, keine geänderte Einstellung. Jeder Baustein aus kern/fehlercheck_katalog.py hat hier genau eine Methode `_b_…`
(A, T und H misst die Seite selbst). Ein Baustein, der scheitert, landet unter „Nicht prüfbar“, der Rest läuft weiter.
Nach außen geht nur der Bericht aus `senden()` – mit Kurznamen, außer der Nutzer gibt die echten Namen frei.
"""
from __future__ import annotations

import asyncio
import json
import logging
import re
import secrets
import time
from collections.abc import Iterator
from datetime import datetime
from typing import Any

from homeassistant.const import __version__ as HA_VERSION
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from . import backup
from .const import DOMAIN
from .kern import fehlercheck_katalog as K
from .kern import fehlercheck_logic as L
from .kern.fehlercheck_logic import fund
from .kern.module_logic import KATALOG

_LOGGER = logging.getLogger(__name__)
HOECHSTENS = 20      # Sekunden je Lauf
STUMM_H = 24         # so lange darf ein Messwert unverändert sein, bevor er auffällt (nur Leistung, Temperatur, Feuchte)
AENDERUNG_TAGE = 7
FEHLER_TAGE = 3
_WEG = ("unavailable", "unknown")
# Kurzzeichen -> Manager in hass.data, Speicher (für die Sicherungen), Bereiche im Änderungsverlauf
QUELLEN: dict[str, tuple[str, tuple[str, ...], tuple[str, ...]]] = {
    "st": ("", ("layout", "general", "tablets"), ("general",)),
    "ra": ("", ("raeume",), ("Räume",)),
    "fh": ("", ("layout", "general", "presence", "entfeuchter", "heizer"), ("general", "raumregeln", "Räume")),
    "ww": ("wasser", ("wasser",), ("ww", "modules")),
    "en": ("haus", ("haus", "energiebuch"), ("haus",)),
    "gs": ("geraete", ("wasser", "geraete"), ("modules",)),
    "ev": ("wallbox", ("wallbox", "wallbox_stats"), ()),
    "rb": ("beschattung", ("beschattung",), ()),
    "wx": ("wetter", ("wetter",), ("wetter", "haus")),
    "ga": ("garten", ("garten",), ()),
    "sf": ("sicherheit", ("sicherheit",), ()),
    "dt": ("tarif", ("tarif",), ("tarif", "haus")),
    "wa": ("wartung", ("wartung",), ()),
    "sp": ("solar", ("solar",), ()),
    "ef": ("fluss", ("hausfluss",), ()),
    "mu": ("muell", ("muell",), ()),
    "li": ("licht", ("addon_licht",), ()),
    "abrechnung": ("abrechnung", ("addon_abrechnung",), ()),
    "saugroboter": ("saugroboter", ("addon_saugroboter",), ()),
}
FEST = {"mu": "muell", "li": "licht", "abrechnung": "abrechnung", "saugroboter": "saugroboter"}


def _zahl(x: Any) -> float | None:
    try:
        v = float(str(x).replace(",", "."))
    except (TypeError, ValueError):
        return None
    return v if v == v and abs(v) < 1e12 else None


def _de(v: float, n: int = 1) -> str:
    return f"{v:.{n}f}".replace(".", ",")


def _dauer(s: float) -> str:
    return f"{s:.0f} Sekunden" if s < 90 else f"{s / 60:.0f} Minuten" if s < 5400 else f"{s / 3600:.0f} Stunden" if s < 172800 else f"{s / 86400:.0f} Tagen"


def _uhrzeit(t: float) -> str:
    return f"{dt_util.as_local(dt_util.utc_from_timestamp(t)):%H:%M}".lstrip("0")


def _entitaeten(o: Any, tiefe: int = 0) -> Iterator[str]:
    """Alle Entitäten, die irgendwo in einer Einstellung stehen."""
    if tiefe > 8:
        return
    if isinstance(o, str):
        if L.EID.match(o):
            yield o
    elif isinstance(o, dict):
        for k, v in o.items():
            if isinstance(k, str) and L.EID.match(k):
                yield k
            yield from _entitaeten(v, tiefe + 1)
    elif isinstance(o, (list, tuple, set)):
        for v in o:
            yield from _entitaeten(v, tiefe + 1)


class FehlerCheck:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.start = time.time()
        self._berichte: dict[str, tuple[dict[str, Any], L.Namen]] = {}   # die letzten Läufe, bis sie gesendet oder verdrängt sind
        self._sperre = asyncio.Lock()

    # ------------------------------------------------------------ Zugriffe
    def _s(self, key: str) -> Any:
        return self.hass.data.get(DOMAIN, {}).get(key)

    def _aktiv(self) -> list[str]:
        k = self._s("kern")
        return k.aktive_module() if k is not None else []

    def _mgr(self, m: str) -> Any:
        if m in FEST:
            live = (getattr(self._s("module_fest"), "live", None) or {}).get(FEST[m])
            if live is None:
                return None
            mod = live[1]
            return mod if hasattr(mod, "cfg") else next((v for v in vars(mod).values() if hasattr(v, "cfg") and hasattr(v, "snapshot")), mod)
        return self._s(QUELLEN[m][0]) if m in QUELLEN and QUELLEN[m][0] else None

    def _raeume(self) -> list[Any]:
        return [e for e in self.hass.config_entries.async_entries(DOMAIN) if getattr(e, "runtime_data", None) is not None]

    def _cfg(self, m: str, ort: str = "") -> Any:
        """Einstellungen eines Moduls (Modul 1: der Raum oder alle Räume)."""
        if m == "fh":
            return {e.entry_id: {**e.data, **e.options} for e in self._raeume() if not ort or e.entry_id == ort}
        if m == "gs":
            d = (getattr(self._s("wasser"), "modules", None) or {}).get("gs") or {}
            return {**d, "devices": [x for x in d.get("devices") or [] if not ort or x.get("id") == ort]}
        if m == "en":
            return getattr(self._s("haus"), "data", None) or {}
        if m == "st":
            return getattr(self._s("general"), "data", None) or {}
        g = self._mgr(m)
        c = getattr(g, "cfg", None)
        return c if c is not None else getattr(g, "data", None) or {}

    def orte(self, m: str) -> list[dict[str, str]]:
        """Räume oder Geräte zur Auswahl."""
        if m == "fh":
            return sorted(({"id": e.entry_id, "n": e.title} for e in self._raeume()), key=lambda x: x["n"].lower())
        if m == "gs":
            return [{"id": str(d.get("id")), "n": str(d.get("name") or d.get("id"))} for d in self._cfg("gs").get("devices") or []]
        return []

    def katalog(self) -> dict[str, Any]:
        akt = ["fh", *(m for m in self._aktiv() if m != "fh")]
        namen = {k: v[1] for k, v in KATALOG.items()}
        out = K.fuer_seite(akt, namen)
        for m in out["module"]:
            m["orte"] = self.orte(m["id"])
        sup = self._s("support")
        out["offen"] = {t["fc"]: {"id": t["id"], "n": t.get("subject", "")} for t in getattr(sup, "tickets", []) if t.get("fc") and t.get("status") != "geloest"}
        return out

    def _name(self, eid: str) -> str:
        s = self.hass.states.get(eid)
        return str((s.attributes.get("friendly_name") if s else "") or eid)

    # ------------------------------------------------------------ Lauf
    async def pruefen(self, modul: str = "", gruppe: str = "", kennung: str = "", ort: str = "", wann: str = "jetzt", um: float | None = None,
                      erwartet: str = "", davor: str = "", panel: Any = None) -> dict[str, Any]:
        """Prüfen und Bericht bauen. Rückgabe mit echten Namen, nur für die Anzeige im eigenen Haus."""
        modul = modul if modul in K.MODULE or modul in K.ENTWURF else ""
        p = K.punkt(modul, gruppe, kennung) or K.punkt(modul, "", K.UNKLAR[0])
        async with self._sperre:
            t0 = time.monotonic()
            c = Lauf(self, modul, p, ort, um if wann in ("heute", "tag") else None)
            try:
                async with asyncio.timeout(HOECHSTENS):
                    await c.alles()
            except TimeoutError:
                c.offen.append(f"Nach {HOECHSTENS} Sekunden abgebrochen, der Rest fehlt.")
            pan = L.bereinige_panel(panel)
            for x in [*pan.get("eng", []), *([pan["tipp"]] if pan.get("tipp") else [])]:   # sichtbare Texte können Namen enthalten: im Bericht steht nur die Stelle
                x["was"] = c.n.ding("Text", f"{x['wo']}|{x['was']}", x["was"])
            if p["id"].endswith((".lesbar", ".ueberdeckt")):
                c.offen.append("Kontrast und Überdeckung werden nicht gemessen. Ein Bildschirmfoto im Ticket hilft hier am meisten.")
            for f in L.panel_funde(pan, p["b"]):
                c.funde.append(f)
            if panel is not None and any(x in p["b"] for x in "AT") and not pan.get("sek") and not pan.get("tipp"):
                c.offen.append("Die Messung auf der Seite fehlt.")
            b = self._bericht(c, p, wann, um, erwartet, davor, pan)
            b["dauer_ms"] = round((time.monotonic() - t0) * 1000)
        self._berichte[b["id"]] = (b, c.n)
        for alt in list(self._berichte)[:-5]:
            self._berichte.pop(alt)
        return self.zeigen(b["id"])

    def _bericht(self, c: Lauf, p: dict[str, Any], wann: str, um: float | None, erwartet: str, davor: str, pan: dict[str, Any]) -> dict[str, Any]:
        jetzt = dt_util.now()
        w = dict(K.WANN).get(wann, "Gerade jetzt")
        if um and wann in ("heute", "tag"):
            z = dt_util.as_local(dt_util.utc_from_timestamp(um))
            w = f"heute um {z:%H:%M} Uhr" if z.date() == jetzt.date() else f"am {z:%d.%m.} um {z:%H:%M} Uhr"
        sup = self._s("support")
        return {
            "schema": L.SCHEMA, "id": L.kennung(list(secrets.token_bytes(4))), "zeit": f"{jetzt:%d.%m.%Y, %H:%M}", "version": sup.diagnose()["version"] if sup is not None else "?", "ha": HA_VERSION,
            "problem": {"id": p["id"], "modul": c.m, "modulname": KATALOG[c.m][1] if c.m in KATALOG else {"st": "Startseite, Tablet und Lounge", "ra": "Räume, Plan und Bericht"}.get(c.m, "Kein bestimmtes Modul"),
                        "text": p["text"], "ort": c.ort_marke, "wann": w, "erwartet": str(erwartet)[:80], "davor": dict(K.DAVOR).get(davor, "")},
            **L.bewerten(c.funde, c.offen), "vorab": c.vorab, "hinweise": c.hinweise, "offen": c.offen, "panel": pan, "daten": c.daten,
        }

    def zeigen(self, nr: str) -> dict[str, Any]:
        b, n = self._berichte[nr]
        return {**n.alle({k: v for k, v in b.items() if k != "daten"}, n.lesbar), "text": n.lesbar(L.als_text(b))}

    def bericht(self, nr: str, echt: bool = False) -> dict[str, Any]:
        """Genau das, was gesendet würde."""
        if nr not in self._berichte:
            raise KeyError(nr)
        b, n = self._berichte[nr]
        out = n.alle(json.loads(json.dumps(b, ensure_ascii=False, default=str)), lambda s: n.anonym(s, echt))
        # Schlüssel, die Entitäten sind, stehen ebenfalls als Marke da
        out = json.loads(L._MARKE.sub(lambda m: json.dumps((n.echt if echt else n.kurz).get(m.group(1), "?"), ensure_ascii=False)[1:-1], json.dumps(out, ensure_ascii=False)))
        out["namen"] = "echt" if echt else "kurz"
        return L.kuerzen(out)

    @staticmethod
    def text(b: dict[str, Any]) -> str:
        return L.als_text(b)

    async def senden(self, nr: str, echt: bool = False, zusatz: str = "", tid: str = "", image: str = "") -> dict[str, Any]:
        sup = self._s("support")
        if sup is None:
            return {"ok": False, "error": "not_ready"}
        b = self.bericht(nr, echt)
        zusatz = str(zusatz or "").strip()[:900]
        kopf = L.als_text(b)
        platz = 1950 - (len(zusatz) + 12 if zusatz else 0)
        text = (kopf if len(kopf) <= platz else kopf[:platz].rsplit("\n", 1)[0] + "\n…") + (f"\n\nZusatz:\n{zusatz}" if zusatz else "")
        p = b["problem"]
        if tid:
            return await sup.async_reply(tid, text, image, bericht=b)
        return await sup.async_new(f"Fehler · {p['modulname']}: {p['text']}", "fehler", text, True, image, bericht=b, fc=p["id"])

    async def uebersicht(self) -> dict[str, Any]:
        """Für „Diagnose herunterladen“ in Home Assistant: hilft, wenn das Dashboard selbst nicht lädt."""
        r = await self.pruefen("", "", K.UNKLAR[0])
        return self.bericht(r["id"])


class Lauf:
    """Ein Durchgang: sammelt Befunde, Unprüfbares und Daten."""

    def __init__(self, fc: FehlerCheck, m: str, p: dict[str, Any], ort: str, um: float | None) -> None:
        self.fc, self.hass, self.m, self.p, self.um = fc, fc.hass, m, p, um
        self.n = L.Namen()
        self.funde: list[dict[str, Any]] = []
        self.vorab: list[dict[str, str]] = []
        self.hinweise: list[str] = []
        self.offen: list[str] = []
        self.daten: dict[str, Any] = {"einstellungen": {}, "werte": [], "protokoll": [], "aenderungen": [], "fehler": []}
        for e in fc._raeume():
            self.n.raum(e.entry_id, e.title)
        for s in fc.hass.states.async_all("person"):
            self.n.geraet(s.entity_id, fc._name(s.entity_id))
        for d in fc._cfg("gs").get("devices") or []:
            self.n.ding("Gerät", str(d.get("id")), str(d.get("name") or ""))
        for v in (getattr(fc._s("wallbox"), "cfg", None) or {}).get("vehicles") or []:
            self.n.ding("Fahrzeug", str(v.get("id")), str(v.get("name") or v.get("n") or ""))
        o = {x["id"]: x["n"] for x in fc.orte(m)} if ort else {}
        self.ort = ort if ort in o else ""
        self.ort_marke = (self.n.raum(ort, o[ort]) if m == "fh" else self.n.ding("Gerät", ort, o[ort])) if self.ort else ""

    def f(self, *a: Any, **k: Any) -> None:
        self.funde.append(fund(*a, **k))

    def e(self, eid: str) -> str:
        return self.n.geraet(eid, self.fc._name(eid))

    async def alles(self) -> None:
        self._vorab()
        mods = [self.m] if self.m else [x for x in ("fh", *self.fc._aktiv()) if x in QUELLEN]
        self.mods = [] if ".spo." in self.p["id"] else list(dict.fromkeys(mods))   # Tablet, Personen, Sponsor: eigene Prüfungen, keine Module
        for x in self.p["b"]:
            fn = getattr(self, f"_b_{x}", None)
            if fn is None:      # A, T, H misst die Seite
                continue
            try:
                r = fn()
                if asyncio.iscoroutine(r):
                    await r
            except TimeoutError:
                raise
            except Exception as err:  # noqa: BLE001 – ein Baustein darf den Bericht nie verhindern
                _LOGGER.debug("Fehler-Check: Baustein %s", x, exc_info=True)
                self.offen.append(f"{K.BAUSTEINE[x]}: Prüfung abgebrochen ({type(err).__name__}).")
        if self.um is not None and self.um < time.time() - 900:
            self.offen.append("Messwerte von damals. Geprüft ist der Stand von jetzt, dazu Entscheidungen und Änderungen aus der Zeit.")
        self._werte()
        for m in self.mods[:1] if self.m else []:
            cfg = self.fc._cfg(m, self.ort)
            self.daten["einstellungen"] = {self.n.raum(k, ""): L.einstellungen(v, self.n) for k, v in cfg.items()} if m == "fh" else L.einstellungen(cfg, self.n)

    # ------------------------------------------------------------ vor jeder Prüfung
    def _vorab(self) -> None:
        def v(art: str, text: str) -> None:
            self.vorab.append({"art": art, "text": text})
        an = time.time() - self.fc.start
        v("warn" if an < 900 else "ok", f"Strom & Wärme läuft seit {_dauer(an)}." + (" Kurz nach dem Start fehlen oft noch Werte. Prüfe in 15 Minuten noch einmal." if an < 900 else ""))
        rec = "recorder" in self.hass.config.components
        v("ok" if rec else "warn", "Home Assistant zeichnet den Verlauf auf." if rec else "Home Assistant zeichnet keinen Verlauf auf. Diagramme und Summen bleiben leer.")
        if self.hass.config.recovery_mode or self.hass.config.safe_mode:
            v("warn", "Home Assistant läuft im abgesicherten Modus.")
        z = dt_util.now()
        if z.year < 2026:
            v("warn", f"Die Uhr steht auf {z:%d.%m.%Y}. Zeitpläne und Preise stimmen dann nicht.")
        fm = self.fc._s("fehler")
        if fm is not None:
            u = fm.snapshot().get("upd") or {}
            if u.get("n"):
                v("warn", f"Version {u['to']} behebt {'einen Fehler, der bei dir aufgetreten ist' if u['n'] == 1 else str(u['n']) + ' Fehler, die bei dir aufgetreten sind'}.")

    # ------------------------------------------------------------ Bausteine
    def _b_m(self) -> None:
        """Sensoren: alle Messwerk-Aufgaben, die das Modul nutzt."""
        mw = self.fc._s("messwerk")
        if mw is None:
            self.offen.append("Sensoren: Das Messwerk ist nicht aktiv.")
            return
        nr = {KATALOG[m][0] for m in self.mods if m in KATALOG}
        snap, n_ok = mw.snapshot(), 0
        raum = self.hass.config_entries.async_get_entry(self.ort).title if self.m == "fh" and self.ort else ""
        jetzt = dt_util.utcnow()
        for t in snap["tasks"]:
            if not any(u["m"] in nr and u.get("on", True) for u in t["uses"]):
                continue
            if raum and " · " in t["n"] and not t["n"].endswith(raum) and not t["id"].startswith("haus."):
                continue
            nm = self.n.marken(t["n"])
            go = ["mdsta", "mw"]
            if t["st"] == "open":
                if self.m in ("en", "ef") or self.p["id"].endswith("unklar"):
                    self.f("einstellung", "info", f"{nm} ist nicht eingerichtet.")
                continue
            for eid, chk in zip(t["ents"], t["chk"], strict=False):
                e = self.e(eid)
                if chk["st"] == "missing":
                    self.f("messwert", "bad", f"{nm}: {e} gibt es in Home Assistant nicht mehr.", "einstellung", "Wähle für diese Aufgabe einen anderen Sensor.", go)
                elif chk["st"] == "dead":
                    self.f("messwert", "bad", f"{nm}: {e} liefert keinen Wert.", "geraet", "Prüfe Strom, Batterie und Verbindung dieses Geräts.")
                elif chk["st"] == "unit":
                    self.f("messwert", "bad", f"{nm}: Die Einheit „{chk.get('unit') or 'ohne'}“ von {e} passt nicht.", "einstellung", "Wähle einen Sensor mit passender Einheit.", go)
                else:
                    n_ok += 1
                    s = self.hass.states.get(eid)
                    if s is not None and not chk.get("night") and str(s.attributes.get("unit_of_measurement") or "") in ("W", "kW", "°C", "%"):
                        alt = (jetzt - s.last_updated).total_seconds()
                        if alt > STUMM_H * 3600:
                            self.f("messwert", "warn", f"{nm}: {e} hat sich seit {_dauer(alt)} nicht gemeldet.", "geraet", "Prüfe, ob das Gerät noch sendet.")
        if n_ok:
            self.f("messwert", "ok", f"{n_ok} {'Sensor liefert' if n_ok == 1 else 'Sensoren liefern'} einen passenden Wert.")
        for h in snap.get("hints") or []:
            if self.m in ("fh", "wx", "ef", "en", "") and h.get("t"):
                self.hinweise.append(self.n.marken(h["t"]))

    def _b_e(self) -> None:
        """Alle Entitäten, die in den Einstellungen des Moduls stehen: Gibt es sie noch, sind sie erreichbar?"""
        ok = 0
        for m in self.mods:
            for eid in dict.fromkeys(_entitaeten(self.fc._cfg(m, self.ort))):
                dom = eid.split(".", 1)[0]
                if dom == "notify":
                    continue
                s = self.hass.states.get(eid)
                if s is None:
                    if dom in L._ART or er.async_get(self.hass).async_get(eid) is not None:
                        self.f("einstellung", "bad", f"{self.e(eid)} ist eingetragen, fehlt aber in Home Assistant.", "einstellung", "Wähle das Gerät neu aus oder entferne es.", self._zur(m))
                elif s.state == "unavailable":
                    self.f("geraet", "bad", f"{self.e(eid)} ist nicht erreichbar.", "geraet", "Prüfe Strom, Batterie und Verbindung dieses Geräts.")
                else:
                    ok += 1
        if ok:
            self.f("einstellung", "ok", f"{ok} eingetragene Geräte und Sensoren sind vorhanden.")

    def _zur(self, m: str) -> list[str] | None:
        return ["mdgo", m] if m in KATALOG else None

    def _b_v(self) -> None:
        """Was wurde in den letzten Tagen geändert?"""
        vl = self.fc._s("verlauf")
        if vl is None:
            return
        ber = {b for m in self.mods for b in QUELLEN.get(m, ("", (), ()))[2]}
        if not ber:
            self.offen.append("Änderungen: Für dieses Modul schreibt Strom & Wärme noch keinen Änderungsverlauf.")
            return
        ab = (self.um or time.time()) - AENDERUNG_TAGE * 86400
        n = 0
        for x in vl.log:
            if x.get("t", 0) < ab or str(x.get("path", "")).split(".", 1)[0] not in ber:
                continue
            n += 1
            wann = dt_util.as_local(dt_util.utc_from_timestamp(x["t"]))
            self.daten["aenderungen"].append({"t": f"{wann:%d.%m. %H:%M}", "feld": self.n.marken(x["path"]), "alt": L.einstellungen(x.get("old"), self.n), "neu": L.einstellungen(x.get("new"), self.n),
                                              **({"viele": x["many"]} if x.get("many") else {})})
        if n:
            j = self.daten["aenderungen"][0]
            self.f("einstellung", "info", f"{n} {'Einstellung wurde' if n == 1 else 'Einstellungen wurden'} in den letzten {AENDERUNG_TAGE} Tagen geändert, zuletzt am {j['t']} Uhr.", go=["mdstlog", ""])
        else:
            self.f("einstellung", "ok", f"In den letzten {AENDERUNG_TAGE} Tagen wurde hier nichts geändert.")

    def _b_p(self) -> None:
        """Entscheidungen aus „Warum?“ rund um den Zeitpunkt."""
        from .kern.protokoll import dienst
        d = dienst(self.hass)
        if d is None:
            return
        mk = [m for m in self.mods if m in ("fh", "ww", "ev", "gs", "rb")] or [""]
        T, liste = self.um or time.time(), []
        for m in mk:
            liste += [e for e in d.p.verlauf(time.time(), "" if self.m == "ra" else m, None, 200)["liste"] if abs(e["t"] - T) < (7200 if self.um else 86400)]
        if self.m == "fh" and self.ort:
            r = self.hass.config_entries.async_get_entry(self.ort).title
            liste = [e for e in liste if r in " ".join(str(e.get(k) or "") for k in ("titel", "unter", "satz", "frage"))]
        liste.sort(key=lambda e: abs(e["t"] - T))
        for e in liste[:12]:
            w = dt_util.as_local(dt_util.utc_from_timestamp(e["t"]))
            self.daten["protokoll"].append({"t": f"{w:%d.%m. %H:%M}", "a": e["a"], "titel": self.n.marken(e["titel"]), "satz": self.n.marken(e.get("satz") or e.get("unter") or ""),
                                            "gruende": [{k: self.n.marken(g[k]) if isinstance(g[k], str) else g[k] for k in g} for g in e.get("gruende") or []], **({"zurueck": True} if e.get("weg") else {})})
        if liste:
            e, j = liste[0], self.daten["protokoll"][0]
            self.f("rechnung", "ok", f"Entscheidung um {j['t'][-5:]} Uhr: {j['titel']}. {j['satz']}".strip())
            if e.get("weg") and e.get("haelt"):
                self.f("einstellung", "warn", f"„{j['titel']}“ wurde von Hand zurückgenommen und gilt noch.", "einstellung", "Mit „Wieder automatisch“ läuft die Regelung normal weiter.", ["mdgo", self.m] if self.m in KATALOG else None)
        elif self.m in ("fh", "ww", "ev", "gs", "rb"):
            self.f("rechnung", "na", "Für die Zeit steht keine Entscheidung im Protokoll.")

    def _b_f(self) -> None:
        """Programmfehler der letzten Tage, die zu diesem Modul gehören."""
        fm = self.fc._s("fehler")
        if fm is None:
            return
        namen = {f"Modul {KATALOG[m][0]}" for m in self.mods if m in KATALOG} | ({"Räume", "Modul 0"} if "ra" in self.mods else set())
        grenze = dt_util.now().date().toordinal() - FEHLER_TAGE
        haupt = self.p["b"][0] == "f" or self.p["id"].split(".")[-1] in ("ging_nicht", "speichern", "leer", "absturz")
        n = 0
        for x in fm.snapshot()["items"]:
            if namen and x["mod"] not in namen and x["mod"] != "Allgemein":
                continue
            try:
                neu = datetime.fromisoformat(str(x["last"])[:10]).date().toordinal() >= grenze
            except ValueError:
                neu = False
            if not neu:
                continue
            n += 1
            self.daten["fehler"].append({k: x.get(k) for k in ("src", "mod", "kind", "msg", "where", "n", "last", "fp")})
            fix = (x.get("fix") or {}) if isinstance(x.get("fix"), dict) else {}
            if fix.get("s") == "behoben" and fix.get("upd"):
                self.f("rechnung", "bad" if haupt else "warn", f"Bekannter Fehler ({x['fp']}), behoben in Version {fix.get('fx')}.", "programm", "Installiere das Update und prüfe danach noch einmal.", ["errxupd", ""])
            else:
                self.f("rechnung", "bad" if haupt and (x["mod"] in namen or not self.m) else "warn", f"Programmfehler {x['fp']} in {x['mod']}, {x['n']}-mal, zuletzt am {str(x['last'])[8:10]}.{str(x['last'])[5:7]}.: {x['kind']}", "programm", go=["errxopen", ""])
        if not n:
            self.f("rechnung", "ok", f"Kein Programmfehler in den letzten {FEHLER_TAGE} Tagen.")

    def _b_g(self) -> None:
        """Thermostate und Kontakte aus der Diagnose: erreichbar, Batterie, Befehl übernommen."""
        dg = self.fc._s("diag")
        if dg is None:
            return
        raum = self.hass.config_entries.async_get_entry(self.ort).title if self.m == "fh" and self.ort else ""
        n = 0
        for key, r, _t in dg.problems():
            if raum and r != raum:
                continue
            eid, was = key.rsplit(":", 1)
            e, n = self.e(eid), n + 1
            v = dg._valves.get(eid) or {}
            if was == "gone":
                self.f("einstellung", "bad", f"{e} gibt es nicht mehr.", "einstellung", "Wähle das Gerät im Raum neu aus.", ["mdgo", "fh"])
            elif was == "off":
                self.f("geraet", "bad", f"{e} ist nicht erreichbar.", "geraet", "Prüfe Batterie und Verbindung.", ["diag", ""])
            elif was == "react":
                if (w := dt_util.parse_datetime(str(v.get("cmd_at") or ""))) is not None:
                    self.f("befehl", "ok", f"Befehl an {e} um {dt_util.as_local(w):%H:%M:%S} Uhr gesendet.")
                soll, ist = _zahl(v.get("expect")), _zahl(v.get("actual"))
                self.f("geraet", "bad", f"{e} hat den Befehl nicht übernommen" + (f": gesendet {_de(soll)} °C, gemeldet {_de(ist)} °C." if soll is not None and ist is not None else "."), "geraet",
                       "Wechsle zuerst die Batterie und prüfe Kindersicherung und Grenzen am Thermostat.", ["diag", ""])
            elif was == "bat":
                self.f("geraet", "bad", f"Die Batterie von {e} ist leer.", "geraet", "Wechsle die Batterie.")
            elif was == "batw":
                self.f("geraet", "warn", f"Die Batterie von {e} ist schwach" + (f": {pct:.0f} %." if (pct := (dg.battery(eid) or {}).get("pct")) is not None else "."), "geraet", "Wechsle die Batterie bald.")
            elif was == "stale":
                self.f("geraet", "warn", f"{e} hat sich seit Tagen nicht gemeldet.", "geraet", "Öffne und schließe das Fenster einmal und prüfe, ob es ankommt.")
        gut = [v for v in dg._valves.values() if v.get("ok") and (not raum or v.get("room") == raum)]
        for v in gut[:3]:
            self.f("befehl", "ok", f"Letzter Befehl an {self.e(v['entity'])}: {_de(_zahl(v.get('expect')) or 0)} °C, angekommen.")
        if not n:
            self.f("geraet", "ok", "Thermostate und Kontakte sind erreichbar.")

    def _b_b(self) -> None:
        """Meldedienste, die in den Einstellungen stehen: Gibt es sie noch?"""
        da = set(self.hass.services.async_services().get("notify") or {})
        roh: set[str] = set()

        def suche(o: Any, tiefe: int = 0) -> None:
            if tiefe > 8:
                return
            if isinstance(o, str):
                if re.fullmatch(r"notify\.[a-z0-9_]+", o):
                    roh.add(o[7:])
                elif re.fullmatch(r"mobile_app_[a-z0-9_]+", o):
                    roh.add(o)
            elif isinstance(o, dict):
                for v in o.values():
                    suche(v, tiefe + 1)
            elif isinstance(o, (list, tuple)):
                for v in o:
                    suche(v, tiefe + 1)
        for m in self.mods:
            suche(self.fc._cfg(m, self.ort))
        for k in ("general", "wetter", "sicherheit", "tarif", "wartung") if not self.m else ():
            suche(getattr(self.fc._s(k), "cfg", None) or getattr(self.fc._s(k), "data", None))
        ent = {s.entity_id[7:] for s in self.hass.states.async_all("notify")}
        for x in sorted(roh):
            nm = self.n.geraet(f"notify.{x}", f"notify.{x}")
            if x in da or x in ent:
                self.f("befehl", "ok", f"{nm} ist vorhanden.")
            else:
                self.f("befehl", "bad", f"{nm} gibt es nicht mehr. Meldungen dorthin gehen verloren.", "einstellung", "Wähle in den Einstellungen einen anderen Empfänger. Nach dem Neueinrichten der Handy-App heißt der Dienst oft anders.", self._zur(self.m) if self.m else None)
        if not roh:
            self.f("einstellung", "warn", "Hier ist kein Empfänger für Meldungen eingetragen.", "einstellung", "Wähle in den Einstellungen des Moduls, wer Meldungen bekommt.", self._zur(self.m) if self.m else None)

    def _b_s(self) -> None:
        """Sicherungen: Steht heute deutlich weniger drin als in der besten Kopie?"""
        keys = {f"{DOMAIN}_{k}" for m in self.mods for k in QUELLEN.get(m, ("", (), ()))[1]}
        n = 0
        for key, st in backup.stores(self.hass).items():
            if self.mods and self.m and key not in keys and not any(key.startswith(k + "_") for k in keys):
                continue
            jetzt, snaps = backup.score(st.current()), st.info()["snaps"]
            if not snaps:
                continue
            n += 1
            best = max(snaps, key=lambda s: s["score"])
            if best["score"] >= 8 and jetzt < best["score"] * 0.6:
                name = self.n.marken(backup.describe(self.hass, key)[0])
                self.f("einstellung", "bad", f"{name}: Heute stehen dort {jetzt} Angaben, in der Kopie vom {str(best['ts'])[8:10]}.{str(best['ts'])[5:7]}. waren es {best['score']}.", "programm", "Unter „Sichern & Wiederherstellen“ lässt sich die Kopie zurückholen.", ["gen", ""])
        if n:
            self.f("einstellung", "ok", f"{n} Speicher mit den internen Kopien verglichen.")
        else:
            self.offen.append("Sicherungen: Hier gibt es noch keine interne Kopie zum Vergleichen.")

    def _b_n(self) -> None:
        """Eingriff von außen: Wer hat Thermostate oder Schalter zuletzt geändert? Home Assistant merkt sich Benutzer oder auslösende Automation."""
        ziel = []
        for m in self.mods:
            ziel += [e for e in dict.fromkeys(_entitaeten(self.fc._cfg(m, self.ort))) if e.split(".", 1)[0] in ("climate", "switch", "number", "select", "water_heater", "light", "cover")]
        n = 0
        for eid in ziel[:60]:
            s = self.hass.states.get(eid)
            if s is None or (dt_util.utcnow() - s.last_updated).total_seconds() > 86400:
                continue
            c, w = s.context, dt_util.as_local(s.last_updated)
            wer = "eine Person" if c.user_id else "eine Automation oder ein Skript" if c.parent_id else ""
            if wer:
                n += 1
                self.f("geraet", "warn", f"{self.e(eid)} wurde um {w:%H:%M} Uhr nicht von Strom & Wärme geändert, sondern durch {wer}.", "eingriff", "Prüfe in Home Assistant, ob eine Automation oder App dasselbe Gerät steuert.")
        wb = self.fc._s("wallbox") if "ev" in self.mods else None
        if wb is not None and getattr(wb, "_eingriff", None):
            n += 1
            self.f("geraet", "bad", "Die Wallbox wurde von außen umgestellt.", "eingriff", "Prüfe, ob evcc, eine Automation oder die App der Wallbox mitsteuert.")
        if not n and ziel:
            self.f("geraet", "ok", "Keine Änderung durch andere erkennbar.")

    def _b_r(self) -> None:
        """Modul eingeschaltet, Stufe ausreichend, Kern bereit."""
        k = self.fc._s("kern")
        if k is None:
            self.f("einstellung", "bad", "Der Kern von Strom & Wärme ist nicht gestartet.", "programm")
            return
        fest = self.fc._s("module_fest")
        for m in self.mods:
            if m not in KATALOG:
                continue
            if m != "fh" and not k.modul_aktiv(m):
                self.f("einstellung", "bad", f"{KATALOG[m][1]} ist ausgeschaltet.", "einstellung", "Schalte das Modul unter Einstellungen › Module ein.", ["mdsta", "md"])
            elif not k.modul_erlaubt(m):
                self.f("einstellung", "bad", f"{KATALOG[m][1]} braucht eine aktive Freischaltung.", "einstellung", "Prüfe die Freischaltung in der Sponsor-Lounge.", ["spnopen", ""])
            elif m in FEST and self.fc._mgr(m) is None:
                err = (getattr(fest, "err", None) or {}).get(FEST[m])
                self.f("rechnung", "bad", f"{KATALOG[m][1]} ist eingeschaltet, aber nicht gestartet." + (f" {L.scrub(err)[:120]}" if err else ""), "programm")
        sp = self.fc._s("sponsor")
        if sp is not None:
            st = sp.combined()
            self.f("einstellung", "ok", f"Stufe: {'Sponsor Max' if st.get('tier') == 'max' else 'Sponsor' if st.get('ok') else 'ohne Sponsoring'}." )
            if self.p["id"].endswith("freischaltung") and not st.get("ok"):
                self.f("einstellung", "bad", "Es ist kein gültiger Schlüssel und keine GitHub-Anmeldung hinterlegt.", "einstellung", "Melde dich in der Lounge mit GitHub an oder trage den Schlüssel neu ein.", ["spnopen", ""])

    def _b_z(self) -> None:
        """Verlauf und Statistik: Zeichnet Home Assistant die Sensoren überhaupt auf?"""
        if "recorder" not in self.hass.config.components:
            self.f("messwert", "bad", "Home Assistant zeichnet keinen Verlauf auf.", "geraet", "Schalte die Integration „Recorder“ wieder ein.")
            return
        mw, ohne, mit = self.fc._s("messwerk"), 0, 0
        nr = {KATALOG[m][0] for m in self.mods if m in KATALOG}
        for t in mw.snapshot()["tasks"] if mw is not None else []:
            if not any(u["m"] in nr for u in t["uses"]):
                continue
            for eid in t["ents"]:
                s = self.hass.states.get(eid)
                if s is None or str(s.attributes.get("unit_of_measurement") or "") not in ("W", "kW", "Wh", "kWh", "MWh", "m³", "°C"):
                    continue
                if s.attributes.get("state_class"):
                    mit += 1
                else:
                    ohne += 1
                    if ohne <= 4:
                        self.f("messwert", "warn", f"{self.e(eid)} hat keine Langzeit-Statistik. Monats- und Jahreswerte bleiben damit leer.", "geraet", "Dem Sensor fehlt die Angabe „state_class“. Wähle einen anderen Sensor oder ergänze sie in Home Assistant.")
        if mit:
            self.f("messwert", "ok", f"{mit} {'Sensor hat' if mit == 1 else 'Sensoren haben'} eine Langzeit-Statistik.")

    async def _b_x(self) -> None:
        """Zustand des Moduls, je Modul eigene Prüfung."""
        for m in self.mods if self.m or self.p["id"].endswith("unklar") else []:
            fn = getattr(self, f"_x_{m}", None)
            if fn is None:
                continue
            r = fn()
            if asyncio.iscoroutine(r):
                await r
        k = self.p["id"].split(".")[-1]
        if not self.m and k in ("person", "unklar"):
            self._x_person()
        if (not self.m and k in ("tablet_schlaf", "pin", "unklar")) or self.m == "st":
            self._x_tablet()
        if not self.m and k == "tag":
            t = self.fc._s("tags")
            tags = (getattr(t, "cfg", None) or {}).get("tags") or {}
            self.f("einstellung", "ok" if tags else "warn", f"{len(tags)} Tags und Karten sind angelernt." if tags else "Es ist kein Tag angelernt.", "einstellung" if not tags else "")
        if not self.m and k == "sicherung":
            c = getattr(self.fc._s("extbak"), "cfg", None) or {}
            last = c.get("last") or {}
            if not c.get("on"):
                self.f("einstellung", "warn", "Die Sicherung auf den Homeserver ist ausgeschaltet.", "einstellung", "Schalte sie unter „Sichern & Wiederherstellen“ ein.", ["gen", ""])
            elif last.get("ok") is False:
                self.f("befehl", "bad", f"Die letzte Sicherung ist gescheitert: {L.scrub(last.get('err') or last.get('msg') or 'ohne Meldung')[:120]}", "geraet", "Prüfe Adresse, Freigabe und Zugangsdaten des Servers.", ["gen", ""])
            elif last.get("t"):
                self.f("befehl", "ok", f"Letzte Sicherung vor {_dauer(time.time() - last['t'])}.")

    # ------------------------------------------------------------ Zustand je Modul
    def _x_fh(self) -> None:
        for e in self.fc._raeume():
            if self.ort and e.entry_id != self.ort:
                continue
            c, r = e.runtime_data, self.n.raum(e.entry_id, e.title)
            if not c.enabled:
                self.f("einstellung", "warn", f"{r}: Die Fensterregelung ist ausgeschaltet.", "einstellung", "Schalte sie auf der Seite des Raums wieder ein.", ["mdgo", "fh"])
            if c.away_temp is not None:
                self.f("einstellung", "info", f"{r}: Abwesenheit oder Urlaub senkt gerade auf {_de(c.away_temp)} °C ab.")
            if c.sensor_alt():
                self.f("messwert", "bad", f"{r}: Der Raumfühler meldet sich nicht mehr.", "geraet", "Prüfe die Batterie des Fühlers.")
            if c.wk.ohne_wirkung:
                self.f("geraet", "bad", f"{r}: Es heizt seit einer Stunde, aber der Raum wird nicht wärmer.", "geraet", "Prüfe, ob das Ventil klemmt und die Heizung warm ist.")
            offen = c.window_open()
            if self.ort or self.m:
                self.f("messwert", "ok", f"{r}: Fenster {'offen' if offen else 'geschlossen'}" + (f", Raum {_de(t)} °C." if (t := c.room_temperature()) is not None else "."))
            d = c.rt.diag()
            ziel = _zahl(d.get("ziel"))
            for v in d.get("geraete") or d.get("rows") or d.get("thermostate") or []:
                s = self.hass.states.get(v["e"])
                if s is None or s.state in _WEG:
                    continue
                nm, soll, ist, ventil = self.e(v["e"]), v.get("soll"), v.get("ist"), v.get("ventil")
                lo, hi = _zahl(s.attributes.get("min_temp")), _zahl(s.attributes.get("max_temp"))
                if ziel is not None and ((lo is not None and ziel < lo) or (hi is not None and ziel > hi)):
                    self.f("geraet", "bad", f"{r}: {nm} erlaubt nur {_de(lo or 0)} bis {_de(hi or 0)} °C, das Ziel ist {_de(ziel)} °C.", "einstellung", "Ändere die Grenzen am Thermostat oder das Ziel im Heizplan.")
                if v.get("manuell"):
                    self.f("geraet", "warn", f"{r}: {nm} wurde von Hand verstellt.", "eingriff", "Die Regelung hält sich bis zum nächsten Schaltpunkt zurück.")
                if s.state == "off" and ziel is not None and not c.active and not offen and not d.get("satt"):
                    self.f("geraet", "warn", f"{r}: {nm} steht auf „aus“, obwohl das Ziel {_de(ziel)} °C ist.", "geraet", "Stelle das Thermostat auf Heizen.")
                elif soll is not None and ist is not None and soll - ist > 1 and s.state != "off" and (ventil == 0 or (ventil is None and s.attributes.get("hvac_action") == "idle")):
                    self.f("geraet", "bad", f"{r}: {nm} soll {_de(soll)} °C erreichen, misst {_de(ist)} °C, das Ventil bleibt aber zu.", "geraet",
                           "Prüfe die Grenzen am Thermostat (Mindest- und Höchstwert), führe eine Anpassfahrt durch und wechsle die Batterie.", ["diag", ""])
            if self.ort or len(self.fc._raeume()) == 1:
                for g in c.reasons():
                    self.f("rechnung", "ok" if g["s"] == "ok" else "info", self.n.marken(g["t"]) + ("" if g["t"].endswith(".") else "."))

    def _x_ww(self) -> None:
        w = self.fc._s("wasser")
        if w is None:
            return
        i, E = w._info, w.cfg["ent"]
        for k, n in (("src", "Erzeuger"), ("rod", "Heizstab"), ("pump", "Zirkulationspumpe")):
            eid = E.get(k)
            if not eid:
                noetig = self.p["id"] in {"src": ("ww.nicht_warm", "ww.legionellen"), "rod": ("ww.stab_aus", "ww.stab_netz"), "pump": ("ww.zirkulation",)}[k]
                self.f("einstellung", "bad" if noetig else "info", f"{n} ist nicht eingerichtet.", "einstellung", "Wähle das Gerät in den Einstellungen von Modul 2." if noetig else "", ["mdgo", "ww"] if noetig else None)
                continue
            will, an = i.get(f"{k}_want"), w._is_on(eid)
            if will is not None:
                self.f("rechnung", "ok", f"{n} soll gerade {'an' if will else 'aus'} sein.")
                if bool(will) != an and self.hass.states.get(eid) is not None:
                    self.f("geraet", "bad", f"{n} soll {'an' if will else 'aus'} sein, {self.e(eid)} ist aber {'an' if an else 'aus'}.", "geraet", "Prüfe den Schalter und ob etwas anderes ihn steuert.")
        t = [v for v in (w._val(E.get(k)) for k in ("top", "mid", "bot")) if v is not None]
        if t:
            self.f("messwert", "bad" if max(t) >= 65 else "ok", f"Speicher: {', '.join(_de(x) for x in t)} °C.", "geraet" if max(t) >= 65 else "")
        if w.state.get("away"):
            self.f("einstellung", "info", "Abwesenheit senkt das Warmwasser ab.")

    def _x_en(self) -> None:
        en = (getattr(self.fc._s("haus"), "data", None) or {}).get("energy") or {}
        E = en.get("ent") or {}

        def w(eid: str) -> float | None:
            s = self.hass.states.get(eid) if eid else None
            v = _zahl(s.state) if s else None
            return None if v is None else v * (1000 if s.attributes.get("unit_of_measurement") == "kW" else 1)
        pv, grid = w(E.get("pv")), w(E.get("grid"))
        if not E.get("grid"):
            self.f("einstellung", "bad", "Es ist kein Netz-Sensor gewählt.", "einstellung", "Wähle ihn unter Haus › Energiequellen.", ["mdsts", "en"])
        if pv is not None and pv < -20:
            self.f("messwert", "bad", f"Die Solarleistung ist negativ ({_de(pv, 0)} W).", "einstellung", "Der Sensor zählt andersherum. Wähle einen anderen oder drehe ihn um.", ["mdsts", "en"])
        if pv is not None and grid is not None:
            bezug = grid if en.get("sign") == "import" else -grid
            if not (E.get("bat") or E.get("bchg") or en.get("bats")) and pv + bezug < -50:
                self.f("rechnung", "bad", f"Rechnerisch verlässt mehr Strom das Haus, als die Sonne liefert ({_de(-(pv + bezug), 0)} W zu viel).", "einstellung", "Das Vorzeichen des Netz-Sensors ist wahrscheinlich verdreht.", ["mdsts", "en"])
            else:
                self.f("rechnung", "ok", f"Solar {_de(pv, 0)} W, Netz {'Bezug' if bezug >= 0 else 'Einspeisung'} {_de(abs(bezug), 0)} W.")

    def _x_gs(self) -> None:
        g = self.fc._s("geraete")
        if g is None:
            return
        s = g.snapshot()
        for d in s["devices"]:
            if self.ort and d["id"] != self.ort:
                continue
            nm = self.n.ding("Gerät", d["id"], d["name"])
            c = next((x for x in self.fc._cfg("gs").get("devices") or [] if x.get("id") == d["id"]), {})
            st = self.hass.states.get(c.get("ent") or "")
            v = _zahl(st.state) if st else None
            if v is not None:
                v *= 1000 if st.attributes.get("unit_of_measurement") == "kW" else 1
                thr = _zahl(c.get("thr")) or 0
                self.f("rechnung", "ok", f"{nm}: {_de(v)} W, Schwelle {_de(thr, 0)} W, gilt als {'laufend' if d['running'] else 'aus'}.")
                if d["running"] and d.get("since") and time.time() - d["since"] > 86400 and not d["perm"]:
                    self.f("rechnung", "warn", f"{nm} läuft rechnerisch seit {_dauer(time.time() - d['since'])}.", "einstellung", "Die Schwelle liegt unter dem Ruhewert. Setze sie höher oder markiere das Gerät als Dauerverbraucher.", ["mdgo", "gs"])
            if not d["perm"] and not d["running"]:
                if d["best"] is None and s["fc"]:
                    self.f("rechnung", "warn", f"{nm}: Es gibt eine Solarprognose, aber keine beste Startzeit.", "programm")
                elif not s["fc"]:
                    self.f("messwert", "warn", "Es gibt keine Solarprognose, darum fehlt die Startzeit.", "einstellung", "Richte Modul 16 Solar-Prognose ein.", ["mdgo", "sp"])
                elif isinstance(d["best"], dict) and d["best"].get("ts"):
                    self.f("rechnung", "ok", f"{nm}: beste Startzeit {dt_util.as_local(dt_util.utc_from_timestamp(d['best']['ts'])):%H:%M} Uhr.")

    def _x_ev(self) -> None:
        w = self.fc._s("wallbox")
        if w is None or not w.configured():
            self.f("einstellung", "bad", "Es ist keine Wallbox eingerichtet.", "einstellung", "Richte sie in den Einstellungen von Modul 8 ein.", ["mdgo", "ev"])
            return
        if not w.ok:
            self.f("geraet", "bad", "Die Wallbox antwortet nicht." + (f" {L.scrub(w.err)[:100]}" if w.err else ""), "geraet", "Prüfe Strom, WLAN und die Adresse der Wallbox.")
        else:
            self.f("geraet", "ok", "Die Wallbox antwortet.")
        if not w.cfg.get("enabled"):
            self.f("einstellung", "bad", "Die Laderegelung ist ausgeschaltet.", "einstellung", "Schalte sie auf der Seite von Modul 8 ein.", ["mdgo", "ev"])
        car = (w.info or {}).get("car")
        self.f("messwert", "ok", {1: "Kein Auto angesteckt.", 2: "Das Auto lädt.", 3: "Das Auto ist angesteckt und wartet.", 4: "Die Wallbox meldet „fertig“."}.get(car, "Zustand des Autos unbekannt."))
        if car == 1 and self.p["id"] == "ev.laedt_nicht":
            self.f("messwert", "bad", "Die Wallbox sieht kein angestecktes Auto.", "geraet", "Stecke das Kabel an beiden Enden neu ein.")
        want = w.want or {}
        if want.get("reason"):
            wartet = self.p["id"] == "ev.laedt_nicht" and want.get("state") in ("wartet", "aus", "ziel", "gesperrt", "sperre", "pausiert", "anzeige")
            self.f("einstellung" if wartet else "rechnung", "bad" if wartet else "ok", self.n.marken(want["reason"]), "einstellung" if wartet else "", go=["mdgo", "ev"] if wartet else None)
            if wartet:
                self.f("rechnung", "ok", f"Die Regelung hat entschieden: {want.get('state')}.")
        for k, t in (("fail", "Befehle an die Wallbox sind gescheitert"),):
            if (w._cmd or {}).get(k):
                self.f("befehl", "warn", f"{w._cmd[k]} {t}.", "geraet")
        if w._grid_stale:
            self.f("messwert", "bad", "Der Netz-Sensor ist zu alt, um den Überschuss zu berechnen.", "geraet", "Prüfe den Stromzähler.")

    def _x_rb(self) -> None:
        b = self.fc._s("beschattung")
        if b is None:
            return
        c, go = b.cfg, ["mdgo", "rb"]
        if not c["laeden"] and not c["markisen"]:
            self.f("einstellung", "bad", "Es ist kein Rollladen ausgewählt.", "einstellung", "Wähle sie auf der Seite von Modul 6 aus.", go)
            return
        w = self.fc._s("wetter")
        if w is None or not w.active():
            self.f("einstellung", "warn", "Modul 9 ist aus. Hitzeschutz, Frost- und Windschutz pausieren.", "einstellung", "Schalte Modul 9 ein.", ["mdgo", "wx"])
        frage = str(self.p.get("id") or "").partition(".")[2]
        for x in c["laeden"]:
            e = x["e"]
            n = self.e(e)
            if not x["probe"]:
                self.f("einstellung", "bad", f"{n}: Die Fahrprobe fehlt, deshalb fährt er nicht.", "einstellung", "Mach die Fahrprobe auf der Seite von Modul 6.", go)
                continue
            z = b.ist(x)
            if z is None:
                self.f("geraet", "bad", f"{n} ist nicht erreichbar.", "geraet", "Prüfe Strom, Funk und den Antrieb in Home Assistant.")
            elif b.fehler.get(e):
                self.f("geraet", "bad", f"{n} ist nach zwei Versuchen nicht angekommen.", "geraet", "Prüfe Hindernisse und den Antrieb. Fahr ihn einmal mit dem Schalter an der Wand.")
            else:
                self.f("geraet", "ok", f"{n} steht auf {z} % zu.")
            if b.hand.get(e, 0) > time.time():
                self.f("einstellung", "warn", f"{n} ruht bis {_uhrzeit(b.hand[e])} Uhr ({b.weil.get(e, 'von Hand')}).", "einstellung", "„Automatik an“ beendet die Pause.", go)
            t = b.zahl["n"].get(e, 0)
            if t >= 6:
                self.f("rechnung", "bad" if frage == "zu_oft" else "warn", f"{n} ist heute schon {t}-mal von selbst gefahren.", "einstellung", "Stell beim Hitzeschutz eine längere Pause bei Wolken ein.", go)
            if b._tuer_ohne(x):
                self.f("einstellung", "warn", f"{n} ist eine Tür ohne eigenen Kontakt und schließt nie von selbst.", "einstellung", "Wähle den Kontakt in den Einstellungen des Rollladens.", go)
            if (s := b.sperr.get(e)) and s["text"]:
                self.f("rechnung", "warn", f"{n} ist nicht gefahren: {s['text']}.")
            if frage == "hitze" and (h := b._kann_hitze(x)):
                self.f("einstellung", "bad", f"{n} macht beim Hitzeschutz nicht mit: {h}.", "einstellung", go=go)
        if c["laeden"]:
            st = {"aus": "ausgeschaltet", "zeigen": "auf „zeigen“ und fährt nichts", "steuern": "auf „steuern“"}
            for k, t in (("zeiten", "Morgens und abends"), ("hitze", "Der Hitzeschutz")):
                schlecht = c[k]["stufe"] != "steuern" and frage in ({"zeiten": ("faehrt_nicht", "falsche_zeit"), "hitze": ("hitze",)}[k])
                self.f("einstellung", "warn" if schlecht else "ok", f"{t} steht {st[c[k]['stufe']]}." if c[k]["stufe"] != "aus" else f"{t} ist ausgeschaltet.", "einstellung" if schlecht else "", go=go if schlecht else None)
            if frage in ("falsche_zeit", ""):
                tz = str(self.hass.config.time_zone)
                self.f("messwert", "ok", f"Home Assistant rechnet mit der Zeitzone {tz}." + (" Heute ist Feiertag, es gelten die Zeiten vom Wochenende." if b._zeiten_stand()["feiertag"] else ""))
        if frage == "hitze":
            s, quelle, _ = b._sonnig()
            hoch = b._hoch()
            self.f("messwert", "ok" if hoch is not None else "bad", f"Tageshöchstwert {hoch:.0f} °C, Grenze {c['hitze']['ab']} °C." if hoch is not None else "Die Temperatur für heute fehlt.", "" if hoch is not None else "geraet", "" if hoch is not None else "Prüfe die Wetterquelle in Modul 9.")
            self.f("messwert", "ok", f"Die Sonne scheint {'' if s else 'gerade nicht' if s is False else 'vielleicht'} ({quelle}).".replace("scheint  (", "scheint ("))
        for m in c["markisen"]:
            n, s = self.e(m["e"]), b.mstand(m)
            if not m["raus"]:
                self.f("einstellung", "bad", f"{n}: Die Fahrprobe fehlt, deshalb fährt sie nicht.", "einstellung", "Mach die Fahrprobe auf der Seite von Modul 6.", go)
                continue
            if not s["da"]:
                self.f("geraet", "bad", f"{n} ist nicht erreichbar und wird nicht geschützt.", "geraet", "Fahr sie von Hand ein und prüfe den Antrieb.")
            elif b.fehler.get(m["e"]):
                self.f("geraet", "bad", f"{n} ist nach zwei Versuchen nicht angekommen.", "geraet", "Fahr sie von Hand ein und prüfe den Antrieb.")
            if m["stufe"] == "knoepfe":
                self.f("einstellung", "bad" if frage == "markise" else "warn", f"{n} steht auf „Nur Knöpfe“ und fährt bei Wind nicht ein.", "einstellung", "Stell sie auf „Schützen“.", go)
            u = b.umwelt()
            if u["wind"] is None:
                self.f("messwert", "bad", "Es gibt keinen Windwert. Nur die Vorhersage schützt.", "geraet", "Wähle in Modul 9 einen Windmesser.", ["mdgo", "wx"])
            for g in b.mgruende(m, u)[:2]:
                self.f("rechnung", "ok", f"{n} soll drin sein: {g['text']}.")

    async def _x_wx(self) -> None:
        s = await self.fc._s("wetter").snapshot()
        st = s["state"]
        if st.get("stale"):
            self.f("messwert", "bad", f"Messwerte sind veraltet: {self.n.marken(st['stale'])}." if isinstance(st["stale"], str) else "Die Messwerte der Wetterquelle sind veraltet.", "geraet", "Prüfe die gewählte Wetterquelle.", ["mdsts", "wx"])
        self.f("messwert", "ok" if s["fc_n"] else "bad", f"{s['fc_n']} Stunden Vorhersage geladen." if s["fc_n"] else "Es kommt keine Vorhersage an.", "" if s["fc_n"] else "geraet", "" if s["fc_n"] else "Prüfe die Wetterquelle unter Haus.", None if s["fc_n"] else ["mdsts", "wx"])
        if st.get("pause"):
            self.f("einstellung", "warn", "Warnungen sind gerade ausgesetzt.", "einstellung", "Beende die Pause auf der Seite von Modul 9.", ["mdgo", "wx"])
        an = [k for k, v in st["warn"].items() if v["a"]]
        self.f("rechnung", "ok", f"{len(an)} eigene und {len(st['officials'])} amtliche Warnungen sind aktiv.")

    def _x_ga(self) -> None:
        self.f("befehl", "ok", "Dieses Modul zeigt den Garten nur an, es schaltet noch keine Ventile.")
        if self.p["id"] == "ga.startet_nicht":
            self.f("einstellung", "bad", "Die Bewässerung kann noch nicht starten: Das Modul schaltet bisher nichts.", "einstellung", "Das ist kein Fehler. Das Schalten kommt mit einer späteren Version.")

    def _x_sf(self) -> None:
        sm = self.fc._s("sicherheit")
        if sm is None:
            return
        D = sm.detectors()
        self.f("messwert", "ok" if D else "bad", f"{len(D)} Melder erkannt." if D else "Es ist kein Melder erkannt.", "" if D else "einstellung", "" if D else "Füge den Melder in Modul 11 von Hand hinzu.", None if D else ["mdgo", "sf"])
        for d in D:
            nm = self.e(d["id"])
            if d.get("off"):
                self.f("geraet", "bad", f"{nm} ist nicht erreichbar und warnt hier nicht.", "geraet", "Prüfe den Melder und drücke seine Prüftaste.")
            elif d.get("alarm"):
                self.f("geraet", "warn", f"{nm} meldet gerade Alarm.", "geraet", "Sieh sofort nach.")
            if sm.is_paused(d["id"]):
                self.f("einstellung", "warn", f"{nm} ist ausgeschaltet.", "einstellung", "Schalte ihn in Modul 11 wieder ein.", ["mdgo", "sf"])
            b = d.get("bat")
            if isinstance(b, (int, float)) and b <= 15:
                self.f("geraet", "warn", f"Die Batterie von {nm} hat noch {b:.0f} %.", "geraet", "Wechsle die Batterie.")

    def _x_dt(self) -> None:
        for x in self.fc._s("tarif").datacheck():
            if x["k"] in ("hist", "eb"):   # nur für den Tarifvergleich wichtig
                if self.p["id"] in ("dt.vergleich", "dt.unklar"):
                    self.f("messwert", "ok" if x["st"] == "ok" else "warn", f"{x['t']}: {self.n.marken(x['v'])}.", "" if x["st"] == "ok" else "einstellung")
                continue
            self.f("messwert" if x["k"] in ("src", "res", "tm", "gap") else "rechnung", x["st"], f"{x['t']}: {self.n.marken(x['v'])}.", "" if x["st"] == "ok" else "geraet", "" if x["st"] != "bad" else "Prüfe die Preisquelle in den Einstellungen von Modul 14.", ["mdgo", "dt"] if x["st"] == "bad" else None)

    def _x_wa(self) -> None:
        d = self.fc._s("wartung").diag()
        self.f("rechnung" if d["tasks"] else "einstellung", "ok" if d["tasks"] else "warn", f"{len(d['tasks'])} Termine berechnet." if d["tasks"] else "Es ist noch kein Termin angelegt.")
        g = d["garantien"]
        if self.p["id"] == "wa.garantie" and not g["an"]:
            self.f("einstellung", "bad", "Der Empfang von Garantien ist ausgeschaltet.", "einstellung", "Schalte ihn in den Einstellungen von Modul 15 ein.", ["mdgo", "wa"])

    async def _x_sp(self) -> None:
        s = await self.fc._s("solar").snapshot()
        if not s["found"]:
            self.f("messwert", "bad", f"Es kommt keine Prognose an{': ' + L.scrub(s['fetch_err'])[:100] if s.get('fetch_err') else ''}.", "geraet", "Prüfe den Prognose-Dienst in Home Assistant.", ["mdgo", "sp"])
        else:
            t = s.get("today") if isinstance(s.get("today"), (int, float)) else None
            self.f("messwert", "ok", f"Prognose von {s['src']}" + (f", heute {_de(t)} kWh." if t is not None else "."))
        if s.get("dup"):
            self.f("einstellung", "bad", "Mehrere Dienste liefern eine Prognose für dieselben Module. Die Werte werden doppelt gezählt.", "einstellung", "Wähle in Modul 16 nur einen Dienst je Anlage.", ["mdgo", "sp"])
        aus = [c for c in s.get("cands") or [] if not c.get("on")]
        if aus:
            self.f("einstellung", "warn" if self.p["id"] == "sp.zu_niedrig" else "info", f"{len(aus)} gefundene {'Anlage zählt' if len(aus) == 1 else 'Anlagen zählen'} nicht mit.", "einstellung", "Prüfe die Auswahl der Anlagen.", ["mdgo", "sp"])
        if not s.get("has_act"):
            self.f("einstellung", "info", "Für den Vergleich ist kein Ertrags-Sensor gewählt.")
        self.f("rechnung", "ok", f"{s['days']} Tage Vergleich zwischen Prognose und Ertrag.")

    def _x_ef(self) -> None:
        m = self.fc._s("fluss")
        if m is None or not m.sponsor():
            self.f("einstellung", "bad", "Der Hausfluss braucht eine aktive Freischaltung.", "einstellung", "Prüfe die Freischaltung in der Sponsor-Lounge.", ["spnopen", ""])
            return
        m.compute(force=True)
        b = (m.live or {}).get("bilanz") or {}
        h = b.get("hinweis") or {}
        if b.get("ok", True) and not h:
            self.f("rechnung", "ok", "Die Bilanz geht auf: Was ins Haus fließt, wird dort auch verbraucht.")
        else:
            fix = h.get("fix") or {}
            self.f("rechnung", "bad", "Rechnerisch verlässt mehr Strom das Haus, als hineinkommt." if h.get("art") == "minus" else "Die Werte der Kacheln passen nicht zusammen.", "einstellung",
                   "Drehe das Vorzeichen der vorgeschlagenen Kachel um, dann geht die Bilanz auf." if fix else "Prüfe Vorzeichen und Sensoren der Kacheln.", ["mdgo", "ef"])

    async def _x_mu(self) -> None:
        s = await self.fc._mgr("mu").snapshot()
        if not s.get("cals"):
            self.f("einstellung", "bad", "Es ist kein Kalender gewählt.", "einstellung", "Wähle ihn in den Einstellungen von Modul 17.", ["mdgo", "mu"])
            return
        if s.get("error") or s.get("cal_err"):
            self.f("messwert", "bad", f"Der Kalender ließ sich nicht lesen: {L.scrub(s.get('error') or s.get('cal_err'))[:100]}", "geraet", "Prüfe den Kalender in Home Assistant.")
        ohne = [b for b in s.get("bins") or [] if not (b.get("d") or b.get("next"))]
        self.f("rechnung", "warn" if ohne else "ok", f"{len(s.get('bins') or []) - len(ohne)} von {len(s.get('bins') or [])} Tonnen haben einen Termin.", "einstellung" if ohne else "", "Prüfe die Suchwörter der Tonnen ohne Termin." if ohne else "", ["mdgo", "mu"] if ohne else None)

    def _x_li(self) -> None:
        L_ = self.hass.states.async_all("light")
        weg = [s for s in L_ if s.state in _WEG]
        for s in weg[:6]:
            self.f("geraet", "bad" if len(weg) < 4 else "warn", f"{self.e(s.entity_id)} ist nicht erreichbar.", "geraet", "Prüfe, ob die Lampe Strom hat.")
        self.f("geraet", "ok", f"{len(L_) - len(weg)} von {len(L_)} Lampen sind erreichbar.")

    def _x_abrechnung(self) -> None:
        if self.fc._mgr("abrechnung") is None:
            self.f("rechnung", "bad", "Das Modul ist nicht gestartet.", "programm")
        else:
            self.f("rechnung", "ok", "Das Modul rechnet.")

    async def _x_saugroboter(self) -> None:
        g = self.fc._mgr("saugroboter")
        if g is None:
            return
        s = await g.snapshot()
        for r in s["robots"]:
            weg = r.get("state") in _WEG
            self.f("geraet", "bad" if weg else "ok", f"{self.e(r['ent'])}: {'nicht erreichbar' if weg else 'erreichbar'}.", "geraet" if weg else "", "Prüfe den Roboter und sein WLAN." if weg else "")
        if not s["robots"]:
            self.f("messwert", "bad", "Es ist kein Saugroboter gefunden.", "geraet")

    def _x_ra(self) -> None:
        rd = getattr(self.fc._s("kern"), "raeume", None)
        if rd is None or not rd.bereit:
            self.f("rechnung", "bad", "Der Dienst für die Räume ist nicht gestartet.", "programm")
            return
        RL = rd.liste()
        self.f("rechnung", "ok", f"{len(RL)} Räume angelegt.")
        ohne = [r for r in RL if not r.get("bereich")]
        if ohne:
            self.f("einstellung", "warn", f"{len(ohne)} {'Raum hat' if len(ohne) == 1 else 'Räume haben'} keinen Bereich in Home Assistant. Geräte landen dort nicht von selbst.", "einstellung", "Ordne dem Raum einen Bereich zu.", ["mdgo", "ra"])

    def _x_st(self) -> None:
        akt = self.fc._aktiv()
        self.f("einstellung", "ok", f"{len(akt)} Module sind eingeschaltet.")

    def _x_person(self) -> None:
        pr = self.fc._s("presence")
        if pr is None:
            return
        self.f("rechnung", "ok", {"home": "Das Haus gilt als bewohnt.", "away": "Das Haus gilt als leer.", "vacation": "Urlaub ist aktiv."}.get(pr.effective(), "Anwesenheit unbekannt."))
        P = self.hass.states.async_all("person")
        for s in P[:8]:
            q = s.attributes.get("source")
            self.f("messwert", "bad" if s.state in _WEG else "ok", f"{self.e(s.entity_id)}: {'kein Standort' if s.state in _WEG else 'zu Hause' if s.state == 'home' else 'unterwegs'}" + (f", laut {self.e(q)}." if q else "."), "geraet" if s.state in _WEG else "", "Prüfe die Standortfreigabe auf dem Handy." if s.state in _WEG else "", ["ortopen", ""] if s.state in _WEG else None)

    def _x_tablet(self) -> None:
        t = self.fc._s("tablet")
        T = t.snapshot()["tablets"] if t is not None else []
        if not T:
            self.f("einstellung", "info", "Es ist kein Tablet eingerichtet.")
        for x in T[:6]:
            nm = self.n.ding("Tablet", x["id"], x["name"])
            alt = time.time() - x["seen"] if isinstance(x.get("seen"), (int, float)) and x["seen"] else None
            self.f("geraet", "ok", f"{nm}: {'mit' if x['has_pin'] else 'ohne'} PIN" + (f", zuletzt vor {_dauer(alt)} gesehen." if alt is not None else "."))

    # ------------------------------------------------------------ Datenteil
    def _werte(self) -> None:
        """Aktuelle Werte der beteiligten Geräte: Art, Einheit, Zahl, Alter. Freie Texte entfallen."""
        ents = []
        for m in self.mods if self.m else []:
            ents += list(_entitaeten(self.fc._cfg(m, self.ort)))
        mw, nr = self.fc._s("messwerk"), {KATALOG[m][0] for m in self.mods if m in KATALOG} if self.m else set()
        if mw is not None and not (self.m == "fh" and self.ort):
            ents += [e for t in mw.snapshot()["tasks"] if any(u["m"] in nr for u in t["uses"]) for e in t["ents"]]
        reg, dev, jetzt = er.async_get(self.hass), dr.async_get(self.hass), dt_util.utcnow()
        for eid in list(dict.fromkeys(ents))[:80]:
            s = self.hass.states.get(eid)
            if s is None or eid.startswith(("person.", "device_tracker.", "zone.", "calendar.")):
                continue
            a = s.attributes
            x: dict[str, Any] = {"e": self.e(eid), "art": eid.split(".", 1)[0], "wert": s.state if _zahl(s.state) is not None or L._WORT.match(s.state) else "<text>",
                                 "alter_s": round((jetzt - s.last_updated).total_seconds())}
            for k in ("unit_of_measurement", "device_class", "state_class", "temperature", "current_temperature", "min_temp", "max_temp", "hvac_action", "target_temp_step"):
                if a.get(k) is not None:
                    x[k] = a[k]
            r = reg.async_get(eid)
            d = dev.async_get(r.device_id) if r and r.device_id else None
            if d is not None and (d.manufacturer or d.model):
                x["modell"] = L.scrub(f"{d.manufacturer or ''} {d.model or ''}".strip())[:60]
            if r is not None:
                x["quelle"] = r.platform
            self.daten["werte"].append(x)
