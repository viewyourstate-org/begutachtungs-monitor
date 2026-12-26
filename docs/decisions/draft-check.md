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
it.

## The check

- **Every word the right column shows as new has to stand, in order, in what
  the draft's Anweisungen for that § quote or print; wording of the draft the
  column lacks is named too** (`annexStrictChecks` over `strictCheck`). The
  gate's word bags let a single wrong figure or a lost last sentence pass.
- **Only typography is normalised:** no letter, no digit, no order, and no
  threshold. A single word is a finding.
- **What cannot be held is said, never passed:** a § no Anweisung names, a law
  the draft does not name, a quotation without a readable role, a § too long
  to align.
- **A corpus that moves correctly says nothing about a rule that loosens the
  check.** Nine such rules cleared 17 real §§, all of them sound; two readers
  told to break them got false columns past eight. Every loosening rule goes
  through that attack first (skill `harness-round`).
- **Each instruction accounts only where and for what it strikes.** An address
  is a path, a line is read clause by clause, and a wording, a repeal or a
  position pays only inside the units its own line names (`struckAccount`,
  `unitsOf`, `quoteRoles`).
- **A § that gets a new number is held under each number only for what the
  draft says of it there** (`namedAsOf`): under the new one without the lines
  on the „bisherige", under the old one without those on the „nunmehrige".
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
  word,** by this check, or by the Lesefassung where this check could not run.
  The table never withholds: it adds marks to what the gate lets through, and
  a § the gate marks keeps that mark even where the Lesefassung confirms it.
- **A § the check objects to is shown all the same, with „nicht bestätigt".**
  The page never says whose error it is: two documents may differ, or our
  check may be wrong.
  That is the Bund's annex alone: a Land's § the check objects to is withheld
  (`laender/landTguGuard.ts`).
- **The oracle's confirmation lifts an objection only where it names no
  wording of the draft the column lacks**
  (`OBJECTION_OVER_CONFIRMATION = 'missing'`). The oracle holds the column by
  containment and cannot see what is missing from it.
- **An objection about struck text alone stands whatever the oracle says.** In
  every injected lost sentence read by hand the check was right and the
  oracle's confirmation wrong. The price is a mark too many on some sound §§.
- **A § that shows only deletions is unmarked where the draft names what it
  strikes;** where the draft only counts a position, the oracle has to confirm
  it (`MARK_DELETIONS`).
- **An unchanged row of the annex is held against RIS, and a hit costs a
  mark, never the §** (maintainer; `unchangedRowsNotStanding`): a false alarm
  then costs a pill, not a sound §. It covers only §§ that show a change. A
  foreign sentence inside a changed row can stay under the left check's 95 %;
  the page says so.
- **An oracle that contradicts (its check 2) does not mark a § the draft check
  holds:** of 60 such §§ read, most were limits of our engine or oracle.
- **If the Lesefassung cannot be read, the annex still appears, with marks
  built without it** (`readAndCheck`). That can only add marks. The page says
  „Gerade nicht abrufbar", and the answer is not stored.

## Known limits

Measured and left as they are: either no real case exists, or a rule would
mark sound §§ or risk clearing a wrong one. No rule is written for a single §.

- **Not checked: an old wording the draft replaces that still stands in the
  right column** (StVG § 182). A rule would mark well over ten sound §§.
- **The largest hole:** a payload whose address is not read, or whose unit the
  column prints elsewhere, accounts between its own words wherever they align
  (MVW § 4).
- **Passes wrongly:** an added „nicht" where a payload leaves one free (59 of
  1,755 on the PDF path, 28 of 968 on the table path, 23.11.2026); „1-5" for
  „15"; an invented group number at the foot of a § (41.7 % PDF, 9.6 %
  table), the first words of the next § there (3.8 % and 7.8 %).
  `/genauigkeit` says the last two in words, since no round records them.
- **Passes, with no real case found:** a sentence that ends on an article and
  a figure („… beginnt im 3.") and runs on; two units of one number below an
  unknown part (GebG § 14); a kept word that joins two struck stretches;
  „(entfällt)" over an elided row.
- **Marked although the annex is sound:** sentences moved to another § (GrEStG
  § 4), parts struck without a quotation („entfällt der Schlussteil"), rows
  the layout splits or joins.
- **An elision inside a joined PDF row hides the payload it stands for** (97
  d.B. XXVIII § 45): the table path marks the §, the PDF path holds it.
- **A renumbering in a phrasing the check does not read is compared by
  number.**

Current rates of the checks together: `shared/data/genauigkeit.json`.

## Tried and rejected

- **Marking a § whose deletions the Lesefassung does not confirm.** Up to 907
  more §§ would have carried a mark, 39 % of the shown ones instead of 23 %.
  Reading the struck text replaced it.
- **Counting a lifted § heading as shown:** it cleared KommAustria-G § 2
  wrongly.
- **Counting a quoted wording only once without „jeweils", holding a piece of
  a §'s own quote at its place, or reading the words ahead of the §
  designation as struck text:** each would mark sound §§.
- **A net on text likeness for renumberings:** it would cost two sound §§.
