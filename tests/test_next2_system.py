"""next2 · Einstellungen › System (2027.1.1n31): Übersicht und sieben Seiten im echten Browser.

Jeder Knopf wird bedient; geprüft wird, was ans Backend geht und was danach auf der Seite steht. Das Backend selbst prüft tests/ha/test_system_echt.py.
"""
from __future__ import annotations

import json
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests" / "ui"))
import musterhaus as M  # noqa: E402
import umgebung as U  # noqa: E402

BACKEND = """() => {
  const t0 = Math.floor(new Date('2026-12-19T09:41:00+01:00') / 1000), ts = (h) => new Date((t0 - h * 3600) * 1000).toISOString();
  const B = window.__B = {
    ebk: { on: true, kind: 'webdav', url: 'https://nas.local/ha', verify: true, folder: '', host: '', share: '', path: '', user: '', pw_set: false, when: 'daily', time: '03:30', keep: 14, inc: { settings: true, rooms: true, stats: true, bg: true }, last: { t: t0 - 6 * 3600, ts: ts(6), ok: true, size: 412000, count: 14, files: [] }, fehlt: '' },
    bak: [['wallbox', 'Modul 8 Elektroauto & Wallbox'], ['batterie', 'Modul 13 Batteriespeicher'], ['haus', 'Haus (Energiequellen, Preise, Wetterquelle)'], ['raumregeln', 'Raumregeln'], ['tags', 'Tags'], ['layout', 'Aussehen']].map(([k, n], i) => ({ key: 'fenster_heizung_' + k, name: n, grp: 'mods', snaps: [{ i: 0, ts: ts(2 + i) }, { i: 1, ts: ts(30 + i) }] })),
    log: [['wallbox.mode', 'pv', 'now', 1], ['haus.price.price', 28.1, 27.4, 2], ['general.pv.minrun', 10, 15, 3], ['batterie.modus', 'auto', 'halten', 26], ['beschattung.schatten', 60, 70, 27], ['muell.kinds', ['a'], ['a', 'b'], 50]].map(([path, a, n, h], i) => ({ id: 100 - i, t: t0 - h * 3600, who: 'T', path, old: a, new: n, undo: true, undone: false })),
    err: { items: [
      { fp: 'aa11', src: 'backend', kind: 'ServiceNotFound', msg: 'notify.<x> not found', where: 'kern/meldestelle.py:88', chain: ['kern/meldestelle.py:88', 'sicherheit.py:210'], mod: 'Meldungen', n: 3, nd: 0, first: '2026-12-16', last: '2026-12-18', vers: ['2027.1.1n27'], ha: '2026.12', text: 'T1', fix: { s: 'behoben', fx: '2027.1.1n28' } },
      { fp: 'bb22', src: 'befehl', kind: 'invalid_format', msg: 'extra keys', where: 'gs_set', chain: [], mod: 'Modul 4 Gerätestrom', n: 1, nd: 1, first: '2026-12-19', last: '2026-12-19', vers: ['2027.1.1n30'], ha: '2026.12', text: 'T2', fix: null }],
      version: '2027.1.1n30', upd: { n: 0, to: '' }, ha: '2026.12.3', keep_days: 30, cfg: { asked: true, on: true, id: 'ab12…cd34', skip: [], last_ok: t0 - 5 * 3600, last_try: t0 - 5 * 3600, next: t0 + 9e4, err: '', stats_on: true, channel: 'beta' }, proto: { asked: true, on: false, day: '', n: 0, err: '' }, report: { id: 'ab12', errors: [{ fp: 'bb22' }] } },
    sts: { ok: true, asked: true, on: true, version: '2027.1.1n30', channel: 'beta', id: 'ff00…11', last_ok: t0 - 8 * 3600, last_try: t0 - 8 * 3600, next: t0 + 9e4, err: '', url_dev: '', payload: { id: 'ff00', version: '2027.1.1n30', modules: ['ww', 'en'] } },
    umf: { ok: true, on: true, popup: false, mine: 1, version: '2027.1.1n30', channel: 'beta', code: '', err: '', surveys: [
      { id: 's1', rev: 1, title: 'Welche Seite nutzt du am meisten?', state: 'live', status: 'open', dot: true, to: '2027-01-10', questions: [{ id: 'q1', type: 'one', text: 'Welche?', options: ['Heute', 'Räume'] }] },
      { id: 's2', rev: 1, title: 'Wie gefällt dir das Glas?', state: 'live', status: 'answered', sent: t0 - 9e5, mine: { q1: 0 }, questions: [{ id: 'q1', type: 'one', text: 'Und?', options: ['Gut', 'Geht so'] }] }] },
    diag: { devices: [{ entity: 'climate.wohnen', role: 'climate', room: 'Wohnzimmer' }, { entity: 'sensor.weg', role: 'pv', room: '' }], notify: [], valves: [], log: [{ t: ts(3), level: 'warning', room: 'Bad', msg: 'Thermostat war 12 Minuten nicht erreichbar' }] },
    bereit: 0, ruf: [], teile: [] };
  const A = { ebk_get: () => ({ cfg: B.ebk }), ebk_set: (m) => { const c = { ...m.cfg }; if (m.cfg.pw) c.pw_set = true; delete c.pw; B.ebk = { ...c, last: B.ebk.last, fehlt: c.kind === 'webdav' && !c.url ? 'Adresse fehlt' : c.kind === 'smb' && !c.host ? 'Server fehlt' : '' }; return { cfg: B.ebk }; },
    ebk_run: () => ({ res: { ok: true, msg: 'Gesichert', t: t0, size: 412000, count: 15 } }), ebk_test: () => ({ ok: false, msg: 'Anmeldung abgelehnt' }), bak_list: () => ({ stores: B.bak }), bak_restore: () => { B.bereit = 2; return { ok: true }; },
    backup_datei: () => ({ data: { app: 'fenster_heizung', format: 1, created: ts(0), version: 'x', rooms: {}, stores: { a: 1 } } }), restore: () => { B.bereit = 2; return { missing: 1 }; }, restore_teil: (m) => { B.teile[m.n] = m.text; if (m.n === m.von - 1) { B.bereit = 1; return { missing: 0 }; } return { da: m.n + 1 }; }, bereit: () => ({ bereit: B.bereit-- <= 0 }),
    log_get: () => ({ log: B.log }), log_undo: (m) => { B.log = B.log.map((e) => (e.id === m.entry ? { ...e, undone: true } : e)); return { log: B.log }; }, get_diag: () => B.diag, clear_diag: () => { B.diag.log = []; return {}; },
    err_list: (m) => { if (m.clear) B.err = { ...B.err, items: m.fp ? B.err.items.filter((x) => x.fp !== m.fp) : [] }; return B.err; },
    err_cfg: (m) => { const c = { ...B.err.cfg }, p = { ...B.err.proto }; let x = {}; if (m.act === 'answer') c.on = m.on; if (m.act === 'skip') c.skip = m.on ? [m.fp] : []; if (m.act === 'proto') p.on = m.on; if (m.act === 'forget') { c.on = false; c.id = ''; x.forgotten = true; } if (m.act === 'protoview') x.view = { n: 1, file: { zeilen: ['eine Zeile'] } }; B.err = { ...B.err, cfg: c, proto: p }; return { ...B.err, ...x }; },
    stats: (m) => { if (m.act === 'answer') B.sts = { ...B.sts, on: m.on }; if (m.act === 'forget') { B.sts = { ...B.sts, on: false, id: '' }; return { ...B.sts, forgotten: true }; } return B.sts; },
    surveys: (m) => { if (m.act === 'opts') B.umf = { ...B.umf, ...('on' in m ? { on: m.on } : {}), ...('popup' in m ? { popup: m.popup } : {}) }; if (m.act === 'forget') B.umf = { ...B.umf, mine: 0 }; return B.umf; },
    get_update: () => B.upd || { latest: '2027.1.1n30', notes: [] } };
  const o = window.__mkHass; window.__mkHass = (s) => { const h = o(s), c = h.callWS; h.services = { ...h.services, notify: { mobile_app_iphone: {}, send_message: {} } }; h.callWS = async (m) => { const t = m.type.replace('fenster_heizung/', ''); B.ruf.push({ ...m, type: t }); return A[t] ? JSON.parse(JSON.stringify(A[t](m))) : c(m); }; return h; };
  el._syNeu = () => { B.neu = (B.neu || 0) + 1; }; window.__toast = []; const tt = el._toast; el._toast = function (x) { window.__toast.push(x); return tt.call(this, x); };
  el._cfgOk = true; el._saveLayout = () => { B.layout = JSON.parse(JSON.stringify(el._cfg.layout)); }; el._saveGen = () => { B.gen = JSON.parse(JSON.stringify(el._gen)); };
  el.hass = window.__mkHass(window.__states); el._stsD = B.sts; el._umfD = B.umf; el._errD = null; el._errLd = 0; el._stEbk = null; el._stLog = null; el._stLogTs = 0; el._upd = { latest: '2027.1.1n30', notes: [] };
}"""


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def oeffne(browser, g="iphone", scale=1):
    ctx, pg, fehler = U.neue_seite(browser, g, scale)
    M.einrichten(pg)
    pg.evaluate("() => swMethoden()")
    pg.evaluate(BACKEND)
    pg.evaluate("() => { const s = document.createElement('style'); s.textContent = '.dsgr{text-transform:none!important}'; el.shadowRoot.append(s); }")   # innerText liefert sonst Großbuchstaben
    pg.evaluate("() => { el._act('mdst', document.createElement('button')); el._stA = 'sy'; el._render(); }")
    pg.wait_for_timeout(400)
    return ctx, pg, fehler


