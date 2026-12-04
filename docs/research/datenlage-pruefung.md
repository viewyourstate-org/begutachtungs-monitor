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
