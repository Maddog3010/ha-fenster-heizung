  /* ================= next2 · Modul 1: Geräte-Blatt für Luftentfeuchter und Elektroheizer =================
     Beide Menüs haben denselben Aufbau: Kopf mit Raumbild · Stand mit Skala · Bedienleiste · höchstens zwei Karten, wenn etwas
     ansteht · Woche · sechs Einstellungen mit ihrem Stand. Jede Einstellung öffnet nur ihr Thema (_gbThema), erst „Speichern“
     übernimmt sie. Der Tablet-Modus zeigt denselben Stand ohne Kopf und Einstellungen (_lfBox1, _htrBox).
     Aktionen beginnen mit „gbx“. Regelung: entfeuchter.py, heater.py, heizer.py. */
  static GB_LF = [["ziel", "drop", "Zielfeuchte"], ["strom", "sun", "Strom"], ["nacht", "moon", "Nacht"], ["ort", "pin", "Standort"], ["msg", "bell", "Meldungen"], ["geraet", "plug", "Gerät"]];
  static GB_EH = [["ziel", "thermo", "Heizen bis"], ["strom", "sun", "Strom"], ["zeit", "clock", "Zeitfenster"], ["thermo", "radiator", "Thermostat"], ["raum", "home", "Raum"], ["geraet", "plug", "Gerät"]];
  _gbUhr(ts) { return new Date(ts * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); }
  _gbBild(r, ruhig) { const foto = ((this._cfg.layout || {}).photos || {})[r.id]; return foto || (r.ms ? "/fenster_heizung_static/img/raum/keller.webp?v=1" : this._n2FhBild(r, ruhig)); }
  _gbKopf(r, sym, name, sub, chip, col) {
    return `<div class="sh"><div class="fhrb0 gbk" style="background-image:url('${esc(this._gbBild(r))}');--c:${col}"><span class="gbsy">${sym}</span><div class="gbn"><b>${esc(name)}</b><small>${esc(sub)}</small></div><span class="fhch"><i></i>${esc(chip)}</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>`;
  }
  /* Zahl und Einheit bleiben in einer Zeile */
  _gbNb(t) { return String(t).replace(/(\d) (?=(%|°C|kWh?|W|l|h|€|Min\.|Uhr)(?![\wäöü]))/g, "$1\u00a0"); }
  _gbStand(wert, titel, satz) { return `<div class="gbst"><b>${this._gbNb(wert)}</b><div><strong>${this._gbNb(titel)}</strong><small>${this._gbNb(satz)}</small></div></div>`; }
  _gbLeiste(akt, act, attr, L, lbl) {
    return `<div class="gbs" role="group" aria-label="${esc(lbl)}">${L.map(([k, i, t]) => `<button class="${akt === k ? "on" : ""}" aria-pressed="${akt === k}" data-act="${act}" ${attr} data-k="${k}">${ic(i, 17)}<span>${t}</span></button>`).join("")}</div>`;
  }
  _gbKarte(c, i, t, s, knopf = "") { return `<div class="gbc ${c}">${ic(i, 20)}<div><b>${t}</b>${s ? `<small>${s}</small>` : ""}</div>${knopf ? `<span>${knopf}</span>` : ""}</div>`; }
  _gbWoche(werte, act, titel, satz, c, lbl) {
    const mx = Math.max(...werte, 0.001), T = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"], h = new Date().getDay();
    return `<button class="gbw ${c}" data-act="${act[0]}" ${act[1]} aria-label="${esc(lbl)}"><span><b>${titel}</b><small>${this._gbNb(satz)}</small></span><em aria-hidden="true">${werte.map((v, i) => `<i class="${i === 6 ? "h" : ""}"><u style="height:${Math.max(3, Math.round(v / mx * 34))}px"></u>${T[(h + 1 + i) % 7]}</i>`).join("")}</em>${ic("chev", 16)}</button>`;
  }
  _gbThemen(L, act, attr, stand) {
    return `<div class="gbt">${L.map(([k, i, t]) => `<button data-act="${act}" ${attr} data-k="${k}">${ic(i, 19)}<span><b>${t}</b><small>${this._gbNb(stand[k] || "")}</small></span>${ic("chev", 15)}</button>`).join("")}</div>`;
  }
  /* Kopf eines Themas oder einer Auswahl: Zurück, Titel, Schließen */
  _gbThKopf(t, s) { return `<div class="sh gbth"><button class="ibtn" data-act="gbxzur" aria-label="Zurück">${ic("back", 20)}</button><div><b>${esc(t)}</b><span>${esc(s)}</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>`; }
  _gbBlatt(kopf, inhalt, fuss, lbl) { return `<div class="ov" data-act="close"></div><div class="sheet gb" role="dialog" aria-modal="true" aria-label="${esc(lbl)}">${kopf}<div class="gbi">${inhalt}</div><div class="foot2">${fuss}</div></div>`; }
  _gbWahl(L, akt) { return `<div class="gbwa" role="radiogroup">${L.map(([k, t, s]) => `<button role="radio" aria-checked="${akt === k}" class="${akt === k ? "on" : ""}" data-act="gbxwahl" data-k="${k}"><i></i><span><b>${t}</b><small>${s}</small></span></button>`).join("")}</div>`; }
  _gbKosten(w, min) { const p = this._rate("price"), kwh = w * min / 60000; return !(w > 0) ? "" : `höchstens ${num(kwh, 2)} kWh${p > 0 ? `, ${num(kwh * p / 100, 2)} €` : ""}`; }

  /* ---------- Luftentfeuchter ---------- */
  /* Schwellen, wie die Regelung sie gerade anwendet (Abwesenheit und Nacht verschieben sie nach oben) */
  _gbLfSkala(d) {
    const L = d.S.live || {}, n = (v) => Number(v) || 0, hi = Math.max(L.away ? n(d.hi_away) : n(d.hi), L.night ? n(d.hi_night) : 0), v = hi - n(d.hi), lo = n(d.lo) + v, po = !!d.pv_only;
    const frueh = po ? n(d.boost_hi) + v : d.boost && d.boost !== "off" && !L.night ? n(d.boost_hi) + v : null;
    const immer = po ? (n(d.pv_safe) ? Math.max(n(d.pv_safe), L.away || L.night ? hi : 0) : null) : hi;
    return { lo, frueh: frueh != null && immer != null && frueh >= immer ? null : frueh, immer, wie: po || d.boost === "pv" ? "mit Sonne" : d.boost === "cheap" ? "bei günstigem Strom" : "mit Sonne oder günstigem Strom" };
  }
  _gbFeuchte(d) {
    const L = d.S.live || {}, s = this._gbLfSkala(d), top = s.immer != null ? s.immer : s.frueh != null ? s.frueh : s.lo, h = L.hum;
    const a = Math.max(0, Math.min(s.lo - 12, h != null ? h - 5 : 100)), b = Math.min(100, Math.max(top + 10, h != null ? h + 5 : 0)), p = (x) => Math.max(0, Math.min(100, (x - a) / (b - a) * 100));
    const S = [["r", a, s.lo], ["m", s.lo, s.frueh != null ? s.frueh : s.immer != null ? s.immer : b], ...(s.frueh != null ? [["s", s.frueh, s.immer != null ? s.immer : b]] : []), ...(s.immer != null ? [["w", s.immer, b]] : [])];
    return `<div class="gbf" role="img" aria-label="${esc(`Feuchte ${h != null ? num(h, 0) + " %" : "unbekannt"}, aus bei ${num(s.lo, 0)} %${s.frueh != null ? `, ab ${num(s.frueh, 0)} % ${s.wie}` : ""}${s.immer != null ? `, ab ${num(s.immer, 0)} % immer` : ""}`)}">${h != null ? `<em style="left:${p(h).toFixed(1)}%"><b>jetzt</b></em>` : ""}<div>${S.map(([c, x, y]) => `<i class="${c}" style="flex:${Math.max(0.01, y - x).toFixed(2)}"></i>`).join("")}</div>
      <p><span class="r">aus bei <b>${num(s.lo, 0)} %</b></span>${s.frueh != null ? `<span class="s">ab <b>${num(s.frueh, 0)} %</b> ${s.wie}</span>` : ""}${s.immer != null ? `<span class="w">ab <b>${num(s.immer, 0)} %</b> immer</span>` : ""}</p></div>`;
  }
  _gbLfText(d) {
    const L = d.S.live || {}, s = this._gbLfSkala(d), lo = `${num(s.lo, 0)} %`, why = (L.why || []).map((x) => String(x)), rest = why.slice(1).join(" "), [k, t] = this._lfState(L);
    const col = { run: "var(--sw-fuell-info,var(--sw-info))", warn: "var(--sw-fuell-warnung,var(--sw-warnung))", wait: "var(--sw-fuell-sonne,var(--sw-sonne))" }[k] || "var(--sw-leiser)", chip = L.running && L.since ? `Läuft ${this._lfSince(L.since)}` : t ? t[0].toUpperCase() + t.slice(1) : "–";
    let a, b = why.join(" ");
    if (L.code === "jetzt" && L.jetzt) { a = L.jetzt.ziel ? `Trocknet bis ${num(d.lo, 0)} %` : `Trocknet bis ${this._gbUhr(L.jetzt.bis)} Uhr`; b = `Von Hand gestartet${L.jetzt.ziel ? `, höchstens bis ${this._gbUhr(L.jetzt.bis)} Uhr` : ""}. Danach gilt wieder Automatik. ${rest}`; }
    else if (L.running && d.kind !== "watch") a = `Trocknet bis ${lo}`;
    else if (L.code === "day_off") { a = "Bleibt bis Mitternacht aus"; b = "Morgen regelt er wieder von selbst."; }
    else if (L.code === "full") { a = "Tank ist voll"; b = "Läuft weiter, sobald der Tank leer ist."; }
    else if (L.code === "window") { a = "Fenster offen"; b = "Lüften hilft gerade mehr. Danach geht es von selbst weiter."; }
    else if (L.code === "ok") { a = "Luft ist trocken genug"; b = `${s.frueh != null ? `${s.wie[0].toUpperCase() + s.wie.slice(1)} läuft er ab ${num(s.frueh, 0)} % an${s.immer != null ? `, sonst ab ${num(s.immer, 0)} %` : ""}.` : s.immer != null ? `Ab ${num(s.immer, 0)} % läuft er an.` : ""} ${rest}`; }
    else a = { target: "Ziel erreicht", wait_pv: "Wartet auf Sonne", no_pv: "Kein Sonnenstrom übrig", vent: "Lüften reicht", night: "Nachts aus", no_loc: "Standort fehlt", pause: "Wartet auf den Standort", unavail: "Nicht erreichbar", no_hum: "Luftfeuchte fehlt" }[L.code] || (L.on ? "Eingeschaltet" : "Aus");
    return { a, b: b.trim(), chip, col };
  }
  _gbLfKarten(d) {
    const S = d.S, L = S.live || {}, A = S.ask || {}, id = `data-d="${esc(d.id)}"`, K = [], m = (k) => (L.msgs || []).find((x) => x[0] === k);
    if (L.full) K.push(this._gbKarte("w", "drop", "Tank ausleeren", d.cap_l && !d.tank ? "Danach beginnt die Schätzung neu" : "Danach läuft er von selbst weiter", `<button class="btn2 pri" data-act="lfxtank" ${id}>Tank ist geleert</button>`));
    if (A.phase === "open" || A.phase === "missed" || !S.loc) K.push(this._gbKarte("s", "pin", S.loc ? "Steht er heute noch hier?" : "Wo steht er?", S.loc ? esc(this._lfRoomName(S.loc)) : "Ohne Standort bleibt er aus", `${S.loc ? `<button class="btn2 pri" data-act="lfxconf" ${id} data-k="${esc(S.loc)}">Ja, steht hier</button>` : ""}<button class="btn2 ${S.loc ? "" : "pri"}" data-act="lfxloc" ${id}>${S.loc ? "Woanders" : "Raum wählen"}</button>`));
    if (L.hint) K.push(this._gbKarte("w", "alert", "Eingeschaltet, läuft aber nicht", esc(L.hint)));
    if (m("high")) K.push(this._gbKarte("w", "drop", "Es wird nicht trockener", `${esc(m("high")[1])}. Tür zu? Filter frei?`));
    if (m("filter")) K.push(this._gbKarte("w", "windy", "Filter reinigen", `${num(L.filter_h, 0)} Betriebsstunden`, `<button class="btn2 pri" data-act="lfxfilt" ${id}>Ist gereinigt</button>`));
    if (L.code === "window" && (L.open || []).length) K.push(this._gbKarte("w", "windowOpen", "Fenster schließen", esc(L.open.join(", "))));
    if (L.code === "day_off") K.push(this._gbKarte("i", "info", "Auch der Schimmelschutz ruht", "„Automatik“ schaltet ihn sofort wieder frei"));
    return K.slice(0, 2).join("");
  }
  _gbLfWoche(d) {
    const H = (d.S.hist || []).slice(0, 7).map((x) => Number(x.min) || 0), W = (d.S.stats || {}).week || {}, L = d.S.live || {}, h = (m) => `${hmin(m)}`;
    while (H.length < 7) H.push(0); H[0] = Math.max(H[0], Number(L.today_min) || 0);
    const t = `7 Tage: ${h(W.min || 0)} · ${num(W.kwh, 1)} kWh${d.lph ? ` · ${num(W.lit, 1)} l Wasser` : ""}`;
    return this._gbWoche(H.reverse(), ["lfxstat", `data-d="${esc(d.id)}"`], L.today_min >= 1 ? `Heute ${h(L.today_min)} gelaufen` : "Heute noch nicht gelaufen", t, "b", `Statistik öffnen. ${t}`);
  }
  _gbLfInhalt(d, r) {
    const L = d.S.live || {}, T = this._gbLfText(d), akt = L.code === "day_off" ? "off" : L.jetzt ? "jetzt" : "auto";
    return `${this._gbStand(L.hum != null ? `${num(L.hum, 0)} %` : "–", esc(T.a), esc(T.b))}${this._gbFeuchte(d)}
      ${d.kind === "watch" ? "" : this._gbLeiste(akt, "gbxlf", `data-d="${esc(d.id)}" data-id="${esc(r ? r.id : d.S.loc || "")}"`, [["auto", "refresh", "Automatik"], ["jetzt", "play", "Jetzt trocknen"], ["off", "moon", "Heute aus"]], "Betrieb")}
      ${this._gbLfKarten(d)}${this._gbLfWoche(d)}`;
  }
  _gbLfStand(d) {
    const A = d.S.ask || {}, n = Object.values(d.msg || {}).filter((x) => x !== false).length, s = (v) => num(v, 0);
    return { ziel: d.pv_only ? `ein ab ${s(d.boost_hi)} %, aus bei ${s(d.lo)} %` : `ein über ${s(d.hi)} %, aus bei ${s(d.lo)} %`, strom: d.pv_only ? "nur mit Sonne" : { pv: "früher mit Sonne", cheap: "früher bei günstigem Strom", both: "früher mit Sonne, günstig" }[d.boost] || "nach Feuchte",
      nacht: d.night ? `${d.n_from} bis ${d.n_to}${d.n_mode === "off" ? " aus" : `, ab ${s(d.hi_night)} %`}` : "wie am Tag", ort: `${esc(this._lfRoomName(d.S.loc) || "fehlt")}${A.conf ? ", heute bestätigt" : (d.ask || {}).on !== false && (d.ask || {}).time ? `, Abfrage ${d.ask.time}` : ""}`,
      msg: n ? `${n} von 5 an` : "aus", geraet: d.kind === "plug" ? "Schaltsteckdose" : d.kind === "watch" ? "nur beobachten" : "eigene Entität" };
  }
  _gbLfSheet(d, r) {
    const L = d.S.live || {}, T = this._gbLfText(d), lvl = L.fill != null ? Math.min(100, Math.round(L.fill * 100)) : L.full ? 100 : 30;
    if (this._modal.th === "jetzt") return this._gbJetzt(d.name, `aus bei ${num(d.lo, 0)} %`, [["60", "1 Stunde", this._gbKosten(d.power && L.running ? L.power : d.watt, 60)], ["120", "2 Stunden", this._gbKosten(d.power && L.running ? L.power : d.watt, 120)], ["ziel", `Bis ${num(d.lo, 0)} %`, "höchstens 4 Stunden"]], "Jetzt trocknen", "Stoppt bei vollem Tank und offenem Fenster. Danach gilt wieder Automatik.");
    return this._gbBlatt(this._gbKopf(r, this._gx("dehumid", 84, { lvl, on: !!(L.running || (L.on && !L.has_pw)) }), d.name, r.name, T.chip, T.col),
      `${this._gbLfInhalt(d, r)}${this._admin() ? this._gbThemen(this.constructor.GB_LF, "gbxlfth", `data-d="${esc(d.id)}"`, this._gbLfStand(d)) : ""}`, `<button class="btn2 pri" data-act="close">Fertig</button>`, d.name);
  }
  /* „Wo steht er heute?“: Räume mit Bild, Antippen wählt, der Knopf bestätigt */
  _gbOrt(d) {
    const M = this._modal, R = (this._lf() || {}).rooms || [], S = d.S || {}, wahl = M.w || S.loc || "", w = R.find((x) => x.id === wahl), al = [...this._collect(true), ...this._msList()];
    const bild = (id) => { const r = al.find((x) => x.id === id); return r ? this._gbBild(r, true) : "/fenster_heizung_static/img/raum/raum.webp?v=1"; };
    const gestern = (S.ask || {}).yest_name, body = R.length ? `<div class="gbr">${R.map((r) => `<button class="${wahl === r.id ? "on" : ""}" aria-pressed="${wahl === r.id}" data-act="gbxort" data-k="${esc(r.id)}"><i style="background-image:url('${esc(bild(r.id))}')"></i><b>${esc(r.name)}</b><small>${r.hum != null ? `${num(r.hum, 0)} %` : "ohne Messwert"}${r.ms ? " · Messraum" : ""}${S.loc === r.id ? " · zuletzt" : ""}</small></button>`).join("")}</div>`
      : `<div class="mut sm">Kein Raum mit Luftfeuchte-Sensor gefunden. Wähle in den Raumeinstellungen einen Luftfeuchte-Sensor oder lege einen Messraum an.</div>`;
    return this._gbBlatt(this._gbThKopf("Wo steht er heute?", `${d.name}${gestern ? ` · gestern: ${gestern}` : ""}`), body, `<button class="btn2" data-act="gbxzur">Zurück</button><button class="btn2 pri" data-act="gbxortok" data-d="${esc(d.id)}" ${w ? "" : "disabled"}>${w ? `Bestätigen: ${esc(w.name)}` : "Raum wählen"}</button>`, "Wo steht er heute?");
  }

  /* ---------- Elektroheizer ---------- */
  _gbStufen(h) {
    const st = stepsOf(h), p = this._pv(), fest = h.auto === "off", nr = (i) => `Stufe ${i + 1} · `; let av = this._pvNow();
    if (av != null) av = Math.max(0, av - this._htrRooms().filter((x) => x.htr !== h && (x.htr.prio || 9) < (h.prio || 9)).reduce((a, x) => a + (Number(x.htr.watt_now) || 0), 0));
    const zeig = h.modus !== "frost" && av != null, th = st.map((w) => w + p.reserve), an = htrOn(h) ? h.stufe : 0;
    return { av, zeig, html: `<div class="gbsf" style="--n:${Math.min(st.length, 4)}">${st.map((w, i) => { const a = i ? th[i - 1] : 0, f = fest ? av / th[th.length - 1] : (av - a) / (th[i] - a); return `<div class="${an === i + 1 ? "on" : ""}"><u><i style="width:${zeig ? Math.max(0, Math.min(100, Math.round(f * 100))) : an > i ? 100 : 0}%"></i></u><b>${st.length > 1 ? nr(i) : ""}${wfmt(w)}</b>${h.modus === "frost" ? "" : `<small>ab ${wfmt(fest ? th[th.length - 1] : th[i])} Überschuss</small>`}</div>`; }).join("")}</div>` };
  }
  _gbEhText(r, F) {
    const h = r.htr, fr = h.frost || {}, t = this._gbEhTemp(r), zl = h.modus === "frost" && fr.ziel != null ? fr.ziel : h.ziel, z = `${num(zl, 1)} °C`, p = this._pv(), st = stepsOf(h), ab = h.auto === "off" ? st[st.length - 1] : st[0], jz = h.jetzt;
    const hk = h.thermo_aktiv ? " Der Heizkörper ist so lange aus." : "", o = "var(--sw-fuell-warnung,var(--sw-warnung))", g = "var(--sw-fuell-sonne,var(--sw-sonne))", D = { pv: o, jetzt: o, frost: o, fenster: o, wartet: g, soc: g };
    const X = { pv: [`Heizt bis ${z}`, `${F.zeig ? `${wfmt(F.av)} Überschuss.` : "Mit PV-Überschuss."}${hk}`, st.length > 1 ? `Stufe ${h.stufe} von ${st.length}` : "Heizt mit Sonne"],
      jetzt: jz ? [jz.ziel ? `Heizt bis ${z}` : `Heizt bis ${this._gbUhr(jz.bis)} Uhr`, `Von Hand gestartet, auch mit Netzstrom${jz.ziel ? `, höchstens bis ${this._gbUhr(jz.bis)} Uhr` : ""}.`, "Heizt jetzt"] : ["Heizt", "", "Heizt jetzt"],
      frost: [`Heizt bei Frost bis ${num(fr.ziel, 1)} °C`, "Mit Netzstrom, weil der Raum allein nicht warm genug wird.", "Heizt bei Frost"],
      wartet: [t != null && zl - t >= 0.05 ? `Noch ${num(zl - t, 1)}° bis zum Ziel` : `Ziel ${z}`, h.modus === "frost" ? "Wartet auf den nächsten Messwert." : p.sensor ? `Startet ab ${wfmt(ab + p.reserve)} Überschuss, gerade ${wfmt(F.av || 0)}.${h.thermo_aus ? " Bis dahin heizt der Heizkörper." : ""}` : "Für PV-Überschuss fehlt der Netz-Sensor unter Haus › Energiequellen.", h.modus === "frost" ? "Wartet" : "Wartet auf Sonne"],
      warm: ["Raum ist warm genug", `Das Ziel von ${z} ist erreicht.`, "Warm genug"], fenster: ["Heizt nicht", "Ein Fenster ist offen oder war es gerade. Danach geht es von selbst weiter.", "Fenster offen"],
      zeit: ["Außerhalb des Zeitfensters", "Er heizt erst wieder in der erlaubten Zeit.", "Zeitfenster"], soc: ["Die Batterie lädt zuerst", `Er startet erst ab ${num(p.soc_min, 0)} % Ladestand.`, "Batterie zuerst"],
      aus: [h.pause_bis ? `Pause bis ${this._gbUhr(h.pause_bis)} Uhr` : "Der Heizkörper heizt allein", h.pause_bis ? "Dann geht die Automatik von selbst wieder an." : "Der Heizer bleibt eingerichtet.", "Pause"] };
    const x = X[h.status] || [this._htrLab(h), t != null ? `Raum ${num(t, 1)} °C, Ziel ${z}.` : "", (HTR[h.status] || HTR.aus)[0]];
    return { a: x[0], b: x[1], chip: x[2], col: D[h.status] || "var(--sw-leiser)", t };
  }
  _gbEhTemp(r) { const f = (r.htr || {}).frost, t = this._ehRoomTemp(r).cur; return t != null ? t : f && f.raum != null ? f.raum : null; }
  _gbEhKarten(r) {
    const h = r.htr, K = [], id = `data-id="${esc(r.id)}"`, fr = h.frost;
    if (h.status === "aus" || this._ehPaused(r)) K.push(this._gbKarte("i", "pause", h.pause_bis ? `Pause bis ${this._gbUhr(h.pause_bis)} Uhr` : "Pause bis auf Weiteres", h.pause_bis ? "" : "Er bleibt aus, bis du „Automatik“ antippst", `<button class="btn2" data-act="gbxeh" ${id} data-k="${h.pause_bis ? "pause" : "morgen"}">${h.pause_bis ? "Bis auf Weiteres" : "Nur bis morgen früh"}</button>`));
    if (h.status === "fenster") K.push(this._gbKarte("w", "windowOpen", "Fenster schließen", "Solange eins offen ist, heizt er nicht"));
    if (h.status === "frost_ok" && this._admin()) K.push(this._gbKarte("w", "alert", "Sicherheitsabfrage fehlt", "Ohne sie heizt er bei Frost nicht", `<button class="btn2 pri" data-act="gbxehth" ${id} data-k="strom">Öffnen</button>`));
    if (fr && htrFrost(h)) K.push(this._gbKarte("i", "thermo", fr.aussen != null ? `Draußen ${num(fr.aussen, 1)} °C` : "Draußen unbekannt", `Bei Frost ab ${num(fr.grenze, 1)} °C, bis ${num(fr.ziel, 1)} °C im Raum · heute ${num(Number(h.heute_kosten) || 0, 2)} € Netzstrom`));
    return K.slice(0, 2).join("");
  }
  _gbEhWoche(r) {
    const h = r.htr, V = h.verlauf || {}, W = []; let pv = Number(h.heute_pv_kwh) || 0;
    for (let i = 6; i >= 1; i--) { const v = V[this._isoDay(-i)] || [0, 0]; W.push(Number(v[0]) || 0); pv += Number(v[1]) || 0; } W.push(Number(h.heute_kwh) || 0);
    const s = W.reduce((a, x) => a + x, 0), t = `7 Tage: ${num(s, 1)} kWh${s >= 0.05 ? ` · ${Math.min(100, Math.round(pv / s * 100))} % Sonne` : ""}`;
    return this._gbWoche(W, ["hrep", `data-id="${esc(r.id)}"`], h.heute_min >= 1 ? `Heute ${num(h.heute_kwh, 1)} kWh in ${hmin(h.heute_min)}` : "Heute noch nicht gelaufen", t, "s", `Bericht öffnen. ${t}`);
  }
  _gbEhInhalt(r) {
    const h = r.htr, F = this._gbStufen(h), T = this._gbEhText(r, F), akt = this._ehPaused(r) ? "pause" : h.jetzt ? "jetzt" : "auto";
    return `${this._gbStand(T.t != null ? `${num(T.t, 1)}°` : "–", esc(T.a), esc(T.b))}${F.html}
      ${this._gbLeiste(akt, "gbxeh", `data-id="${esc(r.id)}"`, [["auto", "refresh", "Automatik"], ["jetzt", "play", "Jetzt heizen"], ["pause", "pause", "Pause"]], "Betrieb")}${this._gbEhKarten(r)}${this._gbEhWoche(r)}`;
  }
  _gbEhStand(r) {
    const h = r.htr, e = this._ehOf(r.id) || {}, fr = htrFrost(h) ? h.frost || {} : null, st = stepsOf(h), z = (x) => String(x || "").slice(0, 5);
    return { ziel: h.modus === "frost" && fr ? `${num(fr.ziel, 1)} °C bei Frost` : `${num(h.ziel, 1)} °C${h.ziel_plan ? " laut Heizplan" : ""}`, strom: { frost: "nur bei Frost", both: "mit Sonne und bei Frost" }[h.modus] || "nur mit Sonne", zeit: e.from && e.to ? `${z(e.from)} bis ${z(e.to)}` : "den ganzen Tag",
      thermo: h.modus === "frost" || !h.thermo_aus ? "läuft weiter" : "aus, solange er heizt", raum: esc(r.name), geraet: `${st.length > 1 ? `${st.length} Stufen, bis ` : ""}${wfmt(Math.max(...st))}` };
  }
  _gbEhSheet(r) {
    const h = r.htr; if (!h) return "";
    const name = this._ehName(r), st = stepsOf(h), on = htrOn(h), T = this._gbEhText(r, this._gbStufen(h)), w = Math.max(...st);
    if (this._modal.th === "jetzt") return this._gbJetzt(name, `${r.name} · mit ${wfmt(w)}`, [["30", "30 Minuten", this._gbKosten(w, 30)], ["60", "1 Stunde", this._gbKosten(w, 60)], ["ziel", `Bis ${num(h.modus === "frost" && h.frost ? h.frost.ziel : h.ziel, 1)} °C`, "höchstens 2 Stunden"]], "Jetzt heizen", "Stoppt am Ziel, bei offenem Fenster und bei Abwesenheit. Danach gilt wieder Automatik. Halte den Platz um den Heizer frei.");
    return this._gbBlatt(this._gbKopf(r, this._gx("heater", 84, { stage: on ? Math.min(3, h.stufe || 2) : 0, on }), name, r.name, T.chip, T.col),
      `${this._gbEhInhalt(r)}${this._admin() ? this._gbThemen(this.constructor.GB_EH, "gbxehth", `data-id="${esc(r.id)}"`, this._gbEhStand(r)) : ""}`, `<button class="btn2 pri" data-act="close">Fertig</button>`, name);
  }
  /* „Jetzt trocknen“ und „Jetzt heizen“: Laufzeit wählen, dann starten */
  _gbJetzt(name, sub, L, titel, satz) {
    const M = this._modal, w = M.w || L[0][0];
    return this._gbBlatt(this._gbThKopf(titel, `${name} · ${sub}`), `${this._gbWahl(L, w)}<div class="gbno">${ic("info", 16)}<span>Läuft auch ohne Sonne, mit Netzstrom. ${satz}</span></div>${M.err ? `<div class="gbox">${esc(M.err)}</div>` : ""}`,
      `<button class="btn2" data-act="gbxzur">Zurück</button><button class="btn2 pri" data-act="gbxlos" data-k="${w}" ${M.busy ? "disabled" : ""}>${M.busy ? "Startet …" : "Starten"}</button>`, titel);
  }
  /* Ein Thema des Heizers; row, step, seg und tin kommen aus dem Assistenten (_ehModal) */
  _gbEhThema(M, d, room, W, row, step, seg, tin) {
    const pvm = d.mode !== "frost", fr = d.mode !== "pv", k = M.thema, t = (this.constructor.GB_EH.find((x) => x[0] === k) || ["", "", ""])[2], sw = (key, l, h) => row(l, h, `<button class="sw ${d[key] ? "on" : ""}" role="switch" aria-checked="${!!d[key]}" data-act="gbxsw" data-k="${key}" aria-label="${l}"></button>`);
    const p = room && room.id ? this._cfg.plans[room.id] : null, plan = !!(p && p.entries && p.entries.length && p.enabled); let h = "", ok = !!d.name.trim() && W.length > 0 && !d.from === !d.to;
    if (k === "ziel") h = (pvm ? sw("plan", "Wie der Heizplan", plan ? "Das Ziel folgt dem Heizplan des Raums, bei Abwesenheit der Absenkung" : "Der Raum hat gerade keinen aktiven Heizplan. Bis dahin gilt der feste Wert") + row(d.plan ? "Ohne Heizplan" : "Raumtemperatur", "Ist sie erreicht, schaltet er ab", step("target", "°C", 0.5, 10, 30, 1)) : "") + (fr ? row("Bei Frost", "Start ab 0,5 °C darunter", step("frost_target", "°C", 0.5, 10, 25, 1)) : "");
    else if (k === "strom") { ok = ok && !(fr && room && !room.rtEid);
      h = row("Wann soll er heizen?", this._pv().sensor ? "„Frost“ heizt auch mit Netzstrom zu, wenn der Raum zu kalt bleibt" : "Ohne Netz-Sensor bleibt „Sonne“ ohne Wirkung", seg("mode", [["pv", "Sonne"], ["frost", "Frost"], ["both", "Beides"]])) + row("Reihenfolge", "1 wird zuerst versorgt, wenn es nicht für alle Heizer reicht", step("prio", "", 1, 1, 9)) + (fr ? this._ehFrostRows(d, room, W, row, step, tin) : ""); }
    else if (k === "zeit") h = pvm ? row("Erlaubt ab", d.from || d.to ? "" : "Leer: den ganzen Tag", tin("from", "Erlaubt ab")) + row("Erlaubt bis", "", tin("to", "Erlaubt bis")) + (d.from || d.to ? `<button class="lnk" data-act="ehxnotime">Zeitfenster entfernen</button>` : "") + `<div class="gbno">${ic("info", 16)}<span>${fr ? "Gilt für den Betrieb mit Sonne. Die Zeiten für Frost stehen unter „Strom“." : "„Jetzt heizen“ geht auch außerhalb."}</span></div>` : row("Bei Frost ab", "", tin("frost_from", "Frost erlaubt ab")) + row("Bei Frost bis", "Gleiche Zeiten: den ganzen Tag", tin("frost_to", "Frost erlaubt bis"));
    else if (k === "thermo") h = (pvm ? row("Solange er heizt", "Danach regelt der Heizkörper wieder wie vorher", seg("thermo", [["off", "Ausschalten"], ["on", "Weiterlaufen"]])) : "") + `<div class="gbno">${ic("info", 16)}<span>Bei Frost und bei „Jetzt heizen“ bleibt der Heizkörper immer an.</span></div>`;
    else h = `<label class="gbl">Name<input class="otxt" type="text" maxlength="40" data-f="ehxname" value="${esc(d.name)}"></label><div class="gbst3">${W.map((w, i) => `<div><small>${W.length > 1 ? `Stufe ${i + 1}` : "Leistung"}</small><b>${wfmt(w)}</b></div>`).join("")}</div>
      ${d.more ? `<div class="lfkind">${this.constructor.EH_TPL.map(([x, l, w]) => `<button class="${d.tpl === x ? "sel" : ""}" data-act="ehxtpl" data-k="${x}"><b>${l}</b><span>${w.map((y) => num(y, 0)).join(" · ")} W</span></button>`).join("")}<button class="${d.tpl === "own" ? "sel" : ""}" data-act="ehxtpl" data-k="own"><b>Eigene Werte</b><span>laut Typenschild</span></button></div>${d.tpl === "own" ? `<input class="otxt" type="text" inputmode="numeric" data-f="ehxtxt" value="${esc(d.txt)}" placeholder="z. B. 800, 1200, 1800" aria-label="Leistungsstufen in Watt">` : ""}` : `<button class="btn2" data-act="ehxmore">${ic("bolt", 16)} Leistung ändern</button>`}
      ${pvm && W.length > 1 && d.entity.startsWith("climate.") ? row("Stufe wählen", "Automatisch: mehr Überschuss, höhere Stufe", seg("auto", [["on", "Automatisch"], ["off", "Höchste"]])) : ""}
      <button class="gbde" data-act="ehxdel" data-id="${esc(d.room)}">${ic("trash", 19)}<span><b>Heizer entfernen</b><small>30 Tage im Papierkorb, mit Statistik</small></span></button>`;
    return this._gbBlatt(this._gbThKopf(t, d.name), `${h}${M.err ? `<div class="gbox">${esc(M.err)}</div>` : ""}`, `<button class="btn2" data-act="gbxzur">Zurück</button><button class="btn2 pri" data-act="ehxsave" ${ok && !M.busy ? "" : "disabled"}>${M.busy ? "Speichert …" : "Speichern"}</button>`, t);
  }

  /* ---------- Aktionen ---------- */
  async _gbEhCmd(room, cmd, arg, ok) {
    let e = this._ehOf(room); if (!e) { await this._ehLoad(); e = this._ehOf(room); } if (!e) { this._toast("Heizer wird noch geladen"); return "laden"; }
    try { this._ehD = await this._hass.callWS({ type: "fenster_heizung/heizer_cmd", hid: e.id, cmd, arg }); if (ok) this._toast(ok); return ""; }
    catch (x) { return String((x && x.message) || "Nicht möglich").replace(/^Elektroheizer: /, ""); }
  }
  async _gbxAct(a, b) {
    const M = this._modal, k = b.dataset.k || "", did = b.dataset.d || "", id = b.dataset.id || "", auf = (m) => { this._pkId = null; this._modal = m; this._renderModal(); const s = this.shadowRoot.querySelector("#modal .sheet"); if (s) s.scrollTop = 0; };
    if (a === "gbxzur") { if (M && M.th) auf(M.zur || { ...M, th: "", w: "", err: "" }); else auf((M && M.zur) || null); return; }
    if (a === "gbxwahl" || a === "gbxort") { if (M) { M.w = k; M.err = ""; this._renderModal(); } return; }
    if (a === "gbxsw") { if (M && M.d) { M.d[k] = !M.d[k]; this._renderModal(); } return; }
    if (a === "gbxlf") {
      const d = this._lfDev(did), L = d ? d.S.live || {} : {};
      if (k === "jetzt") { auf({ type: "lfrk", id, d: did, th: "jetzt", w: "60", zur: M ? { ...M } : null }); return; }
      if (k === "off" && L.code !== "day_off") this._lfCmd("off_today", "", did);
      if (k === "auto") { if (L.code === "day_off") this._lfCmd("on_today", "", did); else if (L.jetzt) this._lfCmd("jetzt_aus", "", did); }
      return;
    }
    if (a === "gbxeh") {
      if (k === "jetzt") { auf({ type: "rkhtr", id, th: "jetzt", w: "30", zur: M ? { ...M } : null }); this._ehLoad(); return; }
      const err = await this._gbEhCmd(id, k === "auto" ? "auto" : "pause", k === "morgen" ? "morgen" : "", { auto: "Automatik ist an", pause: "Pause, bis du wieder einschaltest", morgen: "Pause bis morgen früh, 06:00 Uhr" }[k]);
      if (err && err !== "laden") this._toast(err); this._renderModal(); return;
    }
    if (a === "gbxlos") {
      if (!M || M.busy) return; M.busy = true; M.err = ""; this._renderModal(); let err = "";
      if (M.type === "lfrk") { try { const r = await this._hass.callWS({ type: "fenster_heizung/lf_cmd", cmd: "jetzt", arg: k, dev: M.d }); this._lfD = { ...r, ts: Date.now() }; } catch (x) { err = String((x && x.message) || "Nicht möglich"); } }
      else err = await this._gbEhCmd(M.id, "jetzt", k, "");
      M.busy = false; if (this._modal !== M) return;
      if (err) { M.err = err; this._renderModal(); return; }
      auf(M.zur || { ...M, th: "", w: "" }); this._render(); this._toast(M.type === "lfrk" ? "Entfeuchter startet" : "Heizer startet"); return;
    }
    if (a === "gbxortok") { const w = (M && M.w) || ((this._lfDev(did) || { S: {} }).S.loc); if (!w) return; if (this._lfPick) delete this._lfPick[did]; const z = M && M.zur; auf(z ? (z.type === "lfrk" ? { ...z, id: w } : z) : null); this._lfCmd("loc", w, did).then((r) => { if (r) this._toast(`Standort für heute bestätigt: ${this._lfRoomName(w)}`); }); return; }
    if (a === "gbxlfth") { const z = { ...M }; this._lfSetOpen(did); this._modal.thema = true; this._modal.tab = k; this._modal.zur = z; this._renderModal(); return; }
    if (a === "gbxehth") {
      if (k === "raum") { this._modal = { type: "ehmove", id, to: "", target: 21, back: { ...M }, busy: false, err: "" }; this._renderModal(); this._ehLoad(); return; }
      const z = { ...M }; if (!this._ehOf(id)) await this._ehLoad(); this._ehEditOpen(id);
      if (this._modal && this._modal.type === "ehwiz") { this._modal.thema = k; this._modal.back = z; this._modal.zur = z; this._modal.d.more = false; this._renderModal(); }
    }
  }
