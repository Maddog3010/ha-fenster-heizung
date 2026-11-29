  /* ================= Modul 0 · Teil C: Verbindungen zu Rollläden (C5), Lüftung (C8), Wartung (C10) und Kameras (C12) =================
     Alle frei für alle. Daten kommen direkt aus Home Assistant und Modul 15, ohne dass die anderen Module fertig sein müssen:
     C5  Fenster mit Rollladen bekommen einen Rollladen (cover) und zeigen seinen Stand im Plan; im Fenster-Blatt steht die Himmelsrichtung.
     C8  Ebene „Luft“: CO₂ und Luftfeuchte je Raum aus den Sensoren des Bereichs (Keller-Feuchte, Lüften nötig).
     C10 Haustechnik und Gegenstände verbinden sich mit einer Wartungsaufgabe aus Modul 15; fällige Aufgaben erscheinen als Plakette.
     C12 Eine Kamera bekommt einen Bewegungsmelder; bei Bewegung leuchtet ihr Erfassungskegel auf. */
  _grVbBtn(html) {
    const ly = this._grLy(), b = (k, c, t, on) => `<button class="${on ? "on" : ""}" data-act="grxly" data-k="${k}" aria-pressed="${!!on}"><i style="background:${c}"></i>${t}</button>`;
    return String(html).replace(/^(<div class="grl[^"]*">)/, `$1${b("ro", "#fbbf24", "Rollläden", !!ly.ro)}${b("lu", "#38bdf8", "Luft", !!ly.lu)}${b("wt", "#f87171", "Wartung", ly.wt !== false)}`);
  }
  _grCompass(deg) { return deg == null ? "" : ["Nord", "Nordost", "Ost", "Südost", "Süd", "Südwest", "West", "Nordwest"][Math.round(deg / 45) % 8]; }
  /* CO₂ (ppm) und Luftfeuchte (%) eines Plan-Raums aus den Sensoren seines Bereichs */
  _grAir(r) {
    const a = this._grArea(r); if (!a || !a.id) return null; const st = (this._hass || {}).states || {}, c = [], hu = [];
    Object.keys(st).forEach((e) => { if (!e.startsWith("sensor.") || this._grEntArea(e) !== a.id) return; const dc = (st[e].attributes || {}).device_class, v = Number(st[e].state); if (!Number.isFinite(v)) return; if (dc === "carbon_dioxide") c.push(v); else if (dc === "humidity") hu.push(v); });
    if (!c.length && !hu.length) return null;
    const av = (L) => (L.length ? L.reduce((t, x) => t + x, 0) / L.length : null); return { co2: av(c), hum: av(hu) };
  }
  _grAirCol(A, keller) {
    if (A.co2 != null) return A.co2 < 800 ? "#22c55e" : A.co2 < 1200 ? "#f59e0b" : "#ef4444";
    const h = A.hum; return keller ? (h < 60 ? "#22c55e" : h < 70 ? "#f59e0b" : "#ef4444") : (h >= 40 && h <= 60 ? "#22c55e" : h > 70 || h < 30 ? "#ef4444" : "#f59e0b");
  }
  _grVbDraw(sr) {
    if (!sr) return; const P = this._grPlan(); if (!P || P.error) return; const ly = this._grLy(), st = (this._hass || {}).states || {};
    if (ly.wt !== false && !this._wtD && !this._wtBusy && this._wtLoad) { this._wtLoad(); if (!this._grWtT) this._grWtT = setTimeout(() => { this._grWtT = 0; this._render(); }, 1800); }
    const tasks = (((this._wtD || {}).d || {}).tasks) || [];
    sr.querySelectorAll("svg.grzsvg").forEach((svg) => {
      if (svg.querySelector(".grvb")) return; const fl = svg.dataset.fl; if (!fl) return; let g = "";
      const flr = (P.floors || []).find((f) => f.id === fl) || {};
      if (ly.lu) (P.items || []).filter((r) => r.t === "r" && r.fl === fl && !r.ds).forEach((r) => {
        const A = this._grAir(r); if (!A) return; const c = this._grAirCol(A, flr.k === "keller"), bx = Array.isArray(r.pts) && r.pts.length >= 3 ? `<path d="M${r.pts.map((q) => q.join(" ")).join("L")}Z"` : `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"`;
        const tx = [A.co2 != null ? `CO₂ ${Math.round(A.co2)} ppm` : "", A.hum != null ? `${Math.round(A.hum)} %` : ""].filter(Boolean).join(" · "), cx = r.x + r.w / 2, cy = r.y + r.h / 2 + 30, w = tx.length * 6 + 14;
        g += `${bx} fill="${c}" fill-opacity=".22" stroke="${c}" stroke-opacity=".5" stroke-width="1.5"/><rect x="${cx - w / 2}" y="${cy - 9}" width="${w}" height="17" rx="8" fill="#0b1220" stroke="${c}"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="10" font-weight="700" fill="${c}">${esc(tx)}</text>`;
      });
      if (ly.ro) (P.items || []).filter((i) => i.t === "f" && i.fl === fl && i.rc && st[i.rc]).forEach((i) => {
        const s = st[i.rc], pos = (s.attributes || {}).current_position, closed = pos != null ? 100 - Number(pos) : s.state === "closed" ? 100 : s.state === "open" ? 0 : 50, len = i.w || 40, cx = i.x + len / 2, cy = i.y + (i.h || 6) / 2, c = closed >= 90 ? "#f59e0b" : closed <= 10 ? "#22c55e" : "#fbbf24";
        g += `<g transform="rotate(${i.r || 0} ${cx} ${cy})"><rect x="${i.x - 2}" y="${cy - 5}" width="${len + 4}" height="10" rx="3" fill="#0b1220" stroke="${c}" stroke-opacity=".7"/><rect x="${i.x}" y="${cy - 3}" width="${Math.max(0, (len * closed) / 100)}" height="6" rx="2" fill="${c}"/></g><text x="${cx}" y="${cy - 9}" text-anchor="middle" font-size="9" font-weight="700" fill="${c}" stroke="#0b1220" stroke-width="2" paint-order="stroke">${Math.round(closed)} % zu</text>`;
      });
      if (ly.wt !== false) (P.items || []).filter((i) => i.fl === fl && i.wt).forEach((i) => {
        const t = tasks.find((x) => x.id === i.wt); if (!t || !["soon", "due", "over"].includes(t.st)) return; const c = t.st === "soon" ? "#f59e0b" : "#ef4444", x = i.x + (i.w || 20), y = i.y;
        g += `<g><title>${esc(t.name)} · ${t.st === "over" ? "überfällig" : t.st === "due" ? "fällig" : "bald fällig"}${t.days != null ? ` (${t.days} Tage)` : ""}</title><circle cx="${x}" cy="${y}" r="10" fill="${c}" stroke="#0b1220" stroke-width="2"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#0b1220">!</text></g>`;
      });
      (P.items || []).filter((i) => i.t === "h" && i.fl === fl && i.hk === "kamera" && i.mv && st[i.mv] && st[i.mv].state === "on").forEach((i) => {
        const R = (i.rg || 8) * (P.scale > 0 ? P.scale : 40), fov = i.fov || 90, a0 = (((i.r || 0) - 90 - fov / 2) * Math.PI) / 180, a1 = (((i.r || 0) - 90 + fov / 2) * Math.PI) / 180, cx = i.x + (i.w || 12) / 2, cy = i.y + (i.h || 12) / 2;
        g += `<path d="M${cx} ${cy}L${cx + R * Math.cos(a0)} ${cy + R * Math.sin(a0)}A${R} ${R} 0 0 1 ${cx + R * Math.cos(a1)} ${cy + R * Math.sin(a1)}Z" fill="#f59e0b" fill-opacity=".28" stroke="#f59e0b" stroke-width="1.5"><title>Bewegung erkannt</title></path>`;
      });
      if (g) svg.insertAdjacentHTML("beforeend", `<g class="grvb" pointer-events="none">${g}</g>`);
    });
  }
  /* Blatt-Zusätze: Himmelsrichtung und Rollladen (Fenster), Wartungsaufgabe (Haustechnik, Gegenstände), Bewegungsmelder (Kamera) */
  _grVbProps(sel) {
    if (!sel || !this._hass) return ""; const st = this._hass.states || {}, ed = this._sfEd, P = ed && ed.plan, sel1 = (f, cur, list, none) => `<select class="osel" data-f="${f}"><option value="">${none}</option>${list.map(([v, t]) => `<option value="${esc(v)}" ${v === cur ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
    const nm = (e) => (st[e].attributes || {}).friendly_name || e;
    if (sel.t === "f" && P) {
      const deg = this._grWinDeg(sel, P), dir = deg == null ? "" : `<div class="grwall ok">${ic("info", 14)}<span>Blickrichtung <b>${this._grCompass(deg)}</b> (${Math.round(deg)}°)</span></div>`;
      const ro = this._grWinRo && this._grWinRo(sel) ? `<div class="sffld"><label>Rollladen verbinden (cover)</label>${sel1("grxrc", sel.rc || "", Object.keys(st).filter((e) => e.startsWith("cover.")).sort().map((e) => [e, nm(e)]), "Keiner")}<div class="mut sm">Ebene „Rollläden“ zeigt den Stand im Plan.</div></div>` : "";
      return dir + ro;
    }
    const sgn = sel.sg && P ? P.items.filter((i) => i.sg === sel.sg).length : 0;
    const setBox = sgn > 1 ? `<div class="grwall ok">${ic("info", 14)}<span>Teil eines Sets (${sgn} Teile) – wandert gemeinsam</span><button class="btn2" data-act="grxsgx" style="margin-left:auto">Set lösen</button></div>` : "";
    if ((sel.t === "h" || sel.t === "o") && P) {
      if (!this._wtD && this._wtLoad) this._wtLoad(); const T = (((this._wtD || {}).d || {}).tasks) || [];
      const wt = `<div class="sffld"><label>Wartungsaufgabe (Modul 15)</label>${T.length || sel.wt ? sel1("grxwt", sel.wt || "", T.map((t) => [t.id, t.name]), "Keine") : `<div class="mut sm">Noch keine Aufgabe in Modul 15 angelegt.</div>`}<div class="mut sm">Wird sie fällig, erscheint eine rote Plakette am Gegenstand.</div></div>`;
      const mv = sel.t === "h" && sel.hk === "kamera" ? `<div class="sffld"><label>Bewegungsmelder der Kamera</label>${sel1("grxmv", sel.mv || "", Object.keys(st).filter((e) => e.startsWith("binary_sensor.") && ["motion", "occupancy", "presence"].includes((st[e].attributes || {}).device_class)).sort().map((e) => [e, nm(e)]), "Keiner")}<div class="mut sm">Bei Bewegung leuchtet der Erfassungskegel auf.</div></div>` : "";
      return setBox + wt + mv;
    }
    return "";
  }
  _grVbAct(a) {
    if (a !== "grxsgx") return false; const ed = this._sfEd, cur = ed && ed.plan.items.find((x) => x.id === ed.sel); if (!cur || !cur.sg) return true;
    this._sfSnap(); const g = cur.sg; ed.plan.items.forEach((i) => { if (i.sg === g) delete i.sg; }); this._toast("Set gelöst – die Teile lassen sich einzeln verschieben"); this._render(); return true;
  }
  _grVbChange(t) {
    const f = t.dataset.f; if (!["grxrc", "grxwt", "grxmv"].includes(f)) return false;
    const ed = this._sfEd, cur = ed && ed.plan.items.find((x) => x.id === ed.sel); if (!cur) return true; this._sfSnap();
    const k = { grxrc: "rc", grxwt: "wt", grxmv: "mv" }[f]; if (t.value) cur[k] = t.value; else delete cur[k]; this._render(); return true;
  }
