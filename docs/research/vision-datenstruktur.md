# Vorschlag für die gemeinsame Datenstruktur

**Stand 25.12.2026. Vorschlag des Begutachtungs-Monitors, keine amtliche
Regel.** Er steht in Kurzform unter
`/vision/aenderungen#vorschlag` (`app/utils/visionDatenstruktur.ts`), und aus
ihm entstehen die Kästchen der Liste („Der Stand bei Bund und Ländern“, `app/utils/visionHaekchen.ts`).

## 1. In Kürze

- **Kein neuer Standard.** Der Vorschlag verwendet die Felder, die das RIS schon
  hat, und ergänzt, was fehlt. Fast jedes hat eine Entsprechung in ELI oder
  ELI‑DL, den europäischen Standards. Nur vier haben keine (Abschnitt 5).
- **Sieben Dokumente, ein gemeinsamer Kopf.** Jedes Dokument beginnt mit
  denselben sieben Angaben. Dazu kommen je Dokument höchstens sechs eigene.
  „Dokument“ meint in diesem Memo die ganze Sache mit ihren Angaben, auch eine
  Stellungnahme oder das Verfahren. Auf der Seite heißt so nur der Text, den
  man öffnet (25.12.2026).
- **Pflicht heißt: Die Angabe steht immer da.** Gibt es etwas nicht, steht
  „keine“. Ein leeres Feld sagt nicht, ob es nichts gibt oder ob es jemand
  vergessen hat.

### Warum das Format allein nicht reicht

Beim Gesetzblatt verwenden alle neun Länder dasselbe Format, das des RIS. Wo
man die Vorlage zum Gesetz findet, steht dort trotzdem auf drei Arten, und zwei
Länder füllen kein Feld aus. Gezählt an allen 585 Landesgesetzen von 01.10.2024
bis 23.12.2026:

| Wie das RIS auf Vorlage oder Antrag verweist | Länder |
|---|---|
| Nummer und Link in eigenen Feldern | Salzburg |
| Link im Feld „Materialien“ | Niederösterreich, Steiermark, Tirol, Wien (dort bei Anträgen zusätzlich in „Initiativantrag“) |
| nur die Nummer, ohne Link | Burgenland, Vorarlberg (dort einmal mit Link) |
| kein Feld ausgefüllt | Kärnten, Oberösterreich (dort steht die Nummer im Text des Gesetzblatts) |

Zwei Gesetze weichen ab: Eines in Niederösterreich verlinkt nur einen
Abänderungsantrag, eines in Salzburg nur den Ausschussbericht. Beim Bund steht
die Nummer der Vorlage, ohne Link. Ein Programm muss jede dieser Arten kennen. Darum legt der Vorschlag nicht nur das Format fest, sondern
auch, **welche Angaben Pflicht sind und in welchem Feld sie stehen**.

## 2. Der Kopf: sieben Angaben in jedem Dokument

| Angabe | Erklärung | Bereits im RIS |
|---|---|---|
| **Adresse** | die feste Adresse des Dokuments (ELI) | nur beim Gesetzblatt |
| **Verfahrensnummer** | dieselbe auf allen Stationen, vergeben von der ersten | nein |
| **Station davor** | die Adresse des Dokuments, auf das dieses folgt, oder „keine“; es können mehrere sein | nur beim Gesetzblatt, je nach Land anders (Abschnitt 1) |
| **Titel** | voller Titel | ja |
| **Stelle** | wer es veröffentlicht, mit Land oder Bund | ja |
| **Tag** | der Tag, an dem die Station beginnt: Versand, Beschluss der Regierung, Eingang, Beschluss, Kundmachung | bei der Vorlage `Beschlussdatum`, beim Gesetzblatt `Ausgabedatum` (Bund) und `Kundmachungsdatum` (Länder); beim Entwurf kein Feld für den Versand, nur der Beginn der Frist |
| **Lizenz** | ein Link auf die Lizenz, am einfachsten CC BY 4.0 | ja, CC BY 4.0 einmal für alle Daten |

