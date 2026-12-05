# Was das Parlament einer begutachteten Regierungsvorlage hinzufügt

**Stand 06.12.2026. Status: Forschung, nichts gebaut.** Gemessen an der
GP XXVIII mit den Lesern der Seite; die Skripte der Messung liegen nicht im
Repository (siehe „Nachvollziehen" am Ende).

## 1. Frage

Ein Gesetz kann als Ministerialentwurf durch die Begutachtung gehen und im
Parlament durch einen Abänderungsantrag ergänzt werden, im Ausschuss (der
Text des Ausschussberichts) oder im Plenum („Abänderungsantrag …
angenommen"). Was so hinzukommt, hat niemand begutachtet. Gefragt war für
die GP XXVIII:

1. Wie oft hat das Parlament bei Gesetzen aus einer begutachteten
   Regierungsvorlage Bestimmungen hinzugefügt, und wie viele?
2. Wer hat sie eingebracht, Ausschuss oder Plenum, und welche Klubs, soweit
   die Quelle sie nennt?
3. Kann der Monitor „fügt ein neues Gesetz oder neue Bestimmungen hinzu"
   von „berichtigt oder formuliert den begutachteten Text um" so sicher
   trennen, dass eine öffentliche Zahl hält?

## 2. Kurze Antwort

- **Ganze Gesetze fügt das Parlament einer begutachteten Vorlage nicht
  hinzu, es beschließt sie daneben.** In keinem der 90 Gesetze aus einer
  Regierungsvorlage mit Ministerialentwurf steht im Bundesgesetzblatt ein
  Artikel, den die Vorlage nicht hatte; zwei unabhängige Zeugen (Artikel des
  Texts und Langtitel) sagen dasselbe. Ganze Gesetze entstehen stattdessen
  als **eigener Antrag des Ausschusses nach § 27 GOG-NR**, der die Vorlage
  unter „Bezug zu" nennt: neun Gesetze der Periode, aus den Beratungen über
  acht begutachtete Vorlagen. Acht davon tragen keinen Satz aus dem Text der
  Vorlage. Die Seite führt diese Gesetze heute als „nicht feststellbar".
- **Innerhalb der Gesetze der Vorlage ist das Hinzufügen häufig.** Bei 33 der
  90 Vorlagen änderte der Ausschuss den Text, bei 26 das Plenum. Bei **22
  der 90** fügte das Parlament Anweisungen zu Paragraphen ein, die die
  Vorlage nicht berührt hatte: 68 Anweisungen, 61 im Ausschuss (17 Gesetze),
  7 im Plenum (5 Gesetze). Von Hand gelesen: bei 16 der 22 ist mindestens
  eine davon eine neue inhaltliche Regel (eine neue Abgabe auf
  Stromeinspeisung, eine kürzere Basisausbildung für Ärztinnen und Ärzte,
  Kürzungen beim Altersteilzeitgeld), bei 6 nur Technik (Zitate,
  Übergangs- und Inkrafttretensbestimmungen).
- **Alle 26 im Plenum angenommenen Abänderungsanträge** brachten
  Abgeordnete von ÖVP, SPÖ und NEOS ein, vier davon auch der Grünen (`frak_code`
  im Datensatz des Antrags). Im Ausschuss nennt die Quelle die Einbringer nur
  mit Namen, die Klubs nur bei der Abstimmung des Ausschusses.
- **Die Messung trennt sicher, was eine Maschine trennen kann, und nicht
  mehr.** „Eine Anweisung zu einem Paragraphen, den die Vorlage nicht
  berührt": in 22 von 22 Gesetzen richtig, 66 der 68 Anweisungen auch nicht
  im Ministerialentwurf. Ob das eine neue Regel ist oder Technik, sagt erst
  die Begründung des Abänderungsantrags: Das entscheidet heute nur das
  Lesen, und von Hand. Und neue Inhalte innerhalb schon begutachteter
  Paragraphen sieht die Zählung gar nicht: 11 der 28 gelesenen
  Gegenproben tragen solche.
- **Empfehlung:** zuerst die Ausschussanträge nach § 27 an der Vorlage
  zeigen und auf der Liste „ohne Begutachtung" einordnen (Option C1), dann
  an der Station die eingefügten Anweisungen als Tatsache je Gesetz (A1).
  Eine Zahl je Periode erst, wenn die Trennung Regel/Technik gelesen ist,
  und ohne Maßstab nur als Tatsache, nie je Klub (B3).

## 3. Lizenz

- **Parlament (Ergebnislisten, Geschichtsseiten, Datensätze der Gegenstände):**
  CC BY 4.0; die Dokumente selbst (Regierungsvorlagen, Ausschussberichte,
  Abänderungsanträge, Beschlüsse) bezeichnet das Parlament als freie Werke,
  „ohne Lizenzierung frei nutzbar", wie `/quellen` sagt (Abschnitt
  „Parlamentsdirektion: Stationen nach der Begutachtung"). Heute nicht neu
  gelesen. Stellungnahmen kommen in dieser Messung nicht vor.
- **RIS (Bundesgesetzblatt, Bundesrecht konsolidiert):** CC BY 4.0, wie
  `/quellen` sagt; heute nicht neu gelesen.
- Nichts davon wäre eine neue Quelle: Alle Dokumente liest die Seite schon
  (Stationen des Vergleichs, Verlauf, Datensatz des Abänderungsantrags).

## 4. Quellen

| Quelle | Was gelesen | Wie | Stand |
|---|---|---|---|
| RIS `BgblAuth` | 205 Bundesgesetze der GP XXVIII, Datensatz und XML-Text | Cache von `corpus:ohne-begutachtung` (nur gelesen), XML je Gesetz neu | 28.11. / 05.12.2026 |
| Parlament, Listen 81 und 101 | Entwürfe, Vorlagen, Anträge, Ausschussanträge | Cache von `corpus:ohne-begutachtung` (nur gelesen) | 28.11.2026 |
| Parlament, Datensatz je Vorlage (`/gegenstand/XXVIII/I/<nr>?json=True`) | Verlauf, Textliste („Geändert im Ausschuss/Plenum"), „Bezug zu" | gelesen, 1 Anfrage/s | 05.12.2026 |
| Parlament, Gesetzestext der Vorlage, Ausschussfassung, Plenarfassung (HTML) | Text je Station | `findLawStations`, `parseLawUnits` | 05.12.2026 |
| Parlament, Ausschussberichte (HTML) | Begründung des Abänderungsantrags, Abstimmung | 90 Berichte | 06.12.2026 |
| Parlament, Datensatz des Abänderungsantrags (`/gegenstand/XXVIII/AA/<nr>`) | Einbringer mit `frak_code` | 26 Anträge, `amendmentMoverClubsOf` | 05.12.2026 |
| Parlament, Ministerialentwurf (HTML) | ob eine eingefügte Anweisung schon im Entwurf stand | 21 Entwürfe | 06.12.2026 |
| RIS, § 27 und § 53 GOG-NR (NOR40115890, NOR12015925) | Wortlaut | RIS-API | 06.12.2026 |
| GRECO, Evaluierungsbericht 4. Runde (2016), Abs. 19 | Wortlaut | Kopie des BMJ (Link in `begutachtung-reformvorschlaege.md`) | gelesen 06.12.2026 |

Nicht gelesen: Seiten, die Privatpersonen nennen. Die Ausschussberichte
nennen Abgeordnete beim Namen; dieses Memo nennt keine.

## 5. Befunde

### 5.1 Der Bestand

205 Bundesgesetze der GP XXVIII, eingeordnet mit der Klassifikation der
Seite (`classifySkippedLaws`): 96 mit Begutachtung, davon **90 aus einer
Regierungsvorlage**, deren Ministerialentwurf der Verlauf verlinkt, und 6
aus einem Antrag, der den Text eines begutachteten Entwurfs trägt. Gemessen
sind die 90; die 6 und die übrigen Gesetze der Periode dienen als Probe,
dass die Messung Hinzugefügtes überhaupt findet (5.3).

Für alle 90 Vorlagen ist der Text jeder Station als HTML lesbar: 33
Ausschussfassungen, 26 Plenarfassungen, 90 Kundmachungen in RIS.

### 5.2 Zwei Zeugen für „der Ausschuss hat geändert"

Bericht und Textliste sind sich bei allen 90 Vorlagen einig: 30 Berichte
sagen „unter Berücksichtigung des … Abänderungsantrages beschlossen", 3
„in der Fassung des … Abänderungsantrages" oder „der beiden …
Abänderungsanträge", und genau diese 33 führen eine Ausschussfassung; 57
Berichte ohne angenommenen Abänderungsantrag, keine davon mit
Ausschussfassung. Fürs Plenum gilt, was
`plenum-aenderung-ohne-textliste.md` für die GP XXVIII gemessen hat (54 von
54). Für diese Periode ist die Textliste also ein verlässlicher Zeuge;
für die GP XXVII fehlt sie bei 306 Datensätzen (dasselbe Memo).

### 5.3 Ganze Gesetze: keines, in beiden Zeugen

- **Artikel:** Mit dem Paarungsverfahren des Vergleichs (`diffLawPackage`,
  `lawsOnlyInTo`) trägt kein Bundesgesetzblatt der 90 einen Artikel, den die
  Vorlage nicht hatte, weder in der Ausschuss- noch in der Plenarfassung.
  Unabhängig von der Paarung: Die Zahl der Artikel ist bei 89 gleich, bei
  einem (BGBl. I Nr. 43/2026, Budgetmaßnahmengesetz 2026, 504 d.B.) fiel ein
  Gesetz heraus, das Kontenregister- und Konteneinschaugesetz (5.5).
- **Langtitel:** Die Gesetze in „mit dem das X, das Y … geändert werden"
  sind bei 88 der 90 Vorlagen dieselben wie im Bundesgesetzblatt; die zwei
  Abweichungen sind Schreibweisen („BBU-Errichtungsgesetz" gegen „BBU
  Errichtungsgesetz", „eingeführt" gegen „erlassen").
- **Die Probe, dass die Messung es fände:** Derselbe Weg über die anderen
  115 Gesetze der Periode findet ein hinzugefügtes Gesetz (BGBl. I Nr.
  13/2026: zum Antrag 764/A kam das Energie-Control-Gesetz hinzu) und bei den
  Anträgen viele „Trägerraketen", deren Text erst der Ausschuss schreibt
  (372/A, Waffengesetz: 121 Einheiten eingefügt; 14/A, Dienstrechts-Novelle
  2024: 188). Das Messverfahren sieht Hinzugefügtes also, wo es vorkommt.

### 5.4 Eingefügte Anweisungen in den Gesetzen der Vorlage

Gezählt ist jede Einheit, die die spätere Station gegenüber der früheren
**einfügt** (`summarizeDiff`, `inserted`), und davon die, deren Anweisung
einen Paragraphen adressiert, den keine Anweisung der Vorlage im selben
Gesetz adressiert (`addressOf`, erster Paragraph der Anweisung).

| | Ausschuss | Plenum |
|---|---|---|
| Vorlagen mit geändertem Text | 33 | 26 |
| eingefügte Einheiten | 92 in 21 Gesetzen | 20 in 9 |
| davon zu einem Paragraphen, den die Vorlage nicht berührt | **61 in 17 Gesetzen** | **7 in 5 Gesetzen** |
| davon zu einem Paragraphen, den die Vorlage schon berührt | 26 | 12 |
| Inhaltsverzeichnis, nicht bestimmbar | 5 | 1 |

Zusammen **22 der 90 Vorlagen** (Liste in 5.7). Von der Vorlage zum
Bundesgesetzblatt zählt der Vergleich 111 eingefügte Einheiten in 28
Gesetzen, also die Summe der Stationen: Zwischen Plenum und Kundmachung kommt
nichts hinzu.

Gegen den Ministerialentwurf geprüft (Skript `mecheck.ts`): 66 der 68 Anweisungen
stehen auch dort nicht. Die zwei Ausnahmen: § 283 UGB (BGBl. I Nr.
6/2026) und § 28 BMSVG (BGBl. I Nr. 88/2026) berührte schon der Entwurf.
Ein Entwurf war nur als PDF da (35/ME, BGBl. I Nr. 82/2025): dort ungeprüft.
Nebenbefund: Das Strafvollzugsgesetz in BGBl. I Nr. 43/2026 stand in keinem
Entwurf; die Vorlage hat es nach der Begutachtung hinzugefügt. Das ist eine
eigene Lücke („die Vorlage fügt Gesetze hinzu") und nicht gemessen.

### 5.5 Der zweite Weg: eigene Anträge des Ausschusses (§ 27 GOG-NR)

§ 27 Abs. 1 GOG-NR: „Jeder Ausschuß hat das Recht, Selbständige Anträge auf
Erlassung von Gesetzen zu stellen, die mit dem im Ausschuß behandelten
Gegenstand in inhaltlichem Zusammenhang stehen". Neun Gesetze der Periode
kamen so aus den Beratungen über eine begutachtete Vorlage (Bezug laut
„Bezug zu" im Datensatz, `relatedItemsOf`). Sätze aus dem Text der Vorlage
sind maschinell gezählt (Satzanfang von 70 Zeichen im Gesetzestext der
Vorlage).

| BGBl. I | Ausschussantrag | aus der Beratung über | Inhalt | Sätze aus der Vorlage | Bericht bis Beschluss im NR |
|---|---|---|---|---|---|
| 26/2025 | 101 d.B. | 69 d.B. (Budgetbegleitgesetz 2025) | NoVA, Bundesimmobiliengesetz, Reisegebührenvorschrift, Handwerkerbonus | 0 von 29 | 13 Tage |
| 78/2025 | 232 d.B. | 209 d.B. | Einkommensteuer, Arbeitslosenversicherung | 0 von 6 | 3 Tage |
| 7/2026 | 381 d.B. | 366 d.B. (Finanzmarktsammelgesetz) | Nationalbankgesetz | 0 von 2 | 1 Tag, ohne 24-Stunden-Auflage |
| 26/2026 | 422 d.B. | 367 d.B. (Leitungspositionengesetz) | UGB, Umsetzung der Richtlinie (EU) 2022/2381 | 0 von 5 | 7 Tage |
| 46/2026 | 522 d.B. | 504 d.B. (Budgetmaßnahmengesetz 2026) | Bankwesengesetz, Kontenregistergesetz (Zweidrittelmehrheit) | **24 von 28** | 1 Tag, ohne 24-Stunden-Auflage |
| 73/2026 | 562 d.B. | 523 d.B. (Budgetbegleitgesetz 2027–2028) | Dienstgeberabgabe („im Rahmen der Budgetkonsolidierung") | 0 von 2 | 8 Tage |
| 77/2026 | 563 d.B. | 523 d.B. | Vorbelastungen des Infrastrukturministeriums | 0 von 4 | 8 Tage |
| 87/2026 | 607 d.B. | 592 d.B. | Bauarbeiter-Urlaubs- und Abfertigungsgesetz, Restrukturierungsordnung, URG | 0 von 7 | 8 Tage |
| 96/2026 | 639 d.B. | 625 d.B. (Strafvollzugsnovelle 2026) | ASVG, GSVG, BSVG | 0 von 16 | 13 Tage |

Die Tage sind vom Einlangen des Berichts bis zum Beschluss im Nationalrat
gezählt (Verlauf). 522 d.B. ist der eine Fall, in dem der Ausschuss
begutachteten Text **verschoben** hat: Das Kontenregistergesetz fiel aus der
Vorlage 504 und wurde mit eigener Zweidrittelmehrheit beschlossen. Die
anderen acht tragen keinen Satz der Vorlage; ob ihr Text in einem anderen
Ministerialentwurf stand, ist gegen die gelesenen Entwürfe nur
stichprobenhaft geprüft (5.8). Zwei weitere Ausschussanträge nennen eine
Vorlage oder einen Antrag mit Ausschussbegutachtung (334 d.B. zu 310 d.B.;
205 d.B. zu 372/A) und sind hier nicht mitgezählt.

Die Klassifikation der Seite führt alle elf als `unknown/related-consulted`
(„nicht feststellbar", `skippedLaws.ts`, Entscheidung vom 14.11.2026): „The
committee's text may be that text, changed or not; nobody here can tell".
Die Satzzählung kann es für diese neun sagen.

### 5.6 Wer: Ausschuss, Plenum, Klubs

- **Plenum:** 26 angenommene Abänderungsanträge (einer je Vorlage, wo es
  einen gab). Einbringer laut Datensatz: 19 × ÖVP, SPÖ, NEOS; 3 × SPÖ, ÖVP,
  NEOS (andere Reihenfolge); 4 × ÖVP, SPÖ, NEOS, GRÜNE. Das ist das
  Erwartbare: Angenommen wird, was die Mehrheit einbringt. Die Texte der
  Plenaranträge sind beim Parlament nur als **gescanntes PDF** abgelegt
  („Abänderungsantrag (gescanntes Original)", 25 der 26; einer führt kein
  Dokument); ihre Begründung ist damit maschinell nicht lesbar. Der Text, den sie bewirken, steht lesbar in
  der Plenarfassung.
- **Ausschuss:** Der Bericht nennt die Einbringer mit Namen („die
  Abgeordneten …, Kolleginnen und Kollegen") und die Abstimmung mit
  Klubkürzeln („mit Stimmenmehrheit (dafür: V, S, N, dagegen: F, G)
  beschlossen"). Einen Klub als Einbringer nennt die Quelle hier nicht. Ihn
  aus den Namen abzuleiten, wäre unser Schluss, nicht die Angabe der Quelle
  (`framing.md`, „A Klub is named where the source names it").
- **Ausschussanträge nach § 27:** Der Verlauf nennt die Abstimmung im
  Plenum nach Klubs („Dafür: ÖVP, SPÖ, NEOS, dagegen: FPÖ, GRÜNE"), der
  Bericht die des Ausschusses mit Kürzeln.

### 5.7 Stichproben, von Hand gelesen

**Positive: alle 22 Vorlagen mit einer Anweisung zu einem unberührten
Paragraphen.** Gelesen: die Begründung im Ausschussbericht, beim Plenum der
eingefügte Text selbst (die Anträge sind Scans). „Messung" fragt: Ist das
wirklich eine neue Anweisung zu einem Paragraphen, den die Vorlage nicht
berührt? „Art" ist mein Urteil: **R** = neue inhaltliche Regel, **T** = nur
Technik (Zitat, Verweis, Übergang, Inkrafttreten, Redaktion). „Thema" sagt,
ob die Kurzinformation des Parlaments zur Vorlage das Thema nennt; auch das
ist ein Urteil.

| BGBl. I | Vorlage | Station | was eingefügt wurde | Messung | Art | Thema der Vorlage |
|---|---|---|---|---|---|---|
| 25/2025 | 69 d.B. | Ausschuss | GrEStG: Verweise auf das Gerichtsgebührengesetz vereinheitlicht; Energiekrisenbeitrag-Strom: überholter Verweis aufs Ökostromgesetz gestrichen | richtig | T | ja |
| 50/2025 | 129 d.B. (Informationsfreiheits-Anpassungsgesetz) | Ausschuss | LLVG § 3 Abs. 3a: neuer Weg zur Anstellung von Lehrpersonal mit Hochschulabschluss; BDG Anlage 1: „Militärische IKT-Führung" | richtig | R | nein |
| 54/2025 | 136 d.B. | Ausschuss | § 21 Abs. 10: Übergangsbestimmung zum Inkrafttreten | richtig | T | ja |
| 75/2025 | 212 d.B. | Ausschuss | § 1164a ABGB: Zitat angepasst | richtig | T | ja |
| 77/2025 | 210 d.B. | Ausschuss | § 42 Abs. 3 ASVG: Schätzung von Trinkgeldern mit dem Höchstbetrag begrenzt | richtig | R | ja |
| 82/2025 | 249 d.B. | Ausschuss | § 52 AVG neu gefasst (Amtssachverständige), Folgeänderungen §§ 39a, 76 | richtig; Entwurf nur als PDF, dort ungeprüft | R | ja |
| 91/2025 | 312 d.B. (Günstiger-Strom-Gesetz) | Plenum | § 75a ElWG: „Versorgungsinfrastrukturbeitrag", jährlich von Einspeisern ab 2027 | richtig; das Wort steht nur in der Plenarfassung | R | ja (Stromrecht) |
| 92/2025 | 313 d.B. | Ausschuss | Preisgesetz Art. II § 2 Abs. 1: Preisbestimmung bei Lenkungsmaßnahmen | richtig | R | ja |
| 97/2025 | 294 d.B. (Abgabenänderungsgesetz 2025) | Plenum | BAO § 131: Umsatzgrenze 30 000 → 45 000; § 132a: elektronischer Beleg gilt als erteilt | richtig | R | strittig (Sammelgesetz) |
| 111/2025 | 187 d.B. (Kündigungsfristen, Beiträge Bewachung/Reinigung) | Ausschuss | § 7 AVRAG, § 113 LAG: Umsetzung der Mindestlohnrichtlinie (EU) 2022/2041 | richtig | R | nein |
| 5/2026 | 366 d.B. (Finanzmarktsammelgesetz) | Plenum | § 23i BWG: FMA und OeNB müssen Auswirkungen makroprudenzieller Maßnahmen auf die Realwirtschaft erörtern; § 13 FMABG | richtig | R | nein |
| 6/2026 | 300 d.B. | Ausschuss | § 283 UGB: Zitat als Folge des neuen § 284 | richtig; **stand im Entwurf** | T | ja |
| 27/2026 | 404 d.B. | Ausschuss | § 1 Abs. 3 KMG: Befugnisse der FMA bei Veranlagungen | richtig | R | ja |
| 43/2026 | 504 d.B. | Ausschuss | § 17 Abs. 2 StVG: Verfahrensrecht im Beschwerdeverfahren | richtig; das StVG stand in keinem Entwurf | R | ja |
| 47/2026 | 449 d.B. | Plenum | § 55a EABG: Dokumentation der Genehmigungsverfahren (daneben, als „gleicher Paragraph" gezählt: § 59 Solaranlagen auf Parkplätzen ab 2030) | richtig | R | ja |
| 62/2026 | 523 d.B. (Budgetbegleitgesetz 2027–2028) | Ausschuss | AlVG: Altersteilzeitgeld gekürzt, Arbeitslosenversicherungspflicht ausgeweitet; GSVG § 27f: Gutschrift halbiert, dann gestrichen; AMPFG; SBBG; FAG | richtig | R | strittig (Sammelgesetz) |
| 63/2026 | 527 d.B. | Ausschuss | § 140a NO: „Über Vorschlag der Österreichischen Notariatskammer" | richtig | R | ja |
| 65/2026 | 532 d.B. (Sonderfach, Opioid-Substitution) | Ausschuss | §§ 6a, 9, 10, 14 ÄrzteG: Basisausbildung von neun auf sechs Monate | richtig | R | nein |
| 69/2026 | 525 d.B. | Ausschuss | § 1 Sterbeverfügungsgesetz: „oder erneuert", Folge der neuen Erneuerung | richtig | T | ja |
| 78/2026 | 497 d.B. (eine Anweisung, § 14 Abs. 5) | Ausschuss | §§ 7, 9, 20b, 27 BStG: Ladeinfrastruktur, Eingriff in Verträge mit Schutzzonen | richtig | R | strittig (Kurzinformation nennt nur „Novelle") |
| 81/2026 | 443 d.B. | Plenum | § 21 Abs. 6 NAG: Verweis erweitert | richtig | T | ja |
| 88/2026 | 592 d.B. | Ausschuss | BMSVG §§ 28–31, 35: Veranlagung, Härtefälle, Anhörung der OeNB entfällt | richtig; § 28 **stand im Entwurf** | R | ja |

Ergebnis: **Messung richtig in 22 von 22**; 2 von 68 Anweisungen standen
aber schon im Entwurf. **R in 16, T in 6.** Thema der Vorlage: nein in 4,
strittig in 3, ja in 15.

**Gegenproben: 28 Vorlagen, deren Text das Parlament änderte, ohne dass die
Messung einen unberührten Paragraphen fand.** Gelesen: 15 Begründungen im
Ausschussbericht, bei 13 Plenaränderungen der Unterschied Wort für Wort.

| BGBl. I | Vorlage | Station | was geändert wurde | neue Inhalte? |
|---|---|---|---|---|
| 28/2025 | 96 d.B. | Ausschuss | Einvernehmen eines weiteren Ministeriums | nein |
| 35/2025 | 89 d.B. | Ausschuss | Widerspruch zwischen Abs. 1 und 3 bereinigt | nein |
| 60/2025 | 186 d.B. | Ausschuss | neue Information an den Nationalrat; Inhalt der Strategie | **ja, im selben Paragraphen** |
| 76/2025 | 209 d.B. | Ausschuss | Steuerbefreiung verschoben, Redaktion | nein |
| 85/2025 | 250 d.B. | Ausschuss | Klarstellung § 1 Abs. 3 | nein |
| 116/2025 | 296 d.B. | Ausschuss | Pilotphase, „im Rahmen des Begutachtungsverfahrens wurde darauf hingewiesen" | nein (Antwort auf die Begutachtung) |
| 119/2025 | 253 d.B. | Ausschuss | Wohnsitzerfordernis entfällt; Präzisierungen „im Begutachtungsverfahren angemerkt" | **ja, im selben Paragraphen** |
| 18/2026 | 406 d.B. | Ausschuss | Platzhalter für ein Datum | nein |
| 19/2026 | 396 d.B. | Ausschuss | „bloß klarstellenden Charakter" | nein |
| 25/2026 | 367 d.B. | Ausschuss | Redaktion, Inkrafttreten verschoben | nein |
| 30/2026 | 446 d.B. | Ausschuss | ganzer Text neu gefasst („in der Fassung des Abänderungsantrages") | unklar, umgeschrieben |
| 38/2026 | 476 d.B. | Ausschuss | Inkrafttreten verschoben | nein |
| 44/2026 | 503 d.B. | Ausschuss und Plenum | neues Gesetz ganz neu gefasst (Begründung 47 680 Zeichen) | **ja, umgeschrieben** |
| 91/2026 | 625 d.B. | Ausschuss | Zitatfehler | nein |
| 11/2026 | 297 d.B. | Ausschuss (Plenum nicht gelesen) | Ernährungssouveränität als Zweck; Zustimmung des Hauptausschusses | **ja, im selben Paragraphen** |
| 41/2025 | 90 d.B. | Plenum | Anhänger der Klassen O1–O4 einbezogen | klein, im selben Paragraphen |
| 94/2025 | 308 d.B. | Plenum | Fristen, Überprüfung des Registers, Berichte an ENISA | **ja, im selben Paragraphen** |
| 17/2026 | 411 d.B. | Plenum | Verweis | nein |
| 20/2026 | 412 d.B. | Plenum | Daten des Inkrafttretens | nein |
| 21/2026 | 403 d.B. | Plenum | Informationspflicht der KommAustria; Verfassungsbestimmung gestrichen | **ja, im selben Paragraphen** |
| 39/2026 | 444 d.B. | Plenum | Asylverfahren: Fristen, Rechtsmittel gegenstandslos | **ja, im selben Paragraphen** |
| 40/2026 | 445 d.B. | Plenum | § 212 ABGB neu gefasst statt ergänzt | umgeschrieben |
| 59/2026 | 498 d.B. | Plenum | Daten des Inkrafttretens | nein |
| 60/2026 | 530 d.B. | Plenum | Daten des Inkrafttretens | nein |
| 68/2026 | 531 d.B. | Plenum | **neue Z 1a** (nikotinfreie Liquids nur in eigenen Nachfüllbehältern), vom Leser in eine geänderte Einheit gezogen | **ja**; § 10b war schon berührt |
| 84/2026 | 590 d.B. | Plenum | Vertriebene: Regel der Vorlage neu formuliert | umgeschrieben |
| 99/2026 | 626 d.B. | Plenum | Vertreter der Parteien im Lenkungsausschuss; Zweck der Datenverarbeitung | **ja, im selben Paragraphen** |
| 100/2026 | 573 d.B. | Plenum | Batteriespeicher in mehrere Bestimmungen aufgenommen | **ja, im selben Paragraphen** |

Ergebnis: **Keine der 28 trägt eine übersehene Anweisung zu einem
unberührten Paragraphen**; die Zählung verfehlt nach ihrer eigenen
Definition nichts. **Aber 11 der 28 tragen neue Inhalte** in Paragraphen,
die die Vorlage schon berührte, und 4 sind umgeschrieben. Ebenso stehen
unter den „gleicher Paragraph"-Einfügungen der Positiven neue Regeln:
§ 29b FAG (Zweckzuschuss an die Länder), § 59 EABG (Solaranlagen auf
Parkplätzen), die Beschränkung der Rehabilitation für Pensionsbeziehende in
ASVG, GSVG und BSVG (Plenum, BGBl. I Nr. 62/2026), § 27c BMSVG
(Härtefallauszahlung).

### 5.8 Wo die Messung schwach ist

1. **Der Paragraph als Einheit des Neuen ist eine Untergrenze.** Neue Regeln
   in schon berührten Paragraphen (11 von 28 Gegenproben) und angefügte neue
   Paragraphen („Nach § 418 wird folgender § 419 angefügt" zählt als § 418)
   fallen heraus.
2. **Regel oder Technik trennt keine Maschine.** 6 der 22 Positiven sind nur
   Technik. Die Begründung des Ausschusses sagt es meist in einem Satz
   („redaktionelle Richtigstellung", „Zitatfehler"), die des Plenums ist ein
   Scan.
3. **„Thema der Vorlage" ist ein Urteil**, und bei Sammelgesetzen
   (Budgetbegleitgesetz, Abgabenänderungsgesetz) ist jedes Thema eines.
   Für eine Zahl taugt es nicht.
4. **Der Leser zieht manchmal zwei Anweisungen in eine Einheit**
   (BGBl. I Nr. 68/2026, Z 27 und die neue Z 1a). Gefunden einmal in 13
   gelesenen Plenarfassungen; die Rate ist nicht gemessen.
5. **Der Abgleich mit dem Entwurf** geht über die Nummer des Paragraphen im
   gepaarten Artikel. Ein Entwurf, der anders nummeriert, täuscht ihn; ein
   PDF-Entwurf entzieht sich (1 Fall).
6. **Eine Periode, eine Mehrheit.** Unter einer anderen Koalition und in
   der GP XXVII (Textliste fehlt bei 306 Datensätzen) ist nichts gemessen.
7. **§ 27-Anträge:** Gegen andere Entwürfe als den der Vorlage ist nur
   stichprobenhaft verglichen (gegen alle gelesenen Texte: bei 563 d.B.
   stehen 3 von 4 Sätzen in einem anderen Text, vermutlich die feste Formel
   solcher Vorbelastungsgesetze; nicht nachgelesen).

### 5.9 Gibt es einen Maßstab?

- **§ 53 Abs. 3 GOG-NR** verlangt für Abänderungs- und Zusatzanträge im
  Plenum nur die Unterstützung von fünf Abgeordneten, **keinen inhaltlichen
  Zusammenhang** (gelesen in RIS). Den verlangt § 55 Abs. 1 für
  Entschließungsanträge und § 43 Abs. 3 GO-BR im Bundesrat (laut der
  Wiedergabe der Parlamentsseite, nicht selbst gelesen).
- **§ 27 Abs. 1 GOG-NR** verlangt für den eigenen Antrag eines Ausschusses
  den „inhaltlichen Zusammenhang". Ob er besteht, entscheidet das Haus; eine
  Zählung durch uns, welcher Antrag ihn hat, wäre ein Urteil.
- **GRECO, Empfehlung i (2016)**, spricht von „legislative drafts emanating
  both from government and from parliament", nicht von
  Abänderungsanträgen. Abs. 19 desselben Berichts hält die Auskunft fest,
  „last minute amendments affecting the substance and impact of a text are
  apparently not an issue in practice". Das ist eine Feststellung eines
  offiziellen Gremiums, die sich mit dieser Messung vergleichen ließe, kein
  Maßstab im Sinn von `framing.md`.
- Die Entschließung 200/E XXV. GP und § 9 Abs. 3 WFA-GV betreffen den
  Entwurf und die Vorlage, nicht den Ausschuss.

Ergebnis: Für „hinzugefügt ohne Begutachtung" gibt es keinen Maßstab, den
ein offizielles Gremium gesetzt hat. Eine Zahl wäre eine Tatsache des
Verfahrens (`framing.md`, „The conditions for taking part"), keine
Abweichung von einem Soll, und je Klub gar nicht zu zeigen.

## 6. Optionen

### Offener Punkt A: an der einzelnen Vorlage

- **A1, eingefügte Anweisungen als Tatsache an der Station.** Wo der
  Vergleich eine Einheit „neu" zeigt und weder Vorlage noch Entwurf den
  Paragraphen berühren: „Im Ausschuss eingefügt; stand nicht im Entwurf der
  Begutachtung". Kosten: klein, der Vergleich hat die Einheit schon; neu
  ist der Abgleich mit dem Entwurf (Paarung und Adresse sind da), ein Test,
  ein Lauf über die Periode. Lücke sagen, wo der Entwurf nur PDF ist.
- **A2, dazu die Begründung.** Den Satz der Begründung des Ausschusses an
  die eingefügte Einheit hängen („Zu Z 3 (§ 7 Abs. 8): …"). Kosten:
  mittel, ein neuer Leser für die Berichte; im Plenum nicht möglich (Scan).
- **A3, nichts zeigen.** Der Vergleich zeigt „neu" schon heute; ohne den
  Zusatz weiß niemand, dass das die Begutachtung nie sah.

Empfehlung **A1**: kleine Kosten, eine Tatsache, an der Stelle, an der
sie jemand braucht.

### Offener Punkt B: eine Zahl je Periode

- **B1, maschinell:** „Bei 22 von 90 Gesetzen aus einer begutachteten
  Vorlage fügte das Parlament Anweisungen zu nicht begutachteten
  Paragraphen ein." Kosten: gering. Hält nicht: 6 der 22 sind Technik, und
  die Zahl verschweigt neue Inhalte in schon berührten Paragraphen.
- **B2, gelesen:** dieselbe Zahl, jede Vorlage von Hand nach R/T eingeteilt
  (16 von 90), mit der Liste. Kosten: etwa 20 Vorlagen im Jahr, je
  15–30 Minuten Lesen, wie die Klassen der „Taken-up"-Lesung
  (`taken-up-reading`). Hält, solange die Einteilung offen liegt.
- **B3, keine Zahl, nur Tatsachen je Gesetz** (A1 und C1), bis ein
  Maßstab da ist oder die Lesung von B2 eine Periode lang gelaufen ist.

Empfehlung **B3** jetzt, **B2** als nächster Schritt, wenn die
Einteilung über eine Periode stabil bleibt. Keine Zahl je Klub: Für das
Einbringen gibt es keinen Maßstab, und die angenommenen Anträge bringt
erwartbar die Mehrheit ein.

### Offener Punkt C: die eigenen Anträge der Ausschüsse

- **C1, an der Vorlage und auf der Liste.** An der begutachteten Vorlage:
  „Aus der Beratung im Ausschuss entstand ein eigener Gesetzesantrag (562
  d.B.), ohne Begutachtung." Auf der Liste „ohne Begutachtung" diese Gesetze
  aus „nicht feststellbar" holen, wo die Satzzählung null Sätze aus der
  Vorlage findet; 522 d.B. (24 von 28 Sätzen) bliebe, was er ist. Kosten:
  klein bis mittel; „Bezug zu" liest die Seite schon, die Satzzählung ist
  neu und braucht eine Schwelle und eine Eichung (hier: 0 oder fast alles,
  nichts dazwischen). Die Entscheidung vom 14.11.2026 („related-consulted")
  ändert sich damit; das entscheidet der Maintainer.
- **C2, nur an der Vorlage zeigen**, die Liste lassen. Kosten: klein.
- **C3, nichts.**

Empfehlung **C1**: Das ist der Weg, auf dem in dieser Periode ganze
Gesetze neben einer begutachteten Vorlage entstehen, und die Seite sagt
heute darüber „nicht feststellbar", obwohl die Quelle es zeigt.

## 7. Offene Fragen

1. Gilt § 23b GOG-NR (Stellungnahmen zu Gesetzesvorschlägen) für einen
   Ausschussbericht und den Antrag eines Ausschusses, und wie lange wäre das
   Fenster? Median zwischen Bericht und Beschluss: 8 Tage bei geänderten
   Vorlagen, 1 Tag bei drei der 17 mit eingefügten Paragraphen; zweimal
   verzichtete das Haus auf die 24-stündige Auflage. Nicht geprüft.
2. Was sagte die Präsidentin des Nationalrates 2021 zum inhaltlichen
   Zusammenhang eines Abänderungsantrags (421/GO, 422/GO XXVII. GP)? Nicht
   gelesen; die Praxis des Hauses kann die Lage in 5.9 ändern.
3. Soll A1 auch zählen, was die Vorlage gegenüber dem Entwurf hinzufügt
   (Strafvollzugsgesetz in BGBl. I Nr. 43/2026)? Dieselbe Lücke, eine Station
   früher.
4. Die GP XXVII: Ohne Textliste bei 306 Datensätzen ginge es nur über den
   Beschluss des Nationalrates (BNR) oder das Bundesgesetzblatt.

## 8. Nicht geprüft

- § 55 GOG-NR und § 43 Abs. 3 GO-BR im Wortlaut (nur die Wiedergabe auf der
  Seite des Parlaments).
- Ob die acht neuen § 27-Anträge in einem anderen Ministerialentwurf als dem
  der Vorlage standen.
- Die Plenarbegründungen (Scans) und die Stenographischen Protokolle, in
  denen der Wortlaut abgedruckt ist (§ 53 Abs. 4 GOG-NR).
- Die Rate, mit der der Leser zwei Anweisungen in eine Einheit zieht.
- Die sechs Gesetze aus einem Antrag mit begutachtetem Text (Antragsweg).
- Andere Perioden.

## Nachvollziehen

Die Messung lief am 05. und 06.12.2026 mit den Modulen der Seite
(`classifySkippedLaws`, `findLawStations`, `parseLawUnits`,
`parseLawUnitsFromRis`, `diffLawPackage`, `addressOf`,
`findPlenaryAmendments`, `amendmentMoverClubsOf`, `relatedItemsOf`), aus
Skripten außerhalb des Repositorys. Wird A1 oder C1 gebaut, gehört die
Messung als `scripts/corpus/`-Skript ins Repository, damit sie wiederholbar
ist. Alle Anfragen gingen über `scripts/lib/http.ts`, eine je Sekunde; eine
Seite des Parlaments zu § 53 GOG-NR wurde einmal über ein Werkzeug außerhalb
dieses Wegs gelesen.
