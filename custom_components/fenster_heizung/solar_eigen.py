"""Modul 16 · Eigene Solar-Prognose (Quelle „Eigene Prognose“) – reine Rechenlogik, ohne Home Assistant.

Ablauf (alles in dieser Datei, nur Standardbibliothek):
1. Wetter: Open-Meteo liefert stündlich Globalstrahlung, Direktstrahlung (DNI), Diffusstrahlung und Außentemperatur (kein API-Schlüssel).
2. Sonnenstand: NOAA-Verfahren, je Stunde in der Mitte des Zeitraums.
3. Dachfläche: Umrechnung auf die geneigte Fläche (Hay-Davies) je Anlage – Neigung und Ausrichtung frei wählbar.
4. Anlage: Zelltemperatur, Systemverluste, optionale Wechselrichter-Grenze (z. B. 800 W beim Balkonkraftwerk).
   Eine Anlage kann mehrere Flächen haben (z. B. Süd + West, ein Wechselrichter): jede Fläche rechnet mit eigener Neigung und
   Ausrichtung, die Grenze des Wechselrichters gilt für die Summe.
5. Lernen (optional): aus Prognose und echtem Ertrag je Stunde entsteht eine Verschattungskarte (Sonnenstand → Faktor).
   Den Gesamtfaktor („Prognose zu optimistisch“) lernt weiterhin die bestehende Korrektur in solar.py, nicht diese Datei.

Ergebnis: Wh je Stunde, Schlüssel = ISO-Zeit des Stundenanfangs mit Zeitzone – dasselbe Format wie Forecast.Solar (wh_period).
Ausrichtung wie bei Forecast.Solar: 0 = Süd, −90 = Ost, 90 = West, ±180 = Nord.
"""
from __future__ import annotations

import math
import statistics
from datetime import datetime, timedelta, timezone
from typing import Any

API = "https://api.open-meteo.com/v1/forecast"
HOURLY = "temperature_2m,shortwave_radiation,direct_normal_irradiance,diffuse_radiation"

I_SC = 1361.0          # Solarkonstante W/m²
NOCT = 45.0            # Zelltemperatur bei 800 W/m² und 20 °C Luft
GAMMA = -0.0035        # Leistungsänderung je Kelvin über 25 °C (kristallines Silizium)
MAX_PLANTS = 8
MAX_FACES = 6          # Flächen je Anlage (z. B. Süd + West am selben Wechselrichter)
KEEP_RAW_DAYS = 2
KEEP_PAIR_DAYS = 120

# Verschattungskarte: Himmelsrichtung in 15°-Schritten, Höhe in Stufen
AZ_STEP = 15
EL_EDGES = (0, 3, 6, 10, 15, 20, 30, 45, 91)
LEARN_MIN_WH = 15.0    # nur Stunden, in denen das Modell mindestens so viel erwartet
LEARN_MIN_N = 4        # Stunden je Feld, bevor es zählt
LEARN_PRIOR = 10.0     # je weniger Stunden, desto näher an 1,0
LEARN_LIM = (0.15, 1.2)
LEARN_MIN_ALL = 20     # Stunden insgesamt, bevor überhaupt gelernt wird


def default_own() -> dict[str, Any]:
    return {"lat": None, "lon": None, "albedo": 0.2, "learn": True, "plants": []}


def _num(v: Any, lo: float, hi: float, default: float) -> float:
    try:
        x = float(v)
    except (TypeError, ValueError):
        return default
    if x != x:  # NaN
        return default
    return min(max(x, lo), hi)


