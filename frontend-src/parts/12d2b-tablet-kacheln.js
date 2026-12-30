  /* ================= Tablet-Startseite · Farb-Kacheln (Variante A „Szene + Daten“, Konzept „Tablet-Startseite: mehr Farbe“) =================
     Nur im Tablet-Modus. Die Handy-Startseite bleibt unverändert.
     Jede Modulkachel: Szene oben (Symbol auf Farbverlauf in der Modulfarbe, Welle zum Inhalt), großer Wert, Zeile darunter,
     Mini-Grafik (Balken bei Anteilen, Verlauf der letzten 24 Stunden sonst) und ein Leuchtstrich unten. Der Zustand (gut, aktiv,
     Hinweis, Warnung) steht als Punkt in der Szene und als Farbe der Zeile. Räume oben färben sich nach Temperatur (_tm2TC),
     Hinweise zeigen bei amtlichen Warnungen die Restzeit. Hochkant und auf kleinen Bildschirmen bleibt die Kachel kompakt. */
  static TM2_COL = {
    mx: ["#f5b942", "#a855f7"], ra: ["#14b8a6", "#0ea5e9"], pn: ["#22c55e", "#0ea5e9"], be: ["#2dd4bf", "#3b82f6"], eb: ["#10b981", "#0ea5e9"], fh: ["#fb923c", "#ef4444"], ww: ["#fb7185", "#f97316"], en: ["#facc15", "#22c55e"],
    gs: ["#22c55e", "#14b8a6"], lu: ["#38bdf8", "#6366f1"], rb: ["#a78bfa", "#ec4899"], ev: ["#34d399", "#06b6d4"], wx: ["#3b82f6", "#06b6d4"],
    sf: ["#f87171", "#f59e0b"], mu: ["#84cc16", "#eab308"], li: ["#fbbf24", "#f472b6"], ef: ["#2dd4bf", "#6366f1"], dt: ["#f59e0b", "#ef4444"],
    wa: ["#94a3b8", "#6366f1"], sp: ["#fde047", "#fb923c"], mk: ["#ec4899", "#8b5cf6"], ga: ["#4ade80", "#16a34a"], pl: ["#22d3ee", "#3b82f6"],
    bt: ["#a3e635", "#22c55e"], wp: ["#f97316", "#e11d48"], abrechnung: ["#94a3b8", "#14b8a6"], saugroboter: ["#818cf8", "#14b8a6"],
  };
  static TM2_PAL = [["#14b8a6", "#0ea5e9"], ["#a78bfa", "#ec4899"], ["#fb923c", "#ef4444"], ["#22c55e", "#14b8a6"], ["#38bdf8", "#6366f1"], ["#facc15", "#f97316"], ["#f472b6", "#a855f7"], ["#34d399", "#3b82f6"]];
  static TM2_WAVE = ["M0 13Q20 2 42 10T100 7V20H0Z", "M0 8Q25 17 50 9T100 12V20H0Z", "M0 11Q30 3 55 11T100 5V20H0Z"];
  /* Modulfarbe (zwei Töne für den Verlauf); Module ohne eigene Farbe bekommen eine feste aus der Palette */
  _tm2Col(m) {
    const C = this.constructor, id = String(m.id || ""); if (C.TM2_COL[id]) return C.TM2_COL[id];
    let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return C.TM2_PAL[h % C.TM2_PAL.length];
  }
  /* Temperaturfarbe: 14 ° blau, 16 ° hellblau, 18 ° türkis, 20 ° bernstein, 22 ° und mehr orange, dazwischen fließend */
  _tm2TC(t) {
    const S = [[14, [96, 165, 250]], [16, [56, 189, 248]], [18, [45, 212, 191]], [20, [251, 191, 36]], [22, [251, 146, 60]]];
    let c = S[S.length - 1][1];
    if (t <= S[0][0]) c = S[0][1];
    else for (let i = 0; i < S.length - 1; i++) if (t >= S[i][0] && t <= S[i + 1][0]) { const f = (t - S[i][0]) / (S[i + 1][0] - S[i][0]); c = S[i][1].map((x, j) => Math.round(x + (S[i + 1][1][j] - x) * f)); break; }
    return "#" + c.map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  /* Mini-Grafik: Balken bei Anteilen (p), sonst Verlauf der letzten 24 Stunden in zwölf Säulen */
  _tm2Viz(K) {
    if (K.z === "off") return "";
    if (K.p != null && isFinite(K.p)) return `<span class="tm2g" aria-hidden="true"><i style="width:${(Math.max(0, Math.min(1, K.p)) * 100).toFixed(0)}%"></i></span>`;
    const hv = K.ent ? this._hzHist(K.ent) : null;
    if (!hv || hv.length < 3) return "";
    const n = 12, b = Array.from({ length: n }, (_, i) => { const a = Math.floor(i * hv.length / n), z = Math.max(a + 1, Math.floor((i + 1) * hv.length / n)), s = hv.slice(a, z); return s.reduce((x, y) => x + y, 0) / s.length; });
    const lo = Math.min(...b), d = (Math.max(...b) - lo) || 1;
    return `<span class="tm2sp" aria-hidden="true">${b.map((v) => `<i style="height:${(18 + 82 * (v - lo) / d).toFixed(0)}%"></i>`).join("")}</span>`;
  }
  _tm2TileNk(m, K) {
    const [c1, c2] = this._tm2Col(m), hd = K.hd || this._hzHdFor(m), s = modSt(m), id = String(m.id || "");
    const pic = K.pic ? K.pic : hd ? this._gx(hd, 64, K.o || {}) : ic(m.icon, 44);
    const tag = s && s !== "stabil" && STG[s] ? ({ dev: "Entwicklung", vorab: "Vorab" })[s] || STG[s].t : "";
    const off = K.v == null || K.z === "off", wave = this.constructor.TM2_WAVE[(id.charCodeAt(0) + (id.charCodeAt(1) || 0)) % 3];
    const big = off ? (K.l1 || "") : `${esc(String(K.v))}${K.u ? `<small>${esc(K.u)}</small>` : ""}`;
    const tx = off || K.tx || String(K.v).length > 6 ? " tx" : "";
    return `<button class="tm2t nk z-${K.z}${s === "dev" ? " dev" : ""}" style="--c1:${c1};--c2:${c2}" data-act="tmgo" data-k="${m.id}" aria-label="${esc(m.short)}: ${esc(this.constructor.HZ_ZT[K.z] || "")}"><span class="tm2tb"><span class="tm2tp">${pic}</span><i class="tm2zd" aria-hidden="true"></i>${tag ? `<em>${tag}</em>` : ""}<svg class="tm2w" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="${wave}"/></svg></span><span class="tm2tx"><b>${esc(m.short)}</b><span class="tm2tv${tx}">${big}</span>${!off && K.l1 ? `<small>${K.l1}</small>` : ""}${this._tm2Viz(K)}</span><i class="tm2ts" aria-hidden="true"></i></button>`;
  }
  /* Restzeit einer amtlichen Warnung aus „bis 10:00“ in der Quellenzeile: [Minuten, Anteil 0–1 von 12 Stunden] oder null */
  _tm2Left(h) {
    const m = /bis\s+(\d{1,2}):(\d{2})/.exec(String(h.s || "").replace(/<[^>]*>/g, "")); if (!m || h.mod !== "wx") return null;
    const now = new Date(), end = new Date(now); end.setHours(+m[1], +m[2], 0, 0); if (end <= now) end.setDate(end.getDate() + 1);
    const min = Math.round((end - now) / 60000); if (min > 24 * 60) return null;
    return [min, Math.max(0.04, Math.min(1, min / 720))];
  }
  _tm2LeftTxt(min) { return min >= 60 ? `noch ${Math.floor(min / 60)} h ${min % 60} min` : `noch ${min} min`; }
  /* ---------- Tagesbogen der Sonne (Karte unter den Hinweisen, wenn Platz ist) ----------
     Quelle: sun.sun (nächster Aufgang und Untergang). Der Aufgang von heute wird aus dem von morgen zurückgerechnet, das stimmt auf wenige Minuten.
     Schnee: schneit es (Wetterquelle) oder gilt eine Glätte-Warnung, zeigt der Bogen eine Schneeflocke statt der Sonne, in Hellblau. */
  _tm2SunCard(vis) {
    const s = this._hass && this._hass.states["sun.sun"]; if (!s || !s.attributes) return "";
    const nr = new Date(s.attributes.next_rising), ns = new Date(s.attributes.next_setting), now = new Date(); if (isNaN(nr) || isNaN(ns)) return "";
    const D = 864e5, above = s.state === "above_horizon"; let rise, set;
    if (above) { set = ns; rise = new Date(nr - D); }
    else if (nr.toDateString() === now.toDateString()) { rise = nr; set = ns; }
    else { rise = new Date(nr - D); set = new Date(ns - D); }
    const p = Math.max(0, Math.min(1, (now - rise) / (set - rise))), w = (this._out() || {}).w, snowing = w === "snowy" || w === "snowy-rainy";
    const ice = !snowing && (vis || []).some((h) => h.i === "snow"), snow = snowing || ice, day = above;
    const x = 110 - 94 * Math.cos(Math.PI * p), y = 78 - 62 * Math.sin(Math.PI * p), f = (d) => d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const col = snow ? "#7dd3fc" : "#fbbf24", left = above ? Math.max(0, Math.round((set - now) / 60000)) : 0;
    const body = snow
      ? `<g stroke="#e0f2fe" stroke-width="2.2" stroke-linecap="round" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path d="M0-9V9M-7.8-4.5l15.6 9M-7.8 4.5l15.6-9"/></g>`
      : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7.5" fill="${day ? "#fde047" : "#94a3b8"}"${day ? ` style="filter:drop-shadow(0 0 6px #fde047)"` : ""}/>`;
    const flakes = snowing ? [[18, 14], [52, 30], [88, 12], [134, 26], [172, 10], [202, 32]].map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="1.8" fill="#e0f2fe" opacity=".7"/>`).join("") : "";
    const chip = snowing ? "Schnee" : ice ? "Glätte" : "", mid = day ? `noch ${Math.floor(left / 60)} h ${left % 60} min Licht` : p <= 0 ? "Noch dunkel" : "Sonne ist weg";
    return `<div class="tm2sun${snow ? " snow" : ""}" aria-label="Tagesbogen der Sonne"><div class="sh"><span>Tagesbogen</span>${chip ? `<em>${chip}</em>` : ""}</div>
      <svg class="arc" viewBox="0 0 220 88" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M16 78A94 62 0 0 1 204 78" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="4" stroke-dasharray="3 6" stroke-linecap="round"/>${p > 0.01 ? `<path d="M16 78A94 62 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"/>` : ""}<line x1="8" y1="78" x2="212" y2="78" stroke="currentColor" stroke-opacity=".2"/>${flakes}${body}</svg>
      <div class="mid">${mid}</div><div class="ft"><span>Aufgang ${f(rise)}</span><span>Untergang ${f(set)}</span></div></div>`;
  }
