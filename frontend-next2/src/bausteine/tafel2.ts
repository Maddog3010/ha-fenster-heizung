import { LitElement, css, html } from "lit";
import { define } from "../define";
import "./chip"; import "./etikett"; import "./knopf"; import "./liste"; import "./ring"; import "./bereich"; import "./diagramm";

const tage = Array.from({ length: 19 }, (_, i) => `${i + 1}.`);
const sonne = [4.1, 3.2, 9.8, 5.1, 3.6, 10.2, 7.5, 8.1, 6.9, 7.4, 5.0, 8.8, 9.3, 7.9, 6.1, 5.4, 4.2, 6.6, 9.8];
const akku = [1.2, 0.8, 1.6, 0.9, 0.7, 1.9, 1.3, 1.8, 0.9, 1.1, 1.6, 1.2, 1.9, 1.5, 0.9, 0.8, 0.7, 1.3, 1.6];
const netz = [2.1, 2.9, 3.6, 3.0, 2.2, 3.9, 2.5, 3.8, 1.9, 2.3, 1.4, 2.6, 2.9, 2.2, 3.1, 4.4, 3.3, 2.1, 0.4];

/** Übersicht Bausteine II – Testseite für die Bild-Tests (N1.3). */
export class SwBausteineTafel2 extends LitElement {
  static styles = css`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g { display: grid; grid-template-columns: 1.6fr 1fr; gap: var(--sw-abstand-4); }
    .k { min-width: 0; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 16px 18px; }
    sw-etikett { margin-bottom: var(--sw-abstand-3); }
    .r { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-6); align-items: center; }
    .g3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sw-abstand-4); margin-top: var(--sw-abstand-4); }
    @media (max-width: 700px) { .g, .g3 { grid-template-columns: minmax(0, 1fr); } .r { flex-wrap: wrap; gap: var(--sw-abstand-4); } }
  `;
  render() {
    return html`
      <div class="g">
        <div class="k"><sw-etikett>Verbrauch je Tag – woher</sw-etikett>
          <sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe="190" titel="Verbrauch je Tag" auswahl="18" .beschriftungen=${tage}
            .reihen=${[{ name: "Sonne", art: "sonne", werte: sonne }, { name: "Akku", art: "gut", werte: akku }, { name: "Netz", art: "schlecht", werte: netz }]}></sw-diagramm></div>
        <div class="k"><sw-etikett>Haus heute</sw-etikett>
          <sw-diagramm typ="linie" einheit="kW" hoehe="190" titel="Hausverbrauch" .beschriftungen=${["6", "8", "10", "12", "14", "16", "18", "20", "22"]}
            .reihen=${[{ name: "Haus", art: "info", werte: [0.4, 0.9, 0.7, 1.3, 0.8, 0.6, 1.9, 1.2, null] }]}></sw-diagramm></div>
      </div>
      <div class="g3">
        <sw-liste titel="Läuft gerade">
          <sw-zeile symbol="washer" titel="Waschmaschine" unter="läuft · 38 min · 92 % Sonne" oeffnen><sw-chip slot="ende" art="gut" punkt>Läuft</sw-chip></sw-zeile>
          <sw-zeile symbol="dishwasher" titel="Spülmaschine" unter="bereit · beste Zeit 11–14 Uhr"><sw-knopf slot="ende" klein>Erinnern</sw-knopf></sw-zeile>
          <sw-zeile symbol="heatpump" titel="Wärmepumpe" unter="Warmwasser" wert="1,1 kW"></sw-zeile>
        </sw-liste>
        <div class="k"><sw-etikett>Ringe</sw-etikett><div class="r">
          <sw-ring wert="71" text="71" groesse="96" beschriftung="Autarkie 71 %"></sw-ring>
          <sw-ring wert="76" art="gut" symbol="battery" groesse="96" beschriftung="Akku 76 %"></sw-ring>
          <sw-ring wert="38" art="sonne" text="38" groesse="64" beschriftung="Prognose 38 %"></sw-ring></div></div>
        <sw-bereich zustand="leer" symbol="car" titel="Noch kein Auto verbunden" text="Wallbox und Fahrzeug in einer Minute einrichten." aktion="Auto verbinden"></sw-bereich>
      </div>
      <div class="g3">
        <sw-bereich zustand="laedt" titel="Lädt Verlauf …"></sw-bereich>
        <sw-bereich zustand="fehler" titel="Daten nicht erreichbar" text="Home Assistant hat nicht geantwortet." aktion="Nochmal versuchen"></sw-bereich>
        <div></div>
      </div>`;
  }
}
define("sw-bausteine-tafel2", SwBausteineTafel2);
