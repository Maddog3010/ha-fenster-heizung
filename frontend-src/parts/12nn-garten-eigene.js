  /* ================= Modul 10 · Eigene Pflanzen und Mischkultur (Build 44) ================= */
  /* Katalog plus die eigenen Pflanzen dieses Gartens */
  _gaPAlle() { const raw = this._g2 || {}; return (raw.pflanzen || []).concat(((raw.garten || {}).eigene) || []); }
  /* Mischkultur für die Pflanzen eines Beetes: gute und ungünstige Nachbarn, aus der Tabelle des Servers. Eigene Pflanzen sind neutral. */
  _gaMk(keys) {
    const M = ((this._g2 || {}).pflanzen_meta || {}).mischkultur;
    if (!M) return "";
    const s = new Set(keys), by = this._gaPKat(), nm = (k) => (by[k] ? by[k].name : k), seen = new Set();
    const pick = (tab) => (tab || []).filter(([a, b]) => { const id = [a, b].sort().join("|"); if (!s.has(a) || !s.has(b) || seen.has(id)) return false; seen.add(id); return true; });
    const row = (c, [a, b, why]) => `<div class="gamk ${c}"><i>${c === "bad" ? "!" : "✓"}</i><span><b>${esc(nm(a))} und ${esc(nm(b))}</b> ${c === "bad" ? "vertragen sich schlecht" : "passen gut zusammen"}. ${esc(why)}.</span></div>`;
    const bad = pick(M.schlecht), gut = (seen.clear(), pick(M.gut));
    if (!bad.length && !gut.length) return "";
    return `<div class="gamkw"><b class="sm">Mischkultur</b>${bad.map((x) => row("bad", x)).join("")}${gut.map((x) => row("ok", x)).join("")}</div>`;
  }
  _gaEpForm() { return this._gaEpF || null; }
  _gaEpNeu(p) {
    return p ? { ...p, sorten: (p.sorten || []).join(", "), aussaat: p.aussaat || ["", ""], pflanzung: p.pflanzung || ["", ""], ernte: p.ernte || ["", ""] }
      : { key: "", name: "", art: "gemuese", zehrer: "mittel", licht: "sonne", wasser: 2, abstand: 40, bild: "blatt", farbe: "#4ade80", sorten: "", aussaat: ["", ""], pflanzung: ["", ""], ernte: ["", ""], pflege: "", erntehinweis: "" };
  }
  _gaEigene() {
    if (!this._g2 && !this._g2Busy) this._gaKLoad();
    const raw = this._g2 || {};
    if (!raw.garten) return `<div class="card"><h2>${ic("drop", 18)}Eigene Pflanzen</h2><div class="mut">Lade …</div></div>`;
    const meta = raw.pflanzen_meta || {}, adm = this._admin(), F = this._gaEpF, lst = raw.garten.eigene || [];
    const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
    const sel = (k, v, o) => `<select data-f="gaxep" data-k="${k}">${o.map(([a, b]) => `<option value="${esc(a)}"${String(a) === String(v) ? " selected" : ""}>${esc(b)}</option>`).join("")}</select>`;
    const mon = (k, v) => `<label>${{ aussaat: "Aussaat", pflanzung: "Pflanzung", ernte: "Ernte" }[k]}<span class="gaepm">${["0", "1"].map((i) => sel(k + i, v[+i], [["", i === "0" ? "von …" : "bis …"]].concat(MON.map((m, n) => [n + 1, m])))).join("")}</span></label>`;
    const liste = lst.length ? lst.map((p) => `<div class="gaepi"><span class="gapb">${this._gaPBild(p, 34)}</span><span><b>${esc(p.name)}</b><span class="mut sm">${esc((meta.arten || {})[p.art] || p.art)} · ${esc((meta.zehrer || {})[p.zehrer] || p.zehrer)} · Wasser ${p.wasser} · ${p.abstand} cm</span></span>${adm ? `<span class="gaepb"><button class="btn2" data-act="gaxepedit" data-k="${esc(p.key)}">Bearbeiten</button><button class="btn2" data-act="gaxepdel" data-k="${esc(p.key)}">Löschen</button></span>` : ""}</div>`).join("")
      : `<div class="mut sm">Noch keine eigene Pflanze. Hier legst du Pflanzen an, die im Katalog fehlen. Sie lassen sich wie alle anderen auf Beete setzen.</div>`;
    let form = "";
    if (F && adm) {
      form = `<div class="gapform"><b>${F.key ? "Pflanze bearbeiten" : "Neue Pflanze"}</b>
        <label>Name<input data-f="gaxep" data-k="name" maxlength="40" value="${esc(F.name)}" placeholder="zum Beispiel Wasabi"></label>
        <div class="gakgrid"><label>Art${sel("art", F.art, Object.keys(meta.arten || {}).map((k) => [k, meta.arten[k]]))}</label><label>Nährstoffbedarf${sel("zehrer", F.zehrer, Object.keys(meta.zehrer || {}).map((k) => [k, meta.zehrer[k]]))}</label>
        <label>Licht${sel("licht", F.licht, Object.keys(meta.licht || {}).map((k) => [k, meta.licht[k]]))}</label><label>Wasserbedarf${sel("wasser", F.wasser, [1, 2, 3].map((n) => [n, ((meta.wasser || {})[String(n)] || String(n)).split(":")[0]]))}</label></div>
        <label>Pflanzabstand (cm)<input data-f="gaxep" data-k="abstand" type="number" min="10" max="1000" step="5" value="${esc(F.abstand)}"></label>
        <div class="gakgrid">${mon("aussaat", F.aussaat)}${mon("pflanzung", F.pflanzung)}${mon("ernte", F.ernte)}</div>
        <label>Sorten (mit Komma trennen)<input data-f="gaxep" data-k="sorten" maxlength="200" value="${esc(F.sorten)}"></label>
        <label>Pflege<input data-f="gaxep" data-k="pflege" maxlength="300" value="${esc(F.pflege)}" placeholder="kurze Hinweise"></label>
        <label>Erntehinweis<input data-f="gaxep" data-k="erntehinweis" maxlength="200" value="${esc(F.erntehinweis)}"></label>
        <div class="gabtns"><button class="btn2 pri" data-act="gaxepsave"${F.name.trim() ? "" : " disabled"}>${this._gaEpBusy ? "Speichert …" : "Speichern"}</button><button class="btn2" data-act="gaxepcancel">Abbrechen</button></div></div>`;
    }
    return `<div class="card gazform"><h2>${ic("drop", 18)}Eigene Pflanzen</h2><div class="gaepl">${liste}</div>${F ? form : adm ? `<div class="gabtns"><button class="btn2 pri" data-act="gaxepnew"${lst.length >= 30 ? " disabled" : ""}>Neue Pflanze</button></div>` : `<div class="mut sm">Nur Admins können Pflanzen anlegen.</div>`}
      <div class="mut sm" style="margin-top:8px">Die Mischkultur-Hinweise kennen nur Pflanzen aus dem Katalog. Eigene Pflanzen gelten dort als neutral.</div></div>`;
  }
  _gaEpChange(t) {
    if (t.dataset.f !== "gaxep" || !this._gaEpF) return false;
    const F = this._gaEpF, k = t.dataset.k, m = /^(aussaat|pflanzung|ernte)([01])$/.exec(k);
    if (m) F[m[1]][+m[2]] = t.value ? +t.value : "";
    else if (k === "wasser" || k === "abstand") F[k] = +t.value || 0;
    else F[k] = t.value;
    if (k === "name") { const b = this.shadowRoot.querySelector('[data-act="gaxepsave"]'); if (b) b.disabled = !F.name.trim(); return true; }
    if (!/^(abstand|sorten|pflege|erntehinweis)$/.test(k)) this._render();
    return true;
  }
  _gaEpKey(name) {
    const s = String(name).toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 13) || "pflanze";
    return "x_" + s + "_" + Math.random().toString(36).slice(2, 6);
  }
  _gaEpAct(a, b) {
    if (!this._admin()) return;
    const raw = this._g2 || {}, G = raw.garten; if (!G) return;
    if (a === "gaxepnew") { this._gaEpF = this._gaEpNeu(null); this._render(); return; }
    if (a === "gaxepcancel") { this._gaEpF = null; this._render(); return; }
    if (a === "gaxepedit") { const p = (G.eigene || []).find((x) => x.key === b.dataset.k); if (p) { this._gaEpF = this._gaEpNeu(p); this._render(); } return; }
    if (a === "gaxepdel") {
      const k = b.dataset.k;
      if ((G.elemente || []).some((e) => (e.pflanzen || []).some((x) => x.pflanze === k))) { this._toast("Die Pflanze wächst noch auf einem Beet. Erst dort entfernen."); return; }
      this._gaEpSave((G.eigene || []).filter((x) => x.key !== k), "Pflanze gelöscht"); return;
    }
    if (a === "gaxepsave" && this._gaEpF && !this._gaEpBusy) {
      const F = this._gaEpF, sp = (s) => (s[0] && s[1] ? [+s[0], +s[1]] : null);
      const p = { key: F.key || this._gaEpKey(F.name), name: F.name.trim(), art: F.art, zehrer: F.zehrer, licht: F.licht, wasser: +F.wasser, abstand: +F.abstand, bild: F.bild, farbe: F.farbe,
        sorten: String(F.sorten || "").split(",").map((x) => x.trim()).filter(Boolean), aussaat: sp(F.aussaat), pflanzung: sp(F.pflanzung), ernte: sp(F.ernte), pflege: F.pflege, erntehinweis: F.erntehinweis };
      const lst = (G.eigene || []).filter((x) => x.key !== p.key).concat([p]).sort((x, y) => x.name.localeCompare(y.name, "de"));
      this._gaEpSave(lst, "Pflanze gespeichert");
    }
  }
  _gaEpSave(lst, msg) {
    const G = (this._g2 || {}).garten; if (!G) return;
    this._gaEpBusy = true; this._render();
    const neu = { ...G, eigene: lst.map(({ eigen, ...r }) => r) };
    this._hass.callWS({ type: "fenster_heizung/garten2_set", garten: neu })
      .then((r) => { this._g2 = { ...(this._g2 || {}), garten: r.garten }; this._gaEpF = null; this._gaPp = null; this._toast(msg); })
      .catch((e) => this._toast((e && e.message) || "Speichern fehlgeschlagen"))
      .finally(() => { this._gaEpBusy = false; this._render(); });
  }
