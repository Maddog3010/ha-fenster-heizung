# next2 · Verlauf der Schritte

Interne Schritt-Einträge des Neuaufbaus „next2“ (Plan: `docs/next2/PLAN.md`). Jeder Schritt trägt eine interne Version mit dem Zeichen x
(2026.12.3x1 …) und ist in `pakete.yml` eingebucht. Neue Schritte kommen hier oben dazu; das `CHANGELOG.md` enthält nur die
Einträge für Nutzer (Release-Notes nach `docs/Release-Notes-Vorlage.md`).

### Korrektur – Automatisch abwesend (2027.1.1n10)

- `presence.py` merkt sich je Person, seit wann sie durchgehend unterwegs ist (`_merken`, gespeichert als `weg`). `last_changed` der Ortung sprang bei jedem Ortswechsel, Ausfall und Neustart, damit begann die Wartezeit von vorn. Gleiche Korrektur in main (2026.12.2.8).

### N17a – Fehler-Check (2027.1.1n9)

- **Katalog** `kern/fehlercheck_katalog.py`: 38 allgemeine Punkte und 105 je Modul, jeder mit Bausteinen. `fehlercheck.py` führt sie aus (nur lesen, höchstens 20 Sekunden), `kern/fehlercheck_logic.py` bewertet: Das erste Glied der Kette, das nicht stimmt, ist der Fund.
- **Namen:** Texte tragen Marken wie ⟦r1⟧. Der Nutzer sieht echte Namen, im Bericht steht „Raum A“. Adressen und Zugangsdaten sind nie dabei.
- **Oberfläche** `12e8-fehlercheck.js`, Fußzeile `04b-fehlercheck-fuss.js`. Messung auf der Seite: 15 Sekunden Beobachten oder ein Tipp. Ein Tipp gilt nur dann als wirkungslos, wenn auch keine neuen Werte dazwischenkamen.
- **WS** `fenster_heizung/fehlercheck`, nur für Administratoren. Die Diagnose-Datei aus Home Assistant enthält `fehlercheck`. `PRIVACY_VERSION` ist 2.
- **Worker** Build 31: Diagnose nie mehr mitten im JSON abgeschnitten. Der Fehler steckt auch in main, beta und next.
- **Grenzen:** Ergebnis der Module wird nicht unabhängig nachgerechnet, vergangene Messwerte fehlen, Kontrast und Überlappung werden nicht gemessen.

### N16b, N16c – Modul 1: Wärme-Kern, Haus-Werte, Aufräumen (2027.1.1n6)

- **Wärme-Kern** `waermekern.py` mit `kern/ziel_logic.py`, `kern/luft_logic.py`, `kern/waerme_logic.py`: eine Ziel-Kette mit Deckel ±2 K, gleitendes Wetter, Vorlauf bis 180 Minuten, ein Minutentakt für alle Räume, Abgleich mit dem Gaszähler aus Haus › Gas.
- **Schalter** `general.kern.neu`, ab Werk aus: alte und neue Rechnung laufen mit, `waerme_get` liefert beide.
- **Haus-Werte** `raumregeln.py` (Store `raumregeln`): Der Haus-Wert liegt daneben, die Räume behalten vollständige Optionen. Ein Downgrade geht damit ohne Umzug, das Update schreibt nichts in die Räume.
- **Ersparnis** aus vermiedener Wärme minus Nachheizen; ältere Tage werden beim ersten Start einmal umgerechnet.
- **Pausen-Sensoren:** Suche nach Verwendung drei Minuten nach dem Start, im Zweifel bleibt alles.
- **Entfernt:** Kopfbild, Haus-Szene in Modul 1, alte Raumkarten, `layout.blocks`, Altformate bis 1.1, verwaiste Methoden und 142 Stilregeln.

### N16a – Modul 1 neu gegliedert, Schritt 1 und 2 (2027.1.1n6)

- Grundlage: Konzept „Modul 1 neu gegliedert“ (2. Fassung, 23.12.2026), alle elf Vorschläge angenommen.
- **Einstellungen** `12cc2-n2-fh-einstellungen.js`: ein Baustein für Blatt und Einstellungen-Seite, Modal `{type:"fh", s, r}`. Felder stehen einmal in `FHX_F`. Gesammelter Entwurf `_fhE`, gespeichert werden nur geänderte Schlüssel auf dem frisch geholten Stand. Die alten Fenster `opt`, `pset` und `my` sind entfernt, alte Reiternamen leitet `FHX_ALT` um.
- **Haus-Wert ohne neue Ablage:** der häufigste Wert der Räume. Die Ablage folgt mit N16c.
- **Seite** `12cc-n2-fenster.js`: sechs Blöcke, Raum-Blatt `{type:"fhr"}`, Sätze für den Heizplan eingebettet (`_n2Sa.eb`).
- **Fühler** `kern/fuehler_logic.py`: Grenze 3 Stunden, wächst mit den gewohnten Pausen des Fühlers bis 12 Stunden. Attribut `raumtemperatur_alt` am Modus-Sensor.
- **Fensterkontakt:** 30 Minuten Halt nach dem letzten „offen“, danach zählt er als zu.
- **Wärme** `kern/waerme_logic.py`, WS `waerme_get`: Ventil × Heizlast × Kälte, je Raum und Stunde.

### N9d – Grundriss je Raum (2027.1.1n5)

- Rückmeldung zu n4: Bild 3 im Konzept zeigt einen Grundriss auf der Raum-Seite, gebaut war nur Fläche und Richtung.
- `kern/riss_logic.py`: Umriss, Fenster, Türen, Möbel, Geräte in cm, dazu die Übernahme aus dem früheren Plan (einmal, Merker `rissda`). Die Fläche des Raums kommt aus der Zeichnung.
- `12ci2-n2-riss.js`: Karte und Editor. Geräte ohne Platz verteilt die Oberfläche selbst, Werte eines Geräts (Temperatur und Feuchte) stehen an einem Punkt.
- Der Einstellungen-Knopf der Seiten Räume, Plan und Bericht rief eine Aktion ohne `n2` auf. Der Rundgang-Test verlangt jetzt, dass jeder dieser Knöpfe etwas öffnet.

### N11b – Neue Fähigkeiten der stabilen Module 1, 2, 3, 4, 9, 16, 19 (2027.1.1n4)

- **Dienst** `kern/koennen.py`, Rechnen in `kern/koennen_logic.py`: Programme, Starte bei Sonne, Standby, Grundlast, Bereiche, Spanne, Monatsertrag, Wetter-Lage. WS `koennen_get` (alle), `koennen_act` (nur Administratoren).
- **Labs fest eingebaut:** `LAB_FEST` in `02-konstanten.js` (lx, vh, wl, dz, ld). Die Schalter bleiben in `layout.labs.on`, damit nichts umzieht; „Alle Labs aus“ lässt sie in Ruhe. Duschzeiten werden immer gelernt, vorgeheizt wird nur mit Schalter.
- **Starte bei Sonne** gilt je Gerät für einen Start: Überschuss (Einspeisung + Akku-Ladung) drei Minuten lang mindestens 70 % des üblichen Bedarfs, sonst zur Uhrzeit. Bereit-Sensor hat Vorrang, jeder Start steht unter `gs` im Protokoll.
- **Wochenplan ziehen:** gleicher Entwurf und gleiches Speichern wie bisher, 15-Minuten-Raster, zwei Punkte eines Tages nie auf derselben Zeit.
- **Plan im Fluss-Bild:** dieselbe Zeichnung `_efxNeu`, nur mit geplanten Werten. Blöcke ohne eigene Kachel stehen als Knopf darüber.
- Neue Regler, Karten und Stile: `12cj4-n2-koennen.js`, `03zy4-stile-koennen.js`.
- Offen nach dem Release: Module 8, 14 und 20.

### N13b – Optik & Handy (2027.1.1n4)

- **Leiste unten** (`12cx-n2-handy.js`, `_n2NavSync`): liegt neben `#main` und bleibt beim Neuzeichnen stehen, Attribut `n2nav` am Element. Weg beim Anpassen, im Tablet-Modus und auf der Sperrseite. „Mehr“ nutzt dieselbe Liste wie „⋯“ (`_mrMehr`). Favoriten lassen sich in der Modulauswahl ändern, weil das Karussell am Handy entfällt.
- **Tablet-Wand** (`12d2d-tablet-wand.js`, `03l2-stile-tablet-wand.js`): Einstellung `start` je Tablet mit `auto`, `wand`, `tiles`. `auto` lässt eine eigene Max-Leiste stehen. Der Zimmer-Hintergrund gilt jetzt auch im Tablet-Modus, bei „Dicht“ bleibt die Fläche einfarbig. Der Rahmen der normalen Ansicht wird auch ohne Adresse ausgeblendet.
- **Ruhebild „Haus“** wandert jede Minute ein Stück gegen Einbrennen und richtet sich nach dem Sonnenstand statt nach dem Thema.
- **Diagramme:** `glasBahn()` und `glasBalken()` in `02-konstanten.js` für alle eigenen Zeichnungen, der Baustein `sw-diagramm` macht es selbst. Balken nehmen `--sw-fuell-…`, nie die dunkleren Schriftfarben.
- **3D-Bilder:** 14 neue aus `szenen`, je 640 × 293 px und höchstens 7 KB. „Draußen“ kennt kein „Fenster auf“ und kein „heizt“.
- Gefunden und behoben: falsche Symbolnamen („energy“, „drop“) ergaben leere Kästen, ein Test prüft jetzt alle Namen.

### Doku (2027.1.1n4)

- README ohne Modul 0, Addon-Katalog und Haus-Autopilot, dafür mit Räumen, Plan, Bericht, Mitteilungen und Glas. Die Abschnitte „Neu in …“ früherer Versionen bleiben als Geschichte stehen.
- Anleitung „Neue Oberfläche“ mit 14 Kapiteln und neuen Bildern (JPEG statt PNG, 2 statt 12 MB). `Anleitung_Modul0_Haus_Grundriss.pdf` entfernt.
- Offen: Die große Bedienungsanleitung und die Anleitungen zu Modul 11 und 20 beschreiben noch 2026.12, die README weist darauf hin.

### N14, erster Teil – schneller starten (2027.1.1n4)
- `build.py` entfernt beim Bauen Leerraum und Kommentare (esbuild, Namen bleiben). `build.py --lesbar <Ordner>` schreibt dieselben Dateien lesbar; `tests/conftest.py` gibt sie Tests, die im Quelltext nachsehen.
- Gartenszene und Änderungslisten der Module liegen im Nachladepaket.
- `pack.py` legt beim Start `.gz` (und `.br`, falls brotli da ist) neben die Skripte, Home Assistant schickt sie von selbst. Gleiche Änderungszeit wie das Original, veraltete werden zuerst gelöscht. Die Dateien stehen in `.gitignore`.
- Am Desktop misst und zeichnet die unsichtbare alte Kopfleiste nichts mehr.
- panel.js gepackt 0,22 MB (vorher 0,29), Ziel 0,20 knapp verfehlt. Der Rest steckt in der Startseite selbst und in Lit.
- `test_next2_szenarien.py`: jede Seite im Musterhaus, leer, mit ausgefallenen Fühlern und mit wirren Werten auf drei Geräten.

