# Was außerhalb der Stellungnahmen über einen Entwurf gesagt wird

**Stand 08.12.2026: entschieden und gebaut.** Die Parlamentskorrespondenz,
die Debatten im Plenum und die Tatsache einer Anhörung im Ausschuss stehen
auf den Seiten; Ministerrat, Presseaussendungen und Medien nicht. Diese Notiz
hält Lizenzen, Messungen und Gründe.

## 1. Frage

Über einen Entwurf wird nicht nur in Stellungnahmen gesprochen. Soll der
Monitor zeigen, was sonst öffentlich und amtlich über ihn gesagt wird: die
Parlamentskorrespondenz, die Debatte im Plenum, die Anhörungen im Ausschuss,
den Beschluss im Ministerrat und die Presseaussendung des Ministeriums zum
Beginn der Begutachtung?

Nicht Gegenstand, mit Grund:

- **Medienberichte.** Es gibt keine neutrale Quelle, also müsste jemand
  auswählen. Das ist redaktionelle Arbeit, die niemand auf Dauer trägt, und
  die Auswahl selbst wäre eine Wertung. Die Texte sind urheberrechtlich
  geschützt.
- **Positionen von Kammern, NGOs und Parteien außerhalb der Stellungnahmen.**
  Dieselben Gründe. Dazu ein Zerrbild: Wer laut ist, sähe wichtig aus, wer
  selten spricht, verschwände.
- **Soziale Medien.** Privatpersonen würden genannt, und der Abruf bräuchte
  Ressourcen Dritter zur Laufzeit. Beides schließt CLAUDE.md aus.

## 2. Kurze Antwort

- **Parlamentskorrespondenz: gebaut.** Jede Regierungsvorlage und fast jeder
  Initiativantrag verlinkt die Aussendungen über sich, unter CC BY 4.0, im
  Datensatz, den der Server ohnehin liest.
- **Debatte im Plenum: gebaut, mit Namen.** Jede Wortmeldung steht
  strukturiert im selben Datensatz.
- **Anhörungen im Ausschuss: nur die Tatsache, ohne Gästeliste.** Sie sind
  selten, stehen nur als Prosa im Bericht, und die Gäste sind oft
  Privatpersonen.
- **Ministerrat: nein.** Kein Schlüssel verbindet einen Vortrag an den
  Ministerrat mit einem Entwurf, und das Bundeskanzleramt erlaubt sicher nur
  das Verlinken.
- **Presseaussendung des Ministeriums: nein.** Keine gemeinsame Quelle, kein
  Schlüssel, ein Dutzend Websites.
- **Ein allgemeiner Link „Weiterlesen": nein.** Jede Suchmaschine wäre wieder
  eine Auswahl.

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
nur das Verlinken mit Quellenhinweis. Ob die Vortragstexte an den Ministerrat
als amtliche Werke (§ 7 UrhG) frei sind, ist eine Rechtsfrage, die hier nicht
entschieden wird.

Ein Link auf das Video in der Mediathek mit Zeitmarke braucht keine Lizenz.
Ein Ausschnitt im Monitor selbst wäre durch die Nutzungsbedingungen des
Parlaments wohl gedeckt (politische Bildung, nicht kommerziell), bliebe aber
widerrufbar, und die Rechte der gezeigten Personen müsste der Monitor selbst
klären. Ob Ausschnitte erlaubt sind, sagt die Seite nicht ausdrücklich. Ein
Ausschnitt aus einer Sendung des ORF ist ohne Zustimmung des ORF nur als
Zitat (§ 42f UrhG) möglich, und ein Link auf ORF ON hält höchstens 30 Tage.

## 4. Quellen

