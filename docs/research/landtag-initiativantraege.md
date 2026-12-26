# Initiativanträge in den Landtagen: kann der Monitor ihnen folgen?

**Stand 18.12.2026.** Baut auf `landtagsregister.md` (14./15.11.2026) auf,
das für jeden Landtag Register, Typen, Nutzungsbedingungen und `robots.txt`
festhält; was dort steht, wird hier nicht wiederholt, sondern verwiesen. Für
diese Notiz wurde keine Seite eines Landes oder Landtags abgefragt. Gemessen
wurde nur über das RIS, durch den Endpunkt des Monitors
(`/api/laender/gesetze`, `readLandLaws`, `routeOf` in
`server/utils/laender/landLaws.ts`).

## 1. Frage

Kann der Monitor die Initiativanträge (selbständigen Anträge von
Abgeordneten) in den neun Landtagen so verfolgen, dass sie auf den Listen der
Länder als Zeilen stehen, offen, abgelehnt oder kundgemacht, mit
„Eingebracht von: Klubs" und später der Messung, wie viel Text ein Antrag
nach seiner Einbringung gewinnt („Trägerraketen",
`scripts/corpus/antragFuellung.ts` für den Bund)?

## 2. Kurze Antwort

- **Für Gesetze, die aus einem Initiativantrag entstanden sind, ja, und ohne
  neue Quelle.** Das RIS nennt bei sechs Ländern, ob ein Landesgesetz als
  Regierungsvorlage oder als Antrag in den Landtag kam. Im Zeitraum der
  XXVII. GP des Bundes (24.10.2019 bis 23.10.2024) sind das mindestens 310
  Landesgesetze aus einem Antrag (Abschnitt 5.1). Der Monitor hat diese
  Angabe schon an jeder Zeile; die Liste bietet sie nur unter „Ohne
  Entwurf" und nur für Salzburg als Auswahl an.
- **Für offene, abgelehnte und nie beschlossene Anträge nur mit einer neuen
  Quelle je Landtag.** Acht Landtage führen ein Register mit Anträgen von
  Abgeordneten, Kärnten nur ein PDF je Sitzung (`landtagsregister.md`). Tirol
  erlaubt keinen automatisierten Zugriff (15.12.2026). Von den übrigen
  sieben verlangen die Nutzungsbedingungen von drei (Niederösterreich, Wien,
  Kärnten) eine Zustimmung, bevor Inhalte weiterverwendet werden; die von
  vier (Oberösterreich, Burgenland, Vorarlberg, Steiermark über PALLAST)
  stehen dem nach dem gelesenen Wortlaut nicht entgegen oder nennen nichts.
- **Ob ein Antrag von Abgeordneten ein freies amtliches Werk ist, ist nicht
  belegt.** Die Notiz zu den amtlichen Werken trägt Vorlagen,
  Ausschussberichte und Protokolle, nicht ausdrücklich Anträge
  (Abschnitt 3). Das ist die erste Entscheidung.
- **Empfehlung:** zuerst die Gesetze aus dem RIS (Option 1A), dann ein
  Pilot mit zwei Landtagen, deren Register den Weg eines Antrags bis zum
  Beschluss zeigt und deren Bedingungen nicht entgegenstehen: Burgenland und
  Steiermark (Option 2B). Die drei Landtage mit Zustimmungsvorbehalt werden
  gefragt, bevor ein Leser gebaut wird.

## 3. Lizenz

| Quelle | Was gezeigt würde | Grundlage | Satz, Adresse |
|---|---|---|---|
| RIS, Landesgesetzblätter | ob ein Gesetz aus Vorlage oder Antrag kam, die Nummer des Antrags, der Link | CC BY 4.0, wie heute | `/quellen`, Abschnitt RIS |
| Register der Landtage | Titel, Nummer, Datum, Stand, Klubs eines Antrags, Link | keine Lizenz ausgewiesen; Wortlaute der Bedingungen je Land in `landtagsregister.md` | siehe dort, je Land „Weiterverwendung" |
| Text eines Antrags (für eine spätere Messung) | Zahl der Einheiten, die er nach der Einbringung gewinnt | § 7 Abs. 1 UrhG, falls ein amtliches Werk: **nicht belegt** | `amtliche-werke-landesdokumente.md` |

