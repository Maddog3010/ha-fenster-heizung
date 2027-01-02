"""Energiebuch (Seite): was jedes Modul an Netzstrom gekostet hat, so aufgeteilt, dass die Summe dem Hausanschluss entspricht.

Quellen, jeweils Tageswerte mit dem Preis von damals:
  Hausanschluss   energiebuch.py / energiekosten.py (Bezug, Einspeisung, Akku aus dem Netz)
  Auto            Modul 8, Ladestatistik (Tag, an dem der Strom geflossen ist)
  Geräte          Modul 4, je Gerät
  Heizung und Luft  Modul 1: Luftentfeuchter und Elektroheizer (Leistungssensor aus der Statistik, sonst die Tageswerte des Moduls)
  Warmwasser      Modul 2: Zirkulationspumpe, Heizstab … (Hausfluss-Kachel, die danach benannt ist)
  Weitere Geräte  Verbraucher-Kacheln im Hausfluss, die in keinem anderen Modul stehen: aus der Statistik von Home Assistant je Stunde
                  gerechnet und als Tageswert im Energiebuch aufgehoben
  Übriges Haus    was danach übrig bleibt
Tageswerte bleiben 800 Tage. Fertige Monate werden mit allen Geräten aufgehoben (monate_sichern), damit auch ältere Jahre vergleichbar bleiben.
Regeln: nur Netzstrom kostet, jede kWh zählt einmal, der Rest bleibt sichtbar.
"""
from __future__ import annotations

import logging
import re
from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

SEITEN = ("bottom", "top", "left", "right")
_AUTO_BILD = re.compile(r"car|wallbox", re.I)
_AUTO_NAME = re.compile(r"\b(auto|e-?auto|wallbox|laden|ladestation|elektroauto)\b", re.I)
_PV, _BAT, _NET, _EXP, _IMP, _PVB, _NB = 0, 1, 2, 3, 6, 7, 9   # Stellen in energiebuch.FIELDS
FERTIG_NACH_H = 2     # so lange nach Mitternacht kann die Statistik des Vortags noch nachkommen
MAX_NACHTRAG_TAGE = 62
AUTO_TYPEN = ("eauto",)
GRUPPEN = ("gs", "fh", "ww", "ef")
_FH_NAME = re.compile(r"entfeucht|heizl(ü|ue)fter|elektroheiz|infrarotheiz|heizk(ö|oe)rper", re.I)
_WW_NAME = re.compile(r"zirkul|heizstab|warmwasser|boiler|durchlauferhitz", re.I)


def _einheit(attrs: Any) -> str:
    return str((attrs or {}).get("unit_of_measurement") or "").lower()


def kachel_quellen(nodes: dict[str, dict[str, Any]], attrs: Any, gs_devs: list[dict[str, Any]], wb_ents: list[str], wb_an: bool, m1: list[dict[str, Any]] | None = None, ww_an: bool = False) -> list[dict[str, Any]]:
    """Verbraucher-Kacheln, die kein anderes Modul zählt: [{"key", "name", "image", "ents", "art": "energie" | "leistung"}].

    attrs(Entität) liefert ihre Attribute oder None. Gleiche Regeln wie im Strom-Reiter: ein kWh-Zähler an der Kachel geht vor der Leistung.
    m1: Geräte aus Modul 1 (modul1_quellen). Eine Kachel für dasselbe Gerät entfällt. "z" ist die Zeile im Energiebuch."""
    m1 = m1 or []
    m1_ents, m1_arten = {e for q in m1 for e in q["ents"]}, {q["geraet"] for q in m1}
    gs_ents, gs_ids = {d.get("ent") for d in gs_devs if d.get("ent")}, {f"gs:{d.get('id')}" for d in gs_devs}
    out, da = [], set()
    for n in nodes.values():
        if not n.get("on") or n.get("flow") != "consume":
            continue
        gruppe = [e for e in n.get("group") or [] if e]
        ids = [e for e in [n.get("power"), *(n.get(s) for s in SEITEN), *gruppe] if e]
        if n.get("src") in gs_ids or gs_ents & set(ids):
            continue
        if wb_an and (n.get("src") == "wb" or set(wb_ents) & set(ids) or _AUTO_BILD.search(str(n.get("image") or "")) or _AUTO_NAME.search(str(n.get("name") or ""))):
            continue
        name = str(n.get("name") or "")
        fh, z = _FH_NAME.search(name), "ef"
        if m1_ents & set(ids) or (fh and ("entf" if "entf" in fh.group(0).lower() else "heiz") in m1_arten):
            continue   # steht schon in Modul 1
        if fh:
            z = "fh"
        elif ww_an and _WW_NAME.search(name):
            z = "ww"
        ents, art = [], "leistung"
        if gruppe:
            ents = gruppe
        else:
            for s in SEITEN:
                a = attrs(n.get(s)) if n.get(s) else None
                if a and _einheit(a) in ("wh", "kwh", "mwh") and str(a.get("state_class") or "").startswith("total"):
                    ents, art = [n[s]], "energie"
                    break
            else:
                for e in (n.get("power"), *(n.get(s) for s in SEITEN)):
                    if e and _einheit(attrs(e)) in ("w", "kw"):
                        ents = [e]
                        break
        key = "+".join(ents)
        if ents and key not in da:
            da.add(key)
            out.append({"key": key, "name": str(n.get("name") or "Gerät"), "image": str(n.get("image") or ""), "ents": ents, "art": art, "z": z})
    return [*m1, *out]


