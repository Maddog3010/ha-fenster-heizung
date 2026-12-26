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
    const FA={t:['#3ee0c8','#0f766e','#0a4f49'],o:['#ffb45c','#e2570d','#8a3208'],y:['#ffdf5e','#f59e0b','#8a5200'],b:['#6cc0ff','#2563eb','#17408f'],v:['#bda4ff','#6d28d9','#451a8c'],r:['#ff9a8f','#dc2626','#8c1616'],g:['#7ff0ac','#15803d','#0c5128'],p:['#ffb1da','#db2777','#8a1549'],s:['#b9c5d6','#566479','#2f3b4d'],c:['#86efff','#0891b2','#0a5870']};
    const R=(x,y,w,h,r=5,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${a}/>`,C=(x,y,r,a='')=>`<circle cx="${x}" cy="${y}" r="${r}" ${a}/>`,P=(d,a='')=>`<path d="${d}" ${a}/>`;
    const f=(k)=>`fill="url(#@${k})"`,sf=(k)=>`fill="${k}"`;
    const S=(d,k,w=6)=>`<path d="${d}" fill="none" stroke="url(#@${k})" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const Li=(d,w=3.4,k='currentColor')=>`<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const D=(x,y,r,k='currentColor')=>C(x,y,r,sf(k)),T=(x,y,t,g=16,a='')=>`<text x="${x}" y="${y}" font-size="${g}" font-weight="800" font-family="Roboto,sans-serif" text-anchor="middle" fill="currentColor" ${a}>${t}</text>`;
    const BO='M35 20 22 36h9l-3 12 14-17h-9Z',bolt=(dx=0,dy=0,s=1,k='currentColor')=>`<path d="${BO}" fill="${k}" stroke="${k}" stroke-width="1.5" stroke-linejoin="round" transform="translate(${32+dx} ${34+dy}) scale(${s}) translate(-32 -34)"/>`;
    const flocke=(x,y,r)=>[0,60,120].map(a=>`<path d="M${x} ${y-r}V${y+r}M${x-r*.3} ${y-r*.85}l${r*.3} ${r*.3} ${r*.3} ${-r*.3}M${x-r*.3} ${y+r*.85}l${r*.3} ${-r*.3} ${r*.3} ${r*.3}" transform="rotate(${a} ${x} ${y})" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
    const blatt=(x,y,r)=>[0,120,240].map(a=>`<path d="M${x} ${y}c${-r*.75} ${-r*.35} ${-r*.5} ${-r} ${r*.1} ${-r} ${r*.55} 0 ${r*.5} ${r*.6} ${-r*.1} ${r}Z" fill="currentColor" transform="rotate(${a} ${x} ${y})"/>`).join('')+D(x,y,r*.2,'#fff');
    const WO='M18 55a12.500 12.500 0 0 1-1-25A16.500 16.500 0 0 1 48 27a14 14 0 0 1 0 28Z',HERZ='M32 57C12 43 6 33 6 22A13 13 0 0 1 32 17 13 13 0 0 1 58 22C58 33 52 43 32 57Z';
    const KOLBEN='M25 6h14v15l14 26a7.500 7.500 0 0 1-6.500 11h-29A7.500 7.500 0 0 1 11 47l14-26Z',BIRNE='M32 4a21 21 0 0 1 12 38v7H20v-7A21 21 0 0 1 32 4Z',TROPF='M32 4C42 18 52 28 52 39a20 20 0 0 1-40 0C12 28 22 18 32 4Z';
    /* Ein Symbol: hinten die farbige Form (h), davor die Scheibe Milchglas (g), oben das Zeichen (z). Zustände: on: false/0 = grau,
       lvl = Füllstand (Akku; z: true zeigt die Zahl), t = Text im Display, alarm/off (Rauchmelder), k = ok/bad/off (Schild). Ohne Durchsicht (dicht) entfällt das Weichzeichnen. */
    const Z = (q, o, c, h, g, z) => {
      if (o.k === "bad" || o.alarm) { c = "r"; h = h.replace(/@[a-z]\)/g, "@r)"); if (o.k) z = Li("M32 18v17", 6) + D(32, 45, 3.6); }
      if (o.t != null) z = z.replace(/>[^<]*<\/text>/, ">" + o.t + "</text>");
      if (o.on === false || o.on === 0 || o.off || o.k === "off") { c = "s"; h = h.replace(/@[a-z]\)/g, "@s)").replace(/#[0-9a-f]{6}/g, "#8593a6"); z = z.replace(/@[a-z]\)/g, "@s)").replace(/#(dc2626|f59e0b|ea580c|ffb020|f97316|e08a1e)/g, "#566479"); }
      const fa = FA[c], u = q(""), y = (x) => x.replace(/@/g, u), alle = h + z;
      const def = Object.keys(FA).filter((k) => alle.includes("@" + k + ")")).map((k) => `<linearGradient id="${u}${k}" x1=".2" y1="0" x2=".8" y2="1"><stop stop-color="${FA[k][0]}"/><stop offset="1" stop-color="${FA[k][1]}"/></linearGradient>`).join("");
      const weich = K.GLAS_DICHT || o.px < 24 ? "" : `<g clip-path="url(#${u}C)"><g filter="url(#${u}F)" opacity=".9">${y(h)}</g></g>`;
      return `<g color="${fa[2]}"><defs>${def}<linearGradient id="${u}G" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="${fa[1]}" stop-opacity=".22"/></linearGradient><linearGradient id="${u}K" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="${fa[1]}" stop-opacity=".7"/></linearGradient><linearGradient id="${u}B" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${fa[0]}" stop-opacity=".5"/><stop offset="1" stop-color="${fa[0]}" stop-opacity=".95"/></linearGradient>${weich ? `<filter id="${u}F" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4.5"/></filter><clipPath id="${u}C">${g}</clipPath>` : ""}</defs><g stroke-linejoin="round">${y(h)}</g><g fill="#fff" fill-opacity=".82">${g}</g><g fill="url(#${u}B)">${g}</g>${weich}<g fill="url(#${u}G)" stroke="url(#${u}K)" stroke-width="1.8">${g}</g><g>${y(z)}</g></g>`; };
    const L = {
      thermostat: { n: "Thermostat", g: 1, f: (q, o) => Z(q, o, "s", C(32,32,28,f('o')), C(32,32,21), T(33.5,38,'21°',17)) },
      radiator: { n: "Heizkörper", g: 1, f: (q, o) => Z(q, o, "o", [8,21,34,47].map(x=>R(x,8,10,48,5,f('o'))).join(''), R(3,19,58,26,9), Li('M13 26v12M26 26v12M39 26v12M52 26v12',4)) },
      window: { n: "Fenster zu", g: 1, f: (q, o) => Z(q, o, "b", C(44,20,14,f('y')), R(8,8,48,48,9), Li('M32 12v40M12 32h40')) },
      windowOpen: { n: "Fenster offen", g: 1, f: (q, o) => Z(q, o, "c", R(5,8,36,48,7,f('b'))+Li('M12 22q4-4 8 0t8 0M12 33q4-4 8 0t8 0M12 44q4-4 8 0t8 0',3,'#fff'), P('M31 15 55 6a3 3 0 0 1 4 3v46a3 3 0 0 1-4 3L31 49Z'), D(37,33,2.6)) },
      flame: { n: "Heizen", g: 1, f: (q, o) => Z(q, o, "y", P('M35 3c3 12 19 18 19 36a22 22 0 0 1-44 0c0-11 7-15 9-24 4 4 6 7 7 10 5-7 8-13 9-22Z',f('o')), P('M33 26c2 7 12 11 12 21a13 13 0 0 1-26 0c0-9 9-12 14-21Z'), '') },
      frost: { n: "Frostschutz", g: 1, f: (q, o) => Z(q, o, "c", C(42,22,15,f('b')), C(32,32,26), flocke(32,32,17)) },
      eco: { n: "Absenkung", g: 1, f: (q, o) => Z(q, o, "g", C(42,40,14,f('t')), P('M9 55C1 24 25 6 57 7 60 41 37 62 9 55Z'), Li('M7 59C18 42 28 32 42 22M24 39V27M31 32h11')) },
      schedule: { n: "Heizplan", g: 1, f: (q, o) => Z(q, o, "t", C(42,23,18,f('t')), C(29,35,24), Li('M29 21v14l9 6',4.4)) },
      person: { n: "Anwesend", g: 1, f: (q, o) => Z(q, o, "t", C(32,19,14,f('o')), P('M7 54a25 23 0 0 1 50 0 5 5 0 0 1-5 5H12a5 5 0 0 1-5-5Z'), '') },
      vacation: { n: "Urlaub", g: 1, f: (q, o) => Z(q, o, "o", Li('M23 16V10a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v6',5,'#8a3208')+C(46,42,13,f('y')), R(6,14,52,43,10), Li('M19 15v41M45 15v41',3.6)) },
      humidity: { n: "Luftfeuchte", g: 1, f: (q, o) => Z(q, o, "b", C(40,41,14,f('c')), P(TROPF), T(32,47,'%',19)) },
      dehumid: { n: "Luftentfeuchter", g: 1, f: (q, o) => Z(q, o, "b", P('M49 26c5 8 10 13 10 20a10 10 0 0 1-20 0c0-7 5-12 10-20Z',f('c')), R(6,5,38,54,9), Li('M14 15h22M14 23h22')+`<circle cx="25" cy="42" r="6.500" fill="none" stroke="currentColor" stroke-width="3.200"/>`) },
      thermo: { n: "Messraum", g: 1, f: (q, o) => Z(q, o, "r", C(32,46,11,f('r'))+R(28,18,8,28,4,f('r')), P('M22 13a10 10 0 0 1 20 0v20a16 16 0 1 1-20 0Z'), D(32,46,7,'#dc2626')+Li('M32 46V22',5,'#dc2626')) },
      presence: { n: "Präsenzmelder", g: 1, f: (q, o) => Z(q, o, "t", S('M20 40a17 17 0 0 0 24 0','t',6)+S('M11 49a30 30 0 0 0 42 0','t',6), P('M12 6h40a4 4 0 0 1 4 4v3a24 20 0 0 1-48 0v-3a4 4 0 0 1 4-4Z'), D(32,20,5)) },
      heater: { n: "Elektroheizer", g: 1, f: (q, o) => Z(q, o, "r", C(45,18,14,f('o')), R(5,14,52,40,10), Li('M18 44q-4-5 0-10t0-10M31 44q-4-5 0-10t0-10M44 44q-4-5 0-10t0-10',4)+Li('M14 59h4M44 59h4',4)) },
      sun: { n: "Sonne", g: 2, f: (q, o) => Z(q, o, "y", [0,45,90,135,180,225,270,315].map(a=>R(29,2,6,10,3,'fill="#f0791a" transform="rotate('+a+' 32 32)"')).join('')+C(38,38,13,f('o')), C(32,32,17), '') },
      pvRoof: { n: "Solar Dach", g: 2, f: (q, o) => Z(q, o, "b", C(46,16,13,f('y')), P('M18 17h38a4 4 0 0 1 4 5l-8 28a5 5 0 0 1-5 4H8a4 4 0 0 1-4-5l9-28a5 5 0 0 1 5-4Z'), Li('M29 18 21 53M44 18l-8 35M10 35h46',3)) },
      balcony: { n: "Balkon", g: 2, f: (q, o) => Z(q, o, "b", C(49,12,10,f('y'))+Li('M5 42h54M9 42v16M20 42v16M32 42v16M44 42v16M55 42v16M5 59h54',4,'#7b8ba3'), P('M15 7h34a4 4 0 0 1 4 3l4 22a4 4 0 0 1-4 5H11a4 4 0 0 1-4-5l4-22a4 4 0 0 1 4-3Z'), Li('M27 8l-2 28M39 8l2 28M10 22h45',3)) },
      battery: { n: "Akku", g: 2, f: (q, o) => { const v = o.lvl == null ? null : Math.max(0, Math.min(100, Math.round(o.lvl))), k = v == null ? "v" : v < 25 ? "r" : v < 60 ? "o" : "g", hh = v == null ? 25 : 44 * v / 100;
        return Z(q, o, k, R(24, 3, 16, 10, 4, f(k)) + R(v == null ? 17 : 14, 57 - hh, v == null ? 30 : 36, hh, 8, f(k)), R(13, 9, 38, 50, 10), v != null && o.z ? T(32, 41, v, 18) : bolt(0, 0, 1.05, v == null ? "#fff" : "currentColor")); } },
      grid: { n: "Stromnetz", g: 2, f: (q, o) => Z(q, o, "s", C(45,38,14,f('y')), P('M26 5h12l3 11 8 38a4 4 0 0 1-8 2L32 40 23 56a4 4 0 0 1-8-2l8-38Z'), Li('M10 17h44M14 29h36M25 17l13 12M39 17 26 29',3.4)) },
      house: { n: "Haus", g: 2, f: (q, o) => Z(q, { ...o, on: 1 }, "t", P('M29 8.500a5 5 0 0 1 6 0L60 29a3 3 0 0 1-2 5H6a3 3 0 0 1-2-5Z',f('t')), R(12,25,40,32,8), P('M26 57V44a6 6 0 0 1 12 0v13Z',f('o'))) },
      houseGarage: { n: "Haus mit Garage", g: 2, f: (q, o) => Z(q, { ...o, on: 1 }, "t", P('M23 10 45 29H1Z',f('t')+' stroke-linejoin="round"')+R(36,28,26,28,6,f('o')), R(6,26,34,31,7), R(18,41,10,16,4,f('o'))+Li('M46 40h10M46 47h10',3,'#fff')) },
      flat: { n: "Wohnung", g: 2, f: (q, o) => Z(q, { ...o, on: 1 }, "t", R(26,5,32,53,8,f('t')), R(7,18,34,40,8), [0,1,2].map(i=>R(14,25+i*10,7,6,2,sf('currentColor'))+R(27,25+i*10,7,6,2,sf(i===1?'#ffb020':'currentColor'))).join('')) },
      bungalow: { n: "Bungalow", g: 2, f: (q, o) => Z(q, { ...o, on: 1 }, "t", P('M29 15a6 6 0 0 1 6 0L61 33a2 2 0 0 1-1 4H4a2 2 0 0 1-1-4Z',f('t')), R(8,31,48,25,7), R(28,41,10,15,3,f('o'))+R(15,39,8,8,2,sf('currentColor'))+R(43,39,8,8,2,sf('currentColor'))) },
      meter: { n: "Zähler", g: 2, f: (q, o) => Z(q, o, "s", C(43,42,15,f('o')), R(8,5,48,54,10), R(15,13,34,14,4,sf('currentColor'))+Li('M21 20h4M30 20h4M39 20h4',3.4,'#fff')+Li('M18 38h12M18 47h8')) },
      euro: { n: "Kosten", g: 2, f: (q, o) => Z(q, o, "y", C(41,23,19,f('o')), C(26,37,22), T(26,46,'€',26)) },
      car: { n: "Auto", g: 2, f: (q, o) => Z(q, o, "t", P('M14 32 20 15a8 8 0 0 1 8-5h9a8 8 0 0 1 7 4l10 18Z',f('t')), R(4,25,56,23,10), D(17,48,7.5)+D(47,48,7.5)+D(17,48,3,'#fff')+D(47,48,3,'#fff')+D(53,34,2.8,'#ffb020')) },
      wallbox: { n: "Wallbox", g: 2, f: (q, o) => Z(q, o, "t", S('M40 30c18 0 6 26 18 26','t',6)+C(38,42,10,f('t')), R(7,5,36,50,11), bolt(-7,-4,1.05)) },
      heatpump: { n: "Wärmepumpe", g: 2, f: (q, o) => Z(q, o, "b", C(25,32,19,f('t')), R(5,12,54,40,10), blatt(25,32,13)+Li('M45 23h7M45 32h7M45 41h7',3.2)+Li('M14 57h6M44 57h6',4)) },
      energyMix: { n: "Energie-Übersicht", g: 2, f: (q, o) => Z(q, o, "s", Li('M32 9A23 23 0 0 1 53.500 40',10,'#f59e0b')+Li('M46 50.500A23 23 0 0 1 14 46',10,'#7c3aed')+Li('M9.500 37A23 23 0 0 1 22 11.300',10,'#12a594'), C(32,32,18), bolt(0,-2,.95,'#ea580c')) },
      labs: { n: "Labs", g: 5, f: (q, o) => Z(q, o, "g", C(32,45,17,f('g')), P(KOLBEN), Li('M22 7h20',4)+D(27,45,3,'#fff')+D(37,49,2.4,'#fff')+D(34,38,2,'#fff')) },
      addon: { n: "Bausteine", g: 5, f: (q, o) => Z(q, o, "b", R(29,4,30,30,9,f('v')), P('M13 22h7a7 7 0 1 1 13 0h7a4 4 0 0 1 4 4v7a7 7 0 1 1 0 13v8a4 4 0 0 1-4 4H13a7 7 0 0 1-7-7V29a7 7 0 0 1 7-7Z'), '') },
      store: { n: "Store", g: 5, f: (q, o) => Z(q, o, "o", P('M10 6h44l6 16a7 7 0 0 1-7 7H11a7 7 0 0 1-7-7Z',f('t')), R(9,22,46,36,8), R(35,36,12,22,3,f('o'))+R(16,34,13,11,3,sf('currentColor'))) },
      bell: { n: "Meldungen", g: 5, f: (q, o) => Z(q, o, "y", C(32,52,8,f('o'))+C(44,20,13,f('o')), P('M32 6a18 18 0 0 1 18 18v11l6 9a3.500 3.500 0 0 1-3 6H11a3.500 3.500 0 0 1-3-6l6-9V24A18 18 0 0 1 32 6Z'), '') },
      flow: { n: "Hausfluss", g: 2, f: (q, o) => Z(q, o, "t", S('M4 14C14 14 14 28 24 32','y')+S('M60 14C50 14 50 28 40 32','b')+S('M4 52C14 52 14 40 24 38','v')+S('M60 52C50 52 50 40 40 38','g'), P('M29.500 13a4 4 0 0 1 5 0L51 27v20a6 6 0 0 1-6 6H19a6 6 0 0 1-6-6V27Z'), bolt(0,2,.85)) },
      music: { n: "Musik", g: 4, f: (q, o) => Z(q, o, "v", C(17,49,10,f('p'))+C(47,43,10,f('p')), P('M20 16a4 4 0 0 1 3-4l30-7a3 3 0 0 1 4 3v35h-8V22L28 27v22h-8Z'), '') },
      bolt: { n: "Strom", g: 2, f: (q, o) => Z(q, o, "y", C(38,36,17,f('o')), P('M36 4a2 2 0 0 1 4 2l-5 18h15a3 3 0 0 1 2 5L25 60a2 2 0 0 1-3-2l5-19H13a3 3 0 0 1-2-5Z'), '') },
      lamp: { n: "Licht", g: 2, f: (q, o) => Z(q, o, "y", C(32,27,14,f('y'))+Li('M25 54h14M28 60h8',4.5,'#7b6a52'), P(BIRNE), Li('M26 28l6 6 6-6M32 34v13',3.4)) },
      water: { n: "Wasser", g: 2, f: (q, o) => Z(q, o, "s", P('M49 42c4 6 8 9 8 14a8 8 0 0 1-16 0c0-5 4-8 8-14Z',f('b'))+R(18,3,24,8,4,f('r')), P('M8 17h17v-7h10v7h5a16 16 0 0 1 16 16v5H42v-4a2 2 0 0 0-2-2H8a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4Z'), '') },
      boiler: { n: "Warmwasser", g: 2, f: (q, o) => Z(q, o, "b", R(15,29,34,28,12,f('o')), R(15,4,34,53,15), Li('M22 28q5-4 10 0t10 0')+D(32,42,5,'#fff')+Li('M23 60h1M40 60h1',4)) },
      forecast: { n: "Prognose", g: 2, f: (q, o) => Z(q, o, "o", C(32,20,14,f('y')), P('M3 53C16 53 17 23 32 23S48 53 61 53a3 3 0 0 1 0 6H3a3 3 0 0 1 0-6Z'), Li('M32 32v18M22 43v7M42 43v7')) },
      price: { n: "Strompreis", g: 2, f: (q, o) => Z(q, o, "b", C(44,42,13,f('o')), P('M7 13a6 6 0 0 1 6-6h17a6 6 0 0 1 4 2l22 22a6 6 0 0 1 0 8L39 56a6 6 0 0 1-8 0L9 34a6 6 0 0 1-2-4Z'), D(19,19,4,'#fff')+T(35,42,'€',22)) },
      washer: { n: "Waschmaschine", g: 3, f: (q, o) => Z(q, o, "b", C(32,38,17,f('b')), R(9,5,46,54,10), `<circle cx="32" cy="38" r="13" fill="none" stroke="currentColor" stroke-width="3.400"/>`+Li('M24 39q4-4 8 0t8 0',3,'#fff')+D(17,14,2.6)+Li('M38 14h9')) },
      dryer: { n: "Trockner", g: 3, f: (q, o) => Z(q, o, "o", C(32,38,17,f('o')), R(9,5,46,54,10), `<circle cx="32" cy="38" r="13" fill="none" stroke="currentColor" stroke-width="3.400"/>`+Li('M27 44q-3-3 0-6t0-6M36 44q-3-3 0-6t0-6',2.8,'#fff')+D(17,14,2.6)+Li('M38 14h9')) },
      dishwasher: { n: "Spülmaschine", g: 3, f: (q, o) => Z(q, o, "c", C(32,42,16,f('c')), R(9,5,46,54,10), Li('M10 21h44',3)+Li('M18 13h8',3.4)+D(46,13,2.6)+Li('M22 32v14M32 32v14M42 32v14')+Li('M17 50h30')) },
      fridge: { n: "Kühlschrank", g: 3, f: (q, o) => Z(q, o, "c", C(42,42,14,f('b')), R(12,3,40,58,10), Li('M13 25h38',3)+Li('M20 12v7M20 32v11',4)) },
      oven: { n: "Herd / Küche", g: 3, f: (q, o) => Z(q, o, "s", R(15,28,34,24,6,f('o')), R(7,5,50,54,10), `<rect x="15" y="27" width="34" height="23" rx="5" fill="none" stroke="currentColor" stroke-width="3.400"/>`+D(17,15,2.8)+D(26,15,2.8)+Li('M38 15h9')+Li('M23 43h18',3.4,'#fff')) },
      pool: { n: "Pool / Pumpe", g: 3, f: (q, o) => Z(q, o, "c", C(20,17,11,f('y'))+Li('M34 38V14a6 6 0 0 1 11 0M50 38V14',4.5,'#7b8ba3')+R(8,40,48,18,8,f('b')), P('M3 36q7-7 14.500 0t14.500 0 14.500 0T61 36v14a9 9 0 0 1-9 9H12a9 9 0 0 1-9-9Z'), Li('M13 47q5-4 10 0t10 0 10 0 8 0')) },
      pc: { n: "PC / Server", g: 3, f: (q, o) => Z(q, o, "b", R(40,8,20,46,6,f('v')), R(4,11,44,32,8), Li('M26 44v9M17 55h18',4)+Li('M12 32l8-8 6 5 9-9')) },
      tvset: { n: "Fernseher", g: 3, f: (q, o) => Z(q, o, "v", C(45,20,14,f('p'))+C(18,34,13,f('b')), R(3,7,58,40,9), Li('M22 57h20M32 48v8',4)+P('M27 19v16l13-8Z',sf('#fff'))) },
      workshop: { n: "Werkstatt", g: 3, f: (q, o) => Z(q, o, "o", Li('M20 6 36 22',6,'#8a5a2b')+R(8,3,20,11,4,f('s')+' transform="rotate(-45 18 8)"')+C(46,28,8,f('r')), P('M8 34h48a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4h-2v10a3 3 0 0 1-8 0V46H18v10a3 3 0 0 1-8 0V46H8a4 4 0 0 1-4-4v-4a4 4 0 0 1 4-4Z'), '') },
      plug: { n: "Steckdose", g: 3, f: (q, o) => Z(q, o, "s", C(44,20,15,f('t')), R(6,6,52,52,15), `<circle cx="32" cy="32" r="16" fill="none" stroke="currentColor" stroke-width="3.400"/>`+D(26,32,3.2)+D(38,32,3.2)) },
      kitchenBot: { n: "Küchenmaschine", g: 3, f: (q, o) => Z(q, o, "s", P('M17 6h28l-3 28H20Z',f('t'))+S('M45 12c12 0 12 16-1 16','t',5), P('M18 32h28a4 4 0 0 1 4 3l5 19a4 4 0 0 1-4 5H13a4 4 0 0 1-4-5l5-19a4 4 0 0 1 4-3Z'), D(32,46,6)+D(32,46,2.4,'#fff')) },
      cookStation: { n: "Kochstation", g: 3, f: (q, o) => Z(q, o, "o", R(5,44,54,14,7,f('s'))+S('M50 46V12a5 5 0 0 0-5-5H30','s',7), P('M8 20h36v20a10 10 0 0 1-10 10H18A10 10 0 0 1 8 40Z'), Li('M14 29h24')+Li('M20 58h1M30 58h14',3,'#fff')) },
      microwave: { n: "Mikrowelle", g: 3, f: (q, o) => Z(q, o, "s", R(11,20,30,25,6,f('o')), R(3,11,58,42,9), `<rect x="11" y="19" width="31" height="26" rx="5" fill="none" stroke="currentColor" stroke-width="3.400"/>`+D(52,22,2.6)+D(52,32,2.6)+D(52,42,2.6)) },
      coffee: { n: "Kaffeemaschine", g: 3, f: (q, o) => Z(q, o, "s", C(32,42,14,f('o')), R(8,4,48,55,10), R(14,11,36,9,4,sf('currentColor'))+Li('M32 21v6',5)+P('M22 33h20v7a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8Z',sf('#fff'))+Li('M43 35a4 4 0 0 1 0 8',3,'#fff')) },
      kettle: { n: "Wasserkocher", g: 3, f: (q, o) => Z(q, o, "t", S('M44 16c16 0 16 28 4 30','t',7)+R(18,5,18,10,5,f('t')), P('M17 13h22a5 5 0 0 1 5 4l5 35a6 6 0 0 1-6 7H13a6 6 0 0 1-6-7l5-35a5 5 0 0 1 5-4Z'), Li('M16 38q6-5 12 0t12 0')) },
      airfryer: { n: "Heißluftfritteuse", g: 3, f: (q, o) => Z(q, o, "o", R(13,4,38,34,16,f('s')), R(10,25,44,34,12), Li('M24 41h16',5)+D(32,14,3.4,'#fff')) },
      freezer: { n: "Gefriertruhe", g: 3, f: (q, o) => Z(q, o, "c", C(23,37,15,f('b')), R(4,13,56,42,9), Li('M5 24h54',3)+flocke(23,39,9)+Li('M42 39h9')) },
      iron: { n: "Bügeleisen", g: 3, f: (q, o) => Z(q, o, "t", S('M22 22c4-14 34-16 32 2','s',7)+C(40,40,12,f('t')), P('M4 50C6 31 20 22 38 22h15a4 4 0 0 1 4 3l4 23a5 5 0 0 1-5 6H8a4 4 0 0 1-4-4Z'), Li('M14 45h38')+D(42,33,3.2)) },
      aircon: { n: "Klimagerät", g: 3, f: (q, o) => Z(q, o, "b", S('M16 42q-5 6 0 12','c',5)+S('M32 42q-5 6 0 14','c',5)+S('M48 42q-5 6 0 12','c',5)+C(44,20,12,f('b')), R(3,8,58,28,10), Li('M12 27h40')+D(50,17,2.8)) },
      ebike: { n: "E-Bike", g: 3, f: (q, o) => Z(q, o, "y", `<circle cx="14" cy="43" r="11" fill="none" stroke="url(#@t)" stroke-width="5"/><circle cx="50" cy="43" r="11" fill="none" stroke="url(#@t)" stroke-width="5"/>`, P('M21 20h16a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4Z'), Li('M14 43 22 22M50 43 42 14h7M32 43 42 24M14 43h18M18 15h9',3.4)+bolt(-1,-6,.42)) },
      aquarium: { n: "Aquarium", g: 3, f: (q, o) => Z(q, o, "c", P('M14 34c8-9 18-9 25 0l7-6v14l-7-6c-7 8-17 8-25-2Z',f('o')), R(4,10,56,46,10), Li('M11 21q5-4 10 0t10 0 10 0 10 0')+P('M15 37c7-8 16-8 22 0l7-5v12l-7-5c-6 7-15 7-22-2Z',sf('#f97316'))+D(21,36,1.8,'#fff')) },
      weather: { n: "Wetter", g: 4, f: (q, o) => Z(q, o, "b", C(43,21,15,f('y')), P(WO), '') },
      fan: { n: "Lüftung", g: 4, f: (q, o) => Z(q, o, "t", C(43,21,16,f('t')), C(31,33,25), blatt(31,33,18)) },
      shutter: { n: "Rollläden", g: 4, f: (q, o) => Z(q, o, "b", R(5,5,54,14,6,f('b')), R(10,13,44,46,7), Li('M16 23h32M16 30h32M16 37h32',3.4)+C(32,49,6,f('y'))) },
      garden: { n: "Garten", g: 4, f: (q, o) => Z(q, o, "g", P('M33 38C14 39 6 27 6 14 24 12 34 22 33 38Z',f('g')), P('M31 33C30 16 42 7 59 7 60 25 49 35 31 33Z'), Li('M32 58V36M32 38 46 20')+Li('M16 59h32',4.5,'#b45309')) },
      smoke: { n: "Rauchmelder", g: 4, f: (q, o) => Z(q, o, "s", C(44,20,14,f('r')), C(31,33,26), `<circle cx="31" cy="33" r="14" fill="none" stroke="currentColor" stroke-width="3.400" stroke-dasharray="5 5"/>`+D(31,33,5)+D(46,20,2.8,'#dc2626')) },
      wrench: { n: "Wartung", g: 4, f: (q, o) => Z(q, o, "s", C(44,20,16,f('o')), P('M43 5a17 17 0 0 0-17 23L7 46a8 8 0 0 0 11 11l19-19A17 17 0 0 0 58 18l-9 9-10-2-2-10 9-9a17 17 0 0 0-3-1Z'), D(14,50,2.6)) },
      bin: { n: "Mülltonne", g: 4, f: (q, o) => Z(q, o, "g", R(7,9,50,11,5,f('g'))+R(24,3,16,9,4,f('g')), P('M12 18h40l-4 36a6 6 0 0 1-6 5H22a6 6 0 0 1-6-5Z'), Li('M25 28l1 20M39 28l-1 20',4)) },
      robot: { n: "Saugroboter", g: 4, f: (q, o) => Z(q, o, "s", C(43,22,17,f('t')), C(30,34,25), Li('M14 41a18 18 0 0 0 32 0',3.6)+D(30,29,6)+D(30,29,2.4,'#fff')) },
      shield: { n: "Alarm", g: 4, f: (q, o) => Z(q, o, "t", C(43,23,17,f('g')), P('M30 5a6 6 0 0 1 4 0l19 7a4 4 0 0 1 3 4v14c0 14-9 24-24 29C17 54 8 44 8 30V16a4 4 0 0 1 3-4Z'), Li('M21 32l8 8 15-16',5.5)) },
      gauge: { n: "Übersicht", g: 5, f: (q, o) => Z(q, o, "s", Li('M9 44A24 24 0 0 1 17 15',9,'#16a34a')+Li('M24 11.500a24 24 0 0 1 17 .2',9,'#f59e0b')+Li('M47 15a24 24 0 0 1 8 29',9,'#dc2626'), C(32,37,18), Li('M32 38l9-11',4.6)+D(32,38,4.4)) },
      nfc: { n: "NFC-Tag", g: 5, f: (q, o) => Z(q, o, "t", C(43,43,17,f('t'))+C(18,18,11,f('c')), R(7,7,50,50,14), D(21,32,4.4)+Li('M29 24.500a12 12 0 0 1 0 15M36 19.500a19 19 0 0 1 0 25M43 14.500a27 27 0 0 1 0 35',4.2)) },
      tanne: { n: "Weihnachten", g: 5, f: (q, o) => Z(q, { ...o, on: 1 }, "g", R(27,48,10,13,3,'fill="#a5561f"')+C(45,40,13,f('t')), P('M32 7 45 22h-5l10 13h-6l10 14a2 2 0 0 1-2 3H12a2 2 0 0 1-2-3l10-14h-6l10-13h-5Z'), D(32,6,4.6,'#f59e0b')+D(27,24,3,'#dc2626')+D(37,31,3,'#f59e0b')+D(25,38,3,'#2563eb')+D(39,44,3,'#dc2626')+D(22,47,2.6,'#f59e0b')) },
      palette: { n: "Darstellung", g: 5, f: (q, o) => Z(q, o, "o", C(44,22,15,f('p')), P('M31 6c16 0 28 9 28 22 0 9-8 12-15 11-6-1-8 4-5 8 4 6 0 12-7 12C15 59 4 47 4 33S15 6 31 6Z'), D(18,26,4.4,'#dc2626')+D(30,17,4.4,'#f59e0b')+D(44,22,4.4,'#16a34a')+D(16,40,4.4,'#7c3aed')) },
      modules: { n: "Module", g: 5, f: (q, o) => Z(q, o, "v", R(5,5,29,29,9,f('o'))+R(30,30,29,29,9,f('t')), R(33,7,24,24,8)+R(7,33,24,24,8), '') },
      star: { n: "Sponsor", g: 5, f: (q, o) => Z(q, o, "y", C(42,40,14,f('o')), P('M29 7a3.500 3.500 0 0 1 6 0l6 14 15 2a3.500 3.500 0 0 1 2 6L47 39l3 15a3.500 3.500 0 0 1-5 4L32 50l-13 8a3.500 3.500 0 0 1-5-4l3-15L6 29a3.500 3.500 0 0 1 2-6l15-2Z'), '') },
      sensor: { n: "Sensor", g: 5, f: (q, o) => Z(q, o, "t", S('M12 18a24 24 0 0 0 0 28','t',6)+S('M52 18a24 24 0 0 1 0 28','t',6)+C(36,40,12,f('t')), R(19,10,26,44,11), D(32,26,5)+Li('M27 43h10')) },
      backup: { n: "Sichern", g: 5, f: (q, o) => Z(q, o, "t", P(WO,f('b')+' transform="translate(0 -11)"')+Li('M32 34V17M24 24l8-8 8 8',4.5,'#fff'), R(9,34,46,24,9), D(18,46,3)+Li('M27 46h18')) },
      fuse: { n: "Sicherung", g: 5, f: (q, o) => Z(q, o, "o", R(20,3,24,58,8,f('s')), R(11,14,42,36,10), bolt(0,-2,1.05)) },
      phases: { n: "Phasen", g: 5, f: (q, o) => Z(q, o, "s", C(20,20,13,f('r'))+C(44,44,13,f('b')), R(5,6,54,52,13), Li('M13 22q6-9 12 0t12 0 12 0',3.800,'#dc2626')+Li('M13 33q6-9 12 0t12 0 12 0',3.800,'#e08a00')+Li('M13 44q6-9 12 0t12 0 12 0',3.800,'#2563eb')) },
      more: { n: "Weitere", g: 5, f: (q, o) => Z(q, o, "s", C(13,32,8.5,f('s'))+C(51,32,8.5,f('s')), C(32,32,10), '') },
      tablet: { n: "Tablet", g: 5, f: (q, o) => Z(q, o, "v", R(22,5,36,44,8,f('b')), R(6,10,40,49,9), R(13,18,11,10,3,f('o'))+R(28,18,11,10,3,f('t'))+R(13,32,26,8,3,sf('currentColor'))+Li('M23 51h6',3)) },
      people: { n: "Personen", g: 4, f: (q, o) => Z(q, o, "t", C(45,20,10,f('v'))+P('M30 52a17 19 0 0 1 31 0 4 4 0 0 1-4 5H34Z',f('v'))+C(23,20,12,f('o')), P('M3 54a20 21 0 0 1 40 0 5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Z'), '') },
      chat: { n: "Chat", g: 5, f: (q, o) => Z(q, o, "b", P('M33 5h17a9 9 0 0 1 9 9v12a9 9 0 0 1-9 9h-3v8l-9-8h-5a9 9 0 0 1-9-9V14a9 9 0 0 1 9-9Z',f('t')), P('M14 20h22a9 9 0 0 1 9 9v12a9 9 0 0 1-9 9H25l-10 9v-9h-1a9 9 0 0 1-9-9V29a9 9 0 0 1 9-9Z'), D(16,35,3)+D(25,35,3)+D(34,35,3)) },
      mail: { n: "E-Mail", g: 5, f: (q, o) => Z(q, o, "b", R(16,6,43,34,8,f('b')), R(5,17,48,38,9), Li('M12 27l17 13 17-13',4)) },
      tune: { n: "Einstellungen", g: 5, f: (q, o) => Z(q, o, "s", C(44,18,13,f('t'))+C(19,46,13,f('o')), R(6,6,52,52,14), Li('M15 20h34M15 32h34M15 44h34',3.4)+D(39,20,5.500,'#fff')+D(24,32,5.500,'#fff')+D(43,44,5.500,'#fff')+D(39,20,2.600)+D(24,32,2.600)+D(43,44,2.600)) },
      pencil: { n: "Anpassen", g: 5, f: (q, o) => Z(q, o, "y", C(18,45,13,f('p')), P('M40 8a6 6 0 0 1 9 0l7 7a6 6 0 0 1 0 9L27 53 8 58a2 2 0 0 1-2-2l5-19Z'), Li('M36 13l15 15')+Li('M8 56l5-1-4-4Z',3)) },
      target: { n: "Ziele", g: 5, f: (q, o) => Z(q, o, "r", C(30,35,25,f("r")), C(30,35,16), D(30,35,6) + Li("M31 34 54 11M47 11l7 0 0 7", 4)) },
      copy: { n: "Kopieren", g: 5, f: (q, o) => Z(q, o, "b", R(23,4,35,42,8,f('b')), R(6,16,37,44,8), Li('M15 29h19M15 38h19M15 47h11')) },
    };
    /* Gruppen für Übersicht und Auswahl */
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
    return (K._GX = { L: { ...L, ...this._gxLg({ R, C, P, f, sf, S, Li, D, T, bolt, HERZ, KOLBEN, BIRNE, TROPF, Z }) }, G: [...G, [6, "Sponsor-Lounge", "Sponsor-Lounge"]], A });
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
    return `<svg class="gx" viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">${d.f((n) => u + n, { ...o, px: s })}</svg>`;
  }
  /* Neuer Name für einen alten Bild- oder Symbolnamen */
  _gxAlt(old, m19 = false) {
    const X = this._gxLib();
    return X.L[old] ? old : X.A[old] || null;
  }
  /* Herkunft: Solar, Batterie, Netz – Farben wie die bisherigen Balken in Modul 4 (gelb, violett, rot) */
  static GX_SRC = [["pv", "Solar", "#fbbf24"], ["bat", "Batterie", "#a78bfa"], ["net", "Netz", "#f87171"]]; /* wie GS_COL in Modul 4 */
  _gxRing(k, mix = {}, s = 72, o = {}) {
    const r = 29, C = 2 * Math.PI * r, tot = this.constructor.GX_SRC.reduce((a, [id]) => a + (Number(mix[id]) || 0), 0) || 1;
    let off = 0;
    const arcs = this.constructor.GX_SRC.map(([id, , c]) => {
      const f = (Number(mix[id]) || 0) / tot; if (f <= 0) return "";
      const len = Math.max(0, f * C - (f < 1 ? 2.2 : 0)), a = `<circle cx="32" cy="32" r="${r}" fill="none" stroke="${c}" stroke-width="4.2" stroke-linecap="round" stroke-dasharray="${len.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 32 32)"/>`;
      off += f * C; return a;
    }).join("");
    const d = this._gxLib().L[k], u = "gx" + (this.constructor._gxN = ((this.constructor._gxN || 0) + 1) % 1e6) + "_";
    return `<svg class="gx gxr" viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--line,#2a3440)" stroke-width="4.2"/>${arcs}` +
      (d ? `<svg x="13" y="13" width="38" height="38" viewBox="0 0 64 64">${d.f((n) => u + n, o)}</svg>` : "") + `</svg>`;
  }
  _gxPct(mix = {}) {
    const S = this.constructor.GX_SRC, tot = S.reduce((a, [id]) => a + (Number(mix[id]) || 0), 0);
    if (!tot) return `<div class="gxpct mut">noch keine Daten</div>`;
    return `<div class="gxpct">${S.filter(([id]) => mix[id] > 0).map(([id, n, c]) => `<span><i style="background:${c}"></i>${Math.round(mix[id] / tot * 100)} % ${n}</span>`).join("")}</div>`;
  }
  /* „noch ~ Min.“ erst, wenn mindestens drei Läufe gelernt sind */
  _gxRest(runs, min) {
    if ((runs || 0) < 3) return `<span class="gxrest learn">lernt noch · ${runs || 0}/3 Läufe</span>`;
    return min > 0 ? `<span class="gxrest">noch ~${Math.round(min)} Min.</span>` : "";
  }
