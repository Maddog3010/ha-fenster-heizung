  /* Build 10: Hilfe und Prüfliste (Reiter „Hilfe“ und „Prüfliste“) */
  _gaHelp() {
    this._gaSeen = Date.now();
    const S = [
      ["Schnellstart", ["Im Reiter <b>Zonen</b> eine Zone anlegen: Name, Art und das Ventil (Schalter, Ventil oder Eingabe-Schalter).", "Max-Laufzeit prüfen. Sie ist die harte Grenze: länger läuft die Zone nie.", "Mit <b>Test-Lauf</b> prüfen, dass das Ventil öffnet und nach 10 Sekunden schließt.", "Im Reiter <b>Zeitplan</b> Tage, Startzeit und Dauer wählen und den Plan einschalten.", "Im <b>Testlabor</b> Frost, Regen und Sturm durchspielen, um zu sehen, was der Plan täte."]],
      ["Warum fällt ein Lauf aus?", ["<b>Pause</b>: Du hast die Bewässerung angehalten.", "<b>Frost, Wind</b>: Bei Frost oder starkem Wind wird nicht gewässert (Wind lässt sich je Zone ignorieren).", "<b>Regen jetzt, bald oder in den letzten 24 Stunden</b>: Der Regen reicht, Wasser wird gespart. Trockener Boden hat Vorrang.", "<b>Boden feucht</b>: Der Bodenfeuchte-Sensor der Zone meldet genug Feuchte.", "<b>Füllstand ok</b>: Pool oder Zisterne sind über der Nachfüll-Grenze.", "<b>Wassermelder</b>: Ein Melder meldet Wasser, alles bleibt gesperrt.", "<b>Zu wenig PV-Überschuss</b> oder <b>keine PV-Daten</b>: Bei der Startart „Bei PV-Überschuss“ hat der Überschuss im Fenster nicht gereicht.", "<b>Neustart, Wartezeit zu lang</b>: Ein verschobener Lauf hat den Neustart nicht überstanden."]],
      ["Sicherheit", ["<b>Max-Laufzeit</b>: Jeder Lauf endet spätestens dann, auch bei Handläufen und wenn die Uhr springt.", "<b>Watchdog</b>: Ist ein Ventil offen, ohne dass Modul 10 es gestartet hat, wird es geschlossen.", "<b>Neustart</b>: Beim Start von Home Assistant werden alle offenen Garten-Ventile geschlossen.", "<b>Ventil meldet nicht zurück</b>: Der Lauf bricht ab, Ventil und Pumpe werden geschlossen.", "<b>Leck-Schutz</b>: Läuft der Zähler ohne Lauf, kommt eine Meldung.", "Es läuft immer nur <b>eine</b> Zone. Weitere warten bis zu 30 Minuten in der Schlange."]],
      ["Pumpe und Wassermelder", ["Die <b>Pumpe</b> geht vor dem ersten Ventil an (Vorlauf) und nach dem letzten aus (Nachlauf).", "Ein <b>Wassermelder</b> schließt alles, leert die Schlange und sperrt Zeitplan, Handläufe und Test-Läufe, bis er trocken ist und 5 Minuten Ruhe sind. Eine Ausnahme gibt es nicht.", "Ist ein Melder „nicht verfügbar“, zählt das nicht als nass. Prüfe deine Melder deshalb ab und zu."]],
      ["Winterpause und Meldungen", ["<b>Winterpause</b> (Karte „Anlage“ im Reiter Zeitplan): Der Zeitplan ruht, bis du sie ausschaltest, oder automatisch von Monat bis Monat. Handläufe und Test-Läufe gehen weiter.", "Beim Beginn kommt einmal die Erinnerung, Leitungen zu entleeren und das Wasser abzusperren.", "<b>Fehler melden</b>: Wassermelder, Leck-Verdacht, ein Ventil, das offen stand oder nicht schaltet, lösen eine Meldung in Home Assistant aus. Trägst du einen Dienst wie notify.mobile_app_dein_handy ein, kommt sie auch aufs Handy. Mit „Test-Meldung senden“ prüfst du das."]],
      ["Startarten", ["<b>Uhrzeit</b> und <b>Sonnenauf-/untergang</b> mit Versatz.", "<b>Günstige Zeit</b>: Bei dynamischem Strompreis startet der Lauf bis zu 3 Stunden später, wenn es billiger wird. Nie früher.", "<b>Bei PV-Überschuss</b>: Zeitfenster und Mindest-Watt. Reicht der Überschuss nicht, fällt der Lauf aus oder läuft mit Netzstrom, je nach Wahl. Optional erst zur sonnigsten Stunde laut Prognose."]],
      ["Kosten und Abrechnung", ["Wasserpreis aus Modul 20, sonst dein eigener Wert in der Karte <b>Anlage</b>. Abwasser nur, wenn es anfällt.", "Pumpenstrom nur mit Leistungs-Sensor an der Pumpe.", "Die <b>Abrechnung</b> zählt echte Läufe nach Jahr und exportiert CSV und PDF. Test-Läufe zählen nicht."]],
      ["Gartenplan und Grundriss", ["Zonen und Symbole auf dem Plan platzieren, verschieben, in der Größe ändern (Eck-Griffe) und drehen (Griff oben).", "Am Handy zoomst du mit + und − oder mit zwei Fingern.", "Im Grundriss von Modul 0 erscheinen die Zonen auf dem Stockwerk „Garten“, abschaltbar über „Garten-Zonen“."]],
      ["Grenzen dieser Beta", ["Das Modul ist noch in der Beta. Teste jede Zone zuerst mit dem Test-Lauf und gehe die <b>Prüfliste</b> durch.", "Pumpe, Melder, PV-Start, Zwei-Finger-Zoom und Kosten sind bisher nur mit Beispieldaten geprüft.", "Parallel-Läufe gibt es bewusst nicht."]],
    ];
    return `<div class="card"><h2>${ic("info", 18)}Hilfe</h2>${S.map(([t, l], i) => `<details class="gahelp"${i === 0 ? " open" : ""}><summary><b>${t}</b></summary><ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul></details>`).join("")}</div>`;
  }
  _gaPrf() {
    this._gaSeen = Date.now();
    const D = this._gaD || {}, C = D.checks || [], adm = this._admin(), N = (this._gaPrN = this._gaPrN || {});
    const ok = C.filter((c) => c.s === "ok").length, bad = C.filter((c) => c.s === "fail").length;
    const rows = C.map((c, i) => `<div class="gaprf ${c.s}"><div><b>${i + 1}  ${esc(c.t)}</b><span class="mut sm">${esc(c.e)}</span></div>
      <input data-f="gaxprn" data-c="${esc(c.id)}" type="text" maxlength="200" placeholder="Notiz, z. B. was nicht klappte" value="${esc(N[c.id] != null ? N[c.id] : c.n || "")}"${adm ? "" : " disabled"}>
      <div class="gabtns"><button class="btn2${c.s === "ok" ? " pri" : ""}" data-act="gaxprs" data-c="${esc(c.id)}" data-s="ok"${adm && !this._gaBusy ? "" : " disabled"}>In Ordnung</button><button class="btn2${c.s === "fail" ? " pri" : ""}" data-act="gaxprs" data-c="${esc(c.id)}" data-s="fail"${adm && !this._gaBusy ? "" : " disabled"}>Fehler</button><button class="btn2" data-act="gaxprs" data-c="${esc(c.id)}" data-s=""${adm && !this._gaBusy && c.s ? "" : " disabled"}>Offen</button></div></div>`).join("");
    return `<div class="card gazform"><h2>${ic("check", 18)}Prüfliste</h2>
      <div class="mut sm">Gehe die Schritte am echten Ventil durch. Dein Ergebnis wird gespeichert. Ein Schritt, der bei dir nicht zutrifft (z. B. PV oder Pool), bleibt einfach offen.</div>
      <div class="gachips" style="margin:8px 0"><span class="gachip" style="--c:#4ade80"><i></i>${ok} von ${C.length} in Ordnung</span>${bad ? `<span class="gachip" style="--c:#f87171"><i></i>${bad} Fehler</span>` : ""}</div>
      ${rows}<div class="gabtns"><button class="btn2" data-act="gaxprpdf">Als PDF drucken</button></div></div>`;
  }
  _gaPrfChange(f, t) {
    if (f !== "gaxprn") return false;
    (this._gaPrN = this._gaPrN || {})[t.dataset.c] = t.value;
    return true;
  }
  _gaPrfAct(a, b) {
    if (a === "gaxprs") { const c = b.dataset.c, n = (this._gaPrN || {})[c]; this._gaCall("garten_prf", { cid: c, s: b.dataset.s, n: n != null ? n : ((((this._gaD || {}).checks || []).find((x) => x.id === c) || {}).n || "") }, b.dataset.s === "ok" ? "Schritt in Ordnung" : b.dataset.s === "fail" ? "Fehler gemerkt" : "Schritt wieder offen").then((ok) => { if (ok && this._gaPrN) delete this._gaPrN[c]; }); }
    else if (a === "gaxprpdf") {
      const C = (this._gaD || {}).checks || [], w = window.open("", "_blank"); if (!w) { this._toast("Das Druckfenster wurde blockiert"); return; }
      const st = { ok: "In Ordnung", fail: "Fehler", "": "offen" };
      w.document.write(`<!doctype html><meta charset="utf-8"><title>Prüfliste Garten und Bewässerung</title><style>body{font:14px/1.4 system-ui,sans-serif;margin:32px;color:#111}h1{font-size:20px}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ccc;padding:6px 8px;text-align:left;vertical-align:top}small{color:#555}</style>
        <h1>Prüfliste Garten und Bewässerung</h1><small>Strom &amp; Wärme, Modul 10 · ${new Date().toLocaleDateString("de-DE")}</small>
        <table><thead><tr><th>#</th><th>Schritt</th><th>Das soll passieren</th><th>Ergebnis</th><th>Notiz</th></tr></thead><tbody>${C.map((c, i) => `<tr><td>${i + 1}</td><td>${esc(c.t)}</td><td>${esc(c.e)}</td><td>${st[c.s || ""]}</td><td>${esc(c.n || "")}</td></tr>`).join("")}</tbody></table><script>window.onload=()=>window.print()</script>`);
      w.document.close();
    }
  }
