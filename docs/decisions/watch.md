---
paths:
  - "server/utils/parliament/**"
  - "server/utils/ris/**"
  - "server/utils/laender/**"
  - "server/utils/eu/**"
  - "server/utils/annex/**"
  - "server/utils/explanations/**"
  - "server/utils/upstream/**"
  - "server/utils/lawtext/**"
  - "server/utils/diff/stationDocuments.ts"
  - "shared/utils/draftStations.ts"
  - "shared/utils/lawStations.ts"
  - ".github/workflows/**"
---

# Watched assumptions

Every reader rests on assumptions about someone else's format. Where one
stops holding, most readers throw, withhold or say a gap, and their own
comments say so. This register holds the others: a row or a figure goes
missing or turns wrong while the page looks whole. The other areas:
`docs/decisions.md`.

Most rows are a reading of the code, not a break that was tried: confirm a row
at its place before a decision rests on it.

## The rule

- **A reader that can break in silence has its row here, added in the same
  change;** the row goes once the break is loud.
- **Silent and watched by nothing is a decision, not a default.** Such a row
  gets a watcher, or the reader's comment says why none is worth it.
- **A closed source has no row** (`shared/utils/closedSources.ts`). Before
  one is switched on again, its reader is held against the source's pages and
  gets its row back; the rows of those closed in December 2026 stand in
  `git show 585a4a8c:docs/decisions/watch.md`.

## How to read a row

No row stands for a break that throws, is said as a gap, is counted as
unread, or leaves the page at a weaker state without a false claim. **Watched
by** is what would tell us in production:

- *Uptime* (`uptime.yml`) asks the start page; the Stellungnahmen canary
  (`/bund/entwuerfe/XXVIII/8` names the Rechtsanwaltskammertag); each Land's
  `state` in `/api/laender`, which is `ok` whenever its `current()` read did
  not throw, and once a day the same of `all()` with the single pages that did
  not read (`unreadEntries`; when, and how late a break shows: the workflow's
  head); the two EU lists, for `initiatives: null` only; and the Wortlaut of
  every Volksbegehren of the running period.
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

| Place | If the format changes | Watched by |
|---|---|---|
| `privacy.ts` `classifySubmitter`, `orgAllowlist.ts` | A new style of filing names a private person, or hides an organisation | Uptime, only when every submitter degrades; `pnpm audit:classifier` on a code change |
| `list101.ts` `VOTE_COLUMN`, `VHG_COLUMN` | Both columns are read but not asserted: moved, they give a wrong vote or a wrong kind of treaty | – |
| `openVorlagen.ts` `STATUS_IN_PROCEDURE`, `antraege.ts` `ANTRAG_STATUS_IN_HOUSE`, `draftStations.ts` | A new `STATUS` code drops an item from „now open" or puts it at the wrong station. The API's legend names only 2 and 5; 4 is inferred from four cases | – |
| `detailJson.ts` `isFilingOpen` | Any `statementsstate` but „1" reads as closed: an open window vanishes | – |
| `detailJson.ts` `parseVote` | A third state of `infavor` reads as „not in favour" | – |
| `list142.ts` `pickStatementDocument` | The first PDF of a Stellungnahme's record is taken for its own file: another one is linked | – |
| `diff/stationDocuments.ts`, `lawStations.ts`, `namedInRv.ts`, `anliegenService.ts` `BEILAGE_GROUP` | A renamed group of documents makes a station or a Beilage vanish | – |
| `lawtext/parliamentHtml.ts`, `annex/wordTemplate.ts`, `parlDionAnnex.ts`, `explanationsHtml.ts` | A changed style class puts a block in the wrong place; a document changed under its address shows its old text for up to 30 days | Drift (annexes only) |
| `volksbegehrenWortlaut.ts` | A name inside a demand of the right shape passes | – |
| `takenUpGuard.ts` | A new way of naming a person passes the guard | By hand: `pnpm corpus:taken-up-unread` |
| `explanations/*` | A Begründung stands at the wrong change | By hand: harness rounds |
| `routeMatch.ts`, `lawtext/textMatch.ts` | The overlap thresholds no longer separate true pairs: „Bisher keine Regierungsvorlage" | Calibration |
| `skippedLaws.ts` | A draft's Kundmachung read wrongly: its law reads „ohne Begutachtung" | – |
| `committeeVote.ts` `committeeVoteOf` | A new motion that refuses the item in the words of one that adopts it | By hand: `pnpm harness:committee-vote` |
| `plenaryDecision.ts` `findPlenaryDecision` | A reworded stage: the vote's row is missing | By hand: the same, section 7 |

