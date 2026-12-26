---
paths:
  - "server/utils/annex/{annexStrict,annexMark,verdict,coverage}.ts"
  - "server/utils/laender/landTguStrict.ts"
  - "shared/utils/draftCheckReasons.ts"
  - "scripts/harness/faultInjection.ts"
  - "scripts/lib/{rightColumnFaults,faultSites}.ts"
---

# The draft check: the annex held against the draft

The Textgegenüberstellung's columns held word for word against the draft's
own law text, for the Bund and the Länder, and the Vermerk the page sets from
it. What the check cannot see, and what was tried and rejected, stands in the
header of `laender/landTguStrict.ts`.

## The check

- **Every word the right column shows as new has to stand, in order, in what
  the draft's Anweisungen for that § quote or print; wording of the draft the
  column lacks is named too** (`annexStrictChecks` over `strictCheck`). The
  gate's word bags let a single wrong figure or a lost last sentence pass. So
  only typography is normalised, and there is no threshold: a single word is a
  finding. What cannot be held is said, never passed.
- **A corpus that moves correctly says nothing about a rule that loosens the
  check.** Nine such rules cleared 17 real §§, all of them sound; two readers
  told to break them got false columns past eight. Every loosening rule goes
  through that attack first (skill `harness-round`).
- **On the Bund the check also reads what the column strikes**
  (`struckAccount`). A sentence the draft keeps and the column loses would
  show as a deletion nobody ordered. For a Land it never withholds a §, it
  only sets the mark (maintainer; `struckNotHeld`): „Nicht geprüft" where no
  instruction covers struck words, or where a § without a new word strikes
  what the draft does not name.

## The Vermerk

The whole table stands in the header of `annex/annexMark.ts`. The maintainer
decided it; a session does not move a line of it without asking.

- **A § stands without a mark only where its new text is confirmed word for
  word** (maintainer): by this check, or by the Lesefassung where this check
  could not run. The table never withholds: it adds marks to what the gate lets
  through, and a § the gate marks keeps that mark even where the Lesefassung
  confirms it.
- **A § the check objects to is shown all the same, with „nicht bestätigt"**
  (maintainer). The page never says whose error it is: two documents may
  differ, or our check may be wrong. That is the Bund's annex alone: a Land's §
  the check objects to is withheld (`laender/landTguGuard.ts`).
- **The oracle's confirmation lifts an objection only where it names no
  wording of the draft the column lacks** (maintainer;
  `OBJECTION_OVER_CONFIRMATION = 'missing'`). The oracle holds the column by
  containment and cannot see what is missing from it.
- **An objection about struck text alone stands whatever the oracle says**
  (maintainer). In every injected lost sentence read by hand the check was
  right and the oracle's confirmation wrong. The price is a mark too many on
  some sound §§.
- **An unchanged row of the annex is held against RIS, and a hit costs a
  mark, never the §** (maintainer; `unchangedRowsNotStanding`): a false alarm
  then costs a pill, not a sound §. It covers only §§ that show a change. A
  foreign sentence inside a changed row can stay under the left check's 95 %;
  the page says so.
