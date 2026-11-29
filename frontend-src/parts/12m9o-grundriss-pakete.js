  /* Gegenstands-Pakete (Addon, nur Sponsor Max): mehrere zusammengehörige Möbel mit einem Tipp setzen.
     Ablauf: Paket wählen, dann in den Plan tippen – die Gegenstände werden um die Tippstelle herum angeordnet. [Art, Mitte x cm, Mitte y cm] */
  _grPakL() {
    return [
      ["wohn", "Wohnzimmer", [["tvboard", 0, -170], ["couchtisch", 0, -60], ["sofa", 0, 50], ["sessel", -170, -60]]],
      ["schlaf", "Schlafzimmer", [["bett", 0, 0], ["nachttisch", -125, -80], ["nachttisch", 125, -80], ["schrank", 0, -170]]],
      ["kueche", "Küche", [["kueche", 0, 0], ["insel", 0, 140], ["kuehlschrank", -185, 0]]],
      ["bad", "Bad komplett", [["badewanne", 0, -50], ["waschbecken", -60, 40], ["wc", 0, 45], ["dusche", 110, 40]]],
      ["buero", "Arbeitszimmer", [["schreibtisch", 0, 0], ["stuhl", 0, 70], ["regal", 0, -70], ["kommode", 140, -50]]],
      ["essen6", "Esstisch für 6", [["tisch", 0, 0], ["stuhl", -50, -80], ["stuhl", 50, -80], ["stuhl", -50, 80], ["stuhl", 50, 80], ["stuhl", 0, 80]]],
      ["kuechel", "Küche L-Form", [["kueche", 0, 0], ["kuehlschrank", -185, 60], ["schrank", -185, 140]]],
      ["office", "Home-Office", [["schreibtisch", 0, 0], ["stuhl", 0, 70], ["regal", 0, -70]]],
      ["terr", "Terrasse", [["terrasse", 0, 0], ["gartentisch", 0, 0], ["sonnenschirm", 0, 0], ["liegestuhl", 150, 60]]],
      ["essen", "Essplatz", [["tisch", 0, 0], ["stuhl", -50, -80], ["stuhl", 50, -80], ["stuhl", -50, 80], ["stuhl", 50, 80]]],
    ];
  }
  _grPakBox() {
    if (!this._grAdd || !this._grAdd("gr_pakete")) return "";
    const on = this._grPak || "";
    return `<div class="grpsec"><b>Pakete <i class="spntier">Max</i></b><div class="grseg">${this._grPakL().map((p) => `<button class="${on === p[0] ? "on" : ""}" data-act="grxpak" data-v="${p[0]}" aria-pressed="${on === p[0]}">${esc(p[1])}</button>`).join("")}</div>${on ? `<div class="mut sm" style="margin-top:4px">Jetzt in den Plan tippen, dort entsteht das Paket.</div>` : ""}${this._grPkgBox ? this._grPkgBox() : ""}</div>`;
  }
  /* Setzt das gewählte Paket um (x, y) in Pixeln; false, wenn nichts zu setzen ist */
  _grPakPlace(P, fl, x, y) {
    const pk = this._grPakL().find((p) => p[0] === this._grPak), K = this._grMK(); if (!pk || !this._grAdd("gr_pakete")) return false;
    const sc = this._sfScale(); let n = 0; const sg = "s" + Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 4);
    pk[2].forEach(([ok, dx, dy]) => {
      const kk = K.by[ok]; if (!kk) return;
      const w = Math.max(4, Math.round((kk.w / 100) * sc)), h = Math.max(4, Math.round((kk.h / 100) * sc));
      P.items.push({ id: "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), fl, t: "o", ok: kk.k, x: Math.round(x + (dx / 100) * sc - w / 2), y: Math.round(y + (dy / 100) * sc - h / 2), w, h, r: 0, n: "", e: "", sg }); n++;
    });
    return n > 0;
  }
