"""Energiebuch: Kosten, die nicht über den Stromzähler laufen, und die Liste der einzelnen Buchungen.

  Modul 20  Grundpreise tagesanteilig, Gas und Wasser nach Zählerstand, einmalige Gebühren, Tanken und Laden unterwegs, Einkäufe für Vorräte
  Modul 15  Kosten beim Erledigen          Modul 17  zusätzliche Leerungen und Grundgebühr
  Modul 8   Ladungen                       Modul 4   Geräteläufe (beide nur als Buchung, ihr Strom steht schon in der Übersicht)
Der Strom selbst kommt hier nicht vor: Vom Stromvertrag zählt nur der Grundpreis, „Laden zuhause“ gar nicht.
"""
from __future__ import annotations

import logging
from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

ART = {"strom": "Grundpreis Strom", "einspeisung": "Zählergebühr Einspeisung", "gas": "Gas", "wasser": "Wasser und Abwasser", "gebuehr": "Einmalige Gebühren",
       "weg": "Unterwegs geladen", "tanken": "Tanken", "auto": "Auto, feste Kosten", "vorrat": "Vorräte", "wartung": "Wartung", "muell": "Müll"}
MODUL = {"wartung": "wa", "muell": "mu"}   # alles andere steht in Modul 20
FIX = {"vers": "Versicherung", "steuer": "Steuer", "wartung": "Wartung", "reifen": "Reifen", "sonst": "Sonstiges"}
MAX_BUCHUNGEN = 1500


def _z(x: Any) -> float:
    try:
        return float(x or 0)
    except (TypeError, ValueError):
        return 0.0


def vertraege(contracts: list[dict[str, Any]]) -> list[tuple[dict[str, Any], str, str]]:
    """Verträge mit Gültigkeit [ab, bis): ab Vertragsbeginn oder erstem Preis, bis Vertragsende oder zum Beginn des nächsten Vertrags derselben Sparte."""
    out = []
    for sp in ("strom", "gas", "wasser", "einspeisung"):
        cs = sorted(((c.get("beginn") or c["periods"][0]["ab"], c) for c in contracts if c["sparte"] == sp and c.get("periods")), key=lambda x: x[0])
        for i, (ab, c) in enumerate(cs):
            bis = (date.fromisoformat(c["ende"]) + timedelta(days=1)).isoformat() if c.get("ende") else "9999-12-31"
            if i + 1 < len(cs):
                bis = min(bis, cs[i + 1][0])
            if ab < bis:
                out.append((c, ab, bis))
    return out


def leerungen(ev: list[tuple[str, str]], cost: dict[str, Any], hist: list[dict[str, Any]], skip: str, since: str, heute: str) -> list[str]:
    """Tage der Restmüll-Leerungen, die über die inklusiven hinaus Geld kosten. Gezählt wird wie in Modul 17 (stats): je Kalenderjahr."""
    incl, fee = int(cost.get("incl") or 0), _z(cost.get("fee"))
    if not cost.get("on") or not incl or not fee:
        return []
    weg = {h["d"] for h in hist if h.get("k") == "rest" and h.get("act") == "skip"} | ({skip} if skip else set())
    raus = {h["d"] for h in hist if h.get("k") == "rest" and h.get("act") == "out"}
    je: dict[str, list[str]] = {}
    for d in sorted({d for d, b in ev if b == "rest" and d <= heute and d not in weg}):
        if cost.get("count") == "out" and not (since and d < since) and d not in raus:
            continue
        je.setdefault(d[:4], []).append(d)
    return [d for x in je.values() for d in x[incl:]]


