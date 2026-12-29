"""Modul 4 (Gerätestrom) und Modul 8 (Elektroauto): reine Rechen- und Prüffunktionen ohne Home-Assistant-Importe."""
from __future__ import annotations

import re
from datetime import date
from typing import Any

SOURCES = ("solar", "battery", "grid")
MAX_DEVICES = 15
MAX_NOTIFY = 8
KEEP_DAYS = 800
DEFAULT_TYPICAL_W = 1500.0
# Gerätetypen (Symbol und Startwerte im Dashboard), "" = aus dem Namen erraten
GS_TYPES = ("", "wasch", "trockner", "spuel", "kuehl", "ofen", "pool", "pc", "tv", "werk", "sonst",
            # 2026.11.3b34: Küchen- und Hausgeräte
            "kmasch", "kochst", "mikro", "kaffee", "kocher", "airfryer", "gefrier", "sauger", "buegel", "klima", "heiz", "ebike", "aqua",
            # 2027.1.1n33: weitere Typen (Namen und Bilder: 02-konstanten.js)
            "waschtro", "foen", "dampf", "naeh", "kochfeld", "dunst", "toaster", "mixer", "grill",
            "waffel", "reis", "brot", "eier", "eis", "raclette", "sprudler", "wein", "eisw",
            "entf", "befe", "lreinig", "venti", "lueft", "wp", "boiler", "handtuch", "infra",
            "fbh", "kamin", "upump", "hebe", "brunnen", "licht", "weihn", "kamera", "tor",
            "whirl", "sauna", "maeh", "bewaess", "teich", "pflanz", "terra", "strahler", "hochd",
            "gartg", "laptop", "server", "router", "konsole", "druck3", "drucker", "hifi", "beamer",
            "lader", "eauto", "roller", "emobil", "fitness", "bett", "mediz", "kompr", "akkuw",
            "schweiss")

_ENTITY = re.compile(r"^[a-z_]+\.[a-z0-9_]+$")
_NOTIFY = re.compile(r"^notify\.[a-z0-9_]+$")
_ID = re.compile(r"^[a-z0-9]{1,16}$")

EV_BRANDS = ("Mercedes-Benz", "Audi", "VW", "BYD", "BMW", "Škoda", "Tesla", "Hyundai", "Kia", "Renault", "Cupra", "Seat", "Volvo", "Polestar", "Opel", "Ford", "Porsche", "Andere")
EV_BODIES = ("limousine", "suv", "kombi", "kompakt")
EV_COLORS = ("blue", "red", "white", "black", "silver", "green")
EV_KEYS = ("soc", "odo", "range", "plug", "power", "charging")
EV_DOMAINS = {
    "soc": ("sensor",), "odo": ("sensor",), "range": ("sensor",), "power": ("sensor",),
    "plug": ("binary_sensor", "sensor", "switch"), "charging": ("binary_sensor", "sensor", "switch"),
}


# --------------------------------------------------------------------------- Rechnen
def split_power(g: float, s: float, b: float, n: float) -> dict[str, float]:
    """Geräteleistung g anteilig auf Solar (s), Batterie (b) und Netz (n) verteilen."""
    g, s, b, n = max(g, 0.0), max(s, 0.0), max(b, 0.0), max(n, 0.0)
    t = s + b + n
    if t <= 0:
        return {"solar": 0.0, "battery": 0.0, "grid": g}
    return {"solar": g * s / t, "battery": g * b / t, "grid": g * n / t}


# --- Speicher-Mischpreis (Speicherkosten „Automatisch“): Sonne zählt mit der Einspeisevergütung, Netz mit dem Strompreis, dazu der Verlust
BAT_MODES = ("auto", "fix", "free")
BAT_EFF_DEFAULT = 90.0      # Wirkungsgrad Laden/Entladen in %
BAT_CAP_KWH = 30.0          # so viel „Gedächtnis“ hat der Mischpreis höchstens (kWh); mehr wird anteilig vergessen
BAT_MIN_KWH = 0.2           # darunter ist der Mischpreis noch nicht belastbar (dann gilt der feste Wert)


