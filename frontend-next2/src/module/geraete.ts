import { css, html, nothing } from "lit";
import { define } from "../define";
import { SwModul } from "../kern/modul";
import { melde } from "../bausteine/gemeinsam";
import type { Reihe } from "../bausteine/diagramm";
import type { BilanzWert, Verbindung } from "../vorlage/teile";
import "../vorlage";
import "../bausteine";

export interface Geraet {
  id: string; name: string; symbol: string; typ: string;
  zustand: "laeuft" | "fertig" | "bereit" | "dauer" | "leer";
  jetzt: string;            // „1,8 kW · seit 42 min“ oder „fertig 11:20“
  rest: { text: string; anteil: number } | null;
  mix: [number, number, number];   // kWh oder W: Sonne, Akku, Netz
  kwh: string; kosten: string; gespart: string; laeufe: number;
  fenster: { von: number; bis: number; text: string; morgen: boolean; erinnert: boolean } | null;
  rat: string;              // „Jetzt starten: 92 % Sonne“
}

export interface GeraeteDaten {
  status: "ok" | "leer" | "laedt";
  satz: string; hinweis: string;
  zeitraum: "day" | "week" | "month" | "year"; periode: string; ende: boolean;
  bilanz: BilanzWert[];
  geraete: Geraet[];
  verlauf: { titel: string; beschriftungen: string[]; reihen: Reihe[] } | null;
  tag: { von: number; bis: number; jetzt: number | null };   // Tagesleiste 6–22 Uhr (ms)
  eigen: number | null; mixSumme: [number, number, number];
  akku: { ct: string; text: string } | null;
  verbunden: Verbindung[]; tipp: string; admin: boolean;
}

const ZR = [{ wert: "day", text: "Tag" }, { wert: "week", text: "Woche" }, { wert: "month", text: "Monat" }, { wert: "year", text: "Jahr" }];
const F = ["var(--sw-fuell-sonne)", "var(--sw-fuell-gut)", "var(--sw-fuell-schlecht)"];
const CHIP: Record<string, [string, string]> = { laeuft: ["gut", "läuft"], fertig: ["akzent", "fertig"], bereit: ["neutral", "bereit"], dauer: ["neutral", "Dauerverbraucher"], leer: ["neutral", "keine Daten"] };
const hm = (t: number) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });

/**
 * Modul 4 · Gerätestrom in der Schablone (N4.2). Hauptbild sind die Geräte (Herkunft Sonne · Akku · Netz, läuft/fertig,
 * Restzeit), Details: Woher der Strom kam und die Startfenster aller Geräte mit „Erinnern“. Werte rechnet das Panel aus
 * fenster_heizung/gs_get; Bedienung über die bekannten Aktionen (gsrange, gsoff, gsset, gsdet, gsrem).
 */
