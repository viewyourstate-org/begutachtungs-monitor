# Vier Verfahren außerhalb der fünf Stationen

**Stand 14.11.2026, zusammengefasst 26.12.2026.** Verfolgt werden die
Petitionen, Bürgerinitiativen und Volksbegehren im Nationalrat (1 und 2,
`docs/decisions/anliegen.md`). Nicht verfolgt werden die Verordnungen der
Regulierungsbehörden (3) und die Verordnungen ohne Begutachtung (4); hier
steht, warum. Was für jeden Weg gelten muss, bevor er verfolgt wird:
`docs/decisions/routes.md`.

„Nicht belegt" heißt: nicht gelesen oder nicht gefunden. „Nicht geprüft"
heißt: nicht nachgesehen. Wo eine Quelle Privatpersonen nennt, steht hier
nur, dass sie es tut.

## 1. Petitionen und Bürgerinitiativen im Nationalrat

Die Notiz empfahl, nur zu verlinken. Entschieden wurde am 14.11.2026 das
Gegenteil: Der Ertrag liegt nicht im einzelnen Gegenstand, sondern darin,
dass eine Stelle alles zeigt, wozu man sich äußern kann.

### Lizenz

Das Parlament führt je einen eigenen Datensatz „Petitionen" und
„Bürgerinitiativen"
(`parlament.gv.at/recherchieren/open-data/daten-und-lizenz/petitionen/index.html`,
`…/buergerinitiativen/index.html`). „Erlaubte Nutzung und Lizenzierung"
lautet für beide gleich, hier für Petitionen:

> „Bei Petitionen sind die Ergebnislisten der Filter und der API als Open
> Data unter der Lizenz CC BY 4.0 zur Verwendung freigegeben. Darüber hinaus
> sind bei Petitionen die Dokumente selbst freie Werke und somit ohne
> Lizenzierung frei nutzbar. Die Informationen auf den Geschichtsseiten der
> Petitionen können unter der Lizenz CC BY 4.0 verwendet werden.
> Der Bereich der Stellungnahmen in den Geschichtsseiten und sämtliche
> Informationen zu Stellungnahmen fallen weder unter die angeführte freie
> Nutzung noch unter die Lizenzierung, sondern sind ausdrücklich davon
> ausgeschlossen. Diese Daten können aus Gründen des Datenschutzes und des
> Schutzes von Urheber- und Persönlichkeitsrechten nicht zur
> Weiterverwendung freigegeben werden."

Die Einräumung deckt also Liste, Geschichtsseite (Verlauf, Status, Bezüge)
und Dokumente. Was der Ausschluss hier trifft:

