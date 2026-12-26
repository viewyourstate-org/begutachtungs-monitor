---
paths:
  - "server/utils/kons/**"
  - "shared/utils/{explanationKey,unitWord,scheduleNumber,annexOutcomes}.ts"
  - "app/components/compare/{LesefassungDisclosure,AnnexLawEnd}.vue"
  - "app/utils/{lesefassung,annexGroups}.ts"
  - "scripts/harness/{kons,konsJudge}.ts"
  - "scripts/lib/{konsDraftPath,konsGoldenKeys}.ts"
---

# The consolidated reading (Lesefassung)

The engine that carries out a draft's Anweisungen on the text in force, and
the oracle that holds the result against the ministry's
Textgegenüberstellung (the annex). The annex's readers:
`docs/decisions/annex.md`; the draft check: `docs/decisions/draft-check.md`.

## What may be shown

- **A § of our own consolidated text is shown only where the engine did not
  refuse, the result is plausible, and the ministry's annex confirms it**
  (`gateParagraph`). A wrongly applied Anweisung publishes a law text that
  does not exist, the worst error this tool can make. A missing refusal says
  nothing about correctness, so without a readable annex nothing is shown.
- **Refusing beats coverage.** An Anweisung is never applied in part; every
  target is resolved before any is written.
- **„Confirmed" is a finding, never the default,** and unchecked is not
  checked-and-wrong. A withheld text is emptied on the server.
- **Silence is not „unchanged".** Every list of shown §§ says of how many.
  Every changed § has exactly one outcome with its cause, and a refused §
  stays in the denominator.
- **Real states answer, outages throw.** A timeout is never cached as a fact
  about a draft („no annex", „law not found").
- **Our own limits are named as ours.** `nicht-geladen` says „mehr
  Paragraphen, als wir für eine Seite laden", so it may stand only where the
  draft's §§ exceed `KONS_MAX_PARAGRAPHS`, the only load ceiling there is.
- **„anhang-fremd" says nothing about a ministry's text.** Of 232 such §§,
  152 were our own reader, check or lookup (census of 20.11.2026). The site
  makes no claim against an annex that is not proven for that case.
