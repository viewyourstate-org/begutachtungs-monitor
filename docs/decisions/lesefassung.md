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
Textgegenüberstellung (the annex). Each rule of the grammar, the applier and
the oracle stands at its function in `server/utils/kons/`, with its example and
its reason. The annex's readers: `docs/decisions/annex.md`; the draft check:
`docs/decisions/draft-check.md`.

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
- **Real states answer, outages throw.** A timeout is never cached as a fact
  about a draft („no annex", „law not found").
- **A § the annex contradicts is shown only where the draft's own
  Gesetzestext settles every place** (maintainer; `kons/draftWitness.ts`).
  The second reading is the PDF in the same RIS record, printed from the
  ministry's own document. RIS's HTML is made from the XML the engine reads
  and is no witness; Parliament's copy is not read. Both wordings stand at
  the § („wie wir sie lesen"), and it is never counted as confirmed.

## The standing text

- **A label under which RIS returns two documents names neither**
  (`KonsLawAtDate.shared`). RIS files the transitional Artikel of several
  Novellen all as „Art. 1" of the law, and two versions of a § can be in
  force on one day. Nothing in the label tells which one an Anweisung means,
  so the § is withheld as `nummer-zweifach` (wording by the maintainer) and
  the annex check leaves it unchecked.
- **A BGBl citation never loses its Teil:** 84/2001 is one law in Teil I and
  another in Teil III.
- **„(Anm. N)", „Beachte für folgende Bestimmung" and a dated version label
  are RIS's notes, no text of the law on either side.** Each reader drops what
  its source carries: `lawtext/konsTree.ts` the standing text's,
  `annex/annexText.ts`, `kons/tguOracle.ts` and `laender/landTguStrict.ts` the
  annex's. A note one of them learns is checked in the others; dropped on one
  side alone, it costs sound §§.

## Tried and rejected

- **More tolerance when matching against the annex** (ignoring commas and
  brackets, a counted check): it hides real contradictions.
- **The Erläuterungen as a second witness:** 71 % of their quotes stand in
  neither text.
