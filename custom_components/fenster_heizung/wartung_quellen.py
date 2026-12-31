"""Modul 15, Schritt W4: Termine aus anderen Modulen (Fähigkeit „wartung.quelle“ im Kern).

Ein Modul meldet sich mit `register.anbieten("wartung.quelle", <anbieter>, fn)` an. `fn()` gibt None (Modul aus) oder
    {"modul": "sf", "name": "Melder", "termine": [Termin, …], "fertig": fn(id, sicher), "zurueck": fn(id, stand)}
zurück. Ein Termin: {"id", "name", "due" (JJJJ-MM-TT oder ""), "gesch" (Datum geschätzt), "lead" (Tage Vorwarnung), "area", "icon", "sub"
(kurzer Zusatz), "note", "last", "hist": [{"d", "note"}], "pct" (Rest in %), "akt": ok | sicher | oeffnen, "ziel" (Adresse in Strom & Wärme),
"still" (das Modul meldet selbst, Modul 15 schweigt), "pro", "runde" (Kennung, ändert sich mit jedem neuen Anlass), "alt" (seit wann ohne Daten)}.
`fertig` darf eine Koroutine sein und gibt einen speicherbaren Stand zum Zurücknehmen oder None zurück.

Modul 15 kopiert nichts davon. Es merkt sich nur, was die Quelle nicht weiß: Kosten, Notiz, wer es war und die Erinnerung.
"""
from __future__ import annotations

import inspect
import re
from datetime import date, datetime, timedelta
from typing import Any

MODULE = {"sf": "Melder", "saugroboter": "Saugroboter", "abrechnung": "Abrechnungen"}   # Reihenfolge der Schalter
AKT = ("ok", "sicher", "oeffnen")
MAX_FREMD, MAX_HIST = 80, 50
_TAG = re.compile(r"^(19|20)\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$")


def tag(v: Any) -> str:
    s = str(v or "")[:10]
    try:
        return date.fromisoformat(s).isoformat() if _TAG.match(s) else ""
    except ValueError:
        return ""


def plus_monate(d: date, n: int) -> date:
    m = d.month - 1 + n
    y, m = d.year + m // 12, m % 12 + 1
    for t in (d.day, 30, 29, 28):
        try:
            return date(y, m, t)
        except ValueError:
            continue
    raise ValueError(n)


def namen(L: list[str], n: int = 3) -> str:
    return ", ".join(L[:n]) + (f" und {len(L) - n} weitere" if len(L) > n else "")


def clean_fremd(raw: Any, clean_hist: Any, clean_rem: Any) -> dict[str, dict[str, Any]]:
    """Was Modul 15 zu fremden Terminen behält: {id: {"name", "hist": [{d, cost, note, who}], "rem", "rueck": {"d", "z"}}}."""
    out: dict[str, dict[str, Any]] = {}
    for k, v in list((raw if isinstance(raw, dict) else {}).items())[:MAX_FREMD * 3]:
        if not isinstance(v, dict) or ":" not in str(k):
            continue
        e: dict[str, Any] = {"name": str(v.get("name") or "")[:60], "hist": clean_hist(v.get("hist"))}
        if r := clean_rem(v.get("rem")):
            e["rem"] = r
        if isinstance(v.get("rueck"), dict) and tag(v["rueck"].get("d")):
            e["rueck"] = {"d": tag(v["rueck"]["d"]), "z": v["rueck"].get("z"), "p": 1 if v["rueck"].get("p") else 0}
        if e["hist"] or len(e) > 2:
            out[str(k)[:120]] = e
    return out


def verlauf(quelle: Any, eigen: list[dict[str, Any]], rueck: str = "") -> list[dict[str, Any]]:
    """Verlauf der Quelle, ergänzt um Kosten, Notiz und Namen aus Modul 15. Je Tag ein Eintrag."""
    H: dict[str, dict[str, Any]] = {}
    for h in quelle if isinstance(quelle, list) else []:
        if isinstance(h, dict) and tag(h.get("d")):
            H[tag(h["d"])] = {"d": tag(h["d"]), **({"note": str(h["note"])[:200]} if h.get("note") else {})}
    for h in eigen:
        H[h["d"]] = {**H.get(h["d"], {}), **{k: v for k, v in h.items() if k in ("d", "cost", "note", "who")}}
    out = [H[d] for d in sorted(H)][-MAX_HIST:]
    if out and rueck and out[-1]["d"] == rueck:
        out[-1]["prev"] = ""
    return out


