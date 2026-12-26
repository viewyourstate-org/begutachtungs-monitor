# Bestandsaufnahme zur Vision: Was Bund und Länder zu einem Gesetz veröffentlichen

**Stand 25.12.2026.** Die Belege zur Vision (`/vision`, `/vision/luecken`,
`/vision/aenderungen`): zu jeder Antwort der Bestandsaufnahme (in Abschnitt 5
kurz „Übersicht“ genannt), zu jedem Kästchen der
Liste, zu den Antworten auf Einwände, zu den Beschlüssen auf der
Zeitleiste und zu den Zahlen im Text. Nur Gesetze, keine Verordnungen.

## 1. Frage und Maßstab

Beantwortet jede Station auf dem Weg eines Gesetzes die sieben Fragen der
Seite? Hier zählt, ob die Antwort überhaupt veröffentlicht ist,
als Daten, als Dokument oder auf einer Website. Ob der Monitor sie liest,
ist hier nicht die Frage. Das Gesetzblatt steht bei allen zehn im RIS. Was
dort in welchem Feld steht, ist für die Liste gezählt (Abschnitt 5).
Kärntens Gesetzblatt nennt die Vorlage
nirgends, weder in einem Feld (0 von 66) noch im Text (0 von 27 gelesenen).

Fünf Ergebnisse je Prüfung:

- **ja:** beantwortet in jedem gelesenen Fall. Wie viele das waren, steht im
  Beleg.
- **ja, an ein bis zwei Fällen gelesen:** beantwortet, aber auf schmaler
  Grundlage. Auf der Seite steht es dabei.
- **ja, bis auf Einzelfälle:** beantwortet, nur bei einem gelesenen Fall
  nicht, oder bei ein, zwei von mehr als hundert, und ohne erkennbares
  Muster. Das kann ein Versehen sein, und ändern müsste die Stelle dafür
  nichts. Den Einzelfall nennt die Seite in der Antwort.
- **Lücke belegt:** Die Antwort fehlt immer, wiederholt oder jedes Mal in
  derselben Situation, etwa wenn ein Entwurf als Antrag weitergeht.
  „Nicht gefunden“ allein ist keine Lücke, eine Fehlerseite der Website auch
  nicht, und auch nicht eine fehlende Beilage: Gibt es Erläuterungen oder eine
  Textgegenüberstellung nur bei einem Teil der Entwürfe, sagen die Worte
  „fast immer“, „meist“ oder „teils“.
- **für Programme gesperrt:** steht nur dort, wo Programme nicht lesen
  dürfen. Ob die Antwort dort steht, bleibt offen, außer der Monitor hat sie
  davor gelesen; dann steht es im Beleg.

Auf der Seite steht jede Antwort für sich, im zweiten Teil je Frage und im
dritten je Stelle. Einen Zustand für eine ganze Station gibt es seit dem
24.12.2026 nicht mehr: Er fasste vier bis sechs Antworten zu „teilweise“
zusammen und sagte damit wenig. Die Lizenz ist im zweiten Teil eine einzige
Frage für alles vor dem Gesetzblatt. `tests/vision.test.ts` vergleicht jede
Zeile unten mit den Worten in `app/utils/visionBestand.ts` und prüft, dass
jede Antwort auf der Seite steht.

250 Prüfungen, keine offen: 125 ja, 3 ja bis auf Einzelfälle, 2 ja an ein bis zwei Fällen, 86 Lücken, 34 gesperrt.

## 2. Wo gesucht wurde

Eine frühere Fassung ging von den Quellen aus, die der Monitor liest, und
übersah dabei data.gv.at. Darum steht hier zuerst, an welchen Orten eine
Stelle etwas über ein Gesetz veröffentlichen kann:

- **Website des Landes oder des Parlaments** und **Register des Landtags:**
  aus `datenlage-pruefung.md`, `landtagsregister.md`, `laender-luecken.md`
  und den gespeicherten Seiten der Leseprogramme, dazu einzelne Seiten vom
  23.12.2026.
- **RIS:** die Anwendungen für Entwürfe und Regierungsvorlagen des Bundes und
  für die Landesgesetzblätter, über die Schnittstelle.
- **data.gv.at:** 5.387 Einträge von 33 Herausgebern (die neun Länder, ihre
  Landtage, das Parlament, die Parlamentsdirektion, das Bundeskanzleramt) und
  2.668 der Stadt Wien, nach Herausgeber abgerufen, nicht nach Suchwort. Die
  verlinkten Dateien sind nicht geöffnet. Darum heißt es auf der Seite „nur
  für einen Teil oder unklar“, wo nur der Eintrag eine Lizenz trägt.
- **Tirol:** Die Landtagsevidenz schließt Programme mit ihrer `robots.txt`
  aus und wurde nicht gelesen. Ebenso die Protokolle des Kärntner Landtags.
- **Kärnten:** Die ganze Website des Landes schließt Programme aus. Die
  Seiten zu Entwürfen, Vorlagen und Beschlüssen wurden bis 24.12.2026
  gelesen, seither nicht mehr.

**Die Zahlen in den Belegen** stammen aus zwei Durchgängen. Gezählt ist, was
der Monitor gespeichert hat: der Bund und Salzburg ganz, die Entwürfe von
Burgenland, Kärnten, Oberösterreich und der Steiermark („Zählung vom
14.12.2026“; „Messung vom 04.11.2026“ ist die zum EU-Recht,
`pnpm corpus:eu-laender`). Einmal gelesen, mit Pausen und nach den Regeln
jeder Website, sind am 23. und 24.12.2026 Vorlagen und Beschlüsse aus
verschiedenen Jahren: rund 35 Seiten und Dokumente beim Burgenland, 45 bei
der Steiermark, je 28 bei Vorarlberg und Wien, 27 bei Niederösterreich, 13
bei Oberösterreich. Kärntens Vorlagen kamen über die Schnittstelle des
Monitors.

Kürzel unten: `datenlage.ts` ist die interne Übersicht des Monitors über
seine Quellen (`shared/utils/datenlage.ts`), `burgenland.ts`, `kaernten.ts`
und `stmkLandtag.ts` sind Leseprogramme unter `server/utils/laender`,
`laender.md` und `framing.md` stehen in `docs/decisions/`, die übrigen
`.md` in diesem Ordner. „Gespeichert“ heißt: an der Kopie gelesen, die der
Monitor beim Abruf anlegt.

## 3. Die zehn Stellen

### Bund

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | Gesetzestext beim Parlament bei allen 488 gezählten Entwürfen der XXVII. und XXVIII. GP, 473 davon auch im RIS (eigener Speicher, 24.12.2026) |
| Entwurf | Bleibt alles auffindbar? | ja | im RIS seit etwa 2004 (Abschnitt 6); beim Parlament alle 488 gezählten Entwürfe der XXVII. und XXVIII. GP |
| Entwurf | Was ist an der Station passiert? | ja | Beginn bei allen 165 Entwürfen der XXVIII. GP (`framing.md`, „Measured figures“), dazu Ministerium und Titel |
| Entwurf | Was steht im Text? | ja | Gesetzestext bei allen 488 gezählten Entwürfen, Erläuterungen bei 483; ohne ein Dokument dieses Namens sind 14/ME, 55/ME, 85/ME und 88/ME (XXVII. GP) und 28/ME (XXVIII. GP) |
| Entwurf | Womit hängt die Station zusammen? | ja, bis auf Einzelfälle | 147 von 155 Entwürfen der XXVIII. GP haben im Vorblatt einen Abschnitt zum EU-Recht (`pnpm corpus:eu`, 24.12.2026); den Rechtsakt nennt meist erst der Gesetzestext. Zwei nennen ihn nirgends: 33/ME (2025) sagt „Das Vorhaben dient der Umsetzung einer EU-Richtlinie“, 136/ME (2026) „flankierende Regelungen zu einer Richtlinie“; welche, steht weder im Vorblatt noch im Gesetzestext, in den Erläuterungen oder im Begleitschreiben |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | im RIS CC BY 4.0; ein Entwurf der laufenden Periode (60/ME) steht nicht im RIS, in der XXVII. GP waren es 12 von 350, und für die Begutachtungsdaten des Parlaments gibt es keine Lizenz (`/quellen`) |
| Begutachtung | Bleibt alles auffindbar? | ja | Beginn und Ende bei allen 165 Entwürfen der XXVIII. GP, auch bei den abgeschlossenen (`framing.md`); die Stellungnahmen bleiben beim Entwurf |
| Begutachtung | Was ist an der Station passiert? | ja | Beginn und Ende bei allen 165 Entwürfen der XXVIII. GP (`framing.md`, „Measured figures“) |
| Begutachtung | Womit hängt die Station zusammen? | ja | Frist und Stellungnahmen stehen auf der Seite des Entwurfs, bei allen 482 gespeicherten Seiten der XXVII. und XXVIII. GP |
| Begutachtung | Wie kann ich mitreden? | ja | Formular, Frist und Stellungnahmen auf der Seite des Entwurfs, dieselben 482 Seiten (`datenlage.ts`) |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | das Parlament nimmt alles zu Stellungnahmen von der freien Nutzung aus (`/quellen`) |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | Dokumente bei allen 585 gespeicherten Vorlagen der XXVI. bis XXVIII. GP (24.12.2026); im RIS seit 2004 (Abschnitt 6) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | beim Parlament je Gesetzgebungsperiode, dieselben 585 Vorlagen |
| Regierungsvorlage | Was ist an der Station passiert? | ja | Tag des Einlangens bei allen 585 Vorlagen |
| Regierungsvorlage | Was steht im Text? | ja | Gesetzestext und Erläuterungen bei allen 582 Vorlagen zu Gesetzen; die übrigen drei sind Staatsverträge |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | ein Entwurf, der als Antrag weitergeht, trägt keinen Verweis; bei zusammengeführten Entwürfen fehlt er manchmal (`datenlage.ts`) |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | 107 von 119 Vorlagen der XXVIII. GP sagen nicht, was sie aus der Begutachtung übernommen haben: 105 erwähnen sie gar nicht, 2 nur dem Namen nach (`framing.md`, Bedingung 1) |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | ja | Listen CC BY 4.0, Dokumente freie Werke; Stellungnahmen ausgenommen (`/quellen`) |
| Parlament | Wo finde ich die Dokumente? | ja | Ausschussbericht und Stenographisches Protokoll bei allen 546 Vorlagen der XXVI. bis XXVIII. GP, über die in dritter Lesung abgestimmt wurde |
| Parlament | Bleibt alles auffindbar? | ja | beim Parlament je Gesetzgebungsperiode, dieselben 546 Vorlagen |
| Parlament | Was ist an der Station passiert? | ja | Tag und Abstimmung in dritter Lesung bei allen 546 Vorlagen; die Abstimmung im Ausschuss steht im Ausschussbericht (474 von 474 gespeicherten Berichten zu einer Vorlage, 22.12.2026) |
| Parlament | Was steht im Text? | Lücke belegt | bei 67 Entwürfen der XXVI. und XXVII. GP führt das Parlament die Fassungen nach Ausschuss und Nationalrat nicht (`framing.md`, „Text unverändert beschlossen“) |
| Parlament | Womit hängt die Station zusammen? | ja | die Geschichtsseite der Vorlage trägt alle Schritte, dieselben 546 Vorlagen |
| Parlament | Wie kann ich mitreden? | ja | Stellungnahme bis zum Ende des parlamentarischen Verfahrens, § 23b GOG-NR, eigenes Formular |
| Parlament | Darf ich die Daten weiterverwenden? | ja | Listen CC BY 4.0, Dokumente freie Werke; Stellungnahmen ausgenommen (`/quellen`) |

### Burgenland

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | Entwurf mit Erläuterungen bei allen 241 Gesetzesentwürfen seit 2018 (Zählung vom 14.12.2026, `shared/data/datenlage.json`) |
| Entwurf | Bleibt alles auffindbar? | ja | das Archiv des Landes reicht bis 2007 (`datenlage.ts`); 241 Gesetzesentwürfe seit 2018 gezählt |
| Entwurf | Was ist an der Station passiert? | Lücke belegt | kein Beginn: 585 von 585 Einträgen ohne (`datenlage.ts`, Zählung 03.12.2026) |
| Entwurf | Was steht im Text? | ja | PDF bei allen 241 Gesetzesentwürfen (dieselbe Zählung) |
| Entwurf | Womit hängt die Station zusammen? | ja | eigener Abschnitt bei 38 von 39 Gesetzesentwürfen seit Oktober 2024; alle 6, die EU-Recht umsetzen, nennen es dort (Messung vom 04.11.2026) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | keine Lizenz ausgewiesen; das Land hat auf Anfrage keine Bedenken gegen Link und Darstellung (`landtagsregister.md`); auf data.gv.at 2 Gesetzesentwürfe mit CC BY 4.0 (gelesen 23.12.2026) |
| Begutachtung | Bleibt alles auffindbar? | ja | Fristende bei allen 241 abgeschlossenen Gesetzesentwürfen seit 2018 (Zählung vom 14.12.2026, `shared/data/datenlage.json`), die Stellungnahmen im Archiv (`datenlage.ts`) |
| Begutachtung | Was ist an der Station passiert? | Lücke belegt | nur das Ende der Frist, nie der Beginn |
| Begutachtung | Womit hängt die Station zusammen? | ja | die Stellungnahmen stehen beim Entwurf, bei allen 12 gelesenen Gesetzesentwürfen von 2020 bis 2026 (Schnittstelle des Monitors, 24.12.2026) |
| Begutachtung | Wie kann ich mitreden? | ja | Adresse auf der Seite „Bürgerbegutachtungen“ des Landes, Stellungnahmen nach Fristende (`burgenland.ts`), bei allen 12 gelesenen |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | keine Lizenz ausgewiesen; auf data.gv.at 2 Gesetzesentwürfe mit CC BY 4.0 (gelesen 23.12.2026) |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | PDF im Register des Landtags bei allen 14 gelesenen Vorlagen der XXII. und XXIII. GP, 2024 bis 2026 (23.12.2026) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | Listen der XIX. bis XXIII. GP geöffnet, jede führt Vorlagen; einzeln geöffnet sind 14 der XXII. und XXIII. GP. Eine ältere über das Formular der Seite zu öffnen ergab einen Fehler (HTTP 500, 24.12.2026) |
| Regierungsvorlage | Was ist an der Station passiert? | ja | Zeitleiste mit Tag je Schritt bei allen 14 gelesenen Vorlagen |
| Regierungsvorlage | Was steht im Text? | ja | PDF mit Gesetzestext und Erläuterungen bei allen 14 gelesenen Vorlagen |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | keine der 14 gelesenen Vorlagen und keine ihrer Seiten nennt den Entwurf; das Archiv des Landes nennt die Vorlage bei keinem von 30 Entwürfen (`datenlage-pruefung.md`) |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | weder eine der 14 am 23.12.2026 gelesenen Vorlagen noch eine der letzten zehn mit Stellungnahmen (Abschnitt 5, 24.12.2026) erwähnt die Begutachtung, obwohl das Gesetz die Stellungnahmen „im Anhang“ vorsieht. Zu 7 davon gibt es einen Entwurf mit demselben Titel und veröffentlichten Stellungnahmen (22 - 1944, 22 - 1991, 22 - 1992, 22 - 1995, 2100-0030, 2100-0261, 2100-0526) |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | der Landtag nennt keine Bedingungen (`landtagsregister.md`); auf data.gv.at 2 Gesetzesentwürfe mit CC BY 4.0 (gelesen 23.12.2026) |
| Parlament | Wo finde ich die Dokumente? | ja | Ausschussbericht bei 13 von 13 am 23.12.2026 gelesenen Vorlagen, Wortprotokolle je Periode; der beschlossene Text zählt bei „Was steht im Text?“ |
| Parlament | Bleibt alles auffindbar? | ja | dieselben fünf Listen der XIX. bis XXIII. GP, einzeln geöffnet 14 Vorlagen; Wortprotokolle je Periode seit der XIX. GP (`landtagsperioden.md`) |
| Parlament | Was ist an der Station passiert? | ja | Beschluss mit Tag und Abstimmung nach Klubs bei 12 von 12 beschlossenen Vorlagen und 13 von 13 entschiedenen Anträgen (23.12.2026) |
| Parlament | Was steht im Text? | Lücke belegt | beschlossener Text bei 11 von 12 beschlossenen Vorlagen und 8 von 10 angenommenen Anträgen, die älter als eine Woche sind; beim Weinbaugesetz (2100-0343) liegt nur ein „Abänderer im Landtag“ bei |
| Parlament | Womit hängt die Station zusammen? | ja | Vorlage, Ausschuss und Beschluss auf einer Seite, bei allen 14 gelesenen Vorlagen |
| Parlament | Wie kann ich mitreden? | Lücke belegt | kein Eintrag sagt, ob man sich noch äußern kann (16 gespeicherte Anträge, 14 Vorlagen, 23.12.2026) |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | der Landtag nennt keine Bedingungen (`landtagsregister.md`); auf data.gv.at 2 Gesetzesentwürfe mit CC BY 4.0 (gelesen 23.12.2026) |

