# Maddog3010 Zentrale (Ordner `statistik-worker`, Cloudflare Worker „stats-stromwaerme“)

Alternative zum Proxmox-Server in `../statistik-server/`: gleiche Schnittstelle (`POST /v1/ping`, `POST /v1/forget`),
gleiche Auswertung, aber auf Cloudflare Workers + D1. Das Dashboard liegt auf `dash.stromwaerme.dev` hinter Cloudflare Access;
der Worker prüft das Access-Token zusätzlich selbst (RS256, Aussteller, AUD, Ablauf) und sperrt ohne gültige Konfiguration.

Einrichtung: siehe `Anleitung_Statistik-Cloudflare-Worker.pdf`. Kurz:

    npx wrangler login
    npx wrangler d1 create stats          # database_id in wrangler.toml eintragen
    npx wrangler d1 execute stats --remote --file=schema.sql
    npx wrangler deploy                   # danach Access-Anwendung für dash.… anlegen, TEAM_DOMAIN/POLICY_AUD eintragen, erneut deploy

Tests: `node --no-warnings test/test.js && node --no-warnings test/test_fehler.js && node --no-warnings test/test_build6.js && node --no-warnings test/test_build8.js && node --no-warnings test/test_build9.js && node --no-warnings test/test_build10.js && node --no-warnings test/test_build11.js && node --no-warnings test/test_build12.js && node --no-warnings test/test_build13.js && node --no-warnings test/test_build14.js && node --no-warnings test/test_build15.js && node --no-warnings test/test_build16.js && node --no-warnings test/test_build17.js && node --no-warnings test/test_build18.js && node --no-warnings test/test_build20.js` (Node ≥ 22.5, nutzt `node:sqlite` als D1-Ersatz).

## Fehler-Statistik (ab 2026.11.4.3b1)

Eingang `POST /v1/errors` (Bericht mit höchstens 50 bereinigten Programmfehlern, max. 64 KB, 1 pro Kennung und Stunde) und
`POST /v1/errors/forget` (alle Berichte einer Kennung löschen). Dashboard: Reiter **Fehler** auf `dash.…/fehler` – gleiche Fehler
sind eine Zeile (Fingerabdruck), sortiert nach betroffenen Installationen, Filter nach Zeitraum, Modul und Quelle; Detail unter
`/fehler/<fp>` mit Status (offen, in Arbeit, behoben in …, ignorieren), Issue-Nummer und „GitHub-Issue anlegen“ (Repo aus `GITHUB_REPO`). Status-Änderungen nur per POST aus dem eigenen Dashboard (gleiche Herkunft) und hinter Access. Berichte werden nach 90 Tagen gelöscht. **Nach dem Update einmal ausführen:**

    npx wrangler d1 execute stats --remote --file=schema.sql
    npx wrangler deploy

## Build 5 (Dashboard): neu in Version, Wochenblick, Release-Marken, Nachzügler

Nur der Worker ändert sich – keine neue Tabelle, kein Update der Integration nötig:

    npx wrangler deploy

- **Diese Woche** (oben auf beiden Reitern): neue Fehler, „wieder da“, diese Woche behoben, seit über 14 Tagen „in Arbeit“. Keine Benachrichtigung.
- **Neu in Version** (Reiter Fehler): jeder Fehler zeigt „seit 11.4.3b3“, Filter `?ver=<Version>` zeigt, was eine Version neu mitgebracht hat.
- **Release-Marken**: orange Linien im Wochenverlauf und im Fehler-Verlauf am ersten Tag einer Version (stabile immer, dazu die neuesten Betas).
- **Nachzügler mit bekanntem Fehler** (Reiter Versionen): aktive Installationen auf einer Version ab dem ersten Auftreten und vor „behoben in …“.
- Korrektur der Versions-Reihenfolge: Korrektur-Betas (2026.11.4.3b1) sortieren jetzt nach 2026.11.4.2 statt davor – „neueste Version“ und der Wochenverlauf stimmen damit auch bei Korrektur-Betas (auch im Python-Server).

## Build 6: Release-Reife, Fehler je Modul, Home-Assistant-Versionen (ab 2026.11.5b1)

Worker **und** Datenbank-Erweiterung – in dieser Reihenfolge, **bevor** die Beta 2026.11.5b1 veröffentlicht wird:

    npx wrangler d1 execute stats --remote --file=migrate-build6.sql
    npx wrangler deploy

(Neue Datenbanken: `schema.sql` enthält schon alles.) Ältere Integrationen senden unverändert weiter.

- **Tages-Meldung** `POST /v1/errors` mit Schema 2: auch mit `errors: []` („0 Fehler“), dazu `mods` (Kurzzeichen der aktiven Module). Neue Tabelle `err_days` (eine Zeile je Tag und Kennung, nach 90 Tagen gelöscht, bei „Meine Daten löschen“ mit entfernt).
- **Release-Reife** (Reiter Fehler, oben): je Version Installationen, davon mit Fehler, Quote, neue Fehler, Tage live, Tage ohne neuen Fehler und eine Ampel. Regeln (`REIFE` in `src/fehler.js`): *bereit/gut* ab 3 Tagen live, 5 Installationen, ohne neuen offenen Fehler und mit einer Quote nicht höher als die letzte stabile Version; *abwarten* bei zu wenig Tagen/Installationen, einem neuen Fehler „in Arbeit“ oder höherer Quote; *nicht freigeben* (Beta) bzw. *Hotfix prüfen* (stabil) bei einem neuen offenen Fehler oder „wieder da“; *abgelöst*, *älter*, *Update empfehlen* für ältere Versionen. Die Ampel der neuesten Beta steht auch im Wochenblick. Eine Quote gibt es erst für Versionen mit Tages-Meldung (ab 2026.11.5b1).
- **Fehler je Modul** (Reiter Fehler, unten): betroffene Installationen ÷ Installationen mit Modul an (30 Tage). Modul 1 und Kernbereiche zählen als „immer an“.
- **Home Assistant** (Reiter Versionen): Versions-Ping Schema 3 mit `ha` („2026.11“, ohne Patch-Stufe), Verteilung aller aktiven Installationen mit „diese oder neuer“ und der Zeile „x % auf … oder neuer“ (ab 95 %).

