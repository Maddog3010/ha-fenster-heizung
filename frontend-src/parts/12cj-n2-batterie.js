  /* ================= next2 N4.11: Modul 13 Batteriespeicher in der Schablone =================
     v0.5: Modul 13 steuert den Speicher (batterie.py), v0.6: über Treiber – Zendure oder ein selbst zugeordneter Speicher (batterie_treiber.py), v0.7: Plan nach Strompreis (batterie_plan.py) und Verlauf mit Ersparnis
     (batterie_verlauf.py). Kopf mit Lage-Satz und Bilanz, Hauptbild: Betriebsart
     und Speicher jetzt, Seitenspalte: Einrichtung mit Prüfung, „Heute entschieden“, „Verbunden mit“. Der Stand kommt über das Abo
     „batterie“, der Verlauf über batterie_get. Im Tablet-Modus zeichnet _tm2Bt dieselben Bausteine ohne Scrollen. */
  static BT_M = { auto: ["sun", "Automatik", "Lädt bei Überschuss, entlädt nach Verbrauch"], pv: ["battery", "PV laden", "Lädt nur, entlädt nicht"], haus: ["house", "Haus aus Batterie", "Entlädt nur, lädt nicht aus Überschuss"], halten: ["shield", "Halten", "Kein Laden, kein Entladen am Hausnetz"], netz: ["grid", "Netzladen", "Lädt aus dem Netz bis zum Ziel"] };
  _btAbo() {
    const D = globalThis.swNext2 && globalThis.swNext2.daten; if (!D || this._btAb || !this._hass) return;
    const nimm = () => { const w = D.stand("batterie").wert; if (w && w.cfg) this._btD = w; };
    this._btAb = D.abo("batterie", () => { nimm(); if (this._btB) this._btNeu(); if (!this._modal && this._mdActive() === "bt" && !this._stOpen) this._render(); });
    nimm();
  }
  _n2BtAn() { return this._n2SchabloneAn(); }
  _btSatz(D, soc) {
    const X = this.constructor.BT_M, s = soc != null ? `Der Speicher steht bei ${num(soc, 0)} %. ` : "";
    if (D.fehler) return s + D.fehler;
    if (!D.an) return `${s}${D.bereit ? "Die Steuerung ist aus, der Speicher regelt selbst." : "Für die Steuerung fehlt noch etwas, siehe Einrichtung."}`;
    if (D.pause) return `${s}Die Steuerung ist pausiert.`;
    if (!D.bereit) return `${s}Gerade wird nichts geschaltet, siehe Einrichtung.`;
    if (D.grund === "auto_laedt") return `${s}Er hält, solange das Auto lädt.`;
    if (D.netz) return `${s}Er lädt ${D.netz.plan ? "günstigen Strom" : "aus dem Netz"} bis ${D.netz.ziel} %.`;
    if (D.grund === "preis") return `${s}Er spart sich für teurere Stunden auf.`;
    return `${s}Betriebsart: ${X[D.soll][1]}.`;
  }
  _btSum(D, k) { const w = D.geraete.map((g) => g[k]).filter((v) => v != null); return w.length ? w.reduce((a, b) => a + b, 0) : null; }
  _btArten(D, adm) {
    const X = this.constructor.BT_M, zu = !adm || !D.an || !!D.pause, wahl = D.netz && !D.netz.plan ? "netz" : D.cfg.modus;
    return Object.entries(X).map(([k, [s, t, u]]) => { const geht = D.moeglich.includes(k), an = D.an && !D.pause && wahl === k; return `<button class="btm${an ? " on" : ""}" data-act="n2btm" data-k="${k}" aria-pressed="${an}" ${zu || !geht || this._btBusy ? "disabled" : ""}><i aria-hidden="true">${this._gx(s, 30) || ""}</i><span><b>${t}</b><small>${!geht && D.moeglich.length ? (D.treiber.id === "eigen" ? "noch nicht zugeordnet" : "kann deine Zendure-Version nicht") : k === "netz" ? `Mit ${num(D.cfg.netz_w, 0)} W bis ${D.cfg.netz_ziel} %` : u}</small></span></button>`; }).join("");
  }
  _n2BtPage() {
    this._btAbo();
    const D = this._btD, R = this._n2Reg("bt"), adm = this._admin(), J = (x) => esc(JSON.stringify(x)), X = this.constructor.BT_M;
    const soc = D && D.soc != null ? D.soc : this._soc();
    if (!D) return this._n2Leer(R, soc != null ? `Der Speicher steht bei ${num(soc, 0)} %. Die Steuerung wird geladen.` : "Die Steuerung wird geladen.");
    const lad = this._btSum(D, "laden"), ent = this._btSum(D, "entladen"), p = this._pv(), min = D.geraete.length ? D.geraete[0].min : p.soc_min != null && p.soc_sensor ? p.soc_min : null;
    const fluss = lad > 5 ? ["lädt", lad, "gut"] : ent > 5 ? ["entlädt", ent, "info"] : lad == null && ent == null ? ["kein Wert", null, "info"] : ["ruht", 0, "info"], zp = D.p1 && D.p1.w;
    const jetzt = D.an && !D.pause ? D.soll : D.ist;
    const bil = [
      { titel: "Ladestand", wert: soc != null ? num(soc, 0) : "–", einheit: soc != null ? "%" : "", art: soc == null ? "info" : min != null && soc <= min ? "warnung" : "gut", vergleich: min != null ? `Untergrenze ${num(min, 0)} %` : soc != null ? "Speicher" : "Sensor fehlt" },
      { titel: "Akku", wert: fluss[1] != null ? num(fluss[1], 0) : "–", einheit: fluss[1] != null ? "W" : "", art: fluss[2], vergleich: fluss[0] },
      { titel: "Netz", wert: zp != null ? num(Math.abs(zp), 0) : "–", einheit: zp != null ? "W" : "", art: zp != null && zp < 0 ? "gut" : "info", vergleich: zp == null ? "Zähler fehlt" : zp < 0 ? "Einspeisung" : "Bezug" },
      { titel: "Betriebsart", wert: jetzt ? X[jetzt][1] : D.aus ? "Aus" : "–", einheit: "", art: "info", vergleich: !D.an ? "am Speicher eingestellt" : D.pause ? "pausiert" : D.grund === "auto_laedt" ? "das Auto lädt" : D.grund === "preis" ? "nach Strompreis" : "von Modul 13" },
    ];
    const arten = this._btArten(D, adm);
    const kasten = (c, t, kn = "") => `<div class="n2peh ${c}" role="${c === "rot" ? "alert" : "note"}"><b aria-hidden="true">i</b><span>${t}${kn}</span></div>`, kn = (a, t) => (adm ? `<button class="n2pek" data-act="${a}">${t}</button>` : "");
    const hin = [this._btFehler ? kasten("rot", esc(this._btFehler)) : "", D.fehler ? kasten("rot", esc(D.fehler)) : "",
      D.pause ? kasten("warn", `<b>Pausiert seit ${this._pnUhr(D.pause.t)} Uhr.</b> ${esc(D.pause.text)} Modul 13 schaltet nichts, bis du es wieder übernehmen lässt.`, kn("n2btweiter", "Wieder übernehmen")) : "",
      D.an && !D.pause && D.grund === "auto_laedt" ? kasten("", "Das Auto lädt. Der Speicher hält seinen Ladestand, damit er sich nicht ins Auto entlädt. Danach geht es von selbst weiter.") : "",
      D.netz && !D.pause ? kasten("", D.netz.plan ? `Der Plan lädt günstigen Strom, höchstens bis ${this._pnUhr(D.netz.bis)} Uhr oder ${D.netz.ziel} %.` : `Netzladen läuft seit ${this._pnUhr(D.netz.start)} Uhr, höchstens bis ${this._pnUhr(D.netz.bis)} Uhr. Danach gilt wieder: ${X[D.cfg.modus][1]}.`, kn("n2btstopp", "Netzladen beenden")) : ""].join("");
    const zeile = (s, t, u, v) => `<div class="raz"><i aria-hidden="true">${this._gx(s, 26) || ""}</i><span><b>${t}</b><small>${u}</small></span><em>${v}</em></div>`, w = (k) => { const v = this._btSum(D, k); return v != null ? `${num(v, 0)} W` : "–"; };
    const live = D.geraete.length ? `<section class="card"><h3 class="pnh">Speicher jetzt<small>${esc(D.geraete.map((g) => g.name).join(", "))}</small></h3><div class="btz">
      ${[["sun", "Solar am Speicher", "Module direkt am Gerät", "sonne"], ["grid", "Aus dem Hausnetz", "Laden über das Hausnetz", "rein"], ["house", "Ins Haus", "Abgabe an das Hausnetz", "raus"]].filter((x) => D.treiber.id === "zendure" || this._btSum(D, x[3]) != null).map((x) => zeile(x[0], x[1], x[2], w(x[3]))).join("")}${zeile("battery", "Akku", fluss[0], fluss[1] != null ? `${num(fluss[1], 0)} W` : "–")}</div></section>` : `<div class="n2btk">${this._btLive()}</div>`;
    const pr = D.pruefung.map((x) => `<div class="n2per o3"><i class="${x.art === "gut" ? "ja" : "nein"}" aria-hidden="true">${x.art === "gut" ? "✓" : x.art === "warnung" ? "!" : "✕"}</i><span><b>${esc(x.t)}</b><small>${esc(x.u)}</small></span><em></em></div>`).join("");
    const verb = this._n2Verbunden([["ev", "car", "sperrt den Akku beim Laden"], ["en", "energyMix", "zeigt den Speicher"], ["sp", "sun", "liefert die Prognose"], ["dt", "price", "liefert günstige Stunden"]]);
    return `<sw-modulseite class="n2bt" modul="bt" symbol="battery" titel="Batteriespeicher" satz="${esc(this._btSatz(D, soc))}" ${adm ? `einstellungen data-n2act="btxopen"` : ""}>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      <div>${D.bereit ? "" : `<section class="card bteinr"><h3 class="pnh">Einrichtung<small>das fehlt noch</small></h3><div class="n2peg">${pr}</div></section>`}<section class="card"><div class="btst"><span><b>Steuerung durch Modul 13</b><small>${D.an ? "Modul 13 wählt die Betriebsart. Auf den Zähler regelt der Speicher selbst." : "Aus. Modul 13 schaltet nichts."}</small></span><button class="sw ${D.cfg.steuern ? "on" : ""}" data-act="n2btst" aria-pressed="${!!D.cfg.steuern}" aria-label="Steuerung durch Modul 13" ${adm && !this._btBusy ? "" : "disabled"}></button></div>${hin}
        <h3 class="pnh btoh">Betriebsart</h3><div class="bta">${arten}</div></section>${live}${this._btPlan(D, adm)}${this._btVerlauf()}</div>
      ${D.bereit ? `<div class="card raside bteinr" slot="seite"><h3>Einrichtung</h3><div class="n2peg">${pr}</div></div>` : ""}
      ${this._n2PeModul("bt")}
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
    </sw-modulseite>`;
  }

  /* ---- Plan nach Strompreis: Balken = Preis je Stunde, Linie = Ladestand (gestrichelt ohne Plan) */
  _btBild(K) {
    const n = K.length, W = 1000, H = 150, b = W / n, mx = Math.max(...K.map((k) => k.ct), 1), mn = Math.min(0, ...K.map((k) => k.ct)), y = (c) => H - 8 - (c - mn) / (mx - mn) * (H - 26), l = (f) => K.map((k, i) => `${i ? "L" : "M"}${((i + 0.5) * b).toFixed(1)},${(H - 8 - k[f] / 100 * (H - 26)).toFixed(1)}`).join(" ");
    const bal = K.map((k, i) => `<rect x="${(i * b + b * 0.12).toFixed(1)}" y="${Math.min(y(k.ct), y(0)).toFixed(1)}" width="${(b * 0.76).toFixed(1)}" height="${Math.max(3, Math.abs(y(k.ct) - y(0))).toFixed(1)}" rx="4" class="${k.art || "a"}"><title>${this._pnUhr(k.s)} Uhr: ${num(k.ct, 1)} ct, Ladestand ${k.soc} %</title></rect>`).join("");
    const lab = K.map((k, i) => [new Date(k.s * 1000).getHours(), i]).filter(([h]) => h % (n > 18 ? 6 : 3) === 0).map(([h, i]) => `<span style="left:${((i + 0.5) / n * 100).toFixed(2)}%">${String(h).padStart(2, "0")}</span>`).join(""), cts = K.map((k) => k.ct);
    return `<div class="btbi" role="img" aria-label="Strompreis und Ladestand für ${n} Stunden, Preis von ${num(Math.min(...cts), 0)} bis ${num(Math.max(...cts), 0)} Cent"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${bal}<path d="${l("ohne")}" class="o" vector-effect="non-scaling-stroke"/><path d="${l("soc")}" class="s" vector-effect="non-scaling-stroke"/></svg><div class="btla">${lab}</div></div>
      <div class="btle"><span class="netz">lädt aus dem Netz</span><span class="halten">hält</span><span class="a">Strompreis</span><span class="s">Ladestand</span><span class="o">ohne Plan</span></div>`;
  }
  _btPlan(D, adm, max = 99) {
    const st = D.cfg.preis.stufe, P = D.plan, seg = `<span class="rasg pnst" role="group" aria-label="Plan nach Strompreis">${[["aus", "aus"], ["zeigen", "zeigen"], ["steuern", "steuern"]].map(([k, t]) => `<button class="${st === k ? "on" : ""}" aria-pressed="${st === k}" data-act="n2btpr" data-k="${k}" ${adm && !this._btBusy ? "" : "disabled"}>${t}</button>`).join("")}</span>`;
    const hin = (t, k = "") => `<div class="n2peh" role="note"><b aria-hidden="true">i</b><span>${t}${k}</span></div>`;
    let h = "";
    if (st === "aus") h = `<p class="btp">Lädt den Akku in billigen Stunden aus dem Netz und spart ihn für teure auf. Fang mit „zeigen“ an und schau ein paar Tage zu.</p>`;
    else if (!P) h = D.plan_fehlt.length ? `<div class="n2peg">${D.plan_fehlt.map((t) => `<div class="n2per"><i class="nein" aria-hidden="true">✕</i><span><b>Es fehlt</b><small>${esc(t)}</small></span><em></em></div>`).join("")}</div>` : `<p class="btp">Der Plan wird gerechnet.</p>`;
    else {
      const jetzt = Date.now() / 1000, B = P.bloecke.filter((b) => b.e > jetzt).slice(0, max);
      h = `${this._btBild(P.kurve)}${B.length ? B.map((b) => `<div class="raz"><i aria-hidden="true">${this._gx(b.art === "netz" ? "grid" : "shield", 26) || ""}</i><span><b>${b.art === "netz" ? `Aus dem Netz laden bis ${b.soc} %` : "Halten"}</b><small>${b.s <= jetzt ? "jetzt" : this._pnUhr(b.s)} bis ${this._pnUhr(b.e)} Uhr${b.art === "halten" ? `, spart ${num(b.kwh, 1)} kWh für ${this._pnUhr(b.spaeter.s)} Uhr auf` : `, ${num(b.kwh, 1)} kWh`}</small></span><em>${num(b.ct, 0)} ct</em></div>`).join("") : `<p class="btp">Gerade lohnt sich kein Eingriff. Der Akku arbeitet in seiner Automatik.</p>`}
        <p class="btp mut">${P.spart >= 0.05 ? `Spart in diesem Zeitraum geschätzt ${num(P.spart, 2)} €. ` : ""}${P.gelernt ? "Gerechnet mit deinem üblichen Verbrauch" : "Dein Verbrauch wird noch gelernt, bis dahin zählen 400 W"}${P.sonne ? " und der Solar-Prognose." : ". Ohne Solar-Prognose aus Modul 16 rechnet der Plan ohne Sonne."}</p>`;
      if (D.plan_aus) h += hin("Der Plan greift bis Mitternacht nicht ein.", adm ? `<button class="n2pek" data-act="n2btpr" data-k="${st}">Wieder erlauben</button>` : "");
      else if (st === "steuern" && !D.an) h += hin("Zum Steuern muss oben die Steuerung eingeschaltet sein.");
      else if (st === "steuern" && D.cfg.modus !== "auto") h += hin("Der Plan greift nur in der Betriebsart Automatik ein.");
    }
    return `<section class="card btpl"><div class="btph"><h3 class="pnh">Plan nach Strompreis</h3>${seg}</div>${h}</section>`;
  }

  /* ---- Verlauf: geladen aus Sonne und Netz, geliefert, Ersparnis; alle fünf Minuten neu */
  _btVLade() {
    const V = this._btV || (this._btV = { z: "7", t: 0 }); if (!this._hass || V.busy || Date.now() - V.t < 300000) return V;
    V.busy = true; this._hass.callWS({ type: "fenster_heizung/batterie_get", verlauf: true }).then((r) => { if (r && r.summe) V.d = r; V.t = Date.now(); }).catch(() => { V.t = Date.now() - 270000; }).finally(() => { V.busy = false; if (this._mdActive() === "bt" || (this._tm2Shows && this._tm2Shows("bt"))) this._render(); });
    return V;
  }
  _btVBalken(L, monat) {
    const mx = Math.max(0.5, ...L.map((x) => Math.max(x.sonne + x.netz, x.raus))), h = (v) => `${Math.max(v > 0.01 ? 2 : 0, v / mx * 100).toFixed(1)}%`, n = L.length;
    const nm = (k, kurz) => { const d = new Date(`${k}${monat ? "-01" : ""}T12:00:00`); return monat ? d.toLocaleDateString("de-DE", { month: "short" }).replace(".", "") : n <= 7 ? d.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "") : kurz % 5 === 0 ? `${d.getDate()}.` : ""; };
    return `<div class="btvb" role="img" aria-label="Geladen und geliefert, höchstens ${num(mx, 1)} Kilowattstunden">${L.map((x, i) => `<div title="${esc(`${x.k}: Sonne ${num(x.sonne, 1)} kWh, Netz ${num(x.netz, 1)} kWh, geliefert ${num(x.raus, 1)} kWh, ${num(x.eur, 2)} €`)}"><span class="p"><i class="r"><b class="n" style="height:${h(x.netz)}"></b><b class="s" style="height:${h(x.sonne)}"></b></i><i class="r"><b class="g" style="height:${h(x.raus)}"></b></i></span><small>${nm(x.k, n - 1 - i)}</small></div>`).join("")}</div>`;
  }
  _btVKopf(V) {
    return `<div class="btph"><h3 class="pnh">Verlauf</h3><span class="rasg pnst" role="group" aria-label="Zeitraum">${[["7", "7 Tage"], ["30", "30 Tage"], ["12", "12 Monate"]].map(([k, t]) => `<button class="${V.z === k ? "on" : ""}" aria-pressed="${V.z === k}" data-act="n2btvz" data-k="${k}">${t}</button>`).join("")}</span></div>`;
  }
  _btVWerte(S) {
    const z = (t, w, u) => `<div><small>${t}</small><b>${w}</b><small>${u}</small></div>`;
    return `<div class="btvw">${z("Ersparnis", `${num(S.eur, 2)} €`, S.raus_ct != null ? `geliefert zu je ${num(S.raus_ct, 0)} ct` : "noch wenig geliefert")}${z("Ins Haus geliefert", `${num(S.raus, 1)} kWh`, S.zyklen != null ? `${num(S.zyklen, 1)} volle Ladungen` : "&nbsp;")}${z("Aus Sonne geladen", `${num(S.sonne, 1)} kWh`, S.wirk != null ? `Wirkungsgrad ${S.wirk} %` : "&nbsp;")}${z("Aus dem Netz geladen", `${num(S.netz, 1)} kWh`, S.netz_ct != null ? `zu je ${num(S.netz_ct, 0)} ct` : "&nbsp;")}</div>`;
  }
  _btVerlauf(tm) {
    const V = this._btVLade(), D = V.d, wrap = (h) => (tm ? `<div class="btvt">${h}</div>` : `<section class="card btve">${h}</section>`);
    if (!D) return wrap(`${this._btVKopf(V)}<p class="btp">Der Verlauf wird geladen.</p>`);
    if (!D.seit) return wrap(`${this._btVKopf(V)}<p class="btp">Noch keine Werte. Gezählt wird ab jetzt, sobald der Speicher seine Leistung und das Haus die Netzleistung meldet.</p>`);
    const seit = new Date(`${D.seit}T12:00:00`).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
    return wrap(`${this._btVKopf(V)}${this._btVWerte(D.summe[V.z])}${this._btVBalken(V.z === "12" ? D.monate : V.z === "30" ? D.tage : D.tage.slice(-7), V.z === "12")}
      <div class="btle"><span class="vs">Sonne geladen</span><span class="vn">Netz geladen</span><span class="vg">ins Haus geliefert</span></div>${tm ? "" : `<p class="btp mut">Gezählt seit ${seit}. Die Ersparnis rechnet mit dem Strompreis im jeweiligen Moment, abzüglich Netzladen und entgangener Einspeisevergütung. Anschaffung und Alterung sind nicht enthalten.</p>`}`);
  }

  /* ---- Tablet-Modus: Jetzt, Preis-Plan, Verlauf */
  _tm2Bt() {
    this._btAbo(); const D = this._btD, t = this._tm2Tab("bt"), adm = this._admin(); if (!D) return this._tm2None("battery", "Der Speicher wird geladen …");
    if (t === "hist") return `<div class="tm2bt">${this._btVerlauf(true)}</div>`;
    if (t === "plan") return `<div class="tm2bt">${this._btPlan(D, adm, this._tm2Land() ? 3 : 5)}</div>`;
    const soc = D.soc != null ? D.soc : this._soc(), l = this._btSum(D, "laden"), e = this._btSum(D, "entladen"), zp = D.p1.w, X = this.constructor.BT_M, art = D.an && !D.pause ? D.soll : D.ist, tl = (...a) => this._tm2Tile4(...a);
    return `<div class="tm2bt"><div class="tm2csg" style="--c:${this._tm2Land() ? 4 : 2}">${tl("Ladestand", soc != null ? num(soc, 0) : "–", soc != null ? "%" : "", D.geraete.map((g) => esc(g.name)).join(", ") || "Speicher", "#34d399")}${tl("Akku", l > 5 ? num(l, 0) : e > 5 ? num(e, 0) : l == null && e == null ? "–" : "0", "W", l > 5 ? "lädt" : e > 5 ? "entlädt" : "ruht", l > 5 ? "#34d399" : "#60a5fa")}${tl("Netz", zp != null ? num(Math.abs(zp), 0) : "–", zp != null ? "W" : "", zp == null ? "Zähler fehlt" : zp < 0 ? "Einspeisung" : "Bezug", zp != null && zp < 0 ? "#34d399" : "#fbbf24")}${tl("Betriebsart", art ? X[art][1] : D.aus ? "Aus" : "–", "", !D.an ? "Steuerung aus" : D.pause ? "pausiert" : D.grund === "auto_laedt" ? "das Auto lädt" : D.grund === "preis" ? "nach Strompreis" : "von Modul 13", "#a78bfa")}</div>
      <div class="bta">${this._btArten(D, adm)}</div><p class="btp">${esc(this._btFehler || this._btSatz(D, soc))}${D.pause && adm ? ` <button class="lnk" data-act="n2btweiter">Wieder übernehmen</button>` : ""}</p></div>`;
  }
  _tm2BtStatus() { const D = this._btD; if (!D) return "Wird geladen"; const f = D.pruefung.find((x) => x.art === "fehler"); return D.fehler || (D.pause ? "Steuerung pausiert" : !D.an ? "Steuerung aus" : f ? f.t : `Betriebsart ${this.constructor.BT_M[D.soll][1]}`); }

  /* ---- Einstellungen-Blatt (liegt neben #main, übersteht jedes Neuzeichnen) */
  static BT_DOM = /^(select|input_select|switch|input_boolean|number|input_number|script)\./;
  _btNeu() {
    const B = this._btB, r = this.shadowRoot; if (!B) return;
    let b = r.querySelector("sw-blatt.n2btb");
    if (!b) {
      b = document.createElement("sw-blatt"); b.className = "n2btb n2rab2"; b.breite = 600; r.append(b);
      b.addEventListener("sw-schliessen", () => { this._btB = null; });
      b.addEventListener("change", (e) => {
        const d = e.target.dataset || {}, f = this._btB && this._btB.f; if (!f) return;
        if (d.btf) f[d.btf] = +e.target.value;
        else if (d.btp) f.preis[d.btp] = +e.target.value;
        else if (d.btname !== undefined) f.eigen.name = e.target.value;
        else if (d.bts) { const [a, n] = d.bts.split("|"), x = f.eigen.arten[a][+n], v = e.target.value; x.v = v === "fest" ? 0 : d.btz ? (v === "" ? 0 : +String(v).replace(",", ".")) : v; this._btNeu(); }
      });
      b.addEventListener("input", (e) => { if (e.target.dataset && e.target.dataset.btq !== undefined && this._btB && this._btB.wahl) { this._btB.wahl.q = e.target.value; const l = b.querySelector(".btql"); if (l) l.innerHTML = this._btTreffer(this._btB.wahl.q); } });
    }
    let titel = "Batteriespeicher einstellen", html;
    if (B.wahl) {
      titel = `${this.constructor.BT_M[B.wahl.art][1]}: Was soll gestellt werden?`;
      html = `<input class="n2saq btqi" type="search" data-btq value="${esc(B.wahl.q)}" placeholder="Name oder Entität suchen …" aria-label="Name oder Entität suchen" autocomplete="off"><div class="btql">${this._btTreffer(B.wahl.q)}</div><div slot="fuss" class="n2pef"><div class="n2pekn"><button class="n2pek" data-act="n2btwz">Zurück</button></div></div>`;
    } else html = this._btForm(B);
    b.titel = titel; if (b._html !== html) { b.innerHTML = html; b._html = html; } if (!b.offen) b.offen = true;
  }
  _btTreffer(q) {
    const S = this._hass.states, norm = (t) => String(t).toLowerCase(), W = norm(q).split(/\s+/).filter(Boolean), nah = /batter|akku|speicher|storage|\bess\b|charg|entlad|laden|betriebs|modus|mode/i;
    const L = Object.keys(S).filter((e) => this.constructor.BT_DOM.test(e)).map((e) => ({ e, n: this._wzName(e) })).filter((x) => { const t = norm(`${x.n} ${x.e}`); return W.length ? W.every((w) => t.includes(w)) : nah.test(t); }).sort((a, b) => a.n.localeCompare(b.n, "de"));
    const z = L.slice(0, 40).map((x) => `<button class="raz" data-act="n2btwe" data-k="${esc(x.e)}"><i aria-hidden="true">${this._gx({ sc: "schedule", sw: "plug", in: "modules", nu: "energyMix", se: "modules" }[x.e.slice(0, 2)], 26) || ""}</i><span><b>${esc(x.n)}</b><small>${esc(x.e)}</small></span><em>${esc(x.e.startsWith("script.") ? "Skript" : S[x.e].state)}</em></button>`).join("");
    return z ? `${W.length ? "" : `<h4>Vorschläge</h4>`}${z}${L.length > 40 ? `<div class="n2leer">${L.length - 40} weitere. Genauer suchen.</div>` : ""}` : `<div class="n2leer">${W.length ? "Nichts gefunden." : "Kein Vorschlag. Suche nach deinem Speicher."}</div>`;
  }
  _btWertFeld(a, n, x) {
    const st = this._hass.states[x.e], dom = x.e.split(".")[0], k = `data-bts="${a}|${n}"`, opt = (L, cur) => L.map(([v, t]) => `<option value="${esc(String(v))}" ${String(v) === String(cur) ? "selected" : ""}>${esc(t)}</option>`).join("");
    if (dom === "script") return `<span class="btv">wird gestartet</span>`;
    if (dom === "switch" || dom === "input_boolean") return `<select ${k} aria-label="Zustand">${opt([["on", "an"], ["off", "aus"]], x.v)}</select>`;
    if (dom === "select" || dom === "input_select") { const O = (st && st.attributes.options) || []; return `<select ${k} aria-label="Option">${opt([...(O.includes(x.v) ? [] : [[x.v, x.v || "bitte wählen"]]), ...O.map((o) => [o, this._hass.formatEntityState ? this._hass.formatEntityState(st, o) : o])], x.v)}</select>`; }
    const fest = typeof x.v === "number", u = (st && st.attributes.unit_of_measurement) || "";
    return `${a === "netz" ? `<select ${k} aria-label="Art des Werts">${opt([["fest", "fester Wert"], ["w", "Ladeleistung"], ["-w", "Ladeleistung als Minus"]], fest ? "fest" : x.v)}</select>` : ""}${fest ? `<label class="btzz"><input type="number" step="any" inputmode="decimal" ${k} data-btz="1" value="${x.v}" aria-label="Wert"> ${esc(u)}</label>` : ""}`;
  }
  _btForm(B) {
    const f = B.f, D = this._btD, X = this.constructor.BT_M, m = MODS.find((x) => x.id === "bt"), an = this._stIsOn(m), eigen = f.treiber === "eigen";
    const sel = (k, L, u) => `<select data-btf="${k}" aria-label="${k === "netz_w" ? "Ladeleistung" : "Ladeziel"}">${[...new Set([...L, f[k]])].sort((x, y) => x - y).map((v) => `<option value="${v}" ${f[k] === v ? "selected" : ""}>${num(v, 0)} ${u}</option>`).join("")}</select>`, pz = (k, L, u, l) => `<select data-btp="${k}" aria-label="${l}">${[...new Set([...L, f.preis[k]])].sort((x, y) => x - y).map((v) => `<option value="${v}" ${f.preis[k] === v ? "selected" : ""}>${num(v, 0)} ${u}</option>`).join("")}</select>`, info = (t, c = "") => `<div class="n2peh ${c}" ${c === "rot" ? 'role="alert"' : ""}><b aria-hidden="true">i</b><span>${t}</span></div>`;
    const arten = !eigen ? "" : `<label class="btna">Name<input class="n2saq" data-btname value="${esc(f.eigen.name)}" maxlength="30" placeholder="zum Beispiel Huawei LUNA"></label><h4>Was stellt welche Betriebsart?</h4>${Object.entries(X).map(([k, [s, t, u]]) => { const S = f.eigen.arten[k] || [];
      return `<div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx(s, 28) || ""}</i><span><b>${t}${k === "auto" ? " (nötig)" : ""}</b><small>${k === "auto" ? "Dein Speicher regelt selbst auf den Zähler" : u}</small></span></div>${S.map((x, n) => `<div class="btsc"><span><b>${esc(this._wzName(x.e))}</b><small>${esc(x.e)}</small></span>${this._btWertFeld(k, n, x)}<button class="btx" data-act="n2btwx" data-k="${k}|${n}" aria-label="Schritt entfernen">✕</button></div>`).join("")}${S.length < 3 ? `<button class="lnk btplus" data-act="n2btwn" data-k="${k}">${S.length ? "Noch einen Schritt hinzufügen" : "Entität zuordnen"}</button>` : ""}</div>`; }).join("")}
      ${info("Die Schritte laufen von oben nach unten. Stelle zuerst die Leistung, dann den Modus. Gibt es bei deinem Speicher nur Aktionen, lege in Home Assistant ein Skript an und wähle es hier.")}`;
    const neu = D && (f.treiber !== D.cfg.treiber || (eigen && JSON.stringify(f.eigen) !== JSON.stringify(D.cfg.eigen)));
    return `<div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("battery", 28) || ""}</i><span><b>Dein Speicher</b><small>${eigen ? "Du ordnest die Befehle selbst zu" : D && D.treiber.zendure ? "Zendure Manager gefunden" : "Kein Zendure Manager gefunden"}</small></span><span class="rasg pnst" role="group" aria-label="Speicher">${[["zendure", "Zendure"], ["eigen", "Anderer"]].map(([k, t]) => `<button class="${f.treiber === k ? "on" : ""}" aria-pressed="${f.treiber === k}" data-act="n2bttr" data-k="${k}">${t}</button>`).join("")}</span></div></div>${arten}
      ${eigen ? "<h4>Verhalten</h4>" : ""}<div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("car", 28) || ""}</i><span><b>Akku nicht ins Auto entladen</b><small>${D && D.wallbox ? "Hält den Ladestand, solange die Wallbox lädt" : "Wirkt, sobald in Modul 8 eine Wallbox eingerichtet ist"}</small></span><button class="sw ${f.auto_sperre ? "on" : ""}" data-act="n2btsp" aria-pressed="${!!f.auto_sperre}" aria-label="Akku nicht ins Auto entladen"></button></div>${eigen && f.auto_sperre && !(f.eigen.arten.halten || []).length ? `<p>Dafür braucht „Halten“ eine Zuordnung.</p>` : ""}</div>
      <div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("grid", 28) || ""}</i><span><b>Netzladen</b><small>startet, wenn du es antippst oder der Preis-Plan steuern darf</small></span></div><p>Laden mit ${sel("netz_w", eigen ? [500, 800, 1000, 1500, 2000, 2500, 3000, 4000, 5000] : [200, 400, 600, 800, 1000, 1200], "W")} bis ${sel("netz_ziel", [50, 60, 70, 80, 90, 100], "%")}. Spätestens nach acht Stunden ist Schluss.</p></div>
      <div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("price", 28) || ""}</i><span><b>Plan nach Strompreis</b><small>nutzt Leistung und Ziel von oben</small></span></div><p>Eingreifen ab ${pz("vorteil", [2, 3, 5, 8, 10, 15], "ct", "Mindestvorteil")} Vorteil je kWh. Vom geladenen Strom kommen ${pz("wirk", [70, 75, 80, 85, 90], "%", "Wirkungsgrad")} wieder heraus.${eigen ? ` Dein Speicher gibt höchstens ${pz("raus_w", [800, 2000, 3000, 5000, 8000, 10000], "W", "Abgabeleistung")} ab.` : ""}</p></div>
      <div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("battery", 28) || ""}</i><span><b>Modul eingeschaltet</b><small>Ausschalten stellt den Speicher zurück auf seine Automatik</small></span><button class="sw ${an ? "on" : ""}" data-act="n2btmod" aria-pressed="${!!an}" aria-label="Modul 13 ein- oder ausschalten"></button></div></div>
      <h4>Werte aus dem Haus</h4>${this._n2MsRows("bt")}
      ${eigen ? "" : info("Unter- und Obergrenze des Ladestands und die Sicherungsgruppe stellst du am Gerät in der Zendure-Integration ein. Modul 13 ändert sie nicht.")}${neu && D.cfg.steuern ? info("Beim Speichern geht die Steuerung aus. Prüfe die Einrichtung und schalte sie danach wieder ein.", "warn") : ""}${B.fehler ? info(esc(B.fehler), "rot") : ""}
      <div slot="fuss" class="n2pef"><div class="n2pekn"><button class="n2pek" data-act="n2btzu">Abbrechen</button><button class="n2pek h" data-act="n2btsave" ${this._btBusy ? "disabled" : ""}>Speichern</button></div></div>`;
  }
  _btZu() { const b = this.shadowRoot.querySelector("sw-blatt.n2btb"); this._btB = null; if (b) b.offen = false; }
  _btTun(act, daten = {}, dann) {
    if (this._btBusy) return Promise.resolve();
    this._btBusy = true; this._btFehler = ""; this._render();
    return this._hass.callWS({ type: "fenster_heizung/batterie_act", act, daten }).then((r) => { if (r && r.cfg) this._btD = r; this._btBusy = false; if (dann) dann(); })
      .catch((e) => { const t = (e && e.message) || "Das hat nicht geklappt."; this._btBusy = false; if (this._btB) { this._btB.fehler = t; this._btNeu(); } else this._btFehler = t; }).finally(() => this._render());
  }
  _n2BtAct(a, k) {
    const D = this._btD;
    if (a === "n2btzu") { this._btZu(); return true; }
    if (a === "n2btvz") { this._btVLade().z = k; this._render(); return true; }
    if (!this._admin() || !D) return true;
    if (a === "n2btmod") { this._btZu(); this._mdAct("mdtog", { dataset: { k: "bt" }, closest: () => null }); return true; }
    if (a === "n2btst") this._btTun("steuern", { an: !D.cfg.steuern });
    else if (a === "n2btm") this._btTun("modus", { modus: k });
    else if (a === "n2btstopp") this._btTun("netz_stopp");
    else if (a === "n2btpr") this._btTun("einstellen", { preis: { ...D.cfg.preis, stufe: k } });
    else if (a === "n2btweiter") this._btTun("weiter");
    else if (a === "n2bttr" && this._btB) { this._btB.f.treiber = k; if (k === "zendure") this._btB.f.netz_w = Math.min(1200, this._btB.f.netz_w); this._btNeu(); }
    else if (a === "n2btwn" && this._btB) { this._btB.wahl = { art: k, q: "" }; this._btNeu(); }
    else if (a === "n2btwz" && this._btB) { this._btB.wahl = null; this._btNeu(); }
    else if (a === "n2btwx" && this._btB) { const [m, n] = k.split("|"), A = this._btB.f.eigen.arten; A[m].splice(+n, 1); if (!A[m].length) delete A[m]; this._btNeu(); }
    else if (a === "n2btwe" && this._btB && this._btB.wahl) {
      const m = this._btB.wahl.art, A = this._btB.f.eigen.arten, dom = k.split(".")[0], st = this._hass.states[k];
      const v = dom === "script" ? "run" : /number$/.test(dom) ? (m === "netz" ? "w" : 0) : /select$/.test(dom) ? (st && st.attributes.options || []).includes(st.state) ? st.state : ((st && st.attributes.options) || [""])[0] : "on";
      (A[m] = A[m] || []).push({ e: k, v }); this._btB.wahl = null; this._btNeu();
    }
    else if (a === "n2btsp" && this._btB) { this._btB.f.auto_sperre = !this._btB.f.auto_sperre; this._btNeu(); }
    else if (a === "n2btsave" && this._btB) { const f = this._btB.f; this._btTun("einstellen", { auto_sperre: f.auto_sperre, netz_w: f.netz_w, netz_ziel: f.netz_ziel, treiber: f.treiber, eigen: f.eigen, preis: f.preis }, () => { this._btZu(); this._n2SaMeldung("Gespeichert"); }); }
    return true;
  }
