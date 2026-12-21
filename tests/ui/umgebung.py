"""next2 N0.3: Testumgebung für die Oberfläche im echten Browser (Playwright).

Lädt panel.js in eine leere Seite und gibt dem Panel ein nachgebautes `hass` – ohne Home Assistant.
Wird von den Bild-Tests (tests/test_ui_bilder.py) und der Messung (tests/ui/messen.py) genutzt.

- feste Uhrzeit (Sa 19.12.2026, 9:41), damit Begrüßung und Datum gleich bleiben
- Bewegung reduziert, Animationen beim Foto angehalten
- Browser: Chromium; WebKit (Safari-Technik), wenn installiert (`python3 -m playwright install webkit`)
"""
from __future__ import annotations

import json
import os
import pathlib
from typing import Any

ROOT = pathlib.Path(__file__).resolve().parents[2]
PANEL = ROOT / "custom_components" / "fenster_heizung" / "frontend" / "panel.js"
VERSION = json.loads((ROOT / "custom_components" / "fenster_heizung" / "manifest.json").read_text(encoding="utf-8"))["version"]
ZEIT = "2026-12-19T09:41:00+01:00"

GROESSEN = {
    "imac": {"width": 1280, "height": 800, "narrow": False},
    "ipad": {"width": 1024, "height": 768, "narrow": False},
    "iphone": {"width": 390, "height": 844, "narrow": True},
    "fire": {"width": 1280, "height": 800, "narrow": False},
}

HTML = ('<html><head><meta charset="utf-8"><style>body{margin:0;background:#141414;--primary-text-color:#e8eef7;'
        "--secondary-text-color:#93a4ba;--primary-background-color:#141414;--card-background-color:#1c1c1c;"
        "--divider-color:#2a3850;--primary-color:#2dd4bf;font-family:Roboto,Arial,sans-serif}</style></head><body></body></html>")

# Alle Module an, Sponsor Max aktiv: so sieht der Zugang zu next/next2 aus.
HASS_JS = """([ver]) => {
  const on = {}; ['ww','en','gs','lu','rb','wp','ev','wx','ga','sf','pl','bt','dt','wa','sp','ef','mu','gr','mk','li'].forEach(k => on[k] = true);
  const mods = { on, ev: {}, energy: { ent: {} }, gs: { devices: [], bat_cost: 0, bat_mode: 'auto', forecast: '', notify: [] } };   /* gs wie vom Backend (geraete_calc) */
  window.__ws = 0;
  const ws = async (m) => { window.__ws++; const t = m.type.replace('fenster_heizung/', '');
    if (t === 'get_state') return { layout: {}, plans: {}, presence: { mode: 'home' }, version: ver, modules: mods, wasser: { ww: {}, status: {} }, general: {} };
    if (t === 'get_modules') return { modules: mods, wasser: { ww: {}, status: {} } };
    if (t === 'spn_get') return { url: '', state: 'ok', active: true, tier: 'max', name: '', bis: '', prefs: { badge: true, grad: 'none', clock: 'standard', early: false }, saved_prefs: { badge: true }, manage: false };
    throw new Error('n/a'); };
  const st = (id, v, u) => ({ entity_id: id, state: String(v), attributes: { unit_of_measurement: u, friendly_name: id }, last_changed: '2026-12-19T08:00:00Z', last_updated: '2026-12-19T08:00:00Z' });
  const states = {}; for (let i = 0; i < 40; i++) states['sensor.test_' + i] = st('sensor.test_' + i, i, 'W');
  /* wie in Home Assistant: Benutzer und Register bleiben dasselbe Objekt, solange sie sich nicht ändern */
  const USER = { is_admin: true, id: 'u', name: 'T' }, LOCALE = { language: 'de' }, REG = { entities: {}, devices: {}, areas: {} }, THEMES = { darkMode: true };
  window.__mkHass = (s) => ({ callWS: ws, callService: async () => {}, user: USER, entities: REG.entities, devices: REG.devices, areas: REG.areas,
    states: s, services: { notify: {} }, language: 'de', locale: LOCALE, themes: THEMES,
    connection: { addEventListener() {}, subscribeEvents: async () => () => {}, subscribeMessage: async () => () => {} } });
  window.__states = states;
  const el = document.createElement('fenster-heizung-panel'); el.style.display = 'block'; document.body.append(el); window.el = el;
  el.hass = window.__mkHass(states);
}"""


