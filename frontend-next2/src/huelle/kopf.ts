import { LitElement, css, html, nothing } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { define } from "../define";
import { fokus, melde } from "../bausteine/gemeinsam";

export interface KopfAktion { act: string; k?: string; text: string; haupt?: boolean }
export interface KopfHinweis { text: string; quelle: string; farbe: string; act: string; k: string }
export interface KopfDaten {
  titel: string;
  unter: string;
  symbol?: string;                       // Grafik der Seite (SVG)
  farbe?: string;
  aktionen: KopfAktion[];                // Seitenknöpfe, die nur hier vorkommen (Fertig, Anzeige, …)
  wetter?: { text: string; symbol: string; act: string; k: string };
  hinweise: KopfHinweis[];
  profil: { name: string; menue: (KopfAktion & { symbol?: string })[]; info: [string, string][] };
}

/**
 * next2 N2.3 – schlanker Kopf am Desktop (64 px): Titel der Seite, Suche, Wetter, Glocke, Profil.
 * Tablet-Modus, Anpassen und Support stehen im Profil-Menü, die Info (Version, Zugang) ebenfalls.
 * Meldet `sw-navigiere` { act, k, seite? } wie die Seitenleiste.
 */
export class SwKopf extends LitElement {
  static properties = { daten: { attribute: false }, offen: { state: true } };
  declare daten?: KopfDaten;
  declare offen: "" | "glocke" | "profil";
  static styles = [fokus, css`
    :host { display: block; position: sticky; top: 0; z-index: 5; }
    header { height: 64px; box-sizing: border-box; display: flex; align-items: center; gap: 14px; padding: 0 22px;
      background: color-mix(in srgb, var(--sw-grund) 88%, transparent); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--sw-linie); color: var(--sw-text); font-family: var(--sw-schrift-familie); }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    .t { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 0 1 auto; }
    .t .s { width: 34px; height: 34px; display: grid; place-items: center; flex: none; }
    .t .s svg { width: 34px; height: 34px; }
    .t div { min-width: 0; }
    .t b { display: block; font: 700 17px/1.2 var(--sw-schrift-familie); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .t small { display: block; font: 500 12.5px/1.3 var(--sw-schrift-familie); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .such { flex: 0 1 380px; margin: 0 auto; height: 38px; border-radius: 12px; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2);
      display: flex; align-items: center; gap: 9px; padding: 0 12px; color: var(--sw-leise); font: 500 13.5px var(--sw-schrift-familie); min-width: 160px; }
    .such:hover { border-color: var(--sw-akzent); color: var(--sw-text); }
    .such kbd { margin-left: auto; font: 600 11px var(--sw-schrift-familie); border: 1px solid var(--sw-linie2); border-radius: 6px; padding: 1px 6px; color: var(--sw-leiser); }
    .r { display: flex; align-items: center; gap: 8px; flex: none; }
    .akt { height: 36px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--sw-linie2); font: 600 13px var(--sw-schrift-familie); display: flex; align-items: center; }
    .akt:hover { background: var(--sw-flaeche2); }
    .akt.haupt { background: var(--sw-akzent); border-color: var(--sw-akzent); color: var(--sw-auf-akzent); }
    .wx { height: 36px; padding: 0 12px 0 6px; border-radius: 999px; border: 1px solid var(--sw-linie2); display: flex; align-items: center; gap: 6px; font: 600 13px var(--sw-schrift-familie); }
    .wx svg { width: 24px; height: 24px; }
    .wx:hover, .ib:hover { background: var(--sw-flaeche2); }
    .ib { position: relative; width: 38px; height: 38px; border-radius: 12px; border: 1px solid var(--sw-linie2); display: grid; place-items: center; }
    .ib.auf { background: var(--sw-flaeche2); }
    .ib em { position: absolute; top: -6px; right: -6px; min-width: 18px; height: 18px; padding: 0 4px; box-sizing: border-box; border-radius: 9px; background: var(--sw-warnung);
      color: #1a1200; font: 800 10.5px/18px var(--sw-schrift-familie); text-align: center; font-style: normal; }
    .av { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, #6366f1, var(--sw-akzent)); display: grid; place-items: center;
      font: 700 14px var(--sw-schrift-familie); color: #fff; }
    .av.auf { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
    .pop { position: absolute; top: 58px; right: 18px; width: 340px; max-height: min(70vh, 520px); overflow: auto; z-index: 20; box-sizing: border-box;
      background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: var(--sw-rund-karte); box-shadow: var(--sw-schatten-hoch, 0 12px 32px rgba(0,0,0,.35));
      padding: 10px; font-family: var(--sw-schrift-familie); color: var(--sw-text); }
    .pop h4 { margin: 4px 6px 8px; font: 700 10.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leise); }
    .hw { display: flex; gap: 10px; width: 100%; padding: 9px 8px; border-radius: 10px; align-items: flex-start; }
    .hw:hover, .mz:hover { background: var(--sw-flaeche2); }
    .hw i { width: 9px; height: 9px; border-radius: 50%; margin-top: 5px; flex: none; }
    .hw b { display: block; font: 700 10px/1.2 var(--sw-schrift-familie); letter-spacing: .08em; color: var(--sw-leise); text-transform: uppercase; }
    .hw span { font: 500 13px/1.35 var(--sw-schrift-familie); }
    .leer { padding: 14px 8px; color: var(--sw-leise); font: 500 13px var(--sw-schrift-familie); }
    .lnk { display: block; padding: 8px; color: var(--sw-akzent); font: 600 12.5px var(--sw-schrift-familie); }
    .wer { display: flex; align-items: center; gap: 10px; padding: 6px 6px 10px; border-bottom: 1px solid var(--sw-linie); margin-bottom: 6px; font: 700 14px var(--sw-schrift-familie); }
    .mz { display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 8px; border-radius: 10px; font: 600 13.5px var(--sw-schrift-familie); }
    .mz .s { width: 22px; height: 22px; display: grid; place-items: center; }
    .mz .s svg { width: 22px; height: 22px; }
    .info { margin-top: 6px; padding: 8px; border-top: 1px solid var(--sw-linie); display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; font: 500 12.5px var(--sw-schrift-familie); }
    .info span { color: var(--sw-leise); }
    .info b { text-align: right; font-weight: 600; }
  `];

