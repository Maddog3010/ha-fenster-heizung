"""Modul 13: Treiber. Jeder übersetzt die fünf Betriebsarten für ein Speichersystem in Schritte (Entität, Wert).

Neuer Treiber: Klasse mit denselben Methoden wie `ZendureTreiber` anlegen und in `TREIBER` eintragen. Entscheiden, Schalten, Prüfen der
Rückmeldung, Pausieren und Netzladen macht immer der Manager (batterie.py), damit jeder Speicher dieselben Schutzregeln hat.
"""
from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from . import batterie_logic as L

FEHLT = (None, "unavailable", "unknown")
Soll = tuple[L.Schritt, ...]


class Basis:
    id = ""
    name = "Speicher"
    steller = "Der Speicher"        # wer den Befehl bekommt, für Meldungen

    def __init__(self, hass: HomeAssistant, m: Any) -> None:
        self.hass, self.m = hass, m

    def wert(self, eid: str | None) -> str | None:
        st = self.hass.states.get(eid) if eid else None
        return None if st is None or st.state in FEHLT else st.state

    def zahl(self, eid: str | None) -> float | None:
        v = self.wert(eid)
        try:
            return float(v) if v is not None else None
        except ValueError:
            return None

    def finden(self) -> None:
        """Entitäten suchen (jeder Takt)."""

    def ziele(self) -> tuple[str, ...]:
        """Entitäten, deren Änderung den Manager weckt."""
        return ()

    def moeglich(self) -> list[str]:
        return [m for m in L.MODI if self.soll(m, 100) is not None]

    def soll(self, modus: str, watt: int) -> Soll | None:
        """Schritte für eine Betriebsart, None = kann dieser Speicher nicht."""
        return None

    def ist(self) -> str:
        """Betriebsart, die gerade eingestellt ist (leer = unbekannt oder aus)."""
        return ""

    def zurueck(self) -> list[Soll]:
        """Zurück auf die Automatik des Speichers (leer = steht schon passend)."""
        return []

    def halt(self) -> list[Soll]:
        """Home Assistant fährt herunter: Was darf nicht weiterlaufen?"""
        return []

    def lage(self) -> dict[str, Any]:
        return {"geraete": [], "p1": {"ent": "", "w": None}, "soc": None}

    def pruefen(self, lage: dict[str, Any]) -> list[dict[str, str]]:
        return []

    def entlaedt(self) -> bool | None:
        """Entlädt der Speicher gerade? None = unbekannt."""
        return None

    def daten(self) -> dict[str, float | None]:
        """Für den Plan: {"cap": kWh, "min": %, "raus": kW}. None = unbekannt."""
        return {"cap": None, "min": None, "raus": None}


