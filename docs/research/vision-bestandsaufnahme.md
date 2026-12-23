# Bestandsaufnahme zur Vision: Was Bund und Länder zu einem Gesetz veröffentlichen

**Stand 24.12.2026.** Die Belege zur Vision (`/vision`, `/vision/luecken`,
`/vision/aufgaben`): zu jeder Antwort der Übersicht, zum Beispiel aus
Salzburg, zu den dreizehn Änderungen und den Aufgaben und zu den Zahlen im
Text. Nur Gesetze, keine Verordnungen.

## 1. Frage und Maßstab

Beantwortet jede Station auf dem Weg eines Gesetzes die sieben Fragen der
Seite? In der Übersicht zählt, ob die Antwort überhaupt veröffentlicht ist,
als Daten, als Dokument oder auf einer Website. Ob der Monitor sie liest,
fragt die Übersicht nicht. Das Gesetzblatt steht bei allen zehn im RIS und
wurde nicht eigens geprüft.

Vier Ergebnisse je Prüfung:

- **ja:** beantwortet, kein Gegenbeispiel gefunden.
- **ja, an ein bis zwei Fällen gelesen:** beantwortet, aber auf schmaler
  Grundlage. Auf der Seite steht es dabei.
- **Lücke belegt:** Mindestens ein Fall zeigt, dass die Antwort fehlt. „Nicht
  gefunden“ allein ist keine Lücke.
- **für Programme gesperrt:** steht nur dort, wo Programme nicht lesen
  dürfen. Ob die Antwort dort steht, bleibt offen.

Der Zustand einer Station folgt daraus: alle Fragen beantwortet, „alles
veröffentlicht“; eine belegte Lücke, „teilweise“; keine Lücke belegt, aber
etwas gesperrt, „ganz oder teils nur dort, wo Programme nicht lesen dürfen“.
Die Lizenz zählt für sich und nie für eine Station. Die Regel im Code:
`visionStand` in `app/utils/visionBestand.ts`. `tests/vision.test.ts`
vergleicht jede Zeile unten mit der Antwort auf der Seite.

250 Prüfungen, keine offen: 138 ja, 4 ja an ein bis zwei
Fällen, 87 Lücken, 21 gesperrt.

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
| Entwurf | Wo finde ich die Dokumente? | ja | Entwurf mit Erläuterungen beim Parlament, fast immer auch im RIS (`datenlage.ts`) |
| Entwurf | Bleibt alles auffindbar? | ja | im RIS seit etwa 2004, beim Parlament je Gesetzgebungsperiode (`datenlage.ts`) |
| Entwurf | Was ist an der Station passiert? | ja | Ministerium, Titel und Beginn (`datenlage.ts`) |
| Entwurf | Was steht im Text? | ja | Gesetzestext und Erläuterungen (`datenlage.ts`) |
| Entwurf | Womit hängt die Station zusammen? | ja | EU-Bezug im Vorblatt (`datenlage.ts`) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | im RIS CC BY 4.0; ein Entwurf der laufenden Periode (60/ME) steht nicht im RIS, in der XXVII. GP waren es 12 von 350, und für die Begutachtungsdaten des Parlaments gibt es keine Lizenz (`/quellen`) |
| Begutachtung | Bleibt alles auffindbar? | ja | Frist und Stellungnahmen bleiben beim Entwurf (`datenlage.ts`) |
| Begutachtung | Was ist an der Station passiert? | ja | Beginn und Ende bei allen 165 Entwürfen der XXVIII. GP (`framing.md`, „Measured figures“) |
| Begutachtung | Womit hängt die Station zusammen? | ja | Frist und Stellungnahmen stehen beim Entwurf (`datenlage.ts`) |
| Begutachtung | Wie kann ich mitreden? | ja | Formular, Frist und Stellungnahmen beim Parlament (`datenlage.ts`) |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | das Parlament nimmt alles zu Stellungnahmen von der freien Nutzung aus (`/quellen`) |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | beim Parlament und im RIS (`datenlage.ts`) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | beim Parlament je Gesetzgebungsperiode |
| Regierungsvorlage | Was ist an der Station passiert? | ja | Einlangen mit Tag |
| Regierungsvorlage | Was steht im Text? | ja | Gesetzestext und Erläuterungen (`datenlage.ts`) |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | ein Entwurf, der als Antrag weitergeht, trägt keinen Verweis; bei zusammengeführten Entwürfen fehlt er manchmal (`datenlage.ts`) |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | 105 von 119 Vorlagen der XXVIII. GP sagen nicht, was sie aus der Begutachtung übernommen haben (`framing.md`, Bedingung 1) |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | ja | Listen CC BY 4.0, Dokumente freie Werke; Stellungnahmen ausgenommen (`/quellen`) |
| Parlament | Wo finde ich die Dokumente? | ja | Ausschussbericht, Beschluss und Stenographisches Protokoll |
| Parlament | Bleibt alles auffindbar? | ja | beim Parlament je Gesetzgebungsperiode |
| Parlament | Was ist an der Station passiert? | ja | dritte Lesung und Bundesrat nach Klubs; die Abstimmung im Ausschuss steht im Ausschussbericht (474 von 474 gespeicherten Berichten zu einer Vorlage, 22.12.2026) |
| Parlament | Was steht im Text? | Lücke belegt | bei 67 Entwürfen der XXVI. und XXVII. GP führt das Parlament die Fassungen nach Ausschuss und Nationalrat nicht (`framing.md`, „Text unverändert beschlossen“) |
| Parlament | Womit hängt die Station zusammen? | ja | die Geschichtsseite der Vorlage trägt alle Schritte |
| Parlament | Wie kann ich mitreden? | ja | Stellungnahme bis zum Ende des parlamentarischen Verfahrens, § 23b GOG-NR, eigenes Formular |
| Parlament | Darf ich die Daten weiterverwenden? | ja | Listen CC BY 4.0, Dokumente freie Werke; Stellungnahmen ausgenommen (`/quellen`) |