def termin(modul: str, name: str, x: dict[str, Any], merk: dict[str, Any], icons: tuple[str, ...]) -> dict[str, Any] | None:
    """Aus der Meldung einer Quelle ein Termin wie die eigenen. None, wenn etwas Wichtiges fehlt."""
    i, n = re.sub(r"[^\w.:\-]", "", str(x.get("id") or ""))[:80], re.sub(r"\s+", " ", str(x.get("name") or "")).strip()[:60]
    if not i or not n:
        return None
    lead = x.get("lead")
    H = verlauf(x.get("hist"), merk.get("hist") or [], (merk.get("rueck") or {}).get("d", ""))
    pct = x.get("pct")
    t = {"id": f"{modul}:{i}", "name": n, "area": str(x.get("area") or "")[:60], "icon": x.get("icon") if x.get("icon") in icons else "tools", "art": "fremd", "every": 0, "unit": "",
         "last": tag(x.get("last")) or (H[-1]["d"] if H else ""), "first": str(x.get("runde") or tag(x.get("due")))[:80], "lead": lead if isinstance(lead, int) and 0 <= lead <= 365 else 7,
         "note": str(x.get("note") or "")[:200], "pro": bool(x.get("pro")), "off": False, "hist": H, "sub": str(x.get("sub") or "")[:120],
         "q": {"m": modul, "n": name, "akt": x.get("akt") if x.get("akt") in AKT else "ok", "ziel": str(x.get("ziel") or "")[:120], "still": bool(x.get("still")), "alt": tag(x.get("alt"))},
         "_due": tag(x.get("due")), "_gesch": bool(x.get("gesch"))}
    if isinstance(pct, (int, float)) and not isinstance(pct, bool):
        t["pct"] = max(0, min(100, round(pct)))
    if merk.get("rem"):
        t["rem"] = merk["rem"]
    return t


async def rufe(fn: Any, *a: Any) -> Any:
    r = fn(*a)
    return await r if inspect.isawaitable(r) else r


# ---------------------------------------------------------------- Modul 11: Melder
BAT_RUHE = timedelta(days=3)     # so lange nach dem Tausch darf der Melder noch den alten Wert zeigen
BAT_VORAUS = 60                  # Prognose „Batterie schwach“ höchstens so viele Tage voraus


def _zeit(v: Any) -> datetime | None:
    try:
        return datetime.fromisoformat(str(v)) if v else None
    except ValueError:
        return None


def _nach_tag(H: dict[str, list[str]], name: Any) -> list[dict[str, str]]:
    T: dict[str, list[str]] = {}
    for e, L in H.items():
        for z in L:
            if tag(z):
                T.setdefault(tag(z), []).append(name(e))
    return [{"d": d, "note": namen(sorted(set(T[d])), 4)} for d in sorted(T)]


