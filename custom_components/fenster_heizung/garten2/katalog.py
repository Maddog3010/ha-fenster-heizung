"""Katalog des neuen Gartens (Modul 10, Datenmodell 2): 120 Elemente in fünf Gruppen.

Reine Daten ohne Home-Assistant-Importe. Jedes Element hat Maße in Metern (Breite b, Tiefe t), eine Art
(``flaeche``, ``objekt``, ``pflanze``, ``technik``), die Angabe, ob es einen Wasseranschluss hat, und ob es zum Grundangebot gehört
(``basis``) oder zu den Zusatz-Elementen für Sponsoren.
"""
from __future__ import annotations

from typing import Any

GRUPPEN: dict[str, str] = {
    "gebaeude": "Gebäude",
    "pflanzen": "Beete und Pflanzen",
    "technik": "Wasser und Technik",
    "ausstattung": "Ausstattung",
    "wege": "Wege und Boden",
}

# (Schlüssel, Name, Gruppe, Art, Breite m, Tiefe m, Wasseranschluss, Basis)
_ROWS: tuple[tuple[str, str, str, str, float, float, bool, bool], ...] = (
    # ---- Gebäude (14)
    ("wohnhaus", "Wohnhaus", "gebaeude", "objekt", 10.0, 8.0, False, True),
    ("garage", "Garage", "gebaeude", "objekt", 6.0, 3.2, False, True),
    ("carport", "Carport", "gebaeude", "objekt", 5.5, 3.0, False, False),
    ("schuppen", "Schuppen", "gebaeude", "objekt", 3.0, 2.4, False, True),
    ("gartenhaus", "Gartenhaus", "gebaeude", "objekt", 4.0, 3.0, False, True),
    ("gewaechshaus", "Gewächshaus", "gebaeude", "objekt", 3.0, 4.0, True, True),
    ("hundehuette", "Hundehütte", "gebaeude", "objekt", 1.1, 0.9, False, False),
    ("huehnerstall", "Hühnerstall", "gebaeude", "objekt", 2.0, 1.5, True, False),
    ("bienenstock", "Bienenstock", "gebaeude", "objekt", 0.6, 0.5, False, False),
    ("pavillon", "Pavillon", "gebaeude", "objekt", 3.5, 3.5, False, False),
    ("pergola", "Pergola", "gebaeude", "objekt", 4.0, 3.0, False, True),
    ("wintergarten", "Wintergarten", "gebaeude", "objekt", 4.0, 3.0, False, False),
    ("lagerbox", "Lagerbox", "gebaeude", "objekt", 1.5, 0.8, False, False),
    ("unterstand", "Unterstand", "gebaeude", "objekt", 3.0, 2.0, False, False),
    # ---- Beete und Pflanzen (38)
    ("hochbeet", "Hochbeet", "pflanzen", "flaeche", 2.4, 1.2, True, True),
    ("gemuesefeld", "Gemüsefeld", "pflanzen", "flaeche", 9.0, 5.5, True, True),
    ("blumenbeet", "Blumenbeet", "pflanzen", "flaeche", 3.0, 1.5, True, True),
    ("kraeuterspirale", "Kräuterspirale", "pflanzen", "flaeche", 1.6, 1.6, True, False),
    ("fruehbeet", "Frühbeet", "pflanzen", "flaeche", 1.2, 0.8, True, False),
    ("rasen", "Rasenfläche", "pflanzen", "flaeche", 8.0, 6.0, True, True),
    ("erdbeerbeet", "Erdbeerbeet", "pflanzen", "flaeche", 2.0, 1.0, True, False),
    ("kartoffelbeet", "Kartoffelbeet", "pflanzen", "flaeche", 3.0, 1.5, True, False),
    ("kraeuterbeet", "Kräuterbeet", "pflanzen", "flaeche", 2.0, 1.0, True, False),
    ("staudenbeet", "Staudenbeet", "pflanzen", "flaeche", 3.0, 1.5, True, False),
    ("wildblumenwiese", "Wildblumenwiese", "pflanzen", "flaeche", 4.0, 3.0, False, False),
    ("obstbaum", "Obstbaum", "pflanzen", "pflanze", 4.0, 4.0, True, True),
    ("apfelbaum", "Apfelbaum", "pflanzen", "pflanze", 5.0, 5.0, True, False),
    ("birnbaum", "Birnbaum", "pflanzen", "pflanze", 5.0, 5.0, True, False),
    ("kirschbaum", "Kirschbaum", "pflanzen", "pflanze", 5.0, 5.0, True, False),
    ("pflaumenbaum", "Pflaumenbaum", "pflanzen", "pflanze", 4.0, 4.0, True, False),
    ("laubbaum", "Laubbaum", "pflanzen", "pflanze", 5.0, 5.0, False, True),
    ("birke", "Birke", "pflanzen", "pflanze", 3.0, 3.0, False, False),
    ("eiche", "Eiche", "pflanzen", "pflanze", 8.0, 8.0, False, False),
    ("weide", "Weide", "pflanzen", "pflanze", 6.0, 6.0, False, False),
    ("palme", "Palme", "pflanzen", "pflanze", 2.5, 2.5, True, False),
    ("nadelbaum", "Nadelbaum", "pflanzen", "pflanze", 3.0, 3.0, False, True),
    ("hecke", "Hecke", "pflanzen", "pflanze", 4.0, 0.8, True, True),
    ("strauch", "Strauch", "pflanzen", "pflanze", 1.2, 1.2, True, True),
    ("rosenstrauch", "Rosenstrauch", "pflanzen", "pflanze", 1.0, 1.0, True, False),
    ("lavendel", "Lavendel", "pflanzen", "pflanze", 1.0, 0.6, False, False),
    ("sonnenblumen", "Sonnenblumen", "pflanzen", "pflanze", 1.5, 0.6, True, False),
    ("kuerbisse", "Kürbisse", "pflanzen", "pflanze", 2.0, 2.0, True, False),
    ("mais", "Mais", "pflanzen", "pflanze", 2.0, 1.0, True, False),
    ("weinreben", "Weinreben", "pflanzen", "pflanze", 3.0, 0.8, True, False),
    ("beerenstrauch", "Beerenstrauch", "pflanzen", "pflanze", 1.2, 1.2, True, False),
    ("ziergraeser", "Ziergräser", "pflanzen", "pflanze", 1.0, 1.0, False, False),
    ("pflanzkuebel", "Pflanzkübel", "pflanzen", "pflanze", 0.6, 0.6, True, True),
    ("rosenbogen", "Rosenbogen", "pflanzen", "objekt", 1.4, 0.6, False, False),
    ("spalier", "Spalier", "pflanzen", "objekt", 2.0, 0.3, False, False),
    ("felsengarten", "Felsengarten", "pflanzen", "flaeche", 2.5, 1.5, False, False),
    ("moorbeet", "Moorbeet", "pflanzen", "flaeche", 2.0, 1.5, True, False),
    ("kompost", "Komposthaufen", "pflanzen", "objekt", 1.2, 1.2, False, False),
    # ---- Wasser und Technik (34)
    ("ventilbox", "Ventilbox", "technik", "technik", 0.5, 0.4, True, True),
    ("magnetventil", "Magnetventil", "technik", "technik", 0.2, 0.2, True, True),
    ("steuergeraet", "Steuergerät", "technik", "technik", 0.3, 0.2, False, True),
    ("gateway", "Funk-Gateway", "technik", "technik", 0.2, 0.2, False, False),
    ("regensensor", "Regensensor", "technik", "technik", 0.2, 0.2, False, True),
    ("frostwaechter", "Frostwächter", "technik", "technik", 0.2, 0.2, False, False),
    ("durchflussmesser", "Durchflussmesser", "technik", "technik", 0.2, 0.2, True, True),
    ("druckminderer", "Druckminderer", "technik", "technik", 0.2, 0.2, True, False),
    ("wasserfilter", "Wasserfilter", "technik", "technik", 0.2, 0.2, True, True),
    ("rueckschlagventil", "Rückschlagventil", "technik", "technik", 0.2, 0.2, True, False),
    ("kugelhahn", "Kugelhahn", "technik", "technik", 0.2, 0.2, True, True),
    ("entleerventil", "Entleerventil", "technik", "technik", 0.2, 0.2, True, False),
    ("druckkessel", "Druckkessel", "technik", "technik", 0.5, 0.5, True, False),
    ("tauchpumpe", "Tauchpumpe", "technik", "technik", 0.3, 0.3, True, False),
    ("gartenpumpe", "Gartenpumpe", "technik", "technik", 0.4, 0.3, True, True),
    ("zisterne", "Zisterne", "technik", "technik", 2.0, 2.0, True, True),
    ("ibc_tank", "IBC-Tank", "technik", "technik", 1.2, 1.0, True, False),
    ("regentonne", "Regentonne", "technik", "technik", 0.7, 0.7, True, True),
    ("schlauchtrommel", "Schlauchtrommel", "technik", "technik", 0.5, 0.4, True, False),
    ("mikrospruehkopf", "Mikro-Sprühkopf", "technik", "technik", 0.2, 0.2, True, False),
    ("rotor", "Rotor-Regner", "technik", "technik", 0.3, 0.3, True, False),
    ("impulsregner", "Impulsregner", "technik", "technik", 0.3, 0.3, True, False),
    ("tropfer", "Tropfer", "technik", "technik", 0.1, 0.1, True, True),
    ("nebeldusche", "Nebeldüse", "technik", "technik", 0.1, 0.1, True, False),
    ("verteiler", "Verteiler", "technik", "technik", 0.2, 0.2, True, True),
    ("leckagesensor", "Leckagesensor", "technik", "technik", 0.2, 0.2, False, False),
    ("bodensensor", "Bodenfeuchte-Sensor", "technik", "technik", 0.1, 0.1, False, True),
    ("wetterstation", "Wetterstation", "technik", "technik", 0.4, 0.4, False, False),
    ("wasseruhr", "Wasseruhr", "technik", "technik", 0.3, 0.3, True, True),
    ("standrohr", "Standrohr", "technik", "technik", 0.2, 0.2, True, False),
    ("brunnen", "Brunnen", "technik", "technik", 1.0, 1.0, True, False),
    ("getrieberegner", "Getrieberegner", "technik", "technik", 0.3, 0.3, True, True),
    ("schwenkregner", "Schwenkregner", "technik", "technik", 0.3, 0.3, True, True),
    ("aussendusche", "Außendusche", "technik", "technik", 0.5, 0.5, True, False),
    # ---- Ausstattung (24)
    ("terrasse", "Terrasse", "ausstattung", "flaeche", 5.0, 4.0, False, True),
    ("sitzgruppe", "Sitzgruppe", "ausstattung", "objekt", 2.2, 1.6, False, True),
    ("sonnenschirm", "Sonnenschirm", "ausstattung", "objekt", 2.5, 2.5, False, False),
    ("grillplatz", "Grillplatz", "ausstattung", "objekt", 1.2, 0.8, False, False),
    ("feuerstelle", "Feuerstelle", "ausstattung", "objekt", 1.2, 1.2, False, False),
    ("whirlpool", "Whirlpool", "ausstattung", "objekt", 2.0, 2.0, True, False),
    ("pool", "Pool", "ausstattung", "flaeche", 5.0, 3.0, True, True),
    ("sandkasten", "Sandkasten", "ausstattung", "objekt", 1.5, 1.5, False, False),
    ("schaukel", "Schaukel", "ausstattung", "objekt", 3.0, 2.0, False, False),
    ("rutsche", "Rutsche", "ausstattung", "objekt", 2.5, 1.0, False, False),
    ("trampolin", "Trampolin", "ausstattung", "objekt", 3.0, 3.0, False, False),
    ("hollywoodschaukel", "Hollywoodschaukel", "ausstattung", "objekt", 2.0, 1.2, False, False),
    ("sonnenliege", "Sonnenliege", "ausstattung", "objekt", 2.0, 0.7, False, False),
    ("muelltonnen", "Mülltonnen", "ausstattung", "objekt", 1.5, 0.7, False, False),
    ("holzstapel", "Holzstapel", "ausstattung", "objekt", 2.0, 0.6, False, False),
    ("vogelhaus", "Vogelhaus", "ausstattung", "objekt", 0.4, 0.4, False, False),
    ("vogeltraenke", "Vogeltränke", "ausstattung", "objekt", 0.6, 0.6, True, False),
    ("springbrunnen", "Springbrunnen", "ausstattung", "objekt", 1.5, 1.5, True, False),
    ("teich", "Teich", "ausstattung", "flaeche", 3.0, 2.0, True, True),
    ("briefkasten", "Briefkasten", "ausstattung", "objekt", 0.4, 0.3, False, False),
    ("fahrradstaender", "Fahrradständer", "ausstattung", "objekt", 1.5, 0.6, False, False),
    ("maehroboter", "Mähroboter", "ausstattung", "objekt", 0.6, 0.5, False, False),
    ("solaranlage", "Solaranlage", "ausstattung", "objekt", 3.0, 1.5, False, False),
    ("kamera", "Kamera", "ausstattung", "objekt", 0.2, 0.2, False, False),
    # ---- Wege und Boden (10)
    ("weg", "Plattenweg", "wege", "flaeche", 6.0, 1.0, False, True),
    ("kies", "Kiesfläche", "wege", "flaeche", 3.0, 3.0, False, True),
    ("trittsteine", "Trittsteine", "wege", "flaeche", 4.0, 0.5, False, False),
    ("treppe", "Treppe", "wege", "objekt", 2.0, 1.2, False, False),
    ("bruecke", "Brücke", "wege", "objekt", 2.0, 1.0, False, False),
    ("tor", "Gartentor", "wege", "objekt", 1.2, 0.2, False, True),
    ("zaun", "Zaun", "wege", "objekt", 5.0, 0.1, False, True),
    ("steinmauer", "Steinmauer", "wege", "objekt", 4.0, 0.4, False, False),
    ("findling", "Findling", "wege", "objekt", 0.8, 0.8, False, False),
    ("pflaster", "Pflasterfläche", "wege", "flaeche", 4.0, 3.0, False, True),
)

ARTEN = ("flaeche", "objekt", "pflanze", "technik")


def _build() -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    for key, name, gruppe, art, b, t, wasser, basis in _ROWS:
        if key in out:
            raise ValueError(f"Doppelter Katalog-Schlüssel: {key}")
        out[key] = {"typ": key, "name": name, "gruppe": gruppe, "art": art, "b": b, "t": t, "wasser": wasser, "basis": basis}
    return out


KATALOG: dict[str, dict[str, Any]] = _build()


def gruppe_count() -> dict[str, int]:
    res = {k: 0 for k in GRUPPEN}
    for e in KATALOG.values():
        res[e["gruppe"]] += 1
    return res


def katalog_liste(sponsor: bool = True) -> list[dict[str, Any]]:
    """Alle Elemente für die Oberfläche; ohne Sponsor nur das Grundangebot."""
    return [dict(e) for e in KATALOG.values() if sponsor or e["basis"]]
