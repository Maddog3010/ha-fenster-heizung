"""Pflanzenkatalog des neuen Gartens (Modul 10, Anbau): 55 Pflanzen mit 164 Sorten, Kalender, Pflege, Wasserbedarf und Ernte.

Reine Daten ohne Home-Assistant-Importe. Die Werte sind eine eigene Zusammenstellung nach allgemein üblichen Anbauangaben
für Mitteleuropa (Freiland, Richtwerte). Sie hängen von Lage, Sorte und Wetter ab. Monate: 1 bis 12. Reicht ein Zeitraum über den
Jahreswechsel (zum Beispiel Ernte von 10 bis 2), steht der Anfangsmonat vor dem Endmonat.

Eigene Sorten sind erlaubt: Beim Anlegen ist die Sorte ein freier Text, die Sorten hier sind nur Vorschläge.
"""
from __future__ import annotations

from typing import Any

ARTEN: dict[str, str] = {"gemuese": "Gemüse", "kraeuter": "Kräuter", "obst": "Beeren und Obst", "baum": "Obstbäume"}
ZEHRER: dict[str, str] = {"schwach": "Schwachzehrer", "mittel": "Mittelzehrer", "stark": "Starkzehrer"}
LICHT: dict[str, str] = {"sonne": "sonnig", "halb": "halbschattig"}
WASSER: dict[str, str] = {
    "1": "wenig: nur bei langer Trockenheit gießen",
    "2": "mittel: etwa einmal pro Woche durchdringend gießen",
    "3": "viel: gleichmäßig feucht halten, bei Hitze täglich prüfen",
}
BILDER = ("frucht", "gurke", "paprika", "kuerbis", "schote", "wurzel", "rueben", "knolle", "zwiebel", "lauch", "blatt", "kohl",
          "kolben", "kraut", "beere", "traube", "stiel", "baum")

