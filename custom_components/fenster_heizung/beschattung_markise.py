"""Modul 6, Teil 4: die Markise – fahren, prüfen, schützen und auf Wunsch beschatten. Gehört zu BeschattungManager (beschattung.py).

- Drei Stufen: „knoepfe“ (fährt nur auf Knopfdruck), „schuetzen“ (fährt bei Wind, Gewitter, Regen und abends ein), „beschatten“ (fährt auch aus).
- Beschatten braucht einen eigenen Windmesser und einen Probelauf von 14 Tagen, in dem nur aufgeschrieben wird.
- Wer sie bei Regen oder abends bewusst ausfährt, behält bis zum nächsten Morgen recht. Gegen Böen fährt niemand aus.
- Fällt Home Assistant aus, schützt sie niemand. Das steht auf der Seite.
"""
from __future__ import annotations

import asyncio
import logging
import time
from typing import Any

from homeassistant.core import Context
from homeassistant.util import dt as dt_util

from . import beschattung_logic as L
from . import markise_logic as M
from .kern.protokoll import protokoll
from .kern.protokoll_logic import grund

_LOGGER = logging.getLogger(__name__)
PRUEFEN_S, SPAETESTENS_S, OHNE_MELDUNG_S, NOCHMAL_S = 120, 240, 60, 600
FRISCH_S = 3 * 3600
FEHLT = (None, "unavailable", "unknown")
TAGE = 30


