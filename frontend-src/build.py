#!/usr/bin/env python3
"""Baut das Dashboard (panel.js) aus den Quelldateien in frontend-src/parts.

  python3 frontend-src/build.py          baut custom_components/fenster_heizung/frontend/panel.js
  python3 frontend-src/build.py --check  prüft nur, ob panel.js zu den Quelldateien passt (für CI)

Die Teile werden in der Reihenfolge ihres Dateinamens (01-, 02-, ...) ohne Zusatz aneinandergehängt.
Vorher wird frontend-src/parts/02b-releases.js aus CHANGELOG.md erzeugt (letzte stabile Versionen für
Einstellungen → System → Versionen). Diese Datei nicht von Hand ändern.
"""
import json, pathlib, re, subprocess, sys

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
    text = CHANGELOG.read_text(encoding="utf-8")
    for sec in re.split(r"^## ", text, flags=re.M)[1:]:
        m = re.match(r"\[([^\]]+)\]\s*-\s*(\d{4}-\d{2}-\d{2})", sec)
        if not m or "b" in m.group(1):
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
    "tablet": ["02c-", "02d-", "02e-", "02f-", "02g-", "02h-", "03k-", "03k2-", "03l-"],
}


def _lazy_gruppe(name: str) -> str | None:
    for g, pre in LAZY.items():
        if any(name.startswith(x) for x in pre):
            return g
    return None


def lazy_dateien() -> dict[str, tuple[str, bytes]]:
    """Gruppe -> (Dateiname mit Hash, Inhalt)."""
    import hashlib
    out: dict[str, tuple[str, bytes]] = {}
    for g in LAZY:
        teile = [p for p in sorted((ROOT / "parts").glob("*.js")) if _lazy_gruppe(p.name) == g]
        data = b"".join(p.read_bytes() for p in teile)
        data += f'\n;(globalThis.__swLazy = globalThis.__swLazy || {{}})["{g}"] = 1;\n'.encode()
        out[g] = (f"{g}.{hashlib.sha256(data).hexdigest()[:8]}.js", data)
    return out


def lazy_part(lz: dict[str, tuple[str, bytes]]) -> bytes:
    m = json.dumps({g: n for g, (n, _) in lz.items()}, separators=(",", ":"))
    return ("/* Automatisch von frontend-src/build.py erzeugt: Namen der Nachladepakete (frontend/lazy). Nicht von Hand ändern. */\n"
            f"const SW_LAZY = {m};\n").encode("utf-8")


LAZY_PART = ROOT / "parts" / "01a-nachladen-liste.js"


def build() -> bytes:
    next2()
    rp = rel_part()
    if "--check" not in sys.argv:
        REL_PART.write_bytes(rp)
    elif not REL_PART.exists() or REL_PART.read_bytes() != rp:
        sys.exit("02b-releases.js passt nicht zu CHANGELOG.md. Bitte build.py ausführen.")
    lz = lazy_dateien()
    lp = lazy_part(lz)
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
    parts = [p for p in sorted((ROOT / "parts").glob("*.js")) if not _lazy_gruppe(p.name)]
    if not parts:
        sys.exit("Keine Teile in frontend-src/parts gefunden")
    return b"".join(p.read_bytes() for p in parts)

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


def main() -> None:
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
    print(f"panel.js gebaut ({len(data):,} Bytes aus {len([p for p in (ROOT / 'parts').glob('*.js') if not _lazy_gruppe(p.name)])} Teilen, Nachladepakete: {', '.join(n for n, _ in lazy_dateien().values())})")

if __name__ == "__main__":
    main()
