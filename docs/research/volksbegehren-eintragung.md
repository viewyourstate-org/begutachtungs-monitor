# Volksbegehren: Was die Station „Eintragung" zeigen kann

**Stand: 08.12.2026.** Ergänzt `volksbegehren.md` (§ 5.5, § 5.6, gemessen
am 05./06.09.2026) um eine einzelne Frage. Gemessen an den Beilagen aller
Volksbegehren der Gesetzgebungsperioden XXII bis XXVIII, die der Monitor
verfolgt, einmal abgerufen am 08.12.2026 über `scripts/lib/http.ts`.

## 1. Frage

Seit 08.12.2026 beginnt der Weg eines Volksbegehrens auf seiner Seite mit
der Station „Eintragung" (`registrationStep` in
`app/utils/anliegenView.ts`). Sie sagt nur, dass Unterstützung und
Eintragung beim Bundesministerium für Inneres liegen, und verlinkt dessen
Tabelle „Alle Volksbegehren der zweiten Republik". Kann der Monitor dort
selbst zeigen, wann eingetragen wurde und wie viele Menschen ein
Volksbegehren unterschrieben haben?

## 2. Kurze Antwort

Ja, die Zahl ohne neue Quelle: Die Beilage des Nationalrats, aus der der
Monitor schon den Wortlaut liest, druckt das Ergebnis der
Bundeswahlbehörde ab, mit der Summe für ganz Österreich. Sie steht in allen
53 Beilagen, die als HTML vorliegen. Den Eintragungszeitraum nennt die
Beilage nicht; ihn führt nur die Tabelle des Innenministeriums, die keine
Lizenz nennt, keine Kennung trägt und nur über den Titel zuzuordnen wäre.
Empfehlung: die Zahl aus der Beilage zeigen, den Zeitraum weiter
verlinken.

## 3. Lizenz

| Quelle | Was sie trägt | Lizenz |
|---|---|---|
| Beilage des Nationalrats zum Volksbegehren (`/dokument/<GP>/I/<nr>/fnameorig_….html`) | Abschnitt 3: die Feststellung der Bundeswahlbehörde mit dem „Ergebnis der Eintragungen" je Land und für Österreich; seit 2018 Abschnitt 4 mit Unterstützungserklärungen und Eintragungen getrennt | Eine Druckschrift des Nationalrats. Das Ergebnis ist eine amtliche Verlautbarung der Bundeswahlbehörde („kundgemachte Ermittlung und Feststellung", § 14 und § 16 VoBeG 2018) und damit nach unserer Lesart ein freies Werk (§ 7 Abs. 1 UrhG, „Bekanntmachungen"). Eine Zahl ist außerdem eine Tatsache. Das Parlament nennt für Volksbegehren keinen eigenen Datensatz und keine Lizenz (`/quellen`, Eintrag „Parlamentsdirektion: Petitionen und Bürgerinitiativen"). |
| Bundesministerium für Inneres, „Alle Volksbegehren der zweiten Republik" (`https://www.bmi.gv.at/411/alle_volksbegehren_der_zweiten_republik.html`) | Jahr, Betreff, Eintragungszeitraum, gültige Eintragungen, Stimmbeteiligung, Rang, Unterstützungserklärungen | Keine offene Lizenz auf einer Seite des Ministeriums (`volksbegehren.md` § 5.5, 06.09.2026; am 08.12.2026 nicht erneut gesucht). data.gv.at führt keinen Datensatz dazu (ebenda). |

Die Lesart zu § 7 UrhG ist unsere eigene, nicht die eines Juristen.

## 4. Quellen

| Was | Wo | Abgerufen |
|---|---|---|
| 53 Beilagen, GP XXII–XXVIII | Parlament, Dokumentlink aus dem Datensatz des Gegenstands | 08.12.2026, je einmal |
| Tabelle aller Volksbegehren | bmi.gv.at, Seite oben | 08.12.2026, einmal |
| Übersicht der laufenden Volksbegehren | `https://www.bmi.gv.at/411/start.html` | 08.12.2026, einmal |
| Frühere Messung zur Tabelle und zur Lizenz | `docs/research/volksbegehren.md` § 5.5, § 5.6 | 05./06.09.2026 |

## 5. Befunde

- **Die Summe steht in jeder Beilage.** Alle 53 Beilagen mit HTML-Fassung
  (GP XXII–XXVIII; die 54., 206 d.B. XXII, liegt nur als PDF vor) tragen
  die Zeile „Österreich" mit Stimmberechtigten, gültigen Eintragungen
  (inklusive Unterstützungserklärungen) und Beteiligung, danach den Satz
  „Da somit mehr als 100 000 gültige Eintragungen … ermittelt worden sind,
  hat die Bundeswahlbehörde festgestellt, dass ein Volksbegehren im Sinne
  des Art. 41 Abs. 2 B-VG vorliegt." Beispiel: 2 d.B. XXVIII, „Essen nicht
  wegwerfen!", Österreich 6.334.187 Stimmberechtigte, 126.767 gültige
  Eintragungen, 2,00 %. Die Tabelle des Ministeriums nennt dieselbe Zahl.
