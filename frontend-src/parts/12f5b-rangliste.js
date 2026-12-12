  /* ================= Rangliste der Erfolge (nur Zweig next): freiwillig, nur mit Zustimmung, Top 10 der Sponsoren ================= */
  _lgRgLoad(aktion = "get", name, ja) {
    if (!this._hass || this._lgRgBusy) return Promise.resolve();
    this._lgRgBusy = true;
    return this._hass.callWS({ type: "fenster_heizung/rangliste", aktion, name: name || "", ja: ja === true }).then((r) => { this._lgRg = r; return r; }).catch(() => { this._lgRg = this._lgRg || { err: true }; this._toast("Das ging nicht"); })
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
    const V = R.view, me = V && V.me, tab = this._lgRgTab === "m" && V && V.monat && V.monat.da ? "m" : "g";
    const pfeil = (n) => (n == null || n === 0 ? "" : n > 0 ? `<span class="lgrgup">▲ ${n}</span>` : `<span class="lgrgdn">▼ ${-n}</span>`);
    const podest = `<div class="lgrgpod" aria-hidden="true"><i class="b">2</i><i class="a">1</i><i class="c">3</i></div>`;
    let body = "";
    if (!V) body = `<div class="mut sm">${R.err ? "Der Server ist gerade nicht erreichbar." : "Wird geladen …"}</div>`;
    else if (tab === "g") {
      body = V.top.length ? `<ol class="lgrgl">${V.top.map((x) => `<li class="${x.me ? "me" : ""}"><b class="pl">${x.platz}</b><span class="nm">${esc(x.name)}<small>${esc(x.rang)} · ${x.erfolge} Erfolge</small></span>${x.me ? pfeil(me.vor) : ""}<span class="pt">${x.punkte}</span></li>`).join("")}</ol>`
        : `${podest}<div class="lgrgbig">Noch keine Sponsoren in der Liste</div><div class="lgrgsub">Sobald Sponsoren mitmachen, erscheinen hier die zehn Besten.</div>`;
    } else {
      const M = V.monat;
      body = M.top.length ? `<ol class="lgrgl">${M.top.map((x) => `<li class="${x.me ? "me" : ""}"><b class="pl">${x.platz}</b><span class="nm">${esc(x.name)}${x.neu ? ` <em class="lgrgnu">neu</em>` : ""}<small>${esc(x.rang)} · letzte Wochen</small></span><span class="pt">+${x.gewinn}</span></li>`).join("")}</ol>`
        : `${podest}<div class="lgrgbig">Noch niemand mit Zuwachs</div><div class="lgrgsub">Gewertet werden die Punkte der letzten vier bis fünf Wochen.</div>`;
    }
    const tabs = V && V.monat && V.monat.da ? `<div class="lgrgseg"><button class="${tab === "g" ? "on" : ""}" data-act="lgxrgtab" data-k="g">Gesamt</button><button class="${tab === "m" ? "on" : ""}" data-act="lgxrgtab" data-k="m">Aufsteiger des Monats</button></div>` : "";
    let st = "";
    if (me) {
      if (me.status === "pruefung") st = `<small class="lgwarn">Dein Eintrag wird kurz geprüft, bevor er erscheint.</small>`;
      else if (me.status === "ohne_sponsor") st = `<small class="lgwarn">Ohne aktives Sponsoring erscheinst du nicht in der Liste. Deine Punkte wären Platz ${me.wuerde_platz == null ? "–" : me.wuerde_platz}.</small>`;
      else if (tab === "m") st = me.platz && V.monat.me.platz ? `<small>Diesen Monat Platz ${V.monat.me.platz} · +${V.monat.me.gewinn} Punkte</small>` : `<small class="mut">Noch kein Zuwachs in den letzten Wochen.</small>`;
      else if (me.platz) {
        const bar = me.zum_naechsten ? `<span class="lgrggap"><span>noch ${me.zum_naechsten} Punkte bis Platz ${me.platz - 1}</span><span class="lgrgbar"><i style="width:${Math.max(4, Math.min(100, Math.round(100 * me.punkte / Math.max(1, me.punkte + me.zum_naechsten - 1))))}%"></i></span></span>` : "";
        st = `<small>Du bist Platz ${me.platz} von ${V.teilnehmer} · ${me.punkte} Punkte ${pfeil(me.vor)}${V.teilnehmer === 1 ? " · als Erstes dabei" : ""}</small>${bar}`;
      } else st = `<small class="mut">Noch ohne Platz</small>`;
    }
    return `<div class="lgt lgrg" style="--c:${c}">${h}${tabs}${body}
      <div class="lgrgme"><span><b>${esc(R.name || "Ohne Namen")}</b>${st}</span></div>
      ${this._lgRgProofNote(R, V)}
      ${R.name_ok === false ? `<small class="lgwarn">Dein Wunschname wurde nicht angenommen – der Server hat einen anderen vergeben.</small>` : ""}
      <div class="gbtns"><button class="btn2" data-act="lgxrgref">Aktualisieren</button><button class="btn2" data-act="lgxrgname">Name ändern</button><button class="btn2" data-act="lgxrgdata">Das wird gesendet</button><button class="btn2" data-act="lgxrgleave">Austreten und löschen</button></div></div>`;
  }
  _lgRgProofNote(R, V) {
    if (!R.proof) return `<small class="lgwarn">Ohne deine Erlaubnis, den Sponsor-Nachweis zu senden, zählst du nicht als Sponsor und erscheinst nicht in der Liste. <button class="btn2" data-act="lgxrgproof" data-k="1">Nachweis erlauben</button></small>`;
    const sz = (V && V.schluessel) || {}, st = sz.state || "";
    const T = { abgelaufen: "Dein Schlüssel oder dein Sponsoring ist abgelaufen.", gesperrt: "Dieser Schlüssel wurde gesperrt.", ungueltig: "Der Schlüssel ist ungültig.",
      fehlt: "Es wurde kein Schlüssel und keine GitHub-Anmeldung gefunden. Trage deinen Schlüssel ein oder melde dich über GitHub an.",
      belegt: `Dieser Nachweis wird gerade auf einer anderen Installation benutzt. Ein Wechsel ist in ${sz.warte_tage || 1} Tag(en) möglich.`,
      abgeloest: "Dein Nachweis wird jetzt auf einer anderen Installation benutzt.", kein_sponsor: "Auf GitHub wurde kein aktives Sponsoring gefunden.",
      github_token: "Die GitHub-Anmeldung ist abgelaufen. Bitte melde dich bei den Sponsor-Einstellungen neu an.", github_offline: "GitHub war nicht erreichbar. Es wird später erneut versucht.",
      github_alt: "Die GitHub-Prüfung ist veraltet. Sie wird bei der nächsten Meldung erneuert." };
    return T[st] ? `<small class="lgwarn">${esc(T[st])}</small>` : "";
  }
  _lgRgModal() {
    const m = this._modal, R = this._lgRg || {};
    if (m.type === "lgrgdata") {
      const p = R.payload ? JSON.stringify(R.payload, null, 1) : "";
      return ["Das wird gesendet", `<div class="lgpop"><p>Nur wenn du mitmachst – und höchstens alle sechs Stunden, nur bei Änderungen:</p>
        <ul class="lglv"><li class="on">dein Spitzname</li><li class="on">welche Erfolge du auf welcher Stufe hast, wie viele geheime je Wertung (nicht welche)</li><li class="on">Startdatum der Zählung, Version</li><li class="on">dein Sponsor-Nachweis: der Schlüssel und/oder das GitHub-Token (nur Lesen)${R.nachweis && Object.keys(R.nachweis).length ? ` – gekürzt: ${esc(Object.values(R.nachweis).join(" · "))}` : ""}. Der Server prüft ihn, <b>speichert ihn nicht</b> und leitet ihn nicht weiter; gespeichert wird nur die Nummer und das Ergebnis.</li><li class="on">ein Zufallscode nur für die Rangliste</li></ul>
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
      ${neu ? `<p class="mut sm">Mit „Mitmachen“ stimmst du zu, dass die Daten unter „Das wird gesendet“ an den Server gehen, auch dein Sponsor-Nachweis (Schlüssel oder GitHub-Token). Du kannst jederzeit austreten.</p>` : ""}
      <div class="gbtns"><button class="btn2 pri" data-act="${neu ? "lgxrgjoinok" : "lgxrgnameok"}">${neu ? "Mitmachen" : "Speichern"}</button><button class="btn2" data-act="lgxrgdata">Das wird gesendet</button><button class="btn2" data-act="close">Abbrechen</button></div></div>`];
  }
  _lgRgAct(a, b) {
    if (!/^lgxrg/.test(a)) return false;
    const val = () => { const el = this.shadowRoot.querySelector('[data-f="rgname"]'); return String((el && el.value) || "").slice(0, 20); };
    if (a === "lgxrgjoin") { this._modal = { type: "lgrgjoin" }; this._renderModal(); }
    else if (a === "lgxrgjoinok") { const n = val(); this._lgRgLoad("join", n).then(() => { this._modal = null; this._renderModal(); this._toast("Du bist dabei"); }); }
    else if (a === "lgxrgname") { this._modal = { type: "lgrgname" }; this._renderModal(); }
    else if (a === "lgxrgnameok") { const n = val(); this._lgRgLoad("name", n).then(() => { this._modal = null; this._renderModal(); }); }
    else if (a === "lgxrgdata") { this._modal = { type: "lgrgdata" }; this._renderModal(); }
    else if (a === "lgxrgproof") { this._lgRgLoad("nachweis", "", !!(b && b.dataset.k === "1")); }
    else if (a === "lgxrgretry") { this._lgRg = null; this._render(); }
    else if (a === "lgxrgtab") { this._lgRgTab = b && b.dataset.k === "m" ? "m" : "g"; this._render(); }
    else if (a === "lgxrgref") { this._lgRgLoad("refresh"); }
    else if (a === "lgxrgleave") { this._modal = { type: "lgrgleave" }; this._renderModal(); }
    else if (a === "lgxrgleaveok") { this._lgRgLoad("leave").then((r) => { this._modal = { type: "lgrgleave", done: true, gone: !r || r["server_gelöscht"] !== false }; this._renderModal(); }); }
    return true;
  }
