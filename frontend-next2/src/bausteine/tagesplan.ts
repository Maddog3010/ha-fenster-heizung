import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { define } from "../define";
import { fokus, melde } from "./gemeinsam";
import "./symbol";

/** Ein Ereignis aus der Kern-Fähigkeit plan.heute (N3.1). */
export interface Ereignis {
  id: string; modul?: string; art: string; start: string; ende?: string | null; titel: string; text?: string; wichtig?: boolean;
}

const SYMBOL: Record<string, string> = { warnung: "shield", laden: "car", abfahrt: "car", akku: "battery", sonne: "sun", preis: "price", wetter: "weather", geraet: "washer", rollladen: "shutter" };
const FARBE: Record<string, string> = { warnung: "schlecht", laden: "info", abfahrt: "info", akku: "gut", sonne: "sonne", preis: "akzent", wetter: "info", geraet: "warnung", rollladen: "leise" };
const uhr = (t: number) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const ms = (s: string | null | undefined) => (s ? new Date(s).getTime() : NaN);
const farbe = (e: Ereignis) => (e.wichtig ? "var(--sw-schlecht)" : `var(--sw-${FARBE[e.art] || "akzent"})`);
const SPUR = 52;
interface Gruppe { id: string; name: string; symbol: string; arten: string[] }
const GRUPPEN: Gruppe[] = [
  { id: "warn", name: "Warnung", symbol: "shield", arten: ["warnung"] },
  { id: "sonne", name: "Sonne", symbol: "sun", arten: ["sonne"] },
  { id: "akku", name: "Akku", symbol: "battery", arten: ["akku"] },
  { id: "auto", name: "Auto", symbol: "car", arten: ["laden", "abfahrt"] },
  { id: "geraet", name: "Geräte", symbol: "washer", arten: ["geraet"] },
  { id: "preis", name: "Strompreis", symbol: "price", arten: ["preis"] },
  { id: "wetter", name: "Wetter", symbol: "weather", arten: ["wetter"] },
  { id: "roll", name: "Rollläden", symbol: "shutter", arten: ["rollladen"] },
  { id: "sonst", name: "Weiteres", symbol: "schedule", arten: [] },
];

/**
 * Tagesplan-Baustein (N3.3): die Ereignisse eines Tages.
 * Breit (ab 560 px) als Zeitachse mit Spuren, schmal als Liste mit Zeitstrahl. „Jetzt“-Linie am heutigen Tag,
 * Vergangenes blasser, Ereignisse außerhalb des Tages unter „Danach“. Antippen meldet „sw-navigiere“ (act hzgo, k Modul).
 * <sw-tagesplan .ereignisse=${[...]} tag="0"></sw-tagesplan>   art="achse" | "liste" erzwingt eine Darstellung.
 */
