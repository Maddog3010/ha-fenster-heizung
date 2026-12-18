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
    if (pg === "start") return this._lgStartP(s, C);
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
    const sub = dev ? "Entwickler-Zugang · alle Extras und Max sind frei" : [mx ? "Sponsor Max" : "Sponsor", s.since ? "seit " + this._spnDate(s.since) : "", s.days != null ? `noch ${Math.max(0, s.days)} Tage` : ""].filter(Boolean).join(" · ");
    this._tm2LgFlag = true; const dsc = this._tm2WaDisc("heart", 46); this._tm2LgFlag = false;
    return `<div class="tmw tm2 ${land ? "land" : "port"}${land && window.innerHeight < 700 ? " short" : ""} tm2lg sz-${esc(this._tmC().size)}"><div class="tm2main">
      <header class="tmh tm2h tm2lgh${mx || dev ? " mx" : ""}" data-v="lg"><span class="tm2lgd">${dsc}</span><div class="tmht"><b>Sponsor-Lounge</b><span>${esc(sub)}</span></div>${this._tm2LgChips(s)}<button class="tm2lgdone" data-act="lgxback">${ic("check", 18)}<span>Fertig</span></button></header>
      ${tabs}<div class="tmbody tm2lgb"><div class="sxw stow lgw lgv2 lgdesk tm2lgw">${inner}</div></div></div></div>`;
  }
