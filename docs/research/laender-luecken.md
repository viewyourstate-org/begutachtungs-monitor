# Länder: wo die Lücken sind, und was sie schließen würde

**Gemessen vom 22. bis 30.10.2026,** als die Länder angebunden wurden; spätere
Nachträge tragen ihr Datum. Offen ist, was unter „Ziel" steht: Das kann nur
das Land. Was es veröffentlicht und was der Monitor davon heute liest, je Land
und Schritt: `shared/utils/datenlage.ts`; was für einen Entwurf insgesamt
gewünscht ist: `/vision`.

Die Frage: Wie weit lässt sich ein Landesentwurf auf denselben Ebenen
verfolgen wie ein Ministerialentwurf des Bundes, und was fehlt bei den
Ländern, damit es geht? Kärntens Entwürfe (seit 24.12.2026) und Tirols
Gesetzesentwürfe (seit 26.12.2026) liest der Monitor nicht mehr
(`docs/decisions/foundations.md`); ihre Zahlen sind der Stand davor.

## Gemessen beim Anbinden: fünf Länder

| Was | Oberösterreich | Salzburg | Wien | Kärnten | Tirol |
|---|---|---|---|---|---|
| Abgeschlossene Entwürfe | seit 2020 (Gesetze) | seit 2004 | höchstens 1 Jahr | seit 2021 | keine; die Liste hält einen Entwurf nur Wochen |
| Textgegenüberstellung | 73 von 90 Gesetzesentwürfen | 151 von 357 Gesetzesentwürfen seit Mitte 2014 | in der Entwurfs-PDF | 121 von 138 Entwürfen; rechts stehen die Anweisungen der Novelle, nicht die neue Fassung | bei 10 Entwürfen |
| Allgemeiner Teil der Erläuterungen | 89 von 90 | 119 von 120 (ab 2018) | ja | ja (2 geprüft) | ja (2 geprüft) |
| Begründung am geänderten § | 88 % | 65 % | ja | nicht gemessen | nicht gemessen |
| Entwurf → Regierungsvorlage | der Landtag nennt sie | über das RIS, erst nach der Kundmachung | nein | über die Geschäftszahl: 108 von 135 | dieselbe Zahl im Landtag |
| Landtagsbeschluss | mit Abstimmung | aus dem Bericht | nein | Datum der Sitzung: 98 von 135 | Datum; Abstimmung nur im Ausschuss |
| Entwurf → Kundmachung | der Landtag nennt sie | aus dem Text entschieden: 248 Gesetze, 346 Verordnungen | nein | über das Beschlussdatum: 89 von 98 | der Landtag nennt sie |

Was die Textgegenüberstellungen heute hergeben, misst jede Runde neu
(`/genauigkeit`).

## Die Lücken, nach Ursache

### 1. Der Entwurf verschwindet (Wien) — die schwerste Lücke

Wien nimmt einen Entwurf mit dem Beschluss des Landtags vom Netz, höchstens
nach einem Jahr; die PDFs geben danach 404 (gemessen: sechs von sieben
geprüften älteren Nummern). Damit ist für Wien unmöglich, was beim Bund der
Kern ist: was aus dem Entwurf geworden ist. Dasselbe gilt für
Niederösterreich, das einen Entwurf mit dem Ende seiner Frist vom Netz nimmt.

**Ziel:** Begutachtungsentwürfe bleiben dauerhaft online, wie in
Oberösterreich und Salzburg. Kein Aufwand, sofort wirksam, für jeden Leser,
nicht nur für den Monitor.

### 2. Keine Verknüpfung Entwurf → Vorlage → Gesetz (Salzburg, Wien)

Oberösterreichs Landtag verzeichnet jeden Schritt bis zur Kundmachung. In
Salzburg und Wien steht nirgends, welche Regierungsvorlage und welches
Landesgesetzblatt aus einem Entwurf wurde. Der Monitor schließt es aus dem
Text: für Salzburg über die Regierungsvorlage, die das RIS mit dem
Landesgesetzblatt verknüpft (374 seit 2015). Das ist verlässlich, geht aber
erst nach der Kundmachung und nur, wo es eine Regierungsvorlage gibt; Gesetze
aus einem Antrag im Landtag fallen heraus (22 allein in 2022 und 2024). Die
Titelsuche allein irrt rund zwei Mal in hundert.