def modul1_quellen(entf: list[dict[str, Any]], heizer: list[dict[str, Any]], gs_devs: list[dict[str, Any]], geraet: Any) -> list[dict[str, Any]]:
    """Luftentfeuchter und Elektroheizer aus Modul 1. entf: [{"id", "name", "ent", "power", "tage": {Tag: kWh}}], heizer: dazu "tage": {Tag: [kWh, Solar]}.

    Was schon in Modul 4 steht, zählt nur dort: gleicher Sensor, gleiches Gerät in Home Assistant oder (Entfeuchter) derselbe Gerätetyp.
    geraet(Entität) liefert die Geräte-ID in Home Assistant oder None."""
    gs_ents = {d.get("ent") for d in gs_devs if d.get("ent")}
    gs_ids = {x for x in (geraet(e) for e in gs_ents) if x}
    gs_entf = any(d.get("typ") == "entf" for d in gs_devs)
    out = []
    for art, liste, bild in (("entf", entf, "hd:dehumid"), ("heiz", heizer, "hd:heater")):
        for d in liste:
            ents = [e for e in (d.get("ent"), d.get("power")) if e]
            if set(ents) & gs_ents or any(geraet(e) in gs_ids for e in ents) or (art == "entf" and gs_entf):
                continue
            q = {"key": d.get("power") or f"{art}:{d['id']}", "name": str(d.get("name") or ("Luftentfeuchter" if art == "entf" else "Elektroheizer")), "image": bild, "z": "fh", "geraet": art}
            out.append({**q, "ents": [d["power"]], "art": "leistung"} if d.get("power") else {**q, "ents": [], "art": "tage", "tage": d.get("tage") or {}})
    return out


def tag_zu_werten(w: Any, v: list[float] | None, k: list[float] | None) -> list[float] | None:
    """Tageswert eines Geräts → [Solar, Akku, Netz, Euro]. w: kWh (Herkunft wie das ganze Haus an diesem Tag) oder [kWh, davon Solar].
    Es gibt nur den Tag, deshalb zählt der Schnittpreis des Tages. None ohne Hauswert oder Preis."""
    if not v or not k:
        return None
    preis = k[2] / k[5] if k[5] > 0.0005 else k[0] / k[3] if k[3] > 0.0005 else None
    use = v[_PV] + v[_BAT] + v[_NET]
    if preis is None or use <= 0:
        return None
    if isinstance(w, (list, tuple)):
        kwh = max(0.0, float(w[0]))
        pv = min(kwh, max(0.0, float(w[1])))
        fremd = v[_BAT] + v[_NET]
        bat = (kwh - pv) * (v[_BAT] / fremd if fremd > 0 else 0.0)
    else:
        kwh = max(0.0, float(w))
        pv, bat = kwh * v[_PV] / use, kwh * v[_BAT] / use
    net = max(0.0, kwh - pv - bat)
    return [round(x, 5) for x in (pv, bat, net, net * preis)]


def stunden_zu_tag(kwh: dict[int, float], hours: dict[str, list[float]], khours: dict[str, list[float]], kday: list[float] | None) -> list[float] | None:
    """kWh je Stunde eines Geräts → [Solar, Akku, Netz, Euro] für den Tag. Herkunft und Preis kommen aus derselben Stunde des Hauses.
    None, wenn das Haus für den Tag keinen Preis kennt."""
    def preis(k: list[float] | None) -> float | None:
        if not k:
            return None
        return k[2] / k[5] if k[5] > 0.0005 else k[0] / k[3] if k[3] > 0.0005 else None
    tag = preis(kday)
    if tag is None:
        return None
    out = [0.0] * 4
    for h, e in kwh.items():
        if e <= 0:
            continue
        v = hours.get(str(h)) or [0.0] * 11
        use = v[_PV] + v[_BAT] + v[_NET]
        s, b = (v[_PV] / use, v[_BAT] / use) if use > 0 else (0.0, 0.0)
        net = e * max(0.0, 1 - s - b)
        p = preis(khours.get(str(h)))
        out[0] += e * s
        out[1] += e * b
        out[2] += net
        out[3] += net * (tag if p is None else p)
    return [round(x, 5) for x in out]


def _tage(start: str, end: str) -> list[str]:
    a, b = date.fromisoformat(start), date.fromisoformat(end)
    return [(a + timedelta(days=i)).isoformat() for i in range(max(0, min((b - a).days, 4000)))]


