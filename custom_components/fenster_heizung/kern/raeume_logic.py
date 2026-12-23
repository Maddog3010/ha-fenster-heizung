"""next2 N9 – die eine Raumliste des Hauses (rein, ohne Home Assistant).

Ein Raum: {"id", "name", "etage", "bereich" (Bereich in Home Assistant), "bild", "m2", "hoehe" (cm), "richtung" (Fenster), "heizung" (Eintrag in
Modul 1 oder ""), "weg" (Fluchtweg fürs Notfall-Blatt), "riss" (Grundriss, siehe riss_logic.py, oder None)}. Räume ohne Heizung und Fenster sind erlaubt und kommen in Modul 1 nicht vor.
Geräte: „zu“ ordnet eine Entität von Hand einem Raum zu ("-" = keinem). Sonst gilt Modul 1, danach der Bereich in Home Assistant.
Umzug: Räume aus Modul 1, dem früheren Grundriss und den Bereichen werden einmal zusammengeführt. Die ID aus dem Grundriss bleibt
erhalten, damit die Raum-Sensoren ihre Namen und ihren Verlauf behalten.
"""
from __future__ import annotations

import math
import re
from typing import Any

BILDER = ("wohnen", "kueche", "bad", "schlafen", "kind", "buero", "flur", "keller", "garage", "aussen", "raum")
RICHTUNGEN = ("", "N", "NO", "O", "SO", "S", "SW", "W", "NW")
MAX_RAEUME, MAX_ETAGEN, MAX_ZU, TAGE_WEG = 60, 12, 600, 30
_ID = re.compile(r"^[A-Za-z0-9_\-]{1,40}$")
_ENT = re.compile(r"^[a-z_]+\.[a-z0-9_]+$")
_ART = (("bad", r"bad|dusch|\bwc\b|toilet|sauna"), ("kueche", r"k[üu]e?che|speise|vorrat"), ("schlafen", r"schlaf|g[äa]e?ste|eltern"),
        ("kind", r"kind|spiel|baby|jugend"), ("buero", r"b[üu]e?ro|arbeit|office|homeoffice"), ("garage", r"garage|carport|werkstatt"),
        ("aussen", r"terrasse|balkon|garten|au(ß|ss)en|hof|einfahrt|loggia"), ("keller", r"keller|heizung|technik|hauswirtsch|\bhwr\b|wasch|abstell|lager|dachboden|speicher"),
        ("flur", r"flur|diele|treppe|gang|eingang|garderobe"), ("wohnen", r"wohn|ess|kamin|lounge"))


def norm(s: Any) -> str:
    return re.sub(r"zimmer|raum|[^a-zäöüß0-9]", "", str(s or "").lower()) or re.sub(r"[^a-zäöüß0-9]", "", str(s or "").lower())


def bild_fuer(name: str) -> str:
    n = str(name or "").lower()
    return next((k for k, m in _ART if re.search(m, n)), "raum")


def _zahl(v: Any, lo: float, hi: float, nach: int = 1) -> float:
    try:
        f = float(str(v).replace(",", "."))
    except (TypeError, ValueError):
        return 0.0
    return round(f, nach) if math.isfinite(f) and lo <= f <= hi else 0.0


def raum_sauber(r: Any) -> dict[str, Any] | None:
    if not isinstance(r, dict) or not _ID.match(str(r.get("id") or "")):
        return None
    name = str(r.get("name") or "").strip()[:40]
    if not name:
        return None
    t = lambda k, n: str(r.get(k) or "").strip()[:n]  # noqa: E731
    return {"id": str(r["id"]), "name": name, "etage": t("etage", 40), "bereich": t("bereich", 64), "bild": r.get("bild") if r.get("bild") in BILDER else bild_fuer(name),
            "m2": _zahl(r.get("m2"), 0.5, 1000), "wm2": _zahl(r.get("wm2"), 0, 1000), "fm2": _zahl(r.get("fm2"), 0, 200, 2), "hoehe": int(_zahl(r.get("hoehe"), 150, 800, 0)), "richtung": r.get("richtung") if r.get("richtung") in RICHTUNGEN else "",
            "heizung": t("heizung", 64), "weg": t("weg", 80), "riss": r["riss"] if isinstance(r.get("riss"), dict) else None}