@pytest.fixture()
def seite(browser):
    offen = []

    def neu(g="iphone"):
        ctx, pg, fehler = oeffne(browser, g)
        offen.append((ctx, fehler))
        return pg
    yield neu
    for ctx, fehler in offen:
        ctx.close()
        assert not fehler, fehler


def tipp(pg, sel, warte=200):
    assert pg.evaluate("(s) => { const b = el.shadowRoot.querySelector(s); if (!b || b.disabled) return false; b.click(); return true; }", sel), sel
    pg.wait_for_timeout(warte)


def text(pg, sel="#main"):
    return pg.evaluate("(s) => { const e = el.shadowRoot.querySelector(s); return e ? e.innerText.replace(/\\u00ad/g, '') : ''; }", sel)


def rufe(pg, typ):
    return [r for r in pg.evaluate("() => __B.ruf") if r["type"] == typ]


ZEILEN = {"fcxopen": "Fehler-Check", "diag": "Geräte prüfen", "errxopen": "Programmfehler", "gen": "Sichern & Wiederherstellen", "mdstlog": "Änderungsverlauf", "mver": "Versionen & Updates", "stsopen": "Daten & Umfragen"}


def test_uebersicht_zeigt_sieben_zeilen_und_jede_oeffnet_eine_seite(seite):
    pg = seite()
    t = text(pg)
    assert "Alles in Ordnung" in t and "heute 03:41" in t
    assert pg.evaluate("() => el.shadowRoot.querySelector('.dsk [data-act=diag] .sxc').textContent") == "2"   # auch ohne die Seite vorher zu öffnen
    for act, name in ZEILEN.items():
        assert name in t
        tipp(pg, f'.stmain [data-act="{act}"], #stbody [data-act="{act}"], .stw [data-act="{act}"]', 400)
        s = pg.evaluate("() => ({ seite: !!el.shadowRoot.getElementById('stpage'), blatt: el.shadowRoot.getElementById('modal').children.length, h: (el.shadowRoot.querySelector('.st3h h2') || {}).textContent })")
        assert s == {"seite": True, "blatt": 0, "h": name}, act
        assert not pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#stpage .foot2 button')].some((b) => b.offsetParent && /Fertig|Schließen/.test(b.textContent))")
        tipp(pg, '.st3h [data-act="close"]')
        assert "Wenn etwas klemmt" in text(pg)