# (Schlüssel, Name, Art, Bild, Farbe, Zehrer, Licht, Wasser 1-3, Abstand cm, Aussaat, Pflanzung, Ernte, Sorten, Pflege, Erntehinweis)
_ROWS: tuple[tuple[Any, ...], ...] = (
    # ---- Gemüse (30)
    ("tomate", "Tomate", "gemuese", "frucht", "#ef4444", "stark", "sonne", 3, 50, (3, 4), (5, 6), (7, 10),
     ("Moneymaker", "Roma", "Sungold", "Ochsenherz", "Harzfeuer", "Matina"),
     "Ausgeizen, an einem Stab hochbinden, gleichmäßig am Wurzelbereich gießen, nicht über die Blätter. Mulchen und alle zwei Wochen düngen.",
     "Ernten, wenn die Frucht ganz durchgefärbt ist."),
    ("gurke", "Gurke", "gemuese", "gurke", "#22c55e", "stark", "sonne", 3, 50, (4, 5), (5, 6), (7, 9),
     ("Marketmore", "Delikatess", "Chinesische Schlange", "Libelle"),
     "An einer Rankhilfe ziehen, regelmäßig und mit mildem Wasser gießen, nie austrocknen lassen. Früchte oft ernten, dann trägt die Pflanze weiter.",
     "Ernten, solange die Frucht glatt und fest ist."),
    ("paprika", "Paprika", "gemuese", "paprika", "#f59e0b", "stark", "sonne", 2, 50, (2, 3), (5, 6), (7, 10),
     ("Neusiedler Ideal", "California Wonder", "Pusztagold"),
     "Warm und geschützt stellen, erst nach den Eisheiligen auspflanzen. Gleichmäßig gießen, Königsblüte entfernen, alle zwei Wochen düngen.",
     "Grün ernten ist möglich, die Farbreife schmeckt süßer."),
    ("zucchini", "Zucchini", "gemuese", "gurke", "#16a34a", "stark", "sonne", 3, 100, (4, 5), (5, 6), (6, 10),
     ("Diamant", "Black Beauty", "Gold Rush", "Costata Romanesco"),
     "Viel Platz und Nährstoffe, am Boden gießen. Früchte jung und häufig ernten, sonst bildet die Pflanze weniger neue.",
     "Ernten bei 15 bis 20 Zentimetern Länge."),
    ("kuerbis", "Kürbis", "gemuese", "kuerbis", "#f97316", "stark", "sonne", 3, 100, (4, 5), (5, 6), (9, 10),
     ("Hokkaido", "Butternut", "Muscade de Provence", "Spaghettikürbis"),
     "Sehr viel Platz, Kompost und Wasser. Triebe nach der Fruchtbildung kürzen, Früchte auf Holz oder Stroh legen.",
     "Reif, wenn der Stiel verholzt ist und die Schale hart klingt."),
    ("aubergine", "Aubergine", "gemuese", "frucht", "#7c3aed", "stark", "sonne", 3, 60, (2, 3), (5, 6), (7, 9),
     ("Black Beauty", "Violetta lunga"),
     "Sehr warm und windgeschützt, am besten im Gewächshaus. Gleichmäßig gießen, regelmäßig düngen, Früchte ausdünnen.",
     "Ernten, wenn die Haut glänzt und auf Druck leicht nachgibt."),
    ("buschbohne", "Buschbohne", "gemuese", "schote", "#4ade80", "schwach", "sonne", 2, 40, (5, 7), None, (7, 9),
     ("Saxa", "Maxi", "Purple Teepee"),
     "Erst nach den Eisheiligen säen, anhäufeln, gleichmäßig gießen. Nicht tief hacken, die Wurzeln sind flach.",
     "Ernten, solange die Hülsen zart sind und die Körner noch nicht dick."),
    ("stangenbohne", "Stangenbohne", "gemuese", "schote", "#16a34a", "schwach", "sonne", 2, 40, (5, 6), None, (7, 10),
     ("Neckarkönigin", "Blauhilde", "Preisgewinner"),
     "Rankhilfe von mindestens 2 Metern stellen, nach den Eisheiligen säen, bei Trockenheit gießen. Rohe Bohnen sind giftig, nur gekocht essen.",
     "Regelmäßig pflücken, dann blüht die Pflanze weiter."),
    ("erbse", "Erbse", "gemuese", "schote", "#84cc16", "schwach", "sonne", 2, 10, (3, 6), None, (6, 8),
     ("Kelvedon Wonder", "Sugar Snap", "Rheinperle"),
     "Früh säen, mit Reisig stützen, bei Blüte und Hülsenbildung gleichmäßig gießen. Keine frische Düngung.",
     "Ernten, wenn die Hülsen prall sind, Zuckererbsen früher."),
    ("moehre", "Möhre", "gemuese", "wurzel", "#f97316", "mittel", "sonne", 2, 5, (3, 7), None, (6, 11),
     ("Nantaise", "Rodelika", "Purple Haze", "Pariser Markt"),
     "Lockerer, steiniger Boden, früh vereinzeln, gleichmäßig feucht halten. Mit Zwiebeln mischen gegen die Möhrenfliege.",
     "Ernten, wenn die Wurzel Fingerdicke hat, Lagermöhren im Herbst."),
    ("radieschen", "Radieschen", "gemuese", "rueben", "#e11d48", "schwach", "halb", 2, 5, (3, 9), None, (4, 10),
     ("Cherry Belle", "Eiszapfen", "French Breakfast"),
     "Schnellwüchsig, immer feucht halten, sonst werden sie holzig und scharf. Alle zwei Wochen nachsäen.",
     "Nach 4 bis 6 Wochen ernten, nicht zu spät."),
    ("rote_bete", "Rote Bete", "gemuese", "rueben", "#9d174d", "mittel", "sonne", 2, 10, (4, 7), None, (7, 11),
     ("Detroit", "Chioggia", "Cylindra"),
     "Vereinzeln, gleichmäßig gießen, Hacken ohne die Rüben zu verletzen. Vor dem Frost ernten.",
     "Ernten bei Tennisballgröße, kleinere Rüben sind zarter."),
    ("kartoffel", "Kartoffel", "gemuese", "knolle", "#d6a354", "mittel", "sonne", 2, 35, None, (4, 5), (6, 10),
     ("Linda", "Annabelle", "Adretta", "Laura"),
     "Vorgekeimte Knollen legen, zweimal anhäufeln, bei Blüte gießen. Auf Kraut- und Knollenfäule achten.",
     "Frühkartoffeln nach der Blüte, Lagerkartoffeln wenn das Kraut abgestorben ist."),
    ("zwiebel", "Zwiebel", "gemuese", "zwiebel", "#d4a373", "mittel", "sonne", 1, 10, (3, 4), (3, 4), (7, 9),
     ("Stuttgarter Riesen", "Sturon", "Red Baron"),
     "Steckzwiebeln flach setzen, Unkraut fernhalten, nur bei Trockenheit gießen. Im Sommer das Gießen ganz einstellen.",
     "Ernten, wenn das Laub gelb ist und umknickt, dann trocknen lassen."),
    ("knoblauch", "Knoblauch", "gemuese", "zwiebel", "#e7e5e4", "mittel", "sonne", 1, 15, None, (3, 4), (7, 8),
     ("Thermidrome", "Messidrome"),
     "Einzelne Zehen 5 Zentimeter tief stecken, trocken halten, Unkraut jäten. Im Herbst gepflanzt wird er größer.",
     "Ernten, wenn die unteren Blätter gelb werden, an der Luft trocknen."),
    ("lauch", "Lauch", "gemuese", "lauch", "#65a30d", "stark", "sonne", 2, 15, (3, 5), (5, 7), (9, 2),
     ("Herbstriesen", "Blaugrüner Winter", "Bandit"),
     "Tief setzen für lange weiße Schäfte, anhäufeln, regelmäßig gießen und düngen. Wintersorten bleiben im Beet.",
     "Nach Bedarf ernten, Wintersorten bis ins Frühjahr."),
    ("salat", "Kopfsalat", "gemuese", "blatt", "#4ade80", "schwach", "halb", 2, 25, (3, 8), (4, 9), (5, 10),
     ("Maikönig", "Lollo Rosso", "Eichblatt rot", "Batavia"),
     "Flach pflanzen, damit das Herz nicht fault. Morgens gießen, bei Hitze schattieren, Schnecken absammeln.",
     "Ernten, bevor er schießt, am besten morgens."),
    ("feldsalat", "Feldsalat", "gemuese", "blatt", "#16a34a", "schwach", "halb", 1, 5, (8, 9), None, (10, 3),
     ("Vit", "Verte de Cambrai"),
     "Dicht säen, Boden fest andrücken, im Winter bei Frost mit Vlies schützen. Kaum Pflege nötig.",
     "Rosetten abschneiden, wenn sie handtellergroß sind."),
    ("spinat", "Spinat", "gemuese", "blatt", "#15803d", "mittel", "halb", 2, 10, (3, 9), None, (5, 11),
     ("Matador", "Monnopa"),
     "Kühl und feucht, bei Hitze schießt er. Früh im Frühjahr oder im Herbst säen. Reich an Nitrat, nicht überdüngen.",
     "Blätter ernten, bevor der Blütenstängel kommt."),
    ("mangold", "Mangold", "gemuese", "blatt", "#dc2626", "mittel", "sonne", 2, 30, (4, 6), (5, 7), (6, 11),
     ("Lucullus", "Bright Lights", "Rhubarb Chard"),
     "Gleichmäßig gießen, äußere Blätter laufend ernten, das Herz bleibt stehen und treibt neu. Überwintert mit Schutz.",
     "Äußere Blätter immer wieder abschneiden."),
    ("kohlrabi", "Kohlrabi", "gemuese", "rueben", "#a3e635", "mittel", "sonne", 2, 25, (3, 7), (4, 8), (5, 10),
     ("Azur Star", "Superschmelz", "Delikatess Weißer"),
     "Gleichmäßig feucht halten, sonst platzen die Knollen. Nicht zu tief pflanzen, Kohlfliegen mit einem Netz fernhalten.",
     "Ernten bei Tennisballgröße, später wird er holzig."),
    ("brokkoli", "Brokkoli", "gemuese", "kohl", "#15803d", "stark", "sonne", 3, 50, (4, 6), (5, 7), (7, 10),
     ("Calabrese", "Marathon", "Green Magic"),
     "Nährstoffreicher Boden, viel Wasser, mit Netz gegen Kohlweißling und Kohlfliege schützen. Anhäufeln stützt die Pflanze.",
     "Ernten, solange die Röschen noch fest geschlossen sind. Seitentriebe folgen."),
    ("blumenkohl", "Blumenkohl", "gemuese", "kohl", "#f5f5f4", "stark", "sonne", 3, 50, (3, 5), (5, 7), (7, 10),
     ("Alpha", "Boomerang", "Romanesco"),
     "Gleichmäßig feucht, kräftig düngen, Blätter über die Rose knicken gegen Verfärbung. Mit Netz vor Schädlingen schützen.",
     "Ernten, wenn die Rose fest und geschlossen ist."),
    ("weisskohl", "Weißkohl", "gemuese", "kohl", "#bef264", "stark", "sonne", 3, 50, (3, 5), (5, 6), (8, 11),
     ("Marner Allerfrüheste", "Dithmarscher Früher", "Filderkraut"),
     "Tief gründiger, gedüngter Boden, regelmäßig gießen, anhäufeln. Netz gegen Raupen und Fliegen.",
     "Ernten, wenn der Kopf fest ist, Lagerkohl vor starkem Frost."),
    ("rosenkohl", "Rosenkohl", "gemuese", "kohl", "#4d7c0f", "stark", "sonne", 2, 60, (4, 5), (6, 7), (10, 2),
     ("Groninger", "Rosella", "Hilds Ideal"),
     "Lange Kultur, fester Boden, Spitze im September kappen für gleichmäßige Röschen. Frost verbessert den Geschmack.",
     "Von unten nach oben pflücken."),
    ("gruenkohl", "Grünkohl", "gemuese", "kohl", "#14532d", "stark", "sonne", 2, 50, (5, 6), (6, 7), (11, 2),
     ("Lerchenzungen", "Redbor", "Winterbor"),
     "Winterhart, kaum Pflege außer Gießen im Sommer und einem Netz gegen Raupen. Nach den ersten Frösten schmeckt er milder.",
     "Blätter von unten abernten, die Spitze bleibt."),
    ("sellerie", "Knollensellerie", "gemuese", "knolle", "#d6d3d1", "stark", "sonne", 3, 40, (2, 3), (5, 6), (9, 11),
     ("Prinz", "Monarch"),
     "Flach pflanzen, viel Wasser und Nährstoffe, Seitenwurzeln abschneiden. Nicht anhäufeln.",
     "Ernten vor dem Dauerfrost."),
    ("fenchel", "Knollenfenchel", "gemuese", "knolle", "#a3e635", "mittel", "sonne", 2, 30, (6, 7), None, (9, 11),
     ("Zefa Fino", "Selma"),
     "Spät säen, sonst schießt er. Gleichmäßig feucht, bei der Knollenbildung anhäufeln.",
     "Ernten, wenn die Knolle faustgroß ist."),
    ("rucola", "Rucola", "gemuese", "blatt", "#15803d", "schwach", "halb", 2, 5, (3, 9), None, (5, 10),
     ("Coltivata", "Sylvetta"),
     "Schnell wachsend, feucht halten, bei Hitze verschattieren. Mit Netz gegen den Erdfloh schützen.",
     "Jung ernten, dann schmeckt er mild."),
    ("mais", "Zuckermais", "gemuese", "kolben", "#facc15", "stark", "sonne", 2, 30, (5, 6), None, (8, 10),
     ("Golden Bantam",),
     "In Blöcken statt in einer Reihe säen für die Bestäubung, anhäufeln, bei Blüte gut gießen.",
     "Ernten, wenn die Narbenfäden braun sind und die Körner milchig."),
    # ---- Kräuter (8)
    ("basilikum", "Basilikum", "kraeuter", "kraut", "#22c55e", "mittel", "sonne", 2, 20, (4, 5), (5, 6), (6, 9),
     ("Genoveser", "Thai", "Dark Opal", "Zitronenbasilikum"),
     "Warm und windgeschützt, erst nach den Eisheiligen ins Freie. Blütenansätze entfernen, morgens gießen, Blätter nicht benetzen.",
     "Triebspitzen laufend pflücken, dann verzweigt er sich."),
    ("petersilie", "Petersilie", "kraeuter", "kraut", "#16a34a", "mittel", "halb", 2, 15, (3, 7), None, (5, 11),
     ("Mooskrause", "Gigante d'Italia"),
     "Keimt langsam, gleichmäßig feucht halten. Nicht auf ein Beet nach Petersilie oder Möhren zurück.",
     "Blätter außen abschneiden, die Mitte treibt weiter."),
    ("schnittlauch", "Schnittlauch", "kraeuter", "kraut", "#84cc16", "mittel", "sonne", 2, 15, (3, 6), (4, 9), (4, 10),
     ("Gewöhnlicher Schnittlauch", "Schnittknoblauch"),
     "Mehrjährig, nach der Blüte zurückschneiden, alle drei Jahre teilen. Regelmäßig gießen.",
     "Halme 3 Zentimeter über dem Boden abschneiden."),
    ("dill", "Dill", "kraeuter", "kraut", "#a3e635", "schwach", "sonne", 2, 20, (4, 7), None, (6, 9),
     ("Mammut", "Fernleaf"),
     "Direkt säen, verpflanzt er schlecht. Nachsäen für laufende Ernte, die Samen säen sich selbst aus.",
     "Kraut vor der Blüte, Dolden für Gurken, wenn sie gelb sind."),
    ("minze", "Minze", "kraeuter", "kraut", "#4ade80", "mittel", "halb", 3, 30, None, (4, 6), (5, 10),
     ("Pfefferminze", "Marokkanische Minze", "Ananasminze"),
     "Wuchert stark, am besten im Kübel oder mit Wurzelsperre. Feucht halten, nach der Blüte kräftig zurückschneiden.",
     "Triebe laufend ernten, vor der Blüte schmeckt sie am besten."),
    ("thymian", "Thymian", "kraeuter", "kraut", "#65a30d", "schwach", "sonne", 1, 25, None, (4, 6), (5, 9),
     ("Echter Thymian", "Zitronenthymian"),
     "Trocken und kalkhaltig, nie düngen, im Frühjahr zurückschneiden. Winterhart mit etwas Schutz.",
     "Triebe vor der Blüte schneiden, sie trocknen gut."),
    ("rosmarin", "Rosmarin", "kraeuter", "kraut", "#15803d", "schwach", "sonne", 1, 50, None, (5, 6), (4, 10),
     ("Arp", "Veitshöchheim"),
     "Sehr durchlässig und warm, nur wenig gießen. Im Winter vor Frost und Nässe schützen oder im Kübel ins Haus holen.",
     "Triebspitzen schneiden, nicht ins alte Holz."),
    ("salbei", "Salbei", "kraeuter", "kraut", "#94a3b8", "schwach", "sonne", 1, 40, None, (4, 6), (5, 10),
     ("Echter Salbei", "Purpursalbei"),
     "Trocken und sonnig, im Frühjahr kräftig zurückschneiden, alle paar Jahre erneuern.",
     "Blätter vor der Blüte pflücken."),
    # ---- Beeren und Obst (8)
    ("erdbeere", "Erdbeere", "obst", "beere", "#dc2626", "mittel", "sonne", 2, 30, None, (4, 9), (5, 8),
     ("Senga Sengana", "Mieze Schindler", "Elsanta", "Mara des Bois"),
     "Herz nicht eingraben, mit Stroh mulchen, Ausläufer entfernen, nach der Ernte düngen. Alle drei bis vier Jahre neu pflanzen.",
     "Voll ausgefärbt und am besten morgens ernten."),
    ("himbeere", "Himbeere", "obst", "beere", "#be123c", "mittel", "sonne", 2, 50, None, (3, 4), (6, 9),
     ("Autumn Bliss", "Meeker", "Tulameen"),
     "Am Drahtgerüst führen, abgetragene Ruten nach der Ernte entfernen, Boden mulchen und nicht hacken.",
     "Pflücken, wenn sie sich leicht lösen, Herbstsorten bis zum Frost."),
    ("johannisbeere", "Johannisbeere", "obst", "beere", "#b91c1c", "mittel", "sonne", 2, 150, None, (10, 3), (6, 8),
     ("Rovada", "Jonkheer van Tets", "Titania", "Weiße Versailler"),
     "Jährlich alte Triebe auslichten, Boden mulchen, nach der Ernte düngen, bei Blüte nicht austrocknen lassen.",
     "Ganze Trauben pflücken, wenn alle Beeren gefärbt sind."),
    ("stachelbeere", "Stachelbeere", "obst", "beere", "#a3e635", "mittel", "sonne", 2, 150, None, (10, 3), (6, 8),
     ("Invicta", "Hinnonmäki rot"),
     "Luftig halten gegen Mehltau, alte Triebe auslichten, mulchen. Auf Handschuhe achten.",
     "Grün für Kompott, ausgereift als Frischobst."),
    ("brombeere", "Brombeere", "obst", "beere", "#4c1d95", "mittel", "sonne", 2, 200, None, (10, 4), (7, 9),
     ("Loch Ness", "Navaho", "Theodor Reimers"),
     "An einem Spalier führen, Ruten, die getragen haben, nach der Ernte entfernen. Stachellose Sorten sind pflegeleichter.",
     "Voll durchgefärbt und leicht ablösbar ernten."),
    ("heidelbeere", "Heidelbeere", "obst", "beere", "#312e81", "schwach", "halb", 3, 120, None, (10, 4), (7, 9),
     ("Bluecrop", "Duke", "Reka"),
     "Braucht sauren Boden (pH 4 bis 5) und regenwasserweiches Wasser. Mit Rindenmulch abdecken, nie kalken.",
     "Ernten, wenn sie vollständig blau sind, sie reifen nacheinander."),
    ("weinrebe", "Weinrebe", "obst", "traube", "#6d28d9", "mittel", "sonne", 1, 150, None, (4, 5), (9, 10),
     ("Regent", "Solaris", "Muscat bleu"),
     "Warme Wand oder Spalier, im Winter schneiden, im Sommer Triebe entspitzen und Blätter an den Trauben lichten.",
     "Ernten, wenn die Beeren süß schmecken und die Kerne braun sind."),
    ("rhabarber", "Rhabarber", "obst", "stiel", "#be123c", "stark", "halb", 2, 100, None, (10, 4), (4, 6),
     ("Holsteiner Blut", "Frambozen Rood", "Glaskins Perpetual"),
     "Mehrjährig, viel Kompost, bei Trockenheit gießen. Blütentriebe früh ausbrechen, im ersten Jahr nicht ernten.",
     "Stiele herausdrehen, nicht schneiden. Ab Ende Juni nicht mehr ernten, Blätter sind giftig."),
    # ---- Obstbäume (9)
    ("apfelbaum", "Apfelbaum", "baum", "baum", "#dc2626", "mittel", "sonne", 2, 400, None, (10, 4), (8, 10),
     ("Boskoop", "Elstar", "Jonagold", "Topaz", "Gravensteiner", "Berlepsch"),
     "Im Winter schneiden, Baumscheibe frei halten und mulchen, junge Bäume in der Trockenheit gießen. Zwei Sorten für die Bestäubung.",
     "Reif, wenn sich der Apfel leicht mit einer Drehung löst und die Kerne braun sind."),
    ("birnbaum", "Birnbaum", "baum", "baum", "#a3e635", "mittel", "sonne", 2, 400, None, (10, 4), (8, 10),
     ("Williams Christ", "Conference", "Gute Luise", "Alexander Lucas"),
     "Warmer, geschützter Platz, im Winter schneiden, Feuerbrand und Birnengitterrost im Blick halten. Fremdbestäuber pflanzen.",
     "Birnen etwas vor der Vollreife pflücken, sie reifen nach."),
    ("kirschbaum", "Süßkirsche", "baum", "baum", "#9f1239", "mittel", "sonne", 2, 600, None, (10, 3), (6, 7),
     ("Regina", "Kordia", "Burlat", "Hedelfinger"),
     "Nach der Ernte schneiden, nicht im Winter. Vogelschutz und Regenschutz gegen Platzen. Fremdbefruchter pflanzen.",
     "Voll ausgefärbt pflücken, sie reifen nicht nach."),
    ("sauerkirsche", "Sauerkirsche", "baum", "baum", "#b91c1c", "mittel", "sonne", 2, 400, None, (10, 3), (7, 8),
     ("Schattenmorelle", "Morellenfeuer"),
     "Nach der Ernte auslichten, selbstfruchtbar, anfällig für Monilia, Trockenes Holz sofort entfernen.",
     "Ernten, wenn sie sich leicht vom Stiel lösen."),
    ("pflaumenbaum", "Pflaumenbaum", "baum", "baum", "#6d28d9", "mittel", "sonne", 2, 500, None, (10, 3), (8, 9),
     ("Hauszwetschge", "Bühler Frühzwetschge", "Mirabelle von Nancy", "Reneklode Oullins"),
     "Wenig schneiden, bei viel Fruchtbehang stützen und ausdünnen. Auf Pflaumenwickler und Monilia achten.",
     "Ernten, wenn sie nachgeben und süß schmecken."),
    ("pfirsich", "Pfirsich", "baum", "baum", "#fb923c", "mittel", "sonne", 2, 400, None, (10, 3), (7, 9),
     ("Roter Ellerstädter", "Revita", "Kernechter vom Vorgebirge"),
     "Warme geschützte Wand, im Frühjahr kräftig schneiden, vor Spätfrost und Kräuselkrankheit schützen.",
     "Ernten, wenn die Frucht auf sanften Druck nachgibt."),
    ("walnuss", "Walnuss", "baum", "baum", "#a16207", "mittel", "sonne", 1, 1000, None, (10, 4), (9, 10),
     ("Weinsberg 1", "Franquette"),
     "Sehr großer Baum, braucht viel Platz. Nicht im Winter schneiden, sondern im Sommer. Junge Bäume gießen.",
     "Ernten, wenn die grünen Schalen aufplatzen und die Nüsse fallen."),
    ("quitte", "Quitte", "baum", "baum", "#eab308", "mittel", "sonne", 2, 400, None, (10, 3), (10, 11),
     ("Konstantinopler", "Cydora", "Vranja"),
     "Selbstfruchtbar, wenig Schnitt, geschützter Platz. Mit Mulch gegen Austrocknen schützen.",
     "Ernten, wenn sie gelb sind und duften. Sie reifen auf dem Baum spät."),
    ("feige", "Feige", "baum", "baum", "#7c3aed", "schwach", "sonne", 1, 300, None, (4, 5), (8, 10),
     ("Brown Turkey", "White Marseilles"),
     "Sehr warm und geschützt, im Kübel einfacher. Winterschutz mit Vlies, nicht zu viel düngen.",
     "Ernten, wenn sie weich sind und der Hals sich beugt."),
)

