#!/usr/bin/env python3
"""Baut das Dashboard (panel.js) aus den Quelldateien in frontend-src/parts.

  python3 frontend-src/build.py          baut custom_components/fenster_heizung/frontend/panel.js
  python3 frontend-src/build.py --check  prüft nur, ob panel.js zu den Quelldateien passt (für CI), dazu das Modul-Schema

Die Teile werden in der Reihenfolge ihres Dateinamens (01-, 02-, ...) ohne Zusatz aneinandergehängt.
Vorher wird frontend-src/parts/02b-releases.js aus CHANGELOG.md erzeugt (letzte stabile Versionen für
Einstellungen → System → Versionen). Diese Datei nicht von Hand ändern.
"""
import json, os, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT.parent / "custom_components" / "fenster_heizung" / "frontend" / "panel.js"

CHANGELOG = ROOT.parent / "CHANGELOG.md"
REL_PART = ROOT / "parts" / "02b-releases.js"
REL_MAX = 8  # so viele stabile Versionen werden mitgeliefert (angezeigt werden 5)


def _short(txt: str, n: int = 140) -> str:
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt if len(txt) <= n else txt[: n - 1].rsplit(" ", 1)[0] + " …"


def releases() -> list[dict]:
    """Stabile Versionen (ohne b1, b2 …) mit kurzen Änderungspunkten aus CHANGELOG.md."""
    out: list[dict] = []
    # In einer stabilen Version zählen auch die Vorabversionen nicht, sonst füllen sie die Liste und die letzten stabilen fehlen
    stabil = not re.search(r"[bnx]\d+$", json.loads(MANIFEST.read_text(encoding="utf-8")).get("version", ""))
    text = CHANGELOG.read_text(encoding="utf-8")
    for sec in re.split(r"^## ", text, flags=re.M)[1:]:
        m = re.match(r"\[([^\]]+)\]\s*-\s*(\d{4}-\d{2}-\d{2})", sec)
        if not m or "b" in m.group(1) or (stabil and re.search(r"[nx]\d+$", m.group(1))):
            continue
        items, chips, fix = [], [], False
        for line in sec.splitlines():
            if line.startswith("### "):
                fix = line[4:].strip().lower().startswith("behoben")
                continue
            if not line.startswith("- "):  # nur Hauptpunkte, keine Unterpunkte
                continue
            body = line[2:].strip()
            b = re.match(r"\*\*(.+?)\*\*", body)
            t = b.group(1) if b else re.split(r"(?<=[.!?])\s", body, maxsplit=1)[0]
            t = re.sub(r"[*_`]", "", t).strip()
            c = re.match(r"(Modul \d+)[^(:]*\((v[\d.]+(?: Build \d+)?)\):\s*(.*)", t)
            if c:
                chip = f"{c.group(1)} · {c.group(2)}"
                if chip not in chips:
                    chips.append(chip)
                t = c.group(3)
            t = t.rstrip(":.").strip()
            if t and not t.lower().startswith("modulversionen"):
                items.append(_short(("Behoben: " if fix else "") + t[0].upper() + t[1:]))
        if items:
            out.append({"v": m.group(1), "d": m.group(2), "t": items[:3], "c": chips[:3]})
        if len(out) >= REL_MAX:
            break
    return out


MANIFEST = ROOT.parent / "custom_components" / "fenster_heizung" / "manifest.json"


def rel_part() -> bytes:
    data = json.dumps(releases(), ensure_ascii=False, separators=(",", ":"))
    fe = json.dumps(json.loads(MANIFEST.read_text(encoding="utf-8")).get("version", ""))
    return ("/* Automatisch aus CHANGELOG.md erzeugt (frontend-src/build.py). Nicht von Hand ändern. */\n"
            f"const REL = {data};\n"
            "/* Version dieser Oberfläche (aus manifest.json). Weicht sie von der installierten ab, läuft im Browser noch die alte Seite. */\n"
            f"const FE_VER = {fe};\n").encode("utf-8")


