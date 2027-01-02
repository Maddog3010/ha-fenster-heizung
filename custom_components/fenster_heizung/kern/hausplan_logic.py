"""next2 N10 – Hausplan: ein gemeinsamer Plan für die nächsten 24 Stunden (rein, ohne Home Assistant, damit testbar).

Feste, lesbare Regeln, keine KI. Der Tag wird in 96 Viertelstunden geteilt. Zuerst gelten Komfort und Sicherheit (die Grenzen jedes Geräts), dann
bekommt ein Gerät nach dem anderen in der eingestellten Reihenfolge die Zeit, in der sein Strom am wenigsten kostet: eigener Sonnenstrom kostet
nur die entgangene Einspeisung, Netzstrom den Preis der Viertelstunde. Was es nimmt, steht den nächsten nicht mehr zur Verfügung.

Eingaben (`ein`), jede darf fehlen – dann fehlt nur ihr Anteil:
  jetzt (Zeitstempel), tz, pv {Stundenbeginn: kWh}, preis [{"s","d","ct"}], fix (ct), einspeise (ct), grund_kw, grund {Stundenbeginn: kW} (gelernter Verbrauch),
  glatt (Funktion, die zerstückelte Ladezeiten zusammenlegt),
  akku {"soc","cap","kw"}, auto {"kwh","bis","kw","name","ziel","ohne":[[s,e]]}, ww {"kwh","kw","von","bis","ziel","ohne"}, heizung {"kwh","kw","k","von","bis","ohne"},
  geraete [{"id","name","typ","kwh","min","ohne"}], reihenfolge, fest {Zeile: Block, der schon läuft oder zugesagt ist}, weg (niemand da)
"""
from __future__ import annotations

from datetime import datetime, tzinfo
from typing import Any

SLOT, N = 900, 96
RANG = ("auto", "akku", "ww", "geraete", "heizer", "entf", "einspeisen")   # heizer und entf plant der Hausplan nicht, sie stehen nur für die Sonne in der Reihe
RANG_NAME = {"auto": "Ziel des Autos", "akku": "Akku für den Abend", "ww": "Warmwasser und Vorheizen", "geraete": "Geräte", "heizer": "Elektroheizer", "entf": "Entfeuchter", "einspeisen": "Einspeisen"}
AKKU_REST, AKKU_WIRK = 0.10, 0.9         # bleibt im Akku, Verlust beim Laden und Entladen
TAG_VON, TAG_BIS = 6, 22                  # Geräte nur am Tag starten
SPANNE = 0.25                             # so weit kann die Solar-Prognose danebenliegen
STUFEN = ("zeigen", "vorschlagen", "steuern")


def reihenfolge(raw: Any) -> list[str]:
    r = [x for x in raw if x in RANG] if isinstance(raw, list) else []
    r = list(dict.fromkeys(r))
    neu = [x for x in RANG if x not in r]
    if "einspeisen" in r:   # gespeicherte Reihenfolge ohne die neuen Zeilen: sie kommen vor das Einspeisen
        i = r.index("einspeisen")
        return [*r[:i], *neu, *r[i:]]
    return [*r, *neu]


def _z(v: float, n: int = 1) -> str:
    return f"{v:.{n}f}".replace(".", ",")


def _uhr(t: float, tz: tzinfo | None) -> str:
    d = datetime.fromtimestamp(t, tz)
    return f"{d.hour}:{d.minute:02d}"


