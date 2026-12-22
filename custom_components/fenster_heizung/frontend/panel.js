/* Strom & Wärme – Dashboard-Panel 2.0 (ohne externe Abhängigkeiten) */
/* next2 N5.1: Einstellungen je Benutzer. `swLS` ersetzt localStorage im ganzen Panel: gleiche Aufrufe, aber die Werte, die zur Person gehören
   (Favoriten, Reiter, Ansichten – Liste SW_SYNC), gehen zusätzlich gebündelt ins Backend und kommen auf jedem Gerät derselben Person an.
   Geräte-Werte (Tablet-Kennung, zuletzt gelesen, Update überspringen …) bleiben im Browser. */
const SW_SYNC = /^(sw_n2_[a-z_]+|fh_mr_(fav|hide|recent|off)|fh_gr_(fav|rec|style|look|grid|dims|big)|fh_ef_(size|rng|mob)|fh_gs_range|fh_view|fh_my|fh_collapsed|fh_lg_(erf_intro|rel)|fh_spn_hide|fh_sf_beta)$/;
const swLS = {
  _p: { set: {}, remove: new Set() }, _cb: null,
  getItem(k) { return localStorage.getItem(k); },
  setItem(k, v) { localStorage.setItem(k, v); if (SW_SYNC.test(k)) { this._p.set[k] = String(v); this._p.remove.delete(k); this._cb && this._cb(); } },
  removeItem(k) { localStorage.removeItem(k); if (SW_SYNC.test(k)) { delete this._p.set[k]; this._p.remove.add(k); this._cb && this._cb(); } },
  /* alle abgleichbaren Werte dieses Browsers */
  snapshot() { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (SW_SYNC.test(k)) o[k] = localStorage.getItem(k); } } catch (_) { /* gesperrt */ } return o; },
  /* Werte aus dem Backend einlesen, ohne sie zurückzuschicken; true, wenn sich etwas geändert hat */
  hydrate(v) { let ch = false; for (const [k, val] of Object.entries(v || {})) { if (!SW_SYNC.test(k)) continue; try { if (localStorage.getItem(k) !== val) { localStorage.setItem(k, val); ch = true; } } catch (_) { /* gesperrt */ } } return ch; },
  /* wartende Änderungen holen und leeren */
  take() { const o = { set: this._p.set, remove: [...this._p.remove] }; this._p = { set: {}, remove: new Set() }; return o; },
  back(o) { Object.assign(this._p.set, o.set, this._p.set); o.remove.forEach((k) => { if (!(k in this._p.set)) this._p.remove.add(k); }); },
};
const ICONS = {
  poll: '<path d="M4 20V11M10 20V4M16 20v-6M2 20h20"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 12.5l9 5 9-5M3 17l9 5 9-5"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  kbot: '<path d="M7 21h10l1-7H6l1 7z"/><path d="M8 14V9a4 4 0 0 1 8 0v5"/><path d="M9 5h6"/><circle cx="12" cy="17.5" r="1.6"/>',
  kstation: '<path d="M3 20h18"/><rect x="5" y="15" width="14" height="5" rx="1.5"/><path d="M8 15v-4h8v4"/><path d="M18 15V5h-6v4"/><path d="M12 9v3"/>',
  microwave: '<rect x="3" y="5" width="18" height="13" rx="2"/><rect x="5.5" y="7.5" width="9" height="8" rx="1"/><path d="M17.5 8v.01M17.5 11v.01M17.5 14v.01"/>',
  coffee: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3c0 1.5 1.5 1.5 1.5 3M11.5 3c0 1.5 1.5 1.5 1.5 3"/><path d="M4 21h14"/>',
  kettle: '<path d="M6 20h11l-1-10H7L6 20z"/><path d="M8 10V8a4 4 0 0 1 8 0"/><path d="M16 12l3-2v4"/><path d="M4 20h15"/>',
  airfryer: '<rect x="5" y="3" width="14" height="18" rx="5"/><path d="M5 12h14"/><rect x="9" y="6" width="6" height="3" rx="1"/><path d="M10 15.5h4"/>',
  freezer: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 12h18"/><path d="M9 15.5h6"/><path d="M12 2v5M10 3.5l4 2M14 3.5l-4 2"/>',
  vacuum: '<circle cx="12" cy="13" r="8"/><circle cx="12" cy="13" r="3"/><path d="M12 5v2"/>',
  iron: '<path d="M3 17h17a1 1 0 0 0 1-1c0-4-3-7-8-7H8"/><path d="M8 9V6h7"/><path d="M3 17l2-5h8"/><path d="M7 20h.01M11 20h.01M15 20h.01"/>',
  aircon: '<rect x="3" y="4" width="18" height="8" rx="2"/><path d="M6 9h12"/><path d="M8 15c0 2-1 3-2 4M12 15v5M16 15c0 2 1 3 2 4"/>',
  heaterI: '<rect x="5" y="5" width="14" height="13" rx="3"/><path d="M8 9h8M8 12h8M8 15h8"/><path d="M8 18v2M16 18v2"/>',
  bike: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9l3 7h-7M14 6h3"/><rect x="9.5" y="10.5" width="4" height="2.5" rx=".5"/>',
  fish: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 12c2-2.5 5-2.5 7 0-2 2.5-5 2.5-7 0zM15 12l2.5-2v4z"/><path d="M6 16.5c1-.8 2-.8 3 0"/>',
  chat: '<path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.5z"/>',
  send: '<path d="M4 12l16-8-6 16-2.5-6.5L4 12z"/><path d="M11.5 13.5L20 4"/>',
  clip: '<path d="M20 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.4 8.4a1.7 1.7 0 0 1-2.4-2.4l7.7-7.7"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5 4.3 4.3 0 0 1 17.5 18z"/>',
  partly: '<circle cx="8.5" cy="8.5" r="3"/><path d="M8.5 2.5V4M2.5 8.5H4M4.3 4.3l1 1M12.7 4.3l-1 1"/><path d="M9 20a4 4 0 0 1-.4-8 5 5 0 0 1 9.6 1.5A3.4 3.4 0 0 1 17.5 20z"/>',
  rain: '<path d="M7 15a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 6.5 4.3 4.3 0 0 1 17.5 15z"/><path d="M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5"/>',
  snow: '<path d="M7 15a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 6.5 4.3 4.3 0 0 1 17.5 15z"/><path d="M8 18.5h.01M12 19.5h.01M16 18.5h.01M10 21.5h.01M14 21.5h.01"/>',
  fog: '<path d="M7 13a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 4.5 4.3 4.3 0 0 1 17.5 13z"/><path d="M4 16.5h16M6 20h12"/>',
  bolt: '<path d="M7 14a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 5.5 4.3 4.3 0 0 1 17.5 14z"/><path d="M12.5 11l-2.5 4h3l-2 4"/>',
  windy: '<path d="M3 9h10a2.5 2.5 0 1 0-2.5-2.5M3 14h14a2.5 2.5 0 1 1-2.5 2.5M3 19h6"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.5-1.2.3-2.3 1.6-2.3H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4"/>',
  chart: '<path d="M4 4v16h16"/><path d="M8 15l3-4 3 2 5-7"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.9.7 3.2 2.4 3.5 5.2"/>',
  alert: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v5M12 17.6v.4"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  window: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 3v18M4 12h16"/>',
  windowOpen: '<rect x="3" y="3" width="9" height="18" rx="2"/><path d="M14 5l7 2v10l-7 2z"/><path d="M3 12h9"/>',
  radiator: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7.5 9.5v5M12 9.5v5M16.5 9.5v5M6 18v2M18 18v2"/>',
  crown: '<path d="M3 8l4.2 4L12 5l4.8 7L21 8l-1.8 11H4.8z"/><path d="M5 21h14"/>',
  flame: '<path d="M12 2.5c1.1 3 5.2 5.4 5.2 10.2A5.2 5.2 0 0 1 12 18a5.2 5.2 0 0 1-5.2-5.3c0-2.2 1.2-3.6 2.4-4.8.2 1.8 1 2.8 2 3.2C11.6 8.6 10.8 5.4 12 2.5z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
  today: '<rect x="4" y="5" width="16" height="16" rx="2.5"/><path d="M4 10h16M8 3v4M16 3v4"/><circle cx="12" cy="15.5" r="1.6" fill="currentColor"/>',
  month: '<rect x="4" y="5" width="16" height="16" rx="2.5"/><path d="M4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17.5h2"/>',
  year: '<rect x="4" y="5" width="16" height="16" rx="2.5"/><path d="M4 10h16M8 3v4M16 3v4M8 14h8M8 17.5h8"/>',
  total: '<path d="M7.5 9C4 9 4 15 7.5 15c4 0 5-6 9-6 3.5 0 3.5 6 0 6-4 0-5-6-9-6z"/>',
  thermo: '<path d="M10 14.5V5.5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
  plan: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 9h16M8 2.5v3M16 2.5v3"/><circle cx="12" cy="14.6" r="3"/><path d="M12 13.2v1.5l1 .6"/>',
  sofa: '<path d="M5 11V8.5A3 3 0 0 1 8 5.5h8a3 3 0 0 1 3 3V11"/><rect x="3" y="11" width="18" height="6" rx="2.5"/><path d="M6 17v2M18 17v2"/>',
  tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
  dining: '<circle cx="12" cy="6.5" r="2.6"/><path d="M4 11h16M7 11v9M17 11v9"/>',
  pot: '<path d="M5 10h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM3 10h18M9 4.5c0 1.2 1 1.2 1 2.5M14 4.5c0 1.2 1 1.2 1 2.5"/>',
  bed: '<path d="M3 19V6M3 14h18v5M21 14v-2.5A2.5 2.5 0 0 0 18.5 9H11v5"/><circle cx="7" cy="11" r="1.8"/>',
  baby: '<circle cx="12" cy="13.5" r="6.5"/><circle cx="6.3" cy="6.8" r="2.3"/><circle cx="17.7" cy="6.8" r="2.3"/><path d="M9.8 12.5h.01M14.2 12.5h.01M10.4 16c1 .8 2.2.8 3.2 0"/>',
  desk: '<rect x="3" y="5" width="18" height="11" rx="2"/><path d="M8 20h8M12 16v4"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  gauge: '<path d="M4.5 16.5a8 8 0 1 1 15 0"/><path d="M12 15l3.5-4.5"/><circle cx="12" cy="15.5" r="1.3"/>',
  drop: '<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/>',
  laundry: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><circle cx="12" cy="13.5" r="4.5"/><path d="M8 6.5h.01M11 6.5h.01"/>',
  door: '<rect x="6" y="3" width="12" height="18" rx="1.8"/><circle cx="15" cy="12" r=".9" fill="currentColor"/>',
  stairs: '<path d="M3 20h18M3 20v-5h5v-5h5V5h8"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  tree: '<circle cx="12" cy="9" r="6"/><path d="M12 15v6M8.5 21h7"/>',
  car: '<path d="M4 17v-5l2-5h12l2 5v5zM4 17v2M20 17v2M4 12h16"/><circle cx="8" cy="15" r=".9" fill="currentColor"/><circle cx="16" cy="15" r=".9" fill="currentColor"/>',
  tools: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13.5h18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  heart: '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  tablet: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M11 18.5h2"/>',
  suitcase: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18M12 13v2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  pencil: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19zM14.5 6.5l3 3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  ruler: '<rect x="2.5" y="8" width="19" height="8" rx="1.5"/><path d="M6.5 8v3M10 8v4M13.5 8v3M17 8v4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  flask: '<path d="M9 3h6M10 3v6.5L4.6 18.4A2 2 0 0 0 6.3 21.5h11.4a2 2 0 0 0 1.7-3.1L14 9.5V3M7.5 15h9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18M10.6 6.2A9.7 9.7 0 0112 6c6.4 0 10 6 10 6a17 17 0 01-3.2 3.9M6.6 7.6C3.9 9.3 2 12 2 12s3.6 6 10 6c1.5 0 2.9-.3 4.1-.8M9.9 9.9a3 3 0 004.2 4.2"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>',
  boiler: '<rect x="6" y="3.5" width="12" height="17" rx="4.5"/><path d="M9 10.5c1.2-1.4 2.4 1.4 3.6 0s2.4 1.4 3.6 0M9 14.5c1.2-1.4 2.4 1.4 3.6 0s2.4 1.4 3.6 0M12 3.5V2M12 20.5V22"/>',
  robot: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="9" r="2.2"/><path d="M7.5 15.5h9"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
  dock: '<path d="M4 20h16M7 20v-6a5 5 0 0 1 10 0v6"/><path d="M12 6V3"/>',
  package: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  puzzle: '<path d="M10 4a2 2 0 1 1 4 0v1.5h4V10h-1.5a2 2 0 1 0 0 4H18v4.5h-4.5V17a2 2 0 1 0-4 0v1.5H5V14h1.5a2 2 0 1 0 0-4H5V5.5h5z"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z"/><path d="M8.7 12l2.3 2.3 4.3-4.6"/>',
  blinds: '<rect x="4" y="3.5" width="16" height="4" rx="1"/><path d="M5.5 7.5v10M18.5 7.5v10M5.5 11h13M5.5 14.5h13M5.5 18h13"/>',
  fan: '<circle cx="12" cy="12" r="1.8"/><path d="M12 10.2C12 6 10 3.5 7.5 4.5 5.5 5.5 7 9 10.2 10.5M13.8 12c4.2 0 6.7-2 5.7-4.5-1-2-4.5-.5-6 2.7M12 13.8c0 4.2 2 6.7 4.5 5.7 2-1 .5-4.5-2.7-6M10.2 12C6 12 3.5 14 4.5 16.5c1 2 4.5.5 6-2.7"/>',
  heatpump: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="12" cy="12" r="3.5"/><path d="M12 8.5v7M8.5 12h7"/>',
  energy: '<circle cx="12" cy="12" r="9"/><path d="M13 6l-4 6.5h3.5L11 18l4.5-7H12z"/>',
  grip: '<g fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></g>',
};

/* Raumsymbole: Linie plus sanfte Füllung */
const _F = (d) => `<path d="${d}" fill="currentColor" fill-opacity=".2" stroke="none"/>`;
const _S = (d) => `<path d="${d}"/>`;
const _C = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" fill-opacity=".2"/>`;
const _P = (d) => _F(d) + _S(d);
Object.assign(ICONS, {
  plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>',
  forecast: '<path d="M4 18h16M6 15l4-5 3 3 5-6"/><path d="M15 7h3v3"/>',
  schedule: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  nfc: _S("M6 8a8 8 0 0 1 0 8M10 6a11 11 0 0 1 0 12M14 4a14 14 0 0 1 0 16") + _C(18, 12, 3),
  sofa: _F("M3 13.5A2.5 2.5 0 0 1 5.5 11h13a2.5 2.5 0 0 1 2.5 2.5V17H3z") + _S("M5 11V8.5A3 3 0 0 1 8 5.5h8a3 3 0 0 1 3 3V11M3 13.5A2.5 2.5 0 0 1 5.5 11h13a2.5 2.5 0 0 1 2.5 2.5V17H3zM6 17v2M18 17v2"),
  tv: _P("M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z") + _S("M8 21h8M12 17v4"),
  dining: _P("M8 8h8l1.5 3h-11z") + _S("M12 3v5M3.5 15h17M6 15v5.5M18 15v5.5"),
  pot: _P("M5 10h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z") + _S("M3 10h18M9 4.5c0 1.2 1 1.2 1 2.5M14 4.5c0 1.2 1 1.2 1 2.5"),
  bed: _F("M3 14h18v5H3z") + _S("M3 19V6M3 14h18v5M21 14v-2.5A2.5 2.5 0 0 0 18.5 9H11v5") + _C(7, 11, 1.8),
  baby: _C(12, 13.5, 6.5) + '<circle cx="12" cy="13.5" r="6.5"/><circle cx="6.3" cy="6.8" r="2.3"/><circle cx="17.7" cy="6.8" r="2.3"/><path d="M9.8 12.5h.01M14.2 12.5h.01M10.4 16c1 .8 2.2.8 3.2 0"/>',
  desk: _P("M8 4h8v6H8z") + _S("M12 10v2M4 14h16M6 14v6M18 14v6"),
  book: _P("M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5z") + _S("M12 6.5C14 5 17 4.5 20 5v13c-3-.5-6 0-8 1.5V6.5"),
  drop: _P("M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"),
  laundry: _P("M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18.5z") + _C(12, 13.5, 4.5) + '<circle cx="12" cy="13.5" r="4.5"/><path d="M8 6.5h.01M11 6.5h.01"/>',
  door: _P("M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16H6z") + '<circle cx="15" cy="12.5" r=".9" fill="currentColor"/>' + _S("M3 21h18"),
  stairs: _P("M3 20v-5h5v-5h5V5h8v15z"),
  sun: _C(12, 12, 4) + '<circle cx="12" cy="12" r="4"/>' + _S("M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"),
  tree: _C(12, 9, 6) + '<circle cx="12" cy="9" r="6"/>' + _S("M12 15v6M8.5 21h7"),
  car: _P("M4 17v-5l2-5h12l2 5v5z") + _S("M4 17v2M20 17v2M4 12h16") + '<circle cx="8" cy="15" r=".9" fill="currentColor"/><circle cx="16" cy="15" r=".9" fill="currentColor"/>',
  tools: _P("M3 8h18v12H3z") + _S("M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13.5h18"),
  bath: _P("M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z") + _S("M6 12V6.5A2.5 2.5 0 0 1 8.5 4C10 4 11 5 11 6.5M6 19l-1 2M18 19l1 2"),
  shower: _P("M5 11a7 7 0 0 1 14 0z") + _S("M12 4V3M8 14v2M12 14v3M16 14v2M10 19.5v1.5M14 19.5v1.5"),
  toilet: _F("M5 12h14a7 7 0 0 1-7 7 7 7 0 0 1-7-7z") + _S("M8 12V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v7M5 12h14a7 7 0 0 1-7 7 7 7 0 0 1-7-7zM10 19v2M14 19v2"),
  wardrobe: _P("M4.5 3h15a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z") + _S("M12 3v18M9.5 12h.01M14.5 12h.01M7 21v1M17 21v1"),
  hanger: _F("M12 10.5L3.5 17a1.4 1.4 0 0 0 .9 2.5h15.2a1.4 1.4 0 0 0 .9-2.5z") + _S("M12 6.5a2 2 0 1 1 2 2c-1 .5-2 1-2 2L3.5 17a1.4 1.4 0 0 0 .9 2.5h15.2a1.4 1.4 0 0 0 .9-2.5L12 10.5"),
  plant: _P("M7 15h10l-1.2 5.2a1 1 0 0 1-1 .8H9.2a1 1 0 0 1-1-.8z") + _S("M12 15V9M12 11c0-3 2-5 5-5 0 3-2 5-5 5M12 13c0-2.5-1.8-4-4.5-4 0 2.5 1.8 4 4.5 4"),
  lamp: _P("M8 4h8l3 9H5z") + _S("M12 13v6M8 21h8"),
  fireplace: _F("M7 20v-6a5 5 0 0 1 10 0v6z") + _S("M3 4h18v16H3zM7 20v-6a5 5 0 0 1 10 0v6M12 19c-1.8 0-3-1.2-3-2.8 0-1.4 1.2-2.4 1.6-3.7.8.7 1.1 1.4 1.1 2 .6-.4.9-1 .9-1.8 1.4.8 2.4 2.2 2.4 3.5 0 1.6-1.2 2.8-3 2.8z"),
  gamepad: _P("M7 8h10a4 4 0 0 1 4 4v1.5a3 3 0 0 1-5.2 2L14.5 14h-5l-1.3 1.5A3 3 0 0 1 3 13.5V12a4 4 0 0 1 4-4z") + _S("M8 10.5v3M6.5 12h3M16 11h.01M18 13h.01"),
  music: _C(6, 18, 3) + _C(17, 16, 3) + _S("M9 18V6l11-2v12M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z"),
  dumbbell: _F("M5 6.5h3v11H5zM16 6.5h3v11h-3z") + _S("M5 6.5h3v11H5zM16 6.5h3v11h-3zM3 9v6M21 9v6M8 12h8"),
  bike: _C(6, 16, 3.5) + _C(18, 16, 3.5) + '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/>' + _S("M6 16l4-8h4l4 8M10 8H8M14 8l-3 8H6"),
  fridge: _P("M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z") + _S("M5 10h14M8.5 6v1.5M8.5 13v3"),
  wine: _P("M8 3h8l-.5 6a3.5 3.5 0 0 1-7 0z") + _S("M12 12.5V20M8.5 20h7"),
  paw: _C(6.5, 10.5, 1.7) + _C(10, 6.5, 1.7) + _C(14, 6.5, 1.7) + _C(17.5, 10.5, 1.7) + '<circle cx="6.5" cy="10.5" r="1.7"/><circle cx="10" cy="6.5" r="1.7"/><circle cx="14" cy="6.5" r="1.7"/><circle cx="17.5" cy="10.5" r="1.7"/>' + _P("M12 12c-3 0-5 3-5 5.2 0 1.8 1.5 2.3 3 2 .7-.2 1.3-.4 2-.4s1.3.2 2 .4c1.5.3 3-.2 3-2 0-2.2-2-5.2-5-5.2z"),
  blocks: _P("M4 13h7v7H4zM13 13h7v7h-7zM8.5 5h7v7h-7z"),
  roof: _F("M5 11v9h14v-9L12 5z") + _S("M2.5 12.5L12 4l9.5 8.5M5 11v9h14v-9M10 20v-5h4v5"),
  crate: _P("M4 5h16v14H4z") + _S("M4 10h16M10 13.5h4"),
  wave: _S("M3 9c2 0 2-1.5 4.5-1.5S10 9 12 9s2-1.5 4.5-1.5S19 9 21 9M3 14c2 0 2-1.5 4.5-1.5S10 14 12 14s2-1.5 4.5-1.5S19 14 21 14M3 19c2 0 2-1.5 4.5-1.5S10 19 12 19s2-1.5 4.5-1.5S19 19 21 19"),
  balcony: _F("M3 11h18v9H3z") + _S("M3 11h18M5 11v9M9 11v9M12 11v9M15 11v9M19 11v9M3 20h18M7 7V4h10v3"),
  radiator: _P("M3 6h18v12H3z") + _S("M7.5 9.5v5M12 9.5v5M16.5 9.5v5M6 18v2M18 18v2"),
  window: _P("M4 3h16v18H4z") + _S("M12 3v18M4 12h16"),
  suitcase: _P("M3 8h18v12H3z") + _S("M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18M12 13v2"),
});
const ic = (n, s = 22) =>
  `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ICONS.door}</svg>`;

const ICON_GROUPS = [
  ["Wohnen", [["sofa", "Wohnzimmer"], ["tv", "Medien"], ["dining", "Esszimmer"], ["fireplace", "Kamin"], ["lamp", "Lampe"], ["plant", "Pflanzen"], ["gamepad", "Spielen"], ["music", "Musik"], ["book", "Bibliothek"]]],
  ["Küche & Haushalt", [["pot", "Küche"], ["fridge", "Vorrat"], ["wine", "Weinkeller"], ["laundry", "Waschküche"], ["crate", "Keller"]]],
  ["Schlafen & Bad", [["bed", "Schlafzimmer"], ["baby", "Kinderzimmer"], ["blocks", "Spielzimmer"], ["wardrobe", "Schrank"], ["hanger", "Ankleidezimmer"], ["suitcase", "Gästezimmer"], ["bath", "Badewanne"], ["shower", "Dusche"], ["toilet", "WC"], ["drop", "Bad"]]],
  ["Arbeit & Hobby", [["desk", "Büro"], ["tools", "Werkstatt"], ["dumbbell", "Fitness"], ["bike", "Fahrrad"], ["paw", "Haustier"], ["radiator", "Heizungsraum"]]],
  ["Haus & Außen", [["door", "Flur"], ["stairs", "Treppe"], ["roof", "Dachboden"], ["balcony", "Balkon"], ["window", "Fenster"], ["sun", "Wintergarten"], ["tree", "Terrasse"], ["car", "Garage"], ["wave", "Pool"]]],
];
const ROOM_ICONS = ICON_GROUPS.flatMap((g) => g[1]);

/* Farbige Raumsymbole (Flachgrafiken, 48er Raster) */
const _r = (x, y, w, h, rx, f, o = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"${o}/>`;
const _c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const _e = (x, y, rx, ry, f) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const _p = (d, f, o = "") => `<path d="${d}" fill="${f}"${o}/>`;
const _l = (d, s, w = 3) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const COLOR_ICONS = {
  sofa: _r(4, 20, 7, 17, 3.5, "#92400e") + _r(37, 20, 7, 17, 3.5, "#92400e") + _r(8, 13, 32, 17, 6, "#b45309") + _r(9, 25, 30, 11, 4, "#d97706") + _r(23.4, 25, 1.2, 11, 0, "#b45309") + _r(11, 37, 3, 5, 1, "#4b2e1a") + _r(34, 37, 3, 5, 1, "#4b2e1a"),
  tv: _r(5, 8, 38, 26, 3, "#1f2937") + _r(7.5, 10.5, 33, 21, 1.5, "#38bdf8") + _p("M7.5 24 L18 14 L28 24 L33 19 L40.5 26 V31.5 H7.5z", "#0ea5e9") + _p("M7.5 10.5 H24 L12 31.5 H7.5z", "#fff", ' fill-opacity=".18"') + _c(32, 17, 3, "#fde047") + _p("M20 34 H28 L30 38 H18z", "#6b7280") + _r(13, 38, 22, 3, 1.5, "#4b5563"),
  dining: _l("M24 5 V13", "#6b7280", 2) + _p("M15 22 Q24 6 33 22z", "#f59e0b") + _p("M20 15 Q24 9 28 15z", "#fde68a") + _c(24, 22, 2.4, "#fef08a") + _r(5, 29, 38, 4, 2, "#b7793f") + _r(9, 33, 3.5, 10, 1, "#8a5a2b") + _r(35.5, 33, 3.5, 10, 1, "#8a5a2b") + _e(15, 28.5, 4.5, 1.3, "#fff") + _e(33, 28.5, 4.5, 1.3, "#fff") + _c(24, 27, 2.6, "#ef4444") + _p("M24 24.5 q2 -2 3 -1", "#16a34a"),
  fireplace: _r(5, 8, 38, 5, 1.5, "#7c4a2d") + _r(7, 13, 34, 30, 1.5, "#b45a3c") + _p("M13 43 V28 a11 11 0 0 1 22 0 V43z", "#1f1410") + _r(15, 38, 18, 4, 2, "#7c4a2d") + _p("M24 38 C16 38 15 31 19.5 26 C20 29 22 29.5 22.5 28 C21.5 24 23 21 25 18 C26 22 28 22 30 26 C33 30 32 38 24 38z", "#f97316") + _p("M24 38 C19.5 38 19.5 33.5 22 31 C22.5 33 24 33 24.5 31.5 C27 33 28.5 38 24 38z", "#fde047") + _l("M9 18 H39 M9 24 H13 M9 30 H13 M35 24 H39 M35 30 H39 M9 36 H13 M35 36 H39", "#8f3f27", 1.2),
  lamp: _p("M14 9 H34 L40 27 H8z", "#fbbf24") + _p("M14 9 H24 L22 27 H8z", "#fde68a") + _r(22.5, 27, 3, 12, 0, "#6b7280") + _e(24, 41, 10, 3, "#4b5563") + _r(18, 38, 12, 3, 1.5, "#6b7280"),
  plant: _p("M24 29 C24 19 18 12 9 12 C9 21 14 28 24 29z", "#22c55e") + _p("M24 29 C24 17 30 8 40 8 C40 20 34 28 24 29z", "#16a34a") + _p("M24 29 C20.5 20 21.5 12 24 5 C27.5 12 27.5 20 24 29z", "#4ade80") + _r(12, 28, 24, 5, 2.5, "#ea580c") + _p("M14 33 H34 L31 44 H17z", "#c2410c") + _p("M14 33 H20 L19 44 H17z", "#fff", ' fill-opacity=".15"'),
  gamepad: _p("M12 15 H36 A9 9 0 0 1 45 24 V28 A6 6 0 0 1 34.5 32 L32 29 H16 L13.5 32 A6 6 0 0 1 3 28 V24 A9 9 0 0 1 12 15z", "#6366f1") + _p("M12 15 H36 A9 9 0 0 1 45 24 H3 A9 9 0 0 1 12 15z", "#fff", ' fill-opacity=".14"') + _r(10, 21, 10, 3.5, 1.5, "#e5e7eb") + _r(13.2, 17.8, 3.6, 10, 1.5, "#e5e7eb") + _c(33, 21, 2.3, "#facc15") + _c(38, 25, 2.3, "#ef4444") + _c(33, 29, 2.3, "#22c55e") + _c(28, 25, 2.3, "#38bdf8"),
  music: _p("M17 10 L39 5 V13 L17 18z", "#a855f7") + _r(15.5, 10, 3.5, 25, 1, "#7c3aed") + _r(35.5, 5, 3.5, 25, 1, "#7c3aed") + _e(12.5, 35, 6.5, 5, "#7c3aed") + _e(32.5, 30, 6.5, 5, "#7c3aed") + _e(10.8, 33.8, 2.2, 1.2, "#c4b5fd") + _e(30.8, 28.8, 2.2, 1.2, "#c4b5fd"),
  book: _p("M3 11 V38 C10 35.5 17 36 24 41 C31 36 38 35.5 45 38 V11 C38 9 31 9 24 13 C17 9 10 9 3 11z", "#1d4ed8") + _p("M24 15 C18 10.5 11 10.5 6 12.5 V34.5 C11.5 32.5 18 33 24 37.5z", "#fff7e0") + _p("M24 15 C30 10.5 37 10.5 42 12.5 V34.5 C36.5 32.5 30 33 24 37.5z", "#fffbeb") + _l("M10 17 C13 16 16 16.3 20 18 M10 22 C13 21 16 21.3 20 23 M28 18 C32 16.3 35 16 38 17 M28 23 C32 21.3 35 21 38 22", "#cbd5e1", 1.4) + _p("M33 12 L37 12.5 V22 L35 20 L33 22z", "#ef4444"),
  pot: _l("M12 14 C10 11 14 9 12 6 M20 14 C18 11 22 9 20 6 M28 14 C26 11 30 9 28 6", "#cbd5e1", 2) + _r(2, 26, 7, 3.5, 1.7, "#4b5563") + _r(39, 26, 7, 3.5, 1.7, "#4b5563") + _p("M7 22 H41 V35 a7 7 0 0 1 -7 7 H14 a7 7 0 0 1 -7 -7z", "#9ca3af") + _p("M7 22 H16 V42 H14 a7 7 0 0 1 -7 -7z", "#fff", ' fill-opacity=".22"') + _r(5, 19, 38, 4.5, 2.2, "#d1d5db") + _c(24, 17, 3, "#4b5563"),
  fridge: _r(11, 4, 26, 39, 4, "#e5e7eb") + _r(31, 4, 6, 39, 3, "#cbd5e1") + _r(11, 17, 26, 2, 0, "#9ca3af") + _r(15, 9, 2.4, 5, 1.2, "#6b7280") + _r(15, 22, 2.4, 10, 1.2, "#6b7280") + _r(14, 43, 4, 2, 1, "#6b7280") + _r(30, 43, 4, 2, 1, "#6b7280") + _c(26, 8, 1.4, "#38bdf8"),
  wine: _p("M14 5 H34 L33 19 a9 9 0 0 1 -18 0z", "#f3f4f6") + _p("M15.2 13 H32.8 L32.4 19 a8.4 8.4 0 0 1 -16.8 0z", "#be123c") + _p("M17 15 q1 6 4 8", "#fff") + _r(22.5, 28, 3, 11, 0, "#e5e7eb") + _e(24, 41, 9, 2.8, "#e5e7eb") + _l("M17 15 q1 6 4 8", "#fda4af", 1.5),
  laundry: _r(7, 4, 34, 39, 5, "#f3f4f6") + _r(7, 4, 34, 9, 4, "#e5e7eb") + _c(14, 8.5, 2, "#38bdf8") + _c(20, 8.5, 2, "#f87171") + _r(29, 7, 8, 3, 1.5, "#9ca3af") + _c(24, 28, 12, "#9ca3af") + _c(24, 28, 9.5, "#3b82f6") + _p("M14.5 28 a9.5 9.5 0 0 0 19 0 q-4.7 -3.5 -9.5 0 q-4.7 3.5 -9.5 0z", "#93c5fd") + _p("M17 22 a9 9 0 0 1 8 -3", "#fff", ' fill-opacity=".0"') + _l("M18 23 a8 8 0 0 1 6 -3", "#fff", 2),
  crate: _r(5, 12, 38, 29, 2, "#c58a45") + _r(5, 12, 38, 7, 1, "#d9a05b") + _r(5, 22, 38, 7, 1, "#d9a05b") + _r(5, 32, 38, 9, 1, "#d9a05b") + _r(5, 12, 5, 29, 1, "#8a5a2b") + _r(38, 12, 5, 29, 1, "#8a5a2b") + _l("M10 19 L38 22 M10 29 L38 32", "#a06a30", 0) + _r(18, 24.5, 12, 4, 1, "#fde68a") + _c(7.5, 16, 1, "#4b2e1a") + _c(40.5, 16, 1, "#4b2e1a") + _c(7.5, 37, 1, "#4b2e1a") + _c(40.5, 37, 1, "#4b2e1a"),
  bed: _r(4, 12, 5, 30, 2, "#8a5a2b") + _r(4, 31, 40, 8, 2, "#a8703a") + _r(9, 24, 35, 9, 3, "#f3f4f6") + _p("M20 24 H41 a3 3 0 0 1 3 3 V33 H20z", "#3b82f6") + _p("M20 24 H41 a3 3 0 0 1 3 3 H20z", "#fff", ' fill-opacity=".2"') + _r(10.5, 19, 11, 7, 3.5, "#fff") + _r(10.5, 23, 11, 3, 1.5, "#e5e7eb") + _r(5, 39, 4, 4, 1, "#6b4423") + _r(39, 39, 4, 4, 1, "#6b4423"),
  baby: _c(11, 13, 6.5, "#c98a4b") + _c(37, 13, 6.5, "#c98a4b") + _c(11, 13, 3.4, "#f0c28d") + _c(37, 13, 3.4, "#f0c28d") + _c(24, 26, 16, "#c98a4b") + _e(24, 32, 8, 6, "#f5d3a8") + _c(18, 23, 2.2, "#3b2a1a") + _c(30, 23, 2.2, "#3b2a1a") + _c(18.7, 22.3, .7, "#fff") + _c(30.7, 22.3, .7, "#fff") + _e(24, 29.5, 3, 2.1, "#3b2a1a") + _l("M24 31.5 V33.5 M20.5 34 q3.5 3 7 0", "#3b2a1a", 1.4) + _p("M18 40 L24 43 L30 40 L24 38z", "#ef4444"),
  blocks: _r(4, 26, 18, 18, 2.5, "#ef4444") + _r(26, 26, 18, 18, 2.5, "#3b82f6") + _r(15, 7, 18, 18, 2.5, "#facc15") + _c(13, 35, 5, "#fff") + _p("M35 31 L41 41 H29z", "#fff") + _r(20, 12, 8, 8, 1, "#fff") + _p("M4 26 H22 L22 29 H4z", "#fff", ' fill-opacity=".2"') + _p("M26 26 H44 V29 H26z", "#fff", ' fill-opacity=".2"') + _p("M15 7 H33 V10 H15z", "#fff", ' fill-opacity=".3"'),
  wardrobe: _r(5, 3, 38, 4, 1.5, "#8a5a2b") + _r(7, 7, 34, 35, 1.5, "#a8703a") + _r(9, 9, 14.5, 31, 1, "#c58a45") + _r(24.5, 9, 14.5, 31, 1, "#c58a45") + _r(12, 12, 8.5, 25, 1, "#d9a05b") + _r(27.5, 12, 8.5, 25, 1, "#d9a05b") + _c(21, 25, 1.5, "#fde68a") + _c(27, 25, 1.5, "#fde68a") + _r(9, 42, 4, 3, 1, "#6b4423") + _r(35, 42, 4, 3, 1, "#6b4423"),
  hanger: _l("M24 17 C24 14 28 14 28 10.5 A4 4 0 1 0 20 10.5", "#9ca3af", 2.6) + _p("M24 16 L4.5 31 A2.8 2.8 0 0 0 6.3 36 H41.7 A2.8 2.8 0 0 0 43.5 31z", "#d6a56a") + _p("M24 16 L4.5 31 A2.8 2.8 0 0 0 6.3 36 H14 L24 16z", "#fff", ' fill-opacity=".15"') + _r(6, 34.5, 36, 3.5, 1.7, "#a8703a"),
  suitcase: _l("M17 14 V10 a2 2 0 0 1 2 -2 H29 a2 2 0 0 1 2 2 V14", "#6b4423", 3) + _r(5, 14, 38, 27, 5, "#a8703a") + _r(5, 14, 38, 10, 5, "#c58a45") + _r(13, 14, 4, 27, 0, "#7c4a2d") + _r(31, 14, 4, 27, 0, "#7c4a2d") + _r(21, 22, 6, 5, 1.2, "#fde68a") + _r(9, 41, 5, 3, 1.5, "#4b2e1a") + _r(34, 41, 5, 3, 1.5, "#4b2e1a"),
  bath: _l("M9 22 V12 a5 5 0 0 1 10 0", "#9ca3af", 3) + _c(33, 14, 3.4, "#bae6fd") + _c(39, 9, 2.4, "#bae6fd") + _c(28, 9, 1.8, "#bae6fd") + _r(3, 21, 42, 5, 2.5, "#fff") + _p("M5 26 H43 V29 a11 11 0 0 1 -11 11 H16 A11 11 0 0 1 5 29z", "#f3f4f6") + _p("M5 26 H43 V28 H5z", "#7dd3fc") + _p("M24 40 H32 a11 11 0 0 0 11 -11 V28 H24z", "#cbd5e1", ' fill-opacity=".7"') + _r(10, 40, 4, 4, 1.5, "#9ca3af") + _r(34, 40, 4, 4, 1.5, "#9ca3af"),
  shower: _r(23, 3, 3.4, 8, 1.5, "#6b7280") + _p("M7 24 a17 15 0 0 1 34 0z", "#9ca3af") + _p("M7 24 a17 15 0 0 1 12 -14.3 A22 18 0 0 0 14 24z", "#fff", ' fill-opacity=".25"') + _r(5, 24, 38, 3, 1.5, "#6b7280") + _p("M12 31 q1.6 3 0 5 q-1.6 -2 0 -5z M20 33 q1.6 3.5 0 6 q-1.6 -2.5 0 -6z M28 31 q1.6 3 0 5 q-1.6 -2 0 -5z M36 33 q1.6 3.5 0 6 q-1.6 -2.5 0 -6z M16 40 q1.4 2.5 0 4 q-1.4 -1.5 0 -4z M24 41 q1.4 2.5 0 4 q-1.4 -1.5 0 -4z M32 40 q1.4 2.5 0 4 q-1.4 -1.5 0 -4z", "#38bdf8"),
  toilet: _r(13, 4, 22, 13, 3.5, "#f3f4f6") + _c(24, 8.5, 2, "#9ca3af") + _e(24, 21, 17, 3.5, "#e5e7eb") + _p("M8 21 H40 C40 31 33 36 24 36 S8 31 8 21z", "#f9fafb") + _e(24, 21, 14, 2.4, "#cbd5e1") + _p("M24 36 C33 36 40 31 40 21 H34 C34 27 30 31 24 33z", "#e5e7eb") + _p("M16 36 H32 V43 a2 2 0 0 1 -2 2 H18 a2 2 0 0 1 -2 -2z", "#e5e7eb"),
  drop: _p("M24 4 C32 14 38 21 38 29 a14 14 0 0 1 -28 0 C10 21 16 14 24 4z", "#38bdf8") + _p("M24 4 C16 14 10 21 10 29 a14 14 0 0 0 9 13 C13 37 14 22 24 4z", "#0ea5e9") + _e(17, 31, 3, 5.5, "#fff").replace('/>', ' fill-opacity=".5" transform="rotate(20 17 31)"/>'),
  desk: _r(12, 5, 24, 16, 2, "#1f2937") + _r(14, 7, 20, 12, 1, "#60a5fa") + _p("M14 15 L21 10 L27 15 L30 12 L34 16 V19 H14z", "#2563eb") + _r(22, 21, 4, 4, 0, "#6b7280") + _r(4, 26, 40, 4.5, 2, "#b7793f") + _r(16, 24, 16, 2, 1, "#e5e7eb") + _r(7, 30.5, 3.5, 13, 1, "#8a5a2b") + _r(37.5, 30.5, 3.5, 13, 1, "#8a5a2b") + _r(25, 30.5, 11, 9, 1.5, "#a8703a") + _r(29, 34, 3, 1.6, .8, "#fde68a") + _r(10, 21.5, 4.5, 4.5, 1, "#f9fafb") + _l("M14.5 22.6 q2.5 0.8 0 2.8", "#f9fafb", 1),
  tools: _l("M16 18 V13 a2.5 2.5 0 0 1 2.5 -2.5 H29.5 A2.5 2.5 0 0 1 32 13 V18", "#4b5563", 3) + _r(4, 18, 40, 24, 3.5, "#dc2626") + _r(4, 18, 40, 9, 3.5, "#ef4444") + _r(4, 26, 40, 2, 0, "#991b1b") + _r(20, 24, 8, 7, 1.5, "#fde68a") + _r(20, 24, 8, 2, 1, "#fff", ' fill-opacity=".4"') + _r(6, 31, 36, 1.5, 0, "#991b1b", ' fill-opacity=".0"'),
  dumbbell: _r(13, 21, 22, 6, 3, "#9ca3af") + _r(5, 13, 7, 22, 3, "#374151") + _r(36, 13, 7, 22, 3, "#374151") + _r(10, 16, 5, 16, 2, "#4b5563") + _r(33, 16, 5, 16, 2, "#4b5563") + _r(2, 18, 4, 12, 2, "#ef4444") + _r(42, 18, 4, 12, 2, "#ef4444") + _r(15, 21, 18, 2, 1, "#fff", ' fill-opacity=".35"'),
  bike: _c(11, 32, 8.5, "none").replace('fill="none"', 'fill="#e5e7eb" fill-opacity=".25" stroke="#374151" stroke-width="3"') + _c(37, 32, 8.5, "none").replace('fill="none"', 'fill="#e5e7eb" fill-opacity=".25" stroke="#374151" stroke-width="3"') + _l("M11 32 L19 16 L31 16 L37 32 M19 16 L25 32 H11 M25 32 L31 16", "#ef4444", 3) + _r(14.5, 11.5, 9, 3.4, 1.7, "#1f2937") + _l("M31 16 L29 9 H35", "#374151", 3) + _c(11, 32, 2, "#9ca3af") + _c(37, 32, 2, "#9ca3af") + _c(25, 32, 2.4, "#374151"),
  paw: _e(9.5, 21, 4.2, 5.4, "#c2763a").replace('/>', ' transform="rotate(-25 9.5 21)"/>') + _e(18, 11.5, 4.4, 5.8, "#c2763a").replace('/>', ' transform="rotate(-8 18 11.5)"/>') + _e(30, 11.5, 4.4, 5.8, "#c2763a").replace('/>', ' transform="rotate(8 30 11.5)"/>') + _e(38.5, 21, 4.2, 5.4, "#c2763a").replace('/>', ' transform="rotate(25 38.5 21)"/>') + _p("M24 22 C16 22 10 30 10 36 C10 41 15 42 19 40.5 C22 39.5 26 39.5 29 40.5 C33 42 38 41 38 36 C38 30 32 22 24 22z", "#8a4b1f") + _p("M24 22 C16 22 10 30 10 36 C10 38 11 39.5 13 40.2 C11 33 16 25 24 22z", "#fff", ' fill-opacity=".15"'),
  radiator: _r(8, 8, 32, 5, 2.5, "#e5e7eb") + _r(6, 13, 36, 24, 3, "#f3f4f6") + [11, 17.5, 24, 30.5].map((x) => _r(x, 16, 5, 18, 2.5, "#d1d5db")).join("") + [11, 17.5, 24, 30.5].map((x) => _r(x + 3.6, 16, 1.4, 18, .7, "#fff")).join("") + _r(10, 37, 3.4, 6, 1, "#9ca3af") + _r(34.6, 37, 3.4, 6, 1, "#9ca3af") + _r(38, 4, 5, 6, 1.2, "#6b7280") + _c(40.5, 5, 3, "#ef4444"),
  door: _r(11, 4, 26, 38, 2, "#8a5a2b") + _r(13, 6, 22, 36, 1, "#b7793f") + _r(16, 9, 16, 13, 1.5, "#a06a30") + _r(16, 25, 16, 14, 1.5, "#a06a30") + _r(16.8, 9.8, 14.4, 11.4, 1, "#c58a45") + _r(16.8, 25.8, 14.4, 12.4, 1, "#c58a45") + _c(32, 25, 2, "#fde68a") + _r(8, 42, 32, 3, 1.5, "#9ca3af"),
  stairs: _p("M4 44 V36 H15 V28 H26 V20 H44 V44z", "#a8703a") + _r(4, 33, 11, 3.4, 1.2, "#e0b073") + _r(15, 25, 11, 3.4, 1.2, "#e0b073") + _r(26, 17, 18, 3.4, 1.2, "#e0b073") + _r(4, 40, 40, 1.2, 0, "#8a5a2b") + _l("M6 20 L44 6", "#6b7280", 2.4) + _r(7, 16, 2, 14, 1, "#6b7280") + _r(17, 12, 2, 12, 1, "#6b7280") + _r(27, 8, 2, 12, 1, "#6b7280"),
  roof: _r(33, 6, 6, 14, 1, "#7c4a2d") + _r(9, 22, 30, 21, 1.5, "#fef3c7") + _p("M3 25 L24 6 L45 25z", "#dc2626") + _p("M3 25 L24 6 L24 25z", "#fff", ' fill-opacity=".18"') + _r(20, 14, 8, 8, 1, "#bae6fd") + _l("M24 14 V22 M20 18 H28", "#fff", 1.4) + _r(19, 30, 10, 13, 1.5, "#8a5a2b") + _c(26.5, 37, 1, "#fde68a") + _r(11, 28, 6, 6, 1, "#bae6fd") + _r(31, 28, 6, 6, 1, "#bae6fd"),
  balcony: _c(37, 10, 5, "#fbbf24") + _c(37, 10, 7.5, "none").replace('fill="none"', 'fill="#fbbf24" fill-opacity=".25"') + _r(27, 18, 17, 5.5, 1.5, "#c2763a") + _c(31, 15.5, 3, "#f43f5e") + _c(37, 14.5, 3, "#fb7185") + _c(42, 15.8, 2.6, "#f43f5e") + _r(3, 24, 42, 3.4, 1.7, "#4b5563") + [6, 12.5, 19, 25.5, 32, 38.5].map((x) => _r(x, 27, 2.6, 13, 1, "#6b7280")).join("") + _r(2, 40, 44, 4, 1.5, "#9ca3af"),
  window: _r(6, 4, 36, 38, 2.5, "#f3f4f6") + [[9, 7], [25, 7], [9, 24], [25, 24]].map(([x, y]) => _r(x, y, 14, 15.5, 1.5, "#7dd3fc") + _p(`M${x} ${y} H${x + 8} L${x} ${y + 9}z`, "#fff", ' fill-opacity=".45"')).join("") + _r(4, 42, 40, 3.4, 1.5, "#d1d5db") + _r(21.5, 4, 5, 38, 0, "#e5e7eb"),
  sun: _l("M24 4 V9 M24 39 V44 M4 24 H9 M39 24 H44 M9.9 9.9 L13.4 13.4 M34.6 34.6 L38.1 38.1 M9.9 38.1 L13.4 34.6 M34.6 13.4 L38.1 9.9", "#f59e0b", 3.4) + _c(24, 24, 11.5, "#fbbf24") + _c(24, 24, 8, "#fde047") + _e(20.5, 20.5, 3.4, 2.2, "#fff").replace('/>', ' fill-opacity=".6" transform="rotate(-40 20.5 20.5)"/>'),
  tree: _e(24, 43, 15, 2.5, "#86efac").replace('/>', ' fill-opacity=".5"/>') + _r(21.5, 26, 5, 17, 1.5, "#8a5a2b") + _c(14.5, 23, 8.5, "#16a34a") + _c(33.5, 23, 8.5, "#16a34a") + _c(24, 15, 12, "#22c55e") + _c(20, 11, 5, "#4ade80").replace('/>', ' fill-opacity=".7"/>') + _c(29, 21, 1.6, "#ef4444") + _c(18, 20, 1.6, "#ef4444") + _c(25, 14, 1.6, "#ef4444"),
  car: _p("M4 31 L7.5 21 a5 5 0 0 1 4.6 -3.4 H35.9 a5 5 0 0 1 4.6 3.4 L44 31 V37 a2.5 2.5 0 0 1 -2.5 2.5 H6.5 A2.5 2.5 0 0 1 4 37z", "#3b82f6") + _p("M11 21 H22 V28 H8.5z", "#bfdbfe") + _p("M25 21 H35 L39.5 28 H25z", "#bfdbfe") + _p("M4 31 H44 V35 H4z", "#fff", ' fill-opacity=".15"') + _r(6, 29, 5, 3, 1.5, "#fde047") + _r(37, 29, 5, 3, 1.5, "#ef4444") + _c(13, 38, 5.5, "#1f2937") + _c(35, 38, 5.5, "#1f2937") + _c(13, 38, 2.2, "#9ca3af") + _c(35, 38, 2.2, "#9ca3af"),
  wave: _r(4, 8, 40, 32, 7, "#bae6fd") + _p("M4 20 C9 16 13 16 18 20 S27 24 32 20 S41 16 44 18 V33 a7 7 0 0 1 -7 7 H11 a7 7 0 0 1 -7 -7z", "#38bdf8") + _p("M4 28 C9 24 13 24 18 28 S27 32 32 28 S41 24 44 26 V33 a7 7 0 0 1 -7 7 H11 a7 7 0 0 1 -7 -7z", "#0ea5e9") + _l("M12 11 C12 6 17 6 17 11 M30 11 C30 6 35 6 35 11", "#9ca3af", 2.4).replace("M12 11 C12 6 17 6 17 11 M30 11 C30 6 35 6 35 11", "M9 8 V4 H13 M35 8 V4 H39"),
};
const ico = (k, s) => (COLOR_ICONS[k] ? ic2(k, s) : ic(k, s));
const rcStyle = (c) => `background:color-mix(in srgb,${c} 22%,var(--card));box-shadow:inset 0 0 0 2px color-mix(in srgb,${c} 70%,transparent)`;
const ic2 = (k, s = 36) => `<svg class="ic2" viewBox="0 0 48 48" width="${s}" height="${s}" aria-hidden="true">${COLOR_ICONS[k] || ""}</svg>`;
const ICON_COL = {
  sofa: ["#f59e0b", "#fcd34d"], tv: ["#60a5fa", "#a78bfa"], dining: ["#fb923c", "#fde047"], fireplace: ["#ef4444", "#fb923c"], lamp: ["#fbbf24", "#fde68a"], plant: ["#22c55e", "#a3e635"],
  gamepad: ["#a78bfa", "#f472b6"], music: ["#f472b6", "#c084fc"], book: ["#38bdf8", "#60a5fa"],
  pot: ["#f97316", "#fbbf24"], fridge: ["#38bdf8", "#7dd3fc"], wine: ["#e11d48", "#fb7185"], laundry: ["#2dd4bf", "#38bdf8"], crate: ["#d97706", "#fbbf24"],
  bed: ["#a78bfa", "#f472b6"], baby: ["#f59e0b", "#fb923c"], blocks: ["#f472b6", "#60a5fa"], wardrobe: ["#d97706", "#f59e0b"], hanger: ["#2dd4bf", "#a78bfa"], suitcase: ["#fb923c", "#f59e0b"],
  bath: ["#38bdf8", "#2dd4bf"], shower: ["#38bdf8", "#a78bfa"], toilet: ["#2dd4bf", "#60a5fa"], drop: ["#38bdf8", "#2dd4bf"],
  desk: ["#60a5fa", "#2dd4bf"], tools: ["#f59e0b", "#ef4444"], dumbbell: ["#ef4444", "#fb923c"], bike: ["#22c55e", "#2dd4bf"], paw: ["#fb923c", "#f472b6"], radiator: ["#ef4444", "#f59e0b"],
  door: ["#fb923c", "#fbbf24"], stairs: ["#94a3b8", "#60a5fa"], roof: ["#ef4444", "#fb923c"], balcony: ["#22c55e", "#2dd4bf"], window: ["#38bdf8", "#bae6fd"], sun: ["#f59e0b", "#fde047"],
  tree: ["#22c55e", "#a3e635"], car: ["#60a5fa", "#38bdf8"], wave: ["#38bdf8", "#2dd4bf"] };
/* Automatisch von frontend-src/build.py erzeugt: Namen der Nachladepakete (frontend/lazy) und der ausgelagerten Methoden. Nicht von Hand ändern. */
const SW_LAZY = {"methoden":"methoden.d2114393.js","tablet":"tablet.27661eea.js"};
const SW_LAZY_METHODEN = "disconnectedCallback,_kkSync,_visNow,_msnSpan,_resume,_n2Bereit,_n2Setze,_n2Route,_n2Suche,_n2WbNeu,_n2Befehl,_n2ZAct,_n2RuheSetze,_saveLayout,_toast,_mySet,_icon,_blockOrder,_days,_chart,_spark,_art,_fmtD,_collapsed,_setCollapsed,_view,_viewBar,_rv,_rt,_regDiag,_rtNote,_head,_row,_groupsHtml,_gActions,_vlvSrc,_vlvOf,_vlvRoom,_repDays,_hrOpen,_hrLoad,_hrBuild,_hrChart,_hrHover,_hrNetTiles,_hrBody,_hrAllBody,_repOpen,_repLoad,_repBuild,_repHover,_repVlv,_repChart,_repBody,_isoDay,_presSend,_presenceCard,_planBox,_ph,_sum,_wxAdj,_wxaNote,_learnFor,_learnBox,_airData,_airMsg,_airBox,_rate,_price,_feed,_htrRooms,_htrTotal,_soc,_soc1,_pvChip,_htrBox,_presetRows,_seg2,_stepScale,_stepBar,_htrChip,_pvBlock,_airLite,_airHistFor,_ago,_airLiteBox,_airLiteChip,_airChip,_heroCfg,_sunPhase,_season,_wxSlot,_heroSlot,_heroSvg,_heroPick,_heroLook,_wx,_saveGen,_pollGen,_backup,_restore,_genChange,_lookChange,_photoPick,_room,_msStat,_msSave,_msVal,_msMM,_msAgo,_msCard,_msSug,_msAddFromSug,_msOpen,_msGpPlanRooms,_msGpCur,_msGpRow,_msGpApply,_msModal,_msChange,_msAct,_lfDev,_lfCmd,_lfState,_lfSince,_lfRoomName,_lfEur,_lfBox,_lfMove,_lfBox1,_lfLocCard1,_lfDevChips,_lfHistModal,_lfDays,_lfStatModal,_lfTiles,_lfLocModal,_lfListOpen,_lfListModal,_lfSetOpen,_lfSetModal,_lfNfc,_lfNfcPoll,_lfChange,_lfSave,_lfAct,_gxLibRest,_gxRing,_gxPct,_gxRest,_lgMedal,_lgScene2,_lgRing,_lgPlaque,_lgRank,_mrSet,_mrNote,_mrOnBtn,_mrExtra,_mrMove,_mrLive,_mrCardHtml,_mrStep,_mrAct,_mrPanel,_mrBellHtml,_mrInfoHtml,_mrMobAct,_animLook,_rkTypeAuto,_rkType,_rkTypeName,_rkCol,_rkWin,_rkState,_rkPic,_rkRing,_rkClock,_rkLines,_rkBand,_rkBadges,_room2,_rkMini,_rkMenu,_rkTypePick,_rkLook,_rkDevs,_rkHtrTile,_rkLfTile,_rkDevSheet,_rkMiniById,_rkMsType,_rkMsAuto,_rkMsS,_msCard2,_rkBandMini,_rkPrChip,_rkAct,_hsName,_hsGo,_hsLook,_hsAct,_gpPlan,_gpAll,_gpMsS,_gpNorm,_gpGmap,_gpGmapSet,_gpMatch,_gpByRegister,_gpView,_gpBadges,_gpEmptyArt,_gpMapModal,_gpAct,_zlLoad,_zlEvents,_zlFuture,_zlHtml,_m3Ic,_m3Spark,_m3Cmp,_m3Tiles,_m3Ring,_m3Price,_m3Look,_m3Has,_m3Car,_m3CarDay,_m3Flow,_m3Det,_m3Prices,_m3CheapTip,_m3Tips,_m3Sc,_m3ScVals,_m3ScSvg,_m3ScSay,_m3Scene,_m3ScMini,_m3ScLook,_hsDk,_hsxLook,_hsxAct,_m3Band,_m3PriceAt,_m3Bars,_m3CalSeg,_m3CalLoad,_m3Cal,_m3Water,_m3PigLoad,_m3PigCalc,_m3Pig,_m3Dist,_m3Count,_m3SinceSel,_m3PigLook,_ehRooms,_ehRoomTemp,_ehOpen,_ehSteps,_ehCands,_ehModal,_ehChange,_ehAct,_ehSave,_ehStepList,_ehLoad,_ehOf,_ehName,_ehPaused,_ehListOpen,_ehGeraeteRow,_ehListModal,_ehPvRules,_ehDevSheet,_ehEditOpen,_ehMoveModal,_ehCall,_ehAct3,_ehPwSensors,_ehW,_ehMeasBox,_ehTestRun,_ehTick,_ehStopTick,_ehMeasure,_ehDelModal,_ehUndoToast,_ehTrashBlock,_ehRestModal,_ehRestore,_ehAct4,_frost,_ehModeText,_ehFrostDraft,_ehFrostData,_ehFrostRows,_ehConfirmModal,_ehFrostAct,_ehFrostRules,_htrLab,_htrKeep,_htrFrostMeta,_ehTarifCard,_tIn,_tInDone,_onChange,_onInput,_act,_isMkt,_storeName,_storeRepo,_storeTarget,_storeOpen,_nav,_optOpen,_optAct,_optBody,_uid,_openPlan,_bakHtml,_savePlan,_wzOpen,_wzFind,_wzName,_wzSel,_wzRate,_wzSet,_wzChange,_wzAct,_wzValid,_wzApply,_wzBody,_wzModal,_vcfg,_vBattery,_batCands,_batRow,_vInfo,_wInfo,_vlvCands,_vlvRow,_dgWindows,_devChip,_dgValves,_dgOpen,_dgLoad,_dgAgo,_dgRows,_dgBody,_dgModal,_dgAct,_dKey,_stEmb,_renderModal,_stPageFill,_renderModal0,_scroller,_dragStart,_retarget,_dragEnd,_mdBackup,_mdSave,_mdSend,_mdPoll,_mdSees,_mdActiveSet,_stDone,_fhOpenSet,_stIsOn,_stDead,_stChecks,_stRender,_stIco,_stHero,_hsPoll,_hsUsed,_hsVal,_hsRow,_hsEnCheck,_hsPage,_hsLink,_hsPrModal,_hsWxModal,_hsMigModal,_ort,_ortZone,_ortDist,_ortFmtD,_ortAgo,_ortTracker,_ortPersons,_ortChip,_ortPx,_ortLL,_ortMapInner,_ortZoomFor,_ortRender,_ortPerModal,_ortZoneModal,_ortBind,_ortAct,_ortChange,_stMdFlat,_stMdStart,_stMdMark,_stDrMod,_stDrOn,_stDrN,_stDrSet,_stBarHtml,_stBar,_stDrApply,_stDrSave,_stDrDrop,_stDrGuard,_stMode,_stModeFix,_stModeSet,_stModeSw,_stXpApply,_wbOn,_wbHa,_wbKeba,_wbNoCard,_wbName,_wbSave,_sto0,_stoCfg,_hsProfiles,_hsOf,_hsRoomNote,_stoCat,_stoTodo,_stoCard,_stoGrid,_stoFeat,_igRender,_stoModal,_stoSetModal,_stoAct,_wxOffAny,_igWxCatalog,_wxsAssign,_igSfCatalog,_tbLoad,_tb,_tbMini,_igTbModal,_igKebaModal,_igWbInfoModal,_igKbTest,_igGoeModal,_igWbRoles,_igWbhaModal,_igWbScan,_igWbPick,_igAct,_igChange,_wbxToday,_wbxParts,_wbSecS,_wbSecSave,_wbSec,_wbHints,_wbBar,_wbCheck,_wbxAct,_wbCsv,_wbDep,_wbdAct,_wbCalUI,_wbFcLoad,_wbPlan,_wbStT,_wbTabs,_wbStatLoad,_wbStS,_wbStat,_wbStAct,_rfCard,_rfAct,_evNum,_evVeh,_evLook,_evTitle,_evVehLine,_evThumb,_evData,_evScene,_wbVehModal,_evPage,_evSetModal,_wbCard,_wbLockBox,_wbAct,_wbDimBody,_wbOnModal,_wbLater,_wbChange,_evCarHD,_evNow,_evCarport,_evBanner,_evSay,_evBand,_evTiles,_evWhoRow,_evPlugRow,_evModes,_evToday,_evWhy,_evTabsNew,_evPageNew,_evPlanNew,_evNarrow,_evSt,_evRange,_evAgg,_evStatNew,_evStAct,_evAway,_wbPdfArt,_wbPdfEur,_wbPdfSum,_wbPdfRows,_wbPdfModal,_wbPdfAct,_evStartK,_sesFind,_sesGrab,_sesModal,_sesPrev,_sesAct,_asgModal,_asgAct,_evPriceChip,_evSurplus,_evSurFc,_evWall,_evWallOn,_evKmCards,_evKmTemp,_evKmYear,_evKmHistBox,_evKmD,_evKmHistParse,_evKmHistAct,_evKmOdo,_pdfBytes,_pdfW,_pdfFit,_wbPdfDoc,_goeCsv,_goeIso,_goeShares,_goeEstimate,_goeOn,_goeOpen,_goePick,_goeModal,_goeAct,_evSel,_bulkModal,_bulkAct,_wbAwD,_wbAwLoad,_wbAwSave,_wbAwEur,_wbAwaySec,_wbAwMerge,_wbAwayPage,_wbAwOdo,_wbAwayAct,_gsState,_gsReady,_gsLoad,_gsAct,_gsChange,_gsSetModal,_gsSetModal0,_gsDevList,_gsFix,_gsFixTxt,_gsTyp,_gsPer,_gsLabel,_gsAgg,_gsPrev,_gsSpark,_gsPage,_gsBatSet,_gsBatCard,_gsBatLoad,_gsHd,_gsMode,_gsRestInfo,_gsCard2,_gsChart,_gsTipBind,_gsTipShow,_gsRunsLoad,_gsHm,_gsDur,_gsWhen,_gsPhases,_gsCurve,_gsShareTiles,_gsDetPage,_gsPhone,_gsList,_gsDetAct,_gsWinData,_gsWin,_gsWinAll,_gsDayP,_gsMonthP,_gsWall,_gsYearRows,_gsVerb,_gsYearCard,_gsYearSvg,_gsYearShare,_gsStandby,_gsSzAct,_betaBox,_betaPage,_vorabBox,_spLoad,_spVisible,_sp,_spSave,_spAct,_spChange,_spModal,_spPage,_btLive,_sfxNames,_sfxLoad,_sfxVisible,_sfxSave,_sfxPatch,_sfxAct,_sfxChange,_sfxDo,_sfAgo,_sfxModalOld,_plLive,_wxsLoad,_wxsVisible,_wxsSave,_wxsPatch,_wxsAct,_wxsChange,_wxsDo,_wxPage,_wxsModal,_rbLive,_wpLive,_luLive,_labV,_labStr,_labSet,_labPill,_labEarlyDate,_labEarlyHidden,_labK,_labMods,_labTab,_labCard,_labField,_labStep,_labFields,_labTile,_lab_lx,_lab_ae,_wlNow,_lab_wl,_lab_vh,_lab_st,_labLoad,_labShown,_labSnap,_lab_dz,_lab_ld,_lab_lk,_lab0,_labCardEl,_labRender,_labTease,_labModal,_labOkModal,_labChange,_labSetModal,_labAct,_hzSave,_hzSince,_hzBatThr,_hzBatBtn,_hzBatRows,_hzTile,_hzZuhause,_hzFc,_hzAlarmTxt,_hzHinweise,_hzMuell,_hzBubDef,_hzAct,_hzScroll,_hzChange,_hzModal,_n2Direkt,_n2SchabloneAn,_n2Kopf,_n2Leer,_hzAmpOn,_hzZ,_hzHdFor,_hzLevel,_hzLookRows,_hzKs,_hzBadE,_hzNumE,_hzK,_hzHist,_hzSpark,_hzRing,_hzTile2,_hzLaterSet,_hzKey,_hzSrc,_hzLaterModal,_hzAct2,_hzHead,_hzFcDay,_hzWetterN,_hzEta,_hzPersonenN,_hzAlarmN,_hzHoldBind,_hzTmSleep,_hzAnim,_hzAnimCfg,_hzWrap,_hzTiles,_hzMods,_hzEmpty,_hzPreset,_hzQaOn,_hzQa,_hzQaName,_hzQaGroup,_hzQaRow,_hzQaRun,_hzQaDo,_hzQaOptions,_hzQaKey,_hzQaModal,_hzQaToggle,_hzTilesModal,_hzLook4,_hzAct4,_hzLpBind,_s2On,_s2Chip,_s2Kz,_s2KzRow,_s2Kopf,_hzHausfluss,_s2Energie,_s2Look,_s2Szene,_s2Modkopf,_s2Hero,_n2HKSetze,_n2Uhr,_n2HAct,_n2EnAn,_n2EnPage,_n2Verbunden,_n2EnTxt,_n2EnDaten,_n2GsAn,_n2GsPage,_n2GsDaten,_n2EfAn,_n2EfPage,_n2Blatt,_n2FhAn,_n2FhRaum,_n2FhPlan,_n2FhBericht,_n2FhEntf,_n2FhPage,_n2EvAn,_n2EvJa,_n2EvSatz,_n2EvReg,_n2EvPage,_n2WwAn,_n2WwPage,_n2WxAn,_n2WxPage,_n2DtAn,_n2DtPage,_n2SpAn,_n2SpPage,_n2GrAn,_n2GrPage,_n2GrBlatt,_n2BtAn,_n2BtPage,_n2AbAn,_n2AbPage,_n2SfAn,_n2SfPage,_n2SfBlatt,_n2WaAn,_n2WaPage,_n2KzAn,_n2KzCfg,_n2KzPage,_n2GaAn,_n2GaPage,_n2AdHuelle,_n2SonderAn,_n2SonderInfo,_n2SonderWrap,_usFlush,_usCard,_usAct,_n2HwAussen,_n2HwTemp,_n2HwGo,_n2HwZeile,_n2MsRows,_n2MsModal,_n2MsAct,_n2SvRolle,_n2SvPunkte,_n2SvStufe,_n2SvListe,_n2SvZeile,_n2EsHat,_n2EsBild,_n2EsModule,_n2EsLive,_n2WzLive,_n2EsTick,_n2WzPreise,_n2MwModal,_n2MwAct,_n2EdFuss,_n2MuAn,_n2MuPage,_n2LiAn,_n2LiPage,_n2PeModul,_n2PeBlatt,_n2PeFinde,_n2PeNeu,_n2PeZu,_n2PeWarum,_n2PeAnders,_n2PeVerlauf,_n2PeHole,_n2PeAct,_n2MkPage,_tmMe,_tmC,_tmWake,_tmWarnKey,_tmV,_tmItems,_mxPseudo,_tmBody,_tmStart,_tmRoom,_tmHeiz,_tmSleepHtml,_tmSleepHtml0,_tmRender,_tmSave,_tmAdminList,_tmLocked,_tmPinOpen,_tmKeyDone,_tmAfterPin,_tmStartNow,_tmAct,_tmChange,_tmScreens,_tmUrlStr,_tmModal,_tm2Land,_tm2Name,_tm2Rail,_tm2Nav,_tm2Lock,_tm2Status,_tm2Render,_tm2Cap,_tm2Page,_tm2Pager,_tm2Wide,_tm2Tile,_tm2Hint,_tm2Start,_tm2More,_tm2RestHints,_tm2Turn,_tm2Bind,_tm2Act,_tm2Col,_tm2TC,_tm2Viz,_tm2TileNk,_tm2Left,_tm2LeftTxt,_tm2SunCard,_tm2Uid,_tm2Art,_tm2Lvl,_tm2Disc,_tm2Bleed,_tm2SumImg,_tm2GsKey,_tm2GsCol,_tm2GsDisc,_tm2GsTall,_tm2SpSky,_tm2SpDisc,_tm2SpRoof,_tm2MuKey,_tm2MuDisc,_tm2MuTall,_tm2MuStreet,_tm2Tod,_tm2House,_tm2HdChips,_tm2EfNeuFit,_tm2Fit,_tm2TabList,_tm2Tab,_tm2Tabs,_tm2Ready,_tm2Mx,_tm2ModBody,_tm2ModStatus,_tm2Charts,_tm2Locked,_tm2Guard,_tm2Fh,_tm2Fuel,_tm2FhTop,_tm2RoomCap,_tm2Tgt,_tm2PM,_tm2Scale,_tm2RoomTile,_tmVlv,_tm2MsTile,_tm2FhRooms,_tm2Sums,_tm2FhStats,_tm2Dial,_tm2RoomModal,_tm2Ww,_tm2WwBtns,_tm2WwNow,_tm2WwTimes,_tm2WwHist,_tm2WwModal,_tm2None,_tm2EnRange,_tm2Kwh,_tm2Tile4,_tm2Ring,_tm2EnVals,_tm2EnUse,_tm2En,_tm2EnNow,_tm2EnBar,_tm2EnHist,_tm2EnChart,_tm2EnCost,_tm2EnModal,_tm2GsDevs,_tm2Gs,_tm2GsFuture,_tm2GsRem,_tm2GsWall,_tm2GsWin,_tm2GsForecast,_tm2GsStats,_tm2GsSide,_tm2GsChart,_tm2GsModal,_tm2EfNodes,_tm2Ef,_tm2EfNow,_tm2EfFit,_tm2EfStrom,_tm2RestKind,_tm2RestWall,_tm2RestEn,_efxKompakt,_tm2RestEf,_tm2FullOff,_tm2EvDisc,_tm2EvScn,_tm2EvLine,_tm2Ev,_tm2EvScene,_tm2EvDraw,_tm2EvWarn,_tm2EvSur,_tm2EvCharge,_tm2EvPlain,_tm2EvHours,_tm2EvPlanChart,_tm2EvPlan,_tm2EvSlots,_tm2EvStatChart,_tm2EvStat,_tm2EvModal,_tm2TfReady,_tm2Dt,_tm2DtDay,_tm2DtRange,_tm2DtPrices,_tm2DtChart,_tm2DtDevs,_tm2DtCheck,_tm2DtCkChart,_tm2SpReady,_tm2Sp,_tm2SpDay,_tm2SpWarn,_tm2SpBig,_tm2SpNow,_tm2SpChart,_tm2SpHit,_tm2SpDays,_tm2SpAcc,_tm2SpAccChart,_tm2SpSites,_tm2SpModal,_tm2Set,_tm2Hm,_tm2When,_tm2WaDisc,_tm2WxTileScn,_tm2WxTiles,_tm2WxReady,_tm2WxMapOn,_tm2WxSit,_tm2WxStatus,_tm2Wx,_tm2WxNow,_tm2WxSeries,_tm2Wx48,_tm2WxChart,_tm2WxMap,_tm2WxMapDraw,_tm2RestWxOn,_tm2RestWx,_tm2SfReady,_tm2SfPlanOn,_tm2SfStatus,_tm2Sf,_tm2SfCol,_tm2SfOv,_tm2SfCap,_tm2SfMel,_tm2SfPlan,_tm2MuReady,_tm2MuCss,_tm2MuSit,_tm2MuStatus,_tm2Mu,_tm2MuNow,_tm2MuCal,_tm2MuHome,_tmHome,_tmHm,_tmNight,_tmxPreview,_tmxState,_tmSetHtml,_tmxAct,_tm2LiOn,_tm2LiPlanOn,_tm2LiReady,_tm2LiWait,_tm2LiHex,_tm2LiRooms,_tm2LiStatus,_tm2LiScenes,_tm2Li,_tm2LiStrip,_tm2LiPic,_tm2LiRoomTile,_tm2LiRooms2,_tm2LiScn,_tm2LiMap,_tm2LiRoomModal,_tm6Act,_tm2S6Modal,_tm2WaReady,_tm2WaStatus,_tm2Wa,_tm2WaCol,_tm2WaRow,_tm2WaDates,_tm2WaAdd,_tm2WaMonths,_tm2WaYear,_tm2WaDone,_tm2WtAct,_tm2AbScn,_tm2AbDk,_tm2AbMk,_tm2AbOn,_tm2AbS,_tm2AbLoad,_tm2AbReady,_tm2AbAmt,_tm2AbEur,_tm2AbStatus,_tm2Ab,_tm2AbTodo,_tm2AbBar,_tm2AbSpark,_tm2AbSp,_tm2AbNum,_tm2AbCheck,_tm2AbRd,_tm2AbPay,_tm2AbChart,_tm2AbAct,_tm2AbExit,_tm2CsOn,_tm2CsStatus,_tm2CsBadge,_tm2Cs,_tm2CsTiles,_tm2CsNow,_tm2CsScr,_tm2CsPre,_tm2CsImg,_tm2CsPlan,_mkLoad,_tm2MkTiles,_tm7Act,_tm2Gr,_spnEarly,_spnDate,_spnEarlyClock,_spnCard,_spnLine,_spnRow,_spnAct,_spnCopy,_clip,_clipModal,_spnRedeem,_spnPref,_spnAdminLoad,_spnAdm,_spnModal,_spnDlg,_spnAdmModal,_ghS,_ghOpen,_ghWatch,_ghCall,_ghAct,_ghTierTxt,_ghAgo,_ghValid,_ghModal,_ghAdm,_supOpen,_supTk,_supRefresh,_supDay,_supWhen,_supCat,_supStat,_supTickets,_supThread,_supImgTag,_supWS0,_fileInp,_supPick,_supErr,_supModal,_supSteps,_supAns,_supNeedText,_supBind,_supSend,_supAct,_supKeep,_tkInfoCard,_supCard,_kontaktMail,_stsS,_stsTry,_stsWhen,_stsRow,_stsModal,_stsAct,_errDev,_errSend,_errJs,_errRow,_errModal,_errTry,_errAct,_feCheck,_feAuto,_feShow,_umfFind,_umfTry,_umfDay,_umfCount,_umfMin,_umfRow,_umfOpen,_umfList,_umfDone,_umfAnswers,_umfReady,_umfSendBox,_umfErr,_umfWrap,_umfModal,_umfImgs,_umfQHtml,_umfBars,_umfMine,_umfResHtml,_umfListHtml,_umfKeep,_umfInput,_umfSubmit,_umfAct,_lgBLoad,_lgNums,_lgNew,_lgRender,_lgScene,_lgIn,_lgOut,_lgAct,_lgModal,_lgPosterSvg,_lgPosterPng,_lgPosterPrint,_mqLoad,_mqZ,_mqOn,_mqG,_mqGc,_mqEur,_mqTr,_mqNames,_mqRows,_mqCards,_mqWkCard,_mqHkCard,_mqAct,_mqChange,_mqSaveTb,_mqSave,_mqModal,_mqTbDef,_mqTbOn,_mqTbC,_mqNight,_mqAlarm,_mqState,_mqTbTick,_mqBright,_mqBeep,_mqAlarmHtml,_mqTiles,_mqRest,_mqStrip,_mqTbAct,_lgPg,_lgMxOpenN,_lgTabs,_lgPages,_lgRegLoad,_lgRegRows,_lgRegSet,_lgKonto,_mxTileOn,_mxDockOn,_mxSum,_mxTileHtml,_mxTabSet,_mxTabOn,_mxTabHtml,_mxIns,_lgMxTabCard,_lg2Act,_lgRingCard,_lgRelFor,_lgWirkung,_lgZeit,_lgBildPng,_lgBildSave,_lgBilderLoad,_lgKarteSvg,_lgBilderPage,_lgBildData,_lg3Act,_lgErfLoad,_lgErfBesuch,_lgErfTier,_lgErfPlq,_lgErfNext,_lgErfRow,_lgErfPage,_lgErfModal,_lgErfAct,_lgVitrineCard,_lgErfKonto,_lgRgLoad,_lgRgCard,_lgRgProofNote,_lgRgModal,_lgRgAct,_lgCount,_lgGeraet,_lgGeheimAn,_lgGeheimCard,_lgMond,_lgRaetselMsg,_lgRa,_lgEgg,_lgTap,_lgEggInit,_lgNwDur,_lgNwBoxes,_lgNwGraph,_lgNwR1,_lgR2Teile,_lgNwKette,_lgRaetselBereich,_lgSiegel,_lgKetten,_lgKeysModal,_lgEggModal,_lg5Act,_fundItem,_lgWishLoad,_lgWishMsg,_lgMitreden,_lgWishDone,_lgWishForgetCard,_lg6Act,_lgTeaser,_lgVergleich,_lgPgDot,_lgKontoCard,_lgSide,_lgHead,_lgExtraList,_lgXTile,_lgExtrasP,_lgNeuKurz,_lgStartP,_lgErfDesk,_lgMitrDesk,_lgKontoKarten,_lgLookPrev,_lgLookKarten,_lgNeuDesk,_lgSupDesk,_lgMaxMuster,_lgMaxDesk,_lg8Act,_tm2LgXD,_tm2LgXC,_tm2LgOn,_tm2LgGx,_tm2LgPg,_tm2LgRang,_tm2LgStart,_tm2LgChips,_tm2LgHtml,_tgxLoad,_tgxIs,_tgxRefresh,_tgxPoll,_tgxPut,_tgxCall,_tgxWhen,_tgxPerson,_tgxDesc,_tgxIcon,_tgxName,_tgxDets,_tgxNeed,_tgxCfgNow,_tgxBlank,_tgxAct,_tgxChange,_tgxModal,_tgxReady,_efxLoad,_efxLiveSub,_efxLive,_efxPut,_efTab,_efSize,_efxSp,_efxCfg,_efxCfgRaw,_efxClone,_efxBlank,_efxToW,_efxPid,_efxNodeW,_efxCalc,_efxFmtW,_efxFmt,_efxImgN,_efxPctId,_efxState,_efxNoData,_efxDot,_efxKind,_efxMix,_efxRingHtml,_efxMixTxt,_efxNight,_efxImg,_efxHaDev,_efxHaModal,_efxSide,_efxNodeHtml,_efxPreis,_efxModeRaw,_efxMode,_efxAuto,_efxBilanzHtml,_efPage,_efxFit,_efxLines,_efxCanvas,_efxFrame,_efxDragBind,_efxSlotAt,_efxSlot,_efxMove,_efxIds,_efxStIds,_efxModal,_efxEditModal,_efxHubInfo,_efxAct,_efxChange,_efxLook,_efMob,_efLight,_efxItems,_efxSub,_efxVal,_efxBar,_efxRingSvg,_efxS2Kopf,_efxCol,_efxColLines,_efxRaster,_efxFacts,_efxWallSide,_efxSleep,_efP,_efPer,_efPLbl,_efLkLoad,_efLkFor,_efxEid,_efxPowIds,_efxStatLoad,_efxStatCalc,_ebIso,_ebQ,_ebSum,_ebFrom,_efxEbMerge,_efxResTxt,_efxConsList,_efxEvCard,_efStrom,_efStrBusy,_efStrMin,_efStrMeasure,_efStrom0,_efxSrcCard,_efxToday,_efxSankey,_efxDetModal,_efxTpl,_efxTplHtml,_efxGrpModal,_efxHausPlan,_efxHausHtml,_efxHausApply,_efxCheck,_efxCheckHtml,_efxCost,_efxShare,_efxNeu,_efxNeuWallFit,_efxNeuFit,_efxNeuFit0,_efxNeuDrag,_efxNeuLines,_efxVorData,_efxVoraus,_efxTipp,_efxWoher,_efxZeit,_efxEvTxt,_efxEvHours,_efxNeuReadout,_efxNeuMark,_efxNeuPlay,_efxNeuZeitBind,_efxNeuDay,_modLogo,_modRing,_modHero,_modHeroFor,_sbOn,_sbAnim,_sbPh,_sbX,_sbXc,_sbXl,_sbXroof,_sbArt,_sbLook,_sbAct,_sbWw,_sbWa,_sbLuData,_sbLuScene,_sbRbData,_sbRbScene,_sbWpData,_sbWpScene,_sbGaData,_sbGaScene,_sbPlData,_sbPlScene,_sbBtData,_sbBtScene,_sfTab,_sfMon,_sfDur,_sfDate,_sfDetMap,_sfPl,_sfFl,_sfLogo,_sfPageOld,_sfCardOld,_sfOvParts,_sfOvOld,_sfPlanInner,_sfLampIds,_sfLampName,_sfLampFree,_sfLampProps,_sfFloorBar,_sfPlan,_sfDetFacts,_sfWartParts,_sfWartOld,_sfxProto,_sfDeliver,_sfxPrint,_sfxHtml,_sfSetOld,_sfxNewOld,_sfxNewChange,_s3Load,_s3Month,_s3Stats,_s3RepLoad,_s3Png,_s3Save,_s3Share,_s3Act,_s3Scene,_s3CoachCard,_s3ReportCard,_s3Cells,_s3RepSvg,_s3RepModal,_sfNew,_sfHd,_sfSt,_sfScene,_sfBanner,_sfBetaLine,_sfPage,_sfCard,_sfKts,_sfTimeline,_sfLogName,_sfLogCard,_sfOv,_sfNext,_sfGraph,_sfxModal,_sfDetModal,_sfDetFactsPlain,_sfBand,_sfPrognose,_sfWart,_sfWKts,_sfSet,_sfxNew,_sfDays,_sfFmtS,_sfSecTxt,_sfAskCards,_sfPauseCard,_sfFaCard,_sfStufenCard,_sfEscapeFor,_sfEscDown,_sfEscDownTxt,_sfEscHint,_sfAlarmModal,_sfxPdf,_sfxAlarmAct,_sfScale,_sfRangeM,_sfMkState,_sfGrid,_sfExitsOf,_sfEscRoute,_sfEscLine,_sfEscSvg,_sfHalos,_sfCoverage,_sfEscCheck,_sfSnapOpen,_sfSer,_sfSnap,_sfSnapTrim,_sfRestore,_sfRoomNames,_sfxP2,_sfxP2Change,_sfGo,_sfSel,_sfPickTitle,_sfPickPage,_sfView,_sfRow,_sfMel,_sfDetPage,_sfSetNew,_sfxM,_sfRP,_sfRLab,_sfRPath,_sfInRoom,_sfRCen,_sfRSync,_sfRShape,_sfRRot,_sfRResize,_sfRHandles,_sfxR,_sfRPanel,_sfSrcCard,_sfSelfRow,_sfSelfCard,_sfxB11,_ebkHtml,_ebkSave,_ebkChange,_ebkAct,_mpCfg,_mpSave,_mpEdit,_mpPill,_mpWrap,_mpDevs,_mpDevWrap,_mpAct,_grRaw,_grDirty,_grRooms,_grArea,_grAreaName,_grFloors,_grHouse,_grBigOn,_grPage,_grNav,_grT,_grModName,_grSid,_grLockCall,_grLockMine,_grLockTick,_grLockErr,_grEdit,_grEdit2,_grEditHead,_grSavePlan,_grEditDone,_grLayersView,_grSt,_grStTxt,_grHLoad,_grExportJson,_grIoView,_grImpRead,_grImpPlan,_grImpModal,_grChange,_grRoomStats,_grRoomsView,_grSetView,_grModal,_grAct,_grAct0,_grStyle,_grDimsOn,_grTheme,_grKind,_grLabels,_grPoly,_grAreaM2,_grCen,_grDraw,_grStrip,_grStripEl,_grLive,_grRoomT,_grTcol,_grScene,_grHeroNew,_grLayerBar,_grRoomTiles,_grRoomUse,_grStartK,_grLookCss,_grFmKey,_grFmPats,_grFloorTargets,_grFloorBox,_grFloorAct,_grChgTxt,_grMass,_grMassRow,_grFloorKBox,_grHeightBox,_grMassAct,_grEntArea,_grUnder,_grEditSvg,_grChipBox,_grNow,_grEditView,_grNiceName,_grRoomModal,_grB6Act,_grGridCm,_grStep,_grHw,_grM,_grSegs,_grOnSeg,_grOpenInfo,_grOpenSvg,_grWinRo,_grWinH,_grOpenProps,_grPill,_grEdOver,_grAttached,_grCheck,_grChkModal,_grChkChip,_grCalModal,_grB7Box,_grB7Act,_grB7Change,_grDevList,_grPlanRoomOf,_grDevPos,_grDevSvg,_grAwnSvg,_grStairSvg,_grStairProps,_grDevProps,_grAwnProps,_grDevRow,_grDevFree,_grDevPlace,_grB7bAct,_grZ,_grVB,_grZoomBar,_grLiCap,_grZoomTo,_grFocus,_grExOpt,_grExModal,_grExSvg,_grRaster,_grExport,_grB8Act,_grCardYaml,_grCardInfo,_grTK,_grTk,_grTechState,_grRadDim,_grRoomSide,_grRadSvg,_grRadChip,_grRadObs,_grTechSvg,_grTechCat,_grTechProps,_grB9Act,_grB9Change,_grNoArea,_grMakeAreas,_grAreaBox,_grEntBox,_grB9Act2,_grMKb,_grMk,_grMobSvg,_grMobLayer,_grHouseOnLot,_grSunPos,_grSun,_grDir,_grSunSvg,_grSunBar,_grSelItem,_grPkCtx,_grPkUsed,_grPick,_grMobProps,_grB10Box,_grB10Act,_grB10Change,_grEdVB,_grKDc,_grKCand,_grKVal,_grKState,_grKCol,_grKChip,_grKRooms,_grKUsed,_grKSug,_grKProps,_grKMigList,_grKMigBar,_grKAuto,_grKAct,_grKAutoBox,_grKatLs,_grKatSv,_grRecAdd,_grMobCat,_grKatCss,_grPaged,_grPerPage,_grKatBox,_grKatSel,_grKatBtns,_grKatAct,_grNeoCss,_grFc,_grMats,_grMatSvg,_grTint,_grNeoRot0,_grWallGap,_grDock,_grEtagePages,_grGuides,_grGuideDraw,_grInRoom,_grRegister,_grRegister0,_grWinDeg,_grOpenWins,_grBedarf,_grRoom,_grRoomOf,_grFindName,_grFindHits,_grFindRes,_grFindBox,_grFindGo,_grTplList,_grTplApply,_grTplBox,_grNotfallHtml,_grNotfallPrint,_grNbList,_grNbBox,_grNbAdd,_grMax,_grHasAd,_grAdd,_grBelBtn,_grBelLoad,_grZrBtn,_grZrSt,_grZrLoad,_grZrTime,_grZrNowIdx,_grZrBar,_grPakL,_grPakBox,_grPakPlace,_grWlBtn,_grWlRoomPts,_grWlCross,_grWlRate,_grLnK,_grLnBtn,_grLnSt,_grLnLen,_grLnBox,_grLnAct,_grLnTap,_grWvPos,_grWvTap,_grWvSegs,_grWvDist,_grWvPick,_grWvSvg,_grSchBtn,_grSchSvg,_grSchRow,_grSchBb,_grGdBtn,_grGdDevs,_grGdBox,_grGdAct,_grRobots,_grSlBtn,_grSlSvg,_grStGhost,_grFloorXBox,_grFloorXAct,_grPkgs,_grMK,_grPkGone,_grPkSvg,_grPkgBox,_grPkgAct,_grVars,_grVarRow,_grNeoRot,_grExtraAct,_grPakSugBox,_grMoebel,_grMoebelOpen,_grCiSt,_grCiShapes,_grCiChange,_grCiBox,_grCiAdd,_grVbBtn,_grCompass,_grAir,_grAirCol,_grVbProps,_grVbAct,_grVbChange,_gaLoad,_gaEls,_gaPl,_gaPrefGet,_gaPrefSet,_gaGridChoice,_gaOn,_gaZ,_gaStep,_gaDrawStep,_gaQ,_gaRad,_gaVb,_gaOpts,_gaClamp,_gaState,_gaPush,_gaSnap,_gaSet,_gaRedraw,_gaGround,_gaBox,_gaTargets,_gaGuides,_gaSnapEl,_gaSnapPt,_gaDistSeg,_gaDistPoly,_gaMsg,_gaMessInfo,_gaPtr,_gaHandle,_gaEdgeLen,_gaZoom,_gaWheel,_gaMulti,_gaTpl,_gaPlRot,_gaAlign,_gaSimV,_gaViewOpts,_gaSimAct,_gaSimCard,_gaPipeSnap,_gaPipeCur,_gaPipeDown,_gaPipeFinish,_gaPipeAct,_gaPipePanel,_gaKreuzHinweis,_gaKreuzCard,_gaPlanCard,_gaPlanAct,_gaPlanLoad,_gaStueckCard,_gaIco,_gaIb,_gaTabsBar,_gaKacheln,_gaAccSec,_gaPage,_gaPlStep,_gaAct,_blFreeAt,_blNow,_blStable,_blWhen,_blRender,_mxLoad,_mxRelLoad,_mxD,_mxWeek,_mxWa,_mxSimCard,_mxAp,_mxHp,_mxBeta,_mxSection,_mxSimLoad,_mxSim,_mxSimModal,_mxSetModal,_mxModal,_mxWaSet,_mxApAct,_mxAct,_mvStg,_mvNew,_mvTrack,_mvTab,_mvAll,_relDate,_mvModal,_updBox,_mvAddons,_mvModModal,_mvAct,_waTab,_waSel,_waShot,_waPage,_waAct,_wtLoad,_wt,_wtDay,_wtEvery,_wtWhen,_wtPct,_wtPage,_wtDevAge,_wtDevKind,_wtDevIc,_wtDevInfo,_wtDevs,_wtGar,_lab_ga,_wtGarAct,_wtTpl,_wtEditor,_wtIn,_wtCall,_wtAct,_luTab,_luSel,_luShot,_luPage,_luAct,_rbTab,_rbSel,_rbShot,_rbPage,_rbAct,_spActH,_spCalc,_spSrcInfo,_spF,_spBanner,_spBow,_spTile,_spTiles,_spOk,_spFor,_spDevs,_spChart,_spHist,_spDay1,_spLow,_spPage2,_wpTab,_wpSel,_wpShot,_wpPage,_wpAct,_spSites,_spMini,_spStart,_spWall,_spEPrefs,_spSuggest,_spSensors,_spCheck,_spCheckHtml,_spSensHtml,_spSvcs,_spSiteSel,_spDupBox,_spOwnCfg,_spOwnDirs,_spOwnAct,_spOwnChange,_spOwn,_plTab,_plSel,_plShot,_plPage,_plAct,_tfHm,_tfDayKey,_tfIsTomorrow,_tfWhen,_tfLv,_tfCol,_tfName,_tfCt,_tfAvgs,_tfHourly,_tfSun,_tfBand,_tfBest,_tfBanner,_tfTiles,_tfDays,_tfSlots,_tfSrcCard,_dtPage,_tfStartK,_tfDur,_tfDevCard,_tfAlarmCard,_tfModalW,_tfSave,_tfPatch,_tfAct,_tfCkLoad,_tfCheckCard,_tfCmpSet,_tfWeek,_tfDataCheck,_tfModal,_btTab,_btSel,_btShot,_btPage,_btAct,_wxLvCol,_wxLvName,_wxScSvg,_wxScState,_wxBanner,_wxArc,_wxMondLoad,_wxMoonSvg,_wxMondCard,_wxTiles,_wxTimeline,_wxFlow,_wxBar,_wxVor,_wxLog,_wxDay,_wxAlarmKey,_wxAlarmModal,_wxAlarmTick,_wxsVorSet,_wxsTabSet,_wxMerc,_wxMapUrl,_wxMap,_wxReview,_wxsMapSet,_cat,_catBy,_catLabel,_stNorm,_stFind,_stVal,_stResults,_stSearchBox,_stResHtml,_stInput,_stGo,_stHelpModal,_stHelpBtn,_stLogLoad,_stLogOpen,_stFmt,_stWhen,_stLogRows,_stLogModal,_stUndo,_stSaved,_stRules,_mwLoad,_mwMod,_mwModName,_mwSugName,_mwSug,_mwVal,_mwChips,_mwIcon,_mwPage,_mwDetModal,_mwGo,_mwFind,_mwChecks,_mdsProblems,_mdsStage,_mdsRow,_mdsPage,_mdsUndo,_pkSt,_pkInput,_pkArea,_pkCtx,_pkScore,_pkRow,_pkFinder,_pkAct,_mwOpts,_mwCan,_mwMulti,_mwPickModal,_mwAssign,_liOn,_adApi,_adImport,_adDef,_adPage,_adTile,_adModal,_adSetPage,_adxAct,_adCatAdd,_adxInput,_adxChange,_gasCfg,_gasOn,_gasM20,_gasM20Html,_gasUnit,_gasBy,_gasByS,_gasByLbl,_gasY,_gasPl,_gasAt,_gasAbs,_gasKwh,_gasSumK,_gasGrund,_gasCost,_gasPer,_gasSave,_gasSensors,_gasQ,_gasKey,_gasLoad,_gasBill,_gasCard,_gasSetHtml,_gasAct,_gasChange,_saiLights,_saiRoomIcon,_saiStatus,_saiRow,_saiLink,_saiModal,_saiLook,_saiSave,_saiSim,_saiAct,_advCfg,_advTier,_advEff,_advToday,_advTk,_advSrc,_advFill,_saiSnow,_advBanner,_advCard,_advGrid,_advModal,_advDoorExtra,_advStars,_advDorf,_advLightCols,_advKey,_advOpenDoor,_advSave,_advLook,_advInput,_advAct,_mdAct,_mdChange,_mdModal,_wwV,_wwIsOn,_wwDay,_wwTemps,_wwNowSched,_wwShowers,_wwWant,_wwStatus,_wwProblems,_wwLegDays,_wwLoad,_wwSeries,_wwMinutesOn,_wwSchedAt,_wwAt,_wwChart,_wwHover,_wwTank,_wwBar,_wwList,_wwPage,_wwNum,_wwNumT,_wwSet,_wwChange,_wwAct,_wwSchModal,_wwSetModal,_enSave,_enConfigured,_enOut,_enPvNames,_enBatIds,_enBat1W,_enBatAt,_enPct,_enSocOf,_enSocAll,_enPer,_enLabel,_enCmpLbl,_enStatQ,_enLoad,_enSer,_enSamples,_enTot,_enSum,_enPrevSum,_enKind,_enSrc,_enNote,_enBk,_enFlow,_enChart,_enFc,_enTipBind,_enTipShow,_enPage,_enAct,_enChange,_enCheck,_enBatSet,_enSetModal".split(",");
const CSS_KERN = ":host { display: block; min-height: 100%; background: var(--primary-background-color,#0f1419); color: var(--primary-text-color,#e6edf3); font-family: var(--paper-font-body1_-_font-family,Roboto,\"Segoe UI\",system-ui,sans-serif); --card: var(--card-background-color,#1a2129); --mut: var(--secondary-text-color,#9aa7b4); --line: var(--divider-color,#2a3440); --green: #34d399; --amber: #f59e0b; --slate: #7dd3fc; --gray: #94a3b8; --teal: #2dd4bf; --on-acc: #042f2e; }\n* { box-sizing: border-box; }\nbutton { font: inherit; color: inherit; }\n.bar { display: flex; align-items: center; gap: 10px; padding: 10px 14px; position: sticky; top: env(safe-area-inset-top,0px); z-index: 8; background: var(--app-header-background-color,var(--card)); color: var(--app-header-text-color,var(--primary-text-color)); border-bottom: 1px solid var(--line); }\n.bar::before { content: \"\"; position: absolute; left: 0px; right: 0px; bottom: 100%; height: env(safe-area-inset-top,0px); background: var(--primary-background-color,#0f1419); pointer-events: none; }\n:host(.spg-meer) .bar.nar, :host(.spg-abend) .bar.nar, :host(.spg-polar) .bar.nar, :host(.spg-glut) .bar.nar { background-color: var(--app-header-background-color,var(--card)); }\n.brand { display: flex; align-items: center; gap: 10px; flex: 1 1 0%; min-width: 0px; }\n.blogo { width: 40px; height: 40px; border-radius: 22%; object-fit: cover; flex: 0 0 auto; box-shadow: rgba(0, 0, 0, 0.35) 0px 3px 12px, rgba(94, 234, 212, 0.35) 0px 0px 0px 1px; }\n.bar:not(.nar) .blogo { width: 52px; height: 52px; }\n.brand .pn { display: block; font-style: normal; font-size: 0.66rem; font-weight: 800; letter-spacing: 0.11em; text-transform: uppercase; color: var(--teal,#2dd4bf); line-height: 1.1; margin-bottom: 2px; }\n.brand > div { min-width: 0px; }\n.brand b { display: block; font-size: 1.12rem; font-weight: 700; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.brand div span em { font-style: normal; }\n.brand .ver:not(:first-child)::before { content: \" · \"; }\n.brand div span { display: block; font-size: 0.72rem; color: var(--mut); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.bar:not(.nar) { position: static; background: none; border: 0px; max-width: 1180px; margin: 0px auto; padding: 18px 14px 0px; gap: 14px; }\n.bar:not(.nar) .brand { gap: 14px; }\n.bar:not(.nar) .brand b { font-size: 1.3rem; }\n.bar:not(.nar) .brand div span { font-size: 0.82rem; margin-top: 2px; }\n.pillbtn { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line); background: transparent; border-radius: 999px; padding: 7px 12px; font-size: 0.82rem; font-weight: 600; cursor: pointer; }\n.wrap { max-width: 1180px; margin: 0px auto; padding: 16px 14px calc(28px + env(safe-area-inset-bottom,0px)); display: grid; gap: 14px; }\n.wrap { grid-template-columns: minmax(0px, 1fr); }\n.wrap > * { min-width: 0px; max-width: 100%; }\n.card { background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 16px; }\n.card h2 { font-size: 0.95rem; margin: 0px 0px 12px; font-weight: 600; display: flex; align-items: center; gap: 8px; }\n.card h2 .ic { color: var(--teal); }\n.chip { display: inline-flex; align-items: center; gap: 6px; background: rgba(255, 255, 255, 0.14); backdrop-filter: blur(4px); border-radius: 999px; padding: 6px 11px; font-size: 0.8rem; font-weight: 500; }\n.lnk { background: none; border: 0px; color: var(--teal); font-weight: 600; font-size: 0.86rem; cursor: pointer; padding: 6px 2px; display: inline-flex; gap: 6px; align-items: center; text-align: left; }\n@media (max-width: 520px){.pillbtn .bl { display: none; }}\n@media (max-width: 520px){.pillbtn { padding: 8px; }}\n@media (max-width: 520px){.brand .tag { display: none; }}\n@media (max-width: 520px){.brand b { font-size: 0.94rem; }}\n@media (max-width: 520px){.brand { gap: 8px; }}\n@media (max-width: 520px){.brand .ver::before { content: \"\" !important; }}\n.chip { background: rgba(3, 12, 22, 0.34); border: 1px solid rgba(255, 255, 255, 0.14); backdrop-filter: blur(6px); font-weight: 600; }\n@keyframes sfp { \n  50% { box-shadow: rgba(239, 68, 68, 0.25) 0px 0px 0px 6px; }\n}\n.sdot { position: absolute; top: -5px; right: -5px; min-width: 19px; height: 19px; border-radius: 10px; background: rgb(245, 158, 11); color: rgb(26, 18, 0); font-size: 0.7rem; font-weight: 700; line-height: 19px; font-style: normal; text-align: center; padding: 0px 5px; }\n@keyframes wxFlash { \n  0%, 84%, 100% { opacity: 1; }\n  86% { opacity: 0.15; }\n  88% { opacity: 1; }\n  90% { opacity: 0.3; }\n}\n@keyframes wxWind { \n  0%, 100% { transform: translateX(-6px); opacity: 0.35; }\n  50% { transform: translateX(8px); opacity: 0.85; }\n}\n@keyframes wxSway { \n  0%, 100% { rotate: 0deg; }\n  50% { rotate: -4deg; }\n}\n@keyframes wxPulse { \n  50% { box-shadow: 0 0 0 6px color-mix(in srgb,var(--tc) 8%,transparent); }\n}\n@keyframes wxPulse2 { \n  0% { transform: scale(0.6); opacity: 1; }\n  100% { transform: scale(1.4); opacity: 0; }\n}\n.wxlog > div:not(:last-child) span::after { content: \"\"; position: absolute; left: 3.5px; top: 1.4em; bottom: -1.1em; width: 1px; background: var(--line); }\n@keyframes evpulse { \n  50% { opacity: 0.45; }\n}\n@keyframes evflow { \n  100% { stroke-dashoffset: -36; }\n}\n@keyframes flowdash { \n  100% { stroke-dashoffset: -16; }\n}\n@keyframes tgxp { \n  50% { box-shadow: 0 0 0 12px color-mix(in srgb,var(--teal) 0%,transparent); transform: scale(1.06); }\n}\n@keyframes hzkd { \n  100% { stroke-dashoffset: -11; }\n}\n@keyframes efglp { \n  100% { opacity: 0.36; }\n}\n@keyframes efbr { \n  100% { stroke-dashoffset: -16; }\n}\n@keyframes efshake { \n  0%, 100% { transform: translate(0px, 0px); }\n  20% { transform: translate(-0.6px, 0.3px) rotate(-0.6deg); }\n  40% { transform: translate(0.6px, -0.3px) rotate(0.6deg); }\n  60% { transform: translate(-0.4px, 0.2px); }\n  80% { transform: translate(0.4px, -0.2px); }\n}\n@keyframes eflamp { \n  0% { filter: drop-shadow(rgb(253, 224, 71) 0px 0px 2px); }\n  100% { filter: drop-shadow(rgb(253, 224, 71) 0px 0px 10px) brightness(1.12); }\n}\n@keyframes efsun { \n  100% { filter: drop-shadow(rgba(250, 204, 21, 0.7) 0px 0px 7px) brightness(1.08); }\n}\n@keyframes efheat { \n  100% { filter: drop-shadow(rgba(249, 115, 22, 0.65) 0px 0px 8px); }\n}\n@keyframes efchg { \n  100% { filter: drop-shadow(0 0 7px var(--c)); }\n}\n@keyframes eftw { \n  0% { opacity: 0.15; }\n  100% { opacity: 1; }\n}\n.hzrt { margin-left: auto; font-size: 0.78rem; font-weight: 500; color: var(--mut); max-width: 50%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n@keyframes hzf { \n  0%, 100% { box-shadow: none; }\n  30% { box-shadow: 0 0 0 3px var(--teal); }\n}\n@media (max-width: 520px){.hzrt { max-width: 42%; }}\n:host { --z-ok: #2dd4bf; --z-info: #60a5fa; --z-act: #fb923c; --z-hint: #f59e0b; --z-warn: #f87171; --z-night: #a78bfa; --z-off: #94a3b8; }\n:host([style*=\"color-scheme: light\"]), :host([hell]) { --z-ok: #0f766e; --z-info: #2563eb; --z-act: #c2410c; --z-hint: #b45309; --z-warn: #dc2626; --z-night: #7c3aed; --z-off: #64748b; }\n@keyframes hzpl { \n  50% { box-shadow: 0 0 0 9px color-mix(in srgb,var(--zc) 10%,transparent),0 6px 16px -6px var(--zc); }\n}\n:host([style*=\"color-scheme: light\"]) .hzal { background: rgb(31, 41, 55); }\n@keyframes hzdp { \n  50% { box-shadow: 0 0 0 6px color-mix(in srgb,var(--zc) 8%,transparent); }\n}\n:host([style*=\"color-scheme: light\"]) .hzt.n { background: rgb(255, 255, 255); box-shadow: rgba(0, 0, 0, 0.05) 0px 1px 2px; }\n:host([style*=\"color-scheme: light\"]) .hzbr { background: rgb(255, 255, 255); box-shadow: rgba(0, 0, 0, 0.08) 0px 1px 3px; }\n:host([style*=\"color-scheme: light\"]) .hzk { background: rgb(255, 255, 255); box-shadow: rgba(0, 0, 0, 0.05) 0px 1px 2px; }\n:host([style*=\"color-scheme: light\"]) .hzk.z-off { background: rgb(248, 250, 252); }\n@keyframes hzpv { \n  0%, 100% { opacity: 0; }\n  50% { opacity: 0.35; }\n}\n@keyframes hzfl { \n  0% { stroke-dasharray: 0, 999; }\n}\n.hzzok { display: flex; align-items: center; gap: 12px; padding: 6px 2px; }\n.hzzok b { display: block; color: var(--z-ok); }\n.hzzok small { display: block; color: var(--mut); font-size: 0.84rem; }\n:host([style*=\"color-scheme: light\"]) .hzz { background: color-mix(in srgb,var(--zc) 6%,#fff); }\n.tmb2:active:not(:disabled) { background: color-mix(in srgb,var(--teal) 25%,transparent); }\n.spnb { --spr: #e07aa6; }\n.pillbtn.spnb, .btn2.spnb { color: var(--spr); border-color: color-mix(in srgb,var(--spr) 55%,transparent); background: color-mix(in srgb,var(--spr) 12%,transparent); font-weight: 700; }\n.spnb svg { fill: currentcolor; }\n.pillbtn.spnb.on { background: color-mix(in srgb,var(--spr) 16%,transparent); }\n:host(.spg-meer) .bar { background: linear-gradient(110deg, rgba(14, 116, 144, 0.38), rgba(30, 58, 138, 0.18) 60%, transparent); border-radius: 20px; padding-bottom: 12px; }\n:host(.spg-abend) .bar { background: linear-gradient(110deg, rgba(217, 119, 6, 0.34), rgba(190, 24, 93, 0.2) 60%, transparent); border-radius: 20px; padding-bottom: 12px; }\n:host(.spg-polar) .bar { background: linear-gradient(110deg, rgba(6, 95, 70, 0.4), rgba(124, 58, 237, 0.2) 60%, transparent); border-radius: 20px; padding-bottom: 12px; }\n:host(.spg-glut) .bar { background: linear-gradient(110deg, rgba(180, 83, 9, 0.42), rgba(251, 191, 36, 0.2) 60%, transparent); border-radius: 20px; padding-bottom: 12px; }\n@keyframes sfpl { \n  0% { transform: scale(0.6); opacity: 0.6; }\n  100% { transform: scale(1.5); opacity: 0; }\n}\n.vtag { cursor: pointer; }\n.vtag:hover { text-decoration: underline; }\n.vtag.vbeta { color: var(--amber); }\n@keyframes lfspin { \n  100% { transform: rotate(360deg); }\n}\n.stq:not(:focus-within) .sthx { opacity: 0.5; }\n.gx { display: block; flex: 0 0 auto; --gx-sh: #000; --gx-rim: color-mix(in srgb,var(--primary-text-color,#e6edf3) 40%,transparent); }\n.lgbd:not(:disabled):hover { transform: scale(1.06); }\n@keyframes gsflow { \n  100% { stroke-dashoffset: -20; }\n}\n@keyframes gsglow { \n  0%, 100% { opacity: 0.1; }\n  50% { opacity: 0.35; }\n}\n.pillbtn.spnb.gold { color: rgb(66, 32, 6); background: linear-gradient(rgb(253, 230, 138), rgb(245, 158, 11)); border-color: transparent; box-shadow: rgba(251, 191, 36, 0.45) 0px 0px 14px; }\n:host([style*=\"color-scheme: light\"]) .spnupt.mx, :host([style*=\"color-scheme: light\"]) .spnupc b, :host([style*=\"color-scheme: light\"]) .spnup b { color: rgb(146, 64, 14); }\n:host([style*=\"color-scheme: light\"]) .spnupt.sp { color: rgb(157, 23, 77); }\n@keyframes evband { \n  100% { background-position: 17px 0px; }\n}\n:host([style*=\"color-scheme: light\"]) .rk2art { --rk-w: #d4dbe4; --rk-f: #c2cbd6; --rk-f2: #aeb9c6; --rk-t: #9aa7b5; }\n:host([style*=\"color-scheme: light\"]) .rk2art .rkgl { mix-blend-mode: multiply; opacity: 0.55; }\n@keyframes hsFlash { \n  0% { box-shadow: 0 0 0 0 var(--teal); }\n  25% { box-shadow: 0 0 0 4px var(--teal); }\n  100% { box-shadow: transparent 0px 0px 0px 0px; }\n}\n@keyframes hsSm { \n  0% { transform: translateY(4px); opacity: 0; }\n  40% { opacity: 0.7; }\n  100% { transform: translateY(-10px); opacity: 0; }\n}\n@keyframes hsDrift { \n  0% { transform: translateX(-10px); }\n  100% { transform: translateX(10px); }\n}\n@keyframes hsFall { \n  0% { transform: translateY(-20px); }\n  100% { transform: translateY(40px); }\n}\n@keyframes gpGlow { \n  0% { stroke-opacity: 0.12; }\n  100% { stroke-opacity: 0.4; }\n}\n.wti:not(:last-child)::after { content: \"\"; position: absolute; left: 69px; top: 16px; bottom: -8px; width: 2px; background: var(--line); }\n.wti.fut:not(:last-child)::after { background: repeating-linear-gradient(var(--line) 0 4px,transparent 4px 7px); }\n@keyframes rkRise { \n  0% { transform: translateY(6px); opacity: 0; }\n  25% { opacity: 0.95; }\n  100% { transform: translateY(-16px); opacity: 0; }\n}\n@keyframes rkAir { \n  0% { transform: translateX(-8px); opacity: 0; }\n  30% { opacity: 0.9; }\n  100% { transform: translateX(30px); opacity: 0; }\n}\n@keyframes rkGlow { \n  0% { opacity: 0.6; }\n  100% { opacity: 1; }\n}\n@keyframes m3run { \n  100% { stroke-dashoffset: -30; }\n}\n@keyframes ghsp { \n  100% { transform: rotate(360deg); }\n}\n.pillbtn.spnb { position: relative; }\n:host([style*=\"color-scheme: light\"]) .supmsgs { background-color: rgb(239, 234, 226); background-image: radial-gradient(rgba(0, 0, 0, 0.05) 1px, transparent 1.4px); }\n:host([style*=\"color-scheme: light\"]) .supb.me .supbt { background: rgb(217, 253, 211); color: rgb(17, 27, 33); }\n:host([style*=\"color-scheme: light\"]) .supb.dev .supbt { background: rgb(255, 255, 255); color: rgb(17, 27, 33); }\n:host([style*=\"color-scheme: light\"]) .supmeta, :host([style*=\"color-scheme: light\"]) .supatt { color: rgb(102, 119, 129); }\n:host([style*=\"color-scheme: light\"]) .supday span { background: rgb(255, 255, 255); color: rgb(84, 101, 111); }\n:host([style*=\"color-scheme: light\"]) .supempty { color: rgb(17, 27, 33); }\n:host([style*=\"color-scheme: light\"]) .supchip { background: rgb(255, 255, 255); color: rgb(17, 27, 33); border-color: rgb(209, 215, 219); }\n:host([style*=\"color-scheme: light\"]) .supta { background: rgb(255, 255, 255); }\n:host([style*=\"color-scheme: light\"]) .supjson { background: rgb(240, 242, 245); color: rgb(6, 95, 70); }\n.kcbar { display: inline-flex; gap: 4px; align-items: center; }\n.pillbtn.kc { position: relative; padding: 5px 8px; min-width: 0px; line-height: 1; font-size: 0.95rem; }\n.pillbtn.kc .sdot { top: -6px; right: -6px; }\n@keyframes s2gl { \n  0%, 100% { box-shadow: 0 0 14px color-mix(in srgb,var(--ac) 22%,transparent); border-color: color-mix(in srgb,var(--ac) 35%,transparent); }\n  50% { box-shadow: 0 0 30px color-mix(in srgb,var(--ac) 48%,transparent); border-color: color-mix(in srgb,var(--ac) 65%,transparent); }\n}\n@keyframes s2br { \n  0%, 100% { transform: scale(1); }\n  50% { transform: scale(1.07); }\n}\n@keyframes s2fl { \n  100% { stroke-dashoffset: -24; }\n}\n@keyframes s2bl { \n  0%, 100% { opacity: 1; }\n  50% { opacity: 0.35; }\n}\n.brand div span:has(.nxb) { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; white-space: normal; overflow: visible; text-overflow: clip; margin-top: 6px; padding-top: 6px; border-top: 1px solid color-mix(in srgb,var(--teal) 22%,transparent); }\n@media (max-width: 600px){.brand span:has(.nxb) .nxm, .brand span:has(.nxb) .tag { display: none; }}\n@media (max-width: 600px){.brand div span:has(.nxb) { margin-top: 4px; padding-top: 0px; border-top: 0px; gap: 5px; }}\n.brand:has(.nxb) .blogo { box-shadow: 0 0 0 2px var(--slate),0 0 14px color-mix(in srgb,var(--slate) 35%,transparent); }\n.brand .ver.nxb { order: -1; display: inline-flex; border-radius: 8px; overflow: hidden; border: 1px solid var(--slate); background: transparent; padding: 0px; margin: 0px; cursor: pointer; color: var(--primary-text-color); }\n.brand .ver.nxb::before { content: none !important; }\n.brand .nxb .nxa { font-style: normal; font-size: 0.62rem; font-weight: 800; letter-spacing: 0.8px; padding: 3px 7px; background: var(--slate); color: rgb(6, 34, 47); }\n.brand .nxb .nxv { font-style: normal; font-size: 0.68rem; font-weight: 600; padding: 3px 7px; color: var(--primary-text-color); }\n.brand .ver.nxb:hover { text-decoration: none; border-color: var(--teal); }\n.brand .nxm { font-size: 0.68rem; color: var(--mut); white-space: nowrap; }\n@keyframes s2pan { \n  0% { transform: scale(1); }\n  100% { transform: scale(1.06); }\n}\n@keyframes gafl { \n  100% { stroke-dashoffset: calc(var(--p) * -1); }\n}\n@keyframes gawr { \n  0% { transform: translate(0px, 0px); }\n  100% { transform: translate(calc(var(--fy) * -.18),var(--fy)); }\n}\n@keyframes gaws { \n  0% { transform: translate(0px, 0px); }\n  100% { transform: translate(calc(var(--fy) * -.12),var(--fy)); }\n}\n@keyframes gawk { \n  0% { transform: translateX(0px); }\n  100% { transform: translateX(var(--w)); }\n}\n@keyframes gawb { \n  0%, 92%, 100% { opacity: 0; }\n  93% { opacity: 0.5; }\n  94% { opacity: 0.05; }\n  95% { opacity: 0.4; }\n  97% { opacity: 0; }\n}\n@keyframes gakp { \n  0%, 100% { stroke-opacity: 1; }\n  50% { stroke-opacity: 0.25; }\n}\n.gappr > span:not(:first-child) { text-align: right; }\n@keyframes stbp { \n  0%, 100% { transform: none; }\n  30% { transform: translateX(-6px); }\n  70% { transform: translateX(6px); }\n}\n@keyframes sfr { \n  0% { transform: scale(0.7); opacity: 0.7; }\n  100% { transform: scale(1.5); opacity: 0; }\n}\n@keyframes sfdash { \n  100% { stroke-dashoffset: -36; }\n}\n@keyframes saiTw { \n  0%, 100% { opacity: 0.95; filter: none; }\n  50% { opacity: 0.35; filter: saturate(0.6); }\n}\n.chip.saiC { gap: 7px; padding: 4px 11px 4px 7px; }\n.chip.saiC svg { flex: 0 0 auto; display: block; }\n.saiK { display: block; }\n@keyframes saiF { \n  0% { transform: translate(0px, -10px); }\n  100% { transform: translate(var(--w),260px); }\n}\n@keyframes advPop { \n  0% { transform: perspective(600px) rotateY(-70deg) scale(0.85); opacity: 0; }\n  100% { transform: none; opacity: 1; }\n}\n@keyframes sbDash { \n  100% { stroke-dashoffset: -36; }\n}\n@keyframes sbDrop { \n  0% { transform: translateY(-4px); opacity: 0; }\n  30% { opacity: 1; }\n  100% { transform: translateY(14px); opacity: 0; }\n}\n@keyframes sbFl { \n  100% { transform: scaleY(1.18); }\n}\n.n2h { display: grid; grid-template-columns: minmax(0px, 1fr) 390px; gap: 18px; align-items: start; margin-top: 4px; }\n.n2h > .l, .n2h > .r { display: flex; flex-direction: column; gap: 18px; min-width: 0px; }\n@media (max-width: 1180px){.n2h { grid-template-columns: minmax(0px, 1fr) 320px; }}\n:host([n2start]) #main .wrap { max-width: 1500px; }\n:host([n2mod]) #main .wrap { max-width: 1400px; }\n:host([n2schmal]) #main .bar .kdsz, :host([n2schmal]) #main .bar nav.mrf { display: none; }\n:host([n2schmal]) #main .bar { min-height: 0px; height: auto; padding: 10px 12px; border-radius: 0px 0px 18px 18px; background: var(--sw-flaeche1,#111827); border-bottom: 1px solid var(--sw-linie,#1f2937); }\n:host([n2schmal]) #main .bar .brand .mrsub { display: none; }\n:host([n2schmal]) #main .bar .brand { position: relative; }\n:host([n2schmal]) #main .bar .brand b { font-size: 1rem; }\n.n2hero { position: relative; overflow: hidden; border-radius: 22px; padding: 22px 26px; display: grid; grid-template-columns: minmax(0px, 1fr) 250px; gap: 18px; align-items: center; background: radial-gradient(120% 140% at 85% 0%, rgba(251, 191, 36, 0.22), transparent 55%), linear-gradient(135deg, rgb(19, 34, 53), rgb(15, 26, 38) 60%, rgb(15, 23, 32)); border: 1px solid var(--sw-linie,rgba(255,255,255,.08)); }\n:host([hell]) .n2hero { background: radial-gradient(120% 140% at 85% 0%, rgba(251, 191, 36, 0.25), transparent 55%), linear-gradient(135deg, rgb(238, 246, 255), rgb(248, 250, 252)); }\n.n2hero h1 { margin: 6px 0px 0px; font: 700 30px/1.15 var(--sw-schrift-familie,inherit); letter-spacing: -0.02em; }\n.n2hero p { margin: 10px 0px 0px; font: 500 15.5px/1.55 var(--sw-schrift-familie,inherit); color: var(--sw-leise,#c7d2e0); max-width: 640px; }\n.n2hero .ch { display: flex; flex-wrap: wrap; gap: 8px; }\n.n2hero .ch .c { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0px 12px; border-radius: 999px; font: 600 12.5px var(--sw-schrift-familie,inherit); color: var(--c); background: color-mix(in srgb,var(--c) 14%,transparent); border: 1px solid color-mix(in srgb,var(--c) 40%,transparent); }\n.n2hero .ch .c i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); }\n.n2hero .sz { width: 250px; height: 150px; border-radius: 16px; overflow: hidden; justify-self: end; }\n.n2hero .sz > svg { width: 100%; height: 100%; display: block; }\n.n2kz { display: grid; grid-template-columns: repeat(4, minmax(0px, 1fr)); gap: 14px; }\n.n2kz sw-kennzahl { cursor: pointer; }\n.n2k { padding: 16px 18px; }\n.n2k h2 { display: flex; align-items: center; gap: 8px; margin: 0px 0px 10px; font: 700 11px/1 var(--sw-schrift-familie,inherit); letter-spacing: 0.12em; text-transform: uppercase; color: var(--sw-leise,#8b98ab); }\n.n2k h2 .rt { margin-left: auto; display: flex; gap: 6px; letter-spacing: 0px; text-transform: none; }\n.n2k h2 .rt button { color-scheme: unset; forced-color-adjust: unset; math-depth: unset; position: unset; position-anchor: unset; text-size-adjust: unset; appearance: unset; font-palette: unset; font-synthesis: unset; position-area: unset; text-orientation: unset; text-rendering: unset; text-spacing-trim: unset; -webkit-font-smoothing: unset; -webkit-locale: unset; -webkit-text-orientation: unset; -webkit-writing-mode: unset; writing-mode: unset; zoom: unset; accent-color: unset; place-content: unset; place-items: unset; place-self: unset; alignment-baseline: unset; anchor-name: unset; anchor-scope: unset; animation-composition: unset; animation: unset; animation-trigger: unset; app-region: unset; aspect-ratio: unset; backdrop-filter: unset; backface-visibility: unset; background: unset; background-blend-mode: unset; baseline-shift: unset; baseline-source: unset; block-size: unset; border-block: unset; border-collapse: unset; border-end-end-radius: unset; border-end-start-radius: unset; border-inline: unset; border-shape: unset; border-start-end-radius: unset; border-start-start-radius: unset; inset: unset; box-decoration-break: unset; box-shadow: unset; box-sizing: unset; break-after: unset; break-before: unset; break-inside: unset; buffered-rendering: unset; caption-side: unset; caret-animation: unset; caret-color: unset; caret-shape: unset; clear: unset; clip: unset; clip-path: unset; clip-rule: unset; color-interpolation: unset; color-interpolation-filters: unset; color-rendering: unset; columns: unset; column-fill: unset; gap: unset; rule-break: unset; rule: unset; rule-inset: unset; rule-visibility-items: unset; column-span: unset; contain: unset; contain-intrinsic-block-size: unset; contain-intrinsic-size: unset; contain-intrinsic-inline-size: unset; container: unset; content: unset; content-visibility: unset; corner-shape: unset; corner-block-end-shape: unset; corner-block-start-shape: unset; counter-increment: unset; counter-reset: unset; counter-set: unset; cx: unset; cy: unset; d: unset; display: unset; dominant-baseline: unset; dynamic-range-limit: unset; empty-cells: unset; field-sizing: unset; fill: unset; fill-opacity: unset; fill-rule: unset; filter: unset; flex: unset; flex-flow: unset; flex-line-count: unset; float: unset; flood-color: unset; flood-opacity: unset; frame-sizing: unset; grid: unset; grid-area: unset; height: unset; hyphenate-character: unset; hyphenate-limit-chars: unset; hyphens: unset; image-orientation: unset; image-rendering: unset; initial-letter: unset; inline-size: unset; inset-block: unset; inset-inline: unset; interactivity: unset; interest-delay: unset; interpolate-size: unset; isolation: unset; letter-spacing: unset; lighting-color: unset; line-break: unset; list-style: unset; margin-block: unset; margin: unset; margin-inline: unset; margin-trim: unset; marker: unset; mask: unset; mask-type: unset; math-shift: unset; math-style: unset; max-block-size: unset; max-height: unset; max-inline-size: unset; max-width: unset; min-block-size: unset; min-height: unset; min-inline-size: unset; min-width: unset; mix-blend-mode: unset; object-fit: unset; object-position: unset; object-view-box: unset; offset: unset; opacity: unset; order: unset; orphans: unset; outline: unset; outline-offset: unset; overflow-anchor: unset; overflow-block: unset; overflow-clip-margin: unset; overflow-inline: unset; overflow-wrap: unset; overflow: unset; overlay: unset; overscroll-behavior-block: unset; overscroll-behavior-inline: unset; overscroll-behavior: unset; padding-block: unset; padding-inline: unset; page: unset; page-margin-safety: unset; page-orientation: unset; paint-order: unset; perspective: unset; perspective-origin: unset; pointer-events: unset; position-try: unset; position-visibility: unset; print-color-adjust: unset; quotes: unset; r: unset; reading-flow: unset; reading-order: unset; resize: unset; rotate: unset; ruby-align: unset; ruby-overhang: unset; ruby-position: unset; rule-overlap: unset; rx: unset; ry: unset; scale: unset; scroll-axis-lock: unset; scroll-behavior: unset; scroll-initial-target: unset; scroll-margin-block: unset; scroll-margin: unset; scroll-margin-inline: unset; scroll-marker-group: unset; scroll-padding-block: unset; scroll-padding: unset; scroll-padding-inline: unset; scroll-snap-align: unset; scroll-snap-stop: unset; scroll-snap-type: unset; scroll-target-group: unset; scroll-timeline: unset; scrollbar-color: unset; scrollbar-gutter: unset; scrollbar-width: unset; shape-image-threshold: unset; shape-margin: unset; shape-outside: unset; shape-rendering: unset; size: unset; speak: unset; stop-color: unset; stop-opacity: unset; stroke: unset; stroke-dasharray: unset; stroke-dashoffset: unset; stroke-linecap: unset; stroke-linejoin: unset; stroke-miterlimit: unset; stroke-opacity: unset; stroke-width: unset; tab-size: unset; table-layout: unset; text-align: unset; text-align-last: unset; text-anchor: unset; text-autospace: unset; text-box: unset; text-combine-upright: unset; text-decoration: unset; text-decoration-inset: unset; text-decoration-skip-ink: unset; text-emphasis: unset; text-emphasis-position: unset; text-fit: unset; text-indent: unset; text-justify: unset; text-overflow: unset; text-shadow: unset; text-transform: unset; text-underline-offset: unset; text-underline-position: unset; text-wrap: unset; timeline-scope: unset; timeline-trigger: unset; touch-action: unset; transform: unset; transform-box: unset; transform-origin: unset; transform-style: unset; transition: unset; translate: unset; trigger-scope: unset; user-select: unset; vector-effect: unset; vertical-align: unset; view-timeline: unset; view-transition-class: unset; view-transition-group: unset; view-transition-name: unset; view-transition-scope: unset; visibility: unset; border-spacing: unset; -webkit-box-align: unset; -webkit-box-decoration-break: unset; -webkit-box-direction: unset; -webkit-box-flex: unset; -webkit-box-ordinal-group: unset; -webkit-box-orient: unset; -webkit-box-pack: unset; -webkit-box-reflect: unset; -webkit-line-break: unset; -webkit-line-clamp: unset; -webkit-mask-box-image: unset; -webkit-rtl-ordering: unset; -webkit-ruby-position: unset; -webkit-tap-highlight-color: unset; -webkit-text-combine: unset; -webkit-text-decorations-in-effect: unset; -webkit-text-fill-color: unset; -webkit-text-security: unset; -webkit-text-stroke: unset; -webkit-user-drag: unset; white-space-collapse: unset; widows: unset; width: unset; will-change: unset; window-drag: unset; word-break: unset; word-spacing: unset; x: unset; y: unset; z-index: unset; cursor: pointer; font: 600 12px var(--sw-schrift-familie,inherit); padding: 4px 10px; border-radius: 8px; border: 1px solid var(--sw-linie2,rgba(255,255,255,.12)); color: var(--sw-leise); }\n.n2k h2 .rt button.on { color: var(--sw-text); background: var(--sw-flaeche2); }\n.n2two { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }\n@media (max-width: 1180px){.n2two { grid-template-columns: 1fr; }}\n.n2qa { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }\n.n2qa button { color-scheme: unset; forced-color-adjust: unset; math-depth: unset; position: unset; position-anchor: unset; text-size-adjust: unset; appearance: unset; color: unset; font-palette: unset; font-synthesis: unset; position-area: unset; text-orientation: unset; text-rendering: unset; text-spacing-trim: unset; -webkit-font-smoothing: unset; -webkit-locale: unset; -webkit-text-orientation: unset; -webkit-writing-mode: unset; writing-mode: unset; zoom: unset; accent-color: unset; align-content: unset; place-self: unset; alignment-baseline: unset; anchor-name: unset; anchor-scope: unset; animation-composition: unset; animation: unset; animation-trigger: unset; app-region: unset; aspect-ratio: unset; backdrop-filter: unset; backface-visibility: unset; background-blend-mode: unset; baseline-shift: unset; baseline-source: unset; block-size: unset; border-block: unset; border-collapse: unset; border-end-end-radius: unset; border-end-start-radius: unset; border-inline: unset; border-shape: unset; border-start-end-radius: unset; border-start-start-radius: unset; inset: unset; box-decoration-break: unset; box-shadow: unset; break-after: unset; break-before: unset; break-inside: unset; buffered-rendering: unset; caption-side: unset; caret-animation: unset; caret-color: unset; caret-shape: unset; clear: unset; clip: unset; clip-path: unset; clip-rule: unset; color-interpolation: unset; color-interpolation-filters: unset; color-rendering: unset; columns: unset; column-fill: unset; rule-break: unset; rule: unset; rule-inset: unset; rule-visibility-items: unset; column-span: unset; contain: unset; contain-intrinsic-block-size: unset; contain-intrinsic-size: unset; contain-intrinsic-inline-size: unset; container: unset; content: unset; content-visibility: unset; corner-shape: unset; corner-block-end-shape: unset; corner-block-start-shape: unset; counter-increment: unset; counter-reset: unset; counter-set: unset; cx: unset; cy: unset; d: unset; dominant-baseline: unset; dynamic-range-limit: unset; empty-cells: unset; field-sizing: unset; fill: unset; fill-opacity: unset; fill-rule: unset; filter: unset; flex: unset; flex-line-count: unset; flex-wrap: unset; float: unset; flood-color: unset; flood-opacity: unset; frame-sizing: unset; grid: unset; grid-area: unset; height: unset; hyphenate-character: unset; hyphenate-limit-chars: unset; hyphens: unset; image-orientation: unset; image-rendering: unset; initial-letter: unset; inline-size: unset; inset-block: unset; inset-inline: unset; interactivity: unset; interest-delay: unset; interpolate-size: unset; isolation: unset; justify-items: unset; letter-spacing: unset; lighting-color: unset; line-break: unset; list-style: unset; margin-block: unset; margin: unset; margin-inline: unset; margin-trim: unset; marker: unset; mask: unset; mask-type: unset; math-shift: unset; math-style: unset; max-block-size: unset; max-height: unset; max-inline-size: unset; max-width: unset; min-block-size: unset; min-inline-size: unset; min-width: unset; mix-blend-mode: unset; object-fit: unset; object-position: unset; object-view-box: unset; offset: unset; opacity: unset; order: unset; orphans: unset; outline: unset; outline-offset: unset; overflow-anchor: unset; overflow-block: unset; overflow-clip-margin: unset; overflow-inline: unset; overflow-wrap: unset; overflow: unset; overlay: unset; overscroll-behavior-block: unset; overscroll-behavior-inline: unset; overscroll-behavior: unset; padding-block: unset; padding-inline: unset; page: unset; page-margin-safety: unset; page-orientation: unset; paint-order: unset; perspective: unset; perspective-origin: unset; pointer-events: unset; position-try: unset; position-visibility: unset; print-color-adjust: unset; quotes: unset; r: unset; reading-flow: unset; reading-order: unset; resize: unset; rotate: unset; ruby-align: unset; ruby-overhang: unset; ruby-position: unset; rule-overlap: unset; rx: unset; ry: unset; scale: unset; scroll-axis-lock: unset; scroll-behavior: unset; scroll-initial-target: unset; scroll-margin-block: unset; scroll-margin: unset; scroll-margin-inline: unset; scroll-marker-group: unset; scroll-padding-block: unset; scroll-padding: unset; scroll-padding-inline: unset; scroll-snap-align: unset; scroll-snap-stop: unset; scroll-snap-type: unset; scroll-target-group: unset; scroll-timeline: unset; scrollbar-color: unset; scrollbar-gutter: unset; scrollbar-width: unset; shape-image-threshold: unset; shape-margin: unset; shape-outside: unset; shape-rendering: unset; size: unset; speak: unset; stop-color: unset; stop-opacity: unset; stroke: unset; stroke-dasharray: unset; stroke-dashoffset: unset; stroke-linecap: unset; stroke-linejoin: unset; stroke-miterlimit: unset; stroke-opacity: unset; stroke-width: unset; tab-size: unset; table-layout: unset; text-align-last: unset; text-anchor: unset; text-autospace: unset; text-box: unset; text-combine-upright: unset; text-decoration: unset; text-decoration-inset: unset; text-decoration-skip-ink: unset; text-emphasis: unset; text-emphasis-position: unset; text-fit: unset; text-indent: unset; text-justify: unset; text-overflow: unset; text-shadow: unset; text-transform: unset; text-underline-offset: unset; text-underline-position: unset; text-wrap: unset; timeline-scope: unset; timeline-trigger: unset; touch-action: unset; transform: unset; transform-box: unset; transform-origin: unset; transform-style: unset; transition: unset; translate: unset; trigger-scope: unset; user-select: unset; vector-effect: unset; vertical-align: unset; view-timeline: unset; view-transition-class: unset; view-transition-group: unset; view-transition-name: unset; view-transition-scope: unset; visibility: unset; border-spacing: unset; -webkit-box-align: unset; -webkit-box-decoration-break: unset; -webkit-box-direction: unset; -webkit-box-flex: unset; -webkit-box-ordinal-group: unset; -webkit-box-orient: unset; -webkit-box-pack: unset; -webkit-box-reflect: unset; -webkit-line-break: unset; -webkit-line-clamp: unset; -webkit-mask-box-image: unset; -webkit-rtl-ordering: unset; -webkit-ruby-position: unset; -webkit-tap-highlight-color: unset; -webkit-text-combine: unset; -webkit-text-decorations-in-effect: unset; -webkit-text-fill-color: unset; -webkit-text-security: unset; -webkit-text-stroke: unset; -webkit-user-drag: unset; white-space-collapse: unset; widows: unset; width: unset; will-change: unset; window-drag: unset; word-break: unset; word-spacing: unset; x: unset; y: unset; z-index: unset; box-sizing: border-box; cursor: pointer; background: var(--sw-flaeche2,rgba(255,255,255,.04)); border: 1px solid var(--sw-linie,rgba(255,255,255,.08)); border-radius: 14px; padding: 12px 6px; display: flex; flex-direction: column; align-items: center; gap: 6px; font: 600 12px/1.25 var(--sw-schrift-familie,inherit); text-align: center; min-height: 84px; justify-content: center; }\n.n2qa button:hover { border-color: var(--sw-akzent,#2dd4bf); }\n.n2qa button svg { width: 30px; height: 30px; }\n.n2leer { padding: 10px 4px; color: var(--sw-leise,#8b98ab); font: 500 13px/1.5 var(--sw-schrift-familie,inherit); }\n@media (max-width: 700px){.n2hero { grid-template-columns: minmax(0px, 1fr); padding: 16px 16px 18px; border-radius: 18px; }}\n@media (max-width: 700px){.n2hero .sz { display: none; }}\n@media (max-width: 700px){.n2hero h1 { font-size: 24px; }}\n@media (max-width: 700px){.n2hero p { font-size: 14px; }}\n@media (max-width: 700px){.n2kz { grid-template-columns: repeat(2, minmax(0px, 1fr)); gap: 10px; }}\n@media (max-width: 700px){.n2qa { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; gap: 10px; margin: 0px -16px; padding: 2px 16px 6px; scrollbar-width: none; }}\n@media (max-width: 700px){.n2qa::-webkit-scrollbar { display: none; }}\n@media (max-width: 700px){.n2qa > button { flex: 0 0 112px; scroll-snap-align: start; }}\n@media (max-width: 700px){.n2k { padding: 14px 14px 10px; }}\n@keyframes n2blR { \n  0% { transform: translateX(48px); opacity: 0.3; }\n}\n@keyframes n2blU { \n  0% { transform: translateY(48px); opacity: 0.3; }\n}\n@keyframes n2pop { \n  0% { opacity: 0; transform: scale(0.6); transform-box: fill-box; transform-origin: center center; }\n  100% { opacity: 1; transform: scale(1); }\n}\n@keyframes n2fl { \n  100% { stroke-dashoffset: -10; }\n}\n:host([hell]) .lnk, :host([hell]) .wxmsrc a, :host([hell]) span > a, :host([hell]) .stlv.l1, :host([hell]) .pn { color: rgb(15, 118, 110) !important; }\n:host([hell]) .wxts { color: color-mix(in srgb,var(--tc) 55%,#000); }\n:host([hell]) .sxc.wa { color: rgb(180, 83, 9) !important; }\n:host([hell]) .mvb { color: rgb(29, 78, 216) !important; }\n:host :is(button, a, input, select, textarea, summary, [tabindex], [role=\"button\"]):focus-visible { outline-offset: 2px; outline: 2px solid var(--teal,#2dd4bf) !important; }\n:host([hell]) :is(button, a, input, select, textarea, summary, [tabindex], [role=\"button\"]):focus-visible { outline-color: rgb(15, 118, 110) !important; }\n@keyframes mqpulse { \n  0% { background: rgb(58, 18, 22); }\n  100% { background: rgb(82, 26, 31); }\n}\n.bar.kd { --kd: #60a5fa; }\n.bar.kd > .kdsz { position: absolute; inset: 0px; overflow: hidden; border-radius: inherit; pointer-events: none; z-index: 0; }\n.bar.kd > .kdsz svg { position: absolute; left: 0px; top: 0px; display: block; }\n.bar.kd > .kdsz > .kdwm { position: absolute; pointer-events: none; opacity: 0.7; }\n.bar.kd > .kdsz > .kdwm svg { position: static; display: block; }\n.bar.kd > :not(.kdsz) { position: relative; z-index: 1; }\n.bar.kd .brand .pn { color: var(--kd); }\n.bar.kd .blogo, .bar.kd .brand:has(.nxb) .blogo { box-shadow: 0 0 0 2px var(--kd),0 0 14px color-mix(in srgb,var(--kd) 40%,transparent); }\n.bar.kd .pillbtn svg.gx, .bar.kd .pillbtn.kc svg.gx { width: 20px; height: 20px; flex: 0 0 auto; }\n.bar.kd .pillbtn.kc { padding: 4px 6px; }\n.bar.kd .pillbtn.spnb.gold svg.gx { width: 18px; height: 18px; }\n.bar.kd:not(.nar) { position: relative; background-color: var(--card); border: 1px solid color-mix(in srgb,var(--kd) 25%,var(--line)); border-radius: 22px; padding: 16px 18px; margin: 12px auto 0px; max-width: 1180px; }\n:host(.spg-meer) .bar.kd, :host(.spg-abend) .bar.kd { border-radius: 20px; }\n.bar.kd .pillbtn:not(.gold):not(.pri) { border: 1.5px solid color-mix(in srgb,var(--kd) 45%,rgba(255,255,255,.38)); background: color-mix(in srgb,var(--kd) 6%,rgba(15,19,26,.35)); }\n.bar.kd .pillbtn:not(.gold):not(.pri):hover { border-color: var(--kd); }\n.bar.kd .kdsig { display: inline-flex; align-items: center; gap: 5px; font-style: normal; font-size: 0.66rem; font-weight: 650; color: var(--mut); white-space: nowrap; }\n.bar.kd .kdsig img { width: 18px; height: 18px; border-radius: 50%; box-shadow: rgba(239, 68, 68, 0.55) 0px 0px 0px 1px; }\n.bar.kd .brand span:has(.nxb) .kdbr { flex-basis: 100%; height: 0px; order: 98; }\n.bar.kd .brand span:has(.nxb) .kdsig { order: 99; }\n.bar.kd .brand span:has(.nxb) .kdsig ~ .nxm, .bar.kd .brand span:has(.kdsig) .nxm { order: 100; }\n.bar.kd:not(.nar) .brand span:has(.nxb) { flex-wrap: wrap; }\n.bar.kd:not(.nar) .brand span:has(.nxb) .tag { flex: 1 1 120px; min-width: 0px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.bar.kd .brand b, .bar.kd .brand .pn, .bar.kd .brand span, .bar.kd .kdsig { text-shadow: rgba(0, 0, 0, 0.55) 0px 1px 2px, rgba(0, 0, 0, 0.35) 0px 0px 10px; }\n:host(.spg-meer) .bar.kd:not(.nar), :host(.spg-abend) .bar.kd:not(.nar), :host(.spg-polar) .bar.kd:not(.nar), :host(.spg-glut) .bar.kd:not(.nar) { border-radius: 22px; padding-bottom: 16px; }\n.mrd { display: grid; place-items: center; flex: 0 0 auto; border-radius: 50%; border: 3px solid var(--c,#60a5fa); background: color-mix(in srgb,var(--c,#60a5fa) 18%,var(--card)); overflow: hidden; box-sizing: border-box; }\n.mrd svg { display: block; }\n.mrx { flex: 1 1 0px; min-width: 0px; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; padding-top: 6px; }\n.mrall { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0px 16px; border-radius: 999px; border: 2px solid var(--teal); background: color-mix(in srgb,var(--teal) 10%,var(--card)); color: var(--primary-text-color); font-weight: 800; cursor: pointer; }\n.mrsp { flex: 1 1 0px; }\n.bar.mrin { flex-wrap: wrap; padding-bottom: 0px; min-width: 0px; max-width: 100%; }\n.bar.kd.mrin:not(.nar) { position: sticky; top: 6px; z-index: 8; padding: 10px 16px 0px; }\n.bar.mrin .brand { align-items: center; gap: 12px; }\n.bar.mrin .brand > div:not(.mrlgw) { display: flex; flex-direction: column; gap: 1px; min-width: 0px; }\n.bar.mrin .brand .pn { display: none; }\n.bar.mrin .brand b { font-size: 1.25rem; white-space: nowrap; }\n.bar.mrin .brand span { display: block; }\n.bar.mrin .brand span > :not(.tag) { display: none; }\n.bar.mrin .brand .tag { display: block; font-style: normal; font-size: 0.8rem; color: var(--mut); max-width: 420px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.mrlgw { position: relative; flex: 0 0 auto; cursor: pointer; background: none; border: 0px; padding: 0px; display: block; }\n.mrlgw .blogo { display: block; width: 44px !important; height: 44px !important; }\n.mrlgw i { position: absolute; right: -3px; bottom: -3px; min-width: 16px; height: 16px; padding: 0px 4px; box-sizing: border-box; border-radius: 8px; background: rgb(77, 163, 255); border: 2px solid var(--card); font: 800 9px / 12px Roboto, Arial; color: rgb(6, 18, 31); text-align: center; }\n.mrtr { display: flex; align-items: center; gap: 8px; }\n.mrtr b { display: block; }\n.mrar, .bar.mrin .brand span.mrcat { display: none; }\n.bar.mrin > .mrf { flex: 0 0 100%; width: 100%; min-width: 0px; max-width: 100%; box-sizing: border-box; display: flex; align-items: flex-end; gap: 2px; margin: 0px -16px; padding: 4px 16px 0px; position: relative; z-index: 1; }\n.mrscw { flex: 1 1 0px; min-width: 0px; position: relative; display: flex; }\n.mrsc { flex: 1 1 0px; min-width: 0px; display: flex; align-items: flex-end; gap: 2px; overflow: auto hidden; touch-action: pan-x; overscroll-behavior-x: contain; scrollbar-width: none; padding-top: 6px; mask-image: linear-gradient(90deg, transparent 0px, rgb(0, 0, 0) 14px, rgb(0, 0, 0) calc(100% - 18px), transparent 100%); }\n.mrsc::-webkit-scrollbar { display: none; }\n.mrb { flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; gap: 4px; width: 86px; padding: 0px 0px 9px; background: none; border: 0px; cursor: pointer; color: var(--mut); font: 700 0.66rem Roboto, Arial; position: relative; user-select: none; }\n.mrb > span:last-child { max-width: 86px; font-size: 0.72rem; line-height: 1.15; text-align: center; white-space: normal; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; min-height: 2.3em; hyphens: none; overflow-wrap: normal; word-break: normal; }\n.mrb.on { color: var(--primary-text-color); }\n.mrb.on .mrd { border-color: rgb(255, 255, 255); box-shadow: 0 0 0 3px var(--c),0 0 18px color-mix(in srgb,var(--c) 55%,transparent); }\n.mrb.on::after { content: \"\"; position: absolute; left: 14px; right: 14px; bottom: 0px; height: 3px; border-radius: 3px 3px 0px 0px; background: var(--c); }\n.mrb.st .mrd { border-color: rgb(77, 163, 255); }\n.mrsp { flex: 0 0 auto; width: 1px; align-self: stretch; margin: 4px 6px 14px; background: color-mix(in srgb,var(--primary-text-color) 18%,transparent); }\n.mrfl { flex: 0 0 auto; align-self: flex-start; font: 800 0.55rem Roboto, Arial; letter-spacing: 0.14em; color: rgb(246, 196, 83); writing-mode: vertical-rl; transform: rotate(180deg); margin: 6px 2px 0px 0px; }\n.bar.mrin .mrx { flex: 0 0 auto; display: flex; align-items: center; }\n.mrbell { position: relative; }\n.mrbell em { position: absolute; top: -4px; right: -4px; background: rgb(255, 176, 32); color: rgb(26, 18, 0); font: 800 10px / 16px Roboto, Arial; min-width: 16px; height: 16px; border-radius: 8px; text-align: center; padding: 0px 3px; box-sizing: border-box; }\n.bar.mrin .mrall { height: 38px; align-self: center; box-sizing: border-box; padding: 0px 16px; border-width: 1.5px; }\n.bar .mrall.mrhd2 { height: 36px; min-height: 36px; padding: 0px 14px; gap: 7px; border-width: 1.5px; align-self: center; box-sizing: border-box; }\n.bar .mrbell.pillbtn { display: inline-flex; align-items: center; justify-content: center; }\n@keyframes lgflk { \n  0% { opacity: 0; }\n  2%, 30% { opacity: 1; }\n  34%, 100% { opacity: 0; }\n}\n:host { --sw-grund: var(--sw-thema-grund, #0b0f15); --sw-flaeche1: var(--sw-thema-flaeche1, #121821); --sw-flaeche2: var(--sw-thema-flaeche2, #18202b); --sw-flaeche3: var(--sw-thema-flaeche3, #202a37); --sw-linie: var(--sw-thema-linie, rgba(255,255,255,.07)); --sw-linie2: var(--sw-thema-linie2, rgba(255,255,255,.12)); --sw-text: var(--sw-thema-text, #e8eef7); --sw-leise: var(--sw-thema-leise, #8b98ab); --sw-leiser: var(--sw-thema-leiser, #7d8aa0); --sw-akzent: var(--sw-thema-akzent, #2dd4bf); --sw-auf-akzent: var(--sw-thema-auf-akzent, #042f2a); --sw-sonne: var(--sw-thema-sonne, #fbbf24); --sw-gut: var(--sw-thema-gut, #34d399); --sw-schlecht: var(--sw-thema-schlecht, #f87171); --sw-info: var(--sw-thema-info, #60a5fa); --sw-warnung: var(--sw-thema-warnung, #fb923c); --sw-auf-info: var(--sw-thema-auf-info, #0b1220); --sw-auf-warnung: var(--sw-thema-auf-warnung, #1a1200); --sw-modul-st: var(--sw-thema-modul-st, #6f97e8); --sw-modul-gr: var(--sw-thema-modul-gr, #60a5fa); --sw-modul-fh: var(--sw-thema-modul-fh, #fb923c); --sw-modul-ww: var(--sw-thema-modul-ww, #f87171); --sw-modul-en: var(--sw-thema-modul-en, #facc15); --sw-modul-gs: var(--sw-thema-modul-gs, #fbbf24); --sw-modul-lu: var(--sw-thema-modul-lu, #67e8f9); --sw-modul-rb: var(--sw-thema-modul-rb, #c4b5fd); --sw-modul-wp: var(--sw-thema-modul-wp, #ef4444); --sw-modul-ev: var(--sw-thema-modul-ev, #60a5fa); --sw-modul-wx: var(--sw-thema-modul-wx, #38bdf8); --sw-modul-ga: var(--sw-thema-modul-ga, #4ade80); --sw-modul-sf: var(--sw-thema-modul-sf, #f43f5e); --sw-modul-pl: var(--sw-thema-modul-pl, #06b6d4); --sw-modul-bt: var(--sw-thema-modul-bt, #a78bfa); --sw-modul-dt: var(--sw-thema-modul-dt, #e879f9); --sw-modul-wa: var(--sw-thema-modul-wa, #94a3b8); --sw-modul-sp: var(--sw-thema-modul-sp, #fde047); --sw-modul-mu: var(--sw-thema-modul-mu, #84cc16); --sw-modul-li: var(--sw-thema-modul-li, #fde68a); --sw-modul-ef: var(--sw-thema-modul-ef, #2dd4bf); --sw-modul-ab: var(--sw-thema-modul-ab, #34d399); --sw-modul-sr: var(--sw-thema-modul-sr, #c084fc); --sw-modul-mk: var(--sw-thema-modul-mk, #f472b6); --sw-schrift-familie: var(--sw-thema-schrift-familie, Roboto, \"Noto Sans\", system-ui, -apple-system, \"Segoe UI\", sans-serif); --sw-schrift-anzeige: var(--sw-thema-schrift-anzeige, 700 40px/1.1 var(--sw-schrift-familie)); --sw-schrift-titel: var(--sw-thema-schrift-titel, 700 24px/1.2 var(--sw-schrift-familie)); --sw-schrift-abschnitt: var(--sw-thema-schrift-abschnitt, 600 17px/1.3 var(--sw-schrift-familie)); --sw-schrift-text: var(--sw-thema-schrift-text, 500 14px/1.45 var(--sw-schrift-familie)); --sw-schrift-klein: var(--sw-thema-schrift-klein, 500 12px/1.4 var(--sw-schrift-familie)); --sw-schrift-etikett: var(--sw-thema-schrift-etikett, 700 10.5px/1.3 var(--sw-schrift-familie)); --sw-abstand-1: var(--sw-thema-abstand-1, 4px); --sw-abstand-2: var(--sw-thema-abstand-2, 8px); --sw-abstand-3: var(--sw-thema-abstand-3, 12px); --sw-abstand-4: var(--sw-thema-abstand-4, 16px); --sw-abstand-6: var(--sw-thema-abstand-6, 24px); --sw-abstand-8: var(--sw-thema-abstand-8, 32px); --sw-abstand-12: var(--sw-thema-abstand-12, 48px); --sw-rund-chip: var(--sw-thema-rund-chip, 999px); --sw-rund-knopf: var(--sw-thema-rund-knopf, 12px); --sw-rund-karte: var(--sw-thema-rund-karte, 18px); --sw-rund-flaeche: var(--sw-thema-rund-flaeche, 22px); --sw-schatten-ebene1: var(--sw-thema-schatten-ebene1, 0 4px 14px rgba(0,0,0,.25)); --sw-schatten-ebene2: var(--sw-thema-schatten-ebene2, 0 12px 30px rgba(0,0,0,.5)); --sw-zeit-schnell: var(--sw-thema-zeit-schnell, 120ms); --sw-zeit-normal: var(--sw-thema-zeit-normal, 220ms); --sw-zeit-ruhig: var(--sw-thema-zeit-ruhig, 600ms); --sw-zeit-kurve: var(--sw-thema-zeit-kurve, cubic-bezier(.2,.8,.2,1)); color-scheme: dark; }\n:host([hell]) { --sw-grund: var(--sw-thema-grund, #eef2f7); --sw-flaeche1: var(--sw-thema-flaeche1, #ffffff); --sw-flaeche2: var(--sw-thema-flaeche2, #f3f6fa); --sw-flaeche3: var(--sw-thema-flaeche3, #e3e8ef); --sw-linie: var(--sw-thema-linie, rgba(15,23,42,.08)); --sw-linie2: var(--sw-thema-linie2, rgba(15,23,42,.14)); --sw-text: var(--sw-thema-text, #0f172a); --sw-leise: var(--sw-thema-leise, #5b6b80); --sw-leiser: var(--sw-thema-leiser, #5d6d82); --sw-akzent: var(--sw-thema-akzent, #0f766e); --sw-auf-akzent: var(--sw-thema-auf-akzent, #ffffff); --sw-sonne: var(--sw-thema-sonne, #b45309); --sw-gut: var(--sw-thema-gut, #047857); --sw-schlecht: var(--sw-thema-schlecht, #dc2626); --sw-info: var(--sw-thema-info, #2563eb); --sw-warnung: var(--sw-thema-warnung, #c2410c); --sw-auf-info: var(--sw-thema-auf-info, #ffffff); --sw-auf-warnung: var(--sw-thema-auf-warnung, #ffffff); --sw-schatten-ebene1: var(--sw-thema-schatten-ebene1, 0 2px 8px rgba(15,23,42,.06)); --sw-schatten-ebene2: var(--sw-thema-schatten-ebene2, 0 12px 30px rgba(15,23,42,.14)); color-scheme: light; }\n@media (prefers-reduced-motion: reduce){:host { --sw-zeit-schnell: 0ms; --sw-zeit-normal: 0ms; --sw-zeit-ruhig: 0ms; }}\n:host([n2leiste]) #main .mrf, :host([n2leiste]) #main .bar .spnb, :host([n2leiste]) #main .bar .mrlab, :host([n2leiste]) #main .bar .mrsto, :host([n2leiste]) #main .bar .mrall, :host([n2leiste]) #main .bar [data-act=\"mdst\"], :host([n2leiste]) #main .bar .mtab.labt, :host([n2leiste]) #main .bar .mtab.sto, :host([n2leiste]) #main [data-act=\"mdroff\"], :host([n2leiste]) #main .bar { display: none !important; }\n:host([n2leiste]) #main { padding-top: 14px; }\n:host([n2ruhe=\"ruhig\"]) .saiS { display: none !important; }\n:host([n2ruhe=\"ruhig\"]) .saiL i { animation: auto ease 0s 1 normal none running none !important; }\n:host([n2ruhe=\"wichtig\"]) { --sw-thema-zeit-schnell: 0ms; --sw-thema-zeit-normal: 0ms; --sw-thema-zeit-ruhig: 0ms; }\n:host([n2ruhe=\"wichtig\"]) *, :host([n2ruhe=\"wichtig\"]) ::before, :host([n2ruhe=\"wichtig\"]) ::after { animation: auto ease 0s 1 normal none running none !important; transition: none !important; }\n.bar.nar { transform: translateZ(0px); }\n.bar .ib0 { background: none; border: 0px; padding: 6px; border-radius: 50%; cursor: pointer; display: grid; place-items: center; }\n.bar.nar { gap: 4px; padding: 8px; }\n.bar.nar .ib0 { padding: 4px; }\n.bar.nar .pillbtn { padding: 6px; gap: 0px; }\n.bar.nar .pillbtn svg { width: 16px; height: 16px; }\n.bar.nar .pillbtn.spnb.gold { box-shadow: rgba(251, 191, 36, 0.35) 0px 0px 8px; }\n.bar.nar .brand { gap: 7px; }\n.bar.nar .blogo { width: 34px; height: 34px; }\n.bar.nar .brand .pn { font-size: 0.56rem; letter-spacing: 0.07em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.45; margin: -2px 0px 0px; }\n.bar.nar .brand b { font-size: 0.86rem; line-height: 1.2; letter-spacing: -0.01em; }\n.bar.nar .brand div span { font-size: 0.68rem; margin-top: 1px; }\n@media (max-width: 360px){.bar.nar .brand .pn { display: none; }}\n.n2h.n2s { grid-template-columns: minmax(0px, 1fr); gap: 14px; }\n.n2s .n2two { grid-template-columns: 1fr 1fr; gap: 14px; }\n@media (max-width: 700px){.n2s .n2two { grid-template-columns: 1fr; }}\n.bar.nar.kd .pillbtn svg.gx { width: 20px; height: 20px; }\n.bar.nar.kd { border-bottom-color: color-mix(in srgb,var(--kd) 30%,var(--line)); }\n.bar.mrmob { flex-wrap: wrap; align-items: center; row-gap: 0px; padding: 10px 12px 0px; border-radius: 0px 0px 22px 22px; border-bottom: 1px solid color-mix(in srgb,var(--kd,#2dd4bf) 35%,transparent); }\n.bar.mrmob > :not(.kdsz):not(.ib0):not(.brand):not(.mrhb):not(.mrfm), .bar.mrmob .brand .pn, .bar.mrmob .brand .mn, .bar.mrmob .brand > div:not(.mrlgw) > span { display: none !important; }\n.bar.mrmob .brand { flex: 1 1 0px; min-width: 0px; display: flex; align-items: center; gap: 10px; }\n.bar.mrmob .brand > div:not(.mrlgw) { display: flex; flex-direction: column; min-width: 0px; }\n.bar.mrmob .brand b { font-size: 1.06rem; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.bar.mrmob .mrsub { display: block; font-size: 0.72rem; color: var(--mut); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.3; }\n.bar.mrmob .mrlgw .blogo { width: 40px !important; height: 40px !important; }\n.bar.mrmob > .mrhb { flex: 0 0 auto; display: flex; gap: 8px; align-items: center; }\n.bar.mrmob .mrhb .pillbtn { width: 38px; height: 38px; min-width: 38px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; padding: 0px !important; }\n.bar.mrmob .mrhb .pillbtn svg { width: 21px !important; height: 21px !important; }\n.bar.mrmob .mrmo b { font: 900 17px / 1 Roboto, Arial; color: var(--primary-text-color); letter-spacing: 0.02em; }\n.bar.mrmob > .mrfm { flex: 0 0 100%; width: 100%; min-width: 0px; display: flex; flex-direction: column; align-items: stretch; gap: 0px; padding: 0px; margin: 0px; }\n.mrtabs { display: flex; gap: 6px; margin: 10px 0px 0px; overflow-x: auto; scrollbar-width: none; }\n.mrtabs::-webkit-scrollbar { display: none; }\n.mrtb { flex: 0 0 auto; height: 30px; padding: 0px 13px; border-radius: 999px; border: 1px solid color-mix(in srgb,var(--primary-text-color) 18%,transparent); background: color-mix(in srgb, rgb(0, 0, 0) 20%, transparent 80%); color: var(--mut); font: 700 0.74rem Roboto, Arial; cursor: pointer; }\n.mrtb.on { background: var(--teal); border-color: var(--teal); color: rgb(6, 35, 31); }\n.mrfm .mrsc { gap: 2px; padding-top: 8px; min-height: 96px; }\n.mrfm .mrb { width: 70px; padding-bottom: 8px; }\n.mrfm .mrb > span:last-child { max-width: 70px; font-size: 0.66rem; }\n.mrfm .mrb.on::after { left: 16px; right: 16px; }\n.mrfm .mrsp { margin: 6px 4px 26px; }\n.mrwm { display: flex; justify-content: center; margin: 2px 0px 8px; opacity: 0.8; pointer-events: none; }\n.mrwm svg { display: block; }";
const SW_GX_REST = new Set("thermostat,radiator,window,flame,frost,eco,schedule,person,vacation,humidity,dehumid,thermo,presence,heater,pvRoof,balcony,grid,flat,bungalow,meter,euro,wallbox,addon,bolt,lamp,water,forecast,dryer,dishwasher,fridge,oven,pc,tvset,workshop,plug,kitchenBot,cookStation,microwave,coffee,kettle,airfryer,freezer,iron,aircon,ebike,aquarium,smoke,bin,robot,gauge,palette,sensor,backup,fuse,phases,more,people,copy".split(","));
/* next2 N6.1: Nachladepakete. Große, selten gebrauchte Teile (heute: Tablet-Bilder und -Stile) stehen nicht in panel.js,
   sondern als eigene Datei mit Hash im Namen unter frontend/lazy/. SW_LAZY (01a-nachladen-liste.js) nennt die Namen. */
const SW_LAZY_BASE = "/fenster_heizung_static/lazy/";
const _swLazyP = {};
function swLazyDa(g) { return !!(globalThis.__swLazy && globalThis.__swLazy[g]); }
function swLazy(g) {
  if (swLazyDa(g)) return Promise.resolve();
  if (_swLazyP[g]) return _swLazyP[g];
  return (_swLazyP[g] = new Promise((ok, fehl) => {
    const s = document.createElement("script");
    s.src = SW_LAZY_BASE + SW_LAZY[g];
    s.onload = () => ok();
    s.onerror = () => { delete _swLazyP[g]; s.remove(); fehl(new Error("Nachladen fehlgeschlagen: " + g)); };
    document.head.appendChild(s);
  }));
}

/* Methoden-Paket (N6.1b): läuft im Bereich dieser Datei, damit die Methoden alle Hilfsfunktionen und Konstanten sehen.
   Geladen wird es im Leerlauf kurz nach dem Start; wird eine Methode früher gebraucht, holt der Platzhalter es sofort.
   N6.4b: Das Paket besteht aus Häppchen (Trenner //@@TEIL@@). Im Leerlauf läuft je Leerlauf-Phase ein Häppchen, damit langsame
   Geräte nicht für eine Sekunde einfrieren. Braucht jemand vorher eine Methode, laufen die restlichen Häppchen sofort. */
function swLazyEval(code, name) { return eval(code + "\n//# sourceURL=" + name); }
const SW_TEIL = "\n//@@TEIL@@\n";
let _swMethodenP = null, _swTeile = null, _swFertig = null;
function _swTeilLauf() { const n = _swTeile.length; swLazyEval(_swTeile.shift(), "lazy/" + SW_LAZY.methoden + "#" + n); }
function _swAbschluss() { _swTeile = null; swLazyMeldung("sw-lazy"); if (_swFertig) { const f = _swFertig; _swFertig = null; f(); } }
function swMethoden() {
  if (swLazyDa("methoden")) return Promise.resolve();
  if (_swMethodenP) return _swMethodenP;
  return (_swMethodenP = fetch(SW_LAZY_BASE + SW_LAZY.methoden).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
    .then((c) => new Promise((ok) => {
      if (swLazyDa("methoden")) { ok(); return; }
      _swTeile = c.split(SW_TEIL); _swFertig = ok;
      const idle = (f) => (globalThis.requestIdleCallback ? requestIdleCallback(f, { timeout: 1000 }) : setTimeout(f, 16));
      const schritt = () => { if (!_swTeile) return; _swTeilLauf(); if (_swTeile.length) idle(schritt); else _swAbschluss(); };
      schritt();
    }), (e) => { _swMethodenP = null; if (/HTTP 404/.test(String(e && e.message))) swLazyMeldung("sw-lazy-fehlt"); throw e; }));
}
function swMethodenSync() {
  if (swLazyDa("methoden")) return;
  if (_swTeile) { while (_swTeile.length) _swTeilLauf(); _swAbschluss(); return; }   /* schon geholt, Häppchen laufen noch: Rest sofort */
  const x = new XMLHttpRequest();
  x.open("GET", SW_LAZY_BASE + SW_LAZY.methoden, false);
  x.send();
  if (x.status !== 200) { if (x.status === 404) swLazyMeldung("sw-lazy-fehlt"); throw new Error("Nachladen fehlgeschlagen: methoden (HTTP " + x.status + ")"); }
  _swTeile = x.responseText.split(SW_TEIL);
  while (_swTeile.length) _swTeilLauf();
  _swAbschluss();
}
/* sw-lazy: Paket ist da (Stile ergänzen). sw-lazy-fehlt: Paket gibt es nicht mehr – meist läuft noch die Seite von vor einem Update. */
function swLazyMeldung(n) { try { window.dispatchEvent(new Event(n)); } catch (_) { /* egal */ } }
(function () {
  if (globalThis.__swKeinVorladen) return;
  const los = () => { swMethoden().catch(() => setTimeout(los, 5000)); };
  setTimeout(() => { if (globalThis.requestIdleCallback) requestIdleCallback(los, { timeout: 4000 }); else los(); }, 1500);
})();
const COLORS = ["#2dd4bf", "#f59e0b", "#a78bfa", "#f472b6", "#60a5fa", "#a3e635"];
const DEF_ACC = "#2dd4bf";
const ACCENTS = ["#2dd4bf", "#38bdf8", "#60a5fa", "#a78bfa", "#f472b6", "#fb7185", "#f59e0b", "#a3e635"];
const ROOM_COLORS = ["#2dd4bf", "#f59e0b", "#a78bfa", "#f472b6", "#60a5fa", "#a3e635", "#ef4444", "#fb923c", "#22c55e", "#38bdf8", "#c084fc", "#94a3b8"];
const HEX = /^#[0-9a-f]{6}$/i;
const onColor = (hex) => { const n = parseInt(hex.slice(1), 16), l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; return l > 0.6 ? "#06201e" : "#ffffff"; };
const WX = { sunny: ["sun", "Sonnig"], "clear-night": ["moon", "Klare Nacht"], partlycloudy: ["partly", "Leicht bewölkt"], cloudy: ["cloud", "Bewölkt"], rainy: ["rain", "Regen"], pouring: ["rain", "Starkregen"], snowy: ["snow", "Schnee"], "snowy-rainy": ["snow", "Schneeregen"], fog: ["fog", "Nebel"], hail: ["snow", "Hagel"], lightning: ["bolt", "Gewitter"], "lightning-rainy": ["bolt", "Gewitter mit Regen"], windy: ["windy", "Windig"], "windy-variant": ["windy", "Windig"], exceptional: ["info", "Ausnahmewetter"] };
const HERO_MODES = [["standard", "Standard"], ["time", "Tageszeit"], ["season", "Jahreszeit"], ["weather", "Wetter"]];
const HERO_SLOTS = { time: [["night", "Nacht"], ["sunrise", "Sonnenaufgang"], ["day", "Tag"], ["sunset", "Sonnenuntergang"]], season: [["spring", "Frühling"], ["summer", "Sommer"], ["autumn", "Herbst"], ["winter", "Winter"]], weather: [["sunny", "Sonnig"], ["clear-night", "Klare Nacht"], ["partlycloudy", "Teils bewölkt"], ["cloudy", "Bewölkt"], ["rainy", "Regen"], ["pouring", "Starkregen"], ["snowy", "Schnee"], ["fog", "Nebel"], ["lightning", "Gewitter"]] };
const MODE = {
  regelung_aktiv: { t: "Regelung aktiv", c: "green" },
  heizung_pausiert: { t: "Heizung pausiert", c: "amber" },
  nur_fenstermeldung: { t: "Heizung aus · nur Fenstermeldung", c: "slate" },
  regelung_aus: { t: "Regelung deaktiviert", c: "gray" },
};
const SPN_MAIL = "support@stromwaerme.dev";
const SUPPORT_MAIL = "support@stromwaerme.dev";
const BL_SPONSOR_DAYS = 3;  // Testversionen: Sponsor Max sofort, Sponsoren so viele Tage nach Erscheinen
const LOGO_URL = "/fenster_heizung_static/logo.png", ICON_URL = "/fenster_heizung_static/icon.png", PRODUCT = "Strom & Wärme";
const FUELS = {
  erdgas: { short: "Gas", label: "m³ Gas", noun: "Gasersparnis" },
  heizoel: { short: "Heizöl", label: "l Heizöl", noun: "Heizölersparnis" },
  fluessiggas: { short: "Flüssiggas", label: "l Flüssiggas", noun: "Flüssiggasersparnis" },
  pellets: { short: "Pellets", label: "kg Pellets", noun: "Pelletersparnis" },
  strom: { short: "Strom", label: "kWh Strom", noun: "Stromersparnis" },
};
const MIXED = { short: "Heizenergie", label: "kWh Heizenergie", unit: "kWh", noun: "Ersparnis" };
const unitOf = (f) => (f.unit || f.label.split(" ")[0]);
const GROUP_ICONS = ["layers", "home", "bed", "sofa", "desk"];
const BLOCKS = { hero: "Kopfkarte", presence: "Anwesenheit", tiles: "Kennzahlen", chart: "Diagramm", pv: "PV-Heizer", rooms: "Räume" };
const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const DAYS_LONG = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const wwTm = (s) => { const [h, m] = String(s || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const wwFmt = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const wwCol = (t) => (t == null ? "#64748b" : t < 30 ? "#3b82f6" : t < 40 ? "#38bdf8" : t < 48 ? "#2dd4bf" : t < 55 ? "#fbbf24" : t < 60 ? "#fb923c" : "#ef4444");
const WW_DEF = { size: 300, target: 55, day: null, boost: false, circ5: false, away: false,
  ent: { top: "", mid: "", bot: "", src: "", rod: "", pump: "", ret: "", trig: "" },
  heat: { low: 42, wd: [{ from: "05:00", to: "07:30", temp: 55 }, { from: "16:30", to: "21:30", temp: 55 }], we: [{ from: "07:00", to: "10:00", temp: 55 }, { from: "17:00", to: "21:30", temp: 55 }] },
  circ: { mode: "plan", ret_max: 45, run: 3, on: 3, every: 30, wd: [{ from: "05:30", to: "08:00" }, { from: "17:00", to: "21:30" }], we: [{ from: "07:00", to: "10:30" }, { from: "17:00", to: "21:30" }] },
  leg: { on: true, day: 5, time: "03:00", temp: 60, hold: 20, last: null },
  pv: { on: true, min: 1800, max: 62, watt: 2000 } };
const MODS = [{ id: "fh", n: 1, name: "Fenster & Heizung", short: "Fenster & Heizung", icon: "windowOpen", tag: "Smarte Fenster- und Heizungssteuerung" }, { id: "ww", n: 2, name: "Warmwasser & Zirkulation", short: "Warmwasser", icon: "boiler", tag: "Speicher, Zirkulation und Legionellenschutz" }, { id: "en", n: 3, name: "Energie-Übersicht", short: "Energie", icon: "energy", tag: "Heizung, Strom und PV im Überblick" }, { id: "gs", n: 4, name: "Gerätestrom", short: "Gerätestrom", icon: "laundry", tag: "Woher der Strom kommt und was er kostet" }, { id: "lu", n: 5, name: "Lüftung & Raumluft", short: "Lüftung", icon: "fan", tag: "KWL, CO₂ und Feuchte", beta: true }, { id: "rb", n: 6, name: "Rollläden & Beschattung", short: "Rollläden", icon: "blinds", tag: "Sonnenstand, Hitzeschutz und Heizbedarf", beta: true }, { id: "wp", n: 7, name: "Wärmepumpe", short: "Wärmepumpe", icon: "heatpump", tag: "Laufzeit, Takten und Abtauen", beta: true }, { id: "ev", n: 8, name: "Elektroauto & Wallbox", short: "E-Auto", icon: "car", tag: "Laden mit Sonne und nach Preis – go-e und andere Wallboxen", beta: true }, { id: "wx", n: 9, name: "Wetter & Warnungen", short: "Wetter", icon: "alert", tag: "Unwetter-, Sturm- und Frostwarnungen mit Aktionen", beta: true }, { id: "ga", n: 10, name: "Garten & Bewässerung", short: "Garten", icon: "plant", tag: "Regenprognose, Zisterne und Bewässerung bei PV-Überschuss", beta: true }, { id: "sf", n: 11, name: "Rauch- & Sicherheitsmelder", short: "Sicherheit", icon: "shield", tag: "Melder, Batteriestände und Alarme im Überblick", beta: true }, { id: "pl", n: 12, name: "Pool & Sauna", short: "Pool & Sauna", icon: "wave", tag: "Pumpe und Heizung nach PV-Überschuss und Strompreis", beta: true }, { id: "bt", n: 13, name: "Batteriespeicher-Planung", short: "Batterie", icon: "energy", tag: "Modi, Zeitplan und Ladestand-Grenzen", beta: true }, { id: "dt", n: 14, name: "Dynamischer Stromtarif", short: "Stromtarif", icon: "chart", tag: "Preise heute und morgen, in Viertelstunden, und günstigste Zeiten", beta: true }, { id: "wa", n: 15, name: "Wartung & Erinnerungen", short: "Wartung", icon: "tools", tag: "Schornsteinfeger, Filter, Termine und Betriebsstunden", beta: true }, { id: "sp", n: 16, name: "Solar-Prognose", short: "Prognose", icon: "sun", tag: "Ertrag heute und morgen, Prognose gegen tatsächlich", beta: true }, { id: "ef", n: 19, name: "Hausfluss", short: "Hausfluss", icon: "energy", tag: "Dein Haus als Fluss-Bild: Solar, Netz, Akku und Verbraucher", beta: true, sponsor: true }];
const PK_HINT = { pv: /solar|pv|photovolt|erzeug|wechselrichter|inverter/i, grid: /netz|grid|einspeis|bezug|zähler|meter/i, bchg: /lad|charge|zufuhr|input/i, bdis: /entlad|discharge|abgabe|output/i, house: /haus|house|verbrauch|load|consum/i, bat: /batter|speicher|akku/i, pve: /solar|pv|ertrag|yield|produc|erzeug/i, pv2: /balkon|plug|mikro|solar|pv|erzeug/i, pve2: /balkon|plug|mikro|ertrag|yield|produc|solar|pv/i, imp: /bezug|import|from.?grid|consum|netz/i, exp: /einspeis|export|feed|to.?grid/i,
  top: /oben|top|warmwasser|speicher|boiler/i, mid: /mitte|mid|warmwasser|speicher|boiler/i, bot: /unten|bot|warmwasser|speicher|boiler/i, ret: /rücklauf|ruecklauf|return|zirkul/i, pump: /zirkul|pumpe|pump/i, src: /heiz|kessel|wärmepumpe|puffer|ventil/i, rod: /heizstab|stab|rod|boiler/i, trig: /taster|bewegung|button|trigger|motion/i, outdoor: /außen|aussen|outdoor|outside/i, hum: /feucht|humid/i, heater: /heiz|elektro|heater/i };
/* Schrittweite der Achse: 1, 2, 5 × 10^n, höchstens 5 Linien (auch bei sehr großen Werten) */
const enStep = (mx) => { const raw = Math.max(mx, 1) / 4, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
const WW_ON = ["on", "heat", "heating", "performance", "eco", "electric", "gas", "heat_pump", "high_demand"];
const EN_UNIT_E = { Wh: 0.001, kWh: 1, MWh: 1000 }, EN_UNIT_P = { W: 1, kW: 1000, MW: 1e6 };
/* Modul 4: Gerätetypen (Symbol, Startschwelle W, Ende nach min) und Farben wie in Modul 3 */
/* Modul 1: Standardwerte eines Messraums (Raum nur mit Temperatur und Luftfeuchte) */
const MS_DEF = { parts: ["mess"], loc: "in", temp: "", hum: "", bat: "", mm: true, dew: false, mold: false, t_lo: 18, t_hi: 24, h_lo: 40, h_hi: 60, stale: 60 };
const GS_MAX = 15; /* Modul 4: höchstens so viele Geräte (Backend: MAX_DEVICES) */
const GS_TYP = { wasch: { n: "Waschmaschine", i: "laundry", thr: 5, end: 15 }, trockner: { n: "Trockner", i: "windy", thr: 50, end: 5 }, spuel: { n: "Spülmaschine", i: "dining", thr: 5, end: 30 }, kuehl: { n: "Kühlschrank", i: "fridge", thr: 20, end: 5 }, ofen: { n: "Herd & Backofen", i: "pot", thr: 100, end: 10 }, pool: { n: "Pool & Pumpe", i: "wave", thr: 50, end: 5 }, pc: { n: "Computer", i: "gamepad", thr: 30, end: 5 }, tv: { n: "Fernseher", i: "tv", thr: 20, end: 5 }, werk: { n: "Werkstatt", i: "tools", thr: 50, end: 5 }, sonst: { n: "Gerät", i: "bolt", thr: 20, end: 5 },
  /* 2026.11.3b34: Küchen- und Hausgeräte */
  kmasch: { n: "Küchenmaschine", d: "z. B. Thermomix", i: "kbot", thr: 10, end: 3 }, kochst: { n: "Kochstation", d: "mit Rührarm, z. B. Cookit", i: "kstation", thr: 10, end: 3 },
  mikro: { n: "Mikrowelle", i: "microwave", thr: 50, end: 1 }, kaffee: { n: "Kaffeemaschine", i: "coffee", thr: 30, end: 2 }, kocher: { n: "Wasserkocher", i: "kettle", thr: 200, end: 1 },
  airfryer: { n: "Heißluftfritteuse", i: "airfryer", thr: 100, end: 2 }, gefrier: { n: "Gefriergerät", i: "freezer", thr: 20, end: 5 }, sauger: { n: "Saugroboter & Sauger", i: "vacuum", thr: 15, end: 3 },
  buegel: { n: "Bügeleisen", i: "iron", thr: 100, end: 3 }, klima: { n: "Klimagerät", i: "aircon", thr: 50, end: 5 }, heiz: { n: "Heizlüfter", i: "heaterI", thr: 100, end: 3 },
  ebike: { n: "E-Bike-Akku", i: "bike", thr: 10, end: 5 }, aqua: { n: "Aquarium", i: "fish", thr: 5, end: 30 } };
/* Gruppen im Typ-Wähler (Modul 4 → Geräte) */
const GS_GRP = [["Waschen & Pflege", ["wasch", "trockner", "buegel", "sauger"]], ["Küche", ["kmasch", "kochst", "ofen", "mikro", "airfryer", "kaffee", "kocher", "spuel"]], ["Kühlen", ["kuehl", "gefrier"]], ["Haus & Klima", ["klima", "heiz", "pool", "aqua"]], ["Technik & Freizeit", ["pc", "tv", "ebike", "werk"]], ["Sonstiges", ["sonst"]]];
const GS_COL = ["#fbbf24", "#34d399", "#f87171"], GS_SRC = ["Solar", "Batterie", "Netz"], GS_RANGES = ["day", "week", "month", "year"];
const EN_RANGES = ["day", "week", "month", "year"];
const EN_DEF = { on: true, range: "day", sign: "", bsign: "charge", bmode: "one", pvn: "", pv2n: "", batn: "", bcap: 0, bats: [], ent: { pv: "", grid: "", house: "", bat: "", bchg: "", bdis: "", pve: "", pv2: "", pve2: "", imp: "", exp: "" } };
/* Einstellungen je Modul: neue Module tragen sich hier ein und erscheinen automatisch auf der Einstellungsseite */
/* Reifegrad der Module: dev = Beispielseite, vorab = Vorabversion (echte Daten, noch nicht endgültig), beta = zum Testen */
const MOD_HOME = { id: "st", n: 0, name: "Start", short: "Start", icon: "home", tag: "Der Überblick über dein Zuhause", start: true };
const HZ_NAMES = { zuhause: "Zuhause", wetter: "Wetter", personen: "Personen", hinweise: "Hinweise", alarm: "Alarm", energie: "Energie", muell: "Müllabfuhr", hausfluss: "Hausfluss" };
const HZ_WIDE = ["zuhause", "energie"];
const HZ_BUBS = ["wetter", "personen", "alarm", "solar", "batterie", "auto", "fenster", "muell", "warmwasser", "preis", "hinweise"];
const HZ_BUB_DEF = ["wetter", "personen", "alarm", "solar", "batterie", "auto", "fenster", "muell"];
const HZ_BUB_N = { wetter: ["Wetter", "Außentemperatur und Wetterlage", "cloud"], personen: ["Personen zu Hause", "Anzahl der Personen daheim", "users"], alarm: ["Alarm", "Zustand der Alarmanlage", "shield"], solar: ["Solar jetzt", "Leistung der PV-Anlage", "sun"], batterie: ["Batterie", "Ladestand des Speichers", "bolt"], auto: ["E-Auto", "Ladestand und ob es lädt", "car"], fenster: ["Offene Fenster", "Anzahl offener Fenster", "windowOpen"], muell: ["Nächste Müllabfuhr", "nur wenn Modul 17 an ist", "trash"], warmwasser: ["Warmwasser", "Temperatur im Speicher", "drop"], preis: ["Strompreis", "Preis aus Modul 3", "chart"], hinweise: ["Hinweise", "Anzahl der Hinweise", "info"] };
const MOD_MU = { id: "mu", n: 17, name: "Müllabfuhr", short: "Müllabfuhr", icon: "trash", tag: "Abholtermine, Tonnen-Ampel und Erinnerung", lab: true };
/* Modul 0 · Haus & Grundriss (Build 1): gemeinsamer Bauplan, vor Modul 1 in der Leiste */
const MOD_GR = { id: "gr", n: 0, num0: true, name: "Haus & Grundriss", short: "Haus & Grundriss", icon: "home", tag: "Ein Bauplan für alle Module", stage: "beta" };
/* Modul 23 · Musik (v0.1): Neubau ohne Music Assistant, nur im Tablet-Modus sichtbar (tablet: true), eingerichtet im Musik-Backend */
const MOD_MK = { id: "mk", n: 23, name: "Musik", short: "Musik", icon: "music", tag: "Musik im ganzen Haus – eigener Musik-Kern mit AirPlay", stage: "dev", tablet: true };
const MK_BACKEND = "/strom-waerme-musik";
const MOD_LI = { id: "li", n: 18, name: "Licht & Lampen", short: "Licht", icon: "lamp", tag: "Lampen schalten, dimmen und Szenen", lab: true };
/* Phase 3: Labs, die jetzt Addons sind (Müllabfuhr → Addon muell, Licht → Addon licht) */
const LAB_GONE = ["mm", "li"];
const MOD_ST = { ef: "stabil", sf: "stabil", sp: "stabil", ev: "stabil", wx: "stabil", dt: "stabil" };
const modSt = (m) => (!m ? "" : m.num0 || m.tablet ? m.stage || "dev" : m.addon ? m.stage || "dev" : m.beta ? MOD_ST[m.id] || "dev" : m.n >= 1 && m.n <= 4 ? "stabil" : "");
const STG = { dev: { t: "In Entwicklung", h: "In Entwicklung", c: "dvl" }, beta: { t: "Beta", h: "Beta-Version", c: "beta" }, vorab: { t: "Vorabversion", h: "Vorabversion", c: "vab" }, stabil: { t: "Stabil", h: "Stabil", c: "stb" } };
const MOD_SET = { ef: { act: "efxopen", txt: "Kacheln, Entitäten, Flussarten, Bilder und Kopfbereich" }, sp: { act: "spxopen", txt: "Prognose-Quelle und Ertragssensor für den Vergleich" }, wa: { act: "mdbeta", txt: "Termine legst du direkt in Modul 15 unter „Termine“ an – Betriebsstunden und Erinnerungen folgen" }, bt: { act: "mdbeta", txt: "Modi, Zeitplan und Ladestand-Grenzen (in Entwicklung)" }, dt: { act: "tfxopen", txt: "Preisquelle, Stufen, Endpreis, Vergleichspreis, Fenster je Gerät, Preisalarm und Daten prüfen" }, sf: { act: "sfxopen", txt: "Melderarten, Alarm-Aktionen, Batterie, Prüf-Erinnerung und Meldungen (Melder und Grundriss unter Einstellungen im Modul)" }, pl: { act: "mdbeta", txt: "Pumpe und Heizung nach Überschuss und Preis (in Entwicklung)" }, wx: { act: "wxsopen", txt: "Grenzwerte, Vorwarnung, Aktionen, Fenster-Erinnerung und Meldungen" }, ga: { act: "mdbeta", txt: "Zonen, Zeitplan, Wetter-Check und Bodenfeuchte (Beta)" }, ev: { act: "mdevset", txt: "Fahrzeuge mit eigenen Sensoren, Wallbox-Sensoren" }, gs: { act: "mdgs", txt: "Geräte, Batteriekosten, Prognose und Meldungen" }, lu: { act: "mdbeta", txt: "Raumluft-Übersicht, KWL und CO₂ (in Entwicklung)" }, rb: { act: "mdbeta", txt: "Sonnenstand, Hitzeschutz und Heizbedarf (in Entwicklung)" }, wp: { act: "mdbeta", txt: "Laufzeit, Takten und Abtauen (in Entwicklung)" }, fh: { act: "fhset", txt: "Sommermodus, Wetter-Absenkung, PV-Überschuss und Preise" }, ww: { act: "mdsetup", txt: "Speicher, Wärmeerzeuger, Zirkulation, Legionellenschutz" }, en: { act: "mdensetup", txt: "Solaranlagen, Netz, Batterie, Hausverbrauch" } };
/* Elektroauto: Marken (nur als Beschriftung), Karosserieformen und Farben der Zeichnung */
/* Richtwerte: üblicher Verbrauch je Lauf in kWh für die Empfehlung „Beste Zeit“ in Modul 16 */
const SP_NEED = { washer: 1, dryer: 2, dishwasher: 1, car: 3, boiler: 1.5 };
const EV_BRANDS = ["Mercedes-Benz", "Audi", "VW", "BYD", "BMW", "Škoda", "Tesla", "Hyundai", "Kia", "Renault", "Cupra", "Seat", "Volvo", "Polestar", "Opel", "Ford", "Porsche", "Andere"];
const EV_BODIES = { limousine: "Limousine", suv: "SUV", kombi: "Kombi", kompakt: "Kompakt" };
const EV_COLORS = { blue: ["Blau", "#4f86e8", "#2f5fc4", "#152f6b", "#0a1740"], red: ["Rot", "#ef5a5a", "#c62828", "#6e1212", "#3b0a0a"], white: ["Weiß", "#ffffff", "#e5e8ee", "#aab2bf", "#6b7280"], black: ["Schwarz", "#4b5563", "#1f2937", "#0b0f14", "#000000"], silver: ["Silber", "#e5e7eb", "#b6bcc7", "#7b8494", "#4b5563"], green: ["Grün", "#4fae7a", "#2a7d52", "#12402a", "#0a2619"] };
const EV_SHAPES = {
  limousine: { tl: [296, 178], rear: 284, front: 692, wh: [372, 600], port: [308, 181], ly: 174, body: "M290 232 C286 226 284 214 284 200 C284 184 290 172 306 166 L338 158 C362 153 388 140 414 127 C432 118 452 115 474 115 L506 115 C536 115 562 134 592 156 L642 165 C668 169 688 178 692 194 C694 206 693 222 688 232 Z", glass: "M346 156 C366 152 390 140 414 128 C432 120 452 119 474 119 L506 119 C530 119 552 134 578 156 Z", gt: 119, gb: 156, gx: [350, 578], pil: 470, seams: [372, 470, 566], handles: [[434, 170], [528, 172]], mir: [586, 152] },
  suv: { tl: [286, 168], rear: 284, front: 692, wh: [372, 600], port: [308, 181], ly: 172, body: "M290 232 C286 226 284 214 284 196 C284 176 288 150 300 138 C306 130 318 124 334 121 L352 118 C360 108 372 102 392 101 L542 101 C560 101 574 118 594 144 L646 156 C672 161 690 172 692 190 C694 206 693 222 688 232 Z", glass: "M338 144 L352 122 C358 110 370 105 392 105 L542 105 C558 106 570 122 588 144 Z", gt: 105, gb: 144, gx: [340, 588], pil: 470, seams: [372, 470, 570], handles: [[434, 160], [530, 162]], mir: [590, 140] },
  kombi: { tl: [288, 176], rear: 284, front: 692, wh: [372, 600], port: [308, 181], ly: 174, body: "M290 232 C286 226 284 214 284 198 C284 180 290 166 304 160 L330 154 C340 138 356 124 386 119 L544 117 C564 118 578 134 596 154 L644 162 C668 167 688 176 692 192 C694 206 693 222 688 232 Z", glass: "M336 154 C346 138 360 125 388 122 L544 121 C560 122 574 136 590 154 Z", gt: 121, gb: 154, gx: [340, 590], pil: 472, seams: [384, 472, 568], handles: [[432, 168], [530, 170]], mir: [588, 150] },
  kompakt: { tl: [324, 176], rear: 314, front: 660, wh: [386, 584], port: [336, 181], ly: 174, body: "M320 232 C316 226 314 214 314 198 C314 180 320 164 336 158 L356 150 C364 132 380 118 406 114 L522 114 C546 114 564 130 580 148 L622 158 C646 164 660 176 660 192 C662 206 661 222 656 232 Z", glass: "M350 150 C358 134 374 121 406 118 L522 118 C540 119 554 132 570 148 Z", gt: 118, gb: 148, gx: [352, 570], pil: 464, seams: [394, 464, 548], handles: [[424, 163], [506, 165]], mir: [566, 144] } };
/* Elektroauto in HD (v0.7): allgemeine, realistischere Seitenansicht – ohne Logos und keinem echten Modell nachgebaut.
   Maßstab etwa 1 Einheit = 1,1 cm, Boden y = 253, gleiche Ansicht wie EV_SHAPES (760 × 290). Gezeichnet von _evCarHD() in 10f-modul8-optik. */
const EV_HD = {
  // R Rad, BOT Unterkante, belt Fensterlinie, roof Dach, cowl/cx Scheibenfuß, nose Bugoberkante, tail Heckkante
  limousine: { x0: 292, x1: 698, wr: 374, wf: 622, R: 31, BOT: 239, belt: 165, roof: 121, peak: 468, cx: 582, cowl: 168, nose: 186, tail: 170,
    rear: (o) => `C${o.x0} ${o.tail + 14} ${o.x0} ${o.tail + 4} ${o.x0 + 5} ${o.tail} C${o.x0 + 12} ${o.tail - 4} ${o.x0 + 34} ${o.tail - 7} ${o.x0 + 50} ${o.tail - 9} C${o.x0 + 90} ${o.tail - 16} ${o.peak - 80} ${o.roof + 2} ${o.peak} ${o.roof}` },
  kompakt: { x0: 316, x1: 694, wr: 386, wf: 624, R: 31, BOT: 239, belt: 162, roof: 114, peak: 450, cx: 574, cowl: 166, nose: 184, tail: 160,
    hd: 44, drop: 10, rear: (o) => `C${o.x0} ${o.tail + 14} ${o.x0} ${o.tail + 2} ${o.x0 + 3} ${o.tail - 6} C${o.x0 + 12} ${o.roof + 34} ${o.x0 + o.hd - 12} ${o.roof + o.drop + 4} ${o.x0 + o.hd} ${o.roof + o.drop} C${o.x0 + o.hd + 40} ${o.roof + o.drop - 6} ${o.peak - 50} ${o.roof - 1} ${o.peak} ${o.roof}` },
  kombi: { x0: 292, x1: 698, wr: 374, wf: 622, R: 31, BOT: 239, belt: 164, roof: 119, peak: 450, cx: 582, cowl: 168, nose: 186, tail: 158,
    hd: 34, drop: 6, rear: (o) => `C${o.x0} ${o.tail + 14} ${o.x0} ${o.tail + 2} ${o.x0 + 3} ${o.tail - 6} C${o.x0 + 9} ${o.roof + 28} ${o.x0 + o.hd - 10} ${o.roof + o.drop + 3} ${o.x0 + o.hd} ${o.roof + o.drop} C${o.x0 + o.hd + 60} ${o.roof + o.drop - 5} ${o.peak - 60} ${o.roof - 1} ${o.peak} ${o.roof}` },
  suv: { x0: 296, x1: 696, wr: 378, wf: 620, R: 34, BOT: 234, belt: 154, roof: 104, peak: 450, cx: 578, cowl: 158, nose: 176, tail: 150,
    hd: 32, drop: 6, clad: true, rear: (o) => `C${o.x0} ${o.tail + 16} ${o.x0} ${o.tail + 2} ${o.x0 + 3} ${o.tail - 8} C${o.x0 + 8} ${o.roof + 30} ${o.x0 + o.hd - 10} ${o.roof + o.drop + 3} ${o.x0 + o.hd} ${o.roof + o.drop} C${o.x0 + o.hd + 60} ${o.roof + o.drop - 5} ${o.peak - 60} ${o.roof - 1} ${o.peak} ${o.roof}` },
};
const MOD_SOON = [];
const TEMPLATE = [
  { days: [0, 1, 2, 3, 4], time: "05:30", temp: 21 }, { days: [0, 1, 2, 3, 4], time: "08:00", temp: 18 },
  { days: [0, 1, 2, 3, 4], time: "16:00", temp: 21 }, { days: [0, 1, 2, 3, 4], time: "22:00", temp: 17 },
  { days: [5, 6], time: "07:30", temp: 21 }, { days: [5, 6], time: "23:00", temp: 17 },
];
const roomIcon = (n) => {
  n = n.toLowerCase();
  const R = [[/ankleid/, "hanger"], [/kinder/, "baby"], [/spiel/, "blocks"], [/schlaf/, "bed"], [/gast/, "suitcase"], [/wohn|stube|living/, "sofa"], [/ess/, "dining"], [/kamin/, "fireplace"],
    [/k[üu]e?che|kitchen/, "pot"], [/vorrat|speise/, "fridge"], [/wein/, "wine"], [/wasch|hauswirt|hwr/, "laundry"], [/keller/, "crate"], [/b[üu]e?ro|arbeit|office/, "desk"],
    [/werk|hobby/, "tools"], [/fitness|sport/, "dumbbell"], [/dusche/, "shower"], [/wc|toilette|g[äa]ste-?wc/, "toilet"], [/wanne|bad/, "bath"], [/flur|diele|eingang/, "door"],
    [/trepp/, "stairs"], [/dach|speicher/, "roof"], [/balkon/, "balcony"], [/winter/, "sun"], [/terrass|garten/, "tree"], [/garage/, "car"], [/pool|schwimm|sauna/, "wave"],
    [/heiz|technik/, "radiator"], [/musik/, "music"], [/tv|medien|kino/, "tv"]];
  for (const [re, k] of R) if (re.test(n)) return k;
  return "door";
};
/* Raumluft: Taupunkt (Magnus), Wandfeuchte, Lüftungsdauer */
const esat = (t) => 6.112 * Math.exp((17.62 * t) / (243.12 + t));
const dewPt = (t, rh) => { const g = Math.log(Math.max(rh, 1) / 100) + (17.62 * t) / (243.12 + t); return (243.12 * g) / (17.62 - g); };
const absH = (t, rh) => (216.7 * ((rh / 100) * esat(t))) / (273.15 + t);
const ventMin = (to) => (to == null ? 10 : to < 5 ? 5 : to < 10 ? 8 : to < 15 ? 12 : to < 20 ? 20 : 30);
const MOLD = [["gering", "green"], ["erhöht", "amber"], ["hoch", "red"]];
function airCalc(t, rh, to, rhOut) {
  const td = dewPt(t, rh), ts = to == null ? t - 4 : to + 0.7 * (t - to);
  const rs = Math.min(100, (rh * esat(t)) / esat(ts)), lvl = rs >= 80 ? 2 : rs >= 70 ? 1 : 0;
  const dry = to == null ? true : rhOut != null ? absH(to, rhOut) < absH(t, rh) - 0.5 : to < t;
  return { td, ts, rs, lvl, dry };
}
const cdown = (since, need) => { const el = Math.max(0, (Date.now() - since) / 1000), tot = need * 60, left = Math.max(0, tot - el); return { left, pct: Math.min(100, (el / tot) * 100), txt: left > 0 ? `noch ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, "0")} Min.` : "genug gelüftet, Fenster schließen" }; };
/* Versionen (gleiche Sortierung wie im Backend): altes Schema 3.0.7.6, Datumsschema der Testversionen bis Oktober 2026 (2026.1030.0b5)
   und aktuelles Schema Jahr.Monat.Release (2026.11.1). Testversionen tragen die Nummer des kommenden Updates: 2026.11.2b1 < 2026.11.2.
   Schlüssel: Hauptnummer, Monat, Release, Tag, Zähler, Testversion */
const vnum = (a) => { const m = String(a || "0").trim().replace(/^v/i, "").match(/^([\d.]+?)(?:[bn](\d+))?$/); const n = (m ? m[1] : "0").split(".").map((x) => parseInt(x, 10) || 0); while (n.length < 4) n.push(0); n.length = 4; const b = m && m[2] !== undefined ? parseInt(m[2], 10) : Infinity;
  if (n[0] >= 2000 && n[1] > 12) return [n[0], Math.floor(n[1] / 100), 0, n[1] % 100, n[2], b];
  if (n[0] >= 2000) return [n[0], n[1], n[2], n[3], 0, b];   /* Korrektur (vierte Stelle): 2026.11.4 < 2026.11.4.1 */
  return [...n, 0, b]; };
const vbeta = (a) => /^\s*v?[\d.]+b\d+\s*$/i.test(String(a || ""));
const vnext = (a) => /^\s*v?[\d.]+[nx]\d+\s*$/i.test(String(a || ""));   /* next: Neuaufbau, nur mit Sponsor Max (2027.1.1n1); x = next2 (Neuaufbau-Zweig, intern) zählt wie next */
const vgt = (a, b) => { const x = vnum(a), y = vnum(b); for (let i = 0; i < 6; i++) { if (x[i] !== y[i]) return x[i] > y[i]; } return false; };
/* Elektroheizer mit PV-Überschuss */
const HTR = { pv: ["Heizt mit PV-Überschuss", "green"], wartet: ["Wartet auf Überschuss", "amber"], warm: ["Raum warm genug", "slate"], fenster: ["Fenster offen", "amber"], zeit: ["Außerhalb des Zeitfensters", "gray"], aus: ["Heizer pausiert", "gray"], soc: ["Batterie lädt zuerst", "amber"], frost: ["Heizt bei Frost zu", "amber"], frost_wartet: ["Wartet auf den Heizkörper", "amber"], frost_warm: ["Raum warm genug", "slate"], frost_mild: ["Draußen nicht kalt genug", "gray"], frost_pause: ["Pause", "slate"], frost_limit: ["Tageslimit erreicht", "gray"], frost_sensor: ["Raumsensor ohne Werte", "amber"], frost_aussen: ["Keine Außentemperatur", "amber"], frost_preis: ["Strom zu teuer", "gray"], frost_netz: ["Netzgrenze erreicht", "amber"], frost_abwesend: ["Aus: abwesend", "gray"], frost_heizaus: ["Aus: Heizung aus", "gray"], frost_ok: ["Bestätigung fehlt", "amber"] };
/* Zusatzheizung bei Frost: Regeln für alle Heizer; `htrOn` = der Heizer läuft (PV oder Frost) */
const FRDEF = { watt: 2000, price_on: false, price: 40 };
const htrOn = (h) => !!h && (h.status === "pv" || h.status === "frost");
const htrFrost = (h) => !!h && (h.modus === "frost" || h.modus === "both");
const WZ_STEPS = ["Willkommen", "Räume", "Fenstermeldung", "Heizung & Energie", "Luftfeuchte", "PV & Elektroheizer", "Meldungen", "Zusammenfassung"];
const DG_ROLES = { window: "Fenstersensor", thermo: "Thermostat", hum: "Luftfeuchte", rtemp: "Raumtemperatur", heater: "Elektroheizer", power: "Heizer-Leistung", pv: "PV-Einspeisung", soc: "Batterie", price: "Strompreis", feed: "Einspeisevergütung", outdoor: "Außentemperatur", heating: "Heizungs-Status" };
const num2 = (v) => (Number(v) || 0).toLocaleString("de-DE", { maximumFractionDigits: 1 });
const PVDEF = { sensor: "", sign: "export", reserve: 200, delay: 3, minrun: 10, soc_sensor: "", soc_min: 80, price: 32, feed: 8, price_mode: "fix", price_sensor: "", feed_mode: "fix", feed_sensor: "" };
const stepsOf = (h) => (Array.isArray(h.stufen) && h.stufen.length ? h.stufen : [Number(h.watt) || 0]).map(Number).filter((x) => x > 0).sort((a, b) => a - b);
const parseSteps = (t) => String(t || "").split(/[;,\s]+/).map((x) => parseInt(x, 10)).filter((x) => x > 0 && x <= 10000).sort((a, b) => a - b);
const wfmt = (w) => (w >= 1000 ? `${(w / 1000).toLocaleString("de-DE", { maximumFractionDigits: 2 })} kW` : `${Math.round(w).toLocaleString("de-DE")} W`);
const hmin = (m) => { m = Math.round(m); return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")} h` : `${m} Min.`; };
const num = (v, d = 0) => (Number(v) || 0).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---- Heizplan-Rechnung (gleiche Logik wie im Backend) ---- */
const toMin = (t) => { const [h, m] = String(t || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const fmtT = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const STOPS = [[14, [59, 130, 246]], [17, [56, 189, 248]], [19, [253, 224, 71]], [21, [245, 158, 11]], [24, [239, 68, 68]]];
const heat = (t) => {
  t = Math.min(Math.max(Number(t) || 14, 14), 24);
  let i = 0; while (i < STOPS.length - 2 && t > STOPS[i + 1][0]) i++;
  const [a, ca] = STOPS[i], [b, cb] = STOPS[i + 1], k = (t - a) / (b - a);
  return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * k)).join(",")})`;
};
const points = (entries) => (entries || []).flatMap((e) => (e.days || []).map((d) => ({ w: d * 1440 + toMin(e.time), t: Number(e.temp) }))).sort((a, b) => a.w - b.w);
const at = (pts, w) => { if (!pts.length) return null; let c = pts[pts.length - 1]; for (const p of pts) { if (p.w <= w) c = p; else break; } return c.t; };
const nextPt = (pts, w) => (pts.length ? pts.find((p) => p.w > w) || { ...pts[0], w: pts[0].w + 10080 } : null);
const segs = (pts, d) => {
  const lo = d * 1440, cuts = pts.filter((p) => p.w >= lo && p.w < lo + 1440), out = [];
  let start = 0, t = at(pts, lo);
  for (const c of cuts) { const m = c.w - lo; if (m > start) out.push({ s: start, e: m, t }); start = m; t = c.t; }
  out.push({ s: start, e: 1440, t });
  return out;
};
const nowMin = () => { const n = new Date(); return ((n.getDay() + 6) % 7) * 1440 + n.getHours() * 60 + n.getMinutes(); };
const bar = (pts, d, now) => `<div class="tlw"><div class="tl">${segs(pts, d).map((s) =>
  `<i style="width:${(s.e - s.s) / 14.4}%;background:${heat(s.t)}" title="${fmtT(s.s)}–${fmtT(s.e % 1440 || 1440)} · ${num(s.t, 1)} °C"></i>`).join("")}</div>${now != null ? `<b style="left:${(now % 1440) / 14.4}%"></b>` : ""}</div>
  <div class="tla"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>`;

const HA_PAGE = "/config/integrations/integration/fenster_heizung";
const num0 = (v) => String(v).replace(".", ",");
const barRow = (pts, d, now) => `<div class="tlw"><div class="tl">${segs(pts, d).map((s) =>
  `<i style="width:${(s.e - s.s) / 14.4}%;background:${heat(s.t)}" title="${fmtT(s.s)}–${fmtT(s.e % 1440 || 1440)} · ${num(s.t, 1)} °C"></i>`).join("")}</div>${now != null ? `<b style="left:${(now % 1440) / 14.4}%"></b>` : ""}</div>`;
/* Modul 19 Hausfluss: Bilder (Illustrationen, Emojis) und Plätze der Kacheln */
const EF_IMGS = [
  { id: 'sonne', n: 'Sonne', k: 'solar pv sonne photovoltaik erzeugung', s: '<circle cx="32" cy="32" r="11" fill="#fbbf24"/><path d="M32 6v7M32 51v7M6 32h7M51 32h7M13.6 13.6l5 5M45.4 45.4l5 5M13.6 50.4l5-5M45.4 18.6l5-5" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>' },
  { id: 'solar', n: 'Solarmodul', k: 'solar pv modul dach photovoltaik erzeugung', s: '<path d="M9 40l8-24h38l-8 24z" fill="#2563eb"/><path d="M13.5 28h39M25 16l-5 24M37 16l-3 24M49 16l-2 24" stroke="#bfdbfe" stroke-width="1.8"/><path d="M32 40v11M22 53h20" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round"/>' },
  { id: 'haus', n: 'Haus', k: 'haus gebäude zuhause verbrauch', s: '<path d="M8 31L32 11l24 20" fill="none" stroke="#f1f5f9" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><rect x="14" y="31" width="36" height="24" rx="4" fill="#7dd3fc"/><rect x="27" y="39" width="10" height="16" rx="2" fill="#0f172a"/>' },
  { id: 'akku', n: 'Akku', k: 'batterie speicher akku ladestand', s: '<rect x="7" y="19" width="45" height="27" rx="6" fill="none" stroke="#4ade80" stroke-width="4"/><rect x="53" y="28" width="5" height="10" rx="2" fill="#4ade80"/><rect x="13" y="25" width="8" height="15" rx="2" fill="#4ade80"/><rect x="24" y="25" width="8" height="15" rx="2" fill="#4ade80"/><rect x="35" y="25" width="8" height="15" rx="2" fill="#4ade80" opacity=".35"/>' },
  { id: 'auto', n: 'Auto', k: 'auto elektroauto fahrzeug laden', s: '<path d="M7 40l5-13c1-3 3-4 6-4h28c3 0 5 1 6 4l5 13v10H7z" fill="#f472b6"/><path d="M16 28h32l3 9H13z" fill="#fde7f3"/><circle cx="19" cy="50" r="6" fill="#0f172a"/><circle cx="45" cy="50" r="6" fill="#0f172a"/>' },
  { id: 'wallbox', n: 'Wallbox', k: 'wallbox ladestation auto laden', s: '<rect x="17" y="7" width="30" height="46" rx="9" fill="#e2e8f0"/><path d="M34 15l-7 11h6l-3 9 9-13h-6z" fill="#2dd4bf"/><path d="M32 53v6" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>' },
  { id: 'steckdose', n: 'Steckdose', k: 'steckdose stecker strom verbraucher', s: '<rect x="9" y="9" width="46" height="46" rx="13" fill="#f1f5f9"/><circle cx="32" cy="32" r="17" fill="#e2e8f0"/><circle cx="25.5" cy="32" r="3" fill="#0f172a"/><circle cx="38.5" cy="32" r="3" fill="#0f172a"/>' },
  { id: 'waschmaschine', n: 'Waschmaschine', k: 'waschmaschine wäsche waschen', s: '<rect x="12" y="7" width="40" height="50" rx="6" fill="#e2e8f0"/><circle cx="32" cy="36" r="14" fill="#38bdf8"/><circle cx="32" cy="36" r="8.5" fill="#bae6fd"/><circle cx="19" cy="15" r="2.5" fill="#64748b"/><rect x="26" y="13" width="20" height="4" rx="2" fill="#94a3b8"/>' },
  { id: 'trockner', n: 'Trockner', k: 'trockner wäsche trocknen', s: '<rect x="12" y="7" width="40" height="50" rx="6" fill="#e2e8f0"/><circle cx="32" cy="36" r="14" fill="#a78bfa"/><path d="M24 36a8 8 0 0 1 16 0" stroke="#ede9fe" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="19" cy="15" r="2.5" fill="#64748b"/><rect x="26" y="13" width="20" height="4" rx="2" fill="#94a3b8"/>' },
  { id: 'kuehlschrank', n: 'Kühlschrank', k: 'kühlschrank gefrierschrank kühlen', s: '<rect x="16" y="6" width="32" height="53" rx="6" fill="#e0f2fe"/><path d="M16 27h32" stroke="#7dd3fc" stroke-width="3"/><rect x="22" y="12" width="3.5" height="10" rx="1.7" fill="#64748b"/><rect x="22" y="32" width="3.5" height="15" rx="1.7" fill="#64748b"/>' },
  { id: 'wasser', n: 'Wasser', k: 'wasser tropfen wasserzähler durchfluss', s: '<path d="M32 7C22 21 16 30 16 38a16 16 0 0 0 32 0c0-8-6-17-16-31z" fill="#38bdf8"/><path d="M24 40a8 8 0 0 0 8 8" stroke="#e0f2fe" stroke-width="3" fill="none" stroke-linecap="round"/>' },
  { id: 'blitz', n: 'Blitz', k: 'blitz strom leistung energie', s: '<path d="M37 5L14 36h14l-4 23 26-33H36z" fill="#facc15"/>' },
  { id: 'heizung', n: 'Heizkörper', k: 'heizung heizkörper wärme wärmepumpe', s: '<rect x="8" y="14" width="48" height="34" rx="7" fill="#f1f5f9"/><g fill="#14b8a6"><rect x="15" y="21" width="5" height="20" rx="2.5"/><rect x="24" y="21" width="5" height="20" rx="2.5"/><rect x="33" y="21" width="5" height="20" rx="2.5"/><rect x="42" y="21" width="5" height="20" rx="2.5"/></g><circle cx="50" cy="53" r="4.5" fill="#f59e0b"/>' },
  { id: 'netz', n: 'Stromnetz', k: 'netz strommast netzbezug einspeisung zähler', s: '<path d="M32 6L20 58M32 6l12 52M25 24h14M22 38h20M12 17h40" stroke="#cbd5e1" stroke-width="3.5" stroke-linecap="round" fill="none"/>' },
  { id: 'lampe', n: 'Lampe', k: 'lampe licht beleuchtung glühbirne', s: '<path d="M32 7a17 17 0 0 0-9 31v7h18v-7a17 17 0 0 0-9-31z" fill="#fde047"/><rect x="25" y="48" width="14" height="5.5" rx="2.7" fill="#94a3b8"/>' },
];
/* Modul 19: HD-Bilder aus der Grafik-Bibliothek (05d), gespeichert als „hd:<Name>“ – v0.6 24 Bilder, v0.7 drei weitere Haus-Bilder für die Mitte */
const EF_HD = [["pvRoof", "Solar Dach", "solar pv dach modul photovoltaik sonne erzeugung"], ["balcony", "Balkon", "balkon balkonkraftwerk solar modul pv"], ["grid", "Stromnetz", "netz strommast bezug einspeisung"], ["battery", "Akku", "batterie speicher akku ladestand"],
  ["wallbox", "Wallbox", "wallbox ladestation laden"], ["car", "Auto", "auto elektroauto fahrzeug"], ["house", "Haus", "haus gebäude zuhause verbrauch"], ["houseGarage", "Haus mit Garage", "haus garage gebäude zuhause"], ["flat", "Wohnung", "wohnung mehrfamilienhaus etage miete"], ["bungalow", "Bungalow", "bungalow flachbau haus eben"], ["boiler", "Warmwasser", "warmwasser boiler speicher wasser"],
  ["radiator", "Heizkörper", "heizkörper heizung wärme"], ["heatpump", "Wärmepumpe", "wärmepumpe heizung klima"], ["heater", "Elektroheizer", "elektroheizer heizlüfter heizgerät"], ["washer", "Waschmaschine", "waschmaschine wäsche waschen"],
  ["dryer", "Trockner", "trockner wäsche trocknen"], ["dishwasher", "Spülmaschine", "spülmaschine geschirr"], ["fridge", "Kühlschrank", "kühlschrank kühlgerät gefrier"], ["oven", "Herd / Küche", "herd küche ofen thermomix kochen"],
  ["pool", "Pool / Pumpe", "pool poolpumpe pumpe schwimmbad"], ["lamp", "Licht", "licht lampe beleuchtung"], ["pc", "PC / Server", "computer pc rechner server"], ["plug", "Steckdose", "steckdose stecker gerät verbraucher"],
  ["dehumid", "Entfeuchter", "entfeuchter luftentfeuchter feuchte"], ["forecast", "Prognose", "prognose solarprognose vorhersage"], ["price", "Strompreis", "strompreis preis tarif tibber"], ["euro", "Kosten", "kosten euro geld"]];
const EF_EMO = [
  ['☀️', 'Sonne', 'solar'], ['🌤️', 'Wolkig', 'sonne wolke wetter'], ['🔌', 'Stecker', 'steckdose strom'], ['🫧', 'Seifenblasen', 'waschmaschine wäsche'], ['🌀', 'Wirbel', 'trockner'],
  ['🧊', 'Eiswürfel', 'kühlschrank kühlen'], ['🚰', 'Wasserhahn', 'wasser'], ['🚗', 'Auto', 'fahrzeug'], ['🔋', 'Batterie', 'akku speicher'], ['🏠', 'Haus', 'gebäude'],
  ['⚡', 'Blitz', 'strom energie'], ['💡', 'Glühbirne', 'lampe licht'], ['🔥', 'Feuer', 'heizung gas flamme'], ['❄️', 'Schneeflocke', 'kälte klima kühlen'], ['🌡️', 'Thermometer', 'temperatur'],
  ['💧', 'Tropfen', 'wasser'], ['🍳', 'Pfanne', 'herd kochen'], ['🍽️', 'Teller', 'spülmaschine geschirr'], ['🧺', 'Wäschekorb', 'wäsche'], ['📺', 'Fernseher', 'tv'],
  ['💻', 'Laptop', 'computer büro'], ['🖥️', 'Monitor', 'computer pc'], ['🎮', 'Spielkonsole', 'gaming'], ['🛁', 'Badewanne', 'bad'], ['🚿', 'Dusche', 'bad warmwasser'],
  ['🪟', 'Fenster', ''], ['🚪', 'Tür', ''], ['🛏️', 'Bett', 'schlafzimmer'], ['🛋️', 'Sofa', 'wohnzimmer'], ['🌱', 'Pflanze', 'garten bewässerung'],
  ['🏊', 'Schwimmbad', 'pool pumpe'], ['🚲', 'Fahrrad', 'ebike'], ['🌬️', 'Wind', 'lüftung ventilator'], ['🔆', 'Helligkeit', 'licht'], ['🏭', 'Fabrik', 'industrie werkstatt'],
];
const EF_POS = {
  top_1: [2, 1, "supply", "#facc15", "Oben 1"], top_2: [3, 1, "supply", "#fbbf24", "Oben 2"],
  left_1: [1, 2, "consume", "#f97316", "Links 1"], left_2: [1, 3, "consume", "#38bdf8", "Links 2"], left_3: [1, 4, "consume", "#a78bfa", "Links 3"], left_4: [1, 5, "consume", "#fb7185", "Links 4"],
  right_1: [4, 2, "consume", "#38bdf8", "Rechts 1"], right_2: [4, 3, "consume", "#2dd4bf", "Rechts 2"], right_3: [4, 4, "consume", "#f472b6", "Rechts 3"], right_4: [4, 5, "consume", "#facc15", "Rechts 4"],
  bottom: [2, 6, "consume", "#4ade80", "Unten 1"], bottom_2: [3, 6, "consume", "#22d3ee", "Unten 2"],
};
const EF_SIDES = [["top", "Oben"], ["bottom", "Unten"], ["left", "Links"], ["right", "Rechts"]];
const EF_COLORS = ["#facc15", "#f97316", "#38bdf8", "#a78bfa", "#2dd4bf", "#f472b6", "#4ade80"];
/* Modul 19 v0.7: Herkunfts-Ring am Haus – Farben wie die Herkunft in Modul 4 (GX_SRC), dazu „Sonstige“ */
const EF_ST_RE = /^(sensor|binary_sensor|switch|select|input_select|input_boolean|climate|vacuum|water_heater|fan|light|media_player|lawn_mower)\.[a-z0-9_]+$/;  /* Status-Punkt */
const EF_THEMES = [["nacht", "Nachtglas", "Türkiser Schimmer hinter dem Haus"], ["plan", "Blaupause", "Raster wie ein Bauplan"], ["sterne", "Sternenhimmel", "Für die Nacht und das Ruhebild"], ["garten", "Haus im Garten", "Himmel und Wiese wie in Modul 1/3"]];
const EF_TPL = [["efh", "house", "Einfamilienhaus mit PV und Akku", "Solar, Netz, Akku, Warmwasser, Waschmaschine"], ["flat", "flat", "Wohnung mit Balkonkraftwerk", "Balkon, Netz, Kühlschrank, PC, Steckdose"], ["ev", "car", "Mit E-Auto", "Solar, Netz, Akku, Wallbox, Auto"]];  /* W2 Vorlagen */
const EF_MIX = [["pv", "Solar", "#fbbf24"], ["bat", "Akku", "#34d399"], ["net", "Netz", "#f87171"], ["oth", "Sonstige", "#94a3b8"]];
const EF_FLOWS = [["consume", "Verbraucht", "Energie fließt vom Haus zur Kachel"], ["supply", "Liefert", "Energie fließt von der Kachel ins Haus, zum Beispiel Solar"], ["both", "Beides, ein Sensor", "Netz oder Akku mit Vorzeichen: positiv = zur Kachel"], ["split", "Beides, zwei Sensoren", "Zum Beispiel Bezug und Einspeisung getrennt"]];
/* Logos der Modul-Banner: Linien-Symbole, class="f" füllt halbtransparent */
const MOD_ART = {
  fh: `<rect x="8" y="8" width="34" height="32" rx="4"/><path d="M25 8v32M8 24h34"/><path d="M8 48h30M12 44v10M19 44v10M26 44v10M33 44v10"/><path d="M52 58c-5 0-8-3-8-7 0-5 5-7 5-12 4 3 11 7 11 12 0 4-4 7-8 7z" class="f"/>`,
  ww: `<rect x="18" y="6" width="28" height="46" rx="12" class="f"/><path d="M23 28c3-3 6 3 9 0s6 3 9 0M23 37c3-3 6 3 9 0s6 3 9 0"/><path d="M32 52v6M24 58h16"/><path d="M46 18h6v10"/>`,
  en: `<path d="M6 32 32 9l26 23"/><path d="M12 28v26h40V28"/><path d="M35 22 25 38h8l-3 12 11-16h-8z" class="f"/>`,
  gs: `<rect x="10" y="6" width="44" height="52" rx="7"/><path d="M10 18h44"/><circle cx="32" cy="38" r="13" class="f"/><circle cx="32" cy="38" r="6"/><circle cx="19" cy="12" r="1.6"/><circle cx="26" cy="12" r="1.6"/>`,
  ev: `<path d="M5 40l6-14c1-3 4-5 7-5h22c3 0 5 1 7 3l9 12c1 1 2 3 2 5v4H5z" class="f"/><circle cx="19" cy="46" r="6"/><circle cx="46" cy="46" r="6"/><path d="M31 8l-5 9h7l-4 9"/>`,
  wx: `<circle cx="22" cy="20" r="8" class="f"/><path d="M22 4v4M8 20H4M10 8l3 3M34 8l-3 3"/><path d="M18 54a11 11 0 0 1 1-21 15 15 0 0 1 29 5 8 8 0 0 1 0 16z" class="f"/>`,
  ga: `<path d="M20 58h24l-3-16H23z" class="f"/><path d="M32 42V22"/><path d="M32 32c-11 0-15-7-15-16 9 0 15 5 15 16z"/><path d="M32 27c9 0 13-5 13-12-8 0-13 5-13 12z"/><path d="M52 12c-3 4-4 6-4 8a4 4 0 0 0 8 0c0-2-1-4-4-8z"/>`,
  sf: `<path d="M32 5 9 14v17c0 14 9 22 23 28 14-6 23-14 23-28V14z" class="f"/><path d="M21 32l8 8 15-17"/>`,
  pl: `<circle cx="46" cy="16" r="7" class="f"/><path d="M6 36c6-6 10 6 16 0s10 6 16 0 10 6 16 0"/><path d="M6 48c6-6 10 6 16 0s10 6 16 0 10 6 16 0"/><path d="M10 30c0-9 3-14 8-14s8 5 8 14"/>`,
  bt: `<rect x="6" y="18" width="46" height="28" rx="6" class="f"/><path d="M56 28v8"/><path d="M31 23l-8 11h7l-3 9 10-12h-7z"/>`,
  dt: `<path d="M8 8v48h50"/><path d="M14 44l12-14 10 8 12-20 8 6"/><circle cx="26" cy="30" r="2.4"/><circle cx="36" cy="38" r="2.4"/><circle cx="48" cy="18" r="2.4"/>`,
  wa: `<path d="M40 8a12 12 0 0 0-10 17L8 47l9 9 22-22a12 12 0 0 0 17-11l-8 8-7-2-2-7 8-8z" class="f"/>`,
  sp: `<circle cx="22" cy="20" r="8" class="f"/><path d="M22 4v4M22 32v4M6 20h4M34 20h4M11 9l3 3M33 9l-3 3M11 31l3-3"/><path d="M34 56V42M44 56V34M54 56V24M30 58h28"/>`,
  lu: `<circle cx="32" cy="32" r="5" class="f"/><path d="M32 27c-3-9-1-18 8-19 4 5 1 15-8 19zM37 32c9-3 18-1 19 8-5 4-15 1-19-8zM32 37c3 9 1 18-8 19-4-5-1-15 8-19zM27 32c-9 3-18 1-19-8 5-4 15-1 19 8z"/>`,
  rb: `<rect x="8" y="6" width="48" height="8" rx="3" class="f"/><path d="M12 14v34M52 14v34M12 22h40M12 30h40M12 38h40"/><path d="M32 38v14"/><rect x="28" y="52" width="8" height="6" rx="2"/>`,
  wp: `<rect x="6" y="14" width="52" height="38" rx="7" class="f"/><circle cx="26" cy="33" r="10"/><path d="M26 25v16M18 33h16"/><path d="M46 24v18M52 28v10"/>`,
  mu: `<path d="M14 18h36l-3 38H17z" class="f"/><path d="M10 18h44M24 18v-6h16v6"/><path d="M25 28v20M32 28v20M39 28v20"/>`,
  li: `<path d="M20 10h24l5 24H15z" class="f"/><path d="M32 34v16M22 56h20M26 50h12"/><path d="M8 18l4 3M56 18l-4 3M32 2v4"/>`,
  ef: `<path d="M18 30 32 18l14 12v16H18z" class="f"/><path d="M26 46V36h12v10"/><path d="M4 32h8M8 28l4 4-4 4M60 32h-8M56 28l-4 4 4 4"/><circle cx="32" cy="8" r="4"/><path d="M32 12v3"/>`,
};
/* Modul 10 (Konzeptseite): Reiter, Bilder und Markierungen. Positionen in Prozent des Bildes. */
const GA_IMG = "/fenster_heizung_static/img/";
const LAB_IMG = { lx: "Zwei Räume mit „Lüften lohnt“, einer mit „Warten“", ae: "Autarkie-Anteil für heute mit Solarertrag und Verbrauch", wl: "Ampel für Wäsche-Wetter mit Luftfeuchte, Wind und Regen", vh: "Räume mit früherem Start des Heizplans", dz: "Erkannte Duschzeiten über den Tag", ld: "Lauf wandert auf den sonnigeren Tag", lk: "Ziel-Ladestand nach langem Kalendertermin", mm: "Tonnen-Ampel mit den nächsten Abholungen", sb: "Runde Kurzinfos auf der Startseite", st: "Spartipp mit Gerät und bester Sonnenzeit", li: "Lampen nach Räumen mit Szenenknöpfen", ef: "Haus in der Mitte mit Kacheln und Flusslinien", tg: "Angelernte Tags mit Aktion und Protokoll" };
const WA_TABS = [["t", "Termine"], ["a", "Liste"], ["b", "Jahresband"], ["c", "Anlagen"], ["d", "Heft"], ["e", "Modul 11"], ["fp", "Fahrplan"]];
const WA_PINS = {
  a: { img: "wa-a.jpg", t: "Fälligkeitsliste", alt: "Überfällige und bald fällige Termine links, spätere rechts, mit Ampelfarben", pins: [
    [50, 12, "Zähler oben", "Überfällig, in 30 Tagen fällig, später und was dieses Jahr erledigt wurde. Die Zahlen sind der schnelle Blick, ohne zu scrollen."],
    [44, 41, "Termin mit Ampel", "Rot ist überfällig, Orange in den nächsten 30 Tagen, Grün später. Unter dem Namen stehen Abstand und letztes Datum."],
    [54, 41, "Erledigt-Knopf", "Ein Tipp setzt das Datum auf heute. Der nächste Termin rechnet sich aus dem Abstand, zum Beispiel alle 3 Monate."],
    [25, 80, "Aufdruck „Aus Modul 11“", "Termine, die aus einem anderen Modul kommen, tragen den Aufdruck. Sie lassen sich dort und hier abhaken."],
    [79, 33, "Später", "Alles, was nicht drängt, steht in einer eigenen Spalte. Auch Zähler wie die Wärmepumpe nach Betriebsstunden."],
    [79, 84, "Hinweis", "Der Erledigt-Knopf ist der einzige Handgriff im Alltag."]] },
  b: { img: "wa-b.jpg", t: "Jahresband", alt: "Alle Termine der nächsten 12 Monate als Zeitstrahl mit einem Punkt pro Termin", pins: [
    [50, 36, "Zeitstrahl", "Die nächsten 12 Monate auf einen Blick. Die senkrechte Linie ist heute. So siehst du, wann viel auf einmal ansteht."],
    [8, 34, "Punkt pro Termin", "Farbe nach Dringlichkeit. Ein Tipp öffnet den Termin mit Erledigt und Notiz."],
    [50, 50, "Legende", "Rot für überfällig oder Sicherheit, Orange in 30 Tagen, Grün später, Türkis für Termine nach Betriebsstunden."],
    [86, 9, "Kosten", "Zeigt, was die Wartung dieses Jahr gekostet hat. Die Zahl kommt aus dem Wartungsheft."],
    [79, 60, "Erinnerung", "Aufs Handy und als Ansage: 7 Tage vorher, am Tag selbst und wöchentlich, solange etwas überfällig ist."]] },
  c: { img: "wa-c.jpg", t: "Nach Anlage", alt: "Pro Anlage eine Karte mit Terminen, Zählern und Verlauf", pins: [
    [18, 7, "Anlagenkarte", "Heizung, Lüftung und mehr. Jede Karte bündelt Termine, letzte Wartung und Betrieb an einem Ort."],
    [82, 21, "Betriebsstunden", "Ein Balken zeigt, wie weit die Wärmepumpe bis zum Service ist. Bei 90 % wird er orange."],
    [50, 48, "Melder", "Die Karte kommt aus Modul 11 und zeigt Prüfung, Batterie und Jahresprotokoll."],
    [85, 8, "Herkunft", "Der Aufdruck sagt, aus welchem Modul die Daten kommen."],
    [82, 48, "Eigene Anlage", "Name, Abstand und nächstes Datum, mehr braucht es nicht. Zum Beispiel Rasenmäher oder Regenrinne."],
    [50, 90, "Aufbau", "Jede Karte hat eigene Termine, Zähler und Verlauf. Nur Karten mit Aufdruck holen Daten aus anderen Modulen."]] },
  d: { img: "wa-d.jpg", t: "Wartungsheft", alt: "Jede erledigte Wartung wird ein Eintrag mit Datum, Kosten und Notiz", pins: [
    [25, 38, "Verlauf", "Die Einträge stehen in Reihenfolge. Selbst Erledigtes und Fachbetriebe sind getrennt vermerkt."],
    [11, 49, "Eintrag aus Modul 11", "Die Rauchmelder-Prüfung landet auch hier, ohne Kosten, mit Hinweis auf die Herkunft."],
    [79, 7, "Kosten", "Summe des Jahres und Anteile nach Bereichen. Hilft bei der Nebenkostenabrechnung."],
    [67, 58, "PDF oder Drucken", "Eine Seite zum Abheften, für Vermieter, Versicherung oder Verkauf. Auch als Datei zum Speichern."],
    [79, 72, "Als Nächstes", "Der nächste Termin steht immer daneben, damit du nicht erst wechseln musst."]] },
  e: { img: "wa-e.jpg", t: "Mit Modul 11", alt: "Wartungsdaten anderer Module auf Wunsch übernehmen", pins: [
    [53, 26, "Quelle einschalten", "Standardmäßig ist alles aus. Du schaltest pro Modul ein, ob Modul 15 seine Wartungsdaten mitzeigt. Gepflegt werden sie weiter dort, nichts wird doppelt eingetragen."],
    [53, 53, "Aus gelassen", "Lüftung und Garten bleiben aus, bis du sie brauchst. Garten kommt erst, wenn Modul 10 fertig ist."],
    [79, 8, "Was aus Modul 11 kommt", "Offene Prüfungen, Batterie- und Tauschtermine und das Jahresprotokoll. „Geprüft“ gilt in beiden Modulen."],
    [79, 46, "Einstellungen bleiben", "Melder, Räume und Grundriss bearbeitest du weiter nur in Modul 11."],
    [50, 88, "Wieder abschalten", "Beim Ausschalten verschwinden nur die Einträge „Aus Modul 11“. Eigene Termine und das Heft bleiben."]] },
};
const WA_STEPS = [
  ["1", "Konzeptseite", "Vier Ansichten zum Durchklicken mit Beispielwerten."],
  ["2", "Termine und Erledigt", "Eigener Speicher, Termine anlegen, bearbeiten und löschen, Abstand in Tagen bis Jahren, Erledigt mit Rückgängig, Ampel."],
  ["3", "Fälligkeits-Engine", "Betriebsstunden, Zähler und Zustände als Auslöser, kombinierbar („was zuerst eintritt“), Prognose aus der Nutzung."],
  ["4", "Entitäten und Dienste", "Sensoren, Kalender und To-do-Liste in Home Assistant, Dienste und Ereignis für Automationen."],
  ["5", "Erinnerungen", "Mitteilung aufs Handy mit Erledigt, +3 Tage und Öffnen, Ruhezeiten, Sammel-Meldung."],
  ["6", "Andere Module", "Module melden Wartungen an (zuerst 1, 5, 7, 11 und 21), auf Wunsch je Modul einschaltbar."],
  ["7", "Neue Optik", "Jahresband, Anlagenkarten, Startseiten-Kachel und Abzeichen im Hausfluss."],
  ["8", "Vorschläge und Heft", "Smarte Vorschläge, Wartungsheft mit Kosten und PDF, Kosten an Modul 20."],
  ["9", "Testwoche", "Testlabor mit Zeitraffer, Grenzfälle, Anleitung."],
  ["1.0", "Stabil", "Freigabe."]];
const WA_DONE = 2; /* so viele Schritte sind fertig */
const WA_IDEAS = ["Jahresband und Anlagenkarten als zusätzliche Ansichten", "Weitere Quellen: Wärmepumpe (Modul 7), Lüftung (Modul 5), Garten (Modul 10)", "Beleg als Foto zum Eintrag", "Termine in den Kalender von Home Assistant schreiben", "Erinnerung auch als Ansage"];
const WA_OPEN = ["Sollen Vorschläge (zum Beispiel PV-Reinigung) standardmäßig an sein oder erst im Entwickler-Modus", "Kosten nur speichern oder direkt als Buchung in Modul 20", "Wer bekommt Erinnerungen: alle Personen oder je Termin wählbar", "Sollen Vorlagen anderer Module nach einem Update von selbst als Vorschlag erscheinen"];
const LU_TABS = [["j", "Jetzt"], ["a", "Räume"], ["b", "Verlauf"], ["c", "Anlage"], ["d", "Grundriss"], ["e", "Verknüpfung"], ["fp", "Fahrplan"]];
const LU_PINS = {
  a: { img: "lu-a.jpg", t: "Räume mit Ampel", alt: "Jeder Raum mit CO₂, Luftfeuchte, Temperatur, Taupunkt und Lüftungsempfehlung", pins: [
    [50, 10, "Zähler oben", "Wie viele Räume einen Sensor haben, wo jetzt oder bald gelüftet werden sollte und wie das Schimmelrisiko aussieht."],
    [50, 22, "Ampel am Rand", "Grün ist gut, Orange bald lüften, Rot jetzt lüften. Der Streifen links und der Knopf oben rechts zeigen es auf einen Blick."],
    [50, 47, "Empfehlung", "Ein Satz pro Raum, zum Beispiel „Fenster 10 Minuten kippen“. Er kommt aus CO₂, Luftfeuchte und Taupunkt."],
    [50, 80, "Feuchte im Bad", "Bei hoher Feuchte schaltet die Anlage auf Stufe 3, wenn du das möchtest. Sonst bleibt es bei der Empfehlung."],
    [50, 90, "Ohne CO₂-Sensor", "Räume ohne CO₂-Sensor zeigen nur Luftfeuchte und Schimmelrisiko, so wie die Übersicht im ersten Reiter heute."]] },
  b: { img: "lu-b.jpg", t: "Verlauf", alt: "CO₂ und Luftfeuchte über 24 Stunden, mit Lüftungs-Ereignissen", pins: [
    [50, 8, "Zähler oben", "Aktueller und höchster Wert, wie oft heute gelüftet wurde und wie lange die Luft über der Grenze lag."],
    [22, 26, "Raum wählen", "Ein Raum nach dem anderen. Der Verlauf kommt aus dem Verlauf von Home Assistant, es wird nichts extra gespeichert."],
    [22, 46, "Lüftung im Verlauf", "Die grünen Streifen zeigen, wann gelüftet wurde, per Fenster oder Anlage. So siehst du, wie schnell die Luft wieder gut wird."],
    [87, 46, "Grenze", "Die rote Linie ist deine Grenze, standardmäßig 1.200 ppm. Sie lässt sich ändern."],
    [79, 73, "Auswertung", "Wie lange die Luft gut war und wie oft gelüftet wurde, pro Woche und Monat. Daraus kann ein Wohnklima-Zeugnis werden."]] },
  c: { img: "lu-c.jpg", t: "Lüftungsanlage", alt: "Stufen, Temperaturen, Filter und Automatik der KWL", pins: [
    [25, 40, "Stufe wählen", "Abwesend, Stufe 1 bis 3 oder Boost für 30 Minuten. Mit Automatik regelt die Anlage nach deinen Regeln."],
    [30, 55, "Temperaturen", "Zuluft, Abluft, Fortluft und Außenluft. Daraus rechnet sich die Wärmerückgewinnung."],
    [30, 75, "Filterwechsel", "Der Termin steht auch in Modul 15, wenn du das möchtest. Erledigt wird er dort oder hier."],
    [79, 28, "Automatik", "Regeln wie „CO₂ über 1.000 ppm, dann Stufe 3“ oder „Fenster offen, dann Anlage aus“. Jede Regel ist einzeln an oder aus."],
    [50, 88, "Geräte", "Gesteuert wird über eine Entität in Home Assistant. Welche Geräte gehen, hängt davon ab, was bei dir als Entität erscheint."]] },
  d: { img: "lu-d.jpg", t: "Grundriss", alt: "Räume nach Luftqualität eingefärbt", pins: [
    [19, 15, "Messwert wählen", "CO₂, Feuchte, Temperatur oder Taupunkt. Die Räume färben sich danach."],
    [21, 54, "Raum antippen", "Öffnet Verlauf, Empfehlung und die Schalter für Fenster und Anlage."],
    [78, 54, "Flur mit Anlage", "Die Lüftungsanlage steht als eigener Eintrag im Grundriss, mit Stufe und Zulufttemperatur."],
    [30, 85, "Grundriss teilen", "Der Grundriss kommt aus dem Baukasten von Modul 11, wenn du ihn dort gezeichnet hast. Sonst zeichnest du ihn einmal für beide."],
    [79, 85, "Bedienung", "Auf dem Handy steht der Grundriss oben, die Details darunter."]] },
  e: { img: "lu-e.jpg", t: "Verknüpfungen", alt: "Mit anderen Modulen und Labs verbinden", pins: [
    [53, 28, "Wartung (Modul 15)", "Filterwechsel und Betriebsstunden der Anlage erscheinen in Modul 15 als Termine. Gepflegt wird nichts doppelt."],
    [53, 42, "Fenster & Heizung (Modul 1)", "Ist ein Fenster offen, schaltet die Anlage aus, damit sie nicht gegen die offene Luft arbeitet."],
    [53, 56, "Wetter (Modul 9)", "Bei Frost oder Sturm wird nicht Kippen empfohlen, bei Regen bleibt das Fenster zu. Standardmäßig aus."],
    [79, 5, "Hinweis aufs Handy", "Nur wenn jemand zu Hause ist und nicht nachts. Eine Meldung pro Raum und Stunde."],
    [79, 30, "Schutz", "Die Anlage schaltet nur Stufen. Frostschutz und Fenster-Vorrang des Herstellers bleiben bestehen."]] },
};
const LU_STEPS = [
  ["1", "Räume mit Ampel", "CO₂-Sensoren auswerten, Empfehlung pro Raum, Hinweis aufs Handy."],
  ["2", "Anlage steuern", "Stufen, Temperaturen und Automatik der Lüftungsanlage."],
  ["3", "Verlauf und Grundriss", "Verlauf mit Lüftungs-Ereignissen, Grundriss und Verknüpfung mit Modul 1, 9 und 15."]];
const LU_IDEAS = ["Wohnklima-Zeugnis pro Monat", "Wetter berücksichtigen (Frost, Sturm, Pollen)", "Strompreis für Boost nutzen (Modul 14)", "Fenstersensoren als Lüftungs-Ereignis", "Hinweis auch als Ansage"];
const LU_OPEN = ["Welche Anlagen gehen: nur über eine Home-Assistant-Entität oder auch direkt", "Welche Ansicht wird Startseite: Räume, Verlauf oder Grundriss", "Automatik als Sponsor-Lab oder frei für alle"];
const RB_TABS = [["j", "Jetzt"], ["a", "Räume"], ["b", "Fassade"], ["c", "Automatik"], ["d", "Tagesplan"], ["e", "Verknüpfung"], ["fp", "Fahrplan"]];
const RB_PINS = {
  a: { img: "rb-a.jpg", t: "Rollläden pro Raum", alt: "Position, Betriebsart und Grund der letzten Fahrt", pins: [
    [50, 9, "Zähler oben", "Wie viele Rollläden es gibt, wie viele beschattet sind, wie viele von Hand gefahren wurden und wo ein Fenster offen ist."],
    [18, 22, "Betriebsart", "Automatik, Nachts zu oder Hand. Die Plakette oben rechts zeigt, wer gerade bestimmt."],
    [8, 37, "Position und Knöpfe", "Wie weit der Rollladen zu ist. Auf, Stopp, Zu und Schatten sind direkt am Raum, ohne ins Menü zu gehen."],
    [18, 49, "Grund der Fahrt", "Ein Satz sagt, warum der Rollladen so steht, zum Beispiel „Hitzeschutz: Sonne scheint aufs Fenster“."],
    [18, 84, "Fenster offen", "Ist ein Fenster oder eine Tür offen, schließt der Rollladen nicht. Das schützt vor Aussperren und Beschädigung."],
    [50, 92, "Hand hat Vorrang", "Von Hand gefahrene Rollläden bleiben stehen, bis du sie freigibst oder die gesetzte Uhrzeit erreicht ist."]] },
  b: { img: "rb-b.jpg", t: "Fassade und Sonne", alt: "Sonnenbahn und Fenster, die gerade Sonne bekommen", pins: [
    [14, 24, "Seite wählen", "Süd, West, Ost oder Nord. Zu jeder Seite zeigt die Fassade, welche Fenster dort liegen."],
    [50, 37, "Sonnenbahn", "Die gestrichelte Linie ist die Bahn der Sonne heute. Der Punkt ist ihr Stand jetzt, mit Höhe und Richtung."],
    [59, 70, "Fenster mit Rollladen", "Der Rollladen zeigt seine Position. Orange heißt: Hier scheint gerade die Sonne herein."],
    [38, 8, "Sonne auf Fenster", "Wie viele Fenster gerade Sonne bekommen. Nur diese werden im Sommer beschattet."],
    [30, 90, "Nordfenster", "Fenster ohne Sonne bleiben offen. Himmelsrichtung und Neigung stellst du pro Fenster einmal ein."]] },
  c: { img: "rb-c.jpg", t: "Regeln und Zeitplan", alt: "Hitzeschutz, Winterwärme, Nacht und Zeitplan", pins: [
    [50, 11, "Schalter oben", "Hitzeschutz, Winterwärme, Nacht und Urlaub sind einzeln an oder aus."],
    [56, 35, "Hitzeschutz", "Scheint die Sonne aufs Fenster und ist es draußen warm genug, fährt der Rollladen zu einem Teil herunter, zum Beispiel 70 %."],
    [56, 58, "Sturm und Hagel", "Bei Warnungen aus Modul 9 fahren Raffstores und Markisen ein. Dieser Schutz schlägt jede andere Regel."],
    [56, 73, "Hand pausiert", "Wer von Hand fährt, pausiert die Automatik für diesen Raum bis zur gesetzten Uhrzeit."],
    [79, 29, "Zeitplan", "Morgens auf, abends zu, getrennt für Werktage, Wochenende und Urlaub. Mit Sonnenaufgang als Grenze."],
    [79, 78, "Urlaub", "Fährt abends und morgens unregelmäßig, damit das Haus bewohnt wirkt. Nur, wenn niemand zu Hause ist."]] },
  d: { img: "rb-d.jpg", t: "Tagesplan", alt: "Wann welcher Rollladen wie weit zu ist", pins: [
    [50, 11, "Zähler oben", "Fahrten heute, Rollläden, die lange zu waren, und wie viele Stunden das Tageslicht genutzt wurde."],
    [55, 38, "Sonnenhöhe", "Die gelbe Kurve ist die Sonnenhöhe über den Tag. So siehst du, ob Hitzeschutz zur richtigen Zeit greift."],
    [50, 50, "Bänder pro Raum", "Je heller, desto weiter ist der Rollladen zu. So erkennst du Muster, etwa ein Zimmer, das den ganzen Nachmittag dunkel bleibt."],
    [50, 80, "Legende", "Erklärt die Farben. Die Bänder entstehen aus dem Verlauf von Home Assistant, es wird nichts extra gespeichert."],
    [50, 91, "Zeiten verschieben", "Im Plan lassen sich Zeiten ziehen. So prüfst du, ob Hitzeschutz und Nacht wann greifen, wann du es willst."]] },
  e: { img: "rb-e.jpg", t: "Verknüpfungen", alt: "Mit anderen Modulen verbinden", pins: [
    [53, 25, "Wetter (Modul 9)", "Bei Sturm oder Hagel einfahren, bei Frost nicht fahren, damit nichts festfriert."],
    [53, 40, "Fenster & Heizung (Modul 1)", "Scheint die Sonne im Winter mit, bleibt der Rollladen offen und die Heizung kann sinken. Offene Fenster werden nicht geschlossen."],
    [53, 69, "Sicherheit (Modul 11)", "Bei Rauchalarm öffnen alle Rollläden als Fluchtweg. Bei der Abfahrt-Prüfung zählen die Rollläden mit."],
    [79, 6, "Vorrang", "Alarm und Sturmschutz schlagen jede Automatik. Dann kommen offenes Fenster, Hitzeschutz und zuletzt der Zeitplan."],
    [79, 35, "Hinweis aufs Handy", "Eine kurze Meldung, wenn ein Rollladen automatisch fährt. Nur wenn du es einschaltest, nie nachts."]] },
};
const RB_STEPS = [
  ["1", "Räume und Sonnenstand", "Rollläden pro Raum steuern, Betriebsart und Grund anzeigen, Sonnenstand pro Fenster."],
  ["2", "Automatik", "Hitzeschutz im Sommer, Winterwärme, Nacht und Zeitplan."],
  ["3", "Plan und Verknüpfung", "Tagesplan, Urlaub und Verknüpfung mit Modul 1, 9 und 11."]];
const RB_IDEAS = ["Markisen und Raffstores mit Lamellenwinkel", "Verschattung nach Temperatur im Raum statt nur draußen", "Sonnenschutz nach Prognose (Modul 16)", "Anwesenheit simulieren im Urlaub", "Rollladen-Zähler: Fahrten und Wartung (Modul 15)"];
const RB_OPEN = ["Welche Rollläden gehen: Home-Assistant-Cover mit Position, auch ohne Positionsangabe", "Welche Ansicht wird Startseite: Räume, Fassade oder Tagesplan", "Automatik als Sponsor-Lab oder frei für alle"];
const WP_TABS = [["j", "Jetzt"], ["a", "Überblick"], ["b", "Laufzeit"], ["c", "Effizienz"], ["d", "Abtauen"], ["e", "Verknüpfung"], ["fp", "Fahrplan"]];
const WP_PINS = {
  a: { img: "wp-a.jpg", t: "Überblick", alt: "Zustand, Leistung, Temperaturen und Effizienz auf einen Blick", pins: [
    [50, 12, "Zähler oben", "Läuft sie gerade, wie viel Strom zieht sie, wie gut ist der COP jetzt und was kostet es heute."],
    [30, 42, "Temperaturen", "Vorlauf, Rücklauf und Spreizung. Aus der Spreizung sieht man, ob genug Wasser durch die Anlage fließt."],
    [44, 59, "Verdichter", "Läuft er und wie stark moduliert er. Auch der Warmwasser-Speicher steht hier."],
    [88, 54, "Service", "Der Stand der Betriebsstunden kommt auf Wunsch aus Modul 15, mit dem nächsten Service-Termin."],
    [79, 30, "Hinweise", "Takten, Service, Eis am Gerät. Nur das, was wirklich auffällt, sonst bleibt der Bereich ruhig."],
    [50, 90, "Fehlende Sensoren", "Fehlt ein Sensor, bleibt die Kachel leer. Es wird nichts geschätzt oder erfunden."]] },
  b: { img: "wp-b.jpg", t: "Laufzeit und Takten", alt: "Wann die Wärmepumpe läuft und wie oft sie startet", pins: [
    [50, 12, "Zähler oben", "Starts heute, längster und kürzester Lauf und die Laufzeit über den Tag."],
    [50, 40, "Laufzeit heute", "Die Balken zeigen, wann der Verdichter lief. Je kräftiger die Farbe, desto höher die Leistung."],
    [50, 51, "Legende", "Erklärt die Farben. Der Verlauf kommt aus Home Assistant, es wird nichts extra gespeichert."],
    [56, 72, "Takten erkennen", "Ein Lauf unter 10 Minuten zählt als Takten. Viele davon pro Stunde lösen einen Hinweis aus."],
    [79, 62, "Wochenansicht", "Starts pro Tag der letzten 7 Tage. Tage mit Takten sind orange markiert."]] },
  c: { img: "wp-c.jpg", t: "Effizienz", alt: "COP, Jahresarbeitszahl und Kennlinie", pins: [
    [50, 14, "Zähler oben", "COP heute, Jahresarbeitszahl, erzeugte Wärme und die Spreizung zwischen Vor- und Rücklauf."],
    [30, 55, "COP nach Außentemperatur", "Jeder Punkt ist ein Messwert der letzten 30 Tage. Die gelbe Linie ist die Kennlinie deiner Anlage."],
    [30, 74, "Legende", "Punkte weit unter der Linie fallen auf, zum Beispiel bei Vereisung oder zu hohem Vorlauf."],
    [96, 52, "Was daraus folgt", "Konkrete Vorschläge, etwa Heizkurve senken. Das Modul schlägt vor, ändert aber nichts von allein."],
    [50, 88, "Ohne Wärmemengenzähler", "Fehlt der Zähler, gibt es keinen COP. Dann wird nur die Spreizung ausgewertet."]] },
  d: { img: "wp-d.jpg", t: "Abtauen", alt: "Abtauzyklen zählen und auswerten", pins: [
    [50, 17, "Zähler oben", "Abtauungen heute und pro Woche, durchschnittliche Dauer und wie viel Strom sie kosten."],
    [20, 65, "Verlauf", "Rote Streifen sind Abtauungen. Dazu Außentemperatur und Luftfeuchte, damit man den Zusammenhang sieht."],
    [30, 85, "Kritischer Bereich", "Zwischen 0 und 7 °C bei hoher Feuchte vereist die Anlage am häufigsten. Dieser Bereich ist hinterlegt."],
    [88, 56, "Viele Abtauungen", "Bei Nebel ist das normal. Das Modul erklärt es, statt zu warnen."],
    [88, 75, "Eis am Gerät", "Mehr als vier Abtauungen am Tag an zwei Tagen in Folge lösen einen Hinweis aus, nach dem Gerät zu sehen."]] },
  e: { img: "wp-e.jpg", t: "Verknüpfungen", alt: "Mit anderen Modulen verbinden", pins: [
    [53, 25, "Wartung (Modul 15)", "Betriebsstunden werden ein Zähler, der Service bei 5.000 Stunden ein Termin. Gepflegt wird nichts doppelt."],
    [53, 40, "Stromtarif (Modul 14)", "In günstigen Stunden kann Warmwasser höher geladen werden. Standardmäßig aus."],
    [53, 54, "Solar-Prognose (Modul 16)", "Bei PV-Überschuss lädt das Warmwasser höher. Bei wechselhaftem Wetter hilft es, Takten zu vermeiden."],
    [79, 6, "Schutz", "Das Modul liest nur. Geschaltet werden nur Warmwasser-Sollwert und Heizkurven-Offset, nie der Verdichter."],
    [79, 35, "Hinweis aufs Handy", "Eine Meldung pro Tag, zum Beispiel „Wärmepumpe taktet seit 3 Tagen“. Nie nachts."]] },
};
const WP_STEPS = [
  ["1", "Überblick", "Zustand, Leistung, Temperaturen und Hinweise aus den Entitäten der Wärmepumpe."],
  ["2", "Laufzeit und Takten", "Starts, Laufzeiten und Takten erkennen, Betriebsstunden für Modul 15."],
  ["3", "Effizienz und Abtauen", "COP, Jahresarbeitszahl, Abtauzyklen und Verknüpfung mit Modul 2, 14 und 16."]];
const WP_IDEAS = ["Heizkurve als Vorschlag mit Begründung", "Bivalenzpunkt und Heizstab-Anteil", "Schallleistung und Nachtabsenkung", "Warmwasser nach PV-Überschuss (Modul 16)", "Wärmemenge je Raum aus Modul 1"];
const WP_OPEN = ["Welche Anlagen gehen: Entitäten aus Home Assistant, welche Hersteller zuerst", "Welche Ansicht wird Startseite: Überblick, Laufzeit oder Effizienz", "Auswertung als Sponsor-Lab oder frei für alle"];
const PL_TABS = [["j", "Jetzt"], ["a", "Überblick"], ["b", "Pumpe"], ["c", "Heizung"], ["d", "Sauna"], ["e", "Kosten"], ["f", "Verknüpfung"], ["fp", "Fahrplan"]];
const PL_PINS = {
  a: { img: "pl-a.jpg", t: "Überblick", alt: "Pool und Sauna mit Strom und Überschuss auf einen Blick", pins: [
    [50, 13, "Zähler oben", "PV-Überschuss, Strompreis, Wassertemperatur im Pool und Stand der Sauna."],
    [44, 42, "Pumpe", "Läuft sie gerade und warum, zum Beispiel wegen PV-Überschuss. Dazu die Laufzeit heute."],
    [44, 57, "Heizung", "Wärmepumpe oder Heizstab, mit Leistung und Zieltemperatur."],
    [44, 71, "Filterdruck", "Der Druck am Filter kommt auf Wunsch aus Modul 15 und warnt, wenn rückgespült werden sollte."],
    [88, 71, "Sicherheit der Sauna", "Die Sauna schaltet nach der eingestellten Zeit ab, standardmäßig nach 4 Stunden."],
    [50, 89, "Fehlende Entitäten", "Was nicht vorhanden ist, bleibt leer. Es wird nichts geschätzt."]] },
  b: { img: "pl-b.jpg", t: "Pumpe", alt: "Filterzeiten nach Sonne und Überschuss", pins: [
    [50, 9, "Zähler oben", "Wie lange die Pumpe heute lief, wie viel davon mit Solarstrom, die Kosten und der nächste Lauf."],
    [50, 35, "Überschuss und Lauf", "Die gelbe Fläche ist der PV-Überschuss. Die türkisen Balken zeigen, wann die Pumpe lief oder laufen soll."],
    [50, 42, "Mindestlaufzeit", "Mindestens 6 Stunden pro Tag, bevorzugt mit Überschuss, der Rest bei günstigem Strom."],
    [56, 73, "Regeln", "Ab welchem Überschuss die Pumpe startet, die Mindestlaufzeit am Stück und der Dauerlauf bei Frost."],
    [79, 66, "Trockenlaufschutz", "Fehlt der Durchfluss, wird die Pumpe nach zwei Minuten abgeschaltet und du bekommst einen Hinweis."]] },
  c: { img: "pl-c.jpg", t: "Heizung", alt: "Pool-Heizung und Wassertemperatur", pins: [
    [50, 11, "Zähler oben", "Wassertemperatur, Heizung an oder aus, geschätzte Zeit bis zum Ziel und der Wärmeverlust über Nacht."],
    [30, 42, "Verlauf", "Die Linie ist die Wassertemperatur. Gelb hinterlegt sind die Stunden, in denen mit Überschuss geheizt wird."],
    [74, 34, "Wärmequelle", "Wärmepumpe, Heizstab oder beides, mit Zieltemperatur und der Wahl, nur bei Überschuss oder auch bei günstigem Strom zu heizen."],
    [94, 53, "Nur bei Überschuss", "Dann heizt der Pool nur mit Eigenstrom. Das dauert länger, kostet aber nichts extra."],
    [50, 91, "Ohne Wassersensor", "Fehlt der Sensor, wird nach Laufzeit geheizt und die Zeit bis zum Ziel nicht angezeigt."]] },
  d: { img: "pl-d.jpg", t: "Sauna", alt: "Aufheizen zur Wunschzeit, mit Sicherheit", pins: [
    [50, 9, "Zähler oben", "Kabinentemperatur, gelernte Aufheizzeit, nächste Nutzung und die Kosten pro Saunagang."],
    [12, 29, "Jetzt oder zur Wunschzeit", "Du wählst, wann die Sauna bereit sein soll. Das Modul rechnet zurück, wann es starten muss."],
    [55, 61, "Bestätigen", "Die Sauna wird nie ohne deine Bestätigung eingeschaltet, auch nicht zur geplanten Zeit."],
    [96, 48, "Rauchalarm", "Schlägt ein Rauchmelder aus Modul 11 an, wird die Sauna sofort abgeschaltet. Das ist nicht abschaltbar."],
    [50, 90, "Kein Ersatz", "Das Modul ersetzt keinen Sicherheitsschalter am Gerät. Es schaltet nur, wenn alle Bedingungen passen."]] },
  e: { img: "pl-e.jpg", t: "Kosten", alt: "Kosten und Solaranteil pro Woche", pins: [
    [50, 15, "Zähler oben", "Kosten der Woche, Solaranteil, Ersparnis gegenüber reinem Netzstrom und Verbrauch."],
    [30, 61, "Strom pro Tag", "Gelb ist Solarstrom, rot Netzstrom. An sonnigen Tagen wird der Anteil gelb deutlich größer."],
    [30, 85, "Legende", "Der Verlauf kommt aus Home Assistant, es wird nichts extra gespeichert."],
    [88, 49, "Auswertung", "Kosten getrennt nach Pumpe, Heizung und Sauna."],
    [79, 36, "Preis", "Der Preis kommt aus den Einstellungen von Modul 1 oder dem Stromtarif in Modul 14."]] },
  f: { img: "pl-f.jpg", t: "Verknüpfungen", alt: "Mit anderen Modulen verbinden", pins: [
    [53, 25, "Stromtarif (Modul 14)", "Pumpe und Heizung in günstigen Stunden, die Sauna bevorzugt dann aufheizen."],
    [53, 40, "Solar-Prognose (Modul 16)", "Heizen und Pumpen auf Stunden mit viel Sonne legen, bei schlechtem Wetter auf morgen verschieben."],
    [53, 69, "Wartung (Modul 15)", "Filter rückspülen, Wasserwerte prüfen und Pumpenstunden als Termine."],
    [53, 83, "Sicherheit (Modul 11)", "Bei Rauchalarm geht die Sauna sofort aus. Das ist immer an und lässt sich nicht abschalten."],
    [79, 5, "Vorrang", "Sicherheit zuerst, dann Frostschutz, dann Überschuss und Preis. Die Mindestlaufzeit der Pumpe hat Vorrang vor dem Preis."],
    [79, 31, "Hinweis aufs Handy", "Zum Beispiel „Pool ist bis 18:00 warm“ oder „Sauna aufgeheizt“. Eine Meldung pro Ereignis, nie nachts."]] },
};
const PL_STEPS = [
  ["1", "Überblick und Pumpe", "Pumpe nach Überschuss und Mindestlaufzeit, Überblick über Pool und Sauna."],
  ["2", "Heizung und Kosten", "Pool-Heizung nach Überschuss oder Preis, Kosten und Solaranteil."],
  ["3", "Sauna und Verknüpfung", "Aufheizen zur Wunschzeit mit Sicherheit, Verknüpfung mit Modul 9, 11, 14, 15 und 16."]];
const PL_IDEAS = ["Wasserwerte (pH, Chlor) aus Sensoren", "Abdeckung per Rollladen-Antrieb", "Poolroboter mit Zeitplan", "Saunalicht und Musik als Szene", "Winterbetrieb mit Frostschutz"];
const PL_OPEN = ["Welche Geräte gehen: Schalter, Steckdosen, Wärmepumpe, Heizstab", "Sauna-Schalten: nur mit Bestätigung oder auch automatisch", "Auswertung als Sponsor-Lab oder frei für alle"];
const BT_TABS = [["j", "Jetzt"], ["a", "Überblick"], ["b", "Zeitplan"], ["c", "Grenzen"], ["d", "Netzladen"], ["e", "Verlauf"], ["f", "Verknüpfung"], ["fp", "Fahrplan"]];
const BT_PINS = {
  a: { img: "bt-a.jpg", t: "Überblick", alt: "Ladestand und Betriebsart auf einen Blick", pins: [
    [50, 12, "Zähler oben", "Ladestand, PV-Überschuss, aktuelle Betriebsart und Strompreis. Alles kommt aus den Entitäten deines Wechselrichters."],
    [50, 36, "Speicher jetzt", "Der grüne Balken ist der Ladestand. Gelb markiert die Untergrenze, grau die Obergrenze."],
    [15, 69, "Betriebsart", "PV laden, Halten, Haus aus Batterie oder Netzladen. Die aktive Art ist grün markiert."],
    [22, 41, "Legende", "Die Grenzen stellst du im Reiter Grenzen ein."],
    [50, 90, "Vorschau", "Es wird nichts an der Batterie geschaltet. Das Modul zeigt nur an und schlägt vor."]] },
  b: { img: "bt-b.jpg", t: "Zeitplan", alt: "Wann welche Betriebsart gilt", pins: [
    [50, 10, "Zähler oben", "Aktuelle Betriebsart, der nächste Wechsel, die Zahl der Zeiten und das nächste Netzladen."],
    [11, 30, "Tag wählen", "Werktag, Samstag, Sonntag oder ein eigener Tag haben jeweils einen eigenen Plan."],
    [50, 41, "Tagesplan", "Der Balken zeigt die 24 Stunden. Jede Farbe ist eine Betriebsart, zum Beispiel blau für Netzladen in der Nacht."],
    [79, 54, "Ausnahmen", "Schlechte Sonnenprognose oder hoher Abendpreis ändern den Plan. Im Urlaub pausiert er."],
    [50, 92, "Nur Vorschlag", "Zum Schalten brauchst du später den Wechsel der Betriebsart deines Wechselrichters."]] },
  c: { img: "bt-c.jpg", t: "Grenzen", alt: "Ladestand-Grenzen", pins: [
    [50, 12, "Zähler oben", "Untergrenze, Obergrenze, Nachtreserve und Notstrom auf einen Blick."],
    [30, 30, "Ladestand-Grenzen", "Wie tief die Batterie entladen und wie hoch sie geladen werden darf. 95 Prozent oben schont die Zellen."],
    [53, 58, "Nachtreserve", "Bis zum Morgen bleibt dieser Anteil erhalten, damit das Haus nachts nicht aus dem Netz zieht."],
    [96, 62, "Heizer-Untergrenze", "Aus Modul 1: das Heizen nimmt nie den Notstrom der Batterie."],
    [50, 90, "Beispielwerte", "Du stellst die Werte später selbst ein. Sie werden nur weitergegeben, wenn du das Modul einschaltest."]] },
  d: { img: "bt-d.jpg", t: "Netzladen", alt: "Netzladen in günstigen Stunden", pins: [
    [50, 12, "Zähler oben", "Günstigste und teuerste Zeit des Tages, die Menge fürs Netzladen und die Ersparnis am Abend."],
    [30, 56, "Strompreis heute", "Blau sind die Stunden zum Netzladen. Der Preis kommt aus Modul 14."],
    [94, 41, "Netzladen nach Preis", "Schaltet die Funktion ein. Aus ist die Standardeinstellung."],
    [94, 52, "Preisgrenze", "Nur wenn der Preis unter diesem Wert liegt, wird geladen. Dazu eine Obergrenze für den Ladestand."],
    [50, 89, "Verluste", "Netzladen lohnt sich nur, wenn der Preisabstand die Verluste von etwa 10 Prozent übersteigt."]] },
  e: { img: "bt-e.jpg", t: "Verlauf", alt: "Ladestand und Bilanz", pins: [
    [50, 8, "Zähler oben", "Geladene und entladene Energie, Autarkie und Zyklen des Tages."],
    [50, 37, "Ladestand 24 Stunden", "Die grüne Linie ist der Ladestand, gelb gestrichelt die Untergrenze."],
    [30, 65, "Woche", "Wie viel aus Solar und aus dem Netz geladen und wie viel ins Haus geliefert wurde."],
    [79, 65, "Gespart", "Ersparnis gegenüber reinem Netzbezug, gerechnet mit deinem durchschnittlichen Preis."],
    [22, 57, "Legende", "Der Verlauf kommt aus Home Assistant, es wird nichts extra gespeichert."]] },
  f: { img: "bt-f.jpg", t: "Verknüpfungen", alt: "Mit anderen Modulen verbinden", pins: [
    [53, 25, "Stromtarif (Modul 14)", "Netzladen in den günstigsten Stunden, Entladen in den teuersten."],
    [53, 40, "Solar-Prognose (Modul 16)", "Bei viel Sonne morgen nachts weniger laden, bei wenig Sonne mehr."],
    [53, 69, "Wärmepumpe (Modul 7)", "Speicher für Heizen und Warmwasser nutzen, ohne ihn zu entleeren."],
    [53, 83, "Heizer (Modul 1)", "Eigene Untergrenze, damit das Heizen nicht den Notstrom nimmt."],
    [79, 5, "Vorrang", "Notstrom-Reserve zuerst, dann Haus, dann Auto und Wärmepumpe, zuletzt Netzladen nach Preis."],
    [79, 31, "Hinweis aufs Handy", "Zum Beispiel „Batterie voll“ oder „Batterie fast leer“. Eine Meldung pro Ereignis, nie nachts."]] },
};
const BT_STEPS = [
  ["1", "Überblick und Modi", "Ladestand, Betriebsart und Grenzen anzeigen, noch ohne zu schalten."],
  ["2", "Zeitplan und Netzladen", "Tagesplan je Wochentag, Netzladen nach Preis aus Modul 14."],
  ["3", "Verlauf und Verknüpfung", "Bilanz und Ersparnis, Verknüpfung mit Modul 1, 7, 8, 14 und 16."]];
const BT_IDEAS = ["Notstrom-Reserve vor Unwetter erhöhen", "Auto-Laden nur aus Überschuss", "Speicher-Alterung und Zyklen im Blick", "Mehrere Speicher zusammenfassen", "Prognose für den Ladestand am Abend"];
const BT_OPEN = ["Welcher Wechselrichter: Entitäten für Betriebsart und Grenzen", "Schalten: nur Vorschlag oder auch automatisch", "Auswertung als Sponsor-Lab oder frei für alle"];
/* Modul 23 · Musik: Vorschau-Bilder aus dem Konzept „Modul 23 – Musik (Neubau)“ */
const MK_PINS = {
  a: { img: "mk-a.jpg", t: "Jetzt läuft", alt: "Großes Cover, Steuerung für Finger, Warteschlange rechts – alles auf einer Seite", pins: [
    [52, 11, "Fünf Reiter", "Jetzt, Räume, Entdecken, Radio und Wecker. Jeder Reiter passt auf eine Seite, nichts muss gescrollt werden."],
    [14, 60, "Großes Cover", "Das Cover des laufenden Titels. In der Wandansicht wird es zum Hintergrund hinter der Uhr."],
    [46, 60, "Steuerung für Finger", "Knöpfe mindestens 56 Pixel groß, Pause in der Mitte, Lautstärke direkt darunter."],
    [85, 55, "Warteschlange", "Was als Nächstes kommt. Die Warteschlange gehört zum Raum und bleibt nach einem Neustart erhalten."]] },
  b: { img: "mk-b.jpg", t: "Räume & AirPlay", alt: "Eine Kachel je Raum, AirPlay-Gruppe über drei Räume im Gleichtakt", pins: [
    [50, 40, "AirPlay-Gruppe", "HomePod, HomePod mini und AirPort Express spielen exakt gleichzeitig – über die eigene Taktung des Musik-Kerns (Sponsor Max)."],
    [50, 74, "Einzelne Räume", "Jeder Raum für sich, mit Lautstärke direkt auf der Kachel. AirPlay-Senden an einzelne Geräte ist für alle frei."],
    [12, 88, "Gruppe bearbeiten", "Räume zusammenfassen oder trennen. Lose Gruppen für Sponsoren, Gleichtakt für Sponsor Max."]] },
  c: { img: "mk-c.jpg", t: "Startseite", alt: "Musik-Kachel auf der Startseite und Mini-Player in der Kopfleiste", pins: [
    [64, 5, "Mini-Player im Kopf", "In jedem Modul des Tablets: Cover, Titel, Pause und Weiter – ohne das Modul zu verlassen."],
    [23, 75, "Musik-Kachel", "Doppelt groß, mit Fortschritt und Raum-Knöpfen zum schnellen Zu- und Abschalten."],
    [75, 85, "Favoriten", "Bis zu vier Lieblings-Playlists oder Sender. Ein Tipp spielt sie im aktuellen Raum."]] },
  d: { img: "mk-d.jpg", t: "Musik-Backend", alt: "Eigene Seite zum Einrichten, nur für Administratoren", pins: [
    [12, 50, "Elf Bereiche", "Quellen, Bibliothek, Lautsprecher, Räume, Playlists, Wecker, Automatik, Tablet, Zugriff und System – alles an einem Ort."],
    [56, 33, "Kennzahlen", "Titel, Lautsprecher, was gerade läuft und ob der Musik-Kern bereit ist."],
    [56, 66, "Prüfung", "Quelle erreichbar? Lautsprecher nimmt den Stream an? Mit Testton je Lautsprecher – das gibt es schon in v0.1."]] }
};
const MK_STEPS = [
  ["0.1", "Grundlage", "Musik-Kern mit Datenbank, eigene Stream-Adresse, Musik-Backend mit Übersicht, Lautsprechern, Testton und AirPlay-Suche."],
  ["0.3", "Bibliothek & AirPlay", "Musikordner einlesen, Suche, Reiter „Jetzt“, eigener AirPlay-Treiber (Senden an HomePod & Co.)."],
  ["0.5", "Beta", "Warteschlange je Raum, Räume und Entdecken, Mini-Player, Start-Kachel, Radio, AirPlay im Gleichtakt."],
  ["0.7", "iPhone als Quelle", "Strom & Wärme als AirPlay-Ziel, Playlists, Podcasts, Hörbücher, Wecker, Wandansicht, NFC."],
  ["0.9", "Vorabversion", "Durchsagen, Ruhezeiten, Verzahnung mit den Modulen, Tablet als Lautsprecher."],
  ["1.0", "Stabil", "Feinschliff, Sicherung, Anleitung – danach AirPlay 2 nativ."]];
const MK_IDEAS = ["Musik folgt mir (Präsenzmelder)", "Morgen-Briefing als Ansage", "Licht-Szene startet Playlist", "Rauchmelder stoppt Musik", "Unwetter-Durchsage", "Klang je Raum", "Spotify Connect fernsteuern"];
const MK_OPEN = ["Fest im Kern oder als Addon", "Welche AirPlay-Geräte und Lautsprecher zuerst", "Aufteilung Frei / Sponsor / Sponsor Max bestätigen"];
/* Versionen und Builds der Module. Version: 0.1 bis 0.4 In Entwicklung, 0.5 bis 0.8 Beta, 0.9 Vorabversion, ab 1.0 Stabil. Build: zählt Änderungen innerhalb einer Version und beginnt bei jeder neuen Version wieder bei 1. Beim Aufstieg springt die Version auf den Start der nächsten Stufe. p = Paketversion der letzten Änderung. log = [Version, Build, Paket, Text], neueste zuerst. */
const MV_STG = [
  ["dev", "0.1 – 0.4", "Beispielseite oder Konzept, noch ohne echte Funktion.", "Es kann sich jederzeit alles ändern.", "Weiter zur Beta, sobald die Grundfunktion mit echten Daten läuft."],
  ["beta", "0.5 – 0.8", "Funktioniert mit echten Daten, zum Testen.", "Fehler sind möglich, Einstellungen können sich ändern.", "Weiter zur Vorabversion, wenn alle geplanten Funktionen da sind und Sichern und Wiederherstellen geprüft ist."],
  ["vorab", "0.9", "Fertig bis auf Feinschliff.", "Einstellungen bleiben erhalten, nur Aussehen und Kleinigkeiten ändern sich noch.", "Weiter zu Stabil nach mindestens zwei Updates ohne gemeldeten Datenverlust oder schweren Fehler."],
  ["stabil", "ab 1.0", "Geprüft und für den Alltag gedacht.", "Einstellungen bleiben bei Updates erhalten, neue Funktionen kommen nur dazu.", "Neue Funktionen heben die Version an (1.1, 1.2). Ein großer Umbau macht daraus 2.0."]];
const MV = {
  mk: { v: "0.1", b: 1, d: "2026-12-09", p: "2026.12.2n34", log: [["0.1", 1, "2026.12.2n34", "Neues Modul (nur im Tablet-Modus): Musik-Kern mit eigener Datenbank und Stream-Adresse, Musik-Backend in der Seitenleiste mit Übersicht, Lautsprechern, Testton und AirPlay-Suche, Konzept mit Vorschau und Fahrplan"]] },
  gr: { v: "0.17", b: 17, d: "2026-11-29", p: "2026.11.5b36", log: [["0.17", 17, "2026.11.5b36", "Hintergrundbilder als Dateien, Leitungen verschieben, Paketteile einzeln entfernen, Garage im Schnitt, Steckdosen in der Wandansicht, Leitungsliste blättert"], ["0.17", 16, "2026.11.5b35", "Wandansicht: senkrechte Leitungen von … bis, Zeigeranzeige"], ["0.17", 15, "2026.11.5b34", "Leitungen direkt in der Wandansicht zeichnen, Lounge-Korrekturen"], ["0.17", 14, "2026.11.5b33", "Größen-Varianten, Sets nach Raumart, Möbelliste, Rollläden, Luft, Wartung, Kameras, Fluchtweg über Etagen"], ["0.17", 13, "2026.11.5b32", "WLAN, Leitungen, Pakete und Fahrzeuge sind Addons (nur Sponsor Max), Paket-Format mit eigenem Paket, Sponsor-Lounge ergänzt"], ["0.17", 12, "2026.11.5b31", "Wandansicht für Leitungen; F1 fertig: Schrägen im Plan, Treppen-Gegenstück, unbeheizt, Split-Level, Balkon-Anteil, Keller und Dach im Banner"], ["0.17", 11, "2026.11.5b30", "Durchsicht: Pakete, Leitungen, Geräte-Ebene, Zeitumstellung in der Zeitreise, Etage kopieren"], ["0.17", 10, "2026.11.5b29", "Material je Gegenstand, Raum-Zuordnung zieht nach Modul 0 um, Schnitt-Ansicht, Gerätestrom und Saugroboter im Plan, Max-Addons: Pakete, WLAN-Abdeckung, Leitungsplan, Fahrzeuge, Belegung, Zeitreise"], ["0.17", 9, "2026.11.5b28", "Ebene Belegung und Zeitreise im Plan (Verlauf je Raum)"], ["0.17", 8, "2026.11.5b27", "Maßstab am Hintergrundbild setzen, Notfallplan zum Aushängen, Nebengebäude, E-Auto, room_of"], ["0.17", 7, "2026.11.5b26", "Heizbedarf je Raum (Schätzung), Suche Wo ist …?, Vorlagen zum Start"], ["0.17", 6, "2026.11.5b25", "Modul 1 findet Räume über das Raum-Register (C1), Sturmhinweis (C6), NFC-Tags (C13)"], ["0.17", 5, "2026.11.5b24", "Hilfslinien beim Verschieben, eigene Farbe je Gegenstand, Raum-Register (Grundlage)"], ["0.17", 4, "2026.11.5b23", "Reiter Etage & Plan ohne Scrollen, Technik-Katalog als Kacheln"], ["0.17", 3, "2026.11.5b22", "Baukasten ohne Scrollen: Vollbild mit Reitern, Katalog seitenweise; Scrollposition bleibt erhalten"], ["0.17", 2, "2026.11.5b21", "Katalog als Kacheln mit Bild, farbige Gegenstände, Suche tippbar, Baukasten füllt den Bildschirm wie im Konzept"], ["0.17", 1, "2026.11.5b20", "Mehr Raum-Sensoren (Luftfeuchte, Fensterfläche, zuletzt belegt), Ereignis bei Änderungen, Wohnfläche mit Dachschrägen"], ["0.16", 2, "2026.11.5b20", "Plan-Stil Karte (auch für Dashboard-Karte und Export), Art der Etage, Raumhöhe, Dachschräge mit Wohnfläche"], ["0.16", 1, "2026.11.5b19", "Böden je Raum mit Verlegerichtung, Verlauf zeigt Änderungen, Katalog springt beim Scrollen nicht mehr nach oben"], ["0.15", 2, "2026.11.5b19", "Fehler behoben: neue Gegenstände blieben beim Speichern nicht erhalten; Zustand im Plan, Fest"], ["0.15", 1, "2026.11.5b18", "Baukasten in neuer Optik, Katalog mit Suche und Favoriten, 37 neue Gegenstände, Spiegeln und Ausrichten"], ["0.14", 2, "2026.11.5b18", "Raum-Blatt 2.0 mit Kacheln, Kachel Haus auf der Startseite"], ["0.14", 1, "2026.11.5b16", "Neue Optik: Haus-Szene mit Kennzahlen, eine Kopfleiste, Ebenen zum Wischen"], ["0.13", 1, "2026.11.5b16", "Technik: Plan wird geprüft, doppelte Kennungen werden repariert, Bearbeitungs-Sperre für den Baukasten"], ["0.12", 5, "2026.11.5b15", "Tablet-Modus: Wärmekarte ohne Scrollen auf einer Seite"], ["0.12", 4, "2026.11.5b6", "Fenster: Breite und Höhe, Rollladen bei jeder Fensterart (auch bodentief) – auch in 2026.11.4.7"], ["0.12", 3, "2026.11.5b5", "Zaun und andere lange, gedrehte Elemente springen beim Speichern nicht mehr; Breite/Tiefe ändern lässt die Mitte an ihrem Platz; gedrehte Markierung (auch in 2026.11.4.6)"], ["0.12", 2, "2026.11.4.4b3", "Handy: Plan in der Ansicht wie im Bearbeiten – Symbole an ihrem Platz, normale Schrift; die Handy-Leiste mit großer Schrift ist unter Ansicht ▾ › Groß wählbar. Raumnamen weichen der Heizkörper-Temperatur aus"], ["0.12", 1, "2026.11.4.4b1", "Fenster- und Türkontakte im Fenster bzw. in der Tür: zu, gekippt, offen und „?“ im Plan, Chip „offen · 25 min“ (nicht auf dem Handy), Übernehmen alter Kontakt-Elemente, „Kontakte aus Modul 1 zuordnen“; Heizkörper mit Wärmeschein und Temperatur zur Raumseite"], ["0.11", 15, "2026.11.4.1", "Handy-Ansicht Build 4: Sonderfälle – in schmalen Räumen werden Symbole zu Punkten, zu viele enden mit „+2“, in sehr kleinen Räumen zeigt ein Farbpunkt die Temperatur; Raum antippen zeigt alles im Raum-Blatt"], ["0.11", 14, "2026.11.4.1", "Handy-Ansicht Build 3: neue Werkzeugleiste – Etage, Ansicht, Bearbeiten und „⋯“ in einer Zeile, Ebenen als Wischleiste; der Plan beginnt weiter oben"], ["0.11", 13, "2026.11.4.1", "Handy-Ansicht Build 2: Status-Leiste je Raum – Temperatur links, Geräte mit Zustand, Melder und Lampen rechts, bei schmalen Räumen zweizeilig; nichts überlagert mehr den Raumnamen"], ["0.11", 12, "2026.11.4.1", "Handy-Ansicht Build 1: Raumnamen bleiben immer im Raum (vorher ragte z. B. „Sportzimmer“ in den Nachbarraum), Trennung an der Wortfuge („Sport-/zimmer“), Schrift nach Raumbreite"], ["0.10.1", 11, "2026.11.4", "Stufe Beta: Modul 0 ist mit Version 2026.11.4 zum Testen freigegeben – der Grundriss läuft mit echten Daten und wird von Modul 1, 11 und 18 genutzt"], ["0.10.1", 10, "2026.11.4b58", "Puppenhaus entfernt (nur noch der Plan, im Banner wieder das Haus-Symbol). Werkzeugleiste im Baukasten bleibt am Handy/iPad nach dem Wischen stehen und springt nicht mehr an den Anfang (auch Ebenen- und Etagen-Knöpfe)."], ["0.10", 10, "2026.11.4b56", "Puppenhaus (alle Etagen schräg übereinander, Antippen klappt flach, auch im Banner), Sonnenlicht durch die Fenster mit Tageszeit-Regler und Nordrichtung, Möbel (19) und Außenbereich (42: Garten & Pflanzen, Spielen & Freizeit, Wege, Bauten & Technik) mit Größe in cm, Grundstück als eigene Etage mit Haus-Umriss, Zustände (Pool, Bewässerung, Gartenlampe …). Raumnamen passen sich dem Raum an und verdecken keine Melder mehr"], ["0.9", 9, "2026.11.4b55", "Haustechnik, Sensoren und Notfall-Punkte im Plan (34 Teile, mit Zustand aus Home Assistant, Kegel für Bewegungsmelder und Kamera, WLAN-Reichweite, Notizen); Notfall-Punkte auch in Modul 11. Raum-Sensoren in Home Assistant (Fläche, Temperatur, Lampen an, Fenster offen, belegt, Wohnfläche). Bereiche und Etagen aus dem Plan anlegen"], ["0.8", 8, "2026.11.4b55", "Zoom (+/−, Strg+Mausrad, zwei Finger), Verschieben, Vollbild und Raum-Fokus im Plan. Export als PDF (A4 quer, alle Etagen, mit Titel, Fläche und Datum), PNG und SVG. Dashboard-Karte „Grundriss“ (custom:sw-grundriss-card) mit Stil, Etage, Ebenen und Raum-Blatt"], ["0.7", 7, "2026.11.4b54", "Baukasten 2.0: Raster 5–50 cm, Wände rasten auf 15° ein, Maße im Plan. Türen und Fenster schräg auf jeder Wand, frei drehbar, mit Breite und Art (Doppel-, Schiebe-, Pendel-, Falt-, Terrassentür, Garagentor; bodentief, Dachfenster, Rollladen), Abstand zur Ecke, wandern mit dem Raum. Plan-Check, Maßstab messen, Etage kopieren, Tastatur. Treppenarten (L, U halbgewendelt, Wendel, Dachboden), mobile Heizer und Luftentfeuchter aus Modul 1 (Entfeuchter folgt seinem Standort), Markise mit Stand"], ["0.6", 6, "2026.11.4b54", "Eine Optik überall: Modul 1, 11 und der Baukasten zeichnen den Grundriss wie Modul 0. Neuer Baukasten mit Leiste oben, Werkzeugen links, Eigenschaften daneben und Ablage zum Ziehen. Ebene „Jetzt“ und Raum-Blatt beim Antippen eines Raums"], ["0.5", 5, "2026.11.4b53", "Neue Optik des Grundrisses: Wandstärken, Böden je Raumart, Türen mit Schwenkbogen, Fenster mit Glas (offen = gelb), Treppen, Raumsymbol und m², Maße, Nordpfeil, Maßstab; Stile Modern, Bauplan und Hell"], ["0.4", 4, "2026.11.4b53", "Sichern & Einlesen: Plan als Datei, Einlesen mit Vorschau (ersetzen oder Etagen dazu), Verlauf der letzten 15 Stände und Umzugs-Kopie wiederherstellen"], ["0.3", 3, "2026.11.4b52", "Baukasten zieht aus Modul 11 nach Modul 0: Bearbeiten in Modul 1, 11 und 18 führt hierher und zurück, Reiter Ebenen mit Bauplan, Melder, Lampen und Wärme"], ["0.2", 2, "2026.11.4b52", "Reiter Räume: eine Liste Plan-Raum ↔ Bereich ↔ Raum in Modul 1 mit „genutzt von“, Zuordnung aus Modul 18 übernommen, Einstellungen mit Rückfrage beim Ausschalten"], ["0.1", 1, "2026.11.4b52", "Neues Modul: der Grundriss gehört dem Kern, Umzug aus Modul 11, Plan mit Ebenen Melder und Lampen ansehen"]] },
  fh: { v: "1.9", b: 14, d: "2026-12-17", p: "2026.12.3n14", log: [["1.9", 14, "2026.12.3n14", "Elektroheizer und Luftentfeuchter nutzen den gemeinsamen Ladestand mehrerer Speicher"], ["1.9", 13, "2026.12.2n33", "Fenster-offen-Benachrichtigung: nicht mehr vorhandener Benachrichtigungsdienst (z. B. nach neuer Handy-App) wird übersprungen und im Raum als Hinweis gezeigt statt als Fehler"], ["1.9", 12, "2026.11.5b10", "Zusatzheizung bei Frost (PV-Überschuss, Frost oder Beides) mit Netzgrenze und Preisgrenze; Raum-Dialog zeigt, was fehlt (auch in 2026.11.4.10)"], ["1.9", 11, "2026.11.5b8", "Thermostat lehnt einen Befehl ab: zwei weitere Versuche, keine Meldung als Programmfehler mehr (auch in 2026.11.4.8)"], ["1.9", 10, "2026.11.5b7", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Räume und Statistik, Raum-Fenster)"], ["1.9", 9, "2026.11.4b59", "Elektroheizer 2.0 Build 1–4: Entfernen-Dialog mit Rückgängig, Papierkorb (30 Tage) zum Wiederherstellen, Leistung messen und Testlauf im Assistenten; Heizer unter Modul 1 · Einstellungen › Geräte (eigener Reiter entfällt) mit Liste und PV-Regeln, Geräte-Blatt mit Bearbeiten, Pausieren und „In anderen Raum stellen“ (Statistik zieht mit), Raumeinstellungen nur noch mit Kurzinfo; Einrichtungs-Assistent in vier Schritten (Gerät mit Vorschlägen, Raum als Kachel, Leistung per Vorlage, Regeln mit Vorschlägen) aus Raumkarte „⋯“, Modul-1-Einstellungen, Raumeinstellungen und Grundriss; eigene Geräteliste mit fester ID und Namen, automatische Übernahme bestehender Heizer (Reste in den Papierkorb), Entfernen räumt auf (Gerät aus, Thermostate zurück, Schalter-Entität gelöscht, Statistik auf Wunsch behalten)"], ["1.8", 8, "2026.11.3b10", "Haus-Szene: Solarmodule liegen jetzt gerade auf der Dachfläche (unten 4, darüber 3, links vom Schornstein) statt schräg über der Dachkante; Glanz bei Überschuss, Schnee bei Frost"], ["1.8", 7, "2026.11.3b9", "Messräume im Grundriss (Zuordnung im Grundriss oder in den Raumeinstellungen) und Messräume innen oder außen: außen ohne Wohlfühlbereich, mit Frost- und Glättehinweis, als Außenfläche im Grundriss und als Außentemperatur des Hauses wählbar"], ["1.8", 6, "2026.11.3b8", "Grundriss in der neuen Optik: Räume als Kacheln mit Licht in der Temperaturfarbe, Ziel-Temperatur, Status-Plakette wie in der Detail-Ansicht, HD-Heizkörper mit Wärme, Fenster mit Glas, Punktraster und Zusammenfassung (Ø, heizen, Fenster offen)"], ["1.8", 5, "2026.11.3b7", "Grundriss aus Modul 11 erscheint zuverlässig: erneuter Abruf nach Fehler (z. B. nach Neustart von Home Assistant) und jede Minute, Hinweis wenn der Grundriss nur Wände hat"], ["1.8", 4, "2026.11.3b4", "Karten lückenlos: jede Karte rutscht in die freie Lücke der kürzeren Spalte"], ["1.8", 3, "2026.11.3b3", "Luftentfeuchter: Betriebsart „Nur mit PV-Überschuss“ mit Start- und Aus-Verzögerung, Schimmelschutz und Batterie-Ladung als Überschuss; Haus-Szene: Sponsor-Extra Haus-Stile und Himmel-Themen (W7), Himmel gemeinsam mit Modul 3; Animationen halten an, wenn nicht sichtbar; eigene Animationsstufe im Tablet-Modus (Standard Aus)"], ["1.8", 2, "2026.11.3b2", "„Warum?“ als Zeitleiste; Präsenzmelder je Raum (Mindestens/Genau, Verzögerungen, Leerlauf-Absenkung); Haus-Szene in der Kopfkarte (Räume nach Etagen, Zustand, Wärmequelle, PV, Tageszeit und Wetter); Grundriss als Wärmekarte (dritte Ansicht, Baukasten aus Modul 11) mit Hinweis-Plaketten; acht neue Raumbilder (Esszimmer, Wintergarten, Keller / Hauswirtschaft, Werkstatt, Fitness, Dachboden, Garage, Carport / Außen); Messräume: Raumbild wählbar und aus dem Namen erkannt, Menü „⋯“ mit Messraum einstellen und Raumbild & Farbe"], ["1.8", 1, "2026.11.3b1", "Raumkarte 2.0: Raumbild je Raumtyp mit Zustand als Licht, Fenster und Heizkörper, Temperatur-Ring, Heizplan-Band mit Temperaturfarben, Fenster-Uhr, Hinweis-Plaketten, Menü „⋯“, Kompakt-Liste mit Mini-Bild, Elektroheizer und Luftentfeuchter als Kacheln und im Raumbild; Schalter „Raumkarten wie bisher“"], ["1.7", 1, "2026.11.2b10", "Luftentfeuchter-Nachtmodus: eigene Nachtzeit, nachts nur bei hoher Feuchte oder ganz aus, Leise-Modus des Geräts, Meldungen bis zum Morgen zurückhalten"], ["1.6", 3, "2026.11.2b7", "Messräume verschwinden nicht mehr, wenn das Dashboard die Einstellungen nicht laden konnte; fehlende Messräume lassen sich aus der Sicherung zurückholen"], ["1.6", 2, "2026.11.2b2", "Anwesenheit: Standort-Einstellungen und Temperatur bei Abwesenheit fallen nicht mehr auf die Grundwerte zurück"], ["1.6", 1, "2026.11.1b16", "Luftentfeuchter: NFC-Tags am Stellplatz gehören jetzt zu „Tags & Karten“, neue Tag-Aktionen Entfeuchter heute aus und Wassertank geleert"], ["1.5", 2, "2026.11.1b15", "Uhrzeit-Felder aus Stunde und Minute statt Auswahlrad: kein Absturz mehr in der Mac-App von Home Assistant"], ["1.5", 1, "2026.11.1b14", "Luftentfeuchter: „hierher stellen“ auf den Raumkarten, bis zu vier Geräte, Vorziehen bei PV-Überschuss oder günstigem Strom, Statistik, Meldungen und NFC-Tag am Stellplatz"], ["1.4", 1, "2026.11.1b13", "Luftentfeuchter: tägliche Standortbestätigung mit Standort-Karte, Erinnerung am Handy, Verhalten ohne Antwort und Standortverlauf"], ["1.3", 2, "2026.11.1b9", "Behoben: Nachdem alle weg waren, schaltete die Anwesenheit nicht mehr auf „Zu Hause“ zurück"], ["1.3", 1, "2026.11.1b2", "Messraum (nur Temperatur und Luftfeuchte, ohne Thermostat und Fenster) und Luftentfeuchter mit Regelung nach der Raumfeuchte, Standort per Raumkachel"], ["1.2", 2, "2026.11.1b1", "Personen: Sind eigene Standortquellen gewählt, zählen nur diese – die Personen-Entität von Home Assistant hält niemanden mehr fälschlich auf „Zu Hause“"], ["1.2", 1, "2026.1030.0b5", "Regelung mit Raumsensor: Offset-Ausgleich und „Aus bei Ziel“ je Raum, Regelung im Detail im Fenster „Warum?“"], ["1.1", 2, "3.0.7.0", "Auswahlfelder klappen nicht mehr von selbst zu, wenn Home Assistant neue Werte meldet"], ["1.1", 1, "3.0.6.9", "Optionaler Raumtemperatur-Sensor je Raum: Anzeige mit Raum und Thermostat, Bericht mit zwei Linien, Aufheizzeit, Taupunkt und Elektroheizer nach Raumtemperatur"], ["1.0", 1, "3.0.6.5", "Start der Zählung"]] },
  ww: { v: "1.1", b: 4, d: "2026-12-17", p: "2026.12.3n14", log: [["1.1", 4, "2026.12.3n14", "Heizstab „erst ab Ladestand“ nutzt den gemeinsamen Ladestand mehrerer Speicher"], ["1.1", 3, "2026.11.5b7", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Jetzt, Zeiten, Verlauf)"], ["1.1", 2, "2026.11.4b46", "Neues Banner: Speicher im Schnitt mit Temperatur oben und unten, Zirkulation, Aufheizen und PV-Überschuss"], ["1.1", 1, "2026.11.2b10", "Anpassen: Karten verschieben und ausblenden wie in Modul 1"], ["1.0", 2, "2026.11.1b15", "Uhrzeit-Felder aus Stunde und Minute statt Auswahlrad: kein Absturz mehr in der Mac-App von Home Assistant"], ["1.0", 1, "3.0.6.5", "Start der Zählung"]] },
  en: { v: "1.8", b: 1, d: "2026-12-17", p: "2026.12.3n14", log: [["1.8", 1, "2026.12.3n14", "Zweiter Speicher: Leistung und Ladestand zusammen, beim Antippen der Batterie jeder Speicher einzeln"], ["1.7", 1, "2026.12.2n39", "Sparschwein 2.0: Zeit vor der Aufzeichnung (Zählerstand, Jahreswerte, Schätzung), Bezugspreis je Jahr, feste Einspeisevergütung, Akku-Verluste, laufende Kosten, Reiter Monate und Jahre, Abbezahlt-Datum und Rendite"], ["1.6", 6, "2026.11.5b8", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Jetzt, Verlauf, Kosten), Ruhebild Energie"], ["1.6", 5, "2026.11.3", "Gaszähler mit Karte für Tag, Woche, Monat und Jahr, Abrechnungsjahr, Preisliste mit „gültig ab“ und Abschlag; Einstellungen in Reitern (Strom, Zähler, Gas, Anzeige)"], ["1.6", 4, "2026.11.3b21", "Autarkie-Ring im Banner sprang hin und her"], ["1.6", 3, "2026.11.3b20", "Flüsse in der Szene liefen nur beim Scrollen: Bewegung läuft jetzt über jeden Neuaufbau weiter"], ["1.6", 2, "2026.11.3b4", "Karten lückenlos beim Verschieben; Kosten-Treppe passt ihre Höhe an, Beschriftungen werden nicht mehr verdeckt; Energie-Szene ohne Zuschnitt, größere Werte, lange Namen gekürzt"], ["1.6", 1, "2026.11.3b3", "Neue Optik Stufe 4: Preisband unter der Tageskurve, Woche/Monat/Jahr gespiegelt (Solar oben, Netzbezug unten), Solar-Kalender im Jahr, Kosten-Treppe mit Symbolen, Sparschwein mit Anschaffungskosten, Verteilung als Ring mit Auto und Geräten aus Modul 4, Werte zählen beim Zeitraumwechsel hoch; W7 Sponsor-Extra Haus-Stile und Himmel-Themen; Energiefluss und Szene ohne Neustart der Animation bei neuen Werten"], ["1.5", 1, "2026.11.3b3", "Neue Optik Stufe 3: Energie-Szene im Banner (Haus mit Dach-PV, Balkon, Batterie, Strommast, Auto), Himmel und Wetter wie Modul 1, Summe mit Σ bei vergangenen Zeiträumen, Antippen führt zu Modul 8/13/14/16, flacher Streifen am Handy, Mini-Szene auf der Startseite"], ["1.4", 1, "2026.11.3b3", "Neue Optik Stufe 2: Energiefluss HD mit Geräte-Plaketten, Balkon als eigener Knoten, Batterie mit Füllstand, Auto aus Modul 8, Linienstärke nach Leistung, Antippen zeigt Werte; Hinweise mit Bild und Knopf, günstigster Strom des Tages; Schalter „Energiefluss wie bisher“"], ["1.3", 1, "2026.11.3b2", "Neue Optik Stufe 1: HD-Symbole an den Kacheln (Solar mit Balkon, Netzbezug, Einspeisung, Verbrauch), Kacheln 2.0 mit Verlauf als Fläche und Punkt „jetzt“, Vergleich als Plakette, Doppelring Autarkie/Eigenverbrauch, Preis-Skala; Schalter „Kacheln wie bisher“"], ["1.2", 1, "2026.11.2b10", "Anpassen: Karten verschieben und ausblenden wie in Modul 1"], ["1.1", 1, "2026.1030.0b1", "Tag, Woche, Monat und Jahr mit Blättern, Kacheln mit Verlauf und Vergleich, Diagramm zum Antippen, Kosten als Treppe, Vorzeichen prüfen"], ["1.0", 1, "3.0.6.5", "Start der Zählung"]] },
  gs: { v: "1.5", b: 4, d: "2026-12-17", p: "2026.12.3n14", log: [["1.5", 4, "2026.12.3n14", "Herkunft und Speicherkosten rechnen mit allen Speichern zusammen"], ["1.5", 3, "2026.12.3n6", "Dauerverbraucher ohne Start-Empfehlung und ohne offene Erinnerung, Hinweis auch bei Geräten mit Zeitschaltuhr, Startzeit nur noch bei genug Sonne"], ["1.5", 2, "2026.11.5b8", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Geräte, Startfenster, Statistik), Gerätefenster"], ["1.5", 1, "2026.11.2b13", "Stufe 4 der neuen Optik: Geräte-Szene im Banner, Tablet-Modus als Geräte-Wand (quer) und Liste (hoch), Bewegung Aus/Dezent/Voll, Standby je Gerät, Monatsziel im Banner, Jahresrückblick zum Teilen"], ["1.4", 1, "2026.11.2b12", "Stufe 3 der neuen Optik (ohne Rangliste): bestes Startfenster als Bild mit Solarprognose und Preisband, „Um … erinnern“, Startfenster aller Geräte auf einen Blick; bei gleichem Solar-Anteil gewinnt der günstigere Preis"], ["1.3", 2, "2026.11.2b11", "Stufe 2 der neuen Optik: Geräte-Seite mit Programm-Kurve nach Herkunft, Durchlauf-Protokoll und typischem Lauf; auf dem Handy Liste der Geräte, Details beim Antippen"], ["1.3", 1, "2026.11.2b10", "Anpassen: Karten und Geräte verschieben und ausblenden"], ["1.2", 3, "2026.11.2b8", "Merkt sich die letzten Läufe mit Startzeit (für den Energie-Coach)"], ["1.2", 2, "2026.11.2b3", "„Erinnern“ funktioniert wieder"], ["1.2", 1, "2026.11.2b2", "Gerätekarten 2.0: HD-Bild mit Herkunfts-Ring, Prozentzeile statt Balken, „noch ~ Min. · fertig ~ Uhr“ ab 3 Läufen, drei Felder, Startempfehlung mit „Erinnern“, Schalter „Karten wie bisher“"], ["1.1", 2, "2026.11.1b1", "Bis zu 15 statt 8 Geräte, mit Zähler beim Hinzufügen"], ["1.1", 1, "2026.1030.0b2", "Tag, Woche, Monat und Jahr mit Blättern, Gerätetypen mit Symbol, Farben wie Modul 3, Diagramm zum Antippen, Vergleich zur Vorperiode"], ["1.0", 1, "3.0.6.5", "Start der Zählung"]] },
  lu: { v: "0.1", b: 3, d: "2026-11-27", p: "2026.11.5b15", log: [["0.1", 3, "2026.11.5b15", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Jetzt, Vorschau, Fahrplan)"], ["0.1", 2, "2026.11.4b47", "Neues Banner: Haus-Schnitt mit den Räumen in der Farbe ihrer Luftfeuchte, Lüfter und Luftströme, kritischster Raum als große Zahl"], ["0.1", 1, "3.0.6.5", "Start der Zählung"]] },
  rb: { v: "0.1", b: 3, d: "2026-11-27", p: "2026.11.5b15", log: [["0.1", 3, "2026.11.5b15", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Jetzt, Vorschau, Fahrplan)"], ["0.1", 2, "2026.11.4b47", "Neues Banner: Fassade mit der Sonne auf ihrem Bogen (Richtung und Höhe aus sun.sun), nachts Mond und Licht in den Fenstern"], ["0.1", 1, "3.0.6.5", "Start der Zählung"]] },
  wp: { v: "0.1", b: 3, d: "2026-11-27", p: "2026.11.5b15", log: [["0.1", 3, "2026.11.5b15", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Jetzt, Vorschau, Fahrplan)"], ["0.1", 2, "2026.11.4b47", "Neues Banner: Außengerät mit drehendem Lüfter und Thermometer, bei Frost Reif und Schnee, Hinweis auf Abtauen"], ["0.1", 1, "3.0.6.5", "Start der Zählung"]] },
  ev: { v: "1.1", b: 6, d: "2026-12-17", p: "2026.12.3n14", log: [["1.1", 6, "2026.12.3n14", "Überschuss und „ab Ladestand“ berücksichtigen mehrere Hausspeicher"], ["1.1", 5, "2026.12.3n4", "Ladenachweis wahlweise mit tatsächlichen Stromkosten, mit Erstattung je kWh oder nur mit kWh, als PDF und CSV"], ["1.1", 4, "2026.12.3n3", "Ladestatistik: Eine Ladung über Mitternacht zählt ganz an dem Tag, an dem sie begonnen hat. Kacheln, Balken und Liste zeigen dieselbe Summe"], ["1.1", 3, "2026.12.2n50", "Messwerte der Wallbox als eigene Entitäten für Dashboards und Energie-Dashboard: Ladeleistung, Energie dieser Ladung, Zählerstand, Auto angesteckt"], ["1.1", 2, "2026.12.2n36", "Info „Welche Wallbox passt?“, Warnung bei der HA-Integration „KEBA KeContact“, KEBA-Verbindungstest in den Modul-8-Einstellungen"], ["1.1", 1, "2026.12.2n36", "KEBA KeContact direkt im Heimnetz (UDP), auch SolarEdge EV Charger, BMW, Audi: Freigabe und Ladestrom, gesperrte Wallbox erkennen und freigeben, Hinweis bei zweiter Steuerung"], ["1.0.2", 2, "2026.11.5b10", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Laden, Planung, Statistik)"], ["1.0.2", 1, "2026.11.5b5", "Nicht angekommene Befehle nicht mehr alle 10 s neu senden, Höchststrom der go-e beachten, kein falsches „von Hand umgestellt“, höchstens alle 3 h eine Meldung; „Heute“ zeigt auch Nachtladungen ab gestern (auch in 2026.11.4.6)"], ["1.0.1", 2, "2026.11.4.1", "Kilometer je Tag ohne Sprünge: Lieferte der Kilometer-Sensor tagelang keinen Wert, landete die ganze Strecke auf einem Tag – jetzt wird sie auf die Tage verteilt. Neu: Kilometerstände nachtragen (Statistik › Kilometer & Verbrauch)"], ["1.0", 1, "2026.11.4", "Stabil: Laden mit Sonne und nach Preis, Planung bis zur Abfahrt, Ladestatistik mit Nachweis, go-e und andere Wallboxen, mehrere Fahrzeuge und Gastfahrzeug, Modus beim Anstecken – keine Änderungen gegenüber dem Release-Kandidaten"], ["0.9", 10, "2026.11.4b37", "Release-Kandidat: Modus beim Anstecken je Fahrzeug, Befehls-Rückmeldung (kein „von Hand umgestellt“ mehr bei nicht angekommenem Befehl), veralteter Ladestand mit Schätzung, Diagnose, Einrichtungs-Check erweitert, Entscheidungen bleiben nach Neustart"], ["0.9", 9, "2026.11.4b36", "„Wer lädt gerade?“: Gastfahrzeug oder ein Fahrzeug von Hand wählen (bis zum Abstecken); Gastfahrzeug auch beim Bearbeiten von Ladungen"], ["0.9", 8, "2026.11.4b23", "„Nur mit Karte“ bei offener Zugangskontrolle der go-e: Ladelimit gilt trotzdem (vorher lud die Wallbox ohne Karte ungeregelt bis 100 %); nachts keine Sonne mehr in der Statistik, Sonnenanteil von Hand änderbar"], ["0.9", 7, "2026.11.3", "Laufende Ladung überlebt einen Neustart von Home Assistant, fehlende kWh zuerst der Ladung zurechnen, Hinweis in der Tagesansicht; go-e-Import, mehrere Ladungen bearbeiten, Kosten ändern, Kilometer-Statistik"], ["0.9", 6, "2026.11.3b24", "Carport-Szene näher an der Wirklichkeit: Kabelkanal am Träger, Wechselrichter an der Hauswand, Netzstrom aus dem Haus, Ladekabel vor dem Auto mit Typ-2-Stecker in der Ladeklappe; nach dem Zurückwechseln in die App keine leeren Werte mehr; „Heute“ übersichtlicher"], ["0.9", 5, "2026.11.3b23", "Eine Ladung reicht bis zum Abstecken (kein neuer Eintrag nach Phasenwechsel), getrennte Teile zusammenführen, Ladenachweis als echte PDF-Datei"], ["0.9", 4, "2026.11.3b22", "Überschuss-Balken mit eingestellter Leistung, Start/Stopp mit Restzeit, Überschuss-Vorschau, Abfahrt aus dem Kalender je Fahrzeug (Lab übernommen), Tablet-Wandansicht, Strompreis-Chip, Kilometer & Verbrauch in der Statistik"], ["0.9", 3, "2026.11.3b20", "Laden startete nach einem Stopp nicht wieder (Wallbox meldete „fertig“); Ziel-Etikett bleibt in der Karte"], ["0.9", 2, "2026.11.3b18", "Ladungen bearbeiten: Fahrzeug-Werte rechnen mit, jede Änderung wird angezeigt, „Unbekannt“ zuordnen"], ["0.9", 1, "2026.11.3b17", "Vorabversion: Hausakku nicht ins Auto entladen, Auto vor dem Hausakku, § 14a Dimmen, Anwesenheit, Ladenachweis, Ladungen bearbeiten, Startseite, robuster bei Funkstille und alten Werten"], ["0.8", 1, "2026.11.3b16", "Planung als ein Band mit Satz, Statistik mit Tag/Woche/Monat/Jahr, pro 100 km und je Karte, geschätzter Ladestand ohne Sensor, Sensoren und Ereignis „Ladung beendet“"], ["0.7", 2, "2026.11.3b16", "Autos realistischer gezeichnet: echte Proportionen, Radläufe, Aero-Felgen, LED-Licht, Spiegelungen, Ladeklappe mit Stecker"], ["0.7", 1, "2026.11.3b16", "Neue Optik: Carport-Szene als Banner, Satz-Zeile, Ladeband bis zum Ziel, Kacheln 2.0, Modus-Karten, Heute-Zeitleiste, „Warum gerade so?“, Register „Fahrzeuge“, Handy und Hell"], ["0.6", 1, "2026.11.3b16", "Technik-Stufe: ein Ladeplan aus dem Backend, Sensoren und Aussehen je Fahrzeug, Quellen aus Haus-Werten und Modul 16, andere Wallboxen über Home Assistant, Tests"], ["0.5", 3, "2026.11.2b10", "Nach dem Umschalten der Phasen gilt „fertig“ kurz als Pause, die Ladung läuft weiter; Akkukapazität mit einer Nachkommastelle"], ["0.5", 2, "2026.11.1b15", "Uhrzeit-Felder aus Stunde und Minute statt Auswahlrad: kein Absturz mehr in der Mac-App von Home Assistant"], ["0.5", 1, "3.0.6.5", "Start der Zählung"]] },
  wx: { v: "1.1", b: 3, d: "2026-12-17", p: "2026.12.3n14", log: [["1.1", 3, "2026.12.3n14", "Unwetter-Vorsorge nennt den gemeinsamen Ladestand mehrerer Speicher"], ["1.1", 2, "2026.12.2n35", "Lab Wäsche-Wetter nutzt die Messwerte aus Modul 9 (Wetterstation, Regen-Melder)"], ["1.1", 1, "2026.12.2n35", "Wetterstation: Regen-Melder (nass/trocken) für Fenster-Erinnerung bei Regenbeginn und Glätte, Regenmenge in mm für Modul 10"], ["1.0", 4, "2026.11.5b13", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Jetzt, 48 Stunden, Karte), Wetter-Szene als Ruhebild bei einer Warnung"], ["1.0", 3, "2026.11.4b3", "Wetterkarte zeigt Warnungen und Regen wieder"], ["1.0", 2, "2026.11.4b2", "Wetterkarte flackert nicht mehr"], ["1.0", 1, "2026.11.4b1", "Stabil: DWD-Wetterkarte (Warnungen und Regenradar), Rückblick, schneller warnen, Speichern nur bei Änderung, Änderungsverlauf mit Rückgängig, Feinschliff"], ["0.9", 1, "2026.11.3b11", "Vorabversion: Vorsorge (Akku, Auto, Hitzeschutz, Frost), Alarm auf dem Wandtablet, Startseite mit amtlichen Warnungen und Stufen, Sensoren und Ereignis für Automationen, Verlauf mit Filter"], ["0.8", 1, "2026.11.3b11", "48-Stunden-Zeitleiste, Aktionen als Ablaufkarten mit Stufe, Bedingung, Verzögerung und Aussperrschutz, Quittieren, Aussetzen, Knöpfe in der Meldung, Einstellungen mit Reitern"], ["0.7", 1, "2026.11.3b11", "Neue Optik Stufe 1: Wetter-Szene als Banner, Warnkacheln 2.0 mit Bogen, Stufenfarben wie beim DWD, Handy-Ansicht"], ["0.6", 1, "2026.11.3b11", "Stufe 1 der Fertigstellung: alle amtlichen Warnungen mit Vorabinformation, Stufen 1–4, Hagel getrennt, Starkregen in mm/h, Glätte, Wetterquelle wird geprüft"], ["0.5", 2, "3.0.7.0", "Auswahlfelder klappen nicht mehr von selbst zu, wenn Home Assistant neue Werte meldet"], ["0.5", 1, "3.0.6.5", "Start der Zählung"]] },
  ga: { v: "0.55", b: 58, d: "2026-12-18", p: "2026.12.3n18", log: [["0.55", 58, "2026.12.3n18", "Neuaufbau Build 9: neues Menü. Kopfzeile mit Symbolen, Werkzeuge und Zoom in der Szene, vier Reiter (Bauen, Auswahl, Leitungen, Plan), Schublade am Handy, Ansicht mit einklappbaren Abschnitten. Alle Funktionen bleiben, es wird nichts geschaltet."], ["0.54", 57, "2026.12.3n17", "Fix: Ziehen mit dem Finger am Tablet (Bausteine, Fläche, Plan, Zoom, Verschieben) wurde vom Browser als Seitenwischen übernommen und abgebrochen."], ["0.54", 57, "2026.12.3n16", "Neuaufbau Build 8: Planbild unterlegen (Foto oder Zeichnung, Maßstab per zwei Punkte, Deckkraft, Drehen, Sperren) und Kreuzungen von Leitungen (Brücke oder tiefer, Prüfung). Datenversion 5. Schaltet nichts."], ["0.53", 56, "2026.12.3n15", "Neuaufbau Build 7: Wasserfluss durch die Leitungen, Leck, Frost, Tag und Nacht (Probelauf mit Beispielwerten, schaltet nichts). Dazu Zoomen und Verschieben mit zwei Fingern am Tablet und Handy."], ["0.52", 55, "2026.12.3n13", "Neuaufbau Build 6: Leitungen. Bausteine haben benannte Anschlüsse, Leitungen aus Glas werden von Anschluss zu Anschluss gezogen (Regenwasser, Druck, Tropf, Überlauf, DN 16 bis 32, unter oder über der Erde). Prüfung, Stückliste mit Längen und Ebenen Oben/Beides/Unten auch für den eigenen Garten. Schaltet nichts."], ["0.51", 54, "2026.12.3n12", "Neuaufbau Build 4 und 5: Grundstück als Vieleck (Ecken ziehen, hinzufügen, löschen, Vorlagen), Bausteine und Grundstück in jedem Winkel drehen, An Kante ausrichten. Dazu Raster bis 5 cm, Zoom, Fangen, Hilfslinien und Messen. Schaltet nichts."], ["0.49", 52, "2026.12.3n11", "Neuaufbau Build 3: Grundstück. Größe (5 × 5 bis 60 × 40 m) und Lage frei änderbar, per Griffen, Plus/Minus oder Ziehen, mit oder ohne Inhalt. Schaltet nichts."], ["0.48", 51, "2026.12.3n2", "Neuaufbau Build 2: Bauen in 3D. Bausteine setzen, verschieben, drehen, anpassen und speichern (nur Administratoren). Schaltet nichts."], ["0.47", 50, "2026.12.2n91", "Neuaufbau Build 1: 3D-Szene mit Beispielgarten, Wasserglas-Zisterne, Glas-Leitungen und Ebenen Oben/Beides/Unten. Schaltet nichts."], ["0.46", 49, "2026.12.2n90", "Neuaufbau: Inhalt von Modul 10 komplett entfernt."]] },
  sf: { v: "1.0", b: 2, d: "2026-11-27", p: "2026.11.5b13", log: [["1.0", 2, "2026.11.5b13", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Übersicht, Melder, Grundriss)"], ["1.0", 1, "2026.11.4", "Stabil: Alarm mit Stufen und „Verstanden“, Melder-Übersicht mit Batterien und Prüfungen, Test am Melder wird erkannt, Grundriss mit Ausgängen, Diagnose und Anleitung – keine Änderungen gegenüber der Testwoche"], ["0.9", 12, "2026.11.4b39", "Testwoche: Stufen mit eigener Melderart, Fehlalarm zählt nicht als Prüfung, Mitteilungen verschwinden am Alarmende, Kontaktperson bekommt Entwarnung, Selbsttest in der Ruhezeit, Diagnose, Anleitung"], ["0.9", 11, "2026.11.4b39", "Quellen-Wächter (eine Meldung, wenn alle Melder einer Quelle ausfallen), Wochen-Selbsttest, Sensoren „nicht erreichbar“ und „Letzter Alarm“, Dienste für Automationen, Abzeichen „Vorab“"], ["0.9", 10, "2026.11.4b21", "Anpassen in der Übersicht, Ereignisse kompakt"], ["0.9", 9, "2026.11.4b20", "Grundriss: Durchgang und Räume mit gestricheltem Rand"], ["0.9", 8, "2026.11.4b19", "Ausgänge im Grundriss selbst markieren: Außentür oder Treppe nach unten"], ["0.9", 7, "2026.11.4b18", "Test per Testknopf wird automatisch eingetragen (Test-Entität oder kurzer Alarm)"], ["0.9", 6, "2026.11.4b17", "Test per Testknopf wird sofort erkannt und eingetragen"], ["0.9", 5, "2026.11.4b16", "Räume im Grundriss mit freier Form: L, T, U und beliebige Ecken"], ["0.9", 4, "2026.11.4b15", "Grundriss-Bearbeiten-Feld und Batterie-Verlauf auf dem Tablet korrigiert"], ["0.9", 3, "2026.11.4b14", "Batterie-Verlauf mit festem Maximum, Einbaudatum als Kalender-Karte statt Monatsrad"], ["0.9", 2, "2026.11.4b13", "Neue Menüstruktur: Reiter Melder, Melder-Seite, Einstellungen mit Bereichs-Reitern, Auswahl-Seiten statt Aufklappmenüs"], ["0.9", 1, "2026.11.4b12", "Vorabversion: Einstellungsfenster und Auswahlmenüs in der neuen Optik"], ["0.8", 5, "2026.11.4b11", "Kein roter Alarm mehr beim Zurückwechseln in die App (Warndienste, Ladephase)"], ["0.8", 4, "2026.11.4b10", "Warndienst-Sensoren (z. B. NINA) lösen keinen Alarm mehr aus"], ["0.8", 3, "2026.11.4b9", "Grundriss 2.0 (Fluchtweg um Wände herum, Maßstab, Abdeckung, Halos, Rückgängig, Mehrfachauswahl), PDF-Dateien über das Teilen-Menü, Anwesenheit wie Modul 6"], ["0.8", 2, "2026.11.4b8", "Alle Reiter in der neuen Optik: Übersicht mit „Als Nächstes“, Grundriss mit Kacheln, Legende und Melderliste, Wartung mit Kennzahlen und Lebensdauer-Karten, Einstellungen mit Sprungleiste"], ["0.8", 1, "2026.11.4b7", "Ausgeschaltete Melder ohne Warnungen (Frage nach langer Funkstille), Alarm mit Stufen und „Verstanden“, Alarm-Ansicht für Handy und Wandtablet, Fehlalarm-Hilfe, Fluchtweg im Grundriss, Sensoren und Ereignis für Automationen"], ["0.7", 1, "2026.11.4b5", "Neue Optik: Haus-Szene im Banner, Kennzahl-Kacheln, Zeitleiste, Melder-Karten 2.0 mit Detailblatt, Wartung mit Jahresband und Batterie-Prognose; Schalter „Karten wie bisher“"], ["0.6", 1, "2026.11.4b5", "Technik: Melder-Ausfall in Sekunden erkannt, Plan und Hintergrundbild in eigenem Speicher, Batterie-Prognose seit dem letzten Tausch mit früher Erinnerung, Schema-Version, Tests"], ["0.5", 4, "2026.11.1b16", "Neue Tag-Aktion „Melder geprüft“ für ein NFC-Tag neben dem Melder"], ["0.5", 3, "2026.11.1b15", "Uhrzeit-Felder aus Stunde und Minute statt Auswahlrad: kein Absturz mehr in der Mac-App von Home Assistant"], ["0.5", 2, "3.0.7.0", "Auswahlfelder klappen nicht mehr von selbst zu, wenn Home Assistant neue Werte meldet"], ["0.5", 1, "3.0.6.5", "Start der Zählung"]] },
  pl: { v: "0.1", b: 3, d: "2026-11-27", p: "2026.11.5b15", log: [["0.1", 3, "2026.11.5b15", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Jetzt, Vorschau, Fahrplan)"], ["0.1", 2, "2026.11.4b48", "Neues Banner: Pool mit Wellen und Saunahütte, Außentemperatur, PV-Überschuss und Strompreis"], ["0.1", 1, "3.0.6.5", "Start der Zählung"]] },
  bt: { v: "0.1", b: 3, d: "2026-11-27", p: "2026.11.5b15", log: [["0.1", 3, "2026.11.5b15", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Jetzt, Vorschau, Fahrplan)"], ["0.1", 2, "2026.11.4b48", "Neues Banner: Akku mit Füllstand und PV-Dach, Fluss bei PV-Überschuss, Untergrenze aus Modul 1"], ["0.1", 1, "3.0.6.5", "Start der Zählung"]] },
  dt: { v: "1.0", b: 2, d: "2026-12-16", p: "2026.12.3n6", log: [["1.0", 2, "2026.12.3n6", "Erinnerung wird gelöscht, wenn ein Gerät als Dauerverbraucher eingestellt wird"], ["1.0", 1, "2026.12.2n37", "Stabil: Preise heute und morgen in Viertelstunden, Tibber direkt und Preis-Sensoren, bestes Fenster je Gerät, Preisalarm, Tarif-Check „Lohnt sich dein Tarif?“, Ersparnis im Monat, Tablet-Modus – keine Änderungen gegenüber der Vorabversion"], ["0.9", 2, "2026.11.5b10", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Preise, Geräte, Tarif-Check), Preisgrenze der Frost-Heizer"], ["0.9", 1, "2026.11.4b38", "Vorabversion: „Lohnt sich dein Tarif?“ (Monat und Jahr gegen Festpreis), Kachel „Gespart im Monat“, Wochenansicht, Daten prüfen, Hinweis auf der Startseite bei negativen Preisen, Sensor Ersparnis Monat, Diagnose"], ["0.8", 1, "2026.11.4b1", "Bestes Fenster je Gerät, Preisalarm, Sensoren und Ereignis"], ["0.7", 1, "2026.11.4b1", "Neue Optik: Preisband-Banner, Kacheln 2.0, Heute und morgen mit Sonne"], ["0.6", 1, "2026.11.4b1", "Tarif-Dienst: Tibber direkt, Preis-Sensoren, Viertelstunden, morgen, Endpreis, Push"], ["0.5", 1, "3.0.6.5", "Start der Zählung"]] },
  wa: { v: "0.2", b: 4, d: "2026-11-27", p: "2026.11.5b14", log: [["0.2", 4, "2026.11.5b14", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Termine, Jahr, Erledigt)"], ["0.2", 3, "2026.11.4b46", "Neues Banner: Kalenderblatt mit dem nächsten Termin und Ampel-Ringen für die wichtigsten Termine"], ["0.2", 2, "2026.11.4b40", "Termine: eigener Speicher, anlegen, bearbeiten, löschen, Abstand in Tagen bis Jahren, Vorlagen, Erledigt mit Rückgängig, Ampel mit Vorwarnung, Kosten des Jahres, Diagnose"], ["0.1", 1, "3.0.6.5", "Start der Zählung"]] },
  sp: { v: "1.1", b: 3, d: "2026-12-16", p: "2026.12.3n7", log: [["1.1", 3, "2026.12.3n7", "Beste Zeit rechnet mit dem gelernten Verbrauch je Lauf aus Modul 4 statt mit Richtwerten"], ["1.1", 2, "2026.12.3n6", "Beste Zeit nennt nur noch, wofür die erwartete Sonne reicht, auch in der Ansicht wie bisher"], ["1.1", 1, "2026.12.2n77", "Eigene Prognose als neue Quelle: Wetter von Open-Meteo, bis zu 8 Anlagen mit mehreren Flächen (z. B. Süd + West), Wechselrichter-Grenze, Verschattung lernen"], ["1.0", 4, "2026.12.2n48", "Handy: Ring in „Heute erzeugt“ und „Treffsicherheit“ sitzt wieder sauber um das Bild"], ["1.0", 3, "2026.11.5b10", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Prognose, Treffsicherheit, Anlagen)"], ["1.0", 2, "2026.11.3b12", "Anlagen wählen: mehrere Prognose-Dienste (Forecast.Solar, Solcast, Open-Meteo) für dasselbe Dach werden nicht mehr ungefragt addiert – Auswahl je Anlage, „Nur …“-Knöpfe, Vorgabe aus dem Energie-Dashboard, Warnung auf der Seite; Korrektur lernt nach einer Änderung neu"], ["1.0", 1, "2026.11.3b8", "Stabil: Anlagen einzeln, fünf Sensoren für Automationen (heute, morgen, Rest heute, korrigiert, beste Zeit), Kachel mit Sonnenbogen auf der Startseite, Tablet-Wand, Ertragssensor aus dem Energie-Dashboard vorschlagen, Einrichtungs-Check, Lab „Lernfaktor“ fest eingebaut"], ["0.9", 5, "2026.11.3b8", "Treffsicherheit & Tipps: korrigierte Prognose (lernt aus 14 Tagen), Tage im Vergleich 7/14/30 und Treffer-Kalender mit Tag als Kurve, Empfehlungen mit Startzeit, Hinweis bei Schnee oder Störung"], ["0.9", 4, "2026.11.3b7", "Technik: Prognose über die Energie-Schnittstelle (Forecast.Solar, Solcast, Open-Meteo), Solcast-Sensoren, Ertrag je Stunde aus der Langzeitstatistik, Kurve von heute früh als Messlatte, Speicher mit Schema-Version (400 Tage), Abruf nur alle 30 Min. im Hintergrund"], ["0.9", 3, "2026.11.3b7", "Neue Optik Stufe 1: Sonnenbogen-Banner (nachts Mond und morgen), Kacheln mit HD-Bildern und Ring, Prognose und Ertrag je Stunde in einer Kurve, beste Zeit mit Geräten und Knopf ins Modul, Preisband, Verlauf mit Abweichung je Tag, Handy und Hell, Schalter „Wie bisher“"], ["0.9", 2, "3.0.7.0", "Auswahlfelder klappen nicht mehr von selbst zu, wenn Home Assistant neue Werte meldet"], ["0.9", 1, "3.0.6.5", "Start der Zählung"]] },
  ef: { v: "1.6", b: 1, d: "2026-12-17", p: "2026.12.3n14", log: [["1.6", 1, "2026.12.3n14", "Zweiter Speicher: Schnellstart mit beiden Akkus, Akku-Modus je Speicher, Einzelwerte im Strom-Reiter, vier Kreise in der Neuen Ansicht"], ["1.5", 11, "2026.12.2n29", "Strom-Reiter wackelt beim Nachladen nicht mehr: Höhe je Zeitraum wird gehalten"], ["1.5", 10, "2026.12.1n21", "Advents-Chip und Balken auf dem Handy korrigiert, klarere Texte in Blick nach vorn, ruhigere Seitenposition"], ["1.5", 9, "2026.12.1n20", "Neue Ansicht auch auf dem Handy und in der Wand-Ansicht (quer und hoch)"], ["1.5", 8, "2026.12.1n19", "Blick nach vorn (In 2 Stunden), Netzbezug-Spitzen erklärt (Zeitreise und Strom-Reiter)"], ["1.5", 7, "2026.12.1n18", "Prognose-Linie in der Zeitreise, Herkunft je Verbraucher (Solar, Akku, Netz)"], ["1.5", 6, "2026.12.1n17", "Kompaktkarte und Kachel für die Startseite, Statuszeile in der Ruhe-Ansicht, Akku-Kapazität"], ["1.5", 5, "2026.12.1n16", "Mehr Platz oben für die Kreise, Kreise nie auf dem Haus, kein Flackern mehr"], ["1.5", 4, "2026.12.1n15", "Ladestand des Akkus in Karte und Kreis (neues Feld), Advents-Chip links im Banner, Kreise bleiben im Rahmen"], ["1.5", 3, "2026.12.1n14", "Akku-Modus (Automatisch, Einzelwerte, Modus-Entität) mit Ziel-Ladestand, Quellen-Kreise auf einer Linie, Haus im Banner tiefer"], ["1.5", 2, "2026.12.1n13", "Detail-Blatt öffnet wieder, Karten unter dem Haus schmaler"], ["1.5", 1, "2026.12.1n12", "Neue Ansicht (Auswahl): Quellen-Kreise, Verbraucher-Karten, Jetzt-Tipp, Heute woher/wohin, Zeitreise"], ["1.4", 2, "2026.12.1n11", "Verbindungen, zweiter Teil: Ladeart am Auto-Symbol (Sonne, Sonne + Netz, Voll) aus Modul 8"], ["1.4", 1, "2026.12.1n10", "Verbindungen, erster Teil: Strompreis am Netz-Symbol (günstig/mittel/teuer), Weg ins Modul 3, Preis im Detail-Blatt"], ["1.3", 1, "2026.12.1n9", "Optik 2.0: Teilchen auf den Linien (Auswahl), ein gemeinsamer Zeichen-Takt, Muster für Farbsehschwäche, Mini-Sankey „Heute“, Detail-Blatt je Kachel"], ["1.2", 1, "2026.12.1n8", "Fundament: Fluss-Rechner im Backend (ruhiger, ohne Flackern), Glättung und Hysterese, Bilanz-Prüfung mit Vorzeichen-Tipp, Kacheln folgen den Haus-Werten, Sensoren für Automationen"], ["1.1", 3, "2026.11.5b8", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Jetzt, Strom), Ruhebild Hausfluss"], ["1.1", 2, "2026.11.3", "Bis zu vier Kacheln links und rechts und zwei unten, bis zu fünf Quellen am Handy, hellere Kacheln, Verbraucher mit Solar-Anteil genauer"], ["1.1", 1, "2026.11.3b19", "Strom-Reiter: „Woher kam der Strom?“ mit Anteil von Solar, Akku und Netz, Akku- und Netz-Bilanz und wohin der Solarstrom ging"], ["1.0", 1, "2026.11.3b6", "Stabil: Schnellstart aus den Haus-Werten, Einrichtungs-Prüfung, Kosten im Strom-Reiter und Vorteil heute auf dem Tablet, Fluss-Bild als Bild teilen, Tablet-Modus zeichnet nur alle 5 s neu, Feinschliff der Optik (Haus als freier Ring, ruhigere Kacheln, klarere Schrift)"], ["0.9", 1, "2026.11.3b5", "Vorabversion: Strom-Reiter mit Lichtsäulen und Verbrauchern mit Solar-Anteil (Tag/Woche/Monat/Jahr), Animationen „Voll“, Kacheln ziehen, Vorlagen, Gruppen-Kachel, Tageswerte-Leiste, Sponsor-Abzeichen im Banner"], ["0.8", 1, "2026.11.3b5", "Banner & Themen (Konzept Neue Optik A, F, H): Lichtband-Banner mit Herkunfts-Balken, Themen Nachtglas, Blaupause, Sternenhimmel, Haus im Garten, Kachelform Rund, Hell-Variante, Handy als Fluss-Spalte oder Kachel-Raster, Wand-Ansicht im Tablet-Modus mit Ruhebild"], ["0.7", 1, "2026.11.3b5", "Linien & Haus (Konzept Neue Optik C/D): Leuchtlinien mit Stärke nach Leistung und Verlauf als Option, Haus mit Herkunfts-Ring und wählbarem Haus-Bild, Bilder mit Zustand (Läuft ab, Ladestand-Ring), Status-Punkt, Kachel „keine Daten“"], ["0.6", 3, "2026.11.2b10", "Eigenes mdi-Symbol: „Mdi:…“ (iPhone) und „_“ werden richtig übernommen, sonst ein Hinweis"], ["0.6", 2, "2026.11.2b3", "Aktive Kacheln heben sich deutlicher von ruhenden ab"], ["0.6", 1, "2026.11.2b2", "24 HD-Bilder im Bildkatalog, alte Symbole einmalig umgestellt (Schalter „Alte Symbole behalten“), ruhige Kacheln ohne farbigen Rahmen"], ["0.5", 6, "3.0.7.6", "Fluss in den Linien richtet sich nach der Leistung: wenig Watt wenige langsame Punkte, viel Watt viele schnelle"], ["0.5", 5, "3.0.7.5", "Handy: die beiden oberen Kacheln stehen nebeneinander mittig über dem Haus"], ["0.5", 4, "3.0.7.4", "Fluss in den Linien läuft durchgängig (drei Punkte, bleibt beim Neuzeichnen im Takt, kein Punkt mehr oben links), Handy-Ansicht wie Tablet: Haus mittig, Linien wie im Vorbild"], ["0.5", 3, "3.0.7.3", "Jetzt-Ansicht flackerte bei neuen Werten: Kachelgröße und Linien stehen jetzt schon beim Neuzeichnen"], ["0.5", 2, "3.0.7.2", "Fluss-Bild passt sich Tablet und Desktop an (Kachelgröße nach der Höhe, Einstellung „Größe“), Banner bleibt oben, Umschalter „Jetzt | Strom“, Linien wie im Vorbild, Haus mittig"], ["0.5", 1, "3.0.6.5", "Start der Zählung"]] },
};
/* Letzter Stand von Modul 8 (Wallbox, Statistik, Vorhersage) über die Lebensdauer einer Seite hinaus: Die Home-Assistant-App baut die
   Seite nach dem Zurückwechseln teils neu auf – dann wird sofort der letzte Stand gezeigt und im Hintergrund aktualisiert. */
const FH_CACHE = (window.__fhCache = window.__fhCache || {});
/* Max-Cockpit: ein Satz aus offenen Vorschlägen, Wächter und Version (n77). Nur vorhandene Angaben, nichts Neues wird gerechnet. */
const mxSummary = (n, waechter, ver) => [n == null ? "" : n > 0 ? `${n} ${n === 1 ? "Vorschlag wartet" : "Vorschläge warten"}` : "Keine offenen Vorschläge", waechter == null ? "" : `Wächter ${waechter ? "an" : "aus"}`, ver ? `Beta ${ver}` : ""].filter(Boolean).join(" · ");
/* Automatisch aus CHANGELOG.md erzeugt (frontend-src/build.py). Nicht von Hand ändern. */
const REL = [{"v":"2027.1.1n4","d":"2026-12-22","t":["Startseite · Heute entschieden","Warum?","Rückgängig"],"c":[]},{"v":"2027.1.1n3","d":"2026-12-22","t":["Handy · Modul wechseln","Behoben: Handy · Anpassen","Behoben: Handy · Suche"],"c":[]},{"v":"2027.1.1n2","d":"2026-12-21","t":["Modul 1 · Fehlende Messräume","Oberfläche · Leistung","Modul 1 · Fehlende Messräume"],"c":[]},{"v":"2027.1.1n1","d":"2026-12-21","t":["Oberfläche · Neuaufbau","Startseite · Heute","Suche und Befehle"],"c":[]},{"v":"2026.12.3n52","d":"2026-12-20","t":["Behoben: Modul 4 · Beste Startzeit","Behoben: Modul 4 · Rückfall auf das 7-Tage-Mittel","Behoben: Morgen-Briefing, Wächter „Woche voraus“ und Haus-Autopilot"],"c":[]},{"v":"2026.12.3n51","d":"2026-12-19","t":["Neues Banner auf dem Handy","Reiter für die Leiste","„⋯“ Mehr"],"c":[]},{"v":"2026.12.3n50","d":"2026-12-19","t":["Store statt Addons im Kopf"],"c":[]},{"v":"2026.12.3n49","d":"2026-12-19","t":["„Strom & Wärme“ als Wasserzeichen","Labs und Addons im Kopf"],"c":[]}];
/* Version dieser Oberfläche (aus manifest.json). Weicht sie von der installierten ab, läuft im Browser noch die alte Seite. */
const FE_VER = "2027.1.1n4";
let CSS_MAIN = "";

/* Modul 8 · Import aus go-e */
let CSS_GOE = "";
/* Modul 1 · Raumkarte 2.0 */
let CSS_RK = "";
/* Sponsor-Lounge · Mit GitHub freischalten (Konzept Sponsor-Freischaltung, Stufe 2) */
let CSS_GH = "";
/* Support-Tickets (Liste, Neues Ticket, Verlauf) */
let CSS_SUP = "";
/* Modul 11 · Neue Optik (v0.7) */
let CSS_SF2 = "";
/* Versions-Statistik: Popup und Seite in Einstellungen → System */
let CSS_STS = "";
/* Modul 15 · Wartung & Erinnerungen (v0.2 Build 2): Termine, Ampel, Bearbeiten */
let CSS_WT = "";
/* Weihnachts-Theme (Build 1): Lichterkette, Adventskranz, Countdown, Raum-Symbole, Einstellungen */
let CSS_SAI = "";
/* Szenen-Banner für die restlichen Module (Build 1): Bild rechts, Verlauf zur Kartenfarbe, Versions-Plakette */
let CSS_SB = "";
/* Sponsor-Max-Extras (2026.11.4.4b4): Wohnklima-Zeugnis, Heizkosten je Raum, Wand-Tablet-Extras */
let CSS_MQX = "";
/* Umfragen: Popup, Karte auf der Startseite, Punkt am Einstellungen-Knopf */
let CSS_UMF = "";
/* Modul 16 · Eigene Prognose: Einstellungen (Anlagen-Karten) */
let CSS_SPO = "";
/* Look je Modul (Next): Farbe, Symbol, Mini-Szene. Quelle für Kopf, Banner und Müll-Banner. */
const s2i = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const s2s = (d) => `<svg class="sz" viewBox="0 0 200 120" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const S2LOOK = {
  gr: ["#38bdf8", s2i('<path d="M8 22L24 8l16 14v18H8z" fill="currentColor" fill-opacity=".2"/><path d="M8 22L24 8l16 14v18H8zM24 24v16M8 30h16"/>'), s2s('<rect x="40" y="18" width="120" height="86" rx="4"/><path d="M40 60h64M104 18v86M104 74h56"/><path class="fl" d="M60 40h28M124 36h24M124 90h24" stroke-dasharray="4 6"/><path d="M92 60a12 12 0 0 1 12 12"/>')],
  home: ["#2dd4bf", s2i('<path d="M34 30A14 14 0 0 1 18 10a14 14 0 1 0 16 20z" fill="currentColor" fill-opacity=".25"/><path d="M36 8v6M33 11h6" stroke-width="2.5"/>'), s2s('<path d="M10 110h180M30 110V70l30-22 30 22v40M110 110V60h30v50M150 110V80h30v30"/><path d="M160 28a12 12 0 1 0 12 14 10 10 0 0 1-12-14z"/><circle cx="120" cy="22" r="1.5"/><circle cx="90" cy="14" r="1.5"/>')],
  ww: ["#fb7a54", s2i('<path d="M24 6C17 16 12 22 12 29a12 12 0 0 0 24 0c0-7-5-13-12-23z" fill="currentColor" fill-opacity=".25"/><path d="M18 31a6 6 0 0 0 6 6" stroke-width="2.5"/>'), s2s('<rect x="110" y="14" width="64" height="92" rx="14"/><path d="M110 56q16-8 32 0t32 0"/><path class="fl" d="M142 106v8M60 106h50" stroke-dasharray="5 7"/><path d="M28 40c-6 10-10 14-10 20a10 10 0 0 0 20 0c0-6-4-10-10-20z"/>')],
  en: ["#f5b73b", s2i('<circle cx="24" cy="24" r="8" fill="currentColor" fill-opacity=".25"/><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2"/>'), s2s('<path d="M20 110h160M40 110V62l50-34 50 34v48"/><path d="M150 40a26 26 0 0 1 36 0" stroke-dasharray="3 6"/><circle cx="168" cy="22" r="9"/><path class="fl" d="M90 110V86M90 86h60" stroke-dasharray="5 7"/>')],
  ev: ["#34d399", s2i('<path d="M7 29l3-9a4 4 0 0 1 4-3h20a4 4 0 0 1 4 3l3 9v6H7z" fill="currentColor" fill-opacity=".2"/><circle cx="14" cy="35" r="3"/><circle cx="34" cy="35" r="3"/><path d="M25 21l-4 6h6l-4 6" stroke-width="2.5"/>'), s2s('<path d="M10 108h180"/><path d="M30 92l8-24a10 10 0 0 1 10-8h60a10 10 0 0 1 10 8l8 24v14H30z"/><circle cx="52" cy="106" r="7"/><circle cx="130" cy="106" r="7"/><path class="fl" d="M150 40v26M150 40h26" stroke-dasharray="5 7"/><path d="M168 30l-8 14h10l-8 14"/>')],
  mu: ["#a3c93a", s2i('<path d="M12 14h24l-2 26H14z" fill="currentColor" fill-opacity=".2"/><path d="M9 14h30M19 14V9h10v5M20 21v13M28 21v13" stroke-width="2.5"/>'), s2s('<path d="M10 110h180"/><path d="M30 110l-3-48h34l-3 48zM24 62h46M40 62v-7h14v7"/><path d="M90 110l-3-58h34l-3 58zM84 52h46"/><path d="M150 110l-3-40h34l-3 40zM144 70h46"/>')],
  ga: ["#4ade80", s2i('<path d="M24 41V22M24 26c0-8-6-12-14-12 0 8 5 12 14 12zM24 22c0-7 5-11 13-11 0 7-4 11-13 11z" fill="currentColor" fill-opacity=".2"/>'), s2s('<path d="M10 110h180"/><path d="M40 110V70M40 84c0-14-10-20-22-20 0 12 8 20 22 20zM40 74c0-12 8-18 20-18 0 12-6 18-20 18z"/><path d="M110 110V60M110 76c0-16-12-24-26-24 0 14 10 24 26 24zM110 64c0-14 10-22 24-22 0 14-8 22-24 22z"/><path class="fl" d="M160 20v14M150 30l10 10 10-10" stroke-dasharray="4 6"/>')],
  wp: ["#f97316", s2i('<path d="M20 30V10a4 4 0 0 1 8 0v20a9 9 0 1 1-8 0z" fill="currentColor" fill-opacity=".2"/><path d="M24 16v18" stroke-width="2.5"/>'), s2s('<rect x="40" y="30" width="90" height="70" rx="8"/><circle cx="85" cy="65" r="22"/><path d="M85 43v44M63 65h44"/><path class="fl" d="M150 40c10 8-10 16 0 24s-10 16 0 24" stroke-dasharray="4 6"/>')],
  lu: ["#38bdf8", s2i('<circle cx="24" cy="24" r="3" fill="currentColor"/><path d="M24 21c-1-8 2-13 7-13 4 0 5 5 1 8-2 2-5 3-8 5zM27 24c8-1 13 2 13 7 0 4-5 5-8 1-2-2-3-5-5-8zM24 27c1 8-2 13-7 13-4 0-5-5-1-8 2-2 5-3 8-5zM21 24c-8 1-13-2-13-7 0-4 5-5 8-1 2 2 3 5 5 8z" fill="currentColor" fill-opacity=".2"/>'), s2s('<circle cx="75" cy="60" r="34"/><path d="M75 26c-8 20-8 28 0 34M109 60c-20-8-28-8-34 0M75 94c8-20 8-28 0-34M41 60c20 8 28 8 34 0"/><path class="fl" d="M130 40h50M130 60h60M130 80h45" stroke-dasharray="5 7"/>')],
  rb: ["#fbbf24", s2i('<path d="M8 8h32v6H8zM10 14v26M38 14v26M14 14v8M20 14v14M26 14v10M32 14v16" stroke-width="2.5"/><path d="M10 40h28"/>'), s2s('<rect x="40" y="16" width="80" height="88" rx="4"/><path d="M40 34h80M40 50h80M40 66h80" /><circle cx="160" cy="34" r="12"/><path class="fl" d="M160 8v6M184 34h-6M178 16l-4 4" stroke-dasharray="3 5"/>')],
  li: ["#facc15", s2i('<path d="M17 33c-4-3-6-7-6-11a13 13 0 0 1 26 0c0 4-2 8-6 11v4H17z" fill="currentColor" fill-opacity=".2"/><path d="M18 42h12M20 37h8"/>'), s2s('<path d="M100 14v16M100 30c-18 0-30 12-30 28 0 10 6 18 14 24v10h32V82c8-6 14-14 14-24 0-16-12-28-30-28z"/><path class="fl" d="M44 60H20M180 60h-24M52 28L36 18M148 28l16-10" stroke-dasharray="4 6"/>')],
  pl: ["#22d3ee", s2i('<path d="M6 30c4-4 8-4 12 0s8 4 12 0 8-4 12 0" /><path d="M6 38c4-4 8-4 12 0s8 4 12 0 8-4 12 0"/><path d="M16 24V10a4 4 0 0 1 8 0M30 24V10a4 4 0 0 1 8 0M16 16h22"/>'), s2s('<path d="M10 70c15-10 30-10 45 0s30 10 45 0 30-10 45 0 30 10 45 0"/><path class="fl" d="M10 92c15-10 30-10 45 0s30 10 45 0 30-10 45 0" stroke-dasharray="6 8"/><path d="M60 10v40M100 10v40M60 24h40"/>')],
  bt: ["#a78bfa", s2i('<rect x="8" y="14" width="30" height="20" rx="4" fill="currentColor" fill-opacity=".2"/><path d="M38 20h3v8h-3M25 18l-4 6h6l-4 6" stroke-width="2.5"/>'), s2s('<rect x="40" y="30" width="110" height="60" rx="10"/><path d="M150 50h12v20h-12"/><path class="fl" d="M56 60h70" stroke-dasharray="5 7"/><path d="M92 40l-10 20h14l-10 20"/>')],
  wa: ["#94a3b8", s2i('<path d="M31 10a9 9 0 0 0-9 12L9 35l4 4 13-13a9 9 0 0 0 12-9l-5 5-5-1-1-5z" fill="currentColor" fill-opacity=".2"/>'), s2s('<circle cx="100" cy="60" r="36"/><path d="M100 36v26l16 10"/><path class="fl" d="M30 60h20M150 60h20" stroke-dasharray="4 6"/>')],
  sp: ["#fbbf24", s2i('<circle cx="24" cy="24" r="8" fill="currentColor" fill-opacity=".25"/><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2"/>'), s2s('<path d="M10 110h180"/><path d="M20 100c30-70 90-70 130-10" stroke-dasharray="4 6" class="fl"/><circle cx="100" cy="36" r="14"/>')],
  ef: ["#818cf8", s2i('<path d="M26 6L12 26h10l-2 16 16-22H26z" fill="currentColor" fill-opacity=".2"/>'), s2s('<circle cx="100" cy="60" r="16"/><path class="fl" d="M84 60H30M116 60h54M100 44V14M100 76v30" stroke-dasharray="5 7"/><circle cx="24" cy="60" r="6"/><circle cx="176" cy="60" r="6"/>')],
  fh: ["#f97316", s2i('<rect x="9" y="7" width="30" height="34" rx="3" fill="currentColor" fill-opacity=".2"/><path d="M24 7v34M9 24h30"/>'), s2s('<rect x="40" y="16" width="70" height="88" rx="4"/><path d="M75 16v88M40 60h70"/><path class="fl" d="M130 104V50M130 50h6M130 62h6M130 74h6M130 86h6M146 104V50M146 50h6M146 62h6M146 74h6M146 86h6" stroke-dasharray="4 6"/>')],
  gs: ["#60a5fa", s2i('<path d="M17 6v9M31 6v9M12 15h24v8a12 12 0 0 1-24 0zM24 35v7" fill="none"/><path d="M12 15h24v8a12 12 0 0 1-24 0z" fill="currentColor" fill-opacity=".2"/>'), s2s('<rect x="50" y="14" width="80" height="94" rx="10"/><circle cx="90" cy="68" r="26"/><path class="fl" d="M72 68a18 18 0 0 1 36 0" stroke-dasharray="4 6"/><circle cx="68" cy="30" r="3"/><circle cx="80" cy="30" r="3"/>')],
  wx: ["#60a5fa", s2i('<path d="M14 36h19a8 8 0 0 0 1-16 11 11 0 0 0-21 3 7 7 0 0 0 1 13z" fill="currentColor" fill-opacity=".2"/><path d="M33 12v3M40 15l-2 2M42 22h-3" stroke-width="2.5"/>'), s2s('<path d="M30 80h90a22 22 0 0 0 4-43 34 34 0 0 0-64 8 18 18 0 0 0-30 35z"/><path class="fl" d="M150 90l-6 14M164 90l-6 14M178 90l-6 14" stroke-dasharray="4 6"/>')],
  sf: ["#f87171", s2i('<path d="M24 6l15 6v11c0 9-6 16-15 19-9-3-15-10-15-19V12z" fill="currentColor" fill-opacity=".2"/><path d="M17 24l5 5 9-10" stroke-width="2.5"/>'), s2s('<circle cx="100" cy="60" r="34"/><circle cx="100" cy="60" r="10"/><path class="fl" d="M60 60a40 40 0 0 1 8-24M140 60a40 40 0 0 0-8-24M48 60a52 52 0 0 1 12-34M152 60a52 52 0 0 0-12-34" stroke-dasharray="4 6"/>')],
  dt: ["#c084fc", s2i('<path d="M8 38V26M17 38V18M26 38V24M35 38V12" stroke-width="4"/><path d="M6 42h36" stroke-width="2.5"/>'), s2s('<path d="M10 108h180"/><path d="M24 108V70M54 108V50M84 108V82M114 108V40M144 108V64M174 108V90" stroke-width="10" opacity=".7"/><path class="fl" d="M10 30h180" stroke-dasharray="5 7"/>')],
  ab: ["#f472b6", s2i('<circle cx="24" cy="24" r="16" fill="currentColor" fill-opacity=".2"/><path d="M30 17a9 9 0 1 0 0 14M14 21h14M14 27h14" stroke-width="2.5"/>'), s2s('<rect x="40" y="20" width="90" height="84" rx="8"/><path d="M56 44h58M56 62h58M56 80h34"/><circle cx="160" cy="46" r="18"/><path class="fl" d="M160 36v20M154 42h12" stroke-dasharray="4 5"/>')],
  sr: ["#fb7185", s2i('<circle cx="24" cy="26" r="15" fill="currentColor" fill-opacity=".2"/><circle cx="24" cy="26" r="5"/><path d="M24 11V7M12 18l-3-2M36 18l3-2" stroke-width="2.5"/>'), s2s('<circle cx="80" cy="64" r="40"/><circle cx="80" cy="64" r="12"/><path class="fl" d="M140 90c10 0 14-10 24-10s14 10 24 10" stroke-dasharray="5 6"/><path d="M20 108h160"/>')],
};
const S2LOOK_DEF = ["#2dd4bf", s2i('<circle cx="24" cy="24" r="14" fill="currentColor" fill-opacity=".2"/><path d="M24 16v9l6 4"/>'), s2s('<circle cx="100" cy="60" r="36"/>')];
/* Startseite Neu (Next): Kopf, Kennzahlen-Reihe, Statuschip, Zeile. Farben nur aus den Theme-Variablen, dunkel und hell. */
let CSS_S2 = "";
/* Kopfbilder (Next, Look J): gezeichnete Szene je Modul als Bildstreifen oben im Kopf. Eigener Bereich, damit keine Namen kollidieren. */
const S2SZENE = (() => {
const DEFS=`<defs>
<linearGradient id="gMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fafcfe"/><stop offset=".5" stop-color="#c9d1db"/><stop offset="1" stop-color="#8b97a6"/></linearGradient>
<linearGradient id="gPl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cdd6e2"/></linearGradient>
<linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3f4ff"/><stop offset=".55" stop-color="#8fcaf3"/><stop offset="1" stop-color="#4b95d8"/></linearGradient>
<linearGradient id="gWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f1e9"/><stop offset="1" stop-color="#d3cabc"/></linearGradient>
<linearGradient id="gWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d09a62"/><stop offset="1" stop-color="#7d4f2c"/></linearGradient>
<linearGradient id="gGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86d96f"/><stop offset="1" stop-color="#2b8f45"/></linearGradient>
<linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5eb4ff"/><stop offset="1" stop-color="#dff2ff"/></linearGradient>
<linearGradient id="gStorm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4668"/><stop offset="1" stop-color="#8a97b8"/></linearGradient>
<linearGradient id="gWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fdcff"/><stop offset="1" stop-color="#1676cf"/></linearGradient>
<linearGradient id="gRoof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9604f"/><stop offset="1" stop-color="#8d2d28"/></linearGradient>
<linearGradient id="gDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a5565"/><stop offset="1" stop-color="#1b212a"/></linearGradient>
<linearGradient id="gSolar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a4f9a"/><stop offset=".5" stop-color="#16316b"/><stop offset="1" stop-color="#0d1f48"/></linearGradient>
<linearGradient id="gGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".5" stop-color="#f6c230"/><stop offset="1" stop-color="#b9831a"/></linearGradient>
<radialGradient id="gBloom" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient>
<radialGradient id="gBulb" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffd84d"/><stop offset="1" stop-color="#f3a21a"/></radialGradient>
<filter id="fS" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter>
<filter id="fSs" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>
</defs>`;

const sh=(x,y,w,h=5)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="#000" opacity=".38" filter="url(#fS)"/>`;
const hl=(d)=>`<path d="${d}" fill="#fff" opacity=".55"/>`;
const room=(a)=>`<rect width="320" height="130" fill="url(#gWall)"/><rect y="98" width="320" height="32" fill="url(#gWood)"/><path d="M0 98h320" stroke="#000" opacity=".25" stroke-width="1.5"/><path d="M0 110h320M0 122h320" stroke="#000" opacity=".12"/><rect x="0" y="94" width="320" height="5" fill="#fff" opacity=".7"/><rect width="320" height="130" fill="${a}" opacity=".12"/><ellipse cx="60" cy="20" rx="90" ry="40" fill="url(#gBloom)" opacity=".5"/>`;
const out=(a)=>`<rect width="320" height="130" fill="url(#gSky)"/><ellipse cx="270" cy="24" rx="70" ry="36" fill="url(#gBloom)"/><circle cx="270" cy="24" r="12" fill="#fffbe6"/><path d="M0 88Q70 70 140 86T320 80V130H0Z" fill="#5db35a"/><path d="M0 100Q90 90 170 98T320 94V130H0Z" fill="url(#gGrass)"/><path d="M-10 90Q40 60 100 88V92H-10Z" fill="#3f8f4c" opacity=".7"/>`;
const cloud=(x,y,s=1,o=.95,c='#fff')=>`<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><ellipse cx="0" cy="6" rx="24" ry="9" fill="#000" opacity=".18"/><circle cx="-8" cy="0" r="11" fill="${c}"/><circle cx="6" cy="-6" r="14" fill="${c}"/><circle cx="22" cy="0" r="10" fill="${c}"/><rect x="-18" y="0" width="50" height="10" rx="5" fill="${c}"/></g>`;
const win=(x,y,w,h,open=false)=>`<g><rect x="${x-4}" y="${y-4}" width="${w+8}" height="${h+8}" rx="3" fill="#fff"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#gGlass)"/><path d="M${x} ${y+h*.7}L${x+w*.55} ${y}H${x+w*.75}L${x+w*.2} ${y+h}H${x}Z" fill="#fff" opacity=".28"/><path d="M${x+w/2} ${y}v${h}M${x} ${y+h/2}h${w}" stroke="#fff" stroke-width="3"/></g>`;
const house=(x,y,w,h)=>`<g>${sh(x+w/2,y+h+2,w*.62,5)}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f4efe6"/><rect x="${x+w*.62}" y="${y}" width="${w*.38}" height="${h}" fill="#000" opacity=".12"/><polygon points="${x-8},${y+1} ${x+w/2},${y-30} ${x+w+8},${y+1}" fill="url(#gRoof)"/><polygon points="${x+w/2},${y-30} ${x+w+8},${y+1} ${x+w/2+10},${y+1}" fill="#000" opacity=".16"/><rect x="${x+w/2-9}" y="${y+h-30}" width="18" height="30" rx="2" fill="#7a4a2a"/><circle cx="${x+w/2+5}" cy="${y+h-14}" r="1.5" fill="#f6c230"/>${win(x+8,y+14,22,22)}${win(x+w-30,y+14,22,22)}</g>`;
const car=(x,y,c)=>`<g transform="translate(${x} ${y})">${sh(80,66,86,6)}<path d="M4 48c0-10 6-14 18-16l20-18c5-4 10-6 18-6h42c10 0 18 4 24 12l12 12c12 2 18 8 18 18v10H4z" fill="${c}"/><path d="M4 48c0-10 6-14 18-16l20-18c5-4 10-6 18-6h42c10 0 18 4 24 12l12 12" fill="none" stroke="#fff" stroke-width="2" opacity=".5"/><path d="M48 32l14-14c3-3 6-4 12-4h30v18zM112 32V14h6c6 0 12 3 16 9l8 9z" fill="url(#gGlass)"/><path d="M4 58h160v8H4z" fill="#000" opacity=".25"/><circle cx="42" cy="60" r="13" fill="#161b22"/><circle cx="42" cy="60" r="7" fill="url(#gMetal)"/><circle cx="130" cy="60" r="13" fill="#161b22"/><circle cx="130" cy="60" r="7" fill="url(#gMetal)"/><rect x="156" y="42" width="8" height="5" rx="2" fill="#ffe08a"/></g>`;
const SC={
fh:(a,b)=>`${room(a)}${win(36,18,64,56)}<path d="M36 74h64" stroke="#000" opacity=".15"/>${sh(210,100,60,5)}<rect x="170" y="44" width="84" height="54" rx="6" fill="url(#gPl)"/>${[0,1,2,3,4,5,6].map(i=>`<rect x="${178+i*11}" y="52" width="6" height="38" rx="3" fill="#dfe6ee"/><rect x="${178+i*11}" y="52" width="2.5" height="38" rx="1" fill="#fff"/>`).join('')}<rect x="170" y="44" width="84" height="6" rx="3" fill="#c0cad6"/><path d="M272 90c-9-12 9-18 0-34 18 10 22 24 9 34z" fill="#ff7a2e"/><path d="M273 90c-5-6 3-9 0-17 9 5 10 12 5 17z" fill="#ffd447"/>`,
ww:(a,b)=>`${room(a)}${sh(160,100,80,6)}<rect x="110" y="14" width="100" height="86" rx="14" fill="url(#gMetal)"/><rect x="118" y="20" width="84" height="74" rx="10" fill="#000" opacity=".1"/><rect x="152" y="30" width="16" height="48" rx="4" fill="url(#gDark)"/><rect x="154" y="32" width="12" height="${(1-.72)*44}" fill="#222"/><rect x="154" y="${32+(1-.72)*44}" width="12" height="${.72*44}" fill="#ff7a54"/><circle cx="160" cy="86" r="5" fill="#2b3340"/>${hl("M116 22q8-4 22-4l-18 74q-6-2-6-8z")}<path d="M226 60h30c10 0 14 6 14 14v26" stroke="url(#gMetal)" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M262 100q8 8 0 18" stroke="#5fd0ff" stroke-width="4" fill="none" opacity=".8"/><path d="M70 90c10-10 0-18 10-28M90 100c10-10 0-18 10-28" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>`,
en:(a,b)=>`${out(a)}${cloud(60,24,.9)}${house(120,56,86,46)}<polygon points="116,52 163,28 210,52 204,56 163,36 122,56" fill="url(#gSolar)"/><path d="M130 50l34-18M148 52l30-16M168 52l28-14" stroke="#7fa6ff" stroke-width="1.2" opacity=".7"/><rect x="236" y="62" width="40" height="40" rx="5" fill="url(#gPl)"/><rect x="242" y="70" width="28" height="26" rx="3" fill="#0e1520"/><rect x="244" y="86" width="24" height="8" fill="#3ddc84"/><rect x="244" y="76" width="24" height="8" fill="#ffd447"/><path d="M158 6l-12 18h10l-5 14 16-20h-11l8-12z" fill="#ffd447" opacity=".95"/>`,
gs:(a,b)=>`${room(a)}${sh(150,100,66,6)}<rect x="104" y="14" width="92" height="86" rx="8" fill="url(#gPl)"/><rect x="104" y="14" width="92" height="20" rx="8" fill="#e9eef5"/><circle cx="124" cy="24" r="4" fill="#9aa6b6"/><rect x="140" y="20" width="40" height="8" rx="3" fill="#2d3644"/><rect x="145" y="22" width="22" height="4" fill="#4cc9ff"/><circle cx="150" cy="66" r="30" fill="#c8d1dc"/><circle cx="150" cy="66" r="26" fill="url(#gDark)"/><circle cx="150" cy="66" r="21" fill="url(#gGlass)"/><path d="M134 70c8-10 14 8 32-2" stroke="#fff" stroke-width="4" fill="none" opacity=".8"/>${hl("M132 56q8-12 24-12-12 6-18 20z")}<path d="M230 58h20l6-14v-8M214 78c14 0 20-12 36-12" stroke="#222" stroke-width="3" fill="none"/><rect x="246" y="26" width="22" height="16" rx="3" fill="url(#gMetal)"/><rect x="250" y="20" width="4" height="8" fill="#ccd"/><rect x="258" y="20" width="4" height="8" fill="#ccd"/>`,
lu:(a,b)=>`${room(a)}${win(224,16,70,60)}${sh(110,100,40,5)}<rect x="100" y="40" width="20" height="60" fill="url(#gMetal)"/><circle cx="110" cy="46" r="40" fill="url(#gPl)"/><circle cx="110" cy="46" r="40" fill="none" stroke="#c9d1db" stroke-width="4"/><circle cx="110" cy="46" r="34" fill="#000" opacity=".12"/>${[0,72,144,216,288].map(r=>`<path d="M110 46q-6-26 4-32q10 6 0 32z" fill="url(#gMetal)" transform="rotate(${r} 110 46)"/>`).join('')}<circle cx="110" cy="46" r="7" fill="${b}"/><circle cx="108" cy="44" r="2.5" fill="#fff" opacity=".7"/><path d="M168 30h40M164 46h46M168 62h40" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>`,
rb:(a,b)=>`${room(a)}<rect x="100" y="8" width="120" height="96" rx="4" fill="#fff"/><rect x="108" y="30" width="104" height="68" fill="url(#gGlass)"/><path d="M108 90L170 30h20L128 98h-20z" fill="#fff" opacity=".25"/><rect x="104" y="14" width="112" height="22" rx="3" fill="#c9d1db"/>${[0,1,2,3,4,5].map(i=>`<rect x="108" y="${34+i*5}" width="104" height="4" fill="${i%2?'#e6ebf1':'#d2d9e3'}"/>`).join('')}<rect x="104" y="12" width="112" height="6" rx="2" fill="url(#gMetal)"/><path d="M206 36v26" stroke="#9aa6b6" stroke-width="2"/><circle cx="206" cy="64" r="3" fill="#7a8696"/><ellipse cx="250" cy="106" rx="30" ry="6" fill="#ffd447" opacity=".35" filter="url(#fS)"/>`,
wp:(a,b)=>`${out(a)}${house(30,56,80,46)}${sh(220,102,70,6)}<rect x="170" y="44" width="100" height="58" rx="7" fill="url(#gMetal)"/><rect x="176" y="50" width="88" height="46" rx="5" fill="#000" opacity=".1"/><circle cx="220" cy="73" r="20" fill="url(#gDark)"/>${[0,60,120,180,240,300].map(r=>`<path d="M220 73q-5-16 3-18q8 3 0 18z" fill="#aab6c4" transform="rotate(${r} 220 73)"/>`).join('')}<circle cx="220" cy="73" r="4" fill="#e9eef5"/><path d="M110 90h40q10 0 10 8M110 80h46q10 0 10 6" stroke="#e5484d" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/><path d="M110 98h52" stroke="#3b9cff" stroke-width="5" stroke-linecap="round" opacity=".9"/>${hl("M174 48h50q-20 2-46 12z")}`,
ev:(a,b)=>`${out(a)}${cloud(70,22,.8)}${car(34,36,b)}<rect x="232" y="38" width="26" height="64" rx="6" fill="url(#gPl)"/><rect x="237" y="46" width="16" height="14" rx="3" fill="#13202e"/><rect x="239" y="49" width="12" height="3" fill="#3ddc84"/><path d="M232 80c-30 0-30 12-52 8" stroke="#1a1f27" stroke-width="4" fill="none"/><path d="M258 62h12l-6 12 10-14h-8z" fill="#ffd447"/>`,
wx:(a,b)=>`<rect width="320" height="130" fill="url(#gStorm)"/><path d="M0 100Q80 84 160 96T320 90V130H0Z" fill="#26324a"/><path d="M0 112Q90 100 180 110T320 106V130H0Z" fill="#1a2336"/>${cloud(70,36,1.5,.97,'#6b7894')}${cloud(220,30,1.8,.95,'#58657f')}${cloud(150,54,1.3,.95,'#7c88a4')}<ellipse cx="150" cy="60" rx="80" ry="14" fill="#2b3550" opacity=".5" filter="url(#fS)"/><path d="M160 62l-14 26h12l-8 24 24-32h-14l10-18z" fill="#fff6a8"/><path d="M160 62l-14 26h12l-8 24 24-32h-14l10-18z" fill="#ffd447" opacity=".9" filter="url(#fSs)"/>${Array.from({length:22},(_,i)=>`<path d="M${30+i*13} ${66+(i*17)%28}l-5 14" stroke="#bfe0ff" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>`).join('')}`,
ga:(a,b)=>`${out(a)}<rect y="96" width="320" height="34" fill="#6b4630"/><path d="M0 100Q90 94 180 100T320 98" stroke="#8a5c3c" stroke-width="3" fill="none"/>${[40,90,140].map((x,i)=>`<path d="M${x} 100V${70-i*4}" stroke="#2f9a4a" stroke-width="3"/><path d="M${x} ${82-i*4}q-18-4-20-18q16 0 20 18z" fill="#4cc65a"/><path d="M${x} ${76-i*4}q18-4 20-18q-16 0-20 18z" fill="#3ab04e"/>`).join('')}<path d="M200 100V50" stroke="#2f9a4a" stroke-width="4"/><circle cx="200" cy="44" r="10" fill="#ff5d73"/><circle cx="200" cy="44" r="4" fill="#ffd447"/><path d="M200 76q-18 0-24-14q18-2 24 14z" fill="#3ab04e"/><path d="M262 100V70M262 70h20" stroke="#8d99a8" stroke-width="3"/><circle cx="282" cy="70" r="3" fill="#8d99a8"/>${[[270,78],[278,86],[286,94],[258,86]].map(([x,y])=>`<path d="M${x} ${y}c0 0-4 6-4 9a4 4 0 0 0 8 0c0-3-4-9-4-9z" fill="#6fd0ff" opacity=".9"/>`).join('')}`,
sf:(a,b)=>`${room(a)}${sh(160,98,60,5)}<path d="M160 12l52 18v38c0 30-22 48-52 60-30-12-52-30-52-60V30z" fill="url(#gMetal)"/><path d="M160 22l42 14v32c0 24-16 38-42 48z" fill="${b}" opacity=".35"/><path d="M160 22l42 14v32c0 24-16 38-42 48z" fill="#fff" opacity=".1"/><path d="M138 66l16 16 32-38" stroke="#fff" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M138 66l16 16 32-38" stroke="#2fbf71" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g><circle cx="256" cy="30" r="22" fill="url(#gPl)"/><circle cx="256" cy="30" r="8" fill="#e5484d"/><circle cx="256" cy="30" r="14" fill="none" stroke="#c0cad6" stroke-width="2"/></g>`,
pl:(a,b)=>`${out(a)}<rect y="60" width="320" height="70" fill="url(#gWater)"/><path d="M0 60h320" stroke="#fff" opacity=".6" stroke-width="2"/>${[0,1,2,3].map(i=>`<path d="M0 ${74+i*12}q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" stroke="#fff" stroke-width="2" fill="none" opacity="${.5-i*.1}"/>`).join('')}<path d="M0 60h320v10H0z" fill="#f3efe6"/><path d="M60 62V34a10 10 0 0 1 20 0M92 62V34a10 10 0 0 1 20 0" stroke="url(#gMetal)" stroke-width="6" fill="none"/><ellipse cx="220" cy="92" rx="30" ry="8" fill="#fff" opacity=".18"/><circle cx="240" cy="78" r="12" fill="#ffd447"/><circle cx="240" cy="78" r="12" fill="none" stroke="#ff7a54" stroke-width="3"/>`,
bt:(a,b)=>`${room(a)}${sh(160,100,96,6)}<rect x="70" y="30" width="180" height="70" rx="12" fill="url(#gDark)"/><rect x="250" y="52" width="16" height="26" rx="5" fill="url(#gDark)"/><rect x="78" y="38" width="164" height="54" rx="8" fill="#0d1218"/>${[0,1,2,3,4].map(i=>`<rect x="${86+i*31}" y="46" width="26" height="38" rx="4" fill="${i<4?'#3ddc84':'#25303d'}"/>${i<4?`<rect x="${86+i*31}" y="46" width="26" height="10" rx="4" fill="#fff" opacity=".28"/>`:''}`).join('')}<path d="M168 38l-16 28h14l-8 26 28-36h-16l12-18z" fill="#ffd447" opacity=".95"/>${hl("M76 34q50-8 120-4-60 6-120 22z")}`,
dt:(a,b)=>`<rect width="320" height="130" fill="#1a1f33"/><ellipse cx="260" cy="30" rx="120" ry="60" fill="${a}" opacity=".35" filter="url(#fS)"/>${[[40,40,'#4cb3ff'],[78,64,'#3ddc84'],[116,48,'#ffd447'],[154,86,'#ff5d73'],[192,36,'#ff9f43'],[230,60,'#4cb3ff']].map(([x,h,c])=>`<rect x="${x}" y="${112-h}" width="26" height="${h}" rx="6" fill="${c}"/><rect x="${x}" y="${112-h}" width="9" height="${h}" rx="4" fill="#fff" opacity=".28"/>`).join('')}<path d="M20 112H300" stroke="#fff" opacity=".25"/><g transform="translate(264 30)"><circle r="24" fill="url(#gGold)"/><circle r="18" fill="none" stroke="#b9831a" stroke-width="3"/><path d="M7-8a11 11 0 1 0 0 16M-9-3h14M-9 3h14" stroke="#8a5f0f" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M-18-12a22 22 0 0 1 14-10" stroke="#fff" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/></g>`,
wa:(a,b)=>`${room(a)}${sh(120,102,70,5)}<rect x="70" y="18" width="104" height="84" rx="8" fill="url(#gPl)"/><rect x="70" y="18" width="104" height="24" rx="8" fill="#e5484d"/><rect x="70" y="34" width="104" height="8" fill="#e5484d"/>${[0,1,2].map(r=>[0,1,2,3,4].map(c=>`<rect x="${78+c*18}" y="${50+r*16}" width="13" height="11" rx="2" fill="${r==1&&c==3?'#ffd447':'#dfe6ee'}"/>`).join('')).join('')}<circle cx="96" cy="14" r="4" fill="url(#gMetal)"/><circle cx="148" cy="14" r="4" fill="url(#gMetal)"/><g transform="translate(224 20) rotate(40)"><rect x="-6" y="0" width="12" height="70" rx="5" fill="url(#gMetal)"/><path d="M-14 0a14 14 0 1 1 28 0v10h-8v-8a6 6 0 0 0-12 0v8h-8z" fill="url(#gMetal)"/><rect x="-6" y="0" width="4" height="70" fill="#fff" opacity=".5"/></g>`,
sp:(a,b)=>`${out(a)}${cloud(80,26,.9)}${cloud(240,36,.7,.9)}<g transform="translate(70 52)"><polygon points="0,56 188,56 160,0 28,0" fill="url(#gSolar)"/>${[0,1,2,3,4,5].map(i=>`<path d="M${28+i*26} 0L${i*34} 56" stroke="#8fb3ff" stroke-width="1.2" opacity=".65"/>`).join('')}${[1,2].map(i=>`<path d="M${i*9+0} ${i*18}H${188-i*9}" stroke="#8fb3ff" stroke-width="1.2" opacity=".65"/>`).join('')}<polygon points="0,56 188,56 160,0 28,0" fill="#fff" opacity=".08"/><path d="M30 2L10 54H60L80 2z" fill="#fff" opacity=".18"/><rect x="88" y="56" width="10" height="18" fill="url(#gMetal)"/></g>${sh(164,128,100,5)}`,
mu:(a,b)=>`${out(a)}${[[40,'#f2c230'],[110,'#2f7fd9'],[180,'#2fa85a'],[250,'#59636f']].map(([x,c])=>`${sh(x+22,102,34,4)}<rect x="${x}" y="42" width="44" height="60" rx="4" fill="${c}"/><path d="M${x} 42h44l-4 60h-36z" fill="#fff" opacity=".12"/><rect x="${x-4}" y="34" width="52" height="12" rx="4" fill="${c}"/><rect x="${x-4}" y="34" width="52" height="4" rx="2" fill="#fff" opacity=".4"/><rect x="${x+16}" y="56" width="12" height="30" rx="4" fill="#fff" opacity=".35"/><circle cx="${x+8}" cy="102" r="5" fill="#222"/><circle cx="${x+36}" cy="102" r="5" fill="#222"/>`).join('')}`,
li:(a,b)=>`<rect width="320" height="130" fill="#262c3a"/><rect y="100" width="320" height="30" fill="#1b2029"/><ellipse cx="160" cy="62" rx="150" ry="70" fill="url(#gBloom)" opacity=".85"/><path d="M160 0V28" stroke="#9aa6b6" stroke-width="3"/><path d="M130 52a30 30 0 0 1 60 0q0 6-8 10v6h-44v-6q-8-4-8-10z" fill="#e6ebf1"/><circle cx="160" cy="66" r="34" fill="url(#gBulb)"/><circle cx="148" cy="54" r="9" fill="#fff" opacity=".7"/><rect x="146" y="92" width="28" height="14" rx="4" fill="url(#gMetal)"/><ellipse cx="160" cy="112" rx="70" ry="9" fill="#ffe08a" opacity=".4" filter="url(#fS)"/>`,
ef:(a,b)=>`${out(a)}${cloud(250,22,.7)}${house(120,54,80,48)}<g transform="translate(26 34)"><polygon points="0,36 56,36 48,0 8,0" fill="url(#gSolar)"/><path d="M14 0L8 36M30 0V36M44 0l6 36" stroke="#8fb3ff" stroke-width="1" opacity=".6"/></g><g transform="translate(250 56)"><rect x="0" y="0" width="30" height="46" rx="5" fill="url(#gPl)"/><rect x="5" y="8" width="20" height="30" rx="3" fill="#0e1520"/><rect x="7" y="26" width="16" height="9" fill="#3ddc84"/><rect x="7" y="14" width="16" height="9" fill="#ffd447"/></g><path d="M82 62L120 76M200 74l48 4" stroke="#ffd447" stroke-width="4" stroke-dasharray="7 7" stroke-linecap="round"/><circle cx="160" cy="18" r="9" fill="#ffd447" opacity=".9"/>`,
gr:(a,b)=>`<rect width="320" height="130" fill="#dfe8f2"/><g transform="translate(60 8)"><rect width="200" height="114" rx="6" fill="#fff" stroke="#9fb0c4" stroke-width="5"/><path d="M0 60h110M110 0v114M110 78h90" stroke="#9fb0c4" stroke-width="5" fill="none"/><rect x="20" y="-3" width="30" height="6" fill="url(#gGlass)"/><rect x="140" y="-3" width="34" height="6" fill="url(#gGlass)"/><rect x="-3" y="22" width="6" height="26" fill="url(#gGlass)"/><path d="M80 60a18 18 0 0 1 18 18" stroke="#e5484d" stroke-width="2" fill="none"/><rect x="26" y="74" width="40" height="22" rx="4" fill="#c98f57"/><rect x="138" y="20" width="30" height="20" rx="3" fill="#8fb3ff"/><circle cx="150" cy="95" r="9" fill="#ffd447"/><circle cx="36" cy="30" r="8" fill="#3ddc84"/></g>`,
ab:(a,b)=>`${room(a)}${sh(150,102,70,5)}<g transform="translate(70 18) rotate(-5)"><rect width="90" height="84" rx="5" fill="#fff"/><rect y="0" width="90" height="14" rx="5" fill="${b}"/><path d="M10 28h70M10 40h70M10 52h44" stroke="#c6d0dc" stroke-width="4" stroke-linecap="round"/><rect x="10" y="62" width="34" height="12" rx="3" fill="#3ddc84" opacity=".8"/></g>${[0,1,2,3].map(i=>`<ellipse cx="236" cy="${100-i*9}" rx="28" ry="8" fill="url(#gGold)"/><path d="M208 ${100-i*9}v-3q28 10 56 0v3q-28 10-56 0z" fill="#b9831a" opacity=".5"/>`).join('')}<g transform="translate(236 44)"><circle r="22" fill="url(#gGold)"/><circle r="16" fill="none" stroke="#b9831a" stroke-width="2.5"/><path d="M6-7a10 10 0 1 0 0 14M-8-3h13M-8 3h13" stroke="#8a5f0f" stroke-width="3" fill="none" stroke-linecap="round"/></g>`,
sr:(a,b)=>`${room(a)}<path d="M20 112c60-30 100 6 150-14s80-30 130-40" stroke="#000" stroke-opacity=".18" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="1 14"/>${sh(160,104,52,7)}<circle cx="160" cy="72" r="44" fill="url(#gPl)"/><circle cx="160" cy="72" r="44" fill="none" stroke="#c0cad6" stroke-width="3"/><circle cx="160" cy="72" r="34" fill="url(#gDark)"/><circle cx="160" cy="72" r="14" fill="url(#gMetal)"/><circle cx="160" cy="72" r="5" fill="${b}"/><rect x="140" y="30" width="40" height="8" rx="4" fill="#2d3644"/><circle cx="160" cy="34" r="2.5" fill="#4cc9ff"/>${hl("M126 56q10-24 36-24-24 6-34 30z")}<path d="M120 100l-14 8M200 100l14 8" stroke="#8a97a8" stroke-width="4" stroke-linecap="round"/>${[[40,100],[70,108],[260,100],[290,106]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" fill="#8a6a45" opacity=".8"/>`).join('')}`,

home:(a,b)=>`${out(a)}${cloud(58,26,.9)}${cloud(252,42,.7,.9)}<path d="M150 102l-18 28h58l-20-28z" fill="#e8dcc8" opacity=".92"/>${house(112,52,96,50)}<polygon points="106,51 160,24 214,51 208,55 160,31 112,55" fill="url(#gSolar)"/><path d="M122 49l38-20M142 52l34-18M164 52l32-16" stroke="#7fa6ff" stroke-width="1.2" opacity=".7"/><rect x="266" y="76" width="6" height="26" fill="#7a4a2a"/><circle cx="269" cy="66" r="20" fill="#3f9a4e"/><circle cx="262" cy="72" r="13" fill="#56b564"/>${sh(269,103,22,4)}`,
def:(a,b)=>`${room(a)}${sh(160,102,60,5)}<circle cx="160" cy="62" r="38" fill="url(#gPl)"/><circle cx="160" cy="62" r="38" fill="none" stroke="#c0cad6" stroke-width="3"/><circle cx="160" cy="62" r="22" fill="${a}" opacity=".85"/><circle cx="152" cy="54" r="7" fill="#fff" opacity=".6"/>`,
};
const rot=(h,d)=>{const n=parseInt(h.slice(1),16),r=(n>>16)/255,g=((n>>8)&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),dd=mx-mn,l=(mx+mn)/2;let H=0,S=0;if(dd){S=l>.5?dd/(2-mx-mn):dd/(mx+mn);H=mx===r?(g-b)/dd+(g<b?6:0):mx===g?(b-r)/dd+2:(r-g)/dd+4;H*=60}return `hsl(${((H+d+360)%360).toFixed(0)} ${(S*100).toFixed(0)}% ${(l*100).toFixed(0)}%)`;};
return (id, ac) => `<svg class="s2sc" viewBox="0 0 320 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${DEFS}${(SC[id] || SC.def)(ac, rot(ac, 38))}</svg>`;
})();
/* Kopfleiste Variante D (nur next, 2026.12.2n51): Szene je Modul hinter der Kopfleiste, Akzentfarbe, HD-Symbole in den Knöpfen.
   Die Szene liegt in einem eigenen Kasten (.kdsz) mit overflow:hidden – die Leiste selbst bleibt ohne overflow,
   damit der deckende Streifen über der iPhone-Statusleiste (.bar::before) erhalten bleibt. */
let CSS_KD = "";
/* Modul-Rad (nur next, 2026.12.3n31): flaches Drehrad statt Modul-Leiste, nur Desktop-Ansicht. Farben je Modul wie die Kopfleiste (KD). */
let CSS_MR = "";
/* Sponsor-Lounge 2.0 · Gestaltung nach Konzept (Fassung 4): Seitenleiste, Brotkrumen, Kachel-Seiten, Erfolge-Raster. Nur am Rechner (.lgdesk). */
let CSS_LG8 = "";
/* Modul 8 · Unterwegs geladen: Formular und Liste in der Ladestatistik */
let CSS_AW = "";
/* Modul 10 (Garten & Bewässerung) · Build 1: 3D-Szene (Vektor, isometrisch) mit Beispielgarten. Schaltet nichts. */
/* Die Szene ist eine feste Zeichnung (Beispielgarten): Haus, Beete, Gewächshaus, Rasen, Wasserglas-Zisterne, Glas-Leitungen. */
const GA_DEFS = "<defs>\n<linearGradient id=\"ga_glassBody\" x1=\"0\" x2=\"1\" y1=\"0\" y2=\"0\">\n<stop offset=\"0\" stop-color=\"#dff4ff\" stop-opacity=\".42\"/><stop offset=\".18\" stop-color=\"#bfe8ff\" stop-opacity=\".16\"/>\n<stop offset=\".7\" stop-color=\"#bfe8ff\" stop-opacity=\".10\"/><stop offset=\"1\" stop-color=\"#dff4ff\" stop-opacity=\".34\"/></linearGradient>\n<linearGradient id=\"ga_waterBody\" x1=\"0\" x2=\"0\" y1=\"0\" y2=\"1\">\n<stop offset=\"0\" stop-color=\"#4cc3f5\"/><stop offset=\".55\" stop-color=\"#1b93d6\"/><stop offset=\"1\" stop-color=\"#0b5f9c\"/></linearGradient>\n<linearGradient id=\"ga_soilV\" x1=\"0\" x2=\"0\" y1=\"0\" y2=\"1\">\n<stop offset=\"0\" stop-color=\"#7d5638\"/><stop offset=\".35\" stop-color=\"#5e3f2a\"/><stop offset=\"1\" stop-color=\"#3a2519\"/></linearGradient>\n<linearGradient id=\"ga_soilVd\" x1=\"0\" x2=\"0\" y1=\"0\" y2=\"1\">\n<stop offset=\"0\" stop-color=\"#5f4029\"/><stop offset=\".35\" stop-color=\"#46301f\"/><stop offset=\"1\" stop-color=\"#2a1b12\"/></linearGradient>\n<linearGradient id=\"ga_gh\" x1=\"0\" x2=\"1\" y1=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#e9fbff\" stop-opacity=\".30\"/><stop offset=\"1\" stop-color=\"#9fdcf0\" stop-opacity=\".12\"/></linearGradient>\n<radialGradient id=\"ga_glowBg\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"#1d6f7a\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"#1d6f7a\" stop-opacity=\"0\"/></radialGradient>\n</defs>";
const GA_SCENE = "<ellipse cx=\"274.2\" cy=\"347.5\" rx=\"345.4\" ry=\"199.4\" fill=\"#000\" fill-opacity=\"0.28\"/><polygon points=\"17.0,275.5 328.7,455.5 328.7,446.5 17.0,266.5\" fill=\"#4a5261\"/><polygon points=\"541.8,332.5 328.7,455.5 328.7,446.5 541.8,323.5\" fill=\"#222a37\"/><polygon points=\"17.0,266.5 328.7,446.5 328.7,403.0 17.0,223.0\" fill=\"url(#ga_soilV)\"/><polygon points=\"541.8,323.5 328.7,446.5 328.7,403.0 541.8,280.0\" fill=\"url(#ga_soilVd)\"/><line x1=\"17.0\" y1=\"232.6\" x2=\"328.7\" y2=\"412.6\" stroke=\"#a98562\" stroke-opacity=\"0.35\" stroke-width=\"1.2\"/><line x1=\"541.8\" y1=\"289.6\" x2=\"328.7\" y2=\"412.6\" stroke=\"#a98562\" stroke-opacity=\"0.3\" stroke-width=\"1.2\"/><line x1=\"17.0\" y1=\"250.0\" x2=\"328.7\" y2=\"430.0\" stroke=\"#2f1f15\" stroke-opacity=\"0.35\" stroke-width=\"1.2\"/><line x1=\"541.8\" y1=\"307.0\" x2=\"328.7\" y2=\"430.0\" stroke=\"#2f1f15\" stroke-opacity=\"0.3\" stroke-width=\"1.2\"/><ellipse cx=\"119.7\" cy=\"315.9\" rx=\"2.9\" ry=\"1.7\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"44.0\" cy=\"258.3\" rx=\"2.3\" ry=\"1.3\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"39.6\" cy=\"256.8\" rx=\"1.6\" ry=\"0.9\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"152.8\" cy=\"337.9\" rx=\"1.7\" ry=\"1.0\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"150.1\" cy=\"309.1\" rx=\"1.7\" ry=\"1.0\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"89.4\" cy=\"281.3\" rx=\"3.6\" ry=\"2.1\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"196.1\" cy=\"351.1\" rx=\"3.6\" ry=\"2.1\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"36.2\" cy=\"242.2\" rx=\"2.1\" ry=\"1.2\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"65.6\" cy=\"285.9\" rx=\"2.1\" ry=\"1.2\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"268.1\" cy=\"400.5\" rx=\"2.8\" ry=\"1.6\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"214.7\" cy=\"362.8\" rx=\"2.7\" ry=\"1.5\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"41.1\" cy=\"273.8\" rx=\"1.9\" ry=\"1.1\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"227.2\" cy=\"368.0\" rx=\"2.2\" ry=\"1.2\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"198.6\" cy=\"350.6\" rx=\"2.1\" ry=\"1.2\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"261.6\" cy=\"378.1\" rx=\"2.0\" ry=\"1.2\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"195.3\" cy=\"346.0\" rx=\"3.4\" ry=\"2.0\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"242.0\" cy=\"381.6\" rx=\"3.6\" ry=\"2.1\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"57.7\" cy=\"270.5\" rx=\"3.1\" ry=\"1.8\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"68.0\" cy=\"273.8\" rx=\"1.6\" ry=\"0.9\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"223.5\" cy=\"353.7\" rx=\"2.7\" ry=\"1.6\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"286.0\" cy=\"406.0\" rx=\"3.0\" ry=\"1.7\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"201.3\" cy=\"347.5\" rx=\"2.5\" ry=\"1.4\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"275.3\" cy=\"377.1\" rx=\"2.5\" ry=\"1.5\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"222.3\" cy=\"378.4\" rx=\"3.0\" ry=\"1.7\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"217.2\" cy=\"341.8\" rx=\"3.3\" ry=\"1.9\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"107.9\" cy=\"300.6\" rx=\"2.9\" ry=\"1.7\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"29.0\" cy=\"252.3\" rx=\"1.8\" ry=\"1.1\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"57.4\" cy=\"283.3\" rx=\"3.2\" ry=\"1.8\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"61.1\" cy=\"278.6\" rx=\"2.3\" ry=\"1.3\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"284.8\" cy=\"413.7\" rx=\"2.5\" ry=\"1.4\" fill=\"#c9b79c\" fill-opacity=\"0.35\"/><ellipse cx=\"425.2\" cy=\"354.5\" rx=\"3.3\" ry=\"1.9\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"361.5\" cy=\"413.1\" rx=\"2.4\" ry=\"1.4\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"463.9\" cy=\"332.1\" rx=\"3.6\" ry=\"2.1\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"506.0\" cy=\"333.3\" rx=\"2.0\" ry=\"1.1\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"489.3\" cy=\"331.8\" rx=\"2.8\" ry=\"1.6\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"483.3\" cy=\"352.6\" rx=\"2.4\" ry=\"1.4\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"461.7\" cy=\"344.8\" rx=\"3.6\" ry=\"2.1\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"396.6\" cy=\"384.2\" rx=\"2.8\" ry=\"1.6\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"399.5\" cy=\"399.2\" rx=\"3.5\" ry=\"2.0\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"378.5\" cy=\"381.8\" rx=\"3.2\" ry=\"1.9\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"457.1\" cy=\"353.5\" rx=\"1.7\" ry=\"1.0\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"408.0\" cy=\"394.0\" rx=\"1.6\" ry=\"0.9\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"494.3\" cy=\"340.6\" rx=\"2.2\" ry=\"1.3\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"525.9\" cy=\"328.1\" rx=\"1.8\" ry=\"1.0\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"516.0\" cy=\"320.8\" rx=\"1.5\" ry=\"0.9\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"359.4\" cy=\"402.2\" rx=\"1.8\" ry=\"1.0\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"485.5\" cy=\"339.0\" rx=\"2.3\" ry=\"1.3\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"511.7\" cy=\"305.8\" rx=\"3.7\" ry=\"2.1\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"442.1\" cy=\"359.1\" rx=\"1.7\" ry=\"1.0\" fill=\"#a99880\" fill-opacity=\"0.3\"/><ellipse cx=\"515.9\" cy=\"321.6\" rx=\"2.1\" ry=\"1.2\" fill=\"#a99880\" fill-opacity=\"0.3\"/><line x1=\"17.0\" y1=\"223.0\" x2=\"328.7\" y2=\"403.0\" stroke=\"#fff\" stroke-opacity=\"0.25\" stroke-width=\"1\"/><line x1=\"541.8\" y1=\"280.0\" x2=\"328.7\" y2=\"403.0\" stroke=\"#fff\" stroke-opacity=\"0.15\" stroke-width=\"1\"/><polygon points=\"230.0,100.0 541.8,280.0 328.7,403.0 17.0,223.0\" fill=\"#4c9a4a\"/><polygon points=\"120.9,179.2 137.1,188.6 61.8,232.1 45.5,222.7\" fill=\"#58a954\"/><polygon points=\"137.1,188.6 153.4,197.9 78.0,241.5 61.8,232.1\" fill=\"#478f45\"/><polygon points=\"153.4,197.9 169.6,207.3 94.3,250.8 78.0,241.5\" fill=\"#58a954\"/><polygon points=\"169.6,207.3 185.8,216.7 110.5,260.2 94.3,250.8\" fill=\"#478f45\"/><polygon points=\"185.8,216.7 202.1,226.1 126.7,269.6 110.5,260.2\" fill=\"#58a954\"/><polygon points=\"202.1,226.1 218.3,235.4 143.0,278.9 126.7,269.6\" fill=\"#478f45\"/><line x1=\"230.0\" y1=\"99.8\" x2=\"17.0\" y2=\"222.8\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"256.0\" y1=\"114.8\" x2=\"42.9\" y2=\"237.8\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"282.0\" y1=\"129.8\" x2=\"68.9\" y2=\"252.8\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"307.9\" y1=\"144.8\" x2=\"94.9\" y2=\"267.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"333.9\" y1=\"159.8\" x2=\"120.9\" y2=\"282.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"359.9\" y1=\"174.8\" x2=\"146.9\" y2=\"297.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"385.9\" y1=\"189.8\" x2=\"172.8\" y2=\"312.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"411.9\" y1=\"204.8\" x2=\"198.8\" y2=\"327.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"437.8\" y1=\"219.8\" x2=\"224.8\" y2=\"342.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"463.8\" y1=\"234.8\" x2=\"250.8\" y2=\"357.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"489.8\" y1=\"249.8\" x2=\"276.8\" y2=\"372.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"515.8\" y1=\"264.9\" x2=\"302.7\" y2=\"387.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"541.8\" y1=\"279.9\" x2=\"328.7\" y2=\"402.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"230.0\" y1=\"99.8\" x2=\"541.8\" y2=\"279.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"204.0\" y1=\"114.8\" x2=\"515.8\" y2=\"294.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"178.0\" y1=\"129.8\" x2=\"489.8\" y2=\"309.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"152.1\" y1=\"144.8\" x2=\"463.8\" y2=\"324.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"126.1\" y1=\"159.8\" x2=\"437.8\" y2=\"339.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"100.1\" y1=\"174.8\" x2=\"411.9\" y2=\"354.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"74.1\" y1=\"189.8\" x2=\"385.9\" y2=\"369.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"48.1\" y1=\"204.8\" x2=\"359.9\" y2=\"384.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><line x1=\"22.2\" y1=\"219.8\" x2=\"333.9\" y2=\"399.9\" stroke=\"#fff\" stroke-opacity=\"0.055\" stroke-width=\"1\"/><polygon points=\"397.6,200.7 510.6,265.9 423.6,316.1 310.5,250.9\" fill=\"#a78bfa\" fill-opacity=\"0.07\" stroke=\"#a78bfa\" stroke-opacity=\"0.75\" stroke-width=\"1.4\" stroke-dasharray=\"6 5\"/><polygon points=\"332.6,277.1 426.2,331.1 333.9,384.4 240.4,330.4\" fill=\"#2dd4bf\" fill-opacity=\"0.07\" stroke=\"#2dd4bf\" stroke-opacity=\"0.75\" stroke-width=\"1.4\" stroke-dasharray=\"6 5\"/><polygon points=\"120.9,174.4 230.0,237.4 146.9,285.4 37.7,222.4\" fill=\"#38bdf8\" fill-opacity=\"0.07\" stroke=\"#38bdf8\" stroke-opacity=\"0.75\" stroke-width=\"1.4\" stroke-dasharray=\"6 5\"/><polygon points=\"232.6,262.9 276.8,288.4 222.2,319.9 178.0,294.4\" fill=\"#38bdf8\" fill-opacity=\"0.07\" stroke=\"#38bdf8\" stroke-opacity=\"0.75\" stroke-width=\"1.4\" stroke-dasharray=\"6 5\"/><polygon points=\"154.7,159.4 243.0,210.4 217.0,225.4 128.7,174.4\" fill=\"#f472b6\" fill-opacity=\"0.07\" stroke=\"#f472b6\" stroke-opacity=\"0.75\" stroke-width=\"1.4\" stroke-dasharray=\"6 5\"/><polygon points=\"158.6,164.7 231.3,206.7 211.8,217.9 139.1,175.9\" fill=\"#6d4b32\"/><line x1=\"155.4\" y1=\"167.7\" x2=\"225.6\" y2=\"208.2\" stroke=\"#000\" stroke-opacity=\"0.18\" stroke-width=\"1.6\"/><line x1=\"150.0\" y1=\"170.8\" x2=\"220.1\" y2=\"211.3\" stroke=\"#000\" stroke-opacity=\"0.18\" stroke-width=\"1.6\"/><line x1=\"144.5\" y1=\"173.9\" x2=\"214.7\" y2=\"214.4\" stroke=\"#000\" stroke-opacity=\"0.18\" stroke-width=\"1.6\"/><g class=\"gaug\"><path d=\"M269.0,251.5 L271.6,250.0 L309.2,271.8 L370.3,236.5\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".30\" stroke-width=\"10.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L271.6,250.0 L309.2,271.8 L370.3,236.5\" fill=\"none\" stroke=\"#c9a46b\" stroke-opacity=\".22\" stroke-width=\"7.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"2.0 3.3\"/><path d=\"M269.0,251.5 L271.6,250.0 L309.2,271.8 L370.3,236.5\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"6.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L271.6,250.0 L309.2,271.8 L370.3,236.5\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"5.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,252.5 L271.6,251.0 L309.2,272.8 L370.3,237.5\" fill=\"none\" stroke=\"#38a5d8\" stroke-opacity=\".75\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M268.1,250.5 L270.7,249.0 L308.4,270.7 L369.5,235.5\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L265.1,253.8 L346.9,301.0 L326.1,313.0\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".30\" stroke-width=\"10.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L265.1,253.8 L346.9,301.0 L326.1,313.0\" fill=\"none\" stroke=\"#c9a46b\" stroke-opacity=\".22\" stroke-width=\"7.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"2.0 3.3\"/><path d=\"M269.0,251.5 L265.1,253.8 L346.9,301.0 L326.1,313.0\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"6.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L265.1,253.8 L346.9,301.0 L326.1,313.0\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"5.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L265.1,253.8 L346.9,301.0 L326.1,313.0\" fill=\"none\" stroke=\"#38bdf8\" stroke-opacity=\".35\" stroke-width=\"9.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L265.1,253.8 L346.9,301.0 L326.1,313.0\" fill=\"none\" stroke=\"#0ea5e9\" stroke-width=\"4.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L265.1,253.8 L346.9,301.0 L326.1,313.0\" fill=\"none\" stroke=\"#5fd0ff\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M268.1,250.5 L264.3,252.7 L346.1,300.0 L325.3,312.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L265.1,253.8 L346.9,301.0 L326.1,313.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".85\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"0 7.8\"/><g transform=\"translate(306.0,277.4) rotate(30.0)\"><path d=\"M-2.5,-2.5 L2.5,0 L-2.5,2.5 Z\" fill=\"#fff\" fill-opacity=\".95\"/></g><path d=\"M269.0,251.5 L224.8,277.0 L128.7,221.5\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".30\" stroke-width=\"10.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L224.8,277.0 L128.7,221.5\" fill=\"none\" stroke=\"#c9a46b\" stroke-opacity=\".22\" stroke-width=\"7.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"2.0 3.3\"/><path d=\"M269.0,251.5 L224.8,277.0 L128.7,221.5\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"6.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L224.8,277.0 L128.7,221.5\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"5.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L224.8,277.0 L128.7,221.5\" fill=\"none\" stroke=\"#38bdf8\" stroke-opacity=\".35\" stroke-width=\"9.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L224.8,277.0 L128.7,221.5\" fill=\"none\" stroke=\"#0ea5e9\" stroke-width=\"4.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L224.8,277.0 L128.7,221.5\" fill=\"none\" stroke=\"#5fd0ff\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M268.1,250.5 L224.0,276.0 L127.9,220.5\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L224.8,277.0 L128.7,221.5\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".85\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"0 7.8\"/><g transform=\"translate(246.9,264.2) rotate(150.0)\"><path d=\"M-2.5,-2.5 L2.5,0 L-2.5,2.5 Z\" fill=\"#fff\" fill-opacity=\".95\"/></g><g transform=\"translate(176.7,249.2) rotate(-150.0)\"><path d=\"M-2.5,-2.5 L2.5,0 L-2.5,2.5 Z\" fill=\"#fff\" fill-opacity=\".95\"/></g><path d=\"M172.8,247.0 L133.9,269.5\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".30\" stroke-width=\"9.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M172.8,247.0 L133.9,269.5\" fill=\"none\" stroke=\"#c9a46b\" stroke-opacity=\".22\" stroke-width=\"7.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"2.0 3.3\"/><path d=\"M172.8,247.0 L133.9,269.5\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"6.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M172.8,247.0 L133.9,269.5\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"4.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M172.8,247.0 L133.9,269.5\" fill=\"none\" stroke=\"#38bdf8\" stroke-opacity=\".35\" stroke-width=\"8.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M172.8,247.0 L133.9,269.5\" fill=\"none\" stroke=\"#0ea5e9\" stroke-width=\"3.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M172.8,247.0 L133.9,269.5\" fill=\"none\" stroke=\"#5fd0ff\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M172.1,246.1 L133.2,268.6\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M172.8,247.0 L133.9,269.5\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".85\" stroke-width=\"1.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"0 7.8\"/><path d=\"M224.8,277.0 L253.4,293.5 L245.6,298.0\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".30\" stroke-width=\"9.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M224.8,277.0 L253.4,293.5 L245.6,298.0\" fill=\"none\" stroke=\"#c9a46b\" stroke-opacity=\".22\" stroke-width=\"7.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"2.0 3.3\"/><path d=\"M224.8,277.0 L253.4,293.5 L245.6,298.0\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"6.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M224.8,277.0 L253.4,293.5 L245.6,298.0\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"4.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M224.8,277.0 L253.4,293.5 L245.6,298.0\" fill=\"none\" stroke=\"#38bdf8\" stroke-opacity=\".35\" stroke-width=\"8.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M224.8,277.0 L253.4,293.5 L245.6,298.0\" fill=\"none\" stroke=\"#0ea5e9\" stroke-width=\"3.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M224.8,277.0 L253.4,293.5 L245.6,298.0\" fill=\"none\" stroke=\"#5fd0ff\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M224.1,276.1 L252.7,292.6 L244.9,297.1\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M224.8,277.0 L253.4,293.5 L245.6,298.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".85\" stroke-width=\"1.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"0 7.8\"/><path d=\"M269.0,251.5 L227.4,227.5 L224.0,229.5\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".30\" stroke-width=\"10.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L227.4,227.5 L224.0,229.5\" fill=\"none\" stroke=\"#c9a46b\" stroke-opacity=\".22\" stroke-width=\"7.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"2.0 3.3\"/><path d=\"M269.0,251.5 L227.4,227.5 L224.0,229.5\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"6.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,251.5 L227.4,227.5 L224.0,229.5\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"5.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M269.0,252.5 L227.4,228.5 L224.0,230.5\" fill=\"none\" stroke=\"#38a5d8\" stroke-opacity=\".75\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M268.1,250.5 L226.6,226.5 L223.2,228.4\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"gaog\"><ellipse cx=\"233.9\" cy=\"172.8\" rx=\"80.8\" ry=\"46.7\" fill=\"#000\" fill-opacity=\"0.2\"/><polygon points=\"159.9,149.5 237.8,194.5 237.8,128.5 159.9,83.5\" fill=\"#efe7d7\" stroke=\"#2a2a2a\" stroke-width=\"0.6\" stroke-opacity=\"0.35\" stroke-linejoin=\"round\"/><polygon points=\"307.9,154.0 237.8,194.5 237.8,128.5 307.9,88.0\" fill=\"#b1ab9f\" stroke=\"#2a2a2a\" stroke-width=\"0.6\" stroke-opacity=\"0.35\" stroke-linejoin=\"round\"/><polygon points=\"230.0,43.0 307.9,88.0 237.8,128.5 159.9,83.5\" fill=\"#f1eadc\" stroke=\"#2a2a2a\" stroke-width=\"0.6\" stroke-opacity=\"0.35\" stroke-linejoin=\"round\"/><polygon points=\"307.9,88.0 237.8,128.5 272.9,76.8\" fill=\"#b1ab9f\" stroke=\"#2a2a2a\" stroke-width=\"0.6\" stroke-opacity=\"0.35\"/><polygon points=\"168.9,129.2 187.1,139.8 187.1,112.8 168.9,102.2\" fill=\"#8f8b81\" stroke=\"none\"/><polygon points=\"170.5,128.3 185.6,137.0 185.6,113.7 170.5,105.0\" fill=\"#9fd3f0\" stroke=\"#1d2b3a\" stroke-width=\"0.8\"/><polygon points=\"177.8,132.5 178.3,132.8 178.3,109.5 177.8,109.2\" fill=\"#1d2b3a\"/><polygon points=\"218.3,157.8 233.9,166.8 233.9,139.8 218.3,130.8\" fill=\"#8f8b81\" stroke=\"none\"/><polygon points=\"219.9,156.8 232.3,164.0 232.3,140.7 219.9,133.4\" fill=\"#9fd3f0\" stroke=\"#1d2b3a\" stroke-width=\"0.8\"/><polygon points=\"225.8,160.3 226.4,160.6 226.4,137.2 225.8,136.9\" fill=\"#1d2b3a\"/><polygon points=\"197.5,171.2 211.8,179.5 211.8,133.0 197.5,124.8\" fill=\"#7b5636\" stroke=\"#2b1b10\" stroke-width=\"0.8\"/><polygon points=\"200.1,147.2 209.2,152.5 209.2,134.5 200.1,129.2\" fill=\"#9fd3f0\" fill-opacity=\"0.9\" stroke=\"#2b1b10\" stroke-width=\"0.6\"/><polygon points=\"265.1,153.2 248.2,163.0 248.2,136.0 265.1,126.2\" fill=\"#78746c\" stroke=\"none\"/><polygon points=\"263.8,152.2 249.5,160.4 249.5,137.1 263.8,128.8\" fill=\"#7fa9c0\" stroke=\"#1d2b3a\" stroke-width=\"0.8\"/><polygon points=\"146.9,85.9 237.8,138.4 279.4,77.2 188.4,24.7\" fill=\"#bd5a3d\" stroke=\"#2a1410\" stroke-width=\"0.7\" stroke-opacity=\"0.5\"/><polygon points=\"146.9,85.9 237.8,138.4 237.8,134.8 146.9,82.3\" fill=\"#88412c\"/><line x1=\"154.7\" y1=\"90.4\" x2=\"196.2\" y2=\"29.2\" stroke=\"#000\" stroke-opacity=\"0.13\" stroke-width=\"0.8\"/><line x1=\"162.5\" y1=\"94.9\" x2=\"204.0\" y2=\"33.7\" stroke=\"#000\" stroke-opacity=\"0.13\" stroke-width=\"0.8\"/><line x1=\"170.2\" y1=\"99.4\" x2=\"211.8\" y2=\"38.2\" stroke=\"#000\" stroke-opacity=\"0.13\" stroke-width=\"0.8\"/><line x1=\"178.0\" y1=\"103.9\" x2=\"219.6\" y2=\"42.7\" stroke=\"#000\" stroke-opacity=\"0.13\" stroke-width=\"0.8\"/><line x1=\"185.8\" y1=\"108.4\" x2=\"227.4\" y2=\"47.2\" stroke=\"#000\" stroke-opacity=\"0.13\" stroke-width=\"0.8\"/><line x1=\"193.6\" y1=\"112.9\" x2=\"235.2\" y2=\"51.7\" stroke=\"#000\" stroke-opacity=\"0.13\" stroke-width=\"0.8\"/><line x1=\"201.4\" y1=\"117.4\" x2=\"243.0\" y2=\"56.2\" stroke=\"#000\" stroke-opacity=\"0.13\" stroke-width=\"0.8\"/><line x1=\"209.2\" y1=\"121.9\" x2=\"250.8\" y2=\"60.7\" stroke=\"#000\" stroke-opacity=\"0.13\" stroke-width=\"0.8\"/><line x1=\"217.0\" y1=\"126.4\" x2=\"258.6\" y2=\"65.2\" stroke=\"#000\" stroke-opacity=\"0.13\" stroke-width=\"0.8\"/><line x1=\"224.8\" y1=\"130.9\" x2=\"266.4\" y2=\"69.7\" stroke=\"#000\" stroke-opacity=\"0.13\" stroke-width=\"0.8\"/><line x1=\"232.6\" y1=\"135.4\" x2=\"274.2\" y2=\"74.2\" stroke=\"#000\" stroke-opacity=\"0.13\" stroke-width=\"0.8\"/><line x1=\"157.3\" y1=\"70.6\" x2=\"248.2\" y2=\"123.1\" stroke=\"#000\" stroke-opacity=\"0.15\" stroke-width=\"0.8\"/><line x1=\"167.6\" y1=\"55.3\" x2=\"258.6\" y2=\"107.8\" stroke=\"#000\" stroke-opacity=\"0.15\" stroke-width=\"0.8\"/><line x1=\"178.0\" y1=\"40.0\" x2=\"269.0\" y2=\"92.5\" stroke=\"#000\" stroke-opacity=\"0.15\" stroke-width=\"0.8\"/><line x1=\"188.4\" y1=\"24.7\" x2=\"279.4\" y2=\"77.2\" stroke=\"#d79c8b\" stroke-opacity=\"0.8\" stroke-width=\"2\" stroke-linecap=\"round\"/><path d=\"M286.2,108.6 L318.9,127.5\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".28\" stroke-width=\"4.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M284.6,106.0 L317.3,124.9\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"6.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M284.6,106.0 L317.3,124.9\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"4.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M284.6,106.0 L317.3,124.9\" fill=\"none\" stroke=\"#38bdf8\" stroke-opacity=\".35\" stroke-width=\"8.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M284.6,106.0 L317.3,124.9\" fill=\"none\" stroke=\"#0ea5e9\" stroke-width=\"3.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M284.6,106.0 L317.3,124.9\" fill=\"none\" stroke=\"#5fd0ff\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M283.9,105.1 L316.6,124.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M284.6,106.0 L317.3,124.9\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".85\" stroke-width=\"1.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"0 7.8\"/><ellipse cx=\"336.5\" cy=\"202.0\" rx=\"33.2\" ry=\"19.2\" fill=\"#000\" fill-opacity=\"0.28\"/><path d=\"M306.1,193.9 L306.1,198.1 A30.5,17.6 0 0 0 367.0,198.1 L367.0,193.9 Z\" fill=\"#3a4658\" stroke=\"#0f1824\" stroke-width=\"0.7\"/><ellipse cx=\"336.5\" cy=\"193.9\" rx=\"30.5\" ry=\"17.6\" fill=\"#5d6776\" stroke=\"#0f1824\" stroke-width=\"0.7\"/><path d=\"M309.3,127.0 L309.3,197.5 A27.2,15.7 0 0 0 363.7,197.5 L363.7,127.0 Z\" fill=\"url(#ga_glassBody)\" stroke=\"#dff4ff\" stroke-opacity=\".7\" stroke-width=\"1.4\"/><path d=\"M311.8,146.7 L311.8,197.5 A24.7,14.3 0 0 0 361.2,197.5 L361.2,146.7 Z\" fill=\"url(#ga_waterBody)\"/><path d=\"M311.8,189.0 A24.7,14.3 0 0 0 361.2,189.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".08\" stroke-width=\"1\"/><path d=\"M311.8,180.6 A24.7,14.3 0 0 0 361.2,180.6\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".08\" stroke-width=\"1\"/><path d=\"M311.8,172.1 A24.7,14.3 0 0 0 361.2,172.1\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".08\" stroke-width=\"1\"/><path d=\"M311.8,163.7 A24.7,14.3 0 0 0 361.2,163.7\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".08\" stroke-width=\"1\"/><path d=\"M311.8,155.2 A24.7,14.3 0 0 0 361.2,155.2\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".08\" stroke-width=\"1\"/><circle cx=\"326.1\" cy=\"158.7\" r=\"2.0\" fill=\"#fff\" fill-opacity=\"0.23\"/><circle cx=\"319.4\" cy=\"170.3\" r=\"2.9\" fill=\"#fff\" fill-opacity=\"0.44\"/><circle cx=\"347.0\" cy=\"163.3\" r=\"2.2\" fill=\"#fff\" fill-opacity=\"0.27\"/><circle cx=\"323.6\" cy=\"158.9\" r=\"1.6\" fill=\"#fff\" fill-opacity=\"0.48\"/><circle cx=\"349.5\" cy=\"186.0\" r=\"2.7\" fill=\"#fff\" fill-opacity=\"0.24\"/><circle cx=\"329.0\" cy=\"179.0\" r=\"2.6\" fill=\"#fff\" fill-opacity=\"0.45\"/><circle cx=\"351.5\" cy=\"158.1\" r=\"2.4\" fill=\"#fff\" fill-opacity=\"0.39\"/><circle cx=\"336.8\" cy=\"161.6\" r=\"2.1\" fill=\"#fff\" fill-opacity=\"0.21\"/><circle cx=\"353.7\" cy=\"188.3\" r=\"2.2\" fill=\"#fff\" fill-opacity=\"0.28\"/><circle cx=\"352.7\" cy=\"176.9\" r=\"2.9\" fill=\"#fff\" fill-opacity=\"0.45\"/><circle cx=\"336.9\" cy=\"170.8\" r=\"2.3\" fill=\"#fff\" fill-opacity=\"0.32\"/><circle cx=\"323.1\" cy=\"166.6\" r=\"2.7\" fill=\"#fff\" fill-opacity=\"0.19\"/><circle cx=\"318.6\" cy=\"179.0\" r=\"1.7\" fill=\"#fff\" fill-opacity=\"0.35\"/><circle cx=\"335.4\" cy=\"168.0\" r=\"3.1\" fill=\"#fff\" fill-opacity=\"0.24\"/><ellipse cx=\"336.5\" cy=\"146.7\" rx=\"24.7\" ry=\"14.3\" fill=\"#8fe0ff\" fill-opacity=\".95\" stroke=\"#e8f9ff\" stroke-width=\"1.2\"/><ellipse cx=\"336.5\" cy=\"146.7\" rx=\"15.3\" ry=\"8.9\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1\"/><ellipse cx=\"336.5\" cy=\"146.7\" rx=\"6.9\" ry=\"4.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".5\" stroke-width=\"1\"/><path d=\"M319.7,137.0 L319.7,191.5\" stroke=\"#fff\" stroke-opacity=\".5\" stroke-width=\"3.6\" stroke-linecap=\"round\"/><path d=\"M326.7,151.0 L326.7,157.5\" stroke=\"#fff\" stroke-opacity=\".22\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M356.1,141.0 L356.1,177.5\" stroke=\"#fff\" stroke-opacity=\".18\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><ellipse cx=\"336.5\" cy=\"127.0\" rx=\"27.2\" ry=\"15.7\" fill=\"#bfeaff\" fill-opacity=\".10\" stroke=\"#2dd4bf\" stroke-width=\"3.2\"/><ellipse cx=\"336.5\" cy=\"127.0\" rx=\"23.2\" ry=\"13.4\" fill=\"none\" stroke=\"#e8fffb\" stroke-opacity=\".6\" stroke-width=\"1\"/><path d=\"M308.3,189.5 L308.3,197.5 A28.2,16.2 0 0 0 364.7,197.5 L364.7,189.5 A28.2,16.2 0 0 1 308.3,189.5 Z\" fill=\"#2dd4bf\" fill-opacity=\".9\" stroke=\"#0b3b36\" stroke-width=\"1\"/><line x1=\"365.7\" y1=\"179.9\" x2=\"374.7\" y2=\"179.9\" stroke=\"#cfe9f7\" stroke-opacity=\".9\" stroke-width=\"1.4\"/><line x1=\"365.7\" y1=\"162.2\" x2=\"374.7\" y2=\"162.2\" stroke=\"#cfe9f7\" stroke-opacity=\".9\" stroke-width=\"1.4\"/><line x1=\"365.7\" y1=\"144.6\" x2=\"374.7\" y2=\"144.6\" stroke=\"#cfe9f7\" stroke-opacity=\".9\" stroke-width=\"1.4\"/><line x1=\"365.7\" y1=\"129.0\" x2=\"374.7\" y2=\"129.0\" stroke=\"#cfe9f7\" stroke-opacity=\".9\" stroke-width=\"1.4\"/><g transform=\"translate(280.55960043841964,58.065217391304344) scale(0.9173913043478261)\" opacity=\"0.95\"><ellipse cx=\"0\" cy=\"0\" rx=\"22\" ry=\"10\" fill=\"#cfd9e6\"/><circle cx=\"-8\" cy=\"-7\" r=\"10\" fill=\"#cfd9e6\"/><circle cx=\"7\" cy=\"-10\" r=\"12\" fill=\"#cfd9e6\"/></g><path transform=\"translate(272.55960043841964,75.02173913043478) scale(0.6717391304347826)\" d=\"M0,-6 C3,-1 5,1.5 5,4 A5,5 0 0 1 -5,4 C-5,1.5 -3,-1 0,-6 Z\" fill=\"#7dd3fc\" fill-opacity=\"0.95\"/><path transform=\"translate(282.55960043841964,81.02173913043478) scale(0.6717391304347826)\" d=\"M0,-6 C3,-1 5,1.5 5,4 A5,5 0 0 1 -5,4 C-5,1.5 -3,-1 0,-6 Z\" fill=\"#7dd3fc\" fill-opacity=\"0.95\"/><path transform=\"translate(292.55960043841964,75.02173913043478) scale(0.6717391304347826)\" d=\"M0,-6 C3,-1 5,1.5 5,4 A5,5 0 0 1 -5,4 C-5,1.5 -3,-1 0,-6 Z\" fill=\"#7dd3fc\" fill-opacity=\"0.95\"/><path d=\"M318.7,202.4 L307.0,209.1\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".28\" stroke-width=\"5.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M317.0,199.8 L305.3,206.5\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"6.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M317.0,199.8 L305.3,206.5\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"5.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M317.0,199.8 L305.3,206.5\" fill=\"none\" stroke=\"#38bdf8\" stroke-opacity=\".35\" stroke-width=\"9.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M317.0,199.8 L305.3,206.5\" fill=\"none\" stroke=\"#0ea5e9\" stroke-width=\"4.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M317.0,199.8 L305.3,206.5\" fill=\"none\" stroke=\"#5fd0ff\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M316.2,198.7 L304.5,205.5\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M317.0,199.8 L305.3,206.5\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".85\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"0 7.8\"/><ellipse cx=\"298.8\" cy=\"220.8\" rx=\"22.0\" ry=\"12.7\" fill=\"#000\" fill-opacity=\"0.22\"/><polygon points=\"282.0,218.5 300.1,229.0 300.1,214.0 282.0,203.5\" fill=\"#e5e9ef\" stroke=\"#1c2636\" stroke-width=\"0.6\" stroke-opacity=\"0.5\" stroke-linejoin=\"round\"/><polygon points=\"314.4,220.8 300.1,229.0 300.1,214.0 314.4,205.8\" fill=\"#a9acb1\" stroke=\"#1c2636\" stroke-width=\"0.6\" stroke-opacity=\"0.5\" stroke-linejoin=\"round\"/><polygon points=\"296.3,195.2 314.4,205.8 300.1,214.0 282.0,203.5\" fill=\"#e8ecf1\" stroke=\"#1c2636\" stroke-width=\"0.6\" stroke-opacity=\"0.5\" stroke-linejoin=\"round\"/><path d=\"M290.2,198.4 L290.2,205.0 A7.3,4.2 0 0 0 304.9,205.0 L304.9,198.4 Z\" fill=\"#2dd4bf\" stroke=\"#0b3b36\" stroke-width=\"0.6\"/><ellipse cx=\"297.5\" cy=\"198.4\" rx=\"7.3\" ry=\"4.2\" fill=\"#53dccb\" stroke=\"#0b3b36\" stroke-width=\"0.6\"/><path d=\"M293.1,197.2 L293.1,198.4 A4.4,2.5 0 0 0 302.0,198.4 L302.0,197.2 Z\" fill=\"#10302d\" /><ellipse cx=\"297.5\" cy=\"197.2\" rx=\"4.4\" ry=\"2.5\" fill=\"#3b5553\" /><circle cx=\"291.1\" cy=\"208.1\" r=\"2.1\" fill=\"#34f5c5\"/><path d=\"M292.7,217.4 L277.1,226.4\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".28\" stroke-width=\"5.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M291.1,214.8 L275.5,223.8\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"6.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M291.1,214.8 L275.5,223.8\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"5.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M291.1,214.8 L275.5,223.8\" fill=\"none\" stroke=\"#38bdf8\" stroke-opacity=\".35\" stroke-width=\"9.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M291.1,214.8 L275.5,223.8\" fill=\"none\" stroke=\"#0ea5e9\" stroke-width=\"4.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M291.1,214.8 L275.5,223.8\" fill=\"none\" stroke=\"#5fd0ff\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M290.2,213.7 L274.6,222.7\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M291.1,214.8 L275.5,223.8\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".85\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"0 7.8\"/><ellipse cx=\"163.0\" cy=\"173.4\" rx=\"6.2\" ry=\"2.8\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"157.4\" cy=\"170.3\" r=\"4.3\" fill=\"#76c556\"/><circle cx=\"164.9\" cy=\"170.3\" r=\"4.3\" fill=\"#70ba51\"/><circle cx=\"161.2\" cy=\"167.2\" r=\"5.0\" fill=\"#89d46b\"/><circle cx=\"161.2\" cy=\"170.9\" r=\"4.0\" fill=\"#9ddb83\"/><ellipse cx=\"179.9\" cy=\"183.1\" rx=\"6.2\" ry=\"2.8\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"178.0\" cy=\"177.6\" r=\"6.2\" fill=\"#3f9f5e\"/><circle cx=\"176.8\" cy=\"176.3\" r=\"4.0\" fill=\"#8fd9a2\"/><path d=\"M171.8,178.2 Q178.0,184.4 184.2,178.2\" fill=\"none\" stroke=\"#2c7c47\" stroke-width=\"1.2\"/><ellipse cx=\"196.8\" cy=\"192.9\" rx=\"6.2\" ry=\"2.8\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"191.2\" cy=\"189.8\" r=\"4.3\" fill=\"#76c556\"/><circle cx=\"198.6\" cy=\"189.8\" r=\"4.3\" fill=\"#70ba51\"/><circle cx=\"194.9\" cy=\"186.7\" r=\"5.0\" fill=\"#89d46b\"/><circle cx=\"194.9\" cy=\"190.4\" r=\"4.0\" fill=\"#9ddb83\"/><ellipse cx=\"213.7\" cy=\"202.6\" rx=\"6.2\" ry=\"2.8\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"211.8\" cy=\"197.1\" r=\"6.2\" fill=\"#3f9f5e\"/><circle cx=\"210.6\" cy=\"195.8\" r=\"4.0\" fill=\"#8fd9a2\"/><path d=\"M205.6,197.7 Q211.8,203.9 218.0,197.7\" fill=\"none\" stroke=\"#2c7c47\" stroke-width=\"1.2\"/><ellipse cx=\"160.4\" cy=\"183.9\" rx=\"6.2\" ry=\"2.8\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"158.6\" cy=\"178.3\" r=\"6.2\" fill=\"#3f9f5e\"/><circle cx=\"157.3\" cy=\"177.1\" r=\"4.0\" fill=\"#8fd9a2\"/><path d=\"M152.4,178.9 Q158.6,185.1 164.7,178.9\" fill=\"none\" stroke=\"#2c7c47\" stroke-width=\"1.2\"/><ellipse cx=\"177.3\" cy=\"193.6\" rx=\"6.2\" ry=\"2.8\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"171.7\" cy=\"190.5\" r=\"4.3\" fill=\"#76c556\"/><circle cx=\"179.2\" cy=\"190.5\" r=\"4.3\" fill=\"#70ba51\"/><circle cx=\"175.4\" cy=\"187.4\" r=\"5.0\" fill=\"#89d46b\"/><circle cx=\"175.4\" cy=\"191.2\" r=\"4.0\" fill=\"#9ddb83\"/><ellipse cx=\"194.2\" cy=\"203.4\" rx=\"6.2\" ry=\"2.8\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"192.3\" cy=\"197.8\" r=\"6.2\" fill=\"#3f9f5e\"/><circle cx=\"191.1\" cy=\"196.6\" r=\"4.0\" fill=\"#8fd9a2\"/><path d=\"M186.1,198.4 Q192.3,204.6 198.5,198.4\" fill=\"none\" stroke=\"#2c7c47\" stroke-width=\"1.2\"/><ellipse cx=\"211.1\" cy=\"213.1\" rx=\"6.2\" ry=\"2.8\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"205.5\" cy=\"210.0\" r=\"4.3\" fill=\"#76c556\"/><circle cx=\"212.9\" cy=\"210.0\" r=\"4.3\" fill=\"#70ba51\"/><circle cx=\"209.2\" cy=\"206.9\" r=\"5.0\" fill=\"#89d46b\"/><circle cx=\"209.2\" cy=\"210.7\" r=\"4.0\" fill=\"#9ddb83\"/><path d=\"M225.7,217.1 L225.7,214.1 L152.9,172.1\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".28\" stroke-width=\"3.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M224.0,214.5 L224.0,211.5 L151.3,169.4\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"5.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M224.0,214.5 L224.0,211.5 L151.3,169.4\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"3.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M224.0,215.1 L224.0,212.1 L151.3,170.1\" fill=\"none\" stroke=\"#38a5d8\" stroke-opacity=\".75\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M223.5,213.8 L223.5,210.8 L150.8,168.8\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"428.8\" cy=\"255.2\" rx=\"69.8\" ry=\"40.3\" fill=\"#000\" fill-opacity=\"0.15\"/><polygon points=\"370.3,232.0 458.6,283.0 458.6,262.0 370.3,211.0\" fill=\"#b98c5a\" stroke=\"#2a1a0d\" stroke-width=\"0.7\" stroke-opacity=\"0.45\" stroke-linejoin=\"round\"/><polygon points=\"489.8,265.0 458.6,283.0 458.6,262.0 489.8,244.0\" fill=\"#896843\" stroke=\"#2a1a0d\" stroke-width=\"0.7\" stroke-opacity=\"0.45\" stroke-linejoin=\"round\"/><polygon points=\"401.5,193.0 489.8,244.0 458.6,262.0 370.3,211.0\" fill=\"#c19a6e\" stroke=\"#2a1a0d\" stroke-width=\"0.7\" stroke-opacity=\"0.45\" stroke-linejoin=\"round\"/><line x1=\"370.3\" y1=\"225.0\" x2=\"458.6\" y2=\"276.0\" stroke=\"#000\" stroke-opacity=\"0.25\" stroke-width=\"0.9\"/><line x1=\"489.8\" y1=\"258.0\" x2=\"458.6\" y2=\"276.0\" stroke=\"#000\" stroke-opacity=\"0.25\" stroke-width=\"0.9\"/><line x1=\"370.3\" y1=\"218.0\" x2=\"458.6\" y2=\"269.0\" stroke=\"#000\" stroke-opacity=\"0.25\" stroke-width=\"0.9\"/><line x1=\"489.8\" y1=\"251.0\" x2=\"458.6\" y2=\"269.0\" stroke=\"#000\" stroke-opacity=\"0.25\" stroke-width=\"0.9\"/><polygon points=\"401.5,195.7 485.1,244.0 458.6,259.3 375.0,211.0\" fill=\"#64452e\"/><line x1=\"410.8\" y1=\"201.1\" x2=\"384.3\" y2=\"216.4\" stroke=\"#000\" stroke-opacity=\"0.07\" stroke-width=\"1\"/><line x1=\"422.5\" y1=\"207.8\" x2=\"396.0\" y2=\"223.1\" stroke=\"#000\" stroke-opacity=\"0.07\" stroke-width=\"1\"/><line x1=\"434.2\" y1=\"214.6\" x2=\"407.7\" y2=\"229.9\" stroke=\"#000\" stroke-opacity=\"0.07\" stroke-width=\"1\"/><line x1=\"445.9\" y1=\"221.3\" x2=\"419.4\" y2=\"236.6\" stroke=\"#000\" stroke-opacity=\"0.07\" stroke-width=\"1\"/><line x1=\"457.6\" y1=\"228.1\" x2=\"431.1\" y2=\"243.4\" stroke=\"#000\" stroke-opacity=\"0.07\" stroke-width=\"1\"/><line x1=\"469.3\" y1=\"234.9\" x2=\"442.8\" y2=\"250.1\" stroke=\"#000\" stroke-opacity=\"0.07\" stroke-width=\"1\"/><ellipse cx=\"405.5\" cy=\"208.1\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><line x1=\"403.6\" y1=\"206.8\" x2=\"403.6\" y2=\"184.6\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><circle cx=\"399.6\" cy=\"200.3\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"398.3\" cy=\"199.0\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"407.5\" cy=\"197.7\" r=\"5.5\" fill=\"#3f9d45\"/><circle cx=\"406.2\" cy=\"196.4\" r=\"2.8\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"400.9\" cy=\"192.5\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"399.6\" cy=\"191.1\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"406.8\" cy=\"189.2\" r=\"4.9\" fill=\"#3f9d45\"/><circle cx=\"405.5\" cy=\"187.9\" r=\"2.4\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"403.6\" cy=\"185.3\" r=\"4.2\" fill=\"#3f9d45\"/><circle cx=\"402.2\" cy=\"184.0\" r=\"2.1\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"397.7\" cy=\"202.9\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"397.0\" cy=\"202.1\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"409.4\" cy=\"200.9\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"408.8\" cy=\"200.1\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"402.2\" cy=\"195.7\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"401.6\" cy=\"194.9\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"408.8\" cy=\"193.8\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"408.1\" cy=\"193.0\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><ellipse cx=\"425.0\" cy=\"219.4\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><line x1=\"423.0\" y1=\"218.0\" x2=\"423.0\" y2=\"195.9\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><circle cx=\"419.1\" cy=\"211.5\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"417.8\" cy=\"210.2\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"427.0\" cy=\"208.9\" r=\"5.5\" fill=\"#3f9d45\"/><circle cx=\"425.6\" cy=\"207.6\" r=\"2.8\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"420.4\" cy=\"203.7\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"419.1\" cy=\"202.4\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"426.3\" cy=\"200.4\" r=\"4.9\" fill=\"#3f9d45\"/><circle cx=\"425.0\" cy=\"199.1\" r=\"2.4\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"423.0\" cy=\"196.5\" r=\"4.2\" fill=\"#3f9d45\"/><circle cx=\"421.7\" cy=\"195.2\" r=\"2.1\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"417.2\" cy=\"214.1\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"416.5\" cy=\"213.4\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"428.9\" cy=\"212.2\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"428.3\" cy=\"211.4\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"421.7\" cy=\"207.0\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"421.1\" cy=\"206.2\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"428.3\" cy=\"205.0\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"427.6\" cy=\"204.2\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><ellipse cx=\"444.5\" cy=\"230.6\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><line x1=\"442.5\" y1=\"229.3\" x2=\"442.5\" y2=\"207.1\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><circle cx=\"438.6\" cy=\"222.8\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"437.3\" cy=\"221.5\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"446.4\" cy=\"220.2\" r=\"5.5\" fill=\"#3f9d45\"/><circle cx=\"445.1\" cy=\"218.9\" r=\"2.8\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"439.9\" cy=\"215.0\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"438.6\" cy=\"213.6\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"445.8\" cy=\"211.7\" r=\"4.9\" fill=\"#3f9d45\"/><circle cx=\"444.5\" cy=\"210.4\" r=\"2.4\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"442.5\" cy=\"207.8\" r=\"4.2\" fill=\"#3f9d45\"/><circle cx=\"441.2\" cy=\"206.5\" r=\"2.1\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"436.7\" cy=\"225.4\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"436.0\" cy=\"224.6\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"448.4\" cy=\"223.4\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"447.7\" cy=\"222.6\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"441.2\" cy=\"218.2\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"440.6\" cy=\"217.4\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"447.7\" cy=\"216.3\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"447.1\" cy=\"215.5\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><ellipse cx=\"462.7\" cy=\"241.1\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><line x1=\"460.7\" y1=\"239.8\" x2=\"460.7\" y2=\"217.6\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><circle cx=\"456.8\" cy=\"233.3\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"455.5\" cy=\"232.0\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"464.6\" cy=\"230.7\" r=\"5.5\" fill=\"#3f9d45\"/><circle cx=\"463.3\" cy=\"229.4\" r=\"2.8\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"458.1\" cy=\"225.5\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"456.8\" cy=\"224.1\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"464.0\" cy=\"222.2\" r=\"4.9\" fill=\"#3f9d45\"/><circle cx=\"462.7\" cy=\"220.9\" r=\"2.4\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"460.7\" cy=\"218.3\" r=\"4.2\" fill=\"#3f9d45\"/><circle cx=\"459.4\" cy=\"217.0\" r=\"2.1\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"454.8\" cy=\"235.9\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"454.2\" cy=\"235.1\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"466.6\" cy=\"233.9\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"465.9\" cy=\"233.1\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"459.4\" cy=\"228.7\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"458.8\" cy=\"227.9\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"465.9\" cy=\"226.8\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"465.3\" cy=\"226.0\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><ellipse cx=\"388.4\" cy=\"216.2\" rx=\"5.9\" ry=\"2.6\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"383.1\" cy=\"213.3\" r=\"4.1\" fill=\"#76c556\"/><circle cx=\"390.2\" cy=\"213.3\" r=\"4.1\" fill=\"#70ba51\"/><circle cx=\"386.7\" cy=\"210.4\" r=\"4.7\" fill=\"#89d46b\"/><circle cx=\"386.7\" cy=\"213.9\" r=\"3.8\" fill=\"#9ddb83\"/><ellipse cx=\"406.6\" cy=\"226.7\" rx=\"5.9\" ry=\"2.6\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"401.3\" cy=\"223.8\" r=\"4.1\" fill=\"#76c556\"/><circle cx=\"408.4\" cy=\"223.8\" r=\"4.1\" fill=\"#70ba51\"/><circle cx=\"404.9\" cy=\"220.9\" r=\"4.7\" fill=\"#89d46b\"/><circle cx=\"404.9\" cy=\"224.4\" r=\"3.8\" fill=\"#9ddb83\"/><ellipse cx=\"424.8\" cy=\"237.2\" rx=\"5.9\" ry=\"2.6\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"419.5\" cy=\"234.3\" r=\"4.1\" fill=\"#76c556\"/><circle cx=\"426.6\" cy=\"234.3\" r=\"4.1\" fill=\"#70ba51\"/><circle cx=\"423.0\" cy=\"231.4\" r=\"4.7\" fill=\"#89d46b\"/><circle cx=\"423.0\" cy=\"234.9\" r=\"3.8\" fill=\"#9ddb83\"/><ellipse cx=\"443.0\" cy=\"247.7\" rx=\"5.9\" ry=\"2.6\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"437.7\" cy=\"244.8\" r=\"4.1\" fill=\"#76c556\"/><circle cx=\"444.7\" cy=\"244.8\" r=\"4.1\" fill=\"#70ba51\"/><circle cx=\"441.2\" cy=\"241.9\" r=\"4.7\" fill=\"#89d46b\"/><circle cx=\"441.2\" cy=\"245.4\" r=\"3.8\" fill=\"#9ddb83\"/><path d=\"M371.9,224.1 L371.9,202.5 L465.5,256.5\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".28\" stroke-width=\"3.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M370.3,221.5 L370.3,199.9 L463.8,253.9\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"5.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M370.3,221.5 L370.3,199.9 L463.8,253.9\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"3.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M370.3,222.1 L370.3,200.5 L463.8,254.5\" fill=\"none\" stroke=\"#38a5d8\" stroke-opacity=\".75\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M369.8,220.9 L369.8,199.3 L463.3,253.3\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M371.9,224.7 L371.9,202.5\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".28\" stroke-width=\"4.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M370.3,222.1 L370.3,199.9\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"6.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M370.3,222.1 L370.3,199.9\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"4.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M370.3,223.0 L370.3,200.8\" fill=\"none\" stroke=\"#38a5d8\" stroke-opacity=\".75\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M369.6,221.2 L369.6,199.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"387.2\" cy=\"279.2\" rx=\"69.8\" ry=\"40.3\" fill=\"#000\" fill-opacity=\"0.15\"/><polygon points=\"328.7,256.0 417.1,307.0 417.1,286.0 328.7,235.0\" fill=\"#b98c5a\" stroke=\"#2a1a0d\" stroke-width=\"0.7\" stroke-opacity=\"0.45\" stroke-linejoin=\"round\"/><polygon points=\"448.2,289.0 417.1,307.0 417.1,286.0 448.2,268.0\" fill=\"#896843\" stroke=\"#2a1a0d\" stroke-width=\"0.7\" stroke-opacity=\"0.45\" stroke-linejoin=\"round\"/><polygon points=\"359.9,217.0 448.2,268.0 417.1,286.0 328.7,235.0\" fill=\"#c19a6e\" stroke=\"#2a1a0d\" stroke-width=\"0.7\" stroke-opacity=\"0.45\" stroke-linejoin=\"round\"/><line x1=\"328.7\" y1=\"249.0\" x2=\"417.1\" y2=\"300.0\" stroke=\"#000\" stroke-opacity=\"0.25\" stroke-width=\"0.9\"/><line x1=\"448.2\" y1=\"282.0\" x2=\"417.1\" y2=\"300.0\" stroke=\"#000\" stroke-opacity=\"0.25\" stroke-width=\"0.9\"/><line x1=\"328.7\" y1=\"242.0\" x2=\"417.1\" y2=\"293.0\" stroke=\"#000\" stroke-opacity=\"0.25\" stroke-width=\"0.9\"/><line x1=\"448.2\" y1=\"275.0\" x2=\"417.1\" y2=\"293.0\" stroke=\"#000\" stroke-opacity=\"0.25\" stroke-width=\"0.9\"/><polygon points=\"359.9,219.7 443.6,268.0 417.1,283.3 333.4,235.0\" fill=\"#64452e\"/><line x1=\"369.3\" y1=\"225.1\" x2=\"342.8\" y2=\"240.4\" stroke=\"#000\" stroke-opacity=\"0.07\" stroke-width=\"1\"/><line x1=\"380.9\" y1=\"231.8\" x2=\"354.4\" y2=\"247.1\" stroke=\"#000\" stroke-opacity=\"0.07\" stroke-width=\"1\"/><line x1=\"392.6\" y1=\"238.6\" x2=\"366.1\" y2=\"253.9\" stroke=\"#000\" stroke-opacity=\"0.07\" stroke-width=\"1\"/><line x1=\"404.3\" y1=\"245.4\" x2=\"377.8\" y2=\"260.6\" stroke=\"#000\" stroke-opacity=\"0.07\" stroke-width=\"1\"/><line x1=\"416.0\" y1=\"252.1\" x2=\"389.5\" y2=\"267.4\" stroke=\"#000\" stroke-opacity=\"0.07\" stroke-width=\"1\"/><line x1=\"427.7\" y1=\"258.9\" x2=\"401.2\" y2=\"274.2\" stroke=\"#000\" stroke-opacity=\"0.07\" stroke-width=\"1\"/><ellipse cx=\"367.1\" cy=\"230.3\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"365.1\" cy=\"224.4\" r=\"6.5\" fill=\"#3f9f5e\"/><circle cx=\"363.8\" cy=\"223.1\" r=\"4.2\" fill=\"#8fd9a2\"/><path d=\"M358.6,225.1 Q365.1,231.6 371.6,225.1\" fill=\"none\" stroke=\"#2c7c47\" stroke-width=\"1.3\"/><ellipse cx=\"387.8\" cy=\"242.3\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"385.9\" cy=\"236.4\" r=\"6.5\" fill=\"#3f9f5e\"/><circle cx=\"384.6\" cy=\"235.1\" r=\"4.2\" fill=\"#8fd9a2\"/><path d=\"M379.4,237.1 Q385.9,243.6 392.4,237.1\" fill=\"none\" stroke=\"#2c7c47\" stroke-width=\"1.3\"/><ellipse cx=\"408.6\" cy=\"254.3\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"406.7\" cy=\"248.4\" r=\"6.5\" fill=\"#3f9f5e\"/><circle cx=\"405.4\" cy=\"247.1\" r=\"4.2\" fill=\"#8fd9a2\"/><path d=\"M400.1,249.1 Q406.7,255.6 413.2,249.1\" fill=\"none\" stroke=\"#2c7c47\" stroke-width=\"1.3\"/><ellipse cx=\"368.8\" cy=\"239.7\" rx=\"6.2\" ry=\"2.8\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"363.2\" cy=\"236.6\" r=\"4.3\" fill=\"#76c556\"/><circle cx=\"370.6\" cy=\"236.6\" r=\"4.3\" fill=\"#70ba51\"/><circle cx=\"366.9\" cy=\"233.5\" r=\"5.0\" fill=\"#89d46b\"/><circle cx=\"366.9\" cy=\"237.2\" r=\"4.0\" fill=\"#9ddb83\"/><ellipse cx=\"389.6\" cy=\"251.7\" rx=\"6.2\" ry=\"2.8\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"384.0\" cy=\"248.6\" r=\"4.3\" fill=\"#76c556\"/><circle cx=\"391.4\" cy=\"248.6\" r=\"4.3\" fill=\"#70ba51\"/><circle cx=\"387.7\" cy=\"245.5\" r=\"5.0\" fill=\"#89d46b\"/><circle cx=\"387.7\" cy=\"249.2\" r=\"4.0\" fill=\"#9ddb83\"/><ellipse cx=\"410.3\" cy=\"263.7\" rx=\"6.2\" ry=\"2.8\" fill=\"#000\" fill-opacity=\".25\"/><circle cx=\"404.8\" cy=\"260.6\" r=\"4.3\" fill=\"#76c556\"/><circle cx=\"412.2\" cy=\"260.6\" r=\"4.3\" fill=\"#70ba51\"/><circle cx=\"408.5\" cy=\"257.5\" r=\"5.0\" fill=\"#89d46b\"/><circle cx=\"408.5\" cy=\"261.2\" r=\"4.0\" fill=\"#9ddb83\"/><path d=\"M330.4,248.1 L330.4,226.5 L423.9,280.5\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".28\" stroke-width=\"3.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M328.7,245.5 L328.7,223.9 L422.3,277.9\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"5.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M328.7,245.5 L328.7,223.9 L422.3,277.9\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"3.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M328.7,246.1 L328.7,224.5 L422.3,278.5\" fill=\"none\" stroke=\"#38a5d8\" stroke-opacity=\".75\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M328.2,244.9 L328.2,223.3 L421.7,277.3\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M330.4,248.7 L330.4,226.5\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".28\" stroke-width=\"4.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M328.7,246.1 L328.7,223.9\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"6.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M328.7,246.1 L328.7,223.9\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"4.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M328.7,247.0 L328.7,224.8\" fill=\"none\" stroke=\"#38a5d8\" stroke-opacity=\".75\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M328.0,245.2 L328.0,223.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"424.3\" y1=\"269.8\" x2=\"424.3\" y2=\"252.8\" stroke=\"#7b8798\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><rect x=\"420.4\" y=\"245.0\" width=\"7.8\" height=\"9.1\" rx=\"2.0\" fill=\"#1e2a3a\" stroke=\"#2dd4bf\" stroke-width=\"0.9\"/><circle cx=\"424.3\" cy=\"249.6\" r=\"1.6\" fill=\"#2dd4bf\"/><path d=\"M419.1,240.5 A5.2,5.2 0 0 1 429.6,240.5\" fill=\"none\" stroke=\"#2dd4bf\" stroke-width=\"0.8\" stroke-opacity=\"0.9\" stroke-linecap=\"round\"/><path d=\"M415.9,240.5 A8.5,8.5 0 0 1 432.8,240.5\" fill=\"none\" stroke=\"#2dd4bf\" stroke-width=\"0.8\" stroke-opacity=\"0.5\" stroke-linecap=\"round\"/><ellipse cx=\"270.3\" cy=\"238.8\" rx=\"36.7\" ry=\"21.2\" fill=\"#000\" fill-opacity=\"0.22\"/><polygon points=\"241.7,229.7 280.7,252.2 280.7,239.6 241.7,217.1\" fill=\"#2d3b50\" stroke=\"#0f1824\" stroke-width=\"0.7\" stroke-opacity=\"0.7\" stroke-linejoin=\"round\"/><polygon points=\"295.0,244.0 280.7,252.2 280.7,239.6 295.0,231.4\" fill=\"#212c3b\" stroke=\"#0f1824\" stroke-width=\"0.7\" stroke-opacity=\"0.7\" stroke-linejoin=\"round\"/><polygon points=\"256.0,208.9 295.0,231.4 280.7,239.6 241.7,217.1\" fill=\"#465365\" stroke=\"#0f1824\" stroke-width=\"0.7\" stroke-opacity=\"0.7\" stroke-linejoin=\"round\"/><path d=\"M251.2,213.2 L251.2,216.8 A4.0,2.3 0 0 0 259.2,216.8 L259.2,213.2 Z\" fill=\"#5c4c8a\" stroke=\"#0f1824\" stroke-width=\"0.5\"/><ellipse cx=\"255.2\" cy=\"213.2\" rx=\"4.0\" ry=\"2.3\" fill=\"#796c9f\" stroke=\"#0f1824\" stroke-width=\"0.5\"/><ellipse cx=\"255.2\" cy=\"212.9\" rx=\"4.8\" ry=\"2.8\" fill=\"#7561af\" stroke=\"#0f1824\" stroke-width=\"0.5\"/><path d=\"M259.7,218.2 L259.7,221.8 A4.0,2.3 0 0 0 267.8,221.8 L267.8,218.2 Z\" fill=\"#2dd4bf\" stroke=\"#0f1824\" stroke-width=\"0.5\"/><ellipse cx=\"263.8\" cy=\"218.2\" rx=\"4.0\" ry=\"2.3\" fill=\"#53dccb\" stroke=\"#0f1824\" stroke-width=\"0.5\"/><ellipse cx=\"263.8\" cy=\"217.9\" rx=\"4.8\" ry=\"2.8\" fill=\"#2dd4bf\" stroke=\"#0f1824\" stroke-width=\"0.5\"/><path d=\"M268.6,223.3 L268.6,226.9 A4.0,2.3 0 0 0 276.6,226.9 L276.6,223.3 Z\" fill=\"#38bdf8\" stroke=\"#0f1824\" stroke-width=\"0.5\"/><ellipse cx=\"272.6\" cy=\"223.3\" rx=\"4.0\" ry=\"2.3\" fill=\"#5cc9f9\" stroke=\"#0f1824\" stroke-width=\"0.5\"/><ellipse cx=\"272.6\" cy=\"223.0\" rx=\"4.8\" ry=\"2.8\" fill=\"#38bdf8\" stroke=\"#0f1824\" stroke-width=\"0.5\"/><path d=\"M277.1,228.2 L277.1,231.8 A4.0,2.3 0 0 0 285.2,231.8 L285.2,228.2 Z\" fill=\"#863f64\" stroke=\"#0f1824\" stroke-width=\"0.5\"/><ellipse cx=\"281.2\" cy=\"228.2\" rx=\"4.0\" ry=\"2.3\" fill=\"#9c6280\" stroke=\"#0f1824\" stroke-width=\"0.5\"/><ellipse cx=\"281.2\" cy=\"227.9\" rx=\"4.8\" ry=\"2.8\" fill=\"#ab507f\" stroke=\"#0f1824\" stroke-width=\"0.5\"/><ellipse cx=\"128.7\" cy=\"206.2\" rx=\"49.6\" ry=\"28.6\" fill=\"#38bdf8\" fill-opacity=\"0.2\" stroke=\"#7dd3fc\" stroke-opacity=\"0.55\" stroke-width=\"1\" stroke-dasharray=\"4 4\"/><ellipse cx=\"128.7\" cy=\"206.1\" rx=\"30.8\" ry=\"17.8\" fill=\"#0ea5e9\" fill-opacity=\"0.16\"/><path d=\"M122.8,204.7 L122.8,206.5 A5.9,3.4 0 0 0 134.6,206.5 L134.6,204.7 Z\" fill=\"#33414f\" stroke=\"#10202c\" stroke-width=\"0.5\"/><ellipse cx=\"128.7\" cy=\"204.7\" rx=\"5.9\" ry=\"3.4\" fill=\"#58636f\" stroke=\"#10202c\" stroke-width=\"0.5\"/><line x1=\"128.7\" y1=\"205.0\" x2=\"128.7\" y2=\"190.9\" stroke=\"#7b8798\" stroke-width=\"2.0869565217391304\" stroke-linecap=\"round\"/><path d=\"M125.0,187.9 L125.0,191.5 A3.7,2.1 0 0 0 132.3,191.5 L132.3,187.9 Z\" fill=\"#2dd4bf\" stroke=\"#0f3d38\" stroke-width=\"0.5\"/><ellipse cx=\"128.7\" cy=\"187.9\" rx=\"3.7\" ry=\"2.1\" fill=\"#53dccb\" stroke=\"#0f3d38\" stroke-width=\"0.5\"/><path d=\"M128.7,188.5 Q142.2,171.7 155.7,183.6\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"155.7\" cy=\"183.6\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M128.7,188.5 Q145.9,181.9 163.2,200.6\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"163.2\" cy=\"200.6\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M128.7,188.5 Q127.1,174.3 125.6,185.4\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"125.6\" cy=\"185.4\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M128.7,188.5 Q150.0,188.6 171.4,217.4\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"171.4\" cy=\"217.4\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M128.7,188.5 Q112.0,173.2 95.4,186.6\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"95.4\" cy=\"186.6\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M128.7,188.5 Q138.6,195.2 148.5,230.6\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"148.5\" cy=\"230.6\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M128.7,188.5 Q110.9,183.7 93.1,204.1\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"93.1\" cy=\"204.1\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M128.7,188.5 Q124.0,194.6 119.4,225.8\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"119.4\" cy=\"225.8\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M128.7,188.5 Q109.4,190.7 90.0,221.5\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"90.0\" cy=\"221.5\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><ellipse cx=\"172.8\" cy=\"231.7\" rx=\"49.6\" ry=\"28.6\" fill=\"#38bdf8\" fill-opacity=\"0.2\" stroke=\"#7dd3fc\" stroke-opacity=\"0.55\" stroke-width=\"1\" stroke-dasharray=\"4 4\"/><ellipse cx=\"172.8\" cy=\"231.6\" rx=\"30.8\" ry=\"17.8\" fill=\"#0ea5e9\" fill-opacity=\"0.16\"/><path d=\"M167.0,230.2 L167.0,232.0 A5.9,3.4 0 0 0 178.7,232.0 L178.7,230.2 Z\" fill=\"#33414f\" stroke=\"#10202c\" stroke-width=\"0.5\"/><ellipse cx=\"172.8\" cy=\"230.2\" rx=\"5.9\" ry=\"3.4\" fill=\"#58636f\" stroke=\"#10202c\" stroke-width=\"0.5\"/><line x1=\"172.8\" y1=\"230.5\" x2=\"172.8\" y2=\"216.4\" stroke=\"#7b8798\" stroke-width=\"2.0869565217391304\" stroke-linecap=\"round\"/><path d=\"M169.2,213.4 L169.2,217.0 A3.7,2.1 0 0 0 176.5,217.0 L176.5,213.4 Z\" fill=\"#2dd4bf\" stroke=\"#0f3d38\" stroke-width=\"0.5\"/><ellipse cx=\"172.8\" cy=\"213.4\" rx=\"3.7\" ry=\"2.1\" fill=\"#53dccb\" stroke=\"#0f3d38\" stroke-width=\"0.5\"/><path d=\"M172.8,214.0 Q186.4,197.2 199.9,209.1\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"199.9\" cy=\"209.1\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M172.8,214.0 Q190.1,207.4 207.3,226.1\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"207.3\" cy=\"226.1\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M172.8,214.0 Q171.3,199.8 169.8,210.9\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"169.8\" cy=\"210.9\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M172.8,214.0 Q194.2,214.1 215.5,242.9\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"215.5\" cy=\"242.9\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M172.8,214.0 Q156.2,198.7 139.6,212.1\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"139.6\" cy=\"212.1\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M172.8,214.0 Q182.8,220.7 192.7,256.1\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"192.7\" cy=\"256.1\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M172.8,214.0 Q155.1,209.2 137.3,229.6\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"137.3\" cy=\"229.6\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M172.8,214.0 Q168.2,220.1 163.6,251.3\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"163.6\" cy=\"251.3\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M172.8,214.0 Q153.5,216.2 134.2,247.0\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"134.2\" cy=\"247.0\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><ellipse cx=\"133.9\" cy=\"254.2\" rx=\"49.6\" ry=\"28.6\" fill=\"#38bdf8\" fill-opacity=\"0.2\" stroke=\"#7dd3fc\" stroke-opacity=\"0.55\" stroke-width=\"1\" stroke-dasharray=\"4 4\"/><ellipse cx=\"133.9\" cy=\"254.1\" rx=\"30.8\" ry=\"17.8\" fill=\"#0ea5e9\" fill-opacity=\"0.16\"/><path d=\"M128.0,252.7 L128.0,254.5 A5.9,3.4 0 0 0 139.7,254.5 L139.7,252.7 Z\" fill=\"#33414f\" stroke=\"#10202c\" stroke-width=\"0.5\"/><ellipse cx=\"133.9\" cy=\"252.7\" rx=\"5.9\" ry=\"3.4\" fill=\"#58636f\" stroke=\"#10202c\" stroke-width=\"0.5\"/><line x1=\"133.9\" y1=\"253.0\" x2=\"133.9\" y2=\"238.9\" stroke=\"#7b8798\" stroke-width=\"2.0869565217391304\" stroke-linecap=\"round\"/><path d=\"M130.2,235.9 L130.2,239.5 A3.7,2.1 0 0 0 137.5,239.5 L137.5,235.9 Z\" fill=\"#2dd4bf\" stroke=\"#0f3d38\" stroke-width=\"0.5\"/><ellipse cx=\"133.9\" cy=\"235.9\" rx=\"3.7\" ry=\"2.1\" fill=\"#53dccb\" stroke=\"#0f3d38\" stroke-width=\"0.5\"/><path d=\"M133.9,236.5 Q147.4,219.7 160.9,231.6\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"160.9\" cy=\"231.6\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M133.9,236.5 Q151.1,229.9 168.4,248.6\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"168.4\" cy=\"248.6\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M133.9,236.5 Q132.3,222.3 130.8,233.4\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"130.8\" cy=\"233.4\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M133.9,236.5 Q155.2,236.6 176.6,265.4\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"176.6\" cy=\"265.4\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M133.9,236.5 Q117.2,221.2 100.6,234.6\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"100.6\" cy=\"234.6\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M133.9,236.5 Q143.8,243.2 153.7,278.6\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"153.7\" cy=\"278.6\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M133.9,236.5 Q116.1,231.7 98.3,252.1\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"98.3\" cy=\"252.1\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M133.9,236.5 Q129.2,242.6 124.6,273.8\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"124.6\" cy=\"273.8\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><path d=\"M133.9,236.5 Q114.6,238.7 95.2,269.5\" fill=\"none\" stroke=\"#7dd3fc\" stroke-width=\"1.2\" stroke-opacity=\".85\" stroke-linecap=\"round\"/><circle cx=\"95.2\" cy=\"269.5\" r=\"1.4\" fill=\"#e0f5ff\" fill-opacity=\".9\"/><line x1=\"127.4\" y1=\"229.8\" x2=\"127.4\" y2=\"212.8\" stroke=\"#7b8798\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><rect x=\"123.5\" y=\"205.0\" width=\"7.8\" height=\"9.1\" rx=\"2.0\" fill=\"#1e2a3a\" stroke=\"#2dd4bf\" stroke-width=\"0.9\"/><circle cx=\"127.4\" cy=\"209.5\" r=\"1.6\" fill=\"#2dd4bf\"/><path d=\"M122.2,200.4 A5.2,5.2 0 0 1 132.6,200.4\" fill=\"none\" stroke=\"#2dd4bf\" stroke-width=\"0.8\" stroke-opacity=\"0.9\" stroke-linecap=\"round\"/><path d=\"M118.9,200.4 A8.5,8.5 0 0 1 135.9,200.4\" fill=\"none\" stroke=\"#2dd4bf\" stroke-width=\"0.8\" stroke-opacity=\"0.5\" stroke-linecap=\"round\"/><ellipse cx=\"230.0\" cy=\"298.0\" rx=\"34.9\" ry=\"20.2\" fill=\"#000\" fill-opacity=\"0.22\"/><ellipse cx=\"230.0\" cy=\"291.1\" rx=\"19.1\" ry=\"11.0\" fill=\"none\" stroke=\"#e3f6ff\" stroke-width=\"4.0\"/><ellipse cx=\"230.0\" cy=\"291.1\" rx=\"19.1\" ry=\"11.0\" fill=\"none\" stroke=\"#243447\" stroke-width=\"3.0\"/><ellipse cx=\"230.0\" cy=\"291.1\" rx=\"19.1\" ry=\"11.0\" fill=\"none\" stroke=\"#0ea5e9\" stroke-width=\"2.2\"/><path d=\"M226.7,292.0 L227.7,248.5 L232.3,248.5 L233.3,292.0 Z\" fill=\"#7a5233\" stroke=\"#3b2616\" stroke-width=\".8\"/><path d=\"M229.3,292.0 L230.3,248.5 L232.3,248.5 L233.3,292.0 Z\" fill=\"#000\" fill-opacity=\".22\"/><circle cx=\"217.1\" cy=\"235.7\" r=\"13.8\" fill=\"#2d7132\"/><circle cx=\"242.9\" cy=\"234.2\" r=\"13.1\" fill=\"#2d7132\"/><circle cx=\"230.0\" cy=\"223.9\" r=\"15.2\" fill=\"#2d7132\"/><circle cx=\"226.5\" cy=\"239.9\" r=\"12.3\" fill=\"#2d7132\"/><circle cx=\"237.0\" cy=\"240.8\" r=\"11.6\" fill=\"#2d7132\"/><circle cx=\"217.1\" cy=\"232.7\" r=\"12.2\" fill=\"#3f9d45\"/><circle cx=\"242.9\" cy=\"231.2\" r=\"11.6\" fill=\"#3f9d45\"/><circle cx=\"230.0\" cy=\"220.9\" r=\"13.5\" fill=\"#3f9d45\"/><circle cx=\"226.5\" cy=\"236.9\" r=\"10.9\" fill=\"#3f9d45\"/><circle cx=\"237.0\" cy=\"237.8\" r=\"10.3\" fill=\"#3f9d45\"/><circle cx=\"216.0\" cy=\"226.6\" r=\"9.7\" fill=\"#3f9d45\"/><circle cx=\"244.0\" cy=\"225.6\" r=\"9.0\" fill=\"#3f9d45\"/><circle cx=\"214.3\" cy=\"231.1\" r=\"6.7\" fill=\"#6fb674\" fill-opacity=\".85\"/><circle cx=\"240.1\" cy=\"229.6\" r=\"6.3\" fill=\"#6fb674\" fill-opacity=\".85\"/><circle cx=\"227.2\" cy=\"219.3\" r=\"7.4\" fill=\"#6fb674\" fill-opacity=\".85\"/><circle cx=\"223.7\" cy=\"235.2\" r=\"6.0\" fill=\"#6fb674\" fill-opacity=\".85\"/><circle cx=\"250.3\" cy=\"246.5\" r=\"2.2\" fill=\"#ef4444\"/><circle cx=\"249.3\" cy=\"245.3\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"210.3\" cy=\"221.3\" r=\"2.2\" fill=\"#ef4444\"/><circle cx=\"209.3\" cy=\"220.1\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"244.9\" cy=\"240.3\" r=\"2.2\" fill=\"#ef4444\"/><circle cx=\"243.9\" cy=\"239.1\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"237.5\" cy=\"227.8\" r=\"2.2\" fill=\"#ef4444\"/><circle cx=\"236.5\" cy=\"226.6\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"234.7\" cy=\"236.5\" r=\"2.2\" fill=\"#ef4444\"/><circle cx=\"233.7\" cy=\"235.3\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"233.6\" cy=\"223.4\" r=\"2.2\" fill=\"#ef4444\"/><circle cx=\"232.6\" cy=\"222.2\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"226.9\" cy=\"230.3\" r=\"2.2\" fill=\"#ef4444\"/><circle cx=\"225.9\" cy=\"229.1\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"239.9\" cy=\"247.9\" r=\"2.2\" fill=\"#ef4444\"/><circle cx=\"238.9\" cy=\"246.7\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"250.0\" cy=\"234.7\" r=\"2.2\" fill=\"#ef4444\"/><circle cx=\"249.0\" cy=\"233.5\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><ellipse cx=\"335.2\" cy=\"339.2\" rx=\"80.8\" ry=\"46.7\" fill=\"#000\" fill-opacity=\"0.16\"/><polygon points=\"333.9,286.0 411.9,331.0 336.5,374.5 258.6,329.5\" fill=\"#d9d2c3\" fill-opacity=\"0.0\" stroke=\"#e9fbff\" stroke-opacity=\"0.6\" stroke-width=\"1\"/><polygon points=\"333.9,286.0 411.9,331.0 411.9,287.5 333.9,242.5\" fill=\"url(#ga_gh)\" stroke=\"#e9fbff\" stroke-opacity=\"0.55\" stroke-width=\"1\"/><polygon points=\"333.9,286.0 258.6,329.5 258.6,286.0 333.9,242.5\" fill=\"url(#ga_gh)\" stroke=\"#e9fbff\" stroke-opacity=\"0.55\" stroke-width=\"1\"/><polygon points=\"333.9,242.5 258.6,286.0 296.3,235.8\" fill=\"url(#ga_gh)\" stroke=\"#e9fbff\" stroke-opacity=\"0.55\" stroke-width=\"1\"/><polygon points=\"333.9,242.5 411.9,287.5 374.2,280.8 296.3,235.8\" fill=\"url(#ga_gh)\" stroke=\"#e9fbff\" stroke-opacity=\"0.55\" stroke-width=\"1\"/><polygon points=\"311.8,312.2 370.3,346.0 370.3,338.2 311.8,304.4\" fill=\"#7a5a3a\" stroke=\"#2a1a0d\" stroke-width=\"0.6\" stroke-opacity=\"0.4\" stroke-linejoin=\"round\"/><polygon points=\"383.3,338.5 370.3,346.0 370.3,338.2 383.3,330.7\" fill=\"#5a432b\" stroke=\"#2a1a0d\" stroke-width=\"0.6\" stroke-opacity=\"0.4\" stroke-linejoin=\"round\"/><polygon points=\"324.8,296.9 383.3,330.7 370.3,338.2 311.8,304.4\" fill=\"#62442d\" stroke=\"#2a1a0d\" stroke-width=\"0.6\" stroke-opacity=\"0.4\" stroke-linejoin=\"round\"/><polygon points=\"280.7,330.2 339.1,364.0 339.1,356.2 280.7,322.4\" fill=\"#7a5a3a\" stroke=\"#2a1a0d\" stroke-width=\"0.6\" stroke-opacity=\"0.4\" stroke-linejoin=\"round\"/><polygon points=\"352.1,356.5 339.1,364.0 339.1,356.2 352.1,348.7\" fill=\"#5a432b\" stroke=\"#2a1a0d\" stroke-width=\"0.6\" stroke-opacity=\"0.4\" stroke-linejoin=\"round\"/><polygon points=\"293.7,314.9 352.1,348.7 339.1,356.2 280.7,322.4\" fill=\"#62442d\" stroke=\"#2a1a0d\" stroke-width=\"0.6\" stroke-opacity=\"0.4\" stroke-linejoin=\"round\"/><ellipse cx=\"329.4\" cy=\"307.3\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><line x1=\"324.2\" y1=\"305.9\" x2=\"327.4\" y2=\"277.3\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><line x1=\"330.7\" y1=\"305.9\" x2=\"327.4\" y2=\"277.3\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><circle cx=\"324.8\" cy=\"298.1\" r=\"4.6\" fill=\"#4ea84a\"/><circle cx=\"323.5\" cy=\"296.8\" r=\"2.1\" fill=\"#9fe08c\" fill-opacity=\".8\"/><circle cx=\"330.0\" cy=\"292.9\" r=\"4.9\" fill=\"#4ea84a\"/><circle cx=\"328.7\" cy=\"291.6\" r=\"2.2\" fill=\"#9fe08c\" fill-opacity=\".8\"/><circle cx=\"325.5\" cy=\"287.0\" r=\"4.6\" fill=\"#4ea84a\"/><circle cx=\"324.2\" cy=\"285.7\" r=\"2.1\" fill=\"#9fe08c\" fill-opacity=\".8\"/><circle cx=\"328.7\" cy=\"281.2\" r=\"3.9\" fill=\"#4ea84a\"/><circle cx=\"327.4\" cy=\"279.9\" r=\"1.8\" fill=\"#9fe08c\" fill-opacity=\".8\"/><ellipse cx=\"345.0\" cy=\"316.3\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><line x1=\"339.8\" y1=\"314.9\" x2=\"343.0\" y2=\"286.3\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><line x1=\"346.3\" y1=\"314.9\" x2=\"343.0\" y2=\"286.3\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><circle cx=\"340.4\" cy=\"307.1\" r=\"4.6\" fill=\"#4ea84a\"/><circle cx=\"339.1\" cy=\"305.8\" r=\"2.1\" fill=\"#9fe08c\" fill-opacity=\".8\"/><circle cx=\"345.6\" cy=\"301.9\" r=\"4.9\" fill=\"#4ea84a\"/><circle cx=\"344.3\" cy=\"300.6\" r=\"2.2\" fill=\"#9fe08c\" fill-opacity=\".8\"/><circle cx=\"341.1\" cy=\"296.0\" r=\"4.6\" fill=\"#4ea84a\"/><circle cx=\"339.8\" cy=\"294.7\" r=\"2.1\" fill=\"#9fe08c\" fill-opacity=\".8\"/><circle cx=\"344.3\" cy=\"290.2\" r=\"3.9\" fill=\"#4ea84a\"/><circle cx=\"343.0\" cy=\"288.9\" r=\"1.8\" fill=\"#9fe08c\" fill-opacity=\".8\"/><ellipse cx=\"360.6\" cy=\"325.3\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><line x1=\"355.3\" y1=\"323.9\" x2=\"358.6\" y2=\"295.3\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><line x1=\"361.9\" y1=\"323.9\" x2=\"358.6\" y2=\"295.3\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><circle cx=\"356.0\" cy=\"316.1\" r=\"4.6\" fill=\"#4ea84a\"/><circle cx=\"354.7\" cy=\"314.8\" r=\"2.1\" fill=\"#9fe08c\" fill-opacity=\".8\"/><circle cx=\"361.2\" cy=\"310.9\" r=\"4.9\" fill=\"#4ea84a\"/><circle cx=\"359.9\" cy=\"309.6\" r=\"2.2\" fill=\"#9fe08c\" fill-opacity=\".8\"/><circle cx=\"356.6\" cy=\"305.0\" r=\"4.6\" fill=\"#4ea84a\"/><circle cx=\"355.3\" cy=\"303.7\" r=\"2.1\" fill=\"#9fe08c\" fill-opacity=\".8\"/><circle cx=\"359.9\" cy=\"299.2\" r=\"3.9\" fill=\"#4ea84a\"/><circle cx=\"358.6\" cy=\"297.9\" r=\"1.8\" fill=\"#9fe08c\" fill-opacity=\".8\"/><ellipse cx=\"373.6\" cy=\"332.8\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><line x1=\"368.3\" y1=\"331.4\" x2=\"371.6\" y2=\"302.8\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><line x1=\"374.9\" y1=\"331.4\" x2=\"371.6\" y2=\"302.8\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><circle cx=\"369.0\" cy=\"323.6\" r=\"4.6\" fill=\"#4ea84a\"/><circle cx=\"367.7\" cy=\"322.3\" r=\"2.1\" fill=\"#9fe08c\" fill-opacity=\".8\"/><circle cx=\"374.2\" cy=\"318.4\" r=\"4.9\" fill=\"#4ea84a\"/><circle cx=\"372.9\" cy=\"317.1\" r=\"2.2\" fill=\"#9fe08c\" fill-opacity=\".8\"/><circle cx=\"369.6\" cy=\"312.5\" r=\"4.6\" fill=\"#4ea84a\"/><circle cx=\"368.3\" cy=\"311.2\" r=\"2.1\" fill=\"#9fe08c\" fill-opacity=\".8\"/><circle cx=\"372.9\" cy=\"306.7\" r=\"3.9\" fill=\"#4ea84a\"/><circle cx=\"371.6\" cy=\"305.4\" r=\"1.8\" fill=\"#9fe08c\" fill-opacity=\".8\"/><ellipse cx=\"296.9\" cy=\"324.5\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><line x1=\"295.0\" y1=\"323.2\" x2=\"295.0\" y2=\"301.0\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><circle cx=\"291.0\" cy=\"316.7\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"289.7\" cy=\"315.4\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"298.9\" cy=\"314.1\" r=\"5.5\" fill=\"#3f9d45\"/><circle cx=\"297.6\" cy=\"312.8\" r=\"2.8\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"292.3\" cy=\"308.9\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"291.0\" cy=\"307.5\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"298.2\" cy=\"305.6\" r=\"4.9\" fill=\"#3f9d45\"/><circle cx=\"296.9\" cy=\"304.3\" r=\"2.4\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"295.0\" cy=\"301.7\" r=\"4.2\" fill=\"#3f9d45\"/><circle cx=\"293.6\" cy=\"300.4\" r=\"2.1\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"289.1\" cy=\"319.3\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"288.4\" cy=\"318.5\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"300.8\" cy=\"317.3\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"300.2\" cy=\"316.5\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"293.6\" cy=\"312.1\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"293.0\" cy=\"311.3\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"300.2\" cy=\"310.2\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"299.5\" cy=\"309.4\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><ellipse cx=\"312.5\" cy=\"333.5\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><line x1=\"310.5\" y1=\"332.2\" x2=\"310.5\" y2=\"310.0\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><circle cx=\"306.6\" cy=\"325.7\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"305.3\" cy=\"324.4\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"314.5\" cy=\"323.1\" r=\"5.5\" fill=\"#3f9d45\"/><circle cx=\"313.1\" cy=\"321.8\" r=\"2.8\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"307.9\" cy=\"317.9\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"306.6\" cy=\"316.5\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"313.8\" cy=\"314.6\" r=\"4.9\" fill=\"#3f9d45\"/><circle cx=\"312.5\" cy=\"313.3\" r=\"2.4\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"310.5\" cy=\"310.7\" r=\"4.2\" fill=\"#3f9d45\"/><circle cx=\"309.2\" cy=\"309.4\" r=\"2.1\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"304.7\" cy=\"328.3\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"304.0\" cy=\"327.5\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"316.4\" cy=\"326.3\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"315.8\" cy=\"325.5\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"309.2\" cy=\"321.1\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"308.6\" cy=\"320.3\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"315.8\" cy=\"319.2\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"315.1\" cy=\"318.4\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><ellipse cx=\"328.1\" cy=\"342.5\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><line x1=\"326.1\" y1=\"341.2\" x2=\"326.1\" y2=\"319.0\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><circle cx=\"322.2\" cy=\"334.7\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"320.9\" cy=\"333.4\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"330.0\" cy=\"332.1\" r=\"5.5\" fill=\"#3f9d45\"/><circle cx=\"328.7\" cy=\"330.8\" r=\"2.8\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"323.5\" cy=\"326.9\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"322.2\" cy=\"325.5\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"329.4\" cy=\"323.6\" r=\"4.9\" fill=\"#3f9d45\"/><circle cx=\"328.1\" cy=\"322.3\" r=\"2.4\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"326.1\" cy=\"319.7\" r=\"4.2\" fill=\"#3f9d45\"/><circle cx=\"324.8\" cy=\"318.4\" r=\"2.1\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"320.3\" cy=\"337.3\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"319.6\" cy=\"336.5\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"332.0\" cy=\"335.3\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"331.3\" cy=\"334.5\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"324.8\" cy=\"330.1\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"324.2\" cy=\"329.3\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"331.3\" cy=\"328.2\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"330.7\" cy=\"327.4\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><ellipse cx=\"342.4\" cy=\"350.8\" rx=\"6.5\" ry=\"2.9\" fill=\"#000\" fill-opacity=\".25\"/><line x1=\"340.4\" y1=\"349.4\" x2=\"340.4\" y2=\"327.3\" stroke=\"#a98a5a\" stroke-width=\"1.3\"/><circle cx=\"336.5\" cy=\"342.9\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"335.2\" cy=\"341.6\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"344.3\" cy=\"340.3\" r=\"5.5\" fill=\"#3f9d45\"/><circle cx=\"343.0\" cy=\"339.0\" r=\"2.8\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"337.8\" cy=\"335.1\" r=\"5.2\" fill=\"#3f9d45\"/><circle cx=\"336.5\" cy=\"333.8\" r=\"2.6\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"343.7\" cy=\"331.8\" r=\"4.9\" fill=\"#3f9d45\"/><circle cx=\"342.4\" cy=\"330.5\" r=\"2.4\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"340.4\" cy=\"327.9\" r=\"4.2\" fill=\"#3f9d45\"/><circle cx=\"339.1\" cy=\"326.6\" r=\"2.1\" fill=\"#79ba7d\" fill-opacity=\".8\"/><circle cx=\"334.5\" cy=\"345.5\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"333.9\" cy=\"344.8\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"346.3\" cy=\"343.6\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"345.6\" cy=\"342.8\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"339.1\" cy=\"338.4\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"338.5\" cy=\"337.6\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><circle cx=\"345.6\" cy=\"336.4\" r=\"2.3\" fill=\"#ef4444\"/><circle cx=\"345.0\" cy=\"335.6\" r=\"0.7\" fill=\"#fff\" fill-opacity=\".8\"/><path d=\"M327.8,300.6 L327.8,291.6\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".28\" stroke-width=\"4.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M326.1,298.0 L326.1,289.0\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"6.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M326.1,298.0 L326.1,289.0\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"4.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M326.1,298.0 L326.1,289.0\" fill=\"none\" stroke=\"#38bdf8\" stroke-opacity=\".35\" stroke-width=\"8.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M326.1,298.0 L326.1,289.0\" fill=\"none\" stroke=\"#0ea5e9\" stroke-width=\"3.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M326.1,298.0 L326.1,289.0\" fill=\"none\" stroke=\"#5fd0ff\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M325.4,297.1 L325.4,288.1\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M326.1,298.0 L326.1,289.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".85\" stroke-width=\"1.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"0 7.8\"/><path d=\"M327.8,291.6 L305.2,304.7 L370.1,342.2\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".28\" stroke-width=\"3.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M326.1,289.0 L303.5,302.1 L368.5,339.6\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"5.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M326.1,289.0 L303.5,302.1 L368.5,339.6\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"3.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M326.1,289.0 L303.5,302.1 L368.5,339.6\" fill=\"none\" stroke=\"#38bdf8\" stroke-opacity=\".35\" stroke-width=\"7.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M326.1,289.0 L303.5,302.1 L368.5,339.6\" fill=\"none\" stroke=\"#0ea5e9\" stroke-width=\"2.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M326.1,289.0 L303.5,302.1 L368.5,339.6\" fill=\"none\" stroke=\"#5fd0ff\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M325.6,288.4 L303.0,301.4 L367.9,338.9\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M305.2,304.7 L274.0,322.7 L338.9,360.2\" fill=\"none\" stroke=\"#000\" stroke-opacity=\".28\" stroke-width=\"3.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M303.5,302.1 L272.3,320.0 L337.3,357.6\" fill=\"none\" stroke=\"#e3f6ff\" stroke-opacity=\".9\" stroke-width=\"5.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M303.5,302.1 L272.3,320.0 L337.3,357.6\" fill=\"none\" stroke=\"#243447\" stroke-opacity=\".92\" stroke-width=\"3.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M303.5,302.1 L272.3,320.0 L337.3,357.6\" fill=\"none\" stroke=\"#38bdf8\" stroke-opacity=\".35\" stroke-width=\"7.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M303.5,302.1 L272.3,320.0 L337.3,357.6\" fill=\"none\" stroke=\"#0ea5e9\" stroke-width=\"2.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M303.5,302.1 L272.3,320.0 L337.3,357.6\" fill=\"none\" stroke=\"#5fd0ff\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M303.0,301.4 L271.8,319.4 L336.8,356.9\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.0\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path transform=\"translate(323.0111283664487,317.2130434782609) scale(0.45869565217391306)\" d=\"M0,-6 C3,-1 5,1.5 5,4 A5,5 0 0 1 -5,4 C-5,1.5 -3,-1 0,-6 Z\" fill=\"#7dd3fc\" fill-opacity=\"0.95\"/><path transform=\"translate(341.1976618459219,327.71304347826083) scale(0.45869565217391306)\" d=\"M0,-6 C3,-1 5,1.5 5,4 A5,5 0 0 1 -5,4 C-5,1.5 -3,-1 0,-6 Z\" fill=\"#7dd3fc\" fill-opacity=\"0.95\"/><path transform=\"translate(359.3841953253951,338.21304347826083) scale(0.45869565217391306)\" d=\"M0,-6 C3,-1 5,1.5 5,4 A5,5 0 0 1 -5,4 C-5,1.5 -3,-1 0,-6 Z\" fill=\"#7dd3fc\" fill-opacity=\"0.95\"/><path transform=\"translate(291.8342138302089,335.21304347826083) scale(0.45869565217391306)\" d=\"M0,-6 C3,-1 5,1.5 5,4 A5,5 0 0 1 -5,4 C-5,1.5 -3,-1 0,-6 Z\" fill=\"#7dd3fc\" fill-opacity=\"0.95\"/><path transform=\"translate(310.0207473096821,345.71304347826083) scale(0.45869565217391306)\" d=\"M0,-6 C3,-1 5,1.5 5,4 A5,5 0 0 1 -5,4 C-5,1.5 -3,-1 0,-6 Z\" fill=\"#7dd3fc\" fill-opacity=\"0.95\"/><path transform=\"translate(328.20728078915533,356.2130434782609) scale(0.45869565217391306)\" d=\"M0,-6 C3,-1 5,1.5 5,4 A5,5 0 0 1 -5,4 C-5,1.5 -3,-1 0,-6 Z\" fill=\"#7dd3fc\" fill-opacity=\"0.95\"/><circle cx=\"318.3\" cy=\"301.0\" r=\"9.1\" fill=\"#e9fbff\" fill-opacity=\".10\"/><circle cx=\"336.5\" cy=\"314.5\" r=\"9.1\" fill=\"#e9fbff\" fill-opacity=\".10\"/><circle cx=\"307.9\" cy=\"316.0\" r=\"9.1\" fill=\"#e9fbff\" fill-opacity=\".10\"/><circle cx=\"352.1\" cy=\"317.5\" r=\"9.1\" fill=\"#e9fbff\" fill-opacity=\".10\"/><polygon points=\"258.6,329.5 336.5,374.5 336.5,331.0 258.6,286.0\" fill=\"url(#ga_gh)\" stroke=\"none\"/><polygon points=\"411.9,331.0 336.5,374.5 336.5,331.0 411.9,287.5\" fill=\"url(#ga_gh)\" stroke=\"none\"/><polygon points=\"411.9,287.5 336.5,331.0 374.2,280.8\" fill=\"url(#ga_gh)\" stroke=\"none\"/><polygon points=\"258.6,286.0 336.5,331.0 374.2,280.8 296.3,235.8\" fill=\"url(#ga_gh)\" stroke=\"none\"/><path d=\"M258.6,329.5 L336.5,374.5 L411.9,331.0\" fill=\"none\" stroke=\"#f1fcff\" stroke-width=\"1.5\" stroke-opacity=\"0.95\" stroke-linecap=\"round\"/><path d=\"M258.6,329.5 L258.6,286.0 L336.5,331.0 L411.9,287.5\" fill=\"none\" stroke=\"#f1fcff\" stroke-width=\"1.5\" stroke-opacity=\"0.95\" stroke-linecap=\"round\"/><path d=\"M336.5,374.5 L336.5,331.0\" fill=\"none\" stroke=\"#f1fcff\" stroke-width=\"1.5\" stroke-opacity=\"0.95\" stroke-linecap=\"round\"/><path d=\"M411.9,331.0 L411.9,287.5\" fill=\"none\" stroke=\"#f1fcff\" stroke-width=\"1.5\" stroke-opacity=\"0.95\" stroke-linecap=\"round\"/><path d=\"M258.6,286.0 L296.3,235.8 L374.2,280.8 L336.5,331.0\" fill=\"none\" stroke=\"#f1fcff\" stroke-width=\"1.5\" stroke-opacity=\"0.95\" stroke-linecap=\"round\"/><path d=\"M411.9,287.5 L374.2,280.8 L336.5,331.0\" fill=\"none\" stroke=\"#f1fcff\" stroke-width=\"1.5\" stroke-opacity=\"0.95\" stroke-linecap=\"round\"/><path d=\"M258.6,286.0 L258.6,286.0\" fill=\"none\" stroke=\"#f1fcff\" stroke-width=\"1.5\" stroke-opacity=\"0.95\" stroke-linecap=\"round\"/><line x1=\"271.6\" y1=\"337.0\" x2=\"271.6\" y2=\"293.5\" stroke=\"#f1fcff\" stroke-opacity=\"0.7\" stroke-width=\"1.1\"/><line x1=\"271.6\" y1=\"293.5\" x2=\"309.2\" y2=\"243.2\" stroke=\"#f1fcff\" stroke-opacity=\"0.7\" stroke-width=\"1.1\"/><line x1=\"284.6\" y1=\"344.5\" x2=\"284.6\" y2=\"301.0\" stroke=\"#f1fcff\" stroke-opacity=\"0.7\" stroke-width=\"1.1\"/><line x1=\"284.6\" y1=\"301.0\" x2=\"322.2\" y2=\"250.8\" stroke=\"#f1fcff\" stroke-opacity=\"0.7\" stroke-width=\"1.1\"/><line x1=\"297.5\" y1=\"352.0\" x2=\"297.5\" y2=\"308.5\" stroke=\"#f1fcff\" stroke-opacity=\"0.7\" stroke-width=\"1.1\"/><line x1=\"297.5\" y1=\"308.5\" x2=\"335.2\" y2=\"258.2\" stroke=\"#f1fcff\" stroke-opacity=\"0.7\" stroke-width=\"1.1\"/><line x1=\"310.5\" y1=\"359.5\" x2=\"310.5\" y2=\"316.0\" stroke=\"#f1fcff\" stroke-opacity=\"0.7\" stroke-width=\"1.1\"/><line x1=\"310.5\" y1=\"316.0\" x2=\"348.2\" y2=\"265.8\" stroke=\"#f1fcff\" stroke-opacity=\"0.7\" stroke-width=\"1.1\"/><line x1=\"323.5\" y1=\"367.0\" x2=\"323.5\" y2=\"323.5\" stroke=\"#f1fcff\" stroke-opacity=\"0.7\" stroke-width=\"1.1\"/><line x1=\"323.5\" y1=\"323.5\" x2=\"361.2\" y2=\"273.2\" stroke=\"#f1fcff\" stroke-opacity=\"0.7\" stroke-width=\"1.1\"/><line x1=\"393.0\" y1=\"341.9\" x2=\"393.0\" y2=\"298.4\" stroke=\"#f1fcff\" stroke-opacity=\"0.7\" stroke-width=\"1.1\"/><line x1=\"374.2\" y1=\"352.8\" x2=\"374.2\" y2=\"309.2\" stroke=\"#f1fcff\" stroke-opacity=\"0.7\" stroke-width=\"1.1\"/><line x1=\"355.4\" y1=\"363.6\" x2=\"355.4\" y2=\"320.1\" stroke=\"#f1fcff\" stroke-opacity=\"0.7\" stroke-width=\"1.1\"/><line x1=\"336.5\" y1=\"352.9\" x2=\"258.6\" y2=\"307.9\" stroke=\"#f1fcff\" stroke-opacity=\"0.5\" stroke-width=\"1\"/><line x1=\"411.9\" y1=\"309.4\" x2=\"336.5\" y2=\"352.9\" stroke=\"#f1fcff\" stroke-opacity=\"0.5\" stroke-width=\"1\"/><polygon points=\"289.8,347.5 305.3,356.5 305.3,320.5 289.8,311.5\" fill=\"#bfe8f5\" fill-opacity=\"0.25\" stroke=\"#f1fcff\" stroke-width=\"1.6\" stroke-opacity=\"1\"/><polygon points=\"266.4,329.5 278.1,336.2 300.1,314.5 288.5,307.8\" fill=\"#fff\" fill-opacity=\"0.1\"/><polygon points=\"295.0,346.0 298.8,348.2 320.9,326.5 317.0,324.2\" fill=\"#fff\" fill-opacity=\"0.08\"/></g><line x1=\"419.7\" y1=\"230.5\" x2=\"419.7\" y2=\"179.9\" stroke=\"#a78bfa\" stroke-width=\"1.4\" stroke-opacity=\".8\"/><circle cx=\"419.7\" cy=\"230.5\" r=\"2.6\" fill=\"#a78bfa\"/><circle cx=\"419.7\" cy=\"173.5\" r=\"9.5\" fill=\"#a78bfa\" fill-opacity=\".22\"/><circle cx=\"419.7\" cy=\"173.5\" r=\"6.5\" fill=\"#a78bfa\"/><text x=\"419.7\" y=\"176.0\" text-anchor=\"middle\" font-size=\"7.3\" font-weight=\"800\" fill=\"#06201d\">Z1</text><line x1=\"359.9\" y1=\"319.0\" x2=\"359.9\" y2=\"282.8\" stroke=\"#2dd4bf\" stroke-width=\"1.4\" stroke-opacity=\".8\"/><circle cx=\"359.9\" cy=\"319.0\" r=\"2.6\" fill=\"#2dd4bf\"/><circle cx=\"359.9\" cy=\"276.3\" r=\"9.5\" fill=\"#2dd4bf\" fill-opacity=\".22\"/><circle cx=\"359.9\" cy=\"276.3\" r=\"6.5\" fill=\"#2dd4bf\"/><text x=\"359.9\" y=\"278.9\" text-anchor=\"middle\" font-size=\"7.3\" font-weight=\"800\" fill=\"#06201d\">Z2</text><line x1=\"133.9\" y1=\"203.5\" x2=\"133.9\" y2=\"147.7\" stroke=\"#38bdf8\" stroke-width=\"1.4\" stroke-opacity=\".8\"/><circle cx=\"133.9\" cy=\"203.5\" r=\"2.6\" fill=\"#38bdf8\"/><circle cx=\"133.9\" cy=\"141.2\" r=\"9.5\" fill=\"#38bdf8\" fill-opacity=\".22\"/><circle cx=\"133.9\" cy=\"141.2\" r=\"6.5\" fill=\"#38bdf8\"/><text x=\"133.9\" y=\"143.8\" text-anchor=\"middle\" font-size=\"7.3\" font-weight=\"800\" fill=\"#06201d\">Z3</text><line x1=\"185.1\" y1=\"177.0\" x2=\"185.1\" y2=\"121.1\" stroke=\"#f472b6\" stroke-width=\"1.4\" stroke-opacity=\".8\"/><circle cx=\"185.1\" cy=\"177.0\" r=\"2.6\" fill=\"#f472b6\"/><circle cx=\"185.1\" cy=\"114.7\" r=\"9.5\" fill=\"#f472b6\" fill-opacity=\".22\"/><circle cx=\"185.1\" cy=\"114.7\" r=\"6.5\" fill=\"#f472b6\"/><text x=\"185.1\" y=\"117.3\" text-anchor=\"middle\" font-size=\"7.3\" font-weight=\"800\" fill=\"#06201d\">Z4</text><line x1=\"336.5\" y1=\"127.0\" x2=\"336.5\" y2=\"87.5\" stroke=\"#e8eef6\" stroke-width=\"1.4\" stroke-opacity=\".8\"/><circle cx=\"336.5\" cy=\"127.0\" r=\"2.6\" fill=\"#e8eef6\"/><circle cx=\"336.5\" cy=\"81.1\" r=\"9.5\" fill=\"#e8eef6\" fill-opacity=\".22\"/><circle cx=\"336.5\" cy=\"81.1\" r=\"6.5\" fill=\"#e8eef6\"/><text x=\"336.5\" y=\"83.7\" text-anchor=\"middle\" font-size=\"7.3\" font-weight=\"800\" fill=\"#0b1220\">1</text><line x1=\"297.5\" y1=\"197.2\" x2=\"297.5\" y2=\"153.8\" stroke=\"#e8eef6\" stroke-width=\"1.4\" stroke-opacity=\".8\"/><circle cx=\"297.5\" cy=\"197.2\" r=\"2.6\" fill=\"#e8eef6\"/><circle cx=\"297.5\" cy=\"147.4\" r=\"9.5\" fill=\"#e8eef6\" fill-opacity=\".22\"/><circle cx=\"297.5\" cy=\"147.4\" r=\"6.5\" fill=\"#e8eef6\"/><text x=\"297.5\" y=\"150.0\" text-anchor=\"middle\" font-size=\"7.3\" font-weight=\"800\" fill=\"#0b1220\">2</text><line x1=\"268.2\" y1=\"220.1\" x2=\"268.2\" y2=\"176.8\" stroke=\"#e8eef6\" stroke-width=\"1.4\" stroke-opacity=\".8\"/><circle cx=\"268.2\" cy=\"220.1\" r=\"2.6\" fill=\"#e8eef6\"/><circle cx=\"268.2\" cy=\"170.3\" r=\"9.5\" fill=\"#e8eef6\" fill-opacity=\".22\"/><circle cx=\"268.2\" cy=\"170.3\" r=\"6.5\" fill=\"#e8eef6\"/><text x=\"268.2\" y=\"172.9\" text-anchor=\"middle\" font-size=\"7.3\" font-weight=\"800\" fill=\"#0b1220\">3</text><line x1=\"284.6\" y1=\"104.5\" x2=\"284.6\" y2=\"14.2\" stroke=\"#e8eef6\" stroke-width=\"1.4\" stroke-opacity=\".8\"/><circle cx=\"284.6\" cy=\"104.5\" r=\"2.6\" fill=\"#e8eef6\"/><circle cx=\"284.6\" cy=\"7.7\" r=\"9.5\" fill=\"#e8eef6\" fill-opacity=\".22\"/><circle cx=\"284.6\" cy=\"7.7\" r=\"6.5\" fill=\"#e8eef6\"/><text x=\"284.6\" y=\"10.3\" text-anchor=\"middle\" font-size=\"7.3\" font-weight=\"800\" fill=\"#0b1220\">4</text>";
const GA_TANK = "<ellipse cx=\"130.0\" cy=\"133.1\" rx=\"43.2\" ry=\"24.9\" fill=\"#000\" fill-opacity=\"0.28\"/><path d=\"M90.4,123.9 L90.4,128.7 A39.6,22.9 0 0 0 169.6,128.7 L169.6,123.9 Z\" fill=\"#3a4658\" stroke=\"#0f1824\" stroke-width=\"0.7\"/><ellipse cx=\"130.0\" cy=\"123.9\" rx=\"39.6\" ry=\"22.9\" fill=\"#5d6776\" stroke=\"#0f1824\" stroke-width=\"0.7\"/><path d=\"M94.6,43.0 L94.6,128.0 A35.4,20.4 0 0 0 165.4,128.0 L165.4,43.0 Z\" fill=\"url(#ga_glassBody)\" stroke=\"#dff4ff\" stroke-opacity=\".7\" stroke-width=\"1.4\"/><path d=\"M97.1,66.8 L97.1,128.0 A32.9,19.0 0 0 0 162.9,128.0 L162.9,66.8 Z\" fill=\"url(#ga_waterBody)\"/><path d=\"M97.1,117.8 A32.9,19.0 0 0 0 162.9,117.8\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".08\" stroke-width=\"1\"/><path d=\"M97.1,107.6 A32.9,19.0 0 0 0 162.9,107.6\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".08\" stroke-width=\"1\"/><path d=\"M97.1,97.4 A32.9,19.0 0 0 0 162.9,97.4\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".08\" stroke-width=\"1\"/><path d=\"M97.1,87.2 A32.9,19.0 0 0 0 162.9,87.2\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".08\" stroke-width=\"1\"/><path d=\"M97.1,77.0 A32.9,19.0 0 0 0 162.9,77.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".08\" stroke-width=\"1\"/><circle cx=\"116.1\" cy=\"79.9\" r=\"2.0\" fill=\"#fff\" fill-opacity=\"0.23\"/><circle cx=\"107.2\" cy=\"94.6\" r=\"2.9\" fill=\"#fff\" fill-opacity=\"0.44\"/><circle cx=\"144.0\" cy=\"85.7\" r=\"2.2\" fill=\"#fff\" fill-opacity=\"0.27\"/><circle cx=\"112.8\" cy=\"80.0\" r=\"1.6\" fill=\"#fff\" fill-opacity=\"0.48\"/><circle cx=\"147.3\" cy=\"114.5\" r=\"2.7\" fill=\"#fff\" fill-opacity=\"0.24\"/><circle cx=\"120.0\" cy=\"105.6\" r=\"2.6\" fill=\"#fff\" fill-opacity=\"0.45\"/><circle cx=\"150.0\" cy=\"79.1\" r=\"2.4\" fill=\"#fff\" fill-opacity=\"0.39\"/><circle cx=\"130.3\" cy=\"83.5\" r=\"2.1\" fill=\"#fff\" fill-opacity=\"0.21\"/><circle cx=\"152.9\" cy=\"117.4\" r=\"2.2\" fill=\"#fff\" fill-opacity=\"0.28\"/><circle cx=\"151.5\" cy=\"103.0\" r=\"2.9\" fill=\"#fff\" fill-opacity=\"0.45\"/><circle cx=\"130.4\" cy=\"95.2\" r=\"2.3\" fill=\"#fff\" fill-opacity=\"0.32\"/><circle cx=\"112.2\" cy=\"89.8\" r=\"2.7\" fill=\"#fff\" fill-opacity=\"0.19\"/><circle cx=\"106.1\" cy=\"105.6\" r=\"1.7\" fill=\"#fff\" fill-opacity=\"0.35\"/><circle cx=\"128.5\" cy=\"91.7\" r=\"3.1\" fill=\"#fff\" fill-opacity=\"0.24\"/><ellipse cx=\"130.0\" cy=\"66.8\" rx=\"32.9\" ry=\"19.0\" fill=\"#8fe0ff\" fill-opacity=\".95\" stroke=\"#e8f9ff\" stroke-width=\"1.2\"/><ellipse cx=\"130.0\" cy=\"66.8\" rx=\"20.4\" ry=\"11.8\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1\"/><ellipse cx=\"130.0\" cy=\"66.8\" rx=\"9.2\" ry=\"5.3\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".5\" stroke-width=\"1\"/><path d=\"M108.1,53.0 L108.1,122.0\" stroke=\"#fff\" stroke-opacity=\".5\" stroke-width=\"4.1\" stroke-linecap=\"round\"/><path d=\"M117.3,67.0 L117.3,88.0\" stroke=\"#fff\" stroke-opacity=\".22\" stroke-width=\"1.7\" stroke-linecap=\"round\"/><path d=\"M155.5,57.0 L155.5,108.0\" stroke=\"#fff\" stroke-opacity=\".18\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><ellipse cx=\"130.0\" cy=\"43.0\" rx=\"35.4\" ry=\"20.4\" fill=\"#bfeaff\" fill-opacity=\".10\" stroke=\"#2dd4bf\" stroke-width=\"3.2\"/><ellipse cx=\"130.0\" cy=\"43.0\" rx=\"31.4\" ry=\"18.1\" fill=\"none\" stroke=\"#e8fffb\" stroke-opacity=\".6\" stroke-width=\"1\"/><path d=\"M93.6,120.0 L93.6,128.0 A36.4,20.9 0 0 0 166.4,128.0 L166.4,120.0 A36.4,20.9 0 0 1 93.6,120.0 Z\" fill=\"#2dd4bf\" fill-opacity=\".9\" stroke=\"#0b3b36\" stroke-width=\"1\"/><line x1=\"167.4\" y1=\"106.8\" x2=\"176.4\" y2=\"106.8\" stroke=\"#cfe9f7\" stroke-opacity=\".9\" stroke-width=\"1.4\"/><line x1=\"167.4\" y1=\"85.5\" x2=\"176.4\" y2=\"85.5\" stroke=\"#cfe9f7\" stroke-opacity=\".9\" stroke-width=\"1.4\"/><line x1=\"167.4\" y1=\"64.2\" x2=\"176.4\" y2=\"64.2\" stroke=\"#cfe9f7\" stroke-opacity=\".9\" stroke-width=\"1.4\"/><line x1=\"167.4\" y1=\"45.0\" x2=\"176.4\" y2=\"45.0\" stroke=\"#cfe9f7\" stroke-opacity=\".9\" stroke-width=\"1.4\"/>";
let CSS_GA2 = "";
/* Modul 10 (Garten & Bewässerung) · Build 2 bis 5: isometrische Zeichnung des Gartens aus Bausteinen (Bauen in 3D). Reine Zeichenfunktionen, schaltet nichts. */
const GA_PLOT0 = { pts: [[0, 0], [12, 0], [12, 8.2], [0, 8.2]], x: 0, y: 0, w: 12, d: 8.2 }, GA_PMIN = [5, 5], GA_PMAX = [60, 40], GA_PPOS = 200, GA_ECKEN = [3, 24], GA_KANTE = 0.5, GA_FLAECHE = [25, 2400], GA_U = 30, GA_OX = 230, GA_OY = 100, GA_C = 0.8660254, GA_ZC = { 1: "#a78bfa", 2: "#2dd4bf", 3: "#38bdf8", 4: "#f472b6" };
/* Spiegel der Prüfung im Backend (garten_logic.py): Voreinstellung, Minimum, Maximum, blockierend, Name */
const GA_T = {
  haus: { n: "Haus", std: [3, 2.7, 2.6], mn: [1, 1, 1], mx: [8, 8, 8], b: 1 },
  hochbeet: { n: "Hochbeet", std: [3.4, 1.2, 0.7], mn: [0.5, 0.5, 0.2], mx: [6, 3, 1.2], b: 1 },
  gewaechshaus: { n: "Gewächshaus", std: [3, 2.9, 2.4], mn: [1.5, 1.5, 1.5], mx: [6, 6, 3.5], b: 1 },
  zisterne: { n: "Zisterne", std: [1.4, 1.4, 2.4], mn: [0.6, 0.6, 0.8], mx: [3, 3, 4], b: 1 },
  obstbaum: { n: "Obstbaum", std: [1.6, 1.6, 2.6], mn: [0.6, 0.6, 1], mx: [4, 4, 6], b: 1 },
  regner: { n: "Regner", std: [0.3, 0.3, 0.2], mn: [0.2, 0.2, 0.1], mx: [0.6, 0.6, 0.6], b: 0 },
  tropfbeet: { n: "Tropfbeet", std: [3, 1, 0.1], mn: [0.5, 0.3, 0.05], mx: [8, 4, 0.3], b: 0 },
  pumpe: { n: "Pumpe", std: [0.7, 0.5, 0.5], mn: [0.3, 0.3, 0.2], mx: [1.5, 1.5, 1.2], b: 1 },
  ventil: { n: "Ventil", std: [0.3, 0.3, 0.3], mn: [0.2, 0.2, 0.2], mx: [0.6, 0.6, 0.6], b: 0 },
  verteiler: { n: "Verteiler", std: [1.5, 0.55, 0.42], mn: [0.5, 0.3, 0.2], mx: [3, 1, 1], b: 1 },
  sensor: { n: "Sensor", std: [0.2, 0.2, 0.6], mn: [0.1, 0.1, 0.2], mx: [0.5, 0.5, 1.5], b: 0 },
};
const GA_MAXEL = 120;
/* Beispielgarten (Vorlage, „Zurücksetzen“ stellt ihn wieder her) */
const GA_BEISPIEL = [
  ["haus", 0.3, 0.3, 3, 2.7, 2.6, 0], ["zisterne", 4.6, 0.5, 1.4, 1.4, 2.4, 0], ["pumpe", 5, 2.5, 0.7, 0.5, 0.5, 0], ["verteiler", 4.55, 3.55, 1.5, 0.55, 0.42, 0],
  ["hochbeet", 7.1, 0.5, 3.4, 1.2, 0.7, 1], ["hochbeet", 7.1, 2.1, 3.4, 1.2, 0.7, 1], ["gewaechshaus", 8.2, 4.2, 3, 2.9, 2.4, 2],
  ["obstbaum", 5.6, 5.6, 1.6, 1.6, 2.6, 3], ["regner", 1.5, 5.4, 0.3, 0.3, 0.2, 3], ["regner", 3.2, 5.4, 0.3, 0.3, 0.2, 3], ["regner", 3.2, 6.9, 0.3, 0.3, 0.2, 3],
  ["tropfbeet", 1, 3.6, 3, 1, 0.1, 4], ["sensor", 10.1, 3.4, 0.2, 0.2, 0.6, 0],
].map((a, i) => ({ id: "b" + (i + 1), t: a[0], x: a[1], y: a[2], w: a[3], d: a[4], h: a[5], a: 0, z: a[6] }));

/* Dreht ein Baustein, ist beim Zeichnen GA_RC gesetzt: gaP dreht dann jeden Bodenpunkt um die Mitte des Bausteins */
let GA_RC = null;
const gaR = (x, y) => { if (!GA_RC) return [x, y]; const dx = x - GA_RC.cx, dy = y - GA_RC.cy; return [GA_RC.cx + dx * GA_RC.c - dy * GA_RC.s, GA_RC.cy + dx * GA_RC.s + dy * GA_RC.c]; };
const gaP = (x, y, z = 0) => { const r = gaR(x, y); return [GA_OX + (r[0] - r[1]) * GA_C * GA_U, GA_OY + (r[0] + r[1]) * 0.5 * GA_U - z * GA_U]; };
const gaPt = (pts) => pts.map((p) => { const q = gaP(...p); return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" ");
const gaPoly = (pts, fill, extra = "") => `<polygon points="${gaPt(pts)}" fill="${fill}" ${extra}/>`;
/* Fläche zeichnen, wenn sie zur Kamera zeigt (Kamera blickt aus Richtung +x, +y, +z). ref ist ein Punkt im Inneren des Körpers; fill darf eine Funktion der Flächennormale sein. */
const gaFace = (pts, fill, extra, ref) => {
  const q = pts.slice(0, 3).map((p) => { const r = gaR(p[0], p[1]); return [r[0], r[1], p[2]]; }), rr = gaR(ref[0], ref[1]);
  const u = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], v = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[0] * (q[0][0] - rr[0]) + n[1] * (q[0][1] - rr[1]) + n[2] * (q[0][2] - ref[2]) < 0) n = n.map((t) => -t);
  if (n[0] + n[1] + n[2] <= 1e-9) return "";
  return gaPoly(pts, typeof fill === "function" ? fill(n) : fill, extra);
};
/* Quader: die sichtbaren Seiten und die Deckfläche (auch wenn der Baustein gedreht ist) */
const gaBox = (x0, y0, x1, y1, z0, z1, c, st = "#0f1824", op = 1) => {
  const ex = `stroke="${st}" stroke-width=".7" stroke-opacity=".6" fill-opacity="${op}"`, ref = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], col = (n) => (n[0] > n[1] ? c.r : c.l);
  return gaFace([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], col, ex, ref) + gaFace([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], col, ex, ref) +
    gaFace([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], col, ex, ref) + gaFace([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], col, ex, ref) +
    gaPoly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c.t, ex);
};
const gaEll = (cx, cy, z, r, fill, extra = "") => { const [X, Y] = gaP(cx, cy, z); return `<ellipse cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" rx="${(1.2247 * GA_U * r).toFixed(1)}" ry="${(0.7071 * GA_U * r).toFixed(1)}" fill="${fill}" ${extra}/>`; };
const gaCyl = (cx, cy, r, z0, z1, fill, top, extra = "") => {
  const [X, Yb] = gaP(cx, cy, z0), Yt = gaP(cx, cy, z1)[1], rx = 1.2247 * GA_U * r;
  return gaEll(cx, cy, z0, r, fill, extra) + `<rect x="${(X - rx).toFixed(1)}" y="${Yt.toFixed(1)}" width="${(2 * rx).toFixed(1)}" height="${(Yb - Yt).toFixed(1)}" fill="${fill}" ${extra}/>` + gaEll(cx, cy, z1, r, top || fill, extra);
};
const gaShade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f))); return "#" + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, "0")).join(""); };
const gaCol = (t) => ({ t, l: gaShade(t, 0.82), r: gaShade(t, 0.64) });
const gaGable = (x0, y0, x1, y1, zw, zr, cw, cr, op = 1, st = "#0f1824") => {
  const ym = (y0 + y1) / 2, ex = `stroke="${st}" stroke-width=".7" stroke-opacity=".6" fill-opacity="${op}"`, ref = [(x0 + x1) / 2, ym, zw + (zr - zw) * 0.3], sl = (n) => (n[0] + n[1] > 0 ? cr.t : cr.l);
  return gaFace([[x1, y0, zw], [x1, y1, zw], [x1, ym, zr]], cw.r, ex, ref) + gaFace([[x0, y0, zw], [x0, y1, zw], [x0, ym, zr]], cw.r, ex, ref) +
    gaFace([[x0, y0, zw], [x1, y0, zw], [x1, ym, zr], [x0, ym, zr]], sl, ex, ref) + gaFace([[x0, y1, zw], [x1, y1, zw], [x1, ym, zr], [x0, ym, zr]], sl, ex, ref);
};
const gaPlants = (e, z0, n) => {
  let o = ""; const lang = e.w >= e.d, L = lang ? e.w : e.d, k = Math.max(1, Math.round(L / 0.55));
  for (let i = 0; i < k; i++) {
    const f = (i + 0.5) / k, x = lang ? e.x + f * e.w : e.x + e.w / 2, y = lang ? e.y + e.d / 2 : e.y + f * e.d, [X, Y] = gaP(x, y, z0);
    o += `<circle cx="${X.toFixed(1)}" cy="${(Y - 7).toFixed(1)}" r="8" fill="${n % 2 ? "#3f9a4a" : "#4caf50"}"/><circle cx="${(X + 2).toFixed(1)}" cy="${(Y - 10).toFixed(1)}" r="2.2" fill="#e5484d"/>`;
  }
  return o;
};
const gaZ0 = (e) => {
  const x0 = e.x, y0 = e.y, x1 = e.x + e.w, y1 = e.y + e.d, h = e.h, cx = e.x + e.w / 2, cy = e.y + e.d / 2;
  switch (e.t) {
    case "haus": {
      const hw = h * 0.7;
      return gaBox(x0, y0, x1, y1, 0, hw, { t: "#efe3cf", l: "#e8dcc6", r: "#cdbfa6" }) + gaGable(x0 - 0.15, y0 - 0.15, x1 + 0.15, y1 + 0.15, hw, h, { r: "#cdbfa6" }, { l: "#a63f2a", t: "#c9553a" });
    }
    case "hochbeet":
      return gaBox(x0, y0, x1, y1, 0, h, { t: "#4d3524", l: "#8a6240", r: "#63452a" }) + gaPlants(e, h, 0);
    case "gewaechshaus": {
      const hw = h * 0.68, g = { t: "#bfeaf5", l: "#bfeaf5", r: "#9fd5e6" };
      return gaBox(x0, y0, x1, y1, 0, 0.3, { t: "#7a5a3a", l: "#7a5a3a", r: "#5e4429" }) + gaBox(x0, y0, x1, y1, 0.3, hw, g, "#e9fbff", 0.3) + gaGable(x0, y0, x1, y1, hw, h, { r: "#9fd5e6" }, g, 0.3, "#e9fbff") + gaPlants({ ...e, x: x0 + 0.3, y: y0 + 0.3, w: e.w - 0.6, d: e.d - 0.6 }, 0.3, 1);
    }
    case "zisterne": {
      const r = Math.min(e.w, e.d) / 2, lv = 0.72, [X, Yb] = gaP(cx, cy, 0), Yt = gaP(cx, cy, h)[1], Yw = Yb - (Yb - Yt) * lv, rx = 1.2247 * GA_U * r, ry = 0.7071 * GA_U * r;
      return gaEll(cx, cy, 0, r, "#0b5f9c", 'stroke="#0f1824" stroke-width=".6"') +
        `<rect x="${(X - rx).toFixed(1)}" y="${Yt.toFixed(1)}" width="${(2 * rx).toFixed(1)}" height="${(Yb - Yt).toFixed(1)}" fill="url(#ga_glassBody)"/>` +
        `<rect x="${(X - rx).toFixed(1)}" y="${Yw.toFixed(1)}" width="${(2 * rx).toFixed(1)}" height="${(Yb - Yw).toFixed(1)}" fill="url(#ga_waterBody)" fill-opacity=".85"/>` +
        `<ellipse cx="${X.toFixed(1)}" cy="${Yw.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="#4cc3f5" fill-opacity=".9"/>` +
        `<ellipse cx="${X.toFixed(1)}" cy="${Yt.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="#dff4ff" fill-opacity=".18" stroke="#2dd4bf" stroke-width="2"/>`;
    }
    case "obstbaum": {
      const [X, Yb] = gaP(cx, cy, 0), Yk = gaP(cx, cy, h * 0.45)[1], Yc = gaP(cx, cy, h * 0.72)[1], R = Math.min(e.w, e.d) * GA_U * 0.55;
      return gaEll(cx, cy, 0, Math.min(e.w, e.d) / 2, "#000", 'fill-opacity=".22"') + `<line x1="${X.toFixed(1)}" y1="${Yb.toFixed(1)}" x2="${X.toFixed(1)}" y2="${Yk.toFixed(1)}" stroke="#6b4a2f" stroke-width="6" stroke-linecap="round"/>` +
        `<circle cx="${(X - R * 0.5).toFixed(1)}" cy="${(Yc + R * 0.1).toFixed(1)}" r="${(R * 0.8).toFixed(1)}" fill="#3a8f46"/><circle cx="${(X + R * 0.5).toFixed(1)}" cy="${(Yc + R * 0.1).toFixed(1)}" r="${(R * 0.8).toFixed(1)}" fill="#3a8f46"/><circle cx="${X.toFixed(1)}" cy="${(Yc - R * 0.35).toFixed(1)}" r="${R.toFixed(1)}" fill="#4caf50"/>` +
        [[-0.4, 0.1], [0.3, -0.3], [0.5, 0.3], [-0.1, -0.6]].map(([a, b]) => `<circle cx="${(X + a * R).toFixed(1)}" cy="${(Yc + b * R).toFixed(1)}" r="2.6" fill="#e5484d"/>`).join("");
    }
    case "regner": {
      const [X, Y] = gaP(cx, cy, 0.2);
      return gaCyl(cx, cy, Math.min(e.w, e.d) / 2, 0, h, "#8aa0b8", "#aab9cc") + [-1, 0, 1].map((k) => `<path d="M${X.toFixed(1)} ${Y.toFixed(1)} q${14 * k} -22 ${28 * k} 0" fill="none" stroke="#7dd3fc" stroke-opacity=".6" stroke-width="1.6"/>`).join("");
    }
    case "tropfbeet": {
      let o = gaBox(x0, y0, x1, y1, 0, h, { t: "#5a3d28", l: "#46301f", r: "#3a2519" });
      const lang = e.w >= e.d;
      for (let i = 1; i <= 3; i++) { const f = i / 4; o += `<polyline points="${gaPt(lang ? [[x0 + 0.1, y0 + f * e.d, h], [x1 - 0.1, y0 + f * e.d, h]] : [[x0 + f * e.w, y0 + 0.1, h], [x0 + f * e.w, y1 - 0.1, h]])}" fill="none" stroke="#7dd3fc" stroke-width="1.8" stroke-dasharray="3 3"/>`; }
      return o;
    }
    case "pumpe":
      return gaBox(x0, y0, x1, y1, 0, h, { t: "#4a6a8e", l: "#3c5a7a", r: "#2d455f" }) + gaCyl(x0 + e.w * 0.3, cy, Math.min(e.w, e.d) * 0.25, h, h + 0.12, "#2dd4bf");
    case "ventil":
      return gaCyl(cx, cy, Math.min(e.w, e.d) / 2, 0, h, "#2dd4bf", "#5eead4", 'stroke="#0f1824" stroke-width=".6"');
    case "verteiler": {
      let o = gaBox(x0, y0, x1, y1, 0, h, { t: "#3a4b63", l: "#2d3b50", r: "#232f40" });
      for (let i = 0; i < 4; i++) o += gaCyl(x0 + ((i + 0.5) / 4) * e.w, cy, Math.min(e.d * 0.2, 0.11), h, h + 0.14, GA_ZC[i + 1]);
      return o;
    }
    case "sensor": {
      const [X, Yb] = gaP(cx, cy, 0), Yt = gaP(cx, cy, h)[1];
      return `<line x1="${X.toFixed(1)}" y1="${Yb.toFixed(1)}" x2="${X.toFixed(1)}" y2="${Yt.toFixed(1)}" stroke="#9fb0c3" stroke-width="2.5"/><rect x="${(X - 4).toFixed(1)}" y="${(Yt - 6).toFixed(1)}" width="8" height="8" rx="2" fill="#0b1220" stroke="#2dd4bf" stroke-width="1.5"/>`;
    }
  }
  return "";
};
const gaZeichne = (e) => {
  const a = ((e.a || 0) * Math.PI) / 180;
  GA_RC = a ? { cx: e.x + e.w / 2, cy: e.y + e.d / 2, c: Math.cos(a), s: Math.sin(a) } : null;
  try { return gaZ0(e); } finally { GA_RC = null; }
};
/* ---- Geometrie: Grundfläche eines Bausteins, Überschneidung, Vieleck-Grundstück (Spiegel von garten_logic.py) ---- */
const gaRd = (v) => Math.round(v * 100) / 100;
const gaFm = (v) => String(gaRd(v)).replace(".", ",");
const gaFp = (e) => {
  const cx = e.x + e.w / 2, cy = e.y + e.d / 2, a = ((e.a || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [[e.x, e.y], [e.x + e.w, e.y], [e.x + e.w, e.y + e.d], [e.x, e.y + e.d]].map(([px, py]) => { const dx = px - cx, dy = py - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; });
};
const gaSat = (p, q) => {
  for (const poly of [p, q]) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ax = -(b[1] - a[1]), ay = b[0] - a[0], tol = 1e-6 * Math.hypot(ax, ay);
      let pm = Infinity, pM = -Infinity, qm = Infinity, qM = -Infinity;
      for (const v of p) { const t = ax * v[0] + ay * v[1]; pm = Math.min(pm, t); pM = Math.max(pM, t); }
      for (const v of q) { const t = ax * v[0] + ay * v[1]; qm = Math.min(qm, t); qM = Math.max(qM, t); }
      if (pM <= qm + tol || qM <= pm + tol) return false;
    }
  }
  return true;
};
const gaUeber = (a, b) => gaSat(gaFp(a), gaFp(b));
const gaCross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const gaOnSeg = (p, a, b, eps = 1e-6) => Math.abs(gaCross(a, b, p)) <= eps * Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])) && p[0] >= Math.min(a[0], b[0]) - eps && p[0] <= Math.max(a[0], b[0]) + eps && p[1] >= Math.min(a[1], b[1]) - eps && p[1] <= Math.max(a[1], b[1]) + eps;
const gaIn = (p, pts) => {
  let ins = false;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (gaOnSeg(p, a, b)) return true;
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) ins = !ins;
  }
  return ins;
};
const gaDrin = (e, pl) => !pl || !pl.pts || gaFp(e).every((p) => gaIn(p, pl.pts));
const gaKonflikt = (els, e, pl) => !gaDrin(e, pl) || !!(GA_T[e.t].b && els.some((o) => o.id !== e.id && GA_T[o.t].b && gaUeber(e, o)));
const gaBB = (pts) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: gaRd(Math.max(...xs) - x), d: gaRd(Math.max(...ys) - y) }; };
const gaPlotMk = (pts) => { const q = pts.map((p) => [gaRd(p[0]), gaRd(p[1])]); return { pts: q, ...gaBB(q) }; };
const gaRect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const gaIsRect = (pts) => pts.length === 4 && Math.abs(pts[0][1] - pts[1][1]) < 1e-6 && Math.abs(pts[1][0] - pts[2][0]) < 1e-6 && Math.abs(pts[2][1] - pts[3][1]) < 1e-6 && Math.abs(pts[3][0] - pts[0][0]) < 1e-6 && pts[0][0] < pts[1][0] && pts[0][1] < pts[2][1];
const gaFlaeche = (pts) => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const gaUmfang = (pts) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
const gaSegX = (a, b, c, d) => {
  const d1 = gaCross(c, d, a), d2 = gaCross(c, d, b), d3 = gaCross(a, b, c), d4 = gaCross(a, b, d);
  if (((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9))) return true;
  return gaOnSeg(a, c, d) || gaOnSeg(b, c, d) || gaOnSeg(c, a, b) || gaOnSeg(d, a, b);
};
/* Kantenpaare, die sich kreuzen, berühren oder auf sich zurückfalten */
const gaKreuz = (pts) => {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    for (let j = i + 1; j < n; j++) {
      const c = pts[j], d = pts[(j + 1) % n];
      if (j === i + 1 || (i === 0 && j === n - 1)) {
        const [o, e1, e2] = j === i + 1 ? [b, a, d] : [a, b, c];
        if (Math.abs(gaCross(o, e1, e2)) < 1e-9 && (e1[0] - o[0]) * (e2[0] - o[0]) + (e1[1] - o[1]) * (e2[1] - o[1]) > 0) out.push([i, j]);
        continue;
      }
      if (gaSegX(a, b, c, d)) out.push([i, j]);
    }
  }
  return out;
};
/* Prüfung der Form (wie im Backend): null, wenn in Ordnung, sonst { msg, bad: Kantennummern } */
const gaPlotFehler = (pts) => {
  const n = pts.length;
  if (n < GA_ECKEN[0] || n > GA_ECKEN[1]) return { msg: "Das Grundstück braucht " + GA_ECKEN[0] + " bis " + GA_ECKEN[1] + " Ecken.", bad: [] };
  if (pts.some((p) => Math.abs(p[0]) > GA_PPOS || Math.abs(p[1]) > GA_PPOS)) return { msg: "Das Grundstück liegt zu weit außerhalb der Karte (höchstens 200 m vom Nullpunkt).", bad: [] };
  const kurz = pts.map((p, i) => [i, Math.hypot(pts[(i + 1) % n][0] - p[0], pts[(i + 1) % n][1] - p[1])]).filter(([, l]) => l < GA_KANTE - 1e-9).map(([i]) => i);
  if (kurz.length) return { msg: "Eine Kante ist kürzer als 0,5 m.", bad: kurz };
  const kr = gaKreuz(pts);
  if (kr.length) return { msg: "Die Kanten des Grundstücks kreuzen sich.", bad: [...new Set(kr.flat())] };
  const bb = gaBB(pts), fl = gaFlaeche(pts);
  if (bb.w < GA_PMIN[0] - 1e-9 || bb.d < GA_PMIN[1] - 1e-9 || bb.w > GA_PMAX[0] + 1e-9 || bb.d > GA_PMAX[1] + 1e-9) return { msg: "Das Grundstück muss zwischen 5 × 5 m und 60 × 40 m groß sein.", bad: [] };
  if (fl < GA_FLAECHE[0] - 1e-9 || fl > GA_FLAECHE[1] + 1e-9) return { msg: "Die Fläche muss zwischen 25 und 2.400 m² liegen.", bad: [] };
  return null;
};
const gaInnenwinkel = (pts, i) => {
  const n = pts.length, a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
  let w = Math.atan2(v2[1], v2[0]) - Math.atan2(v1[1], v1[0]);
  w = ((w * 180) / Math.PI + 360) % 360;
  const sA = pts.reduce((s, p, k) => { const q = pts[(k + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  return sA > 0 ? (360 - w) % 360 : w;   // Innenwinkel unabhängig von der Umlaufrichtung
};
const gaFuss = (e, z, col, extra = "") => `<polygon points="${gaPt(gaFp(e).map(([x, y]) => [x, y, z]))}" fill="none" stroke="${col}" stroke-width="2" ${extra}/>`;
/* Ausschnitt (viewBox) um das Grundstück: pad = Rand in Metern */
const gaVB = (pl, pad) => {
  const xs = [], ys = [];
  for (const [x, y] of [[pl.x - pad, pl.y - pad], [pl.x + pl.w + pad, pl.y - pad], [pl.x + pl.w + pad, pl.y + pl.d + pad], [pl.x - pad, pl.y + pl.d + pad]]) { xs.push(gaP(x, y, 0)[0]); ys.push(gaP(x, y, 6.5)[1], gaP(x, y, -2.2)[1]); }
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return [x0, y0, x1 - x0, y1 - y0];
};
const gaVBs = (pl, pad) => gaVB(pl, pad).map((v) => v.toFixed(1)).join(" ");
const gaGroundOf = (X, Y) => { const a = (X - GA_OX) / (GA_C * GA_U), b = (Y - GA_OY) / (0.5 * GA_U); return [(a + b) / 2, (b - a) / 2]; };
/* Sichtbarer Bereich auf dem Boden (Rechteck) zu einem Ausschnitt */
const gaVis = (vb) => { const q = [[vb[0], vb[1]], [vb[0] + vb[2], vb[1]], [vb[0] + vb[2], vb[1] + vb[3]], [vb[0], vb[1] + vb[3]]].map((p) => gaGroundOf(p[0], p[1])); return { x0: Math.min(...q.map((p) => p[0])), x1: Math.max(...q.map((p) => p[0])), y0: Math.min(...q.map((p) => p[1])), y1: Math.max(...q.map((p) => p[1])) }; };
const GA_GRIFF = [["nw", 0, 0], ["n", 0.5, 0], ["ne", 1, 0], ["e", 1, 0.5], ["se", 1, 1], ["s", 0.5, 1], ["sw", 0, 1], ["w", 0, 0.5]];
const gaPill = (X, Y, t, col = "#e6edf3", sc = 1, attr = "") => {
  const w = (7.4 * t.length + 12) * sc;
  return `<g ${attr}><rect x="${(X - w / 2).toFixed(1)}" y="${(Y - 10 * sc).toFixed(1)}" width="${w.toFixed(1)}" height="${(20 * sc).toFixed(1)}" rx="${(10 * sc).toFixed(1)}" fill="#0b1220" stroke="${col}" stroke-opacity=".7" stroke-width="${sc}"/><text x="${X.toFixed(1)}" y="${(Y + 4.2 * sc).toFixed(1)}" text-anchor="middle" font-size="${(12 * sc).toFixed(1)}" font-weight="700" fill="${col}">${t}</text></g>`;
};
/* Gitterlinien im sichtbaren Bereich (nie mehr als 600 je Richtung) */
const gaGitter = (step, vis, bb) => {
  if (!step) return "";
  const x0 = Math.max(bb.x, vis.x0), x1 = Math.min(bb.x + bb.w, vis.x1), y0 = Math.max(bb.y, vis.y0), y1 = Math.min(bb.y + bb.d, vis.y1);
  if (x1 <= x0 || y1 <= y0 || (x1 - x0) / step > 600 || (y1 - y0) / step > 600) return "";
  let mi = "", ma = "";
  for (let k = Math.ceil(x0 / step - 1e-9); k * step <= x1 + 1e-9; k++) { const x = k * step, l = `<polyline points="${gaPt([[x, y0, 0], [x, y1, 0]])}"/>`; if (Math.abs(x - Math.round(x)) < 1e-6) ma += l; else mi += l; }
  for (let k = Math.ceil(y0 / step - 1e-9); k * step <= y1 + 1e-9; k++) { const y = k * step, l = `<polyline points="${gaPt([[x0, y, 0], [x1, y, 0]])}"/>`; if (Math.abs(y - Math.round(y)) < 1e-6) ma += l; else mi += l; }
  return `<g fill="none" stroke="#fff" stroke-opacity=".17" stroke-width="${(vis.sc || 1).toFixed(2)}">${mi}</g><g fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="${(vis.sc || 1).toFixed(2)}">${ma}</g>`;
};
/* Ganze Szene: Boden (Vieleck), im Bearbeiten-Modus Umgebung, Raster, Griffe; Bausteine von hinten nach vorn.
   o: { vb, grid (Meter, 0 = aus), ecken, pc (gewählte Ecke), guides [{ax, v}], dot [x,y], mess [[x,y]], messZu } */
const gaSzene = (els, sel, edit, plot, pad, o = {}) => {
  const pl = plot || GA_PLOT0, pts = pl.pts || gaRect(pl.x, pl.y, pl.x + pl.w, pl.y + pl.d), n = pts.length, S = 1.9, pm = pad || 8, vb = o.vb || gaVB(pl, pm), sc = o.vb ? vb[2] / 640 : Math.max(1, vb[2] / 640), bb = gaBB(pts);
  const sA = pts.reduce((s, p, i) => { const q = pts[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), fe = edit ? gaPlotFehler(pts) : null;
  let r = "";
  if (edit) {
    const ex = Math.floor((bb.x - pm) / 2) * 2, ey = Math.floor((bb.y - pm) / 2) * 2, fx = Math.ceil((bb.x + bb.w + pm) / 2) * 2, fy = Math.ceil((bb.y + bb.d + pm) / 2) * 2;
    r += gaPoly([[ex, ey, 0], [fx, ey, 0], [fx, fy, 0], [ex, fy, 0]], "#2b3846", 'stroke="#3a4a5c" stroke-width="1"');
    const vis = gaVis(vb); let g = "";
    if ((vis.x1 - vis.x0) / 2 < 120) { for (let x = Math.max(ex, Math.ceil(vis.x0 / 2) * 2); x <= Math.min(fx, vis.x1); x += 2) g += `<polyline points="${gaPt([[x, ey, 0], [x, fy, 0]])}"/>`; for (let y = Math.max(ey, Math.ceil(vis.y0 / 2) * 2); y <= Math.min(fy, vis.y1); y += 2) g += `<polyline points="${gaPt([[ex, y, 0], [fx, y, 0]])}"/>`; }
    r += `<g fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="${sc}">${g}</g>`;
  }
  const walls = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], nx = sA > 0 ? dy : -dy, ny = sA > 0 ? -dx : dx;
    if (nx + ny > 1e-9) walls.push([a[0] + b[0] + a[1] + b[1], a, b, nx > ny]);
  }
  walls.sort((p, q) => p[0] - q[0]);
  for (const [, a, b, xs] of walls) r += gaPoly([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], -S], [a[0], a[1], -S]], xs ? "#3a2519" : "#5e3f2a");
  const pc = fe ? "#ef4444" : edit && sel === "plot" ? "#2dd4bf" : "#2f6a30";
  r += `<polygon points="${gaPt(pts.map((p) => [p[0], p[1], 0]))}" fill="#5aa84b" stroke="${pc}" stroke-width="${edit && (sel === "plot" || fe) ? 2.5 * sc : 1}" ${edit ? 'data-pm="1" data-handle="1" style="cursor:move"' : ""}/>`;
  if (edit && o.grid !== 0) {
    const vis = gaVis(vb); vis.sc = sc;
    r += `<clipPath id="ga_pc"><polygon points="${gaPt(pts.map((p) => [p[0], p[1], 0]))}"/></clipPath><g clip-path="url(#ga_pc)" pointer-events="none">${gaGitter(o.grid === undefined ? 1 : o.grid, vis, bb)}</g>`;
  }
  if (fe) for (const i of fe.bad) r += `<polyline points="${gaPt([[pts[i][0], pts[i][1], 0.03], [pts[(i + 1) % n][0], pts[(i + 1) % n][1], 0.03]])}" fill="none" stroke="#ef4444" stroke-width="${4 * sc}" stroke-linecap="round" pointer-events="none"/>`;
  if (o.plan && !o.plan.ue) r += gaPlanSvg(o.plan);
  if (o.ps && o.ps.length) r += gaMassPunkte(o.ps, sc);
  const pipes = o.pipes || [], kxs = gaKreuzungen(pipes, els), pg = (lage) => pipes.filter((q) => (q.lage === "oben") === (lage === "oben")).map((q) => gaPipeSvg(q, els, o.psel === q.id, sc, edit, o.st && o.st[q.id], kxs.filter((k) => k.ueber === q.id))).join("");
  r += `<g class="gaug">${pg("unten")}</g>`;
  const sorted = els.slice().sort((a, b) => (a.x + a.w / 2 + a.y + a.d / 2 + (a.h < 0.3 ? -9 : 0)) - (b.x + b.w / 2 + b.y + b.d / 2 + (b.h < 0.3 ? -9 : 0)));
  r += '<g class="gaog">';
  for (const e of sorted) {
    const bad = edit && gaKonflikt(els, e, pl), on = edit && e.id === sel;
    r += `<g data-gid="${e.id}" ${edit ? 'data-handle="1" style="cursor:grab"' : ""}>`;
    if (e.z) r += gaFuss(e, 0.02, GA_ZC[e.z], 'stroke-dasharray="5 4" stroke-opacity=".9"');
    r += gaZeichne(e);
    if (on || bad) r += gaFuss(e, 0.03, bad ? "#ef4444" : "#fff", on ? 'stroke-dasharray="6 3"' : "") + gaFuss(e, e.h, bad ? "#ef4444" : "#2dd4bf");
    if (e.t === "haus") r += gaFenster(e, false);
    r += "</g>";
  }
  r += pg("oben");
  if (o.plan && o.plan.ue) r += gaPlanSvg(o.plan);
  if (edit) for (const k of kxs) if (!k.ueber) { const [X, Y] = gaP(k.x, k.y, 0.35); r += `<g pointer-events="none"><circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(8 * sc).toFixed(1)}" fill="#0b1220" fill-opacity=".85" stroke="#fb923c" stroke-width="${(2 * sc).toFixed(1)}"/><text x="${X.toFixed(1)}" y="${(Y + 4 * sc).toFixed(1)}" font-size="${(11 * sc).toFixed(1)}" font-weight="800" text-anchor="middle" fill="#fb923c">!</text></g>`; }
  r += "</g>";
  if (o.dunkel > 0) {
    const v = o.vb || [-300, -300, 2000, 2000];
    r += `<rect x="${(v[0] - 20).toFixed(1)}" y="${(v[1] - 20).toFixed(1)}" width="${(v[2] + 40).toFixed(1)}" height="${(v[3] + 40).toFixed(1)}" fill="#060c2a" fill-opacity="${o.dunkel}" style="mix-blend-mode:multiply" pointer-events="none"/><g class="gaug" pointer-events="none">${pg("unten")}</g>` + els.filter((e) => e.t === "haus").map((e) => gaFenster(e, true)).join("");
  }
  if (edit && o.psel) {
    const q = pipes.find((x) => x.id === o.psel);
    if (q) {
      const pts = gaPipePts(q, els), z = q.lage === "oben" ? GA_ZO : GA_ZU;
      for (let i = 0; i + 1 < pts.length && pts.length < GA_MAXPT; i++) { const [X, Y] = gaP((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2, z); r += `<g data-pi="${q.id}|${i}" data-handle="1" style="cursor:copy"><circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(5 * sc).toFixed(1)}" fill="#0b1220" stroke="#2dd4bf" stroke-width="${(1.6 * sc).toFixed(1)}"/><path d="M${(X - 2.4 * sc).toFixed(1)} ${Y.toFixed(1)}h${(4.8 * sc).toFixed(1)}M${X.toFixed(1)} ${(Y - 2.4 * sc).toFixed(1)}v${(4.8 * sc).toFixed(1)}" stroke="#2dd4bf" stroke-width="${(1.6 * sc).toFixed(1)}"/></g>`; }
      for (let i = 1; i + 1 < pts.length; i++) { const [X, Y] = gaP(pts[i][0], pts[i][1], z), on = o.pq === i; r += `<circle data-pq="${q.id}|${i}" data-handle="1" cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${((on ? 8 : 6.5) * sc).toFixed(1)}" fill="${on ? "#2dd4bf" : "#fff"}" stroke="${on ? "#fff" : "#2dd4bf"}" stroke-width="${(2.2 * sc).toFixed(1)}" style="cursor:pointer"/>`; }
    }
  }
  if (edit && o.tool === "l") {
    const pd = o.pd;
    for (const e of els) for (const po of gaPorts(e)) {
      const own = pd && pd.a && pd.a.el === po.el && pd.a.p === po.id, used = gaPortUsed(pipes, po.el, po.id);
      r += gaRing(po, own ? "start" : used ? "belegt" : pd && !po.arts.includes(pd.art) ? "no" : "frei", sc);
    }
    if (pd) {
      const pts = pd.pts.concat(pd.cur ? [pd.cur] : []), z = pd.lage === "oben" ? GA_ZO : GA_ZU;
      if (pts.length > 1) r += `<polyline points="${gaPt(pts.map((q) => [q[0], q[1], z]))}" fill="none" stroke="#fbbf24" stroke-width="${(3 * sc).toFixed(1)}" stroke-dasharray="${(7 * sc).toFixed(1)} ${(4 * sc).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`;
      for (const q of pd.pts.slice(1)) { const [X, Y] = gaP(q[0], q[1], z); r += `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(4.5 * sc).toFixed(1)}" fill="#fbbf24" pointer-events="none"/>`; }
      if (pd.cur && pts.length > 1) { const a = pts[pts.length - 2], b = pts[pts.length - 1], [X, Y] = gaP((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + 0.1); r += gaPill(X, Y - 14 * sc, gaFm(Math.hypot(b[0] - a[0], b[1] - a[1])) + " m", "#fbbf24", sc, 'pointer-events="none"'); }
    }
  }
  if (edit && sel === "plot") {
    if (gaIsRect(pts) && !o.ecken) {
      for (const [k, fx, fy] of GA_GRIFF) {
        const [X, Y] = gaP(bb.x + fx * bb.w, bb.y + fy * bb.d, 0.03), rr = (k.length === 2 ? 7 : 6) * sc;
        r += `<rect data-ph="${k}" data-handle="1" x="${(X - rr).toFixed(1)}" y="${(Y - rr).toFixed(1)}" width="${(2 * rr).toFixed(1)}" height="${(2 * rr).toFixed(1)}" rx="${(3 * sc).toFixed(1)}" fill="#fff" stroke="#2dd4bf" stroke-width="${2.2 * sc}" style="cursor:pointer"/>`;
      }
    } else {
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = sA > 0 ? (b[1] - a[1]) / (len || 1) : -(b[1] - a[1]) / (len || 1), ny = sA > 0 ? -(b[0] - a[0]) / (len || 1) : (b[0] - a[0]) / (len || 1);
        const [LX, LY] = gaP(mx + nx * 1.1, my + ny * 1.1, 0.05);
        r += gaPill(LX, LY, gaFm(len) + " m", fe && fe.bad.includes(i) ? "#f87171" : "#e6edf3", sc, `data-pl="${i}" data-handle="1" style="cursor:text"`);
        if (n < GA_ECKEN[1]) { const [X, Y] = gaP(mx, my, 0.05); r += `<g data-pe="${i}" data-handle="1" style="cursor:copy"><circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(5.5 * sc).toFixed(1)}" fill="#0b1220" stroke="#2dd4bf" stroke-width="${1.6 * sc}"/><path d="M${(X - 2.6 * sc).toFixed(1)} ${Y.toFixed(1)}h${(5.2 * sc).toFixed(1)}M${X.toFixed(1)} ${(Y - 2.6 * sc).toFixed(1)}v${(5.2 * sc).toFixed(1)}" stroke="#2dd4bf" stroke-width="${1.5 * sc}"/></g>`; }
      }
      for (let i = 0; i < n; i++) {
        const [X, Y] = gaP(pts[i][0], pts[i][1], 0.05), on = o.pc === i;
        r += `<circle data-pc="${i}" data-handle="1" cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${((on ? 8.5 : 7) * sc).toFixed(1)}" fill="${on ? "#2dd4bf" : "#fff"}" stroke="${on ? "#fff" : "#2dd4bf"}" stroke-width="${2.2 * sc}" style="cursor:pointer"/>`;
      }
    }
  }
  for (const g of o.guides || []) {
    const a = g.ax === "x" ? [[g.v, bb.y - 1.5, 0.04], [g.v, bb.y + bb.d + 1.5, 0.04]] : [[bb.x - 1.5, g.v, 0.04], [bb.x + bb.w + 1.5, g.v, 0.04]];
    r += `<polyline points="${gaPt(a)}" fill="none" stroke="#fbbf24" stroke-width="${1.6 * sc}" stroke-dasharray="${6 * sc} ${4 * sc}" pointer-events="none"/>`;
  }
  if (o.dot) { const [X, Y] = gaP(o.dot[0], o.dot[1], 0.06); r += `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(6 * sc).toFixed(1)}" fill="#fbbf24" fill-opacity=".3" stroke="#fbbf24" stroke-width="${2 * sc}" pointer-events="none"/>`; }
  const ms = o.mess || [];
  if (ms.length) {
    const L = o.messZu && ms.length > 2 ? [...ms, ms[0]] : ms;
    r += `<polyline points="${gaPt(L.map((p) => [p[0], p[1], 0.06]))}" fill="${o.messZu && ms.length > 2 ? "#38bdf8" : "none"}" fill-opacity=".18" stroke="#38bdf8" stroke-width="${2.6 * sc}" stroke-linejoin="round" pointer-events="none"/>`;
    for (let i = 1; i < L.length; i++) { const [X, Y] = gaP((L[i - 1][0] + L[i][0]) / 2, (L[i - 1][1] + L[i][1]) / 2, 0.1); r += gaPill(X, Y - 14 * sc, gaFm(Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])) + " m", "#38bdf8", sc, 'pointer-events="none"'); }
    for (const p of ms) { const [X, Y] = gaP(p[0], p[1], 0.07); r += `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(5 * sc).toFixed(1)}" fill="#38bdf8" fill-opacity=".3" stroke="#38bdf8" stroke-width="${2 * sc}" pointer-events="none"/>`; }
  }
  return r;
};
const gaFrei = (els, t, pl) => {
  const s = GA_T[t], [w, d] = s.std, p = pl || GA_PLOT0;
  for (let y = p.y; y + d <= p.y + p.d + 1e-6; y += 0.5) for (let x = p.x; x + w <= p.x + p.w + 1e-6; x += 0.5) { const c = { x, y, w, d, t, id: "", a: 0 }; if (!gaKonflikt(els, c, p)) return [gaRd(x), gaRd(y)]; }
  return [p.x, p.y];
};
/* ---- Leitungen (Build 6): Anschlüsse, Glas-Optik, Zeichnung. Die Leitungen schalten nichts. ---- */
const GA_ARTEN = { regen: ["Regenwasser", "#38bdf8"], druck: ["Druck", "#2dd4bf"], tropf: ["Tropf", "#a78bfa"], ueberlauf: ["Überlauf", "#fb923c"] };
const GA_DN = [16, 20, 25, 32], GA_MAXPIPE = 200, GA_MAXPT = 40, GA_MINLEN = 0.3, GA_ZU = -0.22, GA_ZO = 0.3, GA_RUND = { zisterne: 1, ventil: 1, regner: 1 };
/* Spiegel von ANSCHLUESSE in garten_logic.py: [Kennung, Name, Kante (E = x+w, S = y+d, N = y, W = x), Anteil entlang der Kante, erlaubte Arten (erste = Voreinstellung)] */
const GA_PORTS = {
  haus: [["regenrohr", "Regenrohr", "E", 0.7, ["regen"]]],
  zisterne: [["zulauf", "Zulauf", "W", 0.5, ["regen"]], ["entnahme", "Entnahme", "E", 0.5, ["druck", "regen"]], ["ueberlauf", "Überlauf", "S", 0.5, ["ueberlauf"]]],
  pumpe: [["saug", "Saugseite", "W", 0.5, ["regen", "druck"]], ["druck", "Druckseite", "E", 0.5, ["druck"]]],
  ventil: [["ein", "Eingang", "W", 0.5, ["druck", "tropf"]], ["aus", "Ausgang", "E", 0.5, ["druck", "tropf"]]],
  verteiler: [["ein", "Eingang", "W", 0.5, ["druck", "tropf"]], ["aus1", "Ausgang 1", "S", 0.125, ["tropf"]], ["aus2", "Ausgang 2", "S", 0.375, ["tropf"]], ["aus3", "Ausgang 3", "S", 0.625, ["tropf"]], ["aus4", "Ausgang 4", "S", 0.875, ["tropf"]]],
  regner: [["ein", "Eingang", "S", 0.5, ["tropf"]]],
  tropfbeet: [["ein", "Eingang", "W", 0.5, ["tropf"]], ["ende", "Ende", "E", 0.5, ["tropf"]]],
};
/* Anschlüsse eines Bausteins in Weltkoordinaten (mit Drehung); dx, dy zeigt vom Baustein weg */
const gaPorts = (e) => (GA_PORTS[e.t] || []).map(([id, name, kante, f, arts]) => {
  const cx = e.x + e.w / 2, cy = e.y + e.d / 2, r = Math.min(e.w, e.d) / 2, dx = kante === "E" ? 1 : kante === "W" ? -1 : 0, dy = kante === "S" ? 1 : kante === "N" ? -1 : 0;
  let lx, ly;
  if (GA_RUND[e.t]) { lx = cx + dx * r; ly = cy + dy * r; } else if (dx) { lx = dx > 0 ? e.x + e.w : e.x; ly = e.y + e.d * f; } else { lx = e.x + e.w * f; ly = dy > 0 ? e.y + e.d : e.y; }
  const a = ((e.a || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), px = lx - cx, py = ly - cy;
  return { id, name, arts, el: e.id, x: gaRd(cx + px * c - py * s), y: gaRd(cy + px * s + py * c), dx: dx * c - dy * s, dy: dx * s + dy * c };
});
const gaPortOf = (els, el, pid) => { const e = els.find((o) => o.id === el); return e ? gaPorts(e).find((p) => p.id === pid) || null : null; };
const gaPortUsed = (pipes, el, pid, skip) => pipes.some((q) => q.id !== skip && [q.a, q.b].some((x) => x && x.el === el && x.p === pid));
/* Linienzug einer Leitung: die Enden folgen immer ihren Anschlüssen */
const gaPipePts = (p, els) => {
  const pts = p.pts.map((q) => [q[0], q[1]]), pa = p.a && gaPortOf(els, p.a.el, p.a.p), pb = p.b && gaPortOf(els, p.b.el, p.b.p);
  if (pa) pts[0] = [pa.x, pa.y]; if (pb) pts[pts.length - 1] = [pb.x, pb.y];
  return pts;
};
const gaPipeLen = (pts) => pts.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0);
/* Prüfung einer Leitung: Liste der Hinweise (leer = in Ordnung). Offene Enden sind erlaubt, werden aber orange gezeigt. */
const gaPipeFehler = (p, els) => {
  const f = [];
  if (!p.a || !gaPortOf(els, p.a.el, p.a.p)) f.push("Anfang offen");
  if (!p.b || !gaPortOf(els, p.b.el, p.b.p)) f.push("Ende offen");
  if (gaPipeLen(gaPipePts(p, els)) < GA_MINLEN - 1e-9) f.push("zu kurz");
  return f;
};
/* Stückliste: Anzahl und Länge je Art */
const gaStueck = (pipes, els) => {
  const o = {};
  for (const p of pipes) { const k = (o[p.art] = o[p.art] || { n: 0, l: 0, off: 0 }); k.n++; k.l += gaPipeLen(gaPipePts(p, els)); if (gaPipeFehler(p, els).length) k.off++; }
  return o;
};
/* Glasleitung: Glasmantel mit Glanzlicht, Wasserfüllung in der Farbe der Art. pts: [[x, y, z], …] */
const gaGlas = (pts3, art, dn, under, o = {}) => {
  const zs = o.st || "";
  const k = GA_U / 46, w = ({ 16: 0.72, 20: 0.86, 25: 1, 32: 1.2 }[dn] || 1) * 7.2, P = pts3.map((q) => gaP(q[0], q[1], q[2])), col = (GA_ARTEN[art] || GA_ARTEN.druck)[1];
  const dd = (Q) => "M" + Q.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" L");
  const L = (Q, c, op, sw, ex = "") => `<path d="${dd(Q)}" fill="none" stroke="${c}" stroke-opacity="${op}" stroke-width="${sw.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" ${ex}/>`;
  let r = "";
  if (under) r += L(P, "#000", 0.3, w + 9 * k) + L(P, "#c9a46b", 0.22, w + 5 * k, `stroke-dasharray="${(3 * k).toFixed(1)} ${(5 * k).toFixed(1)}"`);
  else r += L(P.map((q) => [q[0] + 2.5 * k, q[1] + 4 * k]), "#000", 0.28, w + k);
  if (o.sel) r += L(P, "#2dd4bf", 0.55, w + 9 * k);
  const fc = zs === "leak" ? "#fb923c" : zs === "frost" ? "#e8f6ff" : col;
  if (zs === "leak") r += L(P, "#fb923c", 0.38, w + 8 * k);
  r += L(P, zs === "frost" ? "#ffffff" : "#e3f6ff", 0.9, w + 3.2 * k) + L(P, "#243447", 0.92, w + 1.4 * k) + L(P.map((q) => [q[0], q[1] + w * (zs === "idle" ? 0.3 : 0.22)]), fc, zs === "idle" ? 0.4 : zs === "frost" ? 0.95 : 0.8, w * (zs === "idle" ? 0.34 : 0.62));
  r += L(P.map((q) => [q[0] - w * 0.18, q[1] - w * 0.22]), "#fff", 0.6, Math.max(1, w * 0.13));
  if (zs === "flow") { const per = 8.6 * k; r += `<path d="${dd(P)}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="${Math.max(1.4, w * 0.2).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${(0.1).toFixed(1)} ${per.toFixed(1)}"><animate attributeName="stroke-dashoffset" from="0" to="${o.rev ? "" : "-"}${per.toFixed(1)}" dur="1.1s" repeatCount="indefinite"/></path>`; }
  if (zs === "frost") r += L(P, "#fff", 0.9, Math.max(1, w * 0.12), `stroke-dasharray="${(1.5 * k).toFixed(1)} ${(3 * k).toFixed(1)}"`);
  return r;
};
/* Eine Leitung als Ganzes (Enden steigen am Anschluss aus der Erde bzw. aus der Wand) */
const gaPipeSvg = (p, els, sel, sc, edit, fl, kx) => {
  const pts = gaPipePts(p, els), z = p.lage === "oben" ? GA_ZO : GA_ZU, p3 = [];
  const a = p.a && gaPortOf(els, p.a.el, p.a.p), b = p.b && gaPortOf(els, p.b.el, p.b.p);
  if (a) p3.push([pts[0][0], pts[0][1], 0.02]);
  for (const q of pts) p3.push([q[0], q[1], z]);
  if (b) p3.push([pts[pts.length - 1][0], pts[pts.length - 1][1], 0.02]);
  const pb = kx && kx.length ? gaBruecke(p3, kx, p.lage === "oben") : p3;
  let r = `<g data-pg="${p.id}">` + gaGlas(pb, p.art, p.dn, p.lage !== "oben", { sel, st: fl && fl.s, rev: fl && fl.rev });
  if (fl && (fl.s === "leak" || fl.s === "frost")) {
    let tot = gaPipeLen(pts), h = tot / 2, mx = pts[0][0], my = pts[0][1];
    for (let i = 1; i < pts.length; i++) { const sl = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (h <= sl) { const t = sl ? h / sl : 0; mx = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t; my = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t; break; } h -= sl; }
    if (fl.s === "leak") { const [X, Y] = gaP(mx, my, 0.02); r += gaEll(mx, my, 0.03, 0.55, "#38bdf8", 'fill-opacity=".6" stroke="#7dd3fc" stroke-opacity=".9" stroke-width="1"') + `<circle cx="${X.toFixed(1)}" cy="${(Y - 8 * sc).toFixed(1)}" r="${(2.4 * sc).toFixed(1)}" fill="#e0f5ff"/><circle cx="${(X + 4 * sc).toFixed(1)}" cy="${(Y - 15 * sc).toFixed(1)}" r="${(1.8 * sc).toFixed(1)}" fill="#e0f5ff"/>`; }
    else { const [X, Y] = gaP(mx, my, p.lage === "oben" ? GA_ZO + 0.3 : 0.3); r += `<text x="${X.toFixed(1)}" y="${Y.toFixed(1)}" font-size="${(15 * sc).toFixed(1)}" text-anchor="middle" fill="#bfe6fb" pointer-events="none">❄</text>`; }
  }
  if (edit) r += `<polyline points="${gaPt(pb)}" fill="none" stroke="transparent" stroke-width="${(14 * sc).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" data-pipe="${p.id}" data-handle="1" style="cursor:pointer"/>`;
  for (const [i, q] of [[0, a], [pts.length - 1, b]]) if (!q) { const [X, Y] = gaP(pts[i][0], pts[i][1], z); r += `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(5 * sc).toFixed(1)}" fill="#0b1220" stroke="#fb923c" stroke-width="${(2.2 * sc).toFixed(1)}" pointer-events="none"/>`; }
  return r + "</g>";
};
/* Anschluss-Ring: Zustand frei, belegt, passt nicht, Start; Anschlüsse auf der abgewandten Seite sind gestrichelt */
const gaRing = (po, st, sc) => {
  const col = { frei: "#2dd4bf", belegt: "#64748b", no: "#475569", start: "#fbbf24" }[st] || "#2dd4bf", hid = po.dx + po.dy <= 0.01, [X, Y] = gaP(po.x, po.y, 0.04);
  return `<g data-port="${po.el}|${po.id}" data-handle="1" style="cursor:${st === "frei" || st === "start" ? "pointer" : "not-allowed"}"><circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(11 * sc).toFixed(1)}" fill="transparent"/>` +
    gaEll(po.x, po.y, 0.04, 0.2, "#0b1220", `fill-opacity=".85" stroke="${col}" stroke-width="${(2 * sc).toFixed(1)}" ${hid ? `stroke-dasharray="${(3 * sc).toFixed(1)} ${(2 * sc).toFixed(1)}"` : ""}`) +
    `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${((st === "belegt" ? 3.4 : 2.4) * sc).toFixed(1)}" fill="${col}"/></g>`;
};

/* Fenster des Hauses auf den sichtbaren Wänden; nachts leuchten sie */
const gaFenster = (e, lit) => {
  const cx = e.x + e.w / 2, cy = e.y + e.d / 2, a = ((e.a || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const R = (x, y) => { const px = x - cx, py = y - cy; return [cx + px * c - py * s, cy + px * s + py * c]; };
  let r = "";
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    if (dx * c - dy * s + dx * s + dy * c <= 0.05) continue;
    const L = dx ? e.d : e.w, n = L > 2.4 ? 2 : 1, ww = Math.min(0.7, L * 0.18), z0 = 0.8 * Math.min(1, e.h / 2.4), z1 = z0 + Math.min(0.7, e.h * 0.26), fx = dx ? (dx > 0 ? e.x + e.w : e.x) : 0, fy = dy ? (dy > 0 ? e.y + e.d : e.y) : 0;
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0.5 : 0.3 + i * 0.4, t0 = f * L - ww / 2, t1 = f * L + ww / 2;
      const A = dx ? R(fx, e.y + t0) : R(e.x + t0, fy), B = dx ? R(fx, e.y + t1) : R(e.x + t1, fy);
      r += `<polygon points="${gaPt([[A[0], A[1], z0], [B[0], B[1], z0], [B[0], B[1], z1], [A[0], A[1], z1]])}" fill="${lit ? "#fde68a" : "#9db0c4"}" fill-opacity="${lit ? 1 : 0.5}" stroke="#3a2f1a" stroke-opacity=".7" stroke-width=".6" pointer-events="none"/>`;
    }
  }
  return r;
};
/* Wasserfluss durch das Leitungsnetz (nur Zeichnung). sim: pumpe, ventil (offen), regen, fuell (%), temp (°C), leak (Leitungs-Id oder null) */
const GA_SIM0 = { pumpe: true, ventil: true, regen: false, fuell: 72, temp: 12, leak: null };
const gaFluss = (els, pipes, sim) => {
  const st = {}, warn = [], byEl = (id) => els.find((x) => x.id === id), frost = (p) => sim.temp <= (p.lage === "oben" ? 2 : -10);
  for (const p of pipes) st[p.id] = { s: "idle", rev: false };
  const seen = new Set(), queue = [], pipeAt = (el, pt) => pipes.find((p) => [p.a, p.b].some((x) => x && x.el === el && x.p === pt));
  const feed = (el, pt) => { const k = el + "|" + pt; if (!seen.has(k)) { seen.add(k); queue.push([el, pt]); } };
  const outs = (e, pt) => e.t === "pumpe" ? (pt === "saug" && sim.pumpe && sim.fuell >= 15 ? ["druck"] : []) : e.t === "ventil" ? (sim.ventil ? [pt === "ein" ? "aus" : "ein"] : []) : e.t === "verteiler" ? (pt === "ein" ? ["aus1", "aus2", "aus3", "aus4"] : []) : e.t === "tropfbeet" ? (pt === "ein" ? ["ende"] : []) : [];
  for (const e of els) { if (e.t === "zisterne" && sim.fuell > 0) { feed(e.id, "entnahme"); if (sim.fuell >= 95) feed(e.id, "ueberlauf"); } if (e.t === "haus" && sim.regen) feed(e.id, "regenrohr"); }
  while (queue.length) {
    const [el, pt] = queue.shift(), p = pipeAt(el, pt); if (!p || frost(p) || st[p.id].s === "flow") continue;
    const at = p.a && p.a.el === el && p.a.p === pt; st[p.id] = { s: "flow", rev: !at };
    const far = at ? p.b : p.a, e2 = far && byEl(far.el); if (!e2) continue;
    seen.add(far.el + "|" + far.p);
    for (const o of outs(e2, far.p)) feed(far.el, o);
  }
  const nm = (x) => { const e = x && byEl(x.el); return e ? GA_T[e.t].n : "offen"; };
  pipes.forEach((p, i) => {
    const w = "Leitung " + (i + 1) + " (" + nm(p.a) + " → " + nm(p.b) + ")";
    if (sim.leak === p.id) { st[p.id] = { s: "leak", rev: st[p.id].rev }; warn.push({ k: "leck", id: p.id, t: "Leck markiert: " + w }); }
    if (frost(p)) { st[p.id] = { s: "frost", rev: false }; warn.push({ k: "frost", id: p.id, t: "Frostgefahr: " + w + (p.lage === "oben" ? ", oberirdisch" : ", unterirdisch") }); }
  });
  return { st, warn };
};
/* Wie dunkel die Szene ist (0 bis 0,55): von Hand oder nach dem Sonnenstand aus Home Assistant, sonst nach der Uhr */
const gaDunkel = (modus, sun, now) => {
  if (modus === "tag") return 0; if (modus === "abend") return 0.28; if (modus === "nacht") return 0.55;
  if (sun && sun.attributes && isFinite(+sun.attributes.elevation)) { const h = +sun.attributes.elevation; return h >= 4 ? 0 : h >= -4 ? 0.28 : 0.55; }
  const h = now.getHours() + now.getMinutes() / 60; return h >= 7.5 && h < 18 ? 0 : (h >= 6 && h < 7.5) || (h >= 18 && h < 20.5) ? 0.28 : 0.55;
};

/* Build 8: Kreuzungen von Leitungen und Planbild */
const GA_KREUZ = [["auto", "Automatisch"], ["bruecke", "Brücke"], ["tief", "Tiefer"], ["aus", "Aus"]];
const GA_PLAN_MAX = 400000;
const gaSchnitt = (a, b, c, d) => {
  const rx = b[0] - a[0], ry = b[1] - a[1], qx = d[0] - c[0], qy = d[1] - c[1], det = rx * qy - ry * qx;
  if (Math.abs(det) < 1e-9) return null;
  const t = ((c[0] - a[0]) * qy - (c[1] - a[1]) * qx) / det, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / det;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return [a[0] + t * rx, a[1] + t * ry];
};
/* Alle Kreuzungen von Leitungen gleicher Lage (wie in garten_logic.py): ueber = Leitung, die drüber oder drunter geht, null = ungelöst */
const gaKreuzungen = (pipes, els) => {
  const out = [], P = pipes.map((q) => gaPipePts(q, els));
  for (let i = 0; i < pipes.length; i++) for (let j = i + 1; j < pipes.length; j++) {
    const p = pipes[i], q = pipes[j];
    if ((p.lage === "oben") !== (q.lage === "oben")) continue;
    const A = P[i], B = P[j], ends = [A[0], A[A.length - 1], B[0], B[B.length - 1]];
    for (let s = 0; s < A.length - 1; s++) for (let t = 0; t < B.length - 1; t++) {
      const x = gaSchnitt(A[s], A[s + 1], B[t], B[t + 1]);
      if (!x || ends.some((e) => Math.hypot(e[0] - x[0], e[1] - x[1]) < 0.05)) continue;
      let wer = null, mod = p.lage === "oben" ? "bruecke" : "tief";
      for (const z of [q, p]) { const kr = z.kr || "auto"; if (kr !== "aus") { wer = z.id; if (kr === "bruecke" || kr === "tief") mod = kr; break; } }
      out.push({ x: Math.round(x[0] * 100) / 100, y: Math.round(x[1] * 100) / 100, a: p.id, b: q.id, ueber: wer, mod });
    }
  }
  return out;
};
/* Brücke: die Leitung hebt sich (oder senkt sich) in einem Bogen über die Kreuzung */
const gaBruecke = (p3, ks, oben) => {
  let q = p3.slice();
  for (const k of ks) {
    const out = [];
    for (let i = 0; i < q.length; i++) {
      out.push(q[i]); if (i === q.length - 1) break;
      const a = q[i], b = q[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      if (L < 1e-6) continue;
      const t = ((k.x - a[0]) * dx + (k.y - a[1]) * dy) / (L * L), cx = a[0] + dx * t, cy = a[1] + dy * t;
      if (t <= 0.001 || t >= 0.999 || Math.hypot(k.x - cx, k.y - cy) > 0.06) continue;
      const w = Math.min(0.55, t * L * 0.9, (1 - t) * L * 0.9), z0 = a[2] + (b[2] - a[2]) * t, dz = k.mod === "tief" ? -0.4 : oben ? 0.5 : 0.3;
      const at = (u, zz) => [a[0] + (dx / L) * (t * L + u), a[1] + (dy / L) * (t * L + u), zz];
      out.push(at(-w, z0), at(-w * 0.45, z0 + dz), at(0, z0 + dz), at(w * 0.45, z0 + dz), at(w, z0));
    }
    q = out;
  }
  return q;
};
/* Planbild flach auf dem Boden (Bild 0..1 wird auf die Bodenebene abgebildet) */
const gaPlanSvg = (pl) => {
  if (!pl || !pl.img) return "";
  const a = ((pl.rot || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), w = pl.w, h = pl.w * (pl.r || 0.75);
  const W = (u, v) => { const px = (u - 0.5) * w, py = (v - 0.5) * h; return gaP(pl.x + px * c - py * s, pl.y + px * s + py * c, 0.012); };
  const o = W(0, 0), ux = W(1, 0), uy = W(0, 1);
  const m = [ux[0] - o[0], ux[1] - o[1], uy[0] - o[0], uy[1] - o[1], o[0], o[1]].map((v) => v.toFixed(3)).join(" ");
  return `<image href="${pl.img}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" opacity="${pl.op}" transform="matrix(${m})" pointer-events="none"/>`;
};
/* Maßstab: zwei Punkte und die echte Länge ergeben die neue Breite; Punkt A bleibt stehen */
const gaPlanMass = (pl, a, b, real) => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (!(d > 0.01) || !(real >= 0.1 && real <= 500)) return null;
  const f = real / d, w = pl.w * f;
  if (w < 1 || w > 200) return null;
  return { ...pl, w: Math.round(w * 100) / 100, x: Math.round((a[0] + (pl.x - a[0]) * f) * 100) / 100, y: Math.round((a[1] + (pl.y - a[1]) * f) * 100) / 100 };
};
const gaMassPunkte = (ps, sc) => {
  let r = "";
  if (ps.length === 2) { const [X1, Y1] = gaP(ps[0][0], ps[0][1], 0.05), [X2, Y2] = gaP(ps[1][0], ps[1][1], 0.05); r += `<line x1="${X1.toFixed(1)}" y1="${Y1.toFixed(1)}" x2="${X2.toFixed(1)}" y2="${Y2.toFixed(1)}" stroke="#fbbf24" stroke-width="${(2.4 * sc).toFixed(1)}" stroke-dasharray="${(6 * sc).toFixed(1)} ${(4 * sc).toFixed(1)}" pointer-events="none"/>`; }
  ps.forEach((q, i) => { const [X, Y] = gaP(q[0], q[1], 0.05); r += `<g pointer-events="none"><circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(7 * sc).toFixed(1)}" fill="#0b1220" stroke="#fbbf24" stroke-width="${(2.2 * sc).toFixed(1)}"/><text x="${X.toFixed(1)}" y="${(Y + 3.6 * sc).toFixed(1)}" font-size="${(10 * sc).toFixed(1)}" font-weight="800" text-anchor="middle" fill="#fbbf24">${i ? "B" : "A"}</text></g>`; });
  return r;
};
/* next2 N3.2: Startseite „Heute“ 2.0 am Desktop – zwei Spalten, Begrüßung mit Lage-Satz, Karten nach Entwurf */
let CSS_N2H = "";
class FensterHeizungPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._narrow = false; this._edit = false; this._modal = null; this._dragging = false;
    this._cfg = { layout: { blocks: [], rooms: [], icons: {}, groups: [] }, plans: {}, presence: { mode: "home" } };
    this._gen = { updates: true, summer: { mode: "auto", temp: 18, days: 3 }, wxadj: { on: false, mild: 12, down: 1, frost: 0, up: 1 }, pv: { ...PVDEF } };
    this._learn = {}; this._st = null; this._stOpen = false; this._labOpen = false; this._loOpen = false; this._ortOpen = false; this._igOpen = false; this._pollN = 0;
  }
  connectedCallback() {
    this._ro = new ResizeObserver(() => { const w = this.clientWidth; if (this._hass && !this._dragging && Math.abs(w - (this._w || 0)) > 24) { this._w = w; this._render(); } });   /* N6.7: Breite merken – sonst zeichnete jede Höhenänderung neu */
    this._ro.observe(this);
    this._ti = setInterval(() => this._tick(), 1000);
    /* Zurück aus einer anderen App: offenes Modul neu laden (der letzte Stand bleibt bis dahin stehen) */
    this._vis = () => { if (document.visibilityState !== "visible" || !this._hass) return; setTimeout(() => this._resume(), 400); };
    document.addEventListener("visibilitychange", this._vis);
  }
  _tick() {
    this._tmTick();
    if (this._sfAlarmTick) this._sfAlarmTick();
    this._visFix();
    if (this._rkTick) this._rkTick();
    if (this._saiTick) this._saiTick();
    if (this._hass && ++this._pollN % 60 === 0) { this._pollGen(); this._mdPoll(); this._adLoad(true); }
    this.shadowRoot.querySelectorAll("[data-since]").forEach((el) => {
      const c = cdown(+el.dataset.since, +el.dataset.need), b = el.querySelector("[data-cd]"), f = el.querySelector("[data-bar]");
      if (b) b.textContent = c.txt; if (f) f.style.width = c.pct + "%"; el.classList.toggle("done", c.left <= 0);
    });
  }
  _visObs() {
    if (typeof IntersectionObserver === "undefined" || !this.shadowRoot) return;
    const io = this._io || (this._io = new IntersectionObserver((es) => es.forEach((e) => { if (e.target.isConnected) e.target.setAttribute("data-vis", e.isIntersecting || this._visNow(e.target) ? "1" : "0"); }), { rootMargin: "40px" }));
    io.disconnect(); this.shadowRoot.querySelectorAll("[data-an]").forEach((el) => io.observe(el));  /* neu beobachten: entfernte Bilder fallen so heraus */
  }
  _visFix() { if (!this.shadowRoot || document.hidden) return; this.shadowRoot.querySelectorAll('[data-vis="0"]').forEach((el) => { if (this._visNow(el)) el.setAttribute("data-vis", "1"); }); }
  /* Laufende CSS-Bewegung über den Neuaufbau retten: Wird ein Element aus der Seite genommen und wieder eingesetzt, beginnt seine
     Animation von vorn (Safari: hält sogar an, bis gescrollt wird). Stand je Element und Animation merken und danach wieder setzen. */
  _animSave(kk) {
    const out = new Map();
    try {
      Object.values(kk).forEach((o) => { if (!o.getAnimations) return; const els = [o, ...o.querySelectorAll("*")];
        const m = new Map();
        o.getAnimations({ subtree: true }).forEach((a) => { const t = a.effect && a.effect.target, i = els.indexOf(t); if (i >= 0 && a.currentTime != null) m.set(`${i}|${a.animationName || ""}`, a.currentTime); });
        if (m.size) out.set(o, m);
      });
    } catch (_) { /* ältere Browser: dann eben von vorn */ }
    return out;
  }
  _animLoad(at) {
    try {
      at.forEach((m, o) => { if (!(o instanceof Element) || !o.isConnected || !o.getAnimations) return; const els = [o, ...o.querySelectorAll("*")];
        o.getAnimations({ subtree: true }).forEach((a) => { const t = a.effect && a.effect.target, v = m.get(`${els.indexOf(t)}|${a.animationName || ""}`); if (v != null) a.currentTime = v; });
      });
    } catch (_) { /* egal */ }
  }
  /* Karten lückenlos (Mauerwerk): jede Karte belegt so viele 2-px-Zeilen wie sie hoch ist und rutscht in die kürzeste Spalte.
     Sofort nach dem Zeichnen gemessen (kein Springen), danach hält ein ResizeObserver es aktuell (Diagramme laden nach). */
  _msn() {
    const sr = this.shadowRoot; if (!sr) return;
    const ro = this._msnRo || (typeof ResizeObserver !== "undefined" ? (this._msnRo = new ResizeObserver((es) => es.forEach((e) => this._msnSpan(e.target)))) : null);  /* eigener Beobachter: this._ro beobachtet die Breite des Panels */
    if (ro) ro.disconnect();
    sr.querySelectorAll(".hero.m3x > .m3ss").forEach((sc) => this._msnSpan(sc));  /* nur beim Neuaufbau messen: beobachtet würde Ring → Textumbruch → Höhe → Szenenbreite → Ring endlos hin und her springen */  /* Energie-Szene: Breite für Ring und Text */
    sr.querySelectorAll(".mublks").forEach((g) => {
      const items = [...g.children]; if (items.length < 2) return;
      g.classList.remove("msn"); const hs = items.map((it) => it.getBoundingClientRect().height);
      g.classList.add("msn"); items.forEach((it, i) => { it.style.gridRowEnd = `span ${Math.max(1, Math.ceil((hs[i] + 14) / 2))}`; if (ro) ro.observe(it); });
    });
  }
  set hass(h) {
    const first = !this._hass;
    if (h && h.connection && h.connection !== this._hcon) {  /* Verbindung neu aufgebaut → sobald bereit, nachladen */
      this._hcon = h.connection;
      try { h.connection.addEventListener("ready", () => { if (this._hass && this._hass.connection === h.connection) setTimeout(() => this._resume(), 300); }); } catch (_) { /* ältere Home-Assistant-Version */ }
    }
    const alt = this._hassRoh; this._hassRoh = h;
    if (h && h.states && this._schluesselAnders(alt && alt.states, h.states)) this._keyGen = (this._keyGen || 0) + 1;   /* Sensor kam hinzu oder fiel weg */
    this._hass = this._lesWrap(this._errWrap(h));
    try { if (globalThis.swNext2 && globalThis.swNext2.daten) globalThis.swNext2.daten.setHass(h); } catch (_) { /* next2-Daten-Schicht: nur geänderte Entitäten wecken */ }
    try { this.toggleAttribute("hell", !!(h && h.themes && h.themes.darkMode === false)); } catch (_) { /* next2-Tokens: helles Thema */ }   /* Fehler-Statistik: fehlgeschlagene eigene Befehle ins Fehlerprotokoll (eigene Kopie) */
    if (first) this._load();
    /* Tippt jemand gerade in ein Suchfeld (Katalog im Baukasten), wird nicht neu gezeichnet: Das Feld würde sonst verschwinden und die Tastatur schließen. Nach dem Tippen wird nachgeholt. */
    const fo = this.shadowRoot && this.shadowRoot.activeElement;
    if (fo && fo.classList && (fo.classList.contains("grkq") || fo.classList.contains("grzr"))) this._renderHeld = true;
    else if (first || this._renderHeld || this._lesNoetig(alt, h)) { this._renderHeld = false; this._render(); }
    else { try { if (globalThis.swNext2) globalThis.swNext2.messung.gespart = (globalThis.swNext2.messung.gespart || 0) + 1; } catch (_) { /* Messpunkt */ } }
    if (first) try { globalThis.swNext2 && globalThis.swNext2.bildFertig(); } catch (_) { /* next2-Messpunkt: erstes Bild */ }
    if (this._modal && ["why", "rkhtr", "ehlist", "tm2s6li", "wbset"].includes(this._modal.type)) this._renderModal();  // Gründe bleiben aktuell
  }
  set narrow(v) { this._narrow = v; this._render(); }
  set panel(_) {}
  /* next2 N2.1: Home Assistant reicht die Adresse herein (…/m/en, …/start). Zurück im Browser und Links öffnen die passende Seite. */
  set route(r) { this._route = r; try { this._n2Route(); } catch (e) { console.error("[next2] Router", e); } }
  _n2H() { return (globalThis.swNext2 && globalThis.swNext2.huelle) || null; }
  _n2Seite() {
    if ((this._blOn && this._blOn()) || (this._tmOn && this._tmOn())) return null;
    const a = this._admin();
    if (this._igOpen && a) return { art: "store" };
    if (this._ortOpen && a) return { art: "ort" };
    if (this._labOpen && a) return { art: "labs" };
    if (this._stOpen && a) return { art: "einstellungen" };
    if (this._loOpen) return { art: "lounge" };
    return { art: "modul", id: this._mdActive() };
  }
  _n2Sync() {
    try { this._usStart(); } catch (e) { console.error("[next2] Benutzer", e); }
    { const a = this._mdActive(), w = this._n2InSchablone(a) && !this._edit && !this._stOpen && !this._igOpen && this._n2HeuteAn && this._n2HeuteAn() && this._n2Breit && this._n2Breit(); if (w !== this.hasAttribute("n2mod")) this.toggleAttribute("n2mod", w);
      /* H3: am Handy auf Modulseiten der Schablone nur eine schmale Kopfzeile (Menü, Name, Glocke, mehr) – Karussell bleibt der Startseite */
      const s = this._n2InSchablone(a) && !this._edit && !this._stOpen && !this._igOpen && !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !(this._tmOn && this._tmOn()) && !(this._n2Breit && this._n2Breit());
      if (s !== this.hasAttribute("n2schmal")) this.toggleAttribute("n2schmal", s);
      try { this._n2MwKnopf(s); } catch (e) { console.error("[next2] Modulauswahl", e); }   /* N6.7c: Titel öffnet die Modulauswahl */
      if (s) { const bn = this.shadowRoot && this.shadowRoot.querySelector("#main .bar .brand b"), N = (this._n2Reg(a) || {}).titel || (this._n2AdAn && this._n2AdAn(a) ? ((this._mdList().find((x) => x.id === a) || {}).name || "") : "");   /* N6.7a: Titel aus dem Modulregister */
        if (bn && N) { const t = [...bn.childNodes].find((x) => x.nodeType === 3 && x.textContent.trim()); if (t && t.textContent.trim() !== N) t.textContent = N; } } }   /* H3: Modulseiten der Schablone bis 1 400 px */
    if (this.hasAttribute("n2start") && !(this._mdActive() === "st" && this._n2HeuteAn && this._n2HeuteAn() && !this._stOpen && !this._igOpen)) this.removeAttribute("n2start");
    const H = this._n2H();
    if (!H || !this._route || !this._n2Bereit()) return;
    try { const hu = this.shadowRoot.querySelector("sw-huelle"); if (hu) hu.toggleAttribute("ohne-rahmen", !this._n2Seite()); } catch (_) { /* egal */ }   /* Tablet-Modus, Sperrseite: nur Inhalt */
    let erst = false;
    if (!this._n2Ok) { this._n2Ok = erst = true; const s = H.seiteAusPfad(this._route.path); if (s && this._n2Setze(s)) { H.router.aktuell = s; setTimeout(() => this._render(), 0); return; } }   /* Link mit Seite: erst nach dem Laden möglich */
    const s = this._n2Seite();
    if (s) H.router.melde(this._route.prefix, s, erst);
  }
  /* next2 N2.2: Seitenleiste am Desktop – dieselben Favoriten und Meldungspunkte wie die Modulleiste im Banner */
  _n2LeisteDaten() {
    const all = this._mdList(), a = this._mdActive(), full = all.filter((m) => !m.start), ids = full.map((m) => m.id), adm = this._admin();
    const seite = this._n2Seite(), modulSeite = !!seite && seite.art === "modul";
    let H = []; try { H = this._hzHints() || []; } catch (_) { /* Hinweise noch nicht bereit */ }
    const dot = {}; H.forEach((h) => { if (h.mod && !dot[h.mod]) dot[h.mod] = h.c === "bad" ? "#ff6b5e" : h.c === "wa" ? "#ffb020" : "#4da3ff"; });
    const gx = (g, fb) => this._gx(g, 30) || ic(fb || "puzzle", 22);
    const ein = (m) => ({ id: m.id, name: m.name, kurz: m.short, farbe: this._mrCol(m.id), symbol: (this.constructor.MR_GX[m.id] && this._gx(this.constructor.MR_GX[m.id], 30)) || (this._gxAlt && this._gxAlt(m.icon) && this._gx(this._gxAlt(m.icon), 30)) || ic(m.icon, 22), punkt: dot[m.id] || "", aktiv: modulSeite && m.id === a && !this._mrAllOpen });
    const fav = this._mrFavs(ids).map((k) => full.find((m) => m.id === k)).filter(Boolean);
    const cur = full.find((m) => m.id === a);
    const s = this._spnS(), gold = s.active && s.tier === "max" && s.prefs.badge_style !== "heart";
    const unten = [];
    if (adm) unten.push({ id: "labopen", name: "Labs: experimentelle Funktionen", kurz: "Labs", farbe: "#a78bfa", symbol: gx("labs", "flask"), aktiv: !!seite && seite.art === "labs" });
    if (adm) unten.push({ id: "igopen", name: "Store: Integrationen und Dienste", kurz: "Store", farbe: "#2dd4bf", symbol: gx("store", "puzzle"), punkt: this._stoTodoJetzt() ? "#ffb020" : "", aktiv: !!seite && seite.art === "store" });
    if (adm) unten.push({ id: "mdst", name: "Einstellungen", kurz: "Einstell.", farbe: "#94a3b8", symbol: gx("tune", "sliders"), aktiv: !!seite && seite.art === "einstellungen" });
    if (s.active || adm) unten.push({ id: s.active && this._mxHeadOn && this._mxHeadOn() ? "lgxmxopen" : "spnopen", name: s.active ? "Sponsor-Lounge" : "Sponsor werden", kurz: gold ? "Max" : "Sponsor", farbe: "#fbbf24", symbol: gold ? gx("crown", "heart") : ic("heart", 22), aktiv: !!seite && seite.art === "lounge" });
    return {
      logo: ICON_URL, version: String(this._ver || FE_VER),
      heute: all.some((m) => m.start) && this._hzOn() ? { id: "st", name: "Startseite", kurz: "Heute", farbe: "#4da3ff", symbol: gx("house", "home"), punkt: "", aktiv: modulSeite && a === "st" && !this._mrAllOpen } : undefined,
      favoriten: fav.map(ein),
      aktuell: cur && !fav.includes(cur) ? ein(cur) : undefined,
      alle: { anzahl: full.length, offen: !!this._mrAllOpen, symbol: gx("modules", "puzzle") },
      unten,
    };
  }
  /* next2 N2.4: Mitteilungszentrale – alles, was sich von selbst meldet, an einer Stelle (Glocke) statt in Fenstern */
  _n2Zentrale() {
    let H = []; try { H = this._hzHints() || []; } catch (_) { /* Hinweise noch nicht bereit */ }
    const col = { bad: "#ff6b5e", wa: "#ffb020", in: "#4da3ff" }, list = this._mdList(), adm = this._admin();
    const kurz = (t) => String(t || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    const hw = H.map((h) => { const mm = h.mod && list.find((x) => x.id === h.mod), text = kurz(h.t); return { key: "h:" + (h.mod || "") + ":" + text.slice(0, 60), text, quelle: String(h.src || (mm ? mm.short : "Hinweis")), farbe: col[h.c] || "#3ddc97", act: "mdgo", k: mm ? mm.id : "st", wichtig: h.c === "bad" }; });
    if (this._n2Ruhe() === "wichtig") hw.splice(0, hw.length, ...hw.filter((x) => x.wichtig));   /* Nur Wichtiges */
    const neu = [], ruhe = this._n2Ruhe(), fragen = ruhe === "lebendig" || (ruhe === "ruhig" && Date.now() - this._n2Seit() >= 3 * 864e5);
    if (this._feNew && this._feHide !== this._feNew && ruhe !== "wichtig") neu.push({ key: "fe:" + this._feNew, text: `Neu laden, damit ${this._feNew} auch hier läuft.`, quelle: "Update installiert", farbe: "#2dd4bf", act: "n2reload", k: "", knopf: "Neu laden" });
    try { const S = this._stsD; if (fragen && adm && S && !S.asked && !(this._tmOn && this._tmOn())) neu.push({ key: "sts", text: "Darf Strom & Wärme anonym melden, welche Version läuft? Eine Frage, jederzeit änderbar.", quelle: "Versions-Statistik", farbe: "#a78bfa", act: "n2sts", k: "", knopf: "Ansehen" }); } catch (_) { /* egal */ }
    try { const C = (this._errD && this._errD.cfg) || null; if (fragen && adm && C && !C.asked && (C.stats_on || C.channel === "beta") && this._stsS().asked) neu.push({ key: "err", text: "Sollen Programmfehler anonym an den Entwickler gehen?", quelle: "Fehlerberichte", farbe: "#a78bfa", act: "n2err", k: "", knopf: "Ansehen" }); } catch (_) { /* egal */ }
    try { const S = this._umfS(), s = S.prompt && this._umfFind(S.prompt); if (ruhe !== "wichtig" && adm && s && s.status === "open" && !this._umfAsked) neu.push({ key: "umf:" + s.id, text: s.title, quelle: "Umfrage", farbe: "#38bdf8", act: "n2umf", k: s.id, knopf: "Mitmachen" }); } catch (_) { /* egal */ }
    try { const r = typeof REL !== "undefined" && REL[0]; let g = ""; try { g = swLS.getItem("sw_n2_neu_gelesen") || ""; } catch (_) { /* egal */ }
      if (r && r.v !== g && ruhe !== "wichtig") neu.push({ key: "rel:" + r.v, text: (r.t || []).slice(0, 3).join(" · "), quelle: "Neu in " + r.v, farbe: "#2dd4bf", act: "n2rel", k: r.v, knopf: "Ansehen" }); } catch (_) { /* egal */ }
    /* Verlauf: was einmal da war, mit Uhrzeit; erledigt, wenn es nicht mehr ansteht */
    let V = []; try { V = JSON.parse(swLS.getItem("sw_n2_verlauf") || "[]"); } catch (_) { V = []; }
    const jetzt = Date.now(), alle = [...hw, ...neu], an = new Set(alle.map((x) => x.key));
    let neuV = false;
    alle.forEach((x) => { if (!V.some((v) => v.key === x.key)) { V.unshift({ key: x.key, text: x.text.slice(0, 160), quelle: x.quelle, farbe: x.farbe, t: jetzt }); neuV = true; } });
    if (neuV) { V = V.slice(0, 40); try { swLS.setItem("sw_n2_verlauf", JSON.stringify(V)); } catch (_) { /* egal */ } }
    const zeit = (t) => { const d = new Date(t), h = new Date(); return d.toDateString() === h.toDateString() ? d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }); };
    return {
      wichtig: hw.filter((x) => x.wichtig), hinweise: hw.filter((x) => !x.wichtig), neu,
      verlauf: V.slice(0, 20).map((v) => ({ text: v.text, quelle: v.quelle, farbe: v.farbe, zeit: zeit(v.t), offen: an.has(v.key) })),
    };
  }
  /* Handy und schmale Fenster: dieselben Neuigkeiten in der Glocke des Banners */
  _n2Extra() { if (!this._n2Leise()) return []; try { return this._n2Zentrale().neu; } catch (_) { return []; } }
  /* next2 N2.7: Befehle je Modul – feste Muster (Uhrzeit, Prozent, Zahl), Bestätigung mit Zeitraum und Kosten */
  _n2Befehle() {
    const B = globalThis.swNext2 && globalThis.swNext2.befehle; if (!B) return [];
    const list = this._mdList(), has = (id) => list.some((m) => m.id === id), adm = this._admin(), C = [];
    const sym = (g, fb) => this._gx(g, 28) || ic(fb, 22), ws = (msg) => this._hass.callWS(msg);
    const uhr = (iso) => { const d = new Date(iso); return d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" }) + " " + d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) + " Uhr"; };
    const hm = (d) => d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const wb = has("ev") ? this._wbSnap() : null;
    if (adm && wb && wb.cfg && wb.cfg.enabled) {
      const lad = ["auto", "wagen", "fahrzeug", "lad", "e-auto"];
      C.push({ id: "ev_bis", modul: "ev", symbol: sym("car", "car"), knopf: "Laden planen", beispiel: "Auto bis 7 Uhr laden",
        passt: (t) => { const at = B.uhrzeit(t); return at && B.enthaelt(t, lad) && B.enthaelt(t, ["bis", "um", "fertig", "lad"]) ? { at, soc: B.prozent(t) } : null; },
        titel: (p) => `Auto bis ${p.at} Uhr laden${p.soc ? ` auf ${p.soc} %` : ""}`,
        vorschau: async (p) => {
          const r = await ws({ type: "fenster_heizung/wb_once", at: p.at, dry: true, ...(p.soc ? { soc: p.soc } : {}) }), P = r.plan || {};
          const z = [["Abfahrt", uhr(r.at)], ["Ziel", `${r.soc} %${P.soc != null ? ` (jetzt ${num(P.soc, 0)} %)` : ""}`]];
          if (!P.ok) return { zeilen: z, hinweis: P.why === "soc" ? "Der Ladestand des Autos ist gerade unbekannt. Zeitraum und Kosten rechnet die Regelung, sobald er bekannt ist." : "Ohne Preis- und Solarprognose lädt die Regelung rechtzeitig vor der Abfahrt." };
          const T = r.t || [], sm = r.slot_min || 60, f = (i) => new Date(T[i]);
          const fenster = (P.wins || []).map((w) => `${hm(f(w.s))}–${hm(new Date(f(w.e - 1).getTime() + sm * 60000))}`);
          const kwh = (P.wins || []).reduce((a, w) => a + w.kwh, 0), eur = (P.wins || []).reduce((a, w) => a + w.cost, 0), sonne = kwh ? Math.round((P.wins || []).reduce((a, w) => a + w.kwh * w.share, 0) / kwh) : 0;
          z.push(["Benötigt", `${num(P.need, 1)} kWh`], ["Zeitraum", fenster.length ? fenster.join(", ") : "keine Ladung nötig"], ["Kosten", `≈ ${num(eur, 2)} €${kwh ? ` · ${sonne} % Sonne` : ""}`]);
          return { zeilen: z, hinweis: P.left > 0.5 ? `Bis ${p.at} Uhr fehlen voraussichtlich ${num(P.left, 1)} kWh – das Ziel wird eventuell nicht ganz erreicht.` : "Gilt einmal; danach lädt das Auto wieder nach deinen Einstellungen." };
        },
        aus: async (p) => { await ws({ type: "fenster_heizung/wb_once", at: p.at, ...(p.soc ? { soc: p.soc } : {}) }); this._n2WbNeu(); return `Geplant: Auto bis ${p.at} Uhr geladen`; },
        zurueck: async () => { await ws({ type: "fenster_heizung/wb_once", off: true }); this._n2WbNeu(); } });
      const quick = (id, kind, titel, woerter, zeilen, beispiel) => C.push({ id, modul: "ev", symbol: sym("car", "car"), knopf: "Starten", beispiel,
        passt: (t) => (B.enthaelt(t, lad) && woerter(t) && !B.uhrzeit(t) ? {} : null), titel: () => titel, vorschau: async () => ({ zeilen, hinweis: "Endet von selbst; „Schnellstart beenden“ hält ihn früher an." }),
        aus: async () => { await ws({ type: "fenster_heizung/wb_quick", kind }); this._n2WbNeu(); return titel; },
        zurueck: kind ? async () => { await ws({ type: "fenster_heizung/wb_quick", kind: "" }); this._n2WbNeu(); } : null });
      quick("ev_voll", "goal", "Auto jetzt voll laden", (t) => B.enthaelt(t, ["voll", "jetzt", "sofort"]) && !B.enthaelt(t, ["stunde", "sonne"]), [["Was", "sofort mit voller Leistung"], ["Bis", "zum Ladeziel"]], "Auto jetzt voll laden");
      quick("ev_h1", "h1", "Auto 1 Stunde voll laden", (t) => B.enthaelt(t, ["stunde"]), [["Was", "sofort mit voller Leistung"], ["Dauer", "1 Stunde"]]);
      quick("ev_sonne", "sun", "Auto heute nur mit Sonne laden", (t) => B.enthaelt(t, ["sonne", "solar", "pv"]), [["Was", "nur mit Solarüberschuss"], ["Bis", "heute 23:59 Uhr"]]);
      quick("ev_stopp", "", "Schnellstart beenden", (t) => B.enthaelt(t, ["stopp", "stop", "beend", "abbrech", "halt"]), [["Was", "zurück zur normalen Regelung"]]);
    }
    if (adm && this._presOk && this._presOk()) {
      const p0 = this._pres();
      C.push({ id: "weg", modul: "fh", symbol: sym("door", "door"), knopf: "Abwesend", beispiel: "Ich bin weg",
        passt: (t) => (B.enthaelt(t, [["bin weg"], ["abwesend"], ["ich geh"], ["wir gehen"], ["wir sind weg"]].flat()) ? {} : null),
        titel: () => "Ich bin weg", vorschau: async () => ({ zeilen: [["Räume", `auf ${num(p0.temp, 1)} °C abgesenkt`], ["Bis", "du wieder da bist"], ...(p0.preheat ? [["Vorheizen", "vor der Rückkehr, wenn sie bekannt ist"]] : [])] }),
        aus: async () => { this._n2PresVor = this._pres().mode; this._presSend({ mode: "away" }); this._render(); return "Abwesend: Räume werden abgesenkt"; },
        zurueck: async () => { this._presSend({ mode: this._n2PresVor || "home" }); this._render(); } });
      C.push({ id: "da", modul: "fh", symbol: sym("house", "home"), knopf: "Zu Hause",
        passt: (t) => (B.enthaelt(t, [["bin da"], ["wieder da"], ["zu hause"], ["zuhause"], ["bin zuruck"], ["sind da"]].flat()) ? {} : null),
        titel: () => "Ich bin wieder da", vorschau: async () => ({ zeilen: [["Räume", "zurück zum normalen Heizplan"]] }),
        aus: async () => { this._n2PresVor = this._pres().mode; this._presSend({ mode: "home" }); this._render(); return "Zu Hause: normaler Heizplan"; },
        zurueck: async () => { this._presSend({ mode: this._n2PresVor || "away" }); this._render(); } });
    }
    if (adm && has("ww")) {
      const W = this._mdState().ww || {}, wasser = ["warmwasser", "wasser", "speicher", "boiler", "dusch"];
      const cmd = async (c, v) => { const r = await ws({ type: "fenster_heizung/wasser_cmd", cmd: c, value: v }); this._mdT = null; this._mdApply(r); this._render(); };
      C.push({ id: "ww_jetzt", modul: "ww", symbol: sym("boiler", "drop"), knopf: "Aufheizen", beispiel: "Warmwasser jetzt",
        passt: (t) => (B.enthaelt(t, wasser) && B.enthaelt(t, ["jetzt", "sofort", "aufheiz", "heiz", "boost", "warm machen", "mach"]) ? {} : null),
        titel: () => "Warmwasser jetzt aufheizen", vorschau: async () => ({ zeilen: [["Ziel", `einmal auf ${num((W.leg || {}).temp || 60, 0)} °C`], ["Danach", "wieder nach Plan"]], hinweis: "Dauer und Kosten hängen vom Speicher und vom Wärmeerzeuger ab." }),
        aus: async () => { await cmd("boost", true); return "Warmwasser wird aufgeheizt"; }, zurueck: async () => { await cmd("boost", false); } });
      C.push({ id: "ww_zirk", modul: "ww", symbol: sym("boiler", "drop"), knopf: "Starten",
        passt: (t) => (B.enthaelt(t, ["zirkulation", "pumpe"]) ? {} : null), titel: () => "Zirkulation 5 Minuten",
        vorschau: async () => ({ zeilen: [["Was", "Zirkulationspumpe läuft 5 Minuten"]] }), aus: async () => { await cmd("circ5", true); return "Zirkulationspumpe läuft 5 Minuten"; }, zurueck: async () => { await cmd("circ5", false); } });
    }
    return C;
  }
  /* Reiter der Module lernen: nach jedem Zeichnen die Reiter der offenen Modulseite merken (für die Suche) */
  _n2ReiterLernen() {
    const s = this._n2Seite(); if (!s || s.art !== "modul") return;
    const m = this._mdActive(), tabs = [...this.shadowRoot.querySelectorAll('#main [role="tab"][data-act]')].filter((b) => !b.closest(".mrf,.bar,.mrmore2"));
    const neu = tabs.map((b) => ({ m, text: b.textContent.replace(/\s+/g, " ").trim().slice(0, 40), act: b.dataset.act, v: b.dataset.v || "", k: b.dataset.k || "" })).filter((x) => x.text);
    if (!neu.length) return;
    let R = []; try { R = JSON.parse(swLS.getItem("sw_n2_reiter") || "[]"); } catch (_) { R = []; }
    const alt = JSON.stringify(R.filter((r) => r.m === m)), jetzt = JSON.stringify(neu);
    if (alt === jetzt) return;
    R = [...R.filter((r) => r.m !== m), ...neu].slice(-300);
    try { swLS.setItem("sw_n2_reiter", JSON.stringify(R)); } catch (_) { /* egal */ }
  }
  /* next2 N2.5: Ruhiger Modus – Lebendig · Ruhig (Standard) · Nur Wichtiges; je Gerät gespeichert */
  _n2Ruhe() { if (!(globalThis.swNext2 && globalThis.swNext2.huelle)) return "lebendig"; let r = ""; try { r = swLS.getItem("sw_n2_ruhe") || ""; } catch (_) { /* egal */ } return ["lebendig", "ruhig", "wichtig"].includes(r) ? r : "ruhig"; }
  /* Seit wann läuft next2 auf diesem Gerät – erste Fragen kommen im Ruhigen Modus erst nach drei Tagen */
  _n2Seit() { let t = 0; try { t = +swLS.getItem("sw_n2_seit") || 0; if (!t) { t = Date.now(); swLS.setItem("sw_n2_seit", String(t)); } } catch (_) { t = Date.now(); } return t; }
  _n2AufStart() { const s = this._n2Seite(); return !!s && s.art === "modul" && this._mdActive() === "st"; }
  /* Fenster, die sich früher von selbst geöffnet haben, gehen mit next2 in die Glocke – nur im Modus „Lebendig“ wie bisher als Fenster (Alarme bleiben immer Fenster) */
  _n2Leise() { return !!(globalThis.swNext2 && globalThis.swNext2.huelle) && this._n2Ruhe() !== "lebendig"; }
  /* next2 N2.3: schlanker Kopf am Desktop – Inhalte aus dem (ausgeblendeten) Banner der Seite */
  _n2KopfDaten() {
    const sr = this.shadowRoot, bar = sr && sr.querySelector("#main .bar"), q = (s) => bar && bar.querySelector(s);
    const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : "");
    let titel = "", unter = "";
    const b = q(".brand b"); if (b) { const c = b.cloneNode(true); c.querySelectorAll(".mn").forEach((x) => x.remove()); titel = txt(c); }
    unter = txt(q(".brand .mrcat")) || txt(q(".brand .tag"));
    const seite = this._n2Seite(), a = this._mdActive(), m = seite && seite.art === "modul" ? this._mdList().find((x) => x.id === a) : null;
    if (!titel) titel = m ? m.name : "Strom & Wärme";
    /* H3: ein Name je Seite – wie im Seitenkopf der Schablone und in der Seitenleiste */
    const N2N = { st: "Heute", en: "Energie", gs: "Gerätestrom", ef: "Hausfluss", fh: "Fenster & Heizung", ev: "Elektroauto & Wallbox", ww: "Warmwasser & Zirkulation", wx: "Wetter & Warnungen", dt: "Stromtarif", sp: "Solar-Prognose", gr: "Haus & Grundriss", bt: "Batteriespeicher", abrechnung: "Abrechnungen", sf: "Sicherheit im Haus", wa: "Wartung", lu: "Lüftung & Raumluft", rb: "Rollläden & Beschattung", wp: "Wärmepumpe", pl: "Pool & Sauna" };
    if (m && N2N[a] && (a === "st" || (a === "en" && this._n2EnAn && this._n2EnAn()) || (a === "gs" && this._n2GsAn && this._n2GsAn()) || (a === "ef" && this._n2EfAn && this._n2EfAn()) || (a === "fh" && this._n2FhAn && this._n2FhAn()))) titel = N2N[a];
    const sym = (e) => { const s = e && e.querySelector("svg, img"); return s ? s.outerHTML : ""; };
    const NAV = ["tmopen", "spnopen", "lgxmxopen", "supopen", "supmail", "labopen", "igopen", "mdrbell", "mdrall", "mdst", "mver", "mdrstep", "mdrinfo", "mdgo", "mvx", "edit"];
    const aktionen = [], menue = [];
    if (bar) bar.querySelectorAll("button[data-act]").forEach((x) => {
      const act = x.dataset.act, t = txt(x) || x.getAttribute("aria-label") || "";
      if (!NAV.includes(act) && t && !aktionen.some((y) => y.act === act)) aktionen.push({ act, k: x.dataset.k || "", text: t.slice(0, 28), haupt: x.classList.contains("pri") });
    });
    const mb = (act, text) => { const x = bar && bar.querySelector(`[data-act="${act}"]`); if (x) menue.push({ act, k: x.dataset.k || "", text, symbol: sym(x) }); };
    mb("edit", "Anpassen"); mb("tmopen", "Tablet-Modus"); mb("supopen", "Support-Chat"); mb("supmail", "Nachricht an den Entwickler");
    const ruhe = this._n2Ruhe(), chip = this._feNew && this._feHide !== this._feNew && ruhe === "ruhig" ? { text: "Neue Version · beim nächsten Öffnen", act: "n2reload", k: "" } : undefined;
    let H = []; try { H = this._hzHints() || []; } catch (_) { /* Hinweise noch nicht bereit */ }
    const col = { bad: "#ff6b5e", wa: "#ffb020", in: "#4da3ff" }, list = this._mdList();
    const zentrale = this._n2Zentrale();
    let wetter;
    try {
      const c = this._wxCfg(), st = this._hass.states, wid = this._hzWxId && this._hzWxId(), w = wid ? st[wid] : null, o = c.outdoor ? st[c.outdoor] : null;
      const ov = o && isFinite(parseFloat(o.state)) ? parseFloat(o.state) : null, wv = w && w.attributes.temperature != null ? Number(w.attributes.temperature) : null, t = ov ?? wv;
      if (c.on && t != null) { const lab = w ? ((WX[w.state] || ["cloud", w.state])[1]) : ""; wetter = { text: `${num(t, 0)}°${lab ? " · " + lab : ""}`, symbol: this._gx("weather", 24) || ic("cloud", 18), act: "mdgo", k: list.some((x) => x.id === "wx") ? "wx" : "st" }; }
    } catch (_) { /* ohne Wetter */ }
    const info = [["Version", txt(q(".nxv")) ? "NEXT " + txt(q(".nxv")) : String(this._ver || FE_VER)], ["Modul", [txt(q(".mvb")).replace("▾", "").trim(), txt(q(".stb"))].filter(Boolean).join(" · ")], ["Zugang", txt(q(".nxm"))], ["Entwickler", txt(q(".kdsig")).replace(/^by\s*/, "")]].filter((r) => r[1]);
    const u = this._hass && this._hass.user;
    return { titel, unter, symbol: m ? ((this.constructor.MR_GX[m.id] && this._gx(this.constructor.MR_GX[m.id], 34)) || (this._gxAlt && this._gxAlt(m.icon) && this._gx(this._gxAlt(m.icon), 34)) || ic(m.icon, 26)) : a === "st" && seite && seite.art === "modul" ? this._gx("house", 34) : "", farbe: m ? this._mrCol(m.id) : "", aktionen, wetter, zentrale, ruhe, chip, profil: { name: (u && u.name) || "Profil", menue, info } };
  }
  _n2Leiste() {
    const sr = this.shadowRoot, L = sr && sr.querySelector("sw-seitenleiste"), hu = sr && sr.querySelector("sw-huelle");
    if (!L || !hu) return;
    const an = hu.hasAttribute("breit") && !hu.hasAttribute("ohne-rahmen");
    this.toggleAttribute("n2leiste", an);
    const ru = this._n2Ruhe(); if (this.getAttribute("n2ruhe") !== ru) this.setAttribute("n2ruhe", ru);   /* Banner am Desktop ohne Modulleiste und ohne die Knöpfe, die jetzt links stehen */
    if (!an) return;
    const d = this._n2LeisteDaten(), j = JSON.stringify(d);
    if (j !== this._n2LJ) { this._n2LJ = j; L.daten = d; }
    const Kf = sr.querySelector("sw-kopf");
    if (Kf) { const k = this._n2KopfDaten(), kj = JSON.stringify(k); if (kj !== this._n2KJ) { this._n2KJ = kj; Kf.daten = k; } }
  }

  async _load() {
    try {
      const r = await this._hass.callWS({ type: "fenster_heizung/get_state" });
      this._cfg = { layout: { blocks: [], rooms: [], icons: {}, groups: [], ...(r.layout || {}) }, plans: r.plans || {}, presence: r.presence || { mode: "home" } };
      this._ver = r.version || ""; this._haus = r.haus || null; this._feChk(this._ver);
      this._st = r.status || null;
      this._gen = { updates: true, summer: { mode: "auto", temp: 18, days: 3 }, wxadj: { on: false, mild: 12, down: 1, frost: 0, up: 1 }, ...(r.general || {}) };
      this._gen.summer = { mode: "auto", temp: 18, days: 3, ...(this._gen.summer || {}) };
      this._gen.wxadj = { on: false, mild: 12, down: 1, frost: 0, up: 1, ...(this._gen.wxadj || {}) };
      this._gen.pv = { ...PVDEF, ...(this._gen.pv || {}) };
      this._gen.frost = { ...FRDEF, ...(this._gen.frost || {}) };
      this._mdApply(r);
      this._cfgOk = true; this._cfgTry = 0;
    } catch (e) {
      /* Laden fehlgeschlagen (z. B. Home Assistant startet gerade neu): Standardwerte nur anzeigen, nie speichern – sonst würden
         Messräume, Gruppen, Farben und Fotos mit leeren Werten überschrieben. Nach kurzer Zeit neu versuchen. */
      this._cfgOk = false; this._cfgTry = (this._cfgTry || 0) + 1;
      if (this._cfgTry <= 6) setTimeout(() => { if (!this._cfgOk && this._hass) this._load(); }, 5000 * this._cfgTry);
    }
    this._cfgReady = true;
    if (this._cfgOk && this._admin()) this._msRescueLoad();
    try { await this._tmLoad(); } catch (_) { /* Tablet-Modus ist optional */ }
    try { await this._spnLoad(); this._spnApply(); } catch (_) { /* Sponsor-Bereich ist optional */ }
    try { await this._saiLoad(); await this._advLoad(); } catch (_) { /* Weihnachts-Theme ist optional */ }
    if (this._admin()) this._supWatch();
    if (this._admin()) { this._stsInit(); this._errInit(); this._umfInit(); }
    try { if (this._admin() && new URLSearchParams(location.search).get("support") === "1") { history.replaceState(null, "", location.pathname); this._supOpen(); } } catch (_) { /* Link aus der Handy-Mitteilung */ }
    try { this._upd = await this._hass.callWS({ type: "fenster_heizung/get_update" }); } catch (_) { this._upd = null; }
    if (vbeta(this._ver) || vnext(this._ver)) { try { this._blG = await this._hass.callWS({ type: "fenster_heizung/beta_gate" }); } catch (_) { this._blG = null; } }  /* Beta-Freigabe, für alle Nutzer */
    this._adLoad(true);
    this._render();
    this._geladen = true;   /* Start fertig (alle Abfragen beantwortet) – Tests warten darauf statt auf eine feste Zeit */
  }
  _admin() { return !!(this._hass && this._hass.user && this._hass.user.is_admin); }

  _my() { try { const j = JSON.parse(swLS.getItem("fh_my") || "{}"); return { on: !!j.on, hidden: j.hidden || [], order: j.order || [], hb: j.hb || [] }; } catch (_) { return { on: false, hidden: [], order: [], hb: [] }; } }
  _collect(raw) {
    const l = this._collect0(), my = this._my();
    if (raw || this._edit || !my.on) return l;
    const v = l.filter((r) => !my.hidden.includes(r.id));
    return my.order.length ? v.sort((x, y) => { const a = my.order.indexOf(x.id), b = my.order.indexOf(y.id); return (a < 0 ? 999 : a) - (b < 0 ? 999 : b); }) : v;
  }
  _collect0() {
    const h = this._hass, rooms = new Map();
    for (const [eid, ent] of Object.entries(h.entities || {})) {
      if (ent.platform !== "fenster_heizung") continue;
      const st = h.states[eid];
      if (!st) continue;
      const key = ent.device_id || eid, dv = (h.devices || {})[key];
      if (dv && (/^Modul \d+$/.test(dv.model || "") || String(dv.name || "").startsWith("Strom & Wärme ·"))) continue;   /* Geräte der Module (Wetter, E-Auto, Solar-Prognose …) sind kein Raum */
      let r = rooms.get(key);
      if (!r) {
        const dev = (h.devices || {})[key] || {};
        r = { id: key, name: dev.name_by_user || dev.name || eid, sc: {}, hist: {} };
        rooms.set(key, r);
      }
      const a = st.attributes || {};
      if (eid.startsWith("switch.")) { if (a.funktion === "heizplan") { r.planOn = st.state === "on"; } else if (a.funktion === "heizer") { r.htrSw = eid; r.htrOn = st.state === "on"; } else { r.sw = eid; r.on = st.state === "on"; } }
      else if (a.zeitraum) {
        r.fuel = FUELS[a.brennstoff] ? a.brennstoff : "erdgas";
        r.sc[a.zeitraum] = { min: Number(st.state) || 0, gas: Number(a.gespart_menge ?? a.gespartes_gas_m3) || 0, kwh: a.gespartes_gas_kwh || 0 };
        r.apk = Number(a.menge_pro_kwh) || r.apk || 0.1;
        if (a.zeitraum === "day") { r.pauses = a.pausen_heute || 0; r.kw = a.aktuelle_leistung_kw || 0; r.hist = a.verlauf || {}; }
      } else if ("thermostate" in a) {
        r.modeEid = eid; r.mode = st.state; r.why = a.grund || []; r.windows = a.fenster || []; r.thermos = Object.keys(a.thermostate || {}); if (a.entry_id) r.id = a.entry_id; r.humEid = a.luftfeuchte_sensor || ""; r.rtEid = a.raumtemperatur_sensor || ""; r.rtUse = a.raumtemperatur_nutzung || {}; r.rtVal = typeof a.raumtemperatur_wert === "number" ? a.raumtemperatur_wert : null; r.wxOff = a.wetter_anpassung === "aus"; r.htr = a.heizer || null; r.reg = a.regelung || null; r.pres = a.praesenz || null; r.airOff = a.lueftungshinweise === "aus"; r.airEvery = a.lueften_nach_h != null ? Number(a.lueften_nach_h) : 8; r.lastAir = a.zuletzt_gelueftet ? new Date(a.zuletzt_gelueftet).getTime() : 0;
      }
    }
    const list = [...rooms.values()];
    const cc = this._cfg.layout.colors || {};
    [...list].sort((x, y) => x.name.localeCompare(y.name, "de")).forEach((r, i) => { r.ci = i; r.color = HEX.test(cc[r.id] || "") ? cc[r.id] : COLORS[i % COLORS.length]; });
    const order = this._cfg.layout.rooms || [], prio = { heizung_pausiert: 0, regelung_aktiv: 1, nur_fenstermeldung: 2, regelung_aus: 3 };
    return list.sort((x, y) => {
      const ix = order.indexOf(x.id), iy = order.indexOf(y.id);
      if (ix >= 0 && iy >= 0) return ix - iy;
      if (ix >= 0) return -1;
      if (iy >= 0) return 1;
      return (prio[x.mode] ?? 9) - (prio[y.mode] ?? 9) || x.name.localeCompare(y.name, "de");
    });
  }

  _pres() { return { mode: "home", temp: 16, preheat: true, preheat_time: "12:00", auto: true, persons: [], away_after: 30, cal: "", cal_pre: 120, cal_kw: "", ...(this._cfg.presence || {}) }; }
  _away() { const p = this._pres(); return (p.effective ?? p.mode) !== "home"; }
  _updBanner() {
    const u = this._upd, g = this._gen || {};
    if (!this._admin() || !u || g.updates === false || !vgt(u.latest, this._ver)) return "";
    try { if (swLS.getItem("fh_upd_skip") === u.latest) return ""; } catch (_) { /* egal */ }
    return `<div class="upd">${ic("bell", 22)}<div><b>Neue Version ${esc(u.latest)} verfügbar</b><span>Installiert ist ${esc(this._ver)}${u.date ? " · veröffentlicht am " + esc(new Date(u.date + "T12:00:00").toLocaleDateString("de-DE")) : ""}</span>${this._spnLine()}</div><button class="lnk" data-act="news">Das ist neu</button><button class="ibtn" data-act="updx" aria-label="Ausblenden">${ic("close", 18)}</button></div>`;
  }
  /* Anwesenheit ist geladen, wenn das Backend die vollständigen Einstellungen geschickt hat (nicht nur der Startwert { mode }) */
  _presOk() { const p = this._cfg.presence; return !!(p && "temp" in p && "people" in p); }
  _out() {
    const c = this._wxCfg(), st = this._hass.states, wid = c.entity && st[c.entity] ? c.entity : Object.keys(st).find((k) => k.startsWith("weather."));
    const w = wid ? st[wid] : null, o = c.outdoor ? st[c.outdoor] : null;
    const ov = o && isFinite(parseFloat(o.state)) ? parseFloat(o.state) : null, wv = w && w.attributes.temperature != null ? Number(w.attributes.temperature) : null;
    return { t: ov ?? wv, rh: w && w.attributes.humidity != null ? Number(w.attributes.humidity) : null, w: w ? w.state : null };
  }
  _pv() { return { ...PVDEF, ...((this._gen || {}).pv || {}) }; }
  _pvNow() {
    const p = this._pv(), st = p.sensor && this._hass.states[p.sensor]; if (!st) return null;
    let v = parseFloat(st.state); if (!isFinite(v)) return null;
    if (st.attributes.unit_of_measurement === "kW") v *= 1000;
    if (p.sign === "import") v = -v;
    return Math.max(0, v) + this._htrTotal();   // Leistung der Heizer wird hinzugerechnet
  }
  _acc() { const a = this._cfg.layout.accent; return HEX.test(a || "") ? a : DEF_ACC; }
  _applyLook() { const a = this._acc(); this.style.setProperty("--teal", a); this.style.setProperty("--on-acc", onColor(a)); }
  _wxCfg() { const w = this._cfg.layout.wx || {}; return { on: w.on !== false, entity: w.entity || "", outdoor: w.outdoor || "" }; }

  /* Das Element, das die Seite scrollt (Home Assistant: je nach Handy/Tablet das Dokument oder ein Container um das Panel) */
  _scrollEl() {
    if (this._scEl && this._scEl.isConnected) return this._scEl;
    let n = this, e = null;
    for (let i = 0; n && i < 40; i++) { n = n.parentNode && n.parentNode.host ? n.parentNode.host : n.parentNode; if (n && n.nodeType === 1) { const o = getComputedStyle(n).overflowY; if ((o === "auto" || o === "scroll") && n.scrollHeight > n.clientHeight + 4) { e = n; break; } } }
    if (e) this._scEl = e; return e || document.scrollingElement || document.documentElement;  /* nur ein echter Container wird gemerkt */
  }
  /* Die Modulleiste behält beim Neuzeichnen ihre Scrollposition. Beim Wechsel des Moduls wird das gewählte Tab in die Mitte geholt. */
  _renderJetzt() {
    if (this._lazyWarte()) return;
    try { if (globalThis.swNext2) globalThis.swNext2.messung.alt++; } catch (_) { /* next2-Messpunkt: Neuaufbauten */ }
    if (this._press || (this._hold && Date.now() < this._hold)) { this._prPend = true; return; }
    const sr0 = this.shadowRoot, ae0 = sr0 && sr0.activeElement;
    /* Läuft gerade eine Eingabe (Uhrzeit, Zahl, Text), wird die Seite nicht neu aufgebaut. Home Assistant meldet laufend neue Werte, das würde das Feld mitten im Tippen wegwerfen. Nach dem Verlassen des Feldes wird nachgezogen. */
    if (ae0 && ((ae0.tagName === "INPUT" && (["time", "date", "month", "number", "text"].includes(ae0.type) || (ae0.dataset.f === "pkq" && !this._pkForce)) && !ae0.classList.contains("stoq")) || (ae0.tagName === "TEXTAREA" && ae0.dataset.f === "kmhist")) && sr0.getElementById("main") && sr0.getElementById("main").contains(ae0)) {
      if (this._inHook !== ae0) { this._inHook = ae0; ae0.addEventListener("blur", () => { this._inHook = null; setTimeout(() => this._render(), 0); }, { once: true }); }
      return;
    }
    /* Auch ein geöffnetes Auswahlfeld darf nicht neu aufgebaut werden, sonst klappt es bei jedem neuen Wert aus Home Assistant sofort wieder zu. Nach der Auswahl oder dem Verlassen wird nachgezogen. */
    if (ae0 && ae0.tagName === "SELECT" && !(this._inHook === ae0 && Date.now() - (this._selT || 0) > 25000)) {
      if (this._inHook !== ae0) { this._inHook = ae0; this._selT = Date.now(); const done = () => { ae0.removeEventListener("blur", done); ae0.removeEventListener("change", chg); this._inHook = null; setTimeout(() => this._render(), 0); }, chg = () => setTimeout(() => { try { ae0.blur(); } catch (_) {} if (this._inHook === ae0) done(); }, 60); ae0.addEventListener("blur", done); ae0.addEventListener("change", chg); }
      return;
    }
    if (this._stDrTidy) this._stDrTidy();
    const bar = sr0 && sr0.querySelector(".mbar"), x = bar ? bar.scrollLeft : null, id = this._mdActive();
    /* Wischleisten (Werkzeuge im Baukasten, Ebenen, Etagen): Position merken, sonst springen sie bei jedem Neuaufbau an den Anfang zurück */
    const HS = ".grrail,.grl,.sffl", hsx = {}; if (sr0) sr0.querySelectorAll(HS).forEach((e, n) => { if (e.scrollLeft) hsx[e.className.split(" ")[0] + "|" + n] = e.scrollLeft; });
    /* senkrechte Listen im Baukasten (Gegenstands-Katalog): Position und Suchtext merken */
    const VS = ".grkl,.grprops,.grrail", vsx = {}; if (sr0) sr0.querySelectorAll(VS).forEach((e, n) => { if (e.scrollTop) vsx[e.className.split(" ")[0] + "|" + n] = e.scrollTop; });
    const kq = sr0 && sr0.querySelector(".grkq"), kqv = kq ? kq.value : "", kqf = !!(kq && sr0.activeElement === kq);
    const mrq0 = sr0 && sr0.querySelector(".mrq"), mrqf = !!(mrq0 && sr0.activeElement === mrq0);  /* Modul-Rad: Suchfeld behält den Fokus */
    const keep = {}; if (sr0) sr0.querySelectorAll("img[data-keep]").forEach((i) => { keep[i.getAttribute("src")] = i; });  /* Bilder behalten, sonst flackern sie bei jedem Neuaufbau */
    const kk = {}; if (sr0) sr0.querySelectorAll("#main [data-kk]").forEach((e) => { kk[e.dataset.kk] = e; });  /* Raumbilder (Raumkarte 2.0): gleicher Zustand = altes Bild bleibt, Bewegung läuft weiter */
    /* Seitenposition merken: ändert sich beim Neuaufbau die Höhe (Daten laden nach, Zeilen kommen oder gehen), schiebt der Browser die Seite sonst ein Stück – besonders ganz unten ruckt es dann einmal */
    const sc = this._scrollEl(), sy = sc ? sc.scrollTop : 0, sh = sc ? sc.scrollHeight : 0;
    const mainEl = sr0 && sr0.getElementById("main"), halt = sy > 0 && mainEl ? mainEl.offsetHeight : 0;   /* N6.7: Höhe halten, bis die Lit-Bausteine gezeichnet sind */
    if (halt) mainEl.style.minHeight = halt + "px";
    const at = this._animSave(kk);  /* Stand der laufenden Bewegung (Flüsse, Wolken …), sonst beginnt sie bei jedem neuen Wert von vorn */
    try { this._render0(); this._fundApply(sr0); try { this._kdApply(sr0); } catch (_) { /* Kopf-Szene vor dem Zurückscrollen, sonst ändert sie danach die Höhe und die Seite wandert (2026.12.2n54) */ } this._kontaktLeiste(); if (sr0) { sr0.querySelectorAll("img[data-keep]").forEach((i) => { const o = keep[i.getAttribute("src")]; if (o && o !== i) i.replaceWith(o); }); sr0.querySelectorAll("#main [data-kk]").forEach((n) => { const o = kk[n.dataset.kk]; if (o && o !== n && !n.contains(o) && (!n.hasAttribute("data-ks") || this._kkSync(o, n))) n.replaceWith(o); }); this._animLoad(at); this._visObs(); if (this._nxKopfKurz) this._nxKopfKurz(sr0); if (this._saiDeco) this._saiDeco(sr0); this._msn(); if (this._hzAnimRun) this._hzAnimRun(); } } catch (err) { console.error("fenster_heizung render", err); try { this._errJs(err, "Neuaufbau"); } catch (_) { /* nie stören */ } if (this._toast && Date.now() - (this._errT || 0) > 4000) { this._errT = Date.now(); this._toast("Anzeigefehler: " + (err && err.message || err)); } return; }
    { const k = id + "|" + (this._efT || "") + "|" + (this._efPr ? this._efPr.range : ""); this._scGleich = k === this._scKey; if (sc && sy > 0 && k === this._scKey && Math.abs(sc.scrollTop - sy) > 2) { try { sc.scrollTop = Math.min(sy, Math.max(0, sc.scrollHeight - sc.clientHeight)); } catch (_) { /* egal */ } } this._scKey = k; }  /* gleiche Seite: alte Position zurück */
    if (halt) this._n2Halt(mainEl, sc, this._scGleich ? sy : 0);
    if (sr0) sr0.querySelectorAll(HS).forEach((e, n) => { const v = hsx[e.className.split(" ")[0] + "|" + n]; if (v) e.scrollLeft = v; });
    if (sr0) sr0.querySelectorAll(VS).forEach((e, n) => { const v = vsx[e.className.split(" ")[0] + "|" + n]; if (v) e.scrollTop = v; });
    if (this._grKatApply && sr0) this._grKatApply(sr0); if (this._grFit && sr0) this._grFit(sr0); if (this._grMarkDraw && sr0) this._grMarkDraw(sr0); if (this._grMeasDraw && sr0) this._grMeasDraw(sr0); if (this._grBelDraw && sr0) this._grBelDraw(sr0); if (this._grZrDraw && sr0) this._grZrDraw(sr0); if (this._grWlDraw && sr0) this._grWlDraw(sr0); if (this._grLnDraw && sr0) this._grLnDraw(sr0); if (this._grSchDraw && sr0) this._grSchDraw(sr0); if (this._grGdDraw && sr0) this._grGdDraw(sr0); if (this._grSlDraw && sr0) this._grSlDraw(sr0); if (this._grVbDraw && sr0) this._grVbDraw(sr0);
    if (kqv && sr0) { const q = sr0.querySelector(".grkq"); if (q) { q.value = kqv; q.dispatchEvent(new Event("input", { bubbles: true })); if (kqf) q.focus(); sr0.querySelectorAll(VS).forEach((e, n) => { const v = vsx[e.className.split(" ")[0] + "|" + n]; if (v) e.scrollTop = v; }); } }
    if (mrqf && sr0) { const q = sr0.querySelector(".mrq"); if (q) { q.focus(); try { q.setSelectionRange(q.value.length, q.value.length); } catch (_) { /* Typ ohne Auswahl */ } } }
    this._dkApply(sr0 && sr0.getElementById("main"));
    try { this._n2Sync(); } catch (e) { console.error("[next2] Router", e); }
    try { if (this._mdState().loaded) this._n2Leiste(); } catch (e) { console.error("[next2] Seitenleiste", e); }
    try { if (this._n2H() && this._mdState().loaded) this._n2ReiterLernen(); if (this._n2HNach) this._n2HNach(); } catch (_) { /* Suche: Reiter merken */ }
    try { this._kdApply(sr0); } catch (_) { /* Kopf-Szene (next) ist nur Schmuck */ }
    this._umfDot();
    const nb = sr0 && sr0.querySelector(".mbar"); if (!nb) { this._mbId = id; return; }
    if (this._mbId !== id || x == null) {
      const t = nb.querySelector(".mtab.sel"); if (t) nb.scrollLeft = Math.max(0, t.offsetLeft - (nb.clientWidth - t.offsetWidth) / 2);
    } else nb.scrollLeft = x;
    this._mbId = id;
  }
  _render0() {
    if (!this._hass || this._dragging) return;
    const sr = this.shadowRoot;
    if (!this._built) { this._build(); }
    if (this._feNew) this._feShow();   /* Hinweis „Update installiert“ liegt außerhalb von #main und bleibt beim Neuaufbau stehen */
    const bg = getComputedStyle(this).backgroundColor.match(/\d+/g) || [15, 20, 25];
    this.style.colorScheme = (0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2]) < 140 ? "dark" : "light";
    this._applyLook();
    if (this._blOn()) { this._blRender(); return; }  /* Testversion ohne Freigabe (Max sofort, Sponsor nach 3 Tagen): nur der Weg zurück zur stabilen Version */
    if (this._loOpen && this._tmOn() && true && this._spnS().active) { this._lgRender(); return; }  /* Sponsor-Lounge im Tablet-Rahmen (neue Optik) */
    if (this._tmOn()) { this._tmRender(); return; }
    if (this._igOpen && this._admin()) { this._igRender(); this._n2SonderWrap("store"); return; }
    if (this._ortOpen && this._admin()) { this._ortRender(); this._n2SonderWrap("ort"); return; }
    if (this._labOpen && this._admin()) { this._labRender(); this._n2SonderWrap("labs"); return; }
    if (this._stOpen && this._admin()) { this._stRender(); return; }
    if (this._loOpen) { this._lgRender(); this._n2SonderWrap("lounge"); return; }
    if (this._mdActive() !== "fh") { this._mdRender(); return; }
    const rooms = this._collect(), edit = this._edit, adm = this._admin();
    const sum = (sc, k) => rooms.reduce((a, r) => a + (r.sc[sc]?.[k] || 0), 0);
    const paused = rooms.filter((r) => r.mode === "heizung_pausiert").length;
    const fset = new Set(rooms.map((r) => r.fuel || "erdgas")), F = fset.size === 1 ? FUELS[[...fset][0]] : MIXED, mixed = fset.size > 1;
    const amt = (sc) => (mixed ? sum(sc, "kwh") : sum(sc, "gas"));
    const dateStr = new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    const tiles = [["day", "today", "Heute", "var(--teal)"], ["month", "month", "Monat", "#60a5fa"], ["year", "year", "Jahr", "#a78bfa"], ["total", "total", "Gesamt", "#f472b6"]];
    const content = {
      hero: () => (this._s2Modkopf("Fenster & Heizung", `Heute ${F.short} gespart (geschätzt) · ${dateStr}`, this._s2Chip(`${paused} von ${rooms.length} ${rooms.length === 1 ? "Raum" : "Räumen"} pausiert`, paused ? "ok" : "mut"), [
        this._s2Kz("Pausiert", num(sum("day", "min")), "Min.", "heute", null, ""),
        this._s2Kz("Wärme", num(sum("day", "kwh"), 1), "kWh", "heute", null, ""),
        ...(this._msList().length ? [this._s2Kz("Messräume", String(this._msList().length), "", this._msList().length === 1 ? "Raum" : "Räume", null, "")] : []),
      ], `${this._wx()}<div class="s2pills">${this._saiChip()}${this._sum().active ? `<span class="chip sum">${ic("sun", 16)}Sommermodus${this._sum().out != null ? ` · ${num(this._sum().out, 1)} °C draußen` : ""}</span>` : ""}${(() => { const a = this._wxAdj(); return a && a.d ? `<span class="chip">${ic(a.fr ? "snow" : "partly", 16)}Wetter-Anpassung ${a.d > 0 ? "+" : "−"}${num(Math.abs(a.d), 1)} °C</span>` : ""; })()}${this._pvChip()}</div>`, `<div class="s2big"><b>${num(amt("day"), 2)}<i>${F.label}</i></b></div>`, "fh")),
      presence: () => this._presenceCard(),
      pv: () => this._pvBlock(),
      tiles: () => `<div class="tiles">${tiles.map(([sc, ico, lab, col]) => `<div class="tile" style="--a:${col}">
        <div class="t">${ic(ico, 17)}${lab}</div><div class="v">${num(sum(sc, "min"))}<small>Min.</small></div>
        <div class="g">${ic("flame", 14)}${num(amt(sc), 2)} ${unitOf(F)}</div></div>`).join("")}</div>`,
      chart: () => `<div class="card"><h2>${ic("clock", 18)}Pausenzeit pro Tag · letzte 14 Tage</h2>${this._chart(rooms)}
        <div class="legend">${[...rooms].sort((a, b) => a.ci - b.ci).map((r) => `<span><i style="background:${r.color}"></i>${esc(r.name)}</span>`).join("")}</div></div>`,
      rooms: () => this._lfLocCard() + this._groupsHtml(rooms),
    };
    // Reihenfolge der Räume im Diagramm = Reihenfolge der Farben, deshalb nach Farbe
    const chartRooms = [...rooms].sort((a, b) => a.ci - b.ci);
    content.chart = () => `<div class="card"><h2>${ic("clock", 18)}Pausenzeit pro Tag · letzte 14 Tage</h2>${this._chart(chartRooms)}
        <div class="legend">${chartRooms.map((r) => `<span><i style="background:${r.color}"></i>${esc(r.name)}</span>`).join("")}</div></div>`;
    const n2fh = rooms.length && this._n2FhAn && this._n2FhAn() ? this._n2FhPage({ rooms, sum, amt, F, paused, adm }) : "";   /* next2 N4.4a: Schablone */
    const blocks = n2fh ? n2fh : rooms.length ? this._blockOrder().map((id) => (!content[id]() && !edit ? "" : `<section class="blk ${edit ? "editing" : ""}" data-sort="block" data-id="${id}">
        ${edit ? `<div class="etag"><span class="grip" data-handle title="Verschieben">${ic("grip", 18)}</span>${BLOCKS[id]}</div>` : ""}${content[id]()}</section>`)).join("")
      : `<div class="card empty">${this._rkOn() ? `<div class="rk2empty">${this._rkArt("wohnen", { k: "ok", col: "#2dd4bf", open: [], tilt: [], anyOpen: 0, act: null, heating: false, t0: null, night: false, lfs: [] })}</div>` : ""}${this._msList().length ? "Noch keine Räume mit Heizung eingerichtet." : "Noch keine Räume eingerichtet."}<br>${adm ? `<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px"><button class="btn2 pri" data-act="wz" style="flex:none;padding:12px 22px">${ic("tools", 16)} Einrichtungsassistent starten</button><button class="btn2" data-act="msxadd" style="flex:none;padding:12px 22px">${ic("plus", 16)} Raum hinzufügen</button></div>` : "Ein Administrator kann die Einrichtung starten."}</div>${this._lfLocCard()}${this._msSection()}`;
    sr.getElementById("main").innerHTML = `
      <div class="bar${this._narrow ? " nar" : ""}">${this._narrow ? `<button class="ib0" data-act="menu" aria-label="Menü">${ic("menu", 24)}</button>` : ""}
        <div class="brand"><img class="blogo" src="${ICON_URL}" alt="" draggable="false"><div><em class="pn">${esc(PRODUCT)}</em><b><i class="mn">Modul 1 – </i>Fenster &amp; Heizung</b><span>${this._mvChip("fh")}<em class="tag">Smarte Fenster- und Heizungssteuerung</em>${this._verTag()}</span></div></div>
        ${this._barR(`${this._tmBtn()}${this._spnBtn()}${this._labBtn()}${this._stoBtn()}${adm ? `<button class="pillbtn" data-act="mdst" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>` : ""}${adm ? (edit ? `<button class="pillbtn pri" data-act="done">${ic("check", 16)}<span class="bl">Fertig</span></button>` : `<button class="pillbtn" data-act="edit">${ic("pencil", 16)}<span class="bl">Anpassen</span></button>`) : ""}`, "fh")}</div>
      ${this._mdBar()}<div class="wrap">${edit ? "" : this._mvPop("fh")}${edit ? `<div class="banner">${ic("grip", 18)}<div>Ziehe Karten und Bereiche an den Griffen, um sie zu verschieben. Tippe auf ein Raumbild oder Raumsymbol, um Raumtyp, Symbol, Farbe und Foto zu ändern. Unter „Darstellung“ stellst du Akzentfarbe und Wetter ein.</div></div>` : ""}
        ${!edit ? this._updBanner() : ""}${!edit ? this._tmHint() : ""}${!edit ? this._labCards("fh") : ""}${blocks}${rooms.length ? `<div class="note">${mixed ? "Bei gemischten Brennstoffen wird die Ersparnis als Heizenergie in kWh gezeigt. Sie ist eine grobe Schätzung." : "Die " + F.noun + " ist eine grobe Schätzung. Die echte Ersparnis liegt etwas darunter."}</div>` : ""}</div>`;
  }

  /* ================= Modul 1: Messraum (Raum nur mit Temperatur und Luftfeuchte, steuert nichts) =================
     Gespeichert im Layout unter "mess" (für alle Nutzer, in Sicherungen enthalten). Symbol, Farbe und Foto wie bei
     Heizungsräumen unter layout.icons/colors/photos mit der Messraum-ID. "parts" hält die Bausteine des Raums
     (heute nur "mess"), damit später Räume aus Bausteinen (Heizung, Fenster, Luft, Messen) möglich sind. */
  _msList() {
    const L = this._cfg.layout || {}, cc = L.colors || {}, n0 = this._collect0 ? this._collect0().length : 0;
    return (Array.isArray(L.mess) ? L.mess : []).map((m, i) => ({ ...MS_DEF, ...m, color: HEX.test(cc[m.id] || "") ? cc[m.id] : COLORS[(n0 + i) % COLORS.length], ms: true }));
  }
  /* Rettung: Messräume, die im Layout fehlen, aber in einer automatischen Sicherung stehen (fenster_heizung/mess_rescue_get) */
  _msRescueLoad() {
    this._hass.callWS({ type: "fenster_heizung/mess_rescue_get" }).then((r) => { this._msRes = r && r.names && r.names.length ? r : null; this._render(); }).catch(() => { this._msRes = null; });
  }
  _msRescueBox() {
    const R = this._msRes; if (!R || !this._admin()) return "";
    const d = R.ts ? new Date(R.ts).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
    const n = R.names.length, one = n === 1;
    const opt = (act, cls, label, text) => `<div><button class="btn2${cls}" data-act="${act}">${label}</button><span>${text}</span></div>`;
    return `<div class="card msres"><div class="mshead"><span class="gico">${ic("alert", 18)}</span><div><b>${one ? "Ein Messraum fehlt" : `${n} Messräume fehlen`}</b><span>${esc(R.names.join(", "))} ${one ? "steht" : "stehen"} noch in der automatischen Sicherung${d ? ` vom ${esc(d)}` : ""}.</span></div></div>
      <div class="msopts">${opt("msxrescue", " pri", `${ic("check", 16)} Zurückholen`, `Legt ${one ? "den Raum" : `die ${n} Räume`} wieder an, mit Symbol, Farbe und Foto. Alles andere bleibt, wie es ist.`)}${opt("msxrescueno", "", "Später", "Ändert nichts. Der Hinweis kommt beim nächsten Laden wieder.")}${opt("msxrescuenever", "", "Nicht mehr fragen", `Ändert nichts an deinen Räumen. Für ${one ? "diesen Raum" : `diese ${n} Räume`} kommt der Hinweis nicht mehr. Fehlt später ein anderer Raum, wird wieder gewarnt.`)}</div></div>`;
  }
  _msSection() {
    const L = this._msList(); if (!L.length) return this._msRescueBox();
    return `${this._msRescueBox()}<div class="msh"><span class="gico">${ic("thermo", 18)}</span><div><b>Messräume</b><span>${L.length} ${L.length === 1 ? "Raum" : "Räume"} · nur Temperatur und Luftfeuchte, es wird nichts gesteuert</span></div></div>
      <div class="rooms msg">${L.map((m) => this._msCard(m)).join("")}</div>`;
  }
  /* ================= Modul 1: Luftentfeuchter =================
     Schritt 1 Gerät und Regelung, Schritt 2 tägliche Standortbestätigung, Schritt 3 „Hierher stellen“ und mehrere Geräte,
     Schritt 4 Vorziehen bei PV-Überschuss oder günstigem Strom, Statistik und Meldungen, Schritt 5 NFC-Tag am Stellplatz. Regelung im Backend (entfeuchter.py).
     Oberfläche ohne Aufklappmenüs: Kacheln, Tasten, Zahlen mit Minus und Plus. Geräte-ID in data-d. */
  _lf() {
    const D = this._lfD;
    if ((!D || Date.now() - D.ts > 20000) && !this._lfBusy && this._hass) {
      this._lfBusy = true;
      this._hass.callWS({ type: "fenster_heizung/lf_get" }).then((r) => { this._lfD = { ...(r || {}), ts: Date.now() }; this._lfBusy = false; this._render(); const ae = this.shadowRoot && this.shadowRoot.activeElement; if (this._modal && /^lf/.test(this._modal.type) && !(ae && ae.tagName === "INPUT")) this._renderModal(); })
        .catch(() => { this._lfD = { cfg: { devs: [] }, devs: {}, rooms: [], ts: Date.now(), err: true }; this._lfBusy = false; });
    }
    return D || null;
  }
  /* Eingerichtete Geräte mit ihrem Zustand: [{ ...Einstellungen, S: { loc, off_day, live, ask, hist, stats } }] */
  _lfDevs() { const D = this._lf(); if (!D || !D.cfg) return []; return (D.cfg.devs || []).filter((d) => d.ent).map((d) => ({ ...d, S: (D.devs || {})[d.id] || { live: {}, ask: {}, hist: [], stats: {} } })); }
  /* Standort-Karte (Schritt 2): je Gerät ohne Standort oder ab der Uhrzeit der Abfrage, bis der Tag bestätigt ist */
  _lfLocCard() { return this._lfDevs().map((d) => this._lfLocCard1(d)).join(""); }
  /* ================= Gemeinsame Grafik-Bibliothek (HD-Symbolsatz) =================
     Ein Symbolsatz für Modul 1, 3, 4 und 19 (Konzepte „Neue Optik“). Alle Symbole im Raster 64 × 64,
     Licht von oben links, weiche Verläufe, Glanzkante und Bodenschatten. Gleiche Farben in hell und dunkel,
     nur Schatten und Rand passen sich über CSS-Variablen an (--gx-sh, --gx-rim).
     Aufruf:  this._gx("washer", 48)                  Symbol als <svg>
              this._gx("battery", 48, { lvl: 35 })    Zustände: on (aktiv/läuft), lvl (0–100), t (Text im Display)
              this._gxRing("washer", { pv: .6, bat: .25, net: .15 }, 72)   Herkunfts-Ring am Bild (Modul 4/19)
              this._gxPct({ pv: .6, bat: .25, net: .15 })                   Prozentzeile unter dem Bild (Modul 4)
              this._gxRest(runs, minuten)             „noch ~ Min.“ erst ab 3 gelernten Läufen (Modul 4)
              this._gxAlt("waschmaschine")            alter Bildname (Modul 19, Modul 4, Raumsymbole) → neues Symbol
     Die Schalter „wie bisher“ (classic, keep19) sind mit N6.2a entfernt. */
  _gxLib() {
    const K = this.constructor;
    if (K._GX) return K._GX;
    const st = (s) => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("");
    const lg = (id, s, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st(s)}</linearGradient>`;
    const rg = (id, s, cx = .35, cy = .3, r = .85) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${st(s)}</radialGradient>`;
    const sh = (rx = 21, cy = 58.5) => `<ellipse cx="32" cy="${cy}" rx="${rx}" ry="3.2" fill="var(--gx-sh,#000)" opacity=".22"/>`;
    const gl = (d) => `<path d="${d}" fill="#fff" opacity=".32"/>`;
    /* Wiederkehrende Materialien */
    const M = {
      white: [[0, "#ffffff"], [.55, "#eef2f6"], [1, "#c9d3de"]],
      steel: [[0, "#f1f5f9"], [.5, "#cbd5e1"], [1, "#8a99ab"]],
      dark: [[0, "#4b5563"], [.5, "#2b333d"], [1, "#151a20"]],
      glass: [[0, "#bae6fd"], [.5, "#38bdf8"], [1, "#0369a1"]],
      water: [[0, "#7dd3fc"], [1, "#0284c7"]],
      pv: [[0, "#3b5bdb"], [.6, "#1e3a8a"], [1, "#0f1f4d"]],
      gold: [[0, "#fff3b0"], [.45, "#fbbf24"], [1, "#b45309"]],
      fire: [[0, "#fde047"], [.45, "#fb923c"], [1, "#dc2626"]],
      green: [[0, "#86efac"], [.5, "#22c55e"], [1, "#15803d"]],
      teal: [[0, "#5eead4"], [.5, "#14b8a6"], [1, "#0f766e"]],
      red: [[0, "#fca5a5"], [.5, "#ef4444"], [1, "#991b1b"]],
      wood: [[0, "#e0a96d"], [1, "#8a5a2b"]],
    };
    /* Gerätegehäuse (Waschmaschine, Trockner, Spülmaschine): Körper, Bedienleiste, Glanz */
    const body = (q, x = 14, y = 6, w = 36, h = 50) => lg(q("b"), M.white, 0, 0, 1, 1) + sh(19) +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
      `<rect x="${x}" y="${y}" width="${w}" height="10" rx="6" fill="#e2e8f0"/><rect x="${x}" y="${y + 9}" width="${w}" height="1.2" fill="#94a3b8" opacity=".6"/>` +
      gl(`M${x + 3} ${y + 12} h4 v${h - 16} a3 3 0 0 1 -4 -3z`);
    const L = {
      windowOpen: { n: "Fenster offen", g: 1, f: (q) => lg(q("f"), M.white, 0, 0, 1, 1) + lg(q("g"), [[0, "#e0f2fe"], [.4, "#7dd3fc"], [1, "#0ea5e9"]], 0, 0, .6, 1) + lg(q("s"), [[0, "#bae6fd"], [1, "#38bdf8"]], 0, 0, 1, 0) + sh(22) +
        `<rect x="8" y="5" width="30" height="49" rx="4" fill="url(#${q("f")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<rect x="12" y="9" width="22" height="41" rx="2" fill="#0b2536" opacity=".85"/>` +
        `<path d="M38 7 L56 12 V48 L38 53z" fill="url(#${q("f")})" stroke="#94a3b8" stroke-opacity=".7"/><path d="M41 12 L53 15.5 V44.5 L41 48z" fill="url(#${q("s")})"/>` + gl("M41 12 L46 13.4 L41 24z") +
        `<path d="M15 22 q6 -4 11 0 t11 0 M15 31 q6 -4 11 0 t11 0 M15 40 q6 -4 11 0" fill="none" stroke="#5eead4" stroke-width="2.4" stroke-linecap="round"/>` +
        `<rect x="5" y="54" width="54" height="4" rx="2" fill="#cbd5e1"/>` },
      /* ---------- Energie (Modul 3 und 19) ---------- */
      sun: { n: "Sonne", g: 2, f: (q) => rg(q("c"), [[0, "#fffbeb"], [.35, "#fde047"], [1, "#f59e0b"]], .4, .35, .75) + lg(q("r"), [[0, "#fbbf24"], [1, "#f97316"]]) + rg(q("a"), [[0, "#fde047", .45], [1, "#fde047", 0]], .5, .5, .5) +
        `<circle cx="32" cy="31" r="29" fill="url(#${q("a")})"/>` +
        Array.from({ length: 12 }, (_, i) => `<path d="M32 2.5 L35 11 H29z" fill="url(#${q("r")})" transform="rotate(${i * 30} 32 31)"/>`).join("") +
        `<circle cx="32" cy="31" r="15" fill="url(#${q("c")})"/>` + gl("M21 25 a12 12 0 0 1 9 -8 a10 10 0 0 0 -6 10z") },
      battery: { n: "Akku", g: 2, f: (q, o) => { const v = Math.max(0, Math.min(100, o.lvl != null ? o.lvl : 72)); const c = v < 15 ? M.red : [[0, "#c4b5fd"], [.5, "#8b5cf6"], [1, "#5b21b6"]];
        return lg(q("b"), M.white, 0, 0, 1, 1) + lg(q("l"), c, 0, 0, 1, 0) + sh(15) +
        `<rect x="26" y="3" width="12" height="5" rx="2" fill="#94a3b8"/><rect x="17" y="6.5" width="30" height="50" rx="7" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<rect x="21.5" y="12" width="21" height="39.5" rx="4" fill="#1e1b4b"/><rect x="23" y="${13.5 + 36.5 * (1 - v / 100)}" width="18" height="${36.5 * v / 100}" rx="2.8" fill="url(#${q("l")})"/>` +
        `<path d="M34 20 L27 32 H32 L30 42 L37 29 H32z" fill="#fff" opacity=".95"/>` + gl("M20 11 a4 4 0 0 1 3 -3 v46 a4 4 0 0 1 -3 -3z"); } },
      house: { n: "Haus", g: 2, f: (q, o) => lg(q("w"), [[0, "#5eead4"], [1, "#0d9488"]], 0, 0, 1, 1) + lg(q("r"), [[0, "#2dd4bf"], [1, "#0f766e"]], 0, 0, 1, 1) + lg(q("l"), [[0, "#fef9c3"], [1, "#fbbf24"]]) + sh(24) +
        `<rect x="12" y="29" width="40" height="27" fill="url(#${q("w")})"/><path d="M4 33 L32 7 L60 33 L55 35.5 L32 14.5 L9 35.5z" fill="url(#${q("r")})"/>` + gl("M32 7 L4 33 L9 35.5 L32 14.5z") +
        `<path d="M12 31 L32 13 L52 31 V34 L32 16 L12 34z" fill="#134e4a" opacity=".25"/>` +
        `<path d="M34 18 L28.5 27 H32 L30.5 33 L36 24.5 H32.5z" fill="url(#${q("l")})"/>` +
        `<rect x="27" y="40" width="10" height="16" rx="1.5" fill="#134e4a"/><circle cx="35" cy="48.5" r="1" fill="#fde68a"/>` +
        `<rect x="16" y="38" width="8" height="8" rx="1.5" fill="${o.on === false ? "#ccfbf1" : `url(#${q("l")})`}"/><rect x="40" y="38" width="8" height="8" rx="1.5" fill="${o.on === false ? "#ccfbf1" : `url(#${q("l")})`}"/>` },
      /* Modul 19 v0.7 (Konzept D2): weitere Haus-Bilder für die Mitte. Fenster leuchten nur, wenn o.on nicht false ist (abends). */
      houseGarage: { n: "Haus mit Garage", g: 2, f: (q, o) => { const win = o.on === false ? "#ccfbf1" : `url(#${q("l")})`;
        return lg(q("w"), [[0, "#5eead4"], [1, "#0d9488"]], 0, 0, 1, 1) + lg(q("r"), [[0, "#2dd4bf"], [1, "#0f766e"]], 0, 0, 1, 1) + lg(q("l"), [[0, "#fef9c3"], [1, "#fbbf24"]]) + lg(q("g"), [[0, "#99f6e4"], [1, "#14b8a6"]], 0, 0, 1, 1) + sh(28) +
        `<rect x="38" y="35" width="22" height="21" fill="url(#${q("g")})"/><path d="M36 36 L49 28 L62 36 L60 37.5 L49 30.8 L38 37.5z" fill="url(#${q("r")})"/>` +
        `<rect x="41" y="40" width="16" height="16" rx="1" fill="#134e4a"/>` + [43.5, 47, 50.5].map((y) => `<rect x="42" y="${y}" width="14" height="1.6" rx=".8" fill="#5eead4" opacity=".55"/>`).join("") +
        `<rect x="6" y="29" width="32" height="27" fill="url(#${q("w")})"/><path d="M1 32 L22 10 L43 32 L39 34 L22 16.5 L5 34z" fill="url(#${q("r")})"/>` + gl("M22 10 L1 32 L5 34 L22 16.5z") +
        `<path d="M6 31 L22 15 L38 31 V34 L22 18 L6 34z" fill="#134e4a" opacity=".25"/><path d="M24 18.5 L19.5 26 H22.5 L21 31 L25.5 24 H22.5z" fill="url(#${q("l")})"/>` +
        `<rect x="18" y="42" width="8" height="14" rx="1.2" fill="#134e4a"/><circle cx="24.4" cy="49.5" r=".9" fill="#fde68a"/>` +
        `<rect x="9" y="38" width="7" height="7" rx="1.2" fill="${win}"/><rect x="28" y="38" width="7" height="7" rx="1.2" fill="${win}"/>`; } },
      car: { n: "Auto", g: 2, f: (q, o) => lg(q("b"), M.teal, 0, 0, 0, 1) + lg(q("g"), [[0, "#e0f2fe"], [1, "#7dd3fc"]], 0, 0, 1, 1) + rg(q("w"), M.steel, .5, .5, .6) + sh(27, 55) +
        `<path d="M32 2 L28.5 8.5 H31.5 L30 13.5 L35 6.5 H32z" fill="#facc15"/>` +
        `<path d="M4 42 L7 32 C8 29 10 28 13 27.5 L20 18 C22 15.5 24.5 14.5 28 14.5 H40 C43 14.5 45 15.5 47 18 L53 27 C57 28 60 30 60 34 V42 a3 3 0 0 1 -3 3 H7 a3 3 0 0 1 -3 -3z" fill="url(#${q("b")})"/>` +
        `<path d="M15 27.5 L21.5 19 C23 17.4 24.5 17 27 17 H31 V27.5z M34 17 H40 C42 17 43.5 17.6 45 19.5 L50 27.5 H34z" fill="url(#${q("g")})"/>` + gl("M7 33 C9 30 12 29 16 29 H58 C58 31 57 31.5 56 31.5 H8z") +
        `<rect x="5" y="35" width="5" height="3" rx="1.5" fill="#fef9c3"/><rect x="55" y="35" width="5" height="3" rx="1.5" fill="#fca5a5"/>` +
        [17, 47].map((x) => `<circle cx="${x}" cy="45" r="8.5" fill="#111827"/><circle cx="${x}" cy="45" r="4.8" fill="url(#${q("w")})"/>`).join("") +
        (o.on ? `<circle cx="32" cy="36" r="4.5" fill="#22c55e" stroke="#fff" stroke-width="1.2"/>` : "") },
      heatpump: { n: "Wärmepumpe", g: 2, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + rg(q("f"), [[0, "#334155"], [1, "#0f172a"]], .5, .5, .6) + sh(25) +
        `<rect x="5" y="10" width="54" height="42" rx="6" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<circle cx="25" cy="31" r="16" fill="url(#${q("f")})"/>` +
        [0, 120, 240].map((a) => `<path d="M25 31 C23 25 25 20 30 18 C30 23 28 27 25 31z" fill="#94a3b8" transform="rotate(${a + (o.on ? 20 : 0)} 25 31)"/>`).join("") +
        `<circle cx="25" cy="31" r="16" fill="none" stroke="#cbd5e1" stroke-width="1.4"/>` + [-8, -3, 2, 7].map((d) => `<path d="M${25 - 15.5} ${31 + d} H${25 + 15.5}" stroke="#cbd5e1" stroke-width=".6" opacity=".7"/>`).join("") +
        `<rect x="45" y="18" width="9" height="4" rx="1.5" fill="#cbd5e1"/><circle cx="49.5" cy="44" r="2" fill="${o.on ? "#22c55e" : "#94a3b8"}"/><rect x="10" y="52" width="6" height="4" fill="#64748b"/><rect x="48" y="52" width="6" height="4" fill="#64748b"/>` },
      /* Neu 2026.12.3n48: Bilder für die Modulleiste (Energie-Übersicht, Hausfluss, Musik) */
      energyMix: { n: "Energie-Übersicht", g: 2, f: (q) => rg(q("c"), [[0, "#334155"], [1, "#0f172a"]], .4, .35, .9) + lg(q("b"), [[0, "#fef08a"], [.5, "#facc15"], [1, "#ca8a04"]], 0, 0, 1, 1) + sh(18) +
        `<circle cx="32" cy="32" r="23" fill="url(#${q("c")})"/><g fill="none" stroke-width="7" stroke-linecap="butt"><path d="M32 13a19 19 0 0 1 17.8 25.6" stroke="#fbbf24"/><path d="M48.6 41.9A19 19 0 0 1 20.4 47" stroke="#a78bfa"/><path d="M17.6 44.2A19 19 0 0 1 30.2 13.1" stroke="#f87171"/></g>` +
        `<path d="M34.5 20 L24 35 H31 L29 45 L40 30 H33z" fill="url(#${q("b")})" stroke="#a16207" stroke-width=".9" stroke-linejoin="round"/>` + gl("M15 26a18 18 0 0 1 12-12.5l1 3a15 15 0 0 0-10 10.5z") },
      labs: { n: "Labs", g: 5, f: (q) => lg(q("g"), M.glass, 0, 0, 1, 1) + lg(q("l"), [[0, "#a7f3d0"], [.5, "#34d399"], [1, "#059669"]]) + sh(16) +
        `<path d="M25 6 h14 v4 h-2 v13 l13 23 a5 5 0 0 1 -4.4 7.4 H18.4 a5 5 0 0 1 -4.4 -7.4 l13 -23 V10 h-2z" fill="#e0f2fe" fill-opacity=".55" stroke="#94a3b8" stroke-width="1.4" stroke-linejoin="round"/>` +
        `<path d="M20.5 38 h23 l6.5 11.5 a3 3 0 0 1 -2.6 4.5 H16.6 a3 3 0 0 1 -2.6 -4.5z" fill="url(#${q("l")})"/><circle cx="28" cy="45" r="2.4" fill="#ecfdf5" opacity=".85"/><circle cx="36" cy="48.5" r="1.6" fill="#ecfdf5" opacity=".7"/><circle cx="33" cy="31" r="1.8" fill="#a7f3d0"/><circle cx="30" cy="24" r="1.2" fill="#a7f3d0" opacity=".8"/>` + gl("M29 12 h2 v12 l-8 14 h-2.6 l8.6 -15z") },
      store: { n: "Store", g: 5, f: (q) => lg(q("w"), M.white, 0, 0, 1, 1) + lg(q("r"), [[0, "#5eead4"], [.5, "#14b8a6"], [1, "#0f766e"]]) + lg(q("d"), M.glass, 0, 0, 1, 1) + sh(22) +
        `<rect x="12" y="26" width="40" height="29" rx="3" fill="url(#${q("w")})" stroke="#94a3b8" stroke-opacity=".6"/>` +
        `<path d="M8 14 l4 -7 h40 l4 7 v6 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0z" fill="url(#${q("r")})"/>` +
        `<path d="M20 14 v6 a6 6 0 0 1 -12 0 v-6z M44 14 v6 a6 6 0 0 1 -12 0 v-6z" fill="#fff" opacity=".85"/><path d="M8 14 h48" stroke="#0f766e" stroke-width="1"/>` +
        `<rect x="17" y="32" width="14" height="12" rx="2" fill="url(#${q("d")})"/><rect x="36" y="32" width="11" height="23" rx="1.5" fill="#8a5a2b"/><circle cx="44" cy="44" r="1.2" fill="#fde68a"/>` + gl("M10 13 l3 -5 h6 l-3 5z") },
      bell: { n: "Meldungen", g: 5, f: (q) => lg(q("b"), M.gold, 0, 0, 1, 1) + sh(16) +
        `<path d="M32 6 a4 4 0 0 1 4 4 v1.6 a17 17 0 0 1 13 16.4 v10 l5 7 a2 2 0 0 1 -1.6 3.2 H11.6 a2 2 0 0 1 -1.6 -3.2 l5 -7 v-10 a17 17 0 0 1 13 -16.4 V10 a4 4 0 0 1 4 -4z" fill="url(#${q("b")})" stroke="#b45309" stroke-width="1.2" stroke-linejoin="round"/>` +
        `<path d="M25 51 a7 7 0 0 0 14 0z" fill="#92400e"/><rect x="12" y="44" width="40" height="3" rx="1.5" fill="#000" opacity=".12"/>` + gl("M24 20 a12 12 0 0 1 6-5 l1 3 a9 9 0 0 0-4.5 4z M19 26 h3 v14 h-3z") },
      flow: { n: "Hausfluss", g: 2, f: (q) => lg(q("w"), M.white, 0, 0, 1, 1) + lg(q("r"), [[0, "#f87171"], [1, "#b91c1c"]]) + sh(22) +
        `<g fill="none" stroke-width="4" stroke-linecap="round"><path d="M4 16 C14 16 16 30 24 32" stroke="#fbbf24"/><path d="M4 50 C14 50 16 38 24 36" stroke="#a78bfa"/><path d="M40 34 C48 34 52 26 60 26" stroke="#f87171"/><path d="M40 40 C48 40 52 48 60 48" stroke="#34d399"/></g>` +
        `<path d="M32 17 L46 29 V48 a2 2 0 0 1 -2 2 H20 a2 2 0 0 1 -2 -2 V29z" fill="url(#${q("w")})" stroke="#94a3b8" stroke-opacity=".6"/><path d="M14 31 L32 15 L50 31" fill="none" stroke="url(#${q("r")})" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<rect x="28" y="38" width="8" height="12" rx="1.5" fill="#8a5a2b"/><rect x="21" y="32" width="6" height="5" rx="1" fill="#7dd3fc"/><rect x="37" y="32" width="6" height="5" rx="1" fill="#7dd3fc"/><circle cx="4" cy="16" r="3" fill="#fbbf24"/><circle cx="4" cy="50" r="3" fill="#a78bfa"/>` },
      music: { n: "Musik", g: 4, f: (q) => lg(q("n"), [[0, "#f0abfc"], [.5, "#c026d3"], [1, "#701a75"]], 0, 0, 1, 1) + sh(18) +
        `<path d="M24 14 L50 8 V42" fill="none" stroke="url(#${q("n")})" stroke-width="5" stroke-linejoin="round"/><path d="M24 14 V48" fill="none" stroke="url(#${q("n")})" stroke-width="5"/><path d="M24 14 L50 8 V16 L24 22z" fill="url(#${q("n")})"/>` +
        `<ellipse cx="18" cy="49" rx="8" ry="6" transform="rotate(-20 18 49)" fill="url(#${q("n")})"/><ellipse cx="44" cy="43" rx="8" ry="6" transform="rotate(-20 44 43)" fill="url(#${q("n")})"/>` + gl("M13 46a6 5 -20 0 1 7-3.5l-1 1.6a4 3.4 -20 0 0-4.6 2.6z") + gl("M39 40a6 5 -20 0 1 7-3.5l-1 1.6a4 3.4 -20 0 0-4.6 2.6z") },
      boiler: { n: "Warmwasser", g: 2, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 0) + rg(q("g"), [[0, "#fdba74"], [.6, "#f97316"], [1, "#c2410c"]], .4, .35, .8) + sh(15) +
        `<rect x="18" y="4" width="28" height="52" rx="13" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/>` +
        `<path d="M18 17 a13 13 0 0 1 28 0 v3 H18z" fill="#1e3a5f"/>` +
        `<circle cx="32" cy="37" r="10" fill="url(#${q("g")})" stroke="#fff" stroke-width="1.6"/>` +
        `<text x="32" y="40.5" text-anchor="middle" font-size="9" font-weight="800" font-family="system-ui,sans-serif" fill="#fff">${o.t || "58°"}</text>` +
        `<rect x="22" y="56" width="4" height="3" rx="1" fill="#64748b"/><rect x="38" y="56" width="4" height="3" rx="1" fill="#64748b"/>` + gl("M21 18 a10 10 0 0 1 3 -8 v40 a10 10 0 0 1 -3 -5z") },
      price: { n: "Strompreis", g: 2, f: (q) => lg(q("t"), [[0, "#7dd3fc"], [.5, "#38bdf8"], [1, "#0369a1"]], 0, 0, 1, 1) + sh(16) +
        `<g transform="rotate(38 32 32)"><path d="M14 18 H44 L56 32 L44 46 H14 a4 4 0 0 1 -4 -4 V22 a4 4 0 0 1 4 -4z" fill="url(#${q("t")})"/>` +
        `<circle cx="45" cy="32" r="3.2" fill="#0c4a6e"/><text x="27" y="37.5" text-anchor="middle" font-size="14" font-weight="800" font-family="system-ui,sans-serif" fill="#0c4a6e">ct</text>` +
        gl("M14 18 H40 L36 22 H14 a4 4 0 0 0 -4 4 V22 a4 4 0 0 1 4 -4z") + `</g><circle cx="14" cy="14" r="4" fill="#0f172a"/>` },
      /* ---------- Geräte (Modul 4) ---------- */
      washer: { n: "Waschmaschine", g: 3, f: (q, o) => lg(q("w"), M.water) + lg(q("c"), M.steel, 0, 0, 1, 1) + rg(q("g"), [[0, "#bae6fd"], [.6, "#38bdf8"], [1, "#0369a1"]], .4, .35, .8) + body(q) +
        `<circle cx="20" cy="11" r="2" fill="${o.on ? "#22c55e" : "#94a3b8"}"/><rect x="34" y="9" width="12" height="4" rx="1.5" fill="#0f172a"/>` +
        `<circle cx="32" cy="35" r="14.5" fill="url(#${q("c")})"/><circle cx="32" cy="35" r="11" fill="url(#${q("g")})"/>` +
        (o.on ? `<path d="M21 37 q5.5 -4 11 0 t11 0 a11 11 0 0 1 -22 0z" fill="url(#${q("w")})"/><path d="M21 37 q5.5 -4 11 0 t11 0" fill="none" stroke="#e0f2fe" stroke-width="1.2" opacity=".8"/>` : "") +
        `<path d="M24.5 28 a9 9 0 0 1 7 -3.6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>` },
      pool: { n: "Pool / Pumpe", g: 3, f: (q) => lg(q("w"), [[0, "#67e8f9"], [1, "#0891b2"]]) + lg(q("r"), M.white) + lg(q("m"), M.steel, 0, 0, 1, 0) + sh(27, 57) +
        `<path d="M3 30 H61 L56 54 H8z" fill="url(#${q("r")})"/><path d="M7 32 H57 L53 51 H11z" fill="url(#${q("w")})"/>` +
        `<path d="M9 38 q6 -3 12 0 t12 0 t12 0 t10 0 M11 45 q6 -3 12 0 t12 0 t12 0" fill="none" stroke="#cffafe" stroke-width="1.8" stroke-linecap="round" opacity=".85"/>` +
        `<path d="M16 33 V13 a5 5 0 0 1 10 0 M24 33 V15 M38 33 V13 a5 5 0 0 1 10 0 M46 33 V15" fill="none" stroke="url(#${q("m")})" stroke-width="3" stroke-linecap="round"/>` },
      /* ---------- Startseite & Module (Konzept Startseite, Stufe 1) ---------- */
      weather: { n: "Wetter", g: 4, f: (q, o) => rg(q("s"), M.gold, .4, .35, .8) + lg(q("c"), [[0, "#ffffff"], [.6, "#e8eef5"], [1, "#a9b6c6"]]) + sh(20, 59) +
        `<g>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="39" y="3" width="3" height="6" rx="1.5" fill="#fbbf24" transform="rotate(${a} 40.5 19)"/>`).join("")}</g>` +
        `<circle cx="40.5" cy="19" r="10" fill="url(#${q("s")})"/>` +
        `<g fill="url(#${q("c")})"><circle cx="22" cy="40" r="10"/><circle cx="34" cy="33" r="13"/><circle cx="46" cy="41" r="9"/><rect x="12" y="40" width="43" height="13" rx="6.5"/></g>` +
        (o.frost ? `<g stroke="#38bdf8" stroke-width="2" stroke-linecap="round">${[[20, 46], [33, 47], [45, 46]].map(([x, y]) => `<path d="M${x} ${y - 4} v8 M${x - 3.5} ${y - 2} l7 4 M${x - 3.5} ${y + 2} l7 -4"/>`).join("")}</g>` : "") +
        gl("M14 40 a8 8 0 0 1 9 -8 a11 11 0 0 1 5 -6 a12 12 0 0 0 -8 12 a7 7 0 0 0 -6 2z") },
      fan: { n: "Lüftung", g: 4, f: (q, o) => lg(q("b"), M.white, 0, 0, 1, 1) + lg(q("v"), M.teal, 0, 0, 1, 1) + sh(20) +
        `<circle cx="32" cy="30" r="25" fill="url(#${q("b")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/><circle cx="32" cy="30" r="19.5" fill="#0f2a2e" opacity=".14"/>` +
        [20, 140, 260].map((a) => `<ellipse cx="32" cy="19.5" rx="5.8" ry="10.5" fill="url(#${q("v")})" transform="rotate(${a} 32 30)"/>`).join("") +
        `<circle cx="32" cy="30" r="4.6" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.2"/>` + gl("M11 24 a22 22 0 0 1 13 -16 a20 20 0 0 0 -10 18z") },
      shutter: { n: "Rollläden", g: 4, f: (q) => lg(q("f"), M.white, 0, 0, 1, 1) + lg(q("g"), [[0, "#e0f2fe"], [.5, "#7dd3fc"], [1, "#0ea5e9"]], 0, 0, .6, 1) + lg(q("s"), [[0, "#e2e8f0"], [1, "#94a3b8"]]) + sh(22) +
        `<rect x="10" y="7" width="44" height="47" rx="4" fill="url(#${q("f")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/><rect x="14" y="13" width="36" height="37" rx="2" fill="url(#${q("g")})"/>` +
        [0, 1, 2, 3, 4].map((i) => `<rect x="14" y="${13 + i * 4.8}" width="36" height="4.4" rx="1" fill="url(#${q("s")})"/><rect x="14" y="${16.6 + i * 4.8}" width="36" height=".8" fill="#64748b" opacity=".45"/>`).join("") +
        `<rect x="9" y="4" width="46" height="9" rx="3" fill="#cbd5e1"/><rect x="9" y="11.5" width="46" height="1.5" fill="#94a3b8"/><rect x="7" y="54" width="50" height="4" rx="2" fill="#cbd5e1"/>` +
        gl("M16 39 h6 l-8 9z") },
      garden: { n: "Garten", g: 4, f: (q) => lg(q("l"), M.green, 0, 0, 1, 1) + lg(q("e"), M.wood) + lg(q("w"), M.water) + sh(23, 58) +
        `<path d="M7 56 Q32 40 57 56z" fill="url(#${q("e")})"/><path d="M32 51 V24" stroke="#15803d" stroke-width="3.2" stroke-linecap="round"/>` +
        `<path d="M32 40 C19 40 12 32 12 22 C24 22 32 29 32 40z" fill="url(#${q("l")})"/><path d="M32 31 C43 31 51 23 51 11 C40 11 32 18 32 31z" fill="url(#${q("l")})"/>` +
        `<path d="M15 24 C20 25 26 29 30 36" fill="none" stroke="#166534" stroke-width="1.2" opacity=".6"/><path d="M49 13 C44 15 38 21 34 28" fill="none" stroke="#166534" stroke-width="1.2" opacity=".6"/>` +
        `<path d="M51 33 c-3.4 4.4 -4.6 6.6 -4.6 8.6 a4.6 4.6 0 0 0 9.2 0 c0 -2 -1.2 -4.2 -4.6 -8.6z" fill="url(#${q("w")})"/>` + gl("M14 23 C20 24 25 27 28 32 C22 31 16 28 14 23z") },
      wrench: { n: "Wartung", g: 4, f: (q) => lg(q("s"), M.steel, 0, 0, 1, 1) + sh(18) +
        `<mask id="${q("m")}"><rect width="64" height="64" fill="#fff"/><rect x="28.5" y="0" width="7" height="13" rx="1.5" fill="#000" transform="rotate(45 32 32)"/></mask>` +
        `<g transform="rotate(45 32 32)" mask="url(#${q("m")})"><circle cx="32" cy="12" r="11" fill="url(#${q("s")})" stroke="#64748b" stroke-opacity=".6"/><rect x="28" y="18" width="8" height="38" rx="4" fill="url(#${q("s")})" stroke="#64748b" stroke-opacity=".6"/><circle cx="32" cy="50" r="2" fill="#64748b"/></g>` +
        gl("M19 30 l12 -12 l2 2 l-12 12z") },
      shield: { n: "Alarm", g: 4, f: (q, o) => { const k = o.k || "ok", c = k === "bad" ? M.red : k === "off" ? M.steel : M.teal;
        return lg(q("s"), c, 0, 0, 1, 1) + sh(17) +
        `<path d="M32 5 L52 13 V30 C52 44 43 53 32 58 C21 53 12 44 12 30 V13z" fill="url(#${q("s")})"/>` +
        `<path d="M32 10 L47 16 V30 C47 41 40 48 32 52.5 C24 48 17 41 17 30 V16z" fill="#fff" opacity=".14"/>` +
        (k === "bad" ? `<path d="M32 21 v14" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/><circle cx="32" cy="43" r="2.6" fill="#fff"/>`
          : `<path d="M23.5 31 l6 6 l11.5 -13" stroke="#fff" stroke-width="4.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`) +
        gl("M15 15 L30 9 V12 L18 17 V30 C18 37 21 42 25 46 C18 42 15 36 15 30z"); } },
      modules: { n: "Module", g: 5, f: (q) => `<defs><linearGradient id="${q("m1")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdba74"/><stop offset="1" stop-color="#ea580c"/></linearGradient><linearGradient id="${q("m2")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde047"/><stop offset="1" stop-color="#ca8a04"/></linearGradient><linearGradient id="${q("m3")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#67e8f9"/><stop offset="1" stop-color="#0891b2"/></linearGradient><linearGradient id="${q("m4")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c4b5fd"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="20" ry="3.2" fill="#000" opacity=".22"/><rect x="10" y="9" width="20" height="20" rx="5" fill="url(#${q("m1")})"/><rect x="34" y="9" width="20" height="20" rx="5" fill="url(#${q("m2")})"/><rect x="10" y="33" width="20" height="20" rx="5" fill="url(#${q("m3")})"/><rect x="34" y="33" width="20" height="20" rx="5" fill="url(#${q("m4")})"/><g fill="#fff" opacity=".35"><rect x="12" y="11" width="16" height="5" rx="2.5"/><rect x="36" y="11" width="16" height="5" rx="2.5"/><rect x="12" y="35" width="16" height="5" rx="2.5"/><rect x="36" y="35" width="16" height="5" rx="2.5"/></g>` },
      star: { n: "Sponsor", g: 5, f: (q) => `<defs><linearGradient id="${q("st")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.45" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="19" ry="3.2" fill="#000" opacity=".22"/><path d="M32 6l7.6 15.4 17 2.5-12.3 12 2.9 16.9L32 44.8l-15.2 8 2.9-16.9-12.3-12 17-2.5z" fill="url(#${q("st")})" stroke="#92400e" stroke-width="1.5" stroke-linejoin="round"/><path d="M32 12l5 10.2 9 1.4" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
      tablet: { n: "Tablet", g: 5, f: (q) => `<defs><linearGradient id="${q("tb")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#475569"/><stop offset="1" stop-color="#0f172a"/></linearGradient><linearGradient id="${q("ts")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0c4a6e"/><stop offset="1" stop-color="#164e63"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="18" ry="3.2" fill="#000" opacity=".22"/><rect x="12" y="6" width="40" height="50" rx="7" fill="url(#${q("tb")})"/><rect x="16" y="11" width="32" height="38" rx="3" fill="url(#${q("ts")})"/><rect x="19" y="15" width="12" height="9" rx="2" fill="#fbbf24"/><rect x="33" y="15" width="12" height="9" rx="2" fill="#2dd4bf"/><rect x="19" y="27" width="26" height="9" rx="2" fill="#60a5fa"/><rect x="19" y="39" width="26" height="6" rx="2" fill="#a78bfa"/><circle cx="32" cy="52.5" r="1.6" fill="#94a3b8"/>` },
      /* Kopfleiste in next (2026.12.2n51): Chat, E-Mail, Einstellungen, Anpassen, Kopieren – im gleichen Stil wie Modul 19 */
      chat: { n: "Chat", g: 5, f: (q) => `<defs><linearGradient id="${q("cb")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5eead4"/><stop offset=".5" stop-color="#14b8a6"/><stop offset="1" stop-color="#0f766e"/></linearGradient><linearGradient id="${q("cd")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0f2fe"/><stop offset="1" stop-color="#7dd3fc"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="19" ry="3.2" fill="var(--gx-sh,#000)" opacity=".22"/><path d="M30 6h22a7 7 0 0 1 7 7v12a7 7 0 0 1-7 7h-2l1 7-8-7H30a7 7 0 0 1-7-7V13a7 7 0 0 1 7-7z" fill="url(#${q("cd")})" opacity=".9"/><path d="M13 16h28a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H27l-11 8.5 2-8.5h-5a8 8 0 0 1-8-8V24a8 8 0 0 1 8-8z" fill="url(#${q("cb")})"/><circle cx="17" cy="32" r="3.6" fill="#fff"/><circle cx="27" cy="32" r="3.6" fill="#fff"/><circle cx="37" cy="32" r="3.6" fill="#fff"/><path d="M9 26a7 7 0 0 1 6-7h12" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
      mail: { n: "E-Mail", g: 5, f: (q) => `<defs><linearGradient id="${q("mb")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#eef2f6"/><stop offset="1" stop-color="#c9d3de"/></linearGradient><linearGradient id="${q("mf")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e8f0"/><stop offset="1" stop-color="#b8c4d2"/></linearGradient><linearGradient id="${q("ms")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="22" ry="3.2" fill="var(--gx-sh,#000)" opacity=".22"/><rect x="7" y="14" width="50" height="36" rx="6" fill="url(#${q("mb")})" stroke="var(--gx-rim,#94a3b8)" stroke-opacity=".55"/><path d="M9 48l18-15M55 48L37 33" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/><path d="M9 16l23 19 23-19" fill="url(#${q("mf")})" stroke="#94a3b8" stroke-width="1.5" stroke-linejoin="round"/><circle cx="32" cy="34" r="5.5" fill="url(#${q("ms")})" stroke="#92400e" stroke-width="1"/><path d="M12 20v12" stroke="#fff" stroke-opacity=".8" stroke-width="2.5" stroke-linecap="round"/>` },
      tune: { n: "Einstellungen", g: 5, f: (q) => `<defs><linearGradient id="${q("tp")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#334155"/><stop offset="1" stop-color="#0f172a"/></linearGradient><linearGradient id="${q("tk")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="21" ry="3.2" fill="var(--gx-sh,#000)" opacity=".22"/><rect x="8" y="10" width="48" height="44" rx="10" fill="url(#${q("tp")})"/><g stroke-width="5" stroke-linecap="round"><path d="M15 22h34M15 32h34M15 42h34" stroke="#1e293b"/><path d="M15 22h21" stroke="#2dd4bf"/><path d="M15 32h8" stroke="#fbbf24"/><path d="M15 42h27" stroke="#60a5fa"/></g><g fill="url(#${q("tk")})" stroke="#64748b" stroke-width="1"><circle cx="36" cy="22" r="5"/><circle cx="23" cy="32" r="5"/><circle cx="42" cy="42" r="5"/></g><path d="M12 14h40" stroke="#fff" stroke-opacity=".2" stroke-width="2" stroke-linecap="round"/>` },
      pencil: { n: "Anpassen", g: 5, f: (q) => `<defs><linearGradient id="${q("pb")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></linearGradient><linearGradient id="${q("pe")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fecdd3"/><stop offset="1" stop-color="#e11d48"/></linearGradient><linearGradient id="${q("pm")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset=".5" stop-color="#cbd5e1"/><stop offset="1" stop-color="#8a99ab"/></linearGradient><linearGradient id="${q("pw")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d3a8"/><stop offset="1" stop-color="#c08a4f"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="20" ry="3.2" fill="var(--gx-sh,#000)" opacity=".22"/><g transform="rotate(-45 32 32)"><rect x="4" y="25" width="9" height="14" rx="3" fill="url(#${q("pe")})"/><rect x="12" y="24.5" width="6" height="15" fill="url(#${q("pm")})"/><rect x="18" y="25" width="28" height="14" fill="url(#${q("pb")})"/><path d="M46 25l13 7-13 7z" fill="url(#${q("pw")})"/><path d="M54.5 29.6L59 32l-4.5 2.4z" fill="#1f2937"/><rect x="19" y="27" width="26" height="2.6" rx="1.3" fill="#fff" opacity=".5"/></g>` }
    };
    /* Gruppen für Übersicht und Auswahl */
    if (swLazyDa("methoden")) Object.assign(L, this._gxLibRest({ st, lg, rg, sh, gl, M, body }));
    const G = [[1, "Heizen & Raum", "Modul 1"], [2, "Energie", "Modul 3 · Modul 19"], [3, "Geräte", "Modul 4"], [4, "Startseite & Module", "Startseite"], [5, "Einstellungen", "Einstellungen"]];
    /* Alte Namen → neue Symbole. Modul 19 (EF_IMGS), Modul 4 (GS_TYP), Raumsymbole (COLOR_ICONS) */
    const A = {
      sonne: "pvRoof", solar: "pvRoof", haus: "house", akku: "battery", auto: "car", wallbox: "wallbox", steckdose: "plug", waschmaschine: "washer",
      trockner: "dryer", kuehlschrank: "fridge", wasser: "boiler", blitz: "bolt", heizung: "radiator", netz: "grid", lampe: "lamp",
      wasch: "washer", spuel: "dishwasher", kuehl: "fridge", ofen: "oven", pool: "pool", pc: "pc", tv: "tvset", werk: "workshop", sonst: "plug",
      radiator: "radiator", window: "window", windowOpen: "windowOpen", sun: "sun", car: "car", fridge: "fridge", laundry: "washer", pot: "oven",
      kmasch: "kitchenBot", kochst: "cookStation", mikro: "microwave", kaffee: "coffee", kocher: "kettle", gefrier: "freezer", sauger: "robot",
      buegel: "iron", klima: "aircon", heiz: "heater", ebike: "ebike", aqua: "aquarium", thermomix: "kitchenBot", cookit: "cookStation",
      lamp: "lamp", drop: "humidity", suitcase: "vacation", tools: "workshop", wave: "pool", gamepad: "pc", roof: "house" };
    return (K._GX = { L: { ...L, ...this._gxLg() }, G: [...G, [6, "Sponsor-Lounge", "Sponsor-Lounge"]], A });
  }
  _gx(k, s = 48, o = {}) {
    if (this._tm2LgFlag) { const t = this._tm2LgGx(k, s); if (t) return t; }
    const X = this._gxLib(), d = X.L[k];
    if (!d) {
      /* N6.2b: Symbole außerhalb des Starts stehen im Nachladepaket – fehlt eines davon, das Paket sofort holen (andere Namen gibt es nicht: Rückgabe leer) */
      if (SW_GX_REST.has(k) && !swLazyDa("methoden")) { try { swMethodenSync(); } catch (_) { return ""; } this.constructor._GX = null; return this._gx(k, s, o); }
      return "";
    }
    const u = "gx" + (this.constructor._gxN = ((this.constructor._gxN || 0) + 1) % 1e6) + "_";
    return `<svg class="gx" viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">${d.f((n) => u + n, o)}</svg>`;
  }
  /* Neuer Name für einen alten Bild- oder Symbolnamen */
  _gxAlt(old, m19 = false) {
    const X = this._gxLib();
    return X.L[old] ? old : X.A[old] || null;
  }
  /* Herkunft: Solar, Batterie, Netz – Farben wie die bisherigen Balken in Modul 4 (gelb, violett, rot) */
  static GX_SRC = [["pv", "Solar", "#fbbf24"], ["bat", "Batterie", "#a78bfa"], ["net", "Netz", "#f87171"]];
  /* ================= Sponsor-Lounge 2.0: Vektor-Grafiken (Gruppe 6) =================
     Symbole im Stil der HD-Bibliothek (64 × 64), dazu Medaillen für das Abzeichen, Plaketten mit Stufen-Rahmen,
     Rang-Embleme, Laufzeit-Ring und die Kopf-Szene der Lounge. Die Symbole kommen über _gx() („lounge“, „crown“ …). */
  _gxLg() {
    const X = {
      lounge: { n: "Lounge", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbcfe8"/><stop offset=".55" stop-color="#ec4899"/><stop offset="1" stop-color="#9d174d"/></linearGradient><linearGradient id="${q("b")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f472b6"/><stop offset="1" stop-color="#831843"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="23" ry="3.2" fill="#000" opacity=".22"/><rect x="13" y="16" width="38" height="22" rx="9" fill="url(#${q("a")})"/><rect x="6" y="28" width="12" height="22" rx="6" fill="url(#${q("b")})"/><rect x="46" y="28" width="12" height="22" rx="6" fill="url(#${q("b")})"/><rect x="14" y="34" width="36" height="14" rx="5" fill="url(#${q("a")})"/><rect x="10" y="50" width="4" height="6" rx="1.5" fill="#4a1630"/><rect x="50" y="50" width="4" height="6" rx="1.5" fill="#4a1630"/><path d="M32 22.5c-1.6-2.6-5.6-2-5.6 1.2 0 2.8 3.6 4.8 5.6 6.3 2-1.5 5.6-3.5 5.6-6.3 0-3.2-4-3.8-5.6-1.2z" fill="#fff" opacity=".9"/><path d="M17 20c2-2.5 5-3.5 9-3.5" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
      heartGem: { n: "Sponsor", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fce7f3"/><stop offset=".45" stop-color="#f472b6"/><stop offset="1" stop-color="#be185d"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="18" ry="3.2" fill="#000" opacity=".22"/><path d="M32 53C20 44 8 36 8 23.5 8 15 14.5 9 22 9c4.6 0 8 2.4 10 6 2-3.6 5.4-6 10-6 7.5 0 14 6 14 14.5C56 36 44 44 32 53z" fill="url(#${q("a")})" stroke="#9d174d" stroke-width="1.5" stroke-linejoin="round"/><path d="M15 20c1-4 4-6.5 8-6.5" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="44" cy="19" r="2" fill="#fff" opacity=".8"/>` },
      crown: { n: "Sponsor Max", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="21" ry="3.2" fill="#000" opacity=".22"/><path d="M8 22l11 10 13-19 13 19 11-10-5 26H13z" fill="url(#${q("a")})" stroke="#92400e" stroke-width="1.5" stroke-linejoin="round"/><rect x="12" y="46" width="40" height="8" rx="3" fill="url(#${q("a")})" stroke="#92400e" stroke-width="1.5"/><circle cx="32" cy="36" r="4" fill="#f472b6"/><circle cx="20" cy="40" r="2.6" fill="#38bdf8"/><circle cx="44" cy="40" r="2.6" fill="#34d399"/><circle cx="8" cy="22" r="3" fill="#fde68a"/><circle cx="32" cy="12" r="3" fill="#fde68a"/><circle cx="56" cy="22" r="3" fill="#fde68a"/><path d="M15 48h20" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>` },
      moon: { n: "Mond", f: (q) => `<defs><radialGradient id="${q("a")}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fffbeb"/><stop offset=".6" stop-color="#e0e7ff"/><stop offset="1" stop-color="#818cf8"/></radialGradient></defs><ellipse cx="32" cy="58.5" rx="14" ry="2.8" fill="#000" opacity=".2"/><path d="M42 8a24 24 0 1 0 14 40A20 20 0 0 1 42 8z" fill="url(#${q("a")})"/><circle cx="26" cy="30" r="3.4" fill="#a5b4fc" opacity=".55"/><circle cx="34" cy="44" r="2.4" fill="#a5b4fc" opacity=".5"/><circle cx="20" cy="42" r="1.8" fill="#a5b4fc" opacity=".45"/><path d="M18 20c2-5 6-8 10-9" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none" stroke-linecap="round"/>` },
      trophy: { n: "Pokal", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="15" ry="3" fill="#000" opacity=".22"/><path d="M18 8h28v14c0 9-6 15-14 15s-14-6-14-15z" fill="url(#${q("a")})"/><path d="M18 12h-8c0 9 4 14 10 15M46 12h8c0 9-4 14-10 15" stroke="#f59e0b" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="29" y="37" width="6" height="11" fill="#d97706"/><rect x="21" y="48" width="22" height="7" rx="2.5" fill="url(#${q("a")})"/><path d="M23 12c0 7 2 11 6 13" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" fill="none" stroke-linecap="round"/>` },
      hourglass: { n: "Laufzeit", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e0f2fe"/><stop offset="1" stop-color="#7dd3fc"/></linearGradient><linearGradient id="${q("s")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#f59e0b"/></linearGradient><linearGradient id="${q("w")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a16207"/><stop offset="1" stop-color="#713f12"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="17" ry="3.2" fill="#000" opacity=".22"/><rect x="14" y="6" width="36" height="6" rx="3" fill="url(#${q("w")})"/><rect x="14" y="50" width="36" height="6" rx="3" fill="url(#${q("w")})"/><path d="M19 12h26c0 11-9 15-11 19 2 4 11 8 11 19H19c0-11 9-15 11-19-2-4-11-8-11-19z" fill="url(#${q("a")})" opacity=".85"/><path d="M23 16h18c-1 6-7 9-9 12-2-3-8-6-9-12z" fill="url(#${q("s")})"/><path d="M22 50c1-6 6-9 10-11 4 2 9 5 10 11z" fill="url(#${q("s")})"/><path d="M32 30v8" stroke="#f59e0b" stroke-width="2" stroke-dasharray="2 2"/><path d="M22 14c0 5 2 8 4 10" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none" stroke-linecap="round"/>` },
      key: { n: "Schlüssel", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#fbbf24"/><stop offset="1" stop-color="#a16207"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="20" ry="3.2" fill="#000" opacity=".22"/><circle cx="21" cy="24" r="13" fill="url(#${q("a")})" stroke="#92400e" stroke-width="1.5"/><circle cx="21" cy="24" r="5" fill="#1f2937"/><path d="M30 33l20 20m-8-8l5-5m-1 9l4-4" stroke="url(#${q("a")})" stroke-width="7" stroke-linecap="round"/><path d="M30 33l20 20" stroke="#92400e" stroke-width="1.2" stroke-linecap="round" opacity=".5"/><path d="M13 19c1.5-3 4-5 7-5.5" stroke="#fff" stroke-opacity=".7" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
      link: { n: "Konto verbinden", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2e8f0"/><stop offset="1" stop-color="#64748b"/></linearGradient><linearGradient id="${q("b")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5eead4"/><stop offset="1" stop-color="#0f766e"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="20" ry="3.2" fill="#000" opacity=".22"/><rect x="6" y="20" width="30" height="20" rx="10" fill="none" stroke="url(#${q("a")})" stroke-width="7" transform="rotate(-30 21 30)"/><rect x="28" y="24" width="30" height="20" rx="10" fill="none" stroke="url(#${q("b")})" stroke-width="7" transform="rotate(-30 43 34)"/><circle cx="50" cy="12" r="7" fill="#22c55e"/><path d="M46.5 12l2.5 2.5 4.5-5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` },
      vote: { n: "Mitreden", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4b5fd"/><stop offset="1" stop-color="#6d28d9"/></linearGradient><linearGradient id="${q("p")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e2e8f0"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="21" ry="3.2" fill="#000" opacity=".22"/><rect x="20" y="4" width="24" height="28" rx="3" fill="url(#${q("p")})" transform="rotate(-8 32 18)"/><path d="M25 17l5 5 9-10" stroke="#22c55e" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-8 32 18)"/><rect x="8" y="28" width="48" height="26" rx="6" fill="url(#${q("a")})"/><rect x="18" y="30" width="28" height="4" rx="2" fill="#2e1065"/><path d="M12 36c2-3 5-4 9-4" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M32 41c-1.3-2-4.5-1.6-4.5 1 0 2.2 2.9 3.8 4.5 5 1.6-1.2 4.5-2.8 4.5-5 0-2.6-3.2-3-4.5-1z" fill="#fbcfe8"/>` },
      roadmap: { n: "Was kommt", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#334155"/><stop offset="1" stop-color="#64748b"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="24" ry="3.2" fill="#000" opacity=".22"/><path d="M8 54c10-2 14-8 10-14s2-12 14-12 18-6 16-14" stroke="url(#${q("a")})" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M8 54c10-2 14-8 10-14s2-12 14-12 18-6 16-14" stroke="#fde68a" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-dasharray="3 4"/><path d="M16 40V26" stroke="#475569" stroke-width="2"/><path d="M16 26h10l-3 3 3 3H16z" fill="#2dd4bf"/><path d="M36 28V16" stroke="#475569" stroke-width="2"/><path d="M36 16h10l-3 3 3 3H36z" fill="#f472b6"/><path d="M48 14V2" stroke="#475569" stroke-width="2"/><path d="M48 2h10l-3 3 3 3H48z" fill="#fbbf24"/><circle cx="8" cy="54" r="3" fill="#22c55e"/>` },
      poster: { n: "Jahres-Poster", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#b45309"/></linearGradient><linearGradient id="${q("s")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="19" ry="3.2" fill="#000" opacity=".22"/><rect x="10" y="4" width="44" height="52" rx="4" fill="url(#${q("a")})"/><rect x="14" y="8" width="36" height="34" rx="2" fill="url(#${q("s")})"/><circle cx="42" cy="15" r="4" fill="#fde047"/><path d="M20 38V28l9-7 9 7v10z" fill="#e2e8f0"/><path d="M18 29l11-9 11 9" stroke="#ef4444" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="26" y="31" width="6" height="7" rx="1" fill="#fbbf24"/><rect x="16" y="45" width="20" height="3" rx="1.5" fill="#78350f"/><rect x="16" y="50" width="12" height="2.5" rx="1.2" fill="#92400e" opacity=".7"/><text x="45" y="52" font-size="7" font-weight="800" fill="#78350f" text-anchor="middle" font-family="Inter,sans-serif">26</text>` },
      briefing: { n: "Morgen-Briefing", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#475569"/><stop offset="1" stop-color="#0f172a"/></linearGradient><linearGradient id="${q("s")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset=".6" stop-color="#fcd34d"/><stop offset="1" stop-color="#fef3c7"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="15" ry="3.2" fill="#000" opacity=".22"/><rect x="17" y="3" width="30" height="53" rx="7" fill="url(#${q("a")})"/><rect x="20" y="9" width="24" height="40" rx="3" fill="url(#${q("s")})"/><circle cx="32" cy="34" r="7" fill="#fff7ed"/><path d="M20 38h24v11H20z" fill="#166534" opacity=".85"/><path d="M32 23v-3m-9 6-2-2m20 2 2-2" stroke="#fff7ed" stroke-width="2" stroke-linecap="round"/><rect x="22" y="12" width="20" height="6" rx="2" fill="#fff" opacity=".85"/><rect x="24" y="14" width="10" height="2" rx="1" fill="#64748b"/><circle cx="32" cy="52.5" r="1.4" fill="#94a3b8"/>` },
      coach: { n: "Energie-Coach", f: (q) => `<defs><radialGradient id="${q("a")}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fef9c3"/><stop offset=".6" stop-color="#facc15"/><stop offset="1" stop-color="#a16207"/></radialGradient></defs><ellipse cx="32" cy="58.5" rx="14" ry="3.2" fill="#000" opacity=".22"/><path d="M32 6C21 6 13 14 13 24c0 7 4 11 7 14 2 2 3 4 3 7h18c0-3 1-5 3-7 3-3 7-7 7-14C51 14 43 6 32 6z" fill="url(#${q("a")})"/><rect x="23" y="45" width="18" height="5" rx="2" fill="#94a3b8"/><rect x="25" y="50" width="14" height="5" rx="2" fill="#64748b"/><text x="32" y="32" font-size="18" font-weight="800" fill="#78350f" text-anchor="middle" font-family="Inter,sans-serif">€</text><path d="M19 20c1.5-5 5.5-8 10-8.5" stroke="#fff" stroke-opacity=".75" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
      report: { n: "Monatsbericht", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="20" ry="3.2" fill="#000" opacity=".22"/><rect x="8" y="10" width="48" height="44" rx="7" fill="url(#${q("a")})"/><path d="M8 17a7 7 0 0 1 7-7h34a7 7 0 0 1 7 7v5H8z" fill="#14b8a6"/><rect x="17" y="5" width="4" height="10" rx="2" fill="#334155"/><rect x="43" y="5" width="4" height="10" rx="2" fill="#334155"/><rect x="15" y="38" width="6" height="10" rx="1.5" fill="#fbbf24"/><rect x="24" y="32" width="6" height="16" rx="1.5" fill="#2dd4bf"/><rect x="33" y="35" width="6" height="13" rx="1.5" fill="#60a5fa"/><rect x="42" y="27" width="6" height="21" rx="1.5" fill="#f472b6"/><path d="M14 30l10-4 9 3 13-6" stroke="#0f766e" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` },
      chat: { n: "Support", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#99f6e4"/><stop offset="1" stop-color="#0d9488"/></linearGradient><linearGradient id="${q("b")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="21" ry="3.2" fill="#000" opacity=".22"/><path d="M8 12a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H20l-8 7v-7.5A6 6 0 0 1 8 26z" fill="url(#${q("a")})"/><circle cx="18" cy="19" r="2.4" fill="#fff"/><circle cx="26" cy="19" r="2.4" fill="#fff"/><circle cx="34" cy="19" r="2.4" fill="#fff"/><path d="M24 30a6 6 0 0 1 6-6h20a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6v6l-8-6H30a6 6 0 0 1-6-6z" fill="url(#${q("b")})"/><path d="M40 33c-1.3-2-4.5-1.6-4.5 1 0 2.2 2.9 3.8 4.5 5 1.6-1.2 4.5-2.8 4.5-5 0-2.6-3.2-3-4.5-1z" fill="#f472b6"/>` },
      beta: { n: "Beta-Kanal", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0e7ff"/><stop offset="1" stop-color="#a5b4fc"/></linearGradient><linearGradient id="${q("l")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#6d28d9"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="18" ry="3.2" fill="#000" opacity=".22"/><path d="M25 5h14v6h-2v12l14 24c2 4-1 8-5 8H18c-4 0-7-4-5-8l14-24V11h-2z" fill="url(#${q("a")})" opacity=".9"/><path d="M19 40h26l5 8c1 3-1 5-3 5H17c-2 0-4-2-3-5z" fill="url(#${q("l")})"/><circle cx="26" cy="46" r="2.5" fill="#ede9fe"/><circle cx="35" cy="43" r="1.8" fill="#ede9fe"/><circle cx="31" cy="34" r="1.6" fill="#c4b5fd"/><path d="M28 13v12" stroke="#fff" stroke-opacity=".8" stroke-width="2" stroke-linecap="round"/><circle cx="50" cy="14" r="9" fill="#0f172a" stroke="#fbbf24" stroke-width="2"/><path d="M50 9v5l3 2" stroke="#fbbf24" stroke-width="2" fill="none" stroke-linecap="round"/>` },
      gallery: { n: "Meine Bilder", f: (q) => `<defs><linearGradient id="${q("s")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#0e7490"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="22" ry="3.2" fill="#000" opacity=".22"/><rect x="16" y="6" width="38" height="30" rx="4" fill="#f9a8d4" transform="rotate(10 35 21)"/><rect x="12" y="10" width="38" height="30" rx="4" fill="#fde68a" transform="rotate(-6 31 25)"/><rect x="8" y="18" width="44" height="34" rx="4" fill="#fff"/><rect x="11" y="21" width="38" height="24" rx="2" fill="url(#${q("s")})"/><circle cx="41" cy="27" r="3.5" fill="#fde047"/><path d="M11 45l11-12 8 8 6-5 13 9z" fill="#15803d"/><rect x="13" y="47.5" width="14" height="2" rx="1" fill="#cbd5e1"/>` },
      sprout: { n: "Deine Wirkung", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bbf7d0"/><stop offset="1" stop-color="#15803d"/></linearGradient><linearGradient id="${q("p")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#9a3412"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="16" ry="3.2" fill="#000" opacity=".22"/><path d="M18 40h28l-3 16H21z" fill="url(#${q("p")})"/><rect x="16" y="37" width="32" height="6" rx="2" fill="#c2410c"/><path d="M32 37V22" stroke="#15803d" stroke-width="3.5" stroke-linecap="round"/><path d="M32 26C24 26 16 21 15 11c9 0 16 5 17 15z" fill="url(#${q("a")})"/><path d="M32 22c1-9 8-14 17-14-1 10-8 14-17 14z" fill="url(#${q("a")})"/><path d="M38 10c-1.3-2-4.5-1.6-4.5 1 0 2.2 2.9 3.8 4.5 5 1.6-1.2 4.5-2.8 4.5-5 0-2.6-3.2-3-4.5-1z" fill="#f472b6" transform="translate(4 -4)"/><path d="M19 14c3 1 6 4 8 8" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none" stroke-linecap="round"/>` },
      palette2: { n: "Aussehen", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset=".5" stop-color="#a78bfa"/><stop offset="1" stop-color="#f472b6"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="21" ry="3.2" fill="#000" opacity=".22"/><rect x="6" y="10" width="52" height="38" rx="8" fill="#1e293b"/><rect x="6" y="10" width="52" height="12" rx="8" fill="url(#${q("a")})"/><rect x="6" y="18" width="52" height="4" fill="url(#${q("a")})"/><text x="32" y="40" font-size="13" font-weight="300" fill="#e2e8f0" text-anchor="middle" font-family="Inter,sans-serif">07:30</text><circle cx="14" cy="16" r="2" fill="#fff" opacity=".9"/>` },
    };
    X.trophy = { n: "Erfolge", f: (q) => `<defs><linearGradient id="${q("a")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#fbbf24"/><stop offset="1" stop-color="#a16207"/></linearGradient></defs><ellipse cx="32" cy="58.5" rx="17" ry="3.2" fill="#000" opacity=".22"/><path d="M18 8h28v12c0 9-6 16-14 16S18 29 18 20z" fill="url(#${q("a")})" stroke="#92400e" stroke-width="1.4"/><path d="M18 12H9c0 8 4 13 10 14M46 12h9c0 8-4 13-10 14" stroke="url(#${q("a")})" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="29" y="35" width="6" height="9" fill="#d97706"/><rect x="20" y="44" width="24" height="10" rx="3" fill="#78350f"/><rect x="24" y="47" width="16" height="4" rx="1.5" fill="#fbbf24"/><path d="M32 14l2.4 4.8 5.3.8-3.8 3.7.9 5.2L32 26l-4.8 2.5.9-5.2-3.8-3.7 5.3-.8z" fill="#fff7ed"/><path d="M21 11v8c0 3 1 6 3 8" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none" stroke-linecap="round"/>` };
    X.target = { n: "Herausforderung", f: (q) => `<defs><radialGradient id="${q("a")}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fecdd3"/><stop offset="1" stop-color="#e11d48"/></radialGradient></defs><ellipse cx="32" cy="58.5" rx="18" ry="3.2" fill="#000" opacity=".22"/><circle cx="30" cy="32" r="22" fill="url(#${q("a")})"/><circle cx="30" cy="32" r="15" fill="#fff"/><circle cx="30" cy="32" r="9" fill="#e11d48"/><circle cx="30" cy="32" r="3.5" fill="#fff"/><path d="M30 32L54 10" stroke="#334155" stroke-width="3" stroke-linecap="round"/><path d="M50 8l7-3-3 7-5 1z" fill="#2dd4bf"/>` };
    Object.keys(X).forEach((k) => { X[k].g = 6; });
    return X;
  }
  static LG_MED = {
  heart: ["Herz", "#f472b6", "#9d174d", (c) => `<path d="M32 44c-7-5-13-9-13-15 0-4 3-7 7-7 2.6 0 4.6 1.4 6 3.5 1.4-2.1 3.4-3.5 6-3.5 4 0 7 3 7 7 0 6-6 10-13 15z" fill="${c}"/>`],
  star: ["Goldener Stern · Max", "#fbbf24", "#92400e", (c) => `<path d="M32 19l4.3 8.7 9.6 1.4-7 6.8 1.7 9.6L32 41l-8.6 4.5 1.7-9.6-7-6.8 9.6-1.4z" fill="${c}"/>`],
  sun: ["Sonne", "#f59e0b", "#9a3412", (c) => `<circle cx="32" cy="33" r="7" fill="${c}"/><g stroke="${c}" stroke-width="2.6" stroke-linecap="round"><path d="M32 19v4M32 43v4M18 33h4M42 33h4M22 23l3 3M39 40l3 3M42 23l-3 3M25 40l-3 3"/></g>`],
  snow: ["Schneeflocke", "#38bdf8", "#075985", (c) => `<g stroke="${c}" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M32 19v28M20 26l24 14M44 26L20 40"/><path d="M28 21l4 3 4-3M28 45l4-3 4 3M19 30l5 0-1-4M45 36l-5 0 1 4M45 30l-5 0 1-4M19 36l5 0-1 4"/></g>`],
  leaf: ["Blatt", "#34d399", "#065f46", (c) => `<path d="M21 43c0-14 9-22 23-23 0 14-8 23-23 23z" fill="${c}"/><path d="M22 42c5-6 10-11 18-17" stroke="#065f46" stroke-width="1.8" fill="none" stroke-linecap="round"/>`],
  bolt: ["Blitz", "#2dd4bf", "#115e59", (c) => `<path d="M35 18L23 35h8l-3 13 13-18h-8z" fill="${c}"/>`],
  };
  static LG_TIER = {
  b: ["Bronze", "#f3c79b", "#b26b2d", "#5c3512", 10],
  s: ["Silber", "#f8fafc", "#94a3b8", "#334155", 25],
  g: ["Gold", "#fff3b0", "#f59e0b", "#78350f", 50],
  p: ["Platin", "#e0f2fe", "#67e8f9", "#155e75", 100],
  x: ["Max", "#fde68a", "#f472b6", "#4c0519", 50],
  };
  static LG_RANKS = [["Funke", 0, "#fb923c"], ["Glut", 250, "#f97316"], ["Flamme", 750, "#f43f5e"], ["Sonne", 1500, "#fbbf24"], ["Polarstern", 3000, "#67e8f9"], ["Supernova", 5000, "#e879f9"]];
  /* ================= Kopfleiste Variante D (nur next, 2026.12.2n51) =================
     Vektor-Szene je Modul hinter der Kopfleiste: Akzentfarbe (Lichtfleck, Wellen, Schriftzug, Logo-Ring, Versions-Pille),
     leise Linienzeichnung als Motiv und große umrandete Modulnummer. Start, Labs und Store ohne Nummer, mit größerem Motiv.
     Knöpfe der Kopfleiste bekommen Symbole aus dem HD-Symbolsatz (Stil Modul 19) statt Emoji und Strich-Symbolen.
     Wird nach jedem Neuaufbau auf die vorhandene Kopfleiste gelegt – die Seiten selbst bleiben unverändert. */
  static KD = {
    st: [null, "#6f97e8", "#2dd4bf", `<path d="M6 30L32 8l26 22"/><path d="M12 25v31h40V25"/><path d="M27 56V40h10v16"/><path d="M34 16l-6 9h6l-3 7"/>`],
    gr: [0, "#60a5fa", "#a78bfa", `<rect x="6" y="10" width="52" height="44" rx="2"/><path d="M30 10v18M30 36v18M6 32h16M38 32h20M44 32v22"/><path d="M30 28a8 8 0 0 1 8 8"/>`],
    fh: [1, "#fb923c", "#38bdf8", `<rect x="8" y="8" width="30" height="38" rx="2"/><path d="M23 8v38M8 27h30"/><path d="M46 46c-3-4 3-6 0-10s3-6 0-10M54 46c-3-4 3-6 0-10s3-6 0-10"/>`],
    ww: [2, "#f87171", "#38bdf8", `<path d="M26 8c-8 11-13 18-13 25a13 13 0 0 0 26 0c0-7-5-14-13-25z"/><path d="M42 44c4-3 8-3 12 0M42 52c4-3 8-3 12 0M20 34a6 6 0 0 0 6 6"/>`],
    en: [3, "#facc15", "#22c55e", `<path d="M30 6L16 32h12l-4 24 18-30H30z"/><path d="M46 54V40M53 54V30M60 54V44"/>`],
    gs: [4, "#fbbf24", "#a78bfa", `<circle cx="40" cy="30" r="16"/><path d="M34 26v6M46 26v6M40 38v3"/><path d="M2 54C14 54 18 44 26 44h4"/><rect x="28" y="40" width="10" height="8" rx="2"/>`],
    lu: [5, "#67e8f9", "#a5f3fc", `<circle cx="32" cy="32" r="4"/><path d="M32 28c-2-10 4-18 12-16-2 8-6 13-12 16zM36 32c10-2 18 4 16 12-8-2-13-6-16-12zM32 36c2 10-4 18-12 16 2-8 6-13 12-16zM28 32c-10 2-18-4-16-12 8 2 13 6 16 12z"/>`],
    rb: [6, "#c4b5fd", "#fcd34d", `<rect x="10" y="8" width="38" height="44" rx="2"/><path d="M10 16h38M10 24h38M10 32h38M10 40h38"/><circle cx="54" cy="12" r="6"/>`],
    wp: [7, "#ef4444", "#38bdf8", `<rect x="6" y="14" width="44" height="36" rx="4"/><circle cx="24" cy="32" r="11"/><path d="M24 21v22M13 32h22M17 25l14 14M31 25L17 39"/><path d="M40 22h4M40 28h4M40 34h4"/><path d="M54 24c3 4-3 6 0 10s-3 6 0 10"/>`],
    ev: [8, "#60a5fa", "#34d399", `<path d="M6 40l6-12c1-3 3-4 6-4h20c3 0 5 1 7 4l7 12v8H6z"/><circle cx="16" cy="48" r="5"/><circle cx="44" cy="48" r="5"/><path d="M52 40c6 0 8-6 8-14V12"/><path d="M57 12h6"/>`],
    wx: [9, "#38bdf8", "#c7d2fe", `<path d="M14 38a9 9 0 0 1 2-17.8A13 13 0 0 1 41 17a10 10 0 0 1 9 11 8 8 0 0 1-2 10z"/><path d="M20 46l-3 7M30 46l-3 7M40 46l-3 7"/>`],
    ga: [10, "#4ade80", "#38bdf8", `<path d="M32 54V30"/><path d="M32 36c-12 0-18-8-18-18 10 0 18 6 18 18zM32 30c0-12 7-18 18-18 0 10-6 18-18 18z"/><path d="M52 40c-3 4-4 6-4 8a4 4 0 0 0 8 0c0-2-1-4-4-8z"/>`],
    sf: [11, "#f43f5e", "#fda4af", `<path d="M32 6l20 8v14c0 14-9 22-20 28C21 50 12 42 12 28V14z"/><path d="M24 30l6 6 11-12"/>`],
    pl: [12, "#06b6d4", "#fb923c", `<path d="M4 40c5-4 9-4 14 0s9 4 14 0 9-4 14 0 9 4 14 0M4 50c5-4 9-4 14 0s9 4 14 0 9-4 14 0 9 4 14 0"/><rect x="40" y="6" width="8" height="24" rx="4"/><circle cx="44" cy="30" r="6"/>`],
    bt: [13, "#a78bfa", "#4ade80", `<rect x="8" y="16" width="42" height="30" rx="5"/><path d="M54 26v10"/><path d="M14 22h10v18H14zM28 22h10v18H28z"/>`],
    dt: [14, "#e879f9", "#fbbf24", `<path d="M4 50h56"/><path d="M6 44h8v-10h8v-14h8v20h8v-8h8v12h8v-26h6"/>`],
    wa: [15, "#94a3b8", "#fbbf24", `<path d="M40 8a12 12 0 0 0-11 16L8 45l7 7 21-21a12 12 0 0 0 16-11l-7 4-5-5z"/><rect x="40" y="38" width="20" height="18" rx="2"/><path d="M40 44h20M46 34v6M54 34v6"/>`],
    sp: [16, "#fde047", "#fb923c", `<circle cx="20" cy="18" r="9"/><path d="M20 3v4M5 18h4M9 7l3 3M31 7l-3 3"/><path d="M22 56l6-24h30l-6 24z"/><path d="M25 44h30M40 32l-3 24"/>`],
    mu: [17, "#84cc16", "#a3a3a3", `<path d="M14 18h36M26 18v-5h12v5"/><path d="M17 18l3 36h24l3-36"/><path d="M27 26v20M37 26v20"/>`],
    li: [18, "#fde68a", "#fbbf24", `<path d="M22 40c-6-4-9-10-9-16a19 19 0 0 1 38 0c0 6-3 12-9 16v6H22z"/><path d="M24 52h16M27 58h10M32 24v10"/>`],
    ef: [19, "#2dd4bf", "#fbbf24", `<circle cx="12" cy="20" r="7"/><circle cx="52" cy="20" r="7"/><circle cx="32" cy="48" r="8"/><path d="M18 24C26 32 28 36 28 41M46 24C38 32 36 36 36 41M19 20h26"/>`],
    abrechnung: [20, "#34d399", "#fbbf24", `<path d="M14 6h36v52l-6-4-6 4-6-4-6 4-6-4-6 4z"/><path d="M22 18h20M22 26h20M22 34h12"/>`],
    saugroboter: [21, "#c084fc", "#67e8f9", `<circle cx="30" cy="34" r="22"/><circle cx="30" cy="34" r="8"/><path d="M14 22a20 20 0 0 1 32 0M50 10l6-4M54 16h8"/>`],
    mk: [23, "#f472b6", "#a78bfa", `<path d="M22 46V12l30-6v34"/><circle cx="16" cy="46" r="6"/><circle cx="46" cy="40" r="6"/><path d="M22 22l30-6"/>`],
    lb: [null, "#8b5cf6", "#c4b5fd", `<path d="M24 6h16M27 6v16L12 50a5 5 0 0 0 4 7h32a5 5 0 0 0 4-7L37 22V6"/><path d="M17 42h30"/><circle cx="28" cy="48" r="2"/><circle cx="38" cy="50" r="1.5"/>`],
    es: [null, "#5eead4", "#60a5fa", `<circle cx="32" cy="32" r="9"/><circle cx="32" cy="32" r="18"/><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13.6 13.6l5.7 5.7M44.7 44.7l5.7 5.7M13.6 50.4l5.7-5.7M44.7 19.3l5.7-5.7"/>`],
    po: [null, "#fb7185", "#60a5fa", `<circle cx="20" cy="20" r="8"/><path d="M6 54c0-10 6-17 14-17s14 7 14 17"/><path d="M48 54s-12-12-12-21a12 12 0 0 1 24 0c0 9-12 21-12 21z"/><circle cx="48" cy="33" r="4"/>`],
    lo: [null, "#fbbf24", "#f472b6", `<path d="M8 46L12 18l12 12 8-18 8 18 12-12 4 28z"/><path d="M8 54h48"/><circle cx="32" cy="38" r="3"/>`],
    so: [null, "#f59e0b", "#fde68a", `<path d="M12 20h40l-4 36H16z"/><path d="M22 26v-8a10 10 0 0 1 20 0v8"/>`],
  };
  _kdOn() { return !this._tmOn(); }
  /* Welcher Bereich ist offen? Seit 2026.12.2n54 auch Einstellungen, Personen & Standort und Sponsor-Lounge */
  _kdKey() {
    if (this._blOn && this._blOn()) return null;
    if (this._igOpen && this._admin()) return "so";
    if (this._ortOpen && this._admin()) return "po";
    if (this._labOpen && this._admin()) return "lb";
    if (this._stOpen && this._admin()) return "es";
    if (this._loOpen) return "lo";
    const id = this._mdActive();
    return this.constructor.KD[id] ? id : null;
  }
  /* Szene in echter Pixelgröße der Kopfleiste (keine Verzerrung); zwischengespeichert, solange Bereich und Größe gleich bleiben */
  _kdScene(k, w, h, nar) {
    const key = `${k}|${w}|${h}|${nar ? 1 : 0}`;
    if (this._kdC && this._kdC.k === key) return this._kdC.s;
    const [n, a, b, mot] = this.constructor.KD[k], u = "kd" + (this.constructor._kdN = ((this.constructor._kdN || 0) + 1) % 1e6) + "_";
    const y0 = h * 0.72, f = (v) => v.toFixed(0);
    let waves = "";
    for (let i = 0; i < 3; i++) { const o = i * h * 0.08;
      waves += `<path d="M0 ${f(y0 + o)} C${f(w * .16)} ${f(y0 - h * .16 + o)} ${f(w * .3)} ${f(y0 + h * .12 + o)} ${f(w * .46)} ${f(y0 - h * .02 + o)} S${f(w * .76)} ${f(y0 - h * .18 + o)} ${f(w)} ${f(y0 - h * .06 + o)}" stroke="url(#${u}w)" stroke-width="${(1.6 - i * .45).toFixed(2)}" opacity="${(1 - i * .3).toFixed(2)}"/>`; }
    let ms = Math.min(1.7, h / (nar ? 104 : 70)), mx = nar ? w * .4 : w * .62, my = nar ? h * .12 : 4;
    if (n == null) { ms *= 1.25; mx += nar ? 30 : w * .08; my -= 8; }
    const num = n == null ? "" : `<text x="${f(w - 14)}" y="${f(h - 6)}" text-anchor="end" font-weight="900" font-size="${f(nar ? h * .76 : h * 1.25)}" fill="none" stroke="${a}" stroke-opacity=".15" stroke-width="1.4">${String(n).padStart(2, "0")}</text>`;
    const s = `<svg class="kdsc" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false"><defs>`
      + `<radialGradient id="${u}g" cx=".1" cy=".65" r=".55"><stop offset="0" stop-color="${a}" stop-opacity=".22"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>`
      + `<radialGradient id="${u}h" cx=".85" cy=".1" r=".45"><stop offset="0" stop-color="${b}" stop-opacity=".12"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>`
      + `<linearGradient id="${u}w" x1="0" x2="1"><stop offset="0" stop-color="${a}" stop-opacity="0"/><stop offset="${nar ? ".35" : ".5"}" stop-color="${a}" stop-opacity="0"/><stop offset="${nar ? ".7" : ".75"}" stop-color="${a}" stop-opacity=".5"/><stop offset="1" stop-color="${b}" stop-opacity=".4"/></linearGradient></defs>`
      + `<rect width="${w}" height="${h}" fill="url(#${u}g)"/><rect width="${w}" height="${h}" fill="url(#${u}h)"/><g fill="none">${waves}</g>`
      + `<g transform="translate(${f(mx)} ${f(my)}) scale(${ms.toFixed(2)})" fill="none" stroke="${a}" stroke-opacity="${nar ? ".24" : ".18"}" stroke-width="${(2.2 / ms).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">${mot}</g>${num}</svg>`;
    this._kdC = { k: key, s };
    return s;
  }
  /* Symbol in einem Knopf gegen ein HD-Symbol tauschen (nur einmal je Knopf) */
  _kdIco(el, k, s = 20) { if (!el || el.dataset.kdi) return; el.dataset.kdi = "1"; el.insertAdjacentHTML("afterend", this._gx(k, s)); el.remove(); }
  _kdApply(sr) {
    if (!sr) return;
    /* Einstellungen, Personen & Standort, Lounge und Store zeichnen sich nach dem Laden auch direkt neu (ohne _render):
       ein Beobachter auf #main legt die Szene dann wieder auf (2026.12.2n54) */
    const main = sr.getElementById("main");
    if (main && this._kdMain !== main && window.MutationObserver) {
      if (this._kdMO) this._kdMO.disconnect();
      this._kdMain = main;
      this._kdMO = new MutationObserver(() => { const b = main.querySelector(".bar"); if (b && !b.querySelector(":scope > .kdsz") && this._kdOn() && this._kdKey()) { try { this._kdApply(sr); } catch (_) { /* nur Schmuck */ } } });
      this._kdMO.observe(main, { childList: true });
    }
    const bar = sr.querySelector("#main .bar");
    if (!bar) return;
    const k = this._kdOn() ? this._kdKey() : null;
    if (!k) { bar.classList.remove("kd"); const o = bar.querySelector(":scope > .kdsz"); if (o) o.remove(); return; }
    try { this._mrDock(bar); } catch (_) { /* nur Optik */ }
    try { this._mrMobDock(bar); } catch (_) { /* nur Optik */ }
    const [, a] = this.constructor.KD[k], nar = bar.classList.contains("nar");
    bar.classList.add("kd"); bar.style.setProperty("--kd", a);
    const w = Math.max(240, Math.round(bar.clientWidth)), h = Math.max(56, Math.round(bar.clientHeight));
    let box = bar.querySelector(":scope > .kdsz");
    if (!box) { box = document.createElement("div"); box.className = "kdsz"; bar.prepend(box); }
    const s = this._kdScene(k, w, h, nar);
    if (box.dataset.k !== this._kdC.k) { box.innerHTML = s; box.dataset.k = this._kdC.k; }
    /* Knöpfe: HD-Symbole wie in Modul 19 */
    bar.querySelectorAll('.kc[data-act="supopen"] > span[aria-hidden]').forEach((e) => this._kdIco(e, "chat"));
    bar.querySelectorAll('.kc[data-act="supmail"] > span[aria-hidden]').forEach((e) => this._kdIco(e, "mail"));
    bar.querySelectorAll('.pillbtn[data-act="mdst"] > svg:not(.gx)').forEach((e) => this._kdIco(e, "tune"));
    bar.querySelectorAll('.pillbtn[data-act="edit"] > svg:not(.gx)').forEach((e) => this._kdIco(e, "pencil"));
    bar.querySelectorAll('.pillbtn[data-act="tmopen"] > svg:not(.gx)').forEach((e) => this._kdIco(e, "tablet"));
    bar.querySelectorAll(".pillbtn.spnb .spnstar:not(.sun):not(.snow)").forEach((e) => this._kdIco(e, "star"));
    bar.querySelectorAll(".mrbell > svg:not(.gx)").forEach((e) => this._kdIco(e, "bell"));   /* n49: Glocke und „Alle“ mit HD-Bild */
    bar.querySelectorAll(".mrall > svg:not(.gx)").forEach((e) => this._kdIco(e, "modules"));
    bar.querySelectorAll(".hzbk > svg:not(.gx)").forEach((e) => this._kdIco(e, "house", 24));
    this._kdLogoApply(bar);
    this._kdMark(bar);
    /* Größe ändert sich (Drehen, Fenster ziehen): Szene neu zeichnen */
    if (!this._kdRO && window.ResizeObserver) {
      this._kdRO = new ResizeObserver(() => { const r = this.shadowRoot; if (r) { const b = r.querySelector("#main .bar.kd"); if (b && b.querySelector(".kdsz") && Math.abs(b.clientWidth - (this._kdW || 0)) > 2) { this._kdW = b.clientWidth; this._kdApply(r); } } });
      this._kdRO.observe(this);
    }
    this._kdW = bar.clientWidth;
  }
  /* Maddog3010-Logo als Signatur: eigene Zeile unter Plakette und Beschreibung, „nur Sponsor Max“ daneben (2026.12.2n56) */
  /* Name der Integration als Wasserzeichen in der Szene (n49): im freien Raum zwischen Titel und Kopf-Knöpfen, Schrift passt sich der Lücke an.
     Nur Desktop/Tablet-Breite; ist die Lücke kleiner als 170 Pixel, entfällt es. Liegt in .kdsz und nimmt keine Klicks an. */
  _kdMark(bar) {
    const box = bar && bar.querySelector(":scope > .kdsz"); if (!box) return;
    let m = box.querySelector(":scope > .kdwm");
    if (bar.classList.contains("nar")) { if (m) m.remove(); return; }
    if (!m) {
      /* Wortmarke als SVG (n49 Build 2): feine Verlaufs-Kontur, zart gefüllt, weit gesperrt, links und rechts eine auslaufende Linie */
      const u = "kdwm" + Math.random().toString(36).slice(2, 7);
      m = document.createElement("div"); m.className = "kdwm"; m.setAttribute("aria-hidden", "true");
      m.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fde68a"/><stop offset=".45" stop-color="#fbbf24"/><stop offset=".62" stop-color="#fb923c"/><stop offset="1" stop-color="#f87171"/></linearGradient>
        <linearGradient id="${u}l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fbbf24" stop-opacity="0"/><stop offset="1" stop-color="#fbbf24" stop-opacity=".9"/></linearGradient><linearGradient id="${u}r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f87171" stop-opacity=".9"/><stop offset="1" stop-color="#f87171" stop-opacity="0"/></linearGradient></defs>
        <rect class="ll" fill="url(#${u}l)"/><rect class="lr" fill="url(#${u}r)"/>
        <text x="0" y="0" font-family="Roboto,Arial,sans-serif" font-weight="600" font-size="100" letter-spacing="30" fill="url(#${u}g)" fill-opacity=".55" stroke="url(#${u}g)" stroke-width="1.2" paint-order="stroke">STROM <tspan font-weight="300">&amp;</tspan> WÄRME</text></svg>`;
      box.appendChild(m);
    }
    const fit = () => {
      /* Platz: rechts unter der Knopfreihe, zwischen Knöpfen und Modulleiste – dort ist immer frei, nichts wird verdrängt (n49 Build 3) */
      /* Knopfreihe = Hülle aller Kopf-Knöpfe (auf der Startseite gibt es keinen gemeinsamen Kasten) */
      const bs = [...bar.querySelectorAll(".pillbtn")].filter((e) => !e.closest(".mrf") && e.getBoundingClientRect().width).map((e) => e.getBoundingClientRect());
      if (!bs.length || !m.isConnected) return;
      const o = bar.getBoundingClientRect(), l = Math.min(...bs.map((g) => g.left)), rr = Math.max(...bs.map((g) => g.right)), bo = Math.max(...bs.map((g) => g.bottom));
      const r2 = { left: l, right: rr, bottom: bo, width: rr - l };
      const ds = [...bar.querySelectorAll(".mrf .mrd")].map((e) => e.getBoundingClientRect()).filter((g) => g.top > r2.bottom && g.right > r2.left && g.left < r2.right).map((g) => g.top);   /* nur Kreise unter der Knopfreihe */
      const yb = ds.length ? Math.min(...ds) : r2.bottom + 30, room = yb - r2.bottom;
      const sv = m.querySelector("svg"), t = sv.querySelector("text"); m.style.display = "block"; t.setAttribute("x", 0); t.setAttribute("y", 0);
      const bb = t.getBBox(), tw = bb.width, th = bb.height, pad = 40;
      const fs = Math.min(18, (r2.width * .6) / (tw + 2 * pad) * 100, (room + 2) / th * 100);   /* Schrift klein und dezent */
      if (fs < 8) { m.style.display = "none"; return; }
      /* n49 Build 4: die Linien laufen bis fast an die Enden der Knopfreihe – das Wasserzeichen wird so lang wie die Reihe */
      const lw = Math.max(tw * .2, ((r2.width * .97) * 100 / fs - tw - 2 * pad) / 2), vw = tw + 2 * (lw + pad);
      t.setAttribute("x", lw + pad); t.setAttribute("y", -bb.y);
      const cy = th * .5, L = sv.querySelector(".ll"), R = sv.querySelector(".lr");
      const lh = 100 / Math.max(fs, 1) * 1.1;   /* Linie etwa 1 Pixel dick */
      for (const [E, x] of [[L, 0], [R, vw - lw]]) { E.setAttribute("x", x); E.setAttribute("y", cy - lh / 2); E.setAttribute("width", lw); E.setAttribute("height", lh); }
      sv.setAttribute("viewBox", `0 0 ${vw} ${th}`);
      const w = vw * fs / 100, h = th * fs / 100;
      sv.setAttribute("width", w); sv.setAttribute("height", h);
      m.style.cssText = `display:block;left:${r2.left - o.left + (r2.width - w) / 2}px;top:${r2.bottom - o.top + (room - h) / 2}px`;
    };
    fit(); requestAnimationFrame(fit);
  }
  _kdLogoApply(bar) {
    const sp = bar.querySelector(".brand .nxb");
    bar.querySelectorAll(".brand span:has(.nxb) .tag:not([title])").forEach((t) => { t.title = t.textContent; });   /* gekürzte Beschreibung: voller Text beim Darüberfahren */
    if (sp && !bar.querySelector(".kdsig")) sp.parentNode.insertAdjacentHTML("beforeend", `<i class="kdbr" aria-hidden="true"></i><em class="kdsig"><img src="${LOGO_URL}" alt="" draggable="false"><span>by Maddog3010</span></em>`);
  }
  /* ================= Modul-Rad (nur next, 2026.12.3n31, nur Desktop-Ansicht) =================
     Ersetzt die Modul-Leiste (.mbar) durch ein flaches Drehrad: aktives Modul groß in der Mitte, drei Nachbarn je Seite mit Namen,
     Pfeile und Wischen zum Weiterdrehen, Kategorie-Chip, links Start / Zuletzt / Favoriten, rechts „Alle“ (Übersicht mit Stern).
     Nicht im Tablet-Modus (eigene Leiste) und nicht auf dem Handy. „Leiste wie bisher“ steht in der Übersicht. Es wird nichts geschaltet. */
  static MR_CAT = { gr: "haus", fh: "haus", ww: "haus", li: "haus", rb: "haus", lu: "haus", wp: "haus", sf: "sicher", en: "energie", gs: "energie", bt: "energie", dt: "energie", sp: "energie", ef: "energie", abrechnung: "energie", ev: "mobil", mk: "mobil", wx: "draussen", ga: "draussen", mu: "draussen", pl: "draussen" };
  static MR_CATS = { haus: ["Haus", "#2fd4b8"], energie: ["Energie", "#8f86ff"], mobil: ["Mobil", "#ff7ab8"], draussen: ["Draußen", "#8be05a"], sicher: ["Sicherheit", "#ff6b5e"], mehr: ["Mehr", "#5cc8ff"] };
  _mrOff() { try { return swLS.getItem("fh_mr_off") === "1"; } catch (_) { return false; } }
  _mrOn() { return !this._narrow && !(this._tmOn && this._tmOn()) && !this._mrOff(); }
  _mrGet(k, d) { try { const v = JSON.parse(swLS.getItem(k) || "null"); return Array.isArray(v) ? v : d; } catch (_) { return d; } }
  _mrFavs(ids) { return this._mrGet("fh_mr_fav", ["en", "ev", "fh"]).filter((x) => ids.includes(x)).slice(0, 3); }
  /* HD-Bild je Modul in der Modulleiste (n48): auch für Module, deren Symbol keinen HD-Namen hat */
  static MR_GX = { en: "energyMix", ef: "flow", bt: "battery", rb: "shutter", wx: "weather", ga: "garden", dt: "price", wa: "wrench", mu: "bin", gr: "houseGarage", mk: "music", lu: "fan", sp: "sun", pl: "pool" };
  _mrCol(id) { const k = this.constructor.KD && this.constructor.KD[id]; return k ? k[1] : "#60a5fa"; }
  _mrCat(id) { return this.constructor.MR_CAT[id] || "mehr"; }
  _mrDisc(m, sz) {
    const g = ((this.constructor.MR_GX[m.id])) || (this._gxAlt ? this._gxAlt(m.icon) : null), x = g ? this._gx(g, Math.round(sz * .78)) : "";
    return `<span class="mrd" style="--c:${this._mrCol(m.id)};width:${sz}px;height:${sz}px">${x || ic(m.icon, Math.round(sz * .5))}</span>`;
  }
  _mrHidden() { return this._mrGet("fh_mr_hide", []); }
  /* Fenster unter das Symbol setzen (fest, am Rand nach innen geschoben, Pfeil bleibt am Symbol): Halten-Fenster, Meldungen, Info */
  _mrPlace() {
    const sr = this.shadowRoot, c = sr && sr.querySelector(".mrcard"); if (!c) return;
    const f = c.dataset.for, k = this._mrCard;
    const t = f === "bell" ? sr.querySelector(".mrbell") : f === "info" ? sr.querySelector(".mrlgw") : [...sr.querySelectorAll(".mri,.mrm,.mrfv,.mrb")].find((e) => e.dataset.k === k && e.getBoundingClientRect().width);
    if (!t || !t.getBoundingClientRect().width) { c.style.visibility = "hidden"; return; }
    c.style.cssText += ";left:0;top:0;visibility:hidden";
    const o = c.getBoundingClientRect(), r = t.getBoundingClientRect(), W = window.innerWidth, w = c.offsetWidth, cx = r.left + r.width / 2;
    const left = f === "bell" ? Math.max(8, Math.min(W - w - 8, r.right - w)) : Math.max(8, Math.min(W - w - 8, cx - 60)), top = r.bottom + 10;
    c.style.left = (left - o.left) + "px"; c.style.top = (top - o.top) + "px"; c.style.setProperty("--ax", Math.max(14, Math.min(w - 28, cx - left - 7)) + "px"); c.style.visibility = "visible";
  }
  /* Kopfleiste und Rad bilden eine Fläche (wie im Entwurf): das Rad zieht in die Leiste, „Alle N“ wandert in die Knopfreihe oben.
     Wird nach jedem Neuaufbau von _kdApply aufgerufen; ohne Kopf-Szene bleibt das Rad unter der Leiste. */
  _mrDock(bar) {
    if (!bar) return;
    const nav = bar.nextElementSibling && bar.nextElementSibling.classList.contains("mrf") ? bar.nextElementSibling : bar.querySelector(":scope > .mrf");
    if (!nav || !this._mrOn()) { bar.classList.remove("mrin"); return; }
    if (nav.parentNode !== bar) bar.appendChild(nav);
    bar.classList.add("mrin");
    bar.classList.remove("mrfold");   /* der Banner klappt nicht mehr zusammen (ab 2026.12.3n45) */
    const sn0 = bar.previousElementSibling && bar.previousElementSibling.classList.contains("mrsn") ? bar.previousElementSibling : null; if (sn0) sn0.remove();
    if (this._mrIO) { this._mrIO.disconnect(); this._mrIO = null; this._mrSn = null; }
    this._mrPlace();
    const all = nav.querySelector(".mrall"), bell = nav.querySelector(".mrbell");
    if (all && !all.classList.contains("pillbtn")) {
      const ref = bar.querySelector('.pillbtn[data-act="mdst"]') || bar.querySelector(".pillbtn[data-act]");
      if (ref && ref.parentNode) { all.classList.add("pillbtn", "mrhd2"); ref.parentNode.insertBefore(all, ref); if (bell) ref.parentNode.insertBefore(bell, all);
        /* n49/n50: Labs und Store als eigene Kopf-Knöpfe (nur für Administratoren), vor der Glocke */
        if (this._admin() && !bar.querySelector(".mrlab")) {
          const mk = (cls, act, lab, gx, n) => { const x = document.createElement("button"); x.className = `pillbtn kc ${cls}`; x.setAttribute("data-act", act); x.setAttribute("aria-label", lab); x.title = lab; x.innerHTML = this._gx(gx, 20) + (n ? `<i class="sdot">${n}</i>` : ""); return x; };
          const nl = this._labCount ? this._labCount() : 0;
          const at = bell || all; at.parentNode.insertBefore(mk("mrlab", "labopen", "Labs: experimentelle Funktionen", "labs", nl), at); at.parentNode.insertBefore(mk("mrsto", "igopen", "Store: Integrationen und Dienste", "store", this._stoTodoJetzt()), at);
        }
      }
    }
    /* Leiste: aktives Modul in die Mitte rollen (beim Wechsel), sonst die bisherige Stelle behalten */
    const sc = nav.querySelector(".mrsc"), onb = sc && sc.querySelector(".mrb.on");
    if (sc) {
      if (this._mrCt !== this._mdActive() && onb) { sc.scrollLeft = onb.offsetLeft - sc.offsetLeft - sc.clientWidth / 2 + onb.offsetWidth / 2; this._mrCt = this._mdActive(); } else sc.scrollLeft = this._mrSL || 0;
      const av = () => {};   /* Pfeile am Rand entfallen seit n48: Wischen und Mausrad reichen */
      sc.addEventListener("scroll", () => { this._mrSL = sc.scrollLeft; av(); }, { passive: true });
      av(); setTimeout(av, 60); if (window.ResizeObserver) { if (this._mrRO) this._mrRO.disconnect(); this._mrRO = new ResizeObserver(av); this._mrRO.observe(sc); }
    }
    /* Logo mit „N“-Punkt (tippen: Info), Pfeile und Kategorie in der kompakten Leiste */
    const lg = bar.querySelector(".brand > .blogo");
    if (lg) { const w = document.createElement("button"); w.className = "mrlgw"; w.setAttribute("data-act", "mdrinfo"); w.setAttribute("aria-label", "Info zu Strom & Wärme"); lg.replaceWith(w); w.appendChild(lg); const i = document.createElement("i"); i.textContent = "N"; w.appendChild(i); }
    const bt = bar.querySelector(".brand > div:not(.mrlgw) > b");
    if (bt && !bar.querySelector(".mrar")) {
      const row = document.createElement("div"); row.className = "mrtr"; bt.replaceWith(row);
      const ar = (d) => { const x = document.createElement("button"); x.className = "mrar"; x.setAttribute("data-act", "mdrstep"); x.setAttribute("data-d", String(d)); x.setAttribute("aria-label", d < 0 ? "Vorheriges Modul" : "Nächstes Modul"); x.textContent = d < 0 ? "‹" : "›"; return x; };
      const c = document.createElement("span"); c.className = "mrcat"; const cur = this._mdList().find((m) => m.id === this._mdActive());
      c.textContent = cur && !cur.start ? `Modul ${cur.n} · ${this.constructor.MR_CATS[this._mrCat(cur.id)][0]}` : "";
      row.append(ar(-1), bt, ar(1), c);
    }
  }
  _mrBind() {
    const sr = this.shadowRoot; if (this._mrB || !sr) return; this._mrB = true;
    let x0 = null, y0 = 0;
    /* Klick nach langem Drücken schlucken (sonst öffnet das Modul sofort) */
    sr.addEventListener("click", (e) => { if (this._mrLPt && Date.now() - this._mrLPt < 800) { e.stopPropagation(); e.preventDefault(); } }, true);
    const shut = () => { this._mrCard = null; this._mrBell = false; this._mrInfo = false; this._render(); }, opn = () => this._mrCard || this._mrBell || this._mrInfo;
    sr.addEventListener("click", (e) => { if (opn() && Date.now() - (this._mrLPt || 0) > 800 && !(e.target.closest && e.target.closest(".mrcard,.mrbell,.mrlgw"))) shut(); else if (this._mrBell || this._mrInfo) { const g = e.target.closest && e.target.closest("[data-act=mdgo],[data-act=mver]"); if (g && e.target.closest(".mrcard")) { this._mrBell = false; this._mrInfo = false; } } });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && opn()) shut(); });
    window.addEventListener("scroll", () => { if (opn() && Date.now() - (this._mrLPt || 0) > 800) shut(); }, { passive: true });
    sr.addEventListener("contextmenu", (e) => { if (e.target.closest && e.target.closest(".mri,.mrm,.mrrb,.mrfv,.mrb")) e.preventDefault(); });
    /* Langes Drücken auf ein Bild: Karte; Ziehen eines Favoriten: Reihenfolge */
    let lp = null, d0 = null;
    const stop = () => { if (lp) { clearTimeout(lp); lp = null; } };
    sr.addEventListener("pointerdown", (e) => {
      const t = e.target.closest ? e.target.closest(".mri,.mrm,.mrrb,.mrfv,.mrb") : null; if (!t || e.button > 0) return;
      if (t.classList.contains("mrfv")) {
        const row = t.parentNode, k = t.dataset.k, cells = [...row.querySelectorAll(".mrfv")]; d0 = { t, row, k, x: e.clientX, i: cells.indexOf(t), cells, id: e.pointerId, moved: false };
        try { t.setPointerCapture(e.pointerId); } catch (_) { /* nicht möglich */ }
        this._dragging = true; return;
      }
      const k = t.dataset.k; if (!k || k === "st") return;
      stop(); lp = setTimeout(() => { lp = null; this._mrCard = k; this._mrLPt = Date.now(); this._render(); }, 550);
      d0 = { lx: e.clientX, ly: e.clientY, press: true };
    });
    sr.addEventListener("pointermove", (e) => {
      if (!d0) return;
      if (d0.press) { if (Math.abs(e.clientX - d0.lx) > 8 || Math.abs(e.clientY - d0.ly) > 8) { stop(); d0 = null; } return; }
      const dx = e.clientX - d0.x; if (Math.abs(dx) > 4) d0.moved = true; if (!d0.moved) return;
      d0.t.classList.add("drag"); d0.t.style.transform = `translateX(${dx}px)`;
      const c = d0.t.getBoundingClientRect(), mid = c.left + c.width / 2; let j = d0.i;
      d0.cells.forEach((o, n) => { if (o === d0.t) return; const r = o.getBoundingClientRect(), m2 = r.left + r.width / 2; if ((n > d0.i && mid > m2) || (n < d0.i && mid < m2)) j = n; });
      d0.j = j;
    });
    const up = () => {
      stop(); const d = d0; d0 = null; if (!d || d.press) return;
      this._dragging = false;
      if (d.t) { d.t.classList.remove("drag"); d.t.style.transform = ""; }
      if (d.moved && d.j != null && d.j !== d.i) { this._mrMove(d.k, d.j - d.i); this._mrLPt = Date.now(); } else this._render();
    };
    sr.addEventListener("pointerup", up); sr.addEventListener("pointercancel", () => { stop(); if (d0 && !d0.press) { this._dragging = false; if (d0.t) { d0.t.classList.remove("drag"); d0.t.style.transform = ""; } } d0 = null; });
    sr.addEventListener("keydown", (e) => {
      const t = e.target; if (!t || !t.classList || !t.classList.contains("mrfv") || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault(); const k = t.dataset.k; this._mrMove(k, e.key === "ArrowLeft" ? -1 : 1);
      requestAnimationFrame(() => { const n = this.shadowRoot && this.shadowRoot.querySelector(`.mrfv[data-k="${k}"]`); if (n) n.focus(); });
    });
    /* Wischen über das Rad: Zeiger-Ereignisse statt Touch (auf dem iPad meldet Safari sonst touchcancel). Der Klick danach wird geschluckt. */
    sr.addEventListener("pointerdown", (e) => { x0 = e.pointerType !== "touch" && e.target.closest && e.target.closest(".mrc") && e.isPrimary ? e.clientX : null; y0 = e.clientY; });
    /* Finger: Touch-Ereignisse hängen direkt am berührten Element (wird die Leiste neu gezeichnet, erreichen sie den Listener oben nicht mehr).
       Waagerechte Bewegung auf dem Rad gehört dem Rad: kein Seitenscrollen, keine Home-Assistant-Wischgeste. */
    sr.addEventListener("touchstart", (e) => {
      const t = e.target; if (!t.closest || !t.closest(".mrc") || e.touches.length !== 1) return;
      const sx = e.touches[0].clientX, sy = e.touches[0].clientY; let dx = 0, hz = false;
      const mv = (ev) => { const q = ev.touches[0]; if (!q) return; dx = q.clientX - sx; const dy = q.clientY - sy; if (!hz && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) hz = true; if (hz && ev.cancelable) ev.preventDefault(); };
      const off = () => { t.removeEventListener("touchmove", mv); t.removeEventListener("touchend", en); t.removeEventListener("touchcancel", off); };
      const en = () => { off(); if (hz && Math.abs(dx) > 40) { this._mrLPt = Date.now(); this._mrStep(dx < 0 ? 1 : -1); } };
      t.addEventListener("touchmove", mv, { passive: false }); t.addEventListener("touchend", en); t.addEventListener("touchcancel", off);
    }, { passive: true });
    sr.addEventListener("input", (e) => {
      const t = e.target; if (!t || !t.classList || !t.classList.contains("mrq")) return;
      this._mrQ = t.value; const q = t.value.trim().toLowerCase(), p = t.closest(".mrp"); if (!p) return;
      p.querySelectorAll(".mrrow").forEach((r) => { r.hidden = !!q && !(r.dataset.s || "").includes(q) || (this._mrF === "fav" && !r.querySelector('.mrst[aria-pressed="true"]')); });
      p.querySelectorAll(".mrcol").forEach((c) => { c.hidden = !c.querySelector(".mrrow:not([hidden])"); });
    });
    const swEnd = (e) => {
      if (x0 == null) return; const dx = e.clientX - x0, dy = Math.abs(e.clientY - y0); x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > dy * 1.5) { this._mrLPt = Date.now(); this._mrStep(dx < 0 ? 1 : -1); }
    };
    sr.addEventListener("pointerup", swEnd); sr.addEventListener("pointercancel", () => { x0 = null; });
  }
  /* Flache Modulleiste (ab 2026.12.3n43, ersetzt das Rad): Start, Favoriten mit Stern und alle Module nebeneinander; Namen bis zu zwei Zeilen */
  _mrBar() {
    const all = this._mdList(), a = this._mdActive(), hid = this._mrHidden(), full = all.filter((m) => !m.start), list = full.filter((m) => !hid.includes(m.id) || m.id === a), ids = list.map((m) => m.id);
    if (!list.length) return "";
    this._mrBind();
    const on = ids.indexOf(a) >= 0; if (on) this._mrLast = a;
    let H = []; try { H = this._hzHints() || []; } catch (_) { /* Hinweise noch nicht bereit */ }
    const dot = {}; H.forEach((h) => { if (h.mod && !dot[h.mod]) dot[h.mod] = h.c === "bad" ? "#ff6b5e" : h.c === "wa" ? "#ffb020" : "#4da3ff"; });
    const b = (m, sz, star) => `<button class="mrb${m.id === a ? " on" : ""}" style="--c:${this._mrCol(m.id)}" data-act="mdgo" data-k="${esc(m.id)}" title="${esc(m.name)}">${this._mrDisc(m, m.id === a ? 58 : sz)}${dot[m.id] ? `<i class="mrdt" style="background:${dot[m.id]}"></i>` : ""}<span>${star ? "★ " : ""}${esc(m.short)}</span></button>`;
    const hasSt = all.some((m) => m.start) && this._hzOn();
    const startB = hasSt ? `<button class="mrb st${a === "st" ? " on" : ""}" style="--c:#4da3ff" data-act="mdgo" data-k="st" title="Startseite"><span class="mrd" style="--c:#4da3ff;width:${a === "st" ? 58 : 50}px;height:${a === "st" ? 58 : 50}px">${this._gx("house", a === "st" ? 45 : 39) || ic("home", 18)}</span><span>Start</span></button><i class="mrsp"></i>` : "";
    const fav = this._mrFavs(ids).map((k) => list.find((m) => m.id === k)).filter(Boolean);
    const favB = fav.length ? `<span class="mrfl">FAVORITEN</span>${fav.map((m) => b(m, 44, true)).join("")}<i class="mrsp"></i>` : "";
    const bell = `<button class="pillbtn kc mrbell${this._mrBell ? " on" : ""}" data-act="mdrbell" aria-label="Meldungen${H.length + this._n2Extra().length ? ": " + (H.length + this._n2Extra().length) : ""}" aria-expanded="${!!this._mrBell}"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z M10 21h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${H.length + this._n2Extra().length ? `<em>${H.length + this._n2Extra().length}</em>` : ""}</button>`;
    const right = `<div class="mrx">${bell}<button class="mrall${this._mrAllOpen ? " on" : ""}" data-act="mdrall" aria-expanded="${!!this._mrAllOpen}">${ic("puzzle", 16)}<span>Alle ${full.length}</span></button></div>`;
    return `<nav class="mrf" aria-label="Module">${startB}${favB}<div class="mrscw"><div class="mrsc">${list.map((m) => b(m, 50)).join("")}</div></div>${right}</nav>${this._mrCard ? this._mrCardHtml(list) : ""}${this._mrBell ? this._mrBellHtml(H, list) : ""}${this._mrInfo ? this._mrInfoHtml() : ""}${this._mrAllOpen ? this._mrPanel(full, a) : ""}`;
  }
  /* ================= Modulleiste auf dem Handy (nur next, ab 2026.12.3n51) =================
     Kopf wie am Desktop in einer Fläche: Logo mit „N“, Modulname mit Beschreibung, rechts Glocke und „⋯“.
     Darunter Reiter „★ Favoriten“, „Zuletzt“, „Alle N“ und die passende Leiste zum Wischen, unten das Wasserzeichen.
     „⋯“ öffnet eine Kachelfläche mit allen übrigen Kopf-Knöpfen (Einstellungen, Sponsor, Labs, Store, Support, E-Mail …).
     Nicht im Tablet-Modus und nicht, wenn „Leiste wie bisher“ gewählt ist. Es wird nichts geschaltet. */
  _mrMob() { return !!this._narrow && !(this._tmOn && this._tmOn()) && !this._mrOff(); }
  _mrTabGet(favN) { let t = ""; try { t = swLS.getItem("fh_mr_tab") || ""; } catch (_) { /* Speicher gesperrt */ } return ["fav", "rec", "all"].includes(t) ? t : favN ? "fav" : "all"; }
  _mrMobBar() {
    const all = this._mdList(), a = this._mdActive(), hid = this._mrHidden(), full = all.filter((m) => !m.start), list = full.filter((m) => !hid.includes(m.id) || m.id === a), ids = list.map((m) => m.id);
    if (!list.length) return "";
    this._mrBind();
    let H = []; try { H = this._hzHints() || []; } catch (_) { /* Hinweise noch nicht bereit */ }
    const dot = {}; H.forEach((h) => { if (h.mod && !dot[h.mod]) dot[h.mod] = h.c === "bad" ? "#ff6b5e" : h.c === "wa" ? "#ffb020" : "#4da3ff"; });
    const favIds = this._mrFavs(ids), tab = this._mrTabGet(favIds.length);
    const b = (m, star) => `<button class="mrb${m.id === a ? " on" : ""}" style="--c:${this._mrCol(m.id)}" data-act="mdgo" data-k="${esc(m.id)}" title="${esc(m.name)}">${this._mrDisc(m, m.id === a ? 54 : 46)}${dot[m.id] ? `<i class="mrdt" style="background:${dot[m.id]}"></i>` : ""}<span>${star ? "★ " : ""}${esc(m.short)}</span></button>`;
    const hasSt = all.some((m) => m.start) && this._hzOn();
    const startB = hasSt ? `<button class="mrb st${a === "st" ? " on" : ""}" style="--c:#4da3ff" data-act="mdgo" data-k="st" title="Startseite"><span class="mrd" style="--c:#4da3ff;width:${a === "st" ? 54 : 46}px;height:${a === "st" ? 54 : 46}px">${this._gx("house", a === "st" ? 42 : 36) || ic("home", 18)}</span><span>Start</span></button><i class="mrsp"></i>` : "";
    const by = (k) => list.find((m) => m.id === k), isF = (m) => favIds.includes(m.id);
    let row = "", empty = "";
    if (tab === "fav") {
      const f = favIds.map(by).filter(Boolean), cur = by(a);
      row = startB + f.map((m) => b(m, true)).join("") + (cur && !isF(cur) ? `<i class="mrsp"></i>${b(cur, false)}` : "");
      if (!f.length) empty = "Noch keine Favoriten · Modul lange drücken und „☆ Favorit“ wählen";
    } else if (tab === "rec") {
      const r = [a, ...this._mrGet("fh_mr_recent", [])].filter((k, i, s) => k !== "st" && s.indexOf(k) === i).map(by).filter(Boolean).slice(0, 7);
      row = startB + r.map((m) => b(m, isF(m))).join("");
      if (!r.length) empty = "Hier erscheinen die Module, die du zuletzt geöffnet hast";
    } else row = startB + list.map((m) => b(m, isF(m))).join("");
    const t = (k, lab) => `<button class="mrtb${tab === k ? " on" : ""}" data-act="mdrtab" data-v="${k}" role="tab" aria-selected="${tab === k}">${lab}</button>`;
    const bell = `<button class="pillbtn kc mrbell${this._mrBell ? " on" : ""}" data-act="mdrbell" aria-label="Meldungen${H.length + this._n2Extra().length ? ": " + (H.length + this._n2Extra().length) : ""}" aria-expanded="${!!this._mrBell}"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z M10 21h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${H.length + this._n2Extra().length ? `<em>${H.length + this._n2Extra().length}</em>` : ""}</button>`;
    const more = `<button class="pillbtn kc mrmo${this._mrMore ? " on" : ""}" data-act="mdrmore" aria-label="Mehr: Einstellungen, Sponsor, Labs, Store, Support" aria-expanded="${!!this._mrMore}"><b aria-hidden="true">⋯</b></button>`;
    return `<nav class="mrf mrfm" aria-label="Module"><div class="mrhb">${bell}${more}</div><div class="mrtabs" role="tablist">${t("fav", "★ Favoriten")}${t("rec", "Zuletzt")}${t("all", "Alle " + full.length)}</div><div class="mrscw"><div class="mrsc">${row}${empty ? `<span class="mrem">${esc(empty)}</span>` : ""}</div></div><div class="mrwm" aria-hidden="true">${this._mrWm()}</div></nav>${this._mrCard ? this._mrCardHtml(list) : ""}${this._mrBell ? this._mrBellHtml(H, list) : ""}${this._mrInfo ? this._mrInfoHtml() : ""}`;
  }
  /* Wasserzeichen „STROM & WÄRME“ wie am Desktop, feste Größe fürs Handy */
  _mrWm() {
    const u = "mrwm" + Math.random().toString(36).slice(2, 7), w = 236, fs = 10.5, h = fs + 4;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="${u}g" x1="0" x2="1"><stop offset="0" stop-color="#fde68a"/><stop offset=".45" stop-color="#fbbf24"/><stop offset=".62" stop-color="#fb923c"/><stop offset="1" stop-color="#f87171"/></linearGradient><linearGradient id="${u}l" x1="0" x2="1"><stop offset="0" stop-color="#fbbf24" stop-opacity="0"/><stop offset="1" stop-color="#fbbf24" stop-opacity=".9"/></linearGradient><linearGradient id="${u}r" x1="0" x2="1"><stop offset="0" stop-color="#f87171" stop-opacity=".9"/><stop offset="1" stop-color="#f87171" stop-opacity="0"/></linearGradient></defs><rect x="0" y="${h / 2 - .5}" width="${w * .17}" height="1" fill="url(#${u}l)"/><rect x="${w * .83}" y="${h / 2 - .5}" width="${w * .17}" height="1" fill="url(#${u}r)"/><text x="${w / 2}" y="${fs}" text-anchor="middle" font-family="Roboto,Arial,sans-serif" font-weight="600" font-size="${fs}" letter-spacing="${(fs * .29).toFixed(1)}" fill="url(#${u}g)" fill-opacity=".55" stroke="url(#${u}g)" stroke-width=".4">STROM <tspan font-weight="300">&amp;</tspan> WÄRME</text></svg>`;
  }
  /* Kopf fürs Handy umbauen: wird nach jedem Neuaufbau aus _kdApply aufgerufen */
  _mrMobDock(bar) {
    if (!bar) return;
    const nav = bar.nextElementSibling && bar.nextElementSibling.classList.contains("mrfm") ? bar.nextElementSibling : bar.querySelector(":scope > .mrfm");
    if (!nav || !this._mrMob()) { bar.classList.remove("mrmob"); return; }
    if (nav.parentNode !== bar) bar.appendChild(nav);
    bar.classList.add("mrmob");
    if (this._edit || (bar.parentNode && bar.parentNode.querySelector(":scope > .n2edf"))) this._n2EdFuss(bar);   /* nur beim Anpassen, die Methode liegt im Nachladepaket; N6.7c: „Fertig“ beim Anpassen */
    /* Logo mit „N“-Punkt (tippen: Info) */
    const lg = bar.querySelector(".brand > .blogo");
    if (lg) { const w = document.createElement("button"); w.className = "mrlgw"; w.setAttribute("data-act", "mdrinfo"); w.setAttribute("aria-label", "Info zu Strom & Wärme"); lg.replaceWith(w); w.appendChild(lg); const i = document.createElement("i"); i.textContent = "N"; w.appendChild(i); }
    /* Unterzeile: „Modul 19 · Beschreibung“ */
    const bd = bar.querySelector(".brand > div:not(.mrlgw)");
    if (bd && !bd.querySelector(".mrsub")) {
      const cur = this._mdList().find((m) => m.id === this._mdActive()), tg = bd.querySelector(".tag");
      const s = document.createElement("small"); s.className = "mrsub";
      s.textContent = [cur && !cur.start && (cur.n || cur.num0) ? "Modul " + cur.n : "", tg ? tg.textContent.trim() : ""].filter(Boolean).join(" · ");
      if (s.textContent) bd.appendChild(s);
    }
    /* Glocke und „⋯“ in die erste Zeile */
    const hb = nav.querySelector(".mrhb"), br = bar.querySelector(".brand");
    if (hb && br) br.after(hb);
    bar.querySelectorAll(".mrbell > svg:not(.gx)").forEach((e) => this._kdIco(e, "bell"));
    this._mrPlace();
    /* Leiste: aktives Modul beim Wechsel in die Mitte rollen, sonst die Stelle behalten */
    const sc = nav.querySelector(".mrsc"), onb = sc && sc.querySelector(".mrb.on");
    if (sc) {
      if (this._mrCt !== this._mdActive() && onb) { sc.scrollLeft = onb.offsetLeft - sc.offsetLeft - sc.clientWidth / 2 + onb.offsetWidth / 2; this._mrSL = sc.scrollLeft; this._mrCt = this._mdActive(); }   /* Stelle gleich merken: ein Neuaufbau vor dem Scroll-Ereignis setzte sie sonst auf 0 zurück */ else sc.scrollLeft = this._mrSL || 0;
      sc.addEventListener("scroll", () => { this._mrSL = sc.scrollLeft; }, { passive: true });
    }
    /* „Mehr“: Kachelfläche unter dem Kopf mit den übrigen Kopf-Knöpfen */
    const old = bar.parentNode && bar.parentNode.querySelector(":scope > .mrmore2"); if (old) old.remove();
    if (!this._mrMore) return;
    const T = [];
    const add = (act, gx, lab, n, cls) => { if (!T.some((x) => x[0] === act)) T.push([act, gx, lab, n || 0, cls || ""]); };
    const has = (act) => [...bar.querySelectorAll(`[data-act="${act}"]`)].find((e) => !e.closest(".mrfm,.mrhb,.brand"));   /* Kopf-Knöpfe: in .barR oder (Startseite) direkt im Kopf */
    if (this._n2H && this._n2H()) add("n2suche", "search", "Suchen");   /* next2 N2.6 */
    if (has("mdst")) add("mdst", "tune", "Einstellungen");
    if (has("tmopen")) add("tmopen", "tablet", "Tablet-Modus");
    const sp = has("spnopen"); if (sp) { const bl = sp.querySelector(".bl"); add("spnopen", "star", "Sponsor" + (bl && bl.textContent.trim() ? " " + bl.textContent.trim() : ""), 0, sp.classList.contains("gold") ? "gold" : ""); }
    if (this._admin()) { add("labopen", "labs", "Labs", this._labCount ? this._labCount() : 0); add("igopen", "store", "Store", this._stoTodoJetzt()); }
    if (has("supopen")) add("supopen", "chat", "Support");
    if (has("supmail")) add("supmail", "mail", "E-Mail");
    if (has("edit")) add("edit", "pencil", "Anpassen");
    const sh = document.createElement("div"); sh.className = "mrmore2"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "Mehr");
    sh.innerHTML = `<h4>MEHR</h4><div class="mrmg" style="--n:${T.length <= 6 ? 3 : 4}">${T.map(([act, gx, lab, n, cls]) => `<button class="mrmk ${cls}" data-act="${act}">${this._gx(gx, 30) || ic(gx, 26)}<span>${esc(lab)}</span>${n ? `<i class="sdot">${n}</i>` : ""}</button>`).join("")}</div>`;
    sh.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("[data-act]")) this._mrMore = false; });
    bar.after(sh);
    sh.style.cssText = `position:sticky;z-index:7;top:calc(env(safe-area-inset-top,0px) + ${bar.offsetHeight + 8}px)`;   /* N6.7c: auch nach dem Scrollen unter dem Kopf zu sehen */
  }
  /* ================= Modul 1 · Raumkarte 2.0 (Konzept „Neue Optik“, Teil B, D und G3) =================
     Bild oben, Zahl in der Mitte, Rest im Menü „⋯“. Raumbilder als Vektorgrafik (7 Raumtypen + Messraum),
     der Zustand ist als Licht, Fenster und Heizkörper im Bild zu sehen. Eigene Fotos haben Vorrang.
     Einstellungen: layout.rk = { old: Raumkarten wie bisher, anim: aus | dezent | voll }, layout.rtype = { Raum-ID: Raumtyp }.
     Gegen Flackern (K4): Das Raumbild trägt data-kk (Raum, Typ, Zustand, Tag/Nacht). Ändert sich nur die Temperatur,
     bleibt das alte Bild im DOM stehen (siehe _render), Bewegungen laufen ohne Sprung weiter. */
  static RK_TYPES = [["wohnen", "Wohnzimmer"], ["schlafen", "Schlafzimmer"], ["bad", "Bad"], ["kind", "Kinderzimmer"], ["kueche", "Küche"], ["buero", "Büro"], ["flur", "Flur / Ankleide"], ["esszimmer", "Esszimmer"], ["wintergarten", "Wintergarten"], ["hwr", "Keller / Hauswirtschaft"], ["werkstatt", "Werkstatt / Hobby"], ["fitness", "Fitness"], ["dachboden", "Dachboden"], ["garage", "Garage"], ["carport", "Carport / Außen"]];
  static RK_COL = { heizt: "#fb923c", ok: "#2dd4bf", offen: "#60a5fa", gekippt: "#60a5fa", pause: "#f59e0b", nacht: "#a78bfa", hoff: "#94a3b8", aus: "#94a3b8" };
  /* Animationen: eine Einstellung für alle Module (Aus · Dezent · Voll); im Tablet-Modus eigene Stufe, Standard „Aus“ */
  _rkCfg() { const k = this._cfg.layout.rk || {}, A = ["aus", "dezent", "voll"], norm = A.includes(k.anim) ? k.anim : "dezent", tab = A.includes(k.tanim) ? k.tanim : "aus", tm = !!(this._tmOn && this._tmOn()); return { old: !!k.old || false, anim: tm ? tab : norm, norm, tab, tm }; }
  _rkOn() { return !this._rkCfg().old; }

  /* ---------- Raumbild (Vektor) ---------- */
  _rkArt(type, s, o = {}) {
    const u = "rk" + (this.constructor._gxN = ((this.constructor._gxN || 0) + 1) % 1e6) + "_", q = (n) => u + n;
    const col = s.col, k = s.k, night = s.night, heat = k === "heizt", warm = heat || (s.t0 && s.act === "heating" && !s.anyOpen && k !== "pause");
    const winK = s.open.length ? "open" : s.tilt.length ? "tilt" : "closed", mess = type === "mess" || !!o.ms, outd = type === "carport", norad = type === "garage" || outd;
    const lg = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${q(id)}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([of, c, a]) => `<stop offset="${of}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("")}</linearGradient>`;
    const W = "var(--rk-w)", F = "var(--rk-f)", T = "var(--rk-t)";
    /* Lampe je Raumtyp: [x, y] des Lichts */
    const LP = { wohnen: [300, 52], schlafen: [142, 80], bad: [230, 18], kind: [258, 34], kueche: [250, 56], buero: [282, 64], flur: [165, 28], mess: [240, 30], esszimmer: [220, 40], wintergarten: [250, 30], hwr: [180, 22], werkstatt: [230, 30], fitness: [260, 26], dachboden: [200, 40], garage: [170, 18], carport: [36, 56] }[type] || [260, 40];
    const glowA = { heizt: .5, ok: .34, offen: .4, gekippt: .32, pause: .34, nacht: .42, hoff: .2, aus: 0 }[k] ?? .3;
    let d = `<defs>${lg("sky", night ? [[0, "#0b1530"], [1, "#1e2a52"]] : [[0, "#9fd3ff"], [1, "#e6f4ff"]])}
      <radialGradient id="${q("gl")}" cx="${(LP[0] + 60) / 440}" cy="${LP[1] / 150}" r=".5"><stop offset="0" stop-color="${col}" stop-opacity="${glowA}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>
      ${lg("rad", warm ? [[0, "#fed7aa"], [.5, "#fb923c"], [1, "#c2410c"]] : [[0, "#ffffff"], [1, "#cbd5e1"]], 1, 0)}
      ${lg("wood", [[0, "#c08552"], [1, "#7c4a24"]])}${lg("fl", [[0, "var(--rk-f)"], [1, "var(--rk-f2)"]])}
      ${lg("hw", [[0, "#f97316", .9], [1, "#f97316", 0]])}${lg("scr", [[0, "#0ea5e9"], [1, "#0369a1"]])}</defs>`;
    /* Raum: Wand, Boden, Sockelleiste */
    d += `<rect x="-60" width="440" height="150" style="fill:${W}"/><rect x="-60" y="112" width="440" height="38" fill="url(#${q("fl")})"/><rect x="-60" y="110" width="440" height="3" style="fill:${T}"/>`;
    d += [-20, 40, 100, 160, 220, 280, 340].map((x) => `<path d="M${x} 113 L${x - 16 + (x - 160) * .25} 150" style="stroke:${T}" stroke-width=".8" opacity=".35"/>`).join("");
    if (outd) {
      const frost = this._out().t != null && this._out().t <= 0;
      d += `<rect x="-60" width="440" height="112" fill="url(#${q("sky")})"/>` + (night ? `<circle cx="300" cy="22" r="8" fill="#fef3c7"/><circle cx="303" cy="19" r="7" fill="#1a2547"/>${[[120, 14], [180, 30], [250, 10], [330, 40], [200, 8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="#fff" opacity=".8"/>`).join("")}` : `<circle cx="300" cy="22" r="9" fill="#fde68a"/><path d="M150 26 q8 -10 17 -3 q8 -8 16 1 q7 -1 8 6 h-41z" fill="#fff" opacity=".85"/>`) +
        `<path d="M-60 96 q60 -12 120 -2 q70 -12 140 0 q80 -12 180 0 V112 H-60z" fill="${night ? "#1f3b2c" : "#4ade80"}" opacity=".7"/><rect x="-60" y="104" width="440" height="8" fill="${night ? "#1d3328" : "#22c55e"}" opacity=".6"/>` +
        `<rect x="-60" y="112" width="440" height="38" fill="${night ? "#2b3138" : "#9ca3af"}"/>${[118, 126, 134, 142].map((y) => `<path d="M-60 ${y} H380" stroke="#6b7280" stroke-width=".7" opacity=".6"/>`).join("")}` +
        `<rect x="-60" y="10" width="110" height="102" fill="${night ? "#4b4038" : "#e7d8c3"}"/><rect x="-60" y="4" width="116" height="8" fill="#7f1d1d"/><rect x="6" y="52" width="26" height="60" rx="2" fill="#7c4a24"/><circle cx="27" cy="83" r="1.6" fill="#fde68a"/>` +
        `<rect x="66" y="16" width="270" height="7" fill="#8a5a2b"/><rect x="66" y="12" width="270" height="4" fill="#5b3a1e"/>${frost ? `<rect x="64" y="8" width="274" height="5" rx="2.5" fill="#f8fafc"/>` : ""}` +
        [76, 200, 324].map((x) => `<rect x="${x}" y="23" width="6" height="94" fill="url(#${q("wood")})"/>`).join("") + `<ellipse cx="200" cy="128" rx="96" ry="6" fill="#000" opacity=".2"/>`;
    }
    /* Fenster */
    if (!outd) {
    const wx = 28, wy = 20, ww = 70, wh = 64, mid = wx + ww / 2;
    d += `<rect x="${wx - 4}" y="${wy - 4}" width="${ww + 8}" height="${wh + 8}" rx="4" fill="#e2e8f0" stroke="#64748b" stroke-opacity=".45"/><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="url(#${q("sky")})"/>`;
    d += night ? `<circle cx="${wx + 52}" cy="${wy + 16}" r="7" fill="#fef3c7"/><circle cx="${wx + 55}" cy="${wy + 13}" r="6" fill="#1a2547"/>${[[10, 10], [22, 26], [40, 8], [14, 44], [58, 40]].map(([x, y]) => `<circle cx="${wx + x}" cy="${wy + y}" r=".9" fill="#fff" opacity=".85"/>`).join("")}`
      : `<circle cx="${wx + 52}" cy="${wy + 16}" r="7" fill="#fde68a" opacity=".9"/><path d="M${wx + 8} ${wy + 40} q6 -8 13 -2 q6 -6 12 1 q5 -1 6 5 h-31z" fill="#fff" opacity=".9"/><path d="M${wx} ${wy + wh} l18 -16 l14 10 l20 -18 l18 24z" fill="#86c5a0" opacity=".55"/>`;
    d += `<rect x="${wx}" y="${wy}" width="${ww / 2}" height="${wh}" fill="none" stroke="#f8fafc" stroke-width="3"/><path d="M${wx + 4} ${wy + 30} L${wx + 22} ${wy + 6}" stroke="#fff" stroke-width="3" opacity=".25"/>`;
    if (winK === "closed") d += `<rect x="${mid}" y="${wy}" width="${ww / 2}" height="${wh}" fill="none" stroke="#f8fafc" stroke-width="3"/><rect x="${mid + 4}" y="${wy + wh / 2 - 4}" width="2.2" height="8" rx="1" fill="#64748b"/>`;
    else if (winK === "open") d += `<path d="M${mid} ${wy - 1} L${mid + 30} ${wy + 9} L${mid + 30} ${wy + wh - 3} L${mid} ${wy + wh + 1}z" fill="#e0f2fe" fill-opacity=".35" stroke="#f8fafc" stroke-width="3" stroke-linejoin="round"/><rect x="${mid + 25}" y="${wy + wh / 2}" width="2.2" height="8" rx="1" fill="#64748b"/>`;
    else d += `<path d="M${mid + 7} ${wy + 6} L${mid + ww / 2 + 7} ${wy + 6} L${mid + ww / 2} ${wy + wh} L${mid} ${wy + wh}z" fill="#e0f2fe" fill-opacity=".3" stroke="#f8fafc" stroke-width="3" stroke-linejoin="round"/><path d="M${mid} ${wy} L${mid + 7} ${wy + 6} M${mid + ww / 2} ${wy} L${mid + ww / 2 + 7} ${wy + 6}" stroke="#94a3b8" stroke-width="1.4"/>`;
    d += `<rect x="${wx - 7}" y="${wy + wh + 3}" width="${ww + 14}" height="4" rx="2" fill="#cbd5e1"/>`;
    if (winK !== "closed") d += `<g class="aw">${[0, 1, 2].slice(0, winK === "open" ? 3 : 2).map((i) => `<path class="aw${i}" d="M${mid + 14} ${wy + 18 + i * 14} q10 -5 20 0 t20 0" fill="none" stroke="#7dd3fc" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>`).join("")}</g>`;
    }
    /* Heizkörper (Messraum: Sensor statt Heizkörper; Garage und Carport ohne) */
    if (!mess && !norad) {
      const rx = 32, ry = 92;
      d += `<rect x="${rx}" y="${ry}" width="62" height="3.5" rx="1.7" fill="${warm ? "#ea580c" : "#94a3b8"}"/>` + [0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${rx + 1 + i * 8.6}" y="${ry + 1}" width="6.4" height="17" rx="3" fill="url(#${q("rad")})"/>`).join("") +
        `<circle cx="${rx + 66}" cy="${ry + 12}" r="3.6" fill="${k === "pause" ? "#f59e0b" : warm ? "#fbbf24" : "#64748b"}" stroke="#fff" stroke-width="1.2"/>`;
      if (warm) d += `<g class="hw">${[0, 1, 2].map((i) => `<path class="hw${i}" d="M${rx + 12 + i * 19} ${ry - 3} q-4 -5 0 -10 q4 -5 0 -10" fill="none" stroke="url(#${q("hw")})" stroke-width="2.6" stroke-linecap="round"/>`).join("")}</g>`;
    }
    /* Möbel je Raumtyp */
    const lamp = (x, y, sh = 1) => `<g class="lg"><circle cx="${x}" cy="${y}" r="${16 * sh}" fill="${col}" opacity="${k === "aus" ? 0 : .22}"/></g>`;
    const plant = (x, y, s2 = 1) => `<path d="M${x - 6 * s2} ${y} h${12 * s2} l-2 ${12 * s2} h${-8 * s2}z" fill="#b45309"/><path d="M${x} ${y} q-12 -8 -9 -20 q7 6 9 20 q2 -16 11 -20 q2 12 -11 20 q-2 -12 -1 -24 q6 10 1 24" fill="#22c55e"/>`;
    const frame = (x, y, w2, h2) => `<rect x="${x}" y="${y}" width="${w2}" height="${h2}" rx="2" fill="#f8fafc" opacity=".9"/><rect x="${x + 3}" y="${y + 3}" width="${w2 - 6}" height="${h2 - 6}" fill="#bfdbfe"/><path d="M${x + 3} ${y + h2 - 3} l${w2 * .3} ${-h2 * .45} l${w2 * .2} ${h2 * .25} l${w2 * .2} ${-h2 * .3} l${w2 * .3 - 6} ${h2 * .5}z" fill="#60a5fa"/><circle cx="${x + w2 * .72}" cy="${y + h2 * .32}" r="${h2 * .1}" fill="#fde68a"/>`;
    const car = (x, y, c = "#2563eb") => `<ellipse cx="${x + 80}" cy="${y + 36}" rx="84" ry="4" fill="#000" opacity=".25"/><path d="M${x} ${y + 26} q0 -12 12 -14 l20 -3 q14 -14 34 -16 h34 q18 1 30 14 l18 4 q12 3 12 15 v8 h-160z" fill="${c}"/>` +
      `<path d="M${x + 38} ${y + 8} q12 -11 28 -12 h12 v13z M${x + 84} ${y - 4} h8 q14 1 24 13 h-32z" fill="#bfdbfe" opacity=".9"/><rect x="${x}" y="${y + 24}" width="160" height="3" fill="#000" opacity=".15"/>` +
      [x + 34, x + 128].map((cx) => `<circle cx="${cx}" cy="${y + 34}" r="11" fill="#1f2937"/><circle cx="${cx}" cy="${y + 34}" r="5" fill="#cbd5e1"/>`).join("") + `<rect x="${x + 152}" y="${y + 18}" width="7" height="4" rx="2" fill="#fde68a"/><rect x="${x + 1}" y="${y + 18}" width="5" height="4" rx="2" fill="#f87171"/>`;
    const F1 = {
      wohnen: () => frame(160, 24, 56, 36) + `<ellipse cx="215" cy="134" rx="92" ry="8" style="fill:${T}" opacity=".5"/>` +
        `<rect x="140" y="76" width="148" height="28" rx="10" fill="#4f6d8a"/><rect x="148" y="80" width="64" height="22" rx="8" fill="#6b8bab"/><rect x="216" y="80" width="64" height="22" rx="8" fill="#6b8bab"/>` +
        `<rect x="132" y="96" width="164" height="22" rx="8" fill="#5b7a99"/><rect x="128" y="88" width="16" height="32" rx="7" fill="#4a6683"/><rect x="284" y="88" width="16" height="32" rx="7" fill="#4a6683"/>` +
        `<rect x="152" y="86" width="18" height="15" rx="5" fill="#f59e0b"/><rect x="258" y="86" width="18" height="15" rx="5" fill="#2dd4bf"/><rect x="140" y="119" width="4" height="7" fill="#334155"/><rect x="284" y="119" width="4" height="7" fill="#334155"/>` +
        lamp(300, 52) + `<path d="M300 58 v62 M292 122 h16" stroke="#94a3b8" stroke-width="2.4"/><path d="M290 40 h20 l5 16 h-30z" fill="${k === "aus" ? "#cbd5e1" : col}" opacity=".95"/>` + plant(116, 108, .8),
      schlafen: () => frame(214, 22, 50, 32) + `<rect x="168" y="66" width="132" height="44" rx="8" fill="url(#${q("wood")})"/><rect x="164" y="98" width="140" height="18" rx="6" fill="#f1f5f9"/>` +
        `<path d="M206 94 h96 v26 h-96z" fill="#6366f1"/><path d="M206 94 h96 v6 h-96z" fill="#818cf8"/><rect x="172" y="88" width="30" height="12" rx="6" fill="#ffffff"/><rect x="170" y="116" width="5" height="10" fill="#5b3a1e"/><rect x="295" y="116" width="5" height="10" fill="#5b3a1e"/>` +
        `<rect x="126" y="96" width="32" height="28" rx="3" fill="url(#${q("wood")})"/><path d="M130 110 h24" stroke="#5b3a1e" stroke-width="1.2"/>` + lamp(142, 80, .9) + `<path d="M142 84 v12" stroke="#94a3b8" stroke-width="2"/><path d="M133 72 h18 l3 12 h-24z" fill="${k === "aus" ? "#cbd5e1" : col}"/>`,
      bad: () => `<g opacity=".5">${[64, 76, 88, 100].map((y) => `<path d="M118 ${y} H320" style="stroke:${T}" stroke-width=".9"/>`).join("")}${[130, 150, 170, 190, 210, 230, 250, 270, 290, 310].map((x) => `<path d="M${x} 58 V110" style="stroke:${T}" stroke-width=".9"/>`).join("")}</g>` +
        `<rect x="118" y="58" width="202" height="2" style="fill:${T}"/><ellipse cx="230" cy="40" rx="20" ry="16" fill="#e2e8f0"/><ellipse cx="230" cy="40" rx="16.5" ry="12.5" fill="#bfdbfe"/><path d="M220 34 l10 -6" stroke="#fff" stroke-width="2" opacity=".6"/>` +
        lamp(230, 18, .9) + `<rect x="218" y="14" width="24" height="5" rx="2.5" fill="${k === "aus" ? "#cbd5e1" : col}"/>` +
        `<path d="M160 92 h140 v10 q0 22 -24 22 h-92 q-24 0 -24 -22z" fill="#f8fafc" stroke="#94a3b8" stroke-opacity=".6"/><rect x="156" y="88" width="148" height="7" rx="3.5" fill="#e2e8f0"/><path d="M164 95 h132" stroke="#7dd3fc" stroke-width="3" opacity=".8"/>` +
        `<path d="M290 88 v-16 q0 -6 -6 -6 h-6" fill="none" stroke="#94a3b8" stroke-width="3"/><rect x="172" y="122" width="5" height="6" fill="#94a3b8"/><rect x="284" y="122" width="5" height="6" fill="#94a3b8"/>` +
        `<path d="M128 66 h18" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/><rect x="130" y="66" width="14" height="30" rx="2" fill="#2dd4bf"/><path d="M130 88 h14" stroke="#fff" stroke-width="2" opacity=".6"/>`,
      kind: () => `<path d="M112 12 q100 18 208 0" fill="none" stroke="#94a3b8" stroke-width="1"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const x = 124 + i * 25, y = 14 + Math.sin((i + .5) / 8 * Math.PI) * 9; return `<path d="M${x} ${y} l7 0 l-3.5 9z" fill="${["#f472b6", "#fbbf24", "#60a5fa", "#34d399"][i % 4]}"/>`; }).join("") +
        `<rect x="140" y="34" width="34" height="44" rx="3" fill="#1e293b" opacity=".85"/><path d="M157 42 q8 8 6 22 h-12 q-2 -14 6 -22z" fill="#f8fafc"/><circle cx="157" cy="54" r="3" fill="#60a5fa"/><path d="M151 64 l-4 6 h6z M163 64 l4 6 h-6z" fill="#f87171"/><path d="M155 70 l2 5 l2 -5z" fill="#fbbf24"/><circle cx="146" cy="40" r="1" fill="#fff"/><circle cx="168" cy="72" r="1" fill="#fff"/>` +
        `<rect x="196" y="78" width="104" height="36" rx="6" fill="#fbcfe8"/><rect x="200" y="96" width="98" height="18" rx="5" fill="#f8fafc"/><path d="M226 92 h72 v24 h-72z" fill="#f472b6"/>${[232, 246, 260, 274, 288].map((x) => `<rect x="${x}" y="92" width="6" height="24" fill="#fbbf24" opacity=".8"/>`).join("")}<rect x="204" y="88" width="20" height="10" rx="5" fill="#fff"/><rect x="200" y="114" width="4" height="10" fill="#9d174d"/><rect x="292" y="114" width="4" height="10" fill="#9d174d"/>` +
        `<rect x="132" y="106" width="18" height="18" rx="2" fill="#60a5fa"/><rect x="152" y="106" width="18" height="18" rx="2" fill="#fbbf24"/><rect x="142" y="88" width="18" height="18" rx="2" fill="#f87171"/><text x="141" y="119" font-size="11" font-weight="700" fill="#fff" text-anchor="middle" font-family="system-ui,sans-serif">A</text><text x="161" y="119" font-size="11" font-weight="700" fill="#fff" text-anchor="middle" font-family="system-ui,sans-serif">B</text><text x="151" y="101" font-size="11" font-weight="700" fill="#fff" text-anchor="middle" font-family="system-ui,sans-serif">C</text>` +
        lamp(258, 34, .8) + `<circle cx="258" cy="40" r="8" fill="${k === "aus" ? "#cbd5e1" : col}"/><path d="M258 18 v14" stroke="#94a3b8" stroke-width="1.5"/>`,
      kueche: () => `<g opacity=".45">${[64, 76].map((y) => `<path d="M118 ${y} H320" style="stroke:${T}" stroke-width=".9"/>`).join("")}${[140, 164, 188, 212, 236, 260, 284, 308].map((x) => `<path d="M${x} 56 V88" style="stroke:${T}" stroke-width=".9"/>`).join("")}</g>` +
        `<rect x="196" y="14" width="124" height="38" rx="3" fill="#f1f5f9" stroke="#94a3b8" stroke-opacity=".5"/>${[196, 238, 280].map((x) => `<rect x="${x + 2}" y="16" width="38" height="34" rx="2" fill="#e2e8f0"/><rect x="${x + 18}" y="42" width="8" height="2.4" rx="1" fill="#64748b"/>`).join("")}` +
        lamp(250, 56, 1.1) + `<rect x="200" y="52" width="116" height="3" fill="${k === "aus" ? "#cbd5e1" : col}"/>` +
        `<path d="M140 28 h48 l-6 18 h-36z" fill="#94a3b8"/><rect x="160" y="8" width="8" height="22" fill="#94a3b8"/>` +
        `<rect x="118" y="88" width="202" height="6" rx="2" fill="#475569"/><rect x="118" y="94" width="202" height="30" fill="#f1f5f9" stroke="#94a3b8" stroke-opacity=".5"/>${[118, 162, 206, 250].map((x) => `<rect x="${x + 2}" y="96" width="40" height="26" rx="2" fill="#e2e8f0"/><rect x="${x + 16}" y="99" width="12" height="2.4" rx="1" fill="#64748b"/>`).join("")}` +
        `<rect x="142" y="84" width="44" height="4" rx="1" fill="#1f2937"/><path d="M150 70 h28 v12 q0 4 -4 4 h-20 q-4 0 -4 -4z" fill="#ef4444"/><rect x="146" y="68" width="36" height="4" rx="2" fill="#b91c1c"/>` +
        plant(300, 76, .55),
      buero: () => `<rect x="126" y="22" width="52" height="4" fill="url(#${q("wood")})"/><rect x="126" y="48" width="52" height="4" fill="url(#${q("wood")})"/>${[["#ef4444", 8, 18], ["#3b82f6", 6, 20], ["#fbbf24", 7, 16], ["#10b981", 5, 19], ["#a78bfa", 7, 17]].map(([c, w2, h2], i, a) => { const x = 130 + a.slice(0, i).reduce((s2, z) => s2 + z[1] + 1.5, 0); return `<rect x="${x}" y="${22 - h2}" width="${w2}" height="${h2}" fill="${c}"/>`; }).join("")}${[["#0ea5e9", 9, 16], ["#f97316", 6, 18], ["#64748b", 8, 14]].map(([c, w2, h2], i) => `<rect x="${132 + i * 11}" y="${48 - h2}" width="${w2}" height="${h2}" fill="${c}"/>`).join("")}` +
        `<rect x="150" y="86" width="150" height="6" rx="2" fill="url(#${q("wood")})"/><rect x="156" y="92" width="5" height="34" fill="#5b3a1e"/><rect x="290" y="92" width="5" height="34" fill="#5b3a1e"/>` +
        `<rect x="202" y="50" width="62" height="34" rx="3" fill="#1f2937"/><rect x="205" y="53" width="56" height="27" rx="1.5" fill="url(#${q("scr")})" opacity="${k === "aus" ? .4 : 1}"/><path d="M209 74 l9 -7 l8 4 l9 -10 l10 6 l12 -8" fill="none" stroke="#a7f3d0" stroke-width="1.6"/><rect x="230" y="84" width="6" height="3" fill="#475569"/>` +
        `<path d="M212 104 h40" stroke="#334155" stroke-width="6" stroke-linecap="round"/><rect x="216" y="80" width="32" height="24" rx="6" fill="#334155"/><path d="M232 106 v14 M220 124 h24" stroke="#475569" stroke-width="3" stroke-linecap="round"/>` +
        lamp(282, 64, .9) + `<path d="M276 86 l6 -16 l-8 -6" fill="none" stroke="#94a3b8" stroke-width="2.4"/><path d="M266 58 l14 -4 l2 10z" fill="${k === "aus" ? "#cbd5e1" : col}"/>` + plant(124, 112, .7),
      flur: () => `<rect x="204" y="22" width="96" height="98" rx="3" fill="url(#${q("wood")})"/><path d="M252 24 v94" stroke="#5b3a1e" stroke-width="1.6"/><rect x="244" y="64" width="2.6" height="12" rx="1" fill="#fde68a"/><rect x="258" y="64" width="2.6" height="12" rx="1" fill="#fde68a"/><rect x="208" y="118" width="6" height="7" fill="#5b3a1e"/><rect x="290" y="118" width="6" height="7" fill="#5b3a1e"/>` +
        `<rect x="124" y="40" width="64" height="5" rx="2" fill="url(#${q("wood")})"/>${[136, 156, 176].map((x) => `<circle cx="${x}" cy="47" r="2.2" fill="#94a3b8"/>`).join("")}` +
        `<path d="M136 48 l-10 10 l2 36 h16 l2 -36z" fill="#0ea5e9"/><path d="M156 48 l-9 8 l1 30 h16 l1 -30z" fill="#f59e0b"/><path d="M176 48 q-6 4 -5 12 l-2 18 h14 l-1 -18 q1 -8 -6 -12z" fill="#a78bfa"/>` +
        `<rect x="124" y="104" width="66" height="6" rx="2" fill="url(#${q("wood")})"/><rect x="128" y="110" width="4" height="14" fill="#5b3a1e"/><rect x="182" y="110" width="4" height="14" fill="#5b3a1e"/><path d="M136 124 h14 q2 -6 -4 -6 h-10z M154 124 h14 q2 -6 -4 -6 h-10z" fill="#1f2937"/>` +
        lamp(165, 28, .9) + `<path d="M165 0 v20" stroke="#94a3b8" stroke-width="1.5"/><path d="M155 30 q10 -14 20 0z" fill="${k === "aus" ? "#cbd5e1" : col}"/>`,
      esszimmer: () => frame(250, 26, 46, 30) + lamp(220, 40, 1.1) + `<path d="M220 0 v30" stroke="#94a3b8" stroke-width="1.5"/><path d="M204 40 q16 -16 32 0z" fill="${k === "aus" ? "#cbd5e1" : col}"/>` +
        [150, 196, 242].map((x) => `<path d="M${x} 66 h20 v30" fill="none" stroke="#7c4a24" stroke-width="4" stroke-linecap="round"/>`).join("") +
        `<rect x="140" y="90" width="150" height="6" rx="2" fill="url(#${q("wood")})"/><rect x="148" y="96" width="5" height="28" fill="#5b3a1e"/><rect x="278" y="96" width="5" height="28" fill="#5b3a1e"/>` +
        `<ellipse cx="180" cy="89" rx="10" ry="2.5" fill="#f8fafc"/><ellipse cx="236" cy="89" rx="10" ry="2.5" fill="#f8fafc"/><rect x="204" y="78" width="6" height="11" rx="2" fill="#e2e8f0"/><path d="M216 84 q4 -8 8 0z" fill="#22c55e"/>` + plant(304, 112, .7),
      wintergarten: () => `<rect x="112" y="6" width="214" height="104" fill="url(#${q("sky")})" opacity=".85"/>${[112, 166, 220, 274, 326].map((x) => `<rect x="${x - 2}" y="6" width="4" height="104" fill="#f8fafc"/>`).join("")}<rect x="110" y="56" width="218" height="3" fill="#f8fafc"/><rect x="110" y="4" width="218" height="4" fill="#f8fafc"/>` +
        `<path d="M118 104 q30 -14 60 -6 q30 -12 60 -2" fill="#4ade80" opacity=".5"/>` + plant(140, 104, 1.4) + plant(300, 106, 1.2) +
        `<path d="M200 90 q0 -24 22 -24 q22 0 22 24 v14 h-44z" fill="#d6a76c"/><path d="M204 92 q18 -8 36 0 v10 h-36z" fill="#f1f5f9"/><rect x="204" y="104" width="4" height="18" fill="#a16207"/><rect x="236" y="104" width="4" height="18" fill="#a16207"/>` +
        `<ellipse cx="270" cy="112" rx="14" ry="3" fill="#a16207"/><rect x="268" y="112" width="4" height="12" fill="#a16207"/>` + lamp(250, 30, .8),
      hwr: () => `<rect x="130" y="32" width="130" height="4" fill="url(#${q("wood")})"/>${[[136, "#60a5fa"], [168, "#f59e0b"], [200, "#a3e635"], [232, "#f472b6"]].map(([x, c]) => `<rect x="${x}" y="16" width="24" height="16" rx="2" fill="${c}" opacity=".85"/>`).join("")}` +
        lamp(180, 22, .9) + `<rect x="170" y="0" width="20" height="5" fill="${k === "aus" ? "#cbd5e1" : col}"/>` +
        [[150, "#f1f5f9"], [204, "#e2e8f0"]].map(([x, c]) => `<rect x="${x}" y="70" width="48" height="52" rx="5" fill="${c}" stroke="#94a3b8" stroke-opacity=".6"/><rect x="${x}" y="70" width="48" height="9" rx="4" fill="#cbd5e1"/><circle cx="${x + 24}" cy="${100}" r="14" fill="#94a3b8"/><circle cx="${x + 24}" cy="100" r="10" fill="#bae6fd"/><circle cx="${x + 40}" cy="74.5" r="1.8" fill="#22c55e"/>`).join("") +
        `<path d="M266 102 h36 l-4 20 h-28z" fill="#d6a76c"/><path d="M270 100 q14 -10 28 0" fill="#f472b6"/>`,
      werkstatt: () => `<rect x="134" y="20" width="150" height="58" rx="3" fill="#a16207" opacity=".55"/>${Array.from({ length: 6 }, (_, i) => Array.from({ length: 14 }, (_, j) => `<circle cx="${142 + j * 10.5}" cy="${27 + i * 9}" r=".9" fill="#422006" opacity=".6"/>`).join("")).join("")}` +
        `<path d="M150 30 v28" stroke="#64748b" stroke-width="3"/><rect x="144" y="27" width="12" height="7" rx="1.5" fill="#475569"/><path d="M178 30 l10 26" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/><circle cx="177" cy="29" r="4" fill="none" stroke="#94a3b8" stroke-width="2.5"/>` +
        `<path d="M206 32 v24" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/><path d="M230 32 v22" stroke="#f59e0b" stroke-width="3"/><rect x="226" y="52" width="8" height="12" rx="2" fill="#1f2937"/><path d="M256 30 h18 v8 h-18z" fill="#64748b"/>` +
        `<rect x="134" y="84" width="170" height="8" rx="2" fill="url(#${q("wood")})"/><rect x="140" y="92" width="6" height="32" fill="#5b3a1e"/><rect x="292" y="92" width="6" height="32" fill="#5b3a1e"/><rect x="146" y="108" width="146" height="4" fill="#7c4a24"/>` +
        `<rect x="250" y="68" width="34" height="16" rx="3" fill="#dc2626"/><rect x="262" y="64" width="10" height="5" rx="2" fill="none" stroke="#7f1d1d" stroke-width="2"/><rect x="160" y="74" width="20" height="10" fill="#475569"/>` + lamp(230, 30, .7),
      fitness: () => `<rect x="230" y="20" width="72" height="62" rx="3" fill="#bfdbfe" opacity=".45" stroke="#f8fafc" stroke-width="3"/>` + lamp(260, 26, .8) +
        `<rect x="128" y="96" width="50" height="4" rx="2" fill="#475569"/>${[134, 150, 166].map((x, i) => `<rect x="${x}" y="${88 - i * 2}" width="12" height="${8 + i * 2}" rx="2" fill="#334155"/><circle cx="${x + 6}" cy="${86 - i * 2}" r="${4 + i}" fill="#1f2937"/>`).join("")}<rect x="132" y="100" width="4" height="22" fill="#475569"/><rect x="170" y="100" width="4" height="22" fill="#475569"/>` +
        `<path d="M190 126 l90 -4 l6 6 l-92 4z" fill="#a855f7" opacity=".85"/><rect x="208" y="92" width="62" height="7" rx="3" fill="#1f2937"/><rect x="214" y="99" width="4" height="22" fill="#475569"/><rect x="260" y="99" width="4" height="22" fill="#475569"/>` +
        `<circle cx="300" cy="114" r="9" fill="#1f2937"/><path d="M294 106 q6 -9 12 0" fill="none" stroke="#1f2937" stroke-width="3.5"/>`,
      dachboden: () => `<path d="M140 0 L340 0 L340 110 Z" style="fill:${T}" opacity=".55"/>${[180, 230, 280].map((x) => `<path d="M${x} 0 L340 ${(340 - x) * .55}" stroke="url(#${q("wood")})" stroke-width="7"/>`).join("")}<path d="M140 0 L340 110" stroke="#7c4a24" stroke-width="8"/>` +
        `<rect x="146" y="92" width="34" height="28" rx="2" fill="#d6a76c"/><path d="M146 100 h34" stroke="#a16207" stroke-width="1.5"/><rect x="178" y="102" width="26" height="18" rx="2" fill="#c08552"/>` +
        `<path d="M222 98 h56 q4 0 4 4 v20 h-64 v-20 q0 -4 4 -4z" fill="#7c4a24"/><path d="M220 98 q30 -16 64 0" fill="#92400e"/><rect x="246" y="102" width="12" height="6" rx="1" fill="#fbbf24"/>` +
        lamp(200, 40, .8) + `<path d="M200 0 v34" stroke="#94a3b8" stroke-width="1.2"/><circle cx="200" cy="38" r="4.5" fill="${k === "aus" ? "#cbd5e1" : col}"/>`,
      garage: () => `<rect x="166" y="14" width="146" height="98" rx="2" fill="#cbd5e1"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="170" y="${18 + i * 15.5}" width="138" height="13" rx="1.5" fill="#e2e8f0"/>`).join("")}<rect x="166" y="10" width="146" height="5" fill="#94a3b8"/>` +
        lamp(170, 18, .9) + `<rect x="160" y="2" width="20" height="5" fill="${k === "aus" ? "#cbd5e1" : col}"/>` +
        `<rect x="112" y="40" width="4" height="70" fill="#64748b"/><rect x="112" y="60" width="40" height="3" fill="#94a3b8"/><rect x="116" y="50" width="12" height="10" fill="#f59e0b"/><rect x="132" y="52" width="16" height="8" fill="#60a5fa"/>` + car(150, 84, "#2563eb"),
      carport: () => car(118, 84, "#dc2626") + lamp(36, 56, .9) + `<rect x="30" y="52" width="12" height="8" rx="2" fill="${k === "aus" ? "#cbd5e1" : col}"/>`,
      mess: () => `<rect x="128" y="64" width="64" height="5" rx="2" fill="url(#${q("wood")})"/><rect x="134" y="44" width="18" height="20" rx="2" fill="#d6a76c"/><rect x="156" y="50" width="26" height="14" rx="2" fill="#c08552"/>` +
        lamp(240, 30, .8) + `<rect x="206" y="30" width="68" height="54" rx="10" fill="#f8fafc"/><rect x="214" y="38" width="52" height="30" rx="5" fill="#0f2a2e"/><text x="240" y="54" text-anchor="middle" font-size="12" font-weight="700" fill="#5eead4" font-family="system-ui,sans-serif">${o.mt || "--°"}</text><text x="240" y="64" text-anchor="middle" font-size="7.5" fill="#7dd3fc" font-family="system-ui,sans-serif">${o.mh || ""}</text><circle cx="240" cy="76" r="2.5" fill="${col}"/>` +
        `<rect x="128" y="88" width="190" height="34" rx="3" fill="#94a3b8" opacity=".55"/><path d="M128 104 h190" stroke="#64748b" stroke-width="1.2"/>` + plant(110, 108, .7),
    };
    d += (F1[type] || F1.wohnen)();
    /* Geräte im Raum: Elektroheizer an der Wand neben dem Fenster, Luftentfeuchter in der Ecke links */
    if (s.htr && !mess) {
      const on = htrOn(s.htr) && (Number(s.htr.watt_now) || 0) > 0, hx = 100, hy = 58;
      d += `<rect x="${hx + 1}" y="${hy + 2}" width="36" height="24" rx="5" fill="#000" opacity=".18"/><rect x="${hx}" y="${hy}" width="36" height="24" rx="5" fill="#e2e8f0" stroke="#94a3b8" stroke-opacity=".7"/>` +
        [0, 1, 2, 3, 4].map((i) => `<rect x="${hx + 5 + i * 5.6}" y="${hy + 5}" width="3.2" height="14" rx="1.6" fill="${on ? "#fb923c" : "#94a3b8"}"/>`).join("") +
        `<circle cx="${hx + 32}" cy="${hy + 3.6}" r="1.8" fill="${on ? "#fbbf24" : "#64748b"}"/>` +
        (on ? `<rect x="${hx - 6}" y="${hy - 6}" width="48" height="36" rx="12" fill="#fb923c" opacity=".18"/><g class="hw">${[0, 1].map((i) => `<path class="hw${i}" d="M${hx + 11 + i * 14} ${hy - 2} q-3 -4 0 -8 q3 -4 0 -8" fill="none" stroke="url(#${q("hw")})" stroke-width="2.2" stroke-linecap="round"/>`).join("")}</g>` +
          `<circle cx="${hx + 38}" cy="${hy - 4}" r="6" fill="#fbbf24"/><path d="M${hx + 38} ${hy - 13}v3M${hx + 38} ${hy + 2}v3M${hx + 29} ${hy - 4}h3M${hx + 44} ${hy - 4}h3" stroke="#fbbf24" stroke-width="1.6" stroke-linecap="round"/>` : "");
    }
    if ((s.lfs || []).length) {
      const L = s.lfs[0].S.live || {}, run = !!(L.running || (L.on && !L.has_pw)), fill = L.fill != null ? Math.max(0, Math.min(1, L.fill)) : null, lx = -2, ly = 80, lc = L.full || L.code === "full" ? "#f59e0b" : run ? "#22d3ee" : "#64748b";
      d += `<ellipse cx="${lx + 13}" cy="${ly + 37}" rx="15" ry="2.6" fill="#000" opacity=".25"/><rect x="${lx}" y="${ly}" width="26" height="36" rx="5" fill="#f1f5f9" stroke="#94a3b8" stroke-opacity=".7"/>` +
        [4, 7, 10].map((y) => `<rect x="${lx + 5}" y="${ly + y}" width="16" height="1.4" rx=".7" fill="#94a3b8"/>`).join("") +
        `<rect x="${lx + 5}" y="${ly + 17}" width="16" height="15" rx="2.5" fill="#dbeafe" stroke="#93c5fd" stroke-width=".8"/>` +
        (fill != null ? `<rect x="${lx + 5.5}" y="${ly + 31.5 - fill * 14}" width="15" height="${fill * 14}" rx="2" fill="${fill > .85 ? "#f59e0b" : "#38bdf8"}"/>` : "") +
        `<circle cx="${lx + 21}" cy="${ly + 14}" r="1.6" fill="${lc}"/>` +
        (run ? `<g class="aw">${[0, 1].map((i) => `<path class="aw${i}" d="M${lx + 6 + i * 8} ${ly - 3} q3 -4 0 -7 q-3 -3 0 -7" fill="none" stroke="#67e8f9" stroke-width="1.8" stroke-linecap="round" opacity=".85"/>`).join("")}</g>` : "");
    }
    if (o.ms && type !== "mess") d += `<g transform="translate(${outd ? 88 : 0} ${outd ? 16 : 0})"><rect x="100" y="24" width="30" height="24" rx="5" fill="#f8fafc" stroke="#94a3b8" stroke-opacity=".6"/><rect x="103" y="27" width="24" height="14" rx="2.5" fill="#0f2a2e"/><text x="115" y="36.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="#5eead4" font-family="system-ui,sans-serif">${o.mt || "--°"}</text><circle cx="115" cy="44.5" r="1.6" fill="${col}"/></g>`;
    /* Präsenz: Person im Raum */
    if (s.here && !outd) d += `<g transform="translate(${type === "flur" || type === "garage" ? 140 : 106} 74)"><ellipse cx="9" cy="46" rx="11" ry="2.6" fill="#000" opacity=".25"/><circle cx="9" cy="6" r="6" fill="#fcd9b6"/><path d="M3 4 q6 -8 12 0 q-2 -3 -6 -3 q-4 0 -6 3z" fill="#7c4a24"/><path d="M0 26 q0 -12 9 -12 q9 0 9 12 v6 h-18z" fill="${col}"/><rect x="2" y="31" width="6" height="14" rx="2.5" fill="#334155"/><rect x="10" y="31" width="6" height="14" rx="2.5" fill="#334155"/></g>`;
    /* Licht in Zustandsfarbe, Nacht etwas dunkler, aus = ohne Licht */
    d += `<rect class="rkgl" x="-60" width="440" height="150" fill="url(#${q("gl")})"/>`;
    return `<svg class="rk2svg" viewBox="-60 0 440 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${d}</svg>`;
  }
  /* Fenster-Uhr: läuft jede Sekunde mit (aus _tick) */
  _rkTick() {
    this.shadowRoot.querySelectorAll("svg[data-rkw]").forEach((el) => {
      const since = +el.dataset.rkw, need = +el.dataset.need || 10, mins = Math.max(0, Math.floor((Date.now() - since) / 60000)), R = 12, C = 2 * Math.PI * R, f = Math.min(1, mins / need);
      const a = el.querySelector("[data-arc]"), t = el.querySelector("[data-min]");
      if (a) { a.setAttribute("stroke-dasharray", `${(f * C).toFixed(1)} ${C.toFixed(1)}`); a.setAttribute("stroke", mins > need * 2 ? "#ef4444" : mins >= need ? "#f59e0b" : "#60a5fa"); }
      if (t && t.textContent !== mins + "′") t.textContent = mins + "′";
    });
  }
  /* ================= Modul 1 · Haus-Szene in der Kopfkarte (Konzept „Neue Optik“, Teil A1/A2) =================
     Das Haus zeigt die eigenen Räume im Schnitt, nach Etagen (Gruppen). Farbe = Zustand, Zahl = Ist-Temperatur.
     Offenes Fenster klappt auf, heizende Räume zeigen Wärmewellen. Im Keller die Wärmequelle nach Brennstoff
     (Öltank, Gastherme, Pellets, Wärmepumpe), auf dem Dach PV, wenn ein PV-Sensor gewählt ist.
     Himmel nach Tageszeit (sun.sun) und Wetter (Wetterquelle aus Haus-Werte / Darstellung).
     Antippen eines Raums springt zur Raumkarte. Einstellungen: layout.hs = { off, wx } (Darstellung). */
  _hsCfg() { const h = this._cfg.layout.hs || {}; return { on: this._rkOn() && !h.off, wx: h.wx !== false }; }
  _hsSky() {
    const st = this._hass.states, sun = st["sun.sun"], o = this._out(), c = this._hsCfg();
    const elev = sun && sun.attributes.elevation != null ? Number(sun.attributes.elevation) : null, h = new Date().getHours();
    const night = sun ? sun.state === "below_horizon" : h < 7 || h >= 19, rising = sun ? !!sun.attributes.rising : h < 12;
    const tod = !c.wx ? "day" : night ? "night" : elev != null && elev < 8 ? (rising ? "morning" : "evening") : "day";
    const w = c.wx ? o.w || "" : "", frost = c.wx && o.t != null && o.t <= 0;
    return { tod, w, frost, snow: /snow|hail/.test(w) || (frost && /snow/.test(w)), rain: /rain|pouring|lightning/.test(w), cloud: /cloud|partly|fog|rain|pouring|snow|lightning/.test(w), fog: w === "fog", storm: /lightning|windy|exceptional/.test(w), t: o.t };
  }
  /* Himmel nach Tageszeit und Wetter (gemeinsam mit der Energie-Szene in Modul 3). Erwartet die Verläufe q("sk") und q("sun"). */
  _hsSkyDraw(sky, q) {
    const night = sky.tod === "night", grey = sky.cloud && !night;
    let d = `<rect width="360" height="200" fill="url(#${q("sk")})"/>`;
    d += this._hsAurora(sky);
    if (night) d += [[24, 18], [64, 40], [108, 12], [150, 30], [232, 14], [276, 54], [204, 42], [344, 70], [20, 70], [330, 12]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? .9 : 1.4}" fill="#fff" opacity="${i % 2 ? .6 : .95}"/>`).join("") +
      `<circle cx="320" cy="32" r="22" fill="#fef3c7" opacity=".12"/><circle cx="320" cy="32" r="11" fill="#fef3c7"/><circle cx="324" cy="28" r="10" fill="${grey ? "#93a7bf" : "#1b2750"}"/>`;
    else if (!grey || sky.w === "partlycloudy") { const sx = sky.tod === "morning" ? 34 : sky.tod === "evening" ? 326 : 314, sy = sky.tod === "day" ? 32 : 60;
      d += `<circle cx="${sx}" cy="${sy}" r="30" fill="url(#${q("sun")})"/><circle cx="${sx}" cy="${sy}" r="11" fill="#fde047"/>` + (sky.tod === "day" && !grey ? `<path d="M120 30 q3 -3 6 0 q3 -3 6 0 M140 22 q2.4 -2.4 4.8 0 q2.4 -2.4 4.8 0" fill="none" stroke="#334155" stroke-width="1.1" stroke-linecap="round" opacity=".6"/>` : ""); }
    const cloud = (x, y, sc, c = "#fff", o = .92) => `<g transform="translate(${x} ${y}) scale(${sc})" opacity="${o}"><ellipse cx="18" cy="14" rx="18" ry="9" fill="${c}"/><ellipse cx="34" cy="9" rx="14" ry="10" fill="${c}"/><ellipse cx="50" cy="15" rx="13" ry="8" fill="${c}"/><rect x="6" y="14" width="52" height="9" rx="4.5" fill="${c}"/></g>`;
    if (sky.cloud) d += `<g class="hscl">${cloud(30, 30, .9, night ? "#475569" : "#fff")}${cloud(196, 18, .7, night ? "#3f4b5e" : "#fff", .85)}${cloud(286, 50, .65, night ? "#475569" : "#f8fafc")}${grey ? cloud(110, 6, .8, "#cbd5e1", .9) : ""}</g>`;
    if (sky.rain) d += `<g class="hsrn">${Array.from({ length: 30 }, (_, i) => `<path d="M${(i * 37) % 360} ${(i * 23) % 130} l-3 9" stroke="#93c5fd" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>`).join("")}</g>`;
    if (sky.snow) d += `<g class="hssn">${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 41) % 360}" cy="${(i * 29) % 150}" r="${i % 3 ? 1.5 : 2.2}" fill="#fff" opacity=".9"/>`).join("")}</g>`;
    return d;
  }
  /* ================= W7 · Sponsor-Extra: Haus-Stile und Himmel-Themen (Konzept Modul 3, W7 / Modul 1) =================
     Gilt für die Haus-Szene in Modul 1 und die Energie-Szene in Modul 3. Die Grund-Szene (Klassisch, Natürlich) bleibt für alle frei;
     die weiteren Stile und Themen gibt es mit aktivem Sponsor-Schlüssel. Ohne Sponsor wird immer die Grund-Szene gezeichnet.
     Einstellung: layout.hsx = { house: klassisch | modern | skandi | backstein | mediterran, sky: natur | pastell | nordlicht | golden } */
  static HS_HOUSE = {
    klassisch: { n: "Klassisch", wall: ["#f4ead8", "#e2d3b8"], side: ["#dcd6ca", "#c2baab"], roof: ["#c2564d", "#7a2420"] },
    modern: { n: "Modern", wall: ["#ffffff", "#e5e7eb"], side: ["#d1d5db", "#9ca3af"], roof: ["#4b5563", "#1f2937"] },
    skandi: { n: "Skandinavisch", wall: ["#c0392b", "#8e2a20"], side: ["#9b2c22", "#6d1f18"], roof: ["#374151", "#111827"] },
    backstein: { n: "Backstein", wall: ["#c2410c", "#7c2d12"], side: ["#9a3412", "#6b2410"], roof: ["#57534e", "#292524"] },
    mediterran: { n: "Mediterran", wall: ["#fef3c7", "#fde68a"], side: ["#f6d98b", "#e9c46a"], roof: ["#f97316", "#9a3412"] },
  };
  static HS_SKY = {
    natur: { n: "Natürlich", c: null },
    pastell: { n: "Pastell", c: { night: ["#312e81", "#6b21a8"], morning: ["#fbcfe8", "#e0e7ff"], evening: ["#f9a8d4", "#a5b4fc"], day: ["#a5b4fc", "#fbcfe8"] } },
    nordlicht: { n: "Nordlicht", c: { night: ["#020617", "#0c3b4a"], morning: ["#7dd3fc", "#e0f2fe"], evening: ["#0e7490", "#4c1d95"], day: ["#38bdf8", "#f0f9ff"] } },
    golden: { n: "Goldene Stunde", c: { night: ["#1e1b4b", "#7c2d12"], morning: ["#fb923c", "#fde68a"], evening: ["#ea580c", "#7e22ce"], day: ["#fdba74", "#fef3c7"] } },
  };
  _hsxOk() { return !!(this._spnS && this._spnS().active); }
  _hsx() {
    const x = this._cfg.layout.hsx || {}, K = this.constructor, ok = this._hsxOk();
    const house = ok && K.HS_HOUSE[x.house] ? x.house : "klassisch", sky = ok && K.HS_SKY[x.sky] ? x.sky : "natur";
    return { house, sky, H: K.HS_HOUSE[house], S: K.HS_SKY[sky] };
  }
  _hsSkyCols(tod) {
    const S = this._hsx().S;
    return (S.c || { night: ["#0a1430", "#26325f"], morning: ["#f7b98a", "#cfe0f7"], evening: ["#f29a6a", "#5d4b8c"], day: ["#6fbcff", "#e2f3ff"] })[tod];
  }
  /* Wand, Seitenwand und Dach im gewählten Stil; nachts dunkler */
  _hsHouseCols(night) {
    const H = this._hsx().H, d = (a) => (night ? a.map((c) => this._hsDk(c, .58)) : a);
    return { wall: d(H.wall), side: d(H.side), roof: H.roof };
  }
  /* Nordlicht: grün-violette Bänder am Nachthimmel */
  _hsAurora(sky) {
    if (this._hsx().sky !== "nordlicht" || sky.tod !== "night") return "";
    return `<g class="hsau" opacity=".55"><path d="M-10 60 C60 20 120 70 190 34 S310 40 370 18" fill="none" stroke="#34d399" stroke-width="14" stroke-linecap="round" opacity=".55"/><path d="M-10 74 C70 44 140 86 210 52 S320 60 370 36" fill="none" stroke="#a78bfa" stroke-width="9" stroke-linecap="round" opacity=".45"/><path d="M20 48 C90 18 150 52 230 26" fill="none" stroke="#6ee7b7" stroke-width="4" stroke-linecap="round" opacity=".7"/></g>`;
  }

  /* ================= Modul 1 · Elektroheizer 2.0 (Build 2 und 3): Assistent, Geräteliste, Geräte-Blatt =================
     Vier Schritte statt zwölf Felder: 1 Gerät · 2 Raum · 3 Leistung · 4 Fertig. Kommt man aus einem Raum (Raumkarte „⋯“,
     Raumeinstellungen), ist der Raum gesetzt und Schritt 2 entfällt. Speichern über fenster_heizung/heizer_add (heizer.py).
     Einstiege: Raumkarte „⋯“, Modul 1 · Einstellungen › Geräte › Elektroheizer, Grundriss (Gerät „Mobiler Heizer“), Raumeinstellungen.
     Build 3: Der eigene Reiter „Elektroheizer“ entfällt. Unter Modul 1 · Einstellungen › Geräte steht die Zeile „Elektroheizer“;
     sie öffnet die Liste (Modal „ehlist“) mit „+ hinzufügen“ und den PV-Regeln für alle Heizer. Jeder Heizer hat ein Geräte-Blatt
     (Modal „rkhtr“, auch von der Raumkarte) mit Bearbeiten (Assistent Schritt 3–4), Pausieren und „In anderen Raum stellen“ (Modal „ehmove“).
     Aktionen beginnen mit „ehx“, Eingabefelder mit data-f="ehx…". */
  static EH_TPL = [
    ["oel", "Ölradiator 2 000 W", [800, 1200, 2000], "flame"],
    ["luefter", "Heizlüfter 2 000 W", [1000, 2000], "fan"],
    ["ir", "Infrarot-Paneel", [600], "sun"],
    ["konv", "Konvektor 2 000 W", [750, 1250, 2000], "bolt"],
  ];
  static EH_HINT = /heiz|heater|radiator|lüfter|luefter|konvektor|infrarot|ofen|panel|steckdose|plug|outlet|socket/i;
  /* Alle Stile in der Reihenfolge der Teile; Nachladepakete (Tablet) fehlen, bis sie geladen sind */
  _cssAlles() {
    return `${swLazyDa("methoden") ? "" : CSS_KERN}${CSS_MAIN}${CSS_RK}${CSS_GH}${CSS_SUP}${CSS_STS}${CSS_UMF}${CSS_S2}${CSS_GOE}${CSS_SF2}${CSS_WT}${CSS_SAI}${CSS_SB}${typeof CSS_N2H !== "undefined" ? CSS_N2H : ""}${CSS_MQX}${typeof CSS_TM2 !== "undefined" ? CSS_TM2 : ""}${typeof CSS_TM2M !== "undefined" ? CSS_TM2M : ""}${typeof CSS_TM2K !== "undefined" ? CSS_TM2K : ""}${CSS_KD}${CSS_MR}${CSS_LG8}${CSS_AW}${CSS_GA2}${CSS_SPO}${(globalThis.swNext2 && globalThis.swNext2.tokensCss) || ""}:host([n2leiste]) #main .mrf,:host([n2leiste]) #main .bar .spnb,:host([n2leiste]) #main .bar .mrlab,:host([n2leiste]) #main .bar .mrsto,:host([n2leiste]) #main .bar .mrall,:host([n2leiste]) #main .bar [data-act="mdst"],:host([n2leiste]) #main .bar .mtab.labt,:host([n2leiste]) #main .bar .mtab.sto,:host([n2leiste]) #main [data-act="mdroff"],:host([n2leiste]) #main .bar{display:none!important}:host([n2leiste]) #main{padding-top:14px}:host([n2ruhe=ruhig]) .saiS{display:none!important}:host([n2ruhe=ruhig]) .saiL i{animation:none!important}:host([n2ruhe=wichtig]){--sw-thema-zeit-schnell:0ms;--sw-thema-zeit-normal:0ms;--sw-thema-zeit-ruhig:0ms}:host([n2ruhe=wichtig]) *,:host([n2ruhe=wichtig]) *::before,:host([n2ruhe=wichtig]) *::after{animation:none!important;transition:none!important}`;
  }
  /* true: Das Tablet-Paket wird gerade geladen, der Aufbau folgt danach von selbst */
  _lazyWarte() {
    if (!this._lzH) {
      /* Paket da: Stile ergänzen, Symbol-Bibliothek neu aufbauen (jetzt vollständig), einmal neu zeichnen (Store-Punkt) */
      this._lzH = () => {
        const st = this.shadowRoot && this.shadowRoot.querySelector("style"); if (st) st.textContent = this._cssAlles();
        this.constructor._GX = null;
        if (!this._lzR) { this._lzR = 1; Promise.resolve().then(() => { this._lzR = 0; if (this._hass) this._render(); }); }
      };
      this._lzF = () => this._lazyFehlt();
      window.addEventListener("sw-lazy", this._lzH);
      window.addEventListener("sw-lazy-fehlt", this._lzF);
    }
    let w = false;
    try { w = this._tmOn() && !(swLazyDa("tablet") && swLazyDa("methoden")); } catch (_) { /* Konfiguration noch nicht da */ }
    if (!w) return false;
    if (!this._lazyL) {
      this._lazyL = Promise.all([swLazy("tablet"), swMethoden()]).then(() => {
        this._lazyL = null;
        const st = this.shadowRoot && this.shadowRoot.querySelector("style");
        if (st) st.textContent = this._cssAlles();
        this._render();
      }, () => { setTimeout(() => { this._lazyL = null; this._render(); }, 5000); });
    }
    return true;
  }
  /* Nachladepaket fehlt (404): Die Seite stammt von vor einem Update. Einmal je Version neu laden, nie mitten in einer Eingabe. */
  _lazyFehlt(n = 0) {
    let done = ""; try { done = sessionStorage.getItem("fh_lazy_reload") || ""; } catch (_) { return; }
    if (done === FE_VER || n > 30) return;
    const ae = this.shadowRoot && this.shadowRoot.activeElement;
    if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) { setTimeout(() => this._lazyFehlt(n + 1), 20000); return; }
    try { sessionStorage.setItem("fh_lazy_reload", FE_VER); } catch (_) { return; }
    location.reload();
  }
  _build() {
    const sr = this.shadowRoot;
    sr.innerHTML = `<style>${this._cssAlles()}</style>${globalThis.swNext2 && globalThis.swNext2.huelle ? `<sw-huelle><sw-seitenleiste slot="leiste"></sw-seitenleiste><sw-kopf slot="kopf"></sw-kopf><div id="main"></div></sw-huelle><sw-suche></sw-suche><sw-befehl></sw-befehl>` : `<div id="main"></div>`}<div id="modal"></div><div id="toast"></div>`;
    this._built = true; this._t0 = Date.now();
    /* N6.7: gleicher Inhalt bleibt stehen (kein Flackern, Position bleibt); nach Tippen oder Klicken wird immer neu gezeichnet */
    this._n2Gleich(sr.getElementById("main")); this._n2Gleich(sr.getElementById("modal"));
    for (const t of ["pointerdown", "keydown", "click", "input", "change"]) sr.addEventListener(t, () => { this._n2HandT = performance.now(); }, true);
    /* next2 N2.2: Seitenleiste → dieselben Aktionen wie die Knöpfe im Banner; Breite der Hülle → Banner verschlanken */
    sr.addEventListener("sw-navigiere", (e) => { const d = e.detail || {}; if (this._n2ZAct(d.act, d.k || "")) return;
      if (d.act === "n2info") { const k = sr.querySelector("sw-kopf"); if (k) k.zeigeInfo(); return; }
      if (d.seite) { this._igOpen = this._ortOpen = this._labOpen = this._stOpen = this._loOpen = false; this._mrInfo = false; if (d.act !== "mdrall") this._mrAllOpen = false; }   /* Seitenwechsel aus der Leiste: andere Seiten schließen (im Banner lagen sie nie übereinander) */
      const b = document.createElement("button"); b.dataset.act = d.act; b.dataset.k = d.k || ""; try { this._act(d.act, b); } catch (err) { console.error("fenster_heizung", d.act, err); } });
    { const su = sr.querySelector("sw-suche"); if (su) su.quelle = (q) => this._n2Suche(q); }   /* next2 N2.6 */
    { const bf = sr.querySelector("sw-befehl"); if (bf) bf.addEventListener("sw-ausfuehren", () => { if (bf.onausfuehren) bf.onausfuehren(); }); }   /* next2 N2.7 */
    /* next2: Bausteine direkt im Panel (z. B. Hausfluss-Seite) melden Wechsel und Einstellungen über data-n2act */
    sr.addEventListener("sw-wechsel", (e) => { const t = e.target; if (!t || !t.dataset || !t.dataset.n2act) return; const b = document.createElement("button"); b.dataset.k = b.dataset.v = String((e.detail || {}).wert); this._act(t.dataset.n2act, b); });
    sr.addEventListener("sw-einstellungen", (e) => { const t = e.target; if (t && t.dataset && t.dataset.n2act) this._act(t.dataset.n2act, t); });
    sr.addEventListener("sw-breite", () => { try { this._n2Leiste(); } catch (_) { /* egal */ } });
    /* Aufklappbereiche (<details>) merken: Home Assistant meldet laufend neue Werte, jeder Neuaufbau würde sie sonst wieder zuklappen (2026.11.4.3b5) */
    sr.addEventListener("toggle", (e) => { const d = e.target; if (d && d.tagName === "DETAILS" && !this._dkBusy) { const k = this._dKey(d); if (k) (this._dOpen = this._dOpen || {})[k] = d.open; } }, true);
    /* Ein Klick zählt nur, wenn der Finger oder die Maus auch hier aufgesetzt wurde. So lösen Geisterklicks (zum Beispiel nach dem Antippen der Seitenleiste oder beim Wischen) keine Schaltfläche aus. Tastatur (detail 0) bleibt erlaubt. */
    const sig = (b) => `${b.dataset.act}|${b.dataset.k || ""}|${b.dataset.id || ""}|${b.dataset.i || ""}`;
    /* Modul 10 · Bauen in 3D: Ziehen in der Szene (nur im Bearbeiten-Modus) */
    for (const [ev, k] of [["pointerdown", "d"], ["pointermove", "m"], ["pointerup", "u"], ["pointercancel", "c"]]) sr.addEventListener(ev, (e) => { if (this._gaDr && this._gaPtr) this._gaPtr(e, k); });
    sr.addEventListener("wheel", (e) => { if (this._gaDr && this._gaWheel) this._gaWheel(e); }, { passive: false });
    /* Auf der Szene gehört jede Fingerbewegung der Szene: kein Seitenscrollen, kein Browser-Zoom (iPad und Handy brauchen das zusätzlich zu touch-action) */
    const gsz = (e) => this._gaDr && e.target && e.target.closest && e.target.closest(".gascn[data-edit]");
    sr.addEventListener("touchmove", (e) => { if (gsz(e) && e.cancelable) e.preventDefault(); }, { passive: false });
    /* Die Szene wird beim Ziehen neu gezeichnet, das berührte Element ist dann aus der Seite entfernt. Seine Touch-Ereignisse erreichen den Listener oben nicht mehr (sie sprudeln nicht nach oben), der Browser würde das Ziehen als Seitenwischen übernehmen und abbrechen. Darum hängt der Listener direkt am berührten Element. */
    sr.addEventListener("touchstart", (e) => {
      if (!gsz(e)) return;
      const t = e.target, pd = (ev) => { if (ev.cancelable) ev.preventDefault(); };
      const off = () => { t.removeEventListener("touchmove", pd); t.removeEventListener("touchend", off); t.removeEventListener("touchcancel", off); };
      t.addEventListener("touchmove", pd, { passive: false }); t.addEventListener("touchend", off); t.addEventListener("touchcancel", off);
      if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault();
    }, { passive: false });
    sr.addEventListener("pointerdown", (e) => { const b = e.target.closest && e.target.closest("[data-act]"); this._pd = b ? { s: sig(b), t: Date.now() } : null; }, true);
    /* Solange ein Finger oder die Maus auf einer Schaltfläche liegt, wird die Seite nicht neu aufgebaut. Sonst verschwindet die Schaltfläche zwischen Aufsetzen und Loslassen, wenn Home Assistant gerade einen Wert meldet, und der Tipp geht verloren. Danach wird nachgezogen. */
    const rel = () => { clearTimeout(this._prT); this._prT = setTimeout(() => { this._press = false; if (this._prPend) { this._prPend = false; this._render(); } }, 60); };
    sr.addEventListener("pointerdown", (e) => { if (e.target.closest && e.target.closest("[data-act],[data-handle]")) { this._press = true; clearTimeout(this._prT); this._prT = setTimeout(() => { this._press = false; if (this._prPend) { this._prPend = false; this._render(); } }, 1500); } }, true);
    ["pointerup", "pointercancel", "click"].forEach((n) => sr.addEventListener(n, rel, true));
    /* Beim Wischen und Ausrollen (iPad, Handy, Mausrad) wird die Seite nicht neu aufgebaut. Ein Neuaufbau würde das Ausrollen anhalten und die Leiste ruckeln lassen. Danach wird nachgezogen. */
    let tx = 0, ty = 0;
    const hold = (ms) => { this._hold = Date.now() + ms; clearTimeout(this._holdT); this._holdT = setTimeout(() => { this._hold = 0; if (this._prPend) { this._prPend = false; this._render(); } }, ms + 40); };
    sr.addEventListener("touchstart", (e) => { const t = e.touches[0]; if (t) { tx = t.clientX; ty = t.clientY; } this._tmv = false; }, { passive: true, capture: true });
    sr.addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t && Math.abs(t.clientX - tx) + Math.abs(t.clientY - ty) > 8) { this._tmv = true; hold(5000); } }, { passive: true, capture: true });
    ["touchend", "touchcancel"].forEach((n) => sr.addEventListener(n, () => { if (this._tmv) { this._tmv = false; hold(1400); } }, { passive: true, capture: true }));
    sr.addEventListener("wheel", () => hold(450), { passive: true, capture: true });
    sr.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (!b) return; if (e.detail !== 0 && !(this._pd && this._pd.s === sig(b) && Date.now() - this._pd.t < 2000)) return; if (b.dataset.act === "mdst" && Date.now() - (this._t0 || 0) < 1200) return; try { this._act(b.dataset.act, b); } catch (err) { console.error("fenster_heizung", b.dataset.act, err); this._toast("Fehler bei „" + b.dataset.act + "“: " + (err && err.message || err)); } });
    /* Wischen auf der Modulleiste soll nicht die Seitenleiste von Home Assistant öffnen. */
    sr.addEventListener("touchstart", (e) => { if (e.target.closest && e.target.closest(".mbar,.rdays,.sxl,.ohint,.mrc")) e.stopPropagation(); }, { passive: true });
    const hov = (e) => { const c = e.target.closest && e.target.closest(".rchart"); if (!c || !this._repGeo) return; const bb = c.getBoundingClientRect(), g = this._repGeo; this._repHover(Math.min(1439, Math.max(0, ((e.clientX - bb.left) / bb.width * g.W - g.L) / g.iw * 1440))); };
    sr.addEventListener("pointermove", hov); sr.addEventListener("pointerdown", hov);
    const whv = (e) => { const c = e.target.closest && e.target.closest(".wwc2"); if (!c || !this._wwGeo) return; const bb = c.getBoundingClientRect(), g = this._wwGeo; this._wwHover(Math.min(g.total, Math.max(0, ((e.clientX - bb.left) / bb.width * g.W - g.L) / g.iw * g.total))); };
    sr.addEventListener("pointermove", whv); sr.addEventListener("pointerdown", whv);
    const hhov = (e) => { const c = e.target.closest && e.target.closest(".hchart"); if (!c || !this._hrGeo) return; const bb = c.getBoundingClientRect(), g = this._hrGeo; this._hrHover(Math.min(1439, Math.max(0, Math.round((((e.clientX - bb.left) / bb.width) * g.W - g.L) / g.iw * 1440)))); };
    sr.addEventListener("pointermove", hhov); sr.addEventListener("pointerdown", hhov);
    sr.addEventListener("input", (e) => this._onInput(e.target));
    sr.addEventListener("keydown", (e) => { if (e.key !== "Enter" && e.key !== " ") return; const g = e.target && e.target.closest && e.target.closest("g[data-act], [role=\"button\"][data-act]:not(button)"); if (!g || (e.target !== g && e.target.closest("button,a,input,select,textarea"))) return; e.preventDefault(); try { this._act(g.dataset.act, g); } catch (err) { console.error("fenster_heizung", g.dataset.act, err); } });
    sr.addEventListener("pointerdown", (e) => { this._lpt = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true);
    sr.addEventListener("pointerdown", (e) => { const g = e.target.closest("[data-handle]"); if (g) this._dragStart(e, g); });
    sr.addEventListener("focusout", (e) => { if (this._renderHeld && e.target && e.target.classList && (e.target.classList.contains("grkq") || e.target.classList.contains("grzr"))) { this._renderHeld = false; setTimeout(() => this._render(), 50); } });
    sr.addEventListener("input", (e) => { const t = e.target; if (t.dataset && t.dataset.f === "grzr") { const Z = this._grZrSt(); Z.i = Number(t.value); const c = (this._grZrC || {})[Z.day], lb = t.parentNode.querySelector(".grzt"); if (lb && c && c.d) lb.textContent = this._grZrTime(c.d, Z.i) + " Uhr"; this._grZrDraw(sr, Z.i); return; } if (t.dataset && t.dataset.f === "gfind") { this._grFindQ = t.value; const fr = t.parentNode.querySelector(".grfr"); if (fr) fr.innerHTML = this._grFindRes(t.value); return; } if (t.dataset && t.dataset.f === "enq") { const bx = t.closest(".grkc[data-pp]"); if (bx) { if (e.isTrusted) this._grPg = 0; this._grKatApply(sr); return; } const q = t.value.trim().toLowerCase(); let n = 0; t.closest(".pkbox").querySelectorAll(".pkrow").forEach((r) => { const ok = !q || r.dataset.s.includes(q); r.hidden = !ok; if (ok) n++; }); const z = t.closest(".pkbox").querySelector(".pkno"); if (z) z.hidden = n > 0; } });
    /* Uhrzeit aus zwei Feldern (Stunde, Minute) statt <input type="time">: Das Auswahlrad der Mac-App von Home Assistant
       (iPad-App auf dem Mac) bringt die App zum Absturz. Das unsichtbare Feld dahinter trägt Wert und data-Angaben wie bisher. */
    sr.addEventListener("change", (e) => { const t = e.target; if (t && t.dataset && t.dataset.tin) { e.stopImmediatePropagation(); this._tInDone(t); } }, true);
    sr.addEventListener("keydown", (e) => { const t = e.target; if (t && t.dataset && t.dataset.tin && e.key === "Enter") { e.preventDefault(); t.blur(); }
      else if (t && t.getAttribute && t.getAttribute("role") === "button" && t.dataset && t.dataset.act && t.tagName !== "BUTTON" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); t.click(); } });
    sr.addEventListener("change", (e) => { const t = e.target; if (t && t.dataset && t.dataset.gapf) { const f = t.files && t.files[0]; t.value = ""; this._gaPlanLoad(f); return; } });
    sr.addEventListener("change", (e) => this._onChange(e.target));
    this._sfxBind(sr);
    if (this._grDragBind) this._grDragBind(sr);
    if (this._grKeyBind) this._grKeyBind();
    if (this._grZoomBind) this._grZoomBind(sr);
  }
  _dkApply(root) {
    const M = this._dOpen; if (!root || !M) return;
    this._dkBusy = true;
    try { root.querySelectorAll("details").forEach((d) => { const k = this._dKey(d); if (k && k in M && d.open !== M[k]) d.open = M[k]; }); } finally { setTimeout(() => { this._dkBusy = false; }, 0); }
  }
  /* Einstellungen 3.0 (E2): Modul-Einstellungen, die aus den Einstellungen geöffnet werden, erscheinen als Seite im Menü statt als Fenster */
  static ST_EMB = { fh: ["Fenster & Heizung", "flame", "#fb923c", "md"], wwset: ["Warmwasser & Zirkulation", "boiler", "#38bdf8", "md"], enset: ["Energie-Übersicht", "pvRoof", "#facc15", "md"],
    gsset: ["Gerätestrom", "plug", "#2dd4bf", "md"], muset: ["Müllabfuhr", "bin", "#84cc16", "md"], evset: ["Elektroauto & Wallbox", "car", "#22d3ee", "md"], wxset: ["Wetter & Warnungen", "weather", "#818cf8", "md"],
    tfset: ["Dynamischer Stromtarif", "price", "#fbbf24", "md"], sfset: ["Rauch- & Sicherheitsmelder", "shield", "#94a3b8", "md"], spset: ["Solar-Prognose", "forecast", "#facc15", "md"],
    efxmgr: ["Hausfluss", "house", "#34d399", "md"], look: ["Darstellung", "palette", "#c084fc", "lk"], hzset: ["Startseite", "house", "#34d399", "lk"], tmnorm: ["Tablet-Modus", "tablet", "#60a5fa", "lk"] };

  /* ================= Module (Modul 2: Warmwasser & Zirkulation, weitere Module) ================= */
  _mdState() {
    if (!this._mds) {
      let act = "fh"; try { act = swLS.getItem("fh_mod_active") || "fh"; } catch (_) { /* Speicher gesperrt */ }
      this._mds = { active: act, on: { ww: true, en: true, gs: true, lu: false, rb: false, wp: false, ev: false, wx: false, ga: false, sf: false, pl: false, bt: false, dt: false, wa: false, sp: false, ef: false }, ext: [], ww: JSON.parse(JSON.stringify(WW_DEF)), loaded: false };
    }
    return this._mds;
  }
  _mdApply(r) {
    const s = this._mdState();
    if (r && r.modules) {
      s.on = { ww: true, en: true, gs: true, lu: false, rb: false, wp: false, ev: false, wx: false, ga: false, sf: false, pl: false, bt: false, dt: false, wa: false, sp: false, mk: false, ...(r.modules.on || {}) }; s.ext = Array.isArray(r.modules.ext) ? r.modules.ext : [];
      if (r.modules.gs) this._mdState().gs = r.modules.gs;
      if (r.modules.ev) { const ev = this._mdState().ev = { brand: "", model: "", body: "limousine", color: "blue", ...r.modules.ev }; ev.ent = { soc: "", odo: "", range: "", plug: "", power: "", charging: "", ...(r.modules.ev.ent || {}) }; }
      const en = r.modules.energy, E = this._enState(); E.on = s.on.en !== false;
      if (en) {
        const has = Object.values(en.ent || {}).some(Boolean); let mig = false; try { mig = swLS.getItem("fh_energy_mig") === "1"; } catch (_) { /* Speicher gesperrt */ }
        if (has || mig) { E.ent = { ...E.ent, ...(en.ent || {}) }; E.sign = en.sign || ""; E.bsign = en.bsign || "charge"; E.bmode = en.bmode === "two" ? "two" : "one"; E.pvn = en.pvn || ""; E.pv2n = en.pv2n || ""; E.batn = en.batn || ""; E.bcap = Number(en.bcap) || 0; E.bats = Array.isArray(en.bats) ? en.bats.map((b) => ({ ...b })) : []; }
        else if (Object.values(E.ent).some(Boolean) && this._admin()) { try { swLS.setItem("fh_energy_mig", "1"); } catch (_) { /* Speicher gesperrt */ } this._mdSave(); }
        else { try { swLS.setItem("fh_energy_mig", "1"); } catch (_) { /* Speicher gesperrt */ } }
      }
    }
    const w = r && r.wasser; if (!w) return;
    const d = JSON.parse(JSON.stringify(WW_DEF)), c = w.ww || {}, st = w.status || {}, keep = { day: s.ww.day };
    s.ww = { ...d, ...c, ent: { ...d.ent, ...(c.ent || {}) }, heat: { ...d.heat, ...(c.heat || {}) }, circ: { ...d.circ, ...(c.circ || {}) }, leg: { ...d.leg, ...(c.leg || {}), last: st.leg_last || null }, pv: { ...d.pv, ...(c.pv || {}) }, boost: !!st.boost, circ5: !!st.circ5, away: !!st.away, info: { want: st.want, leg: !!st.leg_running }, ...keep };
    s.loaded = true;
  }
  _mdList() {
    const s = this._mdState(), home = this._hzOn() ? [{ ...MOD_HOME, tag: this._hzGreet() }] : [];
    const rest = [MODS[0], ...(s.on.ww ? [MODS[1]] : []), ...(this._enOn() ? [MODS[2]] : []), ...(s.on.gs !== false ? [MODS[3]] : []), ...MODS.filter((m) => m.beta && s.on[m.id] === true && (!m.sponsor || this._spnS().active)), ...this._adMods()];
    if (s.on.gr !== false) rest.push(MOD_GR);   /* Modul 0 · Haus & Grundriss */
    if (s.on.mk === true && ((this._tmOn && this._tmOn()) || (this._n2MkAn && this._n2MkAn()))) rest.push(MOD_MK);   /* Modul 23 · Musik: nur im Tablet-Modus */
    rest.sort((a, b) => a.n - b.n);
    return [...home, ...rest, ...s.ext.filter((x) => x.on).map((x) => ({ id: x.id, n: 0, name: x.name, short: x.name, icon: "puzzle", tag: "Externes Modul", ext: x }))];
  }
  _mdActive() {
    const s = this._mdState();
    if (!this._hzDec && this._cfgReady) {
      this._hzDec = true; let q = ""; try { q = new URLSearchParams(location.search).get("modul") || ""; } catch (_) { /* kein Zugriff */ }
      if (q && this._mdList().some((m) => m.id === q)) s.active = q;
      else if (this._hzOn() && this._hzCfg().open === "start") s.active = "st";
    }
    return this._mdList().some((m) => m.id === s.active) ? s.active : this._hzOn() ? "st" : "fh";
  }
  /* Integrationen: Wallbox (go-e Charger) direkt über die lokale HTTP-API verbinden. Die Daten liegen im Backend (wb_get, wb_set, wb_test). */
  /* ================= Einstellungen 3.0 (E3): Entwurf und Speichern-Leiste =================
     Pilot Modul 8 und Modul 17: Öffnest du ihre Einstellungen im Einstell-Menü (als Seite), werden Änderungen erst gesammelt
     und mit „Speichern“ über den gemeinsamen Weg im Kern (settings_patch) übernommen – nur die geänderten Felder, mit dem
     Ausgangswert. Hat jemand dasselbe Feld inzwischen woanders geändert, meldet der Kern einen Konflikt statt zu überschreiben.
     Außerhalb des Einstell-Menüs (Zahnrad im Modul) speichern die Module wie bisher sofort.
     E4: dazu Modul 9, 11, 14, 16 (über den Kern) und Modul 2, 3, 4 („md“: gemeinsamer Speicher der Grundmodule, der Entwurf
     liegt dort im Browser und „Speichern“ schickt ihn über den bisherigen Weg ab). */
  static ST_DR = { evset: "ev", muset: "mu", wxset: "wx", sfset: "sf", tfset: "dt", spset: "sp", wwset: "md", enset: "md", gsset: "md" };
  _stDrOv(mod, d) { const p = this._stDrP(mod); return p ? { ...d, cfg: { ...(d.cfg || {}), ...p } } : d; }
  _stDrP(mod) { const d = this._stDr; return d && d.m === mod ? d.p : null; }
  /* aufgerufen bei jedem Neuaufbau: Seite auf anderem Weg verlassen (Sprung in ein Modul usw.) → Entwurf verwerfen und Bescheid geben */
  _stDrTidy() {
    if (this._stEmbWas && !this._stOpen && this._modal && this.constructor.ST_EMB[this._modal.type]) { this._modal = null; this._stEmbWas = false; this._renderModal0(); }
    if (this._stDr && !this._stDrMod()) { const n = this._stDrN(); this._stDrDrop(true); if (n) this._toast("Nicht gespeicherte Änderungen wurden verworfen"); }
  }

  /* ================= Einstellungen 3.0 (E5): Einfach / Experte =================
     Im Modus „Einfach“ blendet die Seite eines Moduls im Einstell-Menü die Bereiche aus, die man für den Alltag nicht braucht
     (Feinabstimmung, Diagnose, Sonderfälle). Erkannt werden sie an ihrer Zwischenüberschrift (.lsec); die Module selbst bleiben
     unverändert. Neue Installationen (noch kein Raum) starten mit „Einfach“, bestehende mit „Experte“. Gespeichert im Layout. */
  static ST_XP = {
    fh: ["Regelung im Detail", "Stufen am Gerät", "Kopfkarten-Hintergrund"],
    wwset: ["Vorzeichen prüfen", "Tagessummen für Woche, Monat und Jahr"],
    enset: ["Vorzeichen prüfen", "Tagessummen für Woche, Monat und Jahr"],
    gsset: ["Startempfehlung", "Darstellung"],
    evset: ["Phasenumschaltung", "Hausakku", "Teurer Strom"],
    wxset: ["Wetterstation (optional)", "Amtliche Warnungen", "Datenquellen", "Vorwarnung"],
    sfset: ["Batterie und Erreichbarkeit", "Prüf-Erinnerung"],
    tfset: ["Endpreis für Börsenpreise", "Zeitvariables Netzentgelt", "Daten prüfen", "Tarif-Check"],
    spset: ["Korrigierte Prognose", "Ansicht"],
    muset: ["Zustand der Quellen", "Nicht erkannt", "Titel testen", "Labs", "Diagnose", "Vorrat Säcke"],
  };
  _wbDef() { return { ip: "", enabled: false, mode: "off", minA: 6, maxA: 16, ph: "auto", startW: 1400, onMin: 1, offMin: 3, limit: 80, plan: false, planSoc: 80, planTime: "07:00", planDays: "all", cap: 60, batOn: true, batSoc: 30, priceOn: false, priceMax: 18, priceLock: false, priceLockMax: 50, priceLockPlan: false, lock: false, reset: true, planOn: false, planStrat: "mix", planSrc: "auto", pvSrc: "auto", baseW: 400, vs: 2, defVeh: "", look: "new", batProtect: true, carFirst: false, dim: { on: false, ent: "", kw: 4.2 }, pdf: { ct: 30, name: "" }, wbx: { kind: "goe", plat: "", name: "", ent: {}, ph: 3 }, vehicles: [], guest: { mode: "off", limit: 80 }, guard: { on: false, maxA: 35 }, notify: { start: true, goal: true, plan: true, off: true, long: false, to: [] } }; }
  _wbSnap() { if (!this._wbD && FH_CACHE.wb) this._wbD = { ...FH_CACHE.wb, ts: 0 }; /* neu erzeugte Seite: sofort den letzten Stand zeigen, dann neu laden */
    const s = (this._wbD && this._wbD.snap) || {}; return { ...s, cfg: { ...this._wbDef(), ...(s.cfg || {}), ...(this._stDrP("ev") || {}) }, info: s.info || {}, want: s.want || {}, log: s.log || [], plan: s.plan || {} }; }
  _wb() { return this._wbSnap().cfg; }
  _wbVisible() { return !this._modal && ((this._igOpen && this._admin()) || (!this._stOpen && !this._ortOpen && this._mdActive() === "ev") || !!(this._tm2Shows && this._tm2Shows("ev"))); }
  _wbLoad(force) {
    if (!this._hass || this._wbBusy) return;
    if (!force && this._wbD && Date.now() - this._wbD.ts < 4000) return;
    this._wbBusy = true;
    let fail = false;
    this._hass.callWS({ type: "fenster_heizung/wb_get" }).then((r) => { this._wbFail = 0; if (!this._wbSaveT) { this._wbD = { snap: r || {}, ts: Date.now() }; FH_CACHE.wb = this._wbD; } })
      .catch(() => { fail = true; this._wbFail = (this._wbFail || 0) + 1;
        /* Nach dem Zurückwechseln in die App verbindet sich Home Assistant neu – die erste Abfrage scheitert dann oft.
           Den letzten Stand behalten (statt leerer Werte) und gleich noch einmal fragen; „keine Antwort“ erst nach mehreren Fehlversuchen. */
        const had = this._wbD && this._wbD.snap && this._wbD.snap.cfg && !this._wbD.snap.error;
        if (!had && this._wbFail >= 3) this._wbD = { snap: { ok: false, error: "Keine Antwort von Home Assistant" }, ts: Date.now() }; })
      .finally(() => { this._wbBusy = false; if (this._wbVisible()) this._render(); clearTimeout(this._wbT); this._wbT = setTimeout(() => { this._wbT = null; if (this._wbVisible()) this._wbLoad(true); }, fail ? 1500 : 5000); });
  }
  /* N6.2b: Der Punkt „Store hat etwas zu tun“ kommt erst mit dem Nachladepaket (ein bis zwei Sekunden nach dem Start) */
  _stoTodoJetzt() { return swLazyDa("methoden") ? this._stoTodo() : 0; }
  /* Kopf: kleine Knöpfe Chat und E-Mail (ersetzt die runden Store-/Labs-Symbole; Store und Labs liegen in der Modul-Leiste) */
  _stoBtn() {
    const n = this._supS().unread || 0;
    return `<span class="kcbar"><button class="pillbtn kc" data-act="supopen" aria-label="Support-Tickets" title="Support-Tickets"><span aria-hidden="true">💬</span>${n ? `<i class="sdot">${n}</i>` : ""}</button><button class="pillbtn kc" data-act="supmail" aria-label="E-Mail an support@stromwaerme.dev" title="E-Mail"><span aria-hidden="true">✉️</span></button></span>`;
  }
  /* Elektroauto & Wallbox (Beta) */
  _evState() { const s = this._mdState(); return s.ev || (s.ev = { brand: "", model: "", body: "limousine", color: "blue", ent: { soc: "", odo: "", range: "", plug: "", power: "", charging: "" } }); }
  /* Modul 11: Rauch- & Sicherheitsmelder (Alarme, Batterie, Erreichbarkeit, Prüf-Erinnerung, Aktionen und Meldungen laufen im Backend) */
  _sfxDef() { return { kinds: ["smoke", "co", "gas", "water", "heat", "safety"], excl: [], repeat: 10, bat: { on: true, pct: 20 }, off: { on: true, min: 60 }, test: { on: true, months: 6 }, acts: [], notify: { alarm: true, end: false, bat: true, off: true, test: true, life: true, depart: true, to: [] }, meta: {}, add: [], plan: { floors: [{ id: "eg", n: "EG" }], items: [], bg: {} }, quiet: { on: false, from: "22:00", to: "07:00" }, lead: 30, depart: { on: true, ents: [], frost: { on: false, ent: "", below: 3 } }, proto: { name: "", addr: "", who: "" }, stages: { s2: { on: true, sec: 10 }, s3: { on: false, sec: 60 }, s4: { on: false, sec: 300 } }, tts: { player: "", engine: "" }, contact: { to: "" }, offask: { mode: "ask", days: 7 } }; }
  _sfxKind() { return { smoke: ["Rauchmelder", "flame"], co: ["CO-Melder", "alert"], gas: ["Gasmelder", "flame"], water: ["Wassermelder", "drop"], heat: ["Hitzemelder", "thermo"], safety: ["Sicherheitsmelder", "shield"] }; }
  _sfx() { const d = this._stDrOv("sf", (this._sfxD && this._sfxD.d) || {}), df = this._sfxDef(), c = d.cfg || {}; return { ...d, cfg: { ...df, ...c, bat: { ...df.bat, ...(c.bat || {}) }, off: { ...df.off, ...(c.off || {}) }, test: { ...df.test, ...(c.test || {}) }, notify: { ...df.notify, ...(c.notify || {}) }, kinds: c.kinds || df.kinds, excl: c.excl || [], acts: c.acts || [], meta: c.meta || {}, add: c.add || [], plan: { floors: c.plan && c.plan.floors && c.plan.floors.length ? c.plan.floors : df.plan.floors, items: (c.plan && c.plan.items) || [], bg: (c.plan && c.plan.bg) || {} }, quiet: { ...df.quiet, ...(c.quiet || {}) }, lead: c.lead != null ? c.lead : df.lead, depart: { ...df.depart, ...(c.depart || {}), frost: { ...df.depart.frost, ...((c.depart || {}).frost || {}) } }, proto: { ...df.proto, ...(c.proto || {}) }, stages: { s2: { ...df.stages.s2, ...((c.stages || {}).s2 || {}) }, s3: { ...df.stages.s3, ...((c.stages || {}).s3 || {}) }, s4: { ...df.stages.s4, ...((c.stages || {}).s4 || {}) } }, tts: { ...df.tts, ...(c.tts || {}) }, contact: { ...df.contact, ...(c.contact || {}) }, offask: { ...df.offask, ...(c.offask || {}) } } }; }
  /* Ohne Antwort vom Backend: Melder direkt aus den Zuständen lesen */
  _sfxLocal() {
    const H = this._hass, E = H.entities || {}, K = { smoke: "smoke", carbon_monoxide: "co", gas: "gas", moisture: "water", heat: "heat", safety: "safety" }, KN = this._sfxKind();
    const NO = ["nina", "dwd_weather_warnings", "meteoalarm", "nws", "nws_alerts", "gdacs", "usgs_earthquakes_feed", "waze_travel_time"], ex = (this._sfx().cfg.excl || []);
    const kand = this._n2Finde("melder", (id, e) => id.startsWith("binary_sensor.") && !!K[(e.attributes || {}).device_class]);
    return kand.map((id) => [id, H.states[id]]).filter(([id, e]) => e && K[(e.attributes || {}).device_class] && !ex.includes(id) && !NO.includes((E[id] || {}).platform) && !/warnung|warning|unwetter|wetterwarn/i.test(`${id} ${(e.attributes || {}).friendly_name || ""}`)).map(([id, e]) => {
      const a = e.attributes || {}, b = a.battery_level ?? a.battery, bv = b != null && isFinite(Number(b)) ? Number(b) : null, k = K[a.device_class];
      return { id, name: a.friendly_name || id, k, kind: KN[k][0], area: "", src: (E[id] || {}).platform || "", alarm: e.state === "on", off: e.state === "unavailable" || e.state === "unknown", bat: bv, test: "" };
    }).sort((x, y) => Number(y.alarm) - Number(x.alarm) || x.name.localeCompare(y.name, "de"));
  }
  _sfList() { const S = this._sfx(); return !S.error && S.det ? S.det : this._sfxLocal(); }
  _wxWarn() {
    const st = this._hass.states, c = this._wxCfg(), wid = c.entity && st[c.entity] ? c.entity : Object.keys(st).find((k) => k.startsWith("weather."));
    const w = wid ? st[wid] : null, a = w ? w.attributes : {}, o = this._out();
    const wind = a.wind_speed != null ? Number(a.wind_speed) : null, gust = a.wind_gust_speed != null ? Number(a.wind_gust_speed) : null, mx = Math.max(isFinite(wind) ? wind : 0, isFinite(gust) ? gust : 0);
    const storm = ["lightning", "lightning-rainy", "hail"].includes(w ? w.state : ""), gale = mx >= 60, frost = o.t != null && o.t <= 0;
    return { w, o, wind, mx, storm, gale, frost };
  }
  /* Modul 9: Wetter & Warnungen (Regeln, Vorwarnung, Aktionen, Fenster-Erinnerung und Benachrichtigung laufen im Backend) */
  _wxsDef() { return { warn: { storm: { on: true, kmh: 60, kmh3: 90 }, thunder: { on: true }, hail: { on: true }, rain: { on: false, mm: 10, mm3: 25 }, frost: { on: true, temp: 0, ice: true, ice_temp: 1 }, heat: { on: false, temp: 30, temp2: 35 } }, wind: "", rainrate: "", wet: "", rainsum: "", ahead: { on: true, hours: 3 }, official: { on: true, ent: "", vorab: true }, acts: [], win: { on: false, warn: ["storm", "thunder", "hail", "rain"], repeat: true, wet: true }, notify: { start: true, end: false, ahead: true, to: [], stale: true, buttons: true, critical: false }, vor: { on: true, hours: 12, akku: true, akku_ent: "", akku_auto: false, car: true, car_min: 50, car_auto: false, heat: true, heat_covers: [], heat_auto: false, frost: true }, tab_lv: 3, map: { on: true, layer: "warn", zoom: "region" } }; }
  _wxs() { const d = this._stDrOv("wx", (this._wxsD && this._wxsD.d) || {}), df = this._wxsDef(), c = d.cfg || {}; return { ...d, cfg: { ...df, ...c, warn: Object.fromEntries(Object.keys(df.warn).map((k) => [k, { ...df.warn[k], ...((c.warn || {})[k] || {}) }])), ahead: { ...df.ahead, ...(c.ahead || {}) }, official: { ...df.official, ...(c.official || {}) }, win: { ...df.win, ...(c.win || {}) }, notify: { ...df.notify, ...(c.notify || {}) }, acts: c.acts || [] } }; }
  _wxsNames() { return { storm: "Sturm", thunder: "Gewitter", hail: "Hagel", rain: "Starkregen", frost: "Frost & Glätte", heat: "Hitze" }; }
  _wxsLocal() {
    const d = this._wxWarn(), c = this._wxs().cfg.warn, st = d.w ? d.w.state : "";
    return { storm: { a: !!c.storm.on && d.mx >= c.storm.kmh, v: d.mx }, thunder: { a: !!c.thunder.on && ["lightning", "lightning-rainy"].includes(st), v: null }, hail: { a: !!(c.hail && c.hail.on) && st === "hail", v: null }, frost: { a: !!c.frost.on && d.o.t != null && d.o.t <= c.frost.temp, v: d.o.t },
      heat: { a: !!c.heat.on && d.o.t != null && d.o.t >= c.heat.temp, v: d.o.t }, rain: { a: !!c.rain.on && st === "pouring", v: null } };
  }
  /* Labs: experimentelle Funktionen. Ein/Aus und Werte stehen im Layout (layout.labs), gelten für alle Nutzer.
     Eingeschaltet erscheinen sie als Karte mit Labs-Zeichen im passenden Modul, ausgeschaltet sind sie dort komplett weg. */
  _labCfg() { const l = (this._cfg && this._cfg.layout && this._cfg.layout.labs) || {}; return { on: Array.isArray(l.on) ? l.on : [], icon: l.icon !== false, tab: l.tab !== false, cfg: l.cfg && typeof l.cfg === "object" ? l.cfg : {} }; }
  _labOn(id) { if (id === "ef") return this._mdState().on.ef === true && !!this._spnS().active; return this._labCfg().on.includes(id); }
  /* Katalog: nur Funktionen, die etwas anzeigen */
  _labCat() {
    return this._labCat0().filter((x) => this._labVisible(x) && !LAB_GONE.includes(x.id)).map((x) => ({ k: "s", ...x }));
  }
  /* Vorabversionen: ein Lab mit early: "JJJJ-MM-TT" sehen Sponsoren (Schalter „Vorabversionen zuerst“) vorher, alle anderen ab diesem Tag */
  _labEarlyTs(x) { if (!x.early) return 0; const t = new Date(x.early + "T00:00:00").getTime(); return isFinite(t) ? t : 0; }
  _labIsEarly(x) { return !!x.early && Date.now() < this._labEarlyTs(x); }
  /* Vorabversionen: Sponsoren sehen ein Lab 14 Tage vor allen anderen, Sponsor Max (Beta-Kanal, Max 3) 30 Tage */
  _labVisible(x) { if (x.maxOnly && !(this._lgMax && this._lgMax())) return false; if (!this._labIsEarly(x)) return true; if (!this._spnEarly()) return false; const left = (this._labEarlyTs(x) - Date.now()) / 864e5; return left <= (this._lgMax && this._lgMax() ? 30 : 14); }
  _labCat0() {
    return [
      { id: "lx", mid: "fh", mod: "Modul 1", mn: "Fenster & Heizung", n: "Bester Lüftungszeitpunkt", st: "Test", i: "windy", soon: false,
        d: "Vergleicht Innen- und Außenluft und sagt, wann Stoßlüften gegen Feuchte und Schimmel am meisten bringt.",
        feats: ["Pro Raum: lohnt Lüften jetzt oder ist die Luft draußen feuchter?", "Zusammenfassung oben in Modul 1: in wie vielen Räumen Lüften sich lohnt", "Auf Wunsch eigene Schwelle für den Unterschied der absoluten Feuchte"],
        how: ["Aus Temperatur und Luftfeuchte wird die absolute Feuchte (g/m³) innen und außen berechnet.", "Ist es draußen um mehr als die eingestellte Schwelle trockener, lohnt Lüften.", "Die Außenwerte kommen aus der Wetter-Entität oder dem Außensensor aus den Einstellungen."],
        needs: () => [["Räume mit Luftfeuchte-Sensor und Thermostat", this._collect().some((r) => this._airData(r))], ["Außenwerte (Wetter-Entität oder Außensensor)", this._out().t != null]],
        f: [["lx_diff", "Unterschied der Feuchte", "Ab diesem Unterschied (g/m³) lohnt Lüften", "g/m³", 0.5, 4, 0.5]] },
      { id: "ae", mid: "en", mod: "Modul 3", mn: "Energie", n: "Autarkie-Prognose", st: "Test", i: "energy", soon: false,
        d: "Zeigt, wie viel Prozent deines Tagesverbrauchs heute voraussichtlich aus Solarstrom kommen.",
        feats: ["Voraussichtlicher Autarkie-Anteil für heute", "Nutzt die Prognose aus Modul 16"],
        how: ["Solarertrag der Prognose mal Anteil, den das Haus direkt nutzt, geteilt durch den Tagesverbrauch.", "Der Tagesverbrauch kommt aus dem gewählten Zeitraum von Modul 3 (7 oder 30 Tage), sonst aus deiner Angabe.", "Das ist eine grobe Schätzung. Sie ersetzt keine Messung."],
        needs: () => [["Modul 16 ist an und liefert eine Prognose", !!(this._mdState().on.sp && this._sp().found)], ["Modul 3 ist eingerichtet", this._enOn()]],
        f: [["ae_cons", "Täglicher Verbrauch", "Wird genutzt, wenn Modul 3 noch keinen Verlauf hat", "kWh", 3, 60, 1], ["ae_share", "Direkt genutzter Anteil", "Wie viel vom Solarstrom das Haus selbst nutzt", "%", 20, 95, 5]] },
      { id: "wl", mid: "wx", mod: "Modul 9", mn: "Wetter & Warnungen", n: "Wäsche-Wetter", st: "Test", i: "sun", soon: false,
        d: "Sagt, ob Wäsche heute draußen trocknet: Regen, Wind und Luftfeuchte auf einen Blick.",
        feats: ["Ampel: gut, geht so oder eher nicht", "Die drei Werte dahinter: Luftfeuchte, Wind, Niederschlag", "Eigene Mindest-Windstärke einstellbar"],
        how: ["Regen, Schnee, Hagel und Gewitter in der Wetter-Entität bedeuten „eher nicht“.", "Bis 75 % Luftfeuchte und ab der Mindest-Windstärke ist es „gut“, bis 85 % „geht so“.", "Die Werte kommen aus deiner Wetter-Entität (Modul 9 → Datenquellen)."],
        needs: () => [["Eine Wetter-Entität", Object.keys(this._hass.states).some((k) => k.startsWith("weather."))]],
        f: [["wl_wind", "Mindest-Wind", "Ab dieser Windstärke trocknet Wäsche gut", "km/h", 0, 25, 1]] },
      { id: "vh", k: "g", mid: "fh", mod: "Modul 1", mn: "Fenster & Heizung", n: "Smart Vorheizen", st: "Test", i: "flame",
        d: "Der Heizplan startet früher, wenn die gelernte Aufheizzeit es nötig macht. Ziel: Der Raum ist pünktlich warm.",
        feats: ["Pro Raum: so viel früher würde der Heizplan starten", "Nutzt die gelernte Aufheizzeit aus dem Raumbericht", "Greift nur ein, wenn der Raum zum Schaltpunkt kälter ist als das Ziel"],
        how: ["Aus der gelernten Aufheizzeit (Kelvin pro Stunde) wird die Dauer für die gewünschte Erwärmung berechnet.", "Der Schaltpunkt des Heizplans wird um diese Dauer vorgezogen, höchstens um den eingestellten Wert.", "Fenster auf, Abwesend und Urlaub haben weiter Vorrang."],
        needs: () => [["Heizplan in mindestens einem Raum", this._collect().length > 0], ["Gelernte Aufheizzeit (nach ein paar Aufheizphasen)", this._collect().some((r) => { const d = this._learn[r.id]; return !!d; })]],
        f: [["vh_dk", "Aufheizen um", "So viel Grad soll der Raum bis zum Schaltpunkt gewinnen", "K", 1, 6, 0.5], ["vh_max", "Höchstens vorziehen", "Längster Vorlauf vor dem Schaltpunkt", "Min.", 15, 180, 15]] },
      { id: "dz", k: "g", mid: "ww", mod: "Modul 2", mn: "Warmwasser", n: "Duschzeiten lernen", st: "Früh", i: "drop",
        d: "Erkennt aus dem Speicherverlauf, wann du warmes Wasser brauchst, und heizt passend vor, statt nach festem Plan.",
        feats: ["Erkannte Zeiten mit hohem Verbrauch", "Vorheizen vor diesen Zeiten statt nach festem Zeitplan", "Der feste Zeitplan bleibt als Rückfall bestehen"],
        how: ["Aus dem Temperaturabfall im Speicher werden Zapfzeiten erkannt.", "Nach dem Lernzeitraum zeigt das Lab typische Zeiten für Wochentage und Wochenende.", "Der Erzeuger startet den eingestellten Vorlauf vor der Zeit. Ab 65 °C schaltet Modul 2 weiter immer ab."],
        needs: () => [["Speichersensor in Modul 2", !!this._mdState().ww.ent.top], ["Wärmeerzeuger in Modul 2", !!(this._mdState().ww.ent.src || this._mdState().ww.ent.rod)]],
        f: [["dz_days", "Lernzeitraum", "So viele Tage werden beobachtet", "Tage", 7, 30, 7], ["dz_lead", "Vorlauf", "So früh vor der Zeit wird aufgeheizt", "Min.", 15, 120, 15]] },
      { id: "ld", k: "g", mid: "ww", mod: "Modul 2", mn: "Warmwasser", n: "Legionellenschutz nach Sonne", st: "Test", i: "shield",
        d: "Verschiebt den wöchentlichen Lauf auf den sonnigeren Tag, damit er mit PV-Überschuss läuft.",
        feats: ["Vergleich der Prognose für den geplanten Tag mit dem Folgetag", "Vorschlag, den Lauf zu verschieben", "Nutzt die Prognose aus Modul 16"],
        how: ["Der Lauf bleibt am geplanten Tag, wenn die Prognose dort mindestens die Mindestmenge erreicht.", "Sonst wandert er auf den nächsten Tag mit besserer Prognose, höchstens um die eingestellten Tage.", "Ist der Schutz überfällig (mehr als 9 Tage), läuft er trotzdem sofort."],
        needs: () => [["Legionellenschutz in Modul 2 an", !!this._mdState().ww.leg.on], ["Modul 16 liefert eine Prognose", !!(this._mdState().on.sp && this._sp().found)]],
        f: [["ld_wait", "Höchstens verschieben", "Um so viele Tage darf der Lauf wandern", "Tage", 1, 5, 1], ["ld_min", "Mindestprognose", "Ab dieser Tagesprognose gilt ein Tag als sonnig", "kWh", 3, 30, 1]] },
      { id: "mm", k: "g", mid: "mu", mod: "Modul 17", mn: "Müllabfuhr", n: "Müllabfuhr", st: "Früh", i: "trash",
        d: "Neues Modul 17: Abholtermine aus deinem Abfallkalender, Tonnen-Ampel, Erinnerung am Vorabend, Ansage und Licht.",
        feats: ["Nächste Abholungen und Monatskalender für Rest, Bio, Papier und Gelben Sack", "Tonnen-Ampel: am Vorabend orange, nach dem Abhaken grün", "Nachricht aufs Handy zu einer Uhrzeit, die du einstellst", "Ansage über einen Lautsprecher und Licht in der Farbe der Tonne", "Hinweise bei verschobenen Terminen, Sturm und Frost", "Leerungen und Kosten im Jahr"],
        how: ["Die Termine liest das Modul aus einem Kalender von Home Assistant, zum Beispiel dem von waste_collection_schedule. Den Eintrag dafür gibt es im Store, solange dieses Lab an ist.", "Der Titel jedes Termins wird den Tonnen zugeordnet. Die Erkennungswörter kannst du in den Einstellungen ändern.", "Am Vorabend zur eingestellten Uhrzeit schickt das Modul die Nachricht, sagt sie an und schaltet das Licht, wenn du das eingeschaltet hast. Einmal pro Tag, und nur für Tonnen, die noch nicht als draußen markiert sind."],
        needs: () => [["Abfallkalender in Home Assistant (waste_collection_schedule)", Object.values(this._hass.entities || {}).some((e) => e && e.platform === "waste_collection_schedule")], ["Ein Kalender mit den Abholterminen", Object.keys(this._hass.states).some((k) => k.startsWith("calendar."))], ["Benachrichtigungsdienst für die Erinnerung (optional)", Object.keys((this._hass.services || {}).notify || {}).some((n) => !["send_message", "reload", "persistent_notification"].includes(n))]],
        after: "Ausgeschaltet verschwinden Modul 17 und der Eintrag „Abfallkalender“ im Store. Gesendet und geschaltet wird dann nichts mehr. Die Einstellungen bleiben gespeichert. Die Integration waste_collection_schedule selbst bleibt in Home Assistant installiert, sie entfernst du dort.",
        f: [] },
      { id: "sb", mid: "st", mod: "Startseite", mn: "", n: "Start-Bubbles", st: "Früh", i: "layers",
        d: "Runde Kurzinfos ganz oben auf der Startseite. Du wählst selbst, was sie zeigen: Wetter, Personen, Alarm, Solar, Batterie und mehr.",
        feats: ["Bis zu 8 runde Kurzinfos in einer Reihe, auf dem Handy wischbar", "Inhalt und Reihenfolge wählst du selbst", "Warnfarben: Gelb bei Hinweisen, Rot bei ausgelöstem Alarm", "Ein Tipp springt zur passenden Karte oder öffnet das Modul"],
        how: ["Die Bubbles lesen nur Werte, die Home Assistant und die Module schon haben. Es wird nichts geschaltet.", "Eine Bubble ohne Daten wird ausgelassen, zum Beispiel „Solar“, wenn Modul 3 nicht eingerichtet ist.", "Die Auswahl öffnest du auf der Startseite über Einstellungen oder Anpassen."],
        needs: () => [["Die Startseite ist eingeschaltet", this._hzOn()]],
        after: "Ausgeschaltet verschwindet die Bubble-Reihe von der Startseite. Deine Auswahl bleibt gespeichert.",
        f: [] },
      { id: "st", mid: "en", mod: "Modul 3", mn: "Energie", n: "Spartipp der Woche", st: "Früh", i: "tools", early: "2026-11-11",
        d: "Zeigt, welches Gerät in den letzten 7 Tagen am meisten Netzstrom brauchte und wann die Sonne es am günstigsten versorgt.",
        feats: ["Gerät mit dem größten Netzbezug der Woche", "Beste Sonnenzeit laut Prognose aus Modul 16", "Geschätzte Ersparnis pro Woche, wenn das Gerät dann läuft"],
        how: ["Aus dem Verlauf von Modul 4 wird der Netzbezug jedes Geräts der letzten 7 Tage addiert.", "Die ergiebigste Sonnenzeit kommt aus der Prognose von Modul 16, heute oder morgen.", "Ersparnis = Netzbezug mal (Strompreis minus Einspeisevergütung). Das ist eine Obergrenze, nicht jedes Gerät lässt sich verschieben."],
        needs: () => [["Modul 4 mit mindestens einem Gerät", this._gsState().devices.length > 0], ["Modul 16 liefert eine Prognose (für die Sonnenzeit)", !!(this._mdState().on.sp && this._sp().found)]],
        f: [] },
      { id: "li", k: "g", mid: "li", mod: "Modul 18", mn: "Licht & Lampen", n: "Licht & Lampen", st: "Früh", i: "lamp", early: "2026-11-11",
        d: "Neues Modul 18: alle Lampen aus Home Assistant nach Räumen, schalten, dimmen, Farbe und Szenen.",
        feats: ["Alle Lampen (light.*) nach Räumen aus deinen Home-Assistant-Bereichen", "Schalten, Helligkeit und Lichtfarbe, wenn die Lampe es kann", "Knöpfe für Gute Nacht, Ankommen und Gemütlich, verknüpfbar mit deinen Szenen oder Skripten, dazu „Alle aus“", "Hinweis, wenn Licht länger als eingestellt brennt (nicht, wenn ein Bewegungssensor im Raum etwas meldet)"],
        how: ["Die Seite liest die Lampen und Räume aus Home Assistant und schaltet nur, wenn du tippst. Es gibt keine Automatik.", "Die Szenenknöpfe rufen die Szene oder das Skript auf, das du in den Einstellungen verknüpfst. „Alle aus“ ist eingebaut und fragt vorher nach.", "Der Hinweis „Licht lange an“ rechnet ab dem letzten Schalten der Lampe."],
        needs: () => [["Lampen in Home Assistant (light.*)", Object.keys(this._hass.states).some((k) => k.startsWith("light."))], ["Räume (Bereiche) für die Lampen (optional)", Object.values(this._hass.entities || {}).some((e) => e && e.entity_id && e.entity_id.startsWith("light.") && (e.area_id || e.device_id))]],
        after: "Ausgeschaltet verschwindet Modul 18. Es wird nichts mehr geschaltet, die Einstellungen (verknüpfte Szenen, Räume) bleiben gespeichert. Eingeschaltete Lampen bleiben, wie sie sind.",
        f: [] },
      { id: "ef", k: "s", modul: true, sponsor: true, mid: "ef", mod: "Modul 19", mn: "Hausfluss", n: "Hausfluss", st: "Stabil", i: "energy",
        d: "Neues Modul 19: dein Haus als Fluss-Bild mit Solar, Netz, Akku und Verbrauchern. Dauerhaft nur für Sponsoren.",
        feats: ["Das Haus in der Mitte, bis zu 8 Kacheln drumherum (Solar, Netz, Akku, Auto, Verbraucher)", "Animierte Flusslinien zeigen Richtung und Stärke der Leistung", "Pro Kachel Bild, Farbe, Name und Werte frei wählbar", "Am Desktop und auf dem Handy, das Haus immer in der Mitte"],
        how: ["Die Seite liest nur Leistungssensoren aus Home Assistant und zeigt sie an. Es wird nichts geschaltet.", "Hausverbrauch = Zufluss (Solar, Netzbezug, Akku-Entladung) minus Abfluss (Einspeisung, Akku-Ladung).", "Eingerichtet wird unter Einrichten auf der Seite des Moduls."],
        needs: () => [["Aktiver Sponsor-Schlüssel", !!this._spnS().active], ["Leistungssensoren in Home Assistant (Solar, Netz, Akku)", Object.keys(this._hass.states).some((k) => k.startsWith("sensor."))]],
        after: "Ausgeschaltet verschwindet Modul 19. Deine Kacheln bleiben gespeichert.",
        f: [] },
      { id: "ga", k: "s", maxOnly: true, mid: "wa", mod: "Modul 15", mn: "Wartung & Erinnerungen", n: "Garantien aus der Haus-Akte", st: "Früh", i: "shield",
        d: "Die iPhone-App „Haus-Akte“ meldet die Enddaten deiner Garantien. Sie erscheinen in der Wartung mit Ampel, vor dem Ablauf kommt eine Erinnerung. Nur für Sponsor Max.",
        feats: ["Karte „Garantien aus der Haus-Akte“ unter den Terminen in Modul 15", "Ampel wie bei den Terminen: im Plan, bald, endet gleich, abgelaufen", "Erinnerung 7 bis 90 Tage vor dem Ablauf, jede Garantie einmal, als Ereignis oder über einen notify-Dienst"],
        how: ["Die App schickt Name, Raum und Enddatum jeder Garantie per Webhook an Home Assistant. Keine Fotos, keine Preise, keine Belege.", "Die Verbindung ist aus, bis du sie in der Karte einschaltest. Die Adresse sehen nur Administratoren und sie lässt sich erneuern.", "Es wird nichts geschaltet. Endet der Max-Zugang, werden keine Garantien mehr angenommen und keine Meldungen mehr gesendet."],
        needs: () => [["Sponsor Max", this._lgMax()], ["Modul 15 Wartung ist eingeschaltet", !!this._mdState().on.wa], ["Die iPhone-App „Haus-Akte“ (ab Version 0.9)", true]],
        after: "Ausgeschaltet verschwindet die Karte aus der Wartung. Eine schon eingeschaltete Verbindung läuft im Hintergrund weiter. Zum Löschen der empfangenen Garantien erst in der Karte „Verbindung ausschalten“ wählen.",
        f: [] },
      /* „Tags & Karten“ (tg) ist seit 2026.11.1b16 fest eingebaut: Einstellungen → Haus → Tags & Karten */
      /* „Lernfaktor für die Prognose“ (lf) ist seit Modul 16 v1.0 (2026.11.3b8) fest eingebaut: Korrigierte Prognose in den Einstellungen von Modul 16 */
    ];
  }
  _labCount(mid) { return this._labCat().filter((x) => !x.modul && this._labOn(x.id) && (!mid || x.mid === mid)).length; }
  _labBtn() { return ""; }
  _labHdr(mid) { const n = this._labCount(mid); return n ? `<em class="labp">${ic("flask", 11)}${n} ${n === 1 ? "Lab" : "Labs"} aktiv</em>` : ""; }
  /* Karten oben in der Seite des Moduls */
  _labCards(mid) {
    return this._labCat().filter((x) => x.mid === mid && !["mm", "sb", "li", "ef"].includes(x.id) && this._labOn(x.id) && !x.soon).map((x) => {
      let body = ""; try { body = this["_lab_" + x.id](); } catch (e) { body = `<div class="mut sm">Diese Funktion kann gerade nichts anzeigen.</div>`; }
      return this._labCard(x, body);
    }).join("");
  }
  /* Startseite: der Überblick über das Zuhause. Erscheint nach dem Laden des Dashboards zuerst (abschaltbar).
     Blöcke: Zuhause, Wetter, Personen, Hinweise, Alarm, Energie, Müllabfuhr. Anordnung und Sichtbarkeit stehen in layout.start.
     Lab „Start-Bubbles“ (sb): runde Kurzinfos ganz oben, Auswahl in layout.start.bub. Alles nur Anzeige, nur der Alarm kann (optional) schalten. */
  _hzCfg() {
    const l = (this._cfg && this._cfg.layout && this._cfg.layout.start) || {}, b = l.bub || {}, known = Object.keys(HZ_NAMES), o = (Array.isArray(l.order) ? l.order : []).filter((x) => known.includes(x));
    return {
      look: "new", v2: "neu", amp: l.amp !== false, on: l.on !== false, batoff: (Array.isArray(l.batoff) ? l.batoff : []).filter((x) => typeof x === "string"), batthr: l.batthr && typeof l.batthr === "object" ? Object.fromEntries(Object.entries(l.batthr).filter(([, v]) => Number.isFinite(v))) : {}, open: l.open === "last" ? "last" : "start", greet: l.greet !== false, alarm: typeof l.alarm === "string" ? l.alarm : "", ctl: l.ctl === true,
      order: [...o, ...known.filter((x) => !o.includes(x))], hidden: (Array.isArray(l.hidden) ? l.hidden : []).filter((x) => known.includes(x)),
      bub: { ids: (Array.isArray(b.ids) ? b.ids : HZ_BUB_DEF).filter((x) => HZ_BUBS.includes(x)).slice(0, 8), warn: b.warn !== false, tap: b.tap === "module" ? "module" : "block" },
    };
  }
  _hzOn() { return this._hzCfg().on; }
  _hzGreet() {
    const c = this._hzCfg(), d = new Date(), h = d.getHours(), hi = h < 5 ? "Gute Nacht" : h < 11 ? "Guten Morgen" : h < 17 ? "Guten Tag" : "Guten Abend";
    const nm = c.greet && this._hass && this._hass.user && this._hass.user.name ? String(this._hass.user.name).trim().split(/\s+/)[0] : "";
    return `${nm ? `${hi}, ${esc(nm)}` : hi} · ${d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}`;
  }
  /* Offene Fenster je Raum */
  _hzWin() {
    const st = this._hass.states, out = [];
    this._collect().forEach((r) => {
      const open = (r.windows || []).map((e) => st[e]).filter((w) => w && ["on", "open"].includes(w.state));
      if (open.length) out.push({ name: r.name, n: open.length, since: Math.min(...open.map((w) => new Date(w.last_changed || Date.now()).getTime())) });
    });
    return out;
  }
  _hzMu() { return this._muOn() ? (this._mu().bins || []) : []; }
  /* Akku-Hinweise: Der Ladestand eines Speichers ist keine leere Gerätebatterie. Ausgenommen sind battery_sim, die in
     Energiequellen und E-Auto eingetragenen Ladestände und alle Sensoren, die über „Nie melden“ abgeschaltet wurden. */
  _hzBatSkip() {
    const skip = new Set(this._hzCfg().batoff), add = (e) => { if (e) skip.add(e); };
    add(this._pv().soc_sensor); add((this._haus || {}).soc); (((this._haus || {}).energy || {}).bats || []).forEach((b) => add(b.soc));
    if (this._mdState().on.ev && !this._wbD) this._wbLoad();
    add((this._evState().ent || {}).soc); (this._wb().vehicles || []).forEach((v) => add((v.ent || {}).soc));
    const E = this._hass.entities || {};
    return (e) => skip.has(e) || (E[e] || {}).platform === "battery_sim";
  }
  _hzHints() { const H = this._hzHints0() || []; return this._n2Ruhe && this._n2Ruhe() === "wichtig" ? H.filter((h) => h.c === "bad") : H; }   /* next2 N2.5: Nur Wichtiges */
  _hzHints0() {
    const H = this._hass, st = H.states, out = [], o = this._out();
    this._hzWin().forEach((w) => { const m = Math.round((Date.now() - w.since) / 60000); if (m >= 15) out.push({ k: `win:${w.name}`, since: w.since, i: "windowOpen", t: `${esc(w.name)}: Fenster seit ${this._hzSince(new Date(w.since).toISOString())} offen`, s: o.t != null ? `Außen ${num(o.t, 0)} °C` : "", r: "jetzt", c: "wa", mod: "fh" }); });
    if (this._mdState().on.ww && this._wwConfigured()) this._wwProblems().filter((p) => p[0] === "bad" || p[0] === "warn").slice(0, 2).forEach((p) => out.push({ k: `ww:${String(p[2]).replace(/[\d.,()°C ]+/g, "")}`, i: "drop", t: esc(p[2]), s: esc(p[3]), r: "", c: p[0] === "bad" ? "bad" : "wa", mod: "ww" }));
    const due = this._hzMu().filter((x) => ["out", "today", "soon"].includes(x.state));
    if (due.length) out.push({ k: "mu", i: "trash", t: `${due.some((x) => x.state === "today") ? "Heute" : "Morgen"}: ${due.map((x) => esc(x.name)).join(", ")}`, s: "Abholung, Tonne rausstellen", r: due.some((x) => x.state === "today") ? "heute" : "morgen", c: (!due.some((x) => x.state === "out")) ? "in" : "wa", mod: "mu" });
    const bk = this._hzMu().filter((x) => x.state === "back");
    if (bk.length) out.push({ k: "mu:back", i: "trash", t: `Reinholen: ${bk.map((x) => esc(x.name)).join(", ")}`, s: "Abgeholt, Tonne wieder reinstellen", r: "heute", c: "in", mod: "mu", muin: true });
    if (this._muOn()) { const M = this._mu(), B = M.cfg && M.cfg.bags; (M.notes || []).filter((n) => n.k === "pre" || n.k === "vac").slice(0, 2).forEach((n) => out.push({ k: `mu:${n.k}:${n.d || ""}`, i: n.k === "vac" ? "suitcase" : "today", t: n.k === "vac" ? `Abholung im ${esc(String(n.text).split(":")[0])}` : esc(String(n.text).split(/\. (?=[A-ZÄÖÜ])/)[0]), s: n.k === "vac" ? esc(String(n.text).split(": ").slice(1).join(": ").replace(/\. Vorher.*$/, "")) : "Müllabfuhr", r: "", c: "in", mod: "mu", nodone: true }));
      if (B && B.on && M.bags != null && M.bags <= B.warn) out.push({ k: "mu:bags", i: "trash", t: `Nur noch ${M.bags} Säcke`, s: "Müllabfuhr · Vorrat", r: "", c: "in", mod: "mu", nodone: true }); }
    const al = this._hzAlarmEnt(); if (al && st[al] && st[al].state === "triggered") out.push({ k: "alarm", nosn: true, since: new Date(st[al].last_changed || Date.now()).getTime(), i: "shield", t: "Alarm ausgelöst", s: esc(this._wzName(al)), r: "jetzt", c: "bad", blk: "alarm" });
    let nb = 0; const skip = this._hzBatSkip(), later = (this._hzLaterMap());
    /* höchstens drei Akku-Hinweise; auf „Später“ gestellte zählen nicht mit, damit sie keinen anderen verdrängen */
    const count = (e) => { if (!(later[`bat:${e}`] > Date.now())) nb++; };
    /* N7: Meldet ein Gerät „schwach“ und dazu Prozent, zählt es einmal – der Prozentwert gewinnt. Auch „Später“ und „Nie melden“ gelten dann für das ganze Gerät. */
    const dev = (e) => ((H.entities || {})[e] || {}).device_id || "", low = (e) => { const s = st[e], v = s ? parseFloat(s.state) : NaN; return !!s && (e.startsWith("sensor.") ? isFinite(v) && v <= this._hzBatThr(e) : s.state === "on"); };
    const akkus = this._n2Finde("akku", (id, s) => (s.attributes || {}).device_class === "battery" && (id.startsWith("binary_sensor.") || id.startsWith("sensor.")));
    const proz = new Set(akkus.filter((e) => e.startsWith("sensor.") && dev(e) && low(e)).map(dev)), aus = new Set((this._hzCfg().batoff || []).map(dev).filter(Boolean));
    akkus.forEach((e) => {
      if (nb >= 3) return; const s = st[e]; if (!s) return; const a = s.attributes || {};
      if (a.device_class !== "battery" || skip(e) || (dev(e) && aus.has(dev(e)))) return;
      if (e.startsWith("binary_sensor.") && proz.has(dev(e))) return;
      if (e.startsWith("binary_sensor.") && a.device_class === "battery" && s.state === "on") { count(e); out.push({ k: `bat:${e}`, bat: e, src: "Batterien", since: new Date(s.last_changed || Date.now()).getTime(), i: "alert", t: `Batterie schwach: ${esc(a.friendly_name || e)}`, s: "Batterie wechseln", r: "", c: "wa" }); }
      else if (e.startsWith("sensor.") && a.device_class === "battery" && isFinite(parseFloat(s.state)) && parseFloat(s.state) <= this._hzBatThr(e)) { count(e); out.push({ k: `bat:${e}`, bat: e, src: "Batterien", since: new Date(s.last_changed || Date.now()).getTime(), i: "alert", t: `Batterie schwach: ${esc(a.friendly_name || e)}`, s: `${num(parseFloat(s.state), 0)} %`, r: "", c: "wa" }); }
    });
    try { const sp = this._spnS(); if (this._admin() && sp.soon) out.push({ k: "spn", src: "Sponsor", i: "heart", t: sp.soon === 1 ? "Ein Sponsor-Schlüssel läuft bald ab" : `${sp.soon} Sponsor-Schlüssel laufen bald ab`, s: "Unter Einstellungen, Sponsor-Bereich verlängern", r: "bald", c: ("in") }); } catch (_) { /* egal */ }
    this._adHints().forEach((h) => out.push(h));
    if (this._mdState().on.dt) { try { const h = this._tfHint(); if (h) out.push(h); } catch (_) { /* Modul 14 noch nicht geladen */ } }
    { this._hzWarnX().forEach((h) => out.push(h)); const ff = this._hzFrostFc(); if (ff) out.push({ k: "frostfc", i: "snow", t: "Frost heute Nacht", s: `ab ${ff.at.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} · bis ${num(ff.min, 0)} °C`, r: "heute", c: "wa", blk: "wetter", src: "Wetter", hd: "weather", frost: true }); }
    const rank = { bad: 0, wa: 1 }; return out.sort((a, b) => (rank[a.c] ?? 2) - (rank[b.c] ?? 2));
  }
  /* Wetter */
  _hzWxId() { const c = this._wxCfg(), st = this._hass.states; return c.entity && st[c.entity] ? c.entity : Object.keys(st).find((k) => k.startsWith("weather.")); }
  /* Alarm */
  _hzAlarmEnt() { const c = this._hzCfg(), st = this._hass.states; return c.alarm && st[c.alarm] ? c.alarm : Object.keys(st).find((k) => k.startsWith("alarm_control_panel.")) || ""; }
  /* Seite */
  _hzPage() {
    if (this._n2HeuteAn && this._n2HeuteAn()) return this._n2Heute();   /* next2 N3.2: neue Startseite am Desktop */
    const adm = this._admin(), edit = this._edit && adm, c = this._hzCfg(), hints = this._hzHints(); this._hzHoldBind();
this._hzLpBind();
    const B = { zuhause: this._hzZuhause(hints), wetter: (this._hzWetterN()), personen: (this._hzPersonenN()), hinweise: this._hzHinweise(hints), alarm: (this._hzAlarmN()), energie: (this._s2Energie()), hausfluss: this._hzHausfluss(), muell: this._hzMuell() };
    const eb = edit ? `<div class="banner">${ic("grip", 18)}<div>Ziehe die Karten an den Griffen, um sie zu verschieben. Mit dem Auge blendest du eine Karte aus. <button class="lnk" data-act="hzreset">Zurücksetzen</button></div></div>` : "";
    const bub = ("");
    const blocks = c.order.filter((id) => B[id] && (edit || !c.hidden.includes(id))).map((id) => {
      const hid = c.hidden.includes(id);
      return `<section class="blk mub ${((id === "zuhause")) ? "wide" : ""} ${edit ? "editing" : ""} ${hid ? "hid" : ""}" data-sort="hzblk" data-id="${id}">
      ${edit ? `<div class="etag"><span class="grip" data-handle title="Verschieben">${ic("grip", 18)}</span>${HZ_NAMES[id]}<button class="eyeb" data-act="hzhide" data-k="${id}" aria-pressed="${!hid}" aria-label="${HZ_NAMES[id]} ${hid ? "einblenden" : "ausblenden"}" title="${hid ? "Einblenden" : "Ausblenden"}">${ic(hid ? "eyeOff" : "eye", 18)}<span>${hid ? "Ausgeblendet" : "Sichtbar"}</span></button></div>` : ""}${B[id]}</section>`;
    }).join("");
    const out = `${this._s2Kopf(hints)}${this._umfCard()}${this._tkInfoCard()}${this._hzQaRow()}${bub}${eb}${this._spnCard()}<div class="mublks${" s2"}">${blocks || `<div class="card empty">${ic("home", 36)}<div style="margin:10px 0 4px;font-weight:700;color:var(--primary-text-color)">Noch nichts zu zeigen</div>Richte ein Modul ein oder blende Karten über „Anpassen“ wieder ein.</div>`}</div>`;
    return (this._hzWrap(out));
  }
  /* ================= next2 N6.7a: Modulregister – jedes Modul nach demselben Schema =================
     Eine Zeile je Modul der Schablone. Die Regeln stehen in docs/next2/MODUL_SCHEMA.md, geprüft werden sie mit
     .github/scripts/modul_pruefen.py (läuft in build.py --check und in tests/test_next2_modulschema.py). Neue Module legt
     frontend-src/neues_modul.py gleich richtig an.
       titel    Titel der Seite (= titel="…" an <sw-modulseite>)        symbol   Symbol der Seite (aus der Symbol-Bibliothek)
       datei    eigene Teil-Datei unter frontend-src/parts/                 blatt    "eigen" (Knopf öffnet ein eigenes Blatt) oder
       test     eigene Testdatei unter tests/                                        "gemeinsam" (Modul-Blatt, N2_MS_HAUS)
       an       nur wenn abweichend: Name der Prüfmethode (sonst _n2<Id>An)  immer    Seite steht ohne Prüfung in der Schablone
       direkt   neue Module: die Seite wird direkt aus dem Register gezeichnet    seite    false = keine Seite der Schablone (Start)
       addon    Seite eines Addons (eigener Vertrag, addons/VORLAGE.md)  ausnahme Grund, warum das Modul (noch) vom Schema abweicht
     Die Methodennamen _n2<Id>An und _n2<Id>Page ergeben sich aus der ID (fh → _n2FhAn, _n2FhPage). */
  static N2_MODULE = {
    st: { titel: "Start", symbol: "home", datei: "12c7-n2-heute.js", blatt: "eigen", test: "test_next2_heute.py", seite: false, ausnahme: "Startseite: eigene Bauart (Heute), keine Modulseite" },
    gr: { titel: "Haus & Grundriss", symbol: "houseGarage", datei: "12ci-n2-haus.js", blatt: "eigen", test: "test_next2_haus.py" },
    fh: { titel: "Fenster & Heizung", symbol: "radiator", datei: "12cc-n2-fenster.js", blatt: "eigen", test: "test_next2_fenster.py", immer: true, protokoll: "heizung_protokoll.py" },
    ww: { titel: "Warmwasser & Zirkulation", symbol: "boiler", datei: "12ce-n2-warmwasser.js", blatt: "eigen", test: "test_next2_warmwasser.py", immer: true, protokoll: "wasser_protokoll.py" },
    en: { titel: "Energie", symbol: "energyMix", datei: "12c8-n2-energie.js", blatt: "eigen", test: "test_next2_energie.py", immer: true },
    gs: { titel: "Gerätestrom", symbol: "plug", datei: "12c9-n2-geraete.js", blatt: "eigen", test: "test_next2_geraete.py", immer: true },
    lu: { titel: "Lüftung & Raumluft", symbol: "fan", datei: "12cn-n2-konzept.js", blatt: "gemeinsam", test: "test_next2_konzept.py", an: "_n2KzAn", ausnahme: "Entwurfsseite (N4.13): vier Module teilen eine Seite, bis sie ausgebaut sind" },
    rb: { titel: "Rollläden & Beschattung", symbol: "shutter", datei: "12cn-n2-konzept.js", blatt: "gemeinsam", test: "test_next2_konzept.py", an: "_n2KzAn", ausnahme: "Entwurfsseite (N4.13): vier Module teilen eine Seite, bis sie ausgebaut sind" },
    wp: { titel: "Wärmepumpe", symbol: "heatpump", datei: "12cn-n2-konzept.js", blatt: "gemeinsam", test: "test_next2_konzept.py", an: "_n2KzAn", ausnahme: "Entwurfsseite (N4.13): vier Module teilen eine Seite, bis sie ausgebaut sind" },
    ev: { titel: "Elektroauto & Wallbox", symbol: "car", datei: "12cd-n2-eauto.js", blatt: "eigen", test: "test_next2_eauto.py", immer: true, protokoll: "wallbox_protokoll.py" },
    wx: { titel: "Wetter & Warnungen", symbol: "shield", datei: "12cf-n2-wetter.js", blatt: "eigen", test: "test_next2_wetter.py", immer: true },
    ga: { titel: "Garten", symbol: "garden", datei: "12co-n2-garten.js", blatt: "gemeinsam", test: "test_next2_garten.py" },
    sf: { titel: "Sicherheit im Haus", symbol: "shield", datei: "12cl-n2-sicherheit.js", blatt: "eigen", test: "test_next2_sicherheit.py" },
    pl: { titel: "Pool & Sauna", symbol: "pool", datei: "12cn-n2-konzept.js", blatt: "gemeinsam", test: "test_next2_konzept.py", an: "_n2KzAn", ausnahme: "Entwurfsseite (N4.13): vier Module teilen eine Seite, bis sie ausgebaut sind" },
    bt: { titel: "Batteriespeicher", symbol: "battery", datei: "12cj-n2-batterie.js", blatt: "gemeinsam", test: "test_next2_batterie.py" },
    dt: { titel: "Stromtarif", symbol: "price", datei: "12cg-n2-tarif.js", blatt: "eigen", test: "test_next2_tarif.py", immer: true },
    wa: { titel: "Wartung", symbol: "wrench", datei: "12cm-n2-wartung.js", blatt: "gemeinsam", test: "test_next2_wartung.py" },
    sp: { titel: "Solar-Prognose", symbol: "sun", datei: "12ch-n2-solar.js", blatt: "eigen", test: "test_next2_solar.py", immer: true },
    mu: { titel: "Müllabfuhr", symbol: "bin", datei: "12cx-n2-muell.js", blatt: "eigen", test: "test_next2_muell.py" },
    li: { titel: "Licht & Lampen", symbol: "lamp", datei: "12cy-n2-licht.js", blatt: "eigen", test: "test_next2_licht.py" },
    ef: { titel: "Hausfluss", symbol: "flow", datei: "12ca-n2-hausfluss.js", blatt: "eigen", test: "test_next2_hausfluss.py", immer: true },
    mk: { titel: "Musik", symbol: "music", datei: "12cz-n2-musik.js", blatt: "gemeinsam", test: "test_next2_musik.py" },
    abrechnung: { titel: "Abrechnungen", symbol: "price", datei: "12ck-n2-abrechnung.js", blatt: "eigen", test: "test_next2_abrechnung.py", an: "_n2AbAn", addon: true },
  };
  _n2Reg(id) { const R = this.constructor.N2_MODULE[id]; return R ? { id, ...R } : null; }
  _n2RegAn(id) { const R = this.constructor.N2_MODULE[id]; return R ? R.an || `_n2${id[0].toUpperCase()}${id.slice(1)}An` : ""; }
  /* Steht die Seite gerade in der Schablone? (Kopf am Handy, n2mod/n2schmal in _n2Sync) */
  _n2InSchablone(a) {
    const R = this.constructor.N2_MODULE[a];
    if (R) { if (R.seite === false) return false; if (R.immer) return true; const f = this[this._n2RegAn(a)]; return !!(f && f.call(this)); }
    return !!(this._n2AdAn && this._n2AdAn(a));
  }
  static HZ_HD = { fh: "radiator", ww: "boiler", en: "pvRoof", gs: "plug", lu: "fan", rb: "shutter", wp: "heatpump", ev: "car", wx: "weather", ga: "garden", sf: "smoke", pl: "pool", bt: "battery", dt: "price", wa: "wrench", sp: "forecast", ef: "house", mu: "bin", li: "lamp" };
  /* Räume, die gerade heizen (Thermostat meldet hvac_action heating) */
  _hzHeatN() {
    const st = this._hass.states; let n = 0;
    try { this._collect().forEach((r) => { if ((r.thermos || []).some((e) => st[e] && (st[e].attributes || {}).hvac_action === "heating")) n++; }); } catch (_) { /* egal */ }
    return n;
  }
  /* Zusätzliche Warnungen für die Gesamt-Ampel: Modul 9 (Frost, Sturm, Gewitter …) und Modul 11 (Alarm, offline) */
  _hzWarnX() {
    const out = [], on = this._mdState().on;
    if (on.wx) {
      try {
        const S = this._wxs(), W = (!S.error && S.state && S.state.warn) || this._wxsLocal(), NM = this._wxsNames(), o = this._out();
        Object.keys(NM).forEach((k) => { const w = W[k]; if (w && w.a) out.push({ k: `wx:${k}`, i: k === "frost" ? "snow" : k === "heat" ? "sun" : "alert", t: `Warnung: ${k === "frost" && w.kind === "ice" ? "Glätte" : NM[k]}${w.lv ? ` · Stufe ${w.lv}` : ""}`, s: k === "frost" && o.t != null ? `Draußen ${num(o.t, 1)} °C` : w.v != null && k === "storm" ? `Böen ${num(w.v, 0)} km/h` : "Modul 9", r: "jetzt", c: "bad", soft: true, mod: "wx", hd: "weather", frost: k === "frost" }); });
        const OL = (S.state && S.state.officials) || [], hmx = (iso) => { const t = new Date(iso); return String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0"); };
        if (OL.length) OL.forEach((x, j) => out.push({ k: `wx:off:${j}:${x.titel}`, i: "alert", t: `${x.vorab ? "Vorab" : x.kommt ? "Bald" : "Amtliche Warnung"}: ${esc(x.titel)} · Stufe ${x.stufe}`, s: `${esc(String(x.quelle).split(" · ")[0])}${x.vorab || x.kommt ? (x.von ? " · ab " + hmx(x.von) : "") : x.bis ? " · bis " + hmx(x.bis) : ""}`, r: "jetzt", c: x.vorab || x.kommt ? "warn" : "bad", soft: true, mod: "wx", hd: "weather" }));
        else { const O = S.state && S.state.official; if (O && O.level > 0 && O.title) out.push({ k: "wx:dwd", i: "alert", t: `${esc(O.title)}`, s: "DWD / NINA", r: "jetzt", c: "bad", soft: true, mod: "wx", hd: "weather" }); }
        ((S.vor || []).filter((x) => !x.done)).forEach((x) => out.push({ k: `wx:vor:${x.id}`, i: x.icon === "battery" ? "energy" : x.icon, t: `Vorsorge: ${esc(x.title)}`, s: esc(x.text), r: "jetzt", c: "info", soft: true, mod: "wx", hd: "weather" }));
      } catch (_) { /* Modul 9 noch nicht geladen */ }
    }
    if (on.sf) {
      try {
        const T = this._sfStat();
        T.al.forEach((x) => out.push({ k: `sf:al:${x.id}`, nosn: true, i: "alert", t: `${esc(x.kind || "Melder")} ${esc(x.name || "")}: Alarm`, s: esc(x.room || x.area || "Modul 11"), r: "jetzt", c: "bad", mod: "sf", hd: "smoke", alarm: true }));
        if (T.off.length) out.push({ k: "sf:off", i: "alert", t: T.off.length === 1 ? `Melder offline: ${esc(T.off[0].name || "")}` : `${T.off.length} Melder offline`, s: "Modul 11 · nicht erreichbar", r: "", c: "bad", soft: true, mod: "sf", hd: "smoke" });
      } catch (_) { /* Modul 11 noch nicht geladen */ }
    }
    return out;
  }
  static HZ_ZT = { ok: "Alles gut", act: "Aktiv", hint: "Hinweis", warn: "Warnung", off: "Aus", info: "Info" };
  /* ---------- Hinweise-Zentrale ---------- */
  _hzLaterMap() { if (!this._hzLM) { try { this._hzLM = JSON.parse(swLS.getItem("fh_hz_later") || "{}") || {}; } catch (_) { this._hzLM = {}; } } return this._hzLM; }
  /* Sichtbare Hinweise: ohne die auf „Später“ gestellten. Ein Alarm lässt sich nicht verschieben. */
  _hzVis(hints) { const M = this._hzLaterMap(), now = Date.now(); return hints.filter((h) => h.nosn || !(M[this._hzKey(h)] > now)); }
  _hzZentrale(all) {
    const vis = this._hzVis(all), hid = all.length - vis.length, nw = vis.filter((h) => h.c === "bad").length, nh = vis.filter((h) => h.c === "wa").length;
    const ZN = { warn: "Warnung", hint: "Hinweis", info: "Info" }, many = vis.length >= 4 && !this._hzAll, show = many ? vis.slice(0, 3) : vis;
    const HD = { fh: "windowOpen", ww: "boiler", mu: "bin", wx: "weather", sf: "smoke", ev: "car", gs: "plug", en: "pvRoof" };
    const row = (h) => {
      const z = this._hzZ(h.c || "in"), k = this._hzKey(h), hd = h.hd || (h.i === "alert" && /Batterie/.test(h.t) ? "smoke" : HD[h.mod] || (h.blk === "alarm" ? "shield" : "")), pic = hd ? this._gx(hd, 30, { alarm: !!h.alarm, frost: !!h.frost, k: h.c === "bad" ? "bad" : "ok" }) : ic(h.i, 20);
      const go = h.mod || h.blk ? `<button class="hzzb" data-act="hzgo" data-k="${h.mod || ""}" data-b="${h.blk || ""}">Ansehen</button>` : "";
      const done = h.mod === "mu" && this._muxAct && !h.nodone ? `<button class="hzzb" data-act="${h.muin ? "hzmuin" : "hzmudone"}">${h.muin ? "Wieder drin" : "Erledigt"}</button>` : "";
      const later = h.nosn ? "" : `<button class="hzzb q" data-act="hzlater" data-k="${esc(k)}" aria-label="Später erinnern">Später</button>`;
      return `<div class="hzz z-${z}"><span class="hzzi">${pic}</span><div class="hzzx"><b>${h.t}</b><small>${esc(this._hzSrc(h))}${h.s ? ` · ${h.s}` : ""}</small><em class="hzzp">${ZN[z] || "Info"}</em></div><div class="hzzbs">${done || go}${later}${this._hzBatBtn(h)}</div></div>`;
    };
    const head = `<h2>${ic("info", 18)}Hinweise${vis.length ? `<span class="hzzc">${vis.length}</span>` : ""}${nw ? `<span class="hzzw z-warn">${nw} ${nw === 1 ? "Warnung" : "Warnungen"}</span>` : ""}<span class="hzrt">nach Dringlichkeit</span></h2>`;
    const body = vis.length ? `<div class="hzzl">${show.map(row).join("")}</div>${many ? `<button class="hzzmore" data-act="hzall">+${vis.length - 3} weitere</button>` : vis.length >= 4 ? `<button class="hzzmore" data-act="hzall">Weniger zeigen</button>` : ""}`
      : `<div class="hzzok">${this._gx("shield", 34, { k: "ok" })}<div><b>Keine offenen Hinweise</b><small>Fenster, Batterien, Warmwasser und Termine sind in Ordnung.</small></div></div>`;
    const foot = hid ? `<div class="hzzf">${ic("clock", 14)}${hid} ${hid === 1 ? "Hinweis" : "Hinweise"} auf später gestellt<button class="lnk" data-act="hzlaterclr">Wieder zeigen</button></div>` : "";
    return `<div class="card hzzc0">${head}${body}${foot}</div>`;
  }
  /* ---------- A · Szene ---------- */
  _hzScSvg(o = {}) {
    const st = this._hass.states, sky = this._hsSky(), u = "hz" + (this.constructor._gxN = ((this.constructor._gxN || 0) + 1) % 1e6) + "_", q = (n) => u + n;
    const night = sky.tod === "night", wh = sky.frost || sky.snow, grey = sky.cloud && !night, SK = this._hsSkyCols(sky.tod), HC = this._hsHouseCols(night), X = this._hsx();
    const N = this._enOn() ? this._enNow() : null, pv = N ? N.pv : this._pvNow(), pvOn = pv != null, glow = pvOn && pv > 300 && !night;
    const heat = this._hzHeatN() > 0, open = this._hzWin().length > 0, away = this._away && this._away();
    const E = (this._mdState().on.ev && this._evState().ent) || {}, car = !!(E.soc && st[E.soc]), chg = car && E.charging && st[E.charging] && ["on", "charging"].includes(st[E.charging].state);
    const lg = (id, s, x2 = 0, y2 = 1) => `<linearGradient id="${q(id)}" x1="0" y1="0" x2="${x2}" y2="${y2}">${s.map(([f, c, a]) => `<stop offset="${f}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("")}</linearGradient>`;
    let d = `<defs>${lg("sk", [[0, grey && !X.S.c ? "#93a7bf" : SK[0]], [1, grey && !X.S.c ? "#dde5ee" : SK[1]]])}${lg("rf", [[0, HC.roof[0]], [1, HC.roof[1]]])}${lg("wl", [[0, HC.wall[0]], [1, HC.wall[1]]], 1, 0)}
      ${lg("gr", night ? [[0, wh ? "#c7d0dc" : "#1c3a28"], [1, wh ? "#9aa6b5" : "#132a1c"]] : [[0, wh ? "#ffffff" : "#5fd27e"], [1, wh ? "#dfe7f0" : "#2f9e57"]])}
      ${lg("gl", away ? [[0, "#64748b"], [1, "#475569"]] : night ? [[0, "#fde68a"], [1, "#f59e0b"]] : [[0, "#e0f2fe"], [1, "#7dd3fc"]], .6, 1)}${lg("hw", [[0, "#fb923c", .55], [1, "#fb923c", 0]])}
      <radialGradient id="${q("sun")}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff7c2"/><stop offset=".55" stop-color="#fde68a"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>
      <pattern id="${q("tl")}" width="10" height="6" patternUnits="userSpaceOnUse"><path d="M0 5.5 h10 M5 0 v5.5" stroke="#000" stroke-width=".7" opacity=".22"/></pattern></defs>`;
    d += this._hsSkyDraw(sky, q);
    const s0 = grey && !X.S.c ? "#93a7bf" : SK[0], s1 = grey && !X.S.c ? "#dde5ee" : SK[1], g0 = night ? (wh ? "#c7d0dc" : "#1c3a28") : wh ? "#ffffff" : "#5fd27e", g1 = night ? (wh ? "#9aa6b5" : "#132a1c") : wh ? "#dfe7f0" : "#2f9e57";
    this._hzScBg = `linear-gradient(180deg,${s0} 0%,${s1} 81%,${g0} 81%,${g1} 100%)`;
    if (o.sky) return `<svg viewBox="${o.vb || "0 0 360 120"}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Himmel" class="hzsc">${d}<path d="M-2 112 Q90 100 180 108 T362 104 V122 H-2Z" fill="url(#${q("gr")})" opacity=".9"/></svg>`;
    /* Boden, Baum, Hecke */
    d += `<rect x="-2" y="150" width="364" height="52" fill="url(#${q("gr")})"/><path d="M-2 150 h364" stroke="#000" opacity=".08"/>`;
    d += `<rect x="146" y="114" width="5" height="38" rx="2" fill="${night ? "#3b2a1c" : "#7c4a24"}"/>` + [[148, 100, 17], [138, 112, 12], [159, 110, 12], [148, 88, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${wh ? (night ? "#9fb0c2" : "#eef3f8") : night ? "#1f4d30" : "#2fa35c"}"/>`).join("");
    d += [[176, 149, 8], [316, 149, 9], [334, 150, 6]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .65}" fill="${wh ? "#eef3f8" : night ? "#1d4a2c" : "#22a35a"}"/>`).join("");
    /* Haus */
    const L = 196, R = 304, T = 98, B = 150, P = 250, PT = 50;
    d += `<rect x="${L}" y="${T}" width="${R - L}" height="${B - T}" fill="url(#${q("wl")})"/><rect x="${L}" y="${T}" width="${R - L}" height="${B - T}" fill="#000" opacity="${night ? .12 : 0}"/>`;
    if (heat) d += `<rect x="${L}" y="${T}" width="${R - L}" height="${B - T}" fill="url(#${q("hw")})" opacity=".55"/>`;
    /* Schornstein mit Rauch */
    d += `<rect x="276" y="56" width="11" height="26" fill="#8b2b22"/><rect x="274" y="53" width="15" height="4" rx="1" fill="#57534e"/>` + (heat ? `<g class="hssm">${[0, 1, 2].map((i) => `<circle class="hssm${i}" cx="${282 + i * 3}" cy="${46 - i * 7}" r="${3.5 + i * 2}" fill="#e2e8f0" opacity=".55"/>`).join("")}</g>` : "");
    d += `<path d="M${L - 14} ${T + 1} L${P} ${PT} L${R + 14} ${T + 1}Z" fill="url(#${q("rf")})"/><path d="M${L - 14} ${T + 1} L${P} ${PT} L${R + 14} ${T + 1}Z" fill="url(#${q("tl")})"/><path d="M${P} ${PT} L${R + 14} ${T + 1} L${P} ${T + 1}Z" fill="#000" opacity=".16"/>`;
    d += `<path d="M${L - 16} ${T + 2} L${P} ${PT - 2} L${R + 16} ${T + 2}" fill="none" stroke="#3f1510" stroke-width="3" stroke-linejoin="round"/>`;
    if (wh) d += `<path d="M${L - 12} ${T - 1} L${P} ${PT + 1} L${R + 12} ${T - 1} L${R} ${T - 4} L${P} ${PT + 6} L${L} ${T - 4}Z" fill="#f8fafc"/>`;
    if (pvOn) {
      /* Solarfeld frontal auf der linken Dachfläche (wie die Energie-Szene in Modul 3): unten 3, darüber 2 Module, innerhalb der Dachschräge */
      const pan = (x, y) => `<rect x="${x}" y="${y}" width="13" height="8.6" rx=".8" fill="${glow ? "#2563eb" : "#1e3a8a"}" stroke="${night ? "#64748b" : "#e2e8f0"}" stroke-width=".8"/><path d="M${x + 6.5} ${y} v8.6 M${x} ${y + 4.3} h13" stroke="#93c5fd" stroke-width=".4" opacity=".7"/>` +
        (glow ? `<path d="M${x + 1.5} ${y + 1.6} l3 -0" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".7"/>` : "") + (wh ? `<rect x="${x - .4}" y="${y - .8}" width="13.8" height="2.6" rx="1.2" fill="#f8fafc"/>` : "");
      const cells = [[205, 86.4], [219.5, 86.4], [234, 86.4], [219.5, 76.6], [234, 76.6]];
      d += `<g><rect x="203.6" y="85" width="44.8" height="11.4" rx="1.2" fill="#0f172a" opacity=".3"/><rect x="218.1" y="75.2" width="30.3" height="11" rx="1.2" fill="#0f172a" opacity=".3"/>${cells.map(([x, y]) => pan(x, y)).join("")}${glow ? `<g class="hzpvg" opacity="0">${cells.map(([x, y]) => `<rect x="${x}" y="${y}" width="13" height="8.6" rx=".8" fill="#fff"/>`).join("")}</g>` : ""}</g>`;
    }

    /* Fenster und Tür */
    const win = (x, y, op) => `<rect x="${x - 1.5}" y="${y - 1.5}" width="21" height="17" rx="1.5" fill="#f8fafc"/><rect x="${x}" y="${y}" width="18" height="14" fill="url(#${q("gl")})"/>` + (away ? `${[0, 1, 2, 3].map((i) => `<path d="M${x} ${y + 2 + i * 3.4} h18" stroke="#334155" stroke-width=".8"/>`).join("")}` : `<path d="M${x + 9} ${y} v14 M${x} ${y + 7} h18" stroke="#f8fafc" stroke-width="1"/>`) +
      (op ? `<path d="M${x + 18} ${y} l7 3 v10 l-7 1z" fill="#e0f2fe" stroke="#f8fafc" stroke-width="1"/><path class="hsaw" d="M${x + 29} ${y + 7} q4 -3 8 0 t8 0" fill="none" stroke="#60a5fa" stroke-width="1.6" stroke-linecap="round"/>` : "");
    d += win(206, 106, false) + win(276, 106, open) + win(206, 128, false);
    d += `<rect x="241" y="122" width="18" height="28" rx="1.5" fill="${night ? "#5b3a1f" : "#7c4a24"}"/><circle cx="255" cy="137" r="1.3" fill="#fde68a"/>${night && !away ? `<circle cx="250" cy="118" r="7" fill="#fde68a" opacity=".35"/><rect x="247" y="115" width="6" height="5" rx="1" fill="#fde68a"/>` : ""}`;
    d += `<rect x="270" y="128" width="24" height="16" rx="1.5" fill="#f8fafc"/><rect x="271.5" y="129.5" width="21" height="13" fill="url(#${q("gl")})"/>`;
    d += `<rect x="${L - 4}" y="${B - 2}" width="${R - L + 8}" height="5" fill="#9ca3af"/>`;
    /* Auto aus Modul 8 */
    if (car) d += `<svg x="314" y="118" width="40" height="40" viewBox="0 0 64 64">${this._gxLib().L.car.f((n) => q("c" + n), {})}</svg>${chg ? `<path d="M322 131 l-4 6 h3 l-2 6 l6 -8 h-3 l2 -4z" fill="#fde047" stroke="#a16207" stroke-width=".5"/>` : ""}`;
    return `<svg viewBox="${o.vb || "0 0 360 200"}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Haus-Szene" class="hzsc">${d}</svg>`;
  }
  /* Frost in den nächsten 14 Stunden laut Stundenvorhersage (nur wenn es jetzt noch nicht friert) */
  _hzFrostFc() {
    const wid = this._hzWxId(), o = this._out(); if (!wid || o.t == null || o.t <= 0) return null;
    const f = this._hzFc(wid).filter((x) => { const t = new Date(x.datetime).getTime(); return t > Date.now() && t < Date.now() + 14 * 3600000; }), c = f.find((x) => x.temperature != null && Number(x.temperature) <= 0);
    if (!c) return null; const mn = Math.min(...f.map((x) => Number(x.temperature)).filter(isFinite));
    return { at: new Date(c.datetime), min: mn };
  }
  /* Nach dem Zeichnen: geänderte Zahlen weich nachzählen, geänderte Ringe neu füllen. Beim ersten Öffnen einmal alles. */
  _hzAnimRun() {
    const sr = this.shadowRoot, pg = sr && sr.querySelector(".hzpg"); if (!pg) { this._hzAV = null; return; }
    const an = pg.dataset.hzan, red = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, first = !this._hzAV, M = this._hzAV || (this._hzAV = {});
    pg.querySelectorAll("[data-hzn]").forEach((el) => {
      const k = el.dataset.hzn, txt = el.firstChild && el.firstChild.nodeType === 3 ? el.firstChild.nodeValue : "", v = parseFloat(String(txt).replace(/\./g, "").replace(",", ".")), old = M[k];
      M[k] = v; if (an === "aus" || red || !isFinite(v) || first || old == null || old === v || !isFinite(old)) return;
      const dec = (String(txt).split(",")[1] || "").length, t0 = performance.now(), node = el.firstChild;
      const step = (t) => { const f = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - f, 3); node.nodeValue = num(old + (v - old) * e, dec); if (f < 1 && node.isConnected) requestAnimationFrame(step); else node.nodeValue = txt; };
      requestAnimationFrame(step);
    });
    pg.querySelectorAll("[data-hzr]").forEach((el) => {
      const k = "r:" + el.dataset.hzr, v = el.getAttribute("stroke-dasharray"), old = M[k]; M[k] = v;
      if (an === "aus" || red || (!first && old === v)) return;
      el.classList.remove("hzfill"); void el.getBoundingClientRect(); el.classList.add("hzfill");
    });
  }
  /* ---------- W4 · Vorlagen ---------- */
  static HZ_PRESETS = {
    familie: { n: "Familie", d: "Haus-Szene, Personen, Wetter und Müll oben, Energie ausgeblendet", i: "people", p: { head: "scene", ksize: "m", order: ["zuhause", "hinweise", "personen", "wetter", "muell", "alarm", "energie"], hidden: ["energie"], bub: ["wetter", "personen", "fenster", "muell", "hinweise"] } },
    technik: { n: "Technik", d: "Ampel-Zeile, große Kacheln mit Verlauf, Energie gleich nach den Kacheln", i: "meter", p: { head: "text", ksize: "l", order: ["zuhause", "energie", "hinweise", "wetter", "alarm", "personen", "muell"], hidden: [], bub: ["solar", "batterie", "preis", "auto", "warmwasser", "fenster"] } },
    minimal: { n: "Minimal", d: "Nur Ampel, kleine Kacheln und Hinweise", i: "shield", p: { head: "text", ksize: "s", order: ["zuhause", "hinweise", "wetter", "personen", "alarm", "energie", "muell"], hidden: ["wetter", "personen", "alarm", "energie", "muell"], bub: ["wetter", "hinweise"] } },
  };
  /* n29 (nur Handy): Doppelten Titel vermeiden. Steht oben im Modul ein Kopf mit Bild (Look J) mit dem Modulnamen, zeigt die Kopfleiste nur noch „Modul …“. */
  _nxKopfKurz(sr) {
    if (!sr) return;
    try { if (!window.matchMedia("(max-width:600px)").matches) return; } catch (_) { return; }   /* nur am Handy, der Desktop bleibt wie bisher */
    const main = sr.getElementById("main"), b = main && main.querySelector(".bar .brand b"), mn = b && b.querySelector(".mn");
    const kopf = main && main.querySelector(".s2kopf.s2mod.s2j");   /* Modul-Kopf mit Bild, egal wie tief eingebettet (Modul 1 legt ihn in eigene Abschnitte) */
    if (!b || !mn || !kopf) return;
    const nr = mn.textContent.replace(/[\s–-]+$/, "").trim();
    if (!nr) return;
    b.title = b.textContent.trim(); b.textContent = nr; b.classList.add("nxkurz");
    const mv = main.querySelector(".bar .brand span .mvb"); if (mv) b.appendChild(mv);   /* Modulversion neben „Modul …“, die Kopfleiste wird eine Zeile flacher */
  }
  /* ================= next2 N3.2: Startseite „Heute“ 2.0 am Desktop =================
     Wie steht es? Was passiert heute? Was muss ich tun? – Begrüßung mit Lage-Satz (plan.heute), vier Kennzahlen, Tagesplan,
     Räume, „Läuft gerade“; rechts Hinweise mit Aktion, Schnellaktionen (Befehle) und „Diese Woche“.
     Gilt am Desktop mit Seitenleiste (ab 1 000 px); darunter bleibt die bisherige Startseite (Handy folgt in N3.3).
     Karten ein/aus und verschiebbar über „Anpassen“ (Profil-Menü), gespeichert je Gerät. */
  _n2HeuteAn() {
    if (!(globalThis.swNext2 && globalThis.swNext2.huelle) || (this._tmOn && this._tmOn())) return false;
    return !!(this.shadowRoot && this.shadowRoot.querySelector("sw-huelle"));   /* N3.3: auch schmal (Handy, Tablet hochkant) – einspaltig */
  }
  _n2Breit() { const hu = this.shadowRoot && this.shadowRoot.querySelector("sw-huelle"); return !!(hu && hu.hasAttribute("breit")); }
  _n2HK() {
    const D = { l: ["kennzahlen", "plan", "entschieden", "unten"], r: ["hinweise", "schnell", "woche"], aus: [] };
    let c = null; try { c = JSON.parse(swLS.getItem("sw_n2_heute") || "null"); } catch (_) { c = null; }
    if (!c || !Array.isArray(c.l) || !Array.isArray(c.r)) return D;
    const alle = [...D.l, ...D.r], l = c.l.filter((x) => alle.includes(x)), r = c.r.filter((x) => alle.includes(x) && !l.includes(x));
    alle.forEach((x) => {   /* neue Karten nach einem Update: hinter die Karte, nach der sie ab Werk stehen */
      if (l.includes(x) || r.includes(x)) return;
      const S = D.l.includes(x) ? D.l : D.r, Z = D.l.includes(x) ? l : r, v = Z.indexOf(S[S.indexOf(x) - 1]); Z.splice(v < 0 ? Z.length : v + 1, 0, x);
    });
    return { l, r, aus: Array.isArray(c.aus) ? c.aus.filter((x) => alle.includes(x)) : [] };
  }
  /* Tagesplan und Woche: über die Kern-Fähigkeiten, höchstens jede Minute neu */
  _n2Lade(art, tag = 0) {
    const k = art + tag, C = this._n2HD || (this._n2HD = {}), x = C[k];
    if (x && (x.busy || Date.now() - x.ts < 60000)) return x.v;
    C[k] = { v: x ? x.v : undefined, ts: x ? x.ts : 0, busy: true };
    const msg = art === "plan" ? { type: "fenster_heizung/plan_heute", tag } : { type: "fenster_heizung/eb_tage", anzahl: 7 };
    this._hass.callWS(msg).then((r) => { C[k] = { v: r, ts: Date.now() }; }).catch((e) => { C[k] = { v: { fehler: (e && e.message) || "nicht verfügbar" }, ts: Date.now() }; })
      .finally(() => { if (this._mdActive() === "st" && !this._modal) this._render(); });
    return C[k].v;
  }
  _n2Heute() {
    const breit = this._n2Breit();
    if (breit) this.setAttribute("n2start", "");   /* breiter als die übrigen Seiten (zwei Spalten) */
    const adm = this._admin(), edit = this._edit && adm, K = this._n2HK(), hints = this._hzVis(this._hzHints()), list = this._mdList();
    const tag = this._n2HTag || 0, P = this._n2Lade("plan", tag), P0 = tag ? this._n2Lade("plan", 0) : P;
    const bad = hints.filter((h) => h.c === "bad").length, wa = hints.length - bad;
    const status = bad ? [`${bad} ${bad === 1 ? "Warnung" : "Warnungen"}`, "var(--sw-schlecht,#f87171)"] : wa ? [`${wa} ${wa === 1 ? "Hinweis" : "Hinweise"}`, "var(--sw-warnung,#fb923c)"] : ["Alles in Ordnung", "var(--sw-gut,#34d399)"];
    const greet = this._hzGreet().split(" · ")[0], datum = new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    const satz = P0 && P0.satz ? esc(P0.satz).replace(/(etwa [\d,]+ kWh|\d{1,2}(?::\d{2})?–\d{1,2}(?::\d{2})? Uhr)/g, "<b>$1</b>") : P0 && P0.fehler ? "" : "Der Tag wird zusammengestellt …";
    let sz = ""; try { sz = this._hzScSvg(); } catch (_) { sz = ""; }
    const sai = this._saiChip ? this._saiChip() : "";
    const hero = `<section class="n2hero" aria-label="Begrüßung"><div><div class="ch"><span class="c" style="--c:${status[1]}"><i aria-hidden="true"></i>${status[0]}</span>${sai}</div>
      <h1>${greet}</h1><p>${satz || esc(datum)}</p>${satz ? `<p style="margin-top:6px;font-size:13px">${esc(datum)}</p>` : ""}</div>${sz ? `<div class="sz" aria-hidden="true">${sz}</div>` : ""}</section>`;
    const karte = (id, titel, inner, extra = "") => {
      const aus = K.aus.includes(id);
      if (aus && !edit) return "";
      const seite = K.l.includes(id) ? "l" : "r", L = K[seite], i = L.indexOf(id);
      const ed = edit ? `<div class="n2ed"><b>${titel}</b><button data-act="n2hk" data-k="${id}:auf" ${i ? "" : "disabled"} aria-label="nach oben">↑</button><button data-act="n2hk" data-k="${id}:ab" ${i < L.length - 1 ? "" : "disabled"} aria-label="nach unten">↓</button><button data-act="n2hk" data-k="${id}:seite" aria-label="andere Spalte">⇄</button><button data-act="n2hk" data-k="${id}:aus" aria-pressed="${!aus}">${aus ? "Einblenden" : "Ausblenden"}</button></div>` : "";
      return id === "kennzahlen" || id === "unten" || id === "hinweise" ? `<div class="${aus ? "n2aus" : ""}" data-n2k="${id}">${ed}${inner}</div>` : `<section class="card n2k ${aus ? "n2aus" : ""}" data-n2k="${id}">${ed}<h2>${titel}${extra}</h2>${inner}</section>`;
    };
    const C = {
      kennzahlen: () => karte("kennzahlen", "Kennzahlen", this._n2HKz()),
      plan: () => karte("plan", tag ? "Morgen geplant" : "Heute geplant", this._n2HPlan(P, tag, list), `<span class="rt"><button class="${tag ? "" : "on"}" data-act="n2htag" data-k="0">Heute</button><button class="${tag ? "on" : ""}" data-act="n2htag" data-k="1">Morgen</button></span>`),
      entschieden: () => { const h = this._n2PeKarte(); return h || edit ? karte("entschieden", "Heute entschieden", h || `<div class="n2leer">Heute hat das Haus noch nichts von selbst geschaltet.</div>`, h ? `<span class="rt"><button data-act="n2pev" data-k="">Alle ›</button></span>` : "") : ""; },
      unten: () => karte("unten", "Räume · Läuft gerade", `<div class="n2two"><section class="card n2k"><h2>Räume</h2>${this._n2HRaeume()}</section><section class="card n2k"><h2>Läuft gerade</h2>${this._n2HLaeuft(P0, list)}</section></div>`),
      hinweise: () => karte("hinweise", "Hinweise", this._hzZentrale(this._hzHints())),
      schnell: () => karte("schnell", "Schnellaktionen", this._n2HSchnell()),
      woche: () => karte("woche", "Diese Woche", this._n2HWoche()),
    };
    const spalte = (L) => L.map((id) => (C[id] ? C[id]() : "")).join("");
    const kopf = edit ? `<div class="banner">${ic("grip", 18)}<div>Mit ↑ ↓ ordnest du die Karten, ⇄ wechselt die Spalte. Gilt für dieses Gerät. <button class="lnk" data-act="n2hreset">Zurücksetzen</button></div></div>` : "";
    if (!breit) {   /* schmal: eine Spalte – Hinweise zuerst, dann die gewohnte Reihenfolge */
      const R = [...K.l, ...K.r], ord = [...R.filter((x) => x === "hinweise"), ...R.filter((x) => x !== "hinweise")];
      const ie = ord.indexOf("entschieden"), ip = ord.indexOf("plan");
      if (ie === ip + 1 && ip >= 0) { ord.splice(ie, 1); ord.splice(ip, 0, "entschieden"); }   /* N7: am Handy steht „Heute entschieden“ vor dem Plan */
      return `${this._umfCard ? this._umfCard() : ""}${kopf}${hero}<div class="n2h n2s">${spalte(ord)}</div>`;
    }
    return `${this._umfCard ? this._umfCard() : ""}${kopf}${hero}<div class="n2h"><div class="l">${spalte(K.l)}</div><div class="r">${spalte(K.r)}</div></div>`;
  }
  _n2HKz() {
    if (!this._enOn || !this._enOn()) return `<div class="n2kz"><sw-kennzahl titel="Energie" symbol="energyMix" zustand="leer" hinweis="Solar, Netz und Akku einrichten – dann stehen hier die Werte von jetzt." aktion="Einrichten" data-act="hzgo" data-k="en"></sw-kennzahl></div>`;
    const N = this._enNow(), E = this._enState(), kw = (w) => num(w / 1000, 1);
    if (!N) return `<div class="n2kz"><sw-kennzahl titel="Energie" symbol="energyMix" zustand="leer" hinweis="Noch keine aktuellen Werte von Solar, Netz und Akku." aktion="Ansehen" data-act="hzgo" data-k="en"></sw-kennzahl></div>`;
    const sp = (e) => { const v = this._hzHist(e); return v && v.length > 1 ? `<span slot="verlauf">${this._hzSpark(v, 120, 30)}</span>` : ""; };
    let soc = null; try { const s = E.soc || (this._pv && this._pv().soc_sensor); const st = s && this._hass.states[s]; soc = st && isFinite(parseFloat(st.state)) ? parseFloat(st.state) : null; } catch (_) { soc = null; }
    const akku = N.bc > 50 ? `lädt ${kw(N.bc)} kW` : N.dis > 50 ? `gibt ${kw(N.dis)} kW ab` : "ruht";
    const netz = N.exp > 0 ? ["−" + kw(N.exp), "Einspeisung", "gut"] : [kw(N.imp), N.imp > 0 ? "Bezug" : "ausgeglichen", N.imp > 0 ? "warnung" : "neutral"];
    return `<div class="n2kz">
      <sw-kennzahl titel="Solar jetzt" symbol="pvRoof" art="sonne" wert="${kw(N.pv)}" einheit="kW" tabindex="0" role="button" data-act="hzgo" data-k="en">${sp(E.ent && E.ent.pv)}</sw-kennzahl>
      <sw-kennzahl titel="Haus" symbol="house" art="info" wert="${kw(N.house)}" einheit="kW" unter="${N.house > 0 ? Math.round(Math.min(100, (N.pv2h + N.b2h) / N.house * 100)) : 100} % aus Solar und Akku" tabindex="0" role="button" data-act="hzgo" data-k="ef"></sw-kennzahl>
      ${soc != null || (E.ent && E.ent.bat) ? `<sw-kennzahl titel="Akku" symbol="battery" art="gut" wert="${soc != null ? num(soc, 0) : "–"}" einheit="${soc != null ? "%" : ""}" unter="${akku}" tabindex="0" role="button" data-act="hzgo" data-k="${this._mdList().some((m) => m.id === "bt") ? "bt" : "en"}"></sw-kennzahl>` : ""}
      <sw-kennzahl titel="Netz" symbol="grid" art="${netz[2]}" wert="${netz[0]}" einheit="kW" unter="${netz[1]}" tabindex="0" role="button" data-act="hzgo" data-k="en"></sw-kennzahl></div>`;
  }
  _n2HPlan(P, tag, list) {
    if (P === undefined) return `<div class="n2leer">Wird zusammengestellt …</div>`;
    if (customElements.get("sw-tagesplan") && P && !P.fehler) {   /* N3.3: Tagesplan-Baustein (Zeitachse breit, Liste schmal) */
      this._n2TP = { ev: P.ereignisse || [], tag, module: list.map((m) => m.id) };
      return `<sw-tagesplan tag="${tag}"></sw-tagesplan>`;
    }
    if (!P || P.fehler) return `<div class="n2leer" title="${esc((P && P.fehler) || "")}">Der Tagesplan ist gerade nicht verfügbar. Er erscheint, sobald Wetter, Solar-Prognose, Tarif oder Wallbox Daten liefern.</div>`;
    const G = { warnung: "shield", laden: "car", abfahrt: "car", akku: "battery", sonne: "sun", preis: "price", wetter: "weather", geraet: "washer", rollladen: "shutter" };
    const jetzt = Date.now(), ev = (P.ereignisse || []).slice(0, 9);
    if (!ev.length) return `<div class="n2leer">${tag ? "Für morgen ist noch nichts geplant." : "Heute ist nichts Besonderes geplant."}</div>`;
    return `<div class="n2pl">${ev.map((e) => {
      const a = new Date(e.start).getTime(), b = e.ende ? new Date(e.ende).getTime() : a, laeuft = a <= jetzt && jetzt <= b && e.ende;
      const tg = new Date(e.start).toDateString() !== new Date(jetzt + tag * 864e5).toDateString() ? (new Date(e.start) > new Date(jetzt) ? "morgen " : "") : "";
      const zeit = tg + (e.ende ? `${this._n2Uhr(e.start)}–${this._n2Uhr(e.ende)}` : this._n2Uhr(e.start));
      const m = list.some((x) => x.id === e.modul) ? e.modul : "";
      return `<button class="n2pr${e.wichtig ? " w" : ""}${laeuft ? " jetzt" : ""}" ${m ? `data-act="hzgo" data-k="${m}"` : ""}><time>${laeuft ? "jetzt" : zeit}</time><span class="s" aria-hidden="true">${this._gx(G[e.art] || "schedule", 26) || ""}</span><span><b>${esc(e.titel)}</b>${e.text ? `<small>${esc(e.text)}</small>` : ""}</span></button>`;
    }).join("")}</div>`;
  }
  _n2HRaeume() {
    let R = []; try { R = this._collect(); } catch (_) { R = []; }
    if (!R.length) return `<div class="n2leer">Noch keine Räume. <button class="lnk" data-act="wz">Einrichten</button></div>`;
    return R.slice(0, 6).map((r) => { let s = null; try { s = this._rkState(r); } catch (_) { s = null; }
      return `<button class="n2rm" data-act="hzgo" data-k="fh" style="--c:${s && s.col ? s.col : "var(--sw-leise)"}"><span aria-hidden="true">${this._gx(s && s.anyOpen ? "windowOpen" : "thermostat", 26)}</span><b>${esc(r.name)}</b><span class="t">${s && s.cur != null ? num(s.cur, 1) + "°" : "–"}</span><small>${s ? esc(s.lab) + (s.ziel != null && !s.anyOpen ? ` · Ziel ${num(s.ziel, 0)}°` : "") : ""}</small></button>`; }).join("");
  }
  _n2HLaeuft(P, list) {
    const jetzt = Date.now(), ev = ((P && P.ereignisse) || []).filter((e) => (/läuft$/.test(e.titel)) || (e.art === "laden" && e.ende && new Date(e.start).getTime() <= jetzt && jetzt <= new Date(e.ende).getTime()));
    if (!ev.length) return `<div class="n2leer">Gerade läuft nichts Besonderes.</div>`;
    const G = { laden: "car", geraet: "washer" };
    return ev.slice(0, 5).map((e) => `<button class="n2rm" ${list.some((x) => x.id === e.modul) ? `data-act="hzgo" data-k="${e.modul}"` : ""}><span aria-hidden="true">${this._gx(G[e.art] || "plug", 26)}</span><b>${esc(e.titel.replace(/ läuft$/, ""))}</b><span class="t"></span><small>${esc(e.art === "laden" ? "lädt" : e.text || "läuft")}</small></button>`).join("");
  }
  _n2HSchnell() {
    let B = []; try { B = this._n2Befehle(); } catch (_) { B = []; }
    const pres = this._pres ? this._pres().mode : "home";
    const want = ["ev_voll", pres === "away" ? "da" : "weg", "ww_jetzt", "ev_sonne"];
    const T = { ev_voll: "Auto voll laden", weg: "Ich bin weg", da: "Ich bin da", ww_jetzt: "Warmwasser jetzt", ev_sonne: "Auto nur Sonne" };
    const tiles = want.map((id) => B.find((c) => c.id === id)).filter(Boolean).map((c) => `<button data-act="n2befehl" data-k="${esc(JSON.stringify({ id: c.id, p: {} }))}">${c.symbol}<span>${T[c.id] || esc(c.titel({}))}</span></button>`);
    tiles.push(`<button data-act="n2suche">${this._gx("chat", 30)}<span>Befehl eingeben …</span></button>`);
    if (this._admin()) tiles.push(`<button data-act="edit">${this._gx("pencil", 30)}<span>Anpassen</span></button>`);
    return `<div class="n2qa">${tiles.join("")}</div>`;
  }
  _n2HWoche() {
    const W = this._n2Lade("woche"), T = (W && W.tage) || [];
    if (W === undefined) return `<div class="n2leer">Wird geladen …</div>`;
    if (!T.length) return `<div class="n2leer">Noch keine Tageswerte – das Energiebuch zählt, sobald Solar, Netz und Akku unter Haus → Energiequellen eingerichtet sind.</div>`;
    const rows = T.slice(-7).map((t) => { const v = t.v || {}, quelle = (v.pv || 0) + (v.bat || 0), verbr = quelle + (v.net || 0); return { d: t.d, gen: v.gen || 0, aut: verbr > 0 ? quelle / verbr : 0 }; });
    const mx = Math.max(...rows.map((r) => r.gen), 0.1), heute = new Date().toISOString().slice(0, 10);
    const sum = rows.reduce((a, r) => a + r.gen, 0), aut = rows.length ? rows.reduce((a, r) => a + r.aut, 0) / rows.length : 0;
    return `<div class="n2wo">${rows.map((r) => `<div class="${r.d === heute ? "h" : ""}" title="${num(r.gen, 1)} kWh · Autarkie ${Math.round(r.aut * 100)} %"><i style="height:${Math.max(3, Math.round(r.gen / mx * 84))}px"></i><span>${new Date(r.d + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short" }).slice(0, 2)}</span></div>`).join("")}</div>
      <div class="n2wf"><span>Solar <b>${num(sum, 1)} kWh</b></span><span>Autarkie <b>${Math.round(aut * 100)} %</b></span></div>`;
  }
  /* nach dem Zeichnen: Daten in den Tagesplan-Baustein (Eigenschaften gehen nicht über HTML-Text) */
  _n2HNach() {
    if (this._n2EnNach) this._n2EnNach();   /* N4.1 Energie */
    if (this._n2GsNach) this._n2GsNach();   /* N4.2 Gerätestrom */
    const tp = this.shadowRoot && this.shadowRoot.querySelector("#main sw-tagesplan");
    if (!tp || !this._n2TP) return;
    tp.ereignisse = this._n2TP.ev; tp.module = this._n2TP.module; tp.tag = this._n2TP.tag;
  }
  _n2EnNach() {
    const sr = this.shadowRoot; if (!sr || !this._n2EnD) return;
    const ids = this._mdList().map((m) => m.id);
    sr.querySelectorAll("sw-energie").forEach((el) => { el.daten = this._n2EnD; el.module = ids; el.anordnung = el.hasAttribute("data-wand") ? "wand" : "auto"; });
  }
  _n2GsNach() {
    const sr = this.shadowRoot; if (!sr || !this._n2GsD) return;
    const ids = this._mdList().map((m) => m.id);
    sr.querySelectorAll("sw-geraete").forEach((el) => { el.daten = this._n2GsD; el.module = ids; el.anordnung = el.hasAttribute("data-wand") ? "wand" : "auto"; });
  }
  /* ================= next2 N4.15: Addon-Vertrag für die Schablone =================
     Ein Addon liefert in seiner Definition `schablone(p, m)` und bekommt dafür die Seitenhülle vom Host:
       { symbol, titel, satz, bilanz: [{titel, wert, einheit, art, vergleich}], steuerung?: html, body: html, details?: html,
         verbunden?: [[modulId, symbol, text]], tipp?: text, einstellungen?: "<adxa-Aktion>" }
     Einstellungen öffnen im gemeinsamen Blatt (Modal-Typ „adx“ des Addons). Ohne next2 (oder im Tablet-Modus) gilt weiter `page`. Siehe addons/VORLAGE.md. */
  _n2AdOn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  _n2AdAn(id) {
    if (!id || !this._n2AdOn()) return false;
    const m = this._mdList().find((x) => x.id === id), d = m && m.addon ? this._adDef(m.aid || m.id) : null;
    return !!(d && typeof d.schablone === "function");
  }
  /* ================= next2 N5.1: Einstellungen je Benutzer =================
     Beim Start holt das Panel die Werte der angemeldeten Person aus dem Backend (fenster_heizung/n2_user_get).
     Gibt es dort noch nichts, werden die Werte dieses Browsers einmalig hochgeladen. Sonst gelten die Werte aus dem Backend,
     Werte, die nur dieser Browser hat, werden ergänzt. Änderungen gehen gebündelt zurück (n2_user_set).
     Welche Werte zur Person gehören, steht in SW_SYNC (01-symbole.js). */
  _usStart(force) {
    if (!this._hass || !this._hass.callWS) return;
    if (!this._usB) {
      this._usB = true; this._usInfo = { st: "lade" };
      swLS._cb = () => { clearTimeout(this._usT); this._usT = setTimeout(() => this._usFlush(), 1200); };
      document.addEventListener("visibilitychange", () => { if (!document.hidden && this._usInfo && this._usInfo.t0 && Date.now() - this._usInfo.t0 > 60000) this._usStart(true); });
    } else if (!force) return;
    if (this._usBusy) return; this._usBusy = true;
    this._hass.callWS({ type: "fenster_heizung/n2_user_get" }).then((r) => {
      const first = !(this._usInfo && this._usInfo.t0), loc = swLS.snapshot(), remote = r.v || {};
      let st = "abgeglichen", ch = false;
      if (r.neu || !Object.keys(remote).length) {
        st = Object.keys(loc).length ? "hochgeladen" : "leer";
        if (Object.keys(loc).length) { swLS.back({ set: loc, remove: [] }); this._usFlush(); }
      } else {
        ch = swLS.hydrate(remote);
        const extra = Object.fromEntries(Object.entries(loc).filter(([k]) => !(k in remote)));
        if (Object.keys(extra).length) { swLS.back({ set: extra, remove: [] }); this._usFlush(); }
      }
      this._usInfo = { st, n: Math.max(Object.keys(remote).length, Object.keys(loc).length), t: r.t || 0, t0: Date.now() };
      if (ch && !this._modal) this._render(); else if (ch || (this._stOpen && !first)) this._render();
    }).catch(() => { this._usInfo = { st: "offline", n: 0, t: 0, t0: 0 }; }).finally(() => { this._usBusy = false; });
  }
  /* ================= next2 N5.3: Einstellungen am Ort =================
     Jedes Modul der Schablone hat ein Einstellungen-Blatt: Hat es eigene Einstellungen, ist das ihr Blatt; sonst zeigt das
     gemeinsame Modul-Blatt (msset) Status, Ein/Aus und die Haus-Werte, die das Modul nutzt. Das zentrale Menü
     (Einstellungen › Module) öffnet genau dasselbe Blatt – es gibt eine Fassung jeder Einstellung. */
  static N2_MS_HAUS = { lu: ["aussen"], rb: ["wind", "aussen"], wp: ["aussen", "preis"], ga: ["wetter", "aussen"], pl: ["pv", "preis"], bt: ["preis", "batterie"], wa: [], mk: [] };
  /* Module ohne eigenes Blatt: der Knopf „Einstellungen“ im Seitenkopf öffnet das gemeinsame Blatt */
  _n2MsAttach() {
    const sr = this.shadowRoot, adm = this._admin();
    if (!sr || !adm) return;
    sr.querySelectorAll("sw-modulseite[modul]").forEach((n) => {
      const id = n.getAttribute("modul");
      if (n.hasAttribute("einstellungen") || !(id in this.constructor.N2_MS_HAUS)) return;
      n.dataset.n2act = "msxopen"; n.dataset.k = id; n.setAttribute("einstellungen", "");
    });
  }
  /* ================= next2 N5.4: Einrichtung I – Sensor-Vorschläge je Rolle =================
     Zu jeder Rolle (Solar, Netz, Haus, Batterie, Ladestand, Außentemperatur, Wind) gibt es einen Steckbrief aus Einheit,
     Geräteklasse, Name und bekannten Integrationen. Daraus entsteht je Auswahlfeld ein Vorschlag mit Sicherheit:
     „sicher“ (ein klarer Treffer), „zwei Kandidaten“ (zwei liegen gleichauf) oder „bitte prüfen“ (nichts passt eindeutig). */
  static N2_SV = {
    pv: { t: "Solar-Leistung", unit: /^k?W$/, dc: ["power"], name: /solar|pv\b|pv_|photovolt|erzeug|wechselrichter|inverter|dach|generat/i, plat: /fronius|solaredge|sma|kostal|huawei|enphase|growatt|goodwe|victron|solax|sungrow|apsystems|hoymiles|opendtu|ahoy|envertech|sofar|solis/i, not: /energie|ertrag|tages|gesamt|total|today|yield|netz|grid|batter|akku|speicher|prognose|forecast/i },
    pv2: { t: "Zweite Solaranlage", unit: /^k?W$/, dc: ["power"], name: /balkon|zweite|mini|bkw|garage|carport|hoymiles|opendtu|ahoy/i, plat: /hoymiles|opendtu|ahoy|apsystems|envertech/i, not: /energie|ertrag|tages|gesamt|total|today|yield|netz|grid|batter|akku|speicher|prognose|forecast/i },
    grid: { t: "Netz-Sensor", unit: /^k?W$/, dc: ["power"], name: /netz|grid|zähler|zaehler|smart.?meter|bezug|einspeis|meter|\bp1\b|import|export/i, plat: /tibber|shelly|tasmota|iometer|discovergy|homewizard|dsmr|ebz|easymeter|tibber|sma|kostal|fronius|growatt/i, not: /pv|solar|batter|akku|speicher|haus|house|wallbox|auto/i },
    house: { t: "Hausverbrauch", unit: /^k?W$/, dc: ["power"], name: /haus|verbrauch|house|load|consum|gesamt/i, plat: /shelly|sma|tibber|kostal/i, not: /pv|solar|netz|grid|batter|akku|wallbox|auto|prognose/i },
    bat: { t: "Batterie-Leistung", unit: /^k?W$/, dc: ["power"], name: /batter|akku|speicher|zendure|powerwall|sonnen|byd|e3dc|hyper|storage|victron/i, plat: /zendure|sonnen|e3dc|victron|byd|solax|huawei|powerwall|growatt|sma/i, not: /ladestand|soc|energie|pv|solar|netz|grid|auto|fahrzeug|wallbox/i },
    soc: { t: "Batterie-Ladestand", unit: /^%$/, dc: ["battery"], name: /soc|ladestand|state.?of.?charge|batter|akku|speicher/i, plat: /zendure|sonnen|e3dc|victron|byd|solax|huawei|powerwall|growatt|sma/i, not: /auto|fahrzeug|handy|phone|tesla|melder|fenster|tür|tuer|schloss|sensor.*batterie.*(melder|fenster)|thermostat|fernbedienung|tablet|ipad|iphone/i },
    outdoor: { t: "Außentemperatur", unit: /°[CF]/, dc: ["temperature"], name: /außen|aussen|outdoor|outside|draußen|draussen|garten|terrasse|balkon|wetterstation|ecowitt|netatmo/i, plat: /ecowitt|netatmo|ambient|weatherflow|tempest|buienradar|dwd|met|openweather|shelly|zigbee|mqtt/i, not: /wohnzimmer|bad|schlaf|kinder|büro|buero|keller|küche|kueche|flur|raum|room|heiz|vorlauf|rücklauf|ruecklauf|boiler|wasser|pool|kühl|kuehl|gefrier|cpu|server|taupunkt|gefühlt|feels|dew/i },
    wind: { t: "Wind", unit: /^(km\/h|m\/s|mph|kn)$/i, dc: ["wind_speed"], name: /wind|böe|boe|gust|sturm/i, plat: /ecowitt|netatmo|ambient|weatherflow|tempest|buienradar|dwd|openweather/i, not: /richtung|direction|bearing|grad/i },
  };
  /* ================= next2 N5.5: Einrichtung II =================
     Oben im Blatt „Haus › Energiequellen“: ein Fluss-Bild, das mit jeder gewählten Quelle wächst, die Vorzeichen-Prüfung
     mit Live-Werten und die Module, die diese Quellen brauchen („N Module warten“). Alles aktualisiert sich alle drei
     Sekunden, ohne die Felder darunter neu zu zeichnen. */
  static N2_ES_MODULE = [["en", "Energie-Übersicht", 3, ["pv", "grid"]], ["gs", "Gerätestrom", 4, ["pv", "grid"]], ["ev", "Elektroauto & Wallbox", 8, ["pv", "grid"]], ["bt", "Batteriespeicher-Planung", 13, ["bat"]], ["sp", "Solar-Prognose", 16, ["pv"]], ["ef", "Hausfluss", 19, ["any"]]];
  static N2_ES_FEHLT = { pv: "Solar", grid: "Netz", bat: "Batterie", any: "eine Quelle" };
  /* ================= next2 N6.4b: Neuzeichnen nur, wenn sich etwas Gelesenes geändert hat =================
     Home Assistant reicht bei jeder Änderung irgendeines Sensors ein neues hass herein – oft mehrmals pro Sekunde. Bisher baute
     das jedes Mal die ganze Seite neu. Jetzt merkt sich jedes Zeichnen, welche Einträge aus hass.states es gelesen hat
     (Hülle um states, _lesWrap). Bei der nächsten Aktualisierung wird nur neu gezeichnet, wenn sich einer davon geändert hat
     (Home Assistant behält für unveränderte Sensoren dasselbe Objekt) oder sich Benutzer, Thema, Sprache oder die Register
     ändern. Listet das Zeichnen alle Sensoren auf (automatische Suche nach Wetter, Außentemperatur, Personen …), liest es die
     Treffer danach einzeln – die zählen dann mit; dazu wird neu gezeichnet, sobald ein Sensor hinzukommt oder wegfällt. Sicherheitsnetz:
     spätestens nach 30 Sekunden wird trotzdem neu gezeichnet (Uhrzeiten, „seit … Min.“). */
  _lesWrap(h) {
    if (!h || !h.states || typeof h.states !== "object") return h;
    const m = this._lesP || (this._lesP = new WeakMap());
    let p = m.get(h.states);
    if (!p) {
      const self = this;
      p = new Proxy(h.states, {
        get(t, k) { const r = self._lesRec; if (r && typeof k === "string") r.add(k); return t[k]; },
        has(t, k) { const r = self._lesRec; if (r && typeof k === "string") r.add(k); return k in t; },
        ownKeys(t) { if (self._lesRec) self._lesAlle = true; return Reflect.ownKeys(t); },
      });
      m.set(h.states, p);
    }
    return { ...h, states: p };
  }
  _lesNoetig(alt, neu) {
    if (!alt || !neu || !this._lesSet || !this._lesSet.size) return true;
    if (Date.now() - (this._lesT || 0) > 30000) return true;
    for (const k of ["user", "themes", "selectedTheme", "language", "locale", "entities", "devices", "areas", "config"]) if (alt[k] !== neu[k]) return true;
    const a = alt.states, n = neu.states;
    if (a === n) return false;
    for (const id of this._lesSet) if (a[id] !== n[id]) return true;
    if (this._lesAlleZuletzt) {   /* aufgelistet: neu zeichnen, wenn ein Sensor hinzukam oder wegfiel */
      const ka = Object.keys(a), kn = Object.keys(n);
      if (ka.length !== kn.length) return true;
      for (const k of kn) if (!(k in a)) return true;
    }
    return false;
  }
  _render() {
    const oben = !this._lesRec;
    if (oben) { this._lesRec = new Set(); this._lesAlle = false; }
    try { return this._renderJetzt(); } finally {
      if (oben) { this._lesSet = this._lesRec; this._lesAlleZuletzt = this._lesAlle; this._lesRec = null; this._lesT = Date.now(); }
    }
  }
  /* Suche über alle Sensoren (z. B. „welche sind Batterien?“): Ergebnis gemerkt, bis ein Sensor hinzukommt oder wegfällt
     (höchstens 30 s). Die Suche selbst zählt nicht als „gelesen“ – nur die Treffer, wenn der Aufrufer sie danach liest. */
  _n2Finde(name, pruef) {
    const st = this._hass && this._hass.states; if (!st) return [];
    const C = this._findeC || (this._findeC = {}), c = C[name], jetzt = Date.now();
    const r = this._lesRec; if (r) this._lesAlle = true;
    if (c && c.gen === (this._keyGen || 0) && jetzt - c.t < 30000) return c.ids;
    this._lesRec = null;
    try { const ids = Object.keys(st).filter((id) => pruef(id, st[id])); C[name] = { gen: this._keyGen || 0, t: jetzt, ids }; return ids; } finally { this._lesRec = r; }
  }
  _schluesselAnders(a, n) {
    if (!a || !n) return true; if (a === n) return false;
    const ka = Object.keys(a), kn = Object.keys(n); if (ka.length !== kn.length) return true;
    for (const k of kn) if (!(k in a)) return true;
    return false;
  }

  /* ================= next2 N6.7: ruhiges Neuzeichnen (Fehler aus dem Test von 2027.1.1n1) =================
     1. Gleiches Bild nicht neu aufbauen: Ergibt ein Neuzeichnen von #main oder #modal genau denselben Inhalt wie zuletzt (bis auf
        die Kennungen der Farbverläufe, die bei jedem Zeichnen neu vergeben werden), bleibt der alte Inhalt stehen. Das gilt nur, wenn nicht gerade jemand getippt oder
        geklickt hat – dann soll ein Neuzeichnen Eingaben bewusst zurücksetzen dürfen (Abbrechen, Verwerfen).
     2. Seitenposition halten: Beim Neuaufbau sind die Lit-Bausteine (<sw-modulseite> …) einen Augenblick leer. Die Seite wurde
        dadurch kurz niedrig, Safari schob sie nach oben, und das Zurückscrollen kam zu früh. Jetzt behält #main seine Höhe, bis
        die Bausteine gezeichnet sind; danach geht es an die alte Stelle zurück. */
  _n2Gleich(box) {
    if (!box || box.__swGleich) return;
    const d = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML"), self = this;
    const N = (x) => x.replace(/(\bid="|url\(#|href="#)[^")]*/g, "$1");   /* Kennungen der Farbverläufe zählen bei jedem Zeichnen weiter */
    let alt = null;
    box.__swGleich = true;
    Object.defineProperty(box, "innerHTML", { configurable: true, get() { return d.get.call(this); },
      set(v) {
        const n = typeof v === "string" ? N(v) : null;
        if (n !== null && n === alt && this.firstChild && !self._n2Hand()) {
          const m = globalThis.swNext2 && globalThis.swNext2.messung; if (m) m.gleich = (m.gleich || 0) + 1;
          return;
        }
        d.set.call(this, v); alt = n;
      } });
  }
  _n2Hand() { return performance.now() - (this._n2HandT || -1e9) < 800; }
  _n2Halt(main, sc, sy) {
    const tok = (this._n2HaltN = (this._n2HaltN || 0) + 1);
    const lit = [...main.querySelectorAll("*")].filter((n) => n.localName.includes("-") && n.updateComplete && !n.hasUpdated);
    const los = () => {
      if (this._n2HaltN !== tok) return;
      if (sc && sy > 0 && Math.abs(sc.scrollTop - sy) > 2) { try { sc.scrollTop = Math.min(sy, Math.max(0, sc.scrollHeight - sc.clientHeight)); } catch (_) { /* egal */ } }
      main.style.minHeight = "";
    };
    const frist = new Promise((ok) => setTimeout(ok, 1500));   /* Sicherheitsnetz: ein Baustein, der nie fertig meldet, hält die Höhe nicht fest */
    Promise.race([Promise.all(lit.map((n) => n.updateComplete.catch(() => true))), frist]).then(() => requestAnimationFrame(los), los);
  }
  /* ================= next2 N6.7c: Handy – Modul wechseln und „Fertig“ =================
     Auf Modulseiten der Schablone steht am Handy nur die schmale Kopfzeile, das Karussell fehlt dort. Der Titel ist deshalb
     ein Knopf (▾) und öffnet die Modulauswahl als Blatt von unten: Heute, Favoriten, alle Module, dazu die Suche.
     Beim Anpassen blendet der Handy-Kopf seine Knöpfe aus, auch „Fertig“. Dafür steht unten eine feste Leiste. */
  _n2MwKnopf(an) {
    const br = this.shadowRoot && this.shadowRoot.querySelector("#main .bar .brand"); if (!br) return;
    const alt = br.querySelector(":scope > .n2mwb");
    if (!an) { if (alt) alt.remove(); return; }
    if (alt) return;
    const b = document.createElement("button"); b.className = "n2mwb"; b.type = "button"; b.dataset.act = "n2mw";
    b.setAttribute("aria-label", "Modul wechseln"); b.setAttribute("aria-haspopup", "dialog");
    b.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    br.appendChild(b);
  }
  /* ================= next2 N7: „Heute entschieden“, „Warum?“ und „Rückgängig“ =================
     Das Haus erklärt, was es von selbst geschaltet hat. Quelle ist das Kern-Protokoll (kern/protokoll.py) über das Abo
     „protokoll“ (heute) und protokoll_get (Verlauf, 30 Tage). Lesen dürfen alle, zurücknehmen nur Administratoren –
     geprüft wird das im Backend, die Oberfläche blendet den Knopf nur aus. */
  static N2PE = { fh: ["radiator", "Heizung"], ww: ["boiler", "Warmwasser"], ev: ["car", "E-Auto"] };
  _n2PeAbo() {
    const D = globalThis.swNext2 && globalThis.swNext2.daten; if (!D || this._n2PeAb) return;
    this._n2PeAb = D.abo("protokoll", () => {
      this._n2PeD = D.stand("protokoll").wert || null;
      if (this._n2PeB) this._n2PeNeu();
      if (["st", "fh", "ww", "ev"].includes(this._mdActive()) && !this._modal) this._render();
    });
    this._n2PeD = D.stand("protokoll").wert || null;
  }
  _n2PeHeute(m) {
    this._n2PeAbo();
    const heute = new Date().toDateString(), an = this._mdList().map((x) => x.id);
    return ((this._n2PeD && this._n2PeD.heute) || []).filter((e) => new Date(e.t * 1000).toDateString() === heute && (m ? e.m === m : an.includes(e.m)));
  }
  /* Zahl und Einheit nicht trennen („21 °C“) */
  _n2PeTxt(t) { return esc(t || "").replace(/(\d) (°C|kW|W|%|A|Uhr|Min\.)/g, "$1\u00a0$2"); }
  _n2PeUhr(t) { const d = new Date(t * 1000); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; }
  /* Schaltet der Heizplan mehrere Räume zur selben Zeit, ist das auf der Startseite eine Zeile */
  _n2PeBuendel(L) {
    const out = [], plan = (e) => e.m === "fh" && e.a === "plan" && !e.weg;
    for (let i = 0; i < L.length; i++) {
      let j = i; while (plan(L[i]) && j + 1 < L.length && plan(L[j + 1]) && Math.abs(L[j + 1].t - L[i].t) < 120) j++;
      if (j - i < 2) { out.push(L[i]); continue; }
      const G = L.slice(i, j + 1), runter = G.filter((e) => /abgesenkt/.test(e.titel)).length;
      out.push({ ...L[i], id: 0, titel: `${G.length} Räume ${runter === G.length ? "abgesenkt" : runter ? "umgestellt" : "wärmer gestellt"}`, viele: true }); i = j;
    }
    return out;
  }
  _n2PeZeile(e) {
    const [sym] = this.constructor.N2PE[e.m] || ["schedule"], unter = e.weg ? `zurückgenommen von ${esc(e.weg.wer)}, ${this._n2PeUhr(e.weg.t)}` : this._n2PeTxt(e.unter);
    return `<button class="n2pez${e.weg ? " weg" : ""}" data-act="${e.viele ? "n2pev" : "n2pew"}" data-k="${e.viele ? e.m : e.id}"><time>${this._n2PeUhr(e.t)}</time><span class="s" style="--f:var(--sw-modul-${e.m})" aria-hidden="true">${this._gx(sym, 26) || ""}</span><span class="x"><b>${this._n2PeTxt(e.titel)}</b><small>${unter}</small></span><em>${e.viele ? "Ansehen" : "Warum?"}</em></button>`;
  }
  _n2PeKarte() { const L = this._n2PeBuendel(this._n2PeHeute()); return L.length ? `<div class="n2pel">${L.slice(0, 4).map((e) => this._n2PeZeile(e)).join("")}</div>` : ""; }
  /* ================= next2 N4.15: Modul 23 Musik in der Schablone =================
     Bisher nur im Tablet-Modus, jetzt auch als Seite der Schablone (In Entwicklung, v0.1). Bilanz: Musik-Kern, Lautsprecher, AirPlay,
     Stand; Einstellungen im gemeinsamen Modul-Blatt. */
  _n2MkAn() { return this._n2AdOn(); }
  /* ================= Tablet-Modus (3.0.2.12) =================
     Eine eigene Oberfläche für Wandtablets: große Bedienflächen, untere Knopfleiste, Ruhemodus, PIN für die Einstellungen.
     Was zum Gerät gehört (an/aus, Kennung) liegt im Browser, alles andere pro Tablet im Home Assistant (tablet.py). */
  _tmId() {
    try {
      let i = swLS.getItem("fh_tm_id");
      if (!/^[a-z0-9]{6,20}$/.test(i || "")) { i = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join(""); swLS.setItem("fh_tm_id", i); }
      return i;
    } catch (_) { return this._tmMem || (this._tmMem = Math.random().toString(36).slice(2, 10).padEnd(8, "x")); }
  }
  _tmKind() {
    const ua = navigator.userAgent || "", fully = /FullyKiosk|Fully\//i.test(ua) || !!window.fully, app = /HomeAssistant/i.test(ua);
    const os = /Silk|KFA|KFT|Fire/i.test(ua) ? "Fire OS" : /Android/i.test(ua) ? "Android" : /iPad|iPhone/i.test(ua) || (/Mac/i.test(ua) && navigator.maxTouchPoints > 1) ? "iPadOS/iOS" : "";
    return { kind: fully ? "fully" : app ? "app" : "browser", label: (fully ? "Fully Kiosk" : app ? "Home-Assistant-App" : "Browser") + (os ? " auf " + os : "") };
  }
  _tmTouch() { try { return window.matchMedia("(pointer:coarse)").matches; } catch (_) { return false; } }
  _tmMode() {
    if (!this._tmUrl) {
      this._tmUrl = true;
      try { const q = new URLSearchParams(location.search).get("tablet"); if (q === "1" || q === "0") swLS.setItem("fh_tm_mode", q === "1" ? "on" : "off"); } catch (_) { /* kein Zugriff */ }
    }
    try { const m = swLS.getItem("fh_tm_mode"); return m === "on" || m === "auto" ? m : "off"; } catch (_) { return "off"; }
  }
  _tmModeSet(m) { try { swLS.setItem("fh_tm_mode", m); } catch (_) { /* privater Modus */ } this._tmSleep = false; this._tmLast = Date.now(); }
  _tmOn() { const m = this._tmMode(); return m === "on" || (m === "auto" && this._tmTouch() && window.innerWidth >= 600); }
  async _tmLoad() {
    if (this._tmBound !== true) { this._tmBound = true; this._tmBind(); }
    const k = this._tmKind();
    try { this._tm = await this._hass.callWS({ type: "fenster_heizung/tm_hello", tid: this._tmId(), name: k.kind === "fully" ? "Fully-Tablet" : "Tablet", kind: k.kind, size: `${window.innerWidth}x${window.innerHeight}` }); } catch (_) { this._tm = this._tm || { tablets: [] }; }
  }
  _tmBind() {
    this._tmLast = Date.now();
    const act = (e) => {
      this._tmLast = Date.now(); this._tmHomed = false;
      if (this._tmSleep) { e.stopPropagation(); e.preventDefault(); this._tmGuard = Date.now() + 500; this._tmWake(); }
    };
    ["pointerdown", "touchstart", "keydown"].forEach((ev) => this.addEventListener(ev, act, { capture: true, passive: false }));
    this.addEventListener("click", (e) => { if (this._tmSleep || Date.now() < (this._tmGuard || 0)) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  _tmTick() {
    if (!this._hass || !this._tmOn()) return;
    if (this._mqTbTick) this._mqTbTick();  /* Sponsor-Max-Extras: Wand-Tablet (Zustand, Nacht, Alarm, Einbrennschutz) */
    const sr = this.shadowRoot, c = this._tmC(), d = new Date(), idle = Date.now() - (this._tmLast || Date.now());
    sr.querySelectorAll("[data-tmclk]").forEach((e) => { e.textContent = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); });
    sr.querySelectorAll("[data-tmdate]").forEach((e) => { e.textContent = d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }); });
    const mo = c.motion && this._hass.states[c.motion] ? this._hass.states[c.motion].state : "";
    const moved = mo === "on" && this._tmMo !== "on"; this._tmMo = mo;
    if (c.wake_warn && this._wxAlarmTick && this._pollN % 5 === 0) this._wxAlarmTick();  /* Modul 9: Unwetter-Alarm ab eingestellter Stufe */
    const wk = c.wake_warn ? this._tmWarnKey() : "", newWarn = wk && wk !== this._tmWk; this._tmWk = wk;
    if (this._tmSleep) { if (moved || newWarn) this._tmWake(); return; }
    if (newWarn && !this._modal) { this._tmView = "st"; this._tmLast = Date.now(); this._render(); return; }
    if (c.sleep && idle >= c.sleep * 60000) { this._tmSleep = true; this._modal = null; this._renderModal(); this._render(); return; }
    if (c.idle_home && idle >= c.idle_home * 60000 && !this._tmHomed) { this._tmHomed = true; this._tm2Unl = 0; this._loOpen = false; const full = ((!!this._evWallFull || !!this._tm2AbFull)) && !this._modal; if (full) this._tm2FullOff(); const paged = full || Object.values(this._tmPg || {}).some(Boolean) || Object.keys(this._tm2T || {}).length > 0; if (!this._modal) { this._tmPg = {}; this._tm2T = {}; } if ((this._tmV() !== this._tmHome() || paged) && !this._modal) { this._tmView = this._tmHome(); this._render(); } }
  }
  /* Hinweis und Knopf in der normalen Ansicht */
  _tmBtn() { return window.innerWidth >= 600 ? `<button class="pillbtn" data-act="tmopen" aria-label="Tablet-Modus">${ic("tablet", 16)}<span class="bl">Tablet-Modus</span></button>` : ""; }
  _tmHint() {
    let no = false; try { no = swLS.getItem("fh_tm_nohint") === "1"; } catch (_) { /* egal */ }
    if (no || this._tmHintHide || this._tmMode() !== "off" || !this._tmTouch() || window.innerWidth < 600) return "";
    return `<div class="tmbn">${ic("tablet", 26)}<div class="tmbt"><b>Dieses Gerät sieht aus wie ein Tablet.</b><span>Tablet-Modus einschalten? Große Bedienflächen, untere Leiste, Ruhemodus.</span></div><button class="pillbtn pri" data-act="tmstart">Einschalten</button><button class="pillbtn" data-act="tmno">Nicht mehr fragen</button></div>`;
  }
  static TM2_N = { mk: "Musik", fh: "Heizung", ww: "Wasser", en: "Energie", gs: "Geräte", ev: "E-Auto", wx: "Wetter", sf: "Melder", dt: "Tarif", wa: "Wartung", sp: "Prognose", mu: "Müll", li: "Licht", ef: "Hausfluss", gr: "Grundriss", abrechnung: "Abrechnung", saugroboter: "Sauger" };
  /* ================= Tablet-Startseite · Farb-Kacheln (Variante A „Szene + Daten“, Konzept „Tablet-Startseite: mehr Farbe“) =================
     Nur im Tablet-Modus. Die Handy-Startseite bleibt unverändert.
     Jede Modulkachel: Szene oben (Symbol auf Farbverlauf in der Modulfarbe, Welle zum Inhalt), großer Wert, Zeile darunter,
     Mini-Grafik (Balken bei Anteilen, Verlauf der letzten 24 Stunden sonst) und ein Leuchtstrich unten. Der Zustand (gut, aktiv,
     Hinweis, Warnung) steht als Punkt in der Szene und als Farbe der Zeile. Räume oben färben sich nach Temperatur (_tm2TC),
     Hinweise zeigen bei amtlichen Warnungen die Restzeit. Hochkant und auf kleinen Bildschirmen bleibt die Kachel kompakt. */
  static TM2_COL = {
    mx: ["#f5b942", "#a855f7"], gr: ["#14b8a6", "#0ea5e9"], fh: ["#fb923c", "#ef4444"], ww: ["#fb7185", "#f97316"], en: ["#facc15", "#22c55e"],
    gs: ["#22c55e", "#14b8a6"], lu: ["#38bdf8", "#6366f1"], rb: ["#a78bfa", "#ec4899"], ev: ["#34d399", "#06b6d4"], wx: ["#3b82f6", "#06b6d4"],
    sf: ["#f87171", "#f59e0b"], mu: ["#84cc16", "#eab308"], li: ["#fbbf24", "#f472b6"], ef: ["#2dd4bf", "#6366f1"], dt: ["#f59e0b", "#ef4444"],
    wa: ["#94a3b8", "#6366f1"], sp: ["#fde047", "#fb923c"], mk: ["#ec4899", "#8b5cf6"], ga: ["#4ade80", "#16a34a"], pl: ["#22d3ee", "#3b82f6"],
    bt: ["#a3e635", "#22c55e"], wp: ["#f97316", "#e11d48"], abrechnung: ["#94a3b8", "#14b8a6"], saugroboter: ["#818cf8", "#14b8a6"],
  };
  static TM2_PAL = [["#14b8a6", "#0ea5e9"], ["#a78bfa", "#ec4899"], ["#fb923c", "#ef4444"], ["#22c55e", "#14b8a6"], ["#38bdf8", "#6366f1"], ["#facc15", "#f97316"], ["#f472b6", "#a855f7"], ["#34d399", "#3b82f6"]];
  static TM2_WAVE = ["M0 13Q20 2 42 10T100 7V20H0Z", "M0 8Q25 17 50 9T100 12V20H0Z", "M0 11Q30 3 55 11T100 5V20H0Z"];
  /* ================= Tablet-Modus · Stufe 2: gemeinsames für Modulseiten ohne Scrollen =================
     Reiter in der Kopfzeile, Inhalt füllt genau die Resthöhe. Modul 1 (hier), 2 (12d4), 3 (12d5), 4 (12d6), 19 (12d7), 8 (12d8) sowie 14 und 16 (12d9).
     Anzeigen geht immer. Einstellungen ändern fragt nach der PIN, wenn das Tablet eine hat (2 Minuten frei). */
  static TM2_TABS = { mk: [["now", "Jetzt"], ["pre", "Vorschau"], ["plan", "Fahrplan"]], fh: [["rooms", "Räume"], ["stats", "Statistik"]], ww: [["now", "Jetzt"], ["times", "Zeiten"], ["hist", "Verlauf"]],
    en: [["now", "Jetzt"], ["hist", "Verlauf"], ["cost", "Kosten"]], gs: [["dev", "Geräte"], ["win", "Startfenster"], ["stats", "Statistik"]], ef: [["now", "Jetzt"], ["strom", "Strom"]],
    ev: [["load", "Laden"], ["plan", "Planung"], ["stat", "Statistik"]], dt: [["price", "Preise"], ["dev", "Geräte"], ["check", "Tarif-Check"]], sp: [["now", "Prognose"], ["acc", "Treffsicherheit"], ["sites", "Anlagen"]],
    wx: [["now", "Jetzt"], ["h48", "48 Stunden"], ["map", "Karte"]], sf: [["ov", "Übersicht"], ["me", "Melder"], ["pl", "Grundriss"]], mu: [["now", "Abholung"], ["cal", "Kalender"], ["home", "Haushalt"]],
    li: [["rooms", "Räume"], ["map", "Lichtkarte"], ["scn", "Szenen"]], wa: [["dates", "Termine"], ["year", "Jahr"], ["done", "Erledigt"]], abrechnung: [["sp", "Sparten"], ["rd", "Zähler"], ["pay", "Abschläge"]],
    lu: [["now", "Jetzt"], ["pre", "Vorschau"], ["plan", "Fahrplan"]], rb: [["now", "Jetzt"], ["pre", "Vorschau"], ["plan", "Fahrplan"]], wp: [["now", "Jetzt"], ["pre", "Vorschau"], ["plan", "Fahrplan"]], pl: [["now", "Jetzt"], ["pre", "Vorschau"], ["plan", "Fahrplan"]], bt: [["now", "Jetzt"], ["pre", "Vorschau"], ["plan", "Fahrplan"]], ga: [["pre", "Vorschau"], ["plan", "Fahrplan"]], gr: [["map", "Wärmekarte"]], mx: [["now", "Jetzt"], ["heat", "Heizung & Klima"], ["calc", "Rechner & Beta"]] };
  /* ================= Tablet-Modus · Stufe 4: Modul 8 E-Auto ohne Scrollen =================
     Reiter Laden (Carport, Überschuss, Modus, Schnellstart), Planung (Plan für 24 Stunden und vier Werte) und Statistik.
     Laden und Schnellstart gehen wie bisher ohne PIN. Fahrzeuge, Wallbox und Ladungen öffnen nach der PIN die ganze Seite. */
  _tm2Shows(id) { return !!(this._tmOn && this._tmOn() && true && !this._tmSleep && this._tmV() === id); }
  /* ================= Tablet-Modus · Stufe 6: Abrechnungen (Modul 20) ohne Scrollen (2026.11.5b14) =================
     Reiter Sparten (je Vertrag eine Karte mit Hochrechnung, Abschlag und Fortschritt; unten, was zu tun ist), Zähler (großer Ziffernblock
     mit sofortiger Prüfung) und Abschläge (Empfehlung je Sparte, Kosten gegen gezahlte Abschläge als Kurve).
     Beträge stehen erst nach dem Antippen von „Beträge zeigen“ da (2 Minuten). Zählerstände eintragen geht ohne PIN,
     Verträge, Rechnungen, Fahrtkosten und Vorräte öffnen nach der PIN die ganze Seite des Moduls. Die Daten holt die Seite selbst über das Addon. */
  static TM2_AB_SP = { strom: ["Strom", "energy", "#fbbf24", "kWh"], gas: ["Gas", "flame", "#fb923c", "kWh"], wasser: ["Wasser", "drop", "#38bdf8", "m³"], einspeisung: ["Einspeisung", "sun", "#34d399", "kWh"] };
  /* ================= Tablet-Modus · Stufe 7 (2026.11.5b15) =================
     Module in Entwicklung (5 Lüftung, 6 Rollläden, 7 Wärmepumpe, 10 Garten, 12 Pool, 13 Batterie) mit den Reitern „Jetzt“, „Vorschau“
     (Bild mit Zahlen zum Antippen) und „Fahrplan“, dazu Modul 0 · Haus & Grundriss als Wärmekarte. Alles ohne Scrollen. */
  static TM2_CS = {
    lu: { P: () => LU_PINS, S: () => LU_STEPS, I: () => LU_IDEAS, O: () => LU_OPEN, N: "Lüftung & Raumluft" },
    rb: { P: () => RB_PINS, S: () => RB_STEPS, I: () => RB_IDEAS, O: () => RB_OPEN, N: "Rollläden & Beschattung" },
    wp: { P: () => WP_PINS, S: () => WP_STEPS, I: () => WP_IDEAS, O: () => WP_OPEN, N: "Wärmepumpe" },
    pl: { P: () => PL_PINS, S: () => PL_STEPS, I: () => PL_IDEAS, O: () => PL_OPEN, N: "Pool & Sauna" },
    bt: { P: () => BT_PINS, S: () => BT_STEPS, I: () => BT_IDEAS, O: () => BT_OPEN, N: "Batteriespeicher-Planung" },
    mk: { P: () => MK_PINS, S: () => MK_STEPS, I: () => MK_IDEAS, O: () => MK_OPEN, N: "Musik" }
  };
  /* ================= Sponsor-Bereich (3.0.2.13) =================
     Die Integration bleibt kostenlos. Mit einem Sponsor-Schlüssel gibt es Schönes obendrauf: Abzeichen, Farbverläufe,
     Uhr-Stile und Vorabversionen. Der Schlüssel wird im Backend geprüft (sponsor.py). Wer den privaten Schlüssel
     eingetragen hat, sieht zusätzlich die Verwaltung der Sponsoren. */
  async _spnLoad() {
    try { this._spnD = await this._hass.callWS({ type: "fenster_heizung/spn_get" }); } catch (_) { this._spnD = null; }
  }
  _spnS() { return this._spnD || { url: "https://github.com/sponsors/Maddog3010", state: "none", active: false, name: "", bis: "", prefs: { badge: true, grad: "none", clock: "standard", early: false }, saved_prefs: { badge: true, grad: "none", clock: "standard", early: false }, manage: false }; }
  _spnP() { return this._spnS().prefs; }
  /* Aussehen: Verlauf im Kopf (Klasse am Panel, das CSS steht in den Stilen) */
  _spnApply() {
    const g = this._spnP().grad, cl = this.classList;
    ["meer", "abend", "polar", "glut"].forEach((k) => cl.toggle("spg-" + k, g === k));
  }
  _spnBtn() {
    const s = this._spnS(), adm = this._admin();
    if (s.active && s.prefs.badge) { const gold = s.tier === "max" && s.prefs.badge_style !== "heart", lab = s.prefs.name_head && s.name && s.state !== "dev" ? "Hallo " + s.name.split(" ")[0] : gold ? "Max" : "Sponsor";
      return `<button class="pillbtn spnb on ${gold ? "gold" : ""}" data-act="${this._mxHeadOn() ? "lgxmxopen" : "spnopen"}" aria-label="${this._mxHeadOn() ? "Max-Cockpit" : "Sponsor-Lounge"}" title="${esc(s.name ? "Danke, " + s.name : "Sponsor")}">${gold ? `<span class="spnstar">★</span>` : s.prefs.badge_style === "sun" ? `<span class="spnstar sun">☀</span>` : s.prefs.badge_style === "snow" ? `<span class="spnstar snow">❄</span>` : ic("heart", 15)}<span class="bl">${esc(lab)}</span>${this._supS().unread ? `<i class="supdot hd" aria-label="Neue Antwort im Support-Tickets"></i>` : ""}</button>`; }
    if (!adm) return "";
    return `<button class="pillbtn spnb" data-act="spnopen" aria-label="Sponsor-Lounge" title="Sponsor werden oder Schlüssel eingeben">${ic("heart", 15)}<span class="bl">Sponsor</span></button>`;
  }
  /* ================= Support als Ticket-System (ersetzt den Chat) =================
     Ein Ticket hat Betreff, Art (Frage, Fehler, Wunsch), Verlauf und Status. Es liegt beim Statistik-Worker (support.py);
     Antworten schreibt der Entwickler im Worker-Dashboard, Telegram gibt dort nur einen Hinweis. Vor dem ersten Ticket: Datenschutz-Hinweis. */
  _supS() { return this._supD || { ready: false, tickets: [], msgs: [], privacy: false, unread: 0, solved: 0, access: { active: false, tier: "" }, notify: true }; }
  _supWS(act, extra = {}) {
    return this._hass.callWS({ type: "fenster_heizung/support", act, ...extra }).then((r) => { this._supD = r; return r; });
  }
  _supLoad() { return this._supWS("get").catch(() => null); }
  /* ungelesene Antworten für Kopf und Lounge: beim Start und alle 5 Minuten (lokal, der Abruf beim Worker läuft im Hintergrund der Integration) */
  _supWatch() {
    const chk = () => { const u = this._supS().unread; this._supLoad().then((r) => { if (r && r.unread !== u && !(this._modal && this._modal.type === "sup")) this._render(); }); };
    chk(); clearInterval(this._supW); this._supW = setInterval(() => { if (document.visibilityState === "visible") chk(); }, 300000);
  }
  /* Kontakt-Leiste unter jeder Seite (Start und alle Module): Chat und E-Mail. Wird nach dem Zeichnen angehängt, damit nicht jedes Modul sie einzeln braucht. */
  _kontaktLeiste() { /* Chat und E-Mail stehen jetzt im Kopf (siehe _stoBtn) */ }
  _stsWS(act, extra = {}) {
    return this._hass.callWS({ type: "fenster_heizung/stats", act, ...extra }).then((r) => { this._stsD = r; return r; });
  }
  /* beim Start: Stand laden und – falls noch nie gefragt – das Popup zeigen, sobald nichts anderes offen ist */
  _stsInit() {
    this._stsWS("get").then((r) => { if (r && !r.asked) this._stsTry(0); }).catch(() => { /* Statistik ist optional */ });
  }
  /* ================= Fehler-Statistik Build 1: Fehlerprotokoll (lokal) =================
     Programmfehler aus Backend, Befehlen und Oberfläche – bereinigt, zusammengefasst, 30 Tage. Einstellungen → System → Fehlerprotokoll.
     Die Oberfläche meldet fehlgeschlagene Befehle (Schema-Fehler wie „expected str at 'id'“, unbekannte Befehle, unerwartete Fehler)
     und eigene Anzeigefehler an fenster_heizung/err_report. In Build 1 wird nichts versendet. */
  _errWrap(h) {
    /* 2026.11.4.8: Das hass-Objekt von Home Assistant wird nicht mehr verändert. Vorher legten wir unseren Umschlag direkt um
       dessen callWS; Home Assistant kopiert das Objekt bei jeder Änderung ({ ...hass }), und so konnten sich Umschläge ineinander
       stapeln, bis ein Befehl mit „RangeError: Maximum call stack size exceeded“ endete. Jetzt bekommt nur diese Seite eine
       eigene Kopie mit genau einem Umschlag – egal, wie oft Home Assistant das Objekt neu baut oder wer sonst callWS umlegt. */
    this.constructor._errInst = this;   /* Anzeigefehler meldet immer die zuletzt aktive Seite */
    if (!this.constructor._errHook && typeof window !== "undefined") {
      this.constructor._errHook = true;
      const mine = (s) => /fenster_heizung_static|fenster-heizung-panel/.test(String(s || "")), now = () => this.constructor._errInst;
      window.addEventListener("error", (ev) => { if (mine(ev.filename) || mine(ev.error && ev.error.stack)) now()._errJs(ev.error || ev.message, "Fenster"); });
      window.addEventListener("unhandledrejection", (ev) => { const r = ev.reason; if (r && mine(r.stack)) now()._errJs(r, "Versprechen"); });
    }
    if (!h || typeof h.callWS !== "function") return h;
    const orig = h.callWS.__fhOrig || h.callWS, self = this;
    /* nur eigene Befehle; der Fehler wird unverändert weitergereicht */
    const wrap = function (msg) { return orig.call(this, msg).catch((e) => { try { self._errCmd(msg, e); } catch (_) { /* nie stören */ } throw e; }); };
    Object.defineProperty(wrap, "__fhOrig", { value: orig });
    return { ...h, callWS: wrap };
  }
  /* Fehlgeschlagener Befehl: nur echte Programmfehler – „nicht bereit“, „nicht gefunden“ und Hinweise zur Eingabe
     („invalid_input“, z. B. „mindestens eine Entität wählen“) sind erwartete Antworten */
  _errCmd(msg, e) {
    const type = String((msg && msg.type) || "");
    if (!type.startsWith("fenster_heizung/") || type === "fenster_heizung/err_report" || type === "fenster_heizung/err_list") return;
    const code = String((e && e.code) || "");
    if (!["invalid_format", "unknown_command", "unknown_error", "home_assistant_error"].includes(code)) return;
    this._errSend({ src: "befehl", kind: code, where: type.slice(16), cmd: type, msg: String((e && e.message) || "") });
  }
  _errLoad() { return this._hass.callWS({ type: "fenster_heizung/err_list" }).then((r) => { this._errD = r; return r; }); }
  /* Einmal fragen (Build 2): wer bei der Versions-Statistik mitmacht oder eine Beta nutzt – sobald nichts anderes offen ist */
  _errInit() {
    this._errLoad().then((r) => { const C = (r && r.cfg) || {}; if (!C.asked && (C.stats_on || C.channel === "beta")) this._errTry(0); }).catch(() => { /* älteres Backend */ });
  }
  _feChk(v) {
    if (!v || typeof FE_VER === "undefined" || !FE_VER || v === FE_VER) return;
    this._feNew = v;
    if (this._n2Leise && this._n2Leise() && !this._feVis) {   /* next2 N2.5: lädt beim nächsten Öffnen von selbst neu */
      this._feVis = () => { if (document.visibilityState !== "visible" || !this._feNew) return; const ae = this.shadowRoot && this.shadowRoot.activeElement; if (this._modal || this._edit || (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) return; let d = ""; try { d = sessionStorage.getItem("fh_fe_reload") || ""; } catch (_) { return; } if (d === this._feNew) return; try { sessionStorage.setItem("fh_fe_reload", this._feNew); } catch (_) { return; } location.reload(); };
      document.addEventListener("visibilitychange", this._feVis);
    }
    this._feShow();
    if (this._tmOn && this._tmOn()) this._feAuto(0);
  }
  /* ================= Umfragen =================
     Popup beim Öffnen (nur Administratoren, nie im Tablet-Modus), Karte auf der Startseite, Punkt am Einstellungen-Knopf und
     Liste unter Einstellungen → System → Umfragen. Was gesendet wird und wann das Popup erscheinen darf, entscheidet surveys.py.
     Titel und Texte kommen vom Server und werden immer als reiner Text gezeigt (esc), ohne Links. */
  _umfS() { return this._umfD || { ok: false, on: true, popup: true, surveys: [], prompt: "", mine: 0, version: "", channel: "stable", last_ok: 0, err: "", code: "" }; }
  _umfWS(act, extra = {}) {
    return this._hass.callWS({ type: "fenster_heizung/surveys", act, ...extra }).then((r) => { this._umfD = r; this._umfTs = Date.now(); return r; });
  }
  _umfInit() {
    this._umfWS("get").then((r) => { this._render(); if (r.prompt) setTimeout(() => this._umfTry(0), 6000); }).catch(() => { /* Umfragen sind optional */ });
  }
  /* Stand ab und zu neu holen (lokal, ohne Internet), damit Karte und Punkt auch bei lange offener Seite stimmen */
  _umfFresh() {
    if (!this._admin() || !this._umfTs || Date.now() - this._umfTs < 600000) return;
    this._umfTs = Date.now();
    const sig = (r) => JSON.stringify((r.surveys || []).map((s) => [s.id, s.rev, s.status, s.card])), old = sig(this._umfS());
    this._umfWS("get").then((r) => { if (sig(r) !== old) this._render(); }).catch(() => {});
  }
  _umfOpenList() { return this._umfS().surveys.filter((s) => s.dot); }
  /* ---- Startseite, Kopfzeile, Einstellungen */
  _umfCard() {
    this._umfFresh();
    if (!this._admin() || this._edit) return "";
    const s = this._umfS().surveys.find((x) => x.card);
    if (!s) return "";
    const pend = s.status === "pending", test = s.state === "test" ? "Test · " : "";
    const sub = pend ? "Deine Antwort ist noch nicht angekommen." : `${test}${this._umfCount(s)} · ${this._umfMin(s)}${s.to ? ` · bis ${this._umfDay(s.to)}` : ""}`;
    return `<div class="card umfc"><div class="umfct"><span class="umfci">${ic("poll", 26)}</span><div><b>Umfrage: ${esc(s.title)}</b><span>${sub}</span></div></div>
      <div class="gbtns umfcb"><button class="btn2 pri" data-act="${pend ? "umfsend" : "umfopen1"}" data-id="${s.id}"${s.busy ? " disabled" : ""}>${pend ? "Erneut senden" : "Mitmachen"}</button><button class="btn2" data-act="umfsnooze" data-id="${s.id}">Später</button></div></div>`;
  }
  _umfDot() {
    const main = this.shadowRoot && this.shadowRoot.getElementById("main");
    if (!main) return;
    const on = this._admin() && this._umfOpenList().length > 0;
    main.querySelectorAll('.bar .pillbtn[data-act="mdst"]').forEach((b) => { b.classList.toggle("umfdot", on); b.setAttribute("aria-label", on ? "Einstellungen · Umfrage offen" : "Einstellungen"); });
  }
  /* ================= Sponsor-Lounge (Konzept Sponsor-Bereich 2.0, Stufen S1 + S2) und Sponsor Max 1 =================
     Eigene Seite statt Dialog, erreichbar über das Herz/den Stern im Kopf, die Startseite und die Einstellungen.
     Mit Schlüssel: B1 Begrüßung, B2 Neu für dich, B3 Deine Extras, B4 Mitreden & Abzeichen, ★ Max (Morgen-Briefing,
     Jahres-Poster). Ohne Schlüssel: „Sponsor werden“ (A1–A4). Entwickler und Verwaltung unauffällig ganz unten.
     Grundsatz: Nichts, was frei ist, wird gesperrt. Alle Zahlen kommen aus den eigenen Daten und bleiben im Browser. */
  _lgMax() { const s = this._spnS(); return !!(s.active && s.tier === "max"); }
  /* ================= Sponsor-Lounge 2.0 · Stufe L1: Seiten, Reiter, Max-Cockpit als Reiter =================
     Die Lounge ist keine lange Seite mehr, sondern hat Seiten mit einer Leiste wie die Modulleiste (Start, Neu für dich, Extras,
     Max-Cockpit, Support, Abzeichen & Aussehen, Konto). Mitreden, Erfolge und Meine Bilder kommen mit späteren Stufen (Flag in LG_PG).
     Den Schalter „wie bisher“ und die alte lange Seite gibt es nicht mehr (n76). Der Max-Cockpit-Reiter in der Modulleiste
     ist je Gerät einstellbar (localStorage fh_mxtab: { on, pos }); pos = first | after:<Modul> | end. */
  static LG_PG = [
    ["start", "Start", "Übersicht", "lounge", true], ["neu", "Neu für dich", "Frisch", "beta", true], ["extras", "Extras", "Schalter", "coach", true],
    ["max", "Max-Cockpit", "★ Sponsor Max", "crown", true], ["mitreden", "Mitreden", "Ideen", "vote", true], ["support", "Support", "Fragen", "chat", true],
    ["erfolge", "Erfolge", "Plaketten", "trophy", true], ["look", "Aussehen", "Abzeichen & Stil", "palette2", true], ["bilder", "Meine Bilder", "Poster & Karten", "gallery", true],
    ["konto", "Konto", "Sponsoring", "key", true]];
  /* Max-Cockpit als Reiter in der Modulleiste (je Gerät) */
  _mxTab() { try { const o = JSON.parse(swLS.getItem("fh_mxtab") || "{}"); return { on: !!o.on, pos: typeof o.pos === "string" ? o.pos : "after:st", tile: !!o.tile, dock: !!o.dock, head: !!o.head }; } catch (_) { return { on: false, pos: "after:st", tile: false, dock: false, head: false }; } }
  /* Wo das Cockpit erscheint (je Gerät, nur Max und Entwickler): Reiter, Kachel auf der Startseite, Tablet-Dock, Knopf „Max“ im Kopf */
  _mxOk() { return !!(this._lgMax() || this._spnS().state === "dev"); }
  _mxHeadOn() { return this._mxOk() && this._mxTab().head; }
  /* ---- Rätselketten: Fundstücke an den Orten (n71) ----
     Der Kern sagt, was an einem Ort liegt; die Seite zeigt es nur. Eingefügt wird nach jedem Aufbau, so muss keine Seite etwas wissen. */
  _fundOrt() {
    if (this._stOpen || this._igOpen || this._labOpen) return "";
    if (this._loOpen) return { start: "start", neu: "neu", extras: "extras", support: "support", erfolge: "erfolge", look: "aussehen", bilder: "bilder", konto: "konto", mitreden: "mitreden" }[this._lgPg()] || "";
    return { fh: "m_wp", en: "m_pv", ev: "m_auto", gr: "grundriss" }[this._mdActive && this._mdActive()] || "";
  }
  _fundLoad(ort) {
    const E = this._lgErf;
    if (!ort || !this._hass || !E || !(E.ketten || []).length) return;
    const F = this._fundD || (this._fundD = {}), t = F[ort] || { t: 0, v: [], busy: false };
    F[ort] = t;
    if (t.busy || Date.now() - t.t < 45000) return;
    t.busy = true;
    this._hass.callWS({ type: "fenster_heizung/raetsel_fund", ort }).then((r) => {
      const v = (r && r.funde) || [], neu = JSON.stringify(v) !== JSON.stringify(t.v);
      t.v = v; t.t = Date.now(); t.busy = false;
      if (neu && this._fundOrt() === ort) this._render();
    }).catch(() => { t.t = Date.now(); t.busy = false; });
  }
  _fundApply(sr) {
    try {
      const ort = this._fundOrt(); if (!sr || !ort) return;
      this._fundLoad(ort);
      const t = this._fundD && this._fundD[ort]; if (!t || !t.v.length) return;
      const host = this._loOpen ? sr.querySelector(".lgpg") : sr.getElementById("main"); if (!host || host.querySelector(".lgfund")) return;
      const box = document.createElement("div"); box.className = "lgfund";
      box.innerHTML = t.v.map((f) => this._fundItem(f)).join("") + (this._fundMsg ? `<small class="lgwarn">${esc(this._fundMsg)}</small>` : "");
      host.insertBefore(box, host.firstChild);
    } catch (_) { /* ein Fundstück darf nie die Seite stören */ }
  }
  /* ================= Sponsor-Lounge 2.0 · Gestaltung nach Konzept (Fassung 4) =================
     Am Rechner: links eine gruppierte Leiste (LOUNGE · MITMACHEN · DU) mit Konto-Karte, rechts die Seite mit Brotkrumen und Seitenkopf.
     Am Handy bleiben die Seiten Reiter oben. Start, Extras und Erfolge bekommen die Kachel-Gestaltung aus dem Konzept. */
  static LG_GRP = [["Lounge", ["start", "neu", "extras", "max"]], ["Mitmachen", ["mitreden", "support"]], ["Du", ["erfolge", "look", "bilder", "konto"]]];
  static LG_PGN = { start: "Start", neu: "Neu für dich", extras: "Extras", max: "Max-Cockpit", mitreden: "Mitreden", support: "Support", erfolge: "Erfolge", look: "Abzeichen & Aussehen", bilder: "Meine Bilder", konto: "Konto" };
  /* ================= Sponsor-Lounge als Tablet-Modul (neue Optik, nur Tablet-Modus) =================
     Im Tablet-Modus (_tmOn) und mit freigeschalteter Lounge ersetzt dieser Rahmen die Seitenleiste der Lounge:
     Kopfband in Rosé bis Gold mit Rang, Laufzeit und Neuheiten, darunter die Reiterleiste mit runden Bildern, darunter die Seite.
     Die Seiten selbst sind die der Lounge (gleiche Daten, gleiche Schalter, gleiche Aktionen), nur mit Scheiben statt Symbolen und
     im Glas-Stil der anderen Module. Handy, Rechner und „wie bisher“ bleiben unverändert; ohne Schlüssel bleibt der Sponsor-Bereich wie er ist. */
  static TM2LG_D = { lounge: "heart", heartGem: "heart", beta: "spark", coach: "sliders", crown: "crown", vote: "vote", chat: "chat", trophy: "trophy", palette2: "palette", gallery: "gallery", key: "key",
    bolt: "strom", forecast: "fc", pvRoof: "einsp", house: "house", sun: "sunrise", shield: "shield", thermo: "thermo", humidity: "wasser", euro: "euro", tvset: "tab", hourglass: "hourglass", roadmap: "road", sprout: "sprout", target: "target", link: "link" };
  static TM2LG_XD = { ef: "strom", early: "fc", coach: "einsp", report: "doc", look: "palette", bilder: "gallery", brief: "sunrise", poster: "house", autopilot: "zaehler", waechter: "shield", woche: "fc", heizplan: "thermo", wk: "wasser", hk: "euro", tb: "tab", beta: "beta", supp: "chat", m0: "house" };
  static TM2LG_XC = { ef: "#fbbf24", early: "#60a5fa", coach: "#34d399", report: "#2dd4bf", look: "#e879f9", bilder: "#38bdf8", brief: "#fbbf24", poster: "#f472b6", autopilot: "#2dd4bf", waechter: "#f87171", woche: "#60a5fa", heizplan: "#fb923c", wk: "#38bdf8", hk: "#fbbf24", tb: "#a78bfa", beta: "#34d399", supp: "#38bdf8", m0: "#2dd4bf" };
  _sfDepRows() {
    const H = this._hass, C = this._sfx().cfg;
    return C.depart.ents.map((e) => {
      const s = H.states[e], st = s ? s.state : "unavailable", dom = e.split(".")[0], dc = s ? (s.attributes || {}).device_class : "", open = ["on", "open", "opening", "unlocked"].includes(st);
      const txt = dom === "lock" ? (open ? "entriegelt" : "verriegelt") : dom === "switch" || dom === "light" || dom === "input_boolean" ? (open ? "an" : "aus") : st === "unavailable" || st === "unknown" ? "unbekannt" : open ? "offen" : "zu";
      return { id: e, name: this._wzName(e), open, txt, ico: dom === "lock" ? "lock" : dom === "light" ? "lamp" : dom === "switch" || dom === "input_boolean" ? "energy" : dc === "door" || dc === "garage_door" ? "door" : "windowOpen" };
    });
  }
  _sfStat() {
    const S = this._sfx(), C = S.cfg, l = this._sfList(), al = l.filter((x) => x.alarm), pa = l.filter((x) => x.paused && !x.alarm), act = l.filter((x) => !x.paused), low = act.filter((x) => x.bat != null && x.bat < C.bat.pct), off = act.filter((x) => x.off);
    const due = C.test.on ? act.filter((x) => x.test_due && !x.off) : [], life = act.filter((x) => x.life_days != null && x.life_days <= C.lead), op = this._sfDepRows().filter((x) => x.open), ask = act.filter((x) => x.ask);
    /* Ausgeschaltete Melder (pa) zählen nicht bei Batterie, Erreichbarkeit, Prüfung und Lebensdauer; ein Alarm zählt immer */
    return { S, C, l, al, pa, act, ask, low, off, due, life, op, bad: al.length ? "alarm" : low.length || off.length || due.length || life.length || ask.length ? "warn" : "ok" };
  }
  /* Zeigen und Ziehen im Baukasten (Maus, Finger, Stift) */
  _sfxBind(sr) {
    const pt = (e, svg) => {   /* Build 10: über die Bildschirm-Matrix – der Baukasten kann größer sein als 800 × 480 (Grundstück) */
      const v = svg.viewBox.baseVal, lo = v && v.width ? [Math.max(-50, v.x), Math.max(-50, v.y)] : [0, 0], hi = v && v.width ? [Math.min(1200, v.x + v.width), Math.min(1200, v.y + v.height)] : [800, 480];
      try { const m = svg.getScreenCTM(), q = svg.createSVGPoint(); q.x = e.clientX; q.y = e.clientY; const r = q.matrixTransform(m.inverse()); return [Math.max(lo[0], Math.min(hi[0], r.x)), Math.max(lo[1], Math.min(hi[1], r.y))]; }
      catch (_) { const b = svg.getBoundingClientRect(); return [Math.max(0, Math.min(800, ((e.clientX - b.left) / b.width) * 800)), Math.max(0, Math.min(480, ((e.clientY - b.top) / b.height) * 480))]; }
    };
    const stp = () => (this._grStep ? this._grStep() : 20), g = (v) => Math.round(Math.round(v / stp()) * stp()), g10 = (v) => (stp() <= 10 ? g(v) : Math.round(v / 10) * 10);
    const paint = () => { const svg = sr.querySelector("svg.sfpe"); if (svg && this._sfEd) svg.innerHTML = this._grEditSvg ? this._grEditSvg(this._sfFl()) : this._sfPlanInner(this._sfFl(), true); };
    sr.addEventListener("pointerdown", (e) => {
      const svg = e.target.closest && e.target.closest("svg.sfpe"), ed = this._sfEd; if (!svg || !ed) return;
      e.preventDefault(); if (ed.cal) { const q = pt(e, svg); ed.cal.p = ed.cal.p.length >= 2 ? [] : ed.cal.p; ed.cal.p.push([Math.round(q[0]), Math.round(q[1])]); paint(); if (ed.cal.p.length === 2) { this._modal = { type: "grxcal" }; this._renderModal(); } else this._toast("Jetzt auf das Ende der Strecke tippen"); return; }
      const [x, y] = pt(e, svg), P = ed.plan, fl = this._sfFl(), h = e.target.closest("[data-h]"), el = e.target.closest("[data-id]"), uid = () => "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), tool = ed.tool;
      if (ed.ln && this._grLnTap && !h) { const [lx, ly] = pt(e, svg); e.preventDefault(); if (this._grLnTap(lx, ly)) return; }   /* Leitungsplan: Punkte antippen */
      if (ed.meas && ed.meas.p.length < 2 && !h) { ed.meas.p.push([Math.round(x), Math.round(y)]); e.preventDefault(); this._render(); return; }   /* D8: Maßstab am Hintergrundbild messen */
      this._sfDrag = null; this._sfSnap();
      if (h && ed.sel) { let hk = h.dataset.h; const rm = P.items.find((i) => i.id === ed.sel); if (rm && rm.t === "r" && rm.pts && /^a\d+$/.test(hk)) { const k0 = Number(hk.slice(1)), A = rm.pts[k0], B = rm.pts[(k0 + 1) % rm.pts.length]; if (rm.pts.length < 16) { rm.pts.splice(k0 + 1, 0, [Math.round((A[0] + B[0]) / 20) * 10, Math.round((A[1] + B[1]) / 20) * 10]); hk = "v" + (k0 + 1); } } if (/^v\d+$/.test(hk)) ed.vsel = Number(hk.slice(1)); this._sfDrag = { k: hk, id: ed.sel }; }
      else if (tool === "select" && ed.mm) { ed.multi = ed.multi || []; if (el) { const id = el.dataset.id, pre = ed.multi.includes(id); if (!pre) ed.multi.push(id); ed.sel = ""; const os = {}; P.items.filter((i) => ed.multi.includes(i.id)).forEach((i) => { os[i.id] = JSON.parse(JSON.stringify(i)); }); this._sfDrag = { k: "movem", os, sx: x, sy: y, moved: false, off: pre ? id : "" }; } else ed.multi = []; paint(); }
      else if (tool === "select") { ed.multi = []; if (el) { ed.sel = el.dataset.id; const it = P.items.find((i) => i.id === ed.sel); if (it && it.lk && it.t !== "r") { this._toast("Fest – zum Verschieben „Fest“ in den Eigenschaften ausschalten"); paint(); return; } this._sfDrag = { k: "move", id: ed.sel, sx: x, sy: y, o: JSON.parse(JSON.stringify(it)), moved: false, att: this._grAttached ? this._grAttached(it, P) : [] }; } else ed.sel = ""; paint(); }
      else if (tool === "r" || tool === "s" || tool === "w") {
        const it = tool === "w" ? { id: uid(), fl, t: "w", x: g(x), y: g(y), x2: g(x), y2: g(y), r: 0, n: "", e: "" } : { id: uid(), fl, t: tool, x: g(x), y: g(y), w: 0, h: 0, r: 0, n: "", e: "" };
        P.items.push(it); ed.sel = it.id; this._sfDrag = { k: "new", id: it.id, sx: g(x), sy: g(y) }; paint();
      } else if (tool === "o" && this._grPak && this._grPakPlace && this._grPakPlace(P, fl, x, y)) {
        this._grPak = ""; ed.sel = ""; ed.tool = "select"; this._toast("Paket gesetzt"); this._render();
      } else {
        const it = { id: uid(), fl, t: tool.startsWith("m:") ? "m" : tool.startsWith("g:") ? "g" : tool === "dg" ? "d" : tool, x: g10(x), y: g10(y), r: 0, n: tool === "x" ? "Text" : "", e: "" }; if (tool === "dg") it.dg = 1;
        if (it.t === "g") { it.gk = tool === "g:entf" ? "entf" : "heizer"; const fr = this._grDevFree ? this._grDevFree(P).find((q) => q.gk === it.gk) : null; if (fr) it.e = fr.e; }
        if (it.t === "a") { it.b = 400; it.tf = 300; }
        if (it.t === "h") it.hk = this._grHkLast || "steckdose";
        if (it.t === "o" && this._grMK) { const kk = this._grMK().by[this._grOkLast] || this._grMK().by.tisch, sc0 = this._sfScale(); it.ok = kk.k; it.w = Math.max(4, Math.round((kk.w / 100) * sc0)); it.h = Math.max(4, Math.round((kk.h / 100) * sc0)); it.x = Math.round(x - it.w / 2); it.y = Math.round(y - it.h / 2); }
        if (it.t === "l") { it.k = "decke"; it.e = this._liFreeLampAt ? this._liFreeLampAt(fl, x, y, P) : ""; }
        if (it.t === "m") { const kind = tool.slice(2), pl = new Set(P.items.filter((i) => i.t === "m" && i.e).map((i) => i.e)), d = this._sfList().find((q) => q.k === kind && !pl.has(q.id)); if (d) it.e = d.id; }
        if (["d", "f", "a"].includes(it.t)) { const sn = this._sfSnapOpen(fl, x, y, it.t === "a" ? 40 : 24, it); if (sn) { it.x = sn.x; it.y = sn.y; it.r = sn.r; } }
        P.items.push(it); ed.sel = it.id; ed.tool = "select"; this._render();
      }
    });
    window.addEventListener("pointermove", (e) => {
      const d = this._sfDrag, ed = this._sfEd, svg = sr.querySelector("svg.sfpe"); if (!d || !ed || !svg) return;
      if (d.k === "movem") { e.preventDefault(); const [mx, my] = pt(e, svg), dx = g(mx - d.sx), dy = g(my - d.sy); if (dx || dy) d.moved = true; ed.plan.items.forEach((i) => { const o = d.os[i.id]; if (!o) return; i.x = o.x + dx; i.y = o.y + dy; if (o.pts) i.pts = o.pts.map((q) => [q[0] + dx, q[1] + dy]); if (i.t === "w") { i.x2 = o.x2 + dx; i.y2 = o.y2 + dy; } }); paint(); return; }
      const [x, y] = pt(e, svg), it = ed.plan.items.find((i) => i.id === d.id); if (!it) return; e.preventDefault();
      if (/^v\d+$/.test(d.k)) { if (it.pts) { it.pts[Number(d.k.slice(1))] = [g10(x), g10(y)]; this._sfRSync(it); } }
      else if (d.k === "move") { const dx = g(x - d.sx), dy = g(y - d.sy); if (dx || dy) d.moved = true; it.x = d.o.x + dx; it.y = d.o.y + dy; if (d.o.pts) it.pts = d.o.pts.map((q) => [q[0] + dx, q[1] + dy]); if (it.t === "w") { it.x2 = d.o.x2 + dx; it.y2 = d.o.y2 + dy; } if (["d", "f", "a"].includes(it.t)) { const sn = this._sfSnapOpen(this._sfFl(), it.x, it.y, 18, it); if (sn) { it.x = sn.x; it.y = sn.y; it.r = sn.r; } } (d.att || []).forEach((q) => { const o2 = ed.plan.items.find((i) => i.id === q.id); if (o2) { o2.x = q.x + dx; o2.y = q.y + dy; } });  d.gl = this._grGuides ? this._grGuides(ed.plan, it, this._sfFl()) : null; }
      else if (d.k === "new" || d.k === "br") { if (it.t === "w") { let X = g(x), Y = g(y); const L = Math.hypot(X - it.x, Y - it.y), an = Math.atan2(Y - it.y, X - it.x), a15 = Math.round(an / (Math.PI / 12)) * (Math.PI / 12); if (L > 0 && Math.abs(an - a15) < 0.1) { X = Math.round(it.x + L * Math.cos(a15)); Y = Math.round(it.y + L * Math.sin(a15)); } it.x2 = X; it.y2 = Y; }   /* Build 7: rastet auf 15°-Schritte */ else { const ox = d.k === "new" ? d.sx : it.x, oy = d.k === "new" ? d.sy : it.y; if (d.k === "new") { it.x = Math.min(ox, g(x)); it.y = Math.min(oy, g(y)); it.w = Math.abs(g(x) - ox); it.h = Math.abs(g(y) - oy); } else { const mn = it.t === "o" ? 4 : 20; it.w = Math.max(mn, g(x) - it.x); it.h = Math.max(mn, g(y) - it.y); } } }
      else if (d.k === "p1") { it.x = g(x); it.y = g(y); } else if (d.k === "p2") { it.x2 = g(x); it.y2 = g(y); }
      paint(); if (d.k === "move" && this._grGuideDraw) this._grGuideDraw(svg, d.gl);
    }, { passive: false });
    const up = () => {
      const d = this._sfDrag, ed = this._sfEd; if (!d) return; this._sfDrag = null; if (!ed) return;
      if (d.k === "movem") { if (!d.moved && d.off) ed.multi = ed.multi.filter((i) => i !== d.off); this._sfSnapTrim(); this._render(); return; }
      if (d.k === "new") { const it = ed.plan.items.find((i) => i.id === d.id); if (it && ((it.t === "w" && Math.abs(it.x2 - it.x) + Math.abs(it.y2 - it.y) < 20) || (it.t !== "w" && (it.w < 40 || it.h < 40)))) { ed.plan.items = ed.plan.items.filter((i) => i.id !== d.id); ed.sel = ""; } else ed.tool = "select"; }
      this._sfSnapTrim(); this._render();
    };
    window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    /* Im Ansichtsmodus: Melder antippen zeigt die Daten */
    sr.addEventListener("click", (e) => { const svg = e.target.closest && e.target.closest("svg.sfpv"); if (!svg || this._sfEd) return; const el = e.target.closest("[data-id]"), it = el && this._sfx().cfg.plan.items.find((i) => i.id === el.dataset.id); this._sfSelDet = it && it.t === "m" && it.e ? it.e : ""; this._render(); });
  }
  /* ================= Sponsor-Bereich 2.0 · Stufe S3: Energie-Coach, Monatsbericht =================
     Coach: feste Prüfregeln im Backend (coach.py), jeden Montag 6 Uhr, Ergebnis kommt fertig an (fenster_heizung/coach_get).
     Monatsbericht: Bild im Browser aus der Szene und den Monatswerten (Modul 3 Statistik, Modul 1 Monat). Teilen nur auf Knopfdruck.
     Nichts verlässt Home Assistant – außer dem, was der Nutzer selbst teilt. */
  static S3_TIP = { dev: ["dishwasher", "#a78bfa"], win: ["windowOpen", "#38bdf8"], bat: ["battery", "#a78bfa"], heat: ["heater", "#fb923c"], base: ["plug", "#f87171"], car: ["car", "#34d399"] };
  /* ---- Alarm-Ansicht */
  _sfAlarmList() { const S = this._sfx(); if (!S.det && !S.error) return []; /* Backend antwortet noch (z. B. beim Zurückwechseln in die App): kein Alarm aus Rohdaten */ const L = S.det && !S.error ? S.det : this._sfxLocal(); return L.filter((x) => x.alarm && !x.ack); }
  _sfAlarmKey() { return !this._mdState || !this._mdState().on.sf ? "" : this._sfAlarmList().map((x) => x.id).sort().join(","); }
  _sfAlarmTick() {
    if (!this._hass || !this._mdState || !this._mdState().on.sf) return;
    const open = !!(this._modal && this._modal.type === "sfalarm");
    if (!open && this._pollN % 3 !== 0) return;
    if (this._sfxLocal().some((x) => x.alarm) && !this._sfxBusy && (!this._sfxD || Date.now() - this._sfxD.ts > 4000)) this._sfxLoad(true);
    const k = this._sfAlarmKey();
    if (k) {
      if (!open) { this._sfAlKey = k; if (this._tmSleep && this._tmWake) this._tmWake(); this._modal = { type: "sfalarm" }; this._renderModal(); }
      else if (k !== this._sfAlKey || this._pollN % 2 === 0) { this._sfAlKey = k; this._renderModal(); }
    } else { if (open) { this._modal = null; this._renderModal(); } this._sfAlKey = ""; }
  }
  /* ================= „Anpassen“ in Modul 2 bis 4 (wie in Modul 1, auf der Startseite und in der Müllabfuhr) =================
     Karten am Griff verschieben, mit dem Auge ausblenden, „Zurücksetzen“. In Modul 4 zusätzlich die Geräte sortieren und ausblenden.
     Gespeichert im Layout unter "mp" (für alle Nutzer, in Sicherungen enthalten). Kopf und Zeitraum bleiben fest oben. */
  static MP_NAMES = {
    ww: { speicher: "Speicher & Kennzahlen", verlauf: "Verlauf 24 Stunden", zeitplan: "Warmwasser-Zeitplan", zirk: "Zirkulation", leg: "Legionellenschutz", pv: "PV-Überschuss", zustand: "Zustand" },
    en: { kacheln: "Kennzahlen", fluss: "Energiefluss", verlauf: "Verlauf", verteilung: "Verteilung", kosten: "Kosten und Vorteil", gas: "Gas", spar: "Sparschwein", heizung: "Heizung", hinweise: "Hinweise" },
    sf: { kacheln: "Kennzahlen", zustand: "Abfahrt-Prüfung", verlauf: "Letzte 30 Tage", ereignisse: "Ereignisse", naechstes: "Als Nächstes", melder: "Melder" },
    ev: { kacheln: "Kennzahlen", km: "Kilometer & Verbrauch", tag: "Geladen je Tag", ladungen: "Ladungen", fahrzeuge: "Fahrzeuge & Karten", unterwegs: "Ladung unterwegs" },
    gs: { kacheln: "Kennzahlen", geraete: "Geräte", fenster: "Startfenster", verlauf: "Verlauf nach Quelle", jahr: "Dein Jahr" },
  };
  static MP_WIDE = { ev: ["kacheln", "km", "unterwegs"], sf: ["kacheln", "melder"], ww: ["speicher", "verlauf", "zustand"], en: ["kacheln"], gs: ["kacheln", "fenster", "geraete", "verlauf", "jahr"] };
  /* ================= Modul 0 · Haus & Grundriss (Build 1) =================
     Der Grundriss gehört ab jetzt dem Kern (Speicher fenster_heizung_grundriss, WebSocket gr_get) statt Modul 11. Beim ersten Start wird er
     aus Modul 11 übernommen. Modul 0 zeigt den Plan mit allen Ebenen (Melder aus Modul 11, Lampen aus Modul 18). Modul 1 (Wärmekarte) und
     Modul 18 (Lichtkarte) lesen über _grPlan(). Bearbeitet wird in Build 1 noch im Baukasten von Modul 11 (zieht in Build 3 um).
     Build 2: Reiter „Räume“ – eine Liste für alle Module: Plan-Raum ↔ Bereich in Home Assistant (zentral in Modul 0, ersetzt pmap aus Modul 18)
     ↔ Raum in Modul 1 (bleibt im Layout gmap, wird hier bearbeitet) und „genutzt von“. Reiter „Einstellungen“ mit Rückfrage beim Ausschalten.
     Build 3: Der Baukasten zieht aus Modul 11 hierher (_grEdit, gespeichert über gr_set plan). „Bearbeiten“ in Modul 1, 11 und 18 öffnet ihn
     hier und kehrt nach Speichern oder Abbrechen zurück. Reiter „Ebenen“: Bauplan, Melder, Lampen, Wärme – mit Zahlen und Sprung ins Werkzeug.
     Build 4: Reiter „Sichern & Einlesen“ – Plan als Datei (mit oder ohne Hintergrundbilder, inkl. Raumliste), Datei einlesen mit Vorschau
     (ersetzen oder als weitere Etagen), Verlauf der letzten Stände und die Umzugs-Kopie aus Modul 11 zum Wiederherstellen. */
  _grS0() { return (this._grS = this._grS || { d: null, ts: 0, busy: false, err: false }); }
  _grLoad(force) {
    const S = this._grS0(), age = Date.now() - S.ts;
    if (!this._hass || S.busy || (!force && S.d && age < 60000) || (!force && S.err && age < 10000)) return;
    S.busy = true;
    this._hass.callWS({ type: "fenster_heizung/gr_get" }).then((r) => { S.d = r || null; S.err = false; })
      .then(() => { const g0 = (this._cfg && this._cfg.layout && this._cfg.layout.gmap) || {}; if (S.d && !(S.d.meta && S.d.meta.gmap) && Object.keys(g0).length && this._admin && this._admin() && !this._grGmapBusy) { this._grGmapBusy = true; return this._hass.callWS({ type: "fenster_heizung/gr_set", gmap_merge: g0 }).then((r2) => { if (r2) S.d = r2; }).catch(() => {}).finally(() => { this._grGmapBusy = false; }); } })   /* v0.18: einmalige Umzugs-Kopie der Zuordnung gmap nach Modul 0 */
      .catch(() => { S.err = true; })
      .finally(() => { S.busy = false; S.ts = Date.now(); if (this._grPend) { const q = this._grPend; this._grPend = null; if (S.d) { this._grEdit(q[0], q[1]); return; } this._toast("Der Grundriss ist gerade nicht erreichbar – bitte gleich nochmal versuchen"); } const a = this._mdActive && this._mdActive(); if (a === "gr" || a === "li" || (a === "fh" && this._view && this._view() === "plan")) this._render(); });
  }
  /* Plan für alle Module: null = lädt, { error: true } = nicht erreichbar, sonst der Plan */
  _grPlan() { this._grLoad(); const S = this._grS0(); return S.d ? S.d.plan : S.err ? { error: true } : null; }
  _grLy() { return (this._grLys = this._grLys || { sf: true, licht: true, gt: true, ht: true, mo: true, sun: false, bel: false, zr: false, wl: false, ln: false, sch: false, gd: false, sl: true, ro: false, lu: false, wt: true }); }
  /* ================= Modul 0 · v0.16 A4: Bodenbelag je Raum =================
     Jeder Raum kann einen eigenen Belag (Holz, Parkett hell/dunkel, Fliese groß/klein, Naturstein, Teppich, Vinyl, Pflaster, Rasen) und eine
     Verlegerichtung (0°, 45°, 90°) haben. Ohne Angabe bleibt es wie bisher (Belag nach dem Raumnamen). Die Muster liegen im Koordinatensystem des
     Plans: Räume mit gleichem Belag und gleicher Richtung sind automatisch „durchgehend verlegt“, das Muster läuft über die Tür ohne Versatz weiter. */
  static FLOOR_MATS = [["holz", "Holz"], ["parkett_hell", "Parkett hell"], ["parkett_dunkel", "Parkett dunkel"], ["fliese", "Fliese"], ["fliese_gross", "Fliese groß"], ["fliese_klein", "Fliese klein"], ["naturstein", "Naturstein"], ["teppich", "Teppich"], ["vinyl", "Vinyl"], ["pflaster", "Pflaster"], ["rasen", "Rasen"]];
  /* ================= Modul 0 · v0.16 F1: Etagen-Art, Raumhöhe, Dachschräge, Wohnfläche =================
     Jede Etage hat eine Art (Keller, Erdgeschoss, Obergeschoss, Dachgeschoss, Dachboden, Garage) mit einer üblichen Raumhöhe. Ein Raum kann eine eigene Höhe
     und eine Dachschräge haben: Kniestock (Höhe an der niedrigen Kante), Neigung und die Seite der niedrigen Kante. Die Wohnfläche folgt der
     Wohnflächenverordnung: unter 1 m Höhe zählt nichts, von 1 bis 2 m die Hälfte, ab 2 m voll. */
  static FLOOR_KINDS = [["keller", "Keller", 220], ["eg", "Erdgeschoss", 260], ["og", "Obergeschoss", 250], ["dg", "Dachgeschoss", 250], ["dachboden", "Dachboden", 200], ["garage", "Garage", 250]];
  /* Ziehen aus der Ablage in den Plan (Maus, Finger, Stift) */
  _grDragBind(sr) {
    if (this._grDragOn) return; this._grDragOn = true;
    let dr = null;
    sr.addEventListener("pointerdown", (e) => { const b = e.target.closest && e.target.closest("[data-drag]"); if (!b || !this._sfEd) return; dr = { k: b.dataset.drag, x: e.clientX, y: e.clientY, moved: false, ghost: null, label: b.textContent.trim().slice(0, 30) }; }, true);
    window.addEventListener("pointermove", (e) => {
      if (!dr) return;
      if (!dr.moved && Math.hypot(e.clientX - dr.x, e.clientY - dr.y) < 8) return;
      if (!dr.moved) { dr.moved = true; const g = document.createElement("div"); g.textContent = dr.label; g.style.cssText = "position:fixed;z-index:99999;pointer-events:none;padding:6px 12px;border-radius:999px;background:#2dd4bf;color:#042f2e;font:600 13px system-ui;box-shadow:0 6px 18px #0006;transform:translate(-50%,-140%)"; document.body.appendChild(g); dr.ghost = g; }
      dr.ghost.style.left = e.clientX + "px"; dr.ghost.style.top = e.clientY + "px";
    });
    window.addEventListener("pointerup", (e) => {
      if (!dr) return; const d0 = dr; dr = null;
      if (d0.ghost) d0.ghost.remove();
      if (!d0.moved) return;
      this._grDragDone = Date.now();   /* der folgende Klick setzt nichts in die Raummitte */
      const svg = sr.querySelector("svg.sfpe"), ed = this._sfEd; if (!svg || !ed) return;
      const b = svg.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return;
      const [x, y] = (() => { try { const q = svg.createSVGPoint(); q.x = e.clientX; q.y = e.clientY; const r = q.matrixTransform(svg.getScreenCTM().inverse()); return [Math.round(r.x / 10) * 10, Math.round(r.y / 10) * 10]; } catch (_) { return [Math.round(((e.clientX - b.left) / b.width) * 80) * 10, Math.round(((e.clientY - b.top) / b.height) * 48) * 10]; } })(), fl = this._sfFl(), [t, ...rest] = d0.k.split(":"), id = rest.join(":");
      this._sfSnap();
      if (t === "g" && this._grDevPlace) { const it = this._grDevPlace(ed.plan, fl, rest[0] === "entf" ? "entf" : "heizer", rest.slice(1).join(":"), x, y); it.fix = rest[0] === "entf" ? 1 : undefined; if (!it.fix) delete it.fix; ed.plan.items.push(it); ed.sel = it.id; ed.tool = "select"; this._render(); this._toast(`${d0.label} gesetzt`); return; }
      const it = t === "l" ? { id: "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), fl, t: "l", x, y, r: 0, n: "", e: id, k: "decke" } : { id: "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), fl, t: "m", x, y, r: 0, n: "", e: id };
      if (t === "l" && this._liCfg) { const c = this._liCfg()[id]; if (c && c.k) it.k = c.k; }
      ed.plan.items.push(it); ed.sel = it.id; ed.tool = "select"; this._render();
      this._toast(`${d0.label} gesetzt`);
    });
    sr.addEventListener("click", (e) => { if (this._grDragDone && Date.now() - this._grDragDone < 400 && e.target.closest && e.target.closest("[data-drag]")) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  /* Tastatur am PC: Pfeile verschieben (Umschalt = 4 Schritte), Entf löscht, Strg+Z / Strg+Y, Esc hebt die Auswahl auf */
  _grKeyBind() {
    if (this._grKeyOn) return; this._grKeyOn = true;
    window.addEventListener("keydown", (e) => {
      const ed = this._sfEd; if (!ed || !this.isConnected || this._modal) return;
      const tg = e.composedPath ? e.composedPath()[0] : e.target; if (tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName || "") || tg.isContentEditable)) return;
      const P = ed.plan, ids = ed.multi && ed.multi.length ? ed.multi : ed.sel ? [ed.sel] : [], K = e.key, mod = e.ctrlKey || e.metaKey;
      if (mod && (K === "z" || K === "Z")) { e.preventDefault(); this._sfxP2(e.shiftKey ? "sfxredo" : "sfxundo", { dataset: {} }); return; }
      if (mod && (K === "y" || K === "Y")) { e.preventDefault(); this._sfxP2("sfxredo", { dataset: {} }); return; }
      if (K === "Escape") { if (ed.cal) ed.cal = null; else { ed.sel = ""; ed.multi = []; ed.tool = "select"; } this._render(); return; }
      if ((K === "Delete" || K === "Backspace") && ids.length) { e.preventDefault(); this._sfSnap(); const s = new Set(ids); P.items = P.items.filter((i) => !s.has(i.id)); ed.sel = ""; ed.multi = []; this._render(); return; }
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[K];
      if (dir && ids.length) {
        e.preventDefault(); const now = Date.now(); if (!this._grKeyT || now - this._grKeyT > 900) this._sfSnap(); this._grKeyT = now;
        const st = this._grStep() * (e.shiftKey ? 4 : 1), dx = Math.round(dir[0] * st), dy = Math.round(dir[1] * st), mv = new Set(ids);
        ids.forEach((id) => { const it = P.items.find((i) => i.id === id); this._grAttached(it, P).forEach((q) => mv.add(q.id)); });
        P.items.forEach((i) => { if (!mv.has(i.id)) return; i.x += dx; i.y += dy; if (i.pts) i.pts = i.pts.map((q) => [q[0] + dx, q[1] + dy]); if (i.t === "w") { i.x2 += dx; i.y2 += dy; } });
        this._render();
      }
    });
  }
  _grZoomBind(sr) {
    if (this._grZB) return; this._grZB = true;
    const ptrs = new Map(); let st = null;
    const svgOf = (e) => e.target && e.target.closest && e.target.closest("svg.grzsvg");
    const apply = (svg, fl) => { const vb = svg.dataset.vb.split(" ").map(Number), v = this._grVB({ x: vb[0], y: vb[1], w: vb[2], h: vb[3] }, fl); svg.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`); svg.classList.toggle("zm", this._grZ(fl).s > 1.001); const lb = sr.querySelector('.grzb [data-k="reset"]'); if (lb) lb.textContent = Math.round(this._grZ(fl).s * 100) + " %"; };
    const toPlan = (svg, cx, cy) => { const b = svg.getBoundingClientRect(), v = svg.viewBox.baseVal; return [v.x + ((cx - b.left) / b.width) * v.width, v.y + ((cy - b.top) / b.height) * v.height]; };
    sr.addEventListener("pointerdown", (e) => {
      const svg = svgOf(e); if (!svg) return; const fl = svg.dataset.fl;
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      const z = this._grZ(fl), v = svg.viewBox.baseVal;
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; st = { pinch: true, d0: Math.hypot(a[0] - b[0], a[1] - b[1]), s0: z.s, mid: toPlan(svg, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), svg, fl, moved: true }; }
      else st = { x: e.clientX, y: e.clientY, cx: v.x + v.width / 2, cy: v.y + v.height / 2, s: z.s, svg, fl, moved: false, sc: v.width / svg.getBoundingClientRect().width };
    }, true);
    window.addEventListener("pointermove", (e) => {
      if (!st || !ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (st.pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); this._grZoomTo(st.fl, st.s0 * (d / Math.max(20, st.d0)), st.mid[0], st.mid[1]); apply(st.svg, st.fl); this._dragging = true; e.preventDefault(); return; }
      if (st.pinch || st.s <= 1.001) return;
      const dx = e.clientX - st.x, dy = e.clientY - st.y; if (!st.moved && Math.hypot(dx, dy) < 6) return;
      st.moved = true; this._dragging = true; e.preventDefault();
      this._grZoomTo(st.fl, st.s, st.cx - dx * st.sc, st.cy - dy * st.sc); apply(st.svg, st.fl);
    }, { passive: false });
    const up = (e) => { ptrs.delete(e.pointerId); if (!ptrs.size && st) { if (st.moved) this._grZMoved = Date.now(); st = null; this._dragging = false; } };
    window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    sr.addEventListener("click", (e) => { if (this._grZMoved && Date.now() - this._grZMoved < 350 && svgOf(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
    sr.addEventListener("wheel", (e) => {
      const svg = svgOf(e); if (!svg || !(e.ctrlKey || e.metaKey || this._grFull)) return;
      e.preventDefault(); const fl = svg.dataset.fl, z = this._grZ(fl), [px, py] = toPlan(svg, e.clientX, e.clientY), f = Math.exp(-e.deltaY * 0.0025), s = Math.max(1, Math.min(8, z.s * f));
      const v = svg.viewBox.baseVal, cx = v.x + v.width / 2, cy = v.y + v.height / 2;   /* Punkt unter der Maus bleibt stehen */
      this._grZoomTo(fl, s, px + (cx - px) * (z.s / s), py + (cy - py) * (z.s / s)); apply(svg, fl);
    }, { passive: false });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape" && this._grFull && !this._modal) { this._grFull = false; this._render(); } });
  }
  /* Passt der Inhalt eines Reiters nicht in die Spalte, wird er verkleinert statt gescrollt (bis 62 %) */
  _grFit(root) {
    const b = root && root.querySelector && root.querySelector(".grfs .grrtb"), f = b && b.querySelector(".grfit"); if (!f) return;
    f.style.zoom = ""; const H = f.offsetHeight, A = b.clientHeight; if (!H || !A || H <= A) return;
    f.style.zoom = String(Math.max(0.62, Math.floor((A / H) * 100) / 100));
  }
  _grKatApply(root) {
    const box = root && root.querySelector && root.querySelector(".grkc[data-pp]"); if (!box) return;
    const pp = Number(box.dataset.pp) || 8, qi = box.querySelector(".grkq"), q = ((qi && qi.value) || "").trim().toLowerCase();
    const all = [...box.querySelectorAll(".grkt")], m = all.filter((t) => !q || t.dataset.s.includes(q)), N = Math.max(1, Math.ceil(m.length / pp));
    const pg = Math.min(this._grPg || 0, N - 1); this._grPg = pg;
    all.forEach((t) => { t.hidden = true; }); m.slice(pg * pp, (pg + 1) * pp).forEach((t) => { t.hidden = false; });
    const l = box.querySelector(".grkpl"); if (l) l.textContent = m.length ? `${pg + 1} / ${N}` : "–";
    const bs = box.querySelectorAll(".grkpg button"); if (bs[0]) bs[0].disabled = pg <= 0; if (bs[1]) bs[1].disabled = pg >= N - 1;
    const z = box.querySelector(".pkno"); if (z) z.hidden = m.length > 0;
  }
  _grMeasDraw(sr) {
    const ed = this._sfEd, m = ed && ed.meas; if (!m || !sr) return; const svg = sr.querySelector("svg.sfpe"); if (!svg || svg.querySelector(".grms")) return;
    const p = m.p, ln = p.length === 2 ? `<line x1="${p[0][0]}" y1="${p[0][1]}" x2="${p[1][0]}" y2="${p[1][1]}" stroke="#2dd4bf" stroke-width="2.5" stroke-dasharray="7 5"/>` : "";
    svg.insertAdjacentHTML("beforeend", `<g class="grms" pointer-events="none">${ln}${p.map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="7" fill="#2dd4bf" stroke="#042f2e" stroke-width="2"/>`).join("")}</g>`);
  }
  _grMarkDraw(sr) {
    const m = this._grMark; if (!m || !sr) return; const svg = sr.querySelector(`svg.grzsvg[data-fl="${m.fl}"]`); if (!svg || svg.querySelector(".grmk")) return;
    svg.insertAdjacentHTML("beforeend", `<g class="grmk" pointer-events="none"><circle cx="${m.x}" cy="${m.y}" r="26" fill="#2dd4bf" fill-opacity=".14" stroke="#2dd4bf" stroke-width="3"><animate attributeName="r" values="20;42;20" dur="1.6s" repeatCount="indefinite"/><animate attributeName="stroke-opacity" values="1;.2;1" dur="1.6s" repeatCount="indefinite"/></circle><circle cx="${m.x}" cy="${m.y}" r="5" fill="#2dd4bf"/></g>`);
  }
  _grBelDraw(sr) {
    if (!sr || !this._grLy().bel) return; this._grBelLoad(); const B = this._grBel; if (!B || !B.d) return;
    const P = this._grPlan(); if (!P || P.error) return;
    sr.querySelectorAll("svg.grzsvg").forEach((svg) => {
      if (svg.querySelector(".grbl")) return; const fl = svg.dataset.fl; let g = "";
      (P.items || []).filter((r) => r.t === "r" && r.fl === fl && !r.ds && B.d.rooms[r.id]).forEach((r) => {
        const R = B.d.rooms[r.id], pts = Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
        const d = pts.map((p) => p.join(",")).join(" "), x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1])), tx = x0 + 10;
        if (!R.sensors) { g += `<polygon points="${d}" fill="#64748b" fill-opacity=".28"/><text x="${tx}" y="${y0 + 20}" font-size="11" font-weight="700" fill="#e2e8f0" stroke="#0b1220" stroke-width="2.5" paint-order="stroke">kein Melder</text>`; return; }
        const s = Math.min(1, R.share * 4), hue = Math.round(210 - 190 * s), mx = Math.max(1, ...R.profile), bw = Math.min(4, Math.max(1.5, (x1 - x0 - 24) / 24)), by = y1 - 8, fs = (y1 - y0) < 90 ? 11 : 14;
        const bars = R.profile.map((v, i) => `<rect x="${tx + i * bw}" y="${by - (v / mx) * 18}" width="${bw - 0.7}" height="${Math.max(0.6, (v / mx) * 18)}" fill="#fff" fill-opacity=".9"/>`).join("");
        g += `<polygon points="${d}" fill="hsl(${hue} 85% 52%)" fill-opacity="${(0.25 + s * 0.35).toFixed(2)}"/><text x="${tx}" y="${y0 + 8 + fs}" font-size="${fs}" font-weight="800" fill="#fff" stroke="#0b1220" stroke-width="3" paint-order="stroke">${String(R.hours_per_day).replace(".", ",")} h/Tag</text><text x="${tx}" y="${y0 + 10 + fs * 2}" font-size="9.5" fill="#fff" stroke="#0b1220" stroke-width="2.5" paint-order="stroke">${String(R.sessions_per_day).replace(".", ",")}× genutzt${R.peak.length ? " · meist " + R.peak.join(", ") + " Uhr" : ""}</text>${bars}`;
      });
      svg.insertAdjacentHTML("beforeend", `<g class="grbl" pointer-events="none">${g}</g>`);
    });
  }
  _grZrDraw(sr, idx) {
    if (!sr || !this._grLy().zr) return; const Z = this._grZrSt(), c = (this._grZrC || {})[Z.day], d = c && c.d; if (!d || !d.n) return;
    const P = this._grPlan(); if (!P || P.error) return;
    const now = new Date(), i = idx != null ? idx : Z.i == null ? (Z.day === 0 ? this._grZrNowIdx(d) : Math.floor(d.n / 2)) : Math.min(d.n - 1, Z.i);
    sr.querySelectorAll("svg.grzsvg").forEach((svg) => {
      const old = svg.querySelector(".grzo"); if (old) old.remove(); const fl = svg.dataset.fl; let g = "";
      (P.items || []).filter((r) => r.t === "r" && r.fl === fl && !r.ds && d.rooms[r.id]).forEach((r) => {
        const R = d.rooms[r.id], pts = Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
        const poly = pts.map((p) => p.join(",")).join(" "), x0 = Math.min(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), t = R.temp && R.temp[i], w = R.win && R.win[i], o = R.occ && R.occ[i], tx = x0 + 10, fs = 14;
        g += `<polygon points="${poly}" fill="${t != null && this._grTcol ? this._grTcol(t) : "#64748b"}" fill-opacity="${t != null ? 0.34 : 0.12}"/>`;
        g += `<text x="${tx}" y="${y0 + 8 + fs}" font-size="${fs}" font-weight="800" fill="#fff" stroke="#0b1220" stroke-width="3" paint-order="stroke">${t != null ? String(t.toFixed(1)).replace(".", ",") + " °C" : "–"}</text>`;
        if (w) g += `<text x="${tx}" y="${y0 + 10 + fs * 2}" font-size="11" font-weight="700" fill="#fecaca" stroke="#0b1220" stroke-width="2.5" paint-order="stroke">${w >= 2 ? w + " Fenster" : "Fenster"} offen</text>`;
        if (o) g += `<circle cx="${tx + 6}" cy="${y0 + 14 + fs * 2 + (w ? 12 : -2)}" r="5" fill="#34d399" stroke="#0b1220" stroke-width="1.5"/><text x="${tx + 16}" y="${y0 + 18 + fs * 2 + (w ? 12 : -2)}" font-size="10.5" fill="#d1fae5" stroke="#0b1220" stroke-width="2.5" paint-order="stroke">Bewegung</text>`;
      });
      svg.insertAdjacentHTML("beforeend", `<g class="grzo" pointer-events="none">${g}</g>`);
    });
  }
  _grWlDraw(sr) {
    if (!sr || !this._grLy().wl || !this._grAdd || !this._grAdd("gr_wlan")) return;
    const P = this._grPlan(); if (!P || P.error) return;
    const T = [["kein Empfang", "#ef4444"], ["schwach", "#f59e0b"], ["mittel", "#84cc16"], ["gut", "#22c55e"]];
    sr.querySelectorAll("svg.grzsvg").forEach((svg) => {
      if (svg.querySelector(".grwl")) return; const fl = svg.dataset.fl; let g = "";
      (P.items || []).filter((r) => r.t === "r" && r.fl === fl && !r.ds).forEach((r) => {
        const R = this._grWlRate(P, fl, r), pts = this._grWlRoomPts(r), x0 = Math.min(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1]));
        const d = pts.map((p) => p.join(",")).join(" ");
        if (!R) { g += `<polygon points="${d}" fill="#64748b" fill-opacity=".25"/><text x="${x0 + 10}" y="${y0 + 20}" font-size="11" font-weight="700" fill="#e2e8f0" stroke="#0b1220" stroke-width="2.5" paint-order="stroke">kein WLAN-Punkt</text>`; return; }
        const t = T[R[2]];
        g += `<polygon points="${d}" fill="${t[1]}" fill-opacity=".34"/><text x="${x0 + 10}" y="${y0 + 22}" font-size="14" font-weight="800" fill="#fff" stroke="#0b1220" stroke-width="3" paint-order="stroke">${t[0]}</text><text x="${x0 + 10}" y="${y0 + 38}" font-size="10.5" fill="#e2e8f0" stroke="#0b1220" stroke-width="2.5" paint-order="stroke">${String(R[3].toFixed(1)).replace(".", ",")} m · ${R[1]} Wand${R[1] === 1 ? "" : "e"}</text>`;
      });
      svg.insertAdjacentHTML("beforeend", `<g class="grwl" pointer-events="none">${g}</g>`);
    });
  }
  /* Wandansicht so groß wie der Plan selbst: liegt über dem Plan, „Schließen“ geht zurück zum Plan (zum Wählen einer anderen Wand) */
  _grWvOverlay(sr) {
    const ed = this._sfEd, host = sr && sr.querySelector && sr.querySelector(".grcv .sfpl.edit"); if (!host || !ed || !ed.ln || !ed.ln.wv || !this._grWvSel || !this._grWvOpen || host.querySelector(".grwvo")) return;
    const g = this._grWvSvg(ed.plan, this._grWvSel, true); if (!g) return;
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    this._grWvBind = 0;
    host.insertAdjacentHTML("beforeend", `<div class="grwvo" style="position:absolute;inset:0;z-index:30;display:flex;flex-direction:column;padding:16px 18px;background:#0b1220f2;border-radius:inherit;overflow:auto;font-size:1rem"><div style="display:flex;align-items:center;gap:12px;margin-bottom:6px"><b style="flex:1;font-size:1.05rem">Wand von vorn <span class="grwvro" style="margin-left:12px;font-weight:600;color:#fbbf24;font-size:.95rem">Zeiger: –</span></b><button class="btn2 pri" data-act="grxlnwvx" style="min-height:44px;padding:0 18px">Schließen</button></div>${g}</div>`);
    const hr = host.querySelector(".grwvhit"); if (hr) {
      hr.addEventListener("click", (e) => this._grWvTap(e, hr));
      const mv = (e) => { const r = this._grWvPos(e, hr); if (!r) return; const ro = host.querySelector(".grwvro"), cr = host.querySelector(".grwvcr"); if (ro) ro.textContent = `Stelle ${r.u} cm · Höhe ${r.h} cm`; if (cr) { cr.style.display = ""; cr.querySelector(".grwvcv").setAttribute("d", `M${r.x} ${r.pt}V${r.pb}`); cr.querySelector(".grwvch").setAttribute("d", `M${r.pl} ${r.y}H${r.pr}`); } };
      hr.addEventListener("pointermove", mv); hr.addEventListener("pointerdown", mv);
      hr.addEventListener("pointerleave", () => { const cr = host.querySelector(".grwvcr"); if (cr) cr.style.display = "none"; });
    }
  }
  _grLnDraw(sr) {
    this._grWvOverlay(sr);
    if (!sr) return; const ed = this._sfEd, edit = !!(ed && ed.ln), on = !!this._grLy().ln || edit; if (!on || !(this._grAdd && this._grAdd("gr_leitungen"))) return;
    const P = (edit ? ed.plan : this._grPlan()); if (!P || P.error) return; const K = this._grLnK(), kn = (k) => (K.find((x) => x[0] === k) || K[0]);
    sr.querySelectorAll("svg.grzsvg, svg.sfpe").forEach((svg) => {
      if (svg.querySelector(".grln")) return; const fl = svg.dataset.fl || (this._sfFl ? this._sfFl() : ((P.floors || [])[0] || {}).id); let g = "";
      (P.ln || []).filter((q) => q.fl === fl).forEach((q) => {
        const c = kn(q.k)[2];
        g += q.v ? `<circle cx="${q.x}" cy="${q.y}" r="6" fill="${c}" fill-opacity=".35" stroke="${c}" stroke-width="2.2"/><path d="M${q.x} ${q.y - 3}v6M${q.x - 2} ${q.y - 1}l2 -2l2 2M${q.x - 2} ${q.y + 1}l2 2l2 -2" stroke="${c}" stroke-width="1.2" fill="none"/>`
          : `<path d="M${q.x} ${q.y}L${q.x2} ${q.y2}" stroke="${c}" stroke-width="3.2" stroke-dasharray="9 5" stroke-linecap="round" stroke-opacity=".9"/><text x="${(q.x + q.x2) / 2}" y="${(q.y + q.y2) / 2 - 5}" text-anchor="middle" font-size="10" font-weight="700" fill="${c}" stroke="#0b1220" stroke-width="2.4" paint-order="stroke">${q.hz} cm</text>`;
      });
      if (this._grWvSel && this._grWvSel.fl === fl) { const w = this._grWvSel; g += `<path d="M${w.a[0]} ${w.a[1]}L${w.b[0]} ${w.b[1]}" stroke="#2dd4bf" stroke-width="6" stroke-linecap="round" stroke-opacity=".55"/>`; }
      if (edit && ed.ln.p && ed.ln.p.length) g += ed.ln.p.map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="7" fill="#f59e0b" stroke="#451a03" stroke-width="2"/>`).join("");
      svg.insertAdjacentHTML("beforeend", `<g class="grln" pointer-events="none">${g}</g>`);
    });
  }
  _grSchDraw(sr) {
    if (!sr || !this._grLy().sch) return; const P = this._grPlan(); if (!P || P.error) return;
    const svg = sr.querySelector("svg.grzsvg"); if (!svg || !svg.parentNode || sr.querySelector(".grsch")) return;
    const g = this._grSchSvg(P); const html = `<div class="grsch" style="margin:8px 0;padding:10px;border-radius:14px;background:#ffffff0d"><div style="font-weight:700;margin-bottom:6px">Schnitt durchs Haus</div>${g || '<div class="mut sm">Für den Schnitt braucht der Plan mindestens einen Raum.</div>'}</div>`;
    svg.parentNode.insertAdjacentHTML("beforebegin", html);
  }
  _grGdDraw(sr) {
    if (!sr || !this._grLy().gd) return; const P = this._grPlan(); if (!P || P.error) return;
    const D = this._grGdDevs(), by = Object.fromEntries(D.map((d) => [d.id, d])), now = Date.now() / 1000, hm = (t) => new Date(t * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const kw = (v) => String(v.toFixed(v < 10 ? 2 : 1)).replace(".", ",");
    sr.querySelectorAll("svg.grzsvg").forEach((svg) => {
      if (svg.querySelector(".grgd")) return; const fl = svg.dataset.fl; let g = ""; const sum = {};
      (P.items || []).filter((i) => i.t === "o" && i.fl === fl && i.gd && by[i.gd]).forEach((i) => {
        const d = by[i.gd], cx = i.x + (i.w || 0) / 2, cy = i.y + (i.h || 0) / 2, w = (d.w || []).reduce((t, q) => t + q, 0), ts = d.last && d.last.ts;
        const txt = d.running ? `läuft · ${Math.round(w)} W` : ts && now - ts < 10800 ? `fertig · ${hm(ts)}` : "";
        if (txt) { const c = d.running ? "#22c55e" : "#f59e0b", wd = txt.length * 6.4 + 14; g += `<rect x="${cx - wd / 2}" y="${cy - 9}" width="${wd}" height="18" rx="9" fill="#0b1220" fill-opacity=".9" stroke="${c}" stroke-width="1.6"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${c}">${esc(txt)}</text>`; }
        const r = (P.items || []).find((q) => q.t === "r" && q.fl === fl && !q.ds && this._grInRoom(q, cx, cy)); if (r) sum[r.id] = (sum[r.id] || 0) + ((d.day && d.day.kwh) || 0);
      });
      this._grRobots(P).filter((b) => b.room.fl === fl).forEach((b) => {
        const r = b.room, pts = Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : [[r.x, r.y], [r.x + r.w, r.y + r.h]], cx = pts.reduce((t, q) => t + q[0], 0) / pts.length, cy = pts.reduce((t, q) => t + q[1], 0) / pts.length + 26, tx = { cleaning: "saugt", returning: "fährt zurück", paused: "Pause", error: "Störung" }[b.state] || b.state, nm = b.name.length > 12 ? b.name.slice(0, 11) + "…" : b.name, wd = (tx.length + nm.length + 3) * 6.4 + 24, c = b.state === "error" ? "#ef4444" : "#22d3ee";
        g += `<rect x="${cx - wd / 2}" y="${cy - 10}" width="${wd}" height="20" rx="10" fill="#0b1220" fill-opacity=".92" stroke="${c}" stroke-width="1.8"/><circle cx="${cx - wd / 2 + 12}" cy="${cy}" r="5" fill="none" stroke="${c}" stroke-width="1.8"/><text x="${cx + 7}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${c}">${esc(nm)}: ${tx}</text>`;
      });
      Object.keys(sum).forEach((id) => {
        const r = (P.items || []).find((q) => q.id === id), pts = Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : [[r.x, r.y], [r.x + r.w, r.y + r.h]], x1 = Math.max(...pts.map((q) => q[0])), y0 = Math.min(...pts.map((q) => q[1]));
        g += `<text x="${x1 - 8}" y="${y0 + 20}" text-anchor="end" font-size="12" font-weight="800" fill="#67e8f9" stroke="#0b1220" stroke-width="3" paint-order="stroke">${kw(sum[id])} kWh heute</text>`;
      });
      if (g) svg.insertAdjacentHTML("beforeend", `<g class="grgd" pointer-events="none">${g}</g>`);
    });
  }
  _grSlDraw(sr) {
    if (!sr) return; const ed = this._sfEd, P = ed ? ed.plan : this._grPlan(); if (!P || P.error) return;
    sr.querySelectorAll("svg.grzsvg, svg.sfpe").forEach((svg) => {
      if (svg.querySelector(".grsl")) return; const fl = svg.dataset.fl || (this._sfFl ? this._sfFl() : ((P.floors || [])[0] || {}).id); let g = "", n = 0;
      if (this._grLy().sl !== false) (P.items || []).filter((r) => r.t === "r" && r.fl === fl && r.sd && !r.ds).forEach((r) => { g += this._grSlSvg(P, r, `${fl}_${n++}`.replace(/[^A-Za-z0-9_]/g, "")); });
      g += this._grStGhost(P, fl);
      if (g) svg.insertAdjacentHTML("beforeend", `<g class="grsl" pointer-events="none">${g}</g>`);
    });
  }
  _grVbDraw(sr) {
    if (!sr) return; const P = this._grPlan(); if (!P || P.error) return; const ly = this._grLy(), st = (this._hass || {}).states || {};
    if (ly.wt !== false && !this._wtD && !this._wtBusy && this._wtLoad) { this._wtLoad(); if (!this._grWtT) this._grWtT = setTimeout(() => { this._grWtT = 0; this._render(); }, 1800); }
    const tasks = (((this._wtD || {}).d || {}).tasks) || [];
    sr.querySelectorAll("svg.grzsvg").forEach((svg) => {
      if (svg.querySelector(".grvb")) return; const fl = svg.dataset.fl; if (!fl) return; let g = "";
      const flr = (P.floors || []).find((f) => f.id === fl) || {};
      if (ly.lu) (P.items || []).filter((r) => r.t === "r" && r.fl === fl && !r.ds).forEach((r) => {
        const A = this._grAir(r); if (!A) return; const c = this._grAirCol(A, flr.k === "keller"), bx = Array.isArray(r.pts) && r.pts.length >= 3 ? `<path d="M${r.pts.map((q) => q.join(" ")).join("L")}Z"` : `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"`;
        const tx = [A.co2 != null ? `CO₂ ${Math.round(A.co2)} ppm` : "", A.hum != null ? `${Math.round(A.hum)} %` : ""].filter(Boolean).join(" · "), cx = r.x + r.w / 2, cy = r.y + r.h / 2 + 30, w = tx.length * 6 + 14;
        g += `${bx} fill="${c}" fill-opacity=".22" stroke="${c}" stroke-opacity=".5" stroke-width="1.5"/><rect x="${cx - w / 2}" y="${cy - 9}" width="${w}" height="17" rx="8" fill="#0b1220" stroke="${c}"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="10" font-weight="700" fill="${c}">${esc(tx)}</text>`;
      });
      if (ly.ro) (P.items || []).filter((i) => i.t === "f" && i.fl === fl && i.rc && st[i.rc]).forEach((i) => {
        const s = st[i.rc], pos = (s.attributes || {}).current_position, closed = pos != null ? 100 - Number(pos) : s.state === "closed" ? 100 : s.state === "open" ? 0 : 50, len = i.w || 40, cx = i.x + len / 2, cy = i.y + (i.h || 6) / 2, c = closed >= 90 ? "#f59e0b" : closed <= 10 ? "#22c55e" : "#fbbf24";
        g += `<g transform="rotate(${i.r || 0} ${cx} ${cy})"><rect x="${i.x - 2}" y="${cy - 5}" width="${len + 4}" height="10" rx="3" fill="#0b1220" stroke="${c}" stroke-opacity=".7"/><rect x="${i.x}" y="${cy - 3}" width="${Math.max(0, (len * closed) / 100)}" height="6" rx="2" fill="${c}"/></g><text x="${cx}" y="${cy - 9}" text-anchor="middle" font-size="9" font-weight="700" fill="${c}" stroke="#0b1220" stroke-width="2" paint-order="stroke">${Math.round(closed)} % zu</text>`;
      });
      if (ly.wt !== false) (P.items || []).filter((i) => i.fl === fl && i.wt).forEach((i) => {
        const t = tasks.find((x) => x.id === i.wt); if (!t || !["soon", "due", "over"].includes(t.st)) return; const c = t.st === "soon" ? "#f59e0b" : "#ef4444", x = i.x + (i.w || 20), y = i.y;
        g += `<g><title>${esc(t.name)} · ${t.st === "over" ? "überfällig" : t.st === "due" ? "fällig" : "bald fällig"}${t.days != null ? ` (${t.days} Tage)` : ""}</title><circle cx="${x}" cy="${y}" r="10" fill="${c}" stroke="#0b1220" stroke-width="2"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#0b1220">!</text></g>`;
      });
      (P.items || []).filter((i) => i.t === "h" && i.fl === fl && i.hk === "kamera" && i.mv && st[i.mv] && st[i.mv].state === "on").forEach((i) => {
        const R = (i.rg || 8) * (P.scale > 0 ? P.scale : 40), fov = i.fov || 90, a0 = (((i.r || 0) - 90 - fov / 2) * Math.PI) / 180, a1 = (((i.r || 0) - 90 + fov / 2) * Math.PI) / 180, cx = i.x + (i.w || 12) / 2, cy = i.y + (i.h || 12) / 2;
        g += `<path d="M${cx} ${cy}L${cx + R * Math.cos(a0)} ${cy + R * Math.sin(a0)}A${R} ${R} 0 0 1 ${cx + R * Math.cos(a1)} ${cy + R * Math.sin(a1)}Z" fill="#f59e0b" fill-opacity=".28" stroke="#f59e0b" stroke-width="1.5"><title>Bewegung erkannt</title></path>`;
      });
      if (g) svg.insertAdjacentHTML("beforeend", `<g class="grvb" pointer-events="none">${g}</g>`);
    });
  }
  _blState() {    // "" = frei · "sp" = Sponsor, noch nicht frei · "none" = ohne Sponsoring · "nx" = next ohne Sponsor Max
    if (vnext(this._ver)) return !this._spnD || !this._blG || !this._blG.next || this._lgMax() ? "" : "nx";   // next: nur Max (Entwickler zählen als Max), nie ein Zeitfenster für Sponsoren
    if (!vbeta(this._ver) || !this._spnD || !this._blG || !this._blG.beta) return "";  // erst sperren, wenn Sponsor-Stand und Freigabe geladen sind
    if (this._lgMax()) return "";
    const s = this._spnS();
    if (s.active) { const f = this._blFreeAt(); return f && this._blNow() >= f ? "" : "sp"; }  // ohne Erscheinungszeit (Stempel fehlt oder verändert) bleibt gesperrt
    return "none";
  }
  _blOn() { return !!this._blState(); }
  /* ---------------- Versionen und Builds der Module ---------------- */
  _mvChip(id) {
    const m = MV[id]; if (!m) return "";
    const o = this._mvO === id;
    return `<button class="mvb${o ? " on" : ""}" data-act="mvx" data-k="${id}" aria-expanded="${o}" aria-label="Versionen und Änderungen des Moduls">v${esc(m.v)}<span class="mvbb"> · Build ${m.b}</span> ${o ? "▴" : "▾"}</button>`;
  }
  _mvVer(id) { const m = MV[id]; return m ? `${this._mvChip(id)}${this._verTag()}` : this._verTag(); }
  _mvPop(id) {
    const m = MV[id]; if (this._mvO !== id || !m) return "";
    const mm = this._mvAll().find((x) => x.id === id), st = this._mvStg(id);
    return `<div class="card mvpop"><div class="mvh"><b>${esc(mm ? "Modul " + mm.n + " · " + mm.name : id)}</b><button class="ibtn" data-act="mvx" data-k="${id}" aria-label="Schließen">${ic("close", 18)}</button></div>
      ${st ? `<div class="mvst"><em class="sxc ${STG[st[0]].c}">${STG[st[0]].t}</em> <span class="mut">Version ${st[1]}</span><br>${st[2]} ${st[3]}</div>${this._mvTrack(st[0])}<div class="mvnx"><b>Nächster Schritt:</b> ${st[4]}</div>` : ""}
      <ul class="mvlog">${m.log.map((l) => `<li><b>v${esc(l[0])} · Build ${l[1]}</b> <span class="mut">(Paket ${esc(l[2])})</span> – ${esc(l[3])}</li>`).join("")}</ul>
      <div class="mut sm">Alle Module und die Bedeutung der Stufen stehen unter Einstellungen → Versionen.</div></div>`;
  }
  /* Versionshinweis in der Kopfzeile: stabil „Version 2026.11.1“, Testversion „Beta 2026.11.2b1“. Tipp öffnet Versionen. */
  _verTag() {
    if (!this._ver) return "";
    const nx = vnext(this._ver), b = vbeta(this._ver) || nx;
    if (nx) return `<em class="ver vtag vbeta nxb" data-act="mver" role="button" tabindex="0" title="Versionen anzeigen"><i class="nxa">NEXT</i><i class="nxv">${esc(this._ver)}</i></em><em class="nxm">nur Sponsor Max</em>`;   /* Next: zweiteilige Plakette, eigene Zeile unter dem Titel */
    return `<em class="ver vtag${b ? " vbeta" : ""}" data-act="mver" role="button" tabindex="0" title="Versionen anzeigen">${b ? "Beta" : "Version"} ${esc(this._ver)}</em>`;
  }
  /* ================= Modul 14: Stromtarif · v0.6 Tarif-Dienst (Backend tarif.py) · v0.7 neue Optik · v0.9 Tarif-Check, Woche, Daten prüfen ================= */
  /* Daten: tarif_get einmal, danach Push über tarif_sub (neue Viertelstunde, Preise für morgen). Rückfall: Abruf jede Minute. */
  _tfLoad(force) {
    if (!this._hass) return;
    this._tfSub();
    if (this._tfBusy || (!force && this._tfD && Date.now() - this._tfD.ts < (this._tfUnsub ? 300000 : 60000))) return;
    this._tfBusy = true;
    this._hass.callWS({ type: "fenster_heizung/tarif_get" }).then((r) => { this._tfD = { d: r || {}, ts: Date.now() }; }).catch(() => { this._tfD = { d: { error: true }, ts: Date.now() }; })
      .finally(() => { this._tfBusy = false; this._tfRedraw(); });
  }
  _tfSub() {
    const c = this._hass && this._hass.connection;
    if (this._tfUnsub || this._tfSubTry || !c || !c.subscribeMessage) return;
    this._tfSubTry = true;
    c.subscribeMessage((m) => { const old = (this._tfD && this._tfD.d) || {}; this._tfD = { d: { ...old, ...m, found: old.found }, ts: Date.now() }; this._tfRedraw(); }, { type: "fenster_heizung/tarif_sub" })
      .then((u) => { this._tfUnsub = u; }).catch(() => { this._tfSubTry = false; });
  }
  _tfRedraw() {
    if (this._modal && this._modal.type === "tfset") this._renderModal();
    if ((this._mdActive && this._mdActive() === "dt" && !this._stOpen) || (this._tm2Shows && this._tm2Shows("dt")) || this._tfWantR) { this._tfWantR = false; this._render(); }
  }
  _tf() { const d = this._stDrOv("dt", (this._tfD && this._tfD.d) || {}); return { series: [], found: [], ...d, cfg: { src: "auto", sensor: "", boerse: "auto", add: 18.6, vat: 19, down: 3, up: 4, res: "q", win_h: 3, ...(d.cfg || {}), nne: { on: false, ht_from: 17, ht_to: 20, ht_ct: 6.1, nt_from: 0, nt_to: 6, nt_ct: -4.2, ...((d.cfg || {}).nne || {}) }, devs: { ...((d.cfg || {}).devs || {}) }, alarm: this._tfAlarmCfg((d.cfg || {}).alarm) }, now: d.now || {}, devs: d.devs || [], alarm: d.alarm || {}, alog: d.alog || [] }; }
  _tfAlarmCfg(a = {}) { const x = a || {}; return { to: x.to || [], below: { on: false, ct: 20, ...(x.below || {}) }, above: { on: false, ct: 40, ...(x.above || {}) }, neg: { on: true, ...(x.neg || {}) }, tomorrow: { on: false, ...(x.tomorrow || {}) }, lead: x.lead || 0, quiet: { on: true, from: 22, to: 7, ...(x.quiet || {}) } }; }
  /* A10: Hinweis auf der Startseite, sobald negative Preise bekannt sind („Später“ und „Ansehen“ kommen von der Hinweise-Zentrale) */
  _tfHint() {
    this._tfLoad();
    const S = this._tf();
    if (!this._tfD || S.error || !S.neg || S.src === "fix") return null;
    const ser = (S.series || []).filter((x) => x.s + x.d > Date.now() / 1000), i0 = ser.findIndex((x) => x.s === S.neg.s);
    let e = S.neg.s; for (let i = Math.max(0, i0); i < ser.length && ser[i].ct < 0; i++) e = ser[i].s + ser[i].d;
    const tm = this._tfIsTomorrow(S.neg.s), now = S.neg.s * 1000 <= Date.now();
    return { k: `tf:neg:${S.neg.s}`, i: "energy", hd: "pvRoof", mod: "dt", src: "Modul 14", c: "in", r: tm ? "morgen" : now ? "jetzt" : "heute",
      t: `${now ? "Jetzt" : tm ? "Morgen" : "Heute"} ${now ? "bis " + this._tfHm(e) : this._tfHm(S.neg.s) + "–" + this._tfHm(e)} negative Strompreise`, s: `bis ${this._tfCt(S.neg.min)} ct/kWh · gut für Auto, Akku und große Verbraucher` };
  }
  /* ================= Modul 9 · Neue Optik Stufe 1 (v0.7, Konzept_Modul9_Wetter-Warnungen Teil D) =================
     D1 · Wetter-Szene als Banner: dasselbe Haus wie Startseite und Modul 1, Himmel nach Tageszeit und Wetter (_hsSky).
          Die Warnungen zeigen sich in der Szene: Baum neigt sich und Windstreifen bei Sturm, Blitz bei Gewitter, Hagelkörner,
          Eis und Schnee bei Frost und Glätte, Hitzeflimmern. Rollläden unten und Markise eingefahren, wenn eine Aktion das getan hat.
     D3 · Warnkacheln 2.0: eine Kachel je Warnung, Wert groß, Bogen gegen die Grenze, Zustandspunkt, ruhige Kacheln ohne Rahmenfarbe.
     Stufenfarben wie beim DWD: 1 gelb, 2 orange, 3 rot, 4 violett. */
  static WX_LV = { 0: ["#2dd4bf", "Ruhig"], 1: ["#facc15", "Wetterwarnung"], 2: ["#fb923c", "Markantes Wetter"], 3: ["#ef4444", "Unwetter"], 4: ["#a855f7", "Extremes Unwetter"] };
  /* ================= Modul 9 · v1.0: DWD-Wetterkarte und Rückblick ================= */
  /* Karte direkt vom Deutschen Wetterdienst (GeoServer, WMS): Warnungen der Gemeinden oder Niederschlagsradar über einer Grundkarte,
     dein Zuhause als Punkt. Projektion Web-Mercator (EPSG:3857), damit die Karte nicht verzerrt ist. Neu laden alle 5 Minuten (DWD-Vorgabe). */
  static WX_MAP_Z = { near: [0.35, "Umgebung"], region: [1.1, "Region"], de: [0, "Deutschland"] };
  /* ================= Addons (Addon-Schnittstelle API 1) =================
     Ein Addon bringt seinen Python-Teil und seine Seite (www/panel.js) selbst mit. Der Kern lädt die Liste aus
     fenster_heizung/addons_get, lädt die Seite eines aktiven Addons per import() nach und gibt ihr die Bausteine
     des Kerns (Symbole, Texte, Aufruf des Backends). Die Seite eines Addons ist ein ES-Modul:
       export default (api) => ({ page(p, m), tile(p, s), act(p, a, el), change(p, el), modal(p, type), icons, art, css })
     Aktionen eines Addons heißen data-act="adxa" data-ad="<id>" data-a="<aktion>". */
  _adState() { return (this._ad && this._ad.d) || { addons: [] }; }
  _adOn(id) { return this._adState().addons.some((a) => a.id === id && a.status === "on"); }
  /* Phase 3: Müllabfuhr und Licht sind Addons. Ihre Methoden (_mu…, _li…) bringt das Addon als Mixin mit. */
  _muOn() { return this._adOn("muell") && typeof this._mu === "function"; }
  _adLoad(force) {
    if (!this._hass || this._adBusy) return;
    if (!force && this._ad && Date.now() - this._ad.ts < 30000) return;
    this._adBusy = true;
    this._hass.callWS({ type: "fenster_heizung/addons_get" }).then((r) => { this._ad = { d: r || { addons: [] }, ts: Date.now() }; this._adImport(); })
      .catch(() => { this._ad = { d: { addons: [], error: true }, ts: Date.now() }; })
      .finally(() => { this._adBusy = false; this._render(); if (this._modal && String(this._modal.type).startsWith("ad")) this._renderModal(); });
  }
  _adMods() {
    return this._adState().addons.filter((a) => a.status === "on" && !a.ext).map((a) => ({ id: a.mid || a.id, aid: a.id, n: a.n, name: a.name, short: a.short || a.name, icon: ICONS[a.icon] ? a.icon : "puzzle", tag: a.tag, addon: true, beta: a.stage !== "stabil", stage: a.stage, ad: a }));
  }
  _adHints() { return this._adState().addons.filter((a) => a.status === "on").flatMap((a) => ((a.summary || {}).hints || []).map((h) => ({ i: ICONS[h.i] ? h.i : "info", t: esc(h.t), s: esc(h.s || ""), r: h.c === "bad" ? "jetzt" : "", c: h.c || "", mod: a.mid || a.id }))); }
  /* ================= Weihnachts-Theme (Build 1) =================
     Saison 01.12.–27.12., Phasen advent · heiligabend · feiertage · ausklang, Kerzen nach Adventssonntag, Countdown.
     Einstellungen kommen vom Backend (fenster_heizung/saison_get), das Theme-Datum rechnet das Dashboard selbst aus –
     bei „Datum simulieren“ (nur Entwickler) mit dem Versatz aus dem Backend. Die Logik entspricht saison.py. */
  async _saiLoad() { try { this._saiD = await this._hass.callWS({ type: "fenster_heizung/saison_get" }); this._saiT0 = Date.now(); } catch (_) { this._saiD = null; } }
  _saiCfg() { return { modus: "auto", lichter: true, countdown: true, icons: true, ...((this._saiD && this._saiD.cfg) || {}) }; }
  _saiNow() {
    const d = this._saiD, s = d && d.sim;
    if (s && s.on && Date.now() / 1000 < s.until) return new Date(Date.now() + s.offset * 1000);
    return new Date();
  }
  _saiSundays(y) {
    const x = new Date(y, 11, 25), back = ((x.getDay() + 6) % 7 + 1) % 7 || 7;  /* JS: Sonntag = 0 → wie Python weekday()+1 */
    const v = new Date(y, 11, 25 - back);
    return [3, 2, 1, 0].map((w) => new Date(y, 11, v.getDate() - w * 7));
  }
  _saiState(now) {
    const c = this._saiCfg(), y = now.getFullYear(), m = now.getMonth(), dd = now.getDate(), day = new Date(y, m, dd);
    const inS = m === 11 && dd >= 1 && dd <= 27;
    let ph = !inS ? "aus" : dd <= 23 ? "advent" : dd === 24 ? "heiligabend" : dd <= 26 ? "feiertage" : "ausklang";
    if (c.modus === "an" && ph === "aus") ph = "advent";
    const vis = c.modus === "an" || ((c.modus === "auto" || c.modus === "akzente") && inS);
    const kz = day > new Date(y, 11, 27) ? 0 : this._saiSundays(y).filter((s) => s <= day).length;
    let ha = new Date(y, 11, 24); if (day > ha) ha = new Date(y + 1, 11, 24);
    const tage = Math.round((ha - day) / 864e5);
    const anim = ((this._cfg.layout.rk || {}).anim) !== "aus";
    return { ph, vis, kz, tage, mv: vis && c.modus !== "akzente" && anim, key: `${ph}|${vis}|${kz}|${tage}|${c.modus}`, day };
  }
  _sai() {
    const s = this._saiState(this._saiNow()), r = this._n2Ruhe ? this._n2Ruhe() : "lebendig";
    if (s.vis && (r === "wichtig" || (r === "ruhig" && !this._n2AufStart()))) return { ...s, vis: false, mv: false };   /* next2 N2.5: Ruhig = Schmuck nur auf der Startseite */
    return s;
  }
  /* Jede Sekunde aus _tick: nur neu zeichnen, wenn sich am Theme etwas ändert (Tageswechsel, Ende der Simulation) */
  _saiTick() {
    if (!this._saiD) return;
    const k = this._sai().key;
    if (this._saiK !== undefined && this._saiK !== k) { this._saiK = k; if (this._advLoad) Promise.all([this._advLoad(), this._spnLoad ? this._spnLoad().catch(() => {}) : null]).then(() => { this._render(); if (this._modal && this._modal.type === "advent") this._renderModal(); }); this._render(); if (this._modal && (this._modal.type === "look" || this._modal.type === "sai")) this._renderModal(); return; }
    this._saiK = k;
  }
  _saiKranz(n, w = 30) {
    const xs = [8, 20, 32, 44];
    const c = xs.map((x, i) => `<rect x="${x}" y="14" width="6" height="13" rx="1" fill="#e05a6b" opacity="${i < n ? 1 : 0.38}"/>${i < n ? `<ellipse cx="${x + 3}" cy="10" rx="2.3" ry="3.7" fill="#f4d58d"/><ellipse cx="${x + 3}" cy="11" rx="1" ry="1.8" fill="#fff"/>` : ""}`).join("");
    return `<svg class="saiK" width="${w}" height="${Math.round(w * 0.6)}" viewBox="0 0 58 34" aria-hidden="true"><ellipse cx="29" cy="28" rx="27" ry="6" fill="#2d7a5c"/><circle cx="10" cy="29" r="2" fill="#e05a6b"/><circle cx="29" cy="31" r="2" fill="#e05a6b"/><circle cx="48" cy="29" r="2" fill="#e05a6b"/>${c}</svg>`;
  }
  _saiText(s) {
    if (s.ph === "heiligabend") return "Frohe Weihnachten!";
    if (s.ph === "feiertage") return `${s.day.getDate() === 25 ? "1." : "2."} Weihnachtsfeiertag`;
    if (s.ph === "ausklang") return "Bis nächstes Jahr";
    const adv = s.kz ? `${s.kz}. Advent` : "Advent";
    return this._saiCfg().countdown ? `${adv} · noch ${s.tage} ${s.tage === 1 ? "Tag" : "Tage"}` : adv;
  }
  /* Ebene 1: Lichterkette, Schnee und Kranz-Chip an jede Kopfkarte im Inhalt hängen – auch an die Addons.
     Läuft nach jedem Zeichnen (aus _render), Karten mit eigener Deko (Modul 1, Startseite) werden übersprungen. */
  _saiDeco(root) {
    if (!root || !this._saiD) return;
    const s = this._sai(); if (!s.vis) return;
    const L = this._saiLights(14), S = this._saiSnow ? this._saiSnow() : "", K = this._saiChip();
    root.querySelectorAll("#main .card.hero.mh").forEach((h) => {
      if (h.dataset.sai || h.querySelector(":scope > .saiL, .saiC")) return;
      h.dataset.sai = "1"; h.classList.add("saiH", "saiX");
      if (L || S) h.insertAdjacentHTML("afterbegin", L + S);
      const c = h.querySelector(":scope > .chips, :scope .chips");
      if (c && K) c.insertAdjacentHTML("afterbegin", K);
    });
    /* Neuer Stil (Next): Köpfe der Startseite und der Module; Lichterkette, Kranz-Chip als erste Pille, Schnee nur auf der Startseite */
    root.querySelectorAll("#main .s2kopf, #main .card.s2mu").forEach((h) => {
      if (h.dataset.sai) return; h.dataset.sai = "1"; h.classList.add("saiB");
      h.insertAdjacentHTML("afterbegin", L + (h.classList.contains("s2mod") || h.classList.contains("s2mu") ? "" : S));
      if (!K || h.querySelector(".saiC")) return;  // Modul 1 setzt den Kranz-Chip schon selbst in seine Pillen
      let p = h.querySelector(":scope > .s2pills");
      if (p) p.insertAdjacentHTML("afterbegin", K);
      else { const hd = h.querySelector(":scope > .s2hd, :scope > .s2mh, :scope > .s2strip"); if (hd) hd.insertAdjacentHTML("afterend", `<div class="s2pills first">${K}</div>`); }
    });
    /* Module mit eigenem Banner (nicht „card hero mh“): 0 Haus & Grundriss, 9 Wetter, 11 Melder, 14 Stromtarif, 17 Müll, 18 Licht, 19 Hausfluss */
    root.querySelectorAll("#main .card.wxbn, #main .card.sfbn, #main .card.tfbnr, #main .card.efband, #main .card.mubn, #main .grh, #main .l3hero").forEach((h) => {
      if (h.dataset.sai || h.querySelector(":scope > .saiL, .saiC")) return;
      h.dataset.sai = "1"; h.classList.add("saiB");
      if (L || S) h.insertAdjacentHTML("afterbegin", L + S);
      if (!K) return;
      const c = h.querySelector(".chips, .grcs");
      if (c) c.insertAdjacentHTML("afterbegin", K); else h.insertAdjacentHTML("beforeend", `<span class="saiFC">${K}</span>`);
    });
  }
  _saiChip() { const s = this._sai(); return s.vis ? `<span class="chip saiC"${this._advOn && this._advOn() ? ` data-act="advxkal" role="button" tabindex="0"` : ""}>${this._saiKranz(s.kz, 30)}${esc(this._saiText(s))}</span>` : ""; }
  /* ================= Adventskalender (Weihnachts-Theme Build 2) =================
     Varianten A (Raster, 24 Türchen) und B (Kranz, kompakt), Türchen öffnen, nachholen, Rückblick, Inhalte mit echten Werten,
     Schneefall. Stand und Inhalte kommen vom Backend (fenster_heizung/advent_get), Werte füllt das Dashboard selbst ein. */
  static ADV_ORDER = [7, 15, 2, 21, 11, 4, 18, 1, 13, 9, 22, 6, 16, 3, 20, 10, 14, 19, 5, 12, 17, 23, 8];
  async _advLoad() { try { this._advD = await this._hass.callWS({ type: "fenster_heizung/advent_get" }); } catch (_) { this._advD = null; } }
  _advOn() { const d = this._advD; return !!(d && d.sichtbar && d.haben_inhalt && this._saiCfg().modus !== "aus"); }
  _mdBar() {
    if (this._mrMob && this._mrMob()) return this._mrMobBar();   /* Handy (next, ab n51) */
    if (this._mrOn()) return this._mrBar();   /* Modul-Rad (next, nur Desktop) */
    const a = this._mdActive(), bad = this._wwProblems().some((p) => p[0] === "bad" || p[0] === "warn");
    return `<nav class="mbar" aria-label="Module">${this._mxIns(this._mdList().map((m) => `<button class="mtab ${a === m.id ? "sel" : ""}" data-act="mdgo" data-k="${m.id}" aria-pressed="${a === m.id}">${ic(m.icon, 20)}<span><small>${m.n || m.num0 ? "Modul " + m.n : m.start ? "Übersicht" : "Eigenes Modul"}${this._mvTab(m.id)[0]}</small><b>${esc(m.short)}</b></span>${m.id === "ww" && bad ? `<i class="mdot" title="Hinweise vorhanden"></i>` : this._mvTab(m.id)[1]}${modSt(m) ? `<em class="${STG[modSt(m)].c}">${STG[modSt(m)].t}</em>` : ""}</button>`))}${this._labTab()}${this._admin() && this._stoCfg().tab ? `<button class="mtab sto" data-act="igopen" aria-label="Store: Integrationen und Dienste">${ic("puzzle", 20)}<span><small>Entdecken</small><b>Store</b></span>${this._stoTodoJetzt() ? `<i class="sdot">${this._stoTodoJetzt()}</i>` : ""}</button>` : `<button class="mtab add" data-act="mdmgr" aria-label="Module verwalten">${ic("plus", 18)}<span><small>Erweitern</small><b>Module</b></span></button>`}${this._mrOnBtn()}</nav>`;
  }
  /* Zurück zur Startseite: in jedem Modul steht unter den Knöpfen der Kopfleiste ein Viereck mit Haus und „Start“ (blau abgesetzt).
     Nur wenn die Startseite eingeschaltet ist und man nicht schon auf ihr ist; der Tablet-Modus hat eine eigene Leiste. */
  _barR(btns, a) {
    if (a === "st" || !this._hzOn() || !this._mdList().some((m) => m.start)) return btns;
    return `<div class="barR"><div class="barB">${btns}</div><button class="hzbk" data-act="mdgo" data-k="st" aria-label="Zurück zur Startseite" title="Zurück zur Startseite">${ic("home", 20)}<span>Start</span></button></div>`;
  }
  _mdRender() {
    const sr = this.shadowRoot, a = this._mdActive(), m = this._mdList().find((x) => x.id === a), adm = this._admin();
    let body = "", pills = "";
    if (a === "ww") { body = this._wwPage(); pills = adm ? `<button class="pillbtn" data-act="mdst" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>${this._wwConfigured() ? this._mpPill() : ""}` : ""; this._wwLoad(); }
    else if (a === "gs") { body = this._gsPage(); pills = adm ? `<button class="pillbtn" data-act="mdst" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>${this._gsState().devices.length && !this._gsDet ? this._mpPill() : ""}` : ""; }
    else if (a === "st") { body = this._hzPage(); pills = adm ? `<button class="pillbtn" data-act="mdst" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>${this._edit ? `<button class="pillbtn pri" data-act="done">${ic("check", 16)}<span class="bl">Fertig</span></button>` : `<button class="pillbtn" data-act="edit">${ic("pencil", 16)}<span class="bl">Anpassen</span></button>`}` : ""; }
    else if (a === "mu" && this._muOn()) { body = this._n2MuAn && this._n2MuAn() && this._n2MuPage ? this._n2MuPage() : (this._muHero ? this._muHero() : this._modHeroFor("mu")) + this._muPage(); pills = adm ? `<button class="pillbtn" data-act="mdst" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>${this._edit ? `<button class="pillbtn pri" data-act="done">${ic("check", 16)}<span class="bl">Fertig</span></button>` : `<button class="pillbtn" data-act="edit">${ic("pencil", 16)}<span class="bl">Anpassen</span></button>`}` : ""; this._muLoad(); }
    else if (a === "mk" && this._n2MkAn && this._n2MkAn()) { body = this._n2MkPage(); }
    else if (a === "gr") { body = this._grPage(); }
    else if (a === "li" && this._liOn()) { body = this._n2LiAn && this._n2LiAn() && this._n2LiPage ? this._n2LiPage() : this._modHeroFor("li") + this._liPage(); pills = adm ? `<button class="pillbtn" data-act="mdst" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>` : ""; }
    else if (a === "ef") { body = this._efPage(); pills = adm ? `<button class="pillbtn" data-act="mdst" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>` : ""; }
    else if (this._n2Direkt && this._n2Direkt(a)) { body = this._n2Direkt(a); }   /* N6.7a: neue Module zeichnen direkt aus dem Modulregister */
    else if (m.addon) { body = this._adPage(m); pills = adm ? `<button class="pillbtn" data-act="mdst" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>` : ""; }
    else if (m.beta) { body = this._betaPage(a); pills = adm ? `<button class="pillbtn" data-act="mdst" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>${a === "sf" && this._sfNew() && this._sfTab() === "ov" && !this._sfV ? this._mpPill() : ""}` : ""; }
    else if (a === "en") { body = this._enPage(); pills = adm ? `<button class="pillbtn" data-act="mdst" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>${this._enConfigured() ? this._mpPill() : ""}` : ""; }
    else body = `<div class="card empty">${ic("puzzle", 36)}<div style="margin:10px 0 4px;font-weight:700;color:var(--primary-text-color)">${esc(m.name)}</div>Dieses Modul wird aus <code>${esc(m.ext.url)}</code> geladen.<br><span class="sm">Externe Module werden in einer späteren Version geladen.</span></div>`;
    if (a !== "ww" && a !== "en" && a !== "gs" && a !== "mu" && a !== "li" && a !== "st" && !m.beta && !m.addon && adm) pills = `<button class="pillbtn" data-act="mdst" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>`;
    /* Modul 8: „Anpassen“ nur im Register Statistik (Karten verschieben und ausblenden) */
    if (a === "ev" && adm && this._wbOn() && this._wbStT() === "stat") pills += this._mpPill();
    sr.getElementById("main").innerHTML = `
      <div class="bar${this._narrow ? " nar" : ""}">${this._narrow ? `<button class="ib0" data-act="menu" aria-label="Menü">${ic("menu", 24)}</button>` : ""}
        <div class="brand"><img class="blogo" src="${ICON_URL}" alt="" draggable="false"><div><em class="pn">${esc(PRODUCT)}</em><b>${m.n || m.num0 ? `<i class="mn">Modul ${m.n} – </i>` : ""}${esc(m.name)}</b><span>${modSt(m) ? `<em class="${STG[modSt(m)].c}">${STG[modSt(m)].h}</em>` : ""}${MV[a] ? this._mvChip(a) : ""}<em class="tag">${esc(m.tag)}</em>${this._labHdr(a)}${MV[a] ? this._verTag() : this._mvVer(a)}</span></div></div>${this._barR(`${this._tmBtn()}${this._spnBtn()}${this._stoBtn()}${pills}`, a)}</div>
      ${this._mdBar()}<div class="wrap">${this._mvPop(a)}${this._tmHint()}${this._labCards(a)}${body}</div>`;
    /* Das Banner steht in jedem Modul ganz oben, auch wenn davor Labs-Karten oder Hinweise erzeugt werden. */
    const wr = sr.getElementById("main").querySelector(".wrap"), hb = wr && wr.querySelector(":scope > .hero.mh, :scope > .s2kopf");
    if (hb && wr.firstElementChild !== hb) wr.insertBefore(hb, wr.firstChild);
    if (this._n2MsAttach) this._n2MsAttach();
  }
  _wwConfigured() { const e = this._mdState().ww.ent; return !!(e.top || e.mid || e.bot || e.pump); }

  /* ================= Modul 3: Energie-Übersicht ================= */
  /* v1.1: Zeitraum Tag, Woche, Monat, Jahr nach Kalender, Blättern mit ‹ ›, Vergleich zur Vorperiode */
  _enState() {
    if (!this._ens) {
      let s = {}; try { s = JSON.parse(swLS.getItem("fh_energy") || "{}") || {}; } catch (_) { /* Speicher gesperrt */ }
      const d = JSON.parse(JSON.stringify(EN_DEF));
      this._ens = { ...d, range: EN_RANGES.includes(s.range) ? s.range : "day", off: 0, ring: s.ring === "now" ? "now" : "aut", cmp: s.cmp === "off" ? "off" : "prev", hl: "", ent: { ...d.ent, ...(s.ent || {}) }, sign: s.sign || "", bsign: s.bsign || "charge", bmode: s.bmode === "two" ? "two" : "one", pvn: "", pv2n: "" };
    }
    return this._ens;
  }
  _enOn() { return this._enState().on !== false; }
  _enGrid() { const E = this._enState(), p = this._pv(); return { ent: E.ent.grid || p.sensor || "", sign: E.sign || p.sign || "export" }; }
  _enW(eid) {
    const st = eid && this._hass.states[eid]; if (!st) return null;
    let v = parseFloat(String(st.state).replace(",", ".")); if (!isFinite(v)) return null;
    if ((st.attributes || {}).unit_of_measurement === "kW") v *= 1000;
    return v;
  }
  /* Solar-Leistung: Wechselrichter melden nachts oft „nicht verfügbar“ (= 0 W); negative Kleinstwerte werden auf 0 gesetzt */
  _enPv1(id) {
    const st = id && this._hass.states[id]; if (!st) return null;
    if (["unavailable", "unknown", ""].includes(String(st.state))) return 0;
    const v = this._enW(id); return v == null ? 0 : Math.max(0, v);
  }
  /* zweite Solaranlage (zum Beispiel Balkonkraftwerk) wird addiert; fehlt sie, zählt nur die erste */
  _enPvW() { const p = this._enPvParts(); return p ? p.a + p.b : null; }
  _enPvParts() {
    const E = this._enState(), a = this._enPv1(E.ent.pv); if (a == null) return null;
    const b = E.ent.pv2 ? this._enPv1(E.ent.pv2) : null; return { a, b: b == null ? 0 : b, has2: !!E.ent.pv2 && b != null };
  }
  _enNow() {
    const E = this._enState(), g = this._enGrid(), pv = this._enPvW(), gr = this._enW(g.ent), b = this._enBatW();
    if (pv == null || gr == null) return null;
    const exp = g.sign === "import" ? -gr : gr, bc = b == null ? 0 : b;
    const house = E.ent.house && this._enW(E.ent.house) != null ? this._enW(E.ent.house) : Math.max(0, pv - exp - bc);
    const e = Math.max(0, exp), imp = Math.max(0, -exp), c = Math.max(0, bc), dis = Math.max(0, -bc);
    const pp = this._enPvParts(); return { pv, pva: pp ? pp.a : pv, pvb: pp && pp.has2 ? pp.b : null, exp: e, imp, house, bc: c, dis, pv2h: Math.min(house, Math.max(0, pv - e - c)), pv2b: c, b2h: dis, g2h: imp, soc: this._enSocAll(), hasBat: b != null };
  }
  /* Speicher: der erste steht in E.ent (bat/bchg/bdis), weitere in E.bats. Nur Speicher mit Leistungssensor zählen. */
  _enBats() {
    const E = this._enState(), f = { id: "b1", mode: E.bmode === "two" ? "two" : "one", sign: E.bsign, bat: E.ent.bat, bchg: E.ent.bchg, bdis: E.ent.bdis, soc: this._pv().soc_sensor || "", cap: Number(E.bcap) || 0 };
    return [f, ...(E.bats || [])].map((b, i) => ({ ...b, n: this._enBatNm(i) })).filter((b) => (b.mode === "two" ? b.bchg || b.bdis : b.bat));
  }
  _enBatNm(i) { const E = this._enState(), multi = (E.bats || []).length > 0; return i ? (E.bats[i - 1] || {}).n || `Speicher ${i + 1}` : E.batn || (multi ? "Speicher 1" : "Batterie"); }
  /* Leistungssensoren aller Speicher mit Richtung: +1 = positiver Wert lädt, −1 = positiver Wert entlädt; two = eigener Sensor je Richtung */
  _enBatSig() { return this._enBats().flatMap((b) => (b.mode === "two" ? [b.bchg && { id: b.bchg, k: 1, two: true }, b.bdis && { id: b.bdis, k: -1, two: true }].filter(Boolean) : [{ id: b.bat, k: b.sign === "discharge" ? -1 : 1 }])); }
  _enBatSum(sig, v) { if (!v.length || v.every((x) => x == null)) return null; return sig.reduce((a, x, i) => a + (x.two ? Math.max(0, v[i] || 0) : v[i] || 0) * x.k, 0); }
  /* Batterie-Leistung in W, Laden positiv. Alle Speicher zusammen; lädt einer den anderen, hebt sich das auf. */
  _enBatW() { const s = this._enBatSig(); return this._enBatSum(s, s.map((x) => this._enW(x.id))); }
}
/* next2 N6.1b: Platzhalter für die ausgelagerten Methoden. Der erste Aufruf einer Methode, deren Paket noch nicht geladen ist,
   holt das Paket sofort (swMethodenSync) und führt dann die echte Methode aus. Die Seite zeigt also nie einen Fehler. */
(function () {
  const P = FensterHeizungPanel.prototype;
  for (const n of SW_LAZY_METHODEN) {
    const st = function (...a) {
      swMethodenSync();
      const f = P[n];
      if (f === st) throw new Error("Methode nicht geladen: " + n);
      return f.apply(this, a);
    };
    Object.defineProperty(P, n, { configurable: true, writable: true, enumerable: false, value: st });
  }
})();
if (!customElements.get("fenster-heizung-panel")) customElements.define("fenster-heizung-panel", FensterHeizungPanel);   /* auch von der Dashboard-Karte nachgeladen */
/* next2 – neue Oberfläche (Lit + TypeScript). Automatisch aus frontend-next2/ erzeugt (esbuild). Nicht von Hand ändern. */
"use strict";(()=>{var Ke=globalThis,Je=Ke.ShadowRoot&&(Ke.ShadyCSS===void 0||Ke.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,ut=Symbol(),Ut=new WeakMap,oe=class{constructor(e,t,s){if(this._$cssResult$=!0,s!==ut)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(Je&&e===void 0){let s=t!==void 0&&t.length===1;s&&(e=Ut.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),s&&Ut.set(t,e))}return e}toString(){return this.cssText}},Xe=i=>new oe(typeof i=="string"?i:i+"",void 0,ut),h=(i,...e)=>{let t=i.length===1?i[0]:e.reduce((s,r,a)=>s+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+i[a+1],i[0]);return new oe(t,i,ut)},jt=(i,e)=>{if(Je)i.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let s=document.createElement("style"),r=Ke.litNonce;r!==void 0&&s.setAttribute("nonce",r),s.textContent=t.cssText,i.appendChild(s)}},ft=Je?i=>i:i=>i instanceof CSSStyleSheet?(e=>{let t="";for(let s of e.cssRules)t+=s.cssText;return Xe(t)})(i):i;var{is:Es,defineProperty:As,getOwnPropertyDescriptor:Ss,getOwnPropertyNames:Ms,getOwnPropertySymbols:Rs,getPrototypeOf:Cs}=Object,Ye=globalThis,Vt=Ye.trustedTypes,Ts=Vt?Vt.emptyScript:"",Ls=Ye.reactiveElementPolyfillSupport,le=(i,e)=>i,mt={toAttribute(i,e){switch(e){case Boolean:i=i?Ts:null;break;case Object:case Array:i=i==null?i:JSON.stringify(i)}return i},fromAttribute(i,e){let t=i;switch(e){case Boolean:t=i!==null;break;case Number:t=i===null?null:Number(i);break;case Object:case Array:try{t=JSON.parse(i)}catch{t=null}}return t}},Gt=(i,e)=>!Es(i,e),It={attribute:!0,type:String,converter:mt,reflect:!1,useDefault:!1,hasChanged:Gt};Symbol.metadata??=Symbol("metadata"),Ye.litPropertyMetadata??=new WeakMap;var W=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=It){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let s=Symbol(),r=this.getPropertyDescriptor(e,s,t);r!==void 0&&As(this.prototype,e,r)}}static getPropertyDescriptor(e,t,s){let{get:r,set:a}=Ss(this.prototype,e)??{get(){return this[t]},set(o){this[t]=o}};return{get:r,set(o){let l=r?.call(this);a?.call(this,o),this.requestUpdate(e,l,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??It}static _$Ei(){if(this.hasOwnProperty(le("elementProperties")))return;let e=Cs(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(le("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(le("properties"))){let t=this.properties,s=[...Ms(t),...Rs(t)];for(let r of s)this.createProperty(r,t[r])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[s,r]of t)this.elementProperties.set(s,r)}this._$Eh=new Map;for(let[t,s]of this.elementProperties){let r=this._$Eu(t,s);r!==void 0&&this._$Eh.set(r,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let s=new Set(e.flat(1/0).reverse());for(let r of s)t.unshift(ft(r))}else e!==void 0&&t.push(ft(e));return t}static _$Eu(e,t){let s=t.attribute;return s===!1?void 0:typeof s=="string"?s:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let s of t.keys())this.hasOwnProperty(s)&&(e.set(s,this[s]),delete this[s]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return jt(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,s){this._$AK(e,s)}_$ET(e,t){let s=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,s);if(r!==void 0&&s.reflect===!0){let a=(s.converter?.toAttribute!==void 0?s.converter:mt).toAttribute(t,s.type);this._$Em=e,a==null?this.removeAttribute(r):this.setAttribute(r,a),this._$Em=null}}_$AK(e,t){let s=this.constructor,r=s._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let a=s.getPropertyOptions(r),o=typeof a.converter=="function"?{fromAttribute:a.converter}:a.converter?.fromAttribute!==void 0?a.converter:mt;this._$Em=r;let l=o.fromAttribute(t,a.type);this[r]=l??this._$Ej?.get(r)??l,this._$Em=null}}requestUpdate(e,t,s,r=!1,a){if(e!==void 0){let o=this.constructor;if(r===!1&&(a=this[e]),s??=o.getPropertyOptions(e),!((s.hasChanged??Gt)(a,t)||s.useDefault&&s.reflect&&a===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,s))))return;this.C(e,t,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:s,reflect:r,wrapped:a},o){s&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),a!==!0||o!==void 0)||(this._$AL.has(e)||(this.hasUpdated||s||(t=void 0),this._$AL.set(e,t)),r===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[r,a]of this._$Ep)this[r]=a;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[r,a]of s){let{wrapped:o}=a,l=this[r];o!==!0||this._$AL.has(r)||l===void 0||this.C(r,void 0,a,l)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(t)):this._$EM()}catch(s){throw e=!1,this._$EM(),s}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};W.elementStyles=[],W.shadowRootOptions={mode:"open"},W[le("elementProperties")]=new Map,W[le("finalized")]=new Map,Ls?.({ReactiveElement:W}),(Ye.reactiveElementVersions??=[]).push("2.1.2");var $t=globalThis,Ft=i=>i,Qe=$t.trustedTypes,qt=Qe?Qe.createPolicy("lit-html",{createHTML:i=>i}):void 0,Qt="$lit$",U=`lit$${Math.random().toFixed(9).slice(2)}$`,es="?"+U,Ns=`<${es}>`,q=document,he=()=>q.createComment(""),pe=i=>i===null||typeof i!="object"&&typeof i!="function",yt=Array.isArray,Hs=i=>yt(i)||typeof i?.[Symbol.iterator]=="function",gt=`[ 	
\f\r]`,de=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Zt=/-->/g,Kt=/>/g,G=RegExp(`>|${gt}(?:([^\\s"'>=/]+)(${gt}*=${gt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Jt=/'/g,Xt=/"/g,ts=/^(?:script|style|textarea|title)$/i,zt=i=>(e,...t)=>({_$litType$:i,strings:e,values:t}),n=zt(1),R=zt(2),ur=zt(3),O=Symbol.for("lit-noChange"),d=Symbol.for("lit-nothing"),Yt=new WeakMap,F=q.createTreeWalker(q,129);function ss(i,e){if(!yt(i)||!i.hasOwnProperty("raw"))throw Error("invalid template strings array");return qt!==void 0?qt.createHTML(e):e}var Ds=(i,e)=>{let t=i.length-1,s=[],r,a=e===2?"<svg>":e===3?"<math>":"",o=de;for(let l=0;l<t;l++){let u=i[l],b,f,w=-1,x=0;for(;x<u.length&&(o.lastIndex=x,f=o.exec(u),f!==null);)x=o.lastIndex,o===de?f[1]==="!--"?o=Zt:f[1]!==void 0?o=Kt:f[2]!==void 0?(ts.test(f[2])&&(r=RegExp("</"+f[2],"g")),o=G):f[3]!==void 0&&(o=G):o===G?f[0]===">"?(o=r??de,w=-1):f[1]===void 0?w=-2:(w=o.lastIndex-f[2].length,b=f[1],o=f[3]===void 0?G:f[3]==='"'?Xt:Jt):o===Xt||o===Jt?o=G:o===Zt||o===Kt?o=de:(o=G,r=void 0);let A=o===G&&i[l+1].startsWith("/>")?" ":"";a+=o===de?u+Ns:w>=0?(s.push(b),u.slice(0,w)+Qt+u.slice(w)+U+A):u+U+(w===-2?l:A)}return[ss(i,a+(i[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),s]},ce=class i{constructor({strings:e,_$litType$:t},s){let r;this.parts=[];let a=0,o=0,l=e.length-1,u=this.parts,[b,f]=Ds(e,t);if(this.el=i.createElement(b,s),F.currentNode=this.el.content,t===2||t===3){let w=this.el.content.firstChild;w.replaceWith(...w.childNodes)}for(;(r=F.nextNode())!==null&&u.length<l;){if(r.nodeType===1){if(r.hasAttributes())for(let w of r.getAttributeNames())if(w.endsWith(Qt)){let x=f[o++],A=r.getAttribute(w).split(U),C=/([.?@])?(.*)/.exec(x);u.push({type:1,index:a,name:C[2],strings:A,ctor:C[1]==="."?wt:C[1]==="?"?vt:C[1]==="@"?xt:X}),r.removeAttribute(w)}else w.startsWith(U)&&(u.push({type:6,index:a}),r.removeAttribute(w));if(ts.test(r.tagName)){let w=r.textContent.split(U),x=w.length-1;if(x>0){r.textContent=Qe?Qe.emptyScript:"";for(let A=0;A<x;A++)r.append(w[A],he()),F.nextNode(),u.push({type:2,index:++a});r.append(w[x],he())}}}else if(r.nodeType===8)if(r.data===es)u.push({type:2,index:a});else{let w=-1;for(;(w=r.data.indexOf(U,w+1))!==-1;)u.push({type:7,index:a}),w+=U.length-1}a++}}static createElement(e,t){let s=q.createElement("template");return s.innerHTML=e,s}};function J(i,e,t=i,s){if(e===O)return e;let r=s!==void 0?t._$Co?.[s]:t._$Cl,a=pe(e)?void 0:e._$litDirective$;return r?.constructor!==a&&(r?._$AO?.(!1),a===void 0?r=void 0:(r=new a(i),r._$AT(i,t,s)),s!==void 0?(t._$Co??=[])[s]=r:t._$Cl=r),r!==void 0&&(e=J(i,r._$AS(i,e.values),r,s)),e}var bt=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:s}=this._$AD,r=(e?.creationScope??q).importNode(t,!0);F.currentNode=r;let a=F.nextNode(),o=0,l=0,u=s[0];for(;u!==void 0;){if(o===u.index){let b;u.type===2?b=new ue(a,a.nextSibling,this,e):u.type===1?b=new u.ctor(a,u.name,u.strings,this,e):u.type===6&&(b=new kt(a,this,e)),this._$AV.push(b),u=s[++l]}o!==u?.index&&(a=F.nextNode(),o++)}return F.currentNode=q,r}p(e){let t=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(e,s,t),t+=s.strings.length-2):s._$AI(e[t])),t++}},ue=class i{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,s,r){this.type=2,this._$AH=d,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=s,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=J(this,e,t),pe(e)?e===d||e==null||e===""?(this._$AH!==d&&this._$AR(),this._$AH=d):e!==this._$AH&&e!==O&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Hs(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==d&&pe(this._$AH)?this._$AA.nextSibling.data=e:this.T(q.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:s}=e,r=typeof s=="number"?this._$AC(e):(s.el===void 0&&(s.el=ce.createElement(ss(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===r)this._$AH.p(t);else{let a=new bt(r,this),o=a.u(this.options);a.p(t),this.T(o),this._$AH=a}}_$AC(e){let t=Yt.get(e.strings);return t===void 0&&Yt.set(e.strings,t=new ce(e)),t}k(e){yt(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,s,r=0;for(let a of e)r===t.length?t.push(s=new i(this.O(he()),this.O(he()),this,this.options)):s=t[r],s._$AI(a),r++;r<t.length&&(this._$AR(s&&s._$AB.nextSibling,r),t.length=r)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let s=Ft(e).nextSibling;Ft(e).remove(),e=s}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},X=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,s,r,a){this.type=1,this._$AH=d,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=a,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=d}_$AI(e,t=this,s,r){let a=this.strings,o=!1;if(a===void 0)e=J(this,e,t,0),o=!pe(e)||e!==this._$AH&&e!==O,o&&(this._$AH=e);else{let l=e,u,b;for(e=a[0],u=0;u<a.length-1;u++)b=J(this,l[s+u],t,u),b===O&&(b=this._$AH[u]),o||=!pe(b)||b!==this._$AH[u],b===d?e=d:e!==d&&(e+=(b??"")+a[u+1]),this._$AH[u]=b}o&&!r&&this.j(e)}j(e){e===d?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},wt=class extends X{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===d?void 0:e}},vt=class extends X{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==d)}},xt=class extends X{constructor(e,t,s,r,a){super(e,t,s,r,a),this.type=5}_$AI(e,t=this){if((e=J(this,e,t,0)??d)===O)return;let s=this._$AH,r=e===d&&s!==d||e.capture!==s.capture||e.once!==s.once||e.passive!==s.passive,a=e!==d&&(s===d||r);r&&this.element.removeEventListener(this.name,this,s),a&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},kt=class{constructor(e,t,s){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(e){J(this,e)}};var Ps=$t.litHtmlPolyfillSupport;Ps?.(ce,ue),($t.litHtmlVersions??=[]).push("3.3.3");var rs=(i,e,t)=>{let s=t?.renderBefore??e,r=s._$litPart$;if(r===void 0){let a=t?.renderBefore??null;s._$litPart$=r=new ue(e.insertBefore(he(),a),a,void 0,t??{})}return r._$AI(i),r};var _t=globalThis,p=class extends W{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=rs(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return O}};p._$litElement$=!0,p.finalized=!0,_t.litElementHydrateSupport?.({LitElement:p});var Ws=_t.litElementPolyfillSupport;Ws?.({LitElement:p});(_t.litElementVersions??=[]).push("4.2.2");function c(i,e){customElements.get(i)||customElements.define(i,e)}var fe=class extends p{constructor(){super(),this.version=""}render(){return n`<b>next2</b><span>Werkzeug bereit${this.version?n` · ${this.version}`:""}</span>`}};fe.properties={version:{type:String}},fe.styles=h`
    :host { display: inline-flex; align-items: center; gap: 8px; font: 600 13px/1.2 Roboto, Arial, sans-serif; color: var(--primary-text-color, #e8eef7); }
    b { color: #2dd4bf; }
  `;c("sw-hallo",fe);var et={dunkel:{grund:"#0b0f15",flaeche1:"#121821",flaeche2:"#18202b",flaeche3:"#202a37",linie:"rgba(255,255,255,.07)",linie2:"rgba(255,255,255,.12)",text:"#e8eef7",leise:"#8b98ab",leiser:"#7d8aa0"},hell:{grund:"#eef2f7",flaeche1:"#ffffff",flaeche2:"#f3f6fa",flaeche3:"#e3e8ef",linie:"rgba(15,23,42,.08)",linie2:"rgba(15,23,42,.14)",text:"#0f172a",leise:"#5b6b80",leiser:"#5d6d82"}},tt={dunkel:{akzent:"#2dd4bf","auf-akzent":"#042f2a",sonne:"#fbbf24",gut:"#34d399",schlecht:"#f87171",info:"#60a5fa",warnung:"#fb923c","auf-info":"#0b1220","auf-warnung":"#1a1200"},hell:{akzent:"#0f766e","auf-akzent":"#ffffff",sonne:"#b45309",gut:"#047857",schlecht:"#dc2626",info:"#2563eb",warnung:"#c2410c","auf-info":"#ffffff","auf-warnung":"#ffffff"}},Et={st:"#6f97e8",gr:"#60a5fa",fh:"#fb923c",ww:"#f87171",en:"#facc15",gs:"#fbbf24",lu:"#67e8f9",rb:"#c4b5fd",wp:"#ef4444",ev:"#60a5fa",wx:"#38bdf8",ga:"#4ade80",sf:"#f43f5e",pl:"#06b6d4",bt:"#a78bfa",dt:"#e879f9",wa:"#94a3b8",sp:"#fde047",mu:"#84cc16",li:"#fde68a",ef:"#2dd4bf",ab:"#34d399",sr:"#c084fc",mk:"#f472b6"},st={familie:'Roboto, "Noto Sans", system-ui, -apple-system, "Segoe UI", sans-serif',anzeige:"700 40px/1.1",titel:"700 24px/1.2",abschnitt:"600 17px/1.3",text:"500 14px/1.45",klein:"500 12px/1.4",etikett:"700 10.5px/1.3"},At={1:"4px",2:"8px",3:"12px",4:"16px",6:"24px",8:"32px",12:"48px"},St={chip:"999px",knopf:"12px",karte:"18px",flaeche:"22px"},is={dunkel:{ebene1:"0 4px 14px rgba(0,0,0,.25)",ebene2:"0 12px 30px rgba(0,0,0,.5)"},hell:{ebene1:"0 2px 8px rgba(15,23,42,.06)",ebene2:"0 12px 30px rgba(15,23,42,.14)"}},Mt={schnell:"120ms",normal:"220ms",ruhig:"600ms",kurve:"cubic-bezier(.2,.8,.2,1)"},Rt=(i,e)=>`--sw-${i}: var(--sw-thema-${i}, ${e});`,P=(i,e="")=>Object.entries(i).map(([t,s])=>Rt(e+t,s)).join(`
  `),Os=Object.entries(st).filter(([i])=>i!=="familie").map(([i,e])=>Rt(`schrift-${i}`,`${e} var(--sw-schrift-familie)`)).join(`
  `),rt=`
:host {
  ${P(et.dunkel)}
  ${P(tt.dunkel)}
  ${P(Et,"modul-")}
  ${Rt("schrift-familie",st.familie)}
  ${Os}
  ${P(At,"abstand-")}
  ${P(St,"rund-")}
  ${P(is.dunkel,"schatten-")}
  ${P(Mt,"zeit-")}
  color-scheme: dark;
}
:host([hell]) {
  ${P(et.hell)}
  ${P(tt.hell)}
  ${P(is.hell,"schatten-")}
  color-scheme: light;
}
@media (prefers-reduced-motion: reduce) {
  :host { --sw-zeit-schnell: 0ms; --sw-zeit-normal: 0ms; --sw-zeit-ruhig: 0ms; }
}`,ns=h`${Xe(rt)}`,as=[...rt.matchAll(/(--sw-[a-z0-9-]+):/g)].map(i=>i[1]).filter((i,e,t)=>t.indexOf(i)===e);var me=class extends p{constructor(){super(),this.hell=!1}render(){return n`<slot></slot>`}};me.properties={hell:{type:Boolean,reflect:!0}},me.styles=[ns,h`
    :host { display: block; background: var(--sw-grund); color: var(--sw-text); font: var(--sw-schrift-text); }
  `];c("sw-wurzel",me);var it=class extends p{render(){let e=t=>n`<div class="feld"><i style="background:var(--sw-${t})"></i><b>${t}</b><small>--sw-${t}</small></div>`;return n`
      <div class="zwei">
        <div>
          <section><h2>Flächen und Text</h2><div class="reihe">${Object.keys(et.dunkel).map(e)}</div></section>
          <section><h2>Bedeutung</h2><div class="reihe">${Object.keys(tt.dunkel).map(e)}</div></section>
          <section><h2>Module</h2><div class="reihe">${Object.keys(Et).map(t=>n`<span class="modul" style="border-color:var(--sw-modul-${t})">${t}</span>`)}</div></section>
        </div>
        <div>
          <section class="schrift"><h2>Schrift</h2>${Object.keys(st).filter(t=>t!=="familie").map(t=>n`<div><code>${t}</code><span style="font:var(--sw-schrift-${t})${t==="etikett"?";letter-spacing:.12em;text-transform:uppercase":""}">${t==="anzeige"?"71 %":"Strom & Wärme"}</span></div>`)}</section>
          <section><h2>Abstände · Rundungen · Bewegung</h2>
            <div class="reihe" style="align-items:flex-end">${Object.keys(At).map(t=>n`<i class="ab" style="width:var(--sw-abstand-${t});height:var(--sw-abstand-${t})"></i>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3)">${Object.keys(St).map(t=>n`<div class="rund" style="border-radius:var(--sw-rund-${t})">${t}</div>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3);font:var(--sw-schrift-klein);color:var(--sw-leise)">${Object.entries(Mt).map(([t,s])=>t==="kurve"?d:n`<span>${t} ${s}</span>`)}</div>
          </section>
        </div>
      </div>`}};it.styles=h`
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
  `;c("sw-token-tafel",it);var nt=class extends p{render(){return n`<slot></slot>`}};nt.styles=h`:host { display: block; font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); }`;c("sw-etikett",nt);var M=i=>i&&i!=="neutral"?`var(--sw-${i})`:"var(--sw-leise)",k=h`
  :focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
`;function v(i,e,t={}){i.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0}))}var ge=class extends p{constructor(){super(),this.art="neutral",this.punkt=!1}updated(){this.style.setProperty("--c",M(this.art))}render(){return n`${this.punkt?n`<i></i>`:""}<slot></slot>`}};ge.properties={art:{type:String,reflect:!0},punkt:{type:Boolean}},ge.styles=h`
    :host { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: var(--sw-rund-chip);
      font: var(--sw-schrift-klein); font-weight: 600; white-space: nowrap; color: var(--c); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent);
      background: color-mix(in srgb, var(--c) 14%, transparent); box-sizing: border-box; }
    :host([art="neutral"]), :host(:not([art])) { color: var(--sw-text); border-color: var(--sw-linie2); background: transparent; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; }
    :host([art="neutral"]) i, :host(:not([art])) i { background: var(--sw-leise); }
  `;c("sw-chip",ge);var os={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},ls=i=>(...e)=>({_$litDirective$:i,values:e}),at=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,s){this._$Ct=e,this._$AM=t,this._$Ci=s}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};var be=class extends at{constructor(e){if(super(e),this.it=d,e.type!==os.CHILD)throw Error(this.constructor.directiveName+"() can only be used in child bindings")}render(e){if(e===d||e==null)return this._t=void 0,this.it=e;if(e===O)return e;if(typeof e!="string")throw Error(this.constructor.directiveName+"() called with a non-string value");if(e===this.it)return this._t;this.it=e;let t=[e];return t.raw=t,this._t={_$litType$:this.constructor.resultType,strings:t,values:[]}}};be.directiveName="unsafeHTML",be.resultType=1;var H=ls(be);var Ct=null;function ds(i,e){if(!Ct){let t=customElements.get("fenster-heizung-panel");if(!t)return"";Ct=Object.create(t.prototype)}try{return Ct._gx(i,e)||""}catch{return""}}var we=class extends p{constructor(){super(),this.name="",this.groesse=24}render(){let e=ds(this.name,this.groesse);return e?n`${H(e)}`:n`<span style="width:${this.groesse}px;height:${this.groesse}px"></span>${d}`}};we.properties={name:{type:String},groesse:{type:Number}},we.styles=h`:host { display: inline-grid; place-items: center; flex: none; line-height: 0; } svg { display: block; }`;c("sw-symbol",we);var ve=class extends p{constructor(){super(),this.art="normal",this.gesperrt=!1,this.symbol="",this.klein=!1}_klick(e){this.gesperrt&&(e.stopPropagation(),e.preventDefault())}render(){return n`<button part="knopf" ?disabled=${this.gesperrt} aria-disabled=${this.gesperrt?"true":"false"} @click=${this._klick}>${this.symbol?n`<sw-symbol name=${this.symbol} groesse=${this.klein?16:20}></sw-symbol>`:d}<slot></slot></button>`}};ve.properties={art:{type:String,reflect:!0},gesperrt:{type:Boolean,reflect:!0},symbol:{type:String},klein:{type:Boolean,reflect:!0}},ve.styles=[k,h`
    :host { display: inline-flex; }
    button { display: inline-flex; align-items: center; gap: var(--sw-abstand-2); height: 36px; padding: 0 16px; border-radius: var(--sw-rund-knopf);
      font: var(--sw-schrift-text); font-weight: 600; cursor: pointer; border: 1px solid var(--sw-linie2); background: var(--sw-flaeche2); color: var(--sw-text);
      transition: background var(--sw-zeit-schnell) var(--sw-zeit-kurve), transform var(--sw-zeit-schnell); }
    button:hover { background: var(--sw-flaeche3); }
    button:active { transform: scale(.98); }
    :host([klein]) button { height: 28px; padding: 0 12px; font: var(--sw-schrift-klein); font-weight: 600; }
    :host([art="haupt"]) button { background: var(--sw-akzent); border-color: var(--sw-akzent); color: var(--sw-auf-akzent); }
    :host([art="haupt"]) button:hover { background: color-mix(in srgb, var(--sw-akzent) 88%, #fff); }
    :host([art="leise"]) button { background: transparent; }
    :host([art="gefahr"]) button { color: var(--sw-schlecht); border-color: color-mix(in srgb, var(--sw-schlecht) 45%, transparent); background: transparent; }
    :host([gesperrt]) button { opacity: .45; cursor: not-allowed; transform: none; }
  `];c("sw-knopf",ve);var xe=class extends p{constructor(){super(),this.optionen=[],this.wert="",this.beschriftung=""}_setze(e){e!==this.wert&&(this.wert=e,v(this,"sw-wechsel",{wert:e}))}_taste(e){let t=this.optionen.findIndex(a=>a.wert===this.wert),s=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;if(!s||!this.optionen.length)return;e.preventDefault();let r=this.optionen[(t+s+this.optionen.length)%this.optionen.length];this._setze(r.wert),this.updateComplete.then(()=>this.renderRoot.querySelector('[aria-checked="true"]')?.focus())}render(){return n`<div role="radiogroup" aria-label=${this.beschriftung||"Auswahl"} @keydown=${this._taste}>${this.optionen.map(e=>n`
      <button role="radio" aria-checked=${e.wert===this.wert?"true":"false"} tabindex=${e.wert===this.wert?0:-1} @click=${()=>this._setze(e.wert)}>${e.text}</button>`)}</div>`}};xe.properties={optionen:{type:Array},wert:{type:String,reflect:!0},beschriftung:{type:String}},xe.styles=[k,h`
    :host { display: inline-flex; }
    div { display: flex; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: var(--sw-rund-knopf); padding: 3px; gap: 2px; }
    button { border: 0; background: none; color: var(--sw-leise); font: var(--sw-schrift-text); font-weight: 600; padding: 6px 14px; border-radius: 9px; cursor: pointer;
      transition: background var(--sw-zeit-schnell), color var(--sw-zeit-schnell); }
    button[aria-checked="true"] { background: var(--sw-flaeche3); color: var(--sw-text); }
  `];c("sw-umschalter",xe);var ke=class extends p{constructor(){super(),this.an=!1,this.gesperrt=!1,this.beschriftung=""}_um(){this.gesperrt||(this.an=!this.an,v(this,"sw-wechsel",{an:this.an}))}render(){return n`<button role="switch" aria-checked=${this.an?"true":"false"} aria-label=${this.beschriftung||"Schalter"} ?disabled=${this.gesperrt} @click=${this._um}></button>`}};ke.properties={an:{type:Boolean,reflect:!0},gesperrt:{type:Boolean,reflect:!0},beschriftung:{type:String}},ke.styles=[k,h`
    :host { display: inline-flex; }
    button { width: 46px; height: 28px; border-radius: 14px; border: 0; padding: 0; position: relative; cursor: pointer; background: var(--sw-flaeche3);
      transition: background var(--sw-zeit-normal) var(--sw-zeit-kurve); }
    button::after { content: ""; position: absolute; left: 3px; top: 3px; width: 22px; height: 22px; border-radius: 50%; background: var(--sw-leise);
      transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), background var(--sw-zeit-normal); }
    :host([an]) button { background: var(--sw-akzent); }
    :host([an]) button::after { transform: translateX(18px); background: #fff; }
    :host([gesperrt]) button { opacity: .45; cursor: not-allowed; }
  `];c("sw-schalter",ke);var $e=class extends p{constructor(){super(),this.titel="",this.symbol="",this.wert="",this.einheit="",this.art="neutral",this.zustand="normal",this.hinweis="",this.aktion="",this.unter=""}_aktion(){v(this,"sw-aktion",{titel:this.titel,zustand:this.zustand})}_kopf(){return n`<div class="h">${this.symbol?n`<sw-symbol name=${this.symbol} groesse="26"></sw-symbol>`:d}<span>${this.titel}</span></div>`}render(){let e=this.zustand;return e==="laedt"?n`<div class="k" aria-busy="true" aria-label=${`${this.titel} lädt`}><div class="h"><span class="sk" style="width:26px;height:26px;border-radius:50%"></span><span class="sk" style="width:90px;height:12px"></span></div>
        <span class="sk" style="width:110px;height:28px;margin-top:4px"></span><span class="sk" style="width:100%;height:22px;margin-top:auto"></span></div>`:e==="fehler"?n`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="w" style="color:var(--sw-leise)">—</div>
        <div class="f">${this.hinweis||"Kein Wert"}</div>${this.aktion?n`<sw-knopf klein @click=${this._aktion}>${this.aktion}</sw-knopf>`:d}</div>`:e==="leer"?n`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="l">${this.hinweis||"Noch nicht eingerichtet."}</div>
        ${this.aktion?n`<sw-knopf art="haupt" klein @click=${this._aktion}>＋ ${this.aktion}</sw-knopf>`:d}</div>`:n`<div class="k" role="group" aria-label=${`${this.titel}: ${this.wert} ${this.einheit}`}>${this._kopf()}
      <div class="w" style="color:${this.art==="neutral"?"var(--sw-text)":M(this.art)}">${this.wert}${this.einheit?n`<small>${this.einheit}</small>`:d}</div>
      ${this.unter?n`<div class="u">${this.unter}</div>`:d}<slot name="verlauf"></slot></div>`}};$e.properties={titel:{type:String},symbol:{type:String},wert:{type:String},einheit:{type:String},art:{type:String},zustand:{type:String,reflect:!0},hinweis:{type:String},aktion:{type:String},unter:{type:String}},$e.styles=h`
    :host { display: block; }
    .k { background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 14px 16px;
      display: flex; flex-direction: column; gap: 6px; min-height: 132px; box-sizing: border-box; }
    :host([zustand="fehler"]) .k { border-color: color-mix(in srgb, var(--sw-schlecht) 45%, transparent); }
    :host([zustand="leer"]) .k { border-style: dashed; }
    .h { display: flex; align-items: center; gap: 10px; font: var(--sw-schrift-klein); font-weight: 600; color: var(--sw-leise); min-height: 26px; }
    .w { font: var(--sw-schrift-anzeige); font-size: 28px; letter-spacing: -.01em; font-variant-numeric: tabular-nums; }
    .w small { font: var(--sw-schrift-text); font-weight: 600; color: var(--sw-leise); margin-left: 3px; }
    .u { font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .f { font: var(--sw-schrift-klein); color: var(--sw-schlecht); }
    .l { font: var(--sw-schrift-text); color: var(--sw-leise); }
    .sk { border-radius: 8px; background: linear-gradient(90deg, var(--sw-flaeche2), var(--sw-flaeche3), var(--sw-flaeche2)); background-size: 200% 100%;
      animation: glanz 1.4s linear infinite; }
    @keyframes glanz { to { background-position: -200% 0; } }
    @media (prefers-reduced-motion: reduce) { .sk { animation: none; } }
    ::slotted([slot="verlauf"]) { display: block; margin-top: auto; }
    sw-knopf { margin-top: auto; align-self: flex-start; }
  `;c("sw-kennzahl",$e);var ye=class extends p{constructor(){super(),this.symbol="",this.titel="",this.unter="",this.wert="",this.oeffnen=!1}_los(){this.oeffnen&&v(this,"sw-oeffnen",{titel:this.titel})}_taste(e){this.oeffnen&&(e.key==="Enter"||e.key===" ")&&(e.preventDefault(),this._los())}render(){return n`<div class="z" role=${this.oeffnen?"button":"listitem"} tabindex=${this.oeffnen?0:-1} @click=${this._los} @keydown=${this._taste}>
      ${this.symbol?n`<sw-symbol name=${this.symbol} groesse="30"></sw-symbol>`:d}
      <div class="t"><b>${this.titel}</b>${this.unter?n`<small>${this.unter}</small>`:d}</div>
      ${this.wert?n`<span class="w">${this.wert}</span>`:d}<slot name="ende"></slot>${this.oeffnen?n`<span class="p" aria-hidden="true">›</span>`:d}</div>`}};ye.properties={symbol:{type:String},titel:{type:String},unter:{type:String},wert:{type:String},oeffnen:{type:Boolean,reflect:!0}},ye.styles=[k,h`
    :host { display: block; }
    .z { display: flex; align-items: center; gap: 12px; padding: 10px 0; min-height: 44px; box-sizing: border-box; }
    :host([oeffnen]) .z { cursor: pointer; border-radius: 10px; }
    :host([oeffnen]) .z:hover { background: color-mix(in srgb, var(--sw-text) 4%, transparent); }
    .t { flex: 1; min-width: 0; }
    b { display: block; font: var(--sw-schrift-text); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    small { display: block; font: var(--sw-schrift-klein); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .w { font: var(--sw-schrift-abschnitt); font-variant-numeric: tabular-nums; }
    .p { color: var(--sw-leise); font-size: 18px; line-height: 1; }
    ::slotted([slot="ende"]) { flex: none; }
  `];c("sw-zeile",ye);var ze=class extends p{constructor(){super(),this.titel=""}render(){return n`${this.titel?n`<div class="e">${this.titel}</div>`:d}<div role="list"><slot></slot></div>`}};ze.properties={titel:{type:String}},ze.styles=h`
    :host { display: block; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 12px 16px 4px; }
    .e { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 2px 0 4px; }
    ::slotted(sw-zeile:not(:last-child)) { border-bottom: 1px solid var(--sw-linie); }
  `;c("sw-liste",ze);var _e=class extends p{constructor(){super(),this.wert=0,this.art="akzent",this.groesse=80,this.text="",this.symbol="",this.beschriftung=""}render(){let e=this.groesse,t=Math.max(4,Math.round(e*.11)),s=(e-t)/2,r=2*Math.PI*s,a=Math.max(0,Math.min(100,Number(this.wert)||0)),o=r*a/100;return n`<svg width=${e} height=${e} viewBox="0 0 ${e} ${e}" role="img" aria-label=${this.beschriftung||`${Math.round(a)} %`}>
        ${R`<circle cx=${e/2} cy=${e/2} r=${s} fill="none" stroke="var(--sw-flaeche3)" stroke-width=${t}></circle>
        <circle class="v" cx=${e/2} cy=${e/2} r=${s} fill="none" stroke=${M(this.art)} stroke-width=${t} stroke-linecap="round" stroke-dasharray="${o} ${r}"></circle>`}
      </svg><div class="m" style="font-size:${Math.round(e*.24)}px">${this.symbol?n`<sw-symbol name=${this.symbol} groesse=${Math.round(e*.5)}></sw-symbol>`:this.text||d}</div>`}};_e.properties={wert:{type:Number},art:{type:String},groesse:{type:Number},text:{type:String},symbol:{type:String},beschriftung:{type:String}},_e.styles=h`
    :host { display: inline-grid; place-items: center; position: relative; flex: none; }
    svg { display: block; transform: rotate(-90deg); }
    .m { position: absolute; inset: 0; display: grid; place-items: center; font-weight: 700; font-variant-numeric: tabular-nums; }
    circle.v { transition: stroke-dasharray var(--sw-zeit-ruhig) var(--sw-zeit-kurve); }
  `;c("sw-ring",_e);var Ee=class extends p{constructor(){super(),this.zustand="leer",this.symbol="",this.titel="",this.text="",this.aktion=""}render(){let e=this.zustand;return n`<div class="b" role=${e==="fehler"?"alert":"status"} aria-busy=${e==="laedt"?"true":"false"}>
      ${e==="laedt"?n`<span class="dreh" aria-hidden="true"></span>`:this.symbol?n`<sw-symbol name=${this.symbol} groesse="48"></sw-symbol>`:d}
      <b>${this.titel||(e==="laedt"?"Lädt …":e==="fehler"?"Das hat nicht geklappt":"Noch leer")}</b>
      ${this.text?n`<p>${this.text}</p>`:d}
      ${this.aktion&&e!=="laedt"?n`<sw-knopf art=${e==="leer"?"haupt":"normal"} @click=${()=>v(this,"sw-aktion",{zustand:e})}>${this.aktion}</sw-knopf>`:d}</div>`}};Ee.properties={zustand:{type:String,reflect:!0},symbol:{type:String},titel:{type:String},text:{type:String},aktion:{type:String}},Ee.styles=h`
    :host { display: block; }
    .b { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 28px 20px; border-radius: var(--sw-rund-karte);
      border: 1px dashed var(--sw-linie2); background: color-mix(in srgb, var(--sw-flaeche1) 60%, transparent); }
    :host([zustand="fehler"]) .b { border: 1px solid color-mix(in srgb, var(--sw-schlecht) 45%, transparent); background: color-mix(in srgb, var(--sw-schlecht) 6%, var(--sw-flaeche1)); }
    b { font: var(--sw-schrift-abschnitt); }
    p { margin: 0; font: var(--sw-schrift-text); color: var(--sw-leise); max-width: 420px; }
    .dreh { width: 34px; height: 34px; border-radius: 50%; border: 3px solid var(--sw-flaeche3); border-top-color: var(--sw-akzent); animation: d 0.9s linear infinite; }
    @keyframes d { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .dreh { animation: none; } }
  `;c("sw-bereich",Ee);function ps(i){if(!(i>0))return 1;let e=Math.pow(10,Math.floor(Math.log10(i))),t=i/e;return(t<=1?1:t<=2?2:t<=2.5?2.5:t<=5?5:10)*e}var hs=(i,e)=>i.toLocaleString("de-DE",{minimumFractionDigits:0,maximumFractionDigits:e}),Ae=class extends p{constructor(){super(),this.typ="balken",this.beschriftungen=[],this.reihen=[],this.gestapelt=!1,this.einheit="",this.hoehe=200,this.dezimal=1,this.auswahl=-1,this.titel="",this._b=600}connectedCallback(){super.connectedCallback(),this._ro=new ResizeObserver(e=>{let t=Math.round(e[0].contentRect.width);t>0&&t!==this._b&&(this._b=t)}),this._ro.observe(this)}disconnectedCallback(){this._ro?.disconnect(),super.disconnectedCallback()}willUpdate(e){e.has("beschriftungen")&&this.auswahl>=this.beschriftungen.length&&(this.auswahl=-1)}_waehle(e){let t=this.beschriftungen.length,s=e<0||e>=t?-1:e;s!==this.auswahl&&(this.auswahl=s,v(this,"sw-auswahl",{index:s}))}_taste(e){let t=this.beschriftungen.length;if(t)if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();let s=e.key==="ArrowRight"?1:-1;this._waehle(this.auswahl<0?s>0?0:t-1:Math.max(0,Math.min(t-1,this.auswahl+s)))}else e.key==="Escape"&&this._waehle(-1)}render(){let e=this.beschriftungen.length,t=this.reihen||[],s=38,r=Math.max(120,this._b-s),a=this.hoehe,o=8,l=m=>t.reduce((g,y)=>g+Math.max(0,y.werte[m]??0),0),u=this.gestapelt?Math.max(0,...Array.from({length:e},(m,g)=>l(g))):Math.max(0,...t.flatMap(m=>m.werte.map(g=>g??0))),b=ps(u),f=m=>o+(a-o)*(1-m/b),w=e?r/e:r,x=[];for(let m of[0,.5,1])x.push(R`<line x1="0" x2=${r} y1=${f(b*m)} y2=${f(b*m)} stroke="var(--sw-linie)" stroke-width="1"></line>`);if(this.typ==="balken"){let m=this.gestapelt?1:Math.max(1,t.length),g=Math.max(2,w*.62/m);for(let y=0;y<e;y++){let z=0;t.forEach((_,E)=>{let T=Math.max(0,_.werte[y]??0);if(!T)return;let V=y*w+(w-g*m)/2+(this.gestapelt?0:E*g),Fe=this.gestapelt?f(z+T):f(T),I=(this.gestapelt?f(z):f(0))-Fe;z+=this.gestapelt?T:0,x.push(R`<rect x=${V} y=${Fe} width=${g-(this.gestapelt?0:1)} height=${Math.max(0,I)} rx=${Math.min(4,g/3)} fill=${M(_.art)} opacity=${this.auswahl>=0&&this.auswahl!==y?.45:1}></rect>`)})}}else t.forEach((m,g)=>{let y="",z=!1;if(m.werte.forEach((_,E)=>{if(_==null){z=!1;return}y+=`${z?"L":"M"}${(E+.5)*w},${f(_)} `,z=!0}),g===0&&t.length===1&&y){let _=m.werte.map((E,T)=>E==null?null:[(T+.5)*w,f(E)]).filter(Boolean);_.length>1&&x.push(R`<path d="M${_[0][0]},${f(0)} ${_.map(E=>`L${E[0]},${E[1]}`).join(" ")} L${_[_.length-1][0]},${f(0)} Z" fill=${M(m.art)} opacity="0.14"></path>`)}x.push(R`<path d=${y} fill="none" stroke=${M(m.art)} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>`),this.auswahl>=0&&m.werte[this.auswahl]!=null&&x.push(R`<circle cx=${(this.auswahl+.5)*w} cy=${f(m.werte[this.auswahl])} r="5" fill=${M(m.art)} stroke="var(--sw-flaeche1)" stroke-width="2"></circle>`)});this.auswahl>=0&&x.push(R`<line x1=${(this.auswahl+.5)*w} x2=${(this.auswahl+.5)*w} y1=${o} y2=${a} stroke="var(--sw-text)" stroke-opacity=".35"></line>`);for(let m=0;m<e;m++)x.push(R`<rect class="f" x=${m*w} y="0" width=${w} height=${a} @click=${()=>this._waehle(m===this.auswahl?-1:m)} @pointerenter=${g=>{g.pointerType==="mouse"&&this._waehle(m)}}></rect>`);let A=Math.max(1,Math.ceil(e/7)),C=this.beschriftungen.map((m,g)=>[m,g]).filter(([,m])=>m%A===0||m===e-1),N=this.auswahl,ae=s+(N+.5)*w,Ge=Math.min(Math.max(ae,80),this._b-80);return n`
      ${t.length>1?n`<div class="leg">${t.map(m=>n`<span><i style="background:${M(m.art)}"></i>${m.name}</span>`)}</div>`:d}
      <div class="d" tabindex="0" role="img" aria-label=${this.titel||"Diagramm"} @keydown=${this._taste} @pointerleave=${m=>{m.pointerType==="mouse"&&this._waehle(-1)}}>
        ${[0,.5,1].map(m=>n`<span class="y" style="top:${f(b*m)}px">${hs(b*m,b<10?1:0)}</span>`)}
        <svg width=${this._b} height=${a} viewBox="${-s} 0 ${this._b} ${a}">${x}</svg>
        ${N>=0?n`<div class="tip" style="left:${Ge}px" role="status"><b>${this.beschriftungen[N]}</b>${t.map(m=>n`<div><i style="background:${M(m.art)}"></i>${m.name}: ${m.werte[N]==null?"–":`${hs(m.werte[N],this.dezimal)} ${this.einheit}`}</div>`)}</div>`:d}
      </div>
      <div class="x">${C.map(([m,g])=>n`<span style="left:${s+(g+.5)*w}px">${m}</span>`)}</div>`}};Ae.properties={typ:{type:String},beschriftungen:{type:Array},reihen:{type:Array},gestapelt:{type:Boolean},einheit:{type:String},hoehe:{type:Number},dezimal:{type:Number},auswahl:{type:Number},titel:{type:String},_b:{state:!0}},Ae.styles=[k,h`
    :host { display: block; min-width: 0; contain: inline-size; }
    .d { position: relative; outline-offset: 4px; border-radius: 8px; }
    svg { display: block; overflow: visible; }
    .y { position: absolute; left: 0; font: var(--sw-schrift-klein); color: var(--sw-leiser); transform: translateY(-50%); }
    .x { position: relative; height: 16px; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 6px; }
    .x span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
    .tip { position: absolute; top: 4px; transform: translateX(-50%); background: var(--sw-flaeche3); border: 1px solid var(--sw-linie2); border-radius: 10px;
      padding: 8px 10px; font: var(--sw-schrift-klein); white-space: nowrap; box-shadow: var(--sw-schatten-ebene2); pointer-events: none; z-index: 2; }
    .tip b { display: block; margin-bottom: 2px; }
    .tip i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; }
    .leg { display: flex; gap: 14px; flex-wrap: wrap; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-bottom: 8px; }
    .leg i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; vertical-align: -1px; }
    rect.f { fill: transparent; cursor: pointer; }
  `];c("sw-diagramm",Ae);var Bs='button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';function Us(i){let e=[],t=s=>{let r=s instanceof HTMLSlotElement?s.assignedElements({flatten:!0}):Array.from(s.children);for(let a of r){let o=a;o.matches?.(Bs)&&!o.hasAttribute("inert")&&o.offsetParent!==null&&e.push(o),o.shadowRoot&&t(o.shadowRoot),t(o)}};return t(i),[...new Set(e)]}var Se=class extends p{constructor(){super();this._vorher=null;this._mq=window.matchMedia("(max-width: 640px)");this._mqH=()=>{this._schmal=this._mq.matches};this._start=-1;this._taste=t=>{if(!this.offen)return;if(t.key==="Escape"){t.stopPropagation(),t.preventDefault(),this.schliessen();return}if(t.key!=="Tab")return;let s=Us(this.renderRoot);if(!s.length)return;let r=document.activeElement;for(;r&&r.shadowRoot?.activeElement;)r=r.shadowRoot.activeElement;let a=s.indexOf(r);t.preventDefault(),s[(a+(t.shiftKey?-1:1)+s.length)%s.length].focus()};this.offen=!1,this.titel="",this.unten=!1,this.breite=470,this._schmal=!1,this._zug=0}connectedCallback(){super.connectedCallback(),this._mq.addEventListener("change",this._mqH),this._mqH(),document.addEventListener("keydown",this._taste,!0)}disconnectedCallback(){this._mq.removeEventListener("change",this._mqH),document.removeEventListener("keydown",this._taste,!0),super.disconnectedCallback()}updated(t){if(t.has("offen"))if(this.offen){let s=document.activeElement;for(;s&&s.shadowRoot?.activeElement;)s=s.shadowRoot.activeElement;this._vorher=s||null,requestAnimationFrame(()=>this.renderRoot.querySelector(".b")?.focus({preventScroll:!0}))}else t.get("offen")===!0&&(this._zug=0,this._vorher?.focus?.())}schliessen(){this.offen&&(this.offen=!1,v(this,"sw-schliessen"))}_ab(t){this._start=t.clientY,t.target.setPointerCapture?.(t.pointerId)}_zieh(t){this._start>=0&&(this._zug=Math.max(0,t.clientY-this._start))}_los(){this._start<0||(this._start=-1,this._zug>80?this.schliessen():this._zug=0)}render(){let t=this.unten||this._schmal;return n`<div class="hg" @click=${()=>this.schliessen()}></div>
      <div class="b ${t?"unten":"seite"}" tabindex="-1" role="dialog" aria-modal="true" aria-label=${this.titel||"Blatt"} style="--breite:${this.breite}px;--zug:${this._zug}px">
        ${t?n`<div class="griff" aria-hidden="true" @pointerdown=${this._ab} @pointermove=${this._zieh} @pointerup=${this._los} @pointercancel=${this._los}></div>`:d}
        <div class="k"><slot name="symbol"></slot><b>${this.titel}</b><button class="x" aria-label="Schließen" @click=${()=>this.schliessen()}>✕</button></div>
        <div class="i"><slot></slot></div><div class="f"><slot name="fuss"></slot></div></div>`}};Se.properties={offen:{type:Boolean,reflect:!0},titel:{type:String},unten:{type:Boolean,reflect:!0},breite:{type:Number},_schmal:{state:!0},_zug:{state:!0}},Se.styles=[k,h`
    :host { position: fixed; inset: 0; z-index: 50; pointer-events: none; visibility: hidden; transition: visibility 0s linear var(--sw-zeit-normal); }
    :host([offen]) { pointer-events: auto; visibility: visible; transition: none; }
    .hg { position: absolute; inset: 0; background: rgba(0,0,0,.55); opacity: 0; transition: opacity var(--sw-zeit-normal) var(--sw-zeit-kurve); }
    :host([offen]) .hg { opacity: 1; }
    .b { position: absolute; display: flex; flex-direction: column; background: var(--sw-flaeche1); color: var(--sw-text); box-shadow: var(--sw-schatten-ebene2);
      transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve); font: var(--sw-schrift-text); }
    .b.seite { top: 0; right: 0; bottom: 0; width: min(var(--breite), 100vw); border-left: 1px solid var(--sw-linie2); transform: translateX(100%); }
    .b.unten { left: 0; right: 0; bottom: 0; max-height: 88vh; border-radius: 26px 26px 0 0; border-top: 1px solid var(--sw-linie2); transform: translateY(100%); }
    :host([offen]) .b.seite { transform: translateX(0); }
    :host([offen]) .b.unten { transform: translateY(var(--zug, 0px)); }
    .griff { width: 40px; height: 5px; border-radius: 3px; background: var(--sw-linie2); margin: 10px auto 2px; flex: none; touch-action: none; cursor: grab; }
    .k { display: flex; align-items: center; gap: 10px; padding: 16px 18px 12px; }
    .k b { flex: 1; font: var(--sw-schrift-abschnitt); }
    .x { width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--sw-linie2); background: none; color: var(--sw-text); font-size: 18px; cursor: pointer; }
    .i { flex: 1; overflow: auto; padding: 0 18px 18px; overscroll-behavior: contain; }
    .f:empty { display: none; }
    .b:focus { outline: none; }
  `];c("sw-blatt",Se);var Me=class extends p{constructor(){super(),this.anzahl=0,this.laeuft=!1}render(){let e=this.anzahl;return n`<div class="l" role="region" aria-label="Ungespeicherte Änderungen"><i></i><span>${e===1?"1 Änderung":`${e} Änderungen`}<span class="lang"> nicht gespeichert</span></span>
      <sw-knopf art="leise" klein @click=${()=>v(this,"sw-verwerfen")}>Verwerfen</sw-knopf>
      <sw-knopf art="haupt" klein ?gesperrt=${this.laeuft} @click=${()=>v(this,"sw-speichern")}>${this.laeuft?"Speichert …":"Speichern"}</sw-knopf></div>`}};Me.properties={anzahl:{type:Number,reflect:!0},laeuft:{type:Boolean}},Me.styles=h`
    :host { display: block; }
    :host([anzahl="0"]), :host(:not([anzahl])) { display: none; }
    .l { display: flex; align-items: center; gap: 10px; padding: 12px 18px; border-top: 1px solid var(--sw-linie2); background: var(--sw-flaeche2); font: var(--sw-schrift-text); font-weight: 600; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--sw-sonne); flex: none; }
    span { flex: 1; }
    .lang { flex: none; }
    @media (max-width: 640px) { .lang { display: none; } }
  `;c("sw-speichern-leiste",Me);var Re=class extends p{constructor(){super();this._t=0;this._text="",this._art="gut",this._rg=null,this._sichtbar=!1}zeige(t,s={}){this._text=t,this._art=s.art||"gut",this._rg=s.rueckgaengig||null,this._sichtbar=!0,clearTimeout(this._t),this._t=window.setTimeout(()=>{this._sichtbar=!1},s.dauer??4e3)}_zurueck(){let t=this._rg;this._sichtbar=!1,clearTimeout(this._t),t?.()}render(){let t=this._art==="schlecht"?"!":this._art==="info"?"i":"✓";return n`<div class="r ${this._sichtbar?"an":""}" role="status" aria-live="polite" ?inert=${!this._sichtbar}>
      <b class="z" style="color:var(--sw-${this._art==="info"?"info":this._art})">${t}</b><span>${this._text}</span>
      ${this._rg?n`<button @click=${this._zurueck}>Rückgängig</button>`:d}</div>`}};Re.properties={_text:{state:!0},_art:{state:!0},_rg:{state:!0},_sichtbar:{state:!0}},Re.styles=[k,h`
    :host { position: fixed; left: 0; right: 0; bottom: 16px; display: flex; justify-content: center; z-index: 60; pointer-events: none; }
    @media (min-width: 900px) { :host { justify-content: flex-end; right: 20px; bottom: 20px; } }
    .r { display: flex; align-items: center; gap: 12px; min-width: 240px; max-width: min(92vw, 420px); padding: 10px 12px 10px 14px; border-radius: 14px;
      background: var(--sw-flaeche3); border: 1px solid var(--sw-linie2); box-shadow: var(--sw-schatten-ebene2); font: var(--sw-schrift-text); font-weight: 600;
      color: var(--sw-text); transform: translateY(20px); opacity: 0; transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), opacity var(--sw-zeit-normal); pointer-events: auto; }
    .r.an { transform: none; opacity: 1; }
    .z { font-weight: 800; }
    span { flex: 1; }
    button { border: 0; background: none; color: var(--sw-akzent); font: inherit; cursor: pointer; padding: 4px 6px; border-radius: 8px; }
  `];c("sw-rueckmeldung",Re);function Tt(i,e={},t=null){let s=(t instanceof ShadowRoot?t:null)||t?.closest?.("sw-wurzel")||document.querySelector("sw-wurzel")||document.body,r=s.querySelector(":scope > sw-rueckmeldung");return r||(r=document.createElement("sw-rueckmeldung"),s.append(r)),r.zeige(i,e),r}var ot=class extends p{render(){let e=n`<svg slot="verlauf" height="30" viewBox="0 0 200 30" width="100%" preserveAspectRatio="none"><path d="M0 28 C30 27 50 22 70 16 S110 4 130 6 160 14 200 20" fill="none" stroke="var(--sw-sonne)" stroke-width="2.5"/></svg>`;return n`
      <sw-etikett>Kennzahl – vier Zustände</sw-etikett>
      <div class="g4">
        <div><sw-kennzahl titel="Solar jetzt" symbol="pvRoof" wert="3,2" einheit="kW" art="sonne">${e}</sw-kennzahl><div class="cap">normal</div></div>
        <div><sw-kennzahl titel="Haus" zustand="laedt"></sw-kennzahl><div class="cap">lädt</div></div>
        <div><sw-kennzahl titel="Akku" symbol="battery" zustand="fehler" hinweis="Sensor seit 14 min ohne Wert" aktion="Sensor prüfen"></sw-kennzahl><div class="cap">Fehler</div></div>
        <div><sw-kennzahl titel="E-Auto" symbol="car" zustand="leer" hinweis="Noch kein Auto verbunden." aktion="In 1 Minute einrichten"></sw-kennzahl><div class="cap">leer</div></div>
      </div>
      <sw-etikett>Knöpfe</sw-etikett>
      <div class="r"><sw-knopf art="haupt">Speichern</sw-knopf><sw-knopf>Abbrechen</sw-knopf><sw-knopf art="leise">Mehr</sw-knopf><sw-knopf art="gefahr">Löschen</sw-knopf><sw-knopf gesperrt>Gesperrt</sw-knopf><sw-knopf symbol="tune">Einstellungen</sw-knopf><sw-knopf klein>Erinnern</sw-knopf></div>
      <sw-etikett>Umschalter · Schalter</sw-etikett>
      <div class="r"><sw-umschalter beschriftung="Zeitraum" wert="monat" .optionen=${[{wert:"tag",text:"Tag"},{wert:"woche",text:"Woche"},{wert:"monat",text:"Monat"},{wert:"jahr",text:"Jahr"}]}></sw-umschalter>
        <sw-schalter an beschriftung="An"></sw-schalter><sw-schalter beschriftung="Aus"></sw-schalter><sw-schalter gesperrt beschriftung="Gesperrt"></sw-schalter></div>
      <sw-etikett>Status-Chips</sw-etikett>
      <div class="r"><sw-chip art="gut" punkt>Läuft</sw-chip><sw-chip art="sonne" punkt>Wartet</sw-chip><sw-chip art="schlecht" punkt>Fehler</sw-chip><sw-chip art="info" punkt>Info</sw-chip><sw-chip punkt>Aus</sw-chip><sw-chip art="akzent">Ziel ✓</sw-chip><sw-chip art="warnung">2 Hinweise</sw-chip></div>
      <sw-etikett>Symbole</sw-etikett>
      <div class="r">${["house","pvRoof","battery","grid","car","washer","thermostat","windowOpen","flow","weather","bell","tune"].map(t=>n`<sw-symbol name=${t} groesse="36"></sw-symbol>`)}</div>`}};ot.styles=h`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--sw-abstand-4); }
    @media (max-width: 700px) { .g4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    sw-etikett { margin: var(--sw-abstand-6) 0 var(--sw-abstand-3); }
    sw-etikett:first-child { margin-top: 0; }
    .r { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-3); align-items: center; }
    .cap { font: var(--sw-schrift-klein); color: var(--sw-leiser); margin-top: var(--sw-abstand-2); }
  `;c("sw-bausteine-tafel",ot);var js=Array.from({length:19},(i,e)=>`${e+1}.`),Vs=[4.1,3.2,9.8,5.1,3.6,10.2,7.5,8.1,6.9,7.4,5,8.8,9.3,7.9,6.1,5.4,4.2,6.6,9.8],Is=[1.2,.8,1.6,.9,.7,1.9,1.3,1.8,.9,1.1,1.6,1.2,1.9,1.5,.9,.8,.7,1.3,1.6],Gs=[2.1,2.9,3.6,3,2.2,3.9,2.5,3.8,1.9,2.3,1.4,2.6,2.9,2.2,3.1,4.4,3.3,2.1,.4],lt=class extends p{render(){return n`
      <div class="g">
        <div class="k"><sw-etikett>Verbrauch je Tag – woher</sw-etikett>
          <sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe="190" titel="Verbrauch je Tag" auswahl="18" .beschriftungen=${js}
            .reihen=${[{name:"Sonne",art:"sonne",werte:Vs},{name:"Akku",art:"gut",werte:Is},{name:"Netz",art:"schlecht",werte:Gs}]}></sw-diagramm></div>
        <div class="k"><sw-etikett>Haus heute</sw-etikett>
          <sw-diagramm typ="linie" einheit="kW" hoehe="190" titel="Hausverbrauch" .beschriftungen=${["6","8","10","12","14","16","18","20","22"]}
            .reihen=${[{name:"Haus",art:"info",werte:[.4,.9,.7,1.3,.8,.6,1.9,1.2,null]}]}></sw-diagramm></div>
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
      </div>`}};lt.styles=h`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g { display: grid; grid-template-columns: 1.6fr 1fr; gap: var(--sw-abstand-4); }
    .k { min-width: 0; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 16px 18px; }
    sw-etikett { margin-bottom: var(--sw-abstand-3); }
    .r { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-6); align-items: center; }
    .g3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sw-abstand-4); margin-top: var(--sw-abstand-4); }
    @media (max-width: 700px) { .g, .g3 { grid-template-columns: minmax(0, 1fr); } .r { flex-wrap: wrap; gap: var(--sw-abstand-4); } }
  `;c("sw-bausteine-tafel2",lt);var cs={warnung:"shield",laden:"car",abfahrt:"car",akku:"battery",sonne:"sun",preis:"price",wetter:"weather",geraet:"washer",rollladen:"shutter"},Fs={warnung:"schlecht",laden:"info",abfahrt:"info",akku:"gut",sonne:"sonne",preis:"akzent",wetter:"info",geraet:"warnung",rollladen:"leise"},j=i=>new Date(i).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}),$=i=>i?new Date(i).getTime():NaN,us=i=>i.wichtig?"var(--sw-schlecht)":`var(--sw-${Fs[i.art]||"akzent"})`,Y=52,fs=[{id:"warn",name:"Warnung",symbol:"shield",arten:["warnung"]},{id:"sonne",name:"Sonne",symbol:"sun",arten:["sonne"]},{id:"akku",name:"Akku",symbol:"battery",arten:["akku"]},{id:"auto",name:"Auto",symbol:"car",arten:["laden","abfahrt"]},{id:"geraet",name:"Geräte",symbol:"washer",arten:["geraet"]},{id:"preis",name:"Strompreis",symbol:"price",arten:["preis"]},{id:"wetter",name:"Wetter",symbol:"weather",arten:["wetter"]},{id:"roll",name:"Rollläden",symbol:"shutter",arten:["rollladen"]},{id:"sonst",name:"Weiteres",symbol:"schedule",arten:[]}],Ce=class extends p{constructor(){super(),this.ereignisse=[],this.tag=0,this.art="",this.jetzt=0,this.module=null,this._breite=0}connectedCallback(){super.connectedCallback(),this._ro=new ResizeObserver(e=>{let t=Math.round(e[0].contentRect.width);Math.abs(t-this._breite)>4&&(this._breite=t)}),this._ro.observe(this)}disconnectedCallback(){super.disconnectedCallback(),this._ro?.disconnect()}get darstellung(){return this.art==="achse"||this.art==="liste"?this.art:(this._breite||this.clientWidth)>=560?"achse":"liste"}_jetzt(){return this.jetzt||Date.now()}_tag(){let e=new Date(this._jetzt());e.setHours(0,0,0,0),e.setDate(e.getDate()+(this.tag||0));let t=e.getTime();return e.setDate(e.getDate()+1),[t,e.getTime()]}_oeffnen(e){this._darf(e)&&v(this,"sw-navigiere",{act:"hzgo",k:e.modul})}_darf(e){return!!e.modul&&(!this.module||this.module.includes(e.modul))}_zeit(e){let t=$(e.start),s=$(e.ende);return isFinite(s)&&s>t?`${j(t)}–${j(s)}`:j(t)}_laeuft(e,t){let s=$(e.start),r=$(e.ende);return!this.tag&&(isFinite(r)&&s<=t&&t<=r||/ läuft$/.test(e.titel)&&s<=t)}_vorbei(e,t){let s=$(e.start),r=$(e.ende);return!this.tag&&!/ läuft$/.test(e.titel)&&(isFinite(r)?r:s+30*6e4)<t}_unter(e,t){let s=this._laeuft(e,t);return[s&&!isFinite($(e.ende))?"":(s?"jetzt · ":"")+this._zeit(e),e.text||""].filter(Boolean).join(" · ")}_label(e){return`${e.titel}, ${this._zeit(e)}${e.text?`, ${e.text}`:""}`}render(){let[e,t]=this._tag(),s=[...this.ereignisse||[]].filter(o=>isFinite($(o.start))).sort((o,l)=>$(o.start)-$(l.start)),r=s.filter(o=>$(o.start)<t&&(isFinite($(o.ende))?$(o.ende):$(o.start))>=e),a=s.filter(o=>!r.includes(o)&&$(o.start)>=t);return!r.length&&!a.length?n`<div class="leer">${this.tag?"Für morgen ist noch nichts geplant.":"Heute ist nichts Besonderes geplant."}</div>`:this.darstellung==="achse"?this._achse(r,a,e,t):this._liste(r,a)}_achse(e,t,s,r){let a=Math.max(360,this._breite||this.clientWidth||640),o=a>=700?104:40,l=a-o,u=this._jetzt(),b=6;for(let g of e)b=Math.min(b,Math.max(0,Math.floor((Math.max($(g.start),s)-s)/36e5)));let f=s+b*36e5,w=r-f,x=g=>Math.max(0,Math.min(1,(g-f)/w))*l,A=[];for(let g of fs){let y=e.filter(_=>g.arten.includes(_.art)||g.id==="sonst"&&!fs.some(E=>E.arten.includes(_.art)));if(!y.length)continue;let z={g,spuren:[],teile:[]};for(let _ of y){let E=x(Math.max($(_.start),f)),T=isFinite($(_.ende))?x($(_.ende)):E,V=T-E>4?T-E:0,Fe=Math.min(260,40+Math.max(_.titel.length*6.9,((_.text||"").length+12)*5.6)),I=V?E:E-7,qe=Math.max(V,Fe);I+qe>l&&(I=Math.max(0,l-qe));let Ze=z.spuren.findIndex(_s=>_s<=I-6);Ze<0&&(Ze=z.spuren.length,z.spuren.push(0)),z.spuren[Ze]=I+qe,z.teile.push({e:_,links:I,breite:qe,bar:V,s:Ze})}A.push(z)}let C=[],N=0;for(let g of A)C.push(N),N+=g.spuren.length*Y;let ae=l>=900?2:3,Ge=[];for(let g=Math.ceil(b/ae)*ae;g<=24;g+=ae)Ge.push(g);let m=[[0,x(s+7.5*36e5)],[x(s+16.5*36e5),l]].filter(([g,y])=>y-g>2);return n`<div class="ax" role="list" aria-label="Tagesplan als Zeitachse" style="height:${N+22}px;--kopf:${o}px">
        ${A.map((g,y)=>n`<div class="zk" style="top:${C[y]}px;height:${g.spuren.length*Y-8}px"><sw-symbol name=${g.g.symbol} groesse="22"></sw-symbol>${o>60?n`<span>${g.g.name}</span>`:d}</div>
          <div class="sp" style="top:${C[y]}px;height:${g.spuren.length*Y-8}px"></div>`)}
        <div class="fl">
        ${m.map(([g,y])=>n`<div class="nacht" style="left:${g}px;width:${y-g}px;height:${N}px"></div>`)}
        ${A.map((g,y)=>g.teile.map(({e:z,links:_,breite:E,bar:T,s:V})=>n`<button role="listitem" class="it ${T?"":"pt"} ${this._vorbei(z,u)?"alt":""}" style="--f:${us(z)};--bar:${T}px;top:${C[y]+V*Y}px;left:${_}px;width:${E}px"
            ?disabled=${!this._darf(z)} aria-label=${this._label(z)} data-id=${z.id} @click=${()=>this._oeffnen(z)}>
            ${T?d:n`<i class="pin" aria-hidden="true"></i>`}<span class="tx"><b>${z.titel}</b><small>${this._unter(z,u)}</small></span></button>`))}
        <div class="sk" style="top:${N}px">${Ge.map(g=>n`<i style="left:${x(s+g*36e5)}px"></i><span style="left:${Math.min(l-10,Math.max(10,x(s+g*36e5)))}px">${String(g%24).padStart(2,"0")}</span>`)}</div>
        ${!this.tag&&u>=f&&u<r?n`<div class="jz" style="left:${x(u)}px;height:${N+6}px"><span>${j(u)}</span></div>`:d}
        </div>
      </div>${this._danach(t)}`}_liste(e,t){let s=this._jetzt(),r=[...e,...t],a=this.tag?-1:r.findIndex(l=>!this._vorbei(l,s)),[,o]=this._tag();return n`<div class="li" role="list" aria-label="Tagesplan">${r.map((l,u)=>{let b=$(l.start)>=o,f=n`<button role="listitem" class="z ${this._vorbei(l,s)?"alt":""} ${this._laeuft(l,s)?"lauf":""}" style="--f:${us(l)}"
        ?disabled=${!this._darf(l)} aria-label=${this._label(l)} data-id=${l.id} @click=${()=>this._oeffnen(l)}>
        <time>${this._laeuft(l,s)?"jetzt":j($(l.start))}${b?n`<small>morgen</small>`:isFinite($(l.ende))?n`<small>bis ${j($(l.ende))}</small>`:d}</time>
        <span class="st" aria-hidden="true"><i></i></span><sw-symbol name=${cs[l.art]||"schedule"} groesse="30"></sw-symbol>
        <span><b>${l.titel}</b>${l.text?n`<small class="u">${l.text}</small>`:d}</span></button>`;return u===a&&u>0?n`<div class="jl" aria-hidden="true"><span>${j(s)}</span><i></i></div>${f}`:f})}</div>`}_danach(e){return e.length?n`<div class="dn"><span>Danach:</span>${e.slice(0,4).map(t=>n`<button ?disabled=${!this._darf(t)} data-id=${t.id} aria-label=${this._label(t)} @click=${()=>this._oeffnen(t)}>
      <sw-symbol name=${cs[t.art]||"schedule"} groesse="20"></sw-symbol>${t.titel} <em>${new Date($(t.start)).toLocaleDateString("de-DE",{weekday:"short"})} ${j($(t.start))}</em></button>`)}</div>`:d}};Ce.properties={ereignisse:{attribute:!1},tag:{type:Number},art:{type:String},jetzt:{type:Number},module:{attribute:!1},_breite:{state:!0}},Ce.styles=[k,h`
    :host { display: block; position: relative; }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    button[disabled] { cursor: default; }
    .leer { color: var(--sw-leise); font: var(--sw-schrift-text); padding: 10px 2px; }
    /* Zeitachse */
    .ax { position: relative; margin: 6px 0 0; }
    .sp { position: absolute; left: 0; right: 0; height: ${Y-8}px; border-radius: 10px; background: color-mix(in srgb, var(--sw-text) 2.5%, transparent); }
    .zk { position: absolute; left: 0; width: calc(var(--kopf) - 8px); display: flex; align-items: center; gap: 8px; font: var(--sw-schrift-klein); font-weight: 600; color: var(--sw-leise); }
    .sp { left: var(--kopf); }
    .fl { position: absolute; left: var(--kopf); right: 0; top: 0; bottom: 0; }
    .it { position: absolute; display: flex; align-items: center; gap: 8px; height: ${Y-8}px; padding: 0 8px; border-radius: 10px; }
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
  `];c("sw-tagesplan",Ce);var Te=class extends p{constructor(){super(),this.modul="",this.symbol="",this.titel="",this.satz="",this.einstellungen=!1,this.anordnung="auto",this.ohneTitel=!1,this.breitbild=!1,this._form="breit"}connectedCallback(){super.connectedCallback(),this._ro=new ResizeObserver(t=>{let s=t[0].contentRect.width,r=s>=1100?"breit":s>=640?"mittel":"schmal";r!==this._form&&(this._form=r)}),this._ro.observe(this);let e=this.getBoundingClientRect().width;e&&(this._form=e>=1100?"breit":e>=640?"mittel":"schmal")}disconnectedCallback(){super.disconnectedCallback(),this._ro?.disconnect()}get form(){return this.anordnung==="wand"?"wand":this._form}updated(){this.dataset.form=this.anordnung==="wand"?"wand":this._form,this.modul&&this.style.setProperty("--mf",`var(--sw-modul-${this.modul})`)}_einst(){v(this,"sw-einstellungen",{modul:this.modul})}render(){let e=this.anordnung==="wand",t=n`<header class="kopf ${this.einstellungen?"mit-ek":""}">
        ${this.symbol?n`<div class="sym" aria-hidden="true"><sw-symbol name=${this.symbol} groesse=${this._form==="schmal"?30:36}></sw-symbol></div>`:d}
        <div class="tt"><h1>${this.titel}</h1>${this.satz?n`<p class="satz">${this.satz}</p>`:d}</div>
        <div class="st"><slot name="steuerung"></slot>
          ${this.einstellungen?n`<button class="ek" @click=${this._einst} aria-label=${`${this.titel} einstellen`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg><span>Einstellungen</span></button>`:d}
        </div></header>`;return e?n`<div class="w">${t}<div class="g">
        <div class="bil"><slot name="bilanz"></slot></div>
        <div class="haupt"><slot></slot><div class="det"><slot name="details"></slot></div></div>
        <aside class="seite" aria-label="Zusammenhang"><slot name="seite"></slot></aside></div></div>`:n`${t}<div class="g">
        <div class="haupt"><slot name="bilanz"></slot><slot></slot><div class="det"><slot name="details"></slot></div></div>
        <aside class="seite" aria-label="Zusammenhang"><slot name="seite"></slot></aside></div>`}};Te.properties={modul:{type:String},symbol:{type:String},titel:{type:String},satz:{type:String},einstellungen:{type:Boolean},anordnung:{type:String,reflect:!0},ohneTitel:{type:Boolean,attribute:"ohne-titel",reflect:!0},breitbild:{type:Boolean,reflect:!0},_form:{state:!0}},Te.styles=[k,h`
    :host { display: block; container-type: inline-size; --mf: var(--sw-modul-st); color: var(--sw-text); font: var(--sw-schrift-text); }
    .kopf { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 16px; }
    .sym { width: 52px; height: 52px; border-radius: 16px; display: grid; place-items: center; flex: none;
      background: color-mix(in srgb, var(--mf) 16%, var(--sw-flaeche2)); border: 1px solid color-mix(in srgb, var(--mf) 35%, transparent); }
    .tt { flex: 1 1 220px; min-width: 0; }
    h1 { margin: 0; font: var(--sw-schrift-titel); letter-spacing: -.01em; }
    .satz { margin: 2px 0 0; color: var(--sw-leise); font: var(--sw-schrift-text); }
    .st { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: flex-end; }
    .ek { display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border-radius: var(--sw-rund-knopf); cursor: pointer;
      background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); color: var(--sw-text); font: var(--sw-schrift-text); font-weight: 600; }
    .ek:hover { background: var(--sw-flaeche2); }
    .ek svg { width: 18px; height: 18px; }
    .g { display: grid; gap: 16px; align-items: start; }
    .haupt, .seite { display: grid; gap: 16px; min-width: 0; align-content: start; }
    .det { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    ::slotted(*) { min-width: 0; }
    /* breit: zweispaltig */
    :host([data-form="breit"]) .g { grid-template-columns: minmax(0, 1fr) 340px; }
    /* breitbild: das Hauptbild braucht die volle Breite (Hausfluss) – die Seitenspalte steht darunter in drei Spalten */
    :host([breitbild][data-form="breit"]) .g { grid-template-columns: minmax(0, 1fr); }
    :host([breitbild][data-form="breit"]) .seite { grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: start; }
    /* mittel: eine Spalte, die Seitenspalte darunter zweispaltig */
    :host([data-form="mittel"]) .seite { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    :host([data-form="mittel"]) .seite ::slotted(sw-tipp) { grid-column: 1 / -1; }
    :host([breitbild][data-form="breit"]) .seite ::slotted(sw-tipp) { grid-column: auto; }
    /* schmal: gestapelt, Kopf kompakt */
    :host([data-form="schmal"]) .kopf { gap: 10px; margin-bottom: 12px; }
    :host([data-form="schmal"]) .sym { width: 42px; height: 42px; border-radius: 13px; }
    :host([data-form="schmal"]) h1 { font-size: 20px; }
    :host([data-form="schmal"]) .st { flex-basis: 100%; justify-content: flex-start; }
    /* N7: Einstellungen oben rechts neben dem Titel, die Steuerung darunter hat die volle Breite */
    :host([data-form="schmal"]) .kopf.mit-ek { position: relative; padding-right: 50px; }
    :host([data-form="schmal"]) .kopf.mit-ek .st { flex: 0 0 calc(100% + 50px); margin-right: -50px; }
    :host([data-form="schmal"]) .kopf.mit-ek .ek { position: absolute; right: 0; top: 0; }
    :host([data-form="schmal"]) .det { grid-template-columns: minmax(0, 1fr); }
    :host([data-form="schmal"]) .g, :host([data-form="schmal"]) .haupt, :host([data-form="schmal"]) .seite, :host([data-form="schmal"]) .det { gap: 12px; }
    :host([data-form="schmal"]) .ek span { display: none; }
    :host([data-form="schmal"]) .ek { width: 40px; padding: 0; justify-content: center; }
    /* Wand (Tablet-Modus): drei Spalten, keine Seite scrollt */
    :host([anordnung="wand"]) { height: 100%; }
    :host([anordnung="wand"]) .w { display: grid; grid-template-rows: auto minmax(0, 1fr); height: 100%; }
    :host([anordnung="wand"]) .g { grid-template-columns: 280px minmax(0, 1fr) 320px; height: 100%; min-height: 0; align-items: stretch; }
    :host([anordnung="wand"]) .bil, :host([anordnung="wand"]) .haupt, :host([anordnung="wand"]) .seite { min-height: 0; overflow: hidden; }
    :host([anordnung="wand"]) .haupt { grid-template-rows: minmax(0, 1fr) auto; }
    :host([anordnung="wand"]) .det { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    :host([anordnung="wand"]) .kopf { margin-bottom: 12px; }
    /* Titel steht schon in der Kopfzeile drumherum (Tablet-Modus): nur die Steuerung bleibt */
    :host([ohne-titel]) .sym, :host([ohne-titel]) .tt { display: none; }
    :host([ohne-titel]) .st { flex: 1; justify-content: flex-start; }
  `];c("sw-modulseite",Te);var Le=class extends p{constructor(){super(),this.titel="",this.fuellen=!1}render(){return n`<section class="k" aria-label=${this.titel||d}>${this.titel?n`<div class="h"><span class="e">${this.titel}</span><slot name="aktion"></slot></div>`:d}<div class="i"><slot></slot></div></section>`}};Le.properties={titel:{type:String},fuellen:{type:Boolean,reflect:!0}},Le.styles=h`
    :host { display: block; min-width: 0; }
    .k { background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 14px 16px 16px; box-sizing: border-box; height: 100%; }
    :host([fuellen]) .k { display: flex; flex-direction: column; } :host([fuellen]) .i { flex: 1; min-height: 0; overflow: auto; }
    .h { display: flex; align-items: center; gap: 10px; min-height: 24px; margin-bottom: 10px; }
    .e { flex: 1; font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); }
  `;c("sw-karte",Le);var Ne=class extends p{constructor(){super(),this.werte=[],this._sp=4}connectedCallback(){super.connectedCallback();let e=s=>{let r=(this.werte||[]).length||4;return s>=150*r?r:s>=300?2:1};this._ro=new ResizeObserver(s=>{let r=e(s[0].contentRect.width);r!==this._sp&&(this._sp=r)}),this._ro.observe(this);let t=this.getBoundingClientRect().width;t&&(this._sp=e(t))}disconnectedCallback(){super.disconnectedCallback(),this._ro?.disconnect()}get spalten(){return this._sp}render(){let e=(this.werte||[]).slice(0,4),t=Math.min(this._sp,e.length||1);return n`<div class="b s${t}" role="group" aria-label="Bilanz" style="grid-template-columns:repeat(${t},minmax(0,1fr))">${e.map(s=>{let r=s.trend==="auf"?"↑ ":s.trend==="ab"?"↓ ":"",a=s.gut===!0?"gut":s.gut===!1?"schlecht":"";return n`<div class="z"><div class="t">${s.titel}</div><div class="w" style="color:${M(s.art)}">${s.wert}${s.einheit?n`<small>${s.einheit}</small>`:d}</div>
        ${s.vergleich?n`<div class="v ${a}">${r}${s.vergleich}</div>`:d}</div>`})}</div>`}};Ne.properties={werte:{type:Array},_sp:{state:!0}},Ne.styles=h`
    :host { display: block; min-width: 0; }
    .b { display: grid; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); overflow: hidden; }
    .z { padding: 14px 18px; min-width: 0; }
    .z + .z { border-left: 1px solid var(--sw-linie); }
    .b.s2 .z:nth-child(odd) { border-left: 0; } .b.s2 .z:nth-child(n+3) { border-top: 1px solid var(--sw-linie); }
    .b.s1 .z { border-left: 0; } .b.s1 .z + .z { border-top: 1px solid var(--sw-linie); }
    .t { font: var(--sw-schrift-klein); font-weight: 600; color: var(--sw-leise); }
    .w { font: var(--sw-schrift-anzeige); font-size: 30px; letter-spacing: -.01em; font-variant-numeric: tabular-nums; margin-top: 4px; white-space: nowrap; }
    .w small { font: var(--sw-schrift-text); font-weight: 600; color: var(--sw-leise); margin-left: 4px; }
    .v { font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .v.gut { color: var(--sw-gut); } .v.schlecht { color: var(--sw-schlecht); }
  `;c("sw-bilanz",Ne);var He=class extends p{constructor(){super(),this.eintraege=[],this.module=null,this.titel="Verbunden mit"}_darf(e){return!this.module||this.module.includes(e.modul)}render(){let e=this.eintraege||[];return e.length?n`<section class="k" aria-label=${this.titel}><div class="e">${this.titel}</div>${e.map(t=>n`<button ?disabled=${!this._darf(t)} data-modul=${t.modul}
        style="--f:var(--sw-modul-${t.modul}, var(--sw-akzent))" aria-label=${`${t.titel}: ${t.richtung==="nutzt"?"nutzt Werte von hier":"liefert Werte"}${t.wert?`, ${t.wert}`:""}`}
        @click=${()=>this._darf(t)&&v(this,"sw-navigiere",{act:"hzgo",k:t.modul})}>
        <span class="s" aria-hidden="true"><sw-symbol name=${t.symbol} groesse="24"></sw-symbol></span>
        <span><b>${t.titel}</b><small>${t.richtung==="nutzt"?"nutzt · ":t.richtung==="liefert"?"liefert · ":""}${t.text||""}</small></span>
        <span class="w">${t.wert||""}</span><span class="r" aria-hidden="true">${this._darf(t)?"›":""}</span></button>`)}</section>`:d}};He.properties={eintraege:{type:Array},module:{type:Array},titel:{type:String}},He.styles=[k,h`
    :host { display: block; }
    .k { background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 12px 10px 6px; }
    .e { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 2px 6px 6px; }
    button { all: unset; box-sizing: border-box; width: 100%; display: grid; grid-template-columns: 34px minmax(0, 1fr) auto 12px; gap: 10px; align-items: center;
      padding: 8px 6px; border-radius: 10px; cursor: pointer; }
    button:hover:not([disabled]) { background: color-mix(in srgb, var(--sw-text) 4%, transparent); }
    button[disabled] { cursor: default; opacity: .6; }
    button:focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 0; }
    .s { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: color-mix(in srgb, var(--f) 14%, var(--sw-flaeche2)); }
    b { display: block; font: var(--sw-schrift-text); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    small { display: block; font: var(--sw-schrift-klein); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .w { font: var(--sw-schrift-text); font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .r { font: var(--sw-schrift-klein); color: var(--sw-leise); }
  `];c("sw-verbunden",He);var De=class extends p{constructor(){super(),this.titel="Tipp"}render(){return n`<aside class="t"><span class="i" aria-hidden="true">!</span><div><b>${this.titel}</b><slot></slot></div></aside>`}};De.properties={titel:{type:String}},De.styles=h`
    :host { display: block; }
    .t { display: flex; gap: 10px; padding: 12px 14px; border-radius: var(--sw-rund-karte); background: color-mix(in srgb, var(--sw-sonne) 8%, var(--sw-flaeche1));
      border: 1px solid color-mix(in srgb, var(--sw-sonne) 30%, transparent); font: var(--sw-schrift-klein); color: var(--sw-text); }
    b { display: block; color: var(--sw-sonne); margin-bottom: 2px; }
    .i { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; background: var(--sw-sonne); color: var(--sw-grund); font-weight: 800; font-size: 13px; }
  `;c("sw-tipp",De);var Pe=class extends p{constructor(){super(),this.text="",this.ende=!1}render(){return n`<div role="group" aria-label="Zeitraum blättern"><button aria-label="zurück" @click=${()=>v(this,"sw-blaettern",{schritt:-1})}>‹</button>
      <span aria-live="polite">${this.text}</span><button aria-label="weiter" ?disabled=${this.ende} @click=${()=>v(this,"sw-blaettern",{schritt:1})}>›</button></div>`}};Pe.properties={text:{type:String},ende:{type:Boolean}},Pe.styles=[k,h`
    :host { display: inline-flex; }
    div { display: flex; align-items: center; gap: 2px; height: 40px; padding: 0 3px; border-radius: var(--sw-rund-knopf); background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); }
    button { all: unset; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 9px; cursor: pointer; color: var(--sw-text); font-size: 18px; }
    button:hover:not([disabled]) { background: var(--sw-flaeche3); } button[disabled] { opacity: .35; cursor: default; }
    button:focus-visible { outline: 2px solid var(--sw-akzent); }
    span { font: var(--sw-schrift-text); font-weight: 600; min-width: 120px; text-align: center; padding: 0 4px; font-variant-numeric: tabular-nums; }
  `];c("sw-blaettern",Pe);var qs={muell:"fenster_heizung/mu_get"},Lt="sw-n2-abo-",Zs=2e5,Ks=5e3;function Js(i,e){return i===e?!0:!i||!e?!1:i.state===e.state&&!!i.last_updated&&i.last_updated===e.last_updated}var dt=class{constructor(){this.beob=new Map;this.abos=new Map;this.zaehler={hass:0,geweckt:0,abo:0}}get hass(){return this._hass}zustand(e){return this._hass?.states?.[e]}setHass(e){let t=this._hass;if(this._hass=e,this.zaehler.hass++,!e)return;if(t?.connection!==e.connection)for(let[r,a]of this.abos)a.hoerer.size&&this.neuVerbinden(r,a);let s=new Set;for(let[r,a]of this.beob)(!t||!Js(t.states?.[r],e.states?.[r]))&&a.forEach(o=>s.add(o));this.zaehler.geweckt+=s.size,s.forEach(r=>{try{r()}catch(a){console.error("[next2] Beobachter",a)}})}beobachte(e,t){let s=[...new Set(e)];for(let r of s){let a=this.beob.get(r);a||this.beob.set(r,a=new Set),a.add(t)}return()=>{for(let r of s){let a=this.beob.get(r);a?.delete(t),a&&!a.size&&this.beob.delete(r)}}}abo(e,t){let s=this.abos.get(e);if(!s){s={stand:{nr:0,laedt:!0,veraltet:!1},hoerer:new Set};let a=this.lies(e);a!==void 0&&(s.stand={wert:a,nr:0,laedt:!0,veraltet:!0}),this.abos.set(e,s)}s.ende&&(clearTimeout(s.ende),s.ende=void 0),s.hoerer.add(t),s.ab||this.verbinden(e,s);let r=s;return()=>{r.hoerer.delete(t),!r.hoerer.size&&!r.ende&&(r.ende=setTimeout(()=>{r.ende=void 0,this.trennen(r)},Ks))}}stand(e){return this.abos.get(e)?.stand??{nr:0,laedt:!0,veraltet:!1}}aktiveAbos(){return[...this.abos].filter(([,e])=>!!e.ab).map(([e])=>e)}melde(e){this.zaehler.abo++,e.hoerer.forEach(t=>{try{t()}catch(s){console.error("[next2] Abo",s)}})}setze(e,t,s,r){t.stand={wert:s,nr:r,laedt:!1,veraltet:!1},this.schreib(e,s),this.melde(t)}verbinden(e,t){let s=this._hass?.connection;if(t.con=s,!s?.subscribeMessage){t.ab=Promise.resolve(void 0),this.ersatz(e,t);return}t.ab=s.subscribeMessage(r=>{let a=r;this.setze(e,t,a.daten,a.nr??t.stand.nr+1)},{type:"fenster_heizung/abo",modul:e}).catch(async r=>{r?.code==="unknown_command"||r?.code==="not_supported"?await this.ersatz(e,t):(t.stand={...t.stand,laedt:!1,fehler:r?.message||String(r)},this.melde(t))})}async ersatz(e,t){let s=qs[e];if(!s||!this._hass?.callWS){t.stand={...t.stand,laedt:!1,fehler:"Keine Verbindung"},this.melde(t);return}try{this.setze(e,t,await this._hass.callWS({type:s}),t.stand.nr+1)}catch(r){t.stand={...t.stand,laedt:!1,fehler:r?.message||String(r)},this.melde(t)}}trennen(e){let t=e.ab;e.ab=void 0,t?.then(s=>{try{s?.()}catch{}})}neuVerbinden(e,t){t.con!==this._hass?.connection&&(this.trennen(t),this.verbinden(e,t))}lies(e){try{let t=sessionStorage.getItem(Lt+e);return t?JSON.parse(t):void 0}catch{return}}schreib(e,t){try{let s=JSON.stringify(t);s.length<=Zs?sessionStorage.setItem(Lt+e,s):sessionStorage.removeItem(Lt+e)}catch{}}},D=new dt;var S={erstesBild:0,alt:0,n2:0,fehler:0,seit:typeof performance<"u"?performance.now():0,gesendet:0},Xs=15*6e4;function Nt(){!S.erstesBild&&typeof performance<"u"&&(S.erstesBild=Math.round(performance.now()))}function Ys(){let i=typeof window<"u"&&window.innerWidth||1e3;return i<600?"handy":i<1100?"tablet":"pc"}function gs(i=performance.now()){let e=(i-S.seit)/6e4;if(e<1)return null;let t=s=>Math.min(1e4,Math.round(s/e*10)/10);return{type:"fenster_heizung/mess",dev:Ys(),laden:Math.min(6e4,S.erstesBild),neu_alt:t(S.alt),neu_n2:t(S.n2),fehler:Math.min(99,S.fehler)}}async function We(i=performance.now()){let e=gs(i),t=D.hass;if(!e||!t?.callWS)return!1;S.alt=S.n2=S.fehler=0,S.seit=i,S.gesendet++;try{return await t.callWS(e),!0}catch{return!1}}var ms=!1;function Ht(){ms||typeof window>"u"||(ms=!0,setInterval(()=>{We()},Xs),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&We()}))}function Z(i,e,t=""){S.fehler++;let s=e;try{customElements.get("fenster-heizung-panel")?._errInst?._errSend?.({src:"oberflaeche",kind:String(s?.name||"Fehler").slice(0,60),where:`next2 · ${i}${t?" · "+t:""}`.slice(0,120),msg:String(s?.message||e||"").slice(0,600)})}catch{}console.error(`[next2] ${i}`,e)}var L=class extends p{constructor(){super(...arguments);this.modul="";this.kaputt=!1}render(){if(this.kaputt)return d;try{return this.zeichne()}catch(t){this.kaputt=!0;let s={modul:this.modul||this.localName,fehler:t,wo:this.localName,neu:()=>this.neuStarten()};return queueMicrotask(()=>{let r=new CustomEvent("sw-fehler",{detail:s,bubbles:!0,composed:!0,cancelable:!0});this.dispatchEvent(r)&&Z(s.modul,t,s.wo)}),d}}updated(t){super.updated(t),S.n2++}neuStarten(){this.kaputt=!1,this.requestUpdate()}};var Qs=["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];function er(i,e){let t=[],s=[],r=[];for(let a=0;a<i;a++){if(a>=e){t.push(null),s.push(null),r.push(null);continue}let o=a*37%11;t.push(Math.round((4+o*1.3+a%3)*10)/10),s.push(Math.round((1.5+a*5%4*.6)*10)/10),r.push(Math.round((2+a*7%5*.9)*10)/10)}return[{name:"Sonne",art:"sonne",werte:t},{name:"Akku",art:"gut",werte:s},{name:"Netz",art:"schlecht",werte:r}]}var Oe=class extends L{constructor(){super(),this.modul="en",this.anordnung="auto",this._z="monat",this._m=11,this._blatt=!1,this._aend=0}zeichne(){let e=this.anordnung==="wand",t=[{titel:"Erzeugt",wert:"412",einheit:"kWh",vergleich:"+18 % zum Vormonat",art:"sonne",trend:"auf",gut:!0},{titel:"Verbraucht",wert:"386",einheit:"kWh",vergleich:"−4 % zum Vormonat",art:"info",trend:"ab",gut:!0},{titel:"Autarkie",wert:"71",einheit:"%",vergleich:"Ziel 70 % erreicht",art:"gut",gut:!0},{titel:"Gespart",wert:"118,40",einheit:"€",vergleich:"bei 31,2 ct/kWh",art:"akzent"}],s=[{modul:"gs",symbol:"plug",titel:"Gerätestrom",text:"Waschmaschine läuft mit 92 % Sonne",wert:"38 kWh",richtung:"nutzt"},{modul:"ev",symbol:"car",titel:"E-Auto",text:"11 Ladungen",wert:"74 kWh",richtung:"nutzt"},{modul:"dt",symbol:"price",titel:"Stromtarif",text:"Preis jetzt",wert:"28,4 ct",richtung:"liefert"},{modul:"sp",symbol:"forecast",titel:"Solar-Prognose",text:"Morgen",wert:"11 kWh",richtung:"liefert"}],r=31,a=Array.from({length:r},(o,l)=>String(l+1));return n`<sw-modulseite modul="en" symbol="energyMix" titel="Energie" satz="Diesen Monat deckt die Sonne 71 % – 9 Tage ganz ohne Netz." einstellungen
        anordnung=${e?"wand":"auto"} @sw-einstellungen=${()=>{this._blatt=!0}}>
      <sw-umschalter slot="steuerung" beschriftung="Zeitraum" .optionen=${[{wert:"tag",text:"Tag"},{wert:"woche",text:"Woche"},{wert:"monat",text:"Monat"},{wert:"jahr",text:"Jahr"}]}
        wert=${this._z} @sw-wechsel=${o=>{this._z=o.detail.wert}}></sw-umschalter>
      <sw-blaettern slot="steuerung" text=${`${Qs[(this._m+12)%12]} 2026`} ?ende=${this._m>=11} @sw-blaettern=${o=>{this._m=Math.min(11,this._m+o.detail.schritt)}}></sw-blaettern>
      <sw-bilanz slot="bilanz" .werte=${t}></sw-bilanz>
      <sw-karte titel="Verbrauch je Tag · Woher" ?fuellen=${e}>
        <sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe=${e?260:240} .beschriftungen=${a} .reihen=${er(r,19)}></sw-diagramm>
      </sw-karte>
      <sw-karte slot="details" titel="Kosten-Treppe">
        <div class="tr" role="img" aria-label="Ohne Anlage 154 €, Sonne −62 €, Akku −24 €, bezahlt 68 €">
          <div><b>154 €</b><i style="height:96px;background:var(--sw-schlecht)"></i>Ohne Anlage</div>
          <div><b>−62 €</b><i style="height:38px;background:var(--sw-sonne)"></i>Sonne</div>
          <div><b>−24 €</b><i style="height:16px;background:var(--sw-gut)"></i>Akku</div>
          <div><b>68 €</b><i style="height:44px;background:var(--sw-info)"></i>Bezahlt</div></div>
      </sw-karte>
      <sw-karte slot="details" titel="Größte Verbraucher">
        <div class="vb">${[["heatpump","Wärmepumpe","126 kWh",33],["car","E-Auto","74 kWh",19],["washer","Waschen & Trocknen","38 kWh",10]].map(([o,l,u,b])=>n`<div><sw-symbol name=${o} groesse="26"></sw-symbol><span>${l}<small>${u} · ${b} %</small></span><u><span style="width:${b*3}%"></span></u></div>`)}</div>
      </sw-karte>
      <sw-karte slot="seite" titel="Herkunft im Dezember">
        <div class="zs"><sw-ring wert="71" art="gut" groesse="104" text="71 %" beschriftung="Autarkie 71 %"></sw-ring>
          <div class="lg"><span><i style="background:var(--sw-sonne)"></i>Sonne <b>55 %</b></span><span><i style="background:var(--sw-gut)"></i>Akku <b>16 %</b></span><span><i style="background:var(--sw-schlecht)"></i>Netz <b>29 %</b></span></div></div>
      </sw-karte>
      <sw-verbunden slot="seite" .eintraege=${s}></sw-verbunden>
      ${e?"":n`<sw-tipp slot="seite">Die Wärmepumpe läuft an sonnigen Tagen am günstigsten zwischen 11 und 14 Uhr. Im Dezember wären so 8 € weniger angefallen.</sw-tipp>`}
    </sw-modulseite>
    <sw-blatt titel="Energie einstellen" ?offen=${this._blatt} @sw-schliessen=${()=>{this._blatt=!1}}>
      <div class="ez">
        <div class="r"><span>Kosten in der Bilanz zeigen</span><sw-schalter beschriftung="Kosten in der Bilanz zeigen" an @sw-wechsel=${()=>{this._aend++}}></sw-schalter></div>
        <div class="r"><span>Vergleich mit dem Vormonat</span><sw-schalter beschriftung="Vergleich mit dem Vormonat" an @sw-wechsel=${()=>{this._aend++}}></sw-schalter></div>
        <div class="r"><span>Akku getrennt ausweisen</span><sw-schalter beschriftung="Akku getrennt ausweisen" @sw-wechsel=${()=>{this._aend++}}></sw-schalter></div>
        <p>Energiequellen und Preise stehen unter Einstellungen › Haus – hier nur, wie Energie sie zeigt.</p>
      </div>
      <sw-speichern-leiste slot="fuss" anzahl=${this._aend} @sw-verwerfen=${()=>{this._aend=0}} @sw-speichern=${()=>{this._aend=0,this._blatt=!1}}></sw-speichern-leiste>
    </sw-blatt>`}};Oe.properties={anordnung:{type:String},_z:{state:!0},_m:{state:!0},_blatt:{state:!0},_aend:{state:!0}},Oe.styles=h`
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
  `;c("sw-schablone-test",Oe);var tr=[{wert:"day",text:"Tag"},{wert:"week",text:"Woche"},{wert:"month",text:"Monat"},{wert:"year",text:"Jahr"}],bs=(i,e=1)=>i.toLocaleString("de-DE",{minimumFractionDigits:e,maximumFractionDigits:e}),Q=i=>`${i<0?"−":""}${bs(Math.abs(i),2)} €`,sr=i=>bs(i,i>=100?0:1),Be=class extends L{constructor(){super(),this.modul="en",this.daten=null,this.module=null,this.anordnung="auto"}_los(e,t=""){v(this,"sw-navigiere",{act:e,k:t})}_treppe(e){let a=Math.max(.01,e.ohne,e.netto),o=104/a,l=78,u=[{l:"Ohne Anlage",v:e.ohne,von:0,bis:e.ohne,f:"var(--sw-schlecht)"},{l:"Eigenverbrauch",v:-e.eigen,von:e.ohne-e.eigen,bis:e.ohne,f:"var(--sw-sonne)"},{l:"Vergütung",v:-e.verguetung,von:e.ohne-e.eigen-e.verguetung,bis:e.ohne-e.eigen,f:"var(--sw-gut)"},{l:e.netto>=0?"Bezahlt":"Plus",v:e.netto,von:Math.min(0,e.netto),bis:Math.max(0,e.netto),f:"var(--sw-info)"}],b=f=>132-f*o;return R`<svg viewBox="0 0 ${440} ${170}" role="img" aria-label=${`Ohne Anlage ${Q(e.ohne)}, Eigenverbrauch spart ${Q(e.eigen)}, Vergütung ${Q(e.verguetung)}, ${e.netto>=0?"bezahlt":"Plus"} ${Q(Math.abs(e.netto))}`}>
      <line x1="0" x2=${440} y1=${132} y2=${132} stroke="var(--sw-linie2)" />
      ${u.map((f,w)=>{let x=10+w*108,A=b(Math.max(f.von,f.bis)),C=Math.max(3,Math.abs(f.bis-f.von)*o);return R`<rect x=${x} y=${A} width=${l} height=${C} rx="7" fill=${f.f} />
          ${w<3?R`<line x1=${x+l} x2=${x+108} y1=${b(w===0?e.ohne:f.von)} y2=${b(w===0?e.ohne:f.von)} stroke="var(--sw-linie2)" stroke-dasharray="3 3" />`:d}
          <text class="w" x=${x+l/2} y=${A-6} text-anchor="middle">${w===1||w===2?"−"+Q(Math.abs(f.v)):Q(Math.abs(f.v))}</text>
          <text x=${x+l/2} y=${152} text-anchor="middle">${f.l}</text>`})}</svg>`}zeichne(){let e=this.daten,t=this.anordnung==="wand";if(!e)return n`<sw-bereich zustand="laedt" titel="Energie"></sw-bereich>`;if(e.status==="einrichten")return n`<sw-modulseite modul="en" symbol="energyMix" titel="Energie" satz="Solar, Netz und Akku auf einer Seite – Bilanz, Verlauf, Herkunft und Kosten.">
        <sw-bereich zustand="leer" symbol="energyMix" titel="Energie-Übersicht einrichten" text="Wähle den Sensor für die Solar-Leistung und den Netz-Sensor. Danach siehst du Bilanz, Verlauf, Herkunft und Kosten."
          aktion=${e.admin?"Einrichten":""} @sw-aktion=${()=>this._los("mdensetup")}></sw-bereich></sw-modulseite>`;let s=n`
      <sw-umschalter slot="steuerung" beschriftung="Zeitraum" .optionen=${tr} wert=${e.zeitraum} @sw-wechsel=${l=>this._los("enrange",l.detail.wert)}></sw-umschalter>
      <sw-blaettern slot="steuerung" text=${e.periode} ?ende=${e.ende} @sw-blaettern=${l=>this._los("enoff",String(l.detail.schritt))}></sw-blaettern>
      ${e.ende?d:n`<button slot="steuerung" class="heute" @click=${()=>this._los("enoff","0")}>Heute</button>`}`,r=e.herkunft,a=e.kosten,o=r?n`<sw-karte slot="seite" titel=${r.titel}><div class="zs">
        <sw-ring wert=${r.autarkie??0} art="gut" groesse="104" text=${r.autarkie==null?"–":`${r.autarkie} %`} beschriftung=${`Autarkie ${r.autarkie??"–"} %`}></sw-ring>
        <div class="lg">${[["Sonne",r.sonne,"sonne"],["Akku",r.akku,"gut"],["Netz",r.netz,"schlecht"]].map(([l,u,b])=>{let f=r.sonne+r.akku+r.netz;return n`<span><i style="background:var(--sw-${b})"></i>${l} <b>${f>0?Math.round(u/f*100):0} %</b></span>`})}<span style="color:var(--sw-leise)">Autarkie: Anteil ohne Netz</span></div></div></sw-karte>`:d;return n`<sw-modulseite modul="en" symbol="energyMix" titel="Energie" satz=${e.satz} ?einstellungen=${e.admin} ?ohne-titel=${t} anordnung=${t?"wand":"auto"}
        @sw-einstellungen=${()=>this._los("mdenset")}>
      ${s}
      <sw-bilanz slot="bilanz" .werte=${e.bilanz}></sw-bilanz>
      <sw-karte titel=${e.verlauf?e.verlauf.titel:"Verlauf"} ?fuellen=${t}>
        ${e.verlauf?n`<sw-diagramm typ="balken" gestapelt einheit=${e.verlauf.einheit} hoehe=${250} dezimal="1" .beschriftungen=${e.verlauf.beschriftungen} .reihen=${e.verlauf.reihen}></sw-diagramm>`:n`<div class="leer">Für diesen Zeitraum gibt es noch keine Werte.</div>`}
        ${e.hinweis?n`<div class="hw">${e.hinweis}</div>`:d}
      </sw-karte>
      <sw-karte slot="details" titel=${`Kosten · ${e.periode}`}>
        ${a?n`<div class="tr">${this._treppe(a)}<div class="fu">${a.preis}</div></div>`:n`<div class="leer">Noch keine Werte für die Kosten.</div>`}
      </sw-karte>
      <sw-karte slot="details" titel=${e.verbraucherTitel||"Wohin der Strom geht"}>
        ${e.verbraucher&&e.verbraucher.length?n`<div class="vb">${e.verbraucher.map(l=>n`<div class="z"><sw-symbol name=${l.symbol} groesse="28"></sw-symbol>
            <span>${l.titel}<small>${sr(l.kwh)} kWh · ${Math.round(l.anteil)} %</small></span><u><span style="width:${Math.min(100,l.anteil)}%"></span></u></div>`)}</div>`:n`<div class="leer">${e.verbraucherHinweis||"Keine Aufteilung für diesen Zeitraum."}</div>`}
      </sw-karte>
      ${o}
      <sw-verbunden slot="seite" .eintraege=${e.verbunden} .module=${this.module}></sw-verbunden>
      ${e.tipp&&!t?n`<sw-tipp slot="seite">${e.tipp}</sw-tipp>`:d}
    </sw-modulseite>`}};Be.properties={daten:{attribute:!1},module:{attribute:!1},anordnung:{type:String}},Be.styles=h`
    :host { display: block; }
    .tr svg { display: block; width: 100%; height: auto; overflow: visible; }
    .tr text { font: var(--sw-schrift-klein); fill: var(--sw-leise); }
    .tr text.w { font-weight: 700; fill: var(--sw-text); }
    .tr .fu { margin-top: 8px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .vb { display: grid; gap: 12px; }
    .vb .z { display: grid; grid-template-columns: 30px minmax(0, 1fr) minmax(60px, 30%); gap: 10px; align-items: center; font: var(--sw-schrift-text); }
    .vb small { display: block; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .vb u { display: block; height: 6px; border-radius: 3px; background: var(--sw-flaeche3); text-decoration: none; overflow: hidden; }
    .vb u span { display: block; height: 100%; border-radius: 3px; background: var(--sw-info); }
    .zs { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; align-items: center; }
    .lg { display: grid; gap: 8px; font: var(--sw-schrift-klein); }
    .lg i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 8px; vertical-align: -1px; }
    .lg b { float: right; font-variant-numeric: tabular-nums; }
    .leer { color: var(--sw-leise); font: var(--sw-schrift-text); padding: 4px 0; }
    .hw { font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 8px; }
    .heute { all: unset; cursor: pointer; font: var(--sw-schrift-text); font-weight: 600; color: var(--sw-akzent); padding: 0 6px; }
  `;c("sw-energie",Be);var rr=[{wert:"day",text:"Tag"},{wert:"week",text:"Woche"},{wert:"month",text:"Monat"},{wert:"year",text:"Jahr"}],ws=["var(--sw-sonne)","var(--sw-gut)","var(--sw-schlecht)"],vs={laeuft:["gut","läuft"],fertig:["akzent","fertig"],bereit:["neutral","bereit"],dauer:["neutral","Dauerverbraucher"],leer:["neutral","keine Daten"]},ir=i=>new Date(i).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}),Ue=class extends L{constructor(){super(),this.modul="gs",this.daten=null,this.module=null,this.anordnung="auto"}_los(e,t=""){v(this,"sw-navigiere",{act:e,k:t})}_geraet(e){let t=e.mix[0]+e.mix[1]+e.mix[2],[s,r]=vs[e.zustand]||vs.bereit;return n`<button class="g ${e.zustand}" data-id=${e.id} aria-label=${`${e.name}: ${r}. Geräte-Seite öffnen`} @click=${()=>this._los("gsdet",e.id)}>
      <div class="k"><span class="bild" aria-hidden="true"><sw-symbol name=${e.symbol} groesse="40"></sw-symbol></span>
        <span><b>${e.name}</b><small><sw-chip art=${s} punkt>${r}</sw-chip><span>${e.jetzt}</span></small></span></div>
      <div class="mx" role="img" aria-label=${t>0?`Sonne ${Math.round(e.mix[0]/t*100)} %, Akku ${Math.round(e.mix[1]/t*100)} %, Netz ${Math.round(e.mix[2]/t*100)} %`:"noch keine Daten"}>
        ${t>0?e.mix.map((a,o)=>n`<i style="width:${a/t*100}%;background:${ws[o]}"></i>`):d}</div>
      ${e.rest?n`<div class="rest">${e.rest.text}<u><i style="width:${Math.round(e.rest.anteil*100)}%"></i></u></div>`:d}
      <div class="zl"><span><b>${e.kwh}</b> kWh</span><span>Kosten <b>${e.kosten}</b></span><span>gespart <b>${e.gespart}</b></span></div>
      ${e.rat?n`<div class="rat">${e.rat}</div>`:d}
    </button>`}_fenster(e){let t=e.geraete.filter(o=>o.fenster),s=e.tag,r=s.bis-s.von,a=o=>Math.max(0,Math.min(100,(o-s.von)/r*100));return t.length?n`<div class="fw" role="list">${t.map(o=>{let l=o.fenster;return n`<div class="fz" role="listitem"><sw-symbol name=${o.symbol} groesse="26"></sw-symbol><b>${o.name}<small>${l.text}</small></b>
        <div class="bahn" role="img" aria-label=${`${o.name}: ${l.text}`}><i style="left:${a(l.von)}%;width:${Math.max(2,a(l.bis)-a(l.von))}%"></i>${s.jetzt!=null&&!l.morgen?n`<em style="left:${a(s.jetzt)}%"></em>`:d}</div>
        <button class="er ${l.erinnert?"an":""}" aria-pressed=${l.erinnert?"true":"false"} @click=${()=>this._los("gsrem",o.id)}>${l.erinnert?"✓ erinnert":`${l.morgen?"morgen ":""}${ir(l.von)} erinnern`}</button></div>`})}<div class="sk" aria-hidden="true"><span>6 Uhr</span><span>10</span><span>14</span><span>18</span><span>22 Uhr</span></div></div>`:n`<div class="leer">Gerade gibt es keine Empfehlung – alle Geräte laufen, sind fertig oder laufen dauernd.</div>`}zeichne(){let e=this.daten,t=this.anordnung==="wand";if(!e||e.status==="laedt")return n`<sw-modulseite modul="gs" symbol="plug" titel="Gerätestrom" satz="Lade Gerätestrom …"><sw-kennzahl zustand="laedt" titel="Geräte"></sw-kennzahl></sw-modulseite>`;if(e.status==="leer")return n`<sw-modulseite modul="gs" symbol="plug" titel="Gerätestrom" satz="Woher der Strom für Waschmaschine, Trockner und Co. kommt – und was er kostet.">
        <sw-bereich zustand="leer" symbol="washer" titel="Noch kein Gerät eingerichtet" text="Je Gerät ein Leistungssensor: Dann siehst du Sonne, Akku und Netz je Durchlauf, Kosten, Ersparnis und die beste Startzeit."
          aktion=${e.admin?"Gerät hinzufügen":""} @sw-aktion=${()=>this._los("gsset")}></sw-bereich></sw-modulseite>`;let s=e.mixSumme,r=s[0]+s[1]+s[2];return n`<sw-modulseite modul="gs" symbol="plug" titel="Gerätestrom" satz=${e.satz} ?einstellungen=${e.admin} ?ohne-titel=${t} anordnung=${t?"wand":"auto"} @sw-einstellungen=${()=>this._los("gsset")}>
      <sw-umschalter slot="steuerung" beschriftung="Zeitraum" .optionen=${rr} wert=${e.zeitraum} @sw-wechsel=${a=>this._los("gsrange",a.detail.wert)}></sw-umschalter>
      <sw-blaettern slot="steuerung" text=${e.periode} ?ende=${e.ende} @sw-blaettern=${a=>this._los("gsoff",String(a.detail.schritt))}></sw-blaettern>
      ${e.ende?d:n`<button slot="steuerung" class="heute" @click=${()=>this._los("gsoff","0")}>Heute</button>`}
      <sw-bilanz slot="bilanz" .werte=${e.bilanz}></sw-bilanz>
      <sw-karte titel=${`Geräte · ${e.periode}`} ?fuellen=${t}>${e.hinweis?n`<div class="hw">${e.hinweis}</div>`:d}<div class="gr">${e.geraete.map(a=>this._geraet(a))}</div></sw-karte>
      <sw-karte slot="details" titel=${e.verlauf?e.verlauf.titel:"Woher der Strom kam"}>
        ${e.verlauf?n`<sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe="190" dezimal="2" .beschriftungen=${t?e.verlauf.beschriftungen.map(a=>a.length>7?a.slice(0,6)+"…":a):e.verlauf.beschriftungen} .reihen=${e.verlauf.reihen}></sw-diagramm>`:n`<div class="leer">Noch keine Durchläufe in diesem Zeitraum.</div>`}
      </sw-karte>
      <sw-karte slot="details" titel="Bestes Startfenster · 6–22 Uhr">${this._fenster(e)}</sw-karte>
      <sw-karte slot="seite" titel=${`Herkunft · ${e.periode}`}><div class="zs">
        <sw-ring wert=${e.eigen??0} art="sonne" groesse="96" text=${e.eigen==null?"–":`${Math.round(e.eigen)} %`} beschriftung=${`eigener Strom ${e.eigen==null?"–":Math.round(e.eigen)} %`}></sw-ring>
        <div class="lg">${["Sonne","Akku","Netz"].map((a,o)=>n`<span><i style="background:${ws[o]}"></i>${a} <b>${r>0?Math.round(s[o]/r*100):0} %</b></span>`)}<span style="color:var(--sw-leise)">eigener Strom = Sonne + Akku</span></div></div></sw-karte>
      ${e.akku?n`<sw-karte slot="seite" titel="Akku-Strom kostet"><div class="ak"><b>${e.akku.ct}</b><small>ct/kWh</small><p>${e.akku.text}</p></div></sw-karte>`:d}
      <sw-verbunden slot="seite" .eintraege=${e.verbunden} .module=${this.module}></sw-verbunden>
      ${e.tipp&&!t?n`<sw-tipp slot="seite">${e.tipp}</sw-tipp>`:d}
    </sw-modulseite>`}};Ue.properties={daten:{attribute:!1},module:{attribute:!1},anordnung:{type:String}},Ue.styles=h`
    :host { display: block; }
    .gr { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
    .g { all: unset; box-sizing: border-box; cursor: pointer; display: grid; gap: 10px; padding: 14px; border-radius: var(--sw-rund-karte);
      background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); transition: border-color var(--sw-zeit-schnell); }
    .g:hover { border-color: var(--sw-linie2); }
    .g:focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
    .g.laeuft { border-color: color-mix(in srgb, var(--sw-gut) 45%, transparent); background: color-mix(in srgb, var(--sw-gut) 5%, var(--sw-flaeche1)); }
    .k { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 12px; align-items: center; }
    .bild { width: 52px; height: 52px; border-radius: 14px; display: grid; place-items: center; background: var(--sw-flaeche2); }
    .k b { display: block; font: var(--sw-schrift-abschnitt); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .k small { display: flex; gap: 8px; align-items: center; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 2px; min-width: 0; }
    .k small span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mx { display: flex; height: 8px; border-radius: 4px; overflow: hidden; background: var(--sw-flaeche3); }
    .mx i { display: block; height: 100%; }
    .zl { display: flex; justify-content: space-between; gap: 8px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .zl b { color: var(--sw-text); font-variant-numeric: tabular-nums; }
    .rest { font: var(--sw-schrift-klein); color: var(--sw-gut); }
    .rest u { display: block; height: 4px; margin-top: 4px; border-radius: 2px; background: var(--sw-flaeche3); text-decoration: none; overflow: hidden; }
    .rest u i { display: block; height: 100%; background: var(--sw-gut); }
    .rat { font: var(--sw-schrift-klein); color: var(--sw-sonne); }
    /* Startfenster */
    .fw { display: grid; gap: 8px; }
    .fz { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto; grid-template-areas: "s n e" "b b b"; gap: 6px 10px; align-items: center; font: var(--sw-schrift-klein); }
    .fz sw-symbol { grid-area: s; } .fz b { grid-area: n; } .fz .er { grid-area: e; } .fz .bahn { grid-area: b; }
    .fz small { color: var(--sw-leise); font-weight: 500; margin-left: 6px; }
    .fz b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 13px; }
    .bahn { position: relative; height: 22px; border-radius: 6px; background: var(--sw-flaeche2); }
    .bahn i { position: absolute; top: 3px; bottom: 3px; border-radius: 5px; background: color-mix(in srgb, var(--sw-sonne) 55%, transparent); border: 1px solid var(--sw-sonne); box-sizing: border-box; }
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
  `;c("sw-geraete",Ue);var je=class{constructor(e,t){this.host=e;this.ids=t;e.addController(this)}hostConnected(){this.neu()}hostDisconnected(){this.ab?.(),this.ab=void 0}neu(){this.ab?.(),this.ab=D.beobachte(this.ids(),()=>this.host.requestUpdate())}zustand(e){return D.zustand(e)}wert(e){return D.zustand(e)?.state}},Ve=class{constructor(e,t){this.host=e;this.modul=t;e.addController(this)}hostConnected(){this.ab=D.abo(this.modul,()=>this.host.requestUpdate())}hostDisconnected(){this.ab?.(),this.ab=void 0}get stand(){return D.stand(this.modul)}get wert(){return this.stand.wert}};var xs="binary_sensor.strom_waerme_muell_rausstellen";function nr(i){return i==null?"–":i===0?"heute":i===1?"morgen":`in ${i} Tagen`}var ht=class extends L{constructor(){super(...arguments);this.modul="mu";this.aufbauten=0;this.abo=new Ve(this,"muell");this.ent=new je(this,()=>[xs])}updated(t){super.updated(t),this.aufbauten++}zeichne(){let t=this.abo.stand,s=(t.wert?.bins||[]).filter(u=>u.days!=null&&u.state!=="skip").sort((u,b)=>(u.days??99)-(b.days??99))[0],r=t.fehler&&!t.wert?"fehler":t.laedt&&!t.wert?"laedt":t.wert&&t.wert.on===!1?"leer":"normal",a=this.ent.zustand(xs),o=a?.state==="on",l=a?.attributes?.arten||[];return n`
      <sw-kennzahl titel="Nächste Abholung" symbol="bin" art="modul-mu" zustand=${r}
        wert=${s?s.name:""} unter=${s?nr(s.days)+(t.veraltet?" · wird aktualisiert":""):""}
        hinweis=${r==="fehler"?t.fehler||"":"Müllabfuhr ist ausgeschaltet"} aktion=${r==="leer"?"Einrichten":"Erneut versuchen"}></sw-kennzahl>
      <sw-kennzahl titel="Tonne rausstellen" symbol="bin" art=${o?"warnung":"gut"} zustand=${a?"normal":"laedt"}
        wert=${o?"Ja":"Nein"} unter=${o?l.join(", "):"heute nichts"}></sw-kennzahl>
    `}};ht.styles=h`
    :host { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--sw-abstand-3); }
  `;c("sw-test-muell",ht);var ee=class ee extends p{constructor(){super(),this.ohneRahmen=!1,this.breit=!1}connectedCallback(){super.connectedCallback();let e=t=>{let s=t>=ee.BREIT;s!==this.breit&&(this.breit=s,this.toggleAttribute("breit",s),this.dispatchEvent(new CustomEvent("sw-breite",{detail:{breit:s},bubbles:!0,composed:!0})))};typeof ResizeObserver<"u"&&(this.ro=new ResizeObserver(t=>e(t[0].contentRect.width)),this.ro.observe(this)),e(this.getBoundingClientRect().width)}disconnectedCallback(){super.disconnectedCallback(),this.ro?.disconnect()}render(){return n`<div class="leiste"><slot name="leiste"></slot></div><div class="kopf"><slot name="kopf"></slot></div><div class="inhalt"><slot></slot></div>`}};ee.properties={ohneRahmen:{type:Boolean,attribute:"ohne-rahmen",reflect:!0},breit:{type:Boolean,reflect:!0}},ee.BREIT=1e3,ee.styles=h`
    :host { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: auto 1fr; grid-template-areas: "leiste kopf" "leiste inhalt"; min-height: 100%; }
    .leiste { grid-area: leiste; min-width: 0; }
    .kopf { grid-area: kopf; min-width: 0; }
    .inhalt { grid-area: inhalt; min-width: 0; display: block; }
    :host([ohne-rahmen]) .leiste, :host([ohne-rahmen]) .kopf, :host(:not([breit])) .leiste, :host(:not([breit])) .kopf { display: none; }
  `;var pt=ee;c("sw-huelle",pt);var ks="sw_n2_leiste_klein",te=class extends p{constructor(){super();let e=!1;try{e=localStorage.getItem(ks)==="1"}catch{}this.klein=e}geh(e,t=""){v(this,"sw-navigiere",{act:e,k:t,seite:e!=="n2info"})}umschalten(){this.klein=!this.klein;try{localStorage.setItem(ks,this.klein?"1":"0")}catch{}}eintrag(e,t,s=e.id){return n`<button class="e ${e.aktiv?"on":""}" style="--c:${e.farbe}" @click=${()=>this.geh(t,s)}
      title=${e.name} aria-label=${e.name+(e.punkt?" – neue Meldung":"")} aria-current=${e.aktiv?"page":"false"}>
      <span class="s" aria-hidden="true">${H(e.symbol)}</span><span class="t">${e.kurz}</span>${e.punkt?n`<em style="background:${e.punkt}"></em>`:d}</button>`}render(){let e=this.daten;return e?n`<nav aria-label="Seiten">
      <button class="logo" @click=${()=>this.geh("n2info")} title=${"Strom & Wärme · "+e.version} aria-label="Info zu Strom &amp; Wärme"><img src=${e.logo} alt="" draggable="false"><i>N</i></button>
      ${e.heute?this.eintrag(e.heute,"mdgo","st"):d}
      <div class="trenn"></div>
      ${e.favoriten.length?n`<div class="tag">FAVORITEN</div>`:d}
      ${e.favoriten.map(t=>this.eintrag(t,"mdgo"))}
      ${e.aktuell?n`<div class="trenn"></div>${this.eintrag(e.aktuell,"mdgo")}`:d}
      ${this.eintrag({id:"alle",name:`Alle ${e.alle.anzahl} Module`,kurz:`Alle ${e.alle.anzahl}`,farbe:"var(--sw-akzent)",symbol:e.alle.symbol,aktiv:e.alle.offen},"mdrall")}
      <div class="luft"></div>
      ${e.unten.map(t=>this.eintrag(t,t.id))}
      <button class="zu" @click=${()=>this.umschalten()} aria-label=${this.klein?"Leiste ausklappen":"Leiste einklappen"} title=${this.klein?"Ausklappen":"Einklappen"}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </nav>`:d}};te.properties={daten:{attribute:!1},klein:{type:Boolean,reflect:!0}},te.styles=[k,h`
    :host { display: block; position: sticky; top: 0; height: 100vh; height: 100dvh; box-sizing: border-box; width: 88px;
      background: var(--sw-flaeche1); border-right: 1px solid var(--sw-linie); transition: width var(--sw-zeit-normal) ease; }
    :host([klein]) { width: 64px; }
    nav { height: 100%; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 14px 0 10px; box-sizing: border-box; overflow-y: auto; scrollbar-width: none; }
    nav::-webkit-scrollbar { display: none; }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    .logo { position: relative; width: 48px; height: 48px; border-radius: 14px; margin-bottom: 8px; flex: none; }
    .logo img { width: 100%; height: 100%; border-radius: 14px; display: block; }
    .logo i { position: absolute; right: -4px; bottom: -4px; width: 18px; height: 18px; border-radius: 50%; background: var(--sw-info); color: var(--sw-auf-info);
      border: 2px solid var(--sw-flaeche1); font: 800 10px/18px var(--sw-schrift-familie); text-align: center; font-style: normal; box-sizing: content-box; }
    :host([klein]) .logo { width: 40px; height: 40px; border-radius: 12px; }
    .e { position: relative; width: 70px; min-height: 56px; border-radius: 14px; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 3px; padding: 5px 2px; color: var(--sw-leise); font: 600 10.5px/1.15 var(--sw-schrift-familie); text-align: center; flex: none;
      transition: background var(--sw-zeit-schnell), color var(--sw-zeit-schnell); }
    .e:hover { background: var(--sw-flaeche2); color: var(--sw-text); }
    .e.on { background: color-mix(in srgb, var(--c, var(--sw-akzent)) 16%, transparent); color: var(--sw-text); }
    .e.on::before { content: ""; position: absolute; left: -9px; top: 12px; bottom: 12px; width: 4px; border-radius: 0 4px 4px 0; background: var(--c, var(--sw-akzent)); }
    .e .s { width: 30px; height: 30px; display: grid; place-items: center; }
    .e .s svg { width: 30px; height: 30px; }
    .e span.t { max-width: 68px; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; hyphens: none; }
    .e em { position: absolute; top: 6px; right: 14px; width: 9px; height: 9px; border-radius: 50%; border: 2px solid var(--sw-flaeche1); font-style: normal; }
    :host([klein]) .e { width: 50px; min-height: 46px; }
    :host([klein]) .e span.t { display: none; }
    :host([klein]) .e em { right: 6px; }
    :host([klein]) .e.on::before { left: -7px; }
    .trenn { width: 40px; height: 1px; background: var(--sw-linie2); margin: 6px 0; flex: none; }
    .tag { font: 700 8.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leiser); margin: 4px 0 2px; flex: none; }
    :host([klein]) .tag { display: none; }
    .luft { flex: 1; min-height: 12px; }
    .zu { width: 36px; height: 28px; border-radius: 8px; display: grid; place-items: center; color: var(--sw-leiser); flex: none; margin-top: 4px; }
    .zu:hover { background: var(--sw-flaeche2); color: var(--sw-text); }
    .zu svg { transition: transform var(--sw-zeit-normal); }
    :host([klein]) .zu svg { transform: rotate(180deg); }
  `];c("sw-seitenleiste",te);var $s=[["lebendig","Lebendig","Alles an: Advent und Schmuck überall, Neuigkeiten und erste Fragen als Fenster, Sponsor-Hinweise."],["ruhig","Ruhig","Neues sammelt sich in der Glocke, Schmuck nur auf der Startseite, Bewegung dezent, erste Fragen nach drei Tagen."],["wichtig","Nur Wichtiges","Nur Warnungen und Alarme. Keine Hinweise, keine Neuigkeiten, keine Bewegung."]],se=class extends p{constructor(){super(),this.offen="",this.reiter=""}connectedCallback(){super.connectedCallback(),this._zu=e=>{this.offen&&!e.composedPath().includes(this)&&(this.offen="")},this._esc=e=>{e.key==="Escape"&&this.offen&&(this.offen="")},document.addEventListener("pointerdown",this._zu,!0),document.addEventListener("keydown",this._esc)}disconnectedCallback(){super.disconnectedCallback(),this._zu&&document.removeEventListener("pointerdown",this._zu,!0),this._esc&&document.removeEventListener("keydown",this._esc)}zentrale(e,t){let s=[["wichtig","Wichtig",e.wichtig.length],["hinweise","Hinweise",e.hinweise.length],["neu","Neuigkeiten",e.neu.length],["verlauf","Verlauf",0]],r=l=>n`<div class="zr"><i style="background:${l.farbe}"></i>
      <button class="tx" @click=${()=>this.geh(l.act,l.k,l.act==="mdgo")}><b>${l.quelle}</b><span>${l.text}</span></button>
      ${l.knopf?n`<button class="kn" @click=${()=>this.geh(l.act,l.k)}>${l.knopf}</button>`:d}</div>`,a={wichtig:"Nichts Dringendes.",hinweise:"Keine Hinweise – alles in Ordnung.",neu:"Nichts Neues.",verlauf:"Noch nichts gemeldet."},o=t==="verlauf"?e.verlauf.map(l=>n`<div class="zr ${l.offen?"":"erl"}"><i style="background:${l.farbe}"></i><div class="tx"><b>${l.quelle}${l.offen?"":" · erledigt"}</b><span>${l.text}</span></div><time>${l.zeit}</time></div>`):(t==="wichtig"?e.wichtig:t==="hinweise"?e.hinweise:e.neu).map(r);return n`<div class="pop z" role="dialog" aria-label="Mitteilungen">
      <div class="rt" role="tablist">${s.map(([l,u,b])=>n`<button role="tab" class="${l===t?"on":""} ${l==="wichtig"&&b?"w":""}" aria-selected=${l===t} @click=${()=>{this.reiter=l}}>${u}${b?n`<i>${b}</i>`:d}</button>`)}</div>
      ${o.length?o:n`<div class="leer">${a[t]}</div>`}
      ${t==="hinweise"&&e.hinweise.length?n`<button class="lnk" @click=${()=>this.geh("mdgo","st",!0)}>Alle Hinweise auf der Startseite ›</button>`:d}</div>`}zeigeInfo(){this.offen="profil"}geh(e,t="",s=!1){this.offen="",v(this,"sw-navigiere",{act:e,k:t,seite:s})}render(){let e=this.daten;if(!e)return d;let t=e.zentrale,s=t.wichtig.length+t.hinweise.length+t.neu.length,r=t.wichtig.length,a=this.reiter||(t.wichtig.length?"wichtig":t.hinweise.length?"hinweise":t.neu.length?"neu":"verlauf");return n`<header>
      <div class="t">${e.symbol?n`<span class="s" aria-hidden="true">${H(e.symbol)}</span>`:d}<div><b>${e.titel}</b>${e.unter?n`<small>${e.unter}</small>`:d}</div></div>
      <button class="such" @click=${()=>this.geh("n2suche","",!0)} aria-label="Suchen (Strg+K)">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        Suchen oder Befehl …<kbd>Strg K</kbd></button>
      <div class="r">
        ${e.aktionen.map(o=>n`<button class="akt ${o.haupt?"haupt":""}" @click=${()=>this.geh(o.act,o.k||"")}>${o.text}</button>`)}
        ${e.chip?n`<button class="chip" @click=${()=>this.geh(e.chip.act,e.chip.k)} title="Jetzt neu laden">↻ ${e.chip.text}</button>`:d}
        ${e.wetter?n`<button class="wx" @click=${()=>this.geh(e.wetter.act,e.wetter.k,!0)} aria-label=${"Wetter: "+e.wetter.text}>${H(e.wetter.symbol)}${e.wetter.text}</button>`:d}
        <button class="ib ${this.offen==="glocke"?"auf":""}" @click=${()=>{this.offen=this.offen==="glocke"?"":"glocke",this.reiter=""}} aria-label=${"Meldungen"+(s?": "+s:"")} aria-expanded=${this.offen==="glocke"} style=${r?"--sw-warnung: var(--sw-schlecht)":""}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z M10 21h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${s?n`<em>${s}</em>`:d}</button>
        <button class="av ${this.offen==="profil"?"auf":""}" @click=${()=>{this.offen=this.offen==="profil"?"":"profil"}} aria-label="Profil und Info" aria-expanded=${this.offen==="profil"}>${(e.profil.name||"?").trim().charAt(0).toUpperCase()}</button>
      </div>
      ${this.offen==="glocke"?this.zentrale(t,a):d}
      ${this.offen==="profil"?n`<div class="pop" role="dialog" aria-label="Profil und Info">
        <div class="wer"><span class="av" aria-hidden="true">${(e.profil.name||"?").trim().charAt(0).toUpperCase()}</span>${e.profil.name}</div>
        ${e.profil.menue.map(o=>n`<button class="mz" @click=${()=>this.geh(o.act,o.k||"")}><span class="s" aria-hidden="true">${H(o.symbol||"")}</span>${o.text}</button>`)}
        <div class="ru"><h5>RUHIGER MODUS</h5><div class="w" role="radiogroup" aria-label="Ruhiger Modus">${$s.map(([o,l])=>n`<button role="radio" aria-checked=${e.ruhe===o} class=${e.ruhe===o?"on":""} @click=${()=>v(this,"sw-navigiere",{act:"n2ruhe",k:o})}>${l}</button>`)}</div>
          <p>${$s.find(o=>o[0]===e.ruhe)?.[2]||""}</p></div>
        <div class="info">${e.profil.info.map(([o,l])=>n`<span>${o}</span><b>${l}</b>`)}</div>
        <button class="lnk" @click=${()=>this.geh("mver")}>Änderungen ansehen ›</button></div>`:d}
    </header>`}};se.properties={daten:{attribute:!1},offen:{state:!0},reiter:{state:!0}},se.styles=[k,h`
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
      color: var(--sw-auf-warnung); font: 800 10.5px/18px var(--sw-schrift-familie); text-align: center; font-style: normal; }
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
    .pop.z { width: 400px; }
    .rt { display: flex; gap: 2px; padding: 3px; margin: 2px 2px 8px; border-radius: 11px; background: var(--sw-flaeche2); }
    .rt button { flex: 1; text-align: center; padding: 6px 4px; border-radius: 8px; font: 600 12px var(--sw-schrift-familie); color: var(--sw-leise); white-space: nowrap; }
    .rt button.on { background: var(--sw-flaeche1); color: var(--sw-text); box-shadow: 0 1px 2px rgba(0,0,0,.2); }
    .rt i { font-style: normal; margin-left: 4px; padding: 0 6px; border-radius: 9px; background: var(--sw-linie2); font: 700 10.5px/16px var(--sw-schrift-familie); }
    .rt button.w i { background: var(--sw-schlecht); color: #fff; }
    .zr { display: flex; gap: 10px; align-items: flex-start; padding: 9px 8px; border-radius: 10px; }
    .zr:hover { background: var(--sw-flaeche2); }
    .zr > i { width: 9px; height: 9px; border-radius: 50%; margin-top: 5px; flex: none; }
    .zr .tx { flex: 1; min-width: 0; text-align: left; }
    .zr .tx b { display: block; font: 700 10px/1.2 var(--sw-schrift-familie); letter-spacing: .08em; color: var(--sw-leise); text-transform: uppercase; }
    .zr .tx span { font: 500 13px/1.35 var(--sw-schrift-familie); }
    .zr .kn { flex: none; padding: 5px 10px; border-radius: 8px; background: var(--sw-akzent); color: var(--sw-auf-akzent); font: 700 12px var(--sw-schrift-familie); align-self: center; }
    .zr time { flex: none; font: 600 11px var(--sw-schrift-familie); color: var(--sw-leiser); }
    .zr.erl { opacity: .6; }
    .zr.erl .tx span { text-decoration: line-through; text-decoration-color: var(--sw-leiser); }
    .leer { padding: 14px 8px; color: var(--sw-leise); font: 500 13px var(--sw-schrift-familie); }
    .lnk { display: block; padding: 8px; color: var(--sw-akzent); font: 600 12.5px var(--sw-schrift-familie); }
    .wer { display: flex; align-items: center; gap: 10px; padding: 6px 6px 10px; border-bottom: 1px solid var(--sw-linie); margin-bottom: 6px; font: 700 14px var(--sw-schrift-familie); }
    .mz { display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 8px; border-radius: 10px; font: 600 13.5px var(--sw-schrift-familie); }
    .mz .s { width: 22px; height: 22px; display: grid; place-items: center; }
    .mz .s svg { width: 22px; height: 22px; }
    .chip { height: 32px; padding: 0 12px; border-radius: 999px; display: flex; align-items: center; gap: 6px; font: 600 12.5px var(--sw-schrift-familie);
      color: var(--sw-info); background: color-mix(in srgb, var(--sw-info) 14%, transparent); border: 1px solid color-mix(in srgb, var(--sw-info) 40%, transparent); white-space: nowrap; }
    .ru { margin: 6px 0 2px; padding: 8px 6px 4px; border-top: 1px solid var(--sw-linie); }
    .ru h5 { margin: 0 2px 6px; font: 700 10.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leise); }
    .ru .w { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 3px; border-radius: 11px; background: var(--sw-flaeche2); }
    .ru .w button { text-align: center; padding: 7px 4px; border-radius: 8px; font: 600 12px var(--sw-schrift-familie); color: var(--sw-leise); }
    .ru .w button.on { background: var(--sw-flaeche1); color: var(--sw-text); box-shadow: 0 1px 2px rgba(0,0,0,.2); }
    .ru p { margin: 6px 2px 0; font: 500 12px/1.4 var(--sw-schrift-familie); color: var(--sw-leise); }
    .info { margin-top: 6px; padding: 8px; border-top: 1px solid var(--sw-linie); display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; font: 500 12.5px var(--sw-schrift-familie); }
    .info span { color: var(--sw-leise); }
    .info b { text-align: right; font-weight: 600; }
  `];c("sw-kopf",se);var re=class extends p{constructor(){super();this.vorher=null;this._sicht=()=>{let t=window.visualViewport;!t||!this.offen||(this.style.setProperty("--vvh",`${Math.round(t.height)}px`),this.style.setProperty("--vvo",`${Math.round(t.offsetTop)}px`))};this._taste=t=>{if((t.ctrlKey||t.metaKey)&&!t.altKey&&t.key.toLowerCase()==="k"){let s=this.getRootNode().host;if(s&&s.offsetParent===null&&getComputedStyle(s).position!=="fixed")return;t.preventDefault(),this.offen?this.zu():this.auf()}};this.offen=!1,this.q="",this.wahl=0}get schmal(){return window.innerWidth<=640}sicht(t){let s=window.visualViewport;if(s){for(let r of["resize","scroll"])s.removeEventListener(r,this._sicht),t&&s.addEventListener(r,this._sicht);t?this._sicht():(this.style.removeProperty("--vvh"),this.style.removeProperty("--vvo"))}}connectedCallback(){super.connectedCallback(),document.addEventListener("keydown",this._taste)}disconnectedCallback(){super.disconnectedCallback(),document.removeEventListener("keydown",this._taste),this.sicht(!1)}auf(t=""){this.vorher=this.getRootNode().activeElement||document.activeElement,this.q=t,this.wahl=0,this.offen=!0,this.sicht(!0),this.updateComplete.then(()=>this.renderRoot.querySelector("input")?.focus())}zu(){this.offen=!1,this.sicht(!1);try{this.vorher?.focus?.()}catch{}}flach(t){return t.flatMap(s=>s.treffer)}geh(t){this.zu(),v(this,"sw-navigiere",{act:t.act,k:t.k||"",seite:!!t.seite})}taste(t,s){t.key==="Escape"?(t.preventDefault(),this.zu()):t.key==="ArrowDown"?(t.preventDefault(),this.wahl=Math.min(s.length-1,this.wahl+1),this.sichtbar()):t.key==="ArrowUp"?(t.preventDefault(),this.wahl=Math.max(0,this.wahl-1),this.sichtbar()):t.key==="Enter"&&s[this.wahl]&&(t.preventDefault(),this.geh(s[this.wahl]))}sichtbar(){this.updateComplete.then(()=>this.renderRoot.querySelector(".t.w")?.scrollIntoView({block:"nearest"}))}render(){if(!this.offen)return d;let t=[];try{t=(this.quelle?.(this.q.trim())||[]).filter(a=>a.treffer.length)}catch(a){console.error("[next2] Suche",a)}let s=this.flach(t),r=0;return n`<div class="hg" @click=${()=>this.zu()}></div>
      <div class="f" role="dialog" aria-modal="true" aria-label="Suche">
        <div class="k"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <input type="text" .value=${this.q} placeholder="Suchen oder Befehl … z. B. „Auto bis 7 Uhr laden“" aria-label="Suchen" autocomplete="off" enterkeyhint="search"
            role="combobox" aria-expanded="true" aria-controls="ergebnis" aria-activedescendant=${s.length?`t${this.wahl}`:""}
            @input=${a=>{this.q=a.target.value,this.wahl=0}} @keydown=${a=>this.taste(a,s)}>
          <button class="zu" @click=${()=>this.zu()} aria-label="Suche schließen">${this.schmal?"Schließen":"Esc"}</button></div>
        <div class="l" id="ergebnis" role="listbox">
          ${t.length?t.map(a=>n`<h5>${a.titel}</h5>${a.treffer.map(o=>{let l=r++;return n`<button class="t ${l===this.wahl?"w":""}" id=${"t"+l} role="option" aria-selected=${l===this.wahl}
              @click=${()=>this.geh(o)} @mousemove=${()=>{this.wahl!==l&&(this.wahl=l)}}>
              <span class="s" aria-hidden="true">${o.symbol?H(o.symbol):d}</span><span class="x"><b>${o.text}</b>${o.unter?n`<small>${o.unter}</small>`:d}</span><kbd>↵</kbd></button>`})}`):n`<div class="leer">Nichts gefunden für „${this.q}“.<br>Versuch es mit einem anderen Wort, zum Beispiel Preis, Batterie, Wetter oder Sommer.</div>`}
        </div>
        <div class="fuss"><span>↑ ↓ auswählen</span><span>↵ öffnen</span><span>Esc schließen</span></div>
      </div>`}};re.properties={offen:{type:Boolean,reflect:!0},q:{state:!0},wahl:{state:!0}},re.styles=[k,h`
    :host { display: none; }
    :host([offen]) { display: block; position: fixed; inset: 0; z-index: 50; font-family: var(--sw-schrift-familie); color: var(--sw-text); }
    .hg { position: absolute; inset: 0; background: rgba(0,0,0,.45); }
    .f { position: absolute; left: 50%; top: 10vh; transform: translateX(-50%); width: min(640px, calc(100vw - 32px)); max-height: 72vh; display: flex; flex-direction: column;
      background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: 18px; box-shadow: 0 24px 60px rgba(0,0,0,.45); overflow: hidden; }
    @media (max-width: 640px) { .f { inset: 0; left: 0; top: 0; transform: none; width: 100%; max-height: none; height: 100%; border-radius: 0; border: 0;
      /* iPhone: Die Seite reicht unter die Statusleiste – das Suchfeld beginnt darunter (N6.7c) */
      box-sizing: border-box; padding-top: max(env(safe-area-inset-top, 0px), var(--safe-area-inset-top, 0px)); }
      :host([offen]) { bottom: auto; height: var(--vvh, 100%); top: var(--vvo, 0px); } .k button.zu { padding: 9px 12px; font-size: 13px; border-radius: 10px; color: var(--sw-text); } }
    .k { display: flex; align-items: center; gap: 10px; padding: 0 14px; height: 56px; border-bottom: 1px solid var(--sw-linie); flex: none; }
    .k input { all: unset; flex: 1; font: 500 16px var(--sw-schrift-familie); color: var(--sw-text); }
    .k input::placeholder { color: var(--sw-leiser); }
    .k button { all: unset; cursor: pointer; font: 600 12px var(--sw-schrift-familie); color: var(--sw-leise); border: 1px solid var(--sw-linie2); border-radius: 7px; padding: 3px 8px; }
    .l { overflow-y: auto; padding: 6px 8px 10px; }
    h5 { margin: 10px 8px 4px; font: 700 10.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leise); text-transform: uppercase; }
    .t { all: unset; box-sizing: border-box; cursor: pointer; display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px 10px; border-radius: 10px; }
    .t.w { background: color-mix(in srgb, var(--sw-akzent) 14%, transparent); }
    .t .s { width: 28px; height: 28px; display: grid; place-items: center; flex: none; color: var(--sw-leise); }
    .t .s svg { width: 26px; height: 26px; }
    .t b { display: block; font: 600 14px/1.3 var(--sw-schrift-familie); }
    .t small { display: block; font: 500 12px/1.35 var(--sw-schrift-familie); color: var(--sw-leise); }
    .t .x { min-width: 0; }
    .t kbd { margin-left: auto; font: 600 11px var(--sw-schrift-familie); color: var(--sw-leiser); visibility: hidden; }
    .t.w kbd { visibility: visible; }
    .leer { padding: 22px 12px; text-align: center; color: var(--sw-leise); font: 500 13.5px/1.5 var(--sw-schrift-familie); }
    .fuss { flex: none; display: flex; gap: 14px; padding: 8px 14px; border-top: 1px solid var(--sw-linie); font: 500 11.5px var(--sw-schrift-familie); color: var(--sw-leiser); }
    @media (max-width: 640px) { .fuss { display: none; } }
  `];c("sw-suche",re);var ar=["einstellungen","labs","lounge","store","ort"],or=/^[a-z][a-z0-9_]{0,31}$/;function Ie(i){let e=String(i||"").split(/[?#]/)[0].split("/").filter(Boolean);return e.length?e[0]==="m"&&e[1]&&or.test(e[1])?{art:"modul",id:e[1]}:ar.includes(e[0])&&e.length===1?{art:e[0]}:null:null}function ys(i){return i.art==="modul"?`/m/${i.id}`:`/${i.art}`}function zs(i,e){return!!i&&!!e&&i.art===e.art&&(i.art!=="modul"||i.id===e.id)}var ct=class{constructor(){this.aktuell=null;this.wechsel=0}ausRoute(e){let t=Ie(e?.path);return!t||zs(t,this.aktuell)?null:(this.aktuell=t,t)}melde(e,t,s=!1){let r=(e||"").replace(/\/$/,"")+ys(t);if(this.aktuell=t,!(typeof location>"u"||location.pathname===r||!e)){s=s||!Ie(location.pathname.slice(e.length));try{s?history.replaceState(history.state,"",r):history.pushState(null,"",r),window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace:s}})),this.wechsel++}catch{}}}},Dt=new ct;function B(i){return String(i||"").toLowerCase().replace(/ä/g,"a").replace(/ö/g,"o").replace(/ü/g,"u").replace(/ß/g,"ss").replace(/ae/g,"a").replace(/oe/g,"o").replace(/ue/g,"u").replace(/\s+/g," ").trim()}var K=i=>String(i).padStart(2,"0");function Pt(i){let e=B(i),t=/\bhalb (\d{1,2})\b/.exec(e);if(t){let s=(+t[1]+23)%24;return`${K(s)}:30`}return t=/\bviertel nach (\d{1,2})\b/.exec(e),t&&+t[1]<24?`${K(+t[1])}:15`:(t=/\bviertel vor (\d{1,2})\b/.exec(e),t&&+t[1]<25?`${K((+t[1]+23)%24)}:45`:(t=/\b(\d{1,2})[:.](\d{2})\b/.exec(e),t&&+t[1]<24&&+t[2]<60?`${K(+t[1])}:${t[2]}`:(t=/\b(\d{1,2}) ?uhr(?: (\d{1,2}))?\b/.exec(e),t&&+t[1]<24&&(!t[2]||+t[2]<60)?`${K(+t[1])}:${K(+(t[2]||0))}`:(t=/\b(\d{1,2})h\b/.exec(e),t&&+t[1]<24?`${K(+t[1])}:00`:null))))}function Wt(i){let e=B(i),t=/\b(\d{1,3}) ?(?:%|prozent)/.exec(e)||/\bauf (\d{1,3})\b(?! ?uhr)(?!:)/.exec(e);if(!t)return null;let s=+t[1];return s>=10&&s<=100?s:null}function Ot(i){let e=B(i),t=/\b(\d+)\b/.exec(e);if(t)return+t[1];let s=["null","eins","zwei","drei","vier","funf","sechs","sieben","acht","neun","zehn","elf","zwolf"],r=e.split(" ").find(a=>s.includes(a)||a==="eine"||a==="einen"||a==="ein");return r?r.startsWith("ein")?1:s.indexOf(r):null}function Bt(i,...e){let t=B(i).split(" ");return e.every(s=>s.some(r=>{let a=B(r);return a.includes(" ")?B(i).includes(a):t.some(o=>o.startsWith(a))}))}var ie=class extends p{constructor(){super(),this.offen=!1,this.laeuft=!1}render(){let e=this.daten;return e?n`<sw-blatt ?offen=${this.offen} titel=${e.titel} @sw-schliessen=${()=>{this.offen=!1,v(this,"sw-schliessen")}}>
      ${e.symbol?n`<span slot="symbol" class="s">${H(e.symbol)}</span>`:d}
      ${e.laedt?n`<div class="laedt">Wird gerechnet …</div>`:n`<div class="z">${e.zeilen.map(([t,s])=>n`<span>${t}</span><b>${s}</b>`)}</div>`}
      ${e.fehler?n`<p class="h f">${e.fehler}</p>`:e.hinweis?n`<p class="h">${e.hinweis}</p>`:d}
      <div slot="fuss" class="fuss">
        <sw-knopf art="leise" @click=${()=>{this.offen=!1,v(this,"sw-schliessen")}}>Abbrechen</sw-knopf>
        <sw-knopf art="haupt" ?gesperrt=${!!(e.laedt||e.gesperrt||this.laeuft)} @click=${()=>{!e.laedt&&!e.gesperrt&&!this.laeuft&&v(this,"sw-ausfuehren")}}>${this.laeuft?"Läuft …":e.knopf}</sw-knopf>
      </div>
    </sw-blatt>`:d}};ie.properties={daten:{attribute:!1},offen:{type:Boolean,reflect:!0},laeuft:{type:Boolean}},ie.styles=h`
    .z { display: grid; grid-template-columns: auto 1fr; gap: 10px 16px; padding: 4px 2px 8px; font: 500 14px/1.35 var(--sw-schrift-familie); color: var(--sw-text); }
    .z span { color: var(--sw-leise); }
    .z b { text-align: right; font-weight: 650; }
    .h { margin: 6px 0 0; padding: 10px 12px; border-radius: 12px; background: var(--sw-flaeche2); font: 500 13px/1.45 var(--sw-schrift-familie); color: var(--sw-leise); }
    .f { color: var(--sw-schlecht); background: color-mix(in srgb, var(--sw-schlecht) 10%, transparent); }
    .laedt { padding: 18px 0; color: var(--sw-leise); font: 500 13px var(--sw-schrift-familie); }
    .fuss { display: flex; gap: 10px; justify-content: flex-end; width: 100%; }
    .s { display: inline-grid; place-items: center; width: 28px; height: 28px; }
    .s svg { width: 28px; height: 28px; }
  `;c("sw-befehl",ie);var ne=class extends p{constructor(){super(),this.name="",this.fehler=[],this.addEventListener("sw-fehler",e=>{let t=e;t.preventDefault(),t.stopPropagation(),Z(t.detail.modul,t.detail.fehler,t.detail.wo);let s=t.detail.fehler;this.fehler=[...this.fehler,{...t.detail,text:String(s?.message||s||"")}]})}neuLaden(){let e=this.fehler;this.fehler=[],e.forEach(t=>{try{t.neu()}catch(s){Z(t.modul,s,"neu laden")}})}render(){if(!this.fehler.length)return n`<slot></slot>`;let e=this.fehler[0].text;return n`<div hidden><slot></slot></div>
      <sw-bereich zustand="fehler" symbol="wrench" titel=${`${this.name||"Dieser Bereich"} hat gerade ein Problem`}
        text="Der Rest läuft weiter. Der Fehler steht im Fehlerprotokoll." aktion="Neu laden" @sw-aktion=${()=>this.neuLaden()}></sw-bereich>
      ${e?n`<small>${e.slice(0,160)}</small>`:d}`}};ne.properties={name:{type:String},fehler:{state:!0}},ne.styles=h`
    :host { display: block; }
    small { display: block; margin-top: 8px; font: var(--sw-schrift-klein); color: var(--sw-leise); text-align: center; overflow-wrap: anywhere; }
  `;c("sw-fehlergrenze",ne);var lr={stufe:"N7",befehle:{uhrzeit:Pt,prozent:Wt,zahl:Ot,enthaelt:Bt,norm:B},huelle:{router:Dt,seiteAusPfad:Ie},tokensCss:rt,tokenNamen:as,rueckmeldung:Tt,daten:D,SwModul:L,fehlerMelden:Z,messung:S,bildFertig:Nt,messSenden:We};globalThis.swNext2=lr;Ht();})();
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/lit-html.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/directive.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/directives/unsafe-html.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
