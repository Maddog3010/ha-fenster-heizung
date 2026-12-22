import { LitElement, css, html, nothing } from "lit";
import { define } from "../define";
import { fokus, melde } from "../bausteine/gemeinsam";
import "../bausteine/symbol";

export type Anordnung = "auto" | "wand";

/**
 * Modul-Schablone (N4.0): jede Modulseite gleich gebaut.
 *   Kopf       Symbol, Name, ein Satz; rechts Slot „steuerung“ (Zeitraum/Reiter, Blättern) und „Einstellungen“
 *   Bilanz     Slot „bilanz“ (meist <sw-bilanz>)
 *   Hauptbild  Standard-Slot – das, wofür man das Modul öffnet
 *   Details    Slot „details“ – Karten, zwei in der Breite
 *   Seite      Slot „seite“ – Zusammensetzung, <sw-verbunden>, <sw-tipp>
 * Anordnung: nach eigener Breite – ab 1 100 px zweispaltig (Seite rechts), darunter eine Spalte, unter 640 px gestapelt
 * mit kompaktem Kopf. anordnung="wand" ist der Tablet-Modus: drei Spalten (Bilanz · Hauptbild · Seite), ohne Scrollen.
 * Ereignis „sw-einstellungen“ beim Einstellungen-Knopf – das Modul öffnet dann sein Blatt am Ort.
 */
export class SwModulseite extends LitElement {
  static properties = {
    modul: { type: String }, symbol: { type: String }, titel: { type: String }, satz: { type: String },
    einstellungen: { type: Boolean }, anordnung: { type: String, reflect: true }, ohneTitel: { type: Boolean, attribute: "ohne-titel", reflect: true }, breitbild: { type: Boolean, reflect: true }, _form: { state: true },
  };
  declare modul: string; declare symbol: string; declare titel: string; declare satz: string; declare einstellungen: boolean;
  declare anordnung: Anordnung; declare ohneTitel: boolean; declare breitbild: boolean; declare _form: "breit" | "mittel" | "schmal";
  private _ro?: ResizeObserver;
  static styles = [fokus, css`
    :host { display: block; container-type: inline-size; --mf: var(--sw-modul-st); color: var(--sw-text); font: var(--sw-schrift-text); }
    .kopf { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 16px; }
    .sym { width: 52px; height: 52px; border-radius: 16px; display: grid; place-items: center; flex: none;
      background: color-mix(in srgb, var(--mf) 16%, var(--sw-flaeche2)); border: 1px solid color-mix(in srgb, var(--mf) 35%, transparent); }
    .tt { flex: 1 1 220px; min-width: 0; }
    h1 { margin: 0; font: var(--sw-schrift-titel); letter-spacing: -.01em; }
    .satz { margin: 2px 0 0; color: var(--sw-leise); font: var(--sw-schrift-text); }
    .st { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: flex-end; }
    .ek { display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border-radius: var(--sw-rund-knopf); cursor: pointer;
      background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); color: var(--sw-text); font: var(--sw-schrift-text); font-weight: 600; }
    .ek:hover { background: var(--sw-flaeche2); }
    .ek svg { width: 18px; height: 18px; }
    .g { display: grid; gap: 16px; align-items: start; }
    .haupt, .seite { display: grid; gap: 16px; min-width: 0; align-content: start; }
    .det { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    ::slotted(*) { min-width: 0; }
    /* breit: zweispaltig */
    :host([data-form="breit"]) .g { grid-template-columns: minmax(0, 1fr) 340px; }
    /* breitbild: das Hauptbild braucht die volle Breite (Hausfluss) – die Seitenspalte steht darunter in drei Spalten */
    :host([breitbild][data-form="breit"]) .g { grid-template-columns: minmax(0, 1fr); }
    :host([breitbild][data-form="breit"]) .seite { grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: start; }
    /* mittel: eine Spalte, die Seitenspalte darunter zweispaltig */
    :host([data-form="mittel"]) .seite { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    :host([data-form="mittel"]) .seite ::slotted(sw-tipp) { grid-column: 1 / -1; }
    :host([breitbild][data-form="breit"]) .seite ::slotted(sw-tipp) { grid-column: auto; }
    /* schmal: gestapelt, Kopf kompakt */
    :host([data-form="schmal"]) .kopf { gap: 10px; margin-bottom: 12px; }
    :host([data-form="schmal"]) .sym { width: 42px; height: 42px; border-radius: 13px; }
    :host([data-form="schmal"]) h1 { font-size: 20px; }
    :host([data-form="schmal"]) .st { flex-basis: 100%; justify-content: flex-start; }
    /* N7: Einstellungen oben rechts neben dem Titel, die Steuerung darunter hat die volle Breite */
    :host([data-form="schmal"]) .kopf.mit-ek { position: relative; padding-right: 50px; }
    :host([data-form="schmal"]) .kopf.mit-ek .st { flex: 0 0 calc(100% + 50px); margin-right: -50px; }
    :host([data-form="schmal"]) .kopf.mit-ek .ek { position: absolute; right: 0; top: 0; }
    :host([data-form="schmal"]) .det { grid-template-columns: minmax(0, 1fr); }
    :host([data-form="schmal"]) .g, :host([data-form="schmal"]) .haupt, :host([data-form="schmal"]) .seite, :host([data-form="schmal"]) .det { gap: 12px; }
    :host([data-form="schmal"]) .ek span { display: none; }
    :host([data-form="schmal"]) .ek { width: 40px; padding: 0; justify-content: center; }
    /* Wand (Tablet-Modus): drei Spalten, keine Seite scrollt */
    :host([anordnung="wand"]) { height: 100%; }
    :host([anordnung="wand"]) .w { display: grid; grid-template-rows: auto minmax(0, 1fr); height: 100%; }
    :host([anordnung="wand"]) .g { grid-template-columns: 280px minmax(0, 1fr) 320px; height: 100%; min-height: 0; align-items: stretch; }
    :host([anordnung="wand"]) .bil, :host([anordnung="wand"]) .haupt, :host([anordnung="wand"]) .seite { min-height: 0; overflow: hidden; }
    :host([anordnung="wand"]) .haupt { grid-template-rows: minmax(0, 1fr) auto; }
    :host([anordnung="wand"]) .det { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    :host([anordnung="wand"]) .kopf { margin-bottom: 12px; }
    /* Titel steht schon in der Kopfzeile drumherum (Tablet-Modus): nur die Steuerung bleibt */
    :host([ohne-titel]) .sym, :host([ohne-titel]) .tt { display: none; }
    :host([ohne-titel]) .st { flex: 1; justify-content: flex-start; }
  `];

