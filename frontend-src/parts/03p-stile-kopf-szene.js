/* Kopfleiste Variante D (nur next, 2026.12.2n51): Szene je Modul hinter der Kopfleiste, Akzentfarbe, HD-Symbole in den Knöpfen.
   Die Szene liegt in einem eigenen Kasten (.kdsz) mit overflow:hidden – die Leiste selbst bleibt ohne overflow,
   damit der deckende Streifen über der iPhone-Statusleiste (.bar::before) erhalten bleibt. */
const CSS_KD = `
.bar.kd{--kd:#60a5fa}
.bar.kd>.kdsz{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;z-index:0}
.bar.kd>.kdsz svg{position:absolute;left:0;top:0;display:block}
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
.bar.kd:not(.nar){position:relative;background:var(--card);border:1px solid color-mix(in srgb,var(--kd) 25%,var(--line));border-radius:22px;padding:16px 18px;margin:12px auto 0;max-width:1180px}
.bar.nar.kd{border-bottom-color:color-mix(in srgb,var(--kd) 30%,var(--line))}
:host(.spg-meer) .bar.kd,:host(.spg-abend) .bar.kd{border-radius:20px}
`;
