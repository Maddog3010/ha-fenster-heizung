"""Modul 6, Teil 3: Hitze draußen halten, Sonnenwärme nutzen, Fluchtweg bei Rauch und der Umzug aus Modul 9. Gehört zu BeschattungManager (beschattung.py).

- Hitze: Wird es heute heiß, schließt jeder Rollladen zum Teil, solange die Sonne auf sein Fenster scheint. Danach geht er wieder dorthin, wo er vorher stand.
- Kleine Wolken zählen nicht: Geöffnet wird erst, wenn die Sonne eine Weile weg ist.
- Eine Tür, die beim Start der Beschattung offen ist, bleibt für diese Sonnenzeit oben. Jemand könnte draußen sitzen.
- Sonnenwärme: An kalten Tagen schließt die Sonnenseite abends erst, wenn die Sonne weg ist, und ein noch geschlossener Rollladen geht bei Sonne auf.
- Rauch: Alle geprüften Rollläden gehen hoch, vor allen anderen Regeln. Ab Werk aus.
"""
from __future__ import annotations

import asyncio
import logging
import time
from datetime import timedelta
from typing import Any

from homeassistant.core import Event, callback
from homeassistant.util import dt as dt_util

from . import beschattung_logic as L
from .kern.protokoll import protokoll, uhr
from .kern.protokoll_logic import grad, grund, leistung

_LOGGER = logging.getLogger(__name__)
RAUCH = ("smoke", "heat", "co")
SEITEN = {"S": "Süden", "W": "Westen", "O": "Osten", "N": "Norden"}


def _z(v: Any) -> float | None:
    try:
        x = float(v)
    except (TypeError, ValueError):
        return None
    return x if x == x else None


