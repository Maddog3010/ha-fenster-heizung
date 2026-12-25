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
// Modul 6: Haus in 3D als eigenes Paket (build.py macht daraus das Nachladepaket „szene“)
const out3 = resolve(here, "../frontend-src/parts/02j-szene-fassade.js");
const r3 = await build({ entryPoints: [resolve(here, "src/szene/fassade.ts")], bundle: true, format: "iife", target: "es2021", minify: true, legalComments: "eof", charset: "utf8", write: false, logLevel: "warning" });
const code3 = `/* Modul 6: Haus mit Sonnenbahn in 3D (three.js, MIT-Lizenz). Automatisch aus frontend-next2/src/szene erzeugt (esbuild). Nicht von Hand ändern. */\n${r3.outputFiles[0].text.trimEnd()}\n`;
const code = `${banner}\n${r.outputFiles[0].text.trimEnd()}\n`;

if (process.argv.includes("--check")) {
  if (!existsSync(out) || readFileSync(out, "utf8") !== code) {
    console.error("zz-next2.js passt nicht zu frontend-next2/src. Bitte build.py ausführen.");
    process.exit(1);
  }
  if (!existsSync(out3) || readFileSync(out3, "utf8") !== code3) {
    console.error("02j-szene-fassade.js passt nicht zu frontend-next2/src/szene. Bitte build.py ausführen.");
    process.exit(1);
  }
  console.log("zz-next2.js ist aktuell");
} else {
  writeFileSync(out, code);
  writeFileSync(out3, code3);
  console.log(`zz-next2.js gebaut (${code.length.toLocaleString("de-DE")} Zeichen)`);
}