### N11 – Ergebnisse (2027.1.1n4)
- `melden.py` (`empfaenger`, `senden`) ist der einzige Weg für Handy-Meldungen der Module; dahinter `kern/meldestelle.py` mit den Regeln aus `kern/meldung_logic.py`. Fehlt der Kern, geht die Meldung direkt raus. Ausgenommen: Support, Sponsor-Ablauf, Adventskalender, Geräte-Diagnose, NFC-Rückmeldung.
- Die Module entscheiden weiter, ob sie melden und an wen. Gespeichert werden nur Ausnahmen je Art und Handy. Der letzte Empfänger eines Alarms lässt sich nicht abschalten.
- `kern/ergebnisse.py` zählt je Stunde Kosten zum damaligen Preis und die Komfort-Note, der Hausplan meldet die Ersparnis je Block (`hausplan_logic.ersparnis`). Alles Übrige kommt aus dem Energiebuch.
- Vergleich mit dem Vorjahr nur bei mindestens 80 % gemessener Tage, sonst mit dem Vormonat; laufende Monate vergleichen gleiche Tage.
- Oberfläche `12cj3-n2-bericht.js` (Seite `be`), Einstellungen › Mitteilungen, Karte „Ziele“ und Ruhezeit-Frage auf „Heute“, Tipps auf den Seiten von Modul 1, 3 und 4.
- Tests: `test_next2_ergebnisse.py`, `tests/ha/test_ergebnisse_echt.py`.

### N10 – Hausplan (2027.1.1n4)
- `kern/hausplan_logic.py` (rein, ohne Home Assistant) rechnet in 96 Viertelstunden: Jedes Gerät bekommt nach der eingestellten Reihenfolge die Zeit, in der sein Strom am wenigsten kostet. Feste Regeln, keine KI. Ergebnis sind Blöcke mit Grund, dazu Kosten mit und ohne Plan.
- `kern/hausplan.py` sammelt die Werte, rechnet alle 15 Minuten und sofort, wenn das Auto angesteckt wird, jemand kommt oder die Prognose stark abweicht. Er schaltet nie selbst ein Relais: Modul 1, 2 und 8 fragen `heiz_delta()`, `ww()` und `auto()` und behalten alle Schutzregeln. Nur Geräte mit hinterlegtem Fernstart drückt er selbst, höchstens einmal am Tag und nur wenn bereit.
- Ersetzt `kern/ueberschuss_logic.py` und den Haus-Autopiloten. `autopilot.py` enthält nur noch den Heizplan-Assistenten. „Morgen“ nutzt weiter `plan_heute`.
- Oberfläche `12cj2-n2-hausplan.js` (Seite `pn`), Karte auf „Heute“, Tablet-Modus. Not-Aus und Freigaben über `hausplan_act`; alles außer „Not-Aus“ nur für Administratoren.
- `klima_protokoll.py`: Elektroheizer und Luftentfeuchter schreiben ins Protokoll und haben Rückwege.
- Dabei behoben: „Räume“ hatte am Handy noch die alte hohe Kopfzeile und fehlte im Tablet-Modus.
- Tests: `test_next2_hausplan.py` (vier Testtage, Browser), `tests/ha/test_hausplan_echt.py`, `tests/ha/test_protokoll_echt.py`.

### N9c – Addon-Katalog ausgebaut (2027.1.1n4)
- `addon_manager.py`, `addon_repo.py`, `addon_api.py`, `kern/manifest_logic.py`, `addon.json` und die Seite Einstellungen › Addons sind weg. Module 17, 18, 20 und 21 liegen unter `module/<id>/` (Backend) und `frontend-src/module/<id>.js` (Seite, von build.py als eigene Datei nach `frontend/lazy/` gelegt).
- `module_fest.py` startet und stoppt sie nach `modules["on"]` (Schlüssel `mu`, `li`, `abrechnung`, `saugroboter`). Fünf Fehler in zehn Minuten halten nur das eine Modul an, „Erneut starten“ steht auf seiner Seite.
- Umzug einmal beim ersten Start: lief das Addon, ist das Modul an; pausiert oder nicht installiert heißt aus. Vorher Sicherung `strom_waerme_sicherung/addons-<datum>.zip` (Stand, Speicher, Ordner), erst danach wird `strom_waerme_addons` gelöscht. Scheitert die Sicherung, bleibt alles liegen und wird beim nächsten Start wiederholt.
- Speicher heißen weiter `fenster_heizung_addon_…` und `fenster_heizung_muell`, damit keine Daten verloren gehen.
- Modul 20 erfüllt jetzt das Modul-Schema; Modul 21 steht mit `fest: true` im Register.
- Tests: `tests/ha/test_module_fest_echt.py`, `test_next2_saugroboter.py`.

### N9 – Räume (2027.1.1n4)
- `kern/raeume_logic.py` (rein) und `kern/raeume.py` führen eine Raumliste für alle Module: Name, Etage, Bereich, Größe, Richtung, Eintrag in Modul 1 und von Hand zugeordnete Geräte. Reihenfolge der Zuordnung: von Hand, Modul 1, Bereich in Home Assistant.
- Umzug einmal beim ersten Start aus Modul 1 und dem Plan (`fenster_heizung_grundriss`, davor `…_sicherheit_plan`). Der Plan liegt danach als JSON und SVG in `strom_waerme_sicherung/`. Unklares wird gefragt, bis dahin gilt die sichere Annahme (zwei Räume bleiben zwei).
- Regel R14: Module bieten über `raum.karte` ihre Karte für die Raum-Seite an (1, 4, 11, 15, 18 und Luftentfeuchter).
- `gr_ent.py` → `raum_sensoren.py`, `gr_belegung.py` → `raum_belegung.py`. Kennungen der Sensoren bleiben (`raum_<id>_<art>`).
- Weg: `grundriss.py`, `gr_bg.py`, `gr_pack.py`, `grundriss-card.js`, alle `12m*-grundriss*.js`, Plan-Teile von Modul 11 und die fünf Max-Addons. panel.js rund 52 KB kleiner.
- Löschen schaltet den Eintrag in Modul 1 nur ab (30 Tage), vorher gibt der Raum seine Thermostate frei.
- Modul 9 nennt bei Sturm und Starkregen die Räume, deren Fenster zum Wind zeigen.
- Tests: `test_next2_raeume.py` (Logik, Browser), `tests/ha/test_raeume_echt.py` (Umzug, Löschen, Zurückholen, Rechte im echten Home Assistant).

### N13a+ – Haus nach Wetter, neues Logo (2027.1.1n4)
- 24 Bilder `img/glas/w-<art>-<tag|nacht>[-ohne].webp` (zusammen 381 KB, geladen wird je eins). `_glasWetter()` bestimmt die Art aus Wetterquelle, Böen ab 50 km/h, Warnungen aus Modul 9 und liegendem Schnee (sechs Stunden bis 1 °C).
- Regen, Flocken, Blätter und Blitz sind Kacheln in `03zz-stile-glas.js`, bewegt nur per `transform`. Still bei „Ruhig“, dichtem Glas und reduzierter Bewegung.
- Karte „Vor der Tür“ in Modul 9. Tablet-Wand und Ruhebildschirm folgen in N13b.
- Logo als Vektor in `docs/next2/logo/logo.svg`; Panel, Musik-Backend, `brand/`, Banner und Sponsor-Bilder erneuert. Das Hauptbanner bekommt in N15 noch neue Bildschirmfotos.

### N13a – Glas-Grundlage (2027.1.1n4)
- Werte in `tokens.ts` (`--sw-glas-…`, `--sw-blatt`, `--sw-fuell-…` für Flächen in Diagrammen); Scheibe, Taste, Haupttaste, Mulde und Blatt in `bausteine/gemeinsam.ts`; Zuordnung für die bisherigen Klassen in `03zz-stile-glas.js` (steht am Ende der Stile).
- `12cy4-n2-glas.js`: Zimmer (vier WebP, dazu zwei Häuser ohne Solar, zusammen unter 220 KB, erst nach dem Start), Haus im Kopf, Durchsicht je Gerät. Automatik: wenig Speicher, schwaches Android oder Ruckeln beim ersten Scrollen führen zu dichten Karten.
- `_gxLib` neu: ein Zeichenweg für alle 107 Symbole (Form, Milchglas, Zeichen) mit Zuständen aus, Alarm, Füllstand; panel.js etwa 10 KB kleiner. Unter 24 px ohne Weichzeichner.
- Schrift in Leuchtfarben läuft im Hellen über `--t-…`; fest eingetragene Farben am Element werden mit abgedeckt.
- `position:fixed` in Karten: Karten mit Garten-Werkzeugleiste und Vollbild verzichten auf den Weichzeichner, sonst säße die Leiste an der Karte fest.
- Tests: `test_next2_glas.py`, Kontrast-Messung `tests/ui/kontrast.py` über 26 Seiten hell und dunkel, Referenzbilder erneuert. `frontend-src/kern_neu.sh` misst die Start-Liste neu, ohne Handeinträge zu verlieren.
- Startzeit: abwechselnd gemessen rund 20 ms mehr am Rechner, 7–15 % bei vierfach gedrosseltem Prozessor. Aufgabe für N14.

### N8 – Einstellen in Sätzen (2027.1.1n4)
- `kern/saetze_logic.py` beschreibt je Modul die Sätze (Text und Felder mit Pfad in den Einstellungen), Vorlagen, Prüfungen und Folgen; `kern/saetze.py` liest, speichert mit Konfliktprüfung und merkt sich Änderungen für „Rückgängig“ und „Regeln“.
- `kern/profil.py`: Ein Haus-Profil liegt über den Einstellungen und schreibt nie in sie. Module fragen es beim Rechnen (`ww()`, `ev()`, `heiz_delta()`, `gast_wie()`).
- Oberfläche: `12cy2-n2-saetze.js` (Blatt, Fühler-Auswahl), `12cy3-n2-profile.js` (Haus-Profile, Regeln). Fehlt der Dienst, öffnen sich die bisherigen Felder.
- Abweichung von der Vorschau: Folgen nennen nur geschätzte Wärme (kWh) oder Heizenergie (%), keine Euro und keine Duschen. Der wöchentliche Legionellenschutz läuft auch im Urlaub weiter, dazu einmal am Rückkehrtag.
- Tests: `tests/test_next2_saetze.py` (Logik, Browser), `tests/ha/test_saetze_echt.py` (jedes Feld und jede Vorlage im echten Home Assistant).
- Behoben: `select.py` verhinderte das Entladen eines Raums.

### N7 – Warum & Rückgängig (2027.1.1n4)
- Kern-Dienst `kern/protokoll.py` mit Logik in `kern/protokoll_logic.py`: Zeit, Modul, Gruppe, Gründe mit Soll und Ist, Rückweg, gültig bis. 30 Tage, höchstens 2.000 Einträge (Speicher `protokoll`), Abo „protokoll“ für heute, `protokoll_get` für den Verlauf (alle), `protokoll_zurueck` (nur Administratoren).
- Modul 1 (`heizung_protokoll.py`): Fenster-Pause, Heizplan, Präsenz, Wetter, Absenkung. Modul 2 (`wasser_protokoll.py`): Soll und Heizstab. Modul 8 (`wallbox_protokoll.py`): Start und Stopp; das alte Wallbox-Protokoll wird einmalig übernommen.
- Zurücknehmen bleibt nach einem Neustart erhalten: Raum (`weiter`, `halten`), Warmwasser (`halten`, `stab_aus_bis`, `stab_an_bis`), Anwesenheit (`lassen`), Wallbox (aus dem Protokoll). „Wieder automatisch“ beendet es vorzeitig.
- Oberfläche `12cy-n2-protokoll.js`: Karte „Heute entschieden“ (Start, Module 1, 2, 8), Blatt „Warum?“, Verlauf. Die Liste „Warum gerade so?“ von Modul 8 steht jetzt eingeklappt als „Wallbox-Protokoll“, die Zeitleiste je Raum bleibt.
- Beim Test im echten Home Assistant gefunden und behoben: Räume starten gleichzeitig; Module meldeten ihre Rückwege, bevor das Protokoll bereit war.
- Fehler aus n3: E-Auto-Reiter am Handy als vier gleich breite Felder, Einstellungen-Knopf oben rechts (alle Module); Akku-Hinweise je Gerät nur einmal.
- Regel R13 im Modul-Schema. Tests: `test_next2_protokoll.py`, `tests/ha/test_protokoll_echt.py`, vier neue in `test_akku_hinweise.py`.

