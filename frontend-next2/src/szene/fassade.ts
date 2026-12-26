/* Modul 6: Haus mit Sonnenbahn in 3D (three.js, MIT). Eigenes Nachladepaket, wird erst mit dem Reiter „Fassade“ geladen.
   Achsen: x = Osten, z = Süden, y = oben. Gezeichnet wird nur, wenn sich etwas ändert. */
import {
  AmbientLight, AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute,
  Group, HemisphereLight, IcosahedronGeometry, Material, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Raycaster, RepeatWrapping, RingGeometry,
  Scene, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";
import { define } from "../define";

type Seite = "O" | "S" | "W" | "N";
/** Ein Fenster, eine Tür, ein Balkon oder eine Markise, fertig ausgerechnet in _rbhR. Meter: c = Mitte ab Wandmitte, von außen gesehen, u = Unterkante über dem Erdboden. */
export interface Teil { id: string; art: string; w: Seite; b: number; h: number; c: number; u: number; ort: "wand" | "giebel" | "dach" | "gaube"; boden: boolean; fb: boolean; glas: boolean; ti: number; typ: string; wo: string; vorn: number; dicht: boolean; name: string; zu: number | null; lad: boolean; an: boolean; offen: boolean }
export interface Bau { dach: string; first: string; etagen: number; breit: number; tief: number; schraeg: boolean; wand: string; ziegel: string }
export interface Lage { bogen: number[][]; t: number; seite: Seite; haus: Bau; teile: Teil[]; pv: boolean; hell: boolean; weg: number; namen: Record<Seite, string>; nah?: boolean; nacht?: boolean; mond?: { bahn: number[][]; breite: number } | null }

const AZ: Record<Seite, number> = { N: 0, O: 90, S: 180, W: 270 }, RAD = Math.PI / 180, R = 6.2, EB = 2.75, UEB = 0.45;
const WAND: Record<string, [number, number]> = { weiss: [0xf4f1ea, 0xf2efe8], creme: [0xf0dfbd, 0xeed9b0], grau: [0xc9cdd2, 0xb9bec6], klinker: [0xb4664c, 0xb0624a], holz: [0xc19266, 0xbd8f63] };
const ZIEGEL: Record<string, [number, number]> = { rot: [0xc2583c, 0xad4f38], braun: [0x8a5a41, 0x7a5039], anthrazit: [0x59616d, 0x515965] };
const richtung = (h: number, a: number) => new Vector3(Math.sin(a * RAD) * Math.cos(h * RAD), Math.sin(h * RAD), -Math.cos(a * RAD) * Math.cos(h * RAD));
const abstand = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

function streifen(farben: string[], n: number, quer = false): CanvasTexture {
  const c = document.createElement("canvas"); c.width = quer ? 64 : 8; c.height = quer ? 8 : 64; const x = c.getContext("2d")!;
  farben.forEach((f, i) => { x.fillStyle = f; const a = (i * 64) / farben.length, b = 64 / farben.length; if (quer) x.fillRect(a, 0, b, 8); else x.fillRect(0, a, 8, b); });
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(1, n); t.colorSpace = SRGBColorSpace; return t;
}

export class SwFassade extends HTMLElement {
  private r?: WebGLRenderer; private sz = new Scene(); private cam = new PerspectiveCamera(33, 1.7, 0.1, 80);
  private haus = new Group(); private bau = new Group(); private strahl = new Raycaster(); private bahn = new Group(); private licht = new DirectionalLight(0xfff2d8, 3); private amb = new AmbientLight(0xffffff, 0.5); private him = new HemisphereLight(0xbfd8ff, 0x3a4a3a, 0.9);
  private sonne = new Sprite(); private mond = new Sprite(); private sterne?: Points; private mondBild = ""; private lage?: Lage; private schild: { el: HTMLElement; p: Vector3; fern?: Vector3; an?: Object3D; lokal?: Vector3; s?: Seite }[] = []; private ziele: Mesh[] = []; private mass = 1; private yaw = AZ.S + 27; private ziel = AZ.S + 27; private anim = 0; private ro?: ResizeObserver;
  private box!: HTMLDivElement; private uhr!: HTMLElement; private schluessel = ""; private glas: MeshLambertMaterial[] = [];

  connectedCallback() {
    this.ro = new ResizeObserver(() => this.zeichne()); this.ro.observe(this); this.zeichne();
  }
  disconnectedCallback() { this.ro?.disconnect(); cancelAnimationFrame(this.anim); this.anim = 0; }

  /** Einmal vor dem Einhängen aufrufen. Wirft ohne WebGL, dann zeigt die Seite die einfache Zeichnung. */
  start() { if (!this.box) this.bauen(); }
  private bauen() {
    this.style.cssText = "display:block;position:relative;overflow:hidden;border-radius:16px;touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none";
    this.setAttribute("role", "img");
    this.r = new WebGLRenderer({ antialias: true, alpha: true });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFSoftShadowMap; this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    this.r.domElement.style.cssText = "display:block;width:100%;height:100%"; this.box = document.createElement("div");
    this.box.style.cssText = "position:absolute;inset:0;pointer-events:none"; this.append(this.r.domElement, this.box); this.uhr = this.text("", "u");
    const l = this.licht; l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03;
    Object.assign(l.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
    this.sz.add(l, l.target, this.amb, this.him, this.haus, this.bahn, this.sonne, this.mond);
    let x0 = 0, y0 = 0, an = false;
    this.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = this.ziel; an = true; });
    this.addEventListener("pointermove", (e) => { if (!an || Math.abs(e.clientX - x0) < 4) return; try { this.setPointerCapture(e.pointerId); } catch { /* schon weg */ } this.ziel = this.yaw = y0 + (e.clientX - x0) * 0.45; this.zeichne(); });
    const ende = () => { an = false; }; this.addEventListener("pointerup", (e) => { if (an && Math.abs(e.clientX - x0) < 4 && e.button === 0) this.tippen(e); ende(); }); this.addEventListener("pointercancel", ende);
    this.r.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.dispatchEvent(new Event("sw-3d-weg")); });
  }
  private text(t: string, art: string): HTMLElement { const e = document.createElement("span"); e.className = `rb3 ${art}`; e.textContent = t; this.box.append(e); return e; }
  private mat(f: number, o: object = {}) { return new MeshLambertMaterial({ color: f, ...o }); }
  private stein(g: BufferGeometry, m: Material, p: [number, number, number], zu: Object3D, wirft = true): Mesh { const k = new Mesh(g, m); k.position.set(...p); k.castShadow = wirft; k.receiveShadow = true; zu.add(k); return k; }
  private leeren(g: Group) { g.traverse((o) => { const m = o as Mesh; if (m.geometry) m.geometry.dispose(); if (m.material) for (const x of ([] as Material[]).concat(m.material)) { (x as MeshLambertMaterial).map?.dispose(); x.dispose(); } }); g.clear(); }

  /** Neue Lage. Haus und Bahn werden nur neu gebaut, wenn sie sich wirklich geändert haben. */
  setze(l: Lage) {
    const alt = this.lage; this.lage = l; if (!this.box) return;
    const zu = AZ[l.seite] + (l.haus.schraeg ? 45 : 0) + 27; if (alt && (alt.seite !== l.seite || alt.haus.schraeg !== l.haus.schraeg)) { this.ziel = zu; while (this.ziel - this.yaw > 180) this.ziel -= 360; while (this.ziel - this.yaw < -180) this.ziel += 360; }
    else if (!alt) this.yaw = this.ziel = zu;
    const k = JSON.stringify([l.teile, l.haus, l.pv, l.hell, l.seite, l.weg, l.bogen[0], l.bogen.length, !!l.nacht, l.mond && l.mond.bahn[0]]);
    if (k !== this.schluessel) { this.schluessel = k; this.hausBauen(l); if (!l.nah) this.bahnBauen(l); }
    this.sonneStellen(l); this.lauf();
  }

  private hausBauen(l: Lage) {
    this.leeren(this.haus); this.bau = new Group(); this.schild.forEach((s) => s.el.remove()); this.schild = []; this.glas = []; this.ziele = [];
    const G0 = this.haus, H = this.bau, hell = l.hell, c = hell ? 0 : 1, B = l.haus, LX = B.breit, LZ = B.tief, wh = B.etagen * EB, ns = B.first === "NS", L = ns ? LZ : LX, T = ns ? LX : LZ;
    const fh = B.dach === "flach" ? 0.35 : B.dach === "pult" ? T * 0.26 : (T / 2) * (B.dach === "walm" ? 0.62 : 0.78);
    /* So groß wie möglich, aber immer unter der Sonnenbahn */
    this.mass = Math.min(7.5 / Math.hypot(LX, LZ), 4.7 / (wh + fh)); H.scale.setScalar(this.mass); H.rotation.y = -this.dreh() * RAD;
    const wand = this.mat((WAND[B.wand] || WAND.weiss)[c]), innen = this.mat((WAND[B.wand] || WAND.weiss)[c], { side: DoubleSide }), dach = this.mat((ZIEGEL[B.ziegel] || ZIEGEL.rot)[c], { side: DoubleSide }), rahmen = this.mat(hell ? 0xffffff : 0xe3e7ee), dunkel = this.mat(hell ? 0x8b929c : 0x4b5563);
    // Boden, Kompass
    const bo = new Mesh(new CircleGeometry(R + 0.35, 72), this.mat(hell ? 0xb9d3a0 : 0x2a3b33)); bo.rotation.x = -Math.PI / 2; bo.receiveShadow = true; G0.add(bo);
    const ri = new Mesh(new RingGeometry(R - 0.03, R + 0.03, 96), new MeshBasicMaterial({ color: hell ? 0x64748b : 0x9fb3c8, side: DoubleSide })); ri.rotation.x = -Math.PI / 2; ri.position.y = 0.02; G0.add(ri, H);
    (Object.keys(AZ) as Seite[]).forEach((s) => this.schild.push({ el: this.text(s, "k"), p: richtung(0, AZ[s]).multiplyScalar(R + 0.45) }));
    // Baukörper
    this.stein(new BoxGeometry(LX, wh, LZ), wand, [0, wh / 2, 0], H); this.stein(new BoxGeometry(LX + 0.14, 0.3, LZ + 0.14), dunkel, [0, 0.15, 0], H);
    this.stein(new BoxGeometry(LX + 2, 0.08, LZ + 2), this.mat(hell ? 0xd9d3c7 : 0x4a525c), [0, 0.03, 0], H, false);
    // Dach: L = Länge am First, T = Breite über die Schrägen
    const D = new Group(); D.position.y = wh; if (ns) D.rotation.y = Math.PI / 2; H.add(D);
    const flaeche = (P: number[][], F: number[][], m: Material) => { const v: number[] = []; F.forEach((f) => { for (let i = 1; i + 1 < f.length; i++) v.push(...P[f[0]], ...P[f[i]], ...P[f[i + 1]]); }); const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return this.stein(g, m, [0, 0, 0], D); };
    const x = L / 2, z = T / 2;
    if (B.dach === "sattel") {
      flaeche([[x, 0, z], [x, 0, -z], [x, fh, 0], [-x, 0, z], [-x, 0, -z], [-x, fh, 0]], [[0, 1, 2], [4, 3, 5]], innen);
      const w = Math.atan2(fh, z), sl = Math.hypot(z, fh) + UEB;
      for (const v of [1, -1]) { const d = new Group(); d.position.y = fh + 0.09; d.rotation.x = v * w; D.add(d); this.stein(new BoxGeometry(L + 2 * UEB, 0.16, sl), dach, [0, 0, (v * sl) / 2], d); this.stein(new BoxGeometry(L + 2 * UEB, 0.13, 0.15), dunkel, [0, -0.03, v * (sl + 0.05)], d); }
      this.stein(new BoxGeometry(L + 2 * UEB + 0.04, 0.16, 0.34), dach, [0, fh + 0.13, 0], D);
    } else if (B.dach === "walm") {
      const X = x + UEB, Z = z + UEB, f = Math.max(0, x - z), u = -UEB * (fh / z);
      flaeche([[-X, u, Z], [X, u, Z], [X, u, -Z], [-X, u, -Z], [-f, fh, 0], [f, fh, 0]], [[0, 1, 5, 4], [2, 3, 4, 5], [1, 2, 5], [3, 0, 4], [3, 2, 1, 0]], dach);
      this.stein(new BoxGeometry(2 * X + 0.05, 0.14, 2 * Z + 0.05), dunkel, [0, u - 0.04, 0], D);
    } else if (B.dach === "pult") {
      flaeche([[-x, 0, z], [x, 0, z], [x, 0, -z], [-x, 0, -z], [x, fh, -z], [-x, fh, -z]], [[1, 2, 4], [3, 0, 5], [2, 3, 5, 4]], innen);
      const w = Math.atan2(fh, T), sl = Math.hypot(T, fh) + 2 * UEB, d = new Group(); d.position.y = fh / 2 + 0.1; d.rotation.x = w; D.add(d); this.stein(new BoxGeometry(L + 2 * UEB, 0.18, sl), dach, [0, 0, 0], d);
    } else {
      this.stein(new BoxGeometry(L + 0.3, 0.35, T + 0.3), dunkel, [0, 0.17, 0], D); this.stein(new BoxGeometry(L - 0.2, 0.05, T - 0.2), this.mat(hell ? 0xb8bcc0 : 0x5b636e), [0, 0.35, 0], D, false);
    }
    if (B.dach === "sattel" || B.dach === "walm") this.stein(new BoxGeometry(0.65, 1.7, 0.65), this.mat(hell ? 0xa8776a : 0x6d5650), [-L * 0.2, fh - 0.05, -T * 0.14], D);
    // Fenster, Türen, Markisen je Wand; die Etage über der letzten liegt im Dach
    const slat = streifen(["#f3f6f9", "#d9e0e7", "#c4cdd7", "#8f9aa7"], 1), dachFelder: Partial<Record<Seite, number>> = {};
    (["O", "S", "W", "N"] as Seite[]).forEach((s) => {
      const laengs = s === "S" || s === "N", W = laengs ? LX : LZ, vor = (laengs ? LZ : LX) / 2, G = new Group(); G.rotation.y = (180 - AZ[s]) * RAD; H.add(G);
      /* Zeigt diese Wand auf eine Schräge? Beim Pultdach nur die Wand an der tiefen Seite. */
      const schraege = B.dach === "walm" || (B.dach === "sattel" && laengs !== ns) || (B.dach === "pult" && s === (ns ? "O" : "S"));
      const lauf = B.dach === "pult" ? T : laengs !== ns ? T / 2 : Math.min(L, T) / 2, w = Math.atan2(fh, lauf), sl = Math.hypot(lauf, fh); let F: Group | null = null;
      if (schraege) { F = new Group(); F.position.set(0, wh, vor); F.rotation.x = w - Math.PI / 2; G.add(F); }
      const klick = new Mesh(new PlaneGeometry(W, wh), new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); klick.position.set(0, wh / 2, vor + 0.02); klick.userData = { s }; G.add(klick); this.ziele.push(klick);
      l.teile.filter((t) => t.w === s).forEach((t) => {
        if (t.art === "ueberdachung") { this.ueberdachung(G, t, vor, hell, !!l.nah); return; }
        if (t.typ) { this.tuch(G, t, vor, hell); return; }
        if (t.art === "markise") { this.markise(G, t, t.c, vor, hell, dunkel); return; } if (t.art === "balkon") { this.balkon(G, t, vor, hell, !!l.nah); return; }
        if (F && (t.ort === "dach" || t.ort === "gaube")) dachFelder[s] = Math.max(dachFelder[s] || 0, (t.u - wh) / Math.sin(w) + (t.ort === "dach" ? t.h : (t.h + 0.5) / Math.sin(w)));
        if (t.ort === "dach" && F) this.teil(F, t, t.c, (t.u - wh) / Math.sin(w) + t.h / 2, 0.2, rahmen, slat, hell);
        else if (t.ort === "gaube") {
          const z0 = vor - (t.u - wh) / Math.tan(w) + 0.12, hoch = t.h + 0.55, tief = Math.min(lauf - 0.2, hoch / Math.tan(w)); this.stein(new BoxGeometry(t.b + 0.7, hoch, tief), wand, [t.c, t.u - 0.3 + hoch / 2, z0 - tief / 2], G);
          const d = this.stein(new BoxGeometry(t.b + 1.1, 0.14, tief + 0.35), dach, [t.c, t.u + hoch - 0.25, z0 - tief / 2 + 0.17], G); d.rotation.x = 0.05; this.teil(G, t, t.c, t.u + t.h / 2, z0, rahmen, slat, hell);
        } else this.teil(G, t, t.c, t.u + t.h / 2, vor, rahmen, slat, hell);
      });
    });
    slat.dispose();
    if (l.pv) this.solar(l, D, L, T, fh, dachFelder, ns);
    // Garten
    const baum = (x: number, z0: number, k: number) => { const b = new Group(); b.position.set(x, 0, z0).applyAxisAngle(new Vector3(0, 1, 0), -this.dreh() * RAD); b.scale.setScalar(k); G0.add(b); this.stein(new CylinderGeometry(0.07, 0.11, 0.8, 8), this.mat(0x7a5236), [0, 0.4, 0], b); for (const [a, y, c2, q] of [[0, 1.2, 0, 0.55], [0.29, 1, 0.11, 0.38], [-0.27, 0.98, -0.13, 0.4]]) this.stein(new IcosahedronGeometry(q, 2), this.mat(hell ? 0x5fae5a : 0x3b7a4a), [a, y, c2], b); };
    baum(-4.6, 2.5, 0.8); baum(4.5, -2.7, 0.9); baum(-4.3, -3, 0.68); baum(4.9, 1.7, 0.55);
  }
  private dreh() { return this.lage && this.lage.haus.schraeg ? 45 : 0; }

  private teil(G: Object3D, t: Teil, px: number, my: number, vor: number, rahmen: Material, slat: CanvasTexture, hell: boolean) {
    const fw = t.b, hh = t.h, K = new Group(); K.position.set(px, my, vor); G.add(K);
    if (t.an) this.stein(new BoxGeometry(fw + 0.62, hh + 0.62, 0.05), new MeshBasicMaterial({ color: 0x2dd4bf }), [0, 0, 0.03], K, false);
    this.stein(new BoxGeometry(fw + 0.2, hh + 0.2, 0.14), rahmen, [0, 0, 0.03], K);
    if (t.art === "haustuer" || t.art === "garage") {
      const m = this.mat(t.art === "garage" ? (hell ? 0xd7dbe0 : 0x9aa2ae) : (hell ? 0x2f6f5e : 0x2c5f53)); this.stein(new BoxGeometry(fw, hh, 0.06), m, [0, 0, 0.1], K);
      if (t.art === "garage") for (let i = 1; i < 5; i++) this.stein(new BoxGeometry(fw, 0.04, 0.02), this.mat(hell ? 0xaeb5bd : 0x767f8c), [0, -hh / 2 + (hh * i) / 5, 0.14], K, false);
      else { this.stein(new BoxGeometry(fw * 0.3, hh * 0.42, 0.03), this.mat(hell ? 0xb9d8ea : 0x6f8ba3), [0, hh * 0.18, 0.13], K, false); this.stein(new BoxGeometry(0.06, 0.5, 0.08), rahmen, [fw * 0.36, -0.1, 0.17], K, false); this.stein(new BoxGeometry(fw + 0.7, 0.16, 0.8), this.mat(hell ? 0xb8b2a7 : 0x6b7280), [0, -hh / 2 - 0.02, 0.45], K); }
    } else {
      const gm = this.mat(hell ? 0x8fbde0 : 0x35536f, { emissive: 0x000000 }); this.glas.push(gm); this.stein(new PlaneGeometry(fw, hh), gm, [0, 0, 0.105], K, false);
      const n = t.b > 1.9 ? 2 : t.b > 1 ? 2 : 1; for (let i = 1; i < n; i++) this.stein(new BoxGeometry(0.09, hh, 0.05), rahmen, [-fw / 2 + (fw * i) / n, 0, 0.115], K, false);
      if (!t.boden) this.stein(new BoxGeometry(fw + 0.36, 0.08, 0.3), rahmen, [0, -hh / 2 - 0.12, 0.12], K);
      if (t.lad) {
        const zu = Math.max(0, Math.min(100, t.zu ?? 0)) / 100; this.stein(new BoxGeometry(fw + 0.2, 0.24, 0.26), rahmen, [0, hh / 2 + 0.14, 0.11], K);
        if (zu > 0.02) { const x = slat.clone(); x.repeat.set(1, Math.max(1, Math.round(hh * zu * 8))); x.needsUpdate = true; this.stein(new BoxGeometry(fw, hh * zu, 0.07), new MeshLambertMaterial({ map: x }), [0, hh / 2 - (hh * zu) / 2, 0.15], K); }
      }
    }
    if (t.fb) this.gelaender(K, t, fw + 0.24, 0.95, [0, -hh / 2 + 0.02, 0.32], hell);
    this.ziel3(K, t, fw, hh, 0.35);
  }
  /** Geländer aus Stäben oder Glas, Mitte unten bei p. Fenster dahinter bleiben antippbar. */
  private gelaender(K: Object3D, t: Teil, b: number, h: number, p: [number, number, number], hell: boolean, quer = 0) {
    const g = new Group(); g.position.set(...p); g.rotation.y = quer; K.add(g); const m = t.an && t.art === "balkon" ? new MeshBasicMaterial({ color: 0x14b8a6 }) : this.mat(hell ? 0x475569 : 0x94a3b8), da = (x: Mesh) => { x.userData = { s: t.w }; };
    da(this.stein(new BoxGeometry(b, 0.06, 0.07), m, [0, h, 0], g)); if (t.glas) { da(this.stein(new BoxGeometry(b, h - 0.12, 0.03), this.mat(hell ? 0xcfe8f2 : 0x7fa3b8, { transparent: true, opacity: 0.45 }), [0, h / 2, 0], g, false)); return; }
    da(this.stein(new BoxGeometry(b, 0.05, 0.05), m, [0, 0.08, 0], g)); const n = Math.max(2, Math.round(b / 0.15)); for (let i = 0; i <= n; i++) da(this.stein(new BoxGeometry(0.028, h - 0.06, 0.028), m, [-b / 2 + (b * i) / n, h / 2, 0], g));
  }
  private balkon(G: Object3D, t: Teil, vor: number, hell: boolean, nah: boolean) {
    const K = new Group(); K.position.set(t.c, t.u, vor); G.add(K); this.stein(new BoxGeometry(t.b, 0.18, t.ti), this.mat(hell ? 0xcfd3d8 : 0x7b8491), [0, -0.05, t.ti / 2], K);
    this.gelaender(K, t, t.b - 0.06, 1, [0, 0.04, t.ti - 0.05], hell); for (const s of [-1, 1]) this.gelaender(K, t, t.ti - 0.08, 1, [s * (t.b / 2 - 0.04), 0.04, t.ti / 2], hell, Math.PI / 2);
    if (!nah) return; const q = new Mesh(new PlaneGeometry(t.b, 1.1), new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); q.position.set(0, 0.5, t.ti); q.userData = { id: t.id, s: t.w }; K.add(q); this.ziele.push(q);
  }
  private markise(G: Object3D, t: Teil, px: number, vor: number, hell: boolean, dunkel: Material) {
    const K = new Group(); K.position.set(px, t.u + 0.25, vor); G.add(K); const raus = 0.15 + (2.7 * Math.max(0, Math.min(100, t.zu ?? 0))) / 100, x = streifen(["#ea580c", "#fff7ed"], 1, true); x.repeat.set(Math.max(2, Math.round(t.b * 1.7)), 1);
    this.stein(new BoxGeometry(t.b + 0.1, 0.24, 0.26), t.an ? new MeshBasicMaterial({ color: 0x2dd4bf }) : dunkel, [0, 0.05, 0.13], K);
    const T = new Group(); T.position.z = 0.2; T.rotation.x = 0.22; K.add(T); this.stein(new BoxGeometry(t.b, 0.05, raus), new MeshLambertMaterial({ map: x }), [0, 0, raus / 2], T); this.stein(new BoxGeometry(t.b + 0.04, 0.2, 0.07), dunkel, [0, -0.06, raus], T);
    if (raus > 0.6) { for (const s of [-1, 1]) this.stein(new BoxGeometry(0.06, 0.06, raus * 0.96), dunkel, [s * t.b * 0.36, -0.16, raus / 2], T); }
    if (t.u > 2.75) { this.markiseZiel(K, T, t, raus); return; }   // oben auf dem Balkon ohne Tisch
    this.moebel(K, -2.45, 1.7, hell);
    this.markiseZiel(K, T, t, raus);
  }
  private moebel(K: Object3D, y: number, z: number, hell: boolean) {
    const m = this.mat(hell ? 0x8a6a4c : 0x6f5945), I = new Group(); I.position.set(0, y, z); K.add(I); this.stein(new BoxGeometry(1.3, 0.07, 0.75), m, [0, 0.74, 0], I); for (const a of [-0.55, 0.55]) this.stein(new BoxGeometry(0.08, 0.74, 0.5), m, [a, 0.37, 0], I); for (const a of [-1.05, 1.05]) { this.stein(new BoxGeometry(0.45, 0.42, 0.5), m, [a, 0.21, 0], I); this.stein(new BoxGeometry(0.07, 0.55, 0.5), m, [a + Math.sign(a) * 0.2, 0.6, 0], I); }
  }
  /** Was durchsichtig sein soll für den Finger: Fenster dahinter bleiben antippbar */
  private durch(x: Mesh, s: Seite) { x.userData = { s }; return x; }
  /** Terrassenüberdachung: Pfosten, Balken, Sparren und ein Dach aus Glas oder geschlossen */
  private ueberdachung(G: Object3D, t: Teil, vor: number, hell: boolean, nah: boolean) {
    const K = new Group(); K.position.set(t.c, 0, vor); G.add(K); const m = t.an ? new MeshBasicMaterial({ color: 0x14b8a6 }) : this.mat(hell ? 0x4b5563 : 0x8794a6), b = t.b, d = t.ti, w = Math.atan2(t.h - t.vorn, d), sl = Math.hypot(d, t.h - t.vorn), st = (g: BufferGeometry, p: [number, number, number], zu: Object3D = K) => this.durch(this.stein(g, m, p, zu), t.w);
    this.stein(new BoxGeometry(b + 0.4, 0.07, d + 0.3), this.mat(hell ? 0xc9bfae : 0x565b63), [0, 0.045, d / 2 + 0.1], K, false);
    for (const x of b > 4.5 ? [-1, 0, 1] : [-1, 1]) st(new BoxGeometry(0.12, t.vorn - 0.1, 0.12), [x * (b / 2 - 0.06), (t.vorn - 0.1) / 2, d - 0.06]);
    st(new BoxGeometry(b, 0.16, 0.14), [0, t.vorn - 0.1, d - 0.06]); st(new BoxGeometry(b, 0.14, 0.08), [0, t.h - 0.06, 0.04]);
    const D = new Group(); D.position.y = t.h; D.rotation.x = w; K.add(D); const n = Math.max(2, Math.round(b / 0.95)); for (let i = 0; i <= n; i++) st(new BoxGeometry(0.06, 0.08, sl), [-(b - 0.06) / 2 + ((b - 0.06) * i) / n, -0.03, sl / 2], D);
    const g = t.dicht ? this.mat(hell ? 0x8b929c : 0x5d6673) : this.mat(hell ? 0xcfe8f2 : 0x86a9bf, { transparent: true, opacity: 0.32, depthWrite: false }); this.durch(this.stein(new BoxGeometry(b, 0.03, sl), g, [0, 0.03, sl / 2], D, t.dicht), t.w);
    this.moebel(K, 0.08, Math.min(d - 0.7, d * 0.55), hell);
    if (!nah) return; const q = new Mesh(new PlaneGeometry(b, 0.5), new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); q.position.set(0, t.vorn - 0.05, d + 0.02); q.userData = { id: t.id, s: t.w }; K.add(q); this.ziele.push(q);
  }
  /** Tuch auf, unter oder an der Überdachung, oder senkrecht vor der Wand. 0 = eingefahren, 100 = ganz draußen oder unten */
  private tuch(G: Object3D, t: Teil, vor: number, hell: boolean) {
    const p = Math.max(0, Math.min(100, t.zu ?? 0)) / 100, senk = t.typ === "senk", kasten = t.an ? new MeshBasicMaterial({ color: 0x2dd4bf }) : this.mat(hell ? 0x64748b : 0x9aa7b8), x = streifen(senk ? ["#0f766e", "#ccfbf1"] : ["#ea580c", "#fff7ed"], 1, true), K = new Group(); G.add(K);
    const frei = (b: number, h: number, zu: Object3D) => { const q = new Mesh(new PlaneGeometry(b, h), new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: DoubleSide })); q.userData = { id: t.id, s: t.w }; zu.add(q); this.ziele.push(q); return q; };
    const schild = (y: number, z: number) => { if (t.name) this.schild.push({ el: this.text(t.name, `f${t.an ? " an" : ""}`), p: new Vector3(), an: K, lokal: new Vector3(0, y, z), s: t.w }); };
    if (!senk) {
      K.position.set(t.c, t.h, vor); const w = Math.atan2(t.h - t.vorn, t.ti), sl = Math.hypot(t.ti, t.h - t.vorn) - 0.15, hoch = t.typ === "auf" ? 0.15 : -0.14, D = new Group(); D.rotation.x = w; D.position.y = hoch; K.add(D); const b = t.b - (t.typ === "auf" ? 0.1 : 0.2), l = Math.max(0.12, sl * p);
      this.durch(this.stein(new BoxGeometry(b, 0.18, 0.2), kasten, [0, 0.02, 0.14], D), t.w); x.repeat.set(Math.max(2, Math.round(b * 1.7)), 1); this.durch(this.stein(new BoxGeometry(b - 0.06, 0.03, l), new MeshLambertMaterial({ map: x }), [0, 0, l / 2 + 0.1], D), t.w); this.durch(this.stein(new BoxGeometry(b, 0.07, 0.07), kasten, [0, 0, l + 0.1], D), t.w);
      const q = frei(b, l + 0.3, D); q.rotation.x = -Math.PI / 2; q.position.set(0, 0.1, l / 2 + 0.1); schild(-0.1, l * 0.75); return;
    }
    const wand = !t.wo, seite = t.wo === "links" || t.wo === "rechts", oben = wand ? t.h : t.vorn - 0.18, b = seite ? t.ti - 0.24 : wand ? t.b : t.b - 0.24, h = Math.max(0.05, (wand ? t.h : oben - 0.08) * p);
    if (wand) K.position.set(t.c, t.u, vor + 0.24); else if (seite) { K.position.set(t.c + (t.wo === "links" ? -1 : 1) * (t.b / 2 - 0.06), 0, vor + t.ti / 2); K.rotation.y = t.wo === "links" ? -Math.PI / 2 : Math.PI / 2; } else K.position.set(t.c, 0, vor + t.ti - 0.03);
    x.repeat.set(Math.max(2, Math.round(b * 1.7)), 1); this.durch(this.stein(new BoxGeometry(b + 0.06, 0.16, 0.18), kasten, [0, oben - 0.02, 0.02], K), t.w); this.durch(this.stein(new BoxGeometry(b, h, 0.03), new MeshLambertMaterial({ map: x, transparent: true, opacity: 0.92 }), [0, oben - h / 2, 0.02], K), t.w); this.durch(this.stein(new BoxGeometry(b, 0.06, 0.07), kasten, [0, oben - h, 0.02], K), t.w);
    if (wand) for (const s of [-1, 1]) this.durch(this.stein(new BoxGeometry(0.05, t.h, 0.07), kasten, [s * (b / 2 + 0.01), t.h / 2, 0], K), t.w);
    const q = frei(b + 0.1, h + 0.3, K); q.position.set(0, oben - h / 2, 0.08); schild(Math.max(oben - h - 0.3, wand ? -0.42 : 0.2), 0.3);
  }
  private markiseZiel(K: Group, T: Group, t: Teil, raus: number) {
    const q = new Mesh(new PlaneGeometry(t.b + 0.3, raus + 0.7), new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: DoubleSide })); q.rotation.x = -Math.PI / 2; q.position.set(0, 0.1, raus / 2); q.userData = { id: t.id, s: t.w }; T.add(q); this.ziele.push(q);
    this.ziel3(K, t, t.b, 0.5, 0.2, raus);
  }
  /** Größeres unsichtbares Ziel für den Finger und der Ort des Namens */
  private ziel3(K: Group, t: Teil, b: number, h: number, mehr: number, vor = 0) {
    const q = new Mesh(new PlaneGeometry(b + mehr, h + mehr), new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); q.position.z = 0.32; q.userData = { id: t.id, s: t.w }; K.add(q); this.ziele.push(q);
    if (t.name) this.schild.push({ el: this.text(t.name, `f${t.an ? " an" : ""}${t.offen ? " rbof" : ""}`), p: new Vector3(), an: K, lokal: new Vector3(0, vor ? -0.75 : -h / 2 - 0.42, 0.4 + vor), s: t.w });
  }
  private solar(l: Lage, D: Group, L: number, T: number, fh: number, belegt: Partial<Record<Seite, number>>, ns: boolean) {
    const m = this.mat(l.hell ? 0x27446f : 0x1b2f50, { emissive: 0x0a1526 }), B = l.haus, pb = 1.1, ph = 1.7;
    if (B.dach === "flach") { for (let r = 0; r < Math.min(3, Math.floor((T - 1.5) / 2.2)); r++) for (let c = 0; c < Math.floor((L - 1.6) / 1.2); c++) { const p = this.stein(new BoxGeometry(pb, 0.05, 1.3), m, [-((Math.floor((L - 1.6) / 1.2) - 1) * 1.2) / 2 + c * 1.2, 0.68, -T / 2 + 1.6 + r * 2.2], D); p.rotation.x = 0.35; } return; }
    /* Auf die Schräge, die der Sonne am nächsten liegt. Im Dachgruppen-System liegt vorn (+z) Süden, bei First Nord-Süd Osten. */
    const vorn = B.dach === "pult" || !ns, lauf = B.dach === "pult" ? T : T / 2, w = Math.atan2(fh, lauf), sl = Math.hypot(lauf, fh), F = new Group(), s: Seite = ns ? (vorn ? "O" : "W") : "S";
    F.position.set(0, 0, vorn ? T / 2 : -T / 2); if (!vorn) F.rotation.y = Math.PI; const I = new Group(); I.rotation.x = w - Math.PI / 2; F.add(I); D.add(F);
    const unten = belegt[s] ? belegt[s]! + 0.35 : 0.45, reihen = Math.min(3, Math.floor((sl - unten - 0.35) / (ph + 0.06)));
    for (let r = 0; r < reihen; r++) { const y = unten + ph / 2 + r * (ph + 0.06), W = L - 1.2 - (B.dach === "walm" ? 2 * (y + ph / 2) * (lauf / sl) : 0), n = Math.max(0, Math.floor(W / (pb + 0.05))); for (let c = 0; c < n; c++) this.stein(new BoxGeometry(pb, ph, 0.06), m, [(c - (n - 1) / 2) * (pb + 0.05), y, 0.24], I, false); }
  }

  private bahnBauen(l: Lage) {
    if (l.nacht) { this.mondbahnBauen(l); return; }
    this.leeren(this.bahn); const oben = l.bogen.filter((b) => b[1] > -1), farbe = l.hell ? 0xf59e0b : 0xfacc15;
    const drauf = (b: number[]) => b[1] > Math.max(2, l.weg) && abstand(b[2], AZ[l.seite] + this.dreh()) < 80, punkt = new MeshBasicMaterial({ color: l.hell ? 0xb45309 : 0xfde68a });
    let teil: Vector3[] = []; const fertig = () => {
      if (teil.length > 1) {
        const c = new CatmullRomCurve3(teil), n = teil.length * 3; this.bahn.add(new Mesh(new TubeGeometry(c, n, 0.045, 8), new MeshBasicMaterial({ color: farbe })), new Mesh(new TubeGeometry(c, n, 0.11, 8), new MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.22 })));
      } teil = [];
    };
    oben.forEach((b, i) => { const p = richtung(b[1], b[2]).multiplyScalar(R); if (drauf(b)) teil.push(p); else { fertig(); if (i % 2 === 0) { const k = new Mesh(new SphereGeometry(0.032, 6, 6), punkt); k.position.copy(p); this.bahn.add(k); } }
      const d = new Date(b[0] * 1000); if (d.getMinutes() === 0 && d.getHours() % 3 === 0 && b[1] > 2) { this.schild.push({ el: this.text(String(d.getHours()), "h"), p: p.clone().multiplyScalar(1.06), fern: p }); const k = new Mesh(new SphereGeometry(0.075, 10, 10), new MeshBasicMaterial({ color: l.hell ? 0xb45309 : 0xffffff })); k.position.copy(p); this.bahn.add(k); } });
    fertig();
  }

  /** Nachts: der ganze Bogen des Mondes von Aufgang bis Untergang */
  private mondbahnBauen(l: Lage) {
    this.leeren(this.bahn); const B = l.mond ? l.mond.bahn : []; if (B.length < 2) return; const P = B.map((b) => richtung(Math.max(0, b[1]), b[2]).multiplyScalar(R));
    this.bahn.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(P), P.length * 3, 0.028, 8), new MeshBasicMaterial({ color: 0xb9cbe6, transparent: true, opacity: 0.75 })));
    B.forEach((b, i) => { const d = new Date(b[0] * 1000); if (d.getMinutes() || d.getHours() % 3 || b[1] < 2) return; this.schild.push({ el: this.text(String(d.getHours()), "h"), p: P[i].clone().multiplyScalar(1.06), fern: P[i] }); const k = new Mesh(new SphereGeometry(0.07, 10, 10), new MeshBasicMaterial({ color: 0xe2ebf8 })); k.position.copy(P[i]); this.bahn.add(k); });
  }
  /** Mondscheibe, wie man sie vom Ort aus sieht. alter 0–360, hell = wohin die beleuchtete Seite zeigt, nord = wo oben auf dem Mond ist; beides im Uhrzeigersinn ab „oben“. */
  private scheibe(alter: number, hell: number, nord: number) {
    const k = `${Math.round(alter)}|${Math.round(hell / 4)}|${Math.round(nord / 4)}`; if (k === this.mondBild) return; this.mondBild = k;
    const N = 192, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d")!, I = x.createImageData(N, N), D = I.data, cd = Math.cos(alter * RAD), r = 0.66, sh = Math.sin(hell * RAD), ch = Math.cos(hell * RAD), sn = Math.sin(nord * RAD), cn = Math.cos(nord * RAD), voll = (1 - cd) / 2;
    /* Dunkle Ebenen, Norden oben: Mitte x, y, Halbmesser x, y, Stärke */
    const M = [[-0.32, 0.48, 0.34, 0.28, 0.3], [0.24, 0.42, 0.2, 0.18, 0.3], [0.38, 0.12, 0.26, 0.2, 0.32], [0.76, 0.28, 0.1, 0.14, 0.3], [-0.6, 0.1, 0.24, 0.42, 0.26], [-0.24, -0.34, 0.26, 0.18, 0.22], [-0.6, -0.4, 0.13, 0.13, 0.24], [0.62, -0.1, 0.15, 0.22, 0.24], [0.46, -0.28, 0.11, 0.11, 0.2], [0, 0.82, 0.42, 0.06, 0.16]];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N * 2 - 1) / r, v = -((j + 0.5) / N * 2 - 1) / r, q = Math.hypot(u, v), o = (j * N + i) * 4; let R0 = 190, G0 = 208, B0 = 240, A = 0;
      if (q > 1) A = Math.max(0, 1 - (q - 1) / (1 / r - 1)) ** 2.4 * 0.5 * (0.15 + 0.85 * voll);
      if (q < 1.02) {
        const lx = u * sh + v * ch, ly = u * ch - v * sh, w = Math.sqrt(Math.max(0, 1 - ly * ly)), h = Math.max(0, Math.min(1, (lx - cd * w) / 0.05 + 0.5)), mx = u * cn - v * sn, my = u * sn + v * cn; let a = 1;
        for (const m of M) { const e = ((mx - m[0]) / m[2]) ** 2 + ((my - m[1]) / m[3]) ** 2; if (e < 1.6) a -= m[4] * Math.max(0, Math.min(1, (1.6 - e) / 0.9)); } a = Math.max(0.5, a); { const e = Math.hypot(mx + 0.12, my + 0.68); if (e < 0.16) a += (0.16 - e) * 1.4; }
        const g = a * (1 - 0.22 * q ** 4), f = 0.13 + 0.87 * h, rand = Math.max(0, Math.min(1, (1.02 - q) / 0.03)); R0 = R0 * (1 - rand) + 252 * g * f * rand; G0 = G0 * (1 - rand) + 247 * g * f * rand; B0 = B0 * (1 - rand) + (232 * g * f + 22 * (1 - h)) * rand; A = A * (1 - rand) + rand;
      }
      D[o] = R0; D[o + 1] = G0; D[o + 2] = B0; D[o + 3] = A * 255;
    }
    x.putImageData(I, 0, 0); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; this.mond.material.map?.dispose(); this.mond.material.dispose(); this.mond.material = new SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false }); this.mond.renderOrder = 5; this.mond.scale.setScalar(1.5);
  }
  private himmel() {
    if (this.sterne) return this.sterne; let s = 7; const z = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, P: number[] = [], F: number[] = [];
    for (let i = 0; i < 520; i++) { const p = richtung(-14 + z() * 80, z() * 360).multiplyScalar(34), f = 0.25 + z() ** 3 * 0.75; P.push(p.x, p.y, p.z); F.push(f, f, f * 1.08); }
    const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(P, 3)); g.setAttribute("color", new Float32BufferAttribute(F, 3));
    this.sterne = new Points(g, new PointsMaterial({ size: 2.1, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending })); this.sz.add(this.sterne); return this.sterne;
  }
  /** Wohin zeigt „ziel“, von „ort“ am Himmel aus gesehen? Grad im Uhrzeigersinn ab oben. */
  private winkel(h: number, a: number, ziel: Vector3) { const m = richtung(h, a), t = ziel.clone().addScaledVector(m, -ziel.dot(m)), u = new Vector3(0, 1, 0).addScaledVector(m, -m.y).normalize(); return Math.atan2(t.dot(richtung(0, a + 90)), t.dot(u)) / RAD; }

  /** Höhe und Richtung zur Uhrzeit aus der Bahn, dazwischen gerade gerechnet */
  stand(t: number, B = this.lage!.bogen): [number, number] {
    const i = Math.max(1, B.findIndex((b) => b[0] >= t)), a = B[i - 1], b = B[i] || a, q = b[0] > a[0] ? Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) : 0;
    return [a[1] + (b[1] - a[1]) * q, a[2] + (((b[2] - a[2] + 540) % 360) - 180) * q];
  }
  private sonneStellen(l: Lage) {
    const [h, a] = this.stand(l.t), p = richtung(h, a), tag = Math.max(0, Math.min(1, (h + 3) / 9)), nacht = h < 1, dunkel = !!l.nacht, hell = l.hell && !dunkel; this.box.className = hell ? "rb3hell" : "";
    if (!this.sonne.material.map) { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 3, 64, 64, 64); g.addColorStop(0, "#fffbe6"); g.addColorStop(0.15, "#ffe37a"); g.addColorStop(0.24, "rgba(255,212,60,.5)"); g.addColorStop(1, "rgba(255,200,40,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; this.sonne.material = new SpriteMaterial({ map: t, depthWrite: false }); this.sonne.scale.setScalar(2.1); }
    this.sonne.position.copy(p).multiplyScalar(R); this.sonne.visible = h > -1;
    this.licht.position.copy(p).multiplyScalar(18); this.licht.intensity = 3.2 * tag; this.licht.color.set(h < 14 ? 0xffc98a : 0xfff2d8);
    this.amb.intensity = (dunkel ? 0.46 : l.hell ? 0.75 : 0.5) + 0.25 * tag; this.him.intensity = (dunkel ? 0.42 : l.hell ? 1.2 : 0.5) + 0.5 * tag; this.amb.color.set(dunkel ? 0x9db4e6 : 0xffffff);
    this.glas.forEach((m) => m.emissive.set(nacht ? 0xc98a2b : 0x000000)); this.dataset.hoehe = h.toFixed(1); this.dataset.nacht = String(nacht);
    this.uhr.innerHTML = ""; const b = document.createElement("b"), d = new Date(l.t * 1000); b.textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; this.uhr.append(b, h > 0 ? `${Math.round(h)}° hoch` : "unter dem Horizont");
    this.uhr.style.visibility = h > 0 && !l.nah ? "" : "hidden"; if (l.nah) this.sonne.visible = false; this.style.background = dunkel ? this.nachthimmel(h) : l.hell ? "radial-gradient(circle at 50% 38%,#e6f3fc,#bcd9ec)" : "radial-gradient(circle at 50% 38%,#26415c,#131c28)";
    this.setAttribute("aria-label", `Haus mit Sonnenbahn, ${b.textContent} Uhr, Sonne ${h > 0 ? `${Math.round(h)} Grad hoch` : "unter dem Horizont"}`);
    this.mond.visible = false; delete this.dataset.mond; this.himmel().visible = dunkel; if (!dunkel) return; (this.himmel().material as PointsMaterial).opacity = Math.max(0, Math.min(1, (-h - 3) / 7));
    const M = l.mond, da = M && M.bahn.length > 1 && l.t >= M.bahn[0][0] && l.t <= M.bahn[M.bahn.length - 1][0]; if (!M || !da) return;
    const [mh, ma] = this.stand(l.t, M.bahn), al = M.bahn.reduce((x, y) => (Math.abs(y[0] - l.t) < Math.abs(x[0] - l.t) ? y : x))[3], mp = richtung(mh, ma), kraft = ((1 - Math.cos(al * RAD)) / 2) * Math.max(0, Math.min(1, mh / 8));
    this.scheibe(al, this.winkel(mh, ma, p), this.winkel(mh, ma, richtung(M.breite, 0))); this.mond.position.copy(mp).multiplyScalar(R); this.mond.visible = mh > -1; this.dataset.mond = `${mh.toFixed(1)}|${ma.toFixed(1)}|${al}`;
    this.licht.position.copy(mp).multiplyScalar(18); this.licht.color.set(0xa9c4ff); this.licht.intensity = 1.5 * kraft;
    this.uhr.lastChild!.textContent = `Mond ${Math.round(Math.max(0, mh))}° hoch`; this.uhr.style.visibility = "";
    this.setAttribute("aria-label", `Haus bei Nacht, ${b.textContent} Uhr, Mond ${Math.round(Math.max(0, mh))} Grad hoch`);
  }

  /** Nach Sonnenuntergang erst Dämmerung, dann Nacht */
  private nachthimmel(h: number) { const f = Math.max(0, Math.min(1, (-h - 1) / 9)), m = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(",")})`; return `radial-gradient(circle at 50% 38%,${m([70, 74, 112], [22, 36, 64])},${m([34, 38, 66], [5, 9, 19])})`; }

  /** Antippen: ein Fenster auswählen oder das Haus zu einer anderen Wand drehen */
  private tippen(e: PointerEvent) {
    const r = this.getBoundingClientRect(), v = new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); this.strahl.setFromCamera(v, this.cam); this.strahl.far = 100;
    const T = this.strahl.intersectObjects(this.ziele, false), wand = this.strahl.intersectObject(this.bau, true).find((x) => !x.object.userData.s), nah = T.filter((x) => !wand || x.distance < wand.distance + 0.45), t = nah.find((x) => x.object.userData.id) || nah[0];
    if (t) this.dispatchEvent(new CustomEvent("sw-teil", { detail: { id: t.object.userData.id || "", s: t.object.userData.s } }));
  }

  private lauf() {
    if (this.anim || !this.isConnected) return; const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const f = () => { this.anim = 0; const d = this.ziel - this.yaw; if (Math.abs(d) < 0.3 || ruhig) this.yaw = this.ziel; else this.yaw += d * 0.16; this.zeichne(); if (this.yaw !== this.ziel) this.anim = requestAnimationFrame(f); };
    this.anim = requestAnimationFrame(f);
  }
  private zeichne() {
    const w = this.clientWidth, h = this.clientHeight; if (!w || !h || !this.r || !this.lage) return;
    const c = this.r.domElement, pr = this.r.getPixelRatio(); if (c.width !== Math.floor(w * pr) || c.height !== Math.floor(h * pr)) this.r.setSize(w, h, false);
    const eng = Math.max(1, 1.34 / (w / h)), dist = (this.lage.nah ? 14.5 : 19.6) * eng; this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.cam.position.copy(richtung(19, this.yaw).multiplyScalar(dist)); this.cam.lookAt(0, this.lage.nah ? 1.9 : 2.35, 0); this.r.render(this.sz, this.cam);
    const setz = (e: HTMLElement, p: Vector3, dy = 0) => { const v = p.clone().project(this.cam); e.style.left = `${Math.max(16, Math.min(w - 16, ((v.x + 1) / 2) * w))}px`; e.style.top = `${Math.max(12, ((1 - v.y) / 2) * h + dy)}px`; };
    const vorn = (s?: Seite) => abstand(this.yaw, AZ[s || this.lage!.seite] + this.dreh()) < 68, so = this.lage.nacht && this.mond.visible ? this.mond.position : this.sonne.position;
    const verdeckt = (p: Vector3) => { const d = p.clone().sub(this.cam.position), n = d.length(); this.strahl.set(this.cam.position, d.normalize()); this.strahl.far = n - 0.4; return this.strahl.intersectObject(this.bau, true).some((x) => !x.object.userData.s); }; this.haus.updateMatrixWorld(true);
    /* Steht der Mond hinter dem Haus, schimmert er durch. Sonst wüsste niemand, wo er gerade ist. */
    if (this.mond.visible) { const o = verdeckt(this.mond.position) ? 0.42 : 1, m = this.mond.material; if (m.opacity !== o) { m.opacity = o; this.r.render(this.sz, this.cam); } }
    const namen: { x: number; y: number; b: number }[] = [];
    this.schild.forEach((s) => {
      const f = s.el.classList.contains("f"), weg = f ? !vorn(s.s) || ((s.s !== this.lage!.seite || this.lage!.nah || w < 430) && !s.el.classList.contains("an")) : (s.fern && s.fern.distanceTo(so) < 1.3) || verdeckt(s.p);
      s.el.style.visibility = weg ? "hidden" : ""; if (weg) return; if (s.an && s.lokal) s.p.copy(s.lokal).applyMatrix4(s.an.matrixWorld); setz(s.el, s.p, s.fern ? -11 : 0); if (!f) return;
      const q = { x: parseFloat(s.el.style.left), y: parseFloat(s.el.style.top), b: s.el.offsetWidth / 2 + 3 }; q.x = Math.max(q.b, Math.min(w - q.b, q.x));
      for (let i = 0; i < 12 && namen.some((o) => Math.abs(o.x - q.x) < o.b + q.b && Math.abs(o.y - q.y) < 25); i++) q.y += 9;
      s.el.style.left = `${q.x}px`; s.el.style.top = `${q.y}px`; namen.push(q);
    }); setz(this.uhr, so, -38);
  }
}
define("sw-fassade", SwFassade);

