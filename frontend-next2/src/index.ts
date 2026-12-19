/**
 * Einstieg der neuen Oberfläche (next2). Alles, was hier eingebunden wird, landet über esbuild in
 * frontend-src/parts/zz-next2.js und damit am Ende von panel.js – außerhalb der bestehenden Panel-Klasse.
 */
import "./hallo";

export const NEXT2 = { stufe: "N0.2" } as const;
(globalThis as unknown as { swNext2?: typeof NEXT2 }).swNext2 = NEXT2;