class SonnenTeil:
    """Erwartet vom Manager die Teile aus beschattung.py und beschattung_zeiten.py."""

    def _sonne_start(self, d: dict[str, Any]) -> None:
        dic = lambda k: d[k] if isinstance(d.get(k), dict) else {}  # noqa: E731
        self.hitze: dict[str, dict[str, Any]] = {e: v for e, v in dic("hitze_an").items() if isinstance(v, dict) and "vor" in v}   # Antrieb → {"seit", "vor", "echt", "zuletzt" (Sonne)}
        self.gesperrt: dict[str, str] = {k: v for k, v in dic("gesperrt").items() if isinstance(v, str)}                       # Antrieb → Grund, gilt bis die Sonne von diesem Fenster weg ist
        self.pvtage: dict[str, list[float]] = {t: v for t, v in dic("pvtage").items() if isinstance(v, list) and len(v) == 24}
        self.tag: dict[str, dict[str, Any]] = {t: v for t, v in dic("tag").items() if isinstance(v, dict)}   # Datum → {"hoch", "sonnig": [[von, bis]], "raum": {Antrieb: [24]}}
        self._pv: list[tuple[float, float]] = []                 # letzte 10 Minuten
        self._pvh: tuple[int, float, int] = (-1, 0.0, 0)         # Stunde, Summe, Anzahl
        self._hitze_gesagt: dict[str, Any] = {}
        self._waerme_gesagt: dict[str, Any] = {}
        self.rauch_seit = 0.0

    def _sonne_daten(self) -> dict[str, Any]:
        return {"hitze_an": self.hitze, "gesperrt": self.gesperrt, "pvtage": self.pvtage, "tag": self.tag}

    # ---- Quellen: Temperatur, Raum, Sonne
    def _hoch(self) -> float | None:
        """Tageshöchstwert: gemessen bis jetzt oder erwartet für den Rest des Tages, was höher ist."""
        w, heute = self._mgr("wetter"), dt_util.now().date()
        t = (self.tag.get(heute.isoformat()) or {}).get("hoch")
        W: list[float] = [t] if t is not None else []
        try:
            if w is not None and w.active():
                W += [t for t in [_z((w._now or {}).get("temp"))] if t is not None]  # noqa: SLF001
                for h in w.kern_vorhersage(24) or []:
                    z = dt_util.parse_datetime(str(h.get("t")))
                    if z and dt_util.as_local(z).date() == heute and (t := _z(h.get("temp"))) is not None:
                        W.append(t)
        except Exception:  # noqa: BLE001 - ohne Wetter pausieren Hitze und Sonnenwärme
            _LOGGER.debug("Beschattung: Vorhersage nicht lesbar", exc_info=True)
            return None
        return max(W) if W else None

    def _raumtemp(self, x: dict[str, Any]) -> float | None:
        r, raum = self._raeume(), self._raum(x["e"])
        if r is None or raum is None:
            return None
        try:
            return r.werte(raum, r.entitaeten(raum["id"]))["t"]
        except Exception:  # noqa: BLE001 - die Raumtemperatur ist freiwillig
            return None

    def _pv_watt(self) -> float | None:
        from .geraete_calc import watts  # noqa: PLC0415

        ent = (((getattr(self._mgr("haus"), "data", None) or {}).get("energy") or {}).get("ent")) or {}
        W = []
        for k in ("pv", "pv2"):
            st = self.hass.states.get(ent.get(k) or "sensor.-")
            if st is not None and (w := watts(st.state, st.attributes.get("unit_of_measurement"))) is not None:
                W.append(w)
        return sum(W) if W else None

    def _pv_merken(self) -> float | None:
        """10-Minuten-Mittel. Nebenbei lernt Modul 6 je Stunde, was die Anlage an sonnigen Tagen schafft."""
        jetzt, w, n = time.time(), self._pv_watt(), dt_util.now()
        if w is None:
            return None
        self._pv = [x for x in self._pv if jetzt - x[0] < 600] + [(jetzt, w)]
        h, s, k = self._pvh
        s, k = (s + w, k + 1) if h == n.hour else (w, 1)
        self._pvh = (n.hour, s, k)
        T = self.pvtage.setdefault(n.date().isoformat(), [0.0] * 24)
        if k >= 20:
            T[n.hour] = round(s / k)
        for t in sorted(self.pvtage)[:-L.PV_TAGE - 1]:
            self.pvtage.pop(t)
        return sum(x[1] for x in self._pv) / len(self._pv)

    def _sonnig(self) -> tuple[bool | None, str, str]:
        """(kommt die Sonne durch?, Quelle, Wert als Text). None = keine Quelle, dann zählt nur der Sonnenstand."""
        c, q = self.cfg, self.cfg["quelle"]
        if c["sensor"] and q in ("auto", "sensor"):
            st = self.hass.states.get(c["sensor"])
            e = str(st.attributes.get("unit_of_measurement") or "") if st else ""
            if st is not None and (s := L.sonnig_sensor(st.state, e)) is not None:
                return s, "dein Sensor misst es", f"{round(float(st.state))} {e}"
        if q in ("auto", "pv"):
            w = sum(x[1] for x in self._pv) / len(self._pv) if self._pv and time.time() - self._pv[-1][0] < 900 else None
            n = dt_util.now()
            s, best = L.sonnig_pv(w, self.pvtage, n.hour, n.date().isoformat())
            if s is not None and w is not None:
                return s, f"sonnig wären um diese Zeit bis {leistung(best)}", leistung(w)
        try:
            fc = (self._mgr("wetter").kern_vorhersage(1) or []) if self._mgr("wetter") is not None else []
            b = str(fc[0].get("bedingung") or "") if fc else ""
        except Exception:  # noqa: BLE001
            b = ""
        s = L.SONNIG.get(b)
        return s, "laut Wetter aus Modul 9", "sonnig" if s else "bewölkt" if s is False else "unbekannt"

    def _richtung(self, x: dict[str, Any]) -> str:
        return x["seite"] or (self._raum(x["e"]) or {}).get("richtung") or ""

    def _scheint(self, x: dict[str, Any]) -> bool:
        c, s = self.hass.config, self._richtung(x)
        return L.scheint(*L.sonne(time.time(), c.latitude, c.longitude), s, self.cfg["weg"].get(L.hauptseite(s), 0))

    def _kann_hitze(self, x: dict[str, Any]) -> str:
        """Warum dieser Rollladen beim Hitzeschutz nicht mitmacht, leer = er macht mit."""
        if not x["probe"]:
            return "Fahrprobe fehlt"
        if not x["hitze"]:
            return "ausgenommen"
        if not self._richtung(x):
            return "Seite des Hauses fehlt"
        if self.cfg["hitze"]["zu"] < 100 and not self.schattenfaehig(x):
            return "Fahrzeit fehlt"
        return ""

    # ---- Merken für den Rückblick
    def _tag_merken(self, hoch: float | None, sonnig: bool | None) -> None:
        n = dt_util.now()
        T = self.tag.setdefault(n.date().isoformat(), {"hoch": None, "sonnig": [], "raum": {}})
        ist = _z((getattr(self._mgr("wetter"), "_now", None) or {}).get("temp"))   # gemessen, nicht vorhergesagt
        if ist is not None:
            T["hoch"] = max(ist, T["hoch"] if T["hoch"] is not None else ist)
        jetzt = int(time.time())
        c = self.hass.config
        if sonnig is not False and L.sonne(jetzt, c.latitude, c.longitude)[0] > 0:
            if T["sonnig"] and jetzt - T["sonnig"][-1][1] <= 180:
                T["sonnig"][-1][1] = jetzt
            else:
                T["sonnig"].append([jetzt, jetzt])
        if n.minute < 2:
            for x in self.cfg["laeden"]:
                if (t := self._raumtemp(x)) is not None:
                    T["raum"].setdefault(x["e"], [None] * 24)[n.hour] = round(t, 1)
        for t in sorted(self.tag)[:-2]:
            self.tag.pop(t)

    def rueckblick(self, H: dict[str, Any]) -> dict[str, Any]:
        """„So wäre gestern gelaufen“ und zum Vergleich ein heißer, klarer Sommertag."""
        tag0, B = self._bogen_am(-1)
        T = self.tag.get(tag0.date().isoformat())
        X = [{"e": x["e"], "name": self._name(x, self._raum(x["e"])), "richtung": self._richtung(x)} for x in self.cfg["laeden"] if x["hitze"] and self._richtung(x)]
        out: dict[str, Any] = {"da": bool(T), "hoch": (T or {}).get("hoch"), "gestern": [], "sommer": [], "zu": H["zu"]}
        if T:
            out["gestern"] = L.rueckblick(H, [{**x, "raum": T["raum"].get(x["e"])} for x in X], B, self.cfg["weg"], T["hoch"], [[a, b + 60] for a, b in T["sonnig"]], tag0.timestamp())
        c = self.hass.config
        s0 = dt_util.start_of_local_day(tag0.date().replace(month=7, day=14))
        SB = L.bogen(s0, c.latitude, c.longitude)
        out["sommer"] = L.rueckblick(H, [{**x, "raum": None} for x in X], SB, self.cfg["weg"], 99, [[int(s0.timestamp()), int(s0.timestamp()) + 86400]], s0.timestamp())
        return out

    # ---- Plan für heute
    def _hitze_zeiten(self, x: dict[str, Any], tag: int) -> list[list[int]]:
        """Wann dieses Fenster an dem Tag Sonne hat, ohne Stunden, für die Wolken angesagt sind."""
        _, B = self._bogen_am(tag)
        s = self._richtung(x)
        I = L.zeiten(B, s, self.cfg["weg"].get(L.hauptseite(s), 0))
        try:
            fc = (self._mgr("wetter").kern_vorhersage(48) or []) if self._mgr("wetter") is not None else []
        except Exception:  # noqa: BLE001
            fc = []
        grau = []
        for h in fc:
            z = dt_util.parse_datetime(str(h.get("t")))
            if z and L.SONNIG.get(str(h.get("bedingung") or "")) is False:
                grau.append([int(z.timestamp()), int(z.timestamp()) + 3600])
        for a, b in L.verbinden(grau, 60):
            I = [y for p, q in I for y in ([[p, min(q, a)], [max(p, b), q]] if a < q and b > p else [[p, q]]) if y[1] - y[0] >= 900]
        return L.verbinden(I, self.cfg["hitze"]["weg"] * 60)

    def _heiss(self, tag: int = 0) -> bool:
        H = self.cfg["hitze"]
        if H["stufe"] == "aus":
            return False
        if tag == 0:
            t = self._hoch()
            return t is not None and t >= H["ab"] - (1 if self.hitze else 0)
        try:
            morgen = dt_util.now().date() + timedelta(days=1)
            W = [_z(h.get("temp")) for h in (self._mgr("wetter").kern_vorhersage(48) or []) if (z := dt_util.parse_datetime(str(h.get("t")))) and dt_util.as_local(z).date() == morgen]
        except Exception:  # noqa: BLE001
            return False
        return max((t for t in W if t is not None), default=-99) >= H["ab"]

    def _mit_hitze(self, x: dict[str, Any], F: list[list[Any]], tag: int) -> list[list[Any]]:
        """Fahrten dieses Rollladens an dem Tag, mit Hitzeschutz und der Angabe, ob wirklich gefahren wird."""
        echt = self.cfg["zeiten"]["stufe"] == "steuern"
        if self.cfg["zeiten"]["stufe"] == "aus":
            F = []
        if not self._heiss(tag) or self._kann_hitze(x):
            return [[*f[:3], echt] for f in F]
        return L.hitze_plan(self.cfg["hitze"], F, self._hitze_zeiten(x, tag), echt)

    # ---- Entscheiden, jede Minute
    def _will_schatten(self, x: dict[str, Any], heiss: bool, sonnig: bool | None) -> bool:
        if not heiss or sonnig is False or self._kann_hitze(x) or not self._scheint(x):
            return False
        t = self._raumtemp(x)
        return t is None or t >= self.cfg["hitze"]["raum"] - (0.5 if x["e"] in self.hitze else 0)

    async def _sonne_takt(self, sturm: bool, frost: bool) -> None:
        self._pv_merken()
        hoch = self._hoch()
        sonnig, quelle, wert = self._sonnig()
        self._tag_merken(hoch, sonnig)
        if self.rauch_seit and not self._rauch_an():
            self.rauch_seit = 0.0
        H, jetzt = self.cfg["hitze"], time.time()
        if H["stufe"] == "aus":
            self.hitze.clear()
        elif not sturm and not self.rauch_seit:                   # bei Sturm nie auf halbe Höhe
            await self._hitze_takt(hoch, sonnig, quelle, wert, frost, jetzt)
        await self._waerme_takt(hoch, sonnig, sturm, frost)

    async def _hitze_takt(self, hoch: float | None, sonnig: bool | None, quelle: str, wert: str, frost: bool, jetzt: float) -> None:
        H = self.cfg["hitze"]
        echt, heiss = H["stufe"] == "steuern", self._heiss()
        zu: list[tuple[dict[str, Any], int | None]] = []
        auf: dict[tuple[int, str], list[tuple[dict[str, Any], int | None]]] = {}
        nein: dict[str, list[str]] = {}
        da = {x["e"] for x in self.cfg["laeden"]}
        for e in [e for e in self.hitze if e not in da]:
            self.hitze.pop(e)
        for x in self.cfg["laeden"]:
            e, z = x["e"], self.ist(x)
            if e in self.fahrt or z is None:
                continue
            an, scheint, will = self.hitze.get(e), self._scheint(x), self._will_schatten(x, heiss, sonnig)
            if self.hand.get(e, 0) > jetzt:
                self.hitze.pop(e, None)
                continue
            if not scheint:
                self.gesperrt.pop(e, None)
            if an:
                if an["echt"] != echt:                            # Stufe gewechselt
                    self.hitze.pop(e)
                    continue
                if echt and abs(z - H["zu"]) > 15 and z > an["vor"] + 3 and jetzt - an["seit"] > 180 and z >= 95:
                    self.hitze.pop(e)                             # inzwischen ganz zu (abends)
                    continue
                if will:
                    an["zuletzt"] = jetzt
                elif not scheint or jetzt - an["zuletzt"] >= H["weg"] * 60:
                    auf.setdefault((an["vor"], "Sonne ist vorbeigezogen" if not scheint else f"seit {H['weg']} Minuten keine Sonne" if sonnig is False else "nicht mehr zu warm"), []).append((x, z))
                continue
            if not will or z >= H["zu"] - 3 or e in self.gesperrt:
                continue
            h = self._hindernis(x, z, H["zu"], frost) or (("genug Fahrten für heute", "zahl", False) if self.zahl["n"].get(e, 0) >= 4 else None)   # Öffnen und der Abend brauchen noch Reserve
            if h is None and self._tuer_ohne(x):
                h = ("Tür ohne eigenen Kontakt", "ohne", False)
            if h:
                if h[1] != "fenster":                             # ein offenes Fenster darf später zugehen, der Rest gilt für diese Sonnenzeit
                    self.gesperrt[e] = h[1]
                if self._hitze_gesagt.get(e) != (dt_util.now().date(), h[1]):
                    self._hitze_gesagt[e] = (dt_util.now().date(), h[1])
                    nein.setdefault(h[0], []).append(self._name(x, self._raum(e)))
                continue
            zu.append((x, z))
        for text, N in nein.items():
            wer = N[0] if len(N) == 1 else f"{len(N)} Rollläden"
            protokoll(self.hass, "rb", "bleibt", f"{wer} {'bleibt' if len(N) == 1 else 'bleiben'} oben", text, g="hitze_nein:" + ",".join(sorted(N)), frage="Warum kein Hitzeschutz?",
                      satz=f"{', '.join(N)}: Jetzt wäre Hitzeschutz dran gewesen. " + {"Tür ist offen": "Du könntest dich sonst aussperren. Für diese Sonnenzeit bleibt er oben.", "Fenster ist offen": "Sobald es zu ist, holt Modul 6 es nach.",
                                                                                   "Tür ohne eigenen Kontakt": "Ohne Kontakt schließt eine Tür nicht von selbst."}.get(text, ""),
                      gruende=[grund("Frei zum Fahren", "nichts spricht dagegen", text, False)])
        if zu:
            ok = await self._los([(x, H["zu"]) for x, _ in zu], echt, "auto")
            G = [(x, z) for x, z in zu if x["e"] in ok]
            for x, z in G:
                self.hitze[x["e"]] = {"seit": jetzt, "vor": z, "echt": echt, "zuletzt": jetzt}
            self._schreib_hitze(G, hoch, quelle, wert, echt)
        for (vor, warum), G in auf.items():
            ok = await self._los([(x, vor) for x, _ in G], echt, "auto")
            G = [(x, z) for x, z in G if x["e"] in ok]
            seit = {x["e"]: self.hitze.pop(x["e"], {}).get("seit") for x, _ in G}
            self._schreib_auf(G, vor, warum, seit, echt)
        if zu or auf or nein:
            self._speichern()

    async def _los(self, F: list[tuple[dict[str, Any], int]], echt: bool, art: str) -> set[str]:
        from .beschattung import VERSATZ_S  # noqa: PLC0415

        ok = set()
        for x, ziel in F:
            if echt:
                try:
                    await self._starte(x, ziel, art=art)
                except Exception:  # noqa: BLE001 - ein Antrieb darf die anderen nicht aufhalten
                    _LOGGER.warning("Beschattung: %s nicht gefahren", x["e"], exc_info=True)
                    self.fehler[x["e"]] = "Der Antrieb hat den Befehl abgelehnt."
                    self.gesperrt[x["e"]] = "fehler"
                    self.hitze.pop(x["e"], None)
                    continue
                self.zahl["n"][x["e"]] = self.zahl["n"].get(x["e"], 0) + 1
                await asyncio.sleep(VERSATZ_S)
            ok.add(x["e"])
        return ok

    # ---- Begründen
    def _wer(self, X: list[dict[str, Any]]) -> tuple[str, list[str]]:
        """„Süden“, wenn alle auf einer Seite liegen, sonst Name oder Anzahl."""
        N = [self._name(x, self._raum(x["e"])) for x in X]
        S = {L.hauptseite(self._richtung(x)) for x in X}
        return (N[0] if len(N) == 1 else SEITEN[S.copy().pop()] if len(S) == 1 and "" not in S else f"{len(N)} Rollläden"), N

    def _hitze_gruende(self, X: list[dict[str, Any]], hoch: float | None, quelle: str, wert: str) -> list[dict[str, Any]]:
        H, c = self.cfg["hitze"], self.hass.config
        h = L.sonne(time.time(), c.latitude, c.longitude)[0]
        T = [t for x in X if (t := self._raumtemp(x)) is not None]
        k = sum(len(self._kontakte(x, self._raum(x["e"]))) for x in X)
        return [grund("Sonne am Fenster", f"{round(h)}° hoch", "ja"), grund("Tageshöchstwert", f"ab {H['ab']} °C", grad(hoch) if hoch is not None else "–"),
                grund("Raum ist warm genug", f"ab {grad(H['raum'])}" if T else "", grad(min(T)) if T else "kein Fühler"), grund("Sonne kommt durch", quelle, wert),
                grund("Kein Fenster offen", f"{k} {'Kontakt' if k == 1 else 'Kontakte'} geprüft" if k else "", "zu" if k else "kein Kontakt")]

    def _schreib_hitze(self, G: list[tuple[dict[str, Any], int | None]], hoch: float | None, quelle: str, wert: str, echt: bool) -> None:
        if not G:
            return
        X, H = [x for x, _ in G], self.cfg["hitze"]
        wer, N = self._wer(X)
        w = "ganz zu" if H["zu"] >= 97 else f"zu {H['zu']} %"
        protokoll(self.hass, "rb", "hitze" if echt else "hitze_zeigen", f"{wer} {w}" if echt else f"Hätte {wer} {w} geschlossen", "Hitzeschutz" + (f", {len(N)} Rollläden" if len(N) > 1 else ""),
                  g="zeit:" + ",".join(sorted(x["e"] for x in X)), frage="Warum ist es dunkler?" if echt else "Was wäre passiert?",
                  satz=f"Modul 6 {'hat' if echt else 'hätte'} {', '.join(N)} {w} geschlossen, damit die Hitze draußen bleibt." + ("" if echt else " Die Regel steht auf „zeigen“, gefahren wurde nichts."),
                  gruende=self._hitze_gruende(X, hoch, quelle, wert), rueck=f"Öffnet wieder. Die Automatik ruht für {'diesen Rollladen' if len(N) == 1 else 'diese Rollläden'} bis zum nächsten Morgen." if echt else "",
                  daten={"vor": {x["e"]: z for x, z in G}, "ziel": H["zu"]} if echt else {})

    def _schreib_auf(self, G: list[tuple[dict[str, Any], int | None]], vor: int, warum: str, seit: dict[str, Any], echt: bool) -> None:
        if not G:
            return
        wer, N = self._wer([x for x, _ in G])
        ab = min((s for s in seit.values() if s), default=None)
        wort = "geöffnet" if vor <= 3 else f"wieder auf {vor} %"
        protokoll(self.hass, "rb", "sonneweg" if echt else "sonneweg_zeigen", f"{wer} {wort}" if echt else f"Hätte {wer} {wort}", warum, g="zeit:" + ",".join(sorted(x["e"] for x, _ in G)), frage="Warum wurde geöffnet?" if echt else "Was wäre passiert?",
                  satz=f"Der Hitzeschutz ist vorbei: {warum}. {', '.join(N)}" + (f", beschattet seit {uhr(ab)} Uhr." if ab else "."), gruende=[grund("Sonne am Fenster", "weg", "nein")],
                  rueck=f"Schließt wieder. Die Automatik ruht für {'diesen Rollladen' if len(N) == 1 else 'diese Rollläden'} bis zum nächsten Morgen." if echt else "", daten={"vor": {x["e"]: z for x, z in G}, "ziel": 0} if echt else {})

    # ---- Sonnenwärme
    def _waerme_an(self, x: dict[str, Any], hoch: float | None, sonnig: bool | None) -> bool:
        """Kalter Tag, und die Sonne scheint gerade in dieses Fenster."""
        W = self.cfg["waerme"]
        return W["stufe"] != "aus" and hoch is not None and hoch < W["unter"] and sonnig is True and self._scheint(x)

    async def _waerme_takt(self, hoch: float | None, sonnig: bool | None, sturm: bool, frost: bool) -> None:
        """Ein Rollladen, der tagsüber noch zu ist, geht bei Sonne auf – nie vor der Uhrzeit fürs Öffnen."""
        W = self.cfg["waerme"]
        if W["stufe"] == "aus" or sturm or frost or self.rauch_seit:
            return
        jetzt, tag0 = time.time(), self._bogen_am(0)[0]
        A = self.cfg["zeiten"]["auf"]
        frueh, aus = L.um_uhr(tag0, A["we" if self._frei(tag0) else "wk"]), {y["e"]: y for y in self.cfg["zeiten"]["aus"]}
        P, G = self._plan(0), []
        for x in self.cfg["laeden"]:
            e, z = x["e"], self.ist(x)
            y = aus.get(e)
            ab = next((f[0] for f in P.get(e, []) if f[1]), None) if self.cfg["zeiten"]["stufe"] != "aus" else None
            start = L.um_uhr(tag0, y["aufz"]) if y and y["auf"] == "zeit" else frueh
            if (y and y["auf"] == "nie") or (A["art"] == "nie" and not (y and y["auf"] == "zeit")):
                continue
            if not x["probe"] or z is None or z < 50 or e in self.fahrt or self.hand.get(e, 0) > jetzt or jetzt < start or (ab and jetzt > ab - 3600) or not self._waerme_an(x, hoch, sonnig):
                continue
            if self._waerme_gesagt.get(e) == tag0.date() or self.zahl["n"].get(e, 0) >= 4:
                continue
            self._waerme_gesagt[e] = tag0.date()
            G.append((x, z))
        if not G:
            return
        echt = W["stufe"] == "steuern"
        ok = await self._los([(x, 0) for x, _ in G], echt, "auto")
        G = [(x, z) for x, z in G if x["e"] in ok]
        if G:
            wer, N = self._wer([x for x, _ in G])
            protokoll(self.hass, "rb", "waerme" if echt else "waerme_zeigen", f"{wer} geöffnet" if echt else f"Hätte {wer} geöffnet", "Sonne wärmt mit", g="zeit:" + ",".join(sorted(x["e"] for x, _ in G)),
                      frage="Warum wurde geöffnet?" if echt else "Was wäre passiert?", satz=f"Es ist ein kalter, sonniger Tag. Die Sonne wärmt mit: {', '.join(N)}." + ("" if echt else " Die Regel steht auf „zeigen“, gefahren wurde nichts."),
                      gruende=[grund("Tageshöchstwert", f"unter {W['unter']} °C", grad(hoch or 0)), grund("Sonne am Fenster", "scheint gerade darauf", "ja")],
                      rueck="Schließt wieder. Die Automatik ruht bis zum nächsten Morgen." if echt else "", daten={"vor": {x["e"]: z for x, z in G}, "ziel": 0} if echt else {})
            self._speichern()

    # ---- Fluchtweg (Modul 11)
    def _rauch_an(self) -> bool:
        s = self._mgr("sicherheit")
        try:
            return bool(s is not None and s.active() and any(d["alarm"] and d["k"] in RAUCH for d in s.detectors()))
        except Exception:  # noqa: BLE001
            return False

    @callback
    def _bei_alarm(self, ev: Event) -> None:
        if ev.data.get("art") == "alarm" and ev.data.get("art_melder") in RAUCH and self.cfg["rauch"] and self.aktiv():
            self.hass.async_create_task(self.fluchtweg(str(ev.data.get("name") or "")))

    async def fluchtweg(self, melder: str = "") -> None:
        """Alle geprüften Rollläden hoch, ohne Rücksicht auf Frost, Sturm, Hand und Zahl der Fahrten."""
        self.rauch_seit = time.time()
        X, nicht = [], []
        bis = L.naechster_morgen(dt_util.now()).timestamp()
        for x in self.cfg["laeden"]:
            if not x["probe"]:
                continue
            self.hitze.pop(x["e"], None)
            self.hand[x["e"]], self.weil[x["e"]] = bis, "Rauchalarm"   # danach fährt bis zum Morgen nichts mehr herunter
            z = self.ist(x)
            if z is not None and z <= 3 and x["e"] not in self.fahrt:
                continue
            try:
                await self._starte(x, 0, art="rauch")
                X.append(x)
            except Exception:  # noqa: BLE001 - die anderen müssen trotzdem hoch
                _LOGGER.warning("Beschattung: %s bei Rauchalarm nicht gefahren", x["e"], exc_info=True)
                nicht.append(self._name(x))
        N = [self._name(x, self._raum(x["e"])) for x in X]
        protokoll(self.hass, "rb", "schutz", f"Rauchalarm: {len(N)} {'Rollladen' if len(N) == 1 else 'Rollläden'} geöffnet" if N else "Rauchalarm: alle Rollläden sind oben", "als Fluchtweg", g="rauch", frage="Warum sind die Rollläden oben?",
                  satz=f"Modul 11 meldet Alarm{f' ({melder})' if melder else ''}. " + (f"Als Fluchtweg geöffnet: {', '.join(N)}." if N else "Es war schon alles offen.") + (f" Nicht gefahren: {', '.join(nicht)}." if nicht else ""),
                  gruende=[grund("Rauchalarm", "", melder or "aktiv")])
        self._speichern()
        self._melden()

    # ---- Umzug aus Modul 9
    def _wx_liste(self) -> tuple[list[str], bool]:
        v = (getattr(self._mgr("wetter"), "cfg", None) or {}).get("vor") or {}
        return list(v.get("heat_covers") or []), bool(v.get("heat_auto"))

    def umzug_stand(self) -> dict[str, Any] | None:
        """Fährt Modul 9 noch Rollläden bei Hitze? Dann bietet Modul 6 den Umzug an."""
        E, auto = self._wx_liste()
        if not E:
            return None
        da = {x["e"]: x for x in self.cfg["laeden"]}
        return {"n": len(E), "auto": auto, "fehlt": len([e for e in E if e not in da or not da[e]["probe"]]), "nein": self.cfg["umzug"] == "nein",
                "namen": [self._name(da[e]) if e in da else str((s.attributes.get("friendly_name") if (s := self.hass.states.get(e)) else "") or e) for e in E]}

    async def umzug(self, antwort: str) -> dict[str, Any]:
        w = self._mgr("wetter")
        E, auto = self._wx_liste()
        if antwort == "nein":
            self.cfg["umzug"] = "nein"
            return {"fertig": False}
        if antwort == "zurueck":
            alt = self.cfg["umzug_alt"]
            if w is None or self.cfg["umzug"] != "ja" or not alt["liste"]:
                raise ValueError("Es gibt nichts zurückzugeben.")
            await w.async_set({"vor": {**w.cfg["vor"], "heat_covers": alt["liste"], "heat_auto": alt["auto"]}})
            self.cfg |= {"umzug": "nein", "hitze": {**self.cfg["hitze"], "stufe": "aus"}}
            self.hitze.clear()
            return {"fertig": True}
        if w is None or not E:
            raise ValueError("In Modul 9 ist kein Rollladen für Hitze gewählt.")
        da = {x["e"]: x for x in self.cfg["laeden"]}
        neu = []
        for e in E:
            if e not in da:
                st = self.hass.states.get(e)
                n = str(st.attributes.get("friendly_name") or "") if st else ""
                if st is None or L.ist_tor(st.attributes.get("device_class"), e, n) or L.ist_markise(st.attributes.get("device_class"), e, n):
                    raise ValueError(f"{n or e} lässt sich in Modul 6 nicht fahren. Nimm ihn in Modul 9 aus der Liste.")
                neu.append(L.laden_sauber({"e": e, "tuer": L.ist_tuer(n, e)}))
        if neu:
            self.cfg = L.sauber({**self.cfg, "laeden": [*self.cfg["laeden"], *neu]})
            self._neu_beginnen(*(x["e"] for x in neu))
        if any(not x["probe"] for x in self.cfg["laeden"] if x["e"] in E):
            return {"fertig": False, "probe": True}               # bis dahin fährt weiter Modul 9
        await w.async_set({"vor": {**w.cfg["vor"], "heat_covers": [], "heat_auto": False}})
        self.cfg |= {"umzug": "ja", "umzug_alt": {"liste": E, "auto": auto}}
        for x in self.cfg["laeden"]:
            if x["e"] in E:
                x["hitze"] = True
        if self.cfg["hitze"]["stufe"] == "aus":
            self.cfg["hitze"] = {**self.cfg["hitze"], "stufe": "steuern" if auto else "zeigen"}
        return {"fertig": True}

    # ---- Aufträge anderer Module (Modul 9: Aktionen bei Warnung)
    def kennt(self, e: str) -> bool:
        return self.aktiv() and any(x["e"] == e and x["probe"] for x in self.cfg["laeden"])

    def tuer_offen(self, e: str) -> str:
        """Name der offenen Tür oder des offenen Fensters, leer = frei."""
        x = self._x(e)
        for k in self._kontakte(x, self._raum(e)):
            st = self.hass.states.get(k)
            if st is not None and st.state == "on":
                return str(st.attributes.get("friendly_name") or k)
        return ""

    async def auftrag(self, e: str, runter: bool, warum: str) -> bool:
        """Fahrt für ein anderes Modul: mit Ankunftsprüfung und Protokoll. Danach ruht die Automatik, bis das Modul wieder öffnet."""
        x = self._x(e)
        n = self._name(x, self._raum(e))
        if runter and (k := self.tuer_offen(e)):
            protokoll(self.hass, "rb", "bleibt", f"{n} bleibt oben", f"{k} ist offen", g=f"auftrag:{e}", frage="Warum bleibt er oben?", satz=f"Modul 9 wollte {n} schließen ({warum}). {k} ist offen.")
            return False
        try:
            await self._starte(x, 100 if runter else 0, art="auto")
        except Exception:  # noqa: BLE001
            _LOGGER.warning("Beschattung: Auftrag für %s nicht gefahren", e, exc_info=True)
            return False
        self.hitze.pop(e, None)
        if runter:
            self.hand[e], self.weil[e] = L.naechster_morgen(dt_util.now()).timestamp(), "Warnung aus Modul 9"
        else:
            self.hand.pop(e, None)
        protokoll(self.hass, "rb", "auftrag", f"{n} {'geschlossen' if runter else 'geöffnet'}", warum, g=f"auftrag:{e}", frage=f"Warum wurde {'geschlossen' if runter else 'geöffnet'}?", satz=f"Modul 9 hat {n} {'geschlossen' if runter else 'wieder geöffnet'}: {warum}.")
        return True

    # ---- Kern und Stand
    def kern_sonne(self, rid: str = "") -> dict[str, bool] | bool | None:
        """Scheint die Sonne gerade in diesen Raum? Ohne Raum: alle Räume mit Rollladen."""
        if not self.aktiv():
            return None
        s = self._sonnig()[0]
        R: dict[str, bool] = {}
        for x in self.cfg["laeden"]:
            if r := self._raum(x["e"]):
                R[r["id"]] = R.get(r["id"], False) or (self._scheint(x) and s is not False and (self.ist(x) or 0) < 50)
        return R.get(rid, False) if rid else R

    def _sonne_stand(self) -> dict[str, Any]:
        s, quelle, wert = self._sonnig()
        sf = self._mgr("sicherheit")
        n = len([t for t in self.pvtage if t != dt_util.now().date().isoformat()])
        return {"hoch": self._hoch(), "sonnig": s, "quelle": quelle, "wert": wert, "lernt": max(0, L.PV_AB - n) if self._pv_watt() is not None else None,
                "aktiv": len(self.hitze), "umzug": self.umzug_stand(), "umgezogen": self.cfg["umzug"] == "ja", "sicherheit": bool(sf is not None and sf.active()), "rauch": bool(self.rauch_seit)}
