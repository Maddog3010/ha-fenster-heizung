  /* ================= next2 N6.7c: Handy – Modul wechseln und „Fertig“ =================
     Auf Modulseiten der Schablone steht am Handy nur die schmale Kopfzeile, das Karussell fehlt dort. Der Titel ist deshalb
     ein Knopf (▾) und öffnet die Modulauswahl als Blatt von unten: Heute, Favoriten, alle Module, dazu die Suche.
     Beim Anpassen blendet der Handy-Kopf seine Knöpfe aus, auch „Fertig“. Dafür steht unten eine feste Leiste. */
  /* ----- N13b: feste Leiste unten am Handy – Heute, Räume, Module, Plan, Mehr -----
     Liegt neben #main und bleibt beim Neuzeichnen stehen. Beim Anpassen, im Tablet-Modus und auf der Sperrseite ist sie weg. */
  _n2NavAn() { return !!(this._narrow && this._n2H() && this._n2HeuteAn && this._n2HeuteAn() && !this._edit && this._n2Seite() && this._mrMob()); }
  _n2NavSync() {
    const sr = this.shadowRoot; if (!sr) return;
    let nav = sr.querySelector(".n2nav"); const an = this._n2NavAn();
    if (an !== this.hasAttribute("n2nav")) this.toggleAttribute("n2nav", an);
    if (!an) { if (nav) nav.remove(); return; }
    const L = this._mdList(), da = (k) => L.some((m) => m.id === k), se = this._n2Seite(), id = se.art === "modul" ? se.id : "", mt = (this._modal || {}).type;
    const M = [["st", "house", "Heute"], ["ra", "flat", "Räume"], ["mod", "modules", "Module"], ["pn", "schedule", "Plan"], ["mehr", "lounge", "Mehr"]].filter(([k]) => k === "mod" || k === "mehr" || da(k));
    const akt = mt === "n2mw" ? "mod" : mt === "n2mehr" ? "mehr" : se.art !== "modul" || id === "be" || id === "eb" ? "mehr" : ["st", "ra", "pn"].includes(id) ? id : "mod";
    const key = M.map((m) => m[0]).join() + "|" + akt;
    if (nav && nav.dataset.key === key) return;
    if (!nav) { nav = document.createElement("nav"); nav.className = "n2nav"; nav.setAttribute("aria-label", "Hauptseiten"); sr.appendChild(nav); }
    nav.dataset.key = key;
    nav.innerHTML = M.map(([k, g, t]) => `<button class="${k === akt ? "on" : ""}" data-act="n2nav" data-k="${k}"${k === akt ? ' aria-current="page"' : ""}${k === "mod" || k === "mehr" ? ' aria-haspopup="dialog"' : ""}>${k === "mehr" ? `<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><g fill="currentColor"><circle cx="5" cy="12" r="2.3"/><circle cx="12" cy="12" r="2.3"/><circle cx="19" cy="12" r="2.3"/></g></svg>` : this._gx(g, 28)}<b>${t}</b></button>`).join("");
  }
  _n2MehrModal() {
    const bar = this.shadowRoot.querySelector("#main .bar"), be = this._mdList().some((m) => m.id === "be");
    const k = (act, g, t, n, d) => `<button class="n2mwk" style="--c:var(--sw-akzent)" data-act="${act}"${d ? ` data-k="${d}"` : ""}>${this._gx(g, 34) || ic(g, 26)}<span>${esc(t)}</span>${n ? `<em>${n}</em>` : ""}</button>`;
    const oben = be ? k("n2bego", "report", "Bericht", 0, "b") + k("n2ebgo", "ebuch", "Energiebuch", 0) + k("n2bego", "target", "Ziele", 0, "z") + k("n2bego", "bell", "Mitteilungen", 0, "m") : "";
    return `<div class="ov" data-act="close"></div><div class="sheet n2mw" role="dialog" aria-modal="true" aria-label="Mehr">
      <div class="sh"><div><b>Mehr</b></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 18)}</button></div>
      ${oben ? `<h4>Ergebnisse</h4><div class="n2mwg">${oben}</div>` : ""}
      <h4>Einstellen und Hilfe</h4><div class="n2mwg">${(bar ? this._mrMehr(bar) : []).map(([a, g, t, n]) => k(a, g, t, n)).join("")}</div></div>`;
  }
  _n2MwKnopf(an) {
    const br = this.shadowRoot && this.shadowRoot.querySelector("#main .bar .brand"); if (!br) return;
    const alt = br.querySelector(":scope > .n2mwb");
    if (!an) { if (alt) alt.remove(); return; }
    if (alt) return;
    const b = document.createElement("button"); b.className = "n2mwb"; b.type = "button"; b.dataset.act = "n2mw";
    b.setAttribute("aria-label", "Modul wechseln"); b.setAttribute("aria-haspopup", "dialog");
    b.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    br.appendChild(b);
  }
  _n2MwModal() {
    const all = this._mdList(), a = this._mdActive(), voll = all.filter((m) => !m.start), ids = voll.map((m) => m.id);
    const fav = this._mrFavs(ids).map((k) => voll.find((m) => m.id === k)).filter(Boolean), start = all.find((m) => m.start);
    let H = []; try { H = this._hzHints() || []; } catch (_) { /* Hinweise noch nicht bereit */ }
    const pk = {}; H.forEach((h) => { if (h.mod && !pk[h.mod]) pk[h.mod] = h.c === "bad" ? "#ff6b5e" : h.c === "wa" ? "#ffb020" : "#4da3ff"; });
    const st = !!(this._modal || {}).stern;
    const k = (m) => `<button class="n2mwk${m.id === a ? " on" : ""}" style="--c:${m.start ? "#4da3ff" : this._mrCol(m.id)}" data-act="${st && !m.start ? "n2mwst" : "n2mwgo"}" data-k="${esc(m.id)}"${st && !m.start ? ` aria-pressed="${fav.includes(m)}"` : ""} ${m.id === a ? 'aria-current="page"' : ""}>${m.start ? this._gx("house", 34) || ic("home", 26) : this._gx(this.constructor.MR_GX[m.id] || (this._gxAlt && this._gxAlt(m.icon)) || "", 34) || ic(m.icon, 26)}<span>${esc(m.start ? "Heute" : m.short)}</span>${pk[m.id] ? `<i style="background:${pk[m.id]}"></i>` : ""}</button>`;
    const heute = start && this._hzOn() ? k(start) : "";
    return `<div class="ov" data-act="close"></div><div class="sheet n2mw" role="dialog" aria-modal="true" aria-label="Modul wechseln">
      <div class="sh"><div><b>Modul wechseln</b></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 18)}</button></div>
      <button class="n2mws" data-act="n2mwsu">${ic("search", 18)}<span>Suchen oder Befehl …</span></button>
      ${heute || fav.length ? `<h4>${fav.length ? "Heute und Favoriten" : "Startseite"}</h4><div class="n2mwg">${heute}${fav.map(k).join("")}</div>` : ""}
      <div class="n2mwh"><h4>${st ? "Bis zu drei Favoriten wählen" : "Alle Module"}</h4><button data-act="n2mwfav">${st ? "Fertig" : "Favoriten ändern"}</button></div><div class="n2mwg">${voll.map(k).join("")}</div></div>`;
  }
  _n2MwAct(a, k) {
    if (a === "n2mw") { this._mrMore = this._mrBell = this._mrInfo = false; this._modal = { type: "n2mw" }; this._renderModal(); return true; }
    if (a === "n2mwfav") { this._modal = { type: "n2mw", stern: !(this._modal || {}).stern }; this._renderModal(); return true; }
    if (a === "n2mwst") { const b = document.createElement("button"); b.dataset.k = k; this._mdAct("mdrfav", b); this._renderModal(); return true; }
    if (a === "n2nav") {
      const m = this._modal, neu = k === "mod" ? "n2mw" : k === "mehr" ? "n2mehr" : "";
      if (neu && m && m.type === neu) { this._modal = null; this._renderModal(); this._n2NavSync(); return true; }   /* zweites Tippen schließt */
      if (neu) { this._modal = { type: neu }; this._renderModal(); this._n2NavSync(); return true; }
      if (m) { this._modal = null; this._renderModal(); }
      this._igOpen = this._ortOpen = this._labOpen = this._stOpen = this._loOpen = false; this._mdActiveSet(k); this._render();
      try { const sc = this._scrollEl(); if (sc) sc.scrollTop = 0; } catch (_) { /* egal */ }
      return true;
    }
    if (a !== "n2mwgo" && a !== "n2mwsu") return false;
    this._modal = null; this._renderModal();
    if (a === "n2mwsu") return this._n2ZAct("n2suche", "");
    if (k && k !== this._mdActive()) { const b = document.createElement("button"); b.dataset.k = k; this._mdAct("mdgo", b); try { const sc = this._scrollEl(); if (sc) sc.scrollTop = 0; } catch (_) { /* egal */ } }
    return true;
  }
  /* Feste Leiste unten beim Anpassen: der Knopf „Fertig“ im Kopf ist am Handy ausgeblendet */
  _n2EdFuss(bar) {
    const ma = bar && bar.parentNode; if (!ma) return;
    const alt = ma.querySelector(":scope > .n2edf"); if (alt) alt.remove();
    if (!this._edit || !bar.querySelector('[data-act="done"]')) return;
    const f = document.createElement("div"); f.className = "n2edf"; f.setAttribute("role", "region"); f.setAttribute("aria-label", "Seite anpassen");
    f.innerHTML = `<span>Seite anpassen</span><button class="btn2 pri" data-act="done">${ic("check", 18)} Fertig</button>`;
    ma.appendChild(f);
  }
