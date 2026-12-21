// Teilt die Symbol-Bibliothek _gxLib (05d-grafik.js) in Start-Symbole und Rest (N6.2b).
//   node gx_teilen.mjs <methode.js> <symbole.json>  → JSON { kern, rest, namen }
//   kern: _gxLib nur mit den Start-Symbolen; der Rest kommt dazu, sobald das Nachladepaket da ist.
//   rest: neue Methode _gxLibRest(H) mit den übrigen Symbolen; H enthält die Hilfsfunktionen aus _gxLib.
//   namen: Namen der ausgelagerten Symbole (für _gx: fehlt eines davon, wird das Paket sofort geholt).
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const require = createRequire(resolve(dirname(fileURLToPath(import.meta.url)), "../frontend-next2/package.json"));
const ts = require("typescript");
const text = readFileSync(process.argv[2], "utf8"), start = new Set(JSON.parse(readFileSync(process.argv[3], "utf8")));
const VOR = "class X {\n", src = VOR + text + "\n}\n";
const sf = ts.createSourceFile("x.js", src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
const m = sf.statements[0].members[0];
if (!m || !m.name || m.name.text !== "_gxLib") { console.error("_gxLib nicht gefunden"); process.exit(1); }
const helfer = [];
let Ldecl = null;
for (const s of m.body.statements) {
  if (!ts.isVariableStatement(s)) continue;
  for (const d of s.declarationList.declarations) {
    if (!ts.isIdentifier(d.name)) continue;
    if (d.name.text === "L") { Ldecl = d; break; }
    if (d.name.text !== "K") helfer.push(d.name.text);
  }
  if (Ldecl) break;
}
if (!Ldecl || !ts.isObjectLiteralExpression(Ldecl.initializer)) { console.error("const L = { … } nicht gefunden"); process.exit(1); }
const obj = Ldecl.initializer, props = obj.properties;
const name = (p) => (p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : null);
const bleibt = [], geht = [], namen = [];
for (const p of props) {
  const n = name(p), t = src.slice(p.getFullStart(), p.end).replace(/^,/, "");
  if (n && !start.has(n)) { geht.push(t); namen.push(n); } else bleibt.push(t);
}
const H = `{ ${helfer.join(", ")} }`;
const neuL = "{" + bleibt.join(",") + "\n    }";
let kern = src.slice(0, obj.getStart(sf)) + neuL + src.slice(obj.end);
kern = kern.replace("const G = [", `if (swLazyDa("methoden")) Object.assign(L, this._gxLibRest(${H}));\n    const G = [`);
if (!kern.includes("this._gxLibRest(")) { console.error("Einbau in _gxLib fehlgeschlagen"); process.exit(1); }
kern = kern.slice(VOR.length, kern.length - 3);
const rest = `\n  /* Automatisch aus _gxLib abgetrennt (frontend-src/gx_teilen.mjs): Symbole, die der Start nicht braucht */\n  _gxLibRest(H) {\n    const ${H} = H;\n    return {${geht.join(",")}\n    };\n  }`;
process.stdout.write(JSON.stringify({ kern, rest, namen }));
