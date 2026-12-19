  /* ================= Modul-Rad (nur next, 2026.12.3n31, nur Desktop-Ansicht) =================
     Ersetzt die Modul-Leiste (.mbar) durch ein flaches Drehrad: aktives Modul groß in der Mitte, drei Nachbarn je Seite mit Namen,
     Pfeile und Wischen zum Weiterdrehen, Kategorie-Chip, links Start / Zuletzt / Favoriten, rechts „Alle“ (Übersicht mit Stern).
     Nicht im Tablet-Modus (eigene Leiste) und nicht auf dem Handy. „Leiste wie bisher“ steht in der Übersicht. Es wird nichts geschaltet. */
  static MR_CAT = { gr: "haus", fh: "haus", ww: "haus", li: "haus", rb: "haus", lu: "haus", wp: "haus", sf: "sicher", en: "energie", gs: "energie", bt: "energie", dt: "energie", sp: "energie", ef: "energie", abrechnung: "energie", ev: "mobil", mk: "mobil", wx: "draussen", ga: "draussen", mu: "draussen", pl: "draussen" };
  static MR_CATS = { haus: ["Haus", "#2fd4b8"], energie: ["Energie", "#8f86ff"], mobil: ["Mobil", "#ff7ab8"], draussen: ["Draußen", "#8be05a"], sicher: ["Sicherheit", "#ff6b5e"], mehr: ["Mehr", "#5cc8ff"] };
  _mrOff() { try { return localStorage.getItem("fh_mr_off") === "1"; } catch (_) { return false; } }
  _mrOn() { return vnext(this._ver) && !this._narrow && !(this._tmOn && this._tmOn()) && !this._mrOff(); }
  _mrGet(k, d) { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return Array.isArray(v) ? v : d; } catch (_) { return d; } }
  _mrSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* Speicher gesperrt */ } }
  _mrFavs(ids) { return this._mrGet("fh_mr_fav", ["en", "ev", "fh"]).filter((x) => ids.includes(x)).slice(0, 3); }
  _mrNote(prev, next) {
    if (!prev || prev === "st" || prev === next) return;
    this._mrSet("fh_mr_recent", [prev, ...this._mrGet("fh_mr_recent", []).filter((x) => x !== prev)].slice(0, 6));
  }
  /* HD-Bild je Modul in der Modulleiste (n48): auch für Module, deren Symbol keinen HD-Namen hat */
  static MR_GX = { en: "energyMix", ef: "flow", bt: "battery", rb: "shutter", wx: "weather", ga: "garden", dt: "price", wa: "wrench", mu: "bin", gr: "houseGarage", mk: "music", lu: "fan", sp: "sun", pl: "pool" };
  _mrCol(id) { const k = this.constructor.KD && this.constructor.KD[id]; return k ? k[1] : "#60a5fa"; }
  _mrCat(id) { return this.constructor.MR_CAT[id] || "mehr"; }
  _mrDisc(m, sz) {
    const cl = this._gxCfg && this._gxCfg().classic, g = (!cl && this.constructor.MR_GX[m.id]) || (this._gxAlt ? this._gxAlt(m.icon) : null), x = g ? this._gx(g, Math.round(sz * .78)) : "";
    return `<span class="mrd" style="--c:${this._mrCol(m.id)};width:${sz}px;height:${sz}px">${x || ic(m.icon, Math.round(sz * .5))}</span>`;
  }
  _mrMini(m) { return `<button class="mrm" data-act="mdgo" data-k="${esc(m.id)}" title="${esc(m.name)}">${this._mrDisc(m, 34)}<span>${esc(m.short)}</span></button>`; }
  /* Meldungen rechts: die Hinweise der Startseite (_hzHints), wichtigste zuerst; zwei Rahmen, der Rest als „+ n weitere“ */
  _mrMsgs(list) {
    let H = []; try { H = this._hzHints() || []; } catch (_) { /* Hinweise noch nicht bereit */ }
    const col = { bad: ["#ff6b5e", "255,107,94"], wa: ["#ffb020", "255,176,32"], in: ["#4da3ff", "77,163,255"] };
    const fr = (h) => { const [c, rgb] = col[h.c] || ["#3ddc97", "61,220,151"], m = h.mod && list.find((x) => x.id === h.mod), lab = h.src || (m ? m.short : "Hinweis");
      return `<button class="mrmf" style="--c:${c};--rgb:${rgb}" data-act="mdgo" data-k="${esc(m ? m.id : "st")}" title="${esc(String(h.t || "").replace(/<[^>]*>/g, ""))}"><span class="mrml">${esc(lab)}</span><span class="mrmt">${h.t || ""}</span></button>`; };
    if (!H.length) return `<div class="mrok"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="#3ddc97" stroke-width="2"/><path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="#3ddc97" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Alles ok</div>`;
    const more = H.length > 2 ? `<button class="mrmore" data-act="mdgo" data-k="st">+ ${H.length - 2} weitere<svg width="9" height="12" viewBox="0 0 10 14" aria-hidden="true"><path d="M2 2 L8 7 L2 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : "";
    return H.slice(0, 2).map(fr).join("") + more;
  }
  _mrOnBtn() { return vnext(this._ver) && !this._narrow && !(this._tmOn && this._tmOn()) && this._mrOff() ? `<button class="mtab add" data-act="mdron" aria-label="Modul-Rad einschalten">${ic("plus", 18)}<span><small>Neu</small><b>Modul-Rad</b></span></button>` : ""; }
  _mrExtra() {
    return `${this._labTab()}${this._admin() && this._stoCfg().tab ? `<button class="mtab sto" data-act="igopen" aria-label="Store: Integrationen und Dienste">${ic("puzzle", 20)}<span><small>Entdecken</small><b>Store</b></span>${this._stoTodo() ? `<i class="sdot">${this._stoTodo()}</i>` : ""}</button>` : `<button class="mtab add" data-act="mdmgr" aria-label="Module verwalten">${ic("plus", 18)}<span><small>Erweitern</small><b>Module</b></span></button>`}`;
  }
  /* Favorit k um d Plätze verschieben und merken */
  _mrMove(k, d) {
    const ids = this._mdList().filter((m) => !m.start).map((m) => m.id), f = this._mrFavs(ids), i = f.indexOf(k), j = Math.max(0, Math.min(f.length - 1, i + d));
    if (i < 0 || i === j) return;
    f.splice(j, 0, f.splice(i, 1)[0]); this._mrSet("fh_mr_fav", f); this._render();
  }
  /* Live-Zeile und Kennzahlen eines Moduls für das Halten-Fenster; ohne Messwerte bleibt nur der Einrichtungsstand */
  _mrLive(id) {
    const kw = (w) => (Math.abs(w) / 1000).toFixed(1).replace(".", ",") + " kW", out = { now: "", sub: "", kz: [] };
    try {
      if (id === "en") {
        const n = this._enNow();
        if (n) {
          out.now = `PV ${kw(n.pv)} · Haus ${kw(n.house)}`;
          out.kz = [["PV", kw(n.pv)], [n.imp > 0 ? "BEZUG" : "EINSPEISUNG", kw(n.imp > 0 ? n.imp : n.exp)], ["AKKU", n.hasBat && n.soc != null ? Math.round(n.soc) + " %" : "–"]];
        }
      } else if (id === "ev") {
        const d = this._evData(), N = this._evNow(d);
        if (d && N) {
          const soc = N.soc != null ? Math.round(N.soc) + " %" : "";
          out.now = d.charging ? `Lädt mit ${kw(N.pw)}${soc ? " · " + soc : ""}` : soc ? `Steht · ${soc}` : "Bereit";
          if (N.doneT) out.sub = `Fertig um ${N.doneT}`;
        }
      }
    } catch (_) { /* kein Messwert verfügbar */ }
    if (!out.now) { try { out.now = this._stDone(id) || ""; } catch (_) { /* kein Stand */ } }
    return out;
  }
  _mrHidden() { return this._mrGet("fh_mr_hide", []); }
  /* Fenster zu einem Modul (langes Drücken auf ein Symbol, nicht auf Start): schwebt unter dem Symbol, schiebt nichts weg */
  _mrCardHtml(list) {
    const m = list.find((x) => x.id === this._mrCard); if (!m) return "";
    const st = typeof modSt === "function" ? modSt(m) : null, S = st && STG[st] ? `<span class="mrcs ${STG[st].c}">${STG[st].t}</span>` : "";
    const v = typeof MV !== "undefined" && MV[m.id] ? `<span class="mrcv">v${esc(MV[m.id].v)}${MV[m.id].b ? " · Build " + MV[m.id].b : ""}</span>` : "";
    const L = this._mrLive(m.id), fav = this._mrFavs(list.map((x) => x.id)).includes(m.id), cat = this.constructor.MR_CATS[this._mrCat(m.id)][0];
    let msg = ""; try { const h = (this._hzHints() || []).find((x) => x.mod === m.id); if (h) msg = String(h.t || "").replace(/<[^>]*>/g, ""); } catch (_) { /* keine Hinweise */ }
    const kz = L.kz.length ? `<div class="mrckz">${L.kz.map((k) => `<div><small>${esc(k[0])}</small><strong>${esc(k[1])}</strong></div>`).join("")}</div>` : "";
    const ds = !msg && m.tag ? `<div class="mrcd">${esc(m.tag)}</div>` : "";
    return `<div class="mrcard" style="--c:${this._mrCol(m.id)}" role="dialog" aria-label="${esc(m.name)}"><div class="mrct">${this._mrDisc(m, 44)}<div><b>${esc(m.name)}</b><span>${m.n || m.num0 ? "Modul " + m.n + " · " : ""}${esc(cat)}</span></div><div class="mrcc">${S}${v}</div></div>${L.now ? `<div class="mrcn"><small>JETZT</small><strong>${esc(L.now)}</strong>${L.sub ? `<span class="mrcsub">${esc(L.sub)}</span>` : ""}</div>` : ""}${kz}${msg ? `<div class="mrcm"><i></i><span>${esc(msg)}</span></div>` : ""}${ds}<div class="mrcb"><button class="mrc1" data-act="mdgo" data-k="${esc(m.id)}">Öffnen</button><button class="mrc2" data-act="mdrfav" data-k="${esc(m.id)}" aria-pressed="${fav}">${fav ? "★ Favorit" : "☆ Favorit"}</button></div><div class="mrcf"><button data-act="mdrcset" data-k="${esc(m.id)}">${ic("sliders", 14)}Einstellungen</button><button data-act="mdrctm">${ic("tablet", 14)}Im Tablet-Modus</button><button data-act="mdrhide" data-k="${esc(m.id)}">${ic("eye", 14)}Ausblenden</button></div></div>`;
  }
  /* Fenster unter das Symbol setzen (fest, am Rand nach innen geschoben, Pfeil bleibt am Symbol): Halten-Fenster, Meldungen, Info */
  _mrPlace() {
    const sr = this.shadowRoot, c = sr && sr.querySelector(".mrcard"); if (!c) return;
    const f = c.dataset.for, k = this._mrCard;
    const t = f === "bell" ? sr.querySelector(".mrbell") : f === "info" ? sr.querySelector(".mrlgw") : [...sr.querySelectorAll(".mri,.mrm,.mrfv,.mrb")].find((e) => e.dataset.k === k && e.getBoundingClientRect().width);
    if (!t || !t.getBoundingClientRect().width) { c.style.visibility = "hidden"; return; }
    c.style.cssText += ";left:0;top:0;visibility:hidden";
    const o = c.getBoundingClientRect(), r = t.getBoundingClientRect(), W = window.innerWidth, w = c.offsetWidth, cx = r.left + r.width / 2;
    const left = f === "bell" ? Math.max(8, Math.min(W - w - 8, r.right - w)) : Math.max(8, Math.min(W - w - 8, cx - 60)), top = r.bottom + 10;
    c.style.left = (left - o.left) + "px"; c.style.top = (top - o.top) + "px"; c.style.setProperty("--ax", Math.max(14, Math.min(w - 28, cx - left - 7)) + "px"); c.style.visibility = "visible";
  }
  /* Kopfleiste und Rad bilden eine Fläche (wie im Entwurf): das Rad zieht in die Leiste, „Alle N“ wandert in die Knopfreihe oben.
     Wird nach jedem Neuaufbau von _kdApply aufgerufen; ohne Kopf-Szene bleibt das Rad unter der Leiste. */
  _mrDock(bar) {
    if (!bar) return;
    const nav = bar.nextElementSibling && bar.nextElementSibling.classList.contains("mrf") ? bar.nextElementSibling : bar.querySelector(":scope > .mrf");
    if (!nav || !this._mrOn()) { bar.classList.remove("mrin"); return; }
    if (nav.parentNode !== bar) bar.appendChild(nav);
    bar.classList.add("mrin");
    bar.classList.remove("mrfold");   /* der Banner klappt nicht mehr zusammen (ab 2026.12.3n45) */
    const sn0 = bar.previousElementSibling && bar.previousElementSibling.classList.contains("mrsn") ? bar.previousElementSibling : null; if (sn0) sn0.remove();
    if (this._mrIO) { this._mrIO.disconnect(); this._mrIO = null; this._mrSn = null; }
    this._mrPlace();
    const all = nav.querySelector(".mrall"), bell = nav.querySelector(".mrbell");
    if (all && !all.classList.contains("pillbtn")) {
      const ref = bar.querySelector('.pillbtn[data-act="mdst"]') || bar.querySelector(".pillbtn[data-act]");
      if (ref && ref.parentNode) { all.classList.add("pillbtn", "mrhd2"); ref.parentNode.insertBefore(all, ref); if (bell) ref.parentNode.insertBefore(bell, all);
        /* n49/n50: Labs und Store als eigene Kopf-Knöpfe (nur für Administratoren), vor der Glocke */
        if (this._admin() && !bar.querySelector(".mrlab")) {
          const mk = (cls, act, lab, gx, n) => { const x = document.createElement("button"); x.className = `pillbtn kc ${cls}`; x.setAttribute("data-act", act); x.setAttribute("aria-label", lab); x.title = lab; x.innerHTML = this._gx(gx, 20) + (n ? `<i class="sdot">${n}</i>` : ""); return x; };
          const nl = this._labCount ? this._labCount() : 0;
          const at = bell || all; at.parentNode.insertBefore(mk("mrlab", "labopen", "Labs: experimentelle Funktionen", "labs", nl), at); at.parentNode.insertBefore(mk("mrsto", "igopen", "Store: Integrationen und Dienste", "store", this._stoTodo ? this._stoTodo() : 0), at);
        }
      }
    }
    /* Leiste: aktives Modul in die Mitte rollen (beim Wechsel), sonst die bisherige Stelle behalten */
    const sc = nav.querySelector(".mrsc"), onb = sc && sc.querySelector(".mrb.on");
    if (sc) {
      if (this._mrCt !== this._mdActive() && onb) { sc.scrollLeft = onb.offsetLeft - sc.offsetLeft - sc.clientWidth / 2 + onb.offsetWidth / 2; this._mrCt = this._mdActive(); } else sc.scrollLeft = this._mrSL || 0;
      const av = () => {};   /* Pfeile am Rand entfallen seit n48: Wischen und Mausrad reichen */
      sc.addEventListener("scroll", () => { this._mrSL = sc.scrollLeft; av(); }, { passive: true });
      av(); setTimeout(av, 60); if (window.ResizeObserver) { if (this._mrRO) this._mrRO.disconnect(); this._mrRO = new ResizeObserver(av); this._mrRO.observe(sc); }
    }
    /* Logo mit „N“-Punkt (tippen: Info), Pfeile und Kategorie in der kompakten Leiste */
    const lg = bar.querySelector(".brand > .blogo");
    if (lg) { const w = document.createElement("button"); w.className = "mrlgw"; w.setAttribute("data-act", "mdrinfo"); w.setAttribute("aria-label", "Info zu Strom & Wärme"); lg.replaceWith(w); w.appendChild(lg); const i = document.createElement("i"); i.textContent = "N"; w.appendChild(i); }
    const bt = bar.querySelector(".brand > div:not(.mrlgw) > b");
    if (bt && !bar.querySelector(".mrar")) {
      const row = document.createElement("div"); row.className = "mrtr"; bt.replaceWith(row);
      const ar = (d) => { const x = document.createElement("button"); x.className = "mrar"; x.setAttribute("data-act", "mdrstep"); x.setAttribute("data-d", String(d)); x.setAttribute("aria-label", d < 0 ? "Vorheriges Modul" : "Nächstes Modul"); x.textContent = d < 0 ? "‹" : "›"; return x; };
      const c = document.createElement("span"); c.className = "mrcat"; const cur = this._mdList().find((m) => m.id === this._mdActive());
      c.textContent = cur && !cur.start ? `Modul ${cur.n} · ${this.constructor.MR_CATS[this._mrCat(cur.id)][0]}` : "";
      row.append(ar(-1), bt, ar(1), c);
    }
  }
  _mrStep(d) {
    const hid = this._mrHidden(), a = this._mdActive(), ids = this._mdList().filter((m) => !m.start && (!hid.includes(m.id) || m.id === a)).map((m) => m.id);
    let i = ids.indexOf(a); if (i < 0) i = Math.max(0, ids.indexOf(this._mrLast));
    const n = ids[Math.max(0, Math.min(ids.length - 1, i + d))];
    if (!n || n === a) return;
    this._stOpen = false; this._edit = false; this._mdActiveSet(n); this._render();
  }
  _mrBind() {
    const sr = this.shadowRoot; if (this._mrB || !sr) return; this._mrB = true;
    let x0 = null, y0 = 0;
    /* Klick nach langem Drücken schlucken (sonst öffnet das Modul sofort) */
    sr.addEventListener("click", (e) => { if (this._mrLPt && Date.now() - this._mrLPt < 800) { e.stopPropagation(); e.preventDefault(); } }, true);
    const shut = () => { this._mrCard = null; this._mrBell = false; this._mrInfo = false; this._render(); }, opn = () => this._mrCard || this._mrBell || this._mrInfo;
    sr.addEventListener("click", (e) => { if (opn() && Date.now() - (this._mrLPt || 0) > 800 && !(e.target.closest && e.target.closest(".mrcard,.mrbell,.mrlgw"))) shut(); else if (this._mrBell || this._mrInfo) { const g = e.target.closest && e.target.closest("[data-act=mdgo],[data-act=mver]"); if (g && e.target.closest(".mrcard")) { this._mrBell = false; this._mrInfo = false; } } });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && opn()) shut(); });
    window.addEventListener("scroll", () => { if (opn() && Date.now() - (this._mrLPt || 0) > 800) shut(); }, { passive: true });
    sr.addEventListener("contextmenu", (e) => { if (e.target.closest && e.target.closest(".mri,.mrm,.mrrb,.mrfv,.mrb")) e.preventDefault(); });
    /* Langes Drücken auf ein Bild: Karte; Ziehen eines Favoriten: Reihenfolge */
    let lp = null, d0 = null;
    const stop = () => { if (lp) { clearTimeout(lp); lp = null; } };
    sr.addEventListener("pointerdown", (e) => {
      const t = e.target.closest ? e.target.closest(".mri,.mrm,.mrrb,.mrfv,.mrb") : null; if (!t || e.button > 0) return;
      if (t.classList.contains("mrfv")) {
        const row = t.parentNode, k = t.dataset.k, cells = [...row.querySelectorAll(".mrfv")]; d0 = { t, row, k, x: e.clientX, i: cells.indexOf(t), cells, id: e.pointerId, moved: false };
        try { t.setPointerCapture(e.pointerId); } catch (_) { /* nicht möglich */ }
        this._dragging = true; return;
      }
      const k = t.dataset.k; if (!k || k === "st") return;
      stop(); lp = setTimeout(() => { lp = null; this._mrCard = k; this._mrLPt = Date.now(); this._render(); }, 550);
      d0 = { lx: e.clientX, ly: e.clientY, press: true };
    });
    sr.addEventListener("pointermove", (e) => {
      if (!d0) return;
      if (d0.press) { if (Math.abs(e.clientX - d0.lx) > 8 || Math.abs(e.clientY - d0.ly) > 8) { stop(); d0 = null; } return; }
      const dx = e.clientX - d0.x; if (Math.abs(dx) > 4) d0.moved = true; if (!d0.moved) return;
      d0.t.classList.add("drag"); d0.t.style.transform = `translateX(${dx}px)`;
      const c = d0.t.getBoundingClientRect(), mid = c.left + c.width / 2; let j = d0.i;
      d0.cells.forEach((o, n) => { if (o === d0.t) return; const r = o.getBoundingClientRect(), m2 = r.left + r.width / 2; if ((n > d0.i && mid > m2) || (n < d0.i && mid < m2)) j = n; });
      d0.j = j;
    });
    const up = () => {
      stop(); const d = d0; d0 = null; if (!d || d.press) return;
      this._dragging = false;
      if (d.t) { d.t.classList.remove("drag"); d.t.style.transform = ""; }
      if (d.moved && d.j != null && d.j !== d.i) { this._mrMove(d.k, d.j - d.i); this._mrLPt = Date.now(); } else this._render();
    };
    sr.addEventListener("pointerup", up); sr.addEventListener("pointercancel", () => { stop(); if (d0 && !d0.press) { this._dragging = false; if (d0.t) { d0.t.classList.remove("drag"); d0.t.style.transform = ""; } } d0 = null; });
    sr.addEventListener("keydown", (e) => {
      const t = e.target; if (!t || !t.classList || !t.classList.contains("mrfv") || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault(); const k = t.dataset.k; this._mrMove(k, e.key === "ArrowLeft" ? -1 : 1);
      requestAnimationFrame(() => { const n = this.shadowRoot && this.shadowRoot.querySelector(`.mrfv[data-k="${k}"]`); if (n) n.focus(); });
    });
    /* Wischen über das Rad: Zeiger-Ereignisse statt Touch (auf dem iPad meldet Safari sonst touchcancel). Der Klick danach wird geschluckt. */
    sr.addEventListener("pointerdown", (e) => { x0 = e.pointerType !== "touch" && e.target.closest && e.target.closest(".mrc") && e.isPrimary ? e.clientX : null; y0 = e.clientY; });
    /* Finger: Touch-Ereignisse hängen direkt am berührten Element (wird die Leiste neu gezeichnet, erreichen sie den Listener oben nicht mehr).
       Waagerechte Bewegung auf dem Rad gehört dem Rad: kein Seitenscrollen, keine Home-Assistant-Wischgeste. */
    sr.addEventListener("touchstart", (e) => {
      const t = e.target; if (!t.closest || !t.closest(".mrc") || e.touches.length !== 1) return;
      const sx = e.touches[0].clientX, sy = e.touches[0].clientY; let dx = 0, hz = false;
      const mv = (ev) => { const q = ev.touches[0]; if (!q) return; dx = q.clientX - sx; const dy = q.clientY - sy; if (!hz && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) hz = true; if (hz && ev.cancelable) ev.preventDefault(); };
      const off = () => { t.removeEventListener("touchmove", mv); t.removeEventListener("touchend", en); t.removeEventListener("touchcancel", off); };
      const en = () => { off(); if (hz && Math.abs(dx) > 40) { this._mrLPt = Date.now(); this._mrStep(dx < 0 ? 1 : -1); } };
      t.addEventListener("touchmove", mv, { passive: false }); t.addEventListener("touchend", en); t.addEventListener("touchcancel", off);
    }, { passive: true });
    sr.addEventListener("input", (e) => {
      const t = e.target; if (!t || !t.classList || !t.classList.contains("mrq")) return;
      this._mrQ = t.value; const q = t.value.trim().toLowerCase(), p = t.closest(".mrp"); if (!p) return;
      p.querySelectorAll(".mrrow").forEach((r) => { r.hidden = !!q && !(r.dataset.s || "").includes(q) || (this._mrF === "fav" && !r.querySelector('.mrst[aria-pressed="true"]')); });
      p.querySelectorAll(".mrcol").forEach((c) => { c.hidden = !c.querySelector(".mrrow:not([hidden])"); });
    });
    const swEnd = (e) => {
      if (x0 == null) return; const dx = e.clientX - x0, dy = Math.abs(e.clientY - y0); x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > dy * 1.5) { this._mrLPt = Date.now(); this._mrStep(dx < 0 ? 1 : -1); }
    };
    sr.addEventListener("pointerup", swEnd); sr.addEventListener("pointercancel", () => { x0 = null; });
  }
  _mrAct(a, b) {
    if (this._mrMobAct && this._mrMobAct(a, b)) return true;
    if (a === "mdrall") { this._mrAllOpen = !this._mrAllOpen; this._render(); return true; }
    if (a === "mdrstep") { this._mrStep(+b.dataset.d || 0); return true; }
    if (a === "mdrfav") {
      const ids = this._mdList().filter((m) => !m.start).map((m) => m.id), k = b.dataset.k; let f = this._mrFavs(ids);
      f = f.includes(k) ? f.filter((x) => x !== k) : [...f, k].slice(-3);
      this._mrSet("fh_mr_fav", f); this._render(); return true;
    }
    if (a === "mdrflt") { this._mrF = b.dataset.k || "all"; this._render(); return true; }
    if (a === "mdrsc") { const sc = this.shadowRoot.querySelector(".mrsc"); if (sc) sc.scrollBy({ left: (+b.dataset.d || 1) * sc.clientWidth * 0.7, behavior: "smooth" }); return true; }
    if (a === "mdrcx") { this._mrCard = null; this._render(); return true; }
    if (a === "mdrbell") { this._mrBell = !this._mrBell; this._mrInfo = false; this._mrCard = null; this._mrLPt = Date.now() - 600; this._render(); return true; }
    if (a === "mdrinfo") { this._mrInfo = !this._mrInfo; this._mrBell = false; this._mrCard = null; this._mrLPt = Date.now() - 600; this._render(); return true; }
    if (a === "mdrcset") { this._mrCard = null; this._stOpen = true; this._stA = b.dataset.k; this._stS = ""; this._modal = null; this._renderModal(); this._render(); return true; }
    if (a === "mdrctm") { this._mrCard = null; this._modal = { type: this._tmOn() ? "tmset" : "tmnorm" }; this._renderModal(); if (this._modal.type === "tmnorm" && this._admin()) this._tmAdminList(); this._render(); return true; }
    if (a === "mdrhide") { const k = b.dataset.k; this._mrCard = null; this._mrSet("fh_mr_hide", [...this._mrHidden().filter((x) => x !== k), k]); this._render(); return true; }
    if (a === "mdrshow") { this._mrSet("fh_mr_hide", []); this._render(); return true; }
    if (a === "mdrfmv") { this._mrMove(b.dataset.k, +b.dataset.d || 0); return true; }
    if (a === "mdroff") { try { localStorage.setItem("fh_mr_off", "1"); } catch (_) { /* Speicher gesperrt */ } this._mrAllOpen = false; this._render(); return true; }
    if (a === "mdron") { try { localStorage.removeItem("fh_mr_off"); } catch (_) { /* Speicher gesperrt */ } this._render(); return true; }
    return false;
  }
  _mrPanel(list, a) {
    const C = this.constructor.MR_CATS, fav = this._mrFavs(list.map((m) => m.id)), by = {}, q = (this._mrQ || "").trim().toLowerCase(), F = this._mrF || "all";
    let msg = []; try { msg = (this._hzHints() || []).map((h) => h.mod).filter(Boolean); } catch (_) { /* Hinweise noch nicht bereit */ }
    const keep = (m) => (!q || (m.name + " " + m.short + " modul " + m.n).toLowerCase().includes(q)) && (F === "fav" ? fav.includes(m.id) : F === "msg" ? msg.includes(m.id) : true);
    list.forEach((m) => { const c = this._mrCat(m.id); (by[c] = by[c] || []).push(m); });
    const star = (on) => `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="${on ? "#f6c453" : "none"}" stroke="#f6c453" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
    const row = (m) => `<div class="mrrow${m.id === a ? " on" : ""}" data-s="${esc((m.name + " " + m.short + " modul " + m.n).toLowerCase())}" style="--c:${this._mrCol(m.id)}"${keep(m) ? "" : " hidden"}><button class="mrrb" data-act="mdgo" data-k="${esc(m.id)}">${this._mrDisc(m, 30)}<span><b>${esc(m.short)}</b><small>${m.n || m.num0 ? "Modul " + m.n : "Eigenes Modul"}</small></span></button><button class="mrst" data-act="mdrfav" data-k="${esc(m.id)}" aria-pressed="${fav.includes(m.id)}" aria-label="Favorit">${star(fav.includes(m.id))}</button></div>`;
    const col = (c) => by[c] ? `<div class="mrcol" style="--c:${C[c][1]}"${by[c].some(keep) ? "" : " hidden"}><div class="mrch"><i></i>${C[c][0]}</div>${by[c].map(row).join("")}</div>` : "";
    const dots = Array.from({ length: 6 }, (_, i) => `<circle cx="${i % 2 ? 11 : 3}" cy="${4 + Math.floor(i / 2) * 7}" r="2" fill="currentColor"/>`).join("");
    const favs = fav.map((k) => list.find((m) => m.id === k)).filter(Boolean);
    const favRow = favs.length ? `<div class="mrfh">FAVORITEN <span>· halten und ziehen zum Sortieren (oder Pfeiltasten)</span></div><div class="mrfr">${favs.map((m, i) => `<div class="mrfv" tabindex="0" role="button" data-k="${esc(m.id)}" aria-label="${esc(m.name)}, Platz ${i + 1}, mit Pfeiltasten verschieben" style="--c:${this._mrCol(m.id)}"><svg class="mrhd" width="14" height="22" viewBox="0 0 14 22" aria-hidden="true">${dots}</svg><b class="mrfn">${i + 1}</b>${this._mrDisc(m, 36)}<span>${esc(m.short)}</span></div>`).join("")}</div>` : "";
    const chip = (k, t) => `<button class="mrchp${F === k ? " on" : ""}" data-act="mdrflt" data-k="${k}" aria-pressed="${F === k}">${t}</button>`;
    const hidN = this._mrHidden().filter((k) => list.some((m) => m.id === k)).length;
    return `<div class="mrp">${hidN ? `<div class="mrhn">${hidN} ${hidN === 1 ? "Modul ist" : "Module sind"} in der Leiste ausgeblendet · <button data-act="mdrshow">Alle einblenden</button></div>` : ""}<div class="mrph"><input class="mrq" type="search" placeholder="Modul suchen …" value="${esc(this._mrQ || "")}" aria-label="Modul suchen" autocomplete="off">${chip("all", "Alle")}${chip("fav", "★ Favoriten")}${chip("msg", "Mit Meldung")}<span class="mrsp"></span><button class="btn2" data-act="mdroff">Leiste wie bisher</button></div>${favRow}<div class="mrcols">${["haus", "energie", "mobil", "draussen", "sicher", "mehr"].map(col).join("")}</div><div class="mrpx">${this._mrExtra()}</div></div>`;
  }
  /* Flache Modulleiste (ab 2026.12.3n43, ersetzt das Rad): Start, Favoriten mit Stern und alle Module nebeneinander; Namen bis zu zwei Zeilen */
  _mrBar() {
    const all = this._mdList(), a = this._mdActive(), hid = this._mrHidden(), full = all.filter((m) => !m.start), list = full.filter((m) => !hid.includes(m.id) || m.id === a), ids = list.map((m) => m.id);
    if (!list.length) return "";
    this._mrBind();
    const on = ids.indexOf(a) >= 0; if (on) this._mrLast = a;
    let H = []; try { H = this._hzHints() || []; } catch (_) { /* Hinweise noch nicht bereit */ }
    const dot = {}; H.forEach((h) => { if (h.mod && !dot[h.mod]) dot[h.mod] = h.c === "bad" ? "#ff6b5e" : h.c === "wa" ? "#ffb020" : "#4da3ff"; });
    const b = (m, sz, star) => `<button class="mrb${m.id === a ? " on" : ""}" style="--c:${this._mrCol(m.id)}" data-act="mdgo" data-k="${esc(m.id)}" title="${esc(m.name)}">${this._mrDisc(m, m.id === a ? 58 : sz)}${dot[m.id] ? `<i class="mrdt" style="background:${dot[m.id]}"></i>` : ""}<span>${star ? "★ " : ""}${esc(m.short)}</span></button>`;
    const hasSt = all.some((m) => m.start) && this._hzOn();
    const startB = hasSt ? `<button class="mrb st${a === "st" ? " on" : ""}" style="--c:#4da3ff" data-act="mdgo" data-k="st" title="Startseite"><span class="mrd" style="--c:#4da3ff;width:${a === "st" ? 58 : 50}px;height:${a === "st" ? 58 : 50}px">${this._gx("house", a === "st" ? 45 : 39) || ic("home", 18)}</span><span>Start</span></button><i class="mrsp"></i>` : "";
    const fav = this._mrFavs(ids).map((k) => list.find((m) => m.id === k)).filter(Boolean);
    const favB = fav.length ? `<span class="mrfl">FAVORITEN</span>${fav.map((m) => b(m, 44, true)).join("")}<i class="mrsp"></i>` : "";
    const bell = `<button class="pillbtn kc mrbell${this._mrBell ? " on" : ""}" data-act="mdrbell" aria-label="Meldungen${H.length + this._n2Extra().length ? ": " + (H.length + this._n2Extra().length) : ""}" aria-expanded="${!!this._mrBell}"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z M10 21h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${H.length + this._n2Extra().length ? `<em>${H.length + this._n2Extra().length}</em>` : ""}</button>`;
    const right = `<div class="mrx">${bell}<button class="mrall${this._mrAllOpen ? " on" : ""}" data-act="mdrall" aria-expanded="${!!this._mrAllOpen}">${ic("puzzle", 16)}<span>Alle ${full.length}</span></button></div>`;
    return `<nav class="mrf" aria-label="Module">${startB}${favB}<div class="mrscw"><div class="mrsc">${list.map((m) => b(m, 50)).join("")}</div></div>${right}</nav>${this._mrCard ? this._mrCardHtml(list) : ""}${this._mrBell ? this._mrBellHtml(H, list) : ""}${this._mrInfo ? this._mrInfoHtml() : ""}${this._mrAllOpen ? this._mrPanel(full, a) : ""}`;
  }
  _mrBellHtml(H, list) {
    const col = { bad: "#ff6b5e", wa: "#ffb020", in: "#4da3ff" };
    const rows = H.slice(0, 6).map((h) => { const m = h.mod && list.find((x) => x.id === h.mod), c = col[h.c] || "#3ddc97"; return `<button class="mrms" style="--c:${c}" data-act="mdgo" data-k="${esc(m ? m.id : "st")}"><b>${esc(String(h.src || (m ? m.short : "Hinweis")).toUpperCase())}</b><span>${String(h.t || "").replace(/<[^>]*>/g, "")}</span></button>`; }).join("");
    const X = this._n2Extra(), xr = X.map((h) => `<button class="mrms" style="--c:${h.farbe}" data-act="${h.act}" data-k="${esc(h.k)}"><b>${esc(String(h.quelle).toUpperCase())}</b><span>${esc(h.text)}${h.knopf ? ` · <u>${esc(h.knopf)}</u>` : ""}</span></button>`).join("");
    return `<div class="mrcard mrpop mrbp" data-for="bell" style="--c:#ffb020" role="dialog" aria-label="Meldungen"><h4>${H.length + X.length ? "MELDUNGEN · " + (H.length + X.length) : "MELDUNGEN"}</h4>${rows}${xr}${rows || xr ? "" : `<div class="mrcd">Alles in Ordnung, keine Meldung.</div>`}${H.length ? `<button class="mrmlnk" data-act="mdgo" data-k="st">Alle Hinweise auf der Startseite ›</button>` : ""}</div>`;
  }
  _mrInfoHtml() {
    const sr = this.shadowRoot, br = sr && sr.querySelector("#main .bar .brand"), t = (q) => { const e = br && br.querySelector(q); return e ? e.textContent.replace(/\s+/g, " ").trim() : ""; };
    const rows = [["Version", t(".nxv") ? "NEXT " + t(".nxv") : ""], ["Modul", [t(".mvb").replace("▾", "").trim(), t(".stb")].filter(Boolean).join(" · ")], ["Zugang", t(".nxm")], ["Entwickler", t(".kdsig")]].filter((r) => r[1]);
    return `<div class="mrcard mrpop mrip" data-for="info" style="--c:#4da3ff" role="dialog" aria-label="Info"><h4>STROM &amp; WÄRME</h4>${rows.map((r) => `<div class="mrir"><span>${r[0]}</span><b>${esc(r[1])}</b></div>`).join("")}<button class="mrmlnk" data-act="mver" data-k="">Änderungen ansehen ›</button></div>`;
  }
