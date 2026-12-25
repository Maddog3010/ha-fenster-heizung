  /* ================= next2 N4.11: Modul 13 Batteriespeicher in der Schablone =================
     v0.5: Modul 13 steuert den Speicher (batterie.py), v0.6: über Treiber – Zendure oder ein selbst zugeordneter Speicher (batterie_treiber.py), v0.9: Auto aus Modul 8 in der Zeitleiste, Meldungen; v0.8: Spar-Automatik mit Zeitleiste (batterie_plan.py), dazu Verlauf mit Ersparnis
     (batterie_verlauf.py). Kopf mit Lage-Satz und Bilanz, Hauptbild: Betriebsart
     und Speicher jetzt, Seitenspalte: Einrichtung mit Prüfung, „Heute entschieden“, „Verbunden mit“. Der Stand kommt über das Abo
     „batterie“, der Verlauf über batterie_get. Im Tablet-Modus zeichnet _tm2Bt mit den Bausteinen der Tablet-Module, Bilder in 02i. */
  static BT_M = { auto: ["sun", "Automatik", "Lädt bei Überschuss, entlädt nach Verbrauch"], plan: ["price", "Spar-Automatik", "Sonne, günstiger Strom und teure Stunden zusammen"], pv: ["battery", "PV laden", "Lädt nur, entlädt nicht"], haus: ["house", "Haus aus Batterie", "Entlädt nur, lädt nicht aus Überschuss"], halten: ["shield", "Halten", "Kein Laden, kein Entladen am Hausnetz"], netz: ["grid", "Netzladen", "Lädt aus dem Netz bis zum Ziel"] };
  /* Tätigkeiten der Zeitleiste: Bild, Name, Farbe im Tablet, Kurzname, Strichsymbol im Band */
  static BT_P = { sonne: ["sun", "Lädt mit Sonne", "#fbbf24", "Sonne laden", "sun"], netz: ["grid", "Lädt aus dem Netz", "#60a5fa", "Netz laden", "mast"], entladen: ["house", "Versorgt das Haus", "#34d399", "Ins Haus", "home"], halten: ["shield", "Wartet auf teure Stunden", "#94a3b8", "Wartet", "pause"], auto: ["car", "Wartet, solange das Auto lädt", "#94a3b8", "Wartet", "pause"], ruht: ["battery", "Wartet", "#94a3b8", "Wartet", "pause"] };
  static BT_Z = (art) => (["halten", "auto", "ruht"].includes(art) ? "wartet" : art);   /* im Diagramm gibt es nur vier Zustände */
  _btAbo() {
    const D = globalThis.swNext2 && globalThis.swNext2.daten; if (!D || this._btAb || !this._hass) return;
    const nimm = () => { const w = D.stand("batterie").wert; if (w && w.cfg) this._btD = w; };
    this._btAb = D.abo("batterie", () => { nimm(); if (this._btB) this._btNeu(); if (!this._modal && ["bt", "st"].includes(this._mdActive()) && !this._stOpen) this._render(); });
    nimm(); if (!this._btD) setTimeout(() => this._btHol(), 5000);
  }
  /* Kommt über das Abo nichts, direkt fragen. Antwortet auch das nicht, steht der Grund da statt ewig „wird geladen“. */
  _btHol() {
    if (this._btD || !this._hass) return;
    this._hass.callWS({ type: "fenster_heizung/batterie_get" }).then((r) => { if (r && r.cfg) { this._btD = r; this._btStumm = false; } else this._btStumm = true; }).catch(() => { this._btStumm = true; })
      .finally(() => { if (!this._btD) setTimeout(() => this._btHol(), 30000); if (!this._modal && !this._stOpen && (this._mdActive() === "bt" || (this._tm2Shows && this._tm2Shows("bt")))) this._render(); });
  }
  _btWart() { return this._btStumm ? "Die Steuerung antwortet nicht. Starte Home Assistant neu." : "Die Steuerung wird geladen."; }
  /* Für die Startseite: was die Spar-Automatik jetzt tut und bis wann */
  _btKurz() {
    if (!this._mdList().some((m) => m.id === "bt")) return "";
    this._btAbo(); const D = this._btD, X = this.constructor.BT_P; if (!D || !D.an) return "";
    if (D.pause) return "Steuerung pausiert"; if (D.fehler) return "Störung, siehe Modul 13"; if (D.grund === "auto_laedt") return "wartet, das Auto lädt";
    if (D.cfg.modus !== "plan" || D.plan_aus) return "";
    const F = this._btPhasen(D), j = F[0], n = F[1]; return j ? `${X[j.art][3]} bis ${this._pnUhr(j.e)}${n ? `, dann ${X[n.art][3]}` : ""}` : "";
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
    if (D.cfg.modus === "plan") { const F = this._btPhasen(D), n = F[1]; return `${s}Spar-Automatik${n ? `, ab ${this._pnUhr(n.s)} Uhr: ${this.constructor.BT_P[n.art][1]}` : ""}.`; }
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
    if (!D) return this._n2Leer(R, `${soc != null ? `Der Speicher steht bei ${num(soc, 0)} %. ` : ""}${this._btWart()}`);
    const lad = this._btSum(D, "laden"), ent = this._btSum(D, "entladen"), p = this._pv(), min = D.geraete.length ? D.geraete[0].min : p.soc_min != null && p.soc_sensor ? p.soc_min : null;
    const fluss = lad > 5 ? ["lädt", lad, "gut"] : ent > 5 ? ["entlädt", ent, "info"] : lad == null && ent == null ? ["kein Wert", null, "info"] : ["ruht", 0, "info"], zp = D.p1 && D.p1.w;
    const spar = D.an && !D.pause && D.cfg.modus === "plan" && D.grund !== "netz", jetzt = spar ? "plan" : D.an && !D.pause ? D.soll : D.ist;
    const bil = [
      { titel: "Ladestand", wert: soc != null ? num(soc, 0) : "–", einheit: soc != null ? "%" : "", art: soc == null ? "info" : min != null && soc <= min ? "warnung" : "gut", vergleich: min != null ? `Untergrenze ${num(min, 0)} %` : soc != null ? "Speicher" : "Sensor fehlt" },
      { titel: "Akku", wert: fluss[1] != null ? num(fluss[1], 0) : "–", einheit: fluss[1] != null ? "W" : "", art: fluss[2], vergleich: fluss[0] },
      { titel: "Netz", wert: zp != null ? num(Math.abs(zp), 0) : "–", einheit: zp != null ? "W" : "", art: zp != null && zp < 0 ? "gut" : "info", vergleich: zp == null ? "Zähler fehlt" : zp < 0 ? "Einspeisung" : "Bezug" },
      { titel: "Betriebsart", wert: spar ? "Sparen" : jetzt ? X[jetzt][1] : D.aus ? "Aus" : "–", einheit: "", art: "info", vergleich: !D.an ? "am Speicher eingestellt" : D.pause ? "pausiert" : D.grund === "auto_laedt" ? "das Auto lädt" : spar ? (D.netz ? "lädt günstigen Strom" : D.grund === "preis" ? "spart sich auf" : "Spar-Automatik") : "von Modul 13" },
    ];
    const arten = this._btArten(D, adm);
    const kasten = (c, t, kn = "") => `<div class="n2peh ${c}" role="${c === "rot" ? "alert" : "note"}"><b aria-hidden="true">i</b><span>${t}${kn}</span></div>`, kn = (a, t) => (adm ? `<button class="n2pek" data-act="${a}">${t}</button>` : "");
    const hin = [this._btFehler ? kasten("rot", esc(this._btFehler)) : "", D.fehler ? kasten("rot", esc(D.fehler)) : "",
      D.pause ? kasten("warn", `<b>Pausiert seit ${this._pnUhr(D.pause.t)} Uhr.</b> ${esc(D.pause.text)} Modul 13 schaltet nichts, bis du es wieder übernehmen lässt.`, kn("n2btweiter", "Wieder übernehmen")) : "",
      D.an && !D.pause && D.grund === "auto_laedt" ? kasten("", "Das Auto lädt. Der Speicher hält seinen Ladestand, damit er sich nicht ins Auto entlädt. Danach geht es von selbst weiter.") : "",
      D.netz && !D.pause ? kasten("", D.netz.plan ? `Die Spar-Automatik lädt günstigen Strom, höchstens bis ${this._pnUhr(D.netz.bis)} Uhr oder ${D.netz.ziel} %.` : `Netzladen läuft seit ${this._pnUhr(D.netz.start)} Uhr, höchstens bis ${this._pnUhr(D.netz.bis)} Uhr. Danach gilt wieder: ${X[D.cfg.modus][1]}.`, kn("n2btstopp", "Netzladen beenden")) : ""].join("");
    const zeile = (s, t, u, v) => `<div class="raz"><i aria-hidden="true">${this._gx(s, 26) || ""}</i><span><b>${t}</b><small>${u}</small></span><em>${v}</em></div>`, w = (k) => { const v = this._btSum(D, k); return v != null ? `${num(v, 0)} W` : "–"; };
    const live = D.geraete.length ? `<section class="card"><h3 class="pnh">Speicher jetzt<small>${esc(D.geraete.map((g) => g.name).join(", "))}</small></h3><div class="btz">
      ${[["sun", "Solar am Speicher", "Module direkt am Gerät", "sonne"], ["grid", "Aus dem Hausnetz", "Laden über das Hausnetz", "rein"], ["house", "Ins Haus", "Abgabe an das Hausnetz", "raus"]].filter((x) => D.treiber.id === "zendure" || this._btSum(D, x[3]) != null).map((x) => zeile(x[0], x[1], x[2], w(x[3]))).join("")}${zeile("battery", "Akku", fluss[0], fluss[1] != null ? `${num(fluss[1], 0)} W` : "–")}</div></section>` : `<div class="n2btk">${this._btLive()}</div>`;
    const pr = D.pruefung.map((x) => `<div class="n2per o3"><i class="${x.art === "gut" ? "ja" : "nein"}" aria-hidden="true">${x.art === "gut" ? "✓" : x.art === "warnung" ? "!" : "✕"}</i><span><b>${esc(x.t)}</b><small>${esc(x.u)}</small></span><em></em></div>`).join("");
    const verb = this._n2Verbunden([["ev", "car", "sperrt den Akku beim Laden"], ["en", "energyMix", "zeigt den Speicher"], ["sp", "sun", "liefert die Prognose"], ["dt", "price", "liefert günstige Stunden"]]);
    return `<sw-modulseite class="n2bt" modul="bt" symbol="battery" titel="Batteriespeicher" satz="${esc(this._btSatz(D, soc))}" ${adm ? `einstellungen data-n2act="btxopen"` : ""}>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      <div>${D.bereit ? "" : `<section class="card bteinr"><h3 class="pnh">Einrichtung<small>das fehlt noch</small></h3><div class="n2peg">${pr}</div></section>`}<section class="card"><div class="btst"><span><b>Steuerung durch Modul 13</b><small>${D.an ? "Modul 13 wählt die Betriebsart. Auf den Zähler regelt der Speicher selbst." : "Aus. Modul 13 schaltet nichts."}</small></span><button class="sw ${D.cfg.steuern ? "on" : ""}" data-act="n2btst" aria-pressed="${!!D.cfg.steuern}" aria-label="Steuerung durch Modul 13" ${adm && !this._btBusy ? "" : "disabled"}></button></div>${hin}
        <h3 class="pnh btoh">Betriebsart</h3><div class="bta">${arten}</div></section>${this._btPlan(D, adm)}${live}${this._btVerlauf()}</div>
      ${D.bereit ? `<div class="card raside bteinr" slot="seite"><h3>Einrichtung</h3><div class="n2peg">${pr}</div></div>` : ""}
      ${this._n2PeModul("bt")}
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
    </sw-modulseite>`;
  }

  /* ---- Zeitleiste der Spar-Automatik. In den anderen Betriebsarten ist sie eine Vorschau. */
  _btPhasen(D) { const t = Date.now() / 1000; return D.plan ? D.plan.phasen.filter((x) => x.e > t) : []; }
  _btWarum(x, P) {
    const w = (n) => `${num(n, 1)} kWh`, sp = x.spaeter ? `${this._pnUhr(x.spaeter.s)} Uhr (${num(x.spaeter.ct, 0)} ct)` : "";
    return x.art === "sonne" ? `Mehr Sonne als Verbrauch, etwa ${w(x.kwh)} in den Akku` : x.art === "netz" ? `${w(x.kwh)} zu ${num(x.ct, 0)} ct${sp ? `, für ${sp}` : ""}`
      : x.art === "halten" ? `Hebt ${w(x.kwh)} auf${sp ? ` für ${sp}` : ""}` : x.art === "entladen" ? `Etwa ${w(x.kwh)}${P.fest ? "" : `, Strom kostet ${num(x.ct, 0)} ct`}` : x.art === "auto" ? "Das Auto lädt, der Akku hält seinen Stand" : x.soc <= Math.min(...P.kurve.map((k) => k.soc)) + 1 ? "Akku ist an der Untergrenze" : "Sonne und Verbrauch gleichen sich aus";
  }
  _btWann(x) {
    const t = Date.now() / 1000, mg = (s) => new Date(s * 1000).toDateString() !== new Date().toDateString();
    return `${x.s <= t ? "jetzt" : `${mg(x.s) ? "morgen " : ""}${this._pnUhr(x.s)}`} bis ${this._pnUhr(x.e)} Uhr`;
  }
  /* Kernaussage der Zeitleiste in einem Satz */
  _btKern(D) {
    const P = D.plan, F = this._btPhasen(D), hat = (a) => F.filter((x) => x.art === a), N = hat("netz")[0], S = hat("sonne"), E = hat("entladen"), kwh = (L) => num(L.reduce((a, x) => a + x.kwh, 0), 1), K = P.kurve, cts = K.map((k) => k.ct), mn = Math.min(...cts), mx = Math.max(...cts), u = (t, w = "ab") => `${new Date(t * 1000).toDateString() === new Date().toDateString() ? "" : "morgen "}${w} ${this._pnUhr(t)} Uhr`;
    const bis = new Date(K[K.length - 1].s * 1000).toDateString() === new Date().toDateString() && !P.fest ? " Sobald die Preise für morgen da sind, wird neu gerechnet." : "", son = S.length ? `lädt mit der Sonne etwa ${kwh(S)} kWh` : "";
    const nach = N && E.find((x) => x.s >= N.e), top = nach ? Math.max(...K.filter((k) => k.s >= nach.s && k.s < nach.e).map((k) => k.ct)) : null;
    if (N) return `Der Akku ${son ? `${son} und ` : ""}kauft ${N.s <= Date.now() / 1000 ? "jetzt" : u(N.s)} Strom für ${num(N.ct, 0)} ct.${nach ? ` Damit versorgt er das Haus ${u(nach.s)}, wenn Strom bis zu ${num(top, 0)} ct kostet.` : ""}`;
    if (E.length) return `Der Akku ${son ? `${son} und ` : ""}versorgt das Haus ${E[0].s <= Date.now() / 1000 ? u(E[0].e, "bis") : u(E[0].s)}.${bis}`;
    if (son) return `Der Akku ${son}.${bis}`;
    const leer = K[0].soc <= Math.min(...K.map((k) => k.soc)) + 1;
    return `Gerade gibt es nichts zu tun.${leer ? " Der Akku ist leer und die Sonne reicht nicht zum Laden." : ""}${P.fest ? "" : mx - mn < 8 ? ` Netzladen lohnt sich nicht, weil Strom fast immer gleich viel kostet (${num(mn, 0)} bis ${num(mx, 0)} ct).` : " Netzladen lohnt sich nach Abzug der Verluste nicht."}${bis}`;
  }
  /* Drei Fragen über derselben Zeitachse: Was tut der Akku? Was kostet Strom? Wie voll ist der Akku? */
  _btZeit(P, A) {
    const X = this.constructor.BT_P, Z = this.constructor.BT_Z, K = P.kurve, n = K.length, t0 = K[0].s, t1 = t0 + n * 3600, pr = (t) => `${((Math.max(t0, Math.min(t1, t)) - t0) / (t1 - t0) * 100).toFixed(2)}%`, br = (a, b) => `left:${pr(a)};width:${((Math.min(t1, b) - Math.max(t0, a)) / (t1 - t0) * 100).toFixed(2)}%`, cts = K.map((k) => k.ct), hi = Math.max(...cts, 1), lo = Math.min(0, ...cts), tief = Math.min(...cts), stunde = (k) => new Date(k * 1000).getHours();
    const W = { sonne: "Sonne laden", netz: "Netz laden", entladen: "Ins Haus", wartet: "Wartet" }, KW = { sonne: "Sonne", netz: "Netz", entladen: "Haus", wartet: "Wartet" }, SY = { sonne: "sun", netz: "mast", entladen: "home", wartet: "pause" }, B = [];
    P.phasen.forEach((x) => { const z = Z(x.art), l = B[B.length - 1]; if (l && l.z === z) l.e = x.e; else B.push({ z, s: x.s, e: x.e }); });
    const aktiv = B.some((x) => x.z !== "wartet"), auto = A ? A.fenster.filter((f) => f.s < t1 && f.e > t0) : [], mn = K.map((k) => k.s).find((x) => x > t0 && !stunde(x)), nacht = mn ? `<u style="left:${pr(mn)}"></u>` : "", jz = `<u class="j" style="left:${pr(Date.now() / 1000)}"></u>`;
    const band = B.map((x) => `<span class="${x.z}" style="${br(x.s, x.e)}" title="${esc(`${this._btWann(x)}: ${W[x.z]}`)}"><em>${ic(SY[x.z], 24)}<b>${KW[x.z]}</b><small>${stunde(x.s)}–${stunde(x.e) || 24} Uhr</small></em></span>`).join("");
    const uhr = `<div class="uz">Uhr</div><div class="btzu">${K.map((k) => k.s).filter((x) => stunde(x) % 3 === 0 && x > t0).map((x) => `<span style="left:${pr(x)}"${stunde(x) ? (stunde(x) % 6 ? ' class="q"' : "") : ' class="m"'}>${stunde(x) || "morgen"}</span>`).join("")}</div>`, kopf = (g, t, u, o, c = "") => `<div class="btzk ${c}"><b><i aria-hidden="true">${this._gx(g, 28, o) || ""}</i>${t}</b><small>${u}</small></div>`, chip = (z, t) => `<span class="bz ${z}"><i aria-hidden="true">${ic(SY[z], 16)}</i>${t}</span>`;
    const h = (c) => (c - lo) / (hi - lo) * 100, z0 = h(0), sel = K.findIndex((k) => k.s === this._btStd);
    const bal = K.map((k, i) => { const z = Z(k.tut), f = z === "netz" || z === "entladen" ? z : "neutral", top = Math.max(z0, h(k.ct)).toFixed(1); return `<button class="${f}${i === sel ? " sel" : ""}" style="left:${(i / n * 100).toFixed(2)}%;width:${(100 / n).toFixed(2)}%" data-act="n2btstd" data-k="${k.s}" aria-pressed="${i === sel}" aria-label="${this._pnUhr(k.s)} Uhr, ${num(k.ct, 0)} Cent, ${W[z]}"><i style="bottom:${Math.min(z0, h(k.ct)).toFixed(1)}%;height:${Math.max(2, Math.abs(h(k.ct) - z0)).toFixed(1)}%"></i><b class="${i === cts.indexOf(hi) || i === cts.indexOf(tief) ? "w" : ""}" style="bottom:${top}%">${num(k.ct, 0)}</b></button>`; }).join("");
    const lauf = B.filter((x) => x.z === "netz" || x.z === "entladen").map((x) => `<em class="lz" style="left:${pr((x.s + x.e) / 2)}">${ic(SY[x.z], 20)}</em>`).join("");
    /* Ladestand: Zahlen an den Stellen, an denen sich etwas ändert */
    const li = K.map((k, i) => `${i ? "L" : "M"}${i + 0.5},${100 - k.soc}`).join(" "), P1 = [];
    [0, ...B.filter((x) => x.z !== "wartet").flatMap((x) => [(x.s - t0) / 3600 - 1, (x.e - t0) / 3600 - 1]), n - 1].map((i) => Math.max(0, Math.min(n - 1, Math.round(i)))).sort((a, b) => a - b).forEach((i) => { const l = P1[P1.length - 1]; if (l == null || (i - l >= Math.max(2, n / 9) && Math.abs(K[i].soc - K[l].soc) >= 5)) P1.push(i); });
    const zahl = P1.map((i) => `<b class="${i > n - 2 ? "r" : i < 1 ? "l" : ""}" style="left:${((i + 0.5) / n * 100).toFixed(2)}%;bottom:${K[i].soc}%">${K[i].soc} %</b><s style="left:${((i + 0.5) / n * 100).toFixed(2)}%;bottom:${K[i].soc}%"></s>`).join("");
    const g = sel >= 0 ? K[sel] : null, vor = sel > 0 ? K[sel - 1].soc : null, art = g ? P.phasen.find((x) => g.s >= x.s && g.s < x.e) : null;
    const info = g ? `<b>${stunde(g.s)} bis ${stunde(g.s + 3600)} Uhr:</b> ${X[art.art][1]}. Strom kostet ${num(g.ct, 1)} ct${vor != null && vor !== g.soc ? `, der Akku geht von ${vor} auf ${g.soc} %` : `, der Akku steht bei ${g.soc} %`}. Erwartet: ${num(g.pv, 1)} kWh Sonne, ${num(g.last, 1)} kWh Verbrauch.` : "Tippe auf einen Balken, um die Stunde genauer zu sehen.";
    return `<div class="btzt${auto.length ? " wa" : ""}${aktiv || auto.length ? "" : " nix"}">
      ${aktiv || auto.length ? `${kopf("schedule", "Was tut der Akku?", ["sonne", "netz", "entladen", "wartet"].filter((z) => B.some((x) => x.z === z)).map((z) => chip(z, { sonne: "lädt mit Sonne", netz: "lädt aus dem Netz", entladen: "versorgt das Haus", wartet: "wartet" }[z])).join(""))}<div></div><div class="btzr band">${band}${nacht}${jz}</div>${auto.length ? `<div></div><div class="btzr auto">${auto.map((f) => `<span style="${br(f.s, f.e)}" title="${esc(`${this._btWann(f)}: ${num(f.kwh, 1)} kWh`)}"><em>${ic("car", 18)}<b>Auto lädt</b></em></span>`).join("")}${nacht}${jz}</div>` : ""}${uhr}` : ""}
      ${P.fest ? "" : `${kopf("price", "Was kostet Strom?", `<span>ct je kWh</span>${B.some((x) => x.z === "netz") ? chip("netz", "hier kauft der Akku") : ""}${B.some((x) => x.z === "entladen") ? chip("entladen", "hier versorgt dich der Akku") : ""}`, undefined, "pk")}<div class="btzl"><span style="top:0">${num(hi, 0)}</span><span style="bottom:0">${num(lo, 0)}</span></div><div class="btzr ct">${bal}${lauf}${nacht}${jz}</div>${uhr.replace('class="btzu"', 'class="btzu mi"')}`}
      ${aktiv ? `${kopf("battery", "Wie voll ist der Akku?", "<span>Ladestand in Prozent</span>", { lvl: K[0].soc })}<div class="btzl"><span style="top:0">100</span><span style="bottom:0">0</span></div><div class="btzr soc"><svg viewBox="0 0 ${n} 100" preserveAspectRatio="none" aria-hidden="true"><path class="f" d="${li} L${n - 0.5},100 L0.5,100Z"/><path class="l" d="${li}" vector-effect="non-scaling-stroke"/></svg>${zahl}${nacht}${jz}</div>${uhr}` : ""}
      ${P.fest ? "" : `<p class="btzi${g ? "" : " leer"}" aria-live="polite">${info}</p>`}</div>`;
  }
  _btPlan(D, adm) {
    const P = D.plan, X = this.constructor.BT_P, ist = D.cfg.modus === "plan", an = ist && D.an && !D.pause, F = this._btPhasen(D), hin = (t, k = "") => `<div class="n2peh" role="note"><b aria-hidden="true">i</b><span>${t}${k}</span></div>`, kn = (a, t, d = "") => (adm ? `<button class="n2pek" data-act="${a}" ${d} ${this._btBusy ? "disabled" : ""}>${t}</button>` : "");
    const kopf = `<div class="btph"><h3 class="pnh">Zeitleiste<small>${an ? "Spar-Automatik steuert" : "Vorschau, was die Spar-Automatik tun würde"}</small></h3>${!ist && D.an && !D.pause && P ? `<button class="n2pek h btein" data-act="n2btm" data-k="plan" ${adm && !this._btBusy ? "" : "disabled"}>Spar-Automatik einschalten</button>` : ""}</div>`;
    if (!P) return `<section class="card btpl">${kopf}${D.plan_fehlt.length ? `<div class="n2peg">${D.plan_fehlt.map((t) => `<div class="n2per"><i class="nein" aria-hidden="true">✕</i><span><b>Es fehlt</b><small>${esc(t)}</small></span><em></em></div>`).join("")}</div>` : `<p class="btp">Die Zeitleiste wird gerechnet.</p>`}</section>`;
    const j = F[0], n = F[1], gr = (x, t) => (x ? `<div class="btjn ${x.art}"><i aria-hidden="true">${this._gx(X[x.art][0], 34) || ""}</i><span><small>${t}</small><b>${X[x.art][1]}</b><small>${this._btWarum(x, P)}</small></span>${an && adm && (x.art === "netz" || x.art === "halten") ? `<button class="lnk" data-act="n2btweg" data-k="${x.s}|${x.e}" ${this._btBusy ? "disabled" : ""}>Auslassen</button>` : ""}</div>` : "");
    const rows = F.slice(2).map((x) => this._btAbschnitt(x, P, adm, an)).join(""), S = P.summe;
    return `<section class="card btpl">${kopf}<p class="btkern">${esc(this._btKern(D))}</p><div class="btjg">${gr(j, an ? `Jetzt bis ${this._pnUhr(j.e)} Uhr` : `Jetzt wäre dran, bis ${this._pnUhr(j.e)} Uhr`)}${gr(n, n ? `Danach, ${this._btWann(n)}` : "")}</div>${this._btAutoBox(D)}${this._btZeit(P, D.auto)}
      ${rows ? `<h4 class="btzh">Später</h4>${rows}` : ""}
      <div class="btvw btsu"><div><small>Vorteil gegen Automatik</small><b>${num(P.spart, 2)} €</b><small>geschätzt</small></div><div><small>Aus Sonne</small><b>${num(S.sonne, 1)} kWh</b></div><div><small>Aus dem Netz</small><b>${num(S.netz, 1)} kWh</b></div><div><small>Ins Haus</small><b>${num(S.raus, 1)} kWh</b></div></div>
      <p class="btp mut">${P.gelernt ? "Gerechnet mit deinem üblichen Verbrauch" : "Dein Verbrauch wird noch gelernt, bis dahin zählen 400 W"}${P.sonne ? " und der Solar-Prognose" : ". Ohne Solar-Prognose aus Modul 16 rechnet sie ohne Sonne"}. Alle 15 Minuten neu.${P.fest ? " Dein Strompreis ist den ganzen Tag gleich, deshalb gibt es kein Netzladen und kein Aufsparen." : ""}</p>
      ${D.plan_aus ? hin("Die Spar-Automatik greift bis Mitternacht nicht ein. Der Akku läuft so lange in der Automatik.", kn("n2btfrei", "Wieder erlauben")) : D.weg ? hin(`${D.weg} ${D.weg === 1 ? "Stunde wird" : "Stunden werden"} ausgelassen.`, kn("n2btfrei", "Wieder erlauben")) : ""}${ist && !D.an ? hin("Zum Steuern muss oben die Steuerung eingeschaltet sein.") : ""}</section>`;
  }
  /* Was das angesteckte Auto laut Modul 8 vorhat */
  _btAutoTxt(D) {
    const A = D.auto; if (!A) return "";
    const t = Date.now() / 1000, F = A.fenster.filter((f) => f.e > t), kwh = F.reduce((a, f) => a + f.kwh, 0), wie = { plan: "nach Ladeplan", h1: "Schnellstart, eine Stunde voll", goal: "Schnellstart bis zum Ziel", sun: "heute nur mit Sonne", pv: "nur mit Überschuss", minpv: "mit Sonne und Netz", now: "so schnell es geht" }[A.art] || "";
    if (A.art === "off") return "Modul 8 steht auf Aus, es ist keine Ladung geplant.";
    if (A.art === "fertig") return "Es ist fertig geladen.";
    if (!F.length) return `Lädt ${wie}. In dieser Zeit ist dafür nicht genug Sonne zu erwarten.`;
    return `Lädt ${F.slice(0, 2).map((f) => this._btWann(f)).join(" und ")}${F.length > 2 ? " und später" : ""}, ${A.geschaetzt ? "geschätzt " : ""}${num(kwh, 0)} kWh ${wie}${A.abfahrt ? `, bis zur Abfahrt um ${this._pnUhr(A.abfahrt)} Uhr` : ""}.`;
  }
  _btAutoBox(D) {
    if (!D.auto) return "";
    const zu = !D.cfg.auto_sperre ? "Der Akku darf auch das Auto versorgen." : D.cfg.auto_netz ? "Der Akku entlädt dabei nicht, Netzladen läuft weiter." : "Der Akku hält so lange und plant darum herum.";
    return `<div class="btau"><i aria-hidden="true">${this._gx("car", 34) || ""}</i><span><b>${esc(D.auto.name)} ist angesteckt</b><small>${esc(this._btAutoTxt(D))}${D.auto.fenster.length ? ` ${zu}` : ""}</small></span><button class="lnk" data-act="mdgo" data-k="ev">Modul 8</button></div>`;
  }
  _btAbschnitt(x, P, adm, an) {
    const X = this.constructor.BT_P;
    return `<div class="raz btab ${x.art}"><i aria-hidden="true">${this._gx(X[x.art][0], 26) || ""}</i><span><b>${X[x.art][1]}</b><small>${this._btWann(x)}. ${this._btWarum(x, P)}</small></span>${an && adm && (x.art === "netz" || x.art === "halten") ? `<button class="lnk" data-act="n2btweg" data-k="${x.s}|${x.e}" ${this._btBusy ? "disabled" : ""}>Auslassen</button>` : `<em>${x.soc} %</em>`}</div>`;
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
  _btVerlauf() {
    const V = this._btVLade(), D = V.d, wrap = (h) => `<section class="card btve">${h}</section>`;
    if (!D) return wrap(`${this._btVKopf(V)}<p class="btp">Der Verlauf wird geladen.</p>`);
    if (!D.seit) return wrap(`${this._btVKopf(V)}<p class="btp">Noch keine Werte. Gezählt wird ab jetzt, sobald der Speicher seine Leistung und das Haus die Netzleistung meldet.</p>`);
    const seit = new Date(`${D.seit}T12:00:00`).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
    return wrap(`${this._btVKopf(V)}${this._btVWerte(D.summe[V.z])}${this._btVBalken(V.z === "12" ? D.monate : V.z === "30" ? D.tage : D.tage.slice(-7), V.z === "12")}
      <div class="btle"><span class="vs">Sonne geladen</span><span class="vn">Netz geladen</span><span class="vg">ins Haus geliefert</span></div><p class="btp mut">Gezählt seit ${seit}. Die Ersparnis rechnet mit dem Strompreis im jeweiligen Moment, abzüglich Netzladen und entgangener Einspeisevergütung. Anschaffung und Alterung sind nicht enthalten.</p>`);
  }

  /* ---- Tablet-Modus: Jetzt (Bild mit Haus, Speicher und Netz, vier Werte, Betriebsart), Preis-Plan und Verlauf. Bausteine wie in den anderen Tablet-Modulen. */
  _tm2BtLage(D) {
    const l = this._btSum(D, "laden"), e = this._btSum(D, "entladen"), lad = l > 5, ent = !lad && e > 5, n = this._enNow && this._enConfigured() ? this._enNow() : null;
    return { soc: D.soc != null ? D.soc : this._soc(), lad, ent, akku: lad ? l : ent ? e : l == null && e == null ? null : 0, netz: D.p1.w, pv: n && n.pv != null ? n.pv : null, night: this._tm2Tod() === "night" };
  }
  _tm2Bt() {
    this._btAbo(); const D = this._btD, t = this._tm2Tab("bt"), adm = this._admin(); if (!D) return this._tm2None("battery", this._btWart());
    return `<div class="tm2bt">${t === "hist" ? this._tm2BtHist() : t === "plan" ? this._tm2BtPlan(D, adm) : this._tm2BtJetzt(D, adm)}</div>`;
  }
  _tm2BtJetzt(D, adm) {
    const F = this._tm2BtLage(D), X = this.constructor.BT_M, zu = !adm || !D.an || !!D.pause || this._btBusy, wahl = D.netz && !D.netz.plan ? "netz" : D.cfg.modus, dsc = (k) => this._tm2EvDisc(k, 58), W = (v) => (v == null ? ["–", ""] : wfmt(Math.abs(v)).split(/\s/));
    const art = D.an && !D.pause ? (D.cfg.modus === "plan" && D.grund !== "netz" ? "plan" : D.soll) : D.ist, fehler = this._btFehler || D.fehler || (D.pause ? D.pause.text : "") || ((D.pruefung.find((x) => x.art === "fehler") || {}).t || "");
    const grund = !D.an ? "am Speicher eingestellt" : D.pause ? "Steuerung pausiert" : D.grund === "auto_laedt" ? "das Auto lädt" : D.grund === "preis" ? "nach Strompreis" : "";
    const bild = `<div class="tm2evsc${F.night ? " nt" : ""}"><div class="tm2ch tm2evpic" data-tm2ch="btsc"></div>
      <div class="tm2evbadge"><b>${F.soc != null ? `${num(F.soc, 0)} %` : "Speicher"}</b><small>${art ? X[art][1] : D.aus ? "Aus" : "Steuerung aus"}${grund ? ` · ${grund}` : ""}</small><small class="d">${D.geraete.map((x) => esc(x.name)).join(", ") || esc(D.treiber.name)}${D.netz ? ` · lädt bis ${D.netz.ziel} %` : ""}</small></div>
      ${fehler ? `<div class="tm2evw">${ic("alert", 18)}<span>${esc(fehler)}</span>${D.pause && adm ? `<button data-act="n2btweiter">Wieder übernehmen</button>` : ""}</div>` : ""}<div class="tm2evtr">${adm ? `<button class="tm2mini" data-act="tm2g" data-g="btxopen">${ic("lock", 16)}Speicher einstellen</button>` : ""}</div></div>`;
    const ist = D.an && !D.pause && D.cfg.modus === "plan", T = this.constructor.BT_P, B = this._btPhasen(D)[1];
    const tiles = [
      this._tm2Tile4("Akku", ...W(F.akku), F.akku == null ? "kein Wert" : F.lad ? "lädt" : F.ent ? "entlädt ins Haus" : "ruht", "#34d399", this._tm2Disc("akku", "#34d399", F.soc, 58)),
      this._tm2Tile4("Netz", ...W(F.netz), F.netz == null ? "Zähler fehlt" : F.netz < 0 ? "Einspeisung" : "Bezug", F.netz != null && F.netz < 0 ? "#2dd4bf" : "#60a5fa", dsc("btmast")),
      this._tm2Tile4("Solar", ...W(F.pv), F.pv == null ? "kein Sensor" : F.pv > 20 ? "vom Dach" : "keine Sonne", "#fbbf24", dsc("sun")),
      this._tm2Tile4(ist ? "Als Nächstes" : "Spar-Automatik", ist && B ? T[B.art][3] : ist ? "–" : "Aus", "", ist ? (B ? this._btWann(B) : "keine Zeitleiste") : "Vorschau unter Zeitleiste", ist && B ? T[B.art][2] : "#a78bfa", dsc(ist && B ? `ph${B.art}` : "btplan"))].join("");
    const sub = { auto: "regelt sich selbst", plan: "spart mit Preis", pv: "nur Überschuss", haus: "entlädt nur", halten: "hält den Stand", netz: `bis ${D.cfg.netz_ziel} %` };
    const modes = Object.entries(X).map(([k, [, n]]) => { const geht = D.moeglich.includes(k), an = D.an && !D.pause && wahl === k; return `<button class="btm${an ? " sel" : ""}" style="--k:${TM2EV.col[`bt${k}`]}" data-act="n2btm" data-k="${k}" aria-pressed="${an}" ${zu || !geht ? "disabled" : ""}>${this._tm2EvScn(`bt${k}`)}<b>${n}</b><small>${!geht && D.moeglich.length ? "nicht zugeordnet" : sub[k]}</small>${this._tm2EvDisc(`bt${k}`, 52)}</button>`; }).join("");
    return `${bild}<div class="tm2sums">${tiles}</div><div class="tm2lbl">Was soll der Speicher tun?${!D.an ? "<em>Die Steuerung ist aus</em>" : ""}</div><div class="tm2evm sechs">${modes}</div>`;
  }
  _tm2BtPlan(D, adm) {
    const P = D.plan, T = this.constructor.BT_P, ist = D.cfg.modus === "plan", an = ist && D.an && !D.pause, dsc = (k, n = 58) => this._tm2EvDisc(`ph${k}`, n), fr = adm ? ` <button class="tm2mini" data-act="n2btfrei">Wieder erlauben</button>` : "";
    const hin = !D.an ? "Zum Steuern muss die Steuerung eingeschaltet sein." : D.plan_aus ? `Greift bis Mitternacht nicht ein.${fr}` : D.weg ? `${D.weg} ${D.weg === 1 ? "Stunde" : "Stunden"} ausgelassen.${fr}` : D.auto ? `${esc(D.auto.name)} ist angesteckt. ${esc(this._btAutoTxt(D))}` : ist ? "Modul 13 steuert nach dieser Zeitleiste." : "Vorschau: So würde die Spar-Automatik arbeiten.";
    const bar = `<div class="tm2bar bt"><div class="tm2seg" role="group" aria-label="Betriebsart">${[["auto", "Automatik"], ["plan", "Spar-Automatik"]].map(([k, t]) => `<button class="${D.cfg.modus === k ? "sel" : ""}" aria-pressed="${D.cfg.modus === k}" data-act="n2btm" data-k="${k}" ${adm && D.an && !D.pause && !this._btBusy && D.moeglich.includes(k) ? "" : "disabled"}>${t}</button>`).join("")}</div><small>${hin}</small></div>`;
    if (!P) return `${bar}${this._tm2None("chart", D.plan_fehlt.length ? "Für die Zeitleiste fehlt noch etwas." : "Die Zeitleiste wird gerechnet …", D.plan_fehlt.map(esc).join(" · "))}`;
    const F = this._btPhasen(D), j = F[0], n = F[1], now = Date.now() / 1000, K = P.kurve, k0 = K.find((k) => k.s <= now && now < k.s + 3600) || K[0];
    const tiles = [
      j ? this._tm2Tile4(an ? "Jetzt" : "Jetzt wäre dran", T[j.art][3], "", `bis ${this._pnUhr(j.e)} Uhr`, T[j.art][2], dsc(j.art)) : "",
      n ? this._tm2Tile4("Als Nächstes", T[n.art][3], "", this._btWann(n), T[n.art][2], dsc(n.art)) : this._tm2Tile4("Als Nächstes", "–", "", "", "#94a3b8", dsc("ruht")),
      this._tm2Tile4("Strompreis jetzt", num(k0.ct, 1), "ct", P.fest ? "den ganzen Tag gleich" : `${num(Math.min(...K.map((k) => k.ct)), 0)} bis ${num(Math.max(...K.map((k) => k.ct)), 0)} ct voraus`, "#f97316", this._tm2EvDisc("euro", 58)),
      this._tm2Tile4("Vorteil", `${num(P.spart, 2)} €`, "", "gegen Automatik, geschätzt", "#34d399", this._tm2EvDisc("save", 58))].join("");
    const land = this._tm2Land(), per = land ? (window.innerHeight < 700 ? 2 : window.innerHeight < 790 ? 4 : window.innerHeight < 900 ? 5 : 8) : 3, rows = F.slice(0, per).map((x) => `<div class="tm2btz">${dsc(x.art, 42)}<span><b>${T[x.art][1]}</b><small>${this._btWann(x)}</small><small>${this._btWarum(x, P)}</small></span>${an && adm && (x.art === "netz" || x.art === "halten") ? `<button class="tm2mini" data-act="n2btweg" data-k="${x.s}|${x.e}">Auslassen</button>` : `<em>${x.soc} %</em>`}</div>`).join("");
    return `${bar}<div class="tm2sums">${tiles}</div><div class="tm2stat"><div class="card tm2cc btpl"><div class="tm2sh"><span>${ic("chart", 18)}Zeitleiste</span></div><p class="btkern">${esc(this._btKern(D))}</p>${this._btZeit(P, D.auto)}</div>
      <div class="card tm2cc"><div class="tm2sh"><span>${ic("clock", 18)}Ablauf</span>${F.length > per ? `<em>${per} von ${F.length}</em>` : ""}</div><div class="tm2btl">${rows}</div><p class="tm2btf">${P.gelernt ? "Gerechnet mit deinem üblichen Verbrauch" : "Verbrauch wird gelernt, bis dahin zählen 400 W"}${P.sonne ? " und der Solar-Prognose." : ", ohne Solar-Prognose."}</p></div></div>`;
  }
  _tm2BtHist() {
    const V = this._btVLade(), D = V.d, dsc = (k) => this._tm2EvDisc(k, 58), da = D && D.seit;
    const bar = `<div class="tm2bar bt"><div class="tm2seg" role="group" aria-label="Zeitraum">${[["7", "7 Tage"], ["30", "30 Tage"], ["12", "12 Monate"]].map(([k, t]) => `<button class="${V.z === k ? "sel" : ""}" aria-pressed="${V.z === k}" data-act="n2btvz" data-k="${k}">${t}</button>`).join("")}</div><small>${da ? `Gezählt seit ${new Date(`${D.seit}T12:00:00`).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" })}` : ""}</small></div>`;
    if (!da) return `${bar}${this._tm2None("chart", D ? "Noch keine Werte." : "Der Verlauf wird geladen …", D ? "Gezählt wird, sobald Speicher und Haus ihre Leistung melden." : "")}`;
    const S = D.summe[V.z], tiles = [
      this._tm2Tile4("Ersparnis", `${num(S.eur, 2)} €`, "", S.raus_ct != null ? `geliefert zu je ${num(S.raus_ct, 0)} ct` : "noch wenig geliefert", "#a78bfa", dsc("save")),
      this._tm2Tile4("Ins Haus geliefert", num(S.raus, 1), "kWh", S.zyklen != null ? `${num(S.zyklen, 1)} volle Ladungen` : "", "#34d399", dsc("bthome")),
      this._tm2Tile4("Aus Sonne geladen", num(S.sonne, 1), "kWh", S.wirk != null ? `Wirkungsgrad ${S.wirk} %` : "", "#fbbf24", dsc("sun")),
      this._tm2Tile4("Aus dem Netz", num(S.netz, 1), "kWh", S.netz_ct != null ? `zu je ${num(S.netz_ct, 0)} ct` : "nicht genutzt", "#60a5fa", dsc("btmast"))].join("");
    return `${bar}<div class="tm2sums">${tiles}</div><div class="card tm2cc tm2dtb"><div class="tm2sh"><span>${ic("chart", 18)}${V.z === "12" ? "Je Monat" : "Je Tag"}</span><span class="tm2legend"><i style="background:#fbbf24"></i>Sonne geladen <i style="background:#60a5fa"></i>Netz geladen <i style="background:#34d399"></i>ins Haus geliefert</span></div><div class="tm2ch" data-tm2ch="bthi"></div></div>`;
  }
  _tm2BtDraw(kind, box, w, h) {
    if (!this._btD) return;
    if (kind === "btsc") box.innerHTML = this._tm2BtBild(w, h);
    else if (kind === "bthi" && this._btV && this._btV.d) box.innerHTML = this._tm2BtHistBild(this._btV, w, h);
  }
  /* Bild: Netz auf dem Hügel, Speicher mit Füllstand, Haus mit Solardach. Die Leitungen laufen in Richtung des Stroms. */
  _tm2BtBild(w, h) {
    const F = this._tm2BtLage(this._btD), nt = F.night, H = Math.max(290, Math.round(760 * h / w)), W = Math.max(760, Math.round(H * w / h)), gy = H - 30, dx = W - 760 - Math.min(60, Math.max(0, (W - 760) / 3)), soc = F.soc != null ? Math.max(0, Math.min(100, F.soc)) : null;
    const leit = (d, c, an, r) => `<path d="${d}" fill="none" stroke="#475569" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${an ? c : "#94a3b8"}" stroke-width="3" stroke-linecap="round" ${an ? `stroke-dasharray="10 8" class="evflow" ${r ? 'style="animation-direction:reverse"' : ""}` : 'opacity=".5"'}/>`;
    const pill = (x, y, t, c) => { const b = t.length * 7.4 + 20; return `<g transform="translate(${x},${y})"><rect x="${-b / 2}" y="-12" width="${b}" height="24" rx="12" fill="rgba(9,17,27,.8)" stroke="${c}" stroke-width="1.4"/><text y="4.6" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${t}</text></g>`; };
    const mx = 96, my = gy - 58, bx = 330 + dx, bw = 104, bh = 172, by = gy - bh, hx = 520 + dx, hw = 196, hy = gy - 122, iv = [hx + 14, gy - 92], cs = soc == null ? "#94a3b8" : soc < 15 ? "#f87171" : "#34d399";
    const pan = [0, 1].map((r) => [0, 1, 2, 3, 4].map((c) => `<rect x="${c * 34 + 3}" y="${r * 30 + 3}" width="31" height="27" rx="1.5" fill="url(#bp§)" stroke="#9fb6d6" stroke-width=".7"/>`).join("")).join("");
    const netz = F.netz != null && Math.abs(F.netz) > 5, nc = F.netz < 0 ? "#2dd4bf" : "#60a5fa", fx = hx + 40, fy = hy - 98, seil = `M${mx + 34} ${my - 148} Q${(mx + fx) / 2} ${gy - 164} ${fx} ${fy}`, sx = mx + (bx - mx) * 0.56, sy = gy - 176;
    const mast = `<g stroke="${nt ? "#94a3b8" : "#475569"}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(${mx},${my})"><path d="M-22 0 L-6 -176 H6 L22 0 M-38 -150 H38 M-28 -118 H28 M-19 -34 L14 -74 M19 -34 L-14 -74 M-14 -74 L10 -114 M14 -74 L-10 -114 M-19 -34 H19 M-14 -74 H14"/><path d="M-34 -150 v9 M34 -150 v3 M-25 -118 v9 M25 -118 v9" stroke-width="4.4"/></g>`;
    const ein = Array.from({ length: 10 }, (_, k) => { const an = soc != null && soc > k * 10 + (k ? 0 : -1); return `<rect x="${bx + 16}" y="${gy - 28 - k * 10.2}" width="${bw - 32}" height="7.4" rx="2.4" fill="${an ? cs : "#cbd5e1"}" opacity="${an ? 1 : .55}"/>`; }).join("");
    return `<svg class="tm2evsvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Speicher${soc != null ? ` bei ${num(soc, 0)} Prozent` : ""}, ${F.lad ? "lädt" : F.ent ? "entlädt ins Haus" : "ruht"}">${this._tm2Uid(`<defs>
      <linearGradient id="bs§" x1="0" y1="0" x2="0" y2="1">${nt ? '<stop offset="0" stop-color="#0b1530"/><stop offset="1" stop-color="#2c3a5e"/>' : '<stop offset="0" stop-color="#3f86d6"/><stop offset=".65" stop-color="#a9d3f3"/><stop offset="1" stop-color="#e6f3fb"/>'}</linearGradient>
      <radialGradient id="bo§"><stop offset="0" stop-color="${nt ? "#e0e7ff" : "#fff7c2"}"/><stop offset=".4" stop-color="${nt ? "#c7d2fe" : "#fde68a"}" stop-opacity=".6"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>
      <linearGradient id="bp§" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d4a7a"/><stop offset=".5" stop-color="#1b3058"/><stop offset="1" stop-color="#365c94"/></linearGradient>
      <linearGradient id="bw§" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${nt ? "#8d8679" : "#efe9df"}"/><stop offset="1" stop-color="${nt ? "#7a7366" : "#d9d1c4"}"/></linearGradient>
      <linearGradient id="bk§" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f8fafc"/><stop offset=".75" stop-color="#dfe6ee"/><stop offset="1" stop-color="#b6c2cf"/></linearGradient>
      <filter id="bg§" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter></defs>
      <rect width="${W}" height="${H}" fill="url(#bs§)"/><circle cx="${bx - 70}" cy="${Math.max(48, gy - 236)}" r="${nt ? 44 : 74}" fill="url(#bo§)"/><circle cx="${bx - 70}" cy="${Math.max(48, gy - 236)}" r="${nt ? 13 : 21}" fill="${nt ? "#e0e7ff" : "#fde047"}"/>
      ${nt ? "" : `<g fill="#fff" opacity=".75"><ellipse cx="${hx - 60}" cy="${gy - 226}" rx="40" ry="8"/><ellipse cx="${hx - 44}" cy="${gy - 233}" rx="20" ry="9"/></g>`}
      <path d="M0 ${my + 4} Q${mx} ${my - 12} ${mx + 150} ${my + 14} T${W} ${gy - 26} V${H} H0Z" fill="${nt ? "#1f3b34" : "#8fc39a"}"/>${mast}
      <path d="M0 ${gy - 14} H${W} V${gy + 2} H0Z" fill="${nt ? "#1c4a37" : "#6fae7c"}"/><rect y="${gy}" width="${W}" height="${H - gy}" fill="${nt ? "#3b424d" : "#7a828e"}"/>
      <path d="M${fx} ${hy - 60} V${fy - 6} M${fx - 7} ${fy} h14" stroke="#475569" stroke-width="4" stroke-linecap="round"/>${leit(seil, nc, netz, F.netz < 0)}
      <path d="M${hx - 18} ${hy} L${hx + 22} ${hy - 72} H${hx + hw - 6} L${hx + hw + 34} ${hy}Z" fill="#7c3a2a"/><g transform="translate(${hx + 26},${hy - 68}) skewX(-29) scale(.94)" ><g transform="translate(0,0)">${pan}</g></g>
      <rect x="${hx}" y="${hy}" width="${hw + 16}" height="${gy - hy}" fill="url(#bw§)"/><rect x="${hx - 20}" y="${hy - 3}" width="${hw + 56}" height="7" rx="2" fill="#5b2a1e"/>
      <rect x="${hx + 84}" y="${hy + 26}" width="50" height="44" rx="3" fill="${nt ? "#fcd34d" : "#9cc7ea"}" stroke="#fff" stroke-width="5"/><path d="M${hx + 109} ${hy + 26} v44" stroke="#fff" stroke-width="3"/><path d="M${hx + 154} ${gy} V${hy + 32} h38 V${gy}Z" fill="#6b4a34" stroke="#fff" stroke-width="4"/><circle cx="${hx + 185}" cy="${hy + 78}" r="2.6" fill="#fcd34d"/>
      ${leit(`M${iv[0] + 22} ${hy + 4} V${iv[1]}`, "#fde047", F.pv != null && F.pv > 20, true)}
      ${leit(`M${bx + bw} ${iv[1] + 26} H${iv[0]}`, F.lad ? (F.pv != null && F.pv > 20 ? "#fde047" : "#60a5fa") : "#4ade80", F.lad || F.ent, F.lad)}
      <rect x="${iv[0]}" y="${iv[1]}" width="44" height="52" rx="6" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.4"/><rect x="${iv[0] + 7}" y="${iv[1] + 8}" width="30" height="14" rx="3" fill="#0f172a"/><circle cx="${iv[0] + 13}" cy="${iv[1] + 15}" r="2.6" fill="${F.lad || F.ent ? "#4ade80" : "#94a3b8"}"/><path d="M${iv[0] + 24} ${iv[1] + 27} l-7 10 h5 l-2 9 l8 -12 h-5Z" fill="#f59e0b"/>
      <ellipse cx="${bx + bw / 2}" cy="${gy + 3}" rx="${bw / 2 + 12}" ry="6" fill="#000" opacity=".3"/>${F.lad || F.ent ? `<rect x="${bx - 2}" y="${by - 2}" width="${bw + 4}" height="${bh + 4}" rx="16" fill="${F.lad ? "#facc15" : "#22e06b"}" opacity=".5" filter="url(#bg§)"/>` : ""}
      <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="14" fill="url(#bk§)" stroke="#94a3b8" stroke-width="1.4"/><rect x="${bx + 12}" y="${by + 12}" width="${bw - 24}" height="30" rx="7" fill="#0f172a"/><text x="${bx + bw / 2}" y="${by + 32.5}" text-anchor="middle" font-size="16" font-weight="800" fill="${F.lad ? "#fde047" : "#4ade80"}">${F.akku ? wfmt(F.akku) : F.akku === 0 ? "ruht" : "–"}</text>${ein}
      <path d="M${bx + 14} ${gy} v4 M${bx + bw - 14} ${gy} v4" stroke="#334155" stroke-width="8" stroke-linecap="round"/>
      ${netz ? pill(sx, sy, `${wfmt(Math.abs(F.netz))} ${F.netz < 0 ? "ins Netz" : "vom Netz"}`, nc) : ""}${F.pv != null && F.pv > 20 ? pill(hx + 112, hy - 36, wfmt(F.pv), "#fde047") : ""}`)}</svg>`;
  }
  _tm2BtHistBild(V, w, h) {
    const mon = V.z === "12", L = mon ? V.d.monate : V.z === "30" ? V.d.tage : V.d.tage.slice(-7), n = L.length, mx = Math.max(0.5, ...L.map((x) => Math.max(x.sonne + x.netz, x.raus))) * 1.12, step = mx > 4 ? enStep(mx) : mx > 2 ? 1 : 0.5, top = Math.ceil(mx / step) * step;
    const x0 = 46, x1 = w - 8, y0 = 30, y1 = h - 24, bw = (x1 - x0) / n, bar = Math.max(3, Math.min(38, bw * 0.34)), Y = (v) => y1 - v / top * (y1 - y0), act = L.filter((x) => x.raus > 0.05), avg = act.reduce((a, x) => a + x.raus, 0) / (act.length || 1), best = Math.max(...L.map((x) => x.raus)), heute = new Date().toDateString();
    let g = `<defs>${[["vs", "#fde68a", "#d97706"], ["vn", "#93c5fd", "#2563eb"], ["vg", "#86efac", "#059669"]].map(([k, a, b]) => `<linearGradient id="${k}§" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("")}</defs><text x="${x0 - 8}" y="${y0 - 14}" class="tm2ax" text-anchor="end">kWh</text>`;
    for (let v = 0; v <= top + 1e-9; v += step) g += `<line x1="${x0}" x2="${x1}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="tm2gl"/><text x="${x0 - 8}" y="${(Y(v) + 4).toFixed(1)}" class="tm2ax" text-anchor="end">${num(v, step < 1 ? 1 : 0)}</text>`;
    const jede = Math.max(1, Math.ceil(26 / bw));
    L.forEach((x, i) => {
      const d = new Date(`${x.k}${mon ? "-01" : ""}T12:00:00`), cx = x0 + (i + 0.5) * bw, r = (a, b, y, f) => (b - a > 0.01 ? `<rect x="${y.toFixed(1)}" y="${Y(b).toFixed(1)}" width="${bar.toFixed(1)}" height="${Math.max(2, Y(a) - Y(b)).toFixed(1)}" rx="${bar > 8 ? 5 : 2}" fill="url(#${f}§)"/>` : ""), t = !mon && d.toDateString() === heute, zahl = (v, y) => (bar >= 20 && v > 0.05 ? `<text x="${(y + bar / 2).toFixed(1)}" y="${(Y(v) - 6).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor">${num(v, 1)}</text>` : "");
      if (!mon && (d.getDay() === 0 || d.getDay() === 6)) g += `<rect x="${(x0 + i * bw).toFixed(1)}" y="${y0 - 6}" width="${bw.toFixed(1)}" height="${y1 - y0 + 6}" fill="currentColor" opacity=".06"/>`;
      g += `<g><title>${esc(d.toLocaleDateString("de-DE", mon ? { month: "long", year: "numeric" } : { day: "numeric", month: "long" }))}: Sonne ${num(x.sonne, 1)} kWh, Netz ${num(x.netz, 1)} kWh, geliefert ${num(x.raus, 1)} kWh, ${num(x.eur, 2)} €</title>${r(0, x.sonne, cx - bar - 1, "vs")}${r(x.sonne, x.sonne + x.netz, cx - bar - 1, "vn")}${r(0, x.raus, cx + 1, "vg")}</g>${zahl(x.sonne + x.netz, cx - bar - 1)}${zahl(x.raus, cx + 1)}`;
      if (x.raus === best && best > 0.05) g += `<path transform="translate(${(cx + 1 + bar / 2).toFixed(1)},${(Y(best) - (bar >= 20 ? 25 : 10)).toFixed(1)}) scale(.85)" d="M0 -8 L2.4 -2.4 L8 -2 L3.6 1.6 L5 7.4 L0 4.2 L-5 7.4 L-3.6 1.6 L-8 -2 L-2.4 -2.4Z" fill="#fde047" stroke="#a16207" stroke-width=".8"/>`;
      if ((n - 1 - i) % jede === 0) g += `<text x="${cx.toFixed(1)}" y="${h - 6}" class="tm2ax" text-anchor="middle"${t ? ' font-weight="700" style="fill:#fbbf24"' : ""}>${mon ? d.toLocaleDateString("de-DE", { month: "short" }).replace(".", "") : n <= 7 ? `${d.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "")} ${d.getDate()}.` : `${d.getDate()}.`}</text>`;
    });
    if (act.length > 1) g += `<line x1="${x0}" x2="${x1}" y1="${Y(avg).toFixed(1)}" y2="${Y(avg).toFixed(1)}" stroke="#a78bfa" stroke-width="1.6" stroke-dasharray="6 4"/><rect x="${x1 - 142}" y="${y0 - 26}" width="140" height="18" rx="9" fill="#4c1d95"/><text x="${x1 - 72}" y="${y0 - 13}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ddd6fe">Ø ${num(avg, 1)} kWh geliefert</text>`;
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Geladen und geliefert in Kilowattstunden">${this._tm2Uid(g)}</svg>`;
  }
  _tm2BtStatus() { const D = this._btD; if (!D) return "Wird geladen"; const f = D.pruefung.find((x) => x.art === "fehler"); return D.fehler || (D.pause ? "Steuerung pausiert" : !D.an ? "Steuerung aus" : f ? f.t : `Betriebsart ${this.constructor.BT_M[D.cfg.modus === "plan" && D.grund !== "netz" ? "plan" : D.soll][1]}`); }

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
    const arten = !eigen ? "" : `<label class="btna">Name<input class="n2saq" data-btname value="${esc(f.eigen.name)}" maxlength="30" placeholder="zum Beispiel Huawei LUNA"></label><h4>Was stellt welche Betriebsart?</h4>${Object.entries(X).filter(([k]) => k !== "plan").map(([k, [s, t, u]]) => { const S = f.eigen.arten[k] || [];
      return `<div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx(s, 28) || ""}</i><span><b>${t}${k === "auto" ? " (nötig)" : ""}</b><small>${k === "auto" ? "Dein Speicher regelt selbst auf den Zähler" : u}</small></span></div>${S.map((x, n) => `<div class="btsc"><span><b>${esc(this._wzName(x.e))}</b><small>${esc(x.e)}</small></span>${this._btWertFeld(k, n, x)}<button class="btx" data-act="n2btwx" data-k="${k}|${n}" aria-label="Schritt entfernen">✕</button></div>`).join("")}${S.length < 3 ? `<button class="lnk btplus" data-act="n2btwn" data-k="${k}">${S.length ? "Noch einen Schritt hinzufügen" : "Entität zuordnen"}</button>` : ""}</div>`; }).join("")}
      ${info("Die Schritte laufen von oben nach unten. Stelle zuerst die Leistung, dann den Modus. Gibt es bei deinem Speicher nur Aktionen, lege in Home Assistant ein Skript an und wähle es hier.")}`;
    const neu = D && (f.treiber !== D.cfg.treiber || (eigen && JSON.stringify(f.eigen) !== JSON.stringify(D.cfg.eigen)));
    return `<div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("battery", 28) || ""}</i><span><b>Dein Speicher</b><small>${eigen ? "Du ordnest die Befehle selbst zu" : D && D.treiber.zendure ? "Zendure Manager gefunden" : "Kein Zendure Manager gefunden"}</small></span><span class="rasg pnst" role="group" aria-label="Speicher">${[["zendure", "Zendure"], ["eigen", "Anderer"]].map(([k, t]) => `<button class="${f.treiber === k ? "on" : ""}" aria-pressed="${f.treiber === k}" data-act="n2bttr" data-k="${k}">${t}</button>`).join("")}</span></div></div>${arten}
      ${eigen ? "<h4>Verhalten</h4>" : ""}<div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("car", 28) || ""}</i><span><b>Akku nicht ins Auto entladen</b><small>${D && D.wallbox ? "Hält den Ladestand, solange die Wallbox lädt" : "Wirkt, sobald in Modul 8 eine Wallbox eingerichtet ist"}</small></span><button class="sw ${f.auto_sperre ? "on" : ""}" data-act="n2btsp" aria-pressed="${!!f.auto_sperre}" aria-label="Akku nicht ins Auto entladen"></button></div>${f.auto_sperre ? `<div class="kz btk2"><span><b>Netzladen, während das Auto lädt</b><small>Aus: Das Netzladen weicht dem Auto aus. An: Beides zugleich, das Netz liefert dann beide Leistungen</small></span><button class="sw ${f.auto_netz ? "on" : ""}" data-act="n2btan" aria-pressed="${!!f.auto_netz}" aria-label="Netzladen, während das Auto lädt"></button></div>` : ""}${eigen && f.auto_sperre && !(f.eigen.arten.halten || []).length ? `<p>Dafür braucht „Halten“ eine Zuordnung.</p>` : ""}</div>
      <div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("grid", 28) || ""}</i><span><b>Netzladen</b><small>startet, wenn du es antippst oder wenn die Spar-Automatik es für lohnend hält</small></span></div><p>Laden mit ${sel("netz_w", eigen ? [500, 800, 1000, 1500, 2000, 2500, 3000, 4000, 5000] : [200, 400, 600, 800, 1000, 1200], "W")} bis ${sel("netz_ziel", [50, 60, 70, 80, 90, 100], "%")}. Spätestens nach acht Stunden ist Schluss.</p></div>
      <div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("price", 28) || ""}</i><span><b>Spar-Automatik</b><small>nutzt Leistung und Ziel von oben</small></span></div><p>Aus dem Netz laden ab ${pz("vorteil", [2, 3, 5, 8, 10, 15], "ct", "Mindestvorteil")} Vorteil je kWh. Vom geladenen Strom kommen ${pz("wirk", [70, 75, 80, 85, 90], "%", "Wirkungsgrad")} wieder heraus.${eigen ? ` Dein Speicher gibt höchstens ${pz("raus_w", [800, 2000, 3000, 5000, 8000, 10000], "W", "Abgabeleistung")} ab.` : ""}</p></div>
      ${this._btFormM(f, D)}
      <div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("battery", 28) || ""}</i><span><b>Modul eingeschaltet</b><small>Ausschalten stellt den Speicher zurück auf seine Automatik</small></span><button class="sw ${an ? "on" : ""}" data-act="n2btmod" aria-pressed="${!!an}" aria-label="Modul 13 ein- oder ausschalten"></button></div></div>
      <h4>Werte aus dem Haus</h4>${this._n2MsRows("bt")}
      ${eigen ? "" : info("Unter- und Obergrenze des Ladestands und die Sicherungsgruppe stellst du am Gerät in der Zendure-Integration ein. Modul 13 ändert sie nicht.")}${neu && D.cfg.steuern ? info("Beim Speichern geht die Steuerung aus. Prüfe die Einrichtung und schalte sie danach wieder ein.", "warn") : ""}${B.fehler ? info(esc(B.fehler), "rot") : ""}
      <div slot="fuss" class="n2pef"><div class="n2pekn"><button class="n2pek" data-act="n2btzu">Abbrechen</button><button class="n2pek h" data-act="n2btsave" ${this._btBusy ? "disabled" : ""}>Speichern</button></div></div>`;
  }
  _btFormM(f, D) {
    const M = f.melden, S = ((this._hass.services || {}).notify) || {}, L = [...new Set([...Object.keys(S).filter((n) => !["send_message", "reload", "persistent_notification", "notify"].includes(n)).sort().map((n) => `notify.${n}`), ...M.to])], nm = (n) => esc(n.replace(/^notify\.(mobile_app_)?/, "").replace(/_/g, " ")), wen = (D && D.an_wen) || [];
    const z = (k, t, u) => `<div class="kz btk2"><span><b>${t}</b><small>${u}</small></span><button class="sw ${M[k] ? "on" : ""}" data-act="n2btml" data-k="${k}" aria-pressed="${!!M[k]}" aria-label="${t}"></button></div>`;
    return `<div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("bell", 28) || ic("bell", 24)}</i><span><b>Meldungen aufs Handy</b><small>${M.to.length ? `an ${M.to.map(nm).join(", ")}` : wen.length ? `an ${wen.map(nm).join(", ")}, wie im Hausplan oder in Modul 8` : "noch kein Handy gewählt"}</small></span></div>
      ${z("an", "Störungen", "Steuerung pausiert, Speicher folgt nicht, Netzladen abgebrochen")}${z("fertig", "Netzladen beendet", "mit erreichtem Ladestand")}
      ${L.length ? `<div class="btmw" role="group" aria-label="Empfänger">${L.map((n) => `<button class="${M.to.includes(n) ? "on" : ""}" aria-pressed="${M.to.includes(n)}" data-act="n2btmt" data-k="${esc(n)}">${nm(n)}</button>`).join("")}</div>` : `<p>In Home Assistant ist kein Meldedienst eingerichtet.</p>`}</div>`;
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
    if (a === "n2btstd") { this._btStd = this._btStd === +k ? null : +k; this._render(); return true; }
    if (a === "n2btvz") { this._btVLade().z = k; this._render(); return true; }
    if (!this._admin() || !D) return true;
    if (a === "n2btmod") { this._btZu(); this._mdAct("mdtog", { dataset: { k: "bt" }, closest: () => null }); return true; }
    if (a === "n2btst") this._btTun("steuern", { an: !D.cfg.steuern });
    else if (a === "n2btm") this._btTun("modus", { modus: k });
    else if (a === "n2btstopp") this._btTun("netz_stopp");
    else if (a === "n2btweg") { const [von, bis] = k.split("|"); this._btTun("auslassen", { s: +von, e: +bis }); }
    else if (a === "n2btfrei") this._btTun("plan_frei");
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
    else if (a === "n2btan" && this._btB) { this._btB.f.auto_netz = !this._btB.f.auto_netz; this._btNeu(); }
    else if (a === "n2btml" && this._btB) { const M = this._btB.f.melden; M[k] = !M[k]; this._btNeu(); }
    else if (a === "n2btmt" && this._btB) { const M = this._btB.f.melden; M.to = M.to.includes(k) ? M.to.filter((x) => x !== k) : [...M.to, k].slice(0, 6); this._btNeu(); }
    else if (a === "n2btsp" && this._btB) { this._btB.f.auto_sperre = !this._btB.f.auto_sperre; this._btNeu(); }
    else if (a === "n2btsave" && this._btB) { const f = this._btB.f; this._btTun("einstellen", { auto_sperre: f.auto_sperre, auto_netz: f.auto_netz, melden: f.melden, netz_w: f.netz_w, netz_ziel: f.netz_ziel, treiber: f.treiber, eigen: f.eigen, preis: f.preis }, () => { this._btZu(); this._n2SaMeldung("Gespeichert"); }); }
    return true;
  }
