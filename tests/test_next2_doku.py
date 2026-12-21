"""next2 N6.5: Doku – Release-Notes nach Vorlage, CHANGELOG mit Verlauf, README-Abschnitte und Anleitung „Neue Oberfläche“."""
import pathlib
import json
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
RN = ROOT / "docs" / "next2" / "RELEASE_NOTES_VORAB.md"
ABSCHNITTE = ["Neu", "Geändert", "Behoben", "Sicherheit", "Für Entwickler", "Hinweise"]


def _parse_notes(text):
    # general.py braucht Home Assistant; parse_notes selbst nicht – nur die Funktion ausführen
    src = (ROOT / "custom_components" / "fenster_heizung" / "general.py").read_text(encoding="utf-8")
    a = src.index("def parse_notes"); b = src.index("\n\n\n", a)
    ns = {"re": re}
    exec(src[a:b], ns)  # noqa: S102
    return ns["parse_notes"](text)


def test_release_notes_nach_vorlage():
    t = RN.read_text(encoding="utf-8")
    assert re.match(r"## \[\d{4}\.\d{1,2}\.\d+n\d+\] - \d{4}-\d{2}-\d{2}\n", t)   # Vorabversion im Next-Kanal (N6.6)
    teile = re.findall(r"^### (.+)$", t, re.M)
    assert teile == [x for x in ABSCHNITTE if x in teile], teile          # Reihenfolge wie in der Vorlage
    for z in t.splitlines():
        if z.startswith("- "):
            assert z.startswith("- **") and ":**" in z, z                 # Punkt beginnt mit **Bereich:**
    assert "|" not in t and "![" not in t                                 # keine Tabellen, keine Bilder
    neu = t[t.index("### Neu"):t.index("###", t.index("### Neu") + 5)]
    assert 4 <= len([z for z in neu.splitlines() if z.startswith("- ")]) <= 8
    punkte = _parse_notes(t)
    assert len(punkte) == 8 and all(len(p[1]) <= 140 for p in punkte)   # die Update-Anzeige zeigt genau die acht Neuerungen


def test_changelog_traegt_eintrag_und_verweist_auf_verlauf():
    c = (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
    rn = RN.read_text(encoding="utf-8").strip()
    erster = c[c.index("\n## ["):]
    ver = json.loads((ROOT / "custom_components" / "fenster_heizung" / "manifest.json").read_text(encoding="utf-8"))["version"]
    assert erster.lstrip().startswith(f"## [{ver}] - ")                  # oberster Eintrag = installierte Version (ab N6.7: 2027.1.1n2)
    assert rn in c and "docs/next2/VERLAUF.md" in c
    assert "### N6.4b" not in c                                          # Bau-Schritte stehen im Verlauf
    v = (ROOT / "docs" / "next2" / "VERLAUF.md").read_text(encoding="utf-8")
    assert len(re.findall(r"^### N\d", v, re.M)) >= 50 and "### N0.1" in v


def test_readme_abschnitte_und_links():
    r = (ROOT / "README.md").read_text(encoding="utf-8")
    assert "## Neue Oberfläche (Vorabversion)" in r and "#neue-oberfläche-vorabversion" in r
    assert "### Stabil, Beta oder Next" in r and "**Wo ist „Wie bisher“ in der neuen Oberfläche?**" in r
    for pfad in re.findall(r'(?:src="|\]\()((?:docs)/[^")]+)', r):
        assert (ROOT / pfad).exists(), pfad                               # jedes Bild und jedes PDF im Repo


def test_anleitung_pdf_und_quelle():
    q = (ROOT / "docs" / "next2" / "anleitung" / "anleitung.html").read_text(encoding="utf-8")
    for b in re.findall(r'src="([^"]+)"', q):
        assert (ROOT / "docs" / "next2" / "anleitung" / b).resolve().exists(), b
    for k in ("Überblick und Umstieg", "Suche und Befehle", "Ruhiger Modus", "Modulseiten", "Einstellungen", "Tablet-Modus", "Fragen und Probleme"):
        assert k in q
    pdf = ROOT / "docs" / "Bedienungsanleitung_Neue_Oberflaeche.pdf"
    assert pdf.exists() and pdf.stat().st_size > 200_000
    try:
        info = subprocess.run(["pdfinfo", str(pdf)], capture_output=True, text=True).stdout
    except FileNotFoundError:
        return
    assert int(re.search(r"Pages:\s+(\d+)", info).group(1)) >= 10
