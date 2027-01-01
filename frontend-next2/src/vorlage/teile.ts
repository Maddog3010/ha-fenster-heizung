import { LitElement, css, html, nothing } from "lit";
import { define } from "../define";
import { SCHEIBE, TASTE, farbe, fokus, melde, type Art } from "../bausteine/gemeinsam";
import "../bausteine/symbol";

/** Karte der Schablone: Etikett oben, rechts Slot „aktion“, darunter Inhalt. <sw-karte titel="Verbrauch je Tag">…</sw-karte> */
export class SwKarte extends LitElement {
  static properties = { titel: { type: String }, fuellen: { type: Boolean, reflect: true } };
  declare titel: string; declare fuellen: boolean;
  static styles = css`
    :host { display: block; min-width: 0; }
    .k { ${SCHEIBE} border-radius: var(--sw-rund-karte); padding: 14px 16px 16px; box-sizing: border-box; height: 100%; }
    :host([fuellen]) .k { display: flex; flex-direction: column; } :host([fuellen]) .i { flex: 1; min-height: 0; overflow: auto; }
    .h { display: flex; align-items: center; gap: 10px; min-height: 24px; margin-bottom: 10px; }
    .e { flex: 1; font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); }
  `;
  constructor() { super(); this.titel = ""; this.fuellen = false; }
  render() {
    return html`<section class="k" aria-label=${this.titel || nothing}>${this.titel ? html`<div class="h"><span class="e">${this.titel}</span><slot name="aktion"></slot></div>` : nothing}<div class="i"><slot></slot></div></section>`;
  }
}
define("sw-karte", SwKarte);

export interface BilanzWert { titel: string; wert: string; einheit?: string; vergleich?: string; art?: Art; trend?: "auf" | "ab" | ""; gut?: boolean; mehr?: string }

/**
 * Bilanz: 3–4 große Zahlen mit Vergleich in einer Karte. Mit „mehr“ lässt sich eine Zahl antippen, das meldet „sw-mehr“. Ordnet sich nach eigener Breite: 4 nebeneinander, 2×2 oder untereinander.
 * <sw-bilanz .werte=${[{titel:"Erzeugt", wert:"412", einheit:"kWh", vergleich:"+18 % zum Vormonat", art:"sonne", trend:"auf", gut:true}]}></sw-bilanz>
 */
export class SwBilanz extends LitElement {
  static properties = { werte: { type: Array }, _sp: { state: true } };   /* als Eigenschaft oder als JSON-Attribut (Seiten aus dem Panel) */
  declare werte: BilanzWert[]; declare _sp: number;
  private _ro?: ResizeObserver;
  static styles = [fokus, css`
    :host { display: block; min-width: 0; }
    .b { display: grid; ${SCHEIBE} border-radius: var(--sw-rund-karte); overflow: hidden; }
    .z { padding: 14px 18px; min-width: 0; }
    .z + .z { border-left: 1px solid var(--sw-linie); }
    .b.s2 .z:nth-child(odd) { border-left: 0; } .b.s2 .z:nth-child(n+3) { border-top: 1px solid var(--sw-linie); }
    .b.s1 .z { border-left: 0; } .b.s1 .z + .z { border-top: 1px solid var(--sw-linie); }
    .t { font: var(--sw-schrift-klein); font-weight: 600; color: var(--sw-leise); }
    .w { font: var(--sw-schrift-anzeige); font-size: 30px; letter-spacing: -.01em; font-variant-numeric: tabular-nums; margin-top: 4px; white-space: nowrap; }
    .w small { font: var(--sw-schrift-text); font-weight: 600; color: var(--sw-leise); margin-left: 4px; }
    .v { font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    button.z { all: unset; box-sizing: border-box; cursor: pointer; padding: 14px 18px; min-width: 0; } .z + button.z { border-left: 1px solid var(--sw-linie); }
    .b.s2 button.z:nth-child(odd), .b.s1 button.z { border-left: 0; } .b.s2 button.z:nth-child(n+3), .b.s1 .z + button.z { border-top: 1px solid var(--sw-linie); }
    .v.gut { color: var(--sw-gut); } .v.schlecht { color: var(--sw-schlecht); }
  `];
  constructor() { super(); this.werte = []; this._sp = 4; }
  connectedCallback() {
    super.connectedCallback();
    const sp = (w: number) => { const n = (this.werte || []).length || 4; return w >= 150 * n ? n : w >= 300 ? 2 : 1; };
    this._ro = new ResizeObserver((e) => { const s = sp(e[0].contentRect.width); if (s !== this._sp) this._sp = s; });
    this._ro.observe(this);
    const w0 = this.getBoundingClientRect().width; if (w0) this._sp = sp(w0);
  }
  disconnectedCallback() { super.disconnectedCallback(); this._ro?.disconnect(); }
  get spalten() { return this._sp; }
  render() {
    const W = (this.werte || []).slice(0, 4), s = Math.min(this._sp, W.length || 1);
    return html`<div class="b s${s}" role="group" aria-label="Bilanz" style="grid-template-columns:repeat(${s},minmax(0,1fr))">${W.map((w) => {
      const pf = w.trend === "auf" ? "↑ " : w.trend === "ab" ? "↓ " : "", kl = w.gut === true ? "gut" : w.gut === false ? "schlecht" : "";
      const inhalt = html`<div class="t">${w.titel}${w.mehr ? " ›" : ""}</div><div class="w" style="color:${farbe(w.art)}">${w.wert}${w.einheit ? html`<small>${w.einheit}</small>` : nothing}</div>
        ${w.vergleich ? html`<div class="v ${kl}">${pf}${w.vergleich}</div>` : nothing}`;
      return w.mehr ? html`<button class="z" @click=${() => melde(this, "sw-mehr", { mehr: w.mehr })}>${inhalt}</button>` : html`<div class="z">${inhalt}</div>`;
    })}</div>`;
  }
}
define("sw-bilanz", SwBilanz);

