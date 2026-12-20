/* next2 N5.2: Haus-Werte an einem Ort. Module zeigen statt eines zweiten Feldes die Verknüpfung mit dem aktuellen Haus-Wert. */
  /* Außentemperatur des Hauses: eigener Fühler, sonst die Wetter-Entität */
  _n2HwAussen() { const L = this._wxCfg(); return L.outdoor || L.entity || ""; }
  _n2HwTemp(id) {
    const s = id && this._hass.states[id]; if (!s) return "";
    const v = parseFloat(id.startsWith("weather.") ? s.attributes.temperature : s.state);
    return isFinite(v) ? `${num(v, 1)} °C` : "";
  }
  /* öffnet Einstellungen › Haus an der Stelle sub und schließt das Blatt des Moduls */
  _n2HwGo(sub) { this._stOpen = true; this._stA = "hs"; this._stS = sub || ""; this._modal = null; this._renderModal(); this._render(); window.scrollTo && window.scrollTo(0, 0); }
  /* Zeile „kommt aus Haus“: Name, aktueller Wert, Knopf zum Haus-Blatt (sub: en | pr | wx) */
  _n2HwZeile(icn, titel, wert, sub, hinweis, ohneKnopf) {
    const adm = this._admin();
    return `<div class="n2hw"><span class="sxi">${ic(icn, 18)}</span><span class="n2hwt"><b>${titel}</b><small>${esc(hinweis || "Gilt für alle Module")} · aus Haus</small></span><em class="n2hwv">${wert ? esc(wert) : "nicht gewählt"}</em>${adm && !ohneKnopf ? `<button class="lnk" data-act="n2hw" data-k="${sub}">Im Haus ändern</button>` : ""}</div>`;
  }