## RIS and the Bund's documents

| Place | If the format changes | Watched by |
|---|---|---|
| `risJoin.ts`, `ministryCodes.ts` | The ministry codes are those of GP XXVII and XXVIII, wrong for the next government: no annex, a wrong „nur beim Parlament", a wrong start of the Frist | – |
| `begutCorpus.ts` | A shortfall that outlives the second pass is only logged | Journal |
| `risRecord.ts`, `vorblattService.ts` | A ministry names a document in a new way: another one is read | Drift |
| `annex/annexPdf.ts` and its neighbours | A misread word set passes the gate | Drift |

## The Länder

| Place | If the format changes | Watched by |
|---|---|---|
| `burgenland.ts` `parseBgldPage`, `niederoesterreich.ts` `parseNoeList` | One entry in a new form beside readable ones is skipped | – |
| `burgenland.ts` `OUTCOME_RE` | A line on the outcome that names neither Beschluss nor LGBl leaves the draft to the title search | By hand: `pnpm harness:bgld-archive` |
| `oberoesterreich.ts` | Changed section ids on the Landtag's page empty the Stellungnahmen and the steps | – |
| `ooeVerordnungen.ts` | A file overwritten by a draft no page lists any more is shown as the older draft's; a revised version whose „Hinweis" is worded anew stands as a draft of its own | – |
| `salzburg.ts` grouping | An annex titled anew („… - Anlage/TGÜ") becomes a draft of its own | – |
| `steiermark.ts` `STATEMENT_WORD_RE`, `OFFICIAL_RE` | A changed scheme of labels miscounts Stellungnahmen (no submitter's title is shown: an unknown label is „Weitere Beilage"); without `datEvaluation` running drafts turn `fristUnknown` | – |
| `stmkLandtag.ts` `LAW_TEXT_RE` | The Beilage „Gesetzestext" renamed: the step loses its link, and the text the Landtag passed drops out of the comparison | – |
| `tirol.ts` Verordnungen (data.gv.at) | A renamed keyword or office shortens the list | – |
| `wien.ts` | Files no longer named `<number>s<n>.pdf`: zero Stellungnahmen | – |
| `draftKind.ts` | A title whose first law word is not its kind: the wrong reader and the wrong type of LGBl | – |
| `landTguService.ts`, `texts/read.ts` | A wrong document that looks like a draft is read as one | – |
| `draftPdfLaw.ts`, `announcedText.ts`, `landExplanations.ts` | Page furniture, an instruction or a „Zu Z n" heading in a new form: text is missed or given to the wrong § | By hand: harness rounds |
| The `landTgu*` readers, `landKons.ts` | A misread word that both columns share | By hand: harness rounds |
| `antraege/` `burgenland.ts`, `oberoesterreich.ts`, `steiermark.ts`, `vorarlberg.ts` | A changed law mark drops motions; a period not yet in `LAND_PERIODS` is not read; a Klub's spelling not in `KLUB_SPELLINGS` stands as a second Klub | – |

## The EU

| Place | If the format changes | Watched by |
|---|---|---|
| `cellar.ts`, `cellarDossier.ts`, `cellarVorschlag.ts`, `cellarUmsetzung.ts` | A renamed `cdm:` predicate or date type (`EV`, `MA`, `PE`, inferred by measurement): „unknown act", no deadline, an empty rail | – |
| `eu/bundesrecht.ts`, `eu/landesrecht.ts` | RIS's full-text search answers otherwise: an act looks new, or already transposed | – |
| `haveYourSay.ts`, `portalService.ts` | A renamed parameter is answered with no rows | – |
| `eciRegister.ts` | A renamed status shows the wrong stage on an initiative's page | – |

## Silent, and watched by nothing

The open work is every row with „–" in its last column. By what a reader
would lose, these come first: a private name that passes the classifier,
Parliament's codes and flags, the ministry codes of the RIS join, and the
Cellar's predicates.