**Die Verfahrensnummer** muss niemand zentral verwalten: Sie ist der hintere
Teil der Adresse, die das erste Dokument ohnehin bekommt. Beginnt ein Gesetz
mit einem Entwurf, lautet sie etwa `entwurf/SA/2025/12`, beginnt es mit einem
Antrag, `antrag/SA/2025/7`. Kürzel und Jahr stehen heute schon so in der
Adresse des Gesetzblatts (`eli/lgbl/SA/2025/53`). Werden zwei Entwürfe
zusammengelegt, nennt die Vorlage beide Nummern.

**Was „Tag“ und „Station davor“ je Dokument sind** (24.12.2026). Auf der Seite
beginnt jedes Dokument mit diesen beiden Zeilen. Unter „Immer dabei“ stehen
dort nur die fünf Angaben, die überall dasselbe bedeuten (25.12.2026):

| Dokument | Tag | Station davor |
|---|---|---|
| Entwurf mit Frist | Versand zur Begutachtung | keine |
| Stellungnahme | Eingang | der Entwurf |
| Regierungsvorlage | Beschluss der Regierung | der Entwurf, auch mehrere |
| Antrag von Abgeordneten | Eingang | der Entwurf, wenn es einen gab |
| Verfahren | Eingang der Vorlage oder des Antrags | die Vorlage oder der Antrag |
| Beschlossener Text | Beschluss | die Vorlage oder der Antrag |
| Gesetzblatt | Kundmachung | die Vorlage oder der Antrag |

## 3. Die sieben Dokumente

Auf der Seite heißen fünf Angaben wie ihre Kästchen in der Liste:
Antworten „Antworten auf die Stellungnahmen“, Klubs „Aus welchen Klubs er kommt“, Stand
„Was daraus wurde“, Abstimmungen „Wer wie gestimmt hat“ und Mitreden „Ob man
noch mitreden kann“. Hier stehen die kurzen Namen, wie sie ein Feld hätte.

Fett ist Pflicht. „Neu“ heißt: Im RIS gibt es dafür heute kein Feld. Die Seite
sagt es in der Spalte „Bereits im RIS“ bei jeder Angabe, mit „ja“, „nein“,
„nur beim Bund“ oder „nur beim Gesetzblatt“. Zwei Angaben haben eigene Worte:
die „Station davor“ beim Gesetzblatt („teilweise, in verschiedenen Feldern“) und
das Ergebnis der Begutachtung („nur beim Bund und dort selten“). Von Entwürfen und Vorlagen hat das
RIS nur die des Bundes. Anträge und beschlossene Texte hat es noch gar nicht,
dort steht überall „nein“. Bei Stellungnahme und Verfahren sagt die Seite nichts
vom RIS, denn dort sollen sie nicht hin. Die Felder sind am 25.12.2026 an je
zehn Einträgen von `Begut`, `RegV`, `BgblAuth` und `LgblAuth` nachgelesen.

### Entwurf mit Frist · Landesregierung oder Ministerium · RIS‑Format

| Angabe | Erklärung | Bereits im RIS, beim Bund |
|---|---|---|
| **Text** | in Paragraphen gegliedert | ja, als XML |
| **Beginn der Frist** | Tag | `BeginnBegutachtungsfrist` |
| **Ende der Frist** | Tag, bleibt auch danach stehen | `EndeBegutachtungsfrist` |
| **Wohin man schreibt** | Formular oder Adresse, an die man schreibt | neu |
| **EU‑Richtlinie** | Nummer der Richtlinie, oder „keine“ | neu beim Entwurf, beim Gesetzblatt `CelexNummer` |
| Erläuterungen | als eigenes Dokument, mit Vorblatt und Textgegenüberstellung | ja, bei gut zwei Drittel der Gesetzesentwürfe |

