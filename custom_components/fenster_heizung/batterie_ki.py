"""Modul 13: Sparpilot mit KI (nur Sponsor Max). Zwei Wege zur KI:

- „api“: Modul 13 fragt eine KI, die in Home Assistant eingerichtet ist (AI Task: Claude, ChatGPT, Gemini, Ollama …). Der Schlüssel liegt dort, nie hier.
- „abo“: Claude fragt Modul 13. Es bietet dafür in Home Assistant (Model Context Protocol) genau zwei Werkzeuge an: Daten lesen und Plan abgeben.

Geschaltet wird hier nichts. Der Plan der KI geht durch dieselbe Rechnung wie der eigene. Fehlt eine brauchbare Antwort, gilt der eigene.
"""
from __future__ import annotations

import asyncio
import logging
import time
from datetime import timedelta
from typing import TYPE_CHECKING, Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util import dt as dt_util

from . import batterie_ki_logic as K
from .kern.protokoll import protokoll

if TYPE_CHECKING:
    from .batterie import BatterieManager

_LOGGER = logging.getLogger(__name__)
FRIST_S = 180
ABSTAND_S = 1200          # so lange nach einem Versuch kein neuer von selbst
FEHLER_S = 3600
ABWEICHUNG = 15           # Prozentpunkte Ladestand neben dem Plan: neu planen
AUSBLEIB_H = 26           # Weg „abo“: so lange ohne Plan von Claude, dann gilt die Aufgabe als ausgefallen (täglich plus zwei Stunden Luft)
ALT_H = 30
MAX_NOTIZEN = 8
API_ID = "sparpilot"   # Name der Werkzeuge in Home Assistant (batterie_ki_werkzeug.py)


