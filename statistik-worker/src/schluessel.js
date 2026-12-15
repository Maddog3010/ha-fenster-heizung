// Build 28: Schlüssel-Zentrale – der Worker prüft selbst, ob jemand Sponsor ist, statt der gemeldeten Stufe zu glauben.
//
// Zwei Nachweise (wie in der Integration, sponsor.py und sponsor_github.py):
//  · Schlüssel „FH1-…“: Ed25519-Unterschrift mit dem ÖFFENTLICHEN Schlüssel (kein Geheimnis im Worker), Ablauf, Sperrliste.
//  · GitHub-Anmeldung: Die Integration schickt ihr Token (nur Lesen) mit; der Worker fragt GitHub, ob dieser Nutzer Maddog3010 sponsert,
//    und vergisst das Token sofort. Gespeichert wird nur das Ergebnis (Stufe, Art, Datum), nie das Token und nie der Schlüssel.
// Ein Nachweis gilt für genau eine Installation; ein Wechsel ist höchstens alle WECHSEL_TAGE Tage möglich.

import { kvGet, kvSet } from "./release.js";

export const PUBLIC_KEY = "Ec624NzE6Y_YndUW4UbMOy3wYiIaNDTa_6URg33a_6Y";   // derselbe wie in custom_components/fenster_heizung/sponsor.py
export const REVOKED_URL = "https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/sponsor_gesperrt.json";
export const GH_OWNER = "Maddog3010";
export const GQL_URL = "https://api.github.com/graphql";
export const WECHSEL_TAGE = 7;
export const META_TTL_MS = 3600 * 1000;
export const GH_FRISCH_TAGE = 10;        // monatliche GitHub-Sponsoren: so lange gilt eine Prüfung, danach muss die Integration das Token wieder schicken
export const KEY_MAX = 600;
export const TOKEN_RE = /^[A-Za-z0-9_]{20,255}$/;
const KULANZ_ENDE = 7;                   // wie in der Integration: nach Ende des Monats-Sponsorings noch 7 Tage
const GH_STUFEN = { max: ["$3 a month", "$10 one time"] };
const MAX_AB_MONAT = 3, MAX_AB_EINMALIG = 10;
const ID_RE = /^\d{4}$/, DATE_RE = /^\d{4}-\d{2}-\d{2}$/, LOGIN_RE = /^[A-Za-z0-9-]{1,39}$/;
const dayMs = 86400000;
const S = (ms) => new Date(ms).toISOString().slice(0, 10);

const b64d = (s) => { const t = String(s).replace(/-/g, "+").replace(/_/g, "/"), bin = atob(t + "=".repeat((4 - (t.length % 4)) % 4)); return Uint8Array.from(bin, (c) => c.charCodeAt(0)); };

// ---------------------------------------------------------------- Schlüssel
/** Prüft einen Schlüssel. state: ok · abgelaufen · gesperrt · ungueltig. Bei ok: tier, bis, kid ("k" + vierstellige Nummer). */
export async function verifyKey(key, today, revoked = new Set(), pub = PUBLIC_KEY) {
  const bad = { ok: false, state: "ungueltig" };
  if (typeof key !== "string") return bad;
  key = key.trim();
  if (!key.startsWith("FH1-") || key.length > KEY_MAX || !key.includes(".")) return bad;
  let d;
  try {
    const [body, sig] = [key.slice(4, key.indexOf(".")), key.slice(key.indexOf(".") + 1)], raw = b64d(body);
    const k = await crypto.subtle.importKey("raw", b64d(pub), { name: "Ed25519" }, false, ["verify"]);
    if (!(await crypto.subtle.verify({ name: "Ed25519" }, k, b64d(sig), raw))) return bad;
    d = JSON.parse(new TextDecoder().decode(raw));
  } catch { return bad; }
  const bis = String(d && d.b), sid = String(d && d.i), sb = String((d && d.sb) || "");
  if (!DATE_RE.test(bis) || !ID_RE.test(sid)) return bad;
  const stufe = String(d.s || "sponsor").slice(0, 16), tier = stufe === "max" ? "max" : "sponsor";
  const out = { ok: true, state: "ok", tier, bis, kid: "k" + sid };
  if (revoked.has(sid)) return { ...out, ok: false, state: "gesperrt" };
  if (bis < today) {
    if (tier === "max" && DATE_RE.test(sb) && sb >= today) return { ...out, tier: "sponsor", bis: sb };   // Max abgelaufen: bis zum Ende des Sponsor-Jahres wieder „Sponsor“
    return { ...out, ok: false, state: "abgelaufen" };
  }
  return out;
}

