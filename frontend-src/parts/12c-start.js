  /* Startseite: Einstellungen (layout.start), Hinweise und Aktionen. Die Seite selbst ist „Heute“ (12c7-n2-heute.js), am Wandtablet
     die Übersicht oder die Modulkacheln (12d2…). layout.start: on, open, greet, bat, batoff, batthr, tiles, qa. */
  _hzCfg() {
    const l = (this._cfg && this._cfg.layout && this._cfg.layout.start) || {};
    return { on: l.on !== false, open: l.open === "last" ? "last" : "start", greet: l.greet !== false, bat: [5, 10, 15, 20].includes(l.bat) ? l.bat : 15,
      batoff: (Array.isArray(l.batoff) ? l.batoff : []).filter((x) => typeof x === "string"), batthr: l.batthr && typeof l.batthr === "object" ? Object.fromEntries(Object.entries(l.batthr).filter(([, v]) => Number.isFinite(v))) : {} };
  }
  _hzOn() { return this._hzCfg().on; }
  _hzSave(patch) {
    const raw = (this._cfg.layout.start && typeof this._cfg.layout.start === "object") ? this._cfg.layout.start : {};
    this._cfg.layout.start = { ...raw, ...patch }; this._saveLayout(); this._render();
    if (this._modal && ["hzset", "hztiles"].includes(this._modal.type)) this._renderModal();
  }
  _hzGreet() {
    const c = this._hzCfg(), d = new Date(), h = d.getHours(), hi = h < 5 ? "Gute Nacht" : h < 11 ? "Guten Morgen" : h < 17 ? "Guten Tag" : "Guten Abend";
    const nm = c.greet && this._hass && this._hass.user && this._hass.user.name ? String(this._hass.user.name).trim().split(/\s+/)[0] : "";
    return `${nm ? `${hi}, ${esc(nm)}` : hi} · ${tagLang(d)}`;
  }
  _hzSince(iso) { const m = Math.max(0, Math.round((Date.now() - new Date(iso || Date.now()).getTime()) / 60000)); return m < 60 ? `${m} Min.` : m < 1440 ? `${Math.floor(m / 60)} Std.` : `${Math.floor(m / 1440)} Tg.`; }
  /* Offene Fenster je Raum */
  _hzWin() {
    const st = this._hass.states, out = [];
    this._collect().forEach((r) => {
      const open = (r.windows || []).map((e) => st[e]).filter((w) => w && ["on", "open"].includes(w.state));
      if (open.length) out.push({ name: r.name, n: open.length, since: Math.min(...open.map((w) => new Date(w.last_changed || Date.now()).getTime())) });
    });
    return out;
  }
  _hzMu() { return this._muOn() ? (this._mu().bins || []) : []; }
  /* Akku-Hinweise: Der Ladestand eines Speichers ist keine leere Gerätebatterie. Ausgenommen sind battery_sim, die in
     Energiequellen und E-Auto eingetragenen Ladestände und alle Sensoren, die über „Nie melden“ abgeschaltet wurden. */
  _hzBatSkip() {
    const skip = new Set(this._hzCfg().batoff), add = (e) => { if (e) skip.add(e); };
    add(this._pv().soc_sensor); add((this._haus || {}).soc); (((this._haus || {}).energy || {}).bats || []).forEach((b) => add(b.soc));
    if (this._mdState().on.ev && !this._wbD) this._wbLoad();
    add((this._evState().ent || {}).soc); (this._wb().vehicles || []).forEach((v) => add((v.ent || {}).soc));
    const E = this._hass.entities || {};
    return (e) => skip.has(e) || (E[e] || {}).platform === "battery_sim";
  }
  /* Schwelle je Akku in Prozent: allgemein 15 % (einstellbar), je Akku eine eigene möglich (z. B. NiMH-Akkus mit 1,2 V, die auch voll nur wenig anzeigen) */
  _hzBatThr(e) { const t = (this._hzCfg().batthr || {})[e]; return typeof t === "number" ? t : this._hzCfg().bat || 15; }
  _hzHints() { const H = this._hzHints0() || []; return this._n2Ruhe && this._n2Ruhe() === "wichtig" ? H.filter((h) => h.c === "bad") : H; }   /* next2 N2.5: Nur Wichtiges */
  _hzHints0() {
    const H = this._hass, st = H.states, out = [], o = this._out();
    this._hzWin().forEach((w) => { const m = Math.round((Date.now() - w.since) / 60000); if (m >= 15) out.push({ k: `win:${w.name}`, since: w.since, i: "windowOpen", t: `${esc(w.name)}: Fenster seit ${this._hzSince(new Date(w.since).toISOString())} offen`, s: o.t != null ? `Außen ${num(o.t, 0)} °C` : "", r: "jetzt", c: "wa", mod: "fh" }); });
    if (this._mdState().on.ww && this._wwConfigured()) this._wwProblems().filter((p) => p[0] === "bad" || p[0] === "warn").slice(0, 2).forEach((p) => out.push({ k: `ww:${String(p[2]).replace(/[\d.,()°C ]+/g, "")}`, i: "drop", t: esc(p[2]), s: esc(p[3]), r: "", c: p[0] === "bad" ? "bad" : "wa", mod: "ww" }));
    const due = this._hzMu().filter((x) => ["out", "today", "soon"].includes(x.state));
    if (due.length) out.push({ k: "mu", i: "trash", t: `${due.some((x) => x.state === "today") ? "Heute" : "Morgen"}: ${due.map((x) => esc(x.name)).join(", ")}`, s: "Abholung, Tonne rausstellen", r: due.some((x) => x.state === "today") ? "heute" : "morgen", c: (!due.some((x) => x.state === "out")) ? "in" : "wa", mod: "mu" });
    const bk = this._hzMu().filter((x) => x.state === "back");
    if (bk.length) out.push({ k: "mu:back", i: "trash", t: `Reinholen: ${bk.map((x) => esc(x.name)).join(", ")}`, s: "Abgeholt, Tonne wieder reinstellen", r: "heute", c: "in", mod: "mu", muin: true });
    if (this._muOn()) { const M = this._mu(), B = M.cfg && M.cfg.bags; (M.notes || []).filter((n) => n.k === "pre" || n.k === "vac").slice(0, 2).forEach((n) => out.push({ k: `mu:${n.k}:${n.d || ""}`, i: n.k === "vac" ? "suitcase" : "today", t: n.k === "vac" ? `Abholung im ${esc(String(n.text).split(":")[0])}` : esc(String(n.text).split(/\. (?=[A-ZÄÖÜ])/)[0]), s: n.k === "vac" ? esc(String(n.text).split(": ").slice(1).join(": ").replace(/\. Vorher.*$/, "")) : "Müllabfuhr", r: "", c: "in", mod: "mu", nodone: true }));
      if (B && B.on && M.bags != null && M.bags <= B.warn) out.push({ k: "mu:bags", i: "trash", t: `Nur noch ${M.bags} Säcke`, s: "Müllabfuhr · Vorrat", r: "", c: "in", mod: "mu", nodone: true }); }
    const al = this._hzAlarmEnt(); if (al && st[al] && st[al].state === "triggered") out.push({ k: "alarm", nosn: true, since: new Date(st[al].last_changed || Date.now()).getTime(), i: "shield", t: "Alarm ausgelöst", s: esc(this._wzName(al)), r: "jetzt", c: "bad", blk: "alarm" });
    let nb = 0; const skip = this._hzBatSkip(), later = (this._hzLaterMap());
    /* höchstens drei Akku-Hinweise; auf „Später“ gestellte zählen nicht mit, damit sie keinen anderen verdrängen */
    const count = (e) => { if (!(later[`bat:${e}`] > Date.now())) nb++; };
    /* N7: Meldet ein Gerät „schwach“ und dazu Prozent, zählt es einmal – der Prozentwert gewinnt. Auch „Später“ und „Nie melden“ gelten dann für das ganze Gerät. */
    const dev = (e) => ((H.entities || {})[e] || {}).device_id || "", low = (e) => { const s = st[e], v = s ? parseFloat(s.state) : NaN; return !!s && (e.startsWith("sensor.") ? isFinite(v) && v <= this._hzBatThr(e) : s.state === "on"); };
    const akkus = this._n2Finde("akku", (id, s) => (s.attributes || {}).device_class === "battery" && (id.startsWith("binary_sensor.") || id.startsWith("sensor.")));
    const proz = new Set(akkus.filter((e) => e.startsWith("sensor.") && dev(e) && low(e)).map(dev)), aus = new Set((this._hzCfg().batoff || []).map(dev).filter(Boolean));
    akkus.forEach((e) => {
      if (nb >= 3) return; const s = st[e]; if (!s) return; const a = s.attributes || {};
      if (a.device_class !== "battery" || skip(e) || (dev(e) && aus.has(dev(e)))) return;
      if (e.startsWith("binary_sensor.") && proz.has(dev(e))) return;
      if (e.startsWith("binary_sensor.") && a.device_class === "battery" && s.state === "on") { count(e); out.push({ k: `bat:${e}`, bat: e, src: "Batterien", since: new Date(s.last_changed || Date.now()).getTime(), i: "alert", t: `Batterie schwach: ${esc(a.friendly_name || e)}`, s: "Batterie wechseln", r: "", c: "wa" }); }
      else if (e.startsWith("sensor.") && a.device_class === "battery" && isFinite(parseFloat(s.state)) && parseFloat(s.state) <= this._hzBatThr(e)) { count(e); out.push({ k: `bat:${e}`, bat: e, src: "Batterien", since: new Date(s.last_changed || Date.now()).getTime(), i: "alert", t: `Batterie schwach: ${esc(a.friendly_name || e)}`, s: `${num(parseFloat(s.state), 0)} %`, r: "", c: "wa" }); }
    });
    try { const sp = this._spnS(); if (this._admin() && sp.soon) out.push({ k: "spn", src: "Sponsor", i: "heart", t: sp.soon === 1 ? "Ein Sponsor-Schlüssel läuft bald ab" : `${sp.soon} Sponsor-Schlüssel laufen bald ab`, s: "Unter Einstellungen, Sponsor-Bereich verlängern", r: "bald", c: ("in") }); } catch (_) { /* egal */ }
    /* Nur im Entwickler-Zugang: Der PayPal-Pool in der Haus-Akte läuft ab */
    try { const p = this._admin() && this._spnS().pool; if (p) out.push({ k: `pool:${p.ende}`, src: "Entwickler", i: "euro", hd: "euro", t: p.days < 0 ? "PayPal-Pool ist abgelaufen" : p.days === 0 ? "PayPal-Pool endet heute" : p.days === 1 ? "PayPal-Pool endet morgen" : `PayPal-Pool endet in ${p.days} Tagen`, s: "Neuen Pool anlegen und in die Haus-Akte eintragen", r: "bald", c: p.days <= 7 ? "wa" : "in" }); } catch (_) { /* egal */ }
    this._wtHints().forEach((h) => out.push(h));
    this._fmHinweise().forEach((h) => out.push(h));
    if (this._mdState().on.dt) { try { const h = this._tfHint(); if (h) out.push(h); } catch (_) { /* Modul 14 noch nicht geladen */ } }
    { this._hzWarnX().forEach((h) => out.push(h)); const ff = this._hzFrostFc(); if (ff) out.push({ k: "frostfc", i: "snow", t: "Frost heute Nacht", s: `ab ${ff.at.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} · bis ${num(ff.min, 0)} °C`, r: "heute", c: "wa", blk: "wetter", src: "Wetter", hd: "weather", frost: true }); }
    const rank = { bad: 0, wa: 1 }; return out.sort((a, b) => (rank[a.c] ?? 2) - (rank[b.c] ?? 2));
  }
  _hzBatBtn(h) { return h.bat && this._admin() ? `<button class="hzzb q hzbno" data-act="hzbatoff" data-k="${esc(h.bat)}" aria-label="Diesen Akku nie melden">Nie melden</button>${h.bat.startsWith("sensor.") && this._hzBatThr(h.bat) > 5 ? `<button class="hzzb q hzbno" data-act="hzbatlow" data-k="${esc(h.bat)}" aria-label="Diesen Akku erst ab 5 Prozent melden">Erst ab 5 %</button>` : ""}` : ""; }
  /* Wetter */
  _hzWxId() { const c = this._wxCfg(), st = this._hass.states; return c.entity && st[c.entity] ? c.entity : Object.keys(st).find((k) => k.startsWith("weather.")); }
  _hzFc(wid) {
    const d = this._hzFcD; if (d && d.id === wid && Date.now() - d.ts < 900000) return d.list;
    if (this._hzFcBusy || !this._hass) return d && d.id === wid ? d.list : [];
    this._hzFcBusy = true;
    this._hass.callWS({ type: "call_service", domain: "weather", service: "get_forecasts", service_data: { type: "hourly" }, target: { entity_id: wid }, return_response: true })
      .then((r) => { const f = r && r.response && r.response[wid] && r.response[wid].forecast; this._hzFcD = { id: wid, ts: Date.now(), list: Array.isArray(f) ? f : [] }; })
      .catch(() => { this._hzFcD = { id: wid, ts: Date.now(), list: [] }; })
      .finally(() => { this._hzFcBusy = false; if (this._mdActive() === "st" && !this._dragging && !this._modal) this._render(); });
    return d && d.id === wid ? d.list : [];
  }
  /* Alarm */
  _hzAlarmEnt() { const K = Object.keys(this._hass.states).filter((k) => k.startsWith("alarm_control_panel.")); return K.find((k) => this._hass.states[k].state === "triggered") || K[0] || ""; }   /* bei mehreren zählt die, die ausgelöst hat */
  _hzAlarmTxt(s) { return { disarmed: ["Unscharf", "ok"], armed_home: ["Scharf, zu Hause", "ok"], armed_away: ["Scharf, abwesend", "ok"], armed_night: ["Scharf, Nacht", "ok"], armed_vacation: ["Scharf, Urlaub", "ok"], armed_custom_bypass: ["Scharf, angepasst", "ok"], arming: ["Wird scharf geschaltet …", "wa"], pending: ["Verzögerung läuft", "wa"], disarming: ["Wird unscharf geschaltet …", "wa"], triggered: ["AUSGELÖST", "bad"] }[s] || ["Nicht verfügbar", "mut"]; }
  /* Bubbles (Lab) */
  _hzBubDef(id) {
    const st = this._hass.states, o = () => this._out();
    if (id === "wetter") { const wid = this._hzWxId(), w = wid && st[wid]; if (!w) return null; const t = o().t; return { i: (WX[w.state] || ["cloud"])[0], b: t != null ? `${num(t, 0)} °C` : "–", s: "Wetter", blk: "wetter" }; }
    if (id === "personen") { const P = this._ortPersons().filter((p) => p.count); if (!P.length) return null; const n = P.filter((p) => p.home).length; return { i: "users", b: `${n} zu Hause`, s: "Personen", c: n ? "ok" : "", blk: "personen" }; }
    if (id === "alarm") { const e = this._hzAlarmEnt(); if (!e) return null; const [t, c] = this._hzAlarmTxt(st[e].state); return { i: "shield", b: t.replace(/, .*/, ""), s: "Alarm", c: c === "ok" ? "ok" : c === "bad" ? "bad" : c === "wa" ? "wa" : "", blk: "alarm" }; }
    if (id === "solar" || id === "batterie") { if (!this._enOn()) return null; const N = this._enNow(); if (!N) return null; return id === "solar" ? { i: "sun", b: `${num(N.pv / 1000, 1)} kW`, s: "Solar", mod: "en", blk: "energie" } : N.soc != null ? { i: "bolt", b: `${num(N.soc, 0)} %`, s: "Batterie", mod: "en", blk: "energie" } : null; }
    if (id === "auto") { const E = this._evStartK(); if (!E) return null; return { i: "car", b: `${E.est ? "≈" : ""}${num(E.soc, 0)} %`, s: E.chg ? "lädt" : E.name || "E-Auto", c: E.chg ? "ok" : "", mod: "ev" }; }
    if (id === "fenster") { const n = this._hzWin().reduce((s, w) => s + w.n, 0); return { i: "windowOpen", b: n ? `${n} offen` : "alle zu", s: "Fenster", c: n ? "wa" : "ok", mod: "fh" }; }
    if (id === "muell") { if (!this._muOn()) return null; this._muLoad(); const x = this._hzMu().filter((b) => b.next).sort((a, b) => a.days - b.days)[0]; return x ? { i: "trash", b: x.days === 0 ? "Heute" : x.days === 1 ? "Morgen" : `in ${x.days} Tg.`, s: x.name, c: x.days <= 1 ? "wa" : "", mod: "mu", blk: "muell" } : null; }
    if (id === "warmwasser") { if (!this._mdState().on.ww) return null; const E = this._mdState().ww.ent || {}, v = E.top && st[E.top] ? parseFloat(st[E.top].state) : NaN; return isFinite(v) ? { i: "drop", b: `${num(v, 0)} °C`, s: "Warmwasser", mod: "ww" } : null; }
    if (id === "preis") { if (!this._enOn()) return null; const p = this._price(); return p ? { i: "chart", b: `${num(p, 1)} ct`, s: "Strompreis", mod: "en" } : null; }
    if (id === "hinweise") { const n = ((this._hzVis(this._hzHints()))).length; return { i: "info", b: n ? `${n} ${n === 1 ? "Hinweis" : "Hinweise"}` : "keine", s: "Hinweise", c: n ? "wa" : "ok", blk: "hinweise" }; }
    return null;
  }
  /* Seite: „Heute“ (12c7-n2-heute.js); das Tablet zeichnet seine eigene Startseite */
  _hzPage() { return this._n2Heute(); }
  _hzAct(a, b) {
    if (((this._hzAct2(a, b) || this._hzAct4(a, b)))) return;
    if (a === "hzgo" && Date.now() - (this._hzLP || 0) < 900) return;  /* nach langem Drücken kein Öffnen */
    const k = b.dataset.k;
    if (a === "hzgo") {
      if (k && this._mdList().some((m) => m.id === k)) { this._stOpen = false; this._edit = false; this._mdActiveSet(k); this._render(); }
      return;
    }
    if (a === "hzbatoff" || a === "hzbaton") {
      if (!this._admin() || !k) return;
      const l = this._hzCfg().batoff.filter((x) => x !== k), off = a === "hzbatoff";
      this._hzSave({ batoff: off ? [...l, k] : l });
      if (this._cfgOk) this._toast(off ? "Wird nicht mehr gemeldet. Rückgängig unter Darstellung › Startseite „Heute“" : "Wird wieder gemeldet");
      return;
    }
    if (a === "hzbatlow" || a === "hzbatthr") {
      if (!this._admin() || !k) return;
      const v = a === "hzbatlow" ? 5 : parseInt(b.dataset.v, 10), t = { ...this._hzCfg().batthr };
      if (!(v >= 1 && v <= 50) || (a === "hzbatthr" && v === this._hzCfg().bat)) delete t[k]; else t[k] = v;
      this._hzSave({ batthr: t });
      if (this._cfgOk) this._toast(a === "hzbatlow" ? "Meldet erst ab 5 %. Ändern unter Darstellung › Startseite „Heute“" : "Schwelle geändert");
      return;
    }
    if (a === "hzopen") { this._dsAuf("hzset"); return; }
    if (a === "hzback") { this._modal = (this._modal && this._modal.back) || null; this._renderModal(); if (!this._modal) this._render(); return; }
    if (a === "hzsw") { const c = this._hzCfg(); if (k === "on") this._hzSave({ on: !c.on }); else if (k === "greet") this._hzSave({ greet: !c.greet }); return; }
    if (a === "hzbat") { if (this._admin()) this._hzSave({ bat: +k }); return; }
    if (a === "hzordnen") { this._modal = null; this._renderModal(); this._stOpen = false; this._mdActiveSet("st"); this._edit = true; this._render(); return; }
    if (a === "hzopenm") { this._hzSave({ open: k === "last" ? "last" : "start" }); return; }
  }
  _hzModal() {
    const m = this._modal;
    if (m.type === "hzlater") return this._hzLaterModal();
    if (m.type === "hztiles") return this._hzTilesModal();
    if (m.type === "hzset") return this._dsStart();
    return this._hzQaModal();
  }