### N6.7c – Nachbesserung 2: Handy (2027.1.1n3)
- „Fertig“ beim Anpassen: Der Handy-Kopf blendet seine Knöpfe aus und zeigt sie unter „⋯“, „Fertig“ fehlte dort. Jetzt feste Leiste unten (`_n2EdFuss`) auf allen Seiten mit „Anpassen“.
- Suche: begann bei 0 px und lag damit unter der iPhone-Statusleiste. Jetzt Abstand nach `safe-area-inset-top`; die Höhe folgt am Handy dem sichtbaren Bereich (`visualViewport`), damit Treffer nicht hinter der Tastatur liegen.
- Modulseiten der Schablone hatten am Handy keinen Weg in ein anderes Modul (Karussell seit H3 nur auf der Startseite). Der Titel öffnet jetzt die Auswahl (`_n2MwModal`). Die Leiste unten kommt mit N13.
- „⋯“ öffnete sich nach dem Scrollen oberhalb des Bildschirms; die Fläche klebt jetzt unter dem Kopf.
- Neuer Test `test_next2_handy.py`: iPhone mit 59/34 px Rand.

### N6.7b – Hotfix 2026.12.2.7 übernommen (2027.1.1n2)
- Aus `main` (Tag 2026.12.2.7, Commit 155ad7bd): Der Hinweis auf fehlende Messräume erklärt unter jedem Knopf, was er bewirkt; „Nicht jetzt“ heißt „Später“, neu „Nicht mehr fragen“ (Backend `fenster_heizung/mess_rescue_ignore`, gespeichert in `fenster_heizung_mess_ignore`).
- Übernommen in `api.py`, `03-stile.js` und `05b-messraum.js`; Konflikte nur dort, wo next2 schon weiter war (Importe, Stilblock der Lounge). Neuer Test `test_messraum_hinweis.py`.

### N6.7a – Modul-Schema mit Prüfskript (2027.1.1n2)
- Jedes Modul ist nach demselben Schema gebaut: 12 Regeln in `docs/next2/MODUL_SCHEMA.md` (Steckbrief, Farbe, Version, Register, eigene Datei, Namen, Schablone, Bilanz, Leerzustand, Einstellungen, Symbole, Test).
- Neues Modulregister `N2_MODULE` (`12c0-n2-modulregister.js`, eine Zeile je Modul). `_n2Sync` liest es statt zweier fester Modullisten und einer Titel-Tabelle (`_n2InSchablone`, Titel im schmalen Handy-Kopf). Neue Module mit `direkt: true` werden ohne alte Ansicht direkt aus dem Register gezeichnet (`_n2Direkt`). Bausteine `_n2SchabloneAn`, `_n2Kopf`, `_n2Leer`.
- `.github/scripts/modul_pruefen.py` prüft die Regeln: beim Bauen als Warnung, in `build.py --check` (vor jedem Push) und im Test als Fehler, mit Hinweis, was zu tun ist. Ausnahmen nur für den Bestand (Start; Lüftung, Rollläden, Wärmepumpe und Pool auf der gemeinsamen Entwurfsseite), höchstens fünf.
- `frontend-src/neues_modul.py <id> <nr> "<Name>"` legt ein Modul nach dem Schema an (Teil-Datei, Test, Steckbrief, Version, Farbe, Register, gemeinsames Blatt) und prüft es. Von Hand geprüft mit einem Beispielmodul: Leerzustand, Einstellungen-Knopf und iPhone laufen.
- Bestand angeglichen: Müll, Licht und Musik in eigenen Dateien (`12cx-n2-muell.js`, `12cy-n2-licht.js`, `12cz-n2-musik.js`, Garten bleibt in `12co-n2-garten.js`); Stromtarif heißt jetzt `_n2DtAn`/`_n2DtPage`; Solar und Haus testen auch das iPhone.
- Neuer Test `test_next2_modulschema.py`: Repo nach Schema, Register und Steckbrief, `_n2Sync` ohne feste Listen, `neues_modul.py` in einer Wegwerf-Kopie, Prüfskript findet Abweichungen, `build.py --check`, Doku.

### N6.7 – Nachbesserung 1: Scrollen und Einstellungen-Blatt (2027.1.1n2)
- Fehler aus dem ersten Test (iPad-Videos): Die Seite sprang beim Aktualisieren nach oben, fast auf jeder Modulseite. Ursache: Beim Neuaufbau sind die Lit-Bausteine (`<sw-modulseite>` …) einen Augenblick leer, die Seite wurde kurz so niedrig wie der Bildschirm, Safari setzte die Position auf 0, und das Zurückscrollen kam zu früh. Nachgestellt mit WebKit und Chromium: vorher sprangen 16 von 19 Seiten, jetzt keine. Jetzt hält `#main` seine Höhe, bis alle Bausteine gezeichnet sind (`_n2Halt`, Sicherheitsnetz 1,5 s).
- Das Einstellungen-Blatt flackerte: Blätter mit Live-Inhalt (E-Auto) wurden bei jedem neuen Sensorwert neu aufgebaut, und jedes Mal lief das Einblenden (Deckkraft 30 % → 100 %) neu. Jetzt blendet sich ein offenes Blatt beim Neuzeichnen nicht noch einmal ein, und die Reiter im Kopf entstehen nur einmal.
- Gleicher Inhalt bleibt stehen (`_n2Gleich` an `#main` und `#modal`): Ergibt ein Neuzeichnen denselben Inhalt (bis auf die Kennungen der Farbverläufe), bleibt der alte stehen. Nach Tippen oder Klicken (800 ms) wird immer neu gebaut, damit Abbrechen und Verwerfen Eingaben zurücksetzen. Gemessen: alle 20 Seiten im Musterhaus liefern ohne neue Werte denselben Inhalt.
- Der ResizeObserver des Panels merkt sich die Breite: Bisher zeichnete jede Höhenänderung die ganze Seite neu (beim Grundriss bis zu 39-mal in 1,5 s).
- Testumgebung: Ist WebKit installiert, laden die Testseiten das Methoden-Paket vorab (WebKit leitet synchrone Anfragen nicht über `route`). Neuer Test `test_next2_ruhig.py`: Position auf allen Seiten (iPad in Chromium und WebKit, iPhone), E-Auto mit Wallbox-Abfrage, gleicher Inhalt bleibt, nach Klick neu, Blatt ohne erneutes Einblenden.

### N6.6 – Erste Vorabversion vorbereitet (2027.1.1n1)
- Version **2027.1.1n1** (Jahr.Monat.Release: das erste Update 2027 ist die neue Oberfläche; `n1` = erste Vorabversion im Next-Kanal, nur Sponsor Max). Update-Prüfung, Sperre und Versionsvergleich verstehen das Schema ohne Änderung.
- `manifest.json`, Oberfläche (`FE_VER`), `pakete.yml`, Release-Notes und `CHANGELOG.md` tragen 2027.1.1n1; der Eintrag steht jetzt als `## [2027.1.1n1] - 2026-12-21` ganz oben im CHANGELOG.
- Abgleich vor dem Release: `next` ist bis 2026.12.3n52 vollständig enthalten (volle Git-Geschichte geprüft), damit auch alle Hotfixes von `main` (2026.12.2.1–.6) und die Änderungen von `beta` (bis 2026.12.3b10). Die „34 nicht eingebuchten Commits“ auf next sind nur eine Lücke im Katalog, kein fehlender Inhalt.
- Wer bisher die Next-Version 2026.12.3n52 nutzt, bekommt 2027.1.1n1 als Update angeboten.
- Erschienen: Release 2027.1.1n1 am 21.12.2026 (Tag auf 645090c, Ziel `next2`, Pre-Release). Ab jetzt: Abnahme H5 – Rückmeldungen aus dem echten Test gehen in N6.7.

### N6.5 – Doku: Release-Notes, CHANGELOG, README, Anleitung (2026.12.3x56)
- Release-Notes der ersten Vorabversion nach `docs/Release-Notes-Vorlage.md` in `docs/next2/RELEASE_NOTES_VORAB.md` (Versionsnummer folgt in N6.6); derselbe Eintrag steht oben im `CHANGELOG.md`.
- Die Bau-Schritte N0.1 bis N6.4b stehen jetzt hier in `docs/next2/VERLAUF.md`; das CHANGELOG verweist darauf und bleibt für Nutzer lesbar. Neue Schritte kommen ab jetzt hierher.
- README: neuer Abschnitt „Neue Oberfläche (Vorabversion)“ mit Bildern, Unterkapitel in „Bedienung“, Kanal „Next“ unter „Versionen und Updates“, drei neue Fragen, Entwickler-Teil zu `frontend-next2`, Nachladen und Tests.
- Neue Anleitung `docs/Bedienungsanleitung_Neue_Oberflaeche.pdf` (12 Seiten, 11 Kapitel) aus `docs/next2/anleitung/anleitung.html`; Bilder aus dem Musterhaus mit `docs/next2/anleitung/bilder.py`, PDF mit `docs/next2/anleitung/pdf.py`.
- Neuer Test `test_next2_doku.py`: Release-Notes nach Vorlage (Reihenfolge, Punkte, genau acht Neuerungen für die Update-Anzeige), CHANGELOG mit Verweis, README-Links, Anleitung und Bilder.

### N6.4b – Leistung: Neuzeichnen nur bei Änderung, Nachladen in Häppchen (2026.12.3x55)
- Home Assistant meldet jede Änderung irgendeines Sensors – bisher baute das jedes Mal die ganze Seite neu. Jetzt merkt sich jedes Zeichnen, welche Sensoren es gelesen hat; neu gezeichnet wird nur, wenn sich einer davon ändert, ein Sensor hinzukommt oder wegfällt, oder sich Benutzer, Thema, Sprache oder die Register ändern. Sicherheitsnetz: spätestens nach 30 Sekunden wird trotzdem neu gezeichnet. Liest eine Seite gar keinen Sensor, wird wie bisher immer neu gezeichnet.
- Suchen über alle Sensoren (Akkus für die Hinweise, Rauch- und Wassermelder) werden gemerkt, bis sich die Liste der Sensoren ändert (höchstens 30 s); danach zählen nur die Treffer.
- Ergebnis: Ändert sich ein Sensor, den die Seite nicht zeigt, kostet das etwa 0 ms statt bisher 10 ms (auf langsamer CPU 57–85 ms).
- Das Nachladepaket besteht aus sechs Häppchen (Stile und fünf Methoden-Teile), die nacheinander im Leerlauf laufen. Wird vorher eine Methode gebraucht, laufen die übrigen sofort. Längste Blockade nach dem Start auf langsamer CPU 436 → 219 ms, normal 110 → 0 ms.
- Testumgebung wie Home Assistant: Benutzer, Thema und Register bleiben dasselbe Objekt, solange sie sich nicht ändern.
- Neuer Test `test_next2_neuzeichnen.py`: angezeigte Werte ziehen nach, fremde Sensoren bauen nicht neu, neue Sensoren, Thema, Benutzer und Sicherheitsnetz, Häppchen.

