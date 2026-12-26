"""next2: Die Seite bleibt beim Neuzeichnen stehen, geprüft mit der echten Safari-Technik.

Fehler bis 2027.1.1n21 (Video vom iPad, auch iPhone): Ganz unten in der Ladestatistik sprang die Seite von allein weit nach oben, sobald neue Werte kamen.
Das Kartenmosaik war einen Moment lang flach, genau dann wurde die gehaltene Höhe freigegeben, und Safari schob die Seite hoch.
"""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import musterhaus as M  # noqa: E402
import safari as S  # noqa: E402

# Ganz nach unten und auf 60 % scrollen, je zweimal neu bauen, jede Bewegung mitschreiben
STEHT = """async ([m, t]) => {
  const W = (n) => new Promise((r) => setTimeout(r, n)), F = () => new Promise((r) => requestAnimationFrame(r)), O = [];
  el._stOpen = false; if (t) el._wbTab = t; el._mdActiveSet(m); el._render(); await W(900);
  for (const a of [1, 0.6]) {
    const mx = document.documentElement.scrollHeight - innerHeight; if (mx < 60) return O;
    window.scrollTo(0, Math.round(mx * a)); await W(300);
    const v = scrollY; let an = true, weg = 0; (async () => { while (an) { await F(); weg = Math.max(weg, Math.abs(scrollY - v)); } })();
    for (let i = 0; i < 2; i++) { el._n2HandT = performance.now(); el._renderJetzt(); el._n2HandT = -1e9; await W(350); }
    const main = el.shadowRoot.getElementById('main'); for (let i = 0; i < 60 && main.style.minHeight; i++) await W(50);   /* ohne Grafikkarte dauern die Bilder hier lange */
    an = false; O.push([v, weg, scrollY, main.style.minHeight]);
  } return O; }"""


@pytest.mark.skipif(not S.da(), reason="WebKitGTK nicht installiert (apt install webkit2gtk-driver xvfb)")
@pytest.mark.parametrize(("breite", "schmal"), [(1180, False), (393, True)])
def test_seite_bleibt_in_allen_modulen_stehen(breite, schmal):
    s = S.oeffnen(breite, 900, schmal)
    if s is None:
        pytest.skip("Der Safari-Browser startet hier nicht")
    try:
        M.einrichten(s)
        falsch, gescrollt = [], 0
        for m in s.evaluate("() => el._mdList().map((x) => x.id)"):
            for t in ("laden", "stat") if m == "ev" else ("",):
                for v, weg, ende, halt in s.evaluate(STEHT, [m, t]):
                    gescrollt += 1
                    if weg > 4 or abs(ende - v) > 4 or halt:
                        falsch.append((m, t, v, weg, ende, halt))
        assert gescrollt > 30 and not falsch, falsch
    finally:
        s.close()
