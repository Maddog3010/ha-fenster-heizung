// Testhilfe (Build 28): eigenes Ed25519-Paar, Schlüssel „FH1-…“ ausstellen, GitHub und Sperrliste vortäuschen.
import { generateKeyPairSync, sign } from "node:crypto";
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const b64u = (b) => Buffer.from(b).toString("base64url");
export const TEST_PUB = b64u(publicKey.export({ format: "der", type: "spki" }).subarray(-32));
export function makeKey({ id = "0001", s = "sponsor", b = "2027-12-31", sb } = {}) {
  const body = Buffer.from(JSON.stringify({ n: "Test", s, b, i: id, a: "2026-01-01", ...(sb ? { sb } : {}) }));
  return `FH1-${b64u(body)}.${b64u(sign(null, body, privateKey))}`;
}
/** gh: Antwort der GitHub-Schnittstelle je Token ({status, data}); revoked: Sperrliste */
export function fakeFetch({ revoked = [], gh = {}, down = false } = {}) {
  const calls = { gh: 0, meta: 0 };
  const f = async (url, o = {}) => {
    if (String(url).includes("sponsor_gesperrt")) { calls.meta++; if (down) throw new Error("offline"); return { ok: true, json: async () => ({ gesperrt: revoked }) }; }
    calls.gh++;
    const tok = String(o.headers.authorization).replace(/^bearer /, ""), g = gh[tok];
    if (!g) return { status: 401, json: async () => ({}) };
    return { status: g.status || 200, json: async () => g.data };
  };
  f.calls = calls; return f;
}
export const ghData = (id, sponsorship) => ({ data: { data: { viewer: { login: "u" + id, databaseId: id }, user: { viewerIsSponsoring: !!(sponsorship && sponsorship.isActive), sponsorshipForViewerAsSponsor: sponsorship || null } } } });