### N6.4a – Tests: schneller und mit Musterhaus-Rundgang (2026.12.3x54)
- Die Oberfläche setzt am Ende des Starts `_geladen`. Die Testseiten warten genau darauf statt fest 1,5 Sekunden: Die volle Testsuite braucht etwa 13 statt 19 Minuten.
- Neu: Musterhaus für Tests (`tests/ui/musterhaus.py`), zusammengesetzt aus den Testdaten der Modul-Tests – Räume, Solar, Akku, Wallbox, Geräte, Wetter, Warmwasser, Melder, Garten und mehr.
- Neuer Test `test_next2_rundgang.py`: öffnet im Musterhaus jedes Modul, klickt jeden Reiter, öffnet jedes Einstellungen-Blatt mit seinen Reitern und Abschnitten, geht durch alle Tablet-Wände und „Anpassen“ – hell und dunkel, iMac und iPhone. Es darf kein Fehler auftreten.
- Testdaten an die Form des Backends angeglichen (Geräte haben immer eine `notify`-Liste).
- Abdeckung: Methoden, die in keinem Test laufen, 1466 → 1344 (vor allem Tablet-Wände und Einstellungen-Blätter). Messung mit `SW_COVER=<Datei>`.
- Leistungsbericht (Stand x53): Start bis erstes Bild 0,29–0,41 s (vor N6.1: 0,98 s), auf langsamer CPU 1,5 s (vorher 3,6 s).

### N6.3 – Helles Thema und Barrierefreiheit (2026.12.3x53)
- Geprüft: 12 Seiten (Start, Fenster & Heizung, Energie, Geräte, E-Auto, Hausfluss, Haus, Solar, Wetter, Warmwasser, Sicherheit, Einstellungen) auf iMac, iPad und iPhone, je hell und dunkel.
- Kontrast 4,5 : 1: Im hellen Thema haben Links und Texte in Akzentfarbe (Einrichten, Fehler melden, Wetter-Stufen, „für alle“, Zähler) ein dunkleres Türkis, Orange oder Blau. Die Zustandsfarben (`--z-ok`, `--z-act`) gelten jetzt auch für das helle Thema von Home Assistant. Leise Texte der Seitenleiste und der Suche („Favoriten“, „Strg K“) sind in beiden Themen kräftiger; „N“ am Logo und der Zähler an der Glocke haben eine lesbare Schriftfarbe; Akzentknöpfe im hellen Thema ein dunkleres Türkis.
- E-Auto, „Ladevorgang eintragen“: Die Eingabefelder waren im hellen Thema schwarz mit dunkler Schrift – jetzt hell.
- Tastatur: Jedes Bedienelement zeigt beim Durchtabben einen sichtbaren Rahmen. Die Kennzahlen auf „Heute“ sind per Tab erreichbar und öffnen mit Enter oder Leertaste.
- Farbige Status-Punkte neben einem Text sind als Zierde markiert (Vorleser überspringen sie); der Zustand steht immer auch als Wort da.
- `kern_messen.py` bricht jetzt ab, statt eine unvollständige Liste zu schreiben, wenn der Start das Nachladepaket braucht (z. B. weil `panel.js` älter als die Versionsnummer ist).
- Neuer Test `test_next2_barrierefrei.py` (Prüfungen in `tests/ui/barriere.py`): Kontrast inkl. Eingabefelder, Tastatur, „nur Farbe“ und sichtbarer Fokus auf allen 12 Seiten.

### N6.2b – Start verschlankt: unter 0,3 MB (2026.12.3x52)
- Die Symbol-Bibliothek ist geteilt: Die 31 Symbole, die der Start zeigt, stehen in `panel.js`, die übrigen rund 70 in der neuen Methode `_gxLibRest` im Nachladepaket. Der Build teilt sie selbst (`frontend-src/gx_teilen.mjs`, Liste `kern-symbole.json` von `kern_messen.py`). Wird früher ein ausgelagertes Symbol gebraucht, holt die Oberfläche das Paket sofort; unbekannte Namen holen es nicht.
- Der Punkt „Store hat etwas zu tun“ erscheint jetzt, sobald das Paket da ist (ein bis zwei Sekunden nach dem Start). Nach dem Laden des Pakets zeichnet die Seite einmal neu.
- `kern_messen.py` zählt nur noch Aufrufe bis zum Laden des Pakets. Vorher landeten auch spätere Aufrufe (Tablet) im Kern. Kern: 289 statt 343 Methoden.
- Start gesamt: `panel.js` 0,99 MB roh, **287 KB gepackt** (vor N6.1: 1,50 MB). Ziel ≤ 0,3 MB erreicht.

### N6.2a – Altcode: „Wie bisher“-Schalter entfernt (2026.12.3x51)
- Entfernt: die Wahl „Wie bisher“ bzw. „Klassisch“ bei Startseite (Optik und Startseite klassisch), Solar, E-Auto-Wallbox, Hausfluss („Alte Symbole behalten“), Grundriss, Geräte („Karten wie bisher“), Energie („Kacheln“ und „Energiefluss wie bisher“) und Tablet-Aufbau („Leiste unten“). Wer einen dieser Schalter an hatte, sieht jetzt die neue Optik.
- Die Funktionen hängen nicht mehr an der Next-Version (`vnext`): Modul-Rad, Kopf-Szene und neue Köpfe gelten in jeder Version, auch nach dem ersten Release. `vnext` bleibt nur für die Versionserkennung.
- 59 Methoden gelöscht (Schalter-Abfragen und alles, was danach keinen Aufrufer mehr hatte); `_s2On()` bleibt als Schnittstelle für die Addons (Müll, Licht, Abrechnung, Saugroboter).
- Hausfluss: die Wahl „Bewegung auf den Linien“ heißt jetzt „Punkte“ / „Teilchen“.
- Neu im Werkzeugkasten: `frontend-src/vereinfachen.mjs` faltet feste Bedingungen; `SW_COVER=<Datei>` beim Testlauf schreibt mit, welche Methoden laufen.
- Größe: Methoden-Paket 4,08 → 4,00 MB (gepackt −23 KB), Start unverändert 0,32 MB. Die betroffenen Seiten sind vorher und nachher pixelgleich.

### N6.1c – Nachladen: Stile im Paket, Neuladen nach Update (2026.12.3x50)
- Die Stile stehen jetzt im Methoden-Paket. `panel.js` bringt nur die 314 Regeln mit, die die Startseite braucht (`frontend-src/kern-stile.json`, ebenfalls von `kern_messen.py` gemessen). Sobald das Paket da ist, werden die Stile ergänzt. Die Startseite sieht vorher und nachher pixelgleich aus.
- Neu: Findet eine offene Seite nach einem Update ihr altes Nachladepaket nicht mehr, lädt sie einmal von selbst neu (nie mitten in einer Eingabe).
- Start gesamt: `panel.js` 1,10 MB roh, 0,32 MB gepackt (vor N6.1: 5,69 MB / 1,50 MB). Das Ziel 0,2 MB folgt mit der schlankeren Startseite in N6.2.

### N6.1b – Nachladen: Methoden-Paket (2026.12.3x49)
- Die Oberfläche startet jetzt mit nur den Methoden, die beim Start laufen (353 von 2799, Liste in `frontend-src/kern-methoden.json`). Alle anderen stehen im Nachladepaket `lazy/methoden.<Hash>.js` und werden kurz nach dem Start im Leerlauf geladen.
- Sicherheitsnetz: Ruft der Code früher eine noch nicht geladene Methode auf, holt ein Platzhalter das Paket sofort und führt die Methode aus. Die Seite zeigt nie einen Fehler; schlägt das Laden ganz fehl, kommt die Meldung „Nachladen fehlgeschlagen“.
- `panel.js` sinkt von 5,10 MB auf 1,68 MB (gepackt 1,43 MB auf 0,43 MB). Das Nachladepaket hat 3,4 MB (gepackt 1,0 MB).
- Neu im Build: `zerlegen.mjs` (TypeScript-Parser) zerlegt die Klasse; `kern_messen.py` misst die Startmethoden im Browser. Neue Tests prüfen, dass keine Methode verloren geht oder doppelt vorkommt.
- Hinweis: Das Paket wird mit `eval` im Bereich von `panel.js` ausgeführt, damit die Methoden alle Hilfsfunktionen sehen. Home Assistant setzt dafür keine Sperre (CSP).

### N6.1a – Nachladen: Tablet-Teile als eigene Datei (2026.12.3x48)
- Neu: Nachladepakete. Die Tablet-Bilder und -Stile (590 KB, gepackt 63 KB) stehen nicht mehr in `panel.js`, sondern in `frontend/lazy/tablet.<Hash>.js` und werden nur geladen, wenn der Tablet-Modus an ist. Der Hash im Dateinamen sorgt dafür, dass nach einem Update immer die passende Datei kommt.
- `build.py` erzeugt die Pakete und die Namensliste (`01a-nachladen-liste.js`); `--check` prüft beides und meldet alte Dateien.
- Schlägt das Laden fehl, versucht die Oberfläche es nach fünf Sekunden erneut.
- `panel.js` sinkt von 5,69 MB auf 5,10 MB (gepackt 1,50 auf 1,43 MB). Der große Rest sind die Modul-Methoden; sie folgen in N6.1b.

### N5.6 – Einrichtungsassistent mit den neuen Bausteinen (2026.12.3x47)
- Assistent, Schritt 5: oben das wachsende Fluss-Bild aus den gewählten Sensoren (Solar, Netz, Akku, Haus), aktualisiert alle drei Sekunden.
- Neu: Satz zur Vorzeichen-Prüfung („Gerade 1,25 kW Einspeisung …“) und Hinweis „N Module warten auf Quellen“ schon im Assistenten.
- Strompreis und Einspeisevergütung stehen als Zeilen „aus Haus“; „Preise hier ändern“ klappt die Felder auf, der Entwurf bleibt erhalten.
- Sensor-Vorschläge (N5.4) greifen im Assistenten für Netz und Ladestand. Raum-Schritte (Fenster, Thermostate) folgen nicht.

### N5.5 – Einrichtung II: Fluss-Bild, Vorzeichen live, Module (2026.12.3x46)
- Haus › Energiequellen zeigt oben ein Fluss-Bild, das mit jeder gewählten Quelle wächst (Solar, Netz, Akku, Haus); fehlende Quellen stehen gestrichelt mit „fehlt“ da, die Pfeile laufen in Stromrichtung.
- Die Vorzeichen-Prüfung für Netz und Batterie und das Bild aktualisieren sich alle drei Sekunden, ohne die Auswahlfelder darunter neu zu zeichnen.
- Neu: „Module mit diesen Quellen“ (Modul 3, 4, 8, 13, 16, 19) mit Schalter, Status „läuft“, „wartet auf: …“ oder „bereit zum Einschalten“ und dem Hinweis „N Module warten auf Quellen“.

