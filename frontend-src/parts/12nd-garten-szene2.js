  /* Szene im Stil des Konzepts: der Server zeichnet mit der Konzept-Bibliothek, hier wird sie geholt, zwischengespeichert und mit Zonenringen und Auswahl ergänzt */
  _gaSzKey(g, sai, demo) {
    const lp = (g.leitungen || []).map((l) => l.id + ":" + (l.punkte || []).length + ":" + (l.verlegung || "")).join(",");
    return [demo ? "d" : "g", sai, (g.garten || {}).breite, (g.garten || {}).tiefe, (g.elemente || []).map((e) => [e.id, e.typ, e.x, e.y, e.b, e.t, e.drehung || 0, e.zone || ""].join("|")).join(";"), lp].join("#");
  }
  _gaSzLoad(key, sai, demo) {
    if (this._gaSz && this._gaSz.key === key) return;
    if (this._gaSzBusy === key || this._gaSzFail === key) return;
    this._gaSzBusy = key;
    this._hass.callWS({ type: "fenster_heizung/garten2_szene", saison: sai, demo: !!demo })
      .then((r) => { this._gaSz = { key, r }; })
      .catch(() => { this._gaSzFail = key; })
      .finally(() => { this._gaSzBusy = ""; this._render(); });
  }
  /* liefert das SVG der Szene oder "" (dann zeichnet der Aufrufer die einfache Ansicht) */
  _gaKSzene(g, kat, sai, sel, demo, sts) {
    const key = this._gaSzKey(g, sai, demo);
    this._gaSzLoad(key, sai, demo);
    const c = this._gaSz;
    if (!c || c.key !== key || !c.r || !c.r.svg) return "";
    let svg = c.r.svg;
    if (sel) {
      const m = `data-id="${esc(sel)}"`, i = svg.indexOf(`class="gakel gaisoel" data-act="gaxkel" ${m}`);
      if (i >= 0) svg = svg.slice(0, i) + `class="gakel gaisoel gasel" data-act="gaxkel" ${m}` + svg.slice(i + (`class="gakel gaisoel" data-act="gaxkel" ${m}`).length);
    }
    const SC = { run: "#2f9bff", ok: "#2fbf71", wait: "#e0a82e", bad: "#ef5350", frei: "#8796a5" }, an = c.r.anker || {};
    let ringe = "";
    if (sai !== "winter") (g.zonen || []).forEach((z, i) => {
      const a = an[z.id], st = sts[i];
      if (!a || !st || st.k === "frei") return;
      const col = SC[st.k] || SC.frei, r = 17, rr = r - 3, u = 2 * Math.PI * rr, p = st.k === "run" && st.total ? Math.max(0, Math.min(1, 1 - st.left / st.total)) : 1;
      const txt = st.k === "run" ? this._gaIKurz(st.left) : st.k === "bad" ? "!" : st.k === "wait" ? "…" : "OK";
      ringe += `<g data-act="gaxkel" data-id="${esc(a.id)}" tabindex="0" role="button" aria-label="Zone ${esc(z.name)}: ${esc(st.t)}" font-family="Inter,system-ui,sans-serif"><circle cx="${a.x}" cy="${a.y + 3}" r="${r + 3}" fill="#000" opacity=".16"/><circle cx="${a.x}" cy="${a.y}" r="${r + 2}" fill="#fff"/><circle cx="${a.x}" cy="${a.y}" r="${rr}" fill="none" stroke="#e3ded0" stroke-width="5"/><circle cx="${a.x}" cy="${a.y}" r="${rr}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(u * p).toFixed(1)} ${u.toFixed(1)}" transform="rotate(-90 ${a.x} ${a.y})"/><text x="${a.x}" y="${a.y + 3.6}" text-anchor="middle" font-size="${txt.length > 3 ? 8 : 9.5}" font-weight="800" fill="#17212c">${esc(txt)}</text></g>`;
    });
    const j = svg.lastIndexOf("</svg>");
    return svg.slice(0, j) + ringe + svg.slice(j);
  }
