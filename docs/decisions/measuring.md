---
paths:
  - "scripts/harness/**"
  - "scripts/lib/**"
  - "shared/data/genauigkeit.json"
  - "shared/utils/genauigkeit.ts"
  - "app/pages/genauigkeit.vue"
  - "app/components/genauigkeit/**"
  - "server/utils/harness/**"
  - "scripts/ci/**"
---

# Measuring and /genauigkeit

How the instruments in `scripts/harness` measure, what a round must pass, and
how `/genauigkeit` shows the result. The procedures are the `harness-round`
skill. What an entry holds, and the other areas: `docs/decisions.md`.


## Measuring

- **Every measurement calls the shipped function, never a copy,** and code in
  a harness that passes judgement is tested like production code (§12.12a).
- **The nightly SSR smoke test takes a page's title from the constant the
  page sets** (09.12.2026, `scripts/ci/ssrSmoke.ts`). Four times a title
  was reworded and the next night was red with no page broken; each time
  the test held a hand copy. A page the test checks keeps its title in a
  module both import (`PAGE_NAME_DE`, or `PAGE_SEARCH_TITLE_DE` where the
  search title differs, in `shared/utils/pageNames.ts`; `WEGE_PAGES`,
  `HOME_DE`), and the test looks for it inside the rendered `<title>`,
  leaving the site name's template to `app/app.vue`.
- **A harness resolves a law as the page does** (21.11.2026,
  `scripts/lib/productionSources.ts`). A failed lookup counts as a draft not
  reached, never as a law that does not exist.
- **`station.ts` reads what the server reads** (21.11.2026): Parliament's
  HTML in the charset the page declares, and so does every script
  (`getParliamentHtml`).
- **Print the requested corpus beside the corpus actually reached;** a shrunk
  corpus looks like a full one (§12.12).
- **A population is drawn by the filters of the path measured, not of a
  module beside it** (22.12.2026). The first count of which items the
  comparison's RIS fallback reaches borrowed the law list's filter
  (`isLawOfPeriod`, „Bundesgesetz" only), which the comparison does not
  have, and missed 676 d.B. (XXVI), whose law is a Bundesverfassungsgesetz;
  the count looked complete. `harness:bgbl-reach` takes every Teil-I
  record of the period for that reason.
- **An engine change is measured over the corpus the published figures
  stand on,** as `scripts/harness/round.sh` runs the bench (`kons.ts --seit`,
  every Bundesgesetz of the period), never over a shorter run (18.11.2026):
  a shorter `--discover` once missed a range the full run held.
- **Report per-draft figures (median, share of drafts)** over pooled
  percentages, which a few large laws dominate (§12.12).
- **Figures about windows, claims and joins are measured on a production
  build with cold caches** (`pnpm build`, then the built server), never on
  the dev server: its derived cache keeps entries from before a code change,
  and the RIS stock grows between two runs, so two such figures can
  contradict each other.
- **After a change to the oracle, the engine or the annex reader, the fault
  floor runs on both paths and the BGBl bench with the oracle; after a
  change to the page, the accounting runs** (26.10.2026). Two runs are
  compared draft by draft in their `--json`, not by the pass mark: every
  invariant can hold while one counter doubles from a single draft. A key
  read in several places changes in all of them. The first alarms of a new
  check are read by hand: they find faults of the readers, not only of the
  engine.
- **A census of the instruction lines reads them as the check does**
  (23.11.2026): through `printedQuotes`. Run on the plain text of the
  blocks, it never saw a quotation and reported that no line changed its
  reading. A „nothing moved" from an instrument that never saw a quotation
  is no result.
- **A document in two formats is read through both readers** (23.11.2026).
  A Regierungsvorlage that Parliament publishes as HTML and as PDF is a free
  control of either reader: it found a list lost from the PDF reading
  (630 d.B.) that reading by eye had missed.
- **The harness cache never answers the Begut list** (20.11.2026,
  `isBegutSearch` in `scripts/lib/harnessCache.ts`). Served from disk it
  froze every round, and the weekly drift alarm could not see a new draft,
  the only thing that shows a ministry's new layout. Every record says its
  window and the day the list was fetched.
- **A law's two RIS answers come from one state of RIS** (13.12.2026,
  `searchContradictedByHistory` in `scripts/lib/harnessCoherence.ts`, used by the
  annex and fault-injection harnesses). The §§ in force on a day and the
  law's history are separate requests. A cached search is asked again, once,
  where the cached history holds a version RIS changed (`Geaendert`) on or
  after the day the search was fetched and whose standing on the search's
  day disagrees with it. Combined across RIS's correction of 20.11.2026, the
  Kulturgüterrückgabegesetz draft measured 0 of 32 §§ checked, against 11
  confirmed live. Not every change: an ordinary amendment stamps the version
  it ends, and re-asking on any change asked 283 searches again on one run.
