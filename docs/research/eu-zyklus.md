# Der EU-Zyklus: Quellen, Lizenzen, Stadien

**Status:** Erhoben am 14. und 15.11.2026, einzelnes später (Tag steht
dabei). Gebaut seit 15.11.2026: die Leiste eines Rechtsakts, eines Vorschlags
und einer Initiative der Kommission, die offenen Rückmeldefenster, wer
Rückmeldung gab, die Europäische Bürgerinitiative und die umzusetzenden
Richtlinien. Die Regeln dazu stehen in `docs/decisions/eu.md` und
`eu-feedback.md`; diese Notiz hält die Belege: Lizenzen, Schnittstellen,
Messungen und was offen ist.

**Frage:** Aus welchen amtlichen Quellen lässt sich der Weg eines
EU-Rechtsakts lesen, von der Konsultation der Kommission bis zur
Umsetzungsfrist, und was erlauben diese Quellen?

„Nicht belegt" heißt: nicht gelesen oder nicht gefunden, nicht aus dem
Gedächtnis ergänzt. Musterakt aller Proben: Richtlinie (EU) 2024/1069 (CELEX
`32024L1069`), Verfahren 2022/0117(COD), Vorschlag COM(2022) 177.

## 1. Lizenzen

| Quelle | Schnittstelle | Weiterverwendung laut Quelle | Was nicht übernommen wird |
|---|---|---|---|
| EUR-Lex / Cellar | SPARQL, dokumentiert | Metadaten CC0 1.0 | Texte der Rechtsakte (nur Link), Logo |
| „Ihre Meinung zählt" | JSON, **undokumentiert** | CC BY 4.0 für Inhalte der EU; Beiträge Dritter nicht | Texte und Anhänge der Rückmeldungen, Namen von Personen, Personendaten der Bediensteten |
| Register der Bürgerinitiative | JSON, Dokumentation nicht gefunden | CC BY 4.0 für Inhalte der EU | Namen und E-Mail der Organisatoren, Geldgeber, Texte der Initiative, Logos |
| Europäisches Parlament, Open Data | REST, dokumentiert (OpenAPI) | CC BY 4.0, höchstens 500 Abrufe in 5 Minuten | nicht verwendet |
| Legislative Observatory | nur HTML | rechtlicher Hinweis **nicht gelesen** (HTTP 403) | nur verlinkt |
| Rat, öffentliches Register | nicht geprüft | Beschluss (EU) 2017/1842: unentgeltlich, mit Quellenangabe | nicht verwendet |

Was die Seite dazu sagt: `/quellen#eurlex`, `#kommission`,
`#buergerinitiative`.

### 1.1 EUR-Lex und der Cellar

Der rechtliche Hinweis von EUR-Lex wurde am 04.11.2026 im Browser gelesen
(Skripte erhalten eine Bot-Prüfung): Metadaten von EUR-Lex sind der Public
Domain gewidmet (CC0 1.0), Rechtstexte nach Beschluss 2011/833/EU
weiterverwendbar, redaktionelle Inhalte CC BY 4.0, das Logo gar nicht —
`https://eur-lex.europa.eu/content/legal-notice/legal-notice.html?locale=de`.

### 1.2 „Ihre Meinung zählt" (Portal der Kommission)

**Schnittstelle.** Das Portal ist eine Einzelseiten-Anwendung unter
`https://ec.europa.eu/info/law/better-regulation/have-your-say_de`. Sie lädt
ihre Daten von drei Adressen, die ohne Schlüssel mit JSON antworten:

- `…/better-regulation/brpapi/searchInitiatives?text=…&size=…&language=EN`
  (Suche; 4.164 Initiativen am 14.11.2026),
- `…/better-regulation/brpapi/groupInitiatives/<id>` (eine Initiative mit
  ihren Veröffentlichungen; 97 KB beim Musterakt, weil jeder Titel in 24
  Sprachen und jede Sprachfassung jedes Dokuments mitkommt),
- `…/better-regulation/api/allFeedback?publicationId=<id>&page=…&size=…`
  (die Rückmeldungen zu einer Veröffentlichung).