def melder(m: Any, now: datetime) -> dict[str, Any] | None:
    """Prüfung, Batterie und Austausch, je ein gemeinsamer Termin. `m` ist der Dienst von Modul 11."""
    if not m.active():
        return None
    det = [d for d in m.detectors() if not m.is_paused(d["id"], now)]
    N = {d["id"]: d["name"] for d in det}
    heute, cfg, T = now.date(), m.cfg, []
    name = lambda e: N.get(e) or e.split(".")[-1].replace("_", " ")  # noqa: E731
    if det and cfg["test"]["on"]:
        F = []
        for d in det:
            b = tag(m.tested.get(d["id"]) or m.last_test or m.first_seen)
            if b:
                F.append((plus_monate(date.fromisoformat(b), int((cfg["meta"].get(d["id"]) or {}).get("int") or cfg["test"]["months"])), d["id"]))
        if F:
            F.sort()
            nah = [e for f, e in F if f <= max(F[0][0], heute + timedelta(days=7))]
            zuletzt = max([tag(v) for v in m.tested.values()] + [tag(m.last_test)])
            T.append({"id": "pruef", "name": "Melder prüfen", "due": F[0][0].isoformat(), "last": zuletzt, "icon": "shield", "lead": 7, "still": True, "hist": _nach_tag(m.thist, name),
                      "sub": f"alle {len(det)}" if len(nah) == len(det) and len(det) > 1 else namen([name(e) for e in nah]), "note": "An jedem Melder den Testknopf drücken.", "_ids": nah, "_alle": len(nah) == len(det)})
    tausch = {e: L for e, L in m.swaps.items() if L}
    frisch = {e for e, L in tausch.items() if (z := _zeit(L[-1])) and now - z < BAT_RUHE}
    leer = sorted(d["id"] for d in det if d["bat"] is not None and d["bat"] < cfg["bat"]["pct"] and d["id"] not in frisch)
    bald = sorted((f["thr"], d["id"]) for d in det if d["id"] not in leer and d["id"] not in frisch and (f := m.bat_forecast(d["id"])) and f["thr"] <= BAT_VORAUS)
    if leer or bald or tausch:
        ids = leer or [e for n, e in bald if n <= bald[0][0] + 14] if leer or bald else []
        T.append({"id": "bat", "name": "Melder-Batterien wechseln" if len(ids) != 1 else "Melder-Batterie wechseln", "due": heute.isoformat() if leer else (heute + timedelta(days=bald[0][0])).isoformat() if bald else "", "gesch": not leer,
                  "icon": "energy", "lead": 14, "still": True, "runde": ",".join(ids) or "-", "hist": _nach_tag(tausch, name), "sub": namen([name(e) for e in ids]) if ids else "alle in Ordnung", "_ids": ids})
    L = []
    for d in det:
        x = cfg["meta"].get(d["id"]) or {}
        if x.get("inst") and x.get("life"):
            L.append((date(int(x["inst"][:4]) + int(x["life"]), int(x["inst"][5:7]), 1), d["id"]))
    if L:
        L.sort()
        ids = [e for f, e in L if f <= max(L[0][0], heute)]
        T.append({"id": "life", "name": "Melder austauschen", "due": L[0][0].isoformat(), "icon": "shield", "lead": min(365, int(cfg.get("lead") or 30)), "still": True, "sub": namen([name(e) for e in ids]),
                  "note": "Nach dem Tausch beginnt die Lebensdauer neu.", "_ids": ids})

    async def fertig(i: str, _sicher: bool = True) -> Any:
        t = next((t for t in T if t["id"] == i), None)
        if t is None or not t["_ids"]:
            return None
        ids = t["_ids"]
        if i == "pruef":
            alt = {"tested": dict(m.tested), "last": m.last_test, "n": {e: len(v) for e, v in m.thist.items()}}
            for e in [""] if t["_alle"] else ids:
                await m.async_mark_tested(e)
            return alt
        if i == "bat":
            alt = {"bhist": {e: list(m.bhist.get(e) or []) for e in ids}}
            for e in ids:
                await m.async_mark_tested(e, bat=True)
            return alt
        alt = {"inst": {e: (cfg["meta"].get(e) or {}).get("inst", "") for e in ids}}
        for e in ids:
            m.cfg["meta"][e] = {**m.cfg["meta"][e], "inst": now.strftime("%Y-%m")}
        m.melder_getauscht(ids)
        return alt

    def zurueck(i: str, z: Any) -> None:
        z = z if isinstance(z, dict) else {}
        if i == "pruef" and isinstance(z.get("tested"), dict):
            m.tested, m.last_test = dict(z["tested"]), str(z.get("last") or "")
            for e in list(m.thist):
                m.thist[e] = m.thist[e][: int((z.get("n") or {}).get(e, 0))]
        elif i == "bat":
            for e, h in (z.get("bhist") or {}).items():
                m.bhist[e] = h
                (m.swaps.get(e) or [None]).pop()
        elif i == "life":
            for e, inst in (z.get("inst") or {}).items():
                if e in m.cfg["meta"]:
                    m.cfg["meta"][e] = {**m.cfg["meta"][e], "inst": inst}
        m.gespeichert()

    return {"modul": "sf", "name": MODULE["sf"], "termine": T, "fertig": fertig, "zurueck": zurueck}


# ---------------------------------------------------------------- Modul 20: Abrechnungen
STICH_NACH = 21     # so viele Tage nach dem Stichtag bleibt eine fehlende Ablesung stehen


