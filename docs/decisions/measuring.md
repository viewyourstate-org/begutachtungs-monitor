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

What the instruments in `scripts/harness` prove and do not prove, what a round
must pass, and what `/genauigkeit` may say. The commands and the order of a
round: skill `harness-round`.

## Measuring

- **Every measurement calls the shipped function, never a copy,** and code in
  a harness that passes judgement is tested like production code.
- **A harness finds a law and reads a document as the page does**
  (`scripts/lib/productionSources.ts`, `getParliamentHtml` for the charset). A
  failed lookup is a draft not reached, never a law that does not exist.
- **Print the corpus asked for beside the corpus reached.** A shrunk corpus
  looks like a full one.
- **A population is drawn by the filters of the path measured,** not by those
  of a module beside it. The law list's filter knows „Bundesgesetz" only; a
  count that borrowed it missed 676 d.B. XXVI, a Bundesverfassungsgesetz, and
  looked complete.
- **An engine change is measured over the corpus the published figures stand
  on** (`round.sh`: `kons.ts --seit`, every Bundesgesetz of the period), never
  over a shorter run.
- **Report per draft (median, share of drafts).** A few large laws dominate a
  pooled percentage.
- **Figures about windows, claims and joins come from a production build with
  cold caches.** The dev server's derived cache keeps entries from before a
  code change, and the stock in RIS grows between two runs.
- **Two runs are compared draft by draft in their `--json`, not by the pass
  mark.** Every invariant can hold while one counter doubles from a single
  draft. A change to the oracle, the engine or the annex reader needs the fault
  floor on both paths and the BGBl bench with the oracle.
- **The first alarms of a new check are read by hand:** they find faults of the
  readers, not only of the engine.
- **A Vorlage published as HTML and as PDF is a free control of both
  readers.** It found a list lost from the PDF (630 d.B.) that reading by eye
  had missed.
- **The harness cache never answers the Begut list** (`isBegutSearch` in
  `harnessCache.ts`). Served from disk it freezes every round, and the weekly
  drift alarm cannot see a new draft, the only thing that shows a ministry's
  new layout.
- **A law's two RIS answers come from one state of RIS**
  (`searchContradictedByHistory`). The §§ in force on a day and the law's
  history are separate requests; combined across a correction in RIS, a sound
  draft measured 0 of 32 §§ checked. The search is asked again only where the
  history contradicts it, not on every change: an ordinary amendment stamps
  the version it ends.
- **The nightly smoke test takes a page's title from the constant the page
  sets** (`scripts/ci/ssrSmoke.ts`, `shared/utils/pageNames.ts`). A copy typed
  into the test turns the night red at every rewording.

## What each instrument proves

- **The BGBl bench (`kons.ts`) scores the engine and the gate, not the page.**
  It does not drive `consolidate()`: labels of Artikel, chains and doubled laws
  are held by the oracle and by `tests/konsGolden.test.ts`. Its input and its
  truth go through one reader (`konsTree`), so a block that reader drops is
  missing on both sides and scores „identisch".
- **The bench reads every Bundesgesetz of the period, and nothing drops out
  unsaid** (`benchCensus.ts`). No BGBl number may be missing, and every entry
  ends in one outcome. A law the bench cannot score, a wrong repeal or a kind
  of change no law made before refuses the round until a person has read it and
  entered it in `benchKnown.ts`. An absence in RIS is asked live before it
  counts.
- **The figure for the whole § is measured on the path a reader meets**
  (`kons.ts --entwurf`, `konsDraftPath.ts`): `consolidate` on the drafts,
  scored only where the draft's instruction and the text in force went into the
  law unchanged, the one case with a single right answer. A shown § no enacted
  law joins is counted and said; it is „nicht Gesetz geworden" only on proof
  (`noArticleFor`). The second witness's figure is no evidence for drafts: on
  the bench it reads a Bundesgesetzblatt against itself.
- **What the page composed for a new law is kept at first sight and scored as
  it was** (`firstSight.ts`, `firstSight.json`). Once a round's faults are
  fixed, how often the page is right on a law nobody corrected it on cannot be
  measured any more. So only the builder writes the file, and no bench runs on a
  law newer than the last round outside a round. The figure stays off the page
  until it covers enough drafts (about three a month, so half a year).
  Rejected: a weekly job on rules frozen at a tag; it watches code that does not
  run.
- **A bench keys a unit as the page does** (`unitKey`, `unitsByKey`).
- **A new gate rule is trusted only after fault injection**
  (`faultInjection.ts`). A corpus shows what a rule fires on, never what it lets
  through: the left check alone passed 93 % of lost sentences.
  - A fault is judged through the whole chain the page runs (`judgeChain`). A
    class is held to 95 % where the chain can reach it (`CHAIN_FLOORED`); every
    other class carries its reason (`CHAIN_NOT_FLOORED`).
  - A fault builder builds what its name says: a figure, not a label; placed by
    the diff's word index, not at the first occurrence of the text.
  - „Nicht anwendbar" (no site for the fault on this path) is not „nicht
    gehalten" (fewer than 20 tries). „Lücke" stays under 20 on the PDF path;
    trying every skipped unit would clear the floor without more evidence, so
    the round is written with `--erlaube-ungehalten=Lücke`.
- **A figure about the mark reads `markedParas`,** what the page marks;
  `uncheckedParas` is every unchecked verdict.
