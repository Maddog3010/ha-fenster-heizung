// Build 23: Fernschalter (Reiter „Flags“). Eine kaputte Funktion lässt sich ohne neues Release abschalten:
// Die Integration liest GET /v1/flags (öffentlich, ohne Kennung) und schaltet die genannten Funktionen ab.
// Alles liegt in syskv (Schlüssel „flags“) – keine Migration, keine neue Tabelle.
import { kvGet, kvSet } from "./release.js";

export const FLAG_RE = /^[a-z][a-z0-9_]{1,39}$/;
export const VER_RE = /^[0-9]{4}\.[0-9]{1,2}\.[0-9]{1,3}(?:[bn][0-9]{1,3})?$/;
export const FLAG_MAX = 30, LOG_MAX = 20;
const e = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const clean = (s, n) => String(s ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

async function load(DB) {
  const d = (await kvGet(DB, "flags")) || {};
  return { items: d.items && typeof d.items === "object" ? d.items : {}, log: Array.isArray(d.log) ? d.log : [] };
}
const save = (DB, F) => kvSet(DB, "flags", F);
const note = (F, nowMs, text) => { F.log.unshift({ at: new Date(nowMs).toISOString(), t: text }); F.log = F.log.slice(0, LOG_MAX); };

/** Öffentliche Antwort: nur abgeschaltete Funktionen, ohne Angaben zu Nutzern. */
export async function flagsPublic(DB) {
  const F = await load(DB), flags = {};
  for (const [k, x] of Object.entries(F.items)) if (x && x.off) flags[k] = { msg: x.msg || "", until: x.until || "" };
  return { ok: true, v: 1, flags };
}

export async function flagsDash({ DB, form, nowMs = Date.now() }) {
  const F = await load(DB);
  if (form) {
    const act = String(form.get("act") || ""), name = String(form.get("name") || "");
    const back = async (t, m) => { await kvSet(DB, "flags_msg", { t, m }); return { redirect: "/flags" }; };
    if (!FLAG_RE.test(name)) return back("err", "Der Name darf nur aus a–z, 0–9 und _ bestehen (2–40 Zeichen, mit Buchstabe am Anfang).");
    if (act === "save") {
      const until = clean(form.get("until"), 24);
      if (until && !VER_RE.test(until)) return back("err", "Die Version muss so aussehen wie 2026.12.1 oder 2026.12.2b28.");
      if (!F.items[name] && Object.keys(F.items).length >= FLAG_MAX) return back("err", `Mehr als ${FLAG_MAX} Schalter sind nicht vorgesehen.`);
      const old = F.items[name], off = form.has("off");
      F.items[name] = { off, msg: clean(form.get("msg"), 120), until, since: old && old.off === off ? old.since : new Date(nowMs).toISOString() };
      note(F, nowMs, `${name}: ${old ? "geändert" : "angelegt"}, ${off ? "abgeschaltet" : "aktiv"}`);
      await save(DB, F);
      return back("ok", `„${name}“ gespeichert.`);
    }
    if (!F.items[name]) return back("err", "Diesen Schalter gibt es nicht.");
    if (act === "toggle") {
      const x = F.items[name]; x.off = !x.off; x.since = new Date(nowMs).toISOString();
      note(F, nowMs, `${name}: ${x.off ? "abgeschaltet" : "wieder eingeschaltet"}`);
      await save(DB, F);
      return back("ok", x.off ? `„${name}“ ist jetzt abgeschaltet. Integrationen übernehmen das beim nächsten Abruf.` : `„${name}“ ist wieder aktiv.`);
    }
    if (act === "del") {
      delete F.items[name]; note(F, nowMs, `${name}: gelöscht`); await save(DB, F);
      return back("ok", `„${name}“ gelöscht.`);
    }
    return back("err", "Unbekannte Aktion.");
  }
  const msg = await kvGet(DB, "flags_msg");
  if (msg) await DB.prepare("DELETE FROM syskv WHERE k='flags_msg'").run().catch(() => {});
  return { html: flagsHtml(F, msg, await flagsPublic(DB)) };
}

const dt = (s) => (s ? `${s.slice(8, 10)}.${s.slice(5, 7)}. ${s.slice(11, 16)}` : "–");

export function flagsHtml(F, msg, pub) {
  const keys = Object.keys(F.items).sort();
  const nOff = keys.filter((k) => F.items[k].off).length;
  const m = msg ? `<div class="fg-msg ${msg.t === "err" ? "err" : "ok"}">${e(msg.m)}</div>` : "";
  const rows = keys.map((k) => {
    const x = F.items[k];
    return `<tr><td class="m">${e(k)}</td><td><span class="tg fg-${x.off ? "off" : "on"}">${x.off ? "abgeschaltet" : "aktiv"}</span></td>
      <td>${e(x.msg) || '<span class="u" style="margin:0">–</span>'}</td><td>${x.until ? "bis " + e(x.until) : "alle"}</td><td>${dt(x.since)}</td>
      <td class="fg-act"><form method="post" action="/flags"><input type="hidden" name="name" value="${e(k)}"><button class="btnl" name="act" value="toggle">${x.off ? "Einschalten" : "Abschalten"}</button><button class="btnl fg-del" name="act" value="del">Löschen</button></form></td></tr>`;
  }).join("");
  const table = keys.length
    ? `<div class="fg-t"><table><thead><tr><th>Name</th><th>Zustand</th><th>Hinweis für Nutzer</th><th>Gilt für</th><th>Seit</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
    : '<div class="empty">Noch kein Schalter angelegt. Lege unten den ersten an, zum Beispiel den Namen einer Funktion, die Probleme macht.</div>';
  const log = F.log.length ? `<table class="mini">${F.log.map((l) => `<tr><td>${dt(l.at)}</td><td>${e(l.t)}</td></tr>`).join("")}</table>` : '<div class="u" style="margin:0">Noch keine Änderungen.</div>';
  return `${m}<div class="g fg-k"><div class="c"><div class="t">Schalter</div><div class="n">${keys.length}</div><div class="s">von höchstens ${FLAG_MAX}</div></div>
    <div class="c"><div class="t">Abgeschaltet</div><div class="n" style="color:${nOff ? "var(--bad,#f87171)" : "inherit"}">${nOff}</div><div class="s">${nOff ? "wird an Integrationen ausgeliefert" : "alles läuft wie ausgeliefert"}</div></div></div>
  <div class="c"><h2>Fernschalter</h2><div class="u">Eine abgeschaltete Funktion wird beim nächsten Abruf der Integration still deaktiviert – ohne neues Release. „Gilt für“ begrenzt den Schalter auf Versionen bis zur genannten (leer = alle).</div>${table}</div>
  <div class="fg-2"><div class="c"><h2>Schalter anlegen oder ändern</h2><form method="post" action="/flags" class="fg-f">
    <label>Name<input name="name" required maxlength="40" pattern="[a-z][a-z0-9_]{1,39}" placeholder="z. B. wallbox_kwh"></label>
    <label>Hinweis für Nutzer (optional, bis 120 Zeichen)<input name="msg" maxlength="120" placeholder="z. B. Vorübergehend aus, Fehler wird behoben"></label>
    <label>Gilt für Versionen bis (optional)<input name="until" maxlength="24" placeholder="z. B. 2026.12.2b28"></label>
    <label class="fg-sw"><input type="checkbox" name="off" checked> sofort abschalten</label>
    <button class="fg-btn" name="act" value="save">Speichern</button></form>
    <div class="u">Gleicher Name überschreibt den vorhandenen Schalter. Die Integration muss die Funktion unter diesem Namen kennen (ab der Version mit Abruf von /v1/flags).</div></div>
  <div class="c"><h2>Das sieht die Integration</h2><div class="u">Öffentlich abrufbar, ohne Kennung, höchstens 5 Minuten alt.</div><pre class="fg-pre">${e(JSON.stringify(pub, null, 2))}</pre><h2 style="margin-top:14px">Änderungen</h2>${log}</div></div>`;
}

export const FLAGS_CSS = `.fg-k{grid-template-columns:repeat(2,1fr)}.fg-2{display:grid;grid-template-columns:1.2fr 1fr;gap:12px;margin-top:12px}.fg-2>.c{margin-top:0}@media(max-width:900px){.fg-2{grid-template-columns:1fr}}
.fg-f{display:flex;flex-direction:column;gap:10px;margin-top:8px}.fg-f label{display:flex;flex-direction:column;gap:4px;font-size:.82rem;color:var(--mut)}.fg-f input:not([type=checkbox]){background:var(--bg);color:var(--tx);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font:inherit}
.fg-sw{flex-direction:row!important;align-items:center;gap:8px!important;color:var(--tx)!important}.fg-act form{display:flex;gap:6px;justify-content:flex-end;margin:0}.fg-del{color:#f87171}
.fg-btn{background:#e879f9;color:#2a0a30;font-weight:800;border:0;border-radius:12px;padding:12px 20px;font:inherit;font-weight:800;cursor:pointer;align-self:flex-start}.fg-t{overflow-x:auto}.fg-t table{min-width:680px}.fg-t td.m{white-space:nowrap}.fg-on{background:color-mix(in srgb,#34d399 22%,transparent);color:#34d399}.fg-off{background:color-mix(in srgb,#f87171 22%,transparent);color:#f87171}
.fg-msg{border-radius:12px;padding:10px 14px;margin-bottom:12px;font-size:.9rem}.fg-msg.ok{background:color-mix(in srgb,#34d399 18%,transparent)}.fg-msg.err{background:color-mix(in srgb,#f87171 20%,transparent)}
.fg-pre{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-size:.78rem;overflow:auto;margin:8px 0 0;white-space:pre-wrap;word-break:break-word}`;
