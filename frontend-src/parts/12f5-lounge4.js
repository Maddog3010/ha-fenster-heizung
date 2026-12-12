  /* ================= Sponsor-Lounge 2.0 · Stufe L4: Erfolge 2.0 (Rechner im Backend, Katalog, Rang, Challenge, Bonus, Vitrine, Erklär-Popups, Export/Import) ================= */
  _lgErfLoad(besuch) {
    if (!this._hass || this._lgEBusy) return Promise.resolve();
    this._lgEBusy = true;
    const gesehen = this._lgPg && this._lgPg() === "erfolge" && this._loOpen;
    return this._hass.callWS({ type: "fenster_heizung/erfolge_get", besuch: !!besuch, gesehen }).then((r) => { this._lgErf = r; }).catch(() => { this._lgErf = this._lgErf || { err: true, liste: [], kategorien: [] }; })
      .finally(() => { this._lgEBusy = false; if (this._loOpen) this._render(); });
  }
  /* beim Öffnen der Lounge: einmal je Tag als Besuch zählen (Stammgast, Feiertage) */
  _lgErfBesuch() {
    const d = new Date().toISOString().slice(0, 10);
    if (this._lgEDay === d) return; this._lgEDay = d;
    this._lgErfLoad(true);
  }
  _lgErfTier(e) { return e.stufen ? ["b", "s", "g", "p"][Math.max(1, Math.min(4, e.s)) - 1] : (e.tier || "b"); }
  _lgErfPlq(e, s = 56) {
    const lock = e.s < 1;
    return this._lgPlaque(e.stufen ? ["b", "s", "g", "p"][Math.max(1, Math.min(4, e.s || 1)) - 1] : (e.tier || "b"), this._gx(e.icon, 40, { on: !lock, lvl: 80 }), s, { lock });
  }
  _lgErfNext(e) {
    if (!e.schwellen || e.s >= e.schwellen.length) return null;
    const nx = e.schwellen[e.s], prev = e.s ? e.schwellen[e.s - 1] : 0, w = e.wert || 0;
    return { nx, p: Math.max(0, Math.min(1, (w - prev) / Math.max(1, nx - prev))), w };
  }
  _lgErfRow(e, small) {
    const nxt = e.messbar ? this._lgErfNext(e) : null, lv = e.stufen ? `<span class="lgpips">${[1, 2, 3, 4].map((i) => `<i class="${e.s >= i ? "on" : ""}"></i>`).join("")}</span>` : "";
    const sub = !e.messbar ? `<small class="mut">wird noch nicht gemessen</small>` : nxt ? `<span class="lgebar"><i style="width:${Math.round(nxt.p * 100)}%"></i></span><small class="mut">${esc(String(Math.floor(nxt.w)))} von ${esc(String(nxt.nx))}</small>` : e.s ? `<small class="mut">geschafft${e.am ? " · " + esc(this._spnDate(e.am)) : ""}</small>` : "";
    return `<button class="lger${e.s ? "" : " off"}${small ? " sm" : ""}" data-act="lgxerf" data-k="${e.id}">${this._lgErfPlq(e, small ? 44 : 52)}<span class="n"><b>${esc(e.name)}</b><small>${esc(e.text)}</small>${sub}</span>${lv}</button>`;
  }
  _lgErfPage(s, C) {
    const D = this._lgErf, adm = this._admin();
    if (!D) { this._lgErfLoad(false); return `<div class="lgt"><div class="mut sm">Lädt …</div></div>`; }
    if (D.err && !D.liste.length) return `<div class="lgt"><div class="mut sm">Die Erfolge sind gerade nicht erreichbar.</div></div>`;
    const R = D.rang, f = this._lgEF || "alle", by = Object.fromEntries(D.liste.map((e) => [e.id, e]));
    const prog = R.next ? Math.max(0, Math.min(1, (D.punkte - R.ab) / Math.max(1, R.next_ab - R.ab))) : 1;
    const head = `<div class="lgt lger-head" style="--c:${this.constructor.LG_RANKS[R.i][2]}"><div class="lgkr"><span data-act="lgxegg" data-k="emb">${this._lgRank(this._lgEmbI == null ? R.i : this._lgEmbI, 96)}</span><span class="n"><b>Rang ${esc(R.name)}</b><small>${D.punkte} Punkte · ${D.erreicht} von ${D.gesamt} Erfolgen</small>
      ${R.next ? `<span class="lgebar"><i style="width:${Math.round(prog * 100)}%"></i></span><small class="mut">noch ${R.next_ab - D.punkte} bis ${esc(R.next)}</small>` : `<small class="mut">höchster Rang erreicht</small>`}
      ${D.pause ? `<small class="lgwarn">${D.pause} Punkte warten auf die Verlängerung – sie werden dann gutgeschrieben.</small>` : ""}</span></div></div>`;
    const bon = D.bonus && D.bonus.punkte ? `<div class="lgt" style="--c:#fbbf24"><h4>${this._gx("hourglass", 16)} Bonus aus deiner Geschichte</h4><div class="lgli"><span><span>+${D.bonus.punkte} Punkte</span><small>einmalig aus dem vorhandenen Verlauf · nur Punkte, keine Plaketten</small></span></div></div>` : "";
    const ch = D.challenge && by[D.challenge.id] ? (() => { const e = by[D.challenge.id], n = this._lgErfNext(e); return `<div class="lgt" style="--c:#38bdf8"><h4>${this._gx("target", 16)} Challenge des Monats</h4>${D.challenge.fertig ? `<div class="lgli"><span><span>Geschafft!</span><small>${esc(e.name)} · +15 Punkte</small></span></div>` : `<div class="lgli"><span><span>${esc(e.name)}: nächste Stufe</span><small>${esc(e.text)}${n ? ` · ${esc(String(Math.floor(n.w)))} von ${esc(String(n.nx))}` : ""} · bei Erreichen +15 Punkte</small></span></div>`}</div>`; })() : "";
    const vit = (D.vitrine || []).length ? "" : "";
    const P = s.saved_prefs || s.prefs || {}, vi = (P.vitrine || []).map((i) => by[i]).filter((e) => e && e.s > 0);
    const vitr = vi.length ? `<div class="lgt" style="--c:#a78bfa"><h4>Vitrine</h4><div class="lgvit">${vi.map((e) => `<button data-act="lgxerf" data-k="${e.id}" aria-label="${esc(e.name)}">${this._lgErfPlq(e, 64)}<small>${esc(e.name)}</small></button>`).join("")}</div></div>` : "";
    const nw = (D.neu || []).map((i) => by[i]).filter(Boolean);
    const neu = nw.length ? `<div class="lgt lgnew" style="--c:#fbbf24"><h4>Neu erreicht</h4>${nw.slice(0, 5).map((e) => this._lgErfRow(e, true)).join("")}</div>` : "";
    const filt = `<div class="gschs" style="margin:2px 0 10px">${[["alle", "Alle"], ["erreicht", "Erreicht"], ["offen", "Offen"]].map(([k, t]) => `<button class="gsch ${f === k ? "sel" : ""}" data-act="lgxerff" data-k="${k}">${t}</button>`).join("")}</div>`;
    const cats = D.kategorien.map(([kn, col], ki) => {
      const L = D.liste.filter((e) => e.kat === ki && (f === "alle" || (f === "erreicht" ? e.s > 0 : e.s < (e.stufen ? 4 : 1))));
      if (!L.length) return "";
      const got = D.liste.filter((e) => e.kat === ki && e.s > 0).length, all = D.liste.filter((e) => e.kat === ki).length;
      return `<div class="lgt" style="--c:${col}"><h4>${esc(kn)} <small class="mut">${got} von ${all}</small></h4><div class="lgerl">${L.map((e) => this._lgErfRow(e)).join("")}</div></div>`;
    }).join("");
    const intro = (() => { let seen = ""; try { seen = localStorage.getItem("fh_lg_erf_intro") || ""; } catch (_) { /* egal */ } if (!seen && !this._modal) { setTimeout(() => { if (!this._modal && this._loOpen && this._lgPg() === "erfolge") { this._modal = { type: "lgerfintro" }; this._renderModal(); } }, 400); } return ""; })();
    return `${head}${this._lgRgCard()}${neu}${bon}${ch}${vitr}${this._lgRaetselBereich(D)}${this._lgGeheimCard(D)}<div class="lgt" style="--c:#fbbf24"><h4>Alle Erfolge <small class="mut">${D.messbar} von ${D.gesamt} werden schon gemessen</small></h4>${filt}<small class="lgwn" style="margin:0">Gezählt wird ab ${esc(D.start ? this._spnDate(D.start) : "heute")} aus deinen eigenen Daten – nichts wird gesendet.</small></div>${cats}${intro}`;
  }
  /* kleine Erklär-Popups: Einführung beim ersten Besuch und Erklärung je Erfolg */
  _lgErfModal() {
    const m = this._modal;
    if (m.type === "lgerfintro") {
      return ["Erfolge", `<div class="lgpop"><p>Hier sammelst du Plaketten für das, was dein Haus und du erreichen. Jede Plakette hat bis zu vier Stufen – Bronze, Silber, Gold, Platin.</p>
        <p>Für jede Stufe gibt es Punkte, die Punkte ergeben deinen Rang: Funke, Glut, Flamme, Sonne, Polarstern und Supernova.</p>
        <p>Alle starten bei null. Gezählt wird nur bei dir, nichts wird gesendet. Tippe auf einen Erfolg, dann siehst du, wie er funktioniert.</p>
        <div class="gbtns"><button class="btn2 pri" data-act="lgxerfok">Los geht's</button></div></div>`];
    }
    const e = this._lgErf && this._lgErf.liste.find((x) => x.id === m.id); if (!e) return ["Erfolg", ""];
    const lv = e.stufen ? e.stufen.map((t, i) => `<li class="${e.s > i ? "on" : ""}"><b>${["Bronze", "Silber", "Gold", "Platin"][i]}</b> · ${esc(t)} · ${[10, 25, 50, 100][i]} P.</li>`).join("") : `<li class="${e.s ? "on" : ""}"><b>${esc(this.constructor.LG_TIER[e.tier || "b"][0])}</b> · einmalig · ${this.constructor.LG_TIER[e.tier || "b"][4]} P.</li>`;
    const n = e.messbar ? this._lgErfNext(e) : null;
    return [esc(e.name), `<div class="lgpop"><div class="lgpopt">${this._lgErfPlq(e, 72)}<p>${esc(e.text)}</p></div><ul class="lglv">${lv}</ul>
      ${!e.messbar ? `<p class="mut sm">Dieser Erfolg wird noch nicht gemessen – er kommt, sobald die Messung eingebaut ist.</p>` : n ? `<p class="mut sm">Du bist bei ${esc(String(Math.floor(n.w)))} von ${esc(String(n.nx))}.</p>` : `<p class="mut sm">Alle Stufen geschafft.</p>`}
      ${e.s > 0 && this._admin() ? `<div class="gbtns"><button class="btn2" data-act="lgxvit" data-k="${e.id}">${((this._spnS().saved_prefs || {}).vitrine || []).includes(e.id) ? "Aus der Vitrine nehmen" : "In die Vitrine"}</button></div>` : ""}</div>`];
  }
  _lgErfAct(a, b) {
    const k = b.dataset.k;
    if (this._lgRgAct(a, b)) return true;
    if (a === "lgxerf") { this._modal = { type: "lgerf", id: k }; this._renderModal(); return true; }
    if (a === "lgxerff") { this._lgEF = k; this._render(); return true; }
    if (a === "lgxerfok") { try { localStorage.setItem("fh_lg_erf_intro", "1"); } catch (_) { /* egal */ } this._modal = null; this._renderModal(); return true; }
    if (a === "lgxvit") {
      const cur = ((this._spnS().saved_prefs || {}).vitrine || []).slice(), i = cur.indexOf(k);
      if (i >= 0) cur.splice(i, 1); else if (cur.length >= 6) { this._toast("Die Vitrine hat sechs Plätze"); return true; } else cur.push(k);
      this._spnPref({ vitrine: cur }); this._modal = null; this._renderModal(); return true;
    }
    if (a === "lgxerfexp") {
      this._hass.callWS({ type: "fenster_heizung/erfolge_export" }).then((d) => {
        const bl = new Blob([JSON.stringify(d)], { type: "application/json" }), l = document.createElement("a");
        l.href = URL.createObjectURL(bl); l.download = `Strom-Waerme_Erfolge_${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 4000); this._toast("Erfolge gesichert");
      }).catch(() => this._toast("Das ging nicht"));
      return true;
    }
    if (a === "lgxerfimp") {
      const inp = this._fileInp("application/json,.json");
      inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; f.text().then((t) => { let d; try { d = JSON.parse(t); } catch (_) { this._toast("Das ist keine Erfolge-Datei"); return; }
        this._hass.callWS({ type: "fenster_heizung/erfolge_import", daten: d }).then((r) => { this._lgErf = r; this._toast("Erfolge geladen – es zählt je Erfolg der höhere Stand"); this._render(); }).catch((e) => this._toast((e && e.message) || "Das ging nicht")); }); };
      inp.click(); return true;
    }
    return false;
  }
  /* Vitrine wählen (Aussehen) und Erfolge sichern (Konto) */
  _lgVitrineCard(s, C) {
    const D = this._lgErf; if (!D) { this._lgErfLoad(false); return ""; }
    const P = s.saved_prefs || s.prefs || {}, by = Object.fromEntries(D.liste.map((e) => [e.id, e])), cur = (P.vitrine || []).map((i) => by[i]).filter((e) => e && e.s > 0);
    const slots = Array.from({ length: 6 }, (_, i) => cur[i] ? `<button data-act="lgxvit" data-k="${cur[i].id}" aria-label="${esc(cur[i].name)} entfernen">${this._lgErfPlq(cur[i], 64)}<small>${esc(cur[i].name)}</small></button>` : `<span class="lgslot"><small>frei</small></span>`).join("");
    const pick = D.liste.filter((e) => e.s > 0 && !cur.some((c) => c.id === e.id)).slice(0, 12).map((e) => `<button class="gsch" data-act="lgxvit" data-k="${e.id}">${esc(e.name)}</button>`).join("");
    return `<div class="lgt" style="--c:#a78bfa"><h4>Vitrine · deine Lieblings-Erfolge</h4><div class="lgvit">${slots}</div>${pick ? `<div class="lgmxpos"><small>hinzufügen</small><span class="gschs">${pick}</span></div>` : `<small class="lgwn">Erreichte Erfolge kannst du hier in die Vitrine stellen (bis zu sechs).</small>`}</div>`;
  }
  _lgErfKonto() {
    return `<div class="lgt" style="--c:#fbbf24"><h4>Erfolge sichern</h4><div class="lgli"><span><span>Datei speichern oder laden</span><small>Nur Stände und Daten – keine Messwerte, kein Name. Beim Laden gilt je Erfolg der höhere Stand; der Bonus wird nie doppelt vergeben.</small></span><span class="gschs"><button class="btn2" data-act="lgxerfexp">Sichern</button><button class="btn2" data-act="lgxerfimp" ${this._admin() ? "" : "disabled"}>Laden</button></span></div></div>`;
  }
