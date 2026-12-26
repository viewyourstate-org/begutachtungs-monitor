---
paths:
  - "server/utils/{parliament,ris}/**"
  - "server/api/{antraege.get.ts,bundesgesetze.get.ts,staatsvertraege.get.ts}"
  - "server/api/{genannt,ris-map,stations,drafts}/**"
  - "shared/utils/{motionPath,antragPathTable,budgetExempt,miterledigung,citations,secondRound,promulgation,rvLatency,draftStations,risConsultations}.ts"
  - "scripts/corpus/**"
  - "data/**"
  - "server/api/{ris-drafts,verfahren,bgbl,stellungnahmen}/**"
---

# Following a Bund law through Parliament and RIS

When „ohne Begutachtung" may be said, how the joins between Parliament and
RIS work, and how Parliament's items are read. The interfaces' fields and
traps: `docs/api-exploration.md`.

## Ohne Begutachtung

- **„Ohne Begutachtung" is said only on evidence, and never as a reproach.**
  Every page and list takes it from one classification
  (`server/utils/ris/skippedLaws.ts`), in which every doubt falls towards
  saying nothing; a missing, late or failed read is silence, never „keine". It
  is a procedural fact per law: never „übersprungen", no warning colour, no
  total beside the list's own count, no ranking, no filter by Ministerium
  (over these rows it would be that ranking). Where the Nationalrat's
  committee itself invited written Stellungnahmen it says
  „Ausschussbegutachtung" instead, never both.
- **The Bundesgesetzblatt in RIS begins on 01.01.2004, and an earlier year
  reads as empty, not as missing** (`BGBL_AUTH_FROM`, `periodAgainstSource`).
  So no year before it is asked, and what lies before it is said as
  structural, never as „gerade": a period that ended earlier answers
  `beforeSource`, one that began earlier keeps its rows and says that the
  earlier laws are missing.

## Joins

- **A positive from a constructed join (title similarity) may be shown with a
  link to check it. A negative never goes into a headline, a list column or a
  filter.** At 85 to 92 % coverage one row in twelve would be wrong, in the
  direction that sounds like an accusation. This holds for BGBl II and for
  the Länder, whose § comparison needs a certain Kundmachung (`laender.md`).
- **Never link a chain by short title.** The same short title can stand on
  another act (80 d.B. XXVIII and BGBl. I Nr. 65/2025). A Vorlage or motion
  reaches its law by RIS's own key, the period and the item number on the
  Teil-I record (`bgblVorlage.ts`), a Landtag's motion by a number too
  (`laender/antraege/join.ts`).

## Parliament's items and how they are read

- **An item's state is read from its own record, never from the list's status
  alone.** The status does not say whether an Antrag still takes
  Stellungnahmen (`docs/api-exploration.md`, „List 101"), so „Stellungnahme
  möglich" stands only on the item's own flag. An item whose record did not
  answer is counted and said, never dropped, and no zero is stated meanwhile.
- **§ 23b GOG-NR covers more than Vorlagen and less than everything.** It
  names Regierungsvorlagen, Anträge of members and of committees, the
  Bundesrat's Gesetzesanträge and Volksbegehren (Abs. 1), Petitionen and
  Bürgerinitiativen (Abs. 2). Parliament admits no Stellungnahme on a Vorlage
  on a Staatsvertrag; whether a motion of a third of the Bundesrat's members
  is covered is open. So no copy says „jede Gesetzesinitiative", and every
  route takes the window stated for a Vorlage (`SECOND_ROUND_WINDOW`).
- **Before 01.08.2021 no Stellungnahme was possible, and the page says so** in
  place of „Keine eingebracht" (maintainer; `statementsPredateSecondRound`):
  on every item of a period that ended before that day, and in GP XXVII only
  where the item's flag says „9 Begutachtung erst ab 1.8.2021". For a
  Volksbegehren only a count of 0 reads so.
- **A speaker in a debate is named only where Parliament's cell is exactly one
  link to a member's page** (`/person/<n>`; `debates.ts`). Any other cell
  gives the Klub and no name.

## Open questions

- **Does list 81 update `Frist` when a Begutachtung is extended?** Not known.
  In 93 daily copies (25.09. to 26.12.2026) no Frist moved, with 51 drafts
  open at some point. Whether any of them was extended the copies do not
  show, so that is no No. None are made any more.
