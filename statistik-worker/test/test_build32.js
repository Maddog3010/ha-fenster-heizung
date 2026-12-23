// Build 32: Reiter „Server“ – läuft ohne den Rest des Workers.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { serverIngest, serverDash, serverCleanup, SRV } from "../src/server.js";
const db = new DatabaseSync(":memory:");
const mk = (q, a = []) => ({ bind: (...x) => mk(q, x), first: async () => db.prepare(q).get(...a) ?? null, all: async () => ({ results: db.prepare(q).all(...a) }), run: async () => db.prepare(q).run(...a) });
const DB = { prepare: (q) => mk(q), batch: async (l) => { for (const s of l) await s.run(); } };
const T0 = Date.parse("2026-12-23T12:00:00Z"), A = { inst: "a".repeat(16), secret: "s".repeat(32) }, B = { inst: "b".repeat(16), secret: "t".repeat(32) };
const post = [], x = { fetcher: async (u, o) => { post.push(JSON.parse(o.body)); return { ok: true }; } }, env = { BOT_TOKEN: "x", ADMIN_CHAT_ID: "1", DASH_HOST: "dash.test" };
const ruf = (w, d, t = T0) => serverIngest(DB, env, w, d, t, x), form = (o) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const dash = (weg, o = {}) => serverDash({ DB, weg, nowMs: T0 + 1000, ...o });

assert.equal((await ruf("tickets/new", { ...A, subject: "Hallo", text: "x" })).code, 503);            // vor der Migration: Server versucht es später wieder
assert.match((await dash("")).html, /migrate-build32/);
db.exec(readFileSync(new URL("../migrate-build32.sql", import.meta.url), "utf8")); db.exec(readFileSync(new URL("../migrate-build32.sql", import.meta.url), "utf8"));
for (const s of ["", "checks", "tickets", "abstuerze", "versionen"]) assert.ok((await dash(s)).html, s);

