// Build 18: Treffer zählen unter der Version, in der der Fehler wirklich auftrat; next-Versionen (n) werden angenommen
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker, { channelOf, cmp, DASH } from "../src/worker.js";
import { validErrors, hitVersion, dbErrors } from "../src/fehler.js";
import { shim } from "./d1shim.js";

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const mkenv = () => { const DB = shim(); DB.exec(schema); return { DB, INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180" }; };
const post = (env, path, body) => worker.fetch(new Request(`https://stats.x.dev${path}`, { method: "POST", body: JSON.stringify(body) }), env);
const today = new Date().toISOString().slice(0, 10);
const E = (o = {}) => ({ fp: "f9244a9cb65d", src: "backend", mod: "Allgemein", kind: "ServiceNotFound", where: "__init__.py:1121 _send_notify", msg: "Action notify.* not found", n: 1, first: today, last: today, vers: ["2026.12.1.3"], ...o });
const R = (id, version, errors) => ({ schema: 2, id, version, channel: channelOf(version), ha: "2026.12.1", errors, mods: [] });

assert.ok(DASH.build >= 18, "Anzeige im Dashboard: Build 18");

// 1) Version je Treffer
assert.equal(hitVersion(E(), "2026.12.1.4"), "2026.12.1.3", "trat nur in 1.3 auf, Bericht kam erst mit 1.4");
assert.equal(hitVersion(E({ vers: ["2026.12.1.3", "2026.12.1.4"] }), "2026.12.1.4"), "2026.12.1.4", "auch in 1.4 aufgetreten: wirklich wieder da");
assert.equal(hitVersion(E({ vers: [] }), "2026.12.1.4"), "2026.12.1.4", "ohne Angabe wie bisher");
assert.equal(hitVersion(E({ vers: ["2026.12.2"] }), "2026.12.1.4"), "2026.12.1.4", "nie neuer als der Bericht");
assert.equal(hitVersion(E({ vers: ["2026.12.1.6", "2026.12.1.5"] }), "2026.12.1.6"), "2026.12.1.6", "Reihenfolge egal: die neueste");

// 2) Gespeichert wird die echte Version – der alte Fehler gilt nicht als „wieder da“
const env = mkenv(), id = crypto.randomUUID();
assert.equal(await dbErrors(env.DB, validErrors(R(id, "2026.12.1.4", [E()])), Date.now()), "ok");
const h = await env.DB.prepare("SELECT version FROM err_hits WHERE fp=?").bind("f9244a9cb65d").first();
assert.equal(h.version, "2026.12.1.3");
const d = await env.DB.prepare("SELECT version FROM err_days WHERE rid=?").bind(id).first();
assert.equal(d.version, "2026.12.1.4", "die Installation selbst läuft schon mit 1.4");

// 3) next-Versionen: Statistik, Fehlerbericht, Fehlerprotokoll und Umfragen nehmen sie an
assert.equal(channelOf("2026.12.2n47"), "beta");
assert.ok(cmp("2026.12.2n47", "2026.12.2") < 0 && cmp("2026.12.2n47", "2026.12.1.6") > 0, "n zählt wie b als Vorabversion der nächsten Stabilen");
assert.ok(validErrors(R(crypto.randomUUID(), "2026.12.2n47", [E({ vers: ["2026.12.2n47"] })])), "Fehlerbericht aus next");
const env2 = mkenv();
const r = await post(env2, "/v1/ping", { schema: 2, id: crypto.randomUUID(), version: "2026.12.2n47", channel: "beta", modules: ["ww"] });
assert.equal(r.status, 200, "Versions-Statistik aus next");
assert.equal((await post(env2, "/v1/ping", { schema: 2, id: crypto.randomUUID(), version: "2026.12.2x47", channel: "beta" })).status, 400, "Unsinn bleibt draußen");
console.log("test_build18 ok");
