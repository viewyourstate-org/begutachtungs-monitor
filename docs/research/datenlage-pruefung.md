# Datenlage: die Zustände der Länder, gegen die Quellen geprüft

**Stand 14.11.2026.** Eine Frage: Stimmen die Zustände, die
`shared/utils/datenlage.ts` je Land und Schritt führt, mit dem überein, was
das Land veröffentlicht und was der Monitor liest? Etwa fünfzehn waren aus
`laender-luecken.md` erschlossen, nicht gemessen.

Geprüft auf zwei Wegen. **Gemessen** heißt: aus den Listen des Monitors
gezählt (`/api/laender` für GP XXVI, XXVII, XXVIII und die laufenden, über
alle neun Länder 1.560 Zeilen). **Gelesen** heißt: die Seite des Landes
selbst abgerufen, je ein Abruf, am 14.11.2026. Steiermarks Landtagssystem
war an dem Tag für die Periodenlisten nicht abrufbar und wurde nicht eigens
abgefragt; was dazu hier steht, stammt von der Seite des Landes.

Die Unterscheidung, um die es geht: „das Land veröffentlicht es nicht" ist
die Lücke des Landes, „der Monitor liest es nicht" ist unsere.

## Was nicht stimmt

| Land · Schritt | Zustand heute | Beleg | Zustand, der belegt ist |
|---|---|---|---|
| Vorarlberg · Abgeschlossene Begutachtungen | nicht veröffentlicht („Entwurf verschwindet mit Fristende") | Gelesen: Das Land führt je Gesetzesvorhaben eine eigene Seite, verzeichnet unter „Laufende und kürzlich abgeschlossene Gesetzesvorhaben" (`vorarlberg.at/laufende-gesetzesvorhaben`): 10 laufende, 21 abgeschlossene. Ein Entwurf mit Fristende 20.11.2023 steht dort samt Dokumenten. Wie lange „kürzlich" reicht, sagt das Land nicht. | liest der Monitor noch nicht |
| Vorarlberg · Weg nach der Begutachtung | nicht veröffentlicht | Gelesen, dieselbe Seite: „Regierungsvorlage 50/2025 – Teil A, Teil B", „Gesetzesbeschluss 50/2025". | liest der Monitor noch nicht |
| Vorarlberg · Kundmachung | nicht veröffentlicht | Gelesen, dieselbe Seite: „Landesgesetzblatt Nr. 37/2025 vom 15. Juli 2025". | liest der Monitor noch nicht |
| Vorarlberg · Texte im Vergleich | nicht veröffentlicht | Folgt aus dem Weg: Vorlage und Beschluss liegen als Dokumente dort. | liest der Monitor noch nicht |
| Vorarlberg · Stellungnahmen | nicht veröffentlicht | Gelesen: Auf der Seite des Vorhabens stehen „Externe Stellungnahmen" als Dateien (Vergabenachprüfungsgesetz, Fristende 10.11.2026: vier). Das Land schreibt, Stellungnahmen würden auf seiner Homepage veröffentlicht, die von natürlichen Personen nur mit Einwilligung. Richtig bleibt: auf der Seite der laufenden Begutachtungen stehen keine. | liest der Monitor noch nicht |
| Vorarlberg · Verordnungsentwürfe | nicht veröffentlicht | Gelesen: Die Begutachtungsseite führt nur Gesetzesentwürfe, das Gesetzgebungsportal nennt keine Stelle für Verordnungsentwürfe. Dass es keine gibt, ist damit nicht belegt. | nicht erhoben |
| Steiermark · Abgeschlossene Begutachtungen | veröffentlicht („seit Juni 2015") | Gelesen: Die „Plattform Landesrecht" des Landes nennt für Gesetzesentwürfe ein Archiv von November 2000 bis 16.12.2019 und die laufende Periode. Die Grenze Juni 2015 ist die des Monitors. | liest der Monitor teilweise |
| Burgenland · „Was ändert der Entwurf?" | nicht veröffentlicht („keine beigelegt") | Gemessen: Sechs Gesetzesentwürfe tragen eine Textgegenüberstellung (Fristenden 21.06.2022 bis 30.09.2024; fünf als eigenes Dokument, einer im Sammeldokument), von 130 im Zeitraum der GP XXVII. Im Zeitraum der GP XXVI keiner von 71, der GP XXVIII keiner von 40. Der Monitor liest sie nicht. | teilweise veröffentlicht (selten beigelegt); dazu: liest der Monitor noch nicht |
| Tirol · Kundmachung | veröffentlicht | Gemessen: Für Gesetze nennt sie der Landtag. Für die 17 Verordnungsentwürfe nennt sie niemand; der Monitor sucht über den Titel und findet 3. Oberösterreich hat für denselben Befund „teilweise". | teilweise veröffentlicht (für Verordnungen nicht genannt) |
| Oberösterreich · Frist | veröffentlicht | Gemessen: Alle 7 Verordnungsentwürfe ohne Beginn. Burgenland, Niederösterreich und Vorarlberg haben für den fehlenden Beginn „teilweise". | teilweise veröffentlicht (Verordnungsentwürfe ohne Beginn) |
| Bund · Weg nach der Begutachtung | veröffentlicht | Zwei bekannte Lücken der Quelle: Ein Entwurf, der als Antrag weitergeht, trägt keinen Verweis; bei zusammengeführten Entwürfen verknüpft das Parlament nur einen mit der Vorlage. Der Zustand „veröffentlicht" hat laut Legende keine Lücke. | teilweise veröffentlicht |

Mit Vorarlberg fallen auch drei Sätze, die dasselbe behaupten:
`VBG_RETENTION` („zeigt einen Entwurf nur, solange seine Begutachtung
läuft"), die Zusammenfassung in `LAND_COVERAGE.vbg` und der Kommentar an
`LAND_FOLLOWED_STATIONS`. Richtig ist: Die Seite, die der Monitor liest,
verliert den Entwurf mit dem Fristende; das Land führt ihn an anderer Stelle
weiter.

## Was die Messung bestätigt

| Land · Schritt | Zustand | Beleg |
|---|---|---|
| Salzburg · Frist | teilweise („bei abgeschlossenen nur noch der Beginn") | Gemessen: Von 749 abgeschlossenen Entwürfen der drei Zeiträume trägt keiner ein Fristende, alle 16 laufenden tragen eines. Der Zellentext „ja" sagt das nicht; „ja, solange sie läuft" wäre genau. |
| Steiermark · Verordnungsentwürfe | liest der Monitor noch nicht | Gelesen: Das Land führt sie auf der „Plattform Landesrecht" ab 2008 (Archiv August 2004 bis 2007) mit Geschäftszahl, Fristende und Dokumenten; die Liste zeigte 43 Einträge. Der Grund kann die Stelle nennen. |
| Steiermark · Stellungnahmen | veröffentlicht | Gelesen: „Alle Stellungnahmen zu Entwürfen werden gemäß Art. 68 Abs. 4 L-VG veröffentlicht"; bei Verordnungen „nach Ablauf der Begutachtungsfrist vollständig und unverändert" (§ 2 Abs. 4 Volksrechtegesetz). |
| Oberösterreich · Kundmachung | teilweise | Gemessen: Titelsuche findet 0 von 6 Verordnungen (GP XXVIII), 1 von 1 (GP XXVII). |
| Oberösterreich, Tirol · Verordnungsentwürfe | teilweise | Gemessen: Oberösterreich 7 von 7 ohne Beginn; Tirol 17 von 17 ohne Frist. |
| Burgenland, Niederösterreich, Vorarlberg · Frist | teilweise (Beginn nicht genannt) | Gemessen: kein Entwurf dieser drei trägt einen Beginn (Burgenland 581, Niederösterreich 8, Vorarlberg 3). |
| Kärnten · Abgeschlossene, Frist | teilweise | Gemessen: Alle 73 abgeschlossenen Gesetzesentwürfe im Zeitraum der GP XXVII ohne Beginn und Frist, eingeordnet über die Regierungsvorlage; 30 stehen in keinem Zeitraum. |
| Tirol · Abgeschlossene (Liste) | teilweise | Gemessen: Der älteste Gesetzesentwurf der Liste begann am 18.09.2026. |
| Wien · Verordnungsentwürfe | veröffentlicht | Gemessen: ein Verordnungsentwurf auf der Seite. |
| Wien · Weg | nicht veröffentlicht („nennt die Vorlage nicht") | Gelesen: Die Seite verweist für „alle seit 1978 eingebrachten Gesetzesentwürfe" pauschal auf die Informationsdatenbank des Landtages, ohne Verknüpfung je Entwurf. Der Grund stimmt; die Vorlagen selbst sind dort veröffentlicht. |

## Nicht geprüft, mit demselben Risiko wie Vorarlberg

- **Niederösterreich**, nachgelesen am 14.11.2026 auf der Seite des Landes
  („Allgemeine Informationen – Bürgerbegutachtung"): Die Liste führt „alle
  derzeit aktuellen" Begutachtungen, ein Archiv hat sie nicht. Zum Weg sagt
  das Land: „Ein Gesetzesentwurf wird nach Abschluss des
  Begutachtungsverfahrens in den Landtag eingebracht", einzusehen unter den
  Landtagsvorlagen, ohne Verknüpfung je Entwurf. Zu den Stellungnahmen: Sie
  „werden auf der Website des NÖ Landtages veröffentlicht", die von
  Privatpersonen mit Namen nur nach Zustimmung. Daraus: **Weg** bleibt
  „nicht veröffentlicht", der Grund ist die fehlende Verknüpfung (wie Wien),
  nicht das Verschwinden; **Stellungnahmen** sind „liest der Monitor noch
  nicht". Abgeschlossene, Kundmachung und Texte bleiben; ob der Gegenstand
  im Landtag den Begutachtungsentwurf selbst führt, ist nicht geprüft.
- **Tirol · Abgeschlossene** („teilweise", Lücke des Landes): Die
  Landtagsevidenz führt jeden Gegenstand dauerhaft (`laender-luecken.md`
  § 6c); heute nicht neu gelesen. Dann wäre der Teil, der fehlt, der des
  Monitors.
- **Steiermark, Burgenland · Weg und Texte** („nicht erhoben"): bleibt so
  (Burgenland am 04.12.2026 nachgeprüft und beantwortet, siehe „Nachprüfung
  04.12.2026" unten).
  Die Seite des Landes Steiermark sagt nur allgemein, was nach der
  Begutachtung geschieht.
- **Zahl der Stellungnahmen** (alle neun „nicht gezählt"): für fünf Länder
  im Memo gemessen. Auf den heute gelesenen Seiten der Steiermark und
  Vorarlbergs steht keine Zahl. Burgenland und Niederösterreich: nicht
  geprüft.

## Wirkung auf den Hinweis „Nicht vollständig in dieser Liste"

Keine der Korrekturen oben nimmt ein Land in den Hinweis einer
Startseitenliste auf oder aus ihm heraus (`landsIncompleteFor`, nachgerechnet
für alle drei Listen). Es ändert sich, wessen Lücke `/datenlage` nennt: für
Vorarlberg in fünf Zellen von der des Landes zu der des Monitors.

## Nachprüfung 04.12.2026: fünf Zellen „nicht erhoben"

Seit 04.12.2026 gibt eine Zelle der Tabelle zwei Antworten: was die Quelle
veröffentlicht und was der Monitor davon liest. „Nicht erhoben" bleibt nur,
wo niemand nachsehen konnte oder ein Fehlen nicht belegt ist. Dieser
Abschnitt prüft die fünf Zellen der ersten Tabelle nach, die es noch waren.
Ergebnis: Burgenlands zwei Zellen sind beantwortet, eine dritte
(Burgenland · Kundmachung) war falsch und ist korrigiert; die zwei der
Steiermark und die Vorarlbergs bleiben offen, mit dem, was belegt ist.

**Stand 04.12.2026.** Eine Frage: Was veröffentlichen Burgenland und die
Steiermark zum Weg eines Entwurfs nach der Begutachtung und zu seinen späteren
Texten, und veröffentlicht Vorarlberg Verordnungsentwürfe zur Begutachtung?
Und je Zelle: Was liest der Monitor davon? Die Zellen stehen in
`shared/utils/datenlage.ts` (`LAND_STATE`).

Gelesen heißt: die Seite selbst abgerufen, einmal, am 04.12.2026 zwischen
10:22 und 10:28 Uhr, über `scripts/lib/http.ts`, gespeichert und an der Kopie gearbeitet.
21 Anfragen, keine 403, keine 429 (Liste am Ende). **Die Steiermark wurde
nicht abgefragt**: PALLAST hat dem Monitor mit 403 geantwortet; was hier zur
Steiermark steht, stammt aus dem Repository und aus dem RIS.

Seiten mit Stellungnahmen wurden nicht eigens geöffnet. Die Archivseiten
Burgenlands führen unter jedem Entwurf die Stellungnahmen mit dem Namen des
Einsenders; hier steht davon keiner.

### Kurz

| Zelle | Quelle | Monitor |
|---|---|---|
| Burgenland · Weg | teilweise veröffentlicht: das Archiv nennt zu abgeschlossenen Gesetzesentwürfen (29 von 30 gelesenen) den Beschluss des Landtags mit Datum und das Gesetzblatt, die Regierungsvorlage nicht | liest es nicht |
| Burgenland · Texte | Gesetzblatt im Archiv des Landes; Vorlage, Ausschussbericht und beschlossener Text beim Landtag. In der Tabelle „teilweise veröffentlicht", weil die Dokumente des Landtags an einem einzigen Gegenstand gelesen sind | liest es nicht |
| Steiermark · Weg | nicht belegt: die Seite der Begutachtung nennt keine Vorlage; ob die Vorlage die Begutachtung nennt, ist nicht geprüft | liest es nicht |
| Steiermark · Texte | nicht belegt | liest es nicht |
| Vorarlberg · Verordnungen | an den zentralen Stellen des Landes nicht veröffentlicht; Fachrubriken nicht geprüft. In der Tabelle weiter „nicht erhoben", weil ein Fehlen einen Beleg braucht | nichts zu lesen |

### 1. Burgenland · Weg

**Was die Quelle veröffentlicht.** Das Archiv des Landes („Abgeschlossene
Begutachtungen", `apps.bgld.gv.at/web/landesrecht.nsf/begutachtungen_abgeschlossen.xsp`)
setzt unter jeden abgeschlossenen Gesetzesentwurf eine Zeile „Beschluss des
Landtags, vom 12.12.2024, LGBl. Nr. 108/2024", verlinkt auf das
Landesgesetzblatt als PDF auf dem Server des Landes. Gelesen: die erste Seite
der Gesetze der Jahre 2016, 2020 und 2024, je zehn Entwürfe. 29 von 30 tragen
die Zeile; der eine ohne ist ein Entwurf zum Raumplanungsgesetz mit Fristende
26.10.2020. Ein Entwurf von 2024 (Notifikationsgesetz) trägt „Beschluss der
Landesregierung" statt „des Landtags", obwohl er ein Gesetz ist; so steht es
beim Land. Die drei jüngsten Entwürfe (Fristende Oktober 2026, Fixture
`tests/fixtures/laender/burgenland-abgeschlossen-gesetz-2026-2026-10-30.html`)
tragen noch keine.

Die **Regierungsvorlage** nennt das Land nicht. Die Verbindung zu ihr geht
rückwärts, über das Gesetzblatt: Das RIS nennt im Datensatz eines
burgenländischen Landesgesetzes `Regierungsvorlage` und `Ausschussvorlage`
als Nummer, ohne Link (gelesen: 22 von 30 Landesgesetzen der ersten
Ergebnisseite nennen eine Vorlage, 7 einen Initiativantrag, eines keines).
Beispiel durchgehend: Entwurf zum Raumplanungsgesetz 2019, Fristende
11.10.2024 → Archiv: „Beschluss des Landtags, vom 12.12.2024, LGBl. Nr.
108/2024" → RIS zu LGBl. Nr. 108/2024: `Regierungsvorlage: 2743`,
`Ausschussvorlage: 2776` → Register des Landtags: Vorlage „22 - 1992",
deren Ausschussbericht als Datei „ab 2776 (zahl 22 - 1992).pdf" liegt. Die
Nummer 2743 steht weder auf der Seite des Gegenstands noch in der Vorlage
selbst; zusammen findet man beide über die Nummer des Ausschussberichts,
das Beschlussdatum oder den Titel.

Rückwärts vom Landtag zum Entwurf: Die Seite des Gegenstands 22 - 1992
(Zeitleiste mit Einbringung, Zuweisung, Ausschuss, Beschluss) nennt keine
Begutachtung. Die Vorlage (19 Seiten, ganz gelesen) nennt das
Begutachtungsverfahren nicht; „Begutachtung" kommt nur als „begleitende
amtliche Begutachtung" von Flächenwidmungsplänen vor, und Stellungnahmen
liegen nicht bei. § 9 Abs. 2 des Bürgerinnen- und
Bürgerbegutachtungsgesetzes sieht sie „im Anhang zur Gesetzesvorlage" vor
(`docs/research/wege-zu-einer-rechtsnorm.md`, Tabelle „Begutachtung"); ob
sie dem Landtag als eigene Datei vorliegen, ist nicht geprüft. Eine Vorlage
ist kein Beleg für alle.

**Was der Monitor liest.** Nichts davon. Der Leser nimmt aus einem
Archiveintrag nur die Links der zwei Listen (`<ul>`): Dokumente und
Stellungnahmen (`server/utils/laender/burgenland.ts`). Die Zeile
mit Beschluss und Gesetzblatt steht in einem eigenen Absatz und fällt weg.
Der Entwurf eines Landes trägt bei Burgenland keinen Verfahrensweg
(`server/utils/laender/sources.ts`); gefolgt
werden nur Begutachtung und Kundmachung (`LAND_FOLLOWED_STATIONS` in
`shared/utils/laender.ts`). Das Gesetzblatt sucht der Monitor
über den Titel.

**Nicht belegt:** ob die Zeile auch unter Verordnungsentwürfen steht; ob alle
Jahre 2007 bis 2025 sie tragen (gelesen: je die erste Seite von drei
Jahren); ob andere Vorlagen die Begutachtung nennen.

### 2. Burgenland · Texte

**Was die Quelle veröffentlicht.** Das Land verlinkt beim Entwurf das
Landesgesetzblatt (das kundgemachte Gesetz) als PDF. Der Landtag führt je
Gegenstand die Dokumente als PDF: beim Gegenstand 22 - 1992 die Vorlage
(„… (Verteilung).pdf", Gesetzestext mit Vorblatt und Erläuterungen), den
Ausschussbericht („ab 2776 …pdf") und beim Beschluss den beschlossenen Text
(„… (fertig).pdf"). Dieselbe Zeitleiste las `landtagsregister.md` (Abschnitt
Burgenland) an einem Initiativantrag. Ob der Ausschussbericht einen
Gesetzestext trägt, ist nicht geprüft (nicht geöffnet). Das
Landesgesetzblatt steht auch im RIS.

**Was der Monitor liest.** Keinen späteren Text. Ein Vergleich nach dem
Entwurf braucht eine Vorlage im Verfahrensweg oder ein Gesetzblatt, das das
Land nennt oder das der Monitor am Text entschieden hat
(`server/utils/laender/texts/stations.ts`). Burgenland hat keinen
Verfahrensweg, und am Text entschieden wird nur für Salzburg und für die
Verordnungen Oberösterreichs (`RESOLVED`,
`server/utils/laender/texts/kundmachung.ts`). Der Fund der
Titelsuche bleibt ungeprüft und wird nicht verglichen.

### 3. Steiermark · Weg

**Was die Quelle veröffentlicht.** Belegt aus dem Repository:

- Die Seite einer Begutachtung in PALLAST nennt keine Vorlage. Fixture
  `tests/fixtures/laender/steiermark-569af1a4-2026-10-30.html` (ganz
  gelesen): „EZ/OZ: n/v", „Geschäftszahl(en): ABT03VD-413465/2024-7",
  Abteilung, Frist, Beilagen; kein Verweis auf einen späteren Schritt. Der
  Kopf des Lesers sagt dasselbe allgemein („The Begutachtung's page links
  nothing after it — no Vorlage, no Beschluss",
  `server/utils/laender/steiermark.ts`).
- PALLAST führt „Regierungsvorlage" und „Beschluss" als eigene Typen
  (`docs/research/landtagsregister.md`). Geöffnet wurde keiner.
- Rückwärts vom Gesetz: Das RIS schreibt den Weg in `Materialien`,
  z. B. „XIX. GPStLT RV EZ 1409/1 AB EZ 1409/3" (`server/utils/laender/landLaws.ts`; heute nachgelesen: 20 von 26 Landesgesetzen der ersten
  Ergebnisseite nennen eine RV, 6 einen Initiativantrag). Beispiel: der
  Entwurf der Fixture (Seveso-Betriebe Gesetz 2017, Fristende 14.03.2025)
  passt nach dem Titel zu LGBl. Nr. 32/2025, Gesetz vom 29.04.2025, im RIS
  „XIX. GPStLT RV EZ 363/1 AB EZ 363/2". Vom Entwurf zum Gesetz führt dabei
  nur der Titel.

**Nicht belegt:** ob die Seite einer Regierungsvorlage in PALLAST die
Begutachtung nennt, etwa mit derselben Geschäftszahl oder einem Link. Erst
das würde den Weg vom Entwurf aus verbinden.

**Was der Monitor liest.** Nichts davon: kein Verfahrensweg, gefolgt werden
Begutachtung und Kundmachung (`shared/utils/laender.ts`); das
Gesetzblatt über den Titel. Die Angabe `Materialien` liest der Monitor nur für
Gesetze ohne zugeordneten Entwurf (`routeOf`, `landLaws.ts`).

### 4. Steiermark · Texte

**Was die Quelle veröffentlicht.** Nicht belegt. Belegt ist nur, dass PALLAST
Vorlage und Beschluss als Typen führt und dass ein Antrag von Abgeordneten
dort Beilage, Antragstext und PDF trägt (`landtagsregister.md`, Abschnitt
Steiermark). Ob eine Regierungsvorlage und ein Beschluss dort als Dokument
mit Gesetzestext liegen, wurde nie geöffnet. Das Landesgesetzblatt steht im
RIS.

**Was der Monitor liest.** Keinen späteren Text, aus demselben Grund wie bei
Burgenland (kein Verfahrensweg; Steiermark nicht in `RESOLVED`).

### 5. Vorarlberg · Verordnungen

**Was die Quelle veröffentlicht.** An den zentralen Stellen nur
Gesetzesentwürfe; heute ganz gelesen:

- „Aktuelle Begutachtungsentwürfe" (Fixture
  `tests/fixtures/laender/vorarlberg-2026-10-30.html`): „Gesetzesentwürfe
  sind gemäß Art. 34 Abs. 1 Landesverfassung … einem Begutachtungsverfahren
  zu unterziehen. Sie finden hier die zur Begutachtung ausgesandten Entwürfe
  von Landesgesetzen".
- Gesetzgebungs-Portal (`vorarlberg.at/gesetzgebung`): Begutachtungsentwürfe,
  Gesetzesvorhaben, Landesgesetzblatt; zu Verordnungen nur, dass die
  Abteilung Gesetzgebung „bei der Kontrolle von Verordnungsentwürfen"
  mitwirkt, also intern.
- „Laufende und kürzlich abgeschlossene Gesetzesvorhaben"
  (`vorarlberg.at/laufende-gesetzesvorhaben`): 12 laufende, 21 abgeschlossene
  Vorhaben, alle Gesetze oder Verfassungsgesetze.
- Veröffentlichungsportal der Landesregierung
  (`vorarlberg.at/veroeffentlichungsportal-land`): Seine 34 Rubriken führen
  „Veröffentlichungen von Gesetzesentwürfen der Landesregierung" und
  „… von Gesetzesbeschlüssen des Landtages", keine Rubrik für
  Verordnungsentwürfe. Daneben Rubriken je Fachgesetz („nach dem
  Raumplanungsgesetz", „nach dem Gesetz über Naturschutz und
  Landschaftsentwicklung" u. a.).
- „Gesetze & Amtliches" (`vorarlberg.at/gesetze-amtliches`): Amtsblatt,
  Gesetzgebungs-Portal, Themen A–Z.

**Nicht belegt:** ob Entwürfe einzelner Verordnungen in einer Fachrubrik des
Veröffentlichungsportals oder auf einer Themenseite zur Stellungnahme
aufliegen (etwa Landesraumpläne). Die Seite des Portals lädt ihre Einträge
nach; gelesen wurden die 16 eingebetteten, darunter kein Verordnungsentwurf.
Die Suche der Seite (`/suche/`) und die Dokumente (`/documents/`) sperrt die
`robots.txt`; nicht abgefragt.

**Was der Monitor liest.** Nichts zu lesen: Die Stellen, die das Land für
Begutachtungen nennt, führen keine Verordnungsentwürfe.

### Was den übrigen Zellen widerspricht

- **Burgenland · Kundmachung**: Das
  Land nennt das Gesetzblatt selbst, mit Beschlussdatum und Link, bei 29 von
  30 gelesenen abgeschlossenen Gesetzesentwürfen. „Nicht genannt, vom
  Monitor erschlossen" stimmte also nicht. Am 04.12.2026 korrigiert: die
  Zelle sagt, dass das Archiv Beschluss und Gesetzblatt nennt, der Monitor
  die Zeile nicht liest und über den Titel sucht. Dasselbe steht noch in
  `laender-luecken.md` (Tabelle, „Suche über den
  Titel") und im Kommentar über `LAND_STATE` („Burgenland's and the
  Steiermark's way after the Begutachtung").
- **Vorarlberg · Weg, Kundmachung**: kein Widerspruch. Das
  Veröffentlichungsportal ist eine zweite Stelle, an der das Land
  Begutachtungsentwürfe und Gesetzesbeschlüsse des Landtags veröffentlicht.

### Nicht geprüft

- **Steiermark, alles Lebende:** PALLAST (alle Perioden), die „Plattform
  Landesrecht" des Landes, `service.stmk.gv.at/landtag-archiv-p19`, auf das
  das RIS in `MaterialienLink` verweist. Wer die Zellen 3 und 4 beantworten
  will, muss eine Regierungsvorlage in PALLAST öffnen, deren Gesetz einen
  Entwurf des Monitors hat (etwa EZ 363/1, Seveso-Betriebe Gesetz 2017, oder
  EZ 1409/1, Kinderbildungs- und -betreuungsgesetz), und lesen: nennt sie die
  Begutachtung oder ihre Geschäftszahl, und liegen Vorlage und Beschluss als
  Dokument mit Gesetzestext bei. Per Programm geht das nicht,
  solange PALLAST den Monitor abweist; es braucht einen Menschen im Browser
  oder eine Anfrage bei der Landtagsdirektion.
- **Burgenland:** weitere Seiten und Jahre des Archivs; Verordnungsentwürfe;
  andere Vorlagen als 22 - 1992; der Ausschussbericht (nicht geöffnet); der
  beschlossene Text (nicht geöffnet, nur als Datei im Gegenstand gesehen); ob
  Ansichten der GP XXIII für Vorlagen bestehen (die Seite der GP XXIII bettet
  die Ansicht `VorlZahl_GPXXII.xsp` ein).
- **Vorarlberg:** die Fachrubriken des Veröffentlichungsportals; die
  Themenseiten; das Amtsblatt; die Suche (gesperrt).
- **Lizenzen:** nicht Gegenstand dieser Prüfung. Zu RIS gilt, was `/quellen`
  sagt; zu den Seiten der Länder und des Landtags sagt dieser Befund nichts.

### Anfragen (04.12.2026, Uhrzeit MEZ)

| Zeit | Host | Pfad | Antwort |
|---|---|---|---|
| 10:22:58 | vorarlberg.at | /robots.txt | 200 |
| 10:22:59 | ltmobil.bgld-landtag.at | /robots.txt | 404 |
| 10:23:01 | apps.bgld.gv.at | /robots.txt | 200 |
| 10:23:03 | data.bka.gv.at | /robots.txt | 200 |
| 10:23:28 | data.bka.gv.at | /ris/api/v2.6/Landesrecht (LgblAuth, Burgenland, Seite 1) | 200 |
| 10:23:30 | data.bka.gv.at | /ris/api/v2.6/Landesrecht (LgblAuth, Steiermark, Seite 1) | 200 |
| 10:23:45 | www.bgld-landtag.at | /robots.txt | 200 |
| 10:23:47 | www.bgld-landtag.at | /parlamentarische-materialien/ | 200 |
| 10:23:57 | www.bgld-landtag.at | /parlamentarische-materialien/gp-xxiii/ | 200 |
| 10:24:14 | ltmobil.bgld-landtag.at | /vorlagen.nsf/VorlZahl_GPXXII.xsp | 200 |
| 10:24:24 | ltmobil.bgld-landtag.at | /vorlagen.nsf/displayagt?OpenAgent&documentId=60B3D9E0… (22 - 1992) | 200 |
| 10:24:40 | ltmobil.bgld-landtag.at | /vorlagen.nsf/0/60B3D9E0…/$File/Zahl 22 - 1992 … (Verteilung).pdf | 200 |
| 10:24:59 | apps.bgld.gv.at | …/begutachtungen_abgeschlossen.xsp?year=2024&typ=Gesetz | 200 |
| 10:25:24 | apps.bgld.gv.at | …?year=2020&typ=Gesetz | 200 |
| 10:25:26 | apps.bgld.gv.at | …?year=2016&typ=Gesetz | 200 |
| 10:25:48 | data.bka.gv.at | Landesrecht (Burgenland, Lgblnummer 108/2024) | 200 |
| 10:26:35 | vorarlberg.at | /gesetzgebung | 200 |
| 10:26:36 | vorarlberg.at | /laufende-gesetzesvorhaben | 200 |
| 10:26:39 | vorarlberg.at | /gesetze-amtliches | 200 |
| 10:26:41 | vorarlberg.at | /veroeffentlichungsportal-land | 200 |
| 10:27:37 | data.bka.gv.at | Landesrecht (Steiermark, Titel „Seveso") | 200 |

Die `robots.txt` von `ltmobil.bgld-landtag.at` antwortete 404 (wie am
15.11.2026); nach RFC 9309 heißt das: keine Einschränkung. Drei Seiten dort.

## Erhebung 04.12.2026: alle Zellen „nicht erhoben"

**Stand 04.12.2026.** Die drei Tabellen von `/datenlage` führten 52 Zellen
„nicht erhoben": drei in der Tabelle der Entwürfe (Steiermark · Weg,
Steiermark · Texte, Vorarlberg · Verordnungen), keine in „Gesetzgebung der
EU", 49 in „Anliegen". Eine Frage je Zelle: Veröffentlicht die Quelle es
ganz, zum Teil oder nicht, und was bräuchte der Monitor, um es zu lesen?
Dieser Abschnitt beantwortet die drei Zellen der Entwürfe und fasst alle 52
zusammen. Die 49 Zellen der Anliegen stehen einzeln in
`petitionen-laender-und-eu.md`, Abschnitt 4.

**Methode.** Gelesen am 04.12.2026 zwischen 12:26 und 12:45 Uhr über ein
Messskript mit der Kennung des Monitors (`scripts/lib/http.ts`):
`robots.txt` zuerst, jede Adresse einmal, je Host höchstens eine Anfrage in
der Sekunde, beim RIS eine alle drei Sekunden, wie seine `robots.txt`
bittet. Gespeichert und an der Kopie gearbeitet. 145 Anfragen an 22 Hosts,
beide Abschnitte zusammen. Nicht gefragt: das Dokumentensystem des
Steiermärkischen Landtags (403 seit 25.11.2026) und kein anderer Host unter
`stmk.gv.at`, die Petitionsplattform der Steiermark, `www.europarl.europa.eu`
und EUR-Lex. Dazu zwei Aufzeichnungen, die nicht heute abgerufen sind: die
Antwort von `/api/laender?gp=XXVIII` vom 04.11.2026, weil der Monitor die
Steiermark heute nicht lesen kann, und die Verzeichnisse aller
Landesgesetzblätter im RIS für die Steiermark (20.11.2026, mit der ersten
Seite von heute ergänzt) und Vorarlberg (22.11.2026). Jede Zahl unten, die
eine Entscheidung trägt, ist an den gespeicherten Kopien ein zweites Mal
gezählt. Die Kopien beider Erhebungen dieses Tages nennen Privatpersonen;
sie lagen nur auf dem Rechner des Maintainers, außerhalb des Repositorys,
und sind am 04.12.2026 gelöscht. Was die Zahlen tragen, steht hier und in
`petitionen-laender-und-eu.md`.

### Kurz: die 52 Zellen

| Tabelle | Zellen | ja | teils | nein | für Programme gesperrt | offen |
|---|---|---|---|---|---|---|
| Entwürfe | 3 | 0 | 3 | 0 | 0 | 0 |
| Anliegen, EU | 3 | 0 | 1 | 0 | 2 (Portal des Europäischen Parlaments) | 0 |
| Anliegen, Länder | 46 | 5 | 7 | 11 | 23 (Kärnten 6, Steiermark 6, Salzburg 5, Tirol 6) | 0 |
| **zusammen** | **52** | **5** | **11** | **11** | **25** | **0** |

„Ja", „teils" und „nein" sagen, was die Quelle veröffentlicht; der Monitor
liest von allem, was hier neu beantwortet ist, nichts. „Für Programme
gesperrt" ist eine Quelle, die Programme abweist: mit 403, einer
Sicherheitsprüfung oder einer `robots.txt`, die sie ausschließt oder nicht
antwortet. Am Vormittag blieben 30 Zellen offen, 22 davon aus diesem Grund.
Am Nachmittag entschied der Maintainer: Was der Monitor nicht lesen darf,
ist für ihn nicht „veröffentlicht", und eine gesperrte Zelle ist nie „nicht
erhoben" (`docs/decisions/ui.md`). Die übrigen acht wurden ganz gelesen,
ohne Stichprobe (`petitionen-laender-und-eu.md`, Abschnitt 4).

Dabei änderten sich sechs Zellen, die schon eine Antwort hatten: Burgenland
· Eingebracht von („ja" → „teils"; das Feld ist seit März 2022 leer),
Oberösterreich · Stellungnahmen und Erledigung („ja" → „teils"; die
Schreiben stehen erst seit Mai 2023 im System), Vorarlberg · Verlauf („ja"
→ „teils"; die Anhörung steht auf 44 der 53 Seiten seit 2017), Salzburg ·
Liste und Unterstützungen („ja" → „gesperrt"; dasselbe Portal).

### 1. Steiermark · Weg

**Was die Quelle veröffentlicht: teilweise, und erst nach der
Kundmachung.** Das RIS nennt im Feld `Materialien` jedes steirischen
Landesgesetzes den Weg durch den Landtag, etwa „XIX. GPStLT RV EZ 1409/1 AB
EZ 1409/3": 437 von 438 Gesetzen (433 Landesgesetze und 5
Landesverfassungsgesetze, 27.01.2014 bis 15.09.2026); bei einem fehlt das
Feld. 300 nennen eine Regierungsvorlage, 127 einen Initiativantrag, 7 einen
Antrag des Ausschusses, 3 nur einen Ausschussbericht. Was fehlt: ein Weg
vom Entwurf nach vorn. Die Seite der Begutachtung nennt keine Vorlage
(„EZ/OZ: n/v"), und vor der Kundmachung sagt keine Quelle, ob eine Vorlage
eingebracht oder beschlossen ist.

**Gemessen an den Entwürfen.** 40 Gesetzesentwürfe der Steiermark,
Begutachtung begonnen 26.02.2025 bis 30.10.2026 (Antwort vom 04.11.2026). Für 30 fand die Titelsuche des Monitors ein Landesgesetzblatt,
8 blieben ohne Fund, 2 liefen noch. Für die 30 nennt das RIS 28-mal eine
Regierungsvorlage und 2-mal einen Initiativantrag. **Drei der 30 Funde sind
falsch**, nach dem Datum des Gesetzesbeschlusses, das der Titel trägt
(„Gesetz vom …"):

| Landesgesetzblatt | Beschluss | Begutachtung des Entwurfs |
|---|---|---|
| LGBl. Nr. 53/2026 (als eindeutig geführt) | 19.05.2026 | 15.05. bis 12.06.2026 |
| LGBl. Nr. 116/2025 | 21.10.2025 | 09.10. bis 06.11.2025 |
| LGBl. Nr. 49/2025 | 20.05.2025 | ab 05.06.2025 |

Ein Gesetz, das vor dem Ende der Begutachtung beschlossen ist, ist nicht
das Gesetz dieses Entwurfs. Zum zweiten Fund passt nach Datum LGBl. Nr.
26/2026 (RV EZ 939/1). Von den 27 übrigen führen 26 zu einer
Regierungsvorlage, einer zu einem Initiativantrag.

**Was der Monitor bräuchte.** Keine neue Anfrage: `lgblIndex.ts` liest das
Verzeichnis ohnehin, `lawMetaOf` behält `materialien`. Erstens eine
Prüfung des Datums in der Titelsuche (der Beschluss eines Gesetzes liegt
nach dem Ende seiner Begutachtung), für alle Länder, vorher an allen
gemessen. Zweitens `routeOf` (`server/utils/laender/landLaws.ts`), heute
nur für Gesetze ohne Entwurf, auch für die Entwürfe, deren Kundmachung die
Suche fand. Drittens ein weiteres Muster: `STMK_ROUTE_RE` liest 408 der 437,
es verfehlt „AB EZ 3154/3 RV 3154/1" (7), „RV IA 3838/1" (9, Bedeutung
nicht geklärt), „AA EZ …" (7), „RV 191/1" ohne „EZ" (2), „IA 1293/1" (1)
und Ausschussberichte allein (3). Das ergäbe den Weg Entwurf → Kundmachung
→ Vorlage, rückwärts erschlossen, nicht vom Land genannt. `MaterialienLink`
zeigt auf `service.stmk.gv.at/landtag-archiv-p{17,18,19}/documents?ez=N`
(374 Gesetze) und für die XVI. Periode auf `www.landtag.steiermark.at`;
nicht abgerufen.

**Nicht belegt:** ob die Vorlage im Landtag die Begutachtung oder deren
Geschäftszahl nennt. Nur das wäre ein Weg vom Entwurf aus. Dafür muss ein
Mensch eine Vorlage im Browser öffnen, etwa XIX. GP EZ 363/1
(Seveso-Betriebe; der Entwurf trägt ABT03VD-413465/2024-7) oder EZ
1409/1, oder die Landtagsdirektion fragen.

### 2. Steiermark · Texte

**Was die Quelle veröffentlicht: teilweise.** Den Text des
Landesgesetzblatts im RIS, für 438 von 438 Gesetzen. Vorlage,
Ausschussbericht und Beschluss stehen dort nicht: Kein Gesetz trägt eine
Anlage „Material", während 78 von 973 Verordnungen „Erläuterungen" tragen.
Ob das Dokumentensystem des Landtags Vorlage und Beschluss mit Gesetzestext
führt, bleibt offen; es weist den Monitor ab.

**Was der Monitor bräuchte.** Für einen Vergleich Entwurf → Kundmachung den
Text des Entwurfs, der im Dokumentensystem des Landtags liegt
(`stmkPastStore` hält nur die Links), und eine am Text entschiedene
Kundmachung: die Steiermark steht nicht in `RESOLVED`
(`server/utils/laender/texts/kundmachung.ts`). Beides erst, wenn das
Dokumentensystem wieder antwortet.

### 3. Vorarlberg · Verordnungen

**Was die Quelle veröffentlicht: teilweise, nach dem Gesetz.** Zwei
Landesgesetze verlangen, Entwürfe bestimmter Verordnungen öffentlich zur
Stellungnahme aufzulegen:

- Raumplanungsgesetz § 6 Abs. 5 und 6 (Landesraumpläne): „Die
  Landesregierung hat den Entwurf eines Landesraumplanes samt allgemein
  verständlichem Erläuterungsbericht mindestens vier Wochen auf dem
  Veröffentlichungsportal im Internet zu veröffentlichen (§ 4 ALReg-G)" …
  „Während der Zeit der Veröffentlichung kann jede Person zum Entwurf
  schriftlich Stellung nehmen."
- Gesetz über Naturschutz und Landschaftsentwicklung § 46a Abs. 2: „Der
  Entwurf über die Erlassung oder Änderung einer Verordnung gemäß § 15 Abs.
  4, § 16 Abs. 4, § 26, § 26a, § 27, § 27a sowie § 47a Abs. 1 ist samt
  allgemein verständlichem Erläuterungsbericht von der Landesregierung
  überdies mindestens vier Wochen auf dem Veröffentlichungsportal im
  Internet zu veröffentlichen". Für Naturdenkmäler der
  Bezirkshauptmannschaften § 28 Abs. 3, auf deren Portalen.

Am 04.12.2026 steht kein solcher Entwurf auf dem Veröffentlichungsportal
der Landesregierung: Seine 16 Einträge stehen alle in der Seite selbst
(nichts wird nachgeladen; „lädt ihre Einträge nach" in Abschnitt 5 oben
stimmt nicht), die Rubrik „Raumplanungsgesetz" ist leer. Ein Eintrag
verschwindet mit dem Ende seiner Veröffentlichung; das Gesetz verlangt nur:
„Der Beginn und das Ende der Veröffentlichung müssen dauerhaft
nachvollziehbar sein" (ALReg-G § 4 Abs. 3). Die Erläuterungen dreier
Verordnungen im RIS (LGBl. Nr. 84/2025, 85/2025, 23/2026) erwähnen die
Auflage nicht. Das Verzeichnis der Informationen nach dem IFG auf data.gv.at
(Katalog „Land Vorarlberg (IFG)") führt keinen Verordnungsentwurf.

**Umfang.** 820 Verordnungen vom 11.02.2015 bis 19.10.2026, 707 davon der
Landesregierung, rund 70 im Jahr. Nach dem Titel fallen 77 der Raumplanung
(Grünzone, Blauzone, Einkaufszentren) und 27 dem Schutz von Gebieten unter
die zwei Pflichten, rund 9 im Jahr; je Verordnung nicht geprüft.

**Was der Monitor bräuchte.** Die Seite
`vorarlberg.at/veroeffentlichungsportal-land` (die `robots.txt` erlaubt
genau diesen Pfad): ihre Einträge stehen als Liste `apgenData` in der
Seite, mit Titel, Rubrik, „veröffentlicht am/bis" und Link `/-/<slug>`,
gefiltert nach den zwei Rubriken und „Entwurf". Die Dokumente liegen unter
`/documents/`, das die `robots.txt` ausschließt: verlinken, nicht lesen.
Weil ein Eintrag nach vier Wochen verschwindet, müsste der Monitor ihn
aufbewahren. Das berührt den zurückgestellten Punkt „Persistence and
history" in `CLAUDE.md` (Vorbild: `stmkPastStore`) und braucht die
Entscheidung des Maintainers.

**Nicht belegt:** dass je ein solcher Entwurf tatsächlich aufgelegt wurde;
welche der übrigen 121 Bestimmungen des Landesrechts, die das
Veröffentlichungsportal nennen, Verordnungsentwürfe betreffen; ob die Seite
eines Eintrags nach dem Ende erreichbar bleibt.

### Was den übrigen Zellen widerspricht

- **Die Titelsuche der Steiermark:** drei falsche Kundmachungen (oben,
  Abschnitt 1). Am Nachmittag an allen Ländern gemessen: ein weiterer in
  Burgenland, LGBl. Nr. 49/2022 für die Novelle des Tourismusgesetzes
  (beschlossen am 05.05.2022, Frist bis 30.05.2022). Eine Prüfung des
  Datums auch ohne Frist oder bei Verordnungen hielte richtige Funde ab, in
  Salzburg und in Burgenland.
- **Anliegen · Burgenland · Verlauf** („die Seite einer Petition hat keine
  eigene Adresse"): Für die XXII. und XXIII. Periode trägt jede Petition
  eine; nur die Ansichten der XIX. bis XXI. haben keine.
- **Anliegen · Oberösterreich · Erledigung** („zu welcher Petition sie
  gehört, ist nicht geprüft"): Die Seiten verknüpfen Petition und
  Beantwortung in beide Richtungen.
- **Anliegen · Tirol · Liste** („für Programme gesperrt", wegen der
  `robots.txt`): Die Landtagsevidenz veröffentlicht die Liste, mit Export
  als CSV, und der Monitor liest denselben Host für die Entwürfe. Nach
  `docs/decisions/foundations.md` ist eine solche `robots.txt` eine Frage an
  den Herausgeber, keine Sperre. Entschieden am 04.12.2026: Was der Monitor
  nicht lesen darf, ist für ihn nicht „veröffentlicht". Die Zelle bleibt
  „für Programme gesperrt", ebenso die drei, die aus derselben Liste kommen
  (Unterstützungen, Verlauf, Erledigung), bis die Landtagsdirektion
  geantwortet hat (`docs/decisions/ui.md`); seit dem Nachmittag alle
  sieben Zellen Tirols.

### Nebenbefunde: Zugang zu Quellen, die der Monitor schon liest

Nicht Gegenstand dieser Erhebung, aber beim Fragen gesehen:

- **Kärnten:** Die `robots.txt` von `www.ktn.gv.at` lautet am 04.12.2026
  `User-agent: *` / `Disallow: /` und erlaubt nur Suchmaschinen und die
  Vorschauen sozialer Netzwerke. Der Leser der Entwürfe Kärntens liest
  diesen Host (`server/utils/laender/kaernten.ts`). Ob die Datei neu ist,
  ist nicht belegt.
- **Salzburg:** Die `robots.txt` von `service.salzburg.gv.at` antwortete
  am 04.12.2026 dreimal mit 503, zuletzt um 13:49 Uhr. Nach RFC 9309 gilt dann alles als
  gesperrt. Der Leser der Entwürfe Salzburgs liest diesen Host
  (`server/utils/laender/salzburg.ts`).
- **Register der Europäischen Bürgerinitiative:** Auf die Anfrage nach der
  `robots.txt` antwortete `register.eci.ec.europa.eu` mit 403 („Access
  Denied (policy_denied)").
- **Vorarlberg** (nachgetragen am 05.12.2026): Die `robots.txt` von
  `vorarlberg.at`, „version 3.4 29.09.2026", an diesem Tag noch einmal
  gelesen, schließt für alle Programme (`User-agent: *`) unter anderem
  `/documents/` aus und setzt `Crawl-delay: 1`. Die Seite der laufenden
  Begutachtungen (`/-/aktuelle-begutachtungsverfahren`) schließt sie nicht
  aus. Die Dokumente der Entwürfe liegen aber unter `/documents/`: Der
  Monitor liest sie für die Erläuterungen und für die Bezüge zu EU- und
  Bundesrecht (`server/utils/laender/landExplanationsRead.ts`), und der
  Archivlauf ruft jedes einmal ab (`deploy/bin/laender-archive.mjs`). Oben
  steht für neue Quellen des Landes „verlinken, nicht lesen". Für den
  Leser, der schon läuft, ist am selben Tag entschieden
  (`docs/decisions/foundations.md`): Er liest weiter, solange das Land
  gefragt wird; der Archivlauf hält sich an die Datei und ruft dort nichts
  mehr ab. Nachgetragen am 26.12.2026: Dieselbe Fassung schließt auch die
  Liste der Gesetzesvorhaben (`/laufende-gesetzesvorhaben`) und die Seiten
  der einzelnen Vorhaben (`/-/…`) nicht aus; geprüft an der gespeicherten
  Datei (`tests/fixtures/robots/vorarlberg-2026-12-05.txt`), nicht neu
  abgerufen.

Der Monitor selbst liest alle drei am 04.12.2026: `/api/laender` meldet
jedes Land außer der Steiermark mit „ok", `/api/eu-recht/buergerinitiativen`
führt 13 laufende Initiativen. Es sind Fragen an die Herausgeber, keine
Ausfälle; nach `docs/decisions/foundations.md` liest ein bestehender Leser
weiter, und das Land wird gefragt.

### Wo anfangen

Über alle 52 Zellen, nach Nutzen für die Nachverfolgung, Kosten und dem,
was vorher zu klären ist:

1. **Die Titelsuche prüft das Datum.** Kein neuer Abruf; behebt falsche
   Kundmachungen, die die Seite heute zeigen kann. Vorher an allen Ländern
   messen, wie viele Funde die Prüfung verwirft.
2. **Steiermark · Weg, rückwärts aus dem RIS.** Kein neuer Abruf; für 26
   der 27 stimmigen Funde der Regierungsvorlage und den Ausschussbericht.
3. **Petitionen in Oberösterreich** (`petitionen-laender-und-eu.md`,
   Abschnitt 4): die meisten Fälle, eine verknüpfte Beantwortung, ein Host,
   den der Monitor liest.
4. **Stellungnahmen zu einer Europäischen Bürgerinitiative** über eine
   Abfrage im Cellar: billig, etwa ein Fall im Jahr.
5. **Petitionen in Tirol,** nach einer Anfrage beim Landtag.
6. **Verordnungsentwürfe Vorarlbergs,** nach der Entscheidung über das
   Aufbewahren.
7. **Petitionen in Burgenland und Niederösterreich,** nach einer
   Erlaubnis zur Weiterverwendung.
8. **Nicht jetzt:** Steiermark · Texte (solange das Dokumentensystem den
   Monitor abweist), Petitionen in der Steiermark, in Kärnten und an das
   Europäische Parlament, Salzburg bis Zugang und Weiterverwendung geklärt
   sind.

**Wen fragen.** Wo der Monitor nicht lesen darf oder nicht lesen kann,
oder wo offen ist, ob er das Gelesene weiterverwenden darf, eine Anfrage je
Stelle, die mehrere Fragen bündelt:

- **Tirol:** die Landtagsdirektion; der Präsident sorgt für „die
  Veröffentlichung von Verhandlungsgegenständen und Stellungnahmen in der
  Landtagsevidenz" (GO 2015 § 19 Abs. 4). Eine Anfrage für Entwürfe und
  Petitionen, dazu die Weiterverwendung: Das Impressum des Landes verlangt
  dafür einen Antrag nach dem Tiroler Informationsweiterverwendungsgesetz
  und nennt die Landtagsevidenz nicht.
- **Kärnten:** das Amt der Kärntner Landesregierung, das `www.ktn.gv.at`
  betreibt, für die Entwürfe seine Abteilung 1 (Verfassungsdienst), die sie
  dort veröffentlicht. Die Petitionen erst danach, beim Landtag, dessen
  Seiten auf demselben Host liegen.
- **Salzburg:** Die `robots.txt` von `service.salzburg.gv.at` noch einmal gefragt, am 05.12.2026 um
  10:30 Uhr: wieder 503, das vierte Mal. Darum für den Host das Amt der
  Salzburger Landesregierung, dazu die Weiterverwendung; für das
  Petitionsportal danach die Landtagsdirektion (§ 83a
  Landtags-Geschäftsordnungsgesetz).
- **Steiermark:** die Landtagsdirektion, für den Zugang zum
  Dokumentensystem und die Frage, ob die Vorlage die Begutachtung nennt.
- **Burgenland, Niederösterreich:** die Ämter der Landesregierungen, nicht
  die Landtagsdirektionen: Der Monitor liest die Seiten der Länder
  (`apps.bgld.gv.at`, `www.noe.gv.at`), nicht die der Landtage. Es geht um
  die Weiterverwendung; eine Sperre ist nicht bekannt (die `robots.txt` von
  `apps.bgld.gv.at` antwortete am 04.12.2026 mit 200, die von
  `www.noe.gv.at` ist nicht gelesen). Für die Petitionen (Punkt 7) danach
  die Landtagsdirektionen; das Impressum des Burgenländischen Landtags sagt
  zur Weiterverwendung nichts. Gelesen am 05.12.2026:
  - Burgenland, Impressum (`e-government.bgld.gv.at/impressum`), das „für
    alle Online-Medien des Landes Burgenland" gilt: „Eine öffentliche
    Verwendung des Angebots darf nur mit Zustimmung der verantwortlichen
    Seitenurheberinnen- und -urheber erfolgen. Davon ausgenommen sind die
    offiziellen, kostenlosen Informationen und Mitteilungen des Landes
    Burgenland." Die Frage ist, ob veröffentlichte Begutachtungsentwürfe
    unter die Ausnahme fallen.
  - Niederösterreich, Impressum von `www.noe.gv.at` (Medieninhaber: Amt der
    NÖ Landesregierung, Abteilung Landesamtsdirektion): „Jede Nutzung bzw.
    Weiterverwendung von Inhalten (dies gilt insbesondere für Texte,
    Bilder, Grafiken und Programmcode) außerhalb der Internetseiten des
    Landes Niederösterreich und die Portierung auf andere Medien bedarf
    ausnahmslos der schriftlichen Genehmigung des Medieninhabers." Derselbe
    Satz steht im Impressum des Landtags.
- **Vorarlberg:** das Amt der Landesregierung (Abteilung Gesetzgebung, die
  die Entwürfe veröffentlicht), weil der Leser die Dokumente unter
  `/documents/` liest, das die `robots.txt` ausschließt; dazu die
  Weiterverwendung, über die das Impressum nur für Bilder spricht.
- **Wien:** die Stadt, über den Kontakt der Seite der Entwürfe, mit einer
  Frage: Gilt das CC BY 4.0 am Fuß der Seite auch für die verlinkten
  Entwürfe (PDF)?
- **Europäisches Parlament:** keine Anfrage vorgesehen; die Petition bleibt
  ein Link (`petitionen-laender-und-eu.md`, Abschnitt 1).

### Lizenz

- **RIS:** CC BY 4.0, wie `/quellen` sagt; heute nicht neu gelesen.
- **vorarlberg.at:** Die rechtlichen Hinweise des Impressums sprechen nur
  über Bilder („Das gesamte im Webauftritt des Landes Vorarlberg enthaltene
  Bildmaterial ist nach dem Urheberrechtsgesetz geschützt."); zu Texten
  nichts gefunden.
- **data.gv.at:** Die drei gelesenen Einträge Vorarlbergs nennen keine
  Lizenz.
- **Land Steiermark:** nicht gefragt; die Nutzungsbedingungen zitiert
  `landtagsregister.md`.
- **Burgenland, Niederösterreich (Seiten der Länder):** Impressen gelesen am
  05.12.2026, im Wortlaut unter „Wen fragen": Burgenland verlangt Zustimmung
  und nimmt „die offiziellen, kostenlosen Informationen und Mitteilungen"
  aus; Niederösterreich verlangt „ausnahmslos" eine schriftliche
  Genehmigung.
- **wien.gv.at:** CC BY 4.0 am Fuß der Seiten; ob für die verlinkten PDFs,
  sagt die Seite nicht.

### Anfragen (04.12.2026)

145 Anfragen zwischen 12:26 und 12:45 Uhr an 22 Hosts, je Host:
RIS (`ogd.ris.bka.gv.at` 28, `data.bka.gv.at` 6), `data.europarl.europa.eu`
12, `www2.land-oberoesterreich.gv.at` 10, `ltmobil.bgld-landtag.at` 10,
`vorarlberg.at` 9, `noe-landtag.gv.at` 9, `citizens-initiative.europa.eu` 9,
`www.salzburg.gv.at` 7, `www.bgld-landtag.at` 7, `suche.vorarlberg.at` 7,
`publications.europa.eu` 6, `www.data.gv.at` 5, `www.landtag.steiermark.at`
4, `begutachtungs-monitor.at` 4, `www.tirol.gv.at` 3,
`www.land-oberoesterreich.gv.at` 3, `european-union.europa.eu` 2,
`www.ktn.gv.at` 1, `service.salzburg.gv.at` 1, `register.eci.ec.europa.eu`
1, `lte.tirol.gv.at` 1. Antworten außer 200: 403 (`register.eci…`,
`robots.txt`), 503 (`service.salzburg…`, `robots.txt`), 404 (`robots.txt`
von `www2.land-oberoesterreich.gv.at` und `www.data.gv.at`: keine
Einschränkung), 204 (drei Abfragen der Schnittstelle des Parlaments ohne
Inhalt). Keine 429, keine Sicherheitsprüfung.

Am Nachmittag, zwischen 13:50 und 14:22 Uhr, 1.062 weitere an sechs Hosts
der Landtage: `www2.land-oberoesterreich.gv.at` 534, `suche.vorarlberg.at`
284, `noe-landtag.gv.at` 184, `ltmobil.bgld-landtag.at` 56,
`vorarlberg.at` 2, `www.bgld-landtag.at` 2; dazu die dritte an die
`robots.txt` von `service.salzburg.gv.at` (503). Antworten außer 200: fünf,
eine `robots.txt` mit 404 (keine Einschränkung), zwei falsch
zusammengesetzte Adressen und zwei Netzfehler. Keine Sperre.

### Anfragen (05.12.2026)

Vier, je eine, über `scripts/lib/http.ts`: die `robots.txt` von
`service.salzburg.gv.at` um 10:30 Uhr (503, das vierte Mal),
`e-government.bgld.gv.at/impressum` (200), `www.noe.gv.at/noe/Impressum.html`
(200) und `www.tirol.gv.at/landtag/` (200, für die Anschrift der
Landtagsdirektion).

## Nachprüfung 13.12.2026: Steiermarks „Plattform Landesrecht" als Quelle

Die Frage: Kann der Monitor die Gesetzesentwürfe der Steiermark vor Juni
2015 und ihre Verordnungsentwürfe von der „Plattform Landesrecht" des Landes
lesen, damit die beiden Zellen Archiv und Verordnungsentwürfe nicht mehr
sagen, dass der Monitor sie nicht liest (die Verordnungsentwürfe gar nicht,
das Archiv erst ab Juni 2015, `shared/utils/datenlage.ts`)? **Nein, nicht
ohne Zustimmung des Landes.** Nichts gebaut.

**Der Host.** Die Plattform liegt im CMS des Landes,
`www.verwaltung.steiermark.at/cms/…` (die Verordnungsentwürfe unter
`/cms/ziel/74835225/DE/`, die Liste unter `/cms/list/74835225/DE/`), nicht
in PALLAST und nicht unter `stmk.gv.at`. Der Monitor hat den Host nie
gelesen; eine Sperre ist weder im Code noch in den Unterlagen verzeichnet.

**`robots.txt`** (gelesen 13.12.2026): sperrt sieben benannte Crawler ganz;
für `User-agent: *` nur einzelne Pfade (`/cms/auth.php`, `/app/feedback/`,
`/app/gaestebuch/`, `/app/verschicken/`, `/app/webcam/`,
`/cms/*?facebook=J`, `/cms/bilder/popup/*`, `/luft2/`,
`/cms/ziel/3464002/DE/`, `/cms/list/5166747/`). Die Seiten der Plattform
sperrt sie nicht.

**Nutzungsbedingungen** (Impressum, `www.verwaltung.steiermark.at/cms/ziel/5198747/DE/`,
gelesen 13.12.2026; Medieninhaber und Betreiber: Land Steiermark,
Landesamtsdirektion), Abschnitt „Copyright, Marken- und Schutzrechte":
„Alle Inhalte auf dieser Webseite sind urheberrechtlich geschützt. Texte,
Bilder, Grafiken, Sound, Animationen und Videos unterliegen dem Schutz des
Urheberrechts und anderer Schutzgesetze. Der Inhalt darf nicht zu
kommerziellen Zwecken kopiert, verbreitet, verändert oder Dritten
zugänglich gemacht werden. Jede Nutzung, insbesondere die Speicherung in
Datenbanken, Vervielfältigung, Verbreitung, Bearbeitung und jede Form von
gewerblicher Nutzung sowie die Weitergabe an Dritte - auch in Teilen oder
in überarbeiteter Form - ohne Zustimmung des oder der Betreiber*in bzw.
Urheber*in ist untersagt." Eine offene Lizenz nennt die Seite nicht. Das
Impressum nennt „Open Government Data" als Teil des Angebots.

**Offene Daten.** Eine Suche im Katalog von `data.gv.at` (13.12.2026, je
eine Abfrage nach „Begutachtung Steiermark" und „Verordnungsentwurf
Steiermark", die ersten 50 Treffer) fand keinen Datensatz des Landes
Steiermark mit Begutachtungs- oder Verordnungsentwürfen; der Katalog des
Landes (`harvest-stmk`) zeigt dort Geodaten. Der einzige Treffer
„Aktuelle Begutachtungsentwürfe" ist Vorarlbergs (Herausgeber „Land
Vorarlberg (IFG)", Kontakt die Abteilung Gesetzgebung); für die Zellen
Vorarlbergs ist er nicht weiter gelesen.

**Was daraus folgt.** Ein Archivleser speichert die Liste und hält sie
vor, also genau die „Speicherung in Datenbanken", die die Bedingungen ohne
Zustimmung untersagen. Anders als bei PALLAST, für das dasselbe Impressum
verlinkt ist, hat hier kein Betreiber einen Weg genannt. Dass die Entwürfe
selbst wahrscheinlich freie Werke sind (§ 7 Abs. 1 UrhG,
`amtliche-werke-landesdokumente.md`), trägt die Liste als Sammlung nicht:
ob das Datenbankrecht (§ 76c ff. UrhG) entgegensteht, ist offen
(`docs/decisions/legal.md`, „Open questions"). Der Weg ist eine Anfrage beim
Land um Zustimmung oder um die Liste als offene Daten. Die Zellen bleiben,
wie sie sind: Sie sagen richtig, dass der Monitor die Plattform nicht
liest.

**Nicht geprüft:** die Liste selbst (Zahl der Einträge vor Juni 2015 und
der Verordnungsentwürfe, Felder je Eintrag); sie wird erst nach einer
Zustimmung abgerufen. Ob PALLAST Begutachtungen vor der XVII. GP in einem
weiteren Archiv führt; danach wäre der Landtag zu fragen, nicht zu suchen.

### Anfragen (13.12.2026)

Vier, je eine, über `scripts/lib/http.ts`, Kennung des Monitors, zehn
Sekunden Abstand am Host des Landes: die `robots.txt` von
`www.verwaltung.steiermark.at` (200) und sein Impressum (200); zwei
Suchen im Katalog von `www.data.gv.at` (200).

## Nachprüfung 14.12.2026: jede Zelle der Entwürfe

Jede Zelle des Bundes und der neun Länder noch einmal, je Zelle drei
Fragen: was die Quelle veröffentlicht, was der Monitor liest (aus dem Code),
und jede Einzelheit ihres Textes. Jede Seite, auf der eine Zelle ruht,
einmal über `scripts/lib/http.ts` abgerufen und an der gespeicherten Kopie
gelesen; Steiermarks Webseiten nicht (403 seit 25.11.2026), nur seine
Schnittstelle. Was eine Zelle ändert, wurde ein zweites Mal an der Kopie
oder am Code geprüft. Stellungnahmen wurden nicht abgerufen.

### Was nicht stimmte, und was jetzt steht

| Quelle · Schritt | Bisher | Beleg | Jetzt |
|---|---|---|---|
| Steiermark · Frist | „die Schnittstelle … liefert sie noch nicht" | `datEvaluation` in 3 von 3 gelesenen Entwürfen, einer der XVII. GP; die laufende Liste trägt jede Frist der Periode | veröffentlicht, gelesen; der Satz der Zusammenfassung dazu entfällt |
| Kärnten · Archiv, Frist, Zusammenfassung | „nennt weder Beginn noch Frist", „datiert abgeschlossene Begutachtungen nicht" | Die Seite „abgeschlossene Begutachtungen 2021" nennt 26-mal „Begutachtungsfrist: TT.MM.JJJJ" (auch die Kopie vom 23.10.2026); 2022 bis 2026 kein Datum. `fristOf` liest nur ausgeschriebene Monate | Ende der Frist für 2021 genannt; der Leser liest es seit 14.12.2026 auch in Ziffern, die Entwürfe von 2021 stehen damit in ihrem Zeitraum |
| Burgenland · Weg, Kundmachung | „zu abgeschlossenen Gesetzesentwürfen" | Ansicht Verordnungen 2007, 2020, 2024: 30 von 30 mit „Beschluss der Landesregierung" oder „Verordnung des Landeshauptmannes, vom …, LGBl. Nr. …" | zu Gesetzes- und Verordnungsentwürfen; teilweise bleibt für den einen von 30 Gesetzesentwürfen ohne die Zeile |
| Steiermark · Weg | „zu jedem Gesetz Vorlage und Ausschussbericht" | Diese Erhebung, Abschnitt 1: 300 Regierungsvorlagen, 127 Initiativanträge, 7 Ausschussanträge, 3 nur Ausschussbericht von 437 | „zu fast jedem Gesetz Vorlage oder Antrag und Ausschussbericht" |
| Oberösterreich · Verordnungen, Archiv | „nach der Frist nichts mehr"; Archiv „seit 2020", gelesen | „Alle abgelaufenen Begutachtungsentwürfe von Landesverordnungen seit September 2017" (`190602.htm`, eine Seite je Jahr; 2025: 107 PDF mit Frist). Der Leser liest nur die laufende Liste | Archiv der Verordnungsentwürfe seit September 2017, vom Monitor nicht gelesen; die Liste von `/entwuerfe` nennt Oberösterreich darum als nicht vollständig |
| Niederösterreich · Kundmachung | „Entwurf verschwindet mit Fristende" | Der Gegenstand der Regierungsvorlage im Landtag nennt „Kundmachung in LGBl. Nr. 52/2026" (Ltg.-1056/XX-2026) | Die Vorlage nennt das Gesetzblatt; das Land verknüpft sie nicht mit dem Entwurf. Kundmachung und Weg „teilweise", wie die Stellungnahmen: die fehlende Verknüpfung ist die Lücke des Landes (`ui.md`, 11.12.2026) |
| Bund · Zusammenfassung | „jeden Entwurf im RIS", „jeden weiteren Schritt" | 60/ME der XXVIII. GP ohne Eintrag im RIS, 12 von 350 der XXVII. (`docs/decisions/parliament.md`) | „fast jeden", „die weiteren Schritte" |
| Bund · Abstimmung | „eine Abstimmung im Ausschuss nennen die Daten nicht" | Die Stufe „Ausschussberatungen NR" nennt die Klubs für und gegen einen angenommenen Abänderungsantrag (46 Vorlagen im Zwischenspeicher) | nur über einen Abänderungsantrag, nicht über die Vorlage; diese Abstimmung liest der Monitor nicht (liest einen Teil) |
| Bund · Weg | „verknüpft … nur einen" | Belegt an 44/ME und 93/ME; in den übrigen Vorlagen mit mehreren Entwürfen trägt jeder den Verweis | „manchmal nur einen" |

Ein Fehler des Lesers, kein Text: Wien setzte am 14.12.2026 den Titel eines
Eintrags (2026008) als fetten Absatz statt als Überschrift; der Leser las
ihn als Teil des Eintrags darüber. Behoben auf dem Branch
`wien-entry-headings`.

### Bestätigt

Salzburg und Vorarlberg ohne Fehler; Niederösterreich bis auf die
Kundmachung; Tirol, Wien und die übrigen Zellen der anderen Länder wie
geführt. Nur aus Memo und Code, nicht neu gelesen: Vorarlbergs „farbig"
(die Dokumente liegen unter `/documents/`, das die `robots.txt` ausschließt),
Vorarlbergs Abstimmung im Protokoll von 2023, Tirols `robots.txt` der
Landtagsevidenz (der Host antwortete mit einer fehlerhaften HTTP-Antwort).

### Offen: wann „veröffentlicht", wann „teilweise"

Vier Zellen der Textgegenüberstellung messen nach verschiedenen Maßstäben:
Salzburg (93 von 239) steht als „teilweise", Oberösterreich (73 von 90 laut
der Zahl neben der Zelle; 16121 ohne) als „veröffentlicht", Tirol als
„veröffentlicht", obwohl der ändernde Entwurf 841/2026 keine trägt, der
Bund als „zu den meisten Entwürfen" (nach einer Zählung im Zwischenspeicher
1.687 von 4.627, nicht nachgerechnet). Steiermarks Form: die zwei heute
gelesenen sind zweispaltig nach dem Muster des Bundes, die Erhebung vom
24.11.2026 fand bei acht Dokumenten einen Text in einer Spalte; beides
kommt vor. Die Zellen ändern sich erst mit einer Regel, was als
„veröffentlicht" zählt.

**Entschieden am selben Tag** (`docs/decisions/ui.md`, „What makes the
fill"): Die Zelle beantwortet die Frage ihres Schritts für jeden Entwurf,
den er betrifft; eine belegte Lücke macht „teilweise", ohne Schwelle. Für
die Textgegenüberstellung zählen ändernde Entwürfe. Damit: Oberösterreich
55 von 61 ändernden Gesetzesentwürfen (ohne: 16039, auch nicht im PDF;
16121 ist ein neues Gesetz und kein Gegenbeispiel), Tirol ohne bei
841/2026, der Bund 93 von 116 ändernden Entwürfen der XXVIII. GP, die ohne
Ministerialentwurf im RIS stehen, meist Verordnungen (ohne: das
Bäderhygienegesetz, Ausbildungsordnungen; gezählt an den Antworten der
eigenen Website zu jedem Eintrag) — alle drei „teilweise". Steiermark
bleibt „veröffentlicht", mit beiden Formen in den Worten (seit 15.12.2026
„teilweise", siehe „Nachprüfung 15.12.2026" unten). Die Zählung von
1.687 aus 4.627 hatte neue Gesetze und Verordnungen mitgezählt, die keine
Textgegenüberstellung brauchen.

Beim Belegen jeder Zelle nach der Regel kam eine weitere dazu: die Frist
des Bundes, „teilweise", weil ein Eintrag im RIS (eine Novelle des
Flughafen-Bodenabfertigungsgesetzes, `BEGUT_COO_2026_100_2_364137`) weder
Beginn noch Ende trägt; die übrigen 4.626 tragen beide. Jede Zelle nennt
seither in ihrem Kommentar ihren Beleg: eine Zählung, eine Stichprobe mit
Größe, oder den Entwurf, dem es fehlt.

Weiter zu zählen, bei der nächsten Zählung: Wiens abgeschlossene Entwürfe
(3 statt 2, der Fehler des Lesers galt schon am 03.12.2026), Kärntens
Beschlüsse (37 statt 35), Oberösterreichs Abstimmungen (68 von 85 statt
64 von 81), Steiermarks Kundmachung (am 03.12.2026 nicht abrufbar).

### Anfragen (14.12.2026)

Über `scripts/lib/http.ts`, Kennung des Monitors mit `datenlage-check`, je
Host mindestens 1,5 Sekunden Abstand, an Steiermarks Schnittstelle über die
Funktionen des Lesers und damit 10 Sekunden (`STMK_PACER`), kein Abruf
eines Stellungnahmetexts:
Burgenland 15, Kärnten 17, Niederösterreich 8 (Land 4, Landtag 4),
Oberösterreich 9, Salzburg 11 (davon RIS 2), Steiermark 6 an die
Schnittstelle, 1 `robots.txt` (`www.verwaltung.steiermark.at`), 4 an das RIS, Tirol 9 (Landtagsevidenz 2,
`data.gv.at` 3), Vorarlberg 13, Wien 7, Bund 4 (Parlament 2, RIS 2). Keine
403, keine Sperre.

## Nachprüfung 15.12.2026: Steiermarks Textgegenüberstellung

Die Zählung vom 14.12.2026 las Steiermark zum ersten Mal: 136 von 176
Gesetzesentwürfen führen ein Dokument, dessen Titel eine
Textgegenüberstellung nennt; 40 keines, 12 davon nach dem Titel ändernd.
Ein fehlender Titel belegt noch keine Lücke, weil Steiermarks zweite Form,
ein Text in einer Spalte mit farbig markierten Änderungen, im Entwurf
selbst stehen kann. Geöffnet wurde deshalb ein ändernder Entwurf: die
Novelle des Hundeabgabegesetzes 2013 (Begutachtung ab 29.09.2026,
`stmk-659d60a8-5e85-4817-b362-1d23d5ebf61e`), einer der 12 ändernden ohne
Textgegenüberstellung im Titel; die Schnittstelle führt zu ihr drei
Dokumente, Versendeschreiben, Entwurf und Erläuterungen. Ihr Entwurf (drei Seiten)
ändert nur durch Anweisungen („wird wie folgt geändert", achtmal
„lautet:", dreizehnmal „ersetzt"), ohne Text in einer Spalte; ihre
Erläuterungen (drei Seiten) enthalten keine Gegenüberstellung. Nach der
Regel vom 14.12.2026 ist die Zelle damit „teilweise", mit beiden Formen in
den Worten.

Anfragen: 4 an Steiermarks Schnittstelle über `stmkDocumentBytes` (je
Dokument die Antwort des Entwurfs und die Beilage), 10 Sekunden Abstand
(`STMK_PACER`), kein Stellungnahmetext. Keine 403.

## Erhebung 16.12.2026: Steiermarks Weg durch den Landtag

Die offene Frage der „Erhebung 04.12.2026" (Abschnitte 1 und 2: ob die
Vorlage im Landtag die Begutachtung oder deren Geschäftszahl nennt, ob der
Landtag Vorlage und Beschluss mit Gesetzestext führt), beantwortet über
PALLASTs Schnittstelle, die die Webseiten des Landtags ersetzt, an den
beiden dort genannten Vorlagen.

**Weg: die Geschäftszahl, mit einer späteren Nummer.** Die Vorlage nennt
die Begutachtung nicht, und die Begutachtung keine Vorlage. Beide liegen
aber in einem Akt der Landesregierung, die Vorlage als späteres Stück:

| Begutachtung | Geschäftszahl | Regierungsvorlage | Geschäftszahl | Beschluss |
|---|---|---|---|---|
| Seveso-Betriebe Gesetz 2017, ab 26.02.2025 | ABT03VD-413465/2024-7 | EZ 363/1, 20.03.2025 | ABT03VD-413465/2024-11 | Landtagsbeschluss Nr. 39 (EZ 363/3), 29.04.2025 |
| StKBBG/StKBFG-Novelle 2026, ab 31.03.2026 | ABT03VD-1957/2012-109 | EZ 1409/1, 21.05.2026 | ABT03VD-1957/2012-113 | Landtagsbeschluss Nr. 477 (EZ 1409/6), 07.07.2026 |

Ein Akt kann alt sein und frühere Novellen desselben Gesetzes halten
(1957/2012). Eine Suche nach der Einlagezahl (`ezOz`) listet alles einer
EZ: zu 1409 die Vorlage (1409/1), den Bericht des Ausschusses (1409/3,
„Bericht (§ 36 GeoLT)"), zwei Entschließungsanträge (1409/4, 1409/5) und
den Beschluss (1409/6); zu 363 Vorlage, Bericht und Beschluss. Der Beschluss
trägt keine Geschäftszahl; er steht unter der EZ der Vorlage. Die Zeilen der
Suche tragen weder Geschäftszahl noch Datum; beides steht erst in der
Antwort zu jedem Dokument.

**Texte: Vorlage und Beschluss mit Gesetzestext, als Word-Dokument.** Die
Vorlage führt „Gesetzestext" und „Erläuterungen" (oder „Vorblatt und
Erläuterungen") als .docx und die „Textgegenüberstellung" als PDF; der
Beschluss nur „Gesetzestext", .docx. Der Beschluss zu 363 ist die Datei der
Vorlage, Byte für Byte; der zu 1409 weicht in einem Zeichen ab: das „§" in
§ 33 Z 2, das der Vorlage fehlte. Der Kopf des Beschlusses
(`attachmentProposal`) nennt Nummer, Sitzung, Tag und die Abstimmung
(„einstimmig"; „mehrheitlich (mit den Stimmen von …)", je nach Anweisungen
getrennt). Den Bericht des Ausschusses hat diese Erhebung nicht geöffnet.

**Was der Monitor daraus macht** (17.12.2026, `stmkLandtag.ts`,
`docs/decisions/laender.md`): Auf der Seite eines Entwurfs sucht er die
Vorlage auf zwei Wegen, über den Titel (gleich nach Angleichung, die erste
nach Beginn der Begutachtung, binnen eines Jahres) und über den Akt der
Geschäftszahl (ein Akt der Vorlage ist der des Entwurfs, keine andere
Begutachtung des Akts dazwischen, der Titel nicht fremd). Finden beide
dieselbe oder nur einer eine, gilt sie; finden sie verschiedene, entscheidet
er nicht. Den Beschluss findet er über die EZ der Vorlage und vergleicht die
Vorlage mit seinem Text. Über alle drei Perioden gemessen (213
Begutachtungen, 289 Vorlagen zu Gesetzen, 17.12.2026): 175 Vorlagen
gefunden, 2 nicht entschieden, 36 nicht gefunden. Der Akt allein reicht
nicht: Der Verfassungsdienst führt die Begutachtung oft unter eigenem Akt,
die Fachabteilung die Vorlage unter einem anderen; die Geschäftszahl einer
Vorlage kann mehrere Akten nennen (EZ 590/1: „ABT13-1382/2016-19;
ABT13-12.00-32/2004-598"); das Merkmal `indOnlyLaws` der Suche lässt drei
Gesetzesvorlagen der XVII. GP aus. Damit die Zellen: Weg „vom Monitor
selbst zugeordnet" (bisher „teilweise", der Monitor las nichts davon),
Texte „veröffentlicht", gelesen (bisher „teilweise", offen). Die Abstimmung
im Kopf des Beschlusses liest der Monitor nicht; die Zelle „Abstimmung"
bleibt wie geführt.

### Anfragen (16. und 17.12.2026)

An PALLASTs Schnittstelle, 10 Sekunden Abstand, kein Stellungnahmetext:
am 16.12.2026 vier Suchen (EZ/OZ 363/1, 1409/1, EZ 1409, die Begutachtungen
nach dem Titel) und vier Dokumente (die Begutachtung 41497f29, die
Vorlagen 363/1 und 1409/1, der Beschluss 1409/6); am 17.12.2026 über
`scripts/lib/http.ts` (Kennung `stmk-landtag-fixtures`) sechs: die drei
Gesetzestexte von 363/1, 1409/1 und 1409/6, eine Suche nach EZ 363, der
Beschluss 363/3 und sein Gesetzestext. Keine 403.

## Nachprüfung 23.12.2026: Salzburgs Weg zur Regierungsvorlage

Die Zelle Salzburg · Weg sagte „nicht veröffentlicht, vom Monitor selbst
zugeordnet: erst nach der Kundmachung, über das RIS". Für die Listen und das
Register des Landes stimmt das: Sie nennen keine Vorlage. In der
Gegenrichtung stimmt es nicht für alle. Einzelne Regierungsvorlagen nennen
in ihrem Kapitel über das Begutachtungsverfahren die Adresse, unter der die
Stellungnahmen stehen (`service.salzburg.gv.at/pub/get/attachments/<Nummer>`),
und die Nummer ist die des Entwurfs im Register.

**Gezählt** an den gespeicherten Vorlagen der XV. bis XVII. GP, im Text und
an den Verweisen im PDF: 13 von 209 führen zu den Stellungnahmen, davon vier
der XV. GP über eine ältere Form der Adresse ohne Nummer. In der XVII. GP
sind es sechs. Der Bestand ist, was der Zwischenspeicher hält, keine
vollständige Liste.

| Vorlage (XVII. GP) | Nummer in der Adresse | Entwurf im Register |
|---|---|---|
| 2. Session, Nr. 531 | 28633 | Naturschutzgesetz 1999 und Landesumweltanwaltschafts-Gesetz |
| 3. Session, Nr. 383 | 31395 | Objektivierungsgesetz 2017 |
| 3. Session, Nr. 543 | 32441 | Fördertransparenzgesetz |
| 4. Session, Nr. 467 | 34234 | Landesbedienstetengesetz |
| 4. Session, Nr. 468 | 34239 | Begleitgesetz zum Landesbedienstetengesetz |
| 4. Session, Nr. 543 | 34550 | Gemeindebeamtengesetz 1968 und Gemeinde-Vertragsbedienstetengesetz 2001 |

Die Entwürfe zu den sechs Nummern sind über `/api/laender/sbg/<Nummer>` des
Monitors bestätigt. Damit ist die Zelle „teilweise veröffentlicht, der
Monitor liest es nicht", und in den Worten steht, dass er die Vorlage selbst
findet. Mit dieser Adresse ließe sich eine Vorlage schon vor der Kundmachung
ihrem Entwurf zuordnen; gebaut ist das nicht.

Anfragen: keine an das Land, sechs an die eigene Schnittstelle.
