  /* Modul 10 Build 9: Zonen und Symbole des Gartenplans im Grundriss von Modul 0, nur zur Ansicht (verschoben wird im Gartenplan von Modul 10) */
  _gaPlanSvg(P, fl) {
    const f = (P.floors || []).find((x) => x.id === fl); if (!f || !f.ga) return "";
    if (!this._gaD && !this._gaBusyL && !this._gaOvTried) { this._gaOvTried = true; setTimeout(() => this._gaLoad(), 0); }
    const D = this._gaD; if (!D || D.off) return "";
    const zs = (D.zones || []).filter((z) => z.pos), syms = D.syms || []; if (!zs.length && !syms.length) return "";
    const sc = (P.scale > 0 ? P.scale : 40), fs = Math.max(10, sc * 0.38), pal = ["#4ade80", "#38bdf8", "#f472b6", "#a78bfa", "#fbbf24", "#2dd4bf"];
    const SC = { valve: ["V", "#fbbf24"], cistern: ["Z", "#38bdf8"], tap: ["H", "#2dd4bf"], sprinkler: ["R", "#4ade80"], soil: ["B", "#f472b6"] };
    let g = "";
    zs.forEach((z, i) => {
      const p = z.pos, S = this._gaZoneState(z), c = S.c || pal[i % pal.length], cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      g += `<g><title>${esc(z.name)} · ${esc(S.t)}</title><g${p.r ? ` transform="rotate(${p.r} ${cx} ${cy})"` : ""}><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${fs * 0.4}" fill="${c}" fill-opacity="${S.k === "run" ? 0.45 : 0.28}" stroke="${c}" stroke-width="${fs / 9}"${S.k === "run" ? "" : ` stroke-dasharray="${fs / 2} ${fs / 3}"`}/></g><text x="${cx}" y="${cy + fs * 0.3}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="#fff" stroke="#0b1118" stroke-width="${fs / 7}" paint-order="stroke">${esc(z.name)}</text></g>`;
    });
    syms.forEach((s) => {
      const [ch, c] = SC[s.k] || ["?", "#94a3b8"], v = this._gaSymVal(s), r = fs * 0.9;
      g += `<g><title>${esc(s.n || s.k)}${v.txt ? " · " + esc(v.txt) : ""}</title><circle cx="${s.x}" cy="${s.y}" r="${r}" fill="${c}" fill-opacity=".9" stroke="#0b1118" stroke-width="${fs / 10}"/><text x="${s.x}" y="${s.y + fs * 0.33}" text-anchor="middle" font-size="${fs * 0.95}" font-weight="800" fill="#0b1118">${ch}</text></g>`;
    });
    return `<g class="gagrz" pointer-events="none">${g}</g>`;
  }