// ---------------------------------------------------------------- Sperrliste und Stufen-Namen (aus dem Repo, 1 Stunde zwischengespeichert)
export async function loadMeta(DB, nowMs, fetcher = fetch) {
  const c = await kvGet(DB, "schluessel_meta");
  if (c && nowMs - c.ts < META_TTL_MS) return { revoked: new Set(c.revoked || []), stufen: c.stufen || GH_STUFEN };
  try {
    const r = await fetcher(REVOKED_URL, { headers: { "user-agent": "stromwaerme-stats" } });
    if (!r.ok) throw new Error("http");
    const d = await r.json();
    const revoked = (Array.isArray(d.gesperrt) ? d.gesperrt : []).filter((x) => typeof x === "string" && ID_RE.test(x)).slice(0, 1000);
    const m = d.github_stufen && Array.isArray(d.github_stufen.max) ? { max: d.github_stufen.max.filter((x) => typeof x === "string").map((x) => x.trim().slice(0, 60)).slice(0, 10) } : GH_STUFEN;
    await kvSet(DB, "schluessel_meta", { ts: nowMs, revoked, stufen: m });
    return { revoked: new Set(revoked), stufen: m };
  } catch {
    return { revoked: new Set(c ? c.revoked || [] : []), stufen: (c && c.stufen) || GH_STUFEN };   // ohne GitHub: letzter Stand
  }
}

// ---------------------------------------------------------------- GitHub
const Q_FULL = "query($o:String!){viewer{login databaseId}user(login:$o){viewerIsSponsoring sponsorshipForViewerAsSponsor(activeOnly:false){createdAt isOneTimePayment isActive tier{name isOneTime isCustomAmount monthlyPriceInDollars}}}}";
const Q_MIN = "query($o:String!){viewer{login databaseId}user(login:$o){viewerIsSponsoring sponsorshipForViewerAsSponsor{createdAt tier{name isOneTime}}}}";

/** Fragt GitHub mit dem Token des Nutzers. Ergebnis: { error } oder { login, id, found, info }. Das Token wird nirgends gespeichert. */
export async function ghLookup(token, fetcher = fetch) {
  const q = async (query) => {
    const r = await fetcher(GQL_URL, { method: "POST", headers: { authorization: `bearer ${token}`, accept: "application/json", "content-type": "application/json", "user-agent": "stromwaerme-stats" }, body: JSON.stringify({ query, variables: { o: GH_OWNER } }) });
    if (r.status === 401) return { _unauth: true };
    return r.json();
  };
  let d;
  try { d = await q(Q_FULL); if (d && d.errors && !d.data) d = await q(Q_MIN); } catch { return { error: "net" }; }
  if (!d || d._unauth) return { error: "token" };
  const dd = d.data || {}, v = dd.viewer || {}, login = String(v.login || ""), id = Number(v.databaseId);
  if (!LOGIN_RE.test(login) || !Number.isInteger(id) || id <= 0) return { error: "github" };
  const u = dd.user || {}, sp = u.sponsorshipForViewerAsSponsor || null, active = !!u.viewerIsSponsoring || !!(sp && sp.isActive);
  if (!sp) return { login, id, found: false };
  const t = sp.tier || {}, one = !!(sp.isOneTimePayment ?? t.isOneTime);
  return { login, id, found: true, info: { tier_name: String(t.name || "").slice(0, 60), one_time: one, created: String(sp.createdAt || "").slice(0, 32), custom: !!t.isCustomAmount, price: t.monthlyPriceInDollars ?? null, active } };
}

