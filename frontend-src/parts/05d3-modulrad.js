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
  _mrCol(id) { const k = this.constructor.KD && this.constructor.KD[id]; return k ? k[1] : "#60a5fa"; }
  _mrCat(id) { return this.constructor.MR_CAT[id] || "mehr"; }
  _mrDisc(m, sz) {
    const g = this._gxAlt ? this._gxAlt(m.icon) : null, x = g ? this._gx(g, sz - 12) : "";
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
  /* Fenster unter das gehaltene Symbol setzen (fest, am Rand nach innen geschoben, Pfeil bleibt am Symbol) */
  _mrPlace() {
    const sr = this.shadowRoot, c = sr && sr.querySelector(".mrcard"); if (!c) return;
    const k = this._mrCard, t = [...sr.querySelectorAll(".mri,.mrm,.mrfv")].find((e) => e.dataset.k === k && e.getBoundingClientRect().width); if (!t) { c.style.visibility = "hidden"; return; }
    c.style.cssText += ";left:0;top:0;visibility:hidden";
    const o = c.getBoundingClientRect(), r = t.getBoundingClientRect(), W = window.innerWidth, w = c.offsetWidth, cx = r.left + r.width / 2;
    const left = Math.max(8, Math.min(W - w - 8, cx - 60)), top = r.bottom + 10;
    c.style.left = (left - o.left) + "px"; c.style.top = (top - o.top) + "px"; c.style.setProperty("--ax", Math.max(14, Math.min(w - 28, cx - left - 7)) + "px"); c.style.visibility = "visible";
  }
  /* Kopfleiste und Rad bilden eine Fläche (wie im Entwurf): das Rad zieht in die Leiste, „Alle N“ wandert in die Knopfreihe oben.
     Wird nach jedem Neuaufbau von _kdApply aufgerufen; ohne Kopf-Szene bleibt das Rad unter der Leiste. */
  _mrDock(bar) {
    if (!bar) return;
    const nav = bar.nextElementSibling && bar.nextElementSibling.classList.contains("mrw") ? bar.nextElementSibling : bar.querySelector(":scope > .mrw");
    if (!nav || !this._mrOn()) { bar.classList.remove("mrin"); return; }
    if (nav.parentNode !== bar) bar.appendChild(nav);
    bar.classList.add("mrin");
    /* Rad beim Scrollen einklappen: ein Marker über dem Banner zeigt, ob die Seite nach oben weggescrollt ist (funktioniert mit jedem Scroll-Container) */
    bar.classList.toggle("mrfold", !!this._mrFold);
    let sn = bar.previousElementSibling && bar.previousElementSibling.classList.contains("mrsn") ? bar.previousElementSibling : null;
    if (!sn && bar.parentNode) { sn = document.createElement("i"); sn.className = "mrsn"; sn.setAttribute("aria-hidden", "true"); bar.parentNode.insertBefore(sn, bar); }
    if (sn && window.IntersectionObserver && this._mrSn !== sn) {
      if (this._mrIO) this._mrIO.disconnect();
      this._mrSn = sn;
      this._mrIO = new IntersectionObserver((es) => {
        const out = !es[es.length - 1].isIntersecting, b = this.shadowRoot && this.shadowRoot.querySelector("#main .bar.mrin");
        if (!b || out === !!this._mrFold || Date.now() - (this._mrCT || 0) < 350) return;   /* kurze Sperre gegen Hin- und Herspringen */
        this._mrFold = out; this._mrCT = Date.now(); b.classList.toggle("mrfold", out);
      });
      this._mrIO.observe(sn);
    }
    this._mrPlace();
    const all = nav.querySelector(".mrall");
    if (all && !all.classList.contains("pillbtn")) {
      const ref = bar.querySelector('.pillbtn[data-act="mdst"]') || bar.querySelector(".pillbtn[data-act]");
      if (ref && ref.parentNode) { all.classList.add("pillbtn", "mrhd2"); ref.parentNode.insertBefore(all, ref); }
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
    sr.addEventListener("click", (e) => { if (this._mrCard && Date.now() - (this._mrLPt || 0) > 800 && !(e.target.closest && e.target.closest(".mrcard"))) { this._mrCard = null; this._render(); } });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && this._mrCard) { this._mrCard = null; this._render(); } });
    window.addEventListener("scroll", () => { if (this._mrCard && Date.now() - (this._mrLPt || 0) > 800) { this._mrCard = null; this._render(); } }, { passive: true });
    sr.addEventListener("contextmenu", (e) => { if (e.target.closest && e.target.closest(".mri,.mrm,.mrrb,.mrfv")) e.preventDefault(); });
    /* Langes Drücken auf ein Bild: Karte; Ziehen eines Favoriten: Reihenfolge */
    let lp = null, d0 = null;
    const stop = () => { if (lp) { clearTimeout(lp); lp = null; } };
    sr.addEventListener("pointerdown", (e) => {
      const t = e.target.closest ? e.target.closest(".mri,.mrm,.mrrb,.mrfv") : null; if (!t || e.button > 0) return;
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
    if (a === "mdrall") { this._mrAllOpen = !this._mrAllOpen; this._render(); return true; }
    if (a === "mdrstep") { this._mrStep(+b.dataset.d || 0); return true; }
    if (a === "mdrfav") {
      const ids = this._mdList().filter((m) => !m.start).map((m) => m.id), k = b.dataset.k; let f = this._mrFavs(ids);
      f = f.includes(k) ? f.filter((x) => x !== k) : [...f, k].slice(-3);
      this._mrSet("fh_mr_fav", f); this._render(); return true;
    }
    if (a === "mdrflt") { this._mrF = b.dataset.k || "all"; this._render(); return true; }
    if (a === "mdrcx") { this._mrCard = null; this._render(); return true; }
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
  _mrBar() {
    const all = this._mdList(), a = this._mdActive(), hid = this._mrHidden(), full = all.filter((m) => !m.start), list = full.filter((m) => !hid.includes(m.id) || m.id === a), ids = list.map((m) => m.id);
    if (!list.length) return "";
    this._mrBind();
    let ai = ids.indexOf(a); const on = ai >= 0;
    if (on) this._mrLast = a; else ai = Math.max(0, ids.indexOf(this._mrLast));
    const cur = list[ai], cx = 320, R = 420, cy = 62 + R, step = 9, P = (g, r) => [cx + r * Math.sin(g * Math.PI / 180), cy - r * Math.cos(g * Math.PI / 180)];
    const acc = this._mrCol(cur.id);
    let arcs = "";
    list.forEach((m, i) => { const g = (i - ai) * step; if (Math.abs(g) > 40) return; const p0 = P(g - step * .45, R + 42), p1 = P(g + step * .45, R + 42); arcs += `<path d="M${p0[0].toFixed(1)},${p0[1].toFixed(1)} A${R + 42},${R + 42} 0 0 1 ${p1[0].toFixed(1)},${p1[1].toFixed(1)}" fill="none" stroke="${this._mrCol(m.id)}" stroke-width="5" stroke-linecap="round"/>`; });
    const svg = `<svg class="mrsv" width="640" height="176" viewBox="0 0 640 176" aria-hidden="true"><circle class="mrring" cx="${cx}" cy="${cy}" r="${R}"/><circle class="mrol" cx="${cx}" cy="${cy}" r="${R + 48}"/><circle class="mrol" cx="${cx}" cy="${cy}" r="${R - 48}"/>${arcs}<path d="M${cx - 9},0 h18 l-9,10z" fill="${acc}"/></svg>`;
    let items = "";
    list.forEach((m, i) => {
      const d = i - ai; if (Math.abs(d) > 3) return;
      const sz = d === 0 && on ? 84 : d === 0 ? 56 : Math.abs(d) <= 2 ? 56 : 48, p = P(d * step, R);
      items += `<button class="mri${d === 0 && on ? " on" : ""}" style="left:${p[0].toFixed(0)}px;top:${(p[1] - sz / 2).toFixed(0)}px" data-act="mdgo" data-k="${esc(m.id)}" title="${esc(m.name)}">${this._mrDisc(m, d === 0 && on ? 84 : sz)}${d === 0 && on ? "" : `<span class="mrn">${esc(m.short)}</span>`}</button>`;
    });
    const arr = (d, g) => { const p = P(g, R); return `<button class="mra" style="left:${(p[0] - 17).toFixed(0)}px;top:${(p[1] - 17).toFixed(0)}px" data-act="mdrstep" data-d="${d}" aria-label="${d < 0 ? "Vorheriges" : "Nächstes"} Modul"><svg width="12" height="16" viewBox="0 0 12 16" aria-hidden="true"><path d="${d < 0 ? "M8 2 L3 8 L8 14" : "M4 2 L9 8 L4 14"}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`; };
    const catN = this.constructor.MR_CATS[this._mrCat(cur.id)][0].toUpperCase();
    const chip = `<span class="mrchip" style="--c:${acc}">${on ? `${cur.n || cur.num0 ? "MODUL " + cur.n : "EIGENES MODUL"} · ${esc(catN)}` : "MODUL WÄHLEN"}</span>`;
    const fav = this._mrFavs(ids).map((k) => list.find((m) => m.id === k)).filter(Boolean);
    const rec = this._mrGet("fh_mr_recent", []).map((k) => list.find((m) => m.id === k)).filter((m) => m && m.id !== a).slice(0, 2);
    const hasSt = all.some((m) => m.start) && this._hzOn();
    const grp = (t, inner, cls) => inner ? `<div class="mrg ${cls || ""}"><div class="mrgl">${t}</div><div class="mrgm">${inner}</div></div>` : "";
    const startB = hasSt ? `<button class="mrm" data-act="mdgo" data-k="st" title="Startseite"><span class="mrd" style="--c:#4da3ff;width:34px;height:34px">${this._gx("house", 22) || ic("home", 18)}</span><span>Start</span></button>` : "";
    const left = `<div class="mrl"><div class="mrr2">${grp("START", startB, "st")}${grp("ZULETZT", rec.map((m) => this._mrMini(m)).join(""))}</div>${grp("FAVORITEN", fav.map((m) => this._mrMini(m)).join(""))}</div>`;
    const right = `<div class="mrx"><button class="mrall${this._mrAllOpen ? " on" : ""}" data-act="mdrall" aria-expanded="${!!this._mrAllOpen}">${ic("puzzle", 16)}<span>Alle ${full.length}</span></button>${this._mrMsgs(list)}</div>`;
    return `<nav class="mrw" aria-label="Module">${left}<div class="mrc">${svg}${items}${arr(-1, -4.3 * step)}${arr(1, 4.3 * step)}${chip}</div>${right}</nav>${this._mrCard ? this._mrCardHtml(list) : ""}${this._mrAllOpen ? this._mrPanel(full, a) : ""}`;
  }
