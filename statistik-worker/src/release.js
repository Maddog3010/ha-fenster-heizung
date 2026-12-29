// Build 17: Release-Plan – auswählen, was aus beta und next in die nächste stabile Version kommt.
//
//   Eingang (stats.…):   POST /v1/release/plan · POST /v1/release/result
//                        nur mit „Authorization: Bearer <RELEASE_TOKEN>“ (GitHub Action des Repos)
//   Dashboard (dash.…):  /release – nur hinter Cloudflare Access (Prüfung in worker.js)
//
// Die GitHub Action schickt bei jedem Push auf beta/next den Paket-Katalog (pakete.yml, schon ausgewertet).
// Im Dashboard werden Pakete angehakt; „Zusammenstellen“ startet die Action per workflow_dispatch
// (Secret GH_TOKEN, nur Actions: Lesen und Schreiben auf dem einen Repo). Das Ergebnis (Pull Request,
// Release-Text) kommt über /v1/release/result zurück. Alles liegt in syskv – keine eigene Tabelle.

export const REL_MAX_BODY = 256 * 1024;
const RUNS_KEEP = 12;
const ID_RE = /^[a-z0-9][a-z0-9.-]{1,40}$/;
const KEY_RE = /^[0-9a-f]{12}$/;
const e = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const str = (x, n) => String(x ?? "").slice(0, n);
const arr = (x, n = 60) => (Array.isArray(x) ? x.slice(0, n) : []);
const ART = { korrektur: "🔧 Korrektur", funktion: "✨ Funktion", optik: "🎨 Optik", technik: "⚙️ Technik" };
const RISK = { gering: "🟢 gering", mittel: "🟡 mittel", hoch: "🔴 hoch" };

