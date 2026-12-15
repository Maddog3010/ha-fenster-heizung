// Build 24: Fehler-Detektiv (vermutlich behoben, Duplikate, Issue per Klick, wieder da)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateKeyPairSync, createSign } from "node:crypto";
import worker, { DASH } from "../src/worker.js";
import { errLoad } from "../src/fehler.js";
import { detCompute, detHtml, ghIssue } from "../src/detektiv.js";
import { shim } from "./d1shim.js";

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const tok = (() => { const h = b({ alg: "RS256", kid: "k1" }), p = b({ aud: ["aud123"], iss: "https://t.cloudflareaccess.com", exp: Math.floor(Date.now() / 1000) + 600 }); return `${h}.${p}.${createSign("RSA-SHA256").update(h + "." + p).sign(privateKey).toString("base64url")}`; })();
const gh = { status: 201, calls: [] };
const rf = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  if (String(u).includes("cloudflareaccess.com/cdn-cgi/access/certs")) return new Response(JSON.stringify({ keys: [jwk] }));
  if (String(u).startsWith("https://api.github.com/repos/")) { gh.calls.push({ u: String(u), o }); return new Response(JSON.stringify({ number: 42, html_url: "https://github.com/Maddog3010/ha-fenster-heizung/issues/42" }), { status: gh.status }); }
  return rf(u, o);
};
const DB = shim(); DB.exec(schema);
const env = { DB, INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180", TEAM_DOMAIN: "t.cloudflareaccess.com", POLICY_AUD: "aud123", GH_TOKEN: "ghp_geheim" };
const get = (path, e = env, t = tok) => worker.fetch(new Request(`https://dash.x.dev${path}`, { redirect: "manual", headers: t ? { "cf-access-jwt-assertion": t } : {} }), e);
const post = (path, fields, { e = env, t = tok, origin = "https://dash.x.dev" } = {}) => worker.fetch(new Request(`https://dash.x.dev${path}`, { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded", origin, ...(t ? { "cf-access-jwt-assertion": t } : {}) }, body: new URLSearchParams(fields).toString() }), e);
const DAY = 86400000, S = (ms) => new Date(ms).toISOString().slice(0, 10), today = S(Date.now()), ago = (n) => S(Date.now() - n * DAY);
assert.ok(DASH.build >= 24);

const V1 = "2026.12.1", V2 = "2026.12.2", V3 = "2026.12.3";
const FP = { A: "aaaaaaaaaaaa", B: "bbbbbbbbbbbb", C: "cccccccccccc", D: "dddddddddddd", E: "eeeeeeeeeeee", F: "ffffffffffff", G: "999999999999" };
const grp = (fp, o) => DB.prepare("INSERT INTO err_groups(fp, src, mod, kind, where_, msg, first_day, last_day, status, fixed_in, issue) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
  .bind(fp, "backend", o.mod || "Modul 2", o.kind || "KeyError", o.where || "", o.msg || "kaputt " + fp.slice(0, 2), ago(20), ago(1), o.status || "offen", o.fixed || null, o.issue || null).run();
const hit = (fp, rid, version, day = 1) => DB.prepare("INSERT INTO err_hits(day, fp, rid, version, channel, ha, n) VALUES(?,?,?,?,?,?,?)").bind(ago(day), fp, rid, version, "stable", "2026.11", 2).run();
const dday = (rid, version, day) => DB.prepare("INSERT OR IGNORE INTO err_days(day, rid, version, channel, ha, mods) VALUES(?,?,?,?,?,?)").bind(ago(day), rid, version, "stable", "2026.11", "ww").run();

// V1: 12 Installationen ab Tag 20; V2: 10 Installationen ab Tag 5; V3: nur 2 Installationen seit gestern
for (let i = 0; i < 12; i++) for (let d = 12; d >= 0; d--) await dday("a" + i, V1, d);
for (let i = 0; i < 10; i++) for (let d = 5; d >= 0; d--) await dday("n" + i, V2, d);
for (let i = 0; i < 2; i++) await dday("z" + i, V3, 1);

await grp(FP.A, { msg: "alter Fehler" });                                    // nur V1 → vermutlich behoben in V2
for (let i = 0; i < 10; i++) await hit(FP.A, "a" + i, V1, 3);
await grp(FP.B, { msg: "bleibt" });                                          // V1 und V2 → nicht vermutet
for (let i = 0; i < 3; i++) await hit(FP.B, "a" + i, V1); for (let i = 0; i < 3; i++) await hit(FP.B, "n" + i, V2);
await grp(FP.C, { where: "x.py:10", kind: "ValueError", msg: "Duplikat eins" });   // Duplikate: gleiche Stelle ohne Zeilennummer
await grp(FP.D, { where: "x.py:55", kind: "ValueError", msg: "Duplikat zwei" });
for (let i = 0; i < 5; i++) await hit(FP.C, "n" + i, V2); await hit(FP.D, "n6", V2);
await grp(FP.E, { msg: "schon mit Issue", issue: 7 });                      // viele Betroffene, aber Issue vorhanden
for (let i = 0; i < 4; i++) await hit(FP.E, "n" + i, V2);
await grp(FP.F, { status: "behoben", fixed: V1, msg: "kam zurück" });        // wieder da
for (let i = 0; i < 2; i++) await hit(FP.F, "n" + i, V2);
await grp(FP.G, { msg: "nur V2" });                                           // später nur V3 mit 2 Meldungen → nicht vermutet
await hit(FP.G, "n1", V2);

// ---- Rechnung
const er = await errLoad(DB, today, 7, true);
const det = detCompute({ rows: er.rows, dd: er.dd, today });
const fx = det.fixed.list.find((x) => x.fp === FP.A);
assert.ok(fx && fx.fixed_in === V2 && fx.last_ver === V1 && fx.strong && fx.reporters === 12, "A vermutlich behoben in V2");
assert.deepEqual(det.fixed.list.map((x) => x.fp), [FP.A], "nur A (B taucht in V2 auf, G nur V3 mit 2 Meldungen)");
assert.deepEqual(det.dups.list.map((x) => [x.fp, x.into]), [[FP.D, FP.C]], "D gehört zu C (mehr Installationen)");
assert.ok(det.noissue.list.some((x) => x.fp === FP.A) && !det.noissue.list.some((x) => x.fp === FP.E), "E hat ein Issue");
assert.deepEqual(det.back.list.map((x) => x.fp), [FP.F]);
assert.equal(det.count, det.fixed.total + det.dups.total + det.noissue.total + det.back.total);
assert.ok(!detCompute({ rows: [], dd: [], today }).count && detHtml(detCompute({ rows: [], dd: [], today })).includes("alles ruhig"));
// wenig Meldungen auf der neuen Version → kein Vorschlag
const few = detCompute({ rows: er.rows.filter((x) => x.fp === FP.A), dd: er.dd.filter((d) => d.version !== V2), today });
assert.equal(few.fixed.total, 0);

// ---- Seite
let h = await (await get("/fehler")).text();
assert.ok(h.includes("Fehler-Detektiv") && h.includes("Vermutlich behoben") && h.includes("Mögliche Duplikate") && h.includes("Ohne GitHub-Issue") && h.includes("Wieder da"));
assert.ok(h.includes('name="fixed_in" value="2026.12.2"') && h.includes('name="into" value="' + FP.C + '"') && h.includes('value="issue"'));
assert.ok(!/<script/i.test(h));
assert.ok(!(await (await get("/fehler?ver=" + V1)).text()).includes("Fehler-Detektiv"), "nicht in der Versions-Ansicht");
const noTok = await (await get("/fehler", { ...env, GH_TOKEN: undefined })).text();
assert.ok(!noTok.includes('value="issue"'), "ohne Token kein Knopf");
assert.equal((await get("/fehler", env, null)).status, 403);
assert.equal((await post("/fehler/" + FP.A, { act: "issue" }, { t: null })).status, 403);
assert.equal((await post("/fehler/" + FP.A, { act: "issue" }, { origin: "https://boese.example" })).status, 403);

// ---- Klick: behoben markieren (vorhandener Weg) und Duplikat zusammenführen
assert.equal((await post("/fehler/" + FP.A, { status: "behoben", fixed_in: V2 })).status, 303);
assert.equal((await DB.prepare("SELECT status, fixed_in FROM err_groups WHERE fp=?").bind(FP.A).first()).fixed_in, V2);
assert.equal((await post("/fehler/" + FP.D, { act: "merge", into: FP.C })).status, 303);
const after = detCompute({ rows: (await errLoad(DB, today, 7, true)).rows, dd: er.dd, today });
assert.equal(after.fixed.total, 0); assert.equal(after.dups.total, 0);

// ---- Klick: Issue anlegen
let r = await post("/fehler/" + FP.B, { act: "issue" });
assert.equal(r.status, 303); assert.equal(r.headers.get("location"), "/fehler/" + FP.B);
assert.equal(gh.calls.length, 1);
assert.equal(gh.calls[0].u, "https://api.github.com/repos/Maddog3010/ha-fenster-heizung/issues");
assert.equal(gh.calls[0].o.headers.authorization, "Bearer ghp_geheim");
const sent = JSON.parse(gh.calls[0].o.body);
assert.ok(sent.title.includes("KeyError") && sent.body.includes(FP.B) && !JSON.stringify(sent).includes("ghp_geheim"));
assert.equal((await DB.prepare("SELECT issue FROM err_groups WHERE fp=?").bind(FP.B).first()).issue, 42);
h = await (await get("/fehler/" + FP.B)).text();
assert.ok(h.includes("Issue #42 wurde angelegt"));
assert.ok(!(await (await get("/fehler/" + FP.B)).text()).includes("wurde angelegt"), "Hinweis nur einmal");
await post("/fehler/" + FP.B, { act: "issue" });                    // zweiter Klick: schon eingetragen, kein zweites Issue
assert.equal(gh.calls.length, 1);
assert.ok((await (await get("/fehler/" + FP.B)).text()).includes("schon Issue #42"));

// ---- Fehlerfälle: Token ohne Recht, Token fehlt, Netz
gh.status = 403;
await post("/fehler/" + FP.G, { act: "issue" });
h = await (await get("/fehler/" + FP.G)).text();
assert.ok(h.includes("GitHub antwortet 403") && h.includes("Issues: Read and write"));
assert.equal((await DB.prepare("SELECT issue FROM err_groups WHERE fp=?").bind(FP.G).first()).issue, null);
assert.ok(!h.includes("ghp_geheim"));
assert.deepEqual(await ghIssue({}, { title: "t", body: "b" }), { err: "Secret GH_TOKEN fehlt im Worker." });
assert.ok((await ghIssue({ GH_TOKEN: "x" }, { title: "t", body: "b" }, async () => { throw new Error("weg"); })).err.includes("nicht erreichbar"));
assert.equal((await post("/fehler/000000000000", { act: "issue" })).status, 404);
console.log("test_build24 ok");