### Stellungnahme · wer sie heute veröffentlicht · Datei mit denselben Feldnamen

| Angabe | Erklärung | Vorbild |
|---|---|---|
| **Von** | Organisation oder Privatperson | Parlament |
| **Veröffentlichung** | mit Namen, ohne Namen oder nicht öffentlich | deutsches Wirtschaftsministerium |
| Name | bei Organisationen immer, bei Privatpersonen nur, wenn sie einwilligen | Parlament |
| Paragraph | auf welche Bestimmung sie sich bezieht, wenn sie eine nennt | deutsches Wirtschaftsministerium |
| Text | als Dokument, wenn sie öffentlich ist | Parlament |

- „Station davor“ im Kopf ist der Entwurf, zu dem sie gehört. So hängt sie am
  richtigen Gesetz.
- „Lizenz“ im Kopf sagt, ob man sie weiterverwenden darf. Danach wird beim
  Einreichen gefragt. Ohne Erlaubnis steht dort „keine“.
- Privatpersonen werden gezählt und nicht genannt, außer sie willigen ein. Wer
  die Einwilligung zurücknimmt, wird nicht mehr genannt, nur noch gezählt.

### Regierungsvorlage, mit Antworten · Landesregierung oder Ministerium · RIS‑Format

| Angabe | Erklärung | Bereits im RIS, beim Bund |
|---|---|---|
| **Text** | in Paragraphen gegliedert | ja, als XML |
| EU‑Richtlinie | nur, wenn es keinen Entwurf gab; sonst steht sie dort | neu |
| **Ergebnis der Begutachtung** | in ein paar Sätzen, was sich danach geändert hat und was nicht | kein Feld; selten in den Erläuterungen, bei 12 von 119 Vorlagen und nur zu einzelnen Bestimmungen (`shared/data/bedingungen.json`) |
| **Antworten** | die Liste mit den vier Punkten unten, oder „keine Stellungnahmen“ | neu |
| Erläuterungen | wie beim Entwurf | ja |

Die Antworten sind am besten eine eigene Datei neben der Vorlage. Eine Tabelle
in der Vorlage genügt. Das Ergebnis liest, wer
einen Überblick will, die Antworten, wer nach seiner Anregung sucht.

**Ob sie vollständig sind, zeigen vier Punkte** (24.12.2026). Gezählt werden
Stellungnahmen, nicht Anregungen: Was eine einzelne Anregung ist, wäre schon ein
Urteil, wie viele Stellungnahmen es gab, steht fest.

1. **Zeitpunkt:** Die Liste erscheint spätestens mit der Vorlage. Kam keine
   Stellungnahme, steht das dort.
2. **Herkunft:** Jede Antwort nennt die Stellungnahmen, auf die sie sich
   bezieht. Nicht öffentliche werden nur gezählt.
3. **Vollständigkeit:** Jede Stellungnahme kommt mindestens einmal vor, auch
   eine, die nur zustimmt.
4. **Inhalt:** Jede Antwort nennt die Anregung in einem Satz, eine der vier
   Stufen und den Grund.

In einer Datei prüft das ein Programm, in einer Tabelle im PDF ein Mensch.
Nicht prüfbar ist, ob zehn Wünsche in einer Stellungnahme zehn Antworten
bekommen haben und ob ein Grund überzeugt. Das bewertet der Monitor nicht. Wer
die Stellungnahme geschrieben hat, findet die Antwort über den Verweis und
kann es selbst beurteilen.

Eine **Antwort** besteht aus fünf Angaben. Gleiche Anregungen stehen zusammen:

| Angabe | Erklärung |
|---|---|
| **Anregung** | der Änderungswunsch in einem Satz |
| **Stellungnahmen** | die Adressen, aus denen sie kommt; nicht öffentliche werden nur gezählt |
| **Stufe** | gefolgt, teilweise gefolgt, nicht gefolgt oder zur Kenntnis genommen |
| **Begründung** | ein, zwei Sätze |
| Paragraph | welche Bestimmung sie betrifft, wenn eine |

