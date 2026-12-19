import { LitElement, css, html } from "lit";
import { define } from "../define";

/** Kleine Überschrift in Großbuchstaben: <sw-etikett>Herkunft im Dezember</sw-etikett> */
export class SwEtikett extends LitElement {
  static styles = css`:host { display: block; font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); }`;
  render() { return html`<slot></slot>`; }
}
define("sw-etikett", SwEtikett);
