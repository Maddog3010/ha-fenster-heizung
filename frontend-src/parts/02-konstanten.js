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
const LOGO_URL = "/fenster_heizung_static/logo.png", ICON_URL = "/fenster_heizung_static/icon.png?v=2", PRODUCT = "Strom & Wärme";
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
/* next2 N9c: Module mit eigener Datei (frontend-src/module/<fest>.js, module/<fest>/ im Backend), vorher Addons */
MODS.push({ id: "mu", n: 17, name: "Müllabfuhr", short: "Müllabfuhr", icon: "trash", tag: "Abholtermine, Tonnen-Ampel und Erinnerung", beta: true, fest: "muell" },
  { id: "li", n: 18, name: "Licht & Lampen", short: "Licht", icon: "lamp", tag: "Lampen schalten, dimmen und Szenen", beta: true, fest: "licht" },
  { id: "abrechnung", n: 20, name: "Abrechnungen", short: "Abrechnung", icon: "euro", tag: "Verträge, Preise, Zähler und Ablesungen für Strom, Gas und Wasser", beta: true, fest: "abrechnung" },
  { id: "saugroboter", n: 21, name: "Saugroboter", short: "Saugroboter", icon: "robot", tag: "Räume, Karte, Status und Wartung deiner Saugroboter", beta: true, fest: "saugroboter" });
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
/* Modul 0 · Haus & Grundriss (Build 1): gemeinsamer Bauplan, vor Modul 1 in der Leiste */
const tagLang = (d) => `${["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"][d.getDay()]}, ${d.getDate()}. ${["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"][d.getMonth()]}`;   /* N14: ohne Intl, das kostet beim ersten Mal viel Zeit */
const MOD_BE = { id: "be", n: 0, name: "Bericht", short: "Bericht", icon: "chart", tag: "Ergebnisse, Ziele und Mitteilungen" };   /* next2 N11 */
const MOD_PN = { id: "pn", n: 0, name: "Plan", short: "Plan", icon: "clock", tag: "Der Hausplan für 24 Stunden" };   /* next2 N10: Hausplan, eigene Seite */
const MOD_RA = { id: "ra", n: 0, name: "Räume", short: "Räume", icon: "home", tag: "Alle Räume des Hauses" };   /* next2 N9: eigene Seite, kein Modul (die Nummer 0 bleibt frei) */
/* Modul 23 · Musik (v0.1): Neubau ohne Music Assistant, nur im Tablet-Modus sichtbar (tablet: true), eingerichtet im Musik-Backend */
const MOD_MK = { id: "mk", n: 23, name: "Musik", short: "Musik", icon: "music", tag: "Musik im ganzen Haus – eigener Musik-Kern mit AirPlay", stage: "dev", tablet: true };
const MK_BACKEND = "/strom-waerme-musik";
/* Frühere Labs, die inzwischen Module sind */
const LAB_FEST = ["lx", "vh", "wl", "dz", "ld"];   /* next2 N11b: fest in den Modulen 1, 2 und 9; Schalter bleiben im Layout (layout.labs.on) */
const LAB_GONE = ["mm", "li", ...LAB_FEST];
const MOD_ST = { mu: "stabil", abrechnung: "stabil", li: "beta", saugroboter: "beta", ef: "stabil", sf: "stabil", sp: "stabil", ev: "stabil", wx: "stabil", dt: "stabil" };
const modSt = (m) => (!m ? "" : m.tablet ? m.stage || "dev" : m.beta ? MOD_ST[m.id] || "dev" : m.n >= 1 && m.n <= 4 ? "stabil" : "");
const STG = { dev: { t: "In Entwicklung", h: "In Entwicklung", c: "dvl" }, beta: { t: "Beta", h: "Beta-Version", c: "beta" }, vorab: { t: "Vorabversion", h: "Vorabversion", c: "vab" }, stabil: { t: "Stabil", h: "Stabil", c: "stb" } };
const MOD_SET = { mu: { act: "fmxset", k: "muell", txt: "Abfallkalender, Abfallarten, Erinnerung, Ansage, Licht und Kosten" }, li: { act: "fmxset", k: "licht", txt: "Darstellung, Szenen, ausgeblendete Räume, Hinweis bei langem Licht" }, abrechnung: { act: "fmxset", k: "abrechnung", txt: "Preise an die Module, Sensoren, Solarstrom, Erinnerungen, Hochrechnung" }, saugroboter: { act: "fmxset", k: "saugroboter", txt: "Roboter, Räume, wie oft reinigen, Meldungen" }, ef: { act: "efxopen", txt: "Kacheln, Entitäten, Flussarten, Bilder und Kopfbereich" }, sp: { act: "spxopen", txt: "Prognose-Quelle und Ertragssensor für den Vergleich" }, wa: { act: "mdbeta", txt: "Termine legst du direkt in Modul 15 unter „Termine“ an – Betriebsstunden und Erinnerungen folgen" }, bt: { act: "mdbeta", txt: "Modi, Zeitplan und Ladestand-Grenzen (in Entwicklung)" }, dt: { act: "tfxopen", txt: "Preisquelle, Stufen, Endpreis, Vergleichspreis, Fenster je Gerät, Preisalarm und Daten prüfen" }, sf: { act: "sfxopen", txt: "Melderarten, Alarm-Aktionen, Batterie, Prüf-Erinnerung und Meldungen (Melder und Grundriss unter Einstellungen im Modul)" }, pl: { act: "mdbeta", txt: "Pumpe und Heizung nach Überschuss und Preis (in Entwicklung)" }, wx: { act: "wxsopen", txt: "Grenzwerte, Vorwarnung, Aktionen, Fenster-Erinnerung und Meldungen" }, ga: { act: "mdbeta", txt: "Zonen, Zeitplan, Wetter-Check und Bodenfeuchte (Beta)" }, ev: { act: "mdevset", txt: "Fahrzeuge mit eigenen Sensoren, Wallbox-Sensoren" }, gs: { act: "mdgs", txt: "Geräte, Batteriekosten, Prognose und Meldungen" }, lu: { act: "mdbeta", txt: "Raumluft-Übersicht, KWL und CO₂ (in Entwicklung)" }, rb: { act: "mdbeta", txt: "Sonnenstand, Hitzeschutz und Heizbedarf (in Entwicklung)" }, wp: { act: "mdbeta", txt: "Laufzeit, Takten und Abtauen (in Entwicklung)" }, fh: { act: "fhset", txt: "Sommermodus, Wetter-Absenkung, PV-Überschuss und Preise" }, ww: { act: "mdsetup", txt: "Speicher, Wärmeerzeuger, Zirkulation, Legionellenschutz" }, en: { act: "mdensetup", txt: "Solaranlagen, Netz, Batterie, Hausverbrauch" } };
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
const MK_OPEN = ["Welche AirPlay-Geräte und Lautsprecher zuerst", "Aufteilung Frei / Sponsor / Sponsor Max bestätigen"];
/* Versionen und Builds der Module. Version: 0.1 bis 0.4 In Entwicklung, 0.5 bis 0.8 Beta, 0.9 Vorabversion, ab 1.0 Stabil. Build: zählt Änderungen innerhalb einer Version und beginnt bei jeder neuen Version wieder bei 1. Beim Aufstieg springt die Version auf den Start der nächsten Stufe. p = Paketversion der letzten Änderung. log = [Version, Build, Paket, Text], neueste zuerst. */
const MV_STG = [
  ["dev", "0.1 – 0.4", "Beispielseite oder Konzept, noch ohne echte Funktion.", "Es kann sich jederzeit alles ändern.", "Weiter zur Beta, sobald die Grundfunktion mit echten Daten läuft."],
  ["beta", "0.5 – 0.8", "Funktioniert mit echten Daten, zum Testen.", "Fehler sind möglich, Einstellungen können sich ändern.", "Weiter zur Vorabversion, wenn alle geplanten Funktionen da sind und Sichern und Wiederherstellen geprüft ist."],
  ["vorab", "0.9", "Fertig bis auf Feinschliff.", "Einstellungen bleiben erhalten, nur Aussehen und Kleinigkeiten ändern sich noch.", "Weiter zu Stabil nach mindestens zwei Updates ohne gemeldeten Datenverlust oder schweren Fehler."],
  ["stabil", "ab 1.0", "Geprüft und für den Alltag gedacht.", "Einstellungen bleiben bei Updates erhalten, neue Funktionen kommen nur dazu.", "Neue Funktionen heben die Version an (1.1, 1.2). Ein großer Umbau macht daraus 2.0."]];
