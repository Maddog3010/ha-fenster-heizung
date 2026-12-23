/* next2 N17 · Fehler-Check */
const CSS_FC = `
.fcsh{display:flex;flex-direction:column;gap:0}
.fcsh>*{flex:none}
.fcsh .sh{margin-bottom:6px}
.fcbal{display:flex;gap:4px;margin:0 0 14px}.fcbal i{flex:1;height:4px;border-radius:4px;background:color-mix(in srgb,var(--primary-text-color) 16%,transparent)}.fcbal i.on{background:var(--teal)}
.fcq{font-size:1.12rem;font-weight:700;margin:0 0 10px}
.fcs{display:flex;align-items:center;gap:9px;border:1px solid var(--line);border-radius:14px;padding:0 12px;margin:0 0 12px;color:var(--mut);background:color-mix(in srgb,var(--primary-text-color) 5%,transparent)}
.fcs input{flex:1;min-width:0;border:0;background:transparent;color:var(--primary-text-color);font:inherit;padding:12px 0;outline:0!important;box-shadow:none!important}
.fcsh .fcs input#fcq:focus,.fcsh .fcs input#fcq:focus-visible{outline:0!important;box-shadow:none!important}
.fcs:focus-within{border-color:var(--teal)}
.fcl{display:grid;gap:8px}.fcl.zw{grid-template-columns:repeat(2,minmax(0,1fr))}
.fco{display:flex;align-items:center;gap:11px;width:100%;text-align:left;border:1px solid var(--line);border-radius:15px;padding:12px 13px;font:inherit;color:var(--primary-text-color);cursor:pointer;background:color-mix(in srgb,var(--primary-text-color) 6%,transparent)}
.fco:hover{border-color:color-mix(in srgb,var(--teal) 55%,var(--line))}.fco:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
.fco>span{flex:1;min-width:0}.fco b{display:block;font-weight:650;line-height:1.28;overflow-wrap:anywhere}.fco small{display:block;color:var(--mut);font-size:.77rem;line-height:1.35;margin-top:2px}
.fco .fcch{color:var(--mut);flex:none;transform:rotate(-90deg)}.fco.aus{border-style:dashed;background:transparent}
.fco>.fcgx{flex:none;display:grid;place-items:center;width:32px;height:32px}.fco>.fcch{flex:none}
.fcw{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 14px}.fcw button{min-height:40px}
.fczeit{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 14px}.fczeit select,.fcin{border:1px solid var(--line);border-radius:12px;background:color-mix(in srgb,var(--primary-text-color) 6%,var(--card));color:var(--primary-text-color);font:inherit;padding:10px 12px}
.fcin{width:100%;box-sizing:border-box}textarea.fcin{resize:vertical;min-height:74px}
.fclab{display:block;font-weight:650;margin:4px 0 6px}
.fcwarn{display:flex;gap:10px;border-radius:14px;padding:11px 13px;margin:0 0 12px;line-height:1.4;font-size:.88rem;background:color-mix(in srgb,#ffb020 16%,transparent);border:1px solid color-mix(in srgb,#ffb020 45%,transparent)}
.fcerg{border-radius:18px;padding:15px 16px;margin:0 0 12px;border:1px solid color-mix(in srgb,var(--c) 45%,transparent);background:color-mix(in srgb,var(--c) 15%,transparent)}
.fcerg em{font-style:normal;font-size:.78rem;font-weight:750;color:color-mix(in srgb,var(--c) 75%,var(--primary-text-color))}:host([hell]) .fcerg em{color:color-mix(in srgb,var(--c) 40%,#1a1208)}.fcerg b{display:block;font-size:1.1rem;line-height:1.32;margin:3px 0 4px;overflow-wrap:anywhere}.fcerg p{margin:0;line-height:1.45;color:var(--primary-text-color)}
.fcerg .btn2{margin-top:12px;width:100%}
.fck{border:1px solid var(--line);border-radius:16px;overflow:hidden;margin:0 0 12px}
.fck details{border-bottom:1px solid var(--line)}.fck details:last-child{border:0}
.fck summary{display:flex;align-items:center;gap:11px;padding:11px 13px;cursor:pointer;list-style:none;min-height:24px}.fck summary::-webkit-details-marker{display:none}
.fck summary b{flex:none;font-weight:650}.fck summary span{flex:1;min-width:0;color:var(--mut);font-size:.82rem;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fcp{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:.8rem;font-weight:800;font-style:normal;color:#0b2a31;background:#8fa6ab}
.fcp.ok{background:#4fd39a}.fcp.warn{background:#ffc04d}.fcp.bad{background:#ff7d6b}
.fck ul{margin:0;padding:0 14px 12px 46px;display:grid;gap:6px;font-size:.87rem;line-height:1.42}.fck li{overflow-wrap:anywhere}.fck li.bad{font-weight:650}.fck li small{display:block;color:var(--mut);font-weight:400}
.fcneb{font-size:.84rem;color:var(--mut);line-height:1.45;margin:0 0 12px}.fcneb b{color:var(--primary-text-color)}.fcneb ul{margin:4px 0 0;padding-left:18px}
.fcpre{max-height:300px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:.76rem/1.5 ui-monospace,Menlo,monospace;border:1px solid var(--line);border-radius:14px;padding:12px;margin:0 0 12px;background:color-mix(in srgb,#000 22%,transparent)}
:host([hell]) .fcpre{background:color-mix(in srgb,#000 5%,transparent)}
.fclauf{display:grid;place-items:center;gap:14px;padding:34px 0 26px;text-align:center}.fclauf i{width:46px;height:46px;border-radius:50%;border:4px solid color-mix(in srgb,var(--teal) 25%,transparent);border-top-color:var(--teal);animation:fcdreh 1s linear infinite}@keyframes fcdreh{to{transform:rotate(1turn)}}
@media(prefers-reduced-motion:reduce){.fclauf i{animation:none}}
.fcleiste{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:70;display:flex;align-items:center;gap:12px;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;padding:10px 10px 10px 16px;border-radius:18px;color:#fff;background:#10323b;border:1px solid rgba(255,255,255,.28);box-shadow:0 10px 34px rgba(0,0,0,.45)}
:host([n2nav]) .fcleiste{bottom:calc(88px + env(safe-area-inset-bottom,0px))}
.fcleiste b{display:block;font-size:.93rem}.fcleiste small{display:block;color:#c3d6d8;font-size:.79rem;line-height:1.35}.fcleiste button{flex:none;min-height:42px;border-radius:13px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;font:inherit;font-weight:700;padding:0 14px;cursor:pointer}.fcleiste button.pri{background:#ffd54a;border-color:#ffd54a;color:#10262d}
.fcfuss{display:flex;justify-content:center;padding:6px 16px 22px}:host([n2nav]) .fcfuss{padding-bottom:calc(96px + env(safe-area-inset-bottom,0px))}
.fcfuss button{border:0;background:transparent;color:var(--mut);font:inherit;font-size:.86rem;padding:11px 14px;border-radius:12px;cursor:pointer;text-decoration:underline;text-underline-offset:3px}.fcfuss button:hover{color:var(--primary-text-color)}
.fctk{display:flex;align-items:center;gap:12px;border:1px solid color-mix(in srgb,var(--teal) 50%,transparent);background:color-mix(in srgb,var(--teal) 12%,transparent);border-radius:16px;padding:12px 13px;margin:0 0 14px}.fctk span{flex:1;min-width:0;font-size:.87rem;line-height:1.4}.fctk b{display:block}.fctk .btn2{flex:none;padding:10px 13px}
@media(max-width:460px){.fcl.zw{grid-template-columns:minmax(0,1fr)}.fctk{flex-wrap:wrap}.fctk .btn2{flex:1}}
`;