@pytest.mark.parametrize("last,fehlt,soll", [
    ({}, "Adresse fehlt", "Adresse fehlt"), ({}, "", "Noch nicht gelaufen"), ({"t": 1797668000, "ok": False, "msg": "Anmeldung abgelehnt"}, "", "Fehlgeschlagen")])
def test_sicherung_mit_problem_ist_nie_gruen(seite, last, fehlt, soll):
    pg = seite()
    pg.evaluate("([l, f]) => { __B.ebk.last = l; __B.ebk.fehlt = f; el._stEbk = null; el._render(); }", [last, fehlt])
    pg.wait_for_timeout(300)
    assert "1 PUNKT OFFEN" in text(pg).upper()
    assert pg.evaluate("() => !el.shadowRoot.querySelector('.dsk [data-act=gen] .sxc.ok')")
    tipp(pg, '.dsk [data-act="gen"]', 400)
    assert soll in text(pg, "#syebk")


def test_homeserver_einrichten_pruefen_und_sichern(seite):
    pg = seite()
    tipp(pg, '.dsk [data-act="gen"]', 400)
    tipp(pg, '[data-act="ebkset"][data-v="smb"]', 400)
    assert "Server fehlt" in text(pg, "#syebk") and not pg.evaluate("() => el.shadowRoot.querySelector('[data-act=ebkrun]')")
    pg.evaluate("() => { const i = el.shadowRoot.querySelector('[data-f=ebk][data-k=host]'); i.value = 'nas.local'; i.dispatchEvent(new Event('change', { bubbles: true, composed: true })); }")
    pg.wait_for_timeout(700)
    assert rufe(pg, "ebk_set")[-1]["cfg"]["host"] == "nas.local"
    tipp(pg, '[data-act="ebktest"]', 300)
    assert "Anmeldung abgelehnt" in text(pg, "#syebk")
    tipp(pg, '[data-act="ebkrun"]', 400)
    assert rufe(pg, "ebk_run") and "Gesichert" in text(pg, "#syebk")
    tipp(pg, '[data-act="ebktog"][data-k="on"]', 300)
    assert "Nur auf diesem Home Assistant" in text(pg, "#syebk")


