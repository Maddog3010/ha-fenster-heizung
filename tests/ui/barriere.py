"""Prüfungen für Barrierefreiheit (next2 N6.3): helles Thema wie in Home Assistant, Kontrast, Tastatur, Status nicht nur über Farbe.

HELL     – setzt die Farben des hellen Standard-Themes von Home Assistant und darkMode: false
PRUEF    – sucht im Panel (inkl. Shadow-DOM) Texte und Eingabefelder unter 4,5 : 1 (große Schrift 3 : 1),
           Klickflächen ohne Tastatur-Zugang und farbige Punkte ohne Beschriftung.
           Ausgenommen: Text auf Bildern/Verläufen (nur von Hand prüfbar) und inaktive Elemente (WCAG 1.4.3).
"""
HELL = """() => { const r = document.body.style;
  for (const [k, v] of Object.entries({'--primary-background-color':'#fafafa','--secondary-background-color':'#e5e5e5','--card-background-color':'#ffffff',
    '--primary-text-color':'#212121','--secondary-text-color':'#727272','--divider-color':'rgba(0,0,0,.12)','--primary-color':'#03a9f4','--ha-card-background':'#ffffff'})) r.setProperty(k, v);
  const h = window.__mkHass(window.__states); h.themes = { darkMode: false }; el.hass = h; el._render(); }"""

PRUEF = r"""(cfg) => {
  const out = { kontrast: [], fokuslos: [], klicklos: [], nurFarbe: [], unsicher: 0, texte: 0 };
  const lum = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);
    const a = p.length > 3 ? p[3] : 1; const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
    return { L: .2126 * f(p[0]) + .7152 * f(p[1]) + .0722 * f(p[2]), a, rgb: p.slice(0, 3) }; };
  const mix = (top, bot) => top.rgb.map((v, i) => v * top.a + bot[i] * (1 - top.a));
  const L = (rgb) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(rgb[0]) + .7152 * f(rgb[1]) + .0722 * f(rgb[2]); };
  const sel = (e) => { let s = e.tagName.toLowerCase(); if (e.classList && e.classList.length) s += "." + [...e.classList].slice(0, 2).join("."); const p = e.parentElement || (e.getRootNode() && e.getRootNode().host);
    let ps = p ? p.tagName.toLowerCase() + (p.classList && p.classList.length ? "." + [...p.classList][0] : "") : ""; return ps + " > " + s; };
  const hinter = (e) => { let x = e, img = false; const schicht = [];
    while (x) { if (x.nodeType === 1) { const cs = getComputedStyle(x); if (cs.backgroundImage && cs.backgroundImage !== "none") img = true;
        const b = lum(cs.backgroundColor); if (b && b.a > 0) { schicht.push(b); if (b.a >= .99) break; } }
      x = x.parentElement || (x.getRootNode && x.getRootNode().host) || null; }
    let rgb = cfg.seite; for (let i = schicht.length - 1; i >= 0; i--) rgb = mix(schicht[i], rgb); return { rgb, img }; };
  const alle = []; const geh = (root) => { for (const e of root.querySelectorAll("*")) { alle.push(e); if (e.shadowRoot) geh(e.shadowRoot); } };
  geh(el.shadowRoot);
  for (const e of alle) {
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight * 3) continue;
    const cs = getComputedStyle(e); if (cs.visibility === "hidden" || +cs.opacity === 0 || cs.display === "none") continue;
    const txt = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(""); 
    if (txt && txt.length > 0 && !e.closest("svg")) {
      out.texte++;
      const f = lum(cs.color); if (!f) continue; const h = hinter(e); if (h.img || e.closest('.sthero')) { out.unsicher++; continue; }
      let op = 1, x = e; while (x && x.nodeType === 1) { op *= +getComputedStyle(x).opacity; x = x.parentElement; }
      const fg = mix({ ...f, a: f.a * op }, h.rgb); const l1 = L(fg), l2 = L(h.rgb); const k = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
      const gross = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700); const min = gross ? 3 : 4.5;
      if (k < min && !e.closest('[disabled],.off,.aus,.dis,[aria-disabled=true]')) out.kontrast.push({ s: sel(e), k: Math.round(k * 100) / 100, t: txt.slice(0, 30), fg: cs.color, bg: 'rgb(' + h.rgb.map(Math.round).join(',') + ')', op: Math.round(op * 100) / 100, aus: !!e.closest('[disabled],.off,.aus,.dis,[aria-disabled=true]') });
    }
    if (e.matches("input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),select,textarea") && !e.disabled) {
      const f = lum(cs.color), h = hinter(e); if (f && !h.img) { const fg = mix(f, h.rgb); const l1 = L(fg), l2 = L(h.rgb); const k = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
        if (k < 4.5) out.kontrast.push({ s: sel(e) + "[Feld]", k: Math.round(k * 100) / 100, t: e.value || e.placeholder || "", fg: cs.color, bg: "rgb(" + h.rgb.map(Math.round).join(",") + ")", op: 1, aus: false }); } }
    const klick = e.hasAttribute("data-act") || e.hasAttribute("onclick");
    const fokusbar = e.matches("button,a[href],input,select,textarea,summary,[tabindex]:not([tabindex='-1'])");
    const innen = e.shadowRoot && e.shadowRoot.querySelector("button,a[href],input,select,sw-knopf,[tabindex]:not([tabindex='-1'])");
    if (klick && !fokusbar && !innen && !e.closest("button,a")) out.klicklos.push(sel(e));
    // Status nur über Farbe: kleiner farbiger Punkt ohne Text, ohne Beschriftung
    if (r.width <= 14 && r.height <= 14 && r.width >= 5 && !e.textContent.trim() && !e.querySelector("svg") && e.tagName !== "svg" && cs.borderRadius && parseFloat(cs.borderRadius) >= r.width / 2 - 1) {
      const b = lum(cs.backgroundColor); const lab = e.getAttribute("aria-label") || e.getAttribute("title") || (e.parentElement && (e.parentElement.getAttribute("aria-label") || e.parentElement.getAttribute("title")));
      let zier = false; if (e.getAttribute("aria-hidden") === "true") { let x = e.parentElement; for (let i = 0; i < 3 && x; i++, x = x.parentElement) if (x.textContent.trim().length > 1) { zier = true; break; } }
      if (b && b.a > .5 && !lab && !zier) out.nurFarbe.push(sel(e));
    }
  }
  return out; }"""

SEITEN = [("Start", None), ("Fenster & Heizung", "fh"), ("Energie", "en"), ("Geräte", "gs"), ("E-Auto", "ev"), ("Hausfluss", "ef"), ("Räume", "ra"),
          ("Solar", "sp"), ("Wetter", "wx"), ("Warmwasser", "ww"), ("Sicherheit", "sf"), ("Einstellungen", "ST")]

