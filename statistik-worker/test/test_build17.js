// Build 17: Release-Plan (Katalog von der GitHub Action, Auswahl im Dashboard, Ergebnis zurück)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import W from "../src/worker.js";
import * as R from "../src/release.js";
import { shim } from "./d1shim.js";

const DB = shim(); DB.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
const TOKEN = "t".repeat(40);
const env = { DB, INGEST_HOST: "stats.x", DASH_HOST: "dash.x", RELEASE_TOKEN: TOKEN, GH_TOKEN: "gh", GITHUB_REPO: "a/b" };
const post = (path, body, tok = TOKEN) => W.fetch(new Request("https://stats.x" + path, { method: "POST", headers: { authorization: "Bearer " + tok }, body: JSON.stringify(body) }), env, null);
const plan = { v: 1, at: "2026-12-07T12:00:00Z", target: "2026.12.2", stand: { main: "2026.12.1", beta: "2026.12.2b1", next: "2026.12.2n1" },
  pakete: [
    { id: "hausakte-garantien", name: "Garantien", art: "funktion", modul: "15", kanal: "beide", versionen: ["2026.12.1b19"], braucht: [], ruhend: [], status: "offen", weglassen: "kein Lab" },
    { id: "hausakte-unwetter", name: "Unwetter <b>", art: "funktion", modul: "9", kanal: "beide", versionen: ["2026.12.1b29"], braucht: ["hausakte-garantien"], ruhend: [], status: "offen" },
    { id: "kern-dienst", name: "Kern", art: "technik", modul: "alle", kanal: "next", versionen: [], braucht: [], ruhend: [], status: "nur-next" },
    { id: "m19-hausfluss", name: "Hausfluss", art: "funktion", modul: "19", kanal: "beide", versionen: [], braucht: [], ruhend: [], status: "in-main (2026.12.1)" },
  ], ohne: [{ h: "abc1234", zweig: "beta", s: "loser Commit" }] };

assert.equal((await post("/v1/release/plan", plan, "falsch".repeat(7))).status, 401);           // falscher Token
assert.equal((await post("/v1/release/plan", { v: 1, pakete: [{ id: "BÖSE id" }] })).status, 400);
assert.equal((await post("/v1/release/plan", plan)).status, 200);
assert.equal((await W.fetch(new Request("https://stats.x/v1/release/plan", { method: "POST", body: JSON.stringify(plan) }), { ...env, RELEASE_TOKEN: "" }, null)).status, 401);  // ohne Secret nie offen

// Ansicht
let res = await R.relDash({ DB, env });
assert.ok(res.html.includes("Release-Plan 2026.12.2") && res.html.includes("Unwetter &lt;b&gt;") && res.html.includes("loser Commit"));
assert.ok(res.html.includes("Nur next") && res.html.includes("Schon in main (1)"));

// Abhängigkeiten
assert.deepEqual(R.resolve(plan.pakete, ["hausakte-unwetter", "m19-hausfluss"]), { ids: ["hausakte-garantien", "hausakte-unwetter"], added: ["hausakte-garantien"] });

// Zusammenstellen → workflow_dispatch
let sent = null;
const fetcher = async (u, o) => { sent = { u, body: JSON.parse(o.body), auth: o.headers.authorization }; return new Response(null, { status: 204 }); };
res = await R.relDash({ DB, env, form: new URLSearchParams([["act", "build"], ["p", "hausakte-unwetter"]]), fetcher });
assert.equal(res.redirect, "/release");
assert.equal(sent.u, "https://api.github.com/repos/a/b/actions/workflows/release-plan.yml/dispatches");
assert.equal(sent.auth, "Bearer gh");
assert.deepEqual(sent.body.inputs.ids, "hausakte-garantien,hausakte-unwetter");
const key = sent.body.inputs.key;
assert.match(key, /^[0-9a-f]{12}$/);
res = await R.relDash({ DB, env });
assert.ok(res.html.includes("⏳ läuft") && res.html.includes("checked"));

// Ergebnis zurück
assert.equal((await post("/v1/release/result", { v: 1, key, ok: true, ids: ["hausakte-garantien"], pr: "https://github.com/a/b/pull/9", text: "## [2026.12.2]", tests: "700 passed" })).status, 200);
res = await R.relDash({ DB, env });
assert.ok(res.html.includes("✅ fertig") && res.html.includes("https://github.com/a/b/pull/9") && res.html.includes("## [2026.12.2]"));
assert.equal((await post("/v1/release/result", { v: 1, key, ok: true, pr: "javascript:alert(1)" })).status, 200);
assert.ok(!(await R.relDash({ DB, env })).html.includes("javascript:"));

// GitHub lehnt ab → Meldung, kein Lauf
res = await R.relDash({ DB, env, form: new URLSearchParams([["act", "build"], ["p", "kern-dienst"]]), fetcher: async () => new Response("nope", { status: 403 }) });
assert.ok((await R.relDash({ DB, env })).html.includes("GitHub antwortet 403"));
console.log("Build 17 ok");
