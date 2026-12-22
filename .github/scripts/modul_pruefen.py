#!/usr/bin/env python3
"""Modul-Schema prüfen (next2 N6.7a): Jedes Modul ist nach demselben Schema gebaut.

Die Regeln stehen in docs/next2/MODUL_SCHEMA.md. Quelle ist das Modulregister (frontend-src/parts/12c0-n2-modulregister.js);
geprüft wird es gegen den Steckbrief (MODS), die Farben, die Versionen, die Teil-Dateien, die Seiten und die Tests.

    python3 .github/scripts/modul_pruefen.py            Bericht, Exit 1 bei Verstößen
    python3 .github/scripts/modul_pruefen.py --kurz     nur Verstöße und Ergebnis

Läuft in build.py --check (vor jedem Push) und als Test tests/test_next2_modulschema.py.
"""
from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PARTS = ROOT / "frontend-src" / "parts"
LIT = ROOT / "frontend-next2" / "src" / "module"
TESTS = ROOT / "tests"
FEST = ROOT / "frontend-src" / "module"
REGISTER = PARTS / "12c0-n2-modulregister.js"


def wurzel(w: pathlib.Path) -> None:
    """Anderen Arbeitsordner prüfen (neues_modul.py --wurzel, Tests in einer Kopie)."""
    global ROOT, PARTS, LIT, TESTS, FEST, REGISTER
    ROOT = pathlib.Path(w).resolve()
    PARTS = ROOT / "frontend-src" / "parts"
    LIT = ROOT / "frontend-next2" / "src" / "module"
    TESTS = ROOT / "tests"
    FEST = ROOT / "frontend-src" / "module"
    REGISTER = PARTS / "12c0-n2-modulregister.js"

# Ausnahmen sind nur für Module erlaubt, die es beim Einführen des Schemas schon gab (21.12.2026). Die Liste darf nur kürzer werden.
BESTAND_IDS = {"abrechnung", "saugroboter"}   # lange IDs aus der Zeit als Addon, stehen in Reitern und Favoriten der Nutzer
BESTAND_AUSNAHMEN = {"st", "lu", "rb", "wp", "pl"}
HOECHSTENS_AUSNAHMEN = 5
PROTOKOLL = {"fh", "ww", "ev"}   # R13: diese Module schalten und müssen ihre Entscheidungen begründen (wächst mit N10)

REGELN = {
    "R1": "Steckbrief", "R2": "Farbe", "R3": "Version", "R4": "Register", "R5": "Eigene Datei", "R6": "Namen",
    "R7": "Schablone", "R8": "Bilanz", "R9": "Leerzustand", "R10": "Einstellungen", "R11": "Symbole", "R12": "Test",
    "R13": "Protokoll", "R14": "Raum-Karte",
}


def _lies(p: pathlib.Path) -> str:
    return p.read_text(encoding="utf-8") if p.exists() else ""


def steckbriefe() -> dict[str, dict]:
    k = _lies(PARTS / "02-konstanten.js")
    out = {}
    for m in re.finditer(r'\{ id: "(\w+)", n: (\d+), name: "([^"]+)", short: "([^"]+)", icon: "(\w+)", tag: "([^"]*)"', k):
        out[m.group(1)] = {"n": int(m.group(2)), "name": m.group(3), "short": m.group(4), "icon": m.group(5), "tag": m.group(6)}
    return out


def register() -> dict[str, dict]:
    s = _lies(REGISTER)
    if "static N2_MODULE = {" not in s:
        return {}
    block = s[s.index("static N2_MODULE = {"):]
    block = block[:block.index("\n  };")]
    out = {}
    for m in re.finditer(r"^    (\w+): \{ (.*) \},$", block, re.M):
        felder = {}
        for f in re.finditer(r'(\w+): ("(?:[^"\\]|\\.)*"|true|false)', m.group(2)):
            v = f.group(2)
            felder[f.group(1)] = v[1:-1] if v.startswith('"') else v == "true"
        out[m.group(1)] = felder
    return out


def farben() -> set[str]:
    t = _lies(ROOT / "frontend-next2" / "src" / "tokens.ts")
    i = t.find('st: "#')
    return set(re.findall(r'\b(\w+): "#[0-9a-fA-F]{6}"', t[i:i + 1500])) if i >= 0 else set()