Tests: zusätzlich `node --no-warnings test/test_build6.js`.

## Build 7: Rückmeldung an den Nutzer (ab 2026.11.5b2)

Nur der Worker – keine Datenbank-Änderung:

    npx wrangler deploy

`POST /v1/errors` mit Schema 3 enthält `known` (Fingerabdrücke schon gesendeter Fehler, höchstens 200). Die Antwort bringt
`status` = `{ "<fp>": { "s": "offen" | "arbeit" | "behoben", "fx": "<Version>" } }` – nur für Fehler aus dem Bericht und aus `known`,
nur für vorhandene Gruppen. „ignorieren“ wird nicht gemeldet, „behoben“ ohne Version zählt als „offen“. Ältere Integrationen
(Schema 1 und 2) bekommen die Antwort wie bisher ohne `status`. Die Integration zeigt den Status im Fehlerprotokoll und
„Zum Update“, wenn die installierte Version älter als „behoben in …“ ist.

## Build 8: Fehler zusammenführen

Nur der Worker und eine neue, kleine Tabelle – kein Update der Integration:

    npx wrangler d1 execute stats --remote --file=migrate-build8.sql
    npx wrangler deploy

(Mehrfach ausführen schadet nicht. Ohne die Tabelle läuft alles wie bisher, nur Zusammenführen geht dann nicht.)

- Detailseite eines Fehlers: **„Mit … zusammenführen“** – Vorschläge mit gleicher Stelle im Code (★), gleicher Art und gleichem Modul zuerst. Der Fehler wird Teil des gewählten: Zahlen, Verlauf, Versionen, Release-Reife, Fehler je Modul und der Status laufen danach dort. Seine eigene Seite leitet weiter.
- Auf der Seite des Haupt-Fehlers stehen die zusammengeführten Fehler mit **„Trennen“**. Getrennt hat jeder Fehler wieder seine eigenen Zahlen und seinen alten Status.
- Gespeichert wird nur „Fingerabdruck B gehört zu A“ (`err_merge`); die Berichte selbst bleiben unverändert. Neue Berichte mit B landen automatisch bei A. Die Rückmeldung an Nutzer (Build 7) meldet für B den Status von A.
- Kein Zusammenführen mit sich selbst oder im Kreis. Verweise auf gelöschte Fehler räumt der Worker selbst auf.

Tests: zusätzlich `node --no-warnings test/test_build8.js`.

## Build 9: Dashboard-Version, Release-Bericht, fehlerfreie Tage, Home Assistant × Version

Nur der Worker – keine Datenbank-Änderung, kein Update der Integration:

    npx wrangler deploy

- **Dashboard-Version im Banner** („Dashboard Build 9 · 24.11.2026“) und unter `GET https://stats.stromwaerme.dev/health` → `{"ok":true,"build":9,"date":"2026-11-24"}`. Bei jedem neuen Build `DASH` in `src/worker.js` hochzählen. So lässt sich nach `wrangler deploy` prüfen, ob der neue Stand läuft.
- **Release-Bericht** `/version/<Version>`: Installationen und Anteil, Fehlerquote mit Vergleich zur Vorversion und zur letzten stabilen, fehlerfreie Tage, Ampel, „Neu in dieser Version“, „In dieser Version behoben“, Verbreitung pro Tag mit Release-Marke, Home-Assistant-Versionen. Verlinkt aus „Versionen aktuell“, Release-Reife, Wochenblick und HA × Version.
- **Fehlerfreie Tage**: Nutzungstage (Tag + Kennung) ohne Fehler ÷ Nutzungstage, nur ab Tages-Meldungen. Neue Spalte in der Release-Reife. Die Ampel bleibt auf „abwarten“, wenn eine Version mehr als 0,5 Prozentpunkte schlechter ist als die letzte stabile.
- **Home Assistant × Version** (Reiter Fehler): Fehlerquote je HA-Version (ohne Patch) und den vier neuesten Versionen, Feld erst ab 3 Installationen.

Tests: zusätzlich `node --no-warnings test/test_build9.js`.

## Build 10: Langzeit-Verlauf, Verloren nach Update, Treue, Export als CSV

Worker und eine neue Tabelle – kein Update der Integration:

    npx wrangler d1 execute stats --remote --file=migrate-build10.sql
    npx wrangler deploy

(Mehrfach ausführen schadet nicht. Ohne die Tabelle läuft alles, der Langzeit-Verlauf zeigt dann einen Hinweis.)

- **Langzeit-Verlauf** (Reiter Versionen, unten): Tabelle `snap` mit einer Zeile pro Tag – aktive Installationen (30 und 7 Tage), Beta, neueste Version und Anteil, Installationen mit Fehler-Zustimmung, Fehlerquote, fehlerfreie Tage. Keine Kennungen, 2 Jahre aufbewahrt. Geschrieben beim nächtlichen Aufräumen und beim Öffnen der Startseite. Beim ersten Mal werden die vergangenen Tage aus `daily` nachgerechnet (nur aktive Installationen und Beta, Quelle „nachgerechnet“).
- **Verloren nach Update**: je Version die Installationen, die nach dem Wechsel auf diese Version höchstens noch 6 Tage gemeldet haben und seit mindestens 7 Tagen still sind. Updates jünger als 7 Tage zählen noch nicht, ein Wechsel auf eine ältere Version ist kein Update.
- **Treue neuer Installationen**: Kohorten nach der Woche des ersten Tages, Anteil noch aktiv nach 1, 4 und 8 Wochen.
- **Export als CSV** unter `/export/<name>.csv` (nur hinter Access): `versionen`, `reife`, `fehler` (30 Tage), `verlauf`, `verloren`, `treue`, `module`, `ha`. Semikolon, Dezimalkomma, UTF-8 mit BOM – öffnet sich direkt in Excel.
- Banner: Dashboard Build 10.

