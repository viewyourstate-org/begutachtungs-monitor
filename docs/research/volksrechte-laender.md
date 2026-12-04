# Volksrechte der Länder: wie man sie ausübt, wo sie stehen, wie oft

**04.12.2026.** Gelesen nur im RIS (OGD-Schnittstelle `data.bka.gv.at`
und die konsolidierten Fassungen auf `ris.bka.gv.at`), keine Seite eines
Landes. Nachbardokumente: `wege-zu-einer-rechtsnorm.md` (Abschnitt
„Länder": Schwellen, Auslöser und Folgen je Landesverfassung, hier nicht
wiederholt), `landtagsregister.md` (welche Typen die Landtagsregister
führen), `petitionen-laender-und-eu.md` (die Petitionen an die Landtage).

## 1. Frage

`/datenlage` sagt unter „Länder · Petition an den Landtag":
„Volksbegehren, Bürgerinitiativen und andere Instrumente der Länder sind
hier nicht erhoben." `/wege` führt das Volksbegehren im Land, die
Initiative von Gemeinden oder Bürgerinnen und Bürgern und das Landesgesetz
mit Volksabstimmung als Zeilen mit dem Grund „Quellen nicht geprüft", und
unter „Nicht im Monitor" Volksbefragung, Petition und Bürgerrat mit „Quellen
je Land, erst teils geprüft". Was davon lässt sich mit Belegen sagen:

- Wie unterstützt man ein Volksbegehren oder eine Initiative: auf Papier
  oder online?
- Wo muss ein Land die Einleitung und das Ergebnis veröffentlichen?
- Wie oft kommen die Instrumente vor?

Was die Verfassungen vorsehen (Schwellen, wer auslöst, was folgt), steht
schon in `wege-zu-einer-rechtsnorm.md`; diese Durchsicht ergänzt die
Ausführungsgesetze.

## 2. Kurze Antwort

- **Online unterstützen** kann man ein Landesvolksbegehren nur in
  **Kärnten** (K-VbegG 2023) und **Niederösterreich** (NÖ VVVG, seit 2018),
  über das Zentrale Wählerregister mit elektronischem Identitätsnachweis
  (§ 4 E-GovG). In den sieben anderen Ländern unterschreibt man auf Papier,
  in der Regel im Gemeindeamt oder mit Bestätigung der Gemeinde (in Wien:
  des Magistrats).
- **Veröffentlicht** wird fast nirgends dort, wo ein Programm lesen kann.
  Nur **Tirol** verlangt das Ergebnis eines Volksbegehrens im
  Landesgesetzblatt, die **Steiermark** die Anordnung der Eintragung,
  **Oberösterreich** die Anordnung einer Bürger-Befragung oder
  -Abstimmung. Sonst: Landesamtsblatt (Burgenland), Kärntner Landeszeitung
  und Internet, Amtstafel und Homepage (Niederösterreich), Amtstafel, Presse
  und Rundfunk (Steiermark), Amtsblatt für das Land Vorarlberg, Amtliche
  Linzer Zeitung (Oberösterreich), Bescheid an die Einbringer (Salzburg).
- **Wie oft:** Im authentischen Landesgesetzblatt im RIS (je Land ab 2014
  bis 2018) steht kein einziges Landesvolksbegehren und keine
  Volksabstimmung auf Landesebene, aber fünf Volksbefragungen, die eine
  Landesregierung angeordnet hat (Steiermark 2019, Tirol 2017, Burgenland
  2021 für einen Bezirk, Kärnten 2024, Salzburg 2024). Daraus folgt mit
  Beleg nur: In **Tirol** (seit 07/2014) ist kein Volksbegehren bis zum
  Ergebnis gekommen, in der **Steiermark** (seit 06/2014) keines bis zur
  Eintragung, in **Oberösterreich** (seit 04/2015) keine Bürger-Befragung
  und keine Bürger-Abstimmung. Für die anderen Länder sagt das
  Landesgesetzblatt nichts, weil ihr Recht es dort nicht verlangt.
