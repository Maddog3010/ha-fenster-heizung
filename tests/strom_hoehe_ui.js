// 2026.12.2b3: Strom-Reiter (Modul 19) hält beim Nachladen die Höhe – die Seite wird nur länger, nie kürzer (kein Wackeln ganz unten)
const fs = require("fs");
const src = fs.readFileSync(process.argv[2], "utf8");
const start = src.indexOf("  _efStrom(narrow) {"), end = src.indexOf("  _efStrom0(narrow) {");
if (start < 0 || end < 0) throw new Error("Teile _efStrom/_efStrom0 fehlen");
const C = eval(`(class { ${src.slice(start, end)} })`);
const a = new C();
let natural = 0;
const inner = { get offsetHeight() { return natural; }, parentNode: { style: { minHeight: "" } } };
a.shadowRoot = { querySelector: (q) => (q === ".efstri" ? inner : null) };
a._efPr = { range: "day", off: 0 };
a._efP = () => a._efPr;
a._efStrom0 = () => "x";
const step = (h, busy) => { natural = h; a._efStBusy = busy ? "k" : null; const html = a._efStrom(true); a._efStrMeasure(a._efPr.range + ":" + a._efPr.off); return { html, min: parseInt(inner.parentNode.style.minHeight, 10) }; };
const origST = global.setTimeout; global.setTimeout = () => 0;  // Messen wird im Test direkt aufgerufen
let r;
r = step(400, true); if (r.min !== 400) throw new Error("1: " + r.min);
r = step(300, true); if (r.min !== 400) throw new Error("kürzerer Zwischenstand darf nicht schrumpfen: " + r.min);
r = step(900, true); if (r.min !== 900) throw new Error("3: " + r.min);
r = step(1200, false); if (r.min !== 1200) throw new Error("fertig: " + r.min);
r = step(300, true); if (r.min !== 1200 || !r.html.includes("min-height:1200px")) throw new Error("Nachladen: " + r.min);
a._efPr = { range: "week", off: 0 };
r = step(200, true); if (r.min !== 1200) throw new Error("neuer Zeitraum lädt: so hoch wie der letzte: " + r.min);
r = step(700, false); if (r.min !== 700) throw new Error("neuer Zeitraum fertig: eigene Höhe: " + r.min);
r = step(250, true); if (r.min !== 700) throw new Error("Woche nachladen: " + r.min);
global.setTimeout = origST;
console.log("ui ok");