export class SwTagesplan extends LitElement {
  static properties = { ereignisse: { attribute: false }, tag: { type: Number }, art: { type: String }, jetzt: { type: Number }, module: { attribute: false }, _breite: { state: true } };
  declare ereignisse: Ereignis[]; declare tag: number; declare art: string; declare jetzt: number; declare module: string[] | null; declare _breite: number;
  private _ro?: ResizeObserver;
  static styles = [fokus, css`
    :host { display: block; position: relative; }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    button[disabled] { cursor: default; }
    .leer { color: var(--sw-leise); font: var(--sw-schrift-text); padding: 10px 2px; }
    /* Zeitachse */
    .ax { position: relative; margin: 6px 0 0; }
    .sp { position: absolute; left: 0; right: 0; height: ${SPUR - 8}px; border-radius: 10px; background: color-mix(in srgb, var(--sw-text) 2.5%, transparent); }
    .zk { position: absolute; left: 0; width: calc(var(--kopf) - 8px); display: flex; align-items: center; gap: 8px; font: var(--sw-schrift-klein); font-weight: 600; color: var(--sw-leise); }
    .sp { left: var(--kopf); }
    .fl { position: absolute; left: var(--kopf); right: 0; top: 0; bottom: 0; }
    .it { position: absolute; display: flex; align-items: center; gap: 8px; height: ${SPUR - 8}px; padding: 0 8px; border-radius: 10px; }
    .it::before { content: ""; position: absolute; left: 0; top: 7px; bottom: 7px; width: var(--bar); border-radius: 8px; background: color-mix(in srgb, var(--f) 26%, transparent); border: 1px solid color-mix(in srgb, var(--f) 55%, transparent); box-sizing: border-box; }
    .it:not([disabled]):hover::before { background: color-mix(in srgb, var(--f) 38%, transparent); }
    .it.pt { padding-left: 0; } .it.pt::before { display: none; }
    .pin { position: relative; flex: none; width: 14px; height: 14px; border-radius: 50%; background: var(--f); box-shadow: 0 0 0 3px var(--sw-flaeche1); }
    .it.alt { opacity: .5; }
    .it .tx { position: relative; min-width: 0; }
    .it b { display: block; font: var(--sw-schrift-klein); font-weight: 700; color: var(--sw-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .it small { display: block; font: var(--sw-schrift-klein); font-size: 11px; color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sk { position: absolute; left: 0; right: 0; height: 22px; border-top: 1px solid var(--sw-linie2); margin-top: 2px; }
    .sk span { position: absolute; top: 5px; transform: translateX(-50%); font: var(--sw-schrift-klein); font-size: 11px; color: var(--sw-leise); font-variant-numeric: tabular-nums; }
    .sk i { position: absolute; top: -4px; width: 1px; height: 4px; background: var(--sw-linie2); }
    .jz { position: absolute; top: -6px; bottom: 0; width: 2px; margin-left: -1px; background: var(--sw-akzent); border-radius: 2px; pointer-events: none; z-index: 2; }
    .jz span { position: absolute; top: -14px; left: 50%; transform: translateX(-50%); font: var(--sw-schrift-etikett); color: var(--sw-auf-akzent); background: var(--sw-akzent); padding: 1px 6px; border-radius: 99px; white-space: nowrap; }
    .nacht { position: absolute; top: 0; background: color-mix(in srgb, var(--sw-grund) 45%, transparent); pointer-events: none; border-radius: 10px; }
    .dn { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 10px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .dn button { display: inline-flex; align-items: center; gap: 6px; color: var(--sw-text); }
    .dn em { font-style: normal; color: var(--sw-leise); }
    /* Liste */
    .li { display: grid; }
    .z { display: grid; grid-template-columns: 58px 22px 34px minmax(0, 1fr); align-items: center; gap: 0 8px; min-height: 52px; padding: 4px 2px; border-radius: 10px; }
    .z:not([disabled]):hover { background: color-mix(in srgb, var(--sw-text) 4%, transparent); }
    .z.alt { opacity: .5; }
    .z time { font: var(--sw-schrift-klein); font-weight: 700; font-variant-numeric: tabular-nums; color: var(--sw-text); }
    .z time small { display: block; font-weight: 500; color: var(--sw-leise); }
    .st { position: relative; align-self: stretch; display: grid; place-items: center; }
    .st::before { content: ""; position: absolute; top: -4px; bottom: -4px; left: 50%; width: 2px; margin-left: -1px; background: var(--sw-linie2); }
    .z:first-child .st::before { top: 50%; } .z:last-of-type .st::before { bottom: 50%; }
    .st i { position: relative; width: 10px; height: 10px; border-radius: 50%; background: var(--f); box-shadow: 0 0 0 3px var(--sw-flaeche1); }
    .z.lauf .st i { width: 14px; height: 14px; box-shadow: 0 0 0 3px var(--sw-flaeche1), 0 0 0 6px color-mix(in srgb, var(--f) 35%, transparent); }
    .z b { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; font: var(--sw-schrift-text); font-weight: 600; overflow: hidden; }
    .z small.u { display: block; font: var(--sw-schrift-klein); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .jl { display: grid; grid-template-columns: 58px 22px 1fr; gap: 0 8px; align-items: center; height: 18px; }
    .jl span { font: var(--sw-schrift-etikett); color: var(--sw-akzent); }
    .jl i { height: 2px; grid-column: 2 / 4; background: linear-gradient(90deg, var(--sw-akzent), transparent); border-radius: 2px; }
    @media (prefers-reduced-motion: reduce) { .it { transition: none; } }
  `];

  constructor() { super(); this.ereignisse = []; this.tag = 0; this.art = ""; this.jetzt = 0; this.module = null; this._breite = 0; }
  connectedCallback() {
    super.connectedCallback();
    this._ro = new ResizeObserver((e) => { const w = Math.round(e[0].contentRect.width); if (Math.abs(w - this._breite) > 4) this._breite = w; });
    this._ro.observe(this);
  }
  disconnectedCallback() { super.disconnectedCallback(); this._ro?.disconnect(); }

  /** Welche Darstellung gerade gilt (für Tests und Bildvergleich) */
  get darstellung(): "achse" | "liste" { return this.art === "achse" || this.art === "liste" ? this.art : (this._breite || this.clientWidth) >= 560 ? "achse" : "liste"; }

