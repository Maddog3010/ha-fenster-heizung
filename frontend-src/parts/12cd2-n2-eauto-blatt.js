  /* ================= next2: Modul 8 Einstellungen =================
     Der eine Ort für alles, was Modul 8 einstellt: eine flache Liste, jede Zeile nennt den Stand, Antippen öffnet nur dieses Thema (B.seite).
     Vom Zahnrad der Seite und aus Einstellungen › Module kommt dasselbe Blatt. Gespeichert wird alles zusammen, und nur, was geändert wurde. */
  static EA_START = [["pv", "Sonne"], ["minpv", "Sonne + Netz"], ["now", "Voll"], ["off", "Nicht laden"]];
  static EA_TAGE = [["all", "täglich"], ["wk", "Montag bis Freitag"], ["we", "am Wochenende"]];
  static EA_WOLKEN = { ruhig: [5, 10], normal: [1, 3], schnell: [0, 1] };
  static EA_FELD = {
    soc: ["Ladestand", /^sensor\./, (u) => u === "%", /soc|batter|ladestand|akku|charge/i], odo: ["Kilometerstand", /^sensor\./, (u) => /^(km|mi)$/.test(u), /odo|kilometer|mileage|stand/i], range: ["Reichweite", /^sensor\./, (u) => /^(km|mi)$/.test(u), /reichweite|range/i],
    person: ["Wer fährt das Auto meistens?", /^person\./, null, /./], cal: ["Kalender für die Abfahrt", /^calendar\./, null, /./], ph: ["Strom je Phase", /^sensor\./, (u) => /^(m?A|k?W)$/.test(u), /l[123]|phase/i],
    dim: ["Signal „gedimmt“", /^(binary_sensor|input_boolean|switch|sensor)\./, null, /14a|steuer|dimm|netzbetreiber|limit|eeb|rundsteuer/i],
    plug: ["Ladekabel", /^(binary_sensor|sensor|switch)\./, null, /plug|stecker|kabel|cable|connect/i], charging: ["Lädt gerade", /^(binary_sensor|sensor|switch)\./, null, /charg|lädt|laden/i], power: ["Ladeleistung", /^sensor\./, (u) => /^k?W$/.test(u), /power|leistung|wallbox|charg/i],
  };
  _eaAuf(seite = "", v = "") {
    if (!this._admin()) return;
    if (!(this._wbD && this._wbD.snap && this._wbD.snap.cfg)) { this._wbLoad(true); this._toast("Modul 8 wird noch geladen, bitte gleich nochmal versuchen"); return; }
    const k = (x) => JSON.parse(JSON.stringify(x)), c = this._wb(), e = this._evState().ent, B = (this._eaB = { seite, v, f: k(c), alt: k(c), e: k(e), altE: k(e) });
    if (seite === "v" && !v) this._eaFahrzeugNeu(B); else if (seite === "v" && !this._eaV()) { B.seite = ""; B.v = ""; }
    if (this._stOpen) { this._modal = { type: "evset" }; this._renderModal(); } else this._eaNeu();
  }
  _eaV() { const B = this._eaB; return B && B.f.vehicles.find((x) => x.id === B.v); }
  _eaFahrzeugNeu(B) {
    const F = B.f, n = F.vehicles.length, id = "v" + Date.now().toString(36);
    F.vehicles.push({ id, name: n ? `Auto ${n + 1}` : "Mein Auto", ids: [], mode: "pv", plug: "pv", limit: 80, cap: F.cap || 60, body: "kompakt", color: "blue", brand: "", model: "", person: "", kmYear: 0, kmFrom: 1, ent: { soc: "", odo: "", range: "" },
      dep: { on: false, soc: 80, time: "07:00", days: "all", cal: "", calKw: "", calLead: 30, calSoc: 90, calDur: 0 } });
    if (!n) F.defVeh = id; B.v = id; B.seite = "v"; B.neu = id;
  }
  _eaNeu() {
    const B = this._eaB, r = this.shadowRoot; if (!B) return;
    let b = r.querySelector("sw-blatt.n2eab");
    if (!b) {
      b = document.createElement("sw-blatt"); b.className = "n2eab n2rab2"; b.breite = 600; this._msOrt(b, "evset");
      b.addEventListener("sw-schliessen", () => { this._eaB = null; });
      b.addEventListener("change", (e) => { const t = e.target; if (t.dataset && t.dataset.ea && this._eaB) this._eaFeld(t.dataset.ea, t.value, t.dataset.eat); });
      b.addEventListener("input", (e) => { const t = e.target, W = this._eaB && this._eaB.wahl; if (t.dataset && t.dataset.eaq !== undefined && W) { W.q = t.value; const l = b.querySelector(".btql"); if (l) l.innerHTML = this._eaTreffer(); } });
    }
    this._msOrt(b, "evset");
    let titel, html;
    if (B.wahl) {
      titel = B.wahl.t;
      html = `<input class="n2saq btqi" type="search" data-eaq value="${esc(B.wahl.q)}" placeholder="Name oder Entität suchen …" aria-label="Name oder Entität suchen" autocomplete="off"><div class="btql">${this._eaTreffer()}</div><div slot="fuss" class="n2pef"><div class="n2pekn"><button class="n2pek" data-act="n2eaz">Zurück</button></div></div>`;
    } else { titel = this._eaTitel(B); html = this._eaForm(B); }
    b.titel = b.seite && !B.seite && !B.wahl ? "" : titel; if (b._html !== html) { b.innerHTML = html; b._html = html; } if (!b.offen) b.offen = true;
  }
  _eaZu() { const b = this.shadowRoot.querySelector("sw-blatt.n2eab"); this._eaB = null; if (b) b.offen = false; this._msBlattZu("evset"); }
  _eaTitel(B) { const v = this._eaV(); return { v: v && v.name, aus: "Name und Aussehen", gast: "Gast", laden: "Laden", akku: "Hausakku", preis: "Strompreis", schutz: "Schutz", box: "Wallbox", log: "Wallbox-Protokoll", meld: "Meldungen" }[B.seite] || "Elektroauto und Wallbox einstellen"; }
  _eaForm(B) {
    const S = { v: "_eaFAuto", aus: "_eaFAussehen", gast: "_eaFGast", laden: "_eaFLaden", akku: "_eaFAkku", preis: "_eaFPreis", schutz: "_eaFSchutz", box: "_eaFBox", log: "_eaFLog", meld: "_eaFMeld" }[B.seite], f = B.f;
    const zu = B.seite === "log" ? `<button class="bez" data-act="n2eas" data-k="box">‹ Wallbox</button>` : B.seite === "aus" ? `<button class="bez" data-act="n2eas" data-k="v">‹ ${esc((this._eaV() || {}).name || "Zurück")}</button>` : `<button class="bez" data-act="n2eas" data-k="">‹ Alle Einstellungen</button>`;
    return `${S ? `${zu}${this[S](f, B)}` : this._eaFListe(f, B)}${B.fehler ? this._btFInfo(esc(B.fehler), "rot") : ""}
      <div slot="fuss" class="n2pef"><div class="n2pekn"><button class="n2pek" data-act="n2eazu">Abbrechen</button><button class="n2pek h" data-act="n2easave" ${B.laeuft ? "disabled" : ""}>Speichern</button></div></div>`;
  }
  /* Bausteine: Auswahl, Zahl, Text, Knöpfe nebeneinander, „Ändern“ für Sensoren */
  _eaSel(p, L, cur, l, zahl) { return `<select data-ea="${p}" ${zahl ? 'data-eat="n"' : ""} aria-label="${l}">${L.map(([v, t]) => `<option value="${esc(String(v))}" ${String(v) === String(cur) ? "selected" : ""}>${t}</option>`).join("")}</select>`; }
  _eaZahl(p, L, cur, u, l, vor = []) { const W = [...new Set([...L, ...(typeof cur === "number" && !vor.some((x) => x[0] === cur) ? [cur] : [])])].sort((a, b) => a - b).map((v) => [v, `${num(v, v % 1 ? 1 : 0)} ${u}`]); return this._eaSel(p, [...vor, ...W], cur, l, true); }
  _eaText(p, v, l, u = "", x = "") { return `<label class="btzz"><input type="text" data-ea="${p}" ${u ? 'inputmode="decimal" data-eat="z"' : ""} value="${esc(v)}" aria-label="${l}" ${x}>${u ? ` ${u}` : ""}</label>`; }
  _eaTasten(p, L, cur, l) { return `<span class="rasg pnst" role="group" aria-label="${l}">${L.map(([v, t]) => `<button class="${v === cur ? "on" : ""}" aria-pressed="${v === cur}" data-act="n2eaw" data-k="${p}|${v}">${t}</button>`).join("")}</span>`; }
  _eaSw(p, an, l) { return this._btFSw("n2easw", p, an, l); }
  _eaSensor(sym, t, p, eid, feld, leer) {
    const s = eid && this._hass.states[eid], u = s && s.attributes.unit_of_measurement, z = s && !isNaN(parseFloat(s.state)) ? `${num(parseFloat(s.state), parseFloat(s.state) % 1 && Math.abs(s.state) < 1000 ? 1 : 0)}${u ? ` ${esc(u)}` : ""}` : s ? esc(this._hass.formatEntityState ? this._hass.formatEntityState(s) : s.state) : "";
    return this._btFZ(sym, t, eid ? (s ? `${esc(this._wzName(eid))}, ${z}` : `${esc(eid)} gibt es nicht mehr`) : leer, `<button class="lnk" data-act="n2eap" data-k="${p}|${feld}" aria-label="${esc(t)} ${eid ? "ändern" : "wählen"}">${eid ? "Ändern" : "Wählen"}</button>`);
  }
  _eaTreffer() {
    const S = this._hass.states, W = this._eaB.wahl, [, dom, einheit, nah] = this.constructor.EA_FELD[W.feld], norm = (t) => String(t).toLowerCase(), q = norm(W.q).split(/\s+/).filter(Boolean), cur = this._eaHol(W.p);
    const A = Object.keys(S).filter((e) => dom.test(e) && (!einheit || einheit(String(S[e].attributes.unit_of_measurement || "")))).map((e) => ({ e, n: this._wzName(e) })).sort((a, b) => a.n.localeCompare(b.n, "de")), V = A.filter((x) => nah.test(`${x.n} ${x.e}`));
    const L = q.length ? A.filter((x) => { const t = norm(`${x.n} ${x.e}`); return q.every((w) => t.includes(w)); }) : V.length ? V : A;
    const z = (e, n, u, r) => `<button class="raz" data-act="n2eapw" data-k="${esc(e)}" aria-pressed="${e === cur}"><span><b>${esc(n)}</b><small>${esc(u)}</small></span><em>${esc(r)}</em></button>`;
    return `${q.length ? "" : `<h4>${V.length ? "Vorschläge" : "Alle"}</h4>`}${L.slice(0, 40).map((x) => z(x.e, x.n, x.e, `${S[x.e].state}${S[x.e].attributes.unit_of_measurement ? " " + S[x.e].attributes.unit_of_measurement : ""}`)).join("") || `<div class="n2leer">Nichts gefunden.</div>`}${L.length > 40 ? `<div class="n2leer">${L.length - 40} weitere. Genauer suchen.</div>` : ""}${cur ? z("", "Nicht mehr verwenden", "Auswahl entfernen", "") : ""}`;
  }
  _eaName(k, kurz) { const t = (this.constructor.EA_START.find((x) => x[0] === k) || ["", "wie zuletzt"])[1]; return kurz && k === "off" ? "Lädt nicht von selbst" : kurz ? `Startet mit ${t}` : t; }

  _eaFListe(f, B) {
    const s = this._wbSnap(), da = this._wbOn(), N = f.notify, rfid = da && !this._wbNoCard(f), sm = f.smoke !== false && this._stIsOn(MODS.find((x) => x.id === "sf"));
    const z = (k, sym, t, u) => `<button class="be${sym.startsWith("<") ? " eaau" : ""}" data-act="n2eas" data-k="${k}"><i aria-hidden="true">${sym.startsWith("<") ? sym : this._gx(sym, 28) || ic("bell", 24)}</i><span><b>${t}</b>${u ? `<small>${u.replace(/(\d) (%|ct|kW|A)/g, "$1&nbsp;$2")}</small>` : ""}</span><em aria-hidden="true">›</em></button>`;
    const auto = f.vehicles.map((v) => z(`v:${v.id}`, this._evThumb(v, 84), esc(v.name), `${this._eaName(v.plug, true)}, ${v.dep.on ? `fertig bis ${esc(v.dep.time)} mit ${v.dep.soc} %` : v.dep.cal ? "fertig nach Kalender" : `bis ${v.limit} %`}`)).join("");
    const akku = f.carFirst && !f.batOn ? "Auto zuerst" : f.carFirst ? `Erst bis ${f.batSoc} %, dann das Auto` : f.batOn ? `Akku zuerst, Auto ab ${f.batSoc} %` : "Akku zuerst", meld = [N.start || N.goal, N.plan, N.off || N.cmd !== false, N.long].filter(Boolean).length;
    const preis = [f.priceOn && `Günstig bis ${f.priceMax} ct`, f.priceLock && `gesperrt über ${f.priceLockMax} ct`].filter(Boolean).join(", ").replace(/^g/, "G") || "Spielt keine Rolle";
    return `<div class="beg">${auto}${rfid ? z("gast", "people", "Gast", `${this._eaName(f.guest.plug === "last" ? f.guest.mode : f.guest.plug, true)}, höchstens bis ${f.guest.limit} %`) : ""}${f.vehicles.length < 6 ? z("neu", "car", "Auto hinzufügen", f.vehicles.length ? "" : "Damit Ladelimit und Abfahrt gelten") : ""}</div>
      <div class="beg">${da ? `${z("laden", "bolt", "Laden", `${f.minA} bis ${f.maxA} A, ${f.ph === "auto" ? "Phasen automatisch" : f.ph === "1" ? "1 Phase" : "3 Phasen"}, ab ${num(f.startW / 1000, 1)} kW Sonne`)}${z("akku", "battery", "Hausakku", akku)}${z("preis", "price", "Strompreis", preis)}
        ${z("schutz", "shield", "Schutz", `${f.guard.on ? `Hausanschluss ${f.guard.maxA} A` : "Hausanschluss ungeschützt"}${sm ? ", Rauchalarm stoppt" : ""}${f.dim.on ? ", § 14a an" : ""}`)}` : ""}
        ${z("box", "wallbox", "Wallbox", da ? `${esc(this._wbName())}, ${s.ok ? "verbunden" : "nicht erreichbar"}` : "Noch nicht verbunden")}
        ${da ? z("meld", "bell", "Meldungen", !meld ? "Aus" : `${meld} von 4 ${N.to.length ? `an ${N.to.map((n) => this._btFName(n)).join(", ")}` : ", noch kein Handy gewählt"}`.replace(" ,", ",")) : ""}</div>
      ${da ? `<div class="beg">${this._btFZ("wallbox", "Laderegelung", f.enabled ? "Strom & Wärme startet, stoppt und stellt den Ladestrom".replace("&", "&amp;") : "Aus: Die Wallbox lädt nach ihren eigenen Einstellungen", this._eaSw("enabled", f.enabled, "Laderegelung"))}${f.enabled && !B.alt.enabled ? `<p class="bet">Nach dem Speichern steuert Strom &amp; Wärme deine Wallbox. Stellst du sie in ihrer App von Hand um, pausiert die Regelung 30 Minuten.</p>` : ""}</div>` : ""}`;
  }
  _eaFAuto(f, B) {
    const v = this._eaV(); if (!v) return this._eaFListe(f, B);
    const D = v.dep, s = this._wbSnap(), E = v.ent, est = (s.est || {})[v.id], soc = (s.socs || {})[v.id], rfid = this._wbOn() && !this._wbNoCard(f), karten = (s.info && s.info.cards) || [], kein = !E.soc && !est;
    const pct = (a, b) => Array.from({ length: (b - a) / 5 + 1 }, (_, i) => a + i * 5), wer = (n) => (f.vehicles.find((x) => x.id !== v.id && x.ids.includes(n)) || {}).name;
    const et = v.id === (this._evVeh() || {}).id ? s.eta : null, startU = { pv: "Lädt nur mit Überschuss", minpv: "Lädt immer etwas, mit Sonne mehr", now: "Lädt sofort mit voller Leistung", off: "Wartet, bis du etwas wählst" }[v.plug] || "Der zuletzt gewählte Modus bleibt";
    const depU = v.plug === "off" ? "Gilt erst, wenn du einen Modus wählst" : v.plug === "now" ? "Bei „Voll“ lädt es sowieso sofort" : v.plug === "minpv" ? "Reicht es nicht, lädt es zum Schluss schneller" : "Der Rest kommt in den günstigsten Stunden";
    const kart = rfid ? `<h4 class="beu">Karten</h4><div class="beg"><p class="bet o">${karten.length ? "Daran erkennt die Wallbox das Auto. Eine Karte gehört immer nur zu einem Auto." : "Die Wallbox kennt noch keine Karten. Lege sie in der App der Wallbox an."}</p>${karten.length ? `<div class="btmw" role="group" aria-label="Karten">${karten.map((k) => `<button class="${v.ids.includes(k.i) ? "on" : ""}" aria-pressed="${v.ids.includes(k.i)}" data-act="n2eak" data-k="${k.i}">${esc(k.n || `Karte ${k.i}`)}${wer(k.i) ? ` (${esc(wer(k.i))})` : ""}</button>`).join("")}</div>` : ""}</div>` : "";
    return `<div class="kz eakopf"><i aria-hidden="true">${this._evThumb(v, 124)}</i><span><b>${esc(v.name)}</b><small>${[soc != null ? `${E.soc ? "" : "etwa "}${num(soc, 0)} %` : "Ladestand unbekannt", E.range && this._evNum(E.range) != null ? `${num(this._evNum(E.range), 0)} km Reichweite` : ""].filter(Boolean).join(", ")}</small></span></div>
      <h4 class="beu">Laden</h4><div class="beg">${this._btFZ("sun", "Startet mit", `${startU}. Gilt bei jedem Anstecken`, this._eaSel("v.plug", [...(v.plug === "last" ? [["last", "Wie zuletzt"]] : []), ...this.constructor.EA_START], v.plug, "Startet mit"))}${this._btFZ("battery", "Ladelimit", "Mehr lädt es nie", this._eaZahl("v.limit", pct(50, 100), v.limit, "%", "Ladelimit"))}</div>
      <h4 class="beu">Abfahrt</h4><div class="beg">${this._btFZ("schedule", "Rechtzeitig fertig", depU, this._eaSw("v.dep.on", D.on, "Rechtzeitig fertig"))}
        ${D.on ? `${this._btFZ("hourglass", "Fertig bis", "", `<span class="tin">${this._tIn(esc(D.time), false, "Fertig bis")}<input type="hidden" data-ea="v.dep.time" value="${esc(D.time)}"></span>`)}${this._btFZ("schedule", "An welchen Tagen?", "", this._eaSel("v.dep.days", this.constructor.EA_TAGE, D.days, "Tage"))}${this._btFZ("target", "Geladen auf", "", this._eaZahl("v.dep.soc", pct(20, 100), D.soc, "%", "Geladen auf"))}` : ""}
        ${this._eaSensor("roadmap", "Abfahrt aus einem Kalender", "v.dep.cal", D.cal, "cal", "Freiwillig. Ist ein Termin früher, gilt er")}
        ${D.cal ? `${this._btFZ("pencil", "Nur Termine mit", "Wort im Titel, leer: alle Termine", this._eaText("v.dep.calKw", D.calKw || "", "Wort im Titel", "", 'maxlength="30" placeholder="Auto"'))}${this._btFZ("hourglass", "Losfahren", "Vor dem Beginn des Termins", this._eaZahl("v.dep.calLead", [0, 15, 30, 45, 60, 90, 120], D.calLead, "Min.", "Losfahren vor dem Termin"))}${this._btFZ("target", "Dafür geladen auf", "", this._eaZahl("v.dep.calSoc", pct(20, 100), D.calSoc, "%", "Ladestand für Termine"))}${this._btFZ("schedule", "Termine ab", "Kürzere zählen nicht", this._eaSel("v.dep.calDur", [[0, "jeder Dauer"], ...[1, 2, 4, 8].map((h) => [h, `${h} Std.`])], D.calDur, "Mindestdauer", true))}` : ""}</div>
      ${(D.on || D.cal) && kein ? this._btFInfo("Ohne Ladestand geht das nicht. Wähle unten einen Sensor oder gib den Ladestand einmal ein.", "warn") : ""}
      <h4 class="beu">Auto</h4><div class="beg">${this._eaSensor("battery", "Ladestand", "v.ent.soc", E.soc, "soc", "Nötig für Ladelimit und Abfahrt")}
        ${!E.soc && B.neu !== v.id ? this._btFZ("battery", "Ohne Sensor: selbst eingeben", est ? `Geschätzt ${num(est.soc, 0)} %${est.stale ? ", seit dem Abstecken unsicher" : ""}` : "Beim Laden zählt Modul 8 dann weiter", `<span class="btzz"><input type="text" inputmode="decimal" data-f="wbvest" placeholder="${est ? num(est.soc, 0) : "40"}" aria-label="Ladestand in Prozent"> %<button class="lnk" data-act="wbvestok" data-v="${v.id}">Setzen</button></span>`) : ""}
        ${this._btFZ("battery", "Akkugröße", "Nutzbare Größe, steht in den Daten des Autos", this._eaText("v.cap", v.cap ? num(v.cap, v.cap % 1 ? 1 : 0) : "", "Akkugröße in Kilowattstunden", "kWh"))}${et ? this._btFZ("bolt", "Kommt im Auto an", et.gelernt ? "Gelernt aus deinen Ladungen, der Rest geht beim Laden verloren" : "Üblicher Wert, wird ab zwei größeren Ladungen gelernt", `<b class="btv">${num(et.v * 100, 0)} %</b>`) : ""}${this._eaSensor("car", "Kilometerstand", "v.ent.odo", E.odo, "odo", "Für Verbrauch und Kosten je 100 km")}${this._eaSensor("roadmap", "Reichweite", "v.ent.range", E.range, "range", "Freiwillig")}</div>${kart}
      <h4 class="beu">Mehr</h4><div class="beg"><button class="be" data-act="n2eas" data-k="aus"><i aria-hidden="true">${this._gx("palette", 28) || ic("pencil", 24)}</i><span><b>Name und Aussehen</b><small>${esc([v.brand, v.model].filter(Boolean).join(" ") || v.name)}, ${EV_BODIES[v.body] || ""}, ${((EV_COLORS[v.color] || [""])[0]).toLowerCase()}</small></span><em aria-hidden="true">›</em></button>
        ${this._eaSensor("people", "Wer fährt es meistens?", "v.person", v.person, "person", "Dann zeigt Modul 8, wenn es unterwegs ist")}${this._btFZ("trophy", "Kilometer im Jahr", "Zum Beispiel beim Leasing. Leer: keine Grenze", this._eaText("v.kmYear", v.kmYear ? num(v.kmYear, 0) : "", "Kilometer im Jahr", "km"))}
        ${v.kmYear ? this._btFZ("schedule", "Das Jahr beginnt im", "", this._eaSel("v.kmFrom", ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"].map((t, i) => [i + 1, t]), v.kmFrom || 1, "Beginn des Jahres", true)) : ""}</div>
      ${B.weg ? `<div class="n2peh warn" role="alert"><b aria-hidden="true">i</b><span>${esc(v.name)} entfernen? Bisherige Ladungen bleiben in der Auswertung.<br><button class="lnk" data-act="n2eaweg" data-k="ja">Entfernen</button> <button class="lnk" data-act="n2eaweg" data-k="">Behalten</button></span></div>` : `<button class="lnk eaweg" data-act="n2eaweg" data-k="frage">Auto entfernen</button>`}`;
  }
  _eaFAussehen(f) {
    const v = this._eaV(); if (!v) return "";
    const marke = !v.brand || EV_BRANDS.includes(v.brand) ? v.brand || "" : "Andere";
    return `<div class="eabild">${this._evThumb(v, 260)}</div><div class="beg">${this._btFZ("pencil", "Name", "", this._eaText("v.name", v.name, "Name", "", 'maxlength="30"'))}${this._btFZ("car", "Marke", "Nur als Text", this._eaSel("v.brand", [["", "Keine"], ...EV_BRANDS.map((b) => [b, b])], marke, "Marke"))}${marke === "Andere" ? this._btFZ("pencil", "Eigene Marke", "", this._eaText("v.marke", v.brand === "Andere" ? "" : v.brand, "Eigene Marke", "", 'maxlength="20"')) : ""}${this._btFZ("pencil", "Modell", "", this._eaText("v.model", v.model || "", "Modell", "", 'maxlength="30"'))}</div>
      <h4 class="beu">Zeichnung</h4><div class="beg"><div class="btmw" role="group" aria-label="Form">${Object.entries(EV_BODIES).map(([k, t]) => `<button class="${v.body === k ? "on" : ""}" aria-pressed="${v.body === k}" data-act="n2eaw" data-k="v.body|${k}">${t}</button>`).join("")}</div><div class="eafarb" role="group" aria-label="Farbe">${Object.entries(EV_COLORS).map(([k, c]) => `<button class="${v.color === k ? "on" : ""}" aria-pressed="${v.color === k}" data-act="n2eaw" data-k="v.color|${k}" style="--c:${c[2]};--c2:${c[1]}" aria-label="${c[0]}" title="${c[0]}"></button>`).join("")}</div></div>`;
  }
  _eaFGast(f) {
    const g = f.guest, st = g.plug === "last" ? g.mode : g.plug;
    return `<div class="beg">${this._btFZ("sun", "Startet mit", "Wenn eine Karte zu keinem Auto gehört", this._eaSel("g.plug", this.constructor.EA_START, st, "Gast startet mit"))}${this._btFZ("battery", "Ladelimit", "Nur bekannt, wenn das Auto seinen Ladestand meldet", this._eaZahl("g.limit", [50, 60, 70, 80, 90, 100], g.limit, "%", "Ladelimit für Gäste"))}</div>${this._btFInfo("Auf der Seite von Modul 8 kannst du jederzeit „Gast“ wählen. Das gilt bis zum Abstecken.")}`;
  }
  _eaFLaden(f) {
    const vb = this._wbSnap().verbrauch, A = Array.from({ length: 27 }, (_, i) => i + 6), W = this.constructor.EA_WOLKEN, w = Object.keys(W).find((k) => W[k][0] === f.onMin && W[k][1] === f.offMin) || "", ha = this._wbHa(f), fest = this._wbKeba(f) || (ha && !((f.wbx || {}).ent || {}).phase), min = (n) => (n ? `nach ${n} ${n === 1 ? "Minute" : "Minuten"}` : "sofort");
    return `<div class="beg">${this._btFZ("bolt", "Mindestens", "Darunter lädt kein Auto", this._eaZahl("minA", A, f.minA, "A", "Kleinster Ladestrom"))}${this._btFZ("bolt", "Höchstens", "So viel darf das Auto ziehen", this._eaZahl("maxA", A, f.maxA, "A", "Größter Ladestrom"))}
        ${fest ? this._btFZ("plug", "Phasen", "Diese Wallbox schaltet nicht selbst um", `<b class="btv">${f.wbx.ph === 1 ? "1 Phase" : "3 Phasen"}</b>`) : this._btFZ("plug", "Phasen", f.ph === "auto" && this._wbSnap().einphasig ? `${esc((this._evVeh() || {}).name || "Dein Auto")} lädt nur mit einer Phase, das ist berücksichtigt` : `Automatisch: 1 Phase bei wenig Sonne, 3 Phasen ab ${num(230 * 3 * f.minA / 1000, 1)} kW`, this._eaSel("ph", [["auto", "Automatisch"], ["1", "1 Phase"], ["3", "3 Phasen"]], f.ph, "Phasen"))}</div>
      <h4 class="beu">Mit Sonne</h4><div class="beg">${this._btFZ("sun", "Starten ab", "So viel Überschuss muss da sein", this._eaSel("startW", [...new Set([1000, 1400, 1600, 1800, 2000, 2500, 3000, 4000, 4200, 5000, 6000, f.startW])].sort((a, b) => a - b).map((x) => [x, `${num(x / 1000, 1)} kW`]), f.startW, "Starten ab", true))}
        ${this._btFZ("weather", "Bei Wolken", `Start ${min(f.onMin)}, Pause ${min(f.offMin)}`, this._eaTasten("wolken", [["ruhig", "Ruhig"], ["normal", "Normal"], ["schnell", "Schnell"]], w, "Bei Wolken"))}${this._btFZ("house", "Verbrauch des Hauses lernen", vb ? `${num(vb.von, 0)} bis ${num(vb.bis, 0)} W je nach Uhrzeit, aus dem Energiebuch` : f.baseAuto !== false ? "Noch zu wenige Tage im Energiebuch. Bis dahin gilt der feste Wert" : "Aus: Es gilt der feste Wert", this._eaSw("baseAuto", f.baseAuto !== false, "Verbrauch des Hauses lernen"))}${vb && f.baseAuto !== false ? "" : this._btFZ("meter", "Fester Verbrauch im Haus", "Zieht der Ladeplan von der Sonne ab", this._eaZahl("baseW", [0, 200, 300, 400, 500, 600, 800, 1000, 1500, 2000], f.baseW, "W", "Grundverbrauch"))}</div>${this._wbSnap().hausplan ? this._btFInfo("Ob zuerst das Auto, der Heizstab, die Elektroheizer oder die Entfeuchter die Sonne bekommen, stellst du im Hausplan unter „Reihenfolge“ ein.") : ""}`;
  }
  _eaSperre(f) { const s13 = this._wbSnap().sperre13; return this._eaB.sperre == null ? f.batProtect !== false && s13 !== false : this._eaB.sperre; }
  _eaFAkku(f) {
    const w = f.carFirst ? (f.batOn ? "bis" : "auto") : "akku", s13 = this._wbSnap().sperre13, an = this._eaSperre(f), pct = [10, 20, 30, 40, 50, 60, 70, 80, 90];
    return `<h4 class="beu">Wer bekommt die Sonne zuerst?</h4><div class="beg"><div class="btmw" role="group" aria-label="Wer bekommt die Sonne zuerst?">${[["akku", "Akku"], ["bis", `Akku bis ${f.batSoc || 30} %`], ["auto", "Auto"]].map(([k, t]) => `<button class="${w === k ? "on" : ""}" aria-pressed="${w === k}" data-act="n2eaw" data-k="zuerst|${k}">${t}</button>`).join("")}</div>
        <p class="bet">${{ akku: "Der Akku lädt, so viel er kann. Das Auto bekommt, was übrig bleibt.", bis: `Bis ${f.batSoc} % gehört die Sonne dem Akku. Danach geht das Auto vor.`, auto: "Was der Akku gerade lädt, darf das Auto haben." }[w]}</p>
        ${w === "bis" ? this._btFZ("battery", "Akku bis", "", this._eaZahl("batSoc", pct, f.batSoc, "%", "Akku bis")) : w === "akku" ? this._btFZ("battery", "Auto startet ab", "So voll muss der Akku vorher sein", this._eaZahl("batAb", pct, f.batOn ? f.batSoc : 0, "%", "Auto startet ab", [[0, "sofort"]])) : ""}</div>
      <div class="beg">${this._btFZ("car", "Akku nicht ins Auto entladen", s13 == null ? "Was der Akku abgibt, zählt nicht als Sonne" : "Derselbe Schalter wie in Modul 13", this._eaSw("sperre", an, "Akku nicht ins Auto entladen"))}</div>
      ${s13 != null && this._eaB.sperre == null && s13 !== (f.batProtect !== false) ? this._btFInfo("Modul 8 und Modul 13 sind hier gerade verschieden eingestellt. Ein Tipp auf den Schalter stellt beide gleich.", "warn") : ""}`;
  }
  _eaFPreis(f) {
    const p = (this._wbSnap().price || {}), ct = (L, u) => L.map((x) => [x, `${u}${x} ct`]), mit = (L, x, on) => [...new Set([...L, ...(on ? [x] : [])])].sort((a, b) => a - b), lo = mit([5, 8, 10, 12, 15, 18, 20, 22, 25, 28, 30], f.priceMax, f.priceOn), hi = mit([25, 30, 35, 40, 45, 50, 60, 70, 80], f.priceLockMax, f.priceLock);
    return `<div class="beg">${this._btFZ("price", "Günstig laden", "Dann lädt es auch ohne Sonne", this._eaSel("guenstig", [[0, "Aus"], ...ct(lo, "bis ")], f.priceOn ? f.priceMax : 0, "Günstig laden", true))}${this._btFZ("shield", "Netz sperren", "Sonne lädt weiter, „Voll“ geht immer", this._eaSel("teuer", [[0, "Aus"], ...ct(hi, "über ")], f.priceLock ? f.priceLockMax : 0, "Netz sperren", true))}
      ${f.priceLock ? this._btFZ("schedule", "Abfahrt geht vor", "Darf trotz Sperre laden, damit das Auto fertig wird", this._eaSw("priceLockPlan", f.priceLockPlan, "Abfahrt geht vor")) : ""}</div>
      ${f.priceOn && f.priceLock && f.priceMax > f.priceLockMax ? this._btFInfo(`Über ${f.priceLockMax} ct ist das Netz gesperrt. Günstig laden wirkt deshalb auch nur bis ${f.priceLockMax} ct.`, "warn") : ""}
      ${this._btFInfo(p.ct != null ? `Strom kostet gerade ${num(p.ct, 1)} ct${p.src ? `, laut ${esc(p.src)}` : ""}.` : "Es ist kein aktueller Strompreis da. Verbinde deinen Tarif im Store oder wähle unter Einstellungen › Haus einen Preis-Sensor.", p.ct != null ? "" : f.priceOn || f.priceLock ? "warn" : "")}`;
  }
  _eaFSchutz(f) {
    const G = f.guard, gi = this._wbSnap().guard, alle = (G.ph || []).filter(Boolean).length, sf = this._stIsOn(MODS.find((x) => x.id === "sf"));
    return `<h4 class="beu">Hausanschluss</h4><div class="beg">${this._btFZ("house", "Höchstens je Phase", "Bremst die Wallbox, bevor die Sicherung auslöst", this._eaZahl("anschluss", [16, 20, 25, 32, 35, 40, 50, 63], G.on ? G.maxA : 0, "A", "Höchststrom am Hausanschluss", [[0, "Aus"]]))}
        ${G.on ? `${[0, 1, 2].map((n) => this._eaSensor("grid", `Strom auf L${n + 1}`, `ph.${n}`, (G.ph || [])[n], "ph", "Kein Sensor")).join("")}<p class="bet">${alle === 3 ? "Es zählt die am stärksten belastete Phase." : `${alle ? "Wirkt erst, wenn alle drei gewählt sind. " : ""}Ohne diese Sensoren rechnet Modul 8 den Netzbezug gleichmäßig auf drei Phasen. Ein großes einphasiges Gerät wird dann unterschätzt.`}</p>` : ""}</div>
      ${G.on && gi ? this._btFInfo(gi.blind ? "Kein Messwert vom Hausanschluss. Die Wallbox lädt nur mit dem Mindeststrom, bis der Sensor wieder etwas meldet." : `Gerade ${num(gi.total_a, 1)} von ${G.maxA} A${gi.ph3 ? " auf der stärksten Phase" : ""}${gi.limited ? ". Die Wallbox wird gebremst" : ""}.`, gi.blind ? "warn" : "") : ""}
      ${!this._wbHa(f) && !this._wbKeba(f) ? `<h4 class="beu">Wenn Home Assistant ausfällt</h4><div class="beg">${this._btFZ("wallbox", "Ladelimit auch in der go-e", "Sie stoppt dann selbst, kurz über dem Ladelimit. Braucht den Ladestand vom Auto", this._eaSw("selfLimit", !!f.selfLimit, "Ladelimit auch in der go-e"))}</div>` : ""}
      <h4 class="beu">Rauchalarm</h4><div class="beg">${this._btFZ("alarm", "Bei Rauchalarm nicht laden", sf ? "Weiter geht es erst nach „Entwarnung“" : "Wirkt, sobald Modul 11 eingeschaltet ist", this._eaSw("smoke", f.smoke !== false, "Bei Rauchalarm nicht laden"))}</div>
      <h4 class="beu">Dimmen nach § 14a</h4><div class="beg">${this._btFZ("grid", "Netzbetreiber darf drosseln", "Nur nötig, wenn deine Wallbox dafür angemeldet ist", this._eaSw("dim.on", f.dim.on, "Dimmen nach Paragraf 14a"))}${f.dim.on ? `${this._eaSensor("sensor", "Signal", "dim.ent", f.dim.ent, "dim", "An heißt: jetzt drosseln")}${this._btFZ("bolt", "Dann höchstens", "", this._eaText("dim.kw", num(f.dim.kw, 1), "Leistung beim Dimmen", "kW"))}` : ""}</div>
      ${f.dim.on && !f.dim.ent ? this._btFInfo("Ohne Signal wird nie gedrosselt.", "warn") : ""}`;
  }
  _eaFBox(f, B) {
    const s = this._wbSnap(), i = s.info || {}, da = this._wbOn(), ha = this._wbHa(f), kb = this._wbKeba(f), T = B.test, E = B.e;
    if (!da) return `<div class="beg">${this._btFZ("wallbox", "Wallbox verbinden", "go-e und KEBA direkt, andere über Home Assistant", `<button class="lnk" data-act="n2eago" data-k="igopen">Zum Store</button>`)}</div><h4 class="beu">Ohne Verbindung nur anzeigen</h4><div class="beg">${this._eaSensor("plug", "Ladekabel", "e.plug", E.plug, "plug", "Angesteckt oder nicht")}${this._eaSensor("bolt", "Lädt gerade", "e.charging", E.charging, "charging", "Freiwillig")}${this._eaSensor("meter", "Ladeleistung", "e.power", E.power, "power", "Freiwillig")}</div>`;
    return `<div class="beg">${this._btFZ("wallbox", esc(this._wbName()), `${ha ? "Über Home Assistant" : esc(f.ip)}, ${s.ok ? "antwortet" : "antwortet nicht"}${i.fw ? `, Firmware ${esc(i.fw)}` : ""}`, ha || kb ? "" : `<button class="lnk" data-act="n2eatest" ${T && T.busy ? "disabled" : ""}>${T && T.busy ? "Testet …" : "Testen"}</button>`)}
        ${this._btFZ("store", "Verbindung", ha ? "Welche Entitäten die Wallbox steuern" : "Adresse oder andere Wallbox", `<button class="lnk" data-act="n2eago" data-k="${ha ? "igwbha" : kb ? "igkeba" : "igopen"}">Ändern</button>`)}</div>
      ${T && !T.busy ? this._btFInfo(T.ok ? `Verbindung steht: ${esc(T.type || "go-e Charger")}, Firmware ${esc(T.fw || "unbekannt")}.` : esc(T.error || "Keine Antwort"), T.ok ? "" : "rot") : ""}${s.ok && i.ctrl === false ? this._btFInfo("Es ist kein Schalter gewählt. Modul 8 zeigt nur an und regelt nicht.", "warn") : ""}
      <h4 class="beu">Welches Auto lädt hier?</h4><div class="beg">${f.vehicles.length ? this._btFZ("car", this._wbNoCard(f) ? "Dieses Auto" : "Ohne Karte", this._wbNoCard(f) ? "Diese Wallbox liest keine Karten" : "Gilt, wenn keine Karte angelegt wird", this._eaSel("defVeh", [["", "Keins"], ...f.vehicles.map((v) => [v.id, esc(v.name)])], f.defVeh || "", "Auto an dieser Wallbox")) : `<p class="bet o">Lege zuerst ein Auto an.</p>`}${this._wbNoCard(f) ? "" : this._btFZ("nfc", "Nur mit Karte laden", "Ohne Karte wartet die Wallbox", this._eaSw("lock", f.lock, "Nur mit Karte laden"))}</div>
      ${f.lock && s.lock_open ? this._btFInfo("Die go-e lädt trotzdem ohne Karte. Stelle in ihrer App die Zugangskontrolle auf „Authentifizierung erforderlich“.", "warn") : ""}
      <h4 class="beu">Prüfung</h4><div class="beg eapr">${this._wbCheck()}</div>
      <div class="beg"><button class="be" data-act="n2eas" data-k="log"><i aria-hidden="true">${ic("list", 24)}</i><span><b>Wallbox-Protokoll</b><small>Befehle, Fehler und Karten im Einzelnen</small></span><em aria-hidden="true">›</em></button></div>`;
  }
  _eaFLog(f, B) {
    const A = this._wbSnap().log || [], F = B.log || "", L = (F ? A.filter((e) => (e.k || "info") === F) : A).slice(0, 100), t = (iso) => { const x = new Date(iso); return isFinite(x) ? `${x.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}, ${x.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}` : ""; };
    return `<div class="m8c">${[["", "Alle"], ["cmd", "Befehle"], ["err", "Fehler"], ["card", "Karten"]].map(([k, n]) => `<button class="${F === k ? "on" : ""}" aria-pressed="${F === k}" data-act="n2eal" data-k="${k}">${n}</button>`).join("")}</div>${L.length ? `<div class="m8li log">${L.map((e) => `<div><span><small>${t(e.t)}</small>${esc(e.x)}</span></div>`).join("")}</div>` : `<p class="m8t">${F ? "Keine Einträge dieser Art." : "Noch keine Einträge. Sobald die Regelung läuft, steht hier, was sie an der Wallbox umstellt."}</p>`}`;
  }
  _eaFMeld(f) {
    const N = f.notify, S = ((this._hass.services || {}).notify) || {}, L = [...new Set([...Object.keys(S).filter((n) => !["send_message", "reload", "persistent_notification", "notify"].includes(n)).sort().map((n) => `notify.${n}`), ...N.to])];
    return `<div class="beg">${this._btFZ("bolt", "Laden beginnt und endet", "", this._eaSw("m.start", N.start || N.goal, "Laden beginnt und endet"))}${this._btFZ("schedule", "Wird nicht rechtzeitig fertig", "", this._eaSw("m.plan", N.plan, "Wird nicht rechtzeitig fertig"))}${this._btFZ("shield", "Wallbox antwortet nicht", "Oder folgt einem Befehl nicht", this._eaSw("m.off", N.off || N.cmd !== false, "Wallbox antwortet nicht"))}${this._btFZ("hourglass", "Steckt lange, ohne zu laden", "Nach 12 Stunden", this._eaSw("m.long", N.long, "Steckt lange, ohne zu laden"))}</div>
      <h4 class="beu">Wer bekommt sie?</h4><div class="beg">${L.length ? `<div class="btmw" role="group" aria-label="Empfänger">${L.map((n) => `<button class="${N.to.includes(n) ? "on" : ""}" aria-pressed="${N.to.includes(n)}" data-act="n2eam" data-k="${esc(n)}">${this._btFName(n)}${S[n.slice(7)] === undefined ? " (fehlt)" : ""}</button>`).join("")}</div>` : `<p class="bet o">In Home Assistant ist kein Meldedienst eingerichtet. Mit der Home-Assistant-App auf dem Handy erscheint er hier.</p>`}</div>`;
  }

  /* ---- Entwurf ändern: „v.“ = Auto, „g.“ = Gast, „e.“ = Sensoren ohne Wallbox, sonst die Wallbox */
  _eaZiel(p) { const B = this._eaB, [a, ...r] = p.split("."); let o = a === "v" ? this._eaV() : a === "g" ? B.f.guest : a === "e" ? B.e : a === "ph" ? B.f.guard.ph : B.f; const w = ["v", "g", "e", "ph"].includes(a) ? r : [a, ...r], k = w.pop(); w.forEach((x) => { o = o[x] = o[x] || {}; }); return [o, k]; }
  _eaHol(p) { if (p.startsWith("ph.") && !Array.isArray(this._eaB.f.guard.ph)) return ""; const [o, k] = this._eaZiel(p); return o && o[k]; }
  _eaFeld(p, wert, art) {
    const B = this._eaB, f = B.f, v = this._eaV(), de = (t) => parseFloat(String(t).replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); let x = art === "n" ? +wert : art === "z" ? de(wert) : String(wert).replace(/[<>"&]/g, "");
    if (p === "guenstig") { f.priceOn = x > 0; if (x > 0) f.priceMax = x; }
    else if (p === "teuer") { f.priceLock = x > 0; if (x > 0) f.priceLockMax = x; }
    else if (p === "anschluss") { f.guard.on = x > 0; if (x > 0) f.guard.maxA = x; }
    else if (p === "batAb") { f.batOn = x > 0; f.carFirst = false; if (x > 0) f.batSoc = x; }
    else if (p === "zuerst") { f.carFirst = x !== "akku"; f.batOn = x === "bis" || (x === "akku" && B.alt.batOn && !B.alt.carFirst); if (f.batOn && !f.batSoc) f.batSoc = 30; }
    else if (p === "wolken") [f.onMin, f.offMin] = this.constructor.EA_WOLKEN[x];
    else {
      if (p === "v.cap") x = isFinite(x) && x > 0 ? Math.round(Math.max(10, Math.min(150, x)) * 10) / 10 : 0;
      else if (p === "v.kmYear") x = isFinite(x) ? Math.max(0, Math.min(200000, Math.round(x))) : 0;
      else if (p === "dim.kw") x = isFinite(x) ? Math.round(Math.max(4.2, Math.min(22, x)) * 10) / 10 : 4.2;
      else if (p === "v.name") x = x.trim() || v.name;
      if (p === "v.marke") { p = "v.brand"; x = x.trim() || "Andere"; }
      if (p.startsWith("ph.") && !Array.isArray(f.guard.ph)) f.guard.ph = ["", "", ""];
      const [o, k] = this._eaZiel(p); o[k] = x;
      if (p === "v.limit" && v.dep.soc > x) v.dep.soc = x; if (p === "v.limit" && v.dep.calSoc > x) v.dep.calSoc = x;
      if ((p === "v.dep.soc" || p === "v.dep.calSoc") && v.limit < x) v.limit = Math.max(50, x);
      if (p === "minA" && f.maxA < x) f.maxA = x; if (p === "maxA" && f.minA > x) f.minA = x;
    }
    /* Getippte Felder nicht sofort neu bauen: Der Tipp auf „Speichern“ oder das nächste Feld ginge sonst verloren */
    if (["v.cap", "v.kmYear", "v.name", "v.brand", "v.model", "v.dep.calKw", "v.dep.time", "dim.kw"].includes(p) && art !== "s" && !(p === "v.brand" && EV_BRANDS.includes(x))) { clearTimeout(this._eaT); this._eaT = setTimeout(() => { const ae = this.shadowRoot.activeElement; if (this._eaB === B && !(ae && ae.matches && ae.matches("sw-blatt.n2eab input"))) this._eaNeu(); }, 700); return; }
    this._eaNeu();
  }
  _eaSichern() {
    const B = this._eaB, f = B.f, J = JSON.stringify, live = this._wb(), d = {};
    ["enabled", "minA", "maxA", "ph", "startW", "onMin", "offMin", "baseW", "baseAuto", "selfLimit", "batOn", "batSoc", "carFirst", "priceOn", "priceMax", "priceLock", "priceLockMax", "priceLockPlan", "guard", "dim", "smoke", "notify", "lock", "defVeh"].forEach((k) => { if (J(f[k]) !== J(B.alt[k])) d[k] = f[k]; });
    /* Der gerade gewählte Modus gehört der Seite, nicht dem Blatt */
    if (J(f.vehicles) !== J(B.alt.vehicles)) d.vehicles = f.vehicles.map((v) => { const x = live.vehicles.find((y) => y.id === v.id); return x ? { ...v, mode: x.mode } : { ...v, mode: v.plug === "last" ? "pv" : v.plug }; });
    if (J(f.guest) !== J(B.alt.guest)) d.guest = { ...f.guest, mode: live.guest.mode };
    if (B.sperre != null) { d.batProtect = B.sperre; d.sperre13 = true; }
    const ent = J(B.e) !== J(B.altE);
    if (ent) { this._evState().ent = B.e; this._mdSave(); }
    const fertig = () => { this._eaZu(); this._n2SaMeldung("Gespeichert"); this._render(); };
    if (!Object.keys(d).length) { if (ent) fertig(); else this._eaZu(); return; }
    clearTimeout(this._wbSaveT); this._wbSaveT = null; B.laeuft = true; B.fehler = ""; this._eaNeu();
    this._hass.callWS({ type: "fenster_heizung/wb_set", cfg: d }).then((r) => { this._wbD = { snap: r, ts: Date.now() }; if (this._wbFcD) this._wbFcLoad(true); fertig(); })
      .catch((e) => { if (this._eaB !== B) return; B.laeuft = false; B.fehler = (e && e.message) || "Das Speichern hat nicht geklappt. Versuche es gleich nochmal."; this._eaNeu(); });
  }
  _n2EaAct(a, k) {
    const B = this._eaB;
    if (a === "n2eaauf") { const [s, v] = k.split(":"); this._eaAuf(s, v || ""); return true; }
    if (!B) return true;
    const f = B.f, v = this._eaV();
    if (a === "n2eazu") { this._eaZu(); return true; }
    if (a === "n2easave") { this._eaSichern(); return true; }
    if (a === "n2eago") { this._eaZu(); const b = document.createElement("button"); this._act(k, b); return true; }
    if (a === "n2eas") { B.weg = false; if (k === "neu") this._eaFahrzeugNeu(B); else if (k.startsWith("v:")) { B.seite = "v"; B.v = k.slice(2); } else B.seite = k; const b = this.shadowRoot.querySelector("sw-blatt.n2eab"); if (b && b.nachOben) b.nachOben(); }
    else if (a === "n2eap") { const [p, feld] = k.split("|"); B.wahl = { p, feld, q: "", t: feld === "ph" ? `Strom auf L${+p.slice(3) + 1}` : this.constructor.EA_FELD[feld][0] }; }
    else if (a === "n2eal") B.log = k;
    else if (a === "n2eaz") B.wahl = null;
    else if (a === "n2eapw") { const p = B.wahl.p; B.wahl = null; this._eaFeld(p, k); return true; }
    else if (a === "n2eaw") { const [p, x] = k.split("|"); this._eaFeld(p, x); return true; }
    else if (a === "n2eak") { const n = +k, hat = v.ids.includes(n); f.vehicles.forEach((x) => { x.ids = x.ids.filter((i) => i !== n); }); if (!hat) v.ids.push(n); }
    else if (a === "n2eam") { const N = f.notify; N.to = N.to.includes(k) ? N.to.filter((x) => x !== k) : [...N.to, k].slice(0, 6); }
    else if (a === "n2eaweg") { if (k === "ja") { f.vehicles = f.vehicles.filter((x) => x.id !== B.v); if (f.defVeh === B.v) f.defVeh = f.vehicles.length === 1 ? f.vehicles[0].id : ""; B.seite = ""; B.v = ""; B.weg = false; } else B.weg = k === "frage"; }
    else if (a === "n2eatest") { B.test = { busy: true }; const fertig = (r) => { if (this._eaB === B) { B.test = r || { ok: false }; this._eaNeu(); } }; this._hass.callWS({ type: "fenster_heizung/wb_test", ip: f.ip }).then(fertig).catch(() => fertig({ ok: false, error: "Keine Antwort von Home Assistant" })); }
    else if (a === "n2easw") {
      const N = f.notify;
      if (k === "sperre") B.sperre = !this._eaSperre(f);
      else if (k === "m.start") N.start = N.goal = !(N.start || N.goal); else if (k === "m.off") N.off = N.cmd = !(N.off || N.cmd !== false);
      else if (k.startsWith("m.")) N[k.slice(2)] = !N[k.slice(2)]; else if (k === "smoke" || k === "baseAuto") f[k] = f[k] === false;
      else { const [o, x] = this._eaZiel(k); o[x] = !o[x]; }
    }
    this._eaNeu(); return true;
  }
