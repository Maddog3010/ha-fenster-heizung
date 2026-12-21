  /* ================= Modul 1 · Haus-Szene in der Kopfkarte (Konzept „Neue Optik“, Teil A1/A2) =================
     Das Haus zeigt die eigenen Räume im Schnitt, nach Etagen (Gruppen). Farbe = Zustand, Zahl = Ist-Temperatur.
     Offenes Fenster klappt auf, heizende Räume zeigen Wärmewellen. Im Keller die Wärmequelle nach Brennstoff
     (Öltank, Gastherme, Pellets, Wärmepumpe), auf dem Dach PV, wenn ein PV-Sensor gewählt ist.
     Himmel nach Tageszeit (sun.sun) und Wetter (Wetterquelle aus Haus-Werte / Darstellung).
     Antippen eines Raums springt zur Raumkarte. Einstellungen: layout.hs = { off, wx } (Darstellung). */
  _hsCfg() { const h = this._cfg.layout.hs || {}; return { on: this._rkOn() && !h.off, wx: h.wx !== false }; }
  _hsSky() {
    const st = this._hass.states, sun = st["sun.sun"], o = this._out(), c = this._hsCfg();
    const elev = sun && sun.attributes.elevation != null ? Number(sun.attributes.elevation) : null, h = new Date().getHours();
    const night = sun ? sun.state === "below_horizon" : h < 7 || h >= 19, rising = sun ? !!sun.attributes.rising : h < 12;
    const tod = !c.wx ? "day" : night ? "night" : elev != null && elev < 8 ? (rising ? "morning" : "evening") : "day";
    const w = c.wx ? o.w || "" : "", frost = c.wx && o.t != null && o.t <= 0;
    return { tod, w, frost, snow: /snow|hail/.test(w) || (frost && /snow/.test(w)), rain: /rain|pouring|lightning/.test(w), cloud: /cloud|partly|fog|rain|pouring|snow|lightning/.test(w), fog: w === "fog", storm: /lightning|windy|exceptional/.test(w), t: o.t };
  }
  /* Himmel nach Tageszeit und Wetter (gemeinsam mit der Energie-Szene in Modul 3). Erwartet die Verläufe q("sk") und q("sun"). */
  _hsSkyDraw(sky, q) {
    const night = sky.tod === "night", grey = sky.cloud && !night;
    let d = `<rect width="360" height="200" fill="url(#${q("sk")})"/>`;
    d += this._hsAurora(sky);
    if (night) d += [[24, 18], [64, 40], [108, 12], [150, 30], [232, 14], [276, 54], [204, 42], [344, 70], [20, 70], [330, 12]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? .9 : 1.4}" fill="#fff" opacity="${i % 2 ? .6 : .95}"/>`).join("") +
      `<circle cx="320" cy="32" r="22" fill="#fef3c7" opacity=".12"/><circle cx="320" cy="32" r="11" fill="#fef3c7"/><circle cx="324" cy="28" r="10" fill="${grey ? "#93a7bf" : "#1b2750"}"/>`;
    else if (!grey || sky.w === "partlycloudy") { const sx = sky.tod === "morning" ? 34 : sky.tod === "evening" ? 326 : 314, sy = sky.tod === "day" ? 32 : 60;
      d += `<circle cx="${sx}" cy="${sy}" r="30" fill="url(#${q("sun")})"/><circle cx="${sx}" cy="${sy}" r="11" fill="#fde047"/>` + (sky.tod === "day" && !grey ? `<path d="M120 30 q3 -3 6 0 q3 -3 6 0 M140 22 q2.4 -2.4 4.8 0 q2.4 -2.4 4.8 0" fill="none" stroke="#334155" stroke-width="1.1" stroke-linecap="round" opacity=".6"/>` : ""); }
    const cloud = (x, y, sc, c = "#fff", o = .92) => `<g transform="translate(${x} ${y}) scale(${sc})" opacity="${o}"><ellipse cx="18" cy="14" rx="18" ry="9" fill="${c}"/><ellipse cx="34" cy="9" rx="14" ry="10" fill="${c}"/><ellipse cx="50" cy="15" rx="13" ry="8" fill="${c}"/><rect x="6" y="14" width="52" height="9" rx="4.5" fill="${c}"/></g>`;
    if (sky.cloud) d += `<g class="hscl">${cloud(30, 30, .9, night ? "#475569" : "#fff")}${cloud(196, 18, .7, night ? "#3f4b5e" : "#fff", .85)}${cloud(286, 50, .65, night ? "#475569" : "#f8fafc")}${grey ? cloud(110, 6, .8, "#cbd5e1", .9) : ""}</g>`;
    if (sky.rain) d += `<g class="hsrn">${Array.from({ length: 30 }, (_, i) => `<path d="M${(i * 37) % 360} ${(i * 23) % 130} l-3 9" stroke="#93c5fd" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>`).join("")}</g>`;
    if (sky.snow) d += `<g class="hssn">${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 41) % 360}" cy="${(i * 29) % 150}" r="${i % 3 ? 1.5 : 2.2}" fill="#fff" opacity=".9"/>`).join("")}</g>`;
    return d;
  }
  /* Name in der Szene: eigener Kurzname, sonst ohne „-zimmer“/„-raum“ (Kinderzimmer → Kinder, Wohnzimmer → Wohnen) */
  _hsName(r) {
    const own = ((this._cfg.layout.short || {})[r.id] || "").trim(); if (own) return own;
    const n = String(r.name || "").trim(), lc = n.toLowerCase();
    const M = { wohnzimmer: "Wohnen", schlafzimmer: "Schlafen", kinderzimmer: "Kinder", badezimmer: "Bad", arbeitszimmer: "Arbeiten", esszimmer: "Essen", gästezimmer: "Gäste", ankleidezimmer: "Ankleide", hauswirtschaftsraum: "HWR", wohnküche: "Küche", spielzimmer: "Spielen", jugendzimmer: "Jugend" };
    if (M[lc]) return M[lc];
    if (n.length > 8) { const m = n.match(/^(.{3,}?)(zimmer|raum)$/i); if (m) return m[1].replace(/[-\s]$/, ""); }
    return n;
  }
  _hsGo(id) {
    /* window.CSS.escape mit Ersatz für ältere WebViews */
    const q = (window.CSS && typeof window.CSS.escape === "function") ? window.CSS.escape(id) : String(id).replace(/["\\]/g, "\\$&");
    const sr = this.shadowRoot, el = sr.querySelector(`.room[data-id="${q}"], .crow[data-id="${q}"]`);
    if (!el) { const g = (this._cfg.layout.groups || []).find((x) => (x.rooms || []).includes(id)), c = this._collapsed(); if (g && c.has(g.id)) { c.delete(g.id); this._setCollapsed(c); this._render(); setTimeout(() => this._hsGo(id), 60); } return; }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.remove("hsflash"); void el.offsetWidth; el.classList.add("hsflash");
  }
  _hsLook() {
    if (!this._rkOn()) return "";
    const c = this._hsCfg(), h = this._cfg.layout.hs || {};
    return `<div class="lsec">${ic("home", 15)}Kopfkarte in Modul 1</div>
      <div class="ltog"><span>Haus-Szene<small class="mut" style="display:block">Deine Räume im Haus-Schnitt nach Etagen (Gruppen). Aus: das Modul-Logo wie bisher.</small></span><button class="sw ${!h.off ? "on" : ""}" data-act="hsoff" aria-pressed="${!h.off}" aria-label="Haus-Szene"></button></div>
      ${!h.off ? `<div class="ltog"><span>Tageszeit und Wetter<small class="mut" style="display:block">Himmel nach Sonnenstand und Wetterquelle, Schnee bei Frost.</small></span><button class="sw ${c.wx ? "on" : ""}" data-act="hswx" aria-pressed="${c.wx}" aria-label="Tageszeit und Wetter"></button></div>${this._hsxLook()}` : ""}`;
  }
  _hsAct(a, b) {
    const L = this._cfg.layout;
    if (a === "hsgo") { this._hsGo(b.dataset.id); return true; }
    if (this._hsxAct(a, b)) return true;
    if (a === "hsoff") L.hs = { ...(L.hs || {}), off: !(L.hs || {}).off };
    else if (a === "hswx") L.hs = { ...(L.hs || {}), wx: !this._hsCfg().wx };
    else return false;
    this._saveLayout(); this._render(); this._renderModal(); return true;
  }
