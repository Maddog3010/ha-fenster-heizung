"""Modul 13: Sparbuch – was der Speicher gespart hat und welcher Teil davon von der Optimierung kommt (reine Logik).

Ohne Optimierung ist nicht messbar, es wird mitgerechnet: Ein gedachter Speicher läuft in der reinen Automatik neben dem echten her, mit
demselben Verbrauch, derselben Sonne und denselben Preisen. Solange der Sparpilot nicht eingreift, sind beide gleich. Mit KI läuft ein zweiter mit,
der dem Plan ohne KI folgt.
"""
from __future__ import annotations

from typing import Any

MAX_DT_S = 120.0
KURVEN = 62              # so viele Tage bleiben Verlauf und Betriebsart je Viertelstunde
MAX_TAGE = 800
GLEICH = 0.02            # so nah (Anteil der Größe) gelten echter und gedachter Speicher wieder als gleich
MODUS = {"plan": "P", "ki": "K", "auto": "A", "pv": "V", "haus": "H", "halten": "L", "netz": "N", "aus": "X"}
TAT = {"sonne": "s", "netz": "n", "haus": "h", "ruht": "w"}
KURVE = ("ve", "va", "v1", "v2", "v3")
ZAHL = ("e", "a", "k", "p", "z", "r", "akt", "netz", "ws", "wn", "q1", "q2")   # q1/q2: kWh aus Überschuss je Solaranlage; p, z, r: was Sparpilot 1, 2 und 3 gespart hätten; akt: welcher Sparpilot mit KI zuletzt geschaltet hat (1 | 2); sonst ct: gespart, davon ohne Optimierung, ohne KI, Netzstrom, aus Sonne, aus Netzladen


def gedacht(E: float, art: str, bed: float, std: float, x: dict[str, Any]) -> tuple[float, float]:
    """Ein Schritt des gedachten Speichers: (Energie danach, gesparte ct). bed = Bedarf des Hauses ohne Speicher in kW, negativ = Überschuss."""
    if art == "netz":
        lad = max(0.0, min(x["lade"] * std, (x["eziel"] - E) / x["wirk"]))
        return E + lad * x["wirk"], -lad * x["ct"]
    if bed < 0:
        if art == "export":    # Sparpilot 3 speist lieber ein
            return E, 0.0
        so = max(0.0, min(-bed, x["ladepv"]) * std)
        so = min(so, max(0.0, x["cap"] - E) / x["wirk"])
        return E + so * x["wirk"], -so * x["verg"]
    if art in ("halten", "export") or x["gesperrt"]:
        return E, 0.0
    aus = max(0.0, min(min(bed, x["raus"]) * std, E - x["emin"]))
    return E - aus, aus * x["ct"]


