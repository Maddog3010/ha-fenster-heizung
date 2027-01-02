  /* ================= next2 · Modul 1: alle Einstellungen an einem Ort (2027.1.1n6) =================
     Ein Baustein für zwei Orte: Der Knopf „Einstellungen“ auf der Modulseite öffnet ihn als Blatt, Einstellungen › Module zeigt
     denselben Inhalt als Seite (_modal {type:"fh", s:<Bereich>, r:<Raum>}). Felder stehen einmal in FHX_F; daraus entstehen die
     Bereiche fürs Haus und die Raum-Ansicht. Alles sammelt sich im Entwurf _fhE und wird erst mit „Speichern“ übernommen.
     Haus-Werte liegen im Backend (raumregeln.py). Eine Änderung geht an alle Räume, die bisher dem Haus gefolgt sind; Räume mit einem
     anderen Wert behalten ihn („weicht ab“). */
  static FHX_S = [
    ["Gilt für alle Räume", [["plan", "schedule", "Heizplan"], ["fen", "windowOpen", "Fenster"], ["anw", "people", "Anwesenheit"], ["wet", "weather", "Wetter & Sommer"], ["mel", "bell", "Meldungen"], ["kos", "euro", "Verbrauch & Kosten"]]],
    ["Einzeln", [["rau", "flat", "Räume"], ["ger", "plug", "Geräte"]]],
    ["Nur für dich", [["ans", "palette", "Ansicht"]]],
  ];
  /* art: zahl | wahl | zeit | text | ent (eine Entität) | liste (mehrere). x = nur „Experte“. s = Bereich fürs Haus, fehlt er, gehört das Feld nur dem Raum */
  static FHX_F = {
    window_sensors: { t: "Fenster", art: "liste", dom: ["binary_sensor"], muss: "ein Fensterkontakt", ohne: "Ohne Fensterkontakt pausiert die Heizung hier nicht von selbst." },
    thermostats: { t: "Thermostate", art: "liste", dom: ["climate"], muss: "ein Thermostat", ohne: "Ohne Thermostat meldet dieser Raum nur offene Fenster. Heizplan und Absenken wirken hier nicht." },
    room_temp_sensor: { t: "Temperaturfühler", art: "ent", dom: ["sensor"], cls: "temperature", h: "Misst, was im Raum ankommt, nicht am heißen Heizkörper. Fällt er aus, regelt das Thermostat allein weiter." },
    humidity_sensor: { t: "Feuchtefühler", art: "ent", dom: ["sensor"], cls: "humidity", h: "Für Lüftungstipps, Schimmelwarnung und Entfeuchter." },
    pr_entity: { t: "Präsenzmelder", art: "ent", dom: ["binary_sensor", "sensor", "input_boolean"], re: /pr[äa]sen|bewegung|motion|occup|mmwave|fp2|anwesen|personen|people/i, cls2: ["occupancy", "presence", "motion"], h: "Ist jemand im Raum, wird auf die Wohlfühltemperatur geheizt." },
    pr_temp: { t: "Temperatur, wenn jemand da ist", art: "zahl", e: "°C", min: 5, max: 30, step: 0.5, wenn: (d) => d.pr_on === "on" },
    open_delay: { s: "fen", t: "Heizung pausiert nach", art: "zahl", e: "Min.", f: 60, min: 0, max: 60, step: 0.5, h: "So lange muss das Fenster offen sein." },
    action: { s: "fen", t: "Bei offenem Fenster", art: "wahl", opt: [["off", "Thermostat aus"], ["setback", "Absenken"], ["keep", "Nichts tun"]] },
    setback_temp: { s: "fen", t: "Absenken auf", art: "zahl", e: "°C", min: 5, max: 25, step: 0.5, wenn: (d) => d.action === "setback" },
    close_delay: { s: "fen", x: 1, t: "Nach dem Schließen warten", art: "zahl", e: "Sek.", min: 0, max: 3600, step: 5 },
    outdoor_max_temp: { s: "fen", x: 1, t: "Nur pausieren, wenn es draußen kälter ist als", art: "zahl", e: "°C", min: -20, max: 40, step: 0.5, h: "Wirkt in Räumen mit eigenem Außenfühler." },
    block_from: { s: "fen", x: 1, t: "Sperrzeit von", art: "zeit", h: "In dieser Zeit wird nicht pausiert, zum Beispiel nachts." },
    block_to: { s: "fen", x: 1, t: "Sperrzeit bis", art: "zeit" },
    weather_adj: { s: "wet", t: "Raum folgt der Wetter-Anpassung", art: "wahl", opt: [["on", "Ja"], ["off", "Nein"]], nurRaum: 1 },
    notify_service: { s: "mel", t: "Wer wird erinnert?", art: "liste", notify: 1, h: "Wenn ein Fenster zu lange offen steht." },
    notify_after: { s: "mel", t: "Erinnern, wenn ein Fenster offen ist seit", art: "zahl", e: "Min.", min: 0, max: 240, step: 1, h: "0 = keine Erinnerung." },
    air_every: { s: "mel", t: "Ans Lüften erinnern nach", art: "zahl", e: "Std.", min: 0, max: 48, step: 1, h: "Ohne Feuchtefühler. 0 = aus." },
    air_hint: { s: "mel", t: "Lüftungstipps und Schimmelwarnung", art: "wahl", opt: [["on", "An"], ["off", "Aus"]] },
    notify_title: { s: "mel", x: 1, t: "Titel der Meldung", art: "text", h: "Platzhalter: {raum}, {minuten}, {fenster}" },
    notify_message: { s: "mel", x: 1, t: "Text der Meldung", art: "text" },
    fuel: { s: "kos", t: "Womit wird geheizt?", art: "wahl", drop: 1, opt: [["erdgas", "Erdgas (m³)"], ["heizoel", "Heizöl (l)"], ["fluessiggas", "Flüssiggas (l)"], ["pellets", "Pellets (kg)"], ["strom", "Wärmepumpe / Strom (kWh)"]] },
    cop: { s: "kos", t: "Jahresarbeitszahl", art: "zahl", e: "", min: 1, max: 8, step: 0.1, wenn: (d) => d.fuel === "strom", h: "So viel Wärme macht die Wärmepumpe aus einer kWh Strom." },
    energy_per_unit: { s: "kos", x: 1, t: "Energie je Einheit", art: "zahl", e: "kWh", min: 0, max: 40, step: 0.1, leer: 1, h: "Leer = üblicher Wert des Brennstoffs." },
    heat_load_w_m2: { s: "kos", t: "Heizlast", art: "zahl", e: "W/m²", min: 10, max: 250, step: 1, h: "Neubau etwa 40, saniert etwa 60, Altbau etwa 100." },
    design_temp: { s: "kos", x: 1, t: "Kälteste Außentemperatur", art: "zahl", e: "°C", min: -30, max: 5, step: 0.5, h: "Für diese Temperatur ist die Heizung ausgelegt." },
    rt_regel: { x: 1, t: "Thermostat mit dem Temperaturfühler regeln", art: "wahl", drop: 1, wenn: (d) => !!d.room_temp_sensor, h: "Senden: für Thermostate mit eigenem Eingang. Ausgleichen: Das Ziel wird um den Messunterschied verschoben. Aus bei Ziel: Das Thermostat geht aus, sobald der Raum warm ist." },
    rt_show: { x: 1, t: "Temperaturfühler anzeigen", art: "wahl", opt: [["on", "Ja"], ["off", "Nein"]], wenn: (d) => !!d.room_temp_sensor },
    rt_learn: { x: 1, t: "Fühler für die Aufheizzeit nutzen", art: "wahl", opt: [["on", "Ja"], ["off", "Nein"]], wenn: (d) => !!d.room_temp_sensor },
    rt_dew: { x: 1, t: "Fühler für Taupunkt und Schimmel nutzen", art: "wahl", opt: [["on", "Ja"], ["off", "Nein"]], wenn: (d) => !!d.room_temp_sensor },
    rt_heater: { x: 1, t: "Fühler für den Elektroheizer nutzen", art: "wahl", opt: [["on", "Ja"], ["off", "Nein"]], wenn: (d) => !!d.room_temp_sensor },
    pr_mode: { s: "anw", x: 1, t: "Temperatur bei Anwesenheit gilt", art: "wahl", opt: [["min", "Mindestens"], ["exact", "Genau"]], wenn: (d) => d.pr_on === "on" },
    pr_on_delay: { s: "anw", x: 1, t: "Belegt nach", art: "zahl", e: "Min.", min: 0, max: 60, step: 1, wenn: (d) => d.pr_on === "on" },
    pr_off_delay: { s: "anw", x: 1, t: "Leer nach", art: "zahl", e: "Min.", min: 0, max: 240, step: 1, wenn: (d) => d.pr_on === "on" },
    pr_idle: { s: "anw", x: 1, t: "Absenken, wenn länger leer", art: "zahl", e: "K", min: 0, max: 5, step: 0.5, h: "0 = aus.", wenn: (d) => d.pr_on === "on" },
    pr_idle_after: { s: "anw", x: 1, t: "Absenken nach", art: "zahl", e: "Min.", min: 5, max: 480, step: 5, wenn: (d) => d.pr_on === "on" && +d.pr_idle > 0 },
    pr_in_away: { s: "anw", x: 1, t: "Melder gilt auch bei Abwesenheit", art: "wahl", opt: [["off", "Nein"], ["on", "Ja"]], wenn: (d) => d.pr_on === "on" },
    pr_turn_on: { s: "anw", x: 1, t: "Ausgeschaltetes Thermostat einschalten", art: "wahl", opt: [["off", "Nein"], ["on", "Ja"]], wenn: (d) => d.pr_on === "on" },
    outdoor_sensor: { x: 1, t: "Eigener Außenfühler", art: "ent", dom: ["sensor"], cls: "temperature", h: "Nur nötig, wenn die Fensterpause von der Außentemperatur abhängen soll." },
    heating_entity: { x: 1, t: "Sensor „Heizung aus“", art: "ent", dom: ["climate", "binary_sensor", "sensor", "switch", "input_boolean", "input_select", "select"], h: "Meldet er „aus“, wird der Raum nicht geregelt." },
    heating_off_states: { x: 1, t: "Diese Zustände bedeuten „aus“", art: "text", wenn: (d) => !!d.heating_entity, h: "Mit Komma getrennt, zum Beispiel off." },
    heat_power_kw: { x: 1, t: "Feste Heizleistung", art: "zahl", e: "kW", min: 0.1, max: 30, step: 0.1, wenn: (d) => !(+d.room_area > 0), h: "Gilt, solange der Raum keine Fläche hat." },
  };
  static FHX_STD = { window_sensors: [], thermostats: [], notify_service: [], open_delay: 60, close_delay: 30, action: "off", setback_temp: 12, outdoor_max_temp: 15, notify_after: 0, air_every: 8, air_hint: "on", weather_adj: "on", fuel: "erdgas", cop: 3.5, heat_load_w_m2: 60, design_temp: -12, heat_power_kw: 1,
    heating_off_states: "off", rt_show: "on", rt_learn: "on", rt_dew: "on", rt_heater: "on", rt_comp: "off", rt_off: "off", rt_ext: "off", pr_on: "off", pr_temp: 21, pr_mode: "min", pr_on_delay: 2, pr_off_delay: 15, pr_idle: 0, pr_idle_after: 60, pr_in_away: "off", pr_turn_on: "off" };
  static FHX_ALT = { rg: "wet", gr: "ger", pv: "ger", lb: "ger", air: "mel" };

  /* ---- Öffnen, Laden, Schließen */
  _fhxAuf(s = "", r = "") {
    if (!this._admin()) s = "ans";
    s = this.constructor.FHX_ALT[s] || s;
    if (r) s = "rau";
    this._pkId = null; this._modal = { type: "fh", s, r }; this._fhxLaden(); this._renderModal(); this._fhxOben();
  }
  _fhxOben() { const sr = this.shadowRoot, c = sr.querySelector("#modal .fhxc, #modal .fhxl"); if (c) c.scrollTop = 0; }
  _fhxSchmal() { return (this.clientWidth || window.innerWidth) < 760; }
  _fhxLaden(neu) {
    if (!this._admin() || (this._fhE && !neu)) return;
    const J = (x) => JSON.parse(JSON.stringify(x || {})), g = this._gen || {}, p = this._pres();
    const personen = Object.keys(this._hass.states).filter((e) => e.startsWith("person."));
    const E = this._fhE = { R: null, H: {}, H0: {}, fehler: "", G0: J({ summer: g.summer, wxadj: g.wxadj, valve: this._vcfg(), kern: { neu: !!(g.kern && g.kern.neu) } }), P0: J({ temp: p.temp, auto: p.auto, persons: p.persons.length ? p.persons : personen, away_after: p.away_after, cal: p.cal || "", cal_pre: p.cal_pre, cal_kw: p.cal_kw || "" }), L0: { vh: this._labOn("vh"), vh_max: this._labV("vh_max") } };
    E.G = J(E.G0); E.P = J(E.P0); E.L = { ...E.L0 };
    const liste = this._collect(true);
    const haus = this._hass.callWS({ type: "fenster_heizung/raumregeln_get" }).then((x) => (x && x.werte) || {});
    Promise.all([haus, ...liste.map((r) => this._hass.callWS({ type: "fenster_heizung/get_options", entry_id: r.id }).then((x) => [r.id, r.name, (x && x.options) || {}]))]).then(([W, ...L]) => {
      if (this._fhE !== E) return;
      E.R = {};
      for (const [id, name, o] of L) {
        const d = { ...this.constructor.FHX_STD };
        for (const [k, v] of Object.entries(o)) if (v !== null && v !== undefined) d[k] = Array.isArray(v) ? [...v] : v;
        for (const k of ["block_from", "block_to"]) d[k] = String(d[k] || "").slice(0, 5);
        E.R[id] = { name, o: d, d: J(d) };
      }
      E.H0 = { weather_adj: "on" };
      Object.keys(this.constructor.FHX_F).filter((k) => this.constructor.FHX_F[k].s && !this.constructor.FHX_F[k].nurRaum).forEach((k) => { const v = W[k]; E.H0[k] = v === null || v === undefined ? this.constructor.FHX_STD[k] ?? "" : ["block_from", "block_to"].includes(k) ? String(v).slice(0, 5) : v; });
      E.H = J(E.H0); this._fhxNeu();
    }).catch((e) => { if (this._fhE === E) { E.fehler = (e && e.message) || "Die Räume konnten nicht geladen werden."; this._fhxNeu(); } });
  }
  _fhxNeu() { if (this._modal && this._modal.type === "fh") this._renderModal(); }
  /* Heizplan in Sätzen (N8) als Teil des Blatts: gleicher Dienst, gezeichnet wird hier */
  _fhxSaetze() {
    if (this._n2Sa && this._n2Sa.eb) return this._n2Sa;
    this._n2Sa = { modul: "fh", eb: true, act: "", el: {}, w: {}, b: null, start: {}, nr: 0 }; this._n2SaHole(); return this._n2Sa;
  }
  _fhxSatzN() { const S = this._n2Sa; return S && S.eb && Object.keys(S.w).length ? 1 : 0; }

  /* ---- Entwurf: Werte fürs Haus und je Raum */
  _fhxRegel(d) { return ["rt_ext", "rt_comp", "rt_off"].map((k) => (d[k] === "on" ? k.slice(3) : "")).filter(Boolean).join("+"); }
  _fhxWert(d, k) { return k === "rt_regel" ? this._fhxRegel(d) : d[k] === undefined || d[k] === null ? "" : d[k]; }
  _fhxOpt(k, d) {
    if (k !== "rt_regel") return this.constructor.FHX_F[k].opt;
    const N = [["", "Nein, es misst selbst"], ["ext", "Messwert senden"], ["comp", "Ausgleichen"], ["off", "Aus bei Ziel"]], w = d ? this._fhxRegel(d) : "", nm = { ext: "senden", comp: "ausgleichen", off: "aus bei Ziel" };
    return N.some((x) => x[0] === w) ? N : [...N, [w, w.split("+").map((x) => nm[x]).join(" und ").replace(/^./, (c) => c.toUpperCase())]];
  }
  _fhxHaus(k) { const E = this._fhE; return E && k in E.H ? E.H[k] : this.constructor.FHX_STD[k] ?? ""; }
  _fhxAnders(k) { const h = JSON.stringify(this._fhxHaus(k)); return Object.entries(this._fhE.R || {}).filter(([, x]) => JSON.stringify(this._fhxWert(x.d, k)) !== h); }
  _fhxAbw(x) { return Object.entries(this.constructor.FHX_F).filter(([k, F]) => F.s && (!F.wenn || F.wenn(x.d)) && JSON.stringify(this._fhxWert(x.d, k)) !== JSON.stringify(this._fhxHaus(k))).map(([k]) => k); }
  _fhxSetz(d, k, v) {
    if (k === "rt_regel") { const an = String(v).split("+"); ["ext", "comp", "off"].forEach((x) => { d["rt_" + x] = an.includes(x) ? "on" : "off"; }); return; }
    d[k] = v;
    if (k === "pr_entity") d.pr_on = v ? "on" : "off";   /* Melder gewählt = wird genutzt */
  }
  _fhxGeaendert() {
    const E = this._fhE, out = { H: {}, R: {}, G: {}, P: {}, L: {} }; if (!E) return out;
    const J = JSON.stringify;
    for (const [id, x] of Object.entries(E.R || {})) for (const k of Object.keys(x.d)) if (J(x.d[k]) !== J(x.o[k])) (out.R[id] = out.R[id] || {})[k] = x.d[k];
    for (const k of Object.keys(E.H)) if (J(E.H[k]) !== J(E.H0[k])) out.H[k] = E.H[k];
    for (const k of Object.keys(E.G)) if (J(E.G[k]) !== J(E.G0[k])) out.G[k] = E.G[k];
    for (const k of Object.keys(E.P)) if (J(E.P[k]) !== J(E.P0[k])) out.P[k] = E.P[k];
    for (const k of Object.keys(E.L)) if (E.L[k] !== E.L0[k]) out.L[k] = E.L[k];
    return out;
  }
  _fhxN() {
    if (!this._fhE) return 0;
    const A = this._fhxGeaendert(), je = new Set(Object.keys(A.H)); Object.values(A.R).forEach((x) => Object.keys(x).forEach((k) => je.add(k.startsWith("rt_") && ["rt_ext", "rt_comp", "rt_off"].includes(k) ? "rt_regel" : k === "pr_on" ? "pr_entity" : k)));
    return je.size + Object.keys(A.G).length + Object.keys(A.P).length + Object.keys(A.L).length + this._fhxSatzN();
  }
  _fhxVerwerfen() { this._fhE = null; if (this._n2Sa && this._n2Sa.eb) this._n2Sa = null; }

  /* ---- Bedienfelder */
  _fhxKand(F, d) {
    const st = this._hass.states;
    if (F.notify) return Object.keys((this._hass.services && this._hass.services.notify) || {}).filter((n) => !["send_message", "reload"].includes(n)).map((n) => "notify." + n).sort();
    const frei = F.dom[0] === "climate" && F.art === "liste" ? new Set(Object.values(this._fhE.R || {}).filter((x) => x.d !== d).flatMap((x) => x.d.thermostats || [])) : null;
    return Object.keys(st).filter((e) => F.dom.includes(e.split(".")[0]) && (!F.cls || st[e].attributes.device_class === F.cls) && (!frei || !frei.has(e)) &&
      (!F.re || F.re.test(e + " " + (st[e].attributes.friendly_name || "")) || (F.cls2 || []).includes(st[e].attributes.device_class) || e.startsWith("input_boolean.")));
  }
  _fhxFeld(k, v, r = "", d = null) {
    const F = this.constructor.FHX_F[k], a = `data-k="${k}" data-r="${esc(r)}"`, lb = `aria-label="${esc(F.t)}"`;
    if (F.art === "zahl") { const x = v === "" || v == null ? "" : F.f ? Math.round(v / F.f * 100) / 100 : v; return `<span class="onum"><input type="number" inputmode="decimal" data-f="fhx" ${a} value="${x}" min="${F.min}" max="${F.max}" step="${F.step}" ${F.leer ? `placeholder="üblich"` : ""} ${lb}>${F.e ? `<i>${F.e}</i>` : ""}</span>`; }
    if (F.art === "wahl") { const O = this._fhxOpt(k, d); return F.drop ? `<select class="osel" data-f="fhx" ${a} ${lb}>${O.map(([w, t]) => `<option value="${esc(w)}" ${w === v ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>` : `<div class="seg oseg" role="group" ${lb}>${O.map(([w, t]) => `<button class="${w === v ? "sel" : ""}" data-act="fhxset" ${a} data-v="${esc(w)}" aria-pressed="${w === v}">${esc(t)}</button>`).join("")}</div>`; }
    if (F.art === "zeit") return `<span class="onum"><span class="tin">${this._tIn(v || "", false, F.t)}<input type="hidden" data-f="fhx" ${a} value="${esc(v || "")}"></span>${v ? `<button class="oclr" data-act="fhxset" ${a} data-v="" aria-label="${esc(F.t)} löschen">${ic("close", 14)}</button>` : ""}</span>`;
    if (F.art === "text") return `<input class="otxt" type="text" maxlength="500" data-f="fhx" ${a} value="${esc(v || "")}" ${lb}>`;
    const K = this._fhxKand(F, d);
    if (F.art === "ent") return this._wzSel(v && !K.includes(v) ? [v, ...K] : K, v || "", "fhx", a, "nicht gewählt");
    const L = Array.isArray(v) ? v : [], nm = (e) => (F.notify ? e.replace(/^notify\.(mobile_app_)?/, "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : this._wzName(e));
    return `<div class="ochips">${L.map((e) => `<span class="och">${esc(nm(e))}<button data-act="fhxweg" ${a} data-e="${esc(e)}" aria-label="${esc(nm(e))} entfernen">${ic("close", 12)}</button></span>`).join("")}${this._wzSel(K.filter((e) => !L.includes(e)), "", "fhxadd", a, "＋ hinzufügen")}</div>`;
  }
  _fhxZeile(t, h, feld, cls = "") { return `<div class="of fhxz ${cls}"><div class="ol"><b>${t}</b>${h ? `<span>${h}</span>` : ""}</div><div class="oc">${feld}</div></div>`; }
  _fhxSw(an, act, k, l) { return `<button class="sw ${an ? "on" : ""}" role="switch" aria-checked="${!!an}" data-act="${act}" data-k="${k}" aria-label="${esc(l)}"></button>`; }
  _fhxText(k, v, d) {
    const F = this.constructor.FHX_F[k];
    if (F.art === "zahl") return v === "" ? "üblich" : `${num(F.f ? v / F.f : +v, 1).replace(/,0$/, "")}${F.e ? " " + F.e : ""}`;
    if (F.art === "wahl") return (this._fhxOpt(k, d).find((x) => x[0] === v) || ["", v])[1];
    if (F.art === "liste") return v.length ? `${v.length} ${F.notify ? (v.length === 1 ? "Gerät" : "Geräte") : "gewählt"}` : "niemand";
    return v || (F.art === "zeit" ? "keine" : "leer");
  }
  /* Felder eines Bereichs fürs ganze Haus */
  _fhxHausFelder(s, dazu = {}) {
    const ref = { ...dazu }, F = this.constructor.FHX_F; let weg = 0, mehr = "";
    Object.keys(F).forEach((k) => { if (!(k in dazu)) ref[k] = this._fhxHaus(k); });
    const h = Object.entries(F).filter(([, f]) => f.s === s && !f.nurRaum && (!f.wenn || f.wenn(ref))).map(([k, f]) => {
      const an = this._fhxAnders(k), z = this._fhxZeile(f.t, f.h || "", this._fhxFeld(k, ref[k])) + (an.length ? `<div class="fhxa"><span>${an.length === 1 ? `${esc(an[0][1].name)} weicht ab` : `${an.length} Räume weichen ab`}: ${an.slice(0, 3).map(([, x]) => `${an.length > 1 ? esc(x.name) + " " : ""}${esc(this._fhxText(k, this._fhxWert(x.d, k), x.d))}`).join(", ")}${an.length > 3 ? " …" : ""}</span><button class="lnk" data-act="fhxgleich" data-k="${k}">Angleichen</button></div>` : "");
      if (!f.x) return z; weg++; mehr += z; return "";
    }).join("");
    return { h, weg, mehr };
  }
  _fhxMehr(n, h, k) { return n ? `<details class="syd fhxmehr" data-dk="fhx-${k}"><summary><b>Weitere Einstellungen</b><small>${n}</small></summary><div class="fhxg">${h}</div></details>` : ""; }

  /* ---- Bereiche */
  _fhxB_plan() {
    const S = this._fhxSaetze(), B = S.b, E = this._fhE, adm = `<div class="fhxg">${this._fhxZeile("Räume rechtzeitig vorheizen", "Jeder Raum beginnt so viel früher, wie er zum Aufheizen braucht.", this._fhxSw(E.L.vh, "fhxl", "vh", "Räume rechtzeitig vorheizen"), "eng")}${E.L.vh ? this._fhxZeile("Höchstens so früh", "", `<span class="onum"><input type="number" data-f="fhxl" data-k="vh_max" min="15" max="180" step="15" value="${E.L.vh_max}" aria-label="Höchstens so früh"><i>Min.</i></span>`) : ""}${this._koVorheizen(this._collect(true), E.L.vh, E.G.kern.neu)}</div>`;
    const wp = (id, n, u) => `<button class="sxrow" data-act="fhxplan" data-id="${esc(id)}"><span class="sxt"><b>${esc(n)}</b><small>${u}</small></span><span class="sxg">${ic("chev", 16)}</span></button>`;
    const liste = this._collect(true).map((r) => { const s = this._rkState(r), n = s.pts.length; return wp(r.id, r.name, n ? (r.planOn === false ? "Heizplan ausgeschaltet" : "Wochenplan ansehen und ändern") : "noch kein Heizplan"); }).join("");
    if (S.leer || !B) return `${S.leer ? "" : `<div class="n2leer">Der Heizplan wird geladen …</div>`}${adm}<h4>Wochenplan je Raum</h4><div class="fhxg sxl">${liste}</div>`;
    const plan = B.saetze.filter((s) => !s.teile.some((t) => t.p === "weg" || t.p === "delay"));
    const satz = (s) => { const auf = s.teile.find((t) => t.p && t.p === S.feld); return `<p>${s.kopf ? `<small>${esc(s.kopf)}</small>` : ""}${s.teile.map((t) => this._n2SaTeil(t)).join("")}</p>${auf ? this._n2SaEingabe(auf) : ""}`; };
    const vl = `<div class="n2sav" role="group" aria-label="Vorlagen">${B.vorlagen.map((v) => { const w = { ...v.werte }; delete w.weg; return `<button class="${v.an ? "on" : ""}" aria-pressed="${v.an}" data-act="n2sat" data-k="${esc(JSON.stringify(w))}">${this._gx(v.symbol, 30) || ""}<b>${esc(v.name)}</b><small>${esc(v.unter)}</small></button>`; }).join("")}</div>`;
    const R = B.raeume || [], gilt = R.length ? `<h4>Gilt für</h4><div class="fhxch">${R.map((r) => `<button class="fhxc1${r.an ? " on" : ""}" role="checkbox" aria-checked="${r.an}" data-act="n2sar" data-k="${esc(r.id)}">${r.an ? "✓ " : ""}${esc(r.name)}${r.an ? (r.kuehler ? ` · ${esc(r.unter.split(",")[0])}` : "") : ` · ${esc(r.unter)}`}</button>`).join("")}</div>` : "";
    return `${vl}<div class="n2sat">${plan.map(satz).join("")}</div>${[...B.fehler, S.fehler].filter(Boolean).map((x) => `<div class="n2peh rot" role="alert"><b aria-hidden="true">i</b><span>${esc(x)}</span></div>`).join("")}${gilt}${adm}${this._n2SaKurve(B.folgen)}<h4>Wochenplan je Raum</h4><div class="fhxg sxl">${liste}</div>`;
  }
  _fhxB_fen() { const x = this._fhxHausFelder("fen"); return `<div class="fhxg">${x.h}</div>${this._fhxMehr(x.weg, x.mehr, "fen")}`; }
  _fhxB_anw() {
    const E = this._fhE, P = E.P, st = this._hass.states, per = Object.keys(st).filter((e) => e.startsWith("person."));
    const n = (k, e, lo, hi, s, l) => `<span class="onum"><input type="number" inputmode="decimal" data-f="fhxp" data-k="${k}" value="${P[k]}" min="${lo}" max="${hi}" step="${s}" aria-label="${l}"><i>${e}</i></span>`;
    const kal = `${this._fhxZeile("Belegung nach Kalender", "Zum Beispiel für ein Ferienhaus: Während eines Termins gilt „Zu Hause“, sonst „Abwesend“.", `<select class="osel" data-f="fhxp" data-k="cal" aria-label="Kalender"><option value="">kein Kalender</option>${[...new Set([...Object.keys(st).filter((e) => e.startsWith("calendar.")).sort(), ...(P.cal ? [P.cal] : [])])].map((e) => `<option value="${esc(e)}" ${P.cal === e ? "selected" : ""}>${esc(this._wzName(e))}</option>`).join("")}</select>`)}
      ${P.cal ? `${this._fhxZeile("Vorheizen vor Terminbeginn", "", n("cal_pre", "Min.", 0, 720, 30, "Vorheizen vor Terminbeginn"))}${this._fhxZeile("Nur Termine mit", "Leer = jeder Termin zählt. Mehrere Wörter mit Komma.", `<input class="otxt" type="text" maxlength="60" data-f="fhxp" data-k="cal_kw" value="${esc(P.cal_kw)}" aria-label="Stichwort">`)}` : ""}`;
    return `<div class="fhxg">${this._fhxZeile("Temperatur, wenn niemand da ist", "Gilt bei „Abwesend“ und „Urlaub“ in allen Räumen.", n("temp", "°C", 5, 25, 0.5, "Temperatur, wenn niemand da ist"))}
      ${P.cal ? "" : this._fhxZeile("Abwesend, wenn alle unterwegs sind", "", this._fhxSw(P.auto, "fhxp", "auto", "Abwesend, wenn alle unterwegs sind"), "eng")}
      ${P.auto && !P.cal ? `${this._fhxZeile("Nach", "", n("away_after", "Min.", 15, 120, 15, "Abwesend nach"))}<div class="of"><div class="ol"><b>Diese Personen zählen</b></div><div class="fhxch">${per.map((e) => `<button class="fhxc1${P.persons.includes(e) ? " on" : ""}" role="checkbox" aria-checked="${P.persons.includes(e)}" data-act="fhxper" data-e="${esc(e)}">${P.persons.includes(e) ? "✓ " : ""}${esc(this._wzName(e))}</button>`).join("") || `<span class="mut sm">Noch keine Personen in Home Assistant.</span>`}</div></div>` : ""}</div>
      ${E.R && Object.values(E.R).some((x) => x.d.pr_on === "on") ? `<h4>Präsenzmelder in den Räumen</h4><div class="fhxg">${((x) => x.h + x.mehr)(this._fhxHausFelder("anw", { pr_on: "on" }))}</div>` : ""}
      <div class="fhxg sxl"><button class="sxrow" data-act="fhxurlaub"><span class="sxi">${ic("suitcase", 20)}</span><span class="sxt"><b>Urlaub planen</b><small>Von, bis und Vorheizen am Rückkehrtag</small></span><span class="sxg">${ic("chev", 16)}</span></button>
      <button class="sxrow" data-act="ortopen"><span class="sxi">${ic("pin", 20)}</span><span class="sxt"><b>Personen &amp; Standort</b><small>gehört zum ganzen Haus</small></span><span class="sxg">${ic("chev", 16)}</span></button></div>${P.cal ? `<h4>Kalender</h4><div class="fhxg">${kal}</div>` : this._fhxMehr(1, kal, "anw")}`;
  }
  _fhxB_wet() {
    const G = this._fhE.G, s = G.summer || {}, w = G.wxadj || {}, S = this._sum(), a = this._wxAdj();
    const n = (f, k, v, e, lo, hi, l) => `<span class="onum"><input type="number" inputmode="decimal" data-f="${f}" data-k="${k}" value="${v}" min="${lo}" max="${hi}" step="0.5" aria-label="${l}"><i>${e}</i></span>`;
    const seg = (k, v, O) => `<div class="seg oseg">${O.map(([x, t]) => `<button class="${String(v) === String(x) ? "sel" : ""}" data-act="fhxsum" data-k="${k}" data-v="${x}" aria-pressed="${String(v) === String(x)}">${t}</button>`).join("")}</div>`;
    const aus = Object.entries(this._fhE.R || {});
    return `<div class="fhxg">${this._fhxZeile("Sommermodus", "Ist es draußen warm genug, ruhen die Heizpläne. Erinnerungen bleiben an.", seg("mode", s.mode, [["off", "Aus"], ["auto", "Automatisch"], ["on", "Immer an"]]))}
      ${s.mode === "auto" ? `${this._fhxZeile("Ab einer Außentemperatur von", S.out != null ? `Gerade sind es ${num(S.out, 1)} °C${S.active ? ", der Sommermodus ist aktiv" : ""}.` : "", n("fhxs", "temp", s.temp, "°C", 5, 35, "Sommermodus ab"))}${this._fhxZeile("Gemittelt über", "", seg("days", s.days, [[1, "1 Tag"], [3, "3 Tage"], [7, "7 Tage"]]))}` : ""}</div>
      <div class="fhxg">${this._fhxZeile("Zieltemperatur nach Wetter anpassen", `Bei milder Luft oder Sonne etwas kühler, bei Frost etwas wärmer.${a && a.d ? ` Gerade ${a.d > 0 ? "+" : "−"}${num(Math.abs(a.d), 1)} °C.` : ""}`, this._fhxSw(w.on, "fhxwx", "on", "Zieltemperatur nach Wetter anpassen"), "eng")}
      ${w.on ? `${[["mild", "Mild ab", "°C", -20, 40], ["down", "Dann kühler um", "°C", 0, 5], ["frost", "Frost bis", "°C", -20, 40], ["up", "Dann wärmer um", "°C", 0, 5]].map(([k, l, e, lo, hi]) => this._fhxZeile(l, k === "mild" ? "Bei Sonne schon 5 °C früher." : "", n("fhxw", k, w[k], e, lo, hi, l))).join("")}
      ${aus.length ? `<div class="of"><div class="ol"><b>Diese Räume machen mit</b></div><div class="fhxch">${aus.map(([id, x]) => `<button class="fhxc1${x.d.weather_adj !== "off" ? " on" : ""}" role="checkbox" aria-checked="${x.d.weather_adj !== "off"}" data-act="fhxset" data-k="weather_adj" data-r="${esc(id)}" data-v="${x.d.weather_adj !== "off" ? "off" : "on"}">${x.d.weather_adj !== "off" ? "✓ " : ""}${esc(x.name)}</button>`).join("")}</div></div>` : ""}` : ""}</div>
      <div class="fhxg sxl"><button class="sxrow" data-act="n2hw" data-k="wx"><span class="sxi">${ic("partly", 20)}</span><span class="sxt"><b>Wetterquelle und Außenfühler</b><small>gehört zum ganzen Haus</small></span><span class="sxg">${ic("chev", 16)}</span></button></div>`;
  }
  _fhxB_mel() { const x = this._fhxHausFelder("mel"); return `<div class="fhxg">${x.h}</div>${this._fhxMehr(x.weg, x.mehr, "mel")}`; }
  _fhxB_kos() {
    const x = this._fhxHausFelder("kos"), ohne = Object.values(this._fhE.R || {}).filter((r) => !(+r.d.room_area > 0));
    return `<div class="fhxg">${x.h}</div>${ohne.length ? `<div class="n2peh"><b aria-hidden="true">i</b><span>${ohne.length === 1 ? `${esc(ohne[0].name)} hat` : `${ohne.length} Räume haben`} noch keine Fläche. Trage sie in „Räume“ ein, dann wird die Wärme genauer geschätzt.</span></div>` : ""}${this._fhxMehr(x.weg, x.mehr, "kos")}`;
  }
  _fhxB_rau() {
    const E = this._fhE, m = this._modal, x = m.r && E.R[m.r]; if (x) return this._fhxRaum(m.r, x);
    return `<div class="fhxg sxl">${Object.entries(E.R).map(([id, r]) => { const n = this._fhxAbw(r).length, st = this._collect(true).find((c) => c.id === id); return `<button class="sxrow" data-act="fhxraum" data-r="${esc(id)}">${st ? `<span class="fhxbi" style="background-image:url('${esc(this._n2FhBild(st, true))}')"></span>` : ""}<span class="sxt"><b>${esc(r.name)}</b><small>${r.d.thermostats.length} ${r.d.thermostats.length === 1 ? "Thermostat" : "Thermostate"}, ${r.d.window_sensors.length} ${r.d.window_sensors.length === 1 ? "Fenster" : "Fenster"}${r.d.room_temp_sensor ? ", eigener Fühler" : ""}</small></span>${n ? `<em class="fhxab">${n} ${n === 1 ? "Abweichung" : "Abweichungen"}</em>` : ""}<span class="sxg">${ic("chev", 16)}</span></button>`; }).join("") || `<div class="n2leer">Noch keine Räume.</div>`}
      <button class="sxrow" data-act="fhxneu"><span class="sxi">${ic("plus", 20)}</span><span class="sxt"><b>Raum anlegen</b><small>aus Home Assistant oder neu</small></span><span class="sxg">${ic("chev", 16)}</span></button></div>`;
  }
  _fhxRaum(id, x) {
    const F = this.constructor.FHX_F, d = x.d, abw = this._fhxAbw(x), r = this._collect(true).find((c) => c.id === id), m = this._modal;
    const eigen = Object.entries(F).filter(([, f]) => !f.s && !f.x && (!f.wenn || f.wenn(d))).map(([k, f]) => `${this._fhxZeile(f.t, f.h || "", this._fhxFeld(k, this._fhxWert(d, k), id, d))}${!f.muss || d[k].length ? "" : !x.o[k].length ? `<div class="n2peh"><b aria-hidden="true">i</b><span>${f.ohne}</span></div>` : m.fehlt ? `<div class="omiss err" role="alert">${ic("alert", 15)}<span>Hier fehlt ${f.muss}. Wähle einen Ersatz oder tippe auf „Verwerfen“.</span></div>` : ""}`).join("");
    const regeln = Object.entries(F).filter(([k, f]) => f.s && (!f.wenn || f.wenn(d))).map(([k, f]) => {
      const a = abw.includes(k), auf = m.auf === k, h = this._fhxHaus(k);
      return `<div class="fhxr${a ? " ab" : ""}"><button class="fhxrk" data-act="fhxauf" data-k="${k}" aria-expanded="${auf}"><span><b>${f.t}</b><small>${esc(this._fhxText(k, this._fhxWert(d, k), d))}${a ? ` · im Haus ${esc(this._fhxText(k, h))}` : ""}</small></span><em>${a ? "weicht ab" : "wie im Haus"}</em></button>${a ? `<button class="fhxz0" data-act="fhxhaus" data-k="${k}" data-r="${esc(id)}" aria-label="${esc(f.t)}: wieder wie im Haus" title="Wieder wie im Haus">↺</button>` : ""}${auf ? `<div class="fhxre">${this._fhxFeld(k, this._fhxWert(d, k), id, d)}</div>` : ""}</div>`; }).join("");
    let weg = 0, mehr = "";   /* Abgeschaltete Fühler-Nutzung bleibt gleich sichtbar, der Rest steht unter „Weitere Einstellungen“ */
    const exp = Object.entries(F).filter(([, f]) => !f.s && f.x && (!f.wenn || f.wenn(d))).map(([k, f]) => { const zl = this._fhxZeile(f.t, f.h || "", this._fhxFeld(k, this._fhxWert(d, k), id, d)); if (k.startsWith("rt_") && d[k] === "off") return zl; weg++; mehr += zl; return ""; }).join("");
    const ra = this._raZu && this._raZu(id), z = (act, icon, t, u, k = "") => `<button class="sxrow" data-act="${act}" data-id="${esc(id)}"${k ? ` data-k="${esc(k)}"` : ""}><span class="sxi">${ic(icon, 20)}</span><span class="sxt"><b>${t}</b><small>${u}</small></span><span class="sxg">${ic("chev", 16)}</span></button>`;
    return `<h4>Geräte im Raum</h4><div class="fhxg">${eigen}</div>${this._hsRoomNote(d.thermostats)}
      <h4>Regeln in diesem Raum${abw.length ? ` · ${abw.length} ${abw.length === 1 ? "Abweichung" : "Abweichungen"}` : ""}</h4><div class="fhxg">${regeln}</div>
      ${exp ? `<h4>Feinheiten</h4><div class="fhxg">${exp}</div>` : ""}${this._fhxMehr(weg, mehr, "raum")}
      <h4>Mehr zu diesem Raum</h4><div class="fhxg sxl">${z("fhxplan", "plan", "Wochenplan", "Zeiten und Temperaturen nur für diesen Raum")}${r && r.htr ? z("fhxgeraet", "bolt", "Elektroheizer", "Leistung, Zeitfenster, Regeln", "rkhtr") : z("fhxgeraet", "bolt", "Elektroheizer hinzufügen", "mit PV-Überschuss oder bei Frost", "ehxnew")}${z("fhxgeraet", "palette", "Raumbild und Farbe", "Bild, Symbol, Farbe, eigenes Foto", "icon")}${ra ? z("fhxra", "home", `${esc(x.name)} in „Räume“`, `Name, Etage, Größe${ra.m2 ? ` (${num(ra.m2, 1)} m²)` : ""}, Löschen`) : ""}</div>`;
  }
  _fhxB_ger() {
    const L = this._lfDevs(), lf = this._labFields("fh");
    return `<div class="fhxg sxl">${this._ehGeraeteRow()}<button class="sxrow" data-act="lfxset"><span class="sxi">${ic("fan", 20)}</span><span class="sxt"><b>Luftentfeuchter</b><small>${L.length === 1 ? `${esc(L[0].name)} · ein über ${num(L[0].hi, 0)} %, aus bei ${num(L[0].lo, 0)} %` : L.length ? `${L.length} Geräte: ${esc(L.map((x) => x.name).join(", "))}` : "Mobile Entfeuchter einbinden und nach Raumfeuchte regeln"}</small></span><em class="sxc ${L.length ? "ok" : ""}">${L.length ? "Eingerichtet" : "Neu"}</em><span class="sxg">${ic("chev", 16)}</span></button>
      <button class="sxrow" data-act="diag"><span class="sxi">${ic("shield", 20)}</span><span class="sxt"><b>Geräte prüfen</b><small>Ventile, Fenster und Batterien, wer Meldungen bekommt</small></span><span class="sxg">${ic("chev", 16)}</span></button></div>
      ${this._fhxRechnung()}${lf ? `<h4>Labs</h4><div class="fhxg">${lf}</div>` : ""}`;
  }
  /* Zielberechnung: die neue läuft mit, gesteuert wird nach ihr erst nach dem Einschalten */
  _fhxRechnung() {
    const an = this._fhE.G.kern.neu, W = this._fhwLade() || {}, g = (v) => (v == null ? "–" : `${num(v, 1).replace(",0", "")} °C`), m = (v) => (v == null ? "–" : v < 1 ? "keiner" : `${v} Min.`);
    const Z = this._collect(true).map((r) => ({ r, k: (W[r.id] || {}).kern })).filter((x) => x.k && x.k.vergleich), n = Z.filter((x) => x.k.vergleich.alt !== x.k.vergleich.neu || (x.k.vorlauf || {}).alt !== (x.k.vorlauf || {}).neu).length;
    return `<h4>Zielberechnung</h4><div class="fhxg">${this._fhxZeile("Neue Berechnung steuert", "Das Wetter wirkt gleitend statt sprunghaft, die Automatik verschiebt höchstens 2 °C, und Vorheizen rechnet mit dem ganzen Temperatursprung, bis zu 3 Stunden vorher.", this._fhxSw(an, "fhxkern", "neu", "Neue Berechnung steuert"), "eng")}
      ${Z.length ? `<div class="fhxv"><div class="k"><span>Jetzt</span><b>bisher</b><b>neu</b></div>${Z.map((x) => `<div><span>${esc(x.r.name)}<small>Ziel</small></span><b>${g(x.k.vergleich.alt)}</b><b${x.k.vergleich.alt !== x.k.vergleich.neu ? ` class="an"` : ""}>${g(x.k.vergleich.neu)}</b></div>${x.k.vorlauf && (x.k.vorlauf.alt != null || x.k.vorlauf.neu != null) ? `<div class="u"><span><small>Vorlauf</small></span><b>${m(x.k.vorlauf.alt)}</b><b${x.k.vorlauf.alt !== x.k.vorlauf.neu ? ` class="an"` : ""}>${m(x.k.vorlauf.neu)}</b></div>` : ""}`).join("")}</div><p class="mut sm">${n ? `Gerade ${n === 1 ? "ein Raum anders" : `${n} Räume anders`}.` : "Gerade kommen beide auf dasselbe."} ${an ? "" : "Ausgeschaltet rechnet die neue nur mit."}</p>` : ""}</div>`;
  }
  _fhxB_ans() {
    const my = this._my(), all = this._collect(true), ids = all.map((r) => r.id), ord = my.order.length ? [...my.order.filter((i) => ids.includes(i)), ...ids.filter((i) => !my.order.includes(i))] : ids, N = Object.fromEntries(all.map((r) => [r.id, r.name]));
    const G = (this._cfg.layout.groups || []).filter((g) => g && g.name), v = this._view();
    return `<p class="mut fhxh">Gilt sofort und nur für dich, auf allen deinen Geräten.</p><div class="fhxg">${this._fhxZeile("Raumkarten", "Am Handy stehen die Räume immer als Zeilen.", `<div class="seg oseg">${[["detail", "Groß"], ["compact", "Kompakt"]].map(([k, t]) => `<button class="${v === k ? "sel" : ""}" data-act="fhxview" data-k="${k}" aria-pressed="${v === k}">${t}</button>`).join("")}</div>`)}</div>
      <h4>Räume</h4><div class="fhxg">${ord.map((id, i) => `<div class="myrow ${my.on && my.hidden.includes(id) ? "off" : ""}"><button class="sw ${my.on && my.hidden.includes(id) ? "" : "on"}" data-act="myvis" data-id="${esc(id)}" role="switch" aria-checked="${!(my.on && my.hidden.includes(id))}" aria-label="${esc(N[id])} zeigen"></button><span>${esc(N[id])}</span><button class="ibtn" data-act="mymv" data-id="${esc(id)}" data-d="-1" ${i ? "" : "disabled"} aria-label="${esc(N[id])} nach oben">${ic("up", 16)}</button><button class="ibtn" data-act="mymv" data-id="${esc(id)}" data-d="1" ${i === ord.length - 1 ? "disabled" : ""} aria-label="${esc(N[id])} nach unten">${ic("chev", 16)}</button></div>`).join("")}</div>
      <h4>Blöcke auf der Seite</h4><div class="fhxg">${[["presence", "Anwesenheit"], ["tiles", "Kennzahlen"], ["pv", "Geräte"], ["chart", "Auswertung"]].map(([k, l]) => `<div class="myrow"><button class="sw ${my.on && my.hb.includes(k) ? "" : "on"}" data-act="myblk" data-id="${k}" role="switch" aria-checked="${!(my.on && my.hb.includes(k))}" aria-label="${l} zeigen"></button><span>${l}</span></div>`).join("")}</div>${my.on ? `<button class="lnk" data-act="myreset">Alles wieder wie am Anfang</button>` : ""}
      ${this._admin() ? `<h4>Gruppen · für alle Nutzer</h4><div class="fhxg sxl">${G.map((g) => `<button class="sxrow" data-act="fhxgrp" data-g="${esc(g.id)}"><span class="sxi">${ic(g.icon || "layers", 20)}</span><span class="sxt"><b>${esc(g.name)}</b><small>${g.rooms.map((i) => esc(N[i] || "")).filter(Boolean).join(", ") || "noch keine Räume"}</small></span><span class="sxg">${ic("chev", 16)}</span></button>`).join("")}<button class="sxrow" data-act="fhxgrp" data-g=""><span class="sxi">${ic("plus", 20)}</span><span class="sxt"><b>Gruppe anlegen</b><small>zum Beispiel „Obergeschoss“</small></span><span class="sxg">${ic("chev", 16)}</span></button></div>` : ""}`;
  }
  /* kurzer Stand je Bereich für die Leiste links */
  _fhxStand(s) {
    const E = this._fhE, H = (k) => this._fhxHaus(k), S = this._n2Sa && this._n2Sa.eb ? this._n2Sa.b : null, R = (E && E.R) || {};
    if (!E) return "";
    if (s === "plan") { const v = S && S.vorlagen.find((x) => x.an), n = this._collect(true).filter((r) => { const q = this._cfg.plans[r.id]; return q && (q.entries || []).length && (r.planOn ?? q.enabled); }).length; return v ? v.name : `${n} von ${this._collect(true).length} Räumen`; }
    if (s === "anw") return `weg: ${num(E.P.temp, 1).replace(",0", "")} °C`;
    if (s === "wet") return E.G.wxadj && E.G.wxadj.on ? "Anpassung an" : "Anpassung aus";
    if (s === "ger") { const n = this._htrRooms().length + this._lfDevs().length; return n ? `${n} ${n === 1 ? "Gerät" : "Geräte"}` : "Heizer, Entfeuchter"; }
    if (s === "ans") return "Reihenfolge, Größe";
    if (!E.R) return "…";
    if (s === "fen") return H("action") === "keep" ? "pausiert nie" : `pausiert nach ${this._fhxText("open_delay", H("open_delay"))}`;
    if (s === "mel") { const n = H("notify_service").length; return n && +H("notify_after") ? `an ${n} ${n === 1 ? "Handy" : "Handys"}` : "keine Erinnerung"; }
    if (s === "kos") return this._fhxText("fuel", H("fuel")).replace(/ \(.*/, "");
    if (s === "rau") { const n = Object.values(R).filter((x) => this._fhxAbw(x).length).length; return `${Object.keys(R).length}${n ? ` · ${n} ${n === 1 ? "weicht" : "weichen"} ab` : ""}`; }
    return "";
  }
  /* ---- Blatt / Seite zeichnen */
  _fhxModal() {
    const m = this._modal, adm = this._admin(), eng = this._fhxSchmal(), emb = this._stEmb(), E = this._fhE, X = this.constructor.FHX_S;
    if (adm && !E) this._fhxLaden();
    let s = adm ? m.s || (eng ? "" : "plan") : "ans"; const alle = X.flatMap((g) => g[1]), akt = alle.find((x) => x[0] === s); if (s && !akt) s = eng ? "" : "plan";
    const rail = `<nav class="fhxl" aria-label="Bereiche">${X.map(([g, L]) => `<h4>${g}</h4>${L.map(([k, i, t]) => `<button class="${k === s ? "on" : ""}" data-act="fhxgo" data-k="${k}" ${k === s ? `aria-current="page"` : ""}>${this._gx(i, 28) || ""}<span><b>${esc(t)}</b><small>${esc(this._fhxStand(k))}</small></span>${eng ? ic("chev", 16) : ""}</button>`).join("")}`).join("")}</nav>`;
    const brauchtR = ["fen", "mel", "kos", "rau"].includes(s), inhalt = !s ? "" : s !== "ans" && !this._fhE ? `<div class="n2leer">Wird geladen …</div>` : brauchtR && !this._fhE.R ? (this._fhE.fehler ? `<div class="n2peh rot" role="alert"><b aria-hidden="true">i</b><span>${esc(this._fhE.fehler)}</span></div>` : `<div class="n2leer">Wird geladen …</div>`) : this["_fhxB_" + s]();
    const raum = s === "rau" && m.r && this._fhE && this._fhE.R ? this._fhE.R[m.r] : null;
    const kopf = s ? `<div class="fhxk">${raum ? `<button class="lnk" data-act="fhxraum" data-r="">‹ Räume</button>` : eng && adm ? `<button class="lnk" data-act="fhxgo" data-k="">‹ Übersicht</button>` : ""}<h3>${esc(raum ? raum.name : (akt || ["", "", ""])[2])}</h3></div>` : "";
    const n = this._fhxN(), busy = this._fhE && this._fhE.busy;
    const fuss = `<div class="fhxf${n ? " on" : ""}">${n ? `<span role="status">${n} ${n === 1 ? "Änderung" : "Änderungen"} noch nicht gespeichert</span><button class="btn2" data-act="fhxno" ${busy ? "disabled" : ""}>Verwerfen</button><button class="btn2 pri" data-act="fhxok" ${busy ? "disabled" : ""}>${busy ? "Speichert …" : "Speichern"}</button>` : emb ? `<span class="ok">${ic("check", 14)} Alles gespeichert</span>` : `<span></span><button class="btn2 pri" data-act="close">Fertig</button>`}</div>`;
    return `<div class="ov" data-act="close"></div><div class="sheet wide fhx${eng ? " eng" : ""}${!adm ? " nur" : ""}" role="dialog" aria-modal="true" aria-label="Fenster &amp; Heizung einstellen">
      <div class="sh"><div class="fhxt">${this._gx("radiator", 32) || ""}<div><b>Fenster &amp; Heizung${eng ? "" : " einstellen"}</b><span>${adm ? "Alles für Modul 1 an einem Ort" : "Deine Ansicht"}</span></div></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="fhxb">${adm && (!eng || !s) ? rail : ""}${s ? `<div class="fhxc">${kopf}${inhalt}</div>` : ""}</div>${fuss}</div>`;
  }

  /* ---- Bedienung */
  _fhxAct(a, b) {
    const m = this._modal, E = this._fhE, k = b.dataset.k, r = b.dataset.r, id = b.dataset.id;
    const weg = () => { this._fhxBack = { s: m.s, r: m.r }; };   /* nach dem Schließen des nächsten Fensters geht es hier weiter */
    if (a === "fhxopen") { this._fhxAuf(k || "", id || ""); return; }
    if (!m || m.type !== "fh") return;
    if (a === "fhxgo") { m.s = k; m.r = ""; m.auf = ""; this._pkId = null; this._renderModal(); this._fhxOben(); return; }
    if (a === "fhxraum") { m.r = r; m.auf = ""; m.fehlt = false; this._pkId = null; this._renderModal(); this._fhxOben(); return; }
    if (a === "fhxauf") { m.auf = m.auf === k ? "" : k; this._renderModal(); return; }
    if (a === "fhxview") { try { swLS.setItem("fh_view", k); } catch (_) { /* gesperrt */ } this._render(); this._renderModal(); return; }
    if (a === "fhxgrp") { weg(); this._gActions(b.dataset.g ? "gedit" : "gadd", b); return; }
    if (!this._admin() || !E) return;
    if (a === "fhxset") { this._fhxNimm(k, r, b.dataset.v); return; }
    if (a === "fhxweg") { const v = (r ? E.R[r].d[k] : this._fhxHaus(k)).filter((x) => x !== b.dataset.e); this._fhxNimm(k, r, v); return; }
    if (a === "fhxgleich") { const h = this._fhxHaus(k); Object.values(E.R).forEach((x) => this._fhxSetz(x.d, k, h)); }
    else if (a === "fhxhaus") this._fhxSetz(E.R[r].d, k, this._fhxHaus(k));
    else if (a === "fhxl") E.L[k] = !E.L[k];
    else if (a === "fhxp") E.P[k] = !E.P[k];
    else if (a === "fhxper") { const e = b.dataset.e; E.P.persons = E.P.persons.includes(e) ? E.P.persons.filter((x) => x !== e) : [...E.P.persons, e]; }
    else if (a === "fhxsum") E.G.summer = { ...E.G.summer, [k]: k === "days" ? +b.dataset.v : b.dataset.v };
    else if (a === "fhxkern") E.G.kern = { neu: !E.G.kern.neu };
    else if (a === "fhxwx") E.G.wxadj = { ...E.G.wxadj, on: !(E.G.wxadj || {}).on };
    else if (a === "fhxplan") { weg(); this._openPlan(id); return; }
    else if (a === "fhxurlaub") { weg(); this._act("vac", b); return; }
    else if (a === "fhxgeraet") { weg(); const t = document.createElement("button"); t.dataset.id = id; this._act(k, t); return; }
    else if (a === "fhxra") { if (this._fhxSperre()) return; const x = this._raZu(id); this._modal = null; this._fhxVerwerfen(); this._renderModal(); this._raGo(x.id); return; }
    else if (a === "fhxneu") { if (this._fhxSperre()) return; this._modal = null; this._fhxVerwerfen(); this._renderModal(); this._n2ZAct("n2raneu", ""); return; }
    else if (a === "fhxno") { const t = { s: m.s, r: m.r }; this._fhxVerwerfen(); this._modal = { type: "fh", ...t }; this._fhxLaden(); }
    else if (a === "fhxok") { this._fhxSpeichern(); return; }
    this._renderModal();
  }
  /* Wert übernehmen: r = Raum, sonst fürs Haus (alle Räume, die bisher den Haus-Wert hatten) */
  _fhxNimm(k, r, v) {
    const E = this._fhE; if (!E || !E.R) return;
    if (r) this._fhxSetz(E.R[r].d, k, v);
    else { const h = JSON.stringify(this._fhxHaus(k)); Object.values(E.R).filter((x) => JSON.stringify(this._fhxWert(x.d, k)) === h).forEach((x) => this._fhxSetz(x.d, k, Array.isArray(v) ? [...v] : v)); E.H[k] = v; }
    this._renderModal();
  }
  _fhxZahl(t, F) {
    if (t.value === "" && F && F.leer) return "";
    const v = parseFloat(String(t.value).replace(",", ".")); if (!isFinite(v)) return null;
    const lo = t.min !== "" ? +t.min : -1e9, hi = t.max !== "" ? +t.max : 1e9; return Math.min(hi, Math.max(lo, Math.round(v * 100) / 100));
  }
  _fhxChange(t) {
    const E = this._fhE, f = t.dataset.f, k = t.dataset.k, r = t.dataset.r; if (!E) return true;
    if (f === "fhx" || f === "fhxadd") {
      const F = this.constructor.FHX_F[k]; if (!F) return true;
      if (f === "fhxadd") { if (t.value) this._fhxNimm(k, r, [...(r ? E.R[r].d[k] : this._fhxHaus(k)), t.value]); return true; }
      let v = t.value; if (F.art === "zahl") { v = this._fhxZahl(t, F); if (v === null) { this._renderModal(); return true; } if (v !== "" && F.f) v = Math.round(v * F.f); }
      this._fhxNimm(k, r, v); return true;
    }
    const v = t.type === "number" ? this._fhxZahl(t) : t.value.trim(); if (v === null) { this._renderModal(); return true; }
    if (f === "fhxl") E.L[k] = v; else if (f === "fhxp") E.P[k] = v; else if (f === "fhxs") E.G.summer = { ...E.G.summer, [k]: v }; else if (f === "fhxw") E.G.wxadj = { ...E.G.wxadj, [k]: v }; else if (f === "fhxv") E.G.valve = { ...E.G.valve, [k]: v };
    this._renderModal(); return true;
  }
  /* offene Änderungen: nicht still verwerfen, sondern auf die Leiste zeigen */
  _fhxSperre() {
    if (!this._modal || this._modal.type !== "fh" || !this._fhxN()) return false;
    const f = this.shadowRoot.querySelector(".fhxf"); if (f) { f.querySelector("span").textContent = "Bitte erst speichern oder verwerfen"; f.classList.remove("pulse"); void f.offsetWidth; f.classList.add("pulse"); }
    return true;
  }
  async _fhxSchreib(A, zurueck) {
    if (Object.keys(A.H).length) await this._hass.callWS({ type: "fenster_heizung/raumregeln_set", werte: A.H });
    if (Object.keys(A.G).length) { const x = await this._hass.callWS({ type: "fenster_heizung/set_general", general: { ...this._gen, ...A.G } }); if (x && x.general) { this._gen = { ...this._gen, ...x.general }; this._st = x.status || null; } }
    if (Object.keys(A.P).length) this._cfg.presence = await this._hass.callWS({ type: "fenster_heizung/set_presence", presence: { ...A.P, keep_mode: true } });
    if (Object.keys(A.L).length) { const c = this._labCfg(), on = "vh" in A.L ? (A.L.vh ? [...new Set([...c.on, "vh"])] : c.on.filter((x) => x !== "vh")) : c.on; this._labSet({ on, cfg: "vh_max" in A.L ? { ...c.cfg, vh_max: A.L.vh_max } : c.cfg }); }
    for (const [id, p] of Object.entries(A.R)) {   /* nur die geänderten Felder auf den aktuellen Stand setzen: Änderungen von anderswo bleiben */
      const f = await this._hass.callWS({ type: "fenster_heizung/get_options", entry_id: id });
      const o = (f && f.options) || {}, g = (v) => (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length) ? "" : JSON.stringify(v));
      if (Object.keys(p).some((k) => g(o[k]) !== g(p[k]))) await this._hass.callWS({ type: "fenster_heizung/set_options", entry_id: id, options: { ...o, ...p }, ...(zurueck ? { zurueck: true } : {}) });   /* folgt der Raum dem Haus, hat er den Wert schon */
    }
  }
  async _fhxSpeichern() {
    const E = this._fhE, m = this._modal; if (!E || E.busy) return;
    /* Nur was hier gerade geleert wurde, hält das Speichern auf. Räume, die schon immer ohne Thermostat oder Fenster sind, bleiben so. */
    const F = this.constructor.FHX_F, fehlt = (x) => Object.keys(F).find((k) => F[k].muss && !x.d[k].length && x.o[k].length);
    const leer = Object.entries(E.R || {}).find(([, x]) => fehlt(x));
    if (leer) { m.s = "rau"; m.r = leer[0]; m.fehlt = true; this._renderModal(); this._fhxOben(); this._toast(`${leer[1].name}: Es fehlt ${F[fehlt(leer[1])].muss}`); return; }
    const halb = Object.entries(E.R || {}).find(([, x]) => !x.d.block_from !== !x.d.block_to);
    if (halb) { this._toast(`Sperrzeit in ${halb[1].name}: bitte Beginn und Ende angeben`); return; }
    const A = this._fhxGeaendert(), Z = { H: {}, R: {}, G: {}, P: {}, L: {} }, S = this._n2Sa;
    for (const [id, p] of Object.entries(A.R)) { Z.R[id] = {}; Object.keys(p).forEach((k) => { Z.R[id][k] = E.R[id].o[k] === undefined ? null : E.R[id].o[k]; }); }
    Object.keys(A.H).forEach((k) => { Z.H[k] = E.H0[k]; Object.entries(E.R).forEach(([id, x]) => { (Z.R[id] = Z.R[id] || {})[k] = x.o[k] === undefined ? null : x.o[k]; }); });   /* Rückgängig stellt jeden Raum auf seinen eigenen alten Wert */
    Object.keys(A.G).forEach((k) => { Z.G[k] = E.G0[k]; }); Object.keys(A.P).forEach((k) => { Z.P[k] = E.P0[k]; }); Object.keys(A.L).forEach((k) => { Z.L[k] = E.L0[k]; });
    E.busy = true; this._renderModal(); let satz = null;
    try {
      if (this._fhxSatzN()) { const basis = {}; Object.keys(S.w).forEach((p) => { if (p in S.start) basis[p] = S.start[p]; }); satz = await this._hass.callWS({ type: "fenster_heizung/saetze_set", modul: "fh", werte: S.w, basis }); S.w = {}; S.b = null; S.start = {}; }
      await this._fhxSchreib(A);
    } catch (e) {
      E.busy = false; const t = { s: m.s, r: m.r }; this._toast((e && e.message) || "Speichern fehlgeschlagen");
      if (this._modal === m) { const w = E; this._fhxVerwerfenTeil(w); this._modal = { type: "fh", ...t }; this._renderModal(); } return;
    }
    const zurueck = () => { const f = satz && satz.id ? this._hass.callWS({ type: "fenster_heizung/saetze_zurueck", nr: satz.id }) : Promise.resolve(); return f.then(() => this._fhxSchreib(Z, true)).then(() => { this._fhxVerwerfen(); this._toast("Zurückgenommen"); this._fhxFrisch(); }).catch((e) => this._toast((e && e.message) || "Rückgängig ging nicht")); };
    this._fhxVerwerfen(); this._n2SaMeldung("Gespeichert", zurueck); this._fhxFrisch();
  }
  /* Fehler mitten im Speichern: Der Entwurf bleibt, nur der Ausgangsstand wird neu geholt – so zählt nur noch, was fehlt */
  _fhxVerwerfenTeil(E) {
    this._hass.callWS({ type: "fenster_heizung/raumregeln_get" }).then((x) => { const W = (x && x.werte) || {}; Object.keys(E.H0).forEach((k) => { if (W[k] !== undefined && W[k] !== null) E.H0[k] = ["block_from", "block_to"].includes(k) ? String(W[k]).slice(0, 5) : W[k]; }); this._fhxNeu(); }).catch(() => {});
    Promise.all(Object.keys(E.R || {}).map((id) => this._hass.callWS({ type: "fenster_heizung/get_options", entry_id: id }).then((x) => { const o = (x && x.options) || {}; Object.keys(E.R[id].o).forEach((k) => { if (o[k] !== undefined && o[k] !== null) E.R[id].o[k] = ["block_from", "block_to"].includes(k) ? String(o[k]).slice(0, 5) : o[k]; }); }))).then(() => this._fhxNeu()).catch(() => {});
  }
  _fhxFrisch() {
    this._mdT = null; if (this._load) setTimeout(() => this._load(), 1200);
    if (this._modal && this._modal.type === "fh") setTimeout(() => { if (this._modal && this._modal.type === "fh" && !this._fhxN()) { this._fhxVerwerfen(); this._fhxLaden(); this._renderModal(); } }, 900);
    this._render(); this._renderModal();
  }
  /* ein Unterfenster wurde geschlossen: zurück in die Einstellungen */
  _fhxHeim() {
    const z = this._fhxBack; this._fhxBack = null; if (!z || this._modal) return false;
    if (this._n2Sa && this._n2Sa.eb && !Object.keys(this._n2Sa.w).length) this._n2Sa = null;
    this._modal = { type: "fh", ...z }; return true;
  }