def clean_own(raw: Any) -> dict[str, Any]:
    """Einstellungen prüfen und auf zulässige Werte begrenzen. lat/lon None = Standort von Home Assistant."""
    d = default_own()
    if not isinstance(raw, dict):
        return d
    for k, lim in (("lat", 90.0), ("lon", 180.0)):
        try:
            v = float(raw.get(k))
        except (TypeError, ValueError):
            v = None
        d[k] = round(v, 4) if v is not None and v == v and -lim <= v <= lim else None   # ungültig = Standort von Home Assistant
    if d["lat"] is None or d["lon"] is None:
        d["lat"] = d["lon"] = None  # nur beide oder keiner
    d["albedo"] = round(_num(raw.get("albedo"), 0.0, 0.9, 0.2), 2)
    d["learn"] = raw.get("learn") is not False
    plants = []
    for i, p in enumerate((raw.get("plants") if isinstance(raw.get("plants"), list) else [])[:MAX_PLANTS]):
        if not isinstance(p, dict):
            continue
        name = "".join(c for c in str(p.get("n") or "") if c not in "<>\"'&")[:30].strip() or f"Anlage {i + 1}"
        fr = p.get("faces") if isinstance(p.get("faces"), list) else [{"kwp": p.get("kwp"), "tilt": p.get("tilt"), "az": p.get("az")}]   # alte Form: eine Fläche
        faces = [{"kwp": round(_num(f.get("kwp"), 0.05, 500.0, 1.0), 3), "tilt": round(_num(f.get("tilt"), 0.0, 90.0, 30.0)),
                  "az": round(_num(f.get("az"), -180.0, 180.0, 0.0))} for f in fr[:MAX_FACES] if isinstance(f, dict)]
        plants.append({
            "n": name,
            "faces": faces or [{"kwp": 1.0, "tilt": 30, "az": 0}],
            "loss": round(_num(p.get("loss"), 0.0, 60.0, 14.0), 1),
            "inv_w": round(_num(p.get("inv_w"), 0.0, 1_000_000.0, 0.0)),
        })
    d["plants"] = plants
    return d


# ---------------------------------------------------------------- Sonnenstand
def sun_position(t: datetime, lat: float, lon: float) -> tuple[float, float]:
    """(Höhe über dem Horizont in °, Himmelsrichtung in ° von Nord über Ost) – NOAA-Verfahren, ohne Strahlenbrechung."""
    t = t.astimezone(timezone.utc)
    jd = 2440587.5 + t.timestamp() / 86400.0
    jc = (jd - 2451545.0) / 36525.0
    l0 = (280.46646 + jc * (36000.76983 + jc * 0.0003032)) % 360
    m = 357.52911 + jc * (35999.05029 - 0.0001537 * jc)
    e = 0.016708634 - jc * (0.000042037 + 0.0000001267 * jc)
    mr = math.radians(m)
    c = (math.sin(mr) * (1.914602 - jc * (0.004817 + 0.000014 * jc))
         + math.sin(2 * mr) * (0.019993 - 0.000101 * jc) + math.sin(3 * mr) * 0.000289)
    app = l0 + c - 0.00569 - 0.00478 * math.sin(math.radians(125.04 - 1934.136 * jc))
    obl = (23 + (26 + (21.448 - jc * (46.815 + jc * (0.00059 - jc * 0.001813))) / 60) / 60
           + 0.00256 * math.cos(math.radians(125.04 - 1934.136 * jc)))
    decl = math.asin(math.sin(math.radians(obl)) * math.sin(math.radians(app)))
    y = math.tan(math.radians(obl) / 2) ** 2
    l0r = math.radians(l0)
    eqt = 4 * math.degrees(y * math.sin(2 * l0r) - 2 * e * math.sin(mr) + 4 * e * y * math.sin(mr) * math.cos(2 * l0r)
                           - 0.5 * y * y * math.sin(4 * l0r) - 1.25 * e * e * math.sin(2 * mr))
    minutes = t.hour * 60 + t.minute + t.second / 60
    tst = (minutes + eqt + 4 * lon) % 1440
    ha = tst / 4 - 180
    if ha < -180:
        ha += 360
    latr, har = math.radians(lat), math.radians(ha)
    cz = math.sin(latr) * math.sin(decl) + math.cos(latr) * math.cos(decl) * math.cos(har)
    cz = min(1.0, max(-1.0, cz))
    zen = math.acos(cz)
    el = 90.0 - math.degrees(zen)
    sz = math.sin(zen)
    if sz < 1e-6 or abs(math.cos(latr)) < 1e-9:
        return el, 180.0
    ca = (math.sin(latr) * cz - math.sin(decl)) / (math.cos(latr) * sz)
    a = math.degrees(math.acos(min(1.0, max(-1.0, ca))))
    az = (a + 180) % 360 if ha > 0 else (540 - a) % 360
    return el, az


def clear_sky_ghi(elev: float) -> float:
    """Globalstrahlung bei wolkenlosem Himmel (Haurwitz) – für Tests, Vorschau und Plausibilität."""
    if elev <= 0:
        return 0.0
    cz = math.sin(math.radians(elev))
    return 1098.0 * cz * math.exp(-0.057 / cz)


