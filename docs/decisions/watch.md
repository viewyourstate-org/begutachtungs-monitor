---
paths:
  - "server/utils/parliament/**"
  - "server/utils/ris/**"
  - "server/utils/laender/**"
  - "server/utils/eu/**"
  - "server/utils/annex/**"
  - "server/utils/explanations/**"
  - "server/utils/wfa/**"
  - "server/utils/upstream/**"
  - "server/utils/lawtext/**"
  - "server/utils/kons/**"
  - "server/utils/diff/stationDocuments.ts"
  - "shared/utils/draftStations.ts"
  - "shared/utils/lawStations.ts"
  - ".github/workflows/**"
---

# Watched assumptions

Every reader rests on assumptions about someone else's format: a column's
position, a sentence a document always prints, a word a Land puts in its
titles. This file lists them, says what happens when one stops holding and
what, if anything, tells us. It is an index, not a second account: the
reasoning stays in the area file the last column names. What an entry
holds, and the other areas: `docs/decisions.md`.

Started 08.12.2026 from a read-only sweep over the readers, after the
Volksbegehren Wortlaut got its alarm (`anliegen.md`, „A refusal is said
three ways"). The rows marked ✓ were checked against the code that day;
the others are the sweep's reading, each with the place to confirm it.

## The rule

- **A new reader of someone else's format adds its row here in the same
  change,** as a new source adds its entry on `/quellen`. So does a change
  that makes a row's break louder or quieter, or gives it a watcher.
- **Silent and watched by nothing is a decision, not a default.** Such a
  row either gets a watcher, or the area file says why none is worth it.
  The list at the end is the open work.

## How to read a row

- **Breaks:** *loud* is a throw before anything is cached, a gate's
  refusal, a gap sentence („Nicht lesbar", „Gerade nicht abrufbar") or an
  unread step that is counted and said. *Silent* is a figure or a row that
  goes missing or turns wrong while the page looks whole. *Safe* is silent
  in the direction the rules allow: a weaker state, never a false claim
  (CLAUDE.md, „A claim about absence needs proof").
- **Watched by:** what tells the maintainer in production.
  - *Uptime* (`.github/workflows/uptime.yml`): the start page; the
    Stellungnahmen canary (`/bund/entwuerfe/XXVIII/8` names the
    Rechtsanwaltskammertag); each Land's `state` in `/api/laender`, which
    is `ok` whenever its `current()` read did not throw ✓, and once a day
    in `/api/laender?status=all`, the same for `all()`: its closed drafts,
    named „<land>-archiv" where only that fails, or single pages of it, or
    its archive alone (`unreadEntries`; 26.12.2026; below); the EU lists,
    on `initiatives: null` only ✓; the Wortlaut of every Volksbegehren of
    the running period.
  - *Drift* (`annex-drift.yml`, weekly): the Bund's annexes against a
    baseline. Its cache hides a document changed after it was first
    fetched.
  - *Calibration* (`route-calibration.yml`, weekly): the motion matcher,
    running period only.
  - *Journal*: a log line on the server, which nobody is told about.
  - *Nothing*: tests on recorded fixtures (`ci.yml`) and the nightly
    render on a cassette (`ssr-smoke.yml`) cannot see an upstream change,
    so they count as nothing here.
- **The closed drafts are asked once a day, not on every run**
  (26.12.2026, `uptime.yml`, `ASK_WHOLE`; `scripts/ci/landAlarm.ts`), after
  the nightly prewarm and on a run by hand. The answer reads about 95
  Landtag pages of Oberösterreich, which are held for two hours; asked on
  every run, each would fetch them again. Once a day costs that at most
  once, behind an answer from the cache. The price is the delay: a break
  shows once the last good pages have run out, after up to a day, and up to
  a day later for the next question; one on a settled year's or period's
  page alone after up to 14 days (`SETTLED_STALE_S`). Vorarlberg's page per
  Gesetzesvorhaben that gives no answer counts after a day as well, until
  then its last good reading stands (`vbgLastRead`), and at once after a
  restart; one that answers and does not read counts at once. A Land whose first
  read since a restart is under way (`reading`) is passed over, a blocked
  one is not.
- A server-side throw that answers 502 is loud on the page but tells
  nobody, unless an Uptime probe asks that page: the canary page serves
  its last good answer when the list fails.

## Parliament

| Place | Assumes | Breaks | Watched by | Decision |
|---|---|---|---|---|
| `listHeaders.ts`, `assertListHeader`; mappers `list81.ts`, `list101.ts`, `list142.ts`, `list143.ts` | Lists 81, 101, 142, 143 keep their columns at fixed positions | Loud for the asserted columns (502, nothing cached). ✓ Silent for list 101's vote column 31 (`VOTE_COLUMN`) and `VHG` (17), which are read but not asserted; `DOKTYP` (11) is not asserted either but held by its value (`foreignDoktype`), loud | Nothing (canary only for list 142) | `foundations.md`, „Every whole-list read is checked against the `count`" |
| `upstream/parliament.ts` `assertRowsMatchGp`, `statements.ts` `countOf` | The API ignores unknown filter keys, `showAll` stops at 100,000, `count` is the true total | Loud (502: filter not applied, list short) | Nothing | `foundations.md`, same entry |
| `privacy.ts` `classifySubmitter`, `orgAllowlist.ts`, `list142.ts` | A person files as „Nachname, Vorname[; …]", an organisation carries a keyword; the non-public placeholder's wording | Silent both ways: a new filing style can name a private person, or show an organisation as „Privatperson" | Uptime canary ✓ (only when every submitter degrades); `pnpm audit:classifier` on a code change | `legal.md`, „No private person is named." and the entries after it |
| `antragStatementCounts.ts` `countByAntrag` (15.12.2026) | List 142 filtered by `BEZUG_ITYP: ['A']` holds every Stellungnahme on the period's Anträge, each row naming its parent in columns 7–9 | Loud: a short list or a row of another parent is a 502, nothing cached, and the list says „Gerade nicht abrufbar". Safe above the cap: no number, said once | Nothing | `parliament.md`, „An Initiativantrag's row counts its Stellungnahmen" |
| `list142.ts` `pickStatementDocument` | The first PDF of a Stellungnahme's record is its own file | Silent where the first PDF is another file (a wrong file is linked); a record without a PDF links the page, safe | Nothing | none |
| `list101.ts`, `shared/utils/draftStations.ts`, `openVorlagen.ts` `STATUS_IN_PROCEDURE`, `antraege.ts` `ANTRAG_STATUS_IN_HOUSE` | `STATUS` has five codes: the API's legend names 2 and 5, 1 and 3 were read in September 2026, 4 is inferred from four cases (October 2026) | Silent: a new code drops a Vorlage or an Antrag from „now open" or puts it at the wrong station | Nothing | none |
| `detailJson.ts` stage constants (`HOUSE_DECISION_STAGE`, `BR_DECISION_FORMS`, `NO_PROMULGATION_STAGE`, …), `stationMap.ts`, `bundesratObjection.ts` | The Verlauf's phase and stage texts keep their German wording | Mostly safe: a step goes unread and the page shows the weaker state; the Einspruch says `unread`. No counter of unread stages on a draft's page | Nothing | `parliament.md`, „The Bundesrat's Einspruch is an event of the station Parlament" |
| `parliament/anliegen.ts` stage grammar | The committee's, plenary's and Bundesrat's steps keep their phrasing | Loud: an unknown stage is counted (`unreadStages`) and said. Silent where a known phrase changes its meaning | Nothing | `anliegen.md`, „No stage text is passed through." |
| `detailJson.ts` `isFilingOpen`, `filingPredatesSecondRound` (Vorlagen and, since 13.12.2026, Volksbegehren) | `statementsstate` is „1" while open; „9 … 1.8.2021" means not yet possible | ✓ Silent: any other value reads as closed, so an open window can vanish | Nothing | `parliament.md`, „§ 23b GOG-NR covers more than Vorlagen and less than everything." |
| `detailJson.ts` `parseVote` | `infavor` is true or false | ✓ Silent: a third state reads as „not in favour" | Nothing | none |
| `clubVote.ts` `CLUB_VOTE` | A step's vote reads „Dafür: A, B, dagegen: C" | Safe: any other wording gives no club vote | Nothing | `anliegen.md`, „No stage text is passed through." |
| `diff/stationDocuments.ts`, `shared/utils/lawStations.ts`, `namedInRv.ts`, `anliegenService.ts` `BEILAGE_GROUP` | Document groups keep their measured titles („Gesetzestext (Arbeitsdokument ParlDion)", „Erläuterungen", „Volksbegehren") | Partly loud (a text with no § is „Nicht lesbar"); a renamed group makes a station or a Beilage vanish, silent | Nothing | `comparison.md`, „Stations are recognised by a measured whitelist of exact document titles" |
| `detailJson.ts` `findRvLinks`, `extractBgblLink`, `bgblNumberOf`; `stationMap.ts` | A Ministerialentwurf's stages link its Vorlagen as `/gegenstand/…/I/…` | Safe: a changed link reads as „no Regierungsvorlage yet" | Nothing | `parliament.md`, „Building the station map from the Vorlage via `preconst`" (rejected) |
| `list101.ts` `THEMEN_COLUMN`, `topicsOfListCell` (15.12.2026) | List 101's column 22 carries the topics of Vorlagen and Anträge as a JSON string of labels | Loud for a moved column (header asserted). A reshaped cell is „unknown", counted and said under a topic | Nothing | `lists.md`, „Under a topic stand the Ministerialentwürfe, the open Vorlagen and the Initiativanträge" |
| `list101.ts` `clubsOfBetreff`, `vorlageDetailAssembly.ts` `committeeOfDescription` (17.12.2026) | An Antrag's Betreff in list 101 ends in „(ÖVP, SPÖ, NEOS)", known codes only; a committee's motion's description opens „Bericht und Antrag des …ausschusses über den Entwurf" | Safe: a Betreff without the list names no Klub and is counted in one „Nicht lesbar" sentence; a description of another shape names „einem Ausschuss"; a new Klub's code reads as no list at all and is counted the same way | Nothing | `lists.md`, „Eingebracht von" |
| `detailJson.ts` `parseShortinfo`, `parliament/topics.ts`, `mapInvitedBy` | Kurzinformation structure in tags; `topics.data.bubbles[].label`; „Übermittelt von" names an office holder | Topics are three-state, so a reshaped key is „unknown", loud enough. The rest safe | Nothing | `lists.md`, „A Ministerialentwurf's topic is Parliament's tag"; `legal.md`, „The member of the Bundesregierung who transmitted a draft is named" |
| `lawtext/parliamentHtml.ts`, `annex/wordTemplate.ts`, `parlDionAnnex.ts`, `explanationsHtml.ts` | Parliament's Word HTML keeps its style classes and headers; a published document never changes under its address (kept 30 days on disk) | Partly loud; a misclassified block is silent; a document changed later is silent for up to 30 days | Drift (annex path only) | `annex.md`, „Parliament's copy of an annex is translated into RIS's spelling at the door"; `foundations.md`, „Published documents are kept on disk" |
| `volksbegehrenWortlaut.ts` Wortlaut | The Beilage's opening sentence, „Begründung" and section „2." | Loud (`wortlautUnreadable`, „Nicht lesbar"). Silent: a name inside a demand of the right shape | Uptime ✓ | `anliegen.md`, „A refusal is said three ways" |
| `volksbegehrenWortlaut.ts` `resultOf` | Section 3's row „Österreich" | Safe: no count, a row links the ministry's table. Not said as a gap | Nothing | `anliegen.md`, „A Volksbegehren's rail starts at the Innenministerium" |
| `takenUpFinder.ts`, `takenUpGuard.ts` | The Erläuterungen' words for suggestions taken up; how they name a person | A miss is safe („found by search"). The person guard is silent: a new naming style passes | Nothing (`pnpm corpus:taken-up-unread` by hand) | `comparison.md`, „What the Erläuterungen say about the Begutachtung" |
| `explanations/*` (RIS XML, HTML, PDF) | Headings address Ziffer and §; the PDF's line rhythm | Loud where the PDF reader refuses or a Begründung cannot be attached; a misattached passage is silent | Nothing (harness rounds by hand) | `comparison.md`, „A change whose Begründung could not be attached says so" |
| `routeMatch.ts`, `lawtext/textMatch.ts` | Text overlap thresholds still separate true pairs | Silent: reads „Bisher keine Regierungsvorlage" | Calibration | `parliament.md`, „The calibration is re-measured every week" |
| `precedingDraft.ts`, `related.ts`, `skippedLaws.ts`, `namedInRv.ts` | Title similarity 0.50 finds a predecessor; for an Antrag, a draft's chain says where the draft went and `antrag-wording.json` what the wording check read (13.12.2026) | Safe by design: a negative is never a headline. A stale wording table keeps the doubt, safe; a draft's Kundmachung read wrongly sets the doubt aside, silently, and a law reads „ohne Begutachtung" | Nothing | `parliament.md`, „A positive from a constructed join (title similarity)", „For an Initiativantrag, a draft that went its own way …" |
| `parliament/phases.ts`, `debates.ts` `readDebates`, `speechOf`, `reduceSpeechTable` | A debate's speeches sit in `stages[].reden` as a table of four cells: the name linked to `/person/<n>` with „(Klub)" or „(Klub/Land)", the Wortmeldungsart, the protocol pages, the video; the phase names map to steps (`PHASE_STEP`) | Safe: a name without a member link shows „Name nicht übernommen", an unknown Klub code an empty cell, a phase of unknown name no debate — a weaker state, never a name the check did not pass | Nothing | `parliament.md`, the debates entry; `legal.md`, „A holder of public office is named …" |
| `correspondence.ts` `assignArticles`, `stepOfTitle` | `content.correspondence[]` and each phase's own list carry `{ title, date, url }` with an anchor to the item's part; a title names the chamber or the committee it reports on | Safe: an article no rule places stands under „Weitere Meldungen"; an anchor Parliament drops lands at the article's top | Nothing | `parliament.md`, the debates entry |
| `committeeHearing.ts` `reportHearingOf`, `committeeReportService.ts` | A committee's report („Berichterstattung", HTML) says a hearing in the measured words (§ 40 GOG-NR, „Auskunftsperson", „Hearing", „beigezogen", …) and a Sammelbericht names the items heard | Safe: a new phrasing is missed and the page says nothing, which claims no absence; no document yet or a PDF only is a gap sentence | Nothing (`pnpm corpus:anhoerungen` by hand) | `parliament.md`, the hearings entry |
| `committeeVote.ts` `committeeVoteOf` (26.12.2026) | A committee's report carries its vote as a stage „Antrag auf Annahme des (un)veränderten Gesetzesvorschlags", „Antrag auf Genehmigung" or „… Kenntnisnahme eines ablehnenden Ausschussberichts", then „Dafür: …, dagegen: …" with known Klubs or their letters; its `reference` names the item as `art` „HG" | Loud: a stage renamed or reworded, a new Klub's name, or a report that names no item is „Nicht lesbar" in the row. Silent: a new kind of motion that refuses the item under the words of one that adopts it, where the report's sentence is not read either | Nothing (`pnpm harness:committee-vote` by hand) | `parliament.md`, „How the committee voted …" |
| `plenaryDecision.ts` `findPlenaryDecision` (26.12.2026) | A treaty's or a refused motion's Verlauf states the Nationalrat's vote as „… Sitzung des Nationalrates: Genehmigung" or „Antrag, den (ablehnenden) Ausschussbericht zur Kenntnis zu nehmen, angenommen", then „Dafür: …, dagegen: …" | A remark beside the Klubs is loud („Nicht lesbar"). Silent: a stage reworded shows no row | Nothing (`pnpm harness:committee-vote`, section 7, by hand) | `parliament.md`, „Where there is no third reading …" |
| `detailJson.ts` `findCommitteeDates` | The committee's phase dates „Zuweisung an den …" and its „Bericht" stage | Safe: the rail names the step without a day | Nothing | `ui.md`, „The Parlament row lists the steps" |
| `parliament/anliegen.ts` `presenterEntriesOf` | A Petition's „Petition überreicht von" entries carry `name` beside `url: /person/<n>` | Safe: without the member link the row shows the Klubs alone | Nothing | `anliegen.md`, the presenters entry |

## RIS and the Bund's documents

| Place | Assumes | Breaks | Watched by | Decision |
|---|---|---|---|---|
| `konsLaw.ts`, `upstream/fetch.ts` `RisEnvelopeError`, `pages.ts` | RIS ignores unknown parameters, reports errors inside HTTP 200, `Hits` is true | Loud where guarded (throw, not cached) | Nothing | `lesefassung.md`, „Real states answer, outages throw." |
| `begutCorpus.ts` | The Begut list reads whole by page | ✓ A shortfall after the second pass is logged only | Journal (the drift harness reads RIS's list on its own and would see a stale list, not this shortfall) | `parliament.md`, „The RIS Begut list is read whole or the shortfall is said" |
| `risRecord.ts`, `vorblattService.ts` | Ministries name the Gegenüberstellung and Erläuterungen in the measured ways | Loud („Nicht lesbar", never a false „none"); a misnamed document silent | Drift | `annex.md`, „No Textgegenüberstellung among a draft's documents is „Nicht lesbar"" |
| `risJoin.ts`, `titleSimilarity.ts`, `ministryCodes.ts` | Frist ends match; ministry codes and lineage of GP XXVII/XXVIII (wrong for the next government) | Silent: no annex, a wrong „nur beim Parlament", a wrong Frist start; ambiguity matches nothing | Nothing (no match-rate watch) | `parliament.md`, „The RIS↔ME join weighs the end of the Frist highest" |
| `search/regvSearchService.ts`, `search/regvJoin.ts` (10.12.2026) | RIS's RegV: `BeschlussdatumVon`/`Bis` filter, `Titel` is the long title, documents as `MainDocument` and `Material` by name; Parliament's `description` is a Vorlage's long title | Mostly said: a record that joins to no page is counted („Nicht im Monitor"), an index or search that fails is „Gerade nicht abrufbar". Silent: a filter RIS starts ignoring widens the search (the extra hits join to nothing and are counted); a renamed `Material` falls back to RIS's own name as the place | Nothing | `lists.md`, „The full text searches the period in view" |
| `bgblJoin.ts`, `bgblVorlage.ts`, `bgblLaws.ts` | Teil I keyed by period and item; Teil II by title score | Safe: a miss reads „keine Kundmachung gefunden" | Nothing | `parliament.md`, „Never link a chain by short title" |
| `konsLaw.ts`, `konsTree.ts`, `risXml.ts`, `kons/novao.ts`, `konsGate.ts` | One document per §, `typ` attributes as measured | Loud by design: the engine refuses, the gate withholds | Drift (partly) | `lesefassung.md`, „Refusing beats coverage." |
| `annex/annexPdf.ts` and its neighbours | The two-column table of the BKA-Rundschreiben, a text layer, Parliament's stamps within 45 pt | Loud where a gate refuses; a wrong word set that passes the gate is silent | Drift | `annex.md`, „A Bund PDF annex is cut at an unread page" |
| `wfa/wirkungsdimensionen.ts`, `vorblattZiele.ts` | The WFA tool's fixed sentences | Loud for „Wesentliche Auswirkungen"; the „Ziele" lead safe | Nothing | `framing.md`, „The row „Wesentliche Auswirkungen"" |
| `lawtext/draftArticles.ts`, `titleLaws.ts`, `lawNames.ts` | The Promulgationsklausel and title shapes | Safe: an unresolved law is not named | Nothing | `parliament.md`, „A law is named from a title or a clause only by an exact match" |

## The Länder

| Place | Assumes | Breaks | Watched by | Decision |
|---|---|---|---|---|
| `burgenland.ts` `parseBgldPage` | Heading, `panel` blocks with `computedField1`, English dates, the UNID in the first attachment; in the archive the paragraph „Beschluss des Landtags, vom …, LGBl. Nr. …" (`OUTCOME_RE`) | Loud for heading, Frist and an empty list that shows a Frist or the field. Silent: a single panel without the field or a draft without the UNID link is skipped beside readable ones; a line on the outcome in another form, or with a number from 2015 on that RIS does not hold, makes the drafts say „gerade nicht abrufbar" (`unknown`), and one that names neither Beschluss nor LGBl leaves them to the title search | Uptime (running list and archive); the line: `pnpm harness:bgld-archive`, by hand | `laender.md`, „A Land's running list is empty only where …", „Burgenland's own line …" |
| `kaernten.ts` `parseKtnList` and the chain pages (not read since 24.12.2026, `closedSources.ts`) | „Entwurf eines …", the Geschäftszahl in file names, the Frist sentence; Vorlagen and Beschlüsse pages | Loud for headings and Frist. Silent: a draft without number or documents is skipped; the chain pages are outside `current()` | Nothing while it is not read | `laender.md`, „A Land whose drafts are not read …" |
| `kaernten.ts` `parseKtnVoList`, `parseKtnVoDetail` (not read since 24.12.2026) | Tile links, a Frist sentence or „innerhalb von N Wochen" in the letter | Silent at the detail; the whole read is swallowed under a budget in `current()` | Nothing | none |
| `niederoesterreich.ts` `parseNoeList` | Entry headings read „bis YYYY-MM-DD: Titel" | Loud for an empty list beside an entry link. Silent: a single entry in a changed form is skipped beside readable ones | Uptime | `laender.md`, „A Land's running list is empty only where …" |
| `oberoesterreich.ts` | `jahr`/`nummer` links, the Frist sentence, the Landtag page's section ids | Loud for headings, Frist, an empty list. Silent: changed Landtag section ids empty its statements and steps | Uptime (lists only) | none |
| `ooeVerordnungen.ts`, list and archive | The CMS's nested `li#link_<id>`, a draft's Frist in `p.grau`, the archive's years as an unbroken run of `<h2>` links, each year page's `<h1>` and heading sentence; a link id that rises with every upload | Loud for headings, a missing year, an entry without title or file, a „Begutachtungsfrist" not placed, an undated entry on the running list. Silent: a file overwritten by a draft no page lists any more is shown as the older draft's; a revised version whose „Hinweis" is worded anew stands as a draft of its own | Uptime (list and archive) | `laender.md`, „Oberösterreich's Verordnungsentwürfe come from its list and its archive …" |
| `salzburg.ts` current list | „N Einträge" on the page | Loud (stated count) | Uptime | none |
| `salzburg.ts` register and grouping | Table head, at least 500 rows; annex titles „… - Anlage/TGÜ" | The register's refusal is swallowed in `current()` and loud in `all()`; a new annex wording makes a draft of its own, silent | Uptime (the register's refusal, since 26.12.2026) | `laender.md`, measured figures („Salzburg title search") |
| `steiermark.ts` (PALLAST REST) | Undocumented JSON; a Stellungnahme's label carries the word in one of the spellings of `STATEMENT_WORD_RE`, an official paper's one of the words of `OFFICIAL_RE` (26.12.2026); a file that bundles them is labelled „Stellungnahmen Teil N", a bare number or range, or the bare plural; `datEvaluation` carries the Frist (since 14.12.2026 at the latest) | Loud for shape and rows. Silent: a changed label scheme miscounts Stellungnahmen, but shows no submitter's title: a label no rule knows stands as „Weitere Beilage" and is not read as the draft's text; a bundle labelled otherwise counts again as one private person; a dropped `datEvaluation` turns current drafts `fristUnknown` while `datenlage.ts` says the Frist is read | Uptime | `laender.md`, „Steiermark is read through PALLAST's REST interface" |
| `tirol.ts` list (not read since 26.12.2026, `closedSources.ts`) and Landtag record | Stated count of „Begutachtungsfrist"; each entry's link into the Landtagsevidenz gives its number; the record's `Allgemein` block; the rapporteur's and vote's phrasing | Loud for the list (stated count). An entry with no link has no row and is said beside the Land's rows and in its calendar (`withoutNumber`, 23.12.2026), with no alarm; an entry whose link leads elsewhere fails. Silent: should Tirol drop every link at once, each entry stands as a sentence. The record is not read since 15.12.2026 (the Landtag does not let programs read its Landtagsevidenz); its parser runs in the tests only, as the list's since 26.12.2026 | Nothing while neither is read | `laender.md`, „A Land whose Gesetzesentwürfe alone are not read …", „Tirol is read from the Land's list alone", „An entry a Land's list names without the number …" |
| `tirol.ts` decided text, `texts/read.ts` `plenumSource` (not read since 15.12.2026, row above) | The decided text is titled „Gesetz nach Beschlussfassung im Landtag …", its Anlagen „… - Anlage n" and the Vorlage's „Regierungsvorlage/Anlage n"; it ends with „Das verfassungsmäßige Zustandekommen wird beurkundet."; a scan carries its recognition as invisible text | Safe for a renamed title: no decided text, and the page compares with the Kundmachung as before. Loud for a scan without invisible text if no § is read („Nicht lesbar"). Silent: a renamed Anlage is taken for no Anlage and not said; a changed certification sentence reads as a change of the last § | Nothing (harness rounds by hand) | `laender.md`, „Where the Landtag publishes the text it passed …" |
| `tirol.ts` Verordnungen (data.gv.at) | Keyword id, office name, a Stellungnahme's file title | Loud for the envelope and the count. Silent: a renamed keyword or office shortens the list | Uptime (the refusal, since 26.12.2026) | none |
| `vorarlberg.ts` `parseVbgList` | `<h4>` blocks under the heading, each with a Frist and a numbered folder | Loud for an empty list under a Frist or a document | Uptime | `laender.md`, „A Land's running list is empty only where …" |
| `vbgVorhaben.ts` `parseVbgProjects`, `parseVbgProject` (26.12.2026) | The list's two `<h2>`, an entry per `avlr-standard-ap-mit-bild` with its `<h3>`; on a page the article `basis-artikel-content`, the Land's labels („Begutachtungsentwurf", „Regierungsvorlage N/YYYY - Teil A", „Gesetzesbeschluss N/YYYY", „Landesgesetzblatt Nr. N/YYYY vom …"), the Frist sentence, a heading with „Stellungnahme" | Loud for the list's headings and an empty list; one page that no longer reads is „Nicht lesbar" beside the others, named in the list, the feed and the calendar, and written to the server's log (`vbg Gesetzesvorhaben nicht gelesen`). Silent: a label in a new form counts as an unread document, and a page that contradicts itself has no stage; the draft's page says either | Uptime: the list and, once a day, each page of it that does not read (`unreadEntries`); a label or a contradiction no job reports | `laender.md`, „Vorarlberg is read from its page per Gesetzesvorhaben" |
| `wien.ts` | Section ids, „Auflagefrist", entry titles as `<h4>` or as a bold paragraph right before the „Auflagefrist" list, Stellungnahmen named `<number>s<n>.pdf` | Loud for the list; a title in another form merges two entries, refused as „Nicht lesbar" by the gate on one draft number per entry (14.12.2026, silent until then). Silent: a changed file name scheme gives zero Stellungnahmen without a gap | Uptime (list only) | none |
| `draftKind.ts`, per-Land title rules | A title names its kind in its first law word | Silent: a wrong kind picks the wrong reader and LGBl type | Nothing | none |
| `landTguService.ts`, `texts/read.ts` | Document titles tell draft, TGÜ, Erläuterungen and letter apart | Mostly loud (a gap naming what was searched); a wrong document that looks like a draft silent | Nothing | `laender.md`, „A document a Land files as the draft but that is not one is not read as the draft" |
| `landTgu*.ts`, `landKons.ts` | PDF geometry, rule offsets, header pairs as measured; RIS confirms the text in force | Mostly loud per § (withheld, counted); a misread word both columns share passes | Nothing (harness rounds by hand) | `laender.md`, „Precision before coverage" |
| `draftPdfLaw.ts`, `announcedText.ts`, `landExplanations.ts` | Page furniture, instruction numbering and verbs (`DONE`), one place for the titles of an Artikel's §§, an office's name over the signature, „Zu Z n (§ …):" headings | Mostly silent, held downstream by the RIS check and „Nicht lesbar" for unread announced text | Nothing | `laender.md`, „Reading a Land's PDFs" |
| `lgblIndex.ts`, `lgblSearch.ts`, `vorlageMatch.ts`, `amendmentChain.ts` | RIS's field names; a law's title names its draft's words; ≥ 60 % shared five-word runs | Loud for a short index (98 % check). A miss is safe („keine Kundmachung gefunden") | Nothing | `laender.md`, „The title search takes no law passed on or before its draft's Frist" |
| `landLawChanges.ts`, `landLaws.ts` | RIS's Kundmachungsorgan text; Salzburg's Vorlage heading „Ergebnis(se) des Begutachtungsverfahrens" | Loud: not compared, counted by reason | Nothing | `laender.md`, „A Land law's changed laws come from RIS's consolidated Landesrecht" |
| `laender/texts/salzburgLandtag.ts` `checkedVote` | A split vote in a committee report holds vote words, Klubs and, after „Abg. ohne Fraktionszugehörigkeit", names only | Safe: any other shape reads „Mehrstimmig" alone | Nothing | `laender.md`, the vote entry |
| `laender/tirol.ts` `tirolDecisionText` | A committee decision names its rapporteur in „… zum/zur Berichterstatter(in) bestellt" | Safe: a person named in another form cuts the decision after its verb | Nothing | `laender.md`, the vote entry |
| `laender/antraege/*.ts`, the Landtag motions (19.12.2026; Niederösterreich's, Salzburg's and Wien's are not asked since 24.12.2026, `closedSources.ts`) | Each register's list and a motion's page as read on 19.12.2026: Burgenland's Domino views and timelines, Niederösterreich's GET search `typ:IA` with its „Gesetzesentwurf" mark and Historie, Oberösterreich's year lists and `InternetLtgBeilagenAnzeige.jsp`, Salzburg's LPI lists (cut at 500 rows, said), PALLAST's search for the selbständigen Antrag, Vorarlberg's LIS „Status" and „LGBI-Nr.", Wien's Infodat payload and its second record under the same Aktenzahl | Loud for a page that is not the list (`LandSourceError`) and an unreadable entry (`LandEntryError`), said per Land. Silent: a changed law mark or title form drops motions from the rows (the filters under-claim); a renamed state word reads as `unknown`, verbatim; Burgenland's old-form stub regex, `BGLD_KLUBS` and Oberösterreich's order of step labels decide a state or the period's reach; a new Landtag period not yet in `LAND_PERIODS` is not read at all; a new spelling of a Klub not in `KLUB_SPELLINGS` (`shared/utils/clubs.ts`) stands as a second Klub | Nothing | `docs/research/umsetzungsplan-landtag-initiativantraege.md` |
| `laender/landLaws.ts` `routeOf`'s `report` and `period`; the readers' `idOfRoute`, `routeKeys` | RIS's `Ausschussbericht`, `Gesetzgebungsperiode` and `Initiativantrag` fields keep their meaning; Steiermark's and Vorarlberg's numbers restart per period (the readers' period tables) | Safe: a key that ties nothing leaves the law row alone, never a wrong motion; a period beyond the tables ties nothing | Nothing | the same plan |

## The EU

| Place | Assumes | Breaks | Watched by | Decision |
|---|---|---|---|---|
| `cellar.ts`, `cellarDossier.ts`, `cellarVorschlag.ts`, `cellarUmsetzung.ts` | The `cdm:` predicates and the date types `EV`, `MA`, `PE`, inferred by measurement | Loud for a malformed answer. Silent for a renamed predicate: „unknown act", no deadline, an empty rail, a shifted date | Nothing (no Cellar probe) | `eu.md`, „An EU act has a rail of its own, read from the Cellar" |
| `haveYourSay.ts`, `portalService.ts` | The portal's undocumented JSON; the status word `OPEN` | Loud for shape (`initiatives: null`) and for rows of which none is `OPEN`. Silent: a renamed query parameter the portal answers with no rows at all | Uptime | `eu.md`, „The portal is read narrowly and gently" |
| `portalFeedback.ts` | Feedback rows' `status`, `userType`, names | Safe: unknown rows are counted, never named | Nothing | `eu-feedback.md`, „Who is named, and what is never kept" |
| `eciRegister.ts` | The register's shape, status words, ten step names; the search takes the status `ONGOING`, and its answer carries the head count `ongoing` (25.12.2026) | Loud for the list (`null`), a renamed `ONGOING`, an ignored filter and a missing head count included. On an initiative's own page a status rename shows the wrong stage, silent; an unknown step is said | Uptime (list only) | `eu.md`, „The European Citizens' Initiative is an object of its own" |
| `vorblatt.ts`, `umsetzungshinweis.ts`, `actCitations.ts`, `landEuReading.ts` | The WFA's EU heading and sentences; how drafts cite acts; the Länder's EU headings | Safe: a miss means no marker, never a wrong one | Nothing | `eu.md`, „D1. The EU fact appears only as a positive finding" |
| `eu/bundesrecht.ts`, `eu/landesrecht.ts` | RIS's full-text search and envelope | Silent both ways: a deadline can look new or already transposed | Nothing | `eu.md`, „D4. A deadline only for an act that is new to Austrian law" |

## Silent, and watched by nothing

The open work, roughly by what a reader would lose. Each needs a watcher
or a sentence in its area file saying why none.

1. **The privacy classifier against a new filing style.** The canary
   catches only the mass failure; a single private name is caught by no
   one.
2. **Parliament's codes and flags:** `STATUS` (two copies of the set), `statementsstate`, the vote's
   `infavor`, list 101's unasserted vote column. A new value turns a
   window closed or a vote against, without a word.
3. **The RIS↔Parliament join's match rate.** Ministry codes are hard-coded
   for the running government; nothing would notice the rate falling after
   a reshuffle.
4. **The Cellar's predicates and date types.** No probe asks the Cellar.
5. **Parts the Länder probe never reads:** a Land's own draft page
   (Oberösterreich's Landtag page, Steiermark's chain), whose refusal
   reaches the journal at best; Salzburg's register, Tirol's Verordnungen
   and the archives of Burgenland and Oberösterreich are asked once a day
   since 26.12.2026, and so are Vorarlberg's project pages. The probe
   passes over a Land whose drafts are not read (Kärnten since 24.12.2026,
   Tirol's Gesetzesentwürfe since 26.12.2026): its reader is held against
   the Land's pages before it is switched on again.
6. **Wien's and Steiermark's Stellungnahmen** by file name or label: a
   new scheme reads as zero statements.
7. **The Land readers of PDFs** (Textgegenüberstellung, Erläuterungen,
   draft text) between harness rounds.
8. **The Landtag motion readers** (19.12.2026): the list forms of the
   registers that are read (Burgenland's, Oberösterreich's, Steiermark's
   and Vorarlberg's), none probed by the Uptime run; a changed form reads as a
   gap sentence at best, a changed law mark as fewer rows. One of the other
   three is read again only after its form is checked against its fixture,
   as Burgenland's and Oberösterreich's were on 26.12.2026.
