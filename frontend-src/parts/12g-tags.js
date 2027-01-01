  /* „Tags & Karten“ (fest eingebaut, bis 2026.11.1b15 ein Lab): RFID-Karten und NFC-Sticker lösen feste Aktionen aus, auch die NFC-Tags am Stellplatz des Luftentfeuchters. Die Tags und ihre Aktionen liegen im Backend (tags.py),
     hier stehen nur Anzeige und Bedienung. Es gibt keine freien Dienstaufrufe, nur die feste Liste des Backends. */
  _tgxLoad(force) {
    if (!this._hass || this._tgxBusy) return;
    if (!force && Date.now() - Math.max((this._tgxD && this._tgxTs) || 0, this._tgxF || 0) < 20000) return;   /* auch nach einem Fehler erst später wieder */
    this._tgxBusy = true; this._tgxF = Date.now();
    this._hass.callWS({ type: "fenster_heizung/tg_get" }).then((r) => { this._tgxD = r; this._tgxTs = Date.now(); }).catch(() => {})
      .finally(() => { this._tgxBusy = false; this._tgxRefresh(); });
  }
  _tgxIs() { const m = this._modal; return !!(m && ["tgxmgr", "tgxedit", "tgxneu", "tgxha"].includes(m.type)); }
  _tgxRefresh() { if (this._tgxIs() && this._modal.type !== "tgxedit") { this._tgxPoll(); this._renderModal(); } else if (this._modal && this._modal.type === "lfset" && this._modal.tab === "ort") this._renderModal();
    else if (this._modal && ["hzset", "hzqaset"].includes(this._modal.type)) this._renderModal();
    else if (!this._modal && !this._stOpen && this._mdActive() === "st" && this._hzQa0 !== this._hzQa().length) { this._hzQa0 = this._hzQa().length; this._render(); }   /* „Heute“: eigene Schnellaktionen sind da */
  }
  _tgxPoll() {
    clearTimeout(this._tgxT);
    const D = this._tgxD, an = !!(D && D.learn && D.learn.active), m = this._modal, da = !!(m && m.type === "tgxmgr");
    if (da && m.lern && !an && !(D.learn && D.learn.found)) m.leer = true;   /* Zeit abgelaufen, nichts erkannt */
    if (da) m.lern = an;
    if (an) this._tgxT = setTimeout(() => { if (this._modal && this._modal.type === "tgxmgr") this._tgxLoad(true); else this._tgxCall("stop"); }, 1500);   /* Seite verlassen: nicht weiter anlernen, sonst ginge der nächste Scan verloren */
  }
  /* Home-Assistant-App auf einem Handy mit NFC: Das Panel darf Sticker beschreiben lassen (Nachricht „tag/write“, wie Einstellungen → Tags in Home Assistant) */
  _tgxExt() { const a = this._hass && this._hass.auth, e = a && a.external; return e && e.config && e.config.canWriteTag && e.fireMessage ? e : null; }
  _tgxSchreib(id, name) {
    const e = this._tgxExt(); if (!e) { this._toast("Beschreiben geht nur in der Home-Assistant-App auf dem Handy"); return false; }
    e.fireMessage({ type: "tag/write", payload: { tag: id, name: name || null } }); return true;
  }
  /* Tags, die Home Assistant schon kennt (Einstellungen → Tags) */
  _tgxHaLoad() {
    this._hass.callWS({ type: "tag/list" }).then((r) => { this._tgxHa = (Array.isArray(r) ? r : []).map((x) => ({ id: x.tag_id || x.id, name: x.name || "", ts: x.last_scanned ? new Date(x.last_scanned).getTime() / 1000 : 0 })).filter((x) => x.id && /^[A-Za-z0-9_\-:.]{1,100}$/.test(x.id)); })
      .catch(() => { this._tgxHa = []; }).finally(() => { if (this._tgxIs() && this._modal.type !== "tgxedit") this._renderModal(); });
  }
  _tgxHaNeu() { const T = (this._tgxD && this._tgxD.cfg.tags) || {}; return (this._tgxHa || []).filter((x) => !T[x.id]).sort((a, b) => b.ts - a.ts); }
  /* Entwurf im Bearbeiten-Fenster: eigene Kopie, sonst änderte er den gespeicherten Tag mit */
  _tgxStart(draft, weg = "") { draft = JSON.parse(JSON.stringify(draft)); this._modal = { type: "tgxedit", draft, orig: JSON.stringify(draft), weg, alle: false, wer: draft.persons.length > 0 }; this._renderModal(); this._tgxHoch(); }
  _tgxHoch() { try { const sc = this._scrollEl(); if (sc) sc.scrollTop = 0; } catch (_) { /* egal */ } }
  _tgxOffen() { const m = this._modal; return !!(m && m.type === "tgxedit" && m.weg !== "sticker" && m.orig !== JSON.stringify(m.draft)); }
  _tgxPut(cfg) {
    return this._hass.callWS({ type: "fenster_heizung/tg_set", cfg }).then((r) => { this._tgxD = r; this._tgxTs = Date.now(); }).catch(() => this._toast("Das hat nicht geklappt"));
  }
  _tgxCall(act, tid) {
    return this._hass.callWS({ type: "fenster_heizung/tg_act", act, tid: tid || "" }).then((r) => { this._tgxD = r; this._tgxTs = Date.now(); return r; }).catch(() => { this._toast("Das hat nicht geklappt"); return null; });
  }
  _tgxWhen(ts) {
    const d = new Date(ts * 1000), n = new Date(), hm = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    if (d.toDateString() === n.toDateString()) return "Heute " + hm;
    const y = new Date(n.getTime() - 864e5); return (d.toDateString() === y.toDateString() ? "Gestern " : d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }) + " ") + hm;
  }
  _tgxPerson(id) { const s = this._hass.states[id]; return s && s.attributes && s.attributes.friendly_name ? s.attributes.friendly_name : String(id || "").replace("person.", ""); }
  _tgxDesc(a) {
    const D = this._tgxD, c = D && D.actions.find((x) => x.k === a.k); if (!c) return "Unbekannte Aktion";
    if (a.k === "pres_vac") return `Urlaub für ${a.arg} ${a.arg === 1 ? "Tag" : "Tage"}`;
    if (a.k === "person_home" || a.k === "person_away") return `${this._tgxPerson(a.arg)} ist ${a.k === "person_home" ? "zu Hause" : "unterwegs"}`;
    if (a.k === "mu_done") return `${(D.bins || {})[a.arg] || "Tonne"} ist draußen`;
    if (a.k === "mu_in") return `${(D.bins || {})[a.arg] || "Tonne"} ist wieder drin`;
    if (a.k === "lf_here") { const [dv, rm] = String(a.arg || "").split("|"); return `${(this._lfDev(dv) || {}).name || "Entfeuchter"} steht in ${this._lfRoomName(rm) || "einem Raum"}`; }
    if (a.k === "lf_off" || a.k === "lf_tank") { const n = (this._lfDev(a.arg) || {}).name || "Entfeuchter"; return a.k === "lf_off" ? `${n} heute aus` : `${n}: Wassertank geleert`; }
    if (a.k.startsWith("ab_")) { const L = (this._tgxD && this._tgxD.ab) || {}, x = [...(L.meters || []), ...(L.cars || []), ...(L.items || [])].find((y) => y.id === a.arg); return a.k === "ab_read" ? `Zählerstand ${x ? x.name : ""}`.trim() : a.k === "ab_fuel" ? `Tankbeleg ${x ? x.name : ""}`.trim() : `${x ? x.name : "Vorrat"}: 1 entnommen`; }
    if (a.k === "li_scene") return `Licht: ${((D.liszenen || []).find((x) => x.id === a.arg) || {}).n || "Szene"}`;
    if (a.k === "sf_tested") return `${a.arg ? this._tgxName(a.arg) : "Alle Melder"} geprüft`;
    return c.n;
  }
  /* Worauf der Tag zeigt, gibt es nicht mehr */
  _tgxFehlt(a) {
    const D = this._tgxD, c = D.actions.find((x) => x.k === a.k); if (!c) return "Diese Aktion gibt es nicht mehr.";
    if (["lfdev", "lfroom"].includes(c.arg)) {
      const L = this._lf(); if (!L || !L.cfg) return ""; const [dv, rm] = String(a.arg || "").split("|");
      if (!this._lfDev(dv)) return "Diesen Entfeuchter gibt es nicht mehr."; if (c.arg === "lfroom" && L.rooms && !L.rooms.some((x) => x.id === rm)) return "Diesen Raum gibt es nicht mehr.";
    }
    if (c.arg === "person" && a.arg && !this._hass.states[a.arg]) return "Diese Person gibt es nicht mehr.";
    if (c.arg === "liscene" && !(this._tgxD.liszenen || []).some((x) => x.id === a.arg) && !this._tgxNeed(a.k)) return "Diese Lichtszene gibt es nicht mehr.";
    if (c.arg === "det" && a.arg && !this._hass.states[a.arg]) return "Diesen Melder gibt es nicht mehr.";
    return c.g === "lf" ? "" : this._tgxNeed(a.k);
  }
  _tgxIcon(a) { const g = (this._tgxD.actions.find((x) => x.k === a.k) || {}).g; return { fh: "home", pe: "user", lf: "fan", ww: "drop", ev: "car", sf: "shield", mu: "trash", li: "lamp", rb: "blinds" }[g] || "nfc"; }
  _tgxBild(g) { return { fh: "house", pe: "people", lf: "fan", ww: "boiler", ev: "car", sf: "shield", mu: "bin", li: "lamp", rb: "shutter", ab: "euro" }[g] || "nfc"; }
  _tgxName(e) { const s = this._hass.states[e]; return (s && s.attributes.friendly_name) || String(e || "").split(".").pop(); }
  _tgxDets() { const st = this._hass.states; return Object.keys(st).filter((e) => e.startsWith("binary_sensor.") && ["smoke", "carbon_monoxide", "gas", "heat"].includes((st[e].attributes || {}).device_class)); }
  _tgxNeed(k) {
    const g = ((this._tgxD.actions.find((x) => x.k === k)) || {}).g;
    if (g === "li" && !this._liOn()) return "Modul 18 Licht ist ausgeschaltet (Einstellungen › Module).";
    if (g === "rb" && !(this._mdState().on || {}).rb) return "Modul 6 Rollläden & Beschattung ist ausgeschaltet.";
    if (k === "rb_markise" && !((this._rbD || {}).markisen || []).length && this._rbD) return "In Modul 6 ist noch keine Markise eingerichtet.";
    if (g === "mu" && !this._muOn()) return "Modul 17 Müllabfuhr ist ausgeschaltet (Einstellungen › Module).";
    if (g === "lf" && !this._lfDevs().length) return "Es ist noch kein Luftentfeuchter eingerichtet (Modul 1 › Entfeuchter).";
    if (g === "sf" && !(this._mdState().on || {}).sf) return "Modul 11 Sicherheit ist ausgeschaltet.";
    if (g === "ev" && this._wbD && !this._wb().enabled && !(this._wb().cfg || {}).enabled) return "Die Regelung in Modul 8 ist ausgeschaltet.";
    return "";
  }
  _tgxCfgNow() { const c = this._tgxD.cfg; return { tags: { ...c.tags }, fb: { ...c.fb } }; }
  _tgxBlank(id) { return { id, isNew: true, name: "", on: true, act: { k: "", arg: null }, persons: [], fb: { notify: false, tts: false, blink: false }, from: "", to: "", g: "" }; }
  _tgxAct(a, b) {
    const k = b.dataset.k, D = this._tgxD, m = this._modal;
    if (a === "tgxopen") { this._modal = { type: "tgxmgr" }; if (this._stOpen) { this._stA = "hs"; this._stS = ""; this._render(); } this._tgxLoad(true); this._renderModal(); this._tgxHoch(); return; }
    if (!D) return;
    if (a === "tgxback" || a === "tgxneu" || a === "tgxha") {
      if (this._stDrGuard()) return;
      this._modal = { type: a === "tgxback" ? "tgxmgr" : a }; if (a !== "tgxback") { if (D.learn && D.learn.active) this._tgxCall("stop"); this._tgxHaLoad(); }
      if (this._stOpen) this._render(); this._renderModal(); this._tgxHoch(); this._tgxPoll(); return;
    }
    const seite = () => { if (this._stOpen) this._render(); this._renderModal(); };
    if (a === "tgxno") { m.draft = null; this._modal = { type: "tgxmgr" }; seite(); this._tgxHoch(); return; }
    if (a === "tgxlearn") { this._modal = { type: "tgxmgr", lern: true }; this._tgxCall("learn").then(() => { seite(); this._tgxPoll(); this._tgxHoch(); }); return; }
    if (a === "tgxstop") { if (m) { m.lern = m.leer = false; } this._tgxCall("stop").then(() => { this._tgxPoll(); this._renderModal(); }); return; }
    if (a === "tgxnew" || a === "tgxedit") {
      const f = D.learn && D.learn.found, id = a === "tgxnew" && f && !k ? f.id : k, t = D.cfg.tags[id];
      if (f || (D.learn && D.learn.active)) this._tgxCall("stop");
      if (a === "tgxedit" && !t) return;
      this._tgxStart(t ? { ...t, id, isNew: false, g: (D.actions.find((x) => x.k === t.act.k) || {}).g || "" } : { ...this._tgxBlank(id), name: b.dataset.n || "" }); if (this._stOpen) this._render(); return;
    }
    if (a === "tgxsticker") { this._tgxStart(this._tgxBlank(""), "sticker"); if (this._stOpen) this._render(); return; }
    if (a === "tgxagain") { const t = D.cfg.tags[k]; if (t && this._tgxSchreib(k, t.name)) this._toast("Halte das Handy jetzt an den Sticker"); return; }
    if (a === "tgxfb") { m.fb = !m.fb; this._renderModal(); return; }
    if (a === "tgxlog") { m.alle = !m.alle; this._renderModal(); return; }
    if (a === "tgxforget") { this._tgxCall("forget", k).then(() => this._renderModal()); return; }
    if (a === "tgxtog") { const c = this._tgxCfgNow(), t = c.tags[k]; if (!t) return; c.tags[k] = { ...t, on: !t.on }; this._tgxPut(c).then(() => this._renderModal()); return; }
    if (a === "tgxfbn") { const c = this._tgxCfgNow(), l = c.fb.notify || []; c.fb = { ...c.fb, notify: l.includes(k) ? l.filter((x) => x !== k) : [...l, k] }; this._tgxPut(c).then(() => this._renderModal()); return; }
    if (!m || m.type !== "tgxedit") return;
    const d = m.draft;
    if (a === "tgxa") { this._tgxAktion(d, k); }
    else if (a === "tgxalle") m.alle = !m.alle;
    else if (a === "tgxdays") d.act.arg = Math.min(21, Math.max(1, (d.act.arg || 7) + Number(b.dataset.s)));
    else if (a === "tgxwho") d.persons = d.persons.includes(k) ? d.persons.filter((x) => x !== k) : [...d.persons, k];
    else if (a === "tgxwer") { m.wer = !m.wer; if (!m.wer) d.persons = []; }
    else if (a === "tgxzeit") { const an = !!d.from; d.from = an ? "" : "07:00"; d.to = an ? "" : "22:00"; }
    else if (a === "tgxfbt") d.fb[k] = !d.fb[k];
    else if (a === "tgxsave" || a === "tgxwrite" || a === "tgxtest") {
      const f = !d.act.k ? "Bitte eine Aktion wählen" : d.act.k.startsWith("person_") && !d.act.arg ? "Bitte eine Person wählen" : d.act.k.startsWith("ab_") && !d.act.arg ? "Bitte Zähler, Fahrzeug oder Vorrat wählen" : d.act.k === "li_scene" && !d.act.arg ? "Bitte eine Szene wählen"
        : d.act.k === "lf_here" && !/^d\w+\|.+/.test(d.act.arg || "") ? "Bitte Entfeuchter und Raum wählen" : (d.act.k === "lf_off" || d.act.k === "lf_tank") && !d.act.arg ? "Bitte einen Entfeuchter wählen" : "";
      if (f) { this._toast(f); return; }
      const { id, isNew, g, ...t } = d; t.name = ((d.name || "").trim() || this._tgxDesc(d.act)).slice(0, 40); if (!(d.from && d.to)) t.from = t.to = "";
      if (a === "tgxtest") { this._hass.callWS({ type: "fenster_heizung/tg_act", act: "test", tid: id || "", preset: t }).then((x) => { this._tgxD = x; this._tgxTs = Date.now(); this._toast(x.test ? x.test.msg : "Das hat nicht geklappt"); }).catch(() => this._toast("Das hat nicht geklappt")); return; }
      const fertig = (txt) => { this._modal = { type: "tgxmgr" }; seite(); this._tgxHoch(); this._toast(txt); };
      if (a === "tgxwrite") {
        if (!this._tgxExt()) { this._tgxSchreib(); return; }
        this._hass.callWS({ type: "fenster_heizung/tg_act", act: "neu", preset: t }).then((x) => { this._tgxD = x; this._tgxTs = Date.now(); if (!x.neu) { this._toast(x.fehler || "Das hat nicht geklappt"); return; } this._tgxSchreib(x.neu, t.name); fertig("Halte das Handy jetzt an den Sticker"); }).catch(() => this._toast("Das hat nicht geklappt")); return;
      }
      const c = this._tgxCfgNow(); if (isNew && Object.keys(c.tags).length >= 40) { this._toast("Mehr als 40 Tags gehen nicht"); return; }
      c.tags[id] = t; this._tgxPut(c).then(() => fertig("Tag gespeichert")); return;
    }
    else if (a === "tgxdel") { m.weg2 = true; }
    else if (a === "tgxdelno") { m.weg2 = false; }
    else if (a === "tgxdelja") { const c = this._tgxCfgNow(); delete c.tags[d.id]; this._tgxPut(c).then(() => { this._modal = { type: "tgxmgr" }; seite(); this._toast("Tag gelöscht"); }); return; }
    this._renderModal();
  }
  /* Aktion wählen, mit sinnvollem ersten Wert */
  _tgxAktion(d, k) {
    const D = this._tgxD, c = D.actions.find((x) => x.k === k), L = this._lfDevs(); if (!c) { d.act = { k: "", arg: null }; return; }
    d.g = c.g; if (d.act.k === k) return;
    d.act = { k, arg: c.arg === "days" ? 7 : c.arg === "bin" ? "rest" : c.arg === "liscene" ? ((D.liszenen || [])[0] || {}).id || "" : c.arg === "lfdev" ? (L[0] ? L[0].id : "") : c.arg === "lfroom" ? (L[0] ? L[0].id + "|" : "") : ["person", "det"].includes(c.arg) ? "" : ["abmeter", "abcar", "abitem"].includes(c.arg) ? (((D.ab || {})[{ abmeter: "meters", abcar: "cars", abitem: "items" }[c.arg]] || [])[0] || {}).id || "" : null };
  }
  _tgxChange(t) {
    const f = t.dataset.f, v = t.value || "", m = this._modal;
    if (f === "tgxname" && m && m.draft) { m.draft.name = v.slice(0, 40); setTimeout(() => { if (this._modal === m) this._renderModal(); }, 300); return true;   /* erst nach einem Tipp auf eine Taste neu zeichnen, sonst ginge er verloren */ }
    if ((f === "tgxfrom" || f === "tgxto") && m && m.draft) { if (v) m.draft[f === "tgxfrom" ? "from" : "to"] = v; this._renderModal(); return true; }
    if (f === "tgxs" && m && m.draft) {
      const d = m.draft, w = t.dataset.k, [dv, rm] = String(d.act.arg || "").split("|");
      if (w === "g") { d.g = v; const A = this._tgxD.actions.filter((x) => x.g === v); if (!A.some((x) => x.k === d.act.k)) { if (A.length === 1) this._tgxAktion(d, A[0].k); else d.act = { k: "", arg: null }; } }
      else if (w === "a") this._tgxAktion(d, v);
      else if (w === "dev") d.act.arg = d.act.k === "lf_here" ? `${v}|${rm || ""}` : v;
      else if (w === "room") d.act.arg = `${dv}|${v}`;
      else d.act.arg = v;
      this._renderModal(); return true;
    }
    if (f === "tgxtts" || f === "tgxplayer" || f === "tgxlight") {
      const c = this._tgxCfgNow(), ok = v === "" || /^[a-z_]+\.[a-z0-9_]+$/.test(v);
      if (!ok) return true;
      c.fb = { ...c.fb, tts: { ...c.fb.tts }, ...(f === "tgxlight" ? { light: v } : {}) };
      if (f === "tgxtts") c.fb.tts.ent = v; if (f === "tgxplayer") c.fb.tts.player = v;
      this._tgxPut(c).then(() => this._renderModal()); return true;
    }
    return false;
  }
  _tgxModal() {
    const m = this._modal, D = this._tgxD, adm = this._admin(), ext = !!this._tgxExt(), dis = adm ? "" : " disabled";
    const K = (x) => this._dsKarte(x), kopf = (g, f, t, u = "", r = "") => this._dsKopf(g, f, t, "", u, r), Z = (t, u, r = "") => this._dsZeile(t, u, r), btn = (act, t, x = "", pri = "") => `<button class="btn2 ${pri}" data-act="${act}" ${x}${dis}>${t}</button>`;
    const sw = (act, k, an, l) => this._dsSw(l, act, k, an).replace("<button", `<button${dis}`), pille = (an, t) => `<span class="dsp1 ${an ? "" : "n"}">${t}</span>`, feld = (x) => `<span class="dss">${x}</span>`;
    const wahl = (k, w, O, l) => feld(`<select data-f="tgxs" data-k="${k}" aria-label="${esc(l)}"${dis}>${O.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(w ?? "") ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`);
    const zeile = (g, f, t, u, r) => `<div class="sxrow stinfo st3r">${this._dsRing(g, f)}<span class="sxt"><b>${t}</b><small>${u}</small></span>${r}</div>`;
    const titel = { tgxneu: "Neuer Tag", tgxha: "Aus Home Assistant übernehmen", tgxedit: "Tag einrichten" }[m.type] || "Tags &amp; Karten", zu = m.type === "tgxmgr" ? "close" : "tgxback";
    if (!D) return this._dsBlatt(titel, K(Z("", "Die Tags werden geladen …")), "close");
    if (m.type === "tgxneu") {
      const n = this._tgxHa ? this._tgxHaNeu().length : -1, weg = (act, g, f, t, u, vor = "", x = "") => `<button class="card stcard dsk tgw ${vor ? "on" : ""}" data-act="${act}" ${x}>${this._dsRing(g, f)}<span class="sxt">${vor ? `<em>${vor}</em>` : ""}<b>${t}</b><small>${u}</small></span><span class="sxg">${ic("chev", 16)}</span></button>`;
      return this._dsBlatt(titel, `${ext ? weg("tgxsticker", "tablet", "#2dd4bf", "Neuen Sticker beschreiben", "Aktion wählen, Handy einmal dranhalten, fertig", "Am einfachsten") : ""}
        ${weg("tgxha", "house", "#60a5fa", "Aus Home Assistant übernehmen", n < 0 ? "Wird geladen …" : n ? `${n} ${n === 1 ? "Tag ist" : "Tags sind"} dort schon bekannt. Ohne Scannen` : "Dort gibt es gerade keinen weiteren Tag", "", n > 0 ? "" : "disabled")}
        ${weg("tgxlearn", "nfc", "#60a5fa", "Karte oder Sticker scannen", "Auch für Leser an der Wand und fertige Karten")}
        ${ext ? "" : `<div class="tgh">${this._gx("tablet", 22)}<span>Noch einfacher geht es am Handy: Öffne diese Seite in der Home-Assistant-App, dann beschreibt sie einen neuen Sticker direkt.</span></div>`}`, zu);
    }
    if (m.type === "tgxha") {
      const L = this._tgxHa ? this._tgxHaNeu() : null;
      return this._dsBlatt(titel, K(kopf("house", "#60a5fa", "In Home Assistant bekannt", "Tag wählen und Aktion festlegen") + (!L ? Z("", "Wird geladen …") : L.length ? L.map((x) => zeile("nfc", "#2dd4bf", esc(x.name || "Ohne Namen"), `${esc(x.id.length > 12 ? x.id.slice(0, 8) + "…" : x.id)} · ${x.ts ? `zuletzt ${esc(this._tgxWhen(x.ts))}` : "noch nie gescannt"}`, btn("tgxnew", "Einrichten", `data-k="${esc(x.id)}" data-n="${esc(x.name.slice(0, 40))}"`, "pri"))).join("") : Z("", "Alle Tags aus Home Assistant sind hier schon eingerichtet."))), zu);
    }
    if (m.type === "tgxedit") {
      const d = m.draft, A = D.actions, cur = A.find((x) => x.k === d.act.k), fb = D.cfg.fb, neu = d.isNew, [dv, rm] = String(d.act.arg || "").split("|"), leer = (O, t) => [["", t], ...O];
      const persons = Object.keys(this._hass.states).filter((e) => e.startsWith("person.")), last = D.last[d.id], ab = (k) => ((D.ab || {})[k] || []).map((x) => [x.id, x.name]);
      const V = ["lf_here", "ww_boost", "mu_done", "li_off", "pres_home", "pres_away", "ev_sun", "sf_tested", "rb_zu", "lf_tank"].map((k) => A.find((x) => x.k === k)).filter((x) => x && !this._tgxNeed(x.k)).slice(0, 5), kacheln = neu && !m.alle && (!d.act.k || V.some((x) => x.k === d.act.k));
      const R = ((this._lf() || {}).rooms || []).map((x) => [x.id, x.name]), LD = this._lfDevs().map((x) => [x.id, x.name]);
      const arg = !cur || !cur.arg ? "" : cur.arg === "days" ? Z("Dauer", "", `<span class="dsst"><button data-act="tgxdays" data-s="-1" aria-label="weniger">${ic("minus", 16)}</button><b>${d.act.arg} ${d.act.arg === 1 ? "Tag" : "Tage"}</b><button data-act="tgxdays" data-s="1" aria-label="mehr">${ic("plus", 16)}</button></span>`)
        : cur.arg === "bin" ? Z("Tonne", "", wahl("arg", d.act.arg, Object.entries(D.bins), "Tonne"))
        : cur.arg === "liscene" ? Z("Szene", (D.liszenen || []).length ? "Aus Modul 18 Licht" : "Noch keine Szene in Modul 18 Licht", (D.liszenen || []).length ? wahl("arg", d.act.arg, D.liszenen.map((x) => [x.id, x.n + (x.room && this._raName && this._raName(x.room) ? `, ${this._raName(x.room)}` : "")]), "Szene") : "")
        : cur.arg === "person" ? Z("Person", d.act.k === "person_home" ? "Gilt höchstens 12 Stunden als „zu Hause“" : "Sind alle unterwegs, wechseln die Räume auf „Abwesend“", wahl("arg", d.act.arg, leer(persons.map((x) => [x, this._tgxPerson(x)]), "Bitte wählen"), "Person"))
        : cur.arg === "det" ? Z("Melder", "Sticker neben den Melder kleben und nach dem Test scannen", wahl("arg", d.act.arg, leer(this._tgxDets().map((e) => [e, this._tgxName(e)]), "Alle Melder"), "Melder"))
        : cur.arg === "lfdev" || cur.arg === "lfroom" ? (LD.length > 1 || !LD.length ? Z("Entfeuchter", LD.length ? "" : "Noch keiner eingerichtet", LD.length ? wahl("dev", dv, leer(LD, "Bitte wählen"), "Entfeuchter") : "") : "") + (cur.arg === "lfroom" ? Z("Raum", R.length ? "Nur Räume mit Luftfeuchte-Sensor. Der Standort gilt danach für heute als bestätigt" : "Kein Raum mit Luftfeuchte-Sensor gefunden", R.length ? wahl("room", rm, leer(R, "Bitte wählen"), "Raum") : "") : "")
        : (() => { const [k, t, u, n] = { abmeter: ["meters", "Zähler", "Beim Scannen kommt eine Mitteilung, ein Tipp öffnet die Eingabe", "Noch kein Zähler"], abcar: ["cars", "Fahrzeug", "Zum Beispiel an der Tankklappe", "Noch kein Fahrzeug"], abitem: ["items", "Vorrat", "Beim Scannen wird sofort 1 abgebucht", "Noch kein Vorrat"] }[cur.arg], O = ab(k); return Z(t, O.length ? u : `${n} in Modul 20 Abrechnungen`, O.length ? wahl("arg", d.act.arg, O, t) : ""); })();
      const need = d.act.k ? this._tgxNeed(d.act.k) : "", g0 = d.g || (cur && cur.g) || "", vorschlag = d.act.k ? this._tgxDesc(d.act).slice(0, 40) : "Zum Beispiel Nachttisch";
      const aktion = K(kopf("bolt", "#facc15", "Was passiert beim Scannen?") + (kacheln
          ? `<div class="tgk">${V.map((x) => `<button class="${d.act.k === x.k ? "on" : ""}" aria-pressed="${d.act.k === x.k}" data-act="tgxa" data-k="${x.k}">${this._gx(this._tgxBild(x.g), 34)}<b>${esc(x.n)}</b></button>`).join("")}<button data-act="tgxalle">${this._gx("modules", 34)}<b>Alle Aktionen</b></button></div>`
          : Z("Bereich", "", wahl("g", g0, leer(Object.entries(D.groups).map(([k, t]) => [k, t.replace(/^Modul \d+ · /, "")]), "Bitte wählen"), "Bereich")) + (g0 ? Z("Aktion", "", wahl("a", d.act.k, leer(A.filter((x) => x.g === g0 && (!/^li_(night|arrive|cozy)$/.test(x.k) || x.k === d.act.k)).map((x) => [x.k, x.n]), "Bitte wählen"), "Aktion")) : ""))
        + arg + (need ? `<div class="tgwarn">${ic("alert", 18)}<span>${esc(need)} Solange passiert beim Scannen nichts.</span></div>` : "") + (cur && adm ? Z("Ausprobieren", "Führt genau das aus, was hier steht", btn("tgxtest", "Testen")) : ""));
      const name = K(kopf("nfc", "#2dd4bf", neu ? (m.weg === "sticker" ? "Neuer Sticker" : "Neuer Tag") : esc(d.name), d.id ? `Kennung ${esc(d.id.length > 22 ? d.id.slice(0, 20) + "…" : d.id)}${last ? ` · zuletzt ${esc(this._tgxWhen(last.ts))}` : ""}` : "") + Z("Name", "", feld(`<input type="text" data-f="tgxname" value="${esc(d.name)}" maxlength="40" placeholder="${esc(vorschlag)}" aria-label="Name"${dis}>`)));
      const mehr = K(kopf("people", "#34d399", "Wer und wann?") + Z("Nur bestimmte Personen", "Erkannt wird, wer mit der Home-Assistant-App scannt. Ein Leser an der Wand führt den Tag dann nicht aus", sw("tgxwer", "", m.wer, "Nur bestimmte Personen"))
          + (m.wer ? `<div class="dsc tfr">${persons.length ? persons.map((x) => `<button class="${d.persons.includes(x) ? "sel" : ""}" aria-pressed="${d.persons.includes(x)}" data-act="tgxwho" data-k="${esc(x)}">${esc(this._tgxPerson(x))}</button>`).join("") : "Keine Personen in Home Assistant."}</div>${persons.length && !d.persons.length ? Z("", "Noch niemand gewählt, deshalb darf gerade jeder.") : ""}` : "")
          + Z("Nur zu bestimmten Zeiten", "Auch über Mitternacht", sw("tgxzeit", "", !!d.from, "Nur zu bestimmten Zeiten")) + (d.from ? Z("Zeit", "", feld(`<input type="time" data-f="tgxfrom" value="${esc(d.from)}" aria-label="von"><input type="time" data-f="tgxto" value="${esc(d.to)}" aria-label="bis">`)) : ""))
        + (() => { const F = [["notify", "Handy-Nachricht", fb.notify.length ? fb.notify.map((x) => this._tfDienst(x)).join(", ") : ""], ["tts", "Ansage", fb.tts.ent && fb.tts.player ? this._wzName(fb.tts.player) : ""], ["blink", "Licht blinkt", fb.light ? this._wzName(fb.light) : ""]], da = F.filter((x) => x[2]);
          return K(kopf("bell", "#fbbf24", "Rückmeldung", da.length ? "" : "Noch nicht eingerichtet. Das geht unter „Tags &amp; Karten“ für alle Tags zusammen") + da.map(([k, t, u]) => Z(t, esc(u), sw("tgxfbt", k, !!d.fb[k], t))).join("")); })();
      const n = this._tgxOffen(), bar = !adm ? "" : m.weg === "sticker" ? `<div class="tgg">${btn("tgxwrite", "Sticker jetzt beschreiben", d.act.k ? "" : "disabled", "pri")}</div><div class="tgh">${this._gx("nfc", 22)}<span>Danach öffnet sich das NFC-Fenster der Home-Assistant-App. Ein schon beschriebener Sticker wird überschrieben.</span></div>`
        : n || neu ? `<div class="stsave on"><span class="stbd"></span><span class="stbt"><b>${neu ? "Neuer Tag" : "Änderungen nicht gespeichert"}</b><small>Erst „Speichern“ übernimmt sie</small></span><button class="btn2" data-act="tgxno">Verwerfen</button><button class="btn2 pri" data-act="tgxsave">Speichern</button></div>` : "";
      const weg = neu || !adm ? "" : m.weg2 ? K(Z("Tag wirklich löschen?", "Der Sticker selbst bleibt beschrieben, tut dann aber nichts mehr", feld(btn("tgxdelno", "Behalten") + btn("tgxdelja", "Löschen", "", "rot")))) : `<div class="tgl">${btn("tgxdel", "Tag löschen", "", "rot")}</div>`;
      return this._dsBlatt(titel, neu ? aktion + name + mehr + weg + bar : name + aktion + mehr + weg + bar, zu);
    }
    /* Übersicht */
    const T = Object.entries(D.cfg.tags), L = D.learn || {}, F = L.found, fb = D.cfg.fb, st = this._hass.states, ids = (p) => Object.keys(st).filter((e) => e.startsWith(p));
    const oben = (g, t, u, b, x = "") => `<section class="card stcard dsk tgn ${x}"><span class="i">${this._gx("nfc", 72)}</span><div><h3>${t}</h3><p>${u}</p>${b}</div></section>`;
    const hero = L.active ? oben("", "Jetzt an einen Leser halten", `Noch ${L.left} Sekunden. Solange läuft keine Aktion.`, btn("tgxstop", "Abbrechen"), "an")
      : F ? oben("", F.known ? "Bekannter Tag erkannt" : "Neuer Tag erkannt", `${esc(F.id.length > 22 ? F.id.slice(0, 20) + "…" : F.id)} · ${esc(F.reader)}`, btn("tgxnew", F.known ? "Bearbeiten" : "Einrichten", `data-k="${esc(F.id)}"`, "pri"))
      : m.leer ? oben("", "Nichts erkannt", "Am iPhone klappt das Scannen nur bei beschriebenen Stickern. Einen leeren musst du zuerst beschreiben.", `<span class="dss">${btn("tgxlearn", "Nochmal")}${btn("tgxneu", "Anderer Weg", "", "pri")}</span>`)
      : oben("", T.length ? `${T.length} ${T.length === 1 ? "Tag" : "Tags"} angelernt` : "Noch kein Tag", "Karte oder Sticker scannen, eine Aktion läuft", btn("tgxneu", "Neuer Tag", "", "pri"));
    const liste = T.map(([id, t]) => { const l = D.last[id], w = this._tgxFehlt(t.act), g = (D.actions.find((x) => x.k === t.act.k) || {}).g;
      return `<div class="tgr"><button class="sxrow st3r" data-act="tgxedit" data-k="${esc(id)}">${this._dsRing(this._tgxBild(g), "#2dd4bf")}<span class="sxt"><b>${esc(t.name)}</b><small>${esc(this._tgxDesc(t.act))}</small><small>${w ? `<span class="tgw2">${esc(w)}</span>` : t.wart ? "Wartet auf den ersten Scan" : l ? `zuletzt ${esc(this._tgxWhen(l.ts))} · ${esc(l.reader)}` : "noch nicht gescannt"}</small></span></button>${t.wart && ext ? btn("tgxagain", "Beschreiben", `data-k="${esc(id)}"`) : ""}${sw("tgxtog", esc(id), t.on, esc(t.name))}</div>`; }).join("");
    const unb = D.unknown.map((u) => `<div class="tgr u">${zeile("nfc", "#94a3b8", "Unbekannter Tag", `${esc(u.id.length > 12 ? u.id.slice(0, 8) + "…" : u.id)} · ${esc(this._tgxWhen(u.ts))} · ${esc(u.reader)}`, feld(btn("tgxforget", "Verwerfen", `data-k="${esc(u.id)}"`) + btn("tgxnew", "Zuordnen", `data-k="${esc(u.id)}"`, "pri")))}</div>`).join("");
    const svc = [...new Set([...Object.keys((this._hass.services || {}).notify || {}).filter((x) => !["notify", "send_message", "reload", "persistent_notification"].includes(x)).sort().map((x) => "notify." + x), ...fb.notify])], da = [fb.notify.length && "Handy", fb.tts.ent && fb.tts.player && "Ansage", fb.light && "Licht"].filter(Boolean);
    const rueck = K(`<button class="sxrow st3r" data-act="tgxfb" aria-expanded="${!!m.fb}"${dis}>${this._dsRing("bell", "#fbbf24")}<span class="sxt"><b>Rückmeldung nach dem Scannen</b><small>${da.length ? `${da.join(", ")} eingerichtet. Pro Tag schaltest du sie ein` : "Handy, Ansage oder blinkendes Licht. Noch nicht eingerichtet"}</small></span><span class="sxg${m.fb ? " auf" : ""}">${ic("chev", 16)}</span></button>` + (!m.fb ? "" : Z("Handy-Nachricht", svc.length ? "Mehrere möglich" : "Kein Benachrichtigungsdienst gefunden") + (svc.length ? `<div class="dsc">${svc.map((x) => `<button class="${fb.notify.includes(x) ? "sel" : ""}" aria-pressed="${fb.notify.includes(x)}" data-act="tgxfbn" data-k="${esc(x)}">${esc(this._tfDienst(x))}</button>`).join("")}</div>` : "")
      + Z("Ansage", "Sprachdienst", `<div class="tmbw">${this._wzSel(ids("tts."), fb.tts.ent, "tgxtts", "", "– keiner –")}</div>`) + Z("", "Lautsprecher", `<div class="tmbw">${this._wzSel(ids("media_player."), fb.tts.player, "tgxplayer", "", "– keiner –")}</div>`)
      + Z("Licht blinkt", "Kurz grün, bei einem Fehler rot", `<div class="tmbw">${this._wzSel(ids("light.").filter((e) => !Array.isArray((st[e].attributes || {}).entity_id)), fb.light, "tgxlight", "", "– keins –")}</div>`)));
    /* Protokoll: gleiche Scans hintereinander zusammengefasst */
    const G = []; (D.log || []).forEach((x) => { const g = G[G.length - 1]; if (g && !m.alle && g.id === x.id && g.res === x.res && g.msg === x.msg) { g.n++; g.ab = x.ts; } else G.push({ ...x, n: 1, ab: x.ts }); });
    const RT = { ok: "Geklappt", fail: "Fehler", unknown: "Nichts getan", deny: "Nicht erlaubt", off: "Aus", time: "Falsche Zeit" }, zeit = (g) => (g.n < 2 ? this._tgxWhen(g.ts) : new Date(g.ab * 1000).toDateString() === new Date(g.ts * 1000).toDateString() ? `${this._tgxWhen(g.ab)} bis ${this._tgxWhen(g.ts).split(" ").pop()}` : `${this._tgxWhen(g.ab)} bis ${this._tgxWhen(g.ts)}`);
    const zeigen = m.alle ? G : G.slice(0, 4), log = !G.length ? "" : K(kopf("schedule", "#60a5fa", "Zuletzt gescannt") + zeigen.map((g) => Z(esc(g.res === "unknown" ? "Unbekannter Tag" : (D.cfg.tags[g.id] || g).name), `${esc(zeit(g))}${g.n > 1 ? ` · ${g.n}-mal` : ""} · ${esc(g.reader)}${g.res === "unknown" ? "" : `<br>${esc(g.msg)}`}`, pille(g.res === "ok", RT[g.res] || ""))).join("")
      + (m.alle || (D.log || []).length > zeigen.length ? Z("", "Die letzten 30 werden aufgehoben", `<button class="btn2" data-act="tgxlog">${m.alle ? "Weniger" : "Alle anzeigen"}</button>`) : ""));
    return this._dsBlatt(titel, hero + (liste || unb ? K(kopf("modules", "#fb923c", "Deine Tags") + liste + unb) : "") + rueck + log + `<div class="tgh">${this._gx("shield", 22)}<span>Karten und Sticker lassen sich kopieren. Darum kann kein Tag einen Alarm entschärfen oder etwas aufschließen.</span></div>`, zu);
  }
