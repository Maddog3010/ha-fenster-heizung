// Nur für Vorschau-Screenshots: füllt eine Test-Datenbank mit Beispieldaten und schreibt die Seiten als HTML-Dateien.
import { readFileSync, writeFileSync } from "node:fs";
import { generateKeyPairSync, createSign } from "node:crypto";
import worker, { validPing, dbPing, MODULES } from "../src/worker.js";
import { shim } from "./d1shim.js";
const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const tok = (() => { const h = b({ alg: "RS256", kid: "k1" }), p = b({ aud: ["aud123"], iss: "https://t.cloudflareaccess.com", exp: Math.floor(Date.now() / 1000) + 600 }); return `${h}.${p}.${createSign("RSA-SHA256").update(h + "." + p).sign(privateKey).toString("base64url")}`; })();
const rf = globalThis.fetch; globalThis.fetch = async (u, ...a) => (String(u).includes("certs") ? new Response(JSON.stringify({ keys: [jwk] })) : rf(u, ...a));
const DB = shim(); DB.exec(schema);
const env = { DB, INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180", TEAM_DOMAIN: "t.cloudflareaccess.com", POLICY_AUD: "aud123" };
const ID = (n) => `${String(n).padStart(8, "0")}-1111-4111-8111-111111111111`;
const now = Date.now(), DAY = 864e5;
const VERS = [["2026.11.4", "stable"], ["2026.11.5", "stable"], ["2026.12.1", "stable"], ["2026.12.2b28", "beta"]];
const MODS = Object.keys(MODULES);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let n = 1; n <= 150; n++) {
  const joinWeek = Math.floor(rnd() * rnd() * 12 + (n < 40 ? 6 : 0)); const mods = MODS.filter(() => rnd() > 0.35);
  const tier = rnd() > 0.88 ? "max" : rnd() > 0.78 ? "sponsor" : "none";
  for (let w = Math.min(joinWeek, 11); w >= 0; w--) {
    const vi = Math.min(3, Math.floor((11 - w) / 3 + rnd() * 0.8)); const [version, channel] = VERS[vi];
    const t = now - w * 7 * DAY - Math.floor(rnd() * 5) * DAY;
    const p = validPing({ schema: 4, id: ID(n), version, channel, modules: mods, ha: "2026.12", tier });
    if (p) { const r = await dbPing(DB, p, t); if (r !== "ok" && n < 3) console.log("ping", r); } else if (n < 3) console.log("ungültig");
  }
}
const post = (path, body) => worker.fetch(new Request(`https://stats.x.dev${path}`, { method: "POST", body: JSON.stringify(body) }), env);
const today = new Date(now).toISOString().slice(0, 10);
const E = (o) => ({ fp: "a1b2c3d4e5f6", src: "befehl", mod: "Modul 1", kind: "KeyError", where: "heizer_update", msg: "'zone_state'", n: 3, first: today, last: today, vers: ["2026.12.2b28"], ...o });
const errs = [E({ fp: "a1b2c3d4e5f6", mod: "Modul 10", where: "garden.py:88 update_zone", n: 14 }), E({ fp: "0f9e8d7c6b5a", src: "backend", mod: "Modul 8", kind: "TypeError", where: "wallbox.py:976 add_km", msg: "unsupported operand", n: 9 }), E({ fp: "1b2c3d4e5f60", mod: "Modul 3", kind: "TimeoutError", where: "cloud.py:41 poll", msg: "timed out", n: 5, vers: ["2026.12.1"] })];
for (let n = 1; n <= 12; n++) await post("/v1/errors", { schema: 1, id: ID(n), version: "2026.12.2b28", channel: "beta", ha: "2026.12", errors: errs.slice(0, 1 + (n % 3)) });
const dget = (path, theme) => worker.fetch(new Request(`https://dash.x.dev${path}`, { headers: { "cf-access-jwt-assertion": tok, ...(theme ? { cookie: `sw-theme=${theme}` } : {}) } }), env);
for (const [name, path, th] of [["v_dark", "/", "dark"], ["v_light", "/", "light"], ["f_dark", "/fehler", "dark"], ["s_dark", "/system", "dark"], ["q_dark", "/umfragen", "dark"], ["l_dark", "/release", "dark"], ["p_dark", "/protokolle", "dark"], ["f_light", "/fehler", "light"]]) {
  const r = await dget(path, th); writeFileSync(`/home/claude/build/shots/${name}.html`, await r.text()); console.log(name, r.status);
}
