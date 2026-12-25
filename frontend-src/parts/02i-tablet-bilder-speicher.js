/* Bilder für Modul 13 (Batteriespeicher) im Tablet-Modus: Scheiben und Szenen der Betriebsarten, ergänzt TM2EV aus 02f.
   § wird beim Einsetzen durch eine laufende Nummer ersetzt. Alles Vektorgrafik, keine Bilddateien. */
{
  const g = (x, y, s, h) => `<g transform="translate(${x},${y}) scale(${s})">${h}</g>`;
  const sonne = '<circle r="8" fill="#fbbf24" stroke="#f59e0b" stroke-width=".8"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<path d="M0 -11 V-16" transform="rotate(${k * 45})" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>`).join("");
  const mast = '<path d="M0 -14 L-7 14 M0 -14 L7 14 M-4.5 0 H4.5 M-6 7 H6 M-10 -8 H10" stroke="#e2e8f0" stroke-width="1.7" fill="none" stroke-linecap="round"/>';
  /* Speicherschrank, n von 4 Feldern voll */
  const akku = (n, c = "#34d399") => `<rect x="-9" y="-15" width="18" height="30" rx="3.5" fill="#e5edf5" stroke="rgba(0,0,0,.45)" stroke-width=".8"/>${[0, 1, 2, 3].map((k) => `<rect x="-6" y="${9 - k * 6}" width="12" height="4.4" rx="1.2" fill="${k < n ? c : "#94a3b8"}" opacity="${k < n ? 1 : .45}"/>`).join("")}`;
  const haus = '<path d="M-14 1 L0 -13 L14 1Z" fill="#c2410c" stroke="rgba(0,0,0,.4)" stroke-width=".7"/><path d="M-10 0 H10 V14 H-10Z" fill="#fef3c7" stroke="rgba(0,0,0,.4)" stroke-width=".7"/><rect x="-6.5" y="3" width="5" height="5" rx=".8" fill="#fbbf24"/><rect x="1.5" y="4" width="5" height="10" rx=".8" fill="#92400e"/>';
  const pfeil = (c) => `<path d="M-7 0 H5 M0 -5 L6 0 L0 5" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const pause = '<circle r="8" fill="#1e293b" stroke="#fbbf24" stroke-width="1.8"/><path d="M-2.6 -3.4 V3.4 M2.6 -3.4 V3.4" stroke="#fde68a" stroke-width="2.4" stroke-linecap="round"/>';
  const wiese = '<path d="M0 108 Q150 96 300 108 V124 H0Z" fill="#166534" opacity=".55"/>';
  Object.assign(TM2EV.ic, {
    btauto: g(-9, -8, .72, sonne) + g(8, 4, .78, akku(3)),
    btpv: g(-11, -6, .72, sonne) + g(9, 2, .86, akku(4)),
    bthaus: g(-11, 1, .7, akku(2)) + g(9, 1, .82, haus),
    bthalten: g(0, 0, 1, akku(3)) + g(8, 8, .8, pause),
    btnetz: g(-10, 0, .92, mast) + g(9, 1, .84, akku(3, "#60a5fa")),
    btplan: g(-10, -7, .66, sonne) + g(8, 3, .74, akku(3)) + g(-9, 10, .5, '<circle r="14" fill="#fbbf24" stroke="#92400e" stroke-width="1"/><text y="6.5" font-size="18" font-weight="800" text-anchor="middle" fill="#78350f" font-family="Inter,sans-serif">€</text>'),
    phsonne: g(0, 0, 1.15, sonne), phnetz: g(0, 0, 1.12, mast), phhalten: g(0, 0, 1, akku(3)) + g(8, 8, .8, pause), phentladen: g(0, 0, 1.12, haus), phruht: g(0, 0, 1.12, akku(1)), phauto: TM2EV.ic.car,
    bthome: g(0, 0, 1.12, haus), btakku: g(0, 0, 1.12, akku(3)), btmast: g(0, 0, 1.12, mast),
  });
  Object.assign(TM2EV.col, { btauto: "#2dd4bf", btplan: "#f97316", btpv: "#fbbf24", bthaus: "#34d399", bthalten: "#a78bfa", btnetz: "#60a5fa", phsonne: "#fbbf24", phnetz: "#60a5fa", phhalten: "#94a3b8", phentladen: "#34d399", phruht: "#94a3b8", phauto: "#94a3b8", bthome: "#34d399", btakku: "#34d399", btmast: "#60a5fa" });
  Object.assign(TM2EV.bg, { btauto: ["#065f46", "#0f172a"], btpv: ["#0c4a6e", "#164e63"], btplan: ["#7c2d12", "#431407"], bthaus: ["#065f46", "#0f172a"], bthalten: ["#4c1d95", "#1e1b4b"], btnetz: ["#1e3a8a", "#0f172a"], phsonne: ["#0c4a6e", "#164e63"], phnetz: ["#1e3a8a", "#0f172a"], phhalten: ["#334155", "#0f172a"], phentladen: ["#064e3b", "#0f172a"], phruht: ["#334155", "#0f172a"], phauto: ["#334155", "#0f172a"], bthome: ["#064e3b", "#0f172a"], btakku: ["#064e3b", "#0f172a"], btmast: ["#1e3a8a", "#0f172a"] });
  Object.assign(TM2EV.sky, { btauto: ["#0ea5e9", "#bbf7d0"], btplan: ["#9a3412", "#fde68a"], btpv: ["#38bdf8", "#fde68a"], bthaus: ["#065f46", "#86efac"], bthalten: ["#312e81", "#a78bfa"], btnetz: ["#1e3a8a", "#93c5fd"] });
  Object.assign(TM2EV.scn, {
    btauto: wiese + g(232, 30, 1.5, sonne) + g(196, 78, 1.8, akku(3)),
    btplan: wiese + g(240, 28, 1.3, sonne) + [[168, 26], [182, 14], [196, 32], [210, 48]].map(([x, b]) => `<rect x="${x - 34}" y="${104 - b}" width="10" height="${b}" rx="2" fill="#fed7aa" opacity=".9"/>`).join("") + g(206, 78, 1.7, akku(3)),
    btpv: wiese + g(246, 32, 1.8, sonne) + g(190, 76, 1.9, akku(4)),
    bthaus: wiese + g(150, 80, 1.6, akku(2)) + g(192, 74, 1.5, pfeil("#86efac")) + g(246, 62, 2.3, haus),
    bthalten: wiese + g(196, 66, 2.4, akku(3)),
    btnetz: wiese + g(254, 58, 3, mast) + g(182, 74, 2, akku(3, "#60a5fa")),
  });
}