class MarkiseTeil:
    """Erwartet vom Manager die Teile aus beschattung.py, beschattung_zeiten.py und beschattung_sonne.py."""

    def _markise_start(self, d: dict[str, Any]) -> None:
        dic = lambda k: d[k] if isinstance(d.get(k), dict) else {}  # noqa: E731
        self.mfahrten: dict[str, list[dict[str, Any]]] = {e: [x for x in V if isinstance(x, dict) and "t" in x] for e, V in dic("mfahrten").items() if isinstance(V, list)}   # {"t","ziel","wer","text","art","stand"}
        self.mlauf: dict[str, list[dict[str, Any]]] = {e: [x for x in V if isinstance(x, dict) and "t" in x] for e, V in dic("mlauf").items() if isinstance(V, list)}
        self.mhand: dict[str, float] = {e: float(v) for e, v in dic("mhand").items() if isinstance(v, (int, float))}
        self.mtrotz: dict[str, dict[str, Any]] = {e: v for e, v in dic("mtrotz").items() if isinstance(v, dict)}
        self.mauftrag: dict[str, dict[str, Any]] = {}
        self.mwar: dict[str, int | None] = {e: v for e, v in dic("mwar").items() if v is None or isinstance(v, int)}     # letzte Stellung in Ruhe
        self._msperre: dict[str, float] = {}
        self._mprobe: dict[str, dict[str, Any]] = {}
        self._mfertig: dict[str, float] = {}
        self._mklar: dict[str, float] = {}
        self._mtrueb: dict[str, float] = {}
        self._mgewarnt: dict[str, float] = {}
        self._mblind = 0.0
        self._manlass: dict[str, str] = {}
        self._windig: dict[str, float] = {}                      # Außenjalousie → zuletzt zu windig
        self._mlauf_sperre = asyncio.Lock()

    def _markise_daten(self) -> dict[str, Any]:
        return {"mfahrten": self.mfahrten, "mlauf": self.mlauf, "mhand": self.mhand, "mtrotz": self.mtrotz, "mwar": self.mwar}

    def _m(self, e: str) -> dict[str, Any]:
        for m in self.cfg["markisen"]:
            if m["e"] == e:
                return m
        raise ValueError("Diese Markise ist nicht ausgewählt.")

    def _mname(self, m: dict[str, Any]) -> str:
        st = self.hass.states.get(m["e"])
        return m["name"] or str((st.attributes.get("friendly_name") if st else "") or "Markise")

    # ---- Stellung
    def mstand(self, m: dict[str, Any]) -> dict[str, Any]:
        """pos 0 = drin, 100 = draußen, None = unbekannt. faehrt "" | "raus" | "rein". sicher False = der Antrieb rät nur."""
        st, kann = self._st(m["e"])
        if st is None or st.state in FEHLT:
            return {"da": False, "pos": self.mwar.get(m["e"]), "faehrt": "", "sicher": False, "halt": False, "stellung": False}
        auf = m["raus"] != "close"
        sicher = not st.attributes.get("assumed_state")
        p = st.attributes.get("current_position")
        if isinstance(p, (int, float)) and not isinstance(p, bool):
            pos: int | None = round(100 - p if m["um"] else p)
        elif sicher and st.state in ("open", "closed"):
            pos = 100 if (st.state == "open") == auf else 0
        else:                                                    # rät nur: dann zählt der letzte Befehl
            pos = next((f["ziel"] for f in reversed(self.mfahrten.get(m["e"], [])) if f.get("stand") != "fehlt"), None)
        return {"da": True, "pos": pos, "faehrt": ("raus" if (st.state == "opening") == auf else "rein") if st.state in ("opening", "closing") else "", "sicher": sicher, "halt": bool(kann & 8), "stellung": bool(kann & 4)}

    async def _mschick(self, m: dict[str, Any], ziel: int) -> None:
        ctx = {"blocking": False, "context": Context()}
        if ziel in (0, 100):
            was = (m["raus"] if ziel else "close" if m["raus"] == "open" else "open") + "_cover"
            await self.hass.services.async_call("cover", was, {"entity_id": m["e"]}, **ctx)
        else:
            await self.hass.services.async_call("cover", "set_cover_position", {"entity_id": m["e"], "position": 100 - ziel if m["um"] else ziel}, **ctx)

    # ---- Wetter
    def _wind_eigen(self) -> str:
        w = self._mgr("wetter")
        return str((getattr(w, "cfg", None) or {}).get("wind") or "") if w is not None and w.active() else ""

    def umwelt(self) -> dict[str, Any]:
        from .wetter import to_kmh, wet_state  # noqa: PLC0415

        w, jetzt, c = self._mgr("wetter"), time.time(), self.hass.config
        u: dict[str, Any] = {"wind": None, "nass": False, "temp": None, "stunden": [], "warnungen": [], "vorhersage": False, "sonnig": self._sonnig()[0], "hoch": L.sonne(jetzt, c.latitude, c.longitude)[0], "geschaetzt": False}
        if w is None or not w.active():
            return u
        try:
            jetzt_w = w._now or {}  # noqa: SLF001
            e = w.cfg.get("wind") or ""
            st = self.hass.states.get(e) if e else None
            v = to_kmh(st.state, st.attributes.get("unit_of_measurement")) if st is not None and st.state not in FEHLT else None
            if v is not None:
                echt = M.nennt_boeen(f"{e} {st.attributes.get('friendly_name') or ''}")
                gemeldet = getattr(st, "last_reported", None) or st.last_updated
                u["wind"] = {"wert": round(v * (1 if echt else M.OHNE_BOE)), "eigen": True, "frisch": jetzt - gemeldet.timestamp() < FRISCH_S}
                u["geschaetzt"] = not echt
            elif jetzt_w.get("wind") is not None:
                u["wind"] = {"wert": round(jetzt_w["wind"] * (1 if jetzt_w.get("boe") else M.OHNE_BOE)), "eigen": False, "frisch": True}
            t = jetzt_w.get("temp")
            u["temp"] = float(t) if isinstance(t, (int, float)) else None
            n = self.hass.states.get(w.cfg.get("wet") or "binary_sensor.-")
            u["nass"] = bool(wet_state(n.state)) if n is not None else bool(jetzt_w.get("wet"))
            if not u["nass"] and jetzt_w.get("rain_src") == "sensor":
                u["nass"] = (jetzt_w.get("rain") or 0) > 0
            elif not u["nass"] and n is None:                    # ohne Regenmelder zählt die laufende Stunde
                u["nass"] = jetzt_w.get("cond") in ("rainy", "pouring", "lightning-rainy", "hail", "snowy", "snowy-rainy")
            for h in w._fc[:30]:  # noqa: SLF001
                z = dt_util.parse_datetime(str(h.get("t")))
                if z:
                    b = h.get("wind")
                    u["stunden"].append({"t": z.timestamp(), "boeen": b * (1 if h.get("boe") else M.OHNE_BOE) if isinstance(b, (int, float)) else None, "regen": h.get("p"), "gewitter": str(h.get("cond") or "") in ("lightning", "lightning-rainy", "hail")})
            u["vorhersage"] = bool(u["stunden"]) and u["stunden"][-1]["t"] > jetzt
            for x in w.kern_warnungen() or []:
                von = dt_util.parse_datetime(str(x.get("von") or "")) if x.get("von") else None
                bis = dt_util.parse_datetime(str(x.get("bis") or "")) if x.get("bis") else None
                if x["art"] in ("storm", "thunder", "hail") and x["amtlich"] and int(x["stufe"] or 0) >= 1 and not (bis and bis.timestamp() < jetzt):   # die eigenen Warnungen stecken schon in Wind und Vorhersage
                    u["warnungen"].append({"art": x["art"], "ab": von.timestamp() if von else jetzt})
        except Exception:  # noqa: BLE001 - ohne Wetter gilt „blind“, dann fährt sie nach einer halben Stunde ein
            _LOGGER.debug("Markise: Wetter nicht lesbar", exc_info=True)
        return u

    def mgruende(self, m: dict[str, Any], u: dict[str, Any]) -> list[dict[str, Any]]:
        return M.gruende(m, u, time.time(), self._mblind, dt_util.now().tzinfo)

    def _sonne_bis(self, m: dict[str, Any]) -> float:
        """Bis wann die Sonne noch auf der Terrasse ist, 0 = gerade gar nicht."""
        if not m["seite"]:
            return 0
        _, B = self._bogen_am(0)
        j = time.time()
        return next((b for a, b in L.zeiten(B, m["seite"], max(5, self.cfg["weg"].get(L.hauptseite(m["seite"]), 0))) if a <= j < b), 0)

    # ---- Fahren
    async def mfahre(self, e: str, ziel: int, trotzdem: bool = False) -> None:
        """Auf Knopfdruck. Böen halten immer auf, der Rest lässt sich mit „trotzdem“ übergehen."""
        from .beschattung import Einwand  # noqa: PLC0415

        m = self._m(e)
        if not m["raus"]:
            raise ValueError("Mach zuerst die Fahrprobe. Sonst ist nicht sicher, wo „ein“ ist.")
        s = self.mstand(m)
        if 0 < ziel < 100 and not s["stellung"]:
            raise ValueError("Dieser Antrieb kennt keine Zwischenstellungen.")
        if ziel > (s["pos"] or 0):
            u = self.umwelt()
            G = self.mgruende(m, u)
            if h := next((x for x in G if x["hart"] and (x["art"] == "boe" or m["stufe"] != "knoepfe" or not trotzdem)), None):
                if h["art"] == "boe" or m["stufe"] != "knoepfe":
                    raise ValueError(f"Gerade nicht: {h['text']}.")
                raise Einwand(f"{h['text']}.")
            if not trotzdem and (t := G[0]["text"] if G else "Es ist sehr kalt, das Tuch könnte vereist sein" if u["temp"] is not None and u["temp"] <= M.FROST else ""):
                raise Einwand(f"{t}.")
            weich = [x["art"] for x in G if not x["hart"]]
            if weich:
                self.mtrotz[e] = {"arten": weich, "bis": L.naechster_morgen(dt_util.now()).timestamp()}
        self.mhand[e] = L.naechster_morgen(dt_util.now()).timestamp()
        await self._mlos(m, ziel, "Hand", "", "")

    async def _mlos(self, m: dict[str, Any], ziel: int, wer: str, text: str, art: str, hart: bool = False) -> None:
        st, _ = self._st(m["e"])
        if st is None or st.state in FEHLT:
            raise ValueError(f"{self._mname(m)} ist gerade nicht erreichbar. Fahr sie bitte von Hand.")
        self.mauftrag[m["e"]] = {"ziel": ziel, "start": time.time(), "versuch": 1, "wer": wer, "text": text, "hart": hart}
        self.fehler.pop(m["e"], None)
        self.fahrten[m["e"]] = self.fahrten.get(m["e"], 0) + 1
        V = self.mfahrten.setdefault(m["e"], [])
        V.append({"t": int(time.time()), "ziel": ziel, "wer": wer, "text": text, "art": art, "stand": "laeuft"})
        ab = time.time() - TAGE * 86400
        self.mfahrten[m["e"]] = [x for x in V if x["t"] >= ab][-120:]
        try:
            await self._mschick(m, ziel)
        except Exception:
            self.mauftrag.pop(m["e"], None)
            self.mfahrten[m["e"]][-1]["stand"] = "fehlt"
            raise
        self._speichern()
        self._melden()

    async def mstopp(self, e: str) -> None:
        m = self._m(e)
        if not self.mstand(m)["halt"]:
            raise ValueError("Dieser Antrieb kann nicht anhalten.")
        await self.hass.services.async_call("cover", "stop_cover", {"entity_id": e}, blocking=False, context=Context())
        self.mauftrag.pop(e, None)
        self._mfertig[e] = time.time()
        self.mhand[e] = L.naechster_morgen(dt_util.now()).timestamp()

    # ---- Fahrprobe
    async def mprobe(self, e: str, was: str = "open") -> dict[str, Any]:
        m = self._m(e)
        s = self.mstand(m)
        if was not in ("open", "close"):
            raise ValueError("Diese Probe gibt es nicht.")
        if not s["da"]:
            raise ValueError("Der Antrieb ist gerade nicht erreichbar.")
        if g := next((x for x in self.mgruende(m, self.umwelt()) if x["hart"]), None):
            raise ValueError(f"Gerade nicht: {g['text']}. Mach die Probe bei ruhigem Wetter.")
        roh = lambda: getattr(self.hass.states.get(e), "attributes", {}).get("current_position")  # noqa: E731
        vor = roh()
        self._mfertig[e] = time.time() + 40
        await self.hass.services.async_call("cover", f"{was}_cover", {"entity_id": e}, blocking=False, context=Context())
        if s["halt"]:
            from .beschattung import PROBE_S  # noqa: PLC0415

            await asyncio.sleep(PROBE_S)
            await self.hass.services.async_call("cover", "stop_cover", {"entity_id": e}, blocking=False, context=Context())
            await asyncio.sleep(PROBE_S / 2)
        nach = roh()
        self._mprobe[e] = {"was": was, "plus": None if vor is None or nach is None or vor == nach else nach > vor}
        return {"haelt": s["halt"]}

    def mprobe_antwort(self, e: str, sah: str) -> dict[str, Any]:
        """Was du gesehen hast, entscheidet. Die Prozentzahl hilft nur, ihre Richtung zu erkennen."""
        m, p = self._m(e), self._mprobe.pop(e, None)
        if p is None or sah not in ("raus", "rein", "nichts"):
            raise ValueError("Starte die Fahrprobe noch einmal.")
        if sah == "nichts":                                      # sie stand schon am Anschlag: andere Richtung
            return {"fertig": False, "naechste": "close" if p["was"] == "open" else ""}
        m["raus"] = p["was"] if sah == "raus" else ("close" if p["was"] == "open" else "open")
        m["um"] = m["raus"] == "close" if p["plus"] is None else p["plus"] == (sah == "rein")
        self.mwar.pop(e, None)
        return {"fertig": True, "naechste": ""}

    # ---- Takt: jede Minute und bei jeder Böe
    async def _markise_takt(self) -> None:
        if self._mlauf_sperre.locked():
            return
        async with self._mlauf_sperre:
            if not any(m["raus"] for m in self.cfg["markisen"]):
                return
            u, jetzt = self.umwelt(), time.time()
            self._mblind = 0.0 if u["vorhersage"] or (u["wind"] and u["wind"]["eigen"]) else self._mblind or jetzt
            for m in self.cfg["markisen"]:
                if not m["raus"]:
                    continue
                s = self.mstand(m)
                await self._mpruefe(m, s)
                self._mhand_merken(m, s, u)
                if m["stufe"] != "knoepfe":
                    await self._mschuetze(m, s, u)
                if m["seite"] and m["stufe"] == "beschatten":
                    await self._mbeschatte(m, u)
                elif m["seite"] and m["lauf"]:
                    self._mprobelauf(m, u)

    async def _mpruefe(self, m: dict[str, Any], s: dict[str, Any]) -> None:
        a = self.mauftrag.get(m["e"])
        if not a or time.time() - a["start"] < 3:
            return
        alt, V = time.time() - a["start"], self.mfahrten.get(m["e"]) or [{}]

        async def noch_einmal() -> None:
            a.update(versuch=2, start=time.time())
            try:
                await self._mschick(m, a["ziel"])
            except Exception:  # noqa: BLE001 - zählt dann als nicht angekommen
                _LOGGER.warning("Markise: zweiter Versuch", exc_info=True)

        def fertig(stand: str) -> None:
            self.mauftrag.pop(m["e"], None)
            self._mfertig[m["e"]] = time.time()
            V[-1]["stand"] = stand
            if stand == "ok":
                self.mwar[m["e"]] = s["pos"]
            self._speichern()

        if s["da"] and s["sicher"] and not s["faehrt"] and s["pos"] is not None and abs(s["pos"] - a["ziel"]) <= (2 if a["ziel"] == 0 else 6):
            fertig("ok")
        elif s["da"] and not s["sicher"]:                        # meldet nichts zurück: Einfahren wird zur Sicherheit zweimal gesendet
            if alt >= OHNE_MELDUNG_S:
                if a["ziel"] == 0 and a["versuch"] == 1:
                    await noch_einmal()
                else:
                    fertig("offen")
        elif alt >= (SPAETESTENS_S if s["faehrt"] else PRUEFEN_S):
            if a["versuch"] == 1 and s["da"]:
                await noch_einmal()
                return
            fertig("fehlt")
            self._msperre[m["e"]] = time.time() + NOCHMAL_S
            self.fehler[m["e"]] = "Nicht angekommen. Prüfe Antrieb, Strom und Hindernisse."
            if a["ziel"] == 0 and a["wer"] != "Hand" and time.time() - self._mgewarnt.get(m["e"], 0) > 3600:
                self._mgewarnt[m["e"]] = time.time()
                await self._nachricht("Die Markise ist noch draußen", f"{a['text']}. Sie ist nicht eingefahren, bitte sieh nach.", sofort=a["hart"])
            elif a["wer"] == "Hand" and self.cfg["melden"]:
                await self._nachricht(f"{self._mname(m)} ist nicht angekommen", "Sie steht nach zwei Versuchen nicht dort, wo sie soll.")

    def _mhand_merken(self, m: dict[str, Any], s: dict[str, Any], u: dict[str, Any]) -> None:
        """Schalter an der Wand oder Fernbedienung: steht im Verlauf, und wer sie bewusst im Regen ausfährt, behält recht."""
        e = m["e"]
        if not s["da"] or s["faehrt"] or not s["sicher"] or s["pos"] is None or e in self.mauftrag:
            return
        war = self.mwar.get(e)
        if war is not None and abs(war - s["pos"]) <= 5:
            return
        self.mwar[e] = s["pos"]
        if war is not None and time.time() - self._mfertig.get(e, 0) > 20:
            self.mfahrten.setdefault(e, []).append({"t": int(time.time()), "ziel": s["pos"], "wer": "Hand", "text": "", "art": "", "stand": "ok"})
            self.fahrten[e] = self.fahrten.get(e, 0) + 1
            self.mhand[e] = L.naechster_morgen(dt_util.now()).timestamp()
            weich = [x["art"] for x in self.mgruende(m, u) if not x["hart"]]
            if s["pos"] > war and weich:
                self.mtrotz[e] = {"arten": weich, "bis": self.mhand[e]}
        self._speichern()

    async def _mschuetze(self, m: dict[str, Any], s: dict[str, Any], u: dict[str, Any]) -> None:
        e, t = m["e"], self.mtrotz.get(m["e"]) or {}
        egal = t.get("arten", []) if t.get("bis", 0) > time.time() else []
        g = next((x for x in self.mgruende(m, u) if x["hart"] or x["art"] not in egal), None)
        a = self.mauftrag.get(e)
        if g is None:
            self._manlass.pop(e, None)
            return
        if not s["da"] or (s["pos"] is not None and s["pos"] <= 2) or (a and a["ziel"] == 0) or time.time() < self._msperre.get(e, 0):
            return
        if not s["sicher"] and self._manlass.get(e) == g["art"]:
            return                                               # niemand weiß, wo sie steht: je Anlass genügt eine Fahrt
        self._manlass[e] = g["art"]
        n = self._mname(m)
        try:
            await self._mlos(m, 0, "Modul 6", g["text"], g["art"], g["hart"])
        except Exception:  # noqa: BLE001 - gleich noch einmal versuchen
            _LOGGER.warning("Markise: %s nicht eingefahren", e, exc_info=True)
            self._msperre[e] = time.time() + 60
            return
        protokoll(self.hass, "rb", "schutz", f"{n} eingefahren", g["text"], g=f"markise:{e}", frage="Warum fährt die Markise ein?", satz=f"{n} fährt zum Schutz ein: {g['text']}.",
                  gruende=[grund("Schutz", f"Windgrenze {m['grenze']} km/h" if g["art"] in ("boe", "wind") else "", g["text"][:40])])
        if g["hart"]:
            await self._nachricht("Die Markise fährt ein", f"{g['text']}.")

    # ---- Beschatten
    def _murlaub(self) -> bool:
        return self.urlaub_an()

    def _mfahrten_heute(self, V: list[dict[str, Any]]) -> int:
        t0 = dt_util.start_of_local_day().timestamp()
        return len([x for x in V if x["t"] >= t0 and x["art"] == "schatten"])

    def mhindernis(self, m: dict[str, Any], u: dict[str, Any], V: list[dict[str, Any]]) -> str:
        w = next((x["t"] for x in reversed(V) if x["ziel"] == 0 and x["art"] in ("boe", "wind", "gewitter")), 0)
        return M.hindernis(m, u, time.time(), self.mgruende(m, u), self._sonne_bis(m), w, self._mfahrten_heute(V), self._murlaub(), dt_util.now().tzinfo)

    def _mwunsch(self, m: dict[str, Any], u: dict[str, Any], draussen: bool, V: list[dict[str, Any]]) -> tuple[int | None, str]:
        """Was sie für den Schatten tun will: ausfahren, einfahren oder nichts, und warum."""
        e, jetzt = m["e"], time.time()
        if not draussen:
            self._mtrueb.pop(e, None)
            if h := self.mhindernis(m, u, V):
                self._mklar.pop(e, None)
                return None, h
            if jetzt - self._mklar.setdefault(e, jetzt) < M.KLAR:
                return None, "Die Sonne ist da. Sie wartet zehn Minuten, ob es so bleibt"
            return m["weit"], f"Sonne auf der Terrasse, Böen {u['wind']['wert']} km/h"
        self._mklar.pop(e, None)
        if not self._sonne_bis(m):
            return 0, "Die Sonne ist weg von der Terrasse"
        if u["sonnig"] is False:
            if jetzt - self._mtrueb.setdefault(e, jetzt) >= M.TRUEB:
                return 0, "Seit einer halben Stunde scheint die Sonne nicht mehr"
        else:
            self._mtrueb.pop(e, None)
        return None, ""

    async def _mbeschatte(self, m: dict[str, Any], u: dict[str, Any]) -> None:
        e, s = m["e"], self.mstand(m)
        if not s["da"] or s["faehrt"] or s["pos"] is None or e in self.mauftrag or self.mhand.get(e, 0) > time.time() or time.time() < self._msperre.get(e, 0):
            self._mklar.pop(e, None)
            return
        ziel, warum = self._mwunsch(m, u, s["pos"] > 2, self.mfahrten.get(e, []))
        if ziel is None:
            return
        try:
            await self._mlos(m, ziel if s["stellung"] or not ziel else 100, "Modul 6", warum, "schatten")
        except Exception:  # noqa: BLE001
            _LOGGER.warning("Markise: %s nicht gefahren", e, exc_info=True)
            self._msperre[e] = time.time() + NOCHMAL_S
            return
        n = self._mname(m)
        protokoll(self.hass, "rb", "markise", f"{n} {'ausgefahren' if ziel else 'eingefahren'}", warum, g=f"markise:{e}", frage=f"Warum fährt die Markise {'aus' if ziel else 'ein'}?", satz=f"{n}: {warum}.",
                  gruende=[grund("Sonne auf der Terrasse", "", "ja" if ziel else "nein"), grund("Temperatur", f"ab {m['warm']} °C", f"{u['temp']:.0f} °C" if u["temp"] is not None else "–"), grund("Böen", f"bis {m['grenze'] * M.RUHIG:.0f} km/h", f"{u['wind']['wert']} km/h" if u["wind"] else "–")] if ziel else [],
                  rueck="Fährt wieder ein. Bis zum nächsten Morgen fährt sie nicht mehr von selbst aus." if ziel else "", daten={"markise": e} if ziel else {})

    def _mprobelauf(self, m: dict[str, Any], u: dict[str, Any]) -> None:
        """Dieselben Regeln, nur schreibt Modul 6 auf, statt zu fahren."""
        e = m["e"]
        V = self.mlauf.setdefault(e, [])
        draussen = bool(V and V[-1]["ziel"])
        G = self.mgruende(m, u)
        ziel, warum, art = (0, G[0]["text"], G[0]["art"]) if draussen and G else (*self._mwunsch(m, u, draussen, V), "schatten")
        if ziel is None:
            return
        V.append({"t": int(time.time()), "ziel": ziel, "text": warum, "art": art})
        del V[:-200]
        self._speichern()

    def mlauf_stand(self, m: dict[str, Any]) -> dict[str, Any]:
        tag = lambda t: dt_util.as_local(dt_util.utc_from_timestamp(t)).date()  # noqa: E731
        T: dict[Any, list[list[Any]]] = {}
        for x in [x for x in self.mlauf.get(m["e"], []) if x["t"] >= m["lauf"]] if m["lauf"] else []:
            L_ = T.setdefault(tag(x["t"]), [])
            if x["ziel"]:
                L_.append([x["t"], 0, ""])
            elif L_ and not L_[-1][1]:
                L_[-1][1:] = [x["t"], x["text"]]
        s = M.lauf_stand(m["lauf"], (dt_util.now().date() - tag(m["lauf"])).days if m["lauf"] else 0, len([1 for v in T.values() if v]))
        return {**s, "liste": [{"tag": d.isoformat(), "er": T[d]} for d in sorted((d for d, v in T.items() if v), reverse=True)[:5]]}

    # ---- Einstellen
    def _markisen_setzen(self, roh: Any) -> None:
        alt, neu = {m["e"]: m for m in self.cfg["markisen"]}, M.liste(roh)
        for m in neu:
            a, st = alt.get(m["e"]), self._st(m["e"])[0]
            n = str(st.attributes.get("friendly_name") or "") if st else ""
            if a is None and (st is None or L.ist_tor(st.attributes.get("device_class"), m["e"], n)):
                raise ValueError("Tore und Türen lassen sich hier nicht auswählen.")
            m |= {k: a[k] if a else d for k, d in (("raus", ""), ("um", False), ("lauf", 0))}      # Probe und Probelauf kommen nur aus Modul 6 selbst
            if not m["raus"]:
                m["stufe"] = "knoepfe"
            if m["stufe"] == "beschatten" and (a or {}).get("stufe") != "beschatten":
                if not m["seite"]:
                    raise ValueError("Sag zuerst, wohin deine Terrasse zeigt.")
                if not self._wind_eigen():
                    raise ValueError("Von selbst ausfahren braucht einen eigenen Windmesser in Modul 9.")
                if not self.mlauf_stand(m)["fertig"]:
                    raise ValueError("Der Probelauf ist noch nicht zu Ende.")
                self.mhand.pop(m["e"], None)
            if a and a["seite"] != m["seite"] and m["stufe"] != "beschatten":
                m["lauf"] = 0                                    # andere Richtung, anderer Probelauf
        self.cfg["markisen"] = neu
        da = {m["e"] for m in neu}
        for d in (self.mfahrten, self.mlauf, self.mhand, self.mtrotz, self.mwar, self.mauftrag):
            for e in [e for e in d if e not in da]:
                d.pop(e)

    def mlauf_start(self, e: str) -> None:
        m = self._m(e)
        if not m["raus"] or not m["seite"]:
            raise ValueError("Mach zuerst die Fahrprobe und sag, wohin deine Terrasse zeigt.")
        if not self._wind_eigen():
            raise ValueError("Der Probelauf braucht einen eigenen Windmesser in Modul 9.")
        m["lauf"] = int(time.time())
        self.mlauf[e] = []

    async def mtun(self, act: str, d: dict[str, Any]) -> Any:
        e = str(d.get("e") or "")
        if act == "markise_probe":
            return await self.mprobe(e, str(d.get("was") or "open"))
        if act == "markise_probe_antwort":
            return self.mprobe_antwort(e, str(d.get("sah") or ""))
        if act == "markise_lauf":
            return self.mlauf_start(e)
        if not self.aktiv():
            raise ValueError("Schalte zuerst Modul 6 ein.")
        if act == "markise_fahren":
            z = d.get("ziel")
            if isinstance(z, bool) or not isinstance(z, int) or not 0 <= z <= 100:
                raise ValueError("Dieses Ziel gibt es nicht.")
            return await self.mfahre(e, z, d.get("trotzdem") is True)
        if act == "markise_stopp":
            return await self.mstopp(e)
        self._m(e)
        self.mhand.pop(e, None)                                  # markise_frei
        return None

    # ---- Stand für die Oberfläche
    def _mstand_alle(self) -> list[dict[str, Any]]:
        if not self.cfg["markisen"]:
            return []
        u, jetzt, tz = self.umwelt(), time.time(), dt_util.now().tzinfo
        t0 = dt_util.start_of_local_day().timestamp()
        out = []
        for m in self.cfg["markisen"]:
            s, G = self.mstand(m), self.mgruende(m, u)
            a = self.mauftrag.get(m["e"])
            K = [x for x in M.kommt(m, u, jetzt) if jetzt < x["los"] < jetzt + 86400]
            out.append({**m, "name": self._mname(m), **s, "faehrt": s["faehrt"] or (("rein" if a["ziel"] == 0 else "raus") if a else ""), "gruende": G, "naechste": {**K[0], "um": M.uhr(K[0]["ab"], tz)} if K else None,
                        "ruht": self.mhand.get(m["e"], 0) if self.mhand.get(m["e"], 0) > jetzt else 0, "lauf_stand": self.mlauf_stand(m), "fehler": self.fehler.get(m["e"], ""),
                        "warum": self.mhindernis(m, u, self.mfahrten.get(m["e"], [])) if m["seite"] else "", "heute": [x for x in self.mfahrten.get(m["e"], []) if x["t"] >= t0],
                        "sonne": bool(self._sonne_bis(m))})
        return out

    def _mwetter(self) -> dict[str, Any]:
        u = self.umwelt() if self.cfg["markisen"] or any(x["wind"] for x in self.cfg["laeden"]) else None
        return {"eigen": self._wind_eigen(), "wind": u["wind"] if u else None, "geschaetzt": bool(u and u["geschaetzt"]), "nass": bool(u and u["nass"])}

    # ---- Außenjalousien und Stoffrollos: eigene Windgrenze
    async def _wind_takt(self, frost: bool) -> None:
        X = [x for x in self.cfg["laeden"] if x["wind"] and x["probe"]]
        if not X:
            return
        u, jetzt = self.umwelt(), time.time()
        gefahren: list[str] = []
        warum = ""
        for x in X:
            e = x["e"]
            if L.friert(x, frost):
                continue
            G = [g for g in M.gruende({"grenze": x["wind"], "gewitter": False, "regen": False, "abend": False}, u, jetzt, 0, dt_util.now().tzinfo)]
            if not G:
                if self._windig.get(e, 0) and jetzt - self._windig[e] > M.NACH_WIND:
                    self._windig.pop(e)
                continue
            erst = e not in self._windig
            self._windig[e] = jetzt
            z = self.ist(x)
            if not erst or z is None or z <= 3 or e in self.fahrt:
                continue
            try:
                await self._starte(x, 0, art="sturm")
            except Exception:  # noqa: BLE001
                _LOGGER.warning("Beschattung: %s bei Wind nicht gefahren", e, exc_info=True)
                self._windig.pop(e)
                continue
            self.hitze.pop(e, None)
            gefahren.append(self._name(x, self._raum(e)))
            warum = G[0]["text"]
        if gefahren:
            protokoll(self.hass, "rb", "schutz", f"{gefahren[0] if len(gefahren) == 1 else f'{len(gefahren)} Behänge'} wegen Wind geöffnet", warum, g="wind", frage="Warum wurde geöffnet?",
                      satz=f"Jalousien und Stoffrollos vertragen weniger Wind als Rollläden. Hochgefahren: {', '.join(gefahren)}.", gruende=[grund("Windgrenze", "", warum[:40])])
