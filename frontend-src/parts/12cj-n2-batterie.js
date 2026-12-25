  /* ================= next2 N4.11: Modul 13 Batteriespeicher in der Schablone =================
     v0.5: Modul 13 steuert den Speicher über den Zendure Manager (batterie.py). Kopf mit Lage-Satz und Bilanz, Hauptbild: Betriebsart
     und Speicher jetzt, Seitenspalte: Einrichtung mit Prüfung, „Heute entschieden“, „Verbunden mit“. Der Stand kommt über das Abo
     „batterie“. Zeitplan, Netzladen nach Preis und Verlauf sind noch Entwürfe mit Beispielwerten. */
  static BT_M = { auto: ["sun", "Automatik", "Lädt bei Überschuss, entlädt nach Verbrauch"], pv: ["battery", "PV laden", "Lädt nur, entlädt nicht"], haus: ["house", "Haus aus Batterie", "Entlädt nur, lädt nicht aus Überschuss"], halten: ["shield", "Halten", "Kein Laden, kein Entladen am Hausnetz"], netz: ["grid", "Netzladen", "Lädt aus dem Netz bis zum Ziel"] };
  static BT_ENT = ["b", "d", "e", "fp"];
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
    if (!D.an) return `${s}${D.bereit ? "Die Steuerung ist aus, der Speicher arbeitet wie in Zendure eingestellt." : "Für die Steuerung fehlt noch etwas, siehe Einrichtung."}`;
    if (D.pause) return `${s}Die Steuerung ist pausiert.`;
    if (!D.bereit) return `${s}Gerade wird nichts geschaltet, siehe Einrichtung.`;
    if (D.grund === "auto_laedt") return `${s}Er hält, solange das Auto lädt.`;
    if (D.netz) return `${s}Er lädt aus dem Netz bis ${D.netz.ziel} %.`;
    return `${s}Betriebsart: ${X[D.soll][1]}.`;
  }
  _btSum(D, k) { const w = D.geraete.map((g) => g[k]).filter((v) => v != null); return w.length ? w.reduce((a, b) => a + b, 0) : null; }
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
      { titel: "Betriebsart", wert: jetzt ? X[jetzt][1] : D.op === "off" ? "Aus" : "–", einheit: "", art: "info", vergleich: !D.an ? "Zendure Manager" : D.pause ? "pausiert" : D.grund === "auto_laedt" ? "das Auto lädt" : "von Modul 13" },
    ];
    const zu = !adm || !D.an || !!D.pause, wahl = D.netz ? "netz" : D.cfg.modus;
    const arten = Object.entries(X).map(([k, [s, t, u]]) => { const geht = D.moeglich.includes(k), an = D.an && !D.pause && wahl === k; return `<button class="btm${an ? " on" : ""}" data-act="n2btm" data-k="${k}" aria-pressed="${an}" ${zu || !geht || this._btBusy ? "disabled" : ""}><i aria-hidden="true">${this._gx(s, 30) || ""}</i><span><b>${t}</b><small>${!geht && D.op ? "kann deine Zendure-Version nicht" : k === "netz" ? `Mit ${num(D.cfg.netz_w, 0)} W bis ${D.cfg.netz_ziel} %` : u}</small></span></button>`; }).join("");
    const kasten = (c, t, kn = "") => `<div class="n2peh ${c}" role="${c === "rot" ? "alert" : "note"}"><b aria-hidden="true">i</b><span>${t}${kn}</span></div>`, kn = (a, t) => (adm ? `<button class="n2pek" data-act="${a}">${t}</button>` : "");
    const hin = [this._btFehler ? kasten("rot", esc(this._btFehler)) : "", D.fehler ? kasten("rot", esc(D.fehler)) : "",
      D.pause ? kasten("warn", `<b>Pausiert seit ${this._pnUhr(D.pause.t)} Uhr.</b> ${esc(D.pause.text)} Modul 13 schaltet nichts, bis du es wieder übernehmen lässt.`, kn("n2btweiter", "Wieder übernehmen")) : "",
      D.an && !D.pause && D.grund === "auto_laedt" ? kasten("", "Das Auto lädt. Der Speicher hält seinen Ladestand, damit er sich nicht ins Auto entlädt. Danach geht es von selbst weiter.") : "",
      D.netz && !D.pause ? kasten("", `Netzladen läuft seit ${this._pnUhr(D.netz.start)} Uhr, höchstens bis ${this._pnUhr(D.netz.bis)} Uhr. Danach gilt wieder: ${X[D.cfg.modus][1]}.`, kn("n2btstopp", "Netzladen beenden")) : ""].join("");
    const zeile = (s, t, u, v) => `<div class="raz"><i aria-hidden="true">${this._gx(s, 26) || ""}</i><span><b>${t}</b><small>${u}</small></span><em>${v}</em></div>`, w = (k) => { const v = this._btSum(D, k); return v != null ? `${num(v, 0)} W` : "–"; };
    const live = D.geraete.length ? `<section class="card"><h3 class="pnh">Speicher jetzt<small>${esc(D.geraete.map((g) => g.name).join(", "))}</small></h3><div class="btz">
      ${zeile("sun", "Solar am Speicher", "Module direkt am Gerät", w("sonne"))}${zeile("grid", "Aus dem Hausnetz", "Laden über die Steckdose", w("rein"))}${zeile("house", "Ins Haus", "Abgabe an das Hausnetz", w("raus"))}${zeile("battery", "Akku", fluss[0], fluss[1] != null ? `${num(fluss[1], 0)} W` : "–")}</div></section>` : `<div class="n2btk">${this._btLive()}</div>`;
    const pr = D.pruefung.map((x) => `<div class="n2per o3"><i class="${x.art === "gut" ? "ja" : "nein"}" aria-hidden="true">${x.art === "gut" ? "✓" : x.art === "warnung" ? "!" : "✕"}</i><span><b>${esc(x.t)}</b><small>${esc(x.u)}</small></span><em></em></div>`).join("");
    let t = this._btTab(); if (!this.constructor.BT_ENT.includes(t)) t = "b";
    const tabs = `<div class="sftabs gatabs" role="tablist">${BT_TABS.filter((x) => this.constructor.BT_ENT.includes(x[0])).map(([k, l]) => `<button class="${k === t ? "on" : ""}" role="tab" aria-selected="${k === t}" data-act="btxtab" data-k="${k}">${l}</button>`).join("")}</div>`;
    const entw = t !== "fp" ? this._btShot(t) : `<div class="gast">${BT_STEPS.map(([n, tt, d], i) => `<div class="s"><b><span class="gastg ${i === 0 ? "d" : "s"}">Stufe ${n}</span>${tt}</b><span class="d">${d}</span></div>`).join("")}</div>`;
    const verb = this._n2Verbunden([["ev", "car", "sperrt den Akku beim Laden"], ["en", "energyMix", "zeigt den Speicher"], ["sp", "sun", "liefert die Prognose"], ["dt", "price", "liefert günstige Stunden"]]);
    return `<sw-modulseite class="n2bt" modul="bt" symbol="battery" titel="Batteriespeicher" satz="${esc(this._btSatz(D, soc))}" ${adm ? `einstellungen data-n2act="btxopen"` : ""}>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      <div>${D.bereit ? "" : `<section class="card bteinr"><h3 class="pnh">Einrichtung<small>das fehlt noch</small></h3><div class="n2peg">${pr}</div></section>`}<section class="card"><div class="btst"><span><b>Steuerung durch Modul 13</b><small>${D.an ? "Modul 13 wählt die Betriebsart. Auf den Zähler regelt der Zendure Manager." : "Aus. Modul 13 schaltet nichts."}</small></span><button class="sw ${D.cfg.steuern ? "on" : ""}" data-act="n2btst" aria-pressed="${!!D.cfg.steuern}" aria-label="Steuerung durch Modul 13" ${adm && !this._btBusy ? "" : "disabled"}></button></div>${hin}
        <h3 class="pnh btoh">Betriebsart</h3><div class="bta">${arten}</div></section>${live}</div>
      ${D.bereit ? `<div class="card raside bteinr" slot="seite"><h3>Einrichtung</h3><div class="n2peg">${pr}</div></div>` : ""}
      ${this._n2PeModul("bt")}
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      <div slot="details" class="n2btk"><section class="card"><h3 class="pnh">Kommt als Nächstes<small>Entwürfe mit Beispielwerten</small></h3>${tabs}<div style="display:grid;gap:12px;margin-top:10px">${entw}</div></section></div>
    </sw-modulseite>`;
  }

  /* ---- Einstellungen-Blatt (liegt neben #main, übersteht jedes Neuzeichnen) */
  _btNeu() {
    const B = this._btB, r = this.shadowRoot; if (!B) return;
    let b = r.querySelector("sw-blatt.n2btb");
    if (!b) {
      b = document.createElement("sw-blatt"); b.className = "n2btb n2rab2"; b.breite = 560; r.append(b);
      b.addEventListener("sw-schliessen", () => { this._btB = null; });
      b.addEventListener("change", (e) => { const k = e.target.dataset && e.target.dataset.btf; if (k && this._btB) { this._btB.f[k] = +e.target.value; } });
    }
    const f = B.f, m = MODS.find((x) => x.id === "bt"), an = this._stIsOn(m), sel = (k, L, u) => `<select data-btf="${k}" aria-label="${k === "netz_w" ? "Ladeleistung" : "Ladeziel"}">${[...new Set([...L, f[k]])].sort((x, y) => x - y).map((v) => `<option value="${v}" ${f[k] === v ? "selected" : ""}>${num(v, 0)} ${u}</option>`).join("")}</select>`;
    const html = `<div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("car", 28) || ""}</i><span><b>Akku nicht ins Auto entladen</b><small>${this._btD && this._btD.wallbox ? "Hält den Ladestand, solange die Wallbox lädt" : "Wirkt, sobald in Modul 8 eine Wallbox eingerichtet ist"}</small></span><button class="sw ${f.auto_sperre ? "on" : ""}" data-act="n2btsp" aria-pressed="${!!f.auto_sperre}" aria-label="Akku nicht ins Auto entladen"></button></div></div>
      <div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("grid", 28) || ""}</i><span><b>Netzladen</b><small>startet nur, wenn du es antippst</small></span></div><p>Laden mit ${sel("netz_w", [200, 400, 600, 800, 1000, 1200], "W")} bis ${sel("netz_ziel", [50, 60, 70, 80, 90, 100], "%")}. Spätestens nach acht Stunden ist Schluss.</p></div>
      <div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("battery", 28) || ""}</i><span><b>Modul eingeschaltet</b><small>Ausschalten stellt den Speicher zurück auf seine Automatik</small></span><button class="sw ${an ? "on" : ""}" data-act="n2btmod" aria-pressed="${!!an}" aria-label="Modul 13 ein- oder ausschalten"></button></div></div>
      <h4>Werte aus dem Haus</h4>${this._n2MsRows("bt")}
      <div class="n2peh"><b aria-hidden="true">i</b><span>Unter- und Obergrenze des Ladestands und die Sicherungsgruppe stellst du am Gerät in der Zendure-Integration ein. Modul 13 ändert sie nicht.</span></div>${B.fehler ? `<div class="n2peh rot" role="alert"><b aria-hidden="true">i</b><span>${esc(B.fehler)}</span></div>` : ""}
      <div slot="fuss" class="n2pef"><div class="n2pekn"><button class="n2pek" data-act="n2btzu">Abbrechen</button><button class="n2pek h" data-act="n2btsave" ${this._btBusy ? "disabled" : ""}>Speichern</button></div></div>`;
    b.titel = "Batteriespeicher einstellen"; if (b._html !== html) { b.innerHTML = html; b._html = html; } if (!b.offen) b.offen = true;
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
    if (!this._admin() || !D) return true;
    if (a === "n2btmod") { this._btZu(); this._mdAct("mdtog", { dataset: { k: "bt" }, closest: () => null }); return true; }
    if (a === "n2btst") this._btTun("steuern", { an: !D.cfg.steuern });
    else if (a === "n2btm") this._btTun("modus", { modus: k });
    else if (a === "n2btstopp") this._btTun("netz_stopp");
    else if (a === "n2btweiter") this._btTun("weiter");
    else if (a === "n2btsp" && this._btB) { this._btB.f.auto_sperre = !this._btB.f.auto_sperre; this._btNeu(); }
    else if (a === "n2btsave" && this._btB) { const f = this._btB.f; this._btTun("einstellen", { auto_sperre: f.auto_sperre, netz_w: f.netz_w, netz_ziel: f.netz_ziel }, () => { this._btZu(); this._n2SaMeldung("Gespeichert"); }); }
    return true;
  }