def sicht(start: str, end: str, days: dict[str, list[float]], kdays: dict[str, list[float]], voll_ab: str, auto: dict[str, dict[str, Any]] | None,
          gs_days: dict[str, dict[str, list[float]]], gs_devs: list[dict[str, Any]], kacheln: dict[str, dict[str, list[float]]], quellen: list[dict[str, Any]],
          vor: float = 0.0, feed: Any = None) -> dict[str, Any]:
    """Die Übersicht für start (inkl.) bis end (exkl.). voll_ab: erster Tag, den das Energiebuch von Anfang an gezählt hat.

    feed(Tag) → Vergütung in €/kWh: Dann zählt eigener Solarstrom mit der Vergütung, die er beim Einspeisen gebracht hätte (haus["entg"]).
    Die Summe aller Zeilen ist damit immer haus["bez"] + haus["entg"]."""
    haus = dict.fromkeys(("bez", "ver", "voll", "imp", "exp", "use", "est", "nb", "offen", "entg"), 0.0)
    kn = ("bez", "ver", "voll", "imp", "exp", "use", "est")
    g_auto = {}
    g = {i: {} for i in GRUPPEN}
    rows, akku, rest, rest_kwh, akku_kwh, ohne = [], 0.0, 0.0, 0.0, 0.0, 0
    akku_e = rest_e = 0.0
    namen = {str(d.get("id")): d for d in gs_devs}
    weg = {i for i, d in namen.items() if auto is not None and d.get("typ") in AUTO_TYPEN}   # das Auto zählt in Modul 8

    def dazu(g: dict[str, list[float]], k: str, kwh: float, eur: float, pv: float = 0.0, bat: float = 0.0) -> None:
        r = g.setdefault(k, [0.0] * 5)
        for i, x in enumerate((kwh, eur + pv * fd, pv, bat, (pv + bat) * wert - pv * fd)):   # wert: was eine kWh an diesem Tag im Schnitt gekostet hätte
            r[i] += x
        eigen[0] += pv
        eigen[1] += bat
        eigen[2] += (pv + bat) * wert

    rest_eigen = [0.0, 0.0, 0.0]
    for d in _tage(start, end):
        k, v = kdays.get(d), days.get(d)
        wert, eigen = (k[2] / k[5] if k[5] > 0.0005 else k[0] / k[3] if k[3] > 0.0005 else 0.0) if k else 0.0, [0.0, 0.0, 0.0]
        fd = max(0.0, float(feed(d))) if feed is not None else 0.0
        a = (auto or {}).get(d) or {}
        ab = float(a.get("bat", 0.0))   # Strom aus dem Hausakku: kein Netzstrom, eigener Posten
        ak, ae = max(0.0, float(a.get("grid", 0.0)) - ab), float(a.get("cost", 0.0))
        sk, se, sg = dict.fromkeys(GRUPPEN, 0.0), dict.fromkeys(GRUPPEN, 0.0), dict.fromkeys(GRUPPEN, 0.0)
        fz = a.get("veh") or {}
        summe = sum(float(v.get("kwh", 0.0)) for v in fz.values())
        for n, f in fz.items():
            teil = float(f.get("kwh", 0.0)) / summe if summe > 0 else 0.0
            dazu(g_auto, n, ak * teil, float(f.get("cost", 0.0)), float(a.get("pv", 0.0)) * teil, ab * teil)
        for i, r in (gs_days.get(d) or {}).items():
            if i in weg:
                continue
            sk["gs"], se["gs"] = sk["gs"] + r[2], se["gs"] + r[3]
            sg["gs"] += r[0]
            dazu(g["gs"], i, r[2], r[3], r[0], r[1])
        for q in quellen:
            r = (kacheln.get(d) or {}).get(q["key"])
            if r:
                i = q.get("z", "ef")
                sk[i], se[i] = sk[i] + r[2], se[i] + r[3]
                sg[i] += r[0]
                dazu(g[i], q["key"], r[2], r[3], r[0], r[1])
        ok = bool(k and v and d >= voll_ab)
        m, mk = ae + sum(se.values()), ak + sum(sk.values())
        c = e_bt = e_rest = 0.0
        if ok:
            for i, n in enumerate(kn):
                haus[n] += k[i]
            haus["nb"] += v[_NB]
            haus["offen"] += max(0.0, v[_IMP] - k[3])
            c = k[0] * v[_NB] / v[_IMP] if v[_IMP] > 0.0005 else 0.0
            akku, akku_kwh = akku + c, akku_kwh + v[_NB]
            rest += k[0] - c - m
            rest_kwh += v[_IMP] - v[_NB] - mk
            e_bt, e_rest = v[_PVB] * fd, max(0.0, v[_PV] - eigen[0]) * fd
            akku_e, rest_e = akku_e + e_bt, rest_e + e_rest
            for i, x in enumerate((v[_PV], v[_BAT], k[2] - k[0] + c)):
                rest_eigen[i] += x - eigen[i]
        elif m > 0.005 or mk > 0.05:
            ohne += 1
            haus["bez"] += m
            haus["imp"] += mk
        haus["entg"] += eigen[0] * fd + e_bt + e_rest
        rows.append({"d": d, "ok": ok, "w": [round(x, 4) for x in (ae + float(a.get("pv", 0.0)) * fd * bool(fz), *(se[i] + sg[i] * fd for i in GRUPPEN), c + e_bt, max(0.0, k[0] - c - m) + e_rest if ok else 0.0)]})

    def zeile(i: str, g: dict[str, list[float]], name: Any, bild: Any = None) -> dict[str, Any]:
        teile = [{"id": k, "name": name(k), "bild": bild(k) if bild else "", "kwh": round(r[0], 3), "eur": round(r[1], 4), "pv": round(r[2], 3), "bat": round(r[3], 3), "spar": round(r[4], 4)} for k, r in g.items() if sum(r) > 0.005]
        teile.sort(key=lambda x: -x["eur"])
        return {"id": i, "kwh": round(sum(r[0] for r in g.values()), 3), "eur": round(sum(r[1] for r in g.values()), 4), "teile": teile}

    qn = {q["key"]: q for q in quellen}
    z = [zeile("ev", g_auto, lambda k: k)] if auto is not None else []
    if gs_devs or g["gs"]:
        z.append(zeile("gs", g["gs"], lambda k: namen[k].get("name", "Gerät") if k in namen else "Früheres Gerät", lambda k: namen[k].get("typ", "") if k in namen else ""))
    for i in GRUPPEN[1:]:
        if any(q.get("z", "ef") == i for q in quellen):
            z.append(zeile(i, g[i], lambda k: qn[k]["name"], lambda k: qn[k]["image"]))
    if akku_kwh > 0.05 or akku_e > 0.005:
        z.append({"id": "bt", "kwh": round(akku_kwh, 3), "eur": round(akku + akku_e, 4), "teile": []})
    if z and z[0]["id"] == "ev":
        z[0]["vor"] = round(min(vor, sum(float(((auto or {}).get(d) or {}).get(q, 0.0)) for d in _tage(start, end) for q in ("pv", "grid"))), 3)
    toleranz = max(0.05, abs(haus["bez"]) * 0.01)
    mehr = round(-rest, 2) if rest < -toleranz else 0.0
    return {"start": start, "end": end, "haus": {k: round(x, 4) for k, x in haus.items()}, "zeilen": z,
            "rest": {"kwh": round(max(0.0, rest_kwh), 3), "eur": round(max(0.0, rest) + rest_e, 4), "pv": round(max(0.0, rest_eigen[0]), 3), "bat": round(max(0.0, rest_eigen[1]), 3), "spar": round(rest_eigen[2] - rest_e, 4)}, "mehr": mehr, "ohne": ohne, "tage": rows}