### N5.4 – Einrichtung I: Sensor-Vorschläge je Rolle (2026.12.3x45)
- Für Solar, zweite Anlage, Netz, Hausverbrauch, Batterie, Ladestand, Außentemperatur und Wind gibt es einen Steckbrief aus Einheit, Geräteklasse, Name und bekannten Integrationen (zum Beispiel Fronius, Shelly, Zendure, Ecowitt, Netatmo).
- Unter jedem noch leeren Auswahlfeld steht ein Vorschlag mit Sicherheit: „Sicher“, „Zwei Kandidaten“ (Knopf je Kandidat) oder „Bitte prüfen“; „Übernehmen“ trägt den Sensor ein. Ohne Treffer im Namen oder bei der Integration gibt es bewusst keinen Vorschlag.
- Die Sensorsuche zeigt dieselbe Einschätzung im Reiter „Vorschläge“. Wirkt in Haus › Energiequellen, den Batteriefeldern, im Assistenten und in der Wetterquelle.

### N5.3 – Einstellungen am Ort (2026.12.3x44)
- Jedes Modul der Schablone hat jetzt ein Einstellungen-Blatt. Lüftung, Rollläden, Wärmepumpe, Pool, Batterie und Wartung (auch Garten und Musik) bekommen den Knopf im Seitenkopf und öffnen das gemeinsame Modul-Blatt: Status, Ein/Aus und die Haus-Werte, die das Modul nutzt.
- Einstellungen › Module öffnet für diese Module genau dasselbe Blatt, statt nur zu melden, dass es noch keine Einstellungen gibt. Module mit eigenen Einstellungen behalten ihr Blatt; Menü und Modul öffnen dort schon dasselbe.

### N5.2 – Haus-Werte an einem Ort (2026.12.3x43)
- Module zeigen für Werte, die dem ganzen Haus gehören, keine zweite Auswahl mehr, sondern die Zeile „aus Haus“ mit dem aktuellen Wert und dem Knopf „Im Haus ändern“.
- Sicherheit › Abfahrt › Frost-Hinweis nimmt die Außentemperatur aus Haus › Wetterquelle (auch die Tablet-Warnungen); Modul 3 zeigt die Einspeisevergütung aus Haus › Preise (ein schon gespeicherter eigener Wert bleibt sichtbar und gültig); der Hinweis in Modul 1 führt direkt zu Haus › Energiequellen.
- Der Einrichtungsassistent folgt mit N5.4.

### N5.1 – Einstellungen je Benutzer (2026.12.3x42)
- Deine Ansichten und Favoriten (Raumkarten-Ansicht, Zeitraum, Favoriten, Reiter, Größen) werden jetzt je Benutzer im Server gespeichert und auf allen deinen Geräten gleich gehalten. Geräte-Dinge (Tablet-Wand, Update-Hinweise) bleiben im Browser.
- Neuer Speicher `n2_user` mit den Befehlen `n2_user_get` und `n2_user_set`; beim ersten Start werden die Werte des Browsers übernommen, danach gilt der Server.
- Einstellungen → Darstellung: Karte „Deine Einstellungen“ mit „Jetzt abgleichen“; neue Kennzeichnung 👤 „für dich, alle Geräte“.

### N4.16 – Seiten außerhalb der Module in der Schablone (2026.12.3x41)
- Store, Labs, Personen & Standort und Sponsor-Lounge bekommen die Seitenhülle: Kopf mit Lage-Satz und Bilanz (Store: Dienste, Verbunden, Noch offen; Labs: Funktionen, Eingeschaltet, Nur Anzeige, Schaltet Geräte; Personen: Personen, Zu Hause, Unterwegs, iCloud). Inhalt und Knöpfe der Kopfzeile (Fertig, Anzeige) bleiben wie bisher.
- Das Max-Cockpit hat keine eigene Seite: Es steckt als Reiter in der Lounge und in der Tablet-Wand. Tablet-Wand und „Optik: wie bisher“ unverändert.

### N4.15 – Addon-Vertrag der Schablone, Saugroboter (21) und Musik (23) (2026.12.3x40)
- Neuer Vertrag: Ein Addon liefert `schablone(p, m)` (Lage-Satz, Bilanz, Hauptbild, optional Umschalter, Verbunden, Hinweis, Einstellungen), die Hülle zeichnet der Host; die Einstellungen des Addons öffnen im gemeinsamen Blatt. Vorlage für künftige Addons: `addons/VORLAGE.md`.
- Saugroboter (Addon Build 4) nutzt den Vertrag: Bilanz Sauber, Roboter, Fahrten, Fläche; Jetzt/Woche/Wartung oben.
- Musik (23) ist neben dem Tablet-Modus jetzt auch eine Seite der Schablone (Musik-Kern, Lautsprecher, AirPlay, Stand; Link ins Musik-Backend). Tablet-Wand unverändert.

### N4.14 – Garten (10), Müllabfuhr (17) und Licht & Lampen (18) in der Schablone (2026.12.3x39)
- Garten: Kopf mit Lage-Satz, Bilanz (Bausteine, Fläche, Zonen, Leitungen), die 3D-Ansicht als Hauptbild. „Bearbeiten“ bleibt eine Werkzeugseite.
- Müllabfuhr (Addon Build 8): Bilanz aus nächster Abholung, Tonnen, draußen und Erinnerung; Einstellungen im gemeinsamen Blatt. Licht (Addon Build 13): Bilanz Lampen an, Räume, Heute, Hinweise; Ansichtsschalter Räume/Liste/Grundriss im Kopf, Einstellungen im Blatt.
- Tablet-Wand und „Optik: wie bisher“ unverändert.

### N4.13 – Lüftung (5), Rollläden (6), Wärmepumpe (7) und Pool & Sauna (12) in der Schablone (2026.12.3x38)
- Alle vier („In Entwicklung“) teilen eine Schablonen-Seite: Kopf mit Lage-Satz aus den echten Werten, Bilanz (Lüftung: Räume, Mit Sensor, Feuchteste, Schimmelrisiko; Rollläden: Sonnenhöhe, Richtung, Draußen, Luftfeuchte; Wärmepumpe: Außentemperatur, Luftfeuchte, Abtauen, Laufzeit; Pool: PV-Überschuss, Strompreis, Außentemperatur, Pumpe).
- „Jetzt“ ist das Hauptbild, die Entwürfe stehen als Reiter in den Details; „Verbunden mit“ und ein Hinweis in der Seitenspalte. Es wird nichts geschaltet. Tablet-Wand und „Optik: wie bisher“ unverändert.

### N4.12 – Sicherheit (Modul 11) und Wartung (Modul 15) in der Schablone (2026.12.3x37)
- Sicherheit: Kopf mit Lage-Satz (Alarm, Hinweise oder alles in Ordnung); Bilanz: Alarme, Melder, Batterien, Prüfung. Die Reiter Übersicht, Melder, Grundriss und Wartung bleiben das Hauptbild. Die Einstellungen (früher ein Reiter) öffnen im gemeinsamen Blatt.
- Wartung: Kopf mit Lage-Satz; Bilanz: Fällig, Bald, Im Plan, Kosten des Jahres. Die Terminliste mit Erledigt-Knöpfen ist das Hauptbild, die Entwürfe stehen als Reiter in den Details. Bleibt „In Entwicklung“.
- Tablet-Wand und „Optik: wie bisher“ unverändert.

### N4.11 – Batterie (Modul 13) und Abrechnungen (Modul 20) in der Schablone (2026.12.3x36)
- Batterie: Kopf mit Lage-Satz, Bilanz (Ladestand, PV-Überschuss, Untergrenze, Betriebsart), „Speicher jetzt“ und Betriebsarten als Hauptbild; die Entwürfe (Überblick bis Fahrplan) als Reiter in den Details. Bleibt „In Entwicklung“, geschaltet wird nichts.
- Abrechnungen: Das Addon (1.7 Build 2) nutzt die Hülle der Schablone: Bilanz aus Ergebnis, Verträge, Zähler, nächster Termin; die sieben Reiter als Hauptbild; Aktionen oben, „Verbunden mit“ an der Seite. Einstellungen öffnen im gemeinsamen Blatt. Tablet-Wand und „Optik: wie bisher“ unverändert.

### N4.10 – Haus & Grundriss (Modul 0) in der Schablone (2026.12.3x35)
- Kopf mit Lage-Satz („2 Etagen · 7 Räume · 2 Melder und 2 Lampen im Plan – genutzt von …“); Bilanz: Etagen, Räume (mit Hinweis „ohne Bereich“), Melder, Lampen. Etagen-Schalter und „Grundriss bearbeiten“ stehen oben.
- Hauptbild: der Plan mit Ebenen, Stil, Maßen, Suche und Zoom, bei breiten Bildschirmen über die ganze Breite; darunter Räume und Ebenen. Die alten Reiter und der alte Kopf entfallen.
- Einstellungen sowie „Sichern & Einlesen“ öffnen im gemeinsamen Blatt (zwei Reiter). Der Baukasten bleibt eine Werkzeugseite; Tablet-Wand und „Optik: wie bisher“ unverändert.

### N4.9 – Solar-Prognose (Modul 16) in der Schablone (2026.12.3x34)
- Kopf mit Lage-Satz („Heute 13,7 kWh erwartet, bisher 0,4 kWh (… hinter Plan). Morgen 17,2 kWh.“); Bilanz: Heute erwartet, Heute bisher, Morgen, Treffsicherheit. Der alte Banner entfällt.
- Hauptbild: Kurve Prognose und Ertrag je Stunde (Heute/Morgen) mit bester Zeit; darunter Anlagen einzeln und „Wie gut war die Prognose?“.
- Seitenspalte: Startempfehlungen für Geräte aus Modul 4, 8 und 2, „Verbunden mit“ und Hinweis auf die ergiebigste Zeit von morgen.
- Einstellungen öffnen im gemeinsamen Blatt. „Ansicht wie bisher“, Anpassen- und Tablet-Modus unverändert.

### N4.8 – Stromtarif (Modul 14) in der Schablone (2026.12.3x33)
- Kopf mit Lage-Satz („Strompreis jetzt 28,6 ct/kWh, normal bis 12:15 · günstigste 3 Std. …“); Bilanz: Jetzt, Nächste Stunde, Bestes Fenster, Morgen. Der alte Banner entfällt.
- Hauptbild: Preiskurve heute und morgen (15 Min., Stunden, Woche); darunter Bestes Fenster je Gerät, Tarif-Check und Woher die Preise kommen.
- Seitenspalte: günstigste Stunden, Preisalarm, „Verbunden mit“ und Hinweis bei negativem oder teurem Preis.
- Einstellungen öffnen im gemeinsamen Blatt. Anpassen- und Tablet-Modus unverändert.

### N4.7 – Wetter & Warnungen (Modul 9) in der Schablone (2026.12.3x32)
- Kopf mit Lage-Satz („Sturm wird erwartet. Ab etwa 18:41 Uhr, 3 Stunden Vorlauf.“); Bilanz: Warnstufe, Amtlich, Draußen, Vorwarnung. Der alte Banner entfällt.
- Hauptbild: Zeitleiste der nächsten 48 Stunden (umschaltbar auf Wind); darunter Eigene Warnungen, Amtliche Warnungen, Was passiert, Verlauf und Rückblick.
- Seitenspalte: Verstanden / Alles schließen, Vorsorge, Wetterkarte, Mond, „Verbunden mit“ und Hinweis bei erwarteter Warnung.
- Einstellungen öffnen im gemeinsamen Blatt. Anpassen- und Tablet-Modus unverändert.

