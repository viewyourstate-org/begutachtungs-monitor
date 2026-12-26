# Upstream APIs: Parliament, RIS and the EU Cellar

How the official interfaces behave: endpoints, field maps and the traps that
return a wrong answer without an error. A date says when something was
measured or read; the interfaces change without notice. None of them needs a
key.

What the monitor makes of the sources is in `docs/decisions/`; the readers
are in `server/utils/{parliament,ris,eu,laender}/`. Code comments cite this
file by heading, so rename a heading only together with them
(`rg "api-exploration"`).

Described elsewhere: the Commission's portal and the register of the European
Citizens' Initiative (`docs/research/eu-zyklus.md`, 1.2 and 1.3), and the
Länder's registers (`docs/research/landtagsregister.md`,
`docs/research/laender-luecken.md`).

## The traps every interface shares

1. **An unknown filter key is ignored, not rejected.** A typo returns the
   whole data set with HTTP 200, at Parliament and at RIS alike. Check the
   count, and check every row against what was asked for.
2. **An unknown filter value returns zero.** At Parliament zero can mean
   „wrong list" or „wrong value" as well as „none".
3. **A list can be cut off or incomplete without a sign.** Compare the rows
   received with the total the answer names.

A check that is meant to find nothing needs a control that is meant to find
something: a zero in the control is the alarm.

---

## The filter lists of Parliament

```
POST https://www.parlament.gv.at/Filter/api/filter/data/{listId}?js=eval&showAll=true
Content-Type: application/json

{"GP_CODE":["XXVIII"],"AKTIV":["J"]}
```

- No login and no cookie; CORS is open (`*`).
- **Body:** `{"FIELD":["value", …]}`. Several fields are combined with AND,
  the values of one field with OR. `{}` matches everything.
- **Parameters:** `pagesize`, `page` (from 1), `sortrnr` (a column number of
  the header, from 1), `ascDesc=ASC|DESC`, `showAll`. `js=eval` changes
  nothing.
- **Answer:** `{pages, count, lastSync, header: […], rows: [[…]]}`. A row is
  a positional array. What a column means stands only in `header`: `label`,
  and for the filterable columns `feld_name`.

| Trap | What happens |
|---|---|
| Columns differ per list | Index 6 is the ministry's code in list 81 and the title in list 101. Read with the wrong map, a comparison returns a clean zero. The positions the monitor reads are asserted against the header (`listHeaders.ts`) |
| `showAll` counts by its presence | `showAll=false` returns everything too. `pagesize` wins over it. Without either come 20 rows and `count`, the cheap way to size a list |
| **`showAll` stops at 100,000 rows** | No error and no mark. The `A` statements of GP XXVII name `count: 180709` and deliver 100,000 rows; 164/ME of GP XXVII has 106,183. Compare `count` with `rows.length`. Where only a total is needed, ask per item without `showAll` and read `count` |
| No sort, no order | Paging without `sortrnr` can repeat or skip rows. List 81: `sortrnr=11&ascDesc=DESC` |
| `lastSync` is no date of the data | One value for every list and every period: the last run of the search index, under a minute old when read (18.09.2026) |
| Dates come twice | Read the sort columns (`Datesort`, `Fristsort`, `DATUM_SORT`), never the display text `dd.mm.yyyy` |

**Finding a list.** Every list page of the website takes `?json=True` and
answers with its own configuration:
`/recherchieren/gegenstaende/ministerialentwuerfe?json=True` →
`{bez:"ME_81", listeId:81}`. An item's record carries the ready-made query of
its own lists (`content.statements.filter.data.definition`,
`content.approvals.filter.data.definition`).

**RSS and CSV are no change feed** (28.09.2026). Both run the same query:

- `GET /Filter/api/filter/rss/81?GP_CODE=XXVIII&SORTRNR=11&ASCDESC=DESC` (a
  POST returns no items). An item has `title`, `description` (the citation),
  a site-relative `link` and `pubDate`, the day of arrival in ISO. It has no
  guid, no Frist, no `AKTIV` and no counts. List 142's RSS titles each item
  with the submitter's name, private persons included: not for use here.
- `POST /Filter/api/filter/csv/81?sortrnr=11&ascDesc=DESC` with the JSON body
  (GET answers 405): UTF-8 with BOM, semicolons, one header row, the same
  rows. `data/81?export=true` is the JSON as a download.
- No ETag, `Last-Modified` or `Cache-Control` on any of them; a conditional
  request gets a full 200. A moved Frist or a grown count shows only in a
  comparison of two snapshots (`deploy/bin/list81-snapshot.sh`).

**Limits.** None are documented. Sessions of about 40 requests ran without
throttling; a 502 occurs now and then.

### List 81

The Ministerialentwürfe, that is, the federal Begutachtungen. One appears only
once its Begutachtung has started; no source for upcoming ones is known. Filter
keys in use: `GP_CODE`, `AKTIV` (`J`/`N`), `MIN` (`["BMJ"]`).

```bash
# every open Begutachtung
curl -s -X POST "https://www.parlament.gv.at/Filter/api/filter/data/81?js=eval&showAll=true&sortrnr=11&ascDesc=DESC" \
  -H "Content-Type: application/json" -d '{"AKTIV":["J"]}'
```

| Index | Content | Example |
|---|---|---|
| 0, 1, 2 | `GP_CODE`, `ITYP`, `INR` | `"XXVIII"`, `"ME"`, `133` |
| 3 | Einlangen (display) | `"03.08.2026"` |
| 4 | Betreff | |
| 5 | citation | `"133/ME"` |
| 6 | `MIN`, the ministry's code | `"BMF"` |
| 7 | path of the item | `"/gegenstand/XXVIII/ME/133"` |
| 8 | end of the Frist (display) | `"24.08.2026"` |
| 9 | `DOKTYP` | `"MEG"` |
| 10 | `Datesort`, Einlangen in ISO | |
| 11 | `AKTIV`, computed by Parliament from the Frist | `"J"` |
| 12 | „Engagement", 0 on every row, meaning unknown | `0` |
| 13 | number of Stellungnahmen | `450` |
| 14 | `Fristsort` | `20260824` |
| 15, 16, 17 | sort number, ministry in full, entry id | |

- **A draft several ministries send out together stands once per ministry.**
  GP XXVII has 353 rows and 350 drafts (302, 266 and 114/ME are double).
  `foldJointDraft` (`draftList.ts`) makes one of them.
- The list holds 4,204 rows back to 05.01.1979 (August 2026). GP XIV and XV
  are stubs, see „How far back the chain reaches".

### List 142

The Stellungnahmen of every kind of item, addressed through the **parent**:

```bash
curl -s -X POST "https://www.parlament.gv.at/Filter/api/filter/data/142?js=eval&showAll=true" \
  -H "Content-Type: application/json" \
  -d '{"BEZUG_GP_CODE":["XXVIII"],"BEZUG_ITYP":["ME"],"BEZUG_INR":[88]}'
```

| Index | Content | Example |
|---|---|---|
| 0, 1, 2 | period, type and number **of the Stellungnahme** | `"XXVIII"`, `"SNME"`, `3699` |
| 4, 5 | date: display, ISO (`DATUM_SORT`) | |
| 6 | submitter, HTML `<a>` with the name, or the placeholder „Nicht-öffentliche Stellungnahme" | |
| 7, 8, 9 | `BEZUG_GP_CODE`, `BEZUG_INR`, `BEZUG_ITYP` of the parent, as strings | |
| 12 | Unterstützungen, approximate (5 against 4 observed); list 305 is exact | |
| 15 | citation | `"476/SN-88/ME"`, on a Vorlage `"277139/SN"` |
| 18 | `Bezug_Link`, the parent's path | `"/gegenstand/XXVIII/ME/88"` |
| 19 | `TYP`: `I` institution, `P` person. Hidden, label `"?"` | |