- **`harnessCache.ts` imports node built-ins only** (14.12.2026,
  `tests/harnessCache.test.ts`). The memory harness loads it with plain
  node beside the built server (`scripts/harness/memory/serve-plain.mjs`),
  and plain node resolves no extensionless import. The coherence rule's
  import of `konsLaw` stopped the heap measurement before a deploy; the rule
  now lives in `harnessCoherence.ts`, which the harnesses load through
  vite-node. The test loads the module with plain node, as the harness does.

## The BGBl bench

- **The BGBl bench scores the engine and the gate, not the page's glue**
  (21.11.2026, `scripts/harness/kons.ts`). It does not drive
  `consolidate()`: the Artikel labels, the chains and the doubled laws are
  held by the oracle and by `tests/konsGolden.test.ts`, never by enacted
  law. Its input and its truth are read by the same reader (`konsTree`), so
  a block that reader drops is missing on both sides and scores
  „identisch".
- **The bench reads every Bundesgesetz of the period, and nothing drops out
  unsaid** (24.11.2026, `kons.ts --seit`, `scripts/lib/benchCensus.ts`).
  Nothing proves that every way a law can go wrong has been thought of, so
  the builder holds three things instead: no BGBl number is missing; every
  entry ends in one outcome; and a law the bench cannot score, a wrong
  repeal, or a kind of change no law before made, refuses the round until a
  person has read it and entered it in `benchKnown.ts`. A shown § that is
  not the law refuses nothing: the page prints that figure itself.
- **The bench reads RIS as it stands, not as a cache once saw it**
  (24.11.2026; details: `kons.ts`, „What `--cache` serves from disk"). An
  absence is asked live before it counts.
- **The bench passes a law's clause as the page does** (24.11.2026,
  `konsLaw.ts`): a Novelle may name its law only by its long title, so the
  resolver takes a name equal to RIS's long title, word for word.
- **The figure for the whole § is measured on the path a reader meets**
  (23.11.2026, `kons.ts --entwurf`, `scripts/lib/konsDraftPath.ts`). The
  BGBl bench says only that the engine and the gate reproduce RIS from the
  law's own instructions. The page's first figure is `consolidate` on the
  drafts behind that bench, scored only where the draft's instruction and
  the text in force went into the law unchanged, the one case with a single
  right answer. The second witness's figure stays beside it and is no
  evidence for drafts: on the bench it reads a Bundesgesetzblatt against
  itself.
- **The draft path counts the shown §§ no enacted law of the bench joins,
  and the page says how many** (24.11.2026). Such a § counts as „nicht
  Gesetz geworden" only on proof (`noArticleFor`); without it the § stays
  at „no law".
- **What the page composed for a new law is kept at first sight, and scored
  as it was** (24.11.2026, `scripts/lib/firstSight.ts`,
  `scripts/harness/firstSight.json`, `kons.ts --erstsicht`). Once a round's
  faults are fixed, how often the page is right on a law nobody corrected
  it on cannot be measured afterwards. Only the builder writes the file;
  no bench run on a law newer than the last round happens outside one. The
  figure stays off the page until it covers enough drafts (about three a
  month, so roughly half a year); until then the round prints it.
  Rejected: a weekly job that froze the rules at a git tag to score only
  later laws; its alarm would have watched the frozen code, not what runs.