### Kärnten

Die Website des Landes schließt Programme aus. Der Monitor hat sie bis
24.12.2026 gelesen, und die Belege stammen aus dieser Zeit. Was dort steht,
gilt seither als gesperrt. Eine belegte Lücke bleibt eine: Sie schließt sich
nicht, wenn das Land die Website öffnet.

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | für Programme gesperrt | Dokumente bei allen 125 Gesetzesentwürfen seit 2021, Erläuterungen bei 123 (Schnittstelle des Monitors, 23.12.2026) |
| Entwurf | Bleibt alles auffindbar? | für Programme gesperrt | alle 125 Gesetzesentwürfe seit 2021, je Jahr |
| Entwurf | Was ist an der Station passiert? | Lücke belegt | kein Beginn (`datenlage.ts`) |
| Entwurf | Was steht im Text? | für Programme gesperrt | PDF bei allen 125 Gesetzesentwürfen, Textgegenüberstellung bei 109 |
| Entwurf | Womit hängt die Station zusammen? | für Programme gesperrt | in den Erläuterungen, meist im Fließtext: 7 von 7 Gesetzesentwürfen seit Oktober 2024, die EU-Recht umsetzen, nennen es (Messung vom 04.11.2026) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | Weiterverwendung nur mit schriftlicher Genehmigung (`landtagsregister.md`); auf data.gv.at 38 Gesetze seit 17.09.2025 mit CC BY 4.0 (gelesen 23.12.2026) |
| Begutachtung | Bleibt alles auffindbar? | Lücke belegt | bei 100 von 123 abgeschlossenen Gesetzesentwürfen steht kein Ende der Frist mehr (Zählung vom 14.12.2026, `shared/data/datenlage.json`) |
| Begutachtung | Was ist an der Station passiert? | Lücke belegt | nur das Ende der Frist, und nur solange sie läuft |
| Begutachtung | Womit hängt die Station zusammen? | für Programme gesperrt | die Stellungnahmen stehen beim Entwurf im Archiv, bei 12 von 14 gelesenen Gesetzesentwürfen; bei den übrigen zwei nennt die Seite keine (23.12.2026) |
| Begutachtung | Wie kann ich mitreden? | für Programme gesperrt | Adresse und Regel auf der Seite (gespeicherte Seite vom 23.10.2026), Stellungnahmen nach Fristende bei 12 von 14 gelesenen |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | Weiterverwendung nur mit schriftlicher Genehmigung; auf data.gv.at 38 Gesetze seit 17.09.2025 mit CC BY 4.0 (gelesen 23.12.2026) |
| Regierungsvorlage | Wo finde ich die Dokumente? | für Programme gesperrt | Seite „Regierungsvorlagen“ je Jahr; die Vorlage bei allen 14 gelesenen Gesetzen von 2021 bis 2026 (23.12.2026) |
| Regierungsvorlage | Bleibt alles auffindbar? | für Programme gesperrt | je Jahr, wie der Entwurf; dieselben 14 |
| Regierungsvorlage | Was ist an der Station passiert? | für Programme gesperrt | unter der Regierungssitzung mit ihrem Tag, bei allen 14 gelesenen |
| Regierungsvorlage | Was steht im Text? | für Programme gesperrt | Gesetz und Erläuterungen als PDF bei allen 14 gelesenen Vorlagen, Textgegenüberstellung bei 11 |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | kein Verweis auf den Entwurf in der Vorlage; die Geschäftszahl im Dateinamen verbindet sie (`datenlage.ts`); auf data.gv.at nennen 22 von 38 Einträgen Begutachtung und Regierungsvorlage zusammen (data.gv.at, 23.12.2026, Links nicht geöffnet) |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | 3 der letzten zehn Vorlagen mit Stellungnahmen (Abschnitt 5, 24.12.2026): 88406/2026 (Raumordnungsgesetz) sagt bei drei Bestimmungen, was „als Ergebnis des Begutachtungsverfahrens“ ergänzt wurde, ebenso 37427/2025 und 78379/2024; LG-11829/2023-52 (12 Stellungnahmen) nennt die Begutachtung nicht, 113253/2025-73 zitiert nur eine Kostenangabe |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | Weiterverwendung nur mit schriftlicher Genehmigung; auf data.gv.at 38 Gesetze seit 17.09.2025 mit CC BY 4.0 (gelesen 23.12.2026) |
| Parlament | Wo finde ich die Dokumente? | für Programme gesperrt | Gesetzesbeschluss als PDF; die Protokolle stehen auf Seiten, die Programme ausschließen; auf den gelesenen Seiten kein Ausschussbericht |
| Parlament | Bleibt alles auffindbar? | für Programme gesperrt | Beschlüsse je Jahr seit 2021; 13 von 13 beschlossenen der 14 gelesenen Gesetze |
| Parlament | Was ist an der Station passiert? | für Programme gesperrt | der Tag steht da, die Abstimmung nicht (35 von 35 Beschlüssen); ob die Protokolle sie nennen, darf ein Programm nicht nachsehen |
| Parlament | Was steht im Text? | für Programme gesperrt | Gesetzesbeschluss als PDF bei 13 von 13 gelesenen Beschlüssen (23.12.2026) |
| Parlament | Womit hängt die Station zusammen? | für Programme gesperrt | jeder Beschluss verlinkt seine Vorlage, bei 13 von 13 gelesenen |
| Parlament | Wie kann ich mitreden? | Lücke belegt | die Seiten der Vorlagen und Beschlüsse sagen nichts dazu, ein Register gibt es nicht (23.12.2026) |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | Weiterverwendung nur mit schriftlicher Genehmigung; auf data.gv.at 38 Gesetze seit 17.09.2025 mit CC BY 4.0 (gelesen 23.12.2026) |

### Niederösterreich

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja, an ein bis zwei Fällen gelesen | auf der Seite des Landes, solange die Frist läuft: 2 von 2 Gesetzesentwürfen vom Herbst 2026, in derselben Form wie 8 Verordnungen (Messung vom 04.11.2026) |
| Entwurf | Bleibt alles auffindbar? | Lücke belegt | der Entwurf verschwindet mit Fristende (`datenlage.ts`); 6 von 8 gelesenen „Synopsen“ enthalten ihn später wieder |
| Entwurf | Was ist an der Station passiert? | Lücke belegt | kein Beginn (`datenlage.ts`) |
| Entwurf | Was steht im Text? | ja | PDF bei 8 von 8 gelesenen Gesetzesentwürfen: 2 vom Herbst 2026 (Messung vom 04.11.2026), 6 in den „Synopsen“ des Landtags (23.12.2026) |
| Entwurf | Womit hängt die Station zusammen? | ja | alle 4 gelesenen Gesetzesentwürfe, die eine Richtlinie umsetzen, nennen sie im Gesetzestext (Ltg.-582, 992, 1056 und 1187, gelesen in den „Synopsen“ des Landtags); der Abschnitt „EU-Konformität“ sagt nur, ob etwas widerspricht |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | „ausnahmslos“ nur mit schriftlicher Genehmigung (`landtagsregister.md`) |
| Begutachtung | Bleibt alles auffindbar? | Lücke belegt | die Frist verschwindet mit dem Entwurf |
| Begutachtung | Was ist an der Station passiert? | Lücke belegt | nur das Ende der Frist |
| Begutachtung | Womit hängt die Station zusammen? | Lücke belegt | beim Entwurf kein Verweis; Entwurf und Stellungnahmen stehen später zusammen in der „Synopse“ der Vorlage (6 von 8 gelesenen) |
| Begutachtung | Wie kann ich mitreden? | ja | Adresse und Fristende auf der Seite (gespeicherte Seite vom 30.10.2026); Stellungnahmen beim Landtag, in der „Synopse“ bei 33 von 38 Vorlagen der XX. GP |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | „ausnahmslos“ nur mit schriftlicher Genehmigung |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | Register des Landtags, dauerhafte Adresse je Gegenstand; alle 38 Regierungsvorlagen der XX. GP mit Gesetzesentwurf (23.12.2026) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | Register des Landtags: Vorlage V-610 von 1954 geöffnet, mit allen Dokumenten. Es beginnt mit der IV. GP (1945 bis 1949, 41 Einträge); zur I. bis III. GP findet die Suche nichts (23.12.2026) |
| Regierungsvorlage | Was ist an der Station passiert? | ja | „Historie“ mit Tag je Schritt bei allen 38 Regierungsvorlagen der XX. GP |
| Regierungsvorlage | Was steht im Text? | ja | „Gesetzesentwurf“ als PDF bei allen 38 |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | alle 38 Regierungsvorlagen der XX. GP mit Gesetzesentwurf gelesen (23.12.2026): Bei 33 liegt eine „Synopse“, bei 5 keine, 3 davon sagen, dass von einer Begutachtung abgesehen wurde. Von 8 geöffneten „Synopsen“ enthalten 6 den ausgesendeten Entwurf (Ltg.-102, 582, 841, 992, 1056, 1187), 2 nur Stellungnahmen (Ltg.-618/XX-2025, 12. Novelle der NÖ Bauordnung 2014; Ltg.-387/XX-2024). Auch der Motivenbericht dieser beiden nennt weder den Entwurf noch seine Adresse |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | die „Synopse“ gibt die Stellungnahmen wieder; was daraus wurde, sagt sie bei acht der letzten zehn (Abschnitt 5), etwa Ltg.-1056 („Den Empfehlungen wurde nachgekommen“), bei Ltg.-1020 und 992 nicht, auch nicht bei den älteren Ltg.-102 und 387 |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | „ausnahmslos“ nur mit schriftlicher Genehmigung, auch beim Landtag (`landtagsregister.md`) |
| Parlament | Wo finde ich die Dokumente? | ja | Ausschussantrag und Gesetzesbeschluss bei allen 37 beschlossenen Vorlagen der XX. GP; Sitzungsbericht als PDF auf der Seite der Sitzung (23.12.2026) |
| Parlament | Bleibt alles auffindbar? | ja | dasselbe Register: Gesetzesbeschluss zu V-610 von 1954 geöffnet, dauerhafte Adressen |
| Parlament | Was ist an der Station passiert? | ja | Tag am Gegenstand, Abstimmung auf der Seite der Sitzung, einstimmig oder nach Klubs: bei 23 von 23 Gesetzen aus neun Sitzungen von 2023 bis 2026 (23.12.2026) |
| Parlament | Was steht im Text? | ja | „Gesetzesbeschluss“ als PDF bei allen 37 beschlossenen Vorlagen der XX. GP |
| Parlament | Womit hängt die Station zusammen? | ja | Vorlage, Ausschuss und Beschluss auf einer Seite bei allen 37, das Landesgesetzblatt bei 35; die anderen zwei wurden erst im November und Dezember 2026 beschlossen |
| Parlament | Wie kann ich mitreden? | Lücke belegt | kein Eintrag sagt, ob man sich noch äußern kann (rund 9 Anträge, 38 Vorlagen); er nennt aber das Ende der Einspruchsfrist der Landesbürger und Gemeinden mit Tag |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | „ausnahmslos“ nur mit schriftlicher Genehmigung |

### Oberösterreich

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | im System des Landtags, vom Land verlinkt: Entwurf bei allen 12 gelesenen Gesetzen von 2020 bis 2026 (24.12.2026) |
| Entwurf | Bleibt alles auffindbar? | ja | 95 Gesetzesentwürfe seit 2020 (Schnittstelle des Monitors, 23.12.2026) |
| Entwurf | Was ist an der Station passiert? | ja | Beginn und Ende bei 93 von 94 Gesetzesentwürfen (Zählung vom 14.12.2026, `shared/data/datenlage.json`); beim 94. lädt die Seite nicht (siehe Begutachtung) |
| Entwurf | Was steht im Text? | ja | PDF bei allen 12 gelesenen Gesetzen |
| Entwurf | Womit hängt die Station zusammen? | ja | eigener Abschnitt V bei 26 von 30 Gesetzesentwürfen seit Oktober 2024; alle 7, die eine Richtlinie umsetzen, nennen sie (Messung vom 04.11.2026) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | das Land erlaubt die Weiterverwendung seiner Seiten mit Quelle, und das System des Landtags verlinkt diese Bedingungen; Rechte Dritter nehmen sie aus, nach unserer Lesart also auch die an Stellungnahmen (`landtagsregister.md`, Nachtrag vom 26.12.2026) |
| Begutachtung | Bleibt alles auffindbar? | ja | Fristende bei allen 91 abgeschlossenen Gesetzesentwürfen seit 2020 (Zählung vom 14.12.2026, `shared/data/datenlage.json`), die Stellungnahmen auf derselben Seite. Bei einem, der Oö. Umweltschutzgesetz-Novelle 2021 (2021/16032), meldet die verlinkte Seite des Landtags „FEHLER: Informationen zur Landtagsbeilage konnten nicht geladen werden“, am 14. und am 23.12.2026: ein Fehler der Website, darum keine Lücke |
| Begutachtung | Was ist an der Station passiert? | ja | Beginn und Ende bei 93 von 94 Gesetzesentwürfen (dieselbe Zählung); beim 94. lädt die Seite nicht (siehe oben) |
| Begutachtung | Womit hängt die Station zusammen? | ja | Frist und Stellungnahmen auf der Seite des Entwurfs, bei allen 12 gelesenen Gesetzen |
| Begutachtung | Wie kann ich mitreden? | ja | die Liste des Landes nennt den Link „Stellungnahme abgeben“ am Ende jedes Gesetzesentwurfs (gespeicherte Seite vom 22.10.2026), Stellungnahmen ab der Vorlage bei allen 12 gelesenen Gesetzen |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | wie beim Entwurf: erlaubt, bis auf die Rechte Dritter an Stellungnahmen |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | beim Entwurf im System des Landtags, bei allen 12 gelesenen Gesetzen |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | dieselben 12 Gesetze seit 2020 gelesen. Das Register selbst nennt die „vollständige Abfrage ab der XXV. Gesetzgebungsperiode (Beilage 1/1997 vom 31. Oktober 1997) möglich“ (`landtagsregister.md`) |
| Regierungsvorlage | Was ist an der Station passiert? | ja | „Einlangen“ mit Tag bei allen 12 gelesenen Gesetzen |
| Regierungsvorlage | Was steht im Text? | ja | PDF bei allen 12 gelesenen Gesetzen |
| Regierungsvorlage | Womit hängt die Station zusammen? | ja | Entwurf und Vorlage auf derselben Seite, 88 der 91 abgeschlossenen sind schon so weit (dieselbe Zählung; `datenlage.ts`) |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | 16 von 25 gespeicherten Vorlagen nennen weder Begutachtung noch Stellungnahmen, auch Beilage 1191/2025 nicht, zu deren Entwurf 13 Stellungnahmen veröffentlicht sind (23.12.2026) |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | ja | wie beim Entwurf: erlaubt, wenn man die Quelle nennt |
| Parlament | Wo finde ich die Dokumente? | ja | Ausschussbericht und Wortprotokolle bei 11 von 12 gelesenen Gesetzen auf ihrer Seite; beim zwölften (LGBl. Nr. 59/2025) steht der Bericht bei den Beilagen des Landtags (1171/2025) |
| Parlament | Bleibt alles auffindbar? | ja | dieselben 12 Gesetze seit 2020 gelesen. Das Register selbst nennt die „vollständige Abfrage ab der XXV. Gesetzgebungsperiode (Beilage 1/1997 vom 31. Oktober 1997) möglich“ (`landtagsregister.md`) |
| Parlament | Was ist an der Station passiert? | ja | Abstimmung bei 81 von 81 Beschlüssen, 17 davon nur „mehrstimmig“ (`laender.md`, „Measured figures“) |
| Parlament | Was steht im Text? | Lücke belegt | der Ausschussbericht trägt den Gesetzestext (`datenlage.ts`). Bei 2 von 12 gelesenen Gesetzen hat der Landtag ihn danach noch geändert (LGBl. Nr. 56/2023 und 79/2024); dort stehen Bericht und Abänderungsantrag, kein beschlossener Text |
| Parlament | Womit hängt die Station zusammen? | ja, bis auf Einzelfälle | alles auf einer Seite, mit dem Landesgesetzblatt, bei 11 von 12 gelesenen Gesetzen. Bei LGBl. Nr. 59/2025 fehlen Ausschuss und Bericht, den das RIS nennt (Beilage 1171/2025); dessen eigene Seite verweist nicht auf das Gesetz (24.12.2026) |
| Parlament | Wie kann ich mitreden? | Lücke belegt | kein Eintrag sagt, ob man sich noch äußern kann (6 Anträge, 12 Vorlagen) |
| Parlament | Darf ich die Daten weiterverwenden? | ja | wie beim Entwurf: erlaubt, wenn man die Quelle nennt |

