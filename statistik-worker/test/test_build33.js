// Build 33: „behoben in“ und /version nehmen next-Versionen (n) an; Kachel „Aktive Installationen“ zeigt, wie viele gestern gemeldet haben
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compute, DASH } from "../src/worker.js";
import { validStatus } from "../src/fehler.js";

assert.ok(DASH.build >= 33);
const src = readFileSync(new URL("../src/fehler.js", import.meta.url), "utf8");
const pat = /name="fixed_in"[^\n]*?pattern="([^"]+)"/.exec(src)[1].replaceAll("\\\\", "\\");
const re = new RegExp(`^(?:${pat})$`, "v");   // so prüft der Browser
for (const v of ["2027.1.1n28", "2026.12.3b11", "2026.12.2.9", "2026.12.2"]) {
  assert.ok(re.test(v), "Eingabefeld: " + v);
  const f = new FormData(); f.set("status", "behoben"); f.set("fixed_in", v);
  assert.equal(validStatus(f).fixed_in, v, "Server: " + v);
}
for (const v of ["2027.1.1x3", "2027.1", "n28"]) assert.ok(!re.test(v), v);
const vm = /vm = (\/\^\\\/version.*?\/)\.exec/.exec(readFileSync(new URL("../src/worker.js", import.meta.url), "utf8"))[1];
assert.ok(new RegExp(vm.slice(1, -1)).test("/version/2027.1.1n28"));

const I = (n, last) => ["i" + n, "2026-12-01", last, "2026.12.2.9", "stable", null];
const r = compute([I(1, "2026-12-27"), I(2, "2026-12-26"), I(3, "2026-12-01")],
  [["2026-12-26", "i1", "2026.12.2.9", "stable"], ["2026-12-26", "i2", "2026.12.2.9", "stable"], ["2026-12-27", "i1", "2026.12.2.9", "stable"]], "2026-12-27");
assert.deepEqual([r.a30, r.a7, r.yday], [3, 2, 2]);
console.log("Build 33 ok");
