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

Stand 15.11.2026, für Salzburg 04.12.2026. Was die Erhebung vom 04.12.2026
nachgemessen und berichtigt hat, steht in Abschnitt 4.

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
Antwortpflicht ist nicht geregelt. (Ergänzt 11.12.2026, Abschnitt 5: Die
Verfassung regelt keine, die Geschäftsordnung aber eine Mitteilung über das
Ergebnis, und die elektronische Zustimmung hat seit 2025 eine Grundlage im
Gesetz.) Der Landtag (`tirol.gv.at/landtag/petitionen/`):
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

**Nachtrag 15.12.2026.** Der Landtag hat am 15.12.2026 geantwortet: Er erlaubt keinen automatisierten Zugriff auf die Landtagsevidenz, auch nicht auf die Petitionsübersicht. Seither stellt der Monitor keine Anfrage mehr an diesen Host; er verlinkt ihn nur (`docs/decisions/foundations.md`).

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
04.12.2026 dreimal mit HTTP 503, zuletzt um 13:49 Uhr; ob das Land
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
und die Weiterverwendung ausdrücklich erlaubt, sofern seine
Nutzungsbedingungen das Informationssystem des Landtags einschließen
(offene Frage 4).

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

## 4. Die Zellen „nicht erhoben", nachgemessen

**04.12.2026.** Die Tabelle „Anliegen" auf `/datenlage` führte 49 Zellen
„nicht erhoben": drei in den Zeilen der EU, 46 in denen der Länder. Frage
je Zelle: Veröffentlicht die Quelle es ganz, zum Teil oder nicht, und was
bräuchte der Monitor, um es zu lesen? Methode, Anfragen und die
Zusammenfassung aller 52 Zellen von `/datenlage` stehen in
`datenlage-pruefung.md`, Abschnitt „Erhebung 04.12.2026".

**Was gelesen wurde.** Listen ganz. Die Seite einer einzelnen Petition
höchstens einmal je Land, und nur, wo der Titel keine Privatperson als
Einbringer nennt: in Burgenland eine Marktgemeinde, in Niederösterreich ein
Verein, in Oberösterreich eine Gemeinde, in Vorarlberg ein Titel ohne
Einbringer. Texte von Petitionen und Stellungnahmen Einzelner wurden nicht
abgerufen. In Oberösterreich wurde eine Beantwortung gelesen, ein Schreiben
des Landtags, dem die Stellungnahme eines Mitglieds der Landesregierung
beiliegt. In Tirol eine einzige Seite der Landtagsevidenz, die
Petitionsübersicht: Ihre `robots.txt` schließt Programme aus, der Monitor
liest denselben Host für die Entwürfe (`docs/decisions/foundations.md`).
Nicht gefragt: das Portal des Europäischen Parlaments (403), die
Petitionsplattform und das Dokumentensystem des Landtags der Steiermark,
nach der `robots.txt` auch `www.ktn.gv.at` nicht weiter und
`service.salzburg.gv.at` nicht (siehe Kärnten, Salzburg). Namen von
Privatpersonen stehen hier nicht.

**Am Nachmittag ganz gelesen.** Der Maintainer entschied am selben Tag,
dass keine Zelle „nicht erhoben" bleibt: Was eine Quelle Programmen sperrt,
heißt „für Programme gesperrt", der Rest wird ganz gelesen, ohne
Stichprobe. Gelesen wurden jede Seite der 51 Eingaben Niederösterreichs und
115 ältere, jede der 55 Seiten Burgenlands, jede der 86 Seiten Vorarlbergs
mit den 33 Protokollen und 66 weiteren Dokumenten, die eine Petition
nennen, und in Oberösterreich jede der 270 Beantwortungen der XXIX.
Periode mit den 161 Schreiben, die online stehen, dazu eine Volltextsuche
über alle Typen. 1.062 Anfragen an sechs Hosts der Landtage zwischen 13:50
und 14:22 Uhr, je Host höchstens eine in 1,1 bis 1,5 Sekunden; keine
Sperre, kein Fehler außer zweien aus eigenen Tippfehlern. Texte der
Einbringenden und Anhänge wurden nicht abgerufen, außer den Schreiben des
Oberösterreichischen Landtags mit den beiliegenden Stellungnahmen der
Landesregierung (`docs/decisions/legal.md`). Gezählt, nicht genannt.

### Kurz

Was die Quelle veröffentlicht; der Monitor liest von keinem Land etwas.
**Fett** ist, was am 04.12.2026 beantwortet oder berichtigt wurde.
„ja" veröffentlicht · „teils" zum Teil · „nein" nicht veröffentlicht ·
„gesperrt" eine Quelle, die Programme abweist (mit 403, einer
Sicherheitsprüfung oder einer `robots.txt`, die sie ausschließt oder nicht
antwortet); was Menschen dort sehen, sagt der Abschnitt des Landes. Keine
Zelle ist mehr „offen".

| | Liste | Eingebracht von | Unterstützungen | Verlauf | Stellungnahmen | Erledigung | Folge |
|---|---|---|---|---|---|---|---|
| Burgenland | ja | **teils** | **nein** | **teils** | **ja** | **ja** | **nein** |
| Kärnten | nein | **gesperrt** | **gesperrt** | **gesperrt** | **gesperrt** | **gesperrt** | **gesperrt** |
| Niederösterreich | **ja** | **ja** | **nein** | **ja** | **nein** | **teils** | **nein** |
| Oberösterreich | ja | ja | **nein** | **teils** | **teils** | **teils** | **teils** |
| Salzburg | **gesperrt¹** | **gesperrt** | **gesperrt¹** | **gesperrt** | **gesperrt** | **gesperrt** | **gesperrt** |
| Steiermark | **gesperrt** | **gesperrt** | **gesperrt** | **nein** | **gesperrt** | **gesperrt** | **gesperrt** |
| Tirol | **gesperrt¹** | **gesperrt** | **gesperrt¹** | **gesperrt¹** | **gesperrt** | **gesperrt¹** | **gesperrt** |
| Vorarlberg | ja | **teils** | **nein** | **teils** | **nein** | **nein** | **nein** |

