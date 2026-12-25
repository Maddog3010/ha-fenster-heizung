"""next2 N6.7a: Modul-Schema – jedes Modul nach demselben Schema, geprüft mit .github/scripts/modul_pruefen.py.

Prüft das echte Repo (alle Module nach Schema, höchstens fünf Ausnahmen aus dem Bestand) und in einer Wegwerf-Kopie, dass
frontend-src/neues_modul.py ein Modul anlegt, das alle Regeln erfüllt – und dass das Prüfskript Abweichungen findet.
Dass ein angelegtes Modul im Browser läuft, prüft die Kopie nicht (dafür bräuchte sie einen eigenen Build); das ist von Hand
mit dem Modul „bs“ geprüft (Leerzustand, Einstellungen, iPhone) und wird bei jedem echten neuen Modul von dessen Test geprüft.
"""
from __future__ import annotations

import importlib.util
import pathlib
import re
import shutil
import subprocess
import sys

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
SKRIPT = ROOT / ".github" / "scripts" / "modul_pruefen.py"
NEU = ROOT / "frontend-src" / "neues_modul.py"


def _modul(pfad: pathlib.Path, name: str):
    spec = importlib.util.spec_from_file_location(name, pfad)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


@pytest.fixture()
def kopie(tmp_path):
    """Nur die Dateien, die das Schema liest – schnell und ohne Build."""
    w = tmp_path / "repo"
    shutil.copytree(ROOT / "frontend-src", w / "frontend-src", ignore=shutil.ignore_patterns("__pycache__"))
    shutil.copytree(ROOT / "frontend-next2" / "src", w / "frontend-next2" / "src")
    (w / "tests").mkdir()
    for t in ROOT.glob("tests/test_next2_*.py"):
        shutil.copy(t, w / "tests" / t.name)
    (w / "custom_components" / "fenster_heizung").mkdir(parents=True)
    shutil.copy(ROOT / "custom_components" / "fenster_heizung" / "manifest.json", w / "custom_components" / "fenster_heizung" / "manifest.json")
    for a in ROOT.glob("custom_components/fenster_heizung/*_protokoll.py"):   # R13
        shutil.copy(a, w / a.relative_to(ROOT))
    for a in ("kern/raum_karten.py", "kern/hausplan.py", "geraete.py", "sicherheit.py", "wartung.py", "batterie.py", "beschattung.py"):   # R13, R14
        z = w / "custom_components" / "fenster_heizung" / a
        z.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(ROOT / "custom_components" / "fenster_heizung" / a, z)
    (w / ".github" / "scripts").mkdir(parents=True)
    shutil.copy(SKRIPT, w / ".github" / "scripts" / "modul_pruefen.py")
    return w


def _pruefe(w: pathlib.Path):
    mp = _modul(w / ".github" / "scripts" / "modul_pruefen.py", "mp_kopie")
    mp.wurzel(w)
    return mp.pruefen()[0]


