#!/usr/bin/env python3
"""Misst, welche Methoden der Oberfläche schon beim Start laufen, und schreibt sie nach frontend-src/kern-methoden.json.

Nur diese Methoden bleiben in panel.js (Kern). Alle anderen kommen in das Nachladepaket „methoden“ (siehe build.py).
Gemessen wird im Browser (Playwright) mit der nachgebauten Home-Assistant-Umgebung aus tests/ui: Startseite auf iMac,
iPad und iPhone sowie der Tablet-Modus. Aufruf:  python3 frontend-src/kern_messen.py
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / "tests")); sys.path.insert(0, str(ROOT.parent / "tests" / "ui"))
import umgebung as U  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

AUS = ROOT / "kern-methoden.json"
AUS_STILE = ROOT / "kern-stile.json"
AUS_SYMBOLE = ROOT / "kern-symbole.json"
# Stilregeln, die beim Start ein Element treffen (Zustände wie :hover zählen mit, damit Knöpfe gleich richtig aussehen)
STILE = r"""() => { const ss = el.shadowRoot.querySelector('style').sheet, out = [];
 const trifft = (sel) => sel.split(/,(?![^()]*\))/).some((s) => { s = s.replace(/::?(before|after|placeholder|-webkit-[\w-]+|-moz-[\w-]+|selection|hover|focus-visible|focus-within|focus|active|checked|disabled|enabled|first-child|last-child|first-of-type|last-of-type|empty|visited|link)(\([^)]*\))?/g, '').trim().replace(/([>+~])\s*(?=$|:)/, '$1 *');
   if (!s || /^(:host|:root|\*|html|body)/.test(s)) return true; try { return !!el.shadowRoot.querySelector(s); } catch (e) { return true; } });
 const walk = (rules, pre) => { for (const r of rules) {
   if (r.selectorText !== undefined) { if (trifft(r.selectorText)) out.push(pre ? pre + '{' + r.cssText + '}' : r.cssText); }
   else if (r.cssRules && r.conditionText !== undefined) walk(r.cssRules, r.cssText.slice(0, r.cssText.indexOf('{')).trim());
   else out.push(r.cssText); } };
 walk(ss.cssRules, ''); return out; }"""
INIT = """(() => { window.__swKeinVorladen = true; window.__called = new Set(); window.__gx = new Set(); const wrap = (P) => { for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k);
  if (k === 'constructor' || typeof d.value !== 'function') continue; const f = d.value;
  Object.defineProperty(P, k, {...d, value: function (...a) { if (!(globalThis.__swLazy || {}).methoden) { window.__called.add(k); if (k === '_gx' && a[0]) window.__gx.add(String(a[0])); } return f.apply(this, a); }}); } };
  const orig = customElements.define.bind(customElements);
  customElements.define = (n, c, o) => { if (n === 'fenster-heizung-panel') wrap(c.prototype); return orig(n, c, o); }; })();"""


def main() -> None:
    ungueltig: list[str] = []
    names: set[str] = set()
    symbole: set[str] = set()
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        for g, tablet in (("imac", False), ("iphone", False), ("ipad", False), ("ipad", True)):
            ctx, pg, _ = U.neue_seite(b, g, init=INIT)
            pg.wait_for_timeout(2000)   # Zeitgeber der ersten Sekunden (Uhr, Beobachter) mitzählen – das Paket kommt erst danach
            if tablet:
                pg.evaluate("() => { el._tmModeSet('on'); el._render(); }")
                pg.wait_for_timeout(1500)
            pg.evaluate("() => { el._render(); }"); pg.wait_for_timeout(600)
            names |= set(pg.evaluate("() => [...window.__called]"))
            symbole |= set(pg.evaluate("() => [...window.__gx]"))
            if not tablet and pg.evaluate("() => !!(globalThis.__swLazy || {}).methoden"):
                ungueltig.append(g)
            ctx.close()
        stile: list[str] = []
        for g in ("imac", "ipad", "iphone"):
            ctx, pg, _ = U.neue_seite(b, g)
            pg.evaluate("() => { swMethodenSync(); el._render(); }"); pg.wait_for_timeout(600)
            for r in pg.evaluate(STILE):
                if r not in stile:
                    stile.append(r)
            ctx.close()
        b.close()
    if ungueltig:
        # Die Messung endet beim Laden des Pakets – braucht der Start es, ist die Liste unvollständig. Häufige Ursache:
        # panel.js ist älter als manifest.json (die Testumgebung meldet dann „Neue Version“). Erst bauen, dann messen.
        sys.exit(f"Messung ungültig: Auf {', '.join(ungueltig)} hat der Start das Nachladepaket gebraucht. "
                 "Erst python3 frontend-src/build.py, dann noch einmal messen. Nichts geschrieben.")
    AUS.write_text(json.dumps(sorted(names), ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    AUS_SYMBOLE.write_text(json.dumps(sorted(symbole), ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    AUS_STILE.write_text(json.dumps(stile, ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    print(f"{len(names)} Kern-Methoden nach {AUS.name}, {len(stile)} Stilregeln, {len(symbole)} Start-Symbole geschrieben")


if __name__ == "__main__":
    main()
