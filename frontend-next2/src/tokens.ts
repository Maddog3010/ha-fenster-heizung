/**
 * N1.1 – Design-Tokens: eine Quelle für Farben, Schrift, Abstände, Rundungen, Schatten und Bewegung.
 *
 * Jeder Wert wird als CSS-Variable `--sw-<name>` gesetzt – auf der Wurzel (`<sw-wurzel>` bzw. dem Panel), nie auf
 * einzelnen Bausteinen, damit die Werte vererbt werden. Ein Home-Assistant-Thema kann jeden Wert überschreiben,
 * indem es `--sw-thema-<name>` setzt (z. B. `sw-thema-akzent: "#ff8800"` in der themes.yaml).
 * Hell/Dunkel: Attribut `hell` auf der Wurzel. Modulfarben sind in beiden gleich.
 */
import { css, unsafeCSS, type CSSResult } from "lit";

type Werte = Record<string, string>;

/** Flächen und Text */
export const FLAECHEN: { dunkel: Werte; hell: Werte } = {
  dunkel: { grund: "#2a2427", blatt: "#3a3236", flaeche1: "rgba(28,24,28,.52)", flaeche2: "rgba(255,255,255,.09)", flaeche3: "rgba(255,255,255,.18)", linie: "rgba(255,255,255,.13)", linie2: "rgba(255,255,255,.22)", text: "#fbf8f4", leise: "#dcd5cd", leiser: "#c4bcb3" },
  hell: { grund: "#ddd3c7", blatt: "#f4eee7", flaeche1: "rgba(255,255,255,.5)", flaeche2: "rgba(255,255,255,.42)", flaeche3: "rgba(80,62,44,.17)", linie: "rgba(60,45,30,.13)", linie2: "rgba(60,45,30,.22)", text: "#211d1a", leise: "#4a4139", leiser: "#5c5249" },
};

/** Optik „Glas“ (N13a): Karten sind Scheiben vor einem Zimmer. `dicht` ersetzt die Durchsicht auf schwachen Geräten durch feste Farben. */
export const GLAS: { dunkel: Werte; hell: Werte } = {
  dunkel: { schatten: "rgba(0,0,0,.4)", kante: "rgba(255,255,255,.26)", rand: "rgba(255,255,255,.2)", glanz: "linear-gradient(155deg,rgba(255,255,255,.1),rgba(255,255,255,0) 45%)", scheibe: "rgba(255,255,255,.1)",
    taste: "linear-gradient(170deg,rgba(255,255,255,.3),rgba(255,255,255,.1))", "taste-text": "#ffffff", "taste-kante": "rgba(255,255,255,.4)", mulde: "rgba(255,255,255,.07)", schleier: "rgba(14,11,16,.42)", filter: "blur(20px) saturate(1.05)" },
  hell: { schatten: "rgba(70,50,30,.2)", kante: "rgba(255,255,255,.95)", rand: "rgba(255,255,255,.8)", glanz: "linear-gradient(155deg,rgba(255,255,255,.26),rgba(255,255,255,0) 45%)", scheibe: "rgba(255,255,255,.55)",
    taste: "linear-gradient(170deg,#ffffff,rgba(255,255,255,.62))", "taste-text": "#211d1a", "taste-kante": "#ffffff", mulde: "rgba(80,60,40,.08)", schleier: "rgba(255,250,244,.12)", filter: "blur(20px) saturate(1.05)" },
};
/** Flächen in Diagrammen, Ringen und Balken: leuchten auch im Hellen (Schrift nutzt die dunkleren Bedeutungsfarben) */
export const FUELLUNG: { dunkel: Werte; hell: Werte } = {
  dunkel: { akzent: "#2dd4bf", sonne: "#fbbf24", gut: "#34d399", schlecht: "#f87171", info: "#60a5fa", warnung: "#fb923c" },
  hell: { akzent: "#12877a", sonne: "#e8940c", gut: "#15925f", schlecht: "#dc3b32", info: "#2f6fe0", warnung: "#e2570d" },
};
const HAUPT: Werte = { haupt: "linear-gradient(#17897a,#0c665a)", "haupt-rand": "#0c665a", "haupt-schatten": "0 5px 12px rgba(10,90,78,.35), inset 0 1.5px 0 rgba(255,255,255,.4)" };
const DICHT: { dunkel: Werte; hell: Werte } = { dunkel: { flaeche1: "#3a3236", "glas-filter": "none" }, hell: { flaeche1: "#f4eee7", "glas-filter": "none" } };

/** Bedeutungsfarben – überall gleich: Sonne gelb, gut/Akku grün, Netz/Fehler rot, Info/Auto blau. Im Hellen dunkler, damit lesbar. */
export const BEDEUTUNG: { dunkel: Werte; hell: Werte } = {
  dunkel: { akzent: "#2dd4bf", "auf-akzent": "#042f2a", sonne: "#fbbf24", gut: "#34d399", schlecht: "#f87171", info: "#60a5fa", warnung: "#fb923c", "auf-info": "#0b1220", "auf-warnung": "#1a1200" },
  hell: { akzent: "#0b5e57", "auf-akzent": "#ffffff", sonne: "#7a3a05", gut: "#03583f", schlecht: "#a81818", info: "#1a46b8", warnung: "#933109", "auf-info": "#ffffff", "auf-warnung": "#ffffff" },
};