def test_alle_module_nach_schema():
    r = subprocess.run([sys.executable, str(SKRIPT)], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout
    assert "Alle Module nach Schema." in r.stdout
    assert "A 4 Ausnahmen mit Grund: lu, pl, st, wp" in r.stdout


def test_register_und_steckbrief_passen():
    mp = _modul(SKRIPT, "mp")
    mods, reg = mp.steckbriefe(), mp.register()
    assert set(mods) <= set(reg)                                          # jedes Modul steht im Register
    assert {i for i, r in reg.items() if r.get("fest")} == {"saugroboter"}
    aus = {i for i, r in reg.items() if r.get("ausnahme")}
    assert aus <= mp.BESTAND_AUSNAHMEN and len(aus) <= mp.HOECHSTENS_AUSNAHMEN   # die Liste darf nur kürzer werden
    assert all(len(r.get("ausnahme", "")) > 20 for i, r in reg.items() if i in aus)   # jede Ausnahme mit Grund


def test_sync_liest_das_register():
    k = (ROOT / "frontend-src" / "parts" / "04-kern.js").read_text(encoding="utf-8")
    i = k.index("  _n2Sync() {")
    sync = k[i:i + 4000]
    assert sync.count("this._n2InSchablone(a)") == 2                     # Breite Seite und schmaler Kopf am Handy
    assert "(this._n2Reg(a) || {}).titel" in sync                         # Titel im Handy-Kopf
    assert '"Warmwasser & Zirkulation"' not in sync


def test_neues_modul_erfuellt_das_schema(kopie):
    r = subprocess.run([sys.executable, str(NEU), "bs", "24", "Beispiel & Test", "--satz", "Zeigt ein Beispiel", "--wurzel", str(kopie)],
                       capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
    assert "bs nach Schema" in r.stdout
    assert _pruefe(kopie) == []
    teil = (kopie / "frontend-src" / "parts" / "12czbs-n2-beispiel_und_test.js").read_text(encoding="utf-8")
    assert teil.startswith("  /* ================= next2: Modul 24 Beispiel & Test in der Schablone")
    assert "_n2BsAn()" in teil and "_n2BsPage()" in teil and "this._n2Leer(R," in teil and "<sw-bilanz" in teil
    k = (kopie / "frontend-src" / "parts" / "02-konstanten.js").read_text(encoding="utf-8")
    assert '{ id: "bs", n: 24, name: "Beispiel & Test"' in k and re.search(r'^  bs: \{ v: "0.1"', k, re.M)
    t = (kopie / "tests" / "test_next2_beispiel_und_test.py").read_text(encoding="utf-8")
    assert "iphone" in t and "def test_handy_ohne_seitlichen_ueberlauf" in t
    compile(t, "test_next2_beispiel_und_test.py", "exec")                # der angelegte Test ist gültiges Python
    # Zweimal dieselbe ID oder Nummer geht nicht
    r2 = subprocess.run([sys.executable, str(NEU), "bs", "25", "Noch eins", "--wurzel", str(kopie)], capture_output=True, text=True)
    assert r2.returncode != 0 and "gibt es schon" in (r2.stdout + r2.stderr)
    r3 = subprocess.run([sys.executable, str(NEU), "bx", "24", "Noch eins", "--wurzel", str(kopie)], capture_output=True, text=True)
    assert r3.returncode != 0 and "Nummer 24" in (r3.stdout + r3.stderr)


def _regeln(v, modul):
    return sorted({x[1] for x in v if x[0] == modul})


def test_pruefskript_findet_abweichungen(kopie):
    assert subprocess.run([sys.executable, str(NEU), "bs", "24", "Beispiel", "--wurzel", str(kopie)], capture_output=True).returncode == 0
    P = kopie / "frontend-src" / "parts"
    k = (P / "02-konstanten.js").read_text(encoding="utf-8")
    (P / "02-konstanten.js").write_text(re.sub(r"^  bs: \{ v: .*\n", "", k, count=1, flags=re.M), encoding="utf-8")   # Version weg
    (kopie / "tests" / "test_next2_beispiel.py").unlink()                                                             # Test weg
    teil = P / "12czbs-n2-beispiel.js"
    teil.write_text(teil.read_text(encoding="utf-8").replace("<sw-bilanz", "<div").replace("_n2BsAn()", "_n2BeispielAn()"), encoding="utf-8")
    v = _pruefe(kopie)
    assert _regeln(v, "bs") == ["R12", "R3", "R6", "R8"], v
    assert any("02-konstanten.js" in x[2] for x in v if x[1] == "R3")      # jeder Verstoß sagt, was zu tun ist
    # Ein neues Modul bekommt keine Ausnahme
    reg = P / "12c0-n2-modulregister.js"
    reg.write_text(reg.read_text(encoding="utf-8").replace('protokoll: "nein" }', 'protokoll: "nein", ausnahme: "passt gerade nicht" }'), encoding="utf-8")
    assert "R4" in _regeln(_pruefe(kopie), "bs")
    # R13: ein schaltendes Modul ohne Gründe und ein neues Modul ohne Angabe fallen auf
    ww = kopie / "custom_components" / "fenster_heizung" / "wasser_protokoll.py"
    ww.write_text(ww.read_text(encoding="utf-8").replace("gruende=", "x="), encoding="utf-8")
    reg.write_text(reg.read_text(encoding="utf-8").replace('protokoll: "nein", ', ""), encoding="utf-8")
    v = _pruefe(kopie)
    assert "R13" in _regeln(v, "ww") and "R13" in _regeln(v, "bs"), v
    # Eine feste Modulliste in _n2Sync fällt auf
    kern = P / "04-kern.js"
    kern.write_text(kern.read_text(encoding="utf-8").replace("w = this._n2InSchablone(a) &&", 'w = ["en", "gs", "ef"].includes(a) &&', 1), encoding="utf-8")
    assert any(x[0] == "-" and "_n2Sync" in x[2] for x in _pruefe(kopie))


def test_build_check_prueft_das_schema():
    b = (ROOT / "frontend-src" / "build.py").read_text(encoding="utf-8")
    assert "modul_pruefen.py" in b and "def modul_schema()" in b and "    modul_schema()\n" in b


def test_doku_beschreibt_die_regeln():
    d = (ROOT / "docs" / "next2" / "MODUL_SCHEMA.md").read_text(encoding="utf-8")
    mp = _modul(SKRIPT, "mp2")
    for r, name in mp.REGELN.items():
        assert f"**{r} · {name}**" in d, r
    assert "neues_modul.py" in d and "modul_pruefen.py" in d
