import { css, html, nothing, svg } from "lit";
import { define } from "../define";
import { SwModul } from "../kern/modul";
import { melde } from "../bausteine/gemeinsam";
import type { Reihe } from "../bausteine/diagramm";
import type { BilanzWert, Verbindung } from "../vorlage/teile";
import "../vorlage";
import "../bausteine";

export interface EnergieDaten {
  status: "ok" | "einrichten" | "keine_werte";
  satz: string;
  zeitraum: "day" | "week" | "month" | "year";
  periode: string;
  ende: boolean;
  heute: boolean;
  bilanz: BilanzWert[];
  verlauf: { titel: string; beschriftungen: string[]; reihen: Reihe[]; einheit: string } | null;
  herkunft: { titel: string; autarkie: number | null; sonne: number; akku: number; netz: number } | null;
  kosten: { ohne: number; eigen: number; verguetung: number; netto: number; preis: string } | null;
  verbraucher: { symbol: string; titel: string; kwh: number; anteil: number }[] | null;
  verbraucherTitel?: string;
  verbraucherHinweis: string;
  verbunden: Verbindung[];
  tipp: string;
  hinweis: string;
  admin: boolean;
}

const ZR = [{ wert: "day", text: "Tag" }, { wert: "week", text: "Woche" }, { wert: "month", text: "Monat" }, { wert: "year", text: "Jahr" }];
const zahl = (v: number, d = 1) => v.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
const eur = (v: number) => `${v < 0 ? "−" : ""}${zahl(Math.abs(v), 2)} €`;
const kwh = (v: number) => zahl(v, v >= 100 ? 0 : 1);

/**
 * Modul 3 · Energie in der Schablone (N4.1). Rein darstellend: die Werte rechnet das Panel aus der bisherigen Datenquelle
 * (Langzeitstatistik + Haus-Energiebuch) und übergibt sie als `daten`. Bedienung meldet „sw-navigiere“ mit den
 * bekannten Aktionen (enrange, enoff, mdst, hzgo) – so bleibt eine Wahrheit für Zeitraum und Einstellungen.
 */
export class SwEnergie extends SwModul {
  static properties = { daten: { attribute: false }, module: { attribute: false }, anordnung: { type: String } };
  declare daten: EnergieDaten | null; declare module: string[] | null; declare anordnung: "auto" | "wand";
  static styles = css`
    :host { display: block; }
    .tr svg { display: block; width: 100%; height: auto; overflow: visible; }
    .tr text { font: var(--sw-schrift-klein); fill: var(--sw-leise); }
    .tr text.w { font-weight: 700; fill: var(--sw-text); }
    .tr .fu { margin-top: 8px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .vb { display: grid; gap: 12px; }
    .vb .z { display: grid; grid-template-columns: 30px minmax(0, 1fr) minmax(60px, 30%); gap: 10px; align-items: center; font: var(--sw-schrift-text); }
    .vb small { display: block; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .vb u { display: block; height: 6px; border-radius: 3px; background: var(--sw-flaeche3); text-decoration: none; overflow: hidden; }
    .vb u span { display: block; height: 100%; border-radius: 3px; background: var(--sw-fuell-info); }
    .zs { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; align-items: center; }
    .lg { display: grid; gap: 8px; font: var(--sw-schrift-klein); }
    .lg i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 8px; vertical-align: -1px; }
    .lg b { float: right; font-variant-numeric: tabular-nums; }
    .leer { color: var(--sw-leise); font: var(--sw-schrift-text); padding: 4px 0; }
    .hw { font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 8px; }
    .heute { all: unset; cursor: pointer; font: var(--sw-schrift-text); font-weight: 600; color: var(--sw-akzent); padding: 0 6px; }
  `;
  constructor() { super(); this.modul = "en"; this.daten = null; this.module = null; this.anordnung = "auto"; }
  private _los(act: string, k = "") { melde(this, "sw-navigiere", { act, k }); }

  private _treppe(K: NonNullable<EnergieDaten["kosten"]>) {
    const W = 440, H = 170, base = 132, mx = Math.max(0.01, K.ohne, K.netto), k = 104 / mx, bw = 78;
    const st = [
      { l: "Ohne Anlage", v: K.ohne, von: 0, bis: K.ohne, f: "var(--sw-fuell-schlecht)" },
      { l: "Eigenverbrauch", v: -K.eigen, von: K.ohne - K.eigen, bis: K.ohne, f: "var(--sw-fuell-sonne)" },
      { l: "Vergütung", v: -K.verguetung, von: K.ohne - K.eigen - K.verguetung, bis: K.ohne - K.eigen, f: "var(--sw-fuell-gut)" },
      { l: K.netto >= 0 ? "Bezahlt" : "Plus", v: K.netto, von: Math.min(0, K.netto), bis: Math.max(0, K.netto), f: "var(--sw-fuell-info)" },
    ];
    const y = (v: number) => base - v * k;
    return svg`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label=${`Ohne Anlage ${eur(K.ohne)}, Eigenverbrauch spart ${eur(K.eigen)}, Vergütung ${eur(K.verguetung)}, ${K.netto >= 0 ? "bezahlt" : "Plus"} ${eur(Math.abs(K.netto))}`}>
      <defs><linearGradient id="trl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"></stop><stop offset=".45" stop-color="#fff" stop-opacity="0"></stop><stop offset="1" stop-color="#000" stop-opacity=".14"></stop></linearGradient></defs>
      <line x1="0" x2=${W} y1=${base} y2=${base} stroke="var(--sw-linie2)" />
      ${st.map((s, i) => {
        const x = 10 + i * 108, t = y(Math.max(s.von, s.bis)), h = Math.max(3, Math.abs(s.bis - s.von) * k);
        return svg`<rect x=${x} y=${t} width=${bw} height=${h} rx="7" fill=${s.f} /><rect x=${x} y=${t} width=${bw} height=${h} rx="7" fill="url(#trl)" />
          ${i < 3 ? svg`<line x1=${x + bw} x2=${x + 108} y1=${y(i === 0 ? K.ohne : s.von)} y2=${y(i === 0 ? K.ohne : s.von)} stroke="var(--sw-linie2)" stroke-dasharray="3 3" />` : nothing}
          <text class="w" x=${x + bw / 2} y=${t - 6} text-anchor="middle">${i === 1 || i === 2 ? "−" + eur(Math.abs(s.v)) : eur(Math.abs(s.v))}</text>
          <text x=${x + bw / 2} y=${H - 18} text-anchor="middle">${s.l}</text>`;
      })}</svg>`;
  }