### Burgenland

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | Entwurf und Erläuterungen im Archiv des Landes (`datenlage.ts`) |
| Entwurf | Bleibt alles auffindbar? | ja | seit 2007 (`datenlage.ts`) |
| Entwurf | Was ist an der Station passiert? | Lücke belegt | kein Beginn: 585 von 585 Einträgen ohne (`datenlage.ts`, Zählung 03.12.2026) |
| Entwurf | Was steht im Text? | ja | PDF (`datenlage.ts`) |
| Entwurf | Womit hängt die Station zusammen? | ja | EU-Bezug im Vorblatt (`datenlage.ts`) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | keine Lizenz ausgewiesen; das Land hat auf Anfrage keine Bedenken gegen Link und Darstellung (`landtagsregister.md`); auf data.gv.at 2 Gesetzesentwürfe mit CC BY 4.0 (gelesen 23.12.2026) |
| Begutachtung | Bleibt alles auffindbar? | ja | Fristende bei allen 241 abgeschlossenen Gesetzesentwürfen seit 2018 (Zählung vom 14.12.2026, `shared/data/datenlage.json`), die Stellungnahmen im Archiv (`datenlage.ts`) |
| Begutachtung | Was ist an der Station passiert? | Lücke belegt | nur das Ende der Frist, nie der Beginn |
| Begutachtung | Womit hängt die Station zusammen? | ja | die Stellungnahmen stehen beim Entwurf |
| Begutachtung | Wie kann ich mitreden? | ja | Adresse auf der Seite „Bürgerbegutachtungen“ des Landes, Stellungnahmen nach Fristende (`burgenland.ts`) |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | keine Lizenz ausgewiesen; auf data.gv.at 2 Gesetzesentwürfe mit CC BY 4.0 (gelesen 23.12.2026) |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja, an ein bis zwei Fällen gelesen | Vorlage als PDF im Register des Landtags, an einer Vorlage gelesen (22 - 1992, `datenlage-pruefung.md`) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja, an ein bis zwei Fällen gelesen | Register je Periode ab der XIX. GP; ältere Vorlagen nicht geöffnet (`landtagsregister.md`) |
| Regierungsvorlage | Was ist an der Station passiert? | ja | Zeitleiste mit Tag je Schritt (eine Vorlage, 16 Anträge gespeichert) |
| Regierungsvorlage | Was steht im Text? | ja, an ein bis zwei Fällen gelesen | PDF, an einer Vorlage gelesen (22 - 1992) |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | weder die Seite noch die Vorlage nennt die Begutachtung (22 - 1992); das Archiv des Landes nennt die Vorlage bei keinem von 30 Entwürfen (`datenlage-pruefung.md`) |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | die eine ganz gelesene Vorlage nennt die Begutachtung nicht, obwohl das Gesetz die Stellungnahmen „im Anhang“ vorsieht (22 - 1992) |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | der Landtag nennt keine Bedingungen (`landtagsregister.md`); auf data.gv.at 2 Gesetzesentwürfe mit CC BY 4.0 (gelesen 23.12.2026) |
| Parlament | Wo finde ich die Dokumente? | ja | Ausschussbericht und Wortprotokoll; der beschlossene Text zählt bei „Was steht im Text?“ |
| Parlament | Bleibt alles auffindbar? | ja, an ein bis zwei Fällen gelesen | Wortprotokolle je Periode seit der XIX. GP (`landtagsperioden.md`); ältere Gegenstände nicht geöffnet |
| Parlament | Was ist an der Station passiert? | ja | Beschluss mit Tag und Abstimmung nach Klubs bei 13 von 13 entschiedenen Anträgen (gespeichert 19.12.2026) |
| Parlament | Was steht im Text? | Lücke belegt | beschlossener Text bei 8 von 10 angenommenen Anträgen, die älter als eine Woche sind |
| Parlament | Womit hängt die Station zusammen? | ja | Vorlage, Ausschuss und Beschluss auf einer Seite |
| Parlament | Wie kann ich mitreden? | Lücke belegt | kein Eintrag sagt, ob man sich noch äußern kann (16 gespeicherte Gegenstände, 23.12.2026) |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | der Landtag nennt keine Bedingungen (`landtagsregister.md`); auf data.gv.at 2 Gesetzesentwürfe mit CC BY 4.0 (gelesen 23.12.2026) |

### Kärnten

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | Entwurf, Erläuterungen, Textgegenüberstellung auf den Seiten des Verfassungsdienstes (`kaernten.ts`) |
| Entwurf | Bleibt alles auffindbar? | ja | seit 2021 je Jahr (`datenlage.ts`) |
| Entwurf | Was ist an der Station passiert? | Lücke belegt | kein Beginn (`datenlage.ts`) |
| Entwurf | Was steht im Text? | ja | PDF (`kaernten.ts`) |
| Entwurf | Womit hängt die Station zusammen? | ja | EU-Bezug, meist im Fließtext (`datenlage.ts`) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | Weiterverwendung nur mit schriftlicher Genehmigung (`landtagsregister.md`); auf data.gv.at 38 Gesetze seit 17.09.2025 mit CC BY 4.0 (gelesen 23.12.2026) |
| Begutachtung | Bleibt alles auffindbar? | Lücke belegt | das Ende der Frist verschwindet, sobald sie abgelaufen ist (Archiv ab 2022 ohne Datum, `datenlage.ts`) |
| Begutachtung | Was ist an der Station passiert? | Lücke belegt | nur das Ende der Frist, und nur solange sie läuft |
| Begutachtung | Womit hängt die Station zusammen? | ja | die Stellungnahmen stehen beim Entwurf im Archiv |
| Begutachtung | Wie kann ich mitreden? | ja | Adresse und Regel auf der Seite, Stellungnahmen nach Fristende (gespeicherte Seite vom 23.10.2026) |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | Weiterverwendung nur mit schriftlicher Genehmigung; auf data.gv.at 38 Gesetze seit 17.09.2025 mit CC BY 4.0 (gelesen 23.12.2026) |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | Seite „Regierungsvorlagen“ je Jahr (`kaernten.ts`) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | je Jahr, wie der Entwurf |
| Regierungsvorlage | Was ist an der Station passiert? | ja | unter der Regierungssitzung mit ihrem Tag (`kaernten.ts`) |
| Regierungsvorlage | Was steht im Text? | ja | Gesetz, Erläuterungen, Textgegenüberstellung als PDF (`kaernten.ts`) |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | kein Verweis auf den Entwurf in der Vorlage; die Geschäftszahl im Dateinamen verbindet sie (`datenlage.ts`); auf data.gv.at nennen 22 von 38 Einträgen Begutachtung und Regierungsvorlage zusammen (data.gv.at, 23.12.2026, Links nicht geöffnet) |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | 2 von 2 gelesenen Erläuterungen: LG-11829/2023-52 (12 Stellungnahmen) nennt die Begutachtung nicht, 113253/2025-73 zitiert nur eine Kostenangabe (23.12.2026) |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | Weiterverwendung nur mit schriftlicher Genehmigung; auf data.gv.at 38 Gesetze seit 17.09.2025 mit CC BY 4.0 (gelesen 23.12.2026) |
| Parlament | Wo finde ich die Dokumente? | für Programme gesperrt | Gesetzesbeschluss als PDF; die Protokolle stehen auf Seiten, die Programme ausschließen; auf den gelesenen Seiten kein Ausschussbericht |
| Parlament | Bleibt alles auffindbar? | ja | Beschlüsse je Jahr seit 2021 (`kaernten.ts`) |
| Parlament | Was ist an der Station passiert? | für Programme gesperrt | der Tag steht da, die Abstimmung nicht (35 von 35 Beschlüssen); ob die Protokolle sie nennen, darf ein Programm nicht nachsehen |
| Parlament | Was steht im Text? | ja | Gesetzesbeschluss als PDF (`kaernten.ts`) |
| Parlament | Womit hängt die Station zusammen? | ja | jeder Beschluss verlinkt seine Vorlage (`kaernten.ts`) |
| Parlament | Wie kann ich mitreden? | Lücke belegt | die Seiten der Vorlagen und Beschlüsse sagen nichts dazu, ein Register gibt es nicht (23.12.2026) |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | Weiterverwendung nur mit schriftlicher Genehmigung; auf data.gv.at 38 Gesetze seit 17.09.2025 mit CC BY 4.0 (gelesen 23.12.2026) |

