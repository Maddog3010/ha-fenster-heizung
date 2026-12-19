/* Kopfleiste Variante D (nur next, 2026.12.2n51): Szene je Modul hinter der Kopfleiste, Akzentfarbe, HD-Symbole in den Knöpfen.
   Die Szene liegt in einem eigenen Kasten (.kdsz) mit overflow:hidden – die Leiste selbst bleibt ohne overflow,
   damit der deckende Streifen über der iPhone-Statusleiste (.bar::before) erhalten bleibt. */
const CSS_KD = `
.bar.kd{--kd:#60a5fa}
.bar.kd>.kdsz{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;z-index:0}
.bar.kd>.kdsz svg{position:absolute;left:0;top:0;display:block}
.bar.kd>.kdsz>.kdwm{position:absolute;pointer-events:none;opacity:.7}
.bar.kd>.kdsz>.kdwm svg{position:static;display:block}
.bar.kd>*:not(.kdsz){position:relative;z-index:1}
.bar.kd .brand .pn{color:var(--kd)}
.bar.kd .blogo,.bar.kd .brand:has(.nxb) .blogo{box-shadow:0 0 0 2px var(--kd),0 0 14px color-mix(in srgb,var(--kd) 40%,transparent)}
.bar.kd .mvb{color:var(--kd);background:color-mix(in srgb,var(--kd) 12%,transparent);border-color:color-mix(in srgb,var(--kd) 45%,transparent)}
.bar.kd .pillbtn svg.gx,.bar.kd .pillbtn.kc svg.gx{width:20px;height:20px;flex:none}
.bar.nar.kd .pillbtn svg.gx{width:20px;height:20px}
.bar.kd .pillbtn.kc{padding:4px 6px}
.bar.kd .pillbtn.spnb.gold svg.gx{width:18px;height:18px}
.bar.kd .hzbk svg.gx{width:24px;height:24px}.bar.nar.kd .hzbk svg.gx{width:22px;height:22px}
/* Desktop: Kopf als Karte mit Szene (am Handy bleibt die Leiste wie gewohnt oben kleben) */
.bar.kd:not(.nar){position:relative;background-color:var(--card);border:1px solid color-mix(in srgb,var(--kd) 25%,var(--line));border-radius:22px;padding:16px 18px;margin:12px auto 0;max-width:1180px}
.bar.nar.kd{border-bottom-color:color-mix(in srgb,var(--kd) 30%,var(--line))}
:host(.spg-meer) .bar.kd,:host(.spg-abend) .bar.kd{border-radius:20px}
/* Rand der Kopf-Knöpfe kräftiger (Tablet-Modus, Einstellungen, Anpassen, Chat, E-Mail) */
.bar.kd .pillbtn:not(.gold):not(.pri){border:1.5px solid color-mix(in srgb,var(--kd) 45%,rgba(255,255,255,.38));background:color-mix(in srgb,var(--kd) 6%,rgba(15,19,26,.35))}
.bar.kd .pillbtn:not(.gold):not(.pri):hover{border-color:var(--kd)}
/* Maddog3010-Logo als Signatur neben der Plakette */
.bar.kd .kdsig{display:inline-flex;align-items:center;gap:5px;font-style:normal;font-size:.66rem;font-weight:650;color:var(--mut);white-space:nowrap}
.bar.kd .kdsig img{width:18px;height:18px;border-radius:50%;box-shadow:0 0 0 1px rgba(239,68,68,.55)}
/* 2026.12.2n56: Signatur immer in eigener Zeile darunter, Versions-Pille einzeilig, Schrift über der Szene gut lesbar */
.bar.kd .brand span:has(.nxb) .kdbr{flex-basis:100%;height:0;order:98}
.bar.kd .brand span:has(.nxb) .kdsig{order:99}
.bar.kd .brand span:has(.nxb) .kdsig~.nxm,.bar.kd .brand span:has(.kdsig) .nxm{order:100}
.bar.kd .mvb{display:inline-flex;align-items:center;gap:2px;white-space:nowrap;flex:none;line-height:1.2}.bar.kd .mvb .mvbb{display:inline}
.bar.kd:not(.nar) .brand span:has(.nxb){flex-wrap:wrap}.bar.kd:not(.nar) .brand span:has(.nxb) .tag{flex:1 1 120px;min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bar.kd .brand b,.bar.kd .brand .pn,.bar.kd .brand span,.bar.kd .kdsig{text-shadow:0 1px 2px rgba(0,0,0,.55),0 0 10px rgba(0,0,0,.35)}
/* 2026.12.2n58: Farbverlauf aus der Lounge (Meer, Abend, Polarlicht, Glut) bleibt am Desktop/Tablet unter der Szene sichtbar – nur die Grundfarbe kommt von der Karte */
:host(.spg-meer) .bar.kd:not(.nar),:host(.spg-abend) .bar.kd:not(.nar),:host(.spg-polar) .bar.kd:not(.nar),:host(.spg-glut) .bar.kd:not(.nar){border-radius:22px;padding-bottom:16px}
`;
