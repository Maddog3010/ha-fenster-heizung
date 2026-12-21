"""next2 N6.2a: „Wie bisher“-Schalter und Next-Weichen sind entfernt; Schnittstellen für Addons bleiben."""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
PARTS = ROOT / "frontend-src" / "parts"
ADDONS = ROOT / "custom_components" / "fenster_heizung" / "addons"


def _teile():
    return {p.name: p.read_text(encoding="utf-8") for p in sorted(PARTS.glob("*.js")) if not p.name.startswith(("01a-", "zz-"))}


def test_keine_wie_bisher_schalter():
    for n, t in _teile().items():
        assert '"Wie bisher"' not in t, n
        for act in ("hzlook", "hzv2", "spxlook", "gsold", "m3old", "m3flow", "grxlook", "tm2look", "efxkeep"):
            assert f'data-act="{act}"' not in t and f'a === "{act}"' not in t and f'"{act}", "' not in t, (n, act)


def test_entfernte_weichen_kommen_nicht_zurueck():
    weg = ("_hzNew", "_m3On", "_m3FlowOn", "_evNew", "_gsNewCards", "_tm2On", "_grLookNew", "_gxCfg", "_spNew", "_grLook")
    for n, t in _teile().items():
        for w in weg:
            assert not re.search(rf"\b{w}\b", t), (n, w)


def test_vnext_nur_fuer_die_versionserkennung():
    """Nach dem Release hat die Version kein „x“ mehr – Funktionen dürfen daran nicht hängen."""
    erlaubt = {"02-konstanten.js", "04-kern.js", "08-module-einstellungen-personen.js", "12o-beta-sperre.js", "12o-max.js", "12o-versionen.js"}
    for n, t in _teile().items():
        if "vnext(" in t:
            assert n in erlaubt, n


def test_schnittstellen_fuer_addons_bleiben():
    namen = set()
    for f in ADDONS.glob("*/www/*.js"):
        namen |= set(re.findall(r"this\.(_[A-Za-z0-9]+)\(", f.read_text(encoding="utf-8")))
    alles = "".join(_teile().values())
    eigene = set()
    for f in ADDONS.glob("*/www/*.js"):
        eigene |= set(re.findall(r"^\s+(_[A-Za-z0-9]+)\(", f.read_text(encoding="utf-8"), re.M))
    fehlt = sorted(n for n in namen - eigene if not re.search(rf"^  (?:async )?{n}\(", alles, re.M))
    assert fehlt == [], fehlt