# ---------------------------------------------------------------- Strahlung auf der Dachfläche
def poa(ghi: float, dni: float, dhi: float, elev: float, sun_az: float, tilt: float, az_south0: float,
        day_of_year: int, albedo: float = 0.2) -> float:
    """Strahlung auf der geneigten Fläche in W/m² (Hay-Davies). az_south0: 0 = Süd, −90 = Ost, 90 = West."""
    if elev <= 0 or (ghi <= 0 and dni <= 0 and dhi <= 0):
        return 0.0
    plane_az = (180.0 + az_south0) % 360
    tr, zr = math.radians(tilt), math.radians(90.0 - elev)
    cos_z = math.cos(zr)
    cos_aoi = cos_z * math.cos(tr) + math.sin(zr) * math.sin(tr) * math.cos(math.radians(sun_az - plane_az))
    beam = max(dni, 0.0) * max(cos_aoi, 0.0)
    i0 = I_SC * (1 + 0.033 * math.cos(2 * math.pi * day_of_year / 365.0))
    ai = min(max(dni / i0, 0.0), 1.0) if i0 > 0 else 0.0
    rb = max(cos_aoi, 0.0) / max(cos_z, 0.0872)   # nicht unter 5° Sonnenhöhe teilen
    sky = max(dhi, 0.0) * (ai * rb + (1 - ai) * (1 + math.cos(tr)) / 2)
    ground = max(ghi, 0.0) * albedo * (1 - math.cos(tr)) / 2
    return beam + sky + ground


def plant_wh(gs: list[float], t_air: float, p: dict[str, Any]) -> float:
    """Wh in einer Stunde für eine Anlage. gs: Strahlung auf jeder Fläche (W/m²), in der Reihenfolge von p["faces"].
    Gleichstrom aller Flächen wird addiert, danach greift die Grenze des Wechselrichters einmal für die ganze Anlage."""
    dc = 0.0
    for g, f in zip(gs, p["faces"]):
        if g <= 0:
            continue
        tc = t_air + g / 800.0 * (NOCT - 20.0)
        eff = max(0.0, 1 + GAMMA * (tc - 25.0))
        dc += f["kwp"] * 1000.0 * g / 1000.0 * eff * (1 - p["loss"] / 100.0)
    return min(dc, p["inv_w"]) if p.get("inv_w") else dc


# ---------------------------------------------------------------- Wetter
def parse_weather(js: Any) -> list[dict[str, Any]]:
    """Open-Meteo (timezone=GMT) → Stundenzeilen. Die Strahlung ist dort der Mittelwert der VORHERIGEN Stunde:
    der Zeitstempel ist das Ende, wir rechnen mit dem Anfang (t − 1 h)."""
    h = (js or {}).get("hourly") if isinstance(js, dict) else None
    if not isinstance(h, dict):
        return []
    times = h.get("time") or []
    out = []
    for i, ts in enumerate(times):
        try:
            end = datetime.fromisoformat(str(ts)).replace(tzinfo=timezone.utc)

            def col(name: str, i: int = i) -> float | None:
                v = (h.get(name) or [])[i]
                return None if v is None else float(v)

            ghi, dni, dhi, ta = col("shortwave_radiation"), col("direct_normal_irradiance"), col("diffuse_radiation"), col("temperature_2m")
        except (TypeError, ValueError, IndexError):
            continue
        if ghi is None:
            continue
        out.append({"t": end - timedelta(hours=1), "ghi": ghi, "dni": dni if dni is not None else 0.0,
                    "dhi": dhi if dhi is not None else ghi, "ta": ta if ta is not None else 10.0})
    out.sort(key=lambda r: r["t"])
    return out


async def fetch_weather(session: Any, lat: float, lon: float, timeout: Any = None) -> list[dict[str, Any]]:
    """Abruf bei Open-Meteo über eine vorhandene aiohttp-Sitzung (Home Assistant stellt sie bereit)."""
    params = {"latitude": f"{lat:.4f}", "longitude": f"{lon:.4f}", "hourly": HOURLY, "timezone": "GMT", "past_days": 1, "forecast_days": 3}
    kw = {"timeout": timeout} if timeout is not None else {}
    async with session.get(API, params=params, **kw) as r:
        if r.status != 200:
            raise RuntimeError(f"Open-Meteo: HTTP {r.status}")
        js = await r.json()
    rows = parse_weather(js)
    if not rows:
        raise RuntimeError("Open-Meteo: keine Strahlungsdaten")
    return rows


# ---------------------------------------------------------------- Prognose
def _bin(el: float, az: float) -> str:
    ei = 0
    for i in range(len(EL_EDGES) - 1):
        if EL_EDGES[i] <= el < EL_EDGES[i + 1]:
            ei = i
            break
    return f"{int(az % 360 // AZ_STEP)}:{ei}"