class KiPlaner:
    def __init__(self, hass: HomeAssistant, m: BatterieManager) -> None:
        self.hass, self.m = hass, m
        self.plan: dict[str, Any] | None = None        # {"t", "von", "bis", "d", "arten", "satz", "gruende", "soc", "wer"}
        self.vorschlag: dict[str, Any] | None = None
        self.notizen: list[dict[str, Any]] = []        # {"id", "t", "text", "verstanden", "bis"}
        self.fehler = ""
        self.zahl = ["", 0]                            # Tag, Anfragen
        self.laeuft = False
        self.geliefert = 0.0                           # wann Claude zuletzt einen Plan abgegeben hat (Weg „abo“)
        self._versuch = 0.0
        self._sperre = 0.0
        self._anlass = ""
        self._werkzeug: Any = None
        self.besucht = 0.0                             # wann ein KI-Programm zuletzt über den Zugang da war
        self._aufgabe: asyncio.Task[Any] | None = None

    # ---- Speichern
    def laden(self, d: Any) -> None:
        d = d if isinstance(d, dict) else {}
        for f in ("plan", "vorschlag"):
            p = d.get(f)
            if isinstance(p, dict) and isinstance(p.get("arten"), list) and all(k in p for k in ("t", "von", "bis", "d")):
                setattr(self, f, {**p, "arten": {int(s): str(a) for s, a in p["arten"]}})
        self.notizen = [n for n in d.get("notizen") or [] if isinstance(n, dict) and n.get("text") and n.get("id")][:MAX_NOTIZEN]
        g = d.get("geliefert")
        if not isinstance(g, (int, float)):   # bis n33 nicht gemerkt: vom letzten Plan von Claude
            g = max((float(p["t"]) for p in (self.plan, self.vorschlag) if p and p.get("wer") == "Claude"), default=0.0)
        self.geliefert = float(g)
        b = d.get("besucht")
        self.besucht = float(b) if isinstance(b, (int, float)) else self.geliefert   # sonst fehlt nach jedem Neustart der Haken
        z = d.get("zahl")
        self.zahl = z if isinstance(z, list) and len(z) == 2 and isinstance(z[1], int) else ["", 0]

    def daten(self) -> dict[str, Any]:
        f = lambda p: {**p, "arten": [[s, a] for s, a in p["arten"].items()]} if p else None  # noqa: E731
        return {"plan": f(self.plan), "vorschlag": f(self.vorschlag), "notizen": self.notizen, "zahl": self.zahl, "geliefert": self.geliefert, "besucht": self.besucht}

    # ---- Lage
    @property
    def cfg(self) -> dict[str, Any]:
        return self.m.cfg["ki"]

    def erlaubt(self) -> bool:
        k = self.m._mgr("kern")  # noqa: SLF001
        try:
            return bool(k is not None and k.ist_max())
        except Exception:  # noqa: BLE001
            return False

    def an(self) -> bool:
        return self.cfg["an"] != "aus" and self.erlaubt()

    def quellen(self) -> list[dict[str, str]]:
        """KI-Zugänge, die in Home Assistant eingerichtet sind."""
        out = []
        for st in self.hass.states.async_all("ai_task"):
            try:
                daten = int(st.attributes.get("supported_features") or 0) & 1
            except (TypeError, ValueError):
                daten = 0
            if daten:
                out.append({"id": st.entity_id, "name": str(st.attributes.get("friendly_name") or st.entity_id), "da": st.state != "unavailable"})
        return out

    def _ent(self) -> str:
        Q = [q["id"] for q in self.quellen()]
        return self.cfg["ent"] if self.cfg["ent"] in Q else Q[0] if Q and not self.cfg["ent"] else ""

    def _name(self) -> str:
        if self.cfg["weg"] == "abo":
            return "Claude"
        e = self._ent()
        return next((q["name"] for q in self.quellen() if q["id"] == e), "KI")

    def _gezaehlt(self) -> int:
        return self.zahl[1] if self.zahl[0] == dt_util.now().date().isoformat() else 0

    # ---- Plan
    def gilt(self, slots: list[int], d: int, eigen: dict[int, str]) -> dict[int, str] | None:
        """Tätigkeiten für die Schritte des Plans. Wo die KI noch nichts geplant hat, gilt der eigene Plan."""
        p = self.plan
        if not p or not (self.cfg["an"] == "plant" or (p.get("ja") and self.cfg["an"] == "vorschlag")) or not self.erlaubt() or time.time() - p["t"] > ALT_H * 3600 or p["bis"] <= slots[0]:
            return None
        return self._auf(p, slots, d, eigen)

    def grenzen(self, slots: list[int]) -> dict[str, Any] | None:
        """Die Grenzen der KI, solange ihr Plan gilt. Geschaltet wird danach nur mit Sparpilot 2, sonst laufen sie gedacht mit."""
        p = self.plan
        return p["grenzen"] if p and p.get("grenzen") and self.gilt(slots, 900, {}) is not None else None

    @staticmethod
    def _auf(p: dict[str, Any], slots: list[int], d: int, eigen: dict[int, str]) -> dict[int, str]:
        return {s: p["arten"].get(int((s + d / 2 - p["von"]) // p["d"]) * p["d"] + p["von"], "") if p["von"] <= s + d / 2 < p["bis"] else eigen.get(s, "") for s in slots}

    def anlass(self, ein: dict[str, Any], auto_neu: bool, geraet_neu: bool = False) -> str:
        """Warum jetzt neu geplant werden soll (leer = nicht nötig). Nur auf dem Weg „api“, beim Abo kommt Claude von selbst."""
        jetzt, p = time.time(), self.plan if self.cfg["an"] == "plant" else self.vorschlag or self.plan
        if not self.an() or self.cfg["weg"] != "api" or self.laeuft or not self._ent() or jetzt < self._sperre or self._gezaehlt() >= self.cfg["max"]:
            return ""
        if self._anlass:
            return self._anlass
        if jetzt - self._versuch < ABSTAND_S:
            return ""
        ende = ein["preise"][-1][0] + ein["d"]
        if not p or jetzt - p["t"] > 20 * 3600:
            return "der letzte Plan ist alt" if p else "es gibt noch keinen Plan"
        if ende > p["bis"] + 4 * 3600:
            return "neue Strompreise"
        if auto_neu:
            return "das Auto"
        if geraet_neu:
            return "ein Gerät läuft"
        s = int(jetzt // p["d"]) * p["d"]
        if self.cfg["pilot"] != 2 and (soll := (p.get("soc") or {}).get(str(s))) is not None and abs(soll - ein["soc"]) >= ABWEICHUNG and p is self.plan:
            return "es läuft anders als gedacht"
        return ""

    async def auftrag(self, werkzeug: bool = False) -> str:
        P, E = self.m.plan_ohne, self.m.plan_ein
        if not P or not E:
            raise ValueError("Der Sparpilot hat noch keinen eigenen Plan. Es fehlt: " + (" ".join(self.m.plan_fehlt) or "ein Moment Zeit"))
        now = dt_util.now()
        N = self._notizen_frisch()
        return K.auftrag({"jetzt": now, "tz": now.tzinfo, "plan": P, "ein": E, "cap": E["cap"], "min": E["min"], "ziel": E["ziel"], "soc": E["soc"], "pilot": self.cfg["pilot"], "tag": self._tage(now), "wetter": self.m.wetter_text(),
                          "haus": await self._haus(now), "notizen": [n["text"] for n in N], "rueck": self.m.rueckblick(), "werkzeug": werkzeug})

    def _tage(self, now: Any) -> list[tuple[str, str]]:
        from .beschattung_logic import feiertag  # noqa: PLC0415

        T, land = ("Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"), self.cfg["land"]
        out = []
        for i, n in enumerate(("Heute", "Morgen")):
            t = (now + timedelta(days=i)).date()
            f = feiertag(t, land)
            out.append((n, T[t.weekday()] + (f", Feiertag ({f})" if f else "")))
        return [*out, ("Region", f"Bundesland {land}, denke auch an Schulferien")] if land and land != "AT" else out

    async def _haus(self, now: Any) -> list[str]:
        """Zusätzliches Wissen, je Schalter. Ohne Namen, Titel und Orte."""
        w, k, out = self.cfg["wissen"], self.m._mgr("kern"), []  # noqa: SLF001
        uhr = lambda t: dt_util.as_local(dt_util.utc_from_timestamp(t)).strftime("%d.%m. %H:%M")  # noqa: E731

        def q(name: str, *a: Any) -> Any:
            r = k.register.frage(name, *a) if k is not None else None
            return r.wert if r is not None and r.ok else None

        if w["zuhause"] and (a := q("anwesenheit.status")):
            wo = {"home": "jemand ist zu Hause", "away": "niemand ist zu Hause", "vacation": "das Haus ist im Urlaub"}.get(a["modus"], "")
            if wo:
                out.append(f"Anwesenheit: {wo}, {a['zuhause']} von {a['personen']} Personen da" + (f", Urlaub bis {a['bis']}" if a["modus"] == "vacation" and a.get("bis") else ""))
        try:
            B = [b for b in k.hausplan.plan.get("bloecke") or [] if b["e"] > time.time()]
        except Exception:  # noqa: BLE001 - ohne Hausplan eben ohne
            B = []
        art = {"ww": ("waerme", "Warmwasser"), "heizung": ("waerme", "Heizung"), "auto": ("hausplan", "Auto laden")}
        for b in B[:20]:
            s, n = art.get(str(b.get("zeile") or ""), ("geraete", "ein großes Gerät") if str(b.get("zeile") or "").startswith("ger") else ("hausplan", ""))
            if w.get(s) and n:
                out.append(f"Geplant: {n}, {uhr(b['s'])} bis {uhr(b['e'])}" + (f", etwa {float(b['kwh']):.1f} kWh" if b.get("kwh") else ""))
        if w["geraete"] and (G := q("geraete.laufend")):
            out.append(f"Gerade laufen {len(G)} große Geräte mit zusammen {sum(int(g.get('watt') or 0) for g in G)} W")
        if w["geraete"]:   # ohne Namen: nur Menge und Ende
            out += [f"Ein laufendes Gerät braucht noch etwa {x['kwh']:.1f} kWh bis {uhr(x['ende'])}, im erwarteten Verbrauch schon enthalten" for x in self.m.geraete if x["kwh"] >= 0.1][:6]
        if w["kalender"] and self.cfg["kalender"]:
            out += await self._termine(now)
        return out

    async def _termine(self, now: Any) -> list[str]:
        ids = [e for e in self.cfg["kalender"] if self.hass.states.get(e) is not None]
        if not ids:
            return []
        try:
            r = await self.hass.services.async_call("calendar", "get_events", {"entity_id": ids, "start_date_time": now.isoformat(), "end_date_time": (now + timedelta(hours=36)).isoformat()}, blocking=True, return_response=True)
        except Exception as err:  # noqa: BLE001 - ein Kalender darf den Plan nicht aufhalten
            _LOGGER.debug("Kalender nicht lesbar: %s", err)
            return []
        E = sorted({(str(e.get("start")), str(e.get("end"))) for c in (r or {}).values() for e in (c or {}).get("events") or []})
        return [f"Termin der Bewohner: {'ganztägig am ' + a if len(a) == 10 else a[:16].replace('T', ' ') + ' bis ' + b[:16].replace('T', ' ')}" for a, b in E[:12]]

    # ---- Hinweise der Bewohner
    def _notizen_frisch(self) -> list[dict[str, Any]]:
        heute = dt_util.now().date().isoformat()
        self.notizen = [n for n in self.notizen if (n.get("bis") or "9999") >= heute]
        return self.notizen

    def sagen(self, t: Any) -> None:
        t = K.text(t, 300)
        if len(t) < 3:
            raise ValueError("Schreib einen kurzen Satz")
        if len(self._notizen_frisch()) >= MAX_NOTIZEN:
            raise ValueError("Lösche zuerst einen alten Hinweis")
        now = dt_util.now()
        self.notizen.append({"id": f"{time.time():.3f}", "t": time.time(), "text": t, "verstanden": "", "bis": (now + timedelta(days=7)).date().isoformat()})
        self.neu("dein Hinweis")

    def vergessen(self, i: Any) -> None:
        self.notizen = [n for n in self.notizen if n["id"] != i]
        self.neu("dein Hinweis")

    def neu(self, anlass: str) -> None:
        self._anlass, self._sperre = anlass, 0.0

    # ---- Anfrage
    def starten(self, anlass: str) -> None:
        if self.laeuft:
            return
        self.laeuft, self._versuch, self._anlass = True, time.time(), ""
        self._aufgabe = self.hass.async_create_background_task(self._fragen(anlass), "fenster_heizung_sparpilot_ki")

    async def _fragen(self, anlass: str) -> None:
        try:
            await self._einmal(anlass)
            self.fehler = ""
        except (ValueError, HomeAssistantError, TimeoutError) as err:
            self.fehler = "Die KI hat nicht rechtzeitig geantwortet" if isinstance(err, TimeoutError) else K.text(err, 200) or "Die KI hat nicht geantwortet"
            self._sperre = time.time() + FEHLER_S
        except Exception:  # noqa: BLE001 - der Speicher läuft ohne KI weiter
            _LOGGER.exception("Sparpilot: Anfrage an die KI fehlgeschlagen")
            self.fehler, self._sperre = "Die Anfrage an die KI ist fehlgeschlagen", time.time() + FEHLER_S
        finally:
            self.laeuft = False
        self.m.ki_fertig()

    async def _einmal(self, anlass: str) -> None:
        ent = self._ent()
        if not ent:
            raise ValueError("In Home Assistant ist keine KI eingerichtet")
        if not self.hass.services.has_service("ai_task", "generate_data"):
            raise ValueError("Diese Version von Home Assistant kennt noch keine KI-Aufgaben")
        t = await self.auftrag()
        self.zahl = [dt_util.now().date().isoformat(), self._gezaehlt() + 1]
        self.m._speichern()  # noqa: SLF001
        async with asyncio.timeout(FRIST_S):
            r = await self.hass.services.async_call("ai_task", "generate_data", {"task_name": "Sparpilot", "entity_id": ent, "instructions": t}, blocking=True, return_response=True)
        self.annehmen((r or {}).get("data"), anlass)

    def annehmen(self, antwort: Any, anlass: str = "") -> dict[str, Any]:
        """Antwort prüfen, durchrechnen und als Vorschlag oder Plan übernehmen."""
        if not self.an():
            raise ValueError("Der Sparpilot mit KI ist ausgeschaltet")
        P, E = self.m.plan_ohne, self.m.plan_ein
        if not P or not E:
            raise ValueError("Gerade gibt es keine Preise, für die geplant werden kann")
        slots, d = [int(k["s"]) for k in P["kurve"]], int(P["d"])
        r = K.pruefen(antwort, slots, d, dt_util.now().tzinfo, streng=self.cfg["pilot"] == 2)
        G = r["grenzen"]
        if self.cfg["pilot"] == 2 and G is None:
            raise ValueError("Es fehlen die Grenzen (Feld grenzen)")
        B = self.m.bewerten(r["arten"], G if self.cfg["pilot"] == 2 else None)
        for i, n in enumerate(self.notizen, 1):
            if v := r["verstanden"].get(i):
                n["verstanden"], n["bis"] = v["text"], min(v["bis"], n["bis"]) if v["bis"] else n["bis"]
        p = {"t": time.time(), "von": slots[0], "bis": slots[-1] + d, "d": d, "arten": r["arten"], "grenzen": G, "satz": r["satz"], "gruende": r["gruende"], "anlass": K.text(anlass, 60), "wer": self._name(),
             "spart": B["spart"], "ohne": P["spart"], "soc": {str(k["s"]): k["soc"] for k in B["kurve"]}}
        if self.cfg["weg"] == "abo":
            self.geliefert = p["t"]
        if self.cfg["an"] == "plant":
            self.plan, self.vorschlag = p, None
            protokoll(self.hass, "bt", "ki_plan", "Die KI hat neu geplant", p["satz"] or p["wer"], g="ki", satz=" ".join([p["satz"], *(f"{g['t']}: {g['u']}" for g in p["gruende"])])[:600] or "Der Plan bleibt wie bei der normalen Rechnung.")
        else:
            self.vorschlag = p
        self.fehler = ""
        return p

    def ausgeblieben(self) -> bool:
        """Weg „abo“: Claude hat schon geliefert, jetzt aber zu lange nicht mehr. Vor dem ersten Plan ist es nur noch nicht eingerichtet."""
        return self.cfg["weg"] == "abo" and self.an() and self.geliefert > 0 and time.time() - self.geliefert > AUSBLEIB_H * 3600

    def entscheiden(self, ja: bool) -> None:
        if ja and not self.vorschlag:
            raise ValueError("Diesen Vorschlag gibt es nicht mehr")
        if ja:
            self.plan = {**self.vorschlag, "ja": True}  # type: ignore[dict-item]
        self.vorschlag = None

    # ---- Weg „abo“: zwei Werkzeuge für Claude
    def werkzeug(self) -> None:
        """An- und abmelden. Angeboten wird nur, wenn du diesen Weg gewählt hast."""
        soll = self.cfg["weg"] == "abo" and self.cfg["an"] != "aus"
        if soll and self._werkzeug is None:
            try:
                from .batterie_ki_werkzeug import anmelden  # noqa: PLC0415 - nur auf diesem Weg nötig

                self._werkzeug = anmelden(self.hass, self)
            except (ImportError, HomeAssistantError) as err:
                _LOGGER.warning("Sparpilot: Der Zugang für Claude lässt sich nicht anbieten: %s", err)
        elif not soll and self._werkzeug is not None:
            self._werkzeug()
            self._werkzeug = None

    def stopp(self) -> None:
        if self._aufgabe is not None and not self._aufgabe.done():
            self._aufgabe.cancel()
        if self._werkzeug is not None:
            self._werkzeug()
            self._werkzeug = None

    def besuch(self) -> None:
        neu, self.besucht = self.besucht == 0.0, time.time()
        if neu:
            self.m.ki_da()
        self.m._speichern()  # noqa: SLF001

    def zugang(self) -> dict[str, Any]:
        """Was für den Weg „abo“ eingerichtet ist: Adresse von außen und was Claude darüber noch sehen könnte."""
        from homeassistant.helpers.network import NoURLAvailableError, get_url  # noqa: PLC0415

        try:
            url = get_url(self.hass, allow_internal=False, allow_ip=False, require_ssl=True, prefer_cloud=True)
        except (NoURLAvailableError, HomeAssistantError):
            url = ""
        E = [e for e in self.hass.config_entries.async_entries("mcp_server") if e.state.value == "loaded"]
        A: list[str] = []
        for e in E:
            v = {**e.data, **e.options}.get("llm_hass_api")
            A += v if isinstance(v, list) else [v] if v else []
        try:
            einzeln = any(getattr(x, "canonical", "").startswith("/api/mcp/{") for x in self.hass.http.app.router.resources())
        except Exception:  # noqa: BLE001
            einzeln = False
        return {"url": url, "adresse": f"{url}/api/mcp" + (f"/{API_ID}" if einzeln else "") if url else "", "server": bool(E), "frei": API_ID in A or einzeln, "bereit": self._werkzeug is not None, "besucht": self.besucht or None, "mehr": not einzeln and any(a != API_ID for a in A)}

    # ---- Oberfläche
    def stand(self) -> dict[str, Any]:
        z = lambda p: {k: p.get(k) for k in ("t", "satz", "gruende", "anlass", "wer", "spart", "ohne")} if p else None  # noqa: E731
        max_ = self.erlaubt()
        return {"max": max_, "quellen": self.quellen() if max_ else [], "ent": self._ent() if max_ else "", "name": self._name() if max_ else "", "laeuft": self.laeuft, "fehler": self.fehler, "fehlt_seit": self.geliefert if max_ and self.ausgeblieben() else None, "heute": self._gezaehlt(),
                "plan": z(self.plan), "vorschlag": z(self.vorschlag), "notizen": self._notizen_frisch(), "gilt": bool(self.m.plan and self.m.plan.get("ki")),
                "zugang": self.zugang() if max_ else None}
