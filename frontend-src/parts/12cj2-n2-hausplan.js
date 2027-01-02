  /* ================= next2 N10: Plan (Hausplan) =================
     Ein gemeinsamer Plan für 24 Stunden (kern/hausplan.py). Diese Seite zeigt ihn als Zeitachse (schmal als Liste), was auf ein „Ja“ wartet, was
     der Plan selbst steuert und was ihm fehlt; dazu Freigaben je Gerät und der Not-Aus. Der Stand kommt über das Abo „hausplan“. */
  static PN_SYM = { ww: "boiler", heizung: "radiator", akku: "battery", auto: "car" };
  static PN_ST = { zeigen: "zeigt", vorschlagen: "schlägt vor", steuern: "steuert" };
  static PN_Q = { sonne: ["--sw-fuell-sonne,var(--sw-sonne)", "Sonne"], akku: ["--sw-fuell-gut,var(--sw-gut)", "Akku"], netz: ["--sw-fuell-schlecht,var(--sw-schlecht)", "Netz"] };
  _pnS() { return this._pn || (this._pn = { tag: 0, ohne: false }); }
  _pnAbo() {
    const D = globalThis.swNext2 && globalThis.swNext2.daten; if (!D || this._pnAb || !this._hass) return;
    const nimm = () => { const w = D.stand("hausplan").wert; if (w && w.cfg) this._pnD = w; };
    this._pnAb = D.abo("hausplan", () => { nimm(); if (!this._modal && ["pn", "st", "fh", "ww", "ev", "gs", "ef"].includes(this._mdActive()) && !this._stOpen) this._render(); });
    nimm();
  }
  _pnStand() { this._pnAbo(); return this._pnD || null; }
  _n2PnAn() { return this._n2SchabloneAn(); }
  _pnUhr(t) { const d = new Date(t * 1000); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; }
  _pnLos(b) { return b.s <= Date.now() / 1000; }   /* hat die Viertelstunde schon begonnen? */
  _pnZeit(b) { return this._pnLos(b) ? `bis ${this._pnUhr(b.e)}` : `${this._pnUhr(b.s)}–${this._pnUhr(b.e)}`; }
  _pnGx(z, typ, g = 26) { return this._gx(this.constructor.PN_SYM[z] || (typ && this._gxAlt(typ)) || "plug", g) || ""; }
  _pnKwh(v) { return `${num(v, v < 10 ? 1 : 0)} kWh`; }
  _pnEur(v) { return `${num(v, 2)} €`; }
  _pnText(b) {   /* zwei kurze Zeilen am Balken */
    if (b.zeile === "akku") return b.quelle === "akku" ? ["versorgt das Haus", `${this._pnKwh(b.kwh)} · bis ${this._pnUhr(b.e)}`] : [`lädt ${this._pnKwh(b.kwh)}`, `bis ${this._pnUhr(b.e)}`];
    if (b.zeile === "heizung") return [`Vorheizen +${num(b.grad || 1, 1).replace(",0", "")}°`, this._pnZeit(b)];
    return [`${this._pnKwh(b.kwh)}${b.quelle === "netz" ? ` · ${num(b.ct, 0)} ct` : ""}`, this._pnZeit(b)];
  }
  /* Das Hauptbild: Zeitachse über 24 Stunden. klein = auf „Heute“ */
  _pnBild(D, ohne) {
    const X = this.constructor, V = D.von, N = 86400, pos = (t) => Math.max(0, Math.min(100, (t - V) / N * 100)), jetzt = Date.now() / 1000, K = D.kurve;
    const pv = K.pv, mx = Math.max(...pv, 0.5), H = 52, y = (v) => (H - 4 - v / mx * (H - 14)).toFixed(1), pfad = (f) => pv.map((v, i) => `${i ? "L" : "M"}${((i + 0.5) / 24 * 1000).toFixed(0)},${y(Math.min(mx * 1.15, v * f))}`).join(" ");
    const sum = pv.reduce((a, b) => a + b, 0);
    const sonne = sum > 0.2 ? `<svg viewBox="0 0 1000 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="M0,${H} ${pfad(1.25).replace("M", "L")} L1000,${H}Z" class="w"/><path d="M0,${H} ${pfad(0.75).replace("M", "L")} L1000,${H}Z" class="k"/><path d="${pfad(1)}" class="l" vector-effect="non-scaling-stroke"/></svg>` : `<span class="pnlr">keine Prognose</span>`;
    const ct = K.ct, lo = Math.min(...ct), hi = Math.max(...ct), sp = hi - lo;
    const preis = ct.map((c, i) => `<i style="height:${(28 + (sp > 0.5 ? (c - lo) / sp : 0.4) * 72).toFixed(0)}%" class="${sp > 3 && c <= lo + sp * 0.2 ? "g" : sp > 3 && c >= hi - sp * 0.2 ? "t" : ""}${K.da[i] ? "" : " o"}" title="${this._pnUhr(V + i * 3600)} Uhr: ${num(c, 1)} ct"></i>`).join("");
    const Q = ohne ? D.ohne : D.bloecke, zeile = (z) => {
      const B = Q.filter((b) => b.zeile === z.id).sort((a, b) => a.s - b.s), eng13 = (b) => pos(b.e) - pos(b.s) < 13;
      /* Schmale Balken: der Text daneben bekommt nur den freien Platz bis zum Nachbarn (zwischen zwei schmalen geteilt), sonst überdecken sich die Texte */
      const R = []; B.forEach((b, i) => { const v = B[i - 1], n = B[i + 1], l = pos(b.s), r = pos(b.e);
        const links = Math.max(0, l - (v ? pos(v.e) : 0)) / (v && eng13(v) && !R[i - 1].li ? 2 : 1), rechts = Math.max(0, (n ? pos(n.s) : 100) - r), li = eng13(b) && rechts < 20 && links > rechts;
        R.push({ li, platz: li ? links : rechts / (n && eng13(n) ? 2 : 1) }); });
      return `<div class="pnl"><div class="pnn">${this._pnGx(z.id, z.typ)}<span><b>${esc(z.name)}</b><small class="st-${z.stufe}">${ohne ? (z.id === "akku" ? "zeigt" : "wie gewohnt") : X.PN_ST[z.stufe]}</small></span></div><div class="pns">${B.map((b, i) => {
        const l = pos(b.s), r = pos(b.e), w = r - l, eng = w < 13, [t, u] = ohne && b.zeile !== "akku" ? [this._pnKwh(b.kwh), this._pnZeit(b)] : this._pnText(b), { li, platz } = R[i];
        return `<${ohne ? "div" : `button data-act="n2pnw" data-k="${esc(b.id)}"`} class="pnb${eng ? " eng" : ""}${li ? " li" : ""}${b.frei || ohne || b.zeile === "akku" ? "" : " vor"}" style="left:${l.toFixed(2)}%;width:${Math.max(1.2, w).toFixed(2)}%;--f:var(${ohne && b.zeile !== "akku" ? "--sw-leise" : X.PN_Q[b.quelle][0]})" ${ohne ? "" : `aria-label="${esc(`${b.titel}, ${this._pnZeit(b)}, ${this._pnKwh(b.kwh)}. Warum?`)}"`}><span${eng ? ` style="width:${platz.toFixed(2)}cqw"` : ""}><b>${t}</b><small>${u}</small></span></${ohne ? "div" : "button"}>`; }).join("")}</div></div>`; };
    return `<div class="pnbild" role="group" aria-label="Plan für die nächsten 24 Stunden">
      <div class="pnl"><div class="pnn">${this._gx("sun", 26) || ""}<span><b>Sonne</b><small>${sum > 0.2 ? `${num(sum * 0.75, 0)}–${num(sum * 1.25, 0)} kWh` : "fehlt"}</small></span></div><div class="pns so">${sonne}</div></div>
      ${D.zeilen.map(zeile).join("")}
      <div class="pnl"><div class="pnn">${this._gx("price", 26) || ""}<span><b>Strompreis</b><small>${sp > 0.5 ? `${num(lo, 0)}–${num(hi, 0)} ct` : `${num(lo, 1)} ct`}</small></span></div><div class="pns pr">${preis}</div></div>
      <div class="pnj" style="--x:${(pos(jetzt) / 100).toFixed(4)}"><span>${this._pnUhr(jetzt)}</span></div>
      <div class="pnl pnx"><div class="pnn"></div><div class="pns">${Array.from({ length: 13 }, (_, i) => { const t = Math.ceil(V / 7200) * 7200 + i * 7200, d = new Date(t * 1000); return t <= V + N ? `<span style="left:${pos(t).toFixed(2)}%">${String(d.getHours()).padStart(2, "0")}</span>` : ""; }).join("")}</div></div></div>
      <div class="pnle">${Object.values(X.PN_Q).map(([c, n]) => `<span style="--f:var(${c})">${n}</span>`).join("")}<span class="vor">nur vorgeschlagen</span></div>`;
  }
  _pnListe(D) {
    const X = this.constructor;
    return `<div class="pnli">${D.bloecke.map((b) => { const z = D.zeilen.find((x) => x.id === b.zeile) || {}, t = b.zeile === "akku" ? "" : b.frei ? "steuert" : X.PN_ST[b.stufe];
      return `<button data-act="n2pnw" data-k="${esc(b.id)}" style="--f:var(${X.PN_Q[b.quelle][0]})"><time>${this._pnLos(b) ? "jetzt" : this._pnUhr(b.s)}</time><i aria-hidden="true"></i>${this._pnGx(b.zeile, z.typ, 30)}<span><b>${esc(b.titel)}</b><small>${[t, b.zeile === "heizung" ? `+${num(b.grad || 1, 1).replace(",0", "")} Grad bis ${this._pnUhr(b.e)}` : `${this._pnKwh(b.kwh)}${b.zeile === "akku" ? ` bis ${this._pnUhr(b.e)}` : b.quelle === "netz" ? ` zu ${num(b.ct, 0)} ct` : ""}`].filter(Boolean).join(" · ")}</small></span></button>`; }).join("")}</div>`;
  }
  _pnBilanz(D) {
    const B = D.bilanz, an = B.spar[1] >= 0.05, gleich = Math.abs(B.spar[0] - B.spar[1]) < 0.02;
    return esc(JSON.stringify([
      { titel: "Strom mit Plan", wert: num(B.mit, 2), einheit: "€", art: "info", vergleich: `ohne Plan ${this._pnEur(B.ohne)}` },
      { titel: "Ersparnis", wert: !an ? "keine" : gleich ? num(B.spar[1], 2) : `${num(Math.max(0, B.spar[0]), 2)}–${num(B.spar[1], 2)}`, einheit: an ? "€" : "", art: an ? "gut" : "info", vergleich: an ? "geschätzt" : "Verschieben lohnt sich nicht" },
      { titel: "Sonnenanteil", wert: String(B.sonne), einheit: "%", art: "sonne", vergleich: `ohne Plan ${B.sonne_ohne} %` },
    ]));
  }
  /* Karte „Wartet auf dein Ja“, auch auf „Heute“ */
  _pnWartet(D) {
    const adm = this._admin(), L = D.wartet || [];
    return L.map((w) => {
      const z = D.zeilen.find((x) => x.id === w.zeile) || {}, ger = w.zeile.startsWith("g:");
      const los = this._pnLos(w), ab = los ? "jetzt" : `ab ${this._pnUhr(w.s)}`, t = ger ? `${z.name || w.titel} ${los ? "jetzt starten" : `um ${this._pnUhr(w.s)}`}` : w.zeile === "heizung" ? `Haus vorheizen ${ab}` : `${w.titel} ${ab}`;
      const u = w.laden ? "Ist das Gerät beladen und bereit?" : w.zeile === "heizung" ? `${num(w.grad || 1, 1).replace(",0", "")} Grad mehr bis ${this._pnUhr(w.e)}` : `${this._pnKwh(w.kwh)}, ${w.sonne >= 95 ? "ganz aus Sonne" : w.sonne >= 50 ? `${w.sonne} % aus Sonne` : `zu ${num(w.ct, 0)} ct`}`;
      return `<div class="pnw"><div class="raz"><i aria-hidden="true">${this._pnGx(w.zeile, z.typ)}</i><span><b>${esc(t)}</b><small>${u}</small></span><button class="lnk" data-act="n2pnw" data-k="${esc(w.id)}">Warum?</button></div>${adm ? `<div class="pnkn"><button class="pillbtn pri" data-act="n2pnja" data-k="${esc(w.k)}">${w.laden ? "Ja, ist bereit" : ger && !w.fern && !los && D.erinnern ? "Erinnere mich" : "Ja"}</button><button class="pillbtn" data-act="n2pnnein" data-k="${esc(w.k)}">Heute nicht</button></div>` : ""}</div>`; }).join("");
  }
  _n2PnPage() {
    const D = this._pnStand(), R = this._n2Reg("pn"), S = this._pnS(), adm = this._admin();
    if (!D || (!D.bereit && !D.stopp)) return this._n2Leer(R, "Der Plan wird gerechnet. Das dauert nach einem Neustart etwa eine Minute.");
    if (D.stopp) return this._pnStopp(D, R);
    const breit = !this._narrow && (this.clientWidth || innerWidth) >= 900, seg = (akt, L, act) => `<span class="rasg" role="group">${L.map(([k, t]) => `<button class="${akt === k ? "on" : ""}" aria-pressed="${akt === k}" data-act="${act}" data-k="${k}">${t}</button>`).join("")}</span>`;
    const kopf = `<div class="rakopf pnkopf">${seg(S.tag, [[0, "Heute"], [1, "Morgen"]], "n2pntag")}${!S.tag && breit && D.bloecke.length ? seg(S.ohne ? 1 : 0, [[0, "Mit Plan"], [1, "Ohne Plan"]], "n2pnohne") : ""}<span class="mut"></span><button class="pillbtn pnaus rot" data-act="n2pnaus">Not-Aus</button></div>`;
    if (S.tag) { const P = this._n2Lade("plan", 1); return `<sw-modulseite ${this._n2Kopf(R, "Was für morgen schon feststeht. Den genauen Plan rechnet das Haus laufend für die nächsten 24 Stunden.")}><div>${kopf}<section class="card"><h3 class="pnh">Morgen</h3>${this._n2HPlan(P, 1, this._mdList())}</section></div></sw-modulseite>`; }
    const leer = !D.bloecke.length, selbst = D.bloecke.filter((b) => b.frei && b.zeile !== "akku" && b.e > Date.now() / 1000), nz = (z) => (D.zeilen.find((x) => x.id === z) || {});
    const w = this._pnWartet(D);
    return `<sw-modulseite ${this._n2Kopf(R, D.satz)}>${leer ? "" : `<sw-bilanz slot="bilanz" werte="${this._pnBilanz(D)}"></sw-bilanz>`}<div>${kopf}
      <section class="card"><h3 class="pnh">Nächste 24 Stunden<small>neu berechnet um ${this._pnUhr(D.t)} Uhr</small></h3>${leer && breit ? this._pnBild(D, false) : leer ? `<div class="n2leer">${esc(D.satz)}</div>` : breit ? this._pnBild(D, S.ohne) : this._pnListe(D)}</section></div>
      ${w ? `<div class="card raside" slot="seite"><h3>Wartet auf dein Ja</h3>${w}</div>` : ""}
      ${selbst.length ? `<div class="card raside" slot="seite"><h3>Steuert selbst</h3>${selbst.map((b) => `<div class="raz"><i aria-hidden="true">${this._pnGx(b.zeile, nz(b.zeile).typ)}</i><span><b>${esc(nz(b.zeile).name || b.titel)}</b><small>${b.ja ? "einmal zugesagt, " : ""}${this._pnLos(b) ? "läuft" : this._pnUhr(b.s)} bis ${this._pnUhr(b.e)}</small></span><button class="lnk" data-act="n2pnw" data-k="${esc(b.id)}">Warum?</button></div>`).join("")}</div>` : ""}
      ${D.fehlt.length ? `<div class="card raside" slot="seite"><h3>Fehlt gerade</h3>${D.fehlt.map((f) => `<${f.m && adm ? `button class="raz" data-act="${/Freigaben/.test(f.u) ? "n2pnxopen" : f.m === "hs:en" ? "n2pnhs" : "hzgo"}" data-k="${esc(f.m)}"` : 'div class="raz"'}><i aria-hidden="true">${this._gx(f.s, 26) || ""}</i><span><b>${esc(f.t)}</b><small>${esc(f.u)}</small></span>${f.m && adm ? "<em>›</em>" : ""}</${f.m && adm ? "button" : "div"}>`).join("")}</div>` : ""}
      <div class="card raside" slot="seite"><h3>Freigaben</h3><div class="n2leer">${Object.values(D.zeilen).some((z) => z.stufe === "steuern") ? "Nur freigegebene Geräte schaltet der Plan selbst." : "Der Plan schaltet nichts von selbst. Er schlägt vor, du entscheidest."}</div>${adm ? `<button class="pillbtn" data-act="n2pnxopen" style="margin-top:8px">Freigaben ansehen</button>` : ""}</div></sw-modulseite>`;
  }
  _pnStopp(D, R) {
    const adm = this._admin(), z = (s, t, u, r = "") => `<div class="raz"><i aria-hidden="true">${this._gx(s, 26) || ""}</i><span><b>${t}</b>${u ? `<small>${u}</small>` : ""}</span>${r ? `<em>${r}</em>` : ""}</div>`, um = this._pnUhr(D.stopp.t);
    return `<sw-modulseite ${this._n2Kopf(R, `Angehalten um ${um} Uhr${D.stopp.wer ? ` von ${D.stopp.wer}` : ""}.`)}><div>
      <section class="card pnstopp"><h2>Not-Aus ist an</h2><p>Der Plan schaltet nichts mehr. Alles läuft nach deinen normalen Einstellungen.</p>${adm ? `<button class="pillbtn pri" data-act="n2pnan">Plan wieder einschalten</button>` : "<p><b>Einschalten kann ihn ein Administrator.</b></p>"}</section>
      ${D.stopp.zu.length ? `<section class="card"><h3 class="pnh">Zurückgenommen</h3>${D.stopp.zu.map((x) => `<div class="raz"><i aria-hidden="true">${this._pnGx(x.zeile, "")}</i><span><b>${esc(x.n)}</b><small>${esc(x.t)}</small></span><em>${um}</em></div>`).join("")}</section>` : ""}
      <section class="card"><h3 class="pnh">Läuft unverändert</h3>${z("shield", "Melder und Alarm", "")}${z("radiator", "Heizplan und Frostschutz", "")}${z("boiler", "Zeitplan und Legionellenschutz", "")}${z("car", "Ladeplan aus Modul 8", "")}</section></div></sw-modulseite>`;
  }

  /* ---- Blätter: Warum, Freigaben, Not-Aus */
  _pnEl() {
    const r = this.shadowRoot; let b = r.querySelector("sw-blatt.n2pnb"); if (b) return b;
    b = document.createElement("sw-blatt"); b.className = "n2pnb n2rab2"; b.breite = 620; r.append(b);
    b.addEventListener("sw-schliessen", () => { this._pnB = null; });
    b.addEventListener("change", (e) => { const i = e.target, B = this._pnB, k = i.dataset && i.dataset.pnf; if (!B || !k) return; const [a, x, y] = k.split("|"); if (y) { B.f[a][x] = { ...(B.f[a][x] || {}), [y]: i.value }; } else if (a === "push") B.f.push.to = [...b.querySelectorAll("[data-pnto]:checked")].map((c) => c.value); else B.f[a][x] = i.type === "number" || i.dataset.zahl ? +i.value : i.value; this._pnNeu(); });
    return b;
  }
  _pnZu() { const b = this.shadowRoot.querySelector("sw-blatt.n2pnb"); this._pnB = null; if (b) b.offen = false; }
  _pnNeu() {
    const B = this._pnB; if (!B) return; const bl = this._pnEl(); let titel = "", h = "", fuss = "";
    const feh = B.fehler ? `<div class="n2peh rot" role="alert"><b aria-hidden="true">i</b><span>${esc(B.fehler)}</span></div>` : "";
    if (B.art === "warum") {
      const D = this._pnStand(), b = (D && [...D.bloecke, ...D.wartet].find((x) => x.id === B.id)) || B.b; B.b = b; titel = b.titel;
      const g = (b.gruende || []).map((x) => `<div class="n2per"><i class="${x.soll ? (x.ok ? "ja" : "nein") : "info"}" aria-hidden="true">${x.soll ? (x.ok ? "✓" : "✕") : "·"}</i><span><b>${esc(x.n)}</b>${x.soll ? `<small>${esc(x.soll)}</small>` : ""}</span><em>${esc(x.ist)}</em></div>`).join("");
      h = `<p class="n2pes">${esc(b.text)}</p>${g ? `<h4>So kam es dazu</h4><div class="n2peg">${g}</div>` : ""}<div class="n2peh"><b aria-hidden="true">i</b><span>${b.zeile === "akku" ? "Der Akku wird nur angezeigt. Der Plan schaltet ihn nicht." : b.frei ? "Der Plan gibt nur die Zeit vor. Geschaltet wird im Modul, mit allen Schutzregeln." : b.stufe === "zeigen" ? "Der Plan zeigt das nur an. Es wird nichts geschaltet." : "Das ist ein Vorschlag. Ohne dein Ja läuft alles wie gewohnt."}</span></div>`;
      fuss = `<div class="n2pekn"><button class="n2pek h" data-act="n2pnzu">Schließen</button></div>`;
    } else if (B.art === "aus") {
      titel = "Hausplan anhalten?";
      h = `<p class="n2pes">Der Plan nimmt alles zurück, was er gerade angestoßen hat, und schaltet nichts mehr. Alles läuft nach deinen normalen Einstellungen.</p><div class="n2peh"><b aria-hidden="true">i</b><span>Alarm, Heizplan, Frostschutz und Legionellenschutz laufen weiter.${this._admin() ? "" : " Wieder einschalten kann ihn nur ein Administrator."}</span></div>${feh}`;
      fuss = `<div class="n2pekn"><button class="n2pek" data-act="n2pnzu">Abbrechen</button><button class="n2pek h rawarn" data-act="n2pnausj" ${B.busy ? "disabled" : ""}>Not-Aus</button></div>`;
    } else {
      titel = "Freigaben"; const F = B.d, f = B.f;
      if (!F) h = `<div class="n2leer">Wird geladen …</div>`;
      else {
        const seg = (z, n) => { const cur = f.stufen[z] || F.stufen[z] || "vorschlagen"; return `<span class="rasg pnst" role="group" aria-label="Stufe">${[["zeigen", "zeigen"], ["vorschlagen", "vorschlagen"], ["steuern", "steuern"]].slice(0, n).map(([k, t]) => `<button class="${cur === k ? "on" : ""}" aria-pressed="${cur === k}" data-act="n2pnst" data-k="${esc(z)}|${k}">${t}</button>`).join("")}</span>`; };
        const wahl = (k, v, L, extra = "") => `<select data-pnf="${k}" ${extra}>${L.map(([a, t]) => `<option value="${esc(String(a))}" ${String(v) === String(a) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`, uhr = (k, v, a, b) => wahl(k, v, Array.from({ length: b - a + 1 }, (_, i) => [a + i, `${a + i}:00`]), 'data-zahl="1"');
        const kt = (s, t, u, z, n, x = "") => `<div class="pnfr"><div class="kz"><i aria-hidden="true">${s}</i><span><b>${esc(t)}</b><small>${esc(u)}</small></span>${seg(z, n)}</div>${x ? `<p>${x}</p>` : ""}</div>`, st = (z) => f.stufen[z] || F.stufen[z];
        const art = f.ww.art || F.ww_art, G = F.geraete;
        h = `<p class="n2pes">Was darf der Plan bei welchem Gerät? „Steuern“ gilt nur für das eine Gerät. Fang am besten mit einem an und beobachte es ein paar Tage.</p>${F.sponsor ? "" : `<div class="n2peh"><b aria-hidden="true">i</b><span>Steuern gehört zu den Sponsor-Funktionen. Ansehen und Vorschläge sind für alle da.</span></div>`}
          ${F.da.ww ? kt(this._gx("boiler", 28) || "", "Warmwasser", "Modul 2", "ww", 3, `Es wird warm durch ${wahl("ww|art", art, [["", "bitte wählen"], ["stab", "einen Heizstab"], ["wp", "eine Wärmepumpe"], ["brenner", "Gas, Öl oder Holz"]])}.${art === "brenner" ? " Dafür lohnt sich kein Verschieben, der Plan lässt es in Ruhe." : ` Der Plan darf zwischen ${uhr("ww|von", f.ww.von, 0, 22)} und ${uhr("ww|bis", f.ww.bis, 1, 24)} heizen, höchstens auf ${wahl("ww|max", f.ww.max, [45, 50, 55, 60].map((x) => [x, `${x} °C`]), 'data-zahl="1"')}. Der Legionellenschutz bleibt, wie er ist.`}`) : ""}
          ${F.da.auto ? kt(this._gx("car", 28) || "", "E-Auto", "Modul 8", "auto", 3, "Der Plan wählt nur die Ladezeit. Dein Ziel zur Abfahrt geht immer vor, notfalls lädt das Auto sofort aus dem Netz. Hausanschluss-Schutz und § 14a gelten weiter.") : ""}
          ${F.da.heizung ? kt(this._gx("radiator", 28) || "", "Heizung", "Modul 1", "heizung", 3, `Du heizt mit ${wahl("heizung|art", f.heizung.art, [["", "bitte wählen"], ["wp", "einer Wärmepumpe"], ["strom", "Strom"], ["brenner", "Gas, Öl, Holz oder Fernwärme"]])}.${f.heizung.art === "brenner" ? " Dafür lohnt sich kein Vorheizen, der Plan lässt es in Ruhe." : ` Vorheizen höchstens ${wahl("heizung|k", f.heizung.k, [[0.5, "ein halbes Grad"], [1, "1 Grad"]], 'data-zahl="1"')} über dem Heizplan, zwischen ${uhr("heizung|von", f.heizung.von, 0, 22)} und ${uhr("heizung|bis", f.heizung.bis, 1, 24)}. Offene Fenster, Abwesend und Frostschutz gehen vor.`}`) : ""}
          ${G.map((g) => { const c = f.geraete[g.id] || {}, z = "g:" + g.id, nurVor = !F.tasten.length; return kt(this._pnGx(z, g.typ, 28), g.name, c.start ? "startet über seine Taste" : "startet von Hand", z, c.start ? 3 : 2, nurVor ? "" : `Fernstart: ${wahl(`geraete|${esc(g.id)}|start`, c.start || "", [["", "keiner"], ...F.tasten.map((t) => [t.e, t.n])])}${c.start ? ` Bereit laut ${wahl(`geraete|${esc(g.id)}|bereit`, c.bereit || "", [["", "deinem Ja am selben Tag"], ...F.melder.map((t) => [t.e, t.n])])}. ${st(z) === "steuern" ? "Der Plan drückt die Taste höchstens einmal am Tag und nur, wenn das Gerät bereit ist." : ""}` : ""}`); }).join("")}
          ${F.da.akku ? `<div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("battery", 28) || ""}</i><span><b>Akku</b><small>nur Anzeige, gesteuert wird er in Modul 13</small></span><span class="rasg pnst"><button class="on" disabled>zeigen</button></span></div></div>` : ""}
          <h4>Reihenfolge, wenn die Sonne nicht für alles reicht</h4><div class="n2peg pnra"><div class="n2per"><i class="ja" aria-hidden="true">1</i><span><b>Komfort und Sicherheit</b><small>steht fest</small></span><em></em></div>${f.rang.map((r, i) => `<div class="n2per"><i class="info" aria-hidden="true">${i + 2}</i><span><b>${esc(F.rang_namen[r])}</b></span><em><button data-act="n2pnra" data-k="${i}|-1" ${i ? "" : "disabled"} aria-label="${esc(F.rang_namen[r])} nach oben">↑</button><button data-act="n2pnra" data-k="${i}|1" ${i < f.rang.length - 1 ? "" : "disabled"} aria-label="${esc(F.rang_namen[r])} nach unten">↓</button></em></div>`).join("")}</div><p class="sub">Sie gilt auch im Alltag: Wer weiter vorne steht, bekommt den Überschuss zuerst, wer weiter hinten steht, macht Platz. Wie sich Auto und Akku die Sonne teilen, steht in Modul 8.</p>
          <h4>Vorschläge aufs Handy</h4><label class="pnsw"><button class="sw ${f.push.an ? "on" : ""}" data-act="n2pnpu" aria-pressed="${f.push.an}" aria-label="Vorschläge aufs Handy"></button><span>${f.push.an ? "Höchstens drei am Tag, nie nachts." : "Aus. Vorschläge stehen nur auf „Heute“ und hier."}</span></label>
          ${f.push.an ? `<div class="pnto">${F.dienste.length ? F.dienste.map((s) => `<label><input type="checkbox" data-pnto data-pnf="push|to" value="${esc(s)}" ${f.push.to.includes(s) ? "checked" : ""}> ${esc(s.replace("notify.", "").replace("mobile_app_", "").replace(/_/g, " "))}</label>`).join("") : "In Home Assistant ist kein Gerät für Meldungen eingerichtet."}</div>` : ""}${feh}`;
        fuss = `<div class="n2pekn"><button class="n2pek" data-act="n2pnzu">Abbrechen</button><button class="n2pek h" data-act="n2pnsp" ${B.busy ? "disabled" : ""}>Speichern</button></div>`;
      }
    }
    const html = h + (fuss ? `<div slot="fuss" class="n2pef">${fuss}</div>` : "");
    bl.titel = titel; if (bl._html !== html) { bl.innerHTML = html; bl._html = html; } if (!bl.offen) bl.offen = true;
  }
  _pnTun(act, x = {}, dann) {
    const B = this._pnB; if (B) { B.busy = true; B.fehler = ""; this._pnNeu(); }
    return this._hass.callWS({ type: "fenster_heizung/hausplan_act", act, ...x }).then((r) => { if (r && r.cfg) this._pnD = r; if (dann) dann(r); this._render(); })
      .catch((e) => { const t = (e && e.message) || "Das hat nicht geklappt."; if (this._pnB) { this._pnB.busy = false; this._pnB.fehler = t; this._pnNeu(); } else this._n2SaMeldung(t); });
  }
  _n2PnAct(a, k) {
    const S = this._pnS(), D = this._pnStand(), B = this._pnB;
    if (a === "n2pnhs") {   /* direkt zum Feld „Nutzbare Kapazität“ */
      this._modal = { type: "enset", haus: true }; this._renderModal();
      setTimeout(() => { const x = this.shadowRoot.querySelector('#modal [data-f=enbatc]'); if (x) { x.scrollIntoView({ block: "center" }); x.focus({ preventScroll: true }); } }, 350); return true;
    }
    if (a === "n2pntag") { S.tag = +k; this._render(); return true; }
    if (a === "n2pnohne") { S.ohne = k === "1"; this._render(); return true; }
    if (a === "n2pnw") { const b = D && [...D.bloecke, ...D.wartet].find((x) => x.id === k); if (b) { this._pnB = { art: "warum", id: k, b }; this._pnNeu(); } return true; }
    if (a === "n2pnzu") { this._pnZu(); return true; }
    if (a === "n2pnaus") { this._pnB = { art: "aus" }; this._pnNeu(); return true; }
    if (a === "n2pnausj") { this._pnTun("notaus", {}, () => { this._pnZu(); this._n2SaMeldung("Der Hausplan ist angehalten"); }); return true; }
    if (a === "n2pngo") { this._mdActiveSet("pn"); this._stOpen = false; this._render(); return true; }
    if (!this._admin()) return true;
    if (a === "n2pnan") { this._pnTun("an", {}, () => this._n2SaMeldung("Der Hausplan läuft wieder")); return true; }
    if (a === "n2pnja" || a === "n2pnnein") { const w = D.wartet.find((x) => x.k === k), erinnern = w && w.zeile.startsWith("g:") && !w.fern && !this._pnLos(w) && D.erinnern; this._pnTun(a === "n2pnja" ? "ja" : "nein", { k }, () => this._n2SaMeldung(a === "n2pnnein" ? "Heute nicht mehr" : erinnern ? `Ich erinnere dich um ${this._pnUhr(w.s)} Uhr` : w && (this._pnLos(w) || (w.zeile.startsWith("g:") && !w.fern)) ? "Gemerkt" : `Eingeplant für ${this._pnUhr(w.s)} Uhr`)); return true; }
    if (a === "n2pnxopen") { this._pnB = { art: "frei" }; const B2 = this._pnB; this._pnNeu(); this._hass.callWS({ type: "fenster_heizung/hausplan_get", freigaben: true }).then((r) => { B2.d = r; B2.f = JSON.parse(JSON.stringify(r.cfg)); if (this._pnB === B2) this._pnNeu(); }).catch((e) => { this._pnZu(); this._n2SaMeldung((e && e.message) || "Die Freigaben sind gerade nicht lesbar"); }); return true; }
    if (!B || !B.f) return true;
    if (a === "n2pnst") { const i = k.lastIndexOf("|"), z = k.slice(0, i), st = k.slice(i + 1); if (st === "steuern" && !B.d.sponsor) { B.fehler = "Steuern gehört zu den Sponsor-Funktionen. Vorschläge bekommst du auch ohne."; } else { B.fehler = ""; B.f.stufen[z] = st; } this._pnNeu(); return true; }
    if (a === "n2pnra") { const [i, d] = k.split("|").map(Number), R = B.f.rang; [R[i], R[i + d]] = [R[i + d], R[i]]; this._pnNeu(); return true; }
    if (a === "n2pnpu") { B.f.push.an = !B.f.push.an; this._pnNeu(); return true; }
    if (a === "n2pnsp") { if (B.busy) return true; const f = B.f; for (const z of Object.keys(f.stufen)) if (z.startsWith("g:") && f.stufen[z] === "steuern" && !(f.geraete[z.slice(2)] || {}).start) f.stufen[z] = "vorschlagen"; this._pnTun("einstellen", { daten: f }, () => { this._pnZu(); this._n2SaMeldung("Freigaben gespeichert"); }); return true; }
    return true;
  }
