"""Zurück zur Startseite: Knopf „Start“ unter den Knöpfen der Kopfleiste, nicht auf der Startseite."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PARTS = ROOT / "frontend-src" / "parts"
PANEL = ROOT / "custom_components" / "fenster_heizung" / "frontend" / "panel.js"


def test_knopf_in_kopfleisten():
    m = (PARTS / "13-modul2-warmwasser-modul3-energie.js").read_text(encoding="utf-8")
    assert "_barR(btns, a)" in m and 'class="hzbk" data-act="mdgo" data-k="st"' in m
    assert 'a === "st" || !this._hzOn()' in m          # nicht auf der Startseite, nur mit Startseite
    assert "this._barR(`" in m
    assert 'this._barR(`' in (PARTS / "05-modul1-fenster-heizung.js").read_text(encoding="utf-8")


def test_stil_eigener_name():
    css = (PARTS / "03-stile.js").read_text(encoding="utf-8")
    assert ".hzbk{--stk:#60a5fa" in css and ".barR{" in css and ".hzbk::after" in css
    assert css.count(".stbk{") == 1                    # alter Name gehört einem anderen Baustein
    assert ".hzbk{" in PANEL.read_text(encoding="utf-8")


def test_beta_plakette():
    v = (PARTS / "12o-versionen.js").read_text(encoding="utf-8")
    assert '<i class="nxa">BETA</i>' in v and "nxb bxb" in v
    assert ".brand:has(.bxb) .blogo" in (PARTS / "03-stile.js").read_text(encoding="utf-8")
