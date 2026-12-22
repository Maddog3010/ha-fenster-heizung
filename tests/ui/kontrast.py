"""Kontrast aller sichtbaren Texte messen (N13a): Farbe des Textes gegen die übereinanderliegenden Flächen, Zimmer als mittlere Farbe.

Halbdurchsichtige Flächen werden verrechnet, Verläufe mit dem Mittel ihrer Farben. Texte auf Bildern bleiben außen vor.
"""
JS = r"""([hell, min]) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true }), C = {};
  const rgba = (f) => { if (C[f]) return C[f]; cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = f; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return C[f] = [d[0], d[1], d[2], d[3] / 255]; };
  const ueber = (o, u) => [0, 1, 2].map((i) => o[i] * o[3] + u[i] * (1 - o[3])), F = /(rgba?\([^)]*\)|color\([^)]*\)|#[0-9a-f]{3,8})/gi;
  const eltern = (e) => e.assignedSlot || e.parentElement || (e.getRootNode().host || null);
  const grund = hell ? [221, 211, 199] : [52, 44, 44];
  const flaeche = (e) => { const L = []; for (let n = e; n; n = eltern(n)) { const s = getComputedStyle(n); if (/url\(/.test(s.backgroundImage)) return null;
      const g = s.backgroundImage.match(F); if (g && g.length) { const G = g.map(rgba); L.push([0, 1, 2, 3].map((i) => G.reduce((a, x) => a + x[i], 0) / G.length)); }
      const b = rgba(s.backgroundColor); if (b[3]) L.push(b); if (n === el) break; if (b[3] > .98) break; }
    let r = grund; L.reverse().forEach((x) => { r = ueber(x, r); }); return r; };
  const lum = (c) => { const a = c.map((x) => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; };
  const out = {};
  const geh = (r) => { r.querySelectorAll('*').forEach((e) => { if (e.shadowRoot) geh(e.shadowRoot); if (e.closest('svg,[disabled],[aria-disabled=true],.rk2top,.rk2art')) return;
      const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim(); if (!t || !/[\wäöü]/i.test(t)) return;
      const R = e.getBoundingClientRect(), s = getComputedStyle(e); if (R.width < 2 || R.height < 2 || s.visibility === 'hidden') return;
      let op = 1; for (let n = e; n; n = eltern(n)) op *= +getComputedStyle(n).opacity; if (op < .6) return;
      const b = flaeche(e); if (!b) return; const c = rgba(s.color), v = ueber([c[0], c[1], c[2], c[3] * op], b), l1 = lum(v), l2 = lum(b), k = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
      const gross = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700); if (k >= (gross ? 3 : min)) return;
      const key = s.color + ' auf ' + b.map(Math.round).join(',') + ' ' + e.localName + '.' + String(e.className.baseVal ?? e.className).slice(0, 26); (out[key] = out[key] || { k: +k.toFixed(2), n: 0, t: t.slice(0, 26) }).n++; }); };
  geh(el.shadowRoot); return Object.entries(out).map(([x, v]) => ({ x, ...v })).sort((a, b) => a.k - b.k);
}"""


def messen(pg, hell: bool, mindestens: float = 4.5) -> list[dict]:
    return pg.evaluate(JS, [hell, mindestens])
