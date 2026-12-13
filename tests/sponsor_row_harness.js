// Einstellungen › Module: Sponsor-Modul ohne Schlüssel ist ausgegraut – aufgerufen von test_sponsor_schalter.py
const fs = require("fs");
const src = fs.readFileSync(process.argv[2], "utf8");
globalThis.esc = (x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
globalThis.ic = () => "";
const a = src.indexOf("  _mdsRow(o) {"), b = src.indexOf("  _mdsPage(card) {");
const C = eval(`(class { ${src.slice(a, b)} })`);
const o = new C(); o._admin = () => true; o._stIco = () => ""; o._ico = () => "";
const row = (x) => o._mdsRow({ id: "ef", icon: "energy", name: "Hausfluss", tag: "Modul 19", sub: "s", status: "", chip: "", on: false, off: true, tog: true, ...x });
console.log(JSON.stringify({ locked: row({ lock: true }), free: row({ lock: false }), lockedOn: row({ lock: true, on: true }) }));