NEXT2 = ROOT.parent / "frontend-next2"   # neue Oberfläche (next2): Lit + TypeScript, esbuild → parts/zz-next2.js


def next2() -> None:
    """Baut (oder prüft mit --check) parts/zz-next2.js aus frontend-next2/src. Ohne installierte Node-Pakete
    (npm install in frontend-next2) bleibt die Datei im Repo unverändert, damit panel.js trotzdem vollständig ist."""
    if not (NEXT2 / "package.json").exists():
        return
    if not (NEXT2 / "node_modules" / "esbuild").exists():
        if not (ROOT / "parts" / "zz-next2.js").exists():
            sys.exit("parts/zz-next2.js fehlt. Bitte in frontend-next2 „npm install“ ausführen und build.py erneut starten.")
        print("Hinweis: frontend-next2 ohne Node-Pakete – zz-next2.js aus dem Repo verwendet")
        return
    args = ["node", "build.mjs"] + (["--check"] if "--check" in sys.argv else [])
    r = subprocess.run(args, cwd=NEXT2, capture_output=True, text=True)
    if r.returncode:
        sys.exit((r.stderr or r.stdout).strip())
    if "--check" not in sys.argv:
        t = subprocess.run(["npx", "--no-install", "tsc", "--noEmit"], cwd=NEXT2, capture_output=True, text=True)
        if t.returncode:
            sys.exit("TypeScript-Prüfung fehlgeschlagen:\n" + (t.stdout or t.stderr))


# Nachladepakete: Teile, die nicht in panel.js stehen, sondern als eigene Datei mit Hash im Namen unter frontend/lazy/ liegen.
# Sie werden erst geladen, wenn sie gebraucht werden (swLazy in 01b-nachladen.js). Die Teile bleiben gewöhnliche
# Dateien in parts/; der Name der gebauten Datei steht als SW_LAZY in panel.js.
LAZY_DIR = OUT.parent / "lazy"
LAZY = {
    "tablet": ["02c-", "02d-", "02e-", "02f-", "02g-", "02h-", "02i-", "03k-", "03k2-", "03l-", "03l2-"],
    "szene": ["02j-"],   # Modul 6: Haus in 3D (three.js), erst mit dem Reiter „Fassade“
}


KLEIN = "--lesbar" not in sys.argv   # N14: ausgelieferte Dateien ohne Leerraum und Kommentare; lesbar bleiben die Quellen in parts/


def klein(texte: list[str]) -> list[str]:
    """Leerraum und Kommentare entfernen (esbuild), Namen bleiben gleich. Lizenzhinweise bleiben stehen. Fehlen die Node-Pakete, bleibt alles lesbar."""
    esb = NEXT2 / "node_modules" / ".bin" / "esbuild"
    if not KLEIN or not esb.exists():
        return texte
    from concurrent.futures import ThreadPoolExecutor

    def eins(t: str) -> str:
        r = subprocess.run([str(esb), "--minify-whitespace", "--charset=utf8", "--legal-comments=inline", "--loader=js", "--log-level=error"], input=t, capture_output=True, text=True, encoding="utf-8")
        if r.returncode:
            sys.exit("Verkleinern fehlgeschlagen:\n" + r.stderr[:2000])
        return r.stdout
    with ThreadPoolExecutor(4) as ex:
        return list(ex.map(eins, texte))


def _lazy_gruppe(name: str) -> str | None:
    for g, pre in LAZY.items():
        if any(name.startswith(x) for x in pre):
            return g
    return None


def _hash_name(g: str, data: bytes) -> str:
    import hashlib
    return f"{g}.{hashlib.sha256(data).hexdigest()[:8]}.js"


