import { css, unsafeCSS } from "lit";

/** Bedeutungsarten der Bausteine → Token-Farbe */
export type Art = "akzent" | "sonne" | "gut" | "schlecht" | "info" | "warnung" | "neutral";
export const ARTEN: Art[] = ["akzent", "sonne", "gut", "schlecht", "info", "warnung", "neutral"];
export const farbe = (a: Art | string | undefined) => (a && a !== "neutral" ? `var(--sw-${a})` : "var(--sw-leise)");
/** Farbe für Flächen (Balken, Ringe, Linien) */
export const fuellung = (a: Art | string | undefined) => (a && a !== "neutral" ? `var(--sw-fuell-${a})` : "var(--sw-leise)");

/** Sichtbarer Fokus für Tastatur, überall gleich */
export const fokus = css`
  :focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
`;

/** Optik „Glas“ (N13a) – eine Stelle für alle Bausteine: Scheibe (Karte), Taste, Haupttaste, Mulde (Umschalter), Blatt (fast deckend) */
export const SCHEIBE = unsafeCSS(`background: var(--sw-glas-glanz), var(--sw-flaeche1); -webkit-backdrop-filter: var(--sw-glas-filter); backdrop-filter: var(--sw-glas-filter);
  border: 1px solid var(--sw-glas-rand); box-shadow: 0 14px 32px var(--sw-glas-schatten), inset 0 1.5px 0 var(--sw-glas-kante);`);
export const TASTE = unsafeCSS(`background: var(--sw-glas-taste); color: var(--sw-glas-taste-text); border: 1px solid var(--sw-glas-rand); box-shadow: 0 4px 10px var(--sw-glas-schatten), inset 0 1px 0 var(--sw-glas-taste-kante);`);
export const HAUPT = unsafeCSS(`background: var(--sw-glas-haupt); color: #fff; border: 1px solid var(--sw-glas-haupt-rand); box-shadow: var(--sw-glas-haupt-schatten);`);
export const MULDE = unsafeCSS(`background: var(--sw-glas-mulde); border: 1px solid var(--sw-glas-rand); box-shadow: inset 0 2px 5px var(--sw-glas-schatten);`);
export const BLATT = unsafeCSS(`background: var(--sw-glas-glanz), var(--sw-blatt); border: 1px solid var(--sw-glas-rand); box-shadow: var(--sw-schatten-ebene2), inset 0 1.5px 0 var(--sw-glas-kante);`);

/** Ereignis, das aus dem Schatten-DOM nach außen dringt */
export function melde(el: HTMLElement, name: string, detail: unknown = {}): void {
  el.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
}
