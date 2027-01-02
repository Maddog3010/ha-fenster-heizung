"""Modul 6, Teil 2: morgens öffnen, abends schließen – entscheiden, begründen, zurücknehmen. Gehört zu BeschattungManager (beschattung.py).

- Drei Stufen: aus, zeigen (schreibt nur auf, was es getan hätte), steuern (fährt).
- Wer von Hand fährt, hat recht: Der Rollladen ruht dann bis zum nächsten Morgen (oder bis zur nächsten Uhrzeit, einstellbar).
- Eine offene Tür schließt nie von selbst, auch nicht später: Jemand könnte draußen stehen und sie hinter sich zugezogen haben.
- Eine Tür ohne eigenen Kontakt schließt nie von selbst.
- Nach einem Neustart zählt nur die letzte versäumte Fahrt, und nur, wenn sie höchstens zwei Stunden her ist.
"""
from __future__ import annotations

import asyncio
import logging
import time
from datetime import timedelta
from typing import Any

from homeassistant.util import dt as dt_util

from . import beschattung_logic as L
from .kern.protokoll import Geaendert, NichtMoeglich, protokoll, uhr
from .kern.protokoll_logic import grund

_LOGGER = logging.getLogger(__name__)
NACHHOLEN_S = 2 * 3600
AM_TAG = 6                       # Fahrten von selbst je Rollladen und Tag; Sturm zählt nicht mit
OHNE_KONTAKT = "Ohne eigenen Kontakt schließt eine Tür nicht von selbst."


def viele(n: int) -> str:
    return "1 Rollladen" if n == 1 else f"{n} Rollläden"


