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
  - "server/utils/search/regv*.ts"
  - "server/utils/diff/stationDocuments.ts"
  - "shared/utils/draftStations.ts"
  - "shared/utils/lawStations.ts"
  - ".github/workflows/**"
---

# Watched assumptions

Every reader rests on assumptions about someone else's format. This register
says for each what it assumes, what happens when that stops holding, and what
tells us. Find a row by the reader's file or function; the reasoning stands
in the area file its last column names. The other areas: `docs/decisions.md`.

Most rows are a reading of the code, not a break that was tried: confirm a row
at its place before a decision rests on it.

## The rule

- **A new reader of someone else's format adds its row here in the same
  change,** and so does a change that makes a break louder or quieter or
  gives it a watcher.
- **Silent and watched by nothing is a decision, not a default.** Such a row
  gets a watcher, or its area file says why none is worth it. The list at the
  end is the open work.
- **A closed source has no row** (`shared/utils/closedSources.ts`). Before
  one is switched on again, its reader is held against the source's pages and
  gets its row back; the rows of those closed in December 2026 stand in
  `git show 585a4a8c:docs/decisions/watch.md`.

## How to read a row

**If it breaks.** *Loud*: a throw before anything is cached, a gate's
refusal, a gap sentence, or a step counted as unread. *Silent*: a figure or a
row goes missing or turns wrong while the page looks whole. *Safe*: silent,
but only towards a weaker state, never a false claim.

**Watched by**, in production:

- *Uptime* (`uptime.yml`) asks the start page; the Stellungnahmen canary
  (`/bund/entwuerfe/XXVIII/8` names the Rechtsanwaltskammertag); each Land's
  `state` in `/api/laender`, which is `ok` whenever its `current()` read did
  not throw; the two EU lists, for `initiatives: null` only; and the Wortlaut
  of every Volksbegehren of the running period.
- *Drift* (`annex-drift.yml`, weekly) holds the Bund's annexes against a
  baseline. Its cache hides a document changed after its first fetch.
- *Calibration* (`route-calibration.yml`, weekly): the motion matcher, running
  period only.
- *Journal*: a log line on the server, which nobody is told about.
- *By hand*: a script somebody has to start.
- *–*: nothing. Tests on recorded fixtures and the nightly render on a
  cassette cannot see an upstream change. A 502 is loud on the page but tells
  nobody unless Uptime asks that page, and the canary's page serves its last
  good answer when the list fails.

## Parliament

