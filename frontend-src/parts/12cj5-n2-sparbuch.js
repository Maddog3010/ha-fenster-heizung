  /* ================= next2: Modul 13 Sparbuch =================
     Was der Speicher gespart hat, je Tag, Monat und Jahr. Grün: was er in der reinen Automatik gespart hätte (im Backend mitgerechnet, batterie_sparbuch.py),
     violett: was der Sparpilot dazu bringt. Dazu, welche Betriebsart aktiv war und was der Akku getan hat. */
  static BT_MO = { P: ["Sparpilot", "p"], K: ["Sparpilot mit KI", "k"], A: ["Automatik", "a"], V: ["PV laden", "v"], H: ["Haus aus Batterie", "h"], L: ["Halten", "l"], N: ["Netzladen von Hand", "n"], X: ["Speicher regelt selbst", "x"] };
  static BT_TA = { s: ["lädt mit Sonne", "sonne", "sun", "Sonne"], n: ["lädt aus dem Netz", "netz", "mast", "Netz"], h: ["versorgt das Haus", "entladen", "home", "Haus"], w: ["wartet", "wartet", "pause", "Wartet"] };
  _btSIso(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
  _btSLade() {
    const S = this._btS || (this._btS = { zeit: "monat", k: {}, d: {}, tag: "" }), n = { tag: 10, monat: 7, jahr: 4 }[S.zeit], heute = this._btSIso(new Date()), k = S.k[S.zeit] || heute.slice(0, n), key = `${S.zeit}|${k}`, E = S.d[key];
    S.jetzt = { k, heute, d: E && E.d, da: heute.slice(0, n) === k };
    if (!this._hass || S.busy === key || (E && Date.now() - E.t < 300000)) return S;
    S.busy = key;
    this._hass.callWS({ type: "fenster_heizung/batterie_get", zeit: S.zeit, k }).then((r) => { S.d[key] = { t: Date.now(), d: r && r.summe || r && "e" in r ? r : null }; }).catch(() => { S.d[key] = { t: Date.now() - 270000, d: E ? E.d : null }; })
      .finally(() => { S.busy = ""; if (this._mdActive() === "bt" || (this._tm2Shows && this._tm2Shows("bt"))) this._render(); });
    return S;
  }
  /* Der laufende Monat, egal was im Sparbuch gerade aufgeschlagen ist */
  _btSMonat() {
    const S = this._btS || (this._btSLade(), this._btS), z = S.zeit, k = S.k.monat; S.zeit = "monat"; delete S.k.monat;
    const d = this._btSLade().jetzt.d; S.zeit = z; if (k) S.k.monat = k; return d;
  }
  _btSNenn(zeit, k, lang) {
    const d = new Date(`${k}${{ tag: "", monat: "-01", jahr: "-01-01" }[zeit]}T12:00:00`);
    return zeit === "jahr" ? k : d.toLocaleDateString("de-DE", zeit === "monat" ? { month: "long", year: "numeric" } : lang ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "short", day: "numeric", month: "long" }).replace(".,", ",");
  }
  _btSAct(a, k) {
    const S = this._btSLade(), Z = S.zeit, j = S.jetzt;
    if (a === "z") { S.zeit = k; if (k === "monat" && j.k.length === 10) S.k.monat = j.k.slice(0, 7); }
    else if (a === "w") { const d = new Date(`${j.k}${{ tag: "", monat: "-01", jahr: "-01-01" }[Z]}T12:00:00`); if (Z === "tag") d.setDate(d.getDate() + +k); else if (Z === "monat") d.setMonth(d.getMonth() + +k); else d.setFullYear(d.getFullYear() + +k); S.k[Z] = this._btSIso(d).slice(0, j.k.length); S.tag = ""; }
    else if (a === "t") { S.tag = S.tag === k ? "" : k; }
    else if (a === "auf") { const z = k.length === 10 ? "tag" : "monat"; S.zeit = z; S.k[z] = k; S.tag = ""; }
    this._render(); return true;
  }
  _btSKopf(S) {
    const Z = S.zeit, j = S.jetzt, D = j.d, weg = D && D.seit && j.k <= D.seit.slice(0, j.k.length);
    return `<div class="btph"><h3 class="pnh">Sparbuch</h3><span class="rasg pnst" role="group" aria-label="Zeitraum">${[["tag", "Tag"], ["monat", "Monat"], ["jahr", "Jahr"]].map(([k, t]) => `<button class="${Z === k ? "on" : ""}" aria-pressed="${Z === k}" data-act="n2bts_z" data-k="${k}">${t}</button>`).join("")}</span></div>${this._btSBlatt(S, weg)}`;
  }
  _btSBlatt(S, weg) { const Z = S.zeit, j = S.jetzt; return `<div class="sbbl"><button class="btx" data-act="n2bts_w" data-k="-1" aria-label="Zurück" ${weg ? "disabled" : ""}>‹</button><b>${Z === "tag" && j.da ? "Heute" : this._btSNenn(Z, j.k)}</b><button class="btx" data-act="n2bts_w" data-k="1" aria-label="Weiter" ${j.da ? "disabled" : ""}>›</button></div>`; }
  _btSSumme(S) { const D = S.jetzt.d, s = S.zeit === "tag" ? { e: D.e, a: D.a, ki: D.ki } : D.summe; return { e: s.e / 100, a: s.a / 100, o: (s.e - s.a) / 100, ki: s.ki == null ? null : s.ki / 100 }; }
  /* Kernaussage in einem Satz */
  _btSSatz(S) {
    const Z = S.zeit, j = S.jetzt, D = j.d, s = this._btSSumme(S), g = (v) => this._btGeld(Math.abs(v)), W = Z === "tag" ? (j.da ? "Heute hast du bisher" : `Am ${this._btSNenn("tag", j.k, true)} hast du`) : Z === "monat" ? (j.da ? `Im ${new Date(`${j.k}-01T12:00:00`).toLocaleDateString("de-DE", { month: "long" })} hast du bisher` : `Im ${this._btSNenn("monat", j.k)} hast du`) : `${j.k} hast du${j.da ? " bisher" : ""}`;
    if (Math.abs(s.e) < 0.005 && Math.abs(s.o) < 0.005) return Z === "tag" && !j.da && !D.da ? "An diesem Tag wurde nicht gezählt." : `${W} noch nichts gespart.`;
    if (s.e < -0.005) return `${W.replace("hast du", "hat der Akku")} ${g(s.e)} mehr gekostet als gespart.${Z === "tag" ? " Er hat Strom gekauft, den er noch nicht abgegeben hat." : ""}`;
    return `${W} ${g(s.e)} gespart.${s.o >= 0.005 ? ` ${g(s.o)} davon kommen von der Optimierung.` : s.o <= -0.005 ? ` Ohne Optimierung wären es ${g(s.a)} gewesen.` : ""}`;
  }
  _btSWerte(S) {
    const Z = S.zeit, D = S.jetzt.d, s = this._btSSumme(S), E = D.energie || {}, L = [["Gespart", this._btGeld(s.e), E.raus > 0.004 ? `${this._btKwh(E.raus)} kWh ins Haus` : ""], ["Akku ohne Optimierung", this._btGeld(s.a), "reine Automatik, berechnet"], ["Durch Optimierung", this._btGeld(s.o, true), s.ki != null ? `davon KI ${this._btGeld(s.ki, true)}` : s.e > 0.05 && s.o > 0 ? `${num(s.o / s.e * 100, 0)} % der Ersparnis` : "macht der Sparpilot"]];
    if (Z === "tag") L.push(["Strom aus dem Netz", D.netz == null ? "–" : `${num(D.netz / 100, 2)} €`, D.netz == null ? "nicht gezählt" : `ganzes Haus mit ${D.auto ? "Auto und " : ""}Akku-Laden<br>ohne Akku ${num((D.netz + D.e) / 100, 2)} €`]);
    else if (Z === "jahr" && D.kauf) L.push(["Akku bezahlt", `${num(Math.max(0, D.alles) / D.kauf, 0)} %`, `von ${num(D.kauf, 0)} €, seit Beginn`]);
    else { const b = D.liste.reduce((a, x) => (!a || x.e > a.e ? x : a), null); L.push([Z === "monat" ? "Bester Tag" : "Bester Monat", b && b.e > 0.5 ? this._btGeld(b.e / 100) : "–", b && b.e > 0.5 ? (Z === "monat" ? this._btSNenn("tag", b.k) : new Date(`${b.k}-01T12:00:00`).toLocaleDateString("de-DE", { month: "long" })) : ""]); }
    return L;
  }
  _btSLeg(L) { return `<div class="btvl">${L.map(([c, t, g]) => `<span class="bz ${c}"><i aria-hidden="true">${g ? ic(g, 16) : ""}</i>${t}</span>`).join("")}</div>`; }
  /* Balken je Tag oder Monat */
  _btSBalken(S) {
    const D = S.jetzt.d, mon = S.zeit === "jahr", N = mon ? 12 : new Date(+S.jetzt.k.slice(0, 4), +S.jetzt.k.slice(5), 0).getDate(), M = Object.fromEntries(D.liste.map((x) => [x.k, x])), K = Array.from({ length: N }, (_, i) => `${S.jetzt.k}-${String(i + 1).padStart(2, "0")}`);
    const teile = (x) => { const o = Math.max(0, x.e - x.a), a = Math.max(0, Math.min(x.a, x.e)); return x.e > 0 ? [a, x.e - a] : [0, 0, -x.e]; }, mx = Math.max(5, ...D.liste.map((x) => x.e)), mn = Math.min(0, ...D.liste.map((x) => x.e)), st = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((x) => mx / x <= 4) || 10000, top = Math.ceil(mx / st - 1e-9) * st, bot = mn < -0.5 ? -Math.ceil(-mn / st) * st : 0, h = (v) => (v / (top - bot) * 100).toFixed(1), z0 = h(-bot);
    const best = D.liste.reduce((a, x) => (!a || x.e > a.e ? x : a), null), sel = M[S.tag] && S.tag, heute = S.jetzt.heute.slice(0, mon ? 7 : 10), T = Array.from({ length: Math.round((top - bot) / st) + 1 }, (_, i) => bot + i * st), eur = top >= 100;
    const sp = K.map((k, i) => { const x = M[k], [a, o, m] = x ? teile(x) : [0, 0], n = i + 1, vor = !x || (D.seit && k < D.seit.slice(0, k.length)), lb = mon ? new Date(`${k}-01T12:00:00`).toLocaleDateString("de-DE", { month: "short" }).replace(".", "") : n % 4 === 1 ? `${n}.` : "";
      return `<button class="${sel === k ? "sel" : ""}${k === heute ? " h" : ""}" data-act="n2bts_t" data-k="${k}" ${vor ? "disabled" : ""} aria-pressed="${sel === k}" aria-label="${esc(this._btSNenn(mon ? "monat" : "tag", k, true))}${x ? `: ${this._btGeld(x.e / 100)} gespart, davon ${this._btGeld((x.e - x.a) / 100)} durch Optimierung` : ""}"><span class="p">${x && x.e > 0.05 && (mon || x === best) ? `<u style="bottom:calc(${(+z0 + +h(x.e)).toFixed(1)}% + 5px)">${mon && x.e >= 100 ? `${num(x.e / 100, 0)} €` : num(x.e, 0)}</u>` : ""}${o ? `<i class="o" style="bottom:${(+z0 + +h(a)).toFixed(1)}%;height:${h(o)}%"></i>` : ""}${a ? `<i class="a${o ? "" : " z"}" style="bottom:${z0}%;height:${h(a)}%"></i>` : ""}${m ? `<i class="m" style="bottom:${(z0 - h(m)).toFixed(1)}%;height:${h(m)}%"></i>` : ""}</span><small>${lb}</small></button>`; }).join("");
    return `<div class="sbb${mon ? " j" : ""}"><div class="ax">${T.map((v) => `<span style="bottom:${h(v - bot)}%">${eur ? `${num(v / 100, st < 100 ? 2 : 0)} €` : `${v} ct`}</span>`).join("")}</div><div class="pl"><div class="gl" aria-hidden="true">${T.map((v) => `<s class="${v ? "" : "n"}" style="bottom:${h(v - bot)}%"></s>`).join("")}</div>${sp}</div></div>`;
  }
  _btSInfo(S) {
    const mon = S.zeit === "jahr", x = S.jetzt.d.liste.find((y) => y.k === S.tag); if (!x) return `<p class="btzi v" aria-live="polite">Tippe auf einen ${mon ? "Monat" : "Tag"}, um ihn genauer zu sehen.</p>`;
    const o = (x.e - x.a) / 100;
    return `<p class="btzi" aria-live="polite"><span><b>${this._btSNenn(mon ? "monat" : "tag", x.k, true)}:</b> ${this._btGeld(x.e / 100)} gespart${Math.abs(o) >= 0.005 ? `, davon ${this._btGeld(o)} durch die Optimierung` : ""}.</span><button class="lnk" data-act="n2bts_auf" data-k="${x.k}">${mon ? "Monat" : "Tag"} öffnen</button></p>`;
  }
  /* Verlauf eines Tages: beide Linien in ct */
  /* Welcher Sparpilot an diesem Tag geschaltet hat (0 = keiner mit KI) und die Linien dazu: [Klasse, Name, ct] */
  _btSAkt(D) { return D.akt || (D.v1 ? 2 : 0); }
  _btSPiloten(D) {
    const akt = this._btSAkt(D), P = [["sbei", 1, D.v1, D.p], ["sbo", 2, D.v2, D.z], ["sbdr", 3, D.v3, D.r]].filter(([, n, v]) => n === akt || v).map(([c, n, , ct]) => [c, `Sparpilot ${n}${n === 3 ? " (Test)" : ""}${n === akt ? " (aktiv)" : ""}`, n === akt ? D.e : ct]);
    if (!akt) P.unshift(["sbo", "mit Optimierung", D.e]);
    return [...P, ["sba", "Ohne Optimierung", D.a]];
  }
  _btSLinie(D) {
    const akt = this._btSAkt(D), L = ["ve", "va", "v1", "v2", "v3"].map((f) => D[f] || []), W = L.flat().filter((v) => v != null); if (W.length < 4) return "";
    const st = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((x) => (Math.max(...W, 1) - Math.min(...W, 0)) / x <= 4) || 1000, top = Math.ceil(Math.max(...W, 1) / st) * st, bot = Math.floor(Math.min(...W, 0) / st) * st, y = (v) => (100 - (v - bot) / (top - bot) * 100).toFixed(1), T = Array.from({ length: Math.round((top - bot) / st) + 1 }, (_, i) => bot + i * st);
    const pf = (A) => { let an = false; return A.map((v, i) => { if (v == null) { an = false; return ""; } const s = `${an ? "L" : "M"}${i + 1},${y(v)}`; an = true; return s; }).join(""); };
    return `<div class="sbl"><div class="ax">${T.map((v) => `<span style="bottom:${100 - y(v)}%">${v} ct</span>`).join("")}</div><div class="pl"><div class="gl" aria-hidden="true">${T.map((v) => `<s class="${v ? "" : "n"}" style="bottom:${100 - y(v)}%"></s>`).join("")}</div><svg viewBox="0 0 96 100" preserveAspectRatio="none" role="img" aria-label="Ersparnis im Lauf des Tages">${[["a", 1], ...(akt === 1 ? [] : [["e", 2]]), ...(akt === 2 ? [] : [["z", 3]]), ["d", 4], [akt === 1 ? "o eins" : "o", 0]].filter(([, i]) => !i || i === 1 || D[["ve", "va", "v1", "v2", "v3"][i]]).map(([c, i]) => `<path class="${c}" d="${pf(L[i])}" vector-effect="non-scaling-stroke"/>`).join("")}</svg></div>${this._btSUhr()}</div>`;
  }
  _btSUhr() { return `<div class="sbu" aria-hidden="true">${[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => `<span style="left:${(h / 24 * 100).toFixed(1)}%">${h}</span>`).join("")}</div>`; }
  _btSTeile(t) { const B = []; for (let i = 0; i < 96; i++) { const c = t[i] || " ", l = B[B.length - 1]; if (l && l.c === c) l.n++; else B.push({ c, s: i, n: 1 }); } return B; }
  _btSBand(t, art, text) {
    const X = art === "b" ? this.constructor.BT_MO : this.constructor.BT_TA, z = (i) => `${Math.floor(i / 4)}${i % 4 ? `:${String(i % 4 * 15).padStart(2, "0")}` : ""}`;
    return `<div class="sbz">${this._btSTeile(t).map((x) => { const d = X[x.c]; return `<span class="${d ? (art === "b" ? `m${d[1]}` : d[1]) : "leer"}" style="flex:${x.n}" title="${d ? esc(`${d[0]}, ${z(x.s)} bis ${z(x.s + x.n)} Uhr`) : ""}">${d && text ? `<em>${art === "b" ? d[0] : d[3]}<small>${z(x.s)}–${z(x.s + x.n)}</small></em>` : ""}</span>`; }).join("")}</div>`;
  }
  _btSStd(std) {
    const L = Object.entries(std).filter(([, h]) => h >= 0.1), X = this.constructor.BT_MO, sum = L.reduce((a, x) => a + x[1], 0); if (!L.length) return "";
    return `<div class="sbz g">${L.map(([m, h]) => `<span class="m${X[m][1]}" style="flex:${h}">${h / sum > 0.14 ? `<em>${X[m][0]}</em>` : ""}</span>`).join("")}</div><div class="sbh">${L.map(([m, h]) => `<div><i class="m${X[m][1]}" aria-hidden="true"></i><span>${X[m][0]}</span><b>${num(h, h < 10 ? 1 : 0)} Std.</b></div>`).join("")}</div>`;
  }
  _btSpar() {
    const S = this._btSLade(), Z = S.zeit, D = S.jetzt.d, wrap = (h) => `<section class="card btsb">${this._btSKopf(S)}${h}</section>`, k = (g, t) => `<h4 class="sbk"><i aria-hidden="true">${this._gx(g, 28) || ""}</i>${t}</h4>`;
    if (!D) return wrap(`<p class="btp">${S.busy ? "Das Sparbuch wird geladen." : "Das Sparbuch ist gerade nicht erreichbar."}</p>`);
    if (!D.seit) return wrap(`<p class="btp">Noch keine Werte. Gezählt wird ab jetzt, sobald der Speicher seine Leistung und das Haus die Netzleistung meldet.</p>`);
    const werte = `<div class="sbw">${this._btSWerte(S).map(([t, w, u]) => `<div><small>${t}</small><b>${w}</b><small>${u}</small></div>`).join("")}</div>`, seit = (d) => new Date(`${d}T12:00:00`).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
    const fuss = `<p class="btp mut">Gezählt seit ${seit(D.seit)}${D.opt_seit && D.opt_seit !== D.seit ? `, der Anteil der Optimierung seit ${seit(D.opt_seit)}` : ""}. „Ohne Optimierung“ ist berechnet: Ein gedachter Akku läuft in der reinen Automatik neben deinem her. Alterung${D.kauf ? "" : ", Anschaffung"} und Kosten der KI sind nicht enthalten.</p>`, farb = this._btSLeg([["sba", "Akku ohne Optimierung"], ["sbo", "durch die Optimierung dazu"]]), tat = this._btSLeg(["s", "n", "h", "w"].map((c) => { const x = this.constructor.BT_TA[c]; return [x[1], x[0], x[2]]; }));
    let h = `<p class="btkern">${esc(this._btSSatz(S))}</p>${werte}`;
    if (Z === "tag") {
      const l = D.ve ? this._btSLinie(D) : "";
      if (l) h += `${k("price", "Wann wurde gespart?")}<div class="mulde">${this._btSLeg(this._btSPiloten(D).map(([c, n, ct]) => [c, `${n} ${this._btGeld(ct / 100)}`]))}${l}${D.v1 || D.v2 || D.v3 ? `<p class="btp mut">Durchgezogen ist, was wirklich geschaltet hat. Gestrichelt ist berechnet: Ein gedachter Akku läuft daneben her.</p>` : ""}${D.v3 ? `<p class="btp mut">Sparpilot 3 ist im Test und schaltet nichts. Er rechnet Einspeisevergütung, drei Sonnen-Fälle und den Verschleiß mit (angenommen 4 ct je kWh, im Betrag nicht abgezogen).</p>` : ""}</div>${Math.min(...D.ve.filter((v) => v != null)) < -2 ? `<p class="btp mut">Geht die Linie nach unten, kauft der Akku Strom. Das zahlt sich aus, wenn er ihn später zu einem höheren Preis abgibt.</p>` : ""}`;
      if (D.t) h += `${k("schedule", "Welche Betriebsart war aktiv?")}<div class="mulde"><div class="sbg"><b>Betriebsart</b>${this._btSBand(D.b, "b", true)}<b>Akku</b>${this._btSBand(D.t, "t", true)}<span></span>${this._btSUhr()}</div>${tat}</div>`;
      const w = [["grid", "Billig gekauft, teuer vermieden", "Strom aus dem Netz, zu einer teureren Zeit verbraucht", D.wn], ["sun", "Sonne gespeichert", "Überschuss vom Dach, später im Haus verbraucht", D.ws]].filter((x) => x[3] != null && Math.abs(x[3]) >= 0.5);
      if (w.length) h += `${k("sun", "Womit wurde gespart?")}${w.map((x) => `<div class="raz"><i aria-hidden="true">${this._gx(x[0], 26) || ""}</i><span><b>${x[1]}</b><small>${x[2]}</small></span><em>${this._btGeld(x[3] / 100, true)}</em></div>`).join("")}`;
      return wrap(h + this._btSQuellen(D) + fuss);
    }
    h += `${k("price", Z === "monat" ? "Was wurde jeden Tag gespart?" : "Was wurde jeden Monat gespart?")}<div class="mulde">${farb}${this._btSBalken(S)}</div>${this._btSInfo(S)}`;
    const std = this._btSStd(D.std); if (std) h += `${k("schedule", "Welche Betriebsart war aktiv?")}<div class="mulde">${std}</div>`;
    if (D.band && D.band.length) h += `${k("battery", "Was hat der Akku getan?")}<div class="mulde">${tat}<div class="sbr">${D.band.map((x) => `<b>${x.k === S.jetzt.heute ? "heute" : new Date(`${x.k}T12:00:00`).toLocaleDateString("de-DE", { weekday: "short", day: "numeric" }).replace(".,", "").replace(",", "")}</b>${this._btSBand(x.t, "t", false)}<em>${this._btGeld(x.e / 100)}</em>`).join("")}<span></span>${this._btSUhr()}<span></span></div></div>`;
    return wrap(h + this._btSQuellen(D) + fuss);
  }
  /* Was aus dem Überschuss in den Akku ging, je Solaranlage */
  _btSQuellen(D) {
    const Q = D.quellen, N = D.namen || []; if (!Q || Q[0].kwh + Q[1].kwh < 0.05) return "";
    const F = ["var(--sw-fuell-sonne,var(--sw-sonne))", "var(--sw-warn,#f08a4b)"];
    return `<h4 class="sbk"><i aria-hidden="true">${this._gx("sun", 28) || ""}</i>Aus dem Überschuss in den Akku</h4>${Q.map((q, i) => `<div class="raz"><i aria-hidden="true" class="btqp" style="background:${F[i]}"></i><span><b>${esc(N[i] || "")}</b><small>${num(q.kwh, 1)} kWh</small></span><em>${q.ct == null ? "" : this._btGeld(q.ct / 100, true)}</em></div>`).join("")}<div class="sbz g">${Q.map((q, i) => `<span style="flex:${q.kwh || 0.001};--b:${F[i]}"></span>`).join("")}</div><p class="btp mut">Liefern beide gleichzeitig, wird nach ihrer Leistung in dem Moment aufgeteilt. Das ist geschätzt.</p>`;
  }
  /* Tablet: gleiche Bausteine wie die anderen Tablet-Module, Diagramme von oben */
  _tm2BtHist() {
    const S = this._btSLade(), Z = S.zeit, D = S.jetzt.d, dsc = (k) => this._tm2EvDisc(k, 58), da = D && D.seit;
    const bar = `<div class="tm2bar bt"><div class="tm2seg" role="group" aria-label="Zeitraum">${[["tag", "Tag"], ["monat", "Monat"], ["jahr", "Jahr"]].map(([k, t]) => `<button class="${Z === k ? "sel" : ""}" aria-pressed="${Z === k}" data-act="n2bts_z" data-k="${k}">${t}</button>`).join("")}</div>${this._btSBlatt(S, da && S.jetzt.k <= D.seit.slice(0, S.jetzt.k.length))}</div>`;
    if (!da) return `${bar}${this._tm2None("chart", D ? "Noch keine Werte." : "Das Sparbuch wird geladen …", D ? "Gezählt wird, sobald Speicher und Haus ihre Leistung melden." : "")}`;
    const T = [["#a78bfa", "save"], ["#34d399", "bthome"], ["#a78bfa", "btplan"], ["#fbbf24", Z === "tag" ? "btmast" : "sun"]], tiles = this._btSWerte(S).map(([t, w, u], i) => this._tm2Tile4(t, w, "", u, T[i][0], dsc(T[i][1]))).join(""), leg = `<span class="tm2legend"><i style="background:#34d399"></i>Akku ohne Optimierung <i style="background:#a78bfa"></i>${Z === "tag" ? "mit Optimierung" : "durch die Optimierung dazu"}</span>`;
    const eins = Z === "tag" && (D.v1 || D.v2 || D.v3) ? `<p class="btp mut">Gestrichelt ist berechnet: ${this._btSPiloten(D).filter(([, n]) => !n.endsWith("(aktiv)")).map(([c, n, ct]) => `${n} ${this._btGeld(ct / 100)} (${{ sbei: "blau", sbo: "lila", sbdr: "gelb", sba: "grün" }[c]})`).join(", ")}.</p>` : "";
    const haupt = Z === "tag" ? (D.ve && this._btSLinie(D)) || `<p class="btp">Für diesen Tag gibt es keinen Verlauf.</p>` : this._btSBalken(S), unten = Z === "tag" ? (D.t ? `<div class="sbg"><b>Betriebsart</b>${this._btSBand(D.b, "b", true)}<b>Akku</b>${this._btSBand(D.t, "t", true)}<span></span>${this._btSUhr()}</div>` : "") : this._btSStd(D.std);
    return `${bar}<div class="tm2sums">${tiles}</div><div class="card tm2cc btsb"><div class="tm2sh"><span>${ic("chart", 18)}${Z === "tag" ? "Wann wurde gespart?" : Z === "monat" ? "Was wurde jeden Tag gespart?" : "Was wurde jeden Monat gespart?"}</span>${leg}</div>${eins}${haupt}${unten ? `<div class="tm2sh u"><span>${ic("clock", 18)}Welche Betriebsart war aktiv?</span></div>${unten}` : ""}</div>`;
  }
