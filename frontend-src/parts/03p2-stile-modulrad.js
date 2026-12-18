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
.mrcard{max-width:520px;margin:10px auto 0;padding:12px 16px;border:2px solid var(--c);border-radius:22px;background:var(--card)}
.mrct{display:flex;align-items:center;gap:12px}.mrct b{display:block;font-size:1rem;color:var(--primary-text-color)}.mrct span{font-size:.78rem;color:var(--mut)}
.mrcc{margin-left:auto;display:flex;flex-direction:column;gap:4px;align-items:flex-end}
.mrcv{font-size:.7rem;font-weight:700;color:var(--mut)}
.mrcn{margin-top:8px}.mrcn small{display:block;font-size:.6rem;letter-spacing:.14em;font-weight:800;color:var(--mut)}.mrcn strong{font-size:1.4rem;color:var(--primary-text-color)}
.mrcd{margin-top:6px;font-size:.8rem;color:var(--mut)}
.mrcb{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
.mrc1,.mrc2{height:36px;padding:0 16px;border-radius:999px;font-weight:800;font-size:.8rem;cursor:pointer}
.mrc1{border:0;background:var(--c);color:#0b1214}.mrc2{border:1.5px solid var(--line);background:none;color:var(--primary-text-color)}
.mri,.mrm,.mrrb{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.bar.mrin{flex-wrap:wrap;padding-bottom:0}
.bar.mrin .hzbk{display:none}
.bar.kd.mrin:not(.nar){position:sticky;top:6px;z-index:5}
.bar.mrin>.mrw{flex:0 0 100%;max-width:none;min-width:0;padding:0}
.bar.mrin>.mrw{align-items:center;gap:10px;margin:2px 0 0}
.mrsc{flex:1 1 0;min-width:0;overflow:hidden;position:relative;display:flex;align-items:center}
.mrsl{position:relative;display:flex;gap:4px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding:4px 30px 6px;width:100%;box-sizing:border-box;touch-action:pan-x;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 34px,#000 calc(100% - 34px),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 34px,#000 calc(100% - 34px),transparent 100%)}
.mrsl::-webkit-scrollbar{display:none}
.mrs{flex:none;scroll-snap-align:center;display:flex;flex-direction:column;align-items:center;gap:3px;width:68px;background:none;border:0;padding:2px 0 7px;cursor:pointer;color:var(--mut);font-size:.66rem;font-weight:700;position:relative;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.mrs>span:last-child{max-width:66px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mrs.on{color:var(--primary-text-color)}.mrs.on .mrd{border-color:#fff}
.mrs.on::after{content:"";position:absolute;left:14px;right:14px;bottom:0;height:3px;border-radius:2px;background:var(--c)}
.mrsa{position:absolute;top:50%;margin-top:-17px;z-index:2;width:30px;height:30px}.mrsa.l{left:0}.mrsa.r{right:0}
.bar.mrin .mrx{flex:0 0 236px;padding-top:0;gap:6px}
@media (max-width:1000px){.mrfg{display:none}}

.bar .mrall.mrhd2{height:auto;border-width:1.5px}
@media (max-width:1000px){.mrl{display:none}.mrw{justify-content:center}}
`;
