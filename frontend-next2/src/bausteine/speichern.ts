import { LitElement, css, html } from "lit";
import { define } from "../define";
import { melde } from "./gemeinsam";
import "./knopf";

/**
 * Speichern-Leiste: erscheint, sobald es ungespeicherte Änderungen gibt (anzahl > 0).
 * Ereignisse „sw-verwerfen“ und „sw-speichern“. <sw-speichern-leiste anzahl="2"></sw-speichern-leiste>
 */
export class SwSpeichernLeiste extends LitElement {
  static properties = { anzahl: { type: Number, reflect: true }, laeuft: { type: Boolean } };
  declare anzahl: number; declare laeuft: boolean;
  static styles = css`
    :host { display: block; }
    :host([anzahl="0"]), :host(:not([anzahl])) { display: none; }
    .l { display: flex; align-items: center; gap: 10px; padding: 12px 18px; border-top: 1px solid var(--sw-linie2); background: var(--sw-flaeche2); font: var(--sw-schrift-text); font-weight: 600; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--sw-sonne); flex: none; }
    span { flex: 1; }
    .lang { flex: none; }
    @media (max-width: 640px) { .lang { display: none; } }
  `;
  constructor() { super(); this.anzahl = 0; this.laeuft = false; }
  render() {
    const n = this.anzahl;
    return html`<div class="l" role="region" aria-label="Ungespeicherte Änderungen"><i></i><span>${n === 1 ? "1 Änderung" : `${n} Änderungen`}<span class="lang"> nicht gespeichert</span></span>
      <sw-knopf art="leise" klein @click=${() => melde(this, "sw-verwerfen")}>Verwerfen</sw-knopf>
      <sw-knopf art="haupt" klein ?gesperrt=${this.laeuft} @click=${() => melde(this, "sw-speichern")}>${this.laeuft ? "Speichert …" : "Speichern"}</sw-knopf></div>`;
  }
}
define("sw-speichern-leiste", SwSpeichernLeiste);