_KEYS_UNIQ = len({r[0] for r in _ROWS}) == len(_ROWS)


def _span(v: Any) -> list[int] | None:
    return [int(v[0]), int(v[1])] if v else None


def _build() -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    for key, name, art, bild, farbe, zehrer, licht, wasser, abstand, aus, pfl, ernte, sorten, pflege, hinweis in _ROWS:
        if key in out:
            raise ValueError(f"Doppelter Pflanzen-Schlüssel: {key}")
        out[key] = {
            "key": key, "name": name, "art": art, "bild": bild, "farbe": farbe, "zehrer": zehrer, "licht": licht,
            "wasser": int(wasser), "abstand": int(abstand), "aussaat": _span(aus), "pflanzung": _span(pfl), "ernte": _span(ernte),
            "sorten": list(sorten), "pflege": pflege, "erntehinweis": hinweis,
        }
    return out


PFLANZEN: dict[str, dict[str, Any]] = _build()


def pflanzen_liste() -> list[dict[str, Any]]:
    return [dict(p, sorten=list(p["sorten"])) for p in PFLANZEN.values()]


def im_zeitraum(span: list[int] | None, monat: int) -> bool:
    """Liegt der Monat im Zeitraum? Reicht der Zeitraum über den Jahreswechsel, gilt Anfang bis Dezember und Januar bis Ende."""
    if not span:
        return False
    a, b = span
    return a <= monat <= b if a <= b else monat >= a or monat <= b


