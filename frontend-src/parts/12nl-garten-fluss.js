  /* ================= Modul 10 · Wasserfluss und Wetter auf der Karte (Build 42) ================= */
  /* Zeigt die Fließ-Ebene der Leitungen von laufenden Zonen. Der Server zeichnet sie unsichtbar mit data-z (Zone, „*“ = Hauptleitung). */
  _gaFlussZeigen(svg, g, sts) {
    const run = (g.zonen || []).filter((z, i) => sts[i] && this._gaKZinfo(z, sts[i]).s === "run");
    if (!run.length) return svg;
    const show = (id) => { svg = svg.split(`data-z="${esc(id)}" style="display:none"`).join(`data-z="${esc(id)}"`); };
    run.forEach((z) => show(z.id)); show("*");
    return svg;
  }
  /* Wetterlage der Karte aus der Wetterprüfung: leer, wenn aus oder keine Lage bekannt */
  _gaWxLage() {
    if (this._gaWxAus) return "";
    const c = String(((this._gaWx || {}).cond) || "");
    if (/lightning/.test(c)) return "gewitter";
    if (c === "pouring") return "starkregen";
    if (c === "rainy") return "regen";
    if (c === "snowy" || c === "snowy-rainy") return "schnee";
    if (c === "hail") return "hagel";
    if (c === "fog") return "nebel";
    if (c === "cloudy") return "bewoelkt";
    if (c === "partlycloudy") return "wolkig";
    return "";
  }
  /* Wetter als Ebene über der Szene: Regen, Schnee, Nebel, Wolkenschatten, Blitz. Alles nur Zeichnung, nichts davon steuert etwas. */
  _gaWxSvg(vb) {
    const k = this._gaWxLage(); if (!k || !vb) return "";
    const [vx, vy, vw, vh] = vb.split(" ").map(Number), rnd = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
    const fy = Math.round(vh * 0.55);
    let o = "";
    if (k === "regen" || k === "starkregen" || k === "gewitter" || k === "hagel") {
      const n = k === "starkregen" || k === "gewitter" ? 110 : 60, hag = k === "hagel";
      o += `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#44566b" fill-opacity="${k === "regen" ? ".14" : ".26"}"/><g class="gawx" style="--fy:${fy}px">`;
      for (let i = 0; i < n; i++) {
        const x = vx + rnd(i, 1) * vw, y = vy + rnd(i, 2) * fy, d = (-rnd(i, 3) * 1.1).toFixed(2), l = hag ? 3 : 14 + rnd(i, 4) * 8;
        o += `<line class="gawr" x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - l * 0.18).toFixed(0)}" y2="${(y + l).toFixed(0)}" stroke="${hag ? "#fff" : "#bfe3ff"}" stroke-width="${hag ? 3 : 2.4}" stroke-linecap="round" stroke-opacity=".9" style="animation-delay:${d}s"/>`;
      }
      o += "</g>";
      if (k === "gewitter") o += `<rect class="gawblitz" x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#fff"/>`;
    } else if (k === "schnee") {
      o += `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#dbeafe" fill-opacity=".16"/><g class="gawx" style="--fy:${fy}px">`;
      for (let i = 0; i < 70; i++) o += `<circle class="gaws" cx="${(vx + rnd(i, 1) * vw).toFixed(0)}" cy="${(vy + rnd(i, 2) * fy).toFixed(0)}" r="${(1.6 + rnd(i, 4) * 2).toFixed(1)}" fill="#fff" fill-opacity=".9" style="animation-delay:${(-rnd(i, 3) * 6).toFixed(2)}s"/>`;
      o += "</g>";
    } else if (k === "nebel") {
      o += `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#eef2f6" fill-opacity=".42"/>`;
    } else {
      const n = k === "bewoelkt" ? 6 : 3;
      o += `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#6b7a8a" fill-opacity="${k === "bewoelkt" ? ".12" : ".04"}"/><g class="gawc" style="--w:${Math.round(vw)}px">`;
      for (let i = 0; i < n; i++) o += `<ellipse class="gawk" cx="${(vx - vw * 0.3 + rnd(i, 1) * vw * 0.9).toFixed(0)}" cy="${(vy + vh * (0.15 + rnd(i, 2) * 0.7)).toFixed(0)}" rx="${(vw * (0.12 + rnd(i, 3) * 0.1)).toFixed(0)}" ry="${(vh * (0.06 + rnd(i, 4) * 0.05)).toFixed(0)}" fill="#2b3644" fill-opacity=".16" style="animation-delay:${(-rnd(i, 5) * 60).toFixed(1)}s"/>`;
      o += "</g>";
    }
    return `<g class="gawx-l" pointer-events="none" aria-hidden="true">${o}</g>`;
  }