  protected zeichne() {
    const D = this.daten, wand = this.anordnung === "wand";
    if (!D) return html`<sw-bereich zustand="laedt" titel="Energie"></sw-bereich>`;
    if (D.status === "einrichten") {
      return html`<sw-modulseite modul="en" symbol="energyMix" titel="Energie" satz="Solar, Netz und Akku auf einer Seite – Bilanz, Verlauf, Herkunft und Kosten.">
        <sw-bereich zustand="leer" symbol="energyMix" titel="Energie-Übersicht einrichten" text="Wähle den Sensor für die Solar-Leistung und den Netz-Sensor. Danach siehst du Bilanz, Verlauf, Herkunft und Kosten."
          aktion=${D.admin ? "Einrichten" : ""} @sw-aktion=${() => this._los("mdensetup")}></sw-bereich></sw-modulseite>`;
    }
    const steuerung = html`
      <sw-umschalter slot="steuerung" beschriftung="Zeitraum" .optionen=${ZR} wert=${D.zeitraum} @sw-wechsel=${(e: CustomEvent) => this._los("enrange", e.detail.wert)}></sw-umschalter>
      <sw-blaettern slot="steuerung" text=${D.periode} ?ende=${D.ende} @sw-blaettern=${(e: CustomEvent) => this._los("enoff", String(e.detail.schritt))}></sw-blaettern>
      ${D.ende ? nothing : html`<button slot="steuerung" class="heute" @click=${() => this._los("enoff", "0")}>Heute</button>`}`;
    const H = D.herkunft, K = D.kosten;
    const herkunft = H ? html`<sw-karte slot="seite" titel=${H.titel}><div class="zs">
        <sw-ring wert=${H.autarkie ?? 0} art="gut" groesse="104" text=${H.autarkie == null ? "–" : `${H.autarkie} %`} beschriftung=${`Autarkie ${H.autarkie ?? "–"} %`}></sw-ring>
        <div class="lg">${([["Sonne", H.sonne, "sonne"], ["Akku", H.akku, "gut"], ["Netz", H.netz, "schlecht"]] as [string, number, string][]).map(([l, v, f]) => {
          const s = H.sonne + H.akku + H.netz;
          return html`<span><i style="background:var(--sw-fuell-${f})"></i>${l} <b>${s > 0 ? Math.round(v / s * 100) : 0} %</b></span>`;
        })}<span style="color:var(--sw-leise)">Autarkie: Anteil ohne Netz</span></div></div></sw-karte>` : nothing;
    return html`<sw-modulseite modul="en" symbol="energyMix" titel="Energie" satz=${D.satz} ?einstellungen=${D.admin} ?ohne-titel=${wand} anordnung=${wand ? "wand" : "auto"}
        @sw-einstellungen=${() => this._los("n2sa0", "en|mdenset")}>
      ${steuerung}
      <sw-bilanz slot="bilanz" .werte=${D.bilanz}></sw-bilanz>
      <sw-karte titel=${D.verlauf ? D.verlauf.titel : "Verlauf"} ?fuellen=${wand}>
        ${D.verlauf ? html`<sw-diagramm typ="balken" gestapelt einheit=${D.verlauf.einheit} hoehe=${wand ? 250 : 250} dezimal="1" .beschriftungen=${D.verlauf.beschriftungen} .reihen=${D.verlauf.reihen}></sw-diagramm>`
          : html`<div class="leer">Für diesen Zeitraum gibt es noch keine Werte.</div>`}
        ${D.hinweis ? html`<div class="hw">${D.hinweis}</div>` : nothing}
      </sw-karte>
      <sw-karte slot="details" titel=${`Kosten · ${D.periode}`}>
        ${K ? html`<div class="tr">${this._treppe(K)}<div class="fu">${K.preis}</div></div>` : html`<div class="leer">Noch keine Werte für die Kosten.</div>`}
      </sw-karte>
      <sw-karte slot="details" titel=${D.verbraucherTitel || "Wohin der Strom geht"}>
        ${D.verbraucher && D.verbraucher.length ? html`<div class="vb">${D.verbraucher.map((v) => html`<div class="z"><sw-symbol name=${v.symbol} groesse="28"></sw-symbol>
            <span>${v.titel}<small>${kwh(v.kwh)} kWh · ${Math.round(v.anteil)} %</small></span><u><span style="width:${Math.min(100, v.anteil)}%"></span></u></div>`)}</div>`
          : html`<div class="leer">${D.verbraucherHinweis || "Keine Aufteilung für diesen Zeitraum."}</div>`}
      </sw-karte>
      ${herkunft}
      <sw-verbunden slot="seite" .eintraege=${D.verbunden} .module=${this.module}></sw-verbunden>
      ${D.tipp && !wand ? html`<sw-tipp slot="seite">${D.tipp}</sw-tipp>` : nothing}
    </sw-modulseite>`;
  }
}
define("sw-energie", SwEnergie);