### Niederösterreich

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | auf der Seite des Landes, solange die Frist läuft (`datenlage.ts`) |
| Entwurf | Bleibt alles auffindbar? | Lücke belegt | der Entwurf verschwindet mit Fristende (`datenlage.ts`); 6 von 8 gelesenen „Synopsen“ enthalten ihn später wieder |
| Entwurf | Was ist an der Station passiert? | Lücke belegt | kein Beginn (`datenlage.ts`) |
| Entwurf | Was steht im Text? | ja | PDF (`datenlage.ts`) |
| Entwurf | Womit hängt die Station zusammen? | ja | EU-Bezug unter eigener Überschrift (`datenlage.ts`) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | „ausnahmslos“ nur mit schriftlicher Genehmigung (`landtagsregister.md`) |
| Begutachtung | Bleibt alles auffindbar? | Lücke belegt | die Frist verschwindet mit dem Entwurf |
| Begutachtung | Was ist an der Station passiert? | Lücke belegt | nur das Ende der Frist |
| Begutachtung | Womit hängt die Station zusammen? | Lücke belegt | beim Entwurf kein Verweis; Entwurf und Stellungnahmen stehen später zusammen in der „Synopse“ der Vorlage (6 von 8 gelesenen) |
| Begutachtung | Wie kann ich mitreden? | ja | Adresse und Fristende auf der Seite (gespeicherte Seite vom 30.10.2026), Stellungnahmen beim Landtag |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | „ausnahmslos“ nur mit schriftlicher Genehmigung |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | Register des Landtags, dauerhafte Adresse je Gegenstand (`landtagsregister.md`) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | Register seit 1921 (`landtagsregister.md`) |
| Regierungsvorlage | Was ist an der Station passiert? | ja | „Historie“ mit Tag je Schritt (2 Vorlagen gelesen, 9 Anträge gespeichert) |
| Regierungsvorlage | Was steht im Text? | ja | „Gesetzesentwurf“ als PDF (dieselben) |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | alle 38 Regierungsvorlagen der XX. GP mit Gesetzesentwurf gelesen (23.12.2026): Bei 33 liegt eine „Synopse“, bei 5 keine, 3 davon sagen, dass von einer Begutachtung abgesehen wurde. Von 8 geöffneten „Synopsen“ enthalten 6 den ausgesendeten Entwurf (Ltg.-102, 582, 841, 992, 1056, 1187), 2 nur Stellungnahmen (Ltg.-618/XX-2025, 12. Novelle der NÖ Bauordnung 2014; Ltg.-387/XX-2024). Auch der Motivenbericht dieser beiden nennt weder den Entwurf noch seine Adresse |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | die „Synopse“ gibt die Stellungnahmen wieder; was daraus wurde, sagt sie bei Ltg.-1056 („Den Empfehlungen wurde nachgekommen“) und Ltg.-841, bei Ltg.-102, 387 und 992 nicht |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | „ausnahmslos“ nur mit schriftlicher Genehmigung, auch beim Landtag (`landtagsregister.md`) |
| Parlament | Wo finde ich die Dokumente? | ja | Ausschussantrag und Gesetzesbeschluss beim Gegenstand, Sitzungsbericht als PDF auf der Seite der Sitzung (23.10.2025) |
| Parlament | Bleibt alles auffindbar? | ja | Register seit 1921, dauerhafte Adressen (`landtagsregister.md`) |
| Parlament | Was ist an der Station passiert? | ja | Tag am Gegenstand, Abstimmung nach Klubs auf der Seite der Sitzung (2 Gesetze gelesen, `landtagsregister.md`) |
| Parlament | Was steht im Text? | ja | „Gesetzesbeschluss“ als PDF bei allen 3 gespeicherten Anträgen, die Gesetz wurden |
| Parlament | Womit hängt die Station zusammen? | ja | Vorlage, Ausschuss, Beschluss und Landesgesetzblatt auf einer Seite |
| Parlament | Wie kann ich mitreden? | Lücke belegt | kein Eintrag sagt, ob man sich noch äußern kann (rund 9 Gegenstände und 2 Vorlagen); er nennt aber das Ende der Einspruchsfrist der Landesbürger und Gemeinden mit Tag |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | „ausnahmslos“ nur mit schriftlicher Genehmigung |

