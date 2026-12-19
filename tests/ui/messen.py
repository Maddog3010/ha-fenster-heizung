#!/usr/bin/env python3
"""next2 N0.3: Messwerte der Oberfläche – Ausgangslage (Ist) und später Vergleich nach jeder Stufe.

    python3 tests/ui/messen.py            → schreibt docs/next2/MESSWERTE.md (Abschnitt für die aktuelle Version)

Gemessen in Chromium (Playwright), einmal normal und einmal mit 4-fach gedrosselter CPU (ähnlich Fire-Tablet):
- Größe von panel.js (roh, gepackt)
- Ladezeit: Skript einlesen + erstes Zeichnen des Panels
- Neuaufbau: 10 s lang 5 neue Werte pro Sekunde von einer Entität, die das Modul gar nicht nutzt
  → wie oft wird neu gezeichnet, wie viel Zeit kostet das, wie viele Elemente werden dabei neu erzeugt
"""
from __future__ import annotations

import datetime as dt
import gzip
import pathlib
import statistics
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import umgebung as U  # noqa: E402

ZIEL = U.ROOT / "docs" / "next2" / "MESSWERTE.md"

LADEN_JS = """async () => {
  const t0 = performance.now();
  const s = document.createElement('script'); s.textContent = window.__code; document.head.append(s);
  const t1 = performance.now();
  return [t1 - t0];
}"""

ZAEHLER_JS = """() => {
  window.__r = { n: 0, ms: 0, nodes: 0 };
  const orig = el._render.bind(el);
  el._render = function () { const t = performance.now(); const r = orig(); window.__r.ms += performance.now() - t; window.__r.n++; return r; };
  new MutationObserver((ms) => { for (const m of ms) window.__r.nodes += m.addedNodes.length; })
    .observe(el.shadowRoot, { childList: true, subtree: true });
}"""

WERTE_JS = """async ([n, ms]) => {
  for (let i = 0; i < n; i++) {
    const s = Object.assign({}, window.__states);
    s['sensor.unbeteiligt'] = { entity_id: 'sensor.unbeteiligt', state: String(i), attributes: {}, last_changed: '', last_updated: '' };
    el.hass = window.__mkHass(s);
    await new Promise((r) => setTimeout(r, ms));
  }
  return window.__r;
}"""


def laden(browser, drossel: int) -> float:
    """Zeit bis zum ersten fertigen Bild des Panels (Skript + Start + erstes Zeichnen), Mittel aus 5 Läufen."""
    code = U.PANEL.read_text(encoding="utf-8")
    zeiten = []
    for _ in range(5):
        ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        pg = ctx.new_page()
        pg.clock.set_fixed_time(U.ZEIT)
        pg.route("http://sw.test/**", lambda r: r.fulfill(content_type="text/html", body=U.HTML))
        pg.goto("http://sw.test/")
        if drossel > 1:
            cdp = ctx.new_cdp_session(pg)
            cdp.send("Emulation.setCPUThrottlingRate", {"rate": drossel})
        pg.evaluate("(c) => { window.__code = c; }", code)
        t_skript = pg.evaluate(LADEN_JS)[0]
        t0 = pg.evaluate("() => performance.now()")
        pg.evaluate(U.HASS_JS, [U.VERSION])
        pg.wait_for_function("() => el.shadowRoot && el.shadowRoot.querySelector('#main .bar')", timeout=60000)
        t1 = pg.evaluate("() => performance.now()")
        zeiten.append(t_skript + (t1 - t0))
        ctx.close()
    return statistics.median(zeiten)


def neuaufbau(browser, modul: str, drossel: int) -> dict:
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    if drossel > 1:
        ctx.new_cdp_session(pg).send("Emulation.setCPUThrottlingRate", {"rate": drossel})
    U.zeige(pg, modul)
    pg.evaluate(ZAEHLER_JS)
    r = pg.evaluate(WERTE_JS, [50, 200])   # 50 Werte im Abstand von 200 ms = 10 s, 5 pro Sekunde
    ctx.close()
    return r


