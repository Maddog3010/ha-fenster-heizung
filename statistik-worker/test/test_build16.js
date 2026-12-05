// Build 16: Screenshots in Umfragen
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as U from "../src/umfragen.js";
import { shim } from "./d1shim.js";

const DB = shim(); DB.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
DB.exec("CREATE TABLE IF NOT EXISTS syskv(k TEXT PRIMARY KEY, v TEXT)");
const now = Date.now(), day = (n) => new Date(now + n * 864e5).toISOString().slice(0, 10);
const call = (id, f) => U.surveyDash({ DB, id, form: f ? new URLSearchParams(f) : null, query: {}, nowMs: now, modules: {} });
const F = { n: "1", title: "Bilder", q0_t: "stars", q0_q: "Gefällt dir das?", channel: "alle", module: "", from: "", to: day(5), popup: "1", results: "0" };

const bad = await call("neu", { ...F, act: "save", q0_new: "data:text/html;base64,AAAA" });
assert.equal(bad.code, 400);
const r = await call("neu", { ...F, act: "test", q0_new: "data:image/jpeg;base64,AAAA" });
const sid = r.redirect.match(/umfragen\/([0-9a-f]{12})/)[1];
const code = await U.testCode(DB);
const [s] = await U.surveyList(DB, day(0), code);
const iid = s.questions[0].img[0].id;
assert.equal((await U.surveyImage(DB, iid, day(0))).code, 404);                 // Test-Umfrage: nur mit Code
assert.deepEqual((await U.surveyImage(DB, iid, day(0), code)).body, { ok: true, mime: "image/jpeg", data: "AAAA" });
const ed = await call(sid);
assert.ok(ed.html.includes("data:image/jpeg;base64,AAAA") && ed.html.includes('name="q0_i0"'));
const del = await call(sid, { ...F, act: "imgdel:0:0", q0_i0: iid });
assert.ok(!del.html.includes('name="q0_i0"'));
await call(sid, { ...F, act: "test" });                                          // ohne Bild gespeichert
await U.surveyCleanup(DB, now + 3 * 864e5);
assert.equal(DB.raw.prepare("SELECT COUNT(*) n FROM survey_images").get().n, 0);
console.log("Build 16 ok");