¹ Für Menschen veröffentlicht, gelesen vor der Sperre: in Tirol Liste und
Unterstützungen ganz, Verlauf und Erledigung zum Teil (die
Petitionsübersicht, einmal); in Salzburg Liste und Unterstützungen (die
„Liste aller Petitionen", aus einer gespeicherten Kopie). Was der Monitor
nicht lesen darf, ist für ihn nicht „veröffentlicht", und eine gesperrte
Zelle ist nie „nicht erhoben" (Maintainer, 04.12.2026).

Dazu die EU: Europäische Bürgerinitiative · Stellungnahmen **teils**;
Petition an das Europäische Parlament · Stellungnahmen und Folge
**gesperrt** (das Portal antwortet mit 403).

### Europäische Bürgerinitiative · Stellungnahmen

**Was zählt.** Die Kommission übermittelt eine erfolgreiche Initiative
„an das Europäische Parlament, den Rat, den Europäischen Wirtschafts- und
Sozialausschuss, den Ausschuss der Regionen und die nationalen Parlamente"
(VO (EU) 2019/788 Art. 14 Abs. 1); keines muss Stellung nehmen. Nach der
Anhörung „bewertet das Europäische Parlament, inwieweit die Initiative
politisch unterstützt wird" (Art. 14 Abs. 3). Als Stellungnahme gelten hier
eine Entschließung des Parlaments und eine Stellungnahme des Wirtschafts-
und Sozialausschusses (EWSA). Treffen mit der Kommission, Anhörung und
Plenardebatte sind Schritte des Verlaufs.

**Befund: teilweise.**

- Das Register, das der Monitor liest, führt keine. Die Felder einer
  Initiative (`tests/fixtures/eu-eci/details-answered.json`) und die
  Schritte von `progress` kennen keine Anhörung, keine Entschließung, keine
  Stellungnahme. Die Antwort verlinkt Mitteilung, Anhang, Pressemitteilung
  und eine Folgeseite der Kommission.
- Die Folgeseiten auf `citizens-initiative.europa.eu` (3 von 14 gelesen)
  nennen mit Datum und Link Treffen, Anhörung, Plenardebatte und
  Mitteilung, und die Entschließung, wo es eine gibt: „In the resolution
  adopted on the same day, the European Parliament expressed its support
  for the initiative" (End the Cage Age). Eine Stellungnahme des EWSA nennt
  keine der drei, auch die zu „Save bees and farmers" nicht, obwohl es eine
  gibt (52022IE3162).
- Entschließungen (offene Schnittstelle des Parlaments, Titelsuche
  „citizens' initiative"): 10 angenommene Texte 2015 bis 2025, 4 zu einer
  bestimmten Initiative (Right2Water 2015, Minority SafePack 2020, End the
  Cage Age 2021, My Voice, My Choice 2025). Kein Feld nennt die Nummer der
  Initiative.
- Stellungnahmen des EWSA (Cellar, Titel mit „citizens" und „initiative"):
  18 Treffer 1992 bis 2025, 2 zu einer bestimmten Initiative (Right2Water
  2014, Save bees and farmers 2022).
- Über Dokumente, die das Register schon nennt (Registrierungsbeschluss,
  Mitteilung), verknüpft der Cellar 4 der 6: `resource_legal_based_on_resource_legal`
  (52020IP0370, 52025IP0338), `…contains_ep_opinion_on…` (52015IP0294),
  `…related_to…` (52014IE2361). Nicht verknüpft: 52021IP0295, 52022IE3162.
  Die Beziehung `work_cites_work` taugt nicht: Sie bringt auch
  Entschließungen, die eine Mitteilung nur zitieren (52020IP0377,
  52022IP0346).

**Was der Monitor bräuchte.** Je eingereichter oder beantworteter
Initiative (15 von 136 im Cache des Monitors vom 02.12.2026, rund eine im
Jahr) eine Abfrage im Cellar, den der Monitor schon fragt: Werke mit
CELEX `5…IP…`, `5…AE…` oder `5…IE…`, die mit einer der drei Beziehungen auf
den Registrierungsbeschluss oder die Mitteilung zeigen. Sie fände 4 der 6
bekannten; für den Rest bleibt der Link auf die Folgeseite, wie heute.
Verworfen: Titel der Entschließungen mit Namen der Initiativen
abzugleichen (eine Liste von Hand) und die Folgeseiten zu lesen (Fließtext,
der sich mit jeder Bearbeitung ändert).

**Nicht belegt:** Stellungnahmen des Ausschusses der Regionen; solche des
EWSA ohne beide Wörter im Titel; 11 der 14 Folgeseiten.

### Petition an das Europäische Parlament · Stellungnahmen, Folge

**Stellungnahmen: gesperrt** (bis zum Nachmittag offen). Das Vokabular der Dokumenttypen des
Parlaments führt `NOTICE_MEMBERS_PETI`, „Communication to Members in the
context of petitions" (angelegt 31.10.2025). Die offene Schnittstelle gibt
keine aus: `/documents?work-type=NOTICE_MEMBERS_PETI` antwortet 204 (ohne
Inhalt), dieselbe Abfrage mit `TEXT_ADOPTED` 200; ihre Beschreibung
(OpenAPI) kennt das Wort „petition" nicht. Ob das Portal diese Mitteilungen
je Petition zeigt, ist nicht belegt; es weist Programme ab.

**Folge: gesperrt** (bis zum Nachmittag offen). Kein Feld der Schnittstelle verknüpft eine
Petition mit einem Rechtsakt. Petitionsnummern stehen nur im Titel
einzelner Entschließungen des Parlaments: 2 von 16 angenommenen Texten mit
„petition" im Titel (2016 bis 2025), etwa „based on petitions 1328/2019 and
0406/2020"; die Verfahrensakte (`/procedures/2021-2567`) hat kein Feld
dafür. Eine Volltextsuche nach einer Nummer findet nur Texte des
Parlaments. Belegt ist das Fehlen nicht, solange das Portal ungelesen ist.

**Was der Monitor bräuchte.** Nichts, das die Schnittstelle trägt. Der
Weg bleibt ein Link.

### Burgenland

Quelle: die Ansichten des Landtags auf `ltmobil.bgld-landtag.at/vorlagen.nsf`.

- **Liste (bestätigt).** XXIII. GP 3 Petitionen; die Spalte „Zahl" zeigt
  bei allen „2101.0" und taugt nicht als Schlüssel. XXII. GP 52 auf zwei
  Seiten; die zweite öffnet sich nur über eine Rückmeldung mit Sitzung. Die
  Ansichten der XIX. bis XXI. GP führen nach Betreff und ohne Adresse je
  Petition. Je Jahr, nach dem Zeitstempel der Kennung (an der gelesenen
  Seite mit dem Tag des Einlangens abgeglichen: 09.12. gegen 07.12.2021):
  2020 12, 2021 11, 2022 2, 2023 22 (15 davon zu einem Thema, der
  Baulandmobilisierungsabgabe), 2024 5, 2025 2, 2026 1.
- **Adresse je Petition** (berichtigt Abschnitt 2). In der XXII. und
  XXIII. GP trägt jede Zeile einen Link `displayagt?OpenAgent&documentId=<Kennung>`;
  direkt öffnet sich die Seite als `Petition.xsp?action=openDocument&documentId=<Kennung>`.
- **Eingebracht von: teils** (am Vormittag „ja", an einer Seite gelesen;
  alle 55 Seiten am Nachmittag). „eingelangt am … von …" ist auf den
  Seiten der Zahlen 1 bis 23 gefüllt und ab Zahl 24 (09.03.2022) leer,
  ebenso „Enderledigung" und „Anhang Petition"; seither trägt die Seite nur
  „Anhänge Endfassung". In „von" (23): eine Partei, die nicht im Landtag
  sitzt, 15 (2020 und 2021), eine Ortspartei 1, Gemeinden 4, eine
  Privatperson mit Unterstützern 1, eine Bürgerinitiative 1, eine Schule 1.
  Von den 32 übrigen nennt der Betreff zweimal einen Einbringer (eine
  Schulklasse, eine Gemeinde). Auch das PDF „Einlauf und Zuweisungen" einer
  Sitzung nennt den Einbringer.
- **Unterstützungen: nein.** Die Seite hat kein Feld; § 34 GO Landtag
  kennt keine Zahl.
- **Verlauf: teils.** „eingelangt am" auf allen 55 Seiten, „behandelt am"
  auf 54 mit einem bis vier Daten ohne Beschriftung, „Erledigt am" auf 12.
  Keine Zuweisung mit Datum, kein Schritt im Landtag; die Sitzung der
  Zuweisung steht im PDF „Einlauf und Zuweisungen". Bei Zahl 11 liegt ein
  Tag der Behandlung vor dem Einlangen, wohl ein Tippfehler der Quelle.
- **Stellungnahmen: ja.** 44 der 55 Seiten tragen eine, nach den
  Dateinamen gezählt (kein Anhang abgerufen): 36 als eigene Datei, davon 34
  einer Stelle der Landesregierung, die Äußerung nach § 34 Abs. 3 GO
  Landtag (alle 15 Petitionen zur Baulandmobilisierungsabgabe von derselben
  Abteilung), 2 der Landtagsdirektion, auf drei Seiten auch Stellen
  außerhalb des Landes (ein Bundesministerium, die Bildungsdirektion, die
  Umweltanwaltschaft, Gemeindebund, Gemeindevertreterverband, Städtebund,
  eine Stadtgemeinde); 8 im Antwortschreiben („Antwortschreiben mit
  Stn."). Bei 11 ist keine zu erkennen.
- **Erledigung: ja.** Das Antwortschreiben liegt auf 50 der 55 Seiten
  bei. Das Feld „Enderledigung" (Zahl 1 bis 23) nennt immer einen Brief an
  die Einbringenden, nie einen Bericht an den Landtag (§ 34 Abs. 5): 20-mal
  die Übermittlung von Stellungnahmen oder einer Antwort, etwa „Zuschrift
  samt Stellungnahme der Abteilung 5 an …", zweimal die eines Gegenstands
  des Landtags, einmal das Ergebnis einer Volksbefragung.
- **Folge: nein.** Keine Seite verknüpft eine Petition mit einem späteren
  Gegenstand. Zwei Enderledigungen nennen einen Gegenstand des Landtags als
  Text: Zahl 4 (eingelangt 18.05.2020) „Übermittlung d. LT-Beschlusses
  (Zahl 22 - 37)", Zahl 9 (eingelangt 10.08.2020) „Übermittlung des
  Antrages 22 - 190". Ob sie der Petition folgten, ist nicht gelesen: Die
  Ansicht der Vorlagen blättert nur über Rückmeldungen der Seite zurück,
  die Seite der Tagesordnungen verlinkt Einlauflisten erst ab der 39.
  Sitzung (2022). Nach ihren Zahlen liegen beide früh in der Periode.

**Was der Monitor bräuchte.** Je Periode eine Ansicht (ihr Name wechselt
mit der Periode) und die Seite jeder Petition über ihre Kennung; Felder
mit Beschriftung, einfach zu lesen; etwa drei Anfragen am Tag und die
neuen Seiten. Namen in „von" und in der Enderledigung auf dem Server
filtern. Anhänge verlinken, nicht abrufen.

### Kärnten

- **Zugang.** Die `robots.txt` von `www.ktn.gv.at`, am 04.12.2026 gelesen:
  `User-agent: *` / `Disallow: /`, erlaubt sind nur Suchmaschinen und
  Vorschauen sozialer Netzwerke. Danach wurde dort nichts gefragt. Ob die
  Datei neu ist, ist nicht belegt.
- **Eingebracht von: offen.** Petitionen gelten nur als
  Verhandlungsgegenstände, „wenn sie von einem Mitglied des Landtages oder
  der Landesregierung überreicht werden"; sie „werden weder verlesen noch
  in Druck gelegt" (K-LTGO § 26 Abs. 1 und 2). Ob das PDF einer Sitzung die
  Einbringer oder nur das überreichende Mitglied nennt, ist nicht belegt.
- **Übrige Schritte: offen.** Die Durchsicht vom 15.11.2026 sah im PDF
  einer Sitzung nur die Zuweisung an einen Ausschuss. Eine Zahl je Jahr
  lässt sich ohne die PDFs nicht messen.
- **In der Tabelle** (Nachmittag): die sechs Zellen neben der Liste „für
  Programme gesperrt". Was der Monitor nicht lesen darf, ist für ihn nicht
  „veröffentlicht", und eine gesperrte Zelle ist nie „nicht erhoben"
  (Maintainer, 04.12.2026).

### Niederösterreich

Quelle: das Register des Landtags, `noe-landtag.gv.at/gegenstaende`.

- **Liste: ja.** Petitionen heißen dort „Eingabe an den Landtag" (Typ EL);
  Landesverfassung und LGO kennen das Wort „Petition" nicht, § 41 LGO
  regelt Eingaben. `?q=typ%3AEL` führt 51 Gegenstände auf drei Seiten. Je
  Jahr: 2015 1, 2018 1, 2019 3, 2020 5, 2021 10, 2022 1, 2023 3, 2024 13,
  2025 3, 2026 11. Eine Volltextsuche nach „Petition" findet zwei, beide
  vom Typ EL. Am Nachmittag ganz gelesen: Der Typ EL führt 51 (XX. GP 30, XIX. 20,
  XVIII. 1). Eine Suche nach „Eingabe" im Titel findet 167: dazu 115
  Eingaben der XV. bis XVIII. Periode mit Nummern E-1/n, geführt als
  „Sonstiger Verhandlungsgegenstand", und ein Antrag. Die Nummern haben
  Lücken (XVIII. 22, XVI. 6, XV. 20); Eingaben ohne das Wort im Titel
  findet niemand, denn das Register sucht nur in Titeln.
- **Eingebracht von: ja, nur am Ende des Titels** („…, Eingabe …"), bei
  51 von 51; ein Feld wie beim Antrag von Abgeordneten gibt es nicht. Nach
  den Titeln: 25 Gemeinden, 12 Vereine und Initiativen, 12 Privatpersonen
  mit vollem Namen (10 verschiedene), je eine Ortsgruppe einer Partei und
  ein Betriebsrat; Mitglieder des Landtags keine. Bei den 115 älteren: 100
  Gemeinden, 9 Vereine, 6 Privatpersonen.
- **Unterstützungen: nein.** Weder Liste noch Seite haben ein Feld; § 41
  LGO kennt keine.
- **Verlauf: ja**, an allen 51 Seiten: Einbringung (mit der Eingabe als
  PDF), Zuweisung an einen Ausschuss, Behandlung; 153 von 154 Schritten
  datiert. Der letzte Schritt heißt bis Dezember 2023 „Behandlung und
  Beschluss", seit März 2024 „Behandlung im Ausschuss …". Vom Einlangen
  bis zur Erledigung 9 bis 128 Tage, im Median 41 (49 erledigte); zwei
  sind offen, beide für den 10.12.2026 im Ausschuss angesetzt.
- **Stellungnahmen: nein.** Die LGO sieht keine vor, und keine der 51
  Seiten trägt ein Dokument außer denen der Einbringenden (Eingabe,
  Beilagen, einmal ein Gesetzesentwurf), auch keine der 115 älteren.
- **Erledigung: teils.** Alle 49 erledigten enden „erledigt durch Brief
  an …, kein Antrag an den Landtag"; der Brief liegt keiner Seite bei. Von
  den 115 älteren: 93 ebenso, eine an die Landesregierung weitergeleitet,
  11 mit dem Ende der Periode erledigt (§ 31 Abs. 2 LGO 2001), 10
  „erledigt durch Ltg.-854/P-8/1-2001".
- **Folge: nein.** Keine der 51 Seiten verknüpft einen anderen
  Gegenstand, und alle 49 erledigten sagen, dass kein Antrag an den Landtag
  ging. Verknüpfen kann das Register: Zehn Eingaben von 2001 sind
  „erledigt durch Ltg.-854/P-8/1-2001", einen Antrag von Abgeordneten mit
  Gesetzentwurf, beschlossen am 22.11.2001. Spätere Gesetze zum selben
  Thema findet nur eine Suche nach Stichwort, ohne Verknüpfung (etwa das
  Hundehaltegesetz, LGBl. Nr. 56/2022, nach Eingaben von 2019 und 2021).

**Was der Monitor bräuchte.** Die Liste (`?q=typ%3AEL&seite=n`, drei
Seiten) und die Seite je Gegenstand (`/gegenstaende/<GP>/<GP>-<n>`,
dauerhaft auch `/gegenstaende/uuid/<uuid>`); Schlüssel die Zahl
`Ltg.-<n>/…`. Einfaches HTML; die `robots.txt` sperrt diese Adressen nicht.
Die Einbringer im Titel und den Empfänger des Briefs im Verlauf („erledigt
durch Brief an …") auf dem Server filtern.

### Oberösterreich

Quelle: das Landtagsinformationssystem, `www2.land-oberoesterreich.gv.at/internetltgbeilagen/`.

- **Liste (nachgezählt).** XXIX. GP: 284 Zeilen vom Typ PET, darunter eine
  Beantwortung, die als PET abgelegt ist (26029/2022), und eine doppelte
  mit vertippter Nummer (2109/2022 für 21109/2022): 282 Petitionen; 270
  Beantwortungen (PETAT). Nach dem Jahr der Nummer: Petitionen 2021 6, 2022
  112, 2023 38, 2024 92, 2025 16, 2026 20; Beantwortungen 2022 49, 2023 74,
  2024 111, 2025 18, 2026 18. Vollständig abfragbar ist das System nach
  eigener Angabe ab der XXV. Periode (1997). Am Nachmittag ganz gelesen:
  Drei weitere Zeilen sind Platzhalter (21004/2022 und 21153/2023
  „irrtümlich angelegt", 21116/2022 „ist Beilage 21116/2023"), also 279
  Petitionen; zwei Beantwortungen haben keine Petition bei −5000
  (26038/2022, 26127/2023).
- **Seite einer Petition** (berichtigt „Was nicht gelesen ist" in
  Abschnitt 2). Sie antwortet ohne Sitzung unter
  `InternetLtgBeilagenAnzeige.jsp?jahr=2024&nummer=21242&gp=XXIX`, einer
  anderen Seite als der der Entwürfe (`…Anzeige2020.jsp`); daher das
  „FEHLER". Sie trägt Titel, „Volltext/Dokumente" und „Bezüge auf andere
  Landtagsbeilagen".
- **Unterstützungen: nein.** Kein Feld; keiner der 554 Titel nennt eine
  Zahl. Eine Schwelle kennt nur § 8 Oö. Bürgerinnen- und
  Bürgerrechtegesetz: Anträge mit weniger als 2 % der Wahlberechtigten
  „gelten als Petitionen". Ob die PDFs der Petitionen Unterschriften tragen,
  ist nicht geprüft (Text der Einbringenden, nicht abgerufen).
- **Verlauf: teils.** Die Seite nennt keinen Tag und keinen Schritt; der
  Filter nach Eingangsdatum findet für 2024 nur 8 der 92 Petitionen. Die
  Sitzungen des Ausschusses stehen im Text der Beantwortung („… in seinen
  Sitzungen am 28. November 2024 und 16. Jänner 2025 …"), in jeder der 161
  veröffentlichten, eine bis neun; ihr Datum im Schreiben.
- **Stellungnahmen: teils** (am Vormittag „ja", an einer Beantwortung
  gelesen). Der Ausschuss kann das zuständige Mitglied der Landesregierung
  „um Abgabe einer Stellungnahme" ersuchen (§ 59 Abs. 1 Z 2 LGO); nach der
  Seite des Landtags geschieht das „in den meisten Fällen". 133 der 161
  veröffentlichten Beantwortungen nennen eine und legen sie bei (98 der 108
  Schreiben), 3 legen anderes bei, 25 keine (darunter ein Sammelschreiben
  zur Pflege an 18 Petitionen). Kein eigenes Dokument im System. Für die
  109 Beantwortungen ohne Schreiben (unten) ist nichts zu sehen.
- **Erledigung: teils** (am Vormittag „ja"). Die Seite der Petition nennt
  ihre Beantwortung, die der Beantwortung ihre Petition (146 der 161, nie
  etwas anderes). Dazu die Nummern: 268 der 270 Beantwortungen tragen die
  Nummer ihrer Petition plus 5000. 13 Zeilen vom Typ PET haben keine
  Beantwortung bei +5000: die zwei oben genannten, ein Platzhalter von 2022
  und zehn Petitionen von 2024 bis 2026 (2024 3, 2025 1, 2026 6), die noch
  offen sind. **Das Schreiben selbst steht erst seit Mai 2023 im System:**
  161 der 270 Seiten tragen es (14 von 2023, alle seit 2024), 109 (26000
  bis 26128, 2022 und 2023) nur den Betreff; die Volltextsuche findet genau
  die 161. Die 161 Zeilen sind 108 Schreiben; Sammelschreiben beantworten
  bis zu 20 Petitionen. Jedes nennt die Abstimmung, wie § 59 Abs. 3 LGO
  verlangt: 121 „mit Stimmenmehrheit", stets mit den Fraktionen dagegen, 40
  „einstimmig". Das Ergebnis, je Zeile: kein Handlungsbedarf 120 („Aus der
  Sicht des Oö. Landtags besteht daher für den Oö. Landtag bis auf Weiteres
  kein Handlungsbedarf"), dem Anliegen entsprochen 20 (18 davon das
  Schreiben zur Pflege), weiter beraten oder vertagt 8, eine frühere
  Entscheidung genannt 4, ein Antrag 4, ein Gesetz 3, anderes 2. An die
  Landesregierung verwiesen wird keine.
- **Folge: teils.** Die Bezüge verbinden nur Beantwortung und Petition;
  kein Antrag, kein Bericht, kein Gesetz ist verknüpft. Im Text nennen 3
  der 161 Schreiben ein Gesetz, das dem Anliegen entspricht oder entsprechen
  wird: 26073/2024 die Oö. Umweltschutzgesetz-Novelle 2024 („in der
  Intention Rechnung getragen", beschlossen 07.03.2024), 26253/2026 das Oö.
  Wahlrechtsänderungsgesetz 2026, 26273/2026 das Oö.
  EU-Gebäuderichtlinie-Baurechts-Umsetzungsgesetz. 4 nennen einen
  Initiativantrag, der früher oder gleichzeitig abgelehnt wurde (812/2024,
  1155/2019, 151/2022). Die Volltextsuche nach „Petition" über alle Typen
  der XXIX. GP (353 Treffer, vollständig) findet keinen Antrag, der eine
  Petition mit Nummer nennt; Wortprotokolle und eine Anfrage nennen
  Petitionen nur nach Einbringer oder Thema.

**Was der Monitor bräuchte.** Die zwei Listen je Periode: eine Sitzung
über `Start.jsp`, dann das vollständige Suchformular mit `beilageTyp=PET`
bzw. `PETAT` und `rowCount=500`, drei Anfragen je Periode. Verknüpft über
+5000, für die Ausnahmen über die Seite; je Beantwortung der Link auf ihr
PDF, später Datum und Abstimmung aus dessen Text. Der Teil des Titels vor
„betreffend" nennt bei 52 der 284 Petitionen eine Privatperson und muss
auf dem Server gefiltert werden. Die Stellungnahme eines
Regierungsmitglieds darf gelesen werden (entschieden 04.12.2026,
`docs/decisions/legal.md`): Sie ist das Schreiben eines Landesorgans, nicht
die Stellungnahme einer Bürgerin. An der gelesenen Beantwortung: Das
Schreiben des Landtags ist Text und nennt Sitzungen, Abstimmung, Ergebnis
und das Mitglied der Landesregierung, das Stellung nahm. Die Stellungnahme
selbst ist ein Scan mit erkanntem Text, dessen Reihenfolge nicht stimmt;
lesbar sind ihr Datum, ihre Geschäftszahl und die Nummer der Petition
(„Beilage 21242/2024"). Über alle 161 tragen die Beilagen meist Text,
manche mit eingemischten gescannten Seiten. Eine gemeinsame Antwort auf
mehrere Petitionen führt das System je Petition einmal, bei +5000
(26233/2025 und 26242/2025). Für die Zeit vor Mai 2023 bleibt nur der
Betreff der Beantwortung.

### Salzburg

Quellen: das Petitionsportal des Landes (`service.salzburg.gv.at/petition/`)
und das Register des Landtags (`www.salzburg.gv.at/00201lpi/…`).

- **Zugang.** Die `robots.txt` des Portals antwortete am 04.12.2026
  dreimal mit 503, zuletzt um 13:49 Uhr. Nach RFC 9309 gilt dann alles als
  gesperrt; das Portal wurde nicht weiter gefragt, auch keine Seite einer
  Petition. Auf demselben Host liegt das Register des Landtags (LPI,
  `/lpi/searchExtern`); seine PDFs liegen auf `www.salzburg.gv.at`, sind
  ohne das Register aber keiner Petition zuzuordnen. In der Tabelle stehen
  deshalb seit dem Nachmittag alle sieben Zellen „für Programme gesperrt",
  auch Liste und Unterstützungen, die bis dahin „veröffentlicht" hießen.
- **Liste (ergänzt).** Die Kennungen reichen von 4 bis 29; 1, 2, 3 und 9
  fehlen. Die Beschlüsse des Jugendlandtags behandelt der Ausschuss für
  Petitionen, die Liste führt sie nicht.
- **Eingebracht von: offen.** Die Liste hat keine Spalte; 4 von 25 Titeln
  nennen den Einbringer (eine Gemeinde, eine Initiative eines
  Volksbegehrens, Vereine, eine Hilfsorganisation).
- **Verlauf: offen.** Das Gesetz gibt ihn vor: Der Ausschuss „hat dem
  Landtag über die Ergebnisse seiner Beratungen zu berichten und einen
  bestimmten Beschluss des Landtages zu beantragen. Die Beschlussfassung im
  Landtag hat innerhalb von drei Monaten nach Einbringung der Petition zu
  erfolgen" (§ 83 Abs. 3 Landtags-Geschäftsordnungsgesetz). Ob die Seite
  einer Petition diese Schritte zeigt, ist nicht gelesen.
- **Stellungnahmen: offen.** Das Gesetz sieht keine vor. Ein Bericht des
  Ausschusses zu anderen Eingaben (Beschlüsse des Jugendlandtags, Nr. 395
  der 4. Session der 17. GP) nennt „Stellungnahmen aus dem Amt der
  Landesregierung".
- **Erledigung: offen.** Der Bericht des Ausschusses steht als nummerierte
  Beilage im Register, mit Antrag und Beschluss des Landtags; an Nr. 395
  gelesen: „Der Bericht wird zur Kenntnis genommen." und „Beschluss des
  Salzburger Landtages vom 29. April 2026: Der Antrag wurde einstimmig zum
  Beschluss erhoben." Ein Bericht zu einer Petition der Liste ist nicht
  gelesen, und die Liste nennt keinen. Eine Eingabe, die kein Mitglied
  unterstützt, wird nicht behandelt (§ 83 Abs. 1); dann gibt es keinen
  Bericht.
- **Folge: offen.**

### Steiermark

Beantwortet aus der Beschreibung des Landtags (`www.landtag.steiermark.at`)
und dem Landesrecht; Plattform und Dokumentensystem nicht gefragt.

- **Liste: offen.** Der Landtag beschreibt die Plattform nur zum
  Einbringen und Unterstützen („online mit digitaler Signatur"); dass sie
  Petitionen auflistet, sagt er nicht. Eine Pflicht zur Veröffentlichung
  fand sich nicht (L-VG Art. 76, Volksrechtegesetz §§ 110 bis 112, GeoLT
  §§ 16 und 32), anders als in Salzburg (§ 83a) und Tirol (GO 2015 § 19
  Abs. 4). Eine einzelne Petition behandelt der Ausschuss „ohne Befassung
  des Landtages" (GeoLT § 16 Abs. 3 Z 1).
- **Unterstützungen: offen.** Unterstützt wird auf Papier oder auf der
  Plattform, und nur bis zur Einbringung: „Die Unterstützungsmöglichkeit
  besteht bis zu dem Zeitpunkt, an dem die Erstunterzeichnerin bzw. der
  Erstunterzeichner die Petition in den Landtag Steiermark einbringt." Ob
  die Plattform eine Zahl zeigt, ist nicht geprüft.
- **Verlauf: nein**, nach der Beschreibung des Landtags: „Die Beratungen
  des Petitionsausschusses sind nicht öffentlich. Die Erstunterzeichnerin
  bzw. der Erstunterzeichner werden über den Verfahrensstand und die
  schriftliche Beantwortung verständigt."
- **Erledigung: offen.** Der Ausschuss hat „die Eingaben schriftlich zu
  beantworten" (GeoLT § 32 Abs. 4); dass die Antwort veröffentlicht wird,
  sagt niemand. Dem Landtag gehen zwei Berichte im Jahr zu: der des
  Ausschusses (§ 32 Abs. 4) und der der Landesregierung über Petitionen an
  andere Organe (Volksrechtegesetz § 112), beide im Dokumentensystem, das
  den Monitor abweist. Ob sie Petitionen einzeln nennen, ist nicht belegt.
- **Eingebracht von, Stellungnahmen, Folge: offen.**
- **In der Tabelle** (Nachmittag): alle Zellen außer dem Verlauf „für
  Programme gesperrt". Die Plattform verlangt eine Sicherheitsprüfung, das
  Dokumentensystem antwortet mit 403; eine gesperrte Zelle ist nie „nicht
  erhoben" (Maintainer, 04.12.2026).

### Tirol

Quelle: die Petitionsübersicht der Landtagsevidenz,
`lte.tirol.gv.at/public/ggs/petition/petitionList.xhtml`, eine Seite.

- **Liste: ja, ganz.** „1-25 von 221"; Spalten Betreff, Anzahl
  Zustimmungen, Zustimmung von, Zustimmung bis, Aktueller Status; Export
  als PDF und als CSV (über eine Rückmeldung der Seite, ohne eigene
  Adresse); jede Zeile verlinkt `petitionDetails.xhtml?id=<n>`. Die erste
  Seite reicht vom 17.09.2025 bis 04.10.2026 (Beginn der Zustimmung), rund
  25 im Jahr. Das Recht verlangt die Veröffentlichung: Der Präsident sorgt
  für „die Veröffentlichung von Verhandlungsgegenständen und
  Stellungnahmen in der Landtagsevidenz" (GO 2015 § 19 Abs. 4); Petitionen
  sind Verhandlungsgegenstände (§ 23 Abs. 1 lit. n), Bürgerinitiativen
  gelten als Petitionen (§ 30a Abs. 2). Die `robots.txt` des Hosts schließt
  Programme aus; deshalb stehen alle sieben Zellen in der Tabelle als „für
  Programme gesperrt", bis die Landtagsdirektion geantwortet hat:
  Liste, Unterstützungen, Verlauf und Erledigung seit dem Vormittag,
  Eingebracht von, Stellungnahmen und Folge, die nur die Seite einer
  Petition beantworten könnte, seit dem Nachmittag.
- **Eingebracht von: offen.** Keiner der 25 Titel nennt einen Einbringer;
  die Seite einer Petition ist nicht gelesen.
- **Unterstützungen: ja.** „Anzahl Zustimmungen", nach dem Landtag
  „jeweils die Gesamtzahl der bislang zu einer BürgerInneninitiative/Petition
  abgegebenen Zustimmungserklärungen (inkl. die Anzahl der Erklärungen von
  nicht veröffentlichten Personen)". Erste Seite: 6.924 in Summe, höchstens
  5.192, elfmal keine. Wer zustimmt und es erlaubt, steht namentlich auf
  der Seite der Petition; diese Namen darf ein Leser nie berühren.
- **Verlauf: teils.** Die Liste nennt die Frist der Zustimmung und den
  Stand; ob die Seite einer Petition die Schritte zeigt, ist nicht gelesen.
- **Stellungnahmen: offen.** Der Stand „Stellungnahme zur Petition" steht
  bei 3 von 25; was er heißt und ob die Stellungnahme auf der Seite steht,
  ist nicht gelesen.
- **Erledigung: teils.** Der Stand nennt die Art: „Kenntnisnahme
  Ausschuss - enderledigt" 17, „Weitere Bearbeitung durch ein
  Regierungsmitglied" 3, „keine Angelegenheit im Wirkungsbereiches des
  Landes" 2, dazu „Stellungnahme zur Petition" 3; so zählt § 65 Abs. 5 GO
  2015 die Erledigungen auf. Ob das Schreiben an die Einbringenden (Abs. 6)
  oder die Antwort eines Regierungsmitglieds (Abs. 7) veröffentlicht ist,
  ist nicht belegt.
- **Folge: offen.** Der Ausschuss kann einen eigenen Antrag stellen (§ 65
  Abs. 5 lit. e); auf der ersten Seite trägt keine Petition diesen Stand.

**Was der Monitor bräuchte.** Eine Sitzung wie für die Entwürfe Tirols
(`server/utils/laender/tirol.ts`), dann neun Seiten oder einen CSV-Export;
Schlüssel die Kennung `id`; wenige Anfragen am Tag. Vorher die Anfrage an
die Landtagsdirektion: ob Programme die Landtagsevidenz lesen dürfen, und
unter welchen Bedingungen die Liste weiterverwendet werden darf.

### Vorarlberg

Quelle: das Landtagsinformationssystem, `suche.vorarlberg.at/VLR/vlr_gov.nsf`.

- **Liste (bestätigt).** Eine Anfrage ohne Sitzung führt alle: „Insgesamt
  gefunden: 86 Dokumente"; je Jahr 2010 bis 2026: 2, 2, 3, 3, 6, 6, 1, 7,
  6, 5, 3, 11, 3, 6, 4, 4, 4. Darunter 83 verschiedene (drei von 1980 und
  1984 doppelt); zwei Zeilen bündeln mehrere Petitionen (2015 sechs, 2018
  vier), zusammen also rund 91. Vollständig nach den Registernummern
  28.01.NN in den Dateinamen: XXX. Periode 01 bis 25, XXXI. 01 bis 30; in
  der XXIX. fehlen 6 von 19, von 2004 bis 2009 steht ein Dokument dort, und
  eine Petition von 2009, die der Antrag 15/2011 nennt, hat keine Seite.
  Seit 2025 heißen sechs PDFs „Schwärzung"; die Regierungsvorlage 93/2025
  sieht für Petitionen eine Veröffentlichung unter Schutz der Personendaten
  vor (§ 3b L-DSG). Ob die Schwärzungen daher rühren, ist nicht belegt.
- **Eingebracht von: teils.** Das Feld „Person(en)" nennt auf 50 der 86
  Seiten genau einen Namen: auf jeder von 2016 bis 2024, auf keiner davor,
  2025 auf 3 von 4, 2026 auf 1 von 4. Gegen die Mitglieder des Landtags
  gehalten (die Titel in den 33 Protokollen der XXX. und XXXI. Periode, die
  heutige Liste für die XXXII.): 2 Mitglieder zur Zeit der Petition, 48
  nicht. Welche Rolle die Person hat, Einbringer, Erstunterzeichner oder
  Kontakt, sagt die Seite nicht. Organisationen nennt nur der Titel.
- **Unterstützungen: nein.** Kein Feld; keiner der 86 Titel nennt eine
  Zahl. Die Geschäftsordnung spricht nur von „Unterzeichner bzw. …
  Erstunterzeichner" (§ 13 Abs. 4).
- **Verlauf: teils** (bis dahin „ja", an zwei Seiten gelesen). „Eingelangt
  in der Landtagsdirektion" auf allen 86; die „Anhörung des erweiterten
  Präsidiums" (§ 13 Abs. 3 GO) auf 44 der 53 Seiten seit 2017 und auf einer
  davor, 44 von 45 binnen 92 Tagen (Median 23). „Weitergeleitet", ohne
  Empfänger, auf 11; „Zugewiesen im Landtag" auf 3 (1979, 1984), „Behandelt
  im Landtag" auf 2 (1980, 1996).
- **Stellungnahmen: nein.** Keine der 86 Seiten trägt eine, und das System
  hat kein Feld dafür. Abgegeben werden sie: Im Landtag hieß es 2016, die
  „Aufforderung an die Landesregierung zur Abgabe einer akkordierten
  Stellungnahme … machen wir in der Praxis auch immer"; der
  Rechenschaftsbericht 2025 (71/2026) nennt „5 Stellungnahmen zu
  eingereichten Petitionen an den Landtag koordiniert". Veröffentlicht ist
  ein einziges Schreiben des Landes zu einer Petition, die „Beantwortung
  der gegenständlichen Petition vom 18.01.2012" (28.01.05/2011), als Bild
  ohne Text in Anlage 2 der Anfragebeantwortung 29.01.435 (2018).
- **Erledigung: nein.** Keine der 86 Seiten nennt, wie eine Petition
  endete, außer einer von 1980 („Angenommen"). „Der Präsident hat dem
  Unterzeichner bzw. dem Erstunterzeichner längstens drei Monate nach
  Überreichung der Petition mitzuteilen, welche Behandlung diese im Landtag
  erfahren hat" (§ 13 Abs. 4 GO); im Landtag hieß es 2016, „keine
  inhaltliche Antwortpflicht" sei vorgesehen, und die „formale Erledigung"
  gehe auf Wunsch allen Fraktionen zu. Unter den 66 weiteren Dokumenten ist
  außer dem Schreiben von 2012 (oben) keine Antwort, und die 33 Protokolle (13.05.2015 bis
  13.04.2023, alle gelesen) berichten keine. Protokolle nach dem 07.06.2023
  führt das System nicht.
- **Folge: nein.** Keine Seite einer Petition ist mit einem anderen
  Dokument verknüpft, in keiner Richtung. Acht Selbstständige Anträge
  greifen eine Petition im Text auf: zwei angenommen (15/2011; 63/2021 nur
  in geänderter Fassung), vier abgelehnt (8/2020, 72/2020, 87/2020,
  107/2018), zwei ohne Beschluss. Zweimal wurde ein paralleler Antrag des
  Ausschusses zum selben Thema angenommen, einmal die Forderung einer
  Petition ohne Bezug im Antrag; den stellt erst ein Bericht des
  Landes-Rechnungshofs her (102/2023).

### Wo anfangen

1. **Oberösterreich.** Die meisten Fälle (50 bis 110 Petitionen im Jahr),
   eine Liste, eine dauerhafte Seite je Petition, die Beantwortung
   verknüpft, darin Sitzungen, Abstimmung, Ergebnis und Stellungnahme, seit
   Mai 2023 als Schreiben; der Monitor liest den Host schon. Erster Schritt: die zwei Listen der XXIX. und XXVIII.
   Periode (sechs Anfragen), verknüpft über +5000, mit Link auf jede
   Beantwortung. Vorher: ob die Nutzungsbedingungen des Landes das
   Informationssystem einschließen, und ein Filter für die Namen im Titel.
2. **Tirol.** Eine vollständige Liste mit der Zahl der Zustimmungen und der
   Art der Erledigung, rund 25 im Jahr, auf einem Host, den der Monitor
   liest. Erster Schritt: die Anfrage an die Landtagsdirektion, die das
   Lesen der Entwürfe ohnehin braucht (`robots.txt`), dazu die
   Weiterverwendung.
3. **Burgenland.** Eine Seite je Petition mit Feldern, Antwort und
   Stellungnahme als Anhang; wenige Fälle (55 seit 2020). Erster Schritt:
   die Landtagsdirektion nach der Weiterverwendung fragen.
4. **Niederösterreich.** Saubere Adressen und ein datierter Verlauf, 51
   Fälle seit 2015; das Impressum verlangt für jede Weiterverwendung eine
   schriftliche Genehmigung. Erster Schritt: sie erbitten.
5. **Vorarlberg.** Wenige Fälle (vier bis sechs im Jahr), das Einlangen
   und die Anhörung im erweiterten Präsidium; keine Antwort, keine
   Stellungnahme, kein Ergebnis. **Salzburg** erst, wenn seine `robots.txt`
   wieder antwortet (25 Fälle in neun Jahren).
6. **Nicht bauen:** die Steiermark (nicht öffentlich behandelt, beantwortet
   nur an die Einbringenden) und Kärnten (kein Register, die `robots.txt`
   schließt Programme aus).
7. **EU.** Die Stellungnahmen zu einer Bürgerinitiative über eine Abfrage
   im Cellar: billig, etwa ein Fall im Jahr. Für die Petition an das
   Parlament gibt es keinen Weg.

### Lizenz (ergänzt)

- **Burgenland,** `www.bgld-landtag.at/impressum/`: nur „Für den Inhalt
  verantwortlich: Burgenländischer Landtag"; zur Weiterverwendung nichts.
- **Niederösterreich,** `noe-landtag.gv.at/impressum`: „Jede Nutzung bzw.
  Weiterverwendung von Inhalten (dies gilt insbesondere für Texte, Bilder,
  Grafiken und Programmcode) außerhalb der Internetseiten des Landes
  Niederösterreich und die Übernahme in andere Medien bedarf ausnahmslos
  der schriftlichen Genehmigung des Medieninhabers."
- **Kärnten:** heute nicht gelesen (`robots.txt`); am 15.11.2026 sagte das
  Impressum dasselbe wie das Niederösterreichs.
- **Oberösterreich:** die Nutzungsbedingungen unverändert (Abschnitt 2);
  ob sie das Informationssystem einschließen, sagt die Seite weiter nicht.
- **Salzburg:** unverändert; das Portal nennt keine eigenen Bedingungen.
- **Steiermark,** Impressum (`www.verwaltung.steiermark.at`): „Alle Inhalte
  auf dieser Webseite sind urheberrechtlich geschützt. … Jede Nutzung,
  insbesondere die Speicherung in Datenbanken … ohne Zustimmung … ist
  untersagt."
- **Tirol,** `www.tirol.gv.at/impressum/`: „Wenn Sie Informationsdienste
  dieser Webseite für andere Zwecke als zu ihrer persönlichen Information
  verwenden wollen, müssen Sie zuvor einen Antrag nach dem Tiroler
  Informationsweiterverwendungsgesetz stellen. Das bloße Verlinken auf
  Inhalte dieser Webseite steht grundsätzlich jedermann frei". Die
  Landtagsevidenz nennt das Impressum nicht unter den Seiten, für die es
  gilt.
- **Vorarlberg:** nichts zu Texten gefunden; die PDFs des
  Landtagsinformationssystems liefert ein Dritter aus.
- **Offene Schnittstelle des Europäischen Parlaments:** ihre Beschreibung
  nennt „CC BY 4.0 - Attribution 4.0 International", höchstens 500 Anfragen
  in fünf Minuten, `Crawl-delay: 2`.
- **Seiten der Bürgerinitiative,** rechtlicher Hinweis der EU: „Unless
  otherwise indicated …, content owned by the EU on this website is
  licensed under the Creative Commons Attribution 4.0 International (CC BY
  4.0) licence."

### Nicht geprüft

- Gesperrt, daher nicht gelesen: Kärnten nach der `robots.txt`; das Portal
  und das Register Salzburgs; die Seite einer Tiroler Petition; die
  Plattform und das Dokumentensystem der Steiermark.
- Vorarlberg: die Protokolle nach dem 07.06.2023 (nicht im System), die
  Mitgliederliste aller Perioden (unter `/documents/`, von der
  `robots.txt` gesperrt), der Antrag 96/2013 (ein Netzfehler).
- Niederösterreich: Eingaben ohne das Wort „Eingabe" im Titel (Lücken der
  Nummern in der XV., XVI. und XVIII. Periode). Burgenland: die Seiten der
  XIX. bis XXI. Periode; die Gegenstände 22-37 und 22-190.
- Oberösterreich: die XXVIII. Periode; die Schreiben vor Mai 2023 (nicht
  online); zwei Anhänge von 13368/2025 (zusammen 56 MB).
- EU: der Ausschuss der Regionen, 11 der 14 Folgeseiten, das Portal des
  Parlaments.

## 5. Das Recht der Landtage, nachgelesen

**11.12.2026.** Anlass: `/wege` bekommt unter „Länder" eine Tabelle
„Anliegen" mit den Stationen Eingebracht · Ausschuss · Landtag, für die
Petition an den Landtag und das Volksbegehren. Jede Zelle sollte das Recht
belegen, nicht eine Vermutung. Die Abschnitte 2 bis 4 sagen, wo Petitionen
stehen und wie sie veröffentlicht werden, aber nicht, ob ein Ausschuss sie
behandelt, ob der Landtag es muss und ob man sich dabei beteiligen kann.

**Methode.** Nur das konsolidierte Landesrecht im RIS, über die offene
Schnittstelle (`Applikation=LrKons`, Fassung vom 11.12.2026), und die
Dokumente, auf die sie verweist: die Geschäftsordnungen der acht Landtage,
die Volksrechtegesetze und die Landesverfassungen. 151 Abfragen, höchstens
eine je Sekunde. Keine Seite eines Landes oder Landtags wurde abgefragt; die
Praxis ist damit nicht geprüft, nur das Recht.

### Petition an den Landtag

| Land | Wer einbringt | Ausschuss | Beteiligung im Ausschuss | Landtag |
|---|---|---|---|---|
| Burgenland | jede Person (GO § 34) | immer: „an den Petitionsausschuß zu verweisen" (§ 34 Abs. 1) | keine gefunden; gehört wird nur, wer einbringt (Abs. 4) | teils: „schriftlich zu beantworten oder hierüber dem Landtag zu berichten" (Abs. 5) |
| Kärnten | **nur über ein Mitglied** des Landtags oder der Landesregierung (K-LTGO § 26 Abs. 1) | immer (§ 26 Abs. 2) | keine gefunden | teils: mit Bericht des Ausschusses (§ 38 Abs. 5); keine Frist gefunden |
| Niederösterreich | jede Person (LGO 2001 § 41) | immer (§ 41 Abs. 1) | keine gefunden | teils: „Der Ausschuss entscheidet, ob ein Bericht an den Landtag zu erstatten ist" (§ 41 Abs. 2) |
| Oberösterreich | jede Person (Art. 64 Abs. 1) | immer, wenn schriftlich und Landessache (Oö. LGO 2009 § 25 Abs. 13) | keine gefunden | teils: nur auf Antrag des Ausschusses (Offen, 8.) |
| Salzburg | jede Person; **behandelt nur, wenn ein Mitglied sie unterstützt** (L-GOG § 83 Abs. 1) | immer (§ 83 Abs. 3) | **Unterstützung im Internet**, „längstens bis zum Ende der Behandlung der Petition im Ausschuss für Petitionen" (§ 83a) | immer: „Beschlussfassung im Landtag hat innerhalb von drei Monaten … zu erfolgen" (§ 83 Abs. 3) |
| Steiermark | jede Person (Art. 76) | immer (GeoLT § 32 Abs. 1) | nicht gezählt: die digitale Unterstützung (§ 32) ist im Gesetz nicht an den Ausschuss gebunden | nie für die einzelne Petition: „ohne Befassung des Landtages" (§ 16 Abs. 3 Z 1); jährlich ein Bericht (§ 32 Abs. 4) |
| Tirol | jede Person (Art. 12 TLO) | immer (GO 2015 § 19 Abs. 5a, § 65) | **Unterstützung im Internet** „von jeder Person … bis zum Ende der Behandlung … im Ausschuss" (§ 30a Abs. 3) | teils: nur wenn der Ausschuss sie mit Bericht und Antrag vorlegt (§ 65 Abs. 5); jährlich ein Bericht (Abs. 8) |
| Vorarlberg | „Alle Bürgerinnen und Bürger" (GO § 13 Abs. 1) | teils: „Er kann Petitionen dem … Ausschuss zuweisen" (§ 13 Abs. 3) | keine gefunden | teils: Beratungsgegenstand (§ 10 Abs. 1 lit. k), keine Pflicht zur Entscheidung; mitzuteilen, „welche Behandlung diese im Landtag erfahren hat" (§ 13 Abs. 4) |

Wien fehlt: Die einzige geregelte Petition geht an den Gemeinderat
(Abschnitt 3).

Eine **Stellungnahme** der Öffentlichkeit zu einer Petition sieht kein
Land vor (jeder Paragraph über Petitionen gelesen, jede Geschäftsordnung
nach „Begutachtung" durchsucht; nach „Stellungnahme" nicht in jeder).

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
- **Begutachtung im Ausschuss: in zwei Ländern möglich.** Kärnten: „Gesetzes-
  vorschläge aufgrund von Volksbegehren können vom zuständigen Ausschuss
  einem Begutachtungsverfahren unterzogen werden" (K-LTGO § 18a Abs. 1;
  Art. 33 Abs. 2, 3 K-LVG, Stellungnahme von „jede Person");
  Oberösterreich, wenn der Ausschuss es beschließt (Art. 58 Abs. 2, 3 Oö.
  L-VG, Landesbürgerinnen und Landesbürger). Ausdrücklich nicht im
  Burgenland (Bürgerbegutachtungsgesetz § 6 Abs. 2) und in der Steiermark
  (GeoLT § 24 Abs. 1), die sie auf Anträge von Mitgliedern oder Ausschüssen
  beschränken; anderswo nicht gefunden.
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
  GeoLT wie ein Volksbegehren (§§ 16, 18, 20). In Niederösterreich wird
  auch das Volksbegehren von 50 Gemeinden eine Vorlage der Landesregierung
  (Art. 26 Abs. 2).

### Was sich gegenüber den Abschnitten 2 und 3 ändert

- **Tirol:** Die elektronische Zustimmung steht seit 01.07.2025 in der
  Geschäftsordnung (§ 30a Abs. 3), für jede Person; Bürgerinitiativen
  gelten dort als Petitionen (§ 30a Abs. 2). Die Verfassung regelt keine
  Antwort, aber GO § 65 Abs. 6 verpflichtet die Landtagsdirektion, der
  einbringenden Person schriftlich mitzuteilen, wie die Petition erledigt
  wurde, mit den anwesenden Ausschussmitgliedern und ob einstimmig.
- **Salzburg und Kärnten** unterscheiden sich: In Kärnten muss ein Mitglied
  die Petition überreichen, in Salzburg bringt jede Person sie ein, und ein
  Mitglied muss sie unterstützen, damit der Landtag sie behandelt.
- **Oberösterreich:** Abschnitt 4 fand Erledigungen durch ein Schreiben
  („kein Handlungsbedarf"), keinen Schritt im Plenum. Die Geschäftsordnung
  sieht das so vor (Offen, 8.).

Was daraus auf `/wege` steht: `docs/decisions/routes.md`, „The Länder have
Anliegen too"; die Belege je Zelle im Kommentar der Zeilen in
`app/utils/wege.ts` (`LAENDER_ANLIEGEN_MATRIX`, `landes-volksbegehren`).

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
   und `jahr`) und ob sie Petition und Beantwortung verknüpft. Beantwortet
   am 04.12.2026: eine eigene Seite ohne Sitzung, die beide verknüpft
   (Abschnitt 4).
2. Die Einzelseite in Burgenland (XPages-Rückmeldung). Beantwortet am
   04.12.2026: für die XXII. und XXIII. Periode eine Adresse je Petition
   (Abschnitt 4).
3. Ob Antworten in Vorarlberg als eigenes Dokument im LIS stehen. Am
   04.12.2026 keine gefunden; ein Fehlen ist nicht belegt (Abschnitt 4).
4. Ob das Informationssystem Oberösterreichs unter die Nutzungsbedingungen
   des Landes fällt; die Weiterverwendung in Vorarlberg und Burgenland.
5. Wie viele Petitionen an das Europäische Parlament Österreich betreffen.
6. Ob es in Wien einen Petitionsweg zum Landtag gibt. Beantwortet am
   04.12.2026: das Wiener Landesrecht regelt keinen (Abschnitt 3).
7. Wo Salzburg Eingaben an den Landtag veröffentlicht (§ 83a
   Landtags-Geschäftsordnungsgesetz). Beantwortet am 04.12.2026: im
   Petitionsportal des Landes (Abschnitt 3). Offen bleibt, ob das Land
   Programme zulässt und die Weiterverwendung erlaubt.
8. Ob der Petitionsausschuss in Oberösterreich dem Landtag einen Antrag
   schuldet. Beantwortet am 11.12.2026: nein. Oö. LGO 2009 § 24 Abs. 5 Z 3
   lässt Abs. 1 („einen Antrag gemäß § 22 Abs. 2 Z 3 zu stellen") für
   Petitionen nur sinngemäß gelten; § 59 regelt den Petitionsausschuss
   eigens: Er kann „von der Verhandlung sogleich Abstand … nehmen", die
   Petition an die Landesregierung weiterleiten oder in andere Beratungen
   einbeziehen (Abs. 1), und das abschließende Schreiben an die
   Einschreiterin oder den Einschreiter bedarf eines Beschlusses des
   Ausschusses, mit dem Stimmverhalten der Fraktionen (Abs. 3). Müsste jede
   Petition mit einem Antrag ins Plenum, liefen diese Erledigungen leer; die
   besondere Regel geht vor. Dagegen spricht nur, dass § 24 Abs. 3 und 6
   die Antragspflicht für andere Gegenstände ausdrücklich aufheben, für
   Petitionen nicht. Die Praxis folgt § 59: 161 Erledigungen durch ein
   Schreiben, keine im Plenum (Abschnitt 4). Ins Plenum kommt eine Petition
   nur, wenn der Ausschuss einen Antrag stellt oder eine Frist verstreicht,
   die der Landtag ihm setzt (§ 25 Abs. 4); auf `/wege` steht „nur in
   manchen Fällen".
9. Ob ein Volksbegehren in Niederösterreich in Begutachtung geht.
   Gelesen am 11.12.2026, nicht belegt. Dafür spricht der Wortlaut: Art. 25
   Abs. 1 NÖ LV verlangt sie für „Vorlagen der Landesregierung, die
   Gesetzesvorschläge zum Gegenstand haben", und ein Volksbegehren ist dem
   Landtag „als Vorlage der Landesregierung" vorzulegen (Art. 26 Abs. 2).
   Dagegen der Zweck: Die Landesregierung legt das Volksbegehren nur „samt
   Begründung und etwaigen Unterlagen … binnen 8 Wochen" vor (NÖ VVVG
   § 24 Abs. 1) und kann seinen Text nicht ändern, also nichts aus einer
   Begutachtung aufnehmen; als „einfache Anregung" (Art. 26 Abs. 1) ist es
   gar kein Gesetzesvorschlag. Art. 25 Abs. 4 gibt kein Recht auf die
   Begutachtung, und ihr Fehlen ändert nichts am Beschluss des Landtags.
   Wahrscheinlich daher keine; belegen ließe es nur die Liste der
   Begutachtungen des Landes während eines Volksbegehrens. Für `/wege`
   ändert es nichts: Die Begutachtung eines Volksbegehrens ist dort schon
   „in manchen Fällen möglich", wegen Kärnten und Oberösterreich.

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
- RIS, konsolidiertes Landesrecht über die offene Schnittstelle, Fassung
  vom 11.12.2026 (Abschnitt 5): die Geschäftsordnungen der Landtage
  (Burgenland, K-LTGO, NÖ LGO 2001, Oö. LGO 2009, Salzburger L-GOG, GeoLT,
  Tiroler GO 2015, Vorarlberger GO, Wiener GO), die Landesverfassungen,
  das Oö. Bürgerinnen- und Bürgerrechtegesetz, das Burgenländische
  Bürgerbegutachtungsgesetz, das K-VbegG 2023, das NÖ VVVG und das
  Salzburger VAVBG.
