import { css } from "lit";

/** Bedeutungsarten der Bausteine → Token-Farbe */
export type Art = "akzent" | "sonne" | "gut" | "schlecht" | "info" | "warnung" | "neutral";
export const ARTEN: Art[] = ["akzent", "sonne", "gut", "schlecht", "info", "warnung", "neutral"];
export const farbe = (a: Art | string | undefined) => (a && a !== "neutral" ? `var(--sw-${a})` : "var(--sw-leise)");

/** Sichtbarer Fokus für Tastatur, überall gleich */
export const fokus = css`
  :focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
`;

/** Ereignis, das aus dem Schatten-DOM nach außen dringt */
export function melde(el: HTMLElement, name: string, detail: unknown = {}): void {
  el.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
}