### Antrag von Abgeordneten · Landtag oder Parlament · RIS‑Format

Nur Anträge mit einem Gesetzestext. Eine Aufforderung an die Regierung ist kein
Schritt auf dem Weg eines Gesetzes.

| Angabe | Erklärung | Heute |
|---|---|---|
| **Text** | in Paragraphen gegliedert | überall, wo Programme lesen dürfen, als PDF oder Word-Datei |
| **Klubs** | aus welchen Klubs die Abgeordneten kommen, die ihn einbringen | beim Bund, in Burgenland, der Steiermark und Wien |
| **Stand** | offen, beschlossen, abgelehnt, zurückgezogen oder mit der Gesetzgebungsperiode verfallen | meist |
| EU‑Richtlinie | nur, wenn es keinen Entwurf gab | nein |
| Antworten | nur, wenn es eine Begutachtung gab | nein |

### Verfahren im Landtag oder Parlament · Register, ausgegeben in ELI‑DL

| Angabe | Erklärung | Heute |
|---|---|---|
| **Abstimmungen** | je Abstimmung Tag, wo sie war (Ausschuss, Nationalrat, Bundesrat oder Landtag), Ergebnis, und wie jeder Klub gestimmt hat | meist, aber jedes Register anders |
| **Mitreden** | ob man sich noch äußern kann, bis wann, wo | nur beim Bund |
| Ausschussbericht, Protokoll | Adresse, sobald es sie gibt | meist, als PDF |

„Tag“ im Kopf ist der Eingang. „Station davor“ ist die Vorlage oder der Antrag.

### Beschlossener Text · Landtag oder Parlament · RIS‑Format

| Angabe | Erklärung | Heute |
|---|---|---|
| **Text** | was der Nationalrat oder der Landtag beschlossen hat, mit allen Änderungen und in Paragraphen gegliedert. Das Gesetz gilt damit noch nicht | in drei Ländern, als Dokument; in Kärnten und Tirol für Programme gesperrt |

### Gesetzblatt · Kundmachung im RIS · RIS‑Format

| Angabe | Erklärung | Bereits im RIS |
|---|---|---|
| **Text** | die amtliche Fassung, in Paragraphen gegliedert. Erst mit ihr kann das Gesetz in Kraft treten | ja, als XML |
| **EU‑Richtlinie** | Nummer der Richtlinie, oder „keine“ | `CelexNummer`, freiwillig |

„Station davor“ ist hier die Vorlage oder der Antrag, bei allen im selben Feld.
Zum Entwurf führt von dort dessen „Station davor“. Ein eigenes Feld für den
Entwurf wäre dieselbe Angabe zweimal.

Die EU‑Richtlinie steht beim Entwurf und beim Gesetzblatt, weil sie dort nicht
dasselbe sagt: Der Entwurf soll sie umsetzen, das beschlossene Gesetz setzt sie
um. Dazwischen kann sich der Text ändern, und ein Gesetz aus einem Antrag hat
oft keinen Entwurf. Auch ELI hat dafür zwei Felder (Abschnitt 5).

## 4. Ein Gesetz, ausgefüllt

Das 1. Salzburger Erneuerbaren Ausbaugesetz (LGBl. Nr. 53/2025). Was mit *
beginnt, ist erfunden, weil es die Angabe heute nicht gibt.

