  /* ================= next2 N13a: Optik „Glas“ =================
     Zimmer im Hintergrund (hell/dunkel nach dem Thema in Home Assistant), 3D-Haus auf „Heute“ und die Durchsicht der Karten.
     Durchsicht je Gerät: auto (schwache Geräte bekommen dichte Karten), klar, dicht. Gespeichert im Browser (sw_glas). */
  static GLAS_BILD = "/fenster_heizung_static/img/glas/";
  _glasBild(n) { return `${this.constructor.GLAS_BILD}${n}.webp?v=1`; }
  _glasWahl() { let w = ""; try { w = swLS.getItem("sw_glas") || ""; } catch (_) { /* privater Modus */ } return ["klar", "dicht"].includes(w) ? w : "auto"; }
  _glasSchwach() {
    const n = navigator; if (n.deviceMemory && n.deviceMemory <= 3) return true;
    if (/Android/.test(n.userAgent || "") && n.hardwareConcurrency && n.hardwareConcurrency <= 4) return true;
    try { return swLS.getItem("sw_glas_langsam") === "1"; } catch (_) { return false; }
  }
  _glasDicht() { const w = this._glasWahl(); return w === "dicht" || (w === "auto" && this._glasSchwach()); }
  /* Stufe und passendes Zimmer setzen; das Bild kommt erst, wenn die Seite steht */
  _glasAn() {
    const K = this.constructor, d = this._glasDicht(), hell = this.hasAttribute("hell");
    if (K.GLAS_DICHT !== d) { K.GLAS_DICHT = d; }
    const da = this._glasDa || d, st = d ? "dicht" : da ? "klar" : "start";   /* bis das Zimmer da ist, gibt es nichts weichzuzeichnen */
    if (this.getAttribute("glas") !== st) this.setAttribute("glas", st);
    if (this._glasHell === hell) return; this._glasHell = hell; try { this._applyLook(); } catch (_) { /* Einstellungen noch nicht da */ }
    const lade = () => {
      if (this._glasHell !== hell) return; const u = this._glasBild(hell ? "tag" : "nacht"), b = new Image(); b.decoding = "async";
      b.onload = () => { const i = this.shadowRoot && this.shadowRoot.querySelector(".glasgrund i"); if (i && this._glasHell === hell) { i.style.backgroundImage = `url(${u})`; i.classList.add("da"); this._glasDa = true; this._glasAn(); this._glasMessen(); } };
      b.onerror = () => { if ((this._glasF = (this._glasF || 0) + 1) < 4) setTimeout(() => { if (this._glasHell === hell) lade(); }, 5000 * this._glasF); };   /* Netz kurz weg: noch drei Versuche */
      b.src = u;
    };
    if (this._glasEinmal) lade(); else { this._glasEinmal = 1; (globalThis.requestIdleCallback || ((f) => setTimeout(f, 300)))(lade, { timeout: 1500 }); }
  }
  /* Beim ersten Scrollen messen: ruckelt es deutlich, merkt sich das Gerät „langsam“ und stellt in der Automatik auf dichte Karten um */
  _glasMessen() {
    if (this._glasM || this._glasWahl() !== "auto" || this._glasDicht()) return; this._glasM = 1;
    const los = () => {
      window.removeEventListener("scroll", los, true); const T = []; let t0 = 0;
      const f = (t) => { if (t0) T.push(t - t0); t0 = t; if (T.length < 40) { requestAnimationFrame(f); return; }
        T.sort((a, b) => a - b); if (document.visibilityState !== "visible" || T[20] < 45 || T[20] > 900) return;
        try { swLS.setItem("sw_glas_langsam", "1"); } catch (_) { /* egal */ } this._glasAn(); this._render(); };
      requestAnimationFrame(f);
    };
    window.addEventListener("scroll", los, { capture: true, passive: true });
  }
  _glasSetze(w) { try { swLS.setItem("sw_glas", w); if (w === "auto") swLS.removeItem("sw_glas_langsam"); } catch (_) { /* egal */ } this._glasM = 0; this._glasAn(); this._render(); }
  /* Haus im Kopf von „Heute“: Tag oder Abend wie das Zimmer; ohne Solaranlage ohne Module auf dem Dach */
  _glasHaus() {
    const nacht = !this.hasAttribute("hell");
    let pv = true; try { const N = this._enNow(); pv = !!this._enState().ent.pv || !!(N && N.pv > 0); } catch (_) { /* Haus-Werte noch nicht da */ }
    return this._glasBild(`haus-${nacht ? "nacht" : "tag"}${pv ? "" : "-ohne"}`);
  }
  _glasKarte(card, lv) {
    const w = this._glasWahl(), O = [["auto", "Automatisch"], ["klar", "Klar"], ["dicht", "Dicht"]];
    return card(`<div class="sxrow stinfo st3r">${this._stIco("palette")}<span class="sxt"><b>Durchsicht der Karten ${lv("dev")}</b><small>${w === "auto" ? (this._glasDicht() ? "Dieses Gerät zeigt dichte Karten, damit es flüssig bleibt." : "Dieses Gerät zeigt klares Glas.") : w === "klar" ? "Immer klares Glas. Auf schwachen Tablets kann es ruckeln." : "Karten ohne Durchsicht, am schnellsten und am besten lesbar."}</small></span></div>
      <div class="seg" role="group" aria-label="Durchsicht der Karten" style="margin:0 14px 14px">${O.map(([k, t]) => `<button class="${w === k ? "sel" : ""}" aria-pressed="${w === k}" data-act="n2glas" data-k="${k}">${t}</button>`).join("")}</div>`);
  }