// ---------------------------------------------------------------- Speicher (syskv)
export async function kvGet(DB, k) {
  try { const r = await DB.prepare("SELECT v FROM syskv WHERE k=?").bind(k).first(); return r ? JSON.parse(r.v) : null; } catch { return null; }
}
export async function kvSet(DB, k, v) {
  await DB.prepare("INSERT INTO syskv(k, v) VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(k, JSON.stringify(v)).run();
}

// ---------------------------------------------------------------- Eingang (Action → Worker)
export function tokenOk(req, env) {
  const want = String(env.RELEASE_TOKEN || "");
  const got = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (want.length < 24 || got.length !== want.length) return false;
  let d = 0;
  for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return d === 0;
}

export function validPlan(d) {
  if (!d || typeof d !== "object" || d.v !== 1 || !Array.isArray(d.pakete)) return null;
  const pakete = [];
  for (const p of d.pakete.slice(0, 200)) {
    if (!p || !ID_RE.test(String(p.id || ""))) return null;
    pakete.push({
      id: p.id, name: str(p.name, 160), art: str(p.art, 20), modul: str(p.modul, 10), kanal: str(p.kanal, 10),
      versionen: arr(p.versionen, 40).map((x) => str(x, 40)), braucht: arr(p.braucht).filter((x) => ID_RE.test(String(x))),
      ruhend: arr(p.ruhend).filter((x) => ID_RE.test(String(x))), risiko: str(p.risiko, 10), ab_werk: str(p.ab_werk, 10),
      lounge: p.lounge === true || p.lounge === "ja", lounge_text: str(p.lounge_text, 120), getestet: str(p.getestet, 10), status: str(p.status, 40), weglassen: str(p.weglassen, 400), hinweis: str(p.hinweis, 400),
    });
  }
  const stand = d.stand && typeof d.stand === "object" ? d.stand : {};
  return {
    v: 1, at: str(d.at, 30), target: str(d.target, 24),
    stand: { main: str(stand.main, 24), beta: str(stand.beta, 24), next: str(stand.next, 24) },
    pakete, ohne: arr(d.ohne, 60).map((x) => ({ h: str(x && x.h, 12), zweig: str(x && x.zweig, 8), s: str(x && x.s, 200) })),
  };
}

export function validResult(d) {
  if (!d || typeof d !== "object" || d.v !== 1 || !KEY_RE.test(String(d.key || ""))) return null;
  const url = (x) => (/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/[\w/?.=&#-]+$/.test(String(x || "")) ? String(x).slice(0, 300) : "");
  return {
    key: d.key, ok: d.ok === true, error: str(d.error, 2000), ids: arr(d.ids).filter((x) => ID_RE.test(String(x))),
    added: arr(d.added).filter((x) => ID_RE.test(String(x))), tests: str(d.tests, 120), commits: Number(d.commits) || 0,
    pr: url(d.pr), run: url(d.run), branch: str(d.branch, 60), target: str(d.target, 24), text: str(d.text, 60000),
  };
}

export async function relIngest(DB, env, req, path, d, nowMs) {
  if (!tokenOk(req, env)) return { code: 401, body: { ok: false } };
  if (path === "/v1/release/plan") {
    const p = validPlan(d);
    if (!p) return { code: 400, body: { ok: false } };
    p.got = new Date(nowMs).toISOString();
    await kvSet(DB, "rel_plan", p);
    return { code: 200, body: { ok: true, n: p.pakete.length } };
  }
  const r = validResult(d);
  if (!r) return { code: 400, body: { ok: false } };
  const runs = (await kvGet(DB, "rel_runs")) || [];
  const i = runs.findIndex((x) => x.key === r.key);
  const row = { ...(i >= 0 ? runs[i] : { key: r.key, at: new Date(nowMs).toISOString() }), ...r, done: new Date(nowMs).toISOString(),
    status: r.error ? "abgebrochen" : r.ok ? "fertig" : "tests" };
  if (i >= 0) runs[i] = row; else runs.unshift(row);
  await kvSet(DB, "rel_runs", runs.slice(0, RUNS_KEEP));
  return { code: 200, body: { ok: true } };
}

// ---------------------------------------------------------------- Auswahl
const selectable = (p) => ["offen", "nur-next"].includes(String(p.status || "").split(" ")[0]);

export function resolve(pakete, chosen) {
  const by = Object.fromEntries(pakete.map((p) => [p.id, p]));
  const sel = new Set(chosen.filter((c) => by[c] && selectable(by[c]))), added = [];
  const todo = [...sel];
  while (todo.length) {
    for (const b of (by[todo.pop()] || {}).braucht || []) {
      if (!sel.has(b) && by[b] && selectable(by[b])) { sel.add(b); added.push(b); todo.push(b); }
    }
  }
  return { ids: [...sel].sort(), added };
}

export async function ghDispatch(env, workflow, inputs, fetcher, ziel = "") {
  if (!env.GH_TOKEN) return "Secret GH_TOKEN fehlt im Worker";
  const repo = ziel || env.GITHUB_REPO || "Maddog3010/ha-fenster-heizung";
  try {
    const res = await fetcher(`https://api.github.com/repos/${repo}/actions/workflows/${workflow}/dispatches`, {
      method: "POST",
      headers: { authorization: `Bearer ${env.GH_TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28",
        "user-agent": "strom-waerme-dash", "content-type": "application/json" },
      body: JSON.stringify({ ref: "main", inputs }),
    });
    return res.status === 204 ? "" : `GitHub antwortet ${res.status}: ${(await res.text()).slice(0, 200)}`;
  } catch (x) {
    return "GitHub nicht erreichbar: " + String((x && x.message) || x).slice(0, 120);
  }
}

const dispatch = (env, inputs, fetcher) => ghDispatch(env, "release-plan.yml", inputs, fetcher);
const rndKey = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function relDash({ DB, env, form, nowMs = Date.now(), fetcher = fetch }) {
  const plan = await kvGet(DB, "rel_plan");
  if (form) {
    const act = String(form.get("act") || "");
    const chosen = form.getAll("p").map(String).filter((x) => ID_RE.test(x)).slice(0, 100);
    if (act === "plan") {
      const err = await dispatch(env, { mode: "plan", ids: "", key: "" }, fetcher);
      await kvSet(DB, "rel_msg", err ? { t: "err", m: err } : { t: "ok", m: "Katalog wird neu eingelesen – in etwa einer Minute neu laden." });
      return { redirect: "/release" };
    }
    await kvSet(DB, "rel_sel", chosen);
    if (act === "build") {
      if (!plan) { await kvSet(DB, "rel_msg", { t: "err", m: "Noch kein Katalog von GitHub angekommen." }); return { redirect: "/release" }; }
      const { ids, added } = resolve(plan.pakete, chosen);
      if (!ids.length) { await kvSet(DB, "rel_msg", { t: "err", m: "Nichts angehakt." }); return { redirect: "/release" }; }
      const key = rndKey();
      const err = await dispatch(env, { mode: "build", ids: ids.join(","), key }, fetcher);
      if (err) { await kvSet(DB, "rel_msg", { t: "err", m: err }); return { redirect: "/release" }; }
      const runs = (await kvGet(DB, "rel_runs")) || [];
      runs.unshift({ key, at: new Date(nowMs).toISOString(), ids, added, target: plan.target, status: "gestartet" });
      await kvSet(DB, "rel_runs", runs.slice(0, RUNS_KEEP));
      await kvSet(DB, "rel_msg", { t: "ok", m: `Zusammenstellen von ${plan.target} gestartet. Das Ergebnis erscheint unten (meist nach 1–3 Minuten).` });
    } else {
      await kvSet(DB, "rel_msg", { t: "ok", m: "Auswahl gespeichert." });
    }
    return { redirect: "/release" };
  }
  const sel = new Set((await kvGet(DB, "rel_sel")) || []);
  const runs = (await kvGet(DB, "rel_runs")) || [];
  const msg = await kvGet(DB, "rel_msg");
  if (msg) await DB.prepare("DELETE FROM syskv WHERE k='rel_msg'").run().catch(() => {});
  return { html: relHtml(plan, sel, runs, msg, env) };
}

// ---------------------------------------------------------------- Ansicht
const dt = (iso) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}. ${iso.slice(11, 16)}` : "–");

function row(p, on, names) {
  const vs = (p.versionen || []).join(", ");
  const sub = [ART[p.art] || e(p.art), p.modul && p.modul !== "alle" ? `Modul ${e(p.modul)}` : "alle Module", `Risiko ${RISK[p.risiko] || e(p.risiko)}`,
    `ab Werk ${e(p.ab_werk || "?")}`, `getestet ${e(p.getestet || "?")}`, e(vs)].join(" · ");
  const extra = [
    p.braucht.length ? `↳ braucht: ${p.braucht.map((b) => `<b>${e(names[b] || b)}</b>`).join(", ")}` : "",
    p.ruhend.length ? `↳ bringt ruhend mit: ${p.ruhend.map((b) => e(names[b] || b)).join(", ")}` : "",
    p.hinweis ? `↳ ${e(p.hinweis)}` : "",
    p.weglassen ? `↳ weglassen: ${e(p.weglassen)}` : "",
  ].filter(Boolean).map((x) => `<small>${x}</small>`).join("");
  return `<label class="rp"><input type="checkbox" name="p" value="${e(p.id)}" data-need="${e(p.braucht.join(","))}"${on ? " checked" : ""}>
    <span><b>${e(p.name)}</b> <code>${e(p.id)}</code><small>${sub}</small>${extra}</span></label>`;
}

function runHtml(r) {
  const st = { gestartet: "⏳ läuft", fertig: "✅ fertig", tests: "⚠️ Tests fehlgeschlagen", abgebrochen: "❌ abgebrochen" }[r.status] || e(r.status);
  const links = [r.pr ? `<a href="${e(r.pr)}" target="_blank" rel="noopener">Pull Request</a>` : "", r.run ? `<a href="${e(r.run)}" target="_blank" rel="noopener">Lauf</a>` : ""].filter(Boolean).join(" · ");
  return `<div class="rr"><div><b>${e(r.target || "")}</b> · ${st} · ${dt(r.at)}${links ? " · " + links : ""}</div>
    <small>${(r.ids || []).map(e).join(", ")}${r.added && r.added.length ? ` · automatisch dazu: ${r.added.map(e).join(", ")}` : ""}${r.tests ? ` · Tests: ${e(r.tests)}` : ""}</small>
    ${r.error ? `<pre class="rerr">${e(r.error)}</pre>` : ""}
    ${r.text ? `<details><summary>Release-Text</summary><button type="button" class="cp" data-cp="t${e(r.key)}">Kopieren</button><pre id="t${e(r.key)}">${e(r.text)}</pre></details>` : ""}</div>`;
}

export function relHtml(plan, sel, runs, msg, env = {}) {
  const warn = [];
  if (!env.RELEASE_TOKEN) warn.push("Secret <code>RELEASE_TOKEN</code> fehlt im Worker – GitHub kann keinen Katalog schicken.");
  if (!env.GH_TOKEN) warn.push("Secret <code>GH_TOKEN</code> fehlt im Worker – „Zusammenstellen“ kann GitHub nicht starten.");
  const top = `${msg ? `<div class="rm ${msg.t === "err" ? "bad" : ""}">${e(msg.m)}</div>` : ""}${warn.map((w) => `<div class="rm bad">${w}</div>`).join("")}`;
  if (!plan) {
    return `${top}<div class="c"><h2>Release-Plan</h2><div class="empty">Noch kein Paket-Katalog angekommen. Er kommt bei jedem Push auf beta oder next – oder hier anfordern:</div>
      <form method="post"><button name="act" value="plan">Katalog jetzt einlesen</button></form></div>`;
  }
  const names = Object.fromEntries(plan.pakete.map((p) => [p.id, p.name]));
  const groups = [["Aus der Beta", (p) => selectable(p) && p.kanal !== "next"], ["Nur next (Neuaufbau, nur Sponsor Max)", (p) => selectable(p) && p.kanal === "next"]];
  const lists = groups.map(([t, f]) => { const it = plan.pakete.filter(f); return it.length ? `<h3>${t}</h3>${it.map((p) => row(p, sel.has(p.id), names)).join("")}` : ""; }).join("");
  const done = plan.pakete.filter((p) => String(p.status).startsWith("in-main"));
  const ohne = plan.ohne.length ? `<div class="c rw"><h2>⚠️ Ohne Paket</h2><div class="u">Diese Commits stehen in keinem Paket und können nicht ausgewählt werden. In <code>pakete.yml</code> eintragen.</div>
    ${plan.ohne.map((o) => `<div class="ro"><code>${e(o.h)}</code> ${e(o.zweig)} · ${e(o.s)}</div>`).join("")}</div>` : "";
  return `${top}<div class="c"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h2>Release-Plan ${e(plan.target)}</h2>
    <form method="post"><button class="lnk" name="act" value="plan">Katalog neu einlesen</button></form></div>
    <div class="u">main <b>${e(plan.stand.main)}</b> · beta <b>${e(plan.stand.beta)}</b> · next <b>${e(plan.stand.next)}</b> · Katalog vom ${dt(plan.got || plan.at)}</div>
    <form method="post" id="rpf">${lists || '<div class="empty">Alles aus beta und next ist schon in main.</div>'}
    <div class="rb"><button name="act" value="save">Auswahl speichern</button><button name="act" value="build" class="pri">Zusammenstellen → ${e(plan.target)}</button></div>
    <div class="u">„braucht“ wird automatisch mit angehakt. „Zusammenstellen“ übernimmt die Pakete auf den Zweig <code>release-${e(plan.target)}</code>, baut, testet und öffnet einen Pull Request nach main. Nicht Angehaktes steht im Release-Text unter „Noch in der Beta“.</div></form></div>
    ${ohne}
    <div class="c"><h2>Läufe</h2>${runs.length ? runs.map(runHtml).join("") : '<div class="empty">Noch nichts zusammengestellt.</div>'}</div>
    ${done.length ? `<div class="c"><details><summary><b>✔ Schon in main (${done.length})</b></summary>${done.map((p) => `<div class="ro">${e(p.name)} <code>${e(p.id)}</code> · ${e(p.status)}</div>`).join("")}</details></div>` : ""}
    <script>
    (()=>{const f=document.getElementById("rpf");if(!f)return;const by=Object.fromEntries([...f.querySelectorAll("input[name=p]")].map(i=>[i.value,i]));
    const pull=(i)=>{(i.dataset.need||"").split(",").filter(Boolean).forEach(n=>{const d=by[n];if(d&&!d.checked){d.checked=true;pull(d);}});};
    const drop=(id)=>{Object.values(by).forEach(i=>{if(i.checked&&(i.dataset.need||"").split(",").includes(id)){i.checked=false;drop(i.value);}});};
    f.addEventListener("change",(ev)=>{const i=ev.target;if(i.name!=="p")return;i.checked?pull(i):drop(i.value);});})();
    document.querySelectorAll(".cp").forEach(b=>b.addEventListener("click",()=>{const t=document.getElementById(b.dataset.cp).textContent;navigator.clipboard.writeText(t).then(()=>{b.textContent="Kopiert";setTimeout(()=>b.textContent="Kopieren",1500);});}));
    </script>`;
}

export const REL_CSS = `.rp{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line2);cursor:pointer}.rp input{margin-top:4px;width:18px;height:18px;flex:none}
.rp small{display:block;color:var(--mut);margin-top:3px}.rp code,.ro code,.rm code{color:var(--acc);font-size:.85em}h3{margin:16px 0 4px;font-size:.95rem;color:var(--gtx)}
.rb{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 8px}.rb button,.c form button{background:var(--line2);color:var(--tx);border:1px solid var(--line);border-radius:10px;padding:9px 14px;font:inherit;cursor:pointer}
.rb .pri{background:#14b8a6;border-color:#14b8a6;color:#04201c;font-weight:700}.lnk{padding:6px 10px!important;font-size:.85rem!important}
.rm{background:#14352f;border:1px solid #14b8a6;border-radius:12px;padding:10px 14px;margin:10px 0}.rm.bad{background:#3a1c14;border-color:#f97316}
.rr{border-top:1px solid var(--line2);padding:10px 0}.rr small{display:block;color:var(--mut)}.rr pre{white-space:pre-wrap;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px;font-size:.8rem;max-height:420px;overflow:auto}
.rerr{color:var(--otx)}.cp{margin:6px 0;background:var(--line2);color:var(--tx);border:1px solid var(--line);border-radius:8px;padding:5px 10px;cursor:pointer}.ro{padding:4px 0;color:var(--gtx)}.rw{border-color:#f97316}`;