def browser_typen(p: Any) -> list[tuple[str, Any]]:
    """Chromium immer; WebKit nur, wenn es installiert ist."""
    out = [("chromium", p.chromium)]
    try:
        b = p.webkit.launch()
        b.close()
        out.append(("webkit", p.webkit))
    except Exception:  # noqa: BLE001 – WebKit nicht installiert
        pass
    return out


def _lazy_datei(route: Any) -> None:
    name = route.request.url.rsplit("/", 1)[-1].split("?")[0]
    f = PANEL.parent / "lazy" / name
    if f.exists():
        route.fulfill(content_type="text/javascript", body=f.read_bytes())
    else:
        route.fulfill(status=404, body="")


# Abdeckungsmessung (nur Werkzeug, Umgebungsvariable SW_COVER=<Datei>): schreibt die Namen aller aufgerufenen Methoden der Oberfläche
COVER = os.environ.get("SW_COVER", "")
_COVER_JS = """(() => { const seen = new Set(); let neu = [];
  const flush = () => { if (neu.length) { const n = neu; neu = []; window.__swCov(n.join(',')); } };
  setInterval(flush, 150);
  const wrap = (P) => { for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k);
    if (k === 'constructor' || typeof d.value !== 'function' || d.value.__cov) continue; const f = d.value;
    const w = function (...a) { if (!seen.has(k)) { seen.add(k); neu.push(k); } return f.apply(this, a); }; w.__cov = 1;
    Object.defineProperty(P, k, {...d, value: w}); } };
  let C = null; const orig = customElements.define.bind(customElements);
  customElements.define = (n, c, o) => { if (n === 'fenster-heizung-panel') { C = c; wrap(c.prototype); } return orig(n, c, o); };
  window.addEventListener('sw-lazy', () => { if (C) wrap(C.prototype); }); })();"""


def _cover_schreiben(src: Any, namen: str) -> None:
    with open(COVER, "a", encoding="utf-8") as f:
        f.write(namen + "\n")


def neue_seite(browser: Any, groesse: str = "imac", scale: float = 1, init: str = ""):
    g = GROESSEN[groesse]
    ctx = browser.new_context(viewport={"width": g["width"], "height": g["height"]}, device_scale_factor=scale,
                              reduced_motion="reduce", locale="de-DE", timezone_id="Europe/Berlin")
    pg = ctx.new_page()
    if init:
        pg.add_init_script(init)
    if COVER:
        pg.expose_binding("__swCov", _cover_schreiben)
        pg.add_init_script(_COVER_JS)
    fehler: list[str] = []
    pg.on("pageerror", lambda e: fehler.append(str(e)[:300]))
    pg.clock.set_fixed_time(ZEIT)
    pg.route("http://sw.test/**", lambda r: r.fulfill(content_type="text/html", body=HTML))
    pg.route("http://sw.test/fenster_heizung_static/lazy/*", _lazy_datei)   # Nachladepakete (N6.1) wie im echten Betrieb ausliefern
    pg.goto("http://sw.test/")
    pg.add_script_tag(path=str(PANEL))
    pg.evaluate(HASS_JS, [VERSION])
    # N6.4a: warten, bis der Start fertig ist (statt fest 1,5 s), danach zwei Bildwechsel für Lit-Bausteine
    pg.wait_for_function("() => window.el && el._geladen === true", timeout=15000)
    pg.evaluate("() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30))))")
    pg.evaluate(f"() => {{ el._ver = {json.dumps(VERSION)}; el.narrow = {str(g['narrow']).lower()}; }}")
    if browser.browser_type.name == "webkit":
        # WebKit leitet synchrone Anfragen nicht über pg.route – das Methoden-Paket deshalb hier schon vollständig laden
        pg.evaluate("() => swMethoden()")
    return ctx, pg, fehler


def zeige(pg: Any, modul: str, extra: str = "") -> None:
    """Modul öffnen und neu zeichnen (Kopf-Szene inklusive)."""
    pg.evaluate(f"() => {{ el._stOpen = false; el._mrAllOpen = false; el._mrBell = false; el._mrMore = false; el._mdActiveSet({json.dumps(modul)}); {extra}; el._render(); el._kdApply && el._kdApply(el.shadowRoot); }}")
    pg.wait_for_timeout(900)