| Place | Assumes | If it breaks | Watched by | Decision |
|---|---|---|---|---|
| `listHeaders.ts` `assertListHeader`; `list81.ts`, `list101.ts`, `list142.ts`, `list143.ts` | Columns keep their positions | Loud for the asserted ones (502). Silent for list 101's `VOTE_COLUMN` and `VHG_COLUMN`, which are read but not asserted; its `DOKTYP` is held by value, loud | Uptime, list 142 only | `foundations.md`, „Every whole-list read is checked against the `count`" |
| `upstream/parliament.ts` `assertRowsMatchGp`, `statements.ts` `countOf` | Unknown filter keys are ignored, `showAll` stops at 100,000, `count` is the true total | Loud (502) | – | the same entry |
| `privacy.ts` `classifySubmitter`, `orgAllowlist.ts` | A person files as „Nachname, Vorname", an organisation carries a keyword; the placeholder's wording for one not public | Silent both ways: a new style can name a private person, or hide an organisation | Uptime, only when every submitter degrades; `pnpm audit:classifier` on a code change | `legal.md`, „No private person is named." and the entries after it |
| `antragStatementCounts.ts` `countByAntrag` | List 142 with `BEZUG_ITYP: ['A']` holds every Stellungnahme on the period's Anträge, each naming its parent | Loud; above the cap no number, said once | – | `parliament.md`, „An Initiativantrag's row counts its Stellungnahmen" |
| `list142.ts` `pickStatementDocument` | The first PDF of a Stellungnahme's record is its own file | Silent: a wrong file is linked. Without a PDF the page is linked, safe | – | – |
| `openVorlagen.ts` `STATUS_IN_PROCEDURE`, `antraege.ts` `ANTRAG_STATUS_IN_HOUSE`, `draftStations.ts` | List 101's `STATUS` has five codes; the API's legend names only 2 and 5, and 4 is inferred from four cases | Silent: a new code drops an item from „now open" or puts it at the wrong station | – | – |
| `detailJson.ts` stage constants, `stationMap.ts`, `bundesratObjection.ts` | The Verlauf's phase and stage texts keep their wording | Mostly safe: a step goes unread, the page shows the weaker state. No page of a draft counts unread stages | – | `parliament.md`, „The Bundesrat's Einspruch is an event of the station Parlament" |
| `parliament/anliegen.ts` stage grammar | The committee's, plenary's and Bundesrat's steps keep their phrasing | Loud: an unknown stage is counted (`unreadStages`) and said. Silent where a known phrase changes its meaning | – | `anliegen.md`, „No stage text is passed through." |
| `detailJson.ts` `isFilingOpen`, `filingPredatesSecondRound` | `statementsstate` is „1" while open; „9 … 1.8.2021" means not yet possible | Silent: any other value reads as closed, so an open window can vanish | – | `parliament.md`, „§ 23b GOG-NR covers more than Vorlagen and less than everything." |
| `detailJson.ts` `parseVote` | A Klub's `infavor` is true or false | Silent: a third state reads as „not in favour" | – | – |
| `clubVote.ts` `CLUB_VOTE` | „Dafür: A, B, dagegen: C" | Safe: no club vote | – | `anliegen.md`, „No stage text is passed through." |
| `diff/stationDocuments.ts`, `lawStations.ts`, `namedInRv.ts`, `anliegenService.ts` `BEILAGE_GROUP` | Document groups keep their measured titles | Partly loud (a text with no § is „Nicht lesbar"). Silent: a renamed group makes a station or a Beilage vanish | – | `comparison.md`, „Stations are recognised by a measured whitelist of exact document titles" |
| `detailJson.ts` `findRvLinks`, `extractBgblLink`; `stationMap.ts` | A Ministerialentwurf's stages link its Vorlagen as `/gegenstand/…/I/…` | Safe: „no Regierungsvorlage yet" | – | `parliament.md`, „Building the station map from the Vorlage via `preconst`" (rejected) |
| `list101.ts` `topicsOfListCell` | Column 22 carries the topics as a JSON string of labels | Loud for a moved column; a reshaped cell is „unknown", counted and said | – | `lists.md`, „Under a topic stand the Ministerialentwürfe, the open Vorlagen and the Initiativanträge" |
| `list101.ts` `clubsOfBetreff`, `vorlageDetailAssembly.ts` `committeeOfDescription` | A Betreff ends in „(ÖVP, SPÖ, NEOS)" with known codes; a committee's motion opens „Bericht und Antrag des …ausschusses über den Entwurf" | Safe: no Klub named and counted in one „Nicht lesbar" sentence (a new Klub's code too); „einem Ausschuss" | – | `lists.md`, „Eingebracht von" |
| `detailJson.ts` `parseShortinfo`, `mapInvitedBy`; `parliament/topics.ts` | The Kurzinformation's tags; „Übermittelt von" names an office holder; the shape of `topics` | Safe; reshaped topics are „unknown" | – | `lists.md`, „A Ministerialentwurf's topic is Parliament's tag"; `legal.md`, „The member of the Bundesregierung who transmitted a draft is named" |
| `lawtext/parliamentHtml.ts`, `annex/wordTemplate.ts`, `parlDionAnnex.ts`, `explanationsHtml.ts` | Parliament's Word HTML keeps its style classes; a published document never changes under its address | Partly loud. Silent: a misclassified block, and a document changed later for up to 30 days | Drift (annexes only) | `annex.md`, „Parliament's copy of an annex is translated into RIS's spelling at the door"; `foundations.md`, „Published documents are kept on disk" |
| `volksbegehrenWortlaut.ts` | The Beilage's opening sentence, „Begründung" and section „2."; in section „3." the row „Österreich" | Loud for the demand. Silent: a name inside a demand of the right shape. Safe for the count: a row links the ministry's table | Uptime, the demand | `anliegen.md`, „A refusal is said three ways" and „A Volksbegehren's rail starts at the Innenministerium" |
| `parliament/anliegen.ts` `presenterEntriesOf` | „Petition überreicht von" entries carry `name` beside `/person/<n>` | Safe: the Klubs alone | – | `anliegen.md`, „The member who hands in a Petition is named with the Klub" |
| `takenUpFinder.ts`, `takenUpGuard.ts` | The Erläuterungen's words for suggestions taken up, and how they name a person | A miss is safe („found by search"). Silent: a new way of naming passes the person guard | By hand: `pnpm corpus:taken-up-unread` | `comparison.md`, „What the Erläuterungen say about the Begutachtung" |
| `explanations/*` | Headings address Ziffer and §; the PDF's line rhythm | Loud where the reader refuses or a Begründung cannot be attached. Silent: a misattached passage | By hand: harness rounds | `comparison.md`, „A change whose Begründung could not be attached says so" |
| `routeMatch.ts`, `lawtext/textMatch.ts` | The overlap thresholds still separate true pairs | Silent: „Bisher keine Regierungsvorlage" | Calibration | `parliament.md`, „The calibration is re-measured every week" |
| `precedingDraft.ts`, `related.ts`, `skippedLaws.ts`, `namedInRv.ts` | Title similarity 0.50 finds a predecessor; `antrag-wording.json` holds what the wording check read | Safe: a negative is never a headline, a stale table keeps the doubt. Silent: a draft's Kundmachung read wrongly, and a law reads „ohne Begutachtung" | – | `parliament.md`, „A positive from a constructed join (title similarity)", „For an Initiativantrag, a draft that went its own way …" |
| `phases.ts` `PHASE_STEP`, `debates.ts` | A debate's speeches are a table of four cells, the name linked to `/person/<n>` with „(Klub)"; the phase names | Safe: „Name nicht übernommen", an empty cell or no debate, never an unchecked name | – | `parliament.md`, „Debates and the Parlamentskorrespondenz's articles"; `legal.md`, „A holder of public office is named …" |
| `correspondence.ts` `assignArticles`, `stepOfTitle` | `content.correspondence[]` and each phase's list; a title names the chamber or committee it reports on | Safe: the article stands under „Weitere Meldungen" | – | `parliament.md`, „Debates and the Parlamentskorrespondenz's articles" |
| `articleSections.ts` `sectionHeadingsOf` | An article's page sets the item's empty anchor right before its section's heading | Safe: the title alone | – | `parliament.md`, „An article shows the heading of its section" |
| `committeeHearing.ts` `reportHearingOf` | A report says a hearing in the measured words, and a Sammelbericht names the items heard | Safe: the page says nothing, which claims no absence; no document or a PDF only is a gap | By hand: `pnpm corpus:anhoerungen` | `parliament.md`, „Whether the committee heard Auskunftspersonen" |
| `committeeVote.ts` `committeeVoteOf` | A report's record carries its vote as a stage „Antrag auf Annahme …", „… Genehmigung" or „… Kenntnisnahme eines ablehnenden Ausschussberichts", with „Dafür: …, dagegen: …" of known Klubs, and names the item | Loud („Nicht lesbar"). Silent: a new motion that refuses the item in the words of one that adopts it, where the report's sentence is not read either | By hand: `pnpm harness:committee-vote` | `parliament.md`, „How the committee voted …" |
| `plenaryDecision.ts` `findPlenaryDecision` | A treaty's or a refused motion's Verlauf states the vote as „… Genehmigung" or „… (ablehnenden) Ausschussbericht zur Kenntnis zu nehmen, angenommen" | Loud for a remark beside the Klubs. Silent: a reworded stage shows no row | By hand: the same, section 7 | `parliament.md`, „Where there is no third reading …" |
| `detailJson.ts` `findCommitteeDates` | „Zuweisung an den …" and the „Bericht" stage carry the days | Safe: the step without a day | – | `ui.md`, „The Parlament row lists the steps" |

## RIS and the Bund's documents

| Place | Assumes | If it breaks | Watched by | Decision |
|---|---|---|---|---|
| `konsLaw.ts`, `upstream/fetch.ts` `RisEnvelopeError`, `upstream/pages.ts` | RIS ignores unknown parameters, reports errors inside HTTP 200, `Hits` is true | Loud where guarded | – | `lesefassung.md`, „Real states answer, outages throw." |
| `begutCorpus.ts` | The Begut list reads whole by page | A shortfall after the second pass is only logged | Journal | `parliament.md`, „The RIS Begut list is read whole or the shortfall is said" |
| `risRecord.ts`, `vorblattService.ts` | Ministries name the Gegenüberstellung and the Erläuterungen in the measured ways | Loud („Nicht lesbar", never a false „none"). Silent: a misnamed document | Drift | `annex.md`, „No Textgegenüberstellung among a draft's documents is „Nicht lesbar"" |
| `risJoin.ts`, `titleSimilarity.ts`, `ministryCodes.ts` | Frist ends match; the ministry codes of GP XXVII and XXVIII, wrong for the next government | Silent: no annex, a wrong „nur beim Parlament", a wrong start of the Frist | – | `parliament.md`, „The RIS↔ME join weighs the end of the Frist highest" |
| `search/regvSearchService.ts`, `regvJoin.ts` | RegV's date filter, `Titel` as the long title, documents by name; Parliament's `description` is a Vorlage's long title | Mostly said: a record that joins to no page is counted, a failure is „Gerade nicht abrufbar". An ignored filter only adds hits that join to nothing | – | `lists.md`, „The full text searches the period in view" |
| `bgblJoin.ts`, `bgblVorlage.ts`, `bgblLaws.ts` | Teil I keyed by period and item; Teil II by title score | Safe: „keine Kundmachung gefunden" | – | `parliament.md`, „Never link a chain by short title" |
| `konsLaw.ts`, `konsTree.ts`, `risXml.ts`, `novao.ts`, `konsGate.ts` | One document per §, `typ` attributes as measured | Loud: the engine refuses, the gate withholds | Drift (partly) | `lesefassung.md`, „Refusing beats coverage." |
| `annex/annexPdf.ts` and its neighbours | A two-column table, a text layer, Parliament's stamps within 45 pt | Loud where a gate refuses. Silent: a wrong word set that passes the gate | Drift | `annex.md`, „A Bund PDF annex is cut at an unread page" |
| `wfa/wirkungsdimensionen.ts`, `vorblattZiele.ts` | The WFA tool's fixed sentences | Loud for „Wesentliche Auswirkungen"; safe for „Ziele" | – | `framing.md`, „The row „Wesentliche Auswirkungen"" |
| `draftArticles.ts`, `titleLaws.ts`, `lawNames.ts` | The shapes of titles and Promulgationsklauseln | Safe: the law is not named | – | `parliament.md`, „A law is named from a title or a clause only by an exact match" |

## The Länder

| Place | Assumes | If it breaks | Watched by | Decision |
|---|---|---|---|---|
| `burgenland.ts` `parseBgldPage` | Heading, `panel` blocks with `computedField1`, English dates, the UNID in the first attachment | Loud for the heading, a Frist, and an empty list that shows either. Silent: a single panel without the field or the UNID is skipped | Uptime (running list) | `laender.md`, „A Land's running list is empty only where …" |
| `burgenland.ts` `OUTCOME_RE` | The archive's line „Beschluss des Landtags, vom …, LGBl. Nr. …" | Loud („gerade nicht abrufbar") for another form or a number RIS does not hold. Silent: a line that names neither leaves the draft to the title search | By hand: `pnpm harness:bgld-archive` | `laender.md`, „Burgenland's own line …" |
| `niederoesterreich.ts` `parseNoeList` | Entry headings read „bis YYYY-MM-DD: Titel" | Loud for an empty list beside an entry link. Silent: a single changed entry is skipped | Uptime | `laender.md`, „A Land's running list is empty only where …" |
| `oberoesterreich.ts` | `jahr`/`nummer` links, the Frist sentence, the Landtag page's section ids | Loud for headings, Frist, an empty list. Silent: changed ids empty the statements and steps | Uptime (lists) | – |
| `salzburg.ts` current list | „N Einträge" on the page | Loud | Uptime | – |
| `salzburg.ts` register and grouping | Table head, at least 500 rows; annex titles „… - Anlage/TGÜ" | The refusal is swallowed in `current()`. Silent: a new annex wording makes a draft of its own | – | `laender.md`, measured figures („Salzburg title search") |
| `steiermark.ts` (PALLAST REST) | Undocumented JSON; a Stellungnahme's label (`STATEMENT_WORD_RE`), an official paper's (`OFFICIAL_RE`), a bundle's; `datEvaluation` carries the Frist | Loud for shape and rows. Silent: a changed label scheme miscounts Stellungnahmen, but no submitter's title is shown: an unknown label is „Weitere Beilage". A dropped `datEvaluation` turns running drafts `fristUnknown` | Uptime | `laender.md`, „Steiermark is read through PALLAST's REST interface" |
| `stmkLandtag.ts` `stmkVorlageOf`, `LAW_TEXT_RE` | The Akt stands in the Geschäftszahl; the law text of a Vorlage or a Beschluss is the Beilage labelled „Gesetzestext" | Safe: no Vorlage found, and said. Silent: a renamed Beilage leaves the step without its link, and the text the Landtag passed drops out of the comparison | – | `laender.md`, „Steiermark is followed through its Landtag on a draft's page" |
| `tirol.ts` Verordnungen (data.gv.at) | Keyword id, office name, a Stellungnahme's file title | Loud for the envelope and the count. Silent: a renamed keyword or office shortens the list | – | – |
| `vorarlberg.ts` `parseVbgList` | `<h4>` blocks under the heading, each with a Frist and a numbered folder | Loud for an empty list under a Frist or a document | Uptime | `laender.md`, „A Land's running list is empty only where …" |
| `wien.ts` | Section ids, „Auflagefrist", entry titles as `<h4>` or bold before that list, files named `<number>s<n>.pdf` | Loud for the list, and for a title in another form, by the gate on one draft number per entry. Silent: a new file name scheme gives zero Stellungnahmen | Uptime (list) | – |
| `draftKind.ts` | A title names its kind in its first law word | Silent: the wrong reader and LGBl type | – | – |
| `landTguService.ts`, `texts/read.ts` | Document titles tell draft, Textgegenüberstellung, Erläuterungen and letter apart | Mostly loud (a gap names what was searched). Silent: a wrong document that looks like a draft | – | `laender.md`, „A document a Land files as the draft but that is not one is not read as the draft" |
| The `landTgu*` readers, `landKons.ts` | PDF geometry, rule offsets, header pairs; RIS confirms the text in force | Mostly loud per § (withheld, counted). Silent: a misread word both columns share | By hand: harness rounds | `laender.md`, „Precision before coverage" |
| `draftPdfLaw.ts`, `announcedText.ts`, `landExplanations.ts` | Page furniture, instruction numbering, „Zu Z n (§ …):" headings | Mostly silent, held downstream by the RIS check and „Nicht lesbar" | – | `laender.md`, „Reading a Land's PDFs" |
| `lgblIndex.ts`, `lgblSearch.ts`, `vorlageMatch.ts`, `amendmentChain.ts` | RIS's field names; a law's title names its draft's words; at least 60 % shared five-word runs | Loud for a short index. A miss is safe | – | `laender.md`, „The title search takes no law passed on or before its draft's Frist" |
| `landLawChanges.ts`, `landLaws.ts` | RIS's Kundmachungsorgan text; Salzburg's heading „Ergebnis(se) des Begutachtungsverfahrens" | Loud: not compared, counted by reason | – | `laender.md`, „A Land law's changed laws come from RIS's consolidated Landesrecht" |
| `texts/salzburgLandtag.ts` `checkedVote` | A split vote holds vote words, Klubs and, after „Abg. ohne Fraktionszugehörigkeit", names only | Safe: „Mehrstimmig" alone | – | `laender.md`, „Only the forms read are passed, never half a vote." |
| `antraege/` `burgenland.ts`, `oberoesterreich.ts`, `steiermark.ts`, `vorarlberg.ts` | Each register's list and a motion's page as read on 19.12.2026 | Loud for a page that is not the list and an unreadable entry, said per Land. Silent: a changed law mark drops motions; a renamed state is `unknown`; a period not yet in `LAND_PERIODS` is not read; a Klub's spelling not in `KLUB_SPELLINGS` stands as a second Klub | – | `docs/research/landtag-initiativantraege.md` |
| `landLaws.ts` `routeOf`; the motion readers' `idOfRoute`, `routeKeys` | RIS's `Ausschussbericht`, `Gesetzgebungsperiode` and `Initiativantrag` keep their meaning; Steiermark's and Vorarlberg's numbers restart per period | Safe: the law row stands alone, never a wrong motion | – | the same memo |

