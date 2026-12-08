# Was außerhalb der Stellungnahmen über einen Entwurf gesagt wird

**Stand 07.12.2026.** Forschungsnotiz. Sie erhebt und empfiehlt; sie baut
nichts.

## 1. Frage

Über einen Entwurf wird nicht nur in Stellungnahmen gesprochen. Soll der
Monitor zeigen, was sonst öffentlich und amtlich über ihn gesagt wird: die
Parlamentskorrespondenz, die Debatte im Plenum, die Anhörungen im Ausschuss,
den Beschluss im Ministerrat und die Presseaussendung des Ministeriums zum
Beginn der Begutachtung? Und, als kleinster Schritt, ein neutraler Link
„Weiterlesen"?

Nicht Gegenstand, mit Grund:

- **Medienberichte.** Es gibt keine neutrale Quelle, also müsste jemand
  auswählen. Das ist redaktionelle Arbeit, die niemand auf Dauer trägt
  (`docs/decisions/routes.md`: „no upkeep that somebody has to carry by
  hand"), und die Auswahl selbst wäre eine Wertung (`framing.md`). Die Texte
  sind urheberrechtlich geschützt.
- **Positionen von Kammern, NGOs und Parteien außerhalb der Stellungnahmen.**
  Dieselben Gründe. Dazu ein Zerrbild: Wer laut ist, sähe wichtig aus, wer
  selten spricht, verschwände.
- **Soziale Medien.** Privatpersonen würden genannt, und der Abruf bräuchte
  Ressourcen Dritter zur Laufzeit. Beides schließt CLAUDE.md aus.

## 2. Kurze Antwort

Ja, für zwei Quellen des Parlaments; für den Rest nein oder noch nicht.

- **Parlamentskorrespondenz: bauen.** Jede Regierungsvorlage und fast jeder
  Initiativantrag verlinkt die Aussendungen über sich, mit Titel, Datum und
  Sprungmarke auf den eigenen Abschnitt. Lizenz CC BY 4.0, Text inklusive.
  Das Feld steht im Datensatz, den der Server ohnehin liest: keine neue
  Anfrage, keine Betriebskosten.
- **Debatte im Plenum: bauen, ohne Namen.** Jede Wortmeldung steht
  strukturiert im selben Datensatz: Klub, „Pro" oder „Contra", Seite im
  Stenographischen Protokoll, Video. Die Protokolle sind freie Werke. Nach
  der geltenden Regel steht ein Klub mit seinem Namen, nie eine Abgeordnete
  oder ein Abgeordneter mit dem eigenen (`framing.md`); Namen wären eine
  Entscheidung des Maintainers.
  *Überholt durch die Entscheidung vom 08.12.2026 (§ 7, Punkt 1): gebaut
  mit Namen; wer ein öffentliches Amt hat, wird für die eigene Wortmeldung
  genannt.*
- **Anhörungen im Ausschuss: nicht jetzt.** Selten (bei Vorlagen aus einem
  Ministerialentwurf 2,8 % und 1,3 % der Berichte), nur als Prosa, und die
  Gäste sind oft Privatpersonen.
- **Ministerrat: nur verlinken oder lassen.** Kein Schlüssel verbindet einen
  Vortrag an den Ministerrat mit einem Entwurf. Das Bundeskanzleramt erlaubt
  das Verlinken, nicht die Weiterverwendung.
- **Presseaussendung des Ministeriums: lassen.** Keine gemeinsame Quelle,
  kein Schlüssel, ein Dutzend Websites.
- **Ein allgemeiner Link „Weiterlesen": lassen.** Die Parlamentskorrespondenz
  ist genauer, und jede Suchmaschine wäre wieder eine Auswahl.

## 3. Lizenz

| Quelle | Lizenz, Wortlaut | URL, gelesen 07.12.2026 |
|---|---|---|
| Parlamentskorrespondenz | „Die Aussendungen der Parlamentskorrespondenz sind unter der Lizenz CC BY 4.0 nutzbar. Die erlaubte Weiterverwendung beinhaltet die Ergebnislisten der Filter und der API als auch die Detailseiten inklusive Text der Parlamentskorrepsondenz." | parlament.gv.at/recherchieren/open-data/daten-und-lizenz/parlamentskorrespondenz/index.html |
| Stenographische Protokolle | „… sind die Ergebnislisten der Filter und der API als Open Data unter der Lizenz CC BY 4.0 zur Verwendung freigegeben. Darüber hinaus sind bei Protokollen auch die Dokumente freie Werke und somit ohne Lizenzierung frei nutzbar. Dies trifft ausschließlich auf die Stenographischen Protokolle der Sitzungen des Nationalrats und des Bundesrats zu." | …/daten-und-lizenz/stenographische-protkolle/index.html |
| Plenarsitzungen | „… Ergebnislisten der Filter und der API als Open Data … unter der Lizenz CC BY 4.0 freigegeben. Die Informationen auf den Geschichtsseiten der Plenarsitzungen sind mit CC BY 4.0 lizensiert." | …/daten-und-lizenz/plenarsitzungen/index.html |
| Regierungsvorlagen (die Liste der Wortmeldungen und die Links der Korrespondenz stehen auf ihrer Geschichtsseite) | „Die Informationen auf den Geschichtsseiten der Regierungsvorlagen können unter der Lizenz CC BY 4.0 verwendet werden. Der Bereich der Stellungnahmen … [ist] ausdrücklich davon ausgeschlossen." | …/daten-und-lizenz/regierungsvorlagen/index.html |
| Anträge | CC BY 4.0 für Ergebnislisten, Dokumente freie Werke, Stellungnahmen ausgenommen (schon in `docs/api-exploration.md`, gelesen 05.12.2026) | …/daten-und-lizenz/antraege/index.html |
| Bundeskanzleramt (Ministerrat) | „Eine öffentliche Verwendung der Informationen/Services darf nur mit unserer Zustimmung und unter Nennung sowie Ersichtlichmachung der Quelle erfolgen. Das bloße Verlinken auf unsere Inhalte unter gleichzeitigem Quellhinweis steht jedermann frei und bedarf keiner besonderen Genehmigung." Darüber, im Impressum: „Die Wiedergabe mit Quellenangabe ist vorbehaltlich anderslautender Bestimmungen gestattet." | bundeskanzleramt.gv.at/impressum-copyright.html |
| Presseaussendungen der Ministerien, APA-OTS | nicht geprüft | – |
| Videos der Mediathek des Parlaments | Keine offene Lizenz. Inhalte mit „© Parlamentsdirektion" dürfen unentgeltlich genutzt werden, „ausschließlich" „für politische Berichterstattung", „im Bereich der politischen Bildung" und „für private, nicht kommerzielle Zwecke". Quellenangabe „© Parlamentsdirektion / Name von Urheberin oder Urheber". „Jede Nutzerin und jeder Nutzer von Inhalten hat das Vorliegen von Rechten Dritter selbst zu klären." Die Parlamentsdirektion kann eine Nutzung „im Einzelfall jederzeit" untersagen. CC-Lizenzen nennt die Seite nur für Open Data. | parlament.gv.at/services/hilfe/nutzungsbedingungen |
| ORF ON (etwa „Hohes Haus") | Keine Lizenz zur Weiterverwendung. Abrufbar sind „Nachrichtensendungen und Sendungen zur politischen Information" höchstens 30 Tage nach der Ausstrahlung (§ 4e Abs. 4 Z 2 ORF-G, Fassung seit 01.01.2024), danach nur, wenn der ORF sie in ein Archiv „mit zeit- und kulturgeschichtlichen Inhalten" übernimmt (Z 3, unbefristet). | ris.bka.gv.at, ORF-G § 4e; der.orf.at/orfon-hilfe |

Die beiden Sätze des Bundeskanzleramts widersprechen einander zum Teil
(Wiedergabe gestattet; öffentliche Verwendung nur mit Zustimmung). Sicher ist
nur das Verlinken mit Quellenhinweis.

Für Option B heißt das: Ein Link auf das Video in der Mediathek mit
Zeitmarke braucht keine Lizenz. Ein Ausschnitt im Monitor selbst wäre durch
die Nutzungsbedingungen des Parlaments wohl gedeckt (politische Bildung,
nicht kommerziell), bliebe aber widerrufbar, und die Rechte der gezeigten
Personen müsste der Monitor selbst klären. Ob Ausschnitte erlaubt sind, sagt
die Seite nicht ausdrücklich. Ein Ausschnitt aus einer Sendung des ORF ist
ohne Zustimmung des ORF nur als Zitat (§ 42f UrhG) möglich, und ein Link auf
ORF ON hält höchstens 30 Tage.

Ob die Vortragstexte an den Ministerrat als amtliche Werke (§ 7 UrhG) frei
sind, ist eine Rechtsfrage, die hier nicht entschieden wird.

## 4. Quellen

| Quelle | Wo | Schlüssel zum Entwurf | Abfrage |
|---|---|---|---|
| Parlamentskorrespondenz | `content.correspondence[]` im Detail-JSON jeder Vorlage und jedes Antrags: `{ title, date, url, additional }`, `url` mit Sprungmarke `#XXVII_I_01042` | der Gegenstand selbst | keine neue: der Server liest den Datensatz schon |
| Wortmeldungen im Plenum | `content.phase[].stages[].reden` (Phasen „Plenarberatungen NR", „Plenarberatungen BR", „Erste Lesung NR"): Tabelle mit „Name und Klub", „Wortmeldungsart", „Protokoll" (`url`, `fund_von`, `fund_bis`, Seite), „Video" (Mediathek mit Zeitmarke) | der Gegenstand selbst | keine neue |
| Debatte des Bundesrats ohne Liste | `stages[].fsth[]`: Seiten des Stenographischen Protokolls | der Gegenstand selbst | keine neue |
| Anhörungen im Ausschuss | nur Prosa im Ausschussbericht („Berichterstattung", HTML) | der Bericht der Vorlage | eine Anfrage je Bericht; Messgerät `scripts/corpus/anhoerungen.ts` |
| Ministerrat | Beschlussprotokolle und Vorträge je Sitzung auf bundeskanzleramt.gv.at, HTML-Liste mit PDF je Punkt; jeder Punkt mit „Zahl 2026-0.559.540" | keiner: RIS führt bei `Begut` keine Geschäftszahl (ein Datensatz vom 07.12.2026 gelesen: Titel, Kurztitel, Abkürzung, einbringende Stelle, Fristen) | Website, keine Schnittstelle |
| Presseaussendung zum Beginn der Begutachtung | Website des jeweiligen Ministeriums, APA-OTS | keiner | Website je Ministerium |

## 5. Befunde

Gemessen an den Caches der Messgeräte (`.cache/rv-latency`,
`.cache/anhoerungen`, `.cache/antraege`, `.cache/stations`), also an den
Datensätzen, die der Server liest. Abgefragt am 07.12.2026 wurden nur die
fünf Lizenzseiten, vier Seiten des Bundeskanzleramts, ein RIS-Datensatz und
eine Aussendung der Parlamentskorrespondenz, eine Anfrage nach der anderen.

### 5.1 Parlamentskorrespondenz

| Gegenstand | mit Links | Links |
|---|---|---|
| Regierungsvorlagen XXVI. GP | 91 von 91 | 372 |
| Regierungsvorlagen XXVII. GP | 302 von 302 | 1.199 |
| Regierungsvorlagen XXVIII. GP | 92 von 92 | 354 |
| Regierungsvorlagen XXVII. und XXVIII. GP, Cache der Anhörungen | 476 von 476 | – |
| Initiativanträge XXVIII. GP | 181 von 183 | – |
| Ministerialentwürfe XXVI.–XXVIII. GP | 1 von 488 | – |

- **Die Korrespondenz beginnt mit der Regierungsvorlage.** Über den
  Ministerialentwurf, also die Begutachtung selbst, schreibt sie fast nie.
  Auf der Seite eines Entwurfs erschiene sie erst an der Station
  „Regierungsvorlage" und danach.
- **Je Gegenstand im Median 4 Aussendungen,** höchstens 49 (über 1.140
  Vorlagen und Anträge). Die Titel folgen dem Weg: „Neu im …ausschuss",
  der Ausschuss, „Nationalrat …", „Bundesrat …".
- **43 % der Aussendungen (915 von 2.135) behandeln mehrere Gegenstände.**
  Ihr Titel kann von einem anderen Gesetz sprechen: 1042 d.B. XXVII
  (Elementarpädagogik) verlinkt „Bundesrat gibt grünes Licht für umfassende
  Novelle zum Telekommunikationsgesetz". Die Sprungmarke führt auf den
  Abschnitt zur eigenen Vorlage; in dieser Aussendung stehen vier solche
  Marken, darunter `XXVII_I_01042` (geprüft an pk1169/2021).
- Die Korrespondenz ist Berichterstattung des Parlaments, keine Wertung des
  Monitors. Ihre Titel enthalten trotzdem Wertungen wie „grünes Licht". Als
  Zitat mit Quelle bleibt das ihre Stimme.

### 5.2 Debatte im Plenum

| | Vorlagen mit Wortmeldungen | Wortmeldungen | Pro | Contra | Regierungsbank | tatsächliche Berichtigung |
|---|---|---|---|---|---|---|
| XXVI. GP | 90 von 91 | 1.491 | 838 | 430 | 155 | 64 |
| XXVII. GP | 300 von 302 | 4.459 | 2.775 | 1.147 | 449 | 88 |
| XXVIII. GP | 83 von 92 | 1.670 | 988 | 462 | 165 | 54 |

- Die neun Vorlagen der XXVIII. GP ohne Wortmeldungen sind genau die neun,
  über die im Cache noch nicht abgestimmt ist (ohne `vote`).
- **„Pro" und „Contra" sind die Art der Wortmeldung, nicht die Abstimmung.**
  Wer als Contra-Redner gemeldet ist, kann am Ende zustimmen. Die Spalte
  heißt beim Parlament „Wortmeldungsart"; so muss sie auch hier heißen.
- „Regierungsbank" ist ein Mitglied der Bundesregierung oder ein
  Staatssekretär („Regierungsbank Staatssektretär", 39 Mal, so
  geschrieben).
- Jede Wortmeldung hat eine Seite im Stenographischen Protokoll mit
  Sprungmarke und ein Video in der Mediathek mit Zeitmarke. Beides ist ein
  Link auf die Seite des Parlaments; der Monitor müsste nichts davon lesen.
- **Die Liste nennt jede Rednerin und jeden Redner mit Namen und Klub,** im
  Nationalrat als „(V)", im Bundesrat als „(V/W)" mit dem Land.
  Nach der geltenden Regel steht ein Klub mit seinem Namen, nie eine
  Abgeordnete oder ein Abgeordneter mit dem eigenen
  (`docs/decisions/framing.md`, „A Klub is named where the source names
  it", 05.12.2026), und Mitglieder des Bundesrats werden nie genannt
  (`docs/decisions/parliament.md`). Eine Liste ohne Namen ist möglich: Klub,
  Art, Protokoll, Video.
  *Überholt durch die Entscheidung vom 08.12.2026 (§ 7, Punkt 1): Mitglieder
  des Nationalrats und des Bundesrats werden für ihre eigene Wortmeldung
  genannt (`docs/decisions/legal.md`); dieser Absatz gibt die Regel wieder,
  die beim Schreiben galt.*

### 5.3 Anhörungen im Ausschuss

Neu gemessen mit `scripts/corpus/anhoerungen.ts --gp XXVII,XXVIII` aus dem
Cache:

| | XXVII. GP | XXVIII. GP |
|---|---|---|
| alle Ausschussberichte, mündliche Anhörung in der Prosa | 166 von 2.096 (7,9 %) | 34 von 459 (7,4 %) |
| Berichte zu einer Regierungsvorlage | 21 von 362 (5,8 %) | 7 von 114 (6,1 %) |
| Berichte zu einer Vorlage aus einem Ministerialentwurf (was die Seiten eines Entwurfs erreichen) | 8 von 286 (2,8 %) | 1 von 79 (1,3 %); schriftlich 2 |
| als Feld im Datensatz | 0 | 0 |

Die meisten Anhörungen betreffen Berichte des Rechnungshofs, Volksbegehren
und Anträge, nicht die Gesetze aus einem Ministerialentwurf. Das Vokabular
ist breit (§ 40 GOG-NR, „Auskunftsperson", „Hearing", „beigezogen", sechs
Schreibweisen für „Experten"). Die Gästelisten nennen oft Privatpersonen.

Nach Art des Gegenstands, über den berichtet wird (XXVII. GP, mündlich;
Art wie in Liste 101): Vorlagen der Art I, also Regierungsvorlagen und
Volksbegehren zusammen, 55 von 507 Berichten, Anträge 25 von 1.231,
Bürgerinitiativen 10 von 20. In 25 Berichten nennen die Absätze die
Bevollmächtigten eines Volksbegehrens. Auf den Seiten der Anliegen ist eine
Anhörung also häufig, bei Bürgerinitiativen in jedem zweiten Bericht.

Gelesen am 08.12.2026 (Absätze aus `--snippets`, Namen maskiert): Die
Treffer der Regeln sind Anhörungen, bis auf sieben Berichte, in denen
„Auskunftsperson" nur im Text eines Gesetzes oder in der Begründung eines
Volksbegehrens steht (XXVII: 33, 112, 570, 725, 2447, 2709 d.B.; XXVIII:
519 d.B.). Die erste Durchsicht hat sie übersehen; der Bau hat sie gefunden,
und die Regel verlangt seither ein Wort für das, was in der Sitzung geschah
(160 statt 166 und 33 statt 34 Berichte); die 68 und 289 verworfenen Absätze mit
einem Anhörungswort sind Erläuterungen zum Inhalt eines Gesetzes
(„Anhörungsrecht des Beschuldigten", eine Expertengruppe der EU) oder
stehen in einem Bericht, den eine Regel schon trifft (70 d.B. XXVIII,
„Nach Abschluss des Hearings"). Je Bericht ist die Aussage „der Ausschuss
hat Auskunftspersonen beigezogen" damit belegt; eine Gästeliste nicht, und
sie nennt Privatpersonen. Die Regel „Auskunftsperson" trifft oft den Absatz
der Debatte, der neben den Abgeordneten die Auskunftspersonen nennt.

### 5.4 Ministerrat

- Beschlussprotokolle stehen je Sitzung als HTML-Seite und PDF, die Vorträge
  je Punkt als PDF mit Titel und Nummer („62/7"), zurück bis zur
  XXV. Regierungsperiode.
- Jeder Punkt trägt eine Geschäftszahl des Ministeriums. RIS führt bei
  `Begut` keine; ob sie mit einer Zahl im Begleitschreiben des Entwurfs beim
  Parlament übereinstimmt, ist nicht geprüft.
- Ein Abgleich ginge also nur über Titel und Datum, eine konstruierte
  Verbindung. Nach `docs/decisions/parliament.md` („Joins") darf ein Treffer
  daraus mit Link gezeigt werden, ein Fehlen nie.
- Was er brächte: den Tag des Beschlusses (den `app/utils/spine.ts` heute
  aus dem Einlangen im Parlament vermutet) und den Vortrag, der die Vorlage
  in eigenen Worten begründet. Inhaltlich ist der Vortrag meist ein Auszug
  aus dem Vorblatt der Vorlage, die der Monitor schon zeigt; nicht gemessen.

### 5.5 Presseaussendung zum Beginn der Begutachtung

Keine gemeinsame Quelle: jedes Ministerium auf der eigenen Website, manche
zusätzlich über APA-OTS. Kein Schlüssel zum Entwurf, Lizenz je Website.
Eine Lösung bräuchte einen Leser je Ministerium, der bei jedem Umbau einer
Website bricht. Das ist der Aufwand der Länder ohne deren Ertrag.

### 5.6 Kosten

Parlamentskorrespondenz und Wortmeldungen kosten im Betrieb nichts: beide
stehen im Detail-JSON, das der Server für jede Vorlage und jeden Antrag
schon liest. Neu wären zwei Felder im Parser und im Cache, ein Abschnitt
oder eine Zeile auf der Seite, die Quelle auf `/quellen`.

## 6. Optionen

### A. Parlamentskorrespondenz

| Option | Kosten | Ertrag |
|---|---|---|
| **A1. Liste an der Vorlage: Datum, Titel als Zitat, Link auf den Abschnitt** | Parser für ein Feld, eine Liste, Eintrag auf `/quellen`; der Hinweis, dass eine Aussendung mehrere Gegenstände behandeln kann | Was im Ausschuss, im Nationalrat und im Bundesrat geschah, in Worten des Parlaments, an der Station, an der es geschah |
| A2. Nur ein Link „Berichte der Parlamentskorrespondenz (4)" auf die Seite der Vorlage beim Parlament | fast nichts | Die Zahl ohne Inhalt; der Leser sucht selbst |
| A3. Lassen | nichts | – |

**Empfehlung: A1.** Bei vielen Aussendungen die neuesten fünf und „alle beim
Parlament".

### B. Debatte im Plenum

| Option | Kosten | Ertrag |
|---|---|---|
| B0. Eine Zeile je Kammer: „Debatte im Nationalrat am …, 12 Wortmeldungen", Link auf das Protokoll und das Video | ein Feld, eine Zeile | Der Weg zur Debatte, ohne Inhalt |
| **B1. Wie B0, darunter je Wortmeldung Klub, Wortmeldungsart, Protokoll, Video, ohne Namen** | dazu eine Tabelle; die Wortmeldungsart erklärt („nicht die Abstimmung") | Wer in welcher Reihenfolge wofür gesprochen hat, jede Rede einen Klick entfernt |
| B2. Wie B1 mit Namen | dazu eine Entscheidung gegen die Regel vom 05.12.2026, ein Satz auf `/datenschutz` | Eine Rede ist leichter zu finden; das Video zeigt den Namen ohnehin |

**Empfehlung: B1.** Ohne Namen steht die Liste in der geltenden Regel. Der
Name hilft wenig, denn wer die Rede öffnet, sieht ihn. Keine Summe je Klub
aus Pro und Contra: Sie läse sich als Abstimmung, und die steht schon da.

### C. Anhörungen, Ministerrat, Presseaussendungen, „Weiterlesen"

| Option | Kosten | Ertrag |
|---|---|---|
| **C1. Lassen, auf `/datenlage` als nicht verfolgt nennen** | ein Satz je Quelle | Ehrlich, was fehlt und warum |
| C2. Ministerrat als konstruierter Abgleich nach Titel und Datum, nur Treffer mit Link | Leser für eine Website ohne Schnittstelle, Messung der Trefferquote, Wartung | Tag des Beschlusses, Vortrag |
| C3. Anhörungen aus der Prosa des Berichts | Leser mit breitem Vokabular, Filter gegen Privatpersonen, Messung | Bei 1 bis 3 % der Entwürfe ein Hinweis auf die Anhörung |

**Empfehlung: C1.** Den Ministerrat erneut prüfen, falls das
Bundeskanzleramt eine Schnittstelle oder eine offene Lizenz anbietet;
Anhörungen, falls das Parlament sie als Feld führt.

## 7. Entscheidungen (08.12.2026)

1. **A1** und **B2**: die Aussendungen mit Datum, Titel und Link auf den
   Abschnitt; die Wortmeldungen mit Name, Klub, Wortmeldungsart, Protokoll
   und Video. Dafür wurde die Regel zu Namen geändert: Wer ein öffentliches
   Amt hat, wird für eine eigene Handlung genannt, eine Handlung eines
   Klubs steht beim Klub, und nichts wird je Person gezählt
   (`docs/decisions/legal.md`). Die Empfehlung B1 dieser Notiz beruhte auf
   der alten Regel.
2. **Ort**: an dem Schritt, an dem es geschah (Ausschuss, Nationalrat,
   Bundesrat).
3. **Reichweite**: auf jeder Seite, deren Datensatz die Felder trägt:
   Entwürfe über ihre Vorlage, Vorlagen, Anträge, Anliegen.
4. **C3** in kleiner Form, nach der zweiten Durchsicht oben (5.3): am
   Schritt des Ausschusses die Tatsache, dass er Auskunftspersonen
   beigezogen hat, mit Link auf den Bericht; keine Gästeliste. Wert für
   Organisationen: die Anhörung ist neben der Stellungnahme der zweite Weg
   in die Gesetzgebung, und auf den Seiten der Anliegen der Regelfall.
   **Gebaut am 08.12.2026** (`server/utils/parliament/committeeHearing.ts`,
   `docs/decisions/parliament.md`): „Der Ausschuss hat Auskunftspersonen
   angehört (laut Bericht)." am Schritt des Ausschusses, mit dem Begriff
   „Auskunftspersonen" zum Aufklappen; sagt der Bericht nichts, steht
   nichts. Die Regeln des Messskripts stehen seither einmal, im Modul; beim
   Umzug blieben die Zahlen gleich (166 von 2.096 und 34 von 459). Beim
   erneuten Lesen am selben Tag zählten sieben Berichte nur über
   „Auskunftsperson" im Text eines Gesetzes oder im zitierten Text eines
   Volksbegehrens; die Regel verlangt seither die Sitzung: 160 von 2.096
   (XXVII. GP) und 33 von 459 (XXVIII. GP), zu einer Vorlage aus einem
   Ministerialentwurf unverändert 8 von 286 und 1 von 79. Auf den Seiten:
   Volksbegehren 33 von 39 und 2 von 5, Petitionen und Bürgerinitiativen
   16 von 222 über ihren Sammelbericht, der nur zählt, wo seine Anhörung
   das Anliegen nennt.
5. **C2 nicht**: Der Ministerrat brächte einen Tag, der meist ein bis zwei
   Tage vor dem Einlangen im Parlament liegt, und einen Vortrag, der dem
   Vorblatt folgt; dafür einen Abgleich nach Titel gegen eine Website ohne
   Schnittstelle, deren Betreiber nur das Verlinken erlaubt.
6. **Volksbegehren**: Die Wortmeldungen stehen auch dort, als Tatsachen
   gelesen, obwohl das Parlament für Volksbegehren keine Lizenz nennt
   (`docs/decisions/anliegen.md`, „Licence").
7. **Titel der Parlamentskorrespondenz** werden unverändert zitiert, auch
   wo sie Personen nennen; `/datenschutz` sagt es
   (`docs/decisions/legal.md`).
8. **Keine Zahl der Wortmeldungen je Klub**: Die Redezeit folgt der Größe
   der Klubs; die Zahl läse sich als Einsatz eines Klubs
   (`docs/decisions/framing.md`, „Rejected alternatives").
9. **„Parlament" bleibt eine Station**; ihre Zeile im Strang nennt den
   Schritt (Ausschuss, Nationalrat, Bundesrat) und führt zu seinem
   Abschnitt (`docs/decisions/ui.md`).

## 8. Nicht geprüft

- Die Nutzungsbedingungen von APA-OTS und der einzelnen Ministerien.
- Ob die Geschäftszahl eines Vortrags an den Ministerrat im Begleitschreiben
  des Entwurfs oder der Vorlage beim Parlament wiederkehrt.
- Ob die Sprungmarke jeder Aussendung auf einen Abschnitt trifft; geprüft an
  einer.
- Ob „Pro" und „Contra" in allen Perioden dieselbe Bedeutung haben.