def zusammen(teile: list[dict[str, Any]], start: str, end: str) -> dict[str, Any]:
    """Mehrere Übersichten (aufgehobene Monate und frisch gerechnete Tage) zu einer."""
    haus: dict[str, float] = {}
    zeilen: dict[str, dict[str, Any]] = {}
    rest: dict[str, float] = {}
    rows: list[dict[str, Any]] = []
    mehr, ohne = 0.0, 0
    for r in teile:
        for k, x in r["haus"].items():
            haus[k] = haus.get(k, 0.0) + x
        for k, x in r["rest"].items():
            rest[k] = rest.get(k, 0.0) + x
        for z in r["zeilen"]:
            a = zeilen.setdefault(z["id"], {"id": z["id"], "kwh": 0.0, "eur": 0.0, "teile": {}})
            a["kwh"], a["eur"] = a["kwh"] + z["kwh"], a["eur"] + z["eur"]
            if "vor" in z:
                a.setdefault("vor", z["vor"])   # mitgebracht wird nur in den ersten Abschnitt
            for t in z["teile"]:
                b = a["teile"].setdefault(t["id"], {**t, **dict.fromkeys(("kwh", "eur", "pv", "bat", "spar"), 0.0)})
                b.update(name=t["name"], bild=t["bild"], **{k: b[k] + t[k] for k in ("kwh", "eur", "pv", "bat", "spar")})
        rows += r["tage"]
        mehr, ohne = mehr + r["mehr"], ohne + r["ohne"]
    folge = ("ev", *GRUPPEN, "bt")
    z = [{**x, "kwh": round(x["kwh"], 3), "eur": round(x["eur"], 4), "teile": sorted(x["teile"].values(), key=lambda t: -t["eur"])} for x in sorted(zeilen.values(), key=lambda x: folge.index(x["id"]))]
    return {"start": start, "end": end, "haus": {k: round(x, 4) for k, x in haus.items()}, "zeilen": z, "rest": {k: round(x, 4) for k, x in rest.items()}, "mehr": round(mehr, 2), "ohne": ohne, "tage": rows}


