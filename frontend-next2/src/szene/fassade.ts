/* Modul 6: Haus mit Sonnenbahn in 3D (three.js, MIT). Eigenes Nachladepaket, wird erst mit dem Reiter „Fassade“ geladen.
   Achsen: x = Osten, z = Süden, y = oben. Gezeichnet wird nur, wenn sich etwas ändert. */
import {
  AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute,
  Group, HemisphereLight, IcosahedronGeometry, Material, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, RepeatWrapping, RingGeometry,
  Scene, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TubeGeometry, Vector3, WebGLRenderer,
} from "three";
import { define } from "../define";

type Seite = "O" | "S" | "W" | "N";
export interface Laden { name: string; seite: string; zu: number | null; tuer: boolean; markise: boolean }
export interface Lage { bogen: number[][]; t: number; seite: Seite; laeden: Laden[]; pv: boolean; hell: boolean; weg: number }

const AZ: Record<Seite, number> = { N: 0, O: 90, S: 180, W: 270 }, RAD = Math.PI / 180, R = 6.2, KLEIN = 0.8, BX = 6, BZ = 4.6;
const richtung = (h: number, a: number) => new Vector3(Math.sin(a * RAD) * Math.cos(h * RAD), Math.sin(h * RAD), -Math.cos(a * RAD) * Math.cos(h * RAD));
const abstand = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

function streifen(farben: string[], n: number): CanvasTexture {
  const c = document.createElement("canvas"); c.width = 8; c.height = 64; const x = c.getContext("2d")!;
  farben.forEach((f, i) => { x.fillStyle = f; x.fillRect(0, (i * 64) / farben.length, 8, 64 / farben.length); });
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(1, n); t.colorSpace = SRGBColorSpace; return t;
}