def test_datei_speichern_und_einlesen(seite):
    pg = seite()
    tipp(pg, '.dsk [data-act="gen"]', 400)
    with pg.expect_download() as d:
        tipp(pg, '[data-act="bk"]')
    assert json.loads(pathlib.Path(d.value.path()).read_text(encoding="utf-8"))["stores"] == {"a": 1}
    lies = "(d) => { const i = el.shadowRoot.querySelector('[data-f=rsfile]'), t = new DataTransfer(); t.items.add(new File([typeof d === 'string' ? d : JSON.stringify(d)], 'x.json')); i.files = t.files; i.dispatchEvent(new Event('change', { bubbles: true, composed: true })); }"
    pg.evaluate(lies, "kein json")
    pg.wait_for_timeout(300)
    assert "Das ist keine gültige Sicherung" in pg.evaluate("() => __toast")
    alt = {"app": "fenster_heizung", "format": 1, "created": "2026-12-01T10:00:00", "version": "2026.11", "rooms": {"a": {"name": "Bad"}}, "plans": {}}
    pg.evaluate(lies, alt)
    pg.wait_for_timeout(300)
    assert "1 Raum und 0 Heizpläne" in text(pg) and "älteren Version" in text(pg)
    tipp(pg, '[data-act="rsno"]')
    assert "Frühere Stände" in text(pg) and "wird geladen" not in text(pg).lower()
    pg.evaluate(lies, {**alt, "stores": {"x": 1}})
    pg.wait_for_timeout(300)
    assert "Alle Module" in text(pg)
    tipp(pg, '[data-act="rsgo"]', 200)
    assert "Sicherung wird eingelesen" in text(pg)
    pg.wait_for_function("() => __B.neu === 1", timeout=12000)
    assert len(rufe(pg, "restore")) == 1 and any("1 Raum aus der Datei gibt es hier nicht" in x for x in pg.evaluate("() => __toast"))