  private _jetzt() { return this.jetzt || Date.now(); }
  private _tag(): [number, number] {
    const d = new Date(this._jetzt()); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + (this.tag || 0));
    const a = d.getTime(); d.setDate(d.getDate() + 1); return [a, d.getTime()];
  }
  private _oeffnen(e: Ereignis) { if (this._darf(e)) melde(this, "sw-navigiere", { act: "hzgo", k: e.modul }); }
  private _darf(e: Ereignis) { return !!e.modul && (!this.module || this.module.includes(e.modul)); }
  private _zeit(e: Ereignis) { const a = ms(e.start), b = ms(e.ende); return isFinite(b) && b > a ? `${uhr(a)}–${uhr(b)}` : uhr(a); }
  private _laeuft(e: Ereignis, j: number) { const a = ms(e.start), b = ms(e.ende); return !this.tag && ((isFinite(b) && a <= j && j <= b) || (/ läuft$/.test(e.titel) && a <= j)); }
  private _vorbei(e: Ereignis, j: number) { const a = ms(e.start), b = ms(e.ende); return !this.tag && !/ läuft$/.test(e.titel) && (isFinite(b) ? b : a + 30 * 60000) < j; }
  private _unter(e: Ereignis, j: number) {
    const lauf = this._laeuft(e, j), z = lauf && !isFinite(ms(e.ende)) ? "" : (lauf ? "jetzt · " : "") + this._zeit(e);
    return [z, e.text || ""].filter(Boolean).join(" · ");
  }
  private _label(e: Ereignis) { return `${e.titel}, ${this._zeit(e)}${e.text ? `, ${e.text}` : ""}`; }

  render() {
    const [t0, t1] = this._tag(), alle = [...(this.ereignisse || [])].filter((e) => isFinite(ms(e.start))).sort((a, b) => ms(a.start) - ms(b.start));
    const drin = alle.filter((e) => ms(e.start) < t1 && (isFinite(ms(e.ende)) ? ms(e.ende as string) : ms(e.start)) >= t0);
    const danach = alle.filter((e) => !drin.includes(e) && ms(e.start) >= t1);
    if (!drin.length && !danach.length) return html`<div class="leer">${this.tag ? "Für morgen ist noch nichts geplant." : "Heute ist nichts Besonderes geplant."}</div>`;
    return this.darstellung === "achse" ? this._achse(drin, danach, t0, t1) : this._liste(drin, danach);
  }

  private _achse(drin: Ereignis[], danach: Ereignis[], t0: number, t1: number): TemplateResult {
    const Wg = Math.max(360, this._breite || this.clientWidth || 640), KOPF = Wg >= 700 ? 104 : 40, W = Wg - KOPF, j = this._jetzt();
    let h0 = 6;
    for (const e of drin) h0 = Math.min(h0, Math.max(0, Math.floor((Math.max(ms(e.start), t0) - t0) / 3600000)));
    const a = t0 + h0 * 3600000, span = t1 - a, x = (t: number) => Math.max(0, Math.min(1, (t - a) / span)) * W;
    /* Zeilen nach Bereich (Sonne, Akku, Auto, Geräte, Preis, Wetter …); überlappt etwas, bekommt die Zeile eine zweite Spur */
    const zeilen: { g: Gruppe; spuren: number[]; teile: { e: Ereignis; links: number; breite: number; bar: number; s: number }[] }[] = [];
    for (const g of GRUPPEN) {
      const es = drin.filter((e) => g.arten.includes(e.art) || (g.id === "sonst" && !GRUPPEN.some((h) => h.arten.includes(e.art))));
      if (!es.length) continue;
      const z = { g, spuren: [] as number[], teile: [] as { e: Ereignis; links: number; breite: number; bar: number; s: number }[] };
      for (const e of es) {
        const l = x(Math.max(ms(e.start), a)), r = isFinite(ms(e.ende)) ? x(ms(e.ende as string)) : l, bar = r - l > 4 ? r - l : 0;
        const text = Math.min(260, 40 + Math.max(e.titel.length * 6.9, ((e.text || "").length + 12) * 5.6));
        let links = bar ? l : l - 7; const breite = Math.max(bar, text);
        if (links + breite > W) links = Math.max(0, W - breite);
        let s = z.spuren.findIndex((r2) => r2 <= links - 6);
        if (s < 0) { s = z.spuren.length; z.spuren.push(0); }
        z.spuren[s] = links + breite;
        z.teile.push({ e, links, breite, bar, s });
      }
      zeilen.push(z);
    }
    const tops: number[] = []; let hoehe = 0;
    for (const z of zeilen) { tops.push(hoehe); hoehe += z.spuren.length * SPUR; }
    const schritt = W >= 900 ? 2 : 3, ticks: number[] = [];
    for (let h = Math.ceil(h0 / schritt) * schritt; h <= 24; h += schritt) ticks.push(h);
    const sonnenlos = [[0, x(t0 + 7.5 * 3600000)], [x(t0 + 16.5 * 3600000), W]].filter(([p, q]) => q - p > 2);
    return html`<div class="ax" role="list" aria-label="Tagesplan als Zeitachse" style="height:${hoehe + 22}px;--kopf:${KOPF}px">
        ${zeilen.map((z, i) => html`<div class="zk" style="top:${tops[i]}px;height:${z.spuren.length * SPUR - 8}px"><sw-symbol name=${z.g.symbol} groesse="22"></sw-symbol>${KOPF > 60 ? html`<span>${z.g.name}</span>` : nothing}</div>
          <div class="sp" style="top:${tops[i]}px;height:${z.spuren.length * SPUR - 8}px"></div>`)}
        <div class="fl">
        ${sonnenlos.map(([p, q]) => html`<div class="nacht" style="left:${p}px;width:${q - p}px;height:${hoehe}px"></div>`)}
        ${zeilen.map((z, i) => z.teile.map(({ e, links, breite, bar, s }) => html`<button role="listitem" class="it ${bar ? "" : "pt"} ${this._vorbei(e, j) ? "alt" : ""}" style="--f:${farbe(e)};--bar:${bar}px;top:${tops[i] + s * SPUR}px;left:${links}px;width:${breite}px"
            ?disabled=${!this._darf(e)} aria-label=${this._label(e)} data-id=${e.id} @click=${() => this._oeffnen(e)}>
            ${bar ? nothing : html`<i class="pin" aria-hidden="true"></i>`}<span class="tx"><b>${e.titel}</b><small>${this._unter(e, j)}</small></span></button>`))}
        <div class="sk" style="top:${hoehe}px">${ticks.map((h) => html`<i style="left:${x(t0 + h * 3600000)}px"></i><span style="left:${Math.min(W - 10, Math.max(10, x(t0 + h * 3600000)))}px">${String(h % 24).padStart(2, "0")}</span>`)}</div>
        ${!this.tag && j >= a && j < t1 ? html`<div class="jz" style="left:${x(j)}px;height:${hoehe + 6}px"><span>${uhr(j)}</span></div>` : nothing}
        </div>
      </div>${this._danach(danach)}`;
  }

  private _liste(drin: Ereignis[], danach: Ereignis[]): TemplateResult {
    const j = this._jetzt(), alle = [...drin, ...danach];
    const idx = this.tag ? -1 : alle.findIndex((e) => !this._vorbei(e, j));
    const [, t1] = this._tag();
    return html`<div class="li" role="list" aria-label="Tagesplan">${alle.map((e, i) => {
      const morgen = ms(e.start) >= t1, z = html`<button role="listitem" class="z ${this._vorbei(e, j) ? "alt" : ""} ${this._laeuft(e, j) ? "lauf" : ""}" style="--f:${farbe(e)}"
        ?disabled=${!this._darf(e)} aria-label=${this._label(e)} data-id=${e.id} @click=${() => this._oeffnen(e)}>
        <time>${this._laeuft(e, j) ? "jetzt" : uhr(ms(e.start))}${morgen ? html`<small>morgen</small>` : isFinite(ms(e.ende)) ? html`<small>bis ${uhr(ms(e.ende as string))}</small>` : nothing}</time>
        <span class="st" aria-hidden="true"><i></i></span><sw-symbol name=${SYMBOL[e.art] || "schedule"} groesse="30"></sw-symbol>
        <span><b>${e.titel}</b>${e.text ? html`<small class="u">${e.text}</small>` : nothing}</span></button>`;
      return i === idx && i > 0 ? html`<div class="jl" aria-hidden="true"><span>${uhr(j)}</span><i></i></div>${z}` : z;
    })}</div>`;
  }

  private _danach(d: Ereignis[]) {
    if (!d.length) return nothing;
    return html`<div class="dn"><span>Danach:</span>${d.slice(0, 4).map((e) => html`<button ?disabled=${!this._darf(e)} data-id=${e.id} aria-label=${this._label(e)} @click=${() => this._oeffnen(e)}>
      <sw-symbol name=${SYMBOL[e.art] || "schedule"} groesse="20"></sw-symbol>${e.titel} <em>${new Date(ms(e.start)).toLocaleDateString("de-DE", { weekday: "short" })} ${uhr(ms(e.start))}</em></button>`)}</div>`;
  }
}
define("sw-tagesplan", SwTagesplan);
