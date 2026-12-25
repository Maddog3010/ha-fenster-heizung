"""next2 N3.1 – Kern-Fähigkeit „plan.heute“: der Tag des Hauses als Liste von Ereignissen (rein, ohne Home Assistant).

Jede Quelle (Solar-Prognose, Stromtarif, Wetter, Gerätestrom, Wallbox, Batteriespeicher …) wird in einheitliche Ereignisse
übersetzt: {"id", "modul", "art", "start", "ende", "titel", "text", "wichtig"} mit Zeiten als ISO-Text. Der Kern sammelt sie
über die Fähigkeiten der Module ein – fehlt ein Modul, fehlen nur seine Ereignisse. Dazu kommt ein Lage-Satz in Alltagssprache.
"""
from __future__ import annotations

from datetime import datetime, timedelta, tzinfo
from typing import Any

ARTEN = ("warnung", "laden", "abfahrt", "akku", "sonne", "preis", "wetter", "geraet", "rollladen")
MODUL = {"warnung": "wx", "laden": "ev", "abfahrt": "ev", "akku": "bt", "sonne": "sp", "preis": "dt", "wetter": "wx", "geraet": "gs", "rollladen": "rb"}
REGEN_MM = 0.3            # ab so viel Regen je Stunde gilt eine Stunde als „Regen“
REGEN_WORTE = ("rain", "pouring", "lightning-rainy", "snowy-rainy", "hail")
AKKU_MIN_W = 200          # darunter lädt der Akku nicht nennenswert


def _iso(t: datetime) -> str:
    return t.isoformat(timespec="minutes")


def _hm(t: datetime) -> str:
    return t.strftime("%H:%M").lstrip("0") if t.minute else f"{t.hour}"


def _spanne(a: datetime, b: datetime) -> str:
    """„11–14 Uhr“ oder „11:30–14 Uhr“."""
    ende = "24" if (b.hour, b.minute) == (0, 0) and b.date() > a.date() else _hm(b)
    return f"{_hm(a)}–{ende} Uhr"


def _num(x: Any, nach: int = 1) -> str:
    return f"{x:.{nach}f}".replace(".", ",")


def ereignis(art: str, start: datetime, titel: str, ende: datetime | None = None, text: str = "", wichtig: bool = False, eid: str = "") -> dict[str, Any]:
    return {"id": eid or f"{art}:{_iso(start)}", "modul": MODUL.get(art, ""), "art": art, "start": _iso(start), "ende": _iso(ende) if ende else None,
            "titel": titel, "text": text, "wichtig": bool(wichtig)}


def tag_grenzen(now: datetime, tag: int = 0) -> tuple[datetime, datetime]:
    """Heute: ab jetzt minus eine Stunde bis Mitternacht; morgen: der ganze Tag."""
    mitternacht = now.replace(hour=0, minute=0, second=0, microsecond=0)
    if tag == 0:
        return now - timedelta(hours=1), mitternacht + timedelta(days=1)
    a = mitternacht + timedelta(days=tag)
    return a, a + timedelta(days=1)