def versionen() -> set[str]:
    k = _lies(PARTS / "02-konstanten.js")
    v = set(re.findall(r"^  (\w+): \{ v: \"", k, re.M))
    return v


def symbole() -> set[str]:
    s = set(json.loads(_lies(ROOT / "frontend-src" / "kern-symbole.json") or "[]"))
    m = re.search(r'SW_GX_REST = new Set\("([^"]*)"', _lies(PARTS / "01a-nachladen-liste.js"))
    if m:
        s |= set(m.group(1).split(","))
    return s


def blatt_gemeinsam() -> set[str]:
    m = re.search(r"static N2_MS_HAUS = \{([^}]*)\}", _lies(PARTS / "12ct-n2-modulblatt.js"))
    return set(re.findall(r"\b(\w+):", m.group(1))) if m else set()


def _x(i: str) -> str:
    return i[0].upper() + i[1:]


def _html(t: str) -> str:
    return t.replace("&", "&amp;")


def _seiten_quelle(datei: str) -> str:
    """Quelle der Seite: die Teil-Datei, bei Lit-Seiten zusätzlich frontend-next2/src/module/*.ts."""
    q = _lies(PARTS / datei)
    if "<sw-modulseite" not in q:
        for ts in sorted(LIT.glob("*.ts")):
            q += "\n" + _lies(ts)
    return q


