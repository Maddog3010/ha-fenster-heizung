/* Tikko im Tablet-Modus: Leisten-Symbol, Auswahl, PIN, Kinder- und Elternansicht; Einstellungen → Familie · Tikko */
const CSS_TK = `
.tm2rail .tmdk.tktk,.tm2dock .tmdk.tktk{position:relative}
.tmdk.tktk img{width:40px;height:40px;object-fit:contain;display:block;border-radius:12px;pointer-events:none}
.tm2.port .tmdk.tktk img{width:34px;height:34px}
.tkbadge{position:absolute;right:7px;top:6px;min-width:22px;height:22px;padding:0 6px;border-radius:99px;background:#fbbf24;color:#2b1a00;font:800 .8rem/22px var(--sw-schrift,inherit);font-style:normal;text-align:center;box-shadow:0 0 0 2px rgba(0,0,0,.35)}
.tkw{display:flex;flex-direction:column;gap:14px;min-height:100%;padding:2px 2px 12px;color:var(--primary-text-color)}
.tkw small,.tkw .tkfoot{color:var(--secondary-text-color)}
.tkh{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.tkh h2{margin:0;font-size:1.55rem;line-height:1.15}.tkh small{display:block;margin-top:2px;font-size:.95rem}
.tkgr{flex:1 1 0}
.tkh3{margin:6px 0 -4px;font-size:1.05rem;font-weight:700;color:var(--secondary-text-color)}
.tkchip{display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:99px;background:color-mix(in srgb,var(--primary-text-color) 11%,transparent);font-size:.9rem;white-space:nowrap}
.tkbtn{min-height:52px;padding:0 20px;border-radius:15px;border:1px solid color-mix(in srgb,var(--primary-text-color) 22%,transparent);background:color-mix(in srgb,var(--primary-text-color) 11%,transparent);color:inherit;font:inherit;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;-webkit-tap-highlight-color:transparent}
.tkbtn:active{transform:scale(.97)}.tkbtn:disabled{opacity:.5}
.tkbtn.ok{background:#2ccb93;border-color:transparent;color:#04261b}.tkbtn.gross{min-height:62px;font-size:1.15rem;width:100%}
.tkerr{padding:10px 14px;border-radius:12px;background:color-mix(in srgb,#f87171 22%,transparent);border:1px solid color-mix(in srgb,#f87171 55%,transparent);font-weight:600}.tkerr.leer{visibility:hidden}
.tkleer{margin:auto;text-align:center;padding:30px 10px;display:flex;flex-direction:column;gap:8px;align-items:center}.tkleer b{font-size:1.35rem}
.tkwahl{display:flex;flex-wrap:wrap;gap:20px;justify-content:center;align-content:center;flex:1}
.tkp{width:min(190px,28%);min-width:140px;padding:16px 10px 14px;border-radius:24px;border:1px solid color-mix(in srgb,var(--primary-text-color) 18%,transparent);background:color-mix(in srgb,var(--primary-text-color) 8%,transparent);color:inherit;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:7px;-webkit-tap-highlight-color:transparent}
.tkp:active{transform:scale(.97)}.tkp b{font-size:1.25rem}.tkp small{display:flex;gap:4px;align-items:center}
.tkav{width:88px;height:88px;border-radius:28px;background:var(--c);display:grid;place-items:center;font-size:3rem;box-shadow:inset 0 -6px 14px rgba(0,0,0,.18),0 6px 14px rgba(0,0,0,.2)}
.tkdots{display:flex;gap:14px;justify-content:center;margin:2px 0}.tkdots i{width:16px;height:16px;border-radius:50%;border:2px solid var(--primary-text-color)}.tkdots i.f{background:var(--primary-text-color)}
.tkpad{display:grid;grid-template-columns:repeat(3,minmax(76px,96px));gap:10px;justify-content:center}
.tkkey{height:62px;border-radius:16px;border:1px solid color-mix(in srgb,var(--primary-text-color) 20%,transparent);background:color-mix(in srgb,var(--primary-text-color) 11%,transparent);color:inherit;font:700 1.5rem inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.tkkey:active{transform:scale(.95)}.tkkey.ok{background:#2ccb93;color:#04261b;border-color:transparent;font-size:1.2rem}.tkkey:disabled{opacity:.5}
.tkfoot{margin-top:auto;display:flex;justify-content:space-between;gap:12px;font-size:.88rem;padding-top:6px}
.tkgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
.tkk{padding:14px;border-radius:22px;border:1px solid color-mix(in srgb,var(--primary-text-color) 18%,transparent);background:color-mix(in srgb,var(--primary-text-color) 9%,transparent);display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}
.tkk b{font-size:1.12rem;line-height:1.2}.tkk.frei{border-style:dashed}
.tkem{font-size:2.6rem;line-height:1}.tkb{display:block;width:1em;height:1em;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,.28))}.tkz .tkem{font-size:2rem}
.tkwarte{display:flex;gap:8px;align-items:center;padding:10px 14px;border-radius:14px;background:color-mix(in srgb,#f5a524 20%,transparent)}
.tkst{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:4px}
.tkstp{display:inline-flex;gap:5px;align-items:center;min-height:38px;padding:0 12px;border-radius:99px;border:1px solid color-mix(in srgb,var(--primary-text-color) 22%,transparent);background:transparent;color:inherit;font:inherit;font-size:.88rem;cursor:pointer}
.tkstp.ok{background:color-mix(in srgb,#2ccb93 30%,transparent);text-decoration:line-through}
.tktabs{display:flex;gap:8px;flex-wrap:wrap}.tktabs button{min-height:46px;padding:0 18px;border-radius:99px;border:0;background:color-mix(in srgb,var(--primary-text-color) 11%,transparent);color:inherit;font:inherit;font-weight:700;cursor:pointer}
.tktabs button.sel{background:var(--primary-text-color);color:var(--card-background-color,#111)}
.tkliste{display:flex;flex-direction:column;gap:10px}
.tkz{display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;padding:12px 14px;border-radius:20px;border:1px solid color-mix(in srgb,var(--primary-text-color) 16%,transparent);background:color-mix(in srgb,var(--primary-text-color) 8%,transparent)}
.tkz.pruefen{border-color:color-mix(in srgb,#f5a524 60%,transparent)}
.tkzt{display:flex;flex-direction:column;gap:2px;min-width:0}.tkzt b{font-size:1.1rem}.tkzt small{font-size:.88rem}
.tkact{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end}.tkact .tkbtn{min-height:48px}.tkhin{max-width:150px;text-align:right}
@media (max-width:700px){.tkz{grid-template-columns:auto 1fr}.tkact{grid-column:1/-1;justify-content:stretch}.tkact .tkbtn{flex:1}.tkp{width:42%}}
/* Einstellungen */
.tkfeld{display:flex;flex-direction:column;gap:6px;padding:4px 2px}.tkfeld label{font-weight:700;margin-top:6px}
.tkfeld input{height:46px;padding:0 12px;border-radius:12px;border:1px solid var(--line,rgba(128,128,128,.4));background:transparent;color:inherit;font:inherit}
.tkbtns{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.tkbtns .warn{background:#f5a524;color:#281400}
.tkmsg{min-height:1.4em;margin-top:4px;font-weight:600}.tkmsg.ok{color:#2ccb93}.tkmsg.er{color:#f87171}
.tksw{width:100%;text-align:left}.tksw:disabled{opacity:.6}
.tktog{width:44px;height:26px;border-radius:99px;background:color-mix(in srgb,currentColor 25%,transparent);position:relative;flex:none;margin-left:auto}
.tktog:after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .15s}
.tktog.an{background:#2ccb93}.tktog.an:after{transform:translateX(18px)}
.tkseg{display:inline-flex;gap:4px;margin-left:auto}.tkseg button{min-height:38px;padding:0 12px;border-radius:99px;border:1px solid var(--line,rgba(128,128,128,.4));background:transparent;color:inherit;font:inherit;cursor:pointer}
.tkseg button.sel{background:#60a5fa;color:#04182e;border-color:transparent;font-weight:700}
@media (prefers-reduced-motion:reduce){.tkbtn:active,.tkp:active,.tkkey:active{transform:none}.tktog:after{transition:none}}
`;
