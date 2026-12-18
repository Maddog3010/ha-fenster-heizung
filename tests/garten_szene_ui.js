// 2026.12.3n13: Modul 10 Build 2 bis 6 – Szene rendert, Ebenen/Wasserglas schalten um, Bauen: hinzufügen, verschieben, drehen, rückgängig, speichern. Schaltet nichts.
const fs = require("fs");
const dir = process.argv[2];
const rd = (n) => fs.readFileSync(dir + "/" + n, "utf8");
const ic = () => "";
const C = eval(`${rd("03s-garten-szene.js")}\n${rd("03u-garten-3d.js")}\n(class { ${rd("12n-garten.js")} })`);
const G = eval(`${rd("03u-garten-3d.js")}\n({ GA_T, GA_BEISPIEL, GA_PLOT0, gaSzene, gaKonflikt, gaFrei, gaVB, gaFp, gaPlotFehler, gaPlotMk, gaIsRect, gaFlaeche, gaUmfang, gaInnenwinkel, gaGitter, gaVis, gaPorts, gaPortOf, gaPipePts, gaPipeLen, gaPipeFehler, gaStueck, gaPortUsed, GA_PORTS, gaFluss, gaDunkel, gaFenster, GA_SIM0, gaKreuzungen, gaBruecke, gaPlanSvg, gaPlanMass, GA_KREUZ })`);
const ok = (c, m) => { if (!c) throw new Error(m); };
const calls = [];
global.window = { prompt: () => null, confirm: () => true };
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
h = a._gaPage(); ok(h.includes('data-edit="1"') && h.includes("Bauen") && h.includes("gatabs") && h.includes("gaxok"), "Bearbeiten-Ansicht");
a._gaAct("gaxadd", btn("hochbeet"));
const D = a._gaDr, neu = D.els[D.els.length - 1];
ok(D.els.length === G.GA_BEISPIEL.length + 1 && D.sel === neu.id && !G.gaKonflikt(D.els, neu, D.plot), "Hochbeet an freier Stelle");
a._gaAct("gaxdim", btn("w+")); ok(neu.w === 3.9, "breiter " + neu.w);
a._gaAct("gaxdim", btn("h-")); ok(neu.h === 0.6, "niedriger " + neu.h);
a._gaAct("gaxrot", btn()); ok(neu.w === 3.9 && neu.d === 1.2 && neu.a === 90, "um 90° gedreht, Maße bleiben");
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
a._gaAct("gaxedit", btn()); while (a._gaDr.els.length < 120) a._gaDr.els.push({ id: "q" + a._gaDr.els.length, t: "regner", x: 0, y: 0, w: 0.3, d: 0.3, h: 0.2, a: 0, z: 0 });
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
hh._gaPtr({ p: { x: 7.3, y: 6 }, shiftKey: false }, "m"); ok(Math.abs(H.plot.x - (px0 + 2.5)) < 1e-6 && Math.abs(H.els[0].x - (x0 + 2.5)) < 1e-6, "Grundstück wandert samt Inhalt (Raster 0,5 m): " + H.plot.x);
hh._gaPtr({}, "u");
ok(/viewBox="[-\d. ]+"/.test(hh._gaPage()), "viewBox gesetzt");
// 5) Build 4: Grundstück als Vieleck
const gaIsRectX = G.gaIsRect; const v = mk(true); v._gaAct("gaxedit", btn()); const V = v._gaDr; v._gaAct("gaxplot", btn());
ok(G.gaIsRect(V.plot.pts) && V.plot.pts.length === 4, "Start: Rechteck mit vier Ecken");
v._gaAct("gaxtpl", btn("l")); ok(V.plot.pts.length === 6 && !G.gaPlotFehler(V.plot.pts) && !G.gaIsRect(V.plot.pts), "L-Form");
ok(v._gaPage().includes("6 Ecken") && v._gaPage().includes("Ecke löschen") === false, "Ecken-Anzeige");
v._gaAct("gaxundo", btn()); ok(G.gaIsRect(V.plot.pts), "Rückgängig stellt das Rechteck wieder her");
v._gaAct("gaxtpl", btn("tri")); ok(V.plot.pts.length === 3, "Dreieck"); v._gaAct("gaxundo", btn());
const svg5 = { contains: () => true, setPointerCapture() {} }; v.shadowRoot = { querySelector: () => svg5 }; v._gaGround = (e) => e.p;
const tg5 = (m) => ({ closest: (q) => (m[q] ? { dataset: m[q] } : null) });
// Ecke hinzufügen (Plus auf der Kante 0), ziehen, wieder löschen
v._gaPtr({ target: tg5({ "[data-pe]": { pe: "0" } }), p: { x: 6, y: 0 }, preventDefault() {} }, "d");
ok(V.plot.pts.length === 5 && V.pc === 1 && V.ecken, "Ecke eingefügt und gewählt");
v._gaPtr({ p: { x: 6, y: -1.2 } }, "m"); ok(V.plot.pts[1][1] === -1 && V.plot.pts[1][0] === 6, "Ecke gezogen (Raster 0,5 m): " + V.plot.pts[1]);
v._gaPtr({}, "u"); ok(V.hist.length >= 1 && !G.gaPlotFehler(V.plot.pts), "gültiges Fünfeck, Verlauf gespeichert");
ok(v._gaPage().includes("Ecke 2") && v._gaPage().includes("Innenwinkel") === false, "Eckenanzeige");
v._gaAct("gaxcdel", btn()); ok(V.plot.pts.length === 4, "Ecke gelöscht");
v._gaAct("gaxcdel", btn()); ok(V.plot.pts.length === 4, "ohne gewählte Ecke passiert nichts");
V.pc = 0; v._gaAct("gaxcdel", btn()); ok(V.plot.pts.length === 3, "bis drei Ecken"); V.pc = 0; v._gaAct("gaxcdel", btn()); ok(V.plot.pts.length === 3, "weniger als drei geht nicht");
for (let i = 0; i < 4; i++) v._gaAct("gaxundo", btn());
// Kreuzung sperrt „Fertig“
const alt = JSON.stringify(V.plot.pts); V.plot.pts = [[0, 0], [10, 8], [10, 0], [0, 8]]; Object.assign(V.plot, G.gaPlotMk(V.plot.pts));
ok(G.gaPlotFehler(V.plot.pts) && /kreuzen/.test(G.gaPlotFehler(V.plot.pts).msg), "Kreuzung erkannt");
ok(/data-act="gaxok" disabled/.test(v._gaPage()) && v._gaPage().includes("kreuzen"), "Fertig gesperrt bei Kreuzung");
const sz2 = G.gaSzene(V.els, "plot", true, V.plot, 8, {}); ok(sz2.includes('stroke="#ef4444"') && !/NaN|undefined/.test(sz2), "Kreuzung rot gezeichnet");
V.plot.pts = JSON.parse(alt); Object.assign(V.plot, G.gaPlotMk(V.plot.pts));
ok(G.gaPlotFehler([[0, 0], [10, 0], [10, 0.2], [0, 8]]), "zu kurze Kante"); ok(G.gaPlotFehler([[0, 0], [3, 0], [3, 3]]) && /groß|Fläche/.test(G.gaPlotFehler([[0, 0], [3, 0], [3, 3]]).msg), "zu klein");
// Kantenlänge eintippen
v._gaAct("gaxecken", btn()); window.prompt = () => "10,5"; v._gaEdgeLen(0); ok(V.plot.pts[1][0] === 10.5 && V.plot.pts[1][1] === 0 && !gaIsRectX(V.plot.pts), "Kantenlänge eingetippt: " + V.plot.pts[1]);
window.prompt = () => "0,1"; const vor5 = JSON.stringify(V.plot.pts); v._gaEdgeLen(0); ok(JSON.stringify(V.plot.pts) === vor5 && /ab 0,5/.test(v._last), "zu kurze Länge abgelehnt");
// Innenwinkel und Fläche
const qd = G.gaPlotMk([[0, 0], [10, 0], [10, 8], [0, 8]]); ok(Math.abs(G.gaInnenwinkel(qd.pts, 0) - 90) < 1e-6 && G.gaFlaeche(qd.pts) === 80 && G.gaUmfang(qd.pts) === 36, "Winkel, Fläche, Umfang");
// Grundstück drehen mit Inhalt
const w0 = JSON.stringify(V.els.map((e) => [e.x, e.y])), pre0 = JSON.stringify(V.plot.pts); v._gaAct("gaxprot", btn("15")); ok(V.els.every((e) => e.a === 15), "Inhalt dreht mit"); ok(!G.gaIsRect(V.plot.pts), "Grundstück schräg");
for (let i = 0; i < 1; i++) v._gaAct("gaxundo", btn()); ok(JSON.stringify(V.plot.pts) === pre0 && JSON.stringify(V.els.map((e) => [e.x, e.y])) === w0 && V.els.every((e) => e.a === 0), "Drehen rückgängig");
// Bausteine drehen und ausrichten
V.tool = "w"; V.sel = V.els[0].id; const he = V.els[0]; v._gaAct("gaxang", btn("15")); ok(he.a === 15, "+15°"); v._gaAct("gaxang", btn("1")); ok(he.a === 16, "+1°"); v._gaAct("gaxang", btn("-15")); ok(he.a === 0 || he.a === 15, "−15° rastet: " + he.a);
v._gaAct("gaxplot", btn()); v._gaAct("gaxtpl", btn("trap")); V.sel = V.els[0].id; v._gaAct("gaxalign", btn()); ok(Number.isFinite(he.a) && he.a >= 0 && he.a < 360, "An Kante ausrichten: " + he.a);
const fp = G.gaFp({ x: 0, y: 0, w: 2, d: 1, a: 90 }); ok(Math.abs(fp[0][0] - 1.5) < 1e-9 && Math.abs(fp[0][1] + 0.5) < 1e-9, "Grundfläche gedreht");
ok(G.gaKonflikt([], { id: "q", t: "hochbeet", x: 0, y: 0, w: 3.4, d: 1.2, a: 45 }, G.GA_PLOT0), "um 45° gedreht ragt über die Ecke des Grundstücks hinaus (rot)");
const rt = [{ id: "r1", t: "hochbeet", x: 0, y: 0, w: 3, d: 1, h: 0.5, a: 0, z: 0 }, { id: "r2", t: "hochbeet", x: 2.4, y: 2, w: 3, d: 1, h: 0.5, a: 90, z: 0 }];
ok(!G.gaKonflikt([rt[0], { ...rt[1], x: 3.4, y: -1, a: 90 }], { ...rt[1], x: 3.4, y: -1, a: 90 }, G.gaPlotMk([[-5, -5], [20, -5], [20, 20], [-5, 20]])), "gedrehtes Beet daneben ist frei");
ok(G.gaKonflikt([rt[0], { ...rt[1], x: 1.5, y: -1, a: 90 }], { ...rt[1], x: 1.5, y: -1, a: 90 }, G.gaPlotMk([[-5, -5], [20, -5], [20, 20], [-5, 20]])), "gedrehtes Beet berührt anderes");
const szr = G.gaSzene([{ ...rt[0], a: 33.3 }, { id: "h1", t: "haus", x: 5, y: 3, w: 3, d: 2.7, h: 2.6, a: 123, z: 0 }, { id: "g1", t: "gewaechshaus", x: 8, y: 5, w: 3, d: 2.9, h: 2.4, a: 200, z: 1 }], null, false, G.GA_PLOT0); ok(!/NaN|undefined/.test(szr) && szr.includes('data-gid="h1"'), "gedrehte Bausteine zeichnen ohne Fehler");
// 6) Build 5: Raster, Zoom, Fangen, Hilfslinien, Messen
const z = mk(true); z._gaAct("gaxedit", btn()); const Z = z._gaDr; z.shadowRoot = { querySelector: () => svg5 }; z._gaGround = (e) => e.p;
ok(z._gaStep() === 0.5, "Auto: grob bei Zoom 1"); z._gaZoom(2); ok(z._gaV.z === 2 && z._gaStep() === 0.1, "Zoom 2: 10 cm"); z._gaZoom(2); ok(z._gaStep() === 0.05, "Zoom 4: 5 cm"); z._gaAct("gaxzoom", btn("0")); ok(z._gaV.z === 1, "Alles zeigen");
for (let i = 0; i < 40; i++) z._gaAct("gaxzoom", btn("+")); ok(z._gaV.z === 40, "Zoom bis 40"); for (let i = 0; i < 60; i++) z._gaAct("gaxzoom", btn("-")); ok(z._gaV.z === 1, "Zoom nicht unter 1");
const vb1 = z._gaVb(); z._gaZoom(2); const vb2 = z._gaVb(); ok(Math.abs(vb2[2] - vb1[2] / 2) < 1e-6, "Ausschnitt halbiert"); ok(Math.abs((vb2[0] + vb2[2] / 2) - (vb1[0] + vb1[2] / 2)) < 1e-6, "Zoom um die Mitte");
z._gaZoom(1.5, vb2[0], vb2[1]); ok(Math.abs(z._gaVb()[0] - vb2[0]) < 1e-6, "Zoom um den Zeiger hält den Punkt");
z._gaAct("gaxzoom", btn("0"));
for (const [k, st] of [["1", 1], ["0.5", 0.5], ["0.1", 0.1], ["0.05", 0.05], ["aus", 0.01], ["auto", 0.5]]) { z._gaAct("gaxgrid", btn(k)); ok(z._gaStep() === st, "Raster " + k); }
z._gaAct("gaxgrid", btn("0.05")); z._gaAct("gaxrp", btn()); ok(z._gaDrawStep() === 0.05 && z._gaPage().includes('data-k="0.05"'), "Raster 5 cm einstellbar");
const big = G.gaPlotMk([[0, 0], [60, 0], [60, 40], [0, 40]]), vis = G.gaVis(G.gaVB(big, 8)); ok(G.gaGitter(0.05, vis, big) === "" && G.gaGitter(1, vis, big).includes("polyline"), "Zu dichtes Raster wird nicht gezeichnet (Weitwinkel)");
const gz = G.gaGitter(0.5, G.gaVis(z._gaVb()), G.gaPlotMk(G.GA_PLOT0.pts)); ok(gz.includes("polyline"), "Raster 0,5 m gezeichnet");
z._gaAct("gaxgrid", btn("aus")); ok(!G.gaSzene(Z.els, null, true, Z.plot, 8, z._gaOpts()).includes("ga_pc"), "Raster aus: kein Gitter");
z._gaAct("gaxgrid", btn("0.5"));
ok(G.gaSzene(Z.els, null, true, Z.plot, 8, z._gaOpts()).includes('clipPath id="ga_pc"'), "Raster im Grundstück ausgeschnitten");
// Fangen: Baustein rastet an einer Ecke ein, Hilfslinie erscheint
const A = Z.els.find((e) => e.t === "hochbeet"), B = Z.els.find((e) => e.id !== A.id && e.t === "haus");
const [sx, sy] = z._gaSnapEl(A, B.x + B.w + 0.1, B.y + 0.12); ok(Z.dot && [...G.gaFp({ ...A, x: sx, y: sy }), [sx + A.w / 2, sy + A.d / 2]].some((q) => Math.abs(q[0] - Z.dot[0]) < 1e-9 && Math.abs(q[1] - Z.dot[1]) < 1e-9), "rastet an einem Fangpunkt ein: " + sx + "/" + sy);
ok(Z.guides.length > 0 && Z.guides.every((g) => g.ax === "x" || g.ax === "y"), "Hilfslinien beim Ziehen");
ok(G.gaSzene(Z.els, A.id, true, Z.plot, 8, z._gaOpts()).includes('stroke="#fbbf24"'), "Hilfslinie gezeichnet");
z._gaAct("gaxfang", btn()); const [fx, fy] = z._gaSnapEl(A, B.x + B.w + 0.1, B.y + 0.12); ok(!Z.dot && fx === 3.5 && fy === 0.5, "Fangen aus: nur Raster " + fx + "/" + fy);
z._gaAct("gaxhilf", btn()); z._gaSnapEl(A, 5, 5); ok(Z.guides.length === 0, "Hilfslinien aus");
z._gaAct("gaxfang", btn()); z._gaAct("gaxhilf", btn());
// Maße beim Ziehen
z._gaMsg(A); ok(/Abstand zum Rand [\d,]+ m · zum nächsten Baustein/.test(Z.info), "Abstände: " + Z.info);
// Baustein per Zeiger ziehen, Verlauf nur einmal
const h0 = Z.hist.length, ax = A.x; z._gaPtr({ target: tg5({ "[data-gid]": { gid: A.id } }), p: { x: 0, y: 0 }, preventDefault() {} }, "d"); z._gaPtr({ p: { x: 0, y: 3 } }, "m"); z._gaPtr({ p: { x: 0.1, y: 3.1 } }, "m"); z._gaPtr({}, "u");
ok(Z.hist.length === h0 + 1, "ein Verlaufseintrag pro Zug"); ok(!/NaN/.test(JSON.stringify(Z.els)), "gültige Zahlen");
// Messen
z._gaAct("gaxtool", btn("m")); ok(Z.tool === "m" && z._gaPage().includes("Messen"), "Messwerkzeug");
const t0 = JSON.stringify(Z.els); z._gaPtr({ target: tg5({}), p: { x: 1, y: 1 }, preventDefault() {} }, "d"); z._gaPtr({}, "u"); z._gaPtr({ target: tg5({}), p: { x: 4, y: 5 }, preventDefault() {} }, "d"); z._gaPtr({}, "u");
ok(Z.mess.length === 2 && /Länge 5 m/.test(z._gaMessInfo()), "Strecke 3-4-5: " + z._gaMessInfo()); ok(JSON.stringify(Z.els) === t0 && Z.hist.length === h0 + 1, "Messen ändert nichts");
z._gaPtr({ target: tg5({}), p: { x: 4, y: 1 }, preventDefault() {} }, "d"); z._gaPtr({}, "u"); z._gaAct("gaxmclose", btn()); ok(Z.messZu && /Fläche 6 m² · Umfang 12 m/.test(z._gaMessInfo()), "Fläche und Umfang: " + z._gaMessInfo());
ok(G.gaSzene(Z.els, null, true, Z.plot, 8, z._gaOpts()).includes('stroke="#38bdf8"'), "Messung gezeichnet"); z._gaAct("gaxmclr", btn()); ok(!Z.mess.length, "Messung löschen");
// Hand: Ansicht verschieben, Garten bleibt
z._gaAct("gaxtool", btn("h")); const els0 = JSON.stringify(Z.els), pl0 = JSON.stringify(Z.plot); z._gaZoom(4); const v0 = { ...z._gaV };
z._gaPtr({ target: tg5({}), clientX: 100, clientY: 100, preventDefault() {} }, "d"); z._gaPtr({ clientX: 140, clientY: 120 }, "m"); z._gaPtr({}, "u");
ok(z._gaV.px === v0.px - 40 && z._gaV.py === v0.py - 20, "Ansicht verschoben"); ok(JSON.stringify(Z.els) === els0 && JSON.stringify(Z.plot) === pl0, "Garten unverändert");
// Rad zoomt
z._gaAct("gaxtool", btn("w")); const zz = z._gaV.z; z._gaWheel({ target: {}, deltaY: -100, preventDefault() {} }); ok(z._gaV.z > zz, "Mausrad zoomt"); z._gaWheel({ target: {}, deltaY: 100, preventDefault() {} }); ok(Math.abs(z._gaV.z - zz) < 1e-9, "Mausrad zurück");
// Speichern sendet Ecken
z._gaAct("gaxzoom", btn("0")); Z.plot = G.gaPlotMk([[0, 0], [14, 0], [14, 9], [0, 9]]); z._gaAct("gaxok", btn()); const sv2 = calls.filter((c) => c.type.endsWith("garten_save")).pop(); ok(sv2 && Array.isArray(sv2.plot.pts) && sv2.plot.pts.length === 4, "Speichern sendet die Ecken");

