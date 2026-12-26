# Petitionen an die Landtage und an das Europäische Parlament

**Status:** Erhoben am 15.11., 04.12. und 11.12.2026; nichts davon ist
gebaut. Die Petition an das Europäische Parlament bleibt ein Link. Von den
Ländern käme Oberösterreich zuerst; ob gebaut wird, entscheidet der
Maintainer („Nicht gebaut", unten). Auf `/wege` steht die Petition an den
Landtag als Zeile mit dem Recht je Land (Abschnitt 5).

**Frage:** Welche Petitionen außerhalb des Nationalrats lassen sich
verfolgen, aus welcher Quelle, und was erlaubt sie?

Maßstab sind die drei Bedingungen aus `docs/decisions/routes.md`: eine
amtliche, maschinenlesbare Quelle mit geprüfter Weiterverwendung; genug
Fälle; keine Pflege von Hand. Dazu die Regeln, die für Anliegen an den
Nationalrat gelten: Privatpersonen werden gezählt, nie genannt; Texte von
Bürgerinnen und Bürgern werden verlinkt, nie abgerufen.

## 1. Petition an das Europäische Parlament

**Rechtsgrundlage.** Art. 227 AEUV; Art. 232 und 233 der Geschäftsordnung
des Parlaments. Der Petitionsausschuss (PETI) prüft die Zulässigkeit, kann
die Petition behandeln, die Einbringerin oder den Einbringer einladen, einen
Bericht oder eine Entschließung vorschlagen und die Kommission, den Rat oder
eine Behörde eines Mitgliedstaats um Stellungnahme bitten (Art. 233 Abs. 6).
Eine Pflicht zu einem bestimmten Ergebnis gibt es nicht (EPRS-Briefing PE
767.225, 2025).

**Fälle.** In der neunten Wahlperiode 6.991 Petitionen, 1.217 bis 1.573 im
Jahr (2019 bis 2023). Wie viele Österreich betreffen, ist nicht gelesen (im
Briefing nur als Grafik).

**Quelle.** Das Petitionsportal
(`https://www.europarl.europa.eu/petitions/en/show-petitions`) bietet eine
Suche nach Stichwort, Jahr, Thema, Status und betroffenem Land, aber keinen
Download und keine Schnittstelle; die Ergebnisse baut die Seite erst im
Browser auf. Die dokumentierte Open-Data-API des Parlaments
(`https://data.europarl.europa.eu/api/v2`, CC BY 4.0) führt **keine
Petitionen**: `/documents?work-type=NOTICE_MEMBERS_PETI` antwortet 204 (ohne
Inhalt), ihre Beschreibung kennt das Wort „petition" nicht. Kein Feld
verknüpft eine Petition mit einem Rechtsakt.

**Zugang für Programme.** `www.europarl.europa.eu` antwortet einem Skript
auf jede Adresse mit HTTP 403, auch auf `/robots.txt`.

**Weiterverwendung.** Rechtlicher Hinweis des Parlaments: „As a general
rule, the reuse (reproduction or use) of textual data and multimedia items
… is authorised, for personal use or for further non-commercial or
commercial dissemination, provided that the entire item is reproduced and
the source is acknowledged." Und: „The user undertakes not to seek to
circumvent the technical measures put in place to protect documents and
multimedia items". Ein Leser, der die Sperre für Programme umginge, stünde
gegen diesen Satz.

**Unterstützen und Personendaten.** Unterstützen lässt sich eine Petition nur
mit einem Konto des Portals; „For privacy reasons, only the number of
supporters is visible to the public and petitioner." Der Datenschutzhinweis
des Portals: „registered petitions are public documents. This means that your
identity, the number given to the petition and the personal data contained
therein … may be made available on the internet website of the European
Parliament."

**Ergebnis:** verlinken, nicht verfolgen.

## 2. Überblick je Land

| Land | Quelle | Fälle | Weiterverwendung und Zugang | Lesbar |
|---|---|---|---|---|
| Oberösterreich | Landtagsinformationssystem, Typen „PET" und „PETAT" (Beantwortung) | 279 in der XXIX. GP, 270 Beantwortungen | Nutzungsbedingungen des Landes: zur Weiterverwendung frei, mit Quelle | ja |
| Burgenland | Domino-Ansichten des Landtags | 52 in der XXII. GP, 3 in der XXIII. | das Impressum des Landtags sagt nichts dazu | ja |
| Vorarlberg | Landtagsinformationssystem (LIS), Typ „Petition" | 86 seit 1979, zuletzt vier im Jahr | CC BY 4.0 laut Eintrag auf data.gv.at | ja, aber keine Antwort und kein Ergebnis |
| Niederösterreich | Register des Landtags, Typ „Eingabe an den Landtag" | 51 seit 2015 | das Impressum verlangt eine schriftliche Genehmigung | erst mit Genehmigung |
| Salzburg | Petitionsportal des Landes | 25 seit November 2017 | „urheberrechtlich geschützt"; `robots.txt` des Portals am 04.12.2026 nicht erreichbar (HTTP 503) | erst nach Klärung des Zugangs |
| Tirol | Petitionsübersicht der Landtagsevidenz, mit elektronischer Zustimmung | 221 | der Landtag erlaubt keinen automatisierten Zugriff (Antwort vom 15.12.2026) | nein |
| Steiermark | Petitionsplattform hinter einer Sicherheitsprüfung | nicht gelesen | Prüfung „zum Schutz … vor automatisierten Zugriffen" | nein |
| Kärnten | kein Register, nur PDFs je Sitzung | — | `robots.txt` schließt Programme aus | nein |
| Wien | Petitionsplattform der Stadt, gut lesbar | laufend | — | nicht verfolgt: Verwaltung der Gemeinde, kein Weg zu einer Norm (Abschnitt 3) |

Wann ein Herausgeber zu fragen ist, sagt `docs/decisions/foundations.md` („A
publisher is asked where its terms demand consent"); was die Bedingungen je
Register sagen, `docs/decisions/legal.md`. Dort geht es um die Anträge; in
Oberösterreich, Vorarlberg, dem Burgenland und Niederösterreich stehen die
Petitionen im selben System.

## 3. Was eine Petition betreffen darf, und an wen sie geht

**Methode (04.12.2026).** Das konsolidierte Landesrecht im RIS, über die
offene Schnittstelle (`Landesrecht`, `Applikation=LrKons`): je Land eine
Suche nach allen Wörtern, die mit „Petition" beginnen, wo sie nichts fand
zusätzlich nach „Eingabe" und „Bittschrift"; die gefundenen Paragraphen
gelesen.

### Wien: kein geregelter Weg zum Landtag

- Die Suche nach „Petition…" im gesamten Wiener Landesrecht findet nur das
  Gesetz über Petitionen in Wien. Es gilt Petitionen, die „eine Angelegenheit
  der Verwaltung der Gemeinde einschließlich der Bezirke betreffen" (§ 1 Abs.
  1 Z 2) und die mindestens 500 Personen ab 16 unterstützen; sie behandelt
  der „für Petitionen zuständige Gemeinderatsausschuss".
- Die Wiener Stadtverfassung enthält weder „Petition…" noch „Eingabe…" noch
  „Bittschrift…", die Geschäftsordnung des Landtages für Wien weder
  „Petition…" noch „Eingabe…". § 17 Abs. 1: „In den Sitzungen des Landtages
  dürfen Verwaltungsangelegenheiten der Gemeinde nicht verhandelt werden."

Es bleibt das allgemeine Petitionsrecht (Art. 11 Staatsgrundgesetz, auf das
sich Art. 64 Oö. L-VG ausdrücklich bezieht): Jede Person kann dem Landtag
schreiben. Dass er eine solche Eingabe verzeichnet, behandelt, beantwortet
oder veröffentlicht, regelt das Wiener Landesrecht nicht; die Praxis ist
nicht geprüft.

### Die anderen Länder: Petitionen an den Landtag

| Land | Worum es gehen darf | Fundstelle |
|---|---|---|
| Burgenland | Gesetzgebung und Vollziehung des Landes: nicht zu behandeln sind Eingaben, „die Angelegenheiten betreffen, die nicht in Gesetzgebung oder Vollziehung Landessache sind" | GO Landtag § 34 Abs. 4 |
| Kärnten | keine Grenze genannt; „Petitionen und sonstige Eingaben an den Landtag gelten nur dann als Verhandlungsgegenstände des Landtages, wenn sie von einem Mitglied des Landtages oder der Landesregierung überreicht werden". Sie „werden weder verlesen noch in Druck gelegt" | K-LTGO § 26 |
| Niederösterreich | das Wort „Petition" kommt in Landesverfassung und Geschäftsordnung nicht vor; „Eingaben an den Landtag sind vom Präsidenten, je nach ihrem sachlichen Zusammenhang, dem hiefür zuständigen Ausschuss zuzuweisen" | LGO 2001 § 41 Abs. 1 |
| Oberösterreich | „an die Organe der Gesetzgebung und der Verwaltung des Landes" | Art. 64 Abs. 1 Oö. L-VG |
| Salzburg | die Verfassung: „an die Organe der Gesetzgebung oder Vollziehung"; der Landtag behandelt eine Eingabe aber nur, wenn sie „eine Angelegenheit betreffen, die in der Gesetzgebung in den selbstständigen Wirkungsbereich des Landes fällt, und wenigstens von einem Mitglied des Landtages oder der Landesregierung unterstützt werden" | Art. 55 Abs. 1 L-VG; Landtags-Geschäftsordnungsgesetz § 83 Abs. 1 |
| Steiermark | „Eingaben allgemeiner Art an Organe des Landes"; Eingaben an den Landtag behandelt der Petitionsausschuss, über die an andere Organe berichtet die Landesregierung ihm jährlich | Art. 76 L-VG 2010; Volksrechtegesetz §§ 110 bis 112 |
| Tirol | keine Grenze genannt: „Das Petitionsrecht steht jedermann zu"; der Landtag hat einen Ausschuss für Petitionen einzurichten | Art. 12 TLO; Geschäftsordnung 2015 § 62 Abs. 2 |
| Vorarlberg | „an die Organe der Gesetzgebung und der Verwaltung des Landes" | Art. 10 Abs. 1 Landesverfassung |

Nur Salzburg beschränkt die Behandlung im Landtag auf die Gesetzgebung. In
den anderen Ländern kann eine Petition an den Landtag auch die Verwaltung
des Landes betreffen. Was Wien unterscheidet, ist also nicht die Verwaltung,
sondern die Ebene: Die einzige geregelte Petition geht an den Gemeinderat
und betrifft die Gemeinde.

### Salzburg veröffentlicht Eingaben auf seiner Internetseite

**Das Recht.** § 83a des Landtags-Geschäftsordnungsgesetzes gilt seit
04.04.2015: „An den Landtag gerichtete Eingaben sind auf der Internetseite
des Landes Salzburgs in geeigneter Weise zu veröffentlichen. Ab diesem
Zeitpunkt können sie durch eine entsprechende Erklärung im Internet
unterstützt werden (elektronische Unterstützungserklärung)", und zwar
„längstens bis zum Ende der Behandlung der Petition im Ausschuss für
Petitionen".

**Die Quelle.** Das Petitionsportal des Landes,
`https://service.salzburg.gv.at/petition/public/suche`, Seite „Liste aller
Petitionen", einmal abgerufen am 04.12.2026: eine HTML-Tabelle ohne
Schnittstelle mit Datum, Titel, elektronischen Unterstützungen und Status;
25 Petitionen vom 07.11.2017 bis 12.11.2026, eine bis fünf im Jahr, 24-mal
„Erledigt", einmal „Offen"; 5.612 Unterstützungen in Summe, höchstens 1.987
für eine. Jede Zeile verlinkt die Seite einer Petition
(`detail?petitionID=…`), die **nicht geöffnet** wurde: Sie kann
Privatpersonen nennen. Ob die Liste jede Eingabe enthält, ist nicht belegt.

**Zugang und Weiterverwendung.** Die `robots.txt` des Portals antwortete am
04.12.2026 dreimal mit HTTP 503; nach RFC 9309 gilt dann alles als gesperrt.
Das Portal nennt keine eigenen Bedingungen; für die Website des Landes gilt:
„Die auf der Website des Landes Salzburg veröffentlichten Beiträge sind
urheberrechtlich geschützt" (`landtagsregister.md`).

### Petitionen an die Gemeinde

Das Wort steht auch im Gemeinderecht von fünf Ländern außer Wien:

| Land | Regel | Fundstelle |
|---|---|---|
| Burgenland | „Jedermann hat das Recht, Petitionen an die Gemeinde zu richten"; Antwort binnen zwei Monaten; im eigenen und im übertragenen Wirkungsbereich | Gemeindevolksrechtegesetz § 62; Gemeindeordnung 2003 § 55 |
| Kärnten | „Petitionsrecht": ein Begehren oder eine Anregung allgemeiner Art | K-AGO § 61a; Klagenfurter Stadtrecht § 60a; Villacher Stadtrecht § 61a |
| Steiermark | „Jedermann hat das Recht, Eingaben an Organe der Gemeinde zu richten" | Volksrechtegesetz § 181; Statut der Landeshauptstadt Graz § 45 |
| Tirol | Wünsche oder Beschwerden im eigenen Wirkungsbereich der Gemeinde; von 10 v. H. der Stimmberechtigten unterstützt, binnen drei Monaten im Gemeinderat | TGO 2001 § 67 |
| Vorarlberg | „Jede Person ist berechtigt, an die Gemeinde Petitionen zu richten"; Antwort binnen zwei Monaten | Gemeindegesetz § 25 |

In Oberösterreich, Salzburg und Niederösterreich fand die Suche nach
„Petition…" im Gemeinderecht nichts; unter einem anderen Wort ist nicht
gesucht. Ob das Gemeinderecht eine öffentliche Liste verlangt, ist nicht
geprüft.

## 4. Was die Quellen veröffentlichen

**04.12.2026.** Frage je Land und Schritt: Veröffentlicht die Quelle es ganz,
zum Teil oder nicht, und was bräuchte ein Leser? Was Programme nicht sperrt,
wurde ganz gelesen, ohne Stichprobe: die 51 Eingaben Niederösterreichs und
115 ältere, die 55 Seiten Burgenlands, die 86 Vorarlbergs mit 33 Protokollen
und 66 weiteren Dokumenten, die eine Petition nennen, und in Oberösterreich
die 270 Beantwortungen der XXIX. Periode mit den 161 Schreiben, die online
stehen; höchstens eine Anfrage in der Sekunde je Host. Texte der
Einbringenden und Anhänge wurden nicht abgerufen, außer den Schreiben des
Oberösterreichischen Landtags mit den beiliegenden Stellungnahmen der
Landesregierung (`docs/decisions/legal.md`). Namen von Privatpersonen stehen
hier nicht.

„ja" veröffentlicht · „teils" zum Teil · „nein" nicht veröffentlicht ·
„gesperrt" eine Quelle, die Programme abweist (403, eine Sicherheitsprüfung
oder eine `robots.txt`, die sie ausschließt oder nicht antwortet).

