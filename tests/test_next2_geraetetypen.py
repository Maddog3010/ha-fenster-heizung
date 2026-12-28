"""next2 · Modul 4: Gerätetypen (2027.1.1n33) – Auswahl, Suche, Bilder, Erkennung am Namen. Die Karte „Programme“ gibt es nicht mehr."""
from __future__ import annotations

import pytest

pytest.importorskip("playwright.sync_api")
import test_next2_system as S  # noqa: E402
from test_next2_module import seite  # noqa: E402, F401

browser = S.browser
AUF = """(blatt) => { const G = el._gsState(); G.devices = [{ id: 'a1', name: 'Gerät', ent: '', thr: 20, end: 5, typ: '', perm: false }]; el._gsOpen = new Set([0]); el._gsTp = 0; el._gsTq = '';
  if (blatt) { el._stOpen = false; el._render(); } el._modal = { type: 'gsset' }; el._renderModal(); }"""
SUCHE = """(q) => { const i = el.shadowRoot.querySelector('[data-f=gstpq]'); i.focus(); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  return [...el.shadowRoot.querySelectorAll('.gstpt')].filter((x) => x.offsetParent).map((x) => x.dataset.k); }"""


def test_jeder_typ_hat_bild_gruppe_und_ist_im_backend_bekannt(seite):  # noqa: F811
    from test_geraete_preis import G as calc
    pg = seite()
    pg.evaluate("async () => { await swLazy('tablet'); }")
    r = pg.evaluate("() => ({ typen: Object.keys(GS_TYP), gruppen: GS_GRP.flatMap((g) => g[1]), bilder: Object.keys(GS_TYP).filter((k) => !el._gx(el._gxAlt(k) || 'x', 40)), linien: Object.values(GS_TYP).filter((t) => !ic(t.i, 16)).length, gleich: new Set(Object.keys(GS_TYP).map((k) => el._gxAlt(k))).size, scheibe: Object.keys(GS_TYP).filter((k) => { const d = { typ: k, name: 'x' }; return !/<svg/.test(el._tm2GsDisc(d)) || /undefined|NaN/.test(el._tm2GsDisc(d) + el._tm2GsTall(d)); }) })")
    assert len(r["typen"]) >= 80 and sorted(r["typen"]) == sorted(r["gruppen"]) and set(r["typen"]) | {""} == set(calc.GS_TYPES)
    assert not r["bilder"] and not r["linien"] and not r["scheibe"] and r["gleich"] == len(r["typen"])


def test_name_erkennt_den_typ(seite):  # noqa: F811
    pg = seite()
    N = {"Waschtrockner": "waschtro", "Kaffeeautomat": "kaffee", "Thermomix": "kmasch", "Whirlpool Waschmaschine": "wasch", "Infrarotkabine": "sauna", "Pflanzenlicht": "pflanz",
         "Wärmepumpentrockner": "trockner", "Luftentfeuchter": "entf", "Poolpumpe": "pool", "3D-Drucker": "druck3", "Homeserver": "server", "Steckdose WLAN": "sonst", "Spülmaschine": "spuel"}
    assert pg.evaluate("(L) => L.map((n) => el._gsTyp({ name: n }))", list(N)) == list(N.values())


@pytest.mark.parametrize("blatt", [False, True])
@pytest.mark.parametrize("g", ["iphone", "ipad", "imac"])
def test_suchen_und_waehlen(seite, g, blatt):  # noqa: F811
    pg = seite(g)
    pg.evaluate(AUF, blatt)
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.gstpt')].every((x) => x.scrollWidth <= x.clientWidth + 1)")
    assert pg.evaluate(SUCHE, "server") == ["server"]
    assert pg.evaluate("() => el.shadowRoot.activeElement.dataset.f") == "gstpq"
    assert pg.evaluate(SUCHE, "quatsch") == [] and pg.evaluate("() => !!el.shadowRoot.querySelector('.gstpn').offsetParent")
    assert len(pg.evaluate(SUCHE, "")) >= 80
    pg.evaluate(SUCHE, "synology")
    pg.evaluate("() => el.shadowRoot.querySelector('.gstpt[data-k=server]').click()")
    d = pg.evaluate("() => el._gsState().devices[0]")
    assert (d["typ"], d["name"], d["thr"], d["end"], d["perm"]) == ("server", "Server und NAS", 5, 10, True)
