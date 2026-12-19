import { LitElement, css, html } from "lit";
import { define } from "../define";

/**
 * next2 N2.1 – Hülle: fester Rahmen um alle Seiten. Links die Seitenleiste (ab N2.2), oben der Kopf (ab N2.3),
 * dazwischen der Inhalt. Die bisherigen Module laufen unverändert im Inhaltsbereich („Insel“), bis sie in den
 * Wellen N4 umgebaut sind. Der Rahmen bleibt beim Seitenwechsel stehen – nur der Inhalt wechselt.
 * Attribut `ohne-rahmen`: nur der Inhalt (Tablet-Modus, Sperrseite). Attribut `breit` (ab 1000 px): Seitenleiste sichtbar.
 */
export class SwHuelle extends LitElement {
  static properties = { ohneRahmen: { type: Boolean, attribute: "ohne-rahmen", reflect: true }, breit: { type: Boolean, reflect: true } };
  declare ohneRahmen: boolean;
  /** ab BREIT px Panelbreite: Seitenleiste statt Modulleiste */
  declare breit: boolean;
  static BREIT = 1000;
  private ro?: ResizeObserver;
  static styles = css`
    :host { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: auto 1fr; grid-template-areas: "leiste kopf" "leiste inhalt"; min-height: 100%; }
    .leiste { grid-area: leiste; min-width: 0; }
    .kopf { grid-area: kopf; min-width: 0; }
    .inhalt { grid-area: inhalt; min-width: 0; display: block; }
    :host([ohne-rahmen]) .leiste, :host([ohne-rahmen]) .kopf, :host(:not([breit])) .leiste, :host(:not([breit])) .kopf { display: none; }
  `;
  constructor() { super(); this.ohneRahmen = false; this.breit = false; }
  connectedCallback(): void {
    super.connectedCallback();
    const pruefe = (w: number) => { const b = w >= SwHuelle.BREIT; if (b !== this.breit) { this.breit = b; this.toggleAttribute("breit", b); this.dispatchEvent(new CustomEvent("sw-breite", { detail: { breit: b }, bubbles: true, composed: true })); } };
    if (typeof ResizeObserver !== "undefined") { this.ro = new ResizeObserver((e) => pruefe(e[0].contentRect.width)); this.ro.observe(this); }
    pruefe(this.getBoundingClientRect().width);
  }
  disconnectedCallback(): void { super.disconnectedCallback(); this.ro?.disconnect(); }
  render() {
    return html`<div class="leiste"><slot name="leiste"></slot></div><div class="kopf"><slot name="kopf"></slot></div><div class="inhalt"><slot></slot></div>`;
  }
}
define("sw-huelle", SwHuelle);