- **A bench line promises nothing it does not check** (19.11.2026,
  `scripts/harness/kons.ts`): the class „unverändert gelassen" is split by
  why the § stood still, a § is scored under its own number, and the
  unrefused block sums to its denominator.
- **A bench keys a unit as the page keys it** (`unitKey`, `unitsByKey`;
  19.11.2026). The ME bench and the fault injection key the same way.

## Fault injection

- **A new gate rule is held to fault injection before it is trusted**
  (10.09.2026, `scripts/harness/faultInjection.ts`). A corpus shows only
  what a rule fires on, never what it lets through: the left check alone
  passed 93 % of lost sentences before an injection measured it.
- **The fault harness judges an annex fault through the whole chain the
  page runs** (21.11.2026, `judgeChain` in `faultInjection.ts`). A class is
  held to 95 % only where the chain can reach it (`CHAIN_FLOORED`); a class
  not held carries its reason in the record (`CHAIN_NOT_FLOORED`), so a
  floor never fails by construction and never passes by silence.
- **A heading at the foot of a §'s new text has to be the following §'s**
  (23.11.2026, `isFollowingHeading` in `kons/tguOracle.ts`). A removed pass
  falls to check 2's contradiction, no looser reading.
- **A fault builder builds what its name says** (21.11.2026,
  `scripts/lib/rightColumnFaults.ts`): a figure, not a label; a sentence,
  not a marker; an edit placed by the diff's word index, never at the first
  occurrence of its text.
- **A floored class that cannot occur on a path says so** (21.11.2026): the
  floor and the record read „nicht anwendbar" instead of „nicht gehalten",
  only while no site is found.
- **„Lücke" stays below the floor's 20 tries on the PDF path, and a round
  says so** (23.11.2026). Trying every skipped unit would clear the floor
  with no more evidence, so a round is written with
  `--erlaube-ungehalten=Lücke`.
- **`markedParas` is what the page marks, `uncheckedParas` every unchecked
  verdict** (21.11.2026, annex records): a figure about the mark reads the
  first.
- **An unchanged annex row is held against RIS, and a hit costs a mark, never
  the §** (the maintainer's decision of 23.11.2026, `unchangedRowsNotStanding`
  in `annex/coverage.ts`, `annexMark.ts`). The rule rejected on 11.09.2026
  withheld; since a § can carry „nicht bestätigt", a false alarm costs a
  pill. Only §§ that show a change. A foreign sentence inside a changed row stays under the left
  check's 95 % where it is short against its row, and the page says so.

## The § comparison and the stations

- **The § comparison is held by `scripts/harness/station.ts`** (19.11.2026):
  its invariants must hold for every pair, and every residue of its null
  comparisons that is not editorial carries its reason in
  `scripts/harness/stationBaseline.json`. A residue there is a line to
  explain or fix, never an accepted one.
- **The drafts an Initiativantrag carries whole are measured apart**
  (22.12.2026, `station.ts`, section `motions`): the same pairs, invariants,
  symmetry, null comparison and mutations, outside the counters, the
  baseline and what `genauigkeit.ts` reads, so the Vorlagen' figures do not
  move with them. A breach or a missed mutation there fails the run.
- **Which law an item reaches is held by `scripts/harness/bgblReach.ts`**
  (22.12.2026, `pnpm harness:bgbl-reach`): every item RIS names on a
  Teil-I record of a period, through `kundmachungOfItem`, the search the
  comparison runs, with the route that named its law. `station.ts` and the
  bench start from drafts and cannot see a motion that carries none; a change to the search
  is measured with this one, before and after (`--out`, `--vergleich`),
  and every item that moved is read. Its first run found Parliament
  linking an unrelated law for four items of GP XXVII (`abweichend`,
  1698, 3654 and 4068/A, 1041 d.B.), which the comparison followed until
  RIS's key overrode such a link (`comparison.md`).
