  /* ================= Modul 8 · Neue Optik (v0.7, Konzept „Modul 8 – Neue Optik“, Teil A) =================
     A1 Carport-Szene als Banner · A2 Satz-Zeile · A3 Ladeband jetzt → Ziel · A4 Kacheln 2.0 · A5 Modus-Karten
     A6 Heute als Zeitleiste · A7 „Warum gerade so?“ · A8 Handy · A9 Hell · A10 Register „Fahrzeuge“.
     Die Ansicht „wie bisher“ ist mit N6.2a entfernt. */
  /* Elektroauto in HD: Proportionen wie echte Autos, Radläufe, Felgen, Licht und Spiegelungen. Rückgabe: { svg, port } – port = Ladeklappe für das Kabel */
  _evCarHD(body, color, o = {}) {
    const S = EV_HD[body] || EV_HD.limousine, C = EV_COLORS[color] || EV_COLORS.blue, u = "hd" + String(o.uid || "x").replace(/[^a-z0-9]/gi, "");
    const { x0, x1, wr, wf, R, BOT, belt, roof, peak, cx, cowl, nose } = S, G = 253, WY = G - R, AR = R + 5, f = (n) => n.toFixed(1);
    const dx = Math.sqrt(AR * AR - (BOT - WY) * (BOT - WY)), light = color === "white" || color === "silver";
    const aTop = cx - 56; // oberes Ende der Frontscheibe
    const bodyP = `M${x0 + 14} ${BOT} C${x0 + 4} ${BOT} ${x0} ${BOT - 6} ${x0} ${BOT - 18} L${x0} ${S.tail + 18} ${S.rear(S)}
      C${peak + 40} ${roof} ${aTop - 20} ${roof + 2} ${aTop} ${roof + 6} C${aTop + 26} ${roof + 12} ${cx - 22} ${cowl - 10} ${cx} ${cowl}
      C${cx + 40} ${cowl + 3} ${x1 - 46} ${nose - 4} ${x1 - 14} ${nose} C${x1 - 4} ${nose + 2} ${x1} ${nose + 10} ${x1} ${nose + 20}
      L${x1} ${BOT - 16} C${x1} ${BOT - 5} ${x1 - 5} ${BOT} ${x1 - 16} ${BOT}
      L${f(wf + dx)} ${BOT} A${AR} ${AR} 0 1 0 ${f(wf - dx)} ${BOT} L${f(wr + dx)} ${BOT} A${AR} ${AR} 0 1 0 ${f(wr - dx)} ${BOT} Z`;
    // Fenster: von der Fensterlinie bis knapp unters Dach
    const sedan = body === "limousine", gx0 = sedan ? x0 + 74 : x0 + 20, rb = belt - 4;
    const glass = (sedan
      ? `M${gx0} ${rb} C${gx0 + 30} ${rb - 16} ${peak - 70} ${roof + 7} ${peak} ${roof + 6}`
      : `M${gx0} ${rb} C${gx0 + 6} ${rb - 20} ${x0 + S.hd - 6} ${roof + S.drop + 12} ${x0 + S.hd + 6} ${roof + S.drop + 7} C${x0 + S.hd + 50} ${roof + S.drop + 2} ${peak - 50} ${roof + 6} ${peak} ${roof + 6}`)
      + ` C${peak + 40} ${roof + 6} ${aTop - 22} ${roof + 8} ${aTop - 4} ${roof + 12} C${aTop + 20} ${roof + 18} ${cx - 28} ${belt - 8} ${cx - 12} ${belt} Z`;
    const pB = Math.round((wr + wf) / 2 + 14), pC = sedan ? null : Math.round(x0 + S.hd + (body === "kompakt" ? 22 : 44));
    const doorF = Math.round(wf - AR - 8), doorR = Math.round(wr + AR + 4), port = [Math.round(wr + 2), belt + 18];
    const yb = (belt - roof) / (BOT - roof); // Anteil der Fensterlinie an der Höhe (für die Lackverläufe)
    const wheel = (cx0) => {
      const rr = R * 0.7, sp = Array.from({ length: 10 }, (_, k) => { const a = (k * 36) * Math.PI / 180, a2 = a + 0.2;
        return `<path d="M${f(cx0 + Math.cos(a) * 7)} ${f(WY + Math.sin(a) * 7)} L${f(cx0 + Math.cos(a) * (rr - 2))} ${f(WY + Math.sin(a) * (rr - 2))} L${f(cx0 + Math.cos(a2) * (rr - 2))} ${f(WY + Math.sin(a2) * (rr - 2))} Z" fill="${k % 2 ? "#aab3bf" : "url(#" + u + "rim)"}"/>`; }).join("");
      return `<g><circle cx="${cx0}" cy="${WY}" r="${R}" fill="#121418"/><circle cx="${cx0}" cy="${WY}" r="${R - 2.5}" fill="none" stroke="#23272e" stroke-width="2.4"/>
        <circle cx="${cx0}" cy="${WY}" r="${f(rr + 1.5)}" fill="#2b3038"/><circle cx="${cx0}" cy="${WY}" r="${f(rr - 1)}" fill="#171a20"/>
        <circle cx="${cx0 + 6}" cy="${WY + 3}" r="${f(rr * 0.62)}" fill="#3a3f47"/><path d="M${cx0 + 2} ${f(WY - rr * 0.55)} a${f(rr * 0.4)} ${f(rr * 0.4)} 0 0 1 ${f(rr * 0.5)} ${f(rr * 0.3)}" fill="none" stroke="#c62828" stroke-width="4" opacity=".8"/>${sp}
        <circle cx="${cx0}" cy="${WY}" r="${f(rr)}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/><circle cx="${cx0}" cy="${WY}" r="7" fill="url(#${u}rim)"/><circle cx="${cx0}" cy="${WY}" r="3.2" fill="#2b313b"/>
        <path d="M${f(cx0 - R + 4)} ${WY - 6} A${R - 3} ${R - 3} 0 0 1 ${cx0 - 4} ${f(WY - R + 4)}" fill="none" stroke="#fff" stroke-width="1.4" opacity=".12"/></g>`;
    };
    const shoulder = `M${x0 + 8} ${belt + 12} C${x0 + 120} ${belt + 9} ${x1 - 160} ${belt + 8} ${x1 - 16} ${nose + 8}`;
    const lowCrease = `M${wr + AR + 10} ${BOT - 26} C${wr + 120} ${BOT - 30} ${wf - 120} ${BOT - 30} ${wf - AR - 10} ${BOT - 27}`;
    return { port, svg: `<defs>
      <linearGradient id="${u}p" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${C[1]}"/><stop offset="${f(yb * 0.9)}" stop-color="${C[2]}"/><stop offset="${f(yb + 0.08)}" stop-color="${C[1]}"/><stop offset="${f(yb + 0.16)}" stop-color="${C[2]}"/>
        <stop offset=".72" stop-color="${C[3]}"/><stop offset=".86" stop-color="${C[2]}"/><stop offset="1" stop-color="${C[4]}"/></linearGradient>
      <linearGradient id="${u}g" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#4b6075"/><stop offset=".4" stop-color="#1c2836"/><stop offset="1" stop-color="#090e15"/></linearGradient>
      <linearGradient id="${u}rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3f5f8"/><stop offset=".55" stop-color="#9ca5b2"/><stop offset="1" stop-color="#d9dee5"/></linearGradient>
      <linearGradient id="${u}x" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".12" stop-color="#000" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
      <clipPath id="${u}b"><path d="${bodyP}"/></clipPath><clipPath id="${u}gc"><path d="${glass}"/></clipPath>
      <filter id="${u}bl" x="-10%" y="-80%" width="120%" height="260%"><feGaussianBlur stdDeviation="4"/></filter><filter id="${u}gw" x="-50%" y="-300%" width="200%" height="700%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>
      <ellipse cx="${(x0 + x1) / 2}" cy="${G}" rx="${(x1 - x0) / 1.9}" ry="7" fill="#000" opacity=".45" filter="url(#${u}bl)"/>
      <ellipse cx="${wr}" cy="${G - 0.5}" rx="${R * 0.85}" ry="3" fill="#000" opacity=".6"/><ellipse cx="${wf}" cy="${G - 0.5}" rx="${R * 0.85}" ry="3" fill="#000" opacity=".6"/>
      <circle cx="${wr}" cy="${WY}" r="${AR - 0.5}" fill="#07080b"/><circle cx="${wf}" cy="${WY}" r="${AR - 0.5}" fill="#07080b"/>
      <path d="${bodyP}" fill="url(#${u}p)"/>
      <g clip-path="url(#${u}b)">
        <rect x="${x0}" y="${roof - 6}" width="${x1 - x0}" height="${BOT - roof + 8}" fill="url(#${u}x)"/>
        <path d="${shoulder}" fill="none" stroke="#fff" stroke-width="1.8" opacity="${light ? .75 : .45}"/><path d="${shoulder}" fill="none" stroke="#000" stroke-width="1.6" opacity=".18" transform="translate(0 2)"/>
        <path d="${lowCrease}" fill="none" stroke="#fff" stroke-width="1.4" opacity="${light ? .5 : .22}"/>
        <path d="M${x0} ${BOT - 11} L${x1} ${BOT - 11} L${x1} ${BOT + 2} L${x0} ${BOT + 2} Z" fill="#14171c"/><path d="M${x0} ${BOT - 11.5} L${x1} ${BOT - 11.5}" stroke="#fff" stroke-width="1" opacity=".14"/>
        ${S.clad ? `<circle cx="${wr}" cy="${WY}" r="${AR + 4}" fill="none" stroke="#1a1d22" stroke-width="9"/><circle cx="${wf}" cy="${WY}" r="${AR + 4}" fill="none" stroke="#1a1d22" stroke-width="9"/><path d="M${x0} ${BOT - 18} L${x1} ${BOT - 18}" stroke="#1a1d22" stroke-width="14"/>` : ""}
        <circle cx="${wr}" cy="${WY}" r="${AR + 3}" fill="none" stroke="#000" stroke-width="4" opacity=".22"/><circle cx="${wf}" cy="${WY}" r="${AR + 3}" fill="none" stroke="#000" stroke-width="4" opacity=".22"/>
        <g stroke="${C[4]}" stroke-width="1.2" fill="none" opacity="${light ? .5 : .75}"><path d="M${doorF} ${belt - 1} C${doorF + 3} ${belt + 30} ${doorF + 1} ${BOT - 26} ${doorF - 4} ${BOT - 11}"/><path d="M${pB} ${belt - 2} L${pB - 2} ${BOT - 11}"/><path d="M${doorR} ${belt - 1} C${doorR - 2} ${belt + 30} ${doorR} ${BOT - 26} ${doorR + 3} ${BOT - 11}"/></g>
        <rect x="${pB - 50}" y="${belt + 14}" width="20" height="3.2" rx="1.6" fill="#000" opacity=".35"/><rect x="${pB + 30}" y="${belt + 14}" width="20" height="3.2" rx="1.6" fill="#000" opacity=".35"/>
        <rect x="${port[0] - 9}" y="${port[1] - 6}" width="18" height="12" rx="3.5" fill="none" stroke="${C[4]}" stroke-width="1" opacity=".75"/>
      </g>
      <path d="${glass}" fill="url(#${u}g)"/>
      <g clip-path="url(#${u}gc)"><path d="M${peak - 30} ${belt} L${peak + 10} ${roof} L${peak + 42} ${roof} L${peak + 2} ${belt} Z" fill="#fff" opacity=".12"/><path d="M${aTop + 6} ${belt} L${aTop + 30} ${roof} L${aTop + 40} ${roof} L${aTop + 16} ${belt} Z" fill="#fff" opacity=".08"/>
        <rect x="${pB - 3}" y="${roof}" width="6" height="${belt - roof + 4}" fill="#05070a"/>${pC ? `<rect x="${pC - 3}" y="${roof}" width="${body === "kompakt" ? 12 : 8}" height="${belt - roof + 4}" fill="#05070a"/>` : ""}
        <rect x="${x0}" y="${belt - 8}" width="${x1 - x0}" height="8" fill="#000" opacity=".25"/></g>
      <path d="${glass}" fill="none" stroke="#05070a" stroke-width="2.2"/><path d="${glass}" fill="none" stroke="#cbd5e1" stroke-width=".8" opacity=".35" transform="translate(0 -2)"/>
      <path d="M${cx - 8} ${belt} C${cx - 7} ${belt - 6} ${cx + 4} ${belt - 8} ${cx + 10} ${belt - 4} L${cx + 8} ${belt + 2} L${cx - 5} ${belt + 2} Z" fill="${C[3]}" stroke="#05070a" stroke-width=".9"/>
      <path d="M${x1 - 42} ${nose + 4} C${x1 - 24} ${nose + 4} ${x1 - 8} ${nose + 7} ${x1 - 2} ${nose + 12}" fill="none" stroke="#eef7ff" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M${x1 - 42} ${nose + 4} C${x1 - 24} ${nose + 4} ${x1 - 8} ${nose + 7} ${x1 - 2} ${nose + 12}" fill="none" stroke="#bfe3ff" stroke-width="6" stroke-linecap="round" opacity="${o.night ? .85 : .3}" filter="url(#${u}gw)"/>
      <path d="M${x1 - 30} ${BOT - 18} L${x1 - 4} ${BOT - 18}" stroke="#05070a" stroke-width="4" stroke-linecap="round" opacity=".7"/>
      <path d="M${x0 + 1} ${S.tail + 6} L${x0 + 34} ${S.tail + 3}" stroke="#c81e2c" stroke-width="3.4" stroke-linecap="round"/><path d="M${x0 + 1} ${S.tail + 6} L${x0 + 34} ${S.tail + 3}" stroke="#ff4d5e" stroke-width="7" stroke-linecap="round" opacity="${o.night ? .75 : .22}" filter="url(#${u}gw)"/>
      <path d="${bodyP}" fill="none" stroke="${C[4]}" stroke-width="1.2" opacity=".7"/>
      ${o.port !== false ? `<circle cx="${port[0]}" cy="${port[1]}" r="3" fill="${o.chg ? "#22e06b" : "#9aa5b1"}"/>` : ""}
      ${wheel(wr)}${wheel(wf)}` };
  }
  /* Zustand für Banner, Satz-Zeile, Band und Kacheln an einer Stelle */
  _evNow(d) {
    const sn = this._wbSnap(), c = sn.cfg, i = sn.info || {}, w = sn.want || {}, who = sn.who, v = d.veh, wbOn = this._wbOn(c);
    const dep = v && v.dep && v.dep.on ? v.dep : null, limit = who ? who.limit : v ? v.limit : c.limit;
    const goal = dep ? Math.min(dep.soc, limit) : limit, cap = (v && v.cap) || c.cap, soc = d.soc;
    const need = soc != null ? Math.max(0, (goal - soc) / 100 * cap) / ((sn.eta || {}).v || 1) : null, pw = d.power != null ? d.power : 0;
    const sun = d.charging && pw > 0 && w.surplus_w != null ? Math.max(0, Math.min(100, w.surplus_w / pw * 100)) : null;
    let done = null;
    if (d.charging && pw > 500 && need != null && need > 0.05) { const t = new Date(Date.now() + need / (pw / 1000) * 36e5); if (t - Date.now() < 36 * 36e5) done = t; }
    /* Mit Plan gilt dessen Ende, sonst stünden zwei Fertig-Zeiten auf der Seite */
    const F = (this._wbFcD && this._wbFcD.data) || {}, PL = F.plan || {}, lw = (PL.wins || [])[(PL.wins || []).length - 1], lh = lw && (F.hours || [])[lw.e - 1];
    if (sn.planAn && done) done = PL.ok && PL.need > 0.05 ? (PL.left > 0.05 ? new Date(PL.deadline) : lh ? new Date(new Date(lh.t).getTime() + (F.slot_min || 60) * 6e4) : null) : null;
    const MN = { off: "Aus", pv: "Sonne", minpv: "Sonne + Netz", now: "Voll" }, wv = who && who.kind === "vehicle" ? c.vehicles.find((x) => x.id === who.id || x.name === who.name) : null;
    const mode = who ? (wv ? wv.mode : who.kind === "guest" ? c.guest.mode : c.mode) : c.mode;
    const tm = (t) => t.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const card = !who ? "" : who.set && who.card == null ? "von Hand gewählt" : who.kind === "guest" ? (who.card != null ? `Gast · Karte ${who.card}` : "Gast") : who.auto ? (this._wbNoCard(c) ? "fest zugeordnet" : "ohne Karte") : who.card == null ? "" : `Karte ${esc(((i.cards || []).find((x) => x.i === who.card) || {}).n || String(who.card))}`;
    return { sn, c, i, w, who, v, wbOn, dep, limit, goal, cap, soc, need, pw, sun, done, doneT: done ? tm(done) : "", mode, modeN: MN[mode] || "–", MN, card, tm,
      night: ((this._hass.states["sun.sun"] || {}).state || "") === "below_horizon" };
  }
  /* A1: Carport mit Hauswand, Wallbox, flach aufliegenden Modulen und dem Auto in Form und Farbe des Fahrzeugs */
  _evCarport(d, N, W, H, o = {}) {
    const L = this._evLook(d.veh), u = "evb" + (o.sfx || ""), sx = o.sx != null ? o.sx : W - 690, s = o.s || 1, gy = H - 30, night = N.night;
    /* Herkunft beim Laden: Sonne über Kabelkanal am Carport-Träger → Wechselrichter an der Hauswand → Wallbox; Netz aus dem Haus */
    const pvOn = d.charging && (N.sun == null || N.sun >= 8), gridOn = d.charging && N.sun != null && N.sun <= 92, glow = d.charging ? "#22e06b" : d.plugged ? "#ffa51f" : "#9aa5b1";
    const pv = Array.from({ length: 12 }, (_, k) => `<rect x="${k * 46 + 4}" y="0" width="42" height="11" rx="1.5" fill="url(#${u}pv)" stroke="#9fb6d6" stroke-width=".6" opacity="${night ? .55 : 1}"/>`).join("");
    const car = this._evCarHD(L.body, L.color, { uid: u + "c", chg: d.charging, night }), ex = car.port[0] - 66, ey = car.port[1] + 22, S0 = EV_HD[L.body] || EV_HD.limousine;
    /* Ladekabel: hängt am Stecker in der Ladeklappe nach unten, liegt hinter dem Hinterrad auf dem Boden und führt zur Wallbox */
    const hx = ex - 24, hy = ey + 12, gl = ex - 44, GY = 272; // Griff zeigt nach hinten, das Kabel fällt hinter dem Hinterrad zu Boden
    const cab = `M104 206 C104 246 112 ${GY} 146 ${GY} L${gl - 22} ${GY} C${gl - 2} ${GY} ${gl - 4} ${hy + 22} ${hx} ${hy}`;
    const plug = `<g><path d="M${ex + 6} ${ey - 7} l12 -6 l3 6 l-12 6 z" fill="#14181e" opacity=".85"/>
      <g transform="rotate(63 ${ex} ${ey})"><rect x="${ex - 6.5}" y="${ey - 2}" width="13" height="7" rx="2" fill="#2a3038"/><rect x="${ex - 5.5}" y="${ey + 4}" width="11" height="22" rx="5" fill="#14181e" stroke="#3b434d" stroke-width="1"/>
      <rect x="${ex - 3}" y="${ey + 9}" width="6" height="9" rx="3" fill="${d.charging ? "#22e06b" : "#3b434d"}" opacity="${d.charging ? .9 : 1}"/></g></g>`;
    return `<svg class="evsc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs>
      <linearGradient id="${u}sky" x1="0" y1="0" x2="0" y2="1">${night ? `<stop offset="0" stop-color="#0b1530"/><stop offset=".7" stop-color="#1d2b4f"/><stop offset="1" stop-color="#2c3a5e"/>` : `<stop offset="0" stop-color="#3f86d6"/><stop offset=".65" stop-color="#a9d3f3"/><stop offset="1" stop-color="#e6f3fb"/>`}</linearGradient>
      <radialGradient id="${u}sun"><stop offset="0" stop-color="${night ? "#e0e7ff" : "#fff7c2"}"/><stop offset=".35" stop-color="${night ? "#c7d2fe" : "#fde68a"}" stop-opacity=".7"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>
      <linearGradient id="${u}pv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d4a7a"/><stop offset=".5" stop-color="#1b3058"/><stop offset="1" stop-color="#365c94"/></linearGradient>
      <linearGradient id="${u}wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${night ? "#8d8679" : "#efe9df"}"/><stop offset="1" stop-color="${night ? "#7a7366" : "#d9d1c4"}"/></linearGradient>
      <linearGradient id="${u}road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a919c"/><stop offset="1" stop-color="#5b626d"/></linearGradient>
      <filter id="${u}gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter></defs>
      <rect width="${W}" height="${H}" fill="url(#${u}sky)"/>
      ${night ? `<g fill="#fff">${[[.55, .18], [.62, .3], [.7, .12], [.8, .24], [.9, .1], [.95, .32]].map(([a, b]) => `<circle cx="${W * a}" cy="${H * b}" r="1.3" opacity=".8"/>`).join("")}</g><circle cx="${W - 150}" cy="56" r="56" fill="url(#${u}sun)"/><circle cx="${W - 150}" cy="56" r="15" fill="#e0e7ff"/>`
        : `<circle cx="${W - 150}" cy="60" r="78" fill="url(#${u}sun)"/><circle cx="${W - 150}" cy="60" r="23" fill="#fde047"/><g fill="#fff" opacity=".85"><ellipse cx="${W - 420}" cy="54" rx="44" ry="11"/><ellipse cx="${W - 390}" cy="46" rx="28" ry="10"/></g>`}
      <ellipse cx="${W / 2}" cy="${gy + 4}" rx="${W}" ry="20" fill="${night ? "#2f4a3a" : "#6fae73"}" opacity=".6"/><rect y="${gy}" width="${W}" height="30" fill="url(#${u}road)" opacity="${night ? .7 : 1}"/>
      <g transform="translate(${sx} ${gy - 270 * s}) scale(${s})">
        <rect x="0" y="0" width="150" height="270" fill="url(#${u}wall)"/><rect x="0" y="0" width="150" height="10" fill="#b9b0a2"/>
        <rect x="22" y="40" width="58" height="70" rx="4" fill="${night ? "#fcd34d" : "#9cc7ea"}" stroke="#fff" stroke-width="4" opacity="${night ? .85 : 1}"/>
        <g transform="translate(76 120)"><rect width="56" height="86" rx="12" fill="#f8fafc" stroke="#b6bdc7"/><rect x="8" y="9" width="40" height="20" rx="6" fill="#0d141c"/>
          <text x="28" y="23" text-anchor="middle" font-size="10" font-weight="700" fill="${d.charging ? "#4ade80" : "#8da0b3"}">${d.charging && d.power != null ? num(d.power / 1000, 1) + " kW" : d.plugged ? "bereit" : "frei"}</text>
          <circle cx="28" cy="48" r="11" fill="none" stroke="${glow}" stroke-width="3.5"/>${d.charging ? `<circle cx="28" cy="48" r="11" fill="none" stroke="${glow}" stroke-width="5" opacity=".6" filter="url(#${u}gl)" class="evpulse"/>` : ""}</g>
        <g transform="translate(150 54)"><rect x="0" y="0" width="560" height="10" fill="#4b5563"/><g transform="translate(6 -11)">${pv}</g><rect x="540" y="10" width="10" height="206" fill="#6b7280"/></g>
        <path d="M300 59 H130 V66" fill="none" stroke="#3f4650" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
        <g transform="translate(92 66)"><rect width="44" height="40" rx="5" fill="${night ? "#c9ccd1" : "#eef1f4"}" stroke="#a9b0b9"/><rect x="6" y="6" width="18" height="9" rx="2" fill="#0d141c"/><circle cx="9" cy="10.5" r="1.6" fill="${pvOn ? "#4ade80" : "#64748b"}"/>
          <path d="M28 22 l6 -7 h-5 l3 -6" fill="none" stroke="${pvOn ? "#f59e0b" : "#9aa5b1"}" stroke-width="1.6" stroke-linejoin="round"/><g stroke="#b6bdc7" stroke-width="1">${[0, 1, 2, 3].map((k) => `<path d="M6 ${24 + k * 3.5} H24"/>`).join("")}</g></g>
        <path d="M114 106 V120" stroke="#3f4650" stroke-width="5" stroke-linecap="round"/>
        <path d="M0 196 H76" stroke="#8d8679" stroke-width="4" opacity="${night ? .5 : .35}"/>
        ${pvOn ? `<path d="M300 59 H130 V66 M114 106 V120" fill="none" stroke="#fde047" stroke-width="9" opacity=".28" filter="url(#${u}gl)"/><path d="M300 59 H130 V66" fill="none" stroke="#fde047" stroke-width="2.6" stroke-dasharray="6 10" stroke-linecap="round" class="evflow"/><path d="M114 106 V120" fill="none" stroke="#fde047" stroke-width="2.6" stroke-dasharray="4 6" stroke-linecap="round" class="evflow"/>` : ""}
        ${gridOn ? `<path d="M0 196 H76" fill="none" stroke="#fb923c" stroke-width="8" opacity=".3" filter="url(#${u}gl)"/><path d="M0 196 H76" fill="none" stroke="#fb923c" stroke-width="2.6" stroke-dasharray="6 10" stroke-linecap="round" class="evflow"/>` : ""}
        <g transform="translate(-66 22)">${car.svg}</g>
        ${d.plugged ? `<path d="${cab}" fill="none" stroke="#0b0e12" stroke-width="7" stroke-linecap="round"/><path d="${cab}" fill="none" stroke="#2a3038" stroke-width="2" stroke-linecap="round" opacity=".8" transform="translate(-1 -1.5)"/>${d.charging ? `<path d="${cab}" fill="none" stroke="#22e06b" stroke-width="11" opacity=".28" filter="url(#${u}gl)"/><path d="${cab}" fill="none" stroke="#86efac" stroke-width="2.2" stroke-dasharray="5 11" stroke-linecap="round" class="evflow"/>` : ""}${plug}` : ""}
      </g></svg>`;
  }
  _evBanner() {
    const d = this._evData(), N = this._evNow(d), tab = this._tmOn && this._tmOn();
    if (!d.any) return this._modHero("ev", { icon: "car", lbl: "Elektroauto & Wallbox", big: "–", sub: "Noch kein Fahrzeug eingerichtet" });
    const name = d.veh ? d.veh.name : this._evTitle(d.veh), away = this._evAway(d.veh);
    const line = !N.wbOn && !d.plugged ? (d.range != null ? `Reichweite ${num(d.range, 0)} km` : "Fahrzeug")
      : d.charging ? `Lädt${N.sun != null ? (N.sun >= 50 ? " mit Sonne" : " mit Netzstrom") : ""}${d.power != null ? " · " + num(d.power / 1000, 1) + " kW" : ""}${N.doneT ? " · fertig ca. " + N.doneT + " Uhr" : ""}`
      : N.w.state === "rauch" ? "Gestoppt: Rauchalarm" : d.plugged ? (N.soc != null && N.soc >= N.goal ? "Angesteckt · Ziel erreicht" : `Angesteckt · ${N.w.state === "wartet" ? "wartet auf Sonne" : N.w.state === "plan_wartet" ? "wartet auf das Ladefenster" : "lädt gerade nicht"}`) : away && !away.home ? `Unterwegs mit ${away.name}${away.zone ? " · " + away.zone : ""}` : away ? "Zu Hause · nicht angesteckt" : "Nicht angesteckt";
    const chips = tab ? [this._evPriceChip()].filter(Boolean) : [N.wbOn && N.c.enabled ? `<span class="chip"><i class="evdot"></i>Modus ${esc(N.modeN)}</span>` : N.wbOn ? `<span class="chip">Regelung aus</span>` : "",
      N.sun != null ? `<span class="chip">${this._gx("sun", 16, { on: 1 })}${num(N.sun, 0)} % Sonne</span>` : "", this._evPriceChip(), d.range != null ? `<span class="chip">Reichweite ${num(d.range, 0)} km</span>` : "",
      N.sn.guard && N.sn.guard.limited ? `<span class="chip">Hausanschluss ${num(N.sn.guard.total_a, 0)} von ${N.sn.guard.max_a} A</span>` : ""].filter(Boolean);
    if ((!tab)) {   /* Next: Modulkopf aus den gemeinsamen Bausteinen statt der Carport-Szene */
      const st = d.charging ? ["Lädt", "ok"] : d.plugged ? [N.soc != null && N.soc >= N.goal ? "Ziel erreicht" : "Angesteckt", "ok"] : away && !away.home ? ["Unterwegs", "mut"] : ["Nicht angesteckt", "mut"];
      const big = `<div class="s2big"><b>${N.soc != null ? (d.est ? "≈ " : "") + num(N.soc, 0) : "–"}<i>${N.soc != null ? "%" : ""}${N.soc != null && N.goal > N.soc + 0.5 ? ` → ${N.goal} %` : ""}</i></b></div>`;
      const kz = [
        N.sun != null ? this._s2Kz("Sonne", num(N.sun, 0), "%", "am Laden", null, N.sun >= 50 ? "g" : "") : "",
        d.range != null ? this._s2Kz("Reichweite", num(d.range, 0), "km", "", null, "") : "",
        N.wbOn ? this._s2Kz("Modus", N.c.enabled ? N.modeN : "aus", "", N.c.enabled ? "Regelung" : "Regelung aus", null, "") : "",
        N.sn.guard && N.sn.guard.limited ? this._s2Kz("Hausanschluss", num(N.sn.guard.total_a, 0), `von ${N.sn.guard.max_a} A`, "", null, "a") : "",
      ].filter(Boolean), pc = this._evPriceChip();
      return this._s2Modkopf(name + (N.card ? " · " + N.card : ""), line, this._s2Chip(st[0], st[1]), kz, pc ? `<div class="s2pills">${pc}</div>` : "", big, "ev");
    }
    return `<div class="card hero mh a-ev evban${N.night ? " nt" : ""}">${this._evCarport(d, N, 1180, 290, { sfx: "d", sx: 1180 - 640, s: 0.9 }).replace('class="evsc"', 'class="evsc evd"')}${this._evCarport(d, N, 420, 170, { sfx: "m", sx: 40, s: 0.52 }).replace('class="evsc"', 'class="evsc evm"')}${this._modLogo("ev")}
      <div class="evbt"><div class="lbl">${this._gx("car", 18)}${esc(name)}${N.card ? " · " + esc(N.card) : ""}</div>
        <div class="big">${N.soc != null ? (d.est ? "≈" : "") + num(N.soc, 0) + "<small>%</small>" : "–"}${N.soc != null && N.goal > N.soc + 0.5 ? `<span class="evto">→ ${N.goal} %</span>` : ""}</div>
        <div class="sub">${esc(line)}</div>${chips.length ? `<div class="chips">${chips.join("")}</div>` : ""}</div></div>`;
  }
  /* A5: Modus-Karten mit Wirkung in einem Satz, dazu Regelung an/aus und Schnellstart */
  /* „Wer lädt gerade?“ von Hand – z. B. Gastfahrzeug ohne eigene Karte. Gilt bis zum Abstecken. */
  _evWhoRow(N) {
    const sn = N.sn, c = N.c, vs = c.vehicles || [], set = sn.who_set || "", adm = this._admin();
    if (!this._wbOn() || (!vs.length && !set)) return "";
    const who = N.who, auto = !set, det = who && !who.set ? (who.kind === "guest" ? "Gastfahrzeug" : who.name) : "";
    const chip = (k, t, g) => `<button class="gsch ${set === k ? "sel" : ""}" data-act="wbwho" data-k="${esc(k)}" aria-pressed="${set === k}" ${adm ? "" : "disabled"}>${g ? this._gx(g, 18) : ""}${esc(t)}</button>`;
    return `<div class="lsec" style="margin-top:12px">${ic("car", 15)}Wer lädt gerade?</div>
      <div class="gschips evwho">${chip("", auto && det ? `Automatisch · ${det}` : "Automatisch")}${vs.map((v) => chip(v.id, v.name)).join("")}${chip("guest", "Gastfahrzeug", "people")}</div>
      <div class="mut sm" style="margin:2px 0 0">${set ? `Von Hand gewählt – gilt bis zum Abstecken${set === "guest" ? `. Es gelten Modus „${N.MN[c.guest.mode] || "–"}“ und Limit ${c.guest.limit} % des Gastfahrzeugs (Einstellungen › Gast)` : ""}.` : "Automatisch: an der Karte erkannt, sonst das Fahrzeug „ohne Karte“."}</div>`;
  }
  /* A6: Heute als Zeitleiste – neu (b24): Ausschnitt nur um die Ladungen, Ladungen als beschriftete Balken mit Sonnenanteil,
     geplante Fenster in eigener Zeile, Kennzahlen oben und eine kurze Liste darunter. Teile einer Ladung (vor b23 getrennt gezählt)
     werden hier zusammengefasst, wenn höchstens 15 Minuten dazwischen liegen. */