def pruefen() -> tuple[list[tuple[str, str, str]], dict, dict]:
    mods, reg = steckbriefe(), register()
    fb, ver, sym, gem = farben(), versionen(), symbole(), blatt_gemeinsam()
    tests = {p.name: _lies(p) for p in TESTS.glob("test_next2_*.py")}
    v: list[tuple[str, str, str]] = []
    nummern: dict[int, str] = {}
    for i, m in mods.items():                                              # R1 Steckbrief
        if not re.fullmatch(r"[a-z]{2}", i) and i not in BESTAND_IDS:
            v.append((i, "R1", "ID muss aus zwei Kleinbuchstaben bestehen"))
        if not (m["name"] and m["short"] and m["icon"] and m["tag"]):
            v.append((i, "R1", "Name, Kurzname, Symbol und Satz (tag) im Steckbrief (02-konstanten.js) ergänzen"))
        if m["n"] and m["n"] in nummern:
            v.append((i, "R1", f"Nummer {m['n']} ist schon an {nummern[m['n']]} vergeben"))
        nummern.setdefault(m["n"], i)
    for i in mods:
        if i not in reg:
            v.append((i, "R4", "Zeile im Modulregister fehlt (frontend-src/parts/12c0-n2-modulregister.js)"))
    for i, r in reg.items():
        if r.get("fest"):   # Seite in frontend-src/module/<id>.js mit der Hülle 12cp: Farbe, Version, Datei und Test
            for ok, nr, txt in ((i in mods, "R4", "steht im Register, aber nicht im Steckbrief (MODS in 02-konstanten.js)"), (i in fb, "R2", "Modulfarbe fehlt in frontend-next2/src/tokens.ts"),
                                (i in ver, "R3", "Version fehlt (MV in 02-konstanten.js)"), ("schablone" in _lies(FEST / str(r.get("datei"))), "R7", f"frontend-src/module/{r.get('datei')} liefert keine schablone(p, m)"),
                                (i in tests.get(str(r.get("test")), "") and "iphone" in tests.get(str(r.get("test")), ""), "R12", f"tests/{r.get('test')} öffnet die Seite nicht auf iMac und iPhone")):
                if not ok:
                    v.append((i, nr, txt))
            continue
        if i not in mods:
            v.append((i, "R4", "steht im Register, aber nicht im Steckbrief (MODS in 02-konstanten.js)"))
            continue
        if r.get("ausnahme"):
            if i not in BESTAND_AUSNAHMEN:
                v.append((i, "R4", "Ausnahmen gibt es nur für Module, die es vor dem Schema schon gab – bitte das Schema erfüllen"))
            if i not in fb:
                v.append((i, "R2", f"Modulfarbe fehlt: in frontend-next2/src/tokens.ts {i}: \"#…\" ergänzen"))
            continue
        for f in ("titel", "symbol", "datei", "blatt", "test"):
            if not r.get(f):
                v.append((i, "R4", f"Feld „{f}“ im Register fehlt"))
        if i not in fb:                                                    # R2 Farbe
            v.append((i, "R2", f"Modulfarbe fehlt: in frontend-next2/src/tokens.ts {i}: \"#…\" ergänzen"))
        if i not in ver:                                                   # R3 Version
            v.append((i, "R3", f"Versionseintrag fehlt: in MV (02-konstanten.js) {i}: {{ v: \"0.1\", … }} ergänzen"))
        datei = r.get("datei", "")
        q = _lies(PARTS / datei)
        if not q:                                                          # R5 Eigene Datei
            v.append((i, "R5", f"Teil-Datei {datei} fehlt"))
        else:
            kopf = q.lstrip().split("\n", 1)[0]
            if not (kopf.startswith("/* ====") and (re.search(rf"Modul {mods[i]['n']}\b", kopf) if mods[i]["n"] else r.get("titel", "") in kopf)):
                v.append((i, "R5", f"Kopfkommentar in {datei}: erste Zeile „/* ==== … {f"Modul {mods[i]['n']} " if mods[i]['n'] else ''}{r.get('titel', '')} …“"))
            andere = [j for j, s in reg.items() if j != i and s.get("datei") == datei and not s.get("ausnahme")]
            if andere:
                v.append((i, "R5", f"{datei} gehört nicht allein zu diesem Modul (auch {', '.join(andere)})"))
        an = r.get("an") or f"_n2{_x(i)}An"                                 # R6 Namen
        if not re.search(rf"^  {an}\(\) \{{", q, re.M):
            v.append((i, "R6", f"Methode {an}() fehlt in {datei}"))
        if not re.search(rf"^  _n2{_x(i)}Page\(", q, re.M):
            v.append((i, "R6", f"Methode _n2{_x(i)}Page() fehlt in {datei}"))
        sq = _seiten_quelle(datei)                                         # R7 Schablone
        kopfe = re.findall(r"<sw-modulseite\b[^>]*>", sq)
        meine = [k for k in kopfe if f'modul="{i}"' in k] or ([k for k in kopfe if "_n2Kopf(" in k] if r.get("direkt") else [])
        if not meine:
            v.append((i, "R7", f'Seite ist keine <sw-modulseite modul="{i}"> in {datei}'))
        else:
            for k in meine:
                if "_n2Kopf(" in k:
                    continue
                if f'titel="{_html(r.get("titel", ""))}"' not in k:
                    v.append((i, "R7", f'titel="{_html(r.get("titel", ""))}" wie im Register setzen'))
                if f'symbol="{r.get("symbol", "")}"' not in k:
                    v.append((i, "R7", f'symbol="{r.get("symbol", "")}" wie im Register setzen'))
                if "satz=" not in k:
                    v.append((i, "R7", "satz=\"…\" (ein Satz zur Lage) fehlt"))
        if "<sw-bilanz" not in sq:                                         # R8 Bilanz
            v.append((i, "R8", '<sw-bilanz slot="bilanz"> fehlt (höchstens 4 Werte)'))
        if r.get("direkt") and "_n2Leer(" not in q:                         # R9 Leerzustand (neue Module)
            v.append((i, "R9", "ohne Daten: return this._n2Leer(R, \"…\") vor dem Zeichnen"))
        if r.get("blatt") == "gemeinsam":                                  # R10 Einstellungen
            if i not in gem:
                v.append((i, "R10", f"Kein Einstellungen-Knopf: {i} in N2_MS_HAUS (12ct-n2-modulblatt.js) eintragen oder blatt: \"eigen\""))
        elif r.get("blatt") == "eigen":
            if not any(("einstellungen" in k or "${set}" in k or "_n2Kopf(" in k) for k in meine):
                v.append((i, "R10", "Kein Einstellungen-Knopf: einstellungen data-n2act=\"…\" an <sw-modulseite> setzen"))
        else:
            v.append((i, "R10", 'blatt: "eigen" oder "gemeinsam" im Register'))
        if r.get("symbol") and r["symbol"] not in sym:                     # R11 Symbole
            v.append((i, "R11", f"Symbol „{r['symbol']}“ gibt es nicht in der Symbol-Bibliothek"))
        t = tests.get(r.get("test", ""), "")                               # R12 Test
        if not t:
            v.append((i, "R12", f"Kein Test öffnet die Seite: tests/{r.get('test') or f'test_next2_{i}.py'} anlegen (iMac und iPhone)"))
        elif not (re.search(rf"""["'=]{i}["']""", t) and "iphone" in t and "def test_" in t):
            v.append((i, "R12", f"tests/{r['test']} öffnet die Seite nicht auf iMac und iPhone (Modul-ID „{i}“ und \"iphone\")"))
    for i, r in reg.items():                                              # R13 Protokoll (N7): wer schaltet, sagt warum
        pr = r.get("protokoll")
        if i in PROTOKOLL and pr in (None, "nein"):
            v.append((i, "R13", "Dieses Modul schaltet: protokoll: \"<datei>_protokoll.py\" im Register eintragen"))
        elif r.get("direkt") and pr is None:
            v.append((i, "R13", 'protokoll: "nein" (schaltet nichts) oder die Datei mit den Einträgen im Register eintragen'))
        elif pr and pr != "nein":
            q = _lies(ROOT / "custom_components" / "fenster_heizung" / pr)
            fehlt = [n for n, m in (("Einträge mit protokoll(…)", "protokoll("), ("Gründe (gruende=…)", "gruende="), ("Rückwege (def wege)", "def wege(")) if m not in q]
            if fehlt:
                v.append((i, "R13", f"{pr}: es fehlt {', '.join(fehlt)}"))
    for i, r in reg.items():                                              # R14 Raum-Karte (N9): was ein Modul zu einem Raum sagt
        if r.get("ausnahme"):
            continue
        ra = r.get("raum")
        if ra is None:
            v.append((i, "R14", 'raum: "<Datei mit raum.karte>" oder "nein" (Modul hat nichts je Raum) im Register eintragen'))
        elif ra != "nein" and '"raum.karte"' not in _lies(ROOT / "custom_components" / "fenster_heizung" / ra):
            v.append((i, "R14", f'{ra} bietet die Fähigkeit "raum.karte" nicht an'))
    aus = sorted(i for i, r in reg.items() if r.get("ausnahme"))
    if len(aus) > HOECHSTENS_AUSNAHMEN:
        v.append(("-", "R4", f"{len(aus)} Ausnahmen – höchstens {HOECHSTENS_AUSNAHMEN}; die Liste darf nur kürzer werden"))
    sync = _lies(PARTS / "04-kern.js")
    if re.search(r'\["[a-z]{2}", "[a-z]{2}", "[a-z]{2}"[^\]]*\]\.includes\(a\)', sync[sync.find("  _n2Sync() {"):sync.find("  _n2Sync() {") + 4000]):
        v.append(("-", "R4", "feste Modulliste in _n2Sync (04-kern.js) – stattdessen this._n2InSchablone(a) aus dem Register"))
    return v, mods, reg


def main() -> int:
    kurz = "--kurz" in sys.argv
    v, mods, reg = pruefen()
    aus = sorted(i for i, r in reg.items() if r.get("ausnahme"))
    falsch = sorted({i for i, _, _ in v})
    if not kurz:
        print(f"Modul-Schema: {len(mods)} Module, {len(REGELN)} Regeln (docs/next2/MODUL_SCHEMA.md)")
        ok = [i for i in mods if i not in falsch and i not in aus]
        print(f"  ✓ {len(ok)} Module nach Schema")
        if aus:
            print(f"  A {len(aus)} Ausnahmen mit Grund: {', '.join(aus)}")
    for i, regel, text in v:
        print(f"✗ {i:3} {regel:<3} {REGELN[regel]}: {text}")
    if v:
        print(f"{len(v)} Verstöße. Build-Prüfung und Tests schlagen fehl.")
        return 1
    print("Alle Module nach Schema.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