- **Empfehlung:** nicht verfolgen; die zwei Sätze auf `/datenlage` und die
  Gründe auf `/wege` mit diesen Befunden ersetzen; als nächsten Schritt die
  Unterschiede als Abschnitt „Volksrechte der Länder" auf `/rechtslage`
  zeigen, in neutralen Spalten.

## 3. Lizenz

| Quelle | Lizenz | Beleg |
|---|---|---|
| RIS, Landesrecht konsolidiert und authentisches Landesgesetzblatt | CC BY 4.0 | wie `/quellen` sagt; die Texte selbst sind freie Werke nach § 7 UrhG (`amtliche-werke-landesdokumente.md`); heute nicht neu gelesen |
| Landesamtsblatt Burgenland, Kärntner Landeszeitung, Amtsblatt für das Land Vorarlberg, Amtliche Linzer Zeitung | nicht geprüft | nicht abgerufen |
| Amtstafeln, Homepages der Länder | nicht geprüft | nicht abgerufen |

Für die Empfehlung genügt das RIS: Sie zeigt Recht, keine Ereignisse.

## 4. Quellen

Abgerufen am 04.12.2026 über `scripts/lib/http.ts`, eine Anfrage pro
Sekunde, 66 Anfragen insgesamt.

| Was | Abfrage | Ergebnis |
|---|---|---|
| Landesgesetzblatt je Land | `Landesrecht?Applikation=LgblAuth&Bundesland_SucheIn<Land>=true&Suchworte=<Wort>`, Wörter Volksbegehren, Volksabstimmung, Volksbefragung, Bürgerinitiative | 36 Abfragen; Treffer je Land 0 bis 25 |
| Geltendes Recht je Land | `Landesrecht?Applikation=LrKons&…&Suchworte=Volksbegehren&Fassung.FassungVom=2026-12-04` | das Ausführungsgesetz je Land (unten) |
| Die Gesetze im Ganzen | `ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Lr<Land>&Gesetzesnummer=…` | neun Gesetze, Fassung vom 04.12.2026 |

| Land | Gesetz | Gesetzesnummer |
|---|---|---|
| Burgenland | Burgenländisches Volksbegehrensgesetz | 10000147 |
| Kärnten | Kärntner Volksbegehrensgesetz 2023 – K-VbegG 2023 | 20000574 |
| Niederösterreich | NÖ Volksbegehrens-, Volksabstimmungs- und Volksbefragungsgesetz (NÖ VVVG) | 20001187 |
| Oberösterreich | Oö. Bürgerinnen- und Bürgerrechtegesetz | 20000152 |
| Salzburg | Salzburger Volksabstimmungs- und Volksbegehrengesetz | 10000485 |
| Steiermark | Steiermärkisches Volksrechtegesetz | 20000542 |
| Tirol | Tiroler Volksrechtegesetz | 10000117 |
| Vorarlberg | Landes-Volksabstimmungsgesetz (regelt auch Volksbegehren) | 20000076 |
| Wien | Wiener Volksbegehrensgesetz | 20000328 |

## 5. Befunde

### Wie man ein Volksbegehren (Oberösterreich: eine Bürgerinitiative) unterstützt