### N4.6 – Warmwasser (Modul 2) in der Schablone (2026.12.3x31)
- Kopf mit Lage-Satz („Bereit – oben im Speicher 54,5 °C, Soll 55 °C, reicht für ca. 5 Duschen“); Bilanz: oben im Speicher, Duschen, Zirkulation, Legionellenschutz.
- Hauptbild: Speicherverlauf der letzten 24 Stunden; darunter Zeitplan, Zirkulation, Legionellenschutz und PV-Überschuss. Seitenspalte: Speicher mit „Einmal aufheizen“, „Zirkulation 5 Min.“ und „Abwesend“, Zustand, „Verbunden mit“ und Hinweis bei PV-Überschuss. Der alte Banner und die Kacheln entfallen.
- Einstellungen öffnen im gemeinsamen Blatt. Anpassen- und Tablet-Modus sowie nicht eingerichtetes Modul unverändert.

### N4.5b – Elektroauto & Wallbox (Modul 8), Teil b: Planung, Statistik, Fahrzeuge, Einstellungen im Blatt (2026.12.3x30)
- Planung, Statistik und Fahrzeuge stehen im selben Rahmen wie „Laden“ (Kopf mit Lage-Satz, Register rechts), der bisherige Inhalt in voller Breite.
- Einstellungen öffnen im gemeinsamen Blatt (am Desktop von rechts, am Handy von unten) mit Einrichtungs-Checkliste und Bereichen; Änderungen gelten sofort, „Fertig“ schließt. Das Register „Einstellungen“ entfällt in der Registerleiste.
- Handy: Felder im Bereich „Unterwegs“ der Statistik laufen nicht mehr seitlich über.

### N4.5a – Elektroauto & Wallbox (Modul 8), Teil a: Register Laden in der Schablone (2026.12.3x29)
- Kopf mit Lage-Satz („ID.4 lädt mit Sonne, 54 % → Ziel 80 %, fertig ca. 13:32 Uhr“), Register Laden · Planung · Statistik · Fahrzeuge · Einstellungen rechts im Kopf; der alte Fahrzeug-Banner entfällt.
- Bilanz: Ladestand mit Ziel, Ladeleistung mit Phasen und Sonnenanteil, heute geladen (Sonne, Kosten), Reichweite.
- Hauptbild: Ladeband, Überschuss für die Wallbox, „Wie soll geladen werden?“ (Modi, Wer lädt gerade, Schnellstart); darunter Heute und „Warum gerade so?“. Seitenspalte: Fahrzeug mit Status, „Verbunden mit“, Hinweis (z. B. § 14a).
- Planung, Statistik, Fahrzeuge und Einstellungen bleiben bis N4.5b wie bisher; Tablet- und Anpassen-Modus sowie Seiten ohne Wallbox unverändert.

### N4.4b – Fenster & Heizung (Modul 1), Teil b: Heizer-Bericht und Luftentfeuchter (2026.12.3x28)
- Neue Karte „Heizer-Bericht · 7 Tage“: Summe in kWh mit PV-Anteil, Säulen je Tag (PV-Überschuss und Netz), je Raum die heutige Heizenergie mit „Tagesbericht ›“; „Alle Räume ›“ öffnet den Gesamtbericht.
- Neue Karte „Luftentfeuchter · N“: alle Geräte mit Standort, Tank, „Warum?“ und den bisherigen Tasten.
- Messräume bleiben als Raumkarten im Hauptbild, der Grundriss als Raumansicht (und über „Verbunden mit“ zu Modul 0). Ohne Heizer oder Entfeuchter erscheinen die Karten nicht.

### N4.4a – Fenster & Heizung (Modul 1) in der Schablone, Teil a (2026.12.3x27)
- Kopf mit Lage-Satz („Bad: Fenster offen – die Heizung pausiert dort …“); Bilanz Heute gespart (mit Monat und Jahr), Pausiert heute, Fenster offen, Wärme heute.
- Hauptbild: die Räume mit den bisherigen Raumkarten (alle Tasten, Kompakt · Detail · Grundriss, „Meine Ansicht“).
- Details: „Warum gerade so?“ als Zeitleiste für einen Raum (Verlauf 12 Std., jetzt, geplant; Raum über Chips wählbar, zuerst der Raum, in dem etwas passiert), „Heizplan heute“ als Band 0–24 Uhr mit Jetzt-Strich, Pausenzeit der letzten 14 Tage.
- Seitenspalte: Anwesenheit & Urlaub, PV-Heizer, „Verbunden mit“, Lüft-Tipp. Am Handy schmale Kopfzeile. Anpassen-Modus und Tablet-Modus behalten die bisherige Seite.

### H3.2 – Gemeinsames Einstellungen-Blatt (2026.12.3x26)
- Die Einstellungen der Module in der Schablone öffnen sich als Blatt: am Desktop von rechts (bis 600 px), am Handy von unten (bis 92 % der Höhe); die Seite bleibt dahinter sichtbar.
- Kopf mit Titel, Schließen und Reitern steht oben fest, „Fertig“ unten; Einstellungen gelten wie bisher sofort.
- Energie: der Knopf öffnet die Haus-Energiequellen (Strom · Zähler · Gas · Anzeige) statt der ganzen Einstellungen-Seite. Gerätestrom: Geräte · Preise · Akku-Kosten · Darstellung · Meldungen. Hausfluss: neue Reiter Kacheln und Aussehen aus den bisherigen Abschnitten.
- Weitere Module tragen sich beim Umbau (Wellen B–D) in das Blatt ein.

### H3.1 – Nacharbeit nach der Vorschau der Welle A (2026.12.3x25)
- Farben einheitlich: Sonne gelb · Akku grün · Netz rot auch im Hausfluss (woher → wohin, Strom-Reiter, Vorlagen) und in Gerätestrom.
- Energie: der Netz-Anteil der Herkunft kommt aus derselben Summe wie die Autarkie (vorher konnten sich beide widersprechen); nur Sonne und Akku werden nach dem Verlauf aufgeteilt.
- Modulseiten der Schablone bis 1 400 px breit; Kopfzeile und „Verbunden mit“ nennen dieselben kurzen Namen wie der Seitenkopf („Energie“ statt „Energie-Übersicht“, „Heute“ statt „Start“).
- Handy: auf Energie, Gerätestrom und Hausfluss nur noch eine schmale Kopfzeile (Menü, Name, Glocke, mehr); das Modul-Karussell bleibt der Startseite und den übrigen Modulen.
- Hausfluss: „Bild teilen“ und „Anordnen“ als neue Knöpfe; Gerätestrom: Dauerverbraucher ohne doppelte Angabe.

### N4.3 – Hausfluss (Modul 19) in der Schablone (2026.12.3x24)
- Hausfluss-Seite in `<sw-modulseite breitbild>`: Kopf mit Lage-Satz, Reiter Jetzt · Strom und Einstellungen; Bilanz Sonne, Haus (Anteil aus Sonne und Akku), Netz, Akku.
- Hauptbild: das Fluss-Bild der neuen Ansicht in voller Breite, Bewegung läuft weiter; „Bild“ und „Anordnen“ an der Karte.
- Details: Zeitreise und „Heute · woher → wohin“; darunter Blick nach vorn, „Verbunden mit“, Tipp. Reiter Strom: der bisherige Strom-Bereich in der Schablone.
- Schablone: neue Anordnung `breitbild` (Seitenspalte unter dem Hauptbild in drei Spalten). Bausteine `sw-bilanz`, `sw-verbunden` nehmen Werte auch als JSON-Attribut; Panel-Seiten melden Wechsel und Einstellungen über `data-n2act`.
- Tablet-Modus: die bisherige Hausfluss-Wand bleibt (ohne Scrollen, eigene Kachelgrößen).

### N4.2 – Gerätestrom (Modul 4) in der Schablone (2026.12.3x23)
- Neue Seite `<sw-geraete>`: Kopf mit Lage-Satz, Zeitraum, Blättern, „Heute“ und Einstellungen; Bilanz (Gespart mit Monatsziel, Kosten Ø je Durchlauf, Energie mit Durchläufen, Eigener Strom mit Vergleich).
- Hauptbild: Geräte als Karten – läuft, fertig, bereit, Dauerverbraucher; Leistung, Restzeit mit Balken, Herkunft Sonne · Akku · Netz, kWh, Kosten, Ersparnis. Antippen öffnet die Geräte-Seite.
- Details: „Woher der Strom kam“ (am Tag je Gerät, sonst je Tag/Monat) und „Bestes Startfenster“ auf der Leiste 6–22 Uhr mit „Erinnern“.
- Seitenspalte: Herkunft mit Ring, Kosten einer kWh Akku-Strom, „Verbunden mit“, Tipp.
- Einstellungen mit Reitern Geräte · Preise · Akku-Kosten · Darstellung · Meldungen; Schalter, die nur die alte Seite betrafen, sind ausgeblendet.
- Tablet-Modus: Wand aus denselben Teilen, Geräteliste scrollt in ihrer Karte, alte Reiter entfallen. „Verbunden mit“ ist jetzt eine gemeinsame Hilfe für alle Modulseiten.

### N4.1 – Energie (Modul 3) in der Schablone (2026.12.3x22)
- Neue Seite `<sw-energie>`: Kopf mit Lage-Satz, Zeitraum, Blättern, „Heute“ und Einstellungen; Bilanz (Erzeugt, Verbraucht, Autarkie, Vorteil in € mit Vergleich zur Vorperiode).
- Hauptbild: Verbrauch je Stunde, Tag oder Monat nach Herkunft (Sonne direkt · Akku · Netz).
- Details: Kosten-Treppe (ohne Anlage → Eigenverbrauch → Vergütung → bezahlt) und „Wohin der Strom geht“ (heute Heizung, Warmwasser, Rest; sonst wohin der Solarstrom ging).
- Seitenspalte: Herkunft mit Autarkie-Ring, „Verbunden mit“ (nur Module mit echten Werten), Tipp aus den Werten von jetzt.
- Tablet-Modus: dieselben Teile als Wand ohne Scrollen, die alten Reiter Jetzt/Verlauf/Kosten entfallen. Die alte Seite („wie bisher“) wird mit next2 nicht mehr gezeigt.
- Werte und Bedienung kommen aus der bisherigen Quelle (Langzeitstatistik, Haus-Energiebuch; Aktionen enrange, enoff, mdst) – eine Wahrheit, keine zweite Rechnung.

### N4.0 – Modul-Schablone (2026.12.3x21)
- Neue Schablone `<sw-modulseite>` für alle Modulseiten: Kopf (Symbol in Modulfarbe, Name, ein Satz; rechts Zeitraum, Blättern, Einstellungen), Bilanz, Hauptbild, Details (zwei Karten in der Breite), Seitenspalte.
- Ordnet sich nach eigener Breite: zweispaltig ab 1 100 px, darunter eine Spalte (Seitenspalte zweispaltig), unter 640 px gestapelt mit kompaktem Kopf; `anordnung="wand"` für den Tablet-Modus mit drei Spalten ohne Scrollen.
- Neue Teile: `<sw-karte>`, `<sw-bilanz>` (4 · 2×2 · untereinander), `<sw-verbunden>` („Verbunden mit“ – liefert/nutzt mit Zahl, öffnet aktive Module), `<sw-tipp>`, `<sw-blaettern>`.
- „Einstellungen“ meldet `sw-einstellungen`; das Modul öffnet sein Blatt am Ort, die Seite bleibt dahinter sichtbar.
- Testmodul `<sw-schablone-test>` (Energie mit Beispielwerten) für Tests und Vorschau; die echten Module folgen ab N4.1.

