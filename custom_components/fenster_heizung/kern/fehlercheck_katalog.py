"""next2 N17 – Fehler-Check: der Katalog (rein, ohne Home Assistant).

Eine Zeile je Auswahl: (Kennung, Text, Bausteine, Suchwörter). Die Bausteine sagen, was `fehlercheck.py` dafür prüft; daraus entsteht auch die
graue Zeile unter der Auswahl. So gibt es keine Auswahl ohne Prüfung (tests/test_next2_fehlercheck.py achtet darauf).
Kennungen nie ändern: Sie stehen in Berichten und Tickets.
"""
from __future__ import annotations

from typing import Any

BAUSTEINE: dict[str, str] = {
    "m": "Sensoren",
    "e": "eingetragene Geräte",
    "v": "letzte Änderungen",
    "p": "Entscheidungen",
    "f": "Programmfehler",
    "g": "Thermostate und Kontakte",
    "b": "Meldedienste",
    "s": "Sicherungen",
    "x": "Zustand des Moduls",
    "n": "Eingriffe von außen",
    "r": "Rechte und Stufe",
    "z": "Verlauf in Home Assistant",
    "A": "Messung auf dieser Seite",
    "T": "dein nächster Tipp",
    "H": "Antwortzeiten",
}

# Gruppe: (Titel, Symbol, Auswahl). Diese Gruppen gelten für jedes Modul und für „Kein bestimmtes Modul“.
GRUPPEN: dict[str, tuple[str, str, list[tuple[str, str, str, str]]]] = {
    "anz": ("Anzeige", "image", [
        ("flackert", "Seite flackert oder springt", "Af", "zuckt wackelt blinkt springt flimmert hüpft"),
        ("abgeschnitten", "Text oder Wert ist abgeschnitten", "Af", "punkte zu lang fehlt hinten kürzt"),
        ("ueberdeckt", "Etwas überdeckt etwas anderes", "Af", "verdeckt liegt über doppelt übereinander"),
        ("lesbar", "Schrift ist nicht lesbar", "Af", "kontrast dunkel hell blass farbe thema"),
        ("leer", "Seite bleibt leer oder lädt ewig", "AHfx", "weiß schwarz lädt hängt dreht nichts"),
        ("bild_fehlt", "Bild, Symbol oder Diagramm fehlt", "Afz", "grafik kurve icon foto"),
        ("veraltet", "Werte sind veraltet oder kurz auf 0", "AHmz", "alt null steht aktualisiert nicht"),
        ("ein_geraet", "Nur auf einem Gerät falsch", "Af", "handy tablet ipad iphone browser app safari"),
    ]),
    "bed": ("Bedienung", "hand", [
        ("knopf", "Knopf reagiert nicht", "TfHr", "taste tippen drücken klick geht nicht hängt"),
        ("klappt_zu", "Auswahl oder Fenster klappt zu", "Af", "menü schließt dropdown liste"),
        ("eingabe_weg", "Eingabe geht beim Tippen verloren", "Af", "text tastatur feld verschwindet"),
        ("wischen", "Wischen oder Ziehen geht nicht", "Tf", "finger touch verschieben schieben"),
        ("scrollt", "Seite scrollt von selbst", "Af", "springt nach oben rutscht"),
        ("ging_nicht", "Meldung „Das ging nicht“", "fHr", "fehler meldung unknown error"),
    ]),
    "ein": ("Einstellungen", "sliders", [
        ("weg", "Einstellungen sind verschwunden", "svf", "gelöscht leer zurückgesetzt weg verloren"),
        ("speichern", "Speichern geht nicht", "fHrs", "sichern übernimmt nicht"),
        ("springt_zurueck", "Wert springt zurück", "vsf", "ändert sich zurückgesetzt"),
        ("fehlt_auswahl", "Gerät oder Sensor fehlt in der Auswahl", "me", "finden liste entität"),
        ("rueckgaengig", "Rückgängig oder Wiederherstellen geht nicht", "vsr", "zurück sicherung"),
        ("bereich_fehlt", "Bereich oder Modul fehlt", "rv", "ausgeblendet menü nicht da"),
    ]),
    "mel": ("Meldungen", "bell", [
        ("kommt_nicht", "Meldung kommt nicht an", "bfx", "benachrichtigung push handy nachricht"),
        ("doppelt", "Meldung kommt doppelt", "bpx", "zweimal mehrfach"),
        ("zu_spaet", "Meldung kommt zu spät", "bmp", "verzögert später"),
        ("grundlos", "Meldung kommt ohne Grund", "mpx", "falsch unnötig"),
        ("falsche_person", "Falsche Person bekommt sie", "bv", "empfänger anderer"),
        ("hoert_nicht_auf", "Meldung hört nicht auf", "mpx", "immer wieder nervt"),
    ]),
}

