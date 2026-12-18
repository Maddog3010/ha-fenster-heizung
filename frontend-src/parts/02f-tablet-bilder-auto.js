/* Bilder für Modul 8 (Auto laden) im Tablet-Modus (neue Optik): Scheiben und Szenen der Lademodi.
   § wird beim Einsetzen durch eine laufende Nummer ersetzt. Alles Vektorgrafik, keine Bilddateien. */
const TM2EV = (() => {
  const sun = (x = 0, y = 0, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><circle r="8" fill="#fbbf24" stroke="#f59e0b" stroke-width=".8"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const a = k * Math.PI / 4; return `<path d="M${(Math.cos(a) * 11).toFixed(1)} ${(Math.sin(a) * 11).toFixed(1)} l${(Math.cos(a) * 5).toFixed(1)} ${(Math.sin(a) * 5).toFixed(1)}" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>`; }).join("")}</g>`;
  const pylon = (x = 0, y = 0, s = 1) => `<g transform="translate(${x},${y}) scale(${s})" stroke="#e2e8f0" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M0 -14 L-7 14 M0 -14 L7 14 M-4.5 0 H4.5 M-6 7 H6 M-6 -8 H6 M-10 -8 H10"/></g>`;
  const bolt = '<path d="M5 -17 L-9 3 H-1 L-4 17 L10 -3 H2Z" fill="#fde047" stroke="#b45309" stroke-width="1" stroke-linejoin="round"/>';
  const car = '<path d="M-17 6 V0 Q-17 -3 -14 -4 L-9 -5 L-5 -11 Q-4 -12 -2 -12 H7 Q9 -12 10 -11 L14 -5 L16 -4 Q18 -3 18 0 V6Z" fill="#93c5fd" stroke="rgba(0,0,0,.4)" stroke-width=".7"/><path d="M-6 -5 L-3 -10 H1 V-5Z M3 -5 V-10 H7 L10 -5Z" fill="#7dd3fc" stroke="rgba(0,0,0,.3)" stroke-width=".5"/><circle cx="-10" cy="6.5" r="4.2" fill="#111827"/><circle cx="11" cy="6.5" r="4.2" fill="#111827"/><circle cx="-10" cy="6.5" r="1.6" fill="#9ca3af"/><circle cx="11" cy="6.5" r="1.6" fill="#9ca3af"/><rect x="14" y="-1" width="4" height="2" rx="1" fill="#fde047"/>';
  const plug = '<path d="M-6 -17 V-8 M6 -17 V-8" stroke="#e5e7eb" stroke-width="3" stroke-linecap="round"/><rect x="-11" y="-9" width="22" height="14" rx="5" fill="#cbd5e1" stroke="rgba(0,0,0,.4)" stroke-width=".7"/><path d="M0 5 V10 Q0 17 8 17" fill="none" stroke="#64748b" stroke-width="3" stroke-linecap="round"/><path d="M-18 -16 L18 16" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>';
  const euro = '<circle r="14" fill="#fbbf24" stroke="#92400e" stroke-width="1"/><text x="0" y="6" font-size="17" font-weight="800" text-anchor="middle" fill="#78350f" font-family="Inter,sans-serif">€</text>';
  const ic = {
    car, off: plug, sun: sun(0, 0, 1.15), mix: sun(-6, -6, .8) + pylon(8, 5, .9), full: bolt, kwh: bolt,
    h1: '<circle r="14" fill="#fff" stroke="#fb923c" stroke-width="2"/><path d="M0 -8 V0 L6 4" stroke="#7c2d12" stroke-width="2.2" fill="none" stroke-linecap="round"/><text x="0" y="22" font-size="8" text-anchor="middle" fill="#fed7aa" font-weight="800" font-family="Inter,sans-serif">1 h</text>',
    goal: '<rect x="-14" y="-8" width="25" height="16" rx="3" fill="none" stroke="#fff" stroke-width="2"/><rect x="11" y="-3" width="3.4" height="6" rx="1" fill="#fff"/><rect x="-11.5" y="-5.5" width="15" height="11" rx="1.5" fill="#34d399"/><path d="M-6 -16 V-11" stroke="#fde047" stroke-width="2"/>',
    sonly: sun(0, -2, 1) + '<path d="M-9 12 l5 5 l12 -11" stroke="#4ade80" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    euro, save: euro,
    road: '<path d="M-6 16 L-2 -16 H2 L6 16Z" fill="#475569"/><path d="M0 -13 V-8 M0 -3 V2 M0 7 V12" stroke="#fde047" stroke-width="1.6"/><path d="M-12 16 L-5 -16 M12 16 L5 -16" stroke="#94a3b8" stroke-width="1.4"/>',
  };
  /* Farbe des Rings und Verlauf der Scheibe */
  const col = { car: "#60a5fa", off: "#94a3b8", sun: "#fbbf24", mix: "#2dd4bf", full: "#f97316", h1: "#fb923c", goal: "#34d399", sonly: "#fbbf24", euro: "#f87171", road: "#60a5fa", save: "#34d399", kwh: "#2dd4bf" };
  const bg = { car: ["#1e3a8a", "#0f172a"], off: ["#334155", "#0f172a"], sun: ["#0c4a6e", "#164e63"], mix: ["#134e4a", "#0f172a"], full: ["#7c2d12", "#431407"], h1: ["#7c2d12", "#431407"], goal: ["#064e3b", "#0f172a"], sonly: ["#0c4a6e", "#164e63"], euro: ["#78350f", "#431407"], road: ["#1e293b", "#0f172a"], save: ["#14532d", "#052e16"], kwh: ["#134e4a", "#0f172a"] };
  /* Szene hinter einer Modus-Kachel (Größe 300 × 124) */
  const sky = { off: ["#475569", "#94a3b8"], sun: ["#38bdf8", "#fde68a"], mix: ["#0e7490", "#a7f3d0"], full: ["#7c2d12", "#fbbf24"] };
  const scn = {
    off: `<g transform="translate(250,56) scale(1.9)">${plug}</g>`,
    sun: sun(238, 34, 2.2) + [0, 1, 2].map((n) => `<path d="M${150 + n * 38} 112 l5 -13 h28 l-5 13Z" fill="#1e3a8a" stroke="#93c5fd" stroke-width=".8"/>`).join(""),
    mix: sun(210, 30, 1.7) + pylon(268, 86, 2.1) + '<path d="M0 100 Q150 90 300 104" stroke="#e2e8f0" stroke-width="1" fill="none" opacity=".6"/>',
    full: `<g transform="translate(236,60) scale(2.9)">${bolt}</g><circle cx="236" cy="60" r="50" fill="#fde047" opacity=".18"/>`,
  };
  return { ic, col, bg, sky, scn };
})();
