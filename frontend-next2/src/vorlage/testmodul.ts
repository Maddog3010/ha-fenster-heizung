import { css, html } from "lit";
import { define } from "../define";
import { SwModul } from "../kern/modul";
import type { Reihe } from "../bausteine/diagramm";
import type { BilanzWert, Verbindung } from "./teile";
import "./modulseite";
import "./teile";
import "../bausteine";

const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

/** feste Beispielwerte (kein Zufall: Bild-Tests müssen gleich bleiben) */
function tage(n: number, bis: number): Reihe[] {
  const s: (number | null)[] = [], a: (number | null)[] = [], g: (number | null)[] = [];
  for (let i = 0; i < n; i++) {
    if (i >= bis) { s.push(null); a.push(null); g.push(null); continue; }
    const k = (i * 37) % 11;
    s.push(Math.round((4 + k * 1.3 + (i % 3)) * 10) / 10);
    a.push(Math.round((1.5 + ((i * 5) % 4) * .6) * 10) / 10);
    g.push(Math.round((2 + ((i * 7) % 5) * .9) * 10) / 10);
  }
  return [{ name: "Sonne", art: "sonne", werte: s }, { name: "Akku", art: "gut", werte: a }, { name: "Netz", art: "schlecht", werte: g }];
}

/**
 * Testmodul der Schablone (N4.0): eine Energie-Seite mit Beispielwerten. Zeigt Kopf mit Zeitraum und Blättern, Bilanz,
 * Hauptbild (Verbrauch je Tag), zwei Detail-Karten, Seitenspalte (Zusammensetzung, Verbunden mit, Tipp) und das
 * Einstellungen-Blatt am Ort. Nur für Tests und Vorschau – Modul 3 selbst folgt in N4.1.
 */
export class SwSchabloneTest extends SwModul {
  static properties = { anordnung: { type: String }, _z: { state: true }, _m: { state: true }, _blatt: { state: true }, _aend: { state: true } };
  declare anordnung: "auto" | "wand"; declare _z: string; declare _m: number; declare _blatt: boolean; declare _aend: number;
  static styles = css`
    :host { display: block; }
    .zs { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; align-items: center; }
    .lg { display: grid; gap: 8px; font: var(--sw-schrift-klein); }
    .lg i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 8px; vertical-align: -1px; }
    .lg b { float: right; font-variant-numeric: tabular-nums; }
    .tr { display: flex; align-items: flex-end; gap: 10px; min-height: 150px; }
    .tr div { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .tr i { display: block; border-radius: 8px; }
    .tr b { color: var(--sw-text); }
    .vb { display: grid; gap: 10px; }
    .vb div { display: grid; grid-template-columns: 28px minmax(0, 1fr) 90px; gap: 10px; align-items: center; font: var(--sw-schrift-klein); }
    .vb small { color: var(--sw-leise); display: block; }
    .vb u { display: block; height: 6px; border-radius: 3px; background: var(--sw-flaeche3); text-decoration: none; overflow: hidden; }
    .vb u span { display: block; height: 100%; background: var(--sw-info); border-radius: 3px; }
    .ez { display: grid; gap: 14px; padding: 4px 0 20px; }
    .ez .r { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 6px 0; border-bottom: 1px solid var(--sw-linie); font: var(--sw-schrift-text); }
    .ez p { margin: 0; font: var(--sw-schrift-klein); color: var(--sw-leise); }
  `;
  constructor() { super(); this.modul = "en"; this.anordnung = "auto"; this._z = "monat"; this._m = 11; this._blatt = false; this._aend = 0; }

