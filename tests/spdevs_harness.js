// Modul 16 · „Beste Zeit“: Geräte nur mit genug Sonne – aufgerufen von test_solar_mindestmenge.py
const fs = require("fs");
const src = fs.readFileSync(process.argv[2], "utf8");
globalThis.GS_TYP = { spuel: { n: "Spülmaschine" }, trockner: { n: "Trockner" } };
globalThis.SP_NEED = { washer: 1, dryer: 2, dishwasher: 1, car: 3, boiler: 1.5 };
const C = eval(`(class { ${src} })`);
const a = new C();
a._m3Has = () => true;
a._gsState = () => ({ devices: [{ id: "s", typ: "spuel", name: "Spülmaschine" }, { id: "t", typ: "trockner", name: "Trockner" }, { id: "w", typ: "wasch", name: "Dauerwäsche", perm: true }] });
a._gxAlt = (t) => ({ spuel: "dishwasher", trockner: "dryer", wasch: "washer" })[t] || "";
a._mdState = () => ({ ev: { model: "Elroq" } });
const names = (k) => a._spDevs(k).map((d) => d.n);
let need = {};
a._sp = () => ({ need });
const learn = (n, k) => { need = n; const r = names(k); need = {}; return r; };
console.log(JSON.stringify({ heat: learn({ t: 1.1 }, 0.6), eco: learn({ s: 0.7 }, 0.4), hot: learn({ s: 1.6 }, 0.6), none: names(null), tiny: names(0.2), small: names(0.6), mid: names(1.2), big: names(4) }));
