  /* Alle Stile in der Reihenfolge der Teile; Nachladepakete (Tablet) fehlen, bis sie geladen sind */
  _cssAlles() {
    return `${swLazyDa("methoden") ? "" : CSS_KERN}${CSS_MAIN}${CSS_RK}${CSS_GH}${CSS_SUP}${CSS_STS}${CSS_UMF}${CSS_S2}${CSS_GOE}${CSS_SF2}${CSS_WT}${CSS_SAI}${CSS_SB}${typeof CSS_N2H !== "undefined" ? CSS_N2H : ""}${CSS_MQX}${typeof CSS_TM2 !== "undefined" ? CSS_TM2 : ""}${typeof CSS_TM2M !== "undefined" ? CSS_TM2M : ""}${typeof CSS_TM2K !== "undefined" ? CSS_TM2K : ""}${CSS_KD}${CSS_MR}${CSS_LG8}${CSS_AW}${CSS_GA2}${CSS_SPO}${(globalThis.swNext2 && globalThis.swNext2.tokensCss) || ""}:host([n2leiste]) #main .mrf,:host([n2leiste]) #main .bar .spnb,:host([n2leiste]) #main .bar .mrlab,:host([n2leiste]) #main .bar .mrsto,:host([n2leiste]) #main .bar .mrall,:host([n2leiste]) #main .bar [data-act="mdst"],:host([n2leiste]) #main .bar .mtab.labt,:host([n2leiste]) #main .bar .mtab.sto,:host([n2leiste]) #main [data-act="mdroff"],:host([n2leiste]) #main .bar{display:none!important}:host([n2leiste]) #main{padding-top:14px}:host([n2ruhe=ruhig]) .saiS{display:none!important}:host([n2ruhe=ruhig]) .saiL i{animation:none!important}:host([n2ruhe=wichtig]){--sw-thema-zeit-schnell:0ms;--sw-thema-zeit-normal:0ms;--sw-thema-zeit-ruhig:0ms}:host([n2ruhe=wichtig]) *,:host([n2ruhe=wichtig]) *::before,:host([n2ruhe=wichtig]) *::after{animation:none!important;transition:none!important}${CSS_GLAS}`;
  }
  /* true: Das Tablet-Paket wird gerade geladen, der Aufbau folgt danach von selbst */
  _lazyWarte() {
    if (!this._lzH) {
      /* Paket da: Stile ergänzen, Symbol-Bibliothek neu aufbauen (jetzt vollständig), einmal neu zeichnen (Store-Punkt) */
      this._lzH = () => {
        const st = this.shadowRoot && this.shadowRoot.querySelector("style"); if (st) st.textContent = this._cssAlles();
        this.constructor._GX = null;
        if (!this._lzR) { this._lzR = 1; Promise.resolve().then(() => { this._lzR = 0; if (this._hass) this._render(); }); }
      };
      this._lzF = () => this._lazyFehlt();
      window.addEventListener("sw-lazy", this._lzH);
      window.addEventListener("sw-lazy-fehlt", this._lzF);
    }
    let w = false;
    try { w = this._tmOn() && !(swLazyDa("tablet") && swLazyDa("methoden")); } catch (_) { /* Konfiguration noch nicht da */ }
    if (!w) return false;
    if (!this._lazyL) {
      this._lazyL = Promise.all([swLazy("tablet"), swMethoden()]).then(() => {
        this._lazyL = null;
        const st = this.shadowRoot && this.shadowRoot.querySelector("style");
        if (st) st.textContent = this._cssAlles();
        this._render();
      }, () => { setTimeout(() => { this._lazyL = null; this._render(); }, 5000); });
    }
    return true;
  }
  /* Nachladepaket fehlt (404): Die Seite stammt von vor einem Update. Einmal je Version neu laden, nie mitten in einer Eingabe. */
  _lazyFehlt(n = 0) {
    let done = ""; try { done = sessionStorage.getItem("fh_lazy_reload") || ""; } catch (_) { return; }
    if (done === FE_VER || n > 30) return;
    const ae = this.shadowRoot && this.shadowRoot.activeElement;
    if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) { setTimeout(() => this._lazyFehlt(n + 1), 20000); return; }
    try { sessionStorage.setItem("fh_lazy_reload", FE_VER); } catch (_) { return; }
    location.reload();
  }
  _build() {
    const sr = this.shadowRoot;
    sr.innerHTML = `<style>${this._cssAlles()}</style><div class="glasgrund" aria-hidden="true"><i></i></div>${globalThis.swNext2 && globalThis.swNext2.huelle ? `<sw-huelle><sw-seitenleiste slot="leiste"></sw-seitenleiste><sw-kopf slot="kopf"></sw-kopf><div id="main"></div></sw-huelle><sw-suche></sw-suche><sw-befehl></sw-befehl>` : `<div id="main"></div>`}<div id="modal"></div><div id="toast"></div>`;
    this._built = true; this._t0 = Date.now(); this._glasAn();
    /* N6.7: gleicher Inhalt bleibt stehen (kein Flackern, Position bleibt); nach Tippen oder Klicken wird immer neu gezeichnet */
    this._n2Gleich(sr.getElementById("main")); this._n2Gleich(sr.getElementById("modal"));
    for (const t of ["pointerdown", "keydown", "click", "input", "change"]) sr.addEventListener(t, () => { this._n2HandT = performance.now(); }, true);
    /* next2 N2.2: Seitenleiste → dieselben Aktionen wie die Knöpfe im Banner; Breite der Hülle → Banner verschlanken */
    sr.addEventListener("sw-navigiere", (e) => { const d = e.detail || {}; if (this._n2ZAct(d.act, d.k || "")) return;
      if (d.act === "n2info") { const k = sr.querySelector("sw-kopf"); if (k) k.zeigeInfo(); return; }
      if (d.seite) { this._igOpen = this._ortOpen = this._labOpen = this._stOpen = this._loOpen = false; this._mrInfo = false; if (d.act !== "mdrall") this._mrAllOpen = false; }   /* Seitenwechsel aus der Leiste: andere Seiten schließen (im Banner lagen sie nie übereinander) */
      const b = document.createElement("button"); b.dataset.act = d.act; b.dataset.k = d.k || ""; try { this._act(d.act, b); } catch (err) { console.error("fenster_heizung", d.act, err); } });
    { const su = sr.querySelector("sw-suche"); if (su) su.quelle = (q) => this._n2Suche(q); }   /* next2 N2.6 */
    { const bf = sr.querySelector("sw-befehl"); if (bf) bf.addEventListener("sw-ausfuehren", () => { if (bf.onausfuehren) bf.onausfuehren(); }); }   /* next2 N2.7 */
    /* next2: Bausteine direkt im Panel (z. B. Hausfluss-Seite) melden Wechsel und Einstellungen über data-n2act */
    sr.addEventListener("sw-wechsel", (e) => { const t = e.target; if (!t || !t.dataset || !t.dataset.n2act) return; const b = document.createElement("button"); b.dataset.k = b.dataset.v = String((e.detail || {}).wert); this._act(t.dataset.n2act, b); });
    sr.addEventListener("sw-einstellungen", (e) => { const t = e.target; if (!t || !t.dataset || !t.dataset.n2act) return; if (this._n2SaAuf && this._n2SaAuf(t.getAttribute("modul"), t)) return; this._act(t.dataset.n2act, t); });   /* N8: zuerst die Sätze */
    sr.addEventListener("change", (e) => { const i = e.target; if (i && i.dataset && i.dataset.n2pf === "kal") this._n2PfAct("n2pfkal", i.value); });   /* N8: Kalender für das Urlaubs-Profil */
    sr.addEventListener("sw-breite", () => { try { this._n2Leiste(); } catch (_) { /* egal */ } });
    /* Aufklappbereiche (<details>) merken: Home Assistant meldet laufend neue Werte, jeder Neuaufbau würde sie sonst wieder zuklappen (2026.11.4.3b5) */
    sr.addEventListener("toggle", (e) => { const d = e.target; if (d && d.tagName === "DETAILS" && !this._dkBusy) { const k = this._dKey(d); if (k) (this._dOpen = this._dOpen || {})[k] = d.open; } }, true);
    /* Ein Klick zählt nur, wenn der Finger oder die Maus auch hier aufgesetzt wurde. So lösen Geisterklicks (zum Beispiel nach dem Antippen der Seitenleiste oder beim Wischen) keine Schaltfläche aus. Tastatur (detail 0) bleibt erlaubt. */
    const sig = (b) => `${b.dataset.act}|${b.dataset.k || ""}|${b.dataset.id || ""}|${b.dataset.i || ""}`;
    /* Modul 10 · Bauen in 3D: Ziehen in der Szene (nur im Bearbeiten-Modus) */
    for (const [ev, k] of [["pointerdown", "d"], ["pointermove", "m"], ["pointerup", "u"], ["pointercancel", "c"]]) sr.addEventListener(ev, (e) => { if (this._gaDr && this._gaPtr) this._gaPtr(e, k); });
    sr.addEventListener("wheel", (e) => { if (this._gaDr && this._gaWheel) this._gaWheel(e); }, { passive: false });
    /* Auf der Szene gehört jede Fingerbewegung der Szene: kein Seitenscrollen, kein Browser-Zoom (iPad und Handy brauchen das zusätzlich zu touch-action) */
    const gsz = (e) => this._gaDr && e.target && e.target.closest && e.target.closest(".gascn[data-edit]");
    sr.addEventListener("touchmove", (e) => { if (gsz(e) && e.cancelable) e.preventDefault(); }, { passive: false });
    /* Die Szene wird beim Ziehen neu gezeichnet, das berührte Element ist dann aus der Seite entfernt. Seine Touch-Ereignisse erreichen den Listener oben nicht mehr (sie sprudeln nicht nach oben), der Browser würde das Ziehen als Seitenwischen übernehmen und abbrechen. Darum hängt der Listener direkt am berührten Element. */
    sr.addEventListener("touchstart", (e) => {
      if (!gsz(e)) return;
      const t = e.target, pd = (ev) => { if (ev.cancelable) ev.preventDefault(); };
      const off = () => { t.removeEventListener("touchmove", pd); t.removeEventListener("touchend", off); t.removeEventListener("touchcancel", off); };
      t.addEventListener("touchmove", pd, { passive: false }); t.addEventListener("touchend", off); t.addEventListener("touchcancel", off);
      if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault();
    }, { passive: false });
    sr.addEventListener("pointerdown", (e) => { const b = e.target.closest && e.target.closest("[data-act]"); this._pd = b ? { s: sig(b), t: Date.now() } : null; }, true);
    /* Solange ein Finger oder die Maus auf einer Schaltfläche liegt, wird die Seite nicht neu aufgebaut. Sonst verschwindet die Schaltfläche zwischen Aufsetzen und Loslassen, wenn Home Assistant gerade einen Wert meldet, und der Tipp geht verloren. Danach wird nachgezogen. */
    const rel = () => { clearTimeout(this._prT); this._prT = setTimeout(() => { this._press = false; if (this._prPend) { this._prPend = false; this._render(); } }, 60); };
    sr.addEventListener("pointerdown", (e) => { if (e.target.closest && e.target.closest("[data-act],[data-handle]")) { this._press = true; clearTimeout(this._prT); this._prT = setTimeout(() => { this._press = false; if (this._prPend) { this._prPend = false; this._render(); } }, 1500); } }, true);
    ["pointerup", "pointercancel", "click"].forEach((n) => sr.addEventListener(n, rel, true));
    /* Beim Wischen und Ausrollen (iPad, Handy, Mausrad) wird die Seite nicht neu aufgebaut. Ein Neuaufbau würde das Ausrollen anhalten und die Leiste ruckeln lassen. Danach wird nachgezogen. */
    let tx = 0, ty = 0;
    const hold = (ms) => { this._hold = Date.now() + ms; clearTimeout(this._holdT); this._holdT = setTimeout(() => { this._hold = 0; if (this._prPend) { this._prPend = false; this._render(); } }, ms + 40); };
    sr.addEventListener("touchstart", (e) => { const t = e.touches[0]; if (t) { tx = t.clientX; ty = t.clientY; } this._tmv = false; }, { passive: true, capture: true });
    sr.addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t && Math.abs(t.clientX - tx) + Math.abs(t.clientY - ty) > 8) { this._tmv = true; hold(5000); } }, { passive: true, capture: true });
    ["touchend", "touchcancel"].forEach((n) => sr.addEventListener(n, () => { if (this._tmv) { this._tmv = false; hold(1400); } }, { passive: true, capture: true }));
    sr.addEventListener("wheel", () => hold(450), { passive: true, capture: true });
    sr.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (!b) return; if (e.detail !== 0 && !(this._pd && this._pd.s === sig(b) && Date.now() - this._pd.t < 2000)) return; if (b.dataset.act === "mdst" && Date.now() - (this._t0 || 0) < 1200) return; try { this._act(b.dataset.act, b); } catch (err) { console.error("fenster_heizung", b.dataset.act, err); this._toast("Fehler bei „" + b.dataset.act + "“: " + (err && err.message || err)); } });
    /* Wischen auf der Modulleiste soll nicht die Seitenleiste von Home Assistant öffnen. */
    sr.addEventListener("touchstart", (e) => { if (e.target.closest && e.target.closest(".mbar,.rdays,.sxl,.ohint,.mrc")) e.stopPropagation(); }, { passive: true });
    const hov = (e) => { const c = e.target.closest && e.target.closest(".rchart"); if (!c || !this._repGeo) return; const bb = c.getBoundingClientRect(), g = this._repGeo; this._repHover(Math.min(1439, Math.max(0, ((e.clientX - bb.left) / bb.width * g.W - g.L) / g.iw * 1440))); };
    sr.addEventListener("pointermove", hov); sr.addEventListener("pointerdown", hov);
    const whv = (e) => { const c = e.target.closest && e.target.closest(".wwc2"); if (!c || !this._wwGeo) return; const bb = c.getBoundingClientRect(), g = this._wwGeo; this._wwHover(Math.min(g.total, Math.max(0, ((e.clientX - bb.left) / bb.width * g.W - g.L) / g.iw * g.total))); };
    sr.addEventListener("pointermove", whv); sr.addEventListener("pointerdown", whv);
    const hhov = (e) => { const c = e.target.closest && e.target.closest(".hchart"); if (!c || !this._hrGeo) return; const bb = c.getBoundingClientRect(), g = this._hrGeo; this._hrHover(Math.min(1439, Math.max(0, Math.round((((e.clientX - bb.left) / bb.width) * g.W - g.L) / g.iw * 1440)))); };
    sr.addEventListener("pointermove", hhov); sr.addEventListener("pointerdown", hhov);
    sr.addEventListener("input", (e) => this._onInput(e.target));
    sr.addEventListener("keydown", (e) => { if (e.key !== "Enter" && e.key !== " ") return; const g = e.target && e.target.closest && e.target.closest("g[data-act], [role=\"button\"][data-act]:not(button)"); if (!g || (e.target !== g && e.target.closest("button,a,input,select,textarea"))) return; e.preventDefault(); try { this._act(g.dataset.act, g); } catch (err) { console.error("fenster_heizung", g.dataset.act, err); } });
    sr.addEventListener("pointerdown", (e) => { this._lpt = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true);
    sr.addEventListener("pointerdown", (e) => { const g = e.target.closest("[data-handle]"); if (g) this._dragStart(e, g); });
    sr.addEventListener("focusout", (e) => { if (this._renderHeld && e.target && e.target.classList && (e.target.classList.contains("grkq") || e.target.classList.contains("grzr"))) { this._renderHeld = false; setTimeout(() => this._render(), 50); } });
    sr.addEventListener("input", (e) => { const t = e.target; if (t.dataset && t.dataset.f === "grzr") { const Z = this._grZrSt(); Z.i = Number(t.value); const c = (this._grZrC || {})[Z.day], lb = t.parentNode.querySelector(".grzt"); if (lb && c && c.d) lb.textContent = this._grZrTime(c.d, Z.i) + " Uhr"; this._grZrDraw(sr, Z.i); return; } if (t.dataset && t.dataset.f === "gfind") { this._grFindQ = t.value; const fr = t.parentNode.querySelector(".grfr"); if (fr) fr.innerHTML = this._grFindRes(t.value); return; } if (t.dataset && t.dataset.f === "enq") { const bx = t.closest(".grkc[data-pp]"); if (bx) { if (e.isTrusted) this._grPg = 0; this._grKatApply(sr); return; } const q = t.value.trim().toLowerCase(); let n = 0; t.closest(".pkbox").querySelectorAll(".pkrow").forEach((r) => { const ok = !q || r.dataset.s.includes(q); r.hidden = !ok; if (ok) n++; }); const z = t.closest(".pkbox").querySelector(".pkno"); if (z) z.hidden = n > 0; } });
    /* Uhrzeit aus zwei Feldern (Stunde, Minute) statt <input type="time">: Das Auswahlrad der Mac-App von Home Assistant
       (iPad-App auf dem Mac) bringt die App zum Absturz. Das unsichtbare Feld dahinter trägt Wert und data-Angaben wie bisher. */
    sr.addEventListener("change", (e) => { const t = e.target; if (t && t.dataset && t.dataset.tin) { e.stopImmediatePropagation(); this._tInDone(t); } }, true);
    sr.addEventListener("keydown", (e) => { const t = e.target; if (t && t.dataset && t.dataset.tin && e.key === "Enter") { e.preventDefault(); t.blur(); }
      else if (t && t.getAttribute && t.getAttribute("role") === "button" && t.dataset && t.dataset.act && t.tagName !== "BUTTON" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); t.click(); } });
    sr.addEventListener("change", (e) => { const t = e.target; if (t && t.dataset && t.dataset.gapf) { const f = t.files && t.files[0]; t.value = ""; this._gaPlanLoad(f); return; } });
    sr.addEventListener("change", (e) => this._onChange(e.target));
    this._sfxBind(sr);
    if (this._grDragBind) this._grDragBind(sr);
    if (this._grKeyBind) this._grKeyBind();
    if (this._grZoomBind) this._grZoomBind(sr);
  }

  /* Uhrzeit-Felder: zwei kleine Zahlenfelder „08 : 00“, funktionieren in allen Apps und Browsern */
  _tIn(v, dis = false, label = "Uhrzeit") {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(v || "")), h = m ? m[1].padStart(2, "0") : "", mi = m ? m[2] : "";
    const a = (k, val, l) => `<input class="tinp" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" data-tin="${k}" value="${val}" placeholder="${k === "h" ? "hh" : "mm"}" aria-label="${esc(label)}: ${l}" ${dis ? "disabled" : ""}>`;
    return a("h", h, "Stunde") + `<b class="tinc">:</b>` + a("m", mi, "Minute");
  }
  _tInDone(t) {
    const w = t.closest(".tin"); if (!w) return;
    const H = w.querySelector('[data-tin="h"]'), M = w.querySelector('[data-tin="m"]'), hid = w.querySelector('input[type="hidden"]'); if (!H || !M || !hid) return;
    const n = (x, mx) => { const v = parseInt(String(x.value).replace(/\D/g, ""), 10); return isFinite(v) ? Math.min(mx, Math.max(0, v)) : null; };
    let h = n(H, 23), m = n(M, 59);
    if (h == null && m == null) return;
    if (h == null) h = 0; if (m == null) m = 0;
    H.value = String(h).padStart(2, "0"); M.value = String(m).padStart(2, "0");
    const val = `${H.value}:${M.value}`; if (hid.value === val) return;
    hid.value = val;
    this._onInput(hid); this._onChange(hid);
  }
  _onChange(t) {
    if (this._advInput && this._advInput(t)) return;
      if (t.dataset && t.dataset.f === "mwset") { this._mwAssign(t.dataset.k, t.value); return; }
      if (t.dataset && t.dataset.f === "vcalkw" && this._modal && this._modal.type === "pset") { this._modal.draft.cal_kw = t.value.trim(); this._renderModal(); return; }
      if (t.dataset && t.dataset.f === "vcal" && this._modal && this._modal.type === "pset") { this._modal.draft.cal = t.value; this._renderModal(); return; }
      if (t.dataset && t.dataset.f === "vvlv") { const v = { ...this._vcfg() }, o = { ...(v.vlvsrc || {}) }; if (t.value) o[t.dataset.e] = t.value; else delete o[t.dataset.e]; v.vlvsrc = o; this._gen.valve = v; this._vlvC = {}; this._repCache = null; this._saveGen(); this._renderModal(); return; }
      if (t.dataset && (t.dataset.f === "vnotify" || t.dataset.f === "vwarn" || t.dataset.f === "vdays" || t.dataset.f === "vbat" || t.dataset.f === "vbatinv")) { const v = { ...this._vcfg() }; if (t.dataset.f === "vbat" || t.dataset.f === "vbatinv") { const bs = { ...(v.batsrc || {}) }, e = t.dataset.e, cur = bs[e] || { src: "", inv: false }; if (t.dataset.f === "vbat") { if (t.value) bs[e] = { src: t.value, inv: t.value.startsWith("binary_sensor.") ? !!cur.inv : false }; else delete bs[e]; } else if (bs[e]) bs[e] = { ...bs[e], inv: t.checked }; v.batsrc = bs; } else if (t.dataset.f === "vnotify") v.notify = t.value; else if (t.dataset.f === "vdays") { const n = Number(String(t.value).replace(",", ".")); v.days = isFinite(n) ? Math.min(60, Math.max(1, Math.round(n))) : 7; } else { const n = Number(String(t.value).replace(",", ".")); v.warn = isFinite(n) ? Math.min(60, Math.max(11, Math.round(n))) : 20; } this._gen.valve = v; this._saveGen(); this._renderModal(); return; }
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("msx") && this._msChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("mqx") && this._mqChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("lfx") && this._lfChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("ehx") && this._ehChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("wz") && this._wzChange(t)) return;
      if (t.dataset && t.dataset.f && (t.dataset.f.startsWith("md") || t.dataset.f.startsWith("ww") || t.dataset.f.startsWith("en") || t.dataset.f.startsWith("gs") || t.dataset.f.startsWith("ev")) && this._mdChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("labf_") && this._labChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("ort") && this._ortChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("ig") && this._igChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("wxs") && this._wxsChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("mux") && this._muxChange && this._muxChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("adx") && this._adxChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("lix") && this._lixChange && this._lixChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("grx") && this._grChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("efx") && this._efxChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("tgx") && this._tgxChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("hz") && this._hzChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("tm") && this._tmChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("spx") && this._spChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("sfx") && this._sfxChange(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("grx") && this._grB7Change && this._grB7Change(t)) return;
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("wb") && this._wbChange(t)) return;
      if (this._lookChange(t)) return;
      if (t.dataset && t.dataset.k === "htr_steps" && this._modal && this._modal.type === "opt") { this._renderModal(); return; }
      if (t.dataset && t.dataset.f && t.dataset.f.startsWith("v") && this._modal && this._modal.type === "vac") { const k = { vfrom: "from", vto: "to", vtime: "preheat_time" }[t.dataset.f]; this._modal.draft[k] = t.value; if (k === "from" && t.value > this._modal.draft.to) this._modal.draft.to = t.value; this._renderModal(); }
      else if (t.dataset && t.dataset.f === "gname" && this._modal) { this._modal.draft.name = t.value; }
      else if (t.dataset && t.dataset.f === "time" && this._modal) { this._modal.draft.entries[+t.dataset.i].time = t.value || "00:00"; this._renderModal(); }
  }
  _onInput(t) { if (t.dataset && t.dataset.f === "umftext") { this._umfInput(t); return; } if (t.dataset && t.dataset.f === "kmhist") { this._kmHist = { ...(this._kmHist || {}), txt: t.value }; return; } if (t.dataset && t.dataset.f === "wtf") { this._wtIn(t); return; } if (t.dataset && t.dataset.f && t.dataset.f.startsWith("adx") && this._adxInput && this._adxInput(t)) return; if (t.dataset && t.dataset.f === "sfpq") { const q = t.value.trim().toLowerCase(); t.closest(".sfpk").querySelectorAll(".sfprw").forEach((r) => { r.hidden = !!q && !(r.dataset.q || "").includes(q); }); return; } if (t.dataset && t.dataset.f === "stq") { this._stInput(t); return; } if (t.dataset && t.dataset.f === "pkq") { this._pkInput(t); return; } if (t.dataset && (t.dataset.f === "msxname" || t.dataset.f === "msxn") && this._msChange(t)) return; if (t.dataset && t.dataset.f === "lfxname" && this._lfChange(t)) return; if (t.dataset && t.dataset.f === "hpre" && this._modal && this._modal.type === "opt") { const D = this._modal.draft, a = Array.isArray(D.htr_presets) ? [...D.htr_presets] : []; a[+t.dataset.i] = t.value; D.htr_presets = a; return; } if (t.dataset && t.dataset.f === "oadd" && this._modal && this._modal.type === "opt") { if (t.value) { this._modal.draft[t.dataset.k].push(t.value); this._renderModal(); } return; } if (t.dataset && t.dataset.f === "oval" && this._modal && this._modal.type === "opt") { const D = this._modal.draft; D[t.dataset.k] = t.dataset.num ? (t.value === "" ? "" : Number(t.value)) : t.value; if (t.tagName === "SELECT" || t.dataset.k === "room_area") this._renderModal(); return; } if (t.dataset && t.dataset.f === "gname" && this._modal) this._modal.draft.name = t.value;  }

  /* ---------------- Aktionen ---------------- */
  _act(a, b) {
    if (a === "fhwahl") { this._n2FhR = b.dataset.k; this._render(); return; }   /* next2 N4.4a: Raum für „Warum gerade so?“ */
    if (a === "usnow" && this._usAct(a)) return;
    if (a === "msxopen" || a === "msxdone" || a === "msxtog") { this._n2MsAct(a, b); return; }
    if (a === "n2hw") { this._n2HwGo(b.dataset.k); return; }
    if (a && a.startsWith("n2h") && this._n2HAct && this._n2HAct(a, b)) return;   /* next2 N3.2: Startseite */
    if (a && a.startsWith("n2") && this._n2ZAct && this._n2ZAct(a, (b && b.dataset && b.dataset.k) || "")) { this._mrBell = false; return; }   /* next2: Neuigkeiten aus der Glocke */
    if (a === "stdrok") { this._stDrSave(); return; }
    if (a === "stdrno") { this._stDrDrop(); return; }
    if (a === "stmode") { this._stModeSet(b.dataset.k); if (this._stEmb()) this._renderModal(); else this._render(); return; }
    if (a === "stxpshow" || a === "stxphide") { this._stXpOnce = a === "stxpshow"; this._renderModal(); return; }
    if ((a === "close" || a === "evdone" || a === "mdsta" || a === "mdsts" || a === "mdstx" || a === "mdgo") && this._stDrGuard()) return;
    const m = this._modal, i = +b.dataset.i, id = b.dataset.id;
    /* Tablet-Modus (2026.11.5b13): Sprünge in ein anderes Modul („Hausfluss“, Knoten im Energiefluss) öffnen die Tablet-Seite.
       Vorher wechselte nur das Modul der normalen Ansicht im Hintergrund, auf dem Tablet passierte sichtbar nichts. */
    if (a === "mdgo" && this._tmOn && this._tmOn()) {
      const k = b.dataset.k;
      if (this._tmItems().some((x) => x.id === k)) { this._modal = null; this._renderModal(); this._tmAct("tmgo", { dataset: { k } }); }
      else this._toast((this._tmC().dock_hide || []).includes(k) ? "Dieses Modul ist auf diesem Tablet ausgeblendet (Tablet-Einstellungen → Module)" : "Dieses Modul ist nicht eingeschaltet");
      return;
    }
    if (a === "menu") this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true }));
    else if (a === "pkopen") { const was = this._pkId === b.dataset.pid; this._pkId = was ? null : b.dataset.pid; if (!was) this._pkS = null; this._renderModal(); if (!this._modal) this._render(); }
    else if (a === "pktab" || a === "pkarea" || a === "pkflt" || a === "pkmore" || a === "pkall" || a === "pkqclr") this._pkAct(a, b);
    else if (a === "mwpx") { this._pkId = null; this._pkS = null; const m = this._modal; this._modal = m && m.k ? { type: "mwdet", k: m.k } : null; this._renderModal(); }
    else if (a === "pkpick") { const meta = (this._pkReg || {})[b.dataset.pid]; this._pkId = null; if (meta) { const t = { dataset: { ...meta }, value: b.dataset.v, tagName: "SELECT" }; this._onInput(t); this._onChange(t); } this._renderModal(); }
    else if (a.startsWith("md") || a.startsWith("ww") || a.startsWith("en") || (a.startsWith("gs") && a !== "gsum") || a.startsWith("ev")) this._mdAct(a, b);
    else if (a.startsWith("saix")) this._saiAct(a, b);
    else if (a.startsWith("sbx")) this._sbAct(a, b);
    else if (a.startsWith("advx")) this._advAct(a, b);
    else if (a.startsWith("msx")) this._msAct(a, b);
    else if (a.startsWith("lfx")) this._lfAct(a, b);
    else if (a.startsWith("ehx")) this._ehAct(a, b);
    else if (a.startsWith("ort")) this._ortAct(a, b);
    else if (a.startsWith("lab")) this._labAct(a, b);
    else if (a.startsWith("sto")) this._stoAct(a, b);
    else if (a.startsWith("ig")) this._igAct(a, b);
    else if (a.startsWith("gax")) this._gaAct(a, b);
    else if (a.startsWith("wxs")) this._wxsAct(a, b);
    else if (a.startsWith("tfx")) this._tfAct(a, b);
    else if (a.startsWith("mux")) { if (this._muxAct) this._muxAct(a, b); }
    else if (a.startsWith("adx")) this._adxAct(a, b);
    else if (a.startsWith("lix")) { if (this._lixAct) this._lixAct(a, b); }
    else if (a.startsWith("tgx")) this._tgxAct(a, b);
    else if (a.startsWith("efx") || a.startsWith("efn")) this._efxAct(a, b);   /* efn…: Neue Ansicht von Modul 19 (Zeitreise, Blick nach vorn, Anordnen) */
    else if (a.startsWith("hz")) this._hzAct(a, b);
    else if (a === "mphide" || a === "mpdhide" || a === "mpreset") this._mpAct(a, b);
    else if (a.startsWith("tm") && a !== "tmin") this._tmAct(a, b);
    else if (a.startsWith("spn")) this._spnAct(a, b);
    else if (a.startsWith("sup")) this._supAct(a, b);
    else if (a.startsWith("sts")) this._stsAct(a, b);
    else if (a.startsWith("umf")) this._umfAct(a, b);
    else if (a.startsWith("errx")) this._errAct(a, b);
    else if (a.startsWith("lgx")) this._lgAct(a, b);
    else if (a.startsWith("mqx")) this._mqAct(a, b);
    else if (a === "clipback") { this._modal = this._clipBack || null; this._clipBack = null; this._renderModal(); }
    else if (a.startsWith("mx") && this._mxAct) this._mxAct(a, b);
    else if (a.startsWith("spx")) this._spAct(a, b);
    else if (a.startsWith("sfx")) this._sfxAct(a, b);
    else if (a.startsWith("wb")) this._wbAct(a, b);
    else if (["gtog", "gsw", "gmv", "gedit", "gadd", "gpick", "gicon", "gsave", "gdel"].includes(a)) this._gActions(a, b);
    else if (a === "opt") this._optOpen(id);
    else if (a === "oadd") this._nav(HA_PAGE);
    else if (a === "wz") this._wzOpen();
    else if (a === "diag") this._dgOpen(b.dataset.k);
    else if (a.startsWith("dg") && m && m.type === "diag") this._dgAct(a, b);
    else if (a.startsWith("wz") && m && m.type === "wiz") this._wzAct(a, b);
    else if (m && m.type === "opt") this._optAct(a, b);
    else if (a === "rep") this._repOpen(id);
    else if (a === "repday") { m.day = b.dataset.d; m.keepScroll = b.closest(".rdays").scrollLeft; this._repLoad(m).then(() => {}); this._renderModal(); }
    else if (a === "repnav") { const ds = this._repDays(), k = ds.findIndex((x) => x.iso === m.day) + +b.dataset.s; if (ds[k]) { m.day = ds[k].iso; m.keepScroll = this.shadowRoot.querySelector(".rdays")?.scrollLeft; this._repLoad(m).then(() => {}); this._renderModal(); } }
    else if (a === "sw") this._hass.callService("switch", "toggle", { entity_id: b.dataset.sw });
    else if (a === "edit") { this._edit = true; this._render(); }
    else if (a === "done") { this._edit = false; this._render(); }
    else if (a === "view") { try { swLS.setItem("fh_view", b.dataset.k); } catch (_) { /* Speicher gesperrt */ } this._render(); }
    else if (a === "plan") this._openPlan(id);
    else if (a === "icon") { this._modal = { type: "icon", id }; this._renderModal(); }
    else if (a === "airsetup") { this._optOpen(id).then(() => { if (this._modal && this._modal.type === "opt") { this._modal.open.add("air"); this._renderModal(); } }); }
    else if (a === "hrep") this._hrOpen(id);
    else if (a === "hrepall") { this._modal = { type: "hrepall" }; this._renderModal(); }
    else if (a === "hrday") { m.day = b.dataset.d; this._hrLoad(m); this._renderModal(); }
    else if (a === "gpvpm") { this._gen.pv = { ...this._pv(), [b.dataset.p + "_mode"]: b.dataset.k }; this._saveGen(); this._render(); this._renderModal(); }
    else if (a === "gpvsign") { this._gen.pv = { ...this._pv(), sign: b.dataset.k }; this._saveGen(); this._render(); this._renderModal(); }
    else if (a === "mver") { this._modal = { type: "mver" }; this._renderModal(); }
    else if (a === "mvsub") { if (this._modal && this._modal.type === "mver") { this._modal.sub = b.dataset.k || null; this._renderModal(); const sh = this.shadowRoot.querySelector("#modal .sheet"); if (sh) sh.scrollTop = 0; } }
    else if (a === "fhset") { this._modal = { type: "fh", tab: b.dataset.k || "" }; this._renderModal(); }
    else if (a === "fhtab") { if (this._modal) { this._modal.tab = b.dataset.k; this._pkId = null; this._renderModal(); const sh = this.shadowRoot.querySelector("#modal .sheet"); if (sh) sh.scrollTop = 0; } }
    else if (a === "fhsec") { const s = this._fhOpenSet(); s.has(b.dataset.k) ? s.delete(b.dataset.k) : s.add(b.dataset.k); try { swLS.setItem("fh-open", JSON.stringify([...s])); } catch (_) {} this._renderModal(); }
    else if (a === "gen") {
      this._modal = { type: "gen", restore: null, baks: null, bakAsk: null }; this._renderModal();
      const fin = (l) => { if (this._modal && this._modal.type === "gen") { this._modal.baks = l; this._renderModal(); } };
      if (this._admin() && this._hass) this._hass.callWS({ type: "fenster_heizung/ebk_get" }).then((r) => { if (this._modal && this._modal.type === "gen") { this._modal.ebk = (r && r.cfg) || null; this._modal.ebkErr = !(r && r.cfg); this._renderModal(); } }).catch(() => { if (this._modal && this._modal.type === "gen") { this._modal.ebkErr = true; this._renderModal(); } });
      if (this._admin() && this._hass) this._hass.callWS({ type: "fenster_heizung/bak_list" }).then((r) => fin((r && r.stores) || [])).catch(() => fin([]));
    }
    else if (a.startsWith("ebk")) this._ebkAct(a, b);
    else if (a.startsWith("wax")) this._waAct(a, b);
    else if (a.startsWith("lux")) this._luAct(a, b);
    else if (a.startsWith("rbx")) this._rbAct(a, b);
    else if (a.startsWith("wpx")) this._wpAct(a, b);
    else if (a.startsWith("plx")) this._plAct(a, b);
    else if (a.startsWith("btx")) this._btAct(a, b);
    else if (a.startsWith("mvx")) this._mvAct(a, b);
    else if (a === "bakgo") { this._modal.bakAsk = { key: b.dataset.k, i: +b.dataset.i, n: b.dataset.n, t: b.dataset.t }; this._renderModal(); }
    else if (a === "hsm20") { this._modal = null; this._renderModal(); this._stOpen = false; this._mdActiveSet("abrechnung"); this._render(); }
    else if (a === "bakopen") { this._modal.bakOpen = !this._modal.bakOpen; this._modal.bakSel = null; this._renderModal(); }
    else if (a === "bakrow") { this._modal.bakSel = this._modal.bakSel === b.dataset.k ? null : b.dataset.k; this._renderModal(); }
    else if (a === "bakno") { this._modal.bakAsk = null; this._renderModal(); }
    else if (a === "bakyes") {
      const q = this._modal.bakAsk; this._modal.bakAsk = null; this._renderModal(); if (!q) return;
      this._hass.callWS({ type: "fenster_heizung/bak_restore", key: q.key, i: q.i })
        .then((r) => this._toast(r && r.ok ? "Vorgemerkt. Lade die Integration neu oder starte Home Assistant neu." : "Das hat nicht geklappt"))
        .catch(() => this._toast("Das hat nicht geklappt"));
    }
    else if (a === "news") { this._modal = { type: "news" }; this._renderModal(); }
    else if (a === "updx") { try { swLS.setItem("fh_upd_skip", this._upd.latest); } catch (_) { /* egal */ } this._render(); this._toast("Hinweis ausgeblendet bis zur nächsten Version"); }
    else if (a === "skipv") { try { swLS.setItem("fh_upd_skip", this._upd.latest); } catch (_) { /* egal */ } this._modal = null; this._renderModal(); this._render(); }
    else if (a === "hacs") { this._modal = null; this._renderModal(); this._storeOpen(true); }
    else if (a === "chk") {
      this._toast("Prüfe auf neue Version …");
      this._hass.callWS({ type: "fenster_heizung/get_update", force: true }).then((u) => {
        this._upd = u || this._upd;
        if (u && u.error) this._toast(`Prüfung nicht möglich: ${u.error}`);
        else this._toast(u && vgt(u.latest, this._ver) ? `Version ${u.latest} ist verfügbar` : `Du hast die neueste Version${this._ver ? " (" + this._ver + ")" : ""}`);
        this._render(); this._renderModal();
      }).catch(() => this._toast("Prüfung nicht möglich"));
    }
    else if (a === "gupd") { this._gen.updates = this._gen.updates === false; this._saveGen(); this._render(); this._renderModal(); }
    else if (a === "gsum") { this._gen.summer = { ...this._gen.summer, mode: b.dataset.k }; this._saveGen(); this._render(); this._renderModal(); }
    else if (a === "gdays") { this._gen.summer = { ...this._gen.summer, days: Number(b.dataset.k) }; this._saveGen(); this._render(); this._renderModal(); }
    else if (a === "gwx") { this._gen.wxadj = { ...this._gen.wxadj, on: !this._gen.wxadj.on }; this._saveGen(); this._render(); this._renderModal(); }
    else if (a === "bk") this._backup();
    else if (a === "rs") { const f = this.shadowRoot.querySelector('input[data-f="rsfile"]'); if (f) f.click(); }
    else if (a === "rsno") { this._modal.restore = null; this._renderModal(); }
    else if (a === "rsgo") this._restore();
    else if (a === "my") { this._modal = { type: "my" }; this._renderModal(); }
    else if (a === "mytog") { const x = this._my(); x.on = !x.on; this._mySet(x); this._render(); this._renderModal(); }
    else if (a === "myvis") { const x = this._my(), id = b.dataset.id; x.hidden = x.hidden.includes(id) ? x.hidden.filter((i) => i !== id) : [...x.hidden, id]; x.on = true; this._mySet(x); this._render(); this._renderModal(); }
    else if (a === "myblk") { const x = this._my(), id = b.dataset.id; x.hb = x.hb.includes(id) ? x.hb.filter((i) => i !== id) : [...x.hb, id]; x.on = true; this._mySet(x); this._render(); this._renderModal(); }
    else if (a === "mymv") { const x = this._my(), ids = this._collect(true).map((r) => r.id), cur = x.order.length ? [...x.order.filter((i) => ids.includes(i)), ...ids.filter((i) => !x.order.includes(i))] : ids, i = cur.indexOf(b.dataset.id), j = i + Number(b.dataset.d); if (i >= 0 && j >= 0 && j < cur.length) { [cur[i], cur[j]] = [cur[j], cur[i]]; x.order = cur; x.on = true; this._mySet(x); this._render(); this._renderModal(); } }
    else if (a === "myreset") { this._mySet({ on: false, hidden: [], order: [], hb: [] }); this._render(); this._renderModal(); }
    else if (a === "look") { this._modal = { type: "look" }; this._renderModal(); }
    else if (a === "lacc") { this._cfg.layout.accent = b.dataset.k || ""; this._saveLayout(); this._render(); this._renderModal(); }
    else if (a === "hmode") { const hc = this._heroCfg(); this._cfg.layout.hero = { mode: b.dataset.k, own: hc.own }; this._saveLayout(); this._render(); this._renderModal(); }
    else if (a === "hup") { this._heroTarget = b.dataset.k; const inp = this.shadowRoot.querySelector("[data-f=hfile]"); if (inp) inp.click(); }
    else if (a === "hdel") { const hc = this._heroCfg(), own = { ...hc.own }; delete own[b.dataset.k]; this._cfg.layout.hero = { mode: hc.mode, own }; this._saveLayout(); this._render(); this._renderModal(); }
    else if (a === "lwx") { this._cfg.layout.wx = { ...(this._cfg.layout.wx || {}), on: !this._wxCfg().on }; this._saveLayout(); this._render(); this._renderModal(); }
    else if (a === "rcol") { const c = { ...(this._cfg.layout.colors || {}) }; if (b.dataset.k) c[m.id] = b.dataset.k; else delete c[m.id]; this._cfg.layout.colors = c; this._saveLayout(); this._render(); this._renderModal(); }
    else if (a === "rphoto") { const f = this.shadowRoot.querySelector('[data-f="rfile"]'); if (f) f.click(); }
    else if (a === "rphotodel") { const c = { ...(this._cfg.layout.photos || {}) }; delete c[m.id]; this._cfg.layout.photos = c; this._saveLayout(); this._render(); this._renderModal(); }
    else if (a === "close") { this._modal = null; this._renderModal(); }
    else if (a === "pick") { this._cfg.layout.icons = { ...(this._cfg.layout.icons || {}), [m.id]: b.dataset.k }; this._saveLayout(); this._render(); this._renderModal(); }
    else if (a === "preset") { const ic2 = { ...(this._cfg.layout.icons || {}) }; delete ic2[m.id]; this._cfg.layout.icons = ic2; this._saveLayout(); this._render(); this._renderModal(); }
    else if (a === "lfrk") { this._modal = { type: "lfrk", id: b.dataset.id, d: b.dataset.d }; this._renderModal(); }
    else if (a.startsWith("rk") && this._rkAct(a, b)) { /* Raumkarte 2.0 */ }
    else if (a === "m3scene" || a === "m3tags" || a === "m3car") { const L = this._cfg.layout, k = { m3scene: "scene", m3tags: "tags", m3car: "car" }[a]; L.m3 = { ...(L.m3 || {}), [k]: (L.m3 || {})[k] === false }; this._saveLayout(); this._render(); this._renderModal(); }
    else if (a === "m3cal") { this._m3CalOn = b.dataset.k === "1"; this._render(); }
    else if (a === "m3pigtab") { this._m3PigTab = b.dataset.k; this._render(); }
    else if (a === "enm3bat") { const L = this._cfg.layout; L.m3 = { ...(L.m3 || {}) }; if (L.m3.bat === false) delete L.m3.bat; else L.m3.bat = false; this._saveLayout(); this._render(); }
    else if (a === "m3rest") { this._m3RestOpen = !this._m3RestOpen; this._render(); }
    else if (a === "m3day") { const [y, mo, d] = b.dataset.k.split("-").map(Number), E = this._enState(), now = new Date(); E.range = "day"; E.off = Math.min(0, Math.round((new Date(y, mo - 1, d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5)); this._enTipX = null; this._enSave(); this._render(); }
    else if (a === "m3fn") { this._m3Sel = this._m3Sel === b.dataset.k ? "" : b.dataset.k; this._render(); }
    else if (["hsgo", "hsoff", "hswx", "hsxh", "hsxs"].includes(a) && this._hsAct(a, b)) { /* Haus-Szene, Stile (W7) */ }
    else if (["gpfl", "gpmap", "gpset", "gpedit"].includes(a) && this._gpAct(a, b)) { /* Grundriss */ }
    else if (a.startsWith("grx") && this._grAct(a, b)) { /* Modul 0 · Haus & Grundriss */ }
    else if (a === "why") { this._modal = { type: "why", id }; this._renderModal(); }
    else if (a === "pm") {
      const p = this._pres();
      if (b.dataset.k === "vacation" && !(p.from && p.to)) { this._act("vac", b); return; }
      this._presSend({ mode: b.dataset.k }); this._render();
    }
    else if (a === "vac") {
      if (!this._presOk()) { this._toast("Anwesenheit wird noch geladen – bitte gleich noch einmal"); return; }
      const p = this._pres(), all = Object.keys(this._hass.states).filter((e) => e.startsWith("person."));
      this._modal = { type: "vac", draft: { ...p, from: p.from || this._isoDay(0), to: p.to || this._isoDay(7), persons: p.persons.length ? [...p.persons] : all } }; this._renderModal();
    }
    else if (a === "pset") {
      if (!this._presOk()) { this._toast("Anwesenheit wird noch geladen – bitte gleich noch einmal"); return; }
      const p = this._pres(), all = Object.keys(this._hass.states).filter((e) => e.startsWith("person."));
      this._modal = { type: "pset", draft: { ...p, persons: p.persons.length ? [...p.persons] : all } }; this._renderModal();
    }
    else if (m && (m.type === "vac" || m.type === "pset")) {
      const d = m.draft;
      if (a === "vtm") d.temp = Math.max(5, d.temp - 0.5);
      else if (a === "vtp") d.temp = Math.min(25, d.temp + 0.5);
      else if (a === "vpre") d.preheat = !d.preheat;
      else if (a === "vauto") d.auto = !d.auto;
      else if (a === "vawm") d.away_after = Math.max(15, d.away_after - 15);
      else if (a === "vawp") d.away_after = Math.min(120, d.away_after + 15);
      else if (a === "vcpm") d.cal_pre = Math.max(0, (d.cal_pre || 0) - 30);
      else if (a === "vcpp") d.cal_pre = Math.min(720, (d.cal_pre || 0) + 30);
      else if (a === "vper") { const e = b.dataset.e; d.persons = d.persons.includes(e) ? d.persons.filter((x) => x !== e) : [...d.persons, e]; }
      else if (a === "psetsave") {
        this._presSend({ temp: d.temp, auto: d.auto, away_after: d.away_after, persons: d.persons, cal: d.cal || "", cal_pre: d.cal_pre, cal_kw: d.cal_kw || "", keep_mode: true }); this._modal = null; this._renderModal(); this._render(); this._toast("Einstellungen gespeichert"); return;
      }
      else if (a === "vsave") {
        if (!d.from || !d.to || d.to < d.from) { this._toast("Bitte ein gültiges Datum wählen"); return; }
        this._presSend({ mode: "vacation", from: d.from, to: d.to, temp: d.temp, preheat: d.preheat, preheat_time: d.preheat_time, persons: d.persons }); this._modal = null; this._renderModal(); this._render(); this._toast("Urlaub gespeichert"); return;
      }
      this._renderModal();
    }
    else if (m && m.type === "plan") {
      const d = m.draft;
      if (a === "penable") d.enabled = !d.enabled;
      else if (a === "pday") m.day = m.day === +b.dataset.d ? null : +b.dataset.d;
      else if (a === "pdc") { const e = d.entries[i], k = +b.dataset.d; e.days = e.days.includes(k) ? e.days.filter((x) => x !== k) : [...e.days, k].sort(); }
      else if (a === "tmin") d.entries[i].temp = Math.max(5, Math.round((d.entries[i].temp - 0.5) * 2) / 2);
      else if (a === "tplus") d.entries[i].temp = Math.min(30, Math.round((d.entries[i].temp + 0.5) * 2) / 2);
      else if (a === "pdel") d.entries.splice(i, 1);
      else if (a === "pmode") d.mode = b.dataset.k;
      else if (a === "pdq") d.entries[i].days = { wk: [0, 1, 2, 3, 4], we: [5, 6], all: [0, 1, 2, 3, 4, 5, 6] }[b.dataset.q];
      else if (a === "pdup") d.entries.splice(i + 1, 0, { ...d.entries[i], days: [...d.entries[i].days], id: this._uid() });
      else if (a === "padd") d.entries.push({ id: this._uid(), days: [0, 1, 2, 3, 4], time: "06:00", temp: 21 });
      else if (a === "ptpl") d.entries = TEMPLATE.map((e) => ({ ...e, id: this._uid() }));
      else if (a === "psave") return this._savePlan();
      this._renderModal();
    }
  }
  /* Ab Home Assistant 2026.11 ist HACS als „Marketplace“ eingebaut (Einstellungen → Marketplace). Ältere Versionen nutzen weiter HACS. */
  _isMkt() { const m = String((this._hass && this._hass.config && this._hass.config.version) || "").match(/^(\d+)\.(\d+)/); return !!m && (+m[1] > 2026 || (+m[1] === 2026 && +m[2] >= 11)); }
  _storeName() { return this._isMkt() ? "Marketplace" : "HACS"; }
  _storeRepo() { return this._isMkt() ? "https://my.home-assistant.io/redirect/marketplace_repository/?owner=Maddog3010&repository=ha-fenster-heizung&category=integration" : "/hacs/repository?owner=Maddog3010&repository=ha-fenster-heizung"; }
  _storeTarget() { return this._isMkt() ? "_blank" : "_top"; }
  _storeOpen(repo = true) {
    if (!this._isMkt()) { this._nav(repo ? "/hacs/repository?owner=Maddog3010&repository=ha-fenster-heizung" : "/hacs"); return; }
    if (repo) { window.open(this._storeRepo(), "_blank", "noopener"); return; }
    this._nav("/config/dashboard"); this._toast("Unter Einstellungen → Marketplace");
  }
  _nav(path) {
    try { history.pushState(null, "", path); window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } })); } catch (_) { location.href = path; }
  }
  async _optOpen(id) {
    if (!this._admin()) return;
    let res;
    try { res = await this._hass.callWS({ type: "fenster_heizung/get_options", entry_id: id }); } catch (_) { this._toast("Einstellungen konnten nicht geladen werden"); return; }
    const o = (res && res.options) || {};
    const d = { window_sensors: [], thermostats: [], open_delay: 60, close_delay: 30, action: "off", setback_temp: 12, heating_entity: "", heating_off_states: "off", outdoor_sensor: "", outdoor_max_temp: 15, block_from: "", block_to: "", notify_service: [], notify_after: 0, notify_title: "", notify_message: "", fuel: "erdgas", energy_per_unit: "", cop: 3.5, room_area: 0, heat_load_w_m2: 60, design_temp: -12, heat_power_kw: 1, humidity_sensor: "", room_temp_sensor: "", rt_show: "on", rt_learn: "on", rt_dew: "on", rt_heater: "on", rt_comp: "off", rt_off: "off", rt_ext: "off", air_hint: "on", weather_adj: "on", air_every: 8, htr_on: "off", htr_entity: "", htr_watt: 1500, htr_target: 22, htr_prio: 5, htr_steps: "", htr_thermo: "off", htr_auto: "on", htr_presets: [], htr_devtemp: "max", htr_from: "", htr_to: "", pr_on: "off", pr_entity: "", pr_temp: 21, pr_mode: "min", pr_on_delay: 2, pr_off_delay: 15, pr_idle: 0, pr_idle_after: 60, pr_in_away: "off", pr_turn_on: "off" };
    for (const k of Object.keys(d)) if (o[k] !== undefined && o[k] !== null) d[k] = Array.isArray(o[k]) ? [...o[k]] : o[k];
    if (Array.isArray(d.htr_steps)) d.htr_steps = d.htr_steps.join(", ");
    this._modal = { type: "opt", id, name: (res && res.name) || "", draft: d, open: new Set(["dev", "ctl"]), busy: false };
    this._renderModal();
  }
  async _optAct(a, b) {
    const m = this._modal, d = m.draft, k = b.dataset.k;
    if (a === "close") { this._modal = null; this._renderModal(); return; }
    else if (a === "osec") { m.open.has(k) ? m.open.delete(k) : m.open.add(k); }
    else if (a === "oset") d[k] = b.dataset.v;
    else if (a === "orm") d[k] = d[k].filter((x) => x !== b.dataset.e);
    else if (a === "oclr") d[k] = "";
    else if (a === "ohost" || a === "odel") { this._modal = null; this._renderModal(); this._nav(HA_PAGE); return; }
    else if (a === "osave") {
      if (m.busy) return;
      const miss = [!d.window_sensors.length && "einen Fenstersensor", !d.thermostats.length && "ein Thermostat"].filter(Boolean);
      if (miss.length) {   /* ohne beides lehnt das Backend ab: gleich hier zeigen, wo etwas fehlt */
        m.miss = true; m.open.add("dev"); this._renderModal();
        const x = this.shadowRoot.querySelector("#modal .omiss"); if (x) x.scrollIntoView({ block: "center" });
        this._toast(`Bitte noch ${miss.join(" und ")} wählen`); return;
      }
      m.busy = true; this._renderModal();
      try {
        await this._hass.callWS({ type: "fenster_heizung/set_options", entry_id: m.id, options: d });
        this._modal = null; this._renderModal(); this._toast("Einstellungen gespeichert");
        setTimeout(() => this._load && this._load(), 2500);
      } catch (e) { m.busy = false; this._toast((e && e.message) || "Speichern fehlgeschlagen"); this._renderModal(); }
      return;
    }
    this._renderModal();
  }
  _optBody(m) {
    const d = m.draft, st = this._hass.states, ent = (dom, cls) => Object.keys(st).filter((e) => e.startsWith(dom + ".") && (!cls || st[e].attributes.device_class === cls));
    const notify = Object.keys((this._hass.services && this._hass.services.notify) || {}).filter((n) => !["send_message", "reload"].includes(n)).map((n) => "notify." + n).sort();
    const fn = (e) => esc((st[e] && st[e].attributes.friendly_name) || e);
    const usedTh = new Set(this._collect(true).flatMap((r) => r.thermos || []));
    const row = (label, hint, ctl) => `<div class="of"><div class="ol"><b>${label}</b>${hint ? `<span>${hint}</span>` : ""}</div><div class="oc">${ctl}</div></div>`;
    const num = (k, unit, o = {}) => row(o.l, o.h, `<span class="onum"><input type="number" inputmode="decimal" data-f="oval" data-k="${k}" data-num="1" value="${d[k]}" min="${o.min ?? ""}" max="${o.max ?? ""}" step="${o.step ?? 1}" ${o.ph ? `placeholder="${o.ph}"` : ""}><i>${unit}</i></span>`);
    const txt = (k, o = {}) => row(o.l, o.h, `<input class="otxt" data-f="oval" data-k="${k}" value="${esc(d[k])}">`);
    const time = (k, o) => row(o.l, o.h, `<span class="onum"><span class="tin">${this._tIn(d[k] || "", false, `Uhrzeit`)}<input type="hidden" data-f="oval" data-k="${k}" value="${d[k] || ""}"></span>${d[k] ? `<button class="oclr" data-act="oclr" data-k="${k}" aria-label="Zurücksetzen">${ic("close", 14)}</button>` : ""}</span>`);
    const seg = (k, opts) => `<div class="seg oseg">${opts.map(([v, l]) => `<button class="${d[k] === v ? "sel" : ""}" data-act="oset" data-k="${k}" data-v="${v}">${l}</button>`).join("")}</div>`;
    const need = (k, text) => (d[k].length ? "" : `<div class="omiss${m.miss ? " err" : ""}" role="alert">${ic("alert", 15)}<span>${text}</span></div>`);
    const multi = (k, cand, l, h, warn = "") => row(l, h, `<div class="ochips">${d[k].map((e) => `<span class="och">${fn(e)}<button data-act="orm" data-k="${k}" data-e="${esc(e)}" aria-label="Entfernen">${ic("close", 12)}</button></span>`).join("")}${this._wzSel(cand.filter((e) => !d[k].includes(e)), "", "oadd", `data-k="${k}"`, "＋ hinzufügen")}</div>${warn}`);
    const one = (k, cand, l, h) => { const c = d[k] && !cand.includes(d[k]) ? [d[k], ...cand] : cand; return row(l, h, this._wzSel(c, d[k], "oval", `data-k="${k}"`, "– keine –")); };
    const FU = { erdgas: ["Erdgas", "m³", 10], heizoel: ["Heizöl", "l", 10], fluessiggas: ["Flüssiggas", "l", 6.6], pellets: ["Pellets", "kg", 4.8], strom: ["Wärmepumpe / Strom", "kWh", 1] }, fu = FU[d.fuel] || FU.erdgas;
    const sec = (id, ic2, title, sum, body) => `<section class="osec ${m.open.has(id) ? "open" : ""}"><button class="oh" data-act="osec" data-k="${id}" aria-expanded="${m.open.has(id)}"><span class="oi">${ic(ic2, 18)}</span><div><b>${title}</b><span>${sum}</span></div>${ic("chev", 18)}</button>${m.open.has(id) ? `<div class="ob">${body}</div>` : ""}</section>`;
    const A = d.action === "setback" ? `Absenken auf ${num0(d.setback_temp)} °C` : d.action === "keep" ? "Heizung unverändert" : "Thermostat aus";
    return [
      sec("dev", "window", "Fenster &amp; Thermostate", `${d.window_sensors.length ? `${d.window_sensors.length} Fenster` : `<i class="oneed">Fenstersensor fehlt</i>`} · ${d.thermostats.length ? `${d.thermostats.length} Thermostat${d.thermostats.length === 1 ? "" : "e"}` : `<i class="oneed">Thermostat fehlt</i>`}`,
        multi("window_sensors", ent("binary_sensor"), "Fenstersensoren", "", need("window_sensors", "Mindestens einen Fenstersensor wählen, sonst lässt sich der Raum nicht speichern.")) +
        multi("thermostats", ent("climate"), "Heizungsthermostate", "", need("thermostats", "Mindestens ein Thermostat wählen, sonst lässt sich der Raum nicht speichern.")) + this._hsRoomNote(d.thermostats)),
      sec("ctl", "radiator", "Regelung", `${d.open_delay} s auf · ${d.close_delay} s zu · ${A}`,
        num("open_delay", "s", { l: "Verzögerung nach Öffnen", h: "So lange muss das Fenster offen sein, bevor die Heizung pausiert.", min: 0, max: 3600, step: 5 }) +
        num("close_delay", "s", { l: "Verzögerung nach Schließen", min: 0, max: 3600, step: 5 }) +
        row("Aktion bei offenem Fenster", d.action === "keep" ? "Die Heizung läuft weiter, z. B. bei träger Fußbodenheizung. Die Fenstermeldung bleibt." : "", seg("action", [["off", "Thermostat aus"], ["setback", "Absenken"], ["keep", "Unverändert"]])) +
        (d.action === "setback" ? num("setback_temp", "°C", { l: "Absenktemperatur", min: 5, max: 25, step: 0.5 }) : "") +
        one("heating_entity", ent("climate").concat(ent("binary_sensor"), ent("sensor"), ent("switch"), ent("input_boolean"), ent("input_select"), ent("select")), "Heizungs-Sensor (optional)", "Steht er auf einem „Heizung aus“-Zustand, wird nicht geregelt.") +
        txt("heating_off_states", { l: "Zustände für „Heizung aus“", h: "Komma getrennt, z. B. off" })),
      sec("cond", "clock", "Bedingungen", `${d.block_from && d.block_to ? "Sperrzeit " + d.block_from + "–" + d.block_to : "keine Sperrzeit"} · unter ${num0(d.outdoor_max_temp)} °C`,
        time("block_from", { l: "Sperrzeit von", h: "In dieser Zeit wird nicht geregelt, z. B. nachts." }) + time("block_to", { l: "Sperrzeit bis" }) +
        one("outdoor_sensor", ent("sensor", "temperature"), "Außentemperatursensor (optional)") +
        num("outdoor_max_temp", "°C", { l: "Nur regeln, wenn draußen kälter als", min: -20, max: 40, step: 0.5 })),
      sec("note", "info", "Erinnerung", d.notify_service.length ? `nach ${d.notify_after} Min. an ${d.notify_service.length} Gerät${d.notify_service.length === 1 ? "" : "e"}` : "aus",
        multi("notify_service", notify, "Benachrichtigungs-Aktionen", "Wie in den Entwicklerwerkzeugen, z. B. notify.mobile_app_handy.") +
        num("notify_after", "min", { l: "Erinnerung nach … Minuten offen", h: "0 = aus", min: 0, max: 240, step: 1 }) +
        txt("notify_title", { l: "Titel (optional)", h: "Platzhalter: {raum}, {minuten}, {fenster}" }) + txt("notify_message", { l: "Nachrichtentext" })),
      sec("rtemp", "thermo", "Raumtemperatur-Sensor", d.room_temp_sensor ? fn(d.room_temp_sensor) : "nur Thermostat",
        one("room_temp_sensor", ent("sensor", "temperature"), "Temperatursensor im Raum", "Optional. Der Thermostat regelt weiter wie bisher. Der Sensor misst, was im Raum wirklich ankommt, nicht am heißen Heizkörper. Fällt er aus, gilt automatisch wieder der Thermostat.") +
        (d.room_temp_sensor ? `<div class="mut sm" style="margin:10px 0 2px"><b style="color:var(--primary-text-color)">Verwenden für</b></div>` +
        row("Anzeige in der Raumkarte", "Raum als große Zahl, Thermostat klein daneben.", seg("rt_show", [["on", "An"], ["off", "Aus"]])) +
        row("Aufheizzeit lernen", "Die gelernte Dauer bezieht sich auf die echte Raumtemperatur.", seg("rt_learn", [["on", "An"], ["off", "Aus"]])) +
        row("Taupunkt und Schimmelrisiko", "Genauer, wenn Temperatur und Feuchte am selben Ort gemessen werden.", seg("rt_dew", [["on", "An"], ["off", "Aus"]])) +
        row("Elektroheizer „warm genug“", "Der Heizer schaltet nach der Raumtemperatur, nicht nach dem Thermostat.", seg("rt_heater", [["on", "An"], ["off", "Aus"]])) +
        `<div class="mut sm" style="margin:14px 0 2px"><b style="color:var(--primary-text-color)">Thermostate regeln mit</b></div>` +
        row("Raumsensor ans Thermostat senden", "Für Thermostate mit eigenem Eingang für eine externe Temperatur, z. B. Shelly BLU TRV über Zigbee2MQTT. Sie bekommen das echte Ziel, der Offset-Ausgleich entfällt für sie. Fällt der Sensor aus, behält das Thermostat den letzten Wert.", seg("rt_ext", [["on", "An"], ["off", "Aus"]])) +
        row("Offset-Ausgleich", "Misst das Thermostat am Heizkörper mehr oder weniger als der Raum, wird sein Soll um den Unterschied verschoben (höchstens ±3 K). Wirkt mit Heizplan oder Abwesenheit, pausiert nach einer Änderung am Gerät bis zum nächsten Schaltpunkt.", seg("rt_comp", [["on", "An"], ["off", "Aus"]])) +
        row("Aus bei Ziel", "Erreicht der Raum das Ziel, gehen die Thermostate aus (ohne Aus-Zustand: kleinste Temperatur). 0,5 K darunter heizen sie wieder. Fällt der Sensor aus, regeln sie sofort wieder selbst.", seg("rt_off", [["on", "An"], ["off", "Aus"]])) : "")),
      sec("air", "drop", "Raumluft", d.humidity_sensor ? fn(d.humidity_sensor) : `ohne Sensor${Number(d.air_every) > 0 ? ` · Lüften nach ${d.air_every} Std.` : ""}`,
        one("humidity_sensor", ent("sensor", "humidity"), "Luftfeuchte-Sensor", "Mit Sensor zeigt die Karte Luftfeuchte, Taupunkt und Schimmelrisiko. Ohne Sensor gibt es Lüftungs-Erinnerung, Wandtemperatur und kritische Feuchte.") +
        num("air_every", "Std.", { l: "Erinnern, wenn länger nicht gelüftet", h: "0 = aus. Gemessen am letzten Schließen des Fensters.", min: 0, max: 48, step: 1 }) +
        row("Lüftungshinweise und Schimmelwarnung", "Auf der Karte und als Erinnerung nach dem Lüften.", seg("air_hint", [["on", "An"], ["off", "Aus"]]))),
      sec("pres", "user", "Präsenzmelder", d.pr_on === "on" && d.pr_entity ? `${d.pr_mode === "exact" ? "genau" : "mindestens"} ${num0(d.pr_temp)} °C bei Anwesenheit · ${fn(d.pr_entity)}` : "nicht aktiviert",
        row("Präsenzmelder in diesem Raum", "Ist jemand im Raum, wird auf die Wohlfühltemperatur geheizt. Gilt mit und ohne Heizplan.", seg("pr_on", [["off", "Aus"], ["on", "An"]])) +
        (d.pr_on === "on" ? one("pr_entity", ent("binary_sensor").filter((e) => ["occupancy", "presence", "motion"].includes(st[e].attributes.device_class) || /pr[äa]sen|bewegung|motion|occup|mmwave|fp2|anwesen/i.test(e + " " + (st[e].attributes.friendly_name || ""))).concat(ent("sensor").filter((e) => /pr[äa]sen|occup|personen|people|target/i.test(e + " " + (st[e].attributes.friendly_name || ""))), ent("input_boolean")), "Präsenz- oder Bewegungsmelder", "z. B. Aqara FP2, Hue Motion, mmWave. Bewegungsmelder gehen auch, Präsenzmelder erkennen aber auch stilles Sitzen.") +
        num("pr_temp", "°C", { l: "Temperatur bei Anwesenheit", min: 5, max: 30, step: 0.5 }) +
        row("Wie gilt sie?", "Mindestens: Der Heizplan darf mehr vorsehen. Genau: Diese Temperatur gilt, solange jemand da ist.", seg("pr_mode", [["min", "Mindestens"], ["exact", "Genau"]])) +
        num("pr_on_delay", "Min.", { l: "Belegt nach", h: "So lange muss der Melder anschlagen. Kurzes Durchlaufen schaltet nichts um.", min: 0, max: 60, step: 1 }) +
        num("pr_off_delay", "Min.", { l: "Leer nach", h: "So lange meldet der Melder niemanden, bevor der Heizplan wieder gilt.", min: 0, max: 240, step: 1 }) +
        num("pr_idle", "K", { l: "Absenken, wenn länger leer", h: "0 = aus. Senkt das Heizplan-Ziel, wenn niemand im Raum war.", min: 0, max: 5, step: 0.5 }) +
        (Number(d.pr_idle) > 0 ? num("pr_idle_after", "Min.", { l: "… ab so lange leer", min: 5, max: 480, step: 5 }) : "") +
        row("Auch bei Abwesenheit und Urlaub", "Aus: Abwesenheit hat Vorrang (z. B. die Katze löst den Melder aus).", seg("pr_in_away", [["off", "Aus"], ["on", "An"]])) +
        row("Ausgeschaltetes Thermostat einschalten", "Aus: Ist das Thermostat aus, bleibt es aus.", seg("pr_turn_on", [["off", "Aus"], ["on", "An"]])) : "")),
      sec("wxa", "partly", "Wetter-Anpassung", d.weather_adj === "off" ? "ausgenommen" : "folgt der allgemeinen Einstellung",
        row("Zieltemperatur nach Wetter anpassen", "Die Grenzwerte stellst du unter „Allgemein“ ein.", seg("weather_adj", [["on", "Ja"], ["off", "Ausnehmen"]]))),
      sec("htr", "bolt", "Elektroheizer", d.htr_on === "on" ? `${parseSteps(d.htr_steps).length > 1 ? parseSteps(d.htr_steps).length + " Stufen bis " + wfmt(parseSteps(d.htr_steps).slice(-1)[0]) : wfmt(parseSteps(d.htr_steps)[0] || d.htr_watt)} · bis ${d.htr_target} °C` : "nicht aktiviert",
        (d.htr_on !== "on" ? `<button class="btn2 pri" data-act="ehxnew" data-id="${esc(m.id)}" style="width:100%;margin:6px 0 4px">${ic("plus", 16)} Elektroheizer hinzufügen</button><div class="mut sm" style="margin:0 0 6px">Vier kurze Schritte mit Vorschlägen. Ungespeicherte Änderungen in diesem Fenster gehen dabei verloren.</div>`
          : `<div class="mut sm" style="margin:6px 0">Der Heizer ist ein eigenes Gerät: Leistung, „Heizen bis“, Zeitfenster, Pausieren und Raum wechseln findest du im Geräte-Blatt (auch unter Modul 1 · Einstellungen › Geräte › Elektroheizer).</div><button class="btn2" data-act="ehxdev" data-id="${esc(m.id)}" style="width:100%;margin:0 0 6px">${ic("bolt", 16)} Heizer öffnen</button>` + this._presetRows(d, st, row))),
      sec("fuel", "flame", "Brennstoff &amp; Ersparnis", `${fu[0]} · ${d.energy_per_unit || fu[2]} kWh/${fu[1]}${Number(d.room_area) > 0 ? " · " + d.room_area + " m²" : ""}`,
        row("Brennstoff", "Bestimmt Einheit und Beschriftung im Dashboard.", `<select class="osel" data-f="oval" data-k="fuel">${Object.entries(FU).map(([v, x]) => `<option value="${v}" ${d.fuel === v ? "selected" : ""}>${x[0]} (${x[1]})</option>`).join("")}</select>`) +
        num("energy_per_unit", "kWh/" + fu[1], { l: "Energie pro Einheit", h: "Leer = Standard des Brennstoffs.", min: 0, max: 40, step: 0.1, ph: String(fu[2]) }) +
        (d.fuel === "strom" ? num("cop", "", { l: "Jahresarbeitszahl JAZ / COP", h: "Nur Wärmepumpe.", min: 1, max: 8, step: 0.1 }) : "") +
        num("room_area", "m²", { l: "Raumfläche", h: "Größer als 0: Heizleistung wird berechnet. 0 = feste Leistung.", min: 0, max: 300, step: 0.5 }) +
        (Number(d.room_area) > 0 ? num("heat_load_w_m2", "W/m²", { l: "Spezifische Heizlast", h: "Neubau ca. 40, saniert ca. 60, Altbau ca. 100.", min: 10, max: 250, step: 1 }) + num("design_temp", "°C", { l: "Auslegungs-Außentemperatur", min: -30, max: 5, step: 0.5 }) : num("heat_power_kw", "kW", { l: "Feste Heizleistung des Raums", min: 0.1, max: 30, step: 0.1 }))),
    ].join("");
  }
  _uid() { return "e" + Math.random().toString(36).slice(2, 8); }
  _openPlan(id) {
    if (!this._admin()) return;
    const p0 = this._cfg.plans[id] || { enabled: true, entries: [] }, pr = this._collect().find((x) => x.id === id), p = { ...p0, enabled: pr && pr.planOn !== undefined ? pr.planOn : p0.enabled };
    const draft = { mode: p.mode || "heat", enabled: p.entries.length ? p.enabled : true, entries: p.entries.map((e) => ({ ...e, days: [...e.days], id: e.id || this._uid() })) };
    this._modal = { type: "plan", id, draft, day: Math.floor(nowMin() / 1440) };
    this._renderModal();
  }
