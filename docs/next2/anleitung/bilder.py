"""Bilder für die Anleitung „Neue Oberfläche“ und die README (next2 N6.5).

Erzeugt Bildschirmfotos aus dem Musterhaus der Tests (tests/ui/musterhaus.py) – Beispieldaten, nicht ein echtes Haus.
Aufruf:  python3 docs/next2/anleitung/bilder.py   → JPEG-Dateien in docs/next2/anleitung/bilder/
"""
import pathlib
import sys

HIER = pathlib.Path(__file__).resolve().parent
ROOT = HIER.parents[2]
sys.path.insert(0, str(ROOT / "tests")); sys.path.insert(0, str(ROOT / "tests" / "ui"))
import umgebung as U  # noqa: E402
import musterhaus as M  # noqa: E402
import barriere as B  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

AUS = HIER / "bilder"
FE = ROOT / "custom_components" / "fenster_heizung" / "frontend"
# Werte, die nur in den zusammengesetzten Testdaten seltsam aussehen, für die Bilder glätten (z. B. Ladestand 980 %)
GLAETTEN = """() => { const S = { ...window.__states }; for (const [id, s] of Object.entries(S)) if (s && String(s.state) === '980') S[id] = { ...s, state: '80' };
  window.__states = S; el.hass = window.__mkHass(S); }"""
TIEF = """(sel) => { const g = (r) => { const x = r.querySelector(sel); if (x) return x; for (const e of r.querySelectorAll('*')) if (e.shadowRoot) { const y = g(e.shadowRoot); if (y) return y; } return null; }; return g(el.shadowRoot); }"""


def _statisch(route):
    n = route.request.url.split("/fenster_heizung_static/", 1)[1].split("?")[0]
    f = FE / n
    route.fulfill(path=str(f)) if f.exists() else route.fulfill(status=404, body="")


def _haus(b, geraet, hell=False):
    ctx, pg, fehler = U.neue_seite(b, geraet)
    pg.route("**/fenster_heizung_static/**", _statisch)   # Logo und Bilder wie im echten Betrieb
    M.einrichten(pg)
    pg.evaluate("() => swMethodenSync()")
    pg.evaluate(GLAETTEN)
    if hell:
        pg.evaluate(B.HELL)
    pg.evaluate("() => { const g = (r) => { r.querySelectorAll('img').forEach((i) => { const s = i.src; i.src = ''; i.src = s; }); r.querySelectorAll('*').forEach((e) => e.shadowRoot && g(e.shadowRoot)); }; g(el.shadowRoot); }")
    pg.wait_for_timeout(600)
    return ctx, pg, fehler


def _foto(pg, name, warte=700):
    pg.wait_for_timeout(warte)
    pg.screenshot(path=str(AUS / f"{name}.jpg"), type="jpeg", quality=86)


def main():
    AUS.mkdir(exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        ctx, pg, f = _haus(b, "imac")
        U.zeige(pg, "st"); _foto(pg, "heute_desktop")
        pg.evaluate(f"() => ({TIEF})('sw-suche').auf('Wetter')"); _foto(pg, "suche", 500)
        pg.evaluate(f"() => ({TIEF})('sw-suche').zu()")
        pg.evaluate(f"() => {{ const k = ({TIEF})('sw-kopf'); k.offen = 'glocke'; k.requestUpdate(); }}"); _foto(pg, "glocke", 500)
        pg.evaluate(f"() => {{ const k = ({TIEF})('sw-kopf'); k.offen = 'profil'; k.requestUpdate(); }}"); _foto(pg, "profil", 500)
        pg.evaluate(f"() => {{ const k = ({TIEF})('sw-kopf'); k.offen = ''; k.requestUpdate(); }}")
        U.zeige(pg, "fh"); _foto(pg, "modulseite")
        U.zeige(pg, "en"); _foto(pg, "energie")
        for m, n in (("ra", "raeume"), ("pn", "plan"), ("be", "bericht")):
            U.zeige(pg, m); _foto(pg, n, 1200)
        pg.evaluate("() => el._raGo('bad')"); _foto(pg, "raum", 1200)
        pg.evaluate("() => { el._ra.raum = ''; }")
        U.zeige(pg, "en"); pg.wait_for_timeout(500)
        pg.evaluate(f"() => {{ const ms = ({TIEF})('sw-modulseite[einstellungen]'); ms.dispatchEvent(new CustomEvent('sw-einstellungen', {{ bubbles: true, composed: true }})); }}"); _foto(pg, "blatt_energie", 900)
        pg.evaluate("() => { el._modal = null; el._renderModal(); }")
        pg.evaluate("""() => { el._wzOpen(); const d = el._modal.draft; d.pvon = true; el._modal.step = 5; el._renderModal(); }"""); _foto(pg, "assistent", 900)
        ctx.close()
        ctx, pg, f = _haus(b, "imac", hell=True); U.zeige(pg, "st"); _foto(pg, "heute_hell"); ctx.close()
        ctx, pg, f = _haus(b, "iphone"); U.zeige(pg, "st"); _foto(pg, "heute_handy"); U.zeige(pg, "fh"); _foto(pg, "modulseite_handy"); U.zeige(pg, "pn"); _foto(pg, "plan_handy")
        U.zeige(pg, "st"); pg.locator(".n2nav [data-k=mehr]").click(); _foto(pg, "mehr_handy"); ctx.close()
        ctx, pg, f = _haus(b, "fire"); pg.evaluate("() => { el._tmModeSet('on'); el._render(); }"); _foto(pg, "tablet", 1800)
        pg.evaluate("() => { el._tmSleep = true; el._render(); }"); _foto(pg, "tablet_ruhe", 900); ctx.close()
        b.close()
    print("Bilder:", ", ".join(sorted(x.stem for x in AUS.glob("*.jpg"))))


if __name__ == "__main__":
    main()
