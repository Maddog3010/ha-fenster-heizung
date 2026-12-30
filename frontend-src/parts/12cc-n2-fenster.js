  /* ================= next2 · Modul 1 Fenster & Heizung (neu gegliedert, 2027.1.1n6) =================
     Sechs Blöcke in fester Reihenfolge: Anwesenheit, Kennzahlen, „Jetzt wichtig“, Räume, Geräte, Auswertung. Ein Tipp auf einen Raum
     öffnet das Raum-Blatt (Jetzt · Heizplan · Verlauf). Alles zum Einstellen steht in 12cc2-n2-fh-einstellungen.js.
     Die Wärme je Raum kommt aus dem Backend (kern/waerme_logic.py) und ist geschätzt, deshalb immer mit „≈“. */
  _n2FhAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")); }
  static FH_BILD = { wohnen: "wohnen", esszimmer: "wohnen", wintergarten: "wohnen", schlafen: "schlafen", bad: "bad", kind: "kind", kueche: "kueche", buero: "buero", flur: "flur", hwr: "keller", werkstatt: "keller", dachboden: "raum", fitness: "raum", garage: "garage", carport: "garage" };
  /* Raumbild: eigenes Foto, sonst das 3D-Bild aus „Räume“ nach Zustand (offen, heizt, Abend) */
  _n2FhBild(r, ruhig) {
    const L = this._cfg.layout || {}, foto = (L.photos || {})[r.id]; if (foto) return foto;
    const s = this._rkState(r), ra = this._raZu && this._raZu(r.id), T = this.constructor.FH_BILD, eigen = (L.rtype || {})[r.id];
    const b = eigen ? T[eigen] || "raum" : ra && ra.bild && ra.bild !== "aussen" && ra.bild !== "raum" ? ra.bild : T[this._rkType(r)] || "raum";
    return `/fenster_heizung_static/img/raum/${b}${ruhig ? "" : s.anyOpen ? "-auf" : s.heating ? "-heizt" : s.night ? "-an" : ""}.webp?v=1`;
  }
  /* Wärme je Raum, höchstens jede Minute neu */
  _fhwLade() {
    const W = this._fhW || (this._fhW = { ts: 0, d: null }); if (Date.now() - W.ts < 60000 || !this._hass) return W.d;
    W.ts = Date.now();
    this._hass.callWS({ type: "fenster_heizung/waerme_get" }).then((x) => { const neu = JSON.stringify(x && x.raeume) !== JSON.stringify(W.d); W.d = (x && x.raeume) || {}; if (neu && !this._stOpen && (this._tmOn() || this._mdActive() === "fh")) this._render(); }).catch(() => { /* älteres Backend: ohne Wärme */ });
    return W.d;
  }
  _fhwSumme(rooms) {
    const D = this._fhwLade(); if (!D) return null;
    const R = rooms.map((r) => ({ r, w: D[r.id] })).filter((x) => x.w); if (!R.length) return null;
    const g = R.map((x) => x.w.gestern_bis).filter((v) => v != null), T = (R[0].w.tage || []).map(([d], i) => { const Z = R.map((x) => x.w.tage[i]).filter((z) => z && z[1] != null), a = Z.map((z) => z[2]).filter((v) => v != null); return { d, kwh: Z.length ? Z.reduce((s, z) => s + z[1], 0) : null, t: a.length ? a.reduce((s, v) => s + v, 0) / a.length : null }; });
    return { R, heute: R.reduce((s, x) => s + x.w.heute, 0), gestern: g.length ? g.reduce((s, v) => s + v, 0) : null, tage: T };
  }

  /* ---- Heizplan heute als Band 0–24 Uhr: jede Stufe mit ihrer Temperatur */
  _n2FhPlan(s) {
    if (!(s.pts || []).length) return `<div class="mut sm">Für diesen Raum gibt es noch keinen Heizplan.</div>`;
    const d = s.today * 1440, pts = [...s.pts].sort((a, b) => a.w - b.w), vor = [...pts].reverse().find((p) => p.w <= d) || pts[pts.length - 1];
    const heute = pts.filter((p) => p.w > d && p.w < d + 1440), stufen = [{ m: 0, t: vor.t }, ...heute.map((p) => ({ m: p.w - d, t: p.t }))];
    const lo = Math.min(...stufen.map((x) => x.t)), hi = Math.max(...stufen.map((x) => x.t)), col = (t) => (hi - lo < 0.1 ? "#2dd4bf" : `color-mix(in srgb, #fb923c ${Math.round((t - lo) / (hi - lo) * 100)}%, #60a5fa)`);
    const jetzt = s.now - d, segs = stufen.map((x, i) => { const bis = i + 1 < stufen.length ? stufen[i + 1].m : 1440; return `<i style="left:${x.m / 14.4}%;width:${(bis - x.m) / 14.4}%;background:${col(x.t)}" title="${fmtT(x.m)}–${fmtT(bis % 1440)} · ${num(x.t, 1)} °C"><b>${num(x.t, 1)}°</b></i>`; }).join("");
    return `<div class="n2fhp${s.planOn ? "" : " aus"}" role="img" aria-label="Heizplan heute: ${stufen.map((x) => `${fmtT(x.m)} ${num(x.t, 1)} Grad`).join(", ")}">${segs}${jetzt >= 0 && jetzt < 1440 ? `<em style="left:${jetzt / 14.4}%"></em>` : ""}</div>
      <div class="n2fhs" aria-hidden="true"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div><div class="n2fhl">${stufen.map((x) => `<span><time>${fmtT(x.m)}</time> ${num(x.t, 1)} °C</span>`).join("")}</div>`;
  }

  /* ---- Block 1: Anwesenheit */
  _fhpAnw() {
    const p = this._pres(), adm = this._admin(), P = this._ortPersons().filter((x) => !p.persons.length || p.persons.includes(x.id));
    const temp = `${num(p.temp, 1).replace(",0", "")} °C`, T = p.mode === "vacation" && p.effective === "home" ? `Urlaub geplant: ${this._fmtD(p.from)} bis ${this._fmtD(p.to)}` : p.mode === "vacation" ? `Bis ${this._fmtD(p.to)} auf ${temp} abgesenkt` : p.mode === "away" ? `Alle Räume auf ${temp} abgesenkt`
      : p.cal ? "Belegung nach Kalender" : p.auto ? `Von selbst abwesend, wenn alle ${p.away_after} Minuten weg sind` : "";
    const wer = P.length ? P.map((x) => `<span class="fhper${x.home ? " da" : ""}"><i></i>${esc(x.name)}${x.home ? "" : x.unavailable && !x.tr.length ? " · keine Ortung" : x.dist != null ? ` · ${this._ortFmtD(x.dist)}` : " · unterwegs"}</span>`).join("") : "";
    return `<div class="fhanw" slot="bilanz"><div class="fhmo" role="group" aria-label="Anwesenheit">${[["home", "house", "Zu Hause"], ["away", "key", "Abwesend"], ["vacation", "vacation", "Urlaub"]].map(([k, i, l]) => `<button class="${p.mode === k ? "on" : ""}" aria-pressed="${p.mode === k}" data-act="pm" data-k="${k}" ${adm ? "" : "disabled"}>${this._gx(i, 20) || ""}${l}</button>`).join("")}</div><div class="fhanwt">${wer}${T ? `<small>${esc(T)}</small>` : ""}</div></div>`;
  }

  /* ---- Block 3: Jetzt wichtig – höchstens eine Zeile, der Rest auf Tipp. Reihenfolge = Dringlichkeit */
  _fhpWichtig(S) {
    const Z = [], o = this._out(), need = ventMin(o.t), rm = (r) => `data-act="fhraum" data-id="${esc(r.id)}"`, drau = o.t != null ? `Bei ${num(o.t, 0).replace("-", "−")} °C draußen` : "Jetzt";
    const plus = (c, g, t, u, act, knopf) => Z.push({ c, g, t, u, act, knopf });
    S.filter((x) => x.s.cur != null && x.s.cur < 8).forEach((x) => plus("schlecht", "frost", `${esc(x.r.name)}: nur ${num(x.s.cur, 1)} °C`, "Frostgefahr für Rohre und Heizkörper", rm(x.r), "Ansehen"));
    S.forEach((x) => { const a = this._airData(x.r); if (a && a.lvl === 2 && !a.open) plus("schlecht", "humidity", `${esc(x.r.name)}: Schimmelgefahr an kalten Wänden`, a.dry !== false ? `Jetzt ${need} Minuten weit lüften, Möbel von der Außenwand abrücken` : "Draußen ist es feuchter, lüften hilft kaum. Etwas wärmer heizen oder entfeuchten.", rm(x.r), "Ansehen"); });
    S.filter((x) => x.s.anyOpen && Date.now() >= x.s.since + need * 60000).forEach((x) => plus("info", "windowOpen", `${esc(x.r.name)}: genug gelüftet, Fenster schließen`, `${drau} reichen ${need} Minuten.${x.r.mode === "heizung_pausiert" ? " Danach heizt der Raum von selbst weiter." : ""}`, rm(x.r), "Warum?"));
    S.filter((x) => x.r.rtAlt || x.s.rt.fail || x.s.rt.missing).forEach((x) => plus("warnung", "sensor", `${esc(x.r.name)}: Temperaturfühler meldet sich nicht`, "Das Thermostat regelt so lange allein. Bitte Batterie prüfen.", rm(x.r), "Ansehen"));
    S.filter((x) => x.r.ohneWirkung).forEach((x) => plus("warnung", "radiator", `${esc(x.r.name)}: Es heizt, wird aber nicht wärmer`, "Seit einer Stunde keine Änderung. Klemmt das Ventil oder ist die Heizung kalt?", rm(x.r), "Ansehen"));
    this._lfDevs().forEach((d) => { const L = d.S.live || {}, A = d.S.ask || {}, ort = !d.S.loc || A.phase === "open" || A.phase === "missed"; if (ort) plus("info", "dehumid", `${esc(d.name)}: Wo steht er heute?`, d.S.loc ? `Gestern stand er in ${esc(this._lfRoomName(d.S.loc) || "einem anderen Raum")}` : "Ohne Standort bleibt er aus", `data-act="lfxloc" data-d="${esc(d.id)}"`, "Bestätigen"); else if (L.full) plus("warnung", "dehumid", `${esc(d.name)}: Tank ist voll`, "Er läuft erst nach dem Leeren weiter", `data-act="lfrk" data-id="${esc(d.S.loc)}" data-d="${esc(d.id)}"`, "Ansehen"); });
    const L = this._koLuft(S.map((x) => x.r)).filter((x) => x.lohnt && !x.offen && x.rh >= 60); if (L.length) plus("info", "window", `Lüften lohnt in ${L.length === 1 ? esc(L[0].r.name) : `${L.length} Räumen`}`, `${L[0].min} Minuten weit öffnen reichen. ${L.slice(0, 3).map((x) => `${esc(x.r.name)} ${num(x.rh, 0)} %`).join(", ")}`, L.length === 1 ? rm(L[0].r) : "", "Ansehen");
    const alt = S.map((x) => ({ r: x.r, a: this._airData(x.r) ? null : this._airLite(x.r) })).filter((x) => x.a && x.a.due && !x.a.open); if (alt.length) plus("info", "window", `${alt.length === 1 ? esc(alt[0].r.name) : `${alt.length} Räume`} länger nicht gelüftet`, `${drau} reichen ${need} Minuten`, alt.length === 1 ? rm(alt[0].r) : "", "Ansehen");
    if (this._sum().active) plus("info", "sun", "Sommermodus: Die Heizpläne ruhen", this._sum().out != null ? `Gerade ${num(this._sum().out, 1)} °C draußen` : "", this._admin() ? `data-act="fhxopen" data-k="wet"` : "", "Einstellen");
    const D = this._n2SchabloneAn() ? this._pnStand() : null, b = D && D.bereit && !D.stopp ? D.bloecke.filter((x) => x.zeile === "heizung" && x.e > Date.now() / 1000).sort((x, y) => x.s - y.s)[0] : null;
    if (b) plus("akzent", "schedule", `Im Hausplan: ${esc(b.titel)}`, `${this._pnLos(b) ? "läuft " : ""}${this._pnZeit(b)} Uhr · ${b.frei ? "der Plan steuert" : "nur Vorschlag"}`, `data-act="n2pnw" data-k="${esc(b.id)}"`, "Warum?");
    const w = this._wxAdj(); if (w && w.d) plus("info", w.fr ? "frost" : "sun", `Ziel gerade ${num(Math.abs(w.d), 1).replace(",0", "")} °C ${w.d > 0 ? "wärmer" : "kühler"}`, `Anpassung ans Wetter: ${esc(w.why)}`, this._admin() ? `data-act="fhxopen" data-k="wet"` : "", "Einstellen");
    if (!Z.length) return "";
    const auf = !!this._fhMehr && Z.length > 1, zeile = (z, i) => `<div class="fhw1" style="--c:var(--sw-${z.c})">${this._gx(z.g, 34) || ""}<span><b>${z.t}</b>${z.u ? `<small>${z.u}</small>` : ""}</span>${z.act ? `<button class="pillbtn" ${z.act}>${z.knopf}</button>` : ""}${i === 0 && Z.length > 1 ? `<button class="lnk" data-act="fhmehr" aria-expanded="${auf}">${auf ? "Weniger" : `${Z.length - 1} ${Z.length === 2 ? "weiterer" : "weitere"} ›`}</button>` : ""}</div>`;
    return `<section class="card fhwi" slot="bilanz" aria-label="Jetzt wichtig">${(auf ? Z : Z.slice(0, 1)).map(zeile).join("")}</section>`;
  }

  /* ---- Block 4: Räume */
  _fhpRaum(r, s, zeile) {
    const id = esc(r.id), t = s.cur != null ? `${num(s.cur, 1)}°` : "–", ziel = s.ziel != null && !s.thOff ? `Ziel ${num(s.ziel, 1).replace(",0", "")}°` : s.thOff ? "aus" : "", lab = `${r.name}: ${t} Grad, ${ziel}, ${s.lab}`;
    if (zeile) return `<button class="fhrz" data-act="fhraum" data-id="${id}" style="--c:${s.col}" aria-label="${esc(lab)}"><span class="fhrzb" style="background-image:url('${esc(this._n2FhBild(r))}')"></span><span class="fhrzt"><b>${esc(r.name)}</b><small><i></i>${esc(s.lab)}</small></span><span class="fhrzw"><b>${t}</b><small>${ziel}</small></span></button>`;
    const nx = s.pts.length && s.planOn ? nextPt(s.pts, s.now) : null, morgen = nx && !(nx.w % 10080 >= s.today * 1440 && nx.w < (s.today + 1) * 1440);
    const band = s.pts.length ? `<span class="fhrb${s.planOn ? "" : " aus"}">${segs(s.pts, s.today).map((g) => `<i style="flex:${g.e - g.s};background:${this._rkCol(g.t, s.lo, s.hi)}"></i>`).join("")}<em style="left:${(s.now % 1440 / 14.4).toFixed(2)}%"></em></span>` : "";
    return `<button class="fhrk" data-act="fhraum" data-id="${id}" style="--c:${s.col}" aria-label="${esc(lab)}"><span class="fhrkb" style="background-image:url('${esc(this._n2FhBild(r))}')"><span class="fhch"><i></i>${esc(s.lab)}</span><b>${esc(r.name)}</b></span>
      <span class="fhrkt"><span class="fhrkw"><b>${t}</b><small>${ziel}</small><em>${s.hum != null ? `${num(s.hum, 0)} %` : ""}</em></span>${band}<small>${nx ? `ab ${morgen ? "morgen " : ""}${fmtT(nx.w % 1440)} <b>${num(nx.t, 1).replace(",0", "")}°</b>` : s.pts.length ? (s.away ? "Heizplan ruht: abwesend" : s.summer ? "Heizplan ruht: Sommer" : "Heizplan ausgeschaltet") : "ohne Heizplan"}</small></span></button>`;
  }
  _fhpRaeume(S) {
    const zeile = this._fhxSchmal() || this._view() === "compact", raster = (L) => `<div class="${zeile ? "fhrzl" : `fhrg${L.length === 4 ? " v4" : ""}`}">${L.map((x) => this._fhpRaum(x.r, x.s, zeile)).join("")}</div>`;
    const G = (this._cfg.layout.groups || []).filter((g) => g && g.name), zu = this._collapsed();
    if (!G.length) return raster(S);
    const drin = new Set(G.flatMap((g) => g.rooms || [])), L = G.map((g) => ({ ...g, m: S.filter((x) => (g.rooms || []).includes(x.r.id)) })), rest = S.filter((x) => !drin.has(x.r.id)); if (rest.length) L.push({ id: "_rest", name: "Weitere Räume", m: rest });
    return L.filter((g) => g.m.length).map((g) => { const auf = !zu.has(g.id), offen = g.m.filter((x) => x.s.anyOpen).length, heizt = g.m.filter((x) => x.s.heating).length; return `<section class="fhgr"><button class="fhgk" data-act="gtog" data-g="${esc(g.id)}" aria-expanded="${auf}">${ic(g.icon || "layers", 18)}<b>${esc(g.name)}</b><small>${[`${g.m.length} ${g.m.length === 1 ? "Raum" : "Räume"}`, heizt ? `${heizt} ${heizt === 1 ? "heizt" : "heizen"}` : "", offen ? `${offen}× Fenster offen` : ""].filter(Boolean).join(" · ")}</small>${ic("chev", 16)}</button>${auf ? raster(g.m) : ""}</section>`; }).join("");
  }

  /* ---- Block 5: Geräte (nur wenn vorhanden) */
  _fhpGeraete(rooms) {
    const Z = [], z = (g, act, t, u, c = "") => Z.push(`<button class="fhgz" ${act}>${g}<span><b>${t}</b><small${c ? ` style="color:var(--sw-${c})"` : ""}>${u}</small></span>${ic("chev", 16)}</button>`);
    this._lfDevs().forEach((d) => { const L = d.S.live || {}, [k, t] = this._lfState(L), fill = L.fill != null ? Math.min(100, Math.round(L.fill * 100)) : null, ort = d.S.loc ? this._lfRoomName(d.S.loc) : "";
      z(this._gx("dehumid", 38, { lvl: fill != null ? fill : L.full ? 100 : 30, on: k === "run" }), d.S.loc ? `data-act="lfrk" data-id="${esc(d.S.loc)}" data-d="${esc(d.id)}"` : `data-act="lfxloc" data-d="${esc(d.id)}"`, esc(d.name), [ort ? esc(ort) : "ohne Standort", esc(t), fill != null ? `Tank ${fill} %` : L.full ? "Tank voll" : "", L.today_min ? `heute ${hmin(L.today_min)}` : ""].filter(Boolean).join(" · ")); });
    this._htrRooms().filter((r) => rooms.some((x) => x.id === r.id)).forEach((r) => { const h = r.htr, [lab] = HTR[h.status] || HTR.aus, on = htrOn(h) && h.watt_now > 0;
      z(this._gx("heater", 38, { stage: on ? Math.min(3, h.stufe || 2) : 0, on }), `data-act="rkhtr" data-id="${esc(r.id)}"`, esc(this._ehName ? this._ehName(r) : "Elektroheizer"), [esc(r.name), on ? `läuft mit ${wfmt(h.watt_now)}` : esc(lab), h.heute_kwh > 0 ? `${num(h.heute_kwh, 1)} kWh heute` : ""].filter(Boolean).join(" · ")); });
    return Z.length ? `<sw-karte titel="Geräte" class="fhge">${Z.join("")}</sw-karte>` : "";
  }

  /* ---- Block 6: Auswertung */
  _fhpAusw(o, W) {
    const T = [["w", "Wärme"], ["e", "Ersparnis"], ...(this._htrRooms().length ? [["h", "Heizer"]] : []), ["v", "Verlauf"]], tab = T.some((x) => x[0] === this._fhTab) ? this._fhTab : "w";
    const kopf = `<span class="rasg fhtab" slot="aktion" role="group" aria-label="Auswertung">${T.map(([k, t]) => `<button class="${k === tab ? "on" : ""}" aria-pressed="${k === tab}" data-act="fhtabw" data-k="${k}">${t}</button>`).join("")}</span>`;
    const h = tab === "w" ? this._fhpWaerme(W) : tab === "e" ? this._fhpSpar(o) : tab === "h" ? this._fhpHeizer() : this._fhpVerlauf();
    return `<sw-karte titel="Auswertung" class="fhau">${kopf}${h}</sw-karte>`;
  }
  /* 14 Tage Wärme als Balken, dazu die Außentemperatur als Linie (auch im Tablet-Modus) */
  _fhwBalken(W) {
    const N = [...W.tage, { d: this._isoDay(0), kwh: W.heute, t: this._out().t, heute: true }], da = N.filter((x) => x.kwh != null), mx = Math.max(0.5, ...da.map((x) => x.kwh)), Ts = N.map((x) => x.t).filter((v) => v != null), lo = Math.min(...Ts, 0) - 1, hi = Math.max(...Ts, 0) + 1, tg = (d) => new Date(d + "T12:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });
    const P = N.map((x, i) => (x.t == null ? null : [(i + 0.5) / N.length * 100, 92 - (x.t - lo) / (hi - lo) * 80])).filter(Boolean), linie = P.length > 1 ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${P.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")}" vector-effect="non-scaling-stroke"/></svg>` : "";
    return { da, h: `<div class="fhwb" role="img" aria-label="Geschätzte Wärme je Tag: ${da.map((x) => `${x.heute ? "heute bisher" : tg(x.d)} ${num(x.kwh, 1)} Kilowattstunden${x.t != null ? ` bei ${num(x.t, 0)} Grad` : ""}`).join(", ")}">${N.map((x) => `<i class="${x.heute ? "h" : ""}${x.kwh == null ? " l" : ""}" style="height:${x.kwh == null ? 100 : Math.max(2, x.kwh / mx * 100).toFixed(0)}%" title="${x.heute ? "heute bisher" : tg(x.d)}: ${x.kwh == null ? "noch nicht gezählt" : `≈ ${num(x.kwh, 1)} kWh`}${x.t != null ? `, ${num(x.t, 0)} °C draußen` : ""}"></i>`).join("")}${linie}</div>
      <div class="fhwx" aria-hidden="true"><span>${tg(N[0].d)}</span><span><i class="k"></i>bis ${num(mx, 1)} kWh${Ts.length ? ` <i class="t"></i>${num(Math.min(...Ts), 0).replace("-", "−")} bis ${num(Math.max(...Ts), 0).replace("-", "−")} °C draußen` : ""}</span><span>heute</span></div>` };
  }
  _fhpWaerme(W) {
    if (!W) return `<div class="n2leer">Die Wärme je Raum wird gerade geladen.</div>`;
    const { da, h } = this._fhwBalken(W);
    const R = [...W.R].sort((a, b) => b.w.heute - a.w.heute), rm = Math.max(0.05, ...R.map((x) => x.w.heute));
    return `${h}${da.length < 2 ? `<p class="mut sm">Gezählt wird ab heute. Der Vergleich wächst Tag für Tag.</p>` : ""}
      <h4 class="fhh">Heute je Raum</h4>${R.map(({ r, w }) => `<div class="kobk"><span>${esc(r.name)}</span><b>≈ ${num(w.heute, 1)} kWh</b><i><u style="width:${Math.max(w.heute > 0 ? 2 : 0, w.heute / rm * 100).toFixed(0)}%;--f:var(--sw-fuell-warnung,var(--sw-warnung))"></u></i></div>`).join("")}
      <p class="mut sm">Geschätzt aus Ventilöffnung, Raumgröße und Außentemperatur.</p>`;
  }
  _fhpSpar(o) {
    const { amt, F } = o, K = [["Dieser Monat", "month"], ["Dieses Jahr", "year"], ["Insgesamt", "total"]], ab0 = this._collect(true).map((r) => r.sparAb).filter(Boolean).sort()[0], ab = ab0 ? new Date(ab0 + "T12:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "numeric" }) : "";
    return `<div class="fhsp">${K.map(([t, k]) => `<div><small>${t}</small><b>≈ ${num(amt(k), amt(k) < 10 ? 1 : 0)}</b><span>${unitOf(F)} ${esc(String(F.label).replace(/^(m³|l|kg|kWh)\s*/, ""))}</span></div>`).join("")}</div><p class="mut sm">So viel haben die Fensterpausen ungefähr gespart. Es ist eine grobe Schätzung, die echte Ersparnis liegt meist etwas darunter.${ab ? ` Bis ${ab} nach der alten Rechnung, seitdem mit der echten Außentemperatur und abzüglich Nachheizen.` : ""}</p>`;
  }
  _fhpHeizer() {
    const rs = this._htrRooms(), today = this._isoDay(0), days = Array.from({ length: 7 }, (_, i) => this._isoDay(i - 6)), wd = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "");
    const kw = (r, iso, i, k) => (iso === today ? Number(r.htr[k]) || 0 : r.htr.verlauf && r.htr.verlauf[iso] ? Number(r.htr.verlauf[iso][i]) || 0 : 0);
    const tot = days.map((d) => rs.reduce((a, r) => a + kw(r, d, 0, "heute_kwh"), 0)), pv = days.map((d) => rs.reduce((a, r) => a + kw(r, d, 1, "heute_pv_kwh"), 0)), mx = Math.max(0.1, ...tot), sum = tot.reduce((a, b) => a + b, 0), pvs = pv.reduce((a, b) => a + b, 0);
    return `<div class="n2fhbz"><b>${num(sum, 1)}</b> kWh in 7 Tagen${pvs > 0 ? ` · <b>${num(pvs, 1)}</b> kWh davon aus Sonne (${Math.round(pvs / Math.max(0.01, sum) * 100)} %)` : ""}</div>
      <div class="n2fhbd" role="img" aria-label="Heizenergie der letzten 7 Tage: ${days.map((d, i) => `${wd(d)} ${num(tot[i], 1)} kWh`).join(", ")}">${days.map((d, i) => `<div class="n2fhb" title="${wd(d)} · ${num(tot[i], 1)} kWh, davon ${num(pv[i], 1)} kWh Sonne"><span class="n2fhbs"><i class="pv" style="height:${pv[i] / mx * 100}%"></i><i class="ne" style="height:${Math.max(0, tot[i] - pv[i]) / mx * 100}%"></i></span><em>${d === today ? "heute" : wd(d)}</em></div>`).join("")}</div>
      <div class="n2fhlg"><span><i class="pv"></i>Sonne</span><span><i class="ne"></i>Netz</span></div>${rs.map((r) => `<div class="n2fhz"><span class="n2fhzn"><i style="background:${r.color}"></i>${esc(r.name)}</span><span>${num(Number(r.htr.heute_kwh) || 0, 1)} kWh heute</span><button class="lnk" data-act="hrep" data-id="${esc(r.id)}">Tagesbericht ›</button></div>`).join("")}${rs.length > 1 ? `<button class="lnk fhvl" data-act="hrepall">Alle Heizer im Vergleich ›</button>` : ""}`;
  }
  _fhpVerlauf() {
    const L = this._n2PeBuendel(this._n2PeHeute("fh"));
    return `${L.length ? `<div class="n2pel eng">${L.slice(0, 6).map((e) => this._n2PeZeile(e)).join("")}</div>` : `<div class="mut sm">Heute hat die Heizung noch nichts von selbst geschaltet.</div>`}<button class="lnk fhvl" data-act="n2pev" data-k="fh">Die letzten 30 Tage ›</button>`;
  }

  /* ---- Seite */
  _n2FhPage(o) {
    const { rooms, adm } = o, J = (x) => esc(JSON.stringify(x)), my = this._my(), zeig = (k) => !(my.on && my.hb.includes(k));
    const S = rooms.map((r) => ({ r, s: this._rkState(r) })), offen = S.filter((x) => x.s.anyOpen), heizt = S.filter((x) => x.s.heating), W = this._fhwSumme(rooms), nm = (L) => L.map((x) => x.r.name).slice(0, 2).join(", ") + (L.length > 2 ? " …" : "");
    const bil = [
      { titel: "Fenster offen", wert: String(offen.length), einheit: "", art: offen.length ? "info" : "gut", vergleich: offen.length ? nm(offen) : "alle zu" },
      { titel: "Heizt gerade", wert: String(heizt.length), einheit: this._fhxSchmal() ? "" : `von ${rooms.length} ${rooms.length === 1 ? "Raum" : "Räumen"}`, art: heizt.length ? "warnung" : "gut", vergleich: heizt.length ? nm(heizt) : "alle warm genug" },
      { titel: "Wärme heute", wert: W ? `≈ ${num(W.heute, 1)}` : "–", einheit: "kWh", art: "warnung", vergleich: W && W.gestern != null ? `gestern bis jetzt ${num(W.gestern, 1)}` : "geschätzt" },
    ];
    const p = this._pres(), satz = offen.length ? `${offen.length === 1 ? `${offen[0].r.name}: Fenster offen` : `${offen.length} Räume mit offenem Fenster`}, ${offen.some((x) => x.r.mode === "heizung_pausiert") ? "die Heizung pausiert dort" : "die Heizung prüft gleich"}.`
      : (p.effective ?? p.mode) !== "home" ? "Niemand da, alle Räume sind abgesenkt." : heizt.length ? `Alle Fenster zu, ${heizt.length} ${heizt.length === 1 ? "Raum heizt" : "Räume heizen"}.` : "Alle Fenster zu, alle Räume sind warm genug.";
    const ger = zeig("pv") ? this._fhpGeraete(rooms) : "", aus = zeig("chart") ? this._fhpAusw(o, W) : "";
    return `<sw-modulseite class="n2fh" modul="fh" symbol="radiator" titel="Fenster &amp; Heizung" satz="${esc(satz)}" breitbild einstellungen data-n2act="fhset">
      ${zeig("presence") ? this._fhpAnw() : ""}${zeig("tiles") ? `<sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>` : ""}${this._fhpWichtig(S)}
      <sw-karte titel="Räume · ${rooms.length}" class="fhrm">${this._fhpRaeume(S)}</sw-karte>
      ${ger || aus ? `<div class="fhpg${ger && aus ? " zwei" : ""}">${ger}${aus}</div>` : ""}
    </sw-modulseite>`;
  }

  /* ---- Raum-Blatt: Jetzt · Heizplan · Verlauf */
  _fhrAuf(id, tab = "j") { this._modal = { type: "fhr", id, tab, day: this._isoDay(0), keepScroll: 99999 }; if (tab === "v") this._repLoad(this._modal); this._renderModal(); const sh = this.shadowRoot.querySelector("#modal .sheet"); if (sh) sh.scrollTop = 0; }
  _fhrModal() {
    const m = this._modal, r = this._collect(true).find((x) => x.id === m.id); if (!r) return "";
    const s = this._rkState(r), adm = this._admin(), id = esc(r.id), a = this._airData(r), W = this._fhwLade(), w = W && W[r.id], T = [["j", "Jetzt"], ["p", "Heizplan"], ["v", "Verlauf"]];
    let h;
    if (m.tab === "p") h = `<h4>Heute</h4>${this._n2FhPlan(s)}${s.pts.length && !s.planOn ? `<div class="mut sm">${s.away ? "Der Plan ruht, solange niemand da ist." : s.summer ? "Der Plan ruht im Sommermodus." : "Der Plan ist ausgeschaltet."}</div>` : ""}${adm ? `<button class="btn2 fhrw" data-act="fhrplan" data-id="${id}">${ic("plan", 16)}${s.pts.length ? "Wochenplan ändern" : "Heizplan einrichten"}</button>` : ""}${this._learnBox(r)}`;
    else if (m.tab === "v") h = this._repBody(r, m);
    else {
      const G = this._rkDevs(r, s), zl = this._zlHtml(r).replace(/^<div class="lsec">[^]*?<\/div>/, "").replace(/<div class="lsec">[^]*$/, "");
      h = `<div class="fhrj"><b>${s.cur != null ? num(s.cur, 1) + "°" : "–"}</b><span><b>${s.ziel != null && !s.thOff ? `Ziel ${num(s.ziel, 1)} °C` : "Heizung aus"}</b><small>${[s.hum != null ? `Feuchte ${num(s.hum, 0)} %${a ? ` · Schimmel ${MOLD[a.lvl][0]}` : ""}` : "", s.ventil != null ? `Ventil ${s.ventil} %` : "", w ? `heute ≈\u00a0${num(w.heute, 1)}\u00a0kWh Wärme` : ""].filter(Boolean).join(" · ")}</small></span></div>
        ${a && (a.open || a.lvl >= 1 || a.rh >= 60) ? this._airMsg(a) : ""}<h4>Was passiert</h4>${zl || `<div class="mut sm">Noch kein Verlauf.</div>`}
        ${w && w.kern && w.kern.kette && w.kern.kette.schritte.length && !s.anyOpen ? this._fhrKette(w.kern.kette) : ""}
        <h4>Warum gerade so?</h4><div class="why-l">${this._fhrSonne(r)}${(r.why || []).map((x) => `<div class="wl ${x.s || "info"}"><i></i><span>${esc(x.t || x)}</span></div>`).join("") || `<div class="mut sm">Keine Angaben.</div>`}</div>
        ${this._regDiag(r)}${G || this._lfMove(r.id) ? `<h4>Geräte</h4>${G}${this._lfMove(r.id)}` : ""}
        ${r.sw ? `<div class="fhxg">${this._fhxZeile("Fensterregelung in diesem Raum", r.on ? r.reg && r.reg.fenster_nichts ? "Bei offenem Fenster ist „Nichts tun“ eingestellt, die Heizung läuft weiter." : "Offene Fenster pausieren die Heizung in diesem Raum." : "Die Heizung läuft hier auch bei offenem Fenster weiter.", `<button class="sw ${r.on ? "on" : ""}" role="switch" aria-checked="${!!r.on}" data-act="sw" data-sw="${esc(r.sw)}" aria-label="Fensterregelung in ${esc(r.name)}"></button>`, "eng")}</div>` : ""}`;
    }
    return `<div class="ov" data-act="close"></div><div class="sheet fhr" role="dialog" aria-modal="true" aria-label="${esc(r.name)}">
      <div class="sh"><div class="fhrb0" style="background-image:url('${esc(this._n2FhBild(r))}');--c:${s.col}"><b>${esc(r.name)}</b><span class="fhch"><i></i>${esc(s.lab)}</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button><div class="seg" role="tablist">${T.map(([k, t]) => `<button class="${m.tab === k ? "sel" : ""}" role="tab" aria-selected="${m.tab === k}" data-act="fhrtab" data-k="${k}">${t}</button>`).join("")}</div></div>
      <div class="fhrc">${h}</div>
      <div class="foot2">${adm ? `<button class="btn2" data-act="fhxopen" data-id="${id}">${ic("sliders", 16)}${esc(r.name)} einstellen</button>` : ""}<button class="btn2 pri" data-act="close">Fertig</button></div></div>`;
  }
  /* Aus Modul 6: Scheint die Sonne gerade durch ein offenes Fensterband ins Zimmer? Nur ein Hinweis, die Regelung bleibt gleich. */
  _fhrSonne(r) {
    if (!(this._mdState().on || {}).rb) return ""; this._rbAbo(); const D = this._rbD, z = this._raZu(r.id) || {}; if (!D || !D.laeden) return "";
    const L = D.laeden.filter((x) => x.rid && x.rid === z.id && x.sonne); if (!L.length || (D.hitze && D.hitze.sonnig === false)) return "";
    return L.some((x) => x.zu != null && x.zu < 50) ? `<div class="wl ok"><i></i><span>Die Sonne scheint gerade ins Zimmer und wärmt mit (Modul 6).</span></div>` : L.some((x) => x.hitze) ? `<div class="wl info"><i></i><span>Der Rollladen hält gerade die Sonne ab (Modul 6).</span></div>` : "";
  }
  /* Ziel-Kette: jeder Schritt mit Name und Zahl, so wie das Backend rechnet */
  _fhrKette(k) {
    const g = (v, vz) => `${v < 0 ? "−" : vz ? "+" : ""}${num(Math.abs(v), 1).replace(",0", "")}°`, t = (n, v, c = "") => `<span class="${c}"><small>${n}</small><b>${v}</b></span>`;
    return `<h4>So entsteht das Ziel</h4><div class="fhk" role="group" aria-label="So entsteht das Ziel">${[t("Heizplan", g(k.plan)), ...k.schritte.map((x) => t(esc(x.name), g(x.wert, true))), k.gedeckelt ? t("höchstens", "±2°") : "", t("Ziel", g(k.ziel), "z")].filter(Boolean).join(`<i aria-hidden="true">›</i>`)}</div>`;
  }
  _fhpAct(a, b) {
    if (a === "fhraum") { this._fhrAuf(b.dataset.id); return true; }
    if (a === "fhrtab") { this._fhrAuf(this._modal.id, b.dataset.k); return true; }
    if (a === "fhrplan") { const m = this._modal; this._fhxBack = { ...m }; this._openPlan(b.dataset.id); return true; }
    if (a === "fhmehr") { this._fhMehr = !this._fhMehr; this._render(); return true; }
    if (a === "fhtabw") { this._fhTab = b.dataset.k; this._render(); return true; }
    return false;
  }
