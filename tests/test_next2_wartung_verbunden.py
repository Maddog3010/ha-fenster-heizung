"""next2, Modul 15 Schritte W4 bis W6 in der Oberfläche: Termine anderer Module, Vorschläge, Einstellungen, Heft als PDF."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import test_next2_wartung as TW  # noqa: E402

browser = TW.browser

MOCK = """() => {
  const D = el._wtD.d, q = (m, n, akt, o) => Object.assign({ m, n, akt, ziel: '', still: false, alt: '' }, o || {});
  const f = (id, name, st, days, due, qq, o) => Object.assign({ id, name, area: '', every: 0, unit: '', art: 'fremd', st, days, due, last: '', icon: 'tools', hist: [], pro: false, q: qq }, o || {});
  D.tasks.push(f('sf:pruef', 'Melder prüfen', 'due', 0, '2026-12-20', q('sf', 'Melder', 'ok', { still: true }), { sub: 'Flur' }), f('saugroboter:vacuum.r:filter', 'Filter wechseln', 'due', 0, '2026-12-20', q('saugroboter', 'Saugroboter', 'sicher'), { pct: 0, area: 'Rocky' }),
    f('saugroboter:vacuum.r:main_brush', 'Hauptbürste wechseln', 'ok', null, '', q('saugroboter', 'Saugroboter', 'ok'), { pct: 61 }), f('abrechnung:stich:z1', 'Gaszähler ablesen', 'due', 0, '2026-12-20', q('abrechnung', 'Abrechnungen', 'oeffnen', { ziel: 'abr=read&m=z1', still: true })));
  D.heft = [{ id: 'sf:bat', name: 'Melder-Batterien wechseln', hist: [{ d: '2026-05-02', cost: 12.5, note: 'Flur' }], q: { m: 'sf' } }];
  D.quellen = [{ m: 'sf', n: 'Melder', an: true, zahl: 1 }, { m: 'saugroboter', n: 'Saugroboter', an: false, zahl: 2 }]; D.eigene = 4;
  D.vor = [{ k: 'frost', t: 'Außenwasser abstellen', s: 'Der erste Frost ist vorhergesagt', icon: 'drop', m: 'wx', art: 'termin', task: { name: 'Außenwasser abstellen', art: 'monat', every: 1, unit: 'y', mon: 12, mtag: 20, icon: 'drop' } }, { k: 'sturm:2026-12-19', t: 'Dach ansehen', s: 'Der Sturm ist vorbei', icon: 'roof', m: 'wx', art: 'anlass' }];
  el._render(); }"""


def _seite(browser, groesse="iphone"):
    ctx, pg, fehler = TW._seite(browser, "wa", groesse)
    pg.evaluate(MOCK)
    pg.wait_for_timeout(300)
    return ctx, pg, fehler


def _rufe(pg, js):
    return pg.evaluate("(js) => { const L = []; el._wtCall = (m) => L.push(m); const act = (a, d) => el._wtAct(a, { dataset: d || {} }); return new Function('L', 'act', js).call(null, L, act) || L; }", js)


def test_zeilen_und_knoepfe(browser):
    ctx, pg, fehler = _seite(browser)
    z = pg.evaluate("() => Object.fromEntries([...el.shadowRoot.querySelectorAll('.wqz')].map((r) => [r.querySelector('.wqb').dataset.id, [...r.querySelectorAll('.wqk')].map((b) => b.dataset.act + ':' + b.textContent.trim())]))")
    assert z["sf:pruef"] == ["waxtdone:Erledigt"] and z["abrechnung:stich:z1"] == ["waxtziel:Ablesen"]
    assert pg.evaluate("() => el._wtHints().every((h) => !/Melder|ablesen/.test(h.t + h.s))")            # die melden ihre Module selbst
    assert "undefined" not in pg.evaluate("() => el.shadowRoot.querySelector('.n2wak').innerHTML")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_zuruecksetzen_fragt_nach(browser):
    """Beim Saugroboter wird am Gerät etwas verstellt: Der Knopf in der Zeile öffnet erst die Rückfrage."""
    ctx, pg, _f = _seite(browser)
    r = _rufe(pg, "act('waxtdone', { id: 'saugroboter:vacuum.r:filter' }); const n = L.length, b = el._wtBlatt(); act('waxtfinok', { id: 'saugroboter:vacuum.r:filter' }); return [n, b, L];")
    assert r[0] == 0 and "lässt sich nicht zurücknehmen" in r[1] and r[2][0]["sicher"] is True and r[2][0]["act"] == "done"
    r = _rufe(pg, "act('waxtdone', { id: 'sf:pruef' });")
    assert len(r) == 1 and "sicher" not in r[0]
    ctx.close()


def test_vorschlag_oeffnet_den_editor(browser):
    ctx, pg, _f = _seite(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.wqg').length") == 2
    r = _rufe(pg, "act('waxtvneu', { k: 'frost' }); act('waxtsave'); act('waxtvok', { k: 'sturm:2026-12-19' }); act('waxtvjahr', { k: 'frost' });")
    assert r[0]["task"]["name"] == "Außenwasser abstellen" and r[0]["task"]["vor"] == "frost" and r[0]["task"]["art"] == "monat"
    assert [x["was"] for x in r[1:]] == ["fertig", "jahr"]
    pg.evaluate("() => { el._admin = () => false; el._modal = null; el._render(); }")
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.wqg').length") == 0
    ctx.close()


def test_einstellungen_und_heft(browser):
    ctx, pg, _f = _seite(browser)
    h = pg.evaluate("() => el._msWartung()")
    assert h.count("waxtquelle") == 2 and "Modul 11" in h
    H = pg.evaluate("() => { const H = el._wtHeftDaten(2026); return [H.eur, H.G.map((g) => g.t.name)]; }")
    assert H[0] >= 12.5 and "Melder-Batterien wechseln" in H[1]
    ctx.close()


def test_heft_als_pdf(browser):
    ctx, pg, _f = _seite(browser)
    assert "spnopen" in pg.evaluate("() => { el._spnS = () => ({ active: false }); return el._wtPdfKarte(); }")
    r = pg.evaluate("""() => { el._spnS = () => ({ active: true }); const T = el._wt().tasks; T[0].hist = Array.from({ length: 50 }, (_, i) => ({ d: `20${String(10 + Math.floor(i / 4)).padStart(2, '0')}-0${1 + (i % 4)}-15`, cost: 100 + i, note: 'Brenner gereinigt, Düse gewechselt, Abgaswerte gemessen und Protokoll abgelegt', who: 'Anna' }));
      const g = { type: 'wtpdf', y: 0, kosten: true, wer: true, plan: true, gar: true, logo: false, haus: 'Musterweg 3' }, A = el._wtPdfSeiten(g), B = el._wtPdfSeiten({ ...g, kosten: false, wer: false });
      const tx = (S) => S.flat().filter((o) => o.t === 'text'), breit = tx(A).filter((o) => o.x + el._ebPw(o.v, o.s, o.b) > 546 || o.x < 50).map((o) => o.v), tief = tx(A).filter((o) => o.y < 27).length;
      const b = el._pdfBytes(A), s = typeof b === 'string' ? b : String.fromCharCode(...new Uint8Array(b).slice(0, 8)); return [A.length, breit, tief, s.slice(0, 5), tx(B).some((o) => /€|Anna/.test(o.v)), tx(A).some((o) => /undefined|NaN|null/.test(o.v))]; }""")
    assert r[0] >= 3 and r[1] == [] and r[2] == 0 and r[3] == "%PDF-" and r[4] is False and r[5] is False
    ctx.close()