/** Modulfarben (wie Kopf-Szene/Leiste, 05d2-kopf-szene.js) – nur für Symbol, Ring und Akzentlinie, nie für Flächen. */
export const MODULE: Werte = {
  st: "#6f97e8", ra: "#2dd4bf", pn: "#4ade80", be: "#5eead4", eb: "#2ee6a6", fh: "#fb923c", ww: "#f87171", en: "#facc15", gs: "#fbbf24", lu: "#67e8f9", rb: "#c4b5fd", wp: "#ef4444",
  ev: "#60a5fa", wx: "#38bdf8", ga: "#4ade80", sf: "#f43f5e", pl: "#06b6d4", bt: "#a78bfa", dt: "#e879f9", wa: "#94a3b8", sp: "#fde047",
  mu: "#84cc16", li: "#fde68a", ef: "#2dd4bf", abrechnung: "#34d399", saugroboter: "#c084fc", mk: "#f472b6",
};

/** Schrift: eine Familie, sechs Stufen (Größe/Gewicht/Zeilenhöhe). */
export const SCHRIFT: Werte = {
  familie: 'Roboto, "Noto Sans", system-ui, -apple-system, "Segoe UI", sans-serif',
  anzeige: "700 40px/1.1", titel: "700 24px/1.2", abschnitt: "600 17px/1.3", text: "500 14px/1.45", klein: "500 12px/1.4", etikett: "700 10.5px/1.3",
};

/** Abstände im 4er-Raster, Rundungen, Schatten, Bewegung */
export const ABSTAND: Werte = { 1: "4px", 2: "8px", 3: "12px", 4: "16px", 6: "24px", 8: "32px", 12: "48px" };
export const RUNDUNG: Werte = { chip: "999px", knopf: "12px", karte: "22px", flaeche: "22px" };
export const SCHATTEN: { dunkel: Werte; hell: Werte } = {
  dunkel: { ebene1: "0 4px 14px rgba(0,0,0,.25)", ebene2: "0 12px 30px rgba(0,0,0,.5)" },
  hell: { ebene1: "0 2px 8px rgba(15,23,42,.06)", ebene2: "0 12px 30px rgba(15,23,42,.14)" },
};
export const BEWEGUNG: Werte = { schnell: "120ms", normal: "220ms", ruhig: "600ms", kurve: "cubic-bezier(.2,.8,.2,1)" };

/** Eine Variable mit Thema-Vorrang: --sw-x: var(--sw-thema-x, Standard) */
const v = (name: string, wert: string) => `--sw-${name}: var(--sw-thema-${name}, ${wert});`;
const block = (o: Werte, vor = "") => Object.entries(o).map(([k, w]) => v(vor + k, w)).join("\n  ");
const schrift = Object.entries(SCHRIFT).filter(([k]) => k !== "familie").map(([k, w]) => v(`schrift-${k}`, `${w} var(--sw-schrift-familie)`)).join("\n  ");

/** Alle Tokens als CSS-Text (für das bestehende Panel, das kein Lit nutzt). */
export const TOKENS_CSS = `
:host {
  ${block(FLAECHEN.dunkel)}
  ${block(BEDEUTUNG.dunkel)}
  ${block(MODULE, "modul-")}
  ${v("schrift-familie", SCHRIFT.familie)}
  ${schrift}
  ${block(ABSTAND, "abstand-")}
  ${block(RUNDUNG, "rund-")}
  ${block(FUELLUNG.dunkel, "fuell-")}
  ${block(GLAS.dunkel, "glas-")}
  ${block(HAUPT, "glas-")}
  ${block(SCHATTEN.dunkel, "schatten-")}
  ${block(BEWEGUNG, "zeit-")}
  color-scheme: dark;
}
:host([hell]) {
  ${block(FLAECHEN.hell)}
  ${block(BEDEUTUNG.hell)}
  ${block(FUELLUNG.hell, "fuell-")}
  ${block(GLAS.hell, "glas-")}
  ${block(SCHATTEN.hell, "schatten-")}
  color-scheme: light;
}
:host([glas="start"]) { --sw-glas-filter: none; }
:host([glas="dicht"]) {
  ${block(DICHT.dunkel)}
}
:host([glas="dicht"][hell]) {
  ${block(DICHT.hell)}
}
@media (prefers-reduced-motion: reduce) {
  :host { --sw-zeit-schnell: 0ms; --sw-zeit-normal: 0ms; --sw-zeit-ruhig: 0ms; }
}`;

export const tokens: CSSResult = css`${unsafeCSS(TOKENS_CSS)}`;

/** Namen aller Variablen – für Tests und die Token-Tafel. */
export const NAMEN: string[] = [...TOKENS_CSS.matchAll(/(--sw-[a-z0-9-]+):/g)].map((m) => m[1]).filter((n, i, a) => a.indexOf(n) === i);