Tests: zusätzlich `node --no-warnings test/test_build10.js`.

## Build 11: Modul-Nutzung im Verlauf

Worker und eine neue Spalte – kein Update der Integration:

    npx wrangler d1 execute stats --remote --file=migrate-build11.sql
    npx wrangler deploy

(Nur einmal nötig. Ohne die Spalte nimmt der Worker Meldungen weiter an und speichert die Module dann einfach nicht in der Tagesliste.)

- Jede Versions-Meldung speichert die Module jetzt auch in `daily.modules`.
- **Modul-Nutzung im Verlauf** (Reiter Versionen): je Modul der Anteil der Installationen mit Modul an – jetzt, Veränderung gegenüber vor 4 Wochen (Prozentpunkte) und Kurve über 12 Wochen. Je Installation und Woche zählt die letzte Meldung. Module, die in 12 Wochen nirgends an waren, stehen in einer Zeile. Export: `/export/modulverlauf.csv`.
- Banner: Dashboard Build 11.

Tests: zusätzlich `node --no-warnings test/test_build11.js`.

## Build 12: Fehler nach Gerät und Aufrufkette (ab 2026.11.5b3)

Worker und zwei neue Spalten, dazu die Beta 2026.11.5b3 der Integration:

    npx wrangler d1 execute stats --remote --file=migrate-build12.sql
    npx wrangler deploy

(Zuerst ausrollen, dann die Beta veröffentlichen. Ohne die Spalten nimmt der Worker Berichte weiter an und speichert Gerät und Kette nicht.)

- Fehlerbericht Schema 4: je Fehler optional `dev` (Gerätearten `handy`, `tablet`, `pc`, `app`) und `chain` (2–3 Stellen im Format `datei.py:Zeile funktion`, keine absoluten Pfade, kein `..`).
- Gespeichert in `err_hits.dev` (je Tag und Installation) und `err_groups.chain` (letzte gemeldete Kette; ein Bericht ohne Kette überschreibt sie nicht).
- Detailseite: „Stelle“ zeigt die Kette mit „aufgerufen von“, neue Zeile „Gerät“ mit Installationen je Geräteart und dem Hinweis „nur Handy“, wenn alle betroffenen Installationen dieselbe Geräteart melden.
- Banner: Dashboard Build 12.

Tests: zusätzlich `node --no-warnings test/test_build12.js`.

## Build 13: Reiter „System“

Worker und zwei kleine Tabellen – kein Update der Integration:

    npx wrangler d1 execute stats --remote --file=migrate-build13.sql
    npx wrangler deploy

(Mehrfach ausführen schadet nicht. Ohne die Tabellen läuft alles, nur die Zähler fehlen.)

- **Reiter-Leiste** in fester Reihenfolge: Versionen · Fehler · Module · Releases · System · Support · Wochen (`TABS` in `src/fehler.js`). Sichtbar sind nur gebaute Reiter.
- **System** (`/system`): Versions-Meldungen und Fehlerberichte heute und 14 Tage (angenommen/abgelehnt), letzter nächtlicher Lauf (Zeit, Dauer, Fehler, Tageswert gespeichert), Dashboard-Build, abgelehnte Meldungen nach Grund, Zeilen je Tabelle und Datenbank-Stand aller Erweiterungen mit dem Befehl für fehlende.
- Zähler: Tabelle `sys` (Tag, Art wie `ping:ok`, `err:429`, n) ohne Kennungen, 400 Tage. Gezählt wird nach der Antwort (`ctx.waitUntil`), eine Meldung wird dadurch nie langsamer oder abgelehnt.
- Letzter nächtlicher Lauf: `syskv` (Schlüssel `cron`).
- **Warnhinweis** unter dem Banner aller Reiter, wenn eine Erweiterung fehlt.
- Optional: Cloudflare-Versions-ID im Reiter System. Dazu in `wrangler.toml` ergänzen: `[version_metadata]` mit `binding = "CF_VERSION_METADATA"`.
- Banner: Dashboard Build 13.

Tests: zusätzlich `node --no-warnings test/test_build13.js`.

## Build 14: Umfragen

Neu sind zwei Tabellen und der Reiter **Umfragen** (`/umfragen`). Einmal ausführen, im Ordner `statistik-worker`:

    npx wrangler d1 execute stats --remote --file=migrate-build14.sql
    npx wrangler deploy

(Mehrfach ausführen schadet nicht. `database_id`, `TEAM_DOMAIN` und `POLICY_AUD` in `wrangler.toml` müssen deine Werte
behalten. Eine Rate-Limit-Regel auf den Hostnamen `stats.…` deckt die neuen Pfade mit ab.)

**Bei den Nutzern erscheint noch nichts:** Dafür braucht es eine Version der Integration mit Umfragen (nächste Stufe).

- **Status:** Entwurf (nur Dashboard) → Test (nur mit Testcode abrufbar) → Läuft (bzw. Geplant bis zum Starttag) → Beendet.
  Nach dem Veröffentlichen sind Fragen und Zielgruppe gesperrt; Enddatum, Anzeige und Ergebnis bleiben änderbar.
  Testantworten werden beim Veröffentlichen gelöscht, ebenso wenn sich die Fragen ändern.