const MV = {
  mu: { v: "1.0", b: 9, d: "2026-12-23", p: "2027.1.1n4", log: [["1.0", 9, "2027.1.1n4", "Fest eingebaut: kein Addon mehr, ein- und ausschalten unter Einstellungen › Module"]] },
  li: { v: "0.9", b: 14, d: "2026-12-23", p: "2027.1.1n4", log: [["0.9", 14, "2027.1.1n4", "Fest eingebaut: kein Addon mehr, ein- und ausschalten unter Einstellungen › Module"]] },
  abrechnung: { v: "1.7", b: 3, d: "2026-12-23", p: "2027.1.1n4", log: [["1.7", 3, "2027.1.1n4", "Fest eingebaut: kein Addon mehr, ein- und ausschalten unter Einstellungen › Module"]] },
  saugroboter: { v: "0.1", b: 5, d: "2026-12-23", p: "2027.1.1n4", log: [["0.1", 5, "2027.1.1n4", "Fest eingebaut: kein Addon mehr, ein- und ausschalten unter Einstellungen › Module"]] },
  be: { v: "0.1", b: 2, d: "2026-12-23", p: "2027.1.1n5", log: [["0.1", 2, "2027.1.1n5", "Einstellungen-Knopf öffnet die Mitteilungen"], ["0.1", 1, "2027.1.1n4", "Monatsbericht in einem Satz, Ziele mit Hochrechnung, Verlauf aller Mitteilungen"]] },
  pn: { v: "0.1", b: 2, d: "2026-12-23", p: "2027.1.1n5", log: [["0.1", 2, "2027.1.1n5", "Einstellungen-Knopf öffnet die Freigaben"], ["0.1", 1, "2027.1.1n4", "Hausplan: ein gemeinsamer Plan für Auto, Akku, Warmwasser, Heizung und Geräte, mit Freigaben je Gerät, Kostenvergleich und Not-Aus"]] },
  ra: { v: "0.1", b: 2, d: "2026-12-23", p: "2027.1.1n5", log: [["0.1", 2, "2027.1.1n5", "Grundriss je Raum mit allen Geräten, selbst gezeichnet oder aus dem früheren Plan. Einstellungen-Knopf öffnet wieder das Blatt, Geräte zeigen ihre Entität, Karte „Noch ohne Raum“ entfernt"], ["0.1", 1, "2027.1.1n4", "Räume an einer Stelle: Übersicht nach Etagen, Seite je Raum, anlegen, einstellen, löschen mit Papierkorb, Notfall-Blatt"]] },
  mk: { v: "0.1", b: 1, d: "2026-12-09", p: "2026.12.2n34", log: [["0.1", 1, "2026.12.2n34", "Neues Modul (nur im Tablet-Modus): Musik-Kern mit eigener Datenbank und Stream-Adresse, Musik-Backend in der Seitenleiste mit Übersicht, Lautsprechern, Testton und AirPlay-Suche, Konzept mit Vorschau und Fahrplan"]] },
  fh: { v: "1.9", b: 15, d: "2026-12-23", p: "2027.1.1n6", log: [["1.9", 15, "2027.1.1n6", "Neu gegliederte Seite mit Raum-Blatt, alle Einstellungen an einem Ort, Wärme je Raum, stumme Fühler und Fensterkontakte werden erkannt"], ["1.9", 14, "2026.12.3n14", "Elektroheizer und Luftentfeuchter nutzen den gemeinsamen Ladestand mehrerer Speicher"], ["1.9", 13, "2026.12.2n33", "Fenster-offen-Benachrichtigung: nicht mehr vorhandener Benachrichtigungsdienst (z. B. nach neuer Handy-App) wird übersprungen und im Raum als Hinweis gezeigt statt als Fehler"], ["1.9", 12, "2026.11.5b10", "Zusatzheizung bei Frost (PV-Überschuss, Frost oder Beides) mit Netzgrenze und Preisgrenze; Raum-Dialog zeigt, was fehlt (auch in 2026.11.4.10)"], ["1.9", 11, "2026.11.5b8", "Thermostat lehnt einen Befehl ab: zwei weitere Versuche, keine Meldung als Programmfehler mehr (auch in 2026.11.4.8)"], ["1.9", 10, "2026.11.5b7", "Tablet-Modus: passt ohne Scrollen auf eine Seite (Reiter Räume und Statistik, Raum-Fenster)"], ["1.9", 9, "2026.11.4b59", "Elektroheizer 2.0 Build 1–4: Entfernen-Dialog mit Rückgängig, Papierkorb (30 Tage) zum Wiederherstellen, Leistung messen und Testlauf im Assistenten; Heizer unter Modul 1 · Einstellungen › Geräte (eigener Reiter entfällt) mit Liste und PV-Regeln, Geräte-Blatt mit Bearbeiten, Pausieren und „In anderen Raum stellen“ (Statistik zieht mit), Raumeinstellungen nur noch mit Kurzinfo; Einrichtungs-Assistent in vier Schritten (Gerät mit Vorschlägen, Raum als Kachel, Leistung per Vorlage, Regeln mit Vorschlägen) aus Raumkarte „⋯“, Modul-1-Einstellungen, Raumeinstellungen und Grundriss; eigene Geräteliste mit fester ID und Namen, automatische Übernahme bestehender Heizer (Reste in den Papierkorb), Entfernen räumt auf (Gerät aus, Thermostate zurück, Schalter-Entität gelöscht, Statistik auf Wunsch behalten)"], ["1.8", 8, "2026.11.3b10", "Haus-Szene: Solarmodule liegen jetzt gerade auf der Dachfläche (unten 4, darüber 3, links vom Schornstein) statt schräg über der Dachkante; Glanz bei Überschuss, Schnee bei Frost"], ["1.8", 7, "2026.11.3b9", "Messräume im Grundriss (Zuordnung im Grundriss oder in den Raumeinstellungen) und Messräume innen oder außen: außen ohne Wohlfühlbereich, mit Frost- und Glättehinweis, als Außenfläche im Grundriss und als Außentemperatur des Hauses wählbar"], ["1.8", 6, "2026.11.3b8", "Grundriss in der neuen Optik: Räume als Kacheln mit Licht in der Temperaturfarbe, Ziel-Temperatur, Status-Plakette wie in der Detail-Ansicht, HD-Heizkörper mit Wärme, Fenster mit Glas, Punktraster und Zusammenfassung (Ø, heizen, Fenster offen)"], ["1.8", 5, "2026.11.3b7", "Grundriss aus Modul 11 erscheint zuverlässig: erneuter Abruf nach Fehler (z. B. nach Neustart von Home Assistant) und jede Minute, Hinweis wenn der Grundriss nur Wände hat"], ["1.8", 4, "2026.11.3b4", "Karten lückenlos: jede Karte rutscht in die freie Lücke der kürzeren Spalte"], ["1.8", 3, "2026.11.3b3", "Luftentfeuchter: Betriebsart „Nur mit PV-Überschuss“ mit Start- und Aus-Verzögerung, Schimmelschutz und Batterie-Ladung als Überschuss; Haus-Szene: Sponsor-Extra Haus-Stile und Himmel-Themen (W7), Himmel gemeinsam mit Modul 3; Animationen halten an, wenn nicht sichtbar; eigene Animationsstufe im Tablet-Modus (Standard Aus)"], ["1.8", 2, "2026.11.3b2", "„Warum?“ als Zeitleiste; Präsenzmelder je Raum (Mindestens/Genau, Verzögerungen, Leerlauf-Absenkung); Haus-Szene in der Kopfkarte (Räume nach Etagen, Zustand, Wärmequelle, PV, Tageszeit und Wetter); Grundriss als Wärmekarte (dritte Ansicht, Baukasten aus Modul 11) mit Hinweis-Plaketten; acht neue Raumbilder (Esszimmer, Wintergarten, Keller / Hauswirtschaft, Werkstatt, Fitness, Dachboden, Garage, Carport / Außen); Messräume: Raumbild wählbar und aus dem Namen erkannt, Menü „⋯“ mit Messraum einstellen und Raumbild & Farbe"], ["1.8", 1, "2026.11.3b1", "Raumkarte 2.0: Raumbild je Raumtyp mit Zustand als Licht, Fenster und Heizkörper, Temperatur-Ring, Heizplan-Band mit Temperaturfarben, Fenster-Uhr, Hinweis-Plaketten, Menü „⋯“, Kompakt-Liste mit Mini-Bild, Elektroheizer und Luftentfeuchter als Kacheln und im Raumbild; Schalter „Raumkarten wie bisher“"], ["1.7", 1, "2026.11.2b10", "Luftentfeuchter-Nachtmodus: eigene Nachtzeit, nachts nur bei hoher Feuchte oder ganz aus, Leise-Modus des Geräts, Meldungen bis zum Morgen zurückhalten"], ["1.6", 3, "2026.11.2b7", "Messräume verschwinden nicht mehr, wenn das Dashboard die Einstellungen nicht laden konnte; fehlende Messräume lassen sich aus der Sicherung zurückholen"], ["1.6", 2, "2026.11.2b2", "Anwesenheit: Standort-Einstellungen und Temperatur bei Abwesenheit fallen nicht mehr auf die Grundwerte zurück"], ["1.6", 1, "2026.11.1b16", "Luftentfeuchter: NFC-Tags am Stellplatz gehören jetzt zu „Tags & Karten“, neue Tag-Aktionen Entfeuchter heute aus und Wassertank geleert"], ["1.5", 2, "2026.11.1b15", "Uhrzeit-Felder aus Stunde und Minute statt Auswahlrad: kein Absturz mehr in der Mac-App von Home Assistant"], ["1.5", 1, "2026.11.1b14", "Luftentfeuchter: „hierher stellen“ auf den Raumkarten, bis zu vier Geräte, Vorziehen bei PV-Überschuss oder günstigem Strom, Statistik, Meldungen und NFC-Tag am Stellplatz"], ["1.4", 1, "2026.11.1b13", "Luftentfeuchter: tägliche Standortbestätigung mit Standort-Karte, Erinnerung am Handy, Verhalten ohne Antwort und Standortverlauf"], ["1.3", 2, "2026.11.1b9", "Behoben: Nachdem alle weg waren, schaltete die Anwesenheit nicht mehr auf „Zu Hause“ zurück"], ["1.3", 1, "2026.11.1b2", "Messraum (nur Temperatur und Luftfeuchte, ohne Thermostat und Fenster) und Luftentfeuchter mit Regelung nach der Raumfeuchte, Standort per Raumkachel"], ["1.2", 2, "2026.11.1b1", "Personen: Sind eigene Standortquellen gewählt, zählen nur diese – die Personen-Entität von Home Assistant hält niemanden mehr fälschlich auf „Zu Hause“"], ["1.2", 1, "2026.1030.0b5", "Regelung mit Raumsensor: Offset-Ausgleich und „Aus bei Ziel“ je Raum, Regelung im Detail im Fenster „Warum?“"], ["1.1", 2, "3.0.7.0", "Auswahlfelder klappen nicht mehr von selbst zu, wenn Home Assistant neue Werte meldet"], ["1.1", 1, "3.0.6.9", "Optionaler Raumtemperatur-Sensor je Raum: Anzeige mit Raum und Thermostat, Bericht mit zwei Linien, Aufheizzeit, Taupunkt und Elektroheizer nach Raumtemperatur"], ["1.0", 1, "3.0.6.5", "Start der Zählung"]] },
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
/* Diagramme im Glas-Look (next2 N13b): versenkte Bahn hinter der Zeichenfläche und Balken mit Licht von oben.
   glasBahn: Rechteck in SVG-Einheiten; glasBalken: Verläufe je Farbe, benutzt als fill="url(#<id><Nummer>)" */
const glasBahn = (x, y, w, h, r = 12) => `<rect class="gbahn" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const glasBalken = (id, farben) => farben.map((c, i) => `<linearGradient id="${id}${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="color-mix(in srgb,${c} 74%,#fff)"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="color-mix(in srgb,${c} 86%,#000)"/></linearGradient>`).join("");
