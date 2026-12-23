  /* ================= Modulleiste auf dem Handy (nur next, ab 2026.12.3n51) =================
     Kopf wie am Desktop in einer Fläche: Logo mit „N“, Modulname mit Beschreibung, rechts Glocke und „⋯“.
     Darunter Reiter „★ Favoriten“, „Zuletzt“, „Alle N“ und die passende Leiste zum Wischen, unten das Wasserzeichen.
     „⋯“ öffnet eine Kachelfläche mit allen übrigen Kopf-Knöpfen (Einstellungen, Sponsor, Labs, Store, Support, E-Mail …).
     Nicht im Tablet-Modus und nicht, wenn „Leiste wie bisher“ gewählt ist. Es wird nichts geschaltet. */
  _mrMob() { return !!this._narrow && !(this._tmOn && this._tmOn()) && !this._mrOff(); }
  _mrTabGet(favN) { let t = ""; try { t = swLS.getItem("fh_mr_tab") || ""; } catch (_) { /* Speicher gesperrt */ } return ["fav", "rec", "all"].includes(t) ? t : favN ? "fav" : "all"; }
  _mrMobBar() {
    const all = this._mdList(), a = this._mdActive(), hid = this._mrHidden(), full = all.filter((m) => !m.start), list = full.filter((m) => !hid.includes(m.id) || m.id === a), ids = list.map((m) => m.id);
    if (!list.length) return "";
    this._mrBind();
    let H = []; try { H = this._hzHints() || []; } catch (_) { /* Hinweise noch nicht bereit */ }
    const dot = {}; H.forEach((h) => { if (h.mod && !dot[h.mod]) dot[h.mod] = h.c === "bad" ? "#ff6b5e" : h.c === "wa" ? "#ffb020" : "#4da3ff"; });
    const favIds = this._mrFavs(ids), tab = this._mrTabGet(favIds.length);
    const b = (m, star) => `<button class="mrb${m.id === a ? " on" : ""}" style="--c:${this._mrCol(m.id)}" data-act="mdgo" data-k="${esc(m.id)}" title="${esc(m.name)}">${this._mrDisc(m, m.id === a ? 54 : 46)}${dot[m.id] ? `<i class="mrdt" style="background:${dot[m.id]}"></i>` : ""}<span>${star ? "★ " : ""}${esc(m.short)}</span></button>`;
    const hasSt = all.some((m) => m.start) && this._hzOn();
    const startB = hasSt ? `<button class="mrb st${a === "st" ? " on" : ""}" style="--c:#4da3ff" data-act="mdgo" data-k="st" title="Startseite"><span class="mrd" style="--c:#4da3ff;width:${a === "st" ? 54 : 46}px;height:${a === "st" ? 54 : 46}px">${this._gx("house", a === "st" ? 42 : 36) || ic("home", 18)}</span><span>Start</span></button><i class="mrsp"></i>` : "";
    const by = (k) => list.find((m) => m.id === k), isF = (m) => favIds.includes(m.id);
    let row = "", empty = "";
    if (tab === "fav") {
      const f = favIds.map(by).filter(Boolean), cur = by(a);
      row = startB + f.map((m) => b(m, true)).join("") + (cur && !isF(cur) ? `<i class="mrsp"></i>${b(cur, false)}` : "");
      if (!f.length) empty = "Noch keine Favoriten · Modul lange drücken und „☆ Favorit“ wählen";
    } else if (tab === "rec") {
      const r = [a, ...this._mrGet("fh_mr_recent", [])].filter((k, i, s) => k !== "st" && s.indexOf(k) === i).map(by).filter(Boolean).slice(0, 7);
      row = startB + r.map((m) => b(m, isF(m))).join("");
      if (!r.length) empty = "Hier erscheinen die Module, die du zuletzt geöffnet hast";
    } else row = startB + list.map((m) => b(m, isF(m))).join("");
    const t = (k, lab) => `<button class="mrtb${tab === k ? " on" : ""}" data-act="mdrtab" data-v="${k}" role="tab" aria-selected="${tab === k}">${lab}</button>`;
    const bell = `<button class="pillbtn kc mrbell${this._mrBell ? " on" : ""}" data-act="mdrbell" aria-label="Meldungen${H.length + this._n2Extra().length ? ": " + (H.length + this._n2Extra().length) : ""}" aria-expanded="${!!this._mrBell}"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z M10 21h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${H.length + this._n2Extra().length ? `<em>${H.length + this._n2Extra().length}</em>` : ""}</button>`;
    const more = `<button class="pillbtn kc mrmo${this._mrMore ? " on" : ""}" data-act="mdrmore" aria-label="Mehr: Einstellungen, Sponsor, Labs, Store, Support" aria-expanded="${!!this._mrMore}"><b aria-hidden="true">⋯</b></button>`;
    return `<nav class="mrf mrfm" aria-label="Module"><div class="mrhb">${bell}${more}</div><div class="mrtabs" role="tablist">${t("fav", "★ Favoriten")}${t("rec", "Zuletzt")}${t("all", "Alle " + full.length)}</div><div class="mrscw"><div class="mrsc">${row}${empty ? `<span class="mrem">${esc(empty)}</span>` : ""}</div></div><div class="mrwm" aria-hidden="true">${this._mrWm()}</div></nav>${this._mrCard ? this._mrCardHtml(list) : ""}${this._mrBell ? this._mrBellHtml(H, list) : ""}${this._mrInfo ? this._mrInfoHtml() : ""}`;
  }
  /* Wasserzeichen „STROM & WÄRME“ wie am Desktop, feste Größe fürs Handy */
  _mrWm() {
    const u = "mrwm" + Math.random().toString(36).slice(2, 7), w = 236, fs = 10.5, h = fs + 4;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="${u}g" x1="0" x2="1"><stop offset="0" stop-color="#fde68a"/><stop offset=".45" stop-color="#fbbf24"/><stop offset=".62" stop-color="#fb923c"/><stop offset="1" stop-color="#f87171"/></linearGradient><linearGradient id="${u}l" x1="0" x2="1"><stop offset="0" stop-color="#fbbf24" stop-opacity="0"/><stop offset="1" stop-color="#fbbf24" stop-opacity=".9"/></linearGradient><linearGradient id="${u}r" x1="0" x2="1"><stop offset="0" stop-color="#f87171" stop-opacity=".9"/><stop offset="1" stop-color="#f87171" stop-opacity="0"/></linearGradient></defs><rect x="0" y="${h / 2 - .5}" width="${w * .17}" height="1" fill="url(#${u}l)"/><rect x="${w * .83}" y="${h / 2 - .5}" width="${w * .17}" height="1" fill="url(#${u}r)"/><text x="${w / 2}" y="${fs}" text-anchor="middle" font-family="Roboto,Arial,sans-serif" font-weight="600" font-size="${fs}" letter-spacing="${(fs * .29).toFixed(1)}" fill="url(#${u}g)" fill-opacity=".55" stroke="url(#${u}g)" stroke-width=".4">STROM <tspan font-weight="300">&amp;</tspan> WÄRME</text></svg>`;
  }
  _mrMobAct(a, b) {
    if (a === "mdrtab") { try { swLS.setItem("fh_mr_tab", b.dataset.v || "all"); } catch (_) { /* Speicher gesperrt */ } this._mrCt = null; this._mrSL = 0; this._render(); return true; }
    if (a === "mdrmore") { this._mrMore = !this._mrMore; this._mrBell = false; this._mrInfo = false; this._mrCard = null; this._render(); return true; }
    return false;
  }
  /* Alle übrigen Knöpfe des Kopfs als Liste [Aktion, Symbol, Name, Zahl, Klasse] – für „⋯“ und das Blatt „Mehr“ */
  _mrMehr(bar) {
    const T = [];
    const add = (act, gx, lab, n, cls) => { if (!T.some((x) => x[0] === act)) T.push([act, gx, lab, n || 0, cls || ""]); };
    const has = (act) => [...bar.querySelectorAll(`[data-act="${act}"]`)].find((e) => !e.closest(".mrfm,.mrhb,.brand"));   /* Kopf-Knöpfe: in .barR oder (Startseite) direkt im Kopf */
    if (this._n2H && this._n2H()) add("n2suche", "search", "Suchen");   /* next2 N2.6 */
    if (has("mdst")) add("mdst", "tune", "Einstellungen");
    if (has("tmopen")) add("tmopen", "tablet", "Tablet-Modus");
    const sp = has("spnopen"); if (sp) { const bl = sp.querySelector(".bl"); add("spnopen", "star", "Sponsor" + (bl && bl.textContent.trim() ? " " + bl.textContent.trim() : ""), 0, sp.classList.contains("gold") ? "gold" : ""); }
    if (this._admin()) { add("labopen", "labs", "Labs", this._labCount ? this._labCount() : 0); add("igopen", "store", "Store", this._stoTodoJetzt()); }
    if (this._admin()) add("fcxopen", "search", "Fehler-Check");   /* N17 */
    if (has("supopen")) add("supopen", "chat", "Support");
    if (has("supmail")) add("supmail", "mail", "E-Mail");
    if (has("edit")) add("edit", "pencil", "Anpassen");
    return T;
  }
  /* Kopf fürs Handy umbauen: wird nach jedem Neuaufbau aus _kdApply aufgerufen */
  _mrMobDock(bar) {
    if (!bar) return;
    const nav = bar.nextElementSibling && bar.nextElementSibling.classList.contains("mrfm") ? bar.nextElementSibling : bar.querySelector(":scope > .mrfm");
    if (!nav || !this._mrMob()) { bar.classList.remove("mrmob"); return; }
    if (nav.parentNode !== bar) bar.appendChild(nav);
    bar.classList.add("mrmob");
    if (this._edit || (bar.parentNode && bar.parentNode.querySelector(":scope > .n2edf"))) this._n2EdFuss(bar);   /* nur beim Anpassen, die Methode liegt im Nachladepaket; N6.7c: „Fertig“ beim Anpassen */
    /* Logo mit „N“-Punkt (tippen: Info) */
    const lg = bar.querySelector(".brand > .blogo");
    if (lg) { const w = document.createElement("button"); w.className = "mrlgw"; w.setAttribute("data-act", "mdrinfo"); w.setAttribute("aria-label", "Info zu Strom & Wärme"); lg.replaceWith(w); w.appendChild(lg); const i = document.createElement("i"); i.textContent = "N"; w.appendChild(i); }
    /* Unterzeile: „Modul 19 · Beschreibung“ */
    const bd = bar.querySelector(".brand > div:not(.mrlgw)");
    if (bd && !bd.querySelector(".mrsub")) {
      const cur = this._mdList().find((m) => m.id === this._mdActive()), tg = bd.querySelector(".tag");
      const s = document.createElement("small"); s.className = "mrsub";
      s.textContent = [cur && !cur.start && (cur.n) ? "Modul " + cur.n : "", tg ? tg.textContent.trim() : ""].filter(Boolean).join(" · ");
      if (s.textContent) bd.appendChild(s);
    }
    /* Glocke und „⋯“ in die erste Zeile */
    const hb = nav.querySelector(".mrhb"), br = bar.querySelector(".brand");
    if (hb && br) br.after(hb);
    bar.querySelectorAll(".mrbell > svg:not(.gx)").forEach((e) => this._kdIco(e, "bell"));
    this._mrPlace();
    /* Leiste: aktives Modul beim Wechsel in die Mitte rollen, sonst die Stelle behalten */
    const sc = nav.querySelector(".mrsc"), onb = sc && sc.querySelector(".mrb.on");
    if (sc) {
      if (this._mrCt !== this._mdActive() && onb) { sc.scrollLeft = onb.offsetLeft - sc.offsetLeft - sc.clientWidth / 2 + onb.offsetWidth / 2; this._mrSL = sc.scrollLeft; this._mrCt = this._mdActive(); }   /* Stelle gleich merken: ein Neuaufbau vor dem Scroll-Ereignis setzte sie sonst auf 0 zurück */ else sc.scrollLeft = this._mrSL || 0;
      sc.addEventListener("scroll", () => { this._mrSL = sc.scrollLeft; }, { passive: true });
    }
    /* „Mehr“: Kachelfläche unter dem Kopf mit den übrigen Kopf-Knöpfen */
    const old = bar.parentNode && bar.parentNode.querySelector(":scope > .mrmore2"); if (old) old.remove();
    if (!this._mrMore) return;
    const T = this._mrMehr(bar);
    const sh = document.createElement("div"); sh.className = "mrmore2"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "Mehr");
    sh.innerHTML = `<h4>MEHR</h4><div class="mrmg" style="--n:${T.length <= 6 ? 3 : 4}">${T.map(([act, gx, lab, n, cls]) => `<button class="mrmk ${cls}" data-act="${act}">${this._gx(gx, 30) || ic(gx, 26)}<span>${esc(lab)}</span>${n ? `<i class="sdot">${n}</i>` : ""}</button>`).join("")}</div>`;
    sh.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("[data-act]")) this._mrMore = false; });
    bar.after(sh);
    sh.style.cssText = `position:sticky;z-index:7;top:calc(env(safe-area-inset-top,0px) + ${bar.offsetHeight + 8}px)`;   /* N6.7c: auch nach dem Scrollen unter dem Kopf zu sehen */
  }