def sammeln(q: dict[str, Any], L: Any) -> dict[str, Any]:
    """Alle Quellen einmal lesen: einzelne Ausgaben mit Datum und laufende Kosten. q: {"abr", "wartung", "muell", "heute", "seit"}."""
    einzeln: list[dict[str, Any]] = []
    lauf: list[dict[str, Any]] = []
    seit = q.get("seit") or q["heute"][:4] + "-01-01"

    def buche(art: str, t: str, name: str, eur: float, **k: Any) -> None:
        if abs(eur) > 0.004:
            einzeln.append({"art": art, "t": t, "name": name, "eur": round(eur, 2), **k})
    abr = q.get("abr") or {}
    zaehler = {m["id"]: m for m in abr.get("meters") or []}
    for c, ab, bis in vertraege(abr.get("contracts") or []):
        lauf.append({"art": c["sparte"], "ab": ab, "bis": bis, "c": c, "m": [zaehler[i] for i in c["meters"] if i in zaehler] if c["sparte"] in ("gas", "wasser") else []})
        for x in c.get("einmal") or []:
            buche("gebuehr", x["d"], x["text"], x["betrag"])
    for v in abr.get("fahrzeuge") or []:
        for e in v["eintraege"]:
            art = {"laden_weg": "weg", "tanken": "tanken", "fix": "auto"}.get(e["art"])
            if art and e.get("betrag"):
                buche(art, e["t"], f"{v['name']}: {FIX.get(e['fix'], 'Sonstiges')}" if art == "auto" else v["name"], e["betrag"], menge=e.get("menge"), einheit="kWh" if art == "weg" else "l" if art == "tanken" else "", text=e.get("note") or "")
        jahr = sum((v.get("fix") or {}).values())
        if jahr:   # Jahresbeträge haben kein Datum: ab dem ersten Eintrag, spätestens seit das Energiebuch zählt
            lauf.append({"art": "auto", "ab": min([e["t"][:10] for e in v["eintraege"]] + [seit]), "bis": "9999-12-31", "jahr": jahr, "name": v["name"]})
    for it in abr.get("vorraete") or []:
        for b in it["buchungen"]:
            if b["art"] == "kauf":
                buche("vorrat", b["t"], it["name"], b["betrag"], menge=b["menge"], einheit=it["unit"], text=b.get("liefer") or b.get("note") or "")
    for t in q.get("wartung") or []:
        for h in t.get("hist") or []:
            buche("wartung", str(h.get("d") or "")[:10], str(t.get("name") or "Wartung"), _z(h.get("cost")), text=str(h.get("note") or ""))
    mu = q.get("muell")
    if mu:
        for d in leerungen(mu["ev"], mu["cost"], mu["hist"], mu["skip"], mu["since"], q["heute"]):
            buche("muell", d, "Zusätzliche Leerung", _z(mu["cost"].get("fee")))
        grund = _z(((abr.get("opts") or {}).get("muell") or {}).get("grund"))
        if grund:
            lauf.append({"art": "muell", "ab": seit, "bis": "9999-12-31", "jahr": grund, "name": "Grundgebühr"})
    einzeln = sorted((x for x in einzeln if x["t"]), key=lambda x: x["t"])
    return {"einzeln": einzeln, "lauf": lauf, "L": L, "heute": q["heute"], "ab": min([x["t"][:10] for x in einzeln] + [x["ab"] for x in lauf], default="")}


def zaehler_stand(ms: list[dict[str, Any]], a: str, b: str, heute: str) -> dict[str, str]:
    """Wie sicher ist der Verbrauch von a (inkl.) bis b (exkl.)? {} = gemessen, {"seit": Tag} = nach dem letzten Zählerstand hochgerechnet,
    {"verteilt": "1"} = zwischen zwei weit auseinanderliegenden Zählerständen gleichmäßig verteilt."""
    ende = min(b, (date.fromisoformat(heute) + timedelta(days=1)).isoformat())
    out: dict[str, str] = {}
    for m in ms:
        t = [str(r["t"])[:10] for r in m.get("readings") or []]
        if not t:
            continue
        if (date.fromisoformat(ende) - date.fromisoformat(t[-1])).days > 2:   # heute um Mitternacht zählt noch der Stand von gestern
            out["seit"] = min(out.get("seit") or "9999", t[-1])
        for x, y in zip(t, t[1:]):
            if x < ende and y > a and (date.fromisoformat(y) - date.fromisoformat(x)).days > 3 and (x < a or y > ende):
                out["verteilt"] = "1"
    return out


