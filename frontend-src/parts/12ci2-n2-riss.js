  /* ================= next2 N9d: Grundriss eines Raums =================
     Karte „Grundriss“ auf der Raum-Seite: der Raum von oben mit Wänden, Fenstern, Türen, Möbeln und jedem Gerät an seinem Platz, mit Zustand. Gezeichnet wird im
     Blatt „Grundriss zeichnen“ (Ecken, Wände und alles im Raum ziehen). Maße in cm, Regeln und Speichern: kern/riss_logic.py. Ohne Zeichnung entsteht ein Vorschlag
     aus Fläche, Fensterkontakten und Raumart. Größen im Bild rechnen in „u“: ein 310tel der längeren Seite. */
  static RS_M = { bett: ["Doppelbett", 180, 200], bett1: ["Einzelbett", 90, 200], sofa: ["Sofa", 220, 90], sessel: ["Sessel", 80, 80], tisch: ["Esstisch", 160, 90], couchtisch: ["Couchtisch", 100, 60], schreibtisch: ["Schreibtisch", 140, 70], schrank: ["Schrank", 200, 60], regal: ["Regal", 100, 35], kommode: ["Kommode", 120, 50], tvboard: ["TV-Board", 180, 45], kueche: ["Küchenzeile", 300, 60], insel: ["Kochinsel", 180, 90], kuehlschrank: ["Kühlschrank", 60, 65], waschmaschine: ["Waschmaschine", 60, 60], badewanne: ["Badewanne", 170, 75], dusche: ["Dusche", 90, 90], wc: ["WC", 40, 65], waschbecken: ["Waschbecken", 60, 45], heizkoerper: ["Heizkörper", 100, 12], treppe: ["Treppe", 100, 260], auto: ["Auto", 180, 430], fahrrad: ["Fahrrad", 60, 180], pflanze: ["Pflanze", 45, 45], kiste: ["Sonstiges", 80, 60] };
  /* Vorschlag je Raumart: [Art, waagerecht, senkrecht (0 = Wand, 1 = gegenüber), gedreht] */
  static RS_V = { bad: [["badewanne", 0, 1, 1], ["waschbecken", 1, 0.08, 1], ["wc", 1, 0.5, 0]], schlafen: [["bett", 0.5, 1, 0], ["schrank", 1, 0.4, 1]], kind: [["bett1", 0, 1, 0], ["schreibtisch", 1, 0.5, 1]], wohnen: [["sofa", 0.45, 1, 0], ["couchtisch", 0.45, 0.62, 0], ["tvboard", 0.45, 0.16, 0]], kueche: [["kueche", 0, 0.55, 1], ["tisch", 0.85, 0.7, 0]], buero: [["schreibtisch", 0.5, 0.2, 0], ["regal", 1, 0.8, 1]], keller: [["waschmaschine", 0, 1, 0], ["regal", 1, 0.5, 1]], garage: [["auto", 0.5, 0.6, 0]] };

  _rsLen(p, i) { const a = p[i], b = p[(i + 1) % p.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  _rsWand(p, i) { const a = p[i], b = p[(i + 1) % p.length], L = this._rsLen(p, i) || 1, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { a, b, L, d, n: [-d[1], d[0]] }; }   /* n zeigt in den Raum */
  _rsM2(p) { return Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 20000; }
  _rsIn(p, x, y) { let d = false; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / ((b[1] - a[1]) || 1e-9) + a[0]) d = !d; }); return d; }
  _rsAbst(p, x, y) { return Math.min(...p.map((_, i) => { const w = this._rsWand(p, i), t = Math.max(0, Math.min(w.L, (x - w.a[0]) * w.d[0] + (y - w.a[1]) * w.d[1])); return Math.hypot(x - w.a[0] - w.d[0] * t, y - w.a[1] - w.d[1] * t); })); }
  _rsOk(p) {
    const n = p.length, dr = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), b = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    if (n < 3 || n > 16 || b < 60 || h < 60 || b > 3000 || h > 3000 || this._rsM2(p) < 0.3) return false;
    for (let i = 0; i < n; i++) { if (this._rsLen(p, i) < 10) return false; for (let j = i + 2; j < n; j++) { if ((j + 1) % n === i) continue; const a = p[i], c = p[i + 1], d = p[j], e = p[(j + 1) % n]; if (dr(a, c, d) * dr(a, c, e) < 0 && dr(d, e, a) * dr(d, e, c) < 0) return false; } }
    return p.reduce((s, a, i) => { const c = p[(i + 1) % n]; return s + a[0] * c[1] - c[0] * a[1]; }, 0) > 0;
  }

  /* ---- Geräte des Raums, zusammengehörige Werte zu einem Punkt gebündelt */
  _rsGer(r) {
    const H = this._hass.states, E = this._hass.entities || {}, out = [], je = {}, F = ["window", "door", "opening", "garage_door"], gs = ((this._gsState && this._gsState()) || {}).devices || [], dev = (e) => (E[e] && E[e].device_id) || "";
    const nm = (e) => ((H[e] || {}).attributes || {}).friendly_name || e, z = (v, n = 1) => num(parseFloat(v), n), tot = (s) => !s || ["unavailable", "unknown"].includes(s.state), klima = new Set((r.ents || []).filter((e) => e.startsWith("climate.")).map(dev).filter(Boolean));
    const neu = (art, k, e, s, x) => { const g = je[art + k]; if (g) { g.ents.push(e); return g; } const o = { art, e, ents: [e], s, name: nm(e), t: "", c: "leise", ...x }; je[art + k] = o; out.push(o); return o; };
    (r.ents || []).forEach((e) => {
      const st = H[e], dom = e.split(".")[0], a = (st && st.attributes) || {}, dc = a.device_class, d = dev(e), g = gs.find((x) => x.ent === e); if (!st || e.includes("strom_waerme_")) return;
      if (g) { const w = parseFloat(st.state), kw = /^kw$/i.test(a.unit_of_measurement || "") ? w * 1000 : w, an = isFinite(kw) && kw >= (+g.thr || 5); neu("geraet", e, e, this._gsHd(g), { name: g.name || nm(e), t: tot(st) ? "–" : an ? wfmt(kw) : "aus", c: an ? "gut" : "leise" }); }
      else if (dom === "climate") { const h = a.hvac_action === "heating", p = (r.w || {}).pausiert; neu("thermostat", e, e, "radiator", { t: tot(st) ? "–" : p ? "pausiert" : st.state === "off" ? "aus" : `${h ? "heizt " : ""}${a.temperature != null ? `${z(a.temperature).replace(",0", "")}°` : ""}` || "an", c: p || h ? "warnung" : "leise" }); }
      else if (dom === "light") { if (Array.isArray(a.entity_id)) return; const an = st.state === "on", b = an && a.brightness ? `${Math.round(a.brightness / 2.55)} %` : an ? "an" : "aus"; neu("lampe", e, e, "lamp", { t: tot(st) ? "–" : b, c: an ? "sonne" : "leise" }); }
      else if (dom === "binary_sensor" && F.includes(dc)) { const an = st.state === "on"; neu("fenster", e, e, an ? "windowOpen" : "window", { t: tot(st) ? "–" : an ? "offen" : "zu", c: an ? "info" : "leise", offen: an, tuer: dc !== "window" }); }
      else if (dom === "binary_sensor" && ["motion", "occupancy", "presence"].includes(dc)) { const an = st.state === "on", o = neu("bewegung", d || e, e, "people", { t: tot(st) ? "–" : "ruhig" }); if (an) { o.t = "jemand da"; o.c = "gut"; } }
      else if (dom === "binary_sensor" && ["smoke", "gas", "carbon_monoxide", "moisture", "safety", "heat"].includes(dc)) { const an = st.state === "on", o = neu("melder", d || e, e, dc === "moisture" ? "water" : "smoke", { t: tot(st) ? "–" : dc === "moisture" ? "trocken" : "ruhig", c: "gut" }); if (an) { o.t = dc === "moisture" ? "Wasser!" : "Alarm!"; o.c = "schlecht"; } }
      else if (dom === "sensor" && ["temperature", "humidity", "carbon_dioxide"].includes(dc)) {
        if (d && klima.has(d)) return; const o = neu("fuehler", d || nm(e).replace(/\s+\S+$/, ""), e, "thermo", { c: "info", w: {} }); if (!tot(st)) o.w[dc] = `${z(st.state, dc === "temperature" ? 1 : 0)}${dc === "temperature" ? "°" : dc === "humidity" ? " %" : " ppm"}`;
        o.t = ["temperature", "humidity", "carbon_dioxide"].map((k) => o.w[k]).filter(Boolean).slice(0, 2).join(" · ") || "–"; if (dc === "temperature") o.e = e;
      } else if (dom === "media_player") { const an = st.state === "playing"; neu("musik", d || e, e, a.device_class === "tv" ? "tvset" : "music", { t: tot(st) ? "–" : an ? "spielt" : ["off", "standby", "idle"].includes(st.state) ? "aus" : "bereit", c: an ? "gut" : "leise" }); }
      else if (dom === "vacuum") neu("sauger", e, e, "robot", { t: st.state === "cleaning" ? "saugt" : tot(st) ? "–" : "Station", c: st.state === "cleaning" ? "gut" : "leise" });
    });
    const ord = ["thermostat", "fuehler", "fenster", "lampe", "melder", "bewegung", "geraet", "musik", "sauger"];
    return out.sort((a, b) => ord.indexOf(a.art) - ord.indexOf(b.art));
  }
  /* Ohne Zeichnung: Rechteck aus der Fläche, Fenster und Türen aus den Kontakten, Möbel nach Raumart */
  _rsVor(r, G) {
    const m2 = r.m2 || { bad: 8, flur: 8, wohnen: 26, garage: 20, kueche: 14 }[r.bild] || 14, q = { flur: 2.2, garage: 0.62, bad: 1, kueche: 1.15 }[r.bild] || 1.25, B = Math.round(Math.sqrt(m2 * q) * 20) * 5, T = Math.max(60, Math.round(m2 * 10000 / B / 5) * 5), el = [];
    const fe = G.filter((g) => g.art === "fenster" && !g.tuer).slice(0, 4), tu = G.filter((g) => g.art === "fenster" && g.tuer).slice(0, 2), platz = B / Math.max(1, fe.length), aussen = r.bild === "aussen";
    fe.forEach((g, i) => { const b = Math.min(120, Math.max(40, platz - 30)); el.push({ id: `f${i}`, t: "f", w: 0, s: Math.round(platz * i + (platz - b) / 2), b: Math.round(b), a: 0, e: g.e }); });
    if (!fe.length && !aussen && r.bild !== "keller" && B > 170) el.push({ id: "f0", t: "f", w: 0, s: Math.round(B / 2 - 55), b: 110, a: 0, e: "" });
    (tu.length ? tu : aussen ? [] : [null]).forEach((g, i) => el.push({ id: `d${i}`, t: "d", w: 2, s: 25 + i * 110, b: Math.min(85, B - 30), a: 0, e: g ? g.e : "" }));
    if (!aussen) (this.constructor.RS_V[r.bild] || []).forEach(([k, x, y, dr], i) => {
      const [, w, h] = this.constructor.RS_M[k], bw = dr ? h : w, bh = dr ? w : h; if (bw > B - 20 || bh > T - 20 || bw * bh > B * T * 0.3) return;
      el.push({ id: `m${i}`, t: "m", k, x: Math.round(bw / 2 + 4 + x * (B - bw - 8)), y: Math.round(bh / 2 + 4 + y * (T - bh - 8)), bw: w, bh: h, r: dr ? 90 : 0 });
    });
    return { p: [[0, 0], [B, 0], [B, T], [0, T]], el };
  }
  /* Wo stehen die Geräte? Gesetzte an ihrem Platz, die übrigen auf freie Stellen verteilt */
  _rsPlatz(R, G) {
    const xs = R.p.map((q) => q[0]), ys = R.p.map((q) => q[1]), B = Math.max(...xs), T = Math.max(...ys), u = Math.max(B, T) / 310, br = (g) => Math.max(46, (g ? g.t.length : 5) * 6.3 + 20) * u, an = new Set(R.el.filter((e) => e.t === "f" || e.t === "d").map((e) => e.e).filter(Boolean)), L = [], belegt = [];
    G.forEach((g) => { const e = R.el.find((x) => x.t === "g" && g.ents.includes(x.e)); if (e) { L.push({ g, x: e.x, y: e.y, fest: true }); belegt.push([e.x, e.y, br(g)]); } });
    R.el.filter((e) => e.t === "f" || e.t === "d").forEach((e) => { const g = G.find((x) => x.e === e.e); if (!g || !g.offen) return; const w = this._rsWand(R.p, e.w), m = e.s + e.b * 0.72; belegt.push([w.a[0] + w.d[0] * m + w.n[0] * 40 * u, w.a[1] + w.d[1] * m + w.n[1] * 40 * u, br(g)]); });
    const M = R.el.filter((e) => e.t === "m" && e.k !== "heizkoerper").map((e) => { const q = e.r % 180 > 45 && e.r % 180 < 135, w = q ? e.bh : e.bw, h = q ? e.bw : e.bh; return [e.x - w / 2, e.y - h / 2, e.x + w / 2, e.y + h / 2]; });
    R.el.filter((e) => e.t === "d" && !(e.a & 2)).forEach((e) => { const w = this._rsWand(R.p, e.w), Q = [[e.s, 0], [e.s + e.b, 0], [e.s, e.b], [e.s + e.b, e.b]].map(([a, n]) => [w.a[0] + w.d[0] * a + w.n[0] * n, w.a[1] + w.d[1] * a + w.n[1] * n]); M.push([Math.min(...Q.map((q) => q[0])), Math.min(...Q.map((q) => q[1])), Math.max(...Q.map((q) => q[0])), Math.max(...Q.map((q) => q[1]))]); });   /* Türen brauchen Platz zum Aufgehen */
    const K = [], sx = 68 * u, sy = 62 * u; for (let y = 34 * u; y <= T - 30 * u + 1; y += Math.max(20 * u, (T - 66 * u) / Math.max(1, Math.round((T - 66 * u) / sy)) / 2)) for (let x = 36 * u; x <= B - 34 * u + 1; x += Math.max(20 * u, (B - 72 * u) / Math.max(1, Math.round((B - 72 * u) / sx)) / 2)) if (this._rsIn(R.p, x, y) && this._rsAbst(R.p, x, y) >= 22 * u) K.push([x, y]);
    const frei = (x, y, streng, w) => belegt.every(([a, b, c]) => Math.abs(a - x) >= (c + w) / 2 || Math.abs(b - y) >= sy * 0.96) && (!streng || M.every(([a, b, c, d]) => x + 20 * u < a || x - 20 * u > c || y + 34 * u < b || y - 20 * u > d));
    let rest = 0;
    G.filter((g) => !L.some((l) => l.g === g) && !(g.art === "fenster" && an.has(g.e))).forEach((g) => { const k = K.find(([x, y]) => frei(x, y, true, br(g))) || K.find(([x, y]) => frei(x, y, false, br(g))); if (!k) { rest++; return; } belegt.push([...k, br(g)]); L.push({ g, x: k[0], y: k[1] }); });
    return { L, rest, u, B, T };
  }
  _rsMoebel(e) {
    const w = e.bw, h = e.bh, x = -w / 2, y = -h / 2, R = (a, b, c, d, r = 4, k = "m2") => `<rect x="${a.toFixed(1)}" y="${b.toFixed(1)}" width="${Math.max(1, c).toFixed(1)}" height="${Math.max(1, d).toFixed(1)}" rx="${r}" class="${k}"/>`, O = (a, b, c, d, k = "m2") => `<ellipse cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" rx="${Math.max(1, c).toFixed(1)}" ry="${Math.max(1, d).toFixed(1)}" class="${k}"/>`, k = e.k, G = R(x, y, w, h, Math.min(10, w / 6, h / 6), "m1");
    const I = { bett: () => G + R(x + 8, y + 8, w / 2 - 12, h * 0.17, 6) + R(4, y + 8, w / 2 - 12, h * 0.17, 6) + R(x + 5, y + h * 0.3, w - 10, h * 0.7 - 5, 6, "m3"), bett1: () => G + R(x + 8, y + 8, w - 16, h * 0.16, 6) + R(x + 5, y + h * 0.3, w - 10, h * 0.7 - 5, 6, "m3"),
      sofa: () => G + R(x + 14, y + h * 0.32, w / 2 - 17, h * 0.62, 6, "m3") + R(3, y + h * 0.32, w / 2 - 17, h * 0.62, 6, "m3"), sessel: () => G + R(x + 14, y + h * 0.3, w - 28, h * 0.64, 6, "m3"), badewanne: () => R(x, y, w, h, Math.min(24, h / 3), "mw") + R(x + 9, y + 9, w - 18, h - 18, Math.min(20, h / 3.4), "mb") + O(x + w - 24, 0, 4, 4, "mk"),
      dusche: () => R(x, y, w, h, 6, "mw") + R(x + 6, y + 6, w - 12, h - 12, 5, "mb") + O(0, 0, 5, 5, "mk"), wc: () => R(x, y, w, h * 0.28, 5, "mw") + O(0, y + h * 0.64, w * 0.44, h * 0.34, "mw") + O(0, y + h * 0.64, w * 0.28, h * 0.22, "mb"), waschbecken: () => R(x, y, w, h, 8, "mw") + O(0, h * 0.06, w * 0.34, h * 0.3, "mb"),
      kueche: () => G + R(x + w * 0.1, y + h * 0.18, w * 0.2, h * 0.62, 5, "mb") + [[0.62, 0.32], [0.76, 0.32], [0.62, 0.68], [0.76, 0.68]].map(([a, b]) => O(x + w * a, y + h * b, h * 0.13, h * 0.13, "mk")).join(""), waschmaschine: () => R(x, y, w, h, 6, "mw") + O(0, 0, w * 0.3, h * 0.3, "mk") + O(0, 0, w * 0.21, h * 0.21, "mb"), kuehlschrank: () => R(x, y, w, h, 5, "mw") + R(x + 5, y + h * 0.84, w - 10, h * 0.08, 2, "mk"),
      treppe: () => G + Array.from({ length: 9 }, (_, i) => `<path d="M${x} ${(y + h * (i + 1) / 10).toFixed(1)}h${w}" class="ml"/>`).join("") + `<path d="M0 ${(y + h * 0.9).toFixed(1)}V${(y + h * 0.1).toFixed(1)}m-9 12l9-12l9 12" class="ml"/>`, auto: () => R(x, y, w, h, w * 0.24, "m3") + R(x + w * 0.12, y + h * 0.24, w * 0.76, h * 0.15, 10, "mb") + R(x + w * 0.14, y + h * 0.4, w * 0.72, h * 0.32, 8, "m2") + R(x + w * 0.14, y + h * 0.74, w * 0.72, h * 0.1, 8, "mb"),
      pflanze: () => Array.from({ length: 6 }, (_, i) => `<ellipse cx="0" cy="${(-h * 0.28).toFixed(1)}" rx="${(w * 0.13).toFixed(1)}" ry="${(h * 0.24).toFixed(1)}" transform="rotate(${i * 60})" class="mg"/>`).join("") + O(0, 0, w * 0.14, h * 0.14, "mg"), heizkoerper: () => R(x, y, w, h, 3, "mw") + Array.from({ length: Math.max(3, Math.round(w / 12)) }, (_, i, A) => `<path d="M${(x + w * (i + 1) / (A.length + 1)).toFixed(1)} ${y + 2}v${Math.max(2, h - 4)}" class="ml"/>`).join(""),
      fahrrad: () => O(0, y + h * 0.2, w * 0.1, h * 0.19, "ml") + O(0, y + h * 0.8, w * 0.1, h * 0.19, "ml") + `<path d="M0 ${y + h * 0.3}V${y + h * 0.7}M${x + 6} ${y + h * 0.28}h${w - 12}" class="ml"/>`, tvboard: () => G + R(x + w * 0.14, y + h * 0.3, w * 0.72, h * 0.18, 2, "mk"), schreibtisch: () => G + R(-w * 0.17, y + h * 0.16, w * 0.34, h * 0.1, 2, "mk") + R(-w * 0.17, y + h * 0.5, w * 0.34, h * 0.2, 3), schrank: () => G + `<path d="M0 ${y}v${h}" class="ml"/>`, regal: () => G + `<path d="M${x + w / 3} ${y}v${h}M${x + w * 2 / 3} ${y}v${h}" class="ml"/>` };
    return `<g transform="translate(${e.x} ${e.y}) rotate(${e.r || 0})">${(I[k] || (() => G))()}</g>`;
  }
  /* Das Bild. ed = Editor-Zustand: Griffe, Maße, Auswahl */
  _rsSvg(r, R, G, ed) {
    const P = this._rsPlatz(R, G), { u, B, T } = P, W = 13 * Math.max(0.8, u), f = (v) => (+v).toFixed(1), F = { ...this.constructor.RA_FARBE, sonne: "var(--sw-sonne)" }, rand = ed ? 46 * u : W + 4 * u, pts = R.p.map((q) => q.join(",")).join(" "), sel = ed && ed.sel;
    const gr = (k, name) => (ed ? ` data-rs="${esc(k)}" tabindex="0" role="button" aria-label="${esc(name)}"` : ""), st = (e) => (e ? G.find((g) => g.ents.includes(e)) : null);
    const chip = (x, y, t) => { const b = (t.length * 6.3 + 14) * u; return `<rect x="${f(x - b / 2)}" y="${f(y)}" width="${f(b)}" height="${f(18 * u)}" rx="${f(7 * u)}" class="rsc"/><text x="${f(x)}" y="${f(y + 12.8 * u)}" class="rst" font-size="${f(11.5 * u)}">${esc(t)}</text>`; };
    const punkt = (x, y, g, k, fest) => `<g class="rsg${sel === k ? " an" : ""}"${ed ? gr(k, `${g.name} verschieben`) : ` data-act="n2rsm" data-k="${esc(g.e)}" tabindex="0" role="button" aria-label="${esc(`${g.name}: ${g.t}`)}"`} style="--c:${F[g.c] || F.leise}"><title>${esc(`${g.name}: ${g.t}`)}</title><circle cx="${f(x)}" cy="${f(y)}" r="${f(21 * u)}" class="rsk${ed && !fest ? " auto" : ""}"/>${(this._gx(g.s, 26, { on: true }) || this._gx("plug", 26) || "").replace("<svg ", `<svg x="${f(x - 13 * u)}" y="${f(y - 13 * u)}" `).replace(/width="\d+"/, `width="${f(26 * u)}"`).replace(/height="\d+"/, `height="${f(26 * u)}"`)}${chip(x, y + 24 * u, g.t)}</g>`;
    const oeff = R.el.filter((e) => e.t === "f" || e.t === "d").map((e) => {
      const w = this._rsWand(R.p, e.w), q = (s, n) => [w.a[0] + w.d[0] * s + w.n[0] * n, w.a[1] + w.d[1] * s + w.n[1] * n], S = (A) => A.map((v) => f(v)).join(" "), g = st(e.e), offen = g ? g.offen : e.t === "d", k = `e:${e.id}`, h0 = e.a & 1, aus = e.a & 2 ? -1 : 1, an = e.s + (h0 ? e.b : 0), en = e.s + (h0 ? 0 : e.b);
      const loch = `<path d="M${S(q(e.s, 1))}L${S(q(e.s + e.b, 1))}L${S(q(e.s + e.b, -W - 1))}L${S(q(e.s, -W - 1))}Z" class="rsl"/>`, wk = offen ? (e.t === "f" ? 62 : 90) * Math.PI / 180 : 0, fl = q(an + (en - an) * Math.cos(wk), (e.t === "f" ? 1 : aus) * e.b * Math.sin(wk)), sw = (h0 ? 1 : 0) ^ (e.t === "d" && aus < 0 ? 1 : 0) ? 0 : 1, c = g && g.offen ? F.info : "var(--sw-leise)";
      const blatt = offen ? `<path d="M${S(q(en, 0))}A${e.b} ${e.b} 0 0 ${sw} ${S(fl)}" class="rsb" style="--c:${c}" stroke-dasharray="${f(5 * u)} ${f(5 * u)}"/><path d="M${S(q(an, 0))}L${S(fl)}" class="rsf" style="--c:${c}" stroke-width="${f((e.t === "f" ? 5 : 4) * u)}"/>` : `<path d="M${S(q(e.s, -W / 2))}L${S(q(e.s + e.b, -W / 2))}" class="${e.t === "f" ? "rsw" : "rsf"}" style="--c:${F.leise}" stroke-width="${f(W * (e.t === "f" ? 0.45 : 0.4))}"/>`;
      const m = q(e.s + e.b / 2, -W / 2), griff = ed ? `<path d="M${S(q(e.s, -W / 2))}L${S(q(e.s + e.b, -W / 2))}" class="rsh${sel === k ? " an" : ""}" stroke-width="${f(Math.max(W + 14 * u, 26 * u))}"/>` : "", mk = g && g.offen && !ed ? (() => { const [x, y] = q(e.s + e.b * 0.72, 40 * u); return punkt(x, y, g, "", true); })() : ""; void m;
      return { a: `<g${gr(k, `${e.t === "f" ? "Fenster" : "Tür"} verschieben`)}>${loch}${blatt}${griff}</g>`, mk };
    });
    const mob = R.el.filter((e) => e.t === "m").map((e) => `<g class="rsm${sel === `e:${e.id}` ? " an" : ""}"${gr(`e:${e.id}`, `${(this.constructor.RS_M[e.k] || ["Möbel"])[0]} verschieben`)}>${this._rsMoebel(e)}</g>`).join("");
    const ger = P.L.map((l) => punkt(l.x, l.y, l.g, `g:${l.g.e}`, l.fest)).join("");
    let ecken = "", wand = "", raster = ""; for (let x = 100; x < B; x += 100) raster += `M${x} 0V${T}`; for (let y = 100; y < T; y += 100) raster += `M0 ${y}H${B}`;
    if (ed) {
      wand = R.p.map((_, i) => { const w = this._rsWand(R.p, i), m = [w.a[0] + w.d[0] * w.L / 2 - w.n[0] * (W + 17 * u), w.a[1] + w.d[1] * w.L / 2 - w.n[1] * (W + 17 * u)], dr = Math.atan2(w.d[1], w.d[0]) * 180 / Math.PI, g = dr > 90 || dr <= -90 ? dr + 180 : dr; return `<g${gr(`w:${i}`, `Wand ${i + 1}, ${num(w.L / 100, 2)} m, verschieben`)}><path d="M${f(w.a[0] - w.n[0] * W / 2)} ${f(w.a[1] - w.n[1] * W / 2)}L${f(w.b[0] - w.n[0] * W / 2)} ${f(w.b[1] - w.n[1] * W / 2)}" class="rsh${sel === `w:${i}` ? " an" : ""}" stroke-width="${f(Math.max(W + 12 * u, 26 * u))}"/>${w.L > 40 * u ? `<text x="${f(m[0])}" y="${f(m[1])}" class="rsd" font-size="${f(12.5 * u)}" transform="rotate(${f(g)} ${f(m[0])} ${f(m[1])})" dy=".35em">${num(w.L / 100, 2)} m</text>` : ""}</g>`; }).join("");
      ecken = R.p.map((q, i) => `<g${gr(`p:${i}`, `Ecke ${i + 1} verschieben`)}><circle cx="${q[0]}" cy="${q[1]}" r="${f(20 * u)}" fill="transparent"/><circle cx="${q[0]}" cy="${q[1]}" r="${f(8.5 * u)}" class="rse${sel === `p:${i}` ? " an" : ""}" stroke-width="${f(2.5 * u)}"/></g>`).join("");
    }
    const mus = `rs${ed ? "e" : "k"}`;
    return { svg: `<svg class="rs${ed ? " ed" : ""}" viewBox="${f(-rand)} ${f(-rand)} ${f(B + 2 * rand)} ${f(T + 2 * rand)}" ${ed ? "" : `role="group" aria-label="Grundriss ${esc(r.name)}"`}><defs><clipPath id="${mus}"><polygon points="${pts}"/></clipPath></defs><polygon points="${pts}" class="rswa" stroke-width="${f(2 * W)}"/><polygon points="${pts}" class="rsbo"/><path d="${raster}" class="rsra" stroke-width="${f(0.8 * u)}" clip-path="url(#${mus})"/>${wand}${mob}${oeff.map((o) => o.a).join("")}${ecken}${ger}${oeff.map((o) => o.mk).join("")}</svg>`, rest: P.rest, u };
  }
  _rsKarte(r) {
    const G = this._rsGer(r), R = r.riss || this._rsVor(r, G), S = this._rsSvg(r, R, G, null), adm = this._admin();
    return `<section class="card rsk0"><h3>Grundriss</h3>${S.svg}${S.rest ? `<small class="mut">${S.rest} ${S.rest === 1 ? "Gerät hat" : "Geräte haben"} hier keinen Platz</small>` : ""}<div class="rsfu"><small>${r.riss ? `${num(this._rsM2(R.p), 1).replace(",0", "")} m²` : "Vorschlag, noch nicht gezeichnet"}</small>${adm ? `<button class="pillbtn${r.riss ? "" : " pri"}" data-act="n2rsauf" data-k="${esc(r.id)}">${r.riss ? "Ändern" : "Zeichnen"}</button>` : ""}</div></section>`;
  }

  /* ---- Zeichnen ---- */
  _rsAuf(id) {
    const r = this._raRaum(id); if (!r || !this._admin()) return; const G = this._rsGer(r), R = JSON.parse(JSON.stringify(r.riss || this._rsVor(r, G)));
    this._raAuf("riss", { id, name: r.name, R, neu: !r.riss, sel: "", h: [], recht: true });
  }
  _rsMerk() { const B = this._raB; B.h.push(JSON.stringify(B.R)); if (B.h.length > 60) B.h.shift(); B.geaendert = true; }
  _rsSel() { const B = this._raB, [t, k] = [(B.sel || "")[0], (B.sel || "").slice(2)]; return { t, k, e: t === "e" ? B.R.el.find((x) => x.id === k) : null }; }
  _rsId(t) { let n = 1; while (this._raB.R.el.some((e) => e.id === t + n)) n++; return t + n; }
  _rsBlatt() {
    const B = this._raB, r = this._raRaum(B.id) || { name: B.name, ents: [] }, G = this._rsGer(r), S = this._rsSvg(r, B.R, G, B), M = this.constructor.RS_M, { t, k, e } = this._rsSel(), nr = (l, f, v, s = 5) => `<label>${l}<input type="number" inputmode="decimal" step="${s}" data-rsf="${f}" value="${v}"></label>`, kn = (a, x, l, c = "") => `<button class="pillbtn${c}" data-act="${a}" data-k="${esc(x)}">${l}</button>`;
    let p = `<p class="rshi">Zieh Ecken, Wände, Fenster, Türen, Möbel und Geräte an ihren Platz. Tippe etwas an, um Maße einzugeben.</p>`;
    if (t === "w" && B.R.p[+k]) p = `<b>Wand ${+k + 1}</b>${nr("Länge in m", "len", (this._rsLen(B.R.p, +k) / 100).toFixed(2), 0.05)}${kn("n2rsabs", k, "Absatz einfügen")}`;
    else if (t === "p" && B.R.p[+k]) p = `<b>Ecke ${+k + 1}</b>${B.R.p.length > 3 ? kn("n2rsweg", B.sel, "Ecke löschen") : ""}`;
    else if (e && e.t !== "m") { const K = G.filter((g) => g.art === "fenster"); p = `<b>${e.t === "f" ? "Fenster" : "Tür"}</b>${nr("Breite in cm", "b", e.b)}<label>Kontakt<select data-rsf="e"><option value="">keiner</option>${K.map((g) => `<option value="${esc(g.e)}" ${e.e === g.e ? "selected" : ""}>${esc(g.name)}</option>`).join("")}</select></label>${kn("n2rsans", "", "Anschlag wechseln")}${kn("n2rsweg", B.sel, "Löschen")}`; }
    else if (e) p = `<b>${(M[e.k] || M.kiste)[0]}</b>${nr("Breite in cm", "bw", e.bw)}${nr("Tiefe in cm", "bh", e.bh)}${kn("n2rsdr", "", "Drehen")}${kn("n2rsweg", B.sel, "Löschen")}`;
    else if (t === "g") { const g = G.find((x) => x.e === k), fest = B.R.el.some((x) => x.t === "g" && g && g.ents.includes(x.e)); p = g ? `<b>${esc(g.name)}</b><code>${esc(g.e)}</code>${fest ? kn("n2rsweg", B.sel, "Platz automatisch") : ""}` : p; }
    const h = `${B.fehler ? `<div class="n2peh rot" role="alert"><b aria-hidden="true">i</b><span>${esc(B.fehler)}</span></div>` : ""}
      <div class="rsle">${kn("n2rsplus", "f", "+ Fenster")}${kn("n2rsplus", "d", "+ Tür")}<select data-rsf="moebel" aria-label="Möbel hinzufügen"><option value="">+ Möbel …</option>${Object.entries(M).map(([a, [n]]) => `<option value="${a}">${n}</option>`).join("")}</select><span class="mut"></span><button class="pillbtn" data-act="n2rszur" ${B.h.length ? "" : "disabled"}>Rückgängig</button></div>
      <div class="rsbox">${S.svg}</div><div class="rspa">${p}</div>
      <div class="rsun"><b>${num(this._rsM2(B.R.p), 1)} m²</b><span class="rasg" role="group" aria-label="Form">${[["r", "Rechteck"], ["l", "L-Form"]].map(([a, n]) => `<button data-act="n2rsform" data-k="${a}">${n}</button>`).join("")}</span><label class="rsch"><input type="checkbox" data-rsf="recht" ${B.recht ? "checked" : ""}> Ecken bleiben rechtwinklig</label></div>`;
    const fuss = `${B.neu ? "" : `<button class="lnk" data-act="n2rsneu">Zeichnung löschen</button>`}<button class="n2pek" data-act="n2razu">Abbrechen</button><button class="n2pek h" data-act="n2rssp" ${B.busy ? "disabled" : ""}>${B.busy ? "Einen Moment …" : "Speichern"}</button>`;
    return { titel: `Grundriss ${B.name}`, h, fuss };
  }
  _rsMal() { const B = this._raB, b = this.shadowRoot.querySelector("sw-blatt.n2rab .rsbox"), r = this._raRaum(B.id); if (b && r) b.innerHTML = this._rsSvg(r, B.R, this._rsGer(r), B).svg; }
  /* Verschieben um dx/dy cm, immer vom Stand beim Anfassen aus (S). Ungültiges bleibt einfach stehen. */
  _rsZug(k, S, dx, dy) {
    const B = this._raB, R = JSON.parse(S), [t, id] = [k[0], k.slice(2)], sn = (v) => Math.round(v / 5) * 5, n = R.p.length;
    if (t === "p") {
      const i = +id, q = R.p[i], v = (i - 1 + n) % n, z = (i + 1) % n, x = sn(q[0] + dx), y = sn(q[1] + dy);
      if (B.recht) [v, z].forEach((j) => { const w = R.p[j]; if (Math.abs(w[0] - q[0]) < 1) w[0] = x; else if (Math.abs(w[1] - q[1]) < 1) w[1] = y; });
      q[0] = x; q[1] = y;
      if (!B.recht) [v, z].forEach((j) => { if (Math.abs(R.p[j][0] - q[0]) < 10) q[0] = R.p[j][0]; if (Math.abs(R.p[j][1] - q[1]) < 10) q[1] = R.p[j][1]; });
    } else if (t === "w") { const i = +id, w = this._rsWand(R.p, i), m = sn(dx * w.n[0] + dy * w.n[1]); [i, (i + 1) % n].forEach((j) => { R.p[j] = [Math.round(R.p[j][0] + w.n[0] * m), Math.round(R.p[j][1] + w.n[1] * m)]; }); }
    else if (t === "g") {
      const r = this._raRaum(B.id), G = this._rsGer(r), g = G.find((x) => x.e === id); if (!g) return false; const l = this._rsPlatz(R, G).L.find((x) => x.g.e === id); if (!l) return false;
      const x = sn(l.x + dx), y = sn(l.y + dy); if (!this._rsIn(R.p, x, y)) return false; const e = R.el.find((q) => q.t === "g" && g.ents.includes(q.e)); if (e) Object.assign(e, { x, y }); else R.el.push({ id: this._rsId("g"), t: "g", e: id, x, y });
    } else {
      const e = R.el.find((x) => x.id === id); if (!e) return false;
      if (e.t === "m") { const x = sn(e.x + dx), y = sn(e.y + dy); if (!this._rsIn(R.p, x, y)) return false; e.x = x; e.y = y; }
      else {
        const w0 = this._rsWand(R.p, e.w), x = w0.a[0] + w0.d[0] * (e.s + e.b / 2) + dx, y = w0.a[1] + w0.d[1] * (e.s + e.b / 2) + dy; let best = null;
        R.p.forEach((_, i) => { const w = this._rsWand(R.p, i); if (w.L < 40) return; const s = Math.max(0, Math.min(w.L, (x - w.a[0]) * w.d[0] + (y - w.a[1]) * w.d[1])), ab = Math.hypot(x - w.a[0] - w.d[0] * s, y - w.a[1] - w.d[1] * s) - (i === e.w ? 12 : 0); if (!best || ab < best.ab) best = { ab, i, s, L: w.L }; });
        if (!best) return false; e.w = best.i; e.s = Math.max(0, sn(best.s - e.b / 2)); e.s = Math.min(e.s, Math.max(0, Math.round(best.L - e.b)));
      }
    }
    if (!this._rsOk(R.p)) return false;
    this._rsPass(R); B.R = R; return true;
  }
  _rsPass(R) { R.el.forEach((e) => { if (e.t !== "f" && e.t !== "d") return; const L = this._rsLen(R.p, e.w); e.b = Math.round(Math.max(30, Math.min(e.b, L))); e.s = Math.round(Math.max(0, Math.min(e.s, L - e.b))); }); }
  _rsNull(R) { const x = Math.min(...R.p.map((q) => q[0])), y = Math.min(...R.p.map((q) => q[1])); if (x || y) { R.p = R.p.map((q) => [q[0] - x, q[1] - y]); R.el.forEach((e) => { if (e.x != null) { e.x -= x; e.y -= y; } }); } }
  _rsZeiger(ev) {
    const B = this._raB, g = ev.target.closest && ev.target.closest("[data-rs]"), svg = ev.target.closest && ev.target.closest("svg.rs"); if (!B || B.art !== "riss" || !svg || ev.button > 0) return;
    if (!g) { if (B.sel) { B.sel = ""; this._raNeu(); } return; }
    ev.preventDefault(); const k = g.dataset.rs, m = svg.getScreenCTM().inverse(), box = svg.parentElement, x0 = ev.clientX, y0 = ev.clientY, S = JSON.stringify(B.R); let bewegt = false, anders = false;   /* Der Maßstab bleibt während des Ziehens fest */
    const mv = (e) => { const px = e.clientX - x0, py = e.clientY - y0; if (!bewegt && Math.hypot(px, py) < 5) return; if (!bewegt) { bewegt = true; B.sel = k; } if (this._rsZug(k, S, px * m.a, py * m.d)) { anders = JSON.stringify(B.R) !== S; this._rsMal(); } };
    const auf = () => { box.removeEventListener("pointermove", mv); box.removeEventListener("pointerup", auf); box.removeEventListener("pointercancel", auf); if (anders) { const neu = B.R; B.R = JSON.parse(S); this._rsMerk(); B.R = neu; this._rsNull(B.R); } B.sel = k; if (this._raB === B) this._raNeu(); };
    try { box.setPointerCapture(ev.pointerId); } catch (_) { /* egal */ }
    box.addEventListener("pointermove", mv); box.addEventListener("pointerup", auf); box.addEventListener("pointercancel", auf);
  }
  _rsTaste(ev) {
    const B = this._raB, g = ev.target.closest && ev.target.closest("[data-rs]"); if (!B || B.art !== "riss" || !g) return; const k = g.dataset.rs, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key], zurueck = () => { const n = [...this.shadowRoot.querySelectorAll("sw-blatt.n2rab [data-rs]")].find((x) => x.dataset.rs === k); if (n) n.focus(); };
    if (d) { ev.preventDefault(); const S = JSON.stringify(B.R), w = ev.shiftKey ? 50 : 5; if (this._rsZug(k, S, d[0] * w, d[1] * w) && JSON.stringify(B.R) !== S) { const neu = B.R; B.R = JSON.parse(S); this._rsMerk(); B.R = neu; this._rsNull(B.R); } B.sel = k; this._raNeu(); zurueck(); }
    else if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); B.sel = k; this._raNeu(); zurueck(); }
    else if (ev.key === "Delete" || ev.key === "Backspace") { ev.preventDefault(); if (k[0] !== "w") this._rsAct("n2rsweg", k); }
  }
  _rsFeld(i) {
    const B = this._raB, f = i.dataset.rsf, { t, k, e } = this._rsSel(), v = parseFloat(String(i.value).replace(",", "."));
    if (f === "recht") { B.recht = i.checked; return; }
    if (f === "moebel") { const M = this.constructor.RS_M[i.value]; if (!M) return; this._rsMerk(); const m = this._rsMitte(B.R.p), id = this._rsId("m"); B.R.el.push({ id, t: "m", k: i.value, x: m[0], y: m[1], bw: M[1], bh: M[2], r: 0 }); B.sel = `e:${id}`; this._raNeu(); return; }
    if (f === "e" && e) { this._rsMerk(); B.R.el.forEach((x) => { if (x.e === i.value && x.t !== "g") x.e = ""; }); e.e = i.value; this._raNeu(); return; }
    if (!isFinite(v)) { this._raNeu(); return; }
    const S = JSON.stringify(B.R); this._rsMerk();
    if (f === "len" && t === "w") {   /* Wand auf Maß: der Rest hinter der Wand rückt mit */
      const p = B.R.p, n = p.length, w = this._rsWand(p, +k), d = v * 100 - w.L, j = (+k + 1) % n, z = this._rsWand(p, j), q = (o) => { p[o] = [Math.round(p[o][0] + w.d[0] * d), Math.round(p[o][1] + w.d[1] * d)]; }; q(j); if (n > 3 && Math.abs(w.d[0] * z.d[0] + w.d[1] * z.d[1]) < 0.02) q((j + 1) % n);
    } else if (e && f === "b") e.b = Math.max(30, Math.min(600, Math.round(v))); else if (e && ["bw", "bh"].includes(f)) e[f] = Math.max(10, Math.min(800, Math.round(v)));
    if (!this._rsOk(B.R.p)) { B.R = JSON.parse(S); B.h.pop(); this._n2SaMeldung("Mit diesem Maß geht der Raum nicht auf"); }
    this._rsPass(B.R); this._rsNull(B.R); this._raB._neu = 1; const b = this.shadowRoot.querySelector("sw-blatt.n2rab"); if (b) b._html = ""; this._raNeu();
  }
  _rsMitte(p) { const x = p.reduce((a, q) => a + q[0], 0) / p.length, y = p.reduce((a, q) => a + q[1], 0) / p.length; if (this._rsIn(p, x, y)) return [Math.round(x), Math.round(y)]; const w = this._rsWand(p, 0); return [Math.round(w.a[0] + w.d[0] * w.L / 2 + w.n[0] * 40), Math.round(w.a[1] + w.d[1] * w.L / 2 + w.n[1] * 40)]; }
  _rsAct(a, k) {
    if (a === "n2rsm") { this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: k }, bubbles: true, composed: true })); return true; }
    if (a === "n2rsauf") { this._rsAuf(k); return true; }
    const B = this._raB; if (!B || B.art !== "riss") return true; const R = B.R, { e } = this._rsSel(), fertig = () => { this._rsPass(B.R); this._raNeu(); return true; };
    if (a === "n2rszur") { if (B.h.length) { B.R = JSON.parse(B.h.pop()); B.sel = ""; } this._raNeu(); return true; }
    if (a === "n2rsplus") { this._rsMerk(); const i = R.p.map((_, j) => j).sort((x, y) => { const z = (j) => this._rsLen(R.p, j) - R.el.filter((q) => (q.t === "f" || q.t === "d") && q.w === j).reduce((s, q) => s + q.b + 40, 0); return z(y) - z(x); })[0], id = this._rsId(k), b = k === "f" ? 120 : 85, L = this._rsLen(R.p, i), an = R.el.filter((q) => (q.t === "f" || q.t === "d") && q.w === i); let s = (L - b) / 2; for (let v = 10; an.some((q) => s < q.s + q.b && s + b > q.s) && v < L - b; v += 10) s = v; R.el.push({ id, t: k, w: i, s: Math.round(Math.max(0, s)), b, a: 0, e: "" }); B.sel = `e:${id}`; return fertig(); }
    if (a === "n2rsweg") {
      this._rsMerk(); const [t, id] = [k[0], k.slice(2)];
      if (t === "e") R.el = R.el.filter((x) => x.id !== id); else if (t === "g") { const g = this._rsGer(this._raRaum(B.id)).find((x) => x.e === id); R.el = R.el.filter((x) => !(x.t === "g" && g && g.ents.includes(x.e))); }
      else if (t === "p" && R.p.length > 3) { const i = +id, n = R.p.length, p = R.p.filter((_, j) => j !== i); if (this._rsOk(p)) { R.p = p; R.el.forEach((x) => { if (x.w != null) { const v = (i - 1 + n) % n; x.w = x.w === i ? v : x.w; if (x.w > i) x.w--; x.w = Math.min(x.w, p.length - 1); } }); } else B.h.pop(); }
      B.sel = ""; this._rsNull(R); return fertig();
    }
    if (a === "n2rsans" && e) { this._rsMerk(); e.a = e.t === "f" ? e.a ^ 1 : (e.a + 1) % 4; return fertig(); }
    if (a === "n2rsdr" && e) { this._rsMerk(); e.r = ((e.r || 0) + 45) % 360; return fertig(); }
    if (a === "n2rsabs") {   /* zweite Hälfte der Wand rückt 60 cm nach innen: so entsteht eine L-Form */
      const i = +k, n = R.p.length; if (n > 14) return true; const S = JSON.stringify(R), w = this._rsWand(R.p, i), t = 60, j = (i + 1) % n, M = [Math.round(w.a[0] + w.d[0] * w.L / 2), Math.round(w.a[1] + w.d[1] * w.L / 2)], ein = [Math.round(w.n[0] * t), Math.round(w.n[1] * t)]; this._rsMerk();
      const p = R.p.map((q) => [...q]); p[j] = [p[j][0] + ein[0], p[j][1] + ein[1]]; p.splice(i + 1, 0, M, [M[0] + ein[0], M[1] + ein[1]]);
      R.el.forEach((x) => { if (x.w == null) return; if (x.w > i) x.w += 2; else if (x.w === i && x.s + x.b / 2 > w.L / 2) { x.w += 2; x.s = Math.max(0, x.s - w.L / 2); } });
      if (this._rsOk(p)) { R.p = p; B.sel = `w:${i + 2}`; } else { B.R = JSON.parse(S); B.h.pop(); this._n2SaMeldung("Hier ist kein Platz für einen Absatz"); } this._rsNull(B.R); return fertig();
    }
    if (a === "n2rsform") { this._rsMerk(); const b = Math.max(...R.p.map((q) => q[0])), h = Math.max(...R.p.map((q) => q[1])), x = Math.round(b * 0.55 / 5) * 5, y = Math.round(h * 0.45 / 5) * 5, mi = R.el.filter((q) => q.w != null).map((q) => { const w = this._rsWand(R.p, q.w), m = q.s + q.b / 2; return [q, w.a[0] + w.d[0] * m, w.a[1] + w.d[1] * m, w.d]; }); R.p = k === "r" ? [[0, 0], [b, 0], [b, h], [0, h]] : [[0, 0], [x, 0], [x, y], [b, y], [b, h], [0, h]]; mi.forEach(([q, mx, my, d]) => { let best = null; R.p.forEach((_, i) => { const w = this._rsWand(R.p, i), t = Math.max(0, Math.min(w.L, (mx - w.a[0]) * w.d[0] + (my - w.a[1]) * w.d[1])), ab = Math.hypot(mx - w.a[0] - w.d[0] * t, my - w.a[1] - w.d[1] * t) + (w.d[0] * d[0] + w.d[1] * d[1] > 0.9 ? 0 : 80); if (!best || ab < best.ab) best = { ab, i, t }; }); q.w = best.i; q.s = Math.round(best.t - q.b / 2); });   /* Fenster und Türen bleiben an ihrer Stelle */
      R.el.forEach((q) => { if (q.x != null && !this._rsIn(R.p, q.x, q.y)) [q.x, q.y] = this._rsMitte(R.p); }); B.sel = ""; return fertig(); }
    if (a === "n2rsneu") { this._raTun("riss", { raum: B.id, daten: { riss: null } }, () => { this._raZu0(); this._n2SaMeldung("Zeichnung gelöscht"); }); return true; }
    if (a === "n2rssp") { if (!B.busy) this._raTun("riss", { raum: B.id, daten: { riss: R } }, () => { this._raZu0(); this._n2SaMeldung("Grundriss gespeichert"); }); return true; }
    return true;
  }
