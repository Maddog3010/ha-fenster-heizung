  /* C4 Gerätestrom im Plan (v0.18): Waschmaschine, Trockner, Spülmaschine … lassen sich mit einem Gerät aus Modul 4 verbinden (Feld gd).
     Ebene „Geräte“: am Gerät steht „läuft · Watt“ oder „fertig · Uhrzeit“, in der Raumecke der Verbrauch des Tages. */
  _grGdBtn(html) {
    const on = !!this._grLy().gd;
    return String(html).replace(/^(<div class="grl[^"]*">)/, `$1<button class="${on ? "on" : ""}" data-act="grxly" data-k="gd" aria-pressed="${on}"><i style="background:#22d3ee"></i>Geräte</button>`);
  }
  _grGdDevs() { if (this._gsLoad) this._gsLoad(); if (!this._gsD && !this._grGdRq) { this._grGdRq = 1; setTimeout(() => { this._grGdRq = 0; if (this._grLy().gd || (this._sfEd && this._sfEd.sel)) this._render(); }, 1500); } const D = this._gsD; return D && Array.isArray(D.devices) ? D.devices : []; }
  _grGdBox(sel) {
    if (!sel || sel.t !== "o") return "";
    const L = this._grGdDevs(); if (!L.length) return "";
    return `<div class="sffld" style="margin:6px 0"><label>Gerät aus Gerätestrom</label><div class="grseg"><button class="${sel.gd ? "" : "on"}" data-act="grxgd" data-v="">Keins</button>${L.map((d) => `<button class="${sel.gd === d.id ? "on" : ""}" data-act="grxgd" data-v="${esc(d.id)}">${esc(d.name)}</button>`).join("")}</div></div>`;
  }
  _grGdAct(v) { const ed = this._sfEd, cur = ed && ed.plan.items.find((x) => x.id === ed.sel); if (!cur) return true; this._sfSnap(); if (v) cur.gd = v; else delete cur.gd; this._render(); return true; }
  /* C11 Saugroboter: in welchem Raum der Roboter gerade ist – aus einem Attribut (current_room, room …) oder dem Begleit-Sensor „…_current_room“, verglichen mit den Raumnamen im Plan.
     Rückgabe: [{ room: Raum-Eintrag des Plans, name, state }] für laufende Roboter */
  _grRobots(P) {
    const st = (this._hass && this._hass.states) || {}, norm = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9äöüß]/g, ""), rooms = (P.items || []).filter((r) => r.t === "r" && !r.ds && String(r.n || "").trim()), out = [];
    Object.keys(st).filter((e) => e.startsWith("vacuum.")).forEach((e) => {
      const s = st[e], run = ["cleaning", "returning", "paused", "error"].includes(s.state); if (!run) return;
      const A = s.attributes || {}, base = e.slice(7), cand = [A.current_room, A.room, A.room_name, A.current_segment_name, A.segment_name, (st["sensor." + base + "_current_room"] || {}).state, (st["sensor." + base + "_room"] || {}).state].filter((v) => v && !["unknown", "unavailable", "none"].includes(String(v).toLowerCase()));
      const hit = cand.map((c) => rooms.find((r) => norm(r.n) === norm(c) || (norm(c).length > 3 && (norm(r.n).includes(norm(c)) || norm(c).includes(norm(r.n)))))).find(Boolean);
      if (hit) out.push({ room: hit, name: A.friendly_name || base, state: s.state });
    });
    return out;
  }
  _grGdDraw(sr) {
    if (!sr || !this._grLy().gd) return; const P = this._grPlan(); if (!P || P.error) return;
    const D = this._grGdDevs(), by = Object.fromEntries(D.map((d) => [d.id, d])), now = Date.now() / 1000, hm = (t) => new Date(t * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const kw = (v) => String(v.toFixed(v < 10 ? 2 : 1)).replace(".", ",");
    sr.querySelectorAll("svg.grzsvg").forEach((svg) => {
      if (svg.querySelector(".grgd")) return; const fl = svg.dataset.fl; let g = ""; const sum = {};
      (P.items || []).filter((i) => i.t === "o" && i.fl === fl && i.gd && by[i.gd]).forEach((i) => {
        const d = by[i.gd], cx = i.x + (i.w || 0) / 2, cy = i.y + (i.h || 0) / 2, w = (d.w || []).reduce((t, q) => t + q, 0), ts = d.last && d.last.ts;
        const txt = d.running ? `läuft · ${Math.round(w)} W` : ts && now - ts < 10800 ? `fertig · ${hm(ts)}` : "";
        if (txt) { const c = d.running ? "#22c55e" : "#f59e0b", wd = txt.length * 6.4 + 14; g += `<rect x="${cx - wd / 2}" y="${cy - 9}" width="${wd}" height="18" rx="9" fill="#0b1220" fill-opacity=".9" stroke="${c}" stroke-width="1.6"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${c}">${esc(txt)}</text>`; }
        const r = (P.items || []).find((q) => q.t === "r" && q.fl === fl && !q.ds && this._grInRoom(q, cx, cy)); if (r) sum[r.id] = (sum[r.id] || 0) + ((d.day && d.day.kwh) || 0);
      });
      this._grRobots(P).filter((b) => b.room.fl === fl).forEach((b) => {
        const r = b.room, pts = Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : [[r.x, r.y], [r.x + r.w, r.y + r.h]], cx = pts.reduce((t, q) => t + q[0], 0) / pts.length, cy = pts.reduce((t, q) => t + q[1], 0) / pts.length + 26, tx = { cleaning: "saugt", returning: "fährt zurück", paused: "Pause", error: "Störung" }[b.state] || b.state, nm = b.name.length > 12 ? b.name.slice(0, 11) + "…" : b.name, wd = (tx.length + nm.length + 3) * 6.4 + 24, c = b.state === "error" ? "#ef4444" : "#22d3ee";
        g += `<rect x="${cx - wd / 2}" y="${cy - 10}" width="${wd}" height="20" rx="10" fill="#0b1220" fill-opacity=".92" stroke="${c}" stroke-width="1.8"/><circle cx="${cx - wd / 2 + 12}" cy="${cy}" r="5" fill="none" stroke="${c}" stroke-width="1.8"/><text x="${cx + 7}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${c}">${esc(nm)}: ${tx}</text>`;
      });
      Object.keys(sum).forEach((id) => {
        const r = (P.items || []).find((q) => q.id === id), pts = Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : [[r.x, r.y], [r.x + r.w, r.y + r.h]], x1 = Math.max(...pts.map((q) => q[0])), y0 = Math.min(...pts.map((q) => q[1]));
        g += `<text x="${x1 - 8}" y="${y0 + 20}" text-anchor="end" font-size="12" font-weight="800" fill="#67e8f9" stroke="#0b1220" stroke-width="3" paint-order="stroke">${kw(sum[id])} kWh heute</text>`;
      });
      if (g) svg.insertAdjacentHTML("beforeend", `<g class="grgd" pointer-events="none">${g}</g>`);
    });
  }
