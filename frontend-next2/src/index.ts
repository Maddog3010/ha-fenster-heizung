/**
 * Einstieg der neuen Oberfläche (next2). Alles, was hier eingebunden wird, landet über esbuild in
 * frontend-src/parts/zz-next2.js und damit am Ende von panel.js – außerhalb der bestehenden Panel-Klasse.
 */
import "./hallo";
import "./wurzel";
import "./token-tafel";
import "./bausteine";
import "./vorlage";
import "./module";
import { rueckmeldung } from "./bausteine";
import { daten } from "./daten";
import { router, seiteAusPfad } from "./huelle";
import { uhrzeit, prozent, zahl, enthaelt, norm } from "./befehle";
import { SwModul, fehlerMelden, messung, bildFertig, senden as messSenden, starten } from "./kern";
import { NAMEN, TOKENS_CSS } from "./tokens";

export const NEXT2 = { stufe: "N4.16", befehle: { uhrzeit, prozent, zahl, enthaelt, norm }, huelle: { router, seiteAusPfad }, tokensCss: TOKENS_CSS, tokenNamen: NAMEN, rueckmeldung, daten, SwModul, fehlerMelden, messung, bildFertig, messSenden } as const;
(globalThis as unknown as { swNext2?: typeof NEXT2 }).swNext2 = NEXT2;
starten();