| | Entwurf | Vorlage | Landtag | Gesetzblatt |
|---|---|---|---|---|
| **Adresse** | * eli/entwurf/SA/2025/12 | * eli/vorlage/SA/2025/444 | * eli/verfahren/SA/2025/444 | eli/lgbl/SA/2025/53 |
| **Verfahrensnummer** | * entwurf/SA/2025/12 | * dieselbe | * dieselbe | * dieselbe |
| **Station davor** | keine | * der Entwurf | Vorlage Nr. 444 | Vorlage Nr. 444 |
| **Stelle** | Land Salzburg | Landesregierung | Landtag | Land Salzburg |
| **Tag** | 25.03.2025 | **im Register nicht genannt** | Eingang **im Register nicht genannt** | 16.06.2025 |
| **EU‑Richtlinie** | (EU) 2023/2413 | nicht nachgelesen | | steht im Text, das Feld im RIS ist leer |
| **Frist** | Beginn 25.03.2025, Ende **nicht mehr veröffentlicht** | | | |
| **Antworten** | | Ergebnis im Text, keine Liste | | |
| **Abstimmung** | | | 04.06.2025, einstimmig, mit einer Änderung | |

Schon ein einziges Gesetz zeigt, wo die Angaben fehlen: Das Ende der Frist und
der Tag, an dem die Vorlage kam, lassen sich aus den Listen von Land und
Landtag nicht mehr eintragen.

So sähe eine Stellungnahme und die Antwort darauf als Datei aus. Alles darin
ist erfunden:

```json
{
  "Adresse": "https://…/eli/stellungnahme/SA/2025/12/3",
  "Verfahrensnummer": "entwurf/SA/2025/12",
  "StationDavor": "https://…/eli/entwurf/SA/2025/12",
  "Titel": "Stellungnahme zum 1. Salzburger Erneuerbaren Ausbaugesetz",
  "Stelle": "Land Salzburg",
  "Tag": "2025-04-10",
  "Lizenz": "https://creativecommons.org/licenses/by/4.0/",
  "Von": "Organisation",
  "Name": "Beispielverein",
  "Text": "https://…/stellungnahme-3.pdf",
  "Veroeffentlichung": "mit Namen",
  "Paragraph": "§ 15 Abs. 2"
}
```

```json
{
  "Anregung": "Die Frist in § 15 Abs. 2 soll sechs statt drei Monate dauern.",
  "Stellungnahmen": ["https://…/eli/stellungnahme/SA/2025/12/3"],
  "Paragraph": "§ 15 Abs. 2",
  "Stufe": "teilweise gefolgt",
  "Begruendung": "Vier Monate reichen für die Prüfung."
}
```

## 5. Zuordnung zu den europäischen Standards

Für die Technik. Gelesen in den Vokabularen ELI 1.5 und ELI‑DL am 24.12.2026.

| Angabe | ELI oder ELI‑DL |
|---|---|
| Verfahrensnummer | `eli-dl:process_number` |
| Station davor | `eli-dl:based_on_a_realization_of` |
| Titel · Lizenz | `eli:title` · `eli:licence` |
| Stelle · Tag | `eli-dl:had_responsible_organization` · `eli-dl:activity_date` |
| Beginn und Ende der Frist | eine `eli-dl:Activity` mit `activity_start_date` und `activity_end_date` |
| EU‑Richtlinie | beim Entwurf `eli-dl:foresees_transposition_of`, beim Gesetz `eli:transposes` |
| Von (Stellungnahme) | `eli-dl:legislative_process_work_creator` |
| Paragraph | `eli:refers_to`, wenn jeder Paragraph eine eigene Adresse hat |
| Antwort und Stufe | eine `eli-dl:Decision` mit `decision_outcome`; die vier Stufen ergänzen wir, das ist vorgesehen |
| Klubs (Antrag) | `eli-dl:legislative_process_work_creator` |
| Stand | `eli-dl:process_status`; vorgesehen sind drei Werte, weitere dürfen die Staaten ergänzen |
| Abstimmung | `eli-dl:Vote`; wie eine Fraktion stimmt, geht nur über eine eigene Liste von Rollen, das Vokabular kennt einzelne Personen und Zahlen |
| **Wohin man schreibt** | gibt es nicht |
| **Mitreden: nein** | gibt es nicht, nur Beginn und Ende |
| **Veröffentlichung** (mit oder ohne Namen) | gibt es nicht |
| **Begründung** | gibt es nicht, nur als freier Text |