# ---------------------------------------------------------------- Quellen
def aus_solar(stunden: list[dict[str, Any]] | None, now: datetime, tag: int = 0, fenster_h: int = 3) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Solar-Stunden [{"h", "kwh"}] → Ereignis „Sonne am stärksten 11–14 Uhr“ und Fakten (Summe, Rest, bestes Fenster)."""
    rows = [(int(r["h"]), float(r["kwh"])) for r in (stunden or []) if isinstance(r, dict) and r.get("h") is not None and r.get("kwh") is not None]
    if not rows:
        return [], {}
    tag0 = now.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=tag)
    summe = sum(v for _, v in rows)
    ab = now.hour if tag == 0 else 0
    rest = sum(v for h, v in rows if h > ab) + (sum(v for h, v in rows if h == ab) * (1 - now.minute / 60) if tag == 0 else 0)
    byh = dict(rows)
    beste, bei = 0.0, None
    for h in range(ab, 24 - fenster_h + 1):
        s = sum(byh.get(h + i, 0.0) for i in range(fenster_h))
        if s > beste + 1e-9:
            beste, bei = s, h
    fakten: dict[str, Any] = {"solar_kwh": round(summe, 1), "solar_rest": round(rest, 1)}
    ev: list[dict[str, Any]] = []
    if bei is not None and beste >= 0.3:
        a, b = tag0 + timedelta(hours=bei), tag0 + timedelta(hours=bei + fenster_h)
        fakten["sonne_von"], fakten["sonne_bis"] = _iso(a), _iso(b)
        ev.append(ereignis("sonne", a, f"Sonne am stärksten {_spanne(a, b)}", b, f"etwa {_num(beste)} kWh in diesen {fenster_h} Stunden – gut für große Verbraucher"))
    return ev, fakten


def aus_tarif(tief: dict[str, Any] | None, fenster: dict[str, Any] | None, tz: tzinfo | None) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Tagestief {"s", "ct"} und günstigstes Fenster {"s", "e", "avg"} (Zeitstempel) → „22 Uhr günstig“."""
    ev: list[dict[str, Any]] = []
    fakten: dict[str, Any] = {}
    if isinstance(tief, dict) and tief.get("s") is not None and tief.get("ct") is not None:
        t = datetime.fromtimestamp(float(tief["s"]), tz)
        fakten["guenstig_um"], fakten["guenstig_ct"] = _iso(t), round(float(tief["ct"]), 1)
        ev.append(ereignis("preis", t, f"{_hm(t)} Uhr am günstigsten", t + timedelta(hours=1), f"{_num(float(tief['ct']))} ct/kWh"))
    if isinstance(fenster, dict) and fenster.get("s") is not None and fenster.get("e") is not None:
        a, b = datetime.fromtimestamp(float(fenster["s"]), tz), datetime.fromtimestamp(float(fenster["e"]), tz)
        fakten["fenster_von"], fakten["fenster_bis"] = _iso(a), _iso(b)
        if not ev or ev[0]["start"] != _iso(a):
            ev.append(ereignis("preis", a, f"Günstigstes Fenster {_spanne(a, b)}", b, f"im Schnitt {_num(float(fenster.get('avg') or 0))} ct/kWh"))
    return ev, fakten


def aus_wetter(vorhersage: list[dict[str, Any]] | None, warnungen: list[dict[str, Any]] | None, now: datetime) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Erste Regenstunde („17 Uhr Regen“) und aktive Warnungen (wichtig)."""
    ev: list[dict[str, Any]] = []
    fakten: dict[str, Any] = {}
    for w in warnungen or []:
        if not isinstance(w, dict) or int(w.get("stufe") or 0) < 1:
            continue
        try:
            a = datetime.fromisoformat(str(w.get("von") or w.get("seit") or "")) if (w.get("von") or w.get("seit")) else now
        except ValueError:
            a = now
        try:
            b = datetime.fromisoformat(str(w["bis"])) if w.get("bis") else None
        except ValueError:
            b = None
        name = str(w.get("name") or w.get("art") or "Warnung")
        ev.append(ereignis("warnung", a, name, b, ("bis " + _hm(b) + " Uhr") if b else "", wichtig=True, eid=f"warnung:{w.get('art') or name}"))
        fakten.setdefault("warnung", name if not b else f"{name} bis {_hm(b)} Uhr")
    for h in vorhersage or []:
        if not isinstance(h, dict):
            continue
        try:
            t = datetime.fromisoformat(str(h.get("t")))
        except ValueError:
            continue
        if t < now - timedelta(minutes=30):
            continue
        nass = (h.get("regen") is not None and float(h["regen"]) >= REGEN_MM) or str(h.get("bedingung") or "") in REGEN_WORTE
        if nass:
            fakten["regen_um"] = _iso(t)
            ev.append(ereignis("wetter", t, f"{_hm(t)} Uhr Regen", None, f"{_num(float(h['regen']))} mm" if h.get("regen") is not None else ""))
            break
    return ev, fakten


def aus_geraete(uebersicht: list[dict[str, Any]] | None, now: datetime, tz: tzinfo | None) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Laufende Geräte („Waschmaschine läuft“) und beste Startzeiten der übrigen („Spülmaschine: am besten 11 Uhr“)."""
    ev: list[dict[str, Any]] = []
    for g in uebersicht or []:
        if not isinstance(g, dict):
            continue
        name = str(g.get("name") or "Gerät")
        if g.get("laeuft") and g.get("seit"):
            a = datetime.fromtimestamp(float(g["seit"]), tz)
            ev.append(ereignis("geraet", a, f"{name} läuft", None, f"seit {_hm(a)} Uhr", eid=f"geraet:{g.get('id')}:lauf"))
        elif g.get("beste_start"):
            a = datetime.fromtimestamp(float(g["beste_start"]), tz)
            if a >= now - timedelta(minutes=15):
                pct = g.get("beste_anteil")
                ev.append(ereignis("geraet", a, f"{name}: am besten {_hm(a)} Uhr", None, f"{int(pct)} % Sonne" if pct is not None else "", eid=f"geraet:{g.get('id')}:start"))
    return ev, {}


