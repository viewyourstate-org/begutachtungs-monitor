---
paths:
  - "server/utils/annex/**"
  - "app/components/compare/TextComparisonSection.vue"
  - "app/utils/annexNotes.ts"
  - "scripts/harness/annexPdf.ts"
  - ".github/workflows/annex-drift.yml"
---

# The ministry's annex (Textgegenüberstellung)

The ministry's Textgegenüberstellung: what it may be used for, and what its
check does not see. The gate's rules stand at `annex/verdict.ts` and in the
files it asks; each rule of the PDF reader at its function in
`annex/annexPdf.ts`, with the document that showed it. The engine and the
oracle: `docs/decisions/lesefassung.md`; the check of its columns against the
draft: `docs/decisions/draft-check.md`.

## Principles

- **The annex confirms text, it never supplies it.** It is the ministry's
  reading aid: its proposed versions differ from the draft, and its column of
  the law in force from RIS, too often to print either as the law (figures:
  `scripts/harness/me.ts`).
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

## Known limit

- **The left column is held by containment only, and this is known.** The gate
  and the oracle see a word the column misreads, not a sentence it lost: that
  is noticed only where the word diff then shows the standing text as new. A
  sentence both columns lack is invisible.

## Tried and rejected

- **The Vorlage's Textgegenüberstellung to fill gaps in a draft's:** it does
  not exist yet during the Begutachtung.