# ---- Mischkultur: gute und ungünstige Nachbarn (Richtwerte aus der Anbaupraxis, sie hängen von Boden und Sorte ab)
MISCHKULTUR_GUT: tuple[tuple[str, str, str], ...] = (
    ("tomate", "basilikum", "Basilikum hält Schädlinge fern und passt im Geschmack"),
    ("tomate", "moehre", "Möhren lockern den Boden, beide nutzen verschiedene Schichten"),
    ("tomate", "petersilie", "Petersilie schützt den Boden und stört Schädlinge"),
    ("tomate", "knoblauch", "Knoblauch wirkt gegen Pilzkrankheiten"),
    ("tomate", "salat", "Salat beschattet den Boden und hält ihn feucht"),
    ("paprika", "basilikum", "Basilikum hält Blattläuse fern"),
    ("gurke", "dill", "Dill fördert die Gurken und lockt Nützlinge an"),
    ("gurke", "erbse", "Erbsen binden Stickstoff, die Gurken nutzen ihn"),
    ("gurke", "zwiebel", "Zwiebeln halten Schädlinge fern"),
    ("gurke", "salat", "Salat beschattet den Boden"),
    ("moehre", "zwiebel", "Zwiebelgeruch vertreibt die Möhrenfliege, Möhrenduft die Zwiebelfliege"),
    ("moehre", "lauch", "Lauch vertreibt die Möhrenfliege"),
    ("moehre", "radieschen", "Radieschen markieren die Reihe, bis die Möhren keimen"),
    ("moehre", "salat", "Salat beschattet den Boden"),
    ("moehre", "schnittlauch", "Schnittlauch vertreibt Schädlinge"),
    ("kohlrabi", "salat", "Salat deckt den Boden, beide wachsen flach"),
    ("kohlrabi", "sellerie", "Sellerie hält Kohlweißlinge fern"),
    ("weisskohl", "sellerie", "Sellerie hält Kohlweißlinge fern"),
    ("weisskohl", "dill", "Dill lockt Nützlinge an"),
    ("brokkoli", "sellerie", "Sellerie hält Kohlweißlinge fern"),
    ("blumenkohl", "sellerie", "Sellerie hält Kohlweißlinge fern"),
    ("rosenkohl", "sellerie", "Sellerie hält Kohlweißlinge fern"),
    ("gruenkohl", "sellerie", "Sellerie hält Kohlweißlinge fern"),
    ("erdbeere", "knoblauch", "Knoblauch wirkt gegen Grauschimmel"),
    ("erdbeere", "schnittlauch", "Schnittlauch schützt vor Pilzkrankheiten"),
    ("erdbeere", "salat", "Salat deckt den Boden"),
    ("erdbeere", "spinat", "Spinat deckt den Boden"),
    ("kartoffel", "buschbohne", "Bohnen halten den Kartoffelkäfer fern und binden Stickstoff"),
    ("mais", "stangenbohne", "Die Bohne rankt am Mais und liefert Stickstoff"),
    ("mais", "kuerbis", "Der Kürbis deckt den Boden zwischen den Maispflanzen"),
    ("mais", "gurke", "Die Gurke rankt am Mais"),
    ("salat", "radieschen", "Radieschen sind schnell fertig, bevor der Salat Platz braucht"),
    ("spinat", "radieschen", "Radieschen sind schnell fertig"),
    ("lauch", "sellerie", "Beide halten Schädlinge voneinander fern"),
    ("lauch", "erdbeere", "Lauch schützt die Erdbeeren"),
    ("aubergine", "buschbohne", "Bohnen binden Stickstoff und halten Schädlinge fern"),
)
MISCHKULTUR_SCHLECHT: tuple[tuple[str, str, str], ...] = (
    ("tomate", "kartoffel", "Beide sind anfällig für Kraut- und Braunfäule und stecken sich an"),
    ("tomate", "fenchel", "Fenchel hemmt fast alle Nachbarn im Wachstum"),
    ("tomate", "weisskohl", "Kohl und Tomate konkurrieren um Nährstoffe"),
    ("buschbohne", "zwiebel", "Zwiebelgewächse hemmen Bohnen"),
    ("buschbohne", "knoblauch", "Zwiebelgewächse hemmen Bohnen"),
    ("buschbohne", "lauch", "Zwiebelgewächse hemmen Bohnen"),
    ("buschbohne", "fenchel", "Fenchel hemmt die Bohnen"),
    ("stangenbohne", "zwiebel", "Zwiebelgewächse hemmen Bohnen"),
    ("stangenbohne", "knoblauch", "Zwiebelgewächse hemmen Bohnen"),
    ("stangenbohne", "lauch", "Zwiebelgewächse hemmen Bohnen"),
    ("stangenbohne", "fenchel", "Fenchel hemmt die Bohnen"),
    ("erbse", "zwiebel", "Zwiebelgewächse hemmen Erbsen"),
    ("erbse", "knoblauch", "Zwiebelgewächse hemmen Erbsen"),
    ("erbse", "lauch", "Zwiebelgewächse hemmen Erbsen"),
    ("erbse", "fenchel", "Fenchel hemmt die Erbsen"),
    ("fenchel", "dill", "Beide kreuzen sich und verlieren ihr Aroma"),
    ("fenchel", "moehre", "Fenchel und Möhre teilen Schädlinge und Krankheiten"),
    ("moehre", "dill", "Dill hemmt die Möhren, beide sind Doldenblütler"),
    ("kartoffel", "gurke", "Gurke und Kartoffel teilen Krankheiten"),
    ("kartoffel", "kuerbis", "Kürbis und Kartoffel konkurrieren stark um Nährstoffe"),
    ("gurke", "radieschen", "Radieschen konkurrieren mit der Gurke und vertragen sich schlecht"),
    ("salat", "petersilie", "Salat und Petersilie hemmen sich"),
    ("weisskohl", "erdbeere", "Kohl und Erdbeere hemmen sich"),
    ("zwiebel", "erbse", "Zwiebelgewächse hemmen Erbsen"),
)


