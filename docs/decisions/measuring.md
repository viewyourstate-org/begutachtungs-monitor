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
- **Print the corpus asked for beside the corpus reached, and draw it by the
  filters of the path measured,** not by those of a module beside it. A shrunk
  corpus looks like a full one: a count that borrowed the law list's filter,
  which knows „Bundesgesetz" only, missed 676 d.B. XXVI, a
  Bundesverfassungsgesetz.
- **A pooled percentage is read beside the figure per draft** (median, share
  of drafts): a few large laws dominate it.
- **Figures about windows, claims and joins come from a production build with
  cold caches.** The dev server's derived cache keeps entries from before a
  code change, and the stock in RIS grows between two runs.

## What each instrument proves

- **Only the BGBl bench (`kons.ts`) has ground truth: RIS's text after entry
  into force.** The oracle and fault injection do not prove that the output is
  free of error. The bench scores the engine and the gate; the path a reader
  meets, `consolidate()`, only its run over the drafts does (`--entwurf`,
  `scripts/lib/konsDraftPath.ts`). Labels of Artikel, chains and doubled laws
  are held by the oracle and by `tests/konsGolden.test.ts`. Its input and its
  truth go through one reader (`konsTree`), so a block that reader drops is
  missing on both sides and scores „identisch".
- **A new gate rule is trusted only after fault injection**
  (`faultInjection.ts`; its header has the classes and which are held to
  95 %). A corpus shows what a rule fires on, never what it lets through: the
  left check alone passed 93 % of lost sentences. A fault is judged through
  the whole chain the page runs, and one that is not held to the floor says
  why.

## From a round to `/genauigkeit`

- **The figures come out of a round, never out of a hand, and a round that
  misses a gate is not published** (`scripts/harness/genauigkeit.ts` writes
  `shared/data/genauigkeit.json`). A figure typed into copy goes stale without
  anyone noticing. The two gates that can be opened are opened by name and
  written into the record.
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
- **A figure measured where the rules were tuned says what that means for a
  reader:** on future laws the share can be lower. The cause stands under „Was
  die Zahlen nicht sagen", not at the figure (maintainer): there no reader
  could decode it.