Die letzten vier legt Österreich selbst fest. Der Text bleibt im RIS‑Format,
denn damit arbeiten Bund und Länder schon. Den internationalen Standard, Akoma
Ntoso, gibt das RIS daraus einmal für alle zehn aus.

**Verzeichnis:** Was im RIS steht, ist über dessen Eintrag auf data.gv.at
erfasst. Einen eigenen Eintrag (DCAT‑AP) brauchen nur die beiden Quellen
außerhalb: die Stellungnahmen und das Register des Landtags oder Parlaments.

**Lizenz von ELI‑DL:** EUPL 1.2, die offene Lizenz der EU, laut Seite der
Fassung 3; in der Datei selbst steht keine. Gelesen ist die Seite nur über ein
Werkzeug, das zusammenfasst. Vor dem Veröffentlichen sollte sie ein Mensch im
Browser öffnen. Der Vorschlag verwendet nur die Namen der Felder.

## 6. So entstehen die Kästchen

Je Dokument eine Zeile. Vorne steht, was sein soll, mit Kästchen. Dahinter die
Angaben, jede mit Kästchen. Was heute ist, steht in der aufgeklappten Zeile.
Ein leeres Kästchen, das erst nach einer Lösung für alle zehn zu füllen ist,
hat auf der Seite einen gestrichelten Rand. Hier und beim Zählen ist es leer
wie die anderen.

**Die Regel, in dieser Reihenfolge:**

1. **Datenstruktur:** Haken, wenn das Dokument im genannten Format abrufbar
   ist.
2. **Angaben:** Steht der erste Haken noch nicht, zählt, ob die Angabe
   irgendwo steht, wo auch Programme lesen dürfen. Steht er, zählt nur noch das richtige Feld.
3. **Vollständig** ist die Zeile, wenn alle Haken stehen.

Ohne den ersten Fall in Punkt 2 sähen alle neun Länder gleich aus. Eine Folge:
Wechselt ein Land ins RIS und lässt Felder leer, verliert es dort Haken.

**Nach der Lizenz fragt die Liste nur, wo sie das RIS nicht mitbringen kann**
(25.12.2026): bei den Stellungnahmen und beim Verfahren. Alles andere steht am
Ende im RIS, und für dessen Daten gilt heute CC BY 4.0. Ob das auch für
Dokumente gilt, die Länder und Parlament erst liefern würden, hat niemand
zugesagt. Das muss die Vereinbarung festhalten, und die Texte der Seite sagen
es als Bedingung. Dann wäre ein eigener Satz am Entwurf auf der Website eines
Landes Arbeit, die niemand mehr braucht. Dieselbe Regel gilt für den Eintrag
auf data.gv.at. Beim Gesetzblatt steht das Kästchen mit Häkchen, weil es zeigt,
dass das RIS die Frage schon löst.

**Was von den übrigen Angaben später den Ort wechselt:** nur der Beginn der
Frist und der Verweis auf den Entwurf. Neue Entwürfe und Vorlagen bekommen
beides dann im RIS statt auf der Website, nicht zusätzlich. Ältere werden mit
dem übernommen, was schon dabeisteht. Was ein Landtag einträgt, bleibt
in seinem Register und geht von dort mit dem Text ans RIS, auch Klubs und Stand
eines Antrags. Alles andere steht schon am endgültigen Ort (Gesetzblatt,
data.gv.at) oder hängt an keinem: die Antworten auf die Stellungnahmen und dass
Dokumente online bleiben.

