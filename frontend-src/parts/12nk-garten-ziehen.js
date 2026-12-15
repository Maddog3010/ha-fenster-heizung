  /* ================= Modul 10 · Baukasten: Ziehen und Mehrfachauswahl (Build 41) ================= */
  /* Bildschirmpunkt in Gartenmeter umrechnen (wie _gaKPoint, aber für beliebige Punkte) */
  _gaKXY(cx, cy) {
    const svg = this.shadowRoot.querySelector(".gakmap"), E = this._g2E; if (!svg || !E) return null;
    const G = E.d.garten, r = svg.getBoundingClientRect(), V = E.view || [0, 0, G.breite * 10, G.tiefe * 10], sc = Math.min(r.width / V[2], r.height / V[3]);
    if (!sc) return null;
    const ox = (r.width - V[2] * sc) / 2, oy = (r.height - V[3] * sc) / 2;
    return { x: ((cx - r.left - ox) / sc + V[0]) / 10, y: ((cy - r.top - oy) / sc + V[1]) / 10, sc };
  }
  _gaKMulti() { const E = this._g2E; return E && E.multi ? E.d.elemente.filter((e) => E.multi.includes(e.id)) : []; }
  /* Erlaubte Verschiebung für eine Gruppe von Elementen: keines darf aus dem Garten */
  _gaKMClamp(list, dx, dy) {
    const G = this._g2E.d.garten;
    let lx = -Infinity, hx = Infinity, ly = -Infinity, hy = Infinity;
    list.forEach((e) => { lx = Math.max(lx, -e.x); hx = Math.min(hx, G.breite - e.b - e.x); ly = Math.max(ly, -e.y); hy = Math.min(hy, G.tiefe - e.t - e.y); });
    return [Math.max(lx, Math.min(hx, dx)), Math.max(ly, Math.min(hy, dy))];
  }
  /* Verbundene Leitungen ziehen mit: Endpunkte an bewegten Elementen wandern um denselben Weg, bei Leitungen zwischen zwei bewegten Elementen die ganze Leitung */
  _gaKFollow(ids, dx, dy) {
    const E = this._g2E; if (!E || (!dx && !dy)) return;
    const set = new Set(ids), G = E.d.garten;
    const mv = (q) => { q[0] = this._gaKR(Math.max(0, Math.min(G.breite, q[0] + dx))); q[1] = this._gaKR(Math.max(0, Math.min(G.tiefe, q[1] + dy))); };
    (E.d.leitungen || []).forEach((l) => {
      const a = l.von && set.has(l.von), b = l.nach && set.has(l.nach);
      if (a && b) l.punkte.forEach(mv);
      else { if (a) mv(l.punkte[0]); if (b) mv(l.punkte[l.punkte.length - 1]); }
    });
  }
  _gaKMMove(dx, dy) {
    const E = this._g2E, list = this._gaKMulti(); if (!list.length) return;
    const s = E.grob ? 1 : 0.1; let [mx, my] = this._gaKMClamp(list, dx * s, dy * s);
    mx = this._gaKR(mx); my = this._gaKR(my); if (!mx && !my) return;
    this._gaKPush(); this._gaKFollow(list.map((e) => e.id), mx, my); list.forEach((e) => { e.x = this._gaKR(e.x + mx); e.y = this._gaKR(e.y + my); }); this._render();
  }
  _gaKMSheet(kat) {
    const E = this._g2E, d = E.d, list = this._gaKMulti(); if (!list.length) return "";
    const zo = [`<option value="">Zone wählen …</option>`, `<option value="-">ohne Zone</option>`].concat(d.zonen.map((z) => `<option value="${esc(z.id)}">${esc(z.name)}</option>`)).join("");
    return `<div class="gaksheet gakedit"><div><b>${list.length} Element${list.length === 1 ? "" : "e"} gewählt</b><span class="mut sm">Ziehen verschiebt alle zusammen. Mit den Pfeilen geht es in Schritten.</span></div>
      <div class="gakpad" role="group" aria-label="Alle verschieben"><span></span><button data-act="gaxkmumv" data-x="0" data-y="-1" aria-label="nach oben">▲</button><span></span><button data-act="gaxkmumv" data-x="-1" data-y="0" aria-label="nach links">◀</button><span></span><button data-act="gaxkmumv" data-x="1" data-y="0" aria-label="nach rechts">▶</button><span></span><button data-act="gaxkmumv" data-x="0" data-y="1" aria-label="nach unten">▼</button><span></span></div>
      <label>Zone für alle<select data-f="gaxkmuzone">${zo}</select></label>
      <div class="gakbar"><button data-act="gaxkmuall">Alle wählen</button><button data-act="gaxkmunone">Auswahl aufheben</button></div>
      <div class="gakbar"><button data-act="gaxkmudup">Kopieren</button><button data-act="gaxkmudel">Löschen</button><button data-act="gaxkmumode">Fertig</button></div></div>`;
  }
  _gaKMAct(a, b) {
    const E = this._g2E; if (!E) return false;
    if (a === "gaxkmumode") { E.mm = !E.mm; if (E.mm) { if (E.sel) E.multi = [E.sel]; E.sel = ""; E.lsel = ""; E.tool = ""; E.lt = null; } else E.multi = []; this._render(); }
    else if (a === "gaxkmumv") this._gaKMMove(+b.dataset.x, +b.dataset.y);
    else if (a === "gaxkmuall") { E.multi = E.d.elemente.map((e) => e.id); E.mm = true; E.sel = ""; this._render(); }
    else if (a === "gaxkmunone") { E.multi = []; this._render(); }
    else if (a === "gaxkmudel") {
      const ids = new Set(E.multi || []); if (!ids.size) return true;
      this._gaKPush(); E.d.elemente = E.d.elemente.filter((x) => !ids.has(x.id));
      E.d.leitungen.forEach((l) => { if (ids.has(l.von)) l.von = ""; if (ids.has(l.nach)) l.nach = ""; });
      E.multi = []; this._render();
    }
    else if (a === "gaxkmudup") {
      const list = this._gaKMulti(); if (!list.length) return true;
      if (E.d.elemente.length + list.length > GA2_MAX_EL) { this._toast("Mehr als " + GA2_MAX_EL + " Elemente gehen nicht"); return true; }
      this._gaKPush();
      const [mx, my] = this._gaKMClamp(list, 1, 1), neu = [];
      list.forEach((e) => { const c = { ...e, pflanzen: (e.pflanzen || []).map((x) => ({ ...x })), id: this._gaKId(E.d.elemente.concat(neu), "e"), x: this._gaKR(e.x + mx), y: this._gaKR(e.y + my) }; neu.push(c); });
      E.d.elemente.push(...neu); E.multi = neu.map((x) => x.id); this._render();
    }
    else return false;
    return true;
  }
  _gaKMChange(t) {
    const E = this._g2E, v = t.value; if (!v) return true;
    const list = this._gaKMulti(); if (!list.length) return true;
    this._gaKPush(); list.forEach((e) => { e.zone = v === "-" ? "" : v; }); this._render(); return true;
  }
  /* Ziehen mit Finger oder Maus: Elemente, Leitungspunkte und Auswahlrahmen. Während des Ziehens wird nur die Zeichnung verschoben, gespeichert wird beim Loslassen. */
  _gaKDragBind(sr) {
    if (sr._gaKDrag) return; sr._gaKDrag = true;
    let D = null;
    const NS = "http://www.w3.org/2000/svg";
    const clean = () => { if (!D) return; D.nodes.forEach(([g, o]) => { if (o == null) g.removeAttribute("transform"); else g.setAttribute("transform", o); }); if (D.band && D.band.parentNode) D.band.parentNode.removeChild(D.band); };
    sr.addEventListener("pointerdown", (e) => {
      this._gaKmod = (e.shiftKey || e.ctrlKey || e.metaKey) ? Date.now() : 0;
      const E = this._g2E; D = null;
      if (!E || E.tool || E.lt || (e.button != null && e.button > 0) || !e.target.closest) return;
      const svg = e.target.closest(".gakmap"); if (!svg) return;
      const p0 = this._gaKXY(e.clientX, e.clientY); if (!p0) return;
      const el = e.target.closest(".gakel"), pt = e.target.closest('[data-act="gaxkltpt"]');
      const base = { id: e.pointerId, cx: e.clientX, cy: e.clientY, p0, m: 0, on: false, svg, nodes: [] };
      if (pt && E.lsel && !E.mm) { const l = this._gaKLSel(); if (!l) return; D = { ...base, k: "pt", i: +pt.dataset.i, l, g: pt }; }
      else if (el && el.dataset.id) {
        const id = el.dataset.id; let ids = E.multi && E.multi.includes(id) ? E.multi.slice() : [id];
        D = { ...base, k: "el", ids, g0: el };
      }
      else if (E.mm) D = { ...base, k: "band" };
    }, true);
    sr.addEventListener("pointermove", (e) => {
      const E = this._g2E; if (!D || !E || e.pointerId !== D.id) return;
      D.m = Math.abs(e.clientX - D.cx) + Math.abs(e.clientY - D.cy);
      if (!D.on) {
        if (D.m < 6) return;
        D.on = true; try { D.svg.setPointerCapture(D.id); } catch (_) {}
        if (D.k === "el") {
          D.list = E.d.elemente.filter((x) => D.ids.includes(x.id));
          D.nodes = D.list.map((x) => { const g = sr.querySelector(`.gakmap .gakel[data-id="${CSS && CSS.escape ? CSS.escape(x.id) : x.id}"]`); return g ? [g, g.getAttribute("transform")] : null; }).filter(Boolean);
        } else if (D.k === "pt") D.nodes = [[D.g, D.g.getAttribute("transform")]];
        else if (D.k === "band") { const r = document.createElementNS(NS, "rect"); r.setAttribute("class", "gakband"); r.setAttribute("pointer-events", "none"); D.svg.appendChild(r); D.band = r; }
      }
      const p = this._gaKXY(e.clientX, e.clientY); if (!p) return;
      let dx = p.x - D.p0.x, dy = p.y - D.p0.y; const s = E.grob ? 1 : 0.1, G = E.d.garten;
      if (D.k === "band") {
        const x0 = Math.min(D.p0.x, p.x) * 10, y0 = Math.min(D.p0.y, p.y) * 10;
        D.band.setAttribute("x", x0); D.band.setAttribute("y", y0); D.band.setAttribute("width", Math.abs(dx) * 10); D.band.setAttribute("height", Math.abs(dy) * 10); D.rect = [x0 / 10, y0 / 10, (x0 + Math.abs(dx) * 10) / 10, (y0 + Math.abs(dy) * 10) / 10]; e.preventDefault(); return;
      }
      if (D.k === "el") [dx, dy] = this._gaKMClamp(D.list, dx, dy);
      else { const q = D.l.punkte[D.i]; dx = Math.max(-q[0], Math.min(G.breite - q[0], dx)); dy = Math.max(-q[1], Math.min(G.tiefe - q[1], dy)); }
      dx = Math.round(dx / s) * s; dy = Math.round(dy / s) * s; D.dx = dx; D.dy = dy;
      D.nodes.forEach(([g, o]) => g.setAttribute("transform", `translate(${dx * 10} ${dy * 10})${o ? " " + o : ""}`));
      e.preventDefault();
    });
    const end = (e, cancel) => {
      const E = this._g2E; if (!D || !E || (e && e.pointerId !== D.id)) { D = null; return; }
      const d = D; D = null;
      if (!d.on) return;
      this._gaKdragT = Date.now(); this._gaZmoved = Date.now();
      try { d.svg.releasePointerCapture(d.id); } catch (_) {}
      if (cancel) { D = d; clean(); D = null; return; }
      if (d.k === "band") {
        if (d.band && d.band.parentNode) d.band.parentNode.removeChild(d.band);
        const r = d.rect; if (!r) return;
        const ids = E.d.elemente.filter((x) => x.x < r[2] && x.x + x.b > r[0] && x.y < r[3] && x.y + x.t > r[1]).map((x) => x.id);
        const mod = this._gaKmod && Date.now() - this._gaKmod < 5000;
        E.multi = mod ? Array.from(new Set((E.multi || []).concat(ids))) : ids; this._render(); return;
      }
      const dx = this._gaKR(d.dx || 0), dy = this._gaKR(d.dy || 0);
      if (!dx && !dy) { D = d; clean(); D = null; return; }
      this._gaKPush();
      if (d.k === "el") {
        this._gaKFollow(d.list.map((x) => x.id), dx, dy);
        d.list.forEach((x) => { x.x = this._gaKR(x.x + dx); x.y = this._gaKR(x.y + dy); });
        if (!E.mm) { E.sel = d.ids[0]; E.lsel = ""; }
      } else {
        const q = d.l.punkte[d.i], G = E.d.garten;
        q[0] = this._gaKR(Math.max(0, Math.min(G.breite, q[0] + dx))); q[1] = this._gaKR(Math.max(0, Math.min(G.tiefe, q[1] + dy)));
        E.pi = d.i; this._gaKLEnds(d.l);
      }
      this._render();
    };
    sr.addEventListener("pointerup", (e) => end(e, false));
    sr.addEventListener("pointercancel", (e) => end(e, true));
  }
