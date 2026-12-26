  /* ================= next2 N5.1: Einstellungen je Benutzer =================
     Beim Start holt das Panel die Werte der angemeldeten Person aus dem Backend (fenster_heizung/n2_user_get).
     Gibt es dort noch nichts, werden die Werte dieses Browsers einmalig hochgeladen. Sonst gelten die Werte aus dem Backend,
     Werte, die nur dieser Browser hat, werden ergänzt. Änderungen gehen gebündelt zurück (n2_user_set).
     Welche Werte zur Person gehören, steht in SW_SYNC (01-symbole.js). */
  _usStart(force) {
    if (!this._hass || !this._hass.callWS) return;
    if (!this._usB) {
      this._usB = true; this._usInfo = { st: "lade" };
      swLS._cb = () => { clearTimeout(this._usT); this._usT = setTimeout(() => this._usFlush(), 1200); };
      document.addEventListener("visibilitychange", () => { const I = this._usInfo; if (!document.hidden && I && (I.st === "offline" || (I.t0 && Date.now() - I.t0 > 60000))) this._usStart(true); });
    } else if (!force) return;
    if (this._usBusy) return; this._usBusy = true; clearTimeout(this._usW);
    this._hass.callWS({ type: "fenster_heizung/n2_user_get" }).then((r) => {
      const first = !(this._usInfo && this._usInfo.t0), loc = swLS.snapshot(), remote = r.v || {};
      let st = "abgeglichen", ch = false;
      if (r.neu || !Object.keys(remote).length) {
        st = Object.keys(loc).length ? "hochgeladen" : "leer";
        if (Object.keys(loc).length) { swLS.back({ set: loc, remove: [] }); this._usFlush(); }
      } else {
        ch = swLS.hydrate(remote);
        const extra = Object.fromEntries(Object.entries(loc).filter(([k]) => !(k in remote)));
        if (Object.keys(extra).length) { swLS.back({ set: extra, remove: [] }); this._usFlush(); }
      }
      this._usN = 0; const vor = this._usInfo && this._usInfo.st;
      if (ch) this._usZeitraum();
      this._usInfo = { st, n: Math.max(Object.keys(remote).length, Object.keys(loc).length), t: r.t || 0, t0: Date.now() };
      if (ch && !this._modal) this._render(); else if (ch || (this._stOpen && (!first || vor === "offline"))) this._render();
    }).catch(() => {   /* neuer Versuch von selbst: nach 5, 10, 20 … höchstens 60 Sekunden */
      this._usInfo = { st: "offline", n: 0, t: 0, t0: 0 }; this._usN = (this._usN || 0) + 1;
      this._usW = setTimeout(() => this._usStart(true), Math.min(60000, 2500 * 2 ** this._usN)); if (this._stOpen) this._render();
    }).finally(() => { this._usBusy = false; });
  }
  _usFlush() {
    const p = swLS.take(); if (!Object.keys(p.set).length && !p.remove.length) return;
    if (!this._hass || !this._hass.callWS) { swLS.back(p); return; }
    this._hass.callWS({ type: "fenster_heizung/n2_user_set", set: p.set, remove: p.remove }).then((r) => { if (this._usInfo) { this._usInfo.t = r.t || this._usInfo.t; this._usInfo.n = Object.keys(r.v || {}).length; this._usInfo.st = this._usInfo.st === "offline" ? "abgeglichen" : this._usInfo.st; if (this._stOpen) this._render(); } })
      .catch(() => { swLS.back(p); clearTimeout(this._usT); this._usT = setTimeout(() => this._usFlush(), 30000); });
  }
  /* Zeitraum von Modul 3 und 4 kam von einem anderen Gerät: übernehmen */
  _usZeitraum() {
    this._gsRg = undefined; const E = this._ens; if (!E) return;
    try { const s = JSON.parse(swLS.getItem("fh_energy") || "{}") || {}; if (EN_RANGES.includes(s.range) && s.range !== E.range) { E.range = s.range; E.off = 0; } if (s.ring) E.ring = s.ring === "now" ? "now" : "aut"; if (s.cmp) E.cmp = s.cmp === "off" ? "off" : "prev"; } catch (_) { /* gesperrt */ }
  }
  /* Zeile „Abgleich“ unter Einstellungen → Darstellung; die Taste gibt es nur, wenn der Abgleich nicht klappt */
  _usZeile() {
    const I = this._usInfo || { st: "lade" }, d = I.t ? new Date(I.t * 1000) : null, O = { hour: "2-digit", minute: "2-digit" };
    const wann = d ? d.toLocaleString("de-DE", d.toDateString() === new Date().toDateString() ? O : { day: "2-digit", month: "2-digit", ...O }) : "";
    const [t, z] = { lade: ["Favoriten, Reiter, Ansichten und Zeiträume", `<span class="dsp1 n">Lädt …</span>`], leer: ["Noch nichts zu speichern. Favoriten und Reiter, die du setzt, kommen auf alle deine Geräte", ""],
      offline: ["Gerade nicht erreichbar. Deine Werte bleiben hier und werden später übertragen", `<button class="btn2" data-act="usnow">Erneut versuchen</button>`] }[I.st] || ["Favoriten, Reiter, Ansichten und Zeiträume", `<span class="dsp1">Abgeglichen${wann ? ` · ${wann}` : ""}</span>`];
    return this._dsKopf("people", "#60a5fa", "Abgleich", "", t, z);
  }
  _usAct(a) {
    if (a === "usnow") { this._usFlush(); this._usStart(true); this._toast("Einstellungen werden abgeglichen"); return true; }
    return false;
  }
