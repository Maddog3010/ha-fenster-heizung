  _betaBox(txt) {
    const m = MODS.find((x) => x.id === (this._mdActive && this._mdActive())), st = modSt(m);
    if (st === "stabil") return "";
    if (st === "vorab") return this._vorabBox(txt);
    if (st === "dev") return `<div class="betabox dvbox">${ic("alert", 20)}<div><b>In Entwicklung – diese Seite zeigt Beispielwerte</b>Das Modul steuert noch nichts. ${txt} Rückmeldungen helfen: <a href="https://github.com/Maddog3010/ha-fenster-heizung/issues" target="_blank" rel="noopener">Fehler oder Wunsch melden</a>.</div></div>`;
    return `<div class="betabox">${ic("alert", 20)}<div><b>Beta-Version – dieses Modul ist noch in Entwicklung</b>Funktionen können sich ändern oder fehlen noch. ${txt} Rückmeldungen helfen: <a href="https://github.com/Maddog3010/ha-fenster-heizung/issues" target="_blank" rel="noopener">Fehler oder Wunsch melden</a>.</div></div>`; }
  _betaSoon(ico, t, d) { return `<div class="card lusoon">${ic(ico, 26)}<div><b>${t}</b><span class="mut">${d}</span></div><em class="beta">In Entwicklung</em></div>`; }
  _betaPage(id) { return ((id === "ev" && this._n2EvJa && this._n2EvJa()) || (id === "wx" && this._n2WxAn && this._n2WxAn()) || (id === "dt" && this._n2TfAn && this._n2TfAn()) || (id === "sp" && this._n2SpAn && this._n2SpAn()) || (id === "bt" && this._n2BtAn && this._n2BtAn()) || (id === "sf" && this._n2SfAn && this._n2SfAn()) || (id === "wa" && this._n2WaAn && this._n2WaAn()) || (["lu","rb","wp","pl"].includes(id) && this._n2KzAn && this._n2KzAn()) || (id === "ga" && this._n2GaAn && this._n2GaAn()) ? "" : this._modHeroFor(id)) + (id === "ef" ? this._efPage() : id === "sp" ? this._spPage() : id === "wa" ? (this._n2WaAn && this._n2WaAn() ? this._n2WaPage() : this._waPage()) : id === "bt" ? (this._n2BtAn && this._n2BtAn() ? this._n2BtPage() : this._btPage()) : id === "dt" ? this._dtPage() : id === "sf" ? (this._n2SfAn && this._n2SfAn() ? this._n2SfPage() : this._sfPage()) : id === "pl" ? (this._n2KzAn && this._n2KzAn() ? this._n2KzPage("pl") : this._plPage()) : id === "wx" ? this._wxPage() : id === "ga" ? this._gaPage() : id === "ev" ? this._evPage() : id === "rb" ? (this._n2KzAn && this._n2KzAn() ? this._n2KzPage("rb") : this._rbPage()) : id === "wp" ? (this._n2KzAn && this._n2KzAn() ? this._n2KzPage("wp") : this._wpPage()) : (this._n2KzAn && this._n2KzAn() ? this._n2KzPage("lu") : this._luPage())); }
  /* Modul 16: Solar-Prognose (Stabil seit v1.0) – Daten und Tagesvergleich laufen im Backend (solar.py) */
  _vorabBox(txt) { return `<div class="vabox">${ic("sun", 20)}<div><b>Vorabversion – funktioniert, ist aber noch nicht endgültig</b>Aussehen und Einstellungen können sich noch ändern. ${txt} Rückmeldungen helfen: <a href="https://github.com/Maddog3010/ha-fenster-heizung/issues" target="_blank" rel="noopener">Fehler oder Wunsch melden</a>.</div></div>`; }
  _spLoad(force) {
    if (!this._hass || this._spBusy) return;
    if (!force && this._spD && Date.now() - this._spD.ts < 60000) return;
    this._spBusy = true;
    this._hass.callWS({ type: "fenster_heizung/sp_get" }).then((r) => { this._spD = { d: r || {}, ts: Date.now() }; }).catch(() => { this._spD = { d: { error: true }, ts: Date.now() }; })
      .finally(() => { this._spBusy = false; if (this._spWantR) { this._spWantR = false; if (!this._spVisible() && !this._modal) this._render(); } if (this._spVisible()) { this._render(); if (this._modal && this._modal.type === "spset") this._renderModal(); } });
  }
  _spVisible() { return !!(this._modal && this._modal.type === "spset") || (!!this._mdActive && this._mdActive() === "sp" && !this._stOpen) || !!(this._tm2Shows && this._tm2Shows("sp")); }
  _sp() { const d = this._stDrOv("sp", (this._spD && this._spD.d) || {}); return { ...d, cfg: { src: "forecast", fc_sensor: "", act: "", mode: "day", look: "new", corr: true, sites: [], since: "", own: { lat: null, lon: null, albedo: .2, learn: true, plants: [] }, ...(d.cfg || {}) } }; }
  _spSave(cfg) {
    if (!(this._spD && this._spD.d && this._spD.d.cfg)) { this._toast("Noch nicht geladen, bitte kurz warten und nochmal versuchen"); return; }
    if (this._stDrOn("sp")) { this._stDrSet("sp", this._spD.d.cfg, cfg, this._sp().cfg); this._renderModal(); return; }
    const s = this._sp(); this._spD = { d: { ...s, cfg }, ts: Date.now() };
    this._hass.callWS({ type: "fenster_heizung/sp_set", cfg }).then((r) => { this._spD = { d: r || {}, ts: Date.now() }; if (this._spVisible()) { this._render(); if (this._modal && this._modal.type === "spset") this._renderModal(); } })
      .catch(() => this._toast("Die Einstellung konnte nicht gespeichert werden"));
    this._render(); if (this._modal && this._modal.type === "spset") this._renderModal();
  }
  _spAct(a, b) {
    const k = b.dataset.k, c = { ...this._sp().cfg };
    if (a === "spxopen") { this._spLoad(true); this._modal = { type: "spset" }; this._renderModal(); return; }
    if (a === "spxday") { this._spDay = k; this._spH = null; this._render(); return; }
    if (a === "spxhn") { this._spHn = Number(k); this._render(); return; }
    if (a === "spxhm") { this._spHm = k; this._render(); return; }
    if (a === "spxds") { this._spDs = this._spDs === k ? null : k; this._render(); return; }
    if (a === "spxmore") { this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: k }, bubbles: true, composed: true })); return; }
    if (a === "spxh") { this._spH = this._spH === Number(k) ? null : Number(k); this._render(); return; }
    if (a === "spxsite" || a === "spxsvc" || a === "spxsauto" || a === "spxsall") {   /* v1.0 Build 2: Anlagen wählen */
      const L = this._sp().cands || [], on = new Set(L.filter((x) => x.on).map((x) => x.id));
      if (a === "spxsite") { if (on.has(k)) { if (on.size === 1) { this._toast("Mindestens eine Anlage muss gewählt bleiben"); return; } on.delete(k); } else on.add(k); c.sites = [...on]; }
      else if (a === "spxsvc") c.sites = L.filter((x) => x.dom === k).map((x) => x.id);
      else if (a === "spxsall") c.sites = L.map((x) => x.id);
      else c.sites = [];
      this._spSave(c); return;
    }
    if (a === "spxoadd" || a === "spxodel" || a === "spxofadd" || a === "spxofdel" || a === "spxolearn" || a === "spxogeo") { c.own = this._spOwnAct(a, k); this._spSave(c); return; }
    if (a === "spxsrc" && k === "own") { const o = this._spOwnCfg(); if (!o.plants.length) o.plants = [{ n: "Anlage 1", faces: [{ kwp: 5, tilt: 30, az: 0 }], loss: 14, inv_w: 0 }]; c.own = o; }
    if (a === "spxsrc") c.src = k; else if (a === "spxlook") c.look = k === "classic" ? "classic" : "new"; else if (a === "spxcorr") c.corr = !(c.corr !== false); else if (a === "spxmode") c.mode = k; else if (a === "spxm3") c.act = k || ""; else if (a === "spxep") { c.act = k || ""; c.mode = "total"; } else if (a === "spxgoig") { this._modal = null; this._renderModal(); this._sto = { q: "forecast", c: "" }; this._igOpen = true; this._render(); return; } else return;
    this._spSave(c);
  }
  _spChange(t) {
    const f = t.dataset.f, v = t.value || "", c = { ...this._sp().cfg };
    if (t.blur) t.blur();
    if (f === "spxo" || f === "spxog") return this._spOwnChange(t);
    if (f === "spxfc") c.fc_sensor = v; else if (f === "spxact") c.act = v; else return false;
    this._spSave(c); return true;
  }
  _spModal() {
    const H = this._hass, S = H.states, adm = this._admin(), C = this._sp().cfg, ids = Object.keys(S);
    const nm = (id) => esc((S[id].attributes || {}).friendly_name || id), un = (id) => (S[id].attributes || {}).unit_of_measurement || "";
    const eng = ids.filter((k) => k.startsWith("sensor.") && /^(Wh|kWh|MWh)$/.test(un(k)) && !/prognose|forecast|estimated|energy_production_(today|tomorrow)/i.test(k));
    const fc = ids.filter((k) => k.startsWith("sensor.") && S[k].attributes && (S[k].attributes.wh_period || S[k].attributes.detailedForecast || S[k].attributes.detailedHourly));
    const m3 = (() => { try { const e = this._enState().ent; return e.pve || ""; } catch (x) { return ""; } })();
    const opt = (list, cur, auto) => `<option value="" ${cur ? "" : "selected"}>${esc(auto)}</option>${list.map((id) => `<option value="${esc(id)}" ${cur === id ? "selected" : ""}>${nm(id)} · ${esc(S[id].state)} ${esc(un(id))}</option>`).join("")}`;
    const chip = (act, k, t, on) => `<button class="gsch ${on ? "sel" : ""}" data-act="${act}" data-k="${k}" aria-pressed="${!!on}" ${adm ? "" : "disabled"}>${t}</button>`;
    const sel = (ico, t, f, body, dis) => `<div class="vrow"><span>${ic(ico, 15)} ${t}</span><select class="osel" style="max-width:55%;margin:0" data-f="${f}" aria-label="${t}" ${adm && !dis ? "" : "disabled"}>${body}</select></div>`;
    const fsN = this._sp().sites || [];
    return `<div class="ov" data-act="close"></div><div class="sheet wide" role="dialog" aria-modal="true">
      <div class="sh"><div><b>Solar-Prognose</b><span>Einstellungen · gilt für alle Nutzer</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      ${this._spCheckHtml()}
      <div class="lsec" style="margin-top:12px">${ic("sun", 15)}Prognose-Quelle</div>
      <div class="gschips">${chip("spxsrc", "forecast", "Automatisch", C.src === "forecast")}${chip("spxsrc", "sensor", "Eigener Sensor", C.src === "sensor")}${chip("spxsrc", "own", "Eigene Prognose", C.src === "own")}</div>
      ${C.src === "own" ? this._spOwn() + this._spSrcInfo() : C.src === "forecast" && (this._sp().cands || []).length ? this._spSiteSel() : C.src === "forecast" ? `<div class="gst">${ic("info", 15)}<span>${fsN.length ? `Gefunden: ${fsN.map(esc).join(", ")}. Mehrere Anlagen werden addiert.` : `Keine Solar-Prognose gefunden. Unterstützt werden Forecast.Solar, Solcast und Open-Meteo Solar Forecast – Forecast.Solar lässt sich im <button class="lnk" data-act="spxgoig">Store</button> finden.`}</span></div>
      ${this._spSrcInfo()}`
      : sel("chart", "Prognose-Sensor", "spxfc", opt(fc, C.fc_sensor, fc.length ? "Bitte wählen" : "Keiner gefunden"), !fc.length) + `<div class="mut sm">Der Sensor braucht das Attribut <code>wh_period</code> (Wh je Stunde, wie Forecast.Solar) oder <code>detailedForecast</code> / <code>detailedHourly</code> (kW je Zeitraum, wie Solcast).</div>${this._spSrcInfo()}`}
      <div class="lsec" style="margin-top:12px">${ic("energy", 15)}Tatsächlicher Ertrag</div>
      ${this._spSuggest()}
      ${sel("zap", "Ertragssensor", "spxact", opt(eng, C.act, eng.length ? "Ohne Vergleich" : "Keine Energie-Sensoren"), !eng.length)}
      ${m3 && m3 !== C.act && S[m3] ? `<div class="gst">${ic("info", 15)}<span>Modul 3 nutzt <b>${nm(m3)}</b>. <button class="lnk" data-act="spxm3" data-k="${esc(m3)}">Denselben Sensor verwenden</button></span></div>` : ""}
      <div class="mut sm" style="margin:8px 0 4px">Was zählt der Sensor?</div>
      <div class="gschips">${chip("spxmode", "day", "Nur den heutigen Tag", C.mode === "day")}${chip("spxmode", "total", "Gesamtzähler (steigt immer)", C.mode === "total")}</div>
      <div class="mut sm" style="margin-top:6px">Die Prognose des Tages wird morgens festgehalten. So bleibt der Vergleich über die Tage ehrlich, auch wenn sich die Vorhersage tagsüber ändert.</div>
      <div class="lsec" style="margin-top:12px">${ic("chart", 15)}Korrigierte Prognose</div>
      <div class="vrow"><span>Prognose an meine Anlage anpassen<small class="mut" style="display:block">${(() => { const S2 = this._sp(); return S2.corr_raw != null ? `Gelernt: Ertrag im Median ×${num(S2.corr_raw, 2)} der Prognose (${S2.corr_n} Tage). Gilt für Banner, Kacheln und Kurve; die Treffsicherheit misst weiter die gelieferte Prognose.` : `Lernt aus den letzten 14 Tagen mit Ertrag – ab 7 Tagen aktiv (bisher ${S2.corr_n || 0}). Braucht einen Ertragssensor.`; })()}</small></span><button class="sw ${C.corr !== false ? "on" : ""}" data-act="spxcorr" aria-pressed="${C.corr !== false}" aria-label="Korrigierte Prognose" ${adm ? "" : "disabled"}></button></div>
      <div class="lsec" style="margin-top:12px">${ic("image", 15)}Ansicht</div>
      <div class="gschips">${chip("spxlook", "new", "Neue Optik", C.look !== "classic")}${chip("spxlook", "classic", "Wie bisher", C.look === "classic")}</div>
      <div class="mut sm" style="margin-top:6px">Neue Optik: Sonnenbogen im Banner, Kacheln mit Bildern, Prognose und Ertrag in einer Kurve. „Wie bisher“ zeigt die alte Seite.</div>
      ${this._spSensHtml()}
      ${this._labFields("sp")}
    </div>`;
  }
  _spPage() {
    this._spLoad();
    if (this._spNew()) return this._spPage2();  /* Neue Optik (v0.9 Build 3); „Ansicht wie bisher“ zeigt die Seite unten */
    const S = this._sp(), adm = this._admin(), DAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"], f1 = (v) => num(v, 1);
    const head = "";   /* v1.0: stabil */
    if (!this._spD) return head + `<div class="card empty">${ic("sun", 36)}<div style="margin-top:8px">Lade Prognose …</div></div>`;
    if (S.error) return head + `<div class="card empty">${ic("alert", 36)}<div style="margin-top:8px">Die Prognose konnte nicht geladen werden.</div></div>`;
    if (!S.found) return head + `<div class="card empty">${ic("sun", 36)}<div style="margin:10px 0 4px;font-weight:700;color:var(--primary-text-color)">Noch keine Prognose da</div>Wähle in den Einstellungen die Quelle. Am einfachsten geht es mit der Integration Forecast.Solar.${adm ? `<div style="margin-top:12px"><button class="btn2" data-act="spxopen">${ic("sliders", 16)}Einstellungen öffnen</button></div>` : ""}</div>`;
    const today = S.today, got = S.got, base = S.today_f != null ? S.today_f : today, pc = got != null && base > 0 ? Math.round(got / base * 100) : null, nowH = S.now_h;
    const dlt = S.tomorrow - today, dp = today > 0 ? Math.round(dlt / today * 100) : null;
    const tile = (t, v, sub) => `<div class="luroom"><span class="mut">${t}</span><span class="lv">${v}</span><span class="mut">${sub}</span></div>`;
    const day = this._spDay === "tomorrow" ? "tomorrow" : "today", rows = day === "today" ? S.hours : S.hours_tm;
    const mx = Math.max(1, ...rows.map((r) => r[1]), 0.5), H0 = rows.length ? Math.min(...rows.map((r) => r[0])) : 6, H1 = rows.length ? Math.max(...rows.map((r) => r[0])) : 20, n = H1 - H0 + 1, bw = 560 / Math.max(n, 1);
    const byh = Object.fromEntries(rows);
    const bars = Array.from({ length: n }, (_, i) => { const h = H0 + i, v = byh[h] || 0, ht = Math.round(v / mx * 110), past = day === "today" && h < nowH, cur = day === "today" && h === nowH;
      return `<g><title>${h}:00 Uhr · ${num(v, 2)} kWh</title><rect x="${(i * bw + 2).toFixed(1)}" y="${130 - ht}" width="${(bw - 4).toFixed(1)}" height="${Math.max(ht, 1)}" rx="3" fill="#f59e0b" opacity="${cur ? 1 : past ? 0.4 : 0.75}"/>${i % 2 === 0 || n < 10 ? `<text x="${(i * bw + bw / 2).toFixed(1)}" y="146" text-anchor="middle" font-size="10" fill="var(--secondary-text-color)">${h}</text>` : ""}</g>`; }).join("");
    const chart = rows.length ? `<svg viewBox="0 0 560 150" role="img" aria-label="Stündliche Prognose" style="width:100%;height:auto;display:block;margin-top:10px">${bars}</svg><div class="mut sm">kWh je Stunde, Höchstwert ${f1(mx)} kWh. ${day === "today" ? "Vergangene Stunden sind blasser, die aktuelle ist voll." : ""}</div>` : `<div class="mut" style="padding:16px 0">Für diesen Tag gibt es keine Stundenwerte.</div>`;
    const hist = S.hist || [], hm = Math.max(1, ...hist.map((x) => Math.max(x.f || 0, x.a || 0)), today, got || 0);
    const hcol = (lab, f, a, tdy) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0"><div style="display:flex;align-items:flex-end;gap:3px;height:110px"><div title="Prognose ${f1(f)} kWh" style="width:12px;height:${Math.max(2, Math.round(f / hm * 104))}px;border-radius:3px;background:#f59e0b;opacity:.45"></div>${a != null ? `<div title="Ertrag ${f1(a)} kWh" style="width:12px;height:${Math.max(2, Math.round(a / hm * 104))}px;border-radius:3px;background:#22c55e;${tdy ? "opacity:.65" : ""}"></div>` : ""}</div><span class="mut" style="font-size:.7rem${tdy ? ";font-weight:700;color:var(--primary-text-color)" : ""}">${lab}</span></div>`;
    const hbars = hist.map((x) => hcol(DAYS[new Date(x.d + "T12:00:00").getDay()], x.f, x.a, false)).join("") + hcol("Heute", base, got, true);
    const best = S.best, dev = S.dev;
    return `${head}
      <div class="card"><h2>${ic("sun", 18)}Ertrag heute und morgen</h2><div class="lugrid">
        ${tile("Heute, Prognose", f1(today) + " kWh", "Gesamter Tag")}
        ${tile("Heute, bisher", got != null ? f1(got) + " kWh" : "–", got != null ? (pc != null ? pc + " % der Tagesprognose" : "") : S.has_act ? "Sensor liefert keinen Wert" : "Kein Ertragssensor gewählt")}
        ${tile("Morgen, Prognose", f1(S.tomorrow) + " kWh", dp == null ? "" : dp === 0 ? "Wie heute" : dp < 0 ? `${-dp} % weniger als heute` : `${dp} % mehr als heute`)}
        ${tile("Abweichung " + hist.length + (hist.length === 1 ? " Tag" : " Tage"), dev == null ? "–" : (dev >= 0 ? "+" : "") + f1(dev) + " %", dev == null ? "Braucht Ertragssensor und einige Tage" : dev >= 0 ? "Ertrag über der Prognose" : "Ertrag unter der Prognose")}</div>
        ${pc != null ? `<div style="margin-top:12px;height:8px;border-radius:99px;background:color-mix(in srgb,var(--primary-text-color) 10%,transparent);overflow:hidden" role="progressbar" aria-valuenow="${Math.min(pc, 100)}" aria-valuemin="0" aria-valuemax="100"><i style="display:block;height:100%;width:${Math.min(pc, 100)}%;background:#22c55e"></i></div>` : ""}</div>
      <div class="card"><h2>${ic("chart", 18)}Verlauf über den Tag</h2>
        <div class="gschips" style="margin-top:6px"><button class="gsch ${day === "today" ? "sel" : ""}" data-act="spxday" data-k="today" aria-pressed="${day === "today"}">Heute</button><button class="gsch ${day === "tomorrow" ? "sel" : ""}" data-act="spxday" data-k="tomorrow" aria-pressed="${day === "tomorrow"}">Morgen</button></div>${chart}</div>
      ${best ? `<div class="card"><h2>${ic("clock", 18)}Beste Zeit für Verbraucher</h2><div style="margin-top:6px">${S.best_day === "today" ? "Heute" : "Morgen"} zwischen <b>${best.from}:00 und ${best.to}:00 Uhr</b> ist mit rund ${f1(best.kwh)} kWh die ergiebigste Zeit. ${(() => { const dv = this._spDevs(best.kwh); return dv.length ? ` Das ist ${this._spFor(dv)}.` : " Für große Verbraucher reicht das nicht."; })()}</div></div>` : ""}
      <div class="card"><h2>${ic("chart", 18)}Prognose gegen tatsächlich</h2>
        ${hist.length || got != null ? `<div style="display:flex;gap:6px;margin-top:10px;align-items:flex-end">${hbars}</div>
        <div class="gst" style="margin-top:10px;flex-wrap:wrap"><span style="display:inline-flex;align-items:center;gap:5px;margin-right:14px"><i style="width:10px;height:10px;border-radius:3px;background:#f59e0b;opacity:.45"></i>Prognose</span><span style="display:inline-flex;align-items:center;gap:5px"><i style="width:10px;height:10px;border-radius:3px;background:#22c55e"></i>Ertrag</span></div>`
        : `<div class="mut" style="padding:12px 0">${S.has_act ? "Der Vergleich füllt sich ab morgen. Die Prognose des Tages wird morgens festgehalten." : "Wähle in den Einstellungen einen Ertragssensor, dann zeigt dieser Vergleich Prognose und Ertrag pro Tag."}</div>`}
        <div class="mut sm" style="margin-top:6px">Quelle: ${esc(S.src || "–")}${(S.sites || []).length ? " · " + S.sites.map(esc).join(", ") : ""}</div></div>`;
  }
  _btLive() {
    const soc = this._soc(), p = this._pv(), pv = this._pvNow();
    const modes = [["sun", "PV laden", "Überschuss in die Batterie"], ["shield", "Halten", "Ladestand nicht verändern"], ["home", "Haus aus Batterie", "Verbrauch aus dem Speicher decken"], ["energy", "Netzladen", "Bei günstigem Strom aus dem Netz laden"]];
    const mc = modes.map((m, i) => `<div class="luroom ${i ? "off" : ""}"><b>${ic(m[0], 16)} ${m[1]}</b><span class="mut">${m[2]}</span></div>`).join("");
    const tile = (t, v, sub) => `<div class="luroom"><span class="mut">${t}</span><span class="lv">${v}</span><span class="mut">${sub}</span></div>`;
    return `<div class="card"><h2>${ic("energy", 18)}Speicher jetzt</h2><div class="lugrid">
        ${tile("Ladestand", soc != null ? num(soc, 0) + " %" : "–", soc != null ? "Aus dem Sensor in Modul 1" : "Noch kein Ladestand-Sensor gewählt")}
        ${tile("PV-Überschuss", pv != null ? wfmt(pv) : "–", pv != null ? "Verfügbar zum Laden" : "Noch kein Sensor gewählt")}
        ${tile("Untergrenze", p.soc_min != null && p.soc_sensor ? num(p.soc_min, 0) + " %" : "–", "Heizer erst darüber (Modul 1)")}</div></div>
      <div class="card"><h2>${ic("sliders", 18)}Betriebsarten</h2><div class="lugrid">${mc}</div></div>`;
  }
  /* Modul 11: Rauch- & Sicherheitsmelder (Alarme, Batterie, Erreichbarkeit, Prüf-Erinnerung, Aktionen und Meldungen laufen im Backend) */
  _sfxDef() { return { kinds: ["smoke", "co", "gas", "water", "heat", "safety"], excl: [], repeat: 10, bat: { on: true, pct: 20 }, off: { on: true, min: 60 }, test: { on: true, months: 6 }, acts: [], notify: { alarm: true, end: false, bat: true, off: true, test: true, life: true, depart: true, to: [] }, meta: {}, add: [], plan: { floors: [{ id: "eg", n: "EG" }], items: [], bg: {} }, quiet: { on: false, from: "22:00", to: "07:00" }, lead: 30, depart: { on: true, ents: [], frost: { on: false, ent: "", below: 3 } }, proto: { name: "", addr: "", who: "" }, stages: { s2: { on: true, sec: 10 }, s3: { on: false, sec: 60 }, s4: { on: false, sec: 300 } }, tts: { player: "", engine: "" }, contact: { to: "" }, offask: { mode: "ask", days: 7 } }; }
  _sfxNames() { return { smoke: "Rauch", co: "CO", gas: "Gas", water: "Wasser", heat: "Hitze", safety: "Sicherheit" }; }
  _sfxKind() { return { smoke: ["Rauchmelder", "flame"], co: ["CO-Melder", "alert"], gas: ["Gasmelder", "flame"], water: ["Wassermelder", "drop"], heat: ["Hitzemelder", "thermo"], safety: ["Sicherheitsmelder", "shield"] }; }
  _sfxLoad(force) {
    if (!this._hass || this._sfxBusy) return;
    if (!force && this._sfxD && Date.now() - this._sfxD.ts < 15000) return;
    this._sfxBusy = true;
    this._hass.callWS({ type: "fenster_heizung/sf_get" }).then((r) => { this._sfxRetry = 0; this._sfxD = { d: r || {}, ts: Date.now() }; }).catch(() => { const o = this._sfxD && this._sfxD.d && this._sfxD.d.cfg ? this._sfxD.d : null; this._sfxD = { d: o || { error: true }, ts: o ? Date.now() - 12000 : Date.now() }; this._sfxRetry = (this._sfxRetry || 0) + 1; if (this._sfxRetry <= 4) setTimeout(() => this._sfxLoad(true), 2500); })
      .finally(() => { this._sfxBusy = false; if (this._sfxVisible()) { this._render(); if (this._modal && this._modal.type === "sfset") this._renderModal(); } });
  }
  _sfxVisible() { return !!(this._modal && (this._modal.type === "sfset" || this._modal.type === "sfdet" || this._modal.type === "sfalarm")) || (!!this._mdActive && this._mdActive() === "sf" && !this._stOpen) || !!(this._tm2Shows && this._tm2Shows("sf")); }
  _sfx() { const d = this._stDrOv("sf", (this._sfxD && this._sfxD.d) || {}), df = this._sfxDef(), c = d.cfg || {}; return { ...d, cfg: { ...df, ...c, bat: { ...df.bat, ...(c.bat || {}) }, off: { ...df.off, ...(c.off || {}) }, test: { ...df.test, ...(c.test || {}) }, notify: { ...df.notify, ...(c.notify || {}) }, kinds: c.kinds || df.kinds, excl: c.excl || [], acts: c.acts || [], meta: c.meta || {}, add: c.add || [], plan: { floors: c.plan && c.plan.floors && c.plan.floors.length ? c.plan.floors : df.plan.floors, items: (c.plan && c.plan.items) || [], bg: (c.plan && c.plan.bg) || {} }, quiet: { ...df.quiet, ...(c.quiet || {}) }, lead: c.lead != null ? c.lead : df.lead, depart: { ...df.depart, ...(c.depart || {}), frost: { ...df.depart.frost, ...((c.depart || {}).frost || {}) } }, proto: { ...df.proto, ...(c.proto || {}) }, stages: { s2: { ...df.stages.s2, ...((c.stages || {}).s2 || {}) }, s3: { ...df.stages.s3, ...((c.stages || {}).s3 || {}) }, s4: { ...df.stages.s4, ...((c.stages || {}).s4 || {}) } }, tts: { ...df.tts, ...(c.tts || {}) }, contact: { ...df.contact, ...(c.contact || {}) }, offask: { ...df.offask, ...(c.offask || {}) } } }; }
  _sfxSave(cfg) {
    if (!(this._sfxD && this._sfxD.d && this._sfxD.d.cfg)) { this._toast("Noch nicht geladen, bitte kurz warten und nochmal versuchen"); return; }
    if (this._stDrOn("sf")) { const { plan: _p, ...c2 } = cfg, { plan: _q, ...c0 } = this._sfx().cfg; this._stDrSet("sf", this._sfxD.d.cfg, c2, c0); this._renderModal(); return; }
    const s = this._sfx(); this._sfxD = { d: { ...s, cfg }, ts: Date.now() };
    clearTimeout(this._sfxT);
    this._sfxT = setTimeout(() => {
      this._sfxT = null;
      const { plan: _p, ...cfg2 } = this._sfx().cfg;   /* Modul 0 Build 3: den Plan schreibt nur noch der Baukasten in Modul 0 (gr_set) */
      this._hass.callWS({ type: "fenster_heizung/sf_set", cfg: cfg2 }).then((r) => { this._sfxD = { d: r || {}, ts: Date.now() }; if (this._grDirty) this._grDirty(); if (this._sfxVisible()) { this._render(); if (this._modal && this._modal.type === "sfset") this._renderModal(); } })
        .catch(() => this._toast("Die Einstellung konnte nicht gespeichert werden"));
    }, 500);
    this._render(); if (this._modal && this._modal.type === "sfset") this._renderModal();
  }
  _sfxPatch(fn) { const c = JSON.parse(JSON.stringify(this._sfx().cfg)); fn(c); this._sfxSave(c); }
  _sfxAct(a, b) {
    const k = b.dataset.k, i = Number(b.dataset.i), s = Number(b.dataset.s);
    if (this._sfxNew(a, b)) return;
    if (a === "sfxopen") { this._sfxLoad(true); this._modal = { type: "sfset" }; this._renderModal(); return; }
    if (a === "sfxtest") { this._hass.callWS({ type: "fenster_heizung/sf_test" }).then((r) => this._toast(r && r.sent ? `Test an ${r.sent} ${r.sent === 1 ? "Dienst" : "Diensten"} gesendet` : "Kein Benachrichtigungsdienst gewählt")).catch(() => this._toast("Test fehlgeschlagen")); return; }
    if (a === "sfxtested") { this._hass.callWS({ type: "fenster_heizung/sf_tested", ent: k || undefined }).then((r) => { this._sfxD = { d: r || {}, ts: Date.now() }; this._render(); this._toast("Melder als geprüft eingetragen"); }).catch(() => this._toast("Das hat nicht geklappt")); return; }
    if (a === "sfxpress") { this._hass.callWS({ type: "fenster_heizung/sf_press", ent: k }).then((r) => { this._toast(r && r.ok ? "Test am Melder ausgelöst" : "Der Melder hat keinen Testknopf"); this._sfxLoad(true); }).catch(() => this._toast("Test fehlgeschlagen")); return; }
    if (a === "sfxgoig") { this._modal = null; this._renderModal(); this._sto = { q: "", c: "sicherheit" }; this._igOpen = true; this._render(); return; }
    this._sfxPatch((c) => {
      if (a === "sfxkind") c.kinds = c.kinds.includes(k) ? c.kinds.filter((x) => x !== k) : [...c.kinds, k];
      else if (a === "sfxexcl") c.excl = c.excl.includes(k) ? c.excl.filter((x) => x !== k) : [...c.excl, k];
      else if (a === "sfxrep") c.repeat = Math.min(60, Math.max(0, (Number(c.repeat) || 0) + s));
      else if (a === "sfxbat") c.bat.on = !c.bat.on;
      else if (a === "sfxbatp") c.bat.pct = Math.min(50, Math.max(5, (Number(c.bat.pct) || 20) + s));
      else if (a === "sfxoff") c.off.on = !c.off.on;
      else if (a === "sfxoffm") c.off.min = Number(k);
      else if (a === "sfxtst") c.test.on = !c.test.on;
      else if (a === "sfxtstm") c.test.months = Number(k);
      else if (a === "sfxn") c.notify[k] = !c.notify[k];
      else if (a === "sfxns") c.notify.to = c.notify.to.includes(k) ? c.notify.to.filter((x) => x !== k) : [...c.notify.to, k];
      else if (a === "sfxak") c.acts[i].kind = k;
      else if (a === "sfxad") c.acts[i].do = k;
      else if (a === "sfxast") c.acts[i].st = Number(k);
      else if (a === "sfxrm") c.acts.splice(i, 1);
    });
  }
  _sfxChange(t) {
    const f = t.dataset.f, v = t.value || "";
    if (this._sfxNewChange(t)) return true;
    if (f === "sfxadd") { if (v) this._sfxPatch((c) => { if (c.acts.length < 12) c.acts.push({ id: "a" + Date.now().toString(36), kind: "smoke", ent: v, do: this._sfxDo(v)[0][0] }); }); return true; }
    if (f === "sfxent") { this._sfxPatch((c) => { const x = c.acts[Number(t.dataset.i)]; if (x && v) x.ent = v; }); return true; }
    return false;
  }
  /* Ohne Antwort vom Backend: Melder direkt aus den Zuständen lesen */
  _sfxDo(ent) { const d = String(ent).split(".")[0]; return d === "cover" ? [["open", "Öffnen"], ["close", "Schließen"]] : d === "script" || d === "scene" ? [["run", "Ausführen"]] : [["on", "Einschalten"], ["off", "Ausschalten"]]; }
  /* Ohne Antwort vom Backend: Melder direkt aus den Zuständen lesen */
  _sfxLocal() {
    const H = this._hass, E = H.entities || {}, K = { smoke: "smoke", carbon_monoxide: "co", gas: "gas", moisture: "water", heat: "heat", safety: "safety" }, KN = this._sfxKind();
    const NO = ["nina", "dwd_weather_warnings", "meteoalarm", "nws", "nws_alerts", "gdacs", "usgs_earthquakes_feed", "waze_travel_time"], ex = (this._sfx().cfg.excl || []);
    return Object.entries(H.states).filter(([id, e]) => id.startsWith("binary_sensor.") && K[(e.attributes || {}).device_class] && !ex.includes(id) && !NO.includes((E[id] || {}).platform) && !/warnung|warning|unwetter|wetterwarn/i.test(`${id} ${(e.attributes || {}).friendly_name || ""}`)).map(([id, e]) => {
      const a = e.attributes || {}, b = a.battery_level ?? a.battery, bv = b != null && isFinite(Number(b)) ? Number(b) : null, k = K[a.device_class];
      return { id, name: a.friendly_name || id, k, kind: KN[k][0], area: "", src: (E[id] || {}).platform || "", alarm: e.state === "on", off: e.state === "unavailable" || e.state === "unknown", bat: bv, test: "" };
    }).sort((x, y) => Number(y.alarm) - Number(x.alarm) || x.name.localeCompare(y.name, "de"));
  }
  _sfList() { const S = this._sfx(); return !S.error && S.det ? S.det : this._sfxLocal(); }
  _sfAgo(iso) { const t = iso ? new Date(iso).getTime() : NaN; if (!isFinite(t)) return ""; const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? "gerade eben" : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : `vor ${Math.round(m / 1440)} Tagen`; }
  _sfxModalOld() {
    const S = this._sfx(), C = S.cfg, H = this._hass, NM = this._sfxNames(), KN = this._sfxKind();
    const sw = (act, k, on, label) => `<button class="sw ${on ? "on" : ""}" data-act="${act}" data-k="${k}" aria-pressed="${!!on}" aria-label="${label}"></button>`;
    const step = (act, val, unit, s) => `<div class="step" style="flex:none"><button data-act="${act}" data-s="-${s}" aria-label="weniger">${ic("minus", 18)}</button><b>${val} ${unit}</b><button data-act="${act}" data-s="${s}" aria-label="mehr">${ic("plus", 18)}</button></div>`;
    const chip = (act, k, t, on, extra = "") => `<button class="gsch ${on ? "sel" : ""}" data-act="${act}" data-k="${k}" ${extra} aria-pressed="${!!on}">${t}</button>`;
    const actOpts = Object.keys(H.states).filter((e) => /^(light|switch|cover|input_boolean|script|scene)\./.test(e));
    const svc = [...new Set([...Object.keys(((H.services || {}).notify) || {}).filter((n) => !["send_message", "reload", "persistent_notification"].includes(n)).sort().map((n) => "notify." + n), ...C.notify.to])];
    const all = [...(S.det || []), ...(S.excl || []).filter((x) => !(S.det || []).some((d) => d.id === x.id)).map((x) => ({ id: x.id, name: x.name, k: "safety", kind: "ausgeschlossen", area: "" }))];
    const acts = C.acts.map((x, i) => `<div class="rfv"><div class="vrow" style="margin:0"><span><b>${esc(this._wzName(x.ent))}</b><small class="mut" style="display:block">${esc(x.ent)}</small></span><button class="ibtn" data-act="sfxrm" data-i="${i}" aria-label="Aktion entfernen">${ic("trash", 18)}</button></div>
      <div class="mut sm" style="margin:6px 0 4px">Bei</div><div class="gschips">${[["any", "Jedem Alarm"], ...Object.keys(NM).map((k) => [k, NM[k]])].map(([k, t]) => chip("sfxak", k, t, x.kind === k, `data-i="${i}"`)).join("")}</div>
      <div class="mut sm" style="margin:6px 0 4px">Dann</div><div class="gschips">${this._sfxDo(x.ent).map(([k, t]) => chip("sfxad", k, t, x.do === k, `data-i="${i}"`)).join("")}</div>
      <div class="mut sm" style="margin:6px 0 4px">Wann</div><div class="gschips">${[[1, "Sofort"], [2, "Stufe 2"], [3, "Stufe 3"], [4, "Stufe 4"]].map(([k, t]) => chip("sfxast", k, t, (x.st || 1) === k, `data-i="${i}"`)).join("")}</div></div>`).join("");
    return `<div class="ov" data-act="close"></div><div class="sheet wide" role="dialog" aria-modal="true">
      <div class="sh"><div><b>Rauch- &amp; Sicherheitsmelder</b><span>Einstellungen · gilt für alle Nutzer</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="lsec">${ic("shield", 15)}Welche Melder</div>
      <div class="mut sm" style="margin:0 0 6px">Gelesen werden Melder mit passender Geräteklasse. Schalte Arten aus, die du nicht brauchst.</div>
      <div class="gschips">${Object.keys(NM).map((k) => chip("sfxkind", k, NM[k], C.kinds.includes(k))).join("")}</div>
      ${all.length ? `<details class="ohint"><summary>Einzelne Melder ausschließen (${C.excl.length})</summary>${all.map((d) => `<div class="vrow"><span>${esc(d.name)}<small class="mut" style="display:block">${esc(d.kind)}${d.area ? " · " + esc(d.area) : ""}</small></span>${sw("sfxexcl", esc(d.id), !C.excl.includes(d.id), d.name)}</div>`).join("")}<div class="mut sm">Ein Schalter aus bedeutet: wird nicht überwacht.</div></details>` : ""}
      <div class="gst">${ic("info", 15)}<span>X-Sense und andere Hersteller richtest du unter <button class="lnk" data-act="sfxgoig">Einstellungen → Integrationen</button> ein.</span></div>
      <div class="lsec" style="margin-top:12px">${ic("alert", 15)}Bei Alarm</div>
      <div class="vrow"><span>Erinnerung wiederholen<small class="mut" style="display:block">Solange der Alarm anhält, kommt alle paar Minuten eine Meldung. 0 = nur einmal.</small></span>${step("sfxrep", C.repeat, "Min.", 5)}</div>
      <div class="mut sm" style="margin:10px 0 6px">Aktionen: das Modul schaltet nur, was du hier auswählst, einmal pro Alarm. Gut sind Licht an, Rollläden öffnen (Fluchtweg), Lüftung aus, Wasserventil schließen oder eine Sirene per Skript. „Wann“ legt fest, in welcher Stufe es läuft (Stufen unter Einstellungen → Alarm &amp; Stufen).</div>
      ${acts}${C.acts.length < 12 ? this._wzSel(actOpts, "", "sfxadd", "", "+ Aktion hinzufügen", /licht|light|flur|ventil|sirene|rollo/i) : ""}
      <div class="lsec" style="margin-top:12px">${ic("energy", 15)}Batterie und Erreichbarkeit</div>
      <div class="vrow"><span>Schwache Batterie melden<small class="mut" style="display:block">Einmal pro Woche, solange sie unter der Grenze liegt.</small></span>${C.bat.on ? step("sfxbatp", C.bat.pct, "%", 5) : ""}${sw("sfxbat", "", C.bat.on, "Batterie")}</div>
      <div class="vrow"><span>Nicht erreichbar melden<small class="mut" style="display:block">Wenn sich ein Melder so lange nicht meldet. Einmal pro Tag.</small></span>${sw("sfxoff", "", C.off.on, "Erreichbarkeit")}</div>
      ${C.off.on ? `<div class="gschips">${[[15, "15 Min."], [60, "1 Std."], [180, "3 Std."], [720, "12 Std."], [1440, "1 Tag"]].map(([k, t]) => chip("sfxoffm", k, t, C.off.min === k)).join("")}</div>` : ""}
      <div class="lsec" style="margin-top:12px">${ic("clock", 15)}Prüf-Erinnerung</div>
      <div class="vrow"><span>Regelmäßig an den Test erinnern<small class="mut" style="display:block">Du drückst den Testknopf und tippst danach auf „Geprüft“.</small></span>${sw("sfxtst", "", C.test.on, "Prüf-Erinnerung")}</div>
      ${C.test.on ? `<div class="gschips">${[[1, "Monatlich"], [3, "Alle 3 Monate"], [6, "Alle 6 Monate"], [12, "Jährlich"]].map(([k, t]) => chip("sfxtstm", k, t, C.test.months === k)).join("")}</div>` : ""}
      <div class="lsec" style="margin-top:12px">${ic("bell", 15)}Benachrichtigung</div>
      ${[["alarm", "Alarm"], ["end", "Alarm beendet"], ["bat", "Batterie schwach"], ["off", "Nicht erreichbar"], ["test", "Prüfung fällig"], ["life", "Austausch fällig"], ["depart", "Abfahrt-Prüfung"]].map(([k, t]) => `<div class="vrow"><span>${t}</span>${sw("sfxn", k, C.notify[k], t)}</div>`).join("")}
      <div class="lsec" style="margin-top:8px">${ic("bell", 15)}Senden an</div>
      ${svc.length ? `<div class="gschips">${svc.map((n) => chip("sfxns", esc(n), esc(n), C.notify.to.includes(n))).join("")}</div>` : `<div class="mut sm">Es wurde kein Benachrichtigungsdienst (notify.*) gefunden. Die Mobile App von Home Assistant legt einen an.</div>`}
      <div class="foot2" style="margin-top:12px"><button class="btn2" data-act="sfxtest" ${C.notify.to.length ? "" : "disabled"}>${ic("bell", 16)} Test senden</button><button class="btn2 pri" data-act="close">Fertig</button></div></div>`;
  }
  _plLive() {
    const pv = this._pvNow(), pr = this._price(), tile = (t, v, sub) => `<div class="luroom"><span class="mut">${t}</span><span class="lv">${v}</span><span class="mut">${sub}</span></div>`;
    const o = this._out();
    return `<div class="card"><h2>${ic("wave", 18)}Bedingungen jetzt</h2><div class="lugrid">
        ${tile("PV-Überschuss", pv != null ? wfmt(pv) : "–", pv != null ? (pv >= 1000 ? "Gut für Pumpe und Heizung" : "Eher wenig") : "Noch kein Sensor gewählt")}
        ${tile("Strompreis", pr ? num(pr, 1) + " ct/kWh" : "–", pr ? "Aus Modul 1" : "Noch kein Preis gewählt")}
        ${tile("Außentemperatur", o.t != null ? num(o.t, 1) + " °C" : "–", o.t != null && o.t < 10 ? "Pool-Heizung lohnt kaum" : "Draußen")}</div></div>`;
  }
  _wxWarn() {
    const st = this._hass.states, c = this._wxCfg(), wid = c.entity && st[c.entity] ? c.entity : Object.keys(st).find((k) => k.startsWith("weather."));
    const w = wid ? st[wid] : null, a = w ? w.attributes : {}, o = this._out();
    const wind = a.wind_speed != null ? Number(a.wind_speed) : null, gust = a.wind_gust_speed != null ? Number(a.wind_gust_speed) : null, mx = Math.max(isFinite(wind) ? wind : 0, isFinite(gust) ? gust : 0);
    const storm = ["lightning", "lightning-rainy", "hail"].includes(w ? w.state : ""), gale = mx >= 60, frost = o.t != null && o.t <= 0;
    return { w, o, wind, mx, storm, gale, frost };
  }
  /* Modul 9: Wetter & Warnungen (Regeln, Vorwarnung, Aktionen, Fenster-Erinnerung und Benachrichtigung laufen im Backend) */
  _wxsDef() { return { warn: { storm: { on: true, kmh: 60, kmh3: 90 }, thunder: { on: true }, hail: { on: true }, rain: { on: false, mm: 10, mm3: 25 }, frost: { on: true, temp: 0, ice: true, ice_temp: 1 }, heat: { on: false, temp: 30, temp2: 35 } }, wind: "", rainrate: "", wet: "", rainsum: "", ahead: { on: true, hours: 3 }, official: { on: true, ent: "", vorab: true }, acts: [], win: { on: false, warn: ["storm", "thunder", "hail", "rain"], repeat: true, wet: true }, notify: { start: true, end: false, ahead: true, to: [], stale: true, buttons: true, critical: false }, vor: { on: true, hours: 12, akku: true, akku_ent: "", akku_auto: false, car: true, car_min: 50, car_auto: false, heat: true, heat_covers: [], heat_auto: false, frost: true }, tab_lv: 3, map: { on: true, layer: "warn", zoom: "region" } }; }
  _wxsLoad(force) {
    if (!this._hass || this._wxsBusy) return;
    if (!force && this._wxsD && Date.now() - this._wxsD.ts < 20000) return;
    this._wxsBusy = true;
    this._hass.callWS({ type: "fenster_heizung/wx_get" }).then((r) => { this._wxsD = { d: r || {}, ts: Date.now() }; }).catch(() => { this._wxsD = { d: { error: true }, ts: Date.now() }; })
      .finally(() => { this._wxsBusy = false; if (this._wxsVisible()) { this._render(); if (this._modal && ["wxset", "hswx", "wxalarm"].includes(this._modal.type)) this._renderModal(); } });
  }
  _wxsVisible() { return !!(this._modal && ["wxset", "hswx", "wxalarm"].includes(this._modal.type)) || (this._stOpen && this._stA === "hs" && this._stS === "wx") || (!!this._mdActive && this._mdActive() === "wx" && !this._stOpen) || !!(this._tm2Shows && (this._tm2Shows("wx") || (this._tmSleep && this._tm2RestWxOn && this._tm2RestWxOn()))); }
  _wxs() { const d = this._stDrOv("wx", (this._wxsD && this._wxsD.d) || {}), df = this._wxsDef(), c = d.cfg || {}; return { ...d, cfg: { ...df, ...c, warn: Object.fromEntries(Object.keys(df.warn).map((k) => [k, { ...df.warn[k], ...((c.warn || {})[k] || {}) }])), ahead: { ...df.ahead, ...(c.ahead || {}) }, official: { ...df.official, ...(c.official || {}) }, win: { ...df.win, ...(c.win || {}) }, notify: { ...df.notify, ...(c.notify || {}) }, acts: c.acts || [] } }; }
  _wxsSave(cfg) {
    if (!(this._wxsD && this._wxsD.d && this._wxsD.d.cfg)) { this._toast("Noch nicht geladen, bitte kurz warten und nochmal versuchen"); return; }
    if (this._stDrOn("wx")) { this._stDrSet("wx", this._wxsD.d.cfg, cfg, this._wxs().cfg); this._renderModal(); return; }
    const s = this._wxs(); this._wxsD = { d: { ...s, cfg }, ts: Date.now() };
    clearTimeout(this._wxsT);
    this._wxsT = setTimeout(() => {
      this._wxsT = null;
      this._hass.callWS({ type: "fenster_heizung/wx_set", cfg: this._wxs().cfg }).then((r) => { this._wxsD = { d: r || {}, ts: Date.now() }; if (this._wxsVisible()) this._render(); this._hsPoll(); })
        .catch(() => this._toast("Die Einstellung konnte nicht gespeichert werden"));
    }, 500);
    this._render(); if (this._modal && ["wxset", "hswx"].includes(this._modal.type)) this._renderModal();
  }
  _wxsPatch(fn) { const c = JSON.parse(JSON.stringify(this._wxs().cfg)); fn(c); this._wxsSave(c); }
  _wxsAct(a, b) {
    const k = b.dataset.k, i = Number(b.dataset.i), s = Number(b.dataset.s);
    if (a === "wxsopen") { this._wxsLoad(true); this._modal = { type: "wxset" }; this._renderModal(); return; }
    if (a === "wxstab") { this._wxTab = k; this._renderModal(); const sh = this.shadowRoot.querySelector(".sheet"); if (sh) sh.scrollTop = 0; return; }
    if (a === "wxstl") { this._wxTlView = k; this._render(); return; }
    if (a === "wxsmapl") { this._wxMapL = k; this._render(); return; }
    if (a === "wxsmapz") { this._wxMapZ = k; this._render(); return; }
    if (a === "wxsrb") { this._wxRbP = k; this._render(); return; }
    if (a === "wxslog") { this._wxLogF = k; this._wxLogN = 12; this._render(); return; }
    if (a === "wxslogmore") { this._wxLogN = (this._wxLogN || 12) + 30; this._render(); return; }
    if (a === "wxsvor") { this._hass.callWS({ type: "fenster_heizung/wx_vor", k }).then((r) => { this._wxsD = { d: r || {}, ts: Date.now() }; this._render(); this._toast(r && r.ok ? "Erledigt" : "Das hat nicht geklappt"); }).catch(() => this._toast("Das hat nicht geklappt")); return; }
    if (a === "wxsack" && this._modal && this._modal.type === "wxalarm") { this._modal = null; this._renderModal(); }
    if (a === "wxsack" || a === "wxspause" || a === "wxsclose") {
      const m = a === "wxsack" ? { type: "fenster_heizung/wx_ack" } : a === "wxspause" ? { type: "fenster_heizung/wx_pause", minutes: Number(k) || 0 } : { type: "fenster_heizung/wx_close" };
      this._hass.callWS(m).then((r) => { this._wxsD = { d: r || {}, ts: Date.now() }; this._render(); this._toast(a === "wxsack" ? "Quittiert – keine Wiederholungen mehr" : a === "wxspause" ? (Number(k) ? "Aktionen für 2 Stunden ausgesetzt" : "Aktionen laufen wieder") : r && r.blocked && r.blocked.length ? `${r.closed} geschlossen, offen gelassen: ${r.blocked.join(", ")}` : `${(r && r.closed) || 0} geschlossen`); })
        .catch(() => this._toast("Das hat nicht geklappt")); return;
    }
    if (a === "wxstest") { this._hass.callWS({ type: "fenster_heizung/wx_test" }).then((r) => this._toast(r && r.sent ? `Test an ${r.sent} ${r.sent === 1 ? "Dienst" : "Diensten"} gesendet` : "Kein Benachrichtigungsdienst gewählt")).catch(() => this._toast("Test fehlgeschlagen")); return; }
    if (a === "wxsgoig") { this._modal = null; this._renderModal(); this._sto = { q: "", c: "wetter" }; this._igOpen = true; this._render(); return; }
    if (a === "wxsweather") { this._cfg.layout.wx = { ...(this._cfg.layout.wx || {}), entity: k || "" }; this._saveLayout(); this._render(); return; }
    if (a === "wxsout") { this._cfg.layout.wx = { ...(this._cfg.layout.wx || {}), outdoor: k || "" }; this._saveLayout(); this._render(); return; }
    this._wxsPatch((c) => {
      if (a === "wxswindset") c.wind = k || "";
      else if (a === "wxsoff") c.official = k ? { on: true, ent: k } : { on: false, ent: "" };
      else if (a === "wxsw") c.warn[k].on = !c.warn[k].on;
      else if (a === "wxstep") {
        const w = c.warn[k], f = b.dataset.f, lim = { kmh: [30, 120], kmh3: [w.kmh + 10, 200], temp: k === "heat" ? [20, 45] : [-10, 5], temp2: [w.temp + 1, 50], mm: [2, 50], mm3: [w.mm + 2, 100], ice_temp: [-2, 3] }[f];
        w[f] = Math.min(lim[1], Math.max(lim[0], (Number(w[f]) || 0) + s));
        if (f === "kmh" && w.kmh3 < w.kmh + 10) w.kmh3 = w.kmh + 10; if (f === "temp" && k === "heat" && w.temp2 <= w.temp) w.temp2 = w.temp + 1; if (f === "mm" && w.mm3 < w.mm + 2) w.mm3 = w.mm + 2;
      }
      else if (a === "wxsice") c.warn.frost.ice = !c.warn.frost.ice;
      else if (a === "wxsamin") c.acts[i].min = Number(k) || 1;
      else if (a === "wxswhen") c.acts[i].when = k;
      else if (a === "wxsdelay") c.acts[i].delay = Math.min(60, Math.max(0, (Number(c.acts[i].delay) || 0) + s));
      else if (a === "wxsup" && i > 0) { const t = c.acts[i]; c.acts[i] = c.acts[i - 1]; c.acts[i - 1] = t; }
      else if (a === "wxswinrep") c.win.repeat = c.win.repeat === false;
      else if (a === "wxswinwet") c.win.wet = c.win.wet === false;
      else if (a === "wxsvoron") c.vor = { ...(c.vor || {}), on: !!(c.vor && c.vor.on === false) };
      else if (a === "wxsvorx") { c.vor = c.vor || {}; const def = ["akku", "car", "heat", "frost"].includes(k); c.vor[k] = def ? c.vor[k] === false : !c.vor[k]; }
      else if (a === "wxsvorh") { c.vor = c.vor || {}; c.vor.hours = Math.min(24, Math.max(3, (Number(c.vor.hours) || 12) + s)); }
      else if (a === "wxsvorcar") { c.vor = c.vor || {}; c.vor.car_min = Math.min(100, Math.max(10, (Number(c.vor.car_min) || 50) + s)); }
      else if (a === "wxsvorcov") { c.vor = c.vor || {}; const L = c.vor.heat_covers || []; c.vor.heat_covers = L.includes(k) ? L.filter((x) => x !== k) : [...L, k]; }
      else if (a === "wxstablv") c.tab_lv = Number(k) || 0;
      else if (a === "wxsmapon") c.map = { ...(c.map || {}), on: !!(c.map && c.map.on === false) };
      else if (a === "wxsmapdl") { c.map = { ...(c.map || {}), layer: k }; this._wxMapL = null; }
      else if (a === "wxsmapdz") { c.map = { ...(c.map || {}), zoom: k }; this._wxMapZ = null; }
      else if (a === "wxsvorab") c.official.vorab = !c.official.vorab;
      else if (a === "wxsahead") c.ahead.on = !c.ahead.on;
      else if (a === "wxsaheadh") c.ahead.hours = Math.min(12, Math.max(1, (Number(c.ahead.hours) || 3) + s));
      else if (a === "wxsn") c.notify[k] = !c.notify[k];
      else if (a === "wxsns") c.notify.to = c.notify.to.includes(k) ? c.notify.to.filter((x) => x !== k) : [...c.notify.to, k];
      else if (a === "wxsaw") c.acts[i].warn = k;
      else if (a === "wxsad") c.acts[i].do = k;
      else if (a === "wxsau") c.acts[i].undo = !c.acts[i].undo;
      else if (a === "wxsrm") c.acts.splice(i, 1);
      else if (a === "wxswin") c.win.on = !c.win.on;
      else if (a === "wxswinw") c.win.warn = c.win.warn.includes(k) ? c.win.warn.filter((x) => x !== k) : [...c.win.warn, k];
    });
  }
  _wxsChange(t) {
    const f = t.dataset.f, v = t.value || "";
    if (f.startsWith("wxssel") && t.blur) t.blur(); /* Auswahl schließen, damit die Seite neu gezeichnet wird */
    if (f === "wxswind") { this._wxsPatch((c) => { c.wind = v; }); return true; }
    if (f === "wxsadd") { if (v) this._wxsPatch((c) => { if (c.acts.length < 16) c.acts.push({ id: "a" + Date.now().toString(36), warn: "storm", ent: v, do: this._wxsDo(v)[0][0], undo: true }); }); return true; }
    if (f === "wxsselw") { this._cfg.layout.wx = { ...(this._cfg.layout.wx || {}), entity: v }; this._saveLayout(); this._render(); this._renderModal(); return true; }
    if (f === "wxsselout") { this._cfg.layout.wx = { ...(this._cfg.layout.wx || {}), outdoor: v }; this._saveLayout(); this._render(); this._renderModal(); return true; }
    if (f === "wxsselwind") { this._wxsPatch((c) => { c.wind = v; }); return true; }
    if (f === "wxsrain") { this._wxsPatch((c) => { c.rainrate = v; }); return true; }
    if (f === "wxswet") { this._wxsPatch((c) => { c.wet = v; }); return true; }
    if (f === "wxsrsum") { this._wxsPatch((c) => { c.rainsum = v; }); return true; }
    if (f === "wxsvorakku") { this._wxsPatch((c) => { c.vor = { ...(c.vor || {}), akku_ent: v }; }); return true; }
    if (f === "wxsguard") { this._wxsPatch((c) => { const x = c.acts[Number(t.dataset.i)]; if (x) x.guard = v; }); return true; }
    if (f === "wxsseloff") { this._wxsPatch((c) => { c.official = v === "__off" ? { on: false, ent: "" } : { on: true, ent: v }; }); return true; }
    if (f === "wxsent") { this._wxsPatch((c) => { const x = c.acts[Number(t.dataset.i)]; if (x && v) { x.ent = v; if (!this._wxsDo(v).some((d) => d[0] === x.do)) x.do = this._wxsDo(v)[0][0]; } }); return true; }
    return false;
  }
  _wxsDo(ent) {
    const d = String(ent).split(".")[0];
    return d === "cover" ? [["close", "Schließen"], ["open", "Öffnen"]] : d === "script" || d === "scene" ? [["run", "Ausführen"]] : [["on", "Einschalten"], ["off", "Ausschalten"]];
  }
  _wxsNames() { return { storm: "Sturm", thunder: "Gewitter", hail: "Hagel", rain: "Starkregen", frost: "Frost & Glätte", heat: "Hitze" }; }
  _wxsLocal() {
    const d = this._wxWarn(), c = this._wxs().cfg.warn, st = d.w ? d.w.state : "";
    return { storm: { a: !!c.storm.on && d.mx >= c.storm.kmh, v: d.mx }, thunder: { a: !!c.thunder.on && ["lightning", "lightning-rainy"].includes(st), v: null }, hail: { a: !!(c.hail && c.hail.on) && st === "hail", v: null }, frost: { a: !!c.frost.on && d.o.t != null && d.o.t <= c.frost.temp, v: d.o.t },
      heat: { a: !!c.heat.on && d.o.t != null && d.o.t >= c.heat.temp, v: d.o.t }, rain: { a: !!c.rain.on && st === "pouring", v: null } };
  }
  _wxPage() {
    this._wxsLoad(); const S = this._wxs(), C = S.cfg, adm = this._admin(), d = this._wxWarn(), NM = this._wxsNames(), live = !S.error && S.state, W = (live ? S.state.warn : this._wxsLocal()) || {};
    const hm = (iso) => { const t = new Date(iso); return String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0"); };
    const ICO = { storm: "fan", thunder: "bolt", hail: "snow", frost: "thermo", heat: "sun", rain: "drop" }, KEYS = Object.keys(NM), on = (k) => !!(C.warn[k] && C.warn[k].on);
    const lvOf = (k) => Math.max(1, Math.min(4, Number((W[k] || {}).lv) || 1)), nmOf = (k) => (k === "frost" && (W.frost || {}).kind === "ice" ? "Glätte" : NM[k]);
    const pips = (lv) => `<div class="wxp" role="img" aria-label="Stufe ${lv} von 4">${[1, 2, 3, 4].map((i) => `<i class="${i <= lv ? "on l" + lv : ""}"></i>`).join("")}</div>`;
    const stale = live && S.state.stale && S.state.stale.on ? S.state.stale : null;
    const act = KEYS.filter((k) => on(k) && (W[k] || {}).a), soon = KEYS.filter((k) => on(k) && !(W[k] || {}).a && (W[k] || {}).ahead);
    const O = (live && S.state.official) || {}, offOn = C.official.on && (this._wxOffAny() || !!((live && S.state.officials) || []).length), offHot = offOn && O.level > 0;
    const wx = d.w ? (WX[d.w.state] || ["cloud", d.w.state])[1] : "", wnd = isFinite(d.wind) ? d.wind : null;
    /* Kopf: ein Satz zur Lage, darunter die Werte von jetzt */
    const tone = act.length || offHot ? "hot" : soon.length ? "soon" : "ok";
    act.sort((a, b) => lvOf(b) - lvOf(a));
    const head = act.length ? `${nmOf(act[0])} · Stufe ${lvOf(act[0])}${act.length > 1 ? ` und ${act.length - 1} weitere` : ""}` : offHot ? O.title : soon.length ? `${nmOf(soon[0])} wird erwartet` : "Keine Warnung";
    const sub = act.length ? ((W[act[0]] || {}).since ? `Seit ${hm(W[act[0]].since)} Uhr${offHot ? " · " + O.title : ""}` : "Gerade aktiv") : offHot ? `${O.text || "Amtliche Warnung"}` : soon.length ? `Ab etwa ${hm(W[soon[0]].ahead)} Uhr, ${C.ahead.hours} ${C.ahead.hours === 1 ? "Stunde" : "Stunden"} Vorlauf` : "Alle Werte liegen unter den Grenzen.";
    const now = [wx && `<span>${ic((WX[d.w.state] || ["cloud"])[0], 16)}${wx}</span>`, d.o.t != null && `<span>${ic("thermo", 16)}${num(d.o.t, 1)} °C</span>`, wnd != null && `<span>${ic("fan", 16)}${num(wnd, 0)} km/h${d.mx > wnd ? `, Böen ${num(d.mx, 0)}` : ""}</span>`].filter(Boolean).join("");
    /* Kurve: Wind der nächsten Stunden gegen die Sturmgrenze, Warnstunden getönt */
    const fc = C.ahead.on ? (S.fc || []).slice(0, 12) : [], n = fc.length;
    let chart = "";
    if (n > 1) {
      const VW = 600, VH = 132, px = 8, top = 22, bot = 10, cw = (VW - 2 * px) / n, lim = on("storm") ? C.warn.storm.kmh : null, vals = fc.map((x) => (isFinite(x.wind) ? x.wind : 0)), ym = Math.max(lim ? lim * 1.3 : 0, ...vals, 20) * 1.08;
      const X = (i) => px + cw * (i + 0.5), Y = (v) => top + (VH - top - bot) * (1 - v / ym), line = vals.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join("");
      chart = `<div class="wxc"><svg viewBox="0 0 ${VW} ${VH}" role="img" aria-label="Windvorhersage der nächsten ${n} Stunden${lim ? " mit Sturmgrenze " + lim + " km/h" : ""}">
          ${fc.map((x, i) => ((x.w || []).length ? `<rect x="${(px + cw * i).toFixed(1)}" y="0" width="${cw.toFixed(1)}" height="${VH}" class="wxbad"/>` : "")).join("")}
          <path d="${line}L${X(n - 1).toFixed(1)} ${VH - bot}L${X(0).toFixed(1)} ${VH - bot}Z" class="wxar"/>
          ${lim ? `<line x1="${px}" x2="${VW - px}" y1="${Y(lim).toFixed(1)}" y2="${Y(lim).toFixed(1)}" class="wxlim"/><text x="${VW - px - 2}" y="${(Y(lim) - 6).toFixed(1)}" text-anchor="end" class="wxlt">Sturmgrenze ${lim} km/h</text>` : ""}
          <path d="${line}" class="wxln"/>${vals.map((v, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${(fc[i].w || []).length ? 3.6 : 2.4}" class="${(fc[i].w || []).length ? "wxdb" : "wxd"}"/>`).join("")}</svg>
        <div class="wxh" style="grid-template-columns:repeat(${n},1fr)">${fc.map((x) => `<div class="${(x.w || []).length ? "bad" : ""}" title="${(x.w || []).length ? x.w.map((k) => NM[k]).join(", ") : "Keine Warnung"}"><small>${hm(x.t).slice(0, 2)}</small>${ic((WX[x.cond] || ["cloud"])[0], 18)}<b>${isFinite(x.temp) ? num(Math.round(x.temp) || 0, 0) + "°" : "–"}</b></div>`).join("")}</div></div>`;
    } else if (C.ahead.on) chart = `<div class="wxnote">${ic("info", 15)}Keine Stundenvorhersage von der Wetter-Entität. Die Vorwarnung braucht sie.</div>`;
    const ownLv = Math.max(0, ...act.map(lvOf)), offCur = ((live && S.state.officials) || []).filter((x) => !x.vorab && !x.kommt).sort((a, b) => b.stufe - a.stufe), offLv = offCur.length ? offCur[0].stufe : 0, bLv = Math.max(ownLv, offLv), offTop = offLv > ownLv;
    const bHead = offTop ? offCur[0].titel : head, bSub = offTop ? `Amtlich · ${offCur[0].quelle.split(" · ")[0]}${offCur[0].bis ? " bis " + hm(offCur[0].bis) + " Uhr" : ""}${act.length ? " · eigene Messung: " + nmOf(act[0]) : ""}` : act.length && offCur.length ? `${sub.split(" · ")[0]} · amtlich: ${offCur[0].titel}` : sub;
    const hero = this._wxBanner({ S, W, head: bHead, sub: bSub, lv: bLv, tone });
    const tlv = this._wxTlView === "wind" ? "wind" : "tl";
    const nextCard = `<div class="card wxhero ${tone}"><div class="wxtlh"><h2>${ic("clock", 18)}${tlv === "wind" ? "Wind & Böen" : "Nächste 48 Stunden"}</h2><div class="seg wxseg"><button class="${tlv === "tl" ? "sel" : ""}" data-act="wxstl" data-k="tl">Zeitleiste</button><button class="${tlv === "wind" ? "sel" : ""}" data-act="wxstl" data-k="wind">Wind</button></div></div>${tlv === "wind" ? `${now ? `<div class="wxnow">${now}</div>` : ""}${chart}` : this._wxTimeline(S, NM, hm)}</div>`;
    /* Warnstufen: je ein Pegel gegen die eingestellte Grenze */
    const gauge = (k) => {
      const c = C.warn[k]; let v = null, fill = 0, mark = 0, val = "";
      if (k === "storm") { v = d.mx > 0 ? d.mx : wnd != null ? wnd : (S.fc || []).length && isFinite(S.fc[0].wind) ? S.fc[0].wind : null; if (v != null) { const m = (c.kmh3 || c.kmh * 1.5) * 1.15; fill = v / m; mark = c.kmh / m; val = `${num(v, 0)} km/h, Stufe 1 ab ${c.kmh}, Stufe 3 ab ${c.kmh3 || "–"} km/h`; } }
      else if (k === "frost") { v = d.o.t; if (v != null) { fill = (c.temp + 10 - v) / 15; mark = 10 / 15; val = `${num(v, 1)} °C, Frost ab ${c.temp} °C${c.ice ? `, Glätte bis ${c.ice_temp} °C bei Nässe` : ""}`; } }
      else if (k === "heat") { v = d.o.t; if (v != null) { fill = (v - (c.temp - 15)) / 20; mark = 15 / 20; val = `${num(v, 1)} °C, Stufe 1 ab ${c.temp} °C, Stufe 2 ab ${c.temp2} °C`; } }
      else if (k === "rain") { v = (W.rain || {}).v; if (v != null && isFinite(v)) { const m = (c.mm3 || 25) * 1.2; fill = v / m; mark = (c.mm || 10) / m; val = `${num(v, 1)} mm/h, Stufe 1 ab ${c.mm} mm/h, Stufe 3 ab ${c.mm3} mm/h${live && S.state.now && S.state.now.rain_src === "forecast" ? " (aus der Vorhersage)" : ""}`; } else v = null; }
      return { has: v != null, fill: Math.max(0.02, Math.min(1, fill)), mark, val };
    };
    const row = (k) => {
      const w = W[k] || {}, o = on(k), a = o && w.a, ah = o && !a && w.ahead, g = gauge(k), st = !o ? "Aus" : a ? `Stufe ${lvOf(k)} · seit ${w.since ? hm(w.since) : "jetzt"}` : ah ? `Erwartet ab ${hm(w.ahead)}${w.ahead_lv ? ` · Stufe ${w.ahead_lv}` : ""}` : "Keine Warnung";
      const tx = k === "thunder" ? (a ? "Gewitter gemeldet" : "Wenn die Wetter-Entität Gewitter meldet") : k === "hail" ? (a ? "Hagel gemeldet" : "Wenn die Wetter-Entität Hagel meldet") : k === "rain" && !g.has ? (a ? "Starkregen gemeldet" : "Kein Regenmesser, keine Regenmenge in der Vorhersage") : (g.has ? g.val : "Kein Messwert");
      return `<div class="wxr ${!o ? "off" : a ? "hot" + (lvOf(k) >= 3 ? " l3" : "") : ah ? "soon" : ""}"><span class="wxi">${ic(ICO[k], 18)}</span><div class="wxm"><div class="wxt"><b>${a ? nmOf(k) : NM[k]}</b><em>${st}</em></div>${a ? pips(lvOf(k)) : g.has && o ? `<div class="wxg" role="img" aria-label="${esc(g.val)}"><i style="width:${(Math.max(0.02, Math.min(1, g.fill)) * 100).toFixed(0)}%"></i><u style="left:${(g.mark * 100).toFixed(0)}%"></u></div>` : ""}${o && tx ? `<small>${esc(tx)}</small>` : ""}</div></div>`;
    };
    const lv = Math.max(0, Math.min(4, O.level || 0));
    const OL = (live && S.state.officials) || [], dt = (iso) => { if (!iso) return ""; const t = new Date(iso), td = new Date(), tm = new Date(td.getTime() + 864e5); return (t.toDateString() === td.toDateString() ? "" : t.toDateString() === tm.toDateString() ? "morgen " : t.toLocaleDateString("de-DE", { weekday: "short" }) + " ") + hm(iso); };
    const offOne = (x) => { const span = x.von || x.bis ? `${x.von ? (x.kommt || x.vorab ? "ab " : "seit ") + dt(x.von) : ""}${x.von && x.bis ? " " : ""}${x.bis ? "bis " + dt(x.bis) : ""} Uhr` : ""; const tag = x.vorab ? "Vorab" : x.kommt ? "Kommt" : `Stufe ${x.stufe}`;
      return `<div class="wxr ${x.vorab || x.kommt ? "soon" : "hot" + (x.stufe >= 3 ? " l3" : "")}"><span class="wxi">${ic("shield", 18)}</span><div class="wxm"><div class="wxt"><b>${esc(x.titel)}</b><em>${tag}</em></div>${pips(x.stufe)}<small>${esc(x.quelle)}${span ? " · " + esc(span) : ""}${x.gebiet ? " · " + esc(x.gebiet) : ""}</small>${x.text ? `<small class="wxtx">${esc(x.text)}</small>` : ""}${x.hinweis && !x.vorab ? `<small class="wxtx"><b>Hinweis:</b> ${esc(x.hinweis)}</small>` : ""}</div></div>`; };
    const offRow = !offOn ? "" : OL.length ? OL.map(offOne).join("") : `<div class="wxr"><span class="wxi">${ic("shield", 18)}</span><div class="wxm"><div class="wxt"><b>Amtliche Warnung</b><em>${offHot ? esc(String(O.title).replace(/^Amtliche Warnung:\s*/, "")) : "Keine Warnung"}</em></div>${pips(lv)}<small>${offHot ? esc(O.text || "") : "Deutscher Wetterdienst, NINA oder MeteoAlarm"}</small></div></div>`;
    const offCard = offOn ? `<div class="card"><h2>${ic("shield", 18)}Amtliche Warnungen${OL.length ? ` <span class="wxcnt">${OL.length}</span>` : ""}</h2><div class="wxl">${offRow}</div></div>` : "";
    const lamp = KEYS.some(on) ? "" : `<div class="wxnote">${ic("info", 15)}Alle eigenen Warnungen sind aus. Einschalten unter Einstellungen → Modul 9.</div>`;
    const tiles = `<div class="wxsec"><h3>${ic("alert", 16)}Eigene Warnungen <small>aus deinen Messwerten</small></h3>${this._wxTiles({ S, W, C, NM, ICO, d, hm, live })}${lamp}</div>`;
    /* Aktionen und Erinnerungen */
    const A = C.acts, ST = (live && S.state.acts) || {}, wo = S.open || [];
    const arow = (x) => { const on2 = (W[x.warn] || {}).a, s = ST[x.id] || {}, dn = (this._wxsDo(x.ent).find((y) => y[0] === x.do) || [0, x.do])[1], run = s.state === "run"; return `<div class="wxr ${run ? "hot" : ""}"><span class="wxi">${ic(String(x.ent).startsWith("cover.") ? "blinds" : "bolt", 18)}</span><div class="wxm"><div class="wxt"><b>${esc(this._wzName(x.ent))}</b><em>${run ? "Ausgelöst" + (s.at ? " " + hm(s.at) : "") : on2 ? "Wartet" : "Bereit"}</em></div><small>Bei ${NM[x.warn]}: ${dn}${x.undo ? ", danach zurück" : ""}</small></div></div>`; };
    const info = (ico, t, txt, onn) => `<div class="wxr ${onn ? "" : "off"}"><span class="wxi">${ic(ico, 18)}</span><div class="wxm"><div class="wxt"><b>${t}</b><em>${onn ? "An" : "Aus"}</em></div><small>${txt}</small></div></div>`;
    const nTo = C.notify.to.length, nWhat = [C.notify.start && "Beginn", C.notify.end && "Ende", C.notify.ahead && C.ahead.on && "Vorwarnung"].filter(Boolean).join(", ");
    const acts = `<div class="card"><h2>${ic("blinds", 18)}Was passiert</h2><div class="wxl">
        ${A.length ? `<div class="wxflows">${A.map((x) => this._wxFlow(x, ST[x.id], W, NM, hm)).join("")}</div>` : ""}
        ${info("window", "Fenster-Erinnerung", C.win.on ? `Bei ${C.win.warn.map((k) => NM[k]).join(", ")}. ${wo.length ? "Jetzt offen: " + wo.map(esc).join(", ") + "." : "Zurzeit ist kein Fenster offen."}` : "Meldet offene Fenster bei Sturm, Gewitter oder Starkregen.", C.win.on)}
        ${info("bell", "Benachrichtigung", nTo ? `An ${nTo} ${nTo === 1 ? "Dienst" : "Dienste"}: ${nWhat || "nichts ausgewählt"}.` : "Noch kein Dienst gewählt (Einstellungen → Integrationen).", nTo > 0)}</div>
        ${A.length ? "" : `<div class="wxnote">${ic("info", 15)}Noch keine Aktion. Unter Einstellungen → Modul 9 legst du fest, was bei einer Warnung passiert, etwa Markise einfahren.</div>`}</div>`;
    const lg = (S.log || []).slice(0, 12), dd = (iso) => { const t = new Date(iso), td = new Date(); return t.toDateString() === td.toDateString() ? hm(iso) : t.toLocaleDateString("de-DE", { weekday: "short" }) + " " + hm(iso); };
    const log = this._wxLog(S, hm);
    const staleBox = stale ? `<div class="card wxstale">${ic("alert", 20)}<div><b>Wetterquelle prüfen</b><small>${esc(stale.ent || "Wetter-Entität")} ${esc(stale.why || "")}. Eigene Warnungen sind gerade unsicher, amtliche Warnungen laufen weiter.</small></div><button class="lnk" data-act="mdhsgo" data-k="wx">Zur Wetterquelle</button></div>` : "";
    if (this._n2WxAn && this._n2WxAn()) return this._n2WxPage({ S, C, W, live, adm, d, NM, hm, now, bHead, bSub, bLv, tone, soon, act, offOn, OL, offHot, O, staleBox, nextCard, tiles, acts, log, offCard });
    return `${this._betaBox("Die Warnungen werden im Hintergrund aus deiner Wetter-Entität oder Wetterstation berechnet, auch wenn das Dashboard geschlossen ist. Eigene Grenzwerte sind keine amtlichen Warnungen, diese kommen vom Deutschen Wetterdienst, NINA oder MeteoAlarm, wenn eingerichtet.")}${staleBox}${hero}${this._wxBar(S, hm)}${this._wxVor(S, hm)}${tiles}${this._wxMondCard()}${(() => { const mp = this._wxMap(S); return offCard ? (mp ? `<div class="wxcols">${offCard}${mp}</div>${nextCard}` : `<div class="wxcols">${offCard}${nextCard}</div>`) : mp ? `<div class="wxcols">${nextCard}${mp}</div>` : nextCard; })()}<div class="wxcols">${acts}${log}</div>${this._wxReview(S)}`;
  }
  _wxsModal() {
    const S = this._wxs(), C = S.cfg, NM = this._wxsNames(), st = this._hass.states, H = this._hass;
    const step = (act, k, f, val, unit, min) => `<div class="step" style="flex:none"><button data-act="${act}" data-k="${k}" data-f="${f}" data-s="-${min}" aria-label="weniger">${ic("minus", 18)}</button><b>${val} ${unit}</b><button data-act="${act}" data-k="${k}" data-f="${f}" data-s="${min}" aria-label="mehr">${ic("plus", 18)}</button></div>`;
    const sw = (act, k, on, label) => `<button class="sw ${on ? "on" : ""}" data-act="${act}" data-k="${k}" aria-pressed="${!!on}" aria-label="${label}"></button>`;
    const lvl = (t, ctl) => `<div class="wxlv"><small>${t}</small>${ctl}</div>`, W9 = C.warn;
    const rainOpts = Object.keys(st).filter((e) => e.startsWith("sensor.") && (/(mm\/h|in\/h)$/i.test(st[e].attributes.unit_of_measurement || "") || /rain_rate|regenrate|niederschlagsintensit|precipitation_intensity/i.test(e)));
    const wetOpts = Object.keys(st).filter((e) => (e.startsWith("binary_sensor.") && /moisture|rain|wet|nass|regen|feucht/i.test(e + " " + (st[e].attributes.device_class || ""))) || (e.startsWith("sensor.") && !st[e].attributes.unit_of_measurement && /^(nass|trocken|wet|dry)$/i.test(String(st[e].state))) || (e.startsWith("sensor.") && /rain_status|leaf_wetness|feuchte$|_wet$/i.test(e) && !st[e].attributes.unit_of_measurement));
    const sumOpts = Object.keys(st).filter((e) => e.startsWith("sensor.") && /^(mm|in|cm)$/i.test(st[e].attributes.unit_of_measurement || "") && /rain|regen|niederschlag|precip/i.test(e + " " + (st[e].attributes.friendly_name || "")));
    const WR = [
      ["storm", "Sturm", "Wind oder Böe. Dazwischen liegt Stufe 2, ab Stufe 3 + 30 km/h Stufe 4.", lvl("Stufe 1 ab", step("wxstep", "storm", "kmh", W9.storm.kmh, "km/h", 5)) + lvl("Stufe 3 ab", step("wxstep", "storm", "kmh3", W9.storm.kmh3, "km/h", 5))],
      ["thunder", "Gewitter", "Wenn die Wetter-Entität Gewitter meldet (Stufe 2).", ""],
      ["hail", "Hagel", "Wenn die Wetter-Entität Hagel meldet (Stufe 3). Eigene Warnung, damit Aktionen anders sein können als bei Gewitter.", ""],
      ["rain", "Starkregen", "Regenmenge in mm pro Stunde, aus einem Regenmesser oder der Vorhersage. Ohne Menge zählt „Starkregen“ der Wetter-Entität als Stufe 1.", lvl("Stufe 1 ab", step("wxstep", "rain", "mm", W9.rain.mm, "mm/h", 1)) + lvl("Stufe 3 ab", step("wxstep", "rain", "mm3", W9.rain.mm3, "mm/h", 1))],
      ["frost", "Frost &amp; Glätte", "Frost bei dieser Außentemperatur oder darunter (Stufe 1).", lvl("Frost ab", step("wxstep", "frost", "temp", W9.frost.temp, "°C", 1))],
      ["heat", "Hitze", "Zum Beispiel für Beschattung.", lvl("Stufe 1 ab", step("wxstep", "heat", "temp", W9.heat.temp, "°C", 1)) + lvl("Stufe 2 ab", step("wxstep", "heat", "temp2", W9.heat.temp2, "°C", 1))]];
    const windOpts = Object.keys(st).filter((e) => e.startsWith("sensor.") && (/(km\/h|m\/s|mph|kn)$/i.test(st[e].attributes.unit_of_measurement || "") || /wind/i.test(e)));
    const actOpts = Object.keys(st).filter((e) => /^(cover|switch|input_boolean|script|scene)\./.test(e));
    const guardOpts = Object.keys(st).filter((e) => e.startsWith("binary_sensor.") && (["door", "window", "opening", "garage_door"].includes(st[e].attributes.device_class) || /tuer|tür|door|fenster|window|kontakt/i.test(e)));
    const tab = ["w", "a", "m"].includes(this._wxTab) ? this._wxTab : "w";
    const svc = [...new Set([...Object.keys(((H.services || {}).notify) || {}).filter((n) => !["send_message", "reload", "persistent_notification"].includes(n)).sort().map((n) => "notify." + n), ...C.notify.to])];
    const chip = (act, k, t, on, extra = "") => `<button class="gsch ${on ? "sel" : ""}" data-act="${act}" data-k="${k}" ${extra} aria-pressed="${!!on}">${t}</button>`;
    const acts = C.acts.map((x, i) => `<div class="rfv"><div class="vrow" style="margin:0"><span><b>${esc(this._wzName(x.ent))}</b><small class="mut" style="display:block">${esc(x.ent)}</small></span><span class="wxord">${i > 0 ? `<button class="ibtn" data-act="wxsup" data-i="${i}" aria-label="Nach oben">${ic("up", 16)}</button>` : ""}<button class="ibtn" data-act="wxsrm" data-i="${i}" aria-label="Aktion entfernen">${ic("trash", 18)}</button></span></div>
      <div class="mut sm" style="margin:6px 0 4px">Bei</div><div class="gschips">${Object.keys(NM).map((k) => chip("wxsaw", k, NM[k], x.warn === k, `data-i="${i}"`)).join("")}</div>
      <div class="mut sm" style="margin:6px 0 4px">Dann</div><div class="gschips">${this._wxsDo(x.ent).map(([k, t]) => chip("wxsad", k, t, x.do === k, `data-i="${i}"`)).join("")}</div>
      ${["cover", "switch", "input_boolean"].includes(String(x.ent).split(".")[0]) ? `<div class="vrow"><span>Danach zurück<small class="mut" style="display:block">Eine Viertelstunde nach Ende der Warnung wird der vorige Zustand wiederhergestellt.</small></span>${sw("wxsau", "", x.undo, "Danach zurück").replace('data-k=""', `data-i="${i}"`)}</div>` : ""}
      <div class="mut sm" style="margin:8px 0 4px">Ab Stufe</div><div class="gschips">${[1, 2, 3, 4].map((n) => chip("wxsamin", n, `${n} · ${this._wxLvName(n)}`, (x.min || 1) === n, `data-i="${i}"`)).join("")}</div>
      <div class="mut sm" style="margin:8px 0 4px">Nur wenn</div><div class="gschips">${[["always", "Immer"], ["away", "Abwesend"], ["home", "Jemand zu Hause"], ["day", "Tagsüber"], ["night", "Nachts"]].map(([k, t]) => chip("wxswhen", k, t, (x.when || "always") === k, `data-i="${i}"`)).join("")}</div>
      <div class="vrow"><span>Verzögerung<small class="mut" style="display:block">Wartet so lange nach Beginn, z. B. damit eine kurze Böe die Markise nicht gleich einfährt.</small></span>${step("wxsdelay", "", "", x.delay || 0, "Min.", 5).replace(/data-k=""/g, `data-i="${i}"`)}</div>
      ${String(x.ent).startsWith("cover.") && x.do === "close" ? `<div class="mut sm" style="margin:8px 0 4px">Aussperrschutz: nicht schließen, solange dieser Kontakt offen ist (Terrassentür, Fenster)</div>${this._wzSel(guardOpts, x.guard || "", "wxsguard", `data-i="${i}"`, "– kein Kontakt –", /tuer|tür|door|terrasse|balkon|fenster|window/i)}` : ""}</div>`).join("");
    return `<div class="ov" data-act="close"></div><div class="sheet wide" role="dialog" aria-modal="true">
      <div class="sh"><div><b>Wetter &amp; Warnungen</b><span>Einstellungen · gilt für alle Nutzer</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="seg wxtabs">${[["w", "Warnungen"], ["a", `Aktionen${C.acts.length ? " · " + C.acts.length : ""}`], ["m", "Meldungen"]].map(([k, t]) => `<button class="${tab === k ? "sel" : ""}" data-act="wxstab" data-k="${k}">${t}</button>`).join("")}</div>
      ${tab === "w" ? `<div class="lsec">${ic("alert", 15)}Warnstufen</div>
      <div class="mut sm" style="margin:0 0 6px">Stufen wie beim Deutschen Wetterdienst: 1 Wetterwarnung, 2 markant, 3 Unwetter, 4 extrem. Eine Stufe steigt sofort (Sturm nach zwei Messungen) und sinkt erst nach zehn Minuten unter der Grenze.</div>
      ${WR.map(([k, t, h, ctl]) => `<div class="vrow wxvr"><span>${t}<small class="mut" style="display:block">${h}</small></span>${sw("wxsw", k, W9[k].on, t)}</div>${W9[k].on && ctl ? `<div class="wxlvs">${ctl}</div>` : ""}${k === "frost" && W9.frost.on ? `<div class="vrow wxsub"><span>Glätte<small class="mut" style="display:block">Bis zu dieser Temperatur und bei Nässe (Regen, Schnee, Nebel oder ab 90 % Luftfeuchte).</small></span>${W9.frost.ice ? step("wxstep", "frost", "ice_temp", W9.frost.ice_temp, "°C", 1) : ""}${sw("wxsice", "", W9.frost.ice, "Glätte")}</div>` : ""}${k === "rain" && W9.rain.on ? `<div class="wxsub"><div class="mut sm" style="margin:4px 0">Regenmesser (optional, mm/h)</div>${this._wzSel(rainOpts, C.rainrate, "wxsrain", "", "– Regenmenge aus der Vorhersage –", /rain|regen|niederschlag|precip/i)}</div>` : ""}`).join("")}
      <div class="lsec" style="margin-top:12px">${ic("wave", 15)}Wetterstation (optional)</div>
      <div class="mut sm" style="margin:0 0 6px">Messwerte einer eigenen Wetterstation, z. B. Ecowitt WS90. Sie gelten auch für Modul 10 (Garten).</div>
      <div class="vrow wxsub"><span>Regen-Melder (nass/trocken)<small class="mut" style="display:block">Meldet Regen sofort, noch bevor er messbar ist: Fenster-Erinnerung bei Regenbeginn, Glätte, Bewässerung aussetzen.</small></span></div>
      ${this._wzSel(wetOpts, C.wet || "", "wxswet", "", "– keiner –", /feucht|wet|nass|rain|regen|leaf|piezo/i)}
      <div class="vrow wxsub" style="margin-top:8px"><span>Regenmenge (mm)<small class="mut" style="display:block">Gemessener Regen als Zähler oder Tagessumme. Modul 10 rechnet „Regen der letzten 24 h“ damit statt mit der Regenrate.</small></span></div>
      ${this._wzSel(sumOpts, C.rainsum || "", "wxsrsum", "", "– keiner –", /rain|regen|niederschlag|precip/i)}
      <div class="lsec" style="margin-top:12px">${ic("shield", 15)}Amtliche Warnungen</div>
      <div class="vrow"><span>Vorabinformationen zeigen<small class="mut" style="display:block">Der DWD kündigt Unwetter oft schon Stunden oder einen Tag vorher an. Sie erscheinen als „Vorab“ und werden wie eine Vorwarnung gemeldet.</small></span>${sw("wxsvorab", "", C.official.vorab !== false, "Vorabinformationen")}</div>
      <div class="lsec" style="margin-top:12px">${ic("sliders", 15)}Datenquellen</div>
      ${this._hsLink("wx", "Wetter, Wind, Außentemperatur und amtliche Warnungen")}
      ${this._wxsMapSet(C, sw)}
      <div class="lsec" style="margin-top:12px">${ic("clock", 15)}Vorwarnung</div>
      <div class="vrow"><span>Warnung vorab melden<small class="mut" style="display:block">Aus der Stundenprognose der Wetter-Entität. Gilt für alle eigenen Warnungen, mit der erwarteten Stufe.</small></span>${C.ahead.on ? step("wxsaheadh", "", "", C.ahead.hours, C.ahead.hours === 1 ? "Std." : "Std.", 1) : ""}${sw("wxsahead", "", C.ahead.on, "Vorwarnung")}</div>
` : ""}${tab === "a" ? `<div class="lsec">${ic("blinds", 15)}Aktionen bei einer Warnung</div>
      <div class="mut sm" style="margin:0 0 6px">Das Modul schaltet nur, was du hier auswählst: Rollläden, Markisen, Schalter, Skripte und Szenen. Eine Aktion läuft einmal je Warnung, sobald Stufe, Verzögerung und Bedingung passen – in der Reihenfolge der Liste. Ist der Kontakt beim Aussperrschutz offen, wartet der Rollladen, bis er zu ist.</div>
      ${acts}${C.acts.length < 16 ? this._wzSel(actOpts, "", "wxsadd", "", "+ Aktion hinzufügen", /cover|markise|rollo|rolllad/i) : ""}
      ${this._wxsVorSet(C, step, sw)}
` : ""}${tab === "m" ? `<div class="lsec">${ic("window", 15)}Fenster-Erinnerung</div>
      <div class="vrow"><span>Offene Fenster melden<small class="mut" style="display:block">Nutzt die Fenster-Kontakte deiner Räume aus Modul 1.</small></span>${sw("wxswin", "", C.win.on, "Fenster-Erinnerung")}</div>
      ${C.win.on ? `<div class="vrow"><span>Alle 15 Minuten wiederholen<small class="mut" style="display:block">Bis das Fenster zu ist oder du „Verstanden“ tippst.</small></span>${sw("wxswinrep", "", C.win.repeat !== false, "Wiederholen")}</div>` : ""}
      ${C.win.on ? `<div class="gschips">${["storm", "thunder", "hail", "rain"].map((k) => chip("wxswinw", k, NM[k], C.win.warn.includes(k))).join("")}</div>` : ""}
      ${C.win.on && C.wet ? `<div class="vrow"><span>Wenn es zu regnen beginnt<small class="mut" style="display:block">Der Regen-Melder springt auf „nass“: einmal an offene Fenster erinnern.</small></span>${sw("wxswinwet", "", C.win.wet !== false, "Bei Regenbeginn")}</div>` : ""}
      <div class="lsec" style="margin-top:12px">${ic("bell", 15)}Benachrichtigung</div>
      ${[["start", "Warnung beginnt oder steigt"], ["ahead", "Vorwarnung und Vorabinformation"], ["end", "Warnung endet"], ["stale", "Wetterquelle liefert keine Werte"]].map(([k, t]) => `<div class="vrow"><span>${t}</span>${sw("wxsn", k, C.notify[k], t)}</div>`).join("")}
      ${svc.length ? `<div class="gschips">${svc.map((n) => chip("wxsns", esc(n), esc(n), C.notify.to.includes(n))).join("")}</div>` : `<div class="mut sm">Es wurde kein Benachrichtigungsdienst (notify.*) gefunden. Die Mobile App von Home Assistant legt einen an.</div>`}
      <div class="mut sm" style="margin:2px 0 6px">${C.notify.to.length ? `Gesendet wird an: ${C.notify.to.map(esc).join(", ")}.` : "Es ist noch kein Benachrichtigungsdienst gewählt."}</div>
      <div class="vrow"><span>Knöpfe in der Meldung<small class="mut" style="display:block">„Verstanden“, „Alles schließen“ und „Aktionen 2 Std. aussetzen“ direkt in der Handy-Meldung. Nur mit der Home-Assistant-App (notify.mobile_app_…).</small></span>${sw("wxsn", "buttons", C.notify.buttons !== false, "Knöpfe")}</div>
      <div class="vrow"><span>Kritische Mitteilung ab Stufe 3<small class="mut" style="display:block">Kommt auch bei „Nicht stören“ und lautlos. Am iPhone muss „Kritische Hinweise“ für die Home-Assistant-App erlaubt sein.</small></span>${sw("wxsn", "critical", !!C.notify.critical, "Kritische Mitteilung")}</div>
      ${this._wxsTabSet(C, chip)}` : ""}
      ${this._labFields("wx")}
      <div class="foot2" style="margin-top:12px"><button class="btn2" data-act="wxstest" ${C.notify.to.length ? "" : "disabled"}>${ic("bell", 16)} Test senden</button><button class="btn2 pri" data-act="close">Fertig</button></div></div>`;
  }
  _rbLive() {
    const h = this._hass, sun = h.states["sun.sun"], o = this._out(), el = sun ? Number(sun.attributes.elevation) : NaN, az = sun ? Number(sun.attributes.azimuth) : NaN;
    const dir = isFinite(az) ? ["Nord", "Nordost", "Ost", "Südost", "Süd", "Südwest", "West", "Nordwest"][Math.round(az / 45) % 8] : "";
    const tile = (t, v, sub) => `<div class="luroom"><span class="mut">${t}</span><span class="lv">${v}</span><span class="mut">${sub}</span></div>`;
    return `<div class="card"><h2>${ic("sun", 18)}Sonne &amp; Wetter jetzt</h2><div class="lugrid">
        ${tile("Sonnenhöhe", isFinite(el) ? num(el, 0) + " °" : "–", isFinite(el) ? (el > 0 ? "Sonne über dem Horizont" : "Sonne unter dem Horizont") : "Keine Sonnen-Entität gefunden")}
        ${tile("Richtung", dir || "–", isFinite(az) ? num(az, 0) + " °" : "")}
        ${tile("Draußen", o.t != null ? num(o.t, 1) + " °C" : "–", o.rh != null ? num(o.rh) + " % Luftfeuchte" : "")}</div></div>`;
  }
  _wpLive() {
    const o = this._out(), tile = (t, v, sub) => `<div class="luroom"><span class="mut">${t}</span><span class="lv">${v}</span><span class="mut">${sub}</span></div>`;
    return `<div class="card"><h2>${ic("thermo", 18)}Außenbedingungen</h2><div class="lugrid">
        ${tile("Außentemperatur", o.t != null ? num(o.t, 1) + " °C" : "–", o.t != null && o.t < 7 ? "Abtauen wird wahrscheinlicher" : "Kaum Abtau-Bedarf")}
        ${tile("Luftfeuchte", o.rh != null ? num(o.rh) + " %" : "–", "Draußen")}</div></div>`;
  }
  _luLive() {
    const rooms = this._collect(), adm = this._admin();
    const cards = rooms.map((r) => { const a = this._airData(r); if (!a) return `<div class="luroom off"><b>${esc(r.name)}</b><span class="mut">Kein Luftfeuchte-Sensor</span></div>`;
      const [ml, mc] = MOLD[a.lvl], hc = a.rh >= 70 ? "red" : a.rh >= 60 ? "amber" : "green";
      return `<div class="luroom ${mc}"><b>${esc(r.name)}</b><span class="lv ${hc}">${num(a.rh)} %</span><span class="mut">Taupunkt ${num(a.td, 1)} °C · Schimmel ${ml}</span></div>`; }).join("");
    return `<div class="card"><h2>${ic("drop", 18)}Raumluft-Übersicht</h2>${rooms.length ? `<div class="lugrid">${cards}</div>` : `<div class="mut sm">Noch keine Räume eingerichtet.</div>`}
        <div class="mut sm" style="margin:10px 0 0">Luftfeuchte, Taupunkt und Schimmelrisiko je Raum. Sensoren wählst du in den Raumeinstellungen von Modul 1.</div></div>`;
  }