def shade_factor(table: dict[str, dict[str, float]] | None, el: float, az: float) -> float:
    if not table:
        return 1.0
    r = table.get(_bin(el, az))
    return float(r["f"]) if r else 1.0


def forecast(weather: list[dict[str, Any]], own: dict[str, Any], lat: float, lon: float, tz: Any,
             shade: dict[str, dict[str, float]] | None = None) -> dict[str, Any]:
    """Prognose je Anlage.
    Rückgabe: {"plants": [{"n", "wh": {ISO-Stundenanfang: Wh}}], "raw": {Tag: {Stunde: [Wh ohne Verschattung, Höhe, Richtung]}}}.
    „raw“ ist die Summe aller Anlagen vor der Verschattungskarte – daraus lernt learn_day()."""
    plants_out = [{"n": p["n"], "wh": {}} for p in own["plants"]]
    raw: dict[str, dict[str, list[float]]] = {}
    for w in weather:
        mid = w["t"] + timedelta(minutes=30)
        el, az = sun_position(mid, lat, lon)
        loc = w["t"].astimezone(tz)
        total = 0.0
        sf = shade_factor(shade, el, az) if own.get("learn", True) else 1.0
        for i, p in enumerate(own["plants"]):
            gs = [poa(w["ghi"], w["dni"], w["dhi"], el, az, f["tilt"], f["az"], mid.timetuple().tm_yday, own.get("albedo", 0.2)) for f in p["faces"]]
            wh = plant_wh(gs, w["ta"], p)
            total += wh
            plants_out[i]["wh"][loc.isoformat()] = round(wh * sf, 1)
        day = loc.date().isoformat()
        raw.setdefault(day, {})[str(loc.hour)] = [round(total, 1), round(el, 1), round(az, 1)]
    return {"plants": plants_out, "raw": raw}


# ---------------------------------------------------------------- Lernen
def freeze(store: dict[str, dict[str, list[float]]], new_raw: dict[str, dict[str, list[float]]], now: datetime) -> None:
    """Heutige Rohwerte festhalten: Stunden, die schon vorbei sind, behalten den letzten Stand vor Stundenbeginn (Nahprognose);
    kommende Stunden werden bei jedem Abruf überschrieben. Nur heute und gestern bleiben im Speicher."""
    today = now.date().isoformat()
    cur = store.setdefault(today, {})
    for h, v in (new_raw.get(today) or {}).items():
        if int(h) >= now.hour or h not in cur:
            cur[h] = v
    for k in sorted(store)[:-KEEP_RAW_DAYS]:
        store.pop(k, None)


def learn_day(pairs: dict[str, list[list[float]]], day: str, raw_day: dict[str, list[float]] | None,
              act_kwh: dict[int, float] | None) -> int:
    """Paare (Prognose, Ertrag) eines abgeschlossenen Tages merken. Gibt die Anzahl brauchbarer Stunden zurück."""
    if not raw_day or not act_kwh:
        return 0
    rows = []
    for hs, (m, el, az) in raw_day.items():
        a = act_kwh.get(int(hs))
        if a is None:
            continue
        rows.append([int(hs), round(float(m), 1), round(float(a) * 1000.0, 1), el, az])
    pairs[day] = rows
    for k in sorted(pairs)[:-KEEP_PAIR_DAYS]:
        pairs.pop(k, None)
    return sum(1 for r in rows if r[1] >= LEARN_MIN_WH)


def shade_table(pairs: dict[str, list[list[float]]]) -> dict[str, dict[str, float]]:
    """Verschattungskarte: Faktor je Feld (Himmelsrichtung × Sonnenhöhe).
    Der mittlere Fehler über alle Stunden (Wetter, Verschmutzung …) wird herausgerechnet – den korrigiert solar.correction() schon."""
    by: dict[str, list[float]] = {}
    allr: list[float] = []
    for rows in pairs.values():
        for _h, m, a, el, az in rows:
            if m < LEARN_MIN_WH:
                continue
            r = min(max(a / m, 0.0), 1.5)
            allr.append(r)
            by.setdefault(_bin(el, az), []).append(r)
    if len(allr) < LEARN_MIN_ALL:
        return {}
    g = statistics.median(allr)
    if g <= 0.05:
        return {}
    out: dict[str, dict[str, float]] = {}
    for k, v in by.items():
        n = len(v)
        if n < LEARN_MIN_N:
            continue
        rel = statistics.median(v) / g
        f = 1 + (rel - 1) * n / (n + LEARN_PRIOR)
        out[k] = {"f": round(min(max(f, LEARN_LIM[0]), LEARN_LIM[1]), 3), "n": n}
    return out