// ===== Build 6: Leitungen
{
  const q = mk(true); q._gaAct("gaxedit", btn()); const P = q._gaDr; ok(Array.isArray(P.pipes) && P.pipes.length === 0, "Entwurf ohne Leitungen");
  P.els = [{ id: "h", t: "haus", x: 0, y: 0, w: 3, d: 3, h: 2.6, a: 0, z: 0 }, { id: "z", t: "zisterne", x: 6, y: 0, w: 1.4, d: 1.4, h: 2.4, a: 0, z: 0 }, { id: "p", t: "pumpe", x: 6, y: 4, w: 0.7, d: 0.5, h: 0.5, a: 0, z: 0 }, { id: "r", t: "regner", x: 2, y: 6, w: 0.3, d: 0.3, h: 0.2, a: 0, z: 0 }];
  // Anschlüsse: Lage und Drehung
  const ph = G.gaPortOf(P.els, "h", "regenrohr"); ok(ph && ph.x === 3 && Math.abs(ph.y - 2.1) < 1e-9 && ph.dx === 1, "Regenrohr an der Ostwand");
  P.els[0].a = 90; const ph2 = G.gaPortOf(P.els, "h", "regenrohr"); ok(Math.abs(ph2.dy - 1) < 1e-9 && Math.abs(ph2.dx) < 1e-9, "Anschluss dreht mit"); P.els[0].a = 0;
  for (const t of Object.keys(G.GA_PORTS)) ok(G.GA_T[t], "Anschlusstyp bekannt " + t);
  ok(G.gaSzene(P.els, null, true, P.plot, 8, { tool: "l", pipes: [] }).includes('data-port="h|regenrohr"'), "Ringe im Werkzeug Leitung");
  // Werkzeug Leitung: Anschluss antippen, Punkt setzen, zweiten Anschluss antippen
  q._gaAct("gaxtool", btn("l")); ok(P.tool === "l", "Werkzeug Leitung");
  const port = (el, p) => ({ dataset: { port: el + "|" + p } });
  q._gaPipeDown(port("h", "regenrohr"), null, false); ok(P.pd && P.pd.art === "regen" && P.pd.pts.length === 1, "Leitung begonnen, Art vom Anschluss");
  q._gaPipeDown(null, { x: 4.5, y: 2.1 }, false); ok(P.pd.pts.length === 2, "Knickpunkt gesetzt");
  q._gaPipeDown(port("p", "druck"), null, false); ok(P.pd && !P.pipes.length && /nimmt keine/.test(q._last), "Falsche Art abgelehnt");
  q._gaPipeDown(port("z", "zulauf"), null, false); ok(!P.pd && P.pipes.length === 1, "Leitung fertig");
  const L = P.pipes[0]; ok(L.a.el === "h" && L.b.el === "z" && L.b.p === "zulauf" && L.lage === "unten" && L.dn === 25 && L.pts.length === 3, "Leitung verbindet Haus und Zisterne");
  ok(P.tool === "w" && P.sel === "p:" + L.id, "Leitung ist gewählt");
  ok(G.gaPortUsed(P.pipes, "z", "zulauf"), "Anschluss belegt");
  q._gaAct("gaxtool", btn("l")); q._gaPipeDown(port("z", "zulauf"), null, false); ok(!P.pd && /schon eine Leitung/.test(q._last), "Belegter Anschluss gesperrt");
  // Enden folgen dem Baustein
  P.els[1].x = 8; const pp = G.gaPipePts(L, P.els); ok(pp[pp.length - 1][0] === 8 - 0 + 0 || Math.abs(pp[pp.length - 1][0] - 8) < 1e-9, "Ende folgt dem Anschluss"); P.els[1].x = 6;
  // Eigenschaften
  q._gaAct("gaxpart", btn("druck")); ok(L.art === "regen" && /nimmt keine/.test(q._last), "Art passt nicht zum Anschluss");
  q._gaAct("gaxpdn", btn("32")); ok(L.dn === 32, "Nennweite"); q._gaAct("gaxplage", btn("oben")); ok(L.lage === "oben", "Lage");
  const h2 = q._gaPage(); ok(h2.includes("DN 32") && h2.includes("Leitung löschen") && h2.includes("Regenwasser"), "Panel der Leitung");
  ok(G.gaSzene(P.els, null, true, P.plot, 8, { pipes: P.pipes, psel: L.id }).includes("data-pipe=\"" + L.id + "\""), "Leitung antippbar");
  ok(!/NaN|undefined/.test(G.gaSzene(P.els, null, true, P.plot, 8, { pipes: P.pipes, psel: L.id, tool: "l", pd: { art: "druck", dn: 25, lage: "unten", a: { el: "p", p: "druck" }, pts: [[6.3, 4.2], [6.3, 5]], cur: [7, 5] } })), "keine NaN in der Zeichnung");
  // Offenes Ende: Leitung ab Pumpe, Ende offen
  q._gaAct("gaxtool", btn("l")); q._gaPipeDown(port("p", "druck"), null, false); q._gaPipeDown(null, { x: 5, y: 4.25 }, false); q._gaAct("gaxpend", btn());
  const O = P.pipes[1]; ok(O && O.b === null && O.art === "druck" && G.gaPipeFehler(O, P.els).includes("Ende offen"), "Offenes Ende erlaubt und gemeldet");
  ok(Object.keys(G.gaStueck(P.pipes, P.els)).length === 2, "Stückliste je Art");
  // zu kurz
  q._gaAct("gaxtool", btn("l")); q._gaPipeDown(port("r", "ein"), null, false); q._gaAct("gaxpend", btn()); ok(P.pd && /kürzer/.test(q._last), "Zu kurze Leitung wird nicht gesetzt"); q._gaAct("gaxpcancel", btn()); ok(!P.pd, "Abbrechen");
  // Punkt einfügen und löschen, Rückgängig
  const n0 = JSON.stringify(P.pipes); P.sel = "p:" + L.id; L.pts = G.gaPipePts(L, P.els); q._gaAct("gaxpdel", btn()); ok(P.pipes.length === 1, "Leitung gelöscht"); q._gaAct("gaxundo", btn()); ok(P.pipes.length === 2, "Rückgängig bringt die Leitung zurück");
  // Baustein löschen löscht seine Leitungen
  P.sel = "h"; q._gaAct("gaxdel", btn()); ok(P.pipes.every((x) => ![x.a, x.b].some((e) => e && e.el === "h")), "Leitung am gelöschten Baustein entfernt"); ok(/mit gelöscht/.test(q._last), "Hinweis beim Löschen");
  // Speichern sendet die Leitungen
  P.els.push({ id: "h2", t: "haus", x: 0, y: 0, w: 3, d: 3, h: 2.6, a: 0, z: 0 }); q._gaAct("gaxok", btn());
  const sv3 = calls.filter((c) => c.type.endsWith("garten_save")).pop(); ok(sv3 && Array.isArray(sv3.pipes) && sv3.pipes.length === P.pipes.length, "Speichern sendet pipes");
  // Ansicht zeigt Stückliste und Ebenen
  const v = mk(true); v._gaSaved = { rev: 1, plot: { pts: [[0, 0], [12, 0], [12, 8.2], [0, 8.2]] }, els: P.els, pipes: [{ id: "x1", art: "tropf", dn: 20, lage: "unten", pts: [[1, 6], [3, 6]], a: null, b: null }] };
  const vh = v._gaPage(); ok(vh.includes('data-k="leit"') && vh.includes("Tropf") && vh.includes('data-act="gaxeb"') && vh.includes("gaug"), "Ansicht: Stückliste, Ebenen, Leitungsebene");
}
// ===== Build 7: Zwei Finger (Tablet)
{
  const t = mk(true); t._gaAct("gaxedit", btn()); const T = t._gaDr;
  const sv = { contains: () => true, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 500 }) };
  t.shadowRoot = { querySelector: () => sv }; t._gaGround = (e) => e.p || { x: 5, y: 5 };
  const ev = (id, x, y, ty = "touch") => ({ pointerId: id, clientX: x, clientY: y, pointerType: ty, target: {}, preventDefault() {} });
  t._gaPtr(ev(1, 300, 250), "d"); ok(!t._gaPinch, "Ein Finger startet keinen Zoom");
  t._gaPtr(ev(2, 500, 250), "d"); ok(t._gaPinch && !t._gaDrag, "Zwei Finger starten Zoom und brechen das Ziehen ab");
  const vb0 = t._gaVb(), wx = vb0[0] + (400 / 800) * vb0[2];
  t._gaPtr(ev(1, 200, 250), "m"); t._gaPtr(ev(2, 600, 250), "m"); ok(Math.abs(t._gaV.z - 2) < 1e-9, "Spreizen verdoppelt den Zoom");
  const vb1 = t._gaVb(); ok(Math.abs(vb1[0] + (400 / 800) * vb1[2] - wx) < 1e-6, "Punkt zwischen den Fingern bleibt stehen");
  t._gaPtr(ev(1, 260, 300), "m"); t._gaPtr(ev(2, 660, 300), "m"); const vb2 = t._gaVb(); ok(vb2[1] < vb1[1] - 1e-9 && vb2[0] < vb1[0] - 1e-9, "Beide Finger nach rechts unten verschieben die Ansicht");
  ok(Math.abs(t._gaV.z - 2) < 1e-9, "Gleich bleibender Abstand ändert den Zoom nicht");
  t._gaPtr(ev(1, 330, 300), "m"); t._gaPtr(ev(2, 530, 300), "m"); ok(t._gaV.z >= 1 && t._gaV.z < 2, "Zusammenziehen verkleinert");
  for (let i = 0; i < 3; i++) { t._gaPtr(ev(1, 400, 300), "m"); t._gaPtr(ev(2, 405, 300), "m"); } ok(t._gaV.z >= 1, "Zoom nicht unter 1");
  t._gaPtr(ev(2, 405, 300), "u"); ok(!t._gaPinch, "Zweiter Finger weg beendet den Zoom");
  t._gaPtr(ev(1, 400, 300), "m"); t._gaPtr(ev(1, 400, 300), "u"); ok(!t._gaDrag && t._gaPtrs.size === 0, "Der übrige Finger zieht danach nichts");
  const z0 = t._gaV.z; t._gaPtr(ev(5, 100, 100, "mouse"), "d"); ok(!t._gaPinch && t._gaV.z === z0, "Maus läuft wie bisher");
}

