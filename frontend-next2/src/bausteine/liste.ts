import { LitElement, css, html, nothing } from "lit";
import { define } from "../define";
import { fokus, melde } from "./gemeinsam";
import "./symbol";

/**
 * Listenzeile: Symbol · zwei Zeilen · rechts Zustand/Aktion (Slot „ende“) · optional ›.
 * Mit „oeffnen“ ist die ganze Zeile ein Knopf (Enter/Leertaste) und meldet „sw-oeffnen“.
 * <sw-zeile symbol="washer" titel="Waschmaschine" unter="läuft · 38 min" oeffnen><sw-chip slot="ende" art="gut">Läuft</sw-chip></sw-zeile>
 */
export class SwZeile extends LitElement {
  static properties = { symbol: { type: String }, titel: { type: String }, unter: { type: String }, wert: { type: String }, oeffnen: { type: Boolean, reflect: true } };
  declare symbol: string; declare titel: string; declare unter: string; declare wert: string; declare oeffnen: boolean;
  static styles = [fokus, css`
    :host { display: block; }
    .z { display: flex; align-items: center; gap: 12px; padding: 10px 0; min-height: 44px; box-sizing: border-box; }
    :host([oeffnen]) .z { cursor: pointer; border-radius: 10px; }
    :host([oeffnen]) .z:hover { background: color-mix(in srgb, var(--sw-text) 4%, transparent); }
    .t { flex: 1; min-width: 0; }
    b { display: block; font: var(--sw-schrift-text); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    small { display: block; font: var(--sw-schrift-klein); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .w { font: var(--sw-schrift-abschnitt); font-variant-numeric: tabular-nums; }
    .p { color: var(--sw-leise); font-size: 18px; line-height: 1; }
    ::slotted([slot="ende"]) { flex: none; }
  `];
  constructor() { super(); this.symbol = ""; this.titel = ""; this.unter = ""; this.wert = ""; this.oeffnen = false; }
  private _los() { if (this.oeffnen) melde(this, "sw-oeffnen", { titel: this.titel }); }
  private _taste(e: KeyboardEvent) { if (this.oeffnen && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); this._los(); } }
  render() {
    return html`<div class="z" role=${this.oeffnen ? "button" : "listitem"} tabindex=${this.oeffnen ? 0 : -1} @click=${this._los} @keydown=${this._taste}>
      ${this.symbol ? html`<sw-symbol name=${this.symbol} groesse="30"></sw-symbol>` : nothing}
      <div class="t"><b>${this.titel}</b>${this.unter ? html`<small>${this.unter}</small>` : nothing}</div>
      ${this.wert ? html`<span class="w">${this.wert}</span>` : nothing}<slot name="ende"></slot>${this.oeffnen ? html`<span class="p" aria-hidden="true">›</span>` : nothing}</div>`;
  }
}
define("sw-zeile", SwZeile);

/** Karte mit Etikett und Zeilen, Trennlinien dazwischen. <sw-liste titel="Läuft gerade"><sw-zeile …></sw-zeile>…</sw-liste> */
export class SwListe extends LitElement {
  static properties = { titel: { type: String } };
  declare titel: string;
  static styles = css`
    :host { display: block; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 12px 16px 4px; }
    .e { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 2px 0 4px; }
    ::slotted(sw-zeile:not(:last-child)) { border-bottom: 1px solid var(--sw-linie); }
  `;
  constructor() { super(); this.titel = ""; }
  render() { return html`${this.titel ? html`<div class="e">${this.titel}</div>` : nothing}<div role="list"><slot></slot></div>`; }
}
define("sw-liste", SwListe);
