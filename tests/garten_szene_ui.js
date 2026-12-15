// 2026.12.2n91: Modul 10 Build 1 – Szene rendert, Ebenen und Wasserglas schalten um, nichts wird geschaltet
const fs = require("fs");
const dir = process.argv[2];
const sz = fs.readFileSync(dir + "/03s-garten-szene.js", "utf8"), cls = fs.readFileSync(dir + "/12n-garten.js", "utf8");
const ic = () => "";
const C = eval(`${sz}\n(class { ${cls} })`);
const a = new C(); let renders = 0; a._render = () => { renders++; };
let h = a._gaPage();
if (!h.includes('data-eb="all"') || !h.includes("Beispielgarten") || !h.includes("gaog")) throw new Error("Standard: Beides mit Szene");
for (const k of ["top", "under"]) { a._gaAct("gaxeb", { dataset: { k } }); if (!a._gaPage().includes(`data-eb="${k}"`)) throw new Error("Ebene " + k); }
if (a._gaPage().includes("Wasserglas</h2>")) throw new Error("Wasserglas zu");
a._gaAct("gaxglas", { dataset: {} }); if (!a._gaPage().includes("Wasserglas</h2>")) throw new Error("Wasserglas auf");
if (renders !== 3) throw new Error("renders " + renders);
if (/callService|callWS/.test(cls)) throw new Error("Build 1 darf nichts schalten");
console.log("ok");
