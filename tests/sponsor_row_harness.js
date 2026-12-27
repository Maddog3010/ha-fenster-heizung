// Einstellungen › Module: Sponsor-Modul ohne Schlüssel ist ausgegraut – aufgerufen von test_sponsor_schalter.py
const fs = require("fs");
const src = fs.readFileSync(process.argv[2], "utf8");
globalThis.esc = (x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
globalThis.ic = () => "";
const a = src.indexOf("  _msZeile(m, prob) {"), b = src.indexOf("  _mdsPage() {");
globalThis.MOD_SET = {};
const C = eval(`(class { ${src.slice(a, b)} })`);
const o = new C(); o._admin = () => true; o._msRing = () => ""; o._msStufe = () => ""; o._msName = (m) => m.name; o._msStand = () => ({ k: "", t: "läuft", art: "ok" });
const row = (lock, on) => { o._msZu = () => lock; o._stIsOn = () => on; return o._msZeile({ id: "ef", name: "Hausfluss", tag: "Modul 19" }, {}); };
console.log(JSON.stringify({ locked: row(true, false), free: row(false, false), lockedOn: row(true, true) }));