  constructor() { super(); this.offen = ""; }
  connectedCallback(): void {
    super.connectedCallback();
    this._zu = (e: Event) => { if (this.offen && !e.composedPath().includes(this)) this.offen = ""; };
    this._esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && this.offen) { this.offen = ""; }
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k" && this.offsetParent !== null) { e.preventDefault(); this.geh("n2suche", "", true); }   /* nur, wenn der Kopf zu sehen ist */
    };
    document.addEventListener("pointerdown", this._zu, true);
    document.addEventListener("keydown", this._esc);
  }
  disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this._zu) document.removeEventListener("pointerdown", this._zu, true);
    if (this._esc) document.removeEventListener("keydown", this._esc);
  }
  private _zu?: (e: Event) => void;
  private _esc?: (e: KeyboardEvent) => void;

  /** Info öffnen (Logo in der Seitenleiste) */
  zeigeInfo(): void { this.offen = "profil"; }

  private geh(act: string, k = "", seite = false): void { this.offen = ""; melde(this, "sw-navigiere", { act, k, seite }); }

  render() {
    const d = this.daten;
    if (!d) return nothing;
    const n = d.hinweise.length;
    return html`<header>
      <div class="t">${d.symbol ? html`<span class="s" aria-hidden="true">${unsafeHTML(d.symbol)}</span>` : nothing}<div><b>${d.titel}</b>${d.unter ? html`<small>${d.unter}</small>` : nothing}</div></div>
      <button class="such" @click=${() => this.geh("n2suche", "", true)} aria-label="Module suchen">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        Module suchen …<kbd>Strg K</kbd></button>
      <div class="r">
        ${d.aktionen.map((a) => html`<button class="akt ${a.haupt ? "haupt" : ""}" @click=${() => this.geh(a.act, a.k || "")}>${a.text}</button>`)}
        ${d.wetter ? html`<button class="wx" @click=${() => this.geh(d.wetter!.act, d.wetter!.k, true)} aria-label=${"Wetter: " + d.wetter.text}>${unsafeHTML(d.wetter.symbol)}${d.wetter.text}</button>` : nothing}
        <button class="ib ${this.offen === "glocke" ? "auf" : ""}" @click=${() => { this.offen = this.offen === "glocke" ? "" : "glocke"; }} aria-label=${"Meldungen" + (n ? ": " + n : "")} aria-expanded=${this.offen === "glocke"}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z M10 21h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${n ? html`<em>${n}</em>` : nothing}</button>
        <button class="av ${this.offen === "profil" ? "auf" : ""}" @click=${() => { this.offen = this.offen === "profil" ? "" : "profil"; }} aria-label="Profil und Info" aria-expanded=${this.offen === "profil"}>${(d.profil.name || "?").trim().charAt(0).toUpperCase()}</button>
      </div>
      ${this.offen === "glocke" ? html`<div class="pop" role="dialog" aria-label="Meldungen"><h4>${n ? `MELDUNGEN · ${n}` : "MELDUNGEN"}</h4>
        ${n ? d.hinweise.slice(0, 8).map((h) => html`<button class="hw" @click=${() => this.geh(h.act, h.k, true)}><i style="background:${h.farbe}"></i><span><b>${h.quelle}</b><span>${h.text}</span></span></button>`) : html`<div class="leer">Alles in Ordnung, keine Meldung.</div>`}
        ${n ? html`<button class="lnk" @click=${() => this.geh("mdgo", "st", true)}>Alle Hinweise auf der Startseite ›</button>` : nothing}</div>` : nothing}
      ${this.offen === "profil" ? html`<div class="pop" role="dialog" aria-label="Profil und Info">
        <div class="wer"><span class="av" aria-hidden="true">${(d.profil.name || "?").trim().charAt(0).toUpperCase()}</span>${d.profil.name}</div>
        ${d.profil.menue.map((m) => html`<button class="mz" @click=${() => this.geh(m.act, m.k || "")}><span class="s" aria-hidden="true">${unsafeHTML(m.symbol || "")}</span>${m.text}</button>`)}
        <div class="info">${d.profil.info.map(([a, b]) => html`<span>${a}</span><b>${b}</b>`)}</div>
        <button class="lnk" @click=${() => this.geh("mver")}>Änderungen ansehen ›</button></div>` : nothing}
    </header>`;
  }
}
define("sw-kopf", SwKopf);