# Nur ohne Modul („Kein bestimmtes Modul“)
ALLGEMEIN: dict[str, tuple[str, str, list[tuple[str, str, str, str]]]] = {
    "upd": ("Start, Update, Tempo", "clock", [
        ("seit_update", "Seit dem Update geht etwas nicht", "fv", "neue version aktualisiert"),
        ("nach_neustart", "Nach dem Neustart falsch", "mefz", "restart start"),
        ("langsam", "Alles ist langsam", "HAz", "träge dauert lange tempo"),
        ("absturz", "App stürzt ab", "f", "beendet schließt sich crash"),
        ("modul_startet_nicht", "Modul startet nicht", "fr", "nicht geladen"),
        ("ha_fehler", "Home Assistant meldet einen Fehler", "f", "protokoll log rot"),
    ]),
    "spo": ("Sponsor, Tablet, Personen", "star", [
        ("freischaltung", "Freischaltung wird nicht erkannt", "rH", "sponsor max schlüssel github lounge"),
        ("tablet_schlaf", "Tablet wacht nicht auf oder bleibt an", "xe", "fully display bildschirm bewegung"),
        ("pin", "PIN geht nicht", "x", "code sperre tablet"),
        ("person", "Person falsch zu Hause oder weg", "xe", "anwesenheit standort abwesend icloud"),
        ("tag", "Tag oder Karte löst nichts aus", "xf", "nfc rfid scannen aufkleber"),
        ("sicherung", "Sicherung läuft nicht", "xs", "backup webdav smb"),
    ]),
}

