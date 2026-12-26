---
paths:
  - "server/utils/annex/**"
  - "app/components/compare/TextComparisonSection.vue"
  - "app/utils/annexNotes.ts"
  - "scripts/harness/annexPdf.ts"
  - ".github/workflows/annex-drift.yml"
---

# The ministry's annex (Textgegenüberstellung)

The ministry's Textgegenüberstellung: what it may be used for, the gate that
decides what is shown of it, and its PDF reader. The engine and the oracle:
`docs/decisions/lesefassung.md`; the check of its columns against the draft:
`docs/decisions/draft-check.md`.

## Principles

- **The annex confirms text, it never supplies it.** It is the ministry's
  reading aid: its proposed versions differ from the draft, and its column of
  the law in force from RIS, too often to print either as the law (figures:
  `scripts/harness/me.ts`).
- **What changed is computed by our own word diff.** The ministry's yellow
  highlighting leaves many differences unmarked (figures:
  `annex/comparisonRows.ts`).
- **Licence decides the source order, not completeness.** RIS publishes a
  draft's annex as CC BY and is read; Parliament's copy is only linked,
  although it is the more complete one (`READ_PARLIAMENT_COPY`). Neither moves
  while the licence question is open (`docs/decisions/legal.md`). The annex of
  a Vorlage or an Antrag is read from Parliament, as „freies Werk", never as
  CC BY (`parliament/vorlageTexts.ts`).
- **Only a firmly matched RIS record shows an annex.** The check against RIS
  cannot catch a wrong match: another draft's annex quotes the law in force
  just as faithfully.
- **The annex is held against the law as of the first day of the
  Begutachtung,** not today's. A law's previous version is never derived from
  the day of promulgation: amendments also apply retroactively.
- **Where a reading is in doubt, the safe direction is the smaller claim.** A
  wrong address is worse than none, half a name worse than no name, a false
  confirmation worse than a lost one. A dropped PDF page is a hole the reader
  is told about; a misread page nobody notices, so it is rejected.
- **No Textgegenüberstellung among a draft's documents is „Nicht lesbar"**,
  never „Nicht veröffentlicht": a list of documents proves no absence. Drafts
  without one are almost all new laws, which need none (circular of the
  Verfassungsdienst, 10.12.2015).
- **The drift baseline is compared for equality, moves in the commit that
  moves it, and is never rewritten by CI**
  (`tests/fixtures/annex-baseline.json`). A baseline that updates itself
  absorbs the drift it exists to catch.

## The gate

The rules stand at `annex/verdict.ts` and in the files it asks.

- **A § is withheld one by one, never a whole law.** Withholding a law where
  many §§ deviate was tried and discarded §§ that each passed; it became a
  note.
- **An omission without „…" is taken as one only where the standing § proves
  it** (`silentOmissions`). Anything else is held as text. A unit missing from
  RIS that the annex skips too cannot be told from one repealed long ago:
  fault class „Lücke-beide", an accepted blind spot, because no source could
  close it.
- **Words in front of an omission mark are law unless they can only be its
  label** (`withoutHead`). Cut more freely, a citation the draft changes was
  lost, and the oracle could not see it.
- **A § with no standing text is held against the whole draft, not against
  the Anweisungen for that §.** Per § it withheld 12, 5 of them sound. With
  too few new words to judge (`MIN_NEW_WORDS`) it stays „nicht geprüft".
- **A Bund PDF annex is cut at an unread page**, as a Land's is, and a cut §
  stays unchecked (`REASON_CUT`).
- **The left column is held by containment only, and this is known.** The gate
  and the oracle see a word the column misreads, not a sentence it lost: that
  is noticed only where the word diff then shows the standing text as new. A
  sentence both columns lack is invisible. Current rates: `/genauigkeit`.

## The PDF reader

Each rule of the geometry is documented at its function in
`annex/annexPdf.ts`, with the document that showed it, and held by
`tests/annexPdf.test.ts`. What binds a change there:

- **A § opens, and a page's cut moves, only on evidence the page prints.** An
  Absatz number alone opens no §: BAO § 86's „(1)" stands beside the other
  column's „§ 86a. (1)". A page keeps the document's cut unless a line on it
  shows otherwise. Tried and dropped: one cut in front of the leftmost column
  (cut words off pages set further right), and moving a page into the
  document's frame (its margins then decided what counts as a heading
  elsewhere).
- **A § printed twice in one column is never paired by length**
  (`unitsOfColumn`). Keeping the longest print dropped the rest without a
  word. Unless the second print is a contents entry, a repeat or a
  continuation, the § is withheld.
- **A difference before a law's first § is said, not shown as a row**
  (`frontMatterDiffers`). An annex that prints amending instructions in its
  right column would otherwise set an old § against an instruction.

## Known limits

- **Three §§ the PDF reader files differently from the HTML,** of 517
  compared: 625 d.B. XXVIII §§ 90b and 96a, 1493 d.B. XXVII § 27.
- **A heading between two §§ can be read at the foot of the § above it**
  (116/ME XXVIII, EO § 74a; 4/ME, UGB § 271c). Where the draft inserts a §
  there, the § above shows a change no Anweisung makes, and the page says
  „nicht gefunden".
- **An en dash is shown as a hyphen** (`normalizeText`), on every path.

## Tried and rejected

- **The Vorlage's Textgegenüberstellung to fill gaps in a draft's:** it does
  not exist yet during the Begutachtung.
- **OCR.** All 527 annexes RIS holds as images also have a PDF with a text
  layer (28.09.2026).
- **Opening a § at a quoted designation (`„„§ 1. …"`) in the right column.**
  Where the annex prints instructions, the next one was glued into the § as
  new text, and confirmed. Only `restatedParagraph` opens one, under an
  instruction naming the same §.
- **A rule for Roman division headings, and one for lines in Parliament's
  division class.** The first moves BWG's „XIII. …" from one wrong § to
  another and spoils six more; the second moves the error to the comparison
  with the Kundmachung (141/ME XXVII).

## Open question

- **Cutting a PDF annex's rows at the number of a Novellierungsanordnung**
  would mend the annexes that print instructions in the right column (1 of
  114 in GP XXVIII). It touches every annex, so it waits for a measurement
  over the corpus.
