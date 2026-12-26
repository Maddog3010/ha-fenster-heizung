  /* ================= next2 N12, Teil 4: Markise in Modul 6 =================
     Karte mit Bild, drei Stufen (nur Knöpfe, schützen, beschatten), Probelauf, Fahrprobe, Einstellungen. Gefahren und entschieden wird im Backend (beschattung_markise.py). */
  static MK_KL = [["?", "unbekannt (28)"], ["0", "0 (20 km/h)"], ["1", "1 (28 km/h)"], ["2", "2 (38 km/h)"], ["3", "3 (49 km/h)"], ["eigen", "eigener Wert"]];
  static MK_ST = [["knoepfe", "Nur Knöpfe"], ["schuetzen", "Schützen"], ["beschatten", "Beschatten"]];
  _mkL(D) { return (D && D.markisen) || []; }
  static MK_TYP = [["", "Gelenkarm, an der Wand"], ["auf", "Aufdach"], ["unter", "Unterdach"], ["senk", "Senkrecht"]];
  _mkSt(p, m) { return m && m.typ === "senk" ? (p == null ? "unbekannt" : p <= 3 ? "oben" : p >= 97 ? "unten" : `${p} % unten`) : p == null ? "unbekannt" : p <= 3 ? "drin" : p >= 97 ? "draußen" : `${p} % draußen`; }
  /* Terrasse von der Seite: Das Tuch wächst mit der Stellung, darunter liegt der Schatten */
  _mkBild(m) {
    if (m.typ) {
      const p = Math.max(0, Math.min(100, m.pos || 0)) / 100, senk = m.typ === "senk", X = (t) => 74 + 138 * t, Y = (t) => 40 + 18 * t, dy = m.typ === "auf" ? -7 : 5, n = 7, tuch = senk ? Array.from({ length: 8 }, (_, i) => `<rect x="${(66 + i * 17.25).toFixed(1)}" y="37" width="17.3" height="${(p * 88).toFixed(1)}" fill="${i % 2 ? "#ccfbf1" : "#0f766e"}" fill-opacity=".9"/>`).join("") : Array.from({ length: n }, (_, i) => `<path d="M${X(p * i / n).toFixed(1)} ${(Y(p * i / n) + dy).toFixed(1)}L${X(p * (i + 1) / n).toFixed(1)} ${(Y(p * (i + 1) / n) + dy).toFixed(1)}v5L${X(p * i / n).toFixed(1)} ${(Y(p * i / n) + dy + 5).toFixed(1)}z" fill="${i % 2 ? "#fff7ed" : "#ea580c"}"/>`).join("");
      const kopf = `<svg class="mkb" viewBox="0 0 270 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(`${m.name}: ${this._mkSt(m.pos, m)}`)}"><rect width="270" height="150" class="hi"/>${m.sonne ? `<circle cx="240" cy="24" r="13" fill="#fbbf24"/>` : ""}<rect y="126" width="270" height="24" class="bo"/>`, sitz = `<g class="mo"><path d="M116 108h40M136 108v18M126 126h20"/><path d="M98 100v14h12M110 114v12M98 114v12M174 100v14h-12M162 114v12M174 114v12"/></g>`;
      return senk ? `${kopf}${sitz}<path d="M60 126V34M210 126V34" stroke="#475569" stroke-width="7"/>${tuch}<rect x="54" y="26" width="162" height="12" rx="2" fill="#475569"/><rect x="64" y="${(35 + p * 88).toFixed(1)}" width="142" height="5" rx="2" fill="#94a3b8"/></svg>`
        : `${kopf}<rect width="74" height="126" class="wa"/><rect width="74" height="22" class="da"/><rect x="26" y="56" width="34" height="70" rx="2" class="gl"/><path d="M43 56v70" class="ra"/>${p > 0.03 ? `<path d="M74 126h${(p * 142).toFixed(0)}v24H74z" fill="#0b1420" opacity=".22"/>` : ""}<path d="M74 41L212 59" stroke="#475569" stroke-width="4"/><path d="M209 126V58" stroke="#475569" stroke-width="7"/>${tuch}${sitz}</svg>`;
    }
    const p = Math.max(0, Math.min(100, m.pos || 0)) / 100, w = 10 + p * 122, x = 74, y = 40, h = y + 6 + p * 26, n = 6, st = Array.from({ length: n }, (_, i) => `<path d="M${(x + w * i / n).toFixed(1)} ${(y + (h - y) * i / n).toFixed(1)}L${(x + w * (i + 1) / n).toFixed(1)} ${(y + (h - y) * (i + 1) / n).toFixed(1)}v7l${(-w / n).toFixed(1)} ${(-(h - y) / n).toFixed(1)}z" fill="${i % 2 ? "#fff7ed" : "#ea580c"}"/>`).join("");
    return `<svg class="mkb" viewBox="0 0 270 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(`${m.name}: ${this._mkSt(m.pos, m)}`)}"><rect width="270" height="150" class="hi"/>${m.sonne ? `<circle cx="236" cy="28" r="13" fill="#fbbf24"/>` : ""}<rect y="126" width="270" height="24" class="bo"/><rect width="74" height="126" class="wa"/><rect x="0" y="0" width="74" height="22" class="da"/><rect x="26" y="56" width="34" height="70" rx="2" class="gl"/><path d="M43 56v70" class="ra"/>
      ${p > 0.03 ? `<path d="M${x} 126h${(w * 1.05).toFixed(0)}v24H${x}z" fill="#0b1420" opacity=".22"/><path d="M${x} ${y + 26}L${(x + w - 4).toFixed(1)} ${(h + 4).toFixed(1)}" stroke="#64748b" stroke-width="2.5"/>` : ""}${st}<rect x="${x - 4}" y="${y - 7}" width="14" height="15" rx="4" fill="#94a3b8"/><rect x="${(x + w - 3).toFixed(1)}" y="${(h - 1).toFixed(1)}" width="6" height="11" rx="2" fill="#94a3b8"/>
      <g class="mo"><path d="M150 108h40M170 108v18M160 126h20" /><path d="M132 100v14h12M144 114v12M132 114v12M208 100v14h-12M196 114v12M208 114v12"/></g></svg>`;
  }
  _mkChip(m) {
    const h = m.gruende.find((g) => g.hart), dr = m.pos == null || m.pos > 3;
    return m.fehler ? ["schlecht", "Störung"] : !m.da ? ["schlecht", "nicht erreichbar"] : !m.raus ? ["warnung", "Fahrprobe fehlt"] : m.gruende.length && dr && m.stufe === "knoepfe" ? ["schlecht", "Bitte einfahren"] : h ? ["warnung", { wind: "Wind", boe: "Wind", gewitter: "Gewitter" }[h.art] || "Wetter"] : m.gruende.length ? ["info", { regen: "Regen", abend: "Abend", blind: "Wetter fehlt" }[m.gruende[0].art] || "bleibt drin"] : m.stufe === "knoepfe" ? ["warnung", "nicht geschützt"] : ["gut", m.stufe === "beschatten" ? "Schatten von selbst" : "geschützt"];
  }
  _mkSatz(m) {
    if (m.fehler) return m.fehler; if (!m.da) return "Sie wird gerade nicht geschützt. Fahr sie von Hand ein."; if (!m.raus) return "Erst nach der Fahrprobe weiß Modul 6, wie herum sie läuft.";
    if (m.faehrt) return m.faehrt === "rein" ? "fährt gerade ein" : "fährt gerade aus";
    const dr = m.pos == null || m.pos > 3, n = m.naechste;
    if (m.gruende.length) return `${m.gruende[0].text}.`;
    if (dr && m.stufe !== "knoepfe" && n) return `Fährt um ${this._rbUhr(n.los)} Uhr ein: ${n.was} ab ${n.um} Uhr.`;
    if (dr) return m.stufe === "knoepfe" ? "Bei Wind musst du sie selbst einfahren." : `Fährt ein ab ${m.grenze} km/h${m.regen ? ", bei Regen" : ""}${m.abend ? " und am Abend" : ""}.`;
    if (m.stufe === "beschatten" && m.ruht) return `Du bist selbst gefahren. Sie ruht bis ${this._rbUhr(m.ruht)} Uhr.`;
    return m.stufe === "beschatten" && m.warum ? `Bleibt drin: ${m.warum}.` : n ? `${n.was} ab ${n.um} Uhr.` : "";
  }
  _mkKnoepfe(m) {
    const f = !!m.faehrt, tot = !m.da || !m.raus || this._rbBusy === m.e, hart = m.gruende.some((g) => g.hart), S = `<button class="rbk halt" data-act="n2rbmst" data-k="${esc(m.e)}">Stopp</button>`;
    return `<div class="rbks mk">${f && m.halt && m.faehrt === "raus" ? S : `<button class="rbk" data-act="n2rbmf" data-k="${esc(m.e)}|${m.weit}" ${tot || hart ? "disabled" : ""} aria-label="${esc(`${m.name}: Ausfahren`)}">Ausfahren</button>`}${f && m.halt && m.faehrt === "rein" ? S : `<button class="rbk${m.pos != null && m.pos <= 3 ? "" : " on"}" data-act="n2rbmf" data-k="${esc(m.e)}|0" ${tot ? "disabled" : ""} aria-label="${esc(`${m.name}: Einfahren`)}">Einfahren</button>`}</div>`;
  }
  _mkKarte(m, D) {
    const c = this._mkChip(m), adm = this._admin(), E = this._rbE && this._rbE.e === m.e ? this._rbE : null, W = (D.mwetter || {}).wind, w = m.heute.length ? m.heute[m.heute.length - 1] : null;
    return `<div class="rbf mkk">${this._mkBild(m)}<div class="mkt"><div class="rbz"><b>${esc(m.name)}</b><b>${m.da ? this._mkSt(m.pos, m) : "–"}</b></div><small>${esc(this._mkSatz(m))}</small>
      <div class="rbcs"><span class="rbc ${c[0]}"><i aria-hidden="true"></i>${c[1]}</span>${W ? `<span class="rbc">Wind ${W.wert} <span>von ${m.grenze} km/h</span></span>` : `<span class="rbc warnung"><i aria-hidden="true"></i>kein Windwert</span>`}</div>
      ${m.raus || !adm ? this._mkKnoepfe(m) : `<div class="rbks mk"><button class="rbk on" style="grid-column:1/-1" data-act="n2rbmp" data-k="${esc(m.e)}">Fahrprobe starten</button></div>`}
      ${E ? this._rbHin(esc(E.text), E.trotz ? "warn" : "rot", E.trotz ? `<button class="n2pek" data-act="n2rbt">Trotzdem ausfahren</button>` : "") : ""}
      ${w || m.ruht || adm ? `<small>${w ? `Zuletzt um ${this._rbUhr(w.t)} Uhr ${w.ziel ? "ausgefahren" : "eingefahren"}. ` : ""}${m.ruht && m.stufe === "beschatten" ? `<button class="lnk rbfr" data-act="n2rbmfr" data-k="${esc(m.e)}">Automatik an</button> ` : ""}${adm ? `<button class="lnk rbfr" data-act="n2rbme2" data-k="${esc(m.e)}">Einstellen ›</button>` : ""}</small>` : ""}</div></div>`;
  }
  /* Automatik-Reiter: Stufe je Markise, der Probelauf und was sie nicht kann */
  _mkAuto(D, adm) {
    const L = this._mkL(D); if (!L.length) return ""; const WE = (D.mwetter || {}).eigen;
    return `<section class="card rbau"><h3 class="pnh">Markise</h3>${L.map((m) => {
      const s = m.lauf_stand || {}, u = { knoepfe: "Sie fährt nur, wenn du tippst. Vor Wind schützt sie niemand.", schuetzen: `Fährt ein ab ${m.grenze} km/h Wind${m.gewitter ? ", vor Gewitter" : ""}${m.regen ? ", bei Regen" : ""}${m.abend ? ", bei Sonnenuntergang" : ""}. Ausfahren tust du.`, beschatten: `Fährt bei Sonne auf der Terrasse ab ${m.warm} °C aus und immer rechtzeitig ein.` }[m.stufe];
      const zu = (k) => !adm || !m.raus || this._rbBusy || (k === "beschatten" && !s.fertig && m.stufe !== k);
      const lauf = m.stufe === "beschatten" ? "" : s.an ? `<div class="mkl"><b>Probelauf: ${s.fertig ? "fertig" : `Tag ${Math.min(s.tage + 1, s.von)} von ${s.von}`}</b><div class="mkf" role="progressbar" aria-valuemin="0" aria-valuemax="${s.von}" aria-valuenow="${s.tage}"><i style="width:${Math.round(s.tage / s.von * 100)}%"></i></div><small>${s.fertig ? "„Beschatten“ ist jetzt frei." : `Bisher ${s.sonne} von ${s.braucht} Tagen mit Sonne. Gefahren wird nichts, Modul 6 schreibt nur auf.`}</small>${(s.liste || []).map((x) => `<div class="mkz"><span>${new Date(`${x.tag}T12:00`).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" })}</span><span>${x.er.map((r) => `${this._rbUhr(r[0])} bis ${r[1] ? `${this._rbUhr(r[1])}${r[2] ? `, ${esc(r[2])}` : ""}` : "jetzt"}`).join("<br>")}</span></div>`).join("")}</div>`
        : adm && m.raus ? `<div class="mkl"><b>Von selbst ausfahren</b><small>${!WE ? "Dafür braucht es einen eigenen Windmesser in Modul 9. Die Vorhersage allein reicht nicht." : !m.seite ? "Sag zuerst in den Einstellungen, wohin deine Terrasse zeigt." : `Vorher schreibt Modul 6 ${s.von || 14} Tage lang nur auf, wann es gefahren wäre. Danach entscheidest du.`}</small>${WE && m.seite ? `<button class="pillbtn" data-act="n2rbml" data-k="${esc(m.e)}">Probelauf starten</button>` : WE ? `<button class="pillbtn" data-act="n2rbme2" data-k="${esc(m.e)}">Einstellen</button>` : ""}</div>` : "";
      return `<div class="rbre"><div class="raz"><i aria-hidden="true">${this._gx("shutter", 28) || ""}</i><span><b>${esc(m.name)}</b><small>${m.raus ? u : "Die Fahrprobe fehlt noch."}</small></span></div><div class="rbsz"><div class="rasg rbsf" role="group" aria-label="${esc(m.name)}">${this.constructor.MK_ST.map(([k, n]) => `<button class="${m.stufe === k ? "on" : ""}${m.stufe === k && k !== "knoepfe" ? " st" : ""}" aria-pressed="${m.stufe === k}" data-act="n2rbms" data-k="${esc(m.e)}|${k}" ${zu(k) ? "disabled" : ""}>${n}</button>`).join("")}</div></div></div>${lauf}`;
    }).join("")}
      ${this._rbHin("Fällt Home Assistant, das Funknetz oder der Strom aus, fährt nichts ein. Ein Windwächter direkt am Antrieb schützt auch dann.", "warn")}</section>`;
  }
  /* Einstellungen einer Markise */
  _rbBlMk(B) {
    const x = B.f.markisen.find((y) => y.e === B.e), i = this._rbInfo(B.e), fe = (t, u, r) => `<div class="rbf2"><span>${t}${u ? `<small>${u}</small>` : ""}</span>${r}</div>`, sw = (k, t) => `<button class="sw ${x[k] !== false ? "on" : ""}" data-act="n2rbmks" data-k="${k}" aria-pressed="${x[k] !== false}" aria-label="${t}"></button>`;
    const zahl = (k, lo, hi, t) => `<input type="number" min="${lo}" max="${hi}" data-rbm="${k}" value="${x[k]}" inputmode="numeric" aria-label="${t}">`, W = this._rbD.mwetter || {}, tl = this._rbD.cfg.haus && this._rbD.cfg.haus.teile.find((y) => y.e === B.e), ri = this.constructor.RB_RI.find((y) => y[0] === x.seite);
    return [x.name || i.name, `<h4>Schutz</h4><div class="pnfr">${fe("Windwiderstandsklasse", "steht auf dem Typenschild oder in der Anleitung", this._rbAusw(this.constructor.MK_KL, x.klasse, `data-rbm="klasse"`, "Windwiderstandsklasse"))}
      ${x.klasse === "eigen" ? fe("Fährt ein ab, in km/h", "nie höher, als der Hersteller erlaubt", zahl("grenze", 15, 60, "Windgrenze in km/h")) : ""}
      ${fe("Bei Regen einfahren", x.typ === "unter" ? "Unter dem Dach bleibt das Tuch meist trocken. Dann kannst du das ausschalten" : "", sw("regen", "Bei Regen einfahren"))}${fe("Vor Gewitter einfahren", "eine Stunde vorher", sw("gewitter", "Vor Gewitter einfahren"))}${fe("Bei Sonnenuntergang einfahren", "", sw("abend", "Bei Sonnenuntergang einfahren"))}</div>
      ${!W.eigen ? this._rbHin("In Modul 9 ist kein Windmesser gewählt. Dann schützt nur die Vorhersage, und einzelne Böen bemerkt niemand.", "warn") : W.geschaetzt ? this._rbHin("Dein Sensor meldet nur den mittleren Wind. Modul 6 rechnet für Böen die Hälfte dazu. Besser ist ein Sensor für Böen.") : ""}
      <h4>Schatten</h4><div class="pnfr">${tl ? fe("Bauart", "Ändern unter „Haus einrichten“", `<b>${this._rbhNam(tl)}${tl.wo ? `, ${tl.wo}` : ""}</b>`) : fe("Bauart", "", this._rbAusw(this.constructor.MK_TYP, x.typ || "", `data-rbm="typ"`, "Bauart"))}${tl && tl.an ? fe("Zeigt nach", "Bestimmt der Platz an der Überdachung", `<b>${ri ? ri[1] : ""}</b>`) : fe(x.typ === "senk" ? "Wohin zeigt sie?" : "Wohin zeigt die Terrasse?", "", this._rbAusw([["", "bitte wählen"], ...this.constructor.RB_RI], x.seite, `data-rbm="seite"`, "Wohin zeigt die Terrasse?"))}
      ${fe("Ausfahren ab, in °C", "nur bei „Beschatten“", zahl("warm", 5, 30, "Ausfahren ab Grad"))}${i.stellung ? fe("So weit ausfahren, in %", "", zahl("weit", 30, 100, "So weit ausfahren")) : ""}</div>
      <div class="pnfr">${fe("Name", "", `<input type="text" data-rbm="name" value="${esc(x.name)}" maxlength="40" placeholder="${esc(i.name)}" aria-label="Name">`)}
      ${fe("Fahrprobe", x.raus ? "Gemacht" : "Fehlt noch", `<button class="pillbtn" data-act="n2rbmp" data-k="${esc(x.e)}">${x.raus ? "Wiederholen" : "Starten"}</button>`)}</div>`,
      `<button class="n2pek" data-act="n2rbhaupt">Zurück</button><button class="n2pek h" data-act="n2rbsave" ${this._rbBusy ? "disabled" : ""}>Speichern</button>`];
  }
  _rbBlMprobe(B) {
    const i = this._rbInfo(B.e), p = B.p, zu = B.was === "close";
    return [`Fahrprobe: ${i.name}`, !p ? `<p class="n2pes">${zu ? "Dann stand sie wohl schon am Anschlag. Jetzt fährt sie kurz in die andere Richtung." : "Die Markise fährt gleich ein kurzes Stück. Räum vorher alles weg, was im Weg steht, und sieh hin."}</p>${this._mkBild({ name: i.name, pos: 45, sonne: true, typ: (B.f.markisen.find((y) => y.e === B.e) || {}).typ })}<div class="n2pea"><button data-act="n2rbmpl" ${this._rbBusy ? "disabled" : ""}>${this._rbBusy ? "Sie fährt …" : "Kurz anfahren"}</button></div>`
      : `<p class="n2pes">Was hast du gesehen?${p.haelt ? "" : " Dieser Antrieb kann nicht anhalten, er fährt ganz durch."}</p><div class="n2pea"><button data-act="n2rbmpa" data-k="raus">Sie fuhr aus</button><button data-act="n2rbmpa" data-k="rein">Sie fuhr ein</button><button data-act="n2rbmpa" data-k="nichts">Es ist nichts passiert</button></div>`, `<button class="n2pek" data-act="n2rbzu">Später</button>`];
  }
  _mkOeffne(e, art = "mk") { if (!this._rbB) this._rbOeffne(); const B = this._rbB; if (!B) return; Object.assign(B, { art, e, p: null, was: "open", fehler: "" }); this._rbNeu(); }
  _mkAct(a, k) {
    const B = this._rbB;
    if (a === "n2rbmf") { const [e, z] = k.split("|"); this._rbTun("markise_fahren", { e, ziel: +z }, e); return true; }
    if (a === "n2rbmst") { this._rbTun("markise_stopp", { e: k }, k); return true; }
    if (a === "n2rbmfr") { this._rbTun("markise_frei", { e: k }, k); return true; }
    if (!["n2rbms", "n2rbml", "n2rbme2", "n2rbmp", "n2rbmpl", "n2rbmpa", "n2rbmks", "n2rbmw"].includes(a)) return false;
    if (!this._admin()) return true;
    if (a === "n2rbms") { const [e, s] = k.split("|"); this._rbTun("einstellen", { markisen: this._rbD.cfg.markisen.map((m) => (m.e === e ? { ...m, stufe: s } : m)) }); return true; }
    if (a === "n2rbml") { this._rbTun("markise_lauf", { e: k }).then((r) => { if (r) this._n2SaMeldung("Probelauf läuft"); }); return true; }
    if (a === "n2rbme2") { this._mkOeffne(k); return true; }
    if (a === "n2rbmp") { if (B) this._rbSichern().then((r) => { if (r && this._rbB === B) this._mkOeffne(k, "mprobe"); }); else this._mkOeffne(k, "mprobe"); return true; }
    if (!B) return true;
    if (a === "n2rbmks") { const x = B.f.markisen.find((y) => y.e === B.e); x[k] = x[k] === false; this._rbNeu(); }
    else if (a === "n2rbmw") { const i = B.f.markisen.findIndex((x) => x.e === k); if (i >= 0) B.f.markisen.splice(i, 1); else if (B.f.markisen.length >= 6) B.fehler = "Mehr als sechs Markisen gehen nicht."; else B.f.markisen.push({ e: k, name: "", typ: "", klasse: "?", regen: true, gewitter: true, abend: true, seite: "", warm: 18, weit: 100, stufe: "knoepfe", raus: "" }); this._rbNeu(); }
    else if (a === "n2rbmpl") this._rbTun("markise_probe", { e: B.e, was: B.was || "open" }).then((r) => { if (r && this._rbB === B) { B.p = r.ergebnis; this._rbNeu(); } });
    else if (a === "n2rbmpa") this._rbTun("markise_probe_antwort", { e: B.e, sah: k }).then((r) => {
      if (!r || this._rbB !== B) return; const E = r.ergebnis || {}; B.f = JSON.parse(JSON.stringify(r.stand.cfg)); B.p = null;
      if (E.fertig) { B.art = "mk"; this._n2SaMeldung("Fahrprobe fertig"); } else if (E.naechste) B.was = E.naechste; else { B.was = "open"; B.fehler = "Prüfe, ob der Antrieb Strom hat und in Home Assistant fährt."; }
      this._rbNeu();
    });
    return true;
  }
  /* Tablet: nur einfahren und stoppen. Ausfahren soll niemand, der die Terrasse nicht sieht. */
  _tm2Mk(D) {
    const M = this._mkL(D), m = M.find((x) => x.faehrt || x.pos == null || x.pos > 3) || M[0]; if (!m) return ""; const c = this._mkChip(m), drin = m.pos != null && m.pos <= 3 && !m.faehrt;
    return `<div class="mkr"><span><b>${esc(m.name)}</b><small>${esc(m.faehrt ? this._mkSatz(m) : `${this._mkSt(m.pos, m)}, ${c[1]}`)}</small></span>${m.faehrt && m.halt ? `<button class="rbk halt" data-act="n2rbmst" data-k="${esc(m.e)}">Stopp</button>` : `<button class="rbk" data-act="n2rbmf" data-k="${esc(m.e)}|0" ${!m.da || !m.raus || drin || this._rbBusy === m.e ? "disabled" : ""}>Einfahren</button>`}</div>`;
  }
  /* Suche: Befehle für Rollläden und Markise */
  _rbBefehle(B, C, sym) {
    if (!this._stIsOn(MODS.find((x) => x.id === "rb"))) return; const D = this._rbD; if (!D || !D.laeden) { try { this._rbAbo(); } catch (_) { /* noch nicht da */ } return; }
    const L = D.laeden.filter((x) => x.probe), auf = ["auf", "offnen", "hoch", "oben", "aufmachen"], zu = ["zu", "schliess", "runter", "unten", "herunter", "zumachen"], W = (t) => ` ${t} `, ri = (t) => (zu.some((w) => W(t).includes(` ${w}`)) ? 100 : auf.some((w) => W(t).includes(` ${w}`)) ? 0 : null);
    const nm = (s) => (B.norm ? B.norm(s) : String(s).toLowerCase()), beh = ["rollladen", "rolladen", "rollo", "jalousie", "raffstore"], tun = (act, daten) => this._rbTun(act, daten).then((r) => { if (!r) throw new Error((this._rbE && this._rbE.text) || "Das hat nicht geklappt."); return r; });
    if (L.length) {
      C.push({ id: "rb_alle", modul: "rb", symbol: sym("shutter", "blinds"), knopf: "Fahren", beispiel: "Alle Rollläden zu", passt: (t) => { const n = nm(t), z = ri(n); return z != null && !/\d/.test(n) && n.includes("alle") && beh.some((b) => n.includes(b)) ? { z } : null; },
        titel: (p) => `Alle Rollläden ${p.z ? "schließen" : "öffnen"}`, vorschau: async (p) => { const o = p.z ? L.filter((x) => x.tuer && x.offen !== false) : []; return { zeilen: [["Rollläden", String(L.length)], ["Ziel", p.z ? "ganz zu" : "ganz offen"]], hinweis: o.length ? `${o.map((x) => x.name).join(", ")}: Die Tür ist offen und bleibt oben.` : "Was gerade nicht fahren darf, bleibt stehen und wird genannt." }; },
        aus: async (p) => { const r = (await tun("alle", { ziel: p.z ? "zu" : "auf" })).ergebnis || {}; return r.nicht && r.nicht.length ? `${r.ok} fahren, nicht gefahren: ${r.nicht.map((x) => x.name).join(", ")}` : `Alle Rollläden ${p.z ? "schließen" : "öffnen"}`; } });
      C.push({ id: "rb_einer", modul: "rb", symbol: sym("shutter", "blinds"), knopf: "Fahren", beispiel: `${L[0].name} ${L[0].zu > 50 ? "auf" : "zu"}`,
        passt: (t) => { const n = nm(t), z = ri(n); if (z == null || n.includes("alle") || /\d|licht|lampe|heiz|grad|temperatur|fenster/.test(n)) return null; const T = L.filter((x) => [x.name, x.raum].some((s) => s && nm(s).length > 2 && W(n).includes(` ${nm(s)} `))), x = T.length === 1 ? T[0] : beh.some((b) => n.includes(b)) || T.length ? T.find((y) => W(n).includes(` ${nm(y.name)} `)) : null; return x ? { e: x.e, n: x.name, z } : null; },
        titel: (p) => `${p.n} ${p.z ? "schließen" : "öffnen"}`, vorschau: async (p) => { const x = this._rbD.laeden.find((y) => y.e === p.e) || {}; return { zeilen: [["Jetzt", this._rbSt(x.zu)], ["Ziel", p.z ? "zu" : "offen"]], hinweis: x.tuer && x.offen && p.z ? "Die Tür ist offen. Modul 6 fährt dann nicht." : "" }; },
        aus: async (p) => { await tun("fahren", { e: p.e, ziel: p.z }); return `${p.n} ${p.z ? "schließt" : "öffnet"}`; }, zurueck: async (p) => { await tun("stopp", { e: p.e }); } });
    }
    const M = this._mkL(D).filter((m) => m.raus && m.da);
    if (M.length) C.push({ id: "rb_markise", modul: "rb", symbol: sym("shutter", "blinds"), knopf: "Einfahren", beispiel: "Markise einfahren", passt: (t) => { const n = nm(t); return n.includes("markise") && ["ein", "rein", "zu"].some((w) => W(n).includes(` ${w}`)) ? {} : null; },
      titel: () => "Markise einfahren", vorschau: async () => ({ zeilen: M.map((m) => [m.name, this._mkSt(m.pos, m)]) }), aus: async () => { for (const m of M) await tun("markise_fahren", { e: m.e, ziel: 0 }); return "Markise fährt ein"; } });
  }
