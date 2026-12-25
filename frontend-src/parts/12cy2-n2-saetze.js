  /* ================= next2 N8: Einstellen in Sätzen =================
     Der Knopf „Einstellungen“ einer Modulseite öffnet ein Blatt mit Sätzen statt Feldern: Vorlage, Sätze, Räume, Folgen,
     Verlauf. Alles rechnet das Backend (kern/saetze.py): Hier liegt nur der Entwurf {Pfad: Wert}; jede Änderung holt das Blatt neu,
     gespeichert wird erst mit „Speichern“. „Alle Felder“ öffnet die bisherigen Einstellungen; fehlt der Dienst, öffnen sie sich direkt. */
  static N2SA = ["ww", "ev", "wx", "en", "gs", "sf", "dt", "sp", "mu", "ef", "abrechnung", "rb", "rbh"];
  static N2SA_F = {   /* Fühler je Aufgabe: Einheit und Name; Leistung, Netz, Akku stehen schon in N2_SV */
    speicher: { t: "Oben im Speicher", unit: /°C/, name: /speicher|warmwasser|boiler|\bww\b|ww_|puffer|oben|tank/i, not: /vorlauf|rücklauf|ruecklauf|außen|aussen|raum|zimmer/i, v: 1 },
    preis: { t: "Strompreis", unit: /ct|€|EUR/i, name: /preis|price|tarif|strom|energy_cost|nordpool|epex|tibber/i, not: /gas|wasser|einspeis/i },
    energie: { t: "Energiezähler", unit: /^[kM]?Wh$/, name: /solar|pv|ertrag|erzeug|yield|prognose|forecast/i, not: /netz|bezug|verbrauch/i },
  };
  _n2SaAuf(modul, el) {
    if (!modul || !this.constructor.N2SA.includes(modul) || !this._admin() || !customElements.get("sw-blatt")) return false;
    if (modul.startsWith("rb") && !(this._rbD && this._rbD.laeden.length)) return false;   /* erst auswählen */
    this._n2Sa = { modul, act: el.dataset.n2act, el: { ...el.dataset }, w: {}, b: null, start: {}, nr: 0 };
    this._n2SaHole(); return true;
  }
  _n2SaAlle() { const S = this._n2Sa; if (!S) return; this._n2SaZu(); const b = document.createElement("button"); Object.assign(b.dataset, S.el); this._act(S.act, b); }
  _n2SaHole() {
    const S = this._n2Sa; if (!S) return; const nr = ++S.nr;
    this._hass.callWS({ type: "fenster_heizung/saetze_get", modul: S.modul, werte: S.w }).then((b) => {
      if (this._n2Sa !== S || nr !== S.nr) return;
      if (!S.b) b.saetze.forEach((s) => s.teile.forEach((t) => { if (t.p) S.start[t.p] = t.v; }));
      S.b = b; S.fehler = ""; this._n2SaNeu();
    }).catch((x) => { if (this._n2Sa !== S) return; if (!S.b && S.eb) { S.leer = true; this._n2SaNeu(); return; } if (!S.b) { this._n2SaAlle(); return; } S.fehler = (x && x.message) || "Keine Verbindung"; this._n2SaNeu(); });
  }
  _n2SaBlatt() {
    const r = this.shadowRoot; let b = r.querySelector("sw-blatt.n2sab");
    if (!b) {
      b = document.createElement("sw-blatt"); b.className = "n2sab n2peb"; b.breite = 560; r.append(b);
      b.addEventListener("sw-schliessen", () => { this._n2Sa = null; });
      b.addEventListener("change", (e) => { const i = e.target; if (!i.dataset || !i.dataset.sap) return; if (i.type === "time") { if (i.value) this._n2SaSetze({ [i.dataset.sap]: i.value }); } else if (i.value !== "" && isFinite(+i.value)) this._n2SaSetze({ [i.dataset.sap]: +i.value }); });
      b.addEventListener("input", (e) => { if (e.target.dataset && e.target.dataset.saq != null) { this._n2Sa.q = e.target.value; const l = b.querySelector(".n2safl"); if (l) l.innerHTML = this._n2SaFListe(); } });
    }
    return b;
  }
  _n2SaZu() { const b = this.shadowRoot.querySelector("sw-blatt.n2sab"); this._n2Sa = null; if (b) b.offen = false; }
  /* Entwurf ändern: Eine ganze Liste ersetzt die einzelnen Werte darin */
  _n2SaSetze(W) {
    const S = this._n2Sa; if (!S) return;
    Object.entries(W).forEach(([p, v]) => { if (Array.isArray(v)) Object.keys(S.w).forEach((k) => { if (k.startsWith(p + ".")) delete S.w[k]; }); S.w[p] = v; });
    Object.keys(S.w).forEach((p) => { if (p in S.start && JSON.stringify(S.start[p]) === JSON.stringify(S.w[p]) && !Object.keys(S.w).some((k) => k !== p && p.startsWith(k + "."))) delete S.w[p]; });
    this._n2SaHole();
  }
  _n2SaFeld(p) { const S = this._n2Sa; for (const s of (S.b && S.b.saetze) || []) for (const t of s.teile) if (t.p === p) return t; return null; }
  _n2SaTeil(t, i) {
    if (typeof t === "string") return this._n2PeTxt(t);
    if (t.tat) { const weg = /entfernen/.test(t.tat), neu = /dazu/.test(t.tat); return `<button class="n2satat" data-act="n2sat" data-k="${esc(JSON.stringify(t.werte))}" ${weg || neu ? `aria-label="${esc(t.tat)}" title="${esc(t.tat)}"` : ""}>${weg ? "✕" : neu ? "+" : esc(t.tat)}</button>`; }
    const S = this._n2Sa, tx = t.art === "fuehler" ? (t.v ? this._wzName(t.v) : "noch nicht gewählt") : t.t;
    return `<button class="n2sau${t.neu ? " neu" : ""}${S.feld === t.p ? " auf" : ""}" data-act="n2saf" data-k="${esc(t.p)}" aria-expanded="${S.feld === t.p}">${esc(tx)}</button>`;
  }
  /* Eingabe unter dem Satz – genau für das angetippte Feld */
  _n2SaEingabe(t) {
    const p = esc(t.p);
    if (t.art === "zeit") return `<div class="n2sae"><input type="time" step="300" value="${esc(String(t.v).padStart(5, "0"))}" data-sap="${p}" aria-label="Uhrzeit"></div>`;
    if (t.art === "wahl") return `<div class="n2sae w" role="radiogroup">${t.opt.map(([v, x]) => `<button role="radio" aria-checked="${v === t.v}" class="${v === t.v ? "on" : ""}" data-act="n2saw" data-k="${esc(JSON.stringify([t.p, v]))}">${esc(x)}</button>`).join("")}</div>`;
    if (t.art === "zahl") { const v = +t.v || 0, st = t.step || 1, r = (x) => Math.round(Math.min(t.max, Math.max(t.min, x)) * 100) / 100;
      return `<div class="n2sae z"><button data-act="n2saw" data-k="${esc(JSON.stringify([t.p, r(v - st)]))}" aria-label="weniger" ${v <= t.min ? "disabled" : ""}>−</button><label><input type="number" inputmode="decimal" min="${t.min}" max="${t.max}" step="${st}" value="${v}" data-sap="${p}" aria-label="Wert"><span>${esc(t.einheit || "")}</span></label><button data-act="n2saw" data-k="${esc(JSON.stringify([t.p, r(v + st)]))}" aria-label="mehr" ${v >= t.max ? "disabled" : ""}>+</button></div>`; }
    return "";
  }
  /* Modul 6: die Fahrten von morgen */
  _n2SaMorgen(F) {
    const G = F.morgen, u = (t) => this._rbUhr(t), licht = (g) => (g.ziel ? (F.dunkel ? `, dunkel ab ${u(F.dunkel)}` : "") : F.hell ? `, hell ab ${u(F.hell)}` : "");
    return `<h4>So sieht morgen aus${F.feiertag ? ` (${esc(F.feiertag)})` : ""}</h4><div class="n2peg">${G.map((g) => `<div class="raz"><i aria-hidden="true">${this._gx(g.ziel ? "moon" : "sun", 26) || ic(g.ziel ? "moon" : "sun", 24)}</i><span><b>${u(g.t)} Uhr</b><small>${esc(this._rbGr(g))}${["frueh", "spaet"].includes(g.grund) ? licht(g) : ""}</small></span></div>`).join("") || `<div class="n2leer">Es fährt nichts von selbst.</div>`}</div>${F.ohne.length ? `<div class="n2peh"><b aria-hidden="true">i</b><span>${esc(F.ohne.join(", "))}: Ohne eigenen Kontakt schließt eine Tür nicht von selbst.</span></div>` : ""}`;
  }
  /* Modul 6: Rückblick auf gestern. War es nicht heiß genug, zum Vergleich ein klarer Sommertag */
  _n2SaRueck(R) {
    const u = (t) => this._rbUhr(t), S = this.constructor.RB_SEITE, li = (G, t) => G.map((g) => `<div class="raz"><i aria-hidden="true">${this._gx("sun", 26) || ""}</i><span><b>${S[g.seite] ? S[g.seite][0] : "Rollladen"} ${u(g.von)} bis ${u(g.bis)}</b><small>${t}${esc(g.namen.length > 3 ? `${g.namen.length} Rollläden` : g.namen.join(", "))} zu ${R.zu}\u00a0%</small></span></div>`).join("");
    const g = R.gestern.length ? li(R.gestern, R.hoch != null ? `${num(R.hoch, 0)} °C, ` : "") : `<div class="raz"><i aria-hidden="true">${this._gx("weather", 26) || ""}</i><span><b>${R.da ? "Keine Fahrt" : "Noch keine Werte"}</b><small>${R.da ? (R.hoch != null ? `Gestern waren es höchstens ${num(R.hoch, 0)} °C` : "Für gestern fehlt die Temperatur") : "Gemerkt wird ab heute"}</small></span></div>`;
    return `<h4>So wäre gestern gelaufen</h4><div class="n2peg">${g}</div>${!R.gestern.length && R.sommer.length ? `<h4>So liefe ein heißer Tag im Juli ohne Wolken</h4><div class="n2peg">${li(R.sommer, "")}</div>` : ""}`;
  }
  _n2SaKurve(F) {
    if (F && F.rueck) return this._n2SaRueck(F.rueck);
    if (F && F.morgen) return this._n2SaMorgen(F);
    if (!F || !F.neu || !F.neu.length) return F && F.text ? `<div class="n2peh"><b aria-hidden="true">i</b><span>${this._n2PeTxt(F.text)}</span></div>` : "";
    const alle = [...F.alt, ...F.neu].map((x) => x[1]), lo = Math.min(...alle) - 1, hi = Math.max(...alle) + 1, Y = (t) => 74 - (t - lo) / Math.max(1, hi - lo) * 62, X = (m) => m / 1440 * 480;
    const pfad = (S) => { let d = ""; S.forEach(([m, t], i) => { d += `${i ? "H" + X(m).toFixed(1) + "V" : "M0 "}${Y(t).toFixed(1)}`; }); return d + "H480"; }, anders = JSON.stringify(F.alt) !== JSON.stringify(F.neu);
    return `<h4>So sieht der Tag damit aus</h4><div class="n2peg n2sak"><svg viewBox="0 0 480 94" role="img" aria-label="Soll-Temperatur über den Tag"><path d="${pfad(F.neu)}V78H0Z" class="f"/>${anders && F.alt.length ? `<path d="${pfad(F.alt)}" class="a"/>` : ""}<path d="${pfad(F.neu)}" class="n"/><g>${[0, 6, 12, 18, 24].map((h) => `<text x="${Math.min(466, h * 20)}" y="92">${h}</text>`).join("")}</g></svg>${anders && F.alt.length ? `<div class="n2sal"><span><i></i>neu</span><span><i class="a"></i>bisher</span></div>` : ""}${F.text ? `<p>${this._n2PeTxt(F.text)}</p>` : ""}</div>`;
  }
  _n2SaNeu() {
    const S = this._n2Sa, B = S && S.b; if (S && S.eb) { if (this._modal && this._modal.type === "fh") this._renderModal(); return; } if (!B) return;   /* Modul 1 zeichnet die Sätze in seinem Blatt */
    const bl = this._n2SaBlatt(); let titel = B.titel, h, fuss;
    if (S.fuehler) { const t = this._n2SaFeld(S.fuehler), rolle = this._n2SaRolle(t); titel = rolle.t; h = `<button class="lnk n2pez0" data-act="n2safz">‹ Zurück zu den Sätzen</button><div class="n2safl">${this._n2SaFListe()}</div>`; fuss = ""; }
    else {
      const satz = (s) => { const auf = s.teile.find((t) => t.p && t.p === S.feld && t.art !== "fuehler"); return `<p>${s.kopf ? `<small>${esc(s.kopf)}</small>` : ""}${s.teile.map((t) => this._n2SaTeil(t)).join("")}</p>${auf ? this._n2SaEingabe(auf) : ""}`; };
      const vl = B.vorlagen.length ? `<div class="n2sav" role="group" aria-label="Vorlagen">${B.vorlagen.map((v) => `<button class="${v.an ? "on" : ""}" aria-pressed="${v.an}" data-act="n2sat" data-k="${esc(JSON.stringify(v.werte))}">${this._gx(v.symbol, 30) || ""}<b>${esc(v.name)}</b><small>${esc(v.unter)}</small></button>`).join("")}</div>` : "";
      const rm = B.raeume ? `<h4>Gilt für</h4><div class="n2peg">${B.raeume.map((r) => `<button class="n2sar" role="checkbox" aria-checked="${r.an}" data-act="n2sar" data-k="${esc(r.id)}"><i aria-hidden="true">${r.an ? "✓" : ""}</i><span><b>${esc(r.name)}</b><small>${this._n2PeTxt(r.unter)}</small></span></button>`).join("") || `<div class="n2leer">Noch keine Räume.</div>`}</div>` : "";
      const feh = [...B.fehler, S.fehler].filter(Boolean).map((x) => `<div class="n2peh rot" role="alert"><b aria-hidden="true">i</b><span>${esc(x)}</span></div>`).join("");
      const hin = (B.hinweise || []).map((x) => `<div class="n2peh warn" role="status"><b aria-hidden="true">!</b><span>${this._n2PeTxt(x.text)}<button class="n2pek" data-act="n2sat" data-k="${esc(JSON.stringify(x.werte))}">${esc(x.tat)}</button></span></div>`).join("");
      const z = B.zuletzt, zl = z && !B.geaendert ? `<h4>Zuletzt geändert</h4><div class="n2peg"><div class="n2per o"><span><b>${this._n2PeTxt(z.text || "Einstellungen")}</b><small>${esc(z.wer)}, ${new Date(z.t * 1000).toLocaleString("de-DE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</small></span><button class="lnk" data-act="n2sax" data-k="${z.id}">Rückgängig</button></div></div>` : "";
      h = `${vl}<div class="n2sat">${B.saetze.map(satz).join("")}</div>${feh}${hin}${rm}${this._n2SaKurve(B.folgen)}${zl}`;
      const n = B.anzahl, knopf = S.busy ? "Einen Moment …" : S.modul === "fh" && n ? `${n} ${n === 1 ? "Raum" : "Räume"} ändern` : "Speichern";
      fuss = `<button class="lnk" data-act="n2saa">Alle Felder ›</button>${B.geaendert ? `<button class="n2pek" data-act="n2sav0">Verwerfen</button>` : ""}<button class="n2pek h" data-act="n2sas" ${B.geaendert && !B.fehler.length && !S.busy ? "" : "disabled"}>${knopf}</button>`;
    }
    bl.titel = titel; const html = h + (fuss ? `<div slot="fuss" class="n2pef n2saf">${fuss}</div>` : ""); if (bl._html !== html) { bl.innerHTML = html; bl._html = html; }
    if (!bl.offen) bl.offen = true;
  }
  /* ---- Fühler wählen: höchstens drei Vorschläge mit Prüfung, dahinter alle passenden */
  _n2SaRolle(t) { return this.constructor.N2SA_F[t.rolle] || this.constructor.N2_SV[t.rolle] || { t: "Fühler", unit: /./, name: /./, not: /^$/ }; }
  _n2SaKand() {
    const S = this._n2Sa, t = this._n2SaFeld(S.fuehler), R = this._n2SaRolle(t), st = this._hass.states;
    return Object.keys(st).filter((e) => t.domains.includes(e.split(".")[0]) && R.unit.test((st[e].attributes || {}).unit_of_measurement || "")).map((e) => { const n = `${this._wzName(e)} ${e}`, nm = R.name.test(n), no = R.not.test(n); return { e, nm, no, p: (nm ? 2 : 0) - (no ? 3 : 0) + (e === t.v ? 9 : 0) }; }).sort((a, b) => b.p - a.p || this._wzName(a.e).localeCompare(this._wzName(b.e), "de"));
  }
  _n2SaVerlauf(ids) {
    const H = this._n2SaH || (this._n2SaH = {}), neu = ids.filter((e) => !(e in H)); if (!neu.length) return; neu.forEach((e) => { H[e] = null; });
    this._hass.callWS({ type: "history/history_during_period", start_time: new Date(Date.now() - 864e5).toISOString(), entity_ids: neu, minimal_response: true, no_attributes: true, significant_changes_only: false })
      .then((r) => { neu.forEach((e) => { H[e] = ((r || {})[e] || []).map((x) => [(x.lu || x.lc || 0) * 1000, parseFloat(x.s)]).filter((x) => isFinite(x[1])); }); if (this._n2Sa && this._n2Sa.fuehler) { const l = this.shadowRoot.querySelector("sw-blatt.n2sab .n2safl"); if (l) l.innerHTML = this._n2SaFListe(); } }).catch(() => { /* ohne Verlauf */ });
  }
  /* Schwankt der Wert zu schnell für einen Speicher? Zählt Richtungswechsel von mehr als 5 Grad in 24 Stunden */
  _n2SaSchnell(V) { if (!V || V.length < 6) return null; let n = 0, ext = V[0][1], dir = 0; V.forEach(([, v]) => { if (dir >= 0 && v < ext - 5) { n += dir ? 1 : 0; dir = -1; ext = v; } else if (dir <= 0 && v > ext + 5) { n += dir ? 1 : 0; dir = 1; ext = v; } else if ((dir >= 0 && v > ext) || (dir < 0 && v < ext)) ext = v; }); return n > 8; }
  _n2SaFListe() {
    const S = this._n2Sa, t = this._n2SaFeld(S.fuehler), R = this._n2SaRolle(t), K = this._n2SaKand(), st = this._hass.states, q = (S.q || "").toLowerCase(), H = this._n2SaH || {};
    const top = S.alle ? [] : K.slice(0, 3); if (top.length) this._n2SaVerlauf(top.map((x) => x.e));
    const wert = (e) => { const s = st[e]; return s ? `${isFinite(parseFloat(s.state)) ? num(parseFloat(s.state), 1) : esc(s.state)} ${esc((s.attributes || {}).unit_of_measurement || "")}` : "–"; };
    const ch = (ok, x) => `<span class="${ok ? "ja" : "no"}">${ok ? "✓" : "!"} ${x}</span>`;
    const karte = (x) => { const V = H[x.e], sch = R.v ? this._n2SaSchnell(V) : null, al = st[x.e] ? (Date.now() - new Date(st[x.e].last_updated || 0).getTime()) / 36e5 : 99;
      return `<button class="n2sakf${x.e === t.v ? " on" : ""}" data-act="n2saw" data-k="${esc(JSON.stringify([t.p, x.e]))}"><span class="o"><b>${esc(this._wzName(x.e))}</b><b>${wert(x.e)}</b></span><small>${esc(x.e)}</small>${V && V.length > 2 ? `<span class="v" aria-hidden="true">${this._hzSpark(V.filter((_, i) => i % Math.ceil(V.length / 80) === 0).map((y) => y[1]), 300, 34)}</span>` : ""}<span class="c">${ch(x.nm && !x.no, x.nm && !x.no ? "Name passt" : "Name klingt anders")}${ch(true, "Einheit passt")}${sch == null ? "" : ch(!sch, sch ? "schwankt zu schnell" : "Verlauf wie ein Speicher")}${al > 24 ? ch(false, "seit über einem Tag kein neuer Wert") : ""}</span></button>`; };
    if (!K.length) return `<div class="n2leer">Kein passender Fühler gefunden. Gesucht wird nach der richtigen Einheit.</div>`;
    if (!S.alle) return `${top.map(karte).join("")}<div class="n2saaf">${t.v ? `<button class="lnk" data-act="n2saw" data-k="${esc(JSON.stringify([t.p, ""]))}">Keinen verwenden</button>` : "<span></span>"}${K.length > 3 ? `<button class="lnk" data-act="n2safa">Alle ${K.length} anzeigen ›</button>` : ""}</div>`;
    const F = K.filter((x) => !q || `${this._wzName(x.e)} ${x.e}`.toLowerCase().includes(q)).slice(0, 60);
    return `<div class="n2peg">${F.map((x) => `<button class="n2sar${x.e === t.v ? " on" : ""}" data-act="n2saw" data-k="${esc(JSON.stringify([t.p, x.e]))}"><i aria-hidden="true">${x.e === t.v ? "✓" : ""}</i><span><b>${esc(this._wzName(x.e))}</b><small>${esc(x.e)}</small></span><em>${wert(x.e)}</em></button>`).join("") || `<div class="n2leer">Nichts gefunden.</div>`}</div>`;
  }
  _n2SaMeldung(text, zurueck) { const rm = globalThis.swNext2 && globalThis.swNext2.rueckmeldung; if (rm) rm(text, { art: "gut", dauer: zurueck ? 7000 : 4000, rueckgaengig: zurueck }, this.shadowRoot); else this._toast(text); }
  /* Nach dem Speichern den Stand des Moduls neu holen */
  _n2SaFrisch(m) {
    const L = { ev: "_wbLoad", wx: "_wxsLoad", dt: "_tfLoad", sp: "_spLoad", sf: "_sfxLoad", mu: "_muLoad", ef: "_efxLoad", abrechnung: "_fmLade" };
    try { this._mdT = null; if (this._load) this._load(); if (L[m] && this[L[m]]) this[L[m]](true); } catch (_) { /* die nächste Abfrage holt es */ }
    setTimeout(() => this._render(), 400);
  }
  _n2SaZurueck(nr) { return this._hass.callWS({ type: "fenster_heizung/saetze_zurueck", nr }).then((r) => this._n2SaMeldung(r.text)).catch((x) => this._n2SaMeldung((x && x.message) || "Rückgängig ging nicht")); }
  _n2SaAct(a, k) {
    const S = this._n2Sa; if (!S) return true;
    if (a === "n2saa") { this._n2SaAlle(); return true; }
    if (a === "n2saf") { const t = this._n2SaFeld(k); if (t && t.art === "fuehler") { S.fuehler = k; S.alle = false; S.q = ""; } else S.feld = S.feld === k ? null : k; this._n2SaNeu(); return true; }
    if (a === "n2safz") { S.fuehler = null; this._n2SaNeu(); return true; }
    if (a === "n2safa") { S.alle = true; this._n2SaNeu(); const b = this._n2SaBlatt(), l = b.querySelector(".n2safl"); if (l && !b.querySelector("[data-saq]")) l.insertAdjacentHTML("beforebegin", `<input class="n2saq" type="search" data-saq placeholder="Name suchen …" aria-label="Fühler suchen">`); return true; }
    if (a === "n2saw") { const [p, v] = JSON.parse(k), t = this._n2SaFeld(p); if (t && t.art !== "zahl") S.feld = null; S.fuehler = null; this._n2SaSetze({ [p]: v }); return true; }
    if (a === "n2sat") { S.feld = null; this._n2SaSetze(JSON.parse(k)); return true; }
    if (a === "n2sar") { const an = S.b.raeume.filter((r) => r.an).map((r) => r.id); this._n2SaSetze({ wahl: an.includes(k) ? an.filter((x) => x !== k) : [...an, k] }); return true; }
    if (a === "n2sav0") { S.w = {}; S.feld = null; this._n2SaHole(); return true; }
    if (a === "n2sax") { this._n2SaZurueck(+k).then(() => { this._n2SaFrisch(S.modul); S.b = null; S.start = {}; S.w = {}; this._n2SaHole(); }); return true; }
    if (a === "n2sas") {
      if (S.busy) return true; S.busy = true; this._n2SaNeu();
      const basis = {}; Object.keys(S.w).forEach((p) => { if (p in S.start) basis[p] = S.start[p]; });
      this._hass.callWS({ type: "fenster_heizung/saetze_set", modul: S.modul, werte: S.w, basis }).then((r) => {
        this._n2SaZu(); this._n2SaFrisch(S.modul);
        this._n2SaMeldung("Gespeichert", r.id ? () => this._n2SaZurueck(r.id).then(() => this._n2SaFrisch(S.modul)) : undefined);
      }).catch((x) => { S.busy = false; S.fehler = (x && x.message) || "Das hat nicht geklappt."; this._n2SaNeu(); });
      return true;
    }
    return false;
  }