| Angabe | Wo sie steht | Lesart |
|---|---|---|
| Stellungnahmen: Text, Einsender, Datum | Liste 142 (`BEZUG_ITYP` `PET`, `BI`), Bereich „Stellungnahmen" der Geschichtsseite | ausgeschlossen, wie bei der Regierungsvorlage |
| Zahl der Stellungnahmen je Gegenstand | Spalte der Liste 143 („Aktuelle Beteiligungen"), deren Ergebnisliste unter CC BY steht | **widersprüchlich**: Die Seite der Liste 143 gibt die Ergebnisliste frei und verweist für „die erlaubte Nutzung … der jeweiligen Verhandlungsgegenstände" auf deren Beschreibung, und die schließt „sämtliche Informationen zu Stellungnahmen" aus. Behandelt wie bei der Vorlage |
| Zahl der Unterstützungen | Spalte der Liste 143; `count` der Liste 305 | **vom Ausschluss nicht genannt**, und sie steht in einer freigegebenen Ergebnisliste. Unsere Lesart, nicht die des Parlaments |
| Namen der Unterstützenden | Liste 305: Name, PLZ, Ort je Zeile | personenbezogen; nie zu lesen, gleich was die Lizenz sagt |
| Erstunterzeichnerin oder Erstunterzeichner einer Bürgerinitiative | `content.names[]` der Geschichtsseite | von der Lizenz gedeckt, trotzdem nicht zu nennen: eine Privatperson |
| Überreichende Abgeordnete einer Petition | `content.names[]`, Liste 101 `PAD_INTERN`, `FRAK_CODE` | gedeckt; Mandatare in ihrer Funktion |

### Fälle

Liste 101, `ITYP` `PET` und `BI`, am 14.11.2026:

| GP | Petitionen | Bürgerinitiativen |
|---|---|---|
| XXV (2013–2017) | 111 | 121 |
| XXVI (2017–2019) | 30 | 67 |
| XXVII (2019–2024) | 148 | 74 |
| XXVIII (seit 24.10.2024) | 29 | 36 |

Von den 65 Gegenständen der XXVIII. GP waren 44 offen, 32 in Verhandlung.
21 waren mit Kenntnisnahme im Ausschuss und im Plenum erledigt, 4 erst im
Ausschuss, 8 einem Fachausschuss zugewiesen.

- **Was ein Fachausschuss mit einem zugewiesenen Gegenstand macht** (59 der
  XXVI. und XXVII. GP, gemessen am 15.11.2026): Bei 34 steht kein Eintrag
  dieses Ausschusses im Verlauf, 15 enden in seinem „Bericht N d.B.", 10
  wurden zuletzt vertagt.
- **Übernommene Bürgerinitiativen:** 37, 17 und 18 gingen am Ende der XXV.,
  XXVI. und XXVII. GP in die nächste über, darunter solche, die noch in
  einem Fachausschuss lagen. Eine Petition wird nie übernommen.

Warum der Ausschuss etwas zur Kenntnis nimmt und was aus dem Anliegen wurde,
steht in keinem Datensatz: Der Verlauf nennt Antrag und Abstimmung, und
nichts verknüpft ein späteres Gesetz mit einer Petition.

## 2. Volksbegehren

Verfolgt für ihre Zeit im Nationalrat. Alles dazu: `volksbegehren.md`, zur
Zeit davor `volksbegehren-eintragung.md`.

## 3. Verordnungen der Regulierungsbehörden

Die Begutachtung ist Pflicht: E-ControlG § 36 Abs. 3, FMABG § 22 Abs. 3a,
TKG 2021 § 206 (`wege-zu-einer-rechtsnorm.md`). Sie läuft auf den Seiten der
Behörden, nicht im RIS.

**Empfehlung: nur verlinken.** Keine der drei Seiten ist eine
maschinenlesbare Quelle mit geklärter Weiterverwendung, und ein Ausleser für
Webseiten braucht Pflege bei jeder Umstellung. Auch die Links sind nicht
gesetzt: Die Zeile auf `/wege` nennt die drei Behörden ohne Adresse.

### Fälle

Kundgemachte Verordnungen in BGBl. II nach erlassender Stelle (RIS
`BgblAuth`, Feld `Typ` „Verordnung", Stelle aus `Einbringer`/`Organ`):

| Jahr | Verordnungen in Teil II | FMA | E-Control (Vorstand, Regulierungskommission) | RTR, TKK, KommAustria | zusammen |
|---|---|---|---|---|---|
| 2024 | 396 | 15 | 12 | 3 | 30 |
| 2025 | 313 | 15 | 9 | 3 | 27 |
| 2026 bis 14.11. | 307 | 14 | 14 | 4 | 32 |

Nicht gezählt ist, was eine Behörde „in anderer geeigneter Weise"
kundmacht (E-ControlG § 36 Abs. 3). Weitere Stellen mit eigenen Verordnungen
in Teil II, deren Begutachtung nicht geprüft wurde: Oesterreichische
Nationalbank, Abschlussprüferaufsichtsbehörde, die Vorstände von Post,
Postbus und Telekom Austria, Rechnungshof, Verwaltungsgerichtshof.

### Je Behörde (abgefragt am 14.11.2026)

| | E-Control | RTR | FMA |
|---|---|---|---|
| Seite | `e-control.at/bereich-recht/aktuelle-begutachtungsentwuerfe` | je Konsultation eine Seite unter `rtr.at/TKP/aktuelles/veroeffentlichungen/veroeffentlichungen/konsultationen/` (Medien: `rtr.at/medien/…/Konsultationen/`) | **nicht belegt** |
| Form | eine HTML-Seite mit allen laufenden und jüngst beendeten Verfahren (17 Einträge: 12 Verordnungsentwürfe, 5 andere Konsultationen) | Seite mit den Feldern „Bereich", „Datum", „Kategorie" und einem Verweis auf die Seite der Stellungnahmen; Entwurf und Erläuterungen als PDF | — |
| Für ein Programm lesbar | nur als Fließtext. Die Frist steht im Satz, in mindestens drei Schreibweisen („bis spätestens 25. November 2026", „bis zum 16.09.2026", „konnten bis 29. Mai 2026 eingebracht werden"). Kein Veröffentlichungsdatum, kein Feed; Einträge verschwinden von der Seite | teils. Die Sitemap nennt 488 deutsche Seiten unter „konsultationen", aber `lastmod` ist kein Veröffentlichungsdatum. Die Kategorie mischt Verordnungen mit Frequenzvergaben, Marktanalysen und Budgetkonsultationen. Kein Feed gefunden | **nein**: Startseite und `sitemap.xml` antworten Programmen mit HTTP 403; nur `robots.txt` ist lesbar |
| Stellungnahmen | „nach Ablauf der Frist auf der Website der E-Control veröffentlicht", als eine ZIP- oder PDF-Datei je Verfahren; Einbringung per E-Mail mit Geschäftszahl | eigene Seite mit der Liste der Einsender und den „zur Veröffentlichung freigegebenen" Stellungnahmen als einzelne PDF; Einbringung per E-Mail oder Post | laut FMABG § 22 Abs. 3a zu veröffentlichen; auf der Seite nicht belegt |
| Bedingungen der Seite | Impressum (`e-control.at/econtrol/links/impressum`): Haftungsausschluss, „Copyright 2026 © E-Control"; **keine Aussage zur Weiterverwendung** | Impressum (`rtr.at/rtr/footer/impressum.de.html`): „Alle Rechte … sind der RTR-GmbH vorbehalten. Kein Teil dieser Seiten darf … ohne schriftliche Genehmigung der RTR-GmbH reproduziert oder unter Verwendung elektronischer Systeme gespeichert, bearbeitet, vervielfältigt, verbreitet oder zur Verfügung gestellt werden." Das Open-Data-Angebot (`rtr.at/rtr/service/opendata/OpenData.de.html`) nennt Marktdaten, keine Konsultationen; das Portal selbst nicht geöffnet | nicht belegt |
| `robots.txt` | sperrt Suche und Anmeldung, nicht die Inhalte | keine Sperre für allgemeine Programme | zwei gesperrte Pfade eines Plugins, darunter `csvexport.php` |

Ob ein Verordnungsentwurf einer Behörde als amtliches Werk nach § 7 UrhG
frei ist, wurde nicht beurteilt; das ist eine Rechtsfrage, keine Messung.

Zwei Verfahren, an denen man die Kette nachlesen kann:

- **RTR:** KEM-V 2026 (`…/konsultationen/konsultation-kem-v-2026.de.html`),
  veröffentlicht 24.07.2026, Frist bis 24.09.2026, sechs Dateien; Seite der
  Stellungnahmen vom 01.10.2026 mit zwölf Einsendern, darunter eine
  Einzelperson mit Namen. Bis 14.11.2026 nicht in BGBl. II.
- **E-Control:** Betriebsmittelanzeigeverordnung, Frist bis 16.09.2026,
  kundgemacht am 14.10.2026 als BGBl. II Nr. 301/2026.

### Was sich nicht zeigen ließe

- **FMA:** nichts. Die Seite lässt kein Programm ein; das wurde nicht
  umgangen.
- **RTR:** nichts ohne schriftliche Genehmigung.
- **E-Control:** die Frist nur aus einem Satz gelesen, nicht aus einem Feld.
  Eine falsch gelesene Frist ist der teuerste Fehler für eine Seite, die
  sagt „hier können Sie noch etwas tun".
- **Überall:** was sich zwischen Entwurf und Verordnung geändert hat (nur
  PDF, keine Textgegenüberstellung, die Verknüpfung zur Kundmachung nur über
  den Titel) und wie viele Stellung genommen haben, ohne Dateien zu öffnen,
  die Einzelpersonen nennen.

## 4. Verordnungen ohne Begutachtung

**Entschieden: nicht verfolgen.** Es fehlt ein Zeuge dafür, dass es keine
Begutachtung gab, und den gibt es in keiner Quelle. Das ist keine Frage der
Zuordnung: Die ist gut genug.

Gemessen am 14.11.2026 mit der ausgelieferten Regel (`joinDraftToBgbl`,
`server/utils/ris/bgblJoin.ts`) über alle Entwürfe des RIS (`Begut`, 4.612
Datensätze) und alle Kundmachungen vom 01.11.2023 bis 14.11.2026 (2.298,
davon 1.217 in Teil II).

### Vom Entwurf zur Kundmachung

Verordnungsentwürfe mit Fristende ab 01.01.2024:

| Fristende liegt zurück | gefunden |
|---|---|
| bis 180 Tage | 39 von 62 |
| 181 bis 365 Tage | 41 von 47 |
| über ein Jahr | 180 von 195 (92,3 %) |
| **alle** | **260 von 304 (85,5 %)** |

Mehr als die Hälfte der 44 Fehlenden sind jung, nicht verloren (Median
Frist → Kundmachung 57 Tage, p90 179). Die 15, deren Frist über ein Jahr
zurückliegt, wurden einzeln gegen die Titel aller Kundmachungen gehalten:
7 waren kundgemacht und nicht zugeordnet, 3 wahrscheinlich (am Titel
beurteilt, nicht am Text), zu 5 gibt es keine Kundmachung mit ähnlichem
Titel. Drei der sieben findet die Regel seit einer Korrektur vom selben Tag
(263 von 304). Unter den Entwürfen, die Verordnung wurden, findet sie rund
95 %. Die 85 % sind also keine Fehlerquote.

### Von der Kundmachung zum Entwurf

Der Satz „ohne Begutachtung" geht diesen Weg. Jahrgang 2025 von BGBl. II:

| | Verordnungen 2025 |
|---|---|
| alle | 313 |
| mit zugeordnetem Entwurf im RIS | 75 (24 %) |
| ohne | 238 |
| … davon von Ministerien und Bundeskanzleramt | 203 |
| … davon FMA, E-Control, RTR/TKK | 27 |
| … davon andere Stellen | 8 |

Die Masse der 238 sind wiederkehrende Akte: Satzungen von
Kollektivverträgen, Mindestlohn- und Heimarbeitstarife, Nachträge zum
Arzneibuch, Valorisierungen, Section-Control-Strecken.

Damit „kein Entwurf existierte" belegt wäre, müsste dreierlei feststehen:

1. **Die Zuordnung übersieht keinen Entwurf.** Sie übersieht etwa 5 %; das
   wären rund vier der 238 Zeilen. Daran scheitert es nicht.
2. **Das RIS hält jeden Verordnungsentwurf, den ein Ministerium aussendet.**
   Bei Gesetzen ist das Parlament die zweite Quelle, und dort fehlten dem
   RIS 12 von 350 Ministerialentwürfen der XXVII. GP. Für Verordnungen gibt
   es keine zweite Quelle, an der sich das messen ließe.
3. **Es gab keine Begutachtung außerhalb des RIS.** Die Regulierungsbehörden
   begutachten auf eigener Seite; die Kammern haben ein Begutachtungsrecht
   ohne Veröffentlichung (§ 93 Abs. 2 AKG, § 10 WKG). Eine Kundmachung in
   BGBl. II trägt kein Feld, das eine Begutachtung nennt oder verneint, und
   es gibt weder Erläuterungen noch einen Ausschussbericht dazu.

Die Bedingungen 2 und 3 gelten für jede einzelne Verordnung, also gibt es
auch keine Teilmenge, in der das Fehlen belegbar wäre. Belegbar ist nur „Zu
dieser Verordnung führt das RIS keinen Begutachtungsentwurf". Als Zahl
stünde das als „76 % ohne Entwurf" da, zumeist über Tarife und Jahreswerte,
bei denen niemand eine Begutachtung erwartet: ein Vorwurf auf einer Aussage,
die der Leser weiter versteht, als sie trägt.

## Offen

- Ob das Parlament die Zahl der Unterstützungen als von der Lizenz gedeckt
  ansieht, und ob die Zahl der Stellungnahmen als Spalte der Liste 143 unter
  den Ausschluss fällt. Beides klärt nur eine Anfrage.
- Rechtsgrundlage der elektronischen Unterstützung: Belegt ist nur das
  Formular („… dient der Abbildung der politischen Interessenlage und hat
  für die Beratungen im Nationalrat informativen Charakter."), keine Norm.
- Ob die Stellungnahmen, die der Ausschuss selbst einholt, in Liste 142
  stehen und wie sie dort gekennzeichnet sind.
- FMA: Seite, Form, Bedingungen, Zahl der Verfahren. Nur von Hand im Browser
  zu lesen.
- RTR: ob das Open-Data-Portal Konsultationen führt; ob die KommAustria
  eigene Begutachtungen auf der Medien-Seite der RTR veröffentlicht.
- E-Control: ob beendete Verfahren archiviert werden
  (`/bereich-recht/verordnungen`, nicht gelesen).
- Ob das RIS jeden Verordnungsentwurf der Ministerien führt: nicht messbar;
  eine Anfrage an das Bundeskanzleramt wäre der einzige Weg.

## Quellen

Alles abgefragt am 14.11.2026.

- **Parlament:** „Daten und Lizenz"
  (parlament.gv.at/recherchieren/open-data/daten-und-lizenz/index.html) mit
  den Datensatzseiten `petitionen`, `buergerinitiativen`, `beteiligungen`;
  Filter-API: Liste 101 (`ITYP` `PET`, `BI`, GP XXV–XXVIII), Liste 143, Liste
  305 (nur `count` und Kopfzeile); Detail-JSON aller 65 Petitionen und
  Bürgerinitiativen der XXVIII. GP.
- **RIS:** `data.bka.gv.at/ris/api/v2.6/Bundesrecht`, `Applikation=Begut` und
  `Applikation=BgblAuth`.
- **Regulierungsbehörden:** die in der Tabelle genannten Seiten, je dazu
  `robots.txt` und `sitemap.xml`.