export class SwGeraete extends SwModul {
  static properties = { daten: { attribute: false }, module: { attribute: false }, anordnung: { type: String } };
  declare daten: GeraeteDaten | null; declare module: string[] | null; declare anordnung: "auto" | "wand";
  static styles = css`
    :host { display: block; }
    .gr { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
    .g { all: unset; box-sizing: border-box; cursor: pointer; display: grid; gap: 10px; padding: 14px; border-radius: var(--sw-rund-karte);
      background: var(--sw-glas-scheibe); border: 1px solid var(--sw-glas-rand); transition: border-color var(--sw-zeit-schnell); }
    .g:hover { border-color: var(--sw-linie2); }
    .g:focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
    .g.laeuft { border-color: color-mix(in srgb, var(--sw-gut) 45%, transparent); background: color-mix(in srgb, var(--sw-gut) 9%, var(--sw-glas-scheibe)); }
    .k { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 12px; align-items: center; }
    .bild { width: 52px; height: 52px; border-radius: 14px; display: grid; place-items: center; background: var(--sw-flaeche2); }
    .k b { display: block; font: var(--sw-schrift-abschnitt); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .k small { display: flex; gap: 8px; align-items: center; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 2px; min-width: 0; }
    .k small span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mx { display: flex; gap: 1px; height: 10px; border-radius: 5px; overflow: hidden; background: var(--sw-glas-mulde); box-shadow: inset 0 1px 3px var(--sw-glas-schatten); }
    .mx i { display: block; height: 100%; box-shadow: inset 0 1px 0 rgba(255, 255, 255, .5), inset 0 -3px 4px rgba(0, 0, 0, .12); }
    .zl { display: flex; justify-content: space-between; gap: 8px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .zl b { color: var(--sw-text); font-variant-numeric: tabular-nums; }
    .rest { font: var(--sw-schrift-klein); color: var(--sw-gut); }
    .rest u { display: block; height: 4px; margin-top: 4px; border-radius: 2px; background: var(--sw-flaeche3); text-decoration: none; overflow: hidden; }
    .rest u i { display: block; height: 100%; background: var(--sw-fuell-gut); }
    .rat { font: var(--sw-schrift-klein); color: var(--sw-sonne); }
    /* Startfenster */
    .fw { display: grid; gap: 8px; }
    .fz { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto; grid-template-areas: "s n e" "b b b"; gap: 6px 10px; align-items: center; font: var(--sw-schrift-klein); }
    .fz sw-symbol { grid-area: s; } .fz b { grid-area: n; } .fz .er { grid-area: e; } .fz .bahn { grid-area: b; }
    .fz small { color: var(--sw-leise); font-weight: 500; margin-left: 6px; }
    .fz b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 13px; }
    .bahn { position: relative; height: 22px; border-radius: 6px; background: var(--sw-flaeche2); }
    .bahn i { position: absolute; top: 3px; bottom: 3px; border-radius: 5px; background: color-mix(in srgb, var(--sw-fuell-sonne) 55%, transparent); border: 1px solid var(--sw-fuell-sonne); box-sizing: border-box; }
    .bahn em { position: absolute; top: -2px; bottom: -2px; width: 2px; margin-left: -1px; background: var(--sw-akzent); }
    .er { all: unset; cursor: pointer; font: var(--sw-schrift-klein); font-weight: 700; color: var(--sw-akzent); padding: 4px 8px; border-radius: 8px; border: 1px solid var(--sw-linie2); white-space: nowrap; }
    .er.an { color: var(--sw-gut); border-color: color-mix(in srgb, var(--sw-gut) 40%, transparent); }
    .er:focus-visible { outline: 2px solid var(--sw-akzent); }
    .sk { display: flex; justify-content: space-between; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: -2px; }
    .zs { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; align-items: center; }
    .lg { display: grid; gap: 8px; font: var(--sw-schrift-klein); }
    .lg i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 8px; vertical-align: -1px; }
    .lg b { float: right; font-variant-numeric: tabular-nums; }
    .ak b { font: var(--sw-schrift-anzeige); font-size: 28px; } .ak small { font: var(--sw-schrift-text); color: var(--sw-leise); margin-left: 4px; }
    .ak p { margin: 4px 0 0; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .leer { color: var(--sw-leise); font: var(--sw-schrift-text); }
    .heute { all: unset; cursor: pointer; font: var(--sw-schrift-text); font-weight: 600; color: var(--sw-akzent); padding: 0 6px; }
    .hw { font: var(--sw-schrift-klein); color: var(--sw-warnung); margin-bottom: 4px; }
  `;
  constructor() { super(); this.modul = "gs"; this.daten = null; this.module = null; this.anordnung = "auto"; }
  private _los(act: string, k = "") { melde(this, "sw-navigiere", { act, k }); }

  private _geraet(g: Geraet) {
    const s = g.mix[0] + g.mix[1] + g.mix[2], [art, wort] = CHIP[g.zustand] || CHIP.bereit;
    return html`<button class="g ${g.zustand}" data-id=${g.id} aria-label=${`${g.name}: ${wort}. Geräte-Seite öffnen`} @click=${() => this._los("gsdet", g.id)}>
      <div class="k"><span class="bild" aria-hidden="true"><sw-symbol name=${g.symbol} groesse="40"></sw-symbol></span>
        <span><b>${g.name}</b><small><sw-chip art=${art} punkt>${wort}</sw-chip><span>${g.jetzt}</span></small></span></div>
      <div class="mx" role="img" aria-label=${s > 0 ? `Sonne ${Math.round(g.mix[0] / s * 100)} %, Akku ${Math.round(g.mix[1] / s * 100)} %, Netz ${Math.round(g.mix[2] / s * 100)} %` : "noch keine Daten"}>
        ${s > 0 ? g.mix.map((v, i) => html`<i style="width:${v / s * 100}%;background:${F[i]}"></i>`) : nothing}</div>
      ${g.rest ? html`<div class="rest">${g.rest.text}<u><i style="width:${Math.round(g.rest.anteil * 100)}%"></i></u></div>` : nothing}
      <div class="zl"><span><b>${g.kwh}</b> kWh</span><span>Kosten <b>${g.kosten}</b></span><span>gespart <b>${g.gespart}</b></span></div>
      ${g.rat ? html`<div class="rat">${g.rat}</div>` : nothing}
    </button>`;
  }

  private _fenster(D: GeraeteDaten) {
    const R = D.geraete.filter((g) => g.fenster), T = D.tag, sp = T.bis - T.von, p = (t: number) => Math.max(0, Math.min(100, (t - T.von) / sp * 100));
    if (!R.length) return html`<div class="leer">Gerade gibt es keine Empfehlung – alle Geräte laufen, sind fertig oder laufen dauernd.</div>`;
    return html`<div class="fw" role="list">${R.map((g) => {
      const f = g.fenster!;
      return html`<div class="fz" role="listitem"><sw-symbol name=${g.symbol} groesse="26"></sw-symbol><b>${g.name}<small>${f.text}</small></b>
        <div class="bahn" role="img" aria-label=${`${g.name}: ${f.text}`}><i style="left:${p(f.von)}%;width:${Math.max(2, p(f.bis) - p(f.von))}%"></i>${T.jetzt != null && !f.morgen ? html`<em style="left:${p(T.jetzt)}%"></em>` : nothing}</div>
        <button class="er ${f.erinnert ? "an" : ""}" aria-pressed=${f.erinnert ? "true" : "false"} @click=${() => this._los("gsrem", g.id)}>${f.erinnert ? "✓ erinnert" : `${f.morgen ? "morgen " : ""}${hm(f.von)} erinnern`}</button></div>`;
    })}<div class="sk" aria-hidden="true"><span>6 Uhr</span><span>10</span><span>14</span><span>18</span><span>22 Uhr</span></div></div>`;
  }

