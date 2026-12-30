  /* ================= next2 E3: Energiebuch, Auswertung als Satz =================
     „Zeige Kosten von allen Modulen für dieses Jahr, je Monat, verglichen mit dem Vorjahr.“ Jedes Wort ist eine Auswahl, Diagramm und Tabelle folgen.
     Das Backend liefert je Abschnitt [Euro, Netz, Solar, Akku, Ersparnis] für Module und Geräte (energiebuch_module.auswertung), hier wird nur
     ausgewählt und summiert. Gemerkte Auswertungen liegen je Benutzer im Energiebuch. Nur für Sponsoren. */
  static EBA_WAS = { eur: ["Kosten", "€", 2], kwh: ["Verbrauch", "kWh", 1], netz: ["Netzstrom", "kWh", 1], ct: ["Preis im Schnitt", "ct", 1], sol: ["Anteil Solar und Akku", "%", 0], spar: ["Ersparnis", "€", 2] };
  static EBA_WANN = { m0: "diesen Monat", m1: "letzten Monat", t7: "die letzten 7 Tage", t30: "die letzten 30 Tage", j0: "dieses Jahr", m12: "die letzten 12 Monate", j1: "letztes Jahr", alle: "die ganze Zeit", frei: "einen eigenen Zeitraum" };
  static EBA_JE = { tag: "Tag", woche: "Woche", monat: "Monat", jahr: "Jahr", uhrzeit: "Uhrzeit" };
  static EBA_VOR = [{ name: "Jahr nach Modulen", was: "eur", von: "alle", wann: "j0", je: "monat", mit: "" }, { name: "Auto je Monat", was: "eur", von: "ev", wann: "m12", je: "monat", mit: "" }, { name: "Teuerste Uhrzeiten", was: "eur", von: "alle", wann: "t30", je: "uhrzeit", mit: "" }, { name: "Eigener Strom", was: "sol", von: "alle", wann: "t30", je: "tag", mit: "" }, { name: "Monat gegen Vormonat", was: "eur", von: "alle", wann: "m0", je: "tag", mit: "davor" }];
  _ebaS() { const S = this._ebS(); return S.a || (S.a = { ...this.constructor.EBA_VOR[0], sel: -1 }); }
  _ebaNum(was, v) { const [, e, d] = this.constructor.EBA_WAS[was]; return v == null ? "–" : `${num(v, e === "kWh" && Math.abs(v) >= 100 ? 0 : d)} ${e}`; }
  _ebaZeit(A) {   /* [Start, Ende (exkl., nie nach heute), Monatsweise] */
    const n = new Date(), y = n.getFullYear(), m = n.getMonth(), t = n.getDate(), D = (a, b, c) => new Date(a, b, c), mg = D(y, m, t + 1);
    if (A.wann === "frei") { const p = (s) => { const [a, b, c] = String(s || "").split("-").map(Number); return a ? D(a, b - 1, c) : null; }; let a = p(A.a) || D(y, m, 1), b = p(A.b) || D(y, m, t); if (a > b) [a, b] = [b, a]; let e = D(b.getFullYear(), b.getMonth(), b.getDate() + 1); if (e > mg) e = mg; if (a >= e) a = D(y, m, t); const lim = D(e.getFullYear(), e.getMonth(), e.getDate() - 800); if (a < lim) a = lim; return [a, e, a.getDate() === 1 && (e.getDate() === 1 || +e === +mg)]; }
    return { m0: [D(y, m, 1), mg, 1], m1: [D(y, m - 1, 1), D(y, m, 1), 1], t7: [D(y, m, t - 6), mg, 0], t30: [D(y, m, t - 29), mg, 0], j0: [D(y, 0, 1), mg, 1], m12: [D(y, m - 11, 1), mg, 1], j1: [D(y - 1, 0, 1), D(y, 0, 1), 1], alle: [D(2020, 0, 1), mg, 1] }[A.wann] || [D(y, m, 1), mg, 1];
  }
  _ebaDavor(A, [s, e, mon]) {   /* gleich langer Zeitraum davor bzw. im Vorjahr, gleiche Tage */
    const um = (d, k) => { const z = new Date(d.getFullYear(), d.getMonth() - k + 1, 0).getDate(); return d.getDate() > z ? new Date(d.getFullYear(), d.getMonth() - k + 1, 1) : new Date(d.getFullYear(), d.getMonth() - k, d.getDate()); };
    if (A.mit === "vorjahr") return [um(s, 12), um(e, 12)];
    if (mon) { const l = new Date(e.getFullYear(), e.getMonth(), e.getDate() - 1), k = (l.getFullYear() - s.getFullYear()) * 12 + l.getMonth() - s.getMonth() + 1; return [um(s, k), um(e, k)]; }
    const n = Math.round((e - s) / 864e5); return [new Date(s.getFullYear(), s.getMonth(), s.getDate() - n), s];
  }
  _ebaJe(A, [s, e]) {   /* sinnvolle Abschnitte für die Länge */
    if (A.wann === "alle") return [A.je === "jahr" ? "jahr" : "monat", ["monat", "jahr"]];
    const n = Math.round((e - s) / 864e5), o = A.von === "alle" ? ["uhrzeit"] : [], L = [...(n <= 92 ? ["tag"] : []), ...(n > 7 ? ["woche"] : []), ...(n > 27 ? ["monat"] : []), ...(n > 366 ? ["jahr"] : []), ...o];
    return [L.includes(A.je) ? A.je : n > 92 ? "monat" : "tag", L];
  }
  _ebaLade(s, e, je) {
    const C = this._ebaC || (this._ebaC = {}), a = this._ebIso(s), b = this._ebIso(e), k = `${a}:${b}:${je}`, x = C[k];
    if (x && (x.busy || Date.now() - x.t < 120000)) return x.v;
    C[k] = { v: x && x.v, t: Date.now(), busy: true };
    this._hass.callWS({ type: "fenster_heizung/energiebuch_auswertung", start: a, end: b, je }).then((v) => { C[k] = { v, t: Date.now() }; if (!this._ebaM) this._ebaM = v.merk || []; })
      .catch((x2) => { C[k] = { v: x && x.v ? x.v : { fehler: (x2 && x2.message) || "nicht verfügbar" }, t: Date.now() }; })
      .finally(() => { const m = this._modal; if (m && m.type === "ebpdf") this._renderModal(); else if (!m && this._mdActive() === "eb") this._render(); });
    return C[k].v;
  }
  /* [Euro, Netz, Solar, Akku, Ersparnis] → gewählte Größe; null = es gibt nichts zu messen */
  _ebaWert(was, w) {
    if (!w) return ["eur", "kwh", "netz", "spar"].includes(was) ? 0 : null;
    const g = w[1] + w[2] + w[3];
    return { eur: w[0], kwh: g, netz: w[1], ct: w[1] > 0.05 ? w[0] / w[1] * 100 : null, sol: g > 0.05 ? (w[2] + w[3]) / g * 100 : null, spar: w[4] }[was];
  }
  _ebaVon(b, von, was) {   /* Rohwerte eines Abschnitts für die Auswahl */
    if (b.w.alle) return b.w.alle;
    if (von !== "alle") return b.w[von];
    const s = [0, 0, 0, 0, 0]; let da = false;
    this.constructor.EB_K.forEach((k) => { const w = b.w[k]; if (!w || (k === "bt" && (was === "kwh" || was === "sol"))) return; da = true; w.forEach((x, i) => { s[i] += x; }); });
    return da ? s : null;
  }
  _ebaSumme(D, von, was) { const s = [0, 0, 0, 0, 0]; let da = false; D.b.forEach((b) => { const w = this._ebaVon(b, von, was); if (w) { da = true; w.forEach((x, i) => { s[i] += x; }); } }); return this._ebaWert(was, da ? s : null); }
  _ebaName(D, v, dat) {
    const X = this.constructor.EB_Z; if (v === "alle") return dat ? "allen Modulen" : "Alle Module";
    if (X[v]) return dat ? { ev: "dem Auto", gs: "den Geräten", fh: "Heizung und Luft", ww: "dem Warmwasser", wk: "den weiteren Kosten", ef: "den weiteren Geräten", bt: "dem Akku aus dem Netz", rest: "dem übrigen Haus" }[v] : X[v][0];
    return (D && D.namen && D.namen[v] && D.namen[v][0]) || v.slice(3) || "Gerät";
  }
  _ebaAchse(je, s, lang, zwei) {
    if (je === "uhrzeit") return lang ? `${s}–${+s + 1} Uhr` : String(s);
    const d = new Date(s + "T12:00:00"), f = (o) => d.toLocaleDateString("de-DE", o);
    if (je === "jahr") return s.slice(0, 4);
    if (je === "monat") return lang ? f({ month: "long", year: "numeric" }) : f({ month: "short" }).replace(".", "") + (zwei ? ` ${s.slice(2, 4)}` : "");
    if (je === "woche") return lang ? `Woche ab ${f({ day: "numeric", month: "long" })}` : f({ day: "2-digit", month: "2-digit" });
    return lang ? f({ weekday: "short", day: "2-digit", month: "2-digit" }) : String(d.getDate());
  }
  /* Alles, was Diagramm, Tabelle und PDF brauchen */
  _ebaRechne(A) {
    const T = this._ebaZeit(A), [je, jeL] = this._ebaJe(A, T), D = this._ebaLade(T[0], T[1], je), R = { T, je, jeL, D };
    if (!D || D.fehler) return R;
    const W = this.constructor.EBA_WAS, K = this.constructor.EB_K, zeit = A.mit === "davor" || A.mit === "vorjahr", Z = zeit ? this._ebaDavor(A, T) : null, C = zeit ? this._ebaLade(Z[0], Z[1], je) : null;
    const vonC = zeit ? A.von : A.mit, da = zeit ? C && !C.fehler : !!A.mit, Q = zeit ? C : D, ab = (v) => D.ab[je === "uhrzeit" ? "uhr" : v === "rest" || v === "bt" ? "alle" : v.split(":")[0]] || "";
    const zwei = new Date(D.start + "T12:00:00").getFullYear() !== new Date(T[1] - 1).getFullYear(), stapel = A.von === "alle" && je !== "uhrzeit" && ["eur", "kwh", "netz"].includes(A.was);
    R.b = D.b.map((b, i) => { const c = da && (zeit ? Q.b[i] : b); return { kurz: this._ebaAchse(je, b.s, false, zwei), lang: this._ebaAchse(je, b.s, true), v: this._ebaWert(A.was, this._ebaVon(b, A.von, A.was)), c: c ? this._ebaWert(A.was, this._ebaVon(c, vonC, A.was)) : null, w: stapel ? K.map((k) => (k === "bt" && A.was === "kwh" ? 0 : Math.max(0, this._ebaWert(A.was, b.w[k]) || 0))) : null }; });
    R.stapel = stapel; R.sum = this._ebaSumme(D, A.von, A.was); R.csum = da ? this._ebaSumme(Q, vonC, A.was) : null; R.laedt = zeit && !C;
    R.leer = !R.b.some((b) => b.v != null && Math.abs(b.v) > 0.004);
    const a0 = ab(A.von), datum = (s) => new Date(s + "T12:00:00").toLocaleDateString("de-DE"); R.hin = [];
    if (A.von === "alle" && A.was === "eur" && D.b.some((b) => b.w.wk)) R.hin.push("Das sind die Stromkosten. Gas, Wasser und Grundpreis wählst du unter „von“ bei „Weitere Kosten“.");
    if (a0 && a0 > D.start && a0 < D.end) R.hin.push(`Werte gibt es ab dem ${datum(a0)}.`);
    R.voll = da; R.cname = zeit ? (A.mit === "vorjahr" ? "im Vorjahr" : "im Zeitraum davor") : `bei ${this._ebaName(D, A.mit, true)}`; R.cleg = zeit ? (A.mit === "vorjahr" ? "Vorjahr" : "Zeitraum davor") : this._ebaName(D, A.mit);
    if (zeit && C && !C.fehler) { const cs = this._ebIso(Z[0]), ce = this._ebIso(Z[1]); if (!a0 || a0 >= ce) { R.voll = false; R.csum = null; R.b.forEach((b) => { b.c = null; }); R.hin.push(`Für den Vergleich gibt es noch keine Werte${a0 ? `. Sie beginnen am ${datum(a0)}` : ""}.`); } else if (a0 > cs) { R.voll = false; R.teil = true; R.hin.push(`Der Vergleich ist unvollständig. Er enthält nur Werte ab dem ${datum(a0)}.`); } }
    if (zeit && C && C.fehler) R.hin.push("Der Vergleich ist gerade nicht verfügbar.");
    if (D.ohne && A.von === "alle" && je !== "uhrzeit") R.hin.push(`An ${D.ohne} ${D.ohne === 1 ? "Tag" : "Tagen"} fehlt der Wert des ganzen Hauses. Dort zählen nur die Module.`);
    if (D.offen > 0.3 && ["eur", "ct", "spar"].includes(A.was)) R.hin.push(`Für ${this._ebKwh(D.offen)} ist kein Preis bekannt. Sie fehlen in den Kosten.`);
    if (D.entg && A.was !== "kwh" && A.was !== "netz" && !A.von.startsWith("wk")) R.hin.push("Eigener Solarstrom zählt mit der entgangenen Vergütung. Das lässt sich in der Übersicht unter „So wird gerechnet“ ausschalten.");
    if (A.was === "spar") R.hin.push("Ersparnis ist, was eigener Solar- und Akkustrom aus dem Netz gekostet hätte. Akku laden aus dem Netz geht davon ab, die Vergütung kommt nicht dazu.");
    if (je === "uhrzeit") R.hin.push(`Summe je Uhrzeit aus ${D.tage} ${D.tage === 1 ? "Tag" : "Tagen"}. Stundenwerte gibt es für 62 Tage und nur für das ganze Haus.`);
    if (stapel || (A.von === "alle" && je !== "uhrzeit")) R.mod = K.map((k) => ({ k, v: this._ebaSumme(D, k, A.was), c: da && zeit && R.csum != null ? this._ebaSumme(Q, k, A.was) : null, b: D.b.map((b) => this._ebaWert(A.was, b.w[k])) })).filter((z) => D.b.some((b) => b.w[z.k]) && !(z.k === "bt" && (A.was === "kwh" || A.was === "sol")));
    R.satz = this._ebaErgebnis(A, R, W); return R;
  }
  _ebaDiff(was, v, c) {   /* Unterschied in Worten */
    if (v == null || c == null) return "";
    const d = v - c, [, , n] = this.constructor.EBA_WAS[was]; if (Math.abs(d) < 0.5 * 10 ** -n) return "gleich viel";
    const e = was === "sol" ? `${num(Math.abs(d), 0)} Prozentpunkte` : this._ebaNum(was, Math.abs(d)), p = was !== "sol" && c > 0.05 && Math.abs(d / c) < 9.995 ? ` (${num(Math.abs(d / c) * 100, 0)} %)` : "";
    return `${e}${p} ${d > 0 ? "mehr" : "weniger"}`;
  }
  _ebaErgebnis(A, R, W) {
    if (R.leer) return "Für diese Auswahl gibt es keine Werte.";
    const wo = A.von === "alle" ? "" : ` ${this._ebaName(R.D, A.von)}`, d = R.voll && R.csum != null ? this._ebaDiff(A.was, R.sum, R.csum) : "";
    return `${W[A.was][0]}${wo}: ${this._ebaNum(A.was, R.sum)}${d ? `, ${d} ${d === "gleich viel" ? "wie" : "als"} ${R.cname}` : ""}.`;
  }
  _ebaWoerter(A, D) {   /* der Satz als Text, für PDF und Namen */
    const W = this.constructor, T = this._ebaZeit(A), [je] = this._ebaJe(A, T); if (A.wann === "alle" && D && D.start) T[0] = new Date(D.start + "T12:00:00"); const dt = (d) => d.toLocaleDateString("de-DE");
    return `${W.EBA_WAS[A.was][0]} von ${this._ebaName(D, A.von, true)}, ${dt(T[0])} bis ${dt(new Date(T[1] - 1))}, je ${W.EBA_JE[je]}${A.mit ? `, verglichen mit ${A.mit === "davor" ? "dem Zeitraum davor" : A.mit === "vorjahr" ? "dem Vorjahr" : this._ebaName(D, A.mit, true)}` : ""}`;
  }
  _ebaSatzbau(A, R) {
    const W = this.constructor, D = R.D && !R.D.fehler ? R.D : this._ebaD, X = W.EB_Z, op = (L, v) => L.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(t)}</option>`).join(""), sel = (f, lb, h) => `<select data-eba="${f}" aria-label="${lb}">${h}</select>`;
    if (R.D && !R.D.fehler) this._ebaD = R.D;
    const N = Object.entries((D && D.namen) || {}).sort((a, b) => a[1][0].localeCompare(b[1][0], "de")), mods = W.EB_K.filter((k) => !D || k === "rest" || k === "bt" || N.some(([i]) => i.startsWith(k + ":")));
    if (A.von !== "alle" && !X[A.von] && !N.some(([i]) => i === A.von)) N.push([A.von, [this._ebaName(D, A.von)]]);
    const gruppen = (v, dat, ohne) => `<optgroup label="Module">${op(mods.filter((k) => k !== ohne).map((k) => [k, this._ebaName(D, k, dat)]), v)}</optgroup>${["ev", "gs", "fh", "ww", "ef"].map((g) => { const L = N.filter(([i]) => i.startsWith(g + ":") && i !== ohne).map(([i, n]) => [i, n[0]]); return L.length ? `<optgroup label="${{ ev: "Fahrzeuge", gs: "Geräte", fh: "Heizung und Luft", ww: "Warmwasser", ef: "Weitere Geräte" }[g]}">${op(L, v)}</optgroup>` : ""; }).join("")}${N.some(([i]) => i.startsWith("wk:")) && A.was === "eur" || String(v).startsWith("wk") ? `<optgroup label="Weitere Kosten">${op([["wk", dat ? "allen weiteren Kosten" : "Weitere Kosten"], ...N.filter(([i]) => i.startsWith("wk:") && i !== ohne).map(([i, n]) => [i, n[0]])], v)}</optgroup>` : ""}`;
    const tg = (d) => this._ebIso(d), frei = A.wann === "frei" ? ` vom <input type="date" data-eba="a" aria-label="Beginn" value="${tg(R.T[0])}" max="${tg(new Date())}"> bis <input type="date" data-eba="b" aria-label="Ende" value="${tg(new Date(R.T[1] - 1))}" max="${tg(new Date())}">` : "";
    return `<div class="besatz ebas">Zeige ${sel("was", "Was", op(Object.entries(W.EBA_WAS).filter(([k]) => k === "eur" || !(A.von + A.mit).includes("wk")).map(([k, v]) => [k, v[0]]), A.was))} von ${sel("von", "Wovon", op([["alle", "allen Modulen"]], A.von) + gruppen(A.von, true))} für ${sel("wann", "Zeitraum", op(Object.entries(W.EBA_WANN), A.wann))}${frei}, je ${sel("je", "Je", op(R.jeL.map((k) => [k, W.EBA_JE[k]]), R.je))}, verglichen mit ${sel("mit", "Verglichen mit", op([["", "nichts"], ["davor", "dem Zeitraum davor"], ["vorjahr", "dem Vorjahr"]], A.mit) + (A.von === "alle" ? "" : gruppen(A.mit, true, A.von)))}.</div>`;
  }
  _ebaBild(A, R) {
    const X = this.constructor.EB_Z, K = this.constructor.EB_K, f = A.von === "alle" ? "var(--sw-akzent)" : X[A.von.split(":")[0]][3], al = R.b.flatMap((b) => [b.v, b.c]).filter((v) => v != null), hi = Math.max(0.01, ...al), lo = Math.min(0, ...al), sp = hi - lo, n0 = -lo / sp * 100, s = R.b[A.sel], C = R.b.some((b) => b.c != null), n = R.b.length, jeder = Math.ceil(n / (this._narrow ? 7 : 16));
    const b1 = (v, c, inh) => (v == null ? `<span class="${c}"></span>` : `<span class="${c}" style="height:${(Math.abs(v) / sp * 100).toFixed(1)}%;bottom:${(v >= 0 ? n0 : n0 - Math.abs(v) / sp * 100).toFixed(1)}%${inh ? "" : `;background:${c === "c" ? "" : f}`}">${inh || ""}</span>`), top = R.b.filter((b) => b.v != null).reduce((a, b) => (!a || b.v > a.v ? b : a), null);
    const teil = (b) => { const g = b.w.reduce((a, x) => a + x, 0); return g > 0 ? b.w.map((x, j) => (x > 0 ? `<i style="--f:${X[K[j]][3]};height:${(x / g * 100).toFixed(2)}%"></i>` : "")).join("") : "<i></i>"; };
    const da = R.stapel ? K.filter((_, j) => R.b.some((b) => b.w[j] > 0.005)) : [];
    return `<section class="card"><h3 class="pnh">${this.constructor.EBA_WAS[A.was][0]} je ${this.constructor.EBA_JE[R.je]}${top ? `<small>höchster Wert: ${esc(top.lang)}</small>` : ""}</h3><div class="ebc eba${s ? " w" : ""}">${R.b.map((b, i) => `<button class="${i === A.sel ? "on" : ""}" data-act="n2ebasel" data-k="${i}" aria-label="${esc(b.lang)}: ${this._ebaNum(A.was, b.v)}">${C ? b1(b.c, "c") : ""}${b1(b.v, C ? "v h" : "v", R.stapel ? teil(b) : "")}</button>`).join("")}${lo < 0 ? `<hr style="bottom:${n0.toFixed(1)}%">` : ""}</div><div class="ebx" aria-hidden="true">${R.b.map((b, i) => `<span>${i % jeder ? "" : esc(b.kurz)}</span>`).join("")}</div>
      ${da.length || C ? `<div class="ebl">${da.map((k) => `<span style="--f:${X[k][3]}"><i></i>${k === "bt" ? "Akku laden" : X[k][0]}</span>`).join("")}${!da.length ? `<span style="--f:${f}"><i></i>${esc(this._ebaName(R.D, A.von))}</span>` : ""}${C ? `<span class="cv"><i></i>${esc(R.cleg)}</span>` : ""}</div>` : ""}
      <div class="ebd" role="status">${s ? `<b>${esc(s.lang)}: ${this._ebaNum(A.was, s.v)}</b>${s.c != null ? ` · ${esc(R.cleg)}: ${this._ebaNum(A.was, s.c)}` : ""}${s.w ? s.w.map((v, j) => (v > 0.005 ? ` · ${K[j] === "bt" ? "Akku laden" : X[K[j]][0]} ${this._ebaNum(A.was, v)}` : "")).join("") : ""}` : "Tippe auf eine Säule für die Werte."}</div></section>`;
  }
  /* Tabelle: Kopf, Zeilen, Summe. Für die Seite und fürs PDF */
  _ebaTafel(A, R, breit) {
    const eng = !breit, kz = (k) => (k === "fh" && eng ? "Heizung, Luft" : k === "bt" && eng ? "Akku laden" : this.constructor.EB_Z[k][0]), cl = eng && A.mit === "davor" ? "Davor" : R.cleg, Z = (v) => (v == null ? "–" : num(v, this.constructor.EBA_WAS[A.was][2])), E = (v) => (eng ? Z(v) : this._ebaNum(A.was, v)), C = R.csum != null, sg = A.was === "ct" || A.was === "sol" ? "Gesamt" : "Summe", dif = (v, c) => (v == null || c == null ? "–" : `${v - c > 0 ? "+" : ""}${Z(v - c)}`.replace("+-", "-"));
    if (R.mod && breit && R.b.length > 1) return { art: "p", kopf: [this.constructor.EBA_JE[R.je], ...R.mod.map((m) => ({ bt: "Akku laden", ef: "Weitere", fh: "Heizung", rest: "Übriges" }[m.k] || kz(m.k))), sg, ...(C ? [cl] : [])], z: R.b.map((b, i) => [b.lang, ...R.mod.map((m) => Z(m.b[i])), Z(b.v), ...(C ? [Z(b.c)] : [])]), s: [sg, ...R.mod.map((m) => Z(m.v)), E(R.sum), ...(C ? [E(R.csum)] : [])] };
    if (R.mod) return { art: "k", kopf: ["Modul", this.constructor.EBA_WAS[A.was][0], ...(C ? [cl, "Unterschied"] : [])], z: R.mod.map((m) => [kz(m.k), E(m.v), ...(C ? [E(m.c), dif(m.v, m.c)] : [])]), s: [sg, E(R.sum), ...(C ? [E(R.csum), dif(R.sum, R.csum)] : [])] };
    return { art: "b", kopf: [this.constructor.EBA_JE[R.je], A.von === "alle" ? this.constructor.EBA_WAS[A.was][0] : this._ebaName(R.D, A.von), ...(C ? [cl, "Unterschied"] : [])], z: R.b.map((b) => [b.lang, E(b.v), ...(C ? [E(b.c), dif(b.v, b.c)] : [])]), s: [sg, E(R.sum), ...(C ? [E(R.csum), dif(R.sum, R.csum)] : [])] };
  }
  _ebaTab(A, R) {
    const T = this._ebaTafel(A, R, !this._narrow), viele = T.z.length > 14, L = viele && !A.mehr ? T.z.slice(0, 10) : T.z, r = (w, t) => `<tr>${w.map((x, i) => (i ? `<td>${esc(x)}</td>` : `<${t} scope="row">${esc(x)}</${t}>`)).join("")}</tr>`;
    return `<section class="card"><h3 class="pnh">Als Tabelle<small>${this.constructor.EBA_WAS[A.was][0]} in ${{ "€": "Euro", ct: "ct je kWh", "%": "Prozent" }[this.constructor.EBA_WAS[A.was][1]] || "kWh"}</small></h3><div class="ebtw"><table class="ebt${T.kopf.length > 8 ? " eng" : ""}"><thead><tr>${T.kopf.map((x) => `<th scope="col">${esc(x)}</th>`).join("")}</tr></thead><tbody>${L.map((w) => r(w, "th")).join("")}</tbody><tfoot>${r(T.s, "th")}</tfoot></table></div>${viele ? `<button class="ebauf" data-act="n2ebamehr">${A.mehr ? "weniger zeigen" : `alle ${T.z.length} Zeilen zeigen`}</button>` : ""}</section>`;
  }
  _ebaGleich(a, b) { return ["was", "von", "wann", "je", "mit"].every((k) => a[k] === b[k]) && (a.wann !== "frei" || (a.a === b.a && a.b === b.b)); }
  _ebaSeite(R0, tabs) {
    if (!this._spnS().active) return `<sw-modulseite ${this._n2Kopf(R0, "Eigene Auswertungen mit Vergleich.")}><div>${tabs}<section class="card"><div class="n2leer">Die Auswertung gibt es für Sponsoren: Kosten, Verbrauch, Preis, Solaranteil und Ersparnis für jedes Modul und Gerät, mit Vergleich zum Vorjahr. <button class="lnk" data-act="spnopen">Mehr dazu</button></div></section></div></sw-modulseite>`;
    const A = this._ebaS(), R = this._ebaRechne(A), M = this._ebaM || [], da = M.find((x) => this._ebaGleich(x, A));
    const chip = (x, k) => `<button class="${this._ebaGleich(x, A) ? "on" : ""}" aria-pressed="${this._ebaGleich(x, A)}" data-act="n2ebavor" data-k="${k}">${esc(x.name)}</button>`;
    const wahl = `<section class="card">${this._ebaSatzbau(A, R)}<div class="ebach" role="group" aria-label="Auswertungen">${M.map((x, i) => chip(x, `m${i}`)).join("")}${this.constructor.EBA_VOR.map((x, i) => (M.some((y) => this._ebaGleich(x, y)) ? "" : chip(x, `v${i}`))).join("")}</div></section>`;
    const D = R.D, leer = (t) => `<sw-modulseite ${this._n2Kopf(R0, t)}><div>${tabs}${wahl}<section class="card"><div class="n2leer">${t}</div></section></div></sw-modulseite>`;
    if (!D) return leer("Die Auswertung wird gerechnet.");
    if (D.fehler) return leer("Die Auswertung ist gerade nicht verfügbar. Versuche es in einer Minute noch einmal.");
    if (R.leer) return leer("Für diese Auswahl gibt es keine Werte.");
    const merk = `<div class="card raside" slot="seite"><h3>Merken</h3>${da ? `<div class="n2leer">„${esc(da.name)}“ ist gemerkt.</div><button class="pillbtn" style="margin-top:10px" data-act="n2ebaweg">Nicht mehr merken</button>` : M.length >= 20 ? `<div class="n2leer">20 Auswertungen sind gemerkt, mehr geht nicht. Entferne zuerst eine.</div>` : `<input class="ebain" data-eba="name" maxlength="40" aria-label="Name der Auswertung" placeholder="Name der Auswertung" value="${esc(A.neu || "")}"><button class="pillbtn pri" style="margin-top:10px" data-act="n2ebamerk">Merken</button>`}</div>`;
    return `<sw-modulseite ${this._n2Kopf(R0, R.satz)}><div>${tabs}${wahl}${this._ebaBild(A, R)}${this._ebaTab(A, R)}${R.hin.length || R.laedt ? `<section class="card">${(R.laedt ? ["Der Vergleich wird gerechnet."] : []).concat(R.hin).map((t) => `<div class="ebok n">${ic("info", 18)}<span>${esc(t)}</span></div>`).join("")}</section>` : ""}</div>${merk}
      <div class="card raside" slot="seite"><h3>Als PDF</h3><div class="n2leer">Diese Auswertung mit Diagramm und Tabelle.</div><button class="pillbtn" style="margin-top:10px" data-act="n2ebpdfa">PDF erstellen</button></div></sw-modulseite>`;
  }
  _ebaWahl(i) {   /* change-Ereignis aus 06-ereignisse */
    const A = this._ebaS(), k = i.dataset.eba; if (k === "name") { A.neu = i.value; return; }
    if ((k === "a" || k === "b") && !i.value) return;
    if (k === "wann" && i.value === "frei") { const T = this._ebaZeit(A); A.a = this._ebIso(T[0]); A.b = this._ebIso(new Date(T[1] - 1)); }
    A[k] = i.value; A.sel = -1; A.mehr = false;
    if (k === "von" && (A.von === "alle" ? !["", "davor", "vorjahr"].includes(A.mit) : A.mit === A.von)) A.mit = "";
    if ((A.von + A.mit).includes("wk")) A.was = "eur";
    A.je = this._ebaJe(A, this._ebaZeit(A))[0]; this._render();
  }
  _ebaMerken(L) {
    const alt = this._ebaM; this._ebaM = L; this._render();
    this._hass.callWS({ type: "fenster_heizung/energiebuch_merken", liste: L }).catch(() => { this._ebaM = alt; this._toast("Die Auswertung konnte nicht gespeichert werden"); this._render(); });
  }
  _ebaAct(a, k) {
    const S = this._ebS(), A = this._ebaS(), M = this._ebaM || [];
    if (a === "n2ebatab") S.tab = k;
    else if (a === "n2ebasel") A.sel = A.sel === +k ? -1 : +k;
    else if (a === "n2ebamehr") A.mehr = !A.mehr;
    else if (a === "n2ebavor") { const x = (k[0] === "m" ? M : this.constructor.EBA_VOR)[+k.slice(1)]; if (x) S.a = { ...x, sel: -1 }; }
    else if (a === "n2ebaweg") { this._ebaMerken(M.filter((x) => !this._ebaGleich(x, A))); return true; }
    else if (a === "n2ebamerk") {
      const e = this.shadowRoot.querySelector('[data-eba="name"]'), n = ((e && e.value) || A.neu || "").trim().slice(0, 40); if (!n) { this._toast("Gib der Auswertung einen Namen"); if (e) e.focus(); return true; }
      const x = { name: n, was: A.was, von: A.von, wann: A.wann, je: A.je, mit: A.mit, ...(A.wann === "frei" ? { a: A.a, b: A.b } : {}) }; A.neu = ""; this._ebaMerken([...M, x]); return true;
    }
    this._render(); return true;
  }
