  /* ================= Sponsor-Lounge 2.0 · Stufe L6: Mitreden (Wünsche abstimmen, Ideen einreichen, „Was kommt“) ================= */
  _lgWishLoad(neu, cache) {
    if (!this._hass || this._lgWBusy) return Promise.resolve();
    this._lgWBusy = true;
    return this._hass.callWS({ type: "fenster_heizung/wishes_get", neu: !!neu, cache: !!cache }).then((r) => { this._lgWish = r; }).catch(() => { this._lgWish = this._lgWish || { err: "offline", wishes: [], roadmap: [], mine: [] }; })
      .finally(() => { this._lgWBusy = false; if (this._loOpen) this._render(); });
  }
  _lgWishMsg(code) {
    return ({ sponsor: "Abstimmen können Sponsoren.", offline: "Der Server ist gerade nicht erreichbar.", text: "Bitte schreibe 8 bis 140 Zeichen.", wartet: "Deine letzten Ideen werden noch geprüft.", heute: "Heute hast du schon genug Ideen eingereicht.", too_many: "Etwas langsamer bitte.", unbekannt: "Diesen Wunsch gibt es nicht mehr." })[code] || "Das hat nicht geklappt.";
  }
  _lgMitreden(s, C) {
    const W = this._lgWish;
    if (!W) { this._lgWishLoad(false); return `<div class="lgt"><div class="mut sm">Lädt …</div></div>`; }
    const adm = this._admin(), mine = new Set(W.mine || []), mx = !!W.max;
    const off = W.wishes.filter((w) => w.status === "offen"), plan = W.wishes.filter((w) => w.status === "geplant"), done = W.wishes.filter((w) => w.status === "umgesetzt");
    const vote = (w) => `<div class="lgwish"><span class="n"><b>${esc(w.text)}</b><small class="mut">${w.votes} ${w.votes === 1 ? "Punkt" : "Punkte"}${w.status === "geplant" ? " · geplant" : ""}${w.done_in ? " · umgesetzt in " + esc(w.done_in) : ""}</small></span>${w.status === "offen" && adm ? `<button class="btn2 ${mine.has(w.id) ? "pri" : ""}" data-act="lgxwv" data-k="${esc(w.id)}" aria-pressed="${mine.has(w.id)}">${mine.has(w.id) ? "Dafür ✓" : "Dafür"}</button>` : ""}</span></div>`;
    const lst = (t, l, col, hint) => l.length ? `<div class="lgt" style="--c:${col}"><h4>${t} <small class="mut">${l.length}</small></h4>${hint ? `<small class="mut">${hint}</small>` : ""}${l.map(vote).join("")}</div>` : "";
    const rm = (W.roadmap || []).length ? `<div class="lgt" style="--c:#2dd4bf"><h4>${this._gx("roadmap", 16)} Was kommt</h4>${W.roadmap.map((r) => `<div class="lgli"><span><span>${esc(r.name)}</span><small>${r.stufe === "da" ? "Schon da" + (r.ab ? " · " + esc(r.ab) : "") : r.stufe === "next" ? "In Vorbereitung · erst für Max" : "In der Beta"}</small></span></div>`).join("")}</div>` : `<div class="lgt" style="--c:#2dd4bf"><h4>${this._gx("roadmap", 16)} Was kommt</h4><div class="mut sm">Gerade nichts angekündigt.</div></div>`;
    const wertet = mx ? "Als Max zählt deine Stimme doppelt." : "Eine Stimme zählt einen Punkt, bei Sponsor Max zwei.";
    const idea = adm ? `<div class="lgt" style="--c:#a78bfa"><h4>${this._gx("vote", 16)} Deine Idee</h4><small class="mut">Ein Satz, bis 140 Zeichen. Neue Ideen erscheinen erst, wenn der Entwickler sie freigegeben hat.${W.pending ? ` ${W.pending} von dir ${W.pending === 1 ? "wird" : "werden"} gerade geprüft.` : ""}</small><div class="lgrin"><input id="lgw-in" maxlength="140" placeholder="Ich wünsche mir …" autocomplete="off" style="letter-spacing:normal;text-align:left;font-size:.95rem"><button class="btn2 pri" data-act="lgxwi">Senden</button></div></div>` : `<div class="lgt"><div class="mut sm">Ideen einreichen und abstimmen können Administratoren.</div></div>`;
    const err = W.err ? `<div class="lgt"><small class="lgwarn">${W.err === "offline" ? "Der Server ist gerade nicht erreichbar – gezeigt wird der letzte Stand." : "Die Liste konnte nicht geladen werden."}</small></div>` : "";
    return `${err}${rm}${lst("Wünsche zum Abstimmen", off, "#a78bfa", wertet)}${off.length ? "" : `<div class="lgt"><div class="mut sm">Gerade steht nichts zur Abstimmung. Reiche gern eine Idee ein.</div></div>`}${idea}${lst("Geplant", plan, "#fbbf24", "")}${lst("Umgesetzt – danke fürs Mitreden", done, "#34d399", "")}${adm ? this._lgWishForgetCard() : ""}`;
  }
  /* Umgesetzte Wünsche, für die du gestimmt hast – nur aus dem gespeicherten Stand (kein Abruf auf der Startseite) */
  _lgWishDone() {
    const W = this._lgWish; if (!W) { if (!this._lgWCache) { this._lgWCache = true; this._lgWishLoad(false, true); } return 0; }
    const m = new Set(W.mine || []); return (W.wishes || []).filter((w) => w.status === "umgesetzt" && m.has(w.id)).length;
  }
  _lgWishForgetCard() {
    return `<div class="lgt" style="--c:#94a3b8"><h4>Meine Stimmen</h4><div class="lgli"><span><span>Stimmen vom Server löschen</span><small>Deine Stimmen werden gelöscht, deine Ideen verlieren den Zufallscode. Danach bekommst du einen neuen.</small></span><button class="btn2${this._lgWFq ? " pri" : ""}" data-act="lgxwf">${this._lgWFq ? "Wirklich löschen?" : "Löschen"}</button></div></div>`;
  }
  _lg6Act(a, b) {
    if (a === "lgxwf") {
      if (!this._lgWFq) { this._lgWFq = true; this._render(); setTimeout(() => { if (this._lgWFq) { this._lgWFq = false; this._render(); } }, 6000); return true; }
      this._lgWFq = false;
      this._hass.callWS({ type: "fenster_heizung/wishes_forget" }).then((r) => { if (r.stand) this._lgWish = r.stand; this._toast(r.ok ? "Gelöscht" : this._lgWishMsg(r.code)); this._render(); }).catch(() => this._toast(this._lgWishMsg("offline")));
      return true;
    }
    if (a === "lgxwv") {
      const id = b.dataset.k, on = !((this._lgWish && this._lgWish.mine) || []).includes(id);
      this._hass.callWS({ type: "fenster_heizung/wishes_vote", wid: id, on }).then((r) => { if (r.stand) this._lgWish = r.stand; if (!r.ok) this._toast(this._lgWishMsg(r.code)); this._render(); }).catch(() => this._toast(this._lgWishMsg("offline")));
      return true;
    }
    if (a === "lgxwi") {
      const i = this.shadowRoot.getElementById("lgw-in"), t = i ? i.value.trim() : ""; if (t.length < 8) { this._toast(this._lgWishMsg("text")); return true; }
      this._hass.callWS({ type: "fenster_heizung/wishes_idea", text: t }).then((r) => { if (r.stand) this._lgWish = r.stand; this._toast(r.ok ? "Danke! Deine Idee wird geprüft." : this._lgWishMsg(r.code)); this._render(); }).catch(() => this._toast(this._lgWishMsg("offline")));
      return true;
    }
    return false;
  }
