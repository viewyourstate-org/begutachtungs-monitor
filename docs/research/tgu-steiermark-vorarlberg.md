# Textgegenüberstellungen der Steiermark und Vorarlbergs lesen

Stand: 03.12.2026. Grundlage: eine Erhebung über zwölf Dokumente am
24.11.2026 (Steiermark 5, Vorarlberg 3, Burgenland 2, Niederösterreich 1 und
2, die nicht mehr abrufbar waren), Zeichen für Zeichen nach Farbe und Linie
ausgezählt, und eine Nachprüfung am 03.12.2026 über die API des Monitors.
Burgenland und Niederösterreich stehen hier nur, soweit sie die Entscheidung
berühren.

**Nachtrag 13.12.2026:** Was unten zu PALLAST als gesperrt, angekündigt
oder offen steht, hat sich am 07.12.2026 erledigt: Der Monitor liest PALLAST
seither über die ReST-Schnittstelle (`docs/decisions/laender.md`,
„Steiermark is read through PALLAST's REST interface"), und deren
Beschreibung nennt weder Lizenz noch Nutzungsbedingungen
(`docs/api-exploration.md`). Offen bleibt, ob sie die Beilagen auch im
Originalformat liefert. Wo der Bau steht:
`umsetzungsplan-tgu-steiermark-vorarlberg.md`, „Stand des Baus".

**Nachtrag 23.12.2026:** Beide Länder werden gelesen. Zur Steiermark stimmt
unten eines nicht: Sie druckt nicht nur die eine Spalte in Farbe. Seit der
XIX. Periode (ab 2025) stehen 29 von 36 Textgegenüberstellungen in zwei
Spalten wie beim Bund; in den fünf Dokumenten der Erhebung war keine davon.
Nachgemessen sind auch die offenen Fragen aus 7: 160 von 214 Entwürfen haben
eine Textgegenüberstellung, und die Schnittstelle liefert nur PDFs.

## 1. Frage

Soll der Monitor die Textgegenüberstellungen der Steiermark und Vorarlbergs
lesen, so wie er die Oberösterreichs, Salzburgs, Tirols, Wiens und Kärntens
liest, und was kostet das? Heute steht auf `/genauigkeit` und `/datenlage`
für beide: „liest der Monitor noch nicht".

## 2. Kurze Antwort

Ja, beide, mit einem gemeinsamen Leser: Beide Länder drucken die
Änderungsverfolgung von Word aus, einspaltig, in denselben Farben (Rot
`#b5082e` für Neues, Blau `#2e97d3` für Gestrichenes). Vorarlberg
unterstreicht und streicht zusätzlich, so wie Tirol; die Steiermark markiert
Neues seit einem Zeitpunkt in der XVII. Gesetzgebungsperiode des Landtags
(2015–2019) nur noch durch die Farbe. Ein Leser, der Farbe und Linie als zwei Zeugen liest, deckt beide
Formen.

Vorarlberg kann sofort gebaut und gemessen werden. Die Steiermark nicht:
PALLAST, das Dokumentensystem des Landtags, weist die Abfragen des Monitors
seit 25.11.2026 ab (HTTP 403). Ein Bot-Filter schützt die Weboberfläche;
der Weg zu den Daten ist eine ReST-Schnittstelle, deren Dokumentation
angekündigt ist (auf Anfrage, 01.12.2026). Der steirische Teil des Lesers wird deshalb an den fünf
schon gesicherten Dokumenten gebaut und erst gezeigt, wenn der Monitor
PALLAST über die Schnittstelle liest und eine Messrunde gelaufen ist.

Entschieden am 03.12.2026: so bauen (Optionen 6.1 A, 6.2 A, 6.3 A).

## 3. Lizenz

| Quelle | Was gezeigt würde | Einordnung | Beleg |
|---|---|---|---|
| Textgegenüberstellung der Steiermärkischen Landesregierung (in PALLAST) | Paragraphen des Entwurfs, gegen RIS und den Entwurf geprüft | freies Werk nach § 7 Abs. 1 UrhG, als Schluss | `docs/research/amtliche-werke-landesdokumente.md`, Tabelle „Angewendet auf den Monitor" |
| „Kunsttext" der Vorarlberger Landesregierung (vorarlberg.at) | wie oben | wie oben | wie oben |
| Geltendes Landesrecht (RIS) | der alte Wortlaut, gegen den geprüft wird | CC BY 4.0 | `/quellen` |

Kein ausdrücklicher Satz einer der beiden Stellen zur Weiterverwendung wurde
gefunden; die Einordnung ist dieselbe, auf der die fünf schon gelesenen
Länder stehen, und sie ruht auf eigenem Schluss (siehe dort, „Was nicht
belegt ist", Punkt 1). Die Seiten beider Quellen nennt `/quellen` schon,
und `/quellen` sagt, dass der Monitor für die Vergleiche die
Textgegenüberstellung liest. Eine neue Art von Seite kommt nicht hinzu.

**Neu zu prüfen:** die ReST-Schnittstelle von PALLAST, sobald ihre
Dokumentation vorliegt. Sie ist eine neue Quelle; ob für sie Bedingungen
gelten, ist nicht belegt.

## 4. Quellen

| Quelle | Adresse | Wie der Monitor sie liest | Stand |
|---|---|---|---|
| PALLAST, Liste der Begutachtungsverfahren | `pallast2.stmk.gv.at/pallast-p/pub/documents?type=BEGUTACHTUNGSVERFAHREN` (XIX. Periode), `/pallast-18-p/`, `/pallast-17-p/` | Weboberfläche, Postbacks (`server/utils/laender/steiermark.ts`) | seit 25.11.2026 gesperrt (Issue #22) |
| PALLAST, ReST-Schnittstelle | angekündigt | – | Dokumentation angekündigt (auf Anfrage, 01.12.2026) |
| vorarlberg.at, „Aktuelle Begutachtungsentwürfe" | `vorarlberg.at/-/aktuelle-begutachtungsverfahren` | HTML (`server/utils/laender/vorarlberg.ts`); die Textgegenüberstellung als „Kunsttext" verlinkt | lesbar |
| vorarlberg.at, Seiten der Gesetzesvorhaben | „Laufende und kürzlich abgeschlossene Gesetzesvorhaben" | nicht gelesen | nennen Privatpersonen; nicht erhoben |

## 5. Befunde

### Wie viele es gibt

- **Vorarlberg:** alle drei laufenden Gesetzesentwürfe haben einen
  Kunsttext (API des Monitors, 03.12.2026). Am 24.11. waren es ebenfalls
  drei von drei; zwei davon sind inzwischen abgelaufen, zwei sind neu. Ältere sind auf der gelesenen Seite nicht mehr zu sehen: Ein
  Entwurf verlässt sie mit dem Ende der Frist. Der Bestand wächst also nur
  mit den laufenden Entwürfen, einige im Monat.
- **Steiermark:** laut Erhebung haben 159 von 212 Entwürfen seit 25.08.2015
  eine Textgegenüberstellung. **Nicht belegt:** Die Zahl stammt aus der
  Erhebung und ist nicht nachgemessen; am 03.12.2026 lieferte die API des
  Monitors wegen der Sperre keinen steirischen Entwurf.

### Die Form

| | Steiermark (ab der XVII. Periode bis heute) | Steiermark (vor dem Wechsel in der XVII.) | Vorarlberg |
|---|---|---|---|
| Spalten | eine | eine | eine |
| Neu | Rot, **ohne Linie** | Rot, unterstrichen | Rot, unterstrichen |
| Gestrichen | Blau (oder ein anderes Blau), durchgestrichen | Rot, durchgestrichen | Blau, durchgestrichen |
| Beleg | Baugesetznovelle 2027, 42 Seiten: 27.740 rote Zeichen ohne Linie, 25.253 blaue gestrichen | ein Dokument der XVII. Periode: 3.044 rot unterstrichen, 1.450 rot gestrichen | drei Dokumente: rot stets unterstrichen, blau stets gestrichen |

Daraus folgt für den Leser:

- **Die Linie entscheidet, wo es eine gibt; die Farbe ist der zweite
  Zeuge**, wie in Tirol (`landTguTirol.ts`): unterstrichen heißt neu,
  durchgestrichen heißt gestrichen, und ein so markiertes Zeichen muss
  farbig sein.
- **Wo es keine Linie gibt, entscheidet die Farbe nur dann, wenn das
  Dokument diese Form hat:** ein Dokument ohne jede Unterstreichung, in dem
  das Gestrichene durchgestrichen ist. Dann ist ein farbiges Zeichen ohne
  Linie neu. In jedem anderen Dokument ist ein farbiges Zeichen ohne Linie
  unsicher, und sein Paragraph wird zurückgehalten.
- **„Farbig" heißt „nicht schwarz", nicht ein bestimmter Farbton:** Die
  Steiermark wechselt das Blau von Dokument zu Dokument (`#2e97d3`,
  `#376e96`), ein Dokument von 2017 markiert beides in Rot.
- **Grün ist ein fremder Entwurf.** Ein Vorarlberger Kunsttext
  (Betreiberpflichten) markiert die Änderungen eines zweiten, getrennt
  laufenden Entwurfs grün (1.305 grüne Zeichen ohne Linie, 893 grün
  gestrichen). Ein Paragraph mit grünen Zeichen wird zurückgehalten, nicht
  gelesen. Allgemein: Ein Dokument mit mehr als zwei Farben neben Schwarz
  wird nur dort gelesen, wo die Farben sich eindeutig zuordnen lassen.

### Was der Leser sonst kennen muss

- **Steiermark, ausgelassener Text,** in drei Formen: das ganze Gesetz fehlt;
  ein Vermerk in eckigen Klammern oder ohne („[§§ 6 bis 13 unverändert]",
  „§§ 29 bis 30 unverändert", „[§ 68 unverändert]"); und eine Aufzählung
  „4. bis 8. …", in der Paragraphen stillschweigend fehlen. Nur die ersten
  beiden sind lesbar; im dritten Fall darf eine Lücke nie als „entfallen"
  gelesen werden.
- **Steiermark, Inhaltsverzeichnis:** Die Baugesetznovelle 2027 beginnt mit
  dem Inhaltsverzeichnis des Gesetzes, die Paragraphen samt Überschrift, ein
  neuer schon rot („§ 2a Gemeindekooperationen"). Es ist kein Text eines
  Paragraphen und muss übersprungen werden.
- **Vorarlberg, Fußnoten in Überschriften:** „§ 22*)" (acht Überschriften
  in den drei Dokumenten). Der vorhandene Leser hat deshalb § 22 in § 21a
  aufgehen lassen.
- **Vorarlberg, Umnummerierung:** „§ 4950", 49 gestrichen, 50
  unterstrichen. Tirols Leser liest dieselbe Form („§ 72 74") schon als
  einen Paragraphen unter neuer Nummer (`TguParagraph.from`).
- **Steiermark, Takt:** PALLAST verträgt eine Abfrage alle 5 bis 10
  Sekunden (auf Anfrage, 01.12.2026). Eine Messrunde über alle steirischen
  Textgegenüberstellungen braucht nach der Erhebung rund 320 Abfragen, bei
  10 Sekunden also knapp eine Stunde, einmal und danach aus dem Cache.

### Was gleich bleibt

Die Regeln für Länder in `docs/decisions/laender.md` gelten unverändert:
Ein Paragraph wird nur gezeigt, wo RIS seinen alten Wortlaut am Tag des
Dokuments bestätigt oder er neu ist; die neue Spalte wird gegen den Entwurf
gehalten (`landTguGuard.ts`, `landTguStrict.ts`); „entfallen" nur, wo der
Entwurf es anordnet.

### Laufende Kosten

Keine neuen. Beide Länder liest der Monitor schon; dazu kommen je Entwurf
ein PDF und die Abfragen bei RIS, die er für die anderen Länder auch stellt.

## 6. Optionen

### 6.1 Reihenfolge

| | Was | Kosten | |
|---|---|---|---|
| **A** | Den Leser jetzt mit Vorarlberg bauen und messen; die fünf gesicherten steirischen Dokumente als Testfälle. Die Steiermark wird erst gezeigt, wenn PALLAST über die Schnittstelle gelesen wird und eine Messrunde gelaufen ist. | ein Arbeitspaket jetzt (mittel), ein kleineres nach der Schnittstelle | **empfohlen, entschieden** |
| B | Nur Vorarlberg; die Steiermark später von vorn. | klein jetzt, mehr später: die steirische Form wäre nicht mitgedacht | |
| C | Warten, bis die Schnittstelle da ist. | nichts jetzt; Vorarlberg wartet ohne Grund | |

Die Schnittstelle ändert, wie der Monitor die steirischen Dokumente holt,
nicht, wie er sie liest: Der Leser bekommt die Bytes des PDF übergeben
(`BytesReader` in `landTguService.ts`). Die eine Ausnahme: Liefert die
Schnittstelle die Beilagen auch im Originalformat (Word mit
Änderungsverfolgung), braucht die Steiermark die Farbe nicht. Vorarlberg
braucht sie weiterhin.

### 6.2 Wo diese Recherche steht

| | Was | |
|---|---|---|
| **A** | Diese Notiz, verlinkt aus `laender-luecken.md`, Abschnitt 3 | **entschieden** |
| B | `laender-luecken.md` selbst erweitern: Sie handelt davon, was die Länder veröffentlichen, nicht davon, wie der Monitor es liest | |

### 6.3 Vorarlbergs Seiten der Gesetzesvorhaben

| | Was | Kosten | |
|---|---|---|---|
| **A** | Bei den laufenden Entwürfen bleiben | keine | **entschieden** |
| B | Die Seiten lesen, um die Kunsttexte vergangener Entwürfe zu bekommen | sie nennen Stellungnahmen von Privatpersonen: Datenschutzfilter, Prüfung mit `pnpm audit:classifier`, ein eigenes Paket | |
| C | Nur die Kunsttexte von dort holen, sonst nichts lesen | die Seite muss trotzdem gelesen werden, um sie zu finden; dieselbe Frage | |

## 7. Offene Fragen

- Welche Form die übrigen rund 154 steirischen Textgegenüberstellungen
  haben. Erst über die Schnittstelle zu messen.
- Ob die Schnittstelle die Beilagen auch im Originalformat liefert (gefragt).
- Ob für die Schnittstelle Bedingungen gelten.
- Ob Vorarlbergs Form über die drei gesehenen Dokumente hinaus hält.

## 8. Nicht geprüft

- `compareTgu`, die Prüfung gegen RIS und gegen den Entwurf liefen für
  keines der Dokumente durchgehend; die Ausgabe der vorhandenen Leser wurde
  an wenigen Paragraphen mit freiem Auge gelesen.
- Die Zahl 159 von 212 (siehe 5).
- Ob die Steiermark vor der XVII. Periode Textgegenüberstellungen in
  PALLAST führt: Der Monitor liest PALLAST erst ab Juni 2015.