### N3.3 – Tagesplan und Startseite am Handy (2026.12.3x20)
- Neuer Baustein `<sw-tagesplan>`: breit als Zeitachse mit einer Zeile je Bereich (Sonne, Akku, Auto, Geräte, Strompreis, Wetter, Rollläden), Zeiträume als Balken, Zeitpunkte als Punkte, „Jetzt“-Linie, Nacht dunkler, Vergangenes blasser, Folgetag unter „Danach“; schmal als Liste mit Zeitstrahl, „jetzt“ und „morgen“.
- Antippen eines Eintrags öffnet das zugehörige Modul (nur wenn es aktiv ist). Heute/Morgen umschaltbar.
- Startseite auch am Handy und am Tablet hochkant: eine Spalte, Hinweise zuerst, Kennzahlen 2×2, Schnellaktionen seitlich wischbar, Begrüßung ohne Hausbild. Der Tablet-Modus bleibt unverändert.

### N3.2 – Startseite am Desktop (2026.12.3x19)
- Neue Startseite „Heute“ ab 1 000 px Breite mit Seitenleiste: Begrüßung mit Lage-Satz aus `plan.heute` (wichtige Mengen und Uhrzeiten hervorgehoben), Status-Chip, Saison-Chip und Hausbild.
- Links: vier Kennzahlen (Solar, Haus, Akku, Netz – Antippen öffnet das Modul), „Heute geplant“ mit Umschalter Heute/Morgen („jetzt“ bei laufenden Einträgen, „morgen“ bei Einträgen vom Folgetag), darunter „Räume“ und „Läuft gerade“.
- Rechts: Hinweise mit „Ansehen“ und „Später“, Schnellaktionen (Auto voll laden, Ich bin weg/da, Warmwasser jetzt, Auto nur Sonne, Befehl eingeben, Anpassen) und „Diese Woche“ (Solar je Tag, Autarkie).
- Anpassen: jede Karte nach oben/unten, in die andere Spalte, aus- und einblenden; je Gerät gespeichert, „Zurücksetzen“.
- Neuer Befehl `fenster_heizung/eb_tage` (Tageswerte aus dem Energiebuch). Die bisherige Kachelwand entfällt am Desktop; Handy und Tablet-Modus folgen mit N3.3.

### N3.1 – Kern-Fähigkeit „plan.heute“ (2026.12.3x18)
- Neue Fähigkeit `plan.heute` im Kern und Befehl `fenster_heizung/plan_heute` (tag 0 = heute, 1 = morgen): die Ereignisse des Tages mit Start, Ende, Art, Modul und Text, dazu ein Lage-Satz.
- Quellen über die Fähigkeiten der Module: Solar-Prognose (Modul 16: „Sonne am stärksten 11–14 Uhr“), Stromtarif (Modul 14: „22 Uhr am günstigsten“, günstigstes Fenster), Wetter (Modul 9: „17 Uhr Regen“, Warnungen als wichtig), Gerätestrom (Modul 4: laufende Geräte, beste Startzeit mit Sonnenanteil), Wallbox (Modul 8: „Auto lädt 11–14 Uhr aus Sonne“, Abfahrt mit Ziel), Speicher (Haus → Energiequellen: „Akku voll ~14:30“).
- Modul 8 bietet dafür neu `wallbox.plan` an (Ladefenster mit echten Uhrzeiten, auch mit einmaliger Abfahrt).
- Lage-Satz: „Die Sonne liefert heute etwa 16 kWh. Die beste Zeit für große Verbraucher ist 11–14 Uhr. Das Auto ist bis 07:00 auf 80 % geplant. Ab 17 Uhr regnet es.“ – Warnungen zuerst; ohne Sonne der günstigste Strompreis.
- Fehlt ein Modul oder ist es kaputt, fehlen nur seine Ereignisse; `quellen` zeigt, wer geantwortet hat. Rollläden (Modul 6) folgen, sobald das Modul ein Backend hat (Welle D).

### H2 – Vorschau nach N2 (2026.12.3x17)
- Vorschau-PDF `docs/next2/Vorschau_H2.pdf`: neue Hülle in iMac-, iPad-, iPhone- und Fire-Tablet-Größe, vorher/nachher, Mitteilungszentrale, Ruhiger Modus, Suche, Befehle, Messwerte, Befunde und Ausblick auf N3. Neue Messung in `docs/next2/MESSWERTE.md`.

### N2.7 – Befehle (2026.12.3x17)
- In der Suche lassen sich Befehle eintippen; Enter öffnet eine Bestätigung im Blatt, „Ausführen“ führt aus, die Rückmeldung bietet „Rückgängig“.
- E-Auto: „Auto bis 7 Uhr laden“ (auch „bis 6:30 auf 90 %“, „bis halb 8“) – Bestätigung mit Abfahrt, Ziel, benötigten kWh, Ladezeiten, Kosten und Sonnenanteil aus der echten Ladeplanung. Dazu „Auto jetzt voll laden“, „Auto 1 Stunde laden“, „Auto nur mit Sonne“, „Laden stoppen“.
- Anwesenheit: „Ich bin weg“, „Ich bin wieder da“. Warmwasser: „Warmwasser jetzt“, „Zirkulation“.
- Muster für Uhrzeit (7 Uhr, 7:30, halb 8, viertel vor 7), Prozent und Zahlen; Befehle nur für eingeschaltete Module und Administratoren. Ohne Eingabe zeigt die Suche Beispiele.
- Backend Modul 8: einmalige Abfahrt (`fenster_heizung/wb_once`) – gilt vor Kalender und fester Abfahrt, verfällt danach; „nur rechnen“ für die Bestätigung, ohne zu speichern. Liegt nur im Speicher (nach einem Neustart gilt wieder die normale Abfahrt).
- Die Rückmeldung kann jetzt auch im Panel selbst erscheinen (mit dessen Farben).

### N2.6 – Suche (2026.12.3x16)
- Strg+K / ⌘K oder „Suchen …“ im Kopf öffnet die Suche, am Handy über „⋯“ › Suchen (ganze Seite). Pfeiltasten, Enter, Escape.
- Findet Module (Treffer im Namen zuerst), Seiten (Einstellungen, Store, Labs, Lounge, Alle Module, Tablet-Modus), Reiter der Module, Einstellungen mit aktuellem Wert und Sensoren aus dem Messwerk mit „genutzt in …“.
- Ein Treffer springt an die Stelle: Modul, Reiter im Modul, Bereich der Einstellungsseite oder Sensor-Details.
- Reiter merkt sich die Suche, sobald ein Modul einmal geöffnet war (je Gerät); sie erscheinen nur, wenn ein Suchwort im Reiternamen steht.
- Neun Zeilen der Einstellungsseite fehlten im Suchverzeichnis (u. a. Energiequellen, Preise & Tarif, Darstellung, Versionen & Updates, Sponsor-Lounge) – ein Test prüft jetzt, dass jede Zeile gefunden wird.
- „ae/oe/ue“ gilt wie „ä/ö/ü“: „waerme“ findet „Wärmepumpe“ (auch in der Einstellungssuche).

### N2.5 – Ruhiger Modus (2026.12.3x15)
- Drei Stufen im Profil-Menü, je Gerät gespeichert: **Lebendig** · **Ruhig** (Standard) · **Nur Wichtiges**.
- Lebendig: Advent und Saison-Schmuck überall, Umfrage, Update-Hinweis und erste Fragen (Statistik, Fehlerberichte) wie bisher als Fenster, Sponsor-Karte auf der Startseite.
- Ruhig: Neues sammelt sich in der Glocke, Schmuck nur auf der Startseite, kein Schneefall und ruhige Lichterkette, Sponsor-Hinweise nur in der Lounge, erste Fragen frühestens nach drei Tagen in der Glocke. „Update installiert“ wird ein Chip im Kopf; die Seite lädt beim nächsten Öffnen selbst neu (nie mitten in einer Eingabe oder einem offenen Fenster).
- Nur Wichtiges: nur Warnungen und Alarme – keine Hinweise (auch nicht auf der Startseite und als Punkt in der Leiste), keine Neuigkeiten, kein Schmuck, keine Bewegung.
- Alarme (Rauchmelder, Unwetter) erscheinen in jeder Stufe sofort.
- Behoben: Die Seitenleiste nutzte falsche Namen für die Bewegungs-Tempi.

### N2.4 – Mitteilungszentrale (2026.12.3x14)
- Die Glocke im Kopf hat vier Reiter: **Wichtig** (Meldungen der Stufe „schlecht“, Zähler dann rot), **Hinweise** (Startseite und Module), **Neuigkeiten** (Update installiert · Neu laden, Frage zur Versions-Statistik, Frage zu Fehlerberichten, offene Umfrage, „Neu in dieser Version“) und **Verlauf** (letzte 20 Meldungen mit Uhrzeit, Erledigtes durchgestrichen). Sie öffnet auf dem ersten Reiter mit Inhalt.
- Keine Fenster mehr, die von selbst aufgehen: Statistik-Frage, Fehlerbericht-Frage, Umfrage und die Leiste „Update installiert“ stehen nur noch in der Glocke – am Handy in der Glocke des Banners, wichtigste Meldungen zuerst.
- Ausgenommen sind Alarme: Rauchmelder-Alarm und Unwetterwarnung öffnen weiter sofort ihr Fenster. Im Tablet-Modus lädt die Seite nach einem Update weiter von selbst neu.

### N2.3 – Kopf am Desktop (2026.12.3x13)
- Am Desktop (ab 1 000 px) ersetzt ein schlanker Kopf (64 px) den Banner: Symbol, Titel und Unterzeile der Seite, „Module suchen …“ (auch Strg+K / ⌘K; öffnet vorerst die Übersicht „Alle“ mit Suchfeld, die volle Suche folgt in N2.6), Wetter-Chip, Glocke mit Meldungen und Profil.
- Profil-Menü: Anpassen (wo es das gibt), Tablet-Modus, Support-Chat, Nachricht an den Entwickler und die Info (Version, Modul-Version, Zugang, „Änderungen ansehen“). Das Logo in der Seitenleiste öffnet die Info.
- Seitenknöpfe, die nur auf einer Seite vorkommen („Fertig“, „Anzeige“ …), stehen automatisch im Kopf.
- Unter 1 000 px und am Handy bleibt der Banner (n51) wie bisher. Die Kopf-Szene erscheint am Desktop wieder in der Begrüßungskarte der neuen Startseite (N3).

### N2.2 – Seitenleiste am Desktop (2026.12.3x12)
- Ab 1 000 px Panelbreite steht links die Seitenleiste: Logo mit „N“ (Info), Heute, Favoriten mit Meldungspunkt (dieselben wie im Banner), das offene Modul, wenn es kein Favorit ist, „Alle N“; unten Labs, Store, Einstellungen, Max bzw. Sponsor. Einklappbar auf 64 px (nur Symbole), bleibt gespeichert.
- Der Banner am Desktop zeigt bis zum neuen Kopf (N2.3) nur noch Titel, Tablet-Modus, Support, Glocke und „Anpassen“ – Modulleiste und die Knöpfe, die jetzt links stehen, sind ausgeblendet. Unter 1 000 px und am Handy alles wie bisher.
- Seitenwechsel aus der Leiste schließt die vorige Seite (Store, Labs, Einstellungen lagen im Banner nie übereinander); „Alle N“ funktioniert von jeder Seite aus.
- Adressen korrigiert: `…/einstellungen` (vorher fälschlich `…/start`) und `…/store` (vorher `…/ideen`); die Startseite „Heute“ ist `…/m/st`.
- Referenzbilder der Desktop-Ansichten (iMac, iPad quer) zeigen jetzt die Leiste.