def new_bat() -> dict[str, float]:
    """Zustand des Speichers: e = gespeicherte Energie (kWh), v = ihr Wert (€), es = Anteil aus Sonne (kWh)."""
    return {"e": 0.0, "v": 0.0, "es": 0.0}


def charge_split(charge_w: float, pv_w: float, grid_w: float) -> float:
    """Anteil (0–1) der Ladeleistung, der aus Sonne kommt. Sonne und Netz speisen Haus und Speicher anteilig, wie bei den Geräten.

    Ohne Netzbezug kommt alles aus Sonne. Ohne Sonne und ohne Netz gibt es nichts zu verteilen (dann Sonne = 1, es zählt kein Netz).
    """
    pv, gr = max(pv_w, 0.0), max(grid_w, 0.0)
    if charge_w <= 0 or pv + gr <= 0:
        return 1.0
    return pv / (pv + gr)


def bat_step(st: dict[str, float], charge_kwh: float, dis_kwh: float, solar_share: float, price: float, feed: float,
             eff_pct: float = BAT_EFF_DEFAULT) -> None:
    """Speicher fortschreiben: erst laden (Wert = Sonne × Einspeisevergütung + Netz × Strompreis, gespeichert wird nur der Wirkungsgrad-Anteil),
    dann entladen (die entnommenen kWh nehmen ihren Anteil am Wert mit)."""
    eff = min(max(eff_pct, 50.0), 100.0) / 100
    sh = min(max(solar_share, 0.0), 1.0)
    if charge_kwh > 0:
        st["e"] += charge_kwh * eff
        st["es"] += charge_kwh * eff * sh
        st["v"] += charge_kwh * (sh * max(feed, 0.0) + (1 - sh) * max(price, 0.0))
    if dis_kwh > 0 and st["e"] > 0:
        f = min(dis_kwh / st["e"], 1.0)
        st["e"] -= st["e"] * f
        st["v"] -= st["v"] * f
        st["es"] -= st["es"] * f
    if st["e"] < 1e-6:
        st["e"] = st["v"] = st["es"] = 0.0
    elif st["e"] > BAT_CAP_KWH:      # sehr alte Anteile vergessen, der Preis bleibt gleich
        k = BAT_CAP_KWH / st["e"]
        st["e"] *= k; st["v"] *= k; st["es"] *= k


def bat_price(st: dict[str, float]) -> float | None:
    """Mischpreis in €/kWh je entnommener kWh, None solange zu wenig im Speicher gemerkt ist."""
    return st["v"] / st["e"] if st["e"] >= BAT_MIN_KWH else None


def bat_solar_pct(st: dict[str, float]) -> float | None:
    """Anteil Sonne an der gespeicherten Energie in % (für die Kachel)."""
    return 100.0 * st["es"] / st["e"] if st["e"] >= BAT_MIN_KWH else None


def bat_day_add(row: list[float], charge_kwh: float, dis_kwh: float, solar_share: float, price: float, feed: float) -> None:
    """Tageswert Speicher fortschreiben: [geladen kWh, davon aus Sonne kWh, Wert der Ladung €, entladen kWh]."""
    sh = min(max(solar_share, 0.0), 1.0)
    if charge_kwh > 0:
        row[0] += charge_kwh
        row[1] += charge_kwh * sh
        row[2] += charge_kwh * (sh * max(feed, 0.0) + (1 - sh) * max(price, 0.0))
    if dis_kwh > 0:
        row[3] += dis_kwh


def clean_bd(raw: Any) -> dict[str, list[float]]:
    """Gespeicherte Tageswerte des Speichers prüfen (Datum JJJJ-MM-TT, vier Zahlen ≥ 0), höchstens KEEP_DAYS Tage."""
    out: dict[str, list[float]] = {}
    for k, v in (raw.items() if isinstance(raw, dict) else []):
        if not (isinstance(k, str) and re.match(r"^\d{4}-\d{2}-\d{2}$", k) and isinstance(v, list) and len(v) == 4):
            continue
        try:
            row = [max(float(x), 0.0) for x in v]
        except (TypeError, ValueError):
            continue
        row[1] = min(row[1], row[0])
        out[k] = row
    return dict(sorted(out.items())[-KEEP_DAYS:])