export interface Verbindung { modul: string; symbol: string; titel: string; text?: string; wert?: string; richtung?: "liefert" | "nutzt" }

/**
 * „Verbunden mit“: welche Module Werte liefern oder nutzen – mit einer Zahl aus dem anderen Modul.
 * Antippen öffnet das Modul („sw-navigiere“ act hzgo). Module, die nicht aktiv sind (Eigenschaft module), sind nicht anklickbar.
 */
export class SwVerbunden extends LitElement {
  static properties = { eintraege: { type: Array }, module: { type: Array }, titel: { type: String } };
  declare eintraege: Verbindung[]; declare module: string[] | null; declare titel: string;
  static styles = [fokus, css`
    :host { display: block; }
    .k { ${SCHEIBE} border-radius: var(--sw-rund-karte); padding: 12px 10px 6px; }
    .e { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 2px 6px 6px; }
    button { all: unset; box-sizing: border-box; width: 100%; display: grid; grid-template-columns: 34px minmax(0, 1fr) auto 12px; gap: 10px; align-items: center;
      padding: 8px 6px; border-radius: 10px; cursor: pointer; }
    button:hover:not([disabled]) { background: color-mix(in srgb, var(--sw-text) 4%, transparent); }
    button[disabled] { cursor: default; opacity: .6; }
    button:focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 0; }
    .s { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; ${TASTE} }
    b { display: block; font: var(--sw-schrift-text); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    small { display: block; font: var(--sw-schrift-klein); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .w { font: var(--sw-schrift-text); font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .r { font: var(--sw-schrift-klein); color: var(--sw-leise); }
  `];
  constructor() { super(); this.eintraege = []; this.module = null; this.titel = "Verbunden mit"; }
  private _darf(v: Verbindung) { return !this.module || this.module.includes(v.modul); }
  render() {
    const E = this.eintraege || [];
    if (!E.length) return nothing;
    return html`<section class="k" aria-label=${this.titel}><div class="e">${this.titel}</div>${E.map((v) => html`<button ?disabled=${!this._darf(v)} data-modul=${v.modul}
        style="--f:var(--sw-modul-${v.modul}, var(--sw-akzent))" aria-label=${`${v.titel}: ${v.richtung === "nutzt" ? "nutzt Werte von hier" : "liefert Werte"}${v.wert ? `, ${v.wert}` : ""}`}
        @click=${() => this._darf(v) && melde(this, "sw-navigiere", { act: "hzgo", k: v.modul })}>
        <span class="s" aria-hidden="true"><sw-symbol name=${v.symbol} groesse="24"></sw-symbol></span>
        <span><b>${v.titel}</b><small>${v.richtung === "nutzt" ? "nutzt · " : v.richtung === "liefert" ? "liefert · " : ""}${v.text || ""}</small></span>
        <span class="w">${v.wert || ""}</span><span class="r" aria-hidden="true">${this._darf(v) ? "›" : ""}</span></button>`)}</section>`;
  }
}
define("sw-verbunden", SwVerbunden);

/** Tipp in der Seitenspalte. <sw-tipp>Die Wärmepumpe läuft am günstigsten …</sw-tipp> */
export class SwTipp extends LitElement {
  static properties = { titel: { type: String } };
  declare titel: string;
  static styles = css`
    :host { display: block; }
    .t { display: flex; gap: 10px; padding: 12px 14px; border-radius: var(--sw-rund-karte); ${SCHEIBE} font: var(--sw-schrift-klein); color: var(--sw-text); }
    b { display: block; color: var(--sw-sonne); margin-bottom: 2px; }
    .i { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; background: var(--sw-sonne); color: var(--sw-blatt); font-weight: 800; font-size: 13px; }
  `;
  constructor() { super(); this.titel = "Tipp"; }
  render() { return html`<aside class="t"><span class="i" aria-hidden="true">!</span><div><b>${this.titel}</b><slot></slot></div></aside>`; }
}
define("sw-tipp", SwTipp);

/** Blättern im Zeitraum: ‹ Dezember 2026 ›. Ereignis „sw-blaettern“ {schritt: -1 | 1}. „ende“ sperrt das Weiterblättern. */
export class SwBlaettern extends LitElement {
  static properties = { text: { type: String }, ende: { type: Boolean } };
  declare text: string; declare ende: boolean;
  static styles = [fokus, css`
    :host { display: inline-flex; }
    div { display: flex; align-items: center; gap: 2px; height: 40px; padding: 0 3px; border-radius: var(--sw-rund-knopf); ${TASTE} }
    button { all: unset; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 9px; cursor: pointer; color: var(--sw-text); font-size: 18px; }
    button:hover:not([disabled]) { background: var(--sw-flaeche3); } button[disabled] { opacity: .35; cursor: default; }
    button:focus-visible { outline: 2px solid var(--sw-akzent); }
    span { font: var(--sw-schrift-text); font-weight: 600; min-width: 120px; text-align: center; padding: 0 4px; font-variant-numeric: tabular-nums; }
  `];
  constructor() { super(); this.text = ""; this.ende = false; }
  render() {
    return html`<div role="group" aria-label="Zeitraum blättern"><button aria-label="zurück" @click=${() => melde(this, "sw-blaettern", { schritt: -1 })}>‹</button>
      <span aria-live="polite">${this.text}</span><button aria-label="weiter" ?disabled=${this.ende} @click=${() => melde(this, "sw-blaettern", { schritt: 1 })}>›</button></div>`;
  }
}
define("sw-blaettern", SwBlaettern);