def raster(ein: dict[str, Any]) -> list[dict[str, float]]:
    """96 Viertelstunden ab der laufenden: {"t", "pv" (kWh), "ct"}; Preise, die noch fehlen, bekommen den Mittelwert der bekannten."""
    t0 = int(ein["jetzt"]) // SLOT * SLOT
    pv = ein.get("pv") or {}
    P = sorted(ein.get("preis") or [], key=lambda x: x["s"])
    fix = ein.get("fix")
    werte = [x["ct"] for x in P]
    mittel = sum(werte) / len(werte) if werte else fix if fix is not None else 30.0
    grund, fest = ein.get("grund") or {}, float(ein.get("grund_kw") or 0.4)
    out, k = [], 0
    for i in range(N):
        t = t0 + i * SLOT
        while k < len(P) and P[k]["s"] + P[k]["d"] <= t:
            k += 1
        ct = P[k]["ct"] if k < len(P) and P[k]["s"] <= t else None
        out.append({"t": t, "pv": float(pv.get(t // 3600 * 3600, 0.0)) / 4, "ct": float(ct if ct is not None else mittel), "da": 1.0 if ct is not None else 0.0, "g": float(grund.get(t // 3600 * 3600, fest)) / 4})
    return out


class _Rechner:
    def __init__(self, ein: dict[str, Any]) -> None:
        self.ein, self.R = ein, raster(ein)
        self.tz, self.t0 = ein.get("tz"), self.R[0]["t"]
        self.grund = sum(r["g"] for r in self.R) / N
        self.frei = [max(0.0, r["pv"] - r["g"]) for r in self.R]   # kWh Sonne, die das Haus nicht selbst braucht
        self.feed = float(ein.get("einspeise") if ein.get("einspeise") is not None else 8.0)

    def i(self, t: float) -> int:
        return max(0, min(N, int((t - self.t0) // SLOT)))

    def kosten(self, i: int, kwh: float) -> tuple[float, float]:
        """(Cent, Anteil Sonne in kWh) für kwh in dieser Viertelstunde."""
        s = min(kwh, self.frei[i])
        return s * self.feed + (kwh - s) * self.R[i]["ct"], s

    def nimm(self, a: int, last: list[float]) -> tuple[float, float]:
        ct = so = 0.0
        for k, e in enumerate(last):
            c, s = self.kosten(a + k, e)
            ct, so = ct + c, so + s
            self.frei[a + k] -= s
        return ct, so

    def fenster(self, last: list[float], a0: int, a1: int, erlaubt: Any = None) -> int | None:
        """Bester Start (Index) für eine zusammenhängende Last zwischen a0 und a1; bei Gleichstand der frühere."""
        best, wo = None, None
        for a in range(a0, a1 - len(last) + 1):
            if erlaubt is not None and not (erlaubt(a) and erlaubt(a + len(last) - 1)):
                continue
            c = sum(self.kosten(a + k, e)[0] for k, e in enumerate(last)) + a * 0.002
            if best is None or c < best - 1e-9:
                best, wo = c, a
        return wo

    def lohnt(self, b: dict[str, Any]) -> bool:
        """Verschieben lohnt sich mit eigener Sonne oder deutlich billigerem Strom – sonst läuft das Gerät wie gewohnt."""
        return b["sonne"] >= 50 or b["ct"] < sum(r["ct"] for r in self.R) / N - 0.5

    def block(self, zeile: str, a: int, last: list[float], titel: str, **k: Any) -> dict[str, Any]:
        ct, so = self.nimm(a, last)
        kwh = sum(last)
        an = so / kwh if kwh > 0 else 0.0
        s, e = self.t0 + a * SLOT, self.t0 + (a + len(last)) * SLOT
        netz = kwh - so
        return {"id": f"{zeile}@{s}", "zeile": zeile, "s": s, "e": e, "kwh": round(kwh, 2), "sonne": round(an * 100), "quelle": "sonne" if an >= 0.5 else "netz",
                "ct": round(sum(self.R[a + j]["ct"] * x for j, x in enumerate(last)) / kwh, 1) if kwh > 0 else 0.0, "eur": round(ct / 100, 2), "netz_kwh": round(netz, 2), "titel": titel, **k}


def _last(kwh: float, kw: float) -> list[float]:
    """Energie auf Viertelstunden verteilen: volle Leistung, die letzte anteilig."""
    voll, out = kw / 4, []
    while kwh > 0.01 and len(out) < N:
        out.append(min(voll, kwh))
        kwh -= voll
    return out


def _stunde(R: _Rechner, von: float, bis: float) -> Any:
    def ok(a: int) -> bool:
        d = datetime.fromtimestamp(R.t0 + a * SLOT, R.tz)
        return von <= d.hour + d.minute / 60 < bis
    return ok


def _auto(R: _Rechner, x: dict[str, Any]) -> list[dict[str, Any]]:
    """Billigste Viertelstunden bis zur Abfahrt; angrenzende werden zu einem Block. Das Ziel geht vor: reicht die Zeit nicht, lädt es sofort."""
    bis, voll = R.i(x["bis"]), float(x["kw"]) / 4
    need, wahl = float(x["kwh"]), {}
    for a in sorted(range(bis), key=lambda a: (R.kosten(a, voll)[0], a)):
        if need <= 0.01:
            break
        wahl[a] = min(voll, need)
        need -= voll
    if wahl and R.ein.get("glatt"):
        wahl = R.ein["glatt"](wahl, list(range(bis)), lambda _a: voll, lambda a, e: R.kosten(a, e)[0])
    out, idx = [], sorted(wahl)
    while idx:
        a = b = idx.pop(0)
        while idx and idx[0] == b + 1:
            b = idx.pop(0)
        out.append(R.block("auto", a, [wahl[k] for k in range(a, b + 1)], f"{x.get('name') or 'Auto'} lädt", offen=round(max(0.0, need), 2)))
    return out


def _akku(R: _Rechner, x: dict[str, Any]) -> list[dict[str, Any]]:
    """Reine Anzeige: lädt aus dem Überschuss und versorgt das Haus, wenn die Sonne nicht mehr reicht."""
    soc, cap, kw = float(x["soc"]), float(x["cap"]), float(x.get("kw") or max(2.5, float(x["cap"]) / 2))
    platz = max(0.0, (100 - soc) / 100 * cap)
    da = sum(min(f, kw / 4) for f in R.frei)
    f = min(1.0, platz / AKKU_WIRK / da) if da > 0 else 0.0
    out, geladen, letzte = [], 0.0, 0
    tage: list[list[tuple[int, float]]] = []
    for a in range(N):
        n = min(R.frei[a], kw / 4) * f
        if n > 0.02:
            if tage and tage[-1][-1][0] >= a - 4:
                tage[-1].append((a, n))
            else:
                tage.append([(a, n)])
    for t in tage[:1]:
        a, b = t[0][0], t[-1][0]
        e = sum(n for _, n in t)
        if e >= 0.3:
            for k, n in t:
                R.frei[k] -= n
            geladen, letzte = e * AKKU_WIRK, b + 1
            out.append({"id": f"akku@{R.t0 + a * SLOT}", "zeile": "akku", "s": R.t0 + a * SLOT, "e": R.t0 + (b + 1) * SLOT, "kwh": round(e, 1), "sonne": 100, "quelle": "sonne", "ct": 0.0, "eur": 0.0, "netz_kwh": 0.0, "titel": "Akku lädt", "voll": e >= platz / AKKU_WIRK * 0.95})
    vorrat = max(0.0, soc / 100 * cap + geladen - AKKU_REST * cap) * (AKKU_WIRK if geladen else 1.0)
    a = next((k for k in range(letzte, N) if R.R[k]["pv"] < R.R[k]["g"]), None)
    if a is not None and vorrat >= 0.3:
        b, rest = a, vorrat
        while b < N and rest > 0 and R.R[b]["pv"] < R.R[b]["g"]:
            rest -= R.R[b]["g"] - R.R[b]["pv"]
            b += 1
        out.append({"id": f"akku@{R.t0 + a * SLOT}", "zeile": "akku", "s": R.t0 + a * SLOT, "e": R.t0 + b * SLOT, "kwh": round(vorrat - max(0.0, rest), 1), "sonne": 0, "quelle": "akku", "ct": 0.0, "eur": 0.0, "netz_kwh": 0.0, "titel": "Akku versorgt das Haus"})
    return out


def _fest(R: _Rechner, b: dict[str, Any]) -> dict[str, Any]:
    """Ein laufender oder zugesagter Block bleibt, wo er ist; nur sein Rest wird vom Überschuss abgezogen."""
    a, e = R.i(max(b["s"], R.t0)), R.i(b["e"])
    n = max(1, round((b["e"] - b["s"]) / SLOT))
    for k in range(a, e):
        R.frei[k] -= min(R.frei[k], b["kwh"] / n)
    return dict(b)


def simulieren(ein: dict[str, Any], lasten: list[tuple[float, float, float]], faktor: float = 1.0) -> dict[str, float]:
    """Der Tag mit diesen Lasten [(Start, Ende, kWh)]: Kosten in Euro (Bezug minus Einspeisung) und Sonnenanteil in %. faktor: Solar-Prognose mal so viel."""
    R = raster(ein)
    t0, last = R[0]["t"], [r["g"] for r in R]
    for s, e, kwh in lasten:
        a, b = int((s - t0) // SLOT), int((e - t0) // SLOT)
        n = max(1, b - a)
        for k in range(max(0, a), min(N, b)):
            last[k] += kwh / n
    feed = float(ein.get("einspeise") if ein.get("einspeise") is not None else 8.0)
    x = ein.get("akku") or {}
    cap = float(x.get("cap") or 0)
    inh, kw = float(x.get("soc") or 0) / 100 * cap, float(x.get("kw") or max(2.5, cap / 2)) / 4
    inh0 = inh
    ct = eigen = ges = 0.0
    for r, l in zip(R, last, strict=True):
        pv = r["pv"] * faktor
        direkt = min(pv, l)
        ueber, fehlt = pv - direkt, l - direkt
        if cap:
            rein = min(ueber, kw, max(0.0, cap - inh) / AKKU_WIRK)
            inh, ueber = inh + rein * AKKU_WIRK, ueber - rein
            raus = min(fehlt, kw, max(0.0, inh - AKKU_REST * cap))
            inh, fehlt, direkt = inh - raus, fehlt - raus, direkt + raus
        ct += fehlt * r["ct"] - ueber * feed
        eigen, ges = eigen + direkt, ges + l
    ct -= (inh - inh0) * feed   # voller oder leerer als am Anfang: zum Wert der Einspeisung gerechnet
    return {"eur": round(ct / 100, 2), "sonne": round(eigen / ges * 100) if ges else 0}


def planen(ein: dict[str, Any]) -> dict[str, Any]:
    """Der Plan: {"bloecke", "ohne" (dieselben Geräte ohne Plan), "bilanz", "kurve", "satz", "fehlt"}."""
    R = _Rechner(ein)
    fest, weg = ein.get("fest") or {}, bool(ein.get("weg"))
    B: list[dict[str, Any]] = []

    def fix(z: str) -> bool:
        b = fest.get(z)
        if b and b["e"] > ein["jetzt"]:
            B.append(_fest(R, b))
            return True
        return False

    for i, r in enumerate(reihenfolge(ein.get("reihenfolge"))):
        n0 = len(B)
        if r == "auto" and ein.get("auto") and not fix("auto"):
            B += _auto(R, ein["auto"])
        elif r == "akku" and ein.get("akku"):
            B += _akku(R, ein["akku"])
        elif r == "ww":
            x = ein.get("ww")
            if x and not weg and not fix("ww") and (last := _last(float(x["kwh"]), float(x["kw"]))):
                a = R.fenster(last, R.i(x.get("ab") or 0), N, _stunde(R, x["von"], x["bis"]))
                if a is not None:
                    B += [b for b in [R.block("ww", a, last, "Warmwasser heizt", ziel=x.get("ziel"))] if R.lohnt(b)]
            x = ein.get("heizung")
            if x and not weg and not fix("heizung") and (last := _last(float(x["kwh"]), float(x["kw"]))):
                a = R.fenster(last, R.i(x.get("ab") or 0), N, _stunde(R, x["von"], x["bis"]))
                if a is not None:
                    b = R.block("heizung", a, last, "Vorheizen", k=x.get("k"))
                    if b["sonne"] >= 50 or b["ct"] <= sum(q["ct"] for q in R.R) / N * 0.8:   # nur, wenn es sich wirklich lohnt
                        B.append(b)
        elif r == "geraete" and not weg:
            for g in ein.get("geraete") or []:
                z = f"g:{g['id']}"
                if fix(z):
                    continue
                n = max(1, round(float(g["min"]) / 15))
                last = [float(g["kwh"]) / n] * n
                a = R.fenster(last, 0, N, _stunde(R, TAG_VON, TAG_BIS))
                if a is not None:
                    B += [b for b in [R.block(z, a, last, f"{g['name']} starten")] if R.lohnt(b)]
        elif r == "einspeisen":
            R.frei = [0.0] * N   # alles Weitere richtet sich nur noch nach dem Preis
        for b in B[n0:]:
            b.setdefault("rang", i + 2)
    B.sort(key=lambda b: (b["s"], b["zeile"]))
    ohne = _ohne(ein, B)
    out = {"t": ein["jetzt"], "von": R.t0, "bis": R.t0 + N * SLOT, "bloecke": B, "ohne": ohne, "bilanz": bilanz(ein, B, ohne),
           "kurve": {"pv": [round(sum(r["pv"] for r in R.R[k:k + 4]), 2) for k in range(0, N, 4)], "ct": [round(sum(r["ct"] for r in R.R[k:k + 4]) / 4, 1) for k in range(0, N, 4)], "da": [r["da"] > 0 for r in R.R[::4]], "grund": round(R.grund * 4, 2)}}
    for b in B:
        if "gruende" not in b:
            b.update(warum(ein, b, R))
    out["satz"] = satz(ein, B, out["kurve"], R)
    return out


def _ohne(ein: dict[str, Any], B: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Dieselben Geräte ohne Plan: das Auto sofort oder nach seinem eigenen Ladeplan, alles andere zur üblichen Zeit."""
    out = []
    quelle = {"auto": ein.get("auto"), "ww": ein.get("ww"), "heizung": ein.get("heizung"), **{f"g:{g['id']}": g for g in ein.get("geraete") or []}}
    for z in dict.fromkeys(b["zeile"] for b in B if b["zeile"] != "akku"):
        kwh = sum(b["kwh"] for b in B if b["zeile"] == z)
        f = (quelle.get(z) or {}).get("ohne") or [[b["s"], b["e"]] for b in B if b["zeile"] == z]
        dauer = sum(e - s for s, e in f) or 1
        out += [{"zeile": z, "s": s, "e": e, "kwh": round(kwh * (e - s) / dauer, 2)} for s, e in f]
    return out + [dict(b) for b in B if b["zeile"] == "akku"]


def bilanz(ein: dict[str, Any], B: list[dict[str, Any]], ohne: list[dict[str, Any]]) -> dict[str, Any]:
    """Kosten mit und ohne Plan. Die Ersparnis ist geschätzt und steht als Spanne da (Prognose ein Viertel schwächer oder stärker)."""
    mit_l = [(b["s"], b["e"], b["kwh"]) for b in B if b["zeile"] != "akku"]
    ohne_l = [(b["s"], b["e"], b["kwh"]) for b in ohne if b["zeile"] != "akku"]
    m, o = simulieren(ein, mit_l), simulieren(ein, ohne_l)
    d = sorted(max(0.0, simulieren(ein, ohne_l, f)["eur"] - simulieren(ein, mit_l, f)["eur"]) for f in (1 - SPANNE, 1.0, 1 + SPANNE))
    return {"mit": m["eur"], "ohne": o["eur"], "spar": [round(d[0], 2), round(d[2], 2)], "sonne": m["sonne"], "sonne_ohne": o["sonne"]}


def ersparnis(ein: dict[str, Any], ohne: list[dict[str, Any]], b: dict[str, Any]) -> float:
    """Euro, die dieser eine Block gegenüber „wie gewohnt“ spart: derselbe Strom einmal zur gewohnten Zeit, einmal im Block."""
    eigene, rest = [x for x in ohne if x["zeile"] == b["zeile"]], [(x["s"], x["e"], x["kwh"]) for x in ohne if x["zeile"] not in (b["zeile"], "akku")]
    kwh = sum(x["kwh"] for x in eigene)
    if kwh <= 0:
        return 0.0
    f = min(1.0, b["kwh"] / kwh)
    alt = simulieren(ein, [*rest, *((x["s"], x["e"], x["kwh"] * f) for x in eigene)])["eur"]
    return max(0.0, round(alt - simulieren(ein, [*rest, (b["s"], b["e"], kwh * f)])["eur"], 2))


def warum(ein: dict[str, Any], b: dict[str, Any], R: _Rechner) -> dict[str, Any]:
    """Satz und Gründe für „Warum?“ zu einem Block."""
    schnitt, z = sum(r["ct"] for r in R.R) / N, b["zeile"]
    zeit = f"{_uhr(b['s'], R.tz)} bis {_uhr(b['e'], R.tz)} Uhr"
    G = []
    if b["quelle"] == "akku":
        return {"text": "Ab dann reicht die Sonne nicht mehr für das Haus.", "gruende": [{"n": "Im Akku", "soll": "", "ist": f"{_z(b['kwh'])} kWh nutzbar", "ok": True}]}
    if z == "akku":
        return {"text": "Der Akku nimmt die Sonne, die das Haus und das Auto übrig lassen.", "gruende": [{"n": "Überschuss", "soll": "", "ist": f"{_z(b['kwh'])} kWh bis {_uhr(b['e'], R.tz)} Uhr", "ok": True}]}
    if b["sonne"] >= 50:
        s = f"Von {zeit} deckt die Sonne rund {b['sonne']} % des Bedarfs."
        G.append({"n": "Eigener Sonnenstrom", "soll": "so viel wie möglich", "ist": f"{b['sonne']} %", "ok": True})
    elif b["ct"] < schnitt - 0.5:
        s = f"Von {zeit} kostet Strom im Schnitt {_z(b['ct'])} ct, sonst {_z(schnitt)} ct."
        G.append({"n": "Strompreis", "soll": f"unter {_z(schnitt)} ct", "ist": f"{_z(b['ct'])} ct", "ok": True})
    else:
        s = f"Zeit und Preis machen heute kaum einen Unterschied. Es läuft von {zeit}, damit es rechtzeitig fertig ist."
        G.append({"n": "Strompreis", "soll": "", "ist": f"{_z(b['ct'])} ct", "ok": True})
    if z == "auto" and ein.get("auto"):
        A = ein["auto"]
        G.append({"n": "Abfahrt", "soll": f"{A.get('ziel', '')} % bis {_uhr(A['bis'], R.tz)} Uhr".strip(), "ist": "wird erreicht" if not b.get("offen") else f"{_z(b['offen'])} kWh fehlen", "ok": not b.get("offen")})
    if z in ("ww", "heizung") and ein.get(z):
        G.append({"n": "Erlaubte Zeit", "soll": f"{int(ein[z]['von'])} bis {int(ein[z]['bis'])} Uhr", "ist": zeit, "ok": True})
    if b.get("ziel") and z == "ww":
        G.append({"n": "Höchstens", "soll": f"{_z(b['ziel'], 0)} °C", "ist": "eingehalten", "ok": True})
    if b.get("rang"):
        G.append({"n": "Reihenfolge", "soll": "", "ist": f"Platz {b['rang']} von {len(RANG) + 1}", "ok": True})
    return {"text": s, "gruende": G}


def satz(ein: dict[str, Any], B: list[dict[str, Any]], kurve: dict[str, Any], R: _Rechner) -> str:
    """Ein Satz oben auf der Seite."""
    N_ = {"ww": "Warmwasser", "auto": "das Auto", "heizung": "das Vorheizen", "akku": "den Akku", **{f"g:{g['id']}": {"wasch": "die Wäsche", "waschtro": "die Wäsche", "trockner": "den Trockner", "spuel": "den Abwasch"}.get(g.get("typ") or "", g["name"]) for g in ein.get("geraete") or []}}
    so = [N_.get(z, z) for z in dict.fromkeys(b["zeile"] for b in B if b["quelle"] == "sonne" and b["sonne"] >= 80 and b.get("voll", True))]
    if so:
        return "Die Sonne reicht für " + (", ".join(so[:-1]) + " und " + so[-1] if len(so) > 1 else so[0]) + "."
    ct = kurve["ct"]
    if any(kurve["da"]) and max(ct) - min(ct) >= 3:
        k = ct.index(min(ct))
        return f"{'Heute kommt wenig Sonne. ' if ein.get('pv') is not None else ''}Am günstigsten ist Strom um {_uhr(R.t0 + k * 3600, R.tz)} Uhr mit {_z(ct[k])} ct."
    if not [b for b in B if b["zeile"] != "akku"]:
        return "Heute lohnt es sich nicht, etwas zu verschieben. Alles läuft wie gewohnt."
    return "Die Sonne hilft heute mit, ganz reicht sie nicht."