def test_grosse_datei_geht_in_stuecken(seite):
    pg = seite()
    pg.evaluate("() => { el._modal = { type: 'gen', restore: { app: 'fenster_heizung', format: 1, created: '2026-12-01T10:00:00', version: 'x', rooms: {}, stores: { x: 'ä'.repeat(1700000) } } }; el._restore(); }")
    pg.wait_for_function("() => __B.neu === 1", timeout=12000)
    assert not rufe(pg, "restore") and len(rufe(pg, "restore_teil")) == 4
    assert pg.evaluate("() => JSON.parse(__B.teile.join('')).stores.x.length") == 1700000


def test_frueheren_stand_zurueckholen(seite):
    pg = seite()
    tipp(pg, '.dsk [data-act="gen"]', 400)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('[data-act=bakrow]').length") == 3
    tipp(pg, '[data-act="bakopen"]')
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('[data-act=bakrow]').length") == 6
    tipp(pg, '[data-act="bakrow"][data-k="fenster_heizung_batterie"]')
    tipp(pg, '[data-act="bakgo"][data-i="1"]')
    assert "Batteriespeicher zurückholen?" in text(pg)
    tipp(pg, '[data-act="bakyes"]', 100)
    pg.wait_for_function("() => __B.neu === 1", timeout=12000)
    r = rufe(pg, "bak_restore")[0]
    assert (r["key"], r["i"]) == ("fenster_heizung_batterie", 1)


def test_verlauf_filtern_und_zuruecknehmen(seite):
    pg = seite()
    tipp(pg, '.dsk [data-act="mdstlog"]', 400)
    t = text(pg)
    for x in ("Heute", "Gestern", "Auto · Lademodus", "→ Sofort", "→ Halten", "Akku · Betriebsart", "Rollläden · Stellung beim Beschatten", "Mindestlaufzeit Elektroheizer", "Müllabfuhr · Tonnen"):
        assert x in t, x
    assert "wallbox.mode" not in t and "›" not in text(pg, "#stpage")
    tipp(pg, '[data-act="syxlog"][data-k="akku"]')
    assert "Betriebsart" in text(pg, "#stpage") and "Lademodus" not in text(pg, "#stpage")
    tipp(pg, '[data-act="mdstundo"]', 300)
    assert rufe(pg, "log_undo")[0]["entry"] == 97 and "zurückgenommen" in text(pg, "#stpage")


def test_geraete_pruefen(seite):
    pg = seite()
    tipp(pg, '.dsk [data-act="diag"]', 600)
    n = pg.evaluate("() => el.shadowRoot.querySelectorAll('#stpage [data-act=syxok]').length")
    assert n > 0 and "sensor.weg" in text(pg, "#stpage")
    tipp(pg, '#stpage [data-act="syxok"]')
    assert "Verstanden" in text(pg, "#stpage") and "Wieder zeigen" in text(pg, "#stpage")
    assert f"Auffällig {n - 1}" in text(pg, "#stpage")
    for k in ("valve", "win", "sens", "log"):
        tipp(pg, f'[data-act="dgtab"][data-k="{k}"]')
        assert len(text(pg, "#stpage")) > 100, k
    assert "12 Minuten" in text(pg, "#stpage")
    tipp(pg, '[data-act="dgclr"]', 300)
    assert "Noch nichts protokolliert" in text(pg, "#stpage")
    tipp(pg, '[data-act="dgtab"][data-k="auf"]')
    pg.evaluate("() => { const s = el.shadowRoot.querySelector('[data-f=vnotify]'); s.value = 'notify.mobile_app_iphone'; s.dispatchEvent(new Event('change', { bubbles: true, composed: true })); }")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => __B.gen.valve") == {"days": 7, "notify": "notify.mobile_app_iphone"}


