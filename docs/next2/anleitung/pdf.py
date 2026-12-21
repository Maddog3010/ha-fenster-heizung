"""Baut docs/Bedienungsanleitung_Neue_Oberflaeche.pdf aus anleitung.html (Chromium über Playwright).
Aufruf: python3 docs/next2/anleitung/pdf.py"""
import pathlib
from playwright.sync_api import sync_playwright

HIER = pathlib.Path(__file__).resolve().parent
AUS = HIER.parents[1] / "Bedienungsanleitung_Neue_Oberflaeche.pdf"

with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"])
    pg = b.new_page()
    pg.goto((HIER / "anleitung.html").as_uri())
    pg.wait_for_timeout(500)
    pg.pdf(path=str(AUS), format="A4", print_background=True, display_header_footer=True,
           header_template="<span></span>",
           footer_template='<div style="font:8px sans-serif;color:#94a3b8;width:100%;text-align:center">Strom &amp; Wärme · Die neue Oberfläche · Seite <span class="pageNumber"></span> von <span class="totalPages"></span></div>',
           margin={"top": "17mm", "bottom": "18mm", "left": "16mm", "right": "16mm"})
    b.close()
print(AUS.name, "gebaut")