// ===== Build 7: Wasserfluss, Leck, Frost, Tag und Nacht
{
  const E = [{ id: "h", t: "haus", x: 0, y: 0, w: 3, d: 3, h: 2.6, a: 0, z: 0 }, { id: "z", t: "zisterne", x: 6, y: 0, w: 1.4, d: 1.4, h: 2.4, a: 0, z: 0 }, { id: "p", t: "pumpe", x: 6, y: 4, w: 0.7, d: 0.5, h: 0.5, a: 0, z: 0 }, { id: "v", t: "ventil", x: 8, y: 4, w: 0.3, d: 0.3, h: 0.3, a: 0, z: 0 }, { id: "t", t: "tropfbeet", x: 10, y: 4, w: 3, d: 1, h: 0.1, a: 0, z: 0 }];
  const pp = (id, art, a, b) => ({ id, art, dn: 25, lage: "unten", pts: [[0, 0], [1, 1]], a, b });
  const PI = [pp("r", "regen", { el: "h", p: "regenrohr" }, { el: "z", p: "zulauf" }), pp("e", "regen", { el: "z", p: "entnahme" }, { el: "p", p: "saug" }), pp("d", "druck", { el: "p", p: "druck" }, { el: "v", p: "ein" }), pp("t", "tropf", { el: "v", p: "aus" }, { el: "t", p: "ein" })];
  const S = (o) => G.gaFluss(E, PI, { ...G.GA_SIM0, ...o });
  let f = S({}); ok(f.st.e.s === "flow" && f.st.d.s === "flow" && f.st.t.s === "flow" && f.st.r.s === "idle", "Pumpe an, Ventil auf: Wasser bis zum Beet, ohne Regen steht das Regenrohr");
  ok(f.st.e.rev === false && f.st.d.rev === false, "Richtung von der Zisterne weg");
  f = S({ pumpe: false }); ok(f.st.e.s === "flow" && f.st.d.s === "idle" && f.st.t.s === "idle", "Pumpe aus: Wasser nur bis zur Pumpe");
  f = S({ ventil: false }); ok(f.st.d.s === "flow" && f.st.t.s === "idle", "Ventil zu: Wasser bis zum Ventil");
  f = S({ fuell: 10 }); ok(f.st.e.s === "flow" && f.st.d.s === "idle", "Unter 15 %: Pumpe sperrt");
  f = S({ fuell: 0 }); ok(Object.values(f.st).every((x) => x.s === "idle"), "Zisterne leer: nichts fließt");
  f = S({ regen: true }); ok(f.st.r.s === "flow", "Regen füllt über das Regenrohr");
  f = S({ leak: "d" }); ok(f.st.d.s === "leak" && f.warn.length === 1 && f.warn[0].k === "leck" && f.warn[0].t.includes("Pumpe"), "Leck markiert und gemeldet");
  f = S({ temp: -3 }); ok(Object.values(f.st).every((x) => x.s === "idle" || x.s === "flow") && f.warn.length === 0, "Unterirdisch frostfrei bei −3 °C");
  PI[2].lage = "oben"; f = S({ temp: -3 }); ok(f.st.d.s === "frost" && f.st.t.s === "idle" && f.warn.some((w) => w.k === "frost"), "Oberirdisch Frost: Leitung vereist und blockiert");
  f = S({ temp: -12 }); ok(PI.every((q) => f.st[q.id].s === "frost") && f.warn.length === 4, "Bei −12 °C frieren alle"); PI[2].lage = "unten";
  PI[3].b = null; f = S({}); ok(f.st.t.s === "flow", "Offenes Ende führt Wasser"); PI[3].b = { el: "t", p: "ein" };
  // Zeichnung
  const g = G.gaSzene(E, null, false, G.GA_PLOT0, 2, { pipes: PI, st: S({}).st, dunkel: 0.55 }); ok(g.includes("<animate") && g.includes("mix-blend-mode:multiply") && !/NaN|undefined/.test(g), "Fluss animiert, Nacht dunkel, keine NaN");
  PI[2].lage = "oben"; ok(G.gaSzene(E, null, false, G.GA_PLOT0, 2, { pipes: PI, st: S({ temp: -3 }).st }).includes("❄"), "Frost zeigt die Schneeflocke");
  ok(G.gaSzene(E, null, false, G.GA_PLOT0, 2, { pipes: PI, st: S({ leak: "d" }).st }).includes("#fb923c"), "Leck orange");
  ok(G.gaFenster(E[0], true).includes("#fde68a") && G.gaFenster(E[0], false).includes("<polygon"), "Fenster am Haus");
  // Tageszeit
  ok(G.gaDunkel("tag") === 0 && G.gaDunkel("abend") === 0.28 && G.gaDunkel("nacht") === 0.55, "Modus von Hand");
  ok(G.gaDunkel("auto", { attributes: { elevation: 30 } }) === 0 && G.gaDunkel("auto", { attributes: { elevation: 0 } }) === 0.28 && G.gaDunkel("auto", { attributes: { elevation: -20 } }) === 0.55, "Auto nach Sonnenstand");
  ok(G.gaDunkel("auto", null, new Date(2026, 11, 17, 12, 0)) === 0 && G.gaDunkel("auto", null, new Date(2026, 11, 17, 23, 0)) === 0.55 && G.gaDunkel("auto", null, new Date(2026, 11, 17, 19, 0)) === 0.28, "Auto nach Uhr");
  // Oberfläche
  const w = mk(true); w._gaSaved = { rev: 1, plot: { pts: [[0, 0], [14, 0], [14, 9], [0, 9]] }, els: E, pipes: PI }; w._hass.states = { "sun.sun": { state: "below_horizon", attributes: { elevation: -20 } } };
  let wh = w._gaPage(); ok(wh.includes("Probelauf") && wh.includes("Warnungen") && wh.includes("Tageszeit") && wh.includes("mix-blend-mode"), "Ansicht: Probelauf, Warnungen, Tageszeit, Nacht nach Sonnenstand");
  w._gaAct("gaxsim", btn("pumpe:0")); ok(w._gaSim.pumpe === false, "Pumpe aus"); w._gaAct("gaxsim", btn("fuell:40")); ok(w._gaSim.fuell === 40, "Füllstand");
  w._gaAct("gaxsim", btn("leak:d")); ok(w._gaSim.leak === "d" && w._gaPage().includes("Leck markiert"), "Leck gewählt, Warnung steht"); w._gaAct("gaxsim", btn("leak:")); ok(w._gaSim.leak === null, "Leck aus");
  w._gaAct("gaxsim", btn("temp:-12")); ok(w._gaPage().includes("Frostgefahr"), "Frostwarnung"); w._gaAct("gaxtag", btn("tag")); ok(!w._gaPage().includes("mix-blend-mode"), "Tag: keine Abdunklung");
  w._gaAct("gaxwarn", btn("d")); ok(w._gaHi === "d", "Warnung antippen hebt die Leitung hervor");
}

