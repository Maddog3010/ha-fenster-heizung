  /* ================= Modul 10 · Pflanzplan mit Wasserbedarf und Gewächshaus-Klima (Build 39) ================= */
  _gaPpLoad(force) {
    if (this._gaPpBusy || (this._gaPp && !force)) return;
    const raw = this._g2 || {}, demo = !((raw.garten || {}).elemente || []).length && !!raw.demo;
    this._gaPpBusy = true;
    this._hass.callWS({ type: "fenster_heizung/garten2_pflanzplan", demo })
      .then((r) => { this._gaPp = { ...r, demo }; })
      .catch((e) => { this._gaPp = { err: (e && e.message) || "Nicht verfügbar" }; })
      .finally(() => { this._gaPpBusy = false; this._render(); });
  }
  _gaPflanzplan() {
    if (!this._g2 && !this._g2Busy) this._gaKLoad();
    this._gaPpLoad();
    const P = this._gaPp, D = this._gaD || {}, adm = this._admin();
    if (!P) return `<div class="card"><h2>${ic("drop", 18)}Pflanzplan</h2><div class="mut">Lade …</div></div>`;
    if (P.err) return `<div class="card"><h2>${ic("drop", 18)}Pflanzplan</h2><div class="mut">${esc(P.err)}</div></div>`;
    const de = (v, d = 1) => (+v || 0).toLocaleString("de-DE", { maximumFractionDigits: d });
    const beete = P.beete.map((b) => `<div class="gahyb" style="--c:#2fbf71"><div class="gahyh"><b>${esc(b.name)}</b><span class="mut sm">${b.zone_name ? "Zone " + esc(b.zone_name) : "ohne Zone"}</span></div><div class="gapp"><div class="gappr gapph"><span>Pflanze</span><span>Stück</span><span>je Tag</span><span>Summe</span></div>${b.zeilen.map((r) => `<div class="gappr"><span>${esc(r.name)}${r.sorte ? ` <span class="mut sm">${esc(r.sorte)}</span>` : ""}</span><span>${r.menge}</span><span>${de(r.je_tag, 2)} l</span><span>${de(r.summe)} l</span></div>`).join("")}<div class="gappr gapps"><span>Bedarf pro Tag</span><span></span><span></span><span>${de(b.summe)} l</span></div></div>${this._gaMk(b.zeilen.map((r) => r.pflanze))}${this._gaFfBlock(b, adm)}</div>`).join("");
    const zon = P.zonen.map((z) => {
      const alt = (D.zones || []).find((x) => z.ventil && x.entity === z.ventil);
      const min = z.minuten != null && alt ? Math.min(alt.max_min, Math.max(1, z.minuten)) : z.minuten;
      const txt = z.minuten != null ? `${de(z.liter)} l pro Tag, Laufzeit ${min} min bei ${de(z.lpm)} l/min${alt && z.minuten > alt.max_min ? ` (gekürzt auf die Max-Laufzeit, gebraucht wären ${z.minuten} min)` : ""}.` : `${de(z.liter)} l pro Tag. Für die Laufzeit fehlt der Durchfluss: Lege die Verlegung im Reiter Verlegen an.`;
      const btn = adm && alt && z.minuten != null && !P.demo ? `<button class="btn2 pri" data-act="gaxppuse" data-z="${esc(alt.id)}" data-m="${min}"${alt.plan && alt.plan.min === min ? " disabled" : ""}>${alt.plan && alt.plan.min === min ? "Schon übernommen" : "Als Dauer übernehmen"}</button>` : "";
      return `<div class="gahyr ${z.minuten != null ? "ok" : "wn"}"><i>${z.minuten != null ? "✓" : "!"}</i><span><b>Zone ${esc(z.name)}:</b> ${txt}${alt ? ` Im Zeitplan stehen ${alt.plan ? alt.plan.min : "–"} min.` : ""}</span>${btn}</div>`;
    }).join("");
    return `<div class="card"><h2>${ic("drop", 18)}Pflanzplan und Wasserbedarf</h2><p class="mut sm" style="margin-top:0">Liter je Pflanze sind Sommerwerte aus Abstand und Wasserbedarf der Pflanze (wenig ${de(P.mm[1])} mm, mittel ${de(P.mm[2])} mm, viel ${de(P.mm[3])} mm am Tag). Die Zone übernimmt den Tagesbedarf als Liter und leitet daraus die Laufzeit ab. Wetter und Bodenfeuchte korrigieren wie bisher.${P.demo ? " Gezeigt wird der Beispielgarten." : ""}</p>${zon}</div>
      ${this._gaBedarfKarte(P, D, adm)}
      <div class="card"><h2>${ic("drop", 18)}Je Beet</h2>${adm && !P.demo && P.beete.length ? `<div class="gabtns" style="margin:0 0 8px"><button class="btn2" data-act="gaxffjahr"${this._gaJBusy ? " disabled" : ""}>Jahr ${P.jahr} abschließen</button><span class="mut sm">merkt sich, was dieses Jahr auf jedem Beet steht (Fruchtfolge)</span></div>` : ""}${beete || `<div class="mut">Noch keine Pflanzen. Setze sie im Reiter Anbau oder im Baukasten in die Beete.</div>`}</div>`;
  }
  _gaPpAct(a, b) {
    if (a !== "gaxppuse" || !this._admin()) return;
    const z = ((this._gaD || {}).zones || []).find((x) => x.id === b.dataset.z); if (!z) return;
    this._gaCall("garten_plan", { zid: z.id, plan: { ...(z.plan || {}), min: +b.dataset.m } }, `Dauer ${b.dataset.m} min übernommen`);
  }
  /* Gewächshaus-Klima unter Anlage */
  _gaKlima() {
    const D = this._gaD || {}, adm = this._admin(), st = this._hass.states;
    if (!D.zones) return `<div class="card"><h2>${ic("drop", 18)}Gewächshaus-Klima</h2><div class="mut">Lade …</div></div>`;
    const K = this._gaKlF || (D.klima || []).map((c) => ({ ...c })), de = (v) => (v == null ? "–" : (+v).toLocaleString("de-DE", { maximumFractionDigits: 1 }));
    const nm = (e) => { const x = st[e]; return (x && x.attributes && x.attributes.friendly_name) || e; };
    const pick = (rx, cur, leer) => `<option value="">${leer}</option>` + Object.keys(st).filter((e) => rx.test(e)).sort().concat(cur && !rx.test(cur) ? [cur] : []).map((e) => `<option value="${esc(e)}"${e === cur ? " selected" : ""}>${esc(nm(e))} (${esc(e)})</option>`).join("");
    const live = (D.klima || []);
    const cards = K.map((c, i) => {
      const L = live.find((x) => x.id === c.id) || {};
      const sel = (k, rx, leer, lab) => `<label>${lab}<select data-f="gaxwk" data-i="${i}" data-k="${k}"${adm ? "" : " disabled"}>${pick(rx, c[k], leer)}</select></label>`;
      const num = (k, lab, mn, mx, stp) => `<label>${lab}<input data-f="gaxwk" data-i="${i}" data-k="${k}" type="number" min="${mn}" max="${mx}" step="${stp}" value="${esc(String(c[k]))}"${adm ? "" : " disabled"}></label>`;
      const stat = c.on ? `<div class="gaklv"><span><b>${de(L.t)} °C</b><span class="mut sm">Temperatur</span></span><span><b>${de(L.h)} %</b><span class="mut sm">Feuchte</span></span><span><b>${L.luefter_on == null ? "–" : L.luefter_on ? "an" : "aus"}</b><span class="mut sm">Lüfter</span></span><span><b>${L.nebel_on == null ? "–" : L.nebel_on ? "läuft" : "aus"}</b><span class="mut sm">Nebel</span></span><span><b>${L.schatten_state == null ? "–" : L.schatten_state === "closed" ? "zu" : L.schatten_state === "open" ? "auf" : esc(L.schatten_state)}</b><span class="mut sm">Schatten</span></span></div>` : `<div class="mut sm">Aus. Nichts wird geschaltet.</div>`;
      return `<div class="gahyb" style="--c:${c.on ? "#2fbf71" : "#b9c1c9"}"><div class="gahyh"><b>${esc(c.name)}</b></div>${stat}<div class="gazform gahyset">
        <label>Name<input data-f="gaxwk" data-i="${i}" data-k="name" type="text" maxlength="40" value="${esc(c.name)}"${adm ? "" : " disabled"}></label>
        ${sel("temp", /^(sensor|input_number)\./, "Temperatur-Sensor wählen …", "Temperatur")}${sel("feuchte", /^(sensor|input_number)\./, "ohne Feuchte", "Luftfeuchte")}
        ${sel("luefter", /^(switch|fan|input_boolean)\./, "ohne Lüfter", "Lüfter")}${sel("nebel", /^(switch|valve|input_boolean)\./, "ohne Nebel", "Nebelventil")}${sel("schatten", /^cover\./, "ohne Beschattung", "Beschattung")}
        ${num("luefter_an", "Lüfter an ab (°C)", 10, 45, 0.5)}${num("luefter_aus", "Lüfter aus unter (°C)", 5, 44, 0.5)}
        ${num("nebel_ab", "Nebel ab (°C)", 15, 45, 0.5)}${num("nebel_min", "Nebel je Stoß (min)", 1, 15, 1)}${num("nebel_pause", "Pause danach (min)", 10, 240, 5)}${num("feuchte_max", "Kein Nebel ab Feuchte (%)", 40, 100, 1)}
        ${num("schatten_zu", "Schatten zu ab (°C)", 15, 50, 0.5)}${num("schatten_auf", "Schatten auf unter (°C)", 10, 49, 0.5)}
        <label class="gachk"><input data-f="gaxwk" data-i="${i}" data-k="on" type="checkbox"${c.on ? " checked" : ""}${adm ? "" : " disabled"}> Klima-Steuerung an</label>
        ${adm ? `<div class="gabtns"><button class="btn2" data-act="gaxwkdel" data-i="${i}">Entfernen</button></div>` : ""}</div></div>`;
    }).join("");
    return `<div class="card"><h2>${ic("drop", 18)}Gewächshaus-Klima</h2><p class="mut sm" style="margin-top:0">Lüftung, Sprühnebel und Beschattung nach Temperatur und Luftfeuchte. Nebel läuft in kurzen Stößen mit Pause danach, nie bei Wassermelder, Pause oder Winterpause und nie ohne Messwert. Beim Neustart und beim Not-Aus geht er zu.</p>${cards || `<div class="mut">Noch kein Gewächshaus eingerichtet.</div>`}
      ${adm ? `<div class="gabtns">${K.length < 3 ? `<button class="btn2" data-act="gaxwkadd">+ Gewächshaus</button>` : ""}<button class="btn2 pri" data-act="gaxwksave"${this._gaKlF ? "" : " disabled"}>Speichern</button>${this._gaKlF ? `<button class="btn2" data-act="gaxwkreset">Verwerfen</button>` : ""}</div>` : ""}</div>`;
  }
  _gaKlAct(a, b) {
    if (!this._admin()) return;
    const D = this._gaD || {}, K = this._gaKlF || (D.klima || []).map((c) => { const { t, h, luefter_on, nebel_on, schatten_state, nebel_frei, ...rest } = c; return rest; });
    if (a === "gaxwkreset") { this._gaKlF = null; this._render(); return; }
    if (a === "gaxwkadd") { this._gaKlF = K.concat([{ id: "k" + Date.now().toString(36).slice(-6), on: false, name: "Gewächshaus", temp: "", feuchte: "", luefter: "", nebel: "", schatten: "", luefter_an: 26, luefter_aus: 24, nebel_ab: 30, nebel_min: 4, nebel_pause: 30, feuchte_max: 85, schatten_zu: 32, schatten_auf: 28 }]); this._render(); return; }
    if (a === "gaxwkdel") { this._gaKlF = K.filter((_, i) => i !== +b.dataset.i); this._render(); return; }
    if (a === "gaxwksave" && this._gaKlF) { const k = this._gaKlF.map((c) => { const { t, h, luefter_on, nebel_on, schatten_state, nebel_frei, ...rest } = c; return rest; }); this._gaKlF = null; this._gaCall("garten_opts", { klima: k }, "Gewächshaus-Klima gespeichert"); }
  }
  _gaKlChange(t) {
    if (t.dataset.f !== "gaxwk") return false;
    const D = this._gaD || {}, K = this._gaKlF || (D.klima || []).map((c) => { const { t: _t, h, luefter_on, nebel_on, schatten_state, nebel_frei, ...rest } = c; return rest; });
    const i = +t.dataset.i, k = t.dataset.k; if (!K[i]) return true;
    K[i] = { ...K[i], [k]: k === "on" ? !!t.checked : ["temp", "feuchte", "luefter", "nebel", "schatten", "name"].includes(k) ? t.value : +t.value };
    this._gaKlF = K.slice(); this._render();
    return true;
  }