- **The § comparison is held to faults** (20.11.2026,
  `scripts/lib/stationMutations.ts`, `station.ts --mutationen`): a change
  of substance set into a unit may never come out „unverändert",
  „redaktionell" or without a marked run; a miss fails the run.

## The Länder

- **The Länder's harnesses fail as the Bund's do** (20.11.2026,
  `landStations.ts`, `landGuard.ts`). An invariant hit read and found to be
  the documents' own stands in `landStationsAccepted.json` with its reason,
  and an entry whose hit no longer occurs fails the run as a new hit does.
  Kärnten's comparison stands in the record apart from the four Länder the
  draft rules are asked of.
- **What a Land's § strikes is held against the draft, and sets the mark**
  (the maintainer's decision of 23.11.2026, `struckNotHeld`,
  `landTguGuard.ts`). „Nicht geprüft" where struck words have no
  instruction, or where a § with no new word strikes what the draft does
  not name. Nothing is withheld. Kärnten's §§ shown as changed or new all
  carry „nicht geprüft" (`withoutDraftRules`): no draft rule is asked of
  them.
- **A Land's law page has a harness** (20. and 22.11.2026,
  `scripts/harness/landLawChanges.ts`): every § RIS ties to a
  Landesgesetzblatt ends exactly once, shown or withheld with a reason, or
  the section is off with its sentence. From the cache alone it cannot read
  a § never compared before: only a run against RIS shows a newly matched
  law's comparisons.

- **The counts on `/datenlage` are a dated record of the monitor's own
  lists** (03.12.2026; `scripts/corpus/datenlage.ts`,
  `scripts/lib/datenlageCount.ts`, `shared/data/datenlage.json`). Four
  answers of the site's own `/api/laender`, the running list and one per
  period, are fetched one at a time, saved, and counted by a pure function:
  per Land and kind of draft, how many rows carry a start and an end of the
  Frist, a found Kundmachung and whether the monitor's search found it with
  one candidate or several, the furthest station, and a Textgegenüberstellung
  among the documents. No request goes to a Land for it. A Land the answers
  could not read has no counts, never a zero. The record holds counts only,
  no title and no name. It names a day and no commit: what is measured is
  the deployed site's lists, not the checkout. The figures at the cells
  compose from it what it counts: how often the monitor's search found a
  Land's Kundmachung (`kundmachungFigure`, `verordnungKundmachungFigure`)
  and the end of the Frist Kärnten (after its archive of 2021) and
  Salzburg drop (`deadlineDroppedFigure`), so no such figure is typed and each stands
  once. The two tables „Was der Monitor selbst erschließt" and „Was wieder
  verschwindet" composed them from 03.12.2026 to 04.12.2026.
- **The states kept by hand are held against that record, one rule per case
  a list count can decide** (03.12.2026, `tests/datenlageRecord.test.ts`).
  When the states were first held against a count, on 14.11.2026, eleven
  cells were wrong. Each rule says in its comment what the count cannot
  show: closed rows prove an archive is read, not how far back it reaches;
  a draft without a Regierungsvorlage may not have gone on, so a missing
  station is never proof of a gap. A rule that fails on a regenerated record
  is read at the source and the state or the cell's text is corrected; the rule
  is never bent.
