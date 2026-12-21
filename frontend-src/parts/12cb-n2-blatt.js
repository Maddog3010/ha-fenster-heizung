  /* ================= next2 H3.2: gemeinsames Einstellungen-Blatt =================
     Die Einstellungen der Module der Schablone öffnen sich als Blatt: am Desktop von rechts, am Handy von unten; die Seite
     bleibt dahinter sichtbar. Kopf mit Titel und Reitern bleibt oben stehen, der Fuß mit „Fertig“ unten. Der Inhalt sind die
     bisherigen Einstellungen (sie gelten sofort, wie bisher); wo es noch keine Reiter gab, entstehen sie aus den Abschnitten.
     Weitere Module tragen sich beim Umbau (Wellen B–D) in N2_BLATT ein. */
  _n2Blatt() {
    const sr = this.shadowRoot, box = sr && sr.getElementById("modal"), sh = box && box.querySelector(".sheet"), m = this._modal;
    const B = { msset: {}, adxn2: {}, muset: {}, lixset: {}, sfset: {}, abxset: {}, enset: {}, gsset: {}, wbset: {}, wwset: {}, wxset: {}, tfset: {}, spset: {}, grxset: { reiter: [["einst", "Einstellungen", /^Einstellungen/], ["io", "Sichern & Einlesen", /^Sichern/]] }, efxmgr: { reiter: [["kacheln", "Kacheln", /^(Prüfung|Haus|Kacheln|Schnellstart|Vorlagen)/], ["aussehen", "Aussehen", /^(Bilder|Aussehen|Linien|Kopfbereich)/]] } };
    const KEY = m && m.type === "adx" && m.id === "abrechnung" && m.k === "set" ? "abxset" : m && m.type === "adx" && m.id !== "abrechnung" && this._adDef && this._adDef(m.id) && typeof this._adDef(m.id).schablone === "function" ? "adxn2" : m && m.type;
    if (!sh || !m || !globalThis.swNext2 || !B[KEY]) { this._n2BlOffen = null; return; }
    if (sh.classList.contains("n2blatt")) return;   /* N6.7: gleiches Blatt blieb stehen – schon eingerichtet */
    const schonOffen = this._n2BlOffen === KEY; this._n2BlOffen = KEY;
    if (schonOffen) { sh.style.animation = "none"; const ov0 = box.querySelector(".ov"); if (ov0) ov0.style.animation = "none"; }   /* N6.7: neu gezeichnet, nicht neu geöffnet – kein Einblenden, sonst flackert die Seite durch */
    sh.classList.add("n2blatt"); const ov = box.querySelector(".ov"); if (ov) ov.classList.add("n2blatt");
    sh.setAttribute("role", "dialog"); sh.setAttribute("aria-modal", "true");
    const kopf = sh.querySelector(":scope > .sh");
    let leiste = sh.querySelector(":scope > .seg.gsstabs, :scope > .seg.entabs");
    const R = B[KEY].reiter;
    if (R && kopf) {   /* Reiter aus den Abschnitten bilden – nur zeigen, nicht neu zeichnen */
      const T = (this._n2BlT = this._n2BlT || {}), akt = R.some((r) => r[0] === T[KEY]) ? T[KEY] : R[0][0];
      let grp = R[0][0];
      [...sh.children].forEach((c) => {
        if (c === kopf || c.classList.contains("foot2")) return;
        if (c.classList.contains("lsec")) { const t = c.textContent.trim(), r = R.find((x) => x[2].test(t)); if (r) grp = r[0]; }
        c.dataset.n2r = grp; c.hidden = grp !== akt;
      });
      leiste = document.createElement("div"); leiste.className = "seg wwseg n2bltabs"; leiste.setAttribute("role", "tablist");
      R.forEach(([k, l]) => { const b = document.createElement("button"); b.textContent = l; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(k === akt)); if (k === akt) b.className = "sel";
        b.onclick = () => { T[KEY] = k; sh.querySelectorAll("[data-n2r]").forEach((c) => { c.hidden = c.dataset.n2r !== k; }); leiste.querySelectorAll("button").forEach((x, i) => { const on = R[i][0] === k; x.className = on ? "sel" : ""; x.setAttribute("aria-selected", String(on)); }); sh.scrollTop = 0; };
        leiste.appendChild(b); });
    }
    if (kopf && leiste && leiste.parentNode !== kopf) kopf.appendChild(leiste);   /* Reiter stehen mit dem Titel oben fest */
  }