def sicht_mit(start: str, end: str, monate: dict[str, dict[str, Any]], grenze: str, **k: Any) -> dict[str, Any]:
    """Wie sicht(), aber Monate, die vor der Grenze (älteste Tageswerte) beginnen, kommen aus den aufgehobenen Monatssummen."""
    alt = [(a, b) for a, b in abschnitte(start, end, "monat") if a[8:] == "01" and b[8:] == "01" and a < grenze and a[:7] in monate]
    if not alt:
        return sicht(start, end, **k)
    art = "m" if k.get("feed") is not None else "o"
    out, ab = [], start
    for a, b in alt:
        if ab < a:
            out.append(sicht(ab, a, **k))
        m = monate[a[:7]][art]
        out.append({**m, "tage": [{"d": a, "ok": True, "mon": True, "w": m["w"]}]})
        ab = b
    if ab < end:
        out.append(sicht(ab, end, **k))
    return zusammen(out, start, end)


def monat_sichern(ym: str, k: dict[str, Any], feed: Any, weitere: list[dict[str, Any]]) -> dict[str, Any] | None:
    """Ein fertiger Monat zum Aufheben: Beträge ohne ("o") und mit ("m") entgangener Vergütung, dazu die weiteren Kosten. None ohne Werte."""
    a = f"{ym}-01"
    b = abschnitte(a, (date.fromisoformat(a) + timedelta(days=32)).isoformat(), "monat")[0][1]
    out: dict[str, Any] = {"wk": weitere}
    for art, f in (("o", None), ("m", feed)):
        r = sicht(a, b, **{**k, "feed": f})
        w = [round(sum(t["w"][i] for t in r["tage"]), 4) for i in range(len(r["tage"][0]["w"]))]
        out[art] = {**{x: r[x] for x in ("haus", "zeilen", "rest", "mehr", "ohne")}, "w": w}
    return out if out["o"]["haus"]["use"] > 0.05 or any(z["kwh"] > 0.05 for z in out["o"]["zeilen"]) else None


def abschnitte(start: str, end: str, je: str) -> list[tuple[str, str]]:
    """Zeitraum in Tage, Kalenderwochen, Monate oder Jahre teilen: [(von inkl., bis exkl.)]. Angebrochene Abschnitte am Rand bleiben kurz."""
    out: list[tuple[str, str]] = []
    a, b = date.fromisoformat(start), date.fromisoformat(end)
    while a < b:
        n = {"tag": a + timedelta(days=1), "woche": a + timedelta(days=7 - a.weekday()), "monat": (a.replace(day=1) + timedelta(days=32)).replace(day=1),
             "jahr": date(a.year + 1, 1, 1)}[je]
        out.append((a.isoformat(), min(n, b).isoformat()))
        a = n
    return out


def werte_von(r: dict[str, Any]) -> dict[str, list[float]]:
    """Übersicht → {Modul oder "Modul:Gerät": [Euro, Netz, Solar, Akku, Ersparnis]}. Den Akku aus dem Netz zu laden, kostet: Das zählt gegen die Ersparnis."""
    out: dict[str, list[float]] = {}
    for z in r["zeilen"]:
        if z["id"] == "bt":
            out["bt"] = [z["eur"], z["kwh"], 0.0, 0.0, -z["eur"]]
            continue
        g = [0.0] * 5
        for t in z["teile"]:
            w = [t["eur"], t["kwh"], t["pv"], t["bat"], t["spar"]]
            out[f"{z['id']}:{t['id']}"] = w
            g = [x + y for x, y in zip(g, w)]
        out[z["id"]] = [round(x, 4) for x in g]
    q = r["rest"]
    out["rest"] = [q["eur"], q["kwh"], q["pv"], q["bat"], q["spar"]]
    return {k: w for k, w in out.items() if any(abs(x) > 0.0005 for x in w)}


def weitere_werte(L: list[dict[str, Any]]) -> dict[str, list[float]]:
    """Weitere Kosten für die Auswertung: nur Euro, ohne kWh."""
    out = {f"wk:{x['id']}": [x["eur"], 0.0, 0.0, 0.0, 0.0] for x in L}
    return {"wk": [round(sum(x["eur"] for x in L), 4), 0.0, 0.0, 0.0, 0.0], **out} if L else {}


def je_uhrzeit(tage: list[str], hours: dict[str, dict[str, list[float]]], khours: dict[str, dict[str, list[float]]]) -> tuple[list[dict[str, Any]], int]:
    """Das ganze Haus nach Uhrzeit, über alle Tage summiert. Module gibt es nicht je Stunde. Zweiter Wert: Tage mit Stundenwerten."""
    s, n = [[0.0] * 5 for _ in range(24)], 0
    for d in tage:
        kh, hh = khours.get(d) or {}, hours.get(d) or {}
        n += bool(kh)
        for h, k in kh.items():
            v = hh.get(h) or [0.0] * 11
            for i, x in enumerate((k[0], k[3], v[_PV], v[_BAT], k[2] - k[0])):
                s[int(h)][i] += x
    return [{"s": str(h), "w": {"alle": [round(x, 4) for x in r]}} for h, r in enumerate(s)], n