class ZendureTreiber(Basis):
    """Zendure über die Integration „Zendure-HA“ (HACS): Betriebsmodus und manuelle Leistung des Zendure Managers."""

    id, name, steller = "zendure", "Zendure", "Der Zendure Manager"
    PLATTFORM = "zendure_ha"
    # Schlüssel der Entitäten (translation_key bzw. Ende der unique_id)
    MGR = {"operation": "op", "manual_power": "watt", "operation_state": "zustand", "total_kwh": "cap"}
    GER = {"fuse_group": "sicherung", "connection_status": "status", "electric_level": "soc", "min_soc": "min", "grid_input_power": "rein",
           "output_home_power": "raus", "solar_input_power": "sonne", "output_pack_power": "laden", "pack_input_power": "entladen",
           "output_limit": "max_raus", "input_limit": "max_rein"}

    def __init__(self, hass: HomeAssistant, m: Any) -> None:
        super().__init__(hass, m)
        self.ents: dict[str, str] = {}
        self.geraete: list[dict[str, Any]] = []
        self.verdreht = 0

    def finden(self) -> None:
        """Manager und Geräte über das Entitäts-Register finden, unabhängig von Namen und Sprache."""
        je: dict[str, list[Any]] = {}
        for e in er.async_get(self.hass).entities.values():
            if e.platform == self.PLATTFORM and e.device_id and not e.disabled_by:
                je.setdefault(e.device_id, []).append(e)

        def suche(E: list[Any], K: dict[str, str]) -> dict[str, str]:
            out: dict[str, str] = {}
            for e in E:
                for key, name in K.items():
                    if e.translation_key == key or (not e.translation_key and e.unique_id.endswith(f"_{key}")):
                        out.setdefault(name, e.entity_id)
            return out

        ents, ger = {}, []
        for dev, E in je.items():
            m = suche(E, self.MGR)
            if m.get("op", "").startswith("select.") and m.get("watt", "").startswith("number."):
                ents = m
                continue
            g = suche(E, self.GER)
            if "sicherung" in g:
                d = dr.async_get(self.hass).async_get(dev)
                ger.append({"name": (d.name_by_user or d.name if d else "") or "Speicher", "e": g})
        self.ents, self.geraete = ents, sorted(ger, key=lambda x: x["name"])
        p, b = self._p1().get("w"), self.m.bezug()
        if p is not None and b is not None and min(abs(p), abs(b)) >= 200:
            self.verdreht = min(8, self.verdreht + 1) if L.vorzeichen_falsch(p, b) else max(0, self.verdreht - 2)

    def ziele(self) -> tuple[str, ...]:
        return tuple(x for x in (self.ents.get("op"), self.ents.get("watt")) if x)

    def _op(self) -> str | None:
        return self.wert(self.ents.get("op"))

    def _optionen(self) -> list[str]:
        st = self.hass.states.get(self.ents["op"]) if self.ents.get("op") else None
        return list(st.attributes.get("options") or []) if st is not None else []

    def _schritte(self, op: str, watt: int | None) -> Soll:
        """Erst die Leistung, dann der Modus: So läuft nie kurz eine alte Leistung."""
        return (*(((self.ents["watt"], watt),) if watt is not None else ()), (self.ents["op"], op))

    def soll(self, modus: str, watt: int) -> Soll | None:
        b = L.befehl(modus, self._optionen(), watt)
        return self._schritte(*b) if b else None

    def ist(self) -> str:
        return L.erkennen(self._op(), self.zahl(self.ents.get("watt")))

    def zurueck(self) -> list[Soll]:
        """Nur wenn eine feste Leistung (Halten, Netzladen) steht."""
        if self._op() != "manual" or "smart" not in self._optionen():
            return []
        # „Aus“ stoppt sofort, alles andere erst mit dem nächsten Zählerwert
        return [*([self._schritte("off", 0)] if self.zahl(self.ents.get("watt")) else []), self._schritte("smart", None)]

    def halt(self) -> list[Soll]:
        return [self._schritte("off", None)] if self._op() == "manual" and self.zahl(self.ents.get("watt")) else []

    def _p1(self) -> dict[str, Any]:
        eid = next((str(e.data.get("p1meter") or "") for e in self.hass.config_entries.async_entries(self.PLATTFORM)), "")
        st = self.hass.states.get(eid) if eid else None
        if st is None:
            return {"ent": eid, "da": False, "w": None}
        w = self.zahl(eid)
        if w is not None and str(st.attributes.get("unit_of_measurement") or "W") in ("kW", "kilowatt", "kilowatts"):
            w *= 1000
        return {"ent": eid, "da": True, "w": w, "name": st.name, "alt": (dt_util.utcnow() - st.last_reported).total_seconds()}

    def lage(self) -> dict[str, Any]:
        G = []
        for g in self.geraete:
            e = g["e"]
            s = self.zahl(e.get("status"))
            G.append({"name": g["name"], "sicherung": self.wert(e.get("sicherung")), "status": int(s) if s is not None else None,
                      **{k: self.zahl(e.get(k)) for k in ("soc", "min", "rein", "raus", "sonne", "laden", "entladen")}})
        soc = [g["soc"] for g in G if g["soc"] is not None]
        return {"manager": bool(self.ents), "op": self._op(), "p1": self._p1(), "geraete": G, "soc": sum(soc) / len(soc) if soc else self.m.haus_soc(), "verdreht": self.verdreht >= 4}

    def pruefen(self, lage: dict[str, Any]) -> list[dict[str, str]]:
        return L.pruefen(lage)

    def entlaedt(self) -> bool | None:
        z = self.zahl(self.ents.get("zustand"))
        return None if z is None else z == 2

    def daten(self) -> dict[str, float | None]:
        m = [v for g in self.geraete if (v := self.zahl(g["e"].get("min"))) is not None]
        r = [v for g in self.geraete if (v := self.zahl(g["e"].get("max_raus")))]   # 0 = gerade nicht auf Abgabe gestellt, sagt nichts über die Grenze
        return {"cap": self.zahl(self.ents.get("cap")) or self.m.haus_cap(), "min": max(m) if m else None, "raus": sum(r) / 1000 if r else 0.8}