- **Fragen:** höchstens 5, je Auswahlfrage 2–6 Antworten, Sterne 1–5, höchstens 2 Freitexte (freiwillig, 500 Zeichen).
- **Tage** gelten in Weltzeit (UTC), das Enddatum zählt mit.
- **Aufbewahrung:** Antworten 12 Monate nach Ende (nächtlicher Lauf). Die Umfrage selbst bleibt, bis du sie löschst.
- **CSV** je Umfrage; Texte, die mit `= + - @` beginnen, bekommen in allen CSV-Dateien ein `'` davor, damit
  Tabellenprogramme sie nicht als Formel ausführen.

### Eingang

| Anfrage | Zweck |
|---|---|
| `GET /v1/surveys[?test=CODE]` | veröffentlichte Umfragen (laufend, dazu 30 Tage nach Ende), mit `CODE` auch Test-Umfragen. Für alle dieselbe Liste, keine Angaben zur Installation. |
| `POST /v1/surveys/answer` | `{schema:1, survey, rev, rid, version, channel, answers, test?}` – höchstens 4 KB; `rid` = Zufallscode (UUID 4) nur für diese Umfrage. Erneutes Senden ersetzt die Antwort (frühestens nach 10 s). |
| `POST /v1/surveys/forget` | `{survey, rid}` – genau diese Antwort löschen, auch nach dem Ende. |

Antworten: 200 angenommen (mit `result`, wenn freigegeben und ab 10 Antworten) · 400 ungültig · 404 unbekannt ·
409 Fragen inzwischen geändert · 410 beendet · 413 zu groß · 429 zu schnell oder 5.000 Antworten erreicht.
Gefälschte Antworten lassen sich ohne Anmeldung nicht ganz ausschließen.

Tests: zusätzlich `node --no-warnings test/test_build14.js`.

## Build 15: komplettes Fehlerprotokoll je Nutzer (ab 2026.12.1b5)

Worker **und** Datenbank-Erweiterung – in dieser Reihenfolge, **bevor** die Beta 2026.12.1b5 veröffentlicht wird:

    npx wrangler d1 execute stats --remote --file=migrate-build15.sql
    npx wrangler d1 execute stats --remote --file=migrate-build16.sql
    npx wrangler deploy

- **Eingang** `POST /v1/errors/log` (Datei der letzten 24 Stunden, höchstens 200 Zeilen und 200 KB) und `POST /v1/errors/log/forget` (nur die Datei einer Kennung löschen; `/v1/errors/forget` löscht sie mit den Berichten). Antworten: `200` angenommen, `403` Kennung unbekannt (noch kein Fehlerbericht), `409` heute schon erhalten, `429` Speicher voll (5.000 Dateien), `400` ungültig, `503` Migration fehlt.
- **Eine Datei je Kennung, höchstens einmal am Tag:** die neue Datei ersetzt die alte; ein zweiter Upload am selben Tag wird abgelehnt, auch bei einer nachgebauten Integration. Aufbewahrung 30 Tage (nächtlicher Lauf).
- **Schutz:** Nur Kennungen aus `err_reporters` dürfen ablegen (ein Geheimnis in der quelloffenen Integration wäre keins). Jedes Feld wird geprüft und neu zusammengesetzt; Adressen, Entitäten, Kennungen, Schlüssel und Pfade werden ein zweites Mal entfernt.
- **Dashboard** `dash.…/protokolle`: gleiche Fehler aus allen Protokollen in einer Zeile (Nutzer, Treffer, Status), Dateiliste mit Kurzform der Kennung, Textansicht je Protokoll mit „neu“ / „behoben in …“ / „wieder da“ und Download `…/protokolle/<Kennung-kurz>.json`. Alles wird maskiert, der Download kommt als `application/json` mit `nosniff`.


## Build 17: Release-Plan (Reiter „Release“)

Auswählen, welche Pakete aus `beta` und `next` in die nächste stabile Version kommen – nur im Dashboard, also nur für dich sichtbar.
Keine neue Tabelle (alles in `syskv`), aber zwei Secrets im Worker und eins im GitHub-Repo:

    openssl rand -hex 32                              # zufälligen Wert erzeugen = RELEASE_TOKEN
    npx wrangler secret put RELEASE_TOKEN             # diesen Wert einfügen
    npx wrangler secret put GH_TOKEN                  # Fine-grained Token, siehe unten
    npx wrangler deploy

Auf GitHub: Repo → Settings → Secrets and variables → Actions → **New repository secret** `RELEASE_TOKEN` mit demselben Wert.

`GH_TOKEN`: github.com → Settings → Developer settings → Fine-grained tokens → nur Repository `ha-fenster-heizung`,
Berechtigung **Actions: Read and write** (sonst nichts), Ablauf nach Wunsch. Der Worker nutzt ihn nur für `workflow_dispatch`.

- **Eingang** (`stats.…`): `POST /v1/release/plan` (Paket-Katalog aus `pakete.yml`, schickt die Action bei jedem Push auf beta/next)
  und `POST /v1/release/result` (Ergebnis eines Laufs). Beide nur mit `Authorization: Bearer <RELEASE_TOKEN>`, ohne Secret immer 401.
- **Dashboard** `/release`: Pakete mit Risiko, „ab Werk“, „braucht“ (wird automatisch mit angehakt), „weglassen“; Commits ohne Paket;
  „Auswahl speichern“, „Zusammenstellen“ (startet `.github/workflows/release-plan.yml` mit `mode=build`), „Katalog neu einlesen“.
  Unter **Läufe** Status, Pull Request, Link zum Lauf und der Release-Text zum Kopieren.
- Die Action übernimmt die Pakete auf `release-<Version>`, baut, testet und öffnet einen Pull Request nach main
  (dafür in GitHub unter Settings → Actions → General „Allow GitHub Actions to create and approve pull requests“ einschalten,
  sonst kommt ein Link zum Anlegen).

