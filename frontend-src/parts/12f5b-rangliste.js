  /* ================= Rangliste der Erfolge (nur Zweig next): freiwillig, nur mit Zustimmung, Top 10 der Sponsoren ================= */
  _lgRgLoad(aktion = "get", name) {
    if (!this._hass || this._lgRgBusy) return Promise.resolve();
    this._lgRgBusy = true;
    return this._hass.callWS({ type: "fenster_heizung/rangliste", aktion, name: name || "" }).then((r) => { this._lgRg = r; return r; }).catch(() => { this._lgRg = this._lgRg || { err: true }; this._toast("Das ging nicht"); })
      .finally(() => { this._lgRgBusy = false; if (this._modal && /^lgrg/.test(this._modal.type)) this._renderModal(); if (this._loOpen) this._render(); });
  }
  _lgRgCard() {
    if (!this._admin()) return "";
    const R = this._lgRg, S = this._spnS();
    if (!R) { this._lgRgLoad("get"); return ""; }
    const c = "#22d3ee", h = `<h4>${this._gx("trophy", 16)} Rangliste der Sponsoren</h4>`;
    if (R.err && !R.payload) return `<div class="lgt lgrg" style="--c:${c}">${h}<div class="lgli"><span><span>Gerade nicht verfügbar</span><small>Nach einem Update muss Home Assistant einmal neu gestartet werden, damit die Rangliste bereit ist.</small></span></div><div class="gbtns"><button class="btn2" data-act="lgxrgretry">Noch einmal versuchen</button></div></div>`;
    if (!R.on) {
      return `<div class="lgt lgrg" style="--c:${c}">${h}<div class="lgli"><span><span>Die zehn besten Sponsoren</span><small>${S.active ? "Freiwillig: nur mit deiner Zustimmung, mit Spitzname. Es werden nur deine Erfolge-Stufen gesendet, nie Strom-, Heiz- oder Zählerwerte." : "Die Rangliste ist für aktive Sponsoren. Du kannst sie ansehen, sobald du Sponsor bist."}</small></span></div>
        <div class="gbtns"><button class="btn2 pri" data-act="lgxrgjoin" ${S.active ? "" : "disabled"}>Mitmachen …</button><button class="btn2" data-act="lgxrgdata">Das wird gesendet</button></div></div>`;
    }
    const V = R.view, me = V && V.me;
    const rows = V ? V.top.map((x) => `<li class="${x.me ? "me" : ""}"><b class="pl">${x.platz}</b><span class="nm">${esc(x.name)}<small>${esc(x.rang)} · ${x.erfolge} Erfolge</small></span><span class="pt">${x.punkte}</span></li>`).join("") : "";
    const st = !me ? "" : me.status === "pruefung" ? `<small class="lgwarn">Dein Eintrag wird kurz geprüft, bevor er erscheint.</small>`
      : me.status === "ohne_sponsor" ? `<small class="lgwarn">Ohne aktives Sponsoring erscheinst du nicht in der Liste. Deine Punkte wären Platz ${me.wuerde_platz == null ? "–" : me.wuerde_platz}.</small>`
        : me.platz ? `<small>Du bist Platz ${me.platz} von ${V.teilnehmer} · ${me.punkte} Punkte${me.zum_naechsten ? ` · noch ${me.zum_naechsten} bis zum nächsten Platz` : ""}</small>` : `<small class="mut">Noch ohne Platz</small>`;
    return `<div class="lgt lgrg" style="--c:${c}">${h}${V ? `<ol class="lgrgl">${rows}</ol>` : `<div class="mut sm">${R.err ? "Der Server ist gerade nicht erreichbar." : "Wird geladen …"}</div>`}
      <div class="lgrgme"><span><b>${esc(R.name || "Ohne Namen")}</b>${st}</span></div>
      ${R.name_ok === false ? `<small class="lgwarn">Dein Wunschname wurde nicht angenommen – der Server hat einen anderen vergeben.</small>` : ""}
      <div class="gbtns"><button class="btn2" data-act="lgxrgref">Aktualisieren</button><button class="btn2" data-act="lgxrgname">Name ändern</button><button class="btn2" data-act="lgxrgdata">Das wird gesendet</button><button class="btn2" data-act="lgxrgleave">Austreten und löschen</button></div></div>`;
  }
  _lgRgModal() {
    const m = this._modal, R = this._lgRg || {};
    if (m.type === "lgrgdata") {
      const p = R.payload ? JSON.stringify(R.payload, null, 1) : "";
      return ["Das wird gesendet", `<div class="lgpop"><p>Nur wenn du mitmachst – und höchstens alle sechs Stunden, nur bei Änderungen:</p>
        <ul class="lglv"><li class="on">dein Spitzname</li><li class="on">welche Erfolge du auf welcher Stufe hast, wie viele geheime je Wertung (nicht welche)</li><li class="on">Startdatum der Zählung, Version, Sponsor-Stufe</li><li class="on">ein Zufallscode nur für die Rangliste</li></ul>
        <p><b>Nie gesendet:</b> Strom-, Heiz-, Wasser- oder Zählerwerte, Räume, Geräte, Standort, Hausname, Konto.</p>
        <p>„Austreten und löschen“ entfernt deinen Eintrag auf dem Server sofort und alles hier.</p>
        ${p ? `<details><summary>Beispiel mit deinen Daten</summary><pre class="lgrgp">${esc(p)}</pre></details>` : ""}
        <div class="gbtns"><button class="btn2 pri" data-act="close">Verstanden</button></div></div>`];
    }
    if (m.type === "lgrgleave") {
      return ["Austreten und löschen", `<div class="lgpop"><p>Dein Eintrag wird auf dem Server gelöscht und dein Zufallscode hier entfernt. Deine Erfolge bleiben unverändert.</p>
        ${m.done ? `<p class="mut sm">${m.gone ? "Gelöscht." : "Der Server war nicht erreichbar – hier ist alles gelöscht, der Eintrag auf dem Server verschwindet nach 12 Monaten ohne Meldung von selbst."}</p>` : ""}
        <div class="gbtns">${m.done ? `<button class="btn2 pri" data-act="close">Fertig</button>` : `<button class="btn2 pri" data-act="lgxrgleaveok">Ja, löschen</button><button class="btn2" data-act="close">Abbrechen</button>`}</div></div>`];
    }
    const neu = m.type === "lgrgjoin";
    return [neu ? "Bei der Rangliste mitmachen" : "Name ändern", `<div class="lgpop">${neu ? `<p>Du erscheinst nur mit einem Spitznamen. Die Punkte rechnet der Server aus deinen Erfolge-Stufen nach.</p>` : ""}
      <label class="mut sm">Spitzname (3–20 Zeichen, Buchstaben, Ziffern, Leerzeichen, Bindestrich)<input data-f="rgname" maxlength="20" value="${esc(m.name != null ? m.name : (R.name || ""))}" placeholder="leer lassen = automatischer Name" autocomplete="off"></label>
      ${neu ? `<p class="mut sm">Mit „Mitmachen“ stimmst du zu, dass die Daten unter „Das wird gesendet“ an den Server gehen. Du kannst jederzeit austreten.</p>` : ""}
      <div class="gbtns"><button class="btn2 pri" data-act="${neu ? "lgxrgjoinok" : "lgxrgnameok"}">${neu ? "Mitmachen" : "Speichern"}</button><button class="btn2" data-act="lgxrgdata">Das wird gesendet</button><button class="btn2" data-act="close">Abbrechen</button></div></div>`];
  }
  _lgRgAct(a) {
    if (!/^lgxrg/.test(a)) return false;
    const val = () => { const el = this.shadowRoot.querySelector('[data-f="rgname"]'); return String((el && el.value) || "").slice(0, 20); };
    if (a === "lgxrgjoin") { this._modal = { type: "lgrgjoin" }; this._renderModal(); }
    else if (a === "lgxrgjoinok") { const n = val(); this._lgRgLoad("join", n).then(() => { this._modal = null; this._renderModal(); this._toast("Du bist dabei"); }); }
    else if (a === "lgxrgname") { this._modal = { type: "lgrgname" }; this._renderModal(); }
    else if (a === "lgxrgnameok") { const n = val(); this._lgRgLoad("name", n).then(() => { this._modal = null; this._renderModal(); }); }
    else if (a === "lgxrgdata") { this._modal = { type: "lgrgdata" }; this._renderModal(); }
    else if (a === "lgxrgretry") { this._lgRg = null; this._render(); }
    else if (a === "lgxrgref") { this._lgRgLoad("refresh"); }
    else if (a === "lgxrgleave") { this._modal = { type: "lgrgleave" }; this._renderModal(); }
    else if (a === "lgxrgleaveok") { this._lgRgLoad("leave").then((r) => { this._modal = { type: "lgrgleave", done: true, gone: !r || r["server_gelöscht"] !== false }; this._renderModal(); }); }
    return true;
  }
