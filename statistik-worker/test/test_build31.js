// Build 31 (next2 N17): Fehler-Check im Ticket – Diagnose nie mitten im Text abschneiden, Bericht auch bei Antworten, Anzeige und Filter im Dashboard
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DASH } from "../src/worker.js";
import { ticketNew, ticketReply, ticketDash, ticketDashBericht, diagText, TK_DIAG } from "../src/tickets.js";
import { shim } from "./d1shim.js";

const DB = shim(); DB.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
const NOW = Date.UTC(2026, 11, 23, 12), A = { inst: "0123456789abcdef", secret: "s".repeat(24) };
assert.ok(DASH.build >= 31);
const L = JSON.parse(readFileSync(new URL("../../tests/ui/fehlercheck.json", import.meta.url), "utf8")).laeufe;
const b = L["fh.ventil_zu"].b, p = L["ef.anz.flackert"].b;

// ---- Länge: immer gültiges JSON
assert.equal(diagText(null), ""); assert.equal(diagText([1]), "");
assert.deepEqual(JSON.parse(diagText({ version: "x" })), { version: "x" });
const gross = JSON.parse(diagText({ version: "1", fehlercheck: { ...b, daten: { x: "y".repeat(TK_DIAG) } } }));
assert.equal(gross.fehlercheck.ergebnis.art, "geraet"); assert.ok(gross.fehlercheck.gekuerzt);
assert.deepEqual(JSON.parse(diagText({ version: "1", ha: "2", fehler: ["z".repeat(TK_DIAG)] })), { version: "1", ha: "2", zu_gross: true });

// ---- neues Ticket und Antwort mit Bericht
const id = (await ticketNew(DB, {}, { ...A, subject: "Fehler · Ventil bleibt zu", cat: "fehler", text: "x", diag: { version: "2027.1.1n9", fehlercheck: b } }, NOW)).body.id;
assert.equal((await ticketReply(DB, {}, { ...A, id, text: "noch einer", diag: { fehlercheck: p } }, NOW + 1000)).code, 200);
let h = (await ticketDash({ DB, env: {}, id, nowMs: NOW })).html;
assert.ok(h.includes(`Fehler-Check ${b.id}`) && h.includes(`Fehler-Check ${p.id}`) && h.includes("Diagnose anzeigen"));
assert.ok(h.includes("Thermostat 1 hat den Befehl nicht übernommen") && h.includes(`/tickets/${id}/2.json`));
assert.equal(JSON.parse(await ticketDashBericht(DB, id, 1)).id, b.id);
assert.equal(await ticketDashBericht(DB, id, 9), null); assert.equal(await ticketDashBericht(DB, "zz", 1), null);

// ---- Liste: jüngstes Ergebnis zählt, Filter
await ticketNew(DB, {}, { ...A, subject: "Nur eine Frage", text: "x" }, NOW);
h = (await ticketDash({ DB, env: {}, id: "", query: {}, nowMs: NOW })).html;
assert.ok(h.includes("Programmfehler") && h.includes("Nur eine Frage"));
h = (await ticketDash({ DB, env: {}, id: "", query: { e: "programm" }, nowMs: NOW })).html;
assert.ok(h.includes("Ventil bleibt zu") && !h.includes("Nur eine Frage"));

// ---- früher abgeschnittene Diagnose: Seite und Liste bleiben lesbar
await DB.prepare("UPDATE ticket_msgs SET diag=? WHERE tid=? AND n=1").bind('{"version":"1","fehler":["abgeschn', id).run();
h = (await ticketDash({ DB, env: {}, id, nowMs: NOW })).html; assert.ok(h.includes("unvollständig"));
assert.ok((await ticketDash({ DB, env: {}, id: "", query: {}, nowMs: NOW })).html.includes("Ventil bleibt zu"));

// ---- fremder Text wird nie als HTML ausgegeben
const boese = { id: "<img src=x>", ergebnis: { art: "programm" }, problem: { text: "<script>1</script>" }, glieder: [{ n: "<b>", art: "bad", funde: [{ art: "bad", text: "<script>2</script>" }] }], offen: ["<script>3</script>"], daten: { a: "<script>4</script>" } };
const id2 = (await ticketNew(DB, {}, { ...A, subject: "Test", text: "x", diag: { fehlercheck: boese } }, NOW)).body.id;
h = (await ticketDash({ DB, env: {}, id: id2, nowMs: NOW })).html; assert.ok(!h.includes("<script>") && !h.includes("<img src=x>"));
console.log("Build 31 ok");