def mischkultur(keys: list[str]) -> dict[str, list[dict[str, str]]]:
    """Gute und ungünstige Nachbarn unter den Pflanzen eines Beetes. Unbekannte und eigene Pflanzen sind neutral."""
    ks = sorted({k for k in keys if k in PFLANZEN})
    s = set(ks)
    out: dict[str, list[dict[str, str]]] = {"gut": [], "schlecht": []}
    for tab, ziel in ((MISCHKULTUR_GUT, "gut"), (MISCHKULTUR_SCHLECHT, "schlecht")):
        seen: set[tuple[str, str]] = set()
        for a, b, why in tab:
            if a in s and b in s and (a, b) not in seen and (b, a) not in seen:
                seen.add((a, b))
                out[ziel].append({"a": a, "b": b, "na": PFLANZEN[a]["name"], "nb": PFLANZEN[b]["name"], "grund": why})
    return out


# ---- Eigene Pflanzen: im Garten gespeichert (Feld „eigene“), Schlüssel beginnen mit „x_“
EIGEN_MAX = 30
_HEX = __import__("re").compile(r"^#[0-9a-fA-F]{6}$")
_EID = __import__("re").compile(r"^x_[a-z0-9_]{1,20}$")


def _monat_span(v: Any, name: str, strict: bool) -> list[int] | None:
    if v in (None, "", []):
        return None
    try:
        a, b = int(v[0]), int(v[1])
        if not (1 <= a <= 12 and 1 <= b <= 12):
            raise ValueError
        return [a, b]
    except (TypeError, ValueError, IndexError, KeyError):
        if strict:
            raise ValueError(f"{name}: zwei Monate von 1 bis 12 erwartet") from None
        return None


