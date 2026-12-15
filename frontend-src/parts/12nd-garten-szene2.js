  /* Szene im Stil des Konzepts: der Server zeichnet mit der Konzept-Bibliothek, hier wird sie geholt, zwischengespeichert und mit Zonenringen und Auswahl ergänzt */
  _gaSzKey(g, sai, demo) {
    const lp = (g.leitungen || []).map((l) => l.id + ":" + (l.punkte || []).length + ":" + (l.verlegung || "")).join(",");
    return [demo ? "d" : "g", sai, this._gaAns4 || 0, (g.garten || {}).breite, (g.garten || {}).tiefe, (g.elemente || []).map((e) => [e.id, e.typ, e.x, e.y, e.b, e.t, e.drehung || 0, e.zone || ""].join("|")).join(";"), lp].join("#");
  }
  _gaSzLoad(key, sai, demo) {
    if (this._gaSz && this._gaSz.key === key) return;
    if (this._gaSzBusy === key || this._gaSzFail === key) return;
    this._gaSzBusy = key;
    this._hass.callWS({ type: "fenster_heizung/garten2_szene", saison: sai, demo: !!demo, ansicht: this._gaAns4 || 0 })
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
      const m = `data-act="gaxkel" data-id="${esc(sel)}"`, re = new RegExp(`class="gakel gaisoel( gasens)?" ${m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`), hit = re.exec(svg);
      if (hit) svg = svg.slice(0, hit.index) + hit[0].replace('class="gakel gaisoel', 'class="gakel gaisoel gasel') + svg.slice(hit.index + hit[0].length);
    }
    svg = this._gaFlussZeigen(svg, g, sts);
    const an = c.r.anker || {};
    let ringe = "";
    const eb = this._gaEbenen();
    if (sai !== "winter" && eb.z) (g.zonen || []).forEach((z, i) => {
      const a = an[z.id], st = sts[i];
      if (!a || !st) return;
      const f = this._gaKZinfo(z, st), r = this._g2Wall ? 23 : 17, rr = r - 3, u = 2 * Math.PI * rr;
      ringe += `<g data-act="gaxkel" data-id="${esc(a.id)}" tabindex="0" role="button" aria-label="Zone ${esc(z.name)}: ${esc(f.sub)}" font-family="Inter,system-ui,sans-serif"${f.s === "run" ? ' class="gakrr"' : ""}><circle cx="${a.x}" cy="${a.y + 3}" r="${r + 3}" fill="#000" opacity=".16"/><circle cx="${a.x}" cy="${a.y}" r="${r + 2}" fill="#fff"/><circle cx="${a.x}" cy="${a.y}" r="${rr}" fill="none" stroke="#e3ded0" stroke-width="5"/><circle cx="${a.x}" cy="${a.y}" r="${rr}" fill="none" stroke="${f.c}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(u * f.pct / 100).toFixed(1)} ${u.toFixed(1)}" transform="rotate(-90 ${a.x} ${a.y})"/><text x="${a.x}" y="${a.y + 3.4}" text-anchor="middle" font-size="${(f.l.length > 3 ? 8.5 : 9.5) * (this._g2Wall ? 1.3 : 1)}" font-weight="800" fill="#17212c">${esc(f.l)}</text></g>`;
    });
    const j = svg.lastIndexOf("</svg>"), vb = (svg.match(/viewBox="([^"]+)"/) || [])[1], lt = this._gaLicht();
    if (vb && lt.k !== "tag") { const [vx, vy, vw, vh] = vb.split(" ").map(Number); ringe = `<rect class="gaklicht" x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="${lt.c}" style="mix-blend-mode:multiply" pointer-events="none"/>` + ringe; }
    this._gaWxLoad();
    if (vb && eb.w) ringe = this._gaWxSvg(vb) + ringe;
    const wxk = this._gaWxLage(), Z = this._gaZ || { s: 1, x: 0, y: 0 }, NAMEN = ["NO", "SO", "SW", "NW"], ak = this._gaAns4 || 0;
    const ctl = this._g2Wall ? "" : `<div class="gakctl" role="group" aria-label="Ansicht"><button data-act="gaxkdreh" data-d="-1" aria-label="Nach links drehen">↺</button><b aria-live="polite" title="Blickrichtung">${NAMEN[ak]}</b><button data-act="gaxkdreh" data-d="1" aria-label="Nach rechts drehen">↻</button><i></i><button data-act="gaxklicht" aria-pressed="${this._gaLichtAus ? "false" : "true"}" aria-label="Licht nach Tageszeit ${this._gaLichtAus ? "einschalten" : "ausschalten"}" title="Licht nach Tageszeit">${lt.k === "nacht" ? "☾" : "☀"}</button><button data-act="gaxkwx" aria-pressed="${this._gaWxAus ? "false" : "true"}" aria-label="Wetter auf der Karte ${this._gaWxAus ? "einschalten" : "ausschalten"}" title="Wetter auf der Karte">${{ regen: "🌧", starkregen: "🌧", gewitter: "⛈", schnee: "❄", hagel: "🌨", nebel: "🌫", bewoelkt: "☁", wolkig: "⛅" }[wxk] || "☁"}</button><i></i><button data-act="gaxkzoom" data-d="1" aria-label="Vergrößern">+</button><button data-act="gaxkzoom" data-d="-1" aria-label="Verkleinern"${Z.s <= 1 ? " disabled" : ""}>−</button>${Z.s > 1 ? `<button data-act="gaxkzoom" data-d="0" aria-label="Zurücksetzen">⟲</button>` : ""}</div>`;
    setTimeout(() => this._gaZBind(), 0);
    return `<div class="gakzoom${Z.s > 1 ? " zoomed" : ""}${eb.l ? "" : " nolt"}${eb.s ? "" : " nosens"}"><div class="gakzin" style="transform:translate(${Z.x}px,${Z.y}px) scale(${Z.s})">${svg.slice(0, j) + ringe + svg.slice(j)}</div></div>${ctl}`;
  }
  /* Zustand einer Zone wie im Konzept: Läuft (Rest in %), Geplant (nächster Start), Gesperrt (❚❚), Fehler (!), Aus (–) */
  _gaKZinfo(z, st) {
    const D = this._gaD || {}, now = Date.now() / 1000;
    const C = { run: "#2f9bff", plan: "#2fbf71", lock: "#e0a82e", bad: "#e0483a", off: "#b9c1c9" };
    if (st.k === "bad") return { s: "bad", c: C.bad, l: "!", sub: "Ventil meldet nicht zurück", pct: 100 };
    if (st.k === "frei") return { s: "off", c: C.off, l: "–", sub: st.t === "ohne Ventil" ? "Ohne Ventil" : "Ventil nicht gefunden", pct: 100 };
    if (st.run) { const p = st.total ? Math.max(0, Math.min(100, Math.round(st.left / st.total * 100))) : 0; return { s: "run", c: C.run, l: p + "%", sub: "Läuft · noch " + Math.max(1, Math.ceil((st.left || 0) / 60)) + " min", pct: p }; }
    const hm = (t) => { const d = new Date(t * 1000); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
    const lock = (D.winter || {}).active ? "Winterpause" : (D.pause_until || 0) > now ? "Pause bis " + hm(D.pause_until) : D.melder_block ? String(D.melder_block) : "";
    if (lock) return { s: "lock", c: C.lock, l: "❚❚", sub: lock, pct: 100, why: lock };
    if (st.k === "wait") return { s: "plan", c: C.plan, l: "…", sub: "Wartet, startet gleich", pct: 100 };
    const n = this._gaKNext(z);
    if (!n) return { s: "off", c: C.off, l: "–", sub: "Kein Zeitplan", pct: 100 };
    return { s: "plan", c: C.plan, l: n.l, sub: n.sub, pct: 100 };
  }
  /* nächster Start aus dem Wochenplan der bisherigen Steuerung (Uhrzeit, Sonnenaufgang, Sonnenuntergang, PV) */
  _gaKNext(z) {
    const D = this._gaD || {}, hit = z.ventil ? (D.zones || []).find((x) => x.entity === z.ventil) : null, pl = hit && hit.plan;
    if (!pl || !pl.on || !(pl.days || []).length || !(pl.starts || []).length) return null;
    const sun = D.sun || {}, now = new Date(), TG = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
    const mins = (s) => { if (s.mode === "pv") return null; const b = s.mode === "sunrise" ? sun.rise : s.mode === "sunset" ? sun.set : s.t; if (!b || !/^\d\d:\d\d$/.test(b)) return null; const [h, m] = b.split(":").map(Number); return h * 60 + m + (s.mode === "time" ? 0 : (s.off || 0)); };
    const pv = pl.starts.some((s) => s.mode === "pv");
    for (let d = 0; d < 8; d++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d), wd = (day.getDay() + 6) % 7;
      if (!pl.days.includes(wd)) continue;
      const nowM = d ? -1 : now.getHours() * 60 + now.getMinutes();
      const t = pl.starts.map(mins).filter((m) => m != null && m > nowM).sort((a, b) => a - b)[0];
      if (t == null) continue;
      const l = String(Math.floor(t / 60) % 24).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
      return { l, sub: (d === 0 ? "Heute " : d === 1 ? "Morgen " : TG[wd] + " ") + l };
    }
    return pv ? { l: "PV", sub: "Bei Sonnenstrom" } : null;
  }
  /* Wandtablet wie im Konzept: Wetter, Tagesplan, große Ringe, Sperre nach 10 s Ruhe */
  _gaWxLoad() {
    if (this._gaWxBusy || (this._gaWxT && Date.now() - this._gaWxT < 600000)) return;
    this._gaWxBusy = true;
    this._hass.callWS({ type: "fenster_heizung/garten_check" })
      .then((r) => { this._gaWx = r; })
      .catch(() => { this._gaWx = null; })
      .finally(() => { this._gaWxBusy = false; this._gaWxT = Date.now(); this._render(); });
  }
  _gaWallArm() {
    clearTimeout(this._gaWT);
    if (this._g2Wall && !this._g2Lock) this._gaWT = setTimeout(() => { if (this._g2Wall) { this._g2Lock = true; this._render(); } }, 10000);
  }
  _gaWallCard(zonen, sts, inf) {
    this._gaWxLoad();
    const W = this._gaWx || {}, D = this._gaD || {}, num = (v) => typeof v === "number" && isFinite(v);
    const COND = { sunny: "Sonnig", "clear-night": "Klar", partlycloudy: "Teils bewölkt", cloudy: "Bewölkt", rainy: "Regen", pouring: "Starkregen", snowy: "Schnee", "snowy-rainy": "Schneeregen", fog: "Nebel", hail: "Hagel", lightning: "Gewitter", "lightning-rainy": "Gewitter mit Regen", windy: "Windig", "windy-variant": "Windig", exceptional: "Unwetter" };
    const wx = [W.cond ? COND[W.cond] || String(W.cond) : "", num(W.wind) ? "Wind " + Math.round(W.wind) + " km/h" : "", num(W.rain24) ? "Regen " + String(Math.round(W.rain24 * 10) / 10).replace(".", ",") + " mm" : ""].filter(Boolean).join(" · ");
    const temp = num(W.temp) ? `<div class="gawtemp">${Math.round(W.temp)} °C</div>` : `<div class="gawtemp mut">– °C</div>`;
    const mid = new Date(); mid.setHours(0, 0, 0, 0);
    const hm = (t) => { const d = new Date(t * 1000); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
    const heute = (D.log || []).filter((x) => x.t * 1000 >= mid.getTime() && x.min > 0 && x.zone).slice(0, 4).reverse().map((x) => `<div>${hm(x.t)} ${esc(x.name)} <b class="gawok">✓</b></div>`).join("");
    const lauf = zonen.filter((z, i) => sts[i].run).map((z) => z.name);
    let next = null;
    zonen.forEach((z, i) => { if (inf[i].s === "plan" && /^\d\d:\d\d$/.test(inf[i].l) && /^Heute/.test(inf[i].sub) && (!next || inf[i].l < next.l)) next = { l: inf[i].l, n: z.name }; });
    return `<div class="gaisotab gawall"><div aria-live="polite">${temp}<div class="mut sm">${esc(wx || "Kein Wetter eingestellt")}</div></div><hr><b>Heute</b>${heute || `<div class="mut sm">Noch nichts gelaufen</div>`}${lauf.length ? `<div><b>Läuft: ${esc(lauf.join(", "))}</b></div>` : ""}${next ? `<div>Nächste: ${esc(next.l)} ${esc(next.n)}</div>` : ""}</div><div class="gawhint">${this._g2Lock ? "Gesperrt · Tippen entsperrt" : "Sperrt sich nach 10 s Ruhe, Tippen entsperrt"}</div>`;
  }
  /* Zonenkarte wie im Konzept: ein Tipp auf Ring, Zone oder Objekt öffnet sie über der Szene */
  _gaKZkarte(g, z, se, kat) {
    const i = (g.zonen || []).findIndex((x) => x.id === z.id), st = this._gaKZstate(z), f = this._gaKZinfo(z, st), adm = this._admin();
    const mine = (g.elemente || []).filter((e) => e.zone === z.id), k = kat[se.typ] || { name: se.typ };
    const D = this._gaD || {}, paused = (D.pause_until || 0) > Date.now() / 1000, alt = this._gaKAlt(z);
    const r = 26, u = 2 * Math.PI * (r - 4);
    const ring = `<svg viewBox="0 0 60 60" width="60" height="60" aria-hidden="true"><circle cx="30" cy="30" r="${r}" fill="#fff"/><circle cx="30" cy="30" r="${r - 4}" fill="none" stroke="#e3ded0" stroke-width="6"/><circle cx="30" cy="30" r="${r - 4}" fill="none" stroke="${f.c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(u * f.pct / 100).toFixed(1)} ${u.toFixed(1)}" transform="rotate(-90 30 30)"/><text x="30" y="34" text-anchor="middle" font-size="${f.l.length > 3 ? 11 : 13}" font-weight="800" fill="#17212c">${esc(f.l)}</text></svg>`;
    const steu = !!(g.garten || {}).steuerung;
    let ctl = "";
    if (adm && steu) ctl = this._gaKZctl(g, z);
    else if (adm && alt) ctl = `<div class="mut sm">Starten und Stoppen gehen hier, sobald die neue Steuerung an ist. Bis dahin unter „Anlage › Von Hand“.</div>`;
    const knoepfe = `<div class="gazkb">${adm ? `<button class="btn2" data-act="gaxkpause" data-h="${paused ? 0 : 24}">${paused ? "Pause beenden" : "Pause 24 h"}</button>` : ""}${alt ? `<button class="btn2" data-act="gaxtab" data-k="pl">Zeitplan</button>` : ""}${this._gaVerlegbar(se.typ) ? `<button class="btn2" data-act="gaxgopen" data-id="${esc(se.id)}" data-demo="${(this._g2 && !((this._g2.garten || {}).elemente || []).length) ? 1 : 0}">Verlegen</button>` : ""}<button class="btn2" data-act="gaxkel" data-id="">Schließen</button></div>`;
    return `<div class="gazk" role="dialog" aria-label="Zone ${esc(z.name)}" style="--c:${f.c}"><div class="gazkh">${ring}<div><b>${esc(z.name)}</b><span>${esc(f.sub)}</span><span class="mut sm">${mine.length} Element${mine.length === 1 ? "" : "e"} · gewählt: ${esc(se.name || k.name)}${i >= 0 && z.ventil ? " · " + esc(z.ventil) : ""}</span></div></div>${ctl}${this._gaUzBlock(g, z)}${knoepfe}</div>`;
  }
  /* Zoom und Verschieben: Ziehen mit Finger oder Maus, Mausrad zoomt. Kein neues Zeichnen, nur eine Verschiebung im Browser */
  _gaZBind() {
    const el = this.shadowRoot && this.shadowRoot.querySelector && this.shadowRoot.querySelector(".gakzoom"); if (!el || !el.querySelector || el._zb) return; el._zb = true;
    const inn = el.querySelector(".gakzin"), apply = () => { const Z = this._gaZ; inn.style.transform = `translate(${Z.x}px,${Z.y}px) scale(${Z.s})`; };
    const clamp = () => { const Z = this._gaZ, w = el.clientWidth * (Z.s - 1) / 2, h = el.clientHeight * (Z.s - 1) / 2; Z.x = Math.max(-w, Math.min(w, Z.x)); Z.y = Math.max(-h, Math.min(h, Z.y)); };
    let drag = null;
    el.addEventListener("pointerdown", (e) => { const Z = this._gaZ; if (!Z || Z.s <= 1) return; drag = { x: e.clientX, y: e.clientY, m: 0, id: e.pointerId }; });
    el.addEventListener("pointermove", (e) => {
      if (!drag) return; const Z = this._gaZ, dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy);
      if (drag.m > 6) { try { el.setPointerCapture(drag.id); } catch (_) {} }
      drag.x = e.clientX; drag.y = e.clientY; Z.x += dx; Z.y += dy; clamp(); apply(); e.preventDefault();
    });
    const end = () => { if (drag && drag.m > 6) this._gaZmoved = Date.now(); drag = null; }; el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
    el.addEventListener("wheel", (e) => { if (!e.ctrlKey && !(this._gaZ && this._gaZ.s > 1)) return; e.preventDefault(); this._gaZStep(e.deltaY < 0 ? 1 : -1); }, { passive: false });
  }
  _gaZStep(d) {
    const Z = this._gaZ || { s: 1, x: 0, y: 0 };
    if (!d) { this._gaZ = { s: 1, x: 0, y: 0 }; this._render(); return; }
    const s = Math.max(1, Math.min(3, Math.round((Z.s + d * 0.5) * 10) / 10)), f = s / Z.s;
    this._gaZ = { s, x: Z.x * f, y: Z.y * f };
    if (s === 1) this._gaZ = { s: 1, x: 0, y: 0 };
    this._render();
  }
  /* Licht nach Tageszeit aus Sonnenauf- und -untergang: Tag, Morgen- und Abendlicht, Nacht */
  _gaLicht() {
    const sun = (this._gaD || {}).sun || {}, m = (t) => (/^\d\d:\d\d$/.test(t || "") ? +t.slice(0, 2) * 60 + +t.slice(3) : null);
    const r = m(sun.rise), st = m(sun.set), d = new Date(), n = d.getHours() * 60 + d.getMinutes();
    if (this._gaLichtAus || r == null || st == null) return { k: "tag", t: "" };
    if (n < r - 40 || n > st + 40) return { k: "nacht", t: "Nacht", c: "#6878b0" };
    if (n < r + 45) return { k: "morgen", t: "Morgenlicht", c: "#ffd9b0" };
    if (n > st - 60) return { k: "abend", t: "Abendlicht", c: "#ffbf8a" };
    return { k: "tag", t: "" };
  }
  /* Zisterne aus dem Gartenplan: das erste Symbol „Zisterne“ mit Sensor */
  _gaZist() {
    const RG = (this._gaD || {}).regen;
    if (RG && RG.sensor && typeof RG.level === "number") return `Zisterne ${Math.round(RG.level)} %${RG.on ? (RG.mode === "netz" ? " · Trinkwasser" : " · Regenwasser") : ""}`;
    const sy = ((this._gaD || {}).syms || []).find((x) => x.k === "cistern" && x.e), st = sy && this._hass && this._hass.states[sy.e];
    if (!st) return "";
    const v = parseFloat(st.state); if (!isFinite(v)) return "";
    const u = (st.attributes || {}).unit_of_measurement || "";
    return "Zisterne " + String(Math.round(v * 10) / 10).replace(".", ",") + (u ? (u === "%" ? " %" : " " + u) : "");
  }
  /* Reiter „Bauen“: Einstieg in den Baukasten */
  _gaBauen() {
    if (!this._g2 && !this._g2Busy) this._gaKLoad();
    if (this._g2E) return this._gaKarte();
    const raw = this._g2, adm = this._admin(), g = raw && raw.garten;
    if (!raw) return `<div class="card"><h2>${ic("drop", 18)}Bauen</h2><div class="mut">Lade …</div></div>`;
    const n = g ? (g.elemente || []).length : 0, l = g ? (g.leitungen || []).length : 0, z = g ? (g.zonen || []).length : 0;
    return `<div class="card"><h2>${ic("drop", 18)}Bauen</h2><p class="mut">Im Baukasten stellst du deinen Garten aus über 100 Elementen zusammen, verlegst Leitungen und legst Zonen auf Beete, Rasen und Gebäude. Gespeichert wird erst, wenn du auf „Speichern“ tippst.</p><div class="gachips" style="margin:8px 0"><span class="gachip" style="--c:#4ade80"><i></i>${n} Element${n === 1 ? "" : "e"}</span><span class="gachip" style="--c:#38bdf8"><i></i>${l} Leitung${l === 1 ? "" : "en"}</span><span class="gachip" style="--c:#a78bfa"><i></i>${z} Zone${z === 1 ? "" : "n"}</span>${g ? `<span class="gachip" style="--c:#fbbf24"><i></i>${esc(g.garten.breite)} × ${esc(g.garten.tiefe)} m</span>` : ""}</div>${adm ? `<button class="btn2 pri" data-act="gaxkedit">Baukasten öffnen</button>` : `<div class="mut sm">Bauen dürfen nur Admins. Den Garten siehst du im Reiter Karte.</div>`}</div>`;
  }
  /* Reiter „Verlauf“: alle Läufe und Meldungen der letzten Zeit, nach Tagen */
  _gaVerlauf() {
    const D = this._gaD;
    if (!D) return `<div class="card"><h2>${ic("clock", 18)}Verlauf</h2><div class="mut">Lade …</div></div>`;
    const log = D.log || [];
    if (!log.length) return `<div class="card"><h2>${ic("clock", 18)}Verlauf</h2><div class="mut">Noch keine Läufe. Sobald eine Zone gelaufen ist, steht sie hier.</div></div>`;
    const tag = (t) => new Date(t * 1000).toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "2-digit" }), hm = (t) => new Date(t * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    let last = "", rows = "";
    log.forEach((e) => {
      const d = tag(e.t); if (d !== last) { rows += `<h3 class="gavtag">${esc(d)}</h3>`; last = d; }
      const ok = e.min > 0 && e.zone, why = e.why ? esc(e.why) : "";
      rows += `<div class="gavrow"><span class="gavt">${hm(e.t)}</span><i style="background:${ok ? "#2fbf71" : e.zone ? "#e0a82e" : "#ef5350"}"></i><div><b>${esc(e.name || "Garten")}</b><span class="mut sm">${[e.min ? String(e.min).replace(".", ",") + " min" : "", e.l ? Math.round(e.l) + " l" : "", e.src ? esc(e.src) : "", why].filter(Boolean).join(" · ")}</span></div></div>`;
    });
    return `<div class="card"><h2>${ic("clock", 18)}Verlauf</h2><p class="mut sm" style="margin-top:0">Die letzten ${log.length} Einträge: Läufe (grün), übersprungene Starts (gelb) und Meldungen (rot).</p>${rows}</div>`;
  }
  /* Zustand einer Zone der bisherigen Steuerung im Stil der Karte (Ring wie in der Zonenliste) */
  _gaZInf(z) { const g = { ventil: z.entity, id: z.id }; return this._gaKZinfo(g, this._gaKZstate(g)); }
  _gaRingMini(z) { const f = this._gaZInf(z); return `<span class="gairing gaimini" style="--c:${f.c}" title="${esc(f.sub)}" aria-hidden="true">${esc(f.l)}</span>`; }