| | Liste | Eingebracht von | Unterstützungen | Verlauf | Stellungnahmen | Erledigung | Folge |
|---|---|---|---|---|---|---|---|
| Burgenland | ja | teils | nein | teils | ja | ja | nein |
| Kärnten | nein | gesperrt | gesperrt | gesperrt | gesperrt | gesperrt | gesperrt |
| Niederösterreich | ja | ja | nein | ja | nein | teils | nein |
| Oberösterreich | ja | ja | nein | teils | teils | teils | teils |
| Salzburg | gesperrt¹ | gesperrt | gesperrt¹ | gesperrt | gesperrt | gesperrt | gesperrt |
| Steiermark | gesperrt | gesperrt | gesperrt | nein | gesperrt | gesperrt | gesperrt |
| Tirol | gesperrt¹ | gesperrt | gesperrt¹ | gesperrt¹ | gesperrt | gesperrt¹ | gesperrt |
| Vorarlberg | ja | teils | nein | teils | nein | nein | nein |

¹ Für Menschen veröffentlicht, je einmal gelesen, bevor die Sperre feststand
(in Tirol Verlauf und Erledigung nur zum Teil).

### Oberösterreich

Quelle: `www2.land-oberoesterreich.gv.at/internetltgbeilagen/`, das System,
das der Monitor für Entwürfe und Anträge schon liest.

