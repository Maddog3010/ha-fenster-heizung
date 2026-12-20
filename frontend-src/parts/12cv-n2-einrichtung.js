  /* ================= next2 N5.5: Einrichtung II =================
     Oben im Blatt „Haus › Energiequellen“: ein Fluss-Bild, das mit jeder gewählten Quelle wächst, die Vorzeichen-Prüfung
     mit Live-Werten und die Module, die diese Quellen brauchen („N Module warten“). Alles aktualisiert sich alle drei
     Sekunden, ohne die Felder darunter neu zu zeichnen. */
  static N2_ES_MODULE = [["en", "Energie-Übersicht", 3, ["pv", "grid"]], ["gs", "Gerätestrom", 4, ["pv", "grid"]], ["ev", "Elektroauto & Wallbox", 8, ["pv", "grid"]], ["bt", "Batteriespeicher-Planung", 13, ["bat"]], ["sp", "Solar-Prognose", 16, ["pv"]], ["ef", "Hausfluss", 19, ["any"]]];
  static N2_ES_FEHLT = { pv: "Solar", grid: "Netz", bat: "Batterie", any: "eine Quelle" };
  _n2EsHat() {
    const E = this._enState(), g = this._enGrid(), bats = this._enBats();
    const pv = !!E.ent.pv, grid = !!g.ent, bat = !!(E.ent.bat || E.ent.bchg || E.ent.bdis || bats.some((b) => b.bat || b.bchg || b.bdis) || this._pv().soc_sensor);
    return { pv, grid, bat, any: pv || grid || bat, house: !!E.ent.house };
  }
  /* Fluss-Bild: Knoten erscheinen, sobald ihre Quelle gewählt ist; Pfeile laufen in Stromrichtung */
  _n2EsBild() {
    const E = this._enState(), g = this._enGrid(), H = this._n2EsHat(), pv = H.pv ? this._enPvW() : null, gr = H.grid ? this._enW(g.ent) : null, b = H.bat ? this._enBatW() : null;
    const exp = gr == null ? null : g.sign === "import" ? -gr : gr, haus = pv != null && exp != null ? Math.max(0, pv - exp - (b || 0)) : (H.house ? this._enW(E.ent.house) : null);
    const seen = (this._n2EsSeen = this._n2EsSeen || new Set()), W = (w) => (w == null ? "" : wfmt(Math.abs(w)));
    const node = (k, x, y, r, col, lab, val, on) => { const neu = on && !seen.has(k); if (on) seen.add(k);
      return `<g class="n2fn ${on ? "on" : "off"}${neu ? " neu" : ""}" style="--c:${col}"><circle cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y - (on && val ? 3 : -4)}" class="n2fl1">${lab}</text>${on && val ? `<text x="${x}" y="${y + 12}" class="n2fl2">${val}</text>` : ""}${on ? "" : `<text x="${x}" y="${y + 14}" class="n2fl3">fehlt</text>`}</g>`; };
    const lin = (x1, y1, x2, y2, on, fw, col) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="n2fp ${on ? "on" : ""} ${fw ? "fw" : "rv"}" style="--c:${col}"/>`;
    const sol = pv != null && pv > 30, gIn = exp != null && exp < -30, gOut = exp != null && exp > 30, bOut = b != null && b < -30, bIn = b != null && b > 30;
    return `<svg class="n2flow" viewBox="0 0 320 176" role="img" aria-label="Energiefluss im Haus">
      ${lin(160, 54, 160, 84, sol, true, "#facc15")}${lin(76, 124, 120, 124, gIn || gOut, gIn, "#60a5fa")}${lin(244, 124, 200, 124, bIn || bOut, bOut, "#34d399")}
      ${node("pv", 160, 30, 26, "#facc15", "Solar", W(pv), H.pv)}${node("grid", 50, 124, 28, "#60a5fa", "Netz", W(gr), H.grid)}${node("bat", 270, 124, 28, "#34d399", "Akku", W(b), H.bat)}${node("haus", 160, 124, 36, "#2dd4bf", "Haus", haus == null ? "" : W(haus), H.any)}</svg>`;
  }
  _n2EsModule() {
    const H = this._n2EsHat(), F = this.constructor.N2_ES_FEHLT, adm = this._admin(), rows = [];
    let wait = 0, ready = 0;
    for (const [id, name, n, need] of this.constructor.N2_ES_MODULE) {
      const m = MODS.find((x) => x.id === id); if (!m) continue;
      const on = this._stIsOn(m), miss = need.filter((k) => !H[k]).map((k) => F[k]), ok = !miss.length;
      if (on && !ok) wait++; if (!on && ok) ready++;
      rows.push(`<div class="n2esm ${on ? (ok ? "ok" : "wait") : ""}"><span class="n2esn"><b>Modul ${n} · ${esc(name)}</b><small>${on ? (ok ? "läuft mit deinen Quellen" : `wartet auf: ${esc(miss.join(", "))}`) : ok ? "bereit zum Einschalten" : `braucht: ${esc(miss.join(", "))}`}</small></span>${adm ? `<button class="sw ${on ? "on" : ""}${!ok && !on ? " dis" : ""}" data-act="mdtog" data-k="${id}" aria-pressed="${on}" aria-label="${esc(name)} ein- oder ausschalten"></button>` : ""}</div>`);
    }
    const kopf = wait ? `${wait} ${wait === 1 ? "Modul wartet" : "Module warten"} auf Quellen` : ready ? `${ready} ${ready === 1 ? "Modul ist" : "Module sind"} bereit zum Einschalten` : "Alle eingeschalteten Module haben ihre Quellen";
    return `<div class="lsec">${ic("modules", 15)}Module mit diesen Quellen</div><div class="n2esk ${wait ? "wait" : "ok"}">${kopf}</div>${rows.join("")}`;
  }
  _n2EsLive() {
    if (!this._n2EsT) this._n2EsT = setInterval(() => this._n2EsTick(), 3000);
    const chk = this._enCheck();
    return `<div class="n2es">${this._n2EsBild()}</div>${chk}${chk ? `<div class="gbtns" style="margin:6px 0 0"><button class="btn2" data-act="enschk">${ic("clock", 15)} Neu messen</button></div>` : ""}${this._n2EsModule()}`;
  }
  _n2EsTick() {
    const box = this.shadowRoot && this.shadowRoot.getElementById("n2eslive");
    if (!box || !this._modal || this._modal.type !== "enset") { clearInterval(this._n2EsT); this._n2EsT = null; this._n2EsSeen = null; return; }
    if (box.matches(":hover") && box.querySelector("button:focus")) return;
    box.innerHTML = this._n2EsLive();
  }