- **Die Zahlen sind uneinheitlich gesetzt.** Tausender mit Punkt
  („126.767"), mit Leerzeichen („627 559", 550 d.B. XXII) und einmal mit
  einem Tippfehler („6,335.137", 781 d.B. XXV). Ein Leser muss das tragen
  und die Spalten an ihrer Stellung erkennen, nicht an einem Trennzeichen.
- **Die Feststellung ist datiert.** „in ihrer Sitzung vom 8. April 2024",
  in den Beilagen seit 2015; der einfache Suchausdruck fand das Datum nur
  in 6 der 53, weil Leerzeichen und Monatsnamen variieren. Nicht
  ausgezählt.
- **Den Eintragungszeitraum nennt die Beilage nicht.** In keinem der 53
  Abschnitte 3 steht er; das einzige Vorkommen des Worts steht in einer
  Begründung (2408 d.B. XXVII). Er steht nur in der Tabelle des
  Ministeriums („11.3.- 18.3.2024").
- **Unterstützungserklärungen und Eintragungen getrennt** führt die
  Beilage seit dem Volksbegehrengesetz 2018 in einem Abschnitt 4; davor
  nur die Summe.
- **Personen.** Abschnitt 2 nennt die Bevollmächtigten (Privatpersonen),
  Abschnitt 3 endet mit dem Namen des Stellvertreters des
  Bundeswahlleiters (ein Amtsträger in seiner Funktion). Ein Leser der
  Summe muss beide Abschnitte überspringen und behält nichts davon; der
  Wortlaut-Leser hält es schon so (`volksbegehrenWortlaut.ts`).
- **Zuordnung.** Die Beilage gehört zum Gegenstand, den der Monitor schon
  liest: keine Zuordnung nötig. Die Tabelle des Ministeriums trägt keine
  Kennung und keinen Link zum Parlament; zuzuordnen wäre sie nur über den
  Titel (`volksbegehren.md` § 5.5), und Titel wiederholen sich bei
  übernommenen Volksbegehren in der nächsten Periode.
- **Kosten.** Keine Anfrage mehr: Die Beilage wird für den Wortlaut schon
  gelesen und ihr Ergebnis gecacht (`volksbegehren-beilage-v3`). Die
  Tabelle wäre eine Anfrage je Seitenaufruf ohne Cache, eine Seite für
  alle Volksbegehren, am Server zu cachen.

## 6. Optionen

**Offener Punkt 1: die Zahl der Eintragungen auf der Station.**

| | Was | Kosten | |
|---|---|---|---|
| A | Aus der Beilage lesen, im selben Durchgang wie den Wortlaut: „126.767 gültige Eintragungen (2,00 % der Stimmberechtigten)", Quelle „Bundeswahlbehörde, in der Beilage" | Ein Leser für die Zeile „Österreich", Fixtures, Tests; ein Satz auf `/quellen` | **Empfohlen.** Keine neue Quelle, amtlich, in allen 53 vorhanden |
| B | Aus der Tabelle des Ministeriums | Neue Quelle ohne Lizenzangabe, Zuordnung über den Titel, Eintrag auf `/quellen` | Nur, wenn auch der Zeitraum gewollt ist (Punkt 2) |
| C | Nichts lesen, nur verlinken (heute) | keine | Die Station bliebe ohne eigene Tatsache |

**Offener Punkt 2: der Eintragungszeitraum.**

| | Was | Kosten | |
|---|---|---|---|
| A | Weiter verlinken, nicht zeigen | keine | **Empfohlen**, solange die Tabelle keine Lizenz nennt |
| B | Aus der Tabelle des Ministeriums lesen | wie 1B, dazu ein Leser für zwei Datumsformen | Erst nach einer Anfrage beim Ministerium zur Weiterverwendung |
| C | Aus der Seite des einzelnen Volksbegehrens beim Ministerium | je Volksbegehren eine Seite, Pfade je Periode verschieden (`volksbegehren.md` § 5.5) | Nicht empfohlen: mehr Anfragen, mehr Formen |

**Offener Punkt 3: Unterstützungserklärungen getrennt.**

| | Was | Kosten | |
|---|---|---|---|
| A | Nur die Summe, wie sie die Feststellung nennt | im Leser von 1A enthalten | **Empfohlen**: gleich für alle Perioden |
| B | Summe, dazu die Teilung aus Abschnitt 4, wo vorhanden | ein zweiter Leser, Perioden unterschiedlich | Später, wenn danach gefragt wird |
| C | Die Länder-Tabelle | groß, wenig Nutzen auf der Station | Nicht empfohlen |

## Entscheidung und Stand des Baus

Entschieden am 08.12.2026: 1A, 2A, 3A. Gebaut am selben Tag
(`volksbegehrenResult`, `registrationStep`): Die Station „Eintragung"
zeigt „Gültige Eintragungen: 126.767 inklusive Unterstützungserklärungen ·
2,00 % der Stimmberechtigten", die Schiene die Zahl, eine Zeile verlinkt
das Innenministerium für den Eintragungszeitraum. Gelesen in allen 53
Beilagen; jede Zahl gleich der Tabelle des Ministeriums. Wo der Leser
nichts findet, sagt die Station nur, wo eingetragen wurde.

## 7. Offene Fragen

- Ob das Innenministerium die Tabelle zur Weiterverwendung freigibt. Eine
  Anfrage wäre nötig, wenn der Zeitraum gezeigt werden soll. Beantwortet
  am 13.12.2026 in `volksbegehren-innenministerium.md`: Das Impressum
  erlaubt die Übernahme unter Quellenangabe, außer für kommerzielle
  Zwecke, und der Zeitraum ist eine amtliche Verlautbarung (§ 6 Abs. 4
  VoBeG 2018).
- Ob die Beilage der 54. (206 d.B. XXII, nur PDF) die Summe in lesbarem
  Text trägt.

## 8. Nicht geprüft

- Die Lizenzlage der Seiten des Ministeriums am 08.12.2026 (übernommen aus
  der Messung vom 06.09.2026).
- Das Datum der Feststellung in allen 53 Beilagen (siehe Befunde).
- Volksbegehren vor GP XXII, die der Monitor nicht verfolgt.