def clean_eigene_pflanze(raw: Any, strict: bool = True) -> dict[str, Any]:
    """Eine eigene Pflanze. Fehler werden als ValueError gemeldet, der Aufrufer macht daraus die Fehlermeldung des Gartens."""
    if not isinstance(raw, dict):
        raise ValueError("Eigene Pflanze: Objekt erwartet")
    key = raw.get("key")
    if not isinstance(key, str) or not _EID.match(key):
        raise ValueError("Eigene Pflanze: Kennung muss mit x_ beginnen (Kleinbuchstaben, Ziffern, Unterstrich)")
    name = str(raw.get("name") or "").strip()[:40]
    if not name:
        raise ValueError("Eigene Pflanze: bitte einen Namen angeben")
    art = raw.get("art") if raw.get("art") in ARTEN else "gemuese"
    zehrer = raw.get("zehrer") if raw.get("zehrer") in ZEHRER else "mittel"
    licht = raw.get("licht") if raw.get("licht") in LICHT else "sonne"
    try:
        wasser = int(raw.get("wasser", 2))
        abstand = int(raw.get("abstand", 40))
    except (TypeError, ValueError):
        if strict:
            raise ValueError("Eigene Pflanze: Wasserstufe und Abstand als Zahl angeben") from None
        wasser, abstand = 2, 40
    if strict and not (1 <= wasser <= 3 and 10 <= abstand <= 1000):
        raise ValueError("Eigene Pflanze: Wasserstufe 1 bis 3, Abstand 10 bis 1000 cm")
    bild = raw.get("bild") if raw.get("bild") in BILDER else "blatt"
    farbe = raw.get("farbe") if isinstance(raw.get("farbe"), str) and _HEX.match(raw["farbe"]) else "#4ade80"
    sorten = [str(s).strip()[:40] for s in (raw.get("sorten") or []) if str(s).strip()][:10] if isinstance(raw.get("sorten"), list) else []
    return {"key": key, "name": name, "art": art, "bild": bild, "farbe": farbe, "zehrer": zehrer, "licht": licht,
            "wasser": max(1, min(3, wasser)), "abstand": max(10, min(1000, abstand)),
            "aussaat": _monat_span(raw.get("aussaat"), "Aussaat", strict), "pflanzung": _monat_span(raw.get("pflanzung"), "Pflanzung", strict),
            "ernte": _monat_span(raw.get("ernte"), "Ernte", strict), "sorten": sorten,
            "pflege": str(raw.get("pflege") or "").strip()[:300], "erntehinweis": str(raw.get("erntehinweis") or "").strip()[:200], "eigen": True}