# Modul-Kurzzeichen -> Auswahl zu „Es regelt, rechnet oder zeigt falsch“
MODULE: dict[str, list[tuple[str, str, str, str]]] = {
    "st": [
        ("karte_fehlt", "Karte oder Kachel fehlt", "rv", "startseite heute"),
        ("hinweis_alt", "Hinweis ist überholt", "mgx", "veraltet hinweis"),
        ("tablet_seite", "Tablet-Seite öffnet nicht", "xf", "wand dock cockpit"),
        ("lounge_wert", "Lounge-Wert falsch", "rf", "erfolge punkte rangliste"),
    ],
    "ra": [
        ("falscher_raum", "Gerät steht im falschen Raum", "xe", "bereich zuordnung"),
        ("geraet_fehlt", "Gerät fehlt", "xe", "nicht da"),
        ("grundriss", "Grundriss wird nicht gespeichert", "sf", "zeichnen plan"),
        ("plan_schaltet_nicht", "Plan schaltet nicht", "prx", "hausplan freigabe"),
        ("bericht", "Bericht zeigt falsche Zahlen", "mz", "ergebnis ersparnis"),
    ],
    "fh": [
        ("nicht_warm", "Raum wird nicht warm", "mgxpv", "kalt heizt nicht friere"),
        ("zu_warm", "Raum wird zu warm", "mgxpv", "heiß überheizt"),
        ("ventil_zu", "Ventil bleibt zu", "gxnm", "thermostat null prozent"),
        ("nach_lueften", "Thermostat bleibt nach dem Lüften kalt", "gxpn", "5 grad fenster zu"),
        ("fenster_offen", "Fenster offen, Heizung läuft weiter", "gxpv", "pausiert nicht lüften"),
        ("pause_grundlos", "Pause ohne offenes Fenster", "gxp", "aus obwohl zu"),
        ("heizplan", "Heizplan wird nicht befolgt", "xpnv", "zeitplan uhrzeit absenkung"),
        ("absenkung", "Absenkung endet nicht", "xpe", "abwesend urlaub zurück"),
        ("temperatur", "Temperatur im Raum stimmt nicht", "mgx", "fühler sensor falsch"),
        ("heizer", "Elektroheizer läuft falsch", "mxpe", "heizlüfter überschuss frost"),
        ("entfeuchter", "Luftentfeuchter läuft falsch", "mxpe", "feuchte standort"),
    ],
    "ww": [
        ("nicht_warm", "Wasser wird nicht warm", "mxpv", "kalt dusche"),
        ("zu_heiss", "Wasser wird zu heiß", "mxv", "verbrühen"),
        ("stab_aus", "Heizstab läuft nicht trotz Sonne", "mxpv", "überschuss pv"),
        ("stab_netz", "Heizstab zieht Netzstrom", "mxp", "teuer bezug"),
        ("zirkulation", "Zirkulation läuft zur falschen Zeit", "xpv", "pumpe"),
        ("legionellen", "Legionellenschutz bricht ab", "mxpf", "60 grad"),
        ("speicher", "Speicher zeigt falsche Temperatur", "mv", "oben mitte unten"),
    ],
    "en": [
        ("wert", "Verbrauch oder Ertrag falsch", "mxv", "stimmt nicht summe"),
        ("faktor", "Faktor 1000 daneben", "m", "wh kwh einheit viel zu hoch"),
        ("vorzeichen", "Netz oder Akku verkehrt herum", "mxv", "minus einspeisung bezug"),
        ("luecken", "Tage oder Stunden fehlen", "mzf", "lücke leer diagramm"),
        ("neustart", "Nach einem Neustart zu wenig", "mz", "zähler verloren"),
        ("kosten", "Kosten oder Ersparnis falsch", "mxv", "euro preis"),
        ("speicher2", "Zweiter Speicher fehlt", "mv", "batterie akku"),
        ("dashboard", "Weicht vom Energie-Dashboard ab", "mz", "anders vergleich"),
    ],
    "gs": [
        ("nicht_erkannt", "Gerät wird nicht als laufend erkannt", "mxe", "startet läuft"),
        ("ende", "Durchlauf endet zu früh oder nie", "mxv", "fertig hängt"),
        ("programm", "Programm falsch erkannt", "xm", "eco"),
        ("startzeit", "Keine oder unsinnige Startzeit", "xfm", "beste zeit empfehlung"),
        ("kosten", "Kosten je Lauf falsch", "mxv", "preis euro"),
        ("standby", "Standby-Wert falsch", "mx", "leerlauf"),
        ("erinnerung", "Erinnerung kommt nicht", "bxp", "melden fertig"),
    ],
    "rb": [
        ("faehrt_nicht", "Rollladen fährt nicht", "xpenv", "bewegt sich nicht klemmt antrieb schließt öffnet"),
        ("zu_oft", "Fährt zu oft", "xpnv", "ständig dauernd immer wieder hoch runter"),
        ("falsche_zeit", "Fährt zur falschen Zeit", "xpnv", "zu früh zu spät nachts morgens abends uhrzeit"),
        ("richtung", "Fährt in die falsche Richtung", "xev", "andersherum verkehrt prozent stellung"),
        ("hitze", "Hitzeschutz schließt nicht oder grundlos", "xpmv", "sonne schatten heiß wolken"),
        ("markise", "Markise fährt nicht ein oder nicht aus", "xpemnv", "wind regen draußen terrasse"),
    ],
    "ev": [
        ("laedt_nicht", "Auto lädt nicht", "xpmnv", "wartet startet keine ladung"),
        ("ohne_sonne", "Lädt trotz fehlender Sonne", "xpmv", "netz nachts"),
        ("bricht_ab", "Ladung bricht immer wieder ab", "xpnm", "stoppt unterbricht"),
        ("schwankt", "Leistung oder Phasen schwanken", "xpm", "ampere hoch runter"),
        ("limit", "Ladelimit wird überfahren", "xmpv", "100 prozent voll"),
        ("abfahrt", "Ziel bis zur Abfahrt nicht erreicht", "xpv", "zu spät leer"),
        ("sperre", "Preissperre greift falsch", "xmpv", "teuer preis"),
        ("akku_leer", "Hausakku entlädt sich ins Auto", "xmv", "batterie"),
        ("fahrzeug", "Falsches Fahrzeug erkannt", "xv", "karte gast unbekannt"),
        ("ladung_fehlt", "Ladung fehlt oder ist doppelt", "xzf", "statistik liste"),
        ("nicht_erreichbar", "Wallbox nicht erreichbar", "xef", "offline verbindung"),
    ],
    "wx": [
        ("fehlt", "Warnung fehlt", "xmev", "sturm unwetter nicht gewarnt"),
        ("zu_unrecht", "Warnung zu Unrecht", "xmp", "falsch"),
        ("bleibt", "Warnung verschwindet nicht", "xm", "steht noch"),
        ("ort", "Falscher Ort oder falsche Werte", "xmv", "stadt region"),
        ("regen", "Regen oder Wind falsch", "mx", "wetterstation"),
        ("aktion", "Aktion wurde nicht ausgeführt", "xpe", "rollladen markise"),
    ],
    "ga": [
        ("plan", "Plan ist verschoben oder leer", "sf", "karte weg"),
        ("speichern", "Elemente gehen beim Speichern verloren", "sf", "weg"),
        ("feuchte", "Bodenfeuchte falsch", "me", "sensor"),
        ("startet_nicht", "Bewässerung startet nicht", "x", "ventil regner"),
    ],
    "sf": [
        ("fehlt", "Melder fehlt oder wird falsch erkannt", "xe", "nicht da art"),
        ("weg", "Melder nicht erreichbar", "xe", "offline"),
        ("fehlalarm", "Fehlalarm", "xp", "falsch ausgelöst"),
        ("aktion", "Alarm-Aktion lief nicht", "xbe", "licht rollladen"),
        ("batterie", "Batteriewarnung falsch", "xe", "leer"),
        ("selbsttest", "Selbsttest schlägt fehl", "xb", "prüfung"),
    ],
    "dt": [
        ("fehlen", "Preise fehlen", "xmf", "keine leer"),
        ("morgen", "Preise für morgen fehlen", "x", "tibber octopus 13 uhr"),
        ("falsch", "Preis stimmt nicht", "xmv", "cent aufschlag"),
        ("fenster", "Günstige Zeit ist falsch", "xm", "beste stunden"),
        ("alarm", "Preisalarm kommt nicht", "bxv", "melden grenze"),
        ("vergleich", "Tarifvergleich ist falsch", "xzv", "lohnt sich"),
    ],
    "wa": [
        ("termin", "Termin fehlt oder ist falsch", "xs", "datum fällig"),
        ("erledigt", "Erledigt wird nicht übernommen", "fxs", "abhaken"),
        ("garantie", "Garantie kommt nicht an", "xf", "haus-akte webhook"),
    ],
    "sp": [
        ("fehlt", "Prognose fehlt", "xmf", "leer keine"),
        ("zu_hoch", "Prognose viel zu hoch", "xm", "doppelt"),
        ("zu_niedrig", "Prognose viel zu niedrig", "xm", "anlage fehlt"),
        ("kurve", "Ertrag passt nicht zur Kurve", "xmz", "verschoben"),
        ("treffer", "Treffsicherheit wirkt falsch", "xz", "genau"),
    ],
    "mu": [
        ("fehlt", "Termin fehlt", "xef", "kalender abholung"),
        ("falsche_tonne", "Falsche Tonne", "xv", "papier gelb rest"),
        ("erinnerung", "Erinnerung falsch oder fehlt", "xbv", "abend morgen"),
    ],
    "li": [
        ("reagiert_nicht", "Lampe reagiert nicht", "ex", "schaltet nicht"),
        ("fehlt", "Lampe fehlt", "ex", "nicht da"),
        ("szene", "Szene schaltet falsch", "ef", "stimmung"),
        ("farbe", "Helligkeit oder Farbe falsch", "ex", "dimmen"),
    ],
    "ef": [
        ("wert", "Kachel zeigt falschen Wert", "xmv", "falsch"),
        ("richtung", "Fluss läuft falsch herum", "xmv", "pfeil vorzeichen"),
        ("verbrauch", "Hausverbrauch unmöglich", "xm", "minus negativ"),
        ("linie", "Linie fehlt oder bleibt stehen", "xm", "animation"),
        ("anordnung", "Anordnung geht verloren", "sf", "verschoben"),
        ("zeitreise", "Zeitreise zeigt nichts", "zf", "gestern tag"),
    ],
    "abrechnung": [
        ("nachzahlung", "Nachzahlung wirkt falsch", "xm", "abschlag guthaben"),
        ("zaehler", "Zählerstand falsch", "xm", "ablesung"),
        ("gas", "Gas in kWh falsch", "xm", "brennwert"),
        ("vertrag", "Vertrag lässt sich nicht speichern", "fs", "tarif"),
        ("verguetung", "Vergütung fehlt", "xm", "einspeisung"),
    ],
    "saugroboter": [
        ("startet_nicht", "Roboter startet nicht", "xe", "fährt nicht"),
        ("raum", "Falscher Raum", "xe", "zuordnung"),
        ("karte", "Karte fehlt", "xe", "bild"),
        ("wartung", "Wartungswerte falsch", "xe", "bürste filter"),
    ],
}
# Noch nicht fertige Module: nur die Gruppen, die überall gelten
ENTWURF = ("lu", "wp", "pl", "bt", "mk")
TITEL = {"st": "Karten, Tablet, Lounge", "ra": "Räume, Plan, Bericht"}
UNKLAR = ("unklar", "Passt nicht oder weiß ich nicht", "mexpgfbvsnrzAH", "keine ahnung sonstiges anderes")
WANN = (("jetzt", "Gerade jetzt"), ("heute", "Heute, zu einer Uhrzeit"), ("tag", "An einem anderen Tag"), ("immer", "Immer"),
        ("manchmal", "Immer wieder mal"), ("nachts", "Nur nachts"), ("neustart", "Nur nach einem Neustart"))