class Sparbuch:
    def __init__(self) -> None:
        self.tage: dict[str, dict[str, Any]] = {}
        self._ts = 0.0
        self._ea: float | None = None     # Energie des gedachten Speichers, None = läuft mit dem echten
        self._ek: float | None = None
        self._e1: float | None = None     # gedachter Speicher unter Sparpilot 1
        self._e2: float | None = None     # gedachter Speicher unter Sparpilot 2
        self._e3: float | None = None     # gedachter Speicher unter Sparpilot 3
        self._pool = [0.0, 0.0]           # woher der Strom im Akku kommt: Sonne, Netz (kWh)
        self._vt: tuple[str, int, dict[str, float]] = ("", -1, {})

    def laden(self, d: Any) -> None:
        d = d if isinstance(d, dict) else {}
        for k, v in (d.get("tage") or {}).items():
            if isinstance(v, dict) and len(str(k)) == 10 and all(isinstance(v.get(z), (int, float)) for z in ("e", "a")):
                self.tage[k] = {**{z: float(v[z]) for z in ZAHL if isinstance(v.get(z), (int, float))}, "m": {str(a): float(b) for a, b in (v.get("m") or {}).items() if isinstance(b, (int, float))},
                                **({x: str(v[x])[:96].ljust(96) for x in ("t", "b")} if isinstance(v.get("t"), str) and isinstance(v.get("b"), str) else {}),
                                **{x: (v[x] + [None] * 96)[:96] for x in KURVE if isinstance(v.get(x), list)}}
        self._ea, self._ek, self._e1, self._e2, self._e3 = (float(d[x]) if isinstance(d.get(x), (int, float)) else None for x in ("ea", "ek", "e1", "e2", "e3"))
        if isinstance(d.get("pool"), list) and len(d["pool"]) == 2:
            self._pool = [max(0.0, float(x)) for x in d["pool"]]

    def daten(self) -> dict[str, Any]:
        return {"tage": {k: {x: round(y, 3) if isinstance(y, float) else {a: round(b) for a, b in y.items()} if x == "m" else y for x, y in v.items()} for k, v in self.tage.items()},
                "ea": self._ea, "ek": self._ek, "e1": self._e1, "e2": self._e2, "e3": self._e3, "pool": [round(x, 4) for x in self._pool]}

    def zaehlen(self, jetzt: float, tag: str, viertel: int, w: tuple[float, float, float] | None, x: dict[str, Any]) -> None:
        """w = (aus Sonne, aus dem Netz, ins Haus) in W wie in batterie_verlauf. x: ct, verg, bezug (W), haus (W, was der Speicher ans Haus gibt minus nimmt), direkt (W), soc,
        cap, emin (kWh), eziel (kWh), raus, lade, ladepv (kW), wirk, gesperrt, modus, eingriff (netz | halten | ""), ohne_ki (dito) oder None ohne KI."""
        dt, self._ts = jetzt - self._ts, jetzt
        if not 0 < dt <= MAX_DT_S:
            return
        T = self.tage.setdefault(tag, {"e": 0.0, "a": 0.0, "netz": 0.0, "ws": 0.0, "wn": 0.0, "m": {}, "t": " " * 96, "b": " " * 96, "ve": [None] * 96, "va": [None] * 96})
        m = MODUS.get(x["modus"], "X")
        T["m"][m] = T["m"].get(m, 0.0) + dt
        ct, verg, std = x["ct"] or 0.0, x["verg"] or 0.0, dt / 3600
        x = {**x, "ct": ct, "verg": verg}
        s, n, r = (v * std / 1000 for v in w) if w is not None else (0.0, 0.0, 0.0)
        echt = r * ct - n * ct - s * verg
        T["e"] += echt
        if x["bezug"] is not None:
            T["netz"] += max(0.0, x["bezug"]) * std / 1000 * ct
        self._herkunft(T, s, n, r, ct, verg, x["wirk"])
        kann = w is not None and x["cap"] and x["soc"] is not None and x["bezug"] is not None
        T["a"] += self._neben("_ea", echt, x["eingriff"], "", std, x) if kann and x["modus"] in ("plan", "ki") else self._mit("_ea", echt)
        if x.get("ohne_ki") is not None and x["modus"] == "ki" and kann:
            T["k"] = T.get("k", T["e"] - echt) + self._neben("_ek", echt, "" if x["eingriff"] == x["ohne_ki"] else "x", x["ohne_ki"], std, x)
        else:
            self._mit("_ek", 0.0)
            if "k" in T:
                T["k"] += echt
        if x["modus"] == "ki" and x.get("pilot"):
            T["akt"] = x["pilot"]
        # Wer gerade nicht schaltet, läuft gedacht mit: Sparpilot 1 (feste Zeiten der KI), Sparpilot 2 (Grenzen der KI)
        for name, summe, kurve, feld in (("eins", "p", "v1", "_e1"), ("zwei", "z", "v2", "_e2")):
            if x.get(name) is not None and x["modus"] == "ki" and kann:
                T[summe] = T.get(summe, T["e"] - echt) + self._neben(feld, echt, "" if x["eingriff"] == x[name] else "x", x[name], std, x)
                T.setdefault(kurve, [None] * 96)[viertel] = round(T[summe], 1)
            else:
                self._mit(feld, 0.0)
                if summe in T:
                    T[summe] += echt
                    T[kurve][viertel] = round(T[summe], 1)
        if x.get("drei") is not None and kann:    # Sparpilot 3 schaltet noch nichts und läuft nur gedacht mit
            T["r"] = T.get("r", T["e"] - echt) + self._neben("_e3", echt, "" if x["eingriff"] == x["drei"] else "x", x["drei"], std, x)
            T.setdefault("v3", [None] * 96)[viertel] = round(T["r"], 1)
        else:
            self._mit("_e3", 0.0)
            if "r" in T:
                T["r"] += echt
        if (q := x.get("quellen")) and s > 0:
            for i, f in enumerate(("q1", "q2")):
                T[f] = T.get(f, 0.0) + s * q[i] / sum(q)
        self._band(T, tag, viertel, dt, "netz" if n > max(s, r) else "sonne" if s > r and s * 1000 / std > 15 else "haus" if r * 1000 / std > 15 else "ruht", m)
        T["ve"][viertel], T["va"][viertel] = round(T["e"], 1), round(T["a"], 1)
        if len(self.tage) > KURVEN:
            for k in sorted(self.tage)[:-KURVEN]:
                for f in ("t", "b", *KURVE):
                    self.tage[k].pop(f, None)
        for k in sorted(self.tage)[:-MAX_TAGE]:
            del self.tage[k]

    def _mit(self, feld: str, echt: float) -> float:
        setattr(self, feld, None)
        return echt

    def _neben(self, feld: str, echt: float, abweichung: str, art: str, std: float, x: dict[str, Any]) -> float:
        """Den gedachten Speicher weiterrechnen. Er löst sich, sobald der echte etwas anderes tut, und schließt sich an, wenn beide wieder gleich voll sind."""
        E, ist = getattr(self, feld), x["cap"] * x["soc"] / 100
        if E is None:
            if not abweichung:
                return echt
            E = ist
        elif not abweichung and abs(E - ist) <= GLEICH * x["cap"]:
            return self._mit(feld, echt - (ist - E) * x["ct"])    # der kleine Rest wird verrechnet, sonst bekäme ihn der gedachte geschenkt
        E, ct = gedacht(E, art, (x["bezug"] + x["haus"] - x["direkt"]) / 1000, std, x)
        setattr(self, feld, E)
        return ct

    def _herkunft(self, T: dict[str, Any], s: float, n: float, r: float, ct: float, verg: float, wirk: float) -> None:
        P = self._pool
        P[0], P[1] = P[0] + s * wirk, P[1] + n * wirk
        alle = sum(P)
        anteil = P[1] / alle if alle > 1e-6 else 0.0
        T["wn"] += r * ct * anteil - n * ct
        T["ws"] += r * ct * (1 - anteil) - s * verg
        P[0], P[1] = max(0.0, P[0] - r * (1 - anteil)), max(0.0, P[1] - r * anteil)

    def _band(self, T: dict[str, Any], tag: str, v: int, dt: float, tat: str, m: str) -> None:
        """Was in dieser Viertelstunde überwog."""
        if self._vt[:2] != (tag, v):
            self._vt = (tag, v, {})
        z = self._vt[2]
        for k in ("t" + TAT[tat], "b" + m):
            z[k] = z.get(k, 0.0) + dt
        for f in ("t", "b"):
            c = max((k for k in z if k[0] == f), key=lambda k: z[k])[1]
            T[f] = T[f][:v] + c + T[f][v + 1:]

    # ---- Auswertung
    def _tag(self, k: str, geld: dict[str, float]) -> dict[str, Any]:
        """Ein Tag in ct. Aus der Zeit vor dem Sparbuch ist nur die gesamte Ersparnis bekannt."""
        t = self.tage.get(k)
        return {"k": k, "e": round(t["e"], 1), "a": round(t["a"], 1), **({"ki": round(t["e"] - t["k"], 1)} if "k" in t else {})} if t else {"k": k, "e": round(geld.get(k, 0.0), 1), "a": round(geld.get(k, 0.0), 1)}

    @staticmethod
    def _summe(L: list[dict[str, Any]]) -> dict[str, Any]:
        K = [x["ki"] for x in L if "ki" in x]
        return {"e": round(sum(x["e"] for x in L), 1), "a": round(sum(x["a"] for x in L), 1), **({"ki": round(sum(K), 1)} if K else {})}

    def _std(self, tage: list[str]) -> dict[str, float]:
        out: dict[str, float] = {}
        for k in tage:
            for m, s in (self.tage.get(k) or {}).get("m", {}).items():
                out[m] = out.get(m, 0.0) + s / 3600
        return {m: round(h, 1) for m, h in sorted(out.items(), key=lambda x: -x[1])}

    def _quellen(self, tage: list[str]) -> dict[str, Any]:
        """Überschuss in den Akku je Solaranlage: kWh und der Anteil an dem, was „Sonne gespeichert“ gebracht hat (ct)."""
        T = [self.tage[k] for k in tage if "q1" in self.tage.get(k, {})]
        if not T:
            return {}
        q = [sum(t.get(f, 0.0) for t in T) for f in ("q1", "q2")]
        ws = sum(t.get("ws", 0.0) for t in T)
        return {"quellen": [{"kwh": round(v, 2), **({"ct": round(ws * v / sum(q), 1)} if ws > 0 and sum(q) > 0 else {})} for v in q]}

    def auszug(self, zeit: str, k: str, geld: dict[str, float], heute: str, monatstage: Any) -> dict[str, Any]:
        """zeit: tag | monat | jahr, k = JJJJ-MM-TT, JJJJ-MM oder JJJJ. geld = Ersparnis je Tag in ct aus dem Verlauf, monatstage(JJJJ-MM) → Zahl der Tage."""
        alle = sorted({*geld, *self.tage})
        out: dict[str, Any] = {"zeit": zeit, "k": k, "seit": alle[0] if alle else "", "opt_seit": min(self.tage) if self.tage else ""}
        if zeit == "tag":
            t = self.tage.get(k) or {}
            return {**out, **self._tag(k, geld), "da": k in alle, "std": self._std([k]), **{f: round(t[f], 1) for f in ("netz", "ws", "wn", "p", "z", "r") if f in t}, **({"akt": int(t["akt"])} if t.get("akt") else {}), **{f: t[f] for f in ("t", "b", *KURVE) if f in t}, **self._quellen([k])}
        if zeit == "monat":
            D = [f"{k}-{i:02d}" for i in range(1, monatstage(k) + 1)]
            L = [self._tag(d, geld) for d in D if d <= heute]
            band = [{"k": d, "t": self.tage[d]["t"], "e": round(self.tage[d]["e"], 1)} for d in D if "t" in self.tage.get(d, {})][-7:]
            return {**out, "liste": L, "summe": self._summe(L), "std": self._std(D), "band": band, **self._quellen(D)}
        M = []
        for i in range(1, 13):
            m = f"{k}-{i:02d}"
            if m <= heute[:7]:
                M.append({"k": m, **self._summe([self._tag(d, geld) for d in alle if d[:7] == m])})
        return {**out, "liste": M, "summe": self._summe(M), "std": self._std([d for d in self.tage if d[:4] == k]), **self._quellen([d for d in self.tage if d[:4] == k]), "gesamt": self._summe([self._tag(d, geld) for d in alle])}