Tests: zusätzlich `node --no-warnings test/test_build17.js`.

## Build 18: richtige Version je Fehler, next-Versionen

- **Fehler zählen unter der Version, in der sie wirklich auftraten.** Die Integration schickt je Fehler die Versionen mit, in denen er
  vorkam (`vers`). Der Bericht geht nur einmal am Tag – trat ein Fehler noch in der alten Version auf und wurde danach aktualisiert,
  trug der nächste Bericht schon die neue Version, und ein behobener Fehler galt fälschlich als „wieder da“ (z. B. f9244a9cb65d:
  aufgetreten in 2026.12.1.3, gemeldet mit 2026.12.1.4). Jetzt zählt die neueste Version aus `vers`, die nicht neuer als die
  Berichtsversion ist; ohne Angabe wie bisher die Berichtsversion. Die Tages-Meldung (welche Version die Installation nutzt) bleibt
  bei der Berichtsversion.
- **next-Versionen (`2026.12.2n47`) werden angenommen** – Versions-Statistik, Fehlerberichte, Fehlerprotokoll und Umfragen. Bisher
  lehnte der Worker sie als ungültige Version ab: next-Installationen fehlten in der Statistik, ihre Fehler kamen nie an. `n` zählt
  wie `b` als Vorabversion der nächsten Stabilen (Kanal „beta“, so wie die Integration ihn schickt).
- Keine Änderung an der Datenbank nötig: einfach neu veröffentlichen (`npx wrangler deploy`).
- Alte Treffer bleiben, wie sie gespeichert wurden. Den falsch zugeordneten Treffer von f9244a9cb65d korrigiert einmalig:

      npx wrangler d1 execute stats --remote --command "UPDATE err_hits SET version='2026.12.1.3' WHERE fp='f9244a9cb65d' AND version='2026.12.1.4'"


## Build 20: Sponsor-Zahlen (ab Schema 4, Integration 2026.12.2b28)

Worker **und** Datenbank-Erweiterung – in dieser Reihenfolge, **bevor** die Integration mit Schema 4 veröffentlicht wird:

    npx wrangler d1 execute stats --remote --file=migrate-build20.sql
    npx wrangler deploy

(Neue Datenbanken: `schema.sql` enthält schon alles. Ohne die Spalte `tier` nimmt der Worker Meldungen weiter an, die Sponsor-Karten zeigen dann einen Hinweis; der Reiter System meldet die fehlende Erweiterung.)

- **Meldung:** `POST /v1/ping` mit Schema 4 enthält zusätzlich `tier` = `none`, `sponsor` oder `max` (nur diese drei Wörter, sonst 400). Die Integration sendet die echte Stufe – ohne Adventskalender-Tagesschlüssel und ohne Entwickler-Zugang. Ältere Schemas laufen unverändert.
- **Dashboard** (Reiter Versionen, unter den Kennzahlen): Karten „Sponsor“ und „Sponsor Max“ (aktive Installationen, 30 Tage, mit Zugängen und Abgängen der letzten 7 Tage), „Sponsor-Anteil“ (unter den Installationen mit Angabe), „Sponsor Max im Kanal next“, die Stufen-Balken inkl. „noch keine Angabe“ (ältere Versionen) und der Verlauf der letzten 12 Wochen.
- **Zugang** = in dieser Woche die Stufe, in der Woche davor eine andere – oder eine neue Installation. Wer vorher nur noch keine Stufe meldete (älteres Update), zählt nicht. In der ersten Woche mit Angabe gibt es noch keine Zu- und Abgänge.
- **CSV:** `/export/sponsoren.csv` – Meldungen je Tag und Stufe (365 Tage), nur Zahlen.
- Gezählt werden **Installationen** mit Zustimmung zur Statistik, nicht Personen. Das Dashboard zeigt nie eine Kennung dazu; „Meine Daten löschen“ entfernt die Stufe mit.

Tests: zusätzlich `node --no-warnings test/test_build20.js`.

## Build 21: Neues Design im Look von „next“ (nur Dashboard, keine Datenbank-Änderung)

Nur der Worker wird neu veröffentlicht: `npx wrangler deploy` (keine Migration).

- Seitenleiste mit Symbolen und Akzentfarbe je Reiter, am Handy als Leiste unten; Kopf als Karte mit gezeichneter Szene je Reiter.
- Alle Symbole und Szenen sind SVG (scharf in jeder Größe), keine Bilddateien.
- Hell und Dunkel: Standard folgt dem Gerät. Die Chips „Hell“, „Dunkel“ und „Auto“ im Kopf setzen einen Cookie (`sw-theme`, Pfad `/theme`, hinter Cloudflare Access). Ein Skript braucht die Seite dafür nicht.
- Alle Farben stehen als Variablen in `src/design.js` (Dunkel wie „next“, Hell dazu abgestimmt).
- Kennzahl „Aktive Installationen“ mit Mini-Verlauf.

### Build 21 · Update per Klick (Reiter „Update“)

Der Worker lässt sich aus dem Dashboard aktualisieren, ohne Terminal. Der Knopf startet die GitHub Action `worker-update.yml`.
Sie führt aus: Tests → Rückspul-Marke der Datenbank (Cloudflare Time Travel, 30 Tage) → Migrationen → Veröffentlichen → `/health` prüfen,
bei falschem Build automatisch zurück auf die vorige Version. Jeder Schritt wird ans Dashboard gemeldet.
Quellen: `main`, `beta`, `next`. „Zurückrollen“ geht per Knopf auf die Version vor dem letzten Update.

Auto-Update ist **standardmäßig aus**. Wenn eingeschaltet, prüft der nächtliche Cron (03:17 UTC), ob die gewählte Quelle neuer ist, und startet dann
einen Lauf, immer mit Tests, Sicherung und Zurückrollen und pro Stand nur einmal.

