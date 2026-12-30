import { LitElement, css, html, nothing } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { define } from "../define";
import { SCHEIBE, TASTE, fokus, melde } from "../bausteine/gemeinsam";

export interface LeisteEintrag { id: string; name: string; kurz: string; farbe: string; symbol: string; punkt?: string; aktiv?: boolean }
export interface LeisteDaten {
  logo: string;                 // Bildadresse des Integrations-Symbols
  version: string;              // für die Info (Titel des Logos)
  heute?: LeisteEintrag;        // Startseite, wenn eingeschaltet
  favoriten: LeisteEintrag[];   // dieselben wie im Banner
  aktuell?: LeisteEintrag;      // offenes Modul, das kein Favorit ist
  alle: { anzahl: number; offen: boolean; symbol: string };
  unten: LeisteEintrag[];       // Labs, Store, Einstellungen, Sponsor
}

const KLEIN = "sw_n2_leiste_klein";

/**
 * next2 N2.2 – Seitenleiste am Desktop: oben Logo (Info), Heute, Favoriten mit Meldungspunkt, das offene Modul und
 * „Alle N“; unten Labs, Store, Einstellungen, Sponsor. Einklappbar (nur Symbole). Meldet `sw-navigiere` { act, k }.
 */
export class SwSeitenleiste extends LitElement {
  static properties = { daten: { attribute: false }, klein: { type: Boolean, reflect: true } };
  declare daten?: LeisteDaten;
  declare klein: boolean;
  static styles = [fokus, css`
    :host { display: block; position: sticky; top: 12px; margin: 12px 0 12px 12px; height: calc(100vh - 24px); height: calc(100dvh - 24px); box-sizing: border-box; width: 88px;
      border: 1px solid transparent; border-radius: 24px; transition: width var(--sw-zeit-normal) ease; }
    :host([klein]) { width: 64px; }
    /* Glasfläche als eigene Ebene hinter den Einträgen. Lagen sie als Scrollbereich in der weichgezeichneten Fläche, blieb die Leiste am iPad manchmal leer. */
    .glas { position: absolute; inset: -1px; box-sizing: border-box; border-radius: 24px; pointer-events: none; ${SCHEIBE} }
    nav { position: relative; border-radius: 24px; height: 100%; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 12px 0 8px; box-sizing: border-box; scrollbar-width: none; }
    /* Eigener Scrollbereich nur, wenn die Einträge auch dichter gesetzt nicht passen: Safari am iPad vergisst nach einem App-Wechsel den Inhalt von Scrollbereichen */
    :host([rollt]) nav { overflow-y: auto; }
    nav::-webkit-scrollbar { display: none; }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    .logo { position: relative; width: 48px; height: 48px; border-radius: 14px; margin-bottom: 5px; flex: none; }
    .logo img { width: 100%; height: 100%; border-radius: 14px; display: block; }
    .logo i { position: absolute; right: -4px; bottom: -4px; width: 18px; height: 18px; border-radius: 50%; background: var(--sw-info); color: var(--sw-auf-info);
      border: 2px solid var(--sw-blatt); font: 800 10px/18px var(--sw-schrift-familie); text-align: center; font-style: normal; box-sizing: content-box; }
    :host([klein]) .logo { width: 40px; height: 40px; border-radius: 12px; }
    .e { position: relative; width: 70px; min-height: 54px; border-radius: 14px; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 3px; padding: 5px 2px; color: var(--sw-leise); font: 600 10.5px/1.15 var(--sw-schrift-familie); text-align: center; flex: none;
      transition: background var(--sw-zeit-schnell), color var(--sw-zeit-schnell); }
    .e:hover { background: var(--sw-flaeche2); color: var(--sw-text); }
    .e.on { ${TASTE} border-radius: 18px; }
    .e .s { width: 30px; height: 30px; display: grid; place-items: center; }
    .e .s svg { width: 30px; height: 30px; }
    .e span.t { max-width: 68px; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; hyphens: none; }
    .e em { position: absolute; top: 6px; right: 14px; width: 9px; height: 9px; border-radius: 50%; border: 2px solid var(--sw-blatt); font-style: normal; }
    :host([klein]) .e { width: 50px; min-height: 46px; }
    :host([klein]) .e span.t { display: none; }
    :host([klein]) .e em { right: 6px; }
    :host([eng]) nav { gap: 1px; padding: 9px 0 5px; }
    :host([eng]) .e { min-height: 45px; gap: 1px; padding: 2px; }
    :host([eng]) .e .s, :host([eng]) .e .s svg { width: 26px; height: 26px; }
    :host([eng]) .logo { width: 42px; height: 42px; margin-bottom: 3px; }
    :host([eng]) .trenn { margin: 2px 0; }
    :host([eng]) .zu { height: 24px; margin-top: 1px; }
    .trenn { width: 40px; height: 1px; background: var(--sw-linie2); margin: 4px 0; flex: none; }
    .tag { font: 700 8.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leiser); margin: 4px 0 2px; flex: none; }
    :host([klein]) .tag { display: none; }
    .luft { flex: 1; min-height: 4px; }
    .zu { width: 36px; height: 28px; border-radius: 8px; display: grid; place-items: center; color: var(--sw-leiser); flex: none; margin-top: 4px; }
    .zu:hover { background: var(--sw-flaeche2); color: var(--sw-text); }
    .zu svg { transition: transform var(--sw-zeit-normal); }
    :host([klein]) .zu svg { transform: rotate(180deg); }
  `];

