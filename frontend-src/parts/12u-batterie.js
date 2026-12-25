  /* ================= Modul 13: Einstellungen öffnen (alte Ansicht nur noch beim Anpassen) ================= */
  _btPage() { return this._btLive(); }
  _btAct(a) {
    if (a !== "btxopen") return;
    if (this._admin() && this._btD) { this._stOpen = false; this._btB = { f: JSON.parse(JSON.stringify(this._btD.cfg)) }; this._btNeu(); } else { this._btAbo(); this._toast("Modul 13 wird noch geladen, bitte gleich nochmal versuchen"); }
  }
