  /* ===== Store: Beispielbilder als Vektorgrafik =====
     Je Dienst ein Titelbild und zwei Ansichten, 320 × 180. Eigene Zeichnungen mit Beispielwerten, ohne Logos der Anbieter.
     Aufruf: _stoBild(x, 0..2) → <svg>. Ergebnis wird je Dienst gemerkt, die Karten zeichnen sich alle paar Sekunden neu. */
  _stoZ() {
    if (this._stoZc) return this._stoZc;
    const W = "#fff", T = (x, y, s, t, o = {}) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${o.w || 500}" fill="${o.f || W}"${o.a ? ` text-anchor="${o.a}"` : ""}${o.o ? ` opacity="${o.o}"` : ""}>${t}</text>`;
    const R = (x, y, w, h, r, f, z = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${z}/>`, C = (x, y, r, f, z = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${z}/>`, P = (d, f, z = "") => `<path d="${d}" fill="${f}" ${z}/>`;
    const L = (d, c, w = 2, z = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${z}/>`, G = (x, y, s, i) => `<g transform="translate(${x} ${y}) scale(${s})">${i}</g>`;
    const glas = (x, y, w, h, r = 12) => `<ellipse cx="${x + w / 2}" cy="${y + h}" rx="${w * .52}" ry="8" fill="url(#§sh)"/>` + R(x, y, w, h, r, "url(#§ca)") + R(x + .6, y + .6, w - 1.2, h - 1.2, r - .6, "none", 'stroke="url(#§kg)" stroke-width="1.2"');
    const HD = { "#34d399": "bg", "#fbbf24": "by", "#f87171": "br", "#60a5fa": "bb", "#3b82f6": "bb", "#475569": "bs", "#fb923c": "by", "#fff": "bw" }, hd = (f) => (HD[f] ? `url(#§${HD[f]})` : f);
    const pille = (x, y, t, f, d = "#06281f") => { const w = t.length * 6.1 + 18; return R(x, y, w, 20, 10, hd(f)) + R(x + 5, y + 1.5, w - 10, 6.5, 3.2, W, 'opacity=".26"') + T(x + w / 2, y + 14, 11, t, { w: 700, f: d, a: "middle" }); };
    const balken = (x, y, w, h, v, f, n = -1) => { const m = Math.max(...v), b = w / v.length; return v.map((z, i) => R((x + i * b + b * .12).toFixed(1), (y + h - z / m * h).toFixed(1), (b * .76).toFixed(1), (z / m * h).toFixed(1), Math.min(2, b * .3).toFixed(1), hd(i === n ? W : f(z, i)))).join(""); };
    const kurve = (x, y, w, h, v, m) => v.map((z, i) => `${i ? "L" : "M"}${(x + i * w / (v.length - 1)).toFixed(1)} ${(y + h - z / m * h).toFixed(1)}`).join("");
    const ring = (x, y, r, p, c, t, u) => { const U = 2 * Math.PI * r; return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="7"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(U * p / 100).toFixed(1)} ${U.toFixed(1)}" transform="rotate(-90 ${x} ${y})"/>` + T(x, y + 5, 16, t, { w: 800, a: "middle" }) + (u ? T(x, y + 17, 9, u, { a: "middle", o: .75 }) : ""); };
    /* Mitteilung auf dem Handy */
    const handy = (tit, txt, c, uhr = "06:40") => R(92, 14, 136, 190, 20, "#020617") + R(97, 19, 126, 190, 16, "#1e293b") + R(97, 19, 126, 190, 16, c, 'opacity=".32"') + R(140, 23, 40, 8, 4, "#020617") + T(160, 62, 28, uhr, { w: 300, a: "middle" }) + T(160, 76, 9, "Mittwoch, 30. Dezember", { a: "middle", o: .8 })
      + R(58, 90, 204, 62, 14, "#f8fafc", 'opacity=".96"') + R(68, 100, 26, 26, 7, c) + L("M82 105L77 114H81L79 121L86 111H82Z", W, 1.6) + T(102, 109, 9, "STROM &amp; WÄRME", { f: "#64748b", w: 700 }) + T(252, 109, 9, "jetzt", { f: "#64748b", a: "end" }) + T(102, 123, 12, tit, { f: "#0f172a", w: 800 }) + txt.map((z, i) => T(102, 136 + i * 11, 9.5, z, { f: "#334155" })).join("");
    /* Tafel im Stil der Module: Titel links, Wert rechts */
    const tafel = (tit, wert, c, inhalt) => glas(20, 16, 280, 148, 16) + T(34, 39, 12, tit, { w: 700 }) + (wert ? T(286, 39, 12, wert, { w: 800, f: c, a: "end" }) : "") + inhalt;
    const zeile = (y, a, b, c) => C(42, y - 4, 5, c) + T(56, y, 11.5, a, { w: 600 }) + T(286, y, 11.5, b, { a: "end", f: "#cbd5e1" }) + (y < 140 ? R(34, y + 9, 252, 1, 0, W, 'opacity=".12"') : "");
    return this._stoZc = { T, R, C, P, L, G, glas, pille, balken, kurve, ring, handy, tafel, zeile };
  }
  _stoSzene(x, nr) {
    const Z = this._stoZ(), { T, R, C, P, L, G, glas, pille, balken, kurve, ring, handy, tafel, zeile } = Z, c = x.c, id = x.id, W = "#fff", GR = "#34d399", GE = "#fbbf24", RO = "#f87171", BL = "#60a5fa", MU = "#cbd5e1";
    const farb = (v) => (v < 20 ? GR : v < 30 ? GE : RO);
    const DYN = [24, 22, 20, 18, 17, 19, 25, 32, 34, 29, 23, 17, 13, 12, 14, 19, 27, 36, 39, 37, 32, 28, 26, 24], GO = Array.from({ length: 24 }, (_, i) => (i < 5 ? 16 : 29.5));
    const st = (h) => String(h).padStart(2, "0"), achse = (x0, y, w, L2 = [0, 6, 12, 18, 24]) => L2.map((h) => T(x0 + h / 24 * w, y, 9, st(h), { a: "middle", f: MU })).join("");
    /* ---------- Elektroauto ---------- */
    if (x.cat === "auto") {
      if (nr === 1) return tafel("Ladeplan bis 07:00", "80 %", GR, balken(34, 56, 252, 74, DYN.slice(12).concat(DYN.slice(0, 12)), (v, i) => (i >= 12 && i < 18 ? GR : "#475569")) + achse(34, 146, 252).replace(/>(\d\d)</g, (m, h) => `>${st((Number(h) + 12) % 24)}<`) + pille(150, 50, "Laden 00–06 Uhr", GR));
      if (nr === 2) return tafel("Letzte Ladung", "42,6 kWh", W, ring(82, 100, 36, 68, GE, "68 %", "Sonne") + [["Sonne", "29,0 kWh", GE], ["Netz", "13,6 kWh", BL], ["Kosten", "3,12 €", GR]].map(([a, b, f], i) => C(146, 73 + i * 26, 5, f) + T(158, 77 + i * 26, 11.5, a, { w: 600 }) + T(286, 77 + i * 26, 11.5, b, { a: "end", f: MU })).join(""));
    }
    /* ---------- Stromtarif ---------- */
    if (x.cat === "tarif") {
      const V = id === "octopus" ? GO : id === "epex_spot" ? DYN.map((v) => v * .42) : DYN;
      if (nr === 1) return tafel("Bestes Startfenster", id === "octopus" ? "16,2 ct" : "12,9 ct", GR, zeile(66, "Waschmaschine", id === "octopus" ? "00:30 – 02:30" : "12:00 – 14:00", GR) + zeile(94, "Spülmaschine", id === "octopus" ? "02:30 – 04:45" : "12:15 – 14:30", GR) + zeile(122, "Auto laden", id === "octopus" ? "00:00 – 05:00" : "11:00 – 15:00", GR) + zeile(150, "Speicher halten", "17:00 – 21:00", GE));
      if (nr === 2) return handy("Strom ist günstig", [id === "octopus" ? "Ab 0 Uhr kostet die kWh 16,2 ct." : "Ab 12 Uhr kostet die kWh 12,9 ct.", "Gute Zeit für Auto und Wäsche."], c, id === "octopus" ? "23:45" : "11:45");
    }
    /* ---------- Wetter ---------- */
    if (x.cat === "wetter") {
      const warn = x.sub === "Warnungen", stn = x.sub === "Wetterstation";
      if (nr === 1) return warn ? tafel("Nächste 48 Stunden", "Stufe 2", "#fb923c", [["Wind", 60, 90, 80, "#fb923c"], ["Regen", 90, 120, 110, BL], ["Frost", 120, 200, 70, "#a5b4fc"]].map(([a, y, x0, w, f]) => T(34, y + 12, 11, a, { w: 600 }) + R(80, y, 206, 16, 8, W, 'opacity=".1"') + R(80 + (x0 - 80), y, w, 16, 8, f)).join("") + ["jetzt", "+12", "+24", "+36", "+48"].map((h, i) => T(82 + i * 50, 154, 9, h, { f: MU, a: i === 4 ? "end" : "start" })).join(""))
        : tafel(stn ? "Wind der letzten Stunden" : "Temperatur und Regen", stn ? "38 km/h" : "14°", stn ? BL : GE, balken(34, 108, 252, 28, stn ? [3, 5, 4, 7, 9, 6, 8, 11, 14, 10, 8, 6] : [1, 1, 2, 6, 9, 5, 2, 1, 1, 3, 4, 1], () => "#3b82f6") + L(kurve(34, 56, 252, 44, stn ? [12, 15, 14, 20, 26, 22, 30, 34, 38, 33, 28, 24] : [6, 7, 9, 11, 13, 14, 14, 12, 10, 9, 8, 7], stn ? 40 : 16), stn ? "#93c5fd" : GE, 3) + ["08", "12", "16", "20"].map((h, i) => T(34 + i * 84, 153, 9, h + " Uhr", { f: MU, a: i === 3 ? "end" : i ? "middle" : "start" })).join(""));
      if (nr === 2) return warn ? handy(id === "nina" ? "Hochwasser" : "Sturmböen, Stufe 2", id === "nina" ? ["Pegel steigen. Meide Ufer und", "Unterführungen."] : ["Heute 14 bis 22 Uhr, bis 85 km/h.", "Die Markise fährt gleich ein."], c, "13:20") : stn ? handy("Windschutz", ["Böen bis 62 km/h an deiner Station.", "Markise ist eingefahren."], c, "15:05") : handy("Regen in 20 Minuten", ["Zwei Fenster sind noch offen:", "Küche und Bad."], c, "16:10");
    }
    /* ---------- Solar, Speicher, KI ---------- */
    if (x.sub === "Solar-Prognose") {
      const B = [0, 0, 1, 4, 9, 15, 21, 25, 26, 24, 19, 13, 7, 2, 0, 0], E2 = [0, 0, 1, 3, 10, 14, 19, 26, 24];
      if (nr === 1) return tafel("Prognose und Ertrag", "31,4 kWh", GE, P(kurve(34, 56, 252, 78, B, 28) + "L286 134L34 134Z", GE, 'opacity=".22"') + L(kurve(34, 56, 252, 78, B, 28), GE, 2.6, 'stroke-dasharray="5 5"') + L(kurve(34, 56, 134.4, 78, E2, 28), GR, 3.4) + ["06", "10", "14", "18"].map((h, q) => T(48 + q * 70, 152, 9, h + " Uhr", { f: MU })).join("") + C(168, 67, 5, GR));
      if (nr === 2) return tafel("Beste Zeit morgen", "11 – 15 Uhr", GR, zeile(66, "Auto laden", "18 kWh Sonne", GE) + zeile(94, "Speicher füllen", "bis 13:30 voll", GR) + zeile(122, "Waschmaschine", "ab 11:15", BL) + zeile(150, "Rest ins Netz", "6,2 kWh", "#a78bfa"));
    }
    if (id === "zendure_ha") {
      if (nr === 1) return tafel("Sparpilot heute", "78 %", GR, balken(34, 54, 252, 56, DYN, (v, i) => (i >= 11 && i < 15 ? GR : i >= 17 && i < 21 ? "#fb923c" : "#475569")) + achse(34, 126, 252) + pille(34, 138, "Laden 11–15", GR) + pille(130, 138, "Entladen 17–21", "#fb923c", "#431407"));
      if (nr === 2) return tafel("Sparbuch Dezember", "+ 14,80 €", GR, balken(34, 56, 252, 78, [3, 5, 4, 6, 8, 7, 9, 11, 10, 13, 12, 14, 15, 15], () => GR) + T(34, 153, 10, "1.", { f: MU }) + T(286, 153, 10, "30.", { f: MU, a: "end" }));
    }
    if (x.sub.startsWith("KI")) {
      if (nr === 1) return tafel("Plan für morgen", "geprüft", GR, zeile(66, "Laden aus dem Netz", "02 – 05 Uhr", BL) + zeile(94, "Laden mit Sonne", "10 – 14 Uhr", GE) + zeile(122, "Halten", "14 – 17 Uhr", MU) + zeile(150, "Haus aus dem Speicher", "17 – 23 Uhr", GR));
      if (nr === 2) return tafel("So wird entschieden", "", GR, [["1", "KI schlägt vor", c], ["2", "Modul 13 rechnet nach", "#fb923c"], ["3", "Speicher schaltet", "#10b981"]].map(([n, t, f], q) => R(34, 54 + q * 34, 252, 27, 9, W, 'opacity=".08"') + C(51, 67.5 + q * 34, 9, f) + T(51, 71.5 + q * 34, 11, n, { w: 800, a: "middle" }) + T(70, 71.5 + q * 34, 12, t, { w: 600 })).join(""));
    }
    /* ---------- Melder ---------- */
    if (x.cat === "sicherheit") {
      if (nr === 1) return tafel("Melder im Haus", "alles ruhig", GR, [["Flur", "Rauch · 92 %"], ["Schlafzimmer", "Rauch · 88 %"], ["Heizraum", "CO · 95 %"], ["Bad", "Wasser · 81 %"]].map(([a, b], q) => zeile(66 + q * 28, a, b, GR)).join(""));
      if (nr === 2) return handy("Rauch im Flur!", ["Der Melder schlägt Alarm. Das Licht", "ist an, die Rollläden fahren hoch."], "#dc2626", "02:14");
    }
    /* ---------- Thermostate ---------- */
    if (x.cat === "heizung") {
      if (nr === 1) return tafel("Wohnzimmer", "21,0 °C", "#fb923c", ring(82, 100, 36, 62, "#fb923c", "21°", "Ziel") + [["Heizung", "34 %", "#fb923c"], ["Fenster", "geschlossen", GR], ["Feuchte", "48 %", BL]].map(([a, b, f], i) => C(146, 73 + i * 26, 5, f) + T(158, 77 + i * 26, 11.5, a, { w: 600 }) + T(286, 77 + i * 26, 11.5, b, { a: "end", f: MU })).join(""));
      if (nr === 2) return tafel("Lüften um 10 Uhr", "0,3 kWh gespart", GR, R(128, 52, 58, 84, 4, BL, 'opacity=".25"') + L("M34 78L128 76L146 104L186 112L214 90L286 77", "#fb923c", 3) + T(157, 66, 10, "Fenster auf", { a: "middle", w: 700 }) + T(157, 128, 10, "Heizung aus", { a: "middle", f: MU }) + ["09:30", "10:00", "10:15", "11:00"].map((h, q) => T([34, 128, 186, 286][q], 153, 9, h, { f: MU, a: ["start", "middle", "middle", "end"][q] })).join(""));
    }
    /* ---------- Haus ---------- */
    if (id === "wcs") {
      const T4 = [["Restmüll", "morgen", "#475569"], ["Papier", "Mi, 6. Jan.", "#2563eb"], ["Gelber Sack", "Do, 7. Jan.", "#eab308"], ["Bio", "Fr, 8. Jan.", "#92400e"]];
      if (nr === 1) return tafel("Nächste Abholung", "morgen", GR, T4.map(([a, b, f], q) => zeile(66 + q * 28, a, b, f)).join(""));
      if (nr === 2) return handy("Morgen: Restmüll", ["Stell die Tonne heute Abend raus.", "Dran ist heute: Papa."], c, "18:00");
    }
    if (nr === 1) return tafel("Räume reinigen", "3 gewählt", GR, [["Küche", 1], ["Flur", 1], ["Wohnzimmer", 1], ["Bad", 0], ["Büro", 0], ["Schlafen", 0]].map(([a, on], q) => R(34 + (q % 3) * 86, 54 + Math.floor(q / 3) * 50, 80, 42, 10, on ? "#10b981" : W, `opacity="${on ? .85 : .12}"`) + T(74 + (q % 3) * 86, 79 + Math.floor(q / 3) * 50, 11.5, a, { a: "middle", w: 700, f: on ? "#042f1f" : W })).join(""));
    if (nr === 2) return tafel("Verschleißteile", "", GR, [["Hauptbürste", 72, GR], ["Filter", 38, GE], ["Seitenbürste", 12, RO]].map(([a, p, f], q) => T(34, 68 + q * 32, 11.5, a, { w: 600 }) + T(286, 68 + q * 32, 11.5, `${p} %`, { a: "end", f: MU }) + R(34, 74 + q * 32, 252, 7, 3.5, W, 'opacity=".14"') + R(34, 74 + q * 32, 2.52 * p, 7, 3.5, f)).join(""));
  }
  _stoBild(x, nr = 0) {
    const M = this._stoBc || (this._stoBc = {}), k = `${x.id}|${nr}`; if (M[k]) return M[k];
    const g = `sb${String(x.id).replace(/\W/g, "")}${nr}`, titel = !nr, alt = `Beispielbild ${nr + 1}: ${x.n}`;
    const innen = titel ? `<defs>${this._stoDefs()}</defs>${x.lab ? this._labTitel(x) : this._stoTitel(x)}` : `<defs>${this._stoDefs()}<linearGradient id="§hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${x.c}"/><stop offset="1" stop-color="#0b1220"/></linearGradient></defs><rect width="320" height="180" fill="#0f172a"/><rect width="320" height="180" fill="url(#§hg)" opacity=".85"/><circle cx="270" cy="10" r="110" fill="#fff" opacity=".07"/>${x.lab ? this._labAnsicht(x, nr) : this._stoSzene(x, nr)}`;
    return (M[k] = `<svg class="stobi" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(alt)}">${innen}</svg>`.replace(/<defs>([\s\S]*?)<\/defs>/, (_, d) => "<defs>" + d.replace(/<(linear|radial)Gradient id="§(\w+)"[\s\S]*?<\/\1Gradient>/g, (z, q, w) => (innen.includes(`(#§${w})`) ? z : "")) + "</defs>").replaceAll("§", g));   /* nur die benutzten Verläufe behalten */
  }
