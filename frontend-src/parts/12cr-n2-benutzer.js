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
      document.addEventListener("visibilitychange", () => { if (!document.hidden && this._usInfo && this._usInfo.t0 && Date.now() - this._usInfo.t0 > 60000) this._usStart(true); });
    } else if (!force) return;
    if (this._usBusy) return; this._usBusy = true;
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
      this._usInfo = { st, n: Math.max(Object.keys(remote).length, Object.keys(loc).length), t: r.t || 0, t0: Date.now() };
      if (ch && !this._modal) this._render(); else if (ch || (this._stOpen && !first)) this._render();
    }).catch(() => { this._usInfo = { st: "offline", n: 0, t: 0, t0: 0 }; }).finally(() => { this._usBusy = false; });
  }
  _usFlush() {
    const p = swLS.take(); if (!Object.keys(p.set).length && !p.remove.length) return;
    if (!this._hass || !this._hass.callWS) { swLS.back(p); return; }
    this._hass.callWS({ type: "fenster_heizung/n2_user_set", set: p.set, remove: p.remove }).then((r) => { if (this._usInfo) { this._usInfo.t = r.t || this._usInfo.t; this._usInfo.n = Object.keys(r.v || {}).length; this._usInfo.st = this._usInfo.st === "offline" ? "abgeglichen" : this._usInfo.st; if (this._stOpen) this._render(); } })
      .catch(() => { swLS.back(p); clearTimeout(this._usT); this._usT = setTimeout(() => this._usFlush(), 30000); });
  }
  /* Karte unter Einstellungen → Darstellung */
  _usCard(card) {
    const I = this._usInfo || { st: "lade" }, anz = Object.keys(swLS.snapshot()).length;
    const txt = { lade: "Wird abgeglichen …", leer: "Noch nichts zu speichern. Favoriten und Reiter, die du setzt, erscheinen auf allen deinen Geräten.", hochgeladen: `Die ${anz} Werte aus diesem Browser sind jetzt in deinem Konto. Auf anderen Geräten erscheinen sie nach dem nächsten Öffnen.`, abgeglichen: "Deine Favoriten, Reiter und Ansichten sind auf allen Geräten gleich.", offline: "Der Abgleich ist gerade nicht erreichbar. Deine Werte bleiben in diesem Browser und werden später übertragen." }[I.st];
    const wann = I.t ? new Date(I.t * 1000).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
    return card(`<div class="sxrow stinfo st3r">${this._stIco("user")}<span class="sxt"><b>Deine Einstellungen <em class="stlv l2" title="Gilt für dich auf allen Geräten">👤 auf allen deinen Geräten</em></b><small>${txt}</small></span></div>
      <div class="sxrow stinfo st3r"><span class="sxt" style="min-width:0"><small>${anz} Werte abgleichbar${wann ? ` · zuletzt gespeichert ${wann}` : ""}. Die Tablet-Kennung bleibt je Gerät.</small></span><button class="btn2" data-act="usnow" style="flex:none;width:auto">${ic("refresh", 16)} Jetzt abgleichen</button></div>`);
  }
  _usAct(a) {
    if (a === "usnow") { this._usFlush(); this._usStart(true); this._toast("Einstellungen werden abgeglichen"); return true; }
    return false;
  }
