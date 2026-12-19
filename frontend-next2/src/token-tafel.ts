import { LitElement, css, html, nothing } from "lit";
import { define } from "./define";
import { ABSTAND, BEDEUTUNG, BEWEGUNG, FLAECHEN, MODULE, RUNDUNG, SCHRIFT } from "./tokens";

/** Übersicht aller Tokens – Testseite für die Bild-Tests (N1.1). Nutzt nur Variablen, keine festen Farben. */
export class SwTokenTafel extends LitElement {
  static styles = css`
    :host { display: block; padding: var(--sw-abstand-6); }
    h2 { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 0 0 var(--sw-abstand-3); }
    section { background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: var(--sw-abstand-4); margin-bottom: var(--sw-abstand-4); box-shadow: var(--sw-schatten-ebene1); }
    .reihe { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-3); }
    .feld { width: 96px; }
    .feld i { display: block; height: 44px; border-radius: var(--sw-rund-knopf); border: 1px solid var(--sw-linie2); }
    .feld b { display: block; font: var(--sw-schrift-klein); font-weight: 700; margin-top: var(--sw-abstand-1); }
    .feld small { font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .modul { display: flex; align-items: center; gap: var(--sw-abstand-2); font: var(--sw-schrift-klein); padding: var(--sw-abstand-1) var(--sw-abstand-2); border-left: 4px solid; border-radius: 8px; background: var(--sw-flaeche2); }
    .schrift div { display: flex; align-items: baseline; gap: var(--sw-abstand-4); padding: var(--sw-abstand-1) 0; border-bottom: 1px solid var(--sw-linie); }
    .schrift code { width: 110px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .ab { background: color-mix(in srgb, var(--sw-akzent) 35%, transparent); border: 1px solid var(--sw-akzent); }
    .rund { width: 84px; height: 44px; border: 1.5px solid var(--sw-akzent); display: grid; place-items: center; font: var(--sw-schrift-klein); color: var(--sw-akzent); }
    .zwei { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sw-abstand-4); }
    @media (max-width: 700px) { .zwei { grid-template-columns: minmax(0, 1fr); } .schrift code { width: 80px; } }
  `;
  render() {
    const feld = (n: string) => html`<div class="feld"><i style="background:var(--sw-${n})"></i><b>${n}</b><small>--sw-${n}</small></div>`;
    return html`
      <div class="zwei">
        <div>
          <section><h2>Flächen und Text</h2><div class="reihe">${Object.keys(FLAECHEN.dunkel).map(feld)}</div></section>
          <section><h2>Bedeutung</h2><div class="reihe">${Object.keys(BEDEUTUNG.dunkel).map(feld)}</div></section>
          <section><h2>Module</h2><div class="reihe">${Object.keys(MODULE).map((k) => html`<span class="modul" style="border-color:var(--sw-modul-${k})">${k}</span>`)}</div></section>
        </div>
        <div>
          <section class="schrift"><h2>Schrift</h2>${Object.keys(SCHRIFT).filter((k) => k !== "familie").map((k) => html`<div><code>${k}</code><span style="font:var(--sw-schrift-${k})${k === "etikett" ? ";letter-spacing:.12em;text-transform:uppercase" : ""}">${k === "anzeige" ? "71 %" : "Strom & Wärme"}</span></div>`)}</section>
          <section><h2>Abstände · Rundungen · Bewegung</h2>
            <div class="reihe" style="align-items:flex-end">${Object.keys(ABSTAND).map((k) => html`<i class="ab" style="width:var(--sw-abstand-${k});height:var(--sw-abstand-${k})"></i>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3)">${Object.keys(RUNDUNG).map((k) => html`<div class="rund" style="border-radius:var(--sw-rund-${k})">${k}</div>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3);font:var(--sw-schrift-klein);color:var(--sw-leise)">${Object.entries(BEWEGUNG).map(([k, w]) => (k === "kurve" ? nothing : html`<span>${k} ${w}</span>`))}</div>
          </section>
        </div>
      </div>`;
  }
}
define("sw-token-tafel", SwTokenTafel);