### Salzburg

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | Entwurf auf der Seite des Landes bei allen 239 Gesetzesentwürfen seit 2017 (Zählung vom 14.12.2026, `shared/data/datenlage.json`) |
| Entwurf | Bleibt alles auffindbar? | ja | alle Entwürfe seit 2004 (`datenlage.ts`), 239 Gesetzesentwürfe seit 2017 gezählt |
| Entwurf | Was ist an der Station passiert? | ja | Titel und Beginn bei allen 239 Gesetzesentwürfen (dieselbe Zählung) |
| Entwurf | Was steht im Text? | ja | PDF bei allen 239 Gesetzesentwürfen, Textgegenüberstellung bei 93 |
| Entwurf | Womit hängt die Station zusammen? | ja | eigener Abschnitt bei allen 58 Gesetzesentwürfen seit Oktober 2024; von 16 mit EU-Bezug nennen 14 den Rechtsakt in den Erläuterungen, 2 im Gesetzestext (Messung vom 04.11.2026) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | keine Lizenz, nur ein allgemeiner Hinweis des Landes auf das Urheberrecht (`landtagsregister.md`); auf data.gv.at keine Entwürfe und bei allen 11 Einträgen keine Lizenz; § 11 Abs. 1 und § 15 Abs. 1 DDSG-Gesetz erlauben die Weiterverwendung (data.gv.at und RIS, 23.12.2026) |
| Begutachtung | Bleibt alles auffindbar? | Lücke belegt | bei abgeschlossenen nur noch der Beginn der Frist: 0 von 767 Einträgen nennen das Ende (`datenlage.ts`, 14.12.2026) |
| Begutachtung | Was ist an der Station passiert? | ja | Beginn und Ende, solange die Frist läuft; der Beginn bei allen 239 Gesetzesentwürfen seit 2017 (Zählung vom 14.12.2026, `shared/data/datenlage.json`) |
| Begutachtung | Womit hängt die Station zusammen? | ja | die Stellungnahmen stehen beim Entwurf, bei allen 10 gelesenen Gesetzesentwürfen von 2020 bis 2026 (Schnittstelle des Monitors, 24.12.2026) |
| Begutachtung | Wie kann ich mitreden? | ja | Frist und E-Mail-Adresse auf der Seite des Landes, Stellungnahmen mit Zustimmung bei allen 10 gelesenen |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | keine Lizenz, nur ein allgemeiner Hinweis des Landes auf das Urheberrecht; auf data.gv.at keine Entwürfe und bei allen 11 Einträgen keine Lizenz; § 11 Abs. 1 und § 15 Abs. 1 DDSG-Gesetz erlauben die Weiterverwendung (data.gv.at und RIS, 23.12.2026) |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | Seite im Register des Landtags mit Text und PDF, bei allen 219 Gesetzesvorlagen der 16. und 17. GP (gespeicherte Listen) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | Register nach Angabe des Landtags seit Mai 1994 (`landtagsregister.md`); 219 Gesetzesvorlagen der 16. und 17. GP gezählt |
| Regierungsvorlage | Was ist an der Station passiert? | Lücke belegt | das Register nennt bei allen 219 Gesetzesvorlagen „Meldung vom“ mit einem Sitzungstag und sagt nicht, wofür er steht. Bei 77 von 152 Vorlagen mit Ausschussbericht ist es dessen Tag, sonst eine Sitzung 28 bis 119 Tage davor (gespeicherte Listen, 23.12.2026) |
| Regierungsvorlage | Was steht im Text? | ja | voller Text auf der Seite des Registers und als PDF, dieselben 219 |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | nur einzelne Vorlagen nennen die Adresse der Stellungnahmen zum Entwurf: 13 von 209 gespeicherten (23.12.2026) |
| Regierungsvorlage | Wie kann ich mitreden? | ja | „Ergebnis des Begutachtungsverfahrens“ bei 264 von 264 zugeordneten Vorlagen seit 2016 (`laender.md`). Wie weit es auf einzelne Anregungen eingeht: Abschnitt 5, „Antworten auf die Stellungnahmen“ |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | keine Lizenz, nur ein allgemeiner Hinweis des Landes auf das Urheberrecht; auf data.gv.at keine Entwürfe und bei allen 11 Einträgen keine Lizenz; § 11 Abs. 1 und § 15 Abs. 1 DDSG-Gesetz erlauben die Weiterverwendung (data.gv.at und RIS, 23.12.2026) |
| Parlament | Wo finde ich die Dokumente? | ja | 247 Ausschussberichte zu Vorlagen der 16. und 17. GP im Register, Sitzungsprotokolle als eigene Dokumentart (`landtagsregister.md`) |
| Parlament | Bleibt alles auffindbar? | ja | Register nach Angabe des Landtags seit Mai 1994, dieselben 247 Berichte |
| Parlament | Was ist an der Station passiert? | ja | Tag im Register; die Abstimmung des Landtags steht in allen 54 gespeicherten Ausschussberichten zu Vorlagen (29 einstimmig, 25 nach Klubs) und in allen 102 zu Anträgen, 15. bis 17. GP (24.12.2026). Die 53 von 54 in `laender.md` zählen, was der Monitor liest |
| Parlament | Was steht im Text? | Lücke belegt | 246 von 247 gespeicherten Ausschussberichten zu Vorlagen verweisen auf den Text der Vorlage und nennen höchstens die Änderungen, einer enthält den ganzen Text (24.12.2026); den beschlossenen Text zeigt erst das Landesgesetzblatt |
| Parlament | Womit hängt die Station zusammen? | ja | alle 247 Ausschussberichte zu Vorlagen der 16. und 17. GP nennen die Nummer der Vorlage im Titel (gespeicherte Listen) |
| Parlament | Wie kann ich mitreden? | Lücke belegt | keine Stellungnahme vorgesehen; beim Gegenstand steht nichts dazu |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | keine Lizenz, nur ein allgemeiner Hinweis des Landes auf das Urheberrecht; auf data.gv.at keine Entwürfe und bei allen 11 Einträgen keine Lizenz; § 11 Abs. 1 und § 15 Abs. 1 DDSG-Gesetz erlauben die Weiterverwendung (data.gv.at und RIS, 23.12.2026) |

### Steiermark

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | Dokumente bei allen 176 Gesetzesentwürfen seit 2017 im System des Landtags (Zählung vom 14.12.2026, `shared/data/datenlage.json`), auch auf der „Plattform Landesrecht“ |
| Entwurf | Bleibt alles auffindbar? | ja | nach Angabe des Landes seit November 2000 (`datenlage-pruefung.md`), 176 Gesetzesentwürfe seit 2017 gezählt |
| Entwurf | Was ist an der Station passiert? | ja | Beginn und Ende bei allen 176 Gesetzesentwürfen (dieselbe Zählung) |
| Entwurf | Was steht im Text? | ja | PDF bei allen 176 Gesetzesentwürfen, Textgegenüberstellung bei 136 |
| Entwurf | Womit hängt die Station zusammen? | ja | Abschnitt zum EU-Recht in der Folgenabschätzung bei 36 von 40 Gesetzesentwürfen seit Oktober 2024, bei 4 im Fließtext; alle 8, die eine Richtlinie umsetzen, nennen sie (Messung vom 04.11.2026) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | jede Nutzung ohne Zustimmung untersagt (Impressum des Landes, `landtagsregister.md`); auf data.gv.at trägt die Schnittstelle des Landtags CC BY 4.0 (gelesen 23.12.2026) |
| Begutachtung | Bleibt alles auffindbar? | ja | Frist bei allen 175 abgeschlossenen Gesetzesentwürfen seit 2017 (Zählung vom 14.12.2026, `shared/data/datenlage.json`), die Stellungnahmen beim Entwurf |
| Begutachtung | Was ist an der Station passiert? | ja | Beginn und Ende bei allen 176 Gesetzesentwürfen (dieselbe Zählung) |
| Begutachtung | Womit hängt die Station zusammen? | ja | die Stellungnahmen stehen beim Entwurf, bei 15 von 17 gelesenen Gesetzesentwürfen; bei den übrigen zwei nennt die Seite keine (24.12.2026) |
| Begutachtung | Wie kann ich mitreden? | ja | Versendeschreiben bei allen 128 Gesetzesentwürfen seit Ende 2019; alle 10 gelesenen von 2020 bis 2026 nennen Adresse, Ende der Frist und dass jede Person Stellung nehmen kann (24.12.2026) |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | jede Nutzung ohne Zustimmung untersagt; auf data.gv.at trägt die Schnittstelle des Landtags CC BY 4.0 (gelesen 23.12.2026) |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | im System des Landtags, bei allen 271 Gesetzesvorlagen seit Juni 2015 (eigener Speicher, 18.12.2026) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | im System des Landtags alle 271 Gesetzesvorlagen seit Juni 2015 |
| Regierungsvorlage | Was ist an der Station passiert? | ja | Tag der Einbringung bei allen 271 Gesetzesvorlagen |
| Regierungsvorlage | Was steht im Text? | ja | Gesetzestext bei allen 271 Gesetzesvorlagen, Erläuterungen bei 269 |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | Begutachtung und Vorlage nennen einander nicht (`laender.md`, „Steiermark is followed …“) |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | keine der letzten zehn Vorlagen mit Stellungnahmen erwähnt die Begutachtung, die davor (EZ 1036/1) gibt Einwände der Landwirtschaftskammer wieder und geht darauf ein (Abschnitt 5, 24.12.2026). Davor gelesen, 10 Vorlagen mit Stellungnahmen (23.12.2026): EZ 3285/1 der XVIII. GP gibt einen Einwand der Stadt Graz aus der Begutachtung wieder und geht darauf ein; 9 erwähnen die Begutachtung nicht (EZ 1474, 2515, 2822 und 4178 der XVIII., 521, 808, 939, 1406 und 1409 der XIX. GP) |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | jede Nutzung ohne Zustimmung untersagt; auf data.gv.at trägt die Schnittstelle des Landtags CC BY 4.0 (gelesen 23.12.2026) |
| Parlament | Wo finde ich die Dokumente? | ja | Ausschussbericht bei allen 260 beschlossenen Gesetzesvorlagen seit Juni 2015, Beschluss im System des Landtags, Stenographisches Protokoll auf seiner Website (`landtagsregister.md`) |
| Parlament | Bleibt alles auffindbar? | ja | im System des Landtags alle 260 seit Juni 2015 |
| Parlament | Was ist an der Station passiert? | ja | Tag und Abstimmung im Kopf des Beschlusses, einstimmig oder nach Klubs, bei 17 von 17 gelesenen Beschlüssen von 2020 bis 2026 (23.12.2026) |
| Parlament | Was steht im Text? | ja, bis auf Einzelfälle | beschlossener Gesetzestext bei 16 von 17 gelesenen Beschlüssen, als Word-Dokument oder PDF. Der Beschluss Nr. 806 der XVIII. GP (Bergsportgesetz, EZ 2574/4) spricht vom „beiliegenden Gesetz“, es liegt aber keines bei (23.12.2026) |
| Parlament | Womit hängt die Station zusammen? | ja | Vorlage, Bericht und Beschluss unter derselben Einlagezahl, bei allen 260 beschlossenen Gesetzesvorlagen |
| Parlament | Wie kann ich mitreden? | Lücke belegt | kein Eintrag sagt, ob man sich noch äußern kann (7 gespeicherte Gegenstände) |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | jede Nutzung ohne Zustimmung untersagt; auf data.gv.at trägt die Schnittstelle des Landtags CC BY 4.0 (gelesen 23.12.2026) |

### Tirol

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | für Programme gesperrt | nur in der Landtagsevidenz (`datenlage.ts`) |
| Entwurf | Bleibt alles auffindbar? | für Programme gesperrt | die Liste des Landes hält einen Entwurf wenige Wochen, danach nur die Landtagsevidenz (`datenlage.ts`) |
| Entwurf | Was ist an der Station passiert? | ja | Titel, Beginn und Ende bei allen 13 Gesetzesentwürfen, die von 23.10. bis 23.12.2026 auf der Liste des Landes standen |
| Entwurf | Was steht im Text? | für Programme gesperrt | nur in der Landtagsevidenz (`datenlage.ts`) |
| Entwurf | Womit hängt die Station zusammen? | für Programme gesperrt | der EU-Bezug steht in den Dokumenten der Landtagsevidenz (`datenlage.ts`) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | Weiterverwendung nur auf Antrag; auf data.gv.at trägt der Eintrag „Parlamentarische Materialien des Tiroler Landtags“ CC BY 4.0 (gelesen 23.12.2026) |
| Begutachtung | Bleibt alles auffindbar? | für Programme gesperrt | nach wenigen Wochen nur die Landtagsevidenz |
| Begutachtung | Was ist an der Station passiert? | ja | Beginn und Ende bei allen 13 Gesetzesentwürfen, die von 23.10. bis 23.12.2026 auf der Liste des Landes standen |
| Begutachtung | Womit hängt die Station zusammen? | für Programme gesperrt | die Stellungnahmen stehen in der Landtagsevidenz |
| Begutachtung | Wie kann ich mitreden? | für Programme gesperrt | die Adresse steht auf der Liste (gespeicherte Seite vom 29.11.2026), die Stellungnahmen in der Landtagsevidenz |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | Weiterverwendung nur auf Antrag; auf data.gv.at trägt der Eintrag „Parlamentarische Materialien des Tiroler Landtags“ CC BY 4.0 (gelesen 23.12.2026) |
| Regierungsvorlage | Wo finde ich die Dokumente? | für Programme gesperrt | Landtagsevidenz |
| Regierungsvorlage | Bleibt alles auffindbar? | für Programme gesperrt | Landtagsevidenz |
| Regierungsvorlage | Was ist an der Station passiert? | für Programme gesperrt | Landtagsevidenz |
| Regierungsvorlage | Was steht im Text? | für Programme gesperrt | Landtagsevidenz |
| Regierungsvorlage | Womit hängt die Station zusammen? | für Programme gesperrt | Landtagsevidenz |
| Regierungsvorlage | Wie kann ich mitreden? | für Programme gesperrt | Landtagsevidenz |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | Weiterverwendung nur auf Antrag; auf data.gv.at trägt der Eintrag „Parlamentarische Materialien des Tiroler Landtags“ CC BY 4.0 (gelesen 23.12.2026) |
| Parlament | Wo finde ich die Dokumente? | für Programme gesperrt | Landtagsevidenz |
| Parlament | Bleibt alles auffindbar? | für Programme gesperrt | Landtagsevidenz |
| Parlament | Was ist an der Station passiert? | für Programme gesperrt | Landtagsevidenz |
| Parlament | Was steht im Text? | für Programme gesperrt | Landtagsevidenz |
| Parlament | Womit hängt die Station zusammen? | für Programme gesperrt | Landtagsevidenz |
| Parlament | Wie kann ich mitreden? | für Programme gesperrt | Landtagsevidenz |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | Weiterverwendung nur auf Antrag; auf data.gv.at trägt der Eintrag „Parlamentarische Materialien des Tiroler Landtags“ CC BY 4.0 (gelesen 23.12.2026) |