| Parent (`BEZUG_ITYP`) | Type of the Stellungnahme |
|---|---|
| `ME` Ministerialentwurf | `SNME` |
| `I` Regierungsvorlage, and a Volksbegehren (`DOKTYP` `VOLKBG`) | `SN` |
| `A` Antrag | `SN` |
| `PET`, `BI` | `SPET`, `SBI` |
| `PET-BR`, with `BEZUG_GP_CODE` `BR` | `SPET-BR` |

`BEZUG_ITYP: "VBG"` returns 0: a Volksbegehren is an `I`. A reader that knows
only `SN` and `SNME` builds wrong links for the other types.

- **`GP_CODE` is another dimension than `BEZUG_GP_CODE`.** It is the period of
  the Stellungnahme itself. Mixed with `BEZUG_ITYP` it returned 30 laws and
  679 statements where `BEZUG_GP_CODE` gives 43 and 960 (16.09.2026).
- **Column 0 parts from the parent's period at every change of period.** A
  Begutachtung that runs when the new Nationalrat convenes goes on collecting:
  351/ME of GP XXVII has 14 rows `XXVII` and 3 `XXVIII` (23.09.2026). The
  columns that prove the filter are 7 to 9 and 18, never 0.
- **`TYP` is a filter key too.** `"TYP":["I"]` beside the parent returns the
  institutions of an item too large to read whole: 17 of 41,376 on 1289 d.B.
  of GP XXVII, 117 of 106,183 on 164/ME. Check the flag on every row, because
  an ignored key would return everybody. What the flag says and does not say
  is under „Personal data in the sources".
- **There is no document link in the row.** It takes the record of each
  Stellungnahme.
- **The list can be incomplete without a sign.** From 27.08. to 01.09.2026 it
  returned 2,916 rows for GP XXVIII where list 81 counted 5,977; 47 drafts
  were missing altogether (88/ME: 0 instead of 707). The records still
  resolved and `lastSync` was current. The counter in list 81 is the only
  cross-check.
- Unterstützungen stand on `SN` rows as well, although a Vorlage's record says
  that none are possible.
- Sizes: Vorlagen 92,037 on 174 items in GP XXVII; Anträge 180,709 rows in GP
  XXVII, 96,064 of them on the COVID-19-Impfpflichtgesetz.

### List 305

The Unterstützungen of one Stellungnahme, one row per person:
`{"GP_CODE":["XXVIII"],"ITYP":["SNME"],"INR":[3699]}`. `[0]` is the full name,
`[1]` the postcode, `[2]` the town, `[5]` the date. The header names 16
columns, a row has 15 values. For a Petition or Bürgerinitiative the same list
holds the supporters by name, postcode and town; the monitor never reads it
for them, the number stands in list 143.

### List 143

„Aktuelle Beteiligungen": one row per Petition, Bürgerinitiative or
Volksbegehren. Vorlagen, Anträge and committees' motions stand in it as well
(`docs/research/wege-ausserhalb-der-stationen.md`).

```bash
curl -s -X POST "https://www.parlament.gv.at/Filter/api/filter/data/143?js=eval&showAll=true" \
  -H "Content-Type: application/json" -d '{"GP_CODE":["XXVIII"],"ITYP":["BI"]}'
```

`[0]` `GP_CODE` · `[1]` `ITYP` · `[2]` `INR`, padded with zeros (`"00026"`) ·
`[11]` `DOKTYP` · `[19]` Stellungnahmen · `[20]` electronic Unterstützungen ·
`[23]` `AKTIV`, whether the item takes them now.

- **Never ask without `GP_CODE` and `ITYP`:** the whole list has 655,099 rows
  and stops at 100,000 (14.11.2026).
- A Volksbegehren is `ITYP` `I` with `DOKTYP` `VOLKBG`.
- `AKTIV` agreed with the item's own flags on 65 of 65 items of GP XXVIII
  (15.11.2026). The item's flags decide.

### List 101

The Verhandlungsgegenstände: Vorlagen, Anträge, reports, Petitionen and the
rest of the formal procedure. Ministerialentwürfe are not among them (`ME`
returns 0). Never ask with `GP_CODE` alone: GP XXVII answers about 76,000 rows.

```bash
curl -s -X POST "https://www.parlament.gv.at/Filter/api/filter/data/101?js=eval&showAll=true" \
  -H "Content-Type: application/json" \
  -d '{"GP_CODE":["XXVIII"],"ITYP":["I"],"DOKTYP":["RV","BUA","GABR","GABR13","RVS","EBR"]}'
```

| Index | Field | Content |
|---|---|---|
| 0 | `feld_name` `GP`, filter key `GP_CODE` | period |
| 1, 2 | `ITYP`, `INR` | |
| 4 | date | **always the Einlangen**, although the dataset page calls it the last treatment |
| 5 | `ART` | see below |
| 6 | Betreff | on an Antrag it ends in the clubs, „(ÖVP, SPÖ, NEOS)" |
| 7, 8 | citation, `DATUMSORT` (`yyyymmdd`) | `"254 d.B."` |
| 10 | `STATUS` | see below |
| 11 | `DOKTYP` | see below |
| 14 | `HIS_URL` | the item's own path |
| 17 | `VHG` | finer than `DOKTYP`: `RVS15` is an Art. 15a agreement, `RVS` a treaty |
| 19 | „Stellungnehmen" | on an Antrag it equals the record's `statementsstate` (1,078 of 1,078, 14.11.2026) |
| 22 | `THEMEN` | a JSON array **written as a string**, `null` until tagged; 23 `SW` and 24 `EUROVOC` likewise |
| 30 | `Gruppe` | empty on every Vorlage of GP XXVIII |
| 31–35 | `VOTE`, `VOTE_YES`, `VOTE_NO`, `VOTE_TEXT`, `VOTE_COMMENT` | third reading, see „How the clubs voted" |

| `DOKTYP` or `ART` | Item |
|---|---|
| `RV` | Regierungsvorlage |
| `RVS` | treaty or Art. 15a agreement |
| `BUA` | Antrag of a committee |
| `GABR`, `GABR13` | Gesetzesantrag of the Bundesrat, or of a third of its members |
| `EBR` | Einspruch of the Bundesrat |
| `AUB` | Ausschussbericht |
| `VOLKBG` | Volksbegehren |
| `A`, `A(E)`, `AMIN` (in `ART`, with `ITYP` `A`) | Antrag for a law, Entschließungsantrag (a request to the government, never a law), Ministeranklage |

| `STATUS` | Meaning |
|---|---|
| `1` | Einlangen im Nationalrat |
| `2` | in Behandlung |
| `3` | zurückverwiesen an den Ausschuss |
| `4` | decided in the Nationalrat and before the Bundesrat (inferred from four Vorlagen, 03.10.2026) |
| `5` | finished |

The record carries the same code in `content.status.number`. On a Vorlage,
`1` to `4` mean that Stellungnahmen are open and `5` that they are closed. On
Anträge of an ended period this holds for only 560 of 895, and on a Petition or
Bürgerinitiative `5` also stands where no ending is recorded. Use the status to
narrow a list, and read the item's own flag before saying anything.

No field marks a law that is exempt from the Begutachtung: the topic „Budget
und Finanzen" covers the Bundesfinanzgesetz and ordinary consumer law alike.

### Full-text search