**Was heute online steht, gehört dazu** (25.12.2026): Entwürfe, Vorlagen,
Anträge und beschlossene Texte kommen ins RIS, Stellungnahmen und Verfahren in
die gemeinsame Ausgabe ihrer Stelle. Sonst bräuchte ein Programm für alles
Ältere weiter für jede Website einen eigenen Teil. Die Grenze ist, was online
ist, kein Jahr: Wie weit das zurückreicht, ist bei jeder Stelle anders. Ein
Dokument bleibt, wie es ist, auch als PDF. Niemand gliedert alte Texte neu,
und niemand beantwortet alte Stellungnahmen. Eine Angabe, die sich nicht mehr
feststellen lässt, heißt „nicht bekannt“, nicht „keine“.

**Jede Stelle überträgt ihre eigenen Dokumente** (25.12.2026). Eine
Vereinbarung braucht es nur über das Ziel, und die ist dieselbe wie für neue
Gesetze. Darum hat jede der zehn Listen am Ende beider Gruppen eine Zeile für
ältere Dokumente, mit zwei Kästchen:

- **Im RIS** bei Entwürfen und Vorlagen, **ELI‑DL** bei Anträgen und Verfahren:
  angehakt, wenn alles dort ist, was online war. Bei den Ländern wartet das
  erste darauf, dass das RIS ihre Dokumente aufnimmt, beim Bund auf nichts.
- **Alle auf einmal abrufbar:** angehakt, wenn ein Programm eine Datei oder
  eine Schnittstelle abrufen kann, die alles auflistet, was online ist, mit
  Titel, Tag, Nummer und Adresse. Eine Abfrage je Gesetzgebungsperiode genügt,
  ein einfaches Format wie CSV auch. Eine Webseite genügt nicht, auch wenn sie
  alles in einer Tabelle zeigt.

„Bleibt auffindbar“ hat ein eigenes Kästchen beim Entwurf. Als „☐ Ende der
Frist“ las sich dieselbe Lücke, als nenne das Land gar kein Ende.

Eine Lücke, die sich wiederholt hat, gilt als geschlossen, wenn die fünf Fälle
danach alle stimmen (`vision-bestandsaufnahme.md`, Abschnitt 5).

**Die Antworten auf die Stellungnahmen** sind kein Format, das man einmal
einrichtet. Sie kommen mit jeder Vorlage neu. Darum hat ihr Kästchen eine
eigene Regel: Angehakt wird es, wenn die letzten fünf Vorlagen mit
Stellungnahmen alle vier Punkte erfüllen (Abschnitt 3). Fehlt danach einmal
etwas, nennen es die Worte zum Kästchen, und das Häkchen bleibt. Fehlt es
öfter, geht es weg. Bis dahin steht daneben, bei wie vielen der letzten zehn
Vorlagen von mindestens einer Stellungnahme dasteht, was daraus wurde.

Adresse, Verfahrensnummer und „Station davor“ stehen einmal für alle Dokumente
bei „Bund und Länder gemeinsam“, denn ohne Vereinbarung kann sie niemand
ausfüllen. Einzige Ausnahme ist der Verweis der Vorlage auf den Entwurf: Den
kann jede Stelle schon heute setzen. Was alle zehn haben (Titel, Stelle),
steht nicht in der Liste.

Salzburg:

