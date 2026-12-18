/* Tablet-Startseite · Farb-Kacheln (Variante A „Szene + Daten“): Modulkacheln, Räume nach Temperatur, Hinweise mit Restzeit, „Mehr“-Karten.
   Gilt nur im Tablet-Modus und in der neuen Optik (Klassen nk, tc). Hochkant und auf kleinen Bildschirmen (.port, .short) kompakt. */
const CSS_TM2K = `
/* Modulkachel: Szene oben, Inhalt unten, Leuchtstrich */
.tm2t.nk{padding:0;gap:0;justify-content:flex-start;align-items:stretch;border:1px solid color-mix(in srgb,var(--c1) 42%,var(--line));box-shadow:0 8px 22px -10px color-mix(in srgb,var(--c1) 60%,transparent)}
.tm2t.nk.z-warn,.tm2t.nk.z-hint{border-color:color-mix(in srgb,var(--zc) 70%,transparent)}
.tm2tb{position:relative;flex:0 0 40%;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden;background:radial-gradient(circle at 84% 14%,rgba(255,255,255,.38),transparent 42%),radial-gradient(circle at 8% 120%,rgba(0,0,0,.28),transparent 58%),linear-gradient(135deg,var(--c1),var(--c2))}
.tm2t.nk .tm2tp{position:relative;z-index:1;height:78%;max-height:88px;aspect-ratio:1;display:grid;place-items:center;padding:6px;border-radius:20px;background:rgba(10,12,16,.26);border:1px solid rgba(255,255,255,.28);color:#fff;flex:none}
.tm2t.nk .tm2tp svg{display:block;width:100%;height:100%;max-height:none}
.tm2w{position:absolute;left:0;right:0;bottom:-1px;width:100%;height:28%}.tm2w path{fill:var(--card)}
.tm2zd{position:absolute;z-index:2;left:11px;top:11px;width:10px;height:10px;border-radius:50%;background:var(--zc);box-shadow:0 0 0 2px rgba(255,255,255,.85),0 0 12px var(--zc)}
.tm2t.nk.z-off .tm2zd{display:none}
.tm2t.nk .tm2tb em{z-index:2;top:9px;right:10px;padding:2px 8px;border-radius:999px;background:rgba(0,0,0,.4);color:#fff;letter-spacing:.1em}
.tm2tx{flex:1;min-height:0;min-width:0;display:flex;flex-direction:column;gap:1px;padding:2px 14px 10px}
.tm2t.nk .tm2tx b{font-size:.95rem;font-weight:600;opacity:.9}
.tm2tv{flex:none;font-size:clamp(1.7rem,2.6vw,2.4rem);font-weight:800;letter-spacing:-.02em;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tm2t.nk .tm2tv small{display:inline;margin-left:.3em;font-size:.5em;font-weight:600;letter-spacing:0;color:color-mix(in srgb,var(--c1) 78%,currentColor);-webkit-line-clamp:unset}
.tm2tv.tx{font-size:clamp(1.05rem,1.7vw,1.4rem);font-weight:700;letter-spacing:0;white-space:normal;line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.tm2t.nk:not(.z-off) .tm2tx>small{font-size:.82rem;color:var(--zc)}
.tm2g{flex:none;margin-top:auto;height:8px;border-radius:999px;background:color-mix(in srgb,currentColor 12%,transparent);overflow:hidden}
.tm2g i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--c1),var(--c2))}
.tm2sp{flex:none;margin-top:auto;height:26px;display:flex;align-items:flex-end;gap:4px}
.tm2sp i{flex:1;border-radius:3px 3px 1px 1px;background:linear-gradient(180deg,var(--c1),var(--c2));opacity:.9}
.tm2ts{flex:none;height:5px;background:linear-gradient(90deg,var(--c1),var(--c2));box-shadow:0 0 14px color-mix(in srgb,var(--c1) 70%,transparent)}
.tm2t.nk.z-off{filter:saturate(.55)}
.tm2t.nk.dev{filter:saturate(.62)}
.tm2t.nk.dev .tm2tb::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(135deg,rgba(0,0,0,.14) 0 6px,transparent 6px 12px)}
/* Hochkant und kleine Bildschirme: Symbol links auf Farbfläche, Text rechts */
.tm2.port .tm2t.nk,.tm2.short .tm2t.nk{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;align-content:stretch;align-items:stretch;column-gap:0}
.tm2.port .tm2t.nk .tm2tb,.tm2.short .tm2t.nk .tm2tb{grid-row:1;width:84px;flex:none}
.tm2.port .tm2t.nk .tm2tp,.tm2.short .tm2t.nk .tm2tp{grid-row:auto;height:58px;width:58px;max-height:none;padding:4px}
.tm2.port .tm2t.nk .tm2tx,.tm2.short .tm2t.nk .tm2tx{grid-row:1;justify-content:center;padding:6px 12px}
.tm2.port .tm2t.nk .tm2ts,.tm2.short .tm2t.nk .tm2ts{grid-column:1/-1;grid-row:2}
.tm2.port .tm2t.nk .tm2tb em,.tm2.short .tm2t.nk .tm2tb em{top:auto;bottom:5px;left:4px;right:4px;padding:2px 0;text-align:center;font-size:.54rem;letter-spacing:.03em}
.tm2.port .tm2w,.tm2.short .tm2w,.tm2.port .tm2g,.tm2.short .tm2g,.tm2.port .tm2sp,.tm2.short .tm2sp{display:none}
.tm2.port .tm2tv,.tm2.short .tm2tv{font-size:1.45rem}.tm2.port .tm2tv.tx,.tm2.short .tm2tv.tx{font-size:1rem}
.tm2.sz-large .tm2t.nk .tm2tx b{font-size:1.15rem}.tm2.sz-xl .tm2t.nk .tm2tx b{font-size:1.3rem}

/* Räume oben: Farbe nach Temperatur */
.mqhb{display:none}
.mqstrip .mqtile.tc{position:relative;overflow:hidden;border:1px solid color-mix(in srgb,var(--t) 38%,var(--line));background:linear-gradient(135deg,color-mix(in srgb,var(--t) 24%,var(--card)),var(--card) 78%)}
.mqstrip .mqtile.tc::before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,var(--t),transparent)}
.mqstrip .mqtile.tc small{color:color-mix(in srgb,var(--t) 60%,var(--mut))}
.mqstrip .mqtile.tc b{color:var(--t);text-shadow:0 0 18px color-mix(in srgb,var(--t) 45%,transparent)}
.mqstrip .mqtile.own.tc{box-shadow:0 0 0 1px color-mix(in srgb,var(--t) 70%,transparent)}
.mqstrip .mqtile.tc>span{display:flex;align-items:center;gap:7px}
.mqstrip .mqhb{display:block;flex:0 1 84px;height:4px;border-radius:999px;background:color-mix(in srgb,currentColor 14%,transparent);overflow:hidden}
.mqstrip .mqhb u{display:block;height:100%;border-radius:999px;background:#60a5fa;text-decoration:none}
.mqstrip .mqtile.tc em{position:absolute;top:10px;right:10px;min-height:0;padding:2px 9px;border-radius:999px;font-weight:700;color:#fff;box-shadow:0 0 12px rgba(251,146,60,.5)}
.mqstrip .mqtile.tc em.tl{background:#fb923c}.mqstrip .mqtile.tc em.pk{background:#f472b6;box-shadow:0 0 12px rgba(244,114,182,.5)}
.mqstrip .mqtile.tc em:empty{display:none}

/* Hinweise: Farbfläche nach Zustand, Restzeit bei amtlichen Warnungen */
.tm2h1.nk{background:linear-gradient(135deg,color-mix(in srgb,var(--zc) 14%,var(--card)),var(--card) 80%);border-color:color-mix(in srgb,var(--zc) 32%,var(--line))}
.tm2h1.nk.z-hint,.tm2h1.nk.z-warn{background:linear-gradient(135deg,color-mix(in srgb,var(--zc) 24%,var(--card)),var(--card) 82%);border-color:color-mix(in srgb,var(--zc) 58%,var(--line))}
.tm2h1.nk .tm2hp{width:48px;height:48px;border-radius:50%;background:color-mix(in srgb,var(--zc) 24%,transparent);box-shadow:0 0 16px color-mix(in srgb,var(--zc) 32%,transparent)}
.tm2hr{display:block;height:5px;margin:7px 0 3px;border-radius:999px;background:color-mix(in srgb,currentColor 12%,transparent);overflow:hidden}
.tm2hr i{display:block;height:100%;border-radius:999px;background:var(--zc)}
.tm2hx small.tm2hl2{display:block;font-size:.76rem}

/* Tagesbogen der Sonne (Schnee in Hellblau); hochkant und auf kleinen Bildschirmen ausgeblendet */
.tm2sun{--sc:#fbbf24;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:2px;padding:10px 14px 8px;border-radius:18px;border:1px solid color-mix(in srgb,var(--sc) 40%,var(--line));background:linear-gradient(135deg,color-mix(in srgb,var(--sc) 20%,var(--card)),var(--card) 82%)}
.tm2sun.snow{--sc:#7dd3fc}
.tm2sun .sh{display:flex;align-items:center;justify-content:space-between;font-weight:700;font-size:.95rem}
.tm2sun .sh em{font-style:normal;font-size:.62rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:2px 9px;border-radius:999px;background:var(--sc);color:#10131a}
.tm2sun svg.arc{flex:1;min-height:0;width:100%;color:inherit}
.tm2sun .mid{text-align:center;font-size:.8rem;font-weight:600;color:var(--sc)}
.tm2sun .ft{display:flex;justify-content:space-between;font-size:.78rem;color:var(--mut)}
.tm2.port .tm2sun,.tm2.short .tm2sun{display:none}

/* „Mehr“: Symbol auf Farbfläche */
.tm2m.nk>svg{box-sizing:content-box;padding:7px;border-radius:15px;background:linear-gradient(135deg,var(--c1),var(--c2));border:1px solid rgba(255,255,255,.3);color:#fff}
.tm2m.nk{border-color:color-mix(in srgb,var(--c1) 30%,var(--line))}
`;
