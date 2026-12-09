"""Modul 23 · Musik – reine Logik ohne Home Assistant (v0.1).

Enthält, was sich ohne Home Assistant prüfen lässt:
- Datenbank-Grundlage (Schema Version 1, SQLite)
- Testton als WAV (selbst erzeugt, keine Datei, kein ffmpeg)
- kurzlebige Zugangsschlüssel für die Stream-Adresse
- Zuordnung Lautsprecher → Treiber
- Prüfung für die Übersicht im Musik-Backend
"""
from __future__ import annotations

import math
import secrets
import sqlite3
import struct
import time
from typing import Any, Callable

SCHEMA_VERSION = 1
MAX_EVENTS = 200
TOKEN_TTL = 180  # Sekunden: so lange darf ein Lautsprecher den Testton abholen

# --------------------------------------------------------------------------- Datenbank
SCHEMA = (
    "CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)",
    "CREATE TABLE IF NOT EXISTS quellen (id INTEGER PRIMARY KEY, art TEXT NOT NULL, name TEXT NOT NULL, pfad TEXT NOT NULL, an INTEGER NOT NULL DEFAULT 1, stand REAL)",
    "CREATE TABLE IF NOT EXISTS interpreten (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE)",
    "CREATE TABLE IF NOT EXISTS alben (id INTEGER PRIMARY KEY, titel TEXT NOT NULL, interpret_id INTEGER, jahr INTEGER, cover TEXT)",
    "CREATE TABLE IF NOT EXISTS titel (id INTEGER PRIMARY KEY, quelle_id INTEGER, pfad TEXT NOT NULL UNIQUE, titel TEXT, interpret_id INTEGER, album_id INTEGER,"
    " nr INTEGER, dauer REAL, format TEXT, groesse INTEGER, geaendert REAL)",
    "CREATE TABLE IF NOT EXISTS lautsprecher (entity_id TEXT PRIMARY KEY, raum TEXT, treiber TEXT, max_vol INTEGER, versteckt INTEGER NOT NULL DEFAULT 0)",
    "CREATE TABLE IF NOT EXISTS warteschlange (raum TEXT NOT NULL, pos INTEGER NOT NULL, titel_id INTEGER NOT NULL, PRIMARY KEY (raum, pos))",
    "CREATE TABLE IF NOT EXISTS ereignisse (id INTEGER PRIMARY KEY AUTOINCREMENT, zeit REAL NOT NULL, art TEXT NOT NULL, text TEXT NOT NULL)",
    "CREATE INDEX IF NOT EXISTS titel_album ON titel (album_id)",
    "CREATE INDEX IF NOT EXISTS titel_interpret ON titel (interpret_id)",
)
TABELLEN = ("quellen", "interpreten", "alben", "titel", "lautsprecher", "warteschlange", "ereignisse")


def db_open(path: str) -> sqlite3.Connection:
    """Datenbank öffnen und auf Schema-Stand bringen (läuft im Executor)."""
    con = sqlite3.connect(path, timeout=10, check_same_thread=False)
    con.execute("PRAGMA journal_mode=WAL")
    with con:
        for sql in SCHEMA:
            con.execute(sql)
        row = con.execute("SELECT v FROM meta WHERE k='schema'").fetchone()
        if row is None:
            con.execute("INSERT INTO meta (k, v) VALUES ('schema', ?)", (str(SCHEMA_VERSION),))
            con.execute("INSERT OR IGNORE INTO meta (k, v) VALUES ('angelegt', ?)", (str(time.time()),))
    return con


def db_schema(con: sqlite3.Connection) -> int:
    row = con.execute("SELECT v FROM meta WHERE k='schema'").fetchone()
    try:
        return int(row[0]) if row else 0
    except (TypeError, ValueError):
        return 0


def db_zahlen(con: sqlite3.Connection) -> dict[str, int]:
    return {t: int(con.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]) for t in TABELLEN}  # noqa: S608 – feste Namen