**Eine dokumentierte oder amtliche Schnittstelle: nicht gefunden.**
`brpapi/v3/api-docs` und `brpapi/swagger-ui.html` liefern nur die Hülle der
Anwendung. Ihr Skript und ihre englische Textdatei
(`…/better-regulation/assets/i18n/en.json`, 1.167 Schlüssel) enthalten kein
Wort zu API, Weiterverwendung oder Lizenz. Eine Websuche fand nur Werkzeuge
Dritter, die dieselben Adressen abgreifen. Auf `data.europa.eu` liegt kein
Datensatz des Portals (geprüft 23.11.2026: Der Katalog des
Generalsekretariats, `sg`, führt neun Datensätze, keinen zum Portal; die
Phrasensuche nach „have your say" über alle Kataloge trifft keinen einer
EU-Stelle). Die `robots.txt` von `ec.europa.eu` enthält im Block für alle
Clients keine Regel zu `/info/law/` oder zu den Schnittstellen.

**Bedingungen.** Das Portal hat eigene Seiten nur zu Verhaltensregeln
(„Rules for feedback and suggestions") und zum Datenschutz („specific
privacy statement"), keine zur Weiterverwendung. Es gilt der rechtliche
Hinweis der Kommission, `https://commission.europa.eu/legal-notice_en`:

> „Unless otherwise indicated (e.g. in individual copyright notices), content
> owned by the EU on this website is licensed under the Creative Commons
> Attribution 4.0 International (CC BY 4.0) licence. This means that reuse is
> allowed, provided appropriate credit is given and changes are indicated."

> „You may be required to clear additional rights if a specific content
> depicts identifiable private individuals or includes third-party works."

Grundlage ist der Beschluss 2011/833/EU der Kommission (CELEX `32011D0833`).
Art. 6 Abs. 1: Dokumente werden „uneingeschränkt und ohne Beantragung zur
Weiterverwendung bereitgestellt"; als Bedingung nennt Abs. 2 „die
Verpflichtung des Nutzers, die Quelle des Dokuments anzugeben" und „die
ursprüngliche Bedeutung oder Botschaft des Dokuments nicht verzerrt
darzustellen". Art. 2 Abs. 2 lit. b nimmt aus: „Dokumente, deren
Weiterverwendung die Kommission nicht gestatten kann, weil sie geistiges
Eigentum Dritter sind".

Dass der Hinweis von `commission.europa.eu` auch für die Anwendung unter
`ec.europa.eu/info/law/better-regulation` gilt, sagt die Anwendung selbst
nicht; welcher Link in ihrer Fußzeile steht, ist ohne Browser **nicht
belegt**. Der Beschluss 2011/833/EU gilt unabhängig davon für alle
veröffentlichten Dokumente der Kommission (Art. 2 Abs. 1).

**Daraus folgt:**

- *Daten der Initiative* (Titel, Art des geplanten Rechtsakts, Stadium,
  Zeitraum der Rückmeldung, Zahl der Rückmeldungen, Aktenzeichen): von der
  Kommission erstellt, weiterverwendbar mit Quellenangabe und Hinweis auf
  Änderungen.
- *Rückmeldungen* (Text, Anhänge): geistiges Eigentum der Einsender, von der
  Lizenz nicht erfasst. Sie werden verlinkt, nicht übernommen.
- *Personendaten in Rückmeldungen.* Die Datenschutzerklärung des Portals:
  „The publication of your name together with your contribution or feedback
  is based on your consent"; und für die Zeit nach Fristende: „you may
  choose to have your personal details removed online and your contribution
  made anonymous". Eine Rückmeldung trägt die Felder `firstName`, `surname`,
  `organization`, `country`, `userType` (`EU_CITIZEN`, `NON_EU_CITIZEN`,
  `NGO`, `COMPANY`, `BUSINESS_ASSOCIATION`, `PUBLIC_AUTHORITY`, …) und
  `publication` (`WITHINFO` oder `ANONYMOUS`). In der Probe (zehn
  Rückmeldungen zum Musterakt) waren Vor- und Nachname bei jeder
  `WITHINFO`-Rückmeldung gefüllt, auch bei `EU_CITIZEN`. Ein Speicher, der
  Namen hält, würde einen Widerruf nicht mitbekommen.
- *Personendaten von Bediensteten.* Jede Veröffentlichung im Datensatz der
  Initiative trägt `authorName`, `authorSurname`, `authorMail`,
  `authorPhoneNumber`, manche `surveyContactMail`. Der Monitor liest eine
  feste Liste von Feldern; diese gehören nicht dazu und erreichen weder
  Speicher noch SSR-Payload.

Die Zahl der Rückmeldungen steht als `totalFeedback` an jeder
Veröffentlichung der Initiative; für sie allein muss `allFeedback` nicht
abgerufen werden.

### 1.3 Register der Europäischen Bürgerinitiative

**Schnittstelle.** `https://register.eci.ec.europa.eu/core/api/register/search/ALL/EN/0/3`
(Liste; Kopf am 14.11.2026: 162 Anträge, 136 registriert, 15 erfolgreich, 13
laufend, 14 beantwortet) und
`…/core/api/register/details/<Jahr>/<Nummer>` (eine Initiative, 124 KB für
ECI(2022)000002). Eine Dokumentation: nicht gefunden. Geprüft am 23.11.2026:
Sechs übliche Pfade für eine OpenAPI-Beschreibung unter `/core` antworten mit
404, auf `data.europa.eu` liegt kein Datensatz des Registers, und die
Verordnung (EU) 2019/788 enthält kein Wort zu offenen Daten oder zur
Weiterverwendung. Die öffentliche Seite einer Initiative ist
`…/initiatives/details/<Jahr>/<6 Ziffern>_de` (im Browser geöffnet,
15.11.2026).

**Die Liste aller Initiativen ist langsam und veraltet** (gemessen
25.12.2026): Alle 137 (`…/search/ALL/DE/0/200`) brauchten 24,8 und 26,0
Sekunden, die 13 laufenden (`…/search/ONGOING/DE/0/200`) 0,2, ein Datensatz
(`details`) 0,2. Bei zehn der 13 nannte die Liste aller weniger
Unterstützungen als die der laufenden; für ECI(2026)000002 stimmte der
Datensatz mit der Liste der laufenden überein (18.799 statt 13.898). Der
Monitor fragt nur die laufenden ab.

**Bedingungen.** Die Seite der Bürgerinitiative
(`https://citizens-initiative.europa.eu`) verlinkt in der Fußzeile den
rechtlichen Hinweis `https://european-union.europa.eu/legal-notice_en`, im
Wortlaut gleich dem der Kommission: CC BY 4.0 für Inhalte der EU, Rechte
Dritter und erkennbarer Privatpersonen vorbehalten, Logos ausgenommen.

**Was der Datensatz enthält:** Titel und Ziele in 24 Sprachen, Status,
Daten der Registrierung und der Sammlung, Unterschriften je Mitgliedstaat,
die Antwort der Kommission mit Links (CELEX der Mitteilung). Außerdem
Personendaten: die Mitglieder der Organisatorengruppe mit `fullName`,
`email`, `residenceCountry` (Schalter `privacyApplied`), die Geldgeber mit
Name und Betrag (Schalter `privateSponsor`, `anonymized`), das Logo der
Initiative (von der Weiterverwendung ausgenommen).

**Kein Schlüssel zu einem Rechtsakt.** Der Datensatz verweist auf den
Registrierungsbeschluss der Kommission (`commissionDecision.celex`,
`32022D0482`) und auf ihre Antwort, nicht auf einen Rechtsakt, der aus der
Initiative hervorging. Eine Bürgerinitiative ist damit kein Stadium eines
Rechtsakts, sondern ein eigener Gegenstand.

### 1.4 Europäisches Parlament

**Open-Data-Portal, API v2.** Dokumentiert als OpenAPI unter
`https://data.europarl.europa.eu/api/v2`. Der Kopf der Beschreibung nennt
die Lizenz „CC BY 4.0 - Attribution 4.0 International" und die Grenze:
„Maximum number of requests 500 in 5min." Ein Verfahren:
`…/api/v2/procedures/2022-0117?format=application%2Fld%2Bjson` (17 KB):
`label` „2022/0117(COD)", 18 Ereignisse mit Datum und Art, Verweise auf
Dokumente. Gebraucht wird sie nicht, solange der Cellar die Ereignisse des
Parlaments führt.

Rechtsgrundlage ist der Beschluss des Präsidiums des Europäischen Parlaments
über offene Daten, ABl. C, C/2025/341 vom 10.01.2025 (CELEX `32025D00341`),
Art. 4: „Für die Weiterverwendung der offenen Daten des Parlaments gelten
die Bedingungen gemäß der Lizenz Creative Commons Namensnennung 4.0
International (CC BY 4.0). Rohdaten, Metadaten oder sonstige Dokumente
vergleichbarer Art können alternativ … (CC0 1.0) veröffentlicht werden."
Der rechtliche Hinweis des Portals selbst
(`https://data.europarl.europa.eu/en/legal-notice`) wird erst im Browser
aufgebaut und wurde **nicht gelesen**.

**Legislative Observatory.** Die Verfahrensseite
`https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2022/0117(COD)`
ist HTML, ohne maschinenlesbare Fassung; die deutsche Adresse (`/oeil/de/`)
liefert die englische Seite. Ihr rechtlicher Hinweis,
`https://www.europarl.europa.eu/legal-notice/en`, antwortet einem Skript
mit HTTP 403: **nicht gelesen**. Sie ist nur Linkziel, gebildet aus der
Verfahrensnummer des Cellar.

Nicht jedes Verfahren hat dort eine Seite. Alle 187 Verfahrensnummern der
Karte, je einmal abgefragt am 15.11.2026: 180 mit Seite. Vier ältere
antworten mit 404 (1988/1016(CNS), 1990/0292(SYN), 1992/0412(COD),
2013/0033(NLE)), ebenso 2016/0224(COD), 2018/0063(COD) und 2023/0077(COD),
die das Observatory in Akten „A" und „B" geteilt hat („2016/0224A(COD)" gibt
es). Der Cellar führt die Nummer ohne den Buchstaben; die offene
Schnittstelle des Parlaments kennt beide Akten, nennt aber nicht den
Rechtsakt, in dem eine Akte endete. Deshalb steht die Akte je Rechtsakt von
Hand im Code (`OBSERVATORY_FILE`).

### 1.5 Rat der Europäischen Union

Der Cellar führt die Ereignisse des Rates (2.1); das öffentliche Register des
Rates wurde **nicht abgefragt**. Die Grundlage wäre der Beschluss (EU)
2017/1842 des Rates (CELEX `32017D1842`): Dokumente werden „für alle", „ohne
dass dies jeweils beantragt werden muss", „unentgeltlich" und „zu
kommerziellen und nichtkommerziellen Zwecken" bereitgestellt (Art. 4), mit
der „Verpflichtung des Nutzers, die Quelle des Dokuments anzugeben" (Art. 6
Abs. 1 lit. a); ausgenommen ist „geistiges Eigentum Dritter" (Art. 2 Abs. 2
lit. a).