- **`station.ts` holds the § comparison's invariants for every pair.** A residue
  of a null comparison that is not editorial carries its reason in
  `stationBaseline.json`: a line to explain or fix, never an accepted one. With
  `--mutationen` a change of substance may never come out „unverändert",
  „redaktionell" or without a marked run. The drafts an Initiativantrag carries
  are measured apart, outside the published figures; a breach there still fails
  the run.
- **`bgblReach.ts` holds which law an item reaches.** `station.ts` and the bench
  start from drafts and cannot see a motion that carries none.
- **The Länder's harnesses fail as the Bund's do** (`landStations.ts`,
  `landGuard.ts`). A hit that is the documents' own fault stands with its reason
  in `landStationsAccepted.json`; an entry whose hit is gone fails the run too.
- **`landLawChanges.ts` cannot read a § never compared before from the cache
  alone:** a newly matched law shows only in a run against RIS.

## From a round to `/genauigkeit`

- **The figures come out of a round, never out of a hand.**
  `scripts/harness/genauigkeit.ts` reads the round's records and writes
  `shared/data/genauigkeit.json` with the day and the commit;
  `shared/utils/genauigkeit.ts` puts them into words. Not in CI: the accounting
  asks a running server.
- **A round that misses a gate is not published** (`genauigkeitRound.ts` names
  every reason). The gates: all records there, of one day, one clean commit, one
  period and the whole corpus; every account balanced; no failed invariant, no
  Länder hit; the floor held with at least 20 tries a class; no confirmed § under
  a wrong number. Two exceptions, by name only and written into
  the record: `--erlaube-ungehalten` and `--erlaube-gemischt`.
- **A round is cut to one period by us** (`--nur-periode`). RIS ignores the
  period filter, so „the 400 newest" reach into the period before.
- **The record counts what the page shows, not the gate's verdict**
  (`annex.marks`, `annex.chain`). A wrong word, figure or label in the new text
  never withholds a §, it is shown with „nicht bestätigt"; so the page says for
  each kind of fault how many caught ones leave the § in view (`faultNoteDe`).
- **When what the monitor reads changes between two rounds, the sentences follow
  at once and no figure moves** (maintainer). A Land read since the round is named
  as read and not yet measured (`LAND_READ_SINCE_DE`); a Land no longer read keeps
  the round's figures, told in the past tense (`KAERNTEN_PAST`).

## What `/genauigkeit` may say

- **The page is scanned, not read: shares in view, counts one click down**
  (maintainer). One kind of figure has one picture across the site: the stacked
  bar, without a hue, each class drawn as the § looks on the page.
- **A catch rate is not an accuracy.** It carries its verb („0,2 % gefangen"),
  since the bare figure for the comma reads as „commas almost never go missing".
  Each share at the top says what it is not or what remains: read bare, a share
  reads as „error-free" or „drafts pass unchanged".
- **No fault class is left out.** Each stands in exactly one group
  (`tests/genauigkeit.test.ts`), and a blind spot by construction is a row of its
  own, never dropped from a range. „Fast immer gefangen" means at least 95 %, in
  the row's weakest class too (`FAST_IMMER`); every other row has a sentence of
  what it means for a reader (`FaultBar.why`) and names its weakest class.
- **Rounding never flatters** (`shareDe`, `partDe`, `largestRemainder`). A catch
  rate is rounded down, a part of a whole to the nearest tenth, parts of one whole
  so that they add up to 100. „Unter 1" stands where one fault was missed, never
  „0".
- **The share of whole §§ counts only §§ that have a proposed version to compose**
  (`wegFunnel`). A repealed § has none, and a § of a law enacted anew is the
  draft's own text; both are named beside the figure. The annex's figure comes
  first, or „half of the §§" sounds as if half the changes were missing.
- **A figure measured where the rules were tuned says what that means for a
  reader:** on future laws the share can be lower. The cause stands under „Was die
  Zahlen nicht sagen".
- **Länder whose Textgegenüberstellung is not read are named as „Nicht im
  Monitor", from the record** (`landsNotRead`), never typed.
- **Words fixed because the obvious one misleads:** „Gegenlesen am PDF", not
  „zweite Lesung" (a stage in Parliament); „nicht ganz ausgeschrieben", not
  „scheidet aus"; „Vermerk" for the pill, since „Markierung" is the colour that
  shows a change. Names of harnesses and the commit are not on the page.
- **A simulated reader is no user test.** It finds wording that is misread, not
  whether the page serves its people.
- **`/zahlen` says „Gezählt", `/genauigkeit` „Gemessen":** the first counts what
  is there, the second how often the monitor is right.

## The count of the monitor's own lists

- **`shared/data/datenlage.json` counts the Länder's rows from the live site's own
  `/api/laender`** (`pnpm corpus:datenlage`), with no request to a Land. It holds
  counts only, no title and no name. A Land the answers could not read has no
  counts, never a zero.
- **The states kept by hand in `shared/utils/datenlage.ts` are held against
  it** (`tests/datenlageRecord.test.ts`). A rule that fails on a new record is
  read at the source and the state is corrected, never the rule bent. A missing
  station proves no gap: a draft may not have gone on. No page shows the
  counts; if they are shown again, their place is `/genauigkeit`, since they
  measure the monitor.
