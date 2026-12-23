  /* next2 N17: „Stimmt etwas nicht?“ unter jeder Modulseite. Liegt neben #main und bleibt beim Neuzeichnen stehen. */
  _fcFuss() {
    const sr = this.shadowRoot, main = sr && sr.querySelector("#main"); if (!main) return;
    const s = this._n2Seite(), an = !!(s && s.art === "modul" && s.id !== "st" && this._admin() && !this._edit);
    let f = sr.querySelector(".fcfuss");
    if (!an) { if (f) f.remove(); return; }
    if (f && f.previousElementSibling === main) return;
    if (!f) { f = document.createElement("div"); f.className = "fcfuss"; f.innerHTML = `<button type="button" data-act="fcxmodul">Stimmt etwas nicht?</button>`; }
    main.after(f);
  }
