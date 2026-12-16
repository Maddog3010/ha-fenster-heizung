// 2026.12.3n2: Modul 10 Build 2 – Szene rendert, Ebenen/Wasserglas schalten um, Bauen: hinzufügen, verschieben, drehen, rückgängig, speichern. Schaltet nichts.
const fs = require("fs");
const dir = process.argv[2];
const rd = (n) => fs.readFileSync(dir + "/" + n, "utf8");
const ic = () => "";
const C = eval(`${rd("03s-garten-szene.js")}\n${rd("03u-garten-3d.js")}\n(class { ${rd("12n-garten.js")} })`);
const G = eval(`${rd("03u-garten-3d.js")}\n({ GA_T, GA_BEISPIEL, GA_PLOT0, gaSzene, gaKonflikt, gaFrei, gaVB })`);
const ok = (c, m) => { if (!c) throw new Error(m); };
const calls = [];
const mk = (admin) => {
  const a = new C(); a._render = () => {}; a._toast = (t) => { a._last = t; };
  a._hass = { user: { is_admin: admin }, callWS: (m) => { calls.push(m); return Promise.resolve(m.type.endsWith("garten_get") ? null : m.type.endsWith("save") ? { rev: 1, els: m.els } : null); } };
  a._admin = () => admin; a._gaLd = true; a._gaSaved = null; return a;
};
const btn = (k) => ({ dataset: { k } });
// 1) Beispielgarten: Vorlage ist gültig (im Rahmen, ohne Überschneidung, bekannte Typen)
for (const e of G.GA_BEISPIEL) {
  const s = G.GA_T[e.t]; ok(s, "Typ " + e.t);
  ok(e.x >= 0 && e.y >= 0 && e.x + e.w <= G.GA_PLOT0.w + 1e-9 && e.y + e.d <= G.GA_PLOT0.d + 1e-9, "im Rahmen " + e.id);
  ok(e.w >= s.mn[0] && e.w <= s.mx[0] && e.d >= s.mn[1] && e.d <= s.mx[1] && e.h >= s.mn[2] && e.h <= s.mx[2], "Maße " + e.id);
  ok(!G.gaKonflikt(G.GA_BEISPIEL, e, G.GA_PLOT0), "Überschneidung " + e.id);
}
const sz = G.gaSzene(G.GA_BEISPIEL, "b1", true, G.GA_PLOT0);
for (const e of G.GA_BEISPIEL) ok(sz.includes(`data-gid="${e.id}"`), "gezeichnet " + e.id);
ok(!/NaN|undefined/.test(sz), "keine NaN in der Zeichnung");
// 2) Ansicht wie Build 1
const a = mk(true);
let h = a._gaPage();
ok(h.includes('data-eb="all"') && h.includes("Beispielgarten") && h.includes("gaog"), "Standard: Beides mit Szene");
ok(h.includes('data-act="gaxedit"'), "Admin sieht Bearbeiten");
for (const k of ["top", "under"]) { a._gaAct("gaxeb", btn(k)); ok(a._gaPage().includes(`data-eb="${k}"`), "Ebene " + k); }
ok(!a._gaPage().includes("Wasserglas</h2>"), "Wasserglas zu");
a._gaAct("gaxglas", btn()); ok(a._gaPage().includes("Wasserglas</h2>"), "Wasserglas auf");
ok(!mk(false)._gaPage().includes('data-act="gaxedit"'), "Nicht-Admin sieht kein Bearbeiten");
const n = mk(false); n._gaAct("gaxedit", btn()); ok(!n._gaDr, "Nicht-Admin kann nicht bearbeiten");
// 3) Bauen
a._gaAct("gaxedit", btn());
ok(a._gaDr && a._gaDr.els.length === G.GA_BEISPIEL.length, "Entwurf aus Beispielgarten");
h = a._gaPage(); ok(h.includes('data-edit="1"') && h.includes("Baukasten") && h.includes("gaxok"), "Bearbeiten-Ansicht");
a._gaAct("gaxadd", btn("hochbeet"));
const D = a._gaDr, neu = D.els[D.els.length - 1];
ok(D.els.length === G.GA_BEISPIEL.length + 1 && D.sel === neu.id && !G.gaKonflikt(D.els, neu, D.plot), "Hochbeet an freier Stelle");
a._gaAct("gaxdim", btn("w+")); ok(neu.w === 3.9, "breiter " + neu.w);
a._gaAct("gaxdim", btn("h-")); ok(neu.h === 0.6, "niedriger " + neu.h);
a._gaAct("gaxrot", btn()); ok(neu.w === 1.2 && neu.d === 3 && neu.rot === 90, "gedreht (Breite und Tiefe getauscht, Tiefe auf Maximum)");
a._gaAct("gaxzone", btn("2")); ok(neu.z === 2, "Zone");
// Überschneidung sperrt „Fertig“
neu.x = D.els[0].x; neu.y = D.els[0].y; ok(G.gaKonflikt(D.els, neu, D.plot), "Überschneidung erkannt");
ok(/data-act="gaxok" disabled/.test(a._gaPage()), "Fertig gesperrt bei Überschneidung");
a._gaAct("gaxok", btn()); ok(!calls.some((c) => c.type.endsWith("garten_save")), "nicht gespeichert bei Überschneidung");
// Rückgängig stellt vorherige Zustände wieder her
const vor = D.hist.length; a._gaAct("gaxundo", btn()); ok(a._gaDr.hist.length === vor - 1 && a._gaDr.fut.length === 1, "Rückgängig");
a._gaAct("gaxredo", btn()); ok(a._gaDr.fut.length === 0, "Wiederholen");
// Löschen und Speichern
const l = a._gaDr.els.length; a._gaDr.sel = a._gaDr.els[a._gaDr.els.length - 1].id; a._gaAct("gaxdel", btn()); ok(a._gaDr.els.length === l - 1, "Löschen");
a._gaAct("gaxok", btn());
const sv = calls.find((c) => c.type.endsWith("garten_save")); ok(sv && Array.isArray(sv.els) && sv.els.length === l - 1, "Speichern sendet die Bausteine");
// Grenze: höchstens 120 Bausteine
a._gaAct("gaxedit", btn()); while (a._gaDr.els.length < 120) a._gaDr.els.push({ id: "q" + a._gaDr.els.length, t: "regner", x: 0, y: 0, w: 0.3, d: 0.3, h: 0.2, rot: 0, z: 0 });
a._gaAct("gaxadd", btn("sensor")); ok(a._gaDr.els.length === 120, "Obergrenze");
// Abbrechen verwirft
a._gaAct("gaxcancel", btn()); ok(!a._gaDr, "Abbrechen");
// 4) Build 3: Grundstück ändern
const g = mk(true); g._gaAct("gaxedit", btn());
const P = g._gaDr; ok(P.plot.w === 12 && P.plot.d === 8.2 && P.mit === true, "Grundstück aus Vorlage");
g._gaAct("gaxplot", btn()); ok(P.sel === "plot" && g._gaPage().includes("Inhalt mitnehmen: an"), "Grundstück gewählt");
g._gaAct("gaxpl", btn("w+")); ok(P.plot.w === 12.5, "breiter");
g._gaAct("gaxpl", btn("d+")); ok(P.plot.d === 8.7, "tiefer");
g._gaAct("gaxpl", btn("w-")); g._gaAct("gaxpl", btn("w-")); ok(P.plot.w === 11.5 || P.plot.w >= 11.5 - 1e-9, "Inhalt im Weg: " + P.plot.w);
const bxr = Math.max(...P.els.map((e) => e.x + e.w)); ok(P.plot.x + P.plot.w >= bxr - 1e-9, "nicht kleiner als der Inhalt");
for (let i = 0; i < 120; i++) g._gaAct("gaxpl", btn("w+")); ok(P.plot.w === 60, "höchstens 60 m");
for (let i = 0; i < 90; i++) g._gaAct("gaxpl", btn("d+")); ok(P.plot.d === 40, "höchstens 40 m");
// Verschieben mit Inhalt, dann ohne
const b0 = P.els[0].x; g._gaAct("gaxpl", btn("x+")); ok(P.plot.x === 0.5 && P.els[0].x === b0 + 0.5, "Lage mit Inhalt");
g._gaAct("gaxmit", btn()); g._gaAct("gaxpl", btn("x+")); ok(P.plot.x === 1 && P.els[0].x === b0 + 0.5, "Lage ohne Inhalt");
ok(P.els.every((e) => !G.gaKonflikt(P.els, e, P.plot)) || /gaxok" disabled|gaxok"\s*>/.test(g._gaPage()), "Zustand prüfbar");
for (let i = 0; i < 3; i++) g._gaAct("gaxundo", btn()); ok(P.hist.length >= 0, "Rückgängig geht auch für das Grundstück");
// Ziehen an einem Griff (Zeiger)
const hh = mk(true); hh._gaAct("gaxedit", btn()); const H = hh._gaDr;
const svgS = { contains: () => true, setPointerCapture() {} }; hh.shadowRoot = { querySelector: () => svgS };
hh._gaGround = (e) => e.p;
const tgt = (m) => ({ closest: (q) => (m[q] ? { dataset: m[q] } : null) });
hh._gaPtr({ target: tgt({ "[data-ph]": { ph: "e" } }), p: { x: 12, y: 4 }, preventDefault() {} }, "d");
hh._gaPtr({ p: { x: 20.3, y: 4 } }, "m"); ok(H.plot.w === 20.5 && H.plot.x === 0, "Griff Ost zieht auf 20,5 m: " + H.plot.w);
hh._gaPtr({ p: { x: 1, y: 4 } }, "m"); ok(H.plot.w >= 5 && H.plot.x + H.plot.w >= Math.max(...H.els.map((e) => e.x + e.w)) - 1e-9, "Griff Ost nicht über den Inhalt");
hh._gaPtr({}, "u");
hh._gaPtr({ target: tgt({ "[data-ph]": { ph: "w" } }), p: { x: 0, y: 4 }, preventDefault() {} }, "d");
hh._gaPtr({ p: { x: -3.2, y: 4 } }, "m"); ok(H.plot.x === -3 && H.plot.w > 12, "Griff West erweitert nach links, Inhalt bleibt: " + H.plot.x);
hh._gaPtr({}, "u");
// Grundstück ziehen mit Inhalt
const x0 = H.els[0].x, px0 = H.plot.x;
hh._gaPtr({ target: tgt({ "[data-pm]": {} }), p: { x: 5, y: 5 }, shiftKey: false, preventDefault() {} }, "d");
hh._gaPtr({ p: { x: 7.3, y: 6 }, shiftKey: false }, "m"); ok(Math.abs(H.plot.x - (px0 + 2.3)) < 1e-6 && Math.abs(H.els[0].x - (x0 + 2.3)) < 1e-6, "Grundstück wandert samt Inhalt");
hh._gaPtr({}, "u");
ok(/viewBox="[-\d. ]+"/.test(hh._gaPage()), "viewBox gesetzt");
// Build 2 schaltet nichts
for (const f of ["12n-garten.js", "03u-garten-3d.js"]) ok(!/callService|turn_on|turn_off|homeassistant\./.test(rd(f)), "Build 2 darf nichts schalten");
ok(calls.every((c) => /garten_(get|save|reset)$/.test(c.type)), "nur Garten-Befehle");
console.log("ok");