DAVOR = (("nichts", "Nichts davon"), ("update", "Update von Strom & Wärme"), ("ha", "Update von Home Assistant"), ("einstellung", "Neue Einstellung"),
         ("geraet", "Neues Gerät"), ("batterie", "Batterie gewechselt"), ("netz", "Router oder WLAN"))
# Zuerst handeln, dann prüfen
DRINGEND = {
    "ww.zu_heiss": "Vorsicht beim Aufdrehen: Verbrühungsgefahr. Schalte den Erzeuger im Zweifel am Gerät aus.",
    "sf.weg": "Dieser Melder warnt im Moment vielleicht nicht. Prüfe ihn bitte direkt am Gerät.",
    "sf.fehlalarm": "Behandle einen Alarm als echt, bis du nachgesehen hast. Der Fehler-Check ersetzt das nicht.",
    "sf.fehlt": "Ein fehlender Melder warnt hier nicht. Sein eigener Alarmton am Gerät funktioniert davon unabhängig.",
    "sf.selbsttest": "Drücke zusätzlich die Prüftaste direkt am Melder.",
}


def gruppen(modul: str) -> list[tuple[str, str, str, list[tuple[str, str, str, str]]]]:
    """[(Kürzel, Titel, Symbol, Auswahl)] für ein Modul; leer = „Kein bestimmtes Modul“."""
    out: list[tuple[str, str, str, list[tuple[str, str, str, str]]]] = []
    if modul in MODULE:
        out.append(("mod", TITEL.get(modul, "Regeln, Werte, Kosten"), "modules", MODULE[modul]))
    if not modul:
        out += [(k, t, i, L) for k, (t, i, L) in ALLGEMEIN.items()]
    out += [(k, t, i, L) for k, (t, i, L) in GRUPPEN.items()]
    return out


