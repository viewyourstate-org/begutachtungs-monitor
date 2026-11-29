---
paths:
  - "app/pages/**"
  - "app/components/{draft,entry,statements}/**"
  - "app/utils/{outcomes,deadlines,doors,entryView,statementRows}.ts"
  - "shared/utils/{promulgation,draftStations,clubs,changeShare,rvLatency}.ts"
---

# Framing and what the page may claim

What the page may claim, and in which tone: the Nachverfolgung frame binds UI
and copy everywhere. What an entry holds, and the other areas:
`docs/decisions.md`.

## Framing and what the page may claim

- **Nachverfolgung, not pillory.** Amendments after the Begutachtung are wins
  and are shown as prominently as standstill. No blame counters, no „ignored"
  rhetoric, no accusation badges.
- **Lists sort by participation, never by outcome.** Success and shelving get
  one colour; colour marks deadline urgency only. No computed „X Monate ohne
  Vorlage" column, no section that opens with failures only (§12.21, §12.28).
- **Rankings stay within one legislative period.** Across periods the list is
  a COVID monument that never changes (§12.21). At a period change the
  accountability sections fall back to the previous period as a whole and
  name it; open deadlines of the previous period are always carried over
  (§12.35, §12.36).
- **Rankings order objects, never actors.** The framing rule binds tone,
  completeness and conclusion; it does not forbid saying who issued a draft.
  Ruled out are a figure that counts only failures, a ranking that invites
  „the worst", and a conclusion the data does not carry. A table may group
  counts by the body responsible (27.11.2026, „The monitor shows where
  responsibility lies", below): it is ordered by name and is no ranking.
- **No change figure is read as the effect of a Stellungnahme.** The ME→RV
  change rate (~98 %) separates nothing. Where the Regierungsvorlage was
  tabled on or before the Frist, the page says so under „Eingebracht":
  temporal, not causal (§12.38; `tabledBeforeFristEnd` in
  `app/utils/outcomes.ts`).
- **The monitor shows where responsibility lies, for what is done well as
  for what is not, as far as the data carries it** (27.11.2026, maintainer's
  decision). It does so by its own counting and in the words of official
  bodies, never by a demand or a verdict of its own: a figure or a mark set
  against an official yardstick (next rule), and the position of an official
  body that asked for a better rule, quoted with its source (the Nationalrat,
  the Rechnungshof, GRECO). „Müsste" is theirs to say; the conclusion stays
  with the reader. Three things bound it. A fact is attributed to the body
  the source names as responsible for that step, the ministry that sent a
  draft for its Frist and its Erläuterungen, and to nobody by guess. The
  side that was kept stands as plainly as the side that was not. Why
  something happened is not in the data and is not said. Ministries first:
  the party axis stays rejected („Rejected alternatives") until the
  maintainer decides otherwise.
- **A figure or a mark may be set against a yardstick only if an official
  body set it** (27.11.2026, maintainer's decision): a law or an ordinance
  (the six-week Frist of § 9 Abs. 3 WFA-Grundsatz-Verordnung), a resolution
  of a parliament (the Nationalrat's Entschließung of 2017 on what a
  Regierungsvorlage says about the Begutachtung), a circular of the
  administration, a minimum Frist in a Land's constitution, or a
  recommendation addressed to Austria by a body it belongs to. Counting Soll
  and Ist is Nachverfolgung; a yardstick of our own would be a verdict. The
  yardstick stands at the figure with its source, read at the source and not
  taken from a memo; both sides are counted, kept and not kept, with the
  denominator and the named remainder; the wording states the fact in the
  yardstick's own terms („unter dem Regelfall von sechs Wochen"), never a
  verdict („zu kurz", „ignoriert"), and takes no colour or symbol of alarm.
  Three places, each with its own limit:
  **at a draft**, a mark may stand on every draft it is true of: that it
  would stand on most is the finding, not a reason for silence. A mark that
  claims an absence („the Vorlage does not say what it took up") names what
  was searched and that nothing was found, unless the document was read by
  hand. **For a Gesetzgebungsperiode**, one figure with both sides on a page
  of figures, never a headline or a homepage tile („Rejected alternatives").
  **By the body responsible**, a table with one row per ministry, ordered by
  name, each cell a count „n von N" with N in the row, each row leading to
  that ministry's drafts. No total across the columns, no points and no order
  by outcome: thresholds and weights would be a yardstick of our own, and an
  order would claim more than a handful of drafts per ministry carries.
- **The conditions for taking part may be shown; what taking part achieved
  may not** (27.11.2026, maintainer's decision). A condition is a fact of
  the procedure: whether there was a Begutachtung („ohne Begutachtung",
  never „umgangen": there is no duty), how long the Frist was, whether the
  Vorlage was tabled before the Frist ended, whether the Vorlage says what
  it took up. Each stands as a plain fact or against its official yardstick.
  What a Stellungnahme achieved is not in the data: statements may have
  agreed with the draft, a change may have come later in Parliament, and
  nearly every draft changes with or without them. A draft that went on
  unchanged is an outcome, shown in its comparison like a changed one, and
  is not counted among the conditions: beside a count of statements it
  would read as „nothing achieved". Copy says „Bedingungen". „The
  conditions fell short" asks for better rules; „taking part achieves
  nothing" tells people to stay away.
- **How much a station changed is counted once, in its comparison.** The
  legend counts the units per kind, at every station alike. No share of the
  draft in the station frame and no bar against the period's range: the
  row would repeat the legend, and the range is too wide to place a single
  draft. The measure stays in the corpus script (details: `ownChangeShare`
  in `shared/utils/changeShare.ts`).
- **A station frame holds what only it can say:** that the station was
  reached, when, and its documents. What the comparison under it shows is
  not repeated above it (17.11.2026): a count of changed Begründungen
  answers no reader's question, which is asked at one Paragraph and
  answered there, where a changed Begründung opens. The credit line under
  the comparison links the Erläuterungen. Before a row is added to a frame,
  ask whether the comparison could show it instead.
- **Copy about statements on a Regierungsvorlage says where they go** (the
  Klubs) and never what they achieve (§12.14). The ministry is not named
  (15.11.2026; why: „Open questions" below). How long the window lasts:
  `SECOND_ROUND_WINDOW` in `app/utils/spine.ts`.
- **What a reader can expect from a Stellungnahme** stands on the door card,
  closed under Parliament's quote (23.11.2026, `StatementExpectation`): it
  is no vote, who decides what is taken up, no answer is due, and a change
  can rarely be traced to one Stellungnahme. Procedure only, from
  Parliament's Fachinfo: no promise of an effect and no denial of one.
  Closed on purpose (why: in the component). On every Austrian door whose
  procedure was read, the nine Länder included (none requires an answer
  to a submitter). Not on the EU's doors: the Commission's own quote says
  what follows, and on a consultation promises a report, so „keine
  Antwort" beside it would read as a contradiction. Not on a Petition an
  den Bundesrat or a Gesetzesantrag des Bundesrates: the forms differ on
  who receives a Stellungnahme, and none was open to read, so the wording
  is not inferred. Read it when one opens. A Staatsvertrag has no form. Why:
  `docs/research/nebenwirkungen.md`.
- **Statements open newest first** (23.11.2026, maintainer's decision). A
  first row ranked by Zustimmungen puts the best-mobilised on top and reads
  as a vote. „Meiste Zustimmungen" stays one click away.
- **„Bisher keine Regierungsvorlage" only when proven.** An unread chain, a
  missing `preconst` pointer or an exhausted fetch budget shows the weakest
  state the evidence supports. Silence can be repaired, a false accusation
  cannot (§12.21, §12.26, §12.28).
- **In a closed period where no draft links beyond the Begutachtung, absence
  is an archive gap, not a finding** (§12.27).
- **„Text unverändert beschlossen" needs a text list that says so**
  (14.11.2026). No list is unknown, never „unverändert": the page then says
  „beschlossen" and nothing about the text. An Abänderungsantrag adopted in
  plenary still says „im Plenum geändert". Details: `amendedStations` in
  `app/utils/spine.ts`.
- **„Noch nicht kundgemacht" needs one of two signals:** Parliament's own
  „Keine Kundmachung" stage, or no promulgation within the window after the
  final decision (`PROMULGATION_WINDOW_DAYS`); no count at all while an
  Einspruch is undecided (14.11.2026; details: `promulgationState`,
  `finalDecisionOf` in `shared/utils/promulgation.ts`).
  A successor is named only through Parliament's own link, never by title:
  every similarity threshold added pairs from different laws (§12.10,
  §12.21, §12.33).
- **Not „not promulgated" while time can still explain it.** For ordinances
  „pending" covers the first 180 days (§12.32).
- **Club votes:** „alle Klubs dafür", never „einstimmig"; no counts derived
  from seats, no per-party scorecard. The vote covers the whole law and never
  stands as a verdict on a § or a Stellungnahme (§12.34).
- **A failed source says so; it never renders as an empty result.** An empty
  answer names what was searched. „Nothing found" for something unchecked is
  the most expensive lie the product can tell. A failed fetch never counts
  as empty and refutes nothing (§12.13, §12.31, §12.58).
- **Pages without a parliamentary Gegenstand show no statement sections,**
  and the count cell says „nicht gezählt", never 0: nobody publishes who
  filed (§12.16, §12.28).
- **The Gegenstand half and the RIS half of the corpus are never pooled into
  one total** and never share a schema with invented empty fields (§12.19,
  §12.28).
- **The length of a Frist is flagged only at both edges** („Kurze Frist",
  „Volle Frist"). Never a flag against the six-week norm alone: it would
  stand on most pages and work as a blame counter (`fristClassOf` in
  `app/utils/deadlines.ts`). **Under review since 27.11.2026:** the rule on
  yardsticks above allows a mark against the Regelfall on every draft and
  no longer takes „it would stand on most pages" as a reason. Until the
  maintainer has decided the mark's levels and wording, the two edges stand
  as built.
- **A number on the homepage and the same number on the page it links to
  agree.** Every change to a filter is checked against it.

## Measured figures

### The procedure

| What | Value | Sample, date |
|---|---|---|
| ME→RV text changed | XXVII 98.9 %, XXVI 97.0 % | 274/277, 98/101 · 27.09.2026 (§12.38) |
| Change share of a draft's own provisions, p25 / median / p75 | XXVII 46 / 63 / 77 %, XXVI 35 / 50 / 73 % | 03.10.2026 (§12.38, §12.40) |
| Fristende → first RV | median 40 days, p90 189 | GP XXVII (§12.23) |
| Nationalrat decision → promulgation | median 20 days, p90 29, max 82 | 84 laws, GP XXVIII · 03.10.2026 (§12.21) |
| Drafts changed again in Parliament after the RV | 52 of 91 | GP XXVIII (§12.18) |
| Largest Begutachtung | XXVII 106,184 statements, XXVIII 846 | (§12.21) |
| Ordinance, Frist → BGBl II | median 57 days, p90 179, max 538 | 22.10.2026 (§12.32) |

### The conditions for taking part, GP XXVIII

Counted on 28.11.2026 for the running period, from sources read that day:
`pnpm corpus:bedingungen -- --gp XXVIII` (165 Ministerialentwürfe of list
81, 155 Regierungsvorlagen of list 101) and `pnpm corpus:ohne-begutachtung
-- XXVIII` (Parliament's lists and RIS). Every row counts both sides and
names its remainder; each yardstick was read at its source that day.

| Condition | Yardstick, or plain fact | Value | Of what, and what is left out |
|---|---|---|---|
| The Vorlage says what it took up from the Begutachtung | Entschließung 200/E XXV. GP, 16.05.2017, Punkt 2e: „in der Regierungsvorlage kurz begründet darzustellen, welchen Anregungen, die im Begutachtungsverfahren ergingen, bei der Formulierung der Regierungsvorlage gefolgt wurde". The Verfassungsdienst's circular of 06.11.2017 (BKA-600.614/0005-V/2/2017) recommends the Allgemeiner Teil, or a pointer there to the Besonderer Teil | as a whole 0 · at single provisions 12 · mentions the Begutachtung without saying what was taken up 2 · nothing 105 · not readable 0 | 119 Vorlagen with a linked Ministerialentwurf, 4 of them from drafts of GP XXVII. The 36 Vorlagen without a linked draft are outside the request |
| The length of the Frist | § 9 Abs. 3 WFA-Grundsatz-Verordnung: „Im Regelfall soll den zur Begutachtung eingeladenen Stellen eine Begutachtungsfrist von mindestens sechs Wochen zur Verfügung stehen" | six weeks or more 36 · less 129 · median 28 days, from 3 to 62 | 165 drafts, none without a start or an end (`fristClassOf`, Einlangen to Fristende) |
| The Vorlage was tabled on or before the end of the Frist | plain fact, temporal | on or before 9 · after 118 | 127 drafts with a Vorlage; 38 have none so far (`tabledBeforeFristEnd`) |
| Begutachtung or none | plain fact, there is no duty | with a Begutachtung 96 · ohne Begutachtung 60 · Ausschussbegutachtung only 8 · budget procedure 7 · nicht feststellbar 34 | 205 Bundesgesetze of the period in BGBl. I; the production classification (`server/utils/ris/skippedLaws.ts`), equal to the site's list that day |

- **Condition 1 is read, not matched.** The finder (`NOUN` in
  `scripts/corpus/bedingungen.ts`) only lists candidates: 165 passages in 45
  of the 119 Vorlagen. Each was read, and a passage counts only where it
  does not already stand in the Erläuterungen of the draft (read for every
  linked draft): a draft's own text cannot report on its Begutachtung. All
  12 accounts stand in the Besonderer Teil. No Allgemeiner Teil says which
  suggestions were followed, and none points to where the Besonderer Teil
  does. Ten of the 12 name the Begutachtung (80, 129, 135, 136, 403, 410,
  624, 625, 715, 731 d.B.); two name a suggestion and who made it, in a
  passage new against the draft, without naming the Begutachtung (294,
  621 d.B.). The two mentions are 732 d.B. („unter Berücksichtigung der
  Ergebnisse des Begutachtungsverfahrens überarbeitete Entwurf") and 448
  d.B., the borderline towards „as a whole": its Allgemeiner Teil says the
  Datenschutzbehörde's recommendations „wurden berücksichtigt und der
  Gesetzentwurf entsprechend angepasst", not what they were.
- **The 105 that say nothing were checked against the draft, not against
  the finder.** Of eleven Vorlagen drawn by rule (every tenth in order of
  number) every sentence new against the draft was read, twice (934
  sentences); across all of them, every new sentence with a word of
  taking-up or the name of a body that files statements (297). That moved
  one Vorlage to „at single provisions" (621 d.B.) and left 105; nothing
  else was found. Passages that
  read like an account and are none because the draft already had them:
  527 d.B. („Über Vorschlag des Österreichischen Rechtsanwaltskammertags",
  seven times), 726 d.B., 737 d.B., and in 625 d.B. four references to the
  Begutachtung of an earlier draft (166/ME XXVI).
- **The pilot of 08.09.2026 (0 of 17) is replaced by this count.** How its
  17 were chosen was not recorded.
- **Condition 2 agrees with an outside count.** APA (ORF.at, 27.11.2026)
  counted the 158 drafts of the government in office since 03.03.2025: 21 %
  at six weeks, 22 % under two weeks, 28 % at two weeks or less, 46 % under
  four weeks. The same 158 rows here: 33 (20.9 %), 34 (21.5 %), 44 (27.8 %),
  73 (46.2 %).
- **Condition 3, the nine:** 33, 45, 46, 92, 115, 116, 117, 162 and
  164/ME. The date of each agrees between the draft's record, list 101 and
  the Vorlage's own record.
- **Condition 4 against the older figures.** 57 + 8 of 205 on 12.11.2026:
  since 14.11.2026 laws carried by an Ausschussantrag are classified too,
| Frist of a Ministerialentwurf from the ministry's start: median · six weeks or more · under three weeks | XXV 28 days · 18.2 % · 24.1 %, XXVI 28 · 21.5 % · 24.5 %, XXVII 28 · 27.1 % · 23.4 %, XXVIII 28 · 26.1 % · 37.0 % | 324, 163, 350, 165 drafts (XXVIII running); paired with a RIS record 81.8 / 92.6 / 96.6 / 99.4 %, the rest from Einlangen · `pnpm corpus:frist-praxis` · 28.11.2026 |
  three of them without (BGBl. I Nr. 156/2024, 40/2025, 70/2026). The memo's
  87 of 166 (16.09.2026; 80 after its text comparison) counted the 173 laws
  reachable from Parliament's items and knew no „nicht feststellbar": of its
  87, 25 are with a Begutachtung or nicht feststellbar here, and 6 of the 32
  laws only RIS lists are without, 87 − 25 + 6 = 68 = 60 + 8. The script
  prints every deviation.
- **By ministry, nothing is recorded here.** `pnpm
  corpus:bedingungen-ministerium -- --gp XXVIII --since 2025-03-03` prints
  the counts „n von N", ordered by name, for a cut the caller names.

## Rejected alternatives

- **KPI tiles or a summary sentence on the homepage.** No user question asks
  for those numbers; a number stands at what it counts (§12.20).
- **„X % ohne Begutachtung" or „X drafts changed" as a headline.** A
  scoreboard without a win side (§12.20).
- **Measuring a weight or effect of statements on a Vorlage.** Committee
  changes are common with or without statements (§12.14).
- **A sum of points per ministry over several criteria** (27.11.2026). The
  thresholds that turn a share into points and the equal weight of the
  criteria are choices of the one who counts, and the sum is a ranking in
  all but its order. The table per ministry shows the counts and stops
  there.
- **A party axis.** The sources carry no party; „blocking" is not observable
  (a Begutachtung without a Vorlage covers coalition disputes, elections,
  changed EU law, merged drafts and rightly withdrawn ones); and before
  Parliament only governing parties appear.
- **A threshold on the new period's age for carrying over open deadlines.**
  Every threshold would have been wrong at one of the last two changes
  (§12.36).

## Open questions

- **Does a Stellungnahme on a Regierungsvorlage reach the ministry?**
  (15.11.2026, `docs/research/stellungnahmen-empfaenger.md`) Parliament's
  general pages say released Stellungnahmen go to the Klubs and the
  responsible ministry, for every kind of item; its form on a
  Regierungsvorlage, an Ausschussantrag, a Petition and a Bürgerinitiative
  names the Klubs only. Until the Parlamentsdirektion answers, the site names
  the Klubs alone after the Begutachtung.
- **Outcome claims in periods with partial linkage.** `chainCoverageOf`
  silences outcome claims only where no draft of a closed period links
  beyond the Begutachtung. Where only some do, a missing link cannot be told
  from a draft that stalled: sampled at eight drafts per period, links first
  appear in GP XVIII (3 of 8) and are reliable from GP XX (7 of 8;
  `docs/api-exploration.md`, „Both corpora are well populated from GP XVI
  on"). In between, „keine Regierungsvorlage" may be an archive gap. The
  code has no period floor for it.