class ZeitenTeil:
    """Erwartet vom Manager: hass, cfg, fahrt, ist(), _name(), _raum(), _kontakte(), _offen(), _starte(), _speichern(), _melden(), _nachricht()."""

    def _zeiten_start(self, d: dict[str, Any]) -> None:
        zahlen = lambda k: {e: float(v) for e, v in (d.get(k) or {}).items() if isinstance(v, (int, float))} if isinstance(d.get(k), dict) else {}  # noqa: E731
        self.hand: dict[str, float] = zahlen("hand")             # Antrieb → ruht bis
        self.hand_ab: dict[str, float] = zahlen("hand_ab")       # Antrieb → zuletzt von Hand gefahren
        w = d.get("weil")
        self.weil: dict[str, str] = {e: v for e, v in w.items() if isinstance(v, str)} if isinstance(w, dict) else {}   # Antrieb → warum er ruht
        self.erledigt: dict[str, float] = zahlen("erledigt")     # Antrieb → bis zu diesem Zeitpunkt ist alles entschieden
        v = d.get("verlauf")
        self.verlauf: dict[str, list[list[Any]]] = {e: [x for x in V if isinstance(x, list) and len(x) == 3] for e, V in v.items() if isinstance(V, list)} if isinstance(v, dict) else {}
        self.sperr: dict[str, dict[str, Any]] = {}               # Antrieb → {"t" Fahrt, "von", "bis", "text", "wartet"}
        z = d.get("zahl")
        self.zahl: dict[str, Any] = z if isinstance(z, dict) and isinstance(z.get("n"), dict) else {"tag": "", "n": {}}
        self._ruhte: dict[str, int] = {}                         # Antrieb → letzte Stellung in Ruhe
        self._war_aus = False
        self._plan_heute: Any = None
        self._urlaub_gesagt: Any = None
        self._mondtag: tuple[str, list[list[float]]] = "", []
        self._tage: dict[str, list[list[float]]] = {}

    def _zeiten_daten(self) -> dict[str, Any]:
        return {"hand": self.hand, "hand_ab": self.hand_ab, "weil": self.weil, "erledigt": self.erledigt, "verlauf": self.verlauf, "zahl": self.zahl}

    # ---- Plan
    def _bogen_am(self, tag: int = 0) -> tuple[Any, list[list[float]]]:
        """(Beginn des Tages, Sonnenbahn) für gestern (-1), heute (0), morgen (1)."""
        c, tag0 = self.hass.config, dt_util.start_of_local_day(dt_util.now().date() + timedelta(days=tag))
        k = f"{tag0.isoformat()}|{c.latitude}|{c.longitude}"
        if k not in self._tage:
            while len(self._tage) > 4:
                self._tage.pop(next(iter(self._tage)))
            self._tage[k] = L.bogen(tag0, c.latitude, c.longitude)
        return tag0, self._tage[k]

    def _mond(self) -> dict[str, Any]:
        """Mondbahn um heute herum für das Haus in 3D. Je Tag und Ort einmal gerechnet."""
        c, tag0 = self.hass.config, self._bogen_am(0)[0]
        k = f"{tag0.isoformat()}|{c.latitude}|{c.longitude}"
        if self._mondtag[0] != k:
            self._mondtag = k, L.mondbahn(tag0, c.latitude, c.longitude)
        return {"bahn": self._mondtag[1], "breite": round(c.latitude, 1)}

    def _frei(self, tag0: Any) -> bool:
        return tag0.weekday() >= 5 or bool(L.feiertag(tag0.date(), self.cfg["land"]))

    def _plan(self, tag: int = 0, Z: dict[str, Any] | None = None) -> dict[str, list[list[Any]]]:
        tag0, B = self._bogen_am(tag)
        P = L.tagesplan(Z or self.cfg["zeiten"], [x["e"] for x in self.cfg["laeden"]], tag0, B, self._frei(tag0))
        if Z is None and self.cfg["urlaub"]["stufe"] == "steuern" and self.urlaub_an():
            P = {e: L.unregelmaessig(F, e, tag0.date()) for e, F in P.items()}
        return P

    def urlaub_an(self) -> bool:
        p = self._mgr("presence")
        try:
            return p is not None and p.effective() == "vacation"
        except Exception:  # noqa: BLE001 - ohne Anwesenheit eben kein Urlaub
            return False

    def zst(self) -> str:
        """Stufe für morgens und abends. Im Urlaub fährt die Urlaubsregel, auch wenn die Zeiten sonst aus sind."""
        return "steuern" if self.cfg["urlaub"]["stufe"] == "steuern" and self.urlaub_an() else self.cfg["zeiten"]["stufe"]

    def _urlaub_zeigen(self) -> None:
        """Stufe „zeigen“: einmal am Tag aufschreiben, wann heute gefahren würde."""
        tag0 = self._bogen_am(0)[0]
        if self.cfg["urlaub"]["stufe"] != "zeigen" or not self.urlaub_an() or self._urlaub_gesagt == tag0.date():
            return
        self._urlaub_gesagt = tag0.date()
        P = self._plan(0)
        Z = [f"{self._name(x, self._raum(x['e']))} {' und '.join(uhr(f[0]) for f in L.unregelmaessig(P[x['e']], x['e'], tag0.date()))}" for x in self.cfg["laeden"] if P.get(x["e"])]
        if Z:
            protokoll(self.hass, "rb", "urlaub_zeigen", "Hätte heute unregelmäßig gefahren", "Urlaub", g="urlaub", frage="Was wäre passiert?", satz=f"So wären die Rollläden heute gefahren: {', '.join(Z)}.")

    def _tuer_ohne(self, x: dict[str, Any]) -> bool:
        """Tür, deren Kontakt nicht sicher bekannt ist. Ein Fensterkontakt aus demselben Raum zählt nicht."""
        if not x["tuer"] or (x["kontakt"] and x["kontakt"] != "-"):
            return False
        if x["kontakt"] == "-":
            return True
        for k in self._kontakte(x, self._raum(x["e"])):
            st = self.hass.states.get(k)
            if L.ist_tuer(k, str(st.attributes.get("friendly_name") or "") if st else "") or (st and st.attributes.get("device_class") == "door"):
                return False
        return True

    def _kommt(self, x: dict[str, Any], plan: dict[str, list[list[Any]]], ab: float) -> list[list[Any]]:
        """Was für diesen Rollladen noch ansteht, ohne Ruhezeiten nach der Hand und ohne unsichere Türen."""
        if not x["probe"] or (self.zst() == "aus" and self.cfg["hitze"]["stufe"] == "aus"):
            return []
        F, tag = plan.get(x["e"], []), 0 if plan is self._plan_heute else 1
        if self._tuer_ohne(x):                                   # schließt nie, also gibt es auch keinen Schatten
            F = [[*f[:3], self.zst() == "steuern"] for f in F if not f[1]] if self.zst() != "aus" else []
        else:
            F = self._mit_hitze(x, F, tag)
        F = [f for f in F if f[0] > ab and f[0] >= self.hand.get(x["e"], 0)]
        return F[1:] if tag == 0 and F and F[0][2] == "sonneweg" and x["e"] not in self.hitze else F   # nichts zu öffnen, was gerade nicht im Schatten steht

    def plan_gruppen(self, tag: int = 0, Z: dict[str, Any] | None = None) -> list[dict[str, Any]]:
        P = self._plan(tag, Z)
        if tag == 0:
            self._plan_heute = P
        if Z is None:
            E = [(self._name(x, self._raum(x["e"])), *f) for x in self.cfg["laeden"] for f in self._kommt(x, P, time.time() if tag == 0 else 0)]
        else:                                                    # Vorschau beim Einstellen: ohne Rücksicht auf Stufe und Ruhe
            E = [(self._name(x, self._raum(x["e"])), *f) for x in self.cfg["laeden"] for f in P.get(x["e"], []) if not (f[1] and self._tuer_ohne(x))]
        return L.gruppen(E)

    def vorschau(self, Z: Any) -> dict[str, Any]:
        """„So sieht morgen aus“ für das Einstellungen-Blatt."""
        tag0, B = self._bogen_am(1)
        hell, dunkel = L.daemmerung(B)
        return {"morgen": self.plan_gruppen(1, L.zeiten_sauber(Z, {x["e"] for x in self.cfg["laeden"]})), "hell": hell, "dunkel": dunkel, "feiertag": L.feiertag(tag0.date(), self.cfg["land"]),
                "ohne": [self._name(x, self._raum(x["e"])) for x in self.cfg["laeden"] if self._tuer_ohne(x)]}

    def kern_plan(self, tag: int = 0) -> list[dict[str, Any]] | None:
        """Für den Tagesplan auf „Heute“: nur, was wirklich gefahren wird."""
        return [g for g in self.plan_gruppen(1 if tag == 1 else 0) if g["echt"]] if self.aktiv() and "steuern" in (self.zst(), self.cfg["hitze"]["stufe"]) else None

    # ---- Hand, Verlauf
    def _neu_beginnen(self, *E: str) -> None:
        """Ab jetzt gilt der Plan: Was vorher lag, wird nicht nachgeholt."""
        for e in E or [x["e"] for x in self.cfg["laeden"]]:
            self.erledigt[e] = time.time()
            self.sperr.pop(e, None)

    def _von_hand(self, e: str) -> None:
        jetzt = time.time()
        bis = L.naechster_morgen(dt_util.now()).timestamp()
        if self.cfg["pause"] == "naechste":
            bis = min([bis, *(f[0] for f in self._plan().get(e, []) if f[0] > jetzt)])
        self.hand[e], self.hand_ab[e], self.weil[e] = bis, jetzt, "von Hand"
        self.sperr.pop(e, None)
        self.hitze.pop(e, None)

    def _merke(self, e: str, art: str) -> bool:
        """Neue Stellung in Ruhe festhalten. True, wenn sie sich wirklich geändert hat."""
        try:
            z = self.ist(self._x(e))
        except ValueError:
            return False
        war = self._ruhte.get(e)
        if z is None or (war is not None and abs(z - war) <= 3):
            return False
        self._ruhte[e] = z
        V = self.verlauf.setdefault(e, [])
        if art == "hand" and V and V[-1][2] == "hand" and time.time() - V[-1][0] < 60:
            V[-1][1] = z                                         # Zwischenschritte derselben Fahrt
        else:
            V.append([int(time.time()), z, art if war is not None else "start"])
        del V[:-40]
        self._speichern()
        return war is not None

    def _tageswechsel(self) -> None:
        """Verlauf auf heute kürzen; die letzte Stellung von gestern gilt ab Mitternacht weiter."""
        t0 = int(dt_util.start_of_local_day().timestamp())
        da = {x["e"] for x in self.cfg["laeden"]}
        for e in list(self.verlauf):
            V = self.verlauf[e]
            alt = [x for x in V if x[0] < t0]
            if e not in da:
                self.verlauf.pop(e)
            elif alt:
                self.verlauf[e] = [[t0, alt[-1][1], alt[-1][2]], *(x for x in V if x[0] >= t0)]
        tag = dt_util.now().date().isoformat()
        if self.zahl["tag"] != tag:
            self.zahl = {"tag": tag, "n": {}}
        for d in (self.hand, self.hand_ab, self.weil, self.erledigt, self.sperr):
            for e in [e for e in d if e not in da]:
                d.pop(e)
        for e in [e for e, t in self.hand.items() if t <= time.time()]:
            self.hand.pop(e)

    def _takt_beginn(self) -> None:
        self._tageswechsel()
        for x in self.cfg["laeden"]:
            if x["e"] not in self._ruhte:
                self._merke(x["e"], "start")

    # ---- Entscheiden, jede Minute
    def _hindernis(self, x: dict[str, Any], ist: int | None, ziel: int, frost: bool) -> tuple[str, str, bool] | None:
        """(Grund kurz, Schlüssel, später noch einmal versuchen?) oder None = frei."""
        if ziel:
            offen = self._offen(self._kontakte(x, self._raum(x["e"])))
            if x["tuer"] and offen is not False:
                return ("Tür ist offen", "tuer", False) if offen else ("Kontakt antwortet nicht", "kontakt", False)
            if offen:
                return "Fenster ist offen", "fenster", True
        if ist is None:
            return "Antrieb ist nicht erreichbar", "weg", True
        if L.friert(x, frost):
            return "kalt und nass", "frost", True
        if ziel and x["e"] in self._windig:
            return "zu windig für diesen Behang", "wind", True
        if ziel and self.zahl["n"].get(x["e"], 0) >= AM_TAG:
            return f"heute schon {AM_TAG}-mal gefahren", "zahl", False
        return None

    async def _zeiten_takt(self, frost: bool, sturm: bool = False) -> None:
        self._urlaub_zeigen()
        stufe, jetzt = self.zst(), time.time()
        if stufe == "aus":
            self._neu_beginnen()
            return
        P = [self._plan(-1), self._plan(0)]
        hoch, sonnig, heiss = self._hoch(), self._sonnig()[0], self._heiss()
        schatten = []
        tun: dict[tuple[int, str], list[tuple[dict[str, Any], int, int | None]]] = {}
        zu: dict[tuple[str, int], list[str]] = {}
        for x in self.cfg["laeden"]:
            e = x["e"]
            faellig = [f for p in P for f in p.get(e, []) if self.erledigt.setdefault(e, jetzt) < f[0] <= jetzt]
            if not faellig or not x["probe"] or e in self.fahrt:
                if e in self.sperr and not faellig:
                    self.sperr[e]["wartet"] = False
                continue
            t, ziel, warum = faellig[-1]                         # nur die letzte zählt noch
            sonne = ziel == 100 and self._waerme_an(x, hoch, sonnig)
            wartet = self.sperr.get(e, {}).get("k") == "sonne" and self.sperr[e]["t"] == t
            if (jetzt - t > NACHHOLEN_S and not (sonne or wartet)) or t < self.hand.get(e, 0) or (ziel and self._tuer_ohne(x)):
                self.erledigt[e] = t
                if e in self.sperr:
                    self.sperr[e]["wartet"] = False
                continue
            z = self.ist(x)
            if z is not None and abs(z - ziel) <= 3:
                self.erledigt[e] = t
                self.sperr.pop(e, None)
                continue
            if sonne and self.cfg["waerme"]["stufe"] == "zeigen":
                self._waerme_nur_zeigen(x)
            if ziel == 0 and stufe == "steuern" and self.cfg["hitze"]["stufe"] == "steuern" and not sturm and self._will_schatten(x, heiss, sonnig) and not self._hindernis(x, z, self.cfg["hitze"]["zu"], frost) and not self._tuer_ohne(x):
                self.erledigt[e] = t                             # gleich in den Schatten statt erst ganz auf
                self.sperr.pop(e, None)
                schatten.append((x, z))
                continue
            h = ("Die Sonne wärmt noch", "sonne", True) if sonne and self.cfg["waerme"]["stufe"] == "steuern" else self._hindernis(x, z, ziel, frost)
            if h:
                s = self.sperr.get(e)
                if not s or s["t"] != t or s["k"] != h[1]:
                    self.sperr[e] = {"t": t, "k": h[1], "von": s["von"] if s and s["t"] == t else jetzt, "text": h[0], "ziel": ziel}
                    zu.setdefault((h[0], ziel), []).append(self._name(x, self._raum(e)))
                self.sperr[e] |= {"bis": jetzt, "wartet": h[2]}
                if not h[2]:
                    self.erledigt[e] = t
                continue
            self.sperr.pop(e, None)
            self.erledigt[e] = t
            tun.setdefault((ziel, warum), []).append((x, t, z))
        if schatten:
            _, quelle, wert = self._sonnig()
            ok = await self._los([(x, self.cfg["hitze"]["zu"]) for x, _ in schatten], True, "auto")
            G2 = [(x, z) for x, z in schatten if x["e"] in ok]
            for x, _ in G2:
                self.hitze[x["e"]] = {"seit": jetzt, "vor": 0, "echt": True, "zuletzt": jetzt}
            self._schreib_hitze(G2, hoch, quelle, wert, True)
        for (text, ziel), N in zu.items():
            self._schreib_sperre(text, ziel, N)
        for (ziel, warum), G in tun.items():
            await self._gemeinsam(ziel, warum, G, stufe == "steuern")
            if ziel and stufe == "steuern":
                for x, _t, _z in G:
                    self.hitze.pop(x["e"], None)
        if tun or zu or schatten:
            self._speichern()

    def _waerme_nur_zeigen(self, x: dict[str, Any]) -> None:
        n = self._name(x, self._raum(x["e"]))
        protokoll(self.hass, "rb", "waerme_zeigen", f"Hätte {n} noch offen gelassen", "Die Sonne wärmt noch", g=f"waerme:{x['e']}", frage="Was wäre passiert?",
                  satz=f"Es ist ein kalter Tag, und die Sonne scheint noch in dieses Fenster. Steht „Sonnenwärme nutzen“ auf „steuern“, schließt {n} erst danach.")

    async def _gemeinsam(self, ziel: int, warum: str, G: list[tuple[dict[str, Any], int, int | None]], fahren: bool) -> None:
        from .beschattung import VERSATZ_S  # noqa: PLC0415

        ok: list[tuple[dict[str, Any], int | None]] = []
        for x, _t, z in G:
            if fahren:
                try:
                    await self._starte(x, ziel, art="auto")
                except Exception:  # noqa: BLE001 - ein Antrieb darf die anderen nicht aufhalten
                    _LOGGER.warning("Beschattung: %s nicht gefahren", x["e"], exc_info=True)
                    self.fehler[x["e"]] = "Der Antrieb hat den Befehl abgelehnt."
                    continue
                self.zahl["n"][x["e"]] = self.zahl["n"].get(x["e"], 0) + 1
                await asyncio.sleep(VERSATZ_S)
            ok.append((x, z))
        if ok:
            self._schreib_fahrt(ziel, warum, ok, fahren)
            if fahren and self.cfg["hinweis"]:
                await self._nachricht(f"{viele(len(ok)) if len(ok) > 1 else self._name(ok[0][0])} {'geschlossen' if ziel else 'geöffnet'}", "Modul 6, morgens und abends.")

    # ---- Begründen
    def _gruende(self, ziel: int, warum: str) -> tuple[str, str, list[dict[str, Any]]]:
        """(Kurz, Satzteil, Bedingungen) zu einer Fahrt von jetzt."""
        tag0, B = self._bogen_am(0)
        hell, dunkel = L.daemmerung(B)
        Z, frei = self.cfg["zeiten"], self._frei(tag0)
        fest = L.feiertag(tag0.date(), self.cfg["land"])
        tag = fest or ("Wochenende" if frei else "Montag bis Freitag")
        c = self.hass.config
        h = round(L.sonne(time.time(), c.latitude, c.longitude)[0])
        licht = [grund("Es ist hell" if not ziel else "Es ist dunkel", f"seit {uhr(hell if not ziel else dunkel)} Uhr", f"Sonne {str(h).replace('-', '−')}°")] if (hell if not ziel else dunkel) else []
        if warum == "hell":
            return "Es ist hell", "weil es hell geworden ist", licht
        if warum == "frueh":
            g = Z["auf"]["we" if frei else "wk"].lstrip("0")
            return f"Es ist hell, nicht vor {g} Uhr", f"weil es hell ist und die Uhrzeit aus deinen Einstellungen erreicht ist ({tag}: nicht vor {g} Uhr)", [*licht, grund("Uhrzeit", f"nicht vor {g} Uhr ({tag})", f"{uhr(time.time())} Uhr")]
        if warum == "dunkel":
            return "Es ist dunkel", "weil es dunkel geworden ist", licht
        if warum == "spaet":
            g = Z["ab"]["spaet"].lstrip("0")
            return f"spätestens um {g} Uhr", f"weil deine späteste Uhrzeit erreicht ist ({g} Uhr), auch wenn es noch hell ist", [grund("Uhrzeit", f"spätestens {g} Uhr", f"{uhr(time.time())} Uhr")]
        if warum == "urlaub":
            return "Urlaub, jeden Tag anders", "weil Urlaub ist und das Haus bewohnt wirken soll", [grund("Urlaub", "Schalter in Modul 1", "an"), grund("Uhrzeit", "jeden Tag etwas anders", f"{uhr(time.time())} Uhr")]
        return "nach Uhrzeit", "weil es so eingestellt ist", [grund("Uhrzeit", "feste Zeit aus den Einstellungen", f"{uhr(time.time())} Uhr")]

    def _schreib_fahrt(self, ziel: int, warum: str, G: list[tuple[dict[str, Any], int | None]], echt: bool) -> None:
        N = [self._name(x, self._raum(x["e"])) for x, _ in G]
        kurz, weil, B = self._gruende(ziel, warum)
        wort, wer = "geschlossen" if ziel else "geöffnet", N[0] if len(N) == 1 else viele(len(N))
        if ziel:
            k = sum(len(self._kontakte(x, self._raum(x["e"]))) for x, _ in G)
            B = [*B, grund("Kein Fenster offen", f"{k} {'Kontakt' if k == 1 else 'Kontakte'} geprüft" if k else "", "zu" if k else "kein Kontakt")]
        E = [x["e"] for x, _ in G]
        naechste = [f[0] for p in (self._plan(0), self._plan(1)) for e in E for f in p.get(e, []) if f[0] > time.time() + 60]
        protokoll(self.hass, "rb", ("zu" if ziel else "auf") + ("" if echt else "_zeigen"), f"{wer} {wort}" if echt else f"Hätte {wer} {wort}", kurz, g="zeit:" + ",".join(sorted(E)),
                  frage=f"Warum wurde {wort}?" if echt else "Was wäre passiert?",
                  satz=f"Modul 6 {'hat' if echt else 'hätte'} {wort}, {weil}: {', '.join(N)}." + ("" if echt else " Die Regel steht auf „zeigen“, gefahren wurde nichts."), gruende=B,
                  rueck="" if not echt else f"{'Öffnet' if ziel else 'Schließt'} wieder. Die Automatik ruht für {'diesen Rollladen' if len(N) == 1 else 'diese Rollläden'} bis zum nächsten Morgen.",
                  bis=min(naechste) if naechste else None, daten={"vor": {x["e"]: z for x, z in G}, "ziel": ziel} if echt else {})

    def _schreib_sperre(self, text: str, ziel: int, N: list[str]) -> None:
        wer = N[0] if len(N) == 1 else viele(len(N))
        eins = len(N) == 1
        bleibt = f"{'bleibt' if eins else 'bleiben'} {'oben' if ziel else 'unten'}"
        mehr = {"Tür ist offen": "Du könntest dich sonst aussperren. Auch später schließt er heute nicht mehr von selbst.", "Kontakt antwortet nicht": "Ohne Antwort zählt die Tür als offen. Prüfe die Batterie im Kontakt.",
                "Die Sonne wärmt noch": "Es ist ein kalter Tag. Modul 6 schließt, sobald die Sonne weg ist.",
                "Fenster ist offen": "Geht es in den nächsten zwei Stunden zu, holt Modul 6 die Fahrt nach.", "kalt und nass": "Der Rollladen könnte angefroren sein. Zwei Stunden lang versucht Modul 6 es noch, danach nicht mehr."}.get(text, "")
        protokoll(self.hass, "rb", "bleibt", f"{wer} {bleibt}", text, g="bleibt:" + ",".join(sorted(N)), frage=f"Warum {bleibt} {'er' if eins else 'sie'}?",
                  satz=f"{', '.join(N)}: Jetzt wäre {'Schließen' if ziel else 'Öffnen'} dran gewesen. {mehr}".strip(), gruende=[grund("Frei zum Fahren", "nichts spricht dagegen", text, False)])

    # ---- Zurücknehmen
    async def zurueck(self, e: dict[str, Any]) -> tuple[str, float | None]:
        if (me := (e.get("daten") or {}).get("markise")) is not None:
            if self.mhand.get(str(me), 0) > time.time():
                raise Geaendert("Inzwischen hat jemand von Hand gefahren")
            try:
                await self.mfahre(str(me), 0)
            except ValueError as err:
                raise NichtMoeglich(str(err)) from None
            return "Fährt wieder ein", self.mhand[str(me)]
        vor = (e.get("daten") or {}).get("vor")
        if not isinstance(vor, dict) or not vor:
            raise NichtMoeglich("Schutz bei Sturm lässt sich nicht zurücknehmen. Fahr den Rollladen von Hand.")
        da = {x["e"]: x for x in self.cfg["laeden"]}
        if any(self.hand_ab.get(k, 0) > e["t"] for k in vor):
            raise Geaendert("Inzwischen hat jemand von Hand gefahren")
        _, frost, _ = self._wetter()
        nicht, gefahren = [], []
        for k, z in vor.items():
            x = da.get(k)
            if x is None:
                continue
            ziel = z if isinstance(z, int) else 100 - int(e["daten"].get("ziel") or 0)
            if 0 < ziel < 100 and not self.schattenfaehig(x):
                ziel = 100 if ziel >= 50 else 0
            h = L.einwand(x, self.ist(x), ziel, self._offen(self._kontakte(x, self._raum(k))), frost, False)
            try:
                if h:
                    raise ValueError(h)
                await self._starte(x, ziel)
                gefahren.append(x)
            except Exception as err:  # noqa: BLE001 - die anderen fahren trotzdem
                nicht.append(f"{self._name(x, self._raum(k))}: {err if isinstance(err, ValueError) else 'Der Antrieb hat abgelehnt.'}")
        if not gefahren:
            raise NichtMoeglich(" ".join(nicht) or "Diese Rollläden sind nicht mehr ausgewählt.")
        bis = L.naechster_morgen(dt_util.now()).timestamp()
        for x in gefahren:
            self.hand[x["e"]], self.weil[x["e"]] = bis, "zurückgenommen"
            self.hitze.pop(x["e"], None)
        self._speichern()
        self._melden()
        return ("Wieder geöffnet" if e["daten"].get("ziel") else "Wieder geschlossen") + (f". Nicht gefahren: {' '.join(nicht)}" if nicht else ""), bis

    async def wieder_automatisch(self, e: dict[str, Any]) -> str:
        if (me := (e.get("daten") or {}).get("markise")) is not None:
            self.mhand.pop(str(me), None)
        for k in (e.get("daten") or {}).get("vor") or {}:
            self.hand.pop(k, None)
        self._speichern()
        self._melden()
        return "Ab der nächsten Uhrzeit fährt Modul 6 wieder selbst"

    # ---- Stand für die Oberfläche
    def _zeiten_einer(self, x: dict[str, Any], heute: dict[str, list[list[Any]]], morgen: dict[str, list[list[Any]]]) -> dict[str, Any]:
        e, jetzt = x["e"], time.time()
        s = self.sperr.get(e)
        t0 = dt_util.start_of_local_day().timestamp()
        bis = self.hand.get(e, 0)
        return {"plan": self._kommt(x, heute, jetzt), "danach": self._kommt(x, morgen, jetzt), "ruht": bis if bis > jetzt else 0, "weil": self.weil.get(e, "von Hand"), "verlauf": [v for v in self.verlauf.get(e, []) if v[0] >= t0],
                "sperr": {k: s[k] for k in ("von", "bis", "text", "wartet")} if s and s["bis"] >= t0 else None, "ohne": OHNE_KONTAKT if self._tuer_ohne(x) else "", "hitze": e in self.hitze and self.hitze[e]["echt"], "hitze_nein": self._kann_hitze(x), "wind": x["wind"], "windig": e in self._windig, "fahrten": self.fahrten.get(e, 0)}

    def _zeiten_stand(self) -> dict[str, Any]:
        tag0, B = self._bogen_am(0)
        hell, dunkel = L.daemmerung(B)
        return {"noch": self.plan_gruppen(0), "morgen": self.plan_gruppen(1), "hell": hell, "dunkel": dunkel, "feiertag": L.feiertag(tag0.date(), self.cfg["land"]), "urlaub": self.urlaub_an()}
