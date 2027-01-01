/* Modul 18 Licht & Lampen.
   Drei Ansichten (Räume, Szenen, Automatik), ein Blatt je Raum, eines je Lampe und die Einstellungen an einem Ort (_lixSetModal).
   Einschaltzeiten und Brennstunden kommen aus dem Python-Teil (api.call("licht", "get")), damit „an seit“ einen Neustart übersteht.
   Räume kommen aus der gemeinsamen Raumliste (12ci-n2-raeume.js) und schalten über eine passende Lichtgruppe (alle Lampen gleichzeitig).
   Farben werden aus Kelvin, hs, xy und rgb gelesen. Der Kern hängt die Methoden der Klasse unten an das Panel.
   Stunden und ausgeblendete Räume stehen im Layout (layout.li). */
export default (api) => {
  const { ic, esc, num } = api;
  const ID = "licht";
  /* ---------- Farbe (wie logic.py) ---------- */
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const kel = (k) => {
    const t = Math.max(1000, Math.min(40000, Number(k) || 2700)) / 100;
    if (t <= 66) return [255, clamp(99.4708025861 * Math.log(t) - 161.1195681661), t <= 19 ? 0 : clamp(138.5177312231 * Math.log(t - 10) - 305.0447927307)];
    return [clamp(329.698727446 * Math.pow(t - 60, -0.1332047592)), clamp(288.1221695283 * Math.pow(t - 60, -0.0755148492)), 255];
  };
  const hs = (h, s) => {
    h = ((Number(h) % 360) + 360) % 360 / 60; s = Math.max(0, Math.min(100, Number(s))) / 100;
    const i = Math.floor(h), f = h - i, p = 1 - s, q = 1 - s * f, t = 1 - s * (1 - f);
    return [[1, t, p], [q, 1, p], [p, 1, t], [p, q, 1], [t, p, 1], [1, p, q]][i % 6].map((v) => Math.round(v * 255));
  };
  const WARM = [255, 179, 107];
  const lampRgb = (a) => {
    a = a || {};
    if (a.color_mode === "color_temp" && a.color_temp_kelvin) return kel(a.color_temp_kelvin);
    if (Array.isArray(a.rgb_color) && a.rgb_color.length >= 3) return a.rgb_color.slice(0, 3).map(clamp);
    if (Array.isArray(a.hs_color) && a.hs_color.length >= 2) return hs(a.hs_color[0], a.hs_color[1]);
    if (a.color_temp_kelvin) return kel(a.color_temp_kelvin);
    return WARM;
  };
  const hex = (c) => c ? "#" + c.map((v) => clamp(v).toString(16).padStart(2, "0")).join("") : "";
  const mix = (L) => { let r = 0, g = 0, b = 0, w = 0; L.forEach((x) => { const k = Math.max(1, x.br); r += x.rgb[0] * k; g += x.rgb[1] * k; b += x.rgb[2] * k; w += k; }); return w ? [r / w, g / w, b / w].map(Math.round) : null; };
  const L_GUESS = (name) => { const n = String(name || "").toLowerCase(); for (const [k, w] of [["streifen", ["streifen", "strip", "leiste", "led-band", "ledbox", "lightstrip"]], ["steh", ["steh", "floor"]], ["spot", ["spot", "strahler", "einbau"]], ["aussen", ["außen", "aussen", "garten", "terrasse", "wand", "outdoor"]], ["tisch", ["tisch", "nacht", "lese", "desk"]]]) if (w.some((x) => n.includes(x))) return k; return "decke"; };
  const near = (a, b) => a && b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 40;
  const fmtH = (s) => { const h = s / 3600; return h < 0.1 ? "0" : num(h, h < 10 ? 1 : 0); };
  /* Raumbild, wenn der Raum nicht in der Raumliste steht: am Namen erkannt, wie kern/raeume_logic.bild_fuer */
  const BILDER = ["wohnen", "kueche", "bad", "schlafen", "kind", "buero", "flur", "keller", "garage", "aussen", "raum"];
  const BILD_WORT = [["kind", /kind|spiel/], ["wohnen", /wohn|ess/], ["kueche", /küche|kueche/], ["bad", /bad|wc|dusche|toilette/], ["schlafen", /schlaf|gäste|gast/], ["buero", /büro|buero|arbeit/], ["flur", /flur|diele|eingang|treppe/], ["garage", /garage|carport/], ["keller", /keller|hwr|technik|heizraum/], ["aussen", /außen|aussen|garten|terrasse|balkon|einfahrt|hof/]];
  const SZSYM = ["palette", "sun", "fireplace", "tvset", "moon", "house", "people", "star", "music", "lamp"];   /* wie SZ_SYM in logic.py */
  const VORL = { hell: { n: "Hell", i: "sun", br: 100, kel: 4000 }, cozy: { n: "Gemütlich", i: "fireplace", br: 40, kel: 2400, id: "cozy" }, tv: { n: "Fernsehen", i: "tvset", br: 15, kel: 2200, rgb: [70, 110, 255] }, night: { n: "Gute Nacht", i: "moon", br: 0, kel: 2200, id: "night" } };
  const CSS = `
.l3bar{display:flex;align-items:center;gap:10px}.l3bar input{flex:1;min-width:0;height:44px;accent-color:var(--g)}
.l3det .ring{display:block;margin:4px auto 6px;width:150px;height:150px}
.l3kel{position:relative;height:30px;margin:4px 0 10px}.l3kel .grad{position:absolute;left:0;right:0;top:9px;height:12px;border-radius:8px;background:linear-gradient(90deg,#ff9f4a,#ffe2bf,#fff6ea,#cfe8ff)}
.l3kel input{position:absolute;inset:0;width:100%;margin:0;opacity:0;cursor:pointer}.l3kel .mk{position:absolute;top:3px;width:24px;height:24px;margin-left:-12px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 6px #0008;pointer-events:none}
.l3det .lixc.on{outline:3px solid #fff;outline-offset:2px}
.l3kv{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.l3kv div{border-radius:12px;padding:8px 10px;background:color-mix(in srgb,var(--primary-text-color) 6%,transparent)}.l3kv small{display:block;color:var(--mut);font-size:.72rem}.l3kv b{font-size:1rem}
.l3lt{background:var(--card);border:1px solid color-mix(in srgb,var(--primary-text-color) 10%,transparent);border-radius:16px;overflow:hidden}
.l3lth{display:flex;align-items:center;gap:10px;padding:12px 14px;flex-wrap:wrap}.l3lth .t{flex:1;min-width:200px}.l3lth b{font-size:1rem}.l3lth small{display:block;color:var(--mut)}
.l3lg{padding:8px 14px 4px;font-size:.7rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);border-top:1px solid color-mix(in srgb,var(--primary-text-color) 9%,transparent)}
.l3lr{display:grid;grid-template-columns:18px minmax(0,1fr) auto auto auto 22px;gap:10px;align-items:center;padding:9px 14px;border-top:1px solid color-mix(in srgb,var(--primary-text-color) 7%,transparent);cursor:pointer;background:none;border-left:0;border-right:0;border-bottom:0;width:100%;text-align:left;color:var(--primary-text-color);font:inherit}
.l3lr:hover{background:color-mix(in srgb,var(--primary-text-color) 4%,transparent)}.l3lr.er{background:color-mix(in srgb,#ef4444 10%,transparent)}
.l3lr .dot{width:13px;height:13px;border-radius:50%;background:#475569}.l3lr.on .dot{background:var(--c);box-shadow:0 0 8px var(--c)}
.l3lr .nm b{display:block}.l3lr .nm small{display:block;color:var(--mut);font-size:.74rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.l3lr .nm small.e{color:#fca5a5;white-space:normal}
.l3tag{border-radius:999px;padding:2px 9px;font-size:.72rem;background:color-mix(in srgb,var(--primary-text-color) 8%,transparent);white-space:nowrap}.l3tag.ok{background:color-mix(in srgb,var(--teal) 16%,transparent);color:var(--teal)}.l3tag.w{background:color-mix(in srgb,#f59e0b 18%,transparent);color:#fbbf24}
.l3um{border:1px solid color-mix(in srgb,var(--teal) 45%,transparent);background:color-mix(in srgb,var(--teal) 8%,var(--card));border-radius:16px;padding:14px 16px;margin-bottom:12px}.l3um b{display:block;font-size:1rem;margin-bottom:4px}.l3um .gbtns{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.l3new{display:flex;align-items:center;gap:10px;flex-wrap:wrap;border-radius:12px;padding:9px 12px;margin-bottom:12px;background:color-mix(in srgb,#60a5fa 12%,transparent)}
.l3pick{display:grid;gap:2px;max-height:46vh;overflow:auto;border-radius:12px;background:color-mix(in srgb,var(--primary-text-color) 4%,transparent);padding:4px}
.l3pr2{display:grid;grid-template-columns:22px minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;cursor:pointer;border:0;background:none;color:var(--primary-text-color);font:inherit;text-align:left;width:100%}
.l3pr2.sel{background:color-mix(in srgb,var(--teal) 14%,transparent)}.l3pr2 .cb{width:18px;height:18px;border-radius:5px;border:2px solid #64748b;display:inline-flex;align-items:center;justify-content:center;font-size:12px}.l3pr2.sel .cb{background:var(--teal);border-color:var(--teal);color:#042f2e}
.l3pr2 small{display:block;color:var(--mut);font-size:.74rem}.l3pr2.dim{opacity:.5}
.l3fm label{display:block;color:var(--mut);font-size:.78rem;margin:12px 0 4px}.l3fm input,.l3fm select{width:100%;box-sizing:border-box;border-radius:10px;border:1px solid color-mix(in srgb,var(--primary-text-color) 18%,transparent);background:color-mix(in srgb,var(--primary-text-color) 4%,transparent);color:var(--primary-text-color);font:inherit;padding:9px 11px}
.l3new .btn2,.l3lth .btn2,.l3um .btn2{flex:0 0 auto;width:auto}.l3lr>.mut{line-height:1.2;align-self:center}
.l3sgc i{width:38px;height:38px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;flex:none}
.l3sgg{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr))}.l3sgc{display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;border:1px dashed color-mix(in srgb,var(--primary-text-color) 22%,transparent);background:var(--card);color:var(--primary-text-color);font:inherit;text-align:left;cursor:pointer}
.l3sgc.big{border-style:solid;padding:14px}.l3sgc span:not(.pl){flex:1;min-width:0}.l3sgc b{display:block}.l3sgc small{display:block;color:var(--mut);font-size:.78rem}.l3sgc .pl{color:var(--teal);font-size:1.2rem}
.l3chs{display:flex;flex-wrap:wrap;gap:6px}.l3ch{border:1px solid color-mix(in srgb,var(--primary-text-color) 16%,transparent);background:none;color:var(--primary-text-color);border-radius:999px;padding:6px 12px;font:inherit;font-size:.84rem;cursor:pointer}.l3ch.on{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 14%,transparent)}.l3ch small{color:var(--mut)}
.l3fm .hint{color:var(--mut);font-size:.74rem;margin-top:4px}
@media (max-width:640px){.l3new>span{flex-basis:100%}.l3lr{grid-template-columns:16px minmax(0,1fr) auto 18px}.l3lr .hm{display:none}}
.li18{display:grid;gap:14px;min-width:0;font:500 14px/1.45 var(--sw-schrift-familie,inherit)}.li18 *{box-sizing:border-box}.sheet.li18{display:flex;gap:0}.sheet.li18:not(.n2blatt){display:block}
.lika,.lihi,.li18 .l3lt{background:var(--sw-glas-glanz),var(--sw-flaeche1,var(--card));-webkit-backdrop-filter:var(--sw-glas-filter);backdrop-filter:var(--sw-glas-filter);border:1px solid var(--sw-glas-rand,var(--line));box-shadow:0 12px 28px var(--sw-glas-schatten,#0003),inset 0 1.5px 0 var(--sw-glas-kante,transparent);border-radius:20px}
.ligd{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr))}.lika{overflow:hidden;min-width:0}
.libi{all:unset;box-sizing:border-box;cursor:pointer;display:block;position:relative;width:100%;height:150px;overflow:hidden;background:#15121a}.libi i{position:absolute;inset:0;background-size:cover;background-position:center 60%}.libi:focus-visible{outline:3px solid var(--sw-akzent,var(--teal));outline-offset:-3px}
.libi .a{filter:brightness(.34) saturate(.6)}:host([hell]) .libi .a{filter:brightness(.62) saturate(.7)}.libi .b{transition:opacity .5s}.libi .t{mix-blend-mode:color;opacity:.55}.libi .s{background:linear-gradient(180deg,transparent 40%,rgba(16,12,18,.8))}
.libi .n{position:absolute;left:14px;right:84px;bottom:10px;color:#fff;text-shadow:0 1px 5px #000a}.libi .n b{display:block;font:700 17px/1.25 var(--sw-schrift-familie,inherit);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.libi .n small{font-size:12.5px;color:#f3ece4}.libi .p{position:absolute;right:14px;bottom:10px;font:700 24px/1.2 var(--sw-schrift-familie,inherit);color:#fff;text-shadow:0 1px 6px #000b;white-space:nowrap}
.lifu{padding:8px 14px 12px;display:grid;gap:4px}.lire{display:flex;align-items:center;gap:14px;min-height:44px}.lire .sw,.lila .sw{flex:none}.lino{flex:1;color:var(--sw-leise,var(--mut));font-size:13px}
input.lirg{-webkit-appearance:none;appearance:none;flex:1;min-width:0;width:100%;height:44px;margin:0;background:transparent;cursor:pointer;--b:color-mix(in srgb,var(--sw-text,#fff) 14%,transparent)}
input.lirg::-webkit-slider-runnable-track{height:12px;border-radius:12px;background:linear-gradient(90deg,color-mix(in srgb,var(--f) 45%,transparent),var(--f) var(--p),var(--b) var(--p))}input.lirg::-moz-range-track{height:12px;border-radius:12px;background:linear-gradient(90deg,color-mix(in srgb,var(--f) 45%,transparent),var(--f) var(--p),var(--b) var(--p))}
input.lirg::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-6px;border-radius:50%;background:#fff;border:0;box-shadow:0 2px 6px #0009}input.lirg::-moz-range-thumb{width:24px;height:24px;border-radius:50%;background:#fff;border:0;box-shadow:0 2px 6px #0009}
input.lirg.aus::-webkit-slider-runnable-track{background:var(--b)}input.lirg.aus::-moz-range-track{background:var(--b)}input.lirg.aus::-webkit-slider-thumb{background:#9b948f}input.lirg.aus::-moz-range-thumb{background:#9b948f}input.lirg:focus-visible{outline:2px solid var(--sw-akzent,var(--teal));outline-offset:-6px;border-radius:12px}
.ligr{position:relative;padding-left:16px;font-size:13px;color:var(--sw-leise,var(--mut));min-height:20px}.ligr::before{content:"";position:absolute;left:0;top:6px;width:8px;height:8px;border-radius:50%;background:#8d857d}.ligr b{color:var(--sw-text,inherit);font-weight:600}.ligr.auto::before{background:#2dd4bf}.ligr.hand::before{background:#60a5fa}.ligr.warn::before{background:#fb923c}.ligr.warn{color:var(--sw-text,inherit)}
.liet{display:flex;justify-content:space-between;gap:10px;margin:4px 4px -6px;font:700 10.5px var(--sw-schrift-familie,inherit);letter-spacing:.12em;text-transform:uppercase;color:var(--sw-leise,var(--mut))}
.lihi{display:flex;flex-wrap:wrap;align-items:center;gap:10px 13px;padding:12px 16px;border-color:color-mix(in srgb,#fb923c 45%,transparent)}.lihi svg{flex:none}.lihi>span{flex:1 1 130px;min-width:0}.lihi b{display:block;font-size:15px}.lihi small{color:var(--sw-leise,var(--mut))}.lihi .btn2{flex:none;width:auto;min-height:44px}
.likn{display:flex;gap:10px;flex-wrap:wrap}.likn button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:9px;min-height:46px;padding:0 15px 0 11px;border-radius:14px;color:var(--sw-text,inherit);font:600 14px var(--sw-schrift-familie,inherit);white-space:nowrap;background:var(--sw-glas-taste,var(--card));border:1px solid var(--sw-glas-rand,var(--line));box-shadow:0 4px 10px var(--sw-glas-schatten,#0002),inset 0 1px 0 var(--sw-glas-taste-kante,transparent)}.likn button:disabled{opacity:.45;cursor:default}.likn button:focus-visible,.lize:focus-visible,.lila .nm:focus-visible{outline:2px solid var(--sw-akzent,var(--teal));outline-offset:2px}.likn .neu{border-style:dashed}
.li18 h4{display:flex;justify-content:space-between;margin:20px 2px 8px;font:700 10.5px var(--sw-schrift-familie,inherit);letter-spacing:.12em;text-transform:uppercase;color:var(--sw-leise,var(--mut))}.li18 h4 span{font-weight:600;letter-spacing:0;text-transform:none;font-size:13px}
.lili{border-radius:18px;overflow:hidden;border:1px solid var(--sw-glas-rand,var(--line));background:color-mix(in srgb,var(--sw-text,#fff) 5%,transparent);flex:none}.lili>*+*{border-top:1px solid var(--sw-linie,var(--line))!important}
.lila{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 14px;align-items:center;padding:6px 14px}.lila .nm{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:10px;min-height:44px;min-width:0}.lila .nm b{flex:1;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lila .nm small{color:var(--sw-leise,var(--mut));font-size:13px;white-space:nowrap}.lila .nm i{flex:none;width:11px;height:11px;border-radius:50%;background:var(--c)}.lila .nm i.an{box-shadow:0 0 8px var(--c)}.lila .sw{grid-column:2;grid-row:1}.lila .lirg{grid-column:1/-1;grid-row:2;margin:-8px 0 0}.lila.un{opacity:.55}
.lize{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:13px;width:100%;min-height:62px;padding:9px 14px;color:var(--sw-text,inherit)}div.lize{cursor:default}.lize svg{flex:none}.lize>span{flex:1;min-width:0}.lize b{display:block;font-size:15px;font-weight:600}.lize small{color:var(--sw-leise,var(--mut));font-size:13px}.lize em{font-style:normal;font-size:20px;color:var(--sw-leise,var(--mut))}
.likn button.an{box-shadow:0 0 0 2px #fbbf24,0 0 20px #fbbf2450}.likn.rb{margin:12px 0 0}.ligr.szene::before{background:#fbbf24}
.ligd.sz{grid-template-columns:repeat(auto-fill,minmax(min(100%,210px),1fr))}.ligd.sz .libi{height:112px}.libi .sy{position:absolute;right:10px;bottom:10px}.ligd.sz .libi .n{right:48px}.lisa{border-color:#fbbf24!important;box-shadow:0 0 0 1px #fbbf24,0 0 22px #fbbf2440!important}.lisz{display:flex;align-items:center;gap:8px;min-height:48px;padding:0 6px 0 14px;font-size:13px;color:var(--sw-leise,var(--mut))}.lisz span{flex:1;min-width:0}.lisz .lnk{min-height:44px;padding:0 8px;flex:none}
.l3fm input.lirg{border:0;background:transparent;padding:0;border-radius:0}.lihi.n{border-color:var(--sw-glas-rand,var(--line))}.lisy{display:flex;flex-wrap:wrap;gap:8px}.lisy button{all:unset;box-sizing:border-box;cursor:pointer;width:48px;height:48px;border-radius:13px;display:grid;place-items:center;border:1px solid var(--sw-glas-rand,var(--line));background:color-mix(in srgb,var(--sw-text,#fff) 5%,transparent)}.lisy button.on{box-shadow:0 0 0 2px var(--sw-akzent,var(--teal))}.lisy button:focus-visible{outline:2px solid var(--sw-akzent,var(--teal));outline-offset:2px}.lila .nm .ibtn{width:36px;height:36px;min-width:0;flex:none}
@media(max-width:640px){.ligd.sz{grid-template-columns:repeat(2,minmax(0,1fr))}.ligd.sz .libi{height:104px}.ligd.sz .libi .n b{font-size:15px}.lisz{flex-wrap:wrap;gap:0;padding:9px 12px 2px}.lisz span{flex:1 1 100%}.lisz .lnk{padding:0}}
.lirl{background:var(--sw-glas-glanz),var(--sw-flaeche1,var(--card));-webkit-backdrop-filter:var(--sw-glas-filter);backdrop-filter:var(--sw-glas-filter);border:1px solid var(--sw-glas-rand,var(--line));box-shadow:0 12px 28px var(--sw-glas-schatten,#0003),inset 0 1.5px 0 var(--sw-glas-kante,transparent);border-radius:20px;overflow:hidden}.lirl>*+*{border-top:1px solid var(--sw-linie,var(--line))!important}
.lirz{display:flex;align-items:center;gap:12px;padding-right:16px}.lirz .tx{all:unset;box-sizing:border-box;flex:1;min-width:0;display:flex;gap:14px;align-items:flex-start;padding:14px 0 14px 16px;color:var(--sw-text,inherit)}.lirz button.tx{cursor:pointer}.lirz button.tx:focus-visible{outline:2px solid var(--sw-akzent,var(--teal));outline-offset:-4px;border-radius:18px}.lirz svg{flex:none;margin-top:2px}.lirz .tx>span{min-width:0}.lirz b{font-size:15px}.lirz p{margin:3px 0 4px;line-height:1.85}.lirz small{font-size:13px;color:var(--sw-leise,var(--mut))}.lirz small.g{color:var(--sw-gut,#34d399)}.lirz small.w{color:var(--sw-warnung,#fb923c)}.lirz.off .tx{opacity:.55}.lirz .sw{flex:none}
.lirz em{font-style:normal;font-weight:650;color:var(--sw-akzent,var(--teal));background:color-mix(in srgb,var(--sw-akzent,#2dd4bf) 14%,transparent);border-radius:8px;padding:2px 7px;-webkit-box-decoration-break:clone;box-decoration-break:clone}:host([hell]) .lirz em{color:var(--t-teal,#0f766e)}.lirz em.neu{color:var(--sw-warnung,#fb923c);background:color-mix(in srgb,var(--sw-warnung,#fb923c) 16%,transparent)}
.lirl .lize .btn2{flex:none;width:auto;min-height:44px}.lire8{color:var(--sw-leise,var(--mut));font-size:13.5px;padding:0 4px}.lire8 summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--sw-text,inherit)}.lire8 ol{margin:0;padding-left:22px;display:grid;gap:6px}.lire8 b{color:var(--sw-text,inherit)}
.lisa8{font:500 16.5px/2.25 var(--sw-schrift-familie,inherit);padding:10px 16px;border-radius:18px;border:1px solid var(--sw-glas-rand,var(--line));background:color-mix(in srgb,var(--sw-text,#fff) 5%,transparent)}.life{padding:0 2px 4px}.lipr{margin-top:14px;padding:11px 15px;border-radius:15px;background:color-mix(in srgb,#fbbf24 12%,transparent)}.lipr b{display:block}.lipr small{color:var(--sw-leise,var(--mut));font-size:13px}.li18 .l3ch{min-height:44px}
.ms .lili{background:var(--sw-glas-glanz),var(--sw-flaeche1,var(--card));-webkit-backdrop-filter:var(--sw-glas-filter);backdrop-filter:var(--sw-glas-filter)}
.libz button{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;display:inline-flex;align-items:center;color:var(--sw-akzent,var(--teal));font-weight:600}
.sheet.lirb>.sh{padding:0!important;position:relative!important;display:block;border:0;margin-bottom:10px}.sheet.lirb>.sh .libi{height:180px;cursor:default;border-radius:22px 0 0 0}.sheet.lirb>.sh .libi .n b{font-size:23px}.sheet.lirb>.sh .libi .p{font-size:30px}.sheet.lirb>.sh .ibtn{position:absolute;right:12px;top:12px;z-index:2;background:rgba(16,12,18,.62);color:#fff;border-radius:50%}.lirb .lire.gr input{--h:1}
@media(max-width:640px){.li18 .ligd{gap:12px}.ligd .libi{height:132px}.li18 .likn{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -4px;padding:2px 4px 6px}.likn button{flex:none}.sheet.lirb>.sh .libi{border-radius:22px 22px 0 0;height:160px}}
@media(prefers-reduced-motion:reduce){.libi .b{transition:none}}`;
  const Mixin = class {
  /* Modul 18: Licht & Lampen . Schaltet nur auf Fingertipp über Home Assistant (light.*, scene.*, script.*). */
  _liLay() {
    const l = (this._cfg && this._cfg.layout && this._cfg.layout.li) || {}, sc = l.scenes && typeof l.scenes === "object" ? l.scenes : {};
    return { scenes: { night: sc.night || "", arrive: sc.arrive || "", cozy: sc.cozy || "" }, hours: [1, 2, 4].includes(l.hours) ? l.hours : 2, hidden: Array.isArray(l.hidden) ? l.hidden.filter((x) => typeof x === "string") : [] };
  }
  _liSave(patch) { const l = this._liLay(); this._cfg.layout.li = { scenes: l.scenes, hours: l.hours, hidden: l.hidden, ...patch }; this._saveLayout(); this._render(); if (this._modal) this._renderModal(); }
  /* Daten aus dem Python-Teil (Build 2): an seit, Brennstunden, Gruppen, Etagen, Darstellung. Alle 30 s neu. */
  _liD() {
    const S = (this._liX = this._liX || { d: null, ts: 0, busy: false });
    if (this._hass && !S.busy && Date.now() - S.ts > (S.d ? 30000 : 8000)) {
      S.busy = true;
      api.call(ID, "get", { legacy: (this._cfg && this._cfg.layout && this._cfg.layout.li) || null }).then((d) => { S.d = d; S.err = ""; })
        .catch((e) => { S.err = (e && e.message) || "Keine Antwort"; })
        .finally(() => { S.busy = false; S.ts = Date.now(); if (this._mdActive && this._mdActive() === "li") { this._render(); if (this._modal && String(this._modal.type).startsWith("lix")) this._renderModal(); } });
    }
    return S.d || { on: {}, today: {}, week: [], groups: {}, prefs: {}, areas: [], floors: {}, lamps: [], mode: "", ignored: [], errs: {} };
  }
  _liNacht() { const n = this._liD().nacht || ["22:00", "06:00"]; return `${n[0]}–${n[1]}`; }
  _liPref(patch, msg) {
    const S = this._liX || {}; if (S.d) S.d.prefs = { ...(S.d.prefs || {}), ...patch };
    if (this._modal) this._renderModal();
    return api.call(ID, "set", { prefs: patch }).then((d) => { if (this._liX) { this._liX.d = d; this._liX.ts = Date.now(); } this._render(); if (this._modal) this._renderModal(); if (msg) this._toast(msg); }).catch(() => this._toast("Speichern fehlgeschlagen"));
  }
  _liPrefs() { return this._liD().prefs || {}; }
  /* Schlüssel eines Raums: sein Bereich, sonst seine ID (wie kern/raeume.py, schluessel) */
  _liAreaOf(eid) {
    const A = this._raIndex && this._raIndex(eid); if (A) return A;
    const H = this._hass, en = (H.entities || {})[eid]; if (!en) return "";
    if (en.area_id) return en.area_id;
    const dv = en.device_id && (H.devices || {})[en.device_id]; return (dv && dv.area_id) || "";
  }
  _liAreaName(a) { if (!a) return "Ohne Raum"; const n = this._raName && this._raName(a); if (n) return n; const x = (this._hass.areas || {})[a]; return (x && x.name) || a; }
  /* Alle einzelnen Lampen. Lichtgruppen (mit entity_id-Liste) werden ausgelassen, sonst zählt jede Lampe doppelt.
     „an seit“ kommt ab Build 2 aus dem Python-Teil (übersteht einen Neustart), sonst wie bisher aus last_changed. */
  _liMine() { return this._liD().mode === "mine"; }
  _liCfg() { const D = this._liD(); return Object.fromEntries((D.lamps || []).map((x) => [x.e, x])); }
  _liLamps() {
    const st = this._hass.states, now = Date.now(), D = this._liD(), ON = D.on || {}, TD = D.today || {}, mine = this._liMine(), C = this._liCfg(), ER = D.errs || {};
    const ids = mine ? (D.lamps || []).map((x) => x.e).filter((e) => st[e]) : Object.keys(st).filter((e) => e.startsWith("light.") && !Array.isArray((st[e].attributes || {}).entity_id));
    return ids.map((e) => {
      const s = st[e], a = s.attributes || {}, modes = Array.isArray(a.supported_color_modes) ? a.supported_color_modes : [], un = s.state === "unavailable" || s.state === "unknown";
      const dim = modes.some((m) => m !== "onoff"), ct = modes.includes("color_temp"), col = modes.some((m) => ["hs", "xy", "rgb", "rgbw", "rgbww"].includes(m));
      const on = s.state === "on", t = ON[e] ? ON[e] * 1000 : new Date(s.last_changed).getTime();
      let area = this._liAreaOf(e); const c = C[e];
      if (mine && c && c.room) area = c.room;   /* Meine Lampen: Raum von dir hat Vorrang */
      return { cfg: c || null, err: ER[e] || null, grp: Array.isArray(a.entity_id), haName: a.friendly_name || e, id: e, name: (c && c.n) || a.friendly_name || e, on, un, dim, ct, col, br: a.brightness != null ? Math.round(Number(a.brightness) / 2.55) : (on ? 100 : 0), kel: a.color_temp_kelvin || null, kmin: a.min_color_temp_kelvin || 2000, kmax: a.max_color_temp_kelvin || 6500, since: isFinite(t) ? Math.max(0, now - t) : 0, area, rgb: lampRgb(a), mode: a.color_mode || "", today: TD[e] || 0 };
    });
  }
  _liRooms() {
    const L = this._liLay(), by = {}, AR = this._hass.areas || {};
    this._liLamps().forEach((x) => { const k = x.area || "_"; (by[k] = by[k] || { k, name: this._liAreaName(x.area), lamps: [], floor: ((this._raZu && this._raZu(x.area)) || {}).etage || (AR[x.area] && AR[x.area].floor_id) || "" }).lamps.push(x); });
    const all = Object.values(by).sort((a, b) => (a.k === "_") - (b.k === "_") || a.name.localeCompare(b.name, "de"));
    all.forEach((r) => {
      r.lamps.sort((a, b) => a.name.localeCompare(b.name, "de")); r.on = r.lamps.filter((x) => x.on); r.dim = r.lamps.filter((x) => x.dim && !x.un); r.hid = L.hidden.includes(r.k);
      r.mix = mix(r.on); r.col = hex(r.mix || WARM); const bp = r.on.map((x) => (x.dim ? x.br : 100)); r.pct = bp.length ? Math.round(bp.reduce((a, v) => a + v, 0) / bp.length) : 0;
    });
    return all;
  }
  /* Ist im Raum ein Bewegungs-, Anwesenheits- oder Belegungssensor aktiv? Dann kein „Licht lange an“-Hinweis. */
  _liBusy(area) {
    if (!area) return false; const st = this._hass.states;
    return Object.keys(st).some((e) => e.startsWith("binary_sensor.") && ["motion", "occupancy", "presence"].includes((st[e].attributes || {}).device_class) && st[e].state === "on" && this._liAreaOf(e) === area);
  }
  _liDur(ms) { const m = Math.round(ms / 60000); return m < 60 ? `${m} Min.` : `${num(Math.floor(m / 60), 0)} Std.${m % 60 >= 10 ? " " + (m % 60) + " Min." : ""}`; }
  _liLong() { const lim = this._liLay().hours * 36e5, D = this._liD(), RI = D.rinfo || {}, ohne = new Set([...(D.lamps || []).filter((x) => x.alloff === false).map((x) => x.e), ...(D.rules || []).filter((x) => x.on && x.t === "sun").flatMap((x) => (RI[x.id] || {}).mine || [])]);   /* wie _lang im Python-Teil: Abendlicht und „immer an“ zählen nicht */
    return this._liRooms().filter((r) => !r.hid).map((r) => ({ r, l: r.on.filter((x) => x.since >= lim && !ohne.has(x.id)) })).filter((x) => x.l.length && !this._liBusy(x.r.k === "_" ? "" : x.r.k)).map((x) => ({ r: x.r, ms: Math.max(...x.l.map((y) => y.since)), l: x.l })).sort((a, b) => b.ms - a.ms); }
  /* Schalten über call_service per WebSocket: Home Assistant zeigt dann keine eigene Fehlermeldung, wir zeigen eine verständliche mit dem Lampennamen */
  _liCall(dom, svc, data) {
    return this._hass.callWS({ type: "call_service", domain: dom, service: svc, service_data: data }).catch((e) => {
      const ids = [].concat((data && data.entity_id) || []), nm = ids.length === 1 ? this._wzName(ids[0]) : ids.length ? `${ids.length} Lampen` : "Das";
      const why = String((e && (e.message || e.code)) || "").replace(/\s+/g, " ").slice(0, 140);
      this._toast(`${nm}: ${svc === "turn_off" ? "Ausschalten" : "Einschalten"} hat nicht geklappt – die Integration meldet: ${why || "keine Antwort"}`);
    });
  }
  /* Mehrere Lampen schalten: über den Python-Teil, der eine genau passende Lichtgruppe nimmt (gleichzeitig, weniger Funkverkehr).
     Antwortet er nicht (z. B. Modul noch nicht neu gestartet), direkt über Home Assistant. */
  _liSwitch(ids, on, extra) {
    if (!ids.length) return Promise.resolve();
    return api.call(ID, "act", { a: "switch", ids, on, ...(extra || {}) }).catch((e) => {
      const m = String((e && e.message) || "");
      if (m.includes("Integration meldet")) { this._toast(`${ids.length === 1 ? this._wzName(ids[0]) : ids.length + " Lampen"}: ${on ? "Einschalten" : "Ausschalten"} hat nicht geklappt – ${m.slice(0, 160)}`); return; }
      return this._liCall("light", on ? "turn_on" : "turn_off", { entity_id: ids, ...(on && extra && extra.brightness_pct ? { brightness_pct: extra.brightness_pct } : {}) });   /* Modul antwortet nicht: direkt */
    });
  }
  _liSwatches(x) {
    const out = [];
    if (x.ct) [[2700, "Warmweiß"], [4000, "Neutralweiß"], [6000, "Kaltweiß"]].forEach(([k, t]) => { const kk = Math.min(x.kmax, Math.max(x.kmin, k)); out.push({ t, bg: k < 3500 ? "#ffb36b" : k < 5000 ? "#fff3e0" : "#cfe8ff", d: `data-kel="${kk}"`, on: x.on && x.mode === "color_temp" && x.kel && Math.abs(x.kel - kk) < 200 }); });
    if (x.col) [[[167, 139, 250], "Violett"], [[244, 114, 182], "Rosa"], [[96, 165, 250], "Blau"], [[52, 211, 153], "Grün"], [[251, 191, 36], "Gelb"], [[248, 113, 113], "Rot"]].forEach(([c, t]) => out.push({ t, bg: `rgb(${c.join(",")})`, d: `data-rgb="${c.join(",")}"`, on: x.on && x.mode !== "color_temp" && near(x.rgb, c) }));
    return out;
  }
  _liNight() { const s = this._hass.states["sun.sun"]; if (s) return s.state === "below_horizon"; const h = new Date().getHours(); return h < 7 || h >= 18; }
  /* ================= Seite (Schritt 2): Räume mit 3D-Raumbild und Automatik =================
     Jede Raumkarte zeigt das Bild aus der Raumliste (Modul 0). Das helle Bild liegt über dem dunklen und wird mit der Helligkeit sichtbar.
     Das Bild öffnet das Raum-Blatt, Regler und Schalter wirken direkt. Einstellungen: _lixSetModal, der eine Ort dafür. */
  _liTabJetzt() { return ["auto", "szenen"].includes(this._liTab) ? this._liTab : "raeume"; }
  _liBild(r) {
    const R = this._raZu && this._raZu(r.k), ph = ((this._cfg && this._cfg.layout) || {}).photos || {}, foto = (R && R.heizung && ph[R.heizung]) || ph[r.k];
    if (foto) return { foto };
    const n = r.name.toLowerCase(), b = (R && BILDER.includes(R.bild) && R.bild) || (BILD_WORT.find(([, w]) => w.test(n)) || ["raum"])[0];
    return { aus: `/fenster_heizung_static/img/raum/${b}.webp?v=1`, an: `/fenster_heizung_static/img/raum/${b}-an.webp?v=1` };
  }
  _liFarbig(r) { return r.on.some((x) => ["hs", "xy", "rgb", "rgbw", "rgbww"].includes(x.mode)); }
  _liPic(r) {
    const B = this._liBild(r), an = r.on.length > 0, u = (x) => `background-image:url('${esc(x)}')`, h = an ? (B.foto ? 0.25 : 0.4) + r.pct * (B.foto ? 0.0075 : 0.006) : 0;
    return `<i class="a" style="${u(B.foto || B.aus)}"></i><i class="b" style="${u(B.foto || B.an)};opacity:${h.toFixed(2)}"></i>${an && this._liFarbig(r) ? `<i class="t" style="background:${r.col}"></i>` : ""}<i class="s"></i>`;
  }
  /* Uhrzeit, seit wann etwas so ist; älter als heute mit Tag */
  _liSeit(ms) {
    const d = new Date(ms), h = new Date(), t = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); if (isNaN(d)) return "";
    if (d.toDateString() === h.toDateString()) return t; h.setDate(h.getDate() - 1);
    return d.toDateString() === h.toDateString() ? `gestern ${t}` : d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
  }
  /* Eine Zeile je Raum: warum das Licht so ist. art = warn | auto | hand | aus */
  _liGrund(r, lang) {
    const D = this._liD(), RI = D.rinfo || {}, ids = new Set(r.lamps.map((x) => x.id)), an = new Set(r.on.map((x) => x.id)), K = { motion: "Bewegung", sun: "Abends", alarm: "Alarm", away: "Alle weg" };
    if (r.lamps.every((x) => x.un)) return ["warn", "nicht erreichbar"];
    if (lang) return ["warn", `brennt seit ${this._liDur(lang)}`];
    const R = (D.rules || []).filter((x) => x.on);
    if (r.on.length) {
      const g = R.find((x) => ((RI[x.id] || {}).mine || []).some((e) => an.has(e))), s = this._liSeit(Date.now() - Math.max(...r.on.map((x) => x.since)));
      if (g) return ["auto", `<b>${esc(g.n || K[g.t])}</b> · seit ${s}`];
      const z = this._liSz().filter((q) => q.s.some((y) => an.has(y.e)) && this._liSzAn(q)).sort((a, b) => (b.room === r.k) - (a.room === r.k))[0];
      if (z) return ["szene", `<b>${esc(z.n)}</b> · seit ${s}`];
      const h = r.on.map((x) => (D.halt || {})[x.id]).find((x) => x && x.an); return ["hand", h && h.w === "ha" ? `<b>Automation</b> · seit ${s}` : h && h.w === "hand" ? `von Hand · seit ${s}` : `an seit ${s}`];
    }
    if (R.some((x) => ((RI[x.id] || {}).hand || []).some((e) => ids.has(e)))) return ["hand", "von Hand aus, bis der Raum leer ist"];
    const z = r.lamps.filter((x) => !x.un).map((x) => new Date((this._hass.states[x.id] || {}).last_changed).getTime()).filter(isFinite);
    return ["aus", z.length ? `aus seit ${this._liSeit(Math.max(...z))}` : "aus"];
  }
  _liUnter(r) {
    const n = r.on.length, ct = r.on.filter((x) => x.mode === "color_temp" && x.kel);
    return !n ? "alles aus" : `${n} von ${r.lamps.length} an${this._liFarbig(r) ? " · Farbe" : ct.length === n ? ` · ${num(Math.round(ct.reduce((a, x) => a + x.kel, 0) / n / 100) * 100, 0)} K` : ""}`;
  }
  _liRegler(f, k, v, an, name, col) { return `<input type="range" class="lirg${an ? "" : " aus"}" min="1" max="100" value="${an ? v : 1}" style="--p:${an ? v : 0}%;--f:${col || "#ffc37d"}" data-f="${f}" data-k="${esc(k)}" aria-label="Helligkeit ${esc(name)}">`; }
  _liRaumRegler(r) {
    const bp = r.dim.filter((x) => x.on), v = bp.length ? Math.round(bp.reduce((a, x) => a + x.br, 0) / bp.length) : 0;
    return r.dim.length ? this._liRegler("lixbr", r.k, v, bp.length > 0, r.name, r.on.length ? r.col : "") : `<span class="lino">nur an und aus</span>`;
  }
  _liSw(a, k, an, name, zu) { return `<button class="sw ${an ? "on" : ""}" data-act="${a}" data-k="${esc(k)}" role="switch" aria-checked="${an}" aria-label="${esc(name)}" ${zu ? "disabled" : ""}></button>`; }
  _liKarte(r, langK) {
    const n = r.on.length, [art, txt] = this._liGrund(r, langK[r.k]), tot = r.lamps.every((x) => x.un);
    return `<div class="lika ${n ? "an" : ""}"><button class="libi" data-act="lixraum" data-k="${esc(r.k)}" aria-label="${esc(r.name)} öffnen: ${esc(this._liUnter(r))}">${this._liPic(r)}<span class="n"><b>${esc(r.name)}</b><small>${this._liUnter(r)}</small></span>${n ? `<span class="p">${r.pct} %</span>` : ""}</button>
      <div class="lifu"><div class="lire">${this._liRaumRegler(r)}${this._liSw("lixroom", r.k, n > 0, `${r.name}: Licht`, tot)}</div><div class="ligr ${art}">${txt}</div></div></div>`;
  }
  /* Räume nach Etagen aus der gemeinsamen Raumliste; eine einzige Etage braucht keine Überschrift */
  _liEtagen(shown) {
    const D = this._raStand && this._raStand(), E = (D && D.etagen) || [], F = this._liD().floors || {}, by = new Map();
    shown.forEach((r) => { const k = r.floor || ""; if (!by.has(k)) by.set(k, []); by.get(k).push(r); });
    const o = (k) => { const i = E.findIndex((x) => x.id === k); return k === "" ? 999 : i < 0 ? 500 : i; };
    return [...by].sort((a, b) => o(a[0]) - o(b[0])).map(([k, L]) => ({ t: (this._raEtage && this._raEtage(k)) || F[k] || "Weitere Räume", L }));
  }
  _liHinweise(long) {
    const adm = this._admin(), nw = adm ? this._liNewLamps() : [], z = (sym, b, s, k) => `<div class="lihi">${this._gx(sym, 32) || ""}<span><b>${b}</b><small>${s}</small></span>${k}</div>`;
    return long.slice(0, 2).map((x) => z("lamp", x.r.k === "_" ? "Licht ohne Raum brennt noch" : `${esc(x.r.name)}: Licht brennt noch`, `Seit ${this._liDur(x.ms)} an: ${esc(x.l.map((y) => y.name).join(", "))}`, `<button class="btn2 pri" data-act="lixroomoff" data-k="${esc(x.r.k)}">Ausschalten</button>`)).join("")
      + (nw.length ? z("lamp", nw.length === 1 ? "Neue Lampe gefunden" : `${nw.length} neue Lampen gefunden`, esc(nw.slice(0, 3).map((e) => this._wzName(e)).join(", ")) + (nw.length > 3 ? " …" : ""), `<button class="btn2" data-act="lixign">Nein danke</button><button class="btn2 pri" data-act="lixadd" data-k="new">Aufnehmen</button>`) : "");
  }
  _liKnoepfe(on) {
    const Z = this._liSz().filter((z) => z.kn), B = this._liD().szlast || {}, zur = B.back && Date.now() / 1000 - B.t < 1800;
    return `<div class="likn">${zur ? `<button data-act="lixsback"><b aria-hidden="true">↩</b><span>Zurück</span></button>` : ""}${Z.map((z) => `<button class="${this._liSzAn(z) ? "an" : ""}" data-act="lixscn" data-k="${esc(z.id)}">${this._gx(z.i, 26) || ""}<span>${esc(z.n)}</span></button>`).join("")}<button data-act="lixalloff" ${on.length ? "" : "disabled"}>${this._gx("lamp", 26) || ""}<span>Alles aus</span></button>${!Z.length && this._admin() ? `<button class="neu" data-act="lixtab" data-k="szenen">${ic("plus", 18)}<span>Szene anlegen</span></button>` : ""}</div>`;
  }
  _liInhalt() {
    const rooms = this._liRooms(), shown = rooms.filter((r) => !r.hid), on = rooms.flatMap((r) => r.on), adm = this._admin(), head = `<style>${CSS}</style>`, leer = (t, s, k = "") => `${head}<div class="card empty">${ic("lamp", 36)}<div style="margin:10px 0 4px;font-weight:700;color:var(--primary-text-color)">${t}</div>${s}${k ? `<div style="margin-top:12px">${k}</div>` : ""}</div>`;
    if (this._liTabJetzt() === "auto") return `${head}<div class="li18">${this._liRulesTab()}</div>`;
    if (!rooms.length && this._liMine()) return leer("Noch keine Lampen hinzugefügt", "Nimm die Lampen auf, die Modul 18 kennen soll.", adm ? `<button class="btn2 pri" data-act="lixadd">${ic("plus", 16)} Lampe hinzufügen</button>` : "");
    if (!rooms.length) return leer("Keine Lampen gefunden", "Lampen richtest du in Home Assistant unter Geräte und Dienste ein. Danach erscheinen sie hier.");
    if (this._liTabJetzt() === "szenen") return `${head}<div class="li18">${this._liSzenen()}</div>`;
    const long = this._liLong(), langK = Object.fromEntries(long.map((x) => [x.r.k, x.ms])), E = this._liEtagen(shown);
    return `${head}<div class="li18">${this._liHinweise(long)}${this._liKnoepfe(on)}${E.map((e) => `${E.length > 1 ? `<div class="liet"><span>${esc(e.t)}</span><span>${e.L.filter((r) => r.on.length).length} von ${e.L.length} ${e.L.length === 1 ? "Raum" : "Räumen"} an</span></div>` : ""}<div class="ligd">${e.L.map((r) => this._liKarte(r, langK)).join("")}</div>`).join("") || `<div class="card empty">Alle Räume sind ausgeblendet. Einblenden kannst du sie in den Einstellungen unter „Räume“.</div>`}</div>`;
  }
  /* Ohne Schablone (Tablet-Ersatzansicht, Bearbeiten) steht der Umschalter über dem Inhalt */
  _liPage() {
    const t = this._liTabJetzt();
    return `<div class="seg" style="margin-bottom:12px">${[["raeume", "Räume"], ["szenen", "Szenen"], ["auto", "Automatik"]].map(([k, l]) => `<button class="${t === k ? "sel" : ""}" data-act="lixtab" data-k="${k}" aria-pressed="${t === k}">${l}</button>`).join("")}</div>${this._liInhalt()}`;
  }
  /* Ein offenes Raum- oder Lampen-Blatt zieht nach, wenn sich das Licht ändert, aber nicht unter dem Finger */
  _liBlattNach() {
    const m = this._modal; if (!m || !["lixraum", "lixdet"].includes(m.type)) { this._liBlSig = ""; return; }
    const r = m.type === "lixraum" ? this._liRooms().find((x) => x.k === m.k) : null, L = r ? r.lamps : this._liLamps().filter((x) => x.id === m.id), sig = `${m.type}|${L.map((x) => [x.id, x.on, x.un, x.br, x.kel, x.rgb].join()).join(";")}`;
    if (this._liBlSig && this._liBlSig !== sig) setTimeout(() => { if (this._modal !== m) return; if (this._n2Hand && this._n2Hand()) { this._liBlSig = "x"; setTimeout(() => this._liBlattNach(), 900); return; } this._renderModal(); }, 0);
    this._liBlSig = sig;
  }

  /* ================= Szenen (Schritt 3) =================
     Eine Szene hält je Lampe fest, wie sie sein soll ({e, an, br, kel, rgb}), oder verweist auf eine Szene oder ein Skript aus Home Assistant (ha).
     Gestartet wird im Python-Teil (act „szene“), auch von Tags, Schnellaktionen und Tablet. Ändern: Entwurf in m.draft, gespeichert wird die Liste. */
  _liSz() { return this._liD().szenen || []; }
  _liSzStart(id) {
    return api.call(ID, "act", { a: "szene", id }).then((d) => { this._liNimm(d); this._render(); this._liSzToast(d.msg || "Läuft", (d.szlast || {}).back); setTimeout(() => this._render(), 1500); }).catch((e) => this._toast(String((e && e.message) || "Das hat nicht geklappt").slice(0, 180)));
  }
  _liNimm(d) { if (this._liX) { this._liX.d = d; this._liX.ts = Date.now(); } }
  _liSzToast(t, back) {
    const b = this.shadowRoot.getElementById("toast"); if (!back || !b) { this._toast(t); return; }
    b.innerHTML = `<div class="toast ehundo"><span>${esc(t)}</span><button data-act="lixsback">Zurück</button></div>`; clearTimeout(this._tt); this._tt = setTimeout(() => (b.innerHTML = ""), 7000);
  }
  /* Läuft die Szene gerade? Jede erreichbare Lampe passt, und mindestens eine ist an. Kleine Abweichungen zählen nicht, viele Lampen runden. */
  _liSzAn(z, L) {
    if (z.ha) return false; const by = this._liById || Object.fromEntries((L || this._liLamps()).map((x) => [x.id, x])); let an = 0;
    for (const s of z.s) {
      const x = by[s.e]; if (!x || x.un) continue; if (x.on !== !!s.an) return false; if (!s.an) continue; an++;
      if (s.br && x.dim && Math.abs(x.br - s.br) > 3) return false;
      if (s.kel && x.ct && !(x.mode === "color_temp" && Math.abs((x.kel || 0) - Math.min(x.kmax, Math.max(x.kmin, s.kel))) <= 150)) return false;
      if (s.rgb && x.col && (x.mode === "color_temp" || !near(x.rgb, s.rgb))) return false;
    }
    return an > 0;
  }
  _liSzText(z) {
    if (z.ha) return `${z.ha.startsWith("script.") ? "Skript" : "Szene"} aus Home Assistant`;
    const an = z.s.filter((x) => x.an), br = an.filter((x) => x.br), k = an.filter((x) => x.kel && !x.rgb); if (!an.length) return z.s.length === 1 ? "1 Lampe aus" : `${z.s.length} Lampen aus`;
    return [`${an.length} ${an.length === 1 ? "Lampe" : "Lampen"}`, br.length ? `${Math.round(br.reduce((a, x) => a + x.br, 0) / br.length)} %` : "", an.some((x) => x.rgb) ? "farbig" : k.length ? `${num(Math.round(k.reduce((a, x) => a + x.kel, 0) / k.length / 100) * 100, 0)} K` : ""].filter(Boolean).join(", ");
  }
  /* Bild der Szene: der Raum, so hell und so farbig, wie er dann ist. Fürs ganze Haus der Raum mit dem meisten Licht */
  _liSzBild(z, rooms) {
    const by = Object.fromEntries(z.s.map((x) => [x.e, x])), V = rooms.map((r) => ({ r, L: r.lamps.map((x) => [x, by[x.id]]).filter((y) => y[1] && y[1].an) })), v = (z.room && V.find((x) => x.r.k === z.room)) || V.slice().sort((a, b) => b.L.length - a.L.length)[0];
    if (!v) return `<i class="a" style="background-image:url('/fenster_heizung_static/img/raum/wohnen.webp?v=1')"></i><i class="s"></i>`;
    const on = z.ha && z.i === "moon" ? [] : z.ha ? [{ mode: "", rgb: WARM }] : v.L.map(([x, s]) => ({ ...x, on: true, br: s.br || 100, mode: s.rgb ? "rgb" : "", rgb: s.rgb || WARM })), c = mix(on.filter((x) => x.mode === "rgb").map((x) => ({ rgb: x.rgb, br: x.br })));
    return this._liPic({ ...v.r, on, col: hex(c || WARM), pct: z.ha ? 55 : on.length ? Math.round(on.reduce((a, x) => a + x.br, 0) / on.length) : 0 });
  }
  _liSzKarte(z, rooms) {
    const an = this._liSzAn(z), adm = this._admin(), fehlt = z.ha && !this._hass.states[z.ha];
    return `<div class="lika ${an ? "an lisa" : ""}"><button class="libi" data-act="lixscn" data-k="${esc(z.id)}" aria-label="${esc(z.n)} starten">${this._liSzBild(z, rooms)}<span class="n"><b>${esc(z.n)}</b><small>${an ? "läuft gerade" : fehlt ? "gibt es nicht mehr" : "Antippen startet"}</small></span><span class="sy">${this._gx(z.i, 30) || ""}</span></button><div class="lisz"><span>${esc(this._liSzText(z))}</span>${adm ? `<button class="lnk" data-act="lixsedit" data-k="${esc(z.id)}" aria-label="${esc(z.n)} bearbeiten">Bearbeiten</button>` : ""}</div></div>`;
  }
  /* Vorlagen, angepasst an das, was die Lampen können. Wer nicht dimmen kann, bleibt bei gedimmtem Licht aus. Lampen mit „immer an“ lässt das Haus in Ruhe. */
  _liVorlage(k, room) {
    const V = VORL[k], alle = this._liLamps().filter((x) => !x.grp && (room ? (x.area || "_") === room : !(x.cfg && x.cfg.alloff === false))), dimmt = alle.some((x) => x.dim);
    const s = alle.map((x) => V.br === 0 || (V.br < 100 && !x.dim && dimmt) ? { e: x.id, an: false } : { e: x.id, an: true, ...(x.dim ? { br: V.br } : {}), ...(V.rgb && x.col ? { rgb: V.rgb } : x.ct ? { kel: Math.min(x.kmax, Math.max(x.kmin, V.kel)) } : {}) });
    return this._liSzNeu(V.n, V.i, room, s, V.id);
  }
  _liJetzt(room) {
    const s = this._liLamps().filter((x) => !x.grp && !x.un && (!room || (x.area || "_") === room)).map((x) => !x.on ? { e: x.id, an: false } : { e: x.id, an: true, ...(x.dim ? { br: Math.max(1, x.br) } : {}), ...(x.mode === "color_temp" && x.kel ? { kel: x.kel } : ["hs", "xy", "rgb", "rgbw", "rgbww"].includes(x.mode) ? { rgb: x.rgb } : {}) });
    return this._liSzNeu("", "palette", room, s);
  }
  /* „Gute Nacht“ und „Gemütlich“ bekommen die Kennung der alten Knöpfe, wenn sie frei ist: Vorhandene Tags starten dann diese Szene */
  _liSzNeu(n, i, room, s, id) { return { id: id && !this._liSz().some((x) => x.id === id) ? id : "s" + Date.now().toString(36).slice(-7) + Math.random().toString(36).slice(2, 4), n, i, room: room || "", ha: "", s, fade: 2, kn: !room }; }
  _liSzenen() {
    const rooms = this._liRooms(), Z = this._liSz(), adm = this._admin(), by = (k) => Z.filter((z) => (z.room || "") === k), da = new Set(rooms.map((r) => r.k));
    const grp = [["", "Ganzes Haus", Z.filter((z) => !z.room || !da.has(z.room))], ...rooms.map((r) => [r.k, r.name, by(r.k)])].filter((g) => g[2].length);
    return `${grp.map(([, t, L]) => `<div class="liet"><span>${esc(t)}</span></div><div class="ligd sz">${L.map((z) => this._liSzKarte(z, rooms)).join("")}</div>`).join("") || `<div class="card empty">${this._gx("palette", 44) || ""}<div style="margin:10px 0 4px;font-weight:700;color:var(--primary-text-color)">Noch keine Szenen</div>${adm ? "Stelle das Licht ein, wie es dir gefällt, und speichere es. Oder nimm eine Vorlage." : "Ein Administrator kann Szenen anlegen."}</div>`}
      ${adm ? `<div class="lihi n">${this._gx("palette", 32) || ""}<span><b>So wie jetzt speichern</b><small>Hält fest, welche Lampen an sind, wie hell und in welcher Farbe</small></span><button class="btn2 pri" data-act="lixsneu" data-k="jetzt">Speichern</button></div>
      <div class="liet"><span>Vorlagen</span></div><div class="likn">${Object.entries(VORL).map(([k, v]) => `<button data-act="lixsneu" data-k="${k}">${this._gx(v.i, 26) || ""}<span>${v.n}</span></button>`).join("")}<button data-act="lixsneu" data-k="ha">${ic("link", 20)}<span>Aus Home Assistant</span></button></div>` : ""}`;
  }
  _lixSzModal(m) {
    const d = m.draft, rooms = this._liRooms(), neu = !this._liSz().some((x) => x.id === d.id), by = Object.fromEntries(this._liLamps().map((x) => [x.id, x])), st = this._hass.states;
    const wahl = (act, cur, O) => `<div class="l3chs">${O.map(([v, t]) => `<button class="l3ch ${String(cur) === String(v) ? "on" : ""}" data-act="${act}" data-k="${v}" aria-pressed="${String(cur) === String(v)}">${t}</button>`).join("")}</div>`;
    const ro = m.art === "fest" ? "" : `<label>Gilt für</label><select data-f="lixszr"><option value="">Ganzes Haus</option>${rooms.map((r) => `<option value="${esc(r.k)}" ${d.room === r.k ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select>`;
    const lampe = (s) => { const x = by[s.e], n = x ? x.name : this._wzName(s.e), c = s.rgb ? hex(s.rgb) : hex(kel(s.kel || 2700)); return `<div class="lila"><div class="nm"><i style="--c:${s.an ? c : "var(--sw-linie2)"}" class="${s.an ? "an" : ""}"></i><b>${esc(n)}</b><small>${!x ? "fehlt" : s.an ? (s.br ? `${s.br} %` : "an") : "aus"}</small><button class="ibtn" data-act="lixszw" data-k="${esc(s.e)}" aria-label="${esc(n)} aus der Szene nehmen">${ic("close", 16)}</button></div>${s.an && s.br ? this._liRegler("lixszb", s.e, s.br, true, n, c) : ""}${this._liSw("lixsza", s.e, !!s.an, `${n}: an in dieser Szene`)}</div>`; };
    return `<style>${CSS}</style><div class="ov" data-act="close"></div><div class="sheet wide li18 l3fm" role="dialog" aria-modal="true"><div class="sh"><div><b>${neu ? "Neue Szene" : "Szene bearbeiten"}</b><span>${d.ha || m.ha ? "Aus Home Assistant" : esc(this._liSzText(d))}</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <label>Name</label><input data-f="lixszn" value="${esc(d.n)}" placeholder="Zum Beispiel Filmabend" maxlength="40" autocomplete="off">
      <label>Symbol</label><div class="lisy">${SZSYM.map((s) => `<button class="${d.i === s ? "on" : ""}" data-act="lixszi" data-k="${s}" aria-pressed="${d.i === s}" aria-label="Symbol ${s}">${this._gx(s, 30) || ""}</button>`).join("")}</div>
      ${ro}${d.ha || m.ha ? `<label>Szene oder Skript</label>${this._wzSel(Object.keys(st).filter((e) => /^(scene|script)\./.test(e)), d.ha, "lixszh", "", "Bitte wählen", /schlaf|nacht|ankomm|home|gem(ü|u)t|cozy|relax|abend|licht/i)}` : `
      <label>Lampen</label><div class="lili">${d.s.map(lampe).join("") || `<div class="lize"><span><small>Keine Lampe in dieser Szene.</small></span></div>`}</div>
      <button class="btn2" style="margin-top:10px" data-act="lixszj">Licht von jetzt übernehmen</button>
      <label>Übergang</label>${wahl("lixszf", d.fade, [[0, "sofort"], [2, "2 Sek."], [5, "5 Sek."], [30, "30 Sek."], [300, "5 Min."]])}<div class="hint">Blendet weich über, wenn die Lampe das kann.</div>`}
      <div class="vrow" style="margin-top:12px"><span>Knopf auf der Seite „Räume“<small class="mut" style="display:block">Steht oben, neben „Alles aus“</small></span>${this._liSw("lixszk", "", !!d.kn, "Knopf auf der Seite Räume")}</div>
      <div class="foot2" style="margin-top:14px">${neu ? `<button class="btn2" data-act="close">Abbrechen</button>` : `<button class="btn2" data-act="lixszd" data-k="${esc(d.id)}">Löschen</button>`}<button class="btn2 pri" data-act="lixszs">${neu ? "Anlegen" : "Speichern"}</button></div></div>`;
  }
  _liSaveSz(szenen, msg) {
    const S = this._liX || {}; if (S.d) S.d = { ...S.d, szenen }; this._render();
    return api.call(ID, "set", { szenen }).then((d) => { this._liNimm(d); this._render(); if (msg) this._toast(msg); if (this._tgxLoad) this._tgxLoad(true); }).catch(() => { this._toast("Speichern fehlgeschlagen"); this._liRefresh(); });
  }
  /* Aktionen rund um Szenen; true = erledigt */
  _lixSzAct(a, k) {
    const m = this._modal, d = m && m.type === "lixszene" ? m.draft : null, Z = this._liSz(), up = () => { this._renderModal(); return true; };
    if (a === "lixscn") { this._liSzStart(k); return true; }
    if (a === "lixsback") { api.call(ID, "act", { a: "szene_back" }).then((x) => { this._liNimm(x); this._render(); this._toast(x.msg); }).catch((e) => this._toast(String((e && e.message) || "Das hat nicht geklappt").slice(0, 160))); return true; }
    if (!/^lixs(edit|neu|z)/.test(a) || !this._admin()) return false;
    if (a === "lixsedit") { const z = Z.find((x) => x.id === k); if (z) { this._modal = { type: "lixszene", draft: JSON.parse(JSON.stringify(z)) }; this._renderModal(); } return true; }
    if (a === "lixsneu") {
      const [v, room] = k.split("|"), nur = this._liRooms().length === 1 ? this._liRooms()[0].k : "";
      this._modal = { type: "lixszene", vorlage: v, ha: v === "ha", draft: v === "ha" ? { ...this._liSzNeu("", "palette", "", []), kn: true } : v === "jetzt" ? this._liJetzt(room || nur) : this._liVorlage(v, room || "") }; this._renderModal(); return true;
    }
    if (!d) return false;
    if (a === "lixszi") { d.i = k; return up(); }
    if (a === "lixszk") { d.kn = !d.kn; return up(); }
    if (a === "lixszf") { d.fade = Number(k) || 0; return up(); }
    if (a === "lixszw") { d.s = d.s.filter((x) => x.e !== k); return up(); }
    if (a === "lixsza") { const x = d.s.find((y) => y.e === k), L = this._liLamps().find((y) => y.id === k); if (x) { x.an = !x.an; if (x.an && !x.br && L && L.dim) x.br = 60; } return up(); }
    if (a === "lixszj") { d.s = this._liJetzt(d.room).s; return up(); }
    if (a === "lixszd") { this._modal = null; this._renderModal(); this._liSaveSz(Z.filter((x) => x.id !== k), `${d.n} gelöscht`); return true; }
    if (a === "lixszs") {
      d.n = String(d.n || "").trim(); const err = !d.n ? "Bitte einen Namen eingeben" : m.ha && !d.ha ? "Bitte eine Szene oder ein Skript wählen" : !m.ha && !d.ha && !d.s.length ? "Bitte mindestens eine Lampe aufnehmen" : Z.some((x) => x.id !== d.id && x.room === d.room && x.n.toLowerCase() === d.n.toLowerCase()) ? `„${d.n}“ gibt es hier schon` : ""; if (err) { this._toast(err); return true; }
      const i = Z.findIndex((x) => x.id === d.id); this._modal = null; this._renderModal(); this._liSaveSz(i < 0 ? [...Z, d] : Z.map((x) => (x.id === d.id ? d : x)), i < 0 ? `${d.n} angelegt` : "Gespeichert"); return true;
    }
    return false;
  }
  _lixSzFeld(f, k, v) {
    const m = this._modal, d = m && m.type === "lixszene" && m.draft; if (!d) return false;
    if (f === "lixszn") { d.n = String(v).slice(0, 40); return true; }
    if (f === "lixszh") { d.ha = v; if (!d.n && v) d.n = this._wzName(v).slice(0, 40); this._renderModal(); return true; }
    if (f === "lixszb") { const x = d.s.find((y) => y.e === k); if (x) x.br = Math.max(1, Math.min(100, Math.round(Number(v)))); this._renderModal(); return true; }
    if (f === "lixszr") {   /* anderer Raum: andere Lampen */
      const neu = !this._liSz().some((x) => x.id === d.id); d.room = v; if (!d.ha && !m.ha) { const q = m.vorlage && m.vorlage !== "jetzt" ? this._liVorlage(m.vorlage, v) : this._liJetzt(v); d.s = q.s; if (neu) d.kn = q.kn; } this._renderModal(); return true;
    }
    return false;
  }

  /* ================= Raum-Blatt ================= */
  _lixRaumModal(m) {
    const r = this._liRooms().find((x) => x.k === m.k), adm = this._admin(); if (!r) return `<div class="ov" data-act="close"></div><div class="sheet"><div class="sh"><div><b>Raum nicht gefunden</b></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div></div>`;
    const lang = this._liLong().find((x) => x.r.k === r.k), [art, txt] = this._liGrund(r, lang && lang.ms), n = r.on.length, da = r.lamps.filter((x) => !x.un), D = this._liD();
    const ct = da.filter((x) => x.ct), col = da.filter((x) => x.col), ctA = ct.filter((x) => x.on && x.mode === "color_temp" && x.kel), kmin = Math.min(...ct.map((x) => x.kmin)), kmax = Math.max(...ct.map((x) => x.kmax)), kel = ctA.length ? Math.round(ctA.reduce((a, x) => a + x.kel, 0) / ctA.length) : 0;
    const sw = col.length ? this._liSwatches({ ct: false, col: true, on: n > 0, mode: this._liFarbig(r) ? "rgb" : "", rgb: r.mix, kmin, kmax }) : [];
    const ids = new Set(r.lamps.map((x) => x.id)), RL = (D.rules || []).filter((x) => x.t !== "away" && this._liRLamps(x).some((y) => ids.has(y.id))), T = this._liRT(), R = this._raZu && this._raZu(r.k);
    const SR = this._liSz().filter((z) => z.room === r.k), melder = r.k !== "_" && !RL.some((x) => x.t === "motion") ? this._liMotionSensors().filter((e) => this._liAreaOf(e) === r.k) : [];
    return `<style>${CSS}</style><div class="ov" data-act="close"></div><div class="sheet lirb li18" role="dialog" aria-modal="true" aria-label="Licht in ${esc(r.name)}"><div class="sh"><div class="libi">${this._liPic(r)}<span class="n"><b>${esc(r.name)}</b><small>${this._liUnter(r)}</small></span>${n ? `<span class="p">${r.pct} %</span>` : ""}</div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="lire gr">${this._liRaumRegler(r)}${this._liSw("lixroom", r.k, n > 0, `${r.name}: Licht`, !da.length)}</div>
      <div class="ligr ${art}">${txt}</div>
      ${SR.length || (adm && n) ? `<div class="likn rb">${SR.map((z) => `<button class="${this._liSzAn(z) ? "an" : ""}" data-act="lixscn" data-k="${esc(z.id)}">${this._gx(z.i, 24) || ""}<span>${esc(z.n)}</span></button>`).join("")}${adm && n ? `<button class="neu" data-act="lixsneu" data-k="jetzt|${esc(r.k)}">${ic("plus", 18)}<span>Als Szene speichern</span></button>` : ""}</div>` : ""}
      ${ct.length ? `<h4>Weißton<span>${kel ? `${num(kel, 0)} K` : "warm bis kalt"}</span></h4><div class="l3kel"><div class="grad"></div>${kel ? `<span class="mk" style="left:clamp(12px,${((kel - kmin) / Math.max(1, kmax - kmin) * 100).toFixed(1)}%,calc(100% - 12px));background:${hex(kel ? lampRgb({ color_mode: "color_temp", color_temp_kelvin: kel }) : null)}"></span>` : ""}<input type="range" min="${kmin}" max="${kmax}" step="100" value="${kel || Math.round((kmin + kmax) / 2)}" data-f="lixrkel" data-k="${esc(r.k)}" aria-label="Weißton ${esc(r.name)}"></div>` : ""}
      ${sw.length ? `<h4>Farbe</h4><div class="lixsw">${sw.map((s) => `<button class="lixc ${s.on ? "on" : ""}" style="background:${s.bg}" data-act="lixcol" ${s.d} aria-label="${esc(s.t)}" aria-pressed="${!!s.on}" title="${esc(s.t)}"></button>`).join("")}</div>` : ""}
      <h4>Lampen</h4><div class="lili">${r.lamps.map((x) => `<div class="lila ${x.un ? "un" : ""}"><button class="nm" data-act="lixdet" data-k="${esc(x.id)}" ${x.un ? "disabled" : ""}><i style="--c:${x.on ? hex(x.rgb) : "var(--sw-linie2)"}" class="${x.on ? "an" : ""}"></i><b>${esc(x.name)}</b><small>${x.un ? "nicht erreichbar" : x.on ? (x.dim ? `${x.br} %` : "an") : "aus"}</small></button>${x.dim && !x.un ? this._liRegler("lixlbr", x.id, x.br, x.on, x.name, x.on ? hex(x.rgb) : "") : ""}${this._liSw("lixsw", x.id, x.on, x.name, x.un)}</div>`).join("")}</div>
      ${RL.length || (adm && melder.length) ? `<h4>Automatik hier</h4><div class="lili">${RL.map((x) => `<${adm ? `button data-act="lixredit" data-k="${esc(x.id)}"` : "div"} class="lize">${ic(T[x.t].i, 22)}<span><b>${esc(x.n || T[x.t].n)}</b><small>${esc(this._liRText(x))}${x.on ? "" : " · ausgeschaltet"}</small></span>${adm ? "<em>›</em>" : ""}</${adm ? "button" : "div"}>`).join("")}${adm && melder.length ? `<button class="lize" data-act="lixrneu" data-k="${esc(r.k)}">${ic("plus", 22)}<span><b>Licht bei Bewegung</b><small>${esc(this._wzName(melder[0]))} ist in diesem Raum</small></span><em>›</em></button>` : ""}</div>` : ""}
      <div class="foot2" style="margin-top:16px">${R && this._raGo ? `<button class="btn2" data-act="lixgo" data-k="${esc(R.id)}">Raum öffnen</button>` : ""}<button class="btn2 pri" data-act="close">Fertig</button></div></div>`;
  }

  /* ================= Einstellungen: der eine Ort, eine Liste, jede Zeile nennt den Stand ================= */
  _lixSetModal(m) {
    const D = this._liD(), L = this._liLay(), P = this._liPrefs(), adm = this._admin(), dis = adm ? "" : "disabled", S = m.seite || "", nz = P.nacht || {}, rooms = this._liRooms(), nw = this._liNewLamps().length;
    const svc = [...new Set([...Object.keys((this._hass.services || {}).notify || {}).filter((n) => n.startsWith("mobile_app_")).sort().map((n) => "notify." + n), ...(P.an || [])])], handy = (n) => esc(this._wtHandy ? this._wtHandy(n) : n);
    const seg = (cur, act, O) => `<div class="seg" style="flex:none;white-space:nowrap">${O.map(([k, l]) => `<button class="${cur === k ? "sel" : ""}" data-act="${act}" data-k="${k}" ${dis}>${l}</button>`).join("")}</div>`;
    const TI = { lampen: "Lampen", raeume: "Räume", knoepfe: "Knöpfe auf der Seite", nacht: "Nachtzeit", lang: "Vergessenes Licht" };
    const F = {
      lampen: () => `<section>${this._liLampTab()}</section><div class="lsec">Auswahl</div><div class="vrow"><span>Welche Lampen?<small class="mut" style="display:block">Nur deine Auswahl oder alle aus Home Assistant</small></span>${seg(this._liMine() ? "mine" : "auto", "lixmode", [["mine", "Meine Lampen"], ["auto", "Automatisch"]])}</div>`,
      raeume: () => `<div class="lsec">Auf der Seite zeigen</div><div class="gschips">${rooms.map((r) => `<button class="gsch ${r.hid ? "" : "sel"}" data-act="lixhide" data-k="${esc(r.k)}" aria-pressed="${!r.hid}" ${dis}>${esc(r.name)} (${r.lamps.length})</button>`).join("")}</div>
        <div class="mut sm" style="margin:10px 0 0">„Alles aus“ schaltet auch Lampen in ausgeblendeten Räumen aus. Name, Etage und Bild eines Raums änderst du in der Raumliste.</div>${this._raGo ? `<button class="btn2" style="margin-top:12px" data-act="lixgo" data-k="">Raumliste öffnen</button>` : ""}`,
      knoepfe: () => `<div class="lsec">Oben auf der Seite „Räume“</div>${this._liSz().map((z) => `<div class="vrow"><span>${esc(z.n)}<small class="mut" style="display:block">${z.room ? esc(this._liAreaName(z.room === "_" ? "" : z.room)) : "Ganzes Haus"}</small></span>${this._liSw("lixskn", z.id, z.kn, `${z.n} als Knopf`, !adm)}</div>`).join("") || `<div class="mut sm">Noch keine Szenen. Anlegen kannst du sie in der Ansicht „Szenen“.</div>`}<div class="mut sm" style="margin-top:10px">„Alles aus“ ist immer da.</div>`,
      nacht: () => `<div class="lsec">Nachts gilt</div><div class="vrow"><span>${esc(this._liNacht())} Uhr<small class="mut" style="display:block">In dieser Zeit nehmen Regeln die Helligkeit für nachts</small></span>${seg(nz.von ? "eigen" : "ruhe", "lixnacht", [["ruhe", "Wie Ruhezeit"], ["eigen", "Eigene"]])}</div>
        ${nz.von ? `<div class="vrow"><span>Von / bis</span><span style="display:flex;gap:10px;align-items:center"><span class="tin">${this._tIn(nz.von, !adm, "Von")}<input type="hidden" data-f="lixnz" data-k="von" value="${esc(nz.von)}"></span>–<span class="tin">${this._tIn(nz.bis, !adm, "Bis")}<input type="hidden" data-f="lixnz" data-k="bis" value="${esc(nz.bis)}"></span></span></div>` : ""}`,
      lang: () => `<div class="lsec">Hinweis</div><div class="vrow"><span>Wenn Licht brennt seit<small class="mut" style="display:block">Ist jemand im Raum, kommt kein Hinweis</small></span><div class="seg" style="flex:none;white-space:nowrap">${[1, 2, 4].map((h) => `<button class="${L.hours === h ? "sel" : ""}" data-act="lixhrs" data-k="${h}" ${dis}>${h} Std.</button>`).join("")}</div></div>
        <div class="lsec" style="margin-top:14px">Aufs Handy</div><div class="gschips">${svc.map((n) => `<button class="gsch ${(P.an || []).includes(n) ? "sel" : ""}" data-act="lixan" data-k="${esc(n)}" aria-pressed="${(P.an || []).includes(n)}" ${dis}>${handy(n)}</button>`).join("") || `<span class="mut sm">Noch kein Handy mit der App von Home Assistant verbunden.</span>`}</div><div class="mut sm" style="margin-top:10px">Mit Knopf „Ausschalten“. In der Ruhezeit wartet die Meldung.</div>
        <div class="lsec" style="margin-top:14px">Von selbst ausschalten in</div><div class="gschips">${rooms.map((r) => { const an = (P.aus || []).includes(r.k); return `<button class="gsch ${an ? "sel" : ""}" data-act="lixausr" data-k="${esc(r.k)}" aria-pressed="${an}" ${dis}>${esc(r.name)}</button>`; }).join("")}</div><div class="mut sm" style="margin-top:10px">In diesen Räumen geht vergessenes Licht nach ${L.hours} Std. aus, statt nur gemeldet zu werden. Abendlicht und Lampen, die bei „Alles aus“ an bleiben, sind ausgenommen.</div>`,
    };
    const z = (k, s, b, t, a = "lixsets") => `<button class="lize" data-act="${a}" data-k="${k}">${this._gx(s, 30) || ""}<span><b>${b}</b><small>${t}</small></span><em>›</em></button>`, nL = this._liLamps().length, vis = rooms.filter((r) => !r.hid).length, kn = this._liSz().filter((x) => x.kn).map((x) => esc(x.n)), an = (P.an || []).length;
    const liste = () => `<section class="lili">${z("lampen", "lamp", TI.lampen, `${nL} ${nL === 1 ? "Lampe" : "Lampen"}${this._liMine() ? "" : ", automatisch aus Home Assistant"}${nw ? ` · ${nw} neue gefunden` : ""}`)}${z("raeume", "flat", TI.raeume, vis === rooms.length ? `Alle ${vis} sichtbar` : `${vis} von ${rooms.length} sichtbar`)}${z("knoepfe", "palette", TI.knoepfe, [...kn, "Alles aus"].join(", "))}${z("nacht", "moon", TI.nacht, `${esc(this._liNacht())} Uhr${nz.von ? "" : ", wie die Ruhezeit"}`)}${z("lang", "bell", TI.lang, `Hinweis nach ${L.hours} Std.${an ? `, auch auf ${an} ${an === 1 ? "Handy" : "Handys"}` : ", nur in der App"}${(P.aus || []).length ? `, ${(P.aus || []).length}-mal von selbst aus` : ""}`)}${adm ? z("", "schedule", "Automatik pausieren", D.rpause ? `Pausiert bis ${new Date(D.rpause * 1000).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" })} Uhr` : ((n) => (n === 1 ? "1 Regel läuft" : `${n || "Keine"} Regeln laufen`))((D.rules || []).filter((x) => x.on).length), "lixrpausem") : ""}</section>
      <section class="mut sm" style="margin:12px 4px 0">Werte für Dashboards: <code>sensor.strom_waerme_licht_lampen_an</code>, <code>…_licht_heute</code>, <code>…_laengste_an</code></section>`;
    return `<style>${CSS}</style><div class="ov" data-act="close"></div><div class="sheet wide li18" role="dialog" aria-modal="true"><div class="sh"><div><b>${F[S] ? TI[S] : "Licht einstellen"}</b><span>${adm ? "Gilt für alle im Haus" : "Ändern kann das nur ein Administrator"}</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      ${F[S] ? `<section class="libz"><button data-act="lixsets" data-k="">‹ Alle Einstellungen</button></section>${F[S]()}` : liste()}
      <div class="foot2" style="margin-top:14px"><button class="btn2 pri" data-act="close">Fertig</button></div></div>`;
  }
  _liAllLights() { const st = this._hass.states; return Object.keys(st).filter((e) => e.startsWith("light.")).sort((a, b) => this._wzName(a).localeCompare(this._wzName(b), "de")); }
  /* Neue Lampen in Home Assistant, die weder hinzugefügt noch ausgeblendet sind (nur mit „Meine Lampen“) */
  _liNewLamps() {
    if (!this._liMine()) return [];
    const D = this._liD(), have = new Set((D.lamps || []).map((x) => x.e)), ign = new Set(D.ignored || []), st = this._hass.states;
    return this._liAllLights().filter((e) => !have.has(e) && !ign.has(e) && !Array.isArray((st[e].attributes || {}).entity_id));
  }
  _liUmstieg() {
    if (!this._admin() || this._liD().mode || !this._liX || !this._liX.d) return "";
    const n = this._liAllLights().filter((e) => !Array.isArray((this._hass.states[e].attributes || {}).entity_id)).length;
    return `<div class="l3um"><b>Lampen selbst verwalten?</b><span class="mut sm">Bisher zeigt Modul 18 automatisch alle ${n} Lampen aus Home Assistant. Mit „Meine Lampen“ bestimmst du selbst, welche Lampen das Modul kennt, wie sie heißen und in welchem Raum sie stehen. Neue Lampen erscheinen dann nur als Hinweis.</span>
      <div class="gbtns"><button class="btn2 pri" data-act="lixmig" data-k="all">Alle ${n} übernehmen</button><button class="btn2" data-act="lixmig" data-k="pick">Selbst auswählen</button><button class="btn2" data-act="lixmig" data-k="later">Später</button></div>
      <div class="mut sm" style="margin-top:8px">„Alle übernehmen“ nimmt Namen und Bereiche aus Home Assistant. Danach änderst du alles je Lampe.</div></div>`;
  }
  _liLampTab() {
    const D = this._liD(), adm = this._admin(), mine = this._liMine(), st = this._hass.states;
    const um = this._liUmstieg();
    if (!mine && um) return um;
    if (!mine) return `<div class="card empty">${ic("lamp", 36)}<div style="margin:10px 0 4px;font-weight:700;color:var(--primary-text-color)">Lampen werden automatisch gezeigt</div>Modul 18 zeigt gerade alle Lampen aus Home Assistant.${adm ? ` Mit „Meine Lampen“ verwaltest du sie selbst.<div style="margin-top:12px"><button class="btn2 pri" data-act="lixmig" data-k="pick">${ic("plus", 16)} Meine Lampen einrichten</button></div>` : ""}</div>`;
    const lamps = this._liLamps(), byR = {};
    lamps.forEach((x) => { const k = x.area || "_"; (byR[k] = byR[k] || []).push(x); });
    const AR = this._hass.areas || {};
    const nw = this._liNewLamps(), nErr = lamps.filter((x) => x.err).length, rooms = Object.keys(byR).filter((k) => k !== "_").length;
    const KN = { decke: "Decke", steh: "Steh", spot: "Spot", streifen: "Streifen", aussen: "Außen", tisch: "Tisch" };
    const row = (x) => `<button class="l3lr ${x.on ? "on" : ""} ${x.err ? "er" : ""}" style="--c:${hex(x.rgb)}" ${adm ? `data-act="lixedit" data-k="${esc(x.id)}"` : `data-act="lixdet" data-k="${esc(x.id)}"`}><span class="dot"></span>
      <span class="nm"><b>${esc(x.name)}${x.grp ? ` <span class="l3tag">Gruppe</span>` : ""}</b>${x.err ? `<small class="e">Letzter Befehl abgelehnt: „${esc(String(x.err.msg).slice(0, 90))}“</small>` : `<small>${esc(x.id)}${x.cfg && x.cfg.n ? " · Name von dir" : ""}${x.cfg && x.cfg.room ? " · Raum von dir" : ""}</small>`}</span>
      <span class="l3tag hm">${KN[(x.cfg && x.cfg.k) || "decke"]}</span><span class="mut sm">${x.un ? "offline" : x.on ? (x.dim ? x.br + " %" : "an") : "aus"}</span><span class="mut">›</span></button>`;
    const groups = Object.keys(byR).sort((a, b) => (a === "_") - (b === "_") || this._liAreaName(a).localeCompare(this._liAreaName(b), "de")).map((k) => {
      const ra = this._raZu && this._raZu(k), fl = AR[k] && AR[k].floor_id, fn = (ra && this._raEtage(ra.etage)) || (fl && (this._liD().floors || {})[fl]);
      return `<div class="l3lg">${esc(k === "_" ? "Ohne Raum – Raum wählen" : this._liAreaName(k))}${fn ? ` · ${esc(fn)}` : ""}</div>${byR[k].map(row).join("")}`;
    }).join("");
    void st;
    return `${nw.length && adm ? `<div class="l3new">${ic("info", 16)}<span style="flex:1">${nw.length === 1 ? `Neue Lampe in Home Assistant: <b>${esc(this._wzName(nw[0]))}</b>` : `${nw.length} neue Lampen in Home Assistant`}</span><button class="btn2 pri" data-act="lixadd" data-k="new">Hinzufügen</button><button class="btn2" data-act="lixign">Ausblenden</button></div>` : ""}
      <div class="l3lt"><div class="l3lth"><div class="t"><b>Meine Lampen</b><small>${lamps.length} ${lamps.length === 1 ? "Lampe" : "Lampen"} in ${rooms} ${rooms === 1 ? "Raum" : "Räumen"}${nErr ? ` · ${nErr} mit Fehler` : ""}</small></div>
      ${adm ? `<button class="btn2 pri" data-act="lixadd">${ic("plus", 15)} Lampe hinzufügen</button>` : ""}</div>
      ${groups || `<div class="mut sm" style="padding:14px">Noch keine Lampen. „Lampe hinzufügen“ zeigt alle Lampen aus Home Assistant.</div>`}</div>
      <div class="mut sm" style="margin-top:8px">Nur diese Lampen kennt Modul 18: auf der Seite, in Regeln und bei „Alles aus“. Antippen ändert Name, Raum und Art.</div>`;
  }
  /* Räume zur Auswahl: aus der gemeinsamen Raumliste, dann übrige Bereiche aus Home Assistant */
  _liRoomOpts() {
    const D = this._raStand && this._raStand(), AR = this._hass.areas || {}, seen = new Set(), out = [];
    ((D && D.raeume) || []).forEach((x) => { const id = x.bereich || x.id, et = this._raEtage(x.etage); seen.add(id); out.push({ id, t: `${x.name}${et ? ", " + et : ""}`, g: "Räume" }); });
    Object.values(AR).filter((a) => !seen.has(a.area_id)).sort((a, b) => String(a.name).localeCompare(String(b.name), "de")).forEach((a) => out.push({ id: a.area_id, t: a.name, g: "HA" }));
    return out;
  }
  _lixEditModal(m) {
    const st = this._hass.states, e = m.k, s0 = st[e]; if (!s0) return `<div class="ov" data-act="close"></div>`;
    const c = m.draft || { ...(this._liCfg()[e] || { e, n: "", room: "", k: "decke", alloff: true }) }; m.draft = c;
    const x = this._liLamps().find((y) => y.id === e), haArea = this._liAreaOf(e), opts = this._liRoomOpts(), isNew = !this._liCfg()[e];
    const K = [["decke", "Decke"], ["steh", "Steh"], ["spot", "Spot"], ["streifen", "Streifen"], ["tisch", "Tisch"], ["aussen", "Außen"]];
    const og = (g, l) => { const o = opts.filter((q) => q.g === g); return o.length ? `<optgroup label="${l}">${o.map((q) => `<option value="${esc(q.id)}" ${c.room === q.id ? "selected" : ""}>${esc(q.t)}</option>`).join("")}</optgroup>` : ""; };
    const err = (this._liD().errs || {})[e];
    return `<div class="ov" data-act="close"></div><div class="sheet l3fm" role="dialog" aria-modal="true"><div class="sh"><div><b>${isNew ? "Lampe einrichten" : "Lampe bearbeiten"}</b><span>${esc(e)}${x && x.grp ? " · Gruppe" : ""}</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      ${err ? `<div class="l3new" style="background:color-mix(in srgb,#ef4444 14%,transparent)">${ic("alert", 16)}<span style="flex:1">Letzter Befehl abgelehnt (${new Date(err.t).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })}): ${esc(err.msg)}</span></div>` : ""}
      <label>Name</label><input data-f="lixen" value="${esc(c.n)}" placeholder="${esc(s0.attributes.friendly_name || e)}" maxlength="40" autocomplete="off">
      <div class="hint">Leer lassen = Name aus Home Assistant („${esc(s0.attributes.friendly_name || e)}“)</div>
      <label>Raum</label><select data-f="lixer"><option value="" ${!c.room ? "selected" : ""}>Wie in Home Assistant${haArea ? ` (${esc(this._liAreaName(haArea))})` : " – kein Bereich"}</option>${og("Räume", "Räume")}${og("HA", "Weitere Bereiche aus Home Assistant")}</select>
      <div class="hint">Der Raum, den du wählst, gilt immer – auch wenn Home Assistant etwas anderes sagt.</div>
      <label>Art</label><div class="seg" style="flex-wrap:wrap">${K.map(([k, t]) => `<button class="${c.k === k ? "sel" : ""}" data-act="lixek" data-k="${k}">${t}</button>`).join("")}</div>
      <div class="vrow" style="margin-top:12px"><span>Bei „Alle aus“ mitschalten<small class="mut" style="display:block">Aus z. B. für Aquarium oder Außenlicht mit eigenem Zeitplan</small></span><button class="sw ${c.alloff !== false ? "on" : ""}" data-act="lixeao" aria-pressed="${c.alloff !== false}"></button></div>
      <div class="foot2" style="margin-top:14px">${isNew ? `<button class="btn2" data-act="close">Abbrechen</button>` : `<button class="btn2" data-act="lixedel" data-k="${esc(e)}">Entfernen</button>`}<button class="btn2" data-act="lixtest" data-k="${esc(e)}">${ic("lamp", 15)} Testen</button><button class="btn2 pri" data-act="lixesave">${isNew ? "Hinzufügen" : "Speichern"}</button></div></div>`;
  }
  /* ================= Ansicht „Automatik“ (Schritt 4) =================
     Jede Regel steht als Satz da. _liRSatz liefert Text und Felder {f, t}; im Blatt ist jedes Feld antippbar, darunter erscheint nur seine Auswahl.
     Gerechnet und geschaltet wird im Python-Teil, auch die Reihenfolge (Alarm, Hand und Szene, Bewegung und Tür, Abends). */
  _liRT() { return { motion: { i: "eye", g: "sensor", c: "#2dd4bf", n: "Bewegung", d: "Licht an, wenn ein Melder jemanden sieht, und danach wieder aus" },
    door: { i: "door", g: "window", c: "#38bdf8", n: "Tür auf", d: "Licht an, solange eine Tür offen ist, zum Beispiel im Keller oder Abstellraum" },
    sun: { i: "sun", g: "sun", c: "#fbbf24", n: "Abends", d: "Licht vom Sonnenuntergang bis zu einer Uhrzeit" },
    tone: { i: "thermo", g: "palette", c: "#fb923c", n: "Weißton nach Tageszeit", d: "Tagsüber neutral, abends warm. Ändert nur Lampen, die gerade an sind" },
    away: { i: "home", g: "people", c: "#a78bfa", n: "Alle weg", d: "Alles aus, wenn niemand mehr zu Hause ist" },
    alarm: { i: "shield", g: "shield", c: "#f87171", n: "Alarm", d: "Alles hell, wenn ein Melder aus Modul 11 auslöst" } }; }
  _liSensoren(K) {
    const st = this._hass.states;
    return Object.keys(st).filter((e) => e.startsWith("binary_sensor.") && K.includes((st[e].attributes || {}).device_class)).sort((a, b) => this._wzName(a).localeCompare(this._wzName(b), "de"));
  }
  _liMotionSensors() { return this._liSensoren(["motion", "occupancy", "presence"]); }
  _liTueren() { return this._liSensoren(["door", "garage_door", "opening"]); }
  _liRLamps(r) {
    const all = this._liLamps();
    if ((r.lamps || []).length) return all.filter((x) => r.lamps.includes(x.id));
    if (r.room) return all.filter((x) => x.area === r.room);
    return ["alarm", "away", "tone"].includes(r.t) ? all : [];
  }
  _liRSatz(r) {
    const L = this._liRLamps(r), n = L.length, lp = `${n} ${n === 1 ? "Lampe" : "Lampen"}`, F = (f, t, neu) => ({ f, t, neu: !!neu }), pz = (v) => `mit ${v}\u00a0%`;
    const la = F("lamps", (r.lamps || []).length ? (n === 1 ? L[0].name : lp) : r.room ? `${this._liAreaName(r.room)}, ${n === 1 ? "1 Lampe" : `alle ${lp}`}` : ["alarm", "tone"].includes(r.t) ? "alle Lampen" : "Lampen wählen", !n);
    const se = (r.sensors || []).length, me = (ein, mehr, leer) => F("sensors", se > 1 ? mehr(se) : se ? this._wzName(r.sensors[0]) : leer, !se);
    const co = F("cond", r.cond !== "dark" ? "zu jeder Zeit" : r.lux ? `nur unter ${r.lux_max} Lux` : "nur im Dunkeln"), br = F("bri", r.bri ? pz(r.bri) : "so hell wie zuletzt"), nb = F("night_bri", r.night_bri ? pz(r.night_bri) : "genauso");
    if (r.t === "motion") return ["Wenn ", me(1, (x) => `einer von ${x} Meldern`, "ein Melder"), " Bewegung sieht, ", co, ", geht Licht an: ", la, ", ", br, ". Nachts ", nb, ". Ohne Bewegung geht es ", F("off_min", r.off_min ? `nach ${r.off_min} Min.` : "nie"), " wieder aus."];
    if (r.t === "door") return ["Ist ", me(1, (x) => `eine von ${x} Türen`, "eine Tür"), " offen, ", co, ", geht Licht an: ", la, ", ", br, ". Nachts ", nb, ". Ist zu, geht es ", F("off_min", r.off_min ? `nach ${r.off_min} Min.` : "sofort"), " wieder aus."];
    if (r.t === "away") return ["Ist niemand zu Hause, geht ", F("delay_min", r.delay_min ? (r.delay_min === 60 ? "nach 1 Std." : `nach ${r.delay_min} Min.`) : "sofort"), " alles aus."];
    if (r.t === "alarm") return ["Bei Alarm aus Modul 11 geht Licht mit 100 % an: ", la, ". Danach ", F("off_end", r.off_end ? "wird alles wie vorher" : "bleibt es an"), "."];
    if (r.t === "tone") return ["Der Weißton folgt der Tageszeit: ", la, ". Tagsüber ", F("tag", `${num(r.tag, 0)}\u00a0K`), ", abends ", F("abend", `${num(r.abend, 0)}\u00a0K`), ", nachts noch wärmer."];
    const o = r.offset || 0;
    return [F("offset", !o ? "Zum Sonnenuntergang" : `${Math.abs(o)} Min. ${o < 0 ? "vor" : "nach"} Sonnenuntergang`), " geht Licht an: ", la, ". Aus geht es ", F("off", r.off === "sunrise" ? "bei Sonnenaufgang" : r.off ? `um ${r.off} Uhr` : "nie"), ". Das gilt ", F("zeit", r.zeit === "weihnachten" ? "in der Weihnachtszeit" : "das ganze Jahr"), "."];
  }
  _liRText(r) { return this._liRSatz(r).map((x) => (typeof x === "string" ? x : x.t)).join(""); }
  _liRHtml(r) { return this._liRSatz(r).map((x) => (typeof x === "string" ? esc(x) : `<em class="${x.neu ? "neu" : ""}">${esc(x.t)}</em>`)).join(""); }
  _liRName(r) { const T = this._liRT()[r.t] || {}; return r.n || (["motion", "door", "tone"].includes(r.t) && r.room ? `${T.n} · ${this._liAreaName(r.room)}` : T.n || "Regel"); }
  /* Vorschläge: nur, was zum Haus passt und noch fehlt. Erst je Art einer, dann weitere Räume */
  _liRSugg() {
    const D = this._liD(), rs = D.rules || [], st = this._hass.states, out = [], mo = [], LL = this._liLamps(), has = (t, room) => rs.some((r) => r.t === t && (!room || r.room === room)), lp = (n) => `${n} ${n === 1 ? "Lampe" : "Lampen"}`;
    const je = (S, t) => { const by = {}; S.forEach((e) => { const a = this._liAreaOf(e); if (a) (by[a] = by[a] || []).push(e); }); return Object.entries(by).map(([a, sens]) => ({ t, room: a, sensors: sens.slice(0, 6), n: LL.filter((x) => x.area === a).length })).filter((x) => x.n && !has("motion", x.room) && !has("door", x.room)).map(({ n, ...x }) => ({ ...x, why: `${this._wzName(x.sensors[0])}, ${lp(n)}` })); };
    mo.push(...je(this._liMotionSensors(), "motion")); const mr = new Set(mo.map((x) => x.room));
    const tu = je(this._liTueren(), "door").filter((x) => !mr.has(x.room) && /keller|abstell|kammer|garage|hwr|technik|schuppen|speis|flur|diele/i.test(this._liAreaName(x.room)));
    if (mo.length) out.push(mo.shift()); if (tu.length) out.push(tu.shift());
    const pp = Object.keys(st).filter((e) => e.startsWith("person."));
    if (pp.length && !has("away")) out.push({ t: "away", why: `${pp.length} ${pp.length === 1 ? "Person" : "Personen"} in Home Assistant` });
    if (this._mdList && this._mdList().some((m) => m.id === "sf") && !has("alarm")) out.push({ t: "alarm", why: "Modul 11 ist an" });
    const au = LL.filter((x) => (x.cfg && x.cfg.k === "aussen") || /au(ss|ß)en|garten|terrasse|einfahrt/i.test(x.name));
    if (au.length && !has("sun")) out.push({ t: "sun", lamps: au.map((x) => x.id).slice(0, 30), why: `${au.length} ${au.length === 1 ? "Außenlampe" : "Außenlampen"}` });
    const ct = LL.filter((x) => x.ct).length; if (ct && !has("tone")) out.push({ t: "tone", why: `${lp(ct)} mit einstellbarem Weißton` });
    return [...out, ...mo, ...tu].slice(0, 6);
  }
  _liRNew(t, pre) {
    const id = "r" + Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 4), m = { sensors: [], lux: "", lux_max: 30, bri: 0 };
    return { id, t, on: true, n: "", room: "", lamps: [], ...{ motion: { ...m, cond: "dark", off_min: 5, night_bri: 20 }, door: { ...m, cond: "always", off_min: 0, night_bri: 0 }, away: { delay_min: 10 }, alarm: { off_end: true }, tone: { tag: 4000, abend: 2700 }, sun: { offset: 0, off: "23:00", zeit: "" } }[t], ...(pre || {}) };
  }
  _liRulesTab() {
    const D = this._liD(), rs = D.rules || [], RI = D.rinfo || {}, T = this._liRT(), adm = this._admin(), log = D.rlog || [], seen = new Set();
    const ago = (t) => { const d = new Date(t), h = new Date(); return isNaN(d) ? "" : d.toLocaleString("de-DE", d.toDateString() === h.toDateString() ? { hour: "2-digit", minute: "2-digit" } : { weekday: "short", hour: "2-digit", minute: "2-digit" }); };
    const zeile = (r) => {
      const ri = RI[r.id] || {}, tt = T[r.t] || {}, mine = (ri.mine || []).length, hand = (ri.hand || []).length;
      const st = !r.on ? ["", "ausgeschaltet"] : ri.warn ? ["w", ri.warn] : D.rpause ? (r.t === "alarm" ? ["", "Gilt auch in der Pause"] : ["", "pausiert"]) : mine ? ["g", `Gerade ${mine === 1 ? "eine Lampe" : `${mine} Lampen`} an`] : hand ? ["", "Von Hand oder per Szene aus, bis der Raum leer ist"] : ["", "Bereit"];
      return `<div class="lirz${r.on ? "" : " off"}"><${adm ? `button data-act="lixredit" data-k="${esc(r.id)}"` : "div"} class="tx">${this._gx(tt.g, 32) || ic(tt.i, 24)}<span><b>${esc(this._liRName(r))}</b><p>${this._liRHtml(r)}</p><small class="${st[0]}">${esc(st[1])}</small></span></${adm ? "button" : "div"}>${adm ? this._liSw("lixrton", r.id, r.on, `Regel ${this._liRName(r)}`) : ""}</div>`;
    };
    const sugg = adm ? this._liRSugg() : [], bis = D.rpause ? new Date(D.rpause * 1000).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" }) : "";
    const warum = (x) => {   /* „Aus lassen“ nur an der jüngsten Zeile einer Regel, die gerade Licht an hat */
      const erst = x.id && !seen.has(x.id); seen.add(x.id); const r = rs.find((y) => y.id === x.id), tt = T[x.rt] || { g: "lamp" };
      return `<div class="lize">${this._gx(tt.g, 28) || ic(tt.i || "lamp", 22)}<span><b>${esc(x.txt)}</b><small>${esc(ago(x.t))} · ${esc(x.n || (r ? this._liRName(r) : tt.n || ""))}</small></span>${erst && r && ["motion", "door", "sun"].includes(r.t) && ((RI[r.id] || {}).mine || []).length ? `<button class="btn2" data-act="lixraus" data-k="${esc(r.id)}">Aus lassen</button>` : ""}</div>`;
    };
    return `${D.rpause ? `<div class="lihi n">${this._gx("schedule", 32) || ""}<span><b>Automatik pausiert</b><small>Bis ${esc(bis)} Uhr. Nur Alarm schaltet weiter.</small></span>${adm ? `<button class="btn2 pri" data-act="lixrpause" data-k="0">Fortsetzen</button>` : ""}</div>` : ""}
      ${rs.length ? `<div class="lirl">${rs.map(zeile).join("")}</div>` : `<div class="card empty">${this._gx("sensor", 44) || ""}<div style="margin:10px 0 4px;font-weight:700;color:var(--primary-text-color)">Noch keine Regel</div>Mit einer Regel schaltet sich das Licht von selbst.</div>`}
      ${adm ? `<div class="likn"><button data-act="lixrnew">${ic("plus", 18)}<span>Neue Regel</span></button>${rs.length && !D.rpause ? `<button data-act="lixrpausem">${ic("pause", 18)}<span>Pausieren</span></button>` : ""}</div>` : ""}
      ${sugg.length ? `<div class="liet"><span>Passt zu deinem Haus</span></div><div class="lirl vor">${sugg.map((x, i) => `<button class="lize" data-act="lixrsugg" data-k="${i}">${this._gx(T[x.t].g, 30) || ""}<span><b>${esc(T[x.t].n)}${x.room ? ` · ${esc(this._liAreaName(x.room))}` : ""}</b><small>${esc(x.why)}</small></span><em>›</em></button>`).join("")}</div>` : ""}
      <div class="liet"><span>Warum?</span></div><div class="lirl">${log.length ? log.slice(0, 12).map(warum).join("") : `<div class="lize"><span><small>Sobald eine Regel schaltet, steht hier, warum.</small></span></div>`}</div>
      <details class="lire8"><summary>Wer hat das letzte Wort?</summary><ol><li><b>Alarm</b> schlägt alles, auch eine Pause.</li><li><b>Hand und Szene</b> gelten, bis der Raum leer ist. Ohne Melder bis zum nächsten Morgen.</li><li><b>Bewegung und Tür</b> schalten nur aus, was sie selbst angemacht haben.</li><li><b>Abends</b> gilt, wenn sonst nichts gilt.</li></ol></details>`;
  }
  _lixRNewModal() {
    const T = this._liRT();
    return `<style>${CSS}</style><div class="ov" data-act="close"></div><div class="sheet li18" role="dialog" aria-modal="true"><div class="sh"><div><b>Neue Regel</b><span>Was soll das Licht von selbst tun?</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="lili" style="margin-bottom:16px">${Object.entries(T).map(([k, t]) => `<button class="lize" data-act="lixrtype" data-k="${k}">${this._gx(t.g, 32) || ""}<span><b>${t.n}</b><small>${t.d}</small></span><em>›</em></button>`).join("")}</div></div>`;
  }
  /* Auswahl zum angetippten Feld */
  _liRFeld(r, f, m) {
    const st = this._hass.states, W = (t, O, hint = "") => `<h4>${t}</h4><div class="l3chs">${O.map(([v, x]) => { const an = String(r[f]) === String(v); return `<button class="l3ch ${an ? "on" : ""}" data-act="lixrset" data-k="${esc(JSON.stringify({ [f]: v }))}" aria-pressed="${an}">${esc(x)}</button>`; }).join("")}</div>${hint ? `<div class="hint">${hint}</div>` : ""}`;
    const chip = (act, e, on, label, sub) => `<button class="l3ch ${on ? "on" : ""}" data-act="${act}" data-k="${esc(e)}" aria-pressed="${on}">${esc(label)}${sub ? `<small> · ${esc(sub)}</small>` : ""}</button>`;
    if (f === "sensors") {
      const S = (r.t === "door" ? this._liTueren() : this._liMotionSensors()).sort((a, b) => (this._liAreaOf(b) === r.room) - (this._liAreaOf(a) === r.room));
      return `<h4>${r.t === "door" ? "Welche Tür?" : "Welcher Melder?"}</h4>${S.length ? `<div class="l3chs">${S.map((e) => chip("lixrsens", e, r.sensors.includes(e), this._wzName(e), [this._liAreaOf(e) ? this._liAreaName(this._liAreaOf(e)) : "", st[e].state === "on" ? (r.t === "door" ? "jetzt offen" : "jetzt Bewegung") : ""].filter(Boolean).join(" · "))).join("")}</div>` : `<div class="hint">${r.t === "door" ? "Home Assistant kennt keinen Türkontakt." : "Home Assistant kennt keinen Bewegungs- oder Präsenzmelder."}</div>`}`;
    }
    if (f === "lamps") {
      const O = this._liRoomOpts(), pick = (r.lamps || []).length || m.pick, alle = ["alarm", "tone"].includes(r.t);
      return `<h4>Welche Lampen?</h4><select data-f="lixrroom" aria-label="Raum"><option value="">${alle ? "Ganzes Haus" : "Raum wählen"}</option>${O.map((q) => `<option value="${esc(q.id)}" ${r.room === q.id ? "selected" : ""}>${esc(q.t)}</option>`).join("")}</select>
        <div class="l3chs" style="margin-top:10px">${chip("lixrlm", "all", !pick, r.room || !alle ? "Alle im Raum" : "Alle Lampen")}${chip("lixrlm", "pick", !!pick, "Einzeln auswählen")}</div>${pick ? `<div class="l3chs" style="margin-top:10px">${this._liLamps().filter((x) => !x.grp && (r.t !== "tone" || x.ct)).sort((a, b) => (b.area === r.room) - (a.area === r.room)).map((x) => chip("lixrlamp", x.id, (r.lamps || []).includes(x.id), x.name, x.area ? this._liAreaName(x.area) : "")).join("")}</div>` : ""}`;
    }
    if (f === "cond") {
      const X = Object.keys(st).filter((e) => e.startsWith("sensor.") && (st[e].attributes || {}).device_class === "illuminance").sort((a, b) => (this._liAreaOf(b) === r.room) - (this._liAreaOf(a) === r.room)).slice(0, 12), an = (c, l) => r.cond === c && (r.lux || "") === l, k = (c, l) => esc(JSON.stringify({ cond: c, lux: l }));
      return `<h4>Wann gilt das?</h4><div class="l3chs">${[["dark", "", "Wenn die Sonne weg ist"], ["always", "", "Zu jeder Zeit"], ...X.map((e) => ["dark", e, `Nach ${this._wzName(e)}`])].map(([c, l, t]) => `<button class="l3ch ${an(c, l) ? "on" : ""}" data-act="lixrset" data-k="${k(c, l)}" aria-pressed="${an(c, l)}">${esc(t)}</button>`).join("")}</div>${r.cond === "dark" && r.lux ? `<h4>Dunkel ist es unter</h4><div class="l3chs">${[5, 10, 30, 80, 150].map((v) => `<button class="l3ch ${r.lux_max === v ? "on" : ""}" data-act="lixrset" data-k="${esc(JSON.stringify({ lux_max: v }))}">${v} Lux</button>`).join("")}</div><div class="hint">Gerade ${esc((st[r.lux] || {}).state || "unbekannt")} Lux.</div>` : ""}`;
    }
    const pz = (L) => L.map((v) => [v, `${v} %`]);
    return { bri: () => W("Wie hell?", [[0, "Wie zuletzt"], ...pz([10, 30, 60, 80, 100])]), night_bri: () => W(`Nachts, ${esc(this._liNacht())} Uhr`, [[0, "Genauso"], ...pz([1, 5, 10, 20, 40])], "Die Nachtzeit änderst du in den Einstellungen."),
      off_min: () => r.t === "door" ? W("Wenn die Tür zu ist, aus", [[0, "Sofort"], [1, "Nach 1 Min."], [2, "2 Min."], [5, "5 Min."], [10, "10 Min."]]) : W("Ohne Bewegung aus nach", [[1, "1 Min."], [2, "2 Min."], [5, "5 Min."], [10, "10 Min."], [15, "15 Min."], [30, "30 Min."], [0, "Nie"]]),
      delay_min: () => W("Wie lange warten?", [[0, "Sofort"], [5, "5 Min."], [10, "10 Min."], [30, "30 Min."], [60, "1 Std."]]), off_end: () => W("Nach dem Alarm", [[true, "Alles wie vorher"], [false, "Licht anlassen"]]),
      offset: () => W("Wann an?", [[-30, "30 Min. vorher"], [-15, "15 Min. vorher"], [0, "Zum Sonnenuntergang"], [15, "15 Min. danach"], [30, "30 Min. danach"]]), zeit: () => W("Zu welcher Zeit im Jahr?", [["", "Das ganze Jahr"], ["weihnachten", "Weihnachtszeit"]], "Weihnachtszeit geht vom 1. Advent bis Heilige Drei Könige."),
      off: () => W("Wann aus?", [["22:00", "22 Uhr"], ["23:00", "23 Uhr"], ["00:00", "0 Uhr"], ["sunrise", "Sonnenaufgang"], ["", "Nie"]]) + `<label>Andere Uhrzeit</label><input type="time" data-f="lixroffz" value="${/:/.test(r.off) ? esc(r.off) : ""}" aria-label="Uhrzeit">`,
      tag: () => W("Tagsüber", [[3000, "3.000 K, warm"], [3500, "3.500 K"], [4000, "4.000 K, neutral"], [5000, "5.000 K, kühl"]]), abend: () => W("Abends", [[2200, "2.200 K, sehr warm"], [2400, "2.400 K"], [2700, "2.700 K, warm"], [3000, "3.000 K"]]) }[f]();
  }
  _lixREditModal(m) {
    const r = m.draft, T = this._liRT()[r.t], neu = !(this._liD().rules || []).some((x) => x.id === r.id), S = this._liRSatz(r), offen = S.find((x) => x.neu), f = m.feld && S.some((x) => x.f === m.feld) ? m.feld : (neu && offen && offen.f) || "";
    const keep = r.t === "away" ? this._liLamps().filter((x) => x.cfg && x.cfg.alloff === false) : [], sf = r.t === "alarm" && !(this._mdList && this._mdList().some((x) => x.id === "sf"));
    const fuss = r.t === "motion" || r.t === "door" ? `Schaltest du von Hand aus, bleibt es aus, bis ${r.t === "door" ? "die Tür zu ist" : "der Raum leer ist"}. Was du selbst anmachst, lässt die Regel an.` : r.t === "away" ? (keep.length ? `An bleiben: ${esc(keep.map((x) => x.name).join(", "))}.` : "Einzelne Lampen nimmst du in den Einstellungen unter „Lampen“ aus.") : r.t === "tone" ? "Farbiges Licht und Szenen mit fester Farbe bleiben, wie sie sind. Stellst du den Ton selbst um, gilt das, bis die Lampe aus war." : r.t === "sun" ? "Schaltest du von Hand aus, bleibt es an diesem Abend aus." : "";
    this._liProbe(m); const P = m.probe;
    const prob = P ? `<div class="lipr"><b>So wäre gestern gelaufen</b><small>${!P.n ? `${P.melder ? (r.cond === "dark" ? "Nie an, es war immer hell genug." : "Nie an.") : r.t === "door" ? "Die Tür blieb zu, das Licht wäre aus geblieben." : "Keine Bewegung, das Licht wäre aus geblieben."}` : `${P.n} Mal an${P.nie ? "" : `, zusammen ${this._liDur(P.s * 1000).replace(/\.$/, "")}`}.`}${P.lux ? " Gerechnet mit Sonnenuntergang statt Lux." : ""}</small></div>` : "";
    return `<style>${CSS}</style><div class="ov" data-act="close"></div><div class="sheet wide li18 l3fm" role="dialog" aria-modal="true"><div class="sh"><div><b>${neu ? "Neue Regel" : esc(this._liRName(r))}</b><span>${f ? T.n : "Tippe auf ein Feld, um es zu ändern"}</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="lisa8">${S.map((x) => (typeof x === "string" ? esc(x) : `<button class="n2sau${x.neu ? " neu" : ""}${x.f === f ? " auf" : ""}" data-act="lixrfeld" data-k="${x.f}" aria-expanded="${x.f === f}">${esc(x.t)}</button>`)).join("")}</div>
      ${f ? `<div class="life">${this._liRFeld(r, f, m)}</div>` : ""}${sf ? `<div class="hint">Modul 11 ist aus. Die Regel wartet, bis es an ist.</div>` : ""}${prob}${fuss ? `<div class="hint" style="margin-top:12px">${fuss}</div>` : ""}
      <label>Name</label><input data-f="lixrn" value="${esc(r.n)}" placeholder="${esc(this._liRName({ ...r, n: "" }))}" maxlength="40" autocomplete="off">
      <div class="foot2" style="margin-top:16px">${neu ? `<button class="btn2" data-act="close">Abbrechen</button>` : `<button class="btn2" data-act="lixrdelr" data-k="${esc(r.id)}">Löschen</button><button class="btn2" data-act="lixrtest" data-k="${esc(r.id)}">Testen</button>`}<button class="btn2 pri" data-act="lixrsave">${neu ? "Anlegen" : "Speichern"}</button></div></div>`;
  }
  /* Die Regel gegen den Verlauf von gestern rechnen lassen; nur, wenn sich etwas Wichtiges geändert hat */
  _liProbe(m) {
    const r = m.draft, k = JSON.stringify([r.sensors, r.cond, r.lux, r.off_min]); if (!["motion", "door"].includes(r.t) || !r.sensors.length) { m.probe = null; m.probeK = ""; return; }
    if (m.probeK === k) return; m.probeK = k;
    api.call(ID, "act", { a: "probe", rule: r }).then((d) => { if (this._modal !== m || m.probeK !== k) return; const p = (d && d.probe) || null; if (JSON.stringify(p) === JSON.stringify(m.probe || null)) return; m.probe = p; this._renderModal(); }).catch(() => {});
  }
  _liSaveRules(rules, msg) {
    const S = this._liX || {}; if (S.d) S.d = { ...S.d, rules };
    this._render();
    return api.call(ID, "set", { rules }).then((d) => { if (this._liX) { this._liX.d = d; this._liX.ts = Date.now(); } this._render(); if (msg) this._toast(msg); }).catch(() => this._toast("Speichern fehlgeschlagen"));
  }
  _lixRAct(a, b, k) {
    const m = this._modal, r = m && m.draft, D = this._liD(), rs = D.rules || [];
    const up = () => { this._renderModal(); return true; };
    if (a === "lixraus") { api.call(ID, "act", { a: "aus_lassen", id: k }).then((d) => { this._liNimm(d); this._render(); this._toast("Bleibt aus, bis der Raum leer ist"); }).catch((e) => this._toast(String((e && e.message) || "Das hat nicht geklappt").slice(0, 140))); return true; }
    if (a === "lixrnew") { if (this._admin()) { this._modal = { type: "lixrnew" }; this._renderModal(); } return true; }
    if (a === "lixrtype") { this._modal = { type: "lixredit", draft: this._liRNew(k) }; this._renderModal(); return true; }
    if (a === "lixrsugg") { const x = this._liRSugg()[Number(k)]; if (x) { const { why, ...pre } = x; void why; this._modal = { type: "lixredit", draft: this._liRNew(x.t, pre) }; this._renderModal(); } return true; }
    if (a === "lixredit") { const x = rs.find((y) => y.id === k); if (x && this._admin()) { this._modal = { type: "lixredit", draft: JSON.parse(JSON.stringify(x)) }; this._renderModal(); } return true; }
    if (a === "lixrton") { const list = rs.map((y) => (y.id === k ? { ...y, on: !y.on } : y)), y = list.find((z) => z.id === k); this._liSaveRules(list, y ? `${this._liRName(y)}: ${y.on ? "an" : "aus"}` : ""); return true; }
    if (a === "lixrpausem") { this._modal = { type: "lixrpause" }; this._renderModal(); return true; }
    if (a === "lixrpause") { this._modal = null; this._renderModal(); api.call(ID, "act", { a: "rules_pause", min: Number(k) || 0 }).then((d) => { if (this._liX) { this._liX.d = d; this._liX.ts = Date.now(); } this._render(); this._toast(Number(k) ? "Regeln pausiert" : "Regeln laufen wieder"); }).catch(() => this._toast("Das hat nicht geklappt")); return true; }
    if (a === "lixrtest") { api.call(ID, "act", { a: "rule_test", id: k }).then((d) => { if (this._liX) { this._liX.d = d; this._liX.ts = Date.now(); } this._toast("Regel getestet – siehe „Zuletzt“"); this._render(); }).catch((err) => this._toast(String((err && err.message) || "Testen hat nicht geklappt").slice(0, 140))); return true; }
    if (a === "lixrdelr") { const x = rs.find((y) => y.id === k); this._modal = null; this._renderModal(); this._liSaveRules(rs.filter((y) => y.id !== k), x ? `${this._liRName(x)} gelöscht` : ""); return true; }
    if (a === "lixrsave") {
      if (!r) return true;
      const of = this._liRSatz(r).find((x) => x.neu); if (of) { m.feld = of.f; this._toast(of.f === "sensors" ? (r.t === "door" ? "Bitte eine Tür wählen" : "Bitte einen Melder wählen") : "Bitte Lampen wählen"); return up(); }
      const i = rs.findIndex((y) => y.id === r.id), list = i < 0 ? [...rs, r] : rs.map((y) => (y.id === r.id ? r : y));
      this._modal = null; this._renderModal(); this._liSaveRules(list, i < 0 ? `${this._liRName(r)} angelegt` : "Gespeichert"); return true;
    }
    if (!r) return false;
    if (a === "lixrsens") { r.sensors = r.sensors.includes(k) ? r.sensors.filter((e) => e !== k) : [...r.sensors, k].slice(0, 6); if (!r.room && this._liAreaOf(k)) r.room = this._liAreaOf(k); return up(); }
    if (a === "lixrlm") { if (k === "all") { r.lamps = []; m.pick = false; } else { m.pick = true; if (!r.lamps.length) r.lamps = this._liRLamps({ ...r, lamps: [] }).map((x) => x.id); } return up(); }
    if (a === "lixrlamp") { r.lamps = r.lamps.includes(k) ? r.lamps.filter((e) => e !== k) : [...r.lamps, k].slice(0, 30); return up(); }
    if (a === "lixrfeld") { m.feld = m.feld === k ? "" : k; return up(); }
    if (a === "lixrset") { Object.assign(r, JSON.parse(k)); return up(); }
    return false;
  }
  _lixRPauseModal() {
    const opt = [[60, "1 Stunde"], [180, "3 Stunden"], [(() => { const d = new Date(), t = new Date(d); t.setDate(d.getDate() + 1); t.setHours(6, 0, 0, 0); return Math.round((t - d) / 60000); })(), "Bis morgen früh (6 Uhr)"], [1440 * 7, "Eine Woche (z. B. Gäste)"]];
    return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true"><div class="sh"><div><b>Regeln pausieren</b><span>Alle Regeln auf einmal – das Licht reagiert dann nicht von selbst</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="l3sgg" style="grid-template-columns:1fr">${opt.map(([v, t]) => `<button class="l3sgc" data-act="lixrpause" data-k="${v}"><i style="background:#94a3b822;color:#cbd5e1">${ic("pause", 18)}</i><span><b>${t}</b></span><span class="pl">›</span></button>`).join("")}</div></div>`;
  }
  _lixAddModal(m) {
    const st = this._hass.states, D = this._liD(), have = new Set((D.lamps || []).map((x) => x.e)), f = m.f || "neu", q = String(m.q || "").toLowerCase(), sel = new Set(m.sel || []);
    let ids = this._liAllLights().filter((e) => (f === "grp" ? Array.isArray((st[e].attributes || {}).entity_id) : f === "neu" ? !have.has(e) && !Array.isArray((st[e].attributes || {}).entity_id) : true));
    if (q) ids = ids.filter((e) => (e + " " + this._wzName(e) + " " + this._liAreaName(this._liAreaOf(e))).toLowerCase().includes(q));
    const cap = (e) => { const a = st[e].attributes || {}, md = Array.isArray(a.supported_color_modes) ? a.supported_color_modes : []; return Array.isArray(a.entity_id) ? `Gruppe · ${a.entity_id.length}` : md.some((x) => ["hs", "xy", "rgb", "rgbw", "rgbww"].includes(x)) ? "dimmbar · Farbe" : md.includes("color_temp") ? "dimmbar · Weißton" : md.some((x) => x !== "onoff") ? "dimmbar" : "nur an/aus"; };
    const nNeu = this._liAllLights().filter((e) => !have.has(e) && !Array.isArray((st[e].attributes || {}).entity_id)).length;
    const chip = (k, t) => `<button class="${f === k ? "sel" : ""}" data-act="lixaf" data-k="${k}">${t}</button>`;
    return `<div class="ov" data-act="close"></div><div class="sheet wide l3fm" role="dialog" aria-modal="true"><div class="sh"><div><b>Lampe hinzufügen</b><span>Schritt 1 von 2 · Gerät wählen</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <input data-f="lixaq" value="${esc(m.q || "")}" placeholder="Suchen: Name, Entität, Bereich …" autocomplete="off" style="margin-bottom:8px">
      <div class="seg" style="margin-bottom:8px">${chip("neu", `Noch nicht hinzugefügt (${nNeu})`)}${chip("alle", "Alle")}${chip("grp", "Gruppen")}</div>
      <div class="l3pick">${ids.map((e) => { const h = have.has(e), on = sel.has(e); return `<button class="l3pr2 ${on ? "sel" : ""} ${h ? "dim" : ""}" ${h ? "disabled" : `data-act="lixasel" data-k="${esc(e)}"`}><span class="cb">${on ? "✓" : ""}</span><span><b>${esc(this._wzName(e))}</b><small>${esc(e)} · ${esc(this._liAreaOf(e) ? this._liAreaName(this._liAreaOf(e)) : "kein Bereich")}${h ? " · schon hinzugefügt" : ""}</small></span><span class="l3tag ${cap(e) === "nur an/aus" ? "w" : ""}">${cap(e)}</span>${h ? "" : `<span class="ibtn" data-act="lixtest" data-k="${esc(e)}" title="Kurz blinken lassen" role="button">${ic("lamp", 16)}</span>`}</button>`; }).join("") || `<div class="mut sm" style="padding:12px">Keine passende Lampe.</div>`}</div>
      <div class="hint">Das Lampen-Symbol rechts lässt eine Lampe kurz blinken – so findest du heraus, welche „H70D1“ welche ist. Gruppen zählen als <b>eine</b> Lampe.</div>
      <div class="foot2" style="margin-top:12px"><button class="btn2" data-act="close">Abbrechen</button>${sel.size > 1 ? `<button class="btn2" data-act="lixaall">Alle ${sel.size} mit Vorschlag hinzufügen</button>` : ""}<button class="btn2 pri" data-act="lixanext" ${sel.size ? "" : "disabled"}>Weiter${sel.size ? ` (${sel.size})` : ""}</button></div></div>`;
  }
  _liSaveLamps(lamps, extra, msg) {
    const S = this._liX || {}; if (S.d) S.d = { ...S.d, lamps, ...(extra || {}) };
    this._render(); if (this._modal) this._renderModal();
    return api.call(ID, "set", { lamps, ...(extra || {}) }).then((d) => { if (this._liX) { this._liX.d = d; this._liX.ts = Date.now(); } this._render(); if (msg) this._toast(msg); }).catch(() => this._toast("Speichern fehlgeschlagen"));
  }
  _liRefresh() { if (this._liX) this._liX.ts = 0; setTimeout(() => { this._liD(); }, 300); }
  _liNewCfg(e) { const st = this._hass.states[e], nm = (st && st.attributes.friendly_name) || e; return { e, n: "", room: "", k: L_GUESS(nm), alloff: true }; }
  _liHold() {
    const sr = this.shadowRoot; if (!sr || this._liHoldOn) return; this._liHoldOn = true;
    const end = () => { clearTimeout(this._liHT); this._liHS = null; };
    sr.addEventListener("pointerdown", (e) => { const g = e.target.closest && e.target.closest("[data-lhold]"); if (!g) return; this._liHS = { x: e.clientX, y: e.clientY }; clearTimeout(this._liHT);
      this._liHT = setTimeout(() => { this._liHeld = Date.now(); this._modal = { type: "lixdet", id: g.dataset.lhold }; this._renderModal(); try { navigator.vibrate && navigator.vibrate(12); } catch (_) {} }, 520); }, true);
    sr.addEventListener("pointermove", (e) => { if (this._liHS && Math.hypot(e.clientX - this._liHS.x, e.clientY - this._liHS.y) > 8) end(); }, true);
    ["pointerup", "pointercancel", "pointerleave"].forEach((t) => sr.addEventListener(t, end, true));
    sr.addEventListener("contextmenu", (e) => { const g = e.target.closest && e.target.closest("[data-lhold]"); if (!g) return; e.preventDefault(); end(); this._liHeld = Date.now(); this._modal = { type: "lixdet", id: g.dataset.lhold }; this._renderModal(); }, true);
  }
  _lixAct(a, b) {
    const k = b.dataset.k, rooms = this._liRooms();
    if (a === "lixopen") { this._modal = { type: "lixset" }; this._renderModal(); return; }
    if (a === "lixsets") { if (this._modal && this._modal.type === "lixset") this._modal.seite = k; else this._modal = { type: "lixset", seite: k }; this._renderModal(); return; }
    if (a === "lixraum") { this._modal = { type: "lixraum", k }; this._renderModal(); return; }
    if (a === "lixgo") { this._modal = null; this._renderModal(); this._raGo(k); return; }
    if (a === "lixrneu") { if (!this._admin()) return; this._modal = { type: "lixredit", draft: this._liRNew("motion", { room: k, sensors: this._liMotionSensors().filter((e) => this._liAreaOf(e) === k).slice(0, 6) }) }; this._renderModal(); return; }
    if (a === "lixdet") { this._modal = { type: "lixdet", id: k }; this._renderModal(); return; }
    if (a === "lixalloff") { this._modal = { type: "lixoff" }; this._renderModal(); return; }
    if (a === "lixalloffgo") { const ids = this._liLamps().filter((x) => x.on && !(x.cfg && x.cfg.alloff === false)).map((x) => x.id); this._modal = null; this._renderModal(); if (ids.length) this._liSwitch(ids, false); this._toast("Alle Lampen werden ausgeschaltet"); return; }
    if (a === "lixsw") { const x = this._liLamps().find((y) => y.id === k); if (x) this._liSwitch([k], !x.on).then(() => this._liRefresh()); return; }
    if (a === "lixroom") { const r = rooms.find((y) => y.k === k); if (r) this._liSwitch((r.on.length ? r.on : r.lamps.filter((x) => !x.un)).map((x) => x.id), !r.on.length); return; }
    if (a === "lixroomoff") { const r = rooms.find((y) => y.k === k); if (r && r.on.length) this._liSwitch(r.on.map((x) => x.id), false); return; }
    if (a === "lixskn") { if (this._admin()) { this._liSaveSz(this._liSz().map((z) => (z.id === k ? { ...z, kn: !z.kn } : z))); if (this._modal) this._renderModal(); } return; }
    if (a.startsWith("lixs") && this._lixSzAct(a, k)) return;
    if (a === "lixcol") {
      const m = this._modal, r = m && m.type === "lixraum" && rooms.find((y) => y.k === m.k); if (!m || (m.type !== "lixdet" && !r)) return;
      const C = r ? r.lamps.filter((x) => x.col && !x.un) : [], d = { entity_id: r ? (C.some((x) => x.on) ? C.filter((x) => x.on) : C).map((x) => x.id) : m.id }; if (b.dataset.kel) d.color_temp_kelvin = +b.dataset.kel; else if (b.dataset.rgb) d.rgb_color = b.dataset.rgb.split(",").map(Number); this._liCall("light", "turn_on", d); return; }
    if (a === "lixhrs") { this._liSave({ hours: +k }); return; }
    if (a === "lixnacht") { if (!this._admin()) return; const q = this._liD().ruhe || ["22:00", "06:30"]; this._liPref({ nacht: k === "eigen" ? { von: q[0], bis: q[1] } : { von: "", bis: "" } }); return; }
    if (a === "lixan") { if (!this._admin()) return; const cur = this._liPrefs().an || []; this._liPref({ an: cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k] }); return; }
    if (a === "lixausr") { if (!this._admin()) return; const c = this._liPrefs().aus || []; this._liPref({ aus: c.includes(k) ? c.filter((x) => x !== k) : [...c, k] }); return; }
    if (a === "lixhide") { const h = this._liLay().hidden; this._liSave({ hidden: h.includes(k) ? h.filter((x) => x !== k) : [...h, k] }); return; }
    if ((a === "lixsw" || a === "lixroom") && this._liHeld && Date.now() - this._liHeld < 700) return;   /* nach langem Drücken nicht zusätzlich schalten */
    if (a === "lixtab") { if (k === "lampen") { this._modal = { type: "lixset", seite: "lampen" }; this._renderModal(); return; } this._liTab = ["auto", "szenen"].includes(k) ? k : "raeume"; this._render(); return; }
    if (a.startsWith("lixr") && this._lixRAct(a, b, k)) return;
    if (a === "lixmig") {   /* Umstieg auf „Meine Lampen“ */
      if (!this._admin()) return;
      if (k === "later") { this._liSaveLamps(this._liD().lamps || [], { mode: "auto" }, "Alles bleibt wie bisher – umstellen kannst du jederzeit in den Einstellungen unter „Lampen“"); return; }
      if (k === "pick") { this._liSaveLamps(this._liD().lamps || [], { mode: "mine" }); this._modal = { type: "lixadd", f: "neu", sel: [] }; this._renderModal(); return; }
      const st = this._hass.states;
      const lamps = this._liAllLights().filter((e) => !Array.isArray((st[e].attributes || {}).entity_id)).map((e) => { return this._liNewCfg(e); });
      this._liSaveLamps(lamps, { mode: "mine" }, `${lamps.length} Lampen übernommen`); return;
    }
    if (a === "lixadd") { if (this._admin()) { this._modal = { type: "lixadd", f: "neu", sel: k === "new" ? this._liNewLamps() : [] }; this._renderModal(); } return; }
    if (a === "lixaf") { const m = this._modal; if (m && m.type === "lixadd") { m.f = k; this._renderModal(); } return; }
    if (a === "lixasel") { const m = this._modal; if (m && m.type === "lixadd") { const s2 = new Set(m.sel || []); if (s2.has(k)) s2.delete(k); else s2.add(k); m.sel = [...s2]; this._renderModal(); } return; }
    if (a === "lixanext") { const m = this._modal; if (!m || !(m.sel || []).length) return; if (m.sel.length === 1) { this._modal = { type: "lixedit", k: m.sel[0], from: "add" }; this._renderModal(); return; } this._act("lixaall", b); return; }
    if (a === "lixaall") { const m = this._modal; if (!m) return; const add = (m.sel || []).map((e) => this._liNewCfg(e)), cur = this._liD().lamps || []; this._modal = null; this._renderModal(); this._liSaveLamps([...cur, ...add], { mode: "mine" }, `${add.length} Lampen hinzugefügt – Name und Raum änderst du je Lampe`); return; }
    if (a === "lixign") { const D = this._liD(); this._liSaveLamps(D.lamps || [], { ignored: [...(D.ignored || []), ...this._liNewLamps()] }, "Ausgeblendet – über „Lampe hinzufügen“ → „Alle“ findest du sie wieder"); return; }
    if (a === "lixedit") { if (this._admin()) { this._modal = { type: "lixedit", k }; this._renderModal(); } return; }
    if (a === "lixek") { const m = this._modal; if (m && m.draft) { m.draft.k = k; this._renderModal(); } return; }
    if (a === "lixeao") { const m = this._modal; if (m && m.draft) { m.draft.alloff = m.draft.alloff === false; this._renderModal(); } return; }
    if (a === "lixesave") {
      const m = this._modal; if (!m || !m.draft) return;
      const cur = (this._liD().lamps || []).filter((x) => x.e !== m.k), i = (this._liD().lamps || []).findIndex((x) => x.e === m.k), isNew = i < 0;
      const list = isNew ? [...cur, m.draft] : [...cur.slice(0, i), m.draft, ...cur.slice(i)];
      this._modal = null; this._renderModal(); this._liSaveLamps(list, { mode: "mine" }, isNew ? `${m.draft.n || this._wzName(m.k)} hinzugefügt` : "Gespeichert"); return;
    }
    if (a === "lixedel") { const D = this._liD(); this._modal = null; this._renderModal(); this._liSaveLamps((D.lamps || []).filter((x) => x.e !== k), { ignored: [...(D.ignored || []), k] }, `${this._wzName(k)} entfernt`); return; }
    if (a === "lixtest") { api.call(ID, "act", { a: "test", e: k }).then(() => this._toast(`${this._wzName(k)} blinkt`)).catch((err) => { this._toast(`${this._wzName(k)}: Testen hat nicht geklappt – ${String((err && err.message) || "").slice(0, 120)}`); this._liRefresh(); }); return; }
    if (a === "lixmode") { if (!this._admin()) return; if (k === "mine" && !(this._liD().lamps || []).length) { this._modal = null; this._renderModal(); this._act("lixmig", { dataset: { k: "pick" } }); return; } this._liSaveLamps(this._liD().lamps || [], { mode: k === "mine" ? "mine" : "auto" }); return; }
  }
  _lixChange(t) {
    const f = t.dataset.f, k = t.dataset.k, v = t.value || "";
    if (f === "lixrn") { const m = this._modal; if (m && m.draft) m.draft.n = String(v).slice(0, 40); return true; }
    if (f === "lixroffz") { const m = this._modal; if (m && m.draft && /^\d\d:\d\d$/.test(v)) { m.draft.off = v; this._renderModal(); } return true; }
    if (f === "lixrroom") { const m = this._modal; if (m && m.draft) { m.draft.room = v; if (!m.pick) m.draft.lamps = []; this._renderModal(); } return true; }
    if (f === "lixen") { const m = this._modal; if (m && m.draft) m.draft.n = String(v).slice(0, 40); return true; }
    if (f === "lixer") { const m = this._modal; if (m && m.draft) m.draft.room = v; return true; }
    if (f === "lixaq") { const m = this._modal; if (m && m.type === "lixadd") { m.q = v; this._renderModal(); } return true; }
    if (f.startsWith("lixsz")) return this._lixSzFeld(f, k, v);
    if (f === "lixnz") { const n = { ...(this._liPrefs().nacht || {}), [k]: v }; if (/^\d\d:\d\d$/.test(v) && n.von !== n.bis) this._liPref({ nacht: n }); else { this._toast("Bitte zwei verschiedene Uhrzeiten angeben"); this._renderModal(); } return true; }
    if (f === "lixbr") { const r = this._liRooms().find((y) => y.k === k), p = Math.max(1, Math.min(100, Math.round(Number(v)))); if (r && r.dim.length) { const an = r.dim.filter((x) => x.on); this._liSwitch((an.length ? an : r.dim).map((x) => x.id), true, { brightness_pct: p }); } return true; }   /* alles aus: der Regler schaltet ein */
    if (f === "lixlbr") { this._liSwitch([k], true, { brightness_pct: Math.max(1, Math.min(100, Math.round(Number(v)))) }); return true; }
    if (f === "lixrkel") { const r = this._liRooms().find((y) => y.k === k), C = r ? r.lamps.filter((x) => x.ct && !x.un) : [], an = C.filter((x) => x.on); if (C.length) this._liCall("light", "turn_on", { entity_id: (an.length ? an : C).map((x) => x.id), color_temp_kelvin: Math.round(Number(v)) }); return true; }
    if (f === "lixdbr") { const m = this._modal; if (m && m.type === "lixdet") this._liCall("light", "turn_on", { entity_id: m.id, brightness_pct: Math.max(1, Math.min(100, Math.round(Number(v)))) }); return true; }
    if (f === "lixkel") { const m = this._modal; if (m && m.type === "lixdet") this._liCall("light", "turn_on", { entity_id: m.id, color_temp_kelvin: Math.round(Number(v)) }); return true; }
    return false;
  }
  _lixDetNew(x) {
    const sw = this._liSwatches(x), c = hex(x.rgb), pct = x.on ? (x.dim ? x.br : 100) : 0, R = 54, L = 2 * Math.PI * R;
    const kv = x.kel || Math.round((x.kmin + x.kmax) / 2), kp = Math.max(0, Math.min(100, (kv - x.kmin) / Math.max(1, x.kmax - x.kmin) * 100));
    return `<style>${CSS}</style><div class="ov" data-act="close"></div><div class="sheet l3det" role="dialog" aria-modal="true"><div class="sh"><div><b>${esc(x.name)}</b><span>${esc(this._liAreaName(x.area))} · ${x.un ? "nicht erreichbar" : x.on ? `an seit ${this._liDur(x.since)}` : "aus"}</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="vrow"><span>Lampe</span><button class="sw ${x.on ? "on" : ""}" data-act="lixsw" data-k="${esc(x.id)}" aria-pressed="${x.on}" aria-label="${esc(x.name)} ${x.on ? "ausschalten" : "einschalten"}"></button></div>
      <svg class="ring" viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="${R}" fill="none" stroke="color-mix(in srgb,var(--primary-text-color) 10%,transparent)" stroke-width="12"/>${x.on ? `<circle cx="70" cy="70" r="40" fill="${c}" opacity=".18"/><circle cx="70" cy="70" r="${R}" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(L * pct / 100).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 70 70)"/>` : ""}<text x="70" y="74" text-anchor="middle" font-size="24" font-weight="700" fill="currentColor">${x.on ? pct + " %" : "aus"}</text><text x="70" y="92" text-anchor="middle" font-size="10" fill="var(--mut)">Helligkeit</text></svg>
      ${x.dim ? `<div class="l3bar" style="--g:${c}"><span class="mut sm">${ic("sun", 14)}</span><input type="range" min="1" max="100" value="${x.on ? x.br : 50}" data-f="lixdbr" aria-label="Helligkeit"></div>` : `<div class="mut sm" style="margin:8px 0;text-align:center">Diese Lampe kann nur ein- und ausgeschaltet werden.</div>`}
      ${x.ct ? `<div class="lsec">${ic("thermo", 15)}Weißton<span class="mut sm" style="margin-left:auto">${x.on && x.mode === "color_temp" && x.kel ? x.kel + " K" : "warm bis kalt"}</span></div><div class="l3kel"><div class="grad"></div>${x.on && x.mode === "color_temp" ? `<span class="mk" style="left:${kp.toFixed(1)}%;background:${c}"></span>` : ""}<input type="range" min="${x.kmin}" max="${x.kmax}" step="100" value="${kv}" data-f="lixkel" aria-label="Weißton"></div>` : ""}
      ${sw.length ? `<div class="lsec">${ic("palette", 15)}Lichtfarbe</div><div class="lixsw">${sw.map((s) => `<button class="lixc ${s.on ? "on" : ""}" style="background:${s.bg}" data-act="lixcol" ${s.d} aria-label="${esc(s.t)}" aria-pressed="${!!s.on}" title="${esc(s.t)}"></button>`).join("")}</div>` : ""}
      <div class="l3kv"><div><small>Heute an</small><b>${fmtH(x.today)} Std.</b></div><div><small>${x.on ? "An seit" : "Zustand"}</small><b>${x.on ? new Date(Date.now() - x.since).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) + " Uhr" : x.un ? "offline" : "aus"}</b></div></div>
      <div class="foot2" style="margin-top:12px"><button class="btn2 pri" data-act="close">Fertig</button></div></div>`;
  }
  _lixModal() {
    const m = this._modal, adm = this._admin();
    if (m.type === "lixedit") return this._lixEditModal(m);
    if (m.type === "lixrnew") return this._lixRNewModal();
    if (m.type === "lixredit") return this._lixREditModal(m);
    if (m.type === "lixrpause") return this._lixRPauseModal();
    if (m.type === "lixadd") return this._lixAddModal(m);
    if (m.type === "lixszene") return this._lixSzModal(m);
    if (m.type === "lixraum") return this._lixRaumModal(m);
    if (m.type === "lixoff") {
      const n = this._liLamps().filter((x) => x.on).length;
      return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true"><div class="sh"><div><b>Alle Lampen ausschalten?</b><span>Modul 18 · Licht & Lampen</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
        <div class="mut sm">${n ? `${n} ${n === 1 ? "Lampe ist" : "Lampen sind"} an und ${n === 1 ? "wird" : "werden"} jetzt ausgeschaltet. Das gilt für alle Räume, auch ausgeblendete.` : "Es ist keine Lampe an."}</div>
        <div class="foot2" style="margin-top:12px"><button class="btn2" data-act="close">Abbrechen</button><button class="btn2 pri" data-act="lixalloffgo" ${n ? "" : "disabled"}>Alle aus</button></div></div>`;
    }
    if (m.type === "lixdet") {
      const x = this._liLamps().find((y) => y.id === m.id); if (!x) return `<div class="ov" data-act="close"></div><div class="sheet"><div class="sh"><div><b>Lampe nicht gefunden</b></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div></div>`;
      return this._lixDetNew(x);
    }
    return this._lixSetModal(m);
  }
  };
  return {
    id: "licht", mixin: Mixin, settings: true, settingsTxt: "Lampen, Räume, Knöpfe, Nachtzeit, Hinweis bei vergessenem Licht",
    page: (p) => (p._n2LiAn && p._n2LiAn() && p._n2LiPage ? p._n2LiPage() : p._modHeroFor("li") + p._liPage()),   /* next2: Hülle der Schablone */
    act: (p, a, el) => { if (a === "settings") p._act("lixopen", el); },
    search: [
      { id: "auto", t: "Licht: Vergessenes Licht von selbst aus", k: "licht automatisch ausschalten vergessen raum", h: "In welchen Räumen vergessenes Licht von selbst ausgeht." },
      { id: "scenes", t: "Licht: Szenen als Knopf", k: "licht lampe szene gute nacht ankommen gemütlich knopf", h: "Welche Szenen oben auf der Seite als Knopf stehen." },
      { id: "long", t: "Licht: Hinweis bei langem Licht", k: "licht lange an hinweis leer raum vergessen handy meldung", h: "Hinweis, wenn Licht lange brennt, auch aufs Handy." },
      { id: "nacht", t: "Licht: Nachtzeit", k: "licht nacht nachts gedimmt uhrzeit ruhezeit", h: "Ab wann Regeln die Helligkeit für nachts nehmen." },
      { id: "lampen", t: "Licht: Lampen", k: "licht lampe hinzufügen name raum entfernen", h: "Welche Lampen Modul 18 kennt, mit Name und Raum." },
    ],
  };
};