`POST /Filter/api/filterform/vts/data?FBEZ=VTS_01` with
`{"s.sm.query":"Begutachtung"}`, the search of Parliament's own site,
undocumented. The query is a **string**; an array answers with a Java stack
trace. The answer has objects for rows (`item_type`, `title`, `link`,
`datetime`, `category`, `description`), 20 a page, and `pages` stops at 500, so
not every hit can be reached (50,410 for „Begutachtung", 25.11.2026). It mixes
the Parlamentskorrespondenz with items. Nothing in the product uses it.

---

## The record of an item

```bash
curl -s "https://www.parlament.gv.at/gegenstand/XXVIII/ME/88?json=True"
```

Works on every `/gegenstand/{GP}/{ITYP}/{INR}`. The content is under
`.content`. Links are relative to the site. The pages are generated in advance
(`meta.generationTime`, seen about two days old).

| Field | Content |
|---|---|
| `names[]` | who, by `funktext`: „Übermittelt von" (minister, `ltext` the ministry), „Eingebracht von" (with `frak_code`: `V`, `S`, `F`, `G`, `N`; named movers only), and on other items the persons named under „Petitionen, Bürgerinitiativen and Volksbegehren" |
| `documents[]` | the item's documents, in groups by title |
| `shortinfo` | the Kurzinformation as HTML (`teil1`, `teil2`) |
| `statements.documents[]` | the later versions of the law text (sic) |
| `stages[]` or `phase[].stages[]` | the Verlauf: `{date: "dd.mm.yyyy", text}`, the text as HTML with links |
| `statementsstate` | `1` while the item takes Stellungnahmen, `0` afterwards, or „9 …" with a reason in words (before 01.08.2021, and on treaties) |
| `approvalstate` | the same for Unterstützungen |
| `status` | `number` as in list 101, `description` the last stage as prose with markup and vote lines, `bgbllinks[]` |
| `preconst[]`, `reference[]` | the items before this one, see „From draft to law" |
| `vote` | the third reading |
| `topics`, `headwords`, `eurovoc` | see „Topics" |
| `correspondence[]` | articles of the Parlamentskorrespondenz |

- **The endpoint has returned another item with the same number.** Check
  `ityp` and `doktyp` on every read.
- **A Ministerialentwurf's Frist is not a field here.** It stands only in a
  stage's sentence („Ende der Begutachtungsfrist 08.04.2026"). The structured
  one is in list 81.
- **Nothing marks a draft as dead.** `vhg_fertig` and its neighbours are the
  same on every draft, a running Frist included (08.09.2026). A draft of an
  ended period can still get its Vorlage in the next one.
- **`statementsstate` on a Vorlage stays `1` through the Bundesrat's phase**
  until the procedure ends (§ 23b Abs. 1 GOG-NR). Parliament publishes no
  Frist for it. `statements.new` repeats the flag.

### Documents and text versions

- **Titles are free text,** of the documents and of the headings inside the
  Kurzinformation. Match them exactly or by their beginning, and expect unknown
  ones.
- **On a draft** `documents[]` holds Kurzinformation, Begleitschreiben,
  Gesetzestext, Vorblatt/WFA, Erläuterungen and Textgegenüberstellung.
  Gesetzestext and Erläuterungen come as PDF and HTML, the rest mostly as PDF
  only.
- **The later texts stand in `statements.documents[]`** on the draft's record.
  Three titles are versions of the law text, and only these (651 drafts of GP
  XXVI to XXVIII, 17.09.2026): „Gesetzestext" (the Vorlage), „Geändert im
  Ausschuss", „Geändert im Plenum". Each of the 154 committee and 122 plenary
  versions was there as HTML. The list also carries
  „Verhältnismäßigkeitsprüfung" and „Vertragstext", which are not versions.
- **As long as no Vorlage exists, the list repeats the draft's own
  Gesetzestext.** Where one draft became several Vorlagen, its list belongs to
  one of them only (26/ME of GP XXVIII: 128, 129 and 130 d.B.). On 306 records
  of GP XXVII and on many Anträge the list is missing, which says nothing.
- **The plenary version's path contains `/BNR/`,** so the path does not name
  the station.
- **The draft's own text has several titles:** „Gesetzestext", „Gesetzestext
  (korrigierte Version)" beside „(ursprüngliche Version)" (315/ME of GP XXVII),
  and on three drafts of GP XXVI „Gesetzestext, Vorblatt und Erläuterungen" as
  one document. Match the title exactly, or explanatory prose is compared with
  law text.
- **PDF only is a property of old drafts:** 77 of 353 in GP XXVII.
- **On an Antrag** the text is „Gesetzestext (Arbeitsdokument ParlDion)". The
  „Initiativantrag (elektr. übermittelte Version)" also holds the reasons. The
  Bundesrat's motions call it „Gesetzesantrag" or „Antrag".
- The HTML is Word output in windows-1252 or UTF-8: read the charset from the
  header, then from the document's own meta tag (`decodeHtml.ts`).
- Among a draft's annexes `imfname_*.pdf` is a scan, `fname_*.pdf` is not.

### The Verlauf

**A record has one of two shapes.** A Ministerialentwurf and an Ausschussbericht
carry `stages[]`. An item in the procedure (Vorlage, Antrag, Petition, …) carries
`phase[]`, each with a `name` and its own `stages[]`. A reader that looks for the
other shape finds nothing and gets no error.

Eight names of steps occur: Einlangen, Erste Lesung, Ausschussberatungen and
Plenarberatungen, each with „NR", and all but Erste Lesung with „BR"; an Antrag
opens with „Einbringung NR". A step can come twice, when an item went back to the
committee. The stages are therefore **not in order of time**: sort by date and
keep ties in place.

| Step | Wording of its stages |
|---|---|
| draft | „Ende der Begutachtungsfrist …", then „Regierungsvorlage (`<a href="/gegenstand/XXVIII/I/474">474 d.B.</a>`)" |
| Ausschuss | „23. Sitzung des Nationalrates: Zuweisung an den Budgetausschuss", „Budgetausschuss: Bericht 108 d.B."; written evidence as „… Beschlussfassung auf Einholung schriftlicher Stellungnahmen im Rahmen einer Ausschussbegutachtung" and „Antrag auf Einholung einer Stellungnahme von … - angenommen" |
| Plenarberatungen NR | „Beschluss im Nationalrat 48/BNR", „Übermittlung des Beschlusses an den Bundesrat" |
| Einlangen BR | „Einlangen im Bundesrat (Frist: dd.mm.yyyy)", „Mitwirkungsrecht des Bundesrates" |
| Ausschussberatungen BR | the report, „… des Bundesrates: Bericht 11666/BR d.B." |
| Plenarberatungen BR | „980. Sitzung: Antrag, keinen Einspruch zu erheben, angenommen", „Beschluss im Bundesrat 48/BNR" |

**A draft's link forward names only Vorlagen.** In GP XXVIII 96 of 132 drafts
have one, all to an `I`. A draft whose text came back as an Antrag has no link
in either direction (`docs/research/begutachtung-uebersprungen.md`).

**A decided law that was not promulgated** can have a stage of its own, „Keine
Kundmachung des Gesetzesbeschlusses aufgrund eines Formalfehlers sowie
Einbringung eines neuen Antrages (416/A)" (80 d.B. of GP XXVIII). Not every
case has one: 1435 d.B. of GP XXVII ends with the Bundesrat's Beschluss.

**The committee's vote** stands in the record of its report
(`/gegenstand/<GP>/I/<n>`, `DOKTYP` `AUB`) as a stage „…ausschuss: Antrag auf
Annahme des (un)veränderten Gesetzesvorschlags Dafür: …, dagegen: …". The
report's `vote` is empty. In a report that refuses („Antrag auf Kenntnisnahme
eines ablehnenden Ausschussberichts") „Dafür" is a vote for the refusal.

**The movers of an Abänderungsantrag** stand in the motion's own record,
`/gegenstand/<GP>/AA/<nr>?json=True`, with their `frak_code`. The Vorlage's
Verlauf links the motion and names persons only.

**The Bundesrat's decision and its vote.** The stage reads „980. Sitzung:
Antrag, keinen Einspruch zu erheben, `<b>angenommen</b><br>`Dafür: ÖVP, SPÖ,
NEOS, dagegen: FPÖ, GRÜNE" („dagegen: -" is nobody). Measured on the 137
Vorlagen of GP XXVIII and 440 of XXVII with that step (05.12.2026):

