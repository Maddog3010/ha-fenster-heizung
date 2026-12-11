"""Geheime Erfolge (Lounge 2.0, Stufe L5): 14 verborgene, 10 Easter Eggs und 12 Rätsel-Erfolge in vier Ketten (R1–R4).

Namen, Bilder und Auslöser sind erst sichtbar, wenn der Erfolg gefunden ist. messbar = ist schon eingebaut (die übrigen kommen mit späteren Schritten).
art: v verborgen · e Easter Egg · r1…r4 Teil einer Rätselkette.
"""
from __future__ import annotations

GEHEIM = [{'id': 'mitternachtssonne', 'name': 'Mitternachtssonne', 'icon': 'sun', 'text': 'um Mitternacht zur Sonnenwende in der Lounge – das Haus erkennt die Uhrzeit', 'tier': 'g', 'art': 'v', 'messbar': True},
 {'id': 'nullsummen_tag', 'name': 'Nullsummen-Tag', 'icon': 'grid', 'text': 'Bezug und Einspeisung enden an einem Tag bei höchstens 0,1 kWh Unterschied', 'tier': 'g', 'art': 'v', 'messbar': True},
 {'id': 'punktlandung_80_0', 'name': 'Punktlandung 80,0 %', 'icon': 'wallbox', 'text': 'Ladeziel auf die Nachkommastelle genau getroffen', 'tier': 'p', 'art': 'v', 'messbar': False},
 {'id': 'schnapszahl', 'name': 'Schnapszahl', 'icon': 'meter', 'text': 'Zählerstand zeigt 11111 / 22222 / 33333 …', 'tier': 's', 'art': 'v', 'messbar': False},
 {'id': 'nachteule', 'name': 'Nachteule', 'icon': 'moon', 'text': 'zwischen 3 und 4 Uhr in der Lounge', 'tier': 'b', 'art': 'v', 'messbar': True},
 {'id': 'fruehaufsteher', 'name': 'Frühaufsteher', 'icon': 'sun', 'text': 'vor Sonnenaufgang die Briefing-Seite gelesen', 'tier': 'b', 'art': 'v', 'messbar': False},
 {'id': 'perfekter_tag', 'name': 'Perfekter Tag', 'icon': 'thermo', 'text': 'alle Räume den ganzen Tag auf Soll ±0,2 °C', 'tier': 'p', 'art': 'v', 'messbar': False},
 {'id': 'hundert_prozent', 'name': 'Hundert Prozent', 'icon': 'sun', 'text': 'einen ganzen Tag 100 % Autarkie', 'tier': 'p', 'art': 'v', 'messbar': True},
 {'id': 'vollmond_lader', 'name': 'Vollmond-Lader', 'icon': 'car', 'text': 'bei Vollmond ein Auto mit Solarstrom geladen', 'tier': 's', 'art': 'v', 'messbar': False},
 {'id': 'freitag_der_13', 'name': 'Freitag, der 13.', 'icon': 'star', 'text': 'an einem Freitag dem 13. in der Lounge – ohne Pech', 'tier': 's', 'art': 'v', 'messbar': True},
 {'id': 'schnaps_datum', 'name': 'Schnaps-Datum', 'icon': 'star', 'text': 'am 11.11. oder 22.2. in der Lounge', 'tier': 'b', 'art': 'v', 'messbar': True},
 {'id': 'geduldsprobe', 'name': 'Geduldsprobe', 'icon': 'hourglass', 'text': 'zehn Minuten in der Lounge, ohne etwas anzutippen', 'tier': 'b', 'art': 'v', 'messbar': True},
 {'id': 'hundert_tage_max', 'name': 'Hundert Tage Max', 'icon': 'crown', 'text': 'hundert Tage am Stück Sponsor Max', 'tier': 'p', 'art': 'v', 'messbar': True},
 {'id': 'wetterfrosch', 'name': 'Wetterfrosch', 'icon': 'forecast', 'text': 'sieben Tage am Stück stimmte die Prognose auf ±1 °C', 'tier': 'g', 'art': 'v', 'messbar': False},
 {'id': 'retro', 'name': 'Retro', 'icon': 'gallery', 'text': 'den Konami-Code in der Lounge eingegeben (↑ ↑ ↓ ↓ ← → ← → B A)', 'tier': 's', 'art': 'e', 'messbar': True},
 {'id': 'kleiner_funke', 'name': 'Kleiner Funke', 'icon': 'star', 'text': 'das Logo siebenmal angetippt', 'tier': 'b', 'art': 'e', 'messbar': True},
 {'id': 'kronjuwelen', 'name': 'Kronjuwelen', 'icon': 'crown', 'text': 'die Krone im Konto zehnmal angetippt', 'tier': 'g', 'art': 'e', 'messbar': True},
 {'id': 'nachthimmel', 'name': 'Nachthimmel', 'icon': 'moon', 'text': 'in der Szene den Mond doppelt angetippt (nur in der Nacht-Szene)', 'tier': 'b', 'art': 'e', 'messbar': False},
 {'id': 'die_antwort', 'name': 'Die Antwort', 'icon': 'key', 'text': '„42“ in die Suche eingegeben', 'tier': 's', 'art': 'e', 'messbar': False},
 {'id': 'wunsch_frei', 'name': 'Wunsch frei', 'icon': 'star', 'text': 'eine Sternschnuppe in der Szene fünfmal erwischt', 'tier': 'g', 'art': 'e', 'messbar': False},
 {'id': 'entwickler_modus', 'name': 'Entwickler-Modus', 'icon': 'wrench', 'text': 'dreimal auf die Versionsnummer getippt (zeigt nur lustige Zahlen)', 'tier': 's', 'art': 'e', 'messbar': True},
 {'id': 'hallo_welt', 'name': 'Hallo Welt', 'icon': 'chat', 'text': '„Hallo Welt“ in den Support-Chat geschrieben', 'tier': 'b', 'art': 'e', 'messbar': True},
 {'id': 'kein_feierabend', 'name': 'Kein Feierabend', 'icon': 'lamp', 'text': 'das Licht-Symbol in der Szene dreimal an- und ausgeschaltet', 'tier': 's', 'art': 'e', 'messbar': False},
 {'id': 'alle_sechs', 'name': 'Alle sechs', 'icon': 'trophy', 'text': 'alle sechs Rang-Embleme in der Vorschau angesehen', 'tier': 'g', 'art': 'e', 'messbar': True},
 {'id': 'der_erste_hinweis', 'name': 'Der erste Hinweis', 'icon': 'moon', 'text': 'Rätsel 1 · Der Mond antwortet (nachts)', 'tier': 's', 'art': 'r1', 'messbar': True},
 {'id': 'zwei_wege', 'name': 'Zwei Wege', 'icon': 'link', 'text': 'Rätsel 1 · beide Spuren gefunden', 'tier': 'g', 'art': 'r1', 'messbar': True},
 {'id': 'nachtwache', 'name': 'Nachtwache', 'icon': 'moon', 'text': 'Rätsel 1 · gelöst', 'tier': 'p', 'art': 'r1', 'messbar': True},
 {'id': 'zeile_fuer_zeile', 'name': 'Zeile für Zeile', 'icon': 'report', 'text': 'Rätsel 2 · ersten Eintrag im Logbuch entziffert', 'tier': 's', 'art': 'r2', 'messbar': True},
 {'id': 'das_fehlende_wort', 'name': 'Das fehlende Wort', 'icon': 'key', 'text': 'Rätsel 2 · Lücke gefüllt', 'tier': 'g', 'art': 'r2', 'messbar': True},
 {'id': 'logbuch_geschlossen', 'name': 'Logbuch geschlossen', 'icon': 'report', 'text': 'Rätsel 2 · gelöst', 'tier': 'p', 'art': 'r2', 'messbar': True},
 {'id': 'karte_gezeichnet', 'name': 'Karte gezeichnet', 'icon': 'houseGarage', 'text': 'Rätsel 3 · eigene Schatzkarte erhalten', 'tier': 's', 'art': 'r3', 'messbar': True},
 {'id': 'dein_zweig', 'name': 'Dein Zweig', 'icon': 'house', 'text': 'Rätsel 3 · Zweig des Hauses abgeschlossen', 'tier': 'g', 'art': 'r3', 'messbar': True},
 {'id': 'alle_zweige', 'name': 'Alle Zweige', 'icon': 'modules', 'text': 'Rätsel 3 · alle Zweige des Hauses abgeschlossen (Zusatz-Weg)', 'tier': 'p', 'art': 'r3', 'messbar': True},
 {'id': 'schatz_im_haus', 'name': 'Schatz im Haus', 'icon': 'trophy', 'text': 'Rätsel 3 · gelöst', 'tier': 'p', 'art': 'r3', 'messbar': True},
 {'id': 'sternenkarte', 'name': 'Sternenkarte', 'icon': 'star', 'text': 'Rätsel 4 · Die Lange Reise vollendet', 'tier': 'x', 'art': 'r4', 'messbar': True},
 {'id': 'waechter_der_sterne', 'name': 'Wächter der Sterne', 'icon': 'crown', 'text': 'Rätsel 4 · ohne Hinweise und ohne Fehlversuch (nur Max)', 'tier': 'x', 'art': 'r4', 'messbar': True}]