def punkt(modul: str, gruppe: str, kennung: str) -> dict[str, Any] | None:
    """Eine Auswahl finden: {id, text, b}."""
    if kennung == UNKLAR[0]:
        return {"id": f"{modul or 'alle'}.unklar", "text": UNKLAR[1], "b": UNKLAR[2]}
    for k, _t, _i, L in gruppen(modul):
        if k == gruppe:
            for i, t, b, _w in L:
                if i == kennung:
                    return {"id": f"{modul or 'alle'}.{i}" if k == "mod" else f"{modul or 'alle'}.{k}.{i}", "text": t, "b": b}
    return None


def prueft(b: str) -> str:
    """Graue Zeile unter der Auswahl."""
    L = [BAUSTEINE[x] for x in b]
    return "Prüft " + (L[0] if len(L) == 1 else ", ".join(L[:-1]) + " und " + L[-1])


def anzahl() -> tuple[int, int]:
    allg = sum(len(L) for _, _, L in GRUPPEN.values()) + sum(len(L) for _, _, L in ALLGEMEIN.values())
    return allg, sum(len(L) for L in MODULE.values())


def fuer_seite(aktiv: list[str], namen: dict[str, str]) -> dict[str, Any]:
    """Katalog für die Oberfläche: nur eingeschaltete Module."""
    def zeilen(L: list[tuple[str, str, str, str]]) -> list[dict[str, str]]:
        return [{"id": i, "t": t, "p": prueft(b), "w": w, "b": b} for i, t, b, w in L]
    mods = [*(m for m in ("st", "ra")), *(m for m in aktiv if m in MODULE or m in ENTWURF)]
    return {
        "module": [{"id": m, "n": namen.get(m) or {"st": "Startseite, Tablet und Lounge", "ra": "Räume, Plan und Bericht"}.get(m, m), "g": [{"id": k, "t": t, "i": i, "o": zeilen(L)} for k, t, i, L in gruppen(m) if k == "mod"]} for m in mods],
        "alle": [{"id": k, "t": t, "i": i, "o": zeilen(L)} for k, (t, i, L) in GRUPPEN.items()],
        "ohne": [{"id": k, "t": t, "i": i, "o": zeilen(L)} for k, (t, i, L) in ALLGEMEIN.items()],
        "wann": [list(x) for x in WANN], "davor": [list(x) for x in DAVOR], "unklar": {"id": UNKLAR[0], "t": UNKLAR[1], "p": "Prüft alles und zeigt nur, was auffällt", "b": UNKLAR[2]},
        "dringend": DRINGEND, "n": list(anzahl()),
    }
