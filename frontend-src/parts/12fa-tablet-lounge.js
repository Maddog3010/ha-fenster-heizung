  /* ================= Sponsor-Lounge als Tablet-Modul (neue Optik, nur Tablet-Modus) =================
     Im Tablet-Modus mit neuer Optik (_tmOn und _tm2On) und mit freigeschalteter Lounge ersetzt dieser Rahmen die Seitenleiste der Lounge:
     Kopfband in Rosé bis Gold mit Rang, Laufzeit und Neuheiten, darunter die Reiterleiste mit runden Bildern, darunter die Seite.
     Die Seiten selbst sind die der Lounge (gleiche Daten, gleiche Schalter, gleiche Aktionen), nur mit Scheiben statt Symbolen und
     im Glas-Stil der anderen Module. Handy, Rechner und „wie bisher“ bleiben unverändert; ohne Schlüssel bleibt der Sponsor-Bereich wie er ist. */
  static TM2LG_D = { lounge: "heart", heartGem: "heart", beta: "spark", coach: "sliders", crown: "crown", vote: "vote", chat: "chat", trophy: "trophy", palette2: "palette", gallery: "gallery", key: "key",
    bolt: "strom", forecast: "fc", pvRoof: "einsp", house: "house", sun: "sunrise", shield: "shield", thermo: "thermo", humidity: "wasser", euro: "euro", tvset: "tab", hourglass: "hourglass", roadmap: "road", sprout: "sprout", target: "target", link: "link" };
  static TM2LG_XD = { ef: "strom", early: "fc", coach: "einsp", report: "doc", look: "palette", bilder: "gallery", brief: "sunrise", poster: "house", autopilot: "zaehler", waechter: "shield", woche: "fc", heizplan: "thermo", wk: "wasser", hk: "euro", tb: "tab", beta: "beta", supp: "chat", m0: "house" };
  static TM2LG_XC = { ef: "#fbbf24", early: "#60a5fa", coach: "#34d399", report: "#2dd4bf", look: "#e879f9", bilder: "#38bdf8", brief: "#fbbf24", poster: "#f472b6", autopilot: "#2dd4bf", waechter: "#f87171", woche: "#60a5fa", heizplan: "#fb923c", wk: "#38bdf8", hk: "#fbbf24", tb: "#a78bfa", beta: "#34d399", supp: "#38bdf8", m0: "#2dd4bf" };
  _tm2LgXD(id, ico) { return this.constructor.TM2LG_XD[id] || this.constructor.TM2LG_D[ico] || "sliders"; }
  _tm2LgXC(id) { return this.constructor.TM2LG_XC[id] || "#a78bfa"; }
  _tm2LgOn(s) { return !!(s && s.active && this._tmOn() && this._tm2On()); }
  /* Während die Lounge im Tablet-Rahmen gezeichnet wird, kommen die Symbole der Lounge als runde Scheiben */
  _tm2LgGx(k, s) { const d = this._tm2LgFlag && this.constructor.TM2LG_D[k]; return d ? this._tm2WaDisc(d, Math.round(Math.max(26, s * 1.2))) : null; }
  _tm2LgPg(s, C) {
    const pg = this._lgPg(), { mx, dev } = C;
    if (pg === "start") return this._tm2LgStart(s, C);
    if (pg === "extras") return this._lgExtrasP(s, C);
    if (pg === "neu") return this._lgNeuDesk(s, C);
    if (pg === "mitreden") return this._lgMitrDesk(s, C);
    if (pg === "erfolge") return this._lgErfDesk(s, C);
    if (pg === "bilder") return this._lgBilderPage(s, C);
    if (pg === "support") return this._lgSupDesk(s, C);
    if (pg === "max") return mx || dev ? this._lgMaxDesk(s) : this._lgMaxMuster(s, C);
    if (pg === "look") return `${this._lgLookPrev(s, C)}${C.b4b}${this._lgVitrineCard(s, C)}${this._lgLookKarten(C)}`;
    return this._lgKonto(s, C);
  }
  /* Start wie in der Vorschau: oben Szene und Laufzeit-Ring nebeneinander, darunter Neu für dich, Deine Wirkung und Dein Rang, darunter der Schnellzugriff */
  _tm2LgRang() {
    const D = this._lgErf;
    if (!D) { this._lgErfLoad(false); return `<div class="lgt lgrkc" style="--c:#fbbf24"><h4>Dein Rang</h4><small class="mut">Lädt …</small></div>`; }
    const R = D.rang, RK = this.constructor.LG_RANKS;
    if (!R || !RK[R.i]) return `<div class="lgt lgrkc" style="--c:#fbbf24"><h4>Dein Rang</h4><small class="mut">Gerade nicht erreichbar.</small></div>`;
    const nf = new Intl.NumberFormat("de-DE"), prog = R.next ? Math.max(0, Math.min(1, (D.punkte - R.ab) / Math.max(1, R.next_ab - R.ab))) : 1;
    return `<div class="lgt lgrkc" style="--c:${RK[R.i][2]}"><h4>Dein Rang</h4><button class="lgrkb" data-act="lgxpg" data-k="erfolge"><span class="lgrki">${this._lgRank(R.i, 76)}</span><span class="n"><b>Rang ${R.i + 1} · ${esc(RK[R.i][0])}</b><span class="lgebar"><i style="width:${Math.round(prog * 100)}%"></i></span><small>${nf.format(D.punkte)} Punkte${R.next ? ` · ${esc(R.next)} ab ${nf.format(R.next_ab)}` : " · höchster Rang"}</small></span></button></div>`;
  }
  _tm2LgStart(s, C) {
    const { mx, dev, first, nw } = C, sup = this._supS().unread || 0, col = mx || dev ? "mx" : "";
    const sub = [nw.fresh ? `${nw.fresh} ${nw.fresh === 1 ? "Neuheit" : "Neuheiten"} seit deinem letzten Besuch` : nw.early.length ? `${nw.early.length} ${nw.early.length === 1 ? "Vorabversion" : "Vorabversionen"} für dich vor allen anderen` : "Alles, was du nutzt, bleibt frei – deine Extras kommen obendrauf",
      dev ? "Entwickler-Zugang: alle Extras und Max sind frei" : s.max_ended ? `Max ist am ${esc(this._spnDate(s.max_ended))} ausgelaufen, Sponsor gilt weiter` : ""].filter(Boolean).join(" · ");
    const hero = `<div class="lgh8 ${col}"><div class="lgh8s">${this._lgScene2(mx || dev ? "max" : "sponsor", 760, 230)}</div><div class="lgh8t"><small class="lghi" data-act="lgxegg" data-k="logo7">${first ? `Hallo ${esc(first)} ` : "Hallo "}${mx || dev ? `<span class="lggd">★</span>` : "♥"}</small><h2>Danke, dass du Strom &amp; Wärme trägst.</h2><p>${esc(sub)}</p>
      <div class="lgbtns"><button class="btn2 lgpk" data-act="lgxpg" data-k="neu">Was ist neu?</button><button class="btn2 lgsupb" data-act="lgxpg" data-k="support">${ic("chat", 16)} Support${sup ? ` <i class="supdot in">${sup}</i>` : ""}</button></div></div></div>`;
    const L = this._lgExtraList(s, C).filter((e) => !e.locked && !["beta", "supp", "look", "bilder", "ef", "early"].includes(e.id)).slice(0, 3);
    const quick = `<div class="lgqh"><h4>Deine Extras – Schnellzugriff</h4><button class="lnk" data-act="lgxpg" data-k="extras">Alle Extras ›</button></div><div class="lgxgrid q">${L.map((e) => this._lgXTile(e, C, true)).join("")}</div>`;
    return `<div class="tm2lgtop">${hero}${this._lgRingCard(s, C)}</div><div class="lgr3 tm2lgmid">${this._lgNeuKurz(s)}${this._lgWirkung(s)}${this._tm2LgRang()}</div>${quick}${C.up}`;
  }
  _tm2LgChips(s) {
    const mk = (a, b) => `<i><u>${a}</u>${b}</i>`, D = this._lgErf, R = D && D.rang ? D.rang : null, RK = this.constructor.LG_RANKS, nw = this._lgNew(), out = [];
    if (R && RK[R.i]) out.push(mk("Rang", `${R.i + 1} · ${esc(RK[R.i][0])}`));
    if (s.days != null && s.state !== "dev") out.push(mk("Laufzeit", `${Math.max(0, s.days)} ${s.days === 1 ? "Tag" : "Tage"}`));
    if (nw.fresh) out.push(mk("Neu", String(nw.fresh)));
    return out.length ? `<span class="tm2hc">${out.join("")}</span>` : "";
  }
  /* Rahmen: Kopfband, Reiterleiste, Seite. Die Seite wird mit gesetztem Merker gezeichnet, damit _gx und _lgHead die Tablet-Fassung liefern */
  _tm2LgHtml(s, sw) {
    this._lgErfBesuch(); this._lgEggInit(); this._lgGeraet();
    this._tm2LgFlag = true;
    let inner = "", tabs = "";
    try {
      inner = this._lgIn(s, sw);
      const cur = this._lgPg(), N = this.constructor.LG_PGN;
      tabs = `<nav class="tm2lgp" aria-label="Seiten der Lounge">${this.constructor.LG_PG.filter((p) => p[4]).map(([k, , , ico]) => {
        const n = this._lgPgDot(k);
        return `<button class="${k === cur ? "sel" : ""}${k === "max" ? " mx" : ""}" data-act="lgxpg" data-k="${k}" aria-pressed="${k === cur}">${this._gx(ico, 24, { on: true })}<b>${esc(N[k] || k)}</b>${n ? `<i class="sdot">${n}</i>` : ""}</button>`;
      }).join("")}</nav>`;
    } finally { this._tm2LgFlag = false; }
    const mx = s.tier === "max", dev = s.state === "dev", land = this._tm2Land();
    const nav = this._tm2Nav(land);   /* Leiste bleibt sichtbar, Lounge ist dort markiert */
    const sub = dev ? "Entwickler-Zugang · alle Extras und Max sind frei" : [mx ? "Sponsor Max" : "Sponsor", s.since ? "seit " + this._spnDate(s.since) : "", s.days != null ? `noch ${Math.max(0, s.days)} Tage` : ""].filter(Boolean).join(" · ");
    this._tm2LgFlag = true; const dsc = this._tm2WaDisc("heart", 46); this._tm2LgFlag = false;
    return `<div class="tmw tm2 ${land ? "land" : "port"}${land && window.innerHeight < 700 ? " short" : ""} tm2lg sz-${esc(this._tmC().size)}">${land ? nav : ""}<div class="tm2main">
      <header class="tmh tm2h tm2lgh${mx || dev ? " mx" : ""}" data-v="lg"><span class="tm2lgd">${dsc}</span><div class="tmht"><b>Sponsor-Lounge</b><span>${esc(sub)}</span></div>${this._tm2LgChips(s)}<button class="tm2lgdone" data-act="lgxback">${ic("check", 18)}<span>Fertig</span></button></header>
      ${tabs}<div class="tmbody tm2lgb"><div class="sxw stow lgw lgv2 lgdesk tm2lgw">${inner}</div></div></div>${land ? "" : nav}</div>`;
  }
