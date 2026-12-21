  /* ================= Gemeinsame Grafik-Bibliothek (HD-Symbolsatz) =================
     Ein Symbolsatz für Modul 1, 3, 4 und 19 (Konzepte „Neue Optik“). Alle Symbole im Raster 64 × 64,
     Licht von oben links, weiche Verläufe, Glanzkante und Bodenschatten. Gleiche Farben in hell und dunkel,
     nur Schatten und Rand passen sich über CSS-Variablen an (--gx-sh, --gx-rim).
     Aufruf:  this._gx("washer", 48)                  Symbol als <svg>
              this._gx("battery", 48, { lvl: 35 })    Zustände: on (aktiv/läuft), lvl (0–100), t (Text im Display)
              this._gxRing("washer", { pv: .6, bat: .25, net: .15 }, 72)   Herkunfts-Ring am Bild (Modul 4/19)
              this._gxPct({ pv: .6, bat: .25, net: .15 })                   Prozentzeile unter dem Bild (Modul 4)
              this._gxRest(runs, minuten)             „noch ~ Min.“ erst ab 3 gelernten Läufen (Modul 4)
              this._gxAlt("waschmaschine")            alter Bildname (Modul 19, Modul 4, Raumsymbole) → neues Symbol
     Die Schalter „wie bisher“ (classic, keep19) sind mit N6.2a entfernt. */
  _gxLib() {
    const K = this.constructor;
    if (K._GX) return K._GX;
    const st = (s) => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("");
    const lg = (id, s, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st(s)}</linearGradient>`;
    const rg = (id, s, cx = .35, cy = .3, r = .85) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${st(s)}</radialGradient>`;
    const sh = (rx = 21, cy = 58.5) => `<ellipse cx="32" cy="${cy}" rx="${rx}" ry="3.2" fill="var(--gx-sh,#000)" opacity=".22"/>`;
    const gl = (d) => `<path d="${d}" fill="#fff" opacity=".32"/>`;
    /* Wiederkehrende Materialien */
    const M = {
      white: [[0, "#ffffff"], [.55, "#eef2f6"], [1, "#c9d3de"]],
      steel: [[0, "#f1f5f9"], [.5, "#cbd5e1"], [1, "#8a99ab"]],
      dark: [[0, "#4b5563"], [.5, "#2b333d"], [1, "#151a20"]],
      glass: [[0, "#bae6fd"], [.5, "#38bdf8"], [1, "#0369a1"]],
      water: [[0, "#7dd3fc"], [1, "#0284c7"]],
      pv: [[0, "#3b5bdb"], [.6, "#1e3a8a"], [1, "#0f1f4d"]],
      gold: [[0, "#fff3b0"], [.45, "#fbbf24"], [1, "#b45309"]],
      fire: [[0, "#fde047"], [.45, "#fb923c"], [1, "#dc2626"]],
      green: [[0, "#86efac"], [.5, "#22c55e"], [1, "#15803d"]],
      teal: [[0, "#5eead4"], [.5, "#14b8a6"], [1, "#0f766e"]],
      red: [[0, "#fca5a5"], [.5, "#ef4444"], [1, "#991b1b"]],
      wood: [[0, "#e0a96d"], [1, "#8a5a2b"]],
    };
    /* Gerätegehäuse (Waschmaschine, Trockner, Spülmaschine): Körper, Bedienleiste, Glanz */
    const body = (q, x = 14, y = 6, w = 36, h = 50) => lg(q("b"), M.white, 0, 0, 1, 1) + sh(19) +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
      `<rect x="${x}" y="${y}" width="${w}" height="10" rx="6" fill="#e2e8f0"/><rect x="${x}" y="${y + 9}" width="${w}" height="1.2" fill="#94a3b8" opacity=".6"/>` +
      gl(`M${x + 3} ${y + 12} h4 v${h - 16} a3 3 0 0 1 -4 -3z`);
    const L = {
      /* ---------- Heizen & Raum (Modul 1) ---------- */
      thermostat: { n: "Thermostat", g: 1, f: (q, o) => lg(q("r"), M.steel, 0, 0, 1, 1) + lg(q("d"), [[0, "#0f2a2e"], [1, "#071417"]]) + lg(q("v"), M.gold) + sh(16) +
        `<rect x="27" y="47" width="10" height="10" rx="2" fill="url(#${q("v")})"/>` +
        (o.on ? `<circle cx="32" cy="27" r="25" fill="#fb923c" opacity=".22"/>` : "") +
        `<circle cx="32" cy="27" r="21" fill="url(#${q("r")})"/><circle cx="32" cy="27" r="16.5" fill="#f8fafc"/>` +
        `<rect x="21" y="20" width="22" height="14" rx="4" fill="url(#${q("d")})"/>` +
        `<text x="32" y="31" text-anchor="middle" font-size="9.5" font-weight="700" font-family="system-ui,sans-serif" fill="${o.on ? "#fdba74" : "#5eead4"}">${o.t || "21°"}</text>` +
        `<path d="M32 8 a19 19 0 0 1 17 10.5" fill="none" stroke="${o.on ? "#f97316" : "#94a3b8"}" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>` +
        gl("M16 20 a17 17 0 0 1 12 -11 a15 15 0 0 0 -9 14z") },
      radiator: { n: "Heizkörper", g: 1, f: (q, o) => { const on = o.on !== false;
        return lg(q("p"), on ? [[0, "#fed7aa"], [.5, "#fb923c"], [1, "#c2410c"]] : M.white, 0, 0, 1, 0) + lg(q("h"), [[0, "#f97316", 0], [1, "#f97316", .95]], 0, 1, 0, 0) + sh(22) +
        (on ? [20, 32, 44].map((x) => `<path d="M${x} 13 q-3 -3 0 -6 q3 -3 0 -6" fill="none" stroke="url(#${q("h")})" stroke-width="2.8" stroke-linecap="round"/>`).join("") : "") +
        `<rect x="8" y="16" width="48" height="5" rx="2.5" fill="${on ? "#ea580c" : "#cbd5e1"}"/><rect x="8" y="49" width="48" height="5" rx="2.5" fill="${on ? "#9a3412" : "#94a3b8"}"/>` +
        [10, 19.5, 29, 38.5, 48].map((x) => `<rect x="${x}" y="17" width="7" height="36" rx="3.5" fill="url(#${q("p")})"/><rect x="${x + 1.4}" y="20" width="1.6" height="30" rx=".8" fill="#fff" opacity="${on ? .45 : .9}"/>`).join("") +
        `<circle cx="55" cy="51" r="4" fill="${on ? "#fbbf24" : "#64748b"}" stroke="#fff" stroke-width="1.4"/>`; } },
      window: { n: "Fenster zu", g: 1, f: (q) => lg(q("f"), M.white, 0, 0, 1, 1) + lg(q("g"), [[0, "#e0f2fe"], [.4, "#7dd3fc"], [1, "#0ea5e9"]], 0, 0, .6, 1) + sh(22) +
        `<rect x="10" y="5" width="44" height="49" rx="4" fill="url(#${q("f")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        [[14, 9], [33.5, 9], [14, 31], [33.5, 31]].map(([x, y]) => `<rect x="${x}" y="${y}" width="16.5" height="19" rx="2" fill="url(#${q("g")})"/>` + gl(`M${x} ${y + 2} q0 -2 2 -2 h7 l-9 11z`)).join("") +
        `<rect x="7" y="54" width="50" height="4" rx="2" fill="#cbd5e1"/><rect x="49" y="28" width="2.4" height="7" rx="1.2" fill="#64748b"/>` },
      windowOpen: { n: "Fenster offen", g: 1, f: (q) => lg(q("f"), M.white, 0, 0, 1, 1) + lg(q("g"), [[0, "#e0f2fe"], [.4, "#7dd3fc"], [1, "#0ea5e9"]], 0, 0, .6, 1) + lg(q("s"), [[0, "#bae6fd"], [1, "#38bdf8"]], 0, 0, 1, 0) + sh(22) +
        `<rect x="8" y="5" width="30" height="49" rx="4" fill="url(#${q("f")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<rect x="12" y="9" width="22" height="41" rx="2" fill="#0b2536" opacity=".85"/>` +
        `<path d="M38 7 L56 12 V48 L38 53z" fill="url(#${q("f")})" stroke="#94a3b8" stroke-opacity=".7"/><path d="M41 12 L53 15.5 V44.5 L41 48z" fill="url(#${q("s")})"/>` + gl("M41 12 L46 13.4 L41 24z") +
        `<path d="M15 22 q6 -4 11 0 t11 0 M15 31 q6 -4 11 0 t11 0 M15 40 q6 -4 11 0" fill="none" stroke="#5eead4" stroke-width="2.4" stroke-linecap="round"/>` +
        `<rect x="5" y="54" width="54" height="4" rx="2" fill="#cbd5e1"/>` },
      flame: { n: "Heizen", g: 1, f: (q, o) => rg(q("a"), [[0, "#fb923c", .55], [1, "#fb923c", 0]], .5, .6, .5) + lg(q("o"), M.fire, 0, 0, 0, 1) + lg(q("i"), [[0, "#fffbeb"], [1, "#fde047"]]) + sh(13) +
        (o.on !== false ? `<circle cx="32" cy="36" r="26" fill="url(#${q("a")})"/>` : "") +
        `<path d="M32 4 C40 15 50 22 50 37 a18 18 0 0 1 -36 0 C14 28 19 22 23 17 C24 24 27 26 29 25 C27 17 29 10 32 4z" fill="url(#${q("o")})"/>` +
        `<path d="M32 28 C37 33 41 37 41 43 a9 9 0 0 1 -18 0 C23 38 27 35 28 32 C29 35 31 35 32 34 C31 32 31 30 32 28z" fill="url(#${q("i")})"/>` + gl("M22 26 C19 31 18 36 20 42 C17 36 18 30 22 26z") },
      frost: { n: "Frostschutz", g: 1, f: (q) => rg(q("b"), [[0, "#e0f2fe"], [1, "#7dd3fc", .25]], .5, .5, .55) + lg(q("s"), [[0, "#e0f2fe"], [1, "#38bdf8"]], 0, 0, 1, 1) +
        `<circle cx="32" cy="31" r="26" fill="url(#${q("b")})"/>` +
        [0, 60, 120].map((a) => `<g transform="rotate(${a} 32 31)"><path d="M32 8 V54 M26 12 L32 18 L38 12 M26 50 L32 44 L38 50 M27.5 21 L32 25 L36.5 21 M27.5 41 L32 37 L36.5 41" fill="none" stroke="url(#${q("s")})" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></g>`).join("") +
        `<path d="M32 24.5 L37.6 27.75 V34.25 L32 37.5 L26.4 34.25 V27.75z" fill="#fff" stroke="#38bdf8" stroke-width="1.6"/>` },
      eco: { n: "Absenkung", g: 1, f: (q) => lg(q("l"), M.green, 0, 0, 1, 1) + sh(15) +
        `<path d="M12 50 C10 26 26 9 54 8 C55 34 40 52 16 51z" fill="url(#${q("l")})"/>` +
        `<path d="M14 51 C24 40 33 31 46 18 M24 41 l-1 -8 M31 34 l9 1 M36 28 l-1 -7" fill="none" stroke="#dcfce7" stroke-width="2" stroke-linecap="round" opacity=".85"/>` + gl("M16 44 C16 28 27 15 46 11 C30 18 21 29 16 44z") },
      schedule: { n: "Heizplan", g: 1, f: (q) => lg(q("r"), M.teal, 0, 0, 1, 1) + lg(q("w"), M.white, 0, 0, 1, 1) + sh(18) +
        `<circle cx="32" cy="31" r="24" fill="url(#${q("r")})"/><circle cx="32" cy="31" r="19.5" fill="url(#${q("w")})"/>` +
        Array.from({ length: 12 }, (_, i) => `<rect x="31.2" y="13.5" width="1.6" height="${i % 3 ? 2.5 : 4}" rx=".8" fill="#64748b" transform="rotate(${i * 30} 32 31)"/>`).join("") +
        `<path d="M32 31 V19.5 M32 31 L40.5 35.5" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/><circle cx="32" cy="31" r="2.4" fill="#f97316"/>` + gl("M13 24 a20 20 0 0 1 13 -14 a18 18 0 0 0 -9 16z") },
      person: { n: "Anwesend", g: 1, f: (q) => lg(q("c"), M.teal, 0, 0, 1, 1) + lg(q("s"), [[0, "#fde7cf"], [1, "#e6b18a"]]) + lg(q("t"), [[0, "#334155"], [1, "#0f172a"]]) +
        `<circle cx="32" cy="32" r="26" fill="url(#${q("c")})"/><clipPath id="${q("k")}"><circle cx="32" cy="32" r="26"/></clipPath>` +
        `<g clip-path="url(#${q("k")})"><path d="M10 62 C11 46 20 40 32 40 S53 46 54 62z" fill="url(#${q("t")})"/><path d="M27 38 h10 v5 a5 5 0 0 1 -10 0z" fill="url(#${q("s")})"/></g>` +
        `<circle cx="32" cy="26" r="10.5" fill="url(#${q("s")})"/><path d="M21.5 25 C21 16 27 13.5 32 13.5 S43.5 16 42.5 25 C40 20 35 19 32 21 C29 19 24 20 21.5 25z" fill="#5b3a1f"/>` + gl("M10 26 a22 22 0 0 1 14 -18 a20 20 0 0 0 -11 20z") },
      vacation: { n: "Urlaub", g: 1, f: (q) => lg(q("c"), [[0, "#fdba74"], [.5, "#f97316"], [1, "#c2410c"]], 0, 0, 1, 1) + sh(20) +
        `<path d="M24 16 V10 a3 3 0 0 1 3 -3 h10 a3 3 0 0 1 3 3 v6" fill="none" stroke="#7c2d12" stroke-width="3.4"/>` +
        `<rect x="9" y="16" width="46" height="38" rx="7" fill="url(#${q("c")})"/><rect x="18" y="16" width="5" height="38" fill="#9a3412"/><rect x="41" y="16" width="5" height="38" fill="#9a3412"/>` +
        `<circle cx="32" cy="31" r="5" fill="#fde047"/><path d="M26 42 h12" stroke="#fff7ed" stroke-width="2.4" stroke-linecap="round"/>` + gl("M12 22 a5 5 0 0 1 5 -4 h2 v34 h-2 a5 5 0 0 1 -5 -5z") +
        `<rect x="14" y="54" width="6" height="3.5" rx="1.5" fill="#431407"/><rect x="44" y="54" width="6" height="3.5" rx="1.5" fill="#431407"/>` },
      humidity: { n: "Luftfeuchte", g: 1, f: (q) => lg(q("d"), [[0, "#bae6fd"], [.5, "#38bdf8"], [1, "#0369a1"]], 0, 0, 1, 1) + sh(15) +
        `<path d="M32 4 C41 16 50 26 50 37 a18 18 0 0 1 -36 0 C14 26 23 16 32 4z" fill="url(#${q("d")})"/>` +
        `<text x="32" y="44" text-anchor="middle" font-size="15" font-weight="800" font-family="system-ui,sans-serif" fill="#fff">%</text>` + gl("M21 28 C19 33 19 38 21 43 C16 38 17 32 21 28z") },
      dehumid: { n: "Luftentfeuchter", g: 1, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + lg(q("w"), M.water) + sh(16) +
        `<rect x="15" y="5" width="34" height="51" rx="7" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        [11, 15, 19].map((y) => `<rect x="21" y="${y}" width="22" height="2" rx="1" fill="#94a3b8"/>`).join("") +
        `<rect x="20" y="30" width="24" height="20" rx="3.5" fill="#dbeafe" stroke="#93c5fd"/><path d="M20.5 ${50 - (o.lvl != null ? o.lvl : 45) * .19} h23 V46.5 a3 3 0 0 1 -3 3 h-17 a3 3 0 0 1 -3 -3z" fill="url(#${q("w")})"/>` +
        `<circle cx="40" cy="25" r="1.8" fill="${o.on ? "#22c55e" : "#94a3b8"}"/>` + gl("M18 10 a4 4 0 0 1 3 -3 v46 a4 4 0 0 1 -3 -3z") +
        `<path d="M52 30 C56 36 58 39 58 42 a6 6 0 0 1 -12 0 C46 39 48 36 52 30z" fill="url(#${q("w")})" stroke="#fff" stroke-width="1.2"/>` },
      thermo: { n: "Messraum", g: 1, f: (q) => lg(q("g"), [[0, "#ffffff"], [1, "#dbe4ee"]], 0, 0, 1, 0) + lg(q("m"), [[0, "#fca5a5"], [1, "#dc2626"]], 0, 0, 1, 0) + sh(12) +
        `<rect x="25" y="4" width="14" height="40" rx="7" fill="url(#${q("g")})" stroke="#94a3b8"/><circle cx="32" cy="47" r="10" fill="url(#${q("g")})" stroke="#94a3b8"/>` +
        `<rect x="29.5" y="20" width="5" height="26" rx="2.5" fill="url(#${q("m")})"/><circle cx="32" cy="47" r="6.5" fill="url(#${q("m")})"/>` +
        [12, 18, 24, 30].map((y) => `<rect x="40" y="${y}" width="${y % 12 ? 4 : 6}" height="1.6" rx=".8" fill="#64748b"/>`).join("") + gl("M27 9 a5 5 0 0 1 3 -3 v34 h-3z") },
      presence: { n: "Präsenzmelder", g: 1, f: (q, o) => lg(q("d"), M.white, 0, 0, 0, 1) +
        `<rect x="10" y="5" width="44" height="4" rx="2" fill="#cbd5e1"/><path d="M18 9 h28 a14 14 0 0 1 -28 0z" fill="url(#${q("d")})" stroke="#94a3b8" stroke-opacity=".6"/>` +
        `<circle cx="32" cy="16" r="3" fill="${o.on !== false ? "#14b8a6" : "#64748b"}"/>` +
        [[30, 1], [39, .7], [48, .45]].map(([r, a]) => `<path d="M${32 - r * .62} ${9 + r * .78} a${r} ${r} 0 0 0 ${r * 1.24} 0" fill="none" stroke="#14b8a6" stroke-width="3" stroke-linecap="round" opacity="${o.on !== false ? a : .25}" transform="translate(0 ${r * .12})"/>`).join("") },
      heater: { n: "Elektroheizer", g: 1, f: (q, o) => { const st = Math.max(0, Math.min(3, o.stage != null ? o.stage : (o.on === false ? 0 : 2)));
        return lg(q("b"), M.steel, 0, 0, 1, 1) + lg(q("d"), [[0, "#1e293b"], [1, "#0f172a"]]) + sh(20) +
        `<rect x="9" y="12" width="46" height="38" rx="8" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<rect x="14" y="17" width="36" height="13" rx="3.5" fill="url(#${q("d")})"/>` +
        [0, 1, 2].map((i) => `<rect x="${17 + i * 10.5}" y="19.5" width="8" height="8" rx="2" fill="${i < st ? "#fb923c" : "#334155"}"/>`).join("") +
        `<text x="32" y="44" text-anchor="middle" font-size="10" font-weight="800" font-family="system-ui,sans-serif" fill="#334155">${o.t || (st ? "H" + st : "aus")}</text>` +
        `<rect x="14" y="50" width="6" height="5" rx="1.5" fill="#64748b"/><rect x="44" y="50" width="6" height="5" rx="1.5" fill="#64748b"/>` +
        (st ? `<circle cx="53" cy="12" r="7" fill="#f59e0b" stroke="#fff" stroke-width="1.6"/><path d="M54 7.5 L50.5 12.6 H53 L52 16.5 L55.6 11.3 H53z" fill="#fff"/>` : "") + gl("M12 16 a5 5 0 0 1 4 -3 v34 a5 5 0 0 1 -4 -3z"); } },
      /* ---------- Energie (Modul 3 und 19) ---------- */
      sun: { n: "Sonne", g: 2, f: (q) => rg(q("c"), [[0, "#fffbeb"], [.35, "#fde047"], [1, "#f59e0b"]], .4, .35, .75) + lg(q("r"), [[0, "#fbbf24"], [1, "#f97316"]]) + rg(q("a"), [[0, "#fde047", .45], [1, "#fde047", 0]], .5, .5, .5) +
        `<circle cx="32" cy="31" r="29" fill="url(#${q("a")})"/>` +
        Array.from({ length: 12 }, (_, i) => `<path d="M32 2.5 L35 11 H29z" fill="url(#${q("r")})" transform="rotate(${i * 30} 32 31)"/>`).join("") +
        `<circle cx="32" cy="31" r="15" fill="url(#${q("c")})"/>` + gl("M21 25 a12 12 0 0 1 9 -8 a10 10 0 0 0 -6 10z") },
      pvRoof: { n: "Solar Dach", g: 2, f: (q) => lg(q("p"), [[0, "#60a5fa"], [.45, "#2563eb"], [1, "#1e3a8a"]], 0, 0, 1, 1) + rg(q("s"), M.gold, .4, .35, .8) + lg(q("m"), M.steel) + sh(18) +
        `<circle cx="49" cy="13" r="8.5" fill="url(#${q("s")})"/><circle cx="49" cy="13" r="11.5" fill="#fbbf24" opacity=".22"/>` +
        `<path d="M30 42 L28 54 M38 41 L40 54" stroke="url(#${q("m")})" stroke-width="3" stroke-linecap="round"/><rect x="20" y="52.5" width="28" height="3.4" rx="1.7" fill="#64748b"/>` +
        `<path d="M10 22 L52 18 L48 42 L6 46z" fill="url(#${q("p")})" stroke="#e0e7ff" stroke-width="1.2" stroke-linejoin="round"/>` +
        `<path d="M8.4 34.2 L49.8 30 M24 20.6 L20.2 44.6 M38 19.3 L34.2 43.3" stroke="#dbeafe" stroke-width="1.1" opacity=".85"/>` + gl("M10 22 L24 20.7 L13 33z") },
      balcony: { n: "Balkon", g: 2, f: (q) => lg(q("p"), [[0, "#60a5fa"], [.45, "#2563eb"], [1, "#1e3a8a"]], 0, 0, 1, 1) + lg(q("m"), M.steel) + rg(q("s"), M.gold, .4, .35, .8) + sh(24) +
        `<path d="M12 10 L52 10 L48 33 L16 33z" fill="url(#${q("p")})" stroke="#e0e7ff" stroke-width="1.1"/>` +
        `<path d="M22 10 L23.5 33 M32 10 V33 M42 10 L40.5 33 M14 21.5 H50" stroke="#dbeafe" stroke-width=".9" opacity=".85"/>` + gl("M12 10 H23 L15.5 23z") +
        `<circle cx="54" cy="8" r="5.5" fill="url(#${q("s")})"/>` +
        `<rect x="6" y="36" width="52" height="4" rx="2" fill="url(#${q("m")})"/><rect x="6" y="52" width="52" height="4" rx="2" fill="url(#${q("m")})"/>` +
        [9, 18, 27, 36, 45, 53].map((x) => `<rect x="${x}" y="40" width="2.4" height="12" fill="#94a3b8"/>`).join("") },
      battery: { n: "Akku", g: 2, f: (q, o) => { const v = Math.max(0, Math.min(100, o.lvl != null ? o.lvl : 72)); const c = v < 15 ? M.red : [[0, "#c4b5fd"], [.5, "#8b5cf6"], [1, "#5b21b6"]];
        return lg(q("b"), M.white, 0, 0, 1, 1) + lg(q("l"), c, 0, 0, 1, 0) + sh(15) +
        `<rect x="26" y="3" width="12" height="5" rx="2" fill="#94a3b8"/><rect x="17" y="6.5" width="30" height="50" rx="7" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<rect x="21.5" y="12" width="21" height="39.5" rx="4" fill="#1e1b4b"/><rect x="23" y="${13.5 + 36.5 * (1 - v / 100)}" width="18" height="${36.5 * v / 100}" rx="2.8" fill="url(#${q("l")})"/>` +
        `<path d="M34 20 L27 32 H32 L30 42 L37 29 H32z" fill="#fff" opacity=".95"/>` + gl("M20 11 a4 4 0 0 1 3 -3 v46 a4 4 0 0 1 -3 -3z"); } },
      grid: { n: "Stromnetz", g: 2, f: (q) => lg(q("s"), [[0, "#94a3b8"], [1, "#475569"]]) + lg(q("b"), [[0, "#93c5fd"], [1, "#2563eb"]]) + sh(18) +
        `<path d="M30 4 L18 57 M30 4 L42 57 M22 40 L38 40 M24 30 L36 30 M26.5 19 L33.5 19 M22 40 L36 30 M38 40 L24 30 M24 30 L33.5 19 M36 30 L26.5 19 M18 57 L38 40 M42 57 L22 40" fill="none" stroke="url(#${q("s")})" stroke-width="2.4" stroke-linejoin="round"/>` +
        `<path d="M8 16 H52 M12 26 H48" stroke="#475569" stroke-width="3" stroke-linecap="round"/>` +
        [8, 52, 12, 48].map((x, i) => `<rect x="${x - 1.6}" y="${i < 2 ? 16 : 26}" width="3.2" height="5" rx="1" fill="#e2e8f0"/>`).join("") +
        `<path d="M56 24 L49 35 H54 L52 45 L60 32 H55z" fill="url(#${q("b")})"/>` },
      house: { n: "Haus", g: 2, f: (q, o) => lg(q("w"), [[0, "#5eead4"], [1, "#0d9488"]], 0, 0, 1, 1) + lg(q("r"), [[0, "#2dd4bf"], [1, "#0f766e"]], 0, 0, 1, 1) + lg(q("l"), [[0, "#fef9c3"], [1, "#fbbf24"]]) + sh(24) +
        `<rect x="12" y="29" width="40" height="27" fill="url(#${q("w")})"/><path d="M4 33 L32 7 L60 33 L55 35.5 L32 14.5 L9 35.5z" fill="url(#${q("r")})"/>` + gl("M32 7 L4 33 L9 35.5 L32 14.5z") +
        `<path d="M12 31 L32 13 L52 31 V34 L32 16 L12 34z" fill="#134e4a" opacity=".25"/>` +
        `<path d="M34 18 L28.5 27 H32 L30.5 33 L36 24.5 H32.5z" fill="url(#${q("l")})"/>` +
        `<rect x="27" y="40" width="10" height="16" rx="1.5" fill="#134e4a"/><circle cx="35" cy="48.5" r="1" fill="#fde68a"/>` +
        `<rect x="16" y="38" width="8" height="8" rx="1.5" fill="${o.on === false ? "#ccfbf1" : `url(#${q("l")})`}"/><rect x="40" y="38" width="8" height="8" rx="1.5" fill="${o.on === false ? "#ccfbf1" : `url(#${q("l")})`}"/>` },
      /* Modul 19 v0.7 (Konzept D2): weitere Haus-Bilder für die Mitte. Fenster leuchten nur, wenn o.on nicht false ist (abends). */
      houseGarage: { n: "Haus mit Garage", g: 2, f: (q, o) => { const win = o.on === false ? "#ccfbf1" : `url(#${q("l")})`;
        return lg(q("w"), [[0, "#5eead4"], [1, "#0d9488"]], 0, 0, 1, 1) + lg(q("r"), [[0, "#2dd4bf"], [1, "#0f766e"]], 0, 0, 1, 1) + lg(q("l"), [[0, "#fef9c3"], [1, "#fbbf24"]]) + lg(q("g"), [[0, "#99f6e4"], [1, "#14b8a6"]], 0, 0, 1, 1) + sh(28) +
        `<rect x="38" y="35" width="22" height="21" fill="url(#${q("g")})"/><path d="M36 36 L49 28 L62 36 L60 37.5 L49 30.8 L38 37.5z" fill="url(#${q("r")})"/>` +
        `<rect x="41" y="40" width="16" height="16" rx="1" fill="#134e4a"/>` + [43.5, 47, 50.5].map((y) => `<rect x="42" y="${y}" width="14" height="1.6" rx=".8" fill="#5eead4" opacity=".55"/>`).join("") +
        `<rect x="6" y="29" width="32" height="27" fill="url(#${q("w")})"/><path d="M1 32 L22 10 L43 32 L39 34 L22 16.5 L5 34z" fill="url(#${q("r")})"/>` + gl("M22 10 L1 32 L5 34 L22 16.5z") +
        `<path d="M6 31 L22 15 L38 31 V34 L22 18 L6 34z" fill="#134e4a" opacity=".25"/><path d="M24 18.5 L19.5 26 H22.5 L21 31 L25.5 24 H22.5z" fill="url(#${q("l")})"/>` +
        `<rect x="18" y="42" width="8" height="14" rx="1.2" fill="#134e4a"/><circle cx="24.4" cy="49.5" r=".9" fill="#fde68a"/>` +
        `<rect x="9" y="38" width="7" height="7" rx="1.2" fill="${win}"/><rect x="28" y="38" width="7" height="7" rx="1.2" fill="${win}"/>`; } },
      flat: { n: "Wohnung", g: 2, f: (q, o) => { const L = o.on === false ? null : [1, 4, 6, 9, 11]; let k = 0;
        return lg(q("w"), [[0, "#5eead4"], [1, "#0d9488"]], 0, 0, 1, 1) + lg(q("r"), [[0, "#2dd4bf"], [1, "#0f766e"]], 0, 0, 1, 1) + lg(q("l"), [[0, "#fef9c3"], [1, "#fbbf24"]]) + sh(22) +
        `<rect x="12" y="8" width="40" height="48" rx="2" fill="url(#${q("w")})"/><rect x="10" y="5" width="44" height="5" rx="1.5" fill="url(#${q("r")})"/>` + gl("M12 10 H22 L18 56 H12z") +
        [14, 24, 34].map((y) => [17, 29, 41].map((x) => { const i = k++; return `<rect x="${x}" y="${y}" width="6" height="6.5" rx="1" fill="${L && L.includes(i) ? `url(#${q("l")})` : "#ccfbf1"}"/>`; }).join("")).join("") +
        `<rect x="10" y="44" width="44" height="2" fill="#0f766e"/><rect x="27" y="47" width="10" height="9" rx="1" fill="#134e4a"/><circle cx="35" cy="51.5" r=".9" fill="#fde68a"/>` +
        `<rect x="16" y="48" width="7" height="5" rx="1" fill="${L ? `url(#${q("l")})` : "#ccfbf1"}"/><rect x="41" y="48" width="7" height="5" rx="1" fill="#ccfbf1"/>`; } },
      bungalow: { n: "Bungalow", g: 2, f: (q, o) => { const win = o.on === false ? "#ccfbf1" : `url(#${q("l")})`;
        return lg(q("w"), [[0, "#5eead4"], [1, "#0d9488"]], 0, 0, 1, 1) + lg(q("r"), [[0, "#2dd4bf"], [1, "#0f766e"]], 0, 0, 1, 1) + lg(q("l"), [[0, "#fef9c3"], [1, "#fbbf24"]]) + sh(29) +
        `<rect x="6" y="34" width="52" height="22" fill="url(#${q("w")})"/><path d="M1 37 L18 21 H46 L63 37 L59 38.5 L44 24.5 H20 L5 38.5z" fill="url(#${q("r")})"/>` + gl("M18 21 L1 37 L5 38.5 L20 24.5 H44 L46 21z") +
        `<path d="M6 36 L20 24 H44 L58 36 V38.5 L44 26.5 H20 L6 38.5z" fill="#134e4a" opacity=".25"/><path d="M33 26 L28.5 33 H31.5 L30 37.5 L34.5 31 H31.5z" fill="url(#${q("l")})"/>` +
        `<rect x="28" y="42" width="9" height="14" rx="1.2" fill="#134e4a"/><circle cx="35" cy="49.5" r=".9" fill="#fde68a"/>` +
        `<rect x="10" y="41" width="13" height="8" rx="1.2" fill="${win}"/><rect x="41" y="41" width="13" height="8" rx="1.2" fill="${win}"/><rect x="16" y="41" width="1.2" height="8" fill="#0f766e" opacity=".5"/><rect x="47" y="41" width="1.2" height="8" fill="#0f766e" opacity=".5"/>`; } },
      meter: { n: "Zähler", g: 2, f: (q) => lg(q("b"), M.white, 0, 0, 1, 1) + lg(q("d"), [[0, "#134e4a"], [1, "#042f2e"]]) + sh(18) +
        `<rect x="12" y="5" width="40" height="51" rx="6" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<rect x="17" y="12" width="30" height="14" rx="3" fill="url(#${q("d")})"/><text x="32" y="22.5" text-anchor="middle" font-size="7.5" font-weight="700" letter-spacing=".4" font-family="ui-monospace,monospace" fill="#5eead4">04217</text>` +
        `<circle cx="22" cy="34" r="2" fill="#ef4444"/><text x="26" y="36.5" font-size="6" font-family="system-ui,sans-serif" fill="#64748b">kWh</text>` +
        `<rect x="17" y="42" width="30" height="9" rx="2" fill="#e2e8f0"/><rect x="20" y="45" width="24" height="3" rx="1.5" fill="#94a3b8"/>` },
      euro: { n: "Kosten", g: 2, f: (q) => lg(q("c"), [[0, "#fde68a"], [.5, "#f59e0b"], [1, "#b45309"]], 0, 0, 0, 1) + lg(q("e"), [[0, "#fff3b0"], [1, "#fbbf24"]]) + sh(18) +
        [44, 34, 24].map((y) => `<rect x="12" y="${y}" width="40" height="10" rx="5" fill="url(#${q("c")})"/><ellipse cx="32" cy="${y + 3.2}" rx="20" ry="3.2" fill="#fde68a" opacity=".55"/>`).join("") +
        `<ellipse cx="32" cy="18" rx="20" ry="7.5" fill="#d97706"/><ellipse cx="32" cy="16" rx="20" ry="7.5" fill="url(#${q("e")})"/>` +
        `<text x="32" y="20" text-anchor="middle" font-size="11" font-weight="800" font-family="system-ui,sans-serif" fill="#92400e">€</text>` },
      car: { n: "Auto", g: 2, f: (q, o) => lg(q("b"), M.teal, 0, 0, 0, 1) + lg(q("g"), [[0, "#e0f2fe"], [1, "#7dd3fc"]], 0, 0, 1, 1) + rg(q("w"), M.steel, .5, .5, .6) + sh(27, 55) +
        `<path d="M32 2 L28.5 8.5 H31.5 L30 13.5 L35 6.5 H32z" fill="#facc15"/>` +
        `<path d="M4 42 L7 32 C8 29 10 28 13 27.5 L20 18 C22 15.5 24.5 14.5 28 14.5 H40 C43 14.5 45 15.5 47 18 L53 27 C57 28 60 30 60 34 V42 a3 3 0 0 1 -3 3 H7 a3 3 0 0 1 -3 -3z" fill="url(#${q("b")})"/>` +
        `<path d="M15 27.5 L21.5 19 C23 17.4 24.5 17 27 17 H31 V27.5z M34 17 H40 C42 17 43.5 17.6 45 19.5 L50 27.5 H34z" fill="url(#${q("g")})"/>` + gl("M7 33 C9 30 12 29 16 29 H58 C58 31 57 31.5 56 31.5 H8z") +
        `<rect x="5" y="35" width="5" height="3" rx="1.5" fill="#fef9c3"/><rect x="55" y="35" width="5" height="3" rx="1.5" fill="#fca5a5"/>` +
        [17, 47].map((x) => `<circle cx="${x}" cy="45" r="8.5" fill="#111827"/><circle cx="${x}" cy="45" r="4.8" fill="url(#${q("w")})"/>`).join("") +
        (o.on ? `<circle cx="32" cy="36" r="4.5" fill="#22c55e" stroke="#fff" stroke-width="1.2"/>` : "") },
      wallbox: { n: "Wallbox", g: 2, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + rg(q("d"), [[0, "#334155"], [1, "#0f172a"]], .45, .4, .7) + sh(14) +
        `<rect x="17" y="4" width="28" height="40" rx="9" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".6"/>` +
        `<circle cx="31" cy="18" r="8.5" fill="url(#${q("d")})"/><circle cx="31" cy="18" r="5.2" fill="none" stroke="${o.on ? "#2dd4bf" : "#38bdf8"}" stroke-width="2.4"/>` + (o.on ? `<circle cx="31" cy="18" r="12" fill="#2dd4bf" opacity=".18"/>` : "") +
        `<rect x="23" y="31" width="16" height="4" rx="2" fill="${o.on ? "#22c55e" : "#94a3b8"}"/>` + gl("M20 10 a6 6 0 0 1 4 -4 v34 a6 6 0 0 1 -4 -4z") +
        `<path d="M38 40 C40 50 46 52 50 50" fill="none" stroke="#1f2937" stroke-width="3.4" stroke-linecap="round"/><rect x="47" y="45" width="9" height="8" rx="2" fill="#334155"/>` },
      heatpump: { n: "Wärmepumpe", g: 2, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + rg(q("f"), [[0, "#334155"], [1, "#0f172a"]], .5, .5, .6) + sh(25) +
        `<rect x="5" y="10" width="54" height="42" rx="6" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<circle cx="25" cy="31" r="16" fill="url(#${q("f")})"/>` +
        [0, 120, 240].map((a) => `<path d="M25 31 C23 25 25 20 30 18 C30 23 28 27 25 31z" fill="#94a3b8" transform="rotate(${a + (o.on ? 20 : 0)} 25 31)"/>`).join("") +
        `<circle cx="25" cy="31" r="16" fill="none" stroke="#cbd5e1" stroke-width="1.4"/>` + [-8, -3, 2, 7].map((d) => `<path d="M${25 - 15.5} ${31 + d} H${25 + 15.5}" stroke="#cbd5e1" stroke-width=".6" opacity=".7"/>`).join("") +
        `<rect x="45" y="18" width="9" height="4" rx="1.5" fill="#cbd5e1"/><circle cx="49.5" cy="44" r="2" fill="${o.on ? "#22c55e" : "#94a3b8"}"/><rect x="10" y="52" width="6" height="4" fill="#64748b"/><rect x="48" y="52" width="6" height="4" fill="#64748b"/>` },
      /* Neu 2026.12.3n48: Bilder für die Modulleiste (Energie-Übersicht, Hausfluss, Musik) */
      energyMix: { n: "Energie-Übersicht", g: 2, f: (q) => rg(q("c"), [[0, "#334155"], [1, "#0f172a"]], .4, .35, .9) + lg(q("b"), [[0, "#fef08a"], [.5, "#facc15"], [1, "#ca8a04"]], 0, 0, 1, 1) + sh(18) +
        `<circle cx="32" cy="32" r="23" fill="url(#${q("c")})"/><g fill="none" stroke-width="7" stroke-linecap="butt"><path d="M32 13a19 19 0 0 1 17.8 25.6" stroke="#fbbf24"/><path d="M48.6 41.9A19 19 0 0 1 20.4 47" stroke="#a78bfa"/><path d="M17.6 44.2A19 19 0 0 1 30.2 13.1" stroke="#f87171"/></g>` +
        `<path d="M34.5 20 L24 35 H31 L29 45 L40 30 H33z" fill="url(#${q("b")})" stroke="#a16207" stroke-width=".9" stroke-linejoin="round"/>` + gl("M15 26a18 18 0 0 1 12-12.5l1 3a15 15 0 0 0-10 10.5z") },
      labs: { n: "Labs", g: 5, f: (q) => lg(q("g"), M.glass, 0, 0, 1, 1) + lg(q("l"), [[0, "#a7f3d0"], [.5, "#34d399"], [1, "#059669"]]) + sh(16) +
        `<path d="M25 6 h14 v4 h-2 v13 l13 23 a5 5 0 0 1 -4.4 7.4 H18.4 a5 5 0 0 1 -4.4 -7.4 l13 -23 V10 h-2z" fill="#e0f2fe" fill-opacity=".55" stroke="#94a3b8" stroke-width="1.4" stroke-linejoin="round"/>` +
        `<path d="M20.5 38 h23 l6.5 11.5 a3 3 0 0 1 -2.6 4.5 H16.6 a3 3 0 0 1 -2.6 -4.5z" fill="url(#${q("l")})"/><circle cx="28" cy="45" r="2.4" fill="#ecfdf5" opacity=".85"/><circle cx="36" cy="48.5" r="1.6" fill="#ecfdf5" opacity=".7"/><circle cx="33" cy="31" r="1.8" fill="#a7f3d0"/><circle cx="30" cy="24" r="1.2" fill="#a7f3d0" opacity=".8"/>` + gl("M29 12 h2 v12 l-8 14 h-2.6 l8.6 -15z") },
      addon: { n: "Addons", g: 5, f: (q) => lg(q("a"), [[0, "#c4b5fd"], [.5, "#8b5cf6"], [1, "#5b21b6"]], 0, 0, 1, 1) + lg(q("b"), [[0, "#93c5fd"], [.5, "#3b82f6"], [1, "#1e40af"]], 0, 0, 1, 1) + sh(20) +
        `<path d="M8 22 h10 a6 6 0 1 1 12 0 h10 v10 a6 6 0 1 0 0 12 v10 H8z" fill="url(#${q("b")})" stroke="#1e3a8a" stroke-opacity=".5"/>` +
        `<path d="M30 8 h22 v22 h-8 a6 6 0 1 0 -12 0 h-2z" fill="url(#${q("a")})" stroke="#4c1d95" stroke-opacity=".5"/>` + gl("M11 25 h5 v26 h-5z") + gl("M33 11 h4 v14 h-4z") },
      store: { n: "Store", g: 5, f: (q) => lg(q("w"), M.white, 0, 0, 1, 1) + lg(q("r"), [[0, "#5eead4"], [.5, "#14b8a6"], [1, "#0f766e"]]) + lg(q("d"), M.glass, 0, 0, 1, 1) + sh(22) +
        `<rect x="12" y="26" width="40" height="29" rx="3" fill="url(#${q("w")})" stroke="#94a3b8" stroke-opacity=".6"/>` +
        `<path d="M8 14 l4 -7 h40 l4 7 v6 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0z" fill="url(#${q("r")})"/>` +
        `<path d="M20 14 v6 a6 6 0 0 1 -12 0 v-6z M44 14 v6 a6 6 0 0 1 -12 0 v-6z" fill="#fff" opacity=".85"/><path d="M8 14 h48" stroke="#0f766e" stroke-width="1"/>` +
        `<rect x="17" y="32" width="14" height="12" rx="2" fill="url(#${q("d")})"/><rect x="36" y="32" width="11" height="23" rx="1.5" fill="#8a5a2b"/><circle cx="44" cy="44" r="1.2" fill="#fde68a"/>` + gl("M10 13 l3 -5 h6 l-3 5z") },
      bell: { n: "Meldungen", g: 5, f: (q) => lg(q("b"), M.gold, 0, 0, 1, 1) + sh(16) +
        `<path d="M32 6 a4 4 0 0 1 4 4 v1.6 a17 17 0 0 1 13 16.4 v10 l5 7 a2 2 0 0 1 -1.6 3.2 H11.6 a2 2 0 0 1 -1.6 -3.2 l5 -7 v-10 a17 17 0 0 1 13 -16.4 V10 a4 4 0 0 1 4 -4z" fill="url(#${q("b")})" stroke="#b45309" stroke-width="1.2" stroke-linejoin="round"/>` +
        `<path d="M25 51 a7 7 0 0 0 14 0z" fill="#92400e"/><rect x="12" y="44" width="40" height="3" rx="1.5" fill="#000" opacity=".12"/>` + gl("M24 20 a12 12 0 0 1 6-5 l1 3 a9 9 0 0 0-4.5 4z M19 26 h3 v14 h-3z") },
      flow: { n: "Hausfluss", g: 2, f: (q) => lg(q("w"), M.white, 0, 0, 1, 1) + lg(q("r"), [[0, "#f87171"], [1, "#b91c1c"]]) + sh(22) +
        `<g fill="none" stroke-width="4" stroke-linecap="round"><path d="M4 16 C14 16 16 30 24 32" stroke="#fbbf24"/><path d="M4 50 C14 50 16 38 24 36" stroke="#a78bfa"/><path d="M40 34 C48 34 52 26 60 26" stroke="#f87171"/><path d="M40 40 C48 40 52 48 60 48" stroke="#34d399"/></g>` +
        `<path d="M32 17 L46 29 V48 a2 2 0 0 1 -2 2 H20 a2 2 0 0 1 -2 -2 V29z" fill="url(#${q("w")})" stroke="#94a3b8" stroke-opacity=".6"/><path d="M14 31 L32 15 L50 31" fill="none" stroke="url(#${q("r")})" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<rect x="28" y="38" width="8" height="12" rx="1.5" fill="#8a5a2b"/><rect x="21" y="32" width="6" height="5" rx="1" fill="#7dd3fc"/><rect x="37" y="32" width="6" height="5" rx="1" fill="#7dd3fc"/><circle cx="4" cy="16" r="3" fill="#fbbf24"/><circle cx="4" cy="50" r="3" fill="#a78bfa"/>` },
      music: { n: "Musik", g: 4, f: (q) => lg(q("n"), [[0, "#f0abfc"], [.5, "#c026d3"], [1, "#701a75"]], 0, 0, 1, 1) + sh(18) +
        `<path d="M24 14 L50 8 V42" fill="none" stroke="url(#${q("n")})" stroke-width="5" stroke-linejoin="round"/><path d="M24 14 V48" fill="none" stroke="url(#${q("n")})" stroke-width="5"/><path d="M24 14 L50 8 V16 L24 22z" fill="url(#${q("n")})"/>` +
        `<ellipse cx="18" cy="49" rx="8" ry="6" transform="rotate(-20 18 49)" fill="url(#${q("n")})"/><ellipse cx="44" cy="43" rx="8" ry="6" transform="rotate(-20 44 43)" fill="url(#${q("n")})"/>` + gl("M13 46a6 5 -20 0 1 7-3.5l-1 1.6a4 3.4 -20 0 0-4.6 2.6z") + gl("M39 40a6 5 -20 0 1 7-3.5l-1 1.6a4 3.4 -20 0 0-4.6 2.6z") },
      bolt: { n: "Strom", g: 2, f: (q) => lg(q("b"), [[0, "#fef08a"], [.5, "#facc15"], [1, "#ca8a04"]], 0, 0, 1, 1) + sh(12) +
        `<path d="M37 3 L13 35 H29 L25 59 L51 25 H35z" fill="url(#${q("b")})" stroke="#a16207" stroke-width="1.2" stroke-linejoin="round"/>` + gl("M37 3 L13 35 H19 L35 12z") },
      lamp: { n: "Licht", g: 2, f: (q, o) => rg(q("a"), [[0, "#fde047", .55], [1, "#fde047", 0]], .5, .45, .5) + rg(q("g"), [[0, "#fffbeb"], [.6, "#fde68a"], [1, "#f59e0b"]], .4, .35, .8) + rg(q("x"), [[0, "#f8fafc"], [1, "#94a3b8"]], .4, .35, .8) + lg(q("s"), M.steel, 0, 0, 1, 0) +
        (o.on !== false ? `<circle cx="32" cy="24" r="28" fill="url(#${q("a")})"/>` : "") +
        `<path d="M32 4 a17 17 0 0 1 10 31 c-2 1.6 -3 3.5 -3 6 H25 c0 -2.5 -1 -4.4 -3 -6 A17 17 0 0 1 32 4z" fill="url(#${q(o.on !== false ? "g" : "x")})"/>` +
        `<rect x="24.5" y="41" width="15" height="11" rx="2.5" fill="url(#${q("s")})"/><path d="M24.5 45 H39.5 M24.5 48.5 H39.5" stroke="#64748b" stroke-width="1"/><path d="M28 52 h8 l-2 4 h-4z" fill="#475569"/>` + gl("M21 14 a13 13 0 0 1 8 -7 a11 11 0 0 0 -5 10z") },
      water: { n: "Wasser", g: 2, f: (q) => lg(q("t"), M.steel, 0, 0, 0, 1) + lg(q("d"), M.water) + sh(14) +
        `<rect x="6" y="14" width="10" height="12" rx="2" fill="url(#${q("t")})"/><path d="M14 16 H38 a10 10 0 0 1 10 10 V31 H40 V27 a3 3 0 0 0 -3 -3 H14z" fill="url(#${q("t")})"/>` +
        `<rect x="22" y="7" width="12" height="5" rx="2.5" fill="#ef4444"/><rect x="26.5" y="11" width="3" height="6" fill="#94a3b8"/><rect x="38" y="31" width="12" height="4" rx="1.5" fill="#64748b"/>` +
        `<path d="M44 38 C48 44 50 47 50 50 a6 6 0 0 1 -12 0 C38 47 40 44 44 38z" fill="url(#${q("d")})"/>` + gl("M10 16 h6 v2 H10z") },
      boiler: { n: "Warmwasser", g: 2, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 0) + rg(q("g"), [[0, "#fdba74"], [.6, "#f97316"], [1, "#c2410c"]], .4, .35, .8) + sh(15) +
        `<rect x="18" y="4" width="28" height="52" rx="13" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<path d="M18 17 a13 13 0 0 1 28 0 v3 H18z" fill="#1e3a5f"/>` +
        `<circle cx="32" cy="37" r="10" fill="url(#${q("g")})" stroke="#fff" stroke-width="1.6"/>` +
        `<text x="32" y="40.5" text-anchor="middle" font-size="9" font-weight="800" font-family="system-ui,sans-serif" fill="#fff">${o.t || "58°"}</text>` +
        `<rect x="22" y="56" width="4" height="3" rx="1" fill="#64748b"/><rect x="38" y="56" width="4" height="3" rx="1" fill="#64748b"/>` + gl("M21 18 a10 10 0 0 1 3 -8 v40 a10 10 0 0 1 -3 -5z") },
      forecast: { n: "Prognose", g: 2, f: (q) => lg(q("h"), [[0, "#a16207"], [1, "#3f2d10"]]) + rg(q("s"), M.gold, .4, .35, .8) +
        `<path d="M6 54 C14 30 22 18 32 18 C42 18 50 30 58 54z" fill="url(#${q("h")})" opacity=".9"/>` +
        `<path d="M6 54 C14 30 22 18 32 18 C42 18 50 30 58 54" fill="none" stroke="#fbbf24" stroke-width="2.6" stroke-dasharray="3 3.4" stroke-linecap="round"/>` +
        `<circle cx="32" cy="15" r="7" fill="url(#${q("s")})"/>` + [0, 60, 120, 180, 240, 300].map((a) => `<rect x="31" y="3" width="2" height="3.4" rx="1" fill="#f59e0b" transform="rotate(${a} 32 15)"/>`).join("") +
        `<rect x="4" y="53" width="56" height="3" rx="1.5" fill="#64748b"/>` },
      price: { n: "Strompreis", g: 2, f: (q) => lg(q("t"), [[0, "#7dd3fc"], [.5, "#38bdf8"], [1, "#0369a1"]], 0, 0, 1, 1) + sh(16) +
        `<g transform="rotate(38 32 32)"><path d="M14 18 H44 L56 32 L44 46 H14 a4 4 0 0 1 -4 -4 V22 a4 4 0 0 1 4 -4z" fill="url(#${q("t")})"/>` +
        `<circle cx="45" cy="32" r="3.2" fill="#0c4a6e"/><text x="27" y="37.5" text-anchor="middle" font-size="14" font-weight="800" font-family="system-ui,sans-serif" fill="#0c4a6e">ct</text>` +
        gl("M14 18 H40 L36 22 H14 a4 4 0 0 0 -4 4 V22 a4 4 0 0 1 4 -4z") + `</g><circle cx="14" cy="14" r="4" fill="#0f172a"/>` },
      /* ---------- Geräte (Modul 4) ---------- */
      washer: { n: "Waschmaschine", g: 3, f: (q, o) => lg(q("w"), M.water) + lg(q("c"), M.steel, 0, 0, 1, 1) + rg(q("g"), [[0, "#bae6fd"], [.6, "#38bdf8"], [1, "#0369a1"]], .4, .35, .8) + body(q) +
        `<circle cx="20" cy="11" r="2" fill="${o.on ? "#22c55e" : "#94a3b8"}"/><rect x="34" y="9" width="12" height="4" rx="1.5" fill="#0f172a"/>` +
        `<circle cx="32" cy="35" r="14.5" fill="url(#${q("c")})"/><circle cx="32" cy="35" r="11" fill="url(#${q("g")})"/>` +
        (o.on ? `<path d="M21 37 q5.5 -4 11 0 t11 0 a11 11 0 0 1 -22 0z" fill="url(#${q("w")})"/><path d="M21 37 q5.5 -4 11 0 t11 0" fill="none" stroke="#e0f2fe" stroke-width="1.2" opacity=".8"/>` : "") +
        `<path d="M24.5 28 a9 9 0 0 1 7 -3.6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>` },
      dryer: { n: "Trockner", g: 3, f: (q, o) => lg(q("c"), M.steel, 0, 0, 1, 1) + rg(q("d"), [[0, "#475569"], [1, "#0f172a"]], .4, .35, .8) + body(q) +
        `<circle cx="20" cy="11" r="2" fill="${o.on ? "#22c55e" : "#94a3b8"}"/><circle cx="40" cy="11" r="2.6" fill="#cbd5e1" stroke="#94a3b8"/>` +
        `<circle cx="32" cy="35" r="14.5" fill="url(#${q("c")})"/><circle cx="32" cy="35" r="11" fill="url(#${q("d")})"/>` +
        (o.on ? `<g opacity=".85"><path d="M24 38 q4 -8 9 -4 q-3 6 -9 4z" fill="#f97316"/><path d="M31 41 q6 -1 7 -8 q-6 1 -7 8z" fill="#a78bfa"/></g>` : "") +
        `<path d="M24.5 28 a9 9 0 0 1 7 -3.6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".45"/>` },
      dishwasher: { n: "Spülmaschine", g: 3, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + sh(19) +
        `<rect x="12" y="8" width="40" height="48" rx="6" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<rect x="12" y="8" width="40" height="9" rx="5" fill="#64748b"/><rect x="12" y="13" width="40" height="4" fill="#64748b"/>` +
        `<rect x="25" y="11" width="14" height="3" rx="1.5" fill="#e2e8f0"/><circle cx="46" cy="12.5" r="1.6" fill="${o.on ? "#22c55e" : "#cbd5e1"}"/>` +
        `<rect x="24" y="22" width="16" height="2.4" rx="1.2" fill="#94a3b8"/>` + [32, 38, 44].map((y) => `<rect x="18" y="${y}" width="28" height="1.6" rx=".8" fill="#cbd5e1"/>`).join("") +
        (o.on ? [[22, 29], [30, 33], [38, 29], [26, 40], [36, 40], [42, 35]].map(([x, y]) => `<path d="M${x} ${y} q2.6 3.6 0 5.4 q-2.6 -1.8 0 -5.4z" fill="#0ea5e9"/>`).join("") : "") +
        gl("M15 18 h4 v34 a3 3 0 0 1 -4 -3z") },
      fridge: { n: "Kühlschrank", g: 3, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + sh(16) +
        `<rect x="16" y="3" width="32" height="54" rx="6" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<rect x="16" y="20" width="32" height="1.6" fill="#94a3b8"/><rect x="42" y="8" width="2.8" height="8" rx="1.4" fill="#64748b"/><rect x="42" y="25" width="2.8" height="14" rx="1.4" fill="#64748b"/>` +
        `<path d="M26 7 V17 M21.7 9.5 L30.3 14.5 M21.7 14.5 L30.3 9.5" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>` +
        `<text x="27" y="44" text-anchor="middle" font-size="8" font-weight="800" font-family="system-ui,sans-serif" fill="#0369a1">${o.t || "4°"}</text>` +
        gl("M19 8 a4 4 0 0 1 3 -3 v50 a4 4 0 0 1 -3 -3z") + `<rect x="19" y="57" width="5" height="2" rx="1" fill="#64748b"/><rect x="40" y="57" width="5" height="2" rx="1" fill="#64748b"/>` },
      oven: { n: "Herd / Küche", g: 3, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + rg(q("i"), o.on ? [[0, "#fde047"], [.5, "#f97316"], [1, "#7c2d12"]] : [[0, "#334155"], [1, "#0f172a"]], .5, .45, .7) + sh(22) +
        (o.on !== false ? [22, 32, 42].map((x) => `<path d="M${x} 14 q-2.5 -2.5 0 -5 q2.5 -2.5 0 -5" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>`).join("") : "") +
        `<rect x="7" y="17" width="50" height="38" rx="6" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<rect x="7" y="17" width="50" height="9" rx="5" fill="#475569"/><rect x="7" y="22" width="50" height="4" fill="#475569"/>` +
        `<circle cx="14" cy="21.5" r="1.8" fill="#ef4444"/>` + [30, 37, 44].map((x) => `<rect x="${x}" y="20.5" width="4.5" height="2" rx="1" fill="#cbd5e1"/>`).join("") +
        `<rect x="13" y="31" width="38" height="18" rx="4" fill="url(#${q("i")})"/>` + gl("M13 33 a2 2 0 0 1 2 -2 h10 l-12 12z") },
      pool: { n: "Pool / Pumpe", g: 3, f: (q) => lg(q("w"), [[0, "#67e8f9"], [1, "#0891b2"]]) + lg(q("r"), M.white) + lg(q("m"), M.steel, 0, 0, 1, 0) + sh(27, 57) +
        `<path d="M3 30 H61 L56 54 H8z" fill="url(#${q("r")})"/><path d="M7 32 H57 L53 51 H11z" fill="url(#${q("w")})"/>` +
        `<path d="M9 38 q6 -3 12 0 t12 0 t12 0 t10 0 M11 45 q6 -3 12 0 t12 0 t12 0" fill="none" stroke="#cffafe" stroke-width="1.8" stroke-linecap="round" opacity=".85"/>` +
        `<path d="M16 33 V13 a5 5 0 0 1 10 0 M24 33 V15 M38 33 V13 a5 5 0 0 1 10 0 M46 33 V15" fill="none" stroke="url(#${q("m")})" stroke-width="3" stroke-linecap="round"/>` },
      pc: { n: "PC / Server", g: 3, f: (q, o) => lg(q("s"), [[0, "#818cf8"], [.55, "#3b82f6"], [1, "#0e7490"]], 0, 0, 1, 1) + lg(q("f"), M.dark, 0, 0, 0, 1) + lg(q("t"), M.white, 0, 0, 1, 0) + sh(25) +
        `<rect x="3" y="8" width="44" height="31" rx="4" fill="url(#${q("f")})"/><rect x="6" y="11" width="38" height="24" rx="2" fill="url(#${q("s")})"/>` + gl("M6 11 H24 L6 27z") +
        `<path d="M21 39 h8 l2 7 h-12z" fill="#64748b"/><rect x="13" y="46" width="24" height="3.5" rx="1.75" fill="#475569"/>` +
        `<rect x="50" y="14" width="11" height="36" rx="3" fill="url(#${q("t")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".6"/><rect x="53" y="19" width="5" height="1.6" rx=".8" fill="#94a3b8"/><rect x="53" y="23" width="5" height="1.6" rx=".8" fill="#94a3b8"/><circle cx="55.5" cy="43" r="1.6" fill="${o.on === false ? "#94a3b8" : "#22c55e"}"/>` },
      tvset: { n: "Fernseher", g: 3, f: (q, o) => lg(q("s"), o.on ? [[0, "#fda4af"], [.45, "#a855f7"], [1, "#1e3a8a"]] : [[0, "#334155"], [1, "#0b1220"]], 0, 0, 1, 1) + lg(q("f"), M.dark, 0, 0, 0, 1) + sh(20) +
        `<rect x="3" y="9" width="58" height="36" rx="3" fill="url(#${q("f")})"/><rect x="5.5" y="11.5" width="53" height="31" rx="1.5" fill="url(#${q("s")})"/>` + gl("M5.5 11.5 H28 L5.5 31z") +
        `<path d="M24 45 L20 54 M40 45 L44 54" stroke="#475569" stroke-width="3" stroke-linecap="round"/><rect x="16" y="53" width="32" height="3" rx="1.5" fill="#334155"/>` },
      workshop: { n: "Werkstatt", g: 3, f: (q) => lg(q("t"), M.wood, 0, 0, 0, 1) + lg(q("v"), [[0, "#fdba74"], [.5, "#f97316"], [1, "#9a3412"]], 0, 0, 1, 1) + lg(q("m"), M.steel) + sh(24) +
        `<rect x="6" y="34" width="52" height="7" rx="2" fill="url(#${q("t")})"/><rect x="10" y="41" width="5" height="16" rx="1.5" fill="#8a5a2b"/><rect x="49" y="41" width="5" height="16" rx="1.5" fill="#8a5a2b"/><rect x="10" y="49" width="44" height="3" fill="#6b4423"/>` +
        `<rect x="34" y="22" width="16" height="12" rx="2.5" fill="url(#${q("v")})"/><rect x="38" y="18" width="8" height="5" rx="1.5" fill="#475569"/><circle cx="46" cy="28" r="2" fill="#7c2d12"/>` +
        `<g transform="rotate(-35 22 20)"><rect x="20" y="10" width="4" height="22" rx="2" fill="#8a5a2b"/><rect x="14" y="6" width="16" height="7" rx="2" fill="url(#${q("m")})"/></g>` },
      plug: { n: "Steckdose", g: 3, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + rg(q("i"), [[0, "#f1f5f9"], [1, "#94a3b8"]], .5, .4, .7) + sh(21) +
        `<rect x="9" y="7" width="46" height="46" rx="15" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<circle cx="32" cy="30" r="15" fill="url(#${q("i")})"/><circle cx="25.5" cy="30" r="2.8" fill="#334155"/><circle cx="38.5" cy="30" r="2.8" fill="#334155"/>` +
        `<rect x="30.6" y="15" width="2.8" height="4" rx="1" fill="#cbd5e1"/><rect x="30.6" y="41" width="2.8" height="4" rx="1" fill="#cbd5e1"/>` +
        `<circle cx="50" cy="12" r="4" fill="${o.on ? "#22c55e" : "#475569"}" stroke="#fff" stroke-width="1.2"/>` + gl("M13 14 a6 6 0 0 1 5 -4 h8 l-13 16z") },
      /* ---------- Küchen- und Hausgeräte (Modul 4, 2026.11.3b34) – eigene, neutrale Zeichnungen ohne Marken ---------- */
      kitchenBot: { n: "Küchenmaschine", g: 3, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + lg(q("s"), M.steel, 0, 0, 1, 0) + rg(q("d"), o.on ? [[0, "#99f6e4"], [.6, "#14b8a6"], [1, "#0f766e"]] : [[0, "#475569"], [1, "#0f172a"]], .4, .35, .8) + sh(19) +
        (o.on ? [26, 33, 40].map((x) => `<path d="M${x} 9 q-2.4 -2.4 0 -4.6 q2.4 -2.3 0 -4.4" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>`).join("") : "") +
        `<path d="M19 30 L21.5 14 H42.5 L45 30z" fill="url(#${q("s")})" stroke="#64748b" stroke-opacity=".5"/><path d="M45 17 C52 17 53 27 46 28" fill="none" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>` +
        `<rect x="20" y="10" width="24" height="5" rx="2.5" fill="#e2e8f0" stroke="#94a3b8" stroke-opacity=".6"/><rect x="29" y="7" width="6" height="3.5" rx="1.5" fill="#94a3b8"/>` +
        `<path d="M13 57 L16 31 H48 L51 57z" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<circle cx="32" cy="43" r="7.5" fill="url(#${q("d")})" stroke="#cbd5e1" stroke-width="1.4"/>` +
        (o.on ? `<path d="M32 37.5 a5.5 5.5 0 1 1 -5.2 3.8" fill="none" stroke="#ccfbf1" stroke-width="1.6" stroke-linecap="round"/>` : "") +
        `<circle cx="44" cy="51" r="2.2" fill="#cbd5e1" stroke="#94a3b8"/>` + gl("M17 33 h4 l-2.4 21 h-3z") + gl("M23 15.5 h5 l-2 13 h-4.4z") },
      cookStation: { n: "Kochstation", g: 3, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + lg(q("p"), M.steel, 0, 0, 1, 0) + lg(q("g"), [[0, "#fde047"], [.5, "#fb923c"], [1, "#dc2626"]], 0, 0, 1, 0) + sh(25) +
        `<rect x="43" y="8" width="11" height="36" rx="4" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<rect x="25" y="8" width="29" height="7.5" rx="3.75" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<rect x="30.4" y="15" width="2.6" height="${o.on ? 19 : 16}" rx="1.3" fill="#64748b"/>` +
        (o.on ? `<path d="M26 34 h11" stroke="#475569" stroke-width="2.4" stroke-linecap="round"/>` + [22, 31, 40].map((x) => `<path d="M${x} 22 q-2 -2 0 -4 q2 -2 0 -4" fill="none" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`).join("") : "") +
        `<path d="M13 25 H45 V40 a4 4 0 0 1 -4 4 H17 a4 4 0 0 1 -4 -4z" fill="url(#${q("p")})" stroke="#64748b" stroke-opacity=".6"/><rect x="11" y="23.5" width="36" height="3" rx="1.5" fill="#cbd5e1"/>` +
        `<rect x="8" y="28" width="5" height="2.6" rx="1.3" fill="#64748b"/><rect x="45" y="28" width="5" height="2.6" rx="1.3" fill="#64748b"/>` +
        `<rect x="5" y="44" width="54" height="12" rx="5" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        (o.on ? `<rect x="14" y="44.2" width="30" height="1.6" rx=".8" fill="url(#${q("g")})"/>` : "") +
        `<circle cx="51" cy="50" r="3" fill="#e2e8f0" stroke="#94a3b8"/><rect x="9" y="48" width="10" height="4" rx="1.2" fill="#0f172a"/><rect x="10" y="49" width="${o.on ? 6 : 2}" height="2" rx=".6" fill="#2dd4bf"/>` + gl("M46 11 h3 v30 h-3z") },
      microwave: { n: "Mikrowelle", g: 3, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + rg(q("i"), o.on ? [[0, "#fef9c3"], [.55, "#fcd34d"], [1, "#b45309"]] : [[0, "#334155"], [1, "#0b1220"]], .45, .45, .75) + sh(26) +
        `<rect x="4" y="13" width="56" height="38" rx="5" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<rect x="8" y="17" width="37" height="30" rx="3" fill="url(#${q("i")})"/>` + (o.on ? `<ellipse cx="26.5" cy="40" rx="11" ry="2.6" fill="#fff" opacity=".55"/><rect x="21" y="32" width="11" height="7" rx="2" fill="#f97316"/>` : "") +
        `<rect x="49" y="18" width="8" height="5" rx="1.2" fill="#0f172a"/><text x="53" y="22" text-anchor="middle" font-size="3.6" font-weight="800" font-family="system-ui,sans-serif" fill="#2dd4bf">${o.on ? "1:30" : "0:00"}</text>` +
        [28, 33, 38].map((y) => `<rect x="49" y="${y}" width="8" height="2.6" rx="1.3" fill="#cbd5e1"/>`).join("") + `<circle cx="53" cy="44" r="2.4" fill="#94a3b8"/>` +
        gl("M8 17 h12 l-12 13z") + `<rect x="10" y="51" width="5" height="2.4" rx="1" fill="#64748b"/><rect x="49" y="51" width="5" height="2.4" rx="1" fill="#64748b"/>` },
      coffee: { n: "Kaffeemaschine", g: 3, f: (q, o) => lg(q("b"), M.steel, 0, 0, 1, 1) + lg(q("d"), M.dark, 0, 0, 0, 1) + lg(q("c"), M.white, 0, 0, 1, 0) + sh(20) +
        `<rect x="12" y="6" width="40" height="49" rx="5" fill="url(#${q("b")})" stroke="#64748b" stroke-opacity=".5"/><rect x="12" y="6" width="40" height="11" rx="5" fill="url(#${q("d")})"/>` +
        `<rect x="18" y="9.5" width="12" height="4" rx="1" fill="#0f172a"/><circle cx="40" cy="11.5" r="2.2" fill="${o.on ? "#22c55e" : "#94a3b8"}"/><circle cx="46" cy="11.5" r="2.2" fill="#cbd5e1"/>` +
        `<rect x="22" y="20" width="20" height="5" rx="2" fill="#475569"/><rect x="29" y="25" width="6" height="3" fill="#334155"/>` +
        (o.on ? `<rect x="31.2" y="28" width="1.6" height="10" fill="#7c2d12"/>` + [28, 36].map((x) => `<path d="M${x} 36 q-1.8 -1.8 0 -3.6 q1.8 -1.8 0 -3.6" fill="none" stroke="#e2e8f0" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>`).join("") : "") +
        `<path d="M24 38 H40 L38.5 47 a3 3 0 0 1 -3 2.4 h-7 a3 3 0 0 1 -3 -2.4z" fill="url(#${q("c")})" stroke="#94a3b8" stroke-opacity=".6"/><path d="M40 40 a3.6 3.6 0 0 1 0 6" fill="none" stroke="#cbd5e1" stroke-width="1.8"/>` +
        (o.on ? `<ellipse cx="32" cy="39.2" rx="7" ry="1.2" fill="#78350f"/>` : "") +
        `<rect x="16" y="50" width="32" height="3" rx="1.5" fill="#475569"/>` + gl("M15 18 h4 v34 a3 3 0 0 1 -4 -3z") },
      kettle: { n: "Wasserkocher", g: 3, f: (q, o) => lg(q("b"), M.steel, 0, 0, 1, 0) + lg(q("f"), M.dark, 0, 0, 0, 1) + sh(19) +
        (o.on ? [24, 31, 38].map((x) => `<path d="M${x} 13 q-2.4 -2.4 0 -4.8 q2.4 -2.4 0 -4.8" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round" opacity=".85"/>`).join("") : "") +
        `<path d="M44 22 C54 22 55 42 44 44" fill="none" stroke="#334155" stroke-width="4.5" stroke-linecap="round"/>` +
        `<path d="M18 19 H42 L45 52 H15z" fill="url(#${q("b")})" stroke="#64748b" stroke-opacity=".5"/><path d="M18 19 L11 15 L13 21 L18.5 23z" fill="#94a3b8"/>` +
        `<rect x="19" y="15" width="22" height="5" rx="2.5" fill="url(#${q("f")})"/>` +
        `<rect x="23" y="27" width="4" height="18" rx="2" fill="${o.on ? "#38bdf8" : "#cbd5e1"}" opacity="${o.on ? 1 : .8}"/>` +
        `<rect x="12" y="51" width="36" height="5" rx="2.5" fill="url(#${q("f")})"/><circle cx="43" cy="53.5" r="1.3" fill="${o.on ? "#38bdf8" : "#64748b"}"/>` + gl("M20 22 h4 l-1.5 27 h-4z") },
      airfryer: { n: "Heißluftfritteuse", g: 3, f: (q, o) => lg(q("b"), M.dark, 0, 0, 1, 1) + lg(q("w"), [[0, "#334155"], [1, "#111827"]], 0, 0, 0, 1) + sh(19) +
        `<rect x="14" y="5" width="36" height="51" rx="13" fill="url(#${q("b")})"/><rect x="21" y="10" width="22" height="9" rx="3" fill="#0b1220" stroke="#475569"/>` +
        `<text x="32" y="17" text-anchor="middle" font-size="6" font-weight="800" font-family="system-ui,sans-serif" fill="${o.on ? "#fb923c" : "#64748b"}">${o.t || (o.on ? "180°" : "– –")}</text>` +
        `<path d="M14 31 H50" stroke="#0b1220" stroke-width="1.6"/><path d="M15 32 H49 V43 a13 13 0 0 1 -13 13 H28 a13 13 0 0 1 -13 -13z" fill="url(#${q("w")})"/>` +
        `<rect x="24" y="38" width="16" height="5" rx="2.5" fill="#94a3b8"/>` + (o.on ? `<rect x="19" y="28" width="26" height="1.4" rx=".7" fill="#f97316" opacity=".9"/>` : "") +
        gl("M18 10 a8 8 0 0 1 6 -4 h3 l-9 18z") },
      freezer: { n: "Gefriertruhe", g: 3, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + lg(q("l"), [[0, "#e2e8f0"], [1, "#94a3b8"]], 0, 0, 0, 1) + sh(27) +
        `<rect x="5" y="25" width="54" height="31" rx="4" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/><rect x="4" y="20" width="56" height="8" rx="3" fill="url(#${q("l")})"/>` +
        `<rect x="26" y="29" width="12" height="3" rx="1.5" fill="#64748b"/>` +
        `<path d="M18 37 V51 M12 40.5 L24 47.5 M12 47.5 L24 40.5" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/>` +
        `<rect x="36" y="40" width="16" height="9" rx="2" fill="#0f172a"/><text x="44" y="46.8" text-anchor="middle" font-size="6" font-weight="800" font-family="system-ui,sans-serif" fill="#7dd3fc">${o.t || "-18°"}</text>` +
        `<circle cx="54" cy="24" r="1.6" fill="${o.on ? "#22c55e" : "#94a3b8"}"/>` + gl("M8 29 h4 v24 a3 3 0 0 1 -4 -3z") },
      iron: { n: "Bügeleisen", g: 3, f: (q, o) => lg(q("b"), [[0, "#a5f3fc"], [.5, "#06b6d4"], [1, "#0e7490"]], 0, 0, 1, 1) + lg(q("p"), M.steel, 0, 0, 1, 0) + sh(25, 57) +
        (o.on ? [16, 24, 32].map((x) => `<path d="M${x} 52 q-2 -2 0 -4" fill="none" stroke="#e2e8f0" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>`).join("") : "") +
        `<path d="M6 44 C6 30 20 22 38 22 H56 V44z" fill="url(#${q("b")})"/><path d="M5 44 H57 V48 H9 a4 4 0 0 1 -4 -4z" fill="url(#${q("p")})" stroke="#64748b" stroke-opacity=".5"/>` +
        `<path d="M30 22 C30 12 36 10 44 10 H54 a3 3 0 0 1 3 3 V22" fill="none" stroke="#334155" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<circle cx="44" cy="33" r="4" fill="#e2e8f0" stroke="#0e7490"/><path d="M44 30 v3" stroke="#0e7490" stroke-width="1.4" stroke-linecap="round"/>` +
        `<circle cx="20" cy="36" r="1.8" fill="${o.on ? "#f97316" : "#cffafe"}"/>` + gl("M12 38 C15 30 22 26 30 25 C23 28 18 32 16 38z") },
      aircon: { n: "Klimagerät", g: 3, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + sh(18) +
        `<path d="M46 40 C56 40 58 48 58 56" fill="none" stroke="#cbd5e1" stroke-width="6" stroke-linecap="round"/><path d="M46 40 C56 40 58 48 58 56" fill="none" stroke="#94a3b8" stroke-width="6" stroke-dasharray="1.4 2.2"/>` +
        `<rect x="17" y="5" width="30" height="51" rx="6" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        [10, 13.5, 17].map((y) => `<rect x="21" y="${y}" width="22" height="1.8" rx=".9" fill="#94a3b8"/>`).join("") +
        `<rect x="24" y="24" width="16" height="7" rx="1.5" fill="#0f172a"/><text x="32" y="29.5" text-anchor="middle" font-size="5" font-weight="800" font-family="system-ui,sans-serif" fill="#7dd3fc">${o.t || "22°"}</text>` +
        (o.on ? [[10, 12], [8, 18], [10, 24]].map(([x, y]) => `<path d="M${x + 6} ${y} q-4 -1.5 -8 0" fill="none" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/>`).join("") : "") +
        `<circle cx="32" cy="40" r="2.4" fill="${o.on ? "#22c55e" : "#cbd5e1"}"/><rect x="20" y="56" width="5" height="2.4" rx="1.2" fill="#475569"/><rect x="39" y="56" width="5" height="2.4" rx="1.2" fill="#475569"/>` + gl("M20 8 h3 v44 a3 3 0 0 1 -3 -3z") },
      ebike: { n: "E-Bike", g: 3, f: (q, o) => lg(q("f"), M.teal, 0, 0, 1, 1) + lg(q("a"), o.on ? M.green : M.dark, 0, 0, 1, 0) + sh(27, 58) +
        [14, 50].map((x) => `<circle cx="${x}" cy="44" r="10" fill="none" stroke="#1f2937" stroke-width="3.6"/><circle cx="${x}" cy="44" r="2.2" fill="#64748b"/>`).join("") +
        `<path d="M14 44 L25 26 H42 L50 44 M25 26 L33 44 H14 M40 20 L43 30" fill="none" stroke="url(#${q("f")})" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M22 22 h7" stroke="#334155" stroke-width="3" stroke-linecap="round"/><path d="M38 19 h6" stroke="#334155" stroke-width="3" stroke-linecap="round"/>` +
        `<g transform="rotate(-58 29 35)"><rect x="21" y="31.5" width="16" height="7" rx="2" fill="url(#${q("a")})" stroke="#0f172a" stroke-opacity=".5"/></g>` +
        (o.on ? `<path d="M29 12 l-3 6 h3 l-2 5 5 -7 h-3 l2 -4z" fill="#facc15" stroke="#a16207" stroke-width=".6"/>` : "") },
      aquarium: { n: "Aquarium", g: 3, f: (q, o) => lg(q("w"), [[0, "#a5f3fc"], [.6, "#22d3ee"], [1, "#0e7490"]]) + lg(q("l"), M.dark, 0, 0, 0, 1) + sh(27) +
        (o.on ? `<path d="M8 15 H56 L60 52 H4z" fill="#fef9c3" opacity=".16"/>` : "") +
        `<rect x="4" y="11" width="56" height="5" rx="2" fill="url(#${q("l")})"/>` +
        `<rect x="6" y="16" width="52" height="33" rx="2" fill="url(#${q("w")})" stroke="#cffafe" stroke-width="1.4" stroke-opacity=".8"/>` +
        `<path d="M12 49 C11 41 14 36 13 30 M16 49 C17 42 15 38 17 33 M50 49 C51 42 48 38 50 32" fill="none" stroke="#16a34a" stroke-width="2.4" stroke-linecap="round"/>` +
        `<path d="M27 30 c4 -4 10 -4 14 0 c-4 4 -10 4 -14 0z M41 30 l5 -3.5 v7z" fill="#fb923c"/><circle cx="31" cy="29.2" r=".9" fill="#0f172a"/>` +
        `<path d="M22 40 c2.5 -2.4 6 -2.4 8.5 0 c-2.5 2.4 -6 2.4 -8.5 0z M30.5 40 l3 -2 v4z" fill="#facc15"/>` +
        `<circle cx="38" cy="22" r="1.2" fill="#ecfeff" opacity=".8"/><circle cx="36" cy="25.5" r=".9" fill="#ecfeff" opacity=".8"/>` +
        `<rect x="6" y="45" width="52" height="4" fill="#d6b98c"/><rect x="3" y="49" width="58" height="6" rx="2" fill="url(#${q("l")})"/>` + gl("M8 18 h10 l-10 12z") },
      /* ---------- Startseite & Module (Konzept Startseite, Stufe 1) ---------- */
      weather: { n: "Wetter", g: 4, f: (q, o) => rg(q("s"), M.gold, .4, .35, .8) + lg(q("c"), [[0, "#ffffff"], [.6, "#e8eef5"], [1, "#a9b6c6"]]) + sh(20, 59) +
        `<g>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="39" y="3" width="3" height="6" rx="1.5" fill="#fbbf24" transform="rotate(${a} 40.5 19)"/>`).join("")}</g>` +
        `<circle cx="40.5" cy="19" r="10" fill="url(#${q("s")})"/>` +
        `<g fill="url(#${q("c")})"><circle cx="22" cy="40" r="10"/><circle cx="34" cy="33" r="13"/><circle cx="46" cy="41" r="9"/><rect x="12" y="40" width="43" height="13" rx="6.5"/></g>` +
        (o.frost ? `<g stroke="#38bdf8" stroke-width="2" stroke-linecap="round">${[[20, 46], [33, 47], [45, 46]].map(([x, y]) => `<path d="M${x} ${y - 4} v8 M${x - 3.5} ${y - 2} l7 4 M${x - 3.5} ${y + 2} l7 -4"/>`).join("")}</g>` : "") +
        gl("M14 40 a8 8 0 0 1 9 -8 a11 11 0 0 1 5 -6 a12 12 0 0 0 -8 12 a7 7 0 0 0 -6 2z") },
      fan: { n: "Lüftung", g: 4, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + lg(q("v"), M.teal, 0, 0, 1, 1) + sh(20) +
        `<circle cx="32" cy="30" r="25" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/><circle cx="32" cy="30" r="19.5" fill="#0f2a2e" opacity=".14"/>` +
        [20, 140, 260].map((a) => `<ellipse cx="32" cy="19.5" rx="5.8" ry="10.5" fill="url(#${q("v")})" transform="rotate(${a} 32 30)"/>`).join("") +
        `<circle cx="32" cy="30" r="4.6" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.2"/>` + gl("M11 24 a22 22 0 0 1 13 -16 a20 20 0 0 0 -10 18z") },
      shutter: { n: "Rollläden", g: 4, f: (q) => lg(q("f"), M.white, 0, 0, 1, 1) + lg(q("g"), [[0, "#e0f2fe"], [.5, "#7dd3fc"], [1, "#0ea5e9"]], 0, 0, .6, 1) + lg(q("s"), [[0, "#e2e8f0"], [1, "#94a3b8"]]) + sh(22) +
        `<rect x="10" y="7" width="44" height="47" rx="4" fill="url(#${q("f")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/><rect x="14" y="13" width="36" height="37" rx="2" fill="url(#${q("g")})"/>` +
        [0, 1, 2, 3, 4].map((i) => `<rect x="14" y="${13 + i * 4.8}" width="36" height="4.4" rx="1" fill="url(#${q("s")})"/><rect x="14" y="${16.6 + i * 4.8}" width="36" height=".8" fill="#64748b" opacity=".45"/>`).join("") +
        `<rect x="9" y="4" width="46" height="9" rx="3" fill="#cbd5e1"/><rect x="9" y="11.5" width="46" height="1.5" fill="#94a3b8"/><rect x="7" y="54" width="50" height="4" rx="2" fill="#cbd5e1"/>` +
        gl("M16 39 h6 l-8 9z") },
      garden: { n: "Garten", g: 4, f: (q) => lg(q("l"), M.green, 0, 0, 1, 1) + lg(q("e"), M.wood) + lg(q("w"), M.water) + sh(23, 58) +
        `<path d="M7 56 Q32 40 57 56z" fill="url(#${q("e")})"/><path d="M32 51 V24" stroke="#15803d" stroke-width="3.2" stroke-linecap="round"/>` +
        `<path d="M32 40 C19 40 12 32 12 22 C24 22 32 29 32 40z" fill="url(#${q("l")})"/><path d="M32 31 C43 31 51 23 51 11 C40 11 32 18 32 31z" fill="url(#${q("l")})"/>` +
        `<path d="M15 24 C20 25 26 29 30 36" fill="none" stroke="#166534" stroke-width="1.2" opacity=".6"/><path d="M49 13 C44 15 38 21 34 28" fill="none" stroke="#166534" stroke-width="1.2" opacity=".6"/>` +
        `<path d="M51 33 c-3.4 4.4 -4.6 6.6 -4.6 8.6 a4.6 4.6 0 0 0 9.2 0 c0 -2 -1.2 -4.2 -4.6 -8.6z" fill="url(#${q("w")})"/>` + gl("M14 23 C20 24 25 27 28 32 C22 31 16 28 14 23z") },
      smoke: { n: "Rauchmelder", g: 4, f: (q, o) => rg(q("b"), [[0, "#ffffff"], [.7, "#e7edf3"], [1, "#a3b1c2"]], .4, .3, .85) + sh(22) +
        (o.alarm ? `<circle cx="32" cy="30" r="29" fill="#ef4444" opacity=".2"/>` : "") +
        `<circle cx="32" cy="30" r="25" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/><circle cx="32" cy="30" r="17" fill="none" stroke="#cbd5e1" stroke-width="1.6"/>` +
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => `<rect x="31" y="17.5" width="2" height="5" rx="1" fill="#94a3b8" transform="rotate(${i * 30} 32 30)"/>`).join("") +
        `<circle cx="32" cy="30" r="5.5" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/><circle cx="46" cy="17" r="2.8" fill="${o.alarm ? "#ef4444" : o.off ? "#64748b" : "#22c55e"}" stroke="#fff" stroke-width="1"/>` +
        gl("M11 24 a22 22 0 0 1 13 -16 a20 20 0 0 0 -10 18z") },
      wrench: { n: "Wartung", g: 4, f: (q) => lg(q("s"), M.steel, 0, 0, 1, 1) + sh(18) +
        `<mask id="${q("m")}"><rect width="64" height="64" fill="#fff"/><rect x="28.5" y="0" width="7" height="13" rx="1.5" fill="#000" transform="rotate(45 32 32)"/></mask>` +
        `<g transform="rotate(45 32 32)" mask="url(#${q("m")})"><circle cx="32" cy="12" r="11" fill="url(#${q("s")})" stroke="#64748b" stroke-opacity=".6"/><rect x="28" y="18" width="8" height="38" rx="4" fill="url(#${q("s")})" stroke="#64748b" stroke-opacity=".6"/><circle cx="32" cy="50" r="2" fill="#64748b"/></g>` +
        gl("M19 30 l12 -12 l2 2 l-12 12z") },
      bin: { n: "Mülltonne", g: 4, f: (q, o) => { const c = o.col || "#475569";
        return lg(q("b"), [[0, c], [.5, c], [1, "#0f172a"]], 0, 0, 1, 0) + sh(19) +
        `<path d="M17 16 h30 l-3 37 a3 3 0 0 1 -3 3 h-18 a3 3 0 0 1 -3 -3z" fill="url(#${q("b")})"/>` +
        [25, 32, 39].map((x) => `<rect x="${x - 1}" y="22" width="2" height="28" rx="1" fill="#000" opacity=".18"/>`).join("") +
        `<rect x="13" y="10" width="38" height="7" rx="3" fill="${c}"/><rect x="13" y="10" width="38" height="7" rx="3" fill="#000" opacity=".25"/><rect x="26" y="6" width="12" height="5" rx="2" fill="#1f2937"/>` +
        `<circle cx="20" cy="55" r="4.2" fill="#111827" stroke="#64748b" stroke-width="1.2"/>` + gl("M20 19 h4 l-2 32 h-2z"); } },
      robot: { n: "Saugroboter", g: 4, f: (q, o) => rg(q("b"), [[0, "#ffffff"], [.7, "#e7edf3"], [1, "#a3b1c2"]], .4, .3, .9) + sh(26, 58) +
        `<ellipse cx="32" cy="40" rx="27" ry="16" fill="#1f2937"/><ellipse cx="32" cy="35" rx="27" ry="16" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<path d="M8 38 a24 13 0 0 0 48 0" fill="none" stroke="#94a3b8" stroke-width="1.4" opacity=".7"/>` +
        `<rect x="24" y="25" width="16" height="6" fill="#94a3b8"/><ellipse cx="32" cy="31" rx="8" ry="3.4" fill="#94a3b8"/><ellipse cx="32" cy="25" rx="8" ry="3.6" fill="#e2e8f0" stroke="#94a3b8" stroke-width=".8"/>` +
        `<circle cx="32" cy="42" r="1.9" fill="${o.on ? "#22c55e" : "#64748b"}"/>` + gl("M10 30 a24 14 0 0 1 14 -9 a22 12 0 0 0 -10 11z") },
      shield: { n: "Alarm", g: 4, f: (q, o) => { const k = o.k || "ok", c = k === "bad" ? M.red : k === "off" ? M.steel : M.teal;
        return lg(q("s"), c, 0, 0, 1, 1) + sh(17) +
        `<path d="M32 5 L52 13 V30 C52 44 43 53 32 58 C21 53 12 44 12 30 V13z" fill="url(#${q("s")})"/>` +
        `<path d="M32 10 L47 16 V30 C47 41 40 48 32 52.5 C24 48 17 41 17 30 V16z" fill="#fff" opacity=".14"/>` +
        (k === "bad" ? `<path d="M32 21 v14" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/><circle cx="32" cy="43" r="2.6" fill="#fff"/>`
          : `<path d="M23.5 31 l6 6 l11.5 -13" stroke="#fff" stroke-width="4.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`) +
        gl("M15 15 L30 9 V12 L18 17 V30 C18 37 21 42 25 46 C18 42 15 36 15 30z"); } },
      /* Einstellungen 3.0: Symbole im selben Stil (Übersicht, Module, Darstellung, Sponsor, Sensoren, Sichern, Gerät, Sicherung, Phasen) */
      gauge: { n: "Übersicht", g: 5, f: (q) => `<defs><linearGradient id="${q("ga")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0f2fe"/><stop offset="1" stop-color="#7dd3fc"/></linearGradient><linearGradient id="${q("gb")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#334155"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="20" ry="3.2" fill="#000" opacity=".22"/><circle cx="32" cy="34" r="22" fill="url(#${q("gb")})"/><path d="M14 38a18 18 0 0 1 36 0" fill="none" stroke="#1e293b" stroke-width="6"/><path d="M14 38a18 18 0 0 1 9-15.6" fill="none" stroke="#f87171" stroke-width="6"/><path d="M23 22.4a18 18 0 0 1 18 0" fill="none" stroke="#fbbf24" stroke-width="6"/><path d="M41 22.4A18 18 0 0 1 50 38" fill="none" stroke="#4ade80" stroke-width="6"/><path d="M32 38 44 26" stroke="url(#${q("ga")})" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="38" r="4.5" fill="#e2e8f0"/><path d="M16 22a20 20 0 0 1 14-8" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none" stroke-linecap="round"/>` },
      palette: { n: "Darstellung", g: 5, f: (q) => `<defs><linearGradient id="${q("pa")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde7c8"/><stop offset="0.6" stop-color="#e8b87a"/><stop offset="1" stop-color="#a8723a"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="20" ry="3.2" fill="#000" opacity=".22"/><path d="M32 8C18 8 8 18 8 31c0 12 9 21 20 21 4 0 6-2 6-5 0-4-3-4-3-8 0-3 2-5 6-5h7c7 0 12-5 12-11C56 15 45 8 32 8z" fill="url(#${q("pa")})"/><circle cx="20" cy="30" r="5" fill="#ef4444"/><circle cx="25" cy="18.5" r="5" fill="#f59e0b"/><circle cx="37" cy="16" r="5" fill="#22c55e"/><circle cx="47" cy="23" r="5" fill="#3b82f6"/><circle cx="20" cy="41" r="4" fill="#a855f7"/><path d="M14 20c3-6 9-10 17-10" stroke="#fff" stroke-opacity=".5" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
      modules: { n: "Module", g: 5, f: (q) => `<defs><linearGradient id="${q("m1")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdba74"/><stop offset="1" stop-color="#ea580c"/></linearGradient><linearGradient id="${q("m2")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde047"/><stop offset="1" stop-color="#ca8a04"/></linearGradient><linearGradient id="${q("m3")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#67e8f9"/><stop offset="1" stop-color="#0891b2"/></linearGradient><linearGradient id="${q("m4")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c4b5fd"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="20" ry="3.2" fill="#000" opacity=".22"/><rect x="10" y="9" width="20" height="20" rx="5" fill="url(#${q("m1")})"/><rect x="34" y="9" width="20" height="20" rx="5" fill="url(#${q("m2")})"/><rect x="10" y="33" width="20" height="20" rx="5" fill="url(#${q("m3")})"/><rect x="34" y="33" width="20" height="20" rx="5" fill="url(#${q("m4")})"/><g fill="#fff" opacity=".35"><rect x="12" y="11" width="16" height="5" rx="2.5"/><rect x="36" y="11" width="16" height="5" rx="2.5"/><rect x="12" y="35" width="16" height="5" rx="2.5"/><rect x="36" y="35" width="16" height="5" rx="2.5"/></g>` },
      star: { n: "Sponsor", g: 5, f: (q) => `<defs><linearGradient id="${q("st")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.45" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="19" ry="3.2" fill="#000" opacity=".22"/><path d="M32 6l7.6 15.4 17 2.5-12.3 12 2.9 16.9L32 44.8l-15.2 8 2.9-16.9-12.3-12 17-2.5z" fill="url(#${q("st")})" stroke="#92400e" stroke-width="1.5" stroke-linejoin="round"/><path d="M32 12l5 10.2 9 1.4" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
      sensor: { n: "Sensor", g: 5, f: (q) => `<defs><linearGradient id="${q("se")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient><linearGradient id="${q("sg")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5eead4"/><stop offset="1" stop-color="#0f766e"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="16" ry="3.2" fill="#000" opacity=".22"/><rect x="20" y="20" width="24" height="32" rx="7" fill="url(#${q("se")})"/><circle cx="32" cy="32" r="5" fill="url(#${q("sg")})"/><rect x="26" y="42" width="12" height="3" rx="1.5" fill="#94a3b8"/><g fill="none" stroke="#2dd4bf" stroke-width="3" stroke-linecap="round"><path d="M14 18a24 24 0 0 0 0 28" opacity=".55"/><path d="M50 18a24 24 0 0 1 0 28" opacity=".55"/><path d="M20 10a32 32 0 0 1 24 0" opacity=".9"/></g><rect x="22" y="22" width="8" height="12" rx="3" fill="#fff" opacity=".6"/>` },
      backup: { n: "Sichern", g: 5, f: (q) => `<defs><linearGradient id="${q("bc")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0f2fe"/><stop offset="1" stop-color="#93c5fd"/></linearGradient><linearGradient id="${q("bd")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#64748b"/><stop offset="1" stop-color="#1e293b"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="21" ry="3.2" fill="#000" opacity=".22"/><path d="M18 36h-2a10 10 0 0 1-1-20 15 15 0 0 1 28.5-3.5A11 11 0 0 1 48 36h-2" fill="url(#${q("bc")})"/><rect x="16" y="34" width="32" height="20" rx="5" fill="url(#${q("bd")})"/><rect x="20" y="39" width="18" height="3" rx="1.5" fill="#94a3b8"/><circle cx="42" cy="40.5" r="2" fill="#4ade80"/><rect x="20" y="46" width="24" height="3" rx="1.5" fill="#475569"/><path d="M32 30V18m-5 5 5-5 5 5" stroke="#1d4ed8" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 18a12 12 0 0 1 10-6" stroke="#fff" stroke-opacity=".7" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
      fuse: { n: "Sicherung", g: 5, f: (q) => `<defs><linearGradient id="${q("fu")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset="1" stop-color="#94a3b8"/></linearGradient><linearGradient id="${q("fk")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fef3c7"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="14" ry="3.2" fill="#000" opacity=".22"/><rect x="22" y="6" width="20" height="9" rx="2.5" fill="url(#${q("fu")})"/><rect x="22" y="47" width="20" height="9" rx="2.5" fill="url(#${q("fu")})"/><rect x="20" y="14" width="24" height="34" rx="6" fill="url(#${q("fk")})" stroke="#b45309" stroke-width="1.5"/><path d="M28 22h8l-6 8h7l-9 11 3-8h-6z" fill="#7c2d12"/><rect x="23" y="17" width="6" height="26" rx="3" fill="#fff" opacity=".45"/>` },
      phases: { n: "Phasen", g: 5, f: (q) => `<defs><linearGradient id="${q("ph")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#334155"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="21" ry="3.2" fill="#000" opacity=".22"/><rect x="8" y="10" width="48" height="44" rx="10" fill="url(#${q("ph")})"/><g fill="none" stroke-width="3.5" stroke-linecap="round"><path d="M13 24c4-8 8-8 12 0s8 8 12 0 8-8 12 0" stroke="#f87171"/><path d="M13 33c4-8 8-8 12 0s8 8 12 0 8-8 12 0" stroke="#fbbf24"/><path d="M13 42c4-8 8-8 12 0s8 8 12 0 8-8 12 0" stroke="#60a5fa"/></g><path d="M12 14h40" stroke="#fff" stroke-opacity=".2" stroke-width="2" stroke-linecap="round"/>` },
      more: { n: "Weitere", g: 5, f: (q) => `<defs><linearGradient id="${q("mo")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2e8f0"/><stop offset="1" stop-color="#64748b"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="18" ry="3.2" fill="#000" opacity=".22"/><circle cx="16" cy="32" r="7" fill="url(#${q("mo")})"/><circle cx="32" cy="32" r="7" fill="url(#${q("mo")})"/><circle cx="48" cy="32" r="7" fill="url(#${q("mo")})"/>` },
      tablet: { n: "Tablet", g: 5, f: (q) => `<defs><linearGradient id="${q("tb")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#475569"/><stop offset="1" stop-color="#0f172a"/></linearGradient><linearGradient id="${q("ts")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0c4a6e"/><stop offset="1" stop-color="#164e63"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="18" ry="3.2" fill="#000" opacity=".22"/><rect x="12" y="6" width="40" height="50" rx="7" fill="url(#${q("tb")})"/><rect x="16" y="11" width="32" height="38" rx="3" fill="url(#${q("ts")})"/><rect x="19" y="15" width="12" height="9" rx="2" fill="#fbbf24"/><rect x="33" y="15" width="12" height="9" rx="2" fill="#2dd4bf"/><rect x="19" y="27" width="26" height="9" rx="2" fill="#60a5fa"/><rect x="19" y="39" width="26" height="6" rx="2" fill="#a78bfa"/><circle cx="32" cy="52.5" r="1.6" fill="#94a3b8"/>` },
      people: { n: "Personen", g: 4, f: (q) => lg(q("a"), M.teal, 0, 0, 1, 1) + lg(q("b"), [[0, "#a5b4fc"], [1, "#4f46e5"]], 0, 0, 1, 1) + lg(q("s"), [[0, "#fde7cf"], [1, "#e6b18a"]]) + sh(25) +
        `<path d="M29 57 C30 45 35 39 44 39 S58 45 59 57z" fill="url(#${q("b")})"/><circle cx="44" cy="28" r="8" fill="url(#${q("s")})"/><path d="M36 27 C36 20 40 18.5 44 18.5 S52 20 52 27 C50 23.5 47 23 44 24.5 C41 23 38 23.5 36 27z" fill="#3f2a17"/>` +
        `<path d="M5 58 C6 45 13 38.5 23 38.5 S40 45 41 58z" fill="url(#${q("a")})"/><circle cx="23" cy="25.5" r="9.5" fill="url(#${q("s")})"/><path d="M13.5 25 C13 16.5 18.5 14 23 14 S33 16.5 32.5 25 C30 20.5 26 20 23 21.6 C20 20 16 20.5 13.5 25z" fill="#5b3a1f"/>` +
        gl("M8 52 C9 46 13 42 18 41 C14 44 11 48 10 54z") },
      /* Kopfleiste in next (2026.12.2n51): Chat, E-Mail, Einstellungen, Anpassen, Kopieren – im gleichen Stil wie Modul 19 */
      chat: { n: "Chat", g: 5, f: (q) => `<defs><linearGradient id="${q("cb")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5eead4"/><stop offset=".5" stop-color="#14b8a6"/><stop offset="1" stop-color="#0f766e"/></linearGradient><linearGradient id="${q("cd")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0f2fe"/><stop offset="1" stop-color="#7dd3fc"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="19" ry="3.2" fill="var(--gx-sh,#000)" opacity=".22"/><path d="M30 6h22a7 7 0 0 1 7 7v12a7 7 0 0 1-7 7h-2l1 7-8-7H30a7 7 0 0 1-7-7V13a7 7 0 0 1 7-7z" fill="url(#${q("cd")})" opacity=".9"/><path d="M13 16h28a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H27l-11 8.5 2-8.5h-5a8 8 0 0 1-8-8V24a8 8 0 0 1 8-8z" fill="url(#${q("cb")})"/><circle cx="17" cy="32" r="3.6" fill="#fff"/><circle cx="27" cy="32" r="3.6" fill="#fff"/><circle cx="37" cy="32" r="3.6" fill="#fff"/><path d="M9 26a7 7 0 0 1 6-7h12" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
      mail: { n: "E-Mail", g: 5, f: (q) => `<defs><linearGradient id="${q("mb")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#eef2f6"/><stop offset="1" stop-color="#c9d3de"/></linearGradient><linearGradient id="${q("mf")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e8f0"/><stop offset="1" stop-color="#b8c4d2"/></linearGradient><linearGradient id="${q("ms")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="22" ry="3.2" fill="var(--gx-sh,#000)" opacity=".22"/><rect x="7" y="14" width="50" height="36" rx="6" fill="url(#${q("mb")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/><path d="M9 48l18-15M55 48L37 33" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/><path d="M9 16l23 19 23-19" fill="url(#${q("mf")})" stroke="#94a3b8" stroke-width="1.5" stroke-linejoin="round"/><circle cx="32" cy="34" r="5.5" fill="url(#${q("ms")})" stroke="#92400e" stroke-width="1"/><path d="M12 20v12" stroke="#fff" stroke-opacity=".8" stroke-width="2.5" stroke-linecap="round"/>` },
      tune: { n: "Einstellungen", g: 5, f: (q) => `<defs><linearGradient id="${q("tp")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#334155"/><stop offset="1" stop-color="#0f172a"/></linearGradient><linearGradient id="${q("tk")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="21" ry="3.2" fill="var(--gx-sh,#000)" opacity=".22"/><rect x="8" y="10" width="48" height="44" rx="10" fill="url(#${q("tp")})"/><g stroke-width="5" stroke-linecap="round"><path d="M15 22h34M15 32h34M15 42h34" stroke="#1e293b"/><path d="M15 22h21" stroke="#2dd4bf"/><path d="M15 32h8" stroke="#fbbf24"/><path d="M15 42h27" stroke="#60a5fa"/></g><g fill="url(#${q("tk")})" stroke="#64748b" stroke-width="1"><circle cx="36" cy="22" r="5"/><circle cx="23" cy="32" r="5"/><circle cx="42" cy="42" r="5"/></g><path d="M12 14h40" stroke="#fff" stroke-opacity=".2" stroke-width="2" stroke-linecap="round"/>` },
      pencil: { n: "Anpassen", g: 5, f: (q) => `<defs><linearGradient id="${q("pb")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></linearGradient><linearGradient id="${q("pe")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fecdd3"/><stop offset="1" stop-color="#e11d48"/></linearGradient><linearGradient id="${q("pm")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset=".5" stop-color="#cbd5e1"/><stop offset="1" stop-color="#8a99ab"/></linearGradient><linearGradient id="${q("pw")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d3a8"/><stop offset="1" stop-color="#c08a4f"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="20" ry="3.2" fill="var(--gx-sh,#000)" opacity=".22"/><g transform="rotate(-45 32 32)"><rect x="4" y="25" width="9" height="14" rx="3" fill="url(#${q("pe")})"/><rect x="12" y="24.5" width="6" height="15" fill="url(#${q("pm")})"/><rect x="18" y="25" width="28" height="14" fill="url(#${q("pb")})"/><path d="M46 25l13 7-13 7z" fill="url(#${q("pw")})"/><path d="M54.5 29.6L59 32l-4.5 2.4z" fill="#1f2937"/><rect x="19" y="27" width="26" height="2.6" rx="1.3" fill="#fff" opacity=".5"/></g>` },
      copy: { n: "Kopieren", g: 5, f: (q) => `<defs><linearGradient id="${q("ca")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0f2fe"/><stop offset="1" stop-color="#93c5fd"/></linearGradient><linearGradient id="${q("cw")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#eef2f6"/><stop offset="1" stop-color="#c9d3de"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="18" ry="3.2" fill="var(--gx-sh,#000)" opacity=".22"/><rect x="24" y="6" width="28" height="36" rx="5" fill="url(#${q("ca")})"/><rect x="12" y="18" width="28" height="38" rx="5" fill="url(#${q("cw")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/><g stroke-width="3" stroke-linecap="round"><path d="M18 28h16" stroke="#60a5fa"/><path d="M18 35h12M18 42h16M18 49h9" stroke="#cbd5e1"/></g><path d="M15 22v10" stroke="#fff" stroke-opacity=".8" stroke-width="2.5" stroke-linecap="round"/>` },
    };
    /* Gruppen für Übersicht und Auswahl */
    const G = [[1, "Heizen & Raum", "Modul 1"], [2, "Energie", "Modul 3 · Modul 19"], [3, "Geräte", "Modul 4"], [4, "Startseite & Module", "Startseite"], [5, "Einstellungen", "Einstellungen"]];
    /* Alte Namen → neue Symbole. Modul 19 (EF_IMGS), Modul 4 (GS_TYP), Raumsymbole (COLOR_ICONS) */
    const A = {
      sonne: "pvRoof", solar: "pvRoof", haus: "house", akku: "battery", auto: "car", wallbox: "wallbox", steckdose: "plug", waschmaschine: "washer",
      trockner: "dryer", kuehlschrank: "fridge", wasser: "boiler", blitz: "bolt", heizung: "radiator", netz: "grid", lampe: "lamp",
      wasch: "washer", spuel: "dishwasher", kuehl: "fridge", ofen: "oven", pool: "pool", pc: "pc", tv: "tvset", werk: "workshop", sonst: "plug",
      radiator: "radiator", window: "window", windowOpen: "windowOpen", sun: "sun", car: "car", fridge: "fridge", laundry: "washer", pot: "oven",
      kmasch: "kitchenBot", kochst: "cookStation", mikro: "microwave", kaffee: "coffee", kocher: "kettle", gefrier: "freezer", sauger: "robot",
      buegel: "iron", klima: "aircon", heiz: "heater", ebike: "ebike", aqua: "aquarium", thermomix: "kitchenBot", cookit: "cookStation",
      lamp: "lamp", drop: "humidity", suitcase: "vacation", tools: "workshop", wave: "pool", gamepad: "pc", roof: "house" };
    return (K._GX = { L: { ...L, ...this._gxLg() }, G: [...G, [6, "Sponsor-Lounge", "Sponsor-Lounge"]], A });
  }
  _gx(k, s = 48, o = {}) {
    if (this._tm2LgFlag) { const t = this._tm2LgGx(k, s); if (t) return t; }
    const X = this._gxLib(), d = X.L[k];
    if (!d) {
      /* N6.2b: Symbole außerhalb des Starts stehen im Nachladepaket – fehlt eines davon, das Paket sofort holen (andere Namen gibt es nicht: Rückgabe leer) */
      if (SW_GX_REST.has(k) && !swLazyDa("methoden")) { try { swMethodenSync(); } catch (_) { return ""; } this.constructor._GX = null; return this._gx(k, s, o); }
      return "";
    }
    const u = "gx" + (this.constructor._gxN = ((this.constructor._gxN || 0) + 1) % 1e6) + "_";
    return `<svg class="gx" viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">${d.f((n) => u + n, o)}</svg>`;
  }
  /* Neuer Name für einen alten Bild- oder Symbolnamen */
  _gxAlt(old, m19 = false) {
    const X = this._gxLib();
    return X.L[old] ? old : X.A[old] || null;
  }
  /* Herkunft: Solar, Batterie, Netz – Farben wie die bisherigen Balken in Modul 4 (gelb, violett, rot) */
  static GX_SRC = [["pv", "Solar", "#fbbf24"], ["bat", "Batterie", "#a78bfa"], ["net", "Netz", "#f87171"]]; /* wie GS_COL in Modul 4 */
  _gxRing(k, mix = {}, s = 72, o = {}) {
    const r = 29, C = 2 * Math.PI * r, tot = this.constructor.GX_SRC.reduce((a, [id]) => a + (Number(mix[id]) || 0), 0) || 1;
    let off = 0;
    const arcs = this.constructor.GX_SRC.map(([id, , c]) => {
      const f = (Number(mix[id]) || 0) / tot; if (f <= 0) return "";
      const len = Math.max(0, f * C - (f < 1 ? 2.2 : 0)), a = `<circle cx="32" cy="32" r="${r}" fill="none" stroke="${c}" stroke-width="4.2" stroke-linecap="round" stroke-dasharray="${len.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 32 32)"/>`;
      off += f * C; return a;
    }).join("");
    const d = this._gxLib().L[k], u = "gx" + (this.constructor._gxN = ((this.constructor._gxN || 0) + 1) % 1e6) + "_";
    return `<svg class="gx gxr" viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--line,#2a3440)" stroke-width="4.2"/>${arcs}` +
      (d ? `<svg x="13" y="13" width="38" height="38" viewBox="0 0 64 64">${d.f((n) => u + n, o)}</svg>` : "") + `</svg>`;
  }
  _gxPct(mix = {}) {
    const S = this.constructor.GX_SRC, tot = S.reduce((a, [id]) => a + (Number(mix[id]) || 0), 0);
    if (!tot) return `<div class="gxpct mut">noch keine Daten</div>`;
    return `<div class="gxpct">${S.filter(([id]) => mix[id] > 0).map(([id, n, c]) => `<span><i style="background:${c}"></i>${Math.round(mix[id] / tot * 100)} % ${n}</span>`).join("")}</div>`;
  }
  /* „noch ~ Min.“ erst, wenn mindestens drei Läufe gelernt sind */
  _gxRest(runs, min) {
    if ((runs || 0) < 3) return `<span class="gxrest learn">lernt noch · ${runs || 0}/3 Läufe</span>`;
    return min > 0 ? `<span class="gxrest">noch ~${Math.round(min)} Min.</span>` : "";
  }
