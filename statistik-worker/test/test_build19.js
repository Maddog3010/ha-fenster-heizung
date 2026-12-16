// Build 19: Wünsche, Abstimmung, „Was kommt“
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker, { DASH } from "../src/worker.js";
import { roadmapOf, wishList, wishVote, wishIdea, wishDash } from "../src/wuensche.js";
import { validPlan } from "../src/release.js";
import { shim } from "./d1shim.js";

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const DB = shim(); DB.exec(schema);
const env = { DB, INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180" };
const post = (path, body) => worker.fetch(new Request(`https://stats.x.dev${path}`, { method: "POST", body: JSON.stringify(body) }), env);
const get = async (path) => (await worker.fetch(new Request(`https://stats.x.dev${path}`), env)).json();
const R1 = "11111111-1111-4111-8111-111111111111", R2 = "22222222-2222-4222-8222-222222222222", R3 = "33333333-3333-4333-8333-333333333333";
const t0 = Date.now();

assert.ok(DASH.build >= 19);
// Idee: zu kurz / zu lang / Markup wird entschärft
assert.equal((await wishIdea(DB, { schema: 1, rid: R1, text: "kurz" }, t0)).code, 400);
assert.equal((await wishIdea(DB, { schema: 1, rid: R1, text: "x".repeat(141) }, t0)).code, 400);
assert.equal((await wishIdea(DB, { schema: 1, rid: "kaputt", text: "Ein langer Text hier" }, t0)).code, 400);
assert.equal((await post("/v1/wishes/idea", { schema: 1, rid: R1, text: "Mehr <b>Diagramme</b> im Wochenbericht" })).status, 200);
assert.equal((await DB.prepare("SELECT text FROM wishes").first()).text, "Mehr b Diagramme /b im Wochenbericht");
// Grenze: 2 Ideen je Tag, 3 offene
assert.equal((await wishIdea(DB, { schema: 1, rid: R1, text: "Zweite gute Idee für dich" }, t0)).code, 200);
assert.equal((await wishIdea(DB, { schema: 1, rid: R1, text: "Dritte gute Idee für dich" }, t0)).body.error, "heute");
// Neue Ideen sind nicht öffentlich
assert.equal((await get("/v1/wishes")).wishes.length, 0);
// Freigabe im Dashboard
const id = (await DB.prepare("SELECT id FROM wishes ORDER BY created, id LIMIT 1").first()).id;
const form = (o) => ({ get: (k) => o[k] ?? null });
assert.deepEqual(await wishDash({ DB, form: form({ id: "zzz", act: "frei" }) }), { code: 400 });
assert.equal((await wishDash({ DB, form: form({ id, act: "frei" }) })).redirect, "/wuensche");
let L = await get(`/v1/wishes?rid=${R1}`);
assert.equal(L.wishes.length, 1); assert.equal(L.wishes[0].votes, 0); assert.equal(L.pending, 1);
// Abstimmen: normal 1, Max 2, ändern, zurücknehmen
assert.equal((await post("/v1/wishes/vote", { schema: 1, rid: R2, id })).status, 200);
assert.equal((await wishVote(DB, { schema: 1, rid: R3, id, max: true }, t0 + 10000)).code, 200);
L = await get(`/v1/wishes?rid=${R2}`);
assert.equal(L.wishes[0].votes, 3); assert.deepEqual(L.mine, [id]);
assert.equal((await wishVote(DB, { schema: 1, rid: R3, id, on: false }, t0 + 20000)).code, 200);
assert.equal((await get("/v1/wishes")).wishes[0].votes, 1);
assert.equal((await wishVote(DB, { schema: 1, rid: R2, id: "0123456789" }, t0 + 30000)).code, 404, "unbekannter Wunsch");
// Abstimmen über noch ungeprüften Wunsch geht nicht
const id2 = (await DB.prepare("SELECT id FROM wishes WHERE status='neu'").first()).id;
assert.equal((await wishVote(DB, { schema: 1, rid: R2, id: id2 }, t0 + 40000)).code, 404);
// Umgesetzt mit Version
await wishDash({ DB, form: form({ id, act: "fertig", done_in: "2026.12.2b3" }) });
assert.equal((await get("/v1/wishes")).wishes[0].done_in, "2026.12.2b3");
assert.match((await get("/v1/wishes")).wishes[0].ts, /^\d{4}-\d\d-\d\d$/);
{ const i3 = (await DB.prepare("SELECT id FROM wishes WHERE status='umgesetzt'").first()).id; await wishDash({ DB, form: form({ id: i3, act: "arbeit" }) }); assert.equal((await get("/v1/wishes")).wishes[0].status, "arbeit"); await wishDash({ DB, form: form({ id: i3, act: "fertig", done_in: "2026.12.2b3" }) }); }
// Vergessen löscht Stimmen und trennt Ideen vom Code
const { wishForget } = await import("../src/wuensche.js");
await wishForget(DB, { rid: R2 });
assert.equal((await DB.prepare("SELECT COUNT(*) n FROM wvotes WHERE rid=?").bind(R2).first()).n, 0);

// Was kommt: nur Pakete mit lounge
const plan = validPlan({ v: 1, pakete: [
  { id: "a-eins", name: "Eins", status: "offen", kanal: "beta", lounge: "ja", lounge_text: "Etwas Schönes" },
  { id: "b-zwei", name: "Zwei", status: "offen", kanal: "beta" },
  { id: "c-drei", name: "Drei", status: "nur-next", kanal: "next", lounge: true },
  { id: "d-vier", name: "Vier", status: "in-main (2026.12.1.5)", kanal: "beide", lounge: "ja" },
] });
const rm = roadmapOf(plan);
assert.deepEqual(rm.map((r) => [r.id, r.stufe]), [["a-eins", "beta"], ["c-drei", "next"], ["d-vier", "da"]]);
assert.equal(rm[0].name, "Etwas Schönes");

// Alle Aufrufe ohne Tabellen: leer statt Fehler
const leer = shim();
assert.deepEqual((await wishList(leer)).wishes, []);
assert.equal((await wishIdea(leer, { schema: 1, rid: R1, text: "Eine Idee ohne Tabelle" }, t0)).code, 404);
console.log("Build 19 ok");