def clean_eigene(raw: Any, strict: bool = True) -> list[dict[str, Any]]:
    """Liste eigener Pflanzen. Streng: Fehler werfen ValueError. Nachsichtig: Kaputtes fällt weg."""
    if raw in (None, []):
        return []
    if not isinstance(raw, list):
        if strict:
            raise ValueError("Eigene Pflanzen: Liste erwartet")
        return []
    if strict and len(raw) > EIGEN_MAX:
        raise ValueError(f"Eigene Pflanzen: höchstens {EIGEN_MAX}")
    out: list[dict[str, Any]] = []
    seen: set[str] = set()
    for item in raw[:EIGEN_MAX]:
        try:
            c = clean_eigene_pflanze(item, strict)
        except ValueError:
            if strict:
                raise
            continue
        if c["key"] in seen or c["key"] in PFLANZEN:
            if strict:
                raise ValueError("Eigene Pflanze: Kennung doppelt")
            continue
        seen.add(c["key"])
        out.append(c)
    return out


def alle_pflanzen(garten: dict[str, Any] | None) -> dict[str, dict[str, Any]]:
    """Katalog plus die eigenen Pflanzen dieses Gartens."""
    out = dict(PFLANZEN)
    for e in (garten or {}).get("eigene") or []:
        if isinstance(e, dict) and e.get("key"):
            out[e["key"]] = e
    return out


QUELLE = (
    "Eigene Zusammenstellung nach allgemein üblichen Anbauangaben für Mitteleuropa (Freiland). Die Werte sind Richtwerte "
    "und hängen von Lage, Sorte, Boden und Wetter ab."
)