def lazy_dateien(methoden: bytes | None = None) -> dict[str, tuple[str, bytes]]:
    """Gruppe -> (Dateiname mit Hash, Inhalt)."""
    import hashlib
    out: dict[str, tuple[str, bytes]] = {}
    if methoden is not None:
        d = TEIL.join(klein(methoden.decode("utf-8").split(TEIL))).encode("utf-8") + '\n;(globalThis.__swLazy = globalThis.__swLazy || {})["methoden"] = 1;\n'.encode()
        out["methoden"] = (_hash_name("methoden", d), d)
    for g in LAZY:
        teile = [p for p in sorted((ROOT / "parts").glob("*.js")) if _lazy_gruppe(p.name) == g]
        data = klein([b"".join(p.read_bytes() for p in teile).decode("utf-8")])[0].encode("utf-8")
        data += f'\n;(globalThis.__swLazy = globalThis.__swLazy || {{}})["{g}"] = 1;\n'.encode()
        out[g] = (f"{g}.{hashlib.sha256(data).hexdigest()[:8]}.js", data)
    for p in sorted((ROOT / "module").glob("*.js")):   # Module 17, 18, 20, 21 (N9c): je eine Datei, geladen per import(), wenn das Modul an ist
        d = klein([p.read_text(encoding="utf-8")])[0].encode("utf-8")
        out[f"modul-{p.stem}"] = (_hash_name(f"modul-{p.stem}", d), d)
    return out


def lazy_part(lz: dict[str, tuple[str, bytes]], namen: list[str]) -> bytes:
    m = json.dumps({g: n for g, (n, _) in lz.items()}, separators=(",", ":"))
    kern_css = "\n".join(json.loads(KERN_STILE.read_text(encoding="utf-8"))) if KERN_STILE.exists() else ""
    return ("/* Automatisch von frontend-src/build.py erzeugt: Namen der Nachladepakete (frontend/lazy) und der ausgelagerten Methoden. Nicht von Hand ändern. */\n"
            f"const SW_LAZY = {m};\n"
            f"const SW_LAZY_METHODEN = {json.dumps(','.join(namen), ensure_ascii=False)}.split(\",\");\n"
            f"const CSS_KERN = {json.dumps(kern_css, ensure_ascii=False)};\n"
            f"const SW_GX_REST = new Set({json.dumps(','.join(GX_REST))}.split(\",\"));\n").encode("utf-8")


LAZY_PART = ROOT / "parts" / "01a-nachladen-liste.js"
KERN_STILE = ROOT / "kern-stile.json"     # Stilregeln, die die Startseite braucht (ebenfalls von kern_messen.py)
CSS_RE = re.compile(r"^const (CSS_\w+) = `([^`]*)`;[ \t]*$", re.M)
KERN = ROOT / "kern-methoden.json"
KERN_SYMBOLE = ROOT / "kern-symbole.json"   # Symbole der Bibliothek _gxLib, die der Start zeigt (kern_messen.py)
TEIL = "\n//@@TEIL@@\n"   # Trenner der Häppchen im Methoden-Paket (01b-nachladen.js teilt daran)
TEILE = 5                    # Methoden-Häppchen
KERN_FEST = {"_lazyWarte", "_lazyFehlt", "_cssAlles", "_render", "_renderJetzt", "_lesWrap", "_lesNoetig", "_n2Finde", "_schluesselAnders", "_n2Gleich", "_n2Hand", "_n2Halt", "_scFahrtAn", "_scFahrtAus", "_scFaehrt"}   # müssen auch dann laufen, wenn das Paket fehlt          # Methoden, die schon beim Start laufen (python3 frontend-src/kern_messen.py)
KLASSE = ("04", "05", "06", "07", "08", "09", "10", "11", "12", "13")   # Teile, die zusammen die Klasse der Oberfläche bilden
CLASS_NAME = "FensterHeizungPanel"


def zerlegen(klasse_text: str) -> dict:
    """Klasse in Mitglieder zerlegen (TypeScript-Parser aus frontend-next2/node_modules)."""
    if not (NEXT2 / "node_modules" / "typescript").exists():
        sys.exit("Für die Zerlegung der Methoden fehlt TypeScript. Bitte in frontend-next2 „npm install“ ausführen.")
    import tempfile
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write(klasse_text)
        pfad = f.name
    try:
        r = subprocess.run(["node", str(ROOT / "zerlegen.mjs"), pfad], capture_output=True, text=True)
    finally:
        os.unlink(pfad)
    if r.returncode:
        sys.exit("Zerlegung der Klasse fehlgeschlagen:\n" + (r.stderr or r.stdout))
    return json.loads(r.stdout)