export class SwFassade extends HTMLElement {
  private r?: WebGLRenderer; private sz = new Scene(); private cam = new PerspectiveCamera(33, 1.7, 0.1, 80);
  private haus = new Group(); private bau = new Group(); private strahl = new Raycaster(); private bahn = new Group(); private licht = new DirectionalLight(0xfff2d8, 3); private amb = new AmbientLight(0xffffff, 0.5); private him = new HemisphereLight(0xbfd8ff, 0x3a4a3a, 0.9);
  private sonne = new Sprite(); private lage?: Lage; private schild: { el: HTMLElement; p: Vector3; fern?: Vector3 }[] = []; private yaw = AZ.S + 27; private ziel = AZ.S + 27; private anim = 0; private ro?: ResizeObserver;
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
    this.sz.add(l, l.target, this.amb, this.him, this.haus, this.bahn, this.sonne);
    let x0 = 0, y0 = 0, an = false;
    this.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = this.ziel; an = true; });
    this.addEventListener("pointermove", (e) => { if (!an || Math.abs(e.clientX - x0) < 4) return; try { this.setPointerCapture(e.pointerId); } catch { /* schon weg */ } this.ziel = this.yaw = y0 + (e.clientX - x0) * 0.45; this.zeichne(); });
    const ende = () => { an = false; }; this.addEventListener("pointerup", ende); this.addEventListener("pointercancel", ende);
    this.r.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.dispatchEvent(new Event("sw-3d-weg")); });
  }
  private text(t: string, art: string): HTMLElement { const e = document.createElement("span"); e.className = `rb3 ${art}`; e.textContent = t; this.box.append(e); return e; }
  private mat(f: number, o: object = {}) { return new MeshLambertMaterial({ color: f, ...o }); }
  private stein(g: BufferGeometry, m: Material, p: [number, number, number], zu: Object3D, wirft = true): Mesh { const k = new Mesh(g, m); k.position.set(...p); k.castShadow = wirft; k.receiveShadow = true; zu.add(k); return k; }
  private leeren(g: Group) { g.traverse((o) => { const m = o as Mesh; if (m.geometry) m.geometry.dispose(); if (m.material) for (const x of ([] as Material[]).concat(m.material)) { (x as MeshLambertMaterial).map?.dispose(); x.dispose(); } }); g.clear(); }

  /** Neue Lage. Haus und Bahn werden nur neu gebaut, wenn sie sich wirklich geändert haben. */
  setze(l: Lage) {
    const alt = this.lage; this.lage = l; if (!this.box) return;
    if (alt && alt.seite !== l.seite) { this.ziel = AZ[l.seite] + 27; while (this.ziel - this.yaw > 180) this.ziel -= 360; while (this.ziel - this.yaw < -180) this.ziel += 360; }
    else if (!alt) this.yaw = this.ziel = AZ[l.seite] + 27;
    const k = JSON.stringify([l.laeden, l.pv, l.hell, l.seite, l.weg, l.bogen[0], l.bogen.length]);
    if (k !== this.schluessel) { this.schluessel = k; this.hausBauen(l); this.bahnBauen(l); }
    this.sonneStellen(l); this.lauf();
  }

  private hausBauen(l: Lage) {
    this.box.className = l.hell ? "rb3hell" : "";
    this.leeren(this.haus); this.bau = new Group(); this.bau.scale.setScalar(KLEIN); this.schild.forEach((s) => s.el.remove()); this.schild = []; this.glas = [];
    const G0 = this.haus, H = this.bau, hell = l.hell, je: Record<Seite, Laden[]> = { O: [], S: [], W: [], N: [] };
    l.laeden.filter((x) => !x.markise).forEach((x) => { if (x.seite in je) je[x.seite as Seite].push(x); });
    const platz = (s: Seite) => (s === "S" || s === "N" ? 5 : 3), hoch = (Object.keys(je) as Seite[]).some((s) => je[s].length > platz(s)), wh = hoch ? 4.5 : 2.7;
    const wand = this.mat(hell ? 0xf1ece3 : 0xc3c8d2), dach = this.mat(hell ? 0xc9694a : 0x59616d), rahmen = this.mat(0xffffff);
    // Boden, Kompass
    const bo = new Mesh(new CircleGeometry(R + 0.35, 72), this.mat(hell ? 0xb9d3a0 : 0x26352f)); bo.rotation.x = -Math.PI / 2; bo.receiveShadow = true; G0.add(bo);
    const ri = new Mesh(new RingGeometry(R - 0.03, R + 0.03, 96), new MeshBasicMaterial({ color: hell ? 0x64748b : 0x9fb3c8, side: DoubleSide })); ri.rotation.x = -Math.PI / 2; ri.position.y = 0.02; G0.add(ri, H);
    (Object.keys(AZ) as Seite[]).forEach((s) => this.schild.push({ el: this.text(s, `k${s === l.seite ? " an" : ""}`), p: richtung(0, AZ[s]).multiplyScalar(R + 0.45) }));
    // Haus
    this.stein(new BoxGeometry(BX, wh, BZ), wand, [0, wh / 2, 0], H); this.stein(new BoxGeometry(BX + 0.12, 0.22, BZ + 0.12), this.mat(hell ? 0x9ca3af : 0x4b5563), [0, 0.11, 0], H);
    const fh = 1.95, g = new BufferGeometry(), z = BZ / 2, X = BX / 2;
    g.setAttribute("position", new Float32BufferAttribute([X, 0, z, X, 0, -z, X, fh, 0, -X, 0, -z, -X, 0, z, -X, fh, 0], 3)); g.computeVertexNormals();
    this.stein(g, this.mat(hell ? 0xf1ece3 : 0xc3c8d2, { side: DoubleSide }), [0, wh, 0], H);
    const sl = Math.hypot(z, fh) + 0.42, w = Math.atan2(fh, z);
    for (const v of [1, -1]) {
      const d = new Group(); d.position.set(0, wh + fh + 0.07, 0); d.rotation.x = v * w; H.add(d);
      this.stein(new BoxGeometry(BX + 0.7, 0.13, sl), dach, [0, 0, (v * sl) / 2], d);
      if (v === 1 && l.pv) for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) this.stein(new BoxGeometry(0.74, 0.05, 0.98), this.mat(hell ? 0x2c4a78 : 0x16253f, { emissive: 0x0a1526 }), [-2.03 + c * 0.81, 0.1, 0.62 + r * 1.06], d, false);
    }
    this.stein(new BoxGeometry(0.46, 1.3, 0.46), this.mat(hell ? 0xa8a29e : 0x6b7280), [-1.7, wh + fh - 0.1, -0.75], H);
    // Fenster je Seite
    const slat = streifen(["#eef2f6", "#d5dce4", "#c2cbd5", "#8f9aa7"], 1);
    (Object.keys(je) as Seite[]).forEach((s) => {
      const L = je[s], p = platz(s), G = new Group(); G.rotation.y = (180 - AZ[s]) * RAD; H.add(G);
      const vor = (s === "S" || s === "N" ? BZ : BX) / 2, breite = s === "S" || s === "N" ? BX : BZ;
      L.slice(0, p * 2).forEach((x, i) => {
        const reihe = Math.floor(i / p), n = Math.min(p, L.length - reihe * p), sp = Math.min(1.45, (breite - 0.4) / n), px = (i % p - (n - 1) / 2) * sp;
        const tuer = x.tuer && reihe === 0, fw = Math.min(0.86, sp - 0.24), hh = tuer ? 1.86 : 1.18, my = (tuer ? 0.24 + hh / 2 : 1.5) + reihe * 1.9;
        this.stein(new BoxGeometry(fw + 0.18, hh + 0.18, 0.1), rahmen, [px, my, vor + 0.02], G);
        const gm = this.mat(hell ? 0x9cc4e4 : 0x27405c, { emissive: 0x000000 }); this.glas.push(gm); this.stein(new PlaneGeometry(fw, hh), gm, [px, my, vor + 0.075], G, false);
        this.stein(new BoxGeometry(0.05, hh, 0.03), rahmen, [px, my, vor + 0.085], G, false);
        const zu = Math.max(0, Math.min(100, x.zu ?? 0)) / 100; this.stein(new BoxGeometry(fw + 0.2, 0.17, 0.2), rahmen, [px, my + hh / 2 + 0.12, vor + 0.08], G);
        if (zu > 0.02) { const t = slat.clone(); t.repeat.set(1, Math.max(1, Math.round(hh * zu * 9))); t.needsUpdate = true; this.stein(new BoxGeometry(fw, hh * zu, 0.05), new MeshLambertMaterial({ map: t }), [px, my + hh / 2 - (hh * zu) / 2, vor + 0.12], G); }
        if (s === l.seite) this.schild.push({ el: this.text(x.name, "f"), p: new Vector3(px, my - hh / 2 - 0.2, vor + 0.2).applyAxisAngle(new Vector3(0, 1, 0), (180 - AZ[s]) * RAD).multiplyScalar(KLEIN) });
      });
    });
    slat.dispose();
    // Markise auf ihrer Seite
    const M = l.laeden.find((x) => x.markise && x.seite in AZ);
    if (M) {
      const s = M.seite as Seite, raus = 0.12 + (1.5 * (M.zu ?? 0)) / 100, G = new Group(), t = streifen(["#fb923c", "#fff7ed"], 1); G.rotation.y = (180 - AZ[s]) * RAD; H.add(G);
      t.rotation = Math.PI / 2; t.repeat.set(4, 1);
      const m = this.stein(new BoxGeometry(2.5, 0.05, raus), new MeshLambertMaterial({ map: t }), [0, 2.42 - raus * 0.16, (s === "S" || s === "N" ? BZ : BX) / 2 + raus / 2 + 0.12], G); m.rotation.x = 0.32;
    }
    // Garten (Musterhaus)
    const baum = (x: number, z0: number, k: number) => { const b = new Group(); b.position.set(x, 0, z0); b.scale.setScalar(k); H.add(b); this.stein(new CylinderGeometry(0.09, 0.13, 0.9, 8), this.mat(0x7a5236), [0, 0.45, 0], b); for (const [a, y, c, q] of [[0, 1.35, 0, 0.62], [0.32, 1.12, 0.12, 0.42], [-0.3, 1.1, -0.14, 0.44]]) this.stein(new IcosahedronGeometry(q, 2), this.mat(hell ? 0x5fae5a : 0x3b7a4a), [a, y, c], b); };
    baum(-4.4, 1.9, 1); baum(4.1, -2.2, 1.1); baum(-3.9, -2.6, 0.8);
    for (let i = 0; i < 4; i++) this.stein(new IcosahedronGeometry(0.27, 1), this.mat(hell ? 0x6dbb63 : 0x3f8450), [3.55, 0.2, 0.4 + i * 0.47], H);
  }

  private bahnBauen(l: Lage) {
    this.leeren(this.bahn); const oben = l.bogen.filter((b) => b[1] > -1), farbe = l.hell ? 0xf59e0b : 0xfacc15;
    const drauf = (b: number[]) => b[1] > Math.max(2, l.weg) && abstand(b[2], AZ[l.seite]) < 80, punkt = new MeshBasicMaterial({ color: l.hell ? 0xb45309 : 0xfde68a });
    let teil: Vector3[] = []; const fertig = () => {
      if (teil.length > 1) {
        const c = new CatmullRomCurve3(teil), n = teil.length * 3; this.bahn.add(new Mesh(new TubeGeometry(c, n, 0.045, 8), new MeshBasicMaterial({ color: farbe })), new Mesh(new TubeGeometry(c, n, 0.11, 8), new MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.22 })));
      } teil = [];
    };
    oben.forEach((b, i) => { const p = richtung(b[1], b[2]).multiplyScalar(R); if (drauf(b)) teil.push(p); else { fertig(); if (i % 2 === 0) { const k = new Mesh(new SphereGeometry(0.032, 6, 6), punkt); k.position.copy(p); this.bahn.add(k); } }
      const d = new Date(b[0] * 1000); if (d.getMinutes() === 0 && d.getHours() % 3 === 0 && b[1] > 2) { this.schild.push({ el: this.text(String(d.getHours()), "h"), p: p.clone().multiplyScalar(1.06), fern: p }); const k = new Mesh(new SphereGeometry(0.075, 10, 10), new MeshBasicMaterial({ color: l.hell ? 0xb45309 : 0xffffff })); k.position.copy(p); this.bahn.add(k); } });
    fertig();
  }

  /** Höhe und Richtung zur Uhrzeit aus der Bahn, dazwischen gerade gerechnet */
  stand(t: number): [number, number] {
    const B = this.lage!.bogen, i = Math.max(1, B.findIndex((b) => b[0] >= t)), a = B[i - 1], b = B[i] || a, q = b[0] > a[0] ? Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) : 0;
    return [a[1] + (b[1] - a[1]) * q, a[2] + (((b[2] - a[2] + 540) % 360) - 180) * q];
  }
  private sonneStellen(l: Lage) {
    const [h, a] = this.stand(l.t), p = richtung(h, a), tag = Math.max(0, Math.min(1, (h + 3) / 9)), nacht = h < 1;
    if (!this.sonne.material.map) { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 3, 64, 64, 64); g.addColorStop(0, "#fffbe6"); g.addColorStop(0.15, "#ffe37a"); g.addColorStop(0.24, "rgba(255,212,60,.5)"); g.addColorStop(1, "rgba(255,200,40,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; this.sonne.material = new SpriteMaterial({ map: t, depthWrite: false }); this.sonne.scale.setScalar(2.1); }
    this.sonne.position.copy(p).multiplyScalar(R); this.sonne.visible = h > -1;
    this.licht.position.copy(p).multiplyScalar(18); this.licht.intensity = 3.2 * tag; this.licht.color.set(h < 14 ? 0xffc98a : 0xfff2d8);
    this.amb.intensity = (l.hell ? 0.75 : 0.32) + 0.25 * tag; this.him.intensity = (l.hell ? 1.2 : 0.5) + 0.5 * tag;
    this.glas.forEach((m) => m.emissive.set(nacht ? 0xc98a2b : 0x000000)); this.dataset.hoehe = h.toFixed(1); this.dataset.nacht = String(nacht);
    this.uhr.innerHTML = ""; const b = document.createElement("b"), d = new Date(l.t * 1000); b.textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; this.uhr.append(b, h > 0 ? `${Math.round(h)}° hoch` : "unter dem Horizont");
    this.uhr.style.visibility = h > 0 ? "" : "hidden"; this.style.background = l.hell ? "radial-gradient(circle at 50% 38%,#e6f3fc,#bcd9ec)" : "radial-gradient(circle at 50% 38%,#26415c,#131c28)";
    this.setAttribute("aria-label", `Haus mit Sonnenbahn, ${b.textContent} Uhr, Sonne ${h > 0 ? `${Math.round(h)} Grad hoch` : "unter dem Horizont"}`);
  }

  private lauf() {
    if (this.anim || !this.isConnected) return; const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const f = () => { this.anim = 0; const d = this.ziel - this.yaw; if (Math.abs(d) < 0.3 || ruhig) this.yaw = this.ziel; else this.yaw += d * 0.16; this.zeichne(); if (this.yaw !== this.ziel) this.anim = requestAnimationFrame(f); };
    this.anim = requestAnimationFrame(f);
  }
  private zeichne() {
    const w = this.clientWidth, h = this.clientHeight; if (!w || !h || !this.r || !this.lage) return;
    const c = this.r.domElement, pr = this.r.getPixelRatio(); if (c.width !== Math.floor(w * pr) || c.height !== Math.floor(h * pr)) this.r.setSize(w, h, false);
    const eng = Math.max(1, 1.34 / (w / h)), dist = 19.6 * eng; this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.cam.position.copy(richtung(19, this.yaw).multiplyScalar(dist)); this.cam.lookAt(0, 2.35, 0); this.r.render(this.sz, this.cam);
    const setz = (e: HTMLElement, p: Vector3, dy = 0) => { const v = p.clone().project(this.cam); e.style.left = `${Math.max(16, Math.min(w - 16, ((v.x + 1) / 2) * w))}px`; e.style.top = `${Math.max(12, ((1 - v.y) / 2) * h + dy)}px`; };
    const vorn = abstand(this.yaw, AZ[this.lage.seite]) < 75, so = this.sonne.position;
    const verdeckt = (p: Vector3) => { const d = p.clone().sub(this.cam.position), n = d.length(); this.strahl.set(this.cam.position, d.normalize()); this.strahl.far = n - 0.4; return this.strahl.intersectObject(this.bau, true).length > 0; };
    const namen: { x: number; y: number; b: number }[] = [];
    this.schild.forEach((s) => {
      const f = s.el.classList.contains("f"), weg = f ? !vorn : (s.fern && s.fern.distanceTo(so) < 1.3) || verdeckt(s.p);
      s.el.style.visibility = weg ? "hidden" : ""; if (weg) return; setz(s.el, s.p, s.fern ? -11 : 0); if (!f) return;
      const q = { x: parseFloat(s.el.style.left), y: parseFloat(s.el.style.top), b: s.el.offsetWidth / 2 + 3 }; q.x = Math.max(q.b, Math.min(w - q.b, q.x));
      for (let i = 0; i < 12 && namen.some((o) => Math.abs(o.x - q.x) < o.b + q.b && Math.abs(o.y - q.y) < 25); i++) q.y += 9;
      s.el.style.left = `${q.x}px`; s.el.style.top = `${q.y}px`; namen.push(q);
    }); setz(this.uhr, so, -38);
  }
}
define("sw-fassade", SwFassade);