## The EU

| Place | Assumes | If it breaks | Watched by | Decision |
|---|---|---|---|---|
| `cellar.ts`, `cellarDossier.ts`, `cellarVorschlag.ts`, `cellarUmsetzung.ts` | The `cdm:` predicates and the date types `EV`, `MA`, `PE`, inferred by measurement | Loud for a malformed answer. Silent for a renamed predicate: „unknown act", no deadline, an empty rail | – | `eu.md`, „An EU act has a rail of its own, read from the Cellar" |
| `haveYourSay.ts`, `portalService.ts` | The portal's undocumented JSON; the status word `OPEN` | Loud for shape and for rows of which none is `OPEN`. Silent: a renamed parameter answered with no rows | Uptime (list) | `eu.md`, „The portal is read narrowly and gently" |
| `portalFeedback.ts` | A row's `status`, `userType` and names | Safe: unknown rows are counted, never named | – | `eu-feedback.md`, „Who is named, and what is never kept" |
| `eciRegister.ts` | The register's shape, status words, ten step names, the head count `ongoing` | Loud for the list, a renamed `ONGOING` included; an unknown step is said. Silent: on an initiative's page a renamed status shows the wrong stage | Uptime (list) | `eu.md`, „The European Citizens' Initiative is an object of its own" |
| `vorblatt.ts`, `umsetzungshinweis.ts`, `actCitations.ts`, `landEuReading.ts` | The WFA's EU heading and sentences, how drafts cite acts, the Länder's EU headings | Safe: no marker, never a wrong one | – | `eu.md`, „D1. The EU fact appears only as a positive finding" |
| `eu/bundesrecht.ts`, `eu/landesrecht.ts` | RIS's full-text search and envelope | Silent both ways: an act looks new or already transposed | – | `eu.md`, „D4. A deadline only for an act that is new to Austrian law" |

## Silent, and watched by nothing

The open work, by what a reader would lose. Each needs a watcher, or a
sentence in its area file saying why none.

1. The privacy classifier against a new filing style: a single private name
   is caught by no one.
2. Parliament's codes and flags: `STATUS` (two copies of the set),
   `statementsstate`, `infavor`, list 101's unasserted vote column.
3. The match rate of the RIS↔Parliament join, whose ministry codes are
   hard-coded for the running government.
4. The Cellar's predicates and date types.
5. What the Länder probe never reads: Salzburg's register, and Tirol's
   Verordnungen on data.gv.at.
6. Wien's and Steiermark's Stellungnahmen, told apart by file name or label.
7. The Land readers of PDFs between harness rounds.
8. The Landtag motion readers.
