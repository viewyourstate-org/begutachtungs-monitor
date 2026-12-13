# Volksbegehren: Was das Innenministerium veröffentlicht

**Stand: 13.12.2026.** Setzt `volksbegehren-eintragung.md` fort (dort
§ 6, offener Punkt 2, und § 7, „Ob das Innenministerium die Tabelle zur
Weiterverwendung freigibt"). Gemessen an Seiten des Bundesministeriums für
Inneres (BMI), je einmal abgerufen am 13.12.2026 über `scripts/lib/http.ts`
und lokal ausgewertet; dazu das Volksbegehrengesetz 2018 aus dem RIS und
die 58 Volksbegehren-Zeilen, die der Monitor für die
Gesetzgebungsperioden XXII bis XXVIII liest (`/api/anliegen?gp=…` des
lokalen Servers).

## 1. Frage

`/datenlage` führt für Volksbegehren in der Zeile „Unterstützung" den
Monitor als „teilweise": Er zeigt die Summe der gültigen Eintragungen aus
der Beilage des Nationalrats, den Eintragungszeitraum führt nur das
Innenministerium. Was veröffentlicht das Ministerium je Volksbegehren, in
welcher Form, unter welchen Bedingungen, und wie ließe sich ein Eintrag
dort dem Volksbegehren zuordnen, das der Monitor beim Parlament liest?
Welche Wege gibt es, damit die Zelle „alle" sagen kann, und was kosten
sie?

## 2. Kurze Antwort

Das Ministerium veröffentlicht den Eintragungszeitraum in zwei Formen: als
Zeile einer Tabelle aller 114 Volksbegehren seit 1964 und, für jedes seit
1996, auf einer eigenen Seite mit der Entscheidung des Bundesministers,
die das Gesetz zu verlautbaren verlangt (§ 6 Abs. 4 VoBeG 2018): Tag der
Entscheidung, Beginn und Ende des Eintragungszeitraums, Stichtag. Einen
Datensatz auf data.gv.at, eine Schnittstelle oder eine Kennung, die zum
Parlament führt, gibt es nicht.

Lizenz: Die Daten sind Tatsachen, die Entscheidung ist eine amtliche
Verlautbarung (nach unserer Lesart ein freies Werk, § 7 Abs. 1 UrhG), und
das Impressum des Ministeriums erlaubt die Übernahme von Beiträgen „unter
Quellenangabe … (außer für kommerzielle Zwecke)". Das berichtigt
`volksbegehren-eintragung.md` § 3 („keine offene Lizenz"): Es gibt eine
Erlaubnis, keine offene Lizenz.

Zuordnung: Ein veröffentlichter Schlüssel fehlt. Über den Titel und die
Tage lassen sich aber alle 54 Volksbegehren, die der Monitor verfolgt,
eindeutig zuordnen, wenn man eine Regel hinzunimmt, die das Gesetz
vorgibt: Der Nationalrat erhält ein Volksbegehren nach seiner
Eintragungswoche (gemessen 50 bis 80 Tage danach).

Empfehlung: Option B, eine im Repository gepflegte, von Hand geprüfte
Tabelle der 54 Zuordnungen mit den Tagen aus der Verlautbarung des
Ministers, und eine Prüfung, die meldet, wenn ein neues Volksbegehren
ohne Zeile ankommt. Kein Abruf beim Ministerium zur Laufzeit.

## 3. Lizenz

| Quelle | Was sie trägt | Bedingung, wörtlich, mit Ort |
|---|---|---|
| Alle Seiten unter `www.bmi.gv.at` | Tabelle, Einzelseiten, Übersicht | Impressum (`https://www.bmi.gv.at/impressum/start.html`, Stand der Seite 09.09.2026): „Die Übernahme von Beiträgen ist – unter Quellenangabe – gestattet (außer für kommerzielle Zwecke)." In der Fassung „Leichter Lesen" derselben Seite: „Sie dürfen Beiträge übernehmen. Sie dürfen keinen Handel mit den Beiträgen betreiben. … Wenn Sie die Beiträge verwenden, müssen Sie angeben, wo Sie die Beiträge gefunden haben." Fußzeile jeder Seite: „© BUNDESMINISTERIUM FÜR INNERES". Die Fotos haben eine eigene, engere Regel, die hier nicht berührt wird. |
| Entscheidung des Bundesministers über den Einleitungsantrag (Einzelseite, „Verlautbarung gemäß § 6 Abs. 4 des Volksbegehrengesetzes 2018", dazu ein PDF) | Tag der Entscheidung, Eintragungszeitraum, Stichtag, Wortlaut, Bevollmächtigte | § 6 Abs. 4 VoBeG 2018: „Die Entscheidung gemäß Abs. 2 ist auf der Amtstafel des Bundesministeriums für Inneres sowie im Internet zu verlautbaren." Eine Verlautbarung, die das Gesetz anordnet, ist nach unserer Lesart eine Bekanntmachung im Sinn des § 7 Abs. 1 UrhG und damit ein freies Werk. |
| Verlautbarung der Bundeswahlbehörde über das endgültige Ergebnis (PDF auf der Einzelseite) | Stimmberechtigte, Eintragungen, Unterstützungserklärungen je Land | § 14 Abs. 3 VoBeG 2018: „Die Bundeswahlbehörde hat das Ergebnis ihrer Ermittlung und Feststellung auf der Amtstafel des Bundesministeriums für Inneres sowie im Internet unverzüglich zu verlautbaren." Dieselbe Lesart; der Monitor liest dieses Ergebnis schon aus der Beilage (`volksbegehren-eintragung.md`). |
| Ergebnis je Gemeinde (CSV seit 2022, XLSX 2018 und 2020) | Zahlen je Land, Bezirk, Gemeinde | Wie die Zeile darüber; nicht weiter geprüft. |
| data.gv.at | – | Kein Datensatz des Ministeriums zu Volksbegehren. Eine Websuche auf data.gv.at am 13.12.2026 fand nur Gemeinde- und Stadtdaten (eine Gemeinde mit PDFs zu 2018, Wahllokale Wien); die Katalogsuche des Portals antwortete unter den alten Adressen mit 404. Bestätigt den Befund vom 06.09.2026 (`volksbegehren.md` § 5.5). |
| `robots.txt` des Ministeriums (`https://www.bmi.gv.at/robots.txt`) | – | Für alle Programme gesperrt sind nur `/search?`, `?downloads=`, `?print=` und `/temp/`. Ein Abschnitt „AI TRAINING CRAWLERS – Opt-out of text and data mining (TDM)" sperrt die ganze Site für 15 genannte Crawler zum Training von Sprachmodellen. Die Kennung des Monitors gehört nicht dazu, und er trainiert nichts. |

Was daraus folgt, nach unserer Lesart, nicht der eines Juristen:

- **Die Tage selbst sind Tatsachen** und als solche nicht geschützt. Der
  Monitor übernähme Daten, keine Texte.
- **Die Verlautbarung ist amtlich**, die Erlaubnis im Impressum braucht
  er für sie nicht. Sie deckt den Rest (die Tabelle als Zusammenstellung)
  unter zwei Bedingungen: Quellenangabe und nicht kommerziell. Der Monitor
  erfüllt beide. Eine Kopie des Monitors, die jemand kommerziell betreibt,
  wäre an die zweite gebunden; `/quellen` müsste sie nennen.
- **Schutzrecht des Datenbankherstellers** (§§ 76c ff. UrhG): Für 54 von
  114 Zeilen je ein Datum ist nach unserer Lesart kein „wesentlicher Teil".
  Gleiche offene Frage wie in `docs/decisions/legal.md`, „Open questions",
  für die Register der Länder.
- **Personen.** Jede Einzelseite nennt die Bevollmächtigten und ihre
  Stellvertreter mit Namen, Privatpersonen. Ein Leser behält nichts davon;
  diese Auswertung hat die Namen nicht notiert.

## 4. Quellen

| Was | Wo | Abgerufen |
|---|---|---|
| Tabelle „Alle Volksbegehren der zweiten Republik" | `https://www.bmi.gv.at/411/alle_volksbegehren_der_zweiten_republik.html` | 13.12.2026, einmal |
| Übersicht „Volksbegehren" mit den registrierten Volksbegehren | `https://www.bmi.gv.at/411/start.html` | 13.12.2026, einmal |
| Vier Einzelseiten: „Essen nicht wegwerfen!" (2024), Klimavolksbegehren (2020), Pensions-Volksbegehren (2004), „GRATIS Verhütung" (2026) | `https://www.bmi.gv.at/411/volksbegehren_der_xx_gesetzgebungsperiode/<slug>/start.html` (2026: `start-2.html`) | 13.12.2026, je einmal |
| Impressum | `https://www.bmi.gv.at/impressum/start.html` | 13.12.2026, einmal |
| `robots.txt` | `https://www.bmi.gv.at/robots.txt` | 13.12.2026, einmal |
| Eine alte Adresse (`…/KEINE_IMPFPFLICHT/start.aspx`) | bmi.gv.at | 13.12.2026, einmal, nur der Status |
| Volksbegehrengesetz 2018, geltende Fassung | `https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=20009719` | 13.12.2026, einmal |
| Die Volksbegehren, die der Monitor verfolgt | `/api/anliegen?gp=XXII` bis `XXVIII`, lokaler Server | 13.12.2026 |
| data.gv.at | Websuche, `site:data.gv.at Volksbegehren` | 13.12.2026 |

## 5. Befunde

### 5.1 Die Tabelle

- **114 Zeilen**, 1964 bis Juni 2026, Spalten: Jahr, Betreff,
  Eintragungszeitraum, „Anzahl der gültigen Eintragungen und
  Unterstützungen", Stimmbeteiligung in %, Rang, „Unterstützt durch"
  (vor 2018 teils Abgeordnete oder Landtagsmitglieder statt einer Zahl).
  Dazu dieselbe Tabelle als PDF (`files/vb-ranking-juli-2026_bf_20260714.pdf`).
- **96 Zeilen verlinken eine Einzelseite** (1996 bis 2026), eine ein PDF
  („Österreich zuerst", 1993), 17 nichts: alle vor 1996 und „Polizei –
  kritischer Personalmangel" (2026). Jede Einzelseite liegt unter
  `volksbegehren_der_xx_gesetzgebungsperiode/<slug>/start.html`, die fünf
  von 2026 unter `start-2.html`. Das berichtigt `volksbegehren-eintragung.md`
  § 6, Offener Punkt 2 C („Pfade je Periode verschieden"): Der Pfad ist für
  alle gleich gebaut, wie ihn `volksbegehren.md` § 5.5 schon nennt; der
  Slug ist nicht vorhersagbar.
- **Der Zeitraum steht ohne Jahr am Beginn** und in 16 Schreibweisen
  („11.3.- 18.3.2024", „4.11. -11.11.1985", „29.11- 6.12.2000",
  „27.7. - 3.8. 2009", geschützte Leerzeichen seit 2018). Alle 114 lassen
  sich mit einem Ausdruck lesen; ein Wechsel über den Jahreswechsel kommt
  nicht vor, wäre aber nicht zu erkennen.
- **Rang** ordnet die Volksbegehren nach Beteiligung. Der Monitor zeigt
  ihn in keiner Option: eine Rangliste nach Ergebnis
  (`docs/decisions/framing.md`).
- **Der Stand ist unzuverlässig angegeben.** Die Seite sagt „Letzte
  Aktualisierung: 14. Juli 2025" und führt Volksbegehren vom Juni 2026.
- Keine Kennung, kein Link zum Parlament, keine Zeile für den Tag der
  Entscheidung.

### 5.2 Die Einzelseite

Am Beispiel „Essen nicht wegwerfen!" (gleich gebaut 2020 und 2026, 2004
mit anderem Aufbau, aber denselben Feldern):

- Überschrift mit dem Zeitraum in Worten: „(11. März bis 18. März 2024)".
- „Entscheidung des Bundesministers für Inneres vom 9. Jänner 2024
  (Verlautbarung gemäß § 6 Abs. 4 des Volksbegehrengesetzes 2018)" als
  PDF, und auf der Seite: „Beginn des Eintragungszeitraumes: 11. März
  2024 · Ende des Eintragungszeitraumes: 18. März 2024 · Stichtag: 5.
  Februar 2024". Vollständige Daten mit Jahr, in einer festen Form.
- Text und Begründung des Volksbegehrens als PDF (2026 auch auf der Seite),
  Bevollmächtigte und Stellvertreter mit Namen.
- „Verlautbarung der Bundeswahlbehörde über das endgültige Ergebnis" als
  PDF, die Präsentationsgrafik und das Ergebnis je Gemeinde als CSV.
- **Ein Widerspruch gefunden:** Die Seite des Pensions-Volksbegehrens
  trägt als Überschrift „(6. bis 13. März 2006)", die Entscheidung
  darunter und die Tabelle sagen 22. bis 29. März 2004. Die Überschrift
  taugt also nicht als Quelle, die Zeilen „Beginn/Ende des
  Eintragungszeitraumes" schon (in den vier gelesenen Seiten gleich der
  Tabelle).

### 5.3 Was das Gesetz verlangt und was nicht veröffentlicht wird

- **Veröffentlicht werden müssen** die Entscheidung über den
  Einleitungsantrag mit Eintragungszeitraum und Stichtag (§ 6 Abs. 2 und
  4), die Summen am letzten Abend des Eintragungszeitraums (§ 13 Abs. 1:
  „im Internet zu veröffentlichen") und das Ergebnis der
  Bundeswahlbehörde (§ 14 Abs. 3).
- **Nicht veröffentlicht** wird die Zahl der Unterstützungserklärungen,
  solange ein Volksbegehren sie sammelt: Sie geht nur an den
  Bevollmächtigten (§ 4 Abs. 2: „die Zugangsdaten zur Abfrage der Zahlen
  der im Rahmen des Einleitungsverfahrens getätigten
  Unterstützungserklärungen"). Ebenso wenig der Tag des Einleitungsantrags;
  ob das PDF der Entscheidung ihn nennt, ist nicht belegt.
- **Das Einleitungsverfahren** ist auf der Übersicht sichtbar: 45
  Volksbegehren, „registriert seit" 22. Jänner 2025 bis 24. November 2026,
  je mit Titel, Tag der Registrierung und Text als PDF, ohne Zahl. Sie sind
  beim Parlament noch nicht angekommen und viele werden es nie (§ 4 Abs. 4:
  gelöscht Ende des Folgejahres ohne Einleitungsantrag). Eine
  Teilnahmemöglichkeit, aber kein Gegenstand, den der Monitor heute
  verfolgt.

### 5.4 Zuordnung zum Parlament

- Der Monitor liest 58 Volksbegehren-Zeilen (GP XXII bis XXVIII), davon 4
  aus GP XXVII übernommen: **54 verschiedene Volksbegehren**.
- Titel des Parlaments und Betreff des Ministeriums, beide klein, ohne
  das Wort „Volksbegehren", ohne Satzzeichen und ohne den Zusatz
  „Verhandlungsgegenstand gem. § 21 Abs. 1a GOG": **56 der 58 Zeilen
  eindeutig**, 2 doppelt („Frauenvolksbegehren" 1997 und 2018,
  „Tierschutzvolksbegehren" 1996 und 2021). Keine ohne Treffer.
- Mit der Regel „das letzte Volksbegehren dieses Titels, dessen
  Eintragungszeitraum vor dem Einlangen im Nationalrat endete" sind **alle
  54 eindeutig**. Abstand Ende des Zeitraums bis Einlangen: 50 bis 80
  Tage, Median 56. Das passt zum Gesetz (Feststellung der
  Bundeswahlbehörde, vier Wochen Anfechtungsfrist, § 16 Abs. 1, dann
  Vorlage an den Nationalrat).
- Das bleibt eine **erschlossene Zuordnung**: Keine der beiden Quellen
  nennt die andere. Sie stützt sich auf zwei unabhängige Merkmale (Titel
  und Tage) und kann einmal von Hand bestätigt werden; ein bloßer
  Titelvergleich zur Laufzeit wäre eine Vermutung.
- Ein festerer Schlüssel ist denkbar, aber nicht belegt: die Zahl der
  Bundeswahlbehörde (laut `volksbegehren.md` § 5.5 im Ausschussbericht) oder die
  Registrierungsnummer (§ 4 Abs. 2). Ob das Ministerium eine davon auf der
  Einzelseite nennt, ist nicht geprüft.

### 5.5 Was davon auf eine Anliegen-Seite gehört

| Feld beim Ministerium | Zum Monitor | Bemerkung |
|---|---|---|
| Eintragungszeitraum (Beginn, Ende) | Station „Eintragung", Zeile „Eintragungszeitraum" (heute nur der Link), `registrationStep` in `app/utils/anliegenView.ts`; Feld in `registration` (`shared/types/anliegen.ts`) | Der eigentliche Gewinn: wann man unterschreiben konnte. |
| Tag der Entscheidung (Einleitung stattgegeben) | dieselbe Station, als „Eingeleitet am …" | Sagt, wann das Volksbegehren öffentlich wurde; billig, steht neben dem Zeitraum. |
| Stichtag | – | Ein Verwaltungsdatum (wer stimmberechtigt ist); dem Leser ohne Nutzen. |
| Gültige Eintragungen, Anteil | schon da, aus der Beilage | Gleiche Zahlen (`volksbegehren-eintragung.md` § 5). |
| Unterstützungserklärungen getrennt | Beilage Abschnitt 4 seit 2018; Tabelle | Entschieden: nur die Summe (ebenda, Punkt 3A). |
| Ergebnis je Gemeinde (CSV) | – | Höchstens ein Link; nicht Gegenstand dieser Frage. |
| Rang | nie | Rangliste nach Ergebnis. |
| Bevollmächtigte | nie aus dieser Quelle | Privatpersonen. |
| Einleitungsverfahren laufender Volksbegehren | eine eigene Liste, kein Feld einer Anliegen-Seite | Siehe offener Punkt 3. |

### 5.6 Kosten und Betrieb

- Die Tabelle ist eine Seite für alle (100 KB). Eine Einzelseite je
  Volksbegehren (55 bis 120 KB). Neue Volksbegehren im Nationalrat: 3 bis
  14 im Jahr seit 2018, 1 im Jahr 2025, 0 bisher 2026
  (`volksbegehren.md` § 3).
- Die Adressen haben sich schon einmal geändert: Die Suchmaschinen kennen
  noch `…/Volksbegehren_der_XX_Gesetzgebungsperiode/<Name>/start.aspx`;
  eine davon antwortet mit 301 auf dieselbe Adresse mit `.html`. Ob die
  Weiterleitung dort ankommt, ist nicht geprüft.
- Ein abgeschlossener Zeitraum ändert sich nicht mehr. Ein Wert, einmal
  geprüft, bleibt richtig.

## 6. Optionen

**Offener Punkt 1: woher der Eintragungszeitraum kommt.**

| | Was der Leser sieht | Kosten Bau / Betrieb | Risiko | |
|---|---|---|---|---|
| A | Die Tabelle zur Laufzeit lesen, am Server einen Tag lang zwischenspeichern, Zuordnung über Titel und Tage. „Eintragungszeitraum: 11. bis 18. März 2024, laut Bundesministerium für Inneres". Wo die Regel nicht eindeutig trifft oder die Seite ausfällt: „Gerade nicht abrufbar" bzw. „Nicht lesbar" mit dem Link. | Ein Leser für 16 Schreibweisen, Fixture, Tests, ein Wächter wie bei den Ländern. Eine Anfrage am Tag, eine neue Quelle im Betrieb. | Jede Änderung der Seite bricht den Leser; die Zuordnung bleibt zur Laufzeit erschlossen, nie bestätigt. | Nicht empfohlen. |
| B | Dasselbe auf der Seite. Die Tage stehen in einer Datei im Repository (`shared/data/`), je Volksbegehren GP und Nummer beim Parlament, Beginn, Ende, Tag der Entscheidung, Adresse der Einzelseite. Einmal von einem Skript aus den 54 Einzelseiten gelesen (die Zeilen „Beginn/Ende des Eintragungszeitraumes", nicht die Überschrift), gegen die Tabelle verglichen, von Hand bestätigt. Fehlt einem Volksbegehren die Zeile: „Nicht im Monitor: Den Eintragungszeitraum hat der Monitor für dieses Volksbegehren noch nicht übernommen" mit dem Link zum Ministerium. | 54 Anfragen einmal (1 je Sekunde), Skript, Datei, Prüfung von Hand, Tests. Betrieb: keine Anfrage. Je neuem Volksbegehren eine Zeile, vom selben Skript vorgeschlagen; eine Prüfung (Test oder Uptime) meldet ein Volksbegehren ohne Zeile. | Ein bis wenige Handgriffe im Jahr. Vergisst man sie, zeigt die Seite die Lücke, nicht Falsches. | **Empfohlen.** Die Zuordnung ist einmal bestätigt statt bei jedem Aufruf vermutet, und der Betrieb hängt nicht am Ministerium. |
| C | Nichts übernehmen; die Zelle bleibt „teilweise" mit genauem Wortlaut, die Station verlinkt weiter. | keine | keines | Wenn der Handgriff je neuem Volksbegehren nicht gewollt ist. |

**Offener Punkt 2: was neben dem Zeitraum übernommen wird** (nur bei A
oder B).

| | Was | Kosten | |
|---|---|---|---|
| A | Nur Beginn und Ende | in Punkt 1 enthalten | |
| B | Beginn, Ende und der Tag der Entscheidung („Eingeleitet am 9. Jänner 2024"), dazu die Einzelseite als Link statt der Tabelle | ein Feld mehr in derselben Datei | **Empfohlen**: dieselbe Verlautbarung, ein Leser sieht, wann das Volksbegehren öffentlich wurde, und kommt mit einem Klick zur Seite dieses Volksbegehrens. |
| C | Dazu Stichtag und Ergebnis je Gemeinde | mehr Felder, CSV in drei Formen | Nicht empfohlen: ohne Nutzen auf der Station. |

**Offener Punkt 3: Volksbegehren im Einleitungsverfahren** (45 am
13.12.2026, beim Parlament noch nicht angekommen).

| | Was | Kosten | |
|---|---|---|---|
| A | Nicht verfolgen, nicht verlinken (heute) | keine | |
| B | Auf `/wege` oder bei den Anliegen ein Satz mit Link: „Volksbegehren, die gerade Unterstützungserklärungen sammeln, führt das Bundesministerium für Inneres." | ein Satz | **Empfohlen** als nächster kleiner Schritt; außerhalb dieser Zelle. |
| C | Eine eigene Liste „Jetzt unterstützen" aus der Übersicht des Ministeriums | ein Leser, eine neue Art Gegenstand ohne Parlament | Erst nach `docs/decisions/routes.md` und einer eigenen Entscheidung; Zahlen gäbe es keine (§ 4 Abs. 2). |

### Was die Seiten unter jeder Option sagen würden

Entwürfe, nicht gebaut. Änderungen an `/quellen` entscheidet der
Maintainer (CLAUDE.md, „Legal").

**`/datenlage`, Zelle „Unterstützung" bei Volksbegehren**
(`shared/utils/datenlageAnliegen.ts`):

- Heute: `{ source: 'published', monitor: 'part', text: 'die Summe der gültigen Eintragungen aus der Beilage des Nationalrats; den Eintragungszeitraum führt das Bundesministerium für Inneres; im Nationalrat ist keine Unterstützung möglich' }`
- A oder B: `{ source: 'published', monitor: 'all', text: 'die Summe der gültigen Eintragungen aus der Beilage des Nationalrats, den Eintragungszeitraum aus der Verlautbarung des Bundesministers für Inneres; im Nationalrat ist keine Unterstützung möglich' }`
- C: `monitor: 'part'` bleibt; Text genauer: „… den Eintragungszeitraum verlinkt der Monitor beim Bundesministerium für Inneres, das keine Kennung zum Parlament veröffentlicht; …"

**`/quellen`**, unter A oder B ein neuer Eintrag nach
„Parlamentsdirektion: Petitionen und Bürgerinitiativen":

> **Bundesministerium für Inneres: Volksbegehren.** Keine offene
> Lizenz. Der Monitor übernimmt für jedes Volksbegehren, das er verfolgt,
> den Eintragungszeitraum und den Tag der Entscheidung, wie sie der
> Bundesminister für Inneres nach § 6 Abs. 4 Volksbegehrengesetz 2018
> verlautbart, als amtliche Verlautbarung. Darüber hinaus erlaubt das
> Ministerium die Übernahme seiner Beiträge unter Quellenangabe, außer für
> kommerzielle Zwecke. Die Zuordnung zum Volksbegehren im Parlament hat
> der Monitor selbst hergestellt; keine der beiden Quellen nennt die
> andere.

Im bestehenden Eintrag „Parlamentsdirektion: Petitionen und
Bürgerinitiativen" bliebe alles; unter C ändert sich keine Seite.

**Anliegen-Seite, Station „Eintragung"**:

- A oder B: Zeile „Eintragungszeitraum: 11. bis 18. März 2024", unter B
  zusätzlich „Eingeleitet am 9. Jänner 2024", beide mit dem Link
  „Bundesministerium für Inneres" auf die Einzelseite. Ohne Wert eine
  Lücke mit Leitwort über `shared/utils/gaps.ts`: unter B „Nicht im
  Monitor", unter A „Gerade nicht abrufbar" (Ausfall) oder „Nicht lesbar"
  (Seite verändert, Zuordnung nicht eindeutig).
- C: wie heute, „Eintragungszeitraum: beim Bundesministerium für Inneres".

## 7. Offene Fragen

- Ob die Lesart zu § 7 UrhG für die Verlautbarung nach § 6 Abs. 4 VoBeG
  hält, und ob die nicht-kommerzielle Bedingung des Impressums für eine
  Kopie des Monitors zählt. Unsere Lesart, kein Jurist.
- Ob die Einzelseite oder das PDF der Entscheidung eine Kennung trägt,
  die auch die Beilage nennt (Zahl der Bundeswahlbehörde,
  Registrierungsnummer). Dann wäre die Zuordnung belegt statt erschlossen.
- Ob das PDF der Entscheidung den Tag des Einleitungsantrags oder der
  Registrierung nennt.
- Ob das Ministerium auf Anfrage eine maschinenlesbare Liste führt oder
  veröffentlichen würde. Nicht gefragt.

## 8. Nicht geprüft

- 50 der 54 Einzelseiten (gelesen: 4). Ob alle die Zeilen
  „Beginn/Ende des Eintragungszeitraumes" tragen und ob sie überall der
  Tabelle gleichen.
- Die PDFs (Entscheidung, Verlautbarung der Bundeswahlbehörde) und die
  CSV-Dateien.
- Wohin die 301-Weiterleitungen der alten `.aspx`-Adressen führen.
- Der RSS-Feed des Ministeriums (`/rss_feed/start.html`) als
  Benachrichtigung für neue Volksbegehren.
- data.gv.at über die Katalogschnittstelle (die alte Adresse antwortete
  mit 404); nur über eine Websuche.
- Volksbegehren vor GP XXII, die der Monitor nicht verfolgt.
