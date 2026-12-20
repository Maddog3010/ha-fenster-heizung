// Zerlegt die Klasse der Oberfläche (Teile 04 bis 13, zusammengehängt) in ihre Mitglieder.
//   node zerlegen.mjs <Datei>   → JSON auf stdout: { kopf, ende, mitglieder: [{ n, m, t }] }
//     kopf: Text vor dem ersten Mitglied (Klassenkopf), ende: Text nach dem letzten (schließende Klammer),
//     n: Name, m: true bei einer gewöhnlichen Methode (nicht static, kein get/set, Name ohne Berechnung), t: Quelltext inkl. Kommentaren davor.
// Der Parser kommt aus frontend-next2/node_modules (TypeScript); build.py ruft dieses Skript auf.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const require = createRequire(resolve(dirname(fileURLToPath(import.meta.url)), "../frontend-next2/package.json"));
const ts = require("typescript");
const text = readFileSync(process.argv[2], "utf8");
const sf = ts.createSourceFile("klasse.js", text, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
const cls = sf.statements.find((s) => ts.isClassDeclaration(s));
if (!cls) { console.error("Keine Klasse gefunden"); process.exit(1); }
const mem = cls.members;
const mods = (m) => (ts.canHaveModifiers(m) ? ts.getModifiers(m) || [] : []);
const out = mem.map((m, i) => {
  const start = m.getFullStart(), end = m.end;
  const stat = mods(m).some((x) => x.kind === ts.SyntaxKind.StaticKeyword);
  const name = m.name ? (ts.isIdentifier(m.name) || ts.isStringLiteral(m.name) ? m.name.text : m.name.getText()) : "";
  const methode = ts.isMethodDeclaration(m) && !stat && m.name && ts.isIdentifier(m.name);
  return { n: name, m: !!methode, t: text.slice(start, end) };
});
const kopf = text.slice(0, mem[0].getFullStart()), ende = text.slice(mem[mem.length - 1].end);
if (kopf + out.map((x) => x.t).join("") + ende !== text) { console.error("Zerlegung verliert Text"); process.exit(1); }
process.stdout.write(JSON.stringify({ kopf, ende, mitglieder: out }));