def sauber(d: Any) -> dict[str, Any]:
    d = d if isinstance(d, dict) else {}
    raeume, ids, hz = [], set(), set()
    for x in d.get("raeume") or []:
        r = raum_sauber(x)
        if r is None or r["id"] in ids or len(raeume) >= MAX_RAEUME:
            continue
        if r["heizung"] in hz:
            r["heizung"] = ""
        ids.add(r["id"])
        if r["heizung"]:
            hz.add(r["heizung"])
        raeume.append(r)
    et, eids = [], set()
    for e in d.get("etagen") or []:
        if isinstance(e, dict) and _ID.match(str(e.get("id") or "")) and e["id"] not in eids and len(et) < MAX_ETAGEN:
            eids.add(e["id"])
            et.append({"id": str(e["id"]), "name": str(e.get("name") or "Etage").strip()[:40] or "Etage", "stufe": int(_zahl(e.get("stufe"), -5, 20, 0))})
    for r in raeume:
        if r["etage"] not in eids:
            r["etage"] = ""
    weg = [{"raum": raum_sauber(w.get("raum")), "t": float(w.get("t") or 0), "wer": str(w.get("wer") or "")[:40], "zu": [e for e in w.get("zu") or [] if isinstance(e, str)]}
           for w in d.get("weg") or [] if isinstance(w, dict) and raum_sauber(w.get("raum"))]
    zu = {k: str(v) for k, v in (d.get("zu") or {}).items() if isinstance(k, str) and _ENT.match(k) and (v == "-" or v in ids)} if isinstance(d.get("zu"), dict) else {}
    n = d.get("notfall") if isinstance(d.get("notfall"), dict) else {}
    fragen = [f for f in d.get("fragen") or [] if isinstance(f, dict) and f.get("id") and f.get("art") in ("gleich", "eigen") and f.get("raum") in ids]
    return {"raeume": raeume, "etagen": sorted(et, key=lambda e: e["stufe"]), "zu": dict(list(zu.items())[:MAX_ZU]), "weg": weg, "fragen": fragen,
            "umzug": str(d.get("umzug") or ""), "sensoren": bool(d.get("sensoren")), "rissda": bool(d.get("rissda")), "anteil": d.get("anteil") if d.get("anteil") in (25, 50) else 0, "sicherung": str(d.get("sicherung") or ""),
            "notfall": {k: str(n.get(k) or "").strip()[:160] for k in ("adresse", "treffpunkt", "absperren", "kontakt")}}


# ---------------------------------------------------------------- Umzug
def flaeche(r: dict[str, Any], scale: float) -> float:
    """Fläche eines Raums im früheren Plan in m² (Vieleck oder Rechteck)."""
    p = r.get("pts")
    try:
        if isinstance(p, list) and len(p) >= 3:
            q = [(float(a[0]), float(a[1])) for a in p]
            a = abs(sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))) / 2
        else:
            a = float(r.get("w") or 0) * float(r.get("h") or 0)
    except (TypeError, ValueError, IndexError):
        return 0.0
    return round(a / (scale * scale), 1) if scale > 0 else 0.0


def wohnflaeche(r: dict[str, Any], scale: float) -> float:
    """Mit Dachschräge nach Wohnflächenverordnung (unter 1 m Höhe 0 %, 1–2 m 50 %, ab 2 m 100 %), sonst Grundfläche."""
    gf = flaeche(r, scale)
    if not (r.get("dn") and r.get("sd") and r.get("hh")) or scale <= 0:
        return gf
    ln = float(r.get("h" if r["sd"] in ("n", "s") else "w") or 0) / scale * 100
    tan, n, wf = math.tan(math.radians(r["dn"])), 200, 0.0
    for i in range(n):
        h = min(r["hh"], (r.get("kn") or 0) + (i + 0.5) / n * ln * tan)
        wf += (0 if h < 100 else 0.5 if h < 200 else 1.0) / n
    return round(gf * wf, 1)