const plusMonths = (d, n) => { const m = d.getUTCMonth() + n, y = d.getUTCFullYear() + Math.floor(m / 12), mo = ((m % 12) + 12) % 12; for (const day of [d.getUTCDate(), 30, 29, 28]) { const x = new Date(Date.UTC(y, mo, day)); if (x.getUTCMonth() === mo) return x; } return d; };
const plusYear = (d) => { const x = new Date(Date.UTC(d.getUTCFullYear() + 1, d.getUTCMonth(), d.getUTCDate())); return x.getUTCMonth() === d.getUTCMonth() ? x : new Date(Date.UTC(d.getUTCFullYear() + 1, d.getUTCMonth(), 28)); };
const norm = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "");

export function ghTier(info, stufen = GH_STUFEN) {
  if (info.custom) { const p = Number(info.price || 0) || 0; return p >= (info.one_time ? MAX_AB_EINMALIG : MAX_AB_MONAT) ? "max" : "sponsor"; }
  const n = norm(info.tier_name);
  return n && (stufen.max || []).some((x) => norm(x) === n) ? "max" : "sponsor";
}

/** Wertet einen GitHub-Stand aus (wie sponsor_github.evaluate). info.ended = Tag, an dem das Monats-Sponsoring zuletzt aktiv gesehen wurde, sonst "". */
export function ghEvaluate(info, today, stufen = GH_STUFEN) {
  if (!info) return { ok: false, state: "kein_sponsor" };
  let tier = ghTier(info, stufen);
  const created = new Date(info.created);
  if (info.one_time) {
    if (Number.isNaN(created.getTime())) return { ok: false, state: "ungueltig" };
    const yearEnd = S(plusYear(created).getTime());
    if (tier === "max") {
      const maxEnd = S(plusMonths(created, 3).getTime());
      if (today <= maxEnd) return { ok: true, state: "ok", tier, bis: maxEnd };
      if (today <= yearEnd) return { ok: true, state: "ok", tier: "sponsor", bis: yearEnd };
      return { ok: false, state: "abgelaufen", bis: yearEnd };
    }
    return today <= yearEnd ? { ok: true, state: "ok", tier, bis: yearEnd } : { ok: false, state: "abgelaufen", bis: yearEnd };
  }
  if (info.ended) {
    const end = S(Date.parse(info.ended + "T00:00:00Z") + KULANZ_ENDE * dayMs);
    return today > end ? { ok: false, state: "abgelaufen", bis: info.ended } : { ok: true, state: "ok", tier, bis: end };
  }
  return { ok: true, state: "ok", tier, bis: "" };
}

// ---------------------------------------------------------------- Entscheidung
async function stored(DB, rid) { try { return await DB.prepare("SELECT * FROM rang_k WHERE rid=?").bind(rid).first(); } catch { return null; } }

/**
 * Welche Stufe gilt für diese Meldung? d.key = Schlüssel, d.gh = GitHub-Token (beides optional).
 * Ergebnis: { tier, kstate, kid, kbis, kinfo, kts } – ohne gültigen Nachweis tier "none" und der Grund in kstate.
 */