### Vorarlberg

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | Begutachtungsentwurf auf allen 15 gelesenen Seiten von Vorhaben, die in Begutachtung waren (23.12.2026) |
| Entwurf | Bleibt alles auffindbar? | Lücke belegt | die Liste „laufende und kürzlich abgeschlossene“ hielt am 23.12.2026 23 abgeschlossene Vorhaben, alle ab LGBl. Nr. 29/2025 vom 10.06.2025. Das Gesetz über Erleichterungen für Vorhaben der Energiewende, LGBl. Nr. 21/2025, steht nicht mehr darauf; in Begutachtung war es ([ORF Vorarlberg, 30.12.2024](https://vorarlberg.orf.at/stories/3287170/)). Der Link „Bereits abgeschlossene Gesetzesvorhaben“ führt auf die Suche des Landes, deren Seite ohne JavaScript keine Treffer zeigt |
| Entwurf | Was ist an der Station passiert? | Lücke belegt | kein Beginn (`datenlage.ts`) |
| Entwurf | Was steht im Text? | ja | PDF, dazu ein „Kunsttext“ mit farbig markierten Änderungen, bei allen 15 |
| Entwurf | Womit hängt die Station zusammen? | ja | Abschnitt „EU-Recht“ in den Erläuternden Bemerkungen bei 2 von 2 Entwürfen (Messung vom 04.11.2026) und 9 von 9 gelesenen Vorlagen; wo eine Richtlinie umgesetzt wird, nennt er sie (23.12.2026) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | das Impressum spricht nur von Bildern (`landtagsregister.md`); auf data.gv.at tragen „Laufende und kürzlich abgeschlossene Gesetzesvorhaben“ und der Eintrag des Landtags CC BY 4.0 (gelesen 23.12.2026) |
| Begutachtung | Bleibt alles auffindbar? | Lücke belegt | dieselbe Seite wie der Entwurf |
| Begutachtung | Was ist an der Station passiert? | Lücke belegt | nur das Ende der Frist (`datenlage.ts`) |
| Begutachtung | Womit hängt die Station zusammen? | ja | „Externe Stellungnahmen“ auf 10 von 15 gelesenen Seiten von Vorhaben; die übrigen fünf nennen keine (23.12.2026) |
| Begutachtung | Wie kann ich mitreden? | ja | Adresse und Online-Formular auf allen 15 gelesenen Seiten von Vorhaben, Stellungnahmen auf 10 |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | das Impressum spricht nur von Bildern; auf data.gv.at tragen „Laufende und kürzlich abgeschlossene Gesetzesvorhaben“ und der Eintrag des Landtags CC BY 4.0 (gelesen 23.12.2026) |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | auf der Seite des Vorhabens, bei allen 18 abgeschlossenen der Liste mit einer Regierungsvorlage; die übrigen 5 kamen als Selbstständiger Antrag (alle 23 gelesen am 23.12.2026) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | im Informationssystem des Landtags; sein Suchformular bietet die Jahre ab 1948 an (`landtagsregister.md`), geöffnet sind 18 Gegenstände |
| Regierungsvorlage | Was ist an der Station passiert? | ja, an ein bis zwei Fällen gelesen | Eingelangt, zugewiesen, behandelt, je mit Tag, an einer Vorlage gelesen; 17 Anträge stehen in derselben Form im Informationssystem. Die Seiten der Vorhaben verlinken es nicht, darum sind weitere Vorlagen dort nicht geöffnet |
| Regierungsvorlage | Was steht im Text? | ja | PDF, bei allen 18 |
| Regierungsvorlage | Womit hängt die Station zusammen? | ja | Entwurf und Vorlage auf derselben Seite, bei allen 18 |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | die letzten zehn Vorlagen mit Stellungnahmen (Abschnitt 5, 24.12.2026): 107/2026 beschreibt, was das Begutachtungsverfahren ergeben hat; 9 erwähnen es nicht (75, 54, 51/2026 und 164, 157, 156, 112, 107, 93/2025), ebenso wenig die ältere 50/2025 |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | das Informationssystem nennt keine Bedingungen (`landtagsregister.md`); auf data.gv.at tragen „Laufende und kürzlich abgeschlossene Gesetzesvorhaben“ und der Eintrag des Landtags CC BY 4.0 (gelesen 23.12.2026) |
| Parlament | Wo finde ich die Dokumente? | Lücke belegt | Protokolle im Informationssystem bis Juni 2023; „Ausschussvorlage“ sind Entschließungen, kein Bericht zu einem Gesetz (23.12.2026) |
| Parlament | Bleibt alles auffindbar? | ja | im Informationssystem des Landtags, dieselben 18 Gegenstände |
| Parlament | Was ist an der Station passiert? | Lücke belegt | Tag und „Angenommen“ stehen da; die Abstimmung nennt nur das Protokoll, und das neueste gefundene ist vom Juni 2023 |
| Parlament | Was steht im Text? | ja | Gesetzesbeschluss als PDF, bei allen 23 abgeschlossenen Vorhaben der Liste |
| Parlament | Womit hängt die Station zusammen? | ja | Vorlage oder Antrag, Beschluss und Landesgesetzblatt auf der Seite des Vorhabens, bei allen 23 |
| Parlament | Wie kann ich mitreden? | Lücke belegt | kein Eintrag sagt, ob man sich noch äußern kann (17 gespeicherte Gegenstände) |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | das Informationssystem nennt keine Bedingungen; auf data.gv.at tragen „Laufende und kürzlich abgeschlossene Gesetzesvorhaben“ und der Eintrag des Landtags CC BY 4.0 (gelesen 23.12.2026) |

### Wien

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | auf der Seite der Stadt, bei allen 5 Gesetzesentwürfen der Liste vom 23.12.2026 |
| Entwurf | Bleibt alles auffindbar? | Lücke belegt | bis zum Beschluss, höchstens ein Jahr (`datenlage.ts`) |
| Entwurf | Was ist an der Station passiert? | ja | Beginn und Ende, 5 von 5 (`datenlage.ts`) |
| Entwurf | Was steht im Text? | ja | PDF mit Textgegenüberstellung bei 5 von 5 gelesenen Entwürfen vom Herbst 2026 |
| Entwurf | Womit hängt die Station zusammen? | ja | eigener Abschnitt im Vorblatt bei 5 von 5 gelesenen Entwürfen vom Herbst 2026 |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | die Seite trägt CC BY 4.0; ob das für die verlinkten Entwürfe gilt, sagt sie nicht (`landtagsregister.md`) |
| Begutachtung | Bleibt alles auffindbar? | Lücke belegt | Stellungnahmen und Frist verschwinden mit dem Entwurf |
| Begutachtung | Was ist an der Station passiert? | ja | Beginn und Ende, 5 von 5 |
| Begutachtung | Womit hängt die Station zusammen? | ja | Verweis auf die Stellungnahmen beim Entwurf, bei 4 von 4 Entwürfen vom Herbst 2026 mit Stellungnahmen (3 Gesetze, 1 Verordnung) |
| Begutachtung | Wie kann ich mitreden? | ja | Adresse je Entwurf (gespeicherte Seite vom 14.12.2026), Stellungnahmen bei denselben 4 Entwürfen |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | wie beim Entwurf: nicht gesagt, ob CC BY für die Stellungnahmen gilt |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | Beilage als PDF bei allen 16 Vorlagen der laufenden Wahlperiode; die übrigen 21 Gesetzesentwürfe der Liste kamen als Initiativantrag (23.12.2026) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | Infodat: die erste Landtagssitzung vom 23.11.1973 und das erste Gesetz danach geöffnet (LGBl. Nr. 2/1974, mit Beilage 7/1973 als PDF; 24.12.2026); 37 Gesetzesentwürfe der laufenden Wahlperiode gelistet |
| Regierungsvorlage | Was ist an der Station passiert? | Lücke belegt | die Seite nennt die Sitzung und die Aktenzahl, keinen Tag der Einbringung (14 von 14 gelesenen Gesetzen, 23.12.2026) |
| Regierungsvorlage | Was steht im Text? | ja | PDF bei allen 16 Vorlagen der laufenden Wahlperiode, Textgegenüberstellung bei 15 (ohne: Beilage 17/2026) |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | keine der 8 gelesenen Vorlagen nennt den Entwurf, und der Entwurf keine Vorlage (23.12.2026) |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | keine der 8 gelesenen Vorlagen erwähnt die Begutachtung (Beilagen 25, 30 und 39/2025, 8, 9, 10, 15 und 22/2026); zu 22/2026 (Dienstgeberabgabe) hat die Stadt Stellungnahmen veröffentlicht (23.12.2026) |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | auf den Seiten der Infodat steht keine Lizenz (`landtagsregister.md`) |
| Parlament | Wo finde ich die Dokumente? | Lücke belegt | Sitzungsprotokoll und Wörtliches Protokoll ja, kein Ausschussbericht (14 von 14 gelesenen Gesetzen, 23.12.2026) |
| Parlament | Bleibt alles auffindbar? | ja | Infodat: dasselbe Gesetz von 1973 mit Abstimmung, Sitzungsprotokoll und Wörtlichem Protokoll; 14 gelesene Gesetze von 2025 und 2026 ebenso |
| Parlament | Was ist an der Station passiert? | ja | Tag, „angenommen“ und die Abstimmung nach Klubs bei 14 von 14 gelesenen Gesetzen (23.12.2026) |
| Parlament | Was steht im Text? | Lücke belegt | vor dem Landesgesetzblatt nur Beilage und Abänderungsantrag, kein beschlossener Text (14 von 14 gelesenen Gesetzen) |
| Parlament | Womit hängt die Station zusammen? | ja | Nummer des Landesgesetzblatts bei allen 35 kundgemachten Gesetzen der laufenden Wahlperiode, bei den 2 jüngsten steht „folgt nach der Kundmachung“ (23.12.2026) |
| Parlament | Wie kann ich mitreden? | Lücke belegt | kein Eintrag sagt, ob man sich noch äußern kann (rund 24 Gegenstände und 14 Gesetze) |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | auf den Seiten der Infodat steht keine Lizenz |

## 4. Die Beispiele bei den sieben Fragen

Sie gehören zu einem Gesetz, dem 1. Salzburger Erneuerbaren Ausbaugesetz. Jede
Station wurde am 23.12.2026 gelesen:

| Station | Gelesen in |
|---|---|
| EU-Richtlinie (EU) 2023/2413 | EUR-Lex; Eintrag auf data.europa.eu |
| Entwurf | Liste der Entwürfe des Landes, Anhang 32025: Beginn der Begutachtung 25.03.2025, die Richtlinie auf S. 3 und 10 |
| Begutachtung | dieselbe Liste: sechs veröffentlichte Stellungnahmen; das Ende der Frist zeigt sie nach Ablauf nicht mehr |
| Regierungsvorlage Nr. 444 | Register des Landtags und PDF; „Ergebnis des Begutachtungsverfahrens“ auf S. 10 und 11, mit vier namentlich genannten Organisationen. Das Register nennt als Tag nur den 04.06.2025, den des Beschlusses |
| Landtag | Ausschussbericht Nr. 515, mit dem Beschluss des Landtages vom 04.06.2025: einstimmig, eine Änderung (neuer § 48b) |
| Landesgesetzblatt | RIS, Anwendung `LgblAuth`, auch als XML: Kundmachung 16.06.2025, Verweise auf Vorlage und Ausschussbericht, das Feld für die Richtlinie leer |

Einen Verweis vom Entwurf zur Vorlage oder zurück gibt es bei diesem Gesetz
nicht.

## 5. Die Liste „Der Stand bei Bund und Ländern“

Ein Kästchen hat ein Häkchen, wenn die Angabe veröffentlicht ist, oder, bei
der Datenstruktur, wenn das Dokument im genannten Format abrufbar ist. Die
Regel im Ganzen: `vision-datenstruktur.md`, Abschnitt 6. **Die meisten
Kästchen sind Antworten der Übersicht,** und ihr Beleg steht in Abschnitt 3.
Hier stehen die übrigen: wonach die Übersicht nicht fragt, und wo die Liste
strenger ist. Der Test vergleicht jede Zeile mit der Seite.

Für das Gesetzblatt gezählt: RIS, Anwendungen `LgblAuth` und `BgblAuth`, alle
585 Landesgesetze, elf davon Verfassungsgesetze, und alle 219 Bundesgesetze
(BGBl. I) vom 01.10.2024 bis 23.12.2026, gezählt am 24.12.2026. Drei weitere
Einträge führt das RIS als Landesgesetz, sie sind aber Kundmachungen oder eine
Verordnung (Burgenland 31/2026, Steiermark 146/2024, Tirol 88/2026) und zählen
nicht mit.

**Wann das Feld für die EU‑Richtlinie als vergessen gilt:** wenn das Gesetz
selbst die Richtlinie nennt, die es umsetzt, und `CelexNummer` leer ist.
Gesucht wurde im Volltext nach „Richtlinie“, „RL“ und „CELEX“, jeder Treffer
mit leerem Feld ist gelesen. Ein einzelnes Gesetz ist ein Versehen, das Häkchen
bleibt und nennt es. Mehrere sind eine Lücke. Geschlossen ist sie, wenn die
fünf umsetzenden Gesetze danach alle ein ausgefülltes Feld haben: in
Oberösterreich seit 2025, in Niederösterreich seit März 2026. In Tirol sind es
seit der letzten Lücke vier.

**Gesetze aus einem Antrag von Abgeordneten** im selben Zeitraum, soweit das RIS
den Weg nennt: beim Bund 71 von 219, in Wien 31 von 63, in Salzburg 22 von 96,
in Burgenland 18 von 82, in der Steiermark 18 von 66, in Vorarlberg 9 von 31.
Bei Kärnten, Niederösterreich, Oberösterreich und Tirol nennt es ihn nicht.
Gelesen sind die Anträge an den gespeicherten Seiten der Register vom
19.12.2026 (`tests/fixtures/landtag-antraege`) und an den Listen des Monitors
vom 24.12.2026 (`/api/antraege`, `/api/laender/antraege`); sie reichen bei den
Ländern je nach Wahlperiode bis Oktober 2024 zurück. Gezählt sind nur Anträge
mit einem Gesetzestext.

**Wie die Antworten auf die Stellungnahmen gezählt sind.** Grundlage sind je
Stelle die letzten zehn Vorlagen, nach ihrer Nummer, zu deren Entwurf es
veröffentlichte Stellungnahmen gibt. Gezählt ist eine Vorlage, wenn sie, ihre
Erläuterungen oder ihre „Synopse“ von mindestens einer Stellungnahme oder einem
Wunsch aus der Begutachtung sagen, was daraus wurde. Dass eine Begutachtung
stattfand oder dass es keine Einwände gab, genügt nicht. Gelesen am
24.12.2026. Diese Zahl steht neben dem Kästchen. Angehakt wird es erst nach
der strengeren Regel mit den vier Punkten (`vision-datenstruktur.md`,
Abschnitt 6). Keine Stelle erfüllt sie bei ihren letzten fünf. Am nächsten
kommen ihr einzelne Vorlagen: in Niederösterreich die „Synopse“ zu Ltg.-1176,
in Salzburg Nr. 85 der 5. Session mit einer Tabelle (Bestimmung, Absender/in,
Kurzinhalt, Würdigung).

| Wer | Dokument | Kästchen | Stand | Beleg |
|---|---|---|---|---|
| alle zehn | Entwurf mit Frist | Ende der Frist | vorhanden | Abschnitt 6, „Alle zehn Stellen nennen das Ende der Frist, solange sie läuft“. Ob es danach stehen bleibt, sagt das Kästchen „Bleibt auffindbar“ |
| alle zehn | Gesetzblatt | RIS‑Format | vorhanden | alle 804 Gesetze der Zählung haben im RIS eine Fassung als XML und eine feste Adresse (ELI) |
| alle zehn | Gesetzblatt | Text | vorhanden | dieselbe Fassung; dass sie in Paragraphen gegliedert ist, gelesen an den 153 Gesetzen, in denen „Richtlinie“ vorkommt und das Feld für sie leer ist. Bei den vier Bundesfinanzgesetzen darunter steht der Text in einer Beilage, auch als XML |
| alle zehn | Gesetzblatt | Lizenz | vorhanden | die offenen Daten des RIS stehen unter CC BY 4.0 (`/quellen`) |
| alle neun Länder | Entwurf mit Frist | RIS‑Format | fehlt ganz oder teils | die Anwendung `Begut` des RIS enthält nur Entwürfe des Bundes (`docs/api-exploration.md`) |
| alle neun Länder | Regierungsvorlage | RIS‑Format | fehlt ganz oder teils | die Anwendung `RegV` enthält nur Vorlagen des Bundes |
| alle neun Länder | Beschlossener Text | RIS‑Format | fehlt ganz oder teils | im RIS steht erst das Gesetzblatt; in welcher Form der Text vorher steht, sagt Abschnitt 3 („Was steht im Text?“) |
| alle neun Länder | Stellungnahmen und Verfahren | Lizenz | fehlt ganz oder teils | Abschnitt 3, letzte Frage jeder Station. Beim Verfahren ausgenommen sind die Landtage Oberösterreichs, der Steiermark, Tirols und Vorarlbergs, siehe unten. Auch bei Entwurf, Vorlage, Antrag und beschlossenem Text steht fast nirgends eine; danach fragt die Liste seit 25.12.2026 nicht mehr, weil im RIS für alles CC BY 4.0 gilt (`vision-datenstruktur.md`, Abschnitt 6) |
| alle zehn | Stellungnahmen | gemeinsame Felder | fehlt ganz oder teils | es gibt keine gemeinsame Festlegung (`mitreden-formate-europa.md`) |
| alle zehn | Verfahren | ELI‑DL | fehlt ganz oder teils | kein Register eines Landtags und keine Schnittstelle des Parlaments gibt ELI‑DL aus (`landtagsregister.md`, `docs/api-exploration.md`) |
| Bund | Entwurf mit Frist | RIS‑Format | vorhanden | von den 165 Entwürfen der XXVIII. GP fehlt im RIS einer (60/ME); in der XXVII. GP waren es 12 von 350 |
| Bund | Entwurf mit Frist | Ende der Frist | vorhanden | Feld `EndeBegutachtungsfrist` der Anwendung `Begut` |
| Bund | Entwurf mit Frist | Wohin man schreibt | fehlt ganz oder teils | die Felder der Anwendung `Begut`: keines sagt, wohin man schreibt. Das Formular steht beim Parlament |
| Bund | Entwurf mit Frist | EU‑Richtlinie | fehlt ganz oder teils | dieselben Felder: keines für einen Rechtsakt der EU. Das Vorblatt nennt ihn (Abschnitt 3) |
| Bund | Stellungnahmen | Lizenz | fehlt ganz oder teils | das Parlament nimmt alles zu Stellungnahmen von der Weiterverwendung aus (`/quellen`) |
| Bund | Regierungsvorlage | RIS‑Format | vorhanden | Anwendung `RegV`, seit 2004 (Abschnitt 6) |
| Bund | Regierungsvorlage | Verweis auf den Entwurf | fehlt ganz oder teils | Felder der Anwendung `RegV`: keines für den Entwurf. Beim Parlament steht der Verweis, bei zusammengeführten Entwürfen nicht immer (Abschnitt 3) |
| Bund | Gesetzblatt | Link zur Vorlage | fehlt ganz oder teils | 127 der 219 Gesetze gehen auf eine Vorlage zurück; das Feld `Regierungsvorlage` nennt bei allen 127 die Nummer, bei keinem einen Link. 71 nennen einen Initiativantrag, 21 nur einen Ausschussbericht |
| Bund | Gesetzblatt | EU‑Richtlinie | vorhanden | Feld `CelexNummer` bei 54 der 219 Gesetze; leer trotz Umsetzung nur BGBl. I Nr. 75/2026 (LMSVG, „Umsetzungshinweis“ in § 106). Gegenprobe über das Vorblatt: Von 35 Gesetzen aus einem Entwurf, der EU‑Recht umsetzt, ist das Feld bei dreien leer (67/2025, 68/2026, 79/2026); weder Entwurf noch Gesetz nennen dort eine Richtlinie. BGBl. I Nr. 62/2026 sagt nur, eine Förderung diene „auch der Umsetzung einschlägiger Richtlinien“, und nennt keine |
| Bund | Verfahren | Lizenz | vorhanden | Listen CC BY 4.0, Dokumente freie Werke (`/quellen`); auf data.gv.at tragen die Ausschussberichte, Beschlüsse und Protokolle CC BY 3.0 AT |
| Bund | Beschlossener Text | RIS‑Format | fehlt ganz oder teils | der Beschluss steht beim Parlament, bei 67 Entwürfen der XXVI. und XXVII. GP fehlt er (Abschnitt 3) |
| Burgenland | Gesetzblatt | Link zur Vorlage | fehlt ganz oder teils | alle 82 mit der Nummer in `Regierungsvorlage` (64) oder `Initiativantrag` (18), keines mit Link |
| Burgenland | Gesetzblatt | EU‑Richtlinie | vorhanden | 21 von 82; leer trotz Umsetzung nur LGBl. Nr. 35/2025. Nr. 34/2025 passt § 37b Straßengesetz an zwei Richtlinien an, sagt aber nichts von einer Umsetzung |
| Kärnten | Gesetzblatt | Link zur Vorlage | fehlt ganz oder teils | bei keinem der 66 ist ein Feld ausgefüllt; auch im Text nennt keines der 27 gelesenen seine Vorlage |
| Kärnten | Gesetzblatt | EU‑Richtlinie | fehlt ganz oder teils | bei keinem der 66; mindestens sechs sagen im Text selbst, dass sie eine Richtlinie umsetzen |
| Niederösterreich | Gesetzblatt | Link zur Vorlage | vorhanden | 50 von 51 mit Link in `Materialien`, das 51. mit Link auf den Abänderungsantrag |
| Niederösterreich | Gesetzblatt | EU‑Richtlinie | vorhanden | 8 von 51. Leer trotz Umsetzung vier: LGBl. Nr. 33 und 63/2025, 1 und 12/2026 (05.01. und 02.02.2026). Die fünf umsetzenden Gesetze seit 30.03.2026 haben alle ein ausgefülltes Feld (21, 35, 38, 42 und 52/2026) |
| Oberösterreich | Gesetzblatt | Link zur Vorlage | fehlt ganz oder teils | bei keinem der 42 ist ein Feld für die Vorlage ausgefüllt; die Nummer steht im Text des Gesetzblatts |
| Oberösterreich | Gesetzblatt | EU‑Richtlinie | vorhanden | 9 von 42. Leer trotz Umsetzung drei, alle Ende 2024 (LGBl. Nr. 99, 100 und 127/2024); alle neun umsetzenden seit 2025 mit ausgefülltem Feld |
| Salzburg | Gesetzblatt | Link zur Vorlage | vorhanden | 73 von 96 mit Link auf die Vorlage, 22 auf den Antrag, alle 96 auf den Ausschussbericht |
| Salzburg | Gesetzblatt | EU‑Richtlinie | fehlt ganz oder teils | bei keinem der 96, auch bei keinem der 467 Gesetze seit 2015; mindestens sechs sagen im Text selbst, dass sie eine Richtlinie umsetzen |
| Steiermark | Gesetzblatt | Link zur Vorlage | vorhanden | alle 66 mit Link in `Materialien` |
| Steiermark | Gesetzblatt | EU‑Richtlinie | vorhanden | 11 von 66; kein Gesetz gefunden, das eine Richtlinie umsetzt und das Feld leer lässt |
| Tirol | Gesetzblatt | Link zur Vorlage | vorhanden | alle 88 mit Link in `Materialien` |
| Tirol | Gesetzblatt | EU‑Richtlinie | fehlt ganz oder teils | 16 von 88; leer trotz Umsetzung drei: LGBl. Nr. 73/2024, 70 und 71/2026 (17. und 18.08.2026). Seither vier umsetzende Gesetze, alle mit ausgefülltem Feld |
| Vorarlberg | Gesetzblatt | Link zur Vorlage | fehlt ganz oder teils | alle 31 mit der Nummer, nur eines mit Link |
| Vorarlberg | Gesetzblatt | EU‑Richtlinie | vorhanden | 7 von 31; leer trotz Umsetzung nur LGBl. Nr. 58/2026, kundgemacht am Tag vor der Zählung |
| Wien | Gesetzblatt | Link zur Vorlage | vorhanden | alle 63 mit Link in `Materialien` |
| Wien | Gesetzblatt | EU‑Richtlinie | vorhanden | 19 von 63; kein Gesetz gefunden, das eine Richtlinie umsetzt und das Feld leer lässt |
| Wien | Entwurf mit Frist | Ende der Frist | vorhanden | beim Entwurf, solange er im Netz steht (Abschnitt 3, Begutachtung, „Bleibt alles auffindbar?“) |
| Kärnten | Entwurf mit Frist | Ende der Frist | nicht einsehbar | steht dort, solange die Frist läuft (Abschnitt 3, Begutachtung); die Website ist für Programme gesperrt |
| Burgenland | Entwurf mit Frist | Ende der Frist | vorhanden | bleibt nach dem Ende stehen (Abschnitt 3, Begutachtung, „Bleibt alles auffindbar?“) |
| Oberösterreich | Entwurf mit Frist | Ende der Frist | vorhanden | bleibt nach dem Ende stehen (Abschnitt 3, Begutachtung, „Bleibt alles auffindbar?“) |
| Steiermark | Entwurf mit Frist | Ende der Frist | vorhanden | bleibt nach dem Ende stehen (Abschnitt 3, Begutachtung, „Bleibt alles auffindbar?“) |
| Tirol | Entwurf mit Frist | Wohin man schreibt | vorhanden | die Adresse steht auf der Liste des Landes (gespeicherte Seite vom 29.11.2026). In der Übersicht ist die Frage gesperrt, weil dort auch die Stellungnahmen dazugehören |
| Kärnten | Verfahren | Eingang der Vorlage | fehlt ganz oder teils | die Seite nennt den Tag der Regierungssitzung (`kaernten.ts`). In der Übersicht zählt das als beantwortet, denn dort ist nach irgendeinem Tag gefragt |
| Oberösterreich | Verfahren | Wer wie gestimmt hat | fehlt ganz oder teils | 17 von 81 Beschlüssen sagen nur „mehrstimmig“ (Abschnitt 3). In der Übersicht zählt das als beantwortet |
| Oberösterreich | Verfahren | Lizenz | vorhanden | jede der 24 gespeicherten Seiten des Registers verlinkt die Nutzungsbedingungen des Landes, die eine Weiterverwendung mit Quellenangabe erlauben (`landtagsregister.md`, Nachtrag vom 26.12.2026) |
| Steiermark | Verfahren | Lizenz | vorhanden | Eintrag des Landtags auf data.gv.at, CC BY 4.0, gelesen am 23.12.2026 |
| Tirol | Verfahren | Lizenz | vorhanden | Eintrag des Landtags auf data.gv.at, CC BY 4.0, gelesen am 23.12.2026 |
| Vorarlberg | Verfahren | Lizenz | vorhanden | Eintrag des Landtags auf data.gv.at, CC BY 4.0, gelesen am 23.12.2026 |
| Bund | Regierungsvorlage | Antworten auf die Stellungnahmen | fehlt ganz oder teils | 0 von 10: 826, 825, 824, 805, 804, 803, 801 und 800 d.B. sagen nichts dazu (804 nur, dass es eine Begutachtung gab; die „Bedenken“ in 805 sind die der Europäischen Kommission), ebenso 740 und 738 d.B. In der ganzen Gesetzgebungsperiode, gelesen bis 28.11.2026 (`shared/data/bedingungen.json`): 12 von 119 bei einzelnen Bestimmungen, keine im Ganzen, zuletzt 731 d.B. |
| Burgenland | Regierungsvorlage | Antworten auf die Stellungnahmen | fehlt ganz oder teils | 0 von 10: 2100-0670, 0661, 0660, 0593, 0592, 0526, 0485, 0484, 0459 und 0457; auch 2100-0496 und 0421 sagen nichts dazu |
| Kärnten | Regierungsvorlage | Antworten auf die Stellungnahmen | fehlt ganz oder teils | 3 von 10: 88406/2026, 37427/2025 („aufgrund entsprechender Anregungen im Rahmen des Begutachtungsverfahrens“, bei mehreren Bestimmungen) und 78379/2024 (auch, was nicht übernommen wurde, mit Grund). Nichts dazu sagen 68550/2026, 57687/2026, 113253/2025, 104907/2025, 52586/2024, 11829/2023 und 1408/2021 |
| Niederösterreich | Regierungsvorlage | Antworten auf die Stellungnahmen | fehlt ganz oder teils | 8 von 10 „Synopsen“: Ltg.-1187, 1176, 1148, 1056, 930, 858, 841 und 840; in Ltg.-1020 und 992 stehen die Stellungnahmen ohne Antwort. Bei Ltg.-1148 steht nur „keine Bedenken“ und „zur Kenntnis genommen“. Wo einer Anregung gefolgt wurde, steht oft kein Grund dabei. Ältere: Ltg.-839 antwortet, Ltg.-102 und 387 nicht |
| Oberösterreich | Regierungsvorlage | Antworten auf die Stellungnahmen | fehlt ganz oder teils | 1 von 10: Beilage 1393/2026 geht auf zwei Anregungen aus der Begutachtung ein; 1484, 1454, 1448, 1443, 1434, 1391, 1390, 1361 und 1338/2026 auf keine. Alle 25 seit 2025 gelesen: Es bleibt die einzige. 1031/2025 gibt eine Auskunft aus einer Stellungnahme wieder, 1328/2026 folgt Anregungen des Instituts für Bautechnik und sagt nicht, woher sie kamen |
| Salzburg | Stellungnahmen | Lizenz | fehlt ganz oder teils | keine Angabe auf den Seiten des Landes und in seinen Einträgen auf data.gv.at (Abschnitt 3). Das Landesgesetz, das die Weiterverwendung grundsätzlich erlaubt, nimmt Rechte Dritter aus, also auch Stellungnahmen (§ 9 DDSG-Gesetz, Abschnitt 6) |
| Salzburg | Regierungsvorlage | Antworten auf die Stellungnahmen | fehlt ganz oder teils | 9 von 10, 5. Session der 17. GP: Nr. 164, 162, 161, 88, 87, 86, 85, 82 und 81; Nr. 163 meldet keine Einwände. Nicht auf alle gehen Nr. 162 (die kritischen Anregungen zusammengefasst, „teilweise aufgegriffen“) und 161 („auszugsweise“) ein. In der 3. und 4. Session antworteten 26 von 45; sechs der 45 meldeten keine Einwände, mindestens fünf ließen Anregungen ohne Antwort oder ohne Grund |
| Steiermark | Regierungsvorlage | Antworten auf die Stellungnahmen | fehlt ganz oder teils | 0 von 10: EZ 1917, 1899, 1715, 1406, 1377, 1376, 1295, 1256, 1167 und 1104 der XIX. GP. Die davor, EZ 1036/1, geht auf Einwände der Landwirtschaftskammer ein (Standorte Stainach und Leoben), ebenso EZ 3285/1 der XVIII. GP |
| Tirol | Regierungsvorlage | Antworten auf die Stellungnahmen | nicht einsehbar | Landtagsevidenz |
| Vorarlberg | Regierungsvorlage | Antworten auf die Stellungnahmen | fehlt ganz oder teils | 1 von 10: 107/2026 beschreibt das Ergebnis; 75, 54, 51/2026 und 164, 157, 156, 112, 107, 93/2025 sagen nichts dazu |
| Wien | Regierungsvorlage | Antworten auf die Stellungnahmen | fehlt ganz oder teils | keine der 8 gelesenen Vorlagen (Beilagen 25, 30 und 39/2025, 8, 9, 10, 15 und 22/2026). Nur von 22/2026 ist bekannt, dass es Stellungnahmen gab: Sie gehen mit dem Entwurf vom Netz, und zehn lassen sich so nicht zählen |
| Bund | Stellungnahmen | Eintrag auf data.gv.at | fehlt ganz oder teils | nur „Beteiligung-XXVIII.GP“ der Parlamentsdirektion, die Anzahl der Stellungnahmen und Unterstützungen; gelesen am 23.12.2026 |
| Burgenland | Stellungnahmen | Eintrag auf data.gv.at | fehlt ganz oder teils | zehn Entwürfe vom November und Dezember 2025, zwei davon Gesetze, beide mit Stellungnahmen; gelesen am 23.12.2026 |
| Kärnten | Stellungnahmen | Eintrag auf data.gv.at | vorhanden | 38 Gesetze seit 17.09.2025, 33 nennen die Begutachtung, 31 davon die Stellungnahmen; gelesen am 23.12.2026, die Dateien dahinter nicht geöffnet: Sie liegen auf `ifg.ktn.gv.at`, dessen `robots.txt` an dem Tag mit 503 antwortete, und das gilt als gesperrt (RFC 9309). Entwurf und Vorlage bleiben darum gesperrt, obwohl der Eintrag zu lesen ist |
| Niederösterreich | Stellungnahmen | Eintrag auf data.gv.at | fehlt ganz oder teils | keine eigenen Entwürfe, nur Stellungnahmen des Monitoringausschusses; gelesen am 23.12.2026 |
| Oberösterreich | Stellungnahmen | Eintrag auf data.gv.at | fehlt ganz oder teils | kein Eintrag zu Entwürfen; gelesen am 23.12.2026 |
| Salzburg | Stellungnahmen | Eintrag auf data.gv.at | fehlt ganz oder teils | der Eintrag „Stellungnahmen“ führt zu einer Liste mit einem Eintrag, der nicht zu einem Entwurf gehört; gelesen am 23.12.2026 |
| Steiermark | Stellungnahmen | Eintrag auf data.gv.at | vorhanden | „Öffentliche Dokumente – Landtag Steiermark“, die Schnittstelle, aus der der Monitor die Stellungnahmen liest (`steiermark.ts`); gelesen am 23.12.2026 |
| Tirol | Stellungnahmen | Eintrag auf data.gv.at | vorhanden | „Parlamentarische Materialien des Tiroler Landtags“ verweist auf die Landtagsevidenz; dort stehen die Stellungnahmen (Abschnitt 3); gelesen am 23.12.2026 |
| Vorarlberg | Stellungnahmen | Eintrag auf data.gv.at | vorhanden | „Laufende und kürzlich abgeschlossene Gesetzesvorhaben“ nennt die Stellungnahmen zu den Entwürfen; gelesen am 23.12.2026 |
| Wien | Stellungnahmen | Eintrag auf data.gv.at | fehlt ganz oder teils | keine eigenen Entwürfe unter 2.668 Einträgen, nur Stellungnahmen der Stadt zu Entwürfen des Bundes; gelesen am 23.12.2026 |
| Bund | Verfahren | Eintrag auf data.gv.at | vorhanden | 20 Einträge des Parlaments, darunter Regierungsvorlagen, Anträge, Ausschussberichte, Beschlüsse und Stenographische Protokolle; gelesen am 23.12.2026 |
| Burgenland | Verfahren | Eintrag auf data.gv.at | fehlt ganz oder teils | kein Eintrag des Landtags; gelesen am 23.12.2026 |
| Kärnten | Verfahren | Eintrag auf data.gv.at | fehlt ganz oder teils | kein Eintrag des Landtags; gelesen am 23.12.2026 |
| Niederösterreich | Verfahren | Eintrag auf data.gv.at | fehlt ganz oder teils | kein Eintrag des Landtags; gelesen am 23.12.2026 |
| Oberösterreich | Verfahren | Eintrag auf data.gv.at | fehlt ganz oder teils | nur die Wortprotokolle der 25. bis 27. Gesetzgebungsperiode; gelesen am 23.12.2026 |
| Salzburg | Verfahren | Eintrag auf data.gv.at | fehlt ganz oder teils | kein Eintrag des Landtags; gelesen am 23.12.2026 |
| Steiermark | Verfahren | Eintrag auf data.gv.at | vorhanden | „Öffentliche Dokumente“ und „Sitzungen“ des Landtags; gelesen am 23.12.2026 |
| Tirol | Verfahren | Eintrag auf data.gv.at | vorhanden | „Parlamentarische Materialien des Tiroler Landtags“; gelesen am 23.12.2026 |
| Vorarlberg | Verfahren | Eintrag auf data.gv.at | vorhanden | „Homepage – Öffentliche Informationen und Dokumente“ des Landtags samt Landtagsinformationssystem; gelesen am 23.12.2026 |
| Wien | Verfahren | Eintrag auf data.gv.at | fehlt ganz oder teils | kein Eintrag des Landtags; gelesen am 23.12.2026 |
| alle zehn | Antrag von Abgeordneten | RIS‑Format | fehlt ganz oder teils | das RIS hat keine Anwendung für Anträge; Regierungsvorlagen des Bundes stehen in `RegV` (`docs/api-exploration.md`, Abschnitt 2a) |
| Bund | Antrag von Abgeordneten | Text | vorhanden | auf der Seite jedes Gegenstands beim Parlament (`antraegeService.ts`) |
| Bund | Antrag von Abgeordneten | Als Gesetzesantrag erkennbar | vorhanden | das Parlament unterscheidet `A` und `A(E)` (`docs/api-exploration.md`) |
| Bund | Antrag von Abgeordneten | Aus welchen Klubs er kommt | vorhanden | bei allen 195 der XXVIII. GP |
| Bund | Antrag von Abgeordneten | Was daraus wurde | vorhanden | XXVIII. GP: 103 der 195 sind offen, 73 beschlossen, 15 abgelehnt, 3 miterledigt, einer zurückgezogen |
| Burgenland | Antrag von Abgeordneten | Text | vorhanden | PDF bei allen 13 gespeicherten Gesetzesanträgen der XXIII. GP |
| Burgenland | Antrag von Abgeordneten | Als Gesetzesantrag erkennbar | vorhanden | 288 Anträge der XXIII. GP: 13 „betreffend die Erlassung eines Gesetzes“, 274 „auf Fassung einer Entschließung“, bei einem steht keines von beidem |
| Burgenland | Antrag von Abgeordneten | Aus welchen Klubs er kommt | vorhanden | bei allen 16 |
| Burgenland | Antrag von Abgeordneten | Was daraus wurde | vorhanden | 13 angenommen, einer abgelehnt, zwei im Ausschuss vertagt, jeder Schritt mit Tag |
| Kärnten | Antrag von Abgeordneten | Text | nicht einsehbar | im PDF „Eingelangte Verhandlungsgegenstände“ der 40. Sitzung nur die Titel (`landtagsregister.md`, gelesen im November 2026). Seit 05.12.2026 ist bekannt, dass die `robots.txt` Programme von der ganzen Website ausschließt; danach wurden die Listen der Sitzungen und die Protokolle nicht mehr gelesen |
| Kärnten | Antrag von Abgeordneten | Als Gesetzesantrag erkennbar | nicht einsehbar | dasselbe PDF |
| Kärnten | Antrag von Abgeordneten | Aus welchen Klubs er kommt | nicht einsehbar | im selben PDF bei allen neun Anträgen genannt |
| Kärnten | Antrag von Abgeordneten | Was daraus wurde | nicht einsehbar | im selben PDF nur die Zuweisung; die Protokolle sind gesperrt |
| Niederösterreich | Antrag von Abgeordneten | Text | vorhanden | Antrag und Gesetzesentwurf als PDF bei allen 9 gespeicherten |
| Niederösterreich | Antrag von Abgeordneten | Als Gesetzesantrag erkennbar | vorhanden | die Trefferliste trägt „Gesetzesentwurf“, bei 70 von 258 der XX. GP |
| Niederösterreich | Antrag von Abgeordneten | Aus welchen Klubs er kommt | fehlt ganz oder teils | „Eingebracht von“ nennt nur Abgeordnete, auf der Liste und auf allen 9 gespeicherten Seiten |
| Niederösterreich | Antrag von Abgeordneten | Was daraus wurde | vorhanden | bei 7 von 33 steht zuletzt nur „Behandlung und Beschluss“. In allen vier gelesenen Anträgen des Ausschusses dazu (Ltg.-1108, 820, 382 und 31) heißt es: „Der Antrag wird abgelehnt“; die Abstimmung darüber steht auf der Seite der Sitzung |
| Oberösterreich | Antrag von Abgeordneten | Text | vorhanden | PDF bei allen 6 gespeicherten |
| Oberösterreich | Antrag von Abgeordneten | Als Gesetzesantrag erkennbar | fehlt ganz oder teils | die Liste nennt nur Nummer, Art und Titel; von 641 Anträgen der XXIX. GP sagen es 46 im Titel, die „Oö. Jagdgesetz-Novelle“ (405/2022) nicht |
| Oberösterreich | Antrag von Abgeordneten | Aus welchen Klubs er kommt | fehlt ganz oder teils | auf der Seite des Antrags steht es nicht; der Eintrag zum Gesetz nennt Abgeordnete (`antraege/oberoesterreich.ts`) |
| Oberösterreich | Antrag von Abgeordneten | Was daraus wurde | vorhanden | auch die Ablehnung im Ausschuss, mit der Abstimmung nach Fraktionen (1502, 1437 und 1387/2026) |
| Salzburg | Antrag von Abgeordneten | Text | vorhanden | PDF bei allen 42 Gesetzesanträgen der 17. GP |
| Salzburg | Antrag von Abgeordneten | Als Gesetzesantrag erkennbar | fehlt ganz oder teils | 41 der 42 sagen es im Titel, „eine Änderung des Raumordnungsgesetzes 2009“ (Nr. 109, LGBl. Nr. 105/2025) nicht; in der 16. GP fehlte es bei 10 von 55 |
| Salzburg | Antrag von Abgeordneten | Aus welchen Klubs er kommt | fehlt ganz oder teils | 23 der 42 stehen unter „Mehrere Abgeordnete“, ohne Klub |
| Salzburg | Antrag von Abgeordneten | Was daraus wurde | vorhanden | der Ausschussbericht steht beim Antrag, bei 41 von 42, der übrige ist offen; er nennt auch die Abstimmung im Landtag (`laender.md`) |
| Steiermark | Antrag von Abgeordneten | Text | vorhanden | Word-Datei oder im Antrag selbst, bei allen 5 gespeicherten Gesetzesanträgen |
| Steiermark | Antrag von Abgeordneten | Als Gesetzesantrag erkennbar | fehlt ganz oder teils | das Feld `indLaw` steht bei zwei der fünf auf Nein (EZ 303/1 und 1784/1 der XIX. GP) |
| Steiermark | Antrag von Abgeordneten | Aus welchen Klubs er kommt | vorhanden | bei allen 492 Anträgen der XIX. GP der erste Klub, die übrigen in Klammer nach den Namen |
| Steiermark | Antrag von Abgeordneten | Was daraus wurde | vorhanden | beim Antrag nur „Abgeschlossen“; der Beschluss steht unter derselben EZ, gelesen an 1784/9 (beschlossen) und 303/6 (nicht beschlossen) |
| Tirol | Antrag von Abgeordneten | Text | nicht einsehbar | Landtagsevidenz; ob Anträge darin stehen, ist nicht gelesen (`landtagsregister.md`) |
| Tirol | Antrag von Abgeordneten | Als Gesetzesantrag erkennbar | nicht einsehbar | Landtagsevidenz; ob Anträge darin stehen, ist nicht gelesen (`landtagsregister.md`) |
| Tirol | Antrag von Abgeordneten | Aus welchen Klubs er kommt | nicht einsehbar | Landtagsevidenz; ob Anträge darin stehen, ist nicht gelesen (`landtagsregister.md`) |
| Tirol | Antrag von Abgeordneten | Was daraus wurde | nicht einsehbar | Landtagsevidenz; ob Anträge darin stehen, ist nicht gelesen (`landtagsregister.md`) |
| Vorarlberg | Antrag von Abgeordneten | Text | vorhanden | PDF bei allen 17 gespeicherten |
| Vorarlberg | Antrag von Abgeordneten | Als Gesetzesantrag erkennbar | vorhanden | alle neun Gesetze, die das RIS seit November 2024 auf einen Antrag zurückführt, gehören zu einem Antrag, dessen Titel mit „Gesetz“ beginnt |
| Vorarlberg | Antrag von Abgeordneten | Aus welchen Klubs er kommt | fehlt ganz oder teils | bei 5 der 13 Gesetzesanträge der 32. Landtagsperiode; auf den übrigen Seiten fehlt die Zeile „Fraktion(en)“ |
| Vorarlberg | Antrag von Abgeordneten | Was daraus wurde | vorhanden | bei allen 13, zum Beispiel „Abgelehnt“ (vier) oder „Angenommen“, mit Tag |
| Wien | Antrag von Abgeordneten | Text | vorhanden | PDF bei allen 23 Initiativanträgen der 22. Wahlperiode |
| Wien | Antrag von Abgeordneten | Als Gesetzesantrag erkennbar | vorhanden | alle 89 „Initiativanträge“ der 21. und 22. Wahlperiode sind Gesetzesanträge |
| Wien | Antrag von Abgeordneten | Aus welchen Klubs er kommt | vorhanden | bei allen 32 seit Oktober 2024 |
| Wien | Antrag von Abgeordneten | Was daraus wurde | fehlt ganz oder teils | zu 5 der 66 der 21. Wahlperiode gibt es keinen Gesetzesentwurf; die Einträge von dreien (gelesen am 24.12.2026) enden mit „Zugewiesen zu“ |
| alle neun Länder | Ältere Entwürfe und Vorlagen | Im RIS | fehlt ganz oder teils | die Anwendungen `Begut` und `RegV` enthalten nur Dokumente des Bundes. Wie weit jede Website und jedes Register zurückreicht, steht in Abschnitt 3 („Bleibt alles auffindbar?“). Steiermark: Die „Plattform Landesrecht“ des Landes nennt ein Archiv der Gesetzesentwürfe von November 2000 bis 16.12.2019 (`datenlage-pruefung.md`), die Schnittstelle des Landtags reicht mindestens bis Juni 2015. Vorarlberg: Im Informationssystem des Landtags stehen „sämtliche Parlamentarischen Materialen seit 1861“ (Eintrag „Vorarlberger Landtag: Homepage“ auf data.gv.at, gelesen am 25.12.2026); nachgesehen ist das nicht |
| Bund | Ältere Entwürfe und Vorlagen | Im RIS | fehlt ganz oder teils | Abschnitt 6, „seit 2004“. Das Parlament listet 4.204 Ministerialentwürfe zurück bis 05.01.1979 (`docs/api-exploration.md`, Stand August 2026). Ob zu jedem der alten auch der Text online ist, ist nicht gezählt. Dass das RIS sie aufnimmt, schließen wir daraus, dass die Anwendungen da sind und einzelne ältere Einträge haben |
| alle zehn | Ältere Anträge und Verfahren | ELI‑DL | fehlt ganz oder teils | wie bei den neuen: Kein Register und keine Schnittstelle gibt ELI‑DL aus |
| Bund | Ältere Entwürfe und Vorlagen | Alle auf einmal abrufbar | vorhanden | die Listen 81 (Ministerialentwürfe, zurück bis 1979) und 101 (Regierungsvorlagen) des Parlaments, als JSON und CSV (`docs/api-exploration.md`). Gemeint ist die Liste, nicht jeder Text |
| Bund | Ältere Anträge und Verfahren | Alle auf einmal abrufbar | vorhanden | Liste 101, gemessen über neun Gesetzgebungsperioden (`docs/api-exploration.md`) |
| Burgenland | Ältere Entwürfe und Vorlagen | Alle auf einmal abrufbar | fehlt ganz oder teils | Entwürfe zehn je Seite, je Jahr (`burgenland.ts`), Vorlagen in Ansichten je Periode (`landtagsregister.md`) |
| Burgenland | Ältere Anträge und Verfahren | Alle auf einmal abrufbar | fehlt ganz oder teils | dieselben Ansichten; kein Eintrag des Landtags auf data.gv.at |
| Kärnten | Ältere Entwürfe und Vorlagen | Alle auf einmal abrufbar | nicht einsehbar | die Website des Landes schließt Programme aus. Auf data.gv.at stehen nur 38 Gesetze seit 17.09.2025 |
| Kärnten | Ältere Anträge und Verfahren | Alle auf einmal abrufbar | nicht einsehbar | kein Register des Landtags, PDF je Sitzung auf derselben Website (`landtagsregister.md`) |
| Niederösterreich | Ältere Entwürfe und Vorlagen | Alle auf einmal abrufbar | fehlt ganz oder teils | das Register des Landtags zeigt 25 Gegenstände je Seite (`landtagsregister.md`); seine Sitemap nennt nur Adressen |
| Niederösterreich | Ältere Anträge und Verfahren | Alle auf einmal abrufbar | fehlt ganz oder teils | dasselbe Register; kein Eintrag des Landtags auf data.gv.at |
| Oberösterreich | Ältere Entwürfe und Vorlagen | Alle auf einmal abrufbar | fehlt ganz oder teils | Entwürfe als Liste auf der Website seit 2020, eine Seite je Entwurf (`oberoesterreich.ts`); Vorlagen über das Suchformular des Landtags |
| Oberösterreich | Ältere Anträge und Verfahren | Alle auf einmal abrufbar | fehlt ganz oder teils | dasselbe Suchformular, 10 bis 50 Zeilen je Seite (`landtagsregister.md`); auf data.gv.at nur Wortprotokolle |
| Salzburg | Ältere Entwürfe und Vorlagen | Alle auf einmal abrufbar | fehlt ganz oder teils | Entwürfe: eine Tabelle je Art seit Juli 2004, 836 Gesetze am 22.10.2026 (`salzburg.ts`). Das ist eine Webseite und keine Datei, und die Vorlagen fehlen darin |
| Salzburg | Ältere Anträge und Verfahren | Alle auf einmal abrufbar | fehlt ganz oder teils | Suchformular des Landtags je Periode (`landtagsregister.md`); kein Eintrag des Landtags auf data.gv.at |
| Steiermark | Ältere Entwürfe und Vorlagen | Alle auf einmal abrufbar | fehlt ganz oder teils | die Schnittstelle des Landtags gibt eine Periode auf einmal aus, gelesen für die XVII. bis XIX. GP (`steiermark.ts`). Das Archiv des Landes ab November 2000 steht auf seiner Website |
| Steiermark | Ältere Anträge und Verfahren | Alle auf einmal abrufbar | vorhanden | dieselbe Schnittstelle, auf data.gv.at als „Öffentliche Dokumente – Landtag Steiermark“ (JSON, gelesen am 25.12.2026). Ob es im Netz ältere Einträge als aus der XVII. GP gibt, ist nicht geprüft |
| Tirol | Ältere Entwürfe und Vorlagen | Alle auf einmal abrufbar | nicht einsehbar | Landtagsevidenz; der Eintrag auf data.gv.at führt auf ihre Startseite (HTML, gelesen am 25.12.2026) |
| Tirol | Ältere Anträge und Verfahren | Alle auf einmal abrufbar | nicht einsehbar | Landtagsevidenz |
| Vorarlberg | Ältere Entwürfe und Vorlagen | Alle auf einmal abrufbar | fehlt ganz oder teils | der Eintrag „Laufende und kürzlich abgeschlossene Gesetzesvorhaben“ auf data.gv.at führt zu einer Webseite (HTML, gelesen am 25.12.2026) |
| Vorarlberg | Ältere Anträge und Verfahren | Alle auf einmal abrufbar | fehlt ganz oder teils | der Eintrag des Landtags auf data.gv.at führt zu seiner Website (HTML, gelesen am 25.12.2026); das Informationssystem hat ein Suchformular (`landtagsregister.md`) |
| Wien | Ältere Entwürfe und Vorlagen | Alle auf einmal abrufbar | fehlt ganz oder teils | Infodat mit Ergebnislisten je Suche (`landtagsregister.md`) |
| Wien | Ältere Anträge und Verfahren | Alle auf einmal abrufbar | fehlt ganz oder teils | Infodat; kein Eintrag des Landtags auf data.gv.at |
| Bundeskanzleramt | RIS für weitere Dokumente öffnen | Für Entwürfe der Länder | fehlt ganz oder teils | Anwendung `Begut`: nur der Bund |
| Bundeskanzleramt | RIS für weitere Dokumente öffnen | Für Vorlagen der Länder | fehlt ganz oder teils | Anwendung `RegV`: nur der Bund |
| Bundeskanzleramt | RIS für weitere Dokumente öffnen | Für Anträge von Abgeordneten | fehlt ganz oder teils | keine Anwendung dafür |
| Bundeskanzleramt | RIS für weitere Dokumente öffnen | Für beschlossene Texte | fehlt ganz oder teils | keine Anwendung dafür; im RIS steht erst das Gesetzblatt |
| Bundeskanzleramt | Felder im RIS anlegen | Wohin man schreibt | fehlt ganz oder teils | Felder der Anwendung `Begut`, gelesen am 24.12.2026 an zehn Einträgen (`docs/api-exploration.md`, Abschnitt 2) |
| Bundeskanzleramt | Felder im RIS anlegen | EU‑Richtlinie beim Entwurf | fehlt ganz oder teils | dieselben zehn Einträge und zehn Vorlagen: kein `CelexNummer`; bei `LgblAuth` und `BgblAuth` gibt es das Feld |
| Bundeskanzleramt | Felder im RIS anlegen | Station davor | fehlt ganz oder teils | die Zählung oben: drei Arten, auf die Vorlage zu verweisen, und beim Bund nur die Nummer (`vision-datenstruktur.md`, Abschnitt 1); für den Entwurf kein Feld in `RegV` |
| Bundeskanzleramt | Felder im RIS anlegen | Verfahrensnummer | fehlt ganz oder teils | kein Feld; der Monitor ordnet über Titel, Ministerium und Datum zu (`server/utils/ris/risJoin.ts`) |
| Bundeskanzleramt | Felder im RIS anlegen | Antworten auf die Stellungnahmen | fehlt ganz oder teils | Felder der Anwendung `RegV`: keines |
| Bundeskanzleramt | Feste Adressen vergeben | Für Entwürfe, Vorlagen, Anträge und beschlossene Texte | fehlt ganz oder teils | dieselben Einträge von `Begut` und `RegV`: keine Adresse nach ELI, anders als bei `LgblAuth` und `BgblAuth` |
| Bundeskanzleramt | Daten des RIS | Eintrag auf data.gv.at | vorhanden | „RIS Daten Version 2.6“: „Alle Anwendungen des Rechtsinformationssystems“, CC BY 4.0, gelesen am 23.12.2026 |
| Bundeskanzleramt | Daten des RIS | Auch als Akoma Ntoso | fehlt ganz oder teils | die Schnittstelle gibt HTML, PDF, RTF und das eigene XML aus (`docs/api-exploration.md`) |
| Bundeskanzleramt | Meldungen an die EU | Mit fester Adresse des Gesetzes | fehlt ganz oder teils | Abschnitt 6, die 140 Meldungen: 87 mit Link ins RIS, keine mit der festen Adresse |
| Bund und Länder gemeinsam | Eine gemeinsame Regel | Welche Angaben Pflicht sind | fehlt ganz oder teils | keine Festlegung für die Stationen vor dem Gesetzblatt gefunden |
| Bund und Länder gemeinsam | Eine gemeinsame Regel | Wie Adresse und Verfahrensnummer lauten | fehlt ganz oder teils | ELI gibt es im RIS nur für Gesetzblätter und geltendes Recht |
| Bund und Länder gemeinsam | Eine gemeinsame Regel | Wer die Regel betreut | fehlt ganz oder teils | für die Stationen vor dem Gesetzblatt in keiner der Quellen gefunden, die für diese Seite gelesen wurden (Abschnitt 2 und `mitreden-formate-europa.md`). Für fertige Gesetze: Das ELI-Register der EU nennt für Österreich das Bundeskanzleramt, laut Suchtreffer vom 24.12.2026. Die Seite selbst ist nicht geöffnet, weil EUR-Lex Programme prüft |

Worauf sich „Es braucht“ und „So sieht es dann aus“ stützen. Gelesen heißt: im
RIS am 23.12.2026. Es ist unsere Lesart, keine Rechtsauskunft.

| Aussage | Beleg |
|---|---|
| Für Entwürfe der Länder im RIS braucht es kein neues Gesetz | § 13 Bundesgesetzblattgesetz lässt im RIS Daten zu, „die nur der Information über das Recht der Republik Österreich (Bund, Länder und Gemeinden) dienen“, gelesen. Dass damit auch Entwürfe gemeint sind, ist unser Schluss: Der Bund stellt seine seit 2004 hinein; dass er sich dabei auf § 13 stützt, sagt keine Quelle. Näher liegt das geltende Landesrecht aller neun Länder, das dort nur informiert. Für das Gesetzblatt brauchte es 2012 eine Bestimmung der Verfassung (Art. 101a B-VG, BGBl. I Nr. 51/2012, heute Art. 15 Abs. 7), weil die Kundmachung verbindlich ist. |
| Die Weiterverwendung ist in Salzburg grundsätzlich erlaubt | §§ 11 und 15 DDSG-Gesetz, gelesen. Rechte Dritter, also Stellungnahmen, sind ausgenommen (§ 9). |
| Der Text kann im Format des Landesgesetzblatts kommen | LGBl. Nr. 53/2025 und ein Entwurf des Bundes als XML des RIS verglichen |
| Das Land trägt sein Gesetz ein, das Bundeskanzleramt meldet es der Kommission | Rundschreiben des Bundeskanzleramts vom 20.08.2026, GZ 2026-0.118.013, IV.3: Die zuständigen Stellen melden ihre Maßnahmen in der Datenbank „EU-Recht Umsetzungsreporting (EUREP)“ zur Notifikation an und können dort auch geplante eintragen; Rundschreiben vom 07.03.2013, GZ 671.982/0005-V/7/2012, III.E: Notifiziert wird vom Bundeskanzleramt. Gelesen am 24.12.2026. Weil 87 Meldungen schon ins RIS verlinken, ändert die feste Adresse nur, was eingetragen wird. Ob EUREP öffentlich ist, sagt keines der beiden; eine öffentliche Fassung haben wir nicht gefunden |
| Eine Begutachtung ist in Salzburg nirgends geregelt, das Amt kann sie selbst ordnen | Volltextsuche im Salzburger Landesrecht; ein interner Erlass wäre dort nicht zu finden |
| Der Landtag veröffentlicht, was er behandelt | § 30 Abs. 5 Landtags-Geschäftsordnungsgesetz, gelesen |
| Jede Partei im Landtag bekommt den Entwurf mit der Aussendung | § 55 Abs. 7 Landtags-Geschäftsordnungsgesetz, gelesen |
| Die Informationsfreiheit verpflichtet Landtage nicht | §§ 4 und 5 Informationsfreiheitsgesetz, Art. 22a und Art. 30 Abs. 7 B-VG (BGBl. I Nr. 5/2024), gelesen am 23.12.2026 |
| Die Verwaltung veröffentlicht mit Lizenz und über data.gv.at, das Parlament auf seiner Website | dieselben Stellen für die Verwaltung. § 5, die Pflicht zu data.gv.at und Lizenz, gilt laut RIS seit 01.12.2025 (NOR40260557, gelesen am 24.12.2026); für Nationalrat und Bundesrat § 14 Abs. 8 Geschäftsordnungsgesetz des Nationalrats, gelesen am 24.12.2026: Dort stehen weder Lizenz noch data.gv.at |
| Den beschlossenen Text zu veröffentlichen braucht zwei | Bei LGBl. Nr. 53/2025 beschloss der Landtag die Vorlage mit einer Änderung; den ganzen Text stellt erst das Amt zusammen, das ihn kundmacht. Darum „vereinbaren zwei miteinander“ und nicht „eine Institution allein“. |
| Bund und Länder schicken einander ihre Entwürfe seit 1999 | Vereinbarung über einen Konsultationsmechanismus, BGBl. I Nr. 35/1999, Art. 1, gelesen. Dass ein Land seine Entwürfe auch den anderen acht schickt, steht dort nicht. |
| Auf data.gv.at ist die Lizenz Pflichtangabe | § 5 Informationsfreiheitsgesetz und DCAT-AP AT 2.1, gelesen |
| ELI-DL überlässt den Staaten die Arten von Fristen und Stellungnahmen | Vokabular ELI-DL, Version 3, gelesen: keine eigene Klasse für eine Begutachtung |
| Verantwortlich für ELI-DL ist die ELI Task Force; ob eine weitere Fassung kommt, ist offen | Seite der Lösung auf Interoperable Europe, gelesen am 24.12.2026: „Owner: ELI Taskforce“, Kontakt das Amt für Veröffentlichungen der EU, „Under development“, zuletzt geändert am 17.09.2024, als archiviert gekennzeichnet. Fassung 3 ist vom 10.11.2023. Bis zum 24.12.2026 stand hier, die Betreuung sei offen: Gelesen war nur die Unterseite der Fassung, die niemanden nennt |
| Entwürfe des Bundes stehen im RIS ohne feste Adresse und ohne gemeinsame Nummer mit dem Parlament | Einträge der Anwendungen `Begut` und `RegV` des RIS (`docs/api-exploration.md`); der Monitor ordnet beide über Titel, Ministerium und Datum zu (`server/utils/ris/risJoin.ts`) |
| Stufen der Antwort, Nummer des Verfahrens, kein gemeinsames Format | `mitreden-formate-europa.md`, Abschnitte 5.1, 5.4 und 2 |

Die Antworten unter „Fragen und Einwände“, soweit sie sich nicht auf die
Tabelle oben stützen, geprüft am 24.12.2026:

| Aussage | Beleg |
|---|---|
| Das meiste sind Einträge oder neue Felder in Programmen, die es schon gibt | unsere Einordnung der offenen Kästchen, von außen: kein Programm brauchen der Eintrag auf data.gv.at, die EU‑Richtlinie im Gesetzblatt und die Meldungen an die EU; Felder in einem bestehenden der Eingang, die Abstimmung und das Mitreden; eine Dokumentart mehr der beschlossene Text; eine Erweiterung des RIS die Entwürfe und Vorlagen der Länder; wirklich Neues die Stellungnahmen und die Antworten. Was der Hersteller eines Registers verlangt, wissen wir nicht |
| Das RIS wurde schon einmal für die Länder erweitert, 2014 für ihre Gesetzblätter | Handbuch der Anwendung `LgblAuth`, April 2024: Kärnten, Steiermark, Tirol und Wien seit 01.01.2014, die übrigen fünf seit 01.01.2015 |
| Ausbau von data.gv.at für die Informationsfreiheit: geschätzt 800.000 Euro einmalig, 500.000 Euro im Jahr | Vorblatt und wirkungsorientierte Folgenabschätzung zu 2238 d.B. XXVII. GP, 2023. Das Register trägt der Bund, das Einspeisen jede Stelle selbst |
| Erwartet wurde 2025 weit weniger | Anfragebeantwortung 1841/AB XXVIII. GP des Bundeskanzlers, 08.07.2025: beides „weit unter den in der WFA vorgesehenen Mitteln“; endgültige Kosten gab es noch keine |
| Programmieren geht mit KI schneller | METR, 24.02.2026: 57 Entwickler, über 800 Aufgaben, 18 und 4 Prozent schneller, beides mit großer Unsicherheit; britische Regierung, 12.09.2025: 56 Minuten am Tag, selbst geschätzt. Dass ein ganzes Vorhaben dadurch im selben Maß billiger wird, zeigt keine Studie, die wir gefunden haben: Ein Teil der Zeit geht in die Prüfung. Die Seite sagt es darum nur vom Programmieren |
| Ältere Entwürfe des Bundes stehen nicht im RIS | Abschnitt 6: Die ältesten Einträge gingen im Dezember 2003 in Begutachtung, dicht werden sie ab Anfang 2004. Ein einzelner nennt als Ende der Frist den 20.09.2002 (`docs/api-exploration.md`). Ob das einmal so beschlossen wurde, wissen wir nicht. Dass sie übernommen werden sollen, ist unser Vorschlag |
| Beim Gesetzblatt wurden ältere Bestände schon ins RIS übernommen | die Schnittstelle des RIS, gelesen am 25.12.2026: Anwendung `BgblPdf` mit 32.910 Einträgen, der älteste das StGBl. Nr. 1/1945, die jüngsten von 2003; dazu `BgblAlt` mit 28.547 Einträgen bis 1940. Bei den Ländern `Lgbl` mit 21.416 Einträgen, der älteste das LGBl. Nr. 1/1946 aus Vorarlberg, und `LgblNO` mit 1.939 aus Niederösterreich. Das RIS gab es damals noch nicht, also kamen sie nachträglich hinein. Ob alle Länder dabei sind und wie es gemacht wurde, ist nicht gelesen |
| Die Website des Parlaments zeigt dieselben Angaben, die Programme abrufen können | `/gegenstand/XXVIII/ME/81` am 24.12.2026 als Seite und mit `?json=True`: dieselben Felder, die Seite trägt sie im Quelltext |
| Wer die Einwilligung zurücknimmt, wird nur noch gezählt | Art. 7 Abs. 3 Datenschutz-Grundverordnung, gelesen: Widerrufen darf man jederzeit. Dass die Zahl bleibt, ist unser Ziel und kein Gesetz. Beim Parlament gilt die Einwilligung schon: § 23b Abs. 1 und 3 Geschäftsordnungsgesetz des Nationalrates, gelesen |
| Für jedes Land ein eigenes Leseprogramm | `server/utils/laender`, eine Datei je Land |
| Welchen Anregungen gefolgt wurde, soll die Regierungsvorlage kurz begründen | Entschließung 200/E, Punkt 2e, gelesen; an „die Mitglieder der Bundesregierung“ gerichtet, von nicht übernommenen Anregungen sagt sie nichts |

Die Beschlüsse unter „Der Weg dorthin hat schon begonnen“. Die zwei Zeilen zur
Schweiz stehen seit 24.12.2026 nicht mehr auf der Seite:

| Aussage | Beleg |
|---|---|
| Konsultationsmechanismus, 1999: für die Antwort sind mindestens vier Wochen vorgesehen, auch für Gemeindebund und Städtebund | BGBl. I Nr. 35/1999, Art. 1, am 24.12.2026 noch einmal gelesen: „Diese Frist darf, gerechnet ab Zustellung, nicht unterschreiten“: vier Wochen bei Gesetzesentwürfen, eine Woche bei Gesetzesvorschlägen der Bundesregierung oder einer Landesregierung (Abs. 4). Wie oft kürzer gefragt wird, ist nicht gezählt, darum „vorgesehen“ |
| E-Recht, 2001: durchgehend elektronischer Weg vom Entwurf bis zur Kundmachung | Seite des Bundeskanzleramts zum Projekt, gelesen am 24.12.2026: Beschluss der Bundesregierung vom 06.06.2001 |
| ELI, 2012: der Rat der EU regt feste Adressen an | Schlussfolgerungen des Rates, ABl. C 325 vom 26.10.2012; die Adressen im RIS gelten nur für kundgemachtes Recht, nicht für Entwürfe |
| Entschließung 200/E, 2017: alle Klubs dafür | `docs/decisions/framing.md`, Tabelle der Maßstäbe; verlangt ist eine kurze Begründung, welchen Anregungen die Vorlage folgt |
| Landesgesetzblätter im RIS, 2014: vier Länder ab 2014, fünf ab 2015 | Handbuch der Anwendung `LgblAuth`, April 2024, wie oben: Kärnten, Steiermark, Tirol und Wien seit 01.01.2014, die übrigen fünf seit 01.01.2015 |
| Offene Daten im Parlament, 2021: Ziel und fehlende gemeinsame Nummer | Parlamentsdirektion, „Offenes Parlament – Offene Daten“, 31.05.2021, gelesen am 24.12.2026: S. 15 das Ziel im Wortlaut, S. 9 „Derzeit gibt es keinen gemeinsamen Identifikator“ mit dem RIS, S. 10 „Bessere Kompatibilität mit RIS“ unter „Umsetzbar und geplant“ |
| Gemeinsame Angaben für data.gv.at, 2024 | DCAT-AP AT 2.1 vom 19.06.2024, gelesen am 24.12.2026: verbindlich für Einträge auf data.gv.at, erarbeitet von Arbeitsgruppen von Bund, Ländern, Städten und Gemeinden und der Cooperation OGD Österreich |
| Informationsfreiheit, 2024 | BGBl. I Nr. 5/2024, kundgemacht am 26.02.2024, in Kraft seit 01.09.2025 |
| Regierungsprogramm 2025: das RIS „als zentrale Plattform für Veröffentlichungen von Bund, Ländern und Gemeinden“ | Text des Programms, gelesen am 24.12.2026; Entwürfe nennt die Stelle nicht |
| Standards für die digitale Verwaltung legt die BLSG fest, betreut vom Bundeskanzleramt | „Gremium Bund, Länder, Städte und Gemeinden“, Digital Austria, gelesen am 25.12.2026. Ob sie sich schon mit den Angaben auf dem Weg eines Gesetzes befasst hat, sagt die Seite nicht |
| Eine Konferenz der Landtagspräsidentinnen und Landtagspräsidenten gibt es | „Aufgaben und Arbeitsweise des Bundesrates“, Parlamentsdirektion, November 2025, gelesen am 25.12.2026 |
| Jedes Land hat selbst beschlossen, sein Landesgesetzblatt im RIS kundzumachen | Art. 15 Abs. 7 B-VG (bis 31.01.2019 Art. 101a) lässt es zu und schreibt es nicht vor; die Regel steht je Land in seinem eigenen Gesetz |
| Die Schweiz vergibt feste Adressen schon für Entwürfe | Fedlex, Adressen der Form `eli/dl/proj/2025/47/cons_1` für die Unterlagen einer Vernehmlassung, gelesen am 24.12.2026 |
| Die Schweiz gibt neue Gesetze in Akoma Ntoso aus | Mitteilung der Bundeskanzlei zu Fedlex, gelesen am 24.12.2026: seit 11.08.2022 |

## 6. Die Zahlen im Text

| Zahl | Woher |
|---|---|
| 140 Meldungen zur Richtlinie (EU) 2023/2413; 98 nennen ein Landesgesetz, 15 ein Bundesgesetz, 18 eine Verordnung, 9 eine Förderrichtlinie oder Ähnliches | EUR-Lex, nationale Umsetzungsmaßnahmen Österreichs, abgefragt am 22.12.2026, von Hand nach Art geordnet. Auf der Seite stehen nur die 140. |
| 44 davon ohne Link, 87 mit Link ins RIS, keine mit der festen Adresse | dieselbe Abfrage; die übrigen neun verlinken anderswohin |
| 107 von 119 Regierungsvorlagen sagen nicht, was sie übernommen haben: 105 erwähnen die Begutachtung gar nicht, 2 nur dem Namen nach; 12 sagen es bei einzelnen Bestimmungen, keine im Ganzen | `/zahlen` (`shared/data/bedingungen.json`) |
| 5 Länder mit eigenen Gesetzesentwürfen zur Richtlinie (EU) 2024/1499 über Gleichbehandlungsstellen: Burgenland, Kärnten, Oberösterreich, Salzburg, Steiermark | der Monitor, `/api/eu-recht/akte/32024L1499`, 23.12.2026: sechs Entwürfe der XXVIII. GP, zwei davon aus der Steiermark. Eine Untergrenze: Niederösterreich und Wien nehmen Entwürfe vom Netz, Tirols ältere sind für Programme gesperrt. |
| 10 von 24 überfälligen EU-Richtlinien sind auch Sache der Länder, Stand 01.07.2026 | Beilage 5 der Anfragebeantwortung 6045/AB (XXVIII. GP) des Bundeskanzlers vom 16.09.2026, gelesen am 23.12.2026: Bei zehn steht „Bundesländer“ unter „Zuständige Stelle“, bei keiner ein einzelnes Land. Es sind 2023/970, 2023/1791, 2023/2413, 2024/1203, 2024/1275, 2024/1499, 2024/1500, 2024/1785, 2024/2749 und 2024/2839. Beilage 8 derselben Beantwortung nennt Meldungen je Land, aber nur zu Richtlinien, die inzwischen ganz umgesetzt sind (gelesen am 24.12.2026). Darum sagt die Seite nur, dass eine Übersicht fehlt, welches Land bei welcher Richtlinie noch offen ist. |
| Alle zehn Stellen nennen das Ende der Frist, solange sie läuft (das Bild „Heute“ und „Ziel“) | Abschnitt 3, Station Begutachtung, „Was ist an der Station passiert?“ und „Wie kann ich mitreden?“ |
| 264 von 264 Salzburger Regierungsvorlagen mit dem Ergebnis der Begutachtung | `docs/decisions/laender.md`, „Measured figures“; nur Vorlagen, die der Monitor einem Entwurf zuordnen konnte |
| 4.639 Entwürfe des Bundes im RIS | Anwendung `Begut` des RIS, 23.12.2026, Gesetze und Verordnungen |
| Entwürfe und Regierungsvorlagen des Bundes im RIS seit 2004 | Anwendungen `Begut` und `RegV` des RIS, 23.12.2026, jeweils die ältesten Einträge gelesen: Die ersten Entwürfe gingen im Dezember 2003 in Begutachtung, der älteste Beschluss einer Vorlage ist vom 11.03.2003, dicht werden beide ab Anfang 2004 |
| Die meisten Lücken hängen an sechs Dingen, rund sieben von zehn Kästchen ohne Häkchen | gezählt aus den zehn Listen (`visionHaekchen.ts`, `visionBrocken.ts`), 25.12.2026, von `tests/vision.test.ts` gehalten: 390 Kästchen, 224 ohne Häkchen. 77-mal wartet die gemeinsame Datenstruktur auf eine Lösung für alle zehn (RIS 47, Regel 30), 34 Angaben sind für Programme gesperrt, 113 fehlen und lassen sich vom Bund oder einem Land selbst ergänzen; fünf davon brauchen ein neues Feld im RIS, beim Bund. Seit dem 26.12.2026 hat Oberösterreichs Lizenz beim Verfahren ihr Häkchen; davor waren es 225 ohne. Vor den Zeilen für ältere Dokumente (25.12.2026) waren es 350 Kästchen und 100 Angaben. Bis zum 24.12.2026 waren es 390 Kästchen und 130 Angaben: Vierzig Kästchen fragten bei Dokumenten nach einer Lizenz, die im RIS einmal für alles gilt, 30 davon waren leer. Die sechs Dinge: RIS 47, Regel 30, gesperrt 34, Verweise 17, Antworten 17, Lizenz 15, zusammen 160 |
| 50 Staaten durchgesehen, feste Stufen in sieben | `mitreden-formate-europa.md`; zwei weitere Staaten kennen sie nur aus zweiter Hand. Die Seite nennt die Zahl nicht, nur „auch nicht anderswo in Europa“. |

## 7. Was offen ist

- **Ein bis zwei Fälle.** Zwei Zeilen stehen auf schmaler Grundlage, und
  mehr ist zurzeit nicht gelesen: Niederösterreich zeigt Entwürfe nur,
  solange die Frist läuft, und die Seiten der Vorhaben in Vorarlberg führen
  nicht zu ihrem Eintrag im Informationssystem.
- **Was ein weiterer Fall ändern kann.** Zwei Antworten wurden zu Lücken, als
  mehr gelesen wurde: Niederösterreichs Verweis auf den Entwurf (er fehlt bei
  2 von 8) und Oberösterreichs beschlossener Text (bei 2 von 12, jedes Mal,
  wenn der Landtag nach dem Ausschuss noch änderte). Drei haben Einzelfälle:
  Oberösterreichs Ausschussbericht (1 von 12), der beschlossene Text der
  Steiermark (1 von 17) und der Rechtsakt der EU beim Bund (2 von 155). Zeigt
  sich dort ein zweiter Fall oder ein Muster, wird die Antwort zur Lücke. Wo
  oben 10 bis 20 Fälle gelesen sind, kann ein seltenes Gegenbeispiel noch
  fehlen.
- **Seit wann ein Register reicht.** Wo der älteste Eintrag nicht geöffnet
  ist, steht auf der Seite, dass es eine Angabe der Stelle ist (Salzburgs
  Register, die Entwürfe der Steiermark). Niederösterreichs Angabe „seit
  1921“ hielt nicht.
- **Burgenlands ältere Vorlagen.** Die Listen seit 2005 sind geöffnet, die
  Dokumente darin nur für 2024 bis 2026.
- **Tirol.** Seit dem 15.12.2026 liest der Monitor die Landtagsevidenz nicht
  mehr, weil der Landtag Programme dort nicht lesen lässt. Bis dahin gelesen
  sind die Dokumente der Entwürfe, die Stellungnahmen, die Vorlage, der Bericht
  des Ausschusses mit der Abstimmung dort und der beschlossene Text
  (`datenlage.ts`). Von diesen sagt die Seite „Steht in der Landtagsevidenz“,
  von allem anderen, dass Programme es nicht nachsehen dürfen. Der Stand heißt
  überall „gesperrt“ und nicht „fehlt“: Wie vollständig sie ist, wissen wir
  nicht.
- **Gibt es überall einen Ausschussbericht?** Wien und Vorarlberg zeigen zu
  Gesetzen keinen. Ob es dort einen schriftlichen gibt, sagt keine Seite. Das
  Kästchen wäre auch mit dem Vermerk erledigt, dass es keinen gibt.
  Niederösterreich zeigt den Antrag des Ausschusses, den Beschluss und den
  Bericht der Sitzung und behält sein Häkchen.
- **EU‑Recht in Wiens Entwürfen.** Gelesen ist der Abschnitt im Vorblatt bei
  5 von 5 Entwürfen. Ob einer davon eine Richtlinie umsetzt und sie dort nennt,
  ist nicht festgehalten. Die Seite sagt darum nur, dass es den Abschnitt gibt.
- **Austausch unter den Ländern.** Ob die Länder ihre Entwürfe einander auf
  anderem Weg schicken, etwa über die Verbindungsstelle der Bundesländer, ist
  nicht geprüft. Die Seite sagt darum nur, was der Konsultationsmechanismus
  vorsieht.
- **Lizenz auf data.gv.at.** Ob die Angabe am Eintrag auch für jedes Dokument
  hinter dem Link gilt, sagt der Eintrag meist nicht.
- **Die Bestandsaufnahme altert.** Ändert eine Stelle ihre Website, stimmt eine Zeile
  nicht mehr. Wann sie wieder zu lesen ist, steht in `docs/routines.md`.
