"""next2 N3.3: Tagesplan-Baustein <sw-tagesplan> – Zeitachse breit, Liste schmal, Danach, Jetzt, Modul öffnen."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

EV = [
    {"id": "s", "modul": "sp", "art": "sonne", "start": "2026-12-19T11:00+01:00", "ende": "2026-12-19T14:00+01:00", "titel": "Sonne am stärksten 11–14 Uhr", "text": "8,8 kWh"},
    {"id": "f", "modul": "zz", "art": "preis", "start": "2026-12-19T22:00+01:00", "ende": "2026-12-19T23:00+01:00", "titel": "22 Uhr am günstigsten", "text": ""},
    {"id": "v", "modul": "wx", "art": "wetter", "start": "2026-12-19T07:00+01:00", "ende": None, "titel": "7 Uhr Nebel", "text": ""},
    {"id": "m", "modul": "ev", "art": "abfahrt", "start": "2026-12-20T07:00+01:00", "ende": None, "titel": "Abfahrt 7 Uhr", "text": "Ziel 80 %"},
]
BAU = """([ev, breite, art]) => {
  const d = document.createElement('div'); d.style.width = breite + 'px'; d.id = 'tpw'; document.body.appendChild(d);
  const t = document.createElement('sw-tagesplan'); if (art) t.art = art; t.module = ['sp', 'wx', 'ev']; t.ereignisse = ev; d.appendChild(t);
  window.__nav = []; t.addEventListener('sw-navigiere', (e) => window.__nav.push(e.detail));
  window.tp = t;
}"""


@pytest.fixture(scope="module")
def seite():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        ctx, pg, fehler = U.neue_seite(b, "imac")
        yield pg, fehler
        ctx.close()
        b.close()


def _bau(pg, breite, art=""):
    pg.evaluate("() => { const x = document.getElementById('tpw'); if (x) x.remove(); }")
    pg.evaluate(BAU, [EV, breite, art])
    pg.wait_for_timeout(250)


def test_darstellung_nach_breite(seite):
    pg, fehler = seite
    _bau(pg, 800)
    assert pg.evaluate("() => tp.darstellung") == "achse"
    _bau(pg, 360)
    assert pg.evaluate("() => tp.darstellung") == "liste"
    _bau(pg, 360, "achse")
    assert pg.evaluate("() => tp.darstellung") == "achse", "art erzwingt"
    assert not fehler, fehler


def test_achse_zeilen_jetzt_danach(seite):
    pg, _ = seite
    _bau(pg, 800)
    sr = "tp.shadowRoot"
    assert pg.evaluate(f"() => [...{sr}.querySelectorAll('.zk')].map((z) => z.textContent.trim())") == ["Sonne", "Strompreis", "Wetter"]
    assert pg.evaluate(f"() => !!{sr}.querySelector('.jz')")
    assert pg.evaluate(f"() => {sr}.querySelector('[data-id=v]').classList.contains('alt')"), "07:00 Nebel ist vorbei"
    assert "Abfahrt" in pg.evaluate(f"() => {sr}.querySelector('.dn').textContent"), "Folgetag unter „Danach“"
    # Balken liegt zwischen 11 und 14 Uhr: links vom 22-Uhr-Eintrag
    l1, l2 = pg.evaluate(f"() => ['s', 'f'].map((i) => {sr}.querySelector('[data-id=' + i + ']').getBoundingClientRect().left)")
    assert l1 < l2


def test_liste_mit_morgen_und_jetzt_trenner(seite):
    pg, _ = seite
    _bau(pg, 360)
    sr = "tp.shadowRoot"
    assert pg.evaluate(f"() => {sr}.querySelectorAll('.z').length") == 4
    assert pg.evaluate(f"() => !!{sr}.querySelector('.jl')"), "Jetzt-Trenner nach Vergangenem"
    assert "morgen" in pg.evaluate(f"() => {sr}.querySelector('[data-id=m]').textContent")


def test_antippen_nur_mit_modul(seite):
    pg, _ = seite
    _bau(pg, 360)
    pg.evaluate("() => tp.shadowRoot.querySelector('[data-id=s]').click()")
    pg.evaluate("() => tp.shadowRoot.querySelector('[data-id=f]').click()")
    assert pg.evaluate("() => window.__nav") == [{"act": "hzgo", "k": "sp"}], "Modul zz fehlt → nicht anklickbar"
    assert pg.evaluate("() => tp.shadowRoot.querySelector('[data-id=f]').disabled")


def test_leer_und_morgen(seite):
    pg, _ = seite
    _bau(pg, 800)
    pg.evaluate("async () => { tp.ereignisse = []; await tp.updateComplete; }")
    assert "nichts Besonderes" in pg.evaluate("() => tp.shadowRoot.textContent")
    pg.evaluate("async (ev) => { tp.ereignisse = ev; tp.tag = 1; await tp.updateComplete; }", EV)
    assert pg.evaluate("() => !tp.shadowRoot.querySelector('.jz')")
    assert "Abfahrt" in pg.evaluate("() => tp.shadowRoot.textContent")