**Einmal einrichten** (GitHub → Settings → Secrets and variables → Actions):

| Secret | Inhalt |
|---|---|
| `RELEASE_TOKEN` | derselbe Wert wie im Worker (gibt es schon) |
| `CLOUDFLARE_API_TOKEN` | Token mit „Workers Scripts: Bearbeiten“ und „D1: Bearbeiten“ |
| `CLOUDFLARE_ACCOUNT_ID` | Konto-ID |
| `D1_DATABASE_ID` | ID der Datenbank `stats` (`npx wrangler d1 list`) |
| `TEAM_DOMAIN`, `POLICY_AUD` | Werte aus Cloudflare Zero Trust (wie in der lokalen `wrangler.toml`) |

Im Worker braucht es nur `GH_TOKEN` (Actions: Lesen und Schreiben) und `RELEASE_TOKEN`, beides gibt es schon.
Die Dateien `.github/workflows/worker-update.yml` und `.github/scripts/worker_update.sh` müssen auf `main` liegen.
Nur dieser Build: einmalig `npx wrangler deploy` (keine Migration); danach geht es per Knopf.
Rückspulen der Datenbank von Hand: `npx wrangler d1 time-travel restore stats --bookmark=<Marke aus dem Verlauf>`.
Die Datenbank wird bewusst **nicht** als Datei in GitHub abgelegt (öffentliches Repository).

### Build 22 · Release-Radar (Reiter „Releases“)

Neuer Reiter mit der Verbreitung der letzten Versionen: Kurve „Anteil der aktiven Installationen nach Tagen seit Erscheinen“,
Zeit bis 25, 50 und 80 %, Anteil heute, dazu Fehlerquote und Urteil aus der Release-Reife und automatische Beobachtungen
(langsame Verbreitung, Warnungen). Die erste je gemeldete Version zählt nicht als Rollout.
Keine Migration, keine neue Tabelle: nur `npx wrangler deploy` – oder im Dashboard Reiter „Update“.

### Build 23 · Fernschalter (Reiter „Flags“)

Eine kaputte Funktion lässt sich ohne neues Release abschalten. Im Reiter **Flags** legst du einen Schalter mit Namen an
(z. B. `wallbox_kwh`), optional mit Hinweistext und „gilt für Versionen bis …“. Abgeschaltete Schalter liefert der Worker
öffentlich unter `GET /v1/flags` aus (ohne Kennung, 5 Minuten zwischenspeicherbar):

```json
{ "ok": true, "v": 1, "flags": { "wallbox_kwh": { "msg": "Vorübergehend aus", "until": "2026.12.2b28" } } }
```

Wichtig: Die Integration muss diesen Abruf noch einbauen und die Funktion unter dem Namen kennen. Bis dahin ist der Schalter nur die
Server-Seite. Keine Migration (Ablage in `syskv`), bis zu 30 Schalter, die letzten 20 Änderungen stehen im Reiter.

### Build 24 · Fehler-Detektiv (Reiter „Fehler“)

Oben im Reiter „Fehler“ steht eine Karte mit Hinweisen, die sonst Handarbeit wären (nur Rechnung, keine Migration):

- **Vermutlich behoben:** Seit der letzten Version mit dem Fehler melden mindestens 3 Installationen einer neueren Version (seit mindestens 2 Tagen live) ihn nicht mehr. Ein Klick setzt „behoben in …“.
- **Mögliche Duplikate:** gleicher Fehlertyp an derselben Stelle im Code (ohne Zeilennummern); ein Klick führt zusammen.
- **Ohne GitHub-Issue:** offen, mindestens 3 Installationen betroffen. **„Issue anlegen“** erstellt das Issue über die GitHub-Schnittstelle und trägt die Nummer ein.
- **Wieder da:** als behoben markiert, taucht aber in der Fix-Version oder neuer wieder auf.

Für „Issue anlegen“ braucht das Worker-Secret `GH_TOKEN` zusätzlich das Recht **Issues: Read and write** für das Repo (heute reicht es nur für die Action). Ohne das Recht zeigt der Worker die GitHub-Meldung an; das vorausgefüllte „GitHub-Issue anlegen“ auf der Fehlerseite geht weiter. Ohne `GH_TOKEN` fehlt der Knopf in der Karte.

### Build 25 · Rangliste der Erfolge (Reiter „Rangliste“)

Server-Seite der freiwilligen Rangliste der besten 10 (Konzept: „Rangliste der Erfolge“). **Vor dem Veröffentlichen einmal ausführen:**
`npx wrangler d1 execute stats --remote --file=migrate-build25.sql` (neue Tabelle `rang`, nichts wird verändert). Das Update-Dashboard spielt sie selbst ein.

- `POST /v1/rang/submit` – Spitzname, erreichte Stufen je Erfolg, Anzahl geheimer Erfolge je Wertung, Start, Sponsor-Stufe. Der Worker **rechnet die Punkte aus den Stufen neu** (Katalog in `src/rang_katalog.js`) und prüft Stufen, Bonus (höchstens 650) und Challenge-Punkte. Antwort: Top 10, eigener Platz, Teilnehmerzahl.
- `POST /v1/rang/top` – nur Rangliste holen (nur mit bekannter Zufallskennung). `POST /v1/rang/forget` – Eintrag löschen.
- Gewertet werden Sponsoren, die in den letzten 90 Tagen gesendet haben. Reihenfolge: Punkte, bei Gleichstand wer sie zuerst hatte. Ohne Sponsoring: gespeichert, „du hättest Platz …“. Ohne Meldung seit 12 Monaten wird der Eintrag gelöscht.
- Auffällig (erste Meldung mit mehr Punkten als in dieser Zeit denkbar, Sprung über 1.500 Punkte, über 19.000 Punkte) wartet im Reiter **Rangliste** auf „Freigeben“. Dort auch: verstecken, umbenennen, sperren, löschen.
- Namen: Wunsch oder automatisch (z. B. „Sonnenfuchs“), Wortfilter, eindeutig (Sonnenfuchs2). Das Flag `rangliste` im Reiter Flags schaltet das Senden zentral ab.
- **Katalog aktualisieren**, wenn sich die Erfolge in der Integration ändern: `python3 tools/rang_katalog_erzeugen.py <erfolge_katalog.py> <erfolge_geheim.py> > src/rang_katalog.js` (Dateien aus `custom_components/fenster_heizung/kern/` im Zweig next).