class EigenerTreiber(Basis):
    """Jeder Speicher mit stellbaren Entitäten: Der Nutzer ordnet jeder Betriebsart selbst bis zu drei Schritte zu."""

    id = "eigen"

    @property
    def _cfg(self) -> dict[str, Any]:
        return self.m.cfg["eigen"]

    @property
    def name(self) -> str:  # type: ignore[override]
        return self._cfg["name"] or "Eigener Speicher"

    @property
    def steller(self) -> str:  # type: ignore[override]
        return f"Der Speicher „{self.name}“"

    def _alle(self) -> tuple[str, ...]:
        return tuple(dict.fromkeys(x["e"] for S in self._cfg["arten"].values() for x in S))

    def ziele(self) -> tuple[str, ...]:
        return tuple(e for e in self._alle() if not e.startswith("script."))

    def soll(self, modus: str, watt: int) -> Soll | None:
        einheit = {e: str(st.attributes.get("unit_of_measurement") or "") for e in self._alle() if (st := self.hass.states.get(e)) is not None}
        return L.eigen_soll(self._cfg, modus, watt, einheit)

    def ist(self) -> str:
        W = self.m.cfg["netz_w"]
        for m in dict.fromkeys(x for x in (self.m.zuletzt, *L.MODI) if x):   # zwei Arten können gleich aussehen: die gewählte zuerst
            s = self.soll(m, W)
            if s and self.m.steht(s):
                return m
        return ""

    def zurueck(self) -> list[Soll]:
        s = self.soll("auto", 0)
        return [s] if s and self.m.zuletzt not in ("", "auto") else []

    def halt(self) -> list[Soll]:
        return self.zurueck() if self.m.zuletzt == "netz" else []

    def lage(self) -> dict[str, Any]:
        soc, a = self.m.haus_soc(), self.m.haus_akku()
        g = {"name": self.name, "soc": soc, "min": None, "rein": None, "raus": None, "sonne": None, "laden": a[0] if a else None, "entladen": a[1] if a else None}
        return {"geraete": [g] if self._cfg["arten"] else [], "p1": {"ent": "", "w": self.m.bezug()}, "soc": soc}

    def pruefen(self, lage: dict[str, Any]) -> list[dict[str, str]]:
        stand = {}
        for e in self._alle():
            st = self.hass.states.get(e)
            # Skripte ohne Lauf stehen auf „off“, das ist in Ordnung
            stand[e] = {"da": st is not None and st.state != "unavailable", "name": st.name if st is not None else e,
                        "opts": list(st.attributes.get("options") or []) if st is not None and e.split(".")[0] in ("select", "input_select") else None}
        return L.eigen_pruefen(self._cfg, stand, lage["soc"], self.m.haus_akku() is not None)

    def entlaedt(self) -> bool | None:
        a = self.m.haus_akku()
        return None if a is None else a[1] > 100

    def daten(self) -> dict[str, float | None]:
        return {"cap": self.m.haus_cap(), "min": None, "raus": self.m.cfg["preis"]["raus_w"] / 1000}


TREIBER: dict[str, type[Basis]] = {"zendure": ZendureTreiber, "eigen": EigenerTreiber}
