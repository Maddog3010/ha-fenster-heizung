// Modul 16 · „Beste Zeit“: Geräte nur mit genug Sonne – aufgerufen von test_solar_mindestmenge.py
const fs = require("fs");
const src = fs.readFileSync(process.argv[2], "utf8");
globalThis.GS_TYP = { spuel: { n: "Spülmaschine" }, trockner: { n: "Trockner" } };
globalThis.SP_NEED = { washer: 1, dryer: 2, dishwasher: 1, car: 3, boiler: 1.5 };
const C = eval(`(class { ${src} })`);
const a = new C();
a._m3Has = () => true;
a._gsState = () => ({ devices: [{ typ: "spuel", name: "Spülmaschine" }, { typ: "trockner", name: "Trockner" }] });
a._gxAlt = (t) => ({ spuel: "dishwasher", trockner: "dryer" })[t] || "";
a._mdState = () => ({ ev: { model: "Elroq" } });
const names = (k) => a._spDevs(k).map((d) => d.n);
console.log(JSON.stringify({ none: names(null), tiny: names(0.2), small: names(0.6), mid: names(1.2), big: names(4) }));
