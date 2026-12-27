  /* ================= Einstellungen › Module (next2, 2027.1.1n31) =================
     Oben die Liste nach Themen: Zeile = Einstellungen des Moduls mit dem, was es gerade tut, Schalter = an/aus (nur Admins, löscht nichts).
     Darunter der gemeinsame Aufbau jeder Modul-Seite: Zustand, Reiter, Karten, zuletzt Schalter und Version. Die Felder selbst zeichnet
     weiterhin das jeweilige Modul; _msUmbau ordnet sie nur neu. Als Blatt (aus der Modul-Seite heraus) bleibt alles wie bisher. */
  static MS_GR = [["Klima &amp; Wasser", ["fh", "ww", "rb", "wx"]], ["Energie", ["en", "bt", "ev", "sp", "dt", "ef", "abrechnung"]], ["Haus &amp; Garten", ["gs", "sf", "li", "saugroboter", "mu", "ga", "wa", "mk"]], ["In Vorbereitung", ["lu", "wp", "pl"]]];
  static MS_BSP = ["lu", "wp", "pl"];   /* nur Beispielseiten, sie schalten nichts */
  static MS_SYM = { fh: "window", ww: "boiler", rb: "shutter", wx: "weather", en: "bolt", bt: "battery", ev: "car", sp: "forecast", dt: "price", ef: "flow", abrechnung: "euro", gs: "plug", sf: "smoke", li: "lamp", saugroboter: "robot", mu: "bin", ga: "sprout", wa: "wrench", mk: "music", lu: "fan", wp: "heatpump", pl: "pool" };
  static MS_COL = { fh: "#fb923c", ww: "#38bdf8", rb: "#94a3b8", wx: "#60a5fa", en: "#facc15", bt: "#a78bfa", ev: "#22d3ee", sp: "#facc15", dt: "#fbbf24", ef: "#34d399", abrechnung: "#fbbf24", gs: "#2dd4bf", sf: "#fb7185", li: "#facc15", saugroboter: "#94a3b8", mu: "#84cc16", ga: "#34d399", wa: "#94a3b8", mk: "#f472b6", lu: "#38bdf8", wp: "#fb923c", pl: "#38bdf8" };
  static MS_NAME = { en: "Energie", ww: "Warmwasser", dt: "Stromtarif" };
  _msName(m) { return this.constructor.MS_NAME[m.id] || m.name; }
  _msZu(m) { return !!m.sponsor && !this._spnS().active; }   /* Sponsor-Modul ohne gültigen Schlüssel */
  /* Was braucht noch etwas? Nur, was sicher feststeht: Sensor ohne Wert, nicht eingerichtet, läuft nicht */
  _mdsProblems() {
    const dead = this._stDead(), out = {}, s = this._mdState();
    for (const id of Object.keys(dead)) out[id] = ["bad", dead[id].length === 1 ? `${this._wzName(dead[id][0])} liefert keinen Wert` : `${dead[id].length} Sensoren ohne Wert`];
    if (s.on.ww && !this._stDone("ww") && !out.ww) out.ww = ["wa", "Noch nicht eingerichtet"];
    if (this._enOn() && !this._stDone("en") && !out.en) out.en = ["wa", "Noch nicht eingerichtet"];
    if (s.on.gs !== false && !this._stDone("gs") && !out.gs) out.gs = ["wa", "Noch keine Geräte"];
    this._fmStand().filter((a) => a.status === "error").forEach((a) => { const m = MODS.find((x) => x.fest === a.id); if (m) out[m.id] = ["bad", `Läuft nicht${a.err ? `: ${a.err}` : ""}`]; });
    return out;
  }
  /* Stand eines Moduls: { k: Kernzahl, t: Satz, art }. t und k sind fertiges HTML (Texte aus Home Assistant sind entschärft) */
  _msStand(m, prob = this._mdsProblems()) {
    const p = prob[m.id], G = (k, t, art = "ok", leer = 0) => ({ k, t, art, leer });
    if (p) return G("", esc(p[1]), p[0]);
    if (this.constructor.MS_BSP.includes(m.id)) return G("", "Beispielseite, schaltet nichts", "");
    let K = null; try { K = this._hzK(m); } catch (_) { /* Daten noch nicht da */ }
    try {
      if (m.id === "rb") { const L = this._rbD && this._rbD.laeden; if (!L) { this._rbAbo(); return G("", "Rollläden fahren und beschatten", ""); } return G(L.length === 1 ? "1 Rollladen" : `${L.length} Rollläden`, `Hitzeschutz ${{ aus: "aus", zeigen: "wird angezeigt", steuern: "fährt von selbst" }[((this._rbD.cfg || {}).hitze || {}).stufe] || "aus"}`); }
      if (m.id === "bt") { const s = K && K.p != null ? `${K.v} %` : ""; if (!this._btD) this._btAbo(); return G(s ? `${s} geladen` : "", this._btD ? esc(this._tm2BtStatus()) : "Speicher steuern"); }
      if (m.id === "wa") { this._wtLoad(); const D = this._wt(), S = D.sum || {}, n = (D.tasks || []).length, f = (S.over || 0) + (S.due || 0); return n ? G(f ? `${f} fällig` : S.next ? esc(S.next.name) : `${n} Termine`, S.next && !f ? esc(this._wtWhen(S.next)) : `${n} ${n === 1 ? "Termin" : "Termine"}`, f ? "wa" : "ok") : G("", "Noch keine Termine", ""); }
      if (m.id === "ga") return G("", "Gartenplan, Zonen und Regen", "");
    } catch (_) { /* Daten noch nicht da */ }
    if (!K) return G("", esc(m.tag || ""), "", 1);
    const v = K.v && K.v !== "–" ? `${K.v}${K.u ? ` ${K.u}` : ""}` : "";
    const l = [K.l1, K.l2 && !K.l1.includes(K.l2) ? K.l2 : ""].filter(Boolean).join(" · ");
    return G(v, l || esc(m.tag || ""), { warn: "wa", hint: "wa", off: "" }[K.z] ?? "ok", !v && (!l || l === esc(m.tag || "")) ? 1 : 0);
  }
  _msStufe(m) { const s = modSt(m); return { beta: "Beta", vorab: "Vorab", dev: this.constructor.MS_BSP.includes(m.id) ? "" : "Im Aufbau" }[s] || ""; }
  _msRing(id, s) { const C = this.constructor; return this._dsRing(C.MS_SYM[id] || "modules", C.MS_COL[id] || "#94a3b8", s); }
  _msZeile(m, prob) {
    const adm = this._admin(), zu = this._msZu(m), ges = this._stIsOn(m), an = ges && !zu, S = MOD_SET[m.id] || {}, st = an ? this._msStand(m, prob) : null, stufe = this._msStufe(m);
    const text = zu ? "Nur für Sponsoren" : !an ? esc(m.tag || "Ausgeschaltet") : st.k && st.t ? `${st.k}, ${st.t}` : st.k || st.t, k = S.k || (S.act === "mdbeta" ? m.id : "");
    const kopf = `${this._msRing(m.id)}<span class="sxt"><b>${esc(this._msName(m))}${stufe ? ` <i class="mzt">${stufe}</i>` : ""}</b><small${an && prob[m.id] ? ` class="${prob[m.id][0]}"` : ""}>${text}</small></span>`;
    return `<div class="mzr${an ? "" : " aus"}" data-mod="${m.id}">${an && S.act && adm ? `<button class="mzb" data-act="${S.act}"${k ? ` data-k="${esc(k)}"` : ""}>${kopf}<span class="sxg">${ic("chev", 16)}</span></button>` : `<div class="mzb">${kopf}</div>`}${!adm ? "" : m.id === "fh" ? `<span class="mzf">immer an</span>`
      : `<button class="sw ${ges ? "on" : ""}${zu ? " dis" : ""}" data-act="mdtog" data-k="${esc(m.id)}" role="switch" aria-checked="${ges}" aria-label="${esc(m.name)}${zu ? ", nur für Sponsoren" : ""}"></button>`}</div>`;
  }
  _mdsPage() {
    const C = this.constructor, prob = this._mdsProblems(), an = MODS.filter((m) => this._stIsOn(m) && !this._msZu(m)), aus = MODS.filter((m) => !an.includes(m)), of = an.filter((m) => prob[m.id]);
    let f = this._mdsF || ""; if ((f === "of" && !of.length) || (f === "aus" && !aus.length)) f = "";
    const nm = of.map((m) => `${esc(this._msName(m))}: ${esc(prob[m.id][1])}`);
    const kopf = this._syKopf(of.length ? (of.length === 1 ? "1 braucht dich" : `${of.length} brauchen dich`) : "Alles in Ordnung", of.length ? (of.some((m) => prob[m.id][0] === "bad") ? "bad" : "wa") : "ok", `${an.length} von ${MODS.length} Modulen an`, of.length ? `${nm.slice(0, 2).join(". ")}${nm.length > 2 ? ` und ${nm.length - 2} weitere` : ""}.` : "Nichts zu tun.");
    const R = [["", `Alle ${MODS.length}`], ...(of.length ? [["of", `Offen ${of.length}`]] : []), ...(aus.length ? [["aus", `Ausgeschaltet ${aus.length}`]] : [])];
    const reiter = R.length < 2 ? "" : `<div class="syt" role="group" aria-label="Module filtern">${R.map(([k, t]) => `<button class="${f === k ? "sel" : ""}" aria-pressed="${f === k}" data-act="mdsf" data-k="${k}">${t}</button>`).join("")}</div>`;
    const da = new Set(C.MS_GR.flatMap((g) => g[1])), rest = MODS.filter((m) => !da.has(m.id)).map((m) => m.id), zeig = (m) => m && (!f || (f === "of" ? of : aus).includes(m));
    const gr = (i) => { const [t, L] = C.MS_GR[i], X = (i === 2 ? [...L, ...rest] : L).map((id) => MODS.find((m) => m.id === id)).filter(zeig); return X.length ? this._syGr(t) + this._dsKarte(X.map((m) => this._msZeile(m, prob)).join("")) : ""; };
    return `<div class="dsp msl">${kopf}${reiter}<div class="mz2"><div><section>${gr(0)}</section><section class="mzl">${gr(2)}</section></div><div><section>${gr(1)}</section><section class="mzl mzv">${gr(3)}</section></div></div></div>`;
  }
  /* Modul 8 ausschalten, während die Laderegelung läuft: einmal fragen */
  _msEvFrage() { return this._syUnter("Elektroauto &amp; Wallbox ausschalten?", "", `<p>Die Laderegelung ruht dann auch. Deine Wallbox lädt wieder so, wie sie selbst eingestellt ist. Fahrzeuge, Einstellungen und Statistik bleiben.</p><div class="syb">${this._syKnopf("Ausschalten", "mzxevaus", true)}${this._syKnopf("Abbrechen", "close")}</div>`, "close"); }
  _mdsUndo(id) {
    const t = this.shadowRoot.getElementById("toast"), m = MODS.find((x) => x.id === id); if (!t || !m) return;
    t.innerHTML = `<div class="toast ehundo"><span>${esc(m.short || m.name)} ausgeschaltet</span><button data-act="mdtog" data-k="${esc(id)}">Rückgängig</button></div>`; clearTimeout(this._tt);
    this._tt = setTimeout(() => (t.innerHTML = ""), 5000);
  }

  /* ---- Gemeinsamer Aufbau der Modul-Seiten */
  static MS_MOD = { wwset: "ww", enset: "en", gsset: "gs", muset: "mu", evset: "ev", wxset: "wx", tfset: "dt", sfset: "sf", spset: "sp", efxmgr: "ef", rbset: "rb", btset: "bt", lixset: "li", fmx_abrechnung: "abrechnung", fmx_saugroboter: "saugroboter" };
  /* Reiter aus den Abschnitten; plus = zusätzlicher Reiter neben den eigenen Reitern des Moduls (gilt für deren ersten) */
  static MS_TAB = {
    wwset: [["Speicher", /^Speicher/], ["Heizen", /^Wärmeerzeuger/], ["Zirkulation", /^Zirkulation/]],
    evset: [["Fahrzeuge", /^Fahrzeuge/], ["Wallbox", /^Wallbox/]],
    spset: [["Quelle", /^(Prognose-Quelle|Anlagen|Eigene|Dach|Standort)/], ["Ertrag", /^(Tatsächlicher|Korrigierte)/], ["Ansicht", /^Ansicht/], ["Prüfung", /^Einrichtungs-Check/]],
    efxmgr: [["Kacheln", /^(Haus|Kacheln|Bilder)/], ["Vorlagen", /^(Schnellstart|Vorlagen)/], ["Aussehen", /^(Aussehen|Linien|Kopfbereich)/], ["Prüfung", /^Prüfung/]],
    wxset: { plus: ["Quellen", /^(Wetterstation|Amtliche|Datenquellen|Wetterkarte)/] },
  };
  /* Schlüssel einer Einstellungs-Seite: bei Modul 20 und 21 steckt das Modul in id */
  _stEmbK(m = this._modal) { return !m ? "" : m.type === "fmx" ? ((m.id === "abrechnung" && m.k === "set") || (m.id === "saugroboter" && !m.k) ? `fmx_${m.id}` : "") : m.type; }
  _stEmbD(m = this._modal) {
    const E = this.constructor.ST_EMB, x = m && m.type === "msset" && MODS.find((y) => y.id === m.id); if (x) return [this._msName(x), this.constructor.MS_SYM[x.id] || "modules", this.constructor.MS_COL[x.id] || "#94a3b8", "md"];
    return E[m && m.daten ? "sts" : this._stEmbK(m)] || null;
  }
  _msKopf(id) {
    const m = MODS.find((x) => x.id === id); if (!m) return ""; if (!this._stIsOn(m)) return this._syKopf("Ausgeschaltet", "aus", esc(this._msName(m)), "Die Einstellungen bleiben gespeichert.");
    const S = this._msStand(m), art = S.art === "" ? "aus" : S.art, chip = { ok: "Alles in Ordnung", wa: "Bitte ansehen", bad: "Problem", aus: this._msStufe(m) || (this.constructor.MS_BSP.includes(id) ? "Beispiel" : "Keine Daten") }[art];
    return this._syKopf(chip, art, S.k || (S.leer ? "Eingeschaltet" : S.t), S.k || S.leer ? S.t : "", `<div class="syb">${this._syKnopf("Modul öffnen", "mdgo", false, `data-k="${esc(id)}"`)}</div>`);
  }
  _msFuss(id) {
    const m = MODS.find((x) => x.id === id), v = MV[id]; if (!m) return ""; const an = this._stIsOn(m);
    const aus = { ev: "Aus: Die Laderegelung ruht auch", bt: "Aus: Der Speicher regelt wieder selbst", rb: "Aus: Es fährt nichts mehr von selbst", wa: "Aus: Es kommen keine Erinnerungen", sf: "Aus: Es kommen keine Alarme von hier" }[id] || "Ausschalten löscht nichts";
    return this._dsKarte(this._dsZeile("Modul eingeschaltet", aus, `<button class="sw ${an ? "on" : ""}" data-act="mdtog" data-k="${esc(id)}" role="switch" aria-checked="${an}" aria-label="Modul eingeschaltet"></button>`) + this._dsNav("store", "#c084fc", `Modul ${m.n}`, `${v ? `Version ${esc(v.v)}, ` : ""}${esc((STG[modSt(m)] || { t: "" }).t.toLowerCase().replace("beta", "Beta").replace("entwicklung", "Entwicklung"))}`, "mzxver", id));
  }
  _msVer() { const id = this._modal.id, m = MODS.find((x) => x.id === id), v = MV[id] || { v: "–", log: [] }; return this._syUnter(esc(this._msName(m)), `Modul ${m.n}, Version ${esc(v.v)}`, `<ul class="syn">${v.log.slice(0, 8).map((l) => `<li><b>${esc(l[0])}</b> ${esc(l[3])}</li>`).join("") || "<li>Noch keine Einträge</li>"}</ul>`, "close"); }
  /* Fertige Einstellungen eines Moduls in Zustand, Reiter und Karten ordnen. Knoten werden nur umgehängt, Handler und Felder bleiben. */
  _msUmbau(pg, typ) {
    const C = this.constructor, id = typ === "msset" ? this._modal.id : C.MS_MOD[typ], sh = pg.querySelector(".sheet"); if (!id || !sh) return;
    const neu = (h) => { const t = document.createElement("template"); t.innerHTML = h; return t.content; };
    sh.classList.add("dsp", "ms");
    if (typ !== "msset") {
      const kopfK = sh.querySelector(":scope > .sh"); if (kopfK) kopfK.remove();
      sh.querySelectorAll(":scope > .foot2 button").forEach((b) => { if (/^(Fertig|Schließen)$/.test(b.textContent.trim())) b.remove(); });
      sh.querySelectorAll(":scope > .foot2").forEach((f) => { if (!f.querySelector("button")) f.remove(); });
      let eigen = sh.querySelector(":scope > .mdtabs, :scope > .wwseg, :scope > .wxtabs, :scope > .tmbt1, :scope > .gsstabs, :scope > .musetbar, :scope > .seg");
      sh.querySelectorAll(":scope > .musetpane:not([hidden])").forEach((x) => x.replaceWith(...x.childNodes));
      /* Abschnitte zu Karten */
      let sec = null; const S = [], vor = document.createDocumentFragment();
      [...sh.children].forEach((n) => {
        if (n === eigen || n.matches("style,.foot2,.stsave,section,.msort,[hidden]")) { if (n.matches("section")) sec = null; return; }
        if (n.matches(".sfv9")) { if (sec && !sec.b.childElementCount) { sec.e.remove(); S.splice(S.indexOf(sec), 1); } sec = null; return; }
        if (n.classList.contains("lsec") || !sec) {
          if (n.classList.contains("lsec")) [...n.childNodes].forEach((x) => { if (x.nodeType === 3) x.data = x.data.replace(/\s*\(optional\)/, ""); });
          const e = document.createElement("section"), b = document.createElement("div"), l = n.classList.contains("lsec"); e.className = "card stcard dsk mzk"; b.className = "mzi"; n.before(e);
          sec = { e, b, t: l ? n.textContent.trim() : "" }; S.push(sec); if (l) { n.classList.add("msh"); e.append(n); } e.append(b); if (l) return;
        }
        sec.b.append(n);
      });
      S.forEach((s) => { if (!s.b.childElementCount) s.e.remove(); else this._msFelder(s.b); });
      /* Reiter */
      const T = C.MS_TAB[typ], M = (this._msT = this._msT || {}), leiste = document.createElement("div"); leiste.className = "syt mst"; leiste.setAttribute("role", "group"); leiste.setAttribute("aria-label", "Bereiche");
      const knopf = (t, an) => `<button class="${an ? "sel" : ""}" aria-pressed="${an}" data-act="mzxtab" data-k="${esc(typ)}" data-v="${esc(t)}">${esc(t)}</button>`;
      if (Array.isArray(T)) {
        const da = T.filter(([, r]) => S.some((s) => r.test(s.t))), erst = (s) => (da.find(([, r]) => r.test(s.t)) || da[0] || [""])[0];
        if (da.length > 1) { const akt = da.some(([t]) => t === M[typ]) ? M[typ] : da[0][0]; leiste.innerHTML = da.map(([t]) => knopf(t, t === akt)).join(""); S.forEach((s) => { s.e.hidden = erst(s) !== akt; }); vor.append(leiste); }
      } else if (eigen) {
        eigen.classList.add("syt", "mst"); vor.append(eigen);
        const P = T && T.plus, B = [...eigen.querySelectorAll("button")]; B.forEach((b) => b.setAttribute("aria-pressed", String(b.classList.contains("sel") || b.classList.contains("on"))));
        if (P && B[0] && B[0].classList.contains("sel") && S.some((s) => P[1].test(s.t))) {
          const auf = M[typ] === P[0]; S.forEach((s) => { s.e.hidden = P[1].test(s.t) !== auf; }); if (auf) { B[0].classList.remove("sel"); B[0].setAttribute("aria-pressed", "false"); B[0].dataset.v = ""; B[0].dataset.k = typ; B[0].dataset.act = "mzxtab"; }
          eigen.append(neu(knopf(P[0], auf)));
        } else if (P && B[0]) eigen.append(neu(knopf(P[0], false)));
      }
      const tf = sh.querySelector(":scope > .tfh"); if (tf) tf.after(vor); else sh.prepend(vor);
    }
    sh.querySelectorAll(".sftabs,.sfsec").forEach((x) => x.classList.add("syt", "mst"));
    if (typ !== "tfset" && typ !== "msset") sh.prepend(neu(this._msKopf(id)));
    sh.append(neu(this._msFuss(id)));
  }
  /* Beschriftung und Sensor-Auswahl gehören in eine Zeile; „(optional)“ wird zum kleinen Zusatz */
  _msFelder(box) {
    [...box.children].forEach((n) => {
      const w = n.nextElementSibling; if (!n.matches(".mut.sm") || !w || !w.matches(".pkbtn")) return;
      const t = n.textContent.trim().replace(/\s+/g, " "), k = t.match(/^(.*?)\s*\((.*)\)$/), z = document.createElement("div"), u = k ? k[2].replace(/^optional,?\s*/, "") : "";
      z.className = "mspk"; n.replaceWith(z); const l = document.createElement("span"); l.className = "sxt"; l.innerHTML = `<b>${esc(k ? k[1] : t)}</b>${k ? `<small>${esc(u ? u.charAt(0).toUpperCase() + u.slice(1) : "Freiwillig")}</small>` : ""}`; z.append(l, w);
      while (z.nextElementSibling && z.nextElementSibling.matches(".n2sv")) z.append(z.nextElementSibling);
    });
  }

  /* ---- Module ohne eigenes Blatt: Haus-Werte und, wo vorhanden, ihre Schalter (Modul 5, 7, 10, 12, 15) */
  _msInhalt(id) {
    const rows = this._n2MsRows(id), H = rows ? this._dsKarte(this._dsKopf("house", "#34d399", "Werte aus dem Haus", "", "Ändern unter Einstellungen › Haus") + `<div class="mzi">${rows}</div>`) : "";
    if (id === "wa") return this._msWartung() + H;
    if (id === "ga") return this._dsKarte(this._dsNav("sprout", "#34d399", "Gartenplan", "Beete, Pflanzen und Leitungen zeichnest du im Modul", "mdgo", "ga")) + H;
    return (this.constructor.MS_BSP.includes(id) ? this._dsKarte(this._dsZeile("Dieses Modul entsteht noch", "Die Seite zeigt Beispiele. Es schaltet nichts und braucht noch keine Einstellungen.")) : "") + H;
  }
  _msWartung() {
    this._wtLoad(); const D = this._wt(), G = D.gar; if (!this._wtD) return this._dsKarte(this._dsZeile("", "Wird geladen …"));
    if (!G || !this._labOn("ga")) return this._dsKarte(this._dsNav("wrench", "#94a3b8", "Termine", "Wartungen legst du im Modul an", "mdgo", "wa"));
    const S = G.sum || {}, sw = (an) => `<button class="sw ${an ? "on" : ""}" data-act="${an ? "waxgoff" : "waxgon"}" role="switch" aria-checked="${an}" aria-label="Garantien aus der Haus-Akte"></button>`;
    const N = Object.keys((this._hass.services || {}).notify || {}).filter((n) => !["send_message", "persistent_notification", "reload"].includes(n)).map((n) => "notify." + n).sort(), cur = G.notify || "", A = this._wtGa;
    return this._dsKarte(this._dsNav("wrench", "#94a3b8", "Termine", `${(D.tasks || []).length} eingetragen`, "mdgo", "wa")) + this._dsKarte(this._dsKopf("shield", "#34d399", "Garantien aus der Haus-Akte", "", G.on ? `${S.total || 0} Garantien` : "Enddaten aus der iPhone-App übernehmen", sw(!!G.on)) + (!G.on ? "" : `${this._wtGoff ? `<div class="syp"><p>Beim Ausschalten werden die übertragenen Garantien gelöscht.</p><div class="syb">${this._syKnopf("Ausschalten und löschen", "waxgoff", true)}${this._syKnopf("Abbrechen", "waxgnot")}</div></div>` : ""}
      ${this._dsZeile("Vorher Bescheid geben", "", `<div class="seg dsg" role="group" aria-label="Vorher Bescheid geben">${(G.leads || []).map((n) => `<button class="${n === G.lead ? "sel" : ""}" aria-pressed="${n === G.lead}" data-act="waxglead" data-v="${n}">${n} Tage</button>`).join("")}</div>`)}
      ${this._dsZeile("Handy", "", `<span class="dss"><select data-f="mzxhandy" aria-label="Handy"><option value="">Keine Meldung</option>${[...new Set([...N, ...(cur ? [cur] : [])])].map((n) => `<option value="${esc(n)}" ${n === cur ? "selected" : ""}>${esc(n.replace(/^notify\.(mobile_app_)?/, "").replace(/_/g, " "))}</option>`).join("")}</select></span>`)}
      ${A ? `<div class="tmbl"><code>${esc(A.url || A.path)}</code>${this._syKnopf("Kopieren", "waxgcopy")}</div>${this._dsZeile("", "Diese Adresse trägst du in der Haus-Akte ein. Behandle sie wie ein Passwort.", this._syKnopf("Neue Adresse", "waxgrenew"))}` : this._dsZeile("Adresse für die App", "", this._syKnopf("Anzeigen", "waxgaddr"))}`));
  }
  _n2MsModal() {
    const id = (this._modal || {}).id, m = MODS.find((x) => x.id === id); if (!m) return "";
    return this._dsBlatt(esc(this._msName(m)), this._msKopf(id) + this._msInhalt(id) + (this._stEmb() ? "" : this._msFuss(id)));
  }
  _n2MsAct(a, b) {
    const k = b.dataset.k;
    if (a === "msxopen") { this._stOpen = false; this._modal = { type: "msset", id: k }; this._renderModal(); return true; }
    if (a === "msxdone") { this._modal = null; this._renderModal(); return true; }
    if (a === "mzxtab") { (this._msT = this._msT || {})[k] = b.dataset.v; const L = this._modal; if (b.dataset.v && this.constructor.MS_TAB[k] && this.constructor.MS_TAB[k].plus) { const e = this.shadowRoot.querySelector("#stpage .mst button"); if (e && e !== b && e.dataset.act !== "mzxtab") { e.click(); } } if (this._modal === L) this._renderModal(); return true; }
    if (a === "mzxver") { this._modal = { type: "msver", id: k }; this._renderModal(); return true; }
    if (a === "mzxevaus") { this._modal = null; this._renderModal(); this._mdAct("mdtog", { dataset: { k: "ev", ok: "1" }, closest: () => null }); return true; }
    return false;
  }
  /* Modul 6 und 13 bringen ein eigenes Blatt mit Entwurf mit: In den Einstellungen steht es als Teil der Seite statt darüber */
  _msOrt(b, typ) {
    const p = this._modal && this._modal.type === typ && this._stEmb() && this.shadowRoot.querySelector("#stpage .msort"), ziel = p || this.shadowRoot;
    b.seite = !!p; if (b.parentNode !== ziel) ziel.append(b);
  }
  _msBlattZu(typ) { if (this._modal && this._modal.type === typ) { this._modal = null; this._renderModal(); } }