def bat_period(bd: dict[str, list[float]], prefix: str) -> dict[str, float | None]:
    """Speicher über einen Zeitraum (Tag „JJJJ-MM-TT“ oder Monat „JJJJ-MM“): geladen kWh, Anteil Sonne %, Ø Ladepreis ct/kWh, entladen kWh."""
    chg = sun = val = dis = 0.0
    for k, r in bd.items():
        if k.startswith(prefix):
            chg += r[0]; sun += r[1]; val += r[2]; dis += r[3]
    return {"chg": round(chg, 2), "dis": round(dis, 2), "sun": round(100 * sun / chg) if chg > 0 else None, "cc": round(100 * val / chg, 1) if chg > 0 else None}


def bat_cost_now(mode: str, fix_eur: float, st: dict[str, float]) -> float:
    """Speicherkosten in €/kWh, mit denen die Ersparnis gerechnet wird. Automatisch ohne belastbaren Mischpreis: fester Wert."""
    if mode == "free":
        return 0.0
    if mode == "auto":
        mix = bat_price(st)
        return mix if mix is not None else fix_eur
    return fix_eur


PERM_RUN_S = 20 * 3600  # läuft ein Gerät so lange am Stück, ist es vermutlich ein Dauerverbraucher (Aquarium, Pflanzenlicht)


def looks_permanent(median_run_s: float, running_for_s: float | None) -> bool:
    """Hinweis „läuft dauerhaft“: typischer Durchlauf oder der aktuelle Lauf dauert mindestens 20 Stunden."""
    return median_run_s >= PERM_RUN_S or (running_for_s is not None and running_for_s >= PERM_RUN_S)


NEED_RUNS = 3  # ab so vielen Läufen gilt der Bedarf je Lauf als gelernt


def learned_need(runs: list[dict[str, Any]]) -> float | None:
    """Bedarf je Lauf in kWh: Median der letzten 10 Läufe (ein einzelner 90-Grad-Lauf zählt so nicht), None unter 3 Läufen."""
    kw = sorted(float(r["kwh"]) for r in [x for x in runs if x.get("kwh")][-10:])
    return round(median(kw), 2) if len(kw) >= NEED_RUNS else None


def restbedarf(need: float | None, dauer: float, used: float, elapsed: float, watt: float) -> tuple[float, float]:
    """Was ein laufendes Gerät voraussichtlich noch braucht: (kWh, Sekunden). need/dauer = gelernter Lauf (kWh, s), sonst None/0.
    Gelernt und noch mitten im Lauf: der Rest bis zum üblichen Ende. Läuft es länger oder ist nichts gelernt: es zieht so weiter wie jetzt,
    ohne Erfahrung eine Stunde lang, sonst eine Viertelstunde."""
    gelernt = bool(need and dauer)
    if gelernt and elapsed < dauer and need - used > 0.05:
        return need - used, max(dauer - elapsed, 900.0)
    sek = 900.0 if gelernt else 3600.0
    return max(watt, 0.0) * sek / 3.6e6, sek


DAILY_RUN_S = 8 * 3600  # läuft ein Gerät jeden Tag mindestens so lange und fast gleich lang, hängt es vermutlich an einer Zeitschaltuhr
DAILY_RUNS = 4


