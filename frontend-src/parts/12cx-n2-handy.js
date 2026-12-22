  /* ================= next2 N6.7c: Handy – Modul wechseln und „Fertig“ =================
     Auf Modulseiten der Schablone steht am Handy nur die schmale Kopfzeile, das Karussell fehlt dort. Der Titel ist deshalb
     ein Knopf (▾) und öffnet die Modulauswahl als Blatt von unten: Heute, Favoriten, alle Module, dazu die Suche.
     Beim Anpassen blendet der Handy-Kopf seine Knöpfe aus, auch „Fertig“. Dafür steht unten eine feste Leiste. */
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
    const k = (m) => `<button class="n2mwk${m.id === a ? " on" : ""}" style="--c:${m.start ? "#4da3ff" : this._mrCol(m.id)}" data-act="n2mwgo" data-k="${esc(m.id)}" ${m.id === a ? 'aria-current="page"' : ""}>${m.start ? this._gx("house", 34) || ic("home", 26) : this._gx(this.constructor.MR_GX[m.id] || (this._gxAlt && this._gxAlt(m.icon)) || "", 34) || ic(m.icon, 26)}<span>${esc(m.start ? "Heute" : m.short)}</span>${pk[m.id] ? `<i style="background:${pk[m.id]}"></i>` : ""}</button>`;
    const heute = start && this._hzOn() ? k(start) : "";
    return `<div class="ov" data-act="close"></div><div class="sheet n2mw" role="dialog" aria-modal="true" aria-label="Modul wechseln">
      <div class="sh"><div><b>Modul wechseln</b></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 18)}</button></div>
      <button class="n2mws" data-act="n2mwsu">${ic("search", 18)}<span>Suchen oder Befehl …</span></button>
      ${heute || fav.length ? `<h4>${fav.length ? "Heute und Favoriten" : "Startseite"}</h4><div class="n2mwg">${heute}${fav.map(k).join("")}</div>` : ""}
      <h4>Alle Module</h4><div class="n2mwg">${voll.map(k).join("")}</div></div>`;
  }
  _n2MwAct(a, k) {
    if (a === "n2mw") { this._mrMore = this._mrBell = this._mrInfo = false; this._modal = { type: "n2mw" }; this._renderModal(); return true; }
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