## 2. Stadien, wie die Quellen sie führen

### 2.1 Der Cellar: Dossier und Ereignisse

Ein Rechtsakt hängt an einem Dossier (`cdm:dossier`), das Dossier trägt die
Kennungen und eine Liste von Ereignissen (`cdm:event_legal`). Für den
Musterakt:

| Was | Eigenschaft | Wert |
|---|---|---|
| Verfahrensnummer | `cdm:procedure_code_interinstitutional_reference_procedure` | `2022/0117/COD` |
| Art des Verfahrens | `…_has_type_concept_type_procedure_code_interinstitutional` | `OLP` |
| Vorschlag | `cdm:dossier_type_reference` / `_year_reference` / `_number_reference` | `COM` / `2022` / `177` |
| Vorschlag als Werk | `cdm:dossier_initiated_by_act_preparatory` → `cdm:work_id_document` | `celex:52022PC0177` |
| Ereignis | `cdm:event_legal_part_of_dossier`, `…_date`, `…_has_type_concept_type_event_legal`, `…_initiated_by_institution` | 23 Ereignisse, alle datiert |

Gemessen am 14.11.2026 über die 231 Rechtsakte der Karte: 208 mit Dossier,
184 mit Verfahrensnummer, 188 mit der COM-Nummer des Vorschlags, 199 mit
mindestens einem Ereignis (4.479 Ereignisse, alle datiert, 85 Arten).

