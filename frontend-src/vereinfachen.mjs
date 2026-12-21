// Faltet feste Bedingungen im Quelltext (N6.2: nach dem Entfernen von „wie bisher“-Schaltern).
//   node vereinfachen.mjs <datei> [--klasse]   → schreibt die Datei neu, wenn sich etwas ändert; gibt die Zahl der Faltungen aus.
// Gefaltet wird nur, was sicher ist: true ? a : b → a, false ? a : b → b, !true/!false, (true), true && x → x, false && x → false,
// true || x → true, false || x → x, if (true) A else B → A, if (false) A else B → B.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const require = createRequire(resolve(dirname(fileURLToPath(import.meta.url)), "../frontend-next2/package.json"));
const ts = require("typescript");
const datei = process.argv[2], klasse = process.argv.includes("--klasse");
// --anfang: Teil öffnet die Klasse (04-kern), --ende: Teil schließt sie (13-…)
const anf = process.argv.includes("--anfang"), end = process.argv.includes("--ende");
const VOR = klasse && !anf ? "class X {\n" : "", NACH = klasse && !end ? "\n}\n" : "";
let text = VOR + readFileSync(datei, "utf8") + NACH, gesamt = 0;
const lit = (n) => { while (n && ts.isParenthesizedExpression(n)) n = n.expression; if (!n) return null;
  if (n.kind === ts.SyntaxKind.TrueKeyword) return true; if (n.kind === ts.SyntaxKind.FalseKeyword) return false; return null; };
for (let runde = 0; runde < 50; runde++) {
  const sf = ts.createSourceFile("x.js", text, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
  if (sf.parseDiagnostics && sf.parseDiagnostics.length) { console.error("Parserfehler in " + datei + ": " + sf.parseDiagnostics[0].messageText); process.exit(1); }
  const edits = [];
  const src = (n) => text.slice(n.getStart(sf), n.end);
  const visit = (n) => {
    let neu = null;
    if (ts.isConditionalExpression(n) && lit(n.condition) !== null) neu = "(" + src(lit(n.condition) ? n.whenTrue : n.whenFalse) + ")";
    else if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.ExclamationToken && lit(n.operand) !== null) neu = String(!lit(n.operand));
    else if (ts.isParenthesizedExpression(n) && lit(n.expression) !== null) neu = String(lit(n.expression));
    else if (ts.isBinaryExpression(n) && lit(n.left) !== null) {
      const l = lit(n.left), op = n.operatorToken.kind;
      if (op === ts.SyntaxKind.AmpersandAmpersandToken) neu = l ? "(" + src(n.right) + ")" : "false";
      else if (op === ts.SyntaxKind.BarBarToken) neu = l ? "true" : "(" + src(n.right) + ")";
    } else if (ts.isIfStatement(n) && lit(n.expression) !== null) {
      const s = lit(n.expression) ? n.thenStatement : n.elseStatement;
      neu = s ? (ts.isBlock(s) ? src(s) : "{ " + src(s) + " }") : "";
    }
    if (neu !== null) { edits.push([n.getStart(sf), n.end, neu]); return; }   // innen erst in der nächsten Runde
    if (ts.isBlock(n) || ts.isCaseClause(n) || ts.isDefaultClause(n)) {
      const st = n.statements;
      for (let i = 0; i < st.length; i++) {
        const s = st[i];
        // einfacher innerer Block ohne eigene Deklarationen ({ … } aus einem gefalteten if) → Klammern weg
        if (ts.isBlock(s) && !s.statements.some((x) => ts.isVariableStatement(x) && (x.declarationList.flags & ts.NodeFlags.BlockScoped) || ts.isFunctionDeclaration(x) || ts.isClassDeclaration(x))) {
          edits.push([s.getStart(sf), s.end, s.statements.map((x) => src(x)).join("\n")]); return;
        }
        // alles nach return/throw im selben Block ist unerreichbar (Funktionsdeklarationen ausgenommen)
        if ((ts.isReturnStatement(s) || ts.isThrowStatement(s)) && i < st.length - 1) {
          const rest = st.slice(i + 1).filter((x) => !ts.isFunctionDeclaration(x));
          if (rest.length) { for (const x of rest) edits.push([x.getFullStart(), x.end, ""]); return; }
        }
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  if (!edits.length) {
    // Konstanten weiterreichen: const x = true/false; → jede Verwendung von x im selben Funktionsrumpf wird zum Wert
    const kandidaten = [];
    const finde = (n) => {
      if (ts.isVariableDeclarationList(n) && (n.flags & ts.NodeFlags.Const)) for (const d of n.declarations) if (ts.isIdentifier(d.name) && d.initializer && lit(d.initializer) !== null) kandidaten.push(d);
      ts.forEachChild(n, finde);
    };
    finde(sf);
    for (const d of kandidaten) {
      const name = d.name.text, wert = String(lit(d.initializer));
      let body = d.parent; while (body && !(ts.isBlock(body) && body.parent && (ts.isFunctionLike(body.parent)))) body = body.parent;
      if (!body) continue;
      let andere = false; const refs = [];
      const geh = (n) => {
        if (n !== d.name && ts.isIdentifier(n) && n.text === name) {
          const p = n.parent;
          if ((ts.isVariableDeclaration(p) || ts.isParameter(p) || ts.isFunctionDeclaration(p) || ts.isBindingElement(p)) && p.name === n) andere = true;
          else if (ts.isPropertyAccessExpression(p) && p.name === n) { /* obj.name: kein Verweis */ }
          else if ((ts.isPropertyAssignment(p) || ts.isMethodDeclaration(p)) && p.name === n) { /* Schlüssel */ }
          else if (ts.isShorthandPropertyAssignment(p)) refs.push([p.getStart(sf), p.end, name + ": " + wert]);
          else refs.push([n.getStart(sf), n.end, wert]);
        }
        ts.forEachChild(n, geh);
      };
      geh(body);
      if (andere) continue;
      const list = d.parent, i = list.declarations.indexOf(d);
      if (list.declarations.length === 1) { const stmt = list.parent; edits.push([stmt.getFullStart(), stmt.end, ""]); }
      else if (i < list.declarations.length - 1) edits.push([d.getStart(sf), list.declarations[i + 1].getStart(sf), ""]);
      else edits.push([list.declarations[i - 1].end, d.end, ""]);
      edits.push(...refs);
      break;   // eine Konstante je Runde, Bereiche bleiben so sicher getrennt
    }
  }
  if (!edits.length) break;
  edits.sort((a, b) => b[0] - a[0]);
  for (const [a, b, s] of edits) text = text.slice(0, a) + s + text.slice(b);
  gesamt += edits.length;
}
// überflüssige Klammern um einfache Ausdrücke in ${…} glätten: ${(x)} → ${x}
text = text.replace(/\$\{\((`[^`]*`|"[^"]*"|[\w.$]+(?:\([^()]*\))?)\)\}/g, "${$1}");
if (gesamt) writeFileSync(datei, text.slice(VOR.length, text.length - NACH.length));
console.log(gesamt);
