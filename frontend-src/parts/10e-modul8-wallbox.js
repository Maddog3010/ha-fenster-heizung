  /* Preissperre: Zustand, Warnung zum Ladeziel und „Trotzdem laden“ */
  _wbLockBox() {
    const s = this._wbSnap(), c = s.cfg, L = (s.want || {}).lock;
    if (c.alarm) { const t = new Date(c.alarm.t), h = isFinite(t) ? t.toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + " Uhr" : "";
      return `<div class="card" role="alert" style="display:block;border:2px solid #ef4444 !important;background:color-mix(in srgb,#ef4444 20%,transparent) !important;margin:0 0 14px"><b>Rauchalarm: Das Laden ist gestoppt</b><div class="mut sm" style="margin-top:3px">${esc(c.alarm.name || "Ein Melder")} hat ausgelöst${h ? ` (${h})` : ""}. Prüfe zuerst Auto, Wallbox und Umgebung. Bei Feuer sofort 112 anrufen.</div>${this._admin() ? `<button class="btn2" data-act="wbxq" data-k="clear" style="margin-top:8px;min-height:44px">Entwarnung, wieder laden</button>` : ""}</div>`; }
    if (!c.enabled || !c.priceLock || !L) return "";
    const box = (col, t, sub, btn) => `<div class="card" style="display:block;border:1px solid ${col};margin:8px 0"><b>${t}</b><div class="mut sm" style="margin-top:3px">${sub}</div>${btn || ""}</div>`;
    const b = (k, l) => this._admin() ? `<button class="btn2" data-act="wbxq" data-k="${k}" style="margin-top:8px">${l}</button>` : "";
    const main = L.st === "locked" ? box("#ef4444", `Gesperrt: ${L.ct} ct liegen über ${L.max} ct`, "Kein Netzstrom. Bei Sonnenüberschuss wird weiter geladen.", L.btn ? b("unlock", "Trotzdem laden") + `<span class="mut sm" style="margin-left:8px">gilt bis zum Abstecken</span>` : "")
      : L.st === "over" ? box("#f59e0b", "Preissperre übergangen", `Du hast volles Laden gewählt · aktuell ${L.ct} ct`)
      : L.st === "plan" ? box("#f59e0b", "Ladeplan durchbricht die Preissperre", `Aktuell ${L.ct} ct, Grenze ${L.max} ct`)
      : L.st === "free" ? box("#f59e0b", "Preissperre aufgehoben", `Bis zum Abstecken · aktuell ${L.ct} ct`, b("relock", "Wieder sperren"))
      : L.st === "noprice" ? box("#64748b", "Kein Strompreis verfügbar", "Die Preissperre greift gerade nicht.") : "";
    return main + (L.warn ? box("#f59e0b", "Ladeziel in Gefahr", esc(L.warn)) : "");
  }
  _wbAct(a, b) {
    if (a.startsWith("wbgoe") && this._goeAct(a, b)) return;
    if (a === "wbwho") { const k = b.dataset.k || ""; this._hass.callWS({ type: "fenster_heizung/wb_who", k }).then((r) => { this._wbD = { snap: r, ts: Date.now() }; this._render(); this._toast(k === "guest" ? "Gastfahrzeug lädt – bis zum Abstecken" : k ? "Fahrzeug gewählt – bis zum Abstecken" : "Wieder automatisch"); }).catch(() => this._toast("Konnte nicht umgestellt werden")); return; }
    if (a === "wbkmok") return this._evKmOdo(b);
    if (a === "wbkmhopen" || a === "wbkmhveh" || a === "wbkmhok" || a === "wbkmhfill") return this._evKmHistAct(a, b);
    if (a === "wbstretry") { this._wbStFail = 0; this._wbStatLoad(true); return; }
    if (a === "wbwall") { this._evWallFull = b.dataset.k === "full"; this._render(); return; }
    if (a.startsWith("wbv")) return this._evStAct(a, b);
    if (a.startsWith("wbx") || a === "wbcsv") return this._wbxAct(a, b);
    if (a === "wbtab" || a === "wbblatt" || a === "wbgo") return this._wbStAct(a, b);
    if (a.startsWith("wbaw")) { this._wbAwayAct(a, b); return; }
    const c = this._wb(), k = b.dataset.k;
    if (a === "wbab") { const v = this._evVeh(); if (v) this._evDep({ on: !(v.dep || {}).on }); return; }
    if (a === "wbmode") { const who = this._wbSnap().who, v = who && who.kind === "vehicle" ? c.vehicles.find((x) => x.name === who.name) : null; if (v) this._wbSave({ vehicles: c.vehicles.map((x) => (x.id === v.id ? { ...x, mode: k } : x)) }); else if (who && who.kind === "guest") this._wbSave({ guest: { ...c.guest, mode: k } }); else this._wbSave({ mode: k }); }
    else if (a === "wbsw" && k === "wbon") { if (c.enabled) this._wbSave({ enabled: false }, true); else { this._modal = { type: "wbon" }; this._renderModal(); return; } }
    else if (a === "wbyes") { this._wbSave({ enabled: true }, true); this._modal = null; this._renderModal(); this._toast("Laderegelung ist an"); }
    this._render();
  }
  _wbOnModal() {
    return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true">
      <div class="sh"><div><b>Laderegelung einschalten?</b><span>Wallbox · ${esc(this._wbName())}</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="mut" style="margin:6px 0 10px">Strom &amp; Wärme startet und stoppt dann die Ladung und stellt Ladestrom und Phasen ein. Wenn du die Wallbox in ihrer App von Hand umstellst, pausiert die Regelung 30 Minuten.</div>
      <div class="gst">${ic("info", 15)}Tipp für den ersten Test: Modus „Aus“ lassen, dann „Voll“ mit niedrigem Höchststrom (zum Beispiel 6 A) und die Wirkung in der App der Wallbox beobachten.</div>
      <div class="foot2" style="margin-top:14px"><button class="btn2" data-act="close">Abbrechen</button><button class="btn2 pri" data-act="wbyes">Einschalten</button></div></div>`;
  }
  _wbChange(t) { const f = t.dataset.f;
    if (f === "wbsescost") { this._sesGrab(); return true; }
    if (f === "wbpdfct" || f === "wbpdfname") { const c = this._wb(), p = { ...(c.pdf || { ct: 30, name: "" }) }; if (f === "wbpdfct") { const v = parseFloat(String(t.value).replace(",", ".")); if (isFinite(v)) p.ct = Math.max(0, Math.min(200, v)); } else p.name = String(t.value || "").replace(/[<>"'&]/g, "").slice(0, 60); this._wbSave({ pdf: p }); this._renderModal(); return true; }
    if (f === "wbabz") { this._evZeit(t.value); return true; }
    if (f === "wbabs") { this._evDep({ soc: Number(t.value) }); return true; }
    return false; }