### Build 26 · Wochenbericht (Reiter „Bericht“)

Die letzten 7 Tage auf einer Seite, im Vergleich zur Woche davor. Nur Dashboard, **keine neue Tabelle und keine Migration**; alles kommt aus den vorhandenen Tabellen.

- **Kennzahlen:** aktive Installationen (mit Veränderung), neu und weg, Sponsor und Sponsor Max (mit Veränderung), Fehlerquote (nur Installationen mit Zustimmung).
- **Zu erledigen:** automatisch aus den Zahlen. Gemeldet werden ein Einbruch der aktiven Installationen ab 20 % (erst ab 5 Installationen in der Vorwoche), eine um 5 Punkte gestiegene Fehlerquote, neue Fehler mit mindestens 3 betroffenen Installationen, Rangliste-Einträge zur Freigabe, ein fehlgeschlagener oder ausgebliebener nächtlicher Lauf und per Fernschalter abgeschaltete Funktionen. Jede Zeile führt zum passenden Reiter.
- **Versionen, neue Fehler, Rangliste, Umfrage-Antworten** der Woche.
- **Als Text:** derselbe Bericht als kopierbarer Text.
- Fehlt eine Tabelle (alte Datenbank), bleibt der Abschnitt leer, die Seite funktioniert trotzdem.
- Test: `node test/test_build26.js`.

### Build 27 · Rangliste: Aufsteiger des Monats und Platz-Pfeil

Erweitert die Antwort von `/v1/rang/submit` und `/v1/rang/top` um zwei Felder; alte Integrationen ignorieren sie.

- **Neue Tabelle `rang_wk`** (einmal `migrate-build27.sql`; der Update-Knopf macht das selbst): je Teilnehmer und Woche (Montag) die Punkte bei der ersten und der letzten Meldung. Wird mit dem Eintrag gelöscht (Austreten, Löschen im Dashboard) und nach 12 Monaten aufgeräumt. Vor der Migration läuft alles weiter, nur ohne die neuen Felder.
- **`monat`:** „Aufsteiger des Monats“. Gewertet werden die Punkte seit dem Montag vor 28 Tagen (also 4 bis 5 Wochen). Wer neuer ist, zählt ab seiner ersten Meldung; mitgebrachte Punkte zählen nicht. Sortiert nach Zuwachs, dann Gesamtpunkten, dann Namen; nur Zuwachs über 0, nur gewertete Teilnehmer. Enthält `top` (Platz, Name, Rang, Zuwachs, `neu`, `me`), `me` (Platz, Zuwachs) und `seit`.
- **`me.vor`:** Platz gegenüber dem Stand am Ende der Vorwoche. Positiv = aufgestiegen, negativ = abgerutscht, `null` = damals noch nicht dabei. Näherung: Wer erst diese Woche dazukam, fehlt in der Vorwoche-Liste.
- Test: `node test/test_build27.js`.

### Build 28 · Rangliste: Schlüssel-Zentrale

Die Rangliste glaubt der gemeldeten Stufe nicht mehr. Der Worker prüft den Sponsor-Nachweis selbst; ohne bestätigten Nachweis erscheint niemand in der Liste.

- **Schlüssel `FH1-…`:** Unterschrift (Ed25519) mit dem öffentlichen Schlüssel aus der Integration, Ablauf, Sperrliste `sponsor_gesperrt.json` (1 Stunde zwischengespeichert, bei Ausfall gilt der letzte Stand). „Max“ abgelaufen: bis zum Ende des Sponsor-Jahres Sponsor.
- **GitHub-Sponsoring:** Die Integration schickt ihr Token (nur Lesen) mit der Meldung mit. Der Worker fragt GitHub und **speichert das Token nirgends**, nur das Ergebnis. Monatlich gilt die Prüfung 10 Tage, danach muss die Integration das Token neu senden. Einmal-Zahlungen bleiben bis zu ihrem Ende gültig (GitHub zeigt sie nur etwa 30 Tage).
- **Eine Nummer, eine Installation:** Wechsel auf eine andere Installation höchstens alle 7 Tage; die frühere wird „ohne Sponsor“.
- **Gespeichert** wird je Installation nur die Nummer (`k0042` oder `g<GitHub-Nummer>`), der Zustand und das Ablaufdatum (Tabelle `rang_k`, `migrate-build28.sql`). Nie der Schlüssel, nie das Token, nie der Name.
- **Dashboard:** Spalte „Stufe“ zeigt Nummer und Ergebnis („Schlüssel 0042 · geprüft“). Die Antwort an die Integration enthält `schluessel: {state, bis, warte_tage}`.

## Build 29: Tickets statt Support-Chat (ab Integration 2026.12.3n8, 2026.12.3b6, 2026.12.2.3)

Der Support läuft über Tickets im Worker; Telegram meldet nur noch „Neues Ticket“ bzw. „Antwort“.

