  /* ================= Modul 1 · Haus-Szene in der Kopfkarte (Konzept „Neue Optik“, Teil A1/A2) =================
     Das Haus zeigt die eigenen Räume im Schnitt, nach Etagen (Gruppen). Farbe = Zustand, Zahl = Ist-Temperatur.
     Offenes Fenster klappt auf, heizende Räume zeigen Wärmewellen. Im Keller die Wärmequelle nach Brennstoff
     (Öltank, Gastherme, Pellets, Wärmepumpe), auf dem Dach PV, wenn ein PV-Sensor gewählt ist.
     Himmel nach Tageszeit (sun.sun) und Wetter (Wetterquelle aus Haus-Werte / Darstellung).
     Antippen eines Raums springt zur Raumkarte. Einstellungen: layout.hs = { off, wx } (Darstellung). */
  _hsSky() {
    const st = this._hass.states, sun = st["sun.sun"], o = this._out();
    const elev = sun && sun.attributes.elevation != null ? Number(sun.attributes.elevation) : null, h = new Date().getHours();
    const night = sun ? sun.state === "below_horizon" : h < 7 || h >= 19, rising = sun ? !!sun.attributes.rising : h < 12;
    const tod = night ? "night" : elev != null && elev < 8 ? (rising ? "morning" : "evening") : "day";
    const w = o.w || "", frost = o.t != null && o.t <= 0;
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
  _hsAct(a, b) {
    const L = this._cfg.layout;
    if (this._hsxAct(a, b)) return true;
    return false;
  }
