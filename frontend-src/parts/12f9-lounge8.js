  /* ================= Sponsor-Lounge 2.0 · Gestaltung nach Konzept (Fassung 4) =================
     Am Rechner: links eine gruppierte Leiste (LOUNGE · MITMACHEN · DU) mit Konto-Karte, rechts die Seite mit Brotkrumen und Seitenkopf.
     Am Handy bleiben die Seiten Reiter oben. Start, Extras und Erfolge bekommen die Kachel-Gestaltung aus dem Konzept. */
  static LG_GRP = [["Lounge", ["start", "neu", "extras", "max"]], ["Mitmachen", ["mitreden", "support"]], ["Du", ["erfolge", "look", "bilder", "konto"]]];
  static LG_PGN = { start: "Start", neu: "Neu für dich", extras: "Extras", max: "Max-Cockpit", mitreden: "Mitreden", support: "Support", erfolge: "Erfolge", look: "Abzeichen & Aussehen", bilder: "Meine Bilder", konto: "Konto" };
  /* Zahl am Menüpunkt (neue Einträge, offene Vorschläge, ungelesene Nachrichten, neue Erfolge) */
  _lgPgDot(k) {
    const nw = this._lgNew();
    if (k === "neu") return nw.fresh || 0;
    if (k === "support") return this._supS().unread || 0;
    if (k === "erfolge") return this._lgErf && this._lgErf.neu ? this._lgErf.neu.length : 0;
    if (k === "max") return this._lgMxOpenN ? this._lgMxOpenN() : 0;
    if (k === "mitreden") return this._lgWishNew ? this._lgWishNew() : 0;
    return 0;
  }
  _lgKontoCard(s) {
    const mx = s.tier === "max", dev = s.state === "dev", first = dev ? "Entwickler" : (s.name || "").split(" ")[0] || "Sponsor", col = mx || dev ? "#fbbf24" : "#f472b6";
    const D = this._lgErf, R = D && D.rang ? D.rang : null, RK = this.constructor.LG_RANKS;
    const tier = dev ? "Entwickler-Zugang" : `${mx ? "★ Sponsor Max" : "♥ Sponsor"}${s.days != null ? ` · noch ${Math.max(0, s.days)} Tage` : ""}`;
    const rang = R ? `Rang ${R.i + 1} · ${esc(RK[R.i][0])} · ${esc(new Intl.NumberFormat("de-DE").format(D.punkte))} P.` : "";
    return `<button class="lgacc" style="--c:${col}" data-act="lgxpg" data-k="konto" aria-label="Konto"><span class="lgaci">${this._gx(mx || dev ? "crown" : "heartGem", 34, { on: true })}</span><span class="n"><b>${esc(first)}</b><small>${tier}</small>${rang ? `<small>${rang}</small>` : ""}</span></button>`;
  }
  _lgSide(s) {
    const cur = this._lgPg(), G = this.constructor.LG_GRP, N = this.constructor.LG_PGN, pgs = Object.fromEntries(this.constructor.LG_PG.map((p) => [p[0], p]));
    return `<aside class="lgside" aria-label="Seiten der Lounge">${this._lgKontoCard(s)}${G.map(([g, ks]) => `<div class="lgsg"><h5>${g}</h5>${ks.map((k) => {
      const p = pgs[k]; if (!p || !p[4]) return ""; const n = this._lgPgDot(k);
      return `<button class="lgsb ${k === cur ? "sel" : ""}${k === "max" ? " mx" : ""}" data-act="lgxpg" data-k="${k}" aria-current="${k === cur ? "page" : "false"}">${this._gx(p[3], 22, { on: true, lvl: 80 })}<b>${N[k]}</b>${n ? `<i class="sdot">${n}</i>` : ""}</button>`;
    }).join("")}</div>`).join("")}</aside>`;
  }
  /* Seitenkopf: Brotkrumen, Symbol, Titel und (je Seite) Filter rechts */
  _lgHead(s, right = "") {
    if (this._tm2LgFlag) return right ? `<div class="tm2lgbar">${right}</div>` : "";
    const pg = this._lgPg(), p = this.constructor.LG_PG.find((x) => x[0] === pg), N = this.constructor.LG_PGN;
    return `<div class="lgcr"><button class="lnk" data-act="lgxpg" data-k="start">Lounge</button> › <b>${N[pg]}</b></div><div class="lgph"><span class="lgphi">${this._gx(p[3], 30, { on: true, lvl: 85 })}</span><h2>${N[pg]}</h2>${right ? `<span class="lgphr">${right}</span>` : ""}</div>`;
  }
  /* ---- Extras als Kacheln: jedes Extra mit Zustand und Schalter, Filter Alle / An / Aus / Neu / Max ---- */
  _lgExtraList(s, C) {
    const { P, mx, dev, bc } = C, ok = mx || dev, RP = this._s3R && this._s3R[-1], bi = this._lgBilder && this._lgBilder.bilder ? this._lgBilder.bilder.length : null;
    const q = this._mqx || {}, tips = this._s3C && this._s3C.tips ? this._s3C.tips.length : 0, yr = new Date().getFullYear(), dez = new Date().getMonth() === 11;
    const on = (b, t) => ({ on: !!b, sub: (b ? "an" : "aus") + (t ? " · " + t : "") });
    const E = [
      { id: "ef", g: "sp", n: "Hausfluss · Modul 19", ico: "bolt", ...on(this._mdState().on.ef === true, "HD-Bilder, Themen"), sw: ["labtog", "ef"] },
      { id: "early", g: "sp", n: "Vorabversionen zuerst", ico: "forecast", ...on(P.early, "neue Labs 14 Tage früher"), sw: ["spnearly", ""] },
      { id: "coach", g: "sp", n: "Energie-Coach", ico: "pvRoof", ...on(P.coach !== false, tips ? `${tips} Tipps diese Woche` : "Montag 3 Tipps"), sw: ["lgxcoach", ""] },
      { id: "report", g: "sp", n: "Monatsbericht", ico: "house", ...on(P.report !== false, RP && RP.mon ? `${RP.mon} fertig` : "Bild zum Teilen"), sw: ["lgxreport", ""] },
      { id: "look", g: "sp", n: "Farbverlauf & Uhr-Stile", ico: "palette2", on: true, sub: `${P.grad && P.grad !== "none" ? "Verlauf " + P.grad : "ohne Verlauf"} · Uhr ${P.clock || "standard"}`, open: "look" },
      { id: "bilder", g: "sp", n: "Meine Bilder", ico: "gallery", on: true, neu: true, sub: bi == null ? "gespeicherte Bilder" : `${bi} ${bi === 1 ? "Bild" : "Bilder"} gespeichert`, open: "bilder" },
      { id: "brief", g: "mx", n: "Morgen-Briefing", ico: "sun", ...on(bc.on, bc.on ? `${bc.time || "06:30"}${bc.evening ? ", Abend an" : ""}` : "eine Meldung am Morgen"), sw: ["lgxbon1", ""], dis: !this._lgB || !this._lgB.cfg },
      { id: "poster", g: "mx", n: `Jahres-Poster ${yr}`, ico: "house", on: true, sub: dez ? "fertig · Vorschau" : "ab 1. Dezember fertig", act: ["lgxposter", ""] },
      { id: "autopilot", g: "mx", n: "Haus-Autopilot", ico: "coach", on: true, sub: q.props ? `Vorschläge · ${q.props.length || 0}` : "Vorschläge", open: "max", wait: !!(this._lgMxOpenN && this._lgMxOpenN()) },
      { id: "waechter", g: "mx", n: "Wächter", ico: "shield", on: true, sub: "nachts Fenster-Prüfung", open: "max" },
      { id: "woche", g: "mx", n: "Woche voraus", ico: "forecast", on: true, sub: "braucht Wetter-Entität", open: "max" },
      { id: "heizplan", g: "mx", n: "Heizplan-Assistent", ico: "thermo", on: true, sub: "Vorschläge", open: "max" },
      { id: "wk", g: "mx", n: "Wohnklima-Zeugnis", ico: "humidity", ...on(P.mx_wk, ""), sw: ["mqxtog", "wk"], neu: true },
      { id: "hk", g: "mx", n: "Heizkosten je Raum", ico: "euro", ...on(P.mx_hk, ""), sw: ["mqxtog", "hk"], neu: true },
      { id: "tb", g: "mx", n: "Wand-Tablet-Extras", ico: "tvset", ...on(P.mx_tb, ""), sw: ["mqxtog", "tb"], neu: true },
      { id: "beta", g: "mx", n: "Beta sofort", ico: "beta", on: true, sub: "immer an für Max", info: true },
      { id: "supp", g: "mx", n: "Support bevorzugt", ico: "chat", on: true, sub: "Antwort meist am selben Tag", open: "support" },
      { id: "m0", g: "mx", n: "Haus & Grundriss-Addons", ico: "house", on: true, neu: true, sub: "Belegung, Zeitreise, WLAN, Leitungen", act: ["lgxex", "m0"] }];
    return E.map((e) => ({ ...e, locked: e.g === "mx" && !ok }));
  }
  _lgXTile(e, C, quick) {
    const main = e.open ? `data-act="lgxpg" data-k="${e.open}"` : e.act ? `data-act="${e.act[0]}" data-k="${e.act[1]}"` : e.sw && !e.locked && !quick ? "" : e.locked ? `data-act="lgxex" data-k="m0"` : "";
    const dot = `<i class="lgdot ${e.locked ? "lock" : e.wait ? "wait" : e.on ? "on" : ""}"></i>`;
    const body = `<span class="lgxi">${this._tm2LgFlag ? this._tm2WaDisc(this._tm2LgXD(e.id, e.ico), 40) : this._gx(e.ico, 30, { on: !e.locked, lvl: 80 })}</span><span class="n"><b>${esc(e.n)}${e.neu ? ` <em class="lgtag neu">NEU</em>` : ""}</b><small>${dot}${esc(e.locked ? "★ Sponsor Max" : e.sub)}</small></span>`;
    const sw = !quick && e.sw && !e.locked ? C.sw(e.sw[0], e.on, e.n, e.sw[1], e.dis) : "";
    return `<div class="lgxk${e.locked ? " lock" : ""}"${this._tm2LgFlag ? ` style="--c:${this._tm2LgXC(e.id)}"` : ""}>${main ? `<button class="lgxm" ${main}>${body}</button>` : `<span class="lgxm">${body}</span>`}${sw}</div>`;
  }
  _lgExtrasP(s, C) {
    const f = this._lgXF || "alle", L = this._lgExtraList(s, C);
    const show = (e) => f === "alle" || (f === "an" && e.on && !e.locked) || (f === "aus" && !e.on && !e.locked) || (f === "neu" && e.neu) || (f === "max" && e.g === "mx");
    const cnt = { alle: L.length, an: L.filter((e) => e.on && !e.locked).length, aus: L.filter((e) => !e.on && !e.locked).length, neu: L.filter((e) => e.neu).length, max: L.filter((e) => e.g === "mx").length };
    const chips = [["alle", "Alle"], ["an", "An"], ["aus", "Aus"], ["neu", "Neu"], ["max", "★ Max"]].map(([k, t]) => `<button class="lgch ${f === k ? "sel" : ""}" data-act="lgxxf" data-k="${k}">${t} ${cnt[k]}</button>`).join("");
    const grp = (g, t) => { const R = L.filter((e) => e.g === g && show(e)); return R.length ? `<h5 class="lgxg ${g}">${t} · ${R.length}</h5><div class="lgxgrid">${R.map((e) => this._lgXTile(e, C)).join("")}</div>` : ""; };
    return `${this._lgHead(s, `<span class="lgchs">${chips}</span>`)}${grp("sp", "♥ Sponsor")}${grp("mx", "★ Sponsor Max")}
      <small class="lgwn lgfine">Jedes Extra meldet sich selbst an (Extras-Register im Kern): Name, Stufe, Zustand, Schalter, „Öffnen“. Neue Extras und Addons erscheinen hier ohne Änderung an der Lounge.</small>`;
  }
  /* Neu für dich (kurz): die drei neuesten Versionen mit Freigabe je Stufe, dazu erfüllte Wünsche */
  _lgNeuKurz(s) {
    const tier = s.tier, REL_ = this._lgRelFor(tier), nw = this._lgNew(), kanal = (v) => (/n\d+$/.test(v) ? "next" : /b\d+$/.test(v) ? "beta" : "stable");
    const add = (d, n) => { try { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return x.toLocaleDateString("de-DE", { day: "numeric", month: "numeric" }); } catch (_) { return d; } };
    const dd = (d) => { try { return new Date(d + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric" }); } catch (_) { return d; } };
    const rows = REL_.slice(0, 3).map((r, i) => {
      const k = kanal(r.v), nm = k === "next" ? "next" : k === "beta" ? "Beta" : "Version", who = k === "stable" ? "für alle" : k === "next" ? "nur Sponsor Max" : tier === "max" ? `für dich sofort · Sponsoren ab ${add(r.d, 3)}` : `für dich ab ${add(r.d, 3)}`;
      const ico = k === "next" ? "crown" : k === "beta" ? "beta" : "roadmap", tag = i === 0 && nw.fresh ? `<em class="lgtag neu">NEU</em>` : k === "next" ? `<em class="lgtag mx">MAX</em>` : "";
      return `<div class="r">${this._gx(ico, 30, { on: true, lvl: 80 })}<span class="n"><b>${nm} ${esc(r.v)}</b><small>${dd(r.d)} · ${who}</small></span>${tag}</div>`;
    }).join("");
    return `<div class="lgt lgnew" id="lgnew" style="--c:#fbbf24"><h4>Neu für dich</h4><div class="lgnk">${rows || `<small class="mut">Noch nichts Neues.</small>`}</div><button class="lnk" data-act="lgxpg" data-k="neu" style="margin-top:8px">Alle ansehen ›</button></div>`;
  }
  /* ---- Start: Szene mit Begrüßung, drei Karten, Schnellzugriff auf die eigenen Extras ---- */
  _lgStartP(s, C) {
    const { mx, dev, first, nw } = C, sup = this._supS().unread || 0, col = mx || dev ? "mx" : "";
    const sub = [nw.fresh ? `${nw.fresh} ${nw.fresh === 1 ? "Neuheit" : "Neuheiten"} seit deinem letzten Besuch` : nw.early.length ? `${nw.early.length} ${nw.early.length === 1 ? "Vorabversion" : "Vorabversionen"} für dich vor allen anderen` : "Alles, was du nutzt, bleibt frei – deine Extras kommen obendrauf",
      dev ? "Entwickler-Zugang: alle Extras und Max sind frei" : s.max_ended ? `Max ist am ${esc(this._spnDate(s.max_ended))} ausgelaufen, Sponsor gilt weiter` : ""].filter(Boolean).join(" · ");
    const hero = `<div class="lgh8 ${col}"><div class="lgh8s">${this._lgScene2(mx || dev ? "max" : "sponsor", 760, 230)}</div><div class="lgh8t"><small class="lghi" data-act="lgxegg" data-k="logo7">${first ? `Hallo ${esc(first)} ` : "Hallo "}${mx || dev ? `<span class="lggd">★</span>` : "♥"}</small><h2>Danke, dass du Strom &amp; Wärme trägst.</h2><p>${sub}</p>
      <div class="lgbtns"><button class="btn2 lgpk" data-act="lgxpg" data-k="neu">Was ist neu?</button><button class="btn2 lgsupb" data-act="lgxpg" data-k="support">${ic("chat", 16)} Support${sup ? ` <i class="supdot in">${sup}</i>` : ""}</button></div></div></div>`;
    const L = this._lgExtraList(s, C).filter((e) => !e.locked && e.id !== "beta" && e.id !== "supp" && e.id !== "look" && e.id !== "bilder" && e.id !== "ef" && e.id !== "early").slice(0, 6);
    const quick = `<div class="lgqh"><h4>Deine Extras – Schnellzugriff</h4><button class="lnk" data-act="lgxpg" data-k="extras">Alle Extras ›</button></div><div class="lgxgrid q">${L.map((e) => this._lgXTile(e, C, true)).join("")}</div>`;
    return `${hero}<div class="lgr3">${this._lgRingCard(s, C)}${this._lgNeuKurz(s)}${this._lgWirkung(s)}</div>${quick}${C.up}${this._lgMond()}`;
  }
  /* ---- Erfolge am Rechner: Rang, Challenge und Zuletzt erreicht nebeneinander, Fast geschafft, Bereichs-Reiter, Plaketten-Raster ---- */
  _lgErfDesk(s, C) {
    const D = this._lgErf, adm = this._admin();
    if (!D) { this._lgErfLoad(false); return `${this._lgHead(s)}<div class="lgt"><div class="mut sm">Lädt …</div></div>`; }
    if (D.err && !D.liste.length) return `${this._lgHead(s)}<div class="lgt"><div class="mut sm">Die Erfolge sind gerade nicht erreichbar.</div></div>`;
    const R = D.rang, RK = this.constructor.LG_RANKS, by = Object.fromEntries(D.liste.map((e) => [e.id, e])), f = this._lgEF || "alle", kat = this._lgEK == null ? -1 : this._lgEK;
    const nf = new Intl.NumberFormat("de-DE"), prog = R.next ? Math.max(0, Math.min(1, (D.punkte - R.ab) / Math.max(1, R.next_ab - R.ab))) : 1;
    const erreicht = D.liste.filter((e) => e.s > 0).length, stufen = D.liste.reduce((a, e) => a + (e.s || 0), 0), stMax = D.liste.reduce((a, e) => a + (e.stufen ? 4 : 1), 0);
    const rank = `<div class="lgt lgrk" style="--c:${RK[R.i][2]}"><div class="lgrki" data-act="lgxegg" data-k="emb">${this._lgRank(this._lgEmbI == null ? R.i : this._lgEmbI, 92)}</div><div class="n"><small class="mut">Dein Lounge-Rang</small><b>Rang ${R.i + 1} · ${esc(RK[R.i][0])}</b>
      <span class="lgebar"><i style="width:${Math.round(prog * 100)}%"></i></span><span class="lgrkr"><small>${nf.format(D.punkte)} Punkte</small><small>${R.next ? `${esc(R.next)} ab ${nf.format(R.next_ab)}` : "höchster Rang"}</small></span>
      <small class="mut">${erreicht} von ${D.gesamt} Erfolgen · ${stufen} von ${stMax} Stufen</small>${D.pause ? `<small class="lgwarn">${D.pause} Punkte warten auf die Verlängerung – sie werden dann gutgeschrieben.</small>` : ""}</div></div>`;
    const ce = D.challenge && by[D.challenge.id];
    const chal = ce ? (() => { const n = this._lgErfNext(ce), c = D.challenge; return `<div class="lgt lgch8" style="--c:#fb7185"><h4>${this._gx("target", 16)} Challenge des Monats</h4><b>${esc(c.text || ce.name)}</b>${n ? `<span class="lgebar"><i style="width:${Math.round(n.p * 100)}%"></i></span><span class="lgrkr"><small>${esc(String(Math.floor(n.w)))} von ${esc(String(n.nx))}</small><small>${esc(ce.te || "")}</small></span>` : ""}<small class="mut">+${c.punkte || 15} Punkte bei Erreichen</small></div>`; })()
      : `<div class="lgt lgch8" style="--c:#fb7185"><h4>${this._gx("target", 16)} Challenge des Monats</h4><small class="mut">Gerade keine Challenge aktiv.</small></div>`;
    const nw = (D.neu || []).map((i) => by[i]).filter(Boolean).slice(0, 3);
    const rec = `<div class="lgt lgzu" style="--c:#fbbf24"><h4>Zuletzt erreicht</h4>${nw.length ? nw.map((e) => `<button class="lgzr" data-act="lgxerf" data-k="${e.id}">${this._lgErfPlq(e, 38)}<span><b>${esc(e.name)}${e.stufen ? ` · ${esc(this.constructor.LG_TIER[this._lgErfTier(e)][0])}` : ""}</b></span></button>`).join("") : `<small class="mut">Noch nichts – dein erster Erfolg kommt bald.</small>`}</div>`;
    const fast = D.liste.filter((e) => e.messbar && e.s > 0 && e.s < (e.stufen ? 4 : 1)).concat(D.liste.filter((e) => e.messbar && e.s === 0)).map((e) => ({ e, n: this._lgErfNext(e) })).filter((x) => x.n).sort((a, b) => b.n.p - a.n.p).slice(0, 3);
    const fa = fast.length ? `<div class="lgt lgfa" style="--c:#fbbf24"><h4>Fast geschafft</h4><div class="lgfg">${fast.map(({ e, n }) => `<button class="lgfr" data-act="lgxerf" data-k="${e.id}">${this._lgErfPlq(e, 46)}<span class="n"><b>${esc(e.name)}${e.stufen ? ` · ${esc(this.constructor.LG_TIER[["b", "s", "g", "p"][Math.min(3, e.s)]][0])}` : ""}</b><span class="lgebar"><i style="width:${Math.round(n.p * 100)}%"></i></span><small>${esc(nf.format(Math.floor(n.w)))} von ${esc(nf.format(n.nx))}</small></span></button>`).join("")}</div></div>` : "";
    const chips = [[-1, "Alle"], ...D.kategorien.map(([n], i) => [i, n.replace(/ &amp; /g, " & ").split(" ")[0]])].map(([k, t]) => `<button class="lgch ${kat === k ? "sel" : ""}" data-act="lgxek" data-k="${k}">${esc(t)}</button>`).join("");
    const L = D.liste.filter((e) => (kat < 0 || e.kat === kat) && (f === "alle" || (f === "erreicht" ? e.s > 0 : e.s < (e.stufen ? 4 : 1))));
    const plq = (e) => `<button class="lgpl${e.s ? "" : " off"}" data-act="lgxerf" data-k="${e.id}">${this._lgErfPlq(e, 64)}<b>${esc(e.name)}</b><small>${e.stufen && e.s ? esc(this.constructor.LG_TIER[this._lgErfTier(e)][0]) : e.s ? "erreicht" : e.messbar ? "offen" : "noch nicht gemessen"}</small>${e.stufen ? `<span class="lgpips">${[1, 2, 3, 4].map((i) => `<i class="${e.s >= i ? "on" : ""}"></i>`).join("")}</span>` : ""}</button>`;
    const filt = `<span class="lgchs">${[["alle", "Alle"], ["erreicht", `Erreicht ${erreicht}`], ["offen", "Offen"]].map(([k, t]) => `<button class="lgch ${f === k ? "sel" : ""}" data-act="lgxerff" data-k="${k}">${t}</button>`).join("")}</span>`;
    const raster = `<div class="lgpg8"><div class="lgchs lgkat">${chips}</div><div class="lgplg">${L.map(plq).join("") || `<small class="mut">Hier ist nichts.</small>`}</div></div>`;
    const bon = D.bonus && D.bonus.punkte ? `<div class="lgt" style="--c:#fbbf24"><h4>${this._gx("hourglass", 16)} Bonus aus deiner Geschichte</h4><div class="lgli"><span><span>+${D.bonus.punkte} Punkte</span><small>einmalig aus dem vorhandenen Verlauf · nur Punkte, keine Plaketten</small></span></div></div>` : "";
    const P = s.saved_prefs || s.prefs || {}, vi = (P.vitrine || []).map((i) => by[i]).filter((e) => e && e.s > 0);
    const vitr = vi.length ? `<div class="lgt" style="--c:#a78bfa"><h4>Vitrine</h4><div class="lgvit">${vi.map((e) => `<button data-act="lgxerf" data-k="${e.id}" aria-label="${esc(e.name)}">${this._lgErfPlq(e, 64)}<small>${esc(e.name)}</small></button>`).join("")}</div></div>` : "";
    return `${this._lgHead(s, filt)}<div class="lgr3 e">${rank}${chal}${rec}</div>${this._lgRgCard()}${fa}${raster}<div class="lgr3 w">${bon}${vitr}</div>${this._lgRaetselBereich(D)}${this._lgGeheimCard(D)}<small class="lgwn lgfine">Gezählt wird ab ${esc(D.start ? this._spnDate(D.start) : "heute")} aus deinen eigenen Daten – nichts wird gesendet. ${D.messbar} von ${D.gesamt} Erfolgen werden schon gemessen.</small>`;
  }
  /* ---- Mitreden am Rechner: Wunsch-Board mit Stimmen und Filtern, rechts Was kommt und Idee einreichen ---- */
  _lgMitrDesk(s, C) {
    const W = this._lgWish;
    if (!W) { this._lgWishLoad(false); return `${this._lgHead(s)}<div class="lgt"><div class="mut sm">Lädt …</div></div>`; }
    const adm = this._admin(), mine = new Set(W.mine || []), mx = !!W.max, f = this._lgWF || "beliebt", open = this._lgWI || !W.wishes.length;
    const F = [["beliebt", "Beliebt", () => true], ["neu", "Neu", () => true], ["geplant", "Geplant", (w) => w.status === "geplant" || w.status === "arbeit"], ["erschienen", "Erschienen", (w) => w.status === "umgesetzt"], ["meine", "Meine", (w) => mine.has(w.id)]];
    const cur = F.find((x) => x[0] === f) || F[0];
    const L = W.wishes.filter(cur[2]).slice().sort(f === "neu" ? (x, y) => String(y.ts || "").localeCompare(String(x.ts || "")) || y.votes - x.votes : (x, y) => (x.status === "umgesetzt") - (y.status === "umgesetzt") || y.votes - x.votes);
    const lab = { offen: "OFFEN", arbeit: "IN ARBEIT", geplant: "GEPLANT", umgesetzt: "ERSCHIENEN" }, dm = (d) => { try { return new Date(d + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "numeric" }); } catch (_) { return d; } };
    const rows = L.map((w) => `<div class="lgwr"><button class="lgwv${mine.has(w.id) ? " on" : ""}" data-act="lgxwv" data-k="${esc(w.id)}" aria-pressed="${mine.has(w.id)}" aria-label="Dafür stimmen" ${w.status !== "umgesetzt" && adm ? "" : "disabled"}><i>▲</i><b>${w.votes}</b></button><span class="n"><b>${esc(w.text)}</b><small>${[mine.has(w.id) ? "deine Stimme" : w.votes === 1 ? "1 Punkt" : w.votes + " Punkte", f === "neu" && w.ts ? "eingereicht " + dm(w.ts) : ""].filter(Boolean).join(" · ")}</small></span><em class="lgst ${w.status}">${lab[w.status] || ""}${w.status === "umgesetzt" && w.done_in ? " " + esc(w.done_in) : ""}</em></div>`).join("");
    const chips = F.map(([k, t]) => `<button class="lgch ${f === k ? "sel" : ""}" data-act="lgxwf2" data-k="${k}">${t}</button>`).join("");
    const board = `<div class="lgt" style="--c:#a78bfa"><h4>${this._gx("vote", 16)} Wunsch-Board · deine Stimme zählt <em class="lgtag">${mx ? "Max zählt doppelt" : "jeder darf einreichen"}</em></h4><div class="lgchs" style="margin-bottom:8px">${chips}</div>${rows || `<small class="mut">Hier ist gerade nichts.</small>`}</div>`;
    const stf = { da: ["Stabil", "#34d399"], beta: ["Beta", "#38bdf8"], next: ["next · nur Max", "#fbbf24"] };
    const rm = `<div class="lgt" style="--c:#2dd4bf"><h4>${this._gx("roadmap", 16)} Was kommt</h4>${(W.roadmap || []).length ? W.roadmap.map((r) => `<div class="lgwk" style="--b:${stf[r.stufe][1]}"><b>${esc(r.name)}</b><small>${stf[r.stufe][0]}${r.stufe === "da" && r.ab ? " · " + esc(r.ab) : ""}${r.modul && r.modul !== "alle" ? " · Modul " + esc(r.modul) : ""}</small></div>`).join("") + `<small class="lgwn">nur von mir markierte Pakete · keine Termine versprochen</small>` : `<small class="mut">Hier steht, was als Nächstes erscheint – sobald der Entwickler etwas markiert.</small>`}</div>`;
    const um = this._umfCard();
    const idea = adm && open ? `<div class="lgt" style="--c:#a78bfa"><h4>${this._gx("vote", 16)} Deine Idee</h4><small class="mut">Ein Satz, bis 140 Zeichen. Neue Ideen erscheinen erst, wenn der Entwickler sie freigegeben hat.${W.pending ? ` ${W.pending} von dir ${W.pending === 1 ? "wird" : "werden"} gerade geprüft.` : ""}</small><div class="lgrin"><input id="lgw-in" maxlength="140" placeholder="Ich wünsche mir …" autocomplete="off"><button class="btn2 pri" data-act="lgxwi">Senden</button></div></div>` : "";
    const err = W.err ? `<div class="lgt"><small class="lgwarn">${W.err === "offline" ? "Der Server ist gerade nicht erreichbar – gezeigt wird der letzte Stand." : "Die Liste konnte nicht geladen werden."}</small></div>` : "";
    const btn = adm ? `<button class="btn2 lgpk" data-act="lgxwn">+ Idee einreichen</button>` : "";
    return `${this._lgHead(s, btn)}${err}<div class="lgmr"><div class="lgmrl">${board}</div><div class="lgmrr">${rm}${um}${idea}</div></div>${adm ? this._lgWishForgetCard() : ""}`;
  }
  /* Konto-Karten statt kleiner Links unten: GitHub, Schlüssel, Beta, Entwickler-Zugang */
  _lgKontoKarten(s, C) {
    const adm = this._admin(), gh = s.source === "github", mx = C.mx, dev = C.dev;
    const row = (ico, t, sub, ctl) => `<div class="lgt lgkk" style="--c:#a78bfa"><div class="r">${this._gx(ico, 34, { on: true, lvl: 80 })}<span class="n"><b>${t}</b><small>${sub}</small></span>${ctl}</div></div>`;
    const b = (act, t) => `<button class="btn2" data-act="${act}" ${adm ? "" : "disabled"}>${t}</button>`;
    return row("link", gh ? "Mit GitHub verbunden" : "GitHub-Anmeldung", gh ? `${s.login ? "@" + esc(s.login) + " · " : ""}Stufe wird jede Nacht geprüft` : "Einmal anmelden – Stufe und Laufzeit werden automatisch erkannt", b("spngh", gh ? "Neu anmelden" : "Anmelden"))
      + row("key", "Schlüssel", gh ? "nicht nötig, solange GitHub verbunden ist" : s.active ? "Sponsor-Schlüssel ist eingetragen" : "Sponsor-Schlüssel einfügen", b("spnkeydlg", gh ? "Einfügen" : "Ändern"))
      + row("beta", "Beta-Versionen", mx || dev ? "Max: sofort · nach Ablauf zurück auf Stabil" : "Sponsor: nach 3 Tagen · Max: sofort", "")
      + (adm ? row("crown", s.manage ? "Sponsoren verwalten" : "Entwickler-Zugang", s.manage ? "Liste der Sponsoren pflegen" : "nur für dich als Entwickler sichtbar", b("spnadm", "Öffnen")) : "");
  }
  /* ---- Aktionen dieser Gestaltung ---- */
  /* Abzeichen & Aussehen: echte Vorschau des Kopfes mit gewähltem Abzeichen, Verlauf und Namen */
  _lgLookPrev(s, C) {
    const P = C.P || {}, mx = C.mx, st = P.badge ? (P.badge_style === "gold" && !mx ? "heart" : P.badge_style) : "off";
    const gr = { meer: "linear-gradient(135deg,#0f766e,#2dd4bf 55%,#38bdf8)", abend: "linear-gradient(135deg,#7f1d1d,#db2777 60%,#f9a8d4)", polar: "linear-gradient(135deg,#134e4a,#6366f1 70%,#a78bfa)", glut: "linear-gradient(135deg,#78350f,#f59e0b 70%,#fde68a)" }[P.grad] || "";
    const med = st === "off" ? "" : this._lgMedal({ heart: "heart", gold: "star", sun: "sun", snow: "snow" }[st] || "heart", 26);
    const nm = esc(s.name || "du");
    return `<div class="lgt lgprev" style="--c:#a78bfa"><h4>So sieht dein Kopf aus</h4><div class="lgpv" data-act="lgxprev" data-g="${esc(P.grad || "none")}" style="${gr ? "background:" + gr : ""}"><span class="lgpvl"><b>STROM &amp; WÄRME</b><i>Start</i></span><span class="lgpvr">${med}<em>Hallo ${nm}</em></span></div><small class="lgwn">Live-Vorschau: Abzeichen und Verlauf ändern sich sofort, wenn du sie unten wählst.</small></div>`;
  }
  /* Farbtöne des Zimmers und Uhr-Stile mit Vorschau (Desktop) */
  _lgLookKarten(C) {
    const P = C.P || {}, mx = C.mx, adm = this._admin();
    const G = [["none", "Aus", ""], ["meer", "Meer", "linear-gradient(135deg,#0f766e,#2dd4bf 55%,#38bdf8)"], ["abend", "Abend", "linear-gradient(135deg,#7f1d1d,#db2777 60%,#f9a8d4)"], ["polar", "Polarlicht", "linear-gradient(135deg,#134e4a,#6366f1 70%,#a78bfa)"], ["glut", "Glut", "linear-gradient(135deg,#78350f,#f59e0b 70%,#fde68a)"]];
    const gr = G.map(([k, t, bg]) => { const lock = k === "glut" && !mx; return `<button class="lgsw${(P.grad || "none") === k ? " sel" : ""}${lock ? " lock" : ""}" data-act="spngrad" data-k="${k}" aria-pressed="${(P.grad || "none") === k}" ${adm && !lock ? "" : "disabled"}><i style="${bg ? "background:" + bg : ""}"></i><span>${t}${k === "polar" ? " <em class='lgtag'>NEU</em>" : ""}${lock ? " · nur Max" : ""}</span></button>`; }).join("");
    const U = [["standard", "Standard", "font-weight:500"], ["duenn", "Dünn", "font-weight:200"], ["kraeftig", "Kräftig", "font-weight:900"], ["digital", "Digital", "font-family:ui-monospace,monospace;letter-spacing:.12em;font-weight:600"]];
    const cl = U.map(([k, t, st]) => `<button class="lgck${(P.clock || "standard") === k ? " sel" : ""}" data-act="spnclk" data-k="${k}" aria-pressed="${(P.clock || "standard") === k}" ${adm ? "" : "disabled"}><b style="${st}">07:30</b><span>${t}</span></button>`).join("");
    return `<div class="lgt" style="--c:#2dd4bf"><h4>Farbton des Zimmers</h4><div class="lgsws">${gr}</div></div><div class="lgt" style="--c:#a78bfa"><h4>Uhr im Ruhemodus</h4><div class="lgcks">${cl}</div></div>`;
  }
  /* Neu für dich / Support / Max-Muster (Desktop) */
  _lgNeuDesk(s, C) {
    return `${this._lgHead(s)}<div class="lgcols"><div class="lgtlc">${C.nAll}${this._lgZeit(s)}</div><div>${C.s3}</div></div>`;
  }
  _lgSupDesk(s, C) {
    return `${this._lgHead(s)}<div class="lgnar">${C.sup}</div>`;
  }
  _lgMaxMuster(s, C) {
    const bars = [["Do", 82, "#fbbf24"], ["Fr", 55, "#fbbf24"], ["Sa", 38, "#38bdf8"], ["So", 22, "#38bdf8"], ["Mo", 48, "#fbbf24"], ["Di", 90, "#fbbf24"], ["Mi", 66, "#fbbf24"]];
    const card = (t, ic, c, inner) => `<div class="lgt" style="--c:${c}"><h4>${this._gx(ic, 16)} ${t}</h4>${inner}</div>`;
    const prop = (a, b, v) => `<div class="mxprop"><span class="n"><b>${a}</b><small>${b}</small></span><em class="lgtag" style="position:static;color:#34d399">${v}</em><span class="lgopen">Annehmen</span></div>`;
    const sample = `<div class="mxdesk lgmuster" aria-hidden="true">
      <div class="mxd-a">${card("Haus-Autopilot", "house", "#2dd4bf", prop("Laden 11–14 Uhr verschieben", "Wallbox", "+1,90 €") + prop("Heizstab bei PV ab 12:30", "Warmwasser", "+0,60 €"))}</div>
      <div class="mxd-b">${card("Wächter", "thermo", "#f87171", `<div class="s3learn"><span><b>Alles normal</b><br>7 Geräte geprüft · nachts 2 Fenster offen gemeldet</span></div>`)}</div>
      <div class="mxd-c">${card("Beta-Kanal", "forecast", "#a78bfa", `<div class="s3learn"><span><b>2026.12.2b16</b><br>für dich sofort · Sponsoren ab Sa 13.12.</span></div>`)}</div>
      <div class="mxd-w">${card("Woche voraus", "forecast", "#38bdf8", `<div class="lgbars">${bars.map(([d, h, c]) => `<span><i style="height:${h}px;background:${c}"></i>${d}</span>`).join("")}</div><small class="mut">Sonne in kWh · So/Sa: Wäsche und Auto auf Fr/Mo legen</small>`)}</div>
      <div class="mxd-r">${card("Morgen-Briefing", "sun", "#fbbf24", `<small>Guten Morgen! Heute 18 kWh Sonne · günstigste Stunde 13 Uhr · Spülmaschine ab 12:30.</small>`)}${card("Jahres-Poster", "gallery", "#2dd4bf", `<small>Fertig ab 1. Dezember – mit deinen Zahlen, als Bild oder Druck.</small>`)}</div></div>`;
    return `${this._lgHead(s, `<span class="lgheute">Muster · 2 Vorschläge · 0 Auffälligkeiten</span>`)}<div class="lgt lgmup" style="--c:#fbbf24"><span class="lgstar sm">★</span><span class="n"><b>So sieht das Max-Cockpit mit Max aus</b><small>Alle Max-Werkzeuge an einer Stelle. Die Karten unten zeigen Musterdaten, keine echten Werte aus deinem Haus.</small></span><a class="btn2 lggold" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">Auf Max hochstufen</a></div>${sample}`;
  }
  /* Max-Cockpit (Desktop): Tages-Zusammenfassung im Kopf, Werkzeuge als Kartenraster */
  _lgMaxDesk(s) {
    const A = this._mxA, W = this._mxW;
    const nP = A && A.cfg && A.cfg.stage !== "off" ? (A.props || []).filter((p) => p.state === "new").length : 0, nF = W && (!W.cfg || W.cfg.on) ? (W.found || []).length : 0;
    const chip = `<span class="lgheute"><b>Heute:</b> ${nP} ${nP === 1 ? "Vorschlag" : "Vorschläge"} · ${nF} ${nF === 1 ? "Auffälligkeit" : "Auffälligkeiten"}</span>`;
    return `${this._lgHead(s, chip)}<div class="mxdesk"><div class="mxd-a">${this._mxAp()}</div><div class="mxd-b">${this._mxWa()}</div><div class="mxd-c">${this._mxBeta()}</div><div class="mxd-w mxweek">${this._mxWeek()}</div><div class="mxd-r">${this._mxHp()}${this._mxSimCard()}</div><div class="mxd-q">${this._mqCards()}</div></div>${this._lgMxTabCard()}`;
  }
  _lg8Act(a, b) {
    const k = b.dataset.k;
    if (a === "lgxxf") { this._lgXF = k; this._render(); return true; }
    if (a === "lgxwf2") { this._lgWF = k; this._render(); return true; }
    if (a === "lgxwn") { this._lgWI = !this._lgWI; this._render(); return true; }
    if (a === "lgxek") { this._lgEK = Number(k); this._render(); return true; }
    return false;
  }
