  /* ================= Labs: Seite im Aufbau des Stores =================
     Vier Bereiche: Experimente (Schalter), Module in Erprobung (aus MODS und MV), Beta-Dienste (aus dem Store-Katalog) und was aus früheren Labs wurde (LAB_FERTIG).
     Module und Dienste kommen aus ihren eigenen Listen, damit hier nichts von Hand nachgepflegt werden muss. */
  _labX(x) { return { id: "lab" + x.id, k: x.id, lab: 1, n: x.n, c: "#7c3aed" }; }
  _labModule() { return [...MODS, ...(this._mdState().on.mk === true ? [MOD_MK] : [])].filter((m) => modSt(m) !== "stabil" && !(m.sponsor && !this._spnS().active)); }
  _labDienste() { return this._stoCat().filter((x) => /Beta/.test(x.src)); }
  /* Erprobtes, dessen Schalter in den Einstellungen eines Moduls sitzt: hier nur Stand und Weg dorthin */
  _labExtra() {
    const g = this._gen || {}, B = (this._btD && this._btD.cfg && this._btD.cfg.ki) || null, mx = !!(this._lgMax && this._lgMax());
    return [{ id: "kn", mid: "fh", mod: "Modul 1", n: "Neue Zielberechnung", i: "thermo", art: "Schaltet Geräte", an: !!(g.kern && g.kern.neu), st: g.kern && g.kern.neu ? "Steuert die Heizung" : "Rechnet nur mit",
      d: "Das Wetter wirkt gleitend statt sprunghaft, und Vorheizen rechnet mit dem ganzen Temperatursprung. Du siehst alte und neue Werte je Raum nebeneinander.", ziel: "kn", wo: "Zum Vergleich" },
    { id: "ki", mid: "bt", mod: "Modul 13", n: "Sparpilot mit KI", i: "robot", art: "Schaltet Geräte", max: 1, an: !!(B && B.an && B.an !== "aus"), st: B && B.an === "plant" ? "KI plant" : B && B.an === "vorschlag" ? "KI schlägt vor" : mx ? "Einrichten in Modul 13" : "Nur mit Sponsor Max",
      d: "Eine KI plant den Batteriespeicher mit. Ihr Plan geht durch dieselbe Prüfung wie der eigene, ohne brauchbare Antwort gilt der eigene.", ziel: "ki", wo: "Zu Modul 13" }];
  }
  _labZiel(k) {
    const zu = () => { this._labOpen = false; this._modal = null; this._renderModal(); };
    if (k === "kn") { zu(); this._mdActiveSet("fh"); this._render(); return this._fhxAct("fhxopen", { dataset: { k: "ger" } }); }
    if (k === "ki") k = "bt";
    if (k === "tags") { zu(); return this._act("tgxopen", { dataset: {}, closest: () => null }); }
    const m = MODS.find((x) => x.id === k); if (m && !this._mdList().some((x) => x.id === k)) { this._modal = { type: "labmod", id: k }; return this._renderModal(); }
    zu(); this._act("mdgo", { dataset: { k }, closest: () => null });
  }
  _lab0() { if (!this._labS) this._labS = { c: "all" }; return this._labS; }
  _labSw(akt, k, on, name) { return `<button class="sw ${on ? "on" : ""}" data-act="${akt}" data-k="${esc(k)}" role="switch" aria-checked="${!!on}" aria-label="${esc(name)}" ${this._admin() ? "" : "disabled"}></button>`; }
  /* Karte: oben Bild und Text (öffnet die Infoseite), unten Marken und Schalter */
  _labKarte(o) {
    return `<div class="stoc labx ${o.on ? "an" : ""}"><button class="labxb" data-act="${o.act}" data-k="${esc(o.k)}"><span class="stomb">${o.bild}</span><span class="stocb"><span class="stot">${this._stoIcon({ c: o.c, i: o.i })}<span class="ston"><b>${esc(o.n)}</b><small>${esc(o.sub)}</small></span></span><span class="stod">${esc(o.d)}</span></span></button><div class="labxf"><span class="labtg">${o.tg}</span>${o.rechts}</div></div>`;
  }
  _labPille(t, a = "") { return `<em class="risk ${a}">${esc(t)}</em>`; }
  _labCardEl(x) {
    const on = this._labOn(x.id);
    return this._labKarte({ on, act: "labdet", k: x.id, bild: this._stoBild(this._labX(x)), c: "#7c3aed", i: x.i, n: x.n, sub: `${x.mod} · ${x.mn}`, d: x.d,
      tg: this._labPille(this._labK(x)[0], this._labK(x)[1]) + (x.maxOnly ? this._labPille("Sponsor Max", "mx") : "") + (this._labIsEarly(x) ? this._labPille(`Vorab bis ${this._labEarlyDate(x)}`, "vab") : ""), rechts: this._labSw("labtog", x.id, on, `${x.n} ${on ? "ausschalten" : "einschalten"}`) });
  }
  _labStName(m) { return { beta: "Beta", vorab: "Vorabversion", dev: this.constructor.MS_BSP.includes(m.id) ? "Beispielseite" : "Im Aufbau", stabil: "Stabil" }[modSt(m)] || ""; }
  _labModCard(m) {
    const on = this._stIsOn(m) || (m.id === "mk" && this._mdState().on.mk === true), V = MV[m.id];
    return this._labKarte({ on, act: "labmod", k: m.id, bild: this._stoBild({ id: "labm" + m.id, k: "m_" + m.id, lab: 1, n: m.name, c: "#334155" }), c: this.constructor.MS_COL[m.id] || "#64748b", i: ICONS[m.icon] ? m.icon : "modules", n: m.name, sub: `Modul ${m.n}${V ? ` · Version ${V.v}` : ""}`, d: `${m.tag}.`,
      tg: this._labPille(this._labStName(m), modSt(m) === "beta" ? "g" : ""), rechts: m.id === "mk" ? "" : this._labSw("mdtog", m.id, on, `${m.name} ${on ? "ausschalten" : "einschalten"}`) });
  }
  _labFest(f) {
    const [id, n, wo, ziel] = f;
    return `<button class="stoc klein" data-act="labziel" data-k="${ziel}"><span class="stomb">${this._stoBild({ id: "labf" + id, k: "f_" + id, lab: 1, n, c: "#334155" })}</span><span class="ston"><b>${esc(n)}</b><small>${esc(wo)}</small><span class="stos ok">✓ Fest eingebaut</span></span><i class="stopf">${ic("chev", 18)}</i></button>`;
  }
  _labRender() {
    const sr = this.shadowRoot, mainEl = sr.getElementById("main"), st = this._lab0(), cat = this._labCat(), X = this._labExtra(), M = this._labModule(), D = this._labDienste(), n = this._labCount(), c = st.c;
    if (this._mdState().on.bt && this._btAbo && !this._btD) this._btAbo();
    const T = [["all", "Alles", "flask", cat.length + X.length + M.length + D.length], ["on", "Eingeschaltet", "check", n + X.filter((x) => x.an).length + M.filter((m) => this._stIsOn(m)).length], ["ex", "Experimente", "flask", cat.length + X.length], ["mo", "Module", "puzzle", M.length], ["di", "Dienste", "energy", D.length], ["fe", "Fest eingebaut", "home", LAB_FERTIG.length]];
    if (!T.some((t) => t[0] === c)) st.c = "all";
    const reihen = {}; mainEl.querySelectorAll("[data-reihe]").forEach((r) => { reihen[r.dataset.reihe] = r.scrollLeft; });
    const zeig = (k) => c === "all" || c === k || c === "on", an = c === "on";
    const E1 = cat.filter((x) => !an || this._labOn(x.id)).map((x) => this._labCardEl(x)), E2 = X.filter((x) => !an || x.an).map((x) => this._labKarte({ on: x.an, act: "labziel", k: x.ziel, bild: this._stoBild(this._labX(x)), c: "#7c3aed", i: x.i, n: x.n, sub: `${x.mod} · ${x.st}`, d: x.d, tg: this._labPille(x.art, "g") + (x.max ? this._labPille("Sponsor Max", "mx") : ""), rechts: x.id !== "kn" || this._admin() ? `<button class="btn2 labgeh" data-act="labziel" data-k="${x.ziel}">${esc(x.wo)}</button>` : "" }));
    const Mm = M.filter((m) => !an || this._stIsOn(m)).sort((a, b) => ({ beta: 0, vorab: 0, dev: 1 })[modSt(a)] - ({ beta: 0, vorab: 0, dev: 1 })[modSt(b)] || a.n - b.n), Dd = D.filter((x) => !an || x.on);
    const reg = (k, sy, t, u, L, art = "reihe") => (L.length ? `<section class="storg"><h3 class="stoh"><span>${ic(sy, 18)}${t}</span><small>${u}</small></h3><div class="stog ${c === "all" ? art : art === "kl" ? "kl" : ""}" data-reihe="lab_${k}">${L.join("")}</div></section>` : "");
    const teile = [zeig("ex") ? reg("ex", "flask", "Experimente", "einzeln ein- und ausschalten", [...E1, ...E2]) : "", zeig("mo") ? reg("mo", "puzzle", "Module in Erprobung", "vom Entwurf bis zur Beta", Mm.map((m) => this._labModCard(m))) : "", zeig("di") ? reg("di", "energy", "Dienste in Erprobung", "aus dem Store", Dd.map((x) => this._stoCard(x))) : "",
      c === "all" || c === "fe" ? reg("fe", "home", "Aus den Labs ins Haus", "heute fest eingebaut", LAB_FERTIG.filter((f) => f[0] !== "ef" || this._spnS().active).map((f) => this._labFest(f)), "kl") : ""].join("");
    const seite = `
      <div class="bar${this._narrow ? " nar" : ""}">${this._narrow ? `<button class="ib0" data-act="menu" aria-label="Menü">${ic("menu", 24)}</button>` : ""}
        <div class="brand"><img class="blogo" src="${ICON_URL}" alt="" draggable="false"><div><em class="pn">${esc(PRODUCT)}</em><b>Labs</b><span><em class="tag">Was gerade in Erprobung ist</em>${this._verTag()}</span></div></div>
        <button class="pillbtn" data-act="labset" aria-label="Labs anzeigen">${ic("sliders", 16)}<span class="bl">Anzeige</span></button>
        <button class="pillbtn" data-act="laboff" ${n ? "" : "disabled"}>${ic("close", 16)}<span class="bl">Alle Labs aus</span></button>
        <button class="pillbtn pri" data-act="labback">${ic("check", 16)}<span class="bl">Fertig</span></button></div>
      <div class="wrap"><div class="sxw stow">
        <div class="stofe labfe"><span class="stofb">${this._stoBild({ id: "labkopf", k: "kopf", lab: 1, n: "Labs", c: "#7c3aed" })}</span><span class="stofx"><em>Ausprobieren</em><b>Hier wächst, was bald fest eingebaut ist</b><span>Von der kleinen Zusatzkarte bis zum Modul im Aufbau. Bei jedem Experiment steht, ob es nur anzeigt oder Geräte schaltet.</span></span></div>
        <div class="stoch" data-reihe="labchips">${T.map(([k, t, sy, z]) => `<button class="${st.c === k ? "on" : ""}" data-act="labc" data-k="${k}" aria-pressed="${st.c === k}">${ic(sy, 16)}${t}<small>${z}</small></button>`).join("")}</div>
        ${teile || `<div class="card empty">${ic("flask", 30)}<div style="margin-top:8px">Noch nichts eingeschaltet.</div></div>`}
        ${this._labTease()}
        <div class="mut sm" style="margin:10px 4px 0">Eine Funktion kann sich ändern, fest eingebaut werden oder wieder entfallen. „Alle Labs aus“ betrifft nur die Schalter unter „Experimente“, keine Module. Die Bilder sind gezeichnete Beispiele mit erfundenen Werten. Ideen und Fehler gern über den Support. Stand: ${LAB_STAND}.</div></div></div>`;
    if (this._labAlt === seite && mainEl.querySelector(".labfe")) return;
    this._labAlt = seite; mainEl.innerHTML = seite;
    if (Object.values(reihen).some(Boolean)) requestAnimationFrame(() => mainEl.querySelectorAll("[data-reihe]").forEach((r) => { if (reihen[r.dataset.reihe]) r.scrollLeft = reihen[r.dataset.reihe]; }));
  }
  /* Infoseite eines Moduls in Erprobung: Stufe, was sie bedeutet, was zuletzt dazukam */
  _labModModal(id) {
    const m = [...MODS, MOD_MK].find((x) => x.id === id); if (!m) return `<div class="ov" data-act="close"></div>`;
    const V = MV[id] || { v: "–", log: [] }, s = modSt(m), S = MV_STG.find((x) => x[0] === s) || MV_STG[0], on = this._stIsOn(m), bsp = this.constructor.MS_BSP.includes(id), adm = this._admin(), i = MV_STG.indexOf(S);
    return `<div class="ov" data-act="close"></div><div class="sheet wide stosh" role="dialog" aria-modal="true" aria-label="${esc(m.name)}">
      <div class="stohd">${this._stoIcon({ c: this.constructor.MS_COL[id] || "#64748b", i: ICONS[m.icon] ? m.icon : "modules" }, 34).replace('class="stoi"', 'class="stoi big"')}<div><b>${esc(m.name)}</b><small>Modul ${m.n} · Version ${esc(V.v)}</small><div class="stoact">${on ? `<button class="btn2 pri" data-act="labziel" data-k="${id}">Öffnen</button>` : adm && id !== "mk" ? `<button class="btn2 pri" data-act="mdtog" data-k="${id}">Einschalten</button>` : ""}${on ? `<span class="stos ok">● Eingeschaltet</span>` : ""}</div></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="stogal eins"><span>${this._stoBild({ id: "labm" + id, k: "m_" + id, lab: 1, n: m.name, c: "#334155" })}</span></div><div class="mut sm stogt">Gezeichnetes Beispiel</div>
      <div class="labweg" role="img" aria-label="Stufe ${esc(this._labStName(m))}, ${i + 1} von 4">${["Im Aufbau", "Beta", "Vorab", "Stabil"].map((t, n) => `<span class="${n < i ? "war" : n === i ? "ist" : ""}"><i></i>${t}</span>`).join("")}</div>
      <div class="lsec">${ic("info", 15)}Was das heißt</div><ul class="stoul">${bsp ? `<li>Das Modul zeigt Entwürfe zum Durchklicken. Es schaltet nichts.</li>` : `<li>${esc(s === "dev" ? "Teile funktionieren schon, vieles fehlt noch." : S[2])}</li>`}<li>${esc(S[3])}</li><li>${esc(S[4])}</li></ul>
      ${V.log.some((l) => l[3] !== "Start der Zählung") ? `<div class="lsec">${ic("clock", 15)}Zuletzt dazugekommen</div><ul class="stoul">${V.log.filter((l) => l[3] !== "Start der Zählung").slice(0, 3).map((l) => `<li>${esc(l[3])} <span class="mut sm">(Version ${esc(l[0])})</span></li>`).join("")}</ul>` : ""}
      <div class="foot2" style="margin-top:12px">${on && adm && id !== "mk" ? `<button class="btn2" data-act="mdtog" data-k="${id}">Ausschalten</button>` : ""}<button class="btn2" data-act="close">Schließen</button></div></div>`;
  }
