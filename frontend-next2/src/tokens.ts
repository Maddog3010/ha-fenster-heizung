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
  dunkel: { grund: "#0b0f15", flaeche1: "#121821", flaeche2: "#18202b", flaeche3: "#202a37", linie: "rgba(255,255,255,.07)", linie2: "rgba(255,255,255,.12)", text: "#e8eef7", leise: "#8b98ab", leiser: "#7d8aa0" },
  hell: { grund: "#eef2f7", flaeche1: "#ffffff", flaeche2: "#f3f6fa", flaeche3: "#e3e8ef", linie: "rgba(15,23,42,.08)", linie2: "rgba(15,23,42,.14)", text: "#0f172a", leise: "#5b6b80", leiser: "#5d6d82" },
};

/** Bedeutungsfarben – überall gleich: Sonne gelb, gut/Akku grün, Netz/Fehler rot, Info/Auto blau. Im Hellen dunkler, damit lesbar. */
export const BEDEUTUNG: { dunkel: Werte; hell: Werte } = {
  dunkel: { akzent: "#2dd4bf", "auf-akzent": "#042f2a", sonne: "#fbbf24", gut: "#34d399", schlecht: "#f87171", info: "#60a5fa", warnung: "#fb923c", "auf-info": "#0b1220", "auf-warnung": "#1a1200" },
  hell: { akzent: "#0f766e", "auf-akzent": "#ffffff", sonne: "#b45309", gut: "#047857", schlecht: "#dc2626", info: "#2563eb", warnung: "#c2410c", "auf-info": "#ffffff", "auf-warnung": "#ffffff" },
};

/** Modulfarben (wie Kopf-Szene/Leiste, 05d2-kopf-szene.js) – nur für Symbol, Ring und Akzentlinie, nie für Flächen. */
export const MODULE: Werte = {
  st: "#6f97e8", gr: "#60a5fa", fh: "#fb923c", ww: "#f87171", en: "#facc15", gs: "#fbbf24", lu: "#67e8f9", rb: "#c4b5fd", wp: "#ef4444",
  ev: "#60a5fa", wx: "#38bdf8", ga: "#4ade80", sf: "#f43f5e", pl: "#06b6d4", bt: "#a78bfa", dt: "#e879f9", wa: "#94a3b8", sp: "#fde047",
  mu: "#84cc16", li: "#fde68a", ef: "#2dd4bf", ab: "#34d399", sr: "#c084fc", mk: "#f472b6",
};

/** Schrift: eine Familie, sechs Stufen (Größe/Gewicht/Zeilenhöhe). */
export const SCHRIFT: Werte = {
  familie: 'Roboto, "Noto Sans", system-ui, -apple-system, "Segoe UI", sans-serif',
  anzeige: "700 40px/1.1", titel: "700 24px/1.2", abschnitt: "600 17px/1.3", text: "500 14px/1.45", klein: "500 12px/1.4", etikett: "700 10.5px/1.3",
};

/** Abstände im 4er-Raster, Rundungen, Schatten, Bewegung */
export const ABSTAND: Werte = { 1: "4px", 2: "8px", 3: "12px", 4: "16px", 6: "24px", 8: "32px", 12: "48px" };
export const RUNDUNG: Werte = { chip: "999px", knopf: "12px", karte: "18px", flaeche: "22px" };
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
  ${block(SCHATTEN.dunkel, "schatten-")}
  ${block(BEWEGUNG, "zeit-")}
  color-scheme: dark;
}
:host([hell]) {
  ${block(FLAECHEN.hell)}
  ${block(BEDEUTUNG.hell)}
  ${block(SCHATTEN.hell, "schatten-")}
  color-scheme: light;
}
@media (prefers-reduced-motion: reduce) {
  :host { --sw-zeit-schnell: 0ms; --sw-zeit-normal: 0ms; --sw-zeit-ruhig: 0ms; }
}`;

export const tokens: CSSResult = css`${unsafeCSS(TOKENS_CSS)}`;

/** Namen aller Variablen – für Tests und die Token-Tafel. */
export const NAMEN: string[] = [...TOKENS_CSS.matchAll(/(--sw-[a-z0-9-]+):/g)].map((m) => m[1]).filter((n, i, a) => a.indexOf(n) === i);