  protected zeichne() {
    const D = this.daten, wand = this.anordnung === "wand";
    if (!D || D.status === "laedt") return html`<sw-modulseite modul="gs" symbol="plug" titel="Gerätestrom" satz="Lade Gerätestrom …"><sw-kennzahl zustand="laedt" titel="Geräte"></sw-kennzahl></sw-modulseite>`;
    if (D.status === "leer") {
      return html`<sw-modulseite modul="gs" symbol="plug" titel="Gerätestrom" satz="Woher der Strom für Waschmaschine, Trockner und Co. kommt – und was er kostet.">
        <sw-bereich zustand="leer" symbol="washer" titel="Noch kein Gerät eingerichtet" text="Je Gerät ein Leistungssensor: Dann siehst du Sonne, Akku und Netz je Durchlauf, Kosten, Ersparnis und die beste Startzeit."
          aktion=${D.admin ? "Gerät hinzufügen" : ""} @sw-aktion=${() => this._los("gsset")}></sw-bereich></sw-modulseite>`;
    }
    const M = D.mixSumme, ms = M[0] + M[1] + M[2];
    return html`<sw-modulseite modul="gs" symbol="plug" titel="Gerätestrom" satz=${D.satz} ?einstellungen=${D.admin} ?ohne-titel=${wand} anordnung=${wand ? "wand" : "auto"} @sw-einstellungen=${() => this._los("n2sa0", "gs|gsset")}>
      <sw-umschalter slot="steuerung" beschriftung="Zeitraum" .optionen=${ZR} wert=${D.zeitraum} @sw-wechsel=${(e: CustomEvent) => this._los("gsrange", e.detail.wert)}></sw-umschalter>
      <sw-blaettern slot="steuerung" text=${D.periode} ?ende=${D.ende} @sw-blaettern=${(e: CustomEvent) => this._los("gsoff", String(e.detail.schritt))}></sw-blaettern>
      ${D.ende ? nothing : html`<button slot="steuerung" class="heute" @click=${() => this._los("gsoff", "0")}>Heute</button>`}
      <sw-bilanz slot="bilanz" .werte=${D.bilanz}></sw-bilanz>
      <sw-karte titel=${`Geräte · ${D.periode}`} ?fuellen=${wand}>${D.hinweis ? html`<div class="hw">${D.hinweis}</div>` : nothing}<div class="gr">${D.geraete.map((g) => this._geraet(g))}</div></sw-karte>
      <sw-karte slot="details" titel=${D.verlauf ? D.verlauf.titel : "Woher der Strom kam"}>
        ${D.verlauf ? html`<sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe="190" dezimal="2" .beschriftungen=${wand ? D.verlauf.beschriftungen.map((t) => (t.length > 7 ? t.slice(0, 6) + "…" : t)) : D.verlauf.beschriftungen} .reihen=${D.verlauf.reihen}></sw-diagramm>` : html`<div class="leer">Noch keine Durchläufe in diesem Zeitraum.</div>`}
      </sw-karte>
      <sw-karte slot="details" titel="Bestes Startfenster · 6–22 Uhr">${this._fenster(D)}</sw-karte>
      <sw-karte slot="seite" titel=${`Herkunft · ${D.periode}`}><div class="zs">
        <sw-ring wert=${D.eigen ?? 0} art="sonne" groesse="96" text=${D.eigen == null ? "–" : `${Math.round(D.eigen)} %`} beschriftung=${`eigener Strom ${D.eigen == null ? "–" : Math.round(D.eigen)} %`}></sw-ring>
        <div class="lg">${(["Sonne", "Akku", "Netz"] as const).map((l, i) => html`<span><i style="background:${F[i]}"></i>${l} <b>${ms > 0 ? Math.round(M[i] / ms * 100) : 0} %</b></span>`)}<span style="color:var(--sw-leise)">eigener Strom = Sonne + Akku</span></div></div></sw-karte>
      ${D.akku ? html`<sw-karte slot="seite" titel="Akku-Strom kostet"><div class="ak"><b>${D.akku.ct}</b><small>ct/kWh</small><p>${D.akku.text}</p></div></sw-karte>` : nothing}
      <sw-verbunden slot="seite" .eintraege=${D.verbunden} .module=${this.module}></sw-verbunden>
      ${D.tipp && !wand ? html`<sw-tipp slot="seite">${D.tipp}</sw-tipp>` : nothing}
    </sw-modulseite>`;
  }
}
define("sw-geraete", SwGeraete);
