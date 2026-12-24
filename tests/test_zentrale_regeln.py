"""Zentrale Regeln gegen wiederkehrende Fehler (Schalter, Scrollen, Springen) dürfen nicht wieder umgangen werden – Quelltext-Prüfung."""
from __future__ import annotations

import re
from pathlib import Path

TEILE = Path(__file__).resolve().parents[1] / "frontend-src" / "parts"
QUELLE = {p.name: p.read_text(encoding="utf-8") for p in sorted(TEILE.glob("[01]*.js"))}
ALLES = "\n".join(QUELLE.values())


def test_schalter_nur_ueber_schalte():
    """Schalter und Lampen legen über _schalte sofort sichtbar um. „toggle“ ohne Rückmeldung ließ sie stehen."""
    assert not re.search(r'callService\("(switch|light|input_boolean)", "toggle"', ALLES)
    assert "this._istAn(eid, st)" in ALLES


def test_offene_fenster_folgen_ihren_werten():
    """Keine Liste einzelner Fensterarten mehr: Jedes Fenster merkt sich, was es gelesen hat."""
    kern = QUELLE["04-kern.js"]
    setter = kern[kern.index("  set hass(h) {"):kern.index("  set narrow(v)")]
    assert "this._mlPruefe()" in setter and ".includes(this._modal.type)) this._renderModal()" not in setter
    assert "this._mlMit(" in QUELLE["07-assistent-diagnose.js"]


def test_verlassene_seite_zeichnet_nicht():
    m = QUELLE["05-modul1-fenster-heizung.js"]
    assert "if (this._weg) return;" in m and "disconnectedCallback() { this._weg = true;" in QUELLE["04-kern.js"]
