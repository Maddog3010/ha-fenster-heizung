  /* ================= Modul 10 · Druckverlust-Rechner und Fehlersuche (Build 37) ================= */
  _gaHyLoad(force) {
    if (this._gaHyBusy || (this._gaHy && !force)) return;
    const raw = this._g2 || {}, demo = !((raw.garten || {}).elemente || []).length && !!raw.demo;
    this._gaHyBusy = true;
    this._hass.callWS({ type: "fenster_heizung/garten2_hydraulik", demo })
      .then((r) => { this._gaHy = { ...r, demo }; })
      .catch((e) => { this._gaHy = { err: (e && e.message) || "Nicht verfügbar" }; })
      .finally(() => { this._gaHyBusy = false; this._render(); });
  }
  _gaHyChart(prof, pmin, p0) {
    const w = 460, h = 150, pl = 34, pr = 10, pt = 10, pb = 22, ymax = Math.max(1, Math.ceil(Math.max(p0, ...prof) + 0.2));
    const X = (i) => pl + (w - pl - pr) * i / (prof.length - 1), Y = (v) => pt + (h - pt - pb) * (1 - Math.max(0, v) / ymax);
    let o = `<svg viewBox="0 0 ${w} ${h}" class="gahyc" role="img" aria-label="Druck entlang der Reihe"><rect width="${w}" height="${h}" rx="10" fill="#f6f4ef"/>`;
    for (let g = 0; g <= ymax; g++) o += `<line x1="${pl}" y1="${Y(g)}" x2="${w - pr}" y2="${Y(g)}" stroke="#e3ded0"/><text x="${pl - 6}" y="${Y(g) + 3}" text-anchor="end" font-size="9" fill="#8a8574">${g}</text>`;
    o += `<line x1="${pl}" y1="${Y(pmin)}" x2="${w - pr}" y2="${Y(pmin)}" stroke="#e0483a" stroke-width="1.6" stroke-dasharray="5 4"/><text x="${w - pr - 4}" y="${Y(pmin) - 4}" text-anchor="end" font-size="9" font-weight="700" fill="#e0483a">Mindestdruck ${String(pmin).replace(".", ",")} bar</text>`;
    const d = prof.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(" ");
    o += `<path d="${d} L${X(prof.length - 1)} ${Y(0)} L${X(0)} ${Y(0)}Z" fill="#2f7bd4" opacity=".15"/><path d="${d}" fill="none" stroke="#2f7bd4" stroke-width="2.4" stroke-linejoin="round"/>`;
    return o + `<text x="${pl}" y="${h - 7}" font-size="9" fill="#8a8574">Anfang der Reihe</text><text x="${w - pr}" y="${h - 7}" text-anchor="end" font-size="9" fill="#8a8574">Ende</text></svg>`;
  }
  _gaDruck() {
    if (!this._g2 && !this._g2Busy) this._gaKLoad();
    this._gaHyLoad();
    const H = this._gaHy;
    if (!H) return `<div class="card"><h2>${ic("drop", 18)}Druck</h2><div class="mut">Lade …</div></div>`;
    if (H.err) return `<div class="card"><h2>${ic("drop", 18)}Druck</h2><div class="mut">${esc(H.err)}</div></div>`;
    const de = (v, d = 1) => (+v || 0).toLocaleString("de-DE", { maximumFractionDigits: d }), adm = this._admin() && !H.demo, F = this._gaHyF || {};
    const set = adm ? `<div class="gazform gahyset"><label>Vordruck am Ventil (bar)<input data-f="gaxhy" data-k="druck" type="number" min="0.5" max="10" step="0.1" value="${esc(String(F.druck != null ? F.druck : H.druck))}"></label><label>Mindestdruck am letzten Tropfer (bar)<input data-f="gaxhy" data-k="min" type="number" min="0.3" max="4" step="0.1" value="${esc(String(F.min != null ? F.min : H.min))}"></label><div class="gabtns"><button class="btn2 pri" data-act="gaxhysave"${this._gaHyF ? "" : " disabled"}>Speichern</button></div></div>` : `<div class="mut sm">Vordruck ${de(H.druck)} bar, Mindestdruck ${de(H.min)} bar.</div>`;
    const beete = H.beete.map((b) => `<div class="gahyb" style="--c:${b.ok ? "#2fbf71" : "#e0483a"}"><div class="gahyh"><b>${esc(b.name)}</b><span class="mut sm">${b.zone ? "Zone " + esc(b.zone) + " · " : ""}${b.reihen} Reihe${b.reihen === 1 ? "" : "n"} à ${de(b.reihe_m)} m · ${b.tropfer} Tropfer je Reihe · ${de(b.lpm)} l/min</span></div>${this._gaHyChart(b.profil, H.min, H.druck)}<div class="gahyr ${b.ok ? "ok" : "wn"}"><i>${b.ok ? "✓" : "!"}</i><span>${esc(b.text)}${b.start >= H.min ? ` Am Anfang ${de(b.start)} bar, höchstens ${de(b.max_m)} m je Reihe.` : ""}</span></div></div>`).join("");
    const MAT = { pe32: "PE 32", pe25: "PE 25", tropf16: "Tropfrohr 16", schlauch: "Schlauch" };
    const lt = H.leitungen.map((l) => `<div class="gasl" style="${l.warn ? "border-color:#e0a82e" : ""}"><span class="gasln"><b>${esc({ haupt: "Hauptleitung", zone: "Zonenleitung", abzweig: "Abzweig" }[l.art] || l.art)} · ${l.zone === "alle" ? "alle Zonen" : "Zone " + esc(l.zone)}</b><span class="mut sm">${de(l.laenge)} m ${esc(MAT[l.material] || l.material)} · ${de(l.lpm)} l/min · ${de(l.v, 2)} m/s</span>${l.warn ? `<span class="sm" style="color:#b7791f">${esc(l.warn)}</span>` : ""}</span><span class="gaslm">−${de(l.verlust, 2)} bar</span><b class="gasls">${de(l.ende, 2)} bar</b></div>`).join("");
    return `<div class="card"><h2>${ic("drop", 18)}Druckverlust</h2><p class="mut sm" style="margin-top:0">Abschätzung nach Hazen-Williams für PE-Rohr. Der Rechner nimmt Rohr, Länge und Tropfer aus Leitungen und Verlegung. Ein Höhenunterschied ist nicht eingerechnet.${H.demo ? " Gezeigt wird der Beispielgarten." : ""}</p>${set}</div>
      <div class="card"><h2>${ic("drop", 18)}Druck entlang der Tropfreihen</h2>${beete || `<div class="mut">Noch keine Verlegung. Lege sie im Reiter Verlegen an.</div>`}</div>
      <div class="card"><h2>${ic("drop", 18)}Leitungen</h2>${lt || `<div class="mut">Noch keine Leitungen.</div>`}</div>`;
  }
  _gaFehler() {
    if (!this._g2 && !this._g2Busy) this._gaKLoad();
    this._gaHyLoad();
    const D = this._gaD, H = this._gaHy || {}, zs = D ? D.zones || [] : [], adm = this._admin();
    if (!D) return `<div class="card"><h2>${ic("info", 18)}Fehlersuche</h2><div class="mut">Lade …</div></div>`;
    if (!zs.length) return `<div class="card"><h2>${ic("info", 18)}Fehlersuche</h2><div class="mut">Lege zuerst unter Anlage › Zonen eine Zone an.</div></div>`;
    const de = (v, d = 1) => (+v || 0).toLocaleString("de-DE", { maximumFractionDigits: d });
    const cards = zs.map((z) => {
      const s2 = (H.soll || []).find((x) => x.ventil && x.ventil === z.entity), soll = s2 && s2.lpm > 0 ? s2.lpm : (z.lpm || 0);
      const runs = (D.log || []).filter((e) => e.zone === z.id && e.min > 0 && e.l > 0).slice(0, 7).reverse().map((e) => ({ t: e.t, v: e.l / e.min }));
      const est = !z.src || z.src === "est";
      let bars = "", adv = "", cls = "ok";
      if (runs.length && soll > 0) {
        const mx = Math.max(soll * 1.3, ...runs.map((r) => r.v)), W = 400, Hh = 110, bw = Math.min(40, (W - 30) / runs.length - 12);
        bars = `<svg viewBox="0 0 ${W} ${Hh}" class="gahyc" role="img" aria-label="Durchfluss der letzten Läufe"><rect width="${W}" height="${Hh}" rx="10" fill="#f6f4ef"/><line x1="10" x2="${W - 10}" y1="${90 - 70 * soll / mx}" y2="${90 - 70 * soll / mx}" stroke="#17212c" stroke-dasharray="4 3"/><text x="${W - 12}" y="${86 - 70 * soll / mx}" text-anchor="end" font-size="9" font-weight="700">Soll ${de(soll)}</text>` + runs.map((r, i) => { const p = r.v / soll, c = p >= 0.9 && p <= 1.25 ? "#2fbf71" : p >= 0.8 ? "#e0a82e" : "#e0483a", x = 20 + i * (bw + 12), hh = 70 * r.v / mx; return `<rect x="${x}" y="${90 - hh}" width="${bw}" height="${hh}" rx="4" fill="${c}"/><text x="${x + bw / 2}" y="${86 - hh}" text-anchor="middle" font-size="9" font-weight="700">${de(r.v)}</text><text x="${x + bw / 2}" y="104" text-anchor="middle" font-size="8.5" fill="#8a8574">${new Date(r.t * 1000).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}</text>`; }).join("") + "</svg>";
        const last = runs[runs.length - 1].v, p = last / soll, prev = runs.length > 2 ? runs.slice(0, -1).map((r) => r.v).sort((a, b) => a - b)[Math.floor((runs.length - 1) / 2)] : soll;
        if (p < 0.8 || last < prev * 0.85) { cls = "wn"; adv = `<b>Durchfluss sinkt: zuletzt ${de(last)} l/min, ${Math.round(p * 100)} % vom Soll.</b> Wahrscheinlich ist der Filter verschmutzt oder ein Tropfer verstopft. Reinige den Filter und starte einen Testlauf.`; }
        else if (p > 1.25) { cls = "wn"; adv = `<b>Mehr Wasser als geplant: ${de(last)} l/min, ${Math.round(p * 100)} % vom Soll.</b> Prüfe auf ein Leck, einen abgerutschten Schlauch oder einen offenen Regner.`; }
        else adv = `Zuletzt ${de(last)} l/min, ${Math.round(p * 100)} % vom Soll. Alles im Rahmen.`;
      } else if (!soll) adv = "Kein Soll-Wert: Lege die Verlegung oder die Regner dieser Zone im Garten an, oder trage den Durchfluss bei der Zone ein.";
      else adv = "Noch keine gemessenen Läufe.";
      const hint = est ? `<div class="mut sm">Diese Zone hat keinen Zähler und keinen Durchfluss-Sensor. Die Liter sind dann geschätzt und zeigen keine echte Verstopfung. Für die Fehlersuche bei der Zone einen Sensor wählen.</div>` : "";
      return `<div class="gahyb" style="--c:${cls === "ok" ? "#2fbf71" : "#e0a82e"}"><div class="gahyh"><b>${esc(z.name)}</b><span class="mut sm">Soll ${soll ? de(soll) + " l/min" : "unbekannt"}${s2 && s2.lpm > 0 ? " (aus dem Garten)" : z.lpm ? " (bei der Zone eingetragen)" : ""}</span></div>${bars}<div class="gahyr ${cls}"><i>${cls === "ok" ? "✓" : "!"}</i><span>${adv}</span></div>${hint}${adm ? `<div class="gabtns"><button class="btn2" data-act="gaxanfilter">Filter gereinigt</button><button class="btn2" data-act="gaxtest" data-z="${esc(z.id)}">Testlauf</button></div>` : ""}</div>`;
    }).join("");
    return `<div class="card"><h2>${ic("info", 18)}Fehlersuche</h2><p class="mut sm" style="margin-top:0">Vergleicht den gemessenen Durchfluss der letzten sieben Läufe mit dem Soll aus der Planung. Ein Abfall deutet auf Verstopfung, ein Anstieg auf ein Leck.</p>${cards}</div>`;
  }
  _gaHyAct(a) {
    if (a !== "gaxhysave" || !this._admin() || !this._gaHyF || !this._g2 || !this._g2.garten) return;
    const d = JSON.parse(JSON.stringify(this._g2.garten)), H = this._gaHy || {};
    d.garten.hydraulik = { druck: this._gaHyF.druck != null ? this._gaHyF.druck : H.druck, min: this._gaHyF.min != null ? this._gaHyF.min : H.min };
    this._hass.callWS({ type: "fenster_heizung/garten2_set", garten: d })
      .then((r) => { this._g2 = { ...(this._g2 || {}), garten: r.garten }; this._gaHyF = null; this._toast("Druck gespeichert"); this._gaHyLoad(true); })
      .catch((e) => this._toast((e && e.message) || "Speichern fehlgeschlagen"));
  }
  _gaHyChange(t) {
    if (t.dataset.f !== "gaxhy") return false;
    this._gaHyF = { ...(this._gaHyF || {}), [t.dataset.k]: +t.value };
    this._render();
    return true;
  }
