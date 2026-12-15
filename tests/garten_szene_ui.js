// 2026.12.3n2: Modul 10 Build 2 – Szene rendert, Ebenen/Wasserglas schalten um, Bauen: hinzufügen, verschieben, drehen, rückgängig, speichern. Schaltet nichts.
const fs = require("fs");
const dir = process.argv[2];
const rd = (n) => fs.readFileSync(dir + "/" + n, "utf8");
const ic = () => "";
const C = eval(`${rd("03s-garten-szene.js")}\n${rd("03u-garten-3d.js")}\n(class { ${rd("12n-garten.js")} })`);
const G = eval(`${rd("03u-garten-3d.js")}\n({ GA_T, GA_BEISPIEL, gaSzene, gaKonflikt, gaFrei, GA_W, GA_D })`);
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
  ok(e.x >= 0 && e.y >= 0 && e.x + e.w <= G.GA_W + 1e-9 && e.y + e.d <= G.GA_D + 1e-9, "im Rahmen " + e.id);
  ok(e.w >= s.mn[0] && e.w <= s.mx[0] && e.d >= s.mn[1] && e.d <= s.mx[1] && e.h >= s.mn[2] && e.h <= s.mx[2], "Maße " + e.id);
  ok(!G.gaKonflikt(G.GA_BEISPIEL, e), "Überschneidung " + e.id);
}
const sz = G.gaSzene(G.GA_BEISPIEL, "b1", true);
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
ok(D.els.length === G.GA_BEISPIEL.length + 1 && D.sel === neu.id && !G.gaKonflikt(D.els, neu), "Hochbeet an freier Stelle");
a._gaAct("gaxdim", btn("w+")); ok(neu.w === 3.9, "breiter " + neu.w);
a._gaAct("gaxdim", btn("h-")); ok(neu.h === 0.6, "niedriger " + neu.h);
a._gaAct("gaxrot", btn()); ok(neu.w === 1.2 && neu.d === 3 && neu.rot === 90, "gedreht (Breite und Tiefe getauscht, Tiefe auf Maximum)");
a._gaAct("gaxzone", btn("2")); ok(neu.z === 2, "Zone");
// Überschneidung sperrt „Fertig“
neu.x = D.els[0].x; neu.y = D.els[0].y; ok(G.gaKonflikt(D.els, neu), "Überschneidung erkannt");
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
// Build 2 schaltet nichts
for (const f of ["12n-garten.js", "03u-garten-3d.js"]) ok(!/callService|turn_on|turn_off|homeassistant\./.test(rd(f)), "Build 2 darf nichts schalten");
ok(calls.every((c) => /garten_(get|save|reset)$/.test(c.type)), "nur Garten-Befehle");
console.log("ok");