Fallen und Klärungen (Autoren, Tag des Vorschlags, Geltungsbeginn und das
falsche Datum gemessen am 15.11.2026 über 235 Rechtsakte):

- **Vom Rechtsakt zum Dossier führen zwei Eigenschaften, und nur eine ist
  überall gesetzt:** `cdm:resource_legal_produced_by_dossier` am Rechtsakt
  findet 76 der 231 Dossiers, die Gegenrichtung
  `cdm:dossier_produces_resource_legal` am Dossier 208.
- **Eine Adresse nie als FILTER auf das CELEX-Literal schreiben:** 55 bis 90
  Sekunden je Abfrage; über `owl:sameAs` auf die CELEX-Ressource 0,25.
- **Das Vokabular wechselt mit der Zeit.** `ADP_R1_POS_byEP` und
  `AMEND_R1_byEP` heißen in der Autoritätstabelle beide „Standpunkt des EP
  in erster Lesung", das ältere `OPI_R1_byEP` „Stellungnahme des Parlaments
  in 1. Lesung". Gezeigt wird nur, was auf der gelesenen Liste steht
  (`shared/utils/euEvents.ts`); alles andere ist ungelesen, nicht „nicht
  geschehen". Die Tabelle:
  `http://publications.europa.eu/resource/authority/event/<Code>`.