def aus_wallbox(plan: dict[str, Any] | None) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Ladeplan des Autos: Ladefenster („Auto lädt 11–14 Uhr aus Sonne“) und Abfahrt mit Ziel."""
    if not isinstance(plan, dict) or not plan.get("deadline"):
        return [], {}
    try:
        ab = datetime.fromisoformat(str(plan["deadline"]))
    except ValueError:
        return [], {}
    wer = str(plan.get("veh") or "Auto")
    ziel = plan.get("target")
    ev = [ereignis("abfahrt", ab, f"{wer}: Abfahrt {_hm(ab)} Uhr", None, f"Ziel {int(ziel)} %" if ziel is not None else "", eid="abfahrt")]
    for f in plan.get("fenster") or []:
        try:
            a, b = datetime.fromisoformat(str(f["s"])), datetime.fromisoformat(str(f["e"]))
        except (KeyError, ValueError):
            continue
        share = int(f.get("share") or 0)
        quelle = "aus Sonne" if share >= 80 else "günstig" if share < 20 else f"{share} % Sonne"
        ev.append(ereignis("laden", a, f"{wer} lädt {_spanne(a, b)} {quelle}", b, f"{_num(float(f.get('kwh') or 0))} kWh · ≈ {_num(float(f.get('cost') or 0), 2)} €"))
    return ev, {"auto": wer, "abfahrt": _iso(ab), "auto_ziel": ziel}


def aus_akku(soc: float | None, laden_w: float, cap_kwh: float | None, now: datetime) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Batteriespeicher: lädt er gerade, wann ist er voll („Akku voll ~14:30“)."""
    if soc is None:
        return [], {}
    fakten: dict[str, Any] = {"akku_soc": round(float(soc))}
    if soc >= 99.5 or not cap_kwh or laden_w < AKKU_MIN_W:
        return [], fakten
    std = (100 - float(soc)) / 100 * float(cap_kwh) / (laden_w / 1000)
    if std > 14:
        return [], fakten
    voll = now + timedelta(hours=std)
    voll = voll.replace(minute=(voll.minute // 15) * 15, second=0, microsecond=0)
    fakten["akku_voll"] = _iso(voll)
    return [ereignis("akku", voll, f"Akku voll ~{voll.strftime('%H:%M')}", None, f"jetzt {round(float(soc))} %, lädt mit {_num(laden_w / 1000)} kW", eid="akku:voll")], fakten


def aus_rollladen(gruppen: list[dict[str, Any]] | None, tz: tzinfo | None) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Modul 6: gemeinsame Fahrten („5 Rollläden schließen“)."""
    warum = {"hell": "es wird hell", "frueh": "es ist hell", "dunkel": "es wird dunkel", "spaet": "späteste Uhrzeit", "zeit": "nach Uhrzeit", "hitze": "Hitzeschutz", "sonneweg": "Sonne ist weg", "urlaub": "Urlaub"}
    ev = []
    for g in gruppen or []:
        N, zu = g["namen"], bool(g["ziel"])
        p = f" zu {g['ziel']} %" if 0 < g["ziel"] < 97 else ""
        ev.append(ereignis("rollladen", datetime.fromtimestamp(g["t"], tz), f"{N[0]} {'schließt' if zu else 'öffnet'}{p}" if len(N) == 1 else f"{len(N)} Rollläden {'schließen' if zu else 'öffnen'}{p}", None,
                           warum.get(g["grund"], ""), eid=f"rollladen:{g['t']}:{g['ziel']}:{g['grund']}"))
    return ev, {}


# ---------------------------------------------------------------- Zusammenführen
def sammeln(teile: list[tuple[list[dict[str, Any]], dict[str, Any]]], now: datetime, tag: int = 0) -> dict[str, Any]:
    """Alle Teile zu einem Tag: Ereignisse im Zeitfenster, nach Zeit sortiert (Wichtiges bei gleicher Zeit zuerst), ohne doppelte Kennungen."""
    von, bis = tag_grenzen(now, tag)
    ev: list[dict[str, Any]] = []
    fakten: dict[str, Any] = {}
    gesehen: set[str] = set()
    for e_list, f in teile:
        fakten.update({k: v for k, v in (f or {}).items() if k not in fakten})
        for e in e_list or []:
            try:
                a = datetime.fromisoformat(e["start"])
                b = datetime.fromisoformat(e["ende"]) if e.get("ende") else a
            except (KeyError, ValueError, TypeError):
                continue
            if e.get("art") not in ARTEN or e["id"] in gesehen:
                continue
            if not e.get("wichtig") and (b < von or a >= bis) and e.get("art") != "abfahrt":
                continue
            gesehen.add(e["id"])
            ev.append(e)
    ev.sort(key=lambda e: (e["start"], not e["wichtig"], ARTEN.index(e["art"])))
    return {"tag": tag, "von": _iso(von), "bis": _iso(bis), "ereignisse": ev, "fakten": fakten, "satz": lage_satz(fakten, now)}


def lage_satz(f: dict[str, Any], now: datetime) -> str:
    """Zwei bis drei kurze Sätze: Warnung zuerst, dann Sonne, beste Zeit, Auto, Preis, Regen."""
    s: list[str] = []
    if f.get("warnung"):
        s.append(f"Achtung: {f['warnung']}.")
    kwh = f.get("solar_kwh")
    if kwh is not None and kwh >= 0.5:
        rest = f.get("solar_rest")
        s.append(f"Die Sonne liefert heute etwa {_num(kwh, 0)} kWh" + (f", noch {_num(rest, 0)} kWh" if rest is not None and now.hour >= 11 and rest >= 0.5 else "") + ".")
    if f.get("sonne_von") and f.get("sonne_bis") and datetime.fromisoformat(f["sonne_bis"]) > now:
        s.append(f"Die beste Zeit für große Verbraucher ist {_spanne(datetime.fromisoformat(f['sonne_von']), datetime.fromisoformat(f['sonne_bis']))}.")
    elif f.get("guenstig_um"):
        s.append(f"Strom ist um {_hm(datetime.fromisoformat(f['guenstig_um']))} Uhr am günstigsten.")
    if f.get("abfahrt"):
        ab = datetime.fromisoformat(f["abfahrt"])
        s.append(f"Das {('Auto' if f.get('auto') in (None, '', 'Auto') else f['auto'])} ist bis {ab.strftime('%H:%M')}" + (f" auf {int(f['auto_ziel'])} %" if f.get("auto_ziel") is not None else "") + " geplant.")
    if f.get("regen_um") and len(s) < 4:
        s.append(f"Ab {_hm(datetime.fromisoformat(f['regen_um']))} Uhr regnet es.")
    if not s:
        return "Heute ist nichts Besonderes geplant."
    return " ".join(s[:4])
