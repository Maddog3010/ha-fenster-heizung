  /* ================= next2 N11b: neue Fähigkeiten der stabilen Module =================
     Gemeinsam: die Zeile „Im Hausplan“ (1, 2, 4, 8). Modul 1: Vorheizen nach Aufheizzeit, „Jetzt lüften?“. Modul 2: Verbrauchsmuster, Legionellen nach Sonne.
     Modul 3: Grundlast, Kosten je Bereich, Vorjahr. Modul 4: Starte bei Sonne, Programme, Standby. Modul 16: Monatsertrag (Spanne in 12s-solar.js).
     Werte für 3, 4 und 16 rechnet kern/koennen.py. Alles, was schaltet, ist ab Werk aus. */
  _koS() { return this._ko || (this._ko = { c: {}, ym: "", mu: "", nm: null }); }
  _koNeu(mods) { if (this._koT) return; this._koT = setTimeout(() => { this._koT = 0; if (!this._modal && !this._stOpen && mods.includes(this._mdActive())) this._render(); }, 40); }
  _koLade(teil, ym = "") {
    const C = this._koS().c, k = teil + ym, x = C[k];
    if (x && (x.busy || Date.now() - x.t < 60000)) return x.v;
    C[k] = { v: x && x.v, t: Date.now(), busy: true };
    this._hass.callWS({ type: "fenster_heizung/koennen_get", teil, ym }).then((r) => { C[k] = { v: r && typeof r === "object" ? r : null, t: Date.now() }; }).catch(() => { C[k] = { v: x && x.v, t: Date.now() }; }).finally(() => this._koNeu([teil]));
    return C[k].v;
  }
  _koTun(daten, ok) {
    return this._hass.callWS({ type: "fenster_heizung/koennen_act", ...daten }).then((r) => { this._koS().c.gs = { v: r, t: Date.now() }; this._koS().nm = null; if (ok) this._toast(ok); this._render(); }).catch((e) => this._toast((e && e.message) || "Das hat nicht geklappt"));
  }
  _koWatt(w) { return w >= 1000 ? `${num(w / 1000, 1)} kW` : `${num(w, w < 10 ? 1 : 0)} W`; }
  _koZeile(sym, b, small, rechts = "") { return `<div class="raz"><i aria-hidden="true">${this._gx(sym, 26) || ""}</i><span><b>${b}</b><small>${small}</small></span>${rechts}</div>`; }
  _koSchalter(id, an, text) { return `<button class="sw ${an ? "on" : ""}" data-act="n2kolab" data-k="${id}" aria-pressed="${an}" aria-label="${esc(text)}" ${this._admin() ? "" : "disabled"}></button>`; }

  /* ---- Zeile „Im Hausplan“ ---- */
  _koPlan(modul, slot = "") {
    if (!this._n2SchabloneAn()) return "";
    const D = this._pnStand(); if (!D || !D.bereit || D.stopp) return "";
    const jetzt = Date.now() / 1000, passt = { fh: (z) => z === "heizung", ww: (z) => z === "ww", ev: (z) => z === "auto", gs: (z) => z.startsWith("g:") }[modul];
    const B = D.bloecke.filter((b) => passt(b.zeile) && b.e > jetzt).sort((a, b) => a.s - b.s), b = B[0]; if (!b) return "";
    const X = this.constructor, z = D.zeilen.find((x) => x.id === b.zeile) || {}, woher = { sonne: "aus Sonne", akku: "aus dem Akku", netz: `zu ${num(b.ct, 0)} ct` }[b.quelle];
    const was = b.zeile === "heizung" ? `+${num(b.grad || 1, 1).replace(",0", "")} Grad` : `${this._pnKwh(b.kwh)} ${woher}`;
    return `<section class="card betipp koplz" data-kk="koplz" ${slot}><i aria-hidden="true">${this._pnGx(b.zeile, z.typ, 34)}</i><span><b>Im Hausplan: ${esc(b.titel)}</b><small>${this._pnLos(b) ? "läuft " : ""}${this._pnZeit(b)} Uhr · ${was} · ${b.frei ? "der Plan steuert" : "nur Vorschlag"}${B.length > 1 ? ` · ${B.length - 1} ${B.length === 2 ? "weiterer Block" : "weitere Blöcke"}` : ""}</small></span><span class="pnkn"><button class="pillbtn" data-act="n2pnw" data-k="${esc(b.id)}">Warum?</button><button class="pillbtn" data-act="n2pngo">Zum Plan</button></span></section>`;
  }

  /* ---- Modul 1 ---- */
  _koVorheizen(rooms) {
    const an = this._labOn("vh"), adm = this._admin(), dk = this._labV("vh_dk"), mx = this._labV("vh_max"), S = this._koS();
    const Z = rooms.map((r) => {
      if (this._learn[r.id] === undefined) { this._learnFor(r.id); }
      const d = this._learn[r.id], s = this._rkState(r); if (!s.planOn || !(s.pts || []).length) return null;
      const P = [...s.pts].sort((a, b) => a.w - b.w), cur = at(P, s.now), soll = cur && typeof cur === "object" ? cur.t : cur;
      const N = [...P.filter((p) => p.w > s.now), ...P.map((p) => ({ ...p, w: p.w + 10080 }))].find((p) => p.t > (soll == null ? 0 : soll) + 0.05); if (!N) return null;
      const tag = Math.floor(N.w / 1440) - s.today, wann = `${tag === 0 ? "heute" : tag === 1 ? "morgen" : DAYS_LONG[((Math.floor(N.w / 1440) % 7) + 7) % 7]} ${fmtT(((N.w % 1440) + 1440) % 1440)}`;
      if (!d) return { r, wann, t: N.t, lead: null, laedt: d == null };
      const ist = this._rt ? this._rt(r).t : null, fehlt = ist != null && isFinite(ist) ? Math.max(0, Math.min(dk, N.t - Number(ist))) : dk, lead = Math.min(mx, Math.round(fehlt / d.rate * 60));
      return { r, wann, t: N.t, lead, ab: fmtT((((N.w - lead) % 1440) + 1440) % 1440), rate: d.rate };
    }).filter(Boolean);
    if (!Z.length) return "";
    const lernt = Z.filter((x) => x.lead == null).length;
    return `<sw-karte slot="details" titel="Vorheizen nach Aufheizzeit">
      <div class="kosw"><span><b>${an ? "Räume heizen rechtzeitig vor" : "Räume heizen erst zur Planzeit"}</b><small>${an ? "Der Heizplan beginnt so viel früher, wie der Raum erfahrungsgemäß braucht." : "Eingeschaltet beginnt der Heizplan früher, damit es zur Planzeit schon warm ist."}</small></span>${this._koSchalter("vh", an, "Vorheizen nach Aufheizzeit")}</div>
      <div class="koli">${Z.map((x) => `<div><i style="background:${x.r.color}"></i><span><b>${esc(x.r.name)}</b><small>${num(x.t, 1)} °C ${x.wann}</small></span><em>${x.laedt ? "…" : x.lead == null ? "lernt noch" : x.lead < 5 ? "schon warm" : `${an ? "" : "wäre "}ab ${x.ab}`}</em></div>`).join("")}</div>
      ${lernt ? `<p class="mut sm">Nach ein paar Aufheizphasen kennt jeder Raum seine Zeit.</p>` : ""}
      ${an && adm ? `<div class="kofd"><span>Höchstens so früh</span>${this._labStep(["vh_max", "Höchstens vorziehen", "", "Min.", 15, 180, 15], adm)}</div>` : ""}</sw-karte>`;
  }
  _koLuft(rooms) {
    const o = this._out(), th = this._labV("lx_diff"); if (o.t == null || o.rh == null) return [];
    return rooms.map((r) => {
      const a = this._airData(r); if (!a) return null;
      const z = this._rkState(r), auf = a.open > 0 || !!z.anyOpen, d = absH(a.t, a.rh) - absH(o.t, o.rh), min = Math.max(1, Math.round(ventMin(o.t))), seit = auf ? Math.round((Date.now() - (a.since || z.since || Date.now())) / 60000) : 0;
      if (!isFinite(d)) return null;
      const lohnt = d >= th && a.rh >= 45;
      return { r, rh: a.rh, d, min, lohnt, offen: auf, seit, noch: Math.max(0, min - seit), trocken: a.rh < 40 };
    }).filter(Boolean).sort((a, b) => b.lohnt - a.lohnt || b.rh - a.rh);
  }
  _koLueften(rooms) {
    const L = this._koLuft(rooms); if (!L.length) return "";
    const n = L.filter((x) => x.lohnt && !x.offen).length, min = L[0].min;
    const satz = n ? `Ja, in ${n === L.length && n > 1 ? "allen Räumen" : `${n} von ${L.length} ${L.length === 1 ? "Raum" : "Räumen"}`}: ${min} Minuten weit öffnen reichen.` : L.some((x) => x.offen) ? (L.some((x) => x.offen && !x.noch) ? "Genug gelüftet, das Fenster kann zu." : "Es wird schon gelüftet.") : L.some((x) => x.rh >= 60) ? "Gerade bringt es wenig, draußen ist die Luft kaum trockener." : "Gerade nicht nötig.";
    return `<sw-karte slot="details" titel="Jetzt lüften?"><p class="kosatz">${satz}</p><div class="koli">${L.map((x) => {
      const t = x.offen ? (x.noch ? `noch ${x.noch} Min.` : "Fenster schließen") : x.lohnt ? `${x.min} Min.` : "warten", w = x.trocken ? "Luft ist schon trocken" : Math.abs(x.d) < 0.2 ? "draußen gleich feucht" : x.d >= 0 ? `draußen ${num(x.d, 1)} g/m³ trockener` : `draußen ${num(-x.d, 1)} g/m³ feuchter`;
      return `<div><i style="background:${x.r.color}"></i><span><b>${esc(x.r.name)}</b><small>${num(x.rh, 0)} % Luftfeuchte · ${w}</small></span><em class="${x.lohnt || (x.offen && !x.noch) ? "g" : ""}">${t}</em></div>`; }).join("")}</div></sw-karte>`;
  }

  /* ---- Modul 2 ---- */
  _koMuster(sh, erz) {
    this._labLoad(); const D = this._labSnap().dz; if (!D) return "";
    const an = this._labOn("dz"), S = this._koS(), we = S.mu ? S.mu === "we" : [0, 6].includes(new Date().getDay()), M = (we ? D.me : D.mw) || { n: 0, h: [] }, mx = Math.max(0.2, ...M.h), T = we ? D.we : D.wd;
    const seg = `<span class="rasg komu" role="group" aria-label="Tage">${[["wd", "Werktags"], ["we", "Wochenende"]].map(([k, t]) => `<button class="${(k === "we") === we ? "on" : ""}" aria-pressed="${(k === "we") === we}" data-act="n2komu" data-k="${k}">${t}</button>`).join("")}</span>`;
    const rest = D.rest, satz = rest == null ? `Das Modul lernt gerade, wann ihr warmes Wasser braucht: ${D.seen} ${D.seen === 1 ? "Tag" : "Tage"} beobachtet.`
      : rest < 0.5 ? "Heute wird üblicherweise kein warmes Wasser mehr gebraucht." : `Bis Mitternacht wird üblicherweise noch ${rest < 1.5 ? "einmal" : `${num(rest, 0)}-mal`} warmes Wasser gebraucht.${sh != null ? (sh >= rest ? ` Der Speicher reicht dafür (ca. ${sh} ${sh === 1 ? "Dusche" : "Duschen"}).` : ` Der Speicher reicht noch für ca. ${sh} ${sh === 1 ? "Dusche" : "Duschen"}.`) : ""}`;
    const bild = M.n >= 1 ? `<div class="kohs" role="img" aria-label="Warmwasser je Stunde, ${we ? "Wochenende" : "werktags"}: ${M.h.map((v, i) => (v >= mx * 0.4 ? `${i} Uhr` : "")).filter(Boolean).join(", ") || "keine Häufung"}">${M.h.map((v, i) => `<i style="height:${Math.max(4, v / mx * 100).toFixed(0)}%" class="${v >= mx * 0.4 ? "h" : ""}" title="${i} Uhr: ${num(v, 1)} Entnahmen am Tag"></i>`).join("")}</div><div class="kohx" aria-hidden="true"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>` : "";
    return `<sw-karte slot="details" titel="Verbrauchsmuster"><p class="kosatz">${satz}</p>${seg}${bild}
      ${erz ? `<div class="kosw"><span><b>Vor diesen Zeiten aufheizen</b><small>${!an ? "Heizt den Speicher passend vor, zusätzlich zum Zeitplan." : !D.ready ? `Beginnt nach ${D.need} Lerntagen, ${D.seen} sind geschafft.` : T && T.length ? `${we ? "Wochenende" : "Werktags"} vor ${T.join(", ")} Uhr.` : "Bisher gibt es keine feste Zeit."}</small></span>${this._koSchalter("dz", an, "Vor diesen Zeiten aufheizen")}</div>${an && this._admin() ? `<div class="kofd"><span>So früh vorher</span>${this._labStep(["dz_lead", "Vorlauf", "", "Min.", 15, 120, 15], true)}</div>` : ""}` : ""}</sw-karte>`;
  }
  _koLegSonne() {
    this._labLoad(); const D = this._labSnap().ld, an = this._labOn("ld"); if (!D || D.on_leg === false || D.found === false || D.plan_day == null) return "";
    const plan = DAYS_LONG[D.plan_day], eff = DAYS_LONG[D.eff_day];
    return `<sw-karte slot="details" titel="Legionellenschutz am sonnigen Tag"><div class="kosw"><span><b>${an && D.shift > 0 ? `Läuft am ${eff} statt am ${plan}` : `Läuft am ${plan}, ${esc(D.time || "")} Uhr`}</b><small>${an ? `Unter ${num(this._labV("ld_min"), 0)} kWh Sonne wartet der Lauf auf einen besseren Tag, höchstens ${num(this._labV("ld_wait"), 0)} Tage. Ist er überfällig, läuft er sofort.` : "Eingeschaltet wartet der Lauf auf einen sonnigen Tag und nutzt eigenen Strom."}</small></span>${this._koSchalter("ld", an, "Legionellenschutz am sonnigen Tag")}</div>
      <div class="koli"><div><span><b>Sonne heute</b></span><em>${D.today != null ? `${num(D.today, 1)} kWh` : "–"}</em></div><div><span><b>Sonne morgen</b></span><em>${D.tomorrow != null ? `${num(D.tomorrow, 1)} kWh` : "–"}</em></div></div>
      ${an && this._admin() ? `<div class="kofd"><span>Sonnig ab</span>${this._labStep(["ld_min", "Mindestprognose", "", "kWh", 3, 30, 1], true)}</div>` : ""}</sw-karte>`;
  }

  /* ---- Modul 9: Was das Wetter für dein Haus heißt ---- */
  _koWetter(S) {
    const H = S.haus, Z = [], hat = (m) => this._mdList().some((x) => x.id === m), adm = this._admin(); if (!H) return "";
    const um = (w, t) => { const d = new Date(t); return `${d.toDateString() === new Date().toDateString() ? "" : "morgen "}${w} ${d.getHours()} Uhr`; }, nz = (v) => num(v, 0).replace("-", "−");
    const kn = (act, k, t) => `<button class="pillbtn" data-act="${act}" data-k="${k}">${t}</button>`, offen = S.open || [], bald = H.regen && new Date(H.regen) - Date.now() < 6 * 36e5;
    const nass = (this._wxsNames && (S.state && S.state.now || {}).wet) === true;
    if (offen.length && (bald || nass)) Z.push(["windowOpen", `${nass ? "Es regnet" : `Regen ${um("ab", H.regen)}`}, ${offen.length} ${offen.length === 1 ? "Fenster ist" : "Fenster sind"} offen`, offen.slice(0, 3).map(esc).join(", "), hat("fh") ? kn("hzgo", "fh", "Räume") : ""]);
    if (H.wind != null && H.wind >= 50) Z.push(["weather", `Bis ${num(H.wind, 0)} km/h Wind ${um("gegen", H.wind_t)}`, "Markise einfahren, lose Dinge im Garten sichern", hat("rb") ? kn("hzgo", "rb", "Rollläden") : ""]);
    if (H.min != null && H.min <= 0) Z.push(["frost", `Frost bis ${nz(H.min)} °C ${um("gegen", H.min_t)}`, "Außenhahn abdrehen, Scheiben und Wege können glatt sein", hat("ga") ? kn("hzgo", "ga", "Garten") : ""]);
    if (H.min != null && H.min <= 5 && hat("fh")) Z.push(["radiator", `Die Nacht wird kalt (${nz(H.min)} °C)`, this._labOn("vh") ? "Die Räume heizen rechtzeitig vor" : "Räume brauchen länger, bis sie warm sind. Vorheizen hilft.", this._labOn("vh") ? "" : adm ? `<button class="pillbtn" data-act="n2kolab" data-k="vh" aria-label="Vorheizen einschalten">Einschalten</button>` : ""]);
    if (H.max != null && H.max >= 28) Z.push(["sun", `Bis ${num(H.max, 0)} °C ${um("gegen", H.max_t)}`, "Morgens lüften, tagsüber Fenster und Rollläden zu", hat("rb") ? kn("hzgo", "rb", "Rollläden") : ""]);
    if (H.summe != null && H.summe >= 3 && hat("ga")) Z.push(["garden", `${num(H.summe, 0)} mm Regen bis morgen`, "Gießen kannst du auslassen", kn("hzgo", "ga", "Garten")]);
    const sp = hat("sp") ? (this._spLoad(), this._sp()) : null, b = sp && sp.found ? sp.best : null;
    if (b && b.kwh >= 1.5 && !(sp.best_day === "today" && new Date().getHours() >= b.to)) Z.push(["sun", `${sp.best_day === "today" ? "Heute" : "Morgen"} ${b.from}–${b.to} Uhr am meisten Sonne`, `Rund ${num(b.kwh, 1)} kWh, gut für Waschmaschine oder Auto`, kn("n2pngo", "", "Zum Plan")]);
    const w = Object.entries(this._hass.states).find(([k]) => k.startsWith("weather."));
    if (w) { const { rh, wind, wet } = this._wlNow(w[1]), mw = this._labV("wl_wind"), lv = wet || bald || (rh != null && rh > 85) ? 2 : (rh != null && rh > 75) || (wind != null && wind < mw) ? 1 : 0;
      Z.push(["washer", ["Wäsche trocknet draußen gut", "Wäsche trocknet draußen langsam", "Wäsche besser drinnen trocknen"][lv], [rh != null ? `${num(rh, 0)} % Luftfeuchte` : "", wind != null ? `Wind ${num(wind, 0)} km/h` : "", bald ? `Regen ${um("ab", H.regen)}` : wet ? "es ist nass" : ""].filter(Boolean).join(" · "), ""]); }
    const L = this._koLuft(this._collect()), n = L.filter((x) => x.lohnt && !x.offen).length;
    if (n && hat("fh")) Z.push(["window", `Lüften lohnt in ${n} ${n === 1 ? "Raum" : "Räumen"}`, `${L[0].min} Minuten weit öffnen reichen`, kn("hzgo", "fh", "Räume")]);
    return Z.length ? `<sw-karte titel="Was das Wetter für dein Haus heißt"><div class="kowx">${Z.slice(0, 7).map(([s, t, u, k]) => this._koZeile(s, t, u, k)).join("")}</div></sw-karte>` : "";
  }

  /* ---- Modul 4 ---- */
  _koGs() {
    const D = this._koLade("gs"); if (!D || !D.geraete || !D.geraete.length) return "";
    const adm = this._admin(), S = this._koS(), G = D.geraete.filter((g) => !g.dauer), sy = (g) => this.constructor.PN_TYP[g.typ] || "plug", uhr = (t) => this._pnUhr(t);
    const dur = (s) => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} Min.`; };
    const sonne = G.length ? `<section class="card"><h3 class="pnh">Starte bei Sonne</h3><p class="kosatz">Gerade ${D.frei >= 50 ? `sind ${this._koWatt(D.frei)} Überschuss frei` : "ist kein Überschuss da"}.</p>${G.map((g) => this._koZeile(sy(g), esc(g.name),
      g.an ? "läuft gerade" : g.sonne ? `wartet auf Sonne, spätestens ${uhr(g.sonne)} Uhr` : g.start ? `startet ab etwa ${this._koWatt(g.bedarf * 0.7)} Überschuss` : "ohne Fernstart: du bekommst eine Erinnerung",
      !adm || g.an ? "" : g.sonne ? `<button class="pillbtn" data-act="n2koso" data-k="${esc(g.id)}|">Abbrechen</button>` : `<span class="kozeit"><label>spätestens <input type="time" data-kob="${esc(g.id)}" value="${esc((S.bis || {})[g.id] || "16:00")}"></label><button class="pillbtn pri" data-act="n2koso" data-k="${esc(g.id)}">Los</button></span>`)).join("")}
      <p class="mut sm">Belade das Gerät vorher. Es startet, sobald der Überschuss drei Minuten lang reicht, sonst zur gewählten Uhrzeit.${G.some((g) => g.start) ? "" : " Eine Start-Taste wählst du im Hausplan unter Einstellungen."}</p></section>` : "";
    const P = G.filter((g) => g.programme.length || g.laeuft), prog = P.length ? `<section class="card"><h3 class="pnh">Programme</h3>${P.map((g) => `<div class="kopg"><h4>${esc(g.name)}${g.laeuft ? `<em>läuft: ${esc(g.laeuft.name || `Programm ${"ABCDEF"[g.laeuft.i]}`)}, noch etwa ${dur(g.laeuft.rest)}</em>` : ""}</h4>${g.programme.map((p, i) => {
      const k = `${g.id}|${i}`, nm = p.name || `Programm ${"ABCDEF"[i]}`;
      return S.nm === k ? `<div class="kopz"><input type="text" maxlength="24" data-kon="1" value="${esc(p.name)}" placeholder="z. B. Eco 50" aria-label="Name für ${esc(nm)}"><button class="pillbtn pri" data-act="n2kons" data-k="${esc(k)}">Speichern</button></div>`
        : `<div class="kopz"><span><b>${esc(nm)}</b><small>${num(p.kwh, 1)} kWh · ${dur(p.dur)}${p.eur != null ? ` · ${num(p.eur, 2)} €` : ""} · ${p.n} Läufe</small></span>${adm ? `<button class="lnk" data-act="n2konm" data-k="${esc(k)}" aria-label="${esc(nm)} benennen">${p.name ? "Ändern" : "Benennen"}</button>` : ""}</div>`; }).join("")}</div>`).join("")}</section>` : "";
    const B = D.standby, mx = Math.max(1, ...B.L.map((x) => x.w)), stand = B.L.length ? `<section class="card"><h3 class="pnh">Standby</h3><p class="kosatz">Ausgeschaltet brauchen deine Geräte zusammen ${this._koWatt(B.w)}${B.eur >= 1 ? `, das sind etwa ${num(B.eur, 0)} € im Jahr` : ""}.</p>${B.L.slice(0, 6).map((x) => `<div class="kobk"><span>${esc(x.name)}${x.mehr ? `<em>${this._koWatt(x.mehr)} mehr als sonst</em>` : ""}</span><b>${this._koWatt(x.w)} · ${num(x.eur, x.eur < 10 ? 2 : 0)} €</b><i><u style="width:${Math.max(3, x.w / mx * 100).toFixed(0)}%;--f:var(--sw-fuell-${x.mehr ? "warnung,var(--sw-warnung)" : "info,var(--sw-info)"})"></u></i></div>`).join("")}</section>` : "";
    return `<div class="kogr">${sonne}${prog}${stand}</div>`;
  }

  /* ---- Modul 3 ---- */
  _koEn() {
    const S = this._koS(), D = this._koLade("en", S.ym); if (!D || !D.grundlast) return "";
    const g = D.grundlast, T = g.tage || [], mx = Math.max(1, ...T.map((x) => x.w));
    const grund = g.w == null ? "" : `<section class="card"><h3 class="pnh">Grundlast</h3><p class="kosatz">${g.hoch ? `<b class="t-warnung">Nachts braucht das Haus jetzt ${this._koWatt(g.w)}, sonst waren es ${this._koWatt(g.vor)}.</b> Das sind etwa ${num(g.mehr_eur, 0)} € mehr im Jahr. Läuft etwas Neues durch?` : `Nachts braucht das Haus dauernd ${this._koWatt(g.w)}, das sind etwa ${num(g.eur, 0)} € im Jahr.${g.vor != null ? ` In den Wochen davor waren es ${this._koWatt(g.vor)}.` : ""}`}</p>
      <div class="kohs" role="img" aria-label="Grundlast der letzten ${T.length} Nächte, zuletzt ${T.length ? num(T[T.length - 1].w, 0) : 0} Watt">${T.map((x, i) => `<i class="${i >= T.length - 7 ? (g.hoch ? "w" : "h") : ""}" style="height:${Math.max(4, x.w / mx * 100).toFixed(0)}%" title="${new Date(x.d + "T12:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" })}: ${num(x.w, 0)} W"></i>`).join("")}</div><div class="kohx" aria-hidden="true"><span>vor ${T.length} Nächten</span><span>letzte Nacht</span></div></section>`;
    const F = { ev: "info", gs: "gut", fh: "warnung", rest: "neutral" }, bereich = D.bereiche.length > 1 ? `<section class="card"><div class="kohd"><h3 class="pnh">Kosten je Bereich</h3><select data-kom="1" aria-label="Monat">${D.monate.map((m) => `<option value="${m.ym}" ${m.ym === D.ym ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></div>
      ${D.bereiche.map((b) => `<div class="kobk"><span>${esc(b.name)}</span><b>${num(b.eur, 2)} € · ${num(b.kwh, 0)} kWh</b><i><u style="width:${Math.max(2, b.pct)}%;--f:var(--sw-fuell-${F[b.id]},var(--sw-${F[b.id]},var(--sw-leise)))"></u></i></div>`).join("")}
      <p class="mut sm">${D.eur != null ? `Zusammen ${num(D.eur, 2)} €.` : ""} Auto und Geräte rechnen mit ihrem eigenen Preis, der Rest mit dem Durchschnitt.</p></section>` : "";
    const V = (D.vorjahr || []).filter((m) => m.use != null || m.vor != null), vm = Math.max(1, ...V.map((m) => Math.max(m.use || 0, m.vor || 0))), beide = V.filter((m) => m.use != null && m.vor != null), su = beide.reduce((a, m) => a + m.use, 0), sv = beide.reduce((a, m) => a + m.vor, 0), p = sv > 0 ? Math.round((su - sv) / sv * 100) : 0;
    const vor = !D.sponsor ? `<section class="card"><h3 class="pnh">Vergleich mit dem Vorjahr</h3><div class="n2leer">Zwölf Monate neben den gleichen Monaten im Jahr davor gibt es für Sponsoren. <button class="lnk" data-act="spnopen">Mehr dazu</button></div></section>`
      : !beide.length ? `<section class="card"><h3 class="pnh">Vergleich mit dem Vorjahr</h3><div class="n2leer">Dafür braucht es Werte aus dem Vorjahr. Sie sammeln sich von selbst.</div></section>`
        : `<section class="card kobr"><h3 class="pnh">Vergleich mit dem Vorjahr</h3><p class="kosatz">${p === 0 ? "Ihr braucht genauso viel Strom wie im Vorjahr." : `Ihr braucht ${Math.abs(p)} % ${p < 0 ? "weniger" : "mehr"} Strom als im Vorjahr.`}</p><div class="kovj" role="img" aria-label="Verbrauch je Monat: ${V.map((m) => `${m.name} ${m.use == null ? "–" : num(m.use, 0)}, Vorjahr ${m.vor == null ? "–" : num(m.vor, 0)} Kilowattstunden`).join("; ")}">${V.map((m) => `<div title="${m.name}: ${m.use == null ? "–" : num(m.use, 0)} kWh, Vorjahr ${m.vor == null ? "–" : num(m.vor, 0)} kWh"><span><i class="v" style="height:${((m.vor || 0) / vm * 100).toFixed(0)}%"></i><i style="height:${((m.use || 0) / vm * 100).toFixed(0)}%"></i></span><small>${m.name}</small></div>`).join("")}</div><div class="pnle"><span style="--f:var(--sw-leise)">Vorjahr</span><span style="--f:var(--sw-fuell-gut,var(--sw-gut))">jetzt</span></div></section>`;
    return `<div class="kogr zwei">${grund}${bereich}${vor}</div>`;
  }

  /* ---- Modul 16 ---- */
  _koSpanne() { const D = this._koLade("sp"); return D && D.spanne ? D.spanne : null; }
  _koErtrag() {
    const D = this._koLade("sp"), m = D && D.monat; if (!m) return "";
    const B = this._spnS().active && this._beJetzt(), z = B && B.ziele.find((x) => x.art === "ertrag" && x.ym === m.ym), name = new Date(m.ym + "-15").toLocaleDateString("de-DE", { month: "long" }), max = Math.max(m.bis, z ? z.wert : 0, 1), pc = (v) => (v / max * 100).toFixed(1);
    return `<sw-karte slot="details" titel="Ertrag im ${name}"><p class="kosatz">Bisher ${num(m.ist, 0)} kWh. Bis Monatsende werden es voraussichtlich ${m.von === m.bis ? num(m.bis, 0) : `${num(m.von, 0)} bis ${num(m.bis, 0)}`} kWh.</p>
      <div class="koer" role="img" aria-label="Bisher ${num(m.ist, 0)}, erwartet ${num(m.von, 0)} bis ${num(m.bis, 0)} Kilowattstunden${z ? `, Ziel ${num(z.wert, 0)}` : ""}"><u style="width:${pc(m.bis)}%"></u><i style="width:${pc(m.ist)}%"></i>${z ? `<em style="left:${pc(z.wert)}%"></em>` : ""}</div>
      ${z ? `<p class="mut sm">Ziel ${num(z.wert, 0)} kWh: ${esc(z.text)}</p>` : this._spnS().active ? `<button class="lnk" data-act="n2bego" data-k="z">Monatsziel setzen ›</button>` : ""}</sw-karte>`;
  }

  /* ---- Bedienung ---- */
  _n2KoAct(a, k) {
    const S = this._koS();
    if (a === "n2komu") { S.mu = k; this._render(); return true; }
    if (a === "n2koef") return this._koEfAct(k);
    if (!this._admin()) return true;
    if (a === "n2kolab") {
      const c = this._labCfg(), an = c.on.includes(k); if (!LAB_FEST.includes(k)) return true;
      this._labSet({ on: an ? c.on.filter((x) => x !== k) : [...c.on, k] });
      this._toast({ vh: an ? "Räume heizen wieder erst zur Planzeit" : "Räume heizen ab jetzt rechtzeitig vor", dz: an ? "Es gilt nur noch der Zeitplan" : "Der Speicher heizt vor euren üblichen Zeiten auf", ld: an ? "Der Lauf bleibt am festen Tag" : "Der Lauf wartet ab jetzt auf Sonne" }[k] || "Gespeichert"); return true;
    }
    if (a === "n2koso") {
      const weg = k.endsWith("|"), id = weg ? k.slice(0, -1) : k, i = [...this.shadowRoot.querySelectorAll("[data-kob]")].find((x) => x.dataset.kob === id), bis = weg ? "" : (i && i.value) || "16:00";
      S.bis = { ...(S.bis || {}), [id]: bis || "16:00" }; this._koTun({ act: "sonne", geraet: id, bis }, weg ? "Wartet nicht mehr auf Sonne" : "Wartet jetzt auf Sonne"); return true;
    }
    if (a === "n2konm") { S.nm = k; this._render(); setTimeout(() => { const i = this.shadowRoot.querySelector("[data-kon]"); if (i) i.focus(); }, 0); return true; }
    if (a === "n2kons") {
      const [id, n] = k.split("|"), D = S.c.gs && S.c.gs.v, p = ((D && D.geraete.find((g) => g.id === id)) || { programme: [] }).programme[+n], i = this.shadowRoot.querySelector("[data-kon]"); if (!p || !i) { S.nm = null; this._render(); return true; }
      this._koTun({ act: "name", geraet: id, kwh: p.kwh, dur: p.dur, name: i.value.trim() }, "Name gespeichert"); return true;
    }
    return true;
  }
  /* change, input und keydown kommen gesammelt aus 06 */
  _koEreignis(e) {
    const t = e.target, d = t && t.dataset; if (!d) return;
    if (e.type === "change" && d.kom) { this._koS().ym = t.value; this._render(); }
    else if (e.type === "change" && d.kob) { const S = this._koS(); S.bis = { ...(S.bis || {}), [d.kob]: t.value }; }
    else if (e.type === "input" && d.koefr) { this._koS().ef = +t.value; this._koEfNeu(); }
    else if (e.type === "keydown" && d.kon && e.key === "Enter") this._n2KoAct("n2kons", this._koS().nm);
    else if (e.type === "keydown" && d.kon && e.key === "Escape") { this._koS().nm = null; this._render(); }
    else if (e.type === "keydown" && d.pg) this._wpTaste(e, t);
  }

  /* ---- Heizplan: Schaltpunkte im Wochenbild ziehen ---- */
  _wpWoche(m, pts, today) {
    const d = m.draft;
    return DAYS.map((x, k) => { const sg = segs(pts, k), lo = Math.min(...sg.map((q) => q.t)), hi = Math.max(...sg.map((q) => q.t));
      const G = d.entries.map((e, i) => (e.days.includes(k) ? `<button class="pgr" role="slider" data-pg="1" data-i="${i}" data-d="${k}" style="left:${(toMin(e.time) / 14.4).toFixed(2)}%;--c:${heat(e.temp)}" aria-label="${DAYS_LONG[k]}, ${num(e.temp, 1)} Grad ab" aria-valuemin="0" aria-valuemax="1425" aria-valuenow="${toMin(e.time)}" aria-valuetext="${e.time} Uhr"></button>` : "")).join("");
      return `<div class="wd zi ${m.day === k ? "sel" : ""} ${k === today ? "today" : ""}"><button class="wdt" data-act="pday" data-d="${k}" aria-pressed="${m.day === k}" aria-label="${DAYS_LONG[k]}">${x}</button><div class="wdz"><div class="wdb" data-wb="${k}">${barRow(pts, k, k === today ? nowMin() : null)}</div>${G}</div><em data-we="${k}">${lo === hi ? num(lo, 1) + "°" : num(lo, 1) + "–" + num(hi, 1) + "°"}</em></div>`; }).join("");
  }
  /* neue Uhrzeit für einen Schaltpunkt: 15-Minuten-Raster, zwei Punkte desselben Tages nie auf derselben Zeit */
  _wpSetze(i, min) {
    const m = this._modal, e = m && m.type === "plan" && m.draft.entries[i]; if (!e) return false;
    const n = Math.max(0, Math.min(1425, Math.round(min / 15) * 15)), t = fmtT(n);
    if (t === e.time || m.draft.entries.some((o, j) => j !== i && o.time === t && o.days.some((x) => e.days.includes(x)))) return false;
    e.time = t; return true;
  }
  _wpMalen(i) {
    const m = this._modal, box = this.shadowRoot.getElementById("modal"), pts = points(m.draft.entries), today = Math.floor(nowMin() / 1440), e = m.draft.entries[i], mi = toMin(e.time);
    box.querySelectorAll("[data-wb]").forEach((b) => { const k = +b.dataset.wb; b.innerHTML = barRow(pts, k, k === today ? nowMin() : null); });
    box.querySelectorAll(`.pgr[data-i="${i}"]`).forEach((g) => { g.style.left = `${(mi / 14.4).toFixed(2)}%`; g.classList.add("zg"); g.dataset.t = e.time; g.setAttribute("aria-valuenow", mi); g.setAttribute("aria-valuetext", `${e.time} Uhr`); });
  }
  _wpZieh(ev) {
    const g = ev.target && ev.target.closest && ev.target.closest(".pgr"); if (!g || ev.button > 0) return;
    ev.preventDefault(); const i = +g.dataset.i, r = g.parentElement.getBoundingClientRect(), x0 = ev.clientX, start = toMin(this._modal.draft.entries[i].time); let bewegt = false;
    try { g.setPointerCapture(ev.pointerId); } catch (_) { /* egal */ }
    this._wpMalen(i);
    g.onpointermove = (e) => { if (Math.abs(e.clientX - x0) > 3) bewegt = true; if (bewegt && this._wpSetze(i, start + (e.clientX - x0) / r.width * 1440)) this._wpMalen(i); };
    g.onpointerup = g.onpointercancel = () => { g.onpointermove = g.onpointerup = g.onpointercancel = null; if (!bewegt) this._modal.day = +g.dataset.d; this._renderModal(); };
  }
  _wpTaste(ev, g) {
    const s = { ArrowLeft: -15, ArrowDown: -15, ArrowRight: 15, ArrowUp: 15, PageDown: -60, PageUp: 60 }[ev.key]; if (!s) return;
    ev.preventDefault(); const i = +g.dataset.i; if (this._wpSetze(i, toMin(this._modal.draft.entries[i].time) + s)) this._wpMalen(i);
  }

  /* ---- Modul 19: der Hausplan im Fluss-Bild, bis 24 Stunden voraus ---- */
  _koEfDa() { const D = this._pnStand(); return !!(D && D.bereit && !D.stopp && D.kurve); }
  _koEfLage(items) {
    const D = this._pnStand(), S = this._koS(), V = D.von, t = Math.max(V, Math.min(V + 86399, Math.max(V, Math.floor(Date.now() / 1000)) + (S.ef || 0) * 900)), h = Math.min(23, Math.floor((t - V) / 3600));
    const f = (t - V) / 3600 - h - 0.5, nb = Math.max(0, Math.min(23, h + Math.sign(f))), pv = (D.kurve.pv[h] * (1 - Math.abs(f)) + D.kurve.pv[nb] * Math.abs(f)) * 1000;
    const L = {}; D.bloecke.filter((b) => b.s <= t && b.e > t).forEach((b) => { const kw = b.kwh / Math.max(0.25, (b.e - b.s) / 3600) * 1000; L[b.zeile] = b.zeile === "akku" && b.quelle === "akku" ? -kw : kw; });
    const ger = this._gsState().devices || [], zu = (n) => { const s = `${n.image || ""} ${n.name || ""}`.toLowerCase(), g = ger.find((d) => d.ent && [n.top, n.bottom, n.left, n.right, n.ent, n.entity, n.power].includes(d.ent)); return g ? `g:${g.id}` : /car|auto|wallbox/.test(s) ? "auto" : /boiler|warmwasser|speicherwasser/.test(s) ? "ww" : ""; };
    const grund = (D.kurve.grund || 0.4) * 1000, last = Object.entries(L).filter(([z]) => z !== "akku").reduce((a, [, w]) => a + w, 0), haus = grund + last, roh = L.akku || 0, akku = roh < 0 ? -Math.min(-roh, Math.max(0, haus - pv)) : roh, netz = pv - haus - akku;   /* netz > 0: Einspeisung */
    let pvI = 0, baI = 0; const weg = new Set();
    const I = items.map((x) => {
      const z = x.src ? "" : zu(x.n); let w = 0;
      if (x.src) w = x.kind === "pv" ? (pvI++ ? 0 : -pv) : x.kind === "bat" ? (baI++ ? 0 : akku) : x.kind === "net" ? netz : 0; else if (z && L[z]) { w = L[z]; weg.add(z); }
      return { ...x, w, nd: false, on: Math.abs(w) > 5, n: { name: x.n.name, image: x.n.image, image_alt: x.n.image_alt, color: x.n.color, flow: x.n.flow, xy: x.n.xy, link: x.n.link, bottom_label: "" } };
    });
    const bat = Math.max(0, -akku), rein = Math.min(pv, haus), mix = { pv: rein, bat, net: Math.max(0, haus - rein - bat), oth: 0 }; mix.tot = mix.pv + mix.bat + mix.net;
    return { t, items: I, haus, pv, akku, netz, ct: D.kurve.ct[h], mix, L, D };
  }
  _koEfTxt(X) {
    const f = (w) => this._efxFmtW(Math.abs(w)), d = new Date(X.t * 1000), tag = d.toDateString() === new Date().toDateString() ? "Heute" : "Morgen";
    const L = X.D.bloecke.filter((b) => b.s <= X.t && b.e > X.t);
    return `<b>${tag} ${this._pnUhr(X.t)}</b><span>${X.pv > 20 ? `Sonne ${f(X.pv)}` : "keine Sonne"} · ${X.netz > 20 ? `${f(X.netz)} ins Netz` : X.netz < -20 ? `${f(X.netz)} aus dem Netz zu ${num(X.ct, 0)} ct` : "kein Netzstrom"}</span>${L.map((b) => `<button class="pillbtn" data-act="n2pnw" data-k="${esc(b.id)}">${esc(b.titel)}</button>`).join("")}`;
  }
  _koEf(items, narrow, cls) {
    const X = this._koEfLage(items), alt = this._efMix; this._koEfI = { items, narrow };
    this._efMix = X.mix; let bild; try { bild = this._efxNeu(X.items, X.haus, false, narrow ? "m" : undefined); } finally { this._efMix = alt; }
    const n = Math.max(1, Math.floor((X.D.von + 86399 - Math.max(X.D.von, Date.now() / 1000)) / 900));
    return `<sw-karte titel="So plant das Haus"><div class="koef"><div class="koeft" aria-live="polite">${this._koEfTxt(X)}</div><label class="koefr"><span>jetzt</span><input type="range" min="0" max="${n}" step="1" value="${Math.min(n, this._koS().ef || 0)}" data-koefr="1" aria-label="Zeit voraus" aria-valuetext="${this._pnUhr(X.t)} Uhr"><span>+24 Std.</span></label></div><div class="${cls} koplan">${bild}</div></sw-karte>`;
  }
  /* Beim Ziehen nur Bild und Text tauschen, der Regler bleibt in der Hand */
  _koEfNeu() {
    const sr = this.shadowRoot, P = this._koEfI, b = sr.querySelector(".koplan"), t = sr.querySelector(".koeft"), r = sr.querySelector("[data-koefr]"); if (!P || !b || !t) return;
    const X = this._koEfLage(P.items), alt = this._efMix; this._efMix = X.mix; try { b.innerHTML = this._efxNeu(X.items, X.haus, false, P.narrow ? "m" : undefined); } finally { this._efMix = alt; }
    t.innerHTML = this._koEfTxt(X); if (r) r.setAttribute("aria-valuetext", `${this._pnUhr(X.t)} Uhr`); this._efxNeuLines();
  }
  _koEfAct() { return true; }