def laufend(S: dict[str, Any], start: str, end: str) -> list[dict[str, Any]]:
    """Laufende Kosten von start (inkl.) bis end (exkl.), ungerundet: [{"art", "name", "eur", "ab", "bis", "est", "menge", "einheit"}]. est: hochgerechnet oder verteilt, siehe zaehler_stand."""
    out = []
    for x in S["lauf"]:
        a, b = max(start, x["ab"]), min(end, x["bis"])
        if a >= b:
            continue
        da, db = date.fromisoformat(a), date.fromisoformat(b)
        r: dict[str, Any] = {"art": x["art"], "name": ART[x["art"]], "ab": a, "bis": (db - timedelta(days=1)).isoformat(), "est": False}
        if "jahr" in x:
            r.update(name=f"{x['name']}: Steuer, Versicherung" if x["art"] == "auto" else f"Müll, {x['name']}", eur=x["jahr"] * (db - da).days / 365)
        else:
            k = S["L"].cost(x["c"], x["m"], da, db, 0.0, roh=True)
            if k is None:
                continue
            r["eur"] = k["eur"] if x["m"] else k["grund"]
            if x["m"]:
                h = zaehler_stand(x["m"], a, b, S["heute"]) if k["gemessen"] else {}
                r.update(est=bool(h), **h, menge=k["menge"], einheit=k["unit"], ohne=not k["gemessen"])
            if x["c"].get("anbieter"):
                r["text"] = x["c"]["anbieter"]
        if abs(r["eur"]) > 0.00005:
            out.append(r)
    return out


def summen(S: dict[str, Any], start: str, end: str) -> list[dict[str, Any]]:
    """Weitere Kosten je Art, größte zuerst: [{"id", "name", "modul", "eur", "est", "n"}]."""
    g: dict[str, dict[str, Any]] = {}
    for x in [*laufend(S, start, end), *(e for e in S["einzeln"] if start <= e["t"][:10] < end)]:
        r = g.setdefault(x["art"], {"id": x["art"], "name": ART[x["art"]], "modul": MODUL.get(x["art"], "abrechnung"), "eur": 0.0, "est": False, "n": 0})
        r["eur"] += x["eur"]
        r["est"] = r["est"] or bool(x.get("est"))
        if x.get("seit"):
            r["seit"] = min(r.get("seit") or "9999", x["seit"])
        r["n"] += "t" in x
    return sorted(({**r, "eur": round(r["eur"], 4)} for r in g.values() if abs(r["eur"]) > 0.00005), key=lambda r: -r["eur"])


