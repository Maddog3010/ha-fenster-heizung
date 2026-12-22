#!/usr/bin/env python3
"""Neues Modul nach dem Modul-Schema anlegen (next2 N6.7a, Regeln: docs/next2/MODUL_SCHEMA.md).

    python3 frontend-src/neues_modul.py bs 24 "Beispiel" --kurz "Beispiel" --symbol puzzle --satz "Ein Satz, was das Modul kann"

Legt an bzw. ergänzt:
  frontend-src/parts/12cz<id>-n2-<name>.js   Gerüst: _n2<Id>An, _n2<Id>Daten, _n2<Id>Page mit Leerzustand, Kopf und Bilanz
  tests/test_next2_<name>.py                 Seite, Leerzustand, Einstellungen-Knopf, iPhone ohne seitlichen Überlauf
  02-konstanten.js                           Steckbrief in MODS (beta, In Entwicklung) und Version 0.1 in MV
  frontend-next2/src/tokens.ts               Modulfarbe
  12c0-n2-modulregister.js                   Zeile im Register (direkt: true – die Seite kommt direkt aus dem Register)
  12ct-n2-modulblatt.js                      Einstellungen im gemeinsamen Modul-Blatt (N2_MS_HAUS)
Danach prüft es das Ergebnis mit .github/scripts/modul_pruefen.py. Mit --wurzel DIR arbeitet es in einer Kopie (für Tests).
"""
from __future__ import annotations

import argparse
import datetime
import importlib.util
import json
import pathlib
import re
import sys
import unicodedata

HIER = pathlib.Path(__file__).resolve().parents[1]


def slug(name: str) -> str:
    s = name.lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss").replace("&", "und")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", s).strip("_") or "modul"


def js(t: str) -> str:
    return t.replace("\\", "\\\\").replace('"', '\\"')


def teil(i: str, n: int, name: str, satz: str) -> str:
    X = i[0].upper() + i[1:]
    return f'''  /* ================= next2: Modul {n} {name} in der Schablone =================
     {satz}. Einstellungen öffnen im gemeinsamen Modul-Blatt. (Angelegt mit frontend-src/neues_modul.py nach docs/next2/MODUL_SCHEMA.md.) */
  _n2{X}An() {{ return this._n2SchabloneAn(); }}
  /* Daten der Seite: nur lesen, nichts schalten. null = noch nichts eingerichtet (Leerzustand). */
  _n2{X}Daten() {{
    return null;
  }}
  _n2{X}Page() {{
    const R = this._n2Reg("{i}"), d = this._n2{X}Daten(), J = (x) => esc(JSON.stringify(x));
    if (!d) return this._n2Leer(R, "Noch keine Daten – in den Einstellungen Sensoren wählen.");
    const bil = [{{ titel: "Wert", wert: "–", einheit: "", art: "info", vergleich: "" }}];   /* höchstens 4 Werte */
    return `<sw-modulseite ${{this._n2Kopf(R, d.satz || "")}}>
      <sw-bilanz slot="bilanz" werte="${{J(bil)}}"></sw-bilanz>
      <div class="card">Hauptbild – das, wofür man das Modul öffnet.</div>
      <div slot="details" class="card">Details</div>
    </sw-modulseite>`;
  }}
'''


def test(i: str, n: int, name: str) -> str:
    return f'''"""next2: Modul {n} {name} in der Schablone (angelegt mit frontend-src/neues_modul.py, Modul-Schema R9 und R12)."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

MODUL = "{i}"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {{e}}")
        yield b
        b.close()


def _seite(browser, groesse="imac"):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate("() => {{ el._mdState().on['{i}'] = true; }}")
    U.zeige(pg, MODUL)
    pg.wait_for_timeout(300)
    return ctx, pg, fehler


def test_leerzustand_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite').getAttribute('modul')") == MODUL
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite').getAttribute('titel')") == {json.dumps(name)}
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite').getAttribute('satz')")
    assert not fehler, fehler
    ctx.close()


def test_einstellungen_knopf(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite').hasAttribute('einstellungen')")
    ctx.close()


def test_handy_ohne_seitlichen_ueberlauf(browser):
    ctx, pg, fehler = _seite(browser, "iphone")
    assert pg.evaluate("() => el.hasAttribute('n2schmal')")
    assert pg.evaluate("() => el.shadowRoot.getElementById('main').scrollWidth") <= 392
    ctx.close()
'''


def ersetze(p: pathlib.Path, alt: str, neu: str) -> None:
    s = p.read_text(encoding="utf-8")
    if alt not in s:
        raise SystemExit(f"Stelle nicht gefunden in {p}: {alt[:60]}")
    p.write_text(s.replace(alt, neu, 1), encoding="utf-8")


