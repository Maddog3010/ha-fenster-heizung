/* Modul-Rad (nur next, 2026.12.3n31): flaches Drehrad statt Modul-Leiste, nur Desktop-Ansicht. Farben je Modul wie die Kopfleiste (KD). */
const CSS_MR = `
.mrw{max-width:1180px;margin:10px auto 0;padding:0 14px;display:flex;align-items:flex-start;gap:12px}
.mrl{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:8px;padding-top:6px;align-items:flex-start}
.mrr2{display:flex;gap:8px}
.mrg{border:1px solid color-mix(in srgb,var(--primary-text-color) 18%,transparent);background:color-mix(in srgb,var(--primary-text-color) 6%,transparent);border-radius:16px;padding:5px 9px 4px}
.mrg.st{border-color:color-mix(in srgb,#4da3ff 55%,transparent);background:color-mix(in srgb,#4da3ff 12%,transparent)}
.mrgl{font-size:.6rem;letter-spacing:.14em;font-weight:800;color:var(--mut);margin-bottom:3px}.mrg.st .mrgl{color:#4da3ff}
.mrgm{display:flex;gap:8px}
.mrm{display:flex;flex-direction:column;align-items:center;gap:2px;width:58px;background:none;border:0;padding:0;cursor:pointer;color:var(--primary-text-color);font-size:.64rem;font-weight:700}
.mrm>span:last-child{max-width:58px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mrd{display:grid;place-items:center;flex:none;border-radius:50%;border:3px solid var(--c,#60a5fa);background:color-mix(in srgb,var(--c,#60a5fa) 18%,var(--card));overflow:hidden;box-sizing:border-box}
.mrd svg{display:block}
.mrc{position:relative;flex:none;width:640px;height:178px;overflow:hidden}
.mrsv{position:absolute;left:0;top:0}
.mrring{fill:none;stroke:color-mix(in srgb,var(--card) 60%,#000);stroke-width:96}
.mrol{fill:none;stroke:var(--line);stroke-width:1.5}
.mri{position:absolute;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;background:none;border:0;padding:0;cursor:pointer;color:var(--mut)}
.mri.on .mrd{border-color:#fff}
.mrn{margin-top:3px;max-width:66px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.66rem;font-weight:700}
.mra{position:absolute;width:34px;height:34px;border-radius:50%;border:1.5px solid color-mix(in srgb,var(--primary-text-color) 35%,transparent);background:color-mix(in srgb,var(--card) 80%,transparent);color:var(--primary-text-color);cursor:pointer;display:grid;place-items:center;padding:0}
.mrchip{position:absolute;left:50%;transform:translateX(-50%);top:140px;white-space:nowrap;font-size:.72rem;letter-spacing:.14em;font-weight:800;color:#0b1214;background:var(--c);padding:3px 14px;border-radius:999px}
.mrx{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:flex-end;gap:8px;padding-top:6px}
.mrall{display:flex;align-items:center;gap:8px;height:40px;padding:0 16px;border-radius:999px;border:2px solid var(--teal);background:color-mix(in srgb,var(--teal) 10%,var(--card));color:var(--primary-text-color);font-weight:800;cursor:pointer}
.mrall.on{background:color-mix(in srgb,var(--teal) 28%,var(--card))}
.mrex{display:flex;flex-direction:column;gap:6px;align-items:flex-end}
.mrp{max-width:1180px;margin:10px auto 0;padding:14px;border:2px solid var(--line);border-radius:22px;background:var(--card)}
.mrph{display:flex;align-items:center;gap:12px;margin-bottom:10px}.mrph b{font-size:1rem;color:var(--primary-text-color)}
.mrcols{display:flex;gap:14px;flex-wrap:wrap}
.mrcol{flex:1 1 170px;min-width:0}
.mrch{display:flex;align-items:center;gap:7px;font-size:.7rem;letter-spacing:.12em;font-weight:800;text-transform:uppercase;color:var(--mut);margin-bottom:6px}.mrch i{width:9px;height:9px;border-radius:50%;background:var(--c)}
.mrrow{display:flex;align-items:center;gap:4px;margin-bottom:5px;border-radius:999px;background:color-mix(in srgb,var(--primary-text-color) 5%,transparent)}
.mrrow.on{background:color-mix(in srgb,var(--c) 28%,transparent)}
.mrrb{flex:1;min-width:0;display:flex;align-items:center;gap:8px;background:none;border:0;padding:2px 6px 2px 2px;cursor:pointer;text-align:left;color:var(--primary-text-color)}
.mrrb span{display:block;min-width:0;line-height:1.15}.mrrb b{display:block;font-size:.8rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mrrb small{display:block;font-size:.64rem;color:var(--mut)}
.mrst{flex:none;background:none;border:0;padding:4px 8px;cursor:pointer;display:grid;place-items:center}
.mrmf{display:flex;flex-direction:column;align-items:flex-start;gap:1px;width:100%;max-width:236px;box-sizing:border-box;border:1px solid color-mix(in srgb,var(--c) 55%,transparent);background:color-mix(in srgb,var(--c) 12%,transparent);border-radius:14px;padding:5px 12px 6px;cursor:pointer;text-align:left;color:var(--primary-text-color)}
.mrml{font-size:.58rem;letter-spacing:.14em;font-weight:800;text-transform:uppercase;color:var(--c)}
.mrmt{font-size:.78rem;font-weight:800;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mrmore{display:flex;align-items:center;justify-content:space-between;width:100%;max-width:236px;box-sizing:border-box;border:1px dashed color-mix(in srgb,var(--primary-text-color) 35%,transparent);background:none;border-radius:14px;padding:5px 12px;cursor:pointer;color:var(--mut);font-size:.78rem;font-weight:800}
.mrok{display:flex;align-items:center;gap:8px;margin-top:6px;color:#3ddc97;font-weight:800;font-size:.8rem}
.mrq{flex:1 1 200px;min-width:0;height:38px;box-sizing:border-box;padding:0 14px;border-radius:999px;border:1.5px solid var(--line);background:color-mix(in srgb,var(--primary-text-color) 5%,transparent);color:var(--primary-text-color);font:inherit;font-size:.85rem}
.mrchp{height:34px;padding:0 14px;border-radius:999px;border:1.5px solid var(--line);background:none;color:var(--primary-text-color);font-weight:700;font-size:.78rem;cursor:pointer}
.mrchp.on{background:color-mix(in srgb,var(--teal) 28%,var(--card));border-color:var(--teal)}
.mrsp{flex:1 1 0}
.mrpx{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:6px}
.mrph{flex-wrap:wrap}.mrph>*{flex:none}.mrph>.mrq{flex:1 1 200px}
[hidden].mrrow,[hidden].mrcol{display:none!important}
.mrfh{margin:12px 0 6px;font-size:.62rem;letter-spacing:.14em;font-weight:800;color:#f6c453}.mrfh span{letter-spacing:0;font-weight:600;color:var(--mut);font-size:.72rem}
.mrfr{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px}
.mrfv{display:flex;align-items:center;gap:9px;height:52px;padding:0 16px 0 10px;border-radius:16px;border:1.5px solid color-mix(in srgb,var(--primary-text-color) 20%,transparent);background:color-mix(in srgb,var(--primary-text-color) 7%,transparent);color:var(--primary-text-color);font-weight:800;font-size:.85rem;min-width:190px;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;position:relative}
.mrfv .mrhd{color:var(--mut);flex:none}.mrfn{width:20px;height:20px;border-radius:50%;background:#f6c453;color:#2a1c00;font-size:.7rem;display:grid;place-items:center;flex:none}
.mrfv.drag{z-index:5;border-color:#f6c453;background:color-mix(in srgb,#f6c453 18%,var(--card));cursor:grabbing}
.mrfv:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
.mrcard{position:fixed;z-index:60;width:330px;max-width:calc(100vw - 16px);box-sizing:border-box;padding:12px 16px 10px;border:2px solid var(--c);border-radius:20px;background:var(--card);box-shadow:0 18px 44px rgba(0,0,0,.55)}
.mrcard:before{content:"";position:absolute;top:-9px;left:var(--ax,40px);width:14px;height:14px;background:var(--card);border-left:2px solid var(--c);border-top:2px solid var(--c);transform:rotate(45deg)}
.mrct{display:flex;align-items:center;gap:12px}.mrct b{display:block;font-size:1rem;color:var(--primary-text-color)}.mrct span{font-size:.78rem;color:var(--mut)}
.mrcc{margin-left:auto;display:flex;flex-direction:column;gap:4px;align-items:flex-end}
.mrcv{font-size:.7rem;font-weight:700;color:var(--mut)}
.mrcn{margin-top:8px}.mrcn small{display:block;font-size:.6rem;letter-spacing:.14em;font-weight:800;color:var(--mut)}.mrcn strong{font-size:1.4rem;color:var(--primary-text-color)}
.mrcd{margin-top:6px;font-size:.8rem;color:var(--mut)}
.mrcb{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
.mrc1,.mrc2{height:36px;padding:0 16px;border-radius:999px;font-weight:800;font-size:.8rem;cursor:pointer}
.mrc1{border:0;background:var(--c);color:#0b1214}.mrc2{border:1.5px solid var(--line);background:none;color:var(--primary-text-color)}
.mri,.mrm,.mrrb{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.bar.mrin{flex-wrap:wrap;padding-bottom:0;min-width:0;max-width:100%}
.bar.mrin .hzbk{display:none}
.mrsn{display:block;height:1px;margin:0 0 -1px;pointer-events:none}
.bar.kd.mrin:not(.nar){position:sticky;top:6px;z-index:8;padding:10px 16px 0}
.bar.mrin .brand{align-items:center;gap:12px}
.bar.mrin .brand>div:not(.mrlgw){display:flex;flex-direction:column;gap:1px;min-width:0}
.bar.mrin .brand .pn{display:none}
.bar.mrin .brand b{font-size:1.25rem;white-space:nowrap}
.bar.mrin .brand span{display:block}
.bar.mrin .brand span>*:not(.tag){display:none}
.bar.mrin .brand .tag{display:block;font-style:normal;font-size:.8rem;color:var(--mut);max-width:420px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mrlgw{position:relative;flex:none;cursor:pointer;background:none;border:0;padding:0;display:block}.mrlgw .blogo{width:44px!important;height:44px!important;display:block}
.mrlgw i{position:absolute;right:-3px;bottom:-3px;min-width:16px;height:16px;padding:0 4px;box-sizing:border-box;border-radius:8px;background:#4da3ff;border:2px solid var(--card);font:800 9px/12px Roboto,Arial;color:#06121f;font-style:normal;text-align:center}
.mrtr{display:flex;align-items:center;gap:8px}.mrtr b{display:block}
.mrar,.bar.mrin .brand span.mrcat{display:none}
.bar.mrin>.mrf{flex:0 0 100%;width:100%;min-width:0;max-width:100%;box-sizing:border-box;display:flex;align-items:flex-end;gap:2px;margin:0 -16px;padding:4px 16px 0;position:relative;z-index:1}
.mrscw{flex:1 1 0;min-width:0;position:relative;display:flex}
.mrsc{flex:1 1 0;min-width:0;display:flex;align-items:flex-end;gap:2px;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-x;overscroll-behavior-x:contain;scrollbar-width:none;padding-top:6px;mask-image:linear-gradient(90deg,transparent 0,#000 14px,#000 calc(100% - 18px),transparent 100%)}.mrsc::-webkit-scrollbar{display:none}
.mrb{flex:none;display:flex;flex-direction:column;align-items:center;gap:4px;width:86px;padding:0 0 9px;background:none;border:0;cursor:pointer;color:var(--mut);font:700 .66rem Roboto,Arial;position:relative;-webkit-touch-callout:none;user-select:none}
.mrb>span:last-child{max-width:86px;font-size:.72rem;line-height:1.15;text-align:center;white-space:normal;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;min-height:2.3em;hyphens:none;overflow-wrap:normal;word-break:normal}
.mrb.on{color:var(--primary-text-color)}
.mrb.on .mrd{border-color:#fff;box-shadow:0 0 0 3px var(--c),0 0 18px color-mix(in srgb,var(--c) 55%,transparent)}
.mrb.on:after{content:"";position:absolute;left:14px;right:14px;bottom:0;height:3px;border-radius:3px 3px 0 0;background:var(--c)}
.mrb .mrdt{position:absolute;top:-2px;right:12px;width:12px;height:12px;border-radius:50%;border:2px solid var(--card)}
.mrb.st .mrd{border-color:#4da3ff}
.mrsp{flex:none;width:1px;align-self:stretch;margin:4px 6px 14px;background:color-mix(in srgb,var(--primary-text-color) 18%,transparent)}
.mrfl{flex:none;align-self:flex-start;font:800 .55rem Roboto,Arial;letter-spacing:.14em;color:#f6c453;writing-mode:vertical-rl;transform:rotate(180deg);margin:6px 2px 0 0}
.bar.mrin .mrx{flex:none;display:flex;align-items:center}
.mrbell{position:relative}.mrbell em{position:absolute;top:-4px;right:-4px;background:#ffb020;color:#1a1200;font:800 10px/16px Roboto,Arial;min-width:16px;height:16px;border-radius:8px;font-style:normal;text-align:center;padding:0 3px;box-sizing:border-box}
.bar.mrin .mrall{height:38px;align-self:center;box-sizing:border-box;padding:0 16px;border-width:1.5px}
.bar.mrin .barB{align-items:center}
@media (max-width:1279px){.bar.mrin .barB [data-act=tmopen] .bl,.bar.mrin .barB .spnb .bl{display:none}}
.bar.mrin.mrfold{padding:8px 14px}
.bar.mrin.mrfold>.mrf,.bar.mrin.mrfold .brand .tag,.bar.mrin.mrfold .kdsz{display:none}
.bar.mrin.mrfold .mrlgw .blogo{width:32px!important;height:32px!important}
.bar.mrin.mrfold .brand b{font-size:1.05rem}
.bar.mrin.mrfold{border-bottom:3px solid var(--kd)}
.bar.mrin.mrfold .mrar{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;border:1.5px solid color-mix(in srgb,var(--primary-text-color) 30%,transparent);background:none;color:var(--primary-text-color);flex:none;cursor:pointer;padding:0}
.bar.mrin.mrfold .brand span.mrcat{display:inline;font-size:.75rem;color:var(--mut);font-weight:600;white-space:nowrap;margin-left:4px}
.bar.mrin.mrfold .barB .pillbtn .bl{display:none}
.mrpop{width:300px}.mrpop h4{margin:0 0 8px;font-size:.62rem;letter-spacing:.14em;color:var(--mut)}
.mrir{display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px solid var(--line);font-size:.8rem}.mrir span{color:var(--mut)}.mrir b{text-align:right;font-weight:600}
.mrms{display:block;width:100%;text-align:left;font:inherit;font-size:.78rem;color:var(--primary-text-color);cursor:pointer;margin-bottom:6px;padding:8px 10px;border-radius:12px;background:color-mix(in srgb,var(--c) 14%,transparent);border:1px solid color-mix(in srgb,var(--c) 45%,transparent)}.mrms b{display:block;font-size:.6rem;letter-spacing:.12em;color:var(--c)}
.mrmlnk{display:block;margin-top:6px;border:0;background:none;color:#4da3ff;font:700 .74rem Roboto,Arial;cursor:pointer;padding:2px 0}
.bar .mrall.mrhd2{height:36px;min-height:36px;padding:0 14px;gap:7px;border-width:1.5px;align-self:center;box-sizing:border-box}
.bar .mrbell.pillbtn{display:inline-flex;align-items:center;justify-content:center}
@media (max-width:1000px){.mrl{display:none}.mrw{justify-content:center}}
.mrckz{margin-top:8px;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.mrckz div{background:color-mix(in srgb,var(--c) 11%,transparent);border-radius:12px;padding:6px 8px;text-align:center}.mrckz small{display:block;font-size:.56rem;letter-spacing:.1em;color:var(--mut);font-weight:800}.mrckz strong{font-size:1rem;color:var(--primary-text-color)}
.mrcc,.mrcv{white-space:nowrap}.mrcc{flex:none}.mrct>div:nth-child(2){min-width:0}.mrcn strong{font-size:1.15rem}.mrcsub{display:block;font-size:.76rem;color:var(--mut);margin-top:2px}
.mrcm{margin-top:8px;display:flex;gap:8px;align-items:center;padding:6px 9px;border-radius:11px;background:color-mix(in srgb,#4da3ff 15%,transparent);border:1px solid color-mix(in srgb,#4da3ff 50%,transparent);font-size:.76rem}.mrcm i{width:9px;height:9px;border-radius:50%;background:#4da3ff;flex:none}
.mrcb{flex-wrap:nowrap}.mrc1,.mrc2{flex:1;padding:0 6px}
.mrcf{margin-top:8px;display:flex;justify-content:space-between;gap:6px;border-top:1px solid var(--line);padding-top:6px}.mrcf button{display:inline-flex;gap:4px;align-items:center;border:0;background:none;color:var(--mut);font-size:.7rem;cursor:pointer;padding:4px 2px}.mrcf button:hover{color:var(--primary-text-color)}
.mrhn{font-size:.8rem;color:var(--mut);margin:0 0 8px}.mrhn button{border:0;background:none;color:var(--primary-text-color);font-weight:700;text-decoration:underline;cursor:pointer;font-size:inherit}
/* Handy (n51): Kopf mit Glocke und „⋯“, Reiter, Leiste zum Wischen, Wasserzeichen, „Mehr“-Kacheln */
.bar.mrmob{flex-wrap:wrap;align-items:center;row-gap:0;padding:10px 12px 0;border-radius:0 0 22px 22px;border-bottom:1px solid color-mix(in srgb,var(--kd,#2dd4bf) 35%,transparent)}
.bar.mrmob>*:not(.kdsz):not(.ib0):not(.brand):not(.mrhb):not(.mrfm),.bar.mrmob .brand .pn,.bar.mrmob .brand .mn,.bar.mrmob .brand>div:not(.mrlgw)>span{display:none!important}
.bar.mrmob .brand{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:10px}
.bar.mrmob .brand>div:not(.mrlgw){display:flex;flex-direction:column;min-width:0}
.bar.mrmob .brand b{font-size:1.06rem;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bar.mrmob .mrsub{display:block;font-size:.72rem;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.3}
.bar.mrmob .mrlgw .blogo{width:40px!important;height:40px!important}
.bar.mrmob>.mrhb{flex:none;display:flex;gap:8px;align-items:center}
.bar.mrmob .mrhb .pillbtn{width:38px;height:38px;min-width:38px;padding:0!important;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box}
.bar.mrmob .mrhb .pillbtn svg{width:21px!important;height:21px!important}
.bar.mrmob .mrmo b{font:900 17px/1 Roboto,Arial;color:var(--primary-text-color);letter-spacing:.02em}
.bar.mrmob .mrmo.on{background:color-mix(in srgb,var(--teal) 28%,transparent);border-color:var(--teal)}
.bar.mrmob>.mrfm{flex:0 0 100%;width:100%;min-width:0;display:flex;flex-direction:column;align-items:stretch;gap:0;padding:0;margin:0}
.mrtabs{display:flex;gap:6px;margin:10px 0 0;overflow-x:auto;scrollbar-width:none}.mrtabs::-webkit-scrollbar{display:none}
.mrtb{flex:none;height:30px;padding:0 13px;border-radius:999px;border:1px solid color-mix(in srgb,var(--primary-text-color) 18%,transparent);background:color-mix(in srgb,#000 20%,transparent);color:var(--mut);font:700 .74rem Roboto,Arial;cursor:pointer}
.mrtb.on{background:var(--teal);border-color:var(--teal);color:#06231f}
.mrfm .mrsc{gap:2px;padding-top:8px;min-height:96px}
.mrfm .mrb{width:70px;padding-bottom:8px}.mrfm .mrb>span:last-child{max-width:70px;font-size:.66rem}
.mrfm .mrb.on:after{left:16px;right:16px}
.mrfm .mrsp{margin:6px 4px 26px}
.mrem{align-self:center;font-size:.74rem;color:var(--mut);padding:0 10px 18px;white-space:normal;max-width:220px}
.mrwm{display:flex;justify-content:center;margin:2px 0 8px;opacity:.8;pointer-events:none}.mrwm svg{display:block}
.mrmore2{margin:10px 12px 0;padding:12px;border-radius:22px;border:1px solid color-mix(in srgb,var(--primary-text-color) 14%,transparent);background:color-mix(in srgb,var(--card) 92%,#000);box-shadow:0 12px 30px rgba(0,0,0,.45)}
.mrmore2 h4{margin:0 0 10px;font:800 .66rem Roboto,Arial;letter-spacing:.12em;color:var(--mut)}
.mrmg{display:grid;grid-template-columns:repeat(var(--n,4),1fr);gap:8px}
.mrmk{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:10px 2px 8px;border-radius:16px;background:color-mix(in srgb,var(--primary-text-color) 5%,transparent);border:1px solid color-mix(in srgb,var(--primary-text-color) 10%,transparent);color:var(--primary-text-color);font:700 .66rem Roboto,Arial;cursor:pointer;text-align:center}
.mrmk.gold{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#1a1200;border-color:#fbbf24}
.mrmk .sdot{position:absolute;top:-5px;right:-3px}
`;