- Beside „keinen Einspruch zu erheben" there are „Zustimmung in Angelegenheiten
  des selbständigen Wirkungsbereiches der Länder", „Zustimmung zu
  Verfassungsgesetzen bzw. -bestimmungen", „Zustimmung zur Frist für die
  Erlassung der Ausführungsgesetze", „Zustimmung zu erteilen" and, on treaties,
  „… Erfüllungsvorbehalt". One record can carry several.
- Instead of the clubs a word can stand: „Einstimmig" (up to the 944th sitting
  „Einhellig"), „mehrstimmig", „Namentliche Abstimmung (…)", each with or
  without a remark in brackets.
- **„OF" are members of the Bundesrat without a club,** in remarks also „A". It
  stands in no vote of the Nationalrat.
- Sixteen records end with „Fristablauf im Bundesrat" instead of a decision.
- Motions of single members („Antrag der Bundesräte …, …/GO-BR/…") and
  Entschließungsanträge stand in the same step, name persons and are not the
  decision.

**The Einspruch** is „Antrag, Einspruch zu erheben, angenommen", and an item of
its own (`EBR`). A treaty titled „Einspruch der Republik Österreich gegen …" is
none.

### How the clubs voted

`content.vote` on a Vorlage, `null` until the third reading: `result[]` with
one entry per club (`text`, `infavor`, `fraction`), `infavor` for whether the
bill carried, and `text` and `comment` in Parliament's words. List 101 carries
the same in the columns 31 to 35.

- **Where there is no record by club,** `result` is empty and `text` holds a
  word: „Namentliche Abstimmung", „mehrstimmig", „Einstimmig" (`code` then
  starts with `_`). The comment's format changes between periods; nothing is
  parsed from it.
- **It is one vote on the whole bill at the end,** never per §. A club can vote
  against a law whose Abänderungsantrag it wrote.
- **`fraction` is the club's seats, not votes cast.** A roll call counted 176
  and 163 votes of 183 seats: do not add them up.