### Oberösterreich

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | im System des Landtags, vom Land verlinkt (`datenlage.ts`) |
| Entwurf | Bleibt alles auffindbar? | ja | seit 2020 (`datenlage.ts`) |
| Entwurf | Was ist an der Station passiert? | ja | Beginn und Ende (`datenlage.ts`) |
| Entwurf | Was steht im Text? | ja | PDF (`datenlage.ts`) |
| Entwurf | Womit hängt die Station zusammen? | ja | EU-Bezug in Abschnitt V und je Bestimmung (`datenlage.ts`) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | das Land erlaubt die Weiterverwendung seiner Seiten mit Quelle; ob das System des Landtags dazugehört, sagt es nicht (`landtagsregister.md`) |
| Begutachtung | Bleibt alles auffindbar? | ja | Fristende bei allen 91 abgeschlossenen Gesetzesentwürfen seit 2020 (Zählung vom 14.12.2026, `shared/data/datenlage.json`), die Stellungnahmen auf derselben Seite. Bei einem, der Oö. Umweltschutzgesetz-Novelle 2021 (2021/16032), meldet die verlinkte Seite des Landtags „FEHLER: Informationen zur Landtagsbeilage konnten nicht geladen werden“, am 14. und am 23.12.2026: ein Fehler der Website, darum keine Lücke |
| Begutachtung | Was ist an der Station passiert? | ja | Beginn und Ende bei 93 von 94 Gesetzesentwürfen (dieselbe Zählung); beim 94. lädt die Seite nicht (siehe oben) |
| Begutachtung | Womit hängt die Station zusammen? | ja | alles auf der Seite des Entwurfs |
| Begutachtung | Wie kann ich mitreden? | ja | „Stellungnahme abgeben“ beim Entwurf, Stellungnahmen ab der Vorlage (gespeicherte Seite vom 22.10.2026) |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | wie beim Entwurf: nicht gesagt, ob die Erlaubnis gilt |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | beim Entwurf im System des Landtags (`datenlage.ts`) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | wie der Entwurf |
| Regierungsvorlage | Was ist an der Station passiert? | ja | Einlangen mit Tag |
| Regierungsvorlage | Was steht im Text? | ja | PDF (`datenlage.ts`) |
| Regierungsvorlage | Womit hängt die Station zusammen? | ja | Entwurf und Vorlage auf derselben Seite, 88 der 91 abgeschlossenen sind schon so weit (dieselbe Zählung; `datenlage.ts`) |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | 16 von 25 gespeicherten Vorlagen nennen weder Begutachtung noch Stellungnahmen, auch Beilage 1191/2025 nicht, zu deren Entwurf 13 Stellungnahmen veröffentlicht sind (23.12.2026) |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | wie beim Entwurf: nicht gesagt, ob die Erlaubnis gilt |
| Parlament | Wo finde ich die Dokumente? | ja | Ausschussbericht und Wortprotokolle verlinkt |
| Parlament | Bleibt alles auffindbar? | ja | wie der Entwurf |
| Parlament | Was ist an der Station passiert? | ja | Abstimmung bei 81 von 81 Beschlüssen, 17 davon nur „mehrstimmig“ (`laender.md`, „Measured figures“) |
| Parlament | Was steht im Text? | ja | der Ausschussbericht trägt den Gesetzestext (`datenlage.ts`) |
| Parlament | Womit hängt die Station zusammen? | ja | alles auf einer Seite, mit dem Landesgesetzblatt |
| Parlament | Wie kann ich mitreden? | Lücke belegt | kein Eintrag sagt, ob man sich noch äußern kann (6 Anträge, 2 Vorlagen) |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | wie beim Entwurf: nicht gesagt, ob die Erlaubnis gilt |

### Salzburg

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | Datei auf der Seite des Landes, dazu eine Textgegenüberstellung |
| Entwurf | Bleibt alles auffindbar? | ja | alle Entwürfe seit 2004 (`datenlage.ts`) |
| Entwurf | Was ist an der Station passiert? | ja | Titel und Beginn in der Liste des Landes |
| Entwurf | Was steht im Text? | ja | PDF |
| Entwurf | Womit hängt die Station zusammen? | ja | nennt die Richtlinie im Gesetzestext und in den Erläuterungen (Entwurf 32025, S. 3 und 10) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | keine Lizenz, nur ein allgemeiner Hinweis des Landes auf das Urheberrecht (`landtagsregister.md`); auf data.gv.at keine Entwürfe und bei allen 11 Einträgen keine Lizenz; § 11 Abs. 1 und § 15 Abs. 1 DDSG-Gesetz erlauben die Weiterverwendung (data.gv.at und RIS, 23.12.2026) |
| Begutachtung | Bleibt alles auffindbar? | Lücke belegt | bei abgeschlossenen nur noch der Beginn der Frist: 0 von 767 Einträgen nennen das Ende (`datenlage.ts`, 14.12.2026) |
| Begutachtung | Was ist an der Station passiert? | ja | Beginn und Ende, solange die Frist läuft; der Beginn bei allen 239 Gesetzesentwürfen seit 2017 (Zählung vom 14.12.2026, `shared/data/datenlage.json`) |
| Begutachtung | Womit hängt die Station zusammen? | ja | die Stellungnahmen stehen beim Entwurf |
| Begutachtung | Wie kann ich mitreden? | ja | Frist und E-Mail-Adresse auf der Seite des Landes, Stellungnahmen mit Zustimmung |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | keine Lizenz, nur ein allgemeiner Hinweis des Landes auf das Urheberrecht; auf data.gv.at keine Entwürfe und bei allen 11 Einträgen keine Lizenz; § 11 Abs. 1 und § 15 Abs. 1 DDSG-Gesetz erlauben die Weiterverwendung (data.gv.at und RIS, 23.12.2026) |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | Seite im Register des Landtags, mit Text und PDF (Nr. 444, gelesen 23.12.2026) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | Register seit Mai 1994 (`landtagsregister.md`) |
| Regierungsvorlage | Was ist an der Station passiert? | Lücke belegt | das Register nennt bei Nr. 444 „Meldung vom 04.06.2025“, den Tag des Beschlusses; der Tag des Einlangens fehlt (23.12.2026) |
| Regierungsvorlage | Was steht im Text? | ja | voller Text auf der Seite des Registers und als PDF |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | nur einzelne Vorlagen nennen die Adresse der Stellungnahmen zum Entwurf: 13 von 209 gespeicherten (23.12.2026) |
| Regierungsvorlage | Wie kann ich mitreden? | ja | „Ergebnis des Begutachtungsverfahrens“ bei 264 von 264 zugeordneten Vorlagen seit 2016 (`laender.md`) |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | keine Lizenz, nur ein allgemeiner Hinweis des Landes auf das Urheberrecht; auf data.gv.at keine Entwürfe und bei allen 11 Einträgen keine Lizenz; § 11 Abs. 1 und § 15 Abs. 1 DDSG-Gesetz erlauben die Weiterverwendung (data.gv.at und RIS, 23.12.2026) |
| Parlament | Wo finde ich die Dokumente? | ja | Ausschussbericht im Register, Sitzungsprotokolle als eigene Dokumentart (`landtagsregister.md`) |
| Parlament | Bleibt alles auffindbar? | ja | Register seit Mai 1994 |
| Parlament | Was ist an der Station passiert? | ja | Tag im Register, Abstimmung im Ausschussbericht |
| Parlament | Was steht im Text? | Lücke belegt | der Ausschussbericht nennt nur seine Änderung (Nr. 515: ein neuer § 48b); den beschlossenen Text zeigt erst das Landesgesetzblatt |
| Parlament | Womit hängt die Station zusammen? | ja | Vorlage und Ausschussbericht verweisen im Register aufeinander (Nr. 444 und 515) |
| Parlament | Wie kann ich mitreden? | Lücke belegt | keine Stellungnahme vorgesehen; beim Gegenstand steht nichts dazu |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | keine Lizenz, nur ein allgemeiner Hinweis des Landes auf das Urheberrecht; auf data.gv.at keine Entwürfe und bei allen 11 Einträgen keine Lizenz; § 11 Abs. 1 und § 15 Abs. 1 DDSG-Gesetz erlauben die Weiterverwendung (data.gv.at und RIS, 23.12.2026) |

