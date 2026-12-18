  /* ================= Sponsor-Lounge 2.0 · Stufe L3: Laufzeit-Ring, Zeitleiste, Deine Wirkung, Meine Bilder, Teilen-Karte ================= */
  /* Laufzeit-Ring mit Verlängern und Erinnerung (die Erinnerung 14 und 3 Tage vorher schickt das Backend, auch ohne offenes Dashboard) */
  _lgRingCard(s, C) {
    const { mx, dev } = C, P = s.saved_prefs || s.prefs || {}, col = mx ? "#fbbf24" : "#f472b6";
    if (dev) return `<div class="lgt lgrc" style="--c:${col}"><div class="lgkr">${this._gx("crown", 80, { on: true })}<span class="n"><b>Entwickler-Zugang</b><small>kein Ablauf · alle Extras und Max sind frei</small></span></div></div>`;
    const d = s.days, total = s.monthly ? 31 : 365, soon = d != null && d <= (mx ? 14 : 30);
    const ring = d != null ? this._lgRing(Math.max(0, Math.min(1, d / total)), 104, col, String(Math.max(0, d)), d === 1 ? "Tag übrig" : "Tage übrig") : this._gx(mx ? "crown" : "heartGem", 84, { on: true });
    const bis = s.bis ? `bis ${esc(this._spnDate(s.bis))}${s.monthly ? " · monatlich" : ""}` : "läuft mit GitHub weiter";
    const rem = P.remind !== false ? `Erinnerung 14 und 3 Tage vorher ✓` : "Erinnerung aus";
    return `<div class="lgt lgrc" style="--c:${col}"><h4>Dein Sponsoring</h4><div class="lgkr">${ring}<span class="n"><b>${mx ? "★ Sponsor Max" : "♥ Sponsor"}</b><small>${bis}</small><small>${rem}</small>
      <span class="lgbtns"><a class="btn2 ${soon ? (mx ? "lggold" : "lgpk") : ""}" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">${mx ? "★ Verlängern" : "♥ Verlängern"}</a><button class="btn2" data-act="lgxpg" data-k="konto">Erinnerung</button></span></span></div></div>`;
  }
  /* Versionen, die der Nutzer nutzen darf: stabil für alle, Beta ab Sponsor, next nur Sponsor Max */
  _lgRelFor(tier) {
    const R = typeof REL !== "undefined" ? REL : [];
    return R.filter((r) => !/n\d+$/.test(r.v) || tier === "max").filter((r) => !/b\d+$/.test(r.v) || tier === "max" || tier === "sponsor");
  }
  /* Deine Wirkung: was durch dein Sponsoring entstanden ist – lokal gezählt aus Änderungsliste und Support */
  _lgWirkung(s) {
    const since = s.since || "", rel = this._lgRelFor(s.tier).filter((r) => !since || r.d >= since);
    const days = since ? Math.max(0, Math.floor((Date.now() - new Date(since + "T12:00:00").getTime()) / 864e5)) : null;
    const news = rel.reduce((a, r) => a + (r.t || []).length, 0), msgs = (this._supS().msgs || []).filter((m) => m.from === "me").length, wd = this._lgWishDone();
    const tile = (ico, n, l) => `<div class="lgwt">${this._gx(ico, 26, { on: true, lvl: 80 })}<b>${n}</b><small>${l}</small></div>`;
    return `<div class="lgt lgwi" style="--c:#34d399"><h4>${this._gx("sprout", 16)} Deine Wirkung</h4><div class="lgwg">
      ${days != null ? tile("hourglass", days, days === 1 ? "Tag dabei" : "Tage dabei") : ""}${tile("beta", rel.length, rel.length === 1 ? "Version seit Beginn" : "Versionen seit Beginn")}
      ${tile("roadmap", news, "Neuerungen seit Beginn")}${tile("chat", msgs, msgs === 1 ? "Nachricht an den Support" : "Nachrichten an den Support")}${wd ? tile("vote", wd, wd === 1 ? "Wunsch umgesetzt, für den du gestimmt hast" : "Wünsche umgesetzt, für die du gestimmt hast") : ""}</div>
      <small class="lgwn">Gezählt wird nur auf diesem Gerät aus Änderungsliste, Support und deinen Stimmen – nichts wird gesendet.</small></div>`;
  }
  /* Neu für dich als Zeitleiste: Versionen mit Kanal und Freigabe-Datum je Stufe; „Neu“ gilt je Gerät */
  _lgZeit(s) {
    const tier = s.tier, REL_ = this._lgRelFor(tier), key = "fh_lg_rel";
    let seen = ""; try { seen = localStorage.getItem(key) || ""; } catch (_) { /* egal */ }
    const si = seen ? REL_.findIndex((r) => r.v === seen) : -1, kanal = (v) => (/n\d+$/.test(v) ? "next" : /b\d+$/.test(v) ? "beta" : "stable");
    const add = (d, n) => { try { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return x.toLocaleDateString("de-DE", { day: "numeric", month: "numeric" }); } catch (_) { return d; } };
    const rows = REL_.slice(0, 10).map((r, i) => {
      const k = kanal(r.v), fresh = si > 0 && i < si, col = k === "next" ? "#a78bfa" : k === "beta" ? "#38bdf8" : "#2dd4bf";
      const who = k === "stable" ? "für alle" : k === "next" ? "nur Sponsor Max" : tier === "max" ? `für dich sofort · Sponsor ab ${add(r.d, 3)}` : `für dich ab ${add(r.d, 3)}`;
      const dd = (() => { try { return new Date(r.d + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric" }); } catch (_) { return r.d; } })();
      return `<div class="lgzt${fresh ? " fresh" : ""}" style="--c:${col}">${this._tm2LgFlag ? this._tm2WaDisc(k === "next" ? "crown" : k === "beta" ? "beta" : "road", 40) : "<i></i>"}<div><b>${esc(r.v)}${fresh ? ` <em>Neu</em>` : ""}</b><small>${dd} · ${who}</small><span>${(r.t || []).slice(0, 2).map((t) => esc(t)).join(" · ")}</span></div></div>`;
    }).join("");
    if (REL_[0]) { clearTimeout(this._lgRelT); this._lgRelT = setTimeout(() => { try { localStorage.setItem(key, REL_[0].v); } catch (_) { /* egal */ } }, 4000); }
    return `<div class="lgt lgzl" style="--c:#38bdf8"><h4>Zeitleiste</h4>${rows || `<div class="mut sm">Noch keine Einträge.</div>`}</div>`;
  }
  /* ---- Bilder: SVG -> PNG + kleines Vorschaubild, speichern in „Meine Bilder“ (Ordner /config/strom_waerme/bilder) ---- */
  _lgBildPng(svg, w, h, cb) {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h);
        const t = document.createElement("canvas"), f = 200 / Math.max(w, h); t.width = Math.round(w * f); t.height = Math.round(h * f);
        const tc = t.getContext("2d"); tc.fillStyle = "#0b1220"; tc.fillRect(0, 0, t.width, t.height); tc.drawImage(img, 0, 0, t.width, t.height);
        c.toBlob((bl) => (bl ? cb(bl, t.toDataURL("image/jpeg", 0.7)) : this._toast("Bild nicht möglich")), "image/png");
      } catch (_) { this._toast("Bild nicht möglich"); }
    };
    img.onerror = () => this._toast("Bild nicht möglich");
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  _lgBildSave(svg, w, h, name, art) {
    this._lgBildPng(svg, w, h, (bl, thumb) => {
      const fr = new FileReader();
      fr.onload = () => this._hass.callWS({ type: "fenster_heizung/bilder_save", data: String(fr.result), name, art, thumb })
        .then((r) => { this._lgBilder = r; this._toast("In „Meine Bilder“ gespeichert"); if (this._loOpen) this._render(); })
        .catch((e) => this._toast(e && e.code === "invalid" ? "Das Bild ist zu groß" : "Speichern in „Meine Bilder“ ging nicht"));
      fr.readAsDataURL(bl);
    });
  }
  _lgBilderLoad() {
    if (this._lgBBusy) return; this._lgBBusy = true;
    this._hass.callWS({ type: "fenster_heizung/bilder_list" }).then((r) => { this._lgBilder = r; }).catch(() => { this._lgBilder = { bilder: [], max: 60, err: true }; })
      .finally(() => { this._lgBBusy = false; if (this._loOpen) this._render(); });
  }
  _lgKarteSvg(s) {
    const mx = s.tier === "max" || s.state === "dev", W = 1080, c = mx ? "#fbbf24" : "#f472b6", yr = new Date().getFullYear();
    const med = this._lgMedal(mx ? "star" : "heart", 64).replace(/^<svg[^>]*>/, '<svg x="340" y="250" width="400" height="400" viewBox="0 0 64 64">');
    const f = 'font-family="Roboto,system-ui,sans-serif"';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="100%" style="max-width:380px;display:block;margin:0 auto;border-radius:12px"><defs><radialGradient id="kg" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="${mx ? "#3b2a0c" : "#3b0f2a"}"/><stop offset="1" stop-color="#0b1220"/></radialGradient></defs>
      <rect width="${W}" height="${W}" fill="url(#kg)"/>${med}
      <text x="540" y="780" text-anchor="middle" ${f} font-size="64" font-weight="800" fill="#f1f5f9">${mx ? "Sponsor Max" : "Sponsor"}</text>
      <text x="540" y="850" text-anchor="middle" ${f} font-size="34" fill="${c}">Ich trage Strom &amp; Wärme</text>
      ${this._lgErf && this._lgErf.rang ? `<text x="540" y="920" text-anchor="middle" ${f} font-size="30" fill="#e2e8f0">Rang ${esc(this._lgErf.rang.name)}</text>` : ""}
      <text x="540" y="990" text-anchor="middle" ${f} font-size="26" fill="#94a3b8">Strom &amp; Wärme · ${yr}</text></svg>`;
  }
  _lgBilderPage(s, C) {
    const L = this._lgBilder, adm = this._admin();
    if (!L && !this._lgBBusy) this._lgBilderLoad();
    const arten = { bericht: "Monatsbericht", poster: "Jahres-Poster", zeugnis: "Zeugnis", karte: "Teilen-Karte", sonstiges: "Bild" };
    const v = this._lgBildV, sel = v && L ? L.bilder.find((b) => b.id === v.id) : null;
    const grid = !L ? `<div class="mut sm">Lädt …</div>` : L.err ? `<div class="mut sm">Meine Bilder sind gerade nicht erreichbar.</div>` : !L.bilder.length
      ? `<div class="lgnote2x"><b>Noch keine Bilder</b><small>Speichere Monatsbericht oder Jahres-Poster mit „In Meine Bilder“, oder erstelle unten eine Teilen-Karte.</small></div>`
      : `<div class="lgbg">${L.bilder.map((b) => `<button class="lgbi${v && v.id === b.id ? " sel" : ""}" data-act="lgxbopen" data-k="${b.id}">${b.thumb ? `<img src="${b.thumb}" alt="">` : `<span class="ph">${this._gx("gallery", 36, { on: true })}</span>`}<b>${esc(b.name)}</b><small>${esc(arten[b.art] || "Bild")} · ${esc(this._spnDate(b.am))}</small></button>`).join("")}</div>`;
    const viewer = sel ? `<div class="lgt" style="--c:#38bdf8"><h4>${esc(sel.name)}</h4>${v.data ? `<div class="lgposter"><img src="${v.data}" alt="${esc(sel.name)}" style="max-width:100%;border-radius:10px;display:block;margin:0 auto"></div>` : `<div class="mut sm">Lädt …</div>`}
      <div class="gbtns" style="margin-top:12px"><button class="btn2 pri" data-act="lgxbdl" data-k="${sel.id}">${ic("download", 16)} Speichern</button><button class="btn2" data-act="lgxbshare" data-k="${sel.id}">${ic("image", 16)} Teilen</button>${adm ? (v.del ? `<button class="btn2 lgdanger" data-act="lgxbdel" data-k="${sel.id}">Wirklich löschen</button><button class="btn2" data-act="lgxbopen" data-k="${sel.id}">Abbrechen</button>` : `<button class="btn2" data-act="lgxbdelq" data-k="${sel.id}">Löschen</button>`) : ""}</div></div>` : "";
    const mk = adm ? `<div class="lgt" style="--c:#f472b6"><h4>Neu erstellen</h4><div class="lgli"><span><span>Teilen-Karte</span><small>Medaille und Stufe – ohne Namen und ohne Zahlen</small></span><button class="btn2 pri" data-act="lgxbkarte" style="flex:none">Erstellen</button></div></div>` : "";
    return `<div class="lgt" style="--c:#38bdf8"><h4>Meine Bilder${L && !L.err ? ` <small class="mut">${L.bilder.length} von ${L.max}</small>` : ""}</h4>${grid}<small class="lgwn">Liegen in deinem Home Assistant (Ordner strom_waerme/bilder), nur angemeldet abrufbar.</small></div>${viewer}${mk}`;
  }
  _lgBildData(id, cb) {
    this._hass.callWS({ type: "fenster_heizung/bilder_get", bild: id }).then((r) => cb(r.data)).catch(() => this._toast("Bild nicht gefunden"));
  }
  _lg3Act(a, b) {
    const k = b.dataset.k;
    if (a === "lgxbsave") {
      const s = this._spnS();
      if (k === "poster") this._lgBildSave(this._lgPosterSvg().replace('width="100%" style="max-width:420px;display:block;margin:0 auto;border-radius:10px"', 'width="1680" height="2376"'), 1680, 2376, `Jahres-Poster ${new Date().getFullYear()}`, "poster");
      else if (k === "bericht") { const R = this._s3R && this._s3R[(this._modal && this._modal.off) || 0]; if (R) this._lgBildSave(this._s3RepSvg(R).replace('width="100%" style="max-width:380px;display:block;margin:0 auto;border-radius:12px"', 'width="1080" height="1350"'), 1080, 1350, `Monatsbericht ${R.mon || R.ym}`, "bericht"); }
      else if (k === "karte") this._lgBildSave(this._lgKarteSvg(s).replace(/width="100%" style="[^"]*"/, 'width="1080" height="1080"'), 1080, 1080, "Teilen-Karte", "karte");
      return true;
    }
    if (a === "lgxbkarte") { this._lgBildSave(this._lgKarteSvg(this._spnS()).replace(/width="100%" style="[^"]*"/, 'width="1080" height="1080"'), 1080, 1080, "Teilen-Karte", "karte"); return true; }
    if (a === "lgxbopen") { if (this._lgBildV && this._lgBildV.id === k && !this._lgBildV.del) { this._lgBildV = null; this._render(); return true; } this._lgBildV = { id: k, data: "" }; this._render(); this._lgBildData(k, (d) => { if (this._lgBildV && this._lgBildV.id === k) { this._lgBildV.data = d; this._render(); } }); return true; }
    if (a === "lgxbdelq") { if (this._lgBildV) { this._lgBildV.del = true; this._render(); } return true; }
    if (a === "lgxbdel") { this._hass.callWS({ type: "fenster_heizung/bilder_delete", bild: k }).then((r) => { this._lgBilder = r; this._lgBildV = null; this._toast("Gelöscht"); this._render(); }).catch(() => this._toast("Das ging nicht")); return true; }
    if (a === "lgxbdl" || a === "lgxbshare") {
      const go = (data) => fetch(data).then((r) => r.blob()).then((bl) => {
        const name = ((this._lgBilder && this._lgBilder.bilder.find((x) => x.id === k)) || {}).name || "Bild", f = new File([bl], name.replace(/[^\wÄÖÜäöüß .-]/g, "") + ".png", { type: "image/png" });
        if (a === "lgxbshare" && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: name }).then(() => this._lgCount("geteilt")).catch(() => {}); return; }
        const l = document.createElement("a"); l.href = URL.createObjectURL(bl); l.download = f.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 4000);
      });
      if (this._lgBildV && this._lgBildV.id === k && this._lgBildV.data) go(this._lgBildV.data); else this._lgBildData(k, go);
      return true;
    }
    return false;
  }
