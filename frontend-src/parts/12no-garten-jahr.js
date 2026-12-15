  /* ================= Modul 10 · Fruchtfolge, Erntetagebuch und Erinnerungen (Build 45) ================= */
  _gaJSave(patch, msg, after) {
    const G = (this._g2 || {}).garten; if (!G || this._gaJBusy) return;
    this._gaJBusy = true; this._render();
    this._hass.callWS({ type: "fenster_heizung/garten2_set", garten: { ...G, ...patch } })
      .then((r) => { this._g2 = { ...(this._g2 || {}), garten: r.garten }; this._gaPp = null; this._toast(msg); if (after) after(); })
      .catch((e) => this._toast((e && e.message) || "Speichern fehlgeschlagen"))
      .finally(() => { this._gaJBusy = false; this._render(); });
  }
  /* Hinweise zur Fruchtfolge für ein Beet des Pflanzplans (vom Server gerechnet) */
  _gaFfBlock(b, adm) {
    const hint = (b.fruchtfolge || []).map((h) => `<div class="gamk ${h.art === "ok" ? "ok" : h.art === "wn" ? "wn" : "bad"}"><i>${h.art === "ok" ? "✓" : "!"}</i><span>${esc(h.text)}</span></div>`).join("");
    const hist = (b.historie || []).map((h) => `<span class="gaffj"><b>${h.jahr}:</b> ${h.pflanzen.length ? esc(h.pflanzen.map((k) => (this._gaPKat()[k] || { name: k }).name).join(", ")) : "nichts"}${adm ? ` <span role="button" tabindex="0" data-act="gaxffdel" data-e="${esc(b.id)}" data-j="${h.jahr}" aria-label="Jahr ${h.jahr} löschen">×</span>` : ""}</span>`).join("");
    if (!hint && !hist) return "";
    return `<div class="gamkw"><b class="sm">Fruchtfolge</b>${hint}${hist ? `<div class="gaffh mut sm">Frühere Jahre: ${hist}</div>` : ""}</div>`;
  }
  /* Jahr abschließen: merkt sich, was dieses Jahr auf jedem Beet steht */
  _gaFfAbschluss() {
    const G = (this._g2 || {}).garten; if (!G) return;
    const jahr = new Date().getFullYear();
    const el = (G.elemente || []).map((e) => {
      const keys = []; (e.pflanzen || []).forEach((x) => { if (keys.indexOf(x.pflanze) < 0) keys.push(x.pflanze); });
      if (!keys.length) return e;
      const h = (e.historie || []).filter((x) => x.jahr !== jahr).concat([{ jahr, pflanzen: keys }]).sort((a, b) => b.jahr - a.jahr).slice(0, 10);
      return { ...e, historie: h };
    });
    this._gaJSave({ elemente: el }, `Jahr ${jahr} gemerkt`);
  }
  _gaFfDel(eid, jahr) {
    const G = (this._g2 || {}).garten; if (!G) return;
    const el = (G.elemente || []).map((e) => (e.id === eid ? { ...e, historie: (e.historie || []).filter((x) => x.jahr !== +jahr) } : e));
    this._gaJSave({ elemente: el }, "Jahr gelöscht");
  }
  /* ---------- Erntetagebuch ---------- */
  _gaErnte() {
    if (!this._g2 && !this._g2Busy) this._gaKLoad();
    const raw = this._g2 || {}, G = raw.garten;
    if (!G) return `<div class="card"><h2>${ic("drop", 18)}Erntetagebuch</h2><div class="mut">Lade …</div></div>`;
    const adm = this._admin(), kat = this._gaPKat(), de = (v) => (+v || 0).toLocaleString("de-DE", { maximumFractionDigits: 2 });
    const F = this._gaEF || (this._gaEF = { datum: new Date().toISOString().slice(0, 10), pflanze: "", element: "", menge: "", einheit: "kg", notiz: "" });
    const L = (G.ernte || []).slice().sort((a, b) => (a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0));
    const beete = (G.elemente || []).filter((e) => (e.pflanzen || []).length);
    const auf = new Set(); beete.forEach((e) => e.pflanzen.forEach((x) => auf.add(x.pflanze)));
    const alle = this._gaPAlle().slice().sort((a, b) => (auf.has(b.key) ? 1 : 0) - (auf.has(a.key) ? 1 : 0) || a.name.localeCompare(b.name, "de"));
    const bn = (e) => e.name || e.typ;
    const form = adm ? `<div class="gapform"><b>Ernte eintragen</b>
      <div class="gakgrid"><label>Datum<input data-f="gaxet" data-k="datum" type="date" value="${esc(F.datum)}"></label>
      <label>Pflanze<select data-f="gaxet" data-k="pflanze"><option value="">wählen …</option>${alle.map((p) => `<option value="${esc(p.key)}"${F.pflanze === p.key ? " selected" : ""}>${esc(p.name)}${auf.has(p.key) ? " ·" : ""}</option>`).join("")}</select></label>
      <label>Beet<select data-f="gaxet" data-k="element"><option value="">ohne Beet</option>${beete.map((e) => `<option value="${esc(e.id)}"${F.element === e.id ? " selected" : ""}>${esc(bn(e))}</option>`).join("")}</select></label>
      <label>Menge<span class="gaepm"><input data-f="gaxet" data-k="menge" type="number" inputmode="decimal" min="0.01" step="0.1" value="${esc(F.menge)}"><select data-f="gaxet" data-k="einheit"><option value="kg"${F.einheit === "kg" ? " selected" : ""}>kg</option><option value="stk"${F.einheit === "stk" ? " selected" : ""}>Stück</option></select></span></label></div>
      <label>Notiz<input data-f="gaxet" data-k="notiz" maxlength="200" value="${esc(F.notiz)}" placeholder="zum Beispiel erste Ernte"></label>
      <div class="gabtns"><button class="btn2 pri" data-act="gaxetadd"${this._gaJBusy ? " disabled" : ""}>Eintragen</button></div></div>` : "";
    const jahre = {};
    L.forEach((r) => { const j = r.datum.slice(0, 4); const o = jahre[j] || (jahre[j] = {}); const k = r.pflanze + "|" + r.einheit; o[k] = (o[k] || 0) + r.menge; });
    const sum = Object.keys(jahre).sort().reverse().map((j) => `<div class="gaetj"><b>${j}</b>${Object.keys(jahre[j]).sort().map((k) => { const [pk, eh] = k.split("|"); return `<span class="gaetc">${esc((kat[pk] || { name: pk }).name)} ${de(jahre[j][k])} ${eh === "kg" ? "kg" : "Stück"}</span>`; }).join("")}</div>`).join("");
    const rows = L.slice(0, 60).map((r) => { const e = (G.elemente || []).find((x) => x.id === r.element); return `<div class="gaeti"><span class="mut sm">${esc(r.datum.slice(8, 10) + "." + r.datum.slice(5, 7) + "." + r.datum.slice(0, 4))}</span><span><b>${esc((kat[r.pflanze] || { name: r.pflanze }).name)}</b> ${de(r.menge)} ${r.einheit === "kg" ? "kg" : "Stück"}${e ? ` <span class="mut sm">· ${esc(bn(e))}</span>` : ""}${r.notiz ? `<br><span class="mut sm">${esc(r.notiz)}</span>` : ""}</span>${adm ? `<span role="button" tabindex="0" data-act="gaxetdel" data-i="${esc(r.id)}" aria-label="Eintrag löschen">×</span>` : ""}</div>`; }).join("");
    return `<div class="card gazform"><h2>${ic("drop", 18)}Erntetagebuch</h2>${form}${sum ? `<div class="gaetw"><b class="sm">Ernte je Jahr</b>${sum}</div>` : ""}
      ${rows ? `<div class="gaetl">${rows}${L.length > 60 ? `<div class="mut sm">Die neuesten 60 von ${L.length} Einträgen.</div>` : ""}</div>` : `<div class="mut sm" style="margin-top:8px">Noch keine Ernte eingetragen.</div>`}</div>`;
  }
  _gaEtChange(t) {
    if (t.dataset.f !== "gaxet" || !this._gaEF) return false;
    this._gaEF[t.dataset.k] = t.value;
    return true;
  }
  _gaEtAct(a, b) {
    if (!this._admin()) return;
    const G = (this._g2 || {}).garten; if (!G) return;
    if (a === "gaxetdel") { this._gaJSave({ ernte: (G.ernte || []).filter((r) => r.id !== b.dataset.i) }, "Eintrag gelöscht"); return; }
    if (a === "gaxetadd") {
      const F = this._gaEF || {}, m = parseFloat(String(F.menge).replace(",", "."));
      if (!F.pflanze) { this._toast("Bitte eine Pflanze wählen"); return; }
      if (!(m > 0)) { this._toast("Bitte eine Menge eintragen"); return; }
      if (!F.datum) { this._toast("Bitte ein Datum wählen"); return; }
      const id = "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      const neu = { id, datum: F.datum, pflanze: F.pflanze, element: F.element || "", menge: m, einheit: F.einheit || "kg", notiz: (F.notiz || "").trim() };
      this._gaJSave({ ernte: (G.ernte || []).concat([neu]) }, "Ernte eingetragen", () => { this._gaEF = { ...F, menge: "", notiz: "" }; });
    }
  }
  /* ---------- Erinnerungen: was jetzt und im nächsten Monat ansteht ---------- */
  _gaErinn() {
    if (!this._g2 && !this._g2Busy) this._gaKLoad();
    const G = (this._g2 || {}).garten;
    if (!G) return `<div class="card"><h2>${ic("drop", 18)}Erinnerungen</h2><div class="mut">Lade …</div></div>`;
    const kat = this._gaPKat(), now = new Date(), m0 = now.getMonth() + 1, m1 = (m0 % 12) + 1;
    const MON = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
    const im = (sp, m) => !!sp && (sp[0] <= sp[1] ? m >= sp[0] && m <= sp[1] : m >= sp[0] || m <= sp[1]);
    const ART = [["aussaat", "Jetzt aussäen"], ["pflanzung", "Jetzt pflanzen"], ["ernte", "Jetzt ernten"]];
    const zeilen = (m, nur_neu) => {
      const out = [];
      ART.forEach(([k, txt]) => {
        const je = {};
        (G.elemente || []).forEach((e) => (e.pflanzen || []).forEach((x) => {
          const p = kat[x.pflanze]; if (!p || !im(p[k], m)) return;
          if (nur_neu && im(p[k], m0)) return;             // nächster Monat: nur was neu beginnt
          (je[p.key] = je[p.key] || { p, beete: [] }).beete.push(e.name || e.typ);
        }));
        Object.keys(je).sort((a, b) => je[a].p.name.localeCompare(je[b].p.name, "de")).forEach((key) => {
          const o = je[key], beete = o.beete.filter((v, i, a) => a.indexOf(v) === i);
          out.push(`<div class="gaer"><i>${k === "ernte" ? "🧺" : k === "pflanzung" ? "🌱" : "✿"}</i><span><b>${nur_neu ? txt.replace("Jetzt", "Ab nächstem Monat") : txt}: ${esc(o.p.name)}</b><br><span class="mut sm">${esc(beete.join(", "))}${k === "ernte" && o.p.erntehinweis ? " · " + esc(o.p.erntehinweis) : ""}</span></span></div>`);
        });
      });
      return out.join("");
    };
    const jetzt = zeilen(m0, false), spaeter = zeilen(m1, true);
    const jahr = m0 >= 11 || m0 <= 1 ? `<div class="gaer"><i>📓</i><span><b>Jahr abschließen</b><br><span class="mut sm">Im Pflanzplan merkst du dir, was dieses Jahr wo stand. Daraus rechnet die Fruchtfolge für das nächste Jahr.</span></span></div>` : "";
    const leer = !(G.elemente || []).some((e) => (e.pflanzen || []).length);
    return `<div class="card"><h2>${ic("drop", 18)}Erinnerungen</h2>
      <p class="mut sm" style="margin-top:0">Was im Kalender der Pflanzen auf deinen Beeten ansteht. Das ist eine Liste zum Nachsehen, es kommt keine Meldung aufs Handy.</p>
      ${leer ? `<div class="mut">Noch keine Pflanzen auf Beeten. Setze sie im Reiter Anbau.</div>` : `<b class="sm">${MON[m0 - 1]}</b><div class="gaerl">${jetzt || `<div class="mut sm">Diesen Monat steht nichts an.</div>`}</div>
      <b class="sm">${MON[m1 - 1]}</b><div class="gaerl">${spaeter || `<div class="mut sm">Im nächsten Monat kommt nichts Neues dazu.</div>`}</div>`}${jahr}</div>`;
  }
