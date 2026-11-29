  /* ================= Modul 0 · Gegenstands-Pakete als Addon (Konzept F2) =================
     Ein Paket (Addon „gp_<name>“ aus dem Katalog oder mitgeliefert, oder ein eigenes aus einer Datei) bringt Gegenstände mit Bild von oben.
     Sie erscheinen im Katalog als eigene Kategorie. Der Plan speichert nur „pk_<paket>_<gegenstand>“ mit Größe und Ort: wird das Paket
     entfernt, bleibt der Gegenstand als gestrichelter Kasten „aus Paket entfernt“ stehen, nichts verschwindet. Nur mit Sponsor Max. */
  /* alle aktiven Pakete: [{ pid, name, items, own }] – Addons mit kind „pack“ und eigene Pakete des Hauses */
  _grPkgs() {
    if (!this._grAdd || !this._grAdd("gr_pakete")) return [];
    const S = this._ad && this._ad.d, out = [];
    ((S && S.addons) || []).filter((a) => a.kind === "pack" && a.installed && a.status === "on" && a.pack && a.pack.items).forEach((a) => out.push({ pid: a.pack.id, name: a.pack.name || a.name, items: a.pack.items, own: false, aid: a.id, v: a.cur || a.version, comm: !!a.community }));
    const own = (this._grS0().d || {}).packs || {};
    Object.values(own).forEach((p) => { if (!out.some((x) => x.pid === p.id)) out.push({ pid: p.id, name: p.name, items: p.items, own: true, v: p.v }); });
    return out;
  }
  /* Katalog mit den Gegenständen der aktiven Pakete ergänzen (jedes Mal neu, damit Installieren und Entfernen sofort wirken) */
  _grMK() {
    const K = this._grMKb(); Object.keys(K.by).forEach((k) => { if (k.startsWith("pk_")) delete K.by[k]; }); Object.keys(K.G).forEach((g) => { if (g.startsWith("pk_")) delete K.G[g]; });
    this._grPkgs().forEach((p) => {
      const g = `pk_${p.pid}`; K.G[g] = [`${p.name} (Paket)`, "#c084fc"];
      p.items.forEach((x) => { K.by[`pk_${p.pid}_${x.id}`] = { k: `pk_${p.pid}_${x.id}`, n: x.n, g, w: x.w, h: x.h, sh: "", pk: x.svg, d: x.d || [] }; });
    });
    return K;
  }
  /* Gegenstand aus einem Paket, das nicht (mehr) da ist: gestrichelter Kasten „Aus Paket entfernt“ */
  _grPkGone(i) { return String(i.ok || "").startsWith("pk_") ? { k: i.ok, n: "Aus Paket entfernt", g: "wohnen", w: i.w || 60, h: i.h || 60, sh: "", gone: 1, d: [] } : null; }
  /* Bild eines Paket-Gegenstands: auf die Größe gezogen, Farben F und S aus dem Plan-Stil */
  _grPkSvg(k, x, y, w, h, S, F) {
    if (k.gone) return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="${S}" stroke-width="1.2" stroke-dasharray="5 4" stroke-opacity=".7"/><path d="M${x} ${y}L${x + w} ${y + h}M${x + w} ${y}L${x} ${y + h}" stroke="${S}" stroke-width=".7" stroke-opacity=".4"/>`;
    const sx = w / 100, sy = h / 100, sw = (1.3 / Math.max(0.01, (sx + sy) / 2)).toFixed(2), body = String(k.pk).replace(/="F"/g, `="${F}"`).replace(/="S"/g, `="${S}"`);
    return `<g transform="translate(${x} ${y}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})" stroke-width="${sw}" stroke-linejoin="round">${body}</g>`;
  }
  /* Eigene Pakete und Überblick im Pakete-Kasten des Plans */
  _grPkgBox() {
    const P = this._grPkgs(), own = P.filter((p) => p.own), add = P.filter((p) => !p.own);
    return `<div class="mut sm" style="margin:8px 0 4px">Pakete aus dem Katalog: ${add.length ? add.map((p) => `<b>${esc(p.name)}</b> (${p.items.length})`).join(", ") : "keine installiert"}. Mehr unter Einstellungen › Addons.</div>
      ${own.length ? `<div class="mut sm" style="margin:6px 0 4px">Eigene Pakete</div>${own.map((p) => `<div class="grwall ok">${ic("layers", 14)}<span>${esc(p.name)} · ${p.items.length} Teile</span><button class="btn2" data-act="grxpksave" data-v="${esc(p.pid)}">Sichern</button><button class="btn2" data-act="grxpkdel" data-v="${esc(p.pid)}">Entfernen</button></div>${p.items.length > 1 ? `<details class="grtkd" style="margin:-2px 0 6px"><summary>Einzelne Teile entfernen</summary>${p.items.map((x) => `<div class="grlnr"><span>${esc(x.n)}</span><button data-act="grxpkdi" data-v="${esc(p.pid)}:${esc(x.id)}" aria-label="${esc(x.n)} entfernen">${ic("close", 12)}</button></div>`).join("")}</details>` : ""}`).join("")}` : ""}
      ${this._grCiBox ? this._grCiBox() : ""}
      <div class="gbtns" style="margin-top:6px"><button class="btn2" data-act="grxpkimp">${ic("upload", 14)} Eigenes Paket einlesen (Datei)</button></div>`;
  }
  _grPkgAct(a, b) {
    if (!["grxpkimp", "grxpksave", "grxpkdel", "grxpkdi"].includes(a)) return false;
    const v = b.dataset.v;
    if (a === "grxpksave") {
      const p = ((this._grS0().d || {}).packs || {})[v]; if (!p) return true;
      const u = URL.createObjectURL(new Blob([JSON.stringify(p, null, 1)], { type: "application/json" })), l = document.createElement("a"); l.href = u; l.download = `paket_${p.id}.json`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); return true;
    }
    if (a === "grxpkdi") { const [pid, iid] = String(v).split(":"); this._hass.callWS({ type: "fenster_heizung/gr_set", pack_item_del: [pid, iid] }).then((r) => { this._grS0().d = r; this._render(); }).catch((e) => this._toast(String((e && e.message) || e))); return true; }
    if (a === "grxpkdel") { this._hass.callWS({ type: "fenster_heizung/gr_set", pack_del: v }).then((r) => { this._grS0().d = r; this._render(); }).catch((e) => this._toast(String((e && e.message) || e))); return true; }
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json";
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; if (!f) return; if (f.size > 400000) { this._toast("Die Datei ist zu groß für ein Paket."); return; }
      const rd = new FileReader();
      rd.onload = () => { let j; try { j = JSON.parse(String(rd.result)); } catch (_) { this._toast("Die Datei ist kein Paket (kein gültiges JSON)."); return; }
        this._hass.callWS({ type: "fenster_heizung/gr_set", pack_import: j }).then((r) => { this._grS0().d = r; this._toast("Paket eingelesen."); this._render(); }).catch((e) => this._toast(String((e && e.message) || e))); };
      rd.readAsText(f);
    };
    inp.click(); return true;
  }