def main(argv: list[str] | None = None) -> int:
    a = argparse.ArgumentParser(description="Neues Modul nach dem Modul-Schema anlegen")
    a.add_argument("id", help="zwei Kleinbuchstaben, z. B. bs")
    a.add_argument("nr", type=int, help="Modulnummer, z. B. 24")
    a.add_argument("name", help="Name, z. B. „Beispiel“")
    a.add_argument("--kurz", default="", help="Kurzname (Standard: Name)")
    a.add_argument("--symbol", default="modules", help="Symbol der Seite aus der Symbol-Bibliothek (_gxLib)")
    a.add_argument("--icon", default="puzzle", help="Symbol in Leiste und Menü (ic)")
    a.add_argument("--farbe", default="#7dd3fc", help="Modulfarbe")
    a.add_argument("--satz", default="Zeigt, was das Modul kann", help="ein Satz zum Modul (Steckbrief)")
    a.add_argument("--wurzel", default=str(HIER), help="Arbeitsordner (Standard: dieses Repo)")
    o = a.parse_args(argv)
    W = pathlib.Path(o.wurzel).resolve()
    P = W / "frontend-src" / "parts"
    i, n, name, kurz = o.id, o.nr, o.name, o.kurz or o.name
    if not re.fullmatch(r"[a-z]{2}", i):
        raise SystemExit("Die ID besteht aus zwei Kleinbuchstaben (z. B. bs).")
    k = (P / "02-konstanten.js").read_text(encoding="utf-8")
    if re.search(rf'\{{ id: "{i}",', k):
        raise SystemExit(f"Die ID {i} gibt es schon.")
    if re.search(rf"\{{ id: \"\w+\", n: {n},", k):
        raise SystemExit(f"Die Nummer {n} gibt es schon.")
    s = slug(name)
    datei, tdatei = f"12cz{i}-n2-{s}.js", f"test_next2_{s}.py"
    ver = json.loads((W / "custom_components" / "fenster_heizung" / "manifest.json").read_text(encoding="utf-8"))["version"]
    heute = datetime.date.today().isoformat()
    (P / datei).write_text(teil(i, n, name, o.satz), encoding="utf-8")
    (W / "tests" / tdatei).write_text(test(i, n, name), encoding="utf-8")
    m = re.search(r"^const MODS = \[.*\];$", k, re.M)
    zeile = m.group(0)
    ersetze(P / "02-konstanten.js", zeile, zeile[:-2] + f', {{ id: "{i}", n: {n}, name: "{js(name)}", short: "{js(kurz)}", icon: "{o.icon}", tag: "{js(o.satz)}", beta: true, stage: "dev" }}];')
    ersetze(P / "02-konstanten.js", "const MV = {\n", f'const MV = {{\n  {i}: {{ v: "0.1", b: 1, d: "{heute}", p: "{ver}", log: [["0.1", 1, "{ver}", "Neues Modul (angelegt mit neues_modul.py)"]] }},\n')
    tok = W / "frontend-next2" / "src" / "tokens.ts"
    t = tok.read_text(encoding="utf-8")
    j = t.index("export const MODULE: Werte = {")
    e = t.index("\n};", j)
    tok.write_text(t[:e] + f'\n  {i}: "{o.farbe}",' + t[e:], encoding="utf-8")
    ersetze(P / "12c0-n2-modulregister.js", "    abrechnung: {",
            f'    {i}: {{ titel: "{js(name)}", symbol: "{o.symbol}", datei: "{datei}", blatt: "gemeinsam", test: "{tdatei}", direkt: true, raum: "nein", protokoll: "nein" }},\n    abrechnung: {{')
    ersetze(P / "12ct-n2-modulblatt.js", "static N2_MS_HAUS = { ", f"static N2_MS_HAUS = {{ {i}: [], ")
    print(f"  angelegt  frontend-src/parts/{datei}   (Gerüst nach Schema)")
    print(f"  angelegt  tests/{tdatei}   (Seite, Leerzustand, Einstellungen, iPhone)")
    print(f"  ergänzt   02-konstanten.js  MODS + MV 0.1")
    print(f"  ergänzt   tokens.ts         Modulfarbe {o.farbe}")
    print(f"  ergänzt   12c0-n2-modulregister.js, 12ct-n2-modulblatt.js (gemeinsames Blatt)")
    spec = importlib.util.spec_from_file_location("modul_pruefen", HIER / ".github" / "scripts" / "modul_pruefen.py")
    mp = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mp)
    mp.wurzel(W)
    v, _, _ = mp.pruefen()
    eigene = [x for x in v if x[0] == i]
    for x in eigene:
        print(f"  ✗ {x[1]} {x[2]}")
    if eigene:
        return 1
    print(f"  modul_pruefen: {i} nach Schema. Weiter: python3 frontend-src/build.py, Seite füllen (_n2{i[0].upper() + i[1:]}Daten), Test erweitern.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
