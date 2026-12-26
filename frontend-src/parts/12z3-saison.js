  /* ================= Weihnachts-Theme (Build 1) =================
     Saison 01.12.–27.12., Phasen advent · heiligabend · feiertage · ausklang, Kerzen nach Adventssonntag, Countdown.
     Einstellungen kommen vom Backend (fenster_heizung/saison_get), das Theme-Datum rechnet das Dashboard selbst aus –
     bei „Datum simulieren“ (nur Entwickler) mit dem Versatz aus dem Backend. Die Logik entspricht saison.py. */
  async _saiLoad() { try { this._saiD = await this._hass.callWS({ type: "fenster_heizung/saison_get" }); this._saiT0 = Date.now(); } catch (_) { this._saiD = null; } }
  _saiCfg() { return { modus: "auto", lichter: true, countdown: true, ...((this._saiD && this._saiD.cfg) || {}) }; }
  _saiNow() {
    const d = this._saiD, s = d && d.sim;
    if (s && s.on && Date.now() / 1000 < s.until) return new Date(Date.now() + s.offset * 1000);
    return new Date();
  }
  _saiSundays(y) {
    const x = new Date(y, 11, 25), back = ((x.getDay() + 6) % 7 + 1) % 7 || 7;  /* JS: Sonntag = 0 → wie Python weekday()+1 */
    const v = new Date(y, 11, 25 - back);
    return [3, 2, 1, 0].map((w) => new Date(y, 11, v.getDate() - w * 7));
  }
  _saiState(now) {
    const c = this._saiCfg(), y = now.getFullYear(), m = now.getMonth(), dd = now.getDate(), day = new Date(y, m, dd);
    const inS = m === 11 && dd >= 1 && dd <= 27;
    let ph = !inS ? "aus" : dd <= 23 ? "advent" : dd === 24 ? "heiligabend" : dd <= 26 ? "feiertage" : "ausklang";
    if (c.modus === "an" && ph === "aus") ph = "advent";
    const vis = c.modus === "an" || (c.modus === "auto" && inS);
    const kz = day > new Date(y, 11, 27) ? 0 : this._saiSundays(y).filter((s) => s <= day).length;
    let ha = new Date(y, 11, 24); if (day > ha) ha = new Date(y + 1, 11, 24);
    const tage = Math.round((ha - day) / 864e5);
    const anim = this._rkCfg().anim !== "aus";
    return { ph, vis, kz, tage, mv: vis && anim, key: `${ph}|${vis}|${kz}|${tage}|${c.modus}`, day };
  }
  _sai() {
    const s = this._saiState(this._saiNow()), r = this._n2Ruhe ? this._n2Ruhe() : "lebendig";
    if (s.vis && (r === "wichtig" || (r === "ruhig" && !this._n2AufStart()))) return { ...s, vis: false, mv: false };   /* next2 N2.5: Ruhig = Schmuck nur auf der Startseite */
    return r === "ruhig" ? { ...s, mv: false } : s;   /* und dort ohne Blinken */
  }
  /* Jede Sekunde aus _tick: nur neu zeichnen, wenn sich am Theme etwas ändert (Tageswechsel, Ende der Simulation) */
  _saiTick() {
    if (!this._saiD) return;
    const k = this._sai().key;
    if (this._saiK !== undefined && this._saiK !== k) { this._saiK = k; if (this._advLoad) Promise.all([this._advLoad(), this._spnLoad ? this._spnLoad().catch(() => {}) : null]).then(() => { this._render(); if (this._modal && this._modal.type === "advent") this._renderModal(); }); this._render(); if (this._modal && this._modal.type === "sai") this._renderModal(); return; }
    this._saiK = k;
  }
  _saiKranz(n, w = 30) {
    const xs = [8, 20, 32, 44];
    const c = xs.map((x, i) => `<rect x="${x}" y="14" width="6" height="13" rx="1" fill="#e05a6b" opacity="${i < n ? 1 : 0.38}"/>${i < n ? `<ellipse cx="${x + 3}" cy="10" rx="2.3" ry="3.7" fill="#f4d58d"/><ellipse cx="${x + 3}" cy="11" rx="1" ry="1.8" fill="#fff"/>` : ""}`).join("");
    return `<svg class="saiK" width="${w}" height="${Math.round(w * 0.6)}" viewBox="0 0 58 34" aria-hidden="true"><ellipse cx="29" cy="28" rx="27" ry="6" fill="#2d7a5c"/><circle cx="10" cy="29" r="2" fill="#e05a6b"/><circle cx="29" cy="31" r="2" fill="#e05a6b"/><circle cx="48" cy="29" r="2" fill="#e05a6b"/>${c}</svg>`;
  }
  _saiText(s) {
    if (s.ph === "heiligabend") return "Frohe Weihnachten!";
    if (s.ph === "feiertage") return `${s.day.getDate() === 25 ? "1." : "2."} Weihnachtsfeiertag`;
    if (s.ph === "ausklang") return "Bis nächstes Jahr";
    const adv = s.kz ? `${s.kz}. Advent` : "Advent";
    return this._saiCfg().countdown ? `${adv} · noch ${s.tage} ${s.tage === 1 ? "Tag" : "Tage"}` : adv;
  }
  _saiLights(n = 14) {
    const s = this._sai(); if (!s.vis || !this._saiCfg().lichter) return "";
    const fs = this._advEff ? this._advEff().farbset : "klassisch";
    const C = fs !== "klassisch" && this._advLightCols ? this._advLightCols() : s.ph === "heiligabend" ? ["#f4d58d", "#fff3c0", "#f4d58d", "#ffe08a"] : s.ph === "feiertage" ? ["#e05a6b", "#f4d58d", "#ff8fa3", "#f4d58d"] : ["#e05a6b", "#f4d58d", "#3fa37a", "#8cc8f5", "#c9a6f5"];
    return `<div class="saiL${s.mv ? " mv" : ""}" aria-hidden="true" style="--t:${((Date.now() / 1000) % 3.2).toFixed(2)}s">${Array.from({ length: n }, (_, i) => `<i style="--c:${C[i % C.length]};--i:${i}"></i>`).join("")}</div>`;
  }
  /* Lichterkette und Schnee für den Kopf von „Heute“ und den Haus-Puls am Wandtablet */
  _saiSchmuck(n = 26) { return this._saiD && this._sai().vis ? this._saiLights(n) + this._saiSnow() : ""; }
  /* Tablet-Startseite mit Modulkacheln: Schmuck und Kranz-Chip an den Kopf hängen (läuft nach jedem Zeichnen) */
  _saiDeco(root) {
    if (!root || !this._saiD || !this._sai().vis) return;
    root.querySelectorAll("#main .s2tk").forEach((h) => {
      if (h.dataset.sai) return; h.dataset.sai = "1"; h.classList.add("saiB");
      h.insertAdjacentHTML("afterbegin", this._saiSchmuck(20));
      const hd = h.querySelector(":scope > .s2hd"); if (hd) hd.insertAdjacentHTML("afterend", `<div class="s2pills first">${this._saiChip()}</div>`);
    });
  }
  _saiChip() { const s = this._sai(); return s.vis ? `<span class="chip saiC"${this._advOn && this._advOn() ? ` data-act="advxkal" role="button" tabindex="0"` : ""}>${this._saiKranz(s.kz, 30)}${esc(this._saiText(s))}</span>` : ""; }
  /* Zeile in Einstellungen › Darstellung. Rechnet ohne den Ruhigen Modus, der den Schmuck außerhalb von „Heute“ ausblendet. */
  _saiStatus() {
    const c = this._saiCfg(), s = this._saiState(this._saiNow());
    return c.modus === "aus" ? "Aus" : s.vis ? `Aktiv · ${this._saiText(s)}${c.modus === "an" ? " · immer an" : ""}` : "Startet am 1. Dezember";
  }
  _saiSave(cfg) {
    this._hass.callWS({ type: "fenster_heizung/saison_set", cfg }).then((r) => { this._saiD = r; this._saiK = undefined; this._render(); this._renderModal(); })
      .catch(() => this._toast("Einstellung konnte nicht gespeichert werden"));
  }
  _saiSim(act, at) {
    const msg = { type: "fenster_heizung/saison_sim", act }; if (act === "on") { msg.at = at; msg.minutes = this._saiMin || 60; }
    this._hass.callWS(msg).then(async (r) => { this._saiD = r; this._saiK = undefined; if (this._advLoad) await this._advLoad(); this._render(); this._renderModal(); this._toast(act === "on" ? "Simulation läuft – nur das Theme" : "Simulation beendet"); })
      .catch((e) => this._toast(e && e.code === "bad_date" ? "Ungültiges Datum (Format JJJJ-MM-TTTHH:MM)" : e && e.code === "no_dev" ? "Nur mit Entwickler-Zugang" : "Simulation nicht möglich"));
  }
  _saiAct(a, b) {
    const box = this.shadowRoot.getElementById("modal");
    if (a === "saixdlg") { this._dsAuf("sai", b.dataset && b.dataset.k === "test" ? "test" : ""); if (!this._saiD) this._saiLoad().then(() => this._renderModal()); if (!this._advD && this._advLoad) this._advLoad().then(() => this._renderModal()); }
    else if (a === "saixmode") this._saiSave({ ...this._saiCfg(), modus: b.dataset.k });
    else if (a === "saixtog") { const k = b.dataset.k, c = this._saiCfg(); this._saiSave({ ...c, [k]: !c[k] }); }
    else if (a === "saixsim") this._saiSim("on", b.dataset.k);
    else if (a === "saixgo") { const i = box && box.querySelector('[data-f="saisimat"]'), m = box && box.querySelector('[data-f="saisimmin"]'); if (m) this._saiMin = +m.value || 60; this._saiSim("on", i ? i.value.trim() : ""); }
    else if (a === "saixoff") this._saiSim("off");
  }