| Quelle | Wo | Schlüssel zum Entwurf |
|---|---|---|
| Parlamentskorrespondenz | `content.correspondence[]` im Detail-JSON jeder Vorlage und jedes Antrags: `{ title, date, url, additional }`, `url` mit Sprungmarke `#XXVII_I_01042` | der Gegenstand selbst |
| Wortmeldungen im Plenum | `content.phase[].stages[].reden` (Phasen „Plenarberatungen NR", „Plenarberatungen BR", „Erste Lesung NR"): Tabelle mit „Name und Klub", „Wortmeldungsart", „Protokoll" (`url`, `fund_von`, `fund_bis`, Seite), „Video" (Mediathek mit Zeitmarke) | der Gegenstand selbst |
| Debatte des Bundesrats ohne Liste | `stages[].fsth[]`: Seiten des Stenographischen Protokolls | der Gegenstand selbst |
| Anhörungen im Ausschuss | nur Prosa im Ausschussbericht („Berichterstattung", HTML) | der Bericht der Vorlage, eine Anfrage je Bericht |
| Ministerrat | Beschlussprotokolle und Vorträge je Sitzung auf bundeskanzleramt.gv.at, HTML-Liste mit PDF je Punkt; jeder Punkt mit „Zahl 2026-0.559.540" | keiner: RIS führt bei `Begut` keine Geschäftszahl (ein Datensatz vom 07.12.2026 gelesen) |
| Presseaussendung zum Beginn der Begutachtung | Website des jeweiligen Ministeriums, APA-OTS | keiner |

Korrespondenz und Wortmeldungen stehen im Detail-JSON, das der Server für
jede Vorlage und jeden Antrag schon liest; sie kosten keine Anfrage.

## 5. Befunde

Gemessen am 07.12.2026 an den Datensätzen, die der Server liest.

### 5.1 Parlamentskorrespondenz

| Gegenstand | mit Links | Links |
|---|---|---|
| Regierungsvorlagen XXVI. GP | 91 von 91 | 372 |
| Regierungsvorlagen XXVII. GP | 302 von 302 | 1.199 |
| Regierungsvorlagen XXVIII. GP | 92 von 92 | 354 |
| Initiativanträge XXVIII. GP | 181 von 183 | – |
| Ministerialentwürfe XXVI.–XXVIII. GP | 1 von 488 | – |

- **Die Korrespondenz beginnt mit der Regierungsvorlage.** Über den
  Ministerialentwurf, also die Begutachtung selbst, schreibt sie fast nie.
- **Je Gegenstand im Median 4 Aussendungen,** höchstens 49 (über 1.140
  Vorlagen und Anträge). Die Titel folgen dem Weg: „Neu im …ausschuss", der
  Ausschuss, „Nationalrat …", „Bundesrat …".
- **43 % der Aussendungen (915 von 2.135) behandeln mehrere Gegenstände.**
  Ihr Titel kann von einem anderen Gesetz sprechen: 1042 d.B. XXVII
  (Elementarpädagogik) verlinkt „Bundesrat gibt grünes Licht für umfassende
  Novelle zum Telekommunikationsgesetz". Die Sprungmarke führt auf den
  Abschnitt zur eigenen Vorlage (geprüft an pk1169/2021).
- Die Korrespondenz ist Berichterstattung des Parlaments. Ihre Titel
  enthalten Wertungen wie „grünes Licht"; als Zitat mit Quelle bleibt das
  ihre Stimme.

### 5.2 Debatte im Plenum

| | Vorlagen mit Wortmeldungen | Wortmeldungen | Pro | Contra | Regierungsbank | tatsächliche Berichtigung |
|---|---|---|---|---|---|---|
| XXVI. GP | 90 von 91 | 1.491 | 838 | 430 | 155 | 64 |
| XXVII. GP | 300 von 302 | 4.459 | 2.775 | 1.147 | 449 | 88 |
| XXVIII. GP | 83 von 92 | 1.670 | 988 | 462 | 165 | 54 |

- Die neun Vorlagen der XXVIII. GP ohne Wortmeldungen sind genau die neun,
  über die noch nicht abgestimmt war.
- **„Pro" und „Contra" sind die Art der Wortmeldung, nicht die Abstimmung.**
  Wer als Contra-Redner gemeldet ist, kann am Ende zustimmen. Die Spalte
  heißt beim Parlament „Wortmeldungsart"; so muss sie auch hier heißen.
- „Regierungsbank" ist ein Mitglied der Bundesregierung oder ein
  Staatssekretär („Regierungsbank Staatssektretär", 39 Mal, so
  geschrieben).
- Jede Wortmeldung hat eine Seite im Stenographischen Protokoll mit
  Sprungmarke und ein Video in der Mediathek mit Zeitmarke; beides sind Links
  auf die Seite des Parlaments.
- Die Liste nennt jede Rednerin und jeden Redner mit Namen und Klub, im
  Nationalrat als „(V)", im Bundesrat als „(V/W)" mit dem Land.

### 5.3 Anhörungen im Ausschuss

Gemessen mit `scripts/corpus/anhoerungen.ts --gp XXVII,XXVIII` am 08.12.2026.
Die Regel verlangt ein Wort für das, was in der Sitzung geschah: Sieben
Berichte nennen „Auskunftsperson" nur im Text eines Gesetzes oder in der
Begründung eines Volksbegehrens und zählen nicht.

| | XXVII. GP | XXVIII. GP |
|---|---|---|
| alle Ausschussberichte, mündliche Anhörung in der Prosa | 160 von 2.096 | 33 von 459 |
| Berichte zu einer Vorlage aus einem Ministerialentwurf | 8 von 286 (2,8 %) | 1 von 79 (1,3 %); schriftlich 2 |
| als Feld im Datensatz | 0 | 0 |

- Die meisten Anhörungen betreffen Berichte des Rechnungshofs, Volksbegehren
  und Anträge. Auf den Seiten der Anliegen ist eine Anhörung häufig:
  Volksbegehren 33 von 39 (XXVII) und 2 von 5 (XXVIII), Petitionen und
  Bürgerinitiativen 16 von 222 über ihren Sammelbericht.
- Das Vokabular ist breit (§ 40 GOG-NR, „Auskunftsperson", „Hearing",
  „beigezogen", sechs Schreibweisen für „Experten").
- Belegt ist je Bericht die Aussage „der Ausschuss hat Auskunftspersonen
  beigezogen", nicht eine Gästeliste; sie nennt oft Privatpersonen.

### 5.4 Ministerrat

- Beschlussprotokolle stehen je Sitzung als HTML-Seite und PDF, die Vorträge
  je Punkt als PDF mit Titel und Nummer („62/7"), zurück bis zur
  XXV. Regierungsperiode.
- Ein Abgleich mit einem Entwurf ginge nur über Titel und Datum, eine
  konstruierte Verbindung.
- Er brächte den Tag des Beschlusses und den Vortrag, der dem Vorblatt der
  Vorlage folgt (nicht gemessen).

### 5.5 Presseaussendung zum Beginn der Begutachtung

Jedes Ministerium auf der eigenen Website, manche zusätzlich über APA-OTS,
kein Schlüssel zum Entwurf, Lizenz je Website. Ein Leser je Ministerium bräche
bei jedem Umbau einer Website: der Aufwand der Länder ohne deren Ertrag.

## 7. Entscheidungen (08.12.2026)

1. **A1 und B2:** die Aussendungen mit Datum, Titel und Link auf den
   Abschnitt; die Wortmeldungen mit Name, Klub, Wortmeldungsart, Protokoll
   und Video. Dafür wurde die Regel zu Namen geändert: Wer ein öffentliches
   Amt hat, wird für eine eigene Handlung genannt, eine Handlung eines Klubs
   steht beim Klub, und nichts wird je Person gezählt
   (`docs/decisions/legal.md`).
2. **Ort:** an dem Schritt, an dem es geschah (Ausschuss, Nationalrat,
   Bundesrat).
3. **Reichweite:** auf jeder Seite, deren Datensatz die Felder trägt:
   Entwürfe über ihre Vorlage, Vorlagen, Anträge, Anliegen.
4. **C3 in kleiner Form:** am Schritt des Ausschusses die Tatsache, dass er
   Auskunftspersonen beigezogen hat, mit Link auf den Bericht; keine
   Gästeliste. Sagt der Bericht nichts, steht nichts
   (`server/utils/parliament/committeeHearing.ts`).
5. **Ministerrat nicht:** Er brächte einen Tag, der meist ein bis zwei Tage
   vor dem Einlangen im Parlament liegt, für einen Abgleich nach Titel gegen
   eine Website ohne Schnittstelle, deren Betreiber nur das Verlinken
   erlaubt. Neu zu prüfen, falls das Bundeskanzleramt eine Schnittstelle oder
   eine offene Lizenz anbietet.
6. **Volksbegehren:** Die Wortmeldungen stehen auch dort, als Tatsachen
   gelesen, obwohl das Parlament für Volksbegehren keine Lizenz nennt
   (`docs/decisions/anliegen.md`, „Licence").
7. **Titel der Parlamentskorrespondenz** werden unverändert zitiert, auch wo
   sie Personen nennen; `/datenschutz` sagt es.
8. **Keine Zahl der Wortmeldungen je Klub:** Die Redezeit folgt der Größe der
   Klubs; die Zahl läse sich als Einsatz eines Klubs
   (`docs/decisions/framing.md`, „Rejected alternatives").

## 8. Nicht geprüft

- Die Nutzungsbedingungen von APA-OTS und der einzelnen Ministerien.
- Ob die Geschäftszahl eines Vortrags an den Ministerrat im Begleitschreiben
  des Entwurfs oder der Vorlage beim Parlament wiederkehrt.
- Ob „Pro" und „Contra" in allen Perioden dieselbe Bedeutung haben.
