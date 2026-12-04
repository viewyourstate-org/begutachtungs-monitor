# Petitionen an die Landtage und an das Europäische Parlament

**15.11.2026.** Frage: Was bräuchte der Monitor, um die Einträge unter
„Weitere Wege, sich zu äußern" auf `/wege` zu verfolgen, die er heute nur
nennt? Die Konsultationen der Kommission und die Europäische
Bürgerinitiative sind in `umsetzungsplan-eu-zyklus.md` (Schritte 2, 3 und 5)
schon geplant und hier nicht wiederholt. Volksabstimmung und Volksbefragung
sind so selten, dass es nichts zu verfolgen gibt (eine Liste, die
Jahrzehnte leer bliebe). Übrig bleiben die **Petition an das Europäische
Parlament** und die **Petitionen an die Landtage**; um sie geht es hier.

Nachbardokumente: `landtagsregister.md` (die erste Durchsicht der
Landtagsregister, auf der diese aufbaut), `wege-zu-einer-rechtsnorm.md`
(die Pflichten je Land, Tabelle „Petitionen und landesspezifische
Instrumente"), `eu-zyklus.md`, `docs/decisions.md` („A `robots.txt` that
excludes everything is a question to the publisher").

## Maßstab und Methode

Die drei Bedingungen aus `docs/decisions.md`: eine amtliche,
maschinenlesbare Quelle mit geprüfter Weiterverwendung; genug Fälle; keine
Pflege, die jemand von Hand tragen muss. Dazu die Regeln, die bei
Anliegen an den Nationalrat schon gelten: Privatpersonen werden gezählt,
nie genannt; Texte, die Bürgerinnen und Bürger geschrieben haben, werden
verlinkt, nie abgerufen.

Gelesen mit einfachen Anfragen (curl mit seiner eigenen Kennung, keine
vorgetäuschte Browserkennung), je Host wenige Anfragen mit Pause. Wo ein
Host Programme abweist, wurde das nicht umgangen. Die Seite des
Petitionsportals des Europäischen Parlaments wurde über das Abrufwerkzeug
der Sitzung gelesen, das wie ein Seitenaufruf wirkt. Namen von
Einbringerinnen und Einbringern, die in Titeln stehen, sind hier nicht
wiedergegeben.

## Auf einen Blick

| | Quelle | Fälle | Weiterverwendung | Empfehlung |
|---|---|---|---|---|
| EP, Petition | Portal ohne Schnittstelle; weist Programme ab (HTTP 403, auch für `robots.txt`) | 1.217–1.573 im Jahr, EU-weit | Wiederverwendung mit Quellenangabe erlaubt, Umgehung technischer Maßnahmen untersagt | verlinken, nicht verfolgen |
| Oberösterreich | Landtagsinformationssystem, Typen „PET" und „PETAT" (Beantwortung) | 281 in der XXIX. GP, 270 Beantwortungen | „kostenlos zur Weiterverwendung", mit Quellennachweis | bauen, als erstes Land |
| Vorarlberg | LIS (Domino), Typ „Petition" | 86 seit 1979, 4–6 im Jahr | keine Aussage zu Texten | bauen, nach Klärung der Weiterverwendung |
| Burgenland | Domino-Ansicht „Petitionen — nach Zahl" | 52 in der XXII. GP, 3 in der XXIII. | keine Aussage | bauen, nach Klärung; Einzelseite offen |
| Tirol | Petitionsübersicht auf `lte.tirol.gv.at`, mit elektronischer Zustimmung | nicht gelesen | `robots.txt` sperrt alles | erst den Landtag fragen |
| Steiermark | Petitionsplattform hinter einer Sicherheitsprüfung (CAPTCHA) | nicht gelesen | — | nicht lesbar; den Landtag fragen |
| Wien | Petitionsplattform, gut lesbar | laufend, mit Unterstützungszahl | — | nicht verfolgen: Gemeindeverwaltung, keine Gesetzgebung |
| Salzburg | Petitionsportal des Landes, „Liste aller Petitionen" (HTML ohne Schnittstelle); im Register des Landtags kein Typ „Petition" | 25 seit November 2017, 1–5 im Jahr | „urheberrechtlich geschützt" (rechtliche Hinweise des Landes); `robots.txt` des Portals am 04.12.2026 nicht erreichbar (HTTP 503) | nicht bauen, bevor Weiterverwendung und Zugang geklärt sind (Abschnitt 3) |
| Niederösterreich, Kärnten | kein Typ „Petition" im Register (NÖ: „Eingabe an den Landtag"; Kärnten nur in Sitzungs-PDFs) | — | — | Lücke benennen |