def plan_raum(plan: dict[str, Any], i: dict[str, Any], name: bool = False) -> str:
    """Raum des früheren Plans, in dem ein Element steht (ID oder Name), leer wenn keiner."""
    x, y = float(i.get("x") or 0) + float(i.get("w") or 0) / 2, float(i.get("y") or 0) + float(i.get("h") or 0) / 2
    for r in plan.get("items") or []:
        if r.get("t") != "r" or r.get("fl") != i.get("fl"):
            continue
        p = r.get("pts")
        if isinstance(p, list) and len(p) >= 3:
            drin = False
            for k, a in enumerate(p):
                b = p[(k + 1) % len(p)]
                if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / ((b[1] - a[1]) or 1e-9) + a[0]:
                    drin = not drin
        else:
            drin = r.get("x", 0) <= x <= r.get("x", 0) + r.get("w", 0) and r.get("y", 0) <= y <= r.get("y", 0) + r.get("h", 0)
        if drin:
            return str(r.get("n") if name else r.get("id") or "")
    return ""


def umzug(m1: list[dict[str, Any]], plan: list[dict[str, Any]], etagen: list[dict[str, Any]], bereiche: dict[str, dict[str, Any]]) -> dict[str, Any]:
    """Zusammenführen. m1: [{id, name, bereich, m2}], plan: [{id, name, etage, m2, hoehe, richtung, bereich, m1}], bereiche: {id: {name, etage}}.
    Gibt eine fertige Raumliste zurück, dazu Fragen, wo zwei Lesarten möglich sind. Vorbelegt ist immer die Antwort, die nichts verliert."""
    offen, raeume, fragen = {p["id"]: p for p in plan}, [], []
    eig = {e["id"] for e in etagen}

    def bauen(rid: str, m: dict[str, Any] | None, p: dict[str, Any] | None) -> dict[str, Any]:
        b = (m or {}).get("bereich") or (p or {}).get("bereich") or ""
        et = (p or {}).get("etage") or (bereiche.get(b) or {}).get("etage") or ""
        name = (m or p or {}).get("name") or ""
        return {"id": rid, "name": name, "etage": et if et in eig else "", "bereich": b if b in bereiche else "", "bild": bild_fuer(name),
                "m2": (m or {}).get("m2") or (p or {}).get("m2") or 0, "wm2": (p or {}).get("wm2") or 0, "fm2": (p or {}).get("fm2") or 0, "hoehe": (p or {}).get("hoehe") or 0, "richtung": (p or {}).get("richtung") or "",
                "heizung": (m or {}).get("id") or "", "weg": ""}

    def nimm(m: dict[str, Any], frei: bool) -> tuple[dict[str, Any] | None, bool]:
        L = list(offen.values())
        k = next((p for p in L if p.get("m1") == m["id"]), None)                                   # von Hand verbunden
        if k is not None:
            return k, False
        L = [p for p in L if not p.get("m1")]
        g = [p for p in L if norm(p["name"]) == norm(m["name"])]
        k = next((p for p in g if m.get("bereich") and p.get("bereich") == m["bereich"]), None) or (g[0] if len(g) == 1 else None)
        if k is not None:
            return k, False
        if frei and m.get("bereich"):
            k = next((p for p in L if p.get("bereich") == m["bereich"]), None)
            return k, k is not None                                                             # gleicher Bereich, anderer Name
        return None, False

    paar: dict[str, tuple[dict[str, Any] | None, bool]] = {}
    for frei in (False, True):   # erst alle sicheren Paare, dann die über den Bereich
        for m in m1:
            if m["id"] in paar and paar[m["id"]][0] is not None:
                continue
            p, frage = nimm(m, frei)
            paar[m["id"]] = (p, frage)
            if p is not None:
                offen.pop(p["id"])
    for m in m1:
        p, frage = paar[m["id"]]
        r = bauen(p["id"] if p else f"r_{m['id']}"[:40], m, p)
        raeume.append(r)
        if frage and p is not None:
            fragen.append({"id": f"g_{p['id']}", "art": "gleich", "raum": r["id"], "a": m["name"], "b": p["name"], "alt": bauen(f"p_{p['id']}"[:40], None, p)})
    for p in offen.values():
        r = bauen(p["id"], None, p)
        raeume.append(r)
        if not r["bereich"]:
            fragen.append({"id": f"e_{p['id']}", "art": "eigen", "raum": r["id"], "a": p["name"], "b": "", "alt": None})
    return {"raeume": raeume, "etagen": etagen, "fragen": fragen}