def runs_daily(runs: list[dict[str, Any]]) -> bool:
    """Hinweis „läuft täglich gleich“ (z. B. Pflanzenlicht): die letzten 4 Läufe dauern je mindestens 8 Stunden, weichen höchstens
    1 Stunde voneinander ab und beginnen im Abstand von etwa einem Tag. runs: Läufe eines Geräts mit "t" (Start) und "dur" (s), älteste zuerst."""
    last = [(float(r["t"]), float(r["dur"])) for r in runs if r.get("t") and r.get("dur")][-DAILY_RUNS:]
    if len(last) < DAILY_RUNS:
        return False
    durs = [d for _t, d in last]
    gaps = [b[0] - a[0] for a, b in zip(last, last[1:])]
    return min(durs) >= DAILY_RUN_S and max(durs) - min(durs) <= 3600 and all(23 * 3600 <= g <= 25 * 3600 for g in gaps)


def pick_price(entity_eur: float | None, dyn_eur: float | None, fix_eur: float) -> float:
    """Strompreis für Modul 4 in €/kWh: in den Haus-Werten gewählter Sensor, sonst dynamischer Preis aus Modul 14 (je Viertelstunde), sonst Festpreis."""
    if entity_eur is not None:
        return entity_eur
    return dyn_eur if dyn_eur is not None else fix_eur


def money(d_kwh: float, source: str, price: float, feed: float, bat_cost: float) -> tuple[float, float]:
    """Kosten und Ersparnis (in €) für d_kwh aus einer Quelle. Preise in €/kWh."""
    if source == "grid":
        return d_kwh * price, 0.0
    if source == "solar":
        return 0.0, d_kwh * (price - feed)
    return 0.0, d_kwh * (price - bat_cost)


def solar_for_house(pv: float, charge: float, export: float) -> float:
    """Solarleistung fürs Haus: Gesamterzeugung abzüglich Batterie-Ladeleistung und Einspeisung."""
    return max(max(pv, 0.0) - max(charge, 0.0) - max(export, 0.0), 0.0)


def free_solar(estimate_w: float, others_solar_w: float) -> float:
    return max(estimate_w - max(others_solar_w, 0.0), 0.0)


def cover_pct(estimate_w: float, typical_w: float) -> float:
    if typical_w <= 0:
        return 0.0
    return max(0.0, min(estimate_w / typical_w, 1.0)) * 100


RUNS_KEEP = 10  # so viele Laufzeiten je Gerät werden für den Median gemerkt
RUNS_MIN = 3  # ab so vielen Läufen zeigt Modul 4 „noch ~ Min.“


def median(values: list[float]) -> float:
    v = sorted(x for x in values if x > 0)
    if not v:
        return 0.0
    m = len(v) // 2
    return v[m] if len(v) % 2 else (v[m - 1] + v[m]) / 2


START_MIN_PCT = 50.0  # Startempfehlung nur, wenn die Sonne mindestens die Hälfte des Bedarfs deckt (wie Modul 16) …
START_MIN_WH = 500.0  # … und im Fenster mindestens 0,5 kWh zu erwarten sind