def test_batterie_schwelle_gilt_ueberall(seite):
    pg = seite()
    tipp(pg, '.dsk [data-act="diag"]', 600)
    stufe = "(p) => el._vStufe({ pct: p, src: 'sensor.b1' })"
    assert [pg.evaluate(stufe, p) for p in (9, 14, 18)] == ["bad", "warn", "ok"]
    tipp(pg, '[data-act="hzbat"][data-v="20"]', 300)
    assert pg.evaluate("() => __B.layout.start.bat") == 20 and pg.evaluate("() => el._hzCfg().bat") == 20
    assert pg.evaluate(stufe, 18) == "warn"
    assert pg.evaluate("() => el.shadowRoot.querySelector('[data-act=hzbat].sel').textContent") == "20 %"
    pg.evaluate("() => { el._cfg.layout.start = { ...el._cfg.layout.start, batthr: { 'sensor.b1': 5 }, batoff: ['sensor.b2'] }; }")
    assert pg.evaluate(stufe, 9) == "ok" and pg.evaluate("() => el._vStufe({ pct: 1, src: 'sensor.b2' })") == "ok"


def test_programmfehler(seite):
    pg = seite()
    tipp(pg, '.dsk [data-act="errxopen"]', 400)
    t = text(pg, "#stpage")
    assert "Ein Dienst in Home Assistant fehlt" in t and "Behoben in 2027.1.1n28" in t and "abgelehnt" in t
    assert "ServiceNotFound" not in t   # technische Angaben erst nach dem Aufklappen
    tipp(pg, "#stpage summary")
    assert "ServiceNotFound" in text(pg, "#stpage")
    tipp(pg, '[data-act="errxskip"][data-k="bb22"]')
    assert rufe(pg, "err_cfg")[-1]["fp"] == "bb22" and "Doch senden" in text(pg, "#stpage")
    tipp(pg, '[data-act="errxdelone"][data-k="aa11"]')
    assert "Dienst in Home Assistant" not in text(pg, "#stpage")
    tipp(pg, '[data-act="errxclear"]')
    assert "Keine Programmfehler" in text(pg, "#stpage")