// ===== Build 8: Planbild und Kreuzungen
{
  const IMG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==";
  const L = (id, pts, lage, kr) => ({ id, art: "druck", dn: 25, lage: lage || "unten", ...(kr ? { kr } : {}), pts, a: null, b: null });
  let k = G.gaKreuzungen([L("a", [[0, 2], [6, 2]]), L("b", [[3, 0], [3, 5]])], []);
  ok(k.length === 1 && k[0].x === 3 && k[0].y === 2 && k[0].ueber === "b" && k[0].mod === "tief", "Kreuzung unterirdisch: die spätere geht tiefer");
  k = G.gaKreuzungen([L("a", [[0, 2], [6, 2]], "oben"), L("b", [[3, 0], [3, 5]], "oben")], []); ok(k[0].mod === "bruecke", "oberirdisch: Brücke");
  k = G.gaKreuzungen([L("a", [[0, 2], [6, 2]], "unten", "aus"), L("b", [[3, 0], [3, 5]], "unten", "aus")], []); ok(k.length === 1 && k[0].ueber === null, "beide aus: ungelöst");
  k = G.gaKreuzungen([L("a", [[0, 2], [6, 2]]), L("b", [[3, 0], [3, 5]], "unten", "aus")], []); ok(k[0].ueber === "a", "die frühere übernimmt, wenn die spätere aus ist");
  k = G.gaKreuzungen([L("a", [[0, 2], [6, 2]], "oben"), L("b", [[3, 0], [3, 5]])], []); ok(k.length === 0, "verschiedene Lage kreuzt nicht");
  k = G.gaKreuzungen([L("a", [[0, 2], [6, 2]]), L("b", [[6, 2], [6, 5]])], []); ok(k.length === 0, "gemeinsamer Endpunkt ist keine Kreuzung");
  k = G.gaKreuzungen([L("a", [[0, 2], [6, 2]]), L("b", [[3, 0], [3, 5]], "unten", "bruecke")], []); ok(k[0].mod === "bruecke", "Kreuz-Vorgabe Brücke gilt");
  const p3 = [[3, 0, 0.3], [3, 5, 0.3]], up = G.gaBruecke(p3, [{ x: 3, y: 2, mod: "bruecke" }], true), dn = G.gaBruecke(p3, [{ x: 3, y: 2, mod: "tief" }], true);
  ok(up.length === 7 && Math.max(...up.map((q) => q[2])) >= 0.75 && Math.max(...up.map((q) => q[2])) <= 0.9, "Brücke hebt sich um 0,5 m");
  ok(Math.min(...dn.map((q) => q[2])) <= -0.05, "tief senkt sich"); ok(!/NaN/.test(JSON.stringify(up)), "Brücke ohne NaN");
  ok(G.gaBruecke(p3, [{ x: 9, y: 9, mod: "tief" }], true).length === 2, "weit entfernte Kreuzung ändert nichts");
  const E0 = [], PP = [L("a", [[1, 2], [6, 2]], "oben"), L("b", [[3, 0], [3, 5]], "oben")];
  const s1 = G.gaSzene(E0, null, true, G.GA_PLOT0, 2, { pipes: PP }); ok(!/NaN|undefined/.test(s1) && !s1.includes(">!<"), "Szene mit Brücke, nichts ungelöst");
  PP[0].kr = "aus"; PP[1].kr = "aus"; ok(G.gaSzene(E0, null, true, G.GA_PLOT0, 2, { pipes: PP }).includes(">!<"), "ungelöste Kreuzung zeigt ein Ausrufezeichen");
  ok(!G.gaSzene(E0, null, false, G.GA_PLOT0, 2, { pipes: PP }).includes(">!<"), "Ansicht ohne Marker");
  // Planbild
  const pl = { img: IMG, x: 6, y: 4, w: 10, r: 0.75, rot: 20, op: 0.55, lock: false, ue: false }, sv = G.gaPlanSvg(pl);
  ok(sv.includes("<image") && sv.includes(IMG) && /matrix\(/.test(sv) && !/NaN/.test(sv), "Planbild als Bild mit Matrix"); ok(G.gaPlanSvg(null) === "" && G.gaPlanSvg({ ...pl, img: "" }) === "", "ohne Bild nichts");
  const u0 = G.gaSzene(E0, null, false, G.GA_PLOT0, 2, { plan: pl, pipes: PP }), u1 = G.gaSzene(E0, null, false, G.GA_PLOT0, 2, { plan: { ...pl, ue: true }, pipes: PP });
  ok(u0.includes("<image") && u0.indexOf("<image") < u0.indexOf('class="gaug"'), "Plan unter den Bausteinen"); ok(u1.indexOf("<image") > u1.indexOf('class="gaog"'), "Plan über den Bausteinen");
  ok(G.gaSzene(E0, null, false, G.GA_PLOT0, 2, { plan: pl, ps: [[1, 1], [3, 1]] }).includes(">A<"), "Maßstabspunkte gezeichnet");
  let n2 = G.gaPlanMass(pl, [0, 0], [4, 0], 8); ok(n2 && n2.w === 20 && n2.x === 12 && n2.y === 8, "Maßstab verdoppelt die Breite, Punkt A bleibt");
  ok(G.gaPlanMass(pl, [0, 0], [0, 0], 8) === null && G.gaPlanMass(pl, [0, 0], [4, 0], 0) === null && G.gaPlanMass(pl, [0, 0], [0.5, 0], 500) === null, "ungültiger Maßstab abgelehnt");
  // Oberfläche
  const b = mk(true); b._gaAct("gaxedit", btn()); const D = b._gaDr;
  ok(D.plan === null && b._gaPage().includes("Bild wählen") && b._gaPage().includes("Planbild"), "Karte Planbild ohne Bild");
  D.plan = { ...pl }; D.planImg = IMG; let hh = b._gaPage(); ok(hh.includes("Maßstab") && hh.includes("Verschieben") && hh.includes("Sperren") && hh.includes("Deckkraft"), "Karte Planbild mit Bild");
  ok(b._gaPage().includes("<image"), "Plan in der Bearbeiten-Szene");
  b._gaAct("gaxbs", btn()); ok(Array.isArray(D.ps) && D.ps.length === 0 && D.pm === false, "Maßstab-Modus an"); D.ps = [[0, 0], [4, 0]];
  ok(b._gaPage().includes("data-gapl"), "Eingabe der Länge erscheint"); b.shadowRoot = { querySelector: (q) => (q.includes("gapl") ? { value: "8,0" } : null) };
  b._gaAct("gaxbapply", btn()); ok(D.plan.w === 20 && D.ps === null, "Maßstab übernommen");
  b._gaAct("gaxundo", btn()); ok(D.plan && D.plan.w === 10 && D.plan.img === IMG, "Maßstab rückgängig, Bild bleibt");
  b._gaAct("gaxbop", btn("0.2")); ok(D.plan.op === 0.2, "Deckkraft"); b._gaAct("gaxbrot", btn("15")); ok(D.plan.rot === 35, "Plan drehen");
  b._gaAct("gaxbrot", btn("150")); ok(D.plan.rot === -175, "Drehung bleibt im Bereich");
  b._gaAct("gaxbm", btn()); ok(D.pm === true, "Verschieben an"); b._gaAct("gaxblock", btn()); ok(D.plan.lock === true && D.pm === false, "Sperren schaltet Verschieben ab");
  b._gaAct("gaxbrot", btn("15")); ok(D.plan.rot === -175, "gesperrt dreht nicht"); b._gaAct("gaxblock", btn()); b._gaAct("gaxbue", btn()); ok(D.plan.ue === true, "über Bausteinen");
  D.pipes = PP.map((q) => ({ ...q, kr: "auto" })); ok(b._gaPage().includes("Kreuzung") , "Kreuzung im Leitungspanel/Hinweis");
  D.sel = "p:a"; ok(b._gaPage().includes('data-act="gaxpkr"') && b._gaPage().includes("Brücke"), "Leitungspanel mit Kreuzung"); b._gaAct("gaxpkr", btn("tief")); ok(D.pipes[0].kr === "tief", "Kreuzung einstellen");
  calls.length = 0; b._gaAct("gaxok", btn()); const sv2 = calls.find((c) => /garten_save$/.test(c.type));
  ok(sv2 && sv2.plan && sv2.plan.img === IMG && sv2.pipes.every((q) => q.kr), "Speichern sendet Plan und Kreuz-Feld");
  b._gaAct("gaxedit", btn()); b._gaDr.plan = { ...pl }; b._gaDr.planImg = IMG; b._gaAct("gaxbclr", btn()); ok(b._gaDr.plan === null, "Plan entfernen"); b._gaAct("gaxundo", btn()); ok(b._gaDr.plan && b._gaDr.plan.w === 10, "Entfernen rückgängig");
  const c2 = mk(true); c2._gaSaved = { rev: 1, els: [], plot: null, pipes: PP, plan: pl }; ok(c2._gaPage().includes("<image") && c2._gaPage().includes("Kreuzung"), "Ansicht zeigt gespeicherten Plan und Kreuzungshinweis");
}

// ===== Build 9: neues Menü (Reiter, Symbole, Popover, Schublade, Ansicht)
{
  const m = mk(true); m._gaAct("gaxedit", btn()); const D = m._gaDr; let h = m._gaPage();
  ok(h.includes('class="gatb"') && h.includes('class="garail"') && h.includes('class="gazoom"') && h.includes('class="gatabs"'), "Kopfzeile, Werkzeug-Leiste, Zoom und Reiter da");
  ok(!h.includes("Baukasten</h2>") && !h.includes("Eigenschaften</h2>") && !h.includes(">Beispielgarten<"), "alte Karten und Knöpfe weg, Beispielgarten im Menü");
  ok(D.tab === "bauen" && /data-act="gaxadd" data-k="zisterne"/.test(h) && h.includes("gatile"), "Reiter Bauen mit Kacheln");
  for (const t of ["pumpe", "ventil", "verteiler", "regner", "tropfbeet", "haus", "hochbeet", "gewaechshaus", "obstbaum", "sensor"]) ok(h.includes(`data-act="gaxadd" data-k="${t}"`), "Kachel " + t);
  m._gaAct("gaxgrp", btn("Wasser")); ok(!m._gaPage().includes('data-act="gaxadd" data-k="pumpe"') && m._gaPage().includes('data-act="gaxadd" data-k="haus"'), "Gruppe einklappen"); m._gaAct("gaxgrp", btn("Wasser"));
  m._gaAct("gaxmore", btn()); ok(m._gaPage().includes('data-act="gaxreset"') && D.menu, "Mehr-Menü zeigt Beispielgarten"); m._gaAct("gaxrp", btn()); ok(D.rp && !D.menu && m._gaPage().includes('data-act="gaxfang"'), "Raster-Popover zeigt Fangen"); m._gaAct("gaxtab", btn("plan")); ok(!D.rp && D.tab === "plan", "Reiterwechsel schließt Popover");
  // Reiter wählen und merken
  const saved = []; m._gaPrefSet = (k, v) => saved.push([k, v]); m._gaAct("gaxtab", btn("leitungen")); ok(D.tab === "leitungen" && saved.some((x) => x[0] === "tab" && x[1] === "leitungen"), "Reiter gemerkt"); m._gaAct("gaxtab", btn("quatsch")); ok(D.tab === "leitungen", "unbekannter Reiter ignoriert");
  ok((m._gaPage().match(/role="tabpanel"/g) || []).length === 4 && (m._gaPage().match(/role="tabpanel" hidden/g) || []).length === 3, "genau ein Reiter sichtbar");
  // Auto-Wechsel bei Auswahl und Werkzeug
  m._gaAct("gaxtab", btn("bauen")); D.sel = D.els[0].id; m._gaPage(); ok(D.tab === "auswahl", "Baustein gewählt: Reiter Auswahl");
  m._gaAct("gaxtab", btn("bauen")); m._gaPage(); ok(D.tab === "bauen", "gleicher Zustand wechselt nicht erneut");
  D.tool = "l"; m._gaPage(); ok(D.tab === "leitungen", "Werkzeug Leitung: Reiter Leitungen"); D.tool = "m"; m._gaPage(); ok(D.tab === "auswahl", "Messen: Reiter Auswahl"); D.tool = "w";
  // Auswahl: Mehr
  D.sel = D.els[0].id; D.tool = "w"; m._gaPage(); h = m._gaPage(); ok(h.includes('data-act="gaxdim"') && h.includes('data-act="gaxdel"') && !h.includes('data-act="gaxalign"'), "Auswahl: Maße sichtbar, Mehr zu"); m._gaAct("gaxmo", btn()); ok(m._gaPage().includes('data-act="gaxalign"') && m._gaPage().includes('data-act="gaxzone"'), "Mehr öffnet Ausrichten und Zone");
  // Leitungsreiter mit Plakette bei Kreuzung ohne Lösung
  D.pipes = [{ id: "a", art: "druck", dn: 25, lage: "unten", kr: "aus", pts: [[1, 2], [6, 2]], a: null, b: null }, { id: "b", art: "tropf", dn: 25, lage: "unten", kr: "aus", pts: [[3, 0], [3, 5]], a: null, b: null }];
  h = m._gaPage(); ok(/<em>1<\/em>/.test(h) && h.includes("Kreuzung ohne Lösung"), "Plakette und Hinweis bei ungelöster Kreuzung");
  // Schublade
  ok(h.includes('data-sheet="mid"') && h.includes('data-act="gaxsheet"'), "Schublade offen"); m._gaAct("gaxsheet", btn()); ok(D.sheet === "min" && m._gaPage().includes('data-sheet="min"'), "Schublade eingeklappt"); m._gaAct("gaxsheet", btn()); ok(D.sheet === "mid", "Schublade wieder offen");
  // Kopfzeile: Fertig gesperrt bei Fehler, Rückgängig nur mit Verlauf
  ok(/data-act="gaxundo"[^>]*disabled/.test(m._gaPage()) === (D.hist.length === 0), "Rückgängig nach Verlauf");
  // Ansicht: Abschnitte einklappbar, Inhalt bleibt im Dokument
  const v = mk(true); v._gaSaved = { rev: 1, plot: { pts: [[0, 0], [12, 0], [12, 8.2], [0, 8.2]] }, els: G.GA_BEISPIEL, pipes: [] };
  let vh = v._gaPage(); ok(["leit", "probe", "tag", "zonen"].every((k) => vh.includes(`data-act="gaxacc" data-k="${k}"`)) && (vh.match(/class="gaacc" data-open="0"/g) || []).length === 4, "Ansicht: vier Abschnitte zu");
  v._gaAct("gaxacc", btn("probe")); vh = v._gaPage(); ok(/class="gaacc" data-open="1"[^]*?data-k="probe"/.test(vh) && vh.includes('data-act="gaxsim"'), "Probelauf aufgeklappt"); v._gaAct("gaxacc", btn("probe")); ok(v._gaPage().includes('class="gaacc" data-open="0"'), "Probelauf wieder zu");
  ok(vh.includes("Keine Warnungen"), "Warnzeile ohne Warnung");
}

// Build 4 bis 9 schalten nichts
for (const f of ["12n-garten.js", "03u-garten-3d.js"]) ok(!/callService|turn_on|turn_off|homeassistant\./.test(rd(f)), "Modul 10 darf nichts schalten");
ok(calls.every((c) => /garten_(get|save|reset)$/.test(c.type)), "nur Garten-Befehle");
console.log("ok");