### Steiermark

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | im System des Landtags und auf der „Plattform Landesrecht“ (`datenlage.ts`) |
| Entwurf | Bleibt alles auffindbar? | ja | seit November 2000 (`datenlage.ts`) |
| Entwurf | Was ist an der Station passiert? | ja | Beginn und Ende (`datenlage.ts`) |
| Entwurf | Was steht im Text? | ja | PDF (`datenlage.ts`) |
| Entwurf | Womit hängt die Station zusammen? | ja | EU-Bezug in der Folgenabschätzung (`datenlage.ts`) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | jede Nutzung ohne Zustimmung untersagt (Impressum des Landes, `landtagsregister.md`); auf data.gv.at trägt die Schnittstelle des Landtags CC BY 4.0 (gelesen 23.12.2026) |
| Begutachtung | Bleibt alles auffindbar? | ja | Frist bei allen 175 abgeschlossenen Gesetzesentwürfen seit 2017 (Zählung vom 14.12.2026, `shared/data/datenlage.json`), die Stellungnahmen beim Entwurf |
| Begutachtung | Was ist an der Station passiert? | ja | Beginn und Ende bei allen 176 Gesetzesentwürfen (dieselbe Zählung) |
| Begutachtung | Womit hängt die Station zusammen? | ja | die Stellungnahmen stehen beim Entwurf |
| Begutachtung | Wie kann ich mitreden? | ja | das Versendeschreiben nennt Adresse, Ende der Frist und dass jede Person Stellung nehmen kann (Feuer- und Gefahrenpolizeigesetz, 09.12.2026) |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | jede Nutzung ohne Zustimmung untersagt; auf data.gv.at trägt die Schnittstelle des Landtags CC BY 4.0 (gelesen 23.12.2026) |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | im System des Landtags (`stmkLandtag.ts`) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | im System des Landtags seit Juni 2015 gelesen |
| Regierungsvorlage | Was ist an der Station passiert? | ja | Einbringung mit Tag |
| Regierungsvorlage | Was steht im Text? | ja | Gesetzestext als Word-Dokument (`stmkLandtag.ts`) |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | Begutachtung und Vorlage nennen einander nicht (`laender.md`, „Steiermark is followed …“) |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | zu EZ 1409/1 gab es Stellungnahmen (zwei Sammeldateien); ihr Vorblatt mit Erläuterungen nennt weder Begutachtung noch Stellungnahmen (gespeichert 17.12.2026) |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | jede Nutzung ohne Zustimmung untersagt; auf data.gv.at trägt die Schnittstelle des Landtags CC BY 4.0 (gelesen 23.12.2026) |
| Parlament | Wo finde ich die Dokumente? | ja | Ausschussbericht und Beschluss im System des Landtags, Stenographisches Protokoll auf seiner Website (`landtagsregister.md`) |
| Parlament | Bleibt alles auffindbar? | ja | im System des Landtags seit Juni 2015 gelesen |
| Parlament | Was ist an der Station passiert? | ja | Tag und Abstimmung im Kopf des Beschlusses (`datenlage.ts`) |
| Parlament | Was steht im Text? | ja | beschlossener Gesetzestext als Word-Dokument, 2 von 2 (`laender.md`) |
| Parlament | Womit hängt die Station zusammen? | ja | Vorlage, Bericht und Beschluss unter derselben Einlagezahl |
| Parlament | Wie kann ich mitreden? | Lücke belegt | kein Eintrag sagt, ob man sich noch äußern kann (7 gespeicherte Gegenstände) |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | jede Nutzung ohne Zustimmung untersagt; auf data.gv.at trägt die Schnittstelle des Landtags CC BY 4.0 (gelesen 23.12.2026) |