def buchungen(S: dict[str, Any], start: str, end: str, ladungen: list[dict[str, Any]], laeufe: list[dict[str, Any]], devs: dict[str, dict[str, Any]], zeit: Any = datetime.fromtimestamp) -> dict[str, Any]:
    """Jeder einzelne Betrag im Zeitraum, neueste zuerst. Ladungen und Läufe zählen an dem Tag, an dem sie beginnen."""
    out = []
    for s in ladungen:
        t = str(s.get("start") or "")
        if start <= t[:10] < end:
            kwh = _z(s.get("kwh"))
            out.append({"t": t, "m": "ev", "name": f"Auto geladen ({s['veh']})" if s.get("veh") and not str(s["veh"]).lower().startswith("unbekannt") else "Auto geladen",
                        "kwh": round(kwh, 3), "netz": round(max(0.0, kwh - _z(s.get("pv"))), 3), "eur": round(_z(s.get("cost")), 4), **({"laeuft": True} if s.get("running") else {})})
    for r in laeufe:
        d = devs.get(str(r.get("d")))
        t = zeit(_z(r.get("t"))).isoformat(timespec="minutes")
        if start <= t[:10] < end and (d is None or d.get("typ") != "eauto"):
            out.append({"t": t, "m": "gs", "name": str((d or {}).get("name") or r.get("n") or "Gerät"), "bild": str((d or {}).get("typ") or ""), "kwh": round(_z(r.get("kwh")), 3), "netz": round(_z(r.get("g")), 3), "eur": round(_z(r.get("c")), 4)})
    for e in S["einzeln"]:
        if start <= e["t"][:10] < end:
            out.append({"t": e["t"], "m": MODUL.get(e["art"], "abrechnung"), "art": e["art"], "name": e["name"] if e["art"] in ("wartung", "gebuehr", "muell", "auto") else f"{ART[e['art']]}: {e['name']}", "eur": e["eur"],
                        **({"menge": e["menge"], "einheit": e["einheit"]} if e.get("menge") else {}), **({"text": e["text"]} if e.get("text") else {})})
    out.sort(key=lambda x: str(x["t"])[:16], reverse=True)
    fest = [{"m": MODUL.get(x["art"], "abrechnung"), **{k: v for k, v in x.items() if k != "eur"}, "eur": round(x["eur"], 4)} for x in laufend(S, start, end)]
    return {"b": out[:MAX_BUCHUNGEN], "mehr": max(0, len(out) - MAX_BUCHUNGEN), "fest": sorted(fest, key=lambda x: -x["eur"])}


# ------------------------------------------------------------ Home Assistant
def quelle(hass: HomeAssistant, seit: str = "") -> dict[str, Any]:
    """Stand der Module 15, 17 und 20. Fehlt eines oder ist es aus, fehlen nur seine Kosten."""
    from .module.abrechnung import logic as L  # noqa: PLC0415
    from .modul_basis import modul_an  # noqa: PLC0415
    s = hass.data.get(DOMAIN, {})
    q: dict[str, Any] = {"heute": dt_util.now().strftime("%Y-%m-%d"), "seit": seit}
    try:
        ab, wa, mu = s.get("abrechnung"), s.get("wartung"), s.get("muell")
        if ab is not None and modul_an(hass, "abrechnung"):
            q["abr"] = ab.mit_weg() if hasattr(ab, "mit_weg") else ab.data
        if wa is not None:
            q["wartung"] = wa.kosten_termine()
        if mu is not None and modul_an(hass, "muell"):
            q["muell"] = {"ev": mu.ev, "cost": mu.cfg["cost"], "hist": mu.hist, "skip": mu.skip.get("rest") or "", "since": mu.hist_since}
        return sammeln(q, L)
    except Exception:  # noqa: BLE001 - weitere Kosten dürfen die Stromkosten nie verdecken
        _LOGGER.exception("Energiebuch: weitere Kosten nicht lesbar")
        return sammeln({"heute": q["heute"]}, L)


def buchungen_get(hass: HomeAssistant, start: str, end: str, seit: str = "") -> dict[str, Any]:
    s = hass.data.get(DOMAIN, {})
    wb, gs = s.get("wallbox"), s.get("geraete")
    lad = list(wb._st.get("sessions") or []) if wb is not None and wb.configured() else []
    an = gs is not None and gs.active()
    devs = {str(d.get("id")): d for d in (gs._cfg().get("devices") or [])} if an else {}
    lauf = list(gs.rlog) if an else []
    bis = min(end, (dt_util.now() + timedelta(days=1)).strftime("%Y-%m-%d"))
    r = buchungen(quelle(hass, seit), start, bis, lad, lauf, devs, lambda x: datetime.fromtimestamp(x, dt_util.DEFAULT_TIME_ZONE))
    voll = len(lauf) >= 200   # Modul 4 hebt die letzten 200 Läufe auf
    return {"start": start, "end": bis, **r, "laeufe_ab": datetime.fromtimestamp(lauf[0]["t"], dt_util.DEFAULT_TIME_ZONE).strftime("%Y-%m-%d") if voll else ""}