| Land | Unterstützung | Beleg |
|---|---|---|
| Burgenland | eigenhändig in Antragslisten, mit Bestätigung der Gemeinde; dann Eintragungslisten bei den Eintragungsbehörden | § 4 Abs. 1, 2; § 6 |
| Kärnten | online („in Form eines elektronischen Nachweises der eindeutigen Identität … über eine von der Landesregierung zur Verfügung gestellte Anwendung") oder bei der Gemeinde | § 6, § 8 Abs. 4, § 9 |
| Niederösterreich | online über das Zentrale Wählerregister oder bei der Gemeinde | § 9, § 10 Abs. 8, § 12 Abs. 1 |
| Oberösterreich | Unterschrift in Unterstützungslisten mit Wahlrechtsbestätigung der Gemeinde; „Jede Gemeinde hat … die ordnungsgemäße Eintragung in die Unterstützungslisten beim Gemeindeamt zu ermöglichen" | §§ 4–6 |
| Salzburg | Unterstützungserklärungen von 10.000 Antragsberechtigten | § 18 Abs. 3 |
| Steiermark | eigenhändig in Antragslisten; dann „in die Eintragungslisten jener Gemeinde …, in deren Wählerevidenz er aufscheint" | § 17 Abs. 1; § 23 Abs. 1 |
| Tirol | Unterstützungserklärung mit Stimmrechtsbestätigung, dann Eintragung in der Gemeinde | Inhaltsverzeichnis; § 6 (Eintragungszeitraum) |
| Vorarlberg | Eintragungsformular, auch von der Homepage des Landes; „Die Eintragung kann im Gemeindeamt …, aber auch an jedem anderen Ort erfolgen"; daneben das Volksbegehren auf Antrag von zehn Gemeinden | § 11 Abs. 3, § 12, § 13; §§ 19–21 |
| Wien | Volksbegehrenserklärung mit Bestätigung des Magistrats über die Eintragung in der Wählerevidenz | § 7 |

### Wo veröffentlicht wird

| Land | Einleitung oder Zulassung | Ergebnis | im Landesgesetzblatt? |
|---|---|---|---|
| Burgenland | Landesamtsblatt (§ 5 Abs. 3) | Landesamtsblatt (§ 19 Abs. 2, 3) | nein |
| Kärnten | Kärntner Landeszeitung und Internet (§ 7 Abs. 3) | Landeszeitung und Homepage des Landes (§ 15 Abs. 3) | nein |
| Niederösterreich | Amtstafel des Amtes der Landesregierung und Homepage (§ 10 Abs. 7) | Amtstafel des Amtes der Landesregierung und Homepage (§ 19 Abs. 3) | nein |
| Oberösterreich | Bescheid, Amtstafel (§ 7 Abs. 3) | Behandlung im Landtag: Amtliche Linzer Zeitung (§ 9 Abs. 2); Befragung, Abstimmung: Anordnung im Landesgesetzblatt, Ergebnis an der Amtstafel | nur die Anordnung von Befragung und Abstimmung |
| Salzburg | Bescheid der Landeswahlbehörde (§ 19 Abs. 2) | kein eigenes; ein Volksbegehren führt zur Volksabstimmung, deren Ergebnis an der Amtstafel der Landesregierung und in der Salzburger Landes-Zeitung steht (§ 16 Abs. 1) | nicht belegt |
| Steiermark | Amtstafel der Landesregierung | Amtstafel, Presse und Rundfunk (§ 33 Abs. 3) | die Verordnung, die die Eintragung anordnet: „im Landesgesetzblatt kundzumachen" (§ 19 Abs. 3) |
| Tirol | Eintragungszeitraum „durch Kundmachung" (§ 6 Abs. 1) | „Die Landesregierung hat das Ergebnis des Volksbegehrens unverzüglich durch Kundmachung im Landesgesetzblatt zu verlautbaren." (§ 18 Abs. 3) | ja |
| Vorarlberg | Bürgermeister, Gemeinde | Amtsblatt für das Land Vorarlberg (§ 15 Abs. 2, § 21 Abs. 2) | nein |
| Wien | Antrag beim Magistrat (§ 3), keine Verlautbarung genannt | nicht geregelt: der Magistrat legt den Antrag der Landesregierung vor (§ 10) oder weist ihn mit Bescheid ab (§ 11) | nicht belegt |

### Was das Landesgesetzblatt seit 2014 zeigt

Authentisches Landesgesetzblatt im RIS, frühester Treffer der Abfragen je
Land: Steiermark 30.06.2014, Tirol 03.07.2014, Niederösterreich 05.01.2015,
Oberösterreich 29.04.2015, Kärnten 12.06.2015, Burgenland 14.07.2015,
Salzburg 21.08.2015, Wien 19.04.2016, Vorarlberg 09.05.2018 (der früheste
Treffer, nicht der Beginn des Landesgesetzblatts im RIS; nicht gemessen).

Anordnungen und Ergebnisse auf Landesebene:

| Land | Kundmachung |
|---|---|
| Tirol | LGBl. Nr. 72/2017, Ausschreibung einer Volksbefragung; LGBl. Nr. 103/2017, endgültiges Ergebnis der Volksbefragung Olympia 2026 |
| Steiermark | LGBl. Nr. 5/2019, Anordnung einer Volksbefragung |
| Burgenland | LGBl. Nr. 20/2021, Anordnung einer Volksbefragung im Bezirk Güssing |
| Kärnten | LGBl. Nr. 79/2024, Ausschreibung einer Volksbefragung; LGBl. Nr. 97/2025, Ausspruch des Verfassungsgerichtshofes zu einer Verordnung (Titel gekürzt im Treffer; nicht gelesen, ob er diese Volksbefragung betrifft) |
| Salzburg | LGBl. Nr. 75/2024, Ausschreibung einer Volksbefragung |

Kein Landesvolksbegehren, keine Volksabstimmung auf Landesebene, keine
Bürgerinitiative. Älter und außerhalb des authentischen Blatts: Tirol,
LGBl. Nr. 14/2009, „Kundmachung … über das Ergebnis des Volksbegehrens
‚Mehr Mitsprache für die Tiroler Bevölkerung in ihrer Heimatgemeinde'"
(aus Landesrecht konsolidiert).

### Was die Landtagsregister führen

Aus `landtagsregister.md`, nicht neu gelesen: Kein gelesenes Register
führt einen Typ für Volksbegehren, Bürgerinitiative oder Volksbefragung,
außer Niederösterreich („ILGV", Suche ohne Treffer). Tirols Register
wurde nicht gelesen (`robots.txt`), Burgenland und Kärnten nicht nach
Volksbegehren durchsucht.

## 6. Optionen

### A. Was `/datenlage` und `/wege` sagen

1. **So lassen.** Kosten: keine. Der Satz „nicht erhoben" stimmt nicht
   mehr, seit diese Durchsicht vorliegt.
2. **Mit den Befunden ersetzen.** Kosten: eine Stunde, ohne neue Quelle.
   Vorschläge:
   - `/datenlage`, Note unter „Länder · Petition an den Landtag", durch
     `gapDe('outOfScope', …)`: „Nicht im Monitor: Volksbegehren,
     Volksbefragungen und andere Instrumente der Länder. Kein gelesenes
     Landtagsregister führt sie als eigene Art, und die meisten Länder
     veröffentlichen sie im Amtsblatt, in der Landeszeitung oder an der
     Amtstafel."
   - `/wege`, Zeilen „Volksbegehren im Land" und „Initiative von Gemeinden
     oder Bürgerinnen und Bürgern": „meist nur in Amtsblatt oder
     Landeszeitung veröffentlicht" statt „Quellen nicht geprüft".
   - `/wege`, „Landesgesetz mit Volksabstimmung": bleibt „Quellen nicht
     geprüft": Wo die Anordnung stehen muss, ist nicht in jedem Land
     gelesen.
   - `/wege`, „Nicht im Monitor", Volksbefragung, Petition, Bürgerrat:
     „Volksbefragungen selten (fünf im Landesgesetzblatt des RIS);
     Petitionen erst teils, Bürgerrat nicht geprüft" (im Bau berichtigt:
     „seit 2017 fünf angeordnet" zählte über die gelesene Quelle hinaus,
     und der Bürgerrat ist nicht gelesen; bei der Durchsicht des Zweigs
     berichtigt: „seit 2014" reichte über die frühesten Treffer hinaus,
     die je Land zwischen 2014 und 2018 liegen).
3. **Die Zeilen der Länder auf `/wege` streichen.** Kosten: gering. Nimmt
   Leserinnen und Lesern Wege, die es gibt; widerspricht „Die Grafik zeigt
   jeden Weg, den es gibt" (`docs/decisions/routes.md`).

**Empfehlung: 2.**

### B. Die Unterschiede zeigen

1. **Nichts Neues.** Die Unterschiede bleiben in diesem Memo.
2. **Abschnitt „Volksrechte der Länder" auf `/rechtslage`**, je Land eine
   Zeile, Spalten: Grundlage, wer auslöst, Schwelle, wie man unterstützt
   (Papier oder online), was folgt, wo veröffentlicht. Die Seite zeigt
   schon, was das Recht für die Begutachtung verlangt, je Land, ohne
   Wertung; dieselbe Art passt. Kosten: etwa eine Sitzung Bau; laufend:
   eine Novelle eines der neun Gesetze macht eine Zeile alt (Kärnten
   änderte sein Gesetz zuletzt mit LGBl. Nr. 65/2026). Der Monitor liest
   Novellen im Landesgesetzblatt schon (`landLawChanges.ts`); ob er eine
   Änderung dieser Gesetze melden kann, ist nicht geprüft.
3. **Eine eigene Seite „Volksrechte".** Kosten: höher (Navigation, ein
   Ort mehr für dieselben Fakten); bringt gegenüber 2. nichts.

