"""next2: Octopus Energy im Store – Einrichten, Vertrag wählen, Hinweise, Modul 8 und Modul 14."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

GO = {"id": "A-1|1111", "name": "Octopus Go · Zähler …1111", "tarif": "Octopus Go", "art": "fenster", "selbst": False, "price_now": 29.5, "min": 16.2, "max": 29.5, "tomorrow": True,
      "fenster": [{"name": "Günstig", "ct": 16.2, "zeit": ["00:00–05:00"]}, {"name": "Standard", "ct": 29.5, "zeit": ["05:00–24:00"]}]}
DYN = {"id": "A-1|2222", "name": "dynamicOctopus · Zähler …2222", "tarif": "dynamicOctopus", "art": "dyn", "selbst": False, "price_now": 24.3, "min": 15.1, "max": 38.7, "tomorrow": True, "fenster": []}
INT = {**GO, "id": "A-1|3333", "name": "Intelligent Octopus Go · Zähler …3333", "tarif": "Intelligent Octopus Go", "selbst": True}
FEST = {**DYN, "id": "A-1|4444", "name": "Octopus Fest", "tarif": "Octopus Fest", "art": "fest", "min": None, "max": None, "price_now": 27.4}
MOCK = r"""(homes) => { window.__oc = {connected:false}; window.__ruf = []; const cw = el._hass.callWS.bind(el._hass);
const wrap = (m) => { const t = m.type.replace("fenster_heizung/",""); if (t.startsWith("oc_")) window.__ruf.push(JSON.parse(JSON.stringify(m)));
 if (t === "oc_get") return Promise.resolve(window.__oc); if (t === "oc_test") return Promise.resolve(m.pw === "richtig" ? {ok:true,homes} : {ok:false,error:"Octopus hat E-Mail oder Passwort nicht angenommen"});
 if (t === "oc_set") { const v = homes.find((h) => h.id === m.home) || homes[0]; window.__oc = m.email === "" ? {connected:false} : {connected:true,user:"ma…@example.de",home:v.tarif,home_id:v.id,homes,res:m.res,art:v.art,selbst:v.selbst,fenster:v.fenster,price_now:v.price_now,error:""}; return Promise.resolve(window.__oc); }
 return cw(m); }; const mk = window.__mkHass; window.__mkHass = (s) => { const h = mk(s); h.callWS = wrap; return h }; el._hass.callWS = wrap; }"""


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


@pytest.fixture
def seite(browser):
    offen = []

    def neu(homes, groesse="iphone"):
        ctx, pg, fehler = U.neue_seite(browser, groesse)
        offen.append((ctx, fehler))
        pg.evaluate("() => swMethodenSync()")
        pg.evaluate(MOCK, homes)
        pg.evaluate("() => el._act('igopen', { dataset: {} })")
        pg.wait_for_timeout(200)
        return pg
    yield neu
    for ctx, fehler in offen:
        assert not [f for f in fehler if "ERR_" not in str(f)], fehler
        ctx.close()


def tipp(pg, wahl):
    pg.evaluate("(q) => { const x = el.shadowRoot.querySelector(q); if (!x) throw new Error('fehlt: ' + q); x.click(); }", wahl)
    pg.wait_for_timeout(120)


def text(pg):
    return pg.evaluate("() => (el.shadowRoot.querySelector('#modal .sheet') || el.shadowRoot.querySelector('.sheet')).innerText")


def pruefe(pg, pw="richtig"):
    pg.evaluate("() => el._act('igoc', { dataset: {} })")
    pg.wait_for_timeout(120)
    pg.locator('[data-f="igocmail"]').fill("maddog@example.de")
    pg.locator('[data-f="igocpw"]').fill(pw)
    tipp(pg, '[data-act="igoctest"]')


aus = "() => el.shadowRoot.querySelector('[data-act=igocsave]').disabled"


def test_store_karte_und_einrichten(seite):
    pg = seite([GO, DYN])
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('[data-act=stodet][data-k=octopus]')")
    pruefe(pg, "falsch")
    assert "nicht angenommen" in text(pg) and pg.evaluate(aus)
    pg.locator('[data-f="igocpw"]').fill("richtig")
    tipp(pg, '[data-act="igoctest"]')
    t = text(pg)
    assert "Verbindung steht" in t and "00:00–05:00 Uhr" in t and "16,2 ct/kWh" in t and not pg.evaluate(aus)
    tipp(pg, '[data-act="igochome"][data-k="A-1|2222"]')
    assert "Dynamischer Tarif" in text(pg)
    tipp(pg, '[data-act="igocres"][data-k="q"]')
    tipp(pg, '[data-act="igocsave"]')
    s = pg.evaluate("() => window.__ruf.filter((x) => x.type.endsWith('oc_set'))")
    assert s == [{"type": "fenster_heizung/oc_set", "email": "maddog@example.de", "pw": "richtig", "home": "A-1|2222", "res": "q"}]
    assert pg.evaluate("() => JSON.stringify(el._igS).includes('richtig')") is False  # Passwort bleibt nicht im Speicher der Seite
    assert pg.evaluate("() => el._stoCat().find((x) => x.id === 'octopus').on") is True


def test_vertrag_wechseln_ohne_neues_passwort_und_entfernen(seite):
    pg = seite([GO, DYN])
    pruefe(pg)
    tipp(pg, '[data-act="igocsave"]')
    pg.evaluate("() => el._act('igoc', { dataset: {} })")
    pg.wait_for_timeout(120)
    assert "Gespeichert: ma…@example.de" in pg.evaluate("() => el.shadowRoot.querySelector('[data-f=igocmail]').placeholder")
    tipp(pg, '[data-act="igochome"][data-k="A-1|2222"]')
    tipp(pg, '[data-act="igocsave"]')
    s = pg.evaluate("() => window.__ruf.filter((x) => x.type.endsWith('oc_set'))")[-1]
    assert s["home"] == "A-1|2222" and "pw" not in s and "email" not in s
    pg.evaluate("() => el._act('igoc', { dataset: {} })")
    tipp(pg, '[data-act="igocrm"]')
    assert pg.evaluate("() => el._oc().connected") is False


def test_hinweise_bei_intelligent_und_festpreis(seite):
    pg = seite([INT])
    pruefe(pg)
    assert "Octopus steuert hier das Laden selbst" in text(pg) and not pg.evaluate(aus)
    pg = seite([FEST])
    pruefe(pg)
    assert "rund um die Uhr gleich viel" in text(pg) and pg.evaluate(aus)


def test_modul8_und_modul14_kennen_octopus(seite):
    pg = seite([DYN])
    r = pg.evaluate("""() => { const o = (id) => ({ d: { connected: true, home: id, res: "h", art: "dyn" }, ts: Date.now() });
      el._tbD = { d: { connected: false } }; el._ocD = o("dynamicOctopus"); const a = el._anbieter().jetzt.id; el._tbD = o("Zuhause"); const b = el._anbieter().jetzt.id;
      const alt = el._wb; el._wb = () => ({ planSrc: "octopus" }); const c = el._anbieter().jetzt.id; el._wb = alt; el._ocD.d.art = "fest"; return [a, b, c, el._anbieter().da.length]; }""")
    assert r == ["octopus", "tibber", "octopus", 1]


def test_tibber_und_octopus_nennen_ihre_module(seite):
    pg = seite([DYN])
    assert pg.evaluate("() => ['tibber', 'octopus'].map((i) => el._stoCat().find((x) => x.id === i).mods.join())") == ["Modul 8,Modul 13,Modul 14"] * 2