# ------------------------------------------------------------ Home Assistant
def _teile(hass: HomeAssistant) -> dict[str, Any]:
    s = hass.data.get(DOMAIN, {})
    gs, wb, ef = s.get("geraete"), s.get("wallbox"), s.get("fluss")
    devs = list(gs._cfg().get("devices") or []) if gs is not None and gs.active() else []
    wb_an = wb is not None and wb.configured()
    w = (wb.cfg.get("wbx") or {}) if wb_an else {}
    ents = [x for x in ((w.get("ent") or {}).get(r) for r in ("power", "energy", "total")) if x] if w.get("kind") == "ha" else []

    def attrs(e: str) -> Any:
        st = hass.states.get(e) if e else None
        return st.attributes if st is not None else None
    try:
        m1 = _modul1(hass, s, devs)
    except Exception:  # noqa: BLE001 - dann stehen diese Geräte im übrigen Haus
        _LOGGER.debug("Energiebuch: Modul 1 nicht lesbar", exc_info=True)
        m1 = []
    ww = s.get("wasser")
    q = kachel_quellen((getattr(ef, "cfg", None) or {}).get("nodes") or {}, attrs, devs, ents, wb_an, m1, ww is not None and ww.active())
    return {"gs": gs, "devs": devs, "wb": wb if wb_an else None, "quellen": q}