def neuaufbau_next2(browser, drossel: int) -> dict:
    """Dasselbe mit einem Baustein der neuen Daten-Schicht (Testmodul Müllabfuhr, N1.5) neben dem alten Panel."""
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    if drossel > 1:
        ctx.new_cdp_session(pg).send("Emulation.setCPUThrottlingRate", {"rate": drossel})
    pg.evaluate("""() => { const w = document.createElement('sw-wurzel'); w.innerHTML = '<sw-test-muell></sw-test-muell>'; document.body.append(w);
      el._render = () => {}; }""")   # nur den neuen Baustein messen
    pg.wait_for_timeout(300)
    pg.evaluate("""() => { const m = document.querySelector('sw-test-muell'); window.__r = { n: 0, ms: 0, nodes: 0, start: m.aufbauten };
      new MutationObserver((ms) => { for (const x of ms) window.__r.nodes += x.addedNodes.length; }).observe(m.shadowRoot, { childList: true, subtree: true }); }""")
    r = pg.evaluate(WERTE_JS, [50, 200])
    r["n"] = pg.evaluate("() => document.querySelector('sw-test-muell').aufbauten") - r["start"]
    ctx.close()
    return r


def mb(n: int) -> str:
    return f"{n / 1e6:.2f} MB".replace(".", ",")


def de(x: float) -> str:
    return f"{x:,.0f}".replace(",", ".")


def main() -> None:
    roh = U.PANEL.read_bytes()
    zeilen = [f"## {U.VERSION} – gemessen am {dt.date.today():%d.%m.%Y}", "",
              f"- panel.js: **{mb(len(roh))}** roh, **{mb(len(gzip.compress(roh, 9)))}** gepackt", ""]
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        zeilen += ["| Messung | normale CPU | CPU ÷ 4 (≈ Tablet) |", "|---|---|---|"]
        l1, l4 = laden(b, 1), laden(b, 4)
        zeilen.append(f"| Laden bis zum ersten Bild (Median aus 5) | {de(l1)} ms | {de(l4)} ms |")
        for modul, name in (("st", "Start"), ("en", "Energie"), ("ef", "Hausfluss")):
            a, c = neuaufbau(b, modul, 1), neuaufbau(b, modul, 4)
            zeilen.append(f"| {name}: Neuaufbauten bei 50 fremden Werten (10 s) | {a['n']} × · {de(a['ms'])} ms Rechenzeit · {de(a['nodes'])} eingefügte Knoten | {c['n']} × · {de(c['ms'])} ms Rechenzeit |")
        a, c = neuaufbau_next2(b, 1), neuaufbau_next2(b, 4)
        zeilen.append(f"| next2-Testmodul Müllabfuhr (Daten-Schicht N1.5): Neuaufbauten bei 50 fremden Werten | {a['n']} × · {de(a['nodes'])} eingefügte Knoten | {c['n']} × |")
        b.close()
    zeilen += ["", "„Fremde Werte“: Eine Entität, die das Modul nicht nutzt, ändert sich 5-mal pro Sekunde – wie ein Sensor irgendwo im Haus.",
               "Ziel für next2 (N1.5 ff.): 0 Neuaufbauten bei fremden Werten; Laden der Startseite deutlich schneller (N6.1).", ""]
    alt = ZIEL.read_text(encoding="utf-8") if ZIEL.exists() else "# Messwerte next2\n\nVerlauf der Messungen mit tests/ui/messen.py, neueste oben.\n\n"
    kopf, _, rest = alt.partition("\n## ")
    neu = kopf.rstrip() + "\n\n" + "\n".join(zeilen) + ("\n## " + rest if rest else "")
    ZIEL.write_text(neu.rstrip() + "\n", encoding="utf-8")
    print("\n".join(zeilen))


if __name__ == "__main__":
    main()