def antworten(d: dict[str, Any], antwort: dict[str, bool]) -> dict[str, Any]:
    """Fragen des Umzugs beantworten: {Frage: True (Vorschlag behalten) oder False}. Unbeantwortete behalten den Vorschlag."""
    out = {**d, "raeume": [dict(r) for r in d["raeume"]], "zu": dict(d["zu"])}
    for f in d["fragen"]:
        if antwort.get(f["id"], True):
            continue
        r = next((x for x in out["raeume"] if x["id"] == f["raum"]), None)
        if r is None:
            continue
        if f["art"] == "eigen":
            out["raeume"].remove(r)
        elif f.get("alt"):   # doch zwei Räume: Größe und Lage gehören zum Raum aus dem Grundriss
            out["raeume"].append({**f["alt"], "heizung": "", "bereich": ""})
            r.update(m2=0, wm2=0, fm2=0, hoehe=0, richtung="")
    out["fragen"] = []
    return sauber(out)


# ---------------------------------------------------------------- Geräte je Raum
def raum_von(d: dict[str, Any], ent: str, m1: dict[str, str], ent_bereich: dict[str, str]) -> str:
    """Raum einer Entität. m1: Entität → Eintrag in Modul 1 (Fenster, Thermostate)."""
    z = d["zu"].get(ent)
    if z == "-":
        return ""
    if z:
        return z
    e = m1.get(ent)
    if e:
        r = next((r["id"] for r in d["raeume"] if r["heizung"] == e), "")
        if r:
            return r
    b = ent_bereich.get(ent)
    return next((r["id"] for r in d["raeume"] if r["bereich"] == b), "") if b else ""


def index(d: dict[str, Any], m1: dict[str, str], ent_bereich: dict[str, str]) -> dict[str, str]:
    """Wie raum_von, aber für alle Entitäten auf einmal."""
    nach_h = {r["heizung"]: r["id"] for r in d["raeume"] if r["heizung"]}
    nach_b: dict[str, str] = {}
    for r in d["raeume"]:
        if r["bereich"]:
            nach_b.setdefault(r["bereich"], r["id"])
    out = {e: nach_b[b] for e, b in ent_bereich.items() if b in nach_b}
    out.update({e: nach_h[h] for e, h in m1.items() if h in nach_h})
    for e, z in d["zu"].items():
        if z == "-":
            out.pop(e, None)
        else:
            out[e] = z
    return out


def vorschlaege(d: dict[str, Any], bereiche: dict[str, dict[str, Any]], geraete: dict[str, list[str]]) -> list[dict[str, Any]]:
    """Bereiche in Home Assistant, die noch kein Raum sind (mit Zahl der passenden Geräte)."""
    da, namen = {r["bereich"] for r in d["raeume"]}, {norm(r["name"]) for r in d["raeume"]}
    return [{"bereich": b, "name": x["name"], "etage": x.get("etage") or "", "bild": bild_fuer(x["name"]), "geraete": geraete.get(b, [])}
            for b, x in sorted(bereiche.items(), key=lambda q: q[1]["name"].lower()) if b not in da and norm(x["name"]) not in namen]