  constructor() {
    super();
    this.modul = ""; this.symbol = ""; this.titel = ""; this.satz = ""; this.einstellungen = false; this.anordnung = "auto"; this.ohneTitel = false; this.breitbild = false; this._form = "breit";
  }
  connectedCallback() {
    super.connectedCallback();
    this._ro = new ResizeObserver((e) => {
      const w = e[0].contentRect.width, f = w >= 1100 ? "breit" : w >= 640 ? "mittel" : "schmal";
      if (f !== this._form) this._form = f;
    });
    this._ro.observe(this);
    const w0 = this.getBoundingClientRect().width;   /* gleich richtig zeichnen, nicht erst nach dem ersten Messen (kein Springen) */
    if (w0) this._form = w0 >= 1100 ? "breit" : w0 >= 640 ? "mittel" : "schmal";
  }
  disconnectedCallback() { super.disconnectedCallback(); this._ro?.disconnect(); }
  /** Gilt gerade: breit · mittel · schmal · wand (für Tests und Module) */
  get form(): string { return this.anordnung === "wand" ? "wand" : this._form; }
  updated() {
    this.dataset.form = this.anordnung === "wand" ? "wand" : this._form;
    if (this.modul) this.style.setProperty("--mf", `var(--sw-modul-${this.modul})`);
  }
  private _einst() { melde(this, "sw-einstellungen", { modul: this.modul }); }

  render() {
    const wand = this.anordnung === "wand";
    const kopf = html`<header class="kopf ${this.einstellungen ? "mit-ek" : ""}">
        ${this.symbol ? html`<div class="sym" aria-hidden="true"><sw-symbol name=${this.symbol} groesse=${this._form === "schmal" ? 30 : 36}></sw-symbol></div>` : nothing}
        <div class="tt"><h1>${this.titel}</h1>${this.satz ? html`<p class="satz">${this.satz}</p>` : nothing}</div>
        <div class="st"><slot name="steuerung"></slot>
          ${this.einstellungen ? html`<button class="ek" @click=${this._einst} aria-label=${`${this.titel} einstellen`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg><span>Einstellungen</span></button>` : nothing}
        </div></header>`;
    if (wand) {
      return html`<div class="w">${kopf}<div class="g">
        <div class="bil"><slot name="bilanz"></slot></div>
        <div class="haupt"><slot></slot><div class="det"><slot name="details"></slot></div></div>
        <aside class="seite" aria-label="Zusammenhang"><slot name="seite"></slot></aside></div></div>`;
    }
    return html`${kopf}<div class="g">
        <div class="haupt"><slot name="bilanz"></slot><slot></slot><div class="det"><slot name="details"></slot></div></div>
        <aside class="seite" aria-label="Zusammenhang"><slot name="seite"></slot></aside></div>`;
  }
}
define("sw-modulseite", SwModulseite);