**Empfehlung: 2.** Zugleich die Vorlage für ein zweites Land: dieselben
Spalten tragen auch die Volksrechte der deutschen Länder.

### C. Die Instrumente verfolgen

1. **Nicht verfolgen.** Kosten: keine.
2. **Nur die Kundmachungen im Landesgesetzblatt zählen** (Volksbefragungen,
   Tirols Volksbegehren, die Anordnungen in der Steiermark und
   Oberösterreich). Kosten: gering, die Quelle ist gelesen; Nutzen gering:
   fünf Fälle in zehn Jahren, und für sechs Länder sagt das Blatt nichts.
3. **Amtsblätter und Landeszeitungen lesen.** Kosten: vier neue Quellen,
   Lizenzen ungeprüft, jede eine Reparaturpflicht; für eine Handvoll Fälle.

**Empfehlung: 1.** Es gibt keine Liste zu verfolgen.

### Entscheidungen (04.12.2026)

Der Betreiber hat entschieden: A2 (die Sätze auf `/datenlage` und `/wege`
mit den Befunden ersetzen), B2 (Abschnitt „Volksrechte der Länder" auf
`/rechtslage`), C1 (nicht verfolgen).

## 7. Offene Fragen

- Ob Kärntens LGBl. Nr. 97/2025 die Volksbefragung von 2024 betrifft.
- Wo jedes Land die Anordnung einer Volksabstimmung kundmacht. (Wo
  Salzburg, Wien und Niederösterreich das Ergebnis eines Volksbegehrens
  veröffentlichen, ist seit der Durchsicht des Zweigs am 04.12.2026 gelesen,
  in der Tabelle oben.)
- Der Bürgerrat Vorarlbergs: Die Richtlinie steht nicht im RIS; ihr Text
  ist nicht gelesen.
- Die Volksbefragungsgesetze der Länder (Burgenland, Salzburg, Vorarlberg
  u. a. haben eigene oder gemeinsame) sind nicht im Ganzen gelesen.

## 8. Nicht geprüft

- Die Lizenz der Amtsblätter, Landeszeitungen und Landesseiten.
- Ob in den Amtsblättern seit 2014 Landesvolksbegehren stehen.
- Der Beginn des authentischen Landesgesetzblatts im RIS je Land (die
  Daten oben sind die frühesten Treffer dieser Abfragen).
- Die Initiativen der Steiermark (Initiativrecht, Kontrollinitiative) im
  Einzelnen; das Volksrechtegesetz regelt sie mit, gelesen sind nur die
  Stellen zu Unterstützung und Veröffentlichung.