def stile_teilen(teile: list[pathlib.Path]) -> tuple[dict[str, bytes], str]:
    """Reine Stil-Konstanten (const CSS_X = `…`; ohne ${…}) wandern ins Methoden-Paket. In panel.js bleibt `let CSS_X = "";`,
    beim Laden des Pakets bekommen sie ihren Text. Rückgabe: (Teil -> neuer Inhalt, Zuweisungen fürs Paket)."""
    neu: dict[str, bytes] = {}
    zuw: list[str] = []
    for p in teile:
        if not p.name.startswith("03"):
            continue
        s = p.read_text(encoding="utf-8")

        def raus(m: re.Match) -> str:
            if "${" in m.group(2):
                return m.group(0)
            zuw.append(f"{m.group(1)} = `{m.group(2)}`;\n")
            return f'let {m.group(1)} = "";'
        s2 = CSS_RE.sub(raus, s)
        if s2 != s:
            neu[p.name] = s2.encode("utf-8")
    return neu, "".join(zuw)


KONST_RE = re.compile(r"^const (GA_SCENE|GA_TANK) = (.*);[ \t]*$", re.M)   # N14: nur Modul 10 zeichnet damit
MV_RE = re.compile(r"^(  (\w+): \{ v: .*?), log: (\[\[.*\]\]) \},?$", re.M)       # Änderungslisten der Module: erst im Versionen-Fenster nötig


def konstanten_teilen(teile: list[pathlib.Path], neu: dict[str, bytes]) -> str:
    """Große Konstanten, die der Start nicht braucht, wandern wie die Stile ins Methoden-Paket."""
    zuw: list[str] = []
    for p in teile:
        s = (neu.get(p.name) or p.read_bytes()).decode("utf-8")

        def raus(m: re.Match) -> str:
            zuw.append(f"{m.group(1)} = {m.group(2)};\n")
            return f'let {m.group(1)} = "";'

        def log(m: re.Match) -> str:
            zuw.append(f"MV.{m.group(2)}.log = {m.group(3)};\n")
            return f"{m.group(1)}, log: [], n: {m.group(3).count('], [') + 1} }},"
        s2 = KONST_RE.sub(raus, s)
        if p.name.startswith("02-"):
            s2 = MV_RE.sub(log, s2)
        if s2 != s:
            neu[p.name] = s2.encode("utf-8")
    return "".join(zuw)


GX_REST: list[str] = []   # Namen der ausgelagerten Symbole (für SW_GX_REST in 01a-nachladen-liste.js)


def gx_teilen(mitglieder: list[dict]) -> list[dict]:
    """Symbol-Bibliothek _gxLib teilen: Start-Symbole bleiben, der Rest wird zur Methode _gxLibRest (Nachladepaket)."""
    import tempfile
    i = next((k for k, m in enumerate(mitglieder) if m["n"] == "_gxLib"), None)
    if i is None:
        sys.exit("_gxLib nicht gefunden (05d-grafik.js)")
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write(mitglieder[i]["t"])
        pfad = f.name
    try:
        r = subprocess.run(["node", str(ROOT / "gx_teilen.mjs"), pfad, str(KERN_SYMBOLE)], capture_output=True, text=True)
    finally:
        os.unlink(pfad)
    if r.returncode:
        sys.exit("Teilen der Symbol-Bibliothek fehlgeschlagen:\n" + (r.stderr or r.stdout))
    g = json.loads(r.stdout)
    GX_REST[:] = g["namen"]
    return mitglieder[:i] + [{**mitglieder[i], "t": g["kern"]}, {"n": "_gxLibRest", "m": True, "t": g["rest"]}] + mitglieder[i + 1:]