- **Ingest (`stats.…`):** `POST /v1/tickets/new|reply|close|poll|img|forget`, `GET /v1/tickets/away`. Zugang je Installation über `inst` und `secret` (gespeichert wird nur der Hash).
- **Dashboard (`dash.…`):** Reiter „Tickets“ (`/tickets`): Liste mit Filtern, Ticket mit Verlauf, Diagnose, Antwort mit Bild, Status, Abwesend-Text. Max-Tickets stehen oben.
- **Neue Tabellen** `tinst`, `tickets`, `ticket_msgs` (`migrate-build29.sql`; der Update-Knopf spielt sie selbst ein). Gelöschte Tickets und alles ab 180 Tagen räumt der nächtliche Lauf ab.
- **Telegram (optional):** Secrets `BOT_TOKEN` und `ADMIN_CHAT_ID`; ohne sie gibt es nur das Dashboard.
- Der alte `support-worker/` wird nicht mehr gebraucht.
- Test: `node test/test_build29.js`.

## Build 31: Bericht aus dem Fehler-Check (ab Integration 2027.1.1n9)

- **Diagnose vollständig:** Große Diagnosen werden nicht mehr mitten im Text abgeschnitten. Passt etwas nicht, fallen ganze Teile weg und die Datei bleibt lesbar. Alte, abgeschnittene Diagnosen zeigt das Dashboard weiter an.
- **Bericht am Ticket:** Ergebnis, Prüfkette und Messwerte stehen im Ticket, auch wenn der Bericht erst mit einer Antwort kommt. Als Datei unter `/tickets/<id>/<n>.json`.
- **Liste:** Spalte mit dem Ergebnis und Filter danach (`?e=`).
- Keine Datenbank-Änderung.
- Test: `node test/test_build31.js`.

## Build 32: Reiter „Server“ (Tickets und Fehler-Checks vom eigenen Server)

- **Reiter `/server`:** alles vom Strom & Wärme Server (Repository `strom-waerme-server`), getrennt von der Integration: Überblick, Fehler-Checks, Tickets, Abstürze, Versionen.
- **Ingest (`stats.…`):** `POST /v1/server/tickets/new|reply|close|poll|forget`, `POST /v1/server/stand|absturz|vergiss`.
- **Anonym:** Zufallsnummer mit Geheimnis (nur als Hash gespeichert), kein Name, keine IP-Adresse. Version und Abstürze kommen nur mit Zustimmung.
- **Neue Tabellen** `srv_*` (`migrate-build32.sql`; der Update-Knopf spielt sie selbst ein). Gelöstes wird nach 180 Tagen gelöscht.
- Test: `node test/test_build32.js`.

## Build 33: „behoben in“ mit next-Versionen

- **Fehler › Status:** Das Feld „behoben in Version“ nimmt auch next-Versionen an (z. B. 2027.1.1n28). Bisher blockierte der Browser das Speichern.
- **Versionsseite:** `/version/<Version>` öffnet auch für next-Versionen.
- **Versionen › Aktive Installationen:** zeigt zusätzlich, wie viele Installationen gestern gemeldet haben.
- Keine Datenbank-Änderung.
- Test: `node test/test_build33.js`.

## Build 34: Reiter „Abrechnungen“ (Support der Tablet-App „Abrechnungen im Plus“ ab 0.1.1)

- **Eigener Reiter `/app`:** Meldungen aus der App mit Screenshot, Verlauf, Antwort, Status, „Behoben in Version“, Sperren und Löschen. Getrennt von „Tickets“ und „Server“.
- **Ingest (`stats.…`):** `POST /v1/app/new|reply|close|poll|forget`. Zugang je Tablet über `inst` und `secret` (gespeichert wird nur der Hash). Bilder nur als JPEG.
- **Grenzen:** je Tablet 6 Nachrichten in der Stunde, 20 am Tag, 10 offene Meldungen; für alle zusammen 60 in der Stunde und 300 am Tag.
- **Telegram (optional):** Hinweis mit Link, wenn `BOT_TOKEN` und `ADMIN_CHAT_ID` gesetzt sind. Text und Bild gehen nie mit, nur die Art der Meldung.
- **Abwesend-Text:** Der Text aus dem Reiter „Tickets“ erscheint auch in der App.
- **Neue Tabellen** `app_inst`, `app_tickets`, `app_msgs` (`migrate-build34.sql`; der Update-Knopf spielt sie selbst ein). Gelöstes räumt der nächtliche Lauf nach 180 Tagen ab.
- Test: `node test/test_build34.js`.

## Build 35: Maddog3010 Zentrale – neue Gliederung und Startseite

Nur der Worker – keine Datenbank-Änderung, kein Update der Integration, des Servers oder der App.

- **Name** nur in der Anzeige (`NAME` in `src/navi.js`). Unverändert bleiben Ordner, Cloudflare-Name `stats-stromwaerme`, Datenbank `stats` und beide Adressen: Ein anderer Cloudflare-Name würde einen neuen Worker ohne Secrets anlegen, und die Adressen sind in allen Installationen fest eingetragen.
- **Start** (`/`): offene Tickets aller Projekte in einer Liste, neue Fehler, wartende Ideen, Rangliste, Abstürze, alle Bereiche. Die Versionen liegen jetzt unter `/versionen`, alle anderen Adressen sind gleich.
- **Bereiche** statt 15 einzelner Reiter: Ein neuer Reiter wird nur in `BEREICHE` (`src/navi.js`) eingetragen, dazu Farbe, Symbol, Szene und `HREF` in `src/design.js`.

## Build 36: eigenes Repository

Der Quelltext zieht nach `Maddog3010/maddog3010-zentrale` um (Zweig `main`). Der Reiter „Update“ kennt zwei Quellen: **Zentrale** (neues Repository, `update.yml`) und **next (alt)** (bisheriger Weg, nur für den Übergang). `main` und `beta` von `ha-fenster-heizung` entfallen, weil sie ältere Stände haben. Keine Datenbank-Änderung.