## 1. Petition an das Europäische Parlament

**Rechtsgrundlage.** Art. 227 AEUV; Art. 232 und 233 der Geschäftsordnung
des Parlaments. Der Petitionsausschuss (PETI) prüft die Zulässigkeit, kann
die Petition behandeln, die Einbringerin oder den Einbringer einladen,
einen Bericht oder eine Entschließung vorschlagen und die Kommission, den
Rat oder eine Behörde eines Mitgliedstaats um Stellungnahme bitten (Art.
233 Abs. 6). Eine Pflicht zu einem bestimmten Ergebnis gibt es nicht
(EPRS-Briefing PE 767.225, 2025).

**Fälle.** In der neunten Wahlperiode 6.991 Petitionen: 1.357 (2019), 1.573
(2020), 1.392 (2021), 1.217 (2022), 1.452 (2023). Abgeschlossen werden „im
Schnitt zwischen 500 und 650 im Jahr". Wie viele Österreich betreffen,
steht im Briefing nur in einer Grafik (Abbildung 2), nicht als Zahl;
nicht gelesen.

**Quelle.** Das Petitionsportal
(`https://www.europarl.europa.eu/petitions/en/show-petitions`) bietet eine
Suche nach Stichwort, Jahr (2013 bis heute), Thema, Status („Available to
supporters", „Not available to supporters", „Closed", „Not admissible") und
betroffenem Land (darunter „Austria"). Einen Download, eine CSV- oder
JSON-Ausgabe oder eine Schnittstelle bietet es nicht; die Suchergebnisse
baut die Seite erst im Browser auf (im statischen HTML „Search results 0").
Die dokumentierte Open-Data-API des Parlaments
(`https://data.europarl.europa.eu/api/v2`) führt Abgeordnete, Sitzungen,
Verfahren, Dokumente und Anfragen, **keine Petitionen**. Auf data.gv.at
und in den Datensätzen des Parlaments ist kein Petitionsdatensatz zu
finden.

**Zugang für Programme.** `www.europarl.europa.eu` antwortet einem Skript
auf jede Adresse mit HTTP 403, auch auf `/robots.txt` (wie schon der
rechtliche Hinweis in `eu-zyklus.md`, 1.4).

**Weiterverwendung.** Rechtlicher Hinweis des Parlaments: „As a general
rule, the reuse (reproduction or use) of textual data and multimedia items
… is authorised, for personal use or for further non-commercial or
commercial dissemination, provided that the entire item is reproduced and
the source is acknowledged." Und: „The user undertakes not to seek to
circumvent the technical measures put in place to protect documents and
multimedia items". Ein Leser, der die Sperre für Programme umginge, stünde
gegen diesen Satz.

**Unterstützen.** Nur mit einem Konto des Portals; „For privacy reasons,
only the number of supporters is visible to the public and petitioner."
Nicht möglich für unzulässige oder abgeschlossene Petitionen. Petitionen
erscheinen erst, nachdem der Ausschuss sie angenommen hat; „Certain
petitions are not published."

**Personendaten.** Datenschutzhinweis des Portals: „registered petitions
are public documents. This means that your identity, the number given to
the petition and the personal data contained therein … may be made
available on the internet website of the European Parliament." Auf
Wunsch wird der Name zurückgehalten und die Petition anonymisiert.

**Einschätzung.** Keine maschinenlesbare Quelle, und die vorhandene weist
Programme ab. Der Weg bleibt ein Link. Ob die Suche mit „Austria" eine
teilbare Adresse ergibt, auf die `/wege` zeigen könnte, ist nicht geprüft
(die Seite baut sich im Browser auf).

## 2. Die Länder

### Oberösterreich

**Recht.** Art. 64 Oö. L-VG: Petitionen sind „in Behandlung zu nehmen und
zu beantworten". Eingebracht formlos über die Landtagsdirektion oder
online (`lisng_petition.htm`, ein Formular mit Sicherheitsprüfung, ohne
Liste). Eine elektronische Unterstützung gibt es nicht.

**Quelle.** Das Landtagsinformationssystem, das der Monitor für die
Begutachtungsentwürfe schon liest
(`www2.land-oberoesterreich.gv.at/internetltgbeilagen/`). Die Suche
verlangt eine Sitzung und das **vollständige** Formular: mit nur dem Typ
antwortet sie „Ein unerwarteter Fehler ist aufgetreten"; mit allen Feldern
und ihren Vorgaben antwortet sie. Seitengrößen bis 500.

**Fälle,** je Periode, Typ „PET" und „PETAT" (Beantwortungen):

| GP | Petitionen | Beantwortungen | Petition mit Beantwortung gleichen Betreffs |
|---|---|---|---|
| XXIX (seit 23.10.2021) | 281 | 270 (eine davon unter „PET" abgelegt) | 170 |
| XXVIII (2015–2021) | 382 | 378 | 170 |

Nach Jahr (XXIX): 2021 6, 2022 111, 2023 38, 2024 92, 2025 16, 2026 18.

**Wer einbringt** (aus dem Titel, XXIX): 189 Gemeinden und Städte, 46
Vereine, Organisationen und andere, 46 Privatpersonen („Petition von
Herrn/Frau …"; eine Untergrenze, weil nur diese Formulierung gezählt ist).
In XXVIII: 226, 81, 75. Petitionen in Oberösterreich sind überwiegend ein
Werkzeug der Gemeinden.

**Was eine Zeile trägt:** Dokumentnummer mit Jahr (`21276/2026`), Typ,
Gegenstand. **Der Gegenstand nennt bei Privatpersonen deren Namen**, bei
Gemeinden und Vereinen deren Namen. Beantwortungen heißen „Beantwortung
der Petition … betreffend …".

**Was nicht gelesen ist.** Die Einzelseite: die Adresse, die für Entwürfe
funktioniert (`InternetLtgBeilagenAnzeige2020.jsp?jahr=…&nummer=…`),
antwortet für eine Petition und eine Beantwortung mit „FEHLER"; die
Trefferzeile setzt `nummer` und `jahr` ins Suchformular (dieselbe Wand wie
bei Anträgen, `landtagsregister.md`). Ob die Einzelseite Petition und
Beantwortung verknüpft, ein Eingangsdatum oder einen Ausschuss nennt,
ist offen.

**Die Verknüpfung über den Betreff reicht nicht:** gleicher Wortlaut nach
„betreffend" verbindet 170 von 281 Petitionen der XXIX. GP mit einer
Beantwortung, obwohl es 270 Beantwortungen gibt. Die übrigen weichen im
Wortlaut ab oder tragen einen Gesamttitel.

**Weiterverwendung.** Nutzungsbedingungen des Landes (in
`landtagsregister.md` zitiert): „Sämtliche Informationen, Daten und
Dokumente auf den Internetseiten des Landes Oberösterreich stehen
kostenlos zur Weiterverwendung bereit, sofern nicht bei der konkreten
Information anderes festgelegt ist … entsprechende Quellennachweise (z.B.
„Quelle: Land Oberösterreich") anzuführen." Ob das Informationssystem als
„Internetseite des Landes" gilt, sagt die Seite nicht. Die Petition selbst
ist der Text der Einbringenden und kein amtliches Werk; sie wäre wie eine
Stellungnahme zu verlinken. Die Beantwortung ist ein Schreiben eines
Landesorgans.

### Vorarlberg

**Recht.** Art. 10 L-V: Petitionen müssen „innerhalb von drei Monaten
beantwortet werden".

**Quelle.** LIS (Domino), Suche
`vlr_gov.nsf/alldocs?SearchView&Query=FIELD fd_TypeOfDocumentTX Contains
"Petition"`, sortierbar nach Datum. **86 Dokumente seit 1979**; je Jahr
seit 2012: 3, 3, 6, 6, 1, 7, 6, 5, 3, 11, 3, 6, 4, 4, 4 (2026). Jede
Zeile trägt eine Domino-ID, Titel, Typ, Jahr.

**Einzelseite** (`vlr_gov.nsf/0/<id>?OpenDocument`): Titel, Landtagsperiode,
Typ, „Eingelangt in der Landtagsdirektion" mit Datum. Anders als bei
Anträgen keine Zuweisung, keine Behandlung, kein Status. Ob die Antwort
als eigenes Dokument im LIS steht, ist nicht geprüft. Die gelesenen Titel
nennen keine Person.

**Weiterverwendung.** Das Impressum des Landes spricht nur über Bilder;
zu Texten nichts. Keine `robots.txt`.

### Burgenland

**Recht.** § 34 GO Landtag: Petitionsausschuss; Petitionen sind
„schriftlich zu beantworten oder hierüber dem Landtag zu berichten".

**Quelle.** Domino-Ansichten `PetZahl_GPXXII.xsp` (52 Petitionen, zwei
Seiten) und `PetZahl_GPXXIII.xsp` (3, seit 2025). Spalten Zahl und Betreff
(„Petition betreffend „…""); die Einzelseite öffnet sich über eine
XPages-Rückmeldung, nicht über eine Adresse (keine Links im HTML). Ob sie
die Zeitleiste der Vorlagen trägt (Einbringung, Zuweisung, Behandlung,
Beschluss), ist nicht geprüft.

**Weiterverwendung.** Das Impressum des Landtags sagt nichts dazu.
`ltmobil.bgld-landtag.at/robots.txt`: 404.

### Tirol

**Recht.** Art. 12 TLO: „Das Petitionsrecht steht jedermann zu"; eine
Antwortpflicht ist nicht geregelt. Der Landtag (`tirol.gv.at/landtag/petitionen/`):
Petitionen gehen an den Petitionsausschuss; Erledigungen „beispielsweise
Weiterleitung an die Landesvolksanwältin oder an ein Regierungsmitglied,
aber auch die direkte Weiterleitung an den Tiroler Landtag in Form eines
Antrages". Seit 1. September 2013 eine **elektronische Zustimmung** zu
Petitionen und Bürgerinitiativen, „bis zum Abschluss der
Ausschussberatungen", mit Name, Postleitzahl, Ort und E-Mail. Sie „hat für
die Beratungen im Ausschuss und Landtag informativen Charakter". Das ist
das Muster des Nationalrats.

**Quelle.** „Petitionsübersicht",
`https://lte.tirol.gv.at/public/ggs/petition/petitionList.xhtml`. Der Host
sperrt in `robots.txt` alles (`landtagsregister.md`). Nach der Regel in
`docs/decisions.md` wird eine neue Quelle dort erst gefragt, dann gebaut;
**nicht gelesen.**

### Steiermark

**Recht.** Art. 76 L-VG 2010: „umgehend in Behandlung zu nehmen und zu
beantworten". Einbringen schriftlich, mit Signatur per E-Mail oder „online
mit digitaler Signatur im Wege der Petitionsplattform".

**Quelle.** Die Petitionsplattform
(`egov.stmk.gv.at/at.gv.stmk.petition-p/pub/public/index.xhtml`) antwortet
mit einer Sicherheitsprüfung: „Zum Schutz dieser Anwendung vor
automatisierten Zugriffen ist eine Sicherheitsprüfung erforderlich." Für
den Monitor **nicht lesbar**, und nicht zu umgehen. Im Landtagsregister
(PALLAST) gibt es keinen Typ „Petition", nur den „Bericht des
Petitionsausschusses (§ 32 Abs. 4 GeoLT)" (`landtagsregister.md`).

### Wien

**Recht.** Gesetz über Petitionen in Wien (RIS 20000324), § 1 Abs. 1:
Petitionen, die von mindestens 500 Personen ab 16 mit Hauptwohnsitz in Wien
unterstützt sind „und 2. eine Angelegenheit der Verwaltung der Gemeinde
einschließlich der Bezirke betreffen", behandelt der Petitionsausschuss
**des Gemeinderates**. Unterstützen ein Jahr ab Veröffentlichung (§ 1 Abs.
5), elektronisch mit ID Austria (§ 1 Abs. 2). Der Ausschuss holt
Stellungnahmen ein und veröffentlicht sie (§ 3 Abs. 4, 5); die Petition ist
schriftlich zu beantworten, Beantwortung und Protokolle werden
veröffentlicht (§ 5 Abs. 1). § 1 Abs. 4: „Der Vor- und Familienname der
einbringenden Person ist jedenfalls zu veröffentlichen."

**Quelle.** `www.wien.gv.at/petition/online/`: eine Liste mit
Einbringungsdatum, Titel, Zahl der Unterstützungen und Status
(„Freigegeben", „Ausgezählt"), je Petition eine Detailseite mit Status
(„500 Unterstützungen erreicht"), „Eingebracht von", dem Text und
„Stellungnahme(n)/Beantwortung(en)". `robots.txt` sperrt `/petition/`
nicht. Die bestlesbare Quelle aller Länder.

**Einschätzung.** Nicht verfolgen. Die Wiener Petition betrifft nach dem
Gesetz die Verwaltung der Gemeinde (eine Straße, ein Park, ein
Bauvorhaben), keine Gesetzgebung; der Monitor folgt dem Weg einer Norm.
Einen Petitionsweg zum Landtag als Gesetzgeber regelt das Wiener
Landesrecht nicht (Abschnitt 3, geprüft am 04.12.2026).

### Salzburg, Niederösterreich, Kärnten

Salzburg (Art. 55 L-VG: ein Beschluss des Landtags nur, „wenn sie von einem
Mitglied des Landtages oder der Landesregierung unterstützt wird"): kein
Typ „Petition" im Register. Niederösterreich: kein Typ „Petition", ein
Typ „Eingabe an den Landtag (EL)"; ob Petitionen darunter stehen, nicht
geprüft. Kärnten: kein Register, Petitionen nur in den PDFs je Sitzung
(`landtagsregister.md`).

Nachtrag 04.12.2026: In Salzburg sind Eingaben an den Landtag seit
4. April 2015 auf der Internetseite des Landes zu veröffentlichen (§ 83a
Landtags-Geschäftsordnungsgesetz). Das Land führt sie in einem eigenen
Petitionsportal, nicht im Register des Landtags; „kein Typ im Register"
hieß daher nie „nicht veröffentlicht". Was die Liste des Portals trägt,
steht in Abschnitt 3.

## 3. Was eine Petition betreffen darf, und an wen sie geht

**04.12.2026.** Zwei Fragen, die die Durchsicht vom 15.11.2026 offen ließ:
Gibt es in Wien eine Petition an den Landtag? Und betreffen Petitionen auch
in den anderen Ländern die Verwaltung, oder nur in Wien?

**Methode.** Das konsolidierte Landesrecht im RIS, über die offene
Schnittstelle (`Landesrecht`, `Applikation=LrKons`), Fassung vom 04.12.2026:
je Land eine Suche nach allen Wörtern, die mit „Petition" beginnen, wo sie
nichts fand zusätzlich nach „Eingabe" und „Bittschrift"; die gefundenen
Paragraphen gelesen. Rund 60 Abfragen, eine je Sekunde. Keine Seite eines
Landes wurde abgefragt.

### Wien: kein geregelter Weg zum Landtag

- Die Suche nach „Petition…" im gesamten Wiener Landesrecht findet nur die
  Paragraphen des Gesetzes über Petitionen in Wien (acht Treffer).
- Dieses Gesetz gilt Petitionen, die „eine Angelegenheit der Verwaltung der
  Gemeinde einschließlich der Bezirke betreffen" (§ 1 Abs. 1 Z 2). Sie
  behandelt der „für Petitionen zuständige Gemeinderatsausschuss"; berichtet
  wird jährlich dem Gemeinderat (§ 5 Abs. 2).
- Die Wiener Stadtverfassung enthält weder „Petition…" noch „Eingabe…" noch
  „Bittschrift…".
- Die Geschäftsordnung des Landtages für Wien enthält weder „Petition…" noch
  „Eingabe…". § 17 Abs. 1: „In den Sitzungen des Landtages dürfen
  Verwaltungsangelegenheiten der Gemeinde nicht verhandelt werden."

Es bleibt das allgemeine Petitionsrecht (Art. 11 Staatsgrundgesetz, auf das
sich Art. 64 Oö. L-VG ausdrücklich bezieht): Jede Person kann dem Landtag
schreiben. Dass er eine solche Eingabe verzeichnet, behandelt, beantwortet
oder veröffentlicht, regelt das Wiener Landesrecht nicht. Die offene Frage 6
ist damit für das Recht beantwortet; die Praxis des Landtags ist nicht
geprüft.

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
Petitionen". Die Fassung seit 01.07.2025 nennt den Präsidenten als
Verpflichteten und den Datenschutz: Daten im Sinn von Art 9 DSGVO
„(ausgenommen solche betreffend politische Meinungen und weltanschauliche
Überzeugungen) werden nicht veröffentlicht".

**Die Quelle.** Das Land führt ein Petitionsportal,
`https://service.salzburg.gv.at/petition/public/suche`, mit der Seite
„Liste aller Petitionen". Am 04.12.2026 einmal abgerufen, über den
Abrufweg des Monitors, und als Kopie gelesen:

- eine HTML-Tabelle ohne Schnittstelle, mit vier Spalten: Datum, Petition
  (der Titel), elektronische Unterstützungen, Status;
- 25 Petitionen, die älteste vom 07.11.2017, die jüngste vom 12.11.2026.
  Je Jahr: 2017 drei, 2018 keine, 2019 zwei, 2020 eine, 2021 drei, 2022
  eine, 2023 eine, 2024 vier, 2025 fünf, 2026 fünf;
- Status: 24-mal „Erledigt", einmal „Offen". Wie eine Behandlung endete,
  nennt die Liste nicht;
- elektronische Unterstützungen: 5.612 in Summe, höchstens 1.987 für eine
  Petition;
- jede Zeile verlinkt eine Seite der Petition (`detail?petitionID=…`).
  **Nicht geöffnet:** Sie kann nennen, wer eine Petition eingebracht oder
  unterstützt hat, also Privatpersonen.

Die Liste beginnt 2017, die Pflicht 2015: ob es davor keine Eingaben gab
oder ob das Portal sie nicht führt, ist **nicht belegt**. Ebenso wenig, ob
die Liste jede Eingabe an den Landtag enthält.

**Zugang für Programme.** Die `robots.txt` des Portals antwortete am
04.12.2026 mit HTTP 503 und wurde kein zweites Mal abgefragt; ob das Land
Programme ausschließt, ist daher **nicht belegt**.

**Weiterverwendung.** Das Portal nennt keine eigenen Bedingungen (gelesen
ist nur die Liste). Für die Website des Landes gilt nach dessen
rechtlichen Hinweisen: „Die auf der Website des Landes Salzburg
veröffentlichten Beiträge sind urheberrechtlich geschützt"
(`landtagsregister.md`, Abschnitt Salzburg). Eine Erlaubnis zur
Weiterverwendung gibt es damit nicht.

**Optionen.**

1. *Verlinken und benennen* (so steht es seit 04.12.2026 in der Tabelle
   „Anliegen" auf `/datenlage`): keine Kosten, kein Abruf. Der Monitor
   sagt, dass das Land die Liste führt und er sie nicht liest.
2. *Das Land fragen, dann bauen:* eine Anfrage zu Weiterverwendung und
   automatischem Abruf; danach ein Leser für eine Tabelle mit 25 Zeilen und
   wenigen neuen im Jahr. Die Seite einer Petition bliebe ungelesen, bis
   geklärt ist, was sie über Personen zeigt.
3. *Jetzt bauen:* scheidet aus. Ohne geklärte Weiterverwendung geht keine
   Quelle in den Monitor.

**Empfehlung:** 1 jetzt, 2 erst nach Oberösterreich, das mehr Fälle hat
und die Weiterverwendung ausdrücklich erlaubt.

### Petitionen an die Gemeinde

Wien ist nicht das einzige Land mit einer Petition an Gemeindeorgane. Das
Wort steht im Gemeinderecht von fünf weiteren Ländern:

| Land | Regel | Fundstelle |
|---|---|---|
| Burgenland | „Jedermann hat das Recht, Petitionen an die Gemeinde zu richten"; Antwort binnen zwei Monaten; im eigenen und im übertragenen Wirkungsbereich | Gemeindevolksrechtegesetz § 62; Gemeindeordnung 2003 § 55 |
| Kärnten | „Petitionsrecht": ein Begehren oder eine Anregung allgemeiner Art | K-AGO § 61a; Klagenfurter Stadtrecht § 60a; Villacher Stadtrecht § 61a |
| Steiermark | „Jedermann hat das Recht, Eingaben an Organe der Gemeinde zu richten" | Volksrechtegesetz § 181; Statut der Landeshauptstadt Graz § 45 |
| Tirol | Wünsche oder Beschwerden im eigenen Wirkungsbereich der Gemeinde; von 10 v. H. der Stimmberechtigten unterstützt, binnen drei Monaten im Gemeinderat | TGO 2001 § 67 |
| Vorarlberg | „Jede Person ist berechtigt, an die Gemeinde Petitionen zu richten"; Antwort binnen zwei Monaten | Gemeindegesetz § 25 |

In Oberösterreich, Salzburg und Niederösterreich fand die Suche nach
„Petition…" im Gemeinderecht nichts; unter einem anderen Wort ist nicht
gesucht.

### Nicht geprüft

- Die Praxis des Wiener Landtags mit Eingaben nach Art. 11 StGG.
- Die Seite einer Salzburger Petition (nicht geöffnet, siehe oben); die
  `robots.txt` des Petitionsportals; ob dessen Liste vollständig ist.
- Das Gemeinderecht von Oberösterreich, Salzburg und Niederösterreich unter
  anderen Wörtern als „Petition"; die Stadtrechte im Einzelnen.
- Ob das Gemeinderecht eine Liste der Petitionen oder eine veröffentlichte
  Antwort verlangt, wie es das Wiener Gesetz tut; gelesen sind nur die Sätze,
  die das Wort „Petition" oder „Eingabe" tragen.
- Der Wortlaut des Art. 11 StGG (hier nur über den Verweis in Art. 64 Oö.
  L-VG belegt).

### Quellen (RIS, gelesen 04.12.2026)

Gesetz über Petitionen in Wien, Art. I §§ 1 bis 5 (LWI40015597 bis
LWI40015601); Geschäftsordnung des Landtages für Wien § 17 (LWI40017486);
Geschäftsordnung des Burgenländischen Landtages § 34 (LBG40015078);
Burgenländisches Gemeindevolksrechtegesetz § 62 (LBG40025220);
Burgenländische Gemeindeordnung 2003 § 55 (LBG40004159); K-LTGO § 26
(LKT12004078); K-AGO § 61a (LKT40017162); NÖ LGO 2001 § 41 (LNO40000578);
Oö. L-VG Art. 64 (LOO40002419); Oö. Bürgerinnen- und Bürgerrechtegesetz § 8
(LOO40016974); Salzburger L-VG 1999 Art. 55 (LSB12014106);
Landtags-Geschäftsordnungsgesetz §§ 83 und 83a (LSB40003830, LSB40029282;
§ 83a in der Fassung von 04.04.2015 bis 30.06.2025: LSB40017075);
Steiermärkisches L-VG 2010 Art. 76 (LST40003828); Steiermärkisches
Volksrechtegesetz §§ 110 bis 112 und 181 (LST40035192, LST40009079,
LST40009080, LST40035194); Statut der Landeshauptstadt Graz § 45
(LST40035494); Tiroler Landesordnung 1989 Art. 12 (LTI40052226);
Geschäftsordnung des Tiroler Landtages 2015 § 62 (LTI40048472); Tiroler
Gemeindeordnung 2001 § 67 (LTI40046610); Vorarlberger Landesverfassung
Art. 10 (LVB40000005); Vorarlberger Gemeindegesetz § 25 (LVB40000660).

## Was sich nicht zeigen lässt, und warum

- **Was aus einer Petition wurde,** über die Beantwortung hinaus. Keine
  Quelle verknüpft eine Petition mit einem späteren Gesetz, wie schon im
  Nationalrat.
- **Der Text der Petition.** Er stammt von den Einbringenden, ist kein
  amtliches Werk und wird verlinkt, nie gelesen.
- **Wer einbringt, wenn es eine Person ist.** In Oberösterreich steht der
  Name im Titel; der Titel muss vor der Anzeige gekürzt werden.
- **Tirol und Steiermark,** solange der Landtag nicht geantwortet hat: die
  einzige Quelle sperrt Programme aus.
- **Die Petition an das Europäische Parlament:** keine Quelle für Programme.

## Offen

1. Die Einzelseite in Oberösterreich (über das Suchformular mit `nummer`
   und `jahr`) und ob sie Petition und Beantwortung verknüpft.
2. Die Einzelseite in Burgenland (XPages-Rückmeldung).
3. Ob Antworten in Vorarlberg als eigenes Dokument im LIS stehen.
4. Ob das Informationssystem Oberösterreichs unter die Nutzungsbedingungen
   des Landes fällt; die Weiterverwendung in Vorarlberg und Burgenland.
5. Wie viele Petitionen an das Europäische Parlament Österreich betreffen.
6. Ob es in Wien einen Petitionsweg zum Landtag gibt. Beantwortet am
   04.12.2026: das Wiener Landesrecht regelt keinen (Abschnitt 3).
7. Wo Salzburg Eingaben an den Landtag veröffentlicht (§ 83a
   Landtags-Geschäftsordnungsgesetz). Beantwortet am 04.12.2026: im
   Petitionsportal des Landes (Abschnitt 3). Offen bleibt, ob das Land
   Programme zulässt und die Weiterverwendung erlaubt.

## Quellen

- Gesetz über Petitionen in Wien, RIS LrW 20000324 (gelesen 15.11.2026).
- Geschäftsordnung des Bundesrates § 25 (für den Vergleich; RIS 10000976).
- Europäisches Parlament: Petitionsportal, Seiten „How do I support a
  petition?", „How is my petition treated?", Datenschutzhinweis des Portals
  (PDF), rechtlicher Hinweis `https://www.europarl.europa.eu/legal-notice/en`;
  EPRS, „The right to petition the European Parliament", PE 767.225 (2025);
  Open-Data-API `https://data.europarl.europa.eu/api/v2`.
- Oberösterreich: `internetltgbeilagen/Start.jsp` und die Suche, Typen PET
  und PETAT, GP XXIX und XXVIII (15.11.2026); `274702.htm`.
- Vorarlberg: `suche.vorarlberg.at/VLR/vlr_gov.nsf` (Suche und eine
  Einzelseite).
- Burgenland: `ltmobil.bgld-landtag.at/vorlagen.nsf/PetZahl_GPXXII.xsp`,
  `…_GPXXIII.xsp`.
- Salzburg: Petitionsportal des Landes,
  `service.salzburg.gv.at/petition/public/suche` („Liste aller Petitionen",
  einmal abgerufen am 04.12.2026).
- Tirol: `www.tirol.gv.at/landtag/petitionen/`.
- Steiermark: `www.landtag.steiermark.at/cms/beitrag/12557087/122783133/`,
  `egov.stmk.gv.at/at.gv.stmk.petition-p/…`.
- Wien: `www.wien.gv.at/petition/online/` und eine Detailseite;
  `www.wien.gv.at/robots.txt`.
- data.gv.at, Suche „Petition" (ein Treffer: Petitionen des Parlaments).
