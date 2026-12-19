/**
 * next2 N2.7 – Muster für Befehle: Uhrzeit, Prozent, Zahlen und Wortgruppen. Ohne Sprachassistent – nur feste Muster,
 * damit klar bleibt, was erkannt wird (Konzept-Empfehlung 7).
 */
export function norm(s: string): string {
  return String(s || "").toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss").replace(/ae/g, "a").replace(/oe/g, "o").replace(/ue/g, "u").replace(/\s+/g, " ").trim();
}

const zwei = (n: number) => String(n).padStart(2, "0");

/** „7 Uhr“, „7:30“, „07.30 Uhr“, „19 Uhr 30“, „halb 8“, „viertel nach 6“, „viertel vor 7“ → „HH:MM“; sonst null. */
export function uhrzeit(text: string): string | null {
  const t = norm(text);
  let m = /\bhalb (\d{1,2})\b/.exec(t);
  if (m) { const h = (+m[1] + 23) % 24; return `${zwei(h)}:30`; }
  m = /\bviertel nach (\d{1,2})\b/.exec(t);
  if (m && +m[1] < 24) return `${zwei(+m[1])}:15`;
  m = /\bviertel vor (\d{1,2})\b/.exec(t);
  if (m && +m[1] < 25) return `${zwei((+m[1] + 23) % 24)}:45`;
  m = /\b(\d{1,2})[:.](\d{2})\b/.exec(t);
  if (m && +m[1] < 24 && +m[2] < 60) return `${zwei(+m[1])}:${m[2]}`;
  m = /\b(\d{1,2}) ?uhr(?: (\d{1,2}))?\b/.exec(t);
  if (m && +m[1] < 24 && (!m[2] || +m[2] < 60)) return `${zwei(+m[1])}:${zwei(+(m[2] || 0))}`;
  m = /\b(\d{1,2})h\b/.exec(t);
  if (m && +m[1] < 24) return `${zwei(+m[1])}:00`;
  return null;
}

/** „80 %“, „80%“, „80 prozent“, „auf 80“ → 80 (10–100); sonst null. */
export function prozent(text: string): number | null {
  const t = norm(text);
  const m = /\b(\d{1,3}) ?(?:%|prozent)/.exec(t) || /\bauf (\d{1,3})\b(?! ?uhr)(?!:)/.exec(t);
  if (!m) return null;
  const n = +m[1];
  return n >= 10 && n <= 100 ? n : null;
}

/** Erste ganze Zahl (Ziffern oder ein Zahlwort bis zwölf); sonst null. */
export function zahl(text: string): number | null {
  const t = norm(text);
  const m = /\b(\d+)\b/.exec(t);
  if (m) return +m[1];
  const W = ["null", "eins", "zwei", "drei", "vier", "funf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwolf"];
  const w = t.split(" ").find((x) => W.includes(x) || x === "eine" || x === "einen" || x === "ein");
  return w ? (w.startsWith("ein") ? 1 : W.indexOf(w)) : null;
}

/** Jede Gruppe muss mit mindestens einem ihrer Wörter vorkommen (Wortanfang genügt: „lad“ passt zu „laden“). */
export function enthaelt(text: string, ...gruppen: string[][]): boolean {
  const woerter = norm(text).split(" ");
  return gruppen.every((g) => g.some((x) => { const n = norm(x); return n.includes(" ") ? norm(text).includes(n) : woerter.some((w) => w.startsWith(n)); }));
}
