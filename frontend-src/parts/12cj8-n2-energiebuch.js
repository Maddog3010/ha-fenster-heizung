  /* ================= next2 E1: Energiebuch (Kosten nach Modulen) =================
     Eigene Seite ohne Modulnummer: was jedes Modul an Netzstrom gekostet hat, dazu das übrige Haus, damit die Summe dem Hausanschluss
     entspricht (energiebuch_module.py). Nur Netzstrom kostet, jede kWh zählt einmal. Auswertung in 12cj8b, Buchungen in 12cj8c, PDF in 12cj9. */
  static EB_Z = { ev: ["Auto", "car", "Modul 8", "#60a5fa"], gs: ["Geräte", "plug", "Modul 4", "#a78bfa"], fh: ["Heizung und Luft", "radiator", "Modul 1", "#fb923c"], ww: ["Warmwasser", "boiler", "Modul 2", "#38bdf8"], ef: ["Weitere Geräte", "flow", "Modul 19", "#f0abfc"], bt: ["Akku aus dem Netz geladen", "battery", "Modul 13", "#34d399"], rest: ["Übriges Haus", "house", "", "#94a3b8"], wk: ["Weitere Kosten", "euro", "", "#fbbf24"] };
  static EB_K = ["ev", "gs", "fh", "ww", "ef", "bt", "rest"];   /* Reihenfolge der Tageswerte (sicht) */
  static EB_SATZ = { ev: "Das Auto hat", gs: "Die Geräte haben", fh: "Heizung und Luft haben", ww: "Das Warmwasser hat", ef: "Die weiteren Geräte haben", bt: "Das Laden des Akkus hat" };
  static EB_WK = { strom: "bolt", einspeisung: "sun", gas: "flame", wasser: "water", gebuehr: "euro", weg: "wallbox", tanken: "car", auto: "car", vorrat: "store", wartung: "wrench", muell: "bin" };
  _ebS() { return this._ebSt || (this._ebSt = { range: "month", off: 0, sel: -1, auf: {}, c: {} }); }
  _n2EbAn() { return this._n2SchabloneAn(); }
  _ebEur(v) { return `${num(v, 2)} €`; }
  _ebKwh(v) { return `${num(v, v >= 100 ? 0 : 1)} kWh`; }
  _ebLade(P) {
    const S = this._ebS(), R = this._efPer(P), k = `${P.range}:${P.off}:${this._ebIso(R.s)}`, x = S.c[k];
    if (x && (x.busy || Date.now() - x.t < 120000)) return x.v;
    S.c[k] = { v: x && x.v, t: Date.now(), busy: true };
    this._hass.callWS({ type: "fenster_heizung/energiebuch_get", start: this._ebIso(R.s), end: this._ebIso(R.e) }).then((v) => { S.c[k] = { v, t: Date.now() }; })
      .catch((e) => { S.c[k] = { v: x && x.v ? x.v : { fehler: (e && e.message) || "nicht verfügbar" }, t: Date.now() - 105000 }; })   /* nach 15 s noch einmal */
      .finally(() => { if (!this._modal && ["eb", "st"].includes(this._mdActive())) this._render(); });
    return S.c[k].v;
  }
  /* Zeilen mit Anteil, größte zuerst, das übrige Haus zuletzt */
  _ebZeilen(D) {
    const X = this.constructor.EB_Z, sum = Math.max(0.0001, D.zeilen.reduce((a, z) => a + z.eur, 0) + D.rest.eur);
    const L = D.zeilen.filter((z) => z.kwh > 0.05 || Math.abs(z.eur) > 0.005).sort((a, b) => b.eur - a.eur);
    if (D.rest.kwh > 0.05 || D.rest.eur > 0.005) L.push({ id: "rest", kwh: D.rest.kwh, eur: D.rest.eur, teile: [] });
    return L.map((z) => { const [name, sym, nr, f] = X[z.id]; return { ...z, sym, nr, f, name: z.id === "bt" && D.entg ? "Akku geladen" : z.id === "ev" && z.teile.length === 1 && !/^unbekannt/i.test(z.teile[0].name) ? `Auto (${z.teile[0].name})` : name, p: Math.max(0, z.eur) / sum * 100 }; });
  }
  _ebProz(p) { return p > 0 && p < 1 ? "unter 1 %" : `${Math.round(p)} %`; }
  _ebSatz(D, L, lbl) {
    const m = L.filter((z) => z.id !== "rest")[0];
    if (!m || m.p < 5) return `${lbl}: ${this._ebEur(D.haus.bez - D.haus.ver)} für Strom.`;
    return `${lbl}: ${this.constructor.EB_SATZ[m.id]} ${this._ebProz(m.p)} der Stromkosten verursacht.`;
  }
  _ebBild(t, id) { return ["ef", "fh", "ww"].includes(id) ? this._efxImg(t.bild, { on: true }) : this._gx(this._gxAlt(this._gsTyp({ typ: t.bild, name: t.name })) || "plug", 26) || ""; }   /* wie Modul 4: ohne gewählten Typ zählt der Name */
  _ebKarte(D, L) {
    const S = this._ebS(), ids = this._mdList().map((m) => m.id), offen = (z) => (S.auf[z.id] == null ? !this._narrow && z.teile.length <= 6 : S.auf[z.id]);
    const zeile = (z) => {
      const viele = z.teile.length > 1, a = viele && offen(z), u = [];
      if (z.id === "rest") u.push("alles ohne eigene Messung"); else if (z.id === "bt") u.push("nützt später dem ganzen Haus"); else if (z.id !== "ev" && z.teile.length === 1) u.push(esc(z.teile[0].name));
      if (z.vor > 0.05) u.push(`${this._ebKwh(z.vor)} gehören zu einer Ladung, die davor begann. Der Ladenachweis zählt sie am Starttag.`);
      return `<div class="ebz" style="--f:${z.f}"><i aria-hidden="true">${this._gx(z.sym, 36) || ""}</i><div class="t"><span><b>${esc(z.name)}</b>${z.nr && ids.includes(z.id) ? `<button class="ebm" data-act="mdgo" data-k="${z.id}" aria-label="${esc(z.nr)} öffnen">${z.nr} ›</button>` : ""}${viele ? `<button class="ebauf" data-act="n2ebauf" data-k="${z.id}" aria-expanded="${a}">${a ? "weniger" : `${z.teile.length} ${z.id === "ev" ? "Fahrzeuge" : "Geräte"}`}</button>` : ""}</span>${u.map((x) => `<small>${x}</small>`).join("")}<div class="ebb"><i style="width:${Math.max(z.p > 0 ? 0.8 : 0, z.p).toFixed(1)}%"></i></div></div><div class="z k"><b>${this._ebKwh(z.kwh)}</b><small>aus dem Netz</small></div><div class="z"><b>${this._ebEur(z.eur)}</b><small>${this._ebProz(z.p)}</small></div></div>${a ? z.teile.map((t) => `<div class="ebz u"><i aria-hidden="true">${z.id === "ev" ? "" : this._ebBild(t, z.id)}</i><div class="t"><b>${esc(t.name)}</b></div><div class="z k"><b>${this._ebKwh(t.kwh)}</b></div><div class="z"><b>${this._ebEur(t.eur)}</b></div></div>`).join("") : ""}`;
    };
    const H = D.haus, hin = [];
    if (H.entg > 0.005) hin.push(["n", "info", `Darin stecken ${this._ebEur(H.entg)} entgangene Vergütung: So viel hätte der eigene Solarstrom beim Einspeisen gebracht.`]);
    if (D.mehr) hin.push(["w", "alert", `Die Module messen zusammen ${this._ebEur(D.mehr)} mehr, als am Hausanschluss ankam. Meist zählt ein Gerät doppelt, oder ein Sensor misst zu viel.`]);
    else hin.push(["", "check", `Die Summe geht auf: Alle Zeilen zusammen ergeben den Bezug am Hausanschluss${H.entg > 0.005 ? " und die entgangene Vergütung" : ""}.`]);
    if (D.ohne) hin.push(["n", "info", `An ${D.ohne} ${D.ohne === 1 ? "Tag" : "Tagen"} fehlt der Wert des ganzen Hauses. Dort zählen nur die Module.`]);
    if (H.offen > 0.3) hin.push(["n", "info", `Für ${this._ebKwh(H.offen)} ist kein Preis bekannt. Sie fehlen in den Kosten.`]);
    if (H.est > Math.max(0.3, H.use * 0.01)) hin.push(["n", "info", `${this._ebKwh(H.est)} sind geschätzt: Dort gilt der Schnitt des Tages.`]);
    return `<section class="card"><h3 class="pnh">Wofür du bezahlt hast<small>Strom aus dem Netz</small></h3>${L.map(zeile).join("")}<div class="ebz s"><i></i><div class="t"><b>Strom aus dem Netz</b></div><div class="z k"><b>${this._ebKwh(H.imp)}</b></div><div class="z"><b>${this._ebEur(H.bez)}</b></div></div>${H.entg > 0.005 ? `<div class="ebz w"><i></i><div class="t"><b>Entgangene Vergütung</b></div><div class="z"><b>${this._ebEur(H.entg)}</b></div></div>` : ""}
      ${hin.map(([c, g, t]) => `<div class="ebok ${c}">${ic(g, 18)}<span>${t}</span></div>`).join("")}</section>`;
  }
  /* Säulen: je Tag, im Jahr je Monat, an einem Tag das ganze Haus je Stunde */
  _ebSaeulen(D, P, R) {
    const X = this.constructor.EB_Z, K = this.constructor.EB_K, S = this._ebS(), jahr = P.range === "year", tag = P.range === "day";
    let B;
    if (tag) B = (D.stunden || []).map((v, i) => ({ l: `${i}–${i + 1} Uhr`, x: i % 6 === 0 ? i : "", w: [0, 0, 0, 0, 0, 0, Math.max(0, v || 0)] }));
    else if (jahr) { B = Array.from({ length: 12 }, (_, i) => ({ l: new Date(2026, i, 1).toLocaleDateString("de-DE", { month: "long" }), x: new Date(2026, i, 1).toLocaleDateString("de-DE", { month: "narrow" }), w: K.map(() => 0) })); D.tage.forEach((t) => t.w.forEach((v, j) => { B[+t.d.slice(5, 7) - 1].w[j] += v; })); }
    else { const by = {}; D.tage.forEach((t) => { by[t.d] = t; }); B = Array.from({ length: R.n }, (_, i) => { const d = new Date(R.s.getFullYear(), R.s.getMonth(), R.s.getDate() + i), t = by[this._ebIso(d)]; return { l: d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" }), x: P.range === "week" ? d.toLocaleDateString("de-DE", { weekday: "short" }) : i % 5 === 0 ? i + 1 : "", w: t ? t.w : K.map(() => 0) }; }); }
    const sum = (b) => b.w.reduce((a, v) => a + Math.max(0, v), 0), mx = Math.max(0.01, ...B.map(sum)), s = B[S.sel], da = K.filter((_, j) => B.some((b) => b.w[j] > 0.005)), top = B.reduce((a, b) => (sum(b) > sum(a) ? b : a), B[0]);
    if (!B.some((b) => sum(b) > 0.005) || (!jahr && D.tage.some((t) => t.mon))) return "";   /* aufgehobene Monate kennen keine Tage */
    return `<section class="card"><h3 class="pnh">Kosten pro ${tag ? "Stunde" : jahr ? "Monat" : "Tag"}<small>am teuersten: ${esc(top.l)}</small></h3><div class="ebc${s ? " w" : ""}">${B.map((b, i) => `<button class="${i === S.sel ? "on" : ""}" data-act="n2ebsel" data-k="${i}" aria-label="${esc(b.l)}: ${this._ebEur(sum(b))}"><span style="height:${(sum(b) / mx * 100).toFixed(1)}%">${b.w.map((v, j) => (v > 0 ? `<i style="--f:${X[K[j]][3]};height:${(v / sum(b) * 100).toFixed(2)}%"></i>` : "")).join("")}</span></button>`).join("")}</div><div class="ebx" aria-hidden="true">${B.map((b) => `<span>${b.x}</span>`).join("")}</div>
      ${tag ? "" : `<div class="ebl">${da.map((k) => `<span style="--f:${X[k][3]}"><i></i>${{ bt: "Akku laden" }[k] || X[k][0]}</span>`).join("")}</div>`}
      <div class="ebd" role="status">${s ? `<b>${esc(s.l)}: ${this._ebEur(sum(s))}</b>${tag ? "" : s.w.map((v, j) => (v > 0.005 ? ` · ${{ bt: "Akku laden" }[K[j]] || X[K[j]][0]} ${this._ebEur(v)}` : "")).join("")}` : "Tippe auf eine Säule für die Beträge."}</div></section>`;
  }
  /* E4: Kosten, die nicht über den Stromzähler laufen (Module 15, 17, 20) */
  _ebWeitere(D) {
    const W = D.weitere || [], ids = this._mdList().map((m) => m.id), NR = { abrechnung: "Modul 20", wa: "Modul 15", mu: "Modul 17" }, ab = ids.includes("abrechnung");
    if (!W.length) return ab ? `<section class="card"><h3 class="pnh">Weitere Kosten</h3><div class="n2leer">Grundpreis, Gas, Wasser und Tanken zählen hier mit, sobald sie in Modul 20 stehen. <button class="lnk" data-act="mdgo" data-k="abrechnung">Modul 20 öffnen</button></div></section>` : "";
    const s = W.reduce((a, w) => a + w.eur, 0), H = D.haus;
    return `<section class="card"><h3 class="pnh">Weitere Kosten<small>nicht über den Stromzähler</small></h3>${W.map((w) => `<div class="ebz w"><i aria-hidden="true">${this._gx(this.constructor.EB_WK[w.id] || "euro", 32) || ""}</i><div class="t"><span><b>${esc(w.name)}</b>${ids.includes(w.modul) ? `<button class="ebm" data-act="mdgo" data-k="${w.modul}" aria-label="${NR[w.modul]} öffnen">${NR[w.modul]} ›</button>` : ""}</span>${((t) => (t ? `<small>${t}</small>` : ""))(this._ebEst(w) || (w.eur < 0 && w.id === "strom" ? "Abzüge im Vertrag sind höher als der Grundpreis" : ""))}</div><div class="z"><b>${this._ebEur(w.eur)}</b></div></div>`).join("")}
      <div class="ebz w s"><i></i><div class="t"><b>Weitere Kosten</b></div><div class="z"><b>${this._ebEur(s)}</b></div></div><div class="ebz w s"><i></i><div class="t"><b>Alles zusammen</b><small>mit Strom, Vergütung abgezogen</small></div><div class="z"><b>${this._ebEur(H.bez - H.ver + s)}</b></div></div></section>`;
  }
  _ebEst(w) { return w.seit ? `geschätzt seit dem letzten Zählerstand am ${new Date(w.seit + "T12:00:00").toLocaleDateString("de-DE")}` : w.est ? "Verbrauch zwischen zwei Zählerständen gleichmäßig verteilt" : ""; }
  _ebNav(lbl) {
    const S = this._ebS();
    return `<div class="ebk"><span class="rasg" role="group" aria-label="Zeitraum">${[["day", "Tag"], ["week", "Woche"], ["month", "Monat"], ["year", "Jahr"]].map(([k, t]) => `<button class="${S.range === k ? "on" : ""}" aria-pressed="${S.range === k}" data-act="n2ebrng" data-k="${k}">${t}</button>`).join("")}</span><span class="ebn"><button data-act="n2eboff" data-k="-1" aria-label="Zurück">‹</button><b>${esc(lbl)}</b><button data-act="n2eboff" data-k="1" aria-label="Weiter" ${S.off >= 0 ? "disabled" : ""}>›</button></span></div>`;
  }
  /* Karte auf „Heute“: der laufende Monat, das Teuerste zuerst */
  _ebHeute() {
    const D = this._ebLade({ range: "month", off: 0 }); if (!D || D.fehler || !D.haus) return "";
    const L = this._ebZeilen(D), s = (D.weitere || []).reduce((a, w) => a + w.eur, 0), H = D.haus, e = (v) => `${num(v, 2)} €`; if (!L.length && s < 0.005) return "";
    const z = (f, n, v) => `<div style="display:flex;align-items:center;gap:9px;padding:5px 0;font:500 14px var(--sw-schrift-familie);color:var(--sw-text)"><i style="width:10px;height:10px;border-radius:3px;flex:none;background:${f}"></i><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${n}</span><b style="font-variant-numeric:tabular-nums">${e(v)}</b></div>`;
const li = "border-top:1px solid var(--sw-linie);margin-top:8px;padding-top:8px", W = (D.weitere || []).slice(0, 2).filter((w) => w.eur > 0.005).map((w) => `${esc(w.name)} ${e(w.eur)}`).join(", ");
    return `<div style="font:700 26px/1.2 var(--sw-schrift-familie);color:var(--sw-text)">${e(H.bez - H.ver)}</div><div style="font:500 13px var(--sw-schrift-familie);color:var(--sw-leise);margin:2px 0 10px">für Strom, bis heute</div><div aria-hidden="true" style="display:flex;height:10px;border-radius:99px;overflow:hidden;margin-bottom:8px">${L.map((x) => `<i style="width:${x.p.toFixed(1)}%;background:${x.f}"></i>`).join("")}</div>${L.slice(0, 3).map((x) => z(x.f, esc(x.name), x.eur)).join("")}${Math.abs(s) > 0.005 ? `<div style="${li}">${z("var(--sw-warnung,#fbbf24)", "Weitere Kosten", s)}${W ? `<div style="font:500 12.5px/1.4 var(--sw-schrift-familie);color:var(--sw-leise);padding-left:19px">vor allem ${W}</div>` : ""}</div><div style="${li};display:flex;justify-content:space-between;font:500 13.5px var(--sw-schrift-familie);color:var(--sw-leise)"><span>Alles zusammen</span><b style="font-variant-numeric:tabular-nums">${e(H.bez - H.ver + s)}</b></div>` : ""}`;
  }
  _n2EbPage() {
    const S = this._ebS(), R0 = this._n2Reg("eb"), tabs = `<div class="rakopf"><span class="rasg" role="group" aria-label="Ansicht">${[["", "Übersicht"], ["a", "Auswertung"], ["b", "Buchungen"]].map(([k, t]) => `<button class="${(S.tab || "") === k ? "on" : ""}" aria-pressed="${(S.tab || "") === k}" data-act="n2ebatab" data-k="${k}">${t}</button>`).join("")}</span></div>`;
    if (S.tab === "a") return this._ebaSeite(R0, tabs);
    if (S.tab === "b") return this._ebbSeite(R0, tabs);
    const P = { range: S.range, off: S.off }, R = this._efPer(P), D = this._ebLade(P), lbl = this._efPLbl(P, R);
    const nav = tabs + this._ebNav(lbl);
    const pdf = `<div class="card raside" slot="seite"><h3>Als PDF</h3><div class="n2leer">${this._spnS().active ? `${S.range === "year" ? "Das Jahr" : "Der Monat"} als Bericht mit Diagramm und Tabellen.` : "Den Bericht als PDF gibt es für Sponsoren."}</div><button class="pillbtn${this._spnS().active ? " pri" : ""}" style="margin-top:10px" data-act="${this._spnS().active ? "n2ebpdf" : "spnopen"}">${this._spnS().active ? "PDF erstellen" : "Mehr dazu"}</button></div>`;
    const leer = (t) => `<sw-modulseite ${this._n2Kopf(R0, t)}><div>${nav}<section class="card"><div class="n2leer">${t}</div></section></div></sw-modulseite>`;
    if (!D) return leer("Das Energiebuch wird gerechnet.");
    if (D.fehler) return this._n2Leer(R0, "Das Energiebuch ist gerade nicht verfügbar. Lade die Seite in einer Minute neu.");
    const H = D.haus, L = this._ebZeilen(D), wk = this._ebWeitere(D);
    if (!L.length && (D.weitere || []).length) return `<sw-modulseite ${this._n2Kopf(R0, `${lbl}: nur weitere Kosten, keine Stromwerte.`)}><div>${nav}${wk}</div></sw-modulseite>`;
    if (!L.length) return leer(D.erster ? `Für diesen Zeitraum gibt es keine Kosten. Das Energiebuch zählt seit dem ${new Date(D.erster + "T12:00:00").toLocaleDateString("de-DE")}.` : "Noch keine Werte. Das Energiebuch braucht Solar- und Netzleistung unter Einstellungen › Haus › Energiequellen.");
    const m = L.filter((z) => z.id !== "rest")[0], vt = H.voll - H.bez + H.ver - (H.entg || 0), bil = [
      { titel: "Stromkosten", wert: num(H.bez - H.ver, 2), einheit: "€", art: "info", vergleich: `${this._ebEur(H.ver)} Vergütung` },
      { titel: "Preis im Schnitt", wert: H.imp > 0.05 ? num(H.bez / H.imp * 100, 1) : "–", einheit: "ct", art: "info", vergleich: `${this._ebKwh(H.imp)} aus dem Netz` },
      ...(m ? [{ titel: m.id === "ev" ? "Auto" : m.id === "bt" ? "Akku laden" : m.name, wert: num(m.eur, 2), einheit: "€", art: "akzent", vergleich: `${this._ebProz(m.p)} der Stromkosten` }] : []),
      ...(H.use > 0.05 ? [{ titel: "Vorteil", wert: num(vt, 2), einheit: "€", art: vt >= 0 ? "gut" : "warnung", vergleich: "durch Solar und Akku" }] : [])];
    return `<sw-modulseite ${this._n2Kopf(R0, this._ebSatz(D, L, lbl))}><sw-bilanz slot="bilanz" werte="${esc(JSON.stringify(bil))}"></sw-bilanz><div>${nav}${this._ebKarte(D, L)}${this._ebSaeulen(D, P, R)}${wk}</div>${pdf}
      <div class="card raside" slot="seite"><h3>So wird gerechnet</h3><div class="n2leer">Nur Strom aus dem Netz kostet. Jede Stunde zählt mit dem Preis, der damals galt. Eigener Solarstrom steht unter „Vorteil“. Grundpreis, Gas und Wasser stehen getrennt unter „Weitere Kosten“.${D.erster ? ` Das ganze Haus wird seit dem ${new Date(D.erster + "T12:00:00").toLocaleDateString("de-DE")} gezählt.` : ""}</div>${this._admin() ? `<div class="n2per o"><span><b>Entgangene Vergütung</b><small>eigenen Solarstrom mit der Einspeisevergütung bewerten</small></span><button class="sw ${D.entg ? "on" : ""}" role="switch" aria-checked="${!!D.entg}" aria-label="Entgangene Vergütung mitrechnen" data-act="n2ebentg"></button></div>` : ""}<div class="n2leer">Zum Monatsanfang meldet sich das Energiebuch auf Wunsch am Handy: Einstellungen › Mitteilungen.</div></div></sw-modulseite>`;
  }
  /* Tablet-Modus: der laufende Monat ohne Scrollen */
  _tm2Eb() {
    const D = this._ebLade({ range: "month", off: 0 }); if (!D || D.fehler) return this._tm2None("ebuch", "Das Energiebuch wird gerechnet …");
    const L = this._ebZeilen(D), H = D.haus; if (!L.length) return this._tm2None("ebuch", "Noch keine Werte.");
    return `<div class="tm2eb"><section class="card behero"><small>${new Date().toLocaleDateString("de-DE", { month: "long", year: "numeric" })}</small><h2>${this._ebEur(H.bez - H.ver)} für Strom, im Schnitt ${H.imp > 0.05 ? num(H.bez / H.imp * 100, 1) : "–"} ct je kWh</h2></section><section class="card">${L.slice(0, 5).map((z) => `<div class="ebz" style="--f:${z.f}"><i aria-hidden="true">${this._gx(z.sym, 40) || ""}</i><div class="t"><b>${esc(z.name)}</b><div class="ebb"><i style="width:${z.p.toFixed(1)}%"></i></div></div><div class="z k"><b>${this._ebKwh(z.kwh)}</b></div><div class="z"><b>${this._ebEur(z.eur)}</b><small>${this._ebProz(z.p)}</small></div></div>`).join("")}</section></div>`;
  }
  _n2EbAct(a, k) {
    const S = this._ebS();
    if (a === "n2ebxopen") { if (!this._admin()) return true; this._modal = null; this._renderModal(); this._stOpen = true; this._stA = "hs"; this._stS = "pr"; this._render(); const s = this._scrollEl && this._scrollEl(); if (s) s.scrollTop = 0; return true; }
    if (a.startsWith("n2ebb")) return this._ebbAct(a, k);
    if (a.startsWith("n2eba") && a !== "n2ebauf") return this._ebaAct(a, k);
    if (a === "n2ebentg") {
      if (!this._admin()) return true; const D = this._ebLade({ range: S.range, off: S.off }), an = !(D && D.entg);
      this._hass.callWS({ type: "fenster_heizung/energiebuch_set", entg: an }).then(() => { S.c = {}; this._ebaC = {}; this._ebPc = {}; this._render(); }).catch(() => this._toast("Die Einstellung konnte nicht gespeichert werden")); return true;
    }
    if (a.startsWith("n2ebpdf")) return this._ebPdfAct(a, k);
    if (a === "n2ebrng") { S.range = k; S.off = 0; S.sel = -1; }
    else if (a === "n2eboff") { S.off = Math.min(0, S.off + Number(k)); S.sel = -1; }
    else if (a === "n2ebsel") S.sel = S.sel === +k ? -1 : +k;
    else if (a === "n2ebauf") { const D = this._ebLade({ range: S.range, off: S.off }), z = D && D.zeilen.find((x) => x.id === k); S.auf[k] = !(S.auf[k] == null ? !this._narrow && z && z.teile.length <= 6 : S.auf[k]); }
    else if (a === "n2ebgo") { if (k) { const [r, o] = k.split(":"); S.range = r; S.off = Number(o) || 0; S.sel = -1; } S.tab = ""; this._mdActiveSet("eb"); this._stOpen = false; }
    this._render(); return true;
  }
