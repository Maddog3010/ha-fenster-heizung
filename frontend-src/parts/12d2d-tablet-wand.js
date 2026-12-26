  /* ================= next2 N13b: Tablet-Wand =================
     Startseite des Tablet-Modus als Übersicht aus ein paar Metern Abstand: Uhr und Wetter, Haus-Puls mit Lage-Satz und Haus nach Wetter,
     Dringendes, „Heute im Haus“ aus dem Hausplan und die Räume. Die Modulkacheln gibt es weiter (Einstellungen → Gerät → Startseite). */
  _tm2WandAn() {
    const s = this._tmC().start; if (s === "tiles" || !(this._n2H && this._n2H())) return false;
    if (s === "wand") return true;
    let max = ""; try { max = this._mqStrip ? this._mqStrip() : ""; } catch (_) { /* egal */ } return !max;   /* automatisch: Wer sich mit Sponsor Max eine eigene Leiste gebaut hat, behält sie */
  }
  _tm2WdWetter() {
    const o = this._out(), id = this._hzWxId && this._hzWxId(), w = o.w || (id && this._hass.states[id] ? this._hass.states[id].state : ""), wx = (WX[w] || ["", ""])[1];
    const t = [o.t != null ? `${num(o.t, 0)} °C` : "", wx].filter(Boolean).join(" · ");
    let warn = ""; try { const h = this._hzVis(this._hzHints()).find((x) => x.mod === "wx"); if (h) warn = String(h.t); } catch (_) { /* Hinweise noch nicht da */ }
    return (t ? `<span class="tmwdc" style="--c:var(--sw-info)"><i></i>${esc(t)}</span>` : "") + (warn ? `<span class="tmwdc" style="--c:var(--sw-warnung)"><i></i>${warn}</span>` : "");
  }
  _tm2WdPuls(vis) {
    const L = this._hzLevel(vis), D = this._pnStand(), P = this._n2Lade("plan", 0), col = L.z === "bad" ? "schlecht" : L.n ? "warnung" : "gut";
    const chip = L.n ? `${L.n} ${L.n === 1 ? "Hinweis" : "Hinweise"}` : "Haus-Puls ruhig";
    const satz = D && D.bereit && !D.stopp && D.satz ? D.satz : P && P.satz ? P.satz : "";
    let W = ""; try { const n = this._enNow(); if (n) W = [["pvRoof", wfmt(n.pv), "sonne", "Sonne"], ["house", wfmt(n.house), "info", "Haus"], ...(n.hasBat && n.soc != null ? [["battery", `${Math.round(n.soc)} %`, "gut", "Akku"]] : [])].map(([g, v, c, l]) => `<span style="--c:var(--sw-${c})">${this._gx(g, 34, { lvl: n.soc, on: true })}<b>${v}</b><small>${l}</small></span>`).join(""); } catch (_) { /* Energie nicht eingerichtet */ }
    let bild = ""; try { bild = this._glasHaus(); } catch (_) { /* kein Bild */ }
    return `<section class="tmwdk tmwdp" aria-label="Haus-Puls">${this._saiSchmuck(20)}${bild ? `<div class="bi" aria-hidden="true" style="background-image:url(${bild})">${this._glasFall()}</div>` : ""}<div class="tx"><div><span class="tmwdc" style="--c:var(--sw-${col})"><i></i>${chip}</span></div>
      <h1>${D && D.stopp ? "Not-Aus ist an" : L.n ? this._hzGreet().split(" · ")[0] : "Alles läuft nach Plan"}</h1>${satz ? `<p>${esc(satz)}</p>` : ""}${W ? `<div class="we">${W}</div>` : ""}</div></section>`;
  }
  _tm2WdHeute(n) {
    const D = this._pnStand(), kopf = `<h3>Heute im Haus</h3>`;
    if (!D || !D.bereit) return `${kopf}<p class="lee">${D ? "Sobald Solarprognose, Preis oder Geräte da sind, steht hier der Tag." : "Der Plan wird geladen …"}</p>`;
    if (D.stopp) return `${kopf}<p class="lee">Not-Aus ist an. Das Haus schaltet nichts aus dem Plan.</p>`;
    const X = this.constructor, B = D.bloecke;
    if (!B.length) return `${kopf}<p class="lee">${esc(D.satz || "Heute ist nichts geplant.")}</p>`;
    return `${kopf}<div class="li">${B.slice(0, n).map((b) => { const z = D.zeilen.find((x) => x.id === b.zeile) || {}; return `<button data-act="n2pnw" data-k="${esc(b.id)}"><time>${this._pnLos(b) ? "jetzt" : this._pnUhr(b.s)}</time>${this._pnGx(b.zeile, z.typ, 32)}<span>${esc(b.titel)}</span><i style="background:var(${X.PN_Q[b.quelle][0]})" title="${X.PN_Q[b.quelle][1]}"></i></button>`; }).join("")}</div>`;
  }
  _tm2WdRaeume() {
    const D = this._raStand(), L = D ? [...D.raeume].sort((a, b) => !!(b.w && b.w.alarm) - !!(a.w && a.w.alarm)) : [], land = this._tm2Land(), eng = land ? window.innerHeight < 620 : window.innerHeight < 900;
    if (!L.length) return `<div class="tmwdk lee"><b>Noch keine Räume</b><p>Räume legst du auf der Seite „Räume“ an.</p></div>`;
    const p = this._tm2Page("wand", L.length, eng ? 3 : 6), T = L.slice(p.from, p.to), sp = Math.min(3, T.length), S = this._raS(), ans = S.ans; S.ans = "waerme";
    const k = T.map((r) => { const a = this._raAns(r), w = r.w || {}; return `<button class="tmwdr${w.alarm ? " al" : ""}" data-act="tm2wdr" data-k="${esc(r.id)}">${this._raBi(r)}<span class="ut"><span><b>${esc(r.name)}</b><small style="${w.alarm || (w.offen || []).length || w.heizt ? `--c:${a.c || "#fff"}` : ""}">${esc(a.u)}</small></span>${a.w ? `<strong>${a.w}</strong>` : ""}</span>${this._raNote(w.note)}</button>`; }).join("");
    S.ans = ans;
    return `<div class="tmwdg" style="--s:${sp};--z:${Math.ceil(T.length / sp)}" data-sw="wand">${k}</div>${this._tm2Pager("wand", p, "")}`;
  }
  _tm2Wand() {
    const vis = this._hzVis(this._hzHints()), land = this._tm2Land(), H = window.innerHeight, kurz = land && H < 700, d = new Date();
    const dr = vis.filter((h) => h.c === "bad" || h.c === "wa"), D = (dr.length ? dr : vis).slice(0, land && !kurz ? 2 : 1), platz = H - (kurz ? 190 : 246) - 130 - D.length * 74 - 70;
    const uhr = `<section class="tmwdk tmwdu"><b data-tmclk>${d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</b><p data-tmdate>${d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}</p><div class="ch">${this._tm2WdWetter()}</div></section>`;
    const dring = D.length ? `<section class="tmwdk tmwdd${dr.length ? " wa" : ""}"><h3>${dr.length ? "Dringend" : "Gut zu wissen"}${vis.length > D.length ? `<button data-act="tm2wdh">Alle ${vis.length}</button>` : ""}</h3>${D.map((h) => this._tm2Hint(h)).join("")}</section>` : "";
    return `<div class="tmwd ${land ? "quer" : "hoch"}${kurz ? " kurz" : ""}">${uhr}${this._tm2WdPuls(vis)}<div class="wdl">${dring}<section class="tmwdk tmwdh">${this._tm2WdHeute(Math.max(2, Math.min(7, land ? Math.floor(platz / 52) : H < 1000 ? 2 : 4)))}</section></div><div class="wdr">${this._tm2WdRaeume()}</div></div>`;
  }
  _tm2WdAlle() {
    const vis = this._hzVis(this._hzHints());
    return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Alle Hinweise"><div class="sh"><div><b>Alle Hinweise</b></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div><div class="tmwda">${vis.map((h) => this._tm2Hint(h)).join("") || "Keine offenen Hinweise."}</div></div>`;
  }
  _tm2WdRaum(id) {
    const r = this._raRaum(id); if (!r) return;
    if (r.heizung && this._collect().some((x) => x.id === r.heizung)) { this._modal = { type: "tm2room", id: r.heizung, tab: "ctl" }; this._renderModal(); return; }
    this._tmView = "ra"; this._tmHomed = false; this._render();
  }
  /* Ruhebild „Haus“: Uhr groß, dahinter das Haus nach Wetter. Wandert jede Minute ein Stück, damit nichts einbrennt. */
  _tm2RuheHaus() {
    let bild = ""; try { bild = this._glasBildN(); } catch (_) { return ""; } if (!bild) return "";
    const d = new Date(), m = d.getMinutes(), x = [0, 14, 22, 10, -6, -16][m % 6], y = [0, -8, 6, 14, 4, -10][m % 6];
    return `<div class="tmrest tmwdn"><div class="bi" aria-hidden="true" style="background-image:url(${bild})">${this._glasFall()}</div><div class="tx" style="transform:translate(${x}px,${y}px)"><div class="tmrc ${this._spnEarlyClock()}" data-tmclk>${d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</div><div class="tmrd" data-tmdate>${d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}</div><div class="ch">${this._tm2WdWetter()}</div>${this._tm2RestHints()}</div><div class="tmrw">Antippen zum Aufwecken</div></div>`;
  }
  /* Nachts dunkler Himmel, am Tag das helle Bild – unabhängig vom Thema des Tablets, nach dem Sonnenstand */
  _glasBildN() {
    const s = this._hass.states["sun.sun"], a = this._glasWetter(), nacht = s ? s.state === "below_horizon" : (new Date().getHours() < 7 || new Date().getHours() > 19), hell = this.hasAttribute("hell");
    if (nacht !== hell) return this._glasHaus(a);
    return this._glasHaus(a).replace(nacht ? "-tag" : "-nacht", nacht ? "-nacht" : "-tag");
  }