# ---------------------------------------------------------------- Lage eines Raums
def _k(v: float, n: int = 1) -> str:
    return f"{v:.{n}f}".replace(".", ",")


def note(t: float | None, soll: float | None, feuchte: float | None, co2: float | None = None) -> float | None:
    """Komfort-Note jetzt, 1 (sehr gut) bis 6: Abstand zur Wunschtemperatur, Feuchte 40–60 %, CO₂. Das schlechteste Fach zählt doppelt."""
    f = []
    if t is not None and soll is not None:
        f.append(1 + max(0.0, abs(t - soll) - 0.5) * (1.0 if t < soll else 0.7))
    elif t is not None:
        f.append(1 + max(0.0, 18 - t, t - 24) * 0.8)
    if feuchte is not None:
        f.append(1 + max(0.0, 40 - feuchte, feuchte - 60) / 5)
    if co2 is not None:
        f.append(1 + max(0.0, co2 - 800) / 300)
    if not f or t is None:
        return None
    f = [min(6.0, x) for x in f]
    return round(min(6.0, (sum(f) + max(f)) / (len(f) + 1)), 1)


def haus_note(rows: list[tuple[float | None, float]]) -> float | None:
    ok = [(n, a) for n, a in rows if n is not None]
    if not ok:
        return None
    g = all(a > 0 for _, a in ok)
    return round(sum(n * (a if g else 1) for n, a in ok) / sum((a if g else 1) for _, a in ok), 1)


def lage(name: str, w: dict[str, Any]) -> dict[str, str]:
    """Ein Satz zur Lage des Raums. w: alarm, offen (Fenster), seit_min, t, soll, feuchte, heizt, pausiert."""
    if w.get("alarm"):
        return {"art": "schlecht", "titel": f"Alarm in {name}", "text": f"{w['alarm']} meldet. Bitte sofort nachsehen."}
    t, s, f, m = w.get("t"), w.get("soll"), w.get("feuchte"), w.get("seit_min") or 0
    if w.get("offen"):
        kalt = t is not None and s is not None and t < s - 0.5
        satz = f"Ein Fenster ist seit {m} Minuten offen." if m >= 2 else "Ein Fenster ist offen."
        if m >= 10 and f is not None and f <= 60:
            satz += " Die Luft ist trocken genug, du kannst es schließen."
        elif m >= 10:
            satz += " Gelüftet ist jetzt genug." if f is None else " Die Luft ist noch feucht, ein paar Minuten helfen."
        if w.get("pausiert"):
            satz += " Danach heizt der Raum weiter."
        return {"art": "warnung" if kalt or m >= 20 else "info", "titel": f"{name} ist zu kühl" if kalt else f"{name} wird gelüftet", "text": satz}
    if f is not None and f > 65:
        return {"art": "warnung", "titel": f"{name} ist feucht", "text": f"{_k(f, 0)} % Luftfeuchte. Fünf bis zehn Minuten lüften hilft."}
    if t is not None and s is not None and t < s - 1:
        return {"art": "info", "titel": f"{name} wird warm" if w.get("heizt") else f"{name} ist kühler als gewünscht", "text": f"Jetzt {_k(t)} °C, gewünscht sind {_k(s)} °C."}
    if t is not None and s is None and t >= 27 or t is not None and s is not None and t > max(s + 3, 26):
        return {"art": "info", "titel": f"{name} ist sehr warm", "text": f"Jetzt {_k(t)} °C. Beschatten hilft, lüften erst, wenn es draußen kühler ist."}
    if t is None:
        return {"art": "leise", "titel": name, "text": "Für diesen Raum gibt es keinen Temperaturfühler."}
    return {"art": "gut", "titel": f"{name} passt", "text": "Temperatur und Luft sind in Ordnung. Zu tun ist nichts." if f is not None else "Die Temperatur ist in Ordnung. Zu tun ist nichts."}