- **It belongs to the Vorlage.** Reports and the `BNR` items have none. Among
  Anträge only those voted on directly in plenary have one. On a treaty and on
  a refused motion the field is empty; the vote stands in a stage („37. Sitzung
  des Nationalrates: Genehmigung Dafür: …"). The vote on an Abänderungsantrag and
  a refusal in the second reading are stages too.
- Coverage of finished Vorlagen by club (24.09.2026): 108 of 110 in GP XXVIII,
  360 of 361 in XXVII, 398 of 423 in XX. The vote lines of GP XX and XXI write
  „F" and „L" for the clubs of that time.

### Topics

`topics`, `headwords` and `eurovoc` share one shape: `{rendertype: "bubbles",
data: {bubbles: [{label, link}]}}`. Topics are policy fields, 1 to 5 per draft.
A label can contain a comma („Klima, Umwelt und Energie").

**A new draft arrives without the keys** and is tagged days later: read on
23.12.2026, one was tagged within 5 days, and another had no topic after 13.
A missing key means „not tagged yet".

### Speeches

A stage „Wortmeldungen in der Debatte" (steps „Plenarberatungen NR",
„Plenarberatungen BR", „Erste Lesung NR") carries `reden.data.rows[]` as
`[nameCell, kind, protocolRefs[], video]`.

- `nameCell` is HTML: a link to `/person/<n>`, the name with titles (sometimes
  `<sup>`), the club in brackets, in the Bundesrat club and Land („(V/W)", the
  Länder as B, K, N, O, S, St, T, V, W). Members of the government have their
  office before the name (BM, StS, VK, BK), others PRRH and VA.
- `kind`: Pro, Contra, Regierungsbank (also „Regierungsbank Staatssektretär"
  (sic) and „ressortfremd"), Wortmeldung, tatsächliche Berichtigung, Erwiderung
  on one, Antragsteller, or empty.
- `protocolRefs[]`: `{gp_code, sitzung_id, fund_von, fund_bis, url, title}`,
  usually one, up to three. `video` is missing in older periods.
- **One step can hold several tables:** two sittings, or a budget's chapters
  (sixteen on 495 d.B. of GP XXVIII). The record does not say what each debate
  of one sitting was about.
- A few debates have only their protocol pages (`fsth[]`) and no table. A table
  in „Ausschussberatungen NR" is no plenary debate.
- The stage before links the sitting, in the Nationalrat also its agenda
  („Auf der Tagesordnung der …").

### Articles of the Parlamentskorrespondenz

`correspondence[]`: `{additional, title, date, url:
"/aktuelles/pk/jahr_2021/pk1022#XXVII_I_01042"}`. A step's own list is a subset
of the item's: Parliament's placing of the article. The anchor is the article's
section about this item. 43 % of the articles cover several items, so **the
title can be about another one.** `additional` is `false` on every link seen
(08.12.2026).

On the article's page each item's anchor is an empty `<a
id="XXVII_A_04095"></a>`, often followed by an `<h2>` that names this item. The
page repeats itself once as escaped JSON (`\u003Ca id=…`).

### A Stellungnahme's record

`/gegenstand/XXVIII/SNME/3262?json=True`; on a Vorlage `/SN/`, and so on by the
types under „List 142".

- **A text typed into the web form is inline** (`content.statement`, HTML). An
  uploaded one has `statement: null` and a PDF in `documents[]`. No document is
  therefore an answer: of 60 statements on 132/ME, 14 had a PDF (16.09.2026).
  The channel decides this, not the kind of submitter.
- Two shapes of the PDF's address: `/dokument/XXVII/SNME/81457/imfname_….pdf`
  and `/PtWeb/api/s3serv/file/{uuid}`, which has no extension; only `type:
  "PDF"` says what it is.
- The number in the address counts through the period and is not the one in the
  citation: `476/SN-88/ME` is `SNME` 3699.

### Petitionen, Bürgerinitiativen and Volksbegehren

List 101 with `ITYP` `PET` or `BI`, or `I` with `DOKTYP` `VOLKBG`. Measured on
616 Petitionen and Bürgerinitiativen of GP XXV to XXVIII and all 85
Volksbegehren (15.11.2026, `pnpm corpus:anliegen`):

- **Open or closed:** `statementsstate` for Stellungnahmen, `approvalstate` for
  Unterstützungen. On a Volksbegehren the second always reads „9 Keine
  Zustimmung … möglich". There is no Frist. Parliament's forms are the item's
  page with `?selectedStage=101&persForm=1#persForm` (Stellungnahme) and
  `?selectedStage=103&appForm=1#appForm` (Unterstützung).
- **`status` is no outcome.** `number` 5 stood on 92 items without an ending,
  and `description` is the last stage. It holds for one thing: a Bürgerinitiative
  carried over („Verhandlungsgegenstand der nächstfolgenden GP gem. § 21
  Abs. 1a GOG (5/BI/XXVI. GP)") names its successor, which names it back in
  `reference[]`. This exists from GP XXIV on. Petitionen are never carried over.
- **`names[]` carries private persons:** the „Erstunterzeichner(in)" of a
  Bürgerinitiative, beside „Petition überreicht von" for members of the
  Nationalrat. The function's text decides which it is, not the item's kind.
- **Stage texts name persons too:** „Antrag auf Einholung einer Stellungnahme
  von …" has a free-text addressee, 222 of 1,796 with a person behind a „;".
  Motions name members of parliament, and old records name journalists („siehe
  auch …").
- **Wordings vary.** The forwarding is „Ersuchen an den Präsidenten" or „… an
  die Präsidentin". Before GP XXV the Sammelbericht is a stage of its own in
  five spellings. A vote is „Dafür: ÖVP, …, dagegen: …" or, in GP XXV,
  „mehrstimmig ( dafür S, V; dagegen F, G, N; … )". A bare „220. Sitzung des
  Nationalrates" on five items of GP XXIV is dated after the period and dates
  nothing.
- **Petitionen to the Bundesrat** (`PET-BR`) stand under
  `/gegenstand/BR/PET-BR/<nr>` whatever the period column says: take `HIS_URL`.
  Their citation carries the year („56/PET-BR/2024"), their stages have a
  vocabulary of their own (listed above `BR_ARRIVAL` in `anliegen.ts`), and
  „Keine Veröffentlichung der Dokumente" is an archive mark of 28.08.2014.

### Licence of Parliament's data

Each dataset page under `/recherchieren/open-data/daten-und-lizenz/` states its
own terms (read 23.09., 30.09., 14./15.11., 04.12. and 05.12.2026):

- **The stations after the Begutachtung** (Regierungsvorlagen, Anträge,
  Beschlüsse, Ausschussberichte): „die Ergebnislisten der Filter und der API"
  and the Geschichtsseiten are **CC BY 4.0**, the documents are „freie Werke".
  The page on Anträge names Abänderungsanträge and committees' motions
  expressly.
- **The data of the Begutachtung itself carries no grant.**
- **Everything about Stellungnahmen is excluded** („sämtliche Informationen zu
  Stellungnahmen"), from free use and from the licence alike. „Aktuelle
  Beteiligungen" (list 143) adds „Ministerialentwürfe und Stellungnahmen fallen
  nicht darunter".
- **Petitionen and Bürgerinitiativen:** lists and Geschichtsseiten CC BY 4.0,
  without the statements. For Volksbegehren no dataset is named.
- **Parlamentskorrespondenz:** CC BY 4.0, text included. **Stenographische
  Protokolle:** free works. **Videos of the Mediathek:** no open licence.
- data.gv.at tags some of these datasets CC BY 3.0 AT (entries of June 2024);
  Parliament's own pages say 4.0 and are the licensor's word.

What the monitor shows under which licence: `docs/decisions/legal.md` and
`/quellen`.

---

## RIS

```
GET https://data.bka.gv.at/ris/api/v2.6/Bundesrecht?Applikation=…
GET https://data.bka.gv.at/ris/api/v2.6/Landesrecht?Applikation=…
```

The application is a parameter, not an endpoint. `Bundesrecht` accepts
`BrKons`, `BgblAuth`, `BgblPdf`, `BgblAlt`, `Begut`, `RegV` and `Erv`.

**Common parameters:** `Suchworte` (full text), `Titel` (loose: finds words,
never a join), `Seitennummer` (from 1), `DokumenteProSeite`
(`Ten`/`Twenty`/`Fifty`/`OneHundred`), `ImRisSeit` (`EinerWoche` to
`EinemJahr`), `Sortierung.SortedByColumn` and `Sortierung.SortDirection`. The
time an answer takes grows with the hits per page.

**The answer:** `OgdSearchResult.OgdDocumentResults` with `Hits` and
`OgdDocumentReference[]`. Each document has `Data.Metadaten.{Technisch,
Allgemein, Bundesrecht | Landesrecht}` and `Data.Dokumentliste.ContentReference[]`
with the files (`ContentUrl[]`: `DataType` `Xml`, `Html`, `Rtf` or `Pdf`, and
`Url`).

| Trap | What happens |
|---|---|
| **An error comes with HTTP 200** | as `OgdSearchResult.Error`. A deliberately wrong enum value lists the valid ones in the message |
| **Unknown parameters are ignored** | `Paragraf=9` and `Abkuerzung=GSpG` (BrKons), `Teil` and `Jahrgang` (BgblAuth), `Begut.Gesetzgebungsperiode`: each returns the whole corpus |
| **An array of one is no array** | `ContentReference` and `ContentUrl` are then a bare object, `item` a bare string: wrap before looping |
| `Hits` is text | `{"@pageNumber":"1","@pageSize":"10","#text":"4566"}` |
| A page after the last answers HTTP 500 | count the pages from `#text` |
| **Paging is not stable within a tie** | records with the same sort value change places between two pages: 47 pages returned 4,621 documents and 4,602 records (18.11.2026). For Begut, ask `InBegutachtungAm=<day>` for each day with a double (`begutCollector`) |
| An ID holds no data | in `BEGUT_COO_2026_100_2_…` „2026" is no year |

**Documentation:** the help pages are empty. The reference is
`data.bka.gv.at/ris/api/v2.6/Content/Examples.zip` (with every enum) and the
XSDs under `data.bka.gv.at/ris/ogd/v2.6/XSD/`.

**What changed:** `GET …/v2.6/History?Anwendung=Begut&AenderungenVon=2026-08-01`
(`AenderungenBis`, `IncludeDeletedDocuments`). Not used.

**Licence:** the answer states none. The dataset „RIS Daten Version 2.6" of the
Bundeskanzleramt on data.gv.at puts all its distributions under **CC BY 4.0**
(read again 04.12.2026).

### Begut

One record is one Begutachtung of the Bund: Gesetze **and** Verordnungen.
Drafts of the Länder are not in it. 4,574 records on 17.09.2026: 3,012
Verordnungen (65.9 %), 1,527 Gesetze and 35 without a word for the type in the
title. The kind is no field and is read from the title. Parliament's list 81
therefore knows about a third of them. The first records date from December
2003 (a single one names a Frist that ended on 20.09.2002); old ones stay.

Further parameters: `InBegutachtungAm=yyyy-MM-dd`, `EinbringendeStelle` (the
ministry's code; it changes with every government, and the official list lags).

```
Technisch:   ID, Applikation, Organ, ImportTimestamp (always empty)
Allgemein:   Geaendert, DokumentUrl
Bundesrecht: Kurztitel, Titel,
             Begut: EinbringendeStelle, BeginnBegutachtungsfrist, EndeBegutachtungsfrist,
                    Abkuerzung, Schlagworte
```

- **There is no reference to Parliament:** no period, no number, no address.
- **The Frist can be missing.** Such a record sorts first and is invisible to
  `InBegutachtungAm`, so a count of open drafts is a lower bound.

| `ContentType` | Document |
|---|---|
| `MainDocument` | the draft's text, one per record, always with Xml and Html |
| `Letter` | the Begleitschreiben |
| `Material` | Erläuterungen, Textgegenüberstellung, Vorblatt/WFA |
| `Attachment` | annexes |
| `EmbeddedAttachment` | inline pictures, thousands per hundred records: drop them first |

**Classify by `ContentType`; within `Material` only the name is left.** It is
the ministry's free text, with typing errors („TGÜ", „TGG",
„Textgegenbüberstellung"), abbreviations („Erl", „EB"), bundles („Materialien")
and letters in decomposed Unicode, which need NFC. The patterns are in
`server/utils/ris/risRecord.ts`.

| Present in (17.09.2026, `pnpm corpus:verordnungen`) | Verordnungen | Gesetze |
|---|---|---|
| Erläuterungen | 72.1 % | 68.2 % |
| Begleitschreiben | 79.4 % | 84.8 % |
| Textgegenüberstellung | 16.1 % | 44.8 % |

**The Begleitschreiben says where to send a Stellungnahme** and for a
Verordnung is the only place that does. It is mostly a scan: 34 of 40 had no
text layer, and the readable ones name an official's work e-mail address. It is
linked, not read.

### RegV

The Regierungsvorlagen, 2,685 since 2003 and 198 in GP XXVIII (10.12.2026).
IDs `REGV_…`; the block `Bundesrecht.RegV` holds `EinbringendeStelle`,
`Beschlussdatum` (the Ministerrat's day) and `Schlagworte`; the documents are
built as in Begut. Filter: `BeschlussdatumVon`, `BeschlussdatumBis`.

**It carries no number of Parliament's (d.B.).** `Titel` is the long title. The
join to Parliament's item is `server/utils/search/regvJoin.ts`.

### BgblAuth

The authentic Bundesgesetzblatt since 01.01.2004. The main document is the same
legislative XML as in Begut (`<absatz typ="novao1">`, `<gldsym>`), so one parser
reads both.

| Field of `Bundesrecht.BgblAuth` | Example |
|---|---|
| `Technisch.ID` | `BGBLA_2026_I_69` |
| `Teil` | `Teil1` laws · `Teil2` Verordnungen · `Teil3` treaties |
| `Bgblnummer` | `BGBl. I Nr. 69/2026` |
| `Ausgabedatum` | `2026-07-29` |
| `Gesetzgebungsperiode` | `XXVIII` |
| `Regierungsvorlage.item` | `"525"`, one or a list; **absent** on a law from an Antrag. A motion of the Bundesrat stands here too (44/2015: 452) |
| `Initiativantrag.item` | `408/A` |
| `AusschussberichtNationalrat` | the only field that names a committee's own motion (156/2024: 14) |
| `DatumNationalrat`, `DatumBundesrat` | day of the Beschluss |

- **A year is read with `VonKundmachungsdatum` and `BisKundmachungsdatum`.**
  `Teil` and `Jahrgang` are ignored: the pages mix all three parts and the
  first hit is not Teil I. Choose by the ID (`BGBLA_{year}_I_`).
- **`Bgblnummer` is exact only as the full citation.** `BGBl. I Nr. 44/2025`
  finds one record, `44/2025` three.
- **`Suchworte`:** a phrase in double quotes is a phrase, a bare word is one
  word form (`Grundsatzbestimmung` and `Grundsatzbestimmungen` answer
  differently), and a document ID finds that document.
- **The HTML prints each Absatz twice,** once with abbreviations („Abs. 8") and
  once spelled out for screen readers („Absatz 8").
- The Frist a law sets the Länder stands only in its text: „Die
  Ausführungsgesetze der Länder sind binnen … zu erlassen."

### BrKons

The consolidated Bundesrecht: **one document per paragraph and version**, not
per law. About 441,000 documents.

| Field of `Bundesrecht.BrKons` | Example |
|---|---|
| `Technisch.ID` | `NOR11004660` |
| `Gesetzesnummer`, `Abkuerzung` | the law; `GSpG` |
| `ArtikelParagraphAnlage`, `Paragraphnummer` | `§ 5`, `5` |
| `Inkrafttretensdatum`, `Ausserkrafttretensdatum` | the days between which this version applies |
| `StammnormPublikationsorgan`, `StammnormBgblnummer` | the law's own Bundesgesetzblatt |
| `Kundmachungsorgan` | `BGBl. Nr. 620/1989 zuletzt geändert durch BGBl. I Nr. 187/2022` |
| `Aenderung` | `BGBl. Nr. 532/1993 (NR: GP XVIII RV 1130 AB 1170 …)`: every amendment with its Vorlage („RV") or motion („IA 951/A") |
| `Typ` | `BG`, `V`, `K`, `Vertrag – Multilateral`, … |
| `Eli` | the paragraph's stable address |

**Filters that work:** `Gesetzesnummer`, `Fassung.FassungVom=yyyy-MM-dd` (the
law as of that day), `Kundmachungsorgannummer`, `Titel`, `Suchworte`. None
filters by §: `Paragraph` and `Paragraph.Von` are ignored (03.10.2026).
`Kundmachungsorgannummer` is a number without its Teil: 84/2001 finds one
law of Teil I and one of Teil III, and one Bundesgesetzblatt often creates
several laws.

- **A day cannot stand for „before" and „after".** Amendments are often
  retroactive: GSpG § 20 was promulgated on 06.12.2022 and applies from
  01.01.2022, so the version of the promulgation's day is already the new one.
  Take the version whose `Kundmachungsorgan` names the law, and the one it
  replaced.
- **„zuletzt geändert durch" names the law's latest amendment,** not the author
  of this paragraph's text. A version can also carry an earlier amendment that
  took effect on the same day.
- **Two documents can stand under one label on one day** (ASVG § 615 on
  10.08.2004; several „Art. 1" of the Bankwesengesetz). A mistyped year can
  leave a gap between two versions.
- Versions that are promulgated but not yet in force are in the list, and RIS
  rewrites versions in place.
- `Titel` can contain markup („`<br/>`StF: …").

**Finding an EU act in the law.** `Suchworte="2009/31/EG"` as a phrase,
`Fassung.FassungVom` and `OneHundred`; each hit is one paragraph, and
`Hits.#text` says whether there are more. Write the number as the laws do
(`bundesrechtPhrase`): „2024/1069" since 2015, „94/22/EG" before. Up to 1998 the
year has two digits and the suffix varies, so search for the number alone. Hits
of the `Typ` `Vertrag …` and `Vereinbarung …` list acts without transposing
them, and an ordinary law can merely mention one (`transposesAct`).

### LrKons and LgblAuth

The Länder's law in force and their Landesgesetzblätter, under `Landesrecht`.
Parameters as in BrKons and BgblAuth, plus one flag per Land,
`Bundesland_SucheIn<Land>=true`: `Burgenland`, `Kaernten`, `Niederoesterreich`,
`Oberoesterreich`, `Salzburg`, `Steiermark`, `Tirol`, `Vorarlberg`, `Wien`.

```bash
curl -s "https://data.bka.gv.at/ris/api/v2.6/Landesrecht?Applikation=LrKons&Bundesland_SucheInKaernten=true&Suchworte=%222000%2F43%2FEG%22&Fassung.FassungVom=2026-09-08&DokumenteProSeite=OneHundred"
```

- **The metadata sit elsewhere:** `Metadaten.Landesrecht` with `Kurztitel`,
  `Bundesland` and the blocks `LrKons` (as `BrKons`; IDs `LKT…`, `LWI…`) or
  `LgblAuth`. A reader of the Bund's block finds nothing and reports no error.
- **`Typ` is spelled per Land:** „LG", „Gesetz", „V".
- **One § has a filter here:** `Gesetzesnummer` with `Abschnitt.Typ`
  (`Paragraph` or `Artikel`), `Abschnitt.Von` and `Abschnitt.Bis`. They take
  digits only, so § 5, § 5a and § 5b come together.
- **LgblAuth:** `Lgblnummer`, `Typ`, `EuropeanLegislationIdentifier`, and above
  the block `Kundmachungsdatum`. Whether a law names its Vorlage, Antrag,
  Ausschussbericht or „Materialien" differs per Land, and an absent field says
  nothing (`LgblLawMeta` and `routeOf` in `server/utils/laender/landLaws.ts`).
- **Titles are untidy:** they can start with a space or contain a line feed;
  Kärnten's Kurztitel carry the abbreviation, Tirol puts „Tiroler" last. An old
  version carries the law's present name.
- **The head document (`§ 0`) carries the law's EU record:** an
  „Umsetzungshinweis" and, per Novelle under „Änderung", its Richtlinien, older
  ones without a CELEX number. **It has no versions:** asked for a day before a
  Novelle, it lists that Novelle already.

---

## What the ministries attach

### The Textgegenüberstellung

A standard annex, set by a circular of the BKA of 27.03.2002 (GZ
600.824/003-V/2/2001): two columns, „Geltende Fassung" and „Vorgeschlagene
Fassung", the headings repeated on every page, unchanged passages shortened to
a designation and dots („2. bis 26b. …").

**Where it is.** All 132 Ministerialentwürfe of GP XXVIII, 10.09.2026:

| RIS | Parliament: PDF and HTML | PDF only | nothing |
|---|---:|---:|---:|
| a readable table (65) | 64 | 1 | 0 |
| page images (44) | 0 | 44 | 0 |
| no annex (23) | 9 | 3 | 11 |

So „no annex in RIS" is not „no annex". Two of 240 RIS records publish it in
parts („(Verordnung)" and „(Anlagen)"). Vorlagen carry it inconsistently, as
HTML (518 d.B.), as PDF only (447 d.B.) or not at all (531 d.B.).

**Why some annexes are images.** The ministry makes the annex and sends it to
RIS as DOCX or as PDF; the format is its own choice. From a PDF, RIS makes an
HTML with one GIF per page and no text (RIS, on request, 24.11.2026; examples
BEGUT_570160E7_BFF5_455F_8FA8_7413FB1C9B5F for a PDF and
BEGUT_F2F0AF89_6E87_449F_A706_0D66F9C28E4A for a DOCX). The same holds for its
other documents. **The listing tells them apart:** a document made from a DOCX
has an `Rtf` file, one made from a PDF has not (263 of 263 and 353 of 353,
24.11.2026). The PDF itself has a full text layer.

**The table in the XML:**

- One `<table>`; the first row is the pair of headings (`<ueberschrift
  typ="tgue">`), `colspan="2"` spans both columns, an empty left cell is an
  insertion, an empty right one a deletion.
- `<gldsym>` holds the § and `<symbol>` the Ziffer. **One row can carry two that
  differ:** the standing „§ 7." left and the renumbered „§ 8." right.
- `<span style="background:yellow">` is the ministry's own mark for a change. It
  is **not complete:** it misses a difference in 1,395 of 8,430 pairs of rows
  (08.09.2026).
- The headings vary („Geltender Text", „Geltende Fassung nach Inkrafttreten
  EuGB-VVG"), or are missing; column widths change within a table.
- A nested table is mostly one of the law's own (`<absatz typ="tabtext…">`), and
  rows after an Anlage (`typ="anlage"`) belong to no §.
- What stands before the first § (table of contents, long title,
  Promulgationsklausel) has no key that both columns share.

**The PDF:** a page can be rotated in the text matrix while `/Rotate` is 0; the
columns are justified, and the right one ends well before the paper's edge; a
reprinted table of contents lists paragraphs the annex never prints; the
editorial note reads „(Anm. : aufgehoben durch …)" with a space before the
colon.

**A row that only ends in dots is not an omission:** in the PDF a row is a whole
paragraph, and many end with an omitted last Absatz.

**It is written by hand and has errors of its own:** typing errors against the
same draft's text, placeholders („BGBl. I Nr. xxx/2025"), other quotation marks,
sometimes a superseded version on the left.

### The Vorblatt and the WFA

A `Material` document, found by its name (`VORBLATT_NAME` in
`server/utils/eu/vorblatt.ts`). In GP XXVIII 151 of 154 drafts have one, 149
with text. **Only its PDF has text;** the XML and HTML are page images. Read it
page by page: the footer „2 von 12" can stand between a heading and its
sentence.

- **The name also catches Erläuterungen** filed under it, and two PDFs carry a
  text layer of garbage.
- **A draft can have several,** one per Artikel or law, and a Sammelgesetz's WFA
  repeats its sections per part (33 times in 116/ME of GP XXVIII).
- **A simplified WFA** („Vereinfachte wirkungsorientierte Folgenabschätzung")
  has no page „Vorblatt" and no section „Wesentliche Auswirkungen".

| Section | Form |
|---|---|
| „Ziele" (page 1, under „Vorblatt") | „Ziel 1: …", „Ziel 2: …", then „Inhalt" with „Maßnahme 1: …" |
| „Verhältnis zu den Rechtsvorschriften der Europäischen Union" | one of the WFA tool's fixed sentences (on 146 of 154) |
| „Wesentliche Auswirkungen" | one of two fixed sentences, below |

**„Wesentliche Auswirkungen"** is a line of exactly these words, followed by

- „Das Vorhaben hat wesentliche Auswirkungen auf folgende
  Wirkungsdimension(en):" and one name per line. Ten names occur
  (`WFA_DIMENSIONS`, `shared/types/wfa.ts`). The WFA-Grundsatz-Verordnung has
  nine dimensions (§ 6 Abs. 1) beside the financial effects (§ 6 Abs. 2); the
  tool prints shorter names.
- „In den Wirkungsdimensionen gemäß § 17 Abs. 1 BHG 2013 treten keine
  wesentlichen Auswirkungen auf.", often over two lines.

Only this section decides. The sentences also occur in running text, a later
section can be headed „Unternehmen" although the Vorblatt names nothing, and
the line after the list can look like a name („Finanzielle Auswirkungen pro
Maßnahme"). Free text under the heading, as in the Psychotherapiegesetz 2024,
is neither yes nor no. Of 518 PDFs with text, 250 name a dimension, 222 say
none, 46 say neither (03.12.2026, `pnpm corpus:wirkungsdimensionen`).

What „wesentlich" means is set in Anlage 1 of the WFA-Grundsatz-Verordnung
(BGBl. II Nr. 489/2012 idF BGBl. II Nr. 42/2026,
„Wesentlichkeitskriterien zu Wirkungsdimensionen"), to which § 5 Abs. 7 and 9
point: a threshold per subdimension, for example „Mindestens 10 000 betroffene
Unternehmen oder 2,5 Mio. € Gesamtbe- bzw. -entlastung pro Jahr" or
„Mindestens 1 000 junge Menschen sind betroffen". For the public budgets it is
„Vorhandensein finanzieller Auswirkungen", which is why 218 of the 250 name
„Finanzielle Auswirkungen" (read at RIS on 03.12.2026: NOR40276495,
NOR40276489, NOR40276491).

---

## The EUR-Lex Cellar

`GET https://publications.europa.eu/webapi/rdf/sparql?query=…` with `Accept:
application/sparql-results+json`. An answer takes about a quarter of a second.
The metadata is CC0 1.0 (legal notice read 04.11.2026).

```sparql
PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
PREFIX owl: <http://www.w3.org/2002/07/owl#>
SELECT ?d WHERE {
  ?w owl:sameAs <http://publications.europa.eu/resource/celex/32024L1275> .
  OPTIONAL { ?w cdm:directive_date_transposition ?d }
}
```

| Answer | Meaning |
|---|---|
| one binding per date | the transposition dates |
| one empty binding `{}` | the act exists and names no date (every regulation) |
| no binding | EUR-Lex knows no such act: usually a wrong citation („2022/689" for 2022/869) |

- **Several dates come without a label:** 50 of 168 directives with a date
  (04.11.2026). 2024/1275 answers 2025-01-01 and 2026-05-29, and the Cellar does
  not say which one is the general deadline.
- **Further fields of an act:** `work_date_document` (adopted),
  `resource_legal_date_entry-into-force`, and the title in German
  (`expression_title`; only some acts have `expression_title_short`). The full
  query is `transpositionQuery` in `server/utils/eu/cellar.ts`.
- **How an act came about** is in its dossier (`dossierQuery` in
  `cellarDossier.ts`). Act and dossier are linked in one direction or the other,
  depending on the act's age: ask both. The kind of a date (`EV` in force, `MA`
  applies, `MA/PART` in part, `PE` takes effect for the addressee) sits on an
  OWL axiom beside the date. Old acts lack pieces, for example the procedure's
  number: a missing one is unknown, not „did not happen".
- **A proposal's `file-status` is no state:** it says PENDING on 22 of 52
  withdrawn ones. The step `WDW_byCOM` dates a withdrawal (`cellarVorschlag.ts`,
  15.11.2026).

**CELEX from a citation:** `3` + year in four digits + `L` (Richtlinie), `R`
(Verordnung), `D` (Beschluss, Entscheidung) or `F` (Rahmenbeschluss) + number
in four digits. „Richtlinie (EU) 2024/1069" is `32024L1069`; „Verordnung (EG)
Nr. 1907/2006" is `32006R1907`, because after „Nr." the number comes first.

**A link for readers:** `https://eur-lex.europa.eu/eli/dir/2024/1069/oj/deu`
(`reg`, `dec`). EUR-Lex's pages are behind a bot check: they are linked, never
fetched.

---

## Steiermark: PALLAST's REST interface

The document system of Steiermark's Landtag, with an instance per period on
`https://pallast2.stmk.gv.at`: `pallast-p` (XIX. GP), `pallast-18-p`,
`pallast-17-p`. The reader is `server/utils/laender/steiermark.ts`. **At most
one request every ten seconds:** the operator asks for one every 5 to 10, and
faster reading meets the bot filter (403). The web pages and `robots.txt`
always answer 403 to a program.

| Call | Answer |
|---|---|
| `POST /pallast-p/api/pub/materials/documents/search` with `{"type":"BEGUTACHTUNGSVERFAHREN","sortField":"TS_SUBMIT","sortReverse":true}` | a bare array of `{uuid, subject, type, status}` |
| `GET …/api/pub/materials/documents/{uuid}` | the document: `subject`, `gz` (Geschäftszahl), `tsSubmit`, `tsApproval`, `datEvaluation` (the Frist), `type`, `status`, `governmentMembers`, `attachmentNotes` (HTML), `attachments: [{uuid, label, filename, mimeType, indLaw}]` |
| `GET …/documents/{uuid}/attachments/{uuid}` | one file, its bytes in `data` |

Other types: `REGIERUNGSVORLAGE` and `BESCHLUSS`; a search by Einlagezahl is
`{"ezOz":"1409"}`.

- **The bytes are a JSON list of signed numbers** (−75 is 181), about 3.7
  characters a byte.
- **There is no count and there will be none.** Without `pageSize` and `first`
  the search answers the whole period: 40, 82 and 90 Begutachtungen
  (07.12.2026). `first` counts rows from 0, not pages.
- **`status` is „Abgeschlossen" (`CLOSED`) on every row,** open drafts included.
- **A field without a value is left out.** `datEvaluation` („21.04.2026
  23:59:59") was missing on every draft until the version of December 2026 and
  is delivered since (3 of 3 on 14.12.2026).
- `uuid` is the `ref` of the web page (`/pub/document?ref={uuid}`), and a file's
  `label` is the name shown there. The label of a Stellungnahme names its
  submitter.
- Connections drop now and then without an HTTP answer; a retry succeeds.
- **Licence:** the interface's own description states none; the Landtag's entry
  on data.gv.at puts it under **CC BY 4.0**.

---

## From draft to law

A chain can be followed by program. Example: RIS
`BEGUT_COO_2026_100_2_1836568` ↔ 95/ME of GP XXVII → 2238 d.B. → 892/BNR → BGBl.
I Nr. 5/2024 (`BGBLA_2024_I_5`), the Informationsfreiheitsgesetz.

| Step | Key |
|---|---|
| Vorlage → draft | `content.preconst[]` = `{gp_code:"XXVII", ityp:"ME", inr:95}` |
| draft → Vorlage | the link in the draft's stage, or `preconst` read the other way round |
| Vorlage → law | `content.status.bgbllinks[]`, the entry whose link says `Abfrage=BgblAuth` (a „Kunsttext" stands beside it). Read the number from the link's `Dokumentnummer`; the title can lack the Teil |
| law → Vorlage | BgblAuth's `Gesetzgebungsperiode` with `Regierungsvorlage.item`: exact on 81 of 81 laws of GP XXVIII (03.10.2026) |
| paragraph in force → Vorlage | `Aenderung` in BrKons |
| RIS Begut ↔ draft | **no shared key** |

- **One draft can become several Vorlagen:** 58/ME of GP XXVII is 471 and 733
  d.B.
- **A missing `preconst` proves nothing.** 32 of 117 Vorlagen of GP XXVIII had
  none (18.09.2026), 126 d.B. not even the key.
- **A shared short title is no key.** 80 d.B. of GP XXVIII has the title of
  BGBl. I Nr. 65/2025, which came from the Antrag 416/A.
- **RIS Begut ↔ draft is a scored join** over the end of the Frist, its start,
  the ministry and the title (`server/utils/ris/risJoin.ts`). The start alone
  agrees in 72 % only: Parliament's Einlangen follows RIS by 1 to 14 days.
- **25 of 54 amendments sampled came from an Antrag** and so have no draft and no
  Textgegenüberstellung.

### How far back the chain reaches

Drafts (rows of list 81) and Vorlagen per period, 18.09.2026:

| GP | Drafts | Vorlagen | | GP | Drafts | Vorlagen |
|---|---:|---:|---|---|---:|---:|
| XIV | 19 | 355 | | XXII | 425 | 374 |
| XV | 5 | 374 | | XXIII | 233 | 176 |
| XVI | 297 | 270 | | XXIV | 545 | 496 |
| XVII | 335 | 382 | | XXV | 329 | 331 |
| XVIII | 451 | 462 | | XXVI | 163 | 117 |
| XIX | 114 | 96 | | XXVII | 353 | 365 |
| XX | 412 | 443 | | XXVIII | 135 | 117 |
| XXI | 391 | 291 | | | | |

**Both corpora are well populated from GP XVI on: what is missing is the link
between them.** All 297 drafts of GP XVI stop at the Begutachtung, although list
101 holds 270 Vorlagen of that period. Links appear first in GP XVIII (3 of 8
sampled) and are reliable from GP XX on (7 of 8). A number in the
Bundesgesetzblatt and a text in RIS exist from GP XXII on.

1. **That a draft has no Vorlage is evidence only where the period links any.**
   One draft of GP XVI and a shelved one of GP XX look the same.
2. **GP XIV and XV are incomplete in the list,** with 19 and 5 drafts for eight
   years.
3. **A full chain exists for about 2,183 drafts,** from GP XXII on. A rate must
   name this limit.

---

## Personal data in the sources

Private persons can be identified on three levels: list 142 (name), the record
of a Stellungnahme (name, postcode and town) and list 305 (supporters with name,
postcode and town). Texts typed into the web form are in the answer in full.
That an interface delivers something says nothing about whether it may be shown.
The rule is enforced by `server/utils/parliament/privacy.ts` and stated in
`docs/decisions/legal.md`.

**`TYP` (list 142, column 19) says how somebody registered, not what the name
is.** It was filled on all 106,626 rows measured (16.09.2026) and disagrees
with the name in both directions:

- **`P` with an organisation's name:** a person who files behind one („<GmbH>;
  <Vorname Nachname>"). No reading of the name finds these.
- **`I` with a person's name:** mostly institutions whose staff registered.
- **Non-public Stellungnahmen stand on both sides:** 955 of 3,459 `P` rows and 13
  of 2,866 `I` rows of GP XXVIII. Only the placeholder text marks them, and `P`
  may not be reported as „Privatpersonen".

So the flag can withhold a name and never publishes one.

Other places with persons' names: `names[]` and stage texts of Petitionen and
Bürgerinitiativen, the RSS of list 142, Begleitschreiben in RIS (an official's
e-mail address), and the labels of files in PALLAST.

---

## Not known

- Whether RIS changes `Geaendert` when a Frist is extended, and what
  `IncludeDeletedDocuments` returns.
- The rate limits of Parliament and RIS.
- What column 12 of list 81 („Engagement") counts.
