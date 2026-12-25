"""next2 N8 – Kern-Dienst „Sätze“: liest und schreibt die Einstellungen der Module für das Satz-Blatt.

Jedes Modul behält seinen eigenen Speicher und seine eigene Prüfung. Dieser Dienst übersetzt nur (saetze_logic.py) und merkt
sich, wer was geändert hat – damit „Rückgängig“ im Blatt und die Liste unter Einstellungen › Regeln („Immer so“) funktionieren.
"""
from __future__ import annotations

import json
import logging
import time
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from ..const import CONF_ACTION, CONF_OPEN_DELAY, DEFAULT_OPEN_DELAY, DOMAIN
from . import saetze_logic as L

_LOGGER = logging.getLogger(__name__)
LOG_MAX = 200
LOG_TAGE = 365


class SatzFehler(Exception):
    """Text für den Nutzer; code „konflikt“, wenn inzwischen jemand anderes gespeichert hat."""

    def __init__(self, text: str, code: str = "invalid") -> None:
        super().__init__(text)
        self.code = code


def _kopie(x: Any) -> Any:
    return json.loads(json.dumps(x, default=str))


def _plan(p: dict[str, Any]) -> dict[str, Any]:
    """Heizplan ohne die internen Kennungen der Schaltpunkte (sie entstehen beim Speichern neu)."""
    return {**_kopie(p), "entries": [{"days": list(e["days"]), "time": e["time"], "temp": float(e["temp"])} for e in p["entries"]]}


