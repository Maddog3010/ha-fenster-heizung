"""next2 N9d – Grundriss eines Raums: Regeln ohne Home Assistant, Karte und Zeichnen im Browser. Speichern im echten Home Assistant prüft tests/ha/test_raeume_echt.py."""
from __future__ import annotations

import importlib.util
import pathlib
import sys

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests" / "ui"))
_s = importlib.util.spec_from_file_location("fh_riss_logic", ROOT / "custom_components" / "fenster_heizung" / "kern" / "riss_logic.py")
G = importlib.util.module_from_spec(_s)
_s.loader.exec_module(G)
R4 = [[0, 0], [320, 0], [320, 260], [0, 260]]


def test_sauber_ruecken_und_grenzen():
    r = G.sauber({"p": [[100, 50], [420, 50], [420, 310], [100, 310]], "el": [
        {"id": "a", "t": "f", "w": 0, "s": 300, "b": 100, "e": "binary_sensor.x"}, {"id": "a", "t": "m", "k": "quatsch", "x": 200, "y": 100},
        {"t": "g", "e": "light.a", "x": 9999, "y": 60}, {"t": "g", "e": "light.a", "x": 1, "y": 1}, {"t": "g", "e": "böse"}, {"t": "zz"}, 7]})
    assert r["p"] == R4 and G.inhalt(r["p"]) == 8.3
    f, m, g = r["el"]
    assert (f["s"], f["b"]) == (220, 100)                    # nie über das Wandende hinaus
    assert m["k"] == "kiste" and m["id"] != "a" and (m["x"], m["y"]) == (100, 50)
    assert (g["x"], g["y"], g["e"]) == (320, 10, "light.a")   # jedes Gerät einmal, im Raum


@pytest.mark.parametrize("p", [None, [], [[0, 0], [1, 1]], [[0, 0], [300, 300], [300, 0], [0, 300]], [[0, 0], [20, 0], [20, 20]], [[0, 0], [300, "x"], [5]], [[i, i] for i in range(30)]])
def test_kein_raum(p):
    assert G.sauber({"p": p}) is None


def test_gegen_den_uhrzeigersinn_dreht_mit_fenstern():
    r = G.sauber({"p": [[0, 0], [0, 260], [320, 260], [320, 0]], "el": [{"id": "f", "t": "f", "w": 1, "s": 20, "b": 100}]})   # unten, 20 cm von links
    w = r["el"][0]
    a, b = r["p"][w["w"]], r["p"][(w["w"] + 1) % 4]
    assert a[1] == b[1] == 260 and a[0] == 320 and w["s"] == 200   # weiter unten, jetzt von rechts gezählt


def test_aus_plan():
    plan = {"scale": 40, "items": [
        {"id": "r1", "fl": "eg", "t": "r", "x": 40, "y": 40, "w": 160, "h": 80, "n": "Bad"}, {"id": "r2", "fl": "eg", "t": "r", "x": 200, "y": 40, "w": 80, "h": 80, "n": "Flur"},
        {"id": "f1", "fl": "eg", "t": "f", "x": 100, "y": 118, "w": 40, "h": 4, "b": 100, "e": "binary_sensor.bad"}, {"id": "d1", "fl": "eg", "t": "d", "x": 180, "y": 78, "w": 40, "h": 4, "r": 90, "b": 80},
        {"id": "o1", "fl": "eg", "t": "o", "ok": "badewanne", "x": 44, "y": 44, "w": 68, "h": 30}, {"id": "l1", "fl": "eg", "t": "l", "e": "light.spiegel", "x": 110, "y": 70, "w": 10, "h": 10},
        {"id": "o2", "fl": "eg", "t": "o", "ok": "bett", "x": 220, "y": 60, "w": 20, "h": 20}, {"id": "l2", "fl": "og", "t": "l", "e": "light.oben", "x": 110, "y": 70, "w": 10, "h": 10}]}
    r = G.aus_plan(plan, "r1")
    assert r["p"] == [[0, 0], [400, 0], [400, 200], [0, 200]] and G.inhalt(r["p"]) == 8.0
    E = {e["t"]: e for e in r["el"]}
    assert len(r["el"]) == 4
    assert (E["f"]["w"], E["f"]["s"], E["f"]["b"], E["f"]["e"]) == (2, 150, 100, "binary_sensor.bad") and (E["d"]["w"], E["d"]["b"], E["d"]["s"]) == (1, 80, 60)
    assert (E["m"]["k"], E["m"]["bw"]) == ("badewanne", 170) and (E["g"]["e"], E["g"]["x"], E["g"]["y"]) == ("light.spiegel", 188, 88)
    assert G.aus_plan(plan, "gibtsnicht") is None and G.aus_plan({"scale": 0, "items": []}, "r1") is None


