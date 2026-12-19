/**
 * Einstieg der neuen Oberfläche (next2). Alles, was hier eingebunden wird, landet über esbuild in
 * frontend-src/parts/zz-next2.js und damit am Ende von panel.js – außerhalb der bestehenden Panel-Klasse.
 */
import "./hallo";
import "./wurzel";
import "./token-tafel";
import "./bausteine";
import { rueckmeldung } from "./bausteine";
import { NAMEN, TOKENS_CSS } from "./tokens";

export const NEXT2 = { stufe: "N1.4", tokensCss: TOKENS_CSS, tokenNamen: NAMEN, rueckmeldung } as const;
(globalThis as unknown as { swNext2?: typeof NEXT2 }).swNext2 = NEXT2;