- **Acht Dossiers tragen eine zusammengesetzte Nummer** („722 - 3"): Teile
  eines Pakets. 20 tragen die Bezugsart `OP_DATPRO` statt `COM`; ihre
  Bedeutung ist nicht belegt.
- **Wer einen Rechtsakt erlassen hat, steht als Autor am Rechtsakt**
  (`cdm:work_created_by_agent`): Parlament und Rat 167, Rat allein 27,
  Kommission 41. Von den 23 ohne Dossier sind 21 Rechtsakte der Kommission;
  die zwei anderen sind die Verordnung (EWG, Euratom) Nr. 1182/71 und die
  Richtlinie (EU) 2024/825.
- **Der Tag des Vorschlags ist der des Dokuments** (`cdm:work_date_document`
  am vorbereitenden Rechtsakt); das Ereignis `ADP_byCOM` ist im Musterakt
  einen Tag später datiert. Das Observatory nennt den Tag des Dokuments.
- **Ab wann ein Rechtsakt gilt, ist typisiert:** `EV` „Inkrafttreten", `MA`
  „Anwendung", `MA/PART` „Teilweise Anwendung", `PE` „Wirksamwerden". 38 der
  68 Verordnungen tragen einen eigenen Geltungsbeginn, 12 der 13 Beschlüsse
  nur ein Wirksamwerden.
- **Ein Datum war falsch:** Die Veröffentlichung der Richtlinie (EU) 2024/884
  steht als Ereignis am 19.04.2024, im Amtsblatt und im Observatory am
  19.03.2024. Die Seite liest die Fundstelle deshalb vom Rechtsakt.
- **Die Kennzeichen für den Stand eines Vorschlags widersprechen sich.** 308
  Dossiers des ordentlichen Verfahrens tragen `PROP_PENDING`; bei 120 davon
  steht `cdm:dossier_pending-proposal` auf 0, und 90 stammen aus 2010 bis
  2016. Das Feld „file-status" sagt PENDING bei 22 der 52 zurückgezogenen
  Dossiers von 2019 bis 2024. 50 dieser 52 tragen einen datierten Schritt
  `WDW_byCOM`. Daraus folgt die Regel über den Stand eines Vorschlags in
  `shared/utils/euVorschlag.ts`.
- **Frische Vorschläge haben manchmal noch keinen deutschen Titel**
  (COM(2026) 780: nur englisch); die Seite zeigt den englischen und sagt es.

### 2.2 Das Portal: Initiative und Veröffentlichungen

Eine Initiative (`groupInitiatives/<id>`) ist eine Folge von
Veröffentlichungen; jede hat Art, Stadium, Aktenzeichen, Datum, Ende der
Rückmeldefrist und Zahl der Rückmeldungen. Der Musterakt, Initiative 13192:

| `type` | `frontEndStage` | `reference` | veröffentlicht | Frist bis | `totalFeedback` |
|---|---|---|---|---|---|
| `INIT_PLANNED` | `INIT_PLANNED` | Ares(2021)5351797 | 03.09.2021 | — | 0 |
| `ROADMAP` | `ROADMAP` | Ares(2021)6011536 | 04.10.2021 | 01.11.2021 | 10 |
| `OPC_LAUNCHED` | `OPC_LAUNCHED` | ANTISLAPP | 04.10.2021 | 10.01.2022 | 146 |
| `PROP_DIR` | `ADOPTION_WORKFLOW` | **COM(2022)177** | 29.04.2022 | 29.06.2022 | 22 |

Die Stadien in den Worten des Portals (seine Textdatei): `INIT_PLANNED`
„In preparation", `ROADMAP` „Roadmap", `PLANNING_WORKFLOW` „Call for
evidence", `OPC_LAUNCHED` „Public consultation", `ISC_WORKFLOW` „Draft act",
`ADOPTION_WORKFLOW` „Commission adoption".

**Offene Fenster: eine Abfrage.** Die Schnittstelle nimmt die Felder der
Suchmaske unter ihren Namen (`text`, `topic`, `frontEndStage`, `category`,
`feedbackStatus`, `feedbackOpenDateFrom`, `feedbackOpenDateClosedBy`,
`frontEndType`, `documentCategory`); einen unbekannten Namen ignoriert sie
und antwortet mit allem. Am 14.11.2026:

| Abfrage | Treffer | davon |
|---|---|---|
| `feedbackStatus=OPEN` | 49 | 18 Aufforderungen zur Stellungnahme, 17 Entwürfe von Rechtsakten, 11 angenommene Vorschläge, 7 öffentliche Konsultationen (eine Initiative kann zwei Fenster haben) |
| `feedbackStatus=OPEN&frontEndType=LEG_PROP` | 22 | 20 Vorschläge für Verordnungen, 2 für Richtlinien |
| `feedbackStatus=UPCOMING` | 495 | ohne Datum; was „upcoming" zusagt, ist nicht belegt |

### 2.3 Wie ein Rechtsakt über die Quellen hinweg heißt

| Kennung | Beispiel | Cellar | Portal | Parlament |
|---|---|---|---|---|
| CELEX des Rechtsakts | `32024L1069` | ja | nein | nicht geprüft |
| ELI | `http://data.europa.eu/eli/dir/2024/1069/oj` | ja | nein | nicht geprüft |
| Verfahrensnummer | `2022/0117(COD)` | ja (184 von 231) | nein | Schlüssel (`2022-0117`) |
| Nummer des Vorschlags | `COM(2022) 177` | ja (188 von 231) | ja, an der Veröffentlichung | nicht geprüft |
| CELEX des Vorschlags | `52022PC0177` | ja | nein | nicht geprüft |
| Nummer der Initiative | `13192` | nein | Schlüssel | nein |

**Der Weg ist: CELEX → Dossier im Cellar → COM-Nummer → Initiative im
Portal.** Zum Portal führt nur die Volltextsuche, mit vier Fallen:

- **`exactMatch: true` ist kein Beleg.** Bei 8 von 51 Abfragen der Stichprobe
  meldete die Suche einen genauen Treffer, und der erste trug die gesuchte
  Nummer an keiner Veröffentlichung. Belegt ist die Zuordnung erst, wenn eine
  Veröffentlichung der Initiative genau die COM-Nummer als `reference` führt.
- **Die Nummer muss als Phrase in Anführungszeichen stehen.** Ohne sie gab
  „COM(2022)71" 167 Initiativen, und die richtige (12548) war nicht unter den
  ersten zehn.
- **HTTP 406 auf manche Nummern,** wiederholbar, auch mit `Accept:
  application/json` (COM(2013)449, COM(2016)863, COM(2024)497, COM(1995)722,
  COM(1987)134). Was die Antwort bedeutet, ist nicht belegt; sie ist
  jedenfalls nicht „keine Initiative".
- **Ein Vorschlag, mehrere Rechtsakte, und umgekehrt.** COM(2023)148 gehört
  zu zwei Rechtsakten der Karte ((EU) 2024/1747 und (EU) 2024/1711, eine
  Initiative); eine Initiative kann mehrere Vorschläge tragen (102
  Veröffentlichungen einer Annahme in 87 Initiativen).

### 2.4 Die Leiste und ihre Deckung

Fünf Stationen, aus dem gebildet, was die Quellen führen; dass es wieder fünf
sind wie bei der innerstaatlichen Norm, ist Zufall.

| Station | Quelle | Datum | Kennung | Deckung |
|---|---|---|---|---|
| 1 Konsultation | Portal | Beginn und Ende je Veröffentlichung | Nummer der Initiative | Vorschläge ab 2017: 87 von 90 (Tabelle unten; erste Stichprobe: 29 von 36); davor keine |
| 2 Vorschlag der Kommission | Cellar | Tag des Dokuments | COM-Nummer, CELEX `5…PC…` | 198 von 208 Dossiers |
| 3 Parlament und Rat | Cellar | Standpunkt des Parlaments, Billigung des Rates, Unterzeichnung | Verfahrensnummer | Parlament 187, Rat 188, Unterzeichnung 160 von 208 Dossiers |
| 4 Amtsblatt | Cellar | Veröffentlichung, Inkrafttreten | CELEX, ELI, Fundstelle | Fundstelle bei 230 von 230 (06.11.2026); als Ereignis nur in 165 Dossiers |
| 5 Umsetzung oder Geltung | Cellar und die Karte der Entwürfe | Umsetzungsfrist (Richtlinien) oder Geltungsbeginn | — | die Entwürfe im Monitor |

- **Station 1 hat Ereignisse, keine Unterstationen:** Fahrplan oder
  Aufforderung zur Stellungnahme, öffentliche Konsultation, je mit Zeitraum
  und Zahl der Rückmeldungen. Die Rückmeldefrist zum angenommenen Vorschlag
  (in allen gefundenen Initiativen vorhanden) ist ein Ereignis der Station 2.
- **Stellungnahmen des Wirtschafts- und Sozialausschusses und des
  Ausschusses der Regionen** sind Ereignisse der Station 3.
- **Ein Rechtsakt der Kommission** (ohne Dossier, oder Dossier `OP_DATPRO`)
  hat keine Stationen 2 und 3 in dieser Form.

**Was das Portal zu den 235 Rechtsakten der Karte hergibt,** jeder einzeln
gelesen am 15.11.2026:

| Befund | Rechtsakte |
|---|---|
| keine Station: Rechtsakt der Kommission (40) oder kein Verfahren gelesen (3) | 43 |
| Vorschlag älter als das Portal (vor 2017) | 94 |
| der Cellar nennt keine COM-Nummer zum Suchen | 8 |
| Initiative gefunden, über die COM-Nummer belegt | 87 |
| nicht gefunden | 2 |
| nicht gelesen (406) | 1 |

Alle 87 tragen eine Rückmeldefrist zum Vorschlag, 63 eine davor (50
Fahrpläne, 47 öffentliche Konsultationen, 11 Aufforderungen zur
Stellungnahme). Die drei anderen, von Hand nachgesehen: COM(2017)47 führt das
Portal nach seiner Suche nicht; COM(2025)106 trifft auch als Phrase 75
Einträge, von denen keiner der ersten drei die Nummer trägt; COM(2024)497
antwortet mit 406. Dass das Portal nichts vor 2017 führt, ist durch die
Stichprobe belegt (0 von 15), nicht durch eine Angabe des Portals.

**Nationale Umsetzungsmaßnahmen.** Zu einer Richtlinie führt der Cellar, was
die Mitgliedstaaten der Kommission als Umsetzung gemeldet haben
(`cdm:measure_national_implementing_implements_resource_legal`, Staat in
`cdm:work_created_by_agent`), mit Titel, Art, Fundstelle, Tag der Meldung
und, für Österreich, meist der Adresse im RIS. Eine Meldung ist die Angabe
des Mitgliedstaats, kein Befund über die Umsetzung: Zur Richtlinie (EU)
2019/1158 meldete Österreich ein Landesgesetz von 1993 (LGBl. Nr. 122/1993).
Gemessen am 15.11.2026 für das Fenster 15.11.2024 bis 15.11.2028:

- 124 Richtlinien mit einem Umsetzungsdatum im Fenster: 96 von Parlament und
  Rat oder vom Rat, 21 delegierte, 7 zur Durchführung. Bei 72 ist das letzte
  Datum vorbei.
- Österreich meldete 1.264 Maßnahmen zu 80 davon (Median 2, höchstens 139);
  465 sind älter als die Richtlinie. 766 tragen eine Adresse, 15 davon ins
  Intranet des Bundes (nicht weitergegeben). Deutschland meldete 252 zu 78,
  ohne Adressen.
- Von den 72 haben 9 keine Meldung aus Österreich, darunter 6 delegierte oder
  zur Durchführung und 2 mit einem Entwurf im Monitor. 31 haben eine Meldung
  und keinen Entwurf im Fenster des Monitors.

## 3. Wo man sich äußern kann

| Stadium | Kanal | Wer | Frist | Veröffentlicht |
|---|---|---|---|---|
| Fahrplan / Aufforderung zur Stellungnahme | Portal, Rückmeldung mit EU-Login | jede Person | im Musterakt 4 Wochen (`feedbackPeriod` 4) | ja; Name nur mit Einwilligung |
| Öffentliche Konsultation | Portal, Fragebogen in „EU Survey" | jede Person | „zwölf Wochen" (COM(2021) 219, zitiert in `wege-zu-einer-rechtsnorm.md`); im Musterakt 14 | Beiträge ja; zusammenfassender Bericht als Dokument der Initiative |
| Angenommener Vorschlag | Portal, Rückmeldung | jede Person | im Musterakt 8 Wochen (`feedbackPeriod` 8) | ja |
| Entwurf eines delegierten oder Durchführungsrechtsakts | Portal, Rückmeldung | jede Person | in einer gelesenen Initiative 4 Wochen (24.05.–21.06.2018) | ja |
| Parlament und Rat | kein Kanal für Einzelne im Verfahren selbst; Petition an das Parlament (Art. 227 AEUV) | Personen mit Wohnsitz in der Union | — | nicht geprüft |
| Parlament und Rat, über Österreich | Subsidiaritätsrüge von Nationalrat und Bundesrat (Art. 23g B-VG) | Parlamente, Landtage über den Bundesrat | — | nicht geprüft |
| Umsetzung in Österreich | Begutachtung des Entwurfs; Stellungnahme im Parlament (§ 23b GOG-NR) | jede Person | je Entwurf | ja; im Monitor |
| vor jedem Vorschlag | Europäische Bürgerinitiative | Unionsbürger | Sammelfrist hier nicht belegt (VO (EU) 2019/788 nicht erneut gelesen) | Register |

- Die Fristen der Rückmeldearten sind **nur an Beispielen abgelesen**, nicht
  aus einer Regel der Kommission belegt.
- Das Portal nimmt keine anonymen Beiträge an: „to avoid misuse you are
  required to identify yourself"; veröffentlicht wird der Name nur nach
  Wahl.
- Ob die Kommission die Rückmeldungen zum angenommenen Vorschlag an
  Parlament und Rat weitergibt: nicht belegt.
- Eine Pflicht zur Antwort im Einzelfall kennt keines dieser Instrumente
  außer der Bürgerinitiative (`wege-zu-einer-rechtsnorm.md`, „Wo man sich
  äußern kann").
- Keine Quelle verbindet eine Rückmeldung mit einer Änderung am Vorschlag.

## Nicht gebaut

- **Vorschlag und beschlossener Rechtsakt im Vergleich.** Beide Texte liegen
  im Cellar. Ein eigenes Vorhaben: Von EUR-Lex nimmt der Monitor heute nur
  Metadaten (die Regel müsste sich ändern; nach Beschluss 2011/833/EU wären
  die Texte weiterverwendbar), es gibt keine amtliche Textgegenüberstellung
  als Prüfsignal, und die Artikel werden zwischen Vorschlag und Rechtsakt neu
  gezählt.
- **Der zusammenfassende Bericht der Kommission zu einer Konsultation** (im
  Musterakt das Dokument `FACT_SUM_REPORT_CONSULT` der Initiative): nicht
  gelesen, ließe sich verlinken.
- **Rechtsakte, die sich an einen einzelnen Mitgliedstaat richten.** Der
  Cellar führt den Adressaten; nicht erprobt.
- **Rechtsakt der Kommission → seine Initiative im Portal.** Der Schlüssel
  wäre die C-Nummer; nicht erprobt. Ebenso wenig gibt es einen Schlüssel von
  einem beschlossenen Rechtsakt zu späteren Initiativen über ihn.

## Offen

- Der rechtliche Hinweis, den die Anwendung „Ihre Meinung zählt" selbst
  verlinkt; die rechtlichen Hinweise von `data.europarl.europa.eu` und
  `europarl.europa.eu` (alle ohne Browser nicht lesbar).
- Die Bedeutung von HTTP 406 der Suche, von `UPCOMING` und der Bezugsart
  `OP_DATPRO`.
- Seit wann das Portal Vorschläge führt; die Fristen der Rückmeldearten als
  Regel; ob Rückmeldungen zum Vorschlag an Parlament und Rat gehen.
- Ob Triloge und Verhandlungen im Rat im Cellar als eigene Ereignisse stehen.

## Quellen

Abgefragt am 14.11.2026, wo oben kein anderer Tag steht.

- **Cellar,** SPARQL `https://publications.europa.eu/webapi/rdf/sparql`;
  Dossier des Musterakts
  `http://publications.europa.eu/resource/cellar/3d6781fc-c6d5-11ec-b6f4-01aa75ed71a1`.
  Rechtstexte deutsch unter
  `http://publications.europa.eu/resource/celex/<CELEX>`: `32011D0833` Art. 2
  und 6; `32017D1842` Art. 2, 4, 6; `32025D00341` Art. 1–5.
- **Kommission:** `https://commission.europa.eu/legal-notice_en`; Portal
  `https://ec.europa.eu/info/law/better-regulation/have-your-say_en` mit
  seiner Textdatei (Seiten „Rules for feedback and suggestions", „Protection
  of your personal data"); `https://ec.europa.eu/robots.txt`.
- **Bürgerinitiative:** `https://citizens-initiative.europa.eu/index_en`
  (Fußzeile), `…/how-it-works/data-protection_en`,
  `https://european-union.europa.eu/legal-notice_en`.
- **Europäisches Parlament:** `https://data.europarl.europa.eu/api/v2`
  (OpenAPI-Beschreibung), `…/api/v2/procedures/2022-0117`.
- **Nicht lesbar:** `https://www.europarl.europa.eu/legal-notice/en` (HTTP
  403 für ein Skript); `https://data.europarl.europa.eu/en/legal-notice`
  (Inhalt erst im Browser); EUR-Lex selbst (Bot-Prüfung; über den Cellar
  gelesen).
- **Messungen wiederholen:** `scripts/corpus/euVerfahren.ts`; der Cellar für
  Entwickler: `docs/api-exploration.md` §2d.