def spannen(reihen: list[list[tuple[float, str]]], a: float, b: float) -> list[list[float]]:
    """Zeitspannen (Stunden seit Tagesbeginn), in denen mindestens eine Reihe „on“ war; Lücken unter 5 Minuten werden geschlossen."""
    sp = []
    for z in reihen:
        z = sorted(z)
        for i, (t, s) in enumerate(z):
            e = z[i + 1][0] if i + 1 < len(z) else b
            if s in ("on", "heating") and e > a and t < b:
                sp.append([max(t, a), min(e, b)])
    out: list[list[float]] = []
    for x in sorted(sp):
        if out and x[0] - out[-1][1] < 300:
            out[-1][1] = max(out[-1][1], x[1])
        else:
            out.append(x)
    return [[round((x - a) / 3600, 2), round((y - a) / 3600, 2)] for x, y in out]


# ---------------------------------------------------------------- alten Plan sichern
def plan_svg(plan: dict[str, Any], x: Any) -> str:
    """Der gezeichnete Plan als einfaches Bild: je Etage Räume mit Namen und Fläche, Wände, Türen, Fenster, Gegenstände."""
    sc = float(plan.get("scale") or 40) or 40.0
    teile, oben, breit = [], 0.0, 400.0
    for f in plan.get("floors") or []:
        it = [i for i in plan.get("items") or [] if i.get("fl") == f.get("id")]
        if not it:
            continue
        z = lambda i, k: float(i.get(k) or 0)  # noqa: E731
        x0, y0 = min(z(i, "x") for i in it) - 20, min(z(i, "y") for i in it) - 20
        x1, y1 = max(z(i, "x") + z(i, "w") for i in it) + 20, max(z(i, "y") + z(i, "h") for i in it) + 20
        g = [f'<text x="0" y="20" font-size="20" font-weight="700">{x(str(f.get("n") or "Etage"))}</text>']
        for i in sorted(it, key=lambda i: i.get("t") != "r"):
            X, Y, W, H = z(i, "x") - x0, z(i, "y") - y0 + 34, max(2.0, z(i, "w")), max(2.0, z(i, "h"))
            if i.get("t") == "r":
                g.append(f'<rect x="{X:.0f}" y="{Y:.0f}" width="{W:.0f}" height="{H:.0f}" fill="#eef7f5" stroke="#17212f" stroke-width="2"/>'
                         f'<text x="{X + W / 2:.0f}" y="{Y + H / 2:.0f}" font-size="13" text-anchor="middle">{x(str(i.get("n") or ""))}</text>'
                         f'<text x="{X + W / 2:.0f}" y="{Y + H / 2 + 16:.0f}" font-size="11" text-anchor="middle" fill="#5b6b80">{_k(flaeche(i, sc))} m²</text>')
            else:
                c = {"f": "#2563eb", "d": "#c2410c", "w": "#17212f"}.get(str(i.get("t")), "#9aa7b8")
                n = str(i.get("n") or "")
                g.append(f'<rect x="{X:.0f}" y="{Y:.0f}" width="{W:.0f}" height="{H:.0f}" fill="none" stroke="{c}"/>' + (f'<text x="{X:.0f}" y="{Y - 2:.0f}" font-size="8" fill="#5b6b80">{x(n[:24])}</text>' if n else ""))
        teile.append(f'<g transform="translate(20 {oben + 20:.0f})">{"".join(g)}</g>')
        oben, breit = oben + (y1 - y0) + 70, max(breit, x1 - x0 + 40)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {breit:.0f} {oben + 20:.0f}" font-family="sans-serif" fill="#17212f"><rect width="100%" height="100%" fill="#fff"/>{"".join(teile)}</svg>'