- **A figure of `/datenlage` stands at its cell, and comes from that record
  where the record counts the same drafts** (03.12.2026). The list
  „Gemessen" at the page's end is gone: a figure shows under its step in
  the opened source and under its source in the opened step
  (`datenlageFiguresAt`, `DatenlageFigureNote`), with what was counted and
  the day. Since 04.12.2026 that holds for the counts of the two tables
  between the first and the second sheet too: the links the monitor makes
  itself stand at their cells „Kundmachung" and Kärnten's „Weg"
  (`datenlageLinkFigures`), the dropped end of the Frist at Kärnten's and
  Salzburg's „Frist", and the join of RIS and Parliament, which belongs to
  no step, under the Bund's summary in its opened row
  (`DATENLAGE_ROW_FIGURES`). The same thing stood twice, as a mark with its
  „how" and as a line with its count; seven of the ten lines of the first
  table were exactly the hatched cells, four of the six of the second the
  cells of „Archiv". Whether the monitor keeps what disappears is one
  sentence in the opened steps „Archiv" and „Frist". Of the four figures about a Land that were typed by hand, two
  are built from the record: Kärnten's on the Frist of its
  Verordnungsentwürfe (`verordnungFristFigure`: the record marks an end
  reckoned from the cover letter), and Salzburg's on the
  Textgegenüberstellung (`gesetzTguFigure`: 93 of 239 Gesetzesentwürfe in
  the periods of the XXVI. to XXVIII. GP on 03.12.2026, the periods taken
  from the record). Salzburg's typed figure counted the Land's whole
  register since 2004 (151 of 357), the record the lists of three periods,
  two different sets of drafts. Decided 03.12.2026: the page shows the
  count's, because it renews itself and counts drafts a reader can open
  here; the register's 151 of 357 stays in the research memo
  (`docs/research/laender-luecken.md`). Burgenland's on the
  Textgegenüberstellung stays typed, because the record has no split by
  period, and a rule holds its numbers against the record. Oberösterreich's
  stays typed: its list rows carry no documents, so the record cannot see a
  Textgegenüberstellung there. The Bund's
  figures and the Länder's on the EU-Bezug are outside what the record
  counts. What the monitor makes of a source, how often its own comparison
  is right, stays `/genauigkeit`'s.
- **`/datenlage` says „Gezählt", `/genauigkeit` says „Gemessen"**
  (03.12.2026). The first page counts what is there, the second measures
  how often the monitor is right, and each keeps its word: over a figure at
  a cell (on every sheet, the EU's and the Anliegen's tables too, since
  04.12.2026; over the figures of their blocks before), and as the last
  column of „Was der Monitor selbst erschließt" while that table stood
  (03.12.2026 to 04.12.2026; how often a link was found is a count). All
  three said „Gemessen" until 03.12.2026. „Gezählt" is the word `/zahlen`
  gives its counts. The one „gemessen" left on `/datenlage` introduces
  figures that are `/genauigkeit`'s own („…die der Seite Genauigkeit,
  gemessen am …").

## From a round to /genauigkeit

- **The figures on `/genauigkeit` come out of a measurement round, never
  out of a hand** (19.11.2026). `scripts/harness/genauigkeit.ts` reads the
  round's records — `kons.ts`, `faultInjection.ts` on both annex paths,
  `annexPdf.ts`, `station.ts`, `accounting.ts` with and without `--ris`, and
  the Länder harnesses' `summary.json` — and writes
  `shared/data/genauigkeit.json` with the day and the commit measured;
  `shared/utils/genauigkeit.ts` puts it into words. Not in CI: the
  accounting asks a running server and a round takes minutes. A figure
  typed into copy is wrong by the evening.
