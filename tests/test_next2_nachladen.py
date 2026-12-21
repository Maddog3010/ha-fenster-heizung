"""next2 N6.1: Nachladepakete – Tablet-Teile stehen nicht in panel.js, sondern in lazy/<name>.<hash>.js und kommen erst bei Bedarf."""
import json
import pathlib
import re
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

FE = pathlib.Path(__file__).resolve().parent.parent / "custom_components" / "fenster_heizung" / "frontend"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _liste():
    t = (FE.parent.parent.parent / "frontend-src" / "parts" / "01a-nachladen-liste.js").read_text(encoding="utf-8")
    return json.loads(re.search(r"SW_LAZY = (\{.*?\});", t).group(1))


def test_tablet_teile_stehen_nicht_in_panel_js():
    p = (FE / "panel.js").read_text(encoding="utf-8")
    assert "const TM2IMG" not in p and "const CSS_TM2M" not in p
    f = FE / "lazy" / _liste()["tablet"]
    assert f.exists() and "const TM2IMG" in f.read_text(encoding="utf-8")
    assert sorted(x.name for x in (FE / "lazy").glob("*.js")) == sorted(_liste().values())   # keine alten Hash-Dateien


def test_name_enthaelt_hash_des_inhalts():
    import hashlib
    n = _liste()["tablet"]
    teile = (FE / "lazy" / n).read_bytes()
    assert re.fullmatch(r"tablet\.[0-9a-f]{8}\.js", n)
    assert hashlib.sha256(teile).hexdigest()[:8] == n.split(".")[1]