def _modul1(hass: HomeAssistant, s: dict[str, Any], devs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    from homeassistant.helpers import entity_registry as er  # noqa: PLC0415
    reg = er.async_get(hass)

    def geraet(e: str) -> str | None:
        r = reg.async_get(e) if e else None
        return r.device_id if r is not None else None
    lf, hz = s.get("entfeuchter"), s.get("heizer")
    entf = [{"id": d["id"], "name": d["name"], "ent": d["ent"], "power": d["power"], "tage": {t: float(x.get("kwh") or 0) for t, x in lf._ds(d["id"])["days"].items()}}
            for d in lf.cfg["devs"] if d.get("ent")] if lf is not None else []
    heizer = []
    for h in hz.st["heaters"] if hz is not None else []:
        c = hz._ctrl(h["room"])
        if c is None:
            continue
        x, raum = c.heater, hz._entry(h["room"])
        heizer.append({"id": h["id"], "name": f"{h['name'] or 'Elektroheizer'} ({raum.title})" if raum is not None and raum.title not in str(h["name"]) else h["name"], "ent": (h.get("cfg") or {}).get("htr_entity") or "", "power": "",
                       "tage": {**{t: v[:2] for t, v in x.history.items() if len(v) >= 2}, x._day: [x.kwh, x.pv_kwh]}})
    return modul1_quellen(entf, heizer, devs, geraet)


async def kacheln_nachtragen(hass: HomeAssistant, eb: Any, tage: list[str], quellen: list[dict[str, Any]] | None = None) -> int:
    """Tageswerte der Hausfluss-Kacheln aus der Stunden-Statistik holen. Abgeschlossene Tage nur einmal, heute immer neu."""
    quellen = _teile(hass)["quellen"] if quellen is None else quellen
    jetzt = dt_util.now()
    offen = (jetzt - timedelta(hours=FERTIG_NACH_H)).strftime("%Y-%m-%d")   # ab diesem Tag kann noch etwas nachkommen
    fehlt = [d for d in tage if d in eb.hours and d in eb.kdays and (d >= offen or any(q["key"] not in eb.kacheln.get(d, {}) and (q["art"] != "tage" or d in q["tage"]) for q in quellen))]
    if not quellen or not fehlt:
        return 0
    from homeassistant.components.recorder import get_instance  # noqa: PLC0415
    from homeassistant.components.recorder.statistics import statistics_during_period  # noqa: PLC0415
    tz = dt_util.DEFAULT_TIME_ZONE
    a = datetime.fromisoformat(min(fehlt)).replace(tzinfo=tz)
    b = min(datetime.fromisoformat(max(fehlt)).replace(tzinfo=tz) + timedelta(days=1), jetzt)
    ids = {e for q in quellen for e in q["ents"]}
    res = {} if not ids else await get_instance(hass).async_add_executor_job(statistics_during_period, hass, a, b, ids, "hour", {"energy": "kWh", "power": "W"}, {"mean", "change"})
    je: dict[str, dict[str, dict[int, float]]] = {}   # Quelle → Tag → Stunde → kWh
    for q in quellen:
        for e in q["ents"]:
            for x in res.get(e) or []:
                w = x.get("change") if q["art"] == "energie" else None if x.get("mean") is None else abs(float(x["mean"])) / 1000
                if w is None:
                    continue
                t = x.get("start")
                lt = datetime.fromtimestamp(t.timestamp() if hasattr(t, "timestamp") else float(t), tz)
                s = je.setdefault(q["key"], {}).setdefault(lt.strftime("%Y-%m-%d"), {})
                s[lt.hour] = s.get(lt.hour, 0.0) + max(0.0, float(w))
    n = 0
    for d in fehlt:
        for q in quellen:
            if q["art"] == "tage":
                r = tag_zu_werten(q["tage"][d], eb.days.get(d), eb.kdays.get(d)) if d in q["tage"] else None
            else:
                r = stunden_zu_tag((je.get(q["key"]) or {}).get(d) or {}, eb.hours.get(d) or {}, eb.khours.get(d) or {}, eb.kdays.get(d))
            if r is None:
                continue
            if d >= offen:   # heute (und kurz nach Mitternacht gestern) kommt noch etwas dazu: nur merken, nicht als fertig aufheben
                eb.kacheln_offen.setdefault(d, {})[q["key"]] = r
            elif r != (eb.kacheln.get(d) or {}).get(q["key"]):
                eb.kacheln.setdefault(d, {})[q["key"]] = r
                n += 1
    for d in [d for d in eb.kacheln_offen if d < offen]:
        del eb.kacheln_offen[d]
    return n


async def _quelle(hass: HomeAssistant, eb: Any, start: str, end: str) -> tuple[dict[str, Any], str, str, dict[str, Any]]:
    """Alles, was sicht() braucht: Module, letzter Tag (exkl.), erster voll gezählter Tag, Werte."""
    t = _teile(hass)
    morgen = (dt_util.now() + timedelta(days=1)).strftime("%Y-%m-%d")
    bis = min(end, morgen)
    try:
        await kacheln_nachtragen(hass, eb, _tage(start, bis)[-MAX_NACHTRAG_TAGE:], t["quellen"])
    except Exception:  # noqa: BLE001 - ohne Statistik fehlen nur die weiteren Geräte
        _LOGGER.debug("Energiebuch: Kacheln aus der Statistik fehlgeschlagen", exc_info=True)
    voll = eb.erster_tag() or "9999"
    wb = t["wb"]
    k = {"days": eb.days, "kdays": eb.kdays, "voll_ab": voll, "auto": (wb._st.get("days") or {}) if wb is not None else None, "gs_days": t["gs"].days if t["devs"] else {},
         "gs_devs": t["devs"], "kacheln": {**eb.kacheln, **eb.kacheln_offen}, "quellen": t["quellen"]}
    return t, bis, voll, k


def _feed(hass: HomeAssistant, eb: Any) -> Any:
    """Vergütung je Tag in €/kWh: aus den Kosten des Tages, sonst laut Vertrag oder Haus-Werten."""
    from . import energiekosten as K  # noqa: PLC0415
    merk: dict[str, float] = {}

    def f(d: str) -> float:
        if d not in merk:
            k = eb.kdays.get(d)
            merk[d] = k[1] / k[4] if k and k[4] > 0.05 else K.feed_ct(hass, datetime.fromisoformat(d)) / 100
        return merk[d]
    return f


def _grenze() -> str:
    from .energiebuch import KEEP_DAYS  # noqa: PLC0415
    return (dt_util.now() - timedelta(days=KEEP_DAYS)).strftime("%Y-%m-%d")


def weitere_mit(summen: Any, monate: dict[str, dict[str, Any]], grenze: str, start: str, end: str) -> list[dict[str, Any]]:
    """Weitere Kosten: Verträge und Belege bleiben in ihren Modulen stehen und werden immer frisch gerechnet: summen(start, end). In aufgehobenen
    Monaten zählt die Summe von damals, wenn ein Modul seine alten Einträge inzwischen gelöscht hat."""
    g = {x["id"]: dict(x) for x in summen(start, end)}
    for a, b in abschnitte(start, end, "monat"):
        wk = (monate.get(a[:7]) or {}).get("wk") or []
        if a[8:] != "01" or b[8:] != "01" or a >= grenze or not wk:
            continue
        jetzt = {x["id"]: x["eur"] for x in summen(a, b)}
        for x in wk:
            mehr = x["eur"] - jetzt.get(x["id"], 0.0)
            if mehr > 0.005:
                y = g.setdefault(x["id"], {**x, "eur": 0.0})
                y["eur"] = round(y["eur"] + mehr, 4)
    return sorted(g.values(), key=lambda x: -x["eur"])


def _weitere(S: dict[str, Any], eb: Any, start: str, end: str) -> list[dict[str, Any]]:
    from . import energiebuch_weitere as W  # noqa: PLC0415
    return weitere_mit(lambda a, b: W.summen(S, a, b), eb.monate, _grenze(), start, end)


async def monate_sichern(hass: HomeAssistant, eb: Any) -> int:
    """Einmal am Tag: abgeschlossene Monate aufheben. Die letzten beiden immer neu, weil Preise und Geräte noch nachkommen können."""
    jetzt = dt_util.now()
    heute, grenze = jetzt.strftime("%Y-%m-%d"), _grenze()
    if eb.mon_tag == heute:
        return 0
    da = sorted({d[:7] for d in eb.kdays if d[:7] < heute[:7] and f"{d[:7]}-01" >= grenze})
    offen = [m for m in da if m not in eb.monate or m in da[-2:]]
    n = 0
    if offen:
        from . import energiebuch_weitere as W  # noqa: PLC0415
        _t, _b, voll, k = await _quelle(hass, eb, f"{offen[0]}-01", heute)
        S, feed = W.quelle(hass, voll if voll != "9999" else ""), _feed(hass, eb)
        for ym in offen:
            a, b = abschnitte(f"{ym}-01", heute, "monat")[0]
            m = monat_sichern(ym, k, feed, W.summen(S, a, b))
            if m is not None and m != eb.monate.get(ym):
                eb.monate[ym] = m
                n += 1
    eb.mon_tag = heute
    return n


async def auswertung(hass: HomeAssistant, eb: Any, start: str, end: str, je: str) -> dict[str, Any]:
    """Frei gewählter Zeitraum in Abschnitten, je Modul und Gerät. Rechnet mit derselben sicht() wie die Übersicht, damit beide dieselben Beträge zeigen."""
    lang = (date.fromisoformat(end) - date.fromisoformat(start)).days > 800
    if lang:   # „die ganze Zeit“: beim ersten Monat mit Werten anfangen
        erste = [d for d in (eb.erster_tag(), min(eb.kdays, default=""), min(eb.monate, default="")) if d]
        start = max(start, min(erste)[:7] + "-01") if erste else end[:7] + "-01"
    t, bis, voll, k = await _quelle(hass, eb, start, end)
    k["feed"], grenze = _feed(hass, eb) if eb.entg else None, _grenze()
    auto, namen = k["auto"], {}
    for n in sorted({n for a in (auto or {}).values() for n in a.get("veh") or {}}):
        namen[f"ev:{n}"] = [n, ""]
    for d in t["devs"]:
        if not (auto is not None and d.get("typ") in AUTO_TYPEN):
            namen[f"gs:{d.get('id')}"] = [str(d.get("name") or "Gerät"), str(d.get("typ") or "")]
    for q in t["quellen"]:
        namen[f"{q['z']}:{q['key']}"] = [q["name"], q["image"]]
    ab = {"alle": voll if voll != "9999" else "", "ev": min(auto) if auto else "", "gs": min(k["gs_days"]) if k["gs_days"] else "",
          **{i: min((d for d, x in k["kacheln"].items() if any(q["z"] == i and q["key"] in x for q in t["quellen"])), default="") for i in GRUPPEN[1:]}, "uhr": min(eb.khours) if eb.khours else ""}
    for ym, m in eb.monate.items():   # Geräte, die es nur noch in aufgehobenen Monaten gibt
        if f"{ym}-01" < grenze and f"{ym}-01" >= start:
            for z in m["o"]["zeilen"]:
                for x in z["teile"]:
                    namen.setdefault(f"{z['id']}:{x['id']}", [x["name"], x["bild"]])
                if z["id"] in ab:
                    ab[z["id"]] = min(x for x in (ab[z["id"]], f"{ym}-01") if x)
    g = sicht_mit(start, bis, eb.monate, grenze, **k)
    from . import energiebuch_weitere as W  # noqa: PLC0415
    S = W.quelle(hass, voll if voll != "9999" else "")
    ab["wk"] = S["ab"]
    for a in {x["art"] for x in (*S["lauf"], *S["einzeln"])}:
        namen[f"wk:{a}"] = [W.ART[a], ""]
    out = {"ok": eb.ok, "start": start, "end": bis, "je": je, "ab": ab, "namen": namen, "ohne": g["ohne"], "mehr": g["mehr"], "offen": g["haus"]["offen"], "est": g["haus"]["est"], "use": g["haus"]["use"], "entg": eb.entg}
    if je == "uhrzeit":
        out["b"], out["tage"] = je_uhrzeit([d for d in _tage(start, bis) if d >= voll], eb.hours, eb.khours)
    else:
        out["b"] = [{"s": a, "w": {**werte_von(sicht_mit(a, b, eb.monate, grenze, **k)), **weitere_werte(_weitere(S, eb, a, b))}} for a, b in abschnitte(start, bis, je)]
    return out


async def uebersicht(hass: HomeAssistant, eb: Any, start: str, end: str, ladungen: bool = False) -> dict[str, Any]:
    t, bis, voll, k = await _quelle(hass, eb, start, end)
    wb, vor = t["wb"], 0.0
    if wb is not None:
        from .wallbox_plan import mitgebracht  # noqa: PLC0415
        vor = mitgebracht(wb._st, start)
    k["feed"] = _feed(hass, eb) if eb.entg else None
    r = sicht_mit(start, bis, eb.monate, _grenze(), **k, vor=vor)
    if ladungen and wb is not None:   # für den Bericht: Ladungen, die im Zeitraum begonnen haben, wie im Ladenachweis
        r["ladungen"] = sorted(({k: s.get(k) for k in ("start", "kwh", "pv", "cost", "veh")} for s in wb._st.get("sessions") or [] if start <= str(s.get("start", ""))[:10] < bis), key=lambda s: s["start"])
    from . import energiebuch_weitere as W  # noqa: PLC0415
    r["weitere"] = _weitere(W.quelle(hass, voll if voll != "9999" else ""), eb, start, bis)
    if len(r["tage"]) == 1:   # ein Tag: Kosten des Hauses je Stunde
        kh = eb.khours.get(start) or {}
        r["stunden"] = [round((kh.get(str(h)) or [0.0])[0], 4) if str(h) in kh else None for h in range(24)]
    return {"ok": eb.ok, "erster": voll if voll != "9999" else "", "entg": eb.entg, **r}