- **Liste.** Typ PET: 279 Petitionen in der XXIX. GP (284 Zeilen weniger
  Platzhalter, eine Dublette und eine falsch abgelegte Beantwortung), Typ
  PETAT: 270 Beantwortungen. Je Jahr 2022 bis 2026: rund 110, 38, 92, 16, 20
  Petitionen. In der XXVIII. GP 382 und 378. Die Suche verlangt eine Sitzung
  (über `Start.jsp`) und das **vollständige** Formular; mit dem Typ allein
  antwortet sie „Ein unerwarteter Fehler ist aufgetreten". `rowCount` bis
  500.
- **Seite einer Petition.** Ohne Sitzung unter
  `InternetLtgBeilagenAnzeige.jsp?jahr=2024&nummer=21242&gp=XXIX`; die Seite
  der Entwürfe (`…Anzeige2020.jsp`) antwortet hier mit „FEHLER". Sie trägt
  Titel, Dokumente und „Bezüge auf andere Landtagsbeilagen", keinen Tag und
  keinen Schritt.
- **Eingebracht von: ja, im Titel.** 189 Gemeinden und Städte, 46 Vereine und
  andere, 46 Privatpersonen als Untergrenze („Petition von Herrn/Frau …").
  Bei 52 der 284 Zeilen nennt der Teil vor „betreffend" eine Privatperson.
- **Unterstützungen: nein.** Es gibt keine elektronische Unterstützung.
- **Verlauf: teils.** Nur im Text der Beantwortung: die Sitzungen des
  Ausschusses („… in seinen Sitzungen am 28. November 2024 und 16. Jänner
  2025 …"), in jeder der 161 veröffentlichten.
- **Beantwortung: teils.** 268 der 270 Beantwortungen tragen die Nummer ihrer
  Petition plus 5000; die Bezüge verbinden beide. Über den gleichen Betreff
  fanden sich nur 170. **Das Schreiben selbst steht erst seit Mai 2023 im
  System** (161 der 270 Seiten); davor nur der Betreff. Die 161 Zeilen sind
  108 Schreiben, eines beantwortet bis zu 20 Petitionen. Jedes nennt die
  Abstimmung, wie § 59 Abs. 3 LGO verlangt: 121 „mit Stimmenmehrheit" mit den
  Fraktionen dagegen, 40 „einstimmig". Das Ergebnis je Zeile: kein
  Handlungsbedarf 120, dem Anliegen entsprochen 20, weiter beraten oder
  vertagt 8, eine frühere Entscheidung 4, ein Antrag 4, ein Gesetz 3, anderes
  2. Zehn Petitionen von 2024 bis 2026 hatten noch keine Beantwortung.
- **Stellungnahmen: teils.** Der Ausschuss kann das zuständige Mitglied der
  Landesregierung um eine ersuchen (§ 59 Abs. 1 Z 2 LGO); 133 der 161
  Beantwortungen legen eine bei. Meist lesbarer Text, manche mit gescannten
  Seiten, deren erkannter Text in falscher Reihenfolge steht.
- **Folge: teils.** Kein Antrag und kein Gesetz ist verknüpft; 3 der 161
  Schreiben nennen im Text ein Gesetz, das dem Anliegen entspricht
  (26073/2024, 26253/2026, 26273/2026).

### Burgenland

Quelle: `ltmobil.bgld-landtag.at/vorlagen.nsf`.

- **Liste.** Ansichten `PetZahl_GPXXII.xsp` (52, die zweite Seite nur über
  eine Rückmeldung mit Sitzung) und `PetZahl_GPXXIII.xsp` (3); der Name
  wechselt mit der Periode. Die Spalte „Zahl" taugt nicht als Schlüssel.
  Schwankend: 22 im Jahr 2023, davon 15 zu einem Thema, eine 2026.
- **Seite einer Petition:**
  `Petition.xsp?action=openDocument&documentId=<Kennung>` (XXII. und XXIII.
  GP).
- **Eingebracht von: teils.** „eingelangt am … von …" ist nur bis Zahl 23
  gefüllt, seit März 2022 leer, ebenso „Enderledigung". In „von" stand auch
  eine Privatperson.
- **Verlauf: teils.** „eingelangt am" auf allen 55 Seiten, „behandelt am" auf
  54 (bis zu vier Daten ohne Beschriftung), „Erledigt am" auf 12.
- **Stellungnahmen: ja,** auf 44 der 55 Seiten als Datei, meist einer Stelle
  der Landesregierung (§ 34 Abs. 3 GO Landtag). **Erledigung: ja,** das
  Antwortschreiben liegt auf 50 der 55 Seiten bei. Anhänge wurden nach den
  Dateinamen gezählt, nicht abgerufen.
- **Folge: nein.** Keine Seite verknüpft einen späteren Gegenstand.

### Vorarlberg

Quelle: `suche.vorarlberg.at/VLR/vlr_gov.nsf`, Suche
`alldocs?SearchView&Query=FIELD fd_TypeOfDocumentTX Contains "Petition"`,
ohne Sitzung.

- **Liste.** 86 Dokumente seit 1979 (83 verschiedene; zwei Zeilen bündeln
  mehrere Petitionen), seit 2010 eine bis elf im Jahr. Vollständig für die
  XXX. und XXXI. Periode, davor mit Lücken.
- **Eingebracht von: teils.** Das Feld „Person(en)" nennt auf 50 Seiten einen
  Namen, 48-mal kein Mitglied des Landtags; welche Rolle die Person hat, sagt
  die Seite nicht. Seit 2025 heißen sechs PDFs „Schwärzung".
- **Verlauf: teils.** „Eingelangt in der Landtagsdirektion" auf allen 86, die
  „Anhörung des erweiterten Präsidiums" auf 44 der 53 seit 2017.
- **Stellungnahmen und Erledigung: nein.** Das System hat kein Feld dafür.
  Der Präsident hat dem Unterzeichner binnen drei Monaten mitzuteilen, „welche
  Behandlung diese im Landtag erfahren hat" (§ 13 Abs. 4 GO); veröffentlicht
  ist diese Mitteilung nicht. Unter den 66 weiteren Dokumenten stand eine
  einzige Antwort (2012), die 33 Protokolle berichten keine.
- **Folge: nein.** Acht Selbstständige Anträge greifen eine Petition im Text
  auf, ohne Verknüpfung; zwei wurden angenommen.

### Niederösterreich

Quelle: `noe-landtag.gv.at/gegenstaende` (seit 24.12.2026 für den Monitor
geschlossen, `shared/utils/closedSources.ts`).

- **Liste.** Petitionen heißen „Eingabe an den Landtag" (Typ EL);
  `?q=typ%3AEL&seite=n` führt 51 seit 2015, bis zu 13 im Jahr. 115 ältere
  stehen unter „Sonstiger Verhandlungsgegenstand".
- **Eingebracht von: ja, nur am Ende des Titels:** 25 Gemeinden, 12 Vereine
  und Initiativen, 12 Privatpersonen mit vollem Namen, eine Ortsgruppe einer
  Partei, ein Betriebsrat.
- **Verlauf: ja,** an allen 51 Seiten (`/gegenstaende/<GP>/<GP>-<n>`):
  Einbringung, Zuweisung, Behandlung, 153 von 154 Schritten datiert; vom
  Einlangen bis zur Erledigung im Median 41 Tage.
- **Erledigung: teils.** Alle 49 erledigten enden „erledigt durch Brief an
  …, kein Antrag an den Landtag"; der Brief liegt nicht bei. Der Empfänger
  kann eine Privatperson sein.
- **Stellungnahmen, Folge: nein.**

### Salzburg

Außer der Liste (Abschnitt 3) nicht gelesen. Der Ausschuss „hat dem Landtag
über die Ergebnisse seiner Beratungen zu berichten"; sein Bericht steht als
Beilage im Register des Landtags (`/lpi` auf demselben Host), das der Monitor
nicht liest.

### Steiermark

Die Plattform (`egov.stmk.gv.at/at.gv.stmk.petition-p/…`) und das
Dokumentensystem wurden nicht gelesen. Der Landtag schreibt: „Die Beratungen
des Petitionsausschusses sind nicht öffentlich. Die Erstunterzeichnerin bzw.
der Erstunterzeichner werden über den Verfahrensstand und die schriftliche
Beantwortung verständigt." Eine Pflicht zur Veröffentlichung fand sich nicht
(L-VG Art. 76, Volksrechtegesetz §§ 110 bis 112, GeoLT §§ 16 und 32).

### Tirol

Die Petitionsübersicht (`lte.tirol.gv.at`), eine Seite gelesen am
04.12.2026: 221 Einträge mit Betreff, Zahl der Zustimmungen, Frist und
aktuellem Status, rund 25 im Jahr, nach Muster des Nationalrats. Der Status
nennt die Art der Erledigung („Kenntnisnahme Ausschuss - enderledigt" bei 17
von 25). Wer zustimmt und es erlaubt, steht namentlich auf der Seite der
Petition. **Am 15.12.2026 hat der Landtag geantwortet: kein automatisierter
Zugriff, auch nicht auf die Petitionsübersicht.** Seither wird der Host nur
verlinkt (`docs/decisions/foundations.md`).

### Kärnten

Kein Register; Petitionen stehen nur in den PDFs je Sitzung auf
`www.ktn.gv.at`, dessen `robots.txt` Programme ausschließt. Ob die PDFs die
Einbringer nennen, ist nicht belegt.

### Europäische Bürgerinitiative · Stellungnahmen

Die Kommission übermittelt eine erfolgreiche Initiative dem Parlament, dem
Rat, den beiden Ausschüssen und den nationalen Parlamenten (VO (EU) 2019/788
Art. 14 Abs. 1); keines muss Stellung nehmen. Das Register, das der Monitor
liest, führt keine Stellungnahme. Gefunden wurden sechs, die eine bestimmte
Initiative betreffen: vier Entschließungen des Parlaments (Right2Water 2015,
Minority SafePack 2020, End the Cage Age 2021, My Voice, My Choice 2025) und
zwei des Wirtschafts- und Sozialausschusses (Right2Water 2014, Save bees and
farmers 2022).

**Nicht gebaut:** eine Abfrage im Cellar je eingereichter Initiative (rund
eine im Jahr): Werke mit CELEX `5…IP…`, `5…AE…` oder `5…IE…`, die über
`resource_legal_based_on_resource_legal`, `…contains_ep_opinion_on…` oder
`…related_to…` auf den Registrierungsbeschluss oder die Mitteilung zeigen.
Sie fände 4 der 6; für den Rest bliebe der Link auf die Folgeseite der
Kommission. `work_cites_work` taugt nicht (bringt Entschließungen, die eine
Mitteilung nur zitieren), ebenso wenig der Abgleich von Titeln.

## 5. Das Recht der Landtage

**Methode (11.12.2026).** Das konsolidierte Landesrecht im RIS: die
Geschäftsordnungen der Landtage, die Volksrechtegesetze und die
Landesverfassungen. Die Praxis ist damit nicht geprüft, nur das Recht. Die
Belege je Zelle von `/wege` stehen im Kommentar der Zeilen in
`app/utils/wege.ts` (`LAENDER_ANLIEGEN_MATRIX`, `landes-volksbegehren`).

### Petition an den Landtag

| Land | Wer einbringt | Ausschuss | Beteiligung im Ausschuss | Landtag |
|---|---|---|---|---|
| Burgenland | jede Person (GO § 34) | immer: „an den Petitionsausschuß zu verweisen" (§ 34 Abs. 1) | keine gefunden; gehört wird nur, wer einbringt (Abs. 4) | teils: „schriftlich zu beantworten oder hierüber dem Landtag zu berichten" (Abs. 5) |
| Kärnten | **nur über ein Mitglied** des Landtags oder der Landesregierung (K-LTGO § 26 Abs. 1) | immer (§ 26 Abs. 2) | keine gefunden | teils: mit Bericht des Ausschusses (§ 38 Abs. 5); keine Frist gefunden |
| Niederösterreich | jede Person (LGO 2001 § 41) | immer (§ 41 Abs. 1) | keine gefunden | teils: „Der Ausschuss entscheidet, ob ein Bericht an den Landtag zu erstatten ist" (§ 41 Abs. 2) |
| Oberösterreich | jede Person (Art. 64 Abs. 1) | immer, wenn schriftlich und Landessache (Oö. LGO 2009 § 25 Abs. 13) | keine gefunden | teils: nur auf Antrag des Ausschusses (siehe unten) |
| Salzburg | jede Person; **behandelt nur, wenn ein Mitglied sie unterstützt** (L-GOG § 83 Abs. 1) | immer (§ 83 Abs. 3) | **Unterstützung im Internet**, „längstens bis zum Ende der Behandlung der Petition im Ausschuss für Petitionen" (§ 83a) | immer: „Beschlussfassung im Landtag hat innerhalb von drei Monaten … zu erfolgen" (§ 83 Abs. 3) |
| Steiermark | jede Person (Art. 76) | immer (GeoLT § 32 Abs. 1) | nicht gezählt: die digitale Unterstützung (§ 32) ist im Gesetz nicht an den Ausschuss gebunden | nie für die einzelne Petition: „ohne Befassung des Landtages" (§ 16 Abs. 3 Z 1); jährlich ein Bericht (§ 32 Abs. 4) |
| Tirol | jede Person (Art. 12 TLO); Bürgerinitiativen gelten als Petitionen (GO 2015 § 30a Abs. 2) | immer (§ 19 Abs. 5a, § 65) | **Unterstützung im Internet** „von jeder Person … bis zum Ende der Behandlung … im Ausschuss" (§ 30a Abs. 3, seit 01.07.2025) | teils: nur wenn der Ausschuss sie mit Bericht und Antrag vorlegt (§ 65 Abs. 5); Mitteilung der Erledigung an die einbringende Person (Abs. 6); jährlich ein Bericht (Abs. 8) |
| Vorarlberg | „Alle Bürgerinnen und Bürger" (GO § 13 Abs. 1) | teils: „Er kann Petitionen dem … Ausschuss zuweisen" (§ 13 Abs. 3) | keine gefunden | teils: Beratungsgegenstand (§ 10 Abs. 1 lit. k), keine Pflicht zur Entscheidung; mitzuteilen, „welche Behandlung diese im Landtag erfahren hat" (§ 13 Abs. 4) |

Zu beantworten ist eine Petition nach der Verfassung in Oberösterreich
(„in Behandlung zu nehmen und zu beantworten", Art. 64 Oö. L-VG), der
Steiermark („umgehend in Behandlung zu nehmen und zu beantworten", Art. 76
L-VG 2010) und Vorarlberg („innerhalb von drei Monaten beantwortet werden",
Art. 10 L-V). Eine **Stellungnahme** der Öffentlichkeit zu einer Petition
sieht kein Land vor (jeder Paragraph über Petitionen gelesen, jede
Geschäftsordnung nach „Begutachtung" durchsucht; nach „Stellungnahme" nicht
in jeder).

**Oberösterreich: der Petitionsausschuss schuldet dem Landtag keinen
Antrag.** Oö. LGO 2009 § 24 Abs. 5 Z 3 lässt die Antragspflicht des Abs. 1
für Petitionen nur sinngemäß gelten; § 59 regelt den Petitionsausschuss
eigens: Er kann „von der Verhandlung sogleich Abstand … nehmen", die Petition
an die Landesregierung weiterleiten oder in andere Beratungen einbeziehen
(Abs. 1), und das abschließende Schreiben bedarf eines Beschlusses des
Ausschusses mit dem Stimmverhalten der Fraktionen (Abs. 3). Müsste jede
Petition mit einem Antrag ins Plenum, liefen diese Erledigungen leer; die
besondere Regel geht vor. Dagegen spricht nur, dass § 24 Abs. 3 und 6 die
Antragspflicht für andere Gegenstände ausdrücklich aufheben, für Petitionen
nicht. Die Praxis folgt § 59: 161 Erledigungen durch ein Schreiben, keine im
Plenum (Abschnitt 4). Ins Plenum kommt eine Petition nur, wenn der Ausschuss
einen Antrag stellt oder eine Frist verstreicht, die der Landtag ihm setzt (§
25 Abs. 4).

### Volksbegehren im Land

Oberösterreichs **Bürgerinnen- und Bürger-Initiative** ist dort das
Volksbegehren: Art. 30 Abs. 1 Oö. L-VG nennt sie unter den vier Wegen, auf
denen ein Gesetzesvorschlag in den Landtag kommt, an der Stelle, die in den
anderen Verfassungen das Volksbegehren hat; der Landtag muss sie in Fristen
behandeln (Art. 59). Unterschiede: 2 % genügen; ab 4 % folgt eine
Bürger-Befragung, wenn der Landtag nicht handelt (Art. 59 Abs. 5 bis 7);
eine Initiative kann auch Maßnahmen der Verwaltung verlangen, dann geht sie
an die Landesregierung (Abs. 1 Z 2). Unter 2 % gilt sie als Petition (Oö.
Bürgerinnen- und Bürgerrechtegesetz § 8).

- **Ausschuss: in allen neun der Weg,** wie Regierungsvorlagen oder
  Gesetzesanträge (B GO § 21 Abs. 2; K-LTGO § 28; NÖ LGO § 35 Abs. 2; Oö.
  LGO § 24 Abs. 1; S L-GOG § 55; St GeoLT § 16 Abs. 1; T GO § 30; V GO
  § 14 Abs. 1; W GO § 30a Abs. 2, dort für Gesetzesvorlagen, Volksbegehren
  nicht eigens genannt). Tirol und Vorarlberg können ihn mit zwei Dritteln
  überspringen.
- **Begutachtung im Ausschuss: in zwei Ländern möglich.** Kärnten:
  „Gesetzesvorschläge aufgrund von Volksbegehren können vom zuständigen
  Ausschuss einem Begutachtungsverfahren unterzogen werden" (K-LTGO § 18a
  Abs. 1; Art. 33 Abs. 2, 3 K-LVG, Stellungnahme von „jede Person");
  Oberösterreich, wenn der Ausschuss es beschließt (Art. 58 Abs. 2, 3 Oö.
  L-VG, Landesbürgerinnen und Landesbürger). Ausdrücklich nicht im
  Burgenland (Bürgerbegutachtungsgesetz § 6 Abs. 2) und in der Steiermark
  (GeoLT § 24 Abs. 1), die sie auf Anträge von Mitgliedern oder Ausschüssen
  beschränken.
- **Niederösterreich: Begutachtung wahrscheinlich keine, nicht belegt.**
  Dafür spricht der Wortlaut: Art. 25 Abs. 1 NÖ LV verlangt sie für „Vorlagen
  der Landesregierung, die Gesetzesvorschläge zum Gegenstand haben", und ein
  Volksbegehren ist dem Landtag „als Vorlage der Landesregierung" vorzulegen
  (Art. 26 Abs. 2). Dagegen der Zweck: Die Landesregierung legt es nur „samt
  Begründung und etwaigen Unterlagen … binnen 8 Wochen" vor (NÖ VVVG § 24
  Abs. 1) und kann seinen Text nicht ändern. Belegen ließe es nur die Liste
  der Begutachtungen des Landes während eines Volksbegehrens.
- **Landtag: immer.** Bericht oder Beschluss mit Frist im Burgenland (§ 21
  Abs. 2), in Niederösterreich (§ 35 Abs. 2), Oberösterreich (LGO § 58) und
  der Steiermark (§ 20 Abs. 1, „binnen einem Jahr"); Vorarlberg muss
  entscheiden (Art. 33 Abs. 4). Keine Frist gefunden in Kärnten, Salzburg,
  Tirol und Wien.
- **Salzburg: die Volksabstimmung kommt zuerst.** Ein Volksbegehren ist dort
  ein Gesetzesantrag „von wenigstens 10.000 … gestellte und in einer
  Volksabstimmung angenommene" (Art. 21 Abs. 2 L-VG); wird er abgelehnt,
  bekommt der Landtag nur einen Bericht (VAVBG § 17 Abs. 2).
- **Volksbegehren von Gemeinden** (Burgenland, Niederösterreich, Tirol,
  Vorarlberg) sind dasselbe Volksbegehren, nach demselben Artikel und
  ebenso behandelt; die Gemeindeinitiative der Steiermark behandelt die
  GeoLT wie ein Volksbegehren (§§ 16, 18, 20).

## Nicht gebaut: was ein Leser bräuchte

**Reihenfolge.** Oberösterreich zuerst: die meisten Fälle, die Beantwortung
verknüpft, ein Host, den der Monitor liest. Danach Burgenland (Antwort und
Stellungnahme als Anhang, wenige Fälle) und Vorarlberg (kein Ergebnis zu
zeigen). Niederösterreich erst mit der schriftlichen Genehmigung, Salzburg
erst, wenn der Zugang geklärt ist. Nicht: Tirol, Steiermark, Kärnten, Wien.

**Oberösterreich, der Leser.** Die zwei Listen je Periode (`beilageTyp=PET`
und `PETAT`, drei Anfragen), dieselbe Drossel wie der Leser der Entwürfe;
verknüpft über +5000, für die Ausnahmen über die Bezüge der Seite. Jede
Seite wird gegen ihre Ergebniszeile („Zeilen 1 bis N von M") geprüft; ohne
sie „Gerade nicht abrufbar", nie „keine Petitionen". Ohne gefundene
Beantwortung heißt es nie „unbeantwortet": Art. 64 verlangt eine Antwort, ihr
Fehlen im Register ist kein Beleg. Aus dem Schreiben kommen Sitzungen,
Abstimmung und Ergebnis, für die Zeit vor Mai 2023 nur „beantwortet", mit
dem Grund. Die Liste wird einen Tag gespeichert, vorgewärmt nur die laufende
Periode.

**Oberösterreich, die Seite.** Eine Leiste mit mindestens „Eingebracht" und
„Beantwortet"; die Pflicht steht dort im Wortlaut („in Behandlung zu nehmen
und zu beantworten", Art. 64 Oö. L-VG), nie eine versäumte Frist. Dass es
keine elektronische Unterstützung gibt, sagt eine Zeile, keine leere Zahl.
`/wege` und `/quellen` ändern sich in derselben Änderung. Der frühere,
längere Plan vom 15.11.2026, in Teilen überholt:
`git show 585a4a8c:docs/research/umsetzungsplan-petitionen-laender.md`.

**Namen.** Der Titel wird auf dem Server gekürzt („Petition betreffend …"),
bevor er in Speicher oder Payload kommt; im Zweifel ist, wer einbringt, eine
Person. Dasselbe gilt für das Ende der Titel und den Empfänger des Briefs in
Niederösterreich und für „von" und „Enderledigung" im Burgenland. Vor dem
ersten Deploy läuft der Vergleich des Klassifikators über alle Titel, und
jeder neu gezeigte Name wird von Hand gelesen (CLAUDE.md, „Legal").

**Zu entscheiden (Maintainer).**

1. Ob gebaut wird, und mit welchem Land.
2. Wo die Petitionen der Länder stehen. Die Liste der Anliegen gehört seit
   10.12.2026 zum Bund (`/bund/anliegen`); die Empfehlung vom 15.11.2026, sie
   dort als fünfte Art zu führen, ist damit überholt.
3. Der Text der Petition bleibt ein Link; ob die Beantwortung gelesen oder
   nur verlinkt wird. Lesen ist erlaubt (`docs/decisions/legal.md`, „A
   Landesregierung's statement to a Landtag may be read"); `/quellen` müsste
   es dann sagen.

**Was sich nie zeigen lässt:** ob ein späteres Gesetz auf eine Petition
zurückgeht. Keine Quelle verknüpft beides, wie schon im Nationalrat.

## Quellen

- **Europäisches Parlament:** Petitionsportal (Seiten „How do I support a
  petition?", „How is my petition treated?", Datenschutzhinweis), rechtlicher
  Hinweis `https://www.europarl.europa.eu/legal-notice/en`; EPRS, „The right
  to petition the European Parliament", PE 767.225 (2025). VO (EU) 2019/788;
  offene Schnittstelle des Parlaments und Cellar für die Stellungnahmen zu
  Bürgerinitiativen.
- **Register und Portale der Länder:** die Adressen in Abschnitt 3 und 4;
  dazu `www.tirol.gv.at/landtag/petitionen/`,
  `www.landtag.steiermark.at/cms/beitrag/12557087/122783133/` und
  `www.wien.gv.at/petition/online/`.
- **Bedingungen:** `noe-landtag.gv.at/impressum`: „Jede Nutzung bzw.
  Weiterverwendung von Inhalten (dies gilt insbesondere für Texte, Bilder,
  Grafiken und Programmcode) außerhalb der Internetseiten des Landes
  Niederösterreich und die Übernahme in andere Medien bedarf ausnahmslos der
  schriftlichen Genehmigung des Medieninhabers."
  Nutzungsbedingungen des Landes Oberösterreich: „Sämtliche Informationen,
  Daten und Dokumente auf den Internetseiten des Landes Oberösterreich
  stehen kostenlos zur Weiterverwendung bereit, sofern nicht bei der
  konkreten Information anderes festgelegt ist"; „entsprechende
  Quellennachweise (z.B. „Quelle: Land Oberösterreich")" sind anzuführen.
  Mehr je Land: `landtagsregister.md`.
- **RIS, konsolidiertes Landesrecht** über die offene Schnittstelle,
  Fassungen vom 04.12.2026 (Abschnitt 3) und 11.12.2026 (Abschnitt 5). Für
  Abschnitt 3: Gesetz über Petitionen in Wien, Art. I §§ 1 bis 5 (LWI40015597
  bis LWI40015601); GO des Landtages für Wien § 17 (LWI40017486); GO des
  Burgenländischen Landtages § 34 (LBG40015078); Burgenländisches
  Gemeindevolksrechtegesetz § 62 (LBG40025220); Burgenländische
  Gemeindeordnung 2003 § 55 (LBG40004159); K-LTGO § 26 (LKT12004078); K-AGO §
  61a (LKT40017162); NÖ LGO 2001 § 41 (LNO40000578); Oö. L-VG Art. 64
  (LOO40002419); Oö. Bürgerinnen- und Bürgerrechtegesetz § 8 (LOO40016974);
  Salzburger L-VG 1999 Art. 55 (LSB12014106);
  Landtags-Geschäftsordnungsgesetz §§ 83 und 83a (LSB40003830, LSB40029282);
  Steiermärkisches L-VG 2010 Art. 76 (LST40003828); Steiermärkisches
  Volksrechtegesetz §§ 110 bis 112 und 181 (LST40035192, LST40009079,
  LST40009080, LST40035194); Statut der Landeshauptstadt Graz § 45
  (LST40035494); Tiroler Landesordnung 1989 Art. 12 (LTI40052226); GO des
  Tiroler Landtages 2015 § 62 (LTI40048472); Tiroler Gemeindeordnung 2001 §
  67 (LTI40046610); Vorarlberger Landesverfassung Art. 10 (LVB40000005);
  Vorarlberger Gemeindegesetz § 25 (LVB40000660).
