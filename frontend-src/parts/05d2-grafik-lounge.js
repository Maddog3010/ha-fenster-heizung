  /* ================= Sponsor-Lounge 2.0: Vektor-Grafiken (Gruppe 6) =================
     Symbole im Stil der HD-Bibliothek (64 × 64), dazu Medaillen für das Abzeichen, Plaketten mit Stufen-Rahmen,
     Rang-Embleme, Laufzeit-Ring und die Kopf-Szene der Lounge. Die Symbole kommen über _gx() („lounge“, „crown“ …). */
  _gxLg(H) {
    const { R, C, P, f, sf, S, Li, D, T, bolt, HERZ, KOLBEN, BIRNE, TROPF, Z } = H, X = {
      lounge: { n: "Lounge", f: (q, o) => Z(q, o, "p", R(12,8,40,34,13,f('p')), P('M4 32a6 6 0 0 1 12 0v6h32v-6a6 6 0 0 1 12 0v15a7 7 0 0 1-7 7H11a7 7 0 0 1-7-7Z'), Li('M14 59h1M49 59h1',5)) },
      heartGem: { n: "Sponsor", f: (q, o) => Z(q, o, "p", C(43,24,14,f('r')), P(HERZ), Li('M16 24a7 7 0 0 1 6-7',4,'#fff')) },
      crown: { n: "Sponsor Max", f: (q, o) => Z(q, o, "y", D(6,16,5,'#e2570d')+D(32,8,5.5,'#e2570d')+D(58,16,5,'#e2570d')+C(32,40,14,f('o')), P('M5 21a2 2 0 0 1 3-2l12 11L30 13a2.500 2.500 0 0 1 4 0l10 17 12-11a2 2 0 0 1 3 2l-6 30a5 5 0 0 1-5 4H16a5 5 0 0 1-5-4Z'), Li('M18 47h28',4)) },
      moon: { n: "Mond", f: (q, o) => Z(q, o, "v", C(44,20,11,f('y')), P('M29 7a25 25 0 1 0 28 33A21 21 0 0 1 29 7Z'), D(21,38,2.6)+D(31,47,2)) },
      trophy: { n: "Pokal", f: (q, o) => Z(q, o, "y", S('M17 12H7c0 12 4 16 12 17M47 12h10c0 12-4 16-12 17','o',5)+C(40,22,11,f('o')), P('M18 5h28a3 3 0 0 1 3 3v15a17 17 0 0 1-34 0V8a3 3 0 0 1 3-3Z'), Li('M32 41v9',5)+Li('M21 57h22',6)) },
      hourglass: { n: "Laufzeit", f: (q, o) => Z(q, o, "c", P('M18 56c0-10 6-15 14-18 8 3 14 8 14 18Z',f('o'))+P('M24 21h16l-8 10Z',f('o')), P('M14 7h36v6c0 9-6 14-12 19 6 5 12 10 12 19v6H14v-6c0-9 6-14 12-19-6-5-12-10-12-19Z'), Li('M12 6h40M12 58h40',5)) },
      key: { n: "Schlüssel", f: (q, o) => Z(q, o, "y", S('M30 32 54 56M46 48l6-6M53 55l5-5','o',7), C(22,23,17), D(20,21,5.500,'#fff')) },
      link: { n: "Konto verbinden", f: (q, o) => Z(q, o, "s", R(24,24,38,20,10,'fill="none" stroke="url(#@t)" stroke-width="7" transform="rotate(-35 43 34)"'), R(2,24,38,21,10.5,'transform="rotate(-35 21 34)"'), Li('M13 40l16-11',4.5)) },
      vote: { n: "Mitreden", f: (q, o) => Z(q, o, "v", R(18,3,28,34,5,f('g'))+Li('M25 15l5 5 9-10',4,'#fff'), R(4,25,56,34,10), Li('M18 34h28',4.5)) },
      roadmap: { n: "Was kommt", f: (q, o) => Z(q, o, "r", S('M12 56h30a9 9 0 0 0 0-18H22a8 8 0 0 1 0-16','s',8), P('M43 3a16 16 0 0 1 16 16c0 11-16 24-16 24S27 30 27 19A16 16 0 0 1 43 3Z'), D(43,19,5.5,'#fff')) },
      poster: { n: "Jahres-Poster", f: (q, o) => Z(q, o, "o", C(42,20,13,f('y')), R(8,3,48,58,9), P('M20 38V28l12-10 12 10v10Z',sf('currentColor'))+Li('M19 48h26M19 54h14',3)) },
      briefing: { n: "Morgen-Briefing", f: (q, o) => Z(q, o, "b", C(44,20,14,f('y')), R(12,3,34,58,10), `<path d="M20 30a9 9 0 0 1 18 0Z" fill="#fff"/>`+Li('M19 39h20M19 47h13')+Li('M26 9h6',3)) },
      coach: { n: "Energie-Coach", f: (q, o) => Z(q, o, "y", C(32,27,14,f('o'))+Li('M25 54h14M28 60h8',4.5,'#7b6a52'), P(BIRNE), T(32,34,'€',23)) },
      report: { n: "Monatsbericht", f: (q, o) => Z(q, o, "t", R(5,6,54,17,7,f('t')), R(5,11,54,48,10), Li('M19 5v10M45 5v10',4.4)+Li('M18 49V38',6,'#e08a1e')+Li('M29 49V30',6,'#2563eb')+Li('M40 49V35',6,'#16a34a')+Li('M50 49V27',6,'#db2777')) },
      chat: { n: "Support", f: (q, o) => Z(q, o, "b", P('M33 5h17a9 9 0 0 1 9 9v12a9 9 0 0 1-9 9h-3v8l-9-8h-5a9 9 0 0 1-9-9V14a9 9 0 0 1 9-9Z',f('t')), P('M14 20h22a9 9 0 0 1 9 9v12a9 9 0 0 1-9 9H25l-10 9v-9h-1a9 9 0 0 1-9-9V29a9 9 0 0 1 9-9Z'), D(16,35,3)+D(25,35,3)+D(34,35,3)) },
      beta: { n: "Beta-Kanal", f: (q, o) => Z(q, o, "v", C(30,46,17,f('v')), P(KOLBEN), Li('M22 7h20',4)+C(49,18,11,f('y'))+Li('M49 12v6l4 3',2.8,'#5b3300')) },
      gallery: { n: "Meine Bilder", f: (q, o) => Z(q, o, "b", R(19,4,41,38,8,f('p')), R(4,16,48,42,9), D(18,29,4.5,'#f59e0b')+P('M10 51 23 38l8 8 7-7 9 12Z',sf('currentColor'))) },
      sprout: { n: "Deine Wirkung", f: (q, o) => Z(q, o, "o", P('M32 34C16 35 9 25 9 13 25 11 33 20 32 34Z',f('g'))+P('M32 32C31 18 41 9 55 9 56 24 47 33 32 32Z',f('g'))+Li('M32 42V28',4,'#15803d'), P('M11 38h42l-5 17a5 5 0 0 1-5 4H21a5 5 0 0 1-5-4Z'), Li('M18 45h28')) },
      palette2: { n: "Aussehen", f: (q, o) => Z(q, o, "v", C(48,16,13,f('p')), R(3,11,58,42,11), T(32,38.5,'7:30',19)) },
    };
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
  _lgMedal(k, s = 64, opt = {}) {
    const [n, c, d, g] = this.constructor.LG_MED[k], id = "m" + Math.random().toString(36).slice(2, 8), lock = opt.lock;
    return `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-label="${n}"><defs><linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".4" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></linearGradient><radialGradient id="${id}f" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#1e293b"/><stop offset="1" stop-color="#0b1220"/></radialGradient></defs>
    <path d="M22 44l-6 17 7-3 4 6 5-16zM42 44l6 17-7-3-4 6-5-16z" fill="${c}" opacity=".85"/><path d="M22 44l-6 17 7-3 4 6 5-16z" fill="#000" opacity=".15"/>
    <circle cx="32" cy="32" r="22" fill="url(#${id}r)"/><circle cx="32" cy="32" r="17.5" fill="url(#${id}f)"/>${g(c)}<path d="M17 24a17 17 0 0 1 11-9" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${lock ? `<circle cx="50" cy="50" r="8" fill="#0f172a" stroke="#475569" stroke-width="1.5"/><rect x="46.5" y="49" width="7" height="6" rx="1.2" fill="#94a3b8"/><path d="M47.8 49v-2a2.2 2.2 0 0 1 4.4 0v2" stroke="#94a3b8" stroke-width="1.5" fill="none"/>` : ""}</svg>`;
  }
  _lgScene2(tier = "max", w = 760, h = 230) {
    const gold = tier === "max", ac = gold ? "#fbbf24" : "#f472b6", id = "sc" + Math.random().toString(36).slice(2, 6);
    const stars = Array.from({ length: 60 }, (_, i) => { const x = (i * 137.5) % w, y = (i * 61.3) % (h * .62), r = (i % 5 === 0) ? 1.6 : .9; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#e2e8f0" opacity="${(.3 + (i % 4) * .15).toFixed(2)}"/>`; }).join("");
    const cons = gold ? [[524, 100], [518, 54], [544, 76], [566, 40], [588, 76], [614, 54], [608, 100]] : [[566, 104], [536, 76], [532, 52], [548, 38], [566, 50], [584, 38], [600, 52], [596, 76]];
    const C2 = cons.map(([x, y]) => [x, y + 12]); cons.splice(0, cons.length, ...C2);
    const path = cons.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join("") + "Z";
    const cdots = cons.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${ac}"/><circle cx="${x}" cy="${y}" r="8" fill="${ac}" opacity=".18"/>`).join("");
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" preserveAspectRatio="xMidYMid slice" style="display:block"><defs>
     <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${gold ? "#1c1406" : "#1a0b1a"}"/><stop offset=".55" stop-color="#0b1220"/><stop offset="1" stop-color="#0f1d2b"/></linearGradient>
     <radialGradient id="${id}g" cx=".55" cy=".25" r=".55"><stop offset="0" stop-color="${ac}" stop-opacity=".28"/><stop offset="1" stop-color="${ac}" stop-opacity="0"/></radialGradient>
     <linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2e8f0"/><stop offset="1" stop-color="#94a3b8"/></linearGradient>
     <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset="1" stop-color="#172554"/></linearGradient>
     <radialGradient id="${id}w" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#fef3c7"/><stop offset="1" stop-color="#f59e0b"/></radialGradient></defs>
     <rect width="${w}" height="${h}" fill="url(#${id}s)"/><rect width="${w}" height="${h}" fill="url(#${id}g)"/>${stars}
     <path d="${path}" stroke="${ac}" stroke-width="1.6" fill="none" opacity=".75" stroke-dasharray="4 4"/>${cdots}
     <path d="M0 ${h - 34}C${w * .25} ${h - 52} ${w * .55} ${h - 30} ${w} ${h - 46}V${h}H0z" fill="#0d2a1f"/><path d="M0 ${h - 18}C${w * .3} ${h - 30} ${w * .6} ${h - 14} ${w} ${h - 24}V${h}H0z" fill="#0a2018"/>
     <g transform="translate(${w * .74 - 88} ${h - 165}) scale(1.25)">
       <rect x="18" y="58" width="104" height="66" rx="3" fill="url(#${id}h)"/>
       <path d="M8 62L70 14l62 48z" fill="#334155"/><path d="M8 62L70 14l62 48" stroke="#475569" stroke-width="3" fill="none" stroke-linejoin="round"/>
       <path d="M24 56L60 28l5 4-35 27z" fill="url(#${id}r)" stroke="#60a5fa" stroke-width=".8"/><path d="M33 61l34-26 5 4-31 23z" fill="url(#${id}r)" stroke="#60a5fa" stroke-width=".8"/><path d="M36 46l6 4M48 37l6 4" stroke="#60a5fa" stroke-width=".8"/>
       <rect x="30" y="72" width="22" height="18" rx="2" fill="url(#${id}w)"/><rect x="88" y="72" width="22" height="18" rx="2" fill="url(#${id}w)"/><rect x="60" y="88" width="20" height="36" rx="2" fill="#7c2d12"/><circle cx="75" cy="106" r="1.6" fill="#fde68a"/>
       <rect x="30" y="72" width="22" height="18" rx="2" fill="none" stroke="#78350f" stroke-width="1.5"/><path d="M41 72v18M30 81h22M99 72v18M88 81h22" stroke="#78350f" stroke-width="1.2"/>
       <ellipse cx="41" cy="128" rx="26" ry="4" fill="#fbbf24" opacity=".15"/><ellipse cx="99" cy="128" rx="26" ry="4" fill="#fbbf24" opacity=".15"/>
     </g>
     <g transform="translate(${w * .74 + 72} ${h - 92})"><rect x="8" y="28" width="5" height="24" fill="#3f2a1a"/><circle cx="10" cy="22" r="16" fill="#14532d"/><circle cx="4" cy="16" r="9" fill="#166534"/></g>
     <g opacity=".9"><circle cx="${w * .74 - 108}" cy="${h - 44}" r="2" fill="#fde68a"/><circle cx="${w * .74 - 92}" cy="${h - 50}" r="2" fill="#fde68a"/><circle cx="${w * .74 - 76}" cy="${h - 46}" r="2" fill="#fde68a"/></g>
    </svg>`;
  }
  _lgRing(p, s = 120, c = "#fbbf24", label = "", sub = "") {
    const r = 46, C = 2 * Math.PI * r, d = (C * Math.max(0, Math.min(1, p))).toFixed(1);
    return `<svg viewBox="0 0 120 120" width="${s}" height="${s}"><circle cx="60" cy="60" r="${r}" stroke="#ffffff" stroke-opacity=".08" stroke-width="10" fill="none"/><circle cx="60" cy="60" r="${r}" stroke="${c}" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="${d} ${C.toFixed(1)}" transform="rotate(-90 60 60)"/><circle cx="60" cy="60" r="${r}" stroke="${c}" stroke-opacity=".18" stroke-width="18" fill="none" stroke-dasharray="${d} ${C.toFixed(1)}" transform="rotate(-90 60 60)"/><text x="60" y="60" text-anchor="middle" font-size="26" font-weight="800" fill="#f8fafc" font-family="Inter,sans-serif">${label}</text><text x="60" y="78" text-anchor="middle" font-size="10.5" fill="#94a3b8" font-family="Inter,sans-serif">${sub}</text></svg>`;
  }
  static LG_TIER = {
  b: ["Bronze", "#f3c79b", "#b26b2d", "#5c3512", 10],
  s: ["Silber", "#f8fafc", "#94a3b8", "#334155", 25],
  g: ["Gold", "#fff3b0", "#f59e0b", "#78350f", 50],
  p: ["Platin", "#e0f2fe", "#67e8f9", "#155e75", 100],
  x: ["Max", "#fde68a", "#f472b6", "#4c0519", 50],
  };
  _lgPlaque(tier, iconSvg, s = 64, opt = {}) {
    const [n, hi, mid, lo] = this.constructor.LG_TIER[tier], id = "p" + Math.random().toString(36).slice(2, 8), lock = opt.lock, sec = opt.secret;
    const icon = sec ? `<text x="32" y="40" text-anchor="middle" font-size="22" font-weight="900" fill="#64748b" font-family="Inter,sans-serif">?</text>` : (iconSvg || "").replace(/^<svg[^>]*>/, '<svg x="16" y="13" width="32" height="32" viewBox="0 0 64 64">');
    const pips = { b: 1, s: 2, g: 3, p: 4, x: 3 }[tier];
    const dots = Array.from({ length: pips }, (_, i) => `<circle cx="${32 - (pips - 1) * 3.5 + i * 7}" cy="52.5" r="2" fill="${tier === "x" ? "#fde68a" : hi}"/>`).join("");
    const hex = "M32 3.5l24.5 14.2v28.6L32 60.5 7.5 46.3V17.7z", inner = "M32 8.5l20.2 11.7v23.6L32 55.5 11.8 43.8V20.2z";
    return `<svg viewBox="0 0 64 64" width="${s}" height="${s}" style="${lock ? "filter:grayscale(1);opacity:.38" : ""}"><defs>
     <linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
     <radialGradient id="${id}f" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#253045"/><stop offset="1" stop-color="#0b1220"/></radialGradient></defs>
     ${tier === "p" || tier === "x" ? `<path d="M14 6l4 7M50 6l-4 7M32 0v5" stroke="${hi}" stroke-width="2" stroke-linecap="round" opacity=".8"/>` : ""}
     <path d="${hex}" fill="url(#${id}r)"/><path d="${inner}" fill="url(#${id}f)"/>${icon}${dots}
     <path d="M11 19.5L32 7.3" stroke="#fff" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"/>
     ${tier === "x" ? `<path d="M24 4l3 3 5-5 5 5 3-3-1 6H25z" fill="#fbbf24" stroke="#78350f" stroke-width=".8"/>` : ""}
     ${lock ? `<circle cx="51" cy="51" r="7.5" fill="#0f172a" stroke="#475569" stroke-width="1.4"/><rect x="47.6" y="50" width="6.8" height="5.6" rx="1.1" fill="#94a3b8"/><path d="M48.9 50v-1.8a2.1 2.1 0 0 1 4.2 0V50" stroke="#94a3b8" stroke-width="1.4" fill="none"/>` : ""}</svg>`;
  }
  static LG_RANKS = [["Funke", 0, "#fb923c"], ["Glut", 250, "#f97316"], ["Flamme", 750, "#f43f5e"], ["Sonne", 1500, "#fbbf24"], ["Polarstern", 3000, "#67e8f9"], ["Supernova", 5000, "#e879f9"]];
  _lgRank(i, s = 64) {
    const [n, , c] = this.constructor.LG_RANKS[i], id = "r" + Math.random().toString(36).slice(2, 7), rays = 6 + i * 2;
    const R = Array.from({ length: rays }, (_, k) => { const a = k / rays * Math.PI * 2; return `<path d="M${(32 + Math.cos(a) * 19).toFixed(1)} ${(32 + Math.sin(a) * 19).toFixed(1)}L${(32 + Math.cos(a) * (25 + (k % 2) * 4)).toFixed(1)} ${(32 + Math.sin(a) * (25 + (k % 2) * 4)).toFixed(1)}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`; }).join("");
    return `<svg viewBox="0 0 64 64" width="${s}" height="${s}"><defs><radialGradient id="${id}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${c}"/><stop offset="1" stop-color="#1e1b4b"/></radialGradient></defs>${R}<circle cx="32" cy="32" r="15" fill="url(#${id})"/><text x="32" y="37" text-anchor="middle" font-size="13" font-weight="900" fill="#0f172a" font-family="Inter,sans-serif">${i + 1}</text></svg>`;
  }