In der Gegenrichtung gibt es den Verweis in Salzburg vereinzelt: Sechs
gespeicherte Regierungsvorlagen der XVII. GP nennen die Adresse der
Stellungnahmen, und die trägt die Nummer des Entwurfs
(`datenlage-pruefung.md`, „Nachprüfung 23.12.2026"). Der Monitor liest sie
nicht.

**Ziel:** Der Registereintrag eines Begutachtungsentwurfs nennt, was aus ihm
wurde: die Nummer der Regierungsvorlage oder Beilage, später das
Landesgesetzblatt. Salzburg führt das Register ohnehin je Entwurf.

### 3. Textgegenüberstellung fehlt oder ist uneinheitlich

Der Bund hat sie seit dem Rundschreiben 2002 zweispaltig und verpflichtend.
Oberösterreich legt sie meist bei, aber einspaltig mit Unter- und
Durchstreichung, die nur über die Lage der Linien zu lesen ist; Salzburg bei
42 % der Gesetzesentwürfe, zweispaltig; Wien in der Entwurfs-PDF, zweispaltig;
Kärnten druckt die Anweisungen der Novelle statt des neuen Textes. Wo sie
fehlt, gibt es kein „Was ändert der Entwurf?".

**Ziel:** Eine Textgegenüberstellung zu jedem ändernden Entwurf, zweispaltig
nach der Vorlage des Bundes, als eigenes Dokument.

### 4. Nur PDF

Alle fünf veröffentlichen Entwürfe nur als PDF. Alles, was der Monitor zeigt,
ist aus Seitengeometrie zurückgelesen (Spalten, Linien, Kopfzeilen,
Silbentrennung) und gegen das RIS geprüft; daher die zurückgehaltenen §§.

**Ziel:** Entwürfe zusätzlich in einem Textformat (HTML/XML), oder im RIS, wo
der Bund seine Begutachtungsentwürfe schon hat.

### 5. Verordnungen (Oberösterreich)

Oberösterreichs Register nennt bei Verordnungsentwürfen kein Beginndatum
und nichts danach; der Landtag ist nicht befasst. Ohne Datum lässt sich die
Kundmachung nicht entscheiden (der eine Fund der Titelsuche — ein Entwurf
von 2020 gegen ein Landesgesetzblatt von 2024 — wird nicht verglichen).
Stand 26.12.2026: Aus dem Archiv seit 2017 findet die Titelsuche für 112 der
134 Entwürfe mit Frist das Landesgesetzblatt; es wird gezeigt, aber weiter
nicht verglichen.

Was im Archiv sonst fehlt (gelesen am 26.12.2026):

- **14 der 148 Entwürfe nennen auch keine Frist** (2017 und 2018). Sie stehen
  in keinem Zeitraum, und nach ihrem Landesgesetzblatt kann der Monitor nicht
  suchen.
- **Überschriebene Dateien:** Das Land legt ein neues Dokument unter einem
  schon vergebenen Dateinamen ab. Bei drei Entwürfen öffnet der Link deshalb
  heute ein Dokument zu einem anderen Entwurf; einmal ist es der Entwurf
  selbst, zweimal sind es die Erläuterungen. Der frühere Text ist beim Land
  nicht mehr zu bekommen.
- **Nicht jeder abgeschlossene Entwurf kommt ins Archiv:** Der Entwurf der
  Oö. Fischereiverordnung (Frist 16.04.2024) stand am 22.10.2026 auf der
  Liste der laufenden und steht heute weder dort noch im Archiv.

**Ziel:** Beginn und Frist bei jedem Entwurf, nach der Kundmachung das
Landesgesetzblatt im Registereintrag, und für jedes Dokument eine Adresse, die
ihm bleibt.

### 6. Stellungnahmen

Kein Land zählt die eingelangten Stellungnahmen öffentlich; jedes
veröffentlicht nur einen Teil, nach eigenen Regeln (Salzburg und
Oberösterreich bei Privatpersonen nur mit Zustimmung). Für die
Rechenschaftsebene, was aus der Eingabe wurde, fehlt damit schon der
Ausgangspunkt.

**Ziel:** Die Zahl der eingelangten Stellungnahmen, und die Stellungnahmen
von Organisationen vollständig; Namen von Privatpersonen nicht.

### 6a. Kärnten: abgeschlossene Begutachtungen ohne Datum

Die Archivseiten nennen keinen Beginn, das Ende der Frist nur für 2021. Ein
Entwurf ohne Regierungsvorlage gehört deshalb in keinen Zeitraum (27 von
135).

**Ziel:** Beginn und Ende der Frist bleiben im Archiveintrag stehen.

### 6b. Kärnten: ein Akt pro Gesetz, über Jahre

Die Geschäftszahl („LG-113253_2025-38") ist der Akt des Gesetzes, nicht der
des Entwurfs: Das Feuerwehrgesetz führt die Begutachtung 2021 und die Novelle
2025 unter 2275/2021. Nach dem Akt allein verknüpft, nahm der Entwurf von 2021
den Beschluss von 2025. Verlässlich ist erst die Stücknummer: Die Vorlage ist
das erste Stück nach dem Entwurf und vor der nächsten Begutachtung desselben
Akts. Das hält, solange das Land fortlaufend zählt. Vor 2022 fehlt in der Zahl
teils das Jahr („LG-1994-6").

**Ziel:** Der Archiveintrag nennt die Zahl der Regierungsvorlage, und die
Beschlussseite verlinkt die Vorlage auch bei älteren Jahrgängen.

### 6c. Tirol: kein Archiv, Dokumente ohne Adresse

Die Liste des Landes hält einen Entwurf nur einige Wochen. Die
Landtagsevidenz führt jeden Gegenstand dauerhaft, ihre Suche ist aber ein
Formular, und die Dokumente haben keine eigene Adresse: Jedes PDF ist die
Antwort auf ein Formular in einer Sitzung. Seit 15.12.2026 erlaubt der Landtag
Programmen den Zugriff ausdrücklich nicht.

**Ziel:** Feste Adressen je Dokument und eine Liste der abgeschlossenen
Begutachtungen; die Landtagsevidenz hat sie als Typ
„Begutachtungsverfahren/Stellungnahmen" schon.

### 6d. Verordnungen: keine Frist, die sich lesen lässt (Kärnten teils, Tirol ganz)

Kärnten nannte bei 12 von 26 Verordnungsentwürfen keinen Tag; bei 9 stand im
Anschreiben „innerhalb von vier Wochen ab Zustellung", eine Frist, die für die
Öffentlichkeit nicht feststeht. Tirol veröffentlicht seine
Verordnungsentwürfe nur im Informationsregister auf data.gv.at, das kein
Fristfeld hat; die Daten in den PDFs sind oft Fristen im Inhalt. Dort stehen
neben den Entwürfen der Landesregierung (16 am 24.10.2026) auch 158
Verkehrsverordnungen der Bezirkshauptmannschaften, die der Monitor nicht
führt. Ohne Frist kann er nicht sagen, ob ein Entwurf offen ist, und
„abgeschlossen" wäre geraten.

**Ziel:** Ein Fristfeld (Datum) in jedem Registereintrag einer Begutachtung,
die kleinste aller Bitten.

### 7. Sonst

- **Regierungsvorlage ohne Datum (Salzburg):** Das RIS nennt ihre Nummer,
  nicht ihr Einlangen. Es steht im Landtagssystem (LPI).
- **Ausschussbericht ohne Gesetzestext (Salzburg):** Was der Ausschuss
  änderte, steht nur im Gesetz, vermischt mit der Bearbeitung für die
  Kundmachung.
- **Kein Beginndatum:** Burgenland, Niederösterreich und Vorarlberg nennen nur
  das Ende der Frist.
- **Lizenz:** Unter welchen Bedingungen Entwürfe und Erläuterungen
  weiterverwendet werden dürfen, sagt kaum ein Land eindeutig; Wien stellt
  seine Seiten unter CC BY 4.0, ohne zu sagen, ob das für die verlinkten PDFs
  gilt. Stand je Land: `landtagsregister.md` („Weiterverwendung") und
  `docs/decisions/legal.md`.
- **Angekündigte Entwürfe:** wie beim Bund keine Quelle.

## Die erste Vermessung, vor dem Bau (22.10.2026)

Bevor ein Land angebunden war, wurden die Seiten aller neun mit denselben
Fragen abgerufen. Was daraus über die einzelnen Länder hinaus gilt:

- **Das RIS führt keine Begutachtung für Landesrecht.** Die Schnittstelle
  kennt für Landesrecht nur das konsolidierte Recht und die Gesetzblätter
  (`LrKons`, `LgblAuth`, `Lgbl`, `LgblNO`, `Vbl`). Der Anfang der Kette liegt
  deshalb bei neun verschiedenen Seiten der Länder.
- **Das Ende der Kette ist einheitlich im RIS, für alle neun:** authentische
  Landesgesetzblätter und konsolidiertes Landesrecht, über dieselbe
  Schnittstelle wie beim Bund. Geltende Fassung und Kundmachung brauchen
  keine eigene Quelle je Land.
- **Neun Länder, neun Techniken:** eine eigene Anwendung (Salzburg), eine
  statische Seite (Wien), IBM Domino (Burgenland), Liferay mit einer von Hand
  gepflegten Seite (Vorarlberg), ein Landtagssystem in JSP (Oberösterreich),
  ein CMS mit zwei getrennten Orten für Gesetze und Verordnungen (Kärnten),
  TYPO3 und eine JSF-Anwendung des Landtags (Tirol), PALLAST (Steiermark).
  Niederösterreichs Seite war an dem Tag nicht erreichbar. Jede Quelle ist
  eine eigene, die bei einem Relaunch bricht.
- **Das Informationsregister auf data.gv.at ist eine Teilquelle, kein
  Ersatz:** 134 Treffer zu „Begutachtung", davon 90 der Stadt Wien
  (überwiegend ihre eigenen Stellungnahmen zu Entwürfen des Bundes), 20 des
  Landes Tirol (Verordnungsentwürfe mit PDF), 9 aus Kärnten, 2 aus
  Vorarlberg. Titel, Datum und Link sind strukturiert, die Frist steht nur im
  Text.
- **Stellungnahmen** veröffentlichten sieben der acht erreichbaren Länder.

## Was am meisten schließen würde — nach Hebel und Kosten für das Land

1. **Wien: Entwürfe online lassen.** Null Aufwand, schließt die größte Lücke.
2. **Salzburg und Wien: Der Registereintrag nennt Vorlage und
   Landesgesetzblatt.** Eine Zeile je Entwurf; macht „was wurde daraus" für
   jeden lesbar.
3. **Alle: Textgegenüberstellung zu jedem ändernden Entwurf, zweispaltig wie
   beim Bund.** Für Salzburg der größte Schritt (42 %).
4. **Alle: Zahl der Stellungnahmen und vollständige Veröffentlichung der
   Stellungnahmen von Organisationen.**
5. **Oberösterreich: Verordnungsentwürfe mit Beginndatum und Kundmachung.**
6. **Alle: Lizenzhinweis für Entwürfe und Erläuterungen.**
7. **Längerfristig: Begutachtungsentwürfe der Länder im RIS,** wie die des
   Bundes; das löst 1, 2 und 4 zugleich.

Anknüpfungspunkte: Oberösterreich als Beispiel, dass es geht (der Landtag
verzeichnet jeden Schritt); Salzburg als Beispiel für das lange Register; der
Bund (Rundschreiben 2002) als Maßstab für die Textgegenüberstellung.