export async function resolve(DB, rid, d, nowMs, x = {}) {
  const today = S(nowMs), pub = x.pub || PUBLIC_KEY, fetcher = x.fetcher || fetch, meta = await loadMeta(DB, nowMs, fetcher);
  let why = "fehlt";
  if (d && typeof d.key === "string" && d.key.trim()) {
    const r = await verifyKey(d.key, today, meta.revoked, pub);
    if (r.ok) return { tier: r.tier, kstate: "ok", kid: r.kid, kbis: r.bis, kinfo: "", kts: nowMs };
    why = r.state;
  }
  const old = await stored(DB, rid);
  if (d && typeof d.gh === "string" && TOKEN_RE.test(d.gh)) {
    const g = await ghLookup(d.gh, fetcher);
    if (g.error === "net" && old && old.kid && old.kid[0] === "g") { /* GitHub nicht erreichbar: unten mit dem gespeicherten Stand weiterrechnen */ }
    else if (g.error) return { tier: "none", kstate: g.error === "net" ? "github_offline" : "github_token", kid: "", kbis: "", kinfo: "", kts: nowMs };
    else if (!g.found) return { tier: "none", kstate: "kein_sponsor", kid: "", kbis: "", kinfo: "", kts: nowMs };
    else {
      const prev = old && old.kid === "g" + g.id && old.kinfo ? JSON.parse(old.kinfo) : null;
      let info = g.info;
      // Einmal-Zahlungen verschwinden nach etwa 30 Tagen aus der GitHub-Schnittstelle: der gespeicherte Nachweis gilt weiter. Monatlich: Ende merken.
      info = { ...info, ended: info.one_time || info.active ? "" : (prev && prev.ended) || today };
      const r = ghEvaluate(info, today, meta.stufen);
      return r.ok ? { tier: r.tier, kstate: "ok", kid: "g" + g.id, kbis: r.bis, kinfo: JSON.stringify(info), kts: nowMs } : { tier: "none", kstate: r.state, kid: "g" + g.id, kbis: r.bis || "", kinfo: JSON.stringify(info), kts: nowMs };
    }
  }
  // kein Nachweis in dieser Meldung: ein früher geprüfter GitHub-Nachweis gilt weiter (Einmal-Zahlung bis zum Ende, monatlich GH_FRISCH_TAGE Tage)
  if (old && old.kid && old.kid[0] === "g" && old.kinfo) {
    let info; try { info = JSON.parse(old.kinfo); } catch { info = null; }
    const r = ghEvaluate(info, today, meta.stufen), fresh = info && (info.one_time || nowMs - old.kts <= GH_FRISCH_TAGE * dayMs);
    if (r.ok && fresh) return { tier: r.tier, kstate: "ok", kid: old.kid, kbis: r.bis, kinfo: old.kinfo, kts: old.kts };
    if (!r.ok) return { tier: "none", kstate: r.state, kid: old.kid, kbis: r.bis || "", kinfo: old.kinfo, kts: old.kts };
    why = "github_alt";
  }
  return { tier: "none", kstate: why, kid: "", kbis: "", kinfo: "", kts: nowMs };
}

/**
 * Bindet einen Nachweis an die Installation: eine Nummer, ein Eintrag. Wechsel höchstens alle WECHSEL_TAGE Tage;
 * der bisherige Eintrag wird dann „ohne Sponsor“. Gibt das (ggf. auf „belegt“ geänderte) Ergebnis zurück.
 */
export async function claim(DB, rid, res, nowMs) {
  let me = null;
  try { me = await stored(DB, rid); } catch { /* unten */ }
  let out = res;
  if (res.kid && res.tier !== "none") {
    const other = await DB.prepare("SELECT rid, kwechsel FROM rang_k WHERE kid=? AND rid<>?").bind(res.kid, rid).first();
    if (other) {
      const wait = other.kwechsel + WECHSEL_TAGE * dayMs - nowMs;
      if (wait > 0) out = { ...res, tier: "none", kstate: "belegt", wartetage: Math.ceil(wait / dayMs) };
      else {
        await DB.prepare("UPDATE rang_k SET kid='', kstate='abgeloest' WHERE rid=?").bind(other.rid).run();
        await DB.prepare("UPDATE rang SET tier='none' WHERE rid=?").bind(other.rid).run();
      }
    }
  }
  const owns = out.tier !== "none" && out.kid;
  const wechsel = owns ? (me && me.kid === out.kid ? me.kwechsel : nowMs) : (me ? me.kwechsel : 0);
  await DB.prepare(`INSERT INTO rang_k(rid, kid, kstate, kinfo, kbis, kts, kwechsel) VALUES(?,?,?,?,?,?,?)
    ON CONFLICT(rid) DO UPDATE SET kid=excluded.kid, kstate=excluded.kstate, kinfo=excluded.kinfo, kbis=excluded.kbis, kts=excluded.kts, kwechsel=excluded.kwechsel`)
    .bind(rid, owns ? out.kid : (out.kstate === "belegt" ? "" : out.kid || ""), out.kstate, out.kinfo || "", out.kbis || "", out.kts || nowMs, wechsel).run();
  return out;
}

/** Anzeige im Reiter: „Schlüssel 0042“ oder „GitHub“. */
export const kidText = (kid) => (!kid ? "" : kid[0] === "k" ? `Schlüssel ${kid.slice(1)}` : "GitHub");