def zaehler(data: dict[str, Any], heute: date, L: Any) -> dict[str, Any]:
    """Eichfrist und Stichtag zum Ablesen. Abgelesen und getauscht wird in Modul 20 selbst."""
    T: list[dict[str, Any]] = []
    M = {m["id"]: m for m in data["meters"]}
    for m in data["meters"]:
        if m["eich"]:
            T.append({"id": f"eich:{m['id']}", "name": f"{m['name']}: Eichfrist", "due": f"{m['eich']}-12-31", "lead": 90, "icon": "energy", "pro": True, "akt": "oeffnen", "ziel": f"abr=meter&m={m['id']}",
                      "sub": "Zählertausch macht der Messstellenbetreiber", "note": "Nach dem Tausch trägst du den neuen Zähler in Modul 20 ein."})
    da: set[str] = set()
    for c in data["contracts"]:
        if c["sparte"] == "einspeisung" or c.get("zahl") == "monat" or (c["ende"] and c["ende"] < heute.isoformat()) or (c.get("beginn") and c["beginn"] > heute.isoformat()):
            continue
        a, e = L.bounds(c, heute)
        for mid in c["meters"]:
            m = M.get(mid)
            if m is None or m["sensor"] or mid in da:
                continue
            da.add(mid)
            reads = [x["t"][:10] for x in m["readings"]]
            gem = {x["d"] for x in m.get("gemeldet") or []}
            um = lambda s: (s + timedelta(days=1)).isoformat() in gem or any((s - timedelta(days=7)).isoformat() <= r <= (s + timedelta(days=STICH_NACH)).isoformat() for r in reads)  # noqa: E731, B023
            vor, s = a - timedelta(days=1), e - timedelta(days=1)
            if (heute - vor).days <= STICH_NACH and not um(vor) and (c.get("beginn") or "0") < vor.isoformat() and reads:
                s = vor
            elif um(s) and s >= heute:
                s = L.bounds(c, e)[1] - timedelta(days=1)
            T.append({"id": f"stich:{mid}", "name": f"{m['name']} ablesen", "due": s.isoformat(), "lead": 3, "icon": "energy", "still": True, "akt": "oeffnen", "ziel": f"abr=read&m={mid}",
                      "sub": "Stichtag der Abrechnung", "last": reads[-1] if reads else ""})
    return {"modul": "abrechnung", "name": MODULE["abrechnung"], "termine": T}


# ---------------------------------------------------------------- Modul 21: Saugroboter
SPRUNG = 0.2        # steigt der Rest um mindestens ein Fünftel, wurde das Teil gewechselt oder zurückgesetzt
MIN_TAGE = 14


def stunden_je_tag(runs: list[dict[str, Any]], rob: str, now: float) -> float | None:
    """Reinigungszeit je Tag aus den aufgezeichneten Fahrten, frühestens nach zwei Wochen."""
    R = [r for r in runs if r.get("rob") == rob and r.get("t0") and r.get("t1")]
    if not R:
        return None
    tage = (now - min(r["t0"] for r in R)) / 86400
    return sum(r["t1"] - r["t0"] for r in R) / 3600 / tage if tage >= MIN_TAGE else None


def teil_lesen(alt: dict[str, Any] | None, c: dict[str, Any] | None, leben: float, heute: str) -> dict[str, Any] | None:
    """Merker je Verschleißteil: {"r" Rest 0..1, "h" Reststunden, "seit" letzter Wert, "hist": [Tage], "ab" von Hand abgehakt}. None ohne je einen Wert."""
    x = {"hist": [], **(alt or {})}
    if c is None:
        return x if "r" in x else None
    r = c["left_h"] / leben if c["left_h"] is not None and leben else c["pct"] / 100 if c["pct"] is not None else None
    if r is None:
        return x if "r" in x else None
    if "r" in x and r - x["r"] >= SPRUNG:
        x["hist"] = [*(d for d in x["hist"] if d != heute), heute][-MAX_HIST:]
        x.pop("ab", None)
    return {**x, "r": round(r, 4), "h": c["left_h"], "seit": heute}


def teil_termin(rob: str, robname: str, key: str, name: str, x: dict[str, Any], rate: float | None, heute: date, knopf: bool) -> dict[str, Any]:
    pct = round(max(0.0, min(1.0, x["r"])) * 100)
    t = {"id": f"{rob}:{key}", "name": name if key == "sensor" else f"{name} {'leeren' if key == 'dust_bag' else 'reinigen' if key == 'strainer' else 'wechseln'}", "area": robname, "icon": "robot", "pct": pct, "lead": 7,
         "hist": [{"d": d} for d in x["hist"]], "runde": x["hist"][-1] if x["hist"] else "erste", "akt": "sicher" if knopf else "ok", "sub": f"noch {round(x['h'])} Std." if x.get("h") is not None and x["h"] > 0 else f"noch {pct} %",
         "note": "" if knopf else "Setz die Restlaufzeit danach auch am Roboter oder in seiner App zurück."}
    if x.get("ab"):
        t.update(due="", sub="erledigt, Rest am Roboter noch nicht zurückgesetzt", last=x["ab"])
    elif pct <= 0:
        t["due"] = x.get("voll") or heute.isoformat()
        t["sub"] = "Laufzeit aufgebraucht"
    elif x.get("h") is not None and rate and rate > 0.02:
        tage = int(x["h"] / rate)
        t.update(due=(heute + timedelta(days=max(1, tage))).isoformat() if tage < 1500 else "", gesch=True)
    elif pct <= 5:
        t.update(due=(heute + timedelta(days=7)).isoformat(), gesch=True)
    if x.get("seit") and x["seit"] < (heute - timedelta(days=2)).isoformat():
        t["alt"] = x["seit"]
    return t
