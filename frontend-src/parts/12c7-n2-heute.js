  /* ================= next2 N3.2: Startseite „Heute“ 2.0 am Desktop =================
     Wie steht es? Was passiert heute? Was muss ich tun? – Begrüßung mit Lage-Satz (plan.heute), vier Kennzahlen, Tagesplan,
     Räume, „Läuft gerade“; rechts Hinweise mit Aktion, Schnellaktionen (Befehle) und „Diese Woche“.
     Gilt am Desktop mit Seitenleiste (ab 1 000 px); darunter bleibt die bisherige Startseite (Handy folgt in N3.3).
     Karten ein/aus und verschiebbar über „Anpassen“ (Profil-Menü), gespeichert je Person (Abgleich über alle Geräte). */
  _n2HeuteAn() {
    if (!(globalThis.swNext2 && globalThis.swNext2.huelle) || (this._tmOn && this._tmOn())) return false;
    return !!(this.shadowRoot && this.shadowRoot.querySelector("sw-huelle"));   /* N3.3: auch schmal (Handy, Tablet hochkant) – einspaltig */
  }
  _n2Breit() { const hu = this.shadowRoot && this.shadowRoot.querySelector("sw-huelle"); return !!(hu && hu.hasAttribute("breit")); }
  _n2HK() {
    const D = { l: ["kennzahlen", "plan", "entschieden", "unten"], r: ["advent", "wartet", "hinweise", "schnell", "kosten", "ziele", "woche"], aus: [] };
    let c = null; try { c = JSON.parse(swLS.getItem("sw_n2_heute") || "null"); } catch (_) { c = null; }
    if (!c || !Array.isArray(c.l) || !Array.isArray(c.r)) return D;
    const alle = [...D.l, ...D.r], l = c.l.filter((x) => alle.includes(x)), r = c.r.filter((x) => alle.includes(x) && !l.includes(x));
    alle.forEach((x) => {   /* neue Karten nach einem Update: hinter die Karte, nach der sie ab Werk stehen */
      if (l.includes(x) || r.includes(x)) return;
      const S = D.l.includes(x) ? D.l : D.r, Z = D.l.includes(x) ? l : r, p = S.indexOf(x), v = p ? Z.indexOf(S[p - 1]) : -1; Z.splice(!p ? 0 : v < 0 ? Z.length : v + 1, 0, x);
    });
    return { l, r, aus: Array.isArray(c.aus) ? c.aus.filter((x) => alle.includes(x)) : [] };
  }
  _n2HKSetze(c) { try { swLS.setItem("sw_n2_heute", JSON.stringify(c)); } catch (_) { /* egal */ } this._render(); }
  /* Tagesplan und Woche: über die Kern-Fähigkeiten, höchstens jede Minute neu */
  _n2Lade(art, tag = 0) {
    const k = art + tag, C = this._n2HD || (this._n2HD = {}), x = C[k];
    if (x && (x.busy || Date.now() - x.ts < 60000)) return x.v;
    C[k] = { v: x ? x.v : undefined, ts: x ? x.ts : 0, busy: true };
    const msg = art === "plan" ? { type: "fenster_heizung/plan_heute", tag } : { type: "fenster_heizung/eb_tage", anzahl: 7 };
    this._hass.callWS(msg).then((r) => { C[k] = { v: r, ts: Date.now() }; }).catch((e) => { C[k] = { v: { fehler: (e && e.message) || "nicht verfügbar" }, ts: Date.now() }; })
      .finally(() => { if (this._mdActive() === "st" && !this._modal) this._render(); });
    return C[k].v;
  }
  _n2Uhr(iso) { const d = new Date(iso); return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); }
  _n2Heute() {
    const breit = this._n2Breit();
    if (breit) this.setAttribute("n2start", "");   /* breiter als die übrigen Seiten (zwei Spalten) */
    const adm = this._admin(), edit = this._edit && adm, K = this._n2HK(), hints = this._hzVis(this._hzHints()), list = this._mdList();
    const tag = this._n2HTag || 0, P = this._n2Lade("plan", tag), P0 = tag ? this._n2Lade("plan", 0) : P;
    const bad = hints.filter((h) => h.c === "bad").length, wa = hints.length - bad;
    const status = bad ? [`${bad} ${bad === 1 ? "Warnung" : "Warnungen"}`, "var(--sw-schlecht,#f87171)"] : wa ? [`${wa} ${wa === 1 ? "Hinweis" : "Hinweise"}`, "var(--sw-warnung,#fb923c)"] : ["Alles in Ordnung", "var(--sw-gut,#34d399)"];
    const greet = this._hzGreet().split(" · ")[0], datum = tagLang(new Date());
    const satz = P0 && P0.satz ? esc(P0.satz).replace(/(etwa [\d,]+ kWh|\d{1,2}(?::\d{2})?–\d{1,2}(?::\d{2})? Uhr)/g, "<b>$1</b>") : P0 && P0.fehler ? "" : "Der Tag wird zusammengestellt …";
    let sz = ""; try { sz = this._glasHaus(); } catch (_) { sz = ""; }
    const sai = this._saiChip ? this._saiChip() : "";
    const hero = `<section class="n2hero" aria-label="Begrüßung"><div><div class="ch"><span class="c" style="--c:${status[1]}"><i aria-hidden="true"></i>${status[0]}</span>${sai}${this._n2PfChip()}</div>
      <h1>${greet}</h1><p>${satz || esc(datum)}</p>${satz ? `<p style="margin-top:6px;font-size:13px">${esc(datum)}</p>` : ""}</div>${sz ? `<div class="sz d3" aria-hidden="true" style="background-image:url(${sz})">${this._glasFall()}</div>` : ""}${this._saiSchmuck()}</section>`;
    const karte = (id, titel, inner, extra = "") => {
      const aus = K.aus.includes(id);
      if (aus && !edit) return "";
      const seite = K.l.includes(id) ? "l" : "r", L = K[seite], i = L.indexOf(id);
      const ed = edit ? `<div class="n2ed"><b>${titel}</b><button data-act="n2hk" data-k="${id}:auf" ${i ? "" : "disabled"} aria-label="nach oben">↑</button><button data-act="n2hk" data-k="${id}:ab" ${i < L.length - 1 ? "" : "disabled"} aria-label="nach unten">↓</button><button data-act="n2hk" data-k="${id}:seite" aria-label="andere Spalte">⇄</button><button data-act="n2hk" data-k="${id}:aus" aria-pressed="${!aus}">${aus ? "Einblenden" : "Ausblenden"}</button></div>` : "";
      return id === "kennzahlen" || id === "unten" || id === "hinweise" ? `<div class="${aus ? "n2aus" : ""}" data-n2k="${id}">${ed}${inner}</div>` : `<section class="card n2k ${aus ? "n2aus" : ""}" data-n2k="${id}">${ed}<h2>${titel}${extra}</h2>${inner}</section>`;
    };
    const C = {
      kennzahlen: () => karte("kennzahlen", "Kennzahlen", this._n2HKz()),
      plan: () => this._n2HHausplan(karte, tag, breit) || karte("plan", tag ? "Morgen geplant" : "Heute geplant", this._n2HPlan(P, tag, list), `<span class="rt"><button class="${tag ? "" : "on"}" data-act="n2htag" data-k="0">Heute</button><button class="${tag ? "on" : ""}" data-act="n2htag" data-k="1">Morgen</button></span>`),
      entschieden: () => { const h = this._n2PeKarte(); return h || edit ? karte("entschieden", "Heute entschieden", h || `<div class="n2leer">Heute hat das Haus noch nichts von selbst geschaltet.</div>`, h ? `<span class="rt"><button data-act="n2pev" data-k="">Alle ›</button></span>` : "") : ""; },
      unten: () => karte("unten", "Räume · Läuft gerade", `<div class="n2two"><section class="card n2k"><h2>Räume</h2>${this._n2HRaeume()}</section><section class="card n2k"><h2>Läuft gerade</h2>${this._n2HLaeuft(P0, list)}</section></div>`),
      hinweise: () => karte("hinweise", "Hinweise", this._hzZentrale(this._hzHints())),
      wartet: () => { const D = this._pnStand(), h = this._meFrage() + (D && D.bereit && !D.stopp ? this._pnWartet(D) : ""); return h || edit ? karte("wartet", "Wartet auf dein Ja", h || `<div class="n2leer">Gerade wartet kein Vorschlag aus dem Plan.</div>`) : ""; },
      ziele: () => { const h = this._beHeute(); return h || edit ? karte("ziele", "Ziele", h || `<div class="n2leer">Hier stehen deine Monatsziele, sobald du eins anlegst.</div>`, h ? `<span class="rt"><button data-act="n2bego" data-k="z">Alle ›</button></span>` : "") : ""; },
      kosten: () => { const h = this._ebHeute(); return h || edit ? karte("kosten", "Kosten im Monat", h || `<div class="n2leer">Hier stehen deine Kosten, sobald das Energiebuch Werte hat.</div>`, h ? `<span class="rt"><button data-act="n2ebgo" data-k="month:0">Energiebuch ›</button></span>` : "") : ""; },
      schnell: () => karte("schnell", "Schnellaktionen", this._n2HSchnell()),
      woche: () => karte("woche", "Diese Woche", this._n2HWoche()),
    };
    C.advent = () => { const h = this._advInhalt(); return h || edit ? karte("advent", "Adventskalender", h || `<div class="n2leer">Der Adventskalender ist vom 1. Dezember bis 6. Januar zu sehen.</div>`, h ? `<span class="rt advz">${this._advD.offen} von 24</span>` : "") : ""; };
    const spalte = (L) => L.map((id) => (C[id] ? C[id]() : "")).join("");
    const kopf = edit ? `<div class="banner">${ic("grip", 18)}<div>Mit ↑ ↓ ordnest du die Karten, ⇄ wechselt die Spalte. Gilt für dich auf allen Geräten. <button class="lnk" data-act="n2hreset">Zurücksetzen</button></div></div>` : "";
    if (!breit) {   /* schmal: eine Spalte – Hinweise zuerst, dann die gewohnte Reihenfolge */
      const R = [...K.l, ...K.r], ord = [...R.filter((x) => x === "hinweise"), ...R.filter((x) => x !== "hinweise")];
      const ie = ord.indexOf("entschieden"), ip = ord.indexOf("plan");
      if (ie === ip + 1 && ip >= 0) { ord.splice(ie, 1); ord.splice(ip, 0, "entschieden"); }   /* N7: am Handy steht „Heute entschieden“ vor dem Plan */
      return `${this._umfCard ? this._umfCard() : ""}${kopf}${hero}<div class="n2h n2s">${spalte(ord)}</div>`;
    }
    return `${this._umfCard ? this._umfCard() : ""}${kopf}${hero}<div class="n2h"><div class="l">${spalte(K.l)}</div><div class="r">${spalte(K.r)}</div></div>`;
  }
  _n2HKz() {
    if (!this._enOn || !this._enOn()) return `<div class="n2kz"><sw-kennzahl titel="Energie" symbol="energyMix" zustand="leer" hinweis="Solar, Netz und Akku einrichten – dann stehen hier die Werte von jetzt." aktion="Einrichten" data-act="hzgo" data-k="en"></sw-kennzahl></div>`;
    const N = this._enNow(), E = this._enState(), kw = (w) => num(w / 1000, 1);
    if (!N) return `<div class="n2kz"><sw-kennzahl titel="Energie" symbol="energyMix" zustand="leer" hinweis="Noch keine aktuellen Werte von Solar, Netz und Akku." aktion="Ansehen" data-act="hzgo" data-k="en"></sw-kennzahl></div>`;
    const sp = (e) => { const v = this._hzHist(e); return v && v.length > 1 ? `<span slot="verlauf">${this._hzSpark(v, 120, 30)}</span>` : ""; };
    let soc = null; try { const s = E.soc || (this._pv && this._pv().soc_sensor); const st = s && this._hass.states[s]; soc = st && isFinite(parseFloat(st.state)) ? parseFloat(st.state) : null; } catch (_) { soc = null; }
    const bt = this._btKurz ? this._btKurz() : "", akku = bt || (N.bc > 50 ? `lädt ${kw(N.bc)} kW` : N.dis > 50 ? `gibt ${kw(N.dis)} kW ab` : "ruht");
    const netz = N.exp > 0 ? ["−" + kw(N.exp), "Einspeisung", "gut"] : [kw(N.imp), N.imp > 0 ? "Bezug" : "ausgeglichen", N.imp > 0 ? "warnung" : "neutral"];
    return `<div class="n2kz">
      <sw-kennzahl titel="Solar jetzt" symbol="pvRoof" art="sonne" wert="${kw(N.pv)}" einheit="kW" tabindex="0" role="button" data-act="hzgo" data-k="en">${sp(E.ent && E.ent.pv)}</sw-kennzahl>
      <sw-kennzahl titel="Haus" symbol="house" art="info" wert="${kw(N.house)}" einheit="kW" unter="${N.house > 0 ? Math.round(Math.min(100, (N.pv2h + N.b2h) / N.house * 100)) : 100} % aus Solar und Akku" tabindex="0" role="button" data-act="hzgo" data-k="ef"></sw-kennzahl>
      ${soc != null || (E.ent && E.ent.bat) ? `<sw-kennzahl titel="Akku" symbol="battery" art="gut" wert="${soc != null ? num(soc, 0) : "–"}" einheit="${soc != null ? "%" : ""}" unter="${esc(akku)}" tabindex="0" role="button" data-act="hzgo" data-k="${this._mdList().some((m) => m.id === "bt") ? "bt" : "en"}"></sw-kennzahl>` : ""}
      <sw-kennzahl titel="Netz" symbol="grid" art="${netz[2]}" wert="${netz[0]}" einheit="kW" unter="${netz[1]}" tabindex="0" role="button" data-act="hzgo" data-k="en"></sw-kennzahl></div>`;
  }
  _n2HPlan(P, tag, list) {
    if (P === undefined) return `<div class="n2leer">Wird zusammengestellt …</div>`;
    if (customElements.get("sw-tagesplan") && P && !P.fehler) {   /* N3.3: Tagesplan-Baustein (Zeitachse breit, Liste schmal) */
      this._n2TP = { ev: P.ereignisse || [], tag, module: list.map((m) => m.id) };
      return `<sw-tagesplan tag="${tag}"></sw-tagesplan>`;
    }
    if (!P || P.fehler) return `<div class="n2leer" title="${esc((P && P.fehler) || "")}">Der Tagesplan ist gerade nicht verfügbar. Er erscheint, sobald Wetter, Solar-Prognose, Tarif oder Wallbox Daten liefern.</div>`;
    const G = { warnung: "shield", laden: "car", abfahrt: "car", akku: "battery", sonne: "sun", preis: "price", wetter: "weather", geraet: "washer", rollladen: "shutter" };
    const jetzt = Date.now(), ev = (P.ereignisse || []).slice(0, 9);
    if (!ev.length) return `<div class="n2leer">${tag ? "Für morgen ist noch nichts geplant." : "Heute ist nichts Besonderes geplant."}</div>`;
    return `<div class="n2pl">${ev.map((e) => {
      const a = new Date(e.start).getTime(), b = e.ende ? new Date(e.ende).getTime() : a, laeuft = a <= jetzt && jetzt <= b && e.ende;
      const tg = new Date(e.start).toDateString() !== new Date(jetzt + tag * 864e5).toDateString() ? (new Date(e.start) > new Date(jetzt) ? "morgen " : "") : "";
      const zeit = tg + (e.ende ? `${this._n2Uhr(e.start)}–${this._n2Uhr(e.ende)}` : this._n2Uhr(e.start));
      const m = list.some((x) => x.id === e.modul) ? e.modul : "";
      return `<button class="n2pr${e.wichtig ? " w" : ""}${laeuft ? " jetzt" : ""}" ${m ? `data-act="hzgo" data-k="${m}"` : ""}><time>${laeuft ? "jetzt" : zeit}</time><span class="s" aria-hidden="true">${this._gx(G[e.art] || "schedule", 26) || ""}</span><span><b>${esc(e.titel)}</b>${e.text ? `<small>${esc(e.text)}</small>` : ""}</span></button>`;
    }).join("")}</div>`;
  }
  /* next2 N10: der Hausplan als Hauptbild der Startseite. „Morgen“ zeigt weiter, was für den nächsten Tag schon feststeht. */
  _n2HHausplan(karte, tag, breit) {
    const D = this._pnStand(); if (tag || !D || !D.bereit) return "";
    if (D.stopp) return karte("plan", "Hausplan", `<div class="n2leer">Not-Aus ist an, seit ${this._pnUhr(D.stopp.t)} Uhr. Alles läuft nach deinen normalen Einstellungen. <button class="lnk" data-act="n2pngo">Ansehen</button></div>`);
    const S = this._pnS(), T = `<button class="on" data-act="n2htag" data-k="0">Heute</button><button data-act="n2htag" data-k="1">Morgen</button>`;
    if (!D.bloecke.length) return karte("plan", "Hausplan", `<div class="n2leer">${esc(D.satz)} <button class="lnk" data-act="n2pngo">Ansehen</button></div>`, `<span class="rt">${T}</span>`);
    const B = D.bilanz, spar = B.spar[1] >= 0.05;
    return karte("plan", "Hausplan · nächste 24 Stunden", `${breit ? this._pnBild(D, S.ohne) : this._pnListe({ ...D, bloecke: D.bloecke.slice(0, 6) })}
      <div class="pnhf"><span><b>${this._pnEur(B.mit)}</b> ${spar ? `statt ${this._pnEur(B.ohne)} ohne Plan` : "Strom heute"} · ${B.sonne} % Sonne</span><button class="lnk" data-act="n2pngo">Zum Plan ›</button></div>`,
      `<span class="rt">${breit ? `<button class="${S.ohne ? "" : "on"}" aria-pressed="${!S.ohne}" data-act="n2pnohne" data-k="0">Mit Plan</button><button class="${S.ohne ? "on" : ""}" aria-pressed="${!!S.ohne}" data-act="n2pnohne" data-k="1">Ohne Plan</button><i class="pntr" aria-hidden="true"></i>` : ""}${T}</span>`);
  }
  _n2HRaeume() {   /* next2 N9: aus der Raumliste, Auffälliges zuerst */
    const D = this._raStand(), adm = this._admin();
    if (!D) return `<div class="n2leer">Wird geladen …</div>`;
    if (!D.raeume.length) return `<div class="n2leer">Noch keine Räume. ${adm ? `<button class="lnk" data-act="n2raneu">Raum anlegen</button>` : ""}</div>`;
    const rang = (r) => (r.w.alarm ? 0 : (r.w.offen || []).length ? 1 : (r.w.note || 0) >= 3 ? 2 : r.w.t == null ? 4 : 3), F = this.constructor.RA_FARBE, frage = adm && (D.fragen || []).length;
    return [...D.raeume].sort((a, b) => rang(a) - rang(b)).slice(0, 6).map((r) => { const w = r.w, auf = (w.offen || []).length;
      return `<button class="n2rm" data-act="n2rago" data-k="${esc(r.id)}" style="--c:${w.alarm ? F.schlecht : auf ? F.info : w.heizt ? F.warnung : "var(--sw-leise)"}"><span aria-hidden="true">${this._gx(w.alarm ? "shield" : auf ? "windowOpen" : "thermostat", 26)}</span><b>${esc(r.name)}</b><span class="t">${w.t != null ? num(w.t, 1) + "°" : "–"}</span><small>${esc(this._raKurz(r) || "alles ruhig")}${w.soll != null && !auf && !w.alarm ? ` · Ziel ${num(w.soll, 0)}°` : ""}</small></button>`; }).join("")
      + `<button class="lnk n2rmalle" data-act="n2rago" data-k="">${frage ? `${frage} ${frage === 1 ? "Frage" : "Fragen"} zu deinen Räumen` : D.raeume.length > 6 ? `Alle ${D.raeume.length} Räume` : "Zu den Räumen"} ›</button>`;
  }
  _n2HLaeuft(P, list) {
    const jetzt = Date.now(), ev = ((P && P.ereignisse) || []).filter((e) => (/läuft$/.test(e.titel)) || (e.art === "laden" && e.ende && new Date(e.start).getTime() <= jetzt && jetzt <= new Date(e.ende).getTime()));
    if (!ev.length) return `<div class="n2leer">Gerade läuft nichts Besonderes.</div>`;
    const G = { laden: "car", geraet: "washer" };
    return ev.slice(0, 5).map((e) => `<button class="n2rm" ${list.some((x) => x.id === e.modul) ? `data-act="hzgo" data-k="${e.modul}"` : ""}><span aria-hidden="true">${this._gx(G[e.art] || "plug", 26)}</span><b>${esc(e.titel.replace(/ läuft$/, ""))}</b><span class="t"></span><small>${esc(e.art === "laden" ? "lädt" : e.text || "läuft")}</small></button>`).join("");
  }
  _n2HSchnell() {
    const Q = this._hzQaOn() ? this._hzQa() : [], adm = this._admin(), mehr = `<button data-act="n2suche">${this._gx("chat", 30)}<span>Befehl eingeben …</span></button>${adm ? `<button data-act="n2pfgo">${this._gx("house", 30)}<span>Haus-Profil</span></button><button data-act="edit">${this._gx("pencil", 30)}<span>Anpassen</span></button>` : ""}`;
    if (Q.length) return `<div class="n2qa">${Q.map((q, i) => `<button data-act="hzqa" data-k="${i}">${this._dsQaBild(q)}<span>${esc(this._hzQaName(q))}</span></button>`).join("")}${mehr}</div>`;
    let B = []; try { B = this._n2Befehle(); } catch (_) { B = []; }
    const pres = this._pres ? this._pres().mode : "home";
    const want = ["ev_voll", pres === "away" ? "da" : "weg", "ww_jetzt", "ev_sonne"];
    const T = { ev_voll: "Auto voll laden", weg: "Ich bin weg", da: "Ich bin da", ww_jetzt: "Warmwasser jetzt", ev_sonne: "Auto nur Sonne" };
    const tiles = want.map((id) => B.find((c) => c.id === id)).filter(Boolean).map((c) => `<button data-act="n2befehl" data-k="${esc(JSON.stringify({ id: c.id, p: {} }))}">${c.symbol}<span>${T[c.id] || esc(c.titel({}))}</span></button>`);
    return `<div class="n2qa">${tiles.join("")}${mehr}</div>`;
  }
  _n2HWoche() {
    const W = this._n2Lade("woche"), T = (W && W.tage) || [];
    if (W === undefined) return `<div class="n2leer">Wird geladen …</div>`;
    if (!T.length) return `<div class="n2leer">Noch keine Tageswerte – das Energiebuch zählt, sobald Solar, Netz und Akku unter Haus → Energiequellen eingerichtet sind.</div>`;
    const rows = T.slice(-7).map((t) => { const v = t.v || {}, quelle = (v.pv || 0) + (v.bat || 0), verbr = quelle + (v.net || 0); return { d: t.d, gen: v.gen || 0, aut: verbr > 0 ? quelle / verbr : 0 }; });
    const mx = Math.max(...rows.map((r) => r.gen), 0.1), heute = new Date().toISOString().slice(0, 10);
    const sum = rows.reduce((a, r) => a + r.gen, 0), aut = rows.length ? rows.reduce((a, r) => a + r.aut, 0) / rows.length : 0;
    return `<div class="n2wo">${rows.map((r) => `<div class="${r.d === heute ? "h" : ""}" title="${num(r.gen, 1)} kWh · Autarkie ${Math.round(r.aut * 100)} %"><i style="height:${Math.max(3, Math.round(r.gen / mx * 84))}px"></i><span>${new Date(r.d + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short" }).slice(0, 2)}</span></div>`).join("")}</div>
      <div class="n2wf"><span>Solar <b>${num(sum, 1)} kWh</b></span><span>Autarkie <b>${Math.round(aut * 100)} %</b></span></div>`;
  }
  /* nach dem Zeichnen: Daten in den Tagesplan-Baustein (Eigenschaften gehen nicht über HTML-Text) */
  _n2HNach() {
    if (this._n2EnNach) this._n2EnNach();   /* N4.1 Energie */
    if (this._n2GsNach) this._n2GsNach();   /* N4.2 Gerätestrom */
    const tp = this.shadowRoot && this.shadowRoot.querySelector("#main sw-tagesplan");
    if (!tp || !this._n2TP) return;
    tp.ereignisse = this._n2TP.ev; tp.module = this._n2TP.module; tp.tag = this._n2TP.tag;
  }
  _n2HAct(a, b) {
    if (a === "n2htag") { this._n2HTag = +b.dataset.k || 0; this._render(); return true; }
    if (a === "n2hreset") { try { swLS.removeItem("sw_n2_heute"); } catch (_) { /* egal */ } this._render(); return true; }
    if (a === "n2hk") {
      const [id, w] = String(b.dataset.k || "").split(":"), K = this._n2HK(), s = K.l.includes(id) ? "l" : "r", L = K[s], i = L.indexOf(id);
      if (w === "auf" && i > 0) [L[i - 1], L[i]] = [L[i], L[i - 1]];
      else if (w === "ab" && i < L.length - 1) [L[i + 1], L[i]] = [L[i], L[i + 1]];
      else if (w === "seite") { L.splice(i, 1); K[s === "l" ? "r" : "l"].push(id); }
      else if (w === "aus") K.aus = K.aus.includes(id) ? K.aus.filter((x) => x !== id) : [...K.aus, id];
      this._n2HKSetze(K); return true;
    }
    return false;
  }