# ---------------------------------------------------------------- Oberfläche
pytest.importorskip("playwright.sync_api")
from test_next2_raeume import _klick, _t, browser, seite  # noqa: E402, F401

R_ = "() => JSON.parse(JSON.stringify(el._raB.R))"


def _auf(pg, raum="bad"):
    pg.evaluate("(r) => { el._raGo(r); el._rsAuf(r); }", raum)
    pg.wait_for_timeout(500)


def _zieh(pg, k, dx, dy):
    """dx, dy in cm"""
    x, y, m = pg.evaluate("(k) => { const g = [...el.shadowRoot.querySelectorAll('.n2rab [data-rs]')].find((x) => x.dataset.rs === k), b = (g.querySelector('.rsh,.rse,.rsk') || g).getBoundingClientRect(), s = g.closest('svg').getScreenCTM().a; return [b.x + b.width / 2, b.y + b.height / 2, s]; }", k)
    pg.mouse.move(x, y)
    pg.mouse.down()
    pg.mouse.move(x + dx * m, y + dy * m, steps=6)
    pg.mouse.up()
    pg.wait_for_timeout(100)


@pytest.mark.parametrize("g", ["imac", "ipad", "iphone"])
def test_karte_zeigt_alles_im_raum(seite, g):  # noqa: F811
    pg = seite(g)
    pg.evaluate("() => el._raGo('bad')")
    pg.wait_for_timeout(300)
    t = " ".join(_t(pg, "#main .rsk0"))
    for w in ("Grundriss", "pausiert", "offen", "18,2° · 54 %", "60 %", "aus", "trocken", "ruhig", "8,4 m²", "Ändern"):
        assert w in t, w
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#main .rsk0 .rsg')].every((x) => x.querySelector('svg'))")
    assert pg.evaluate("() => el.shadowRoot.querySelector('#main').scrollWidth <= innerWidth")
    # keine zwei Schilder übereinander
    assert pg.evaluate("() => { const L = [...el.shadowRoot.querySelectorAll('#main .rsk0 .rsc')].map((x) => x.getBoundingClientRect()); return L.every((a, i) => L.every((b, j) => i >= j || a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1)); }")
    pg.evaluate("() => { window.__mi = []; el.addEventListener('hass-more-info', (e) => window.__mi.push(e.detail.entityId)); }")
    pg.evaluate("() => el.shadowRoot.querySelector('#main .rsk0 .rsg[data-k=\"climate.bad\"]').dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))")
    assert pg.evaluate("() => window.__mi") == ["climate.bad"]
    for r in ("wohnen", "kueche", "schlafen", "keller", "flur"):      # Vorschlag ohne Zeichnung
        pg.evaluate("(r) => el._raGo(r)", r)
        t = " ".join(_t(pg, "#main .rsk0"))
        assert "Vorschlag, noch nicht gezeichnet" in t and "Zeichnen" in t and "NaN" not in pg.evaluate("() => el.shadowRoot.querySelector('#main .rsk0').innerHTML")
        assert pg.evaluate("(r) => el._rsOk(el._rsVor(el._raRaum(r), []).p)", r)