### Tirol

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | für Programme gesperrt | nur in der Landtagsevidenz (`datenlage.ts`) |
| Entwurf | Bleibt alles auffindbar? | für Programme gesperrt | die Liste des Landes hält einen Entwurf wenige Wochen, danach nur die Landtagsevidenz (`datenlage.ts`) |
| Entwurf | Was ist an der Station passiert? | ja | Titel, Beginn und Ende auf der Liste des Landes (`datenlage.ts`) |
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
| Entwurf | Wo finde ich die Dokumente? | ja | Seite je Gesetzesvorhaben (`datenlage.ts`) |
| Entwurf | Bleibt alles auffindbar? | Lücke belegt | die Liste „laufende und kürzlich abgeschlossene“ hielt am 23.12.2026 23 abgeschlossene Vorhaben, alle ab LGBl. Nr. 29/2025 vom 10.06.2025. Das Gesetz über Erleichterungen für Vorhaben der Energiewende, LGBl. Nr. 21/2025, steht nicht mehr darauf; in Begutachtung war es ([ORF Vorarlberg, 30.12.2024](https://vorarlberg.orf.at/stories/3287170/)). Der Link „Bereits abgeschlossene Gesetzesvorhaben“ führt auf die Suche des Landes, deren Seite ohne JavaScript keine Treffer zeigt |
| Entwurf | Was ist an der Station passiert? | Lücke belegt | kein Beginn (`datenlage.ts`) |
| Entwurf | Was steht im Text? | ja | ein Text mit farbig markierten Änderungen (`datenlage.ts`) |
| Entwurf | Womit hängt die Station zusammen? | ja | EU-Bezug unter eigener Überschrift (`datenlage.ts`) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | das Impressum spricht nur von Bildern (`landtagsregister.md`); auf data.gv.at tragen „Laufende und kürzlich abgeschlossene Gesetzesvorhaben“ und der Eintrag des Landtags CC BY 4.0 (gelesen 23.12.2026) |
| Begutachtung | Bleibt alles auffindbar? | Lücke belegt | dieselbe Seite wie der Entwurf |
| Begutachtung | Was ist an der Station passiert? | Lücke belegt | nur das Ende der Frist (`datenlage.ts`) |
| Begutachtung | Womit hängt die Station zusammen? | ja | die Stellungnahmen stehen auf der Seite des Vorhabens |
| Begutachtung | Wie kann ich mitreden? | ja | Adresse und Online-Formular (gespeicherte Seite vom 30.10.2026), Stellungnahmen auf der Seite des Vorhabens |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | das Impressum spricht nur von Bildern; auf data.gv.at tragen „Laufende und kürzlich abgeschlossene Gesetzesvorhaben“ und der Eintrag des Landtags CC BY 4.0 (gelesen 23.12.2026) |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | auf der Seite des Vorhabens, bei allen 18 abgeschlossenen der Liste mit einer Regierungsvorlage; die übrigen 5 kamen als Selbstständiger Antrag (alle 23 gelesen am 23.12.2026) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | im Informationssystem des Landtags, Jahre ab 1948 (`landtagsregister.md`) |
| Regierungsvorlage | Was ist an der Station passiert? | ja | Eingelangt, zugewiesen, behandelt, je mit Tag (eine Vorlage, 17 Anträge gespeichert) |
| Regierungsvorlage | Was steht im Text? | ja | PDF, bei allen 18 |
| Regierungsvorlage | Womit hängt die Station zusammen? | ja | Entwurf und Vorlage auf derselben Seite, bei allen 18 |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | 2 von 2 gelesenen Vorlagen nennen die Stellungnahmen nicht (75/2026 mit vier, 50/2025 mit drei veröffentlichten; 23.12.2026) |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | das Informationssystem nennt keine Bedingungen (`landtagsregister.md`); auf data.gv.at tragen „Laufende und kürzlich abgeschlossene Gesetzesvorhaben“ und der Eintrag des Landtags CC BY 4.0 (gelesen 23.12.2026) |
| Parlament | Wo finde ich die Dokumente? | Lücke belegt | Protokolle im Informationssystem bis Juni 2023; „Ausschussvorlage“ sind Entschließungen, kein Bericht zu einem Gesetz (23.12.2026) |
| Parlament | Bleibt alles auffindbar? | ja | im Informationssystem des Landtags, Jahre ab 1948 (`landtagsregister.md`) |
| Parlament | Was ist an der Station passiert? | Lücke belegt | Tag und „Angenommen“ stehen da; die Abstimmung nennt nur das Protokoll, und das neueste gefundene ist vom Juni 2023 |
| Parlament | Was steht im Text? | ja | Gesetzesbeschluss als PDF, bei allen 23 abgeschlossenen Vorhaben der Liste |
| Parlament | Womit hängt die Station zusammen? | ja | Vorlage oder Antrag, Beschluss und Landesgesetzblatt auf der Seite des Vorhabens, bei allen 23 |
| Parlament | Wie kann ich mitreden? | Lücke belegt | kein Eintrag sagt, ob man sich noch äußern kann (17 gespeicherte Gegenstände) |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | das Informationssystem nennt keine Bedingungen; auf data.gv.at tragen „Laufende und kürzlich abgeschlossene Gesetzesvorhaben“ und der Eintrag des Landtags CC BY 4.0 (gelesen 23.12.2026) |

### Wien

| Station | Frage | Stand | Beleg |
|---|---|---|---|
| Entwurf | Wo finde ich die Dokumente? | ja | auf der Seite der Stadt (`datenlage.ts`) |
| Entwurf | Bleibt alles auffindbar? | Lücke belegt | bis zum Beschluss, höchstens ein Jahr (`datenlage.ts`) |
| Entwurf | Was ist an der Station passiert? | ja | Beginn und Ende, 5 von 5 (`datenlage.ts`) |
| Entwurf | Was steht im Text? | ja | PDF mit Textgegenüberstellung (`datenlage.ts`) |
| Entwurf | Womit hängt die Station zusammen? | ja | EU-Bezug im Vorblatt (`datenlage.ts`) |
| Entwurf | Darf ich die Daten weiterverwenden? | Lücke belegt | die Seite trägt CC BY 4.0; ob das für die verlinkten Entwürfe gilt, sagt sie nicht (`landtagsregister.md`) |
| Begutachtung | Bleibt alles auffindbar? | Lücke belegt | Stellungnahmen und Frist verschwinden mit dem Entwurf |
| Begutachtung | Was ist an der Station passiert? | ja | Beginn und Ende, 5 von 5 |
| Begutachtung | Womit hängt die Station zusammen? | ja | die Stellungnahmen stehen beim Entwurf |
| Begutachtung | Wie kann ich mitreden? | ja | Adresse je Entwurf und Stellungnahmen (gespeicherte Seite vom 14.12.2026) |
| Begutachtung | Darf ich die Daten weiterverwenden? | Lücke belegt | wie beim Entwurf: nicht gesagt, ob CC BY für die Stellungnahmen gilt |
| Regierungsvorlage | Wo finde ich die Dokumente? | ja | Beilage als PDF mit Gesetzesentwurf, Vorblatt, Erläuterungen und Textgegenüberstellung (Beilagen 7/2026 und 22/2026) |
| Regierungsvorlage | Bleibt alles auffindbar? | ja | Infodat, Landtag seit 1973 (`landtagsregister.md`) |
| Regierungsvorlage | Was ist an der Station passiert? | Lücke belegt | die Seite nennt die Sitzung und die Aktenzahl, keinen Tag der Einbringung (2 von 2 Gesetzen) |
| Regierungsvorlage | Was steht im Text? | ja | PDF mit Textgegenüberstellung (Beilagen 7/2026 und 22/2026) |
| Regierungsvorlage | Womit hängt die Station zusammen? | Lücke belegt | der Entwurf nennt keine Vorlage (`datenlage.ts`) |
| Regierungsvorlage | Wie kann ich mitreden? | Lücke belegt | Beilage 22/2026 (Dienstgeberabgabe) nennt die Begutachtung nicht, zu der die Stadt Stellungnahmen veröffentlicht hat (23.12.2026) |
| Regierungsvorlage | Darf ich die Daten weiterverwenden? | Lücke belegt | auf den Seiten der Infodat steht keine Lizenz (`landtagsregister.md`) |
| Parlament | Wo finde ich die Dokumente? | Lücke belegt | Sitzungsprotokoll und Wörtliches Protokoll ja, kein Ausschussbericht (2 von 2 Gesetzen) |
| Parlament | Bleibt alles auffindbar? | ja | Infodat, Landtag seit 1973; Protokolle je Jahr (`landtagsregister.md`) |
| Parlament | Was ist an der Station passiert? | ja | Tag, „angenommen“ und die Abstimmung nach Klubs (2 von 2 Gesetzen) |
| Parlament | Was steht im Text? | Lücke belegt | vor dem Landesgesetzblatt nur Beilage und Abänderungsantrag, kein beschlossener Text (2 von 2 Gesetzen) |
| Parlament | Womit hängt die Station zusammen? | ja | der Eintrag des Gesetzesentwurfs nennt Landesgesetzblatt und Tag der Kundmachung (gespeichert 19.12.2026) |
| Parlament | Wie kann ich mitreden? | Lücke belegt | kein Eintrag sagt, ob man sich noch äußern kann (rund 24 Gegenstände und 2 Gesetze) |
| Parlament | Darf ich die Daten weiterverwenden? | Lücke belegt | auf den Seiten der Infodat steht keine Lizenz |

## 4. Das Beispiel: LGBl. Nr. 53/2025

Das 1. Salzburger Erneuerbaren Ausbaugesetz, jede Station am 23.12.2026
gelesen. Hier zählt auch die Form: „aufbereitete Daten“ heißt eine
einheitliche Struktur, abrufbar über eine Schnittstelle.

| Station | Gelesen in |
|---|---|
| EU-Richtlinie (EU) 2023/2413 | EUR-Lex; Eintrag auf data.europa.eu |
| Entwurf | Liste der Entwürfe des Landes, Anhang 32025: Beginn der Begutachtung 25.03.2025, die Richtlinie auf S. 3 und 10 |
| Begutachtung | dieselbe Liste: sechs veröffentlichte Stellungnahmen; das Ende der Frist zeigt sie nach Ablauf nicht mehr |
| Regierungsvorlage Nr. 444 | Register des Landtags und PDF; „Ergebnis des Begutachtungsverfahrens“ auf S. 10 und 11, mit vier namentlich genannten Organisationen. Das Register nennt als Tag nur den 04.06.2025, den des Beschlusses |
| Landtag | Ausschussbericht Nr. 515: einstimmig, eine Änderung (neuer § 48b) |
| Landesgesetzblatt | RIS, Anwendung `LgblAuth`, auch als XML: Kundmachung 16.06.2025, Verweise auf Vorlage und Ausschussbericht, das Feld für die Richtlinie leer |

Einen Verweis vom Entwurf zur Vorlage oder zurück gibt es bei diesem Gesetz
nicht. Von 209 gespeicherten Salzburger Vorlagen nennen 13 die Adresse der
Stellungnahmen (23.12.2026); eine davon, Nr. 467 zum Landesbedienstetengesetz,
listet auch auf, welche Anregungen aufgenommen wurden.

## 5. Die Änderungen

Die Seite nennt je Änderung selbst Ort, Format, Ablauf und Grundlage. Hier steht, worauf sich das stützt. Gelesen heißt: im RIS am
23.12.2026. Es ist unsere Lesart, keine Rechtsauskunft.

| Aussage | Beleg |
|---|---|
| Für Entwürfe der Länder im RIS braucht es kein neues Gesetz (Nr. 1, 10) | § 13 Bundesgesetzblattgesetz lässt im RIS Daten zu, „die nur der Information über das Recht der Republik Österreich (Bund, Länder und Gemeinden) dienen“, gelesen. Dass damit auch Entwürfe gemeint sind, ist unser Schluss: Der Bund hält es bei seinen seit 2004 so. |
| Die Weiterverwendung ist in Salzburg grundsätzlich erlaubt (Nr. 1) | §§ 11 und 15 DDSG-Gesetz, gelesen. Rechte Dritter, also Stellungnahmen, sind ausgenommen (§ 9). |
| Der Text kann im Format des Landesgesetzblatts kommen (Nr. 1, 10) | LGBl. Nr. 53/2025 und ein Entwurf des Bundes als XML des RIS verglichen |
| Sieben Länder füllen das Feld für die Richtlinie aus (Nr. 3) | am RIS gemessen: Burgenland, Niederösterreich, Oberösterreich, Steiermark, Tirol, Vorarlberg, Wien |
| Eine Begutachtung ist in Salzburg nirgends geregelt, das Amt kann sie selbst ordnen (Nr. 1, 2) | Volltextsuche im Salzburger Landesrecht; ein interner Erlass wäre dort nicht zu finden |
| Der Landtag veröffentlicht, was er behandelt (Nr. 5, 7) | § 30 Abs. 5 Landtags-Geschäftsordnungsgesetz, gelesen |
| Jede Partei im Landtag bekommt den Entwurf mit der Aussendung | § 55 Abs. 7 Landtags-Geschäftsordnungsgesetz, gelesen |
| Die Informationsfreiheit verpflichtet Landtage nicht (Nr. 9), Nationalrat und Bundesrat schon | §§ 4 und 5 Informationsfreiheitsgesetz, Art. 22a und Art. 30 Abs. 7 B-VG (BGBl. I Nr. 5/2024), gelesen am 23.12.2026 |
| Die Nummer der Richtlinie im Register braucht zwei (Nr. 7) | Der Landtag weiß sie nur, wenn die Landesregierung sie mit der Vorlage angibt. Darum „braucht Absprache“ und nicht „eine Institution allein“. |
| Bund und Länder schicken einander ihre Entwürfe seit 1999 | Vereinbarung über einen Konsultationsmechanismus, BGBl. I Nr. 35/1999, Art. 1, gelesen. Dass ein Land seine Entwürfe auch den anderen acht schickt, steht dort nicht. |
| Auf data.gv.at ist die Lizenz Pflichtangabe (Nr. 9) | § 5 Informationsfreiheitsgesetz und DCAT-AP AT 2.1, gelesen |
| ELI-DL überlässt den Staaten die Arten von Fristen und Stellungnahmen (Nr. 13) | Vokabular ELI-DL, Version 3, gelesen: keine eigene Klasse für eine Begutachtung |
| Wer ELI-DL weiter pflegt, ist offen | Seite von ELI-DL auf Interoperable Europe, gelesen am 23.12.2026: Fassung 3 vom 10.11.2023, die Seite als archiviert gekennzeichnet, niemand als Betreuung genannt |
| Entwürfe des Bundes stehen im RIS ohne feste Adresse und ohne gemeinsame Nummer mit dem Parlament | Einträge der Anwendungen `Begut` und `RegV` des RIS (`docs/api-exploration.md`); der Monitor ordnet beide über Titel, Ministerium und Datum zu (`server/utils/ris/risJoin.ts`) |
| Stufen der Antwort, Nummer des Verfahrens, kein gemeinsames Format (Nr. 2, 12, 13) | `mitreden-formate-europa.md`, Abschnitte 5.1, 5.4 und 2 |

Jede Lücke des Beispiels hat eine Änderung, die sie schließt, und keine
Änderung ist ohne Lücke; das prüft der Test. Ausgenommen ist nur die Station
der EU, die Österreich nicht ändern kann.

## 6. Die Zahlen im Text

| Zahl | Woher |
|---|---|
| 140 Meldungen zur Richtlinie (EU) 2023/2413; 98 nennen ein Landesgesetz, 15 ein Bundesgesetz, 18 eine Verordnung, 9 eine Förderrichtlinie oder Ähnliches | EUR-Lex, nationale Umsetzungsmaßnahmen Österreichs, abgefragt am 22.12.2026, von Hand nach Art geordnet. Auf der Seite stehen nur die 140. |
| 44 davon ohne Link, 87 mit Link ins RIS, keine mit der festen Adresse | dieselbe Abfrage; die übrigen neun verlinken anderswohin |
| 105 von 119 Regierungsvorlagen sagen nichts darüber, was sie übernommen haben; 12 sagen es bei einzelnen Bestimmungen, 2 erwähnen die Begutachtung nur, keine sagt es im Ganzen | `/zahlen` (`shared/data/bedingungen.json`) |
| 5 Länder mit eigenen Gesetzesentwürfen zur Richtlinie (EU) 2024/1499 über Gleichbehandlungsstellen: Burgenland, Kärnten, Oberösterreich, Salzburg, Steiermark | der Monitor, `/api/eu-recht/akte/32024L1499`, 23.12.2026: sechs Entwürfe der XXVIII. GP, zwei davon aus der Steiermark. Eine Untergrenze: Niederösterreich und Wien nehmen Entwürfe vom Netz, Tirols ältere sind für Programme gesperrt. |
| 10 von 24 überfälligen EU-Richtlinien sind auch Sache der Länder, Stand 01.07.2026 | Beilage 5 der Anfragebeantwortung 6045/AB (XXVIII. GP) des Bundeskanzlers vom 16.09.2026, gelesen am 23.12.2026: Bei zehn steht „Bundesländer“ unter „Zuständige Stelle“, bei keiner ein einzelnes Land. Es sind 2023/970, 2023/1791, 2023/2413, 2024/1203, 2024/1275, 2024/1499, 2024/1500, 2024/1785, 2024/2749 und 2024/2839. |
| Bundesgesetze der XXVIII. Gesetzgebungsperiode nach ihrem Weg | `/zahlen` |
| Mehr als die Hälfte der Entwürfe hatte höchstens vier Wochen | 97 von 165, `shared/data/bedingungen.json` |
| 264 von 264 Salzburger Regierungsvorlagen mit dem Ergebnis der Begutachtung | `docs/decisions/laender.md`, „Measured figures“; nur Vorlagen, die der Monitor einem Entwurf zuordnen konnte |
| 4.639 Entwürfe des Bundes im RIS | Anwendung `Begut` des RIS, 23.12.2026, Gesetze und Verordnungen |
| Entwürfe und Regierungsvorlagen des Bundes im RIS seit 2004 | Anwendungen `Begut` und `RegV` des RIS, 23.12.2026, jeweils die ältesten Einträge gelesen: Die ersten Entwürfe gingen im Dezember 2003 in Begutachtung, der älteste Beschluss einer Vorlage ist vom 11.03.2003, dicht werden beide ab Anfang 2004 |
| 50 Staaten durchgesehen, feste Stufen in sieben | `mitreden-formate-europa.md`; zwei weitere Staaten kennen sie nur aus zweiter Hand. Die Seite nennt die Zahl nicht, nur „auch nicht anderswo in Europa“. |

## 7. Was offen ist

- **Ein bis zwei Fälle.** Wo oben „an ein bis zwei Fällen gelesen“ steht, kann
  ein weiterer Fall den Stand ändern. Das sind vier Zeilen, alle beim
  Burgenland. Am 23.12.2026 kippte so Niederösterreichs Verweis auf den
  Entwurf: zwei gelesene Vorlagen hatten ihn, von acht fehlte er bei zwei.
- **Tirol.** Was in der Landtagsevidenz steht, wissen wir nicht. Die Seite sagt
  darum „gesperrt“ und nicht „fehlt“.
- **Austausch unter den Ländern.** Ob die Länder ihre Entwürfe einander auf
  anderem Weg schicken, etwa über die Verbindungsstelle der Bundesländer, ist
  nicht geprüft. Die Seite sagt darum nur, was der Konsultationsmechanismus
  vorsieht.
- **Lizenz auf data.gv.at.** Ob die Angabe am Eintrag auch für jedes Dokument
  hinter dem Link gilt, sagt der Eintrag meist nicht.
- **Die Übersicht altert.** Ändert eine Stelle ihre Website, stimmt eine Zeile
  nicht mehr. Wann sie wieder zu lesen ist, steht in `docs/routines.md`.