def test_daten_und_umfragen(seite):
    pg = seite()
    tipp(pg, '.dsk [data-act="stsopen"]', 400)
    titel = "() => el.shadowRoot.querySelector('.st3h h2').textContent"
    for k, soll in (("sts", "2027.1.1n30"), ("err", "bb22"), ("proto", None)):
        if k == "proto":
            tipp(pg, '[data-act="syxan"][data-k="proto"]')
            assert pg.evaluate("() => __B.err.proto.on")
            soll = "eine Zeile"
        tipp(pg, f'[data-act="syxsehen"][data-k="{k}"]', 300)
        assert soll in text(pg, "#stpage") and pg.evaluate(titel) == "Daten & Umfragen", k
        tipp(pg, "#stpage .dsback")
        assert "Das teilst du freiwillig" in text(pg, "#stpage"), k
    # Aus geht sofort, An erst nach der Erklärung
    for k, act in (("sts", "stats"), ("err", "err_cfg")):
        tipp(pg, f'[data-act="syxan"][data-k="{k}"]', 300)
        assert pg.evaluate("(k) => (k === 'sts' ? __B.sts.on : __B.err.cfg.on)", k) is False
        tipp(pg, f'[data-act="syxan"][data-k="{k}"]', 300)
        assert pg.evaluate("(k) => (k === 'sts' ? __B.sts.on : __B.err.cfg.on)", k) is False, "Einschalten ohne Erklärung"
        tipp(pg, '[data-act="stsyes"], [data-act="errxyes"]', 300)
        assert rufe(pg, act)[-1]["on"] is True and "Das teilst du freiwillig" in text(pg, "#stpage")
    tipp(pg, '[data-act="syxan"][data-k="umfpop"]')
    assert pg.evaluate("() => __B.umf.popup") is True
    tipp(pg, '.syh [data-act="syxumf"]', 300)
    assert "Welche?" in text(pg, "#modal")
    tipp(pg, '#modal [data-act="umfx"]', 300)
    assert "Das teilst du freiwillig" in text(pg, "#stpage")
    tipp(pg, '[data-act="syxweg"]')
    assert not rufe(pg, "surveys")[-1]["act"] == "forget"
    tipp(pg, '[data-act="syxwegok"]', 400)
    assert [pg.evaluate(x) for x in ("() => __B.sts.id", "() => __B.err.cfg.id", "() => __B.umf.mine")] == ["", "", 0]
    assert "Alles auf dem Server löschen" not in text(pg, "#stpage")


def test_versionen(seite):
    pg = seite()
    tipp(pg, '.dsk [data-act="mver"]', 300)
    assert "Zuletzt neu" in text(pg, "#stpage")
    tipp(pg, '[data-act="mvsub"]')
    assert "Modulversionen" in text(pg, "#stpage") and "Build" in text(pg, "#stpage")
    tipp(pg, "#stpage .dsback")
    pg.evaluate("() => { __B.upd = { latest: '2099.1.1', notes: [] }; }")
    tipp(pg, '[data-act="chk"]', 300)
    assert "2099.1.1" in text(pg, "#stpage") and "UPDATE DA" in text(pg, "#stpage").upper()


def test_suche_und_spruenge(seite):
    pg = seite()
    for wid, h in (("backup", "Sichern & Wiederherstellen"), ("verlauf", "Änderungsverlauf"), ("diag", "Geräte prüfen"), ("errlog", "Programmfehler"), ("umfragen", "Daten & Umfragen"), ("stats", "Daten & Umfragen"),
                   ("system.versions", "Versionen & Updates"), ("general.updates", "Versionen & Updates"), ("layout.start.bat", "Geräte prüfen"), ("fehlercheck", "Fehler-Check")):
        pg.evaluate("(i) => el._stGo(i)", wid)
        pg.wait_for_timeout(250)
        assert pg.evaluate("() => (el.shadowRoot.querySelector('.st3h h2') || {}).textContent") == h, wid
        tipp(pg, '.st3h [data-act="close"]')
    # außerhalb der Einstellungen als Blatt
    pg.evaluate("() => { el._stOpen = false; el._modal = null; el._render(); el._act('gen', document.createElement('button')); }")
    pg.wait_for_timeout(300)
    assert "Sicherung als Datei" in text(pg, "#modal .sheet")


@pytest.mark.parametrize("g", ["iphone", "ipad", "imac"])
def test_nichts_laeuft_ueber(seite, g):
    pg = seite(g)
    for act in ["", *ZEILEN]:
        if act:
            tipp(pg, f'.dsk [data-act="{act}"]', 400)
        b = pg.evaluate("""() => { const m = el.shadowRoot.getElementById('main'), w = window.innerWidth;
          return [...m.querySelectorAll('.stw .card, .stw .card *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > w + 1 && !e.closest('.syt,.mvt,svg'); }).slice(0, 3).map((e) => e.className + '|' + e.textContent.slice(0, 40)); }""")
        assert not b, (act, b)
        if act:
            tipp(pg, '.stw .st3h [data-act="close"]')
