  /* ================= Modul 0 · v0.15 E1: Baukasten in neuer Optik =================
     Gleiche ruhige Gestaltung wie der Plan: dunkle Flächen ohne harte Rahmen, Akzent Türkis, Plan-Check als Ampel, Titel „Baukasten“ in der Kopfleiste,
     Drehung in Schritten und „Abstand zur Wand“ bei Gegenständen. Schalter „Wie bisher“ (Einstellungen → Optik) zeigt den früheren Baukasten. */
  _grNeoCss() {
    return `<style>.grneo{gap:12px}
      .grneo .grtop{border:0;border-radius:18px;padding:10px 12px;background:color-mix(in srgb,var(--primary-text-color) 5%,var(--card,#111a2b));box-shadow:0 6px 22px #0000002e;gap:8px}
      .grneo .grtop::before{content:"Baukasten";font-weight:800;font-size:.95rem;letter-spacing:.02em;margin:0 8px 0 4px;color:var(--teal,#2dd4bf)}
      .grneo .grb{border-color:transparent;background:color-mix(in srgb,var(--primary-text-color) 7%,transparent)}.grneo .grb:hover:not(:disabled){background:color-mix(in srgb,var(--primary-text-color) 13%,transparent)}
      .grneo .grb.on{background:color-mix(in srgb,var(--teal,#2dd4bf) 18%,transparent)}.grneo .grb.pri{background:var(--teal,#2dd4bf);box-shadow:0 2px 10px #2dd4bf40}
      .grneo .grb.warn{background:#fbbf2420}.grlamp{width:10px;height:10px;border-radius:50%;display:inline-block;background:#34d399;box-shadow:0 0 0 3px #34d39928}.grlamp.a{background:#fbbf24;box-shadow:0 0 0 3px #fbbf2428}.grlamp.r{background:#f87171;box-shadow:0 0 0 3px #f8717128}
      .grneo .grrail{border:0;border-radius:18px;background:color-mix(in srgb,var(--primary-text-color) 5%,var(--card,#111a2b));padding:8px 5px;gap:3px}.grneo .grrail i{background:color-mix(in srgb,var(--primary-text-color) 12%,transparent)}
      .grneo .grtl{border-radius:12px;padding:7px 2px}.grneo .grtl:hover{background:color-mix(in srgb,var(--primary-text-color) 8%,transparent)}.grneo .grtl.on{box-shadow:none;background:color-mix(in srgb,var(--teal,#2dd4bf) 22%,transparent)}
      .grneo .grcv .sfpl.edit{border:0;border-radius:18px;box-shadow:0 8px 28px #00000038,inset 0 0 0 1px color-mix(in srgb,var(--primary-text-color) 8%,transparent)}
      .grneo .grpsec{border:0;border-radius:18px;background:color-mix(in srgb,var(--primary-text-color) 5%,var(--card,#111a2b))}
      .grneo .grtray{border-radius:16px;border-color:color-mix(in srgb,var(--teal,#2dd4bf) 40%,transparent)}.grneo .grchip{border-color:transparent;background:color-mix(in srgb,var(--primary-text-color) 8%,transparent)}
      .grneo .grseg button{border-color:transparent;background:color-mix(in srgb,var(--primary-text-color) 7%,transparent)}.grneo .grseg button.on{background:color-mix(in srgb,var(--teal,#2dd4bf) 20%,transparent)}
      /* Tablet/Desktop quer: der Baukasten füllt den ganzen Bildschirm, nichts muss gescrollt werden */
      .grfs{position:fixed;inset:0;z-index:30;box-sizing:border-box;padding:max(10px,env(safe-area-inset-top)) 12px 10px;background:var(--primary-background-color,#0f141c);display:flex;flex-direction:column;gap:8px;overflow:hidden}
      .grfs .grtop{flex:none;padding:6px 10px}.grfs .grb{padding:8px 12px}
      .grfs .grbody{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:10px;align-items:stretch}
      .grfs .grrail{position:static;top:auto;display:flex;flex-direction:column;min-height:0;overflow-y:auto;scrollbar-width:none;padding:4px 3px;gap:0}
      .grfs .grrail .grtl{flex:1 1 0;min-height:38px;max-height:64px;padding:2px 1px;justify-content:center;font-size:.56rem}.grfs .grrail .grtl svg{width:21px;height:21px}.grfs .grrail i{flex:none;margin:2px 6px}
      .grfs .grcv{display:flex;flex-direction:column;min-height:0;min-width:0;gap:6px}
      .grfs .grcv .sfpl.edit{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}.grfs .grcv svg.sfpe{width:100%;height:100%;max-height:100%}
      .grfs .grhint{margin:0}.grfs .grtray{margin:0;padding:6px 10px}
      .grfs .grprops{position:static;top:auto;min-height:0;min-width:0;display:flex;flex-direction:column;gap:8px;overflow:hidden}
      .grfs .grrt{flex:none;display:flex;gap:6px}.grfs .grrt button{flex:1;border:0;border-radius:12px;padding:9px 6px;background:color-mix(in srgb,var(--primary-text-color) 7%,transparent);color:inherit;font:inherit;font-size:.82rem;cursor:pointer;white-space:nowrap}.grfs .grrt button.on{background:var(--teal,#2dd4bf);color:#042f2e;font-weight:650}
      .grfs .grrt2{flex-wrap:wrap;gap:5px;margin-bottom:8px}.grfs .grrt2 button{flex:none;padding:6px 11px;font-size:.78rem}
      .grfs .grrtb{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:8px;scrollbar-width:thin}.grfs .grrtb .grpsec{margin:0}.grfs .grfit{flex:none;display:flex;flex-direction:column;gap:8px;transform-origin:top left}
      .grfs .grkl{display:grid;grid-template-columns:1fr 1fr;max-height:none;overflow:visible;gap:7px}.grfs .grkth{height:42px}.grfs .grkt .grkb{padding:6px 7px 5px}.grfs .grkt .grkb b{margin-top:3px;font-size:.78rem}
      .grfs .grkcs{flex-wrap:wrap;overflow:visible;gap:5px}.grfs .grkcs button{padding:5px 10px;font-size:.78rem}.grfs .grkq{padding:7px 10px}
      .grfs .sfpl.edit{position:relative;padding-left:74px;box-sizing:border-box}
      .grdock{position:absolute;left:10px;top:50%;transform:translateY(-50%);z-index:3;display:flex;flex-direction:column;gap:2px;padding:6px;border-radius:18px;background:color-mix(in srgb,var(--card,#111a2b) 88%,transparent);backdrop-filter:blur(8px);box-shadow:0 8px 26px #0000005c,inset 0 0 0 1px color-mix(in srgb,var(--primary-text-color) 9%,transparent)}
      .grdock i{height:1px;margin:3px 6px;background:color-mix(in srgb,var(--primary-text-color) 14%,transparent)}
      .grdb{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;width:50px;height:46px;border:0;border-radius:13px;background:none;color:var(--mut);font:inherit;font-size:.56rem;cursor:pointer;padding:0}.grdb svg{width:22px;height:22px}.grdb:hover{background:color-mix(in srgb,var(--primary-text-color) 9%,transparent)}.grdb.on{background:color-mix(in srgb,var(--teal,#2dd4bf) 24%,transparent);color:var(--teal,#2dd4bf)}
      .grdb .grdc{position:absolute;right:4px;bottom:5px;width:0;height:0;margin:0;background:none;border-left:4px solid transparent;border-bottom:4px solid currentColor;opacity:.7}
      .grdg{position:relative}.grfly{position:absolute;left:calc(100% + 10px);top:0;z-index:4;display:flex;flex-direction:column;gap:2px;padding:6px;min-width:150px;border-radius:14px;background:var(--card,#111a2b);box-shadow:0 10px 30px #0000007a,inset 0 0 0 1px color-mix(in srgb,var(--primary-text-color) 10%,transparent)}
      .grfly button{display:flex;align-items:center;gap:10px;border:0;border-radius:10px;background:none;color:inherit;font:inherit;font-size:.88rem;padding:8px 10px;cursor:pointer;text-align:left}.grfly button svg{width:22px;height:22px;flex:none}.grfly button:hover{background:color-mix(in srgb,var(--primary-text-color) 9%,transparent)}.grfly button.on{background:color-mix(in srgb,var(--teal,#2dd4bf) 22%,transparent);color:var(--teal,#2dd4bf)}
      .grkpg{display:flex;align-items:center;justify-content:center;gap:14px;margin-top:8px}.grkpg button{border:0;border-radius:12px;background:color-mix(in srgb,var(--primary-text-color) 9%,transparent);color:inherit;font:inherit;font-size:1.3rem;min-width:64px;min-height:40px;cursor:pointer}.grkpg button:disabled{opacity:.35}.grkpl{min-width:54px;text-align:center;color:var(--mut)}
      .grgap{display:flex;gap:8px;align-items:center;color:var(--mut);font-size:.8rem;margin:2px 0 8px}.grgap b{color:var(--primary-text-color)}</style>`;
  }
  /* Farbe je Gegenstand (Füllung, Linie) nach Art – Möbel haben Holz, Stoff und Porzellan, Außen-Teile Grün und Wasser. null = bisherige Darstellung */
  /* Eigene Farbe je Gegenstand (Feld fc 1–8): [Füllung, Linie] */
  _grFc() { return [["#3d5f91", "#a9c3ec"], ["#2f6b41", "#8ed09f"], ["#8a3b3b", "#e6a3a3"], ["#b7791f", "#f3d08a"], ["#6e5538", "#c19a66"], ["#5d4a72", "#b39ad0"], ["#c6cfdb", "#6b7a90"], ["#2b3445", "#9aa7bb"]]; }
  /* Material je Gegenstand (Feld mt 1–6): Namen und dezente Oberfläche über der Zeichnung */
  _grMats() { return ["Holz", "Stoff", "Metall", "Glas", "Stein/Fliese", "Leder"]; }
  _grMatSvg(mt, x, y, w, h) {
    if (!(mt >= 1 && mt <= 6) || w < 8 || h < 8) return "";
    const ln = (d, c, sw, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-opacity="${o}" stroke-linecap="round"/>`, n = (a, b) => Math.max(a, Math.min(b, Math.floor(Math.max(w, h) / 12)));
    let d = "";
    if (mt === 1) { for (let j = 1; j < Math.min(7, Math.floor(h / 8) + 1); j++) d += `M${x + 3} ${y + (h * j) / 7}q${w / 4} -2 ${w / 2} 0t${w / 2 - 6} 0`; return ln(d, "#d2a56b", 0.8, 0.55); }
    if (mt === 2) { for (let j = 1; j < n(2, 9); j++) d += `M${x + (w * j) / n(2, 9)} ${y + 2}l-4 ${h - 4}`; return ln(d, "#b39ad0", 0.8, 0.5); }
    if (mt === 3) { return ln(`M${x + 3} ${y + h - 3}L${x + w - 3} ${y + 3}M${x + 3 + w * 0.25} ${y + h - 3}L${x + w - 3} ${y + 3 + h * 0.25}`, "#e2e8f0", 1.4, 0.55); }
    if (mt === 4) { return `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" fill="#8cc6ec" fill-opacity=".18" stroke="none"/>` + ln(`M${x + w * 0.2} ${y + h - 3}L${x + w * 0.5} ${y + 3}M${x + w * 0.32} ${y + h - 3}L${x + w * 0.62} ${y + 3}`, "#e2f2fc", 1.6, 0.7); }
    if (mt === 5) { const c = Math.max(2, Math.min(8, Math.floor(w / 18))), r = Math.max(2, Math.min(8, Math.floor(h / 18))); for (let j = 1; j < c; j++) d += `M${x + (w * j) / c} ${y}V${y + h}`; for (let j = 1; j < r; j++) d += `M${x} ${y + (h * j) / r}H${x + w}`; return ln(d, "#c9c1ae", 0.7, 0.55); }
    for (let a = 1; a < Math.min(6, Math.floor(w / 14) + 1); a++) for (let b = 1; b < Math.min(5, Math.floor(h / 14) + 1); b++) d += `M${x + (w * a) / 6} ${y + (h * b) / 5}h.1`;
    return ln(d, "#c19a66", 2.2, 0.6);
  }
  _grTint(id, hell, fc) {
    if (fc >= 1 && fc <= 8) return this._grFc()[fc - 1];
    const k = String(id || ""); if (!k || hell || (this._grLookNew && !this._grLookNew())) return null;
    const R = [[/herd|kuehl|gefrier|spuelmaschine|waschmaschine|trockner|kochinsel|kuechen/, ["#c6cfdb", "#6b7a90"]], [/bett|stockbett|kinderbett/, ["#3d5f91", "#a9c3ec"]], [/sofa|sessel|hollywood|hocker|stuhl|bank/, ["#4b5f7c", "#a3b6d4"]], [/tisch|theke|schreib|nachttisch|tischtennis/, ["#8a6238", "#d2a56b"]],
      [/schrank|regal|kommode|garderobe|buecher|schuhschrank/, ["#6e5538", "#c19a66"]], [/wanne|waschtisch|spuele|wc|dusche|bidet|toilette/, ["#8cc6ec", "#e2f2fc"]],
      [/teppich/, ["#5d4a72", "#b39ad0"]],
      [/pool|brunnen|teich|regentonne/, ["#2a7fbf", "#a5d5f5"]], [/baum|hecke|kraeuter|beet|rasen|pflanze|kuebel|strauch|wiese/, ["#2f6b41", "#8ed09f"]],
      [/pergola|terrasse|kies|pflaster|steinmauer|zaun|carport|garage|schuppen|huette|briefkasten/, ["#6b6558", "#c9c1ae"]]];
    const m = R.find((r) => r[0].test(k)); if (!m) return null;
    return hell ? null : m[1];   /* helle Stile (Hell, Karte) behalten die bisherige Darstellung */
  }
  /* Drehung in Schritten + Abstand zur nächsten Wand */
  _grNeoRot0(sel) {
    if (!this._grLookNew || !this._grLookNew() || !sel) return "";
    const r = ((Math.round(sel.r || 0) % 360) + 360) % 360, gap = this._grWallGap(sel);
    return `<div class="sffld" style="margin:6px 0"><label>Drehung</label><div class="grseg">${[0, 90, 180, 270].map((d) => `<button class="${r === d ? "on" : ""}" data-act="grxorots" data-v="${d}">${d}°</button>`).join("")}${r % 90 ? `<button class="on" disabled>${r}°</button>` : ""}</div></div>${sel.t === "o" ? `<div class="sffld" style="margin:6px 0"><label>Farbe</label><div class="grseg"><button class="${sel.fc ? "" : "on"}" data-act="grxfc" data-v="0">Auto</button>${this._grFc().map((c, n) => `<button class="${sel.fc === n + 1 ? "on" : ""}" data-act="grxfc" data-v="${n + 1}" aria-label="Farbe ${n + 1}" style="min-width:34px;background:${c[0]};box-shadow:inset 0 0 0 2px ${c[1]}"> </button>`).join("")}</div></div><div class="sffld" style="margin:6px 0"><label>Material</label><div class="grseg"><button class="${sel.mt ? "" : "on"}" data-act="grxmt" data-v="0">Auto</button>${this._grMats().map((m, n) => `<button class="${sel.mt === n + 1 ? "on" : ""}" data-act="grxmt" data-v="${n + 1}">${m}</button>`).join("")}</div></div>${this._grGdBox ? this._grGdBox(sel) : ""}` : ""}${gap != null ? `<div class="grgap">${ic("ruler", 14)}<span>Abstand zur nächsten Wand: <b>${gap} cm</b></span></div>` : ""}`;
  }
  /* kürzester Abstand (cm) vom Rahmen eines Gegenstands zu einer Wand derselben Etage; null ohne Wände */
  _grWallGap(sel) {
    const ed = this._sfEd; if (!ed || !sel || !sel.w) return null;
    const sc = this._sfScale(), W = ed.plan.items.filter((i) => i.t === "w" && i.fl === sel.fl && [i.x, i.y, i.x2, i.y2].every(Number.isFinite)); if (!W.length) return null;
    const x0 = sel.x, y0 = sel.y, x1 = sel.x + sel.w, y1 = sel.y + (sel.h || 0);
    const dRP = (px, py) => Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(y0 - py, 0, py - y1));   /* Punkt → Rechteck */
    const dPS = (px, py, a, b, c, d) => { const dx = c - a, dy = d - b, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((px - a) * dx + (py - b) * dy) / L)) : 0; return Math.hypot(px - (a + t * dx), py - (b + t * dy)); };
    let best = Infinity;
    W.forEach((w) => {
      let d = Math.min(dRP(w.x, w.y), dRP(w.x2, w.y2), dPS(x0, y0, w.x, w.y, w.x2, w.y2), dPS(x1, y0, w.x, w.y, w.x2, w.y2), dPS(x0, y1, w.x, w.y, w.x2, w.y2), dPS(x1, y1, w.x, w.y, w.x2, w.y2));
      const mx = (w.x + w.x2) / 2, my = (w.y + w.y2) / 2; if (mx >= x0 && mx <= x1 && my >= y0 && my <= y1) d = 0;
      best = Math.min(best, d);
    });
    return Number.isFinite(best) ? Math.round((best / sc) * 100) : null;
  }