def db_ereignis(con: sqlite3.Connection, art: str, text: str, zeit: float | None = None) -> None:
    with con:
        con.execute("INSERT INTO ereignisse (zeit, art, text) VALUES (?, ?, ?)", (zeit or time.time(), str(art)[:20], str(text)[:200]))
        con.execute("DELETE FROM ereignisse WHERE id NOT IN (SELECT id FROM ereignisse ORDER BY id DESC LIMIT ?)", (MAX_EVENTS,))


def db_ereignisse(con: sqlite3.Connection, n: int = 20) -> list[dict[str, Any]]:
    rows = con.execute("SELECT zeit, art, text FROM ereignisse ORDER BY id DESC LIMIT ?", (max(1, min(int(n), MAX_EVENTS)),)).fetchall()
    return [{"zeit": r[0], "art": r[1], "text": r[2]} for r in rows]


# --------------------------------------------------------------------------- Testton
def testton_wav(rate: int = 44100) -> bytes:
    """Kurzer Zwei-Klang-Gong (C6 → G5), 1,6 s, 16 bit mono, mit weichem Ein- und Ausblenden."""
    noten = ((1046.5, 0.0, 0.9), (783.99, 0.55, 1.6))
    n = int(rate * 1.6)
    samples = bytearray()
    for i in range(n):
        t = i / rate
        v = 0.0
        for f, start, ende in noten:
            if start <= t < ende:
                tt = t - start
                hk = min(1.0, tt / 0.01) * math.exp(-3.2 * tt)
                v += hk * (math.sin(2 * math.pi * f * tt) + 0.25 * math.sin(4 * math.pi * f * tt))
        aus = min(1.0, (1.6 - t) / 0.08)
        samples += struct.pack("<h", int(max(-1.0, min(1.0, v * 0.38 * aus)) * 32767))
    data = bytes(samples)
    kopf = b"RIFF" + struct.pack("<I", 36 + len(data)) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 1, 1, rate, rate * 2, 2, 16) + b"data" + struct.pack("<I", len(data))
    return kopf + data


# --------------------------------------------------------------------------- Zugangsschlüssel
class Schluessel:
    """Kurzlebige Schlüssel für die Stream-Adresse. Lautsprecher können sich nicht anmelden –
    die Adresse enthält deshalb einen zufälligen Schlüssel, der nach TOKEN_TTL verfällt."""

    def __init__(self, ttl: float = TOKEN_TTL, uhr: Callable[[], float] = time.monotonic) -> None:
        self.ttl = ttl
        self._uhr = uhr
        self._s: dict[str, tuple[float, str]] = {}

    def neu(self, was: str) -> str:
        self.aufraeumen()
        k = secrets.token_urlsafe(24)
        self._s[k] = (self._uhr() + self.ttl, was)
        return k

    def pruefen(self, k: str) -> str | None:
        e = self._s.get(str(k or ""))
        if not e:
            return None
        if e[0] < self._uhr():
            self._s.pop(k, None)
            return None
        return e[1]

    def aufraeumen(self) -> None:
        jetzt = self._uhr()
        for k in [k for k, e in self._s.items() if e[0] < jetzt]:
            self._s.pop(k, None)

    def __len__(self) -> int:
        return len(self._s)


# --------------------------------------------------------------------------- Lautsprecher
TREIBER = {
    "sonos": ("sonos", "Sonos"),
    "cast": ("cast", "Chromecast"),
    "dlna_dmr": ("dlna", "DLNA / UPnP"),
    "upnp": ("dlna", "DLNA / UPnP"),
    "squeezebox": ("squeeze", "Squeezebox"),
    "snapcast": ("snapcast", "Snapcast"),
    "apple_tv": ("airplay", "AirPlay"),
    "alexa_media": ("alexa", "Alexa"),
    "fully_kiosk": ("browser", "Tablet (Fully)"),
    "browser_mod": ("browser", "Tablet (Browser)"),
}
TREIBER_BAUSTUFE = {"airplay": "v0.3", "alexa": "nur Durchsagen"}
PLAY_MEDIA = 512  # MediaPlayerEntityFeature.PLAY_MEDIA