Was die Bedingungen sagen, kurz (Wortlaut in `landtagsregister.md`):

- **Oberösterreich:** „stehen kostenlos zur Weiterverwendung bereit, sofern
  nicht bei der konkreten Information anderes festgelegt ist", mit
  Quellennachweis. Ob das Landtagsinformationssystem eine „Internetseite des
  Landes" ist, sagt die Seite nicht.
- **Burgenland, Vorarlberg, Steiermark (PALLAST):** das Register nennt keine
  eigenen Bedingungen. Für die Steiermark verbietet das Impressum des Landes
  „die Speicherung in Datenbanken" ohne Zustimmung; PALLASTs
  REST-Schnittstelle hat der Betreiber dem Monitor als Weg genannt (auf
  Anfrage, 01.12.2026), für Begutachtungen.
- **Salzburg:** „urheberrechtlich geschützt. Jede unberechtigte
  Vervielfältigung und/oder Verbreitung …".
- **Niederösterreich, Kärnten:** Weiterverwendung „außerhalb der
  Internetseiten des Landes … bedarf ausnahmslos der schriftlichen
  Genehmigung des Medieninhabers". Kärntens Host sperrt Programme in seiner
  `robots.txt` (`landtagsregister.md`, „Abstimmungen").
- **Wien:** „Eine öffentliche Verwendung des Angebots darf nur mit
  Zustimmung … erfolgen", die Seiten der Infodat tragen `noindex, nofollow`.
- **Tirol:** kein automatisierter Zugriff (Antwort des Landtags,
  15.12.2026).

Die Frage nach dem amtlichen Werk: Walters Fußnote nennt
„Gesetzesmaterialien (Regierungsvorlagen, Ausschussberichte,
Stenografische Protokolle …)". Ein Antrag von Abgeordneten ist kein Werk
einer Behörde im engeren Sinn; im Bund behandelt der Monitor Parliaments
Dokumente, Anträge eingeschlossen, als freie Werke (`CLAUDE.md`, „Legal").
Ob das für einen Antrag im Landtag ebenso trägt, ist ein Schluss, keine
Fundstelle. Titel, Nummern, Daten und Klubs sind keine Werke; für sie stellt
sich nur die Frage des Datenbankrechts (§ 76c ff. UrhG). Seit 26.12.2026
ist davon offen, ob ein Landtag „das Land" im Sinn der Landesgesetze zur
Weiterverwendung ist (`legal.md`, „Open questions").

## 4. Quellen

| Land | Register (Adresse in `landtagsregister.md`) | Antrag als eigener Typ | Weg im Register | Auf Gesetzesanträge einschränkbar | RIS nennt den Weg eines Gesetzes |
|---|---|---|---|---|---|
| Burgenland | Domino, `ltmobil.bgld-landtag.at` | „Klubvorlagen" | ja: Einbringung, Ausschuss, Beschluss mit Abstimmung und beschlossenem Text als PDF | nicht geprüft (Betreff) | ja |
| Kärnten | kein Register; PDF je Sitzung | im PDF, ohne Nummer | nur die Zuweisung | nein | nein |
| Niederösterreich | `noe-landtag.gv.at/gegenstaende`, Sitemap | „IA" | ja: „Historie" je Gegenstand | ja: die Trefferliste nennt, ob Gesetzesentwurf | nein |
| Oberösterreich | Landtagsinformationssystem, mit Sitzung | „IA" | Seite eines Antrags nicht erreicht | nicht geprüft; Filter „Art des Beschlusses" | bis 2024 |
| Salzburg | LPI, GET | „Antrag" (mit Resolutionen) | nein; über den Ausschussbericht, der die Beilagennummer nennt | nicht geprüft (Titel) | ja |
| Steiermark | PALLAST, REST (vom Monitor genutzt) | „Selbstständiger Antrag (§ 21 GeoLT)" | nicht geprüft; der Beschluss steht unter derselben EZ (`stmkLandtag.ts`) | Kästchen „nur Gesetze" (in der Websuche) | ja (Materialien „IA EZ …") |
| Tirol | Landtagsevidenz | nicht gelesen | — | — | nein |
| Vorarlberg | LIS, Domino | „Selbstständiger Antrag" | ja: eingelangt, zugewiesen, behandelt, Status, LGBl-Nr. | nicht geprüft (Titel „Gesetz über …") | ja |
| Wien | Infodat | „Initiativantrag", „Antrag" | ja: „Erledigung" | nicht geprüft | nur Anträge |

## 5. Befunde

### 5.1 Wie viele Landesgesetze aus einem Antrag kamen

Gezählt durch `/api/laender/gesetze?gp=…` am 18.12.2026: die Gesetze, die
der Monitor keinem Entwurf zuordnet (`items`), nach dem Weg, den das RIS
nennt (`routeOf`). Die einem Entwurf zugeordneten Gesetze sind nicht nach
Weg gezählt; die Zahlen sind daher Untergrenzen.

| Land | Gesetze XXVII (2019–2024) | davon ohne zugeordneten Entwurf | aus Antrag | aus Vorlage | ohne Weg im RIS |
|---|---|---|---|---|---|
| Burgenland | 180 | 62 | 42 | 20 | 0 |
| Kärnten | 153 | 96 | 0 | 3 | 93 |
| Niederösterreich | 182 | 182 | 0 | 0 | 182 |
| Oberösterreich | 134 | 82 | 29 | 43 | 10 |
| Salzburg | 194 | 85 | 69 | 16 | 0 |
| Steiermark | 179 | 95 | 45 | 43 | 7 |
| Tirol | 222 | 222 | 0 | 0 | 222 |
| Vorarlberg | 115 | 115 | 48 | 65 | 2 |
| Wien | 136 | 136 | 77 | 0 | 59 |

Seit 24.10.2024 (XXVIII): Burgenland 15, Salzburg 19, Steiermark 17,
Vorarlberg 7, Wien 30 aus einem Antrag; Oberösterreich nennt keinen Weg mehr
(alle 10 ohne). Wien nennt nur Anträge; ein Wiener Gesetz ohne die Angabe
ist kein Beleg für eine Vorlage (`routeOf`).

In Salzburg, dem einzigen Land, für das der Monitor „ohne Begutachtung"
belegt, sind 7 der 19 Antragsgesetze seit 2024 belegt ohne Begutachtung
(`none`), 12 bleiben „nicht feststellbar".

### 5.2 Was ein Register über den Weg sagt

Aus `landtagsregister.md`: Burgenland (Zeitleiste bis zum Beschluss, mit
beschlossenem Text), Niederösterreich („Historie"), Vorarlberg (Status und
LGBl-Nummer) und Wien („Erledigung") zeigen den Ausgang eines Antrags auf
seiner Seite. Salzburg verbindet ihn nur über den Ausschussbericht; für
Oberösterreich und die Steiermark ist es nicht gelesen.

### 5.3 Was die Trägerraketen-Messung bräuchte

Den Text des Antrags und den beschlossenen Text, beide lesbar. Burgenland
veröffentlicht beide als PDF am Gegenstand. Die Steiermark veröffentlicht
den Antragstext (Beilage) und den Beschluss mit „Gesetzestext" als Word,
den der Monitor seit 17.12.2026 für Vorlagen liest (`text/docxText.ts`).
Vorarlberg: das PDF des Antrags, der beschlossene Text nur als LGBl.
Nicht gemessen.

## 6. Optionen

### Offener Punkt 1: die Gesetze aus einem Antrag

- **1A. „Eingebracht von" auf den Listen der Länder für alle Gesetze mit
  einem Weg im RIS, auch unter „Entwurf: mit und ohne"**, mit
  „Landesregierung" und „Klubs". Ein Land ohne Weg im RIS (Kärnten,
  Niederösterreich, Tirol, Oberösterreich seit 2024) steht in einem Satz
  „Nicht im Monitor". Kosten: gering, keine neue Quelle, keine
  Lizenzfrage. **Empfohlen.**
- **1B.** Wie 1A, zusätzlich der Link zum Antrag im Register, wo das RIS
  ihn gibt (`route.url`). Kosten: wenig mehr; der Link besteht schon auf der
  Seite des Gesetzes.
- **1C.** Nichts ändern; die Auswahl bleibt bei Salzburg unter „Ohne
  Entwurf". Kosten: keine; der Leser findet die übrigen 241 Antragsgesetze
  der XXVII. GP nicht.

### Offener Punkt 2: offene und nicht beschlossene Anträge

- **2A. Alle sieben lesbaren Register.** Sieben Leser, je mit Gate, Fixture,
  Zeile in `watch.md` und Abschnitt auf `/quellen`; drei erst nach einer
  Zustimmung. Kosten: hoch, sieben Leser mit Weg und Ausgang, dazu die
  laufende Pflege von sieben Formaten, die sich ohne Ankündigung ändern.
- **2B. Pilot mit Burgenland und Steiermark.** Beide zeigen oder führen den
  Weg bis zum Beschluss, beide nennen keine Bedingung, die entgegensteht,
  und die Steiermark ist über eine Schnittstelle erreichbar, die der Monitor
  schon mit dem Einverständnis des Betreibers nutzt (für Anträge ist das zu
  fragen). Kosten: zwei Leser, zwei Formate zu pflegen. **Empfohlen**, nach
  der Entscheidung zu Punkt 3.
- **2C. Keine Register; nur der Satz „Nicht im Monitor: offene Anträge in
  den Landtagen"** auf den Listen der Länder. Kosten: sehr gering.
  Erfüllt die Regel „Say what cannot be shown", bis 2A oder 2B gebaut ist.

### Offener Punkt 3: Grundlage für das Lesen von Anträgen

- **3A.** Anträge der Landtage wie die Dokumente des Parlaments als freie
  Werke behandeln; zeigen nur Titel, Nummer, Datum, Stand und Klubs, den
  Text nur lesen, um zu messen. Trägt der Schluss auf das amtliche Werk
  nicht, deckt die Messung allein die Ausnahme für Text und Data Mining
  (§ 42h UrhG). Kosten: keine; Restrisiko beim Datenbankrecht, wie heute
  bei den Entwürfen.
- **3B.** Vor dem Bau jeden Landtag des Piloten fragen, wie Tirol gefragt
  wurde. Kosten: zwei Mails, Wochen Wartezeit. **Empfohlen für die
  Steiermark** (die Zustimmung des Betreibers betraf Begutachtungen) und
  für jeden Landtag mit Zustimmungsvorbehalt.
- **3C.** Eine rechtliche Auskunft einholen, bevor überhaupt gelesen wird.
  Kosten: Geld oder eine Bitte an Dritte; trägt auch die offene Frage des
  Datenbankrechts.

### Offener Punkt 4: Trägerraketen in den Ländern

- **4A.** Nach dem Pilot dieselbe Messung wie im Bund, je Land mit Text des
  Antrags und beschlossenem Text. Kosten: wie `antragFuellung.ts`, je Land
  ein Leser des beschlossenen Texts, wo der Monitor ihn noch nicht liest.
- **4B.** Nur Burgenland (beide Texte am Gegenstand). Kosten: gering.
- **4C.** Nicht messen. Empfehlung: **4B** als Probe, nach 2B.

## 7. Offene Fragen

- Ist ein Antrag von Abgeordneten im Landtag ein amtliches Werk nach § 7
  UrhG? (Abschnitt 3)
- Deckt das Einverständnis des Betreibers von PALLAST auch das Lesen von
  Anträgen?
- Meint das RIS-Feld „Antrag" bei allen Ländern einen Initiativantrag von
  Abgeordneten, oder auch Anträge von Ausschüssen? Nicht belegt.
- Welche Register lassen sich auf Anträge mit einem Gesetzesentwurf
  einschränken? Belegt nur für Niederösterreich (Trefferliste) und die
  Steiermark (Kästchen „nur Gesetze" der Websuche, nicht der Schnittstelle).

## 8. Nicht geprüft

- Keine Seite eines Landtags wurde für diese Notiz abgefragt; alles über
  Register stammt aus `landtagsregister.md` (Stand 14./15.11.2026).
- Die Seite eines einzelnen Antrags in Oberösterreich und in der
  Steiermark (Weg nach der Einbringung).
- PALLASTs Schnittstelle mit `type` für selbständige Anträge; ihre Antwort
  ist nicht gelesen.
- Ob die gezählten Antragsgesetze den Entwurf eines anderen Weges tragen
  (wie im Bund ein Ministerialentwurf, der als Antrag kam): die einem
  Entwurf zugeordneten Gesetze sind nicht nach Weg gezählt.
- Wie viele offene Anträge je Landtag einen Gesetzesentwurf tragen.