- **A § the annex contradicts is shown only where the draft's own
  Gesetzestext settles every place** (maintainer; `kons/draftWitness.ts`).
  The second reading is the PDF in the same RIS record, printed from the
  ministry's own document. RIS's HTML is made from the XML the engine reads
  and is no witness; Parliament's copy is not read. Both wordings stand at
  the § („wie wir sie lesen"), and it is never counted as confirmed.
- **A repeal is a result like any other, and the annex can contradict it**
  (`annexKeepsUnit`). The page prints no text at a repeal, so a wrong one
  would stand unnoticed.
- **The § a new § is inserted beside is not a § the draft changes**
  (`anchorParagraphs`). „Nach § 505 wird folgender § 506 angefügt" changes
  § 506 alone. The anchor is loaded, on top of the § budget, and has no
  outcome; counted, it would stand for a change the draft does not make.
- **One outcome stands at one block** (`placeAtParagraphs`). Where a unit is
  printed as two blocks, the smaller one says nothing, not even „nicht
  gefunden".
- **A shown § names the annex law it was checked against,** in a single
  Novelle too (`annexLawOf`).
- **Its name on the page is „Ganzer Paragraph in der vorgeschlagenen Fassung
  (nicht amtlich)",** everywhere it is mentioned. „Lesefassung" stays a word
  of code and docs: readers have met it nowhere. „Ganzer Paragraph danach"
  was tried and read as „the next paragraph".
- **Repealed §§ are not listed in it, and it is no section of its own.** Both
  would repeat the line above it.

## The standing text

- **A § whose text RIS now files in a later BGBl's version says so, in one
  neutral sentence** (`standingOnDay`, `laterAmendment`). The sentence
  reports RIS's record and never says „rückwirkend geändert": RIS dates such
  versions back, and what took effect when only the BGBl says. It is no gap
  sentence, because nothing is missing.
- **A label under which RIS returns two documents names neither**
  (`KonsLawAtDate.shared`). RIS files the transitional Artikel of several
  Novellen all as „Art. 1" of the law, and two versions of a § can be in
  force on one day. Nothing in the label tells which one an Anweisung means,
  so the § is withheld as `nummer-zweifach` (wording by the maintainer) and
  the annex check leaves it unchecked.
- **A BGBl citation never loses its Teil:** 84/2001 is one law in Teil I and
  another in Teil III.
- **RIS files a schedule under digits only, and all its parts share the
  number** („Anhang XIV" is „Anl. 14", „Anlage A/m1" is „Anl. 1/m1"; a bare
  „Anl." is a law's only schedule). `shared/utils/scheduleNumber.ts` is the
  one reader of a schedule's number. A lettered, dotted or slashed
  designation is read whole and then ends in a refusal, on purpose: cut to
  its digits it would meet the first of several parts, and a letter alone the
  law's only schedule.

## Reading an Anweisung

The special forms, each with its example, reason and measurement, are
documented at their functions in `kons/novao.ts` and held by
`tests/novao.test.ts`. The rules behind them:

- **The grammar grows only from lines measured in the corpus,** never on
  suspicion (`pnpm corpus:novao-forms`).
- **What a clause names is held against what its reading used; a rest
  refuses the clause** (`unaccounted`, `Took`). A quotation, a mark set in
  words („ein Beistrich gesetzt") or a § that no operation carries means part
  of the Anweisung was lost. Every new branch that builds an operation has to
  record what it built it from.
- **An address keeps every level it names; a level the model does not have
  refuses, it never widens.** A numbered Punkt with a unit below it, a dotted
  Ziffer („Z 1.10.6"), an Abschnitt inside an Artikel, a table row under
  „jeweils": dropped, each would move the change to a larger or another unit.
- **A unit deletion is carried out only where every noun its verb governs
  belongs to the address** (`partStruck`, `partBeforeVerb`). Any other noun
  names a part of the unit („die Zeilen betreffend …", „die Überschrift"),
  and carrying it out would report the whole unit as repealed. An unseen noun
  refuses too.
- **Each operand goes only to the places its own part of the line names.** „In
  §§ 39 und 55a … ‚A' durch ‚B' und in § 39 … ‚C' durch ‚D'" is two clauses
  (`splitParagraphClauses`, `splitPlaces`: two functions on purpose, they cut
  at different places). „jeweils" on a place of a schedule the model has no
  level for is refused (`placeEverywhere`), because it would run over the
  whole schedule.
- **The § a schedule belongs to is not its address.** In „Die Anlage zu § 30
  Abs. 1 Z 4 entfällt" the units behind „zu" are the owner's; read as the
  schedule's, only its Z 4 would go (`OWNER_UNITS`, `unclearScheduleOwner`).
  Whether „Anlage zu § 4 Z 3" means the schedule of § 4 Z 3 or its Ziffer 3
  the line cannot tell; the applier asks the standing text and refuses where
  both or neither fit (`ownerOrSchedule`).
- **A § of or in a schedule is refused and named** (`paragraphOfSchedule`,
  `SCHEDULE_CLAUSE_PARAGRAPH_RE`). The Sparkassengesetz's „Anlage zu § 24" has
  §§ of its own, and such lines used to land on the law's § 1. RIS files the
  schedule as one document without a key per §, so it is changed only as a
  whole or by a phrase found in it (`section` in `lawtext/konsTree.ts`,
  `scheduleRefusal`).
- **New text that opens an Artikel as a unit is refused,** and the Artikel is
  counted and withheld under its own number (`ARTICLE_IN_PAYLOAD`). Carrying
  it out needs a payload reader for Artikel, which is not built: two drafts
  of the corpus amend an Artikel law.

## Applying it

- **A unit is looked up by number, kind and Artikel; a number several units
  carry names none of them, unless the run says which** (`ofAddress`,
  `sharedNumber` in `kons/lawApply.ts`). RIS gives „Art. 1" and „§ 1" of one
  law the same bare id. Taking the first one repealed § 1 where „Artikel 1
  entfällt" was meant.
- **A refused line locks every § it names or would create** (`refusedUnits`,
  `lockedForms`), a schedule also under the number alone, as RIS files it. A
  lock too many withholds one §; a lock too few shows a § as clean that is
  not.
- **§§ the annex is silent on are still loaded.** Skipping them to save budget
  was tried and lowered coverage: Anweisungen need them as anchors.

## Units and their words

- **One reader decides which unit an annex row is, for the oracle and the
  page** (`shared/utils/explanationKey.ts`). A form one side learns goes into
  the shared reader, never into a pattern of one side; otherwise the outcome
  stands at the wrong block. The key of a schedule is still built twice
  (`unitKey` on the server, `annexUnitId` on the page) and has to agree.
- **A sentence about a unit takes that unit's word,** „Paragraph" or
  „Artikel" (`shared/utils/unitWord.ts`), and only `articleUnitLaws` decides
  which. No sentence reads it off a designation.

## The oracle

Its checks, and what each cannot see, are documented in `kons/tguOracle.ts`.

- **„(Anm. N)", „Beachte für folgende Bestimmung" and a dated version label
  are RIS's notes, no text on either side.** `lawtext/konsTree.ts` and the
  annex gate read them alike and change together, or the annex check loses
  §§.
- **Where a § is too long to compare in full, the oracle contradicts instead
  of confirming unchecked** (`MAX_LINEAR_CELLS`, 30 million token pairs). Up
  to there it compares past the display ceiling; which readers do so is in
  `docs/decisions/comparison.md`.
- **The oracle and fault injection do not prove that the output is free of
  error.** Only the BGBl test bench has ground truth: RIS's text after entry
  into force. The engine was tuned on 60 of its Gazettes; over the 140 before
  them, 304 of 308 were identical.
- **A confirmed § has to carry the law's designations, not only its words**
  (`markerSequence` in `scripts/harness/kons.ts`). The word comparison does
  not see „(2)", „3." or „b)", and the page shows them.
- **A heading at the foot of a §'s new text has to be the following §'s**
  (`isFollowingHeading`); otherwise the § is a contradiction. No looser
  reading.
- **All current figures of engine and oracle come from the measuring round**
  (`shared/data/genauigkeit.json`, shown on `/genauigkeit`; skill
  `harness-round`), never from this file.

## Tried and rejected

- **More tolerance when matching against the annex** (ignoring commas and
  brackets, a counted check): it hides real contradictions.
- **A word balance as a sixth check:** it withdrew about 44 sound
  confirmations for group titles, abbreviations and rows paired differently.
  Check 3 catches 99.0–99.9 % of the same faults and withdraws none.
- **The Erläuterungen as a second witness:** 71 % of their quotes stand in
  neither text.
- **Checking a shown § for gaps in its Ziffern and Literae:** it would have
  withdrawn 3 or 38 of 612 shown §§, all of them correct, and caught nothing.
- **A word census of RIS's XML against our tree:** it flags 2,991 of 4,000
  documents.
