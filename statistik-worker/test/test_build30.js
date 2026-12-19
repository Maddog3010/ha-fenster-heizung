// Build 30 (next2 N1.6): Messpunkte der Oberfläche – optional, geprüft, mit „Vergessen“ und Aufräumen gelöscht
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validPing, dbPing, dbForget, dbCleanup } from "../src/worker.js";
import { CHECKS } from "../src/system.js";
import { shim } from "./d1shim.js";

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const DB = shim(); DB.exec(schema);
assert.ok(CHECKS.find((c) => c.b === 30 && c.need.includes("mess")));
const id = "6f1c2a3b-4d5e-4f60-8a1b-2c3d4e5f6a7b";
const base = { schema: 4, id, version: "2026.12.4", channel: "stable", modules: ["en"], ha: "2026.12", tier: "none" };

// ohne Messpunkte wie bisher
assert.equal(validPing(base).mess, null);
// gültig
const M = [{ dev: "pc", laden: 480.4, neu_alt: 12.5, neu_n2: 0.4, fehler: 0 }, { dev: "handy", laden: 2100, neu_alt: 30, neu_n2: 1, fehler: 2 }];
let p = validPing({ ...base, mess: M });
assert.deepEqual(p.mess, [{ dev: "pc", laden: 480, neu_alt: 12.5, neu_n2: 0.4, fehler: 0 }, { dev: "handy", laden: 2100, neu_alt: 30, neu_n2: 1, fehler: 2 }]);
// ungültige Messpunkte fallen weg, die Meldung bleibt gültig
assert.equal(validPing({ ...base, mess: [{ dev: "tv", laden: 1, neu_alt: 1, neu_n2: 1, fehler: 0 }] }).mess, null);
assert.equal(validPing({ ...base, mess: [{ dev: "pc", laden: -1, neu_alt: 1, neu_n2: 1, fehler: 0 }] }).mess, null);
assert.equal(validPing({ ...base, mess: [{ dev: "pc", laden: "1", neu_alt: 1, neu_n2: 1, fehler: 0 }] }).mess, null);
assert.equal(validPing({ ...base, mess: "x" }).mess, null);
assert.equal(validPing({ ...base, mess: [M[0], M[0], M[1], M[1]] }).mess, null, "höchstens drei Geräte");
assert.equal(validPing({ ...base, mess: [M[0], M[0]] }).mess.length, 1, "je Gerät einmal");
assert.ok(validPing({ ...base, mess: [{ dev: "pc", laden: 1, neu_alt: 1, neu_n2: 1, fehler: 0, name: "Max" }] }).mess[0].name === undefined, "nur feste Felder");

// speichern
const NOW = Date.UTC(2026, 11, 20, 12);
assert.equal(await dbPing(DB, p, NOW), "ok");
let rows = (await DB.prepare("SELECT dev, laden, neu_alt, neu_n2, fehler, version FROM mess WHERE id=? ORDER BY dev").bind(id).all()).results;
assert.equal(rows.length, 2);
assert.equal(rows[1].dev, "pc"); assert.equal(rows[1].neu_alt, 12.5); assert.equal(rows[1].version, "2026.12.4");
// Vergessen löscht auch die Messpunkte
await dbForget(DB, id);
assert.equal((await DB.prepare("SELECT COUNT(*) AS n FROM mess").all()).results[0].n, 0);
// Aufräumen nach der Aufbewahrungszeit
await dbPing(DB, p, NOW);
await dbCleanup(DB, 180, NOW + 200 * 86400000);
assert.equal((await DB.prepare("SELECT COUNT(*) AS n FROM mess").all()).results[0].n, 0);
// ohne Tabelle (vor der Migration) scheitert keine Meldung
const DB2 = shim(); DB2.exec(schema.replace(/CREATE TABLE IF NOT EXISTS mess[\s\S]*?;\n/, "").replace(/CREATE INDEX IF NOT EXISTS mess_version[^\n]*\n/, ""));
assert.equal(await dbPing(DB2, { ...p, id: "7f1c2a3b-4d5e-4f60-8a1b-2c3d4e5f6a7b" }, NOW), "ok");
await dbForget(DB2, id);
console.log("Build 30 ok");
