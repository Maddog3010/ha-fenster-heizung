  /* ================= next2 N4.4a: Modul 1 Fenster & Heizung in der Schablone =================
     Hauptbild sind die Räume (bisherige Raumkarten, mit allen Tasten). Details: Zeitleiste für einen
     gewählten Raum (Verlauf 12 Std., jetzt, geplant), der Heizplan dieses Raums für heute und die Pausenzeit der letzten
     14 Tage. Seitenspalte: Anwesenheit, PV-Heizer, „Verbunden mit“, Tipp. Im Anpassen-Modus und im Tablet-Modus bleibt die
     bisherige Seite (Karten verschieben); Grundriss, Bericht, Entfeuchter und Messräume folgen in N4.4b. */
  _n2FhAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit; }
  _n2FhRaum(rooms) {
    const st = rooms.map((r) => ({ r, s: this._rkState(r) })), gew = st.find((x) => x.r.id === this._n2FhR);
    if (gew) return gew;
    return st.find((x) => x.s.anyOpen) || st.find((x) => x.r.mode === "heizung_pausiert") || st.find((x) => x.s.heating) || st[0];
  }
  _n2FhPlan(s) {
    /* Heizplan heute als Band 0–24 Uhr: jede Stufe mit ihrer Temperatur */
    if (!s.planOn || !(s.pts || []).length) return `<div class="mut sm">Für diesen Raum ist kein Heizplan eingeschaltet. Der Plan steht in den Raumeinstellungen.</div>`;
    const d = s.today * 1440, pts = [...s.pts].sort((a, b) => a.w - b.w), vor = [...pts].reverse().find((p) => p.w <= d) || pts[pts.length - 1];
    const heute = pts.filter((p) => p.w > d && p.w < d + 1440), stufen = [{ m: 0, t: vor.t }, ...heute.map((p) => ({ m: p.w - d, t: p.t }))];
    const lo = Math.min(...stufen.map((x) => x.t)), hi = Math.max(...stufen.map((x) => x.t)), col = (t) => (hi - lo < 0.1 ? "#2dd4bf" : `color-mix(in srgb, #fb923c ${Math.round((t - lo) / (hi - lo) * 100)}%, #60a5fa)`);
    const jetzt = s.now - d, segs = stufen.map((x, i) => { const bis = i + 1 < stufen.length ? stufen[i + 1].m : 1440; return `<i style="left:${x.m / 14.4}%;width:${(bis - x.m) / 14.4}%;background:${col(x.t)}" title="${fmtT(x.m)}–${fmtT(bis % 1440)} · ${num(x.t, 1)} °C"><b>${num(x.t, 1)}°</b></i>`; }).join("");
    const liste = stufen.map((x) => `<span><time>${fmtT(x.m)}</time> ${num(x.t, 1)} °C</span>`).join("");
    return `<div class="n2fhp" role="img" aria-label="Heizplan heute: ${stufen.map((x) => `${fmtT(x.m)} ${num(x.t, 1)} Grad`).join(", ")}">${segs}${jetzt >= 0 && jetzt < 1440 ? `<em style="left:${jetzt / 14.4}%"></em>` : ""}</div>
      <div class="n2fhs" aria-hidden="true"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div><div class="n2fhl">${liste}</div>`;
  }
  _n2FhBericht(adm) {
    /* Heizer-Bericht: letzte 7 Tage als Säulen (Netz + PV), je Raum heutige Heizenergie und Tasten zum Tagesbericht */
    const rs = this._htrRooms(); if (!rs.length) return "";
    const today = this._isoDay(0), days = Array.from({ length: 7 }, (_, i) => this._isoDay(i - 6)), wd = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "");
    const kw = (r, iso) => (iso === today ? Number(r.htr.heute_kwh) || 0 : r.htr.verlauf && r.htr.verlauf[iso] ? Number(r.htr.verlauf[iso][0]) || 0 : 0), pvd = (r, iso) => (iso === today ? Number(r.htr.heute_pv_kwh) || 0 : r.htr.verlauf && r.htr.verlauf[iso] ? Number(r.htr.verlauf[iso][1]) || 0 : 0);
    const tot = days.map((d) => rs.reduce((a, r) => a + kw(r, d), 0)), pv = days.map((d) => rs.reduce((a, r) => a + pvd(r, d), 0)), mx = Math.max(0.1, ...tot), sum = tot.reduce((a, b) => a + b, 0), pvs = pv.reduce((a, b) => a + b, 0);
    const bars = days.map((d, i) => `<div class="n2fhb" title="${wd(d)} · ${num(tot[i], 1)} kWh, davon ${num(pv[i], 1)} kWh PV"><span class="n2fhbs"><i class="pv" style="height:${pv[i] / mx * 100}%"></i><i class="ne" style="height:${Math.max(0, tot[i] - pv[i]) / mx * 100}%"></i></span><em>${d === today ? "heute" : wd(d)}</em></div>`).join("");
    const rows = rs.map((r) => `<div class="n2fhz"><span class="n2fhzn"><i style="background:${r.color}"></i>${esc(r.name)}</span><span>${num(Number(r.htr.heute_kwh) || 0, 1)} kWh heute</span><button class="lnk" data-act="hrep" data-id="${esc(r.id)}">Tagesbericht ›</button></div>`).join("");
    return `<sw-karte slot="details" titel="Heizer-Bericht · 7 Tage"><button slot="aktion" class="lnk" data-act="hrepall">Alle Räume ›</button>
      <div class="n2fhbz"><b>${num(sum, 1)}</b> kWh gesamt${pvs > 0 ? ` · <b>${num(pvs, 1)}</b> kWh davon aus PV (${Math.round(pvs / Math.max(0.01, sum) * 100)} %)` : ""}</div>
      <div class="n2fhbd" role="img" aria-label="Heizenergie der letzten 7 Tage: ${days.map((d, i) => `${wd(d)} ${num(tot[i], 1)} kWh`).join(", ")}">${bars}</div>
      <div class="n2fhlg"><span><i class="pv"></i>PV-Überschuss</span><span><i class="ne"></i>Netz</span></div>${rows}</sw-karte>`;
  }
  _n2FhEntf() {
    /* Luftentfeuchter: eigene Karte mit allen Geräten (Standort, Tank, Warum), statt im Raumbild versteckt */
    const L = this._lfDevs(); if (!L.length) return "";
    return `<sw-karte slot="details" titel="Luftentfeuchter · ${L.length}"><div class="n2fhe">${L.map((d) => this._lfBox1(d)).join("")}</div></sw-karte>`;
  }
  _n2FhPage(o) {
    const { rooms, sum, amt, F, paused, adm } = o, J = (x) => esc(JSON.stringify(x));
    const S = rooms.map((r) => ({ r, s: this._rkState(r) })), offen = S.filter((x) => x.s.anyOpen), heizt = S.filter((x) => x.s.heating);
    const bil = [
      { titel: `Heute gespart`, wert: num(amt("day"), 2), einheit: F.label, art: "gut", vergleich: `Monat ${num(amt("month"), 1)} · Jahr ${num(amt("year"), 0)} ${unitOf(F)}` },
      { titel: "Pausiert heute", wert: num(sum("day", "min")), einheit: "Min.", art: "info", vergleich: `${paused} von ${rooms.length} ${rooms.length === 1 ? "Raum" : "Räumen"} gerade pausiert` },
      { titel: "Fenster offen", wert: String(offen.length), einheit: "", art: offen.length ? "warnung" : "gut", vergleich: offen.length ? offen.map((x) => x.r.name).slice(0, 2).join(", ") + (offen.length > 2 ? " …" : "") : "alle zu" },
      { titel: "Wärme heute", wert: num(sum("day", "kwh"), 1), einheit: "kWh", art: "warnung", vergleich: heizt.length ? `${heizt.length} ${heizt.length === 1 ? "Raum heizt" : "Räume heizen"} gerade` : "kein Raum heizt gerade" },
    ];
    const satz = offen.length ? `${offen.length === 1 ? `${offen[0].r.name}: Fenster offen` : `${offen.length} Räume mit offenem Fenster`} – ${offen.some((x) => x.r.mode === "heizung_pausiert") ? "die Heizung pausiert dort" : "Heizung prüft gleich"}. Heute ${num(amt("day"), 2)} ${F.label} gespart.`
      : `Alle Fenster zu, ${rooms.length} ${rooms.length === 1 ? "Raum regelt" : "Räume regeln"} normal. Heute ${num(amt("day"), 2)} ${F.label} gespart.`;
    /* Warum gerade so? – ein Raum, Wahl über Chips */
    const W = this._n2FhRaum(rooms), zl = W ? (() => { let h = this._zlHtml(W.r); const i = h.lastIndexOf('<div class="lsec">'); if (i > 0) h = h.slice(0, i); return h.replace(/^<div class="lsec">[^]*?<\/div>/, ""); })() : "";
    const chips = rooms.map((r) => `<button class="n2fhc${W && W.r.id === r.id ? " on" : ""}" data-act="fhwahl" data-k="${esc(r.id)}" aria-pressed="${W && W.r.id === r.id}">${esc(r.name)}</button>`).join("");
    const warum = W ? `<sw-karte slot="details" titel="Zeitleiste · ${esc(W.r.name)}"><button slot="aktion" class="lnk" data-act="why" data-id="${esc(W.r.id)}">Alle Gründe ›</button><div class="n2fhcs" role="group" aria-label="Raum wählen">${chips}</div>${zl || `<div class="mut sm">Die Zeitleiste gibt es mit den neuen Raumkarten.</div>`}</sw-karte>` : "";
    const plan = W ? `<sw-karte slot="details" titel="Heizplan heute · ${esc(W.r.name)}">${adm ? `<button slot="aktion" class="lnk" data-act="plan" data-id="${esc(W.r.id)}">Wochenplan ›</button>` : ""}${this._n2FhPlan(W.s)}</sw-karte>` : "";
    const cr = [...rooms].sort((a, b) => a.ci - b.ci);
    const chart = `<sw-karte slot="details" titel="Pausenzeit pro Tag · letzte 14 Tage" style="grid-column:1/-1">${this._chart(cr)}<div class="legend">${cr.map((r) => `<span><i style="background:${r.color}"></i>${esc(r.name)}</span>`).join("")}</div></sw-karte>`;
    let tipp = "";
    const lang = offen.find((x) => Date.now() >= x.s.since + ventMin(this._out().t) * 60000);
    if (lang) tipp = `${lang.r.name}: ${ventMin(this._out().t)} Minuten Lüften reichen bei ${this._out().t != null ? num(this._out().t, 0) + " °C draußen" : "dieser Außentemperatur"} – jetzt schließen spart Wärme.`;
    else if (!offen.length && this._out().t != null && this._out().t < 5) tipp = `Bei ${num(this._out().t, 0)} °C draußen reichen ${ventMin(this._out().t)} Minuten Stoßlüften – kurz und weit öffnen statt kippen.`;
    const verb = this._n2Verbunden([["wx", "weather", "liefert"], ["lu", "fan", "nutzt"], ["en", "energyMix", "liefert"], ["wp", "heatpump", "nutzt"], ["sf", "smoke", ""], ["ra", "flat", "legt die Räume an"]]);
    const pres = this._presenceCard(), pv = this._pvBlock();
    return `<sw-modulseite class="n2fh" modul="fh" symbol="radiator" titel="Fenster &amp; Heizung" satz="${esc(satz)}" ${adm ? `einstellungen data-n2act="mdst"` : ""}>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      <sw-karte titel="Räume · ${rooms.length}"><div class="n2fhr">${this._lfLocCard()}${this._groupsHtml(rooms)}</div></sw-karte>
      ${this._koPlan("fh", 'slot="bilanz"')}${this._koLueften(rooms)}${this._koVorheizen(rooms)}${warum}${plan}${this._n2FhEntf()}${this._n2FhBericht(adm)}${chart}
      ${this._n2PeModul("fh")}${pres ? `<div slot="seite" class="n2fhk">${pres}</div>` : ""}${pv ? `<div slot="seite" class="n2fhk">${pv}</div>` : ""}
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      ${tipp ? `<sw-tipp slot="seite">${esc(tipp)}</sw-tipp>` : ""}
    </sw-modulseite>`;
  }