def test_ziehen_wand_ecke_fenster_geraet(seite):  # noqa: F811
    pg = seite()
    _auf(pg)
    _zieh(pg, "w:1", 80, 30)                                   # rechte Wand 80 cm nach außen, quer passiert nichts
    r = pg.evaluate(R_)
    assert r["p"] == [[0, 0], [400, 0], [400, 262], [0, 262]]
    _zieh(pg, "p:2", 0, 38)                                    # Ecke unten rechts: bleibt rechtwinklig
    assert pg.evaluate(R_)["p"] == [[0, 0], [400, 0], [400, 300], [0, 300]]
    _zieh(pg, "e:f1", 60, 0)
    f = pg.evaluate(R_)["el"][0]
    assert f["w"] == 0 and 165 <= f["s"] <= 175
    _zieh(pg, "g:light.bad_decke", 20, 20)
    assert any(e.get("e") == "light.bad_decke" for e in pg.evaluate(R_)["el"])
    _zieh(pg, "w:3", 390, 0)                                   # zu weit: der Raum bliebe keiner
    assert pg.evaluate("() => el._rsOk(el._raB.R.p)")
    assert "12 m²" in " ".join(_t(pg, ".n2rab .rsun")) or pg.evaluate("() => el._rsM2(el._raB.R.p)") < 12.1
    n = pg.evaluate("() => el._raB.h.length")
    for _ in range(n):
        _klick(pg, '.n2rab [data-act="n2rszur"]')
    assert pg.evaluate(R_)["p"][1] == [320, 0]
    _klick(pg, '.n2rab [data-act="n2rssp"]')
    m = pg.evaluate("() => window.__ra.filter((m) => m.type.endsWith('raeume_act')).pop()")
    assert m["act"] == "riss" and m["raum"] == "bad" and G.sauber(m["daten"]["riss"])["p"] == [[0, 0], [320, 0], [320, 262], [0, 262]]


def test_masse_form_moebel_und_tasten(seite):  # noqa: F811
    pg = seite()
    _auf(pg, "schlafen")
    pg.evaluate("() => { el._raB.sel = 'w:0'; el._raNeu(); const i = el.shadowRoot.querySelector('.n2rab [data-rsf=len]'); i.value = '4.35'; i.dispatchEvent(new Event('change', { bubbles: true })); }")
    r = pg.evaluate(R_)
    assert r["p"][1][0] == 435 and r["p"][2][0] == 435
    _klick(pg, '.n2rab [data-act="n2rsform"][data-k="l"]')
    r = pg.evaluate(R_)
    assert len(r["p"]) == 6 and next(e for e in r["el"] if e["t"] == "d")["w"] == 4   # die Tür bleibt unten
    _klick(pg, '.n2rab [data-act="n2rsform"][data-k="r"]')
    pg.evaluate("() => { el._raB.sel = 'w:0'; el._raNeu(); }")
    _klick(pg, '.n2rab [data-act="n2rsabs"]')
    r = pg.evaluate(R_)
    assert len(r["p"]) == 6 and G.sauber(r) is not None and all(e["w"] < 6 for e in r["el"] if "w" in e)
    n = len(r["el"])
    pg.evaluate("() => { const s = el.shadowRoot.querySelector('.n2rab [data-rsf=moebel]'); s.value = 'regal'; s.dispatchEvent(new Event('change', { bubbles: true })); }")
    e = pg.evaluate(R_)["el"][-1]
    assert (e["k"], e["bw"]) == ("regal", 100)
    pg.evaluate("(k) => [...el.shadowRoot.querySelectorAll('.n2rab [data-rs]')].find((x) => x.dataset.rs === k).focus()", "e:" + e["id"])
    pg.keyboard.press("ArrowRight")
    pg.keyboard.press("ArrowDown")
    e2 = pg.evaluate(R_)["el"][-1]
    assert e2["x"] - e["x"] in range(1, 9) and e2["y"] > e["y"]
    pg.keyboard.press("Delete")
    assert len(pg.evaluate(R_)["el"]) == n
    for k in ("f", "d"):
        _klick(pg, f'.n2rab [data-act="n2rsplus"][data-k="{k}"]')
    assert G.sauber(pg.evaluate(R_)) is not None and len(pg.evaluate(R_)["el"]) == n + 2


def test_schliessen_ohne_speichern_ist_kein_verlust_und_nur_admins(seite):  # noqa: F811
    pg = seite()
    _auf(pg)
    _zieh(pg, "w:1", 50, 0)
    pg.evaluate("() => el.shadowRoot.querySelector('sw-blatt.n2rab').schliessen()")
    assert pg.evaluate("() => el._raB") is None
    pg.evaluate("() => { el._admin = () => false; el._raGo('bad'); }")
    assert not _t(pg, '#main [data-act="n2rsauf"]') and "Grundriss" in " ".join(_t(pg, "#main .rsk0"))
    pg.evaluate("() => el._rsAuf('bad')")
    assert pg.evaluate("() => el._raB") is None
