  /* ================= Modul 10 · Neue Steuerung (Build 19): Wässern aus der neuen Karte, Übernahme der Zonen, Not-Aus ================= */
  _gaKAlt(z) { return (((this._gaD || {}).zones) || []).find((x) => z.ventil && x.entity === z.ventil) || null; }
  /* Bedienung unter einer Zone der Karte: nur mit eingeschalteter neuer Steuerung und nur für Admins */
  _gaKZctl(g, z) {
    if (!this._admin() || !(g.garten || {}).steuerung) return "";
    const a = this._gaKAlt(z); if (!a) return `<div class="gakzc mut sm">Kein Ventil gewählt oder dem System unbekannt.</div>`;
    const bad = !a.state || a.state === "unavailable" || a.state === "unknown", dis = this._gaBusy ? " disabled" : "";
    return a.running
      ? `<div class="gakzc"><button class="btn2" data-act="gaxstop" data-z="${esc(a.id)}"${dis}>Stopp</button></div>`
      : `<div class="gakzc"><select data-f="gaxmin" data-z="${esc(a.id)}" aria-label="Dauer">${this._gaOpts(a)}</select><button class="btn2 pri" data-act="gaxstart" data-z="${esc(a.id)}"${dis}${bad ? " disabled" : ""}>Wässern</button><button class="btn2" data-act="gaxtest" data-z="${esc(a.id)}"${dis}${bad ? " disabled" : ""} title="Ventil 10 Sekunden öffnen">Test</button></div>`;
  }
  _gaKSt(g) {
    if (!this._admin()) return "";
    const on = !!(g.garten || {}).steuerung, alt = ((this._gaD || {}).zones) || [];
    const have = new Set((g.zonen || []).map((z) => z.ventil).filter(Boolean));
    const frei = alt.filter((z) => z.entity && !have.has(z.entity)).length;
    const lauf = alt.some((z) => z.running), dis = this._gaBusy ? " disabled" : "";
    const notaus = on || lauf ? `<button class="btn2 gakno" data-act="gaxknotaus"${dis}>Not-Aus: alle Ventile zu</button>` : "";
    if (on) return `<div class="gaksheet gakst"><div><b>Neue Steuerung ist an</b><span class="mut sm">Wässern, Stopp und Test gehen über die Zonen der Karte. Zeitplan, Wetter-Check und Schutzfunktionen arbeiten wie bisher.</span></div><div class="gakbar">${notaus}<button class="btn2" data-act="gaxksteu" data-an="0"${dis}>Ausschalten</button></div></div>`;
    return `<div class="gaksheet gakst"><div><b>Neue Steuerung</b><span class="mut sm">Aus. Bisher steuerst du über „Jetzt“ und „Zonen“. ${frei ? frei + " bisherige Zone" + (frei === 1 ? "" : "n") + " kannst du in den neuen Garten übernehmen, die bisherigen Zonen bleiben dabei unverändert." : "Alle bisherigen Zonen sind schon übernommen."}</span></div><div class="gakbar">${frei ? `<button class="btn2" data-act="gaxkuebern"${dis}>Zonen übernehmen</button>` : ""}<button class="btn2 pri" data-act="gaxksteu" data-an="1"${dis}>Einschalten</button>${notaus}</div></div>`;
  }
  _gaKStAct(a, b) {
    if (!this._admin()) { this._toast("Nur für Admins"); return; }
    if (this._gaBusy) return;
    if (a === "gaxknotaus") { this._gaCall("garten2_notaus", {}, "Alle Ventile sind zu"); return; }
    const t = a === "gaxkuebern" ? { type: "fenster_heizung/garten2_uebernehmen" } : { type: "fenster_heizung/garten2_steuerung", an: b.dataset.an === "1" };
    this._gaBusy = true; this._render();
    this._hass.callWS(t)
      .then((r) => {
        this._g2 = { ...(this._g2 || {}), garten: r.garten };
        if (a === "gaxkuebern") { const n = r.neu.length, s = r.uebersprungen.length; this._toast(n ? `${n} Zone${n === 1 ? "" : "n"} übernommen${s ? `, ${s} übersprungen` : ""}` : "Nichts zu übernehmen"); }
        else this._toast(t.an ? "Neue Steuerung ist an" : "Neue Steuerung ist aus");
      })
      .catch((e) => this._toast((e && e.message) || "Fehlgeschlagen"))
      .finally(() => { this._gaBusy = false; this._render(); });
  }