| | Datenstruktur | Angaben |
|---|---|---|
| **Landesregierung** | | |
| Entwurf mit Frist | ☐ RIS‑Format (heute Website und PDF) | ✓ Text · ✓ Beginn der Frist · ✓ Ende der Frist · ✓ Wohin man schreibt · ✓ EU‑Richtlinie · ☐ Bleibt auffindbar |
| Stellungnahmen | ☐ gemeinsame Felder (heute Website) | ✓ beim Entwurf zu finden · ☐ Eintrag auf data.gv.at · ☐ Lizenz |
| Regierungsvorlage | ☐ RIS‑Format (heute Register und PDF) | ✓ Text · ☐ Verweis auf den Entwurf · ✓ Ergebnis der Begutachtung · ☐ Antworten auf die Stellungnahmen (in 9 von 10 Vorlagen) |
| Gesetzblatt | ✓ RIS‑Format | ✓ Text · ✓ Link zur Vorlage · ☐ EU‑Richtlinie · ✓ Lizenz |
| **Landtag** | | |
| Antrag von Abgeordneten | ☐ RIS‑Format (heute Register und PDF) | ✓ Text · ☐ als Gesetzesantrag erkennbar · ☐ aus welchen Klubs · ✓ was daraus wurde |
| Verfahren | ☐ ELI‑DL (heute eigenes Register) | ☐ Eingang · ✓ Abstimmung · ✓ Ausschussbericht · ☐ ob man sich noch äußern kann · ☐ Eintrag auf data.gv.at · ☐ Lizenz |
| Beschlossener Text | ☐ RIS‑Format (fehlt heute) | ☐ Text |

Dazu kommt am Ende jeder Gruppe die Zeile für ältere Dokumente (oben).

Der Bund, als Gegenprobe:

| | Datenstruktur | Angaben |
|---|---|---|
| **Bundesregierung** | | |
| Entwurf mit Frist | ✓ RIS‑Format | ✓ Text · ✓ Beginn · ✓ Ende der Frist · ☐ Wohin man schreibt (heute beim Parlament) · ☐ EU‑Richtlinie (heute im Vorblatt, das RIS hat kein Feld) · ✓ Bleibt auffindbar |
| Regierungsvorlage | ✓ RIS‑Format | ✓ Text · ☐ Verweis auf den Entwurf (heute beim Parlament, das RIS hat kein Feld) · ☐ Ergebnis der Begutachtung · ☐ Antworten auf die Stellungnahmen (in 0 von 10 Vorlagen) |
| Gesetzblatt | ✓ RIS‑Format | ✓ Text · ☐ Link zur Vorlage (nur die Nummer) · ✓ EU‑Richtlinie · ✓ Lizenz |
| **Parlament** | | |
| Stellungnahmen | ☐ gemeinsame Felder (heute eigene Datenstruktur) | ✓ beim Entwurf zu finden · ☐ Eintrag auf data.gv.at · ☐ Lizenz |
| Antrag von Abgeordneten | ☐ RIS‑Format (heute eigene Datenstruktur) | ✓ Text · ✓ als Gesetzesantrag erkennbar · ✓ aus welchen Klubs · ✓ was daraus wurde |
| Verfahren | ☐ ELI‑DL (heute eigene Datenstruktur) | ✓ Eingang · ✓ Abstimmung · ✓ Ausschussbericht · ✓ ob man sich noch äußern kann · ✓ Eintrag auf data.gv.at · ✓ Lizenz |
| Beschlossener Text | ☐ RIS‑Format (heute beim Parlament, nicht bei jedem Gesetz) | ☐ Text |

Wo „das RIS hat kein Feld“ steht, liegt die Aufgabe beim Bundeskanzleramt.

## 7. Was noch offen ist

- **Was die Stellen dazu sagen.** Drei Fragen gehören zur
  Rückmeldung: Welche Angabe könnt ihr heute schon liefern? Welche nicht, und
  warum? Was fehlt?
- **Die Antworten auf die Stellungnahmen** sind nach unserer Einschätzung die meiste neue
  Arbeit. Die übrigen Angaben sind beim Schreiben meist schon bekannt.
- **Wer die Regel in Österreich betreut**, muss Teil der Einigung sein. Die
  Seite von ELI‑DL ist als archiviert gekennzeichnet, und ob eine weitere
  Fassung kommt, ist offen.
- **Verordnungen** sind nicht berücksichtigt, wie auf der ganzen Seite.
- **Dieselben Angaben als Datei** zum Abrufen gibt es noch nicht. Die Liste
  steht mit allen Worten im Quelltext der Seite, auch die geschlossenen
  Zeilen.
