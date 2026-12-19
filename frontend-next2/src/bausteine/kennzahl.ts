import { LitElement, css, html, nothing } from "lit";
import { define } from "../define";
import { farbe, melde, type Art } from "./gemeinsam";
import "./symbol";
import "./knopf";

export type Zustand = "normal" | "laedt" | "fehler" | "leer";

/**
 * Kennzahl-Karte mit vier Zuständen, immer gleich groß:
 *   normal – Wert, Einheit, optional Verlauf (Slot „verlauf“) oder Unterzeile
 *   laedt  – Platzhalter statt Springen
 *   fehler – sagt, was fehlt, mit Knopf (Ereignis „sw-aktion“)
 *   leer   – ein Satz + ein Schritt (Knopf, Ereignis „sw-aktion“)
 * <sw-kennzahl titel="Solar jetzt" symbol="pvRoof" wert="3,2" einheit="kW" art="sonne"></sw-kennzahl>
 */
export class SwKennzahl extends LitElement {
  static properties = {
    titel: { type: String }, symbol: { type: String }, wert: { type: String }, einheit: { type: String }, art: { type: String },
    zustand: { type: String, reflect: true }, hinweis: { type: String }, aktion: { type: String }, unter: { type: String },
  };
  declare titel: string; declare symbol: string; declare wert: string; declare einheit: string; declare art: Art;
  declare zustand: Zustand; declare hinweis: string; declare aktion: string; declare unter: string;
  static styles = css`
    :host { display: block; }
    .k { background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 14px 16px;
      display: flex; flex-direction: column; gap: 6px; min-height: 132px; box-sizing: border-box; }
    :host([zustand="fehler"]) .k { border-color: color-mix(in srgb, var(--sw-schlecht) 45%, transparent); }
    :host([zustand="leer"]) .k { border-style: dashed; }
    .h { display: flex; align-items: center; gap: 10px; font: var(--sw-schrift-klein); font-weight: 600; color: var(--sw-leise); min-height: 26px; }
    .w { font: var(--sw-schrift-anzeige); font-size: 28px; letter-spacing: -.01em; font-variant-numeric: tabular-nums; }
    .w small { font: var(--sw-schrift-text); font-weight: 600; color: var(--sw-leise); margin-left: 3px; }
    .u { font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .f { font: var(--sw-schrift-klein); color: var(--sw-schlecht); }
    .l { font: var(--sw-schrift-text); color: var(--sw-leise); }
    .sk { border-radius: 8px; background: linear-gradient(90deg, var(--sw-flaeche2), var(--sw-flaeche3), var(--sw-flaeche2)); background-size: 200% 100%;
      animation: glanz 1.4s linear infinite; }
    @keyframes glanz { to { background-position: -200% 0; } }
    @media (prefers-reduced-motion: reduce) { .sk { animation: none; } }
    ::slotted([slot="verlauf"]) { display: block; margin-top: auto; }
    sw-knopf { margin-top: auto; align-self: flex-start; }
  `;
  constructor() {
    super();
    this.titel = ""; this.symbol = ""; this.wert = ""; this.einheit = ""; this.art = "neutral"; this.zustand = "normal";
    this.hinweis = ""; this.aktion = ""; this.unter = "";
  }
  private _aktion() { melde(this, "sw-aktion", { titel: this.titel, zustand: this.zustand }); }
  private _kopf() { return html`<div class="h">${this.symbol ? html`<sw-symbol name=${this.symbol} groesse="26"></sw-symbol>` : nothing}<span>${this.titel}</span></div>`; }
  render() {
    const z = this.zustand;
    if (z === "laedt") {
      return html`<div class="k" aria-busy="true" aria-label=${`${this.titel} lädt`}><div class="h"><span class="sk" style="width:26px;height:26px;border-radius:50%"></span><span class="sk" style="width:90px;height:12px"></span></div>
        <span class="sk" style="width:110px;height:28px;margin-top:4px"></span><span class="sk" style="width:100%;height:22px;margin-top:auto"></span></div>`;
    }
    if (z === "fehler") {
      return html`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="w" style="color:var(--sw-leise)">—</div>
        <div class="f">${this.hinweis || "Kein Wert"}</div>${this.aktion ? html`<sw-knopf klein @click=${this._aktion}>${this.aktion}</sw-knopf>` : nothing}</div>`;
    }
    if (z === "leer") {
      return html`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="l">${this.hinweis || "Noch nicht eingerichtet."}</div>
        ${this.aktion ? html`<sw-knopf art="haupt" klein @click=${this._aktion}>＋ ${this.aktion}</sw-knopf>` : nothing}</div>`;
    }
    return html`<div class="k" role="group" aria-label=${`${this.titel}: ${this.wert} ${this.einheit}`}>${this._kopf()}
      <div class="w" style="color:${this.art === "neutral" ? "var(--sw-text)" : farbe(this.art)}">${this.wert}${this.einheit ? html`<small>${this.einheit}</small>` : nothing}</div>
      ${this.unter ? html`<div class="u">${this.unter}</div>` : nothing}<slot name="verlauf"></slot></div>`;
  }
}
define("sw-kennzahl", SwKennzahl);
