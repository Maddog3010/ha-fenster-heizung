// Baut die neue Oberfläche (next2) mit esbuild zu frontend-src/parts/zz-next2.js.
// Die Datei steht im Repo, damit build.py auch ohne Node-Pakete eine vollständige panel.js erzeugt.
//   node build.mjs          → Datei schreiben
//   node build.mjs --check  → nur prüfen, ob die Datei zum Quelltext passt (Exit 1, wenn nicht)
import { build } from "esbuild";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, "../frontend-src/parts/zz-next2.js");
const banner = "/* next2 – neue Oberfläche (Lit + TypeScript). Automatisch aus frontend-next2/ erzeugt (esbuild). Nicht von Hand ändern. */";

const r = await build({
  entryPoints: [resolve(here, "src/index.ts")],
  bundle: true,
  format: "iife",
  target: "es2021",
  minify: true,
  legalComments: "eof",   // Lizenzhinweise von Lit (BSD-3-Clause) bleiben erhalten
  charset: "utf8",
  write: false,
  logLevel: "warning",
});
const code = `${banner}\n${r.outputFiles[0].text.trimEnd()}\n`;

if (process.argv.includes("--check")) {
  if (!existsSync(out) || readFileSync(out, "utf8") !== code) {
    console.error("zz-next2.js passt nicht zu frontend-next2/src. Bitte build.py ausführen.");
    process.exit(1);
  }
  console.log("zz-next2.js ist aktuell");
} else {
  writeFileSync(out, code);
  console.log(`zz-next2.js gebaut (${code.length.toLocaleString("de-DE")} Zeichen)`);
}