def methoden_paket(klasse_text: str, zuweisungen: str = "") -> tuple[str, str, list[str]]:
    """(Kern der Klasse, Nachladepaket, Namen der ausgelagerten Methoden). Im Kern bleiben alles außer gewöhnlichen
    Methoden (Konstruktor, get/set, static, Felder) und die Methoden aus kern-methoden.json."""
    kern = set(json.loads(KERN.read_text(encoding="utf-8"))) | KERN_FEST
    z = zerlegen(klasse_text)
    if KERN_SYMBOLE.exists():
        z["mitglieder"] = gx_teilen(z["mitglieder"])
    bleibt, geht, namen = [], [], []
    for m in z["mitglieder"]:
        if m["m"] and m["n"] not in kern and m["n"] != "constructor":
            geht.append(m["t"]); namen.append(m["n"])
        else:
            bleibt.append(m["t"])
    if len(set(namen)) != len(namen):
        sys.exit("Methodenname kommt doppelt vor: " + ", ".join(sorted({n for n in namen if namen.count(n) > 1})))
    kern_text = z["kopf"] + "".join(bleibt) + z["ende"]
    # N6.4b: Paket in Häppchen (TEIL trennt sie), damit das Ausführen auf langsamen Geräten die Seite nicht lange blockiert.
    # Erst die Stile, dann die Methoden in TEILE etwa gleich großen Stücken; jedes Stück ist für sich ausführbar.
    stuecke, cur, ziel = [], [], max(1, sum(len(x) for x in geht) // TEILE)
    for g in geht:
        cur.append(g)
        if sum(len(x) for x in cur) >= ziel and len(stuecke) < TEILE - 1:
            stuecke.append(cur); cur = []
    if cur:
        stuecke.append(cur)
    methoden = [("(function (C) {\n  const L = class {" + "".join(s) + "\n  };\n"
                 "  const P = C.prototype, Q = L.prototype;\n"
                 "  for (const k of Object.getOwnPropertyNames(Q)) { if (k !== \"constructor\") Object.defineProperty(P, k, Object.getOwnPropertyDescriptor(Q, k)); }\n"
                 f"}})({CLASS_NAME});\n") for s in stuecke]
    paket = TEIL.join(([zuweisungen] if zuweisungen else []) + methoden)
    return kern_text, paket, namen


def build() -> bytes:
    next2()
    rp = rel_part()
    if "--check" not in sys.argv:
        REL_PART.write_bytes(rp)
    elif not REL_PART.exists() or REL_PART.read_bytes() != rp:
        sys.exit("02b-releases.js passt nicht zu CHANGELOG.md. Bitte build.py ausführen.")
    alle = [p for p in sorted((ROOT / "parts").glob("*.js")) if not _lazy_gruppe(p.name)]
    if not alle:
        sys.exit("Keine Teile in frontend-src/parts gefunden")
    vor = [p for p in alle if p.name[:2] < "04" or p.name == LAZY_PART.name]
    reg = [p for p in alle if p.name[:2] in KLASSE]
    nach = [p for p in alle if p not in vor and p not in reg]
    stile, zuw = stile_teilen(vor)
    zuw += konstanten_teilen(vor, stile)
    kern_text, paket, namen = methoden_paket("".join(p.read_text(encoding="utf-8") for p in reg), zuw)
    lz = lazy_dateien(paket.encode("utf-8"))
    lp = lazy_part(lz, namen)
    if "--check" not in sys.argv:
        LAZY_PART.write_bytes(lp)
        LAZY_DIR.mkdir(exist_ok=True)
        for alt in LAZY_DIR.glob("*.js"):
            if alt.name not in {n for n, _ in lz.values()}:
                alt.unlink()
        for n, d in lz.values():
            (LAZY_DIR / n).write_bytes(d)
    else:
        if not LAZY_PART.exists() or LAZY_PART.read_bytes() != lp:
            sys.exit("01a-nachladen-liste.js passt nicht zu den Teilen. Bitte build.py ausführen.")
        for n, d in lz.values():
            if not (LAZY_DIR / n).exists() or (LAZY_DIR / n).read_bytes() != d:
                sys.exit(f"lazy/{n} fehlt oder ist veraltet. Bitte build.py ausführen.")
        if {a.name for a in LAZY_DIR.glob("*.js")} != {n for n, _ in lz.values()}:
            sys.exit("lazy/ enthält veraltete Dateien. Bitte build.py ausführen.")
    return klein([(b"".join(stile.get(p.name) or p.read_bytes() for p in vor) + kern_text.encode("utf-8") + b"".join(p.read_bytes() for p in nach)).decode("utf-8")])[0].encode("utf-8")

STAMP = ROOT.parent / "custom_components" / "fenster_heizung" / "_rtcache.py"


def _rt_enc(ver: str, ts: int) -> str:
    import base64, zlib  # noqa: E401
    raw = f"{ver}|{ts}".encode()
    raw += zlib.crc32(raw + b"fh").to_bytes(4, "big")
    key = zlib.crc32(b"fenster_heizung").to_bytes(4, "big") * 16
    return base64.b85encode(bytes(b ^ key[i % len(key)] for i, b in enumerate(raw))).decode()


def stamp() -> None:
    """Erscheinungszeit einer Testversion fest im Code (Beta-Freigabe: Sponsoren 3 Tage danach). Bleibt für dieselbe Version unverändert."""
    import time
    ver = json.loads(MANIFEST.read_text(encoding="utf-8")).get("version", "")
    old = STAMP.read_text(encoding="utf-8") if STAMP.exists() else ""
    if "b" not in ver.split(".")[-1]:
        return
    if f"# {ver}\n" in old:
        return
    STAMP.write_text(f'"""Laufzeit-Zwischenspeicher (automatisch erzeugt)."""\n# {ver}\nRT = "{_rt_enc(ver, int(time.time()))}"\n', encoding="utf-8")
    print(f"Freigabe-Stempel für {ver} gesetzt")


def modul_schema() -> None:
    """Modul-Schema (N6.7a): beim Bauen nur Warnung, bei --check (vor dem Push) ein Fehler."""
    r = subprocess.run([sys.executable, str(ROOT.parent / ".github" / "scripts" / "modul_pruefen.py"), "--kurz"], capture_output=True, text=True)
    if r.returncode == 0:
        return
    if "--check" in sys.argv:
        sys.exit("Modul-Schema verletzt (docs/next2/MODUL_SCHEMA.md):\n" + r.stdout.strip())
    print("Warnung – Modul-Schema verletzt (docs/next2/MODUL_SCHEMA.md):\n" + r.stdout.strip())


def main() -> None:
    if "--lesbar" in sys.argv:   # Für die Tests: dieselben Dateien, aber mit Leerraum, in einen Ordner (ändert nichts im Repo)
        global OUT, LAZY_DIR
        ziel = pathlib.Path(sys.argv[sys.argv.index("--lesbar") + 1])
        ziel.mkdir(parents=True, exist_ok=True)
        OUT, LAZY_DIR = ziel / "panel.js", ziel / "lazy"
        alt = LAZY_PART.read_bytes()
        try:
            OUT.write_bytes(build())
        finally:
            LAZY_PART.write_bytes(alt)
        return
    modul_schema()
    if "--check" not in sys.argv:
        stamp()
    data = build()
    if "--check" in sys.argv:
        if not OUT.exists() or OUT.read_bytes() != data:
            sys.exit("panel.js passt nicht zu frontend-src/parts. Bitte build.py ausführen.")
        print("panel.js ist aktuell")
        return
    OUT.write_bytes(data)
    r = subprocess.run(["node", "--check", str(OUT)], capture_output=True, text=True)
    if r.returncode:
        sys.exit("Syntaxfehler in panel.js:\n" + r.stderr)
    print(f"panel.js gebaut ({len(data):,} Bytes aus {len([p for p in (ROOT / 'parts').glob('*.js') if not _lazy_gruppe(p.name)])} Teilen, Nachladepakete: {', '.join(sorted(f.name for f in LAZY_DIR.glob('*.js')))})")

if __name__ == "__main__":
    main()