  constructor() {
    super();
    let k = false;
    try { k = localStorage.getItem(KLEIN) === "1"; } catch { /* Speicher gesperrt */ }
    this.klein = k;
  }

  private mal = 0;
  private uhren: number[] = [];
  private ro?: ResizeObserver;

  /**
   * Safari (iPad) zeigt nach dem Zurückkehren in die App den Inhalt der Leiste manchmal nicht mehr an. Neu malen reicht nicht sicher, deshalb
   * werden die Einträge als neue Elemente eingesetzt. Mehrmals, weil das iPad seine Flächen auch noch kurz nach der Rückkehr verwirft. Am echten iPad (30.12.2026)
   * griff erst der Versuch nach 350 ms, die Leiste war so lange leer: deshalb am Anfang dicht hintereinander.
   */
  neuMalen = (): void => {
    this.uhren.forEach((u) => clearTimeout(u)); this.uhren = [];
    if (document.visibilityState === "hidden") return;
    this.uhren = [0, 50, 100, 200, 350, 1200].map((ms) => window.setTimeout(this.neuSetzen, ms));
  };
  private neuSetzen = (): void => {
    if (!this.daten || !this.isConnected) return;
    const n = this.renderRoot.querySelector("nav"), y = n?.scrollTop || 0, a = (this.renderRoot as ShadowRoot).activeElement;
    if (a && n?.contains(a) && a.matches(":focus-visible")) return;   /* Bedienung mit der Tastatur nicht unterbrechen */
    if (n?.querySelector(":active")) { this.uhren.push(window.setTimeout(this.neuSetzen, 300)); return; }   /* Finger liegt gerade auf einem Eintrag: Der Tipp soll ankommen */
    this.mal++; this.requestUpdate();
    if (y) void this.updateComplete.then(() => { const m = this.renderRoot.querySelector("nav"); if (m) m.scrollTop = y; });
  };
  /** Passen die Einträge? Sonst dichter setzen, und erst wenn auch das nicht reicht, scrollen. */
  private passe = (): void => {
    const n = this.renderRoot?.querySelector?.("nav") as HTMLElement | null;
    if (!n || !n.clientHeight) return;
    const y = n.scrollTop, zuViel = () => n.scrollHeight > n.clientHeight + 1;
    this.removeAttribute("rollt"); this.removeAttribute("eng");
    if (zuViel()) { this.setAttribute("eng", ""); if (zuViel()) { this.setAttribute("rollt", ""); if (y) n.scrollTop = y; } }
  };
  protected updated(): void { this.passe(); }
  connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener("visibilitychange", this.neuMalen); window.addEventListener("pageshow", this.neuMalen); window.addEventListener("focus", this.neuMalen);
    this.ro = new ResizeObserver(() => this.passe()); this.ro.observe(this);
    this.neuMalen();
  }
  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.uhren.forEach((u) => clearTimeout(u)); this.ro?.disconnect();
    document.removeEventListener("visibilitychange", this.neuMalen); window.removeEventListener("pageshow", this.neuMalen); window.removeEventListener("focus", this.neuMalen);
  }

  private geh(act: string, k = ""): void { melde(this, "sw-navigiere", { act, k, seite: act !== "n2info" }); }

  private umschalten(): void {
    this.klein = !this.klein;
    try { localStorage.setItem(KLEIN, this.klein ? "1" : "0"); } catch { /* egal */ }
  }

  private eintrag(e: LeisteEintrag, act: string, k = e.id) {
    return html`<button class="e ${e.aktiv ? "on" : ""}" style="--c:${e.farbe}" @click=${() => this.geh(act, k)}
      title=${e.name} aria-label=${e.name + (e.punkt ? " – neue Meldung" : "")} aria-current=${e.aktiv ? "page" : "false"}>
      <span class="s" aria-hidden="true">${unsafeHTML(e.symbol)}</span><span class="t">${e.kurz}</span>${e.punkt ? html`<em style="background:${e.punkt}"></em>` : nothing}</button>`;
  }

  render() {
    const d = this.daten;
    if (!d) return nothing;
    return html`<div class="glas" aria-hidden="true"></div>${keyed(this.mal, html`<nav aria-label="Seiten">
      <button class="logo" @click=${() => this.geh("n2info")} title=${"Strom & Wärme · " + d.version} aria-label="Info zu Strom &amp; Wärme"><img src=${d.logo} alt="" draggable="false" decoding="sync"><i>N</i></button>
      ${d.heute ? this.eintrag(d.heute, "mdgo", "st") : nothing}
      <div class="trenn"></div>
      ${d.favoriten.length ? html`<div class="tag">FAVORITEN</div>` : nothing}
      ${d.favoriten.map((e) => this.eintrag(e, "mdgo"))}
      ${d.aktuell ? html`<div class="trenn"></div>${this.eintrag(d.aktuell, "mdgo")}` : nothing}
      ${this.eintrag({ id: "alle", name: `Alle ${d.alle.anzahl} Module`, kurz: `Alle ${d.alle.anzahl}`, farbe: "var(--sw-akzent)", symbol: d.alle.symbol, aktiv: d.alle.offen }, "mdrall")}
      <div class="luft"></div>
      ${d.unten.map((e) => this.eintrag(e, e.id))}
      <button class="zu" @click=${() => this.umschalten()} aria-label=${this.klein ? "Leiste ausklappen" : "Leiste einklappen"} title=${this.klein ? "Ausklappen" : "Einklappen"}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </nav>`)}`;
  }
}
define("sw-seitenleiste", SwSeitenleiste);