### N2.1 – Hülle und Router (2026.12.3x11)
- Neue Hülle `<sw-huelle>` um alle Seiten: Bereiche für Seitenleiste (N2.2), Kopf (N2.3) und Inhalt. Die bisherigen Module laufen unverändert im Inhaltsbereich („Insel“); der Rahmen bleibt beim Seitenwechsel stehen. Im Tablet-Modus und auf der Sperrseite nur der Inhalt.
- Jede Seite hat eine eigene Adresse: `…/m/en` (Modul), `…/einstellungen`, `…/labs`, `…/lounge`, `…/store`, `…/ort` (in N2.2 berichtigt). Zurück und Vor im Browser wechseln die Seite, ein Link öffnet sie direkt (auch als Lesezeichen). Die erste Seite ersetzt den Verlaufseintrag statt einen neuen anzulegen; eine unbekannte Adresse wird still auf die gezeigte Seite korrigiert.
- Optisch noch unverändert – die Bild-Tests der alten Oberfläche sind gleich geblieben.

### H1 – Vorschau nach N1 (2026.12.3x10)
- Vorschau-PDF `docs/next2/Vorschau_H1.pdf`: alle Bausteine in iMac-, iPad-, iPhone- und Fire-Tablet-Größe, dunkel und hell, Messwerte vorher/nachher, Befunde.
- Behoben: Vorschau-Tafeln der Bausteine am Handy zu breit (Raster stapeln sich jetzt unter 700 px), Ringe am Fire-Tablet hochkant liefen in die Nachbarkarte.
- Neue Messung in `docs/next2/MESSWERTE.md`.

### N1.6 – Fehlergrenze und Messung (2026.12.3x9)
- Neue Module bauen auf `SwModul` auf. Geht beim Zeichnen etwas kaputt, zeigt nur dieses Modul in seiner `<sw-fehlergrenze>` die Fläche „… hat gerade ein Problem“ mit „Neu laden“ – alles daneben läuft weiter, Werte kommen weiter an.
- Der Fehler landet einmal im Fehlerprotokoll (Quelle Oberfläche, Ort „next2 · Modul · Element“), über dieselbe Drossel wie bisher.
- Messpunkte: Zeit bis zum ersten Bild, Neuaufbauten pro Minute (alte Oberfläche und neue Module getrennt) und Fehler in neuen Modulen. Die Oberfläche meldet sie höchstens alle 15 Minuten ans eigene Backend (`fenster_heizung/mess`); gemerkt und mit der Versions-Statistik gesendet wird nur bei eingeschalteter Statistik, nur geprüfte Zahlen, je Gerät (PC, Tablet, Handy). In „Versions-Statistik“ als Zeile „Messwerte“ sichtbar.
- Statistik-Server (Build 30, geht erst mit dem Release live): nimmt die Messpunkte optional an (Schema bleibt 4), speichert sie je Tag und Gerät, löscht sie mit „Meine Daten löschen“ und nach der Aufbewahrungszeit. Ohne Migration läuft alles wie bisher.

### N1.5 – Daten-Schicht (2026.12.3x8)
- Neue Bausteine melden, welche Entitäten sie brauchen, und werden nur geweckt, wenn sich genau diese ändern. Messung: 50 fremde Werte → **0 Neuaufbauten** (alte Oberfläche: 50 bis 56).
- Backend: Abo-Befehl `fenster_heizung/abo` je Modul (zuerst Müllabfuhr). Erst der aktuelle Stand, danach nur Änderungen – nach Bedienung (abgeholt, Einstellungen) und bei neuen Werten, gebündelt (250 ms) und ohne Wiederholung unveränderter Stände.
- Zwischenspeicher: Der letzte Stand bleibt beim Seitenwechsel erhalten (Abo läuft 5 s nach), nach Neuladen wird er sofort gezeigt und als „wird aktualisiert“ markiert.
- Älteres Backend ohne Abo: einmalige Abfrage wie bisher.
- Testmodul `<sw-test-muell>` zeigt nächste Abholung (Abo) und „Tonne rausstellen“ (Entität). Sichtbar im Alltag: noch nichts.

### N1.4 – Blatt und Rückmeldung (2026.12.3x7)
- `<sw-blatt>`: am Desktop als Seitenblatt von rechts, am Handy (bis 640 px oder Attribut `unten`) als Blatt von unten mit Griff zum Wegwischen.
  Schließen mit ✕, Escape, Tippen daneben oder Wischen (ab 80 px). Der Fokus bleibt im Blatt (Tab läuft im Kreis) und kehrt beim Schließen zum auslösenden Knopf zurück. Ereignis `sw-schliessen`.
- `<sw-speichern-leiste>`: erscheint bei ungespeicherten Änderungen („2 Änderungen nicht gespeichert“, am Handy kurz „2 Änderungen“) mit Verwerfen und Speichern. Ereignisse `sw-verwerfen`, `sw-speichern`.
- Rückmeldung `rueckmeldung("Gespeichert", { rueckgaengig })`: unten am Rand (Desktop rechts unten), verdeckt keinen Inhalt in der Mitte, verschwindet nach 4 s, optional mit „Rückgängig“.
- Bild-Tests Desktop dunkel und Handy hell, Bedienung (Tastatur, Wischen, Daneben-Tippen, Zeitablauf) getestet. Sichtbar im Alltag: noch nichts.

### N1.3 – Bausteine II (2026.12.3x6)
- `<sw-diagramm>`: Linie (mit Fläche) und Balken, auch nebeneinander oder gestapelt; Achse mit „schönen“ Werten, Beschriftung unter den Punkten.
  Antippen (oder Maus darüber) zeigt die Werte des Tages im Fenster; mit der Tastatur Pfeil links/rechts, Escape schließt. Ereignis `sw-auswahl`. Passt sich der Breite an.
- `<sw-zeile>` und `<sw-liste>`: Symbol, zwei Zeilen, Wert oder Chip/Knopf rechts, optional als Ganzes antippbar (Enter/Leertaste, Ereignis `sw-oeffnen`).
- `<sw-ring>`: Fortschritt 0–100, immer mittig um Zahl oder Symbol.
- `<sw-bereich>`: Zustand für ganze Bereiche – leer (ein Satz, ein Schritt), lädt, Fehler (mit „Nochmal versuchen“). Ereignis `sw-aktion`.
- Testseite `<sw-bausteine-tafel2>`, Bild-Tests dunkel und hell, Bedienung getestet. Sichtbar im Alltag: noch nichts.

### N1.2 – Bausteine I (2026.12.3x5)
- `<sw-kennzahl>` mit vier Zuständen in gleicher Größe: normal (Wert, Einheit, Verlauf), lädt (Platzhalter statt Springen), Fehler (sagt, was fehlt, mit Knopf), leer (ein Satz, ein Schritt). Ereignis `sw-aktion`.
- `<sw-knopf>` (haupt, normal, leise, gefahr; gesperrt; klein; mit Symbol), `<sw-umschalter>` (Segmente, Pfeiltasten), `<sw-schalter>` (Ein/Aus, Leertaste), `<sw-chip>` (Punkt + Wort, nie nur Farbe), `<sw-etikett>`.
- `<sw-symbol>` nutzt die vorhandenen HD-Bilder (eine Quelle mit dem bestehenden Panel).
- Alles nur über Tokens, dunkel und hell; sichtbarer Tastatur-Fokus; Bedienung per Tastatur getestet. Testseite `<sw-bausteine-tafel>`. Sichtbar im Alltag: noch nichts.

### N1.1 – Design-Tokens (2026.12.3x4)
- Eine Quelle für Farben, Schrift, Abstände, Rundungen, Schatten und Bewegung (`frontend-next2/src/tokens.ts`), als CSS-Variablen `--sw-…`: Flächen und Text, Bedeutungsfarben (Akzent, Sonne, gut, schlecht, Info, Warnung), 24 Modulfarben, sechs Schriftstufen, Abstände im 4er-Raster, vier Rundungen, zwei Schattenebenen, drei Tempi.
- Dunkel und hell (Attribut `hell`); das bestehende Panel bekommt die Tokens auf seinen Host und schaltet bei hellem Home-Assistant-Thema auf hell.
- Jeder Wert lässt sich über ein Home-Assistant-Thema überschreiben (`sw-thema-<name>`, z. B. `sw-thema-akzent`).
- „Bewegung reduzieren“ des Geräts setzt alle Tempi auf 0.
- Neue Elemente `<sw-wurzel>` (setzt die Tokens) und `<sw-token-tafel>` (Übersicht, Bild-Test dunkel und hell). Sichtbar im Alltag: noch nichts.

### N0.3 – Testgerüst und Ausgangswerte (2026.12.3x3)
- Testumgebung im echten Browser (`tests/ui/umgebung.py`): panel.js mit nachgebautem Home Assistant, feste Uhrzeit, Größen iMac, iPad, iPhone, Fire-Tablet.
- Bild-Tests (`tests/test_ui_bilder.py`): Start (iMac, iPad), Energie (iMac), Hausfluss (iPhone) gegen Referenzbilder, höchstens 0,5 % Abweichung; Abweichungen landen in `tests/ui/abweichung/`. WebKit wird mitgeprüft, sobald es installiert ist.
- Messung (`tests/ui/messen.py` → `docs/next2/MESSWERTE.md`): Ausgangslage festgehalten – u. a. 50 Neuaufbauten bei 50 fremden Werten, auf Tablet-Tempo bis 8,7 s Rechenzeit in 10 s (Startseite).
- Behoben (gefunden durch die Bild-Tests): Handy-Leiste, Reiter „Alle“ – das aktive Modul wurde nicht in den sichtbaren Bereich gerollt, weil ein Neuaufbau vor dem Scroll-Ereignis die Stelle auf 0 zurücksetzte.

### N0.2 – Werkzeug: Lit, TypeScript, esbuild (2026.12.3x2)
- Neuer Ordner `frontend-next2/` für die neue Oberfläche: Lit 3, TypeScript (strenge Prüfung), esbuild; Lockfile im Repo.
- `build.py` baut daraus `frontend-src/parts/zz-next2.js` (am Ende von panel.js, außerhalb der Panel-Klasse) und prüft die Typen. Ohne installierte Node-Pakete wird die Datei aus dem Repo verwendet.
- Erstes Element `<sw-hallo>` (noch nirgends sichtbar); eigene Elemente heißen `sw-…` und werden nur einmal angemeldet.
- Größe: panel.js +16 KB (Lit).

### N0.1 – Zweig und Buchführung (2026.12.3x1)
- Zweig `next2` von next 2026.12.3n51 abgezweigt.
- Versionszeichen **x** für interne next2-Stände: Update-Prüfung, Kanal (zählt wie next, nur Sponsor Max), Fehler- und Nutzungsstatistik, Addon-Versionen und Oberfläche kennen es.
- `pakete.yml`: next2-Version, Kanal `next2`, Prüfung zählt auf next2 nur Commits ab dem Abzweig.
- `docs/next2/PLAN.md` (Arbeitsliste mit Häkchen), `docs/next2/Plan_next2.pdf`, `docs/next2/NACHHER.md`.