const bericht = { nummer: "FC-7K2M", ergebnis: "programm", punkt: "anzeige.laedt", kette: [{ name: "Gerät", text: "ok", ok: true }, { name: "<b>", text: "<script>alert(1)</script>", ok: false }] };
const n = await ruf("tickets/new", { ...A, subject: "<img src=x> kaputt", text: "<script>x</script>", cat: "fehler", version: "0.1.0", laeuft: "proxmox", bericht, nonce: "1-1-1" });
assert.equal(n.code, 200); const id = n.body.id;
assert.match(post[0].text, /^🖥 <b>Server<\/b>.*Fehler: &lt;img/); 
assert.equal((await ruf("tickets/new", { ...A, subject: "noch einmal", text: "x", nonce: "1-1-1" })).body.id, id);   // Wiederholung legt nichts doppelt an
assert.equal(db.prepare("SELECT COUNT(*) n FROM srv_tickets").get().n, 1);
assert.ok(!JSON.stringify(db.prepare("SELECT * FROM srv_inst").all()).includes(A.secret));
// fremde Nummer, falsches Geheimnis
assert.equal((await ruf("tickets/poll", { ...A, secret: "z".repeat(32) })).code, 403);
assert.equal((await ruf("tickets/new", { ...B, subject: "Frage", text: "Geht das?" })).code, 200);
for (const w of ["tickets/reply", "tickets/close"]) assert.equal((await ruf(w, { ...B, id, text: "fremd" })).code, 404);
assert.equal((await ruf("tickets/poll", B)).body.tickets.length, 1);
for (const w of ["constructor", "__proto__", "x"]) assert.equal((await ruf(w, A)).code, 404);
// Dashboard: alles maskiert, Kette, Datei
const h = (await dash("tickets/" + id)).html;
assert.ok(!h.includes("<script>") && !h.includes("<img src=x>") && h.includes("Nutzer AAAA") && h.includes("stimmt nicht:") && !h.includes(A.inst));
assert.deepEqual(JSON.parse((await dash(`tickets/${id}/bericht.json`)).datei.body), bericht);
assert.match((await dash("checks", { query: { e: "programm" } })).html, /FC-7K2M/); assert.ok(!(await dash("checks", { query: { e: "geraet" } })).html.includes("FC-7K2M"));
// Antworten und Behoben kommen beim Nutzer an
await dash("tickets/" + id, { form: form({ act: "antwort", text: "Danke" }) });
assert.equal((await dash("tickets/" + id, { form: form({ act: "behoben", version: "abc" }) })).redirect, `/server/tickets/${id}?h=version`);
await dash("tickets/" + id, { form: form({ act: "behoben", version: "0.1.1" }) });
const p = (await ruf("tickets/poll", { ...A, since: 0 })).body.tickets[0];
assert.deepEqual([p.status, p.fixed, p.msgs.map((m) => m.text)], ["geloest", "0.1.1", ["Danke", "Behoben in 0.1.1."]]);
// Bild: nur JPEG
assert.equal((await ruf("tickets/reply", { ...A, id, image: "PHN2Zz4=" })).code, 400);
assert.equal((await ruf("tickets/reply", { ...A, id, image: "/9j/AAAA" })).code, 200); assert.ok((await dash(`tickets/${id}/4.jpg`)).jpg.length);
// zu großer Bericht: ganz weglassen statt abschneiden
const g = await ruf("tickets/new", { ...A, subject: "Riesig", text: "x", bericht: { ...bericht, x: "y".repeat(SRV.bericht) } }); assert.equal(g.code, 200);
assert.equal((await dash(`tickets/${g.body.id}/bericht.json`)).code, 404);
// Grenzen: je Nummer und für alle zusammen
let c = 200; for (let i = 0; i < 8 && c === 200; i++) c = (await ruf("tickets/reply", { ...A, id, text: "t" + i })).code; assert.equal(c, 429);
let voll = 0; for (let i = 0; i < SRV.alleStunde + 20; i++) { const r = await ruf("tickets/new", { inst: i.toString(16).padStart(16, "0"), secret: "q".repeat(30), subject: "Spam " + i, text: "x" }); if (r.body.error === "voll") voll++; } assert.ok(voll > 15);
// Sperren
await dash("tickets/" + id, { form: form({ act: "sperren" }) }); assert.equal((await ruf("tickets/poll", A)).body.error, "gesperrt"); await dash("tickets/" + id, { form: form({ act: "sperren" }) });
// Version und Abstürze: nur nach Anmeldung der Nummer, gleiche Abstürze werden eine Zeile
const nr = "c".repeat(16), z = ["Traceback", "KeyError: 'x' in Zeile 12"];
assert.equal((await ruf("absturz", { nr, version: "0.1.0", zeilen: z })).code, 403);
await ruf("stand", { nr, version: "0.1.0", kanal: "beta", laeuft: "docker" }); await ruf("stand", { nr, version: "0.1.1", kanal: "beta", laeuft: "docker" });
await ruf("absturz", { nr, version: "0.1.0", zeilen: z }); await ruf("absturz", { nr, version: "0.1.0", zeilen: [z[0], "KeyError: 'x' in Zeile 99"] });
assert.match((await dash("abstuerze")).html, /1 Server · 2×/); assert.match((await dash("versionen")).html, /0\.1\.1/);
await ruf("vergiss", { nr }); assert.equal(db.prepare("SELECT (SELECT COUNT(*) FROM srv_stand)+(SELECT COUNT(*) FROM srv_absturz) n").get().n, 0);
// Vergessen und Aufräumen
await ruf("tickets/forget", B); assert.equal(db.prepare("SELECT COUNT(*) n FROM srv_tickets WHERE inst=?").get(B.inst).n, 0);
await dash("tickets/" + id, { form: form({ act: "status", status: "geloest" }) }); await serverCleanup(DB, T0 + 200 * 86400e3);
assert.equal(db.prepare("SELECT COUNT(*) n FROM srv_msgs WHERE tid=?").get(id).n, 0); assert.ok(db.prepare("SELECT COUNT(*) n FROM srv_tickets").get().n > 0);   // Offenes bleibt
console.log("Build 32: alles in Ordnung");