def best_start(hours: dict[int, float], now_ts: float, dur_s: float, typ_w: float, prices: dict[int, float] | None = None) -> dict[str, float] | None:
    """Beste Startzeit nach der Solarprognose: Fenster mit der höchsten Erzeugung über die Laufzeit des Geräts.

    hours: Stundenbeginn (Unix-Zeit) → erwartete Erzeugung in Wh in dieser Stunde. Betrachtet werden die nächsten 24 Stunden.
    prices (v1.4): Stundenbeginn → Preis in ct; bei gleichem Solar-Anteil (innerhalb von 3 %) gewinnt der günstigere Preis.
    Rückgabe: {"ts": Startzeit, "pct": erwartete Solardeckung in %, "ct": mittlerer Preis} oder None ohne Prognose und bei zu wenig Sonne:
    Wie in Modul 16 muss die Sonne mindestens die Hälfte des Bedarfs decken und mindestens 0,5 kWh liefern.
    """
    n = max(1, min(4, int(-(-max(dur_s, 1800) // 3600))))
    h0 = int(now_ts // 3600 * 3600)
    starts = [h for h in sorted(hours) if h0 <= h <= now_ts + 86400]
    cand = []
    for h in starts:
        wh = sum(hours.get(h + i * 3600, 0.0) for i in range(n))
        if wh > 0:
            ps = [prices[h + i * 3600] for i in range(n) if prices and h + i * 3600 in prices]
            cand.append((wh, (sum(ps) / len(ps)) if ps else None, h))
    if not cand:
        return None
    top = max(c[0] for c in cand)
    near = [c for c in cand if c[0] >= top * 0.97]
    wh, ct, at = min(near, key=lambda c: (c[1] if c[1] is not None else 1e9, -c[0], c[2]))
    pct = min(100.0, wh / n / max(typ_w, 1.0) * 100)
    if pct < START_MIN_PCT or wh < START_MIN_WH:
        return None
    out = {"ts": float(max(at, now_ts)), "pct": round(pct)}
    if ct is not None:
        out["ct"] = round(ct, 1)
    return out


NO_SUN = "Zu wenig Sonne in Sicht"


def no_sun_ahead(hours: dict[int, float], now_ts: float, best: dict[str, Any] | None) -> bool:
    """Reicht die Prognose weit genug (mindestens 12 Stunden) und enthält trotzdem kein lohnendes Fenster? Dann wäre „Besser warten“ falsch."""
    return best is None and bool(hours) and max(hours) >= now_ts + 12 * 3600


def advice(cover: float) -> str:
    if cover >= 70:
        return "Jetzt starten"
    if cover >= 30:
        return "Teilweise Solar"
    return "Besser warten"


def watts(state: str | None, unit: str | None) -> float | None:
    """Zahlenwert eines Sensors in Watt (kW wird umgerechnet); None bei ungültigem Wert."""
    if state in (None, "", "unknown", "unavailable"):
        return None
    try:
        v = float(str(state).replace(",", "."))
    except ValueError:
        return None
    return v * 1000 if unit == "kW" else v


def rate_eur(value: float, unit: str | None) -> float:
    """Preis aus einem Sensor in €/kWh (Cent-Angaben werden umgerechnet)."""
    u = (unit or "").lower()
    if re.search(r"ct|cent", u):
        return value / 100
    return value if (re.search(r"€|eur", u) or value < 5) else value / 100


def grid_import_w(value: float, sign: str) -> float:
    """Netzleistung in Watt; positiv = Bezug. sign „import“: Bezug ist positiv, sonst Einspeisung."""
    return value if sign == "import" else -value


# --------------------------------------------------------------------------- Zeiträume
def new_day() -> list[float]:
    """[solar, battery, grid (kWh), Kosten €, Ersparnis €, Durchläufe]."""
    return [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]


def prune_days(days: dict[str, list[float]], today: date) -> None:
    cutoff = today.toordinal() - KEEP_DAYS
    for k in [k for k in days if _ord(k) < cutoff]:
        del days[k]


def _ord(key: str) -> int:
    try:
        return date.fromisoformat(key).toordinal()
    except ValueError:
        return 0


def period_sum(days: dict[str, list[float]], prefix: str) -> dict[str, float]:
    """Summe aller Tage, deren Schlüssel mit prefix beginnt („2026-10-27“, „2026-10“, „2026“, „“)."""
    t = new_day()
    for k, v in days.items():
        if k.startswith(prefix):
            for i in range(6):
                t[i] += v[i]
    return {"kwh": t[0] + t[1] + t[2], "cost": t[3], "saved": t[4], "runs": t[5]}


def clean_days(raw: Any) -> dict[str, list[float]]:
    out: dict[str, list[float]] = {}
    if not isinstance(raw, dict):
        return out
    for k, v in raw.items():
        if not (isinstance(k, str) and re.match(r"^\d{4}-\d{2}-\d{2}$", k) and isinstance(v, list) and len(v) == 6):
            continue
        try:
            out[k] = [max(float(x), 0.0) for x in v]
        except (TypeError, ValueError):
            continue
    return out


def history(days: dict[str, list[float]]) -> list[dict[str, Any]]:
    return [{"d": k, "s": round(v[0], 4), "b": round(v[1], 4), "g": round(v[2], 4), "cost": round(v[3], 4), "saved": round(v[4], 4), "n": int(v[5])}
            for k, v in sorted(days.items())]


# --------------------------------------------------------------------------- Prüfen
def _entity(v: Any, domains: tuple[str, ...]) -> str:
    return v if isinstance(v, str) and len(v) <= 120 and _ENTITY.match(v) and v.split(".")[0] in domains else ""


def _text(v: Any, n: int) -> str:
    return re.sub(r"[<>\"'&]", "", str(v or "").strip())[:n]


def _num(v: Any, lo: float, hi: float, default: float) -> float:
    try:
        x = float(v)
    except (TypeError, ValueError):
        return default
    return min(max(x, lo), hi)


def clean_gs(raw: Any) -> dict[str, Any]:
    """Einstellungen von Modul 4 (Gerätestrom)."""
    raw = raw if isinstance(raw, dict) else {}
    devices: list[dict[str, Any]] = []
    seen: set[str] = set()
    for d in (raw.get("devices") or [])[:MAX_DEVICES] if isinstance(raw.get("devices"), list) else []:
        if not isinstance(d, dict):
            continue
        did = str(d.get("id") or "")
        if not _ID.match(did) or did in seen:
            continue
        seen.add(did)
        devices.append({
            "id": did, "name": _text(d.get("name"), 30) or "Gerät", "ent": _entity(d.get("ent"), ("sensor",)),
            "thr": int(_num(d.get("thr"), 1, 500, 20)), "end": int(_num(d.get("end"), 1, 120, 5)),
            "typ": d.get("typ") if d.get("typ") in GS_TYPES else "",
            "perm": bool(d.get("perm")),  # Dauerverbraucher: keine Startzeit-Empfehlung, Verbrauch und Kosten zählen weiter
        })
    notify: list[str] = []
    for n in raw.get("notify") if isinstance(raw.get("notify"), list) else []:
        if isinstance(n, str) and _NOTIFY.match(n) and n not in notify and len(notify) < MAX_NOTIFY:
            notify.append(n)
    # Speicherkosten: bestehende Einstellungen (mit „bat_cost“) behalten ihren festen Wert, neue starten mit „Automatisch“
    bat_mode = raw.get("bat_mode") if raw.get("bat_mode") in BAT_MODES else ("fix" if "bat_cost" in raw else "auto")
    return {"devices": devices, "bat_cost": round(_num(raw.get("bat_cost"), 0, 100, 0.0), 2),
            "bat_mode": bat_mode, "bat_eff": round(_num(raw.get("bat_eff"), 50, 100, BAT_EFF_DEFAULT), 0),
            "forecast": _entity(raw.get("forecast"), ("sensor",)), "notify": notify, "cards_old": bool(raw.get("cards_old", False)),
            # v1.5: Geräte-Szene im Banner (sonst einheitlicher Banner), Bewegung nur für Modul 4, Monatsziel „€ mit Sonne“ (0 = aus)
            "scene": raw.get("scene") is not False, "anim": raw.get("anim") if raw.get("anim") in ("off", "soft", "full") else "soft",
            "goal": round(_num(raw.get("goal"), 0, 500, 0.0), 0)}


def clean_ev(raw: Any) -> dict[str, Any]:
    """Einstellungen von Modul 8 (Elektroauto & Wallbox)."""
    raw = raw if isinstance(raw, dict) else {}
    ent_raw = raw.get("ent") if isinstance(raw.get("ent"), dict) else {}
    brand = raw.get("brand")
    body, color = raw.get("body"), raw.get("color")
    return {
        "brand": _text(brand, 20),  # eine Marke aus der Liste oder eine eigene (bei „Andere“ als Freitext)
        "model": _text(raw.get("model"), 30),
        "body": body if body in EV_BODIES else "limousine",
        "color": color if color in EV_COLORS else "blue",
        "ent": {k: _entity(ent_raw.get(k), EV_DOMAINS[k]) for k in EV_KEYS},
    }