def test_ohne_tablet_wird_kein_tablet_paket_geladen(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    anfragen = []
    pg.on("request", lambda r: anfragen.append(r.url))
    for m in ("lu", "wa", "en", "ev"):
        U.zeige(pg, m)
    assert not [u for u in anfragen if "/lazy/tablet" in u]
    assert pg.evaluate("() => typeof TM2IMG") == "undefined"
    assert fehler == []
    ctx.close()


def test_tablet_laedt_paket_und_baut_danach_auf(browser):
    ctx, pg, fehler = U.neue_seite(browser, "ipad")
    anfragen = []
    pg.on("request", lambda r: anfragen.append(r.url))
    pg.evaluate("() => { el._tmModeSet('on'); el._render(); }")
    pg.wait_for_timeout(1800)
    assert len([u for u in anfragen if "/lazy/tablet" in u]) == 1
    assert pg.evaluate("() => typeof TM2IMG") == "object"
    assert pg.evaluate("() => el.shadowRoot.querySelector('style').textContent.includes('.tm2tabs')") is True
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('.tm2h, .tmh')") is True
    assert fehler == []
    ctx.close()


def test_paket_wird_nur_einmal_geladen(browser):
    ctx, pg, fehler = U.neue_seite(browser, "ipad")
    anfragen = []
    pg.on("request", lambda r: anfragen.append(r.url))
    pg.evaluate("() => { el._tmModeSet('on'); el._render(); el._render(); el._render(); }")
    pg.wait_for_timeout(1500)
    pg.evaluate("() => { el._render(); }")
    assert len([u for u in anfragen if "/lazy/tablet" in u]) == 1
    ctx.close()


def test_fehlgeschlagenes_laden_wiederholt_spaeter(browser):
    ctx, pg, fehler = U.neue_seite(browser, "ipad")
    n = []
    pg.route("http://sw.test/fenster_heizung_static/lazy/tablet*", lambda r: (n.append(1), r.fulfill(status=404, body="")))
    pg.evaluate("() => { el._tmModeSet('on'); el._render(); }")
    pg.wait_for_timeout(600)
    assert pg.evaluate("() => typeof TM2IMG") == "undefined" and len(n) == 1
    pg.wait_for_timeout(5500)   # nach fünf Sekunden ein neuer Versuch, nicht früher
    assert len(n) == 2
    ctx.close()


# ---------------------------------------------------------------- Methoden-Paket (N6.1b)
def _bau():
    import importlib.util
    s = importlib.util.spec_from_file_location("swbuild", FE.parent.parent.parent / "frontend-src" / "build.py")
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_zerlegung_verliert_keine_methode():
    b = _bau()
    parts = sorted((b.ROOT / "parts").glob("*.js"))
    text = "".join(p.read_text(encoding="utf-8") for p in parts if p.name[:2] in b.KLASSE)
    z = b.zerlegen(text)
    namen = [m["n"] for m in z["mitglieder"] if m["m"]]
    kern, paket, aus = b.methoden_paket(text)
    kern_namen = {m["n"] for m in b.zerlegen(kern)["mitglieder"] if m["m"]}
    assert len(namen) == len(set(namen))                       # kein Name doppelt
    assert set(aus) | kern_namen == set(namen) | {"_gxLibRest"}   # jede Methode im Kern oder im Paket (+ abgetrennter Teil der Symbol-Bibliothek)
    assert not set(aus) & kern_namen                           # keine in beiden
    assert len(aus) > 2000 and len(kern_namen) < 450           # die Aufteilung greift wirklich


def test_kern_methoden_stehen_im_kern():
    b = _bau()
    kern = set(json.loads((b.ROOT / "kern-methoden.json").read_text(encoding="utf-8")))
    assert {"_render", "_build", "_lazyWarte", "_cssAlles"} <= kern


def test_start_laedt_methoden_paket_nicht_sofort(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac", init="window.__swKeinVorladen = true")
    assert pg.evaluate("() => !!(globalThis.__swLazy || {}).methoden") is False
    assert pg.evaluate("() => el.shadowRoot.querySelector('#main').innerText.length") > 100
    assert fehler == []
    ctx.close()


def test_platzhalter_laedt_paket_sofort_und_fuehrt_methode_aus(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac", init="window.__swKeinVorladen = true")
    assert pg.evaluate("() => /Methode nicht geladen/.test(String(el._n2HwAussen))") is True   # vorher: Platzhalter
    pg.evaluate("() => { el._stOpen = true; el._render(); }")   # Einstellungen brauchen Methoden außerhalb des Kerns
    assert pg.evaluate("() => !!(globalThis.__swLazy || {}).methoden") is True
    assert pg.evaluate("() => typeof el._n2HwAussen") == "function" and pg.evaluate("() => String(el._n2HwAussen).includes('Methode nicht geladen')") is False
    assert fehler == []
    ctx.close()


def test_paket_wird_im_leerlauf_vorgeladen(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.wait_for_function("() => !!(globalThis.__swLazy || {}).methoden", timeout=9000)
    assert fehler == []
    ctx.close()


def test_alle_methoden_nach_dem_laden_echt(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac", init="window.__swKeinVorladen = true")
    pg.evaluate("() => { el._stOpen = true; el._render(); }")
    b = _bau()
    text = "".join(p.read_text(encoding="utf-8") for p in sorted((b.ROOT / "parts").glob("*.js")) if p.name[:2] in b.KLASSE)
    namen = [m["n"] for m in b.zerlegen(text)["mitglieder"] if m["m"]]
    falsch = pg.evaluate("(ns) => ns.filter((n) => typeof el.constructor.prototype[n] !== 'function' || String(el.constructor.prototype[n]).includes('Methode nicht geladen'))", namen)
    assert falsch == []
    ctx.close()


def test_laden_schlaegt_fehl_dann_klare_fehlermeldung(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac", init="window.__swKeinVorladen = true")
    pg.route("http://sw.test/fenster_heizung_static/lazy/methoden*", lambda r: r.fulfill(status=404, body=""))
    msg = pg.evaluate("() => { try { el._n2HwAussen(); return ''; } catch (e) { return String(e.message); } }")
    assert "Nachladen fehlgeschlagen" in msg
    ctx.close()


# ---------------------------------------------------------------- Stile im Paket, Kern-Stile, Update (N6.1c)
def test_stile_stehen_im_paket():
    p = (FE / "panel.js").read_text(encoding="utf-8")
    m = (FE / "lazy" / _liste()["methoden"]).read_text(encoding="utf-8")
    assert "const CSS_MAIN = `" not in p and 'let CSS_MAIN = "";' in p
    assert m.startswith("CSS_") and "CSS_MAIN = `" in m


@pytest.mark.parametrize("geraet", ["imac", "ipad", "iphone"])
def test_start_braucht_paket_nicht(browser, geraet):
    """Kern-Methoden und Kern-Stile reichen für die Startseite. Schlägt das fehl: python3 frontend-src/kern_messen.py ausführen."""
    ctx, pg, fehler = U.neue_seite(browser, geraet, init="window.__swKeinVorladen = true")
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => !!(globalThis.__swLazy || {}).methoden") is False
    assert fehler == []
    ctx.close()


@pytest.mark.parametrize("geraet", ["imac", "iphone"])
def test_kern_stile_vollstaendig(browser, geraet):
    """Jede Stilregel, die beim Start ein Element trifft, steht in den Kern-Stilen (sonst: kern_messen.py ausführen)."""
    sys.path.insert(0, str(FE.parent.parent.parent / "frontend-src"))
    import kern_messen as K
    ctx, pg, fehler = U.neue_seite(browser, geraet)
    pg.evaluate("() => { swMethodenSync(); el._render(); }")
    pg.wait_for_timeout(500)
    gebraucht = pg.evaluate(K.STILE)
    kern = set(json.loads((FE.parent.parent.parent / "frontend-src" / "kern-stile.json").read_text(encoding="utf-8")))
    fehlt = [r for r in gebraucht if r not in kern]
    assert fehlt == [], f"{len(fehlt)} Regeln fehlen, z. B. {fehlt[:2]}"
    ctx.close()


def test_startseite_sieht_vor_und_nach_dem_paket_gleich_aus(browser):
    from PIL import Image, ImageChops
    import io
    ctx, pg, fehler = U.neue_seite(browser, "iphone", init="window.__swKeinVorladen = true")
    pg.wait_for_timeout(600)
    a = Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
    pg.evaluate("() => swMethodenSync()")
    pg.wait_for_timeout(400)
    b = Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
    d = ImageChops.difference(a, b)
    assert sum(1 for px in d.get_flattened_data() if max(px) > 40) < 50
    ctx.close()


def test_paket_fehlt_nach_update_laedt_einmal_neu(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac", init="window.__swKeinVorladen = true")
    pg.route("http://sw.test/fenster_heizung_static/lazy/methoden*", lambda r: r.fulfill(status=404, body=""))
    ladungen = []
    pg.on("framenavigated", lambda f: ladungen.append(f.url) if f == pg.main_frame else None)
    pg.evaluate("() => { try { swMethodenSync(); } catch (e) { /* erwartet */ } }")
    pg.wait_for_timeout(1500)
    assert len(ladungen) == 1                                   # genau einmal neu geladen
    ver = json.loads((FE.parent / "manifest.json").read_text(encoding="utf-8"))["version"]
    assert pg.evaluate("() => sessionStorage.getItem('fh_lazy_reload')") == ver
    ctx.close()


def test_platzhalter_fuer_reload_methoden_nicht_noetig():
    """Was bei fehlendem Paket laufen muss, steht immer im Kern."""
    b = _bau()
    assert {"_lazyWarte", "_lazyFehlt", "_cssAlles"} <= b.KERN_FEST
    namen = _liste.__globals__["re"].search(r'SW_LAZY_METHODEN = "(.*?)"', (b.ROOT / "parts" / "01a-nachladen-liste.js").read_text(encoding="utf-8")).group(1).split(",")
    assert not {"_lazyWarte", "_lazyFehlt", "_cssAlles"} & set(namen)


# ---------------------------------------------------------------- Symbol-Bibliothek geteilt, Store-Punkt später (N6.2b)
def test_symbol_bibliothek_geteilt():
    p = (FE / "panel.js").read_text(encoding="utf-8")
    m = (FE / "lazy" / _liste()["methoden"]).read_text(encoding="utf-8")
    start = json.loads((FE.parent.parent.parent / "frontend-src" / "kern-symbole.json").read_text(encoding="utf-8"))
    rest = re.search(r'const SW_GX_REST = new Set\("(.*?)"', p).group(1).split(",")
    assert len(rest) > 40 and not set(rest) & set(start)
    assert "_gxLibRest(H) {" in m and "this._gxLibRest(" in p
    for n in rest[:5]:
        assert f"\n      {n}: {{" in m or f"{n}: {{" in m, n


def test_symbole_vor_und_nach_dem_paket_gleich(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac", init="window.__swKeinVorladen = true")
    start = json.loads((FE.parent.parent.parent / "frontend-src" / "kern-symbole.json").read_text(encoding="utf-8"))
    vorher = pg.evaluate("(ns) => ns.map((n) => el._gx(n, 40).replace(/gx\\d+_/g, ''))", start)
    assert pg.evaluate("() => !!(globalThis.__swLazy || {}).methoden") is False
    pg.evaluate("() => swMethodenSync()")
    nachher = pg.evaluate("(ns) => ns.map((n) => el._gx(n, 40).replace(/gx\\d+_/g, ''))", start)
    assert vorher == nachher and all(vorher)
    ctx.close()


def test_fehlendes_symbol_holt_das_paket(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac", init="window.__swKeinVorladen = true")
    n = pg.evaluate("() => [...SW_GX_REST][0]")
    assert pg.evaluate("(n) => el._gx(n, 40).startsWith('<svg')", n) is True
    assert pg.evaluate("() => !!(globalThis.__swLazy || {}).methoden") is True
    ctx.close()


def test_unbekannter_name_holt_das_paket_nicht(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac", init="window.__swKeinVorladen = true")
    assert pg.evaluate("() => el._gx('gibtEsNicht', 40)") == ""
    assert pg.evaluate("() => !!(globalThis.__swLazy || {}).methoden") is False
    ctx.close()


def test_store_punkt_kommt_mit_dem_paket(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac", init="window.__swKeinVorladen = true")
    assert pg.evaluate("() => el._stoTodoJetzt()") == 0
    pg.evaluate("() => swMethodenSync()")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._stoTodoJetzt() === el._stoTodo()") is True
    ctx.close()


def test_start_unter_300_kb_gepackt():
    import gzip
    assert len(gzip.compress((FE / "panel.js").read_bytes(), 9)) < 300_000