- **A round reaches `/genauigkeit` only where it passed its own gates**
  (20.11.2026, `scripts/lib/genauigkeitRound.ts`). Every harness record
  names its commit (`+dirty` over an uncommitted tree), its time and how
  much of its corpus it reached (`scripts/lib/harnessRecord.ts`). The
  builder refuses a missing record, a funnel that does not add up, station
  breaches, Länder hits, records from more than one day, an accounting
  with failures, a fault floor that failed or did not run, a floored class
  tried fewer than 20 times („nicht gehalten", never a pass), records of
  several commits or of a dirty tree, a corpus reached in part, and a
  confirmed § whose designations deviate from the enacted text. Two
  exceptions, only by name and written into the record:
  `--erlaube-ungehalten`, `--erlaube-gemischt`.
- **A round names one period, and the builder holds it** (23.11.2026,
  `--nur-periode`, `inPeriod`). RIS ignores the period filter, so „the 400
  newest" held drafts of the period before. The weekly drift alarm keeps
  the whole window. The page also says the whole the readable annexes are a
  part of: drafts in RIS, with an annex, read, without an amending clause,
  refused.
- **The Länder's records are held like the Bund's** (23.11.2026): a
  tampered round of 40 of 372 pairs had built without refusal. The builder
  refuses a Land that did not reach its documents, breaches, missed
  mutations, a failed floor, baseline findings and an unbalanced page
  accounting.
- **The record says what the page shows of the ministry's annex, and what
  catching did with a §** (22.11.2026, `annex.marks`, `annex.chain`). Since
  the mark stands on the gate, the gate's verdicts are not what a reader
  sees. The builder refuses annex records
  written before the mark, records whose shown §§ are not the gate's
  verified and unchecked ones, a fault record without the chain, and a
  floored chain class that fell. A wrong word, figure or label in the new
  text never withholds the § — it is shown with „nicht bestätigt" — so each
  bar of the chain says under it how many caught faults leave the § on the
  page (`faultNoteDe`), and the page's opening says „wird nicht gezeigt oder
  trägt einen Vermerk". A floored class the harness says cannot occur on a
  path („nicht anwendbar") is not an unheld one and needs no
  `--erlaube-ungehalten`.

## What /genauigkeit shows

- **`/genauigkeit` is scanned, not read: shares in view, counts one click
  down** (maintainer, 24.11.2026). Exact counts of Paragraphen and Entwürfe
  tell a reader less than shares and figures. Four shares at the top, as
  large as a heading; what stays to check as lines that open in bold; one
  picture of an injected fault for what every share is of; and per kind of
  comparison the same order (`GenauigkeitArt`): what it is held against,
  one figure, the faults, „Im Einzelnen" — the order of `DataSection`, as
  on `/zahlen` (29.11.2026). The figure is one stacked bar where a § can be
  one of several things (`StackChart` with `genauigkeitRows`: no mark in
  ink, „nicht bestätigt" dark grey, „nicht geprüft" the pill's dotted
  outline, not shown the dashed one, each class as the § looks on the
  page, no hue), the same bar for how many whole §§ are shown
  (`GenauigkeitGanzGezeigt`, maintainer, 29.11.2026: ganz gezeigt in ink,
  not written out hollow, the reasons as rows under it in the order of the
  steps, each with its share and its why; until then a funnel of four
  shrinking bars, four overlapping percentages where a reader quotes one
  split), tiles where nothing splits (`StatTiles`), and frequencies („34
  von 1.000") where a percentage would read as rounding. The squares of 100
  that stood here from 24.11.2026 went on 29.11.2026 (maintainer): one
  picture for one kind of figure across the site, and a share with its
  count says what „73 von 100" said. Parts of one whole are rounded by
  largest remainder (`largestRemainder`), so the shares add up to 100 and
  the funnel's tenths (`wegFunnel`)
  subtract from step to step. Every count, rule and sentence stands under „Im Einzelnen" of its
  kind. A figure measured where the rules were tuned says what that means
  for a reader at its figure in the section („Bei neuen Gesetzen kann der
  Anteil niedriger sein"); the tile at the top carries only where it was
  measured („Gemessen an Paragraphen, die so Gesetz wurden, wie der Entwurf
  sie vorschlug"). The cause — the rules were developed on part of these
  laws — stands under „Was die Zahlen nicht sagen"; at the tile it was a
  caveat no reader could decode (maintainer, 24.11.2026).
- **The copy follows what simulated readers misread** (24.11.2026): two
  agents given only the page's screenshots and text, an NGO's policy
  officer on a laptop and a citizen without legal training on a phone.
  - a catch rate carries its verb („0,2 % gefangen"; since 29.11.2026 in
    the fault table's column heads, `faultHeadsDe`): bare, the comma's
    0,2 % read as „commas almost never go missing";
  - not „zweite Lesung" (a stage in Parliament the monitor follows) but
    „Gegenlesen am PDF" and „liest den Entwurf ein zweites Mal";
  - each share at the top says what it is not or what remains: read bare,
    a share read as „a third of the changes missing", „correct",
    „error-free" or „drafts pass unchanged" (the framing rule);
  - „Was selbst nachzusehen bleibt" opens with the instruction and gives
    each mark its own line and action; the term „Textgegenüberstellung" is
    explained where it first appears again;
  - a § not written out whole is „nicht ganz ausgeschrieben", not
    „scheidet aus";
  - the Länder whose Textgegenüberstellung the monitor does not read are
    named as „Nicht im Monitor" under the Länder's bar and in the
    checklist, from the record and `LAND_NAME` (`landsNotRead`), never
    typed; and why Kärnten has no check stands there: its right column
    prints the draft's Anweisungen, so the new text has nothing second to
    be held against;
  - under each count of „Regelverstöße", what the rules check;
  - one word for what a draft orders, „Anweisung"; see „The page says
    „Anweisung", never „Anordnung"" in `docs/decisions/ui.md`.

  A simulated reader is not a user test (those wait for 2027); it finds
  wording a reader stumbles on, not whether the page serves its people.
- **On `/genauigkeit` a § that is not shown is counted at the step it ended
  at, and a blind spot is a row of its own** (19.11.2026; a short bar until
  29.11.2026). The harnesses and the
  commit measured are not on the page, which is for a reader and not for a
  developer — the record carries both.
- **Each kind of comparison names on `/genauigkeit` what its check does not
  catch, measured** (19.11.2026): a fault class the harness injects stands
  in exactly one of the page's groups (`tests/genauigkeit.test.ts` fails on
  a key no group names), and a blind spot by construction — a unit RIS
  lacks too, a foreign sentence in both columns alike, one misread word in
  a Land's right column — is a row of its own, never left out of a range,
  and its count of tries stands under „Im Einzelnen" (since 24.11.2026; a
  row of fewer than 100 tries says so under its label). Shares are rounded down,
  so the page never claims a catch that was not measured.
- **The injected faults are a table: a row per kind of fault, the share
  caught and how many of 100 went unnoticed, in two groups** (maintainer,
  29.11.2026, `GenauigkeitFehler`, `faultFiguresDe`; `FAST_IMMER`,
  `fehlerBild`). „Fast immer gefangen" is at least 95 %, in the row's
  weakest class too; every other kind stands under „Nicht immer gefangen"
  with one sentence of what it means for a reader (`FaultBar.why`), so a
  new round that moves a row needs a sentence, not a silent place. Until
  then each group was a bar: every bar stood between 80 and 100 %, so they
  all looked full, and the strong group's bar drew a range as one share.
  The figure a reader quotes is the one missed („jeder fünfte bleibt
  unbemerkt"), and „unter 1" stands where one was missed, never „0".
- **A row names its weakest class, and a catch rate is not an accuracy**
  (23.11.2026): a sum over classes hides its weakest, and `weakestOf`
  prints it under the row's label („schwächster Fall …"). A part of a whole is rounded to the nearest
  tenth (`partDe`), a catch rate down (`shareDe`): otherwise the same share
  stands on the page twice, differently.
- **The share of whole §§ shown counts only the §§ that have a proposed
  version to compose** (19.11.2026, `wegFunnel`). A § the draft repeals has
  none, and a § of a law the draft enacts anew is the draft's own text;
  both are named beside the figure. The page gives the annex's figure
  first: the annex is the change, the composed § the addition, and „half of
  the §§" read alone sounds as if half the changes were missing.
- **The pill at a § is a „Vermerk" in reader copy** (22.11.2026), in the
  method note and on `/genauigkeit` alike. „Markierung" is the colour that
  shows a change, in every section's credit line and in the gap sentence
  „ohne Markierung"; a § „ohne Markierung" would be one without highlighted
  changes.