def treiber_fuer(platform: str | None) -> tuple[str, str]:
    return TREIBER.get(str(platform or "").lower(), ("allgemein", "Allgemein (URL)"))


def lautsprecher_liste(states: list[dict[str, Any]], plattform: Callable[[str], str | None]) -> list[dict[str, Any]]:
    """states: [{entity_id, state, name, features}] → Liste für Backend und Tablet, sortiert nach Name."""
    out = []
    for s in states:
        eid = str(s.get("entity_id") or "")
        if not eid.startswith("media_player."):
            continue
        tid, tname = treiber_fuer(plattform(eid))
        feat = int(s.get("features") or 0)
        st = str(s.get("state") or "unknown")
        out.append({
            "entity_id": eid, "name": str(s.get("name") or eid.split(".", 1)[1]), "state": st,
            "online": st not in ("unavailable", "unknown"), "treiber": tid, "treiber_name": tname,
            "url_ok": bool(feat & PLAY_MEDIA), "baustufe": TREIBER_BAUSTUFE.get(tid, ""),
        })
    return sorted(out, key=lambda x: x["name"].lower())


def airplay_geraet(name: str, props: dict[str, Any], host: str | None) -> dict[str, Any]:
    """Eintrag aus der Bonjour-Suche (_raop._tcp / _airplay._tcp) aufbereiten."""
    nm = str(name or "").split(".")[0]
    if "@" in nm:  # _raop: "<MAC>@<Name>"
        nm = nm.split("@", 1)[1]
    def txt(x: Any) -> str:
        return x.decode("utf-8", "ignore") if isinstance(x, (bytes, bytearray)) else str(x if x is not None else "")

    p = {txt(k).lower(): txt(v) for k, v in (props or {}).items()}
    modell = p.get("am") or p.get("model") or ""
    ft = p.get("ft") or p.get("features") or ""
    try:  # „ft“ = niedrige 32 Bit, optional „,“ + hohe 32 Bit
        teile = [int(x, 16) for x in ft.split(",")[:2]] if ft else [0]
        feat = teile[0] | ((teile[1] if len(teile) > 1 else 0) << 32)
    except ValueError:
        feat = 0
    v2 = bool(feat & (1 << 38)) or bool(p.get("pk")) or modell.startswith(("AudioAccessory", "AppleTV"))
    return {"name": nm, "host": host or "", "modell": modell, "airplay2": v2}


# --------------------------------------------------------------------------- Prüfung für die Übersicht
def pruefung(db_ok: bool, schema: int, lsp: list[dict[str, Any]], stream_url: str, airplay: list[dict[str, Any]] | None) -> list[dict[str, str]]:
    r: list[dict[str, str]] = []
    r.append({"k": "ok" if db_ok and schema == SCHEMA_VERSION else "bad", "t": f"Datenbank musik.db · Schema {schema}" if db_ok else "Datenbank ließ sich nicht öffnen"})
    r.append({"k": "ok" if stream_url else "warn", "t": f"Stream-Adresse erreichbar über {stream_url}" if stream_url else "Keine interne Adresse von Home Assistant gefunden (Einstellungen → System → Netzwerk)"})
    on = [x for x in lsp if x["online"]]
    r.append({"k": "ok" if on else "warn", "t": f"{len(on)} von {len(lsp)} Lautsprechern erreichbar" if lsp else "Noch keine Lautsprecher (media_player) in Home Assistant"})
    if any(not x["online"] for x in lsp):
        r.append({"k": "warn", "t": "Offline: " + ", ".join(x["name"] for x in lsp if not x["online"])[:180]})
    if airplay is not None:
        r.append({"k": "ok" if airplay else "info", "t": f"{len(airplay)} AirPlay-Geräte im Netzwerk gefunden – eigener Treiber kommt in v0.3" if airplay else "Keine AirPlay-Geräte gefunden (Bonjour)"})
    r.append({"k": "info", "t": "Quellen und Bibliothek kommen in v0.3"})
    return r
