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
INIT = """(() => { window.__called = new Set(); const wrap = (P) => { for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k);
  if (k === 'constructor' || typeof d.value !== 'function') continue; const f = d.value;
  Object.defineProperty(P, k, {...d, value: function (...a) { window.__called.add(k); return f.apply(this, a); }}); } };
  const orig = customElements.define.bind(customElements);
  customElements.define = (n, c, o) => { if (n === 'fenster-heizung-panel') wrap(c.prototype); return orig(n, c, o); }; })();"""


def main() -> None:
    names: set[str] = set()
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        for g, tablet in (("imac", False), ("iphone", False), ("ipad", False), ("ipad", True)):
            ctx, pg, _ = U.neue_seite(b, g, init=INIT)
            if tablet:
                pg.evaluate("() => { el._tmModeSet('on'); el._render(); }")
                pg.wait_for_timeout(1500)
            pg.evaluate("() => { el._render(); }"); pg.wait_for_timeout(600)
            names |= set(pg.evaluate("() => [...window.__called]"))
            ctx.close()
        b.close()
    AUS.write_text(json.dumps(sorted(names), ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    print(f"{len(names)} Kern-Methoden nach {AUS.name} geschrieben")


if __name__ == "__main__":
    main()