class SatzDienst:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = Store(hass, 1, f"{DOMAIN}_saetze")
        self.log: list[dict[str, Any]] = []
        self.nr = 0

    async def async_start(self) -> None:
        d = await self._store.async_load() or {}
        ab = time.time() - LOG_TAGE * 86400
        self.log = [e for e in d.get("log") or [] if isinstance(e, dict) and isinstance(e.get("id"), int) and (e.get("immer") or e.get("t", 0) >= ab)]
        self.nr = max([0, *(e["id"] for e in self.log)])

    def _mgr(self, key: str) -> Any:
        return self.hass.data.get(DOMAIN, {}).get(key)

    # ---- Räume (Modul 1)
    def _raeume(self) -> dict[str, tuple[Any, Any]]:
        return {e.entry_id: (e, e.runtime_data) for e in self.hass.config_entries.async_entries(DOMAIN) if getattr(e, "runtime_data", None) is not None}

    # ---- Lesen: gespeicherter Stand je Modul
    async def stand(self, modul: str) -> dict[str, Any]:
        def fehlt() -> SatzFehler:
            return SatzFehler(f"{L.TITEL.get(modul, modul)} ist gerade nicht bereit.", "not_ready")

        if modul not in L.SAETZE:
            raise SatzFehler("Dieses Modul lässt sich noch nicht in Sätzen einstellen.", "unknown")
        if modul == "fh":
            pr = self._mgr("presence")
            if pr is None:
                raise fehlt()
            return {"weg": float(pr.data["temp"]), **{f"r:{rid}": {"name": e.title, "plan": _plan(c.plan_dict()), "delay": float(c.cfg.get(CONF_OPEN_DELAY, DEFAULT_OPEN_DELAY)), "action": c.cfg.get(CONF_ACTION, "off")}
                                                      for rid, (e, c) in self._raeume().items()}}
        if modul == "abrechnung":
            x = getattr(self._mgr("module_fest"), "live", {}).get("abrechnung")
            if x is None:
                raise fehlt()
            return _kopie(x[1].data["opts"])
        m = self._mgr({"ww": "wasser", "en": "haus", "gs": "wasser", "ev": "wallbox", "wx": "wetter", "sf": "sicherheit", "dt": "tarif", "sp": "solar", "mu": "muell", "ef": "fluss", "rb": "beschattung", "rbh": "beschattung"}[modul])
        if m is None or (modul == "ef" and not m.sponsor()):
            raise fehlt()
        if modul == "en":
            return _kopie({"energy": m.data["energy"], "soc": m.data.get("soc") or ""})
        if modul in ("rb", "rbh") and not m.cfg["laeden"]:
            raise fehlt()
        if modul == "rbh":
            return _kopie({k: m.cfg[k] for k in ("hitze", "waerme")})
        if modul == "rb":
            return _kopie({"zeiten": m.cfg["zeiten"], "laeden": [{"e": x["e"], "name": m._name(x, m._raum(x["e"]))} for x in m.cfg["laeden"]]})  # noqa: SLF001
        return _kopie(m.modules["gs"] if modul == "gs" else m.cfg)

    @staticmethod
    def _lesen(modul: str, stand: dict[str, Any]) -> dict[str, Any]:
        return L.fh_lesen(stand) if modul == "fh" else L.ev_lesen(stand) if modul == "ev" else stand

    async def _schreiben(self, modul: str, stand: dict[str, Any], neu: dict[str, Any]) -> None:
        """Nur die Bereiche schreiben, die anders sind."""
        teil = {k: v for k, v in neu.items() if stand.get(k) != v}
        if not teil:
            return
        if modul == "fh":
            if "weg" in teil:
                await self._mgr("presence").async_set({"temp": teil["weg"], "keep_mode": True})
            R = self._raeume()
            for k, r in teil.items():
                if not k.startswith("r:") or k[2:] not in R:
                    continue
                entry, ctrl = R[k[2:]]
                alt = stand.get(k) or {}
                if r["plan"] != alt.get("plan"):
                    await ctrl.async_set_plan(r["plan"]["enabled"], r["plan"]["entries"], r["plan"].get("mode"))
                opt = {o: r[n] for o, n in ((CONF_OPEN_DELAY, "delay"), (CONF_ACTION, "action")) if r[n] != alt.get(n)}
                if opt:   # lädt den Raum über den Update-Listener neu
                    self.hass.config_entries.async_update_entry(entry, options={**entry.data, **entry.options, **opt})
        elif modul == "ww":
            await self._mgr("wasser").async_set_cfg(neu)
        elif modul == "gs":
            w = self._mgr("wasser")
            await w.async_set_modules({**_kopie(w.modules), "gs": neu})
        elif modul == "en":
            await self._mgr("haus").async_set(teil)
        elif modul == "ef":
            await self._mgr("fluss").async_set(neu)
        elif modul == "rbh":
            await self._mgr("beschattung").tun("einstellen", teil)
        elif modul == "rb":
            await self._mgr("beschattung").tun("einstellen", {"zeiten": neu["zeiten"]})
        elif modul == "abrechnung":
            await self._mgr("module_fest").async_call("abrechnung", "opts", {"opts": teil}, True)
        else:
            from .dienst import EinstellFehler  # noqa: PLC0415

            try:
                await self._mgr("kern").einstellungen_patch(modul, teil)
            except EinstellFehler as err:
                raise SatzFehler(err.text, err.code) from None

    # ---- für die Oberfläche
    async def blatt(self, modul: str, werte: dict[str, Any] | None = None) -> dict[str, Any]:
        alt = self._lesen(modul, await self.stand(modul))
        try:
            out = L.sicht(modul, alt, werte or {})
        except (ValueError, KeyError, TypeError, IndexError) as err:
            raise SatzFehler("Die Einstellungen haben sich inzwischen geändert. Bitte neu öffnen.", "konflikt") from err
        if modul == "rb":
            out["folgen"] = self._mgr("beschattung").vorschau(L.bauen(modul, alt, werte or {})[0]["zeiten"])
        if modul == "rbh":
            out["folgen"] = {"rueck": self._mgr("beschattung").rueckblick(L.bauen(modul, alt, werte or {})[0]["hitze"])}
        out["zuletzt"] = next(({k: e[k] for k in ("id", "t", "wer", "text")} for e in reversed(self.log) if e["modul"] == modul and not e.get("weg")), None)
        return out

    async def setzen(self, modul: str, werte: dict[str, Any], basis: dict[str, Any] | None, wer: str, immer: bool = False) -> dict[str, Any]:
        """Speichern. `basis` = Werte, die der Browser beim Öffnen gesehen hat."""
        stand = await self.stand(modul)
        alt = self._lesen(modul, stand)
        for p, v in (basis or {}).items():
            if L.hole(alt, p) != v:
                raise SatzFehler("Inzwischen hat jemand anderes diese Einstellung geändert. Bitte neu öffnen.", "konflikt")
        try:
            neu, fehler = L.bauen(modul, alt, werte)
        except (ValueError, KeyError, TypeError, IndexError) as err:
            raise SatzFehler("Diese Änderung passt nicht mehr zu den Einstellungen. Bitte neu öffnen.", "konflikt") from err
        if fehler:
            raise SatzFehler(" ".join(fehler))
        neuer = L.fh_schreiben(neu, stand, alt) if modul == "fh" else L.ev_schreiben(neu, stand) if modul == "ev" else neu
        texte = L.unterschied(L.fuelle(alt, L.SAETZE[modul](alt)), L.fuelle(neu, L.SAETZE[modul](neu)))
        if modul == "fh" and neu["wahl"] != alt["wahl"] and not texte:
            texte = ["Heizplan auf weitere Räume übertragen"]
        return {"id": await self._uebernehmen(modul, stand, neuer, wer, " · ".join(texte), immer)}

    async def _uebernehmen(self, modul: str, stand: dict[str, Any], neuer: dict[str, Any], wer: str, text: str, immer: bool = False) -> int | None:
        """Schreiben, nachlesen, merken. Gemerkt wird, was das Modul wirklich übernommen hat."""
        if neuer == stand:
            return None
        await self._schreiben(modul, stand, neuer)
        ist = await self.stand(modul)
        weg = sorted(k for k in neuer if stand.get(k) != neuer[k])   # nur das Gewollte, nicht was das Modul beim Speichern ergänzt
        if modul == "fh":   # Räume laden nach neuen Optionen erst neu
            ist = neuer
        if all(stand.get(k) == ist.get(k) for k in weg):
            raise SatzFehler("Das Modul hat die Änderung nicht übernommen.")
        self.nr += 1
        self.log.append({"id": self.nr, "t": time.time(), "wer": wer[:40], "modul": modul, "text": text[:400], "alt": {k: stand.get(k) for k in weg}, "neu": {k: ist.get(k) for k in weg}, **({"immer": True} if immer else {})})
        behalten = [e for e in self.log if e.get("immer")]
        rest = [e for e in self.log if not e.get("immer")][-LOG_MAX:]
        self.log = sorted([*behalten, *rest], key=lambda e: e["id"])
        await self._store.async_save({"log": self.log})
        return self.nr

    async def zurueck(self, nr: int) -> dict[str, Any]:
        """Eine gespeicherte Änderung zurücknehmen – nur, wenn seitdem niemand dieselbe Stelle geändert hat."""
        e = next((x for x in self.log if x["id"] == nr), None)
        if e is None or e.get("weg"):
            raise SatzFehler("Diese Änderung ist schon zurückgenommen.")
        stand = await self.stand(e["modul"])
        if any(stand.get(k) != v for k, v in e["neu"].items()):
            raise SatzFehler("Seitdem hat sich dort noch etwas geändert. Bitte stell es im Blatt des Moduls ein.", "konflikt")
        await self._schreiben(e["modul"], stand, {**stand, **e["alt"]})
        e["weg"] = time.time()
        await self._store.async_save({"log": self.log})
        return {"text": "Der alte Stand gilt wieder"}

    def regeln(self) -> list[dict[str, Any]]:
        """Mit „Immer so“ gemerkte Änderungen, neueste zuerst."""
        return [{k: e.get(k) for k in ("id", "t", "wer", "modul", "text", "bisher")} for e in reversed(self.log) if e.get("immer") and not e.get("weg")]

    # ---- „Immer so“ nach einem Rückgängig (N7)
    async def immer(self, eintrag: dict[str, Any], wer: str = "", speichern: bool = False) -> dict[str, Any] | None:
        """Was „Immer so“ für diese Entscheidung bedeutet: {"bisher", "neu"}; None, wenn es keine dauerhafte Einstellung dazu gibt.
        Mit `speichern` wird sie geändert."""
        m, a, d = eintrag["m"], eintrag["a"], eintrag.get("daten") or {}
        if (m, a) not in (("fh", "pause"), ("fh", "plan"), ("ww", "plan"), ("ww", "stab_an")):
            return None
        stand = await self.stand(m)
        neu = _kopie(stand)
        if m == "fh":
            k = f"r:{d.get('raum')}"
            if k not in neu:
                return None
            name = neu[k]["name"]
            if a == "pause":
                if neu[k]["action"] == "keep":
                    return None
                neu[k]["action"] = "keep"
                bisher, jetzt = f"{name}: Bei offenem Fenster pausiert die Heizung nach {L.text(stand[k]['delay'] / 60, {'art': 'zahl', 'einheit': 'Min.'})}", f"{name}: Bei offenem Fenster heizt es weiter. Es kommt nur ein Hinweis."
            else:
                punkt = d.get("punkt")
                e = next((x for x in neu[k]["plan"]["entries"] if punkt is not None and punkt // 1440 in x["days"] and L._min(x["time"]) == punkt % 1440), None)
                if e is None or d.get("vorher") is None or e["temp"] == d["vorher"]:
                    return None
                zeit = L.text(e["time"], {"art": "zeit"})
                bisher, jetzt = (f"{name}: ab {zeit} Uhr {L.text(t, {'art': 'zahl', 'einheit': '°C'})}" for t in (e["temp"], d["vorher"]))
                e["temp"] = float(d["vorher"])
        elif a == "stab_an":
            if not neu["pv"]["on"]:
                return None
            neu["pv"]["on"] = False
            bisher, jetzt = "Der Heizstab nutzt Sonnenstrom", "Der Heizstab nutzt keinen Sonnenstrom mehr"
        else:
            x = self._ww_immer(neu, d)
            if x is None:
                return None
            bisher, jetzt = x
        if speichern:
            nr = await self._uebernehmen(m, stand, neu, wer, jetzt, True)
            if nr is not None:
                self.log[-1]["bisher"] = bisher
                await self._store.async_save({"log": self.log})
        return {"bisher": bisher, "neu": jetzt, "modul": m}

    @staticmethod
    def _ww_immer(cfg: dict[str, Any], d: dict[str, Any]) -> tuple[str, str] | None:
        """Zeitplan hob an → dieses Fenster bekommt das vorherige Soll. Senkte ab → das Fenster läuft bis zum nächsten weiter."""
        tag, minute, vorher = d.get("tag"), d.get("minute"), d.get("vorher")
        if tag is None or vorher is None:
            return None
        W = cfg["heat"]["we" if tag >= 5 else "wd"]
        wann = "Am Wochenende" if tag >= 5 else "Montag bis Freitag"
        g = lambda t: L.text(t, {"art": "zahl", "einheit": "°C"})  # noqa: E731
        z = lambda t: L.text(t, {"art": "zeit"})  # noqa: E731
        for i, w in enumerate(W):
            if L._min(w["from"]) == minute and w["temp"] != vorher:
                if not 30 <= vorher <= 70:
                    return None
                alt = f"{wann} von {z(w['from'])} bis {z(w['to'])}: {g(w['temp'])}"
                w["temp"] = int(vorher)
                return alt, f"{wann} von {z(w['from'])} bis {z(w['to'])}: {g(w['temp'])}"
            if L._min(w["to"]) == minute:
                ende = W[i + 1]["from"] if i + 1 < len(W) else "23:59"
                alt = f"{wann} von {z(w['from'])} bis {z(w['to'])}: {g(w['temp'])}"
                w["to"] = ende
                return alt, f"{wann} von {z(w['from'])} bis {z(ende)}: {g(w['temp'])}"
        return None