  protected zeichne() {
    const wand = this.anordnung === "wand";
    const bil: BilanzWert[] = [
      { titel: "Erzeugt", wert: "412", einheit: "kWh", vergleich: "+18 % zum Vormonat", art: "sonne", trend: "auf", gut: true },
      { titel: "Verbraucht", wert: "386", einheit: "kWh", vergleich: "−4 % zum Vormonat", art: "info", trend: "ab", gut: true },
      { titel: "Autarkie", wert: "71", einheit: "%", vergleich: "Ziel 70 % erreicht", art: "gut", gut: true },
      { titel: "Gespart", wert: "118,40", einheit: "€", vergleich: "bei 31,2 ct/kWh", art: "akzent" },
    ];
    const ver: Verbindung[] = [
      { modul: "gs", symbol: "plug", titel: "Gerätestrom", text: "Waschmaschine läuft mit 92 % Sonne", wert: "38 kWh", richtung: "nutzt" },
      { modul: "ev", symbol: "car", titel: "E-Auto", text: "11 Ladungen", wert: "74 kWh", richtung: "nutzt" },
      { modul: "dt", symbol: "price", titel: "Stromtarif", text: "Preis jetzt", wert: "28,4 ct", richtung: "liefert" },
      { modul: "sp", symbol: "forecast", titel: "Solar-Prognose", text: "Morgen", wert: "11 kWh", richtung: "liefert" },
    ];
    const n = 31, lab = Array.from({ length: n }, (_, i) => String(i + 1));
    return html`<sw-modulseite modul="en" symbol="energyMix" titel="Energie" satz="Diesen Monat deckt die Sonne 71 % – 9 Tage ganz ohne Netz." einstellungen
        anordnung=${wand ? "wand" : "auto"} @sw-einstellungen=${() => { this._blatt = true; }}>
      <sw-umschalter slot="steuerung" beschriftung="Zeitraum" .optionen=${[{ wert: "tag", text: "Tag" }, { wert: "woche", text: "Woche" }, { wert: "monat", text: "Monat" }, { wert: "jahr", text: "Jahr" }]}
        wert=${this._z} @sw-wechsel=${(e: CustomEvent) => { this._z = e.detail.wert; }}></sw-umschalter>
      <sw-blaettern slot="steuerung" text=${`${MONATE[(this._m + 12) % 12]} 2026`} ?ende=${this._m >= 11} @sw-blaettern=${(e: CustomEvent) => { this._m = Math.min(11, this._m + e.detail.schritt); }}></sw-blaettern>
      <sw-bilanz slot="bilanz" .werte=${bil}></sw-bilanz>
      <sw-karte titel="Verbrauch je Tag · Woher" ?fuellen=${wand}>
        <sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe=${wand ? 260 : 240} .beschriftungen=${lab} .reihen=${tage(n, 19)}></sw-diagramm>
      </sw-karte>
      <sw-karte slot="details" titel="Kosten-Treppe">
        <div class="tr" role="img" aria-label="Ohne Anlage 154 €, Sonne −62 €, Akku −24 €, bezahlt 68 €">
          <div><b>154 €</b><i style="height:96px;background:var(--sw-schlecht)"></i>Ohne Anlage</div>
          <div><b>−62 €</b><i style="height:38px;background:var(--sw-sonne)"></i>Sonne</div>
          <div><b>−24 €</b><i style="height:16px;background:var(--sw-gut)"></i>Akku</div>
          <div><b>68 €</b><i style="height:44px;background:var(--sw-info)"></i>Bezahlt</div></div>
      </sw-karte>
      <sw-karte slot="details" titel="Größte Verbraucher">
        <div class="vb">${[["heatpump", "Wärmepumpe", "126 kWh", 33], ["car", "E-Auto", "74 kWh", 19], ["washer", "Waschen & Trocknen", "38 kWh", 10]].map(([s, t, w, p]) =>
          html`<div><sw-symbol name=${s} groesse="26"></sw-symbol><span>${t}<small>${w} · ${p} %</small></span><u><span style="width:${(p as number) * 3}%"></span></u></div>`)}</div>
      </sw-karte>
      <sw-karte slot="seite" titel="Herkunft im Dezember">
        <div class="zs"><sw-ring wert="71" art="gut" groesse="104" text="71 %" beschriftung="Autarkie 71 %"></sw-ring>
          <div class="lg"><span><i style="background:var(--sw-sonne)"></i>Sonne <b>55 %</b></span><span><i style="background:var(--sw-gut)"></i>Akku <b>16 %</b></span><span><i style="background:var(--sw-schlecht)"></i>Netz <b>29 %</b></span></div></div>
      </sw-karte>
      <sw-verbunden slot="seite" .eintraege=${ver}></sw-verbunden>
      ${wand ? "" : html`<sw-tipp slot="seite">Die Wärmepumpe läuft an sonnigen Tagen am günstigsten zwischen 11 und 14 Uhr. Im Dezember wären so 8 € weniger angefallen.</sw-tipp>`}
    </sw-modulseite>
    <sw-blatt titel="Energie einstellen" ?offen=${this._blatt} @sw-schliessen=${() => { this._blatt = false; }}>
      <div class="ez">
        <div class="r"><span>Kosten in der Bilanz zeigen</span><sw-schalter beschriftung="Kosten in der Bilanz zeigen" an @sw-wechsel=${() => { this._aend++; }}></sw-schalter></div>
        <div class="r"><span>Vergleich mit dem Vormonat</span><sw-schalter beschriftung="Vergleich mit dem Vormonat" an @sw-wechsel=${() => { this._aend++; }}></sw-schalter></div>
        <div class="r"><span>Akku getrennt ausweisen</span><sw-schalter beschriftung="Akku getrennt ausweisen" @sw-wechsel=${() => { this._aend++; }}></sw-schalter></div>
        <p>Energiequellen und Preise stehen unter Einstellungen › Haus – hier nur, wie Energie sie zeigt.</p>
      </div>
      <sw-speichern-leiste slot="fuss" anzahl=${this._aend} @sw-verwerfen=${() => { this._aend = 0; }} @sw-speichern=${() => { this._aend = 0; this._blatt = false; }}></sw-speichern-leiste>
    </sw-blatt>`;
  }
}
define("sw-schablone-test", SwSchabloneTest);
