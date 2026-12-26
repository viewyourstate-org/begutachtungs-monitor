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
  It is a procedural fact per law: no total beside the list's own count, no
  ranking, no filter by Ressort (over these rows it would be that ranking).
  A missing, late or failed read is silence, never „keine".
- **Every federal law gets one of four classes, in this order**
  (`server/utils/ris/skippedLaws.ts`):
  1. *consulted*: a draft's stage record links its Vorlage, a draft's chain
     reached the law, or the route match ties a draft to its motion;
  2. *exempt*: the budget procedure, by a hand-kept table and by titles that
     start with „Bundesfinanz(rahmen)gesetz" (`budgetExempt.ts`);
  3. *unknown*: a part of a consulted text in the motion, a plausible draft
     by title, a consulted „Bezug zu" parent, a mention of a Begutachtung in
     the law's own documents, no Gegenstand, or a check that did not run;
  4. *none*: only this says „ohne Begutachtung". Where the Nationalrat's
     committee itself invited written Stellungnahmen it says
     „Ausschussbegutachtung" instead, never both.
- **Only a doubt that holds is a row, „nicht feststellbar".** A law whose
  check did not run is no row under any option (`lawRowsOf`): shown, it would
  claim the sources cannot settle what only did not answer. A period whose
  drafts are not linked to Vorlagen has no such rows at all
  (`mayClaimOutcome`).
- **The budget exemption stays a table with a reason per entry, never a
  keyword or topic rule.** Parliament's topic „Budget und Finanzen" also
  covers ordinary laws, and an omnibus with „Budget" in its title could have
  been consulted.
- **A mention silences.** „Begutacht…" anywhere in the HTML documents of the
  carrying Gegenstand, except Gesetzestext and Textgegenüberstellung, makes
  the law „nicht feststellbar" (`mentionDocuments`). It errs towards silence:
  607/A mentions another law's Begutachtung.
- **For an Initiativantrag, a draft that went its own way is no plausible
  draft by title.** Three things together: the draft's record links a Vorlage
  of its own and its chain reached another Kundmachung (`wentElsewhere`); the
  wording check read and could judge both texts; and they share no passage of
  `SHARED_PASSAGE` words (`wordingClears`). A draft that exists only as a
  PDF, or whose Vorlage never became law, stays a candidate. Not for a
  Regierungsvorlage or a committee's motion: a closed period has no wording
  check for them, and the rule would clear 939 d.B. XXVII, which holds 30 % of
  a draft's text. What was read: `shared/data/antrag-wording.json`
  (`pnpm corpus:antrag-wording`); an Antrag newer than the last run keeps its
  doubt.
- **A law from an Ausschussantrag passes the same checks as an Antrag, and
  says nothing when its „Bezug zu" parent was consulted**
  (`related-consulted`). The page says that the motion refers to a Vorlage
  whose draft went through Begutachtung, never that its text is the consulted
  one.
- **The source's reach is said as structural, never as „gerade".** The
  Bundesgesetzblatt in RIS begins on 01.01.2004 (`BGBL_AUTH_FROM`), and an
  earlier year reads as empty, not as missing. A period that ended before it
  answers `beforeSource`; one that began before it keeps its rows and says
  that earlier laws are missing (`periodAgainstSource`).
- **The page says it once, as the first station of the card, without a warning
  colour.** Pale where none took place, pale and dashed where it cannot be
  told. The shape never says it alone: the words and a screen-reader word
  („nicht erreicht", „unbekannt") carry it (`SpineRail.vue`).

## Joins

- **A positive from a constructed join (title similarity) may be shown with a
  link to check it. A negative never goes into a headline, a list column or a
  filter.** At 85 to 92 % coverage one row in twelve would be wrong, in the
  direction that sounds like an accusation. This holds for BGBl II and for
  the Länder, whose § comparison needs a certain Kundmachung (`laender.md`).
- **Never link a chain by short title.** From a Vorlage or motion to its law
  the key is RIS's: period and item number on the Teil-I record
  (`bgblVorlage.ts`). The same short title can stand on another act (80 d.B.
  XXVIII and BGBl. I Nr. 65/2025). Laws in BGBl I are ordered by BGBl number,
  not by the day of the Beschluss.
- **The RIS↔ME join weighs the end of the Frist highest and never trusts its
  start alone** (`server/utils/ris/risJoin.ts`). The two sources share no
  identifier. The end is equal in 336 of 337 true pairs; the start lags by 1
  to 14 days in 28 %, because RIS publishes first; dates and ministry together
  are not unique. A change to a weight, a band or the title normalisation
  keeps `tests/risJoin.test.ts` green on both periods, or raises
  `RULE_VERSION` and regenerates `data/ris-me-map-gp27.json`, whose diff is
  read row by row: every changed RIS id is a claim.
- **Whether a RIS record has a Gegenstand is decided by that join; the title
  classifier only labels.** Errors must fall on the harmless side: call a
  Verordnung a law, never take a law's Parliament page away.
- **A draft without a RIS record is a state the page shows, not an error,**
  and so are two different deadlines. RIS lacks twelve drafts of GP XXVII.
  Where the sources disagree on the Frist (84/ME XXVII, one month apart), the
  draft stays matched and the difference is shown.
- **The RIS Begut list is read whole or the shortfall is said**
  (`begutCollector`, for server and scripts alike). Records that share a
  Frist end change places between two page requests, so one comes twice and
  another not at all. A repeat is the sign, and its day is asked for whole.
  Another sort column does not help: the others tie far more.
- **In the BGBl II join a shared name ranks before the title score**
  (`bgblJoin.ts`, `isNamed`). An amendment always names the Verordnung it
  amends and can outscore the Verordnung itself, so a Kundmachung with the
  draft's Kurztitel or Abkürzung and of the same kind (both amend, or neither)
  is preferred. The name only orders candidates above `BGBL_ACCEPT`; it admits
  none. „Änderung der …" and a running number are no names.

### A draft whose text came as a motion

- **A draft's text that came as a motion is found by wording**
  (`routePathsService.ts`, `routeMatch.ts`). No pointer in Parliament's data
  links an Initiativantrag or a committee's own motion (`BUA`, § 27 GOG-NR) to
  the draft it carries, and without the match the draft reads „Bisher keine
  Regierungsvorlage" while its text is law. The running period is matched as
  laws arrive, on top of the measured table (`antragPathTable.ts`, generated);
  closed periods read the table alone, which holds Initiativanträge only.
- **A route is „belegt" from a share of 0.55 of the shorter text and a passage
  of 50 words both share word for word** (`STRONG_SHARE`, `SHARED_PASSAGE` in
  `lawtext/textMatch.ts`). A law passed every year on one template, the
  IFI-Beitragsgesetz, reaches the share alone. From 0.25 to „belegt" it is a
  doubt: a part of the text may have been consulted. The frame every Novelle
  shares (title, „Der Nationalrat hat beschlossen", the law's name with its
  citation) is cut before comparing, or two Novellen to one law match on
  nothing else.
- **A draft took the motion's route only where half of its own text stands in
  the motion** (`carriesDraft`); otherwise the page names the motion and the
  draft's station stays. A committee's motion is called „Ausschussantrag"
  wherever a route is named, never an Initiativantrag.
- **One motion can carry several drafts** (`carriedDrafts`): each that is
  „belegt" on its own and stands apart from the others. Every draft is held
  against a motion, also one with a Vorlage: a motion whose best draft became
  a Vorlage is the route of none. What is carried whole and what in part are
  said in separate sentences.
- **An unfinished match says how far it reaches, never nothing**
  (`checkedThrough`, `motionCheckDe`). Until it has run, a law after the
  table's day, or one only a committee's motion carried, is no row of „ohne
  Begutachtung". A document that fails for good (4xx, too large) is named at
  its item instead of holding the period's match open for ever, and a report
  kind counts as „no motion" only once measured (`REPORT_KINDS_NO_MOTION`).
- **The calibration is re-measured every week**
  (`route-calibration.yml`, `scripts/lib/routeCalibration.ts`), because a
  broken measure reads exactly like a draft no motion carried. It judges with
  the server's own rules against every foreign pair: a threshold set from a
  sample of shifted pairs moved with the list's order. A foreign pair the
  alarm names is read by a person and entered in `JUDGED_PAIRS` with the
  reason.

### „In 298 d.B. genannt"

- **A draft Parliament links to no Vorlage may be „genannt" in another
  draft's** (`server/utils/parliament/namedInRv.ts`). A ministry can fold one
  draft into the Vorlage of another, and Parliament links that Vorlage to the
  other only (44/ME XXVIII, 93/ME XXVII). All six conditions in the module's
  header hold, or no state: among them that exactly one Vorlage within 180
  days of the Frist names the title, and that the sentence does not speak of a
  pending „Entwurf". The page quotes the sentence and links the document. No
  § comparison and no later station stands on the draft, the base rates count
  Parliament's links only, and a partly built index claims nothing.

## Parliament's items and how they are read

- **An item's state is read from its own record, never from the list's status
  alone.** After a period's end the status predicts whether an Antrag takes
  Stellungnahmen in only 560 of 895 cases, so „Stellungnahme möglich" stands
  only on the item's own flag. An item whose record did not answer is counted
  and said, never dropped (`DashboardSecondRound.unread`), and no zero is
  stated meanwhile. „Miterledigt mit Bericht 565 d.B." is an outcome of its
  own, never „ohne Beschluss" (`miterledigung.ts`).
- **An item's kind comes from its `DOKTYP`, and its address names the kind**
  (`pageKindOf`): Regierungsvorlage, Initiativantrag, Ausschussantrag,
  Gesetzesantrag of the Bundesrat or of its members, Staatsvertrag,
  Art.-15a-Vereinbarung. `/bund/vorlagen/<gp>/<n>` leads on with a 301 once
  the type is read. An item of another kind is „Kein Gegenstand, den der
  Monitor verfolgt" with its page at Parliament, never „nicht gefunden". The
  members who move a motion of the Bundesrat are not named: it is a group's
  act.
- **A citation carries a prefix only where it is true and established:** RV,
  IA, AB for a committee's motion (`shared/utils/citations.ts`). A Bundesrat
  motion is cited by its bare Beilage number („452 BlgNR 25. GP"): the BGBl
  and RIS file it under „RV", and copying that would name the government as its
  author. An Anliegen is cited by its kind's word and number, a Volksbegehren
  in the lawyers' form „Volksbegehren 98 BlgNR 28. GP" (maintainer).
- **§ 23b GOG-NR covers more than Vorlagen and less than everything.** It
  names Regierungsvorlagen, Anträge of members and of committees, the
  Bundesrat's Gesetzesanträge and Volksbegehren (Abs. 1), Petitionen and
  Bürgerinitiativen (Abs. 2). Parliament admits no Stellungnahme on a Vorlage
  on a Staatsvertrag; whether a motion of a third of the Bundesrat's members
  is covered is open. So no copy says „jede Gesetzesinitiative", and every
  route takes the window stated for a Vorlage (`SECOND_ROUND_WINDOW`).
- **Before 01.08.2021 no Stellungnahme was possible, and the page says so**
  in place of „Keine eingebracht" (`statementsPredateSecondRound`): on every
  item of a period that ended before that day, and in GP XXVII only where the
  item's flag says „9 Begutachtung erst ab 1.8.2021". For a Volksbegehren only
  a count of 0 reads so.
- **An Initiativantrag's row counts its Stellungnahmen from one read per
  period** (maintainer; `antragStatementCounts.ts`). Only the number is kept:
  the rows name private persons. A period above `ANTRAG_STATEMENTS_CAP` is not
  read (GP XXVII holds 180,709 rows, more than one answer delivers) and the
  list says so once; a failed read gives no number, never a 0. „Meiste
  Stellungnahmen" ranks two groups, never one order across both: the drafts by
  their Begutachtung, then Vorlagen and Anträge by their Stellungnahmen to the
  Nationalrat. The two numbers say different things,
  and the group's heading says which it is; the number itself reads
  „Stellungnahmen" only (`compareRowsByStatements`).
- **The Bundesrat's Einspruch is an event of the station Parlament**
  (`bundesratObjection.ts`). „Antrag, keinen Einspruch zu erheben, angenommen"
  stands on almost every law; a motion of members carries a GO number, not the
  Einspruch's; and a title is never read, since treaties are called „Einspruch
  der Republik Österreich gegen …". The Einspruch is no Beschluss of the
  Bundesrat: no „Nationalrat und Bundesrat haben beschlossen", and no „nicht
  kundgemacht" while it is undecided. What followed is read only in the
  measured wording; anything else is „unknown" and says so. The page says what
  happened and when, never why.
- **A treaty's Kundmachung: RIS's key first, Parliament's link as fallback**
  (maintainer; `resolveTreatyBgbl`). Parliament's link can be wrong: 1041 d.B.
  XXVII links an unrelated law. No title join. A treaty never gets the 120-day
  „nicht kundgemacht" claim: its Kundmachung follows the ratification, which
  no date of Parliament's bounds, and 42 of 87 of GP XXVII took longer. A
  missing one is „ausstehend" while the period runs, afterwards „im RIS bisher
  nicht verzeichnet", a statement about our search.
- **Debates and the Parlamentskorrespondenz's articles are read off the item's
  own record, and nothing is counted per person or per Klub** (`debates.ts`,
  `correspondence.ts`). A speaker is named only where the cell is exactly one
  link to `/person/<n>`. A sitting listed with its protocol pages but without
  a speakers' table is a debate without speeches, and an article no rule can
  place is listed apart, never dropped. The Mediathek's videos have no open
  licence and are linked only.
- **An article shows the heading of its section about the item** (maintainer;
  `articleSections.ts`). An article that covers several items is titled after
  the first, which reads like a wrong join. The heading stands under the
  title, never in its place, since it can be a sub-heading. Only the heading
  is kept of the article's page; one that comes late or not at all leaves the
  title alone.

### Committee and plenary

- **Whether the committee heard Auskunftspersonen is read from its report's
  prose, yes or no** (`committeeHearing.ts`); no field carries it. A failed
  motion for a hearing, § 40 GOG-NR alone, the written Ausschussbegutachtung,
  a law's own text and the Untersuchungsausschuss do not count. Where the
  report says nothing, the page says nothing, never „keine Anhörung". No name,
  guest list or organisation is read out or kept, since the lists name private
  persons as often as not: the report is fetched uncached and only the reading
  is stored. Only the Nationalrat's reports were measured, so only they are
  read.
- **How the committee voted is read from its report's record, and the report's
  text may veto it** (`committeeVote.ts`). Where the two state different votes
  neither is shown, and the third reading does not decide it: the Klubs vote
  anew there. The page never sets the two votes against each other in words:
  why a Klub voted otherwise in plenary is not in the data.
  - A closed grammar reads the whole vote or none: a remark beside the Klubs
    („nicht anwesend: N") leaves a gap.
  - A vote in parts shows each result once and says that Parliament does not
    say which part it belongs to; „teils ÖVP dafür" would read as a part of
    the ÖVP.
  - A refusing report turns the words round: its „Dafür" is for refusing. The
    page gives the vote on the motion and names it, „Für den Antrag: …";
    „Abgelehnt: SPÖ und FPÖ dafür" would read as for the refusal.
  - Only a report on this very item gives a vote (`voteOnItem`). A committee
    that passed the item on did not vote: no row and no gap.
- **A report's record is filled in over some days** (`committeeReportService.ts`).
  A reading that lacks its vote, its item or a readable text is asked again
  after a day; a record that lists no document yet is an answer and is kept
  for half an hour, not fetched on every view.
- **Where there is no third reading, the Nationalrat's vote is read from the
  Verlauf** (`plenaryDecision.ts`): a treaty's one vote, „Genehmigung", and the
  vote on taking note of a report that refuses a motion. The second is never
  turned round into a vote on the motion, since nothing in the record says so.
  A bill refused in the second reading is not read: its stage explains the
  vote in free words.

### Which law an item changes

- **„Neues Gesetz" needs positive evidence** (`createsNewLawFrom`): no law
  found, no Novellierungsanordnung, and no name saying that it amends, or that
  it repeals without also enacting. A law the reader could not name is „nicht
  lesbar", never „neues Recht". The sentence at a new law says nothing about
  law in force: at least 14 of the 53 new laws of GP XXVII and XXVIII repeal
  one.
- **A law is named from a title or a clause only by an exact match**
  (`titleLaws.ts`): every piece of „…, mit dem das X und das Y geändert wird"
  is the Kurztitel or Abkürzung of exactly one consolidated law in RIS, all
  pieces or none. An EU act is never a law of ours. Rows are merged only when
  they resolve to the same RIS law, never because they share a Stammnorm: FPG,
  NAG and AsylG 2005 are all BGBl. I Nr. 100/2005.
- **„idF" never names a Novelle published after the reference date**
  (`latestAmendmentOf`). RIS rewrites some § versions in place, so a version in
  force on the date can carry a later „zuletzt geändert durch". An unknown date
  gives no „idF": a citation without it is incomplete, one with the wrong
  Novelle is wrong.

## Measured figures

| What | Value | Sample, date |
|---|---|---|
| RIS↔ME join, GP XXVII | 337 of 350 matched, 1 weakly, 0 ambiguous, 12 without a RIS record; by hand 25 of 25 matches right, 12 of 12 absences confirmed | 06.09.2026 |
| RIS↔ME join, GP XXVIII | 161 of 163 matched, 1 weakly (11/ME), 1 without a RIS record (60/ME) | `pnpm corpus:tgu-deckung -- --gp XXVIII` · 18.11.2026 |
| Verordnungsentwürfe matched to a BGBl. II | 263 of 304 | 14.11.2026; 163 of 179 where the Frist was over a year old, 22.10.2026 (`pnpm corpus:bgbl2`) |
| Drafts that reach a Regierungsvorlage (`RV_BASE_RATES`) | XXVII 296 of 353 (84 %), XXVI 114 of 163 (70 %); within 180 days of the Frist 89.5 % and 91.2 % | `pnpm corpus:rv-latenz` · 08.09.2026 |
| Drafts open at a period's end that got a Vorlage in the next | XXVII 4 of 61, XXVI 14 of 63 | 08.09.2026 |
| Expired drafts without a Vorlage that became law as an Initiativantrag | 42 of 140 | GP XXVI to XXVIII, share of the text from 0.6 on, `pnpm corpus:me-antrag` · 30.09.2026 |
| Drafts „genannt" in another draft's Vorlage | XXVIII 1, XXVII 1, XXVI 0 | `pnpm corpus:rv-genannt` · 14.11.2026 |
| Reports that tell of an oral hearing | XXVII 160 of 2,096, XXVIII 33 of 459 | `pnpm corpus:anhoerungen` · 08.12.2026 |
| Committee's vote shown on a Regierungsvorlage | 470 of 477; stage and sentence disagree in 4; at least one Klub stood otherwise at the third reading in 69 of 444, so the row repeats nothing; the count is ours and stands on no page | `pnpm harness:committee-vote`, GP XXVII and XXVIII · 26.12.2026 |
| Bund laws „ohne Begutachtung" + „Ausschussbegutachtung" | XXVIII 62 + 8 of 205; XXVII 320 + 8 of 923 | XXVIII: 28.11.2026, `shared/data/bedingungen.json`, which `/zahlen` shows; XXVII: 12.11.2026, `pnpm corpus:ohne-begutachtung`, today's rules find more |

## Rejected alternatives

- **Building the station map from the Vorlage via `preconst`.** 32 of 117
  Vorlagen of GP XXVIII carry no such pointer, and each would become a false
  „keine Regierungsvorlage".
- **„Aufgegangen in" or „zusammengeführt mit" for a draft that is „genannt".**
  The Erläuterungen name the draft's title, not how much of it the Vorlage
  carries. Nor is „liegt keine Regierungsvorlage vor" weakened on every draft
  because of the few: for the others it is true of Parliament's record.
- **In the BGBl II join:** a lower threshold (the band from 0.45 to 0.72 is
  almost entirely non-pairs); one Kundmachung per draft and period (removes 8
  wrong matches and hides 20 defensible ones); a different name as a
  counter-witness (names differ on mostly right matches, „… 2025" and „…
  2026"); an identical title as a witness (descriptive titles recur with other
  content).
- **Letting the transmitting ministry lead a joint draft.** The lead stays the
  first ministry code in code-point order, so list and page name the same one
  (`foldJointDraft`); change it only where a page visibly names the wrong
  ministry.

## Open questions

- **Does list 81 update `Frist` when a Begutachtung is extended?** No
  extension has been observed yet (`deploy/bin/list81-snapshot.sh` watches).
- **One Ministerialentwurf, several Regierungsvorlagen.** The page uses the
  Vorlage whose text Parliament attaches; whether to show every strand is
  open.
- **Whether a Begutachtung is required at all,** federally or in any Land, and
  in what form. The wording „ohne Begutachtung", never „übersprungen", does
  not depend on it; any public claim beyond it does.
- **A consulted draft under another title** whose text took a path no record
  links still reads „ohne Begutachtung" (126 d.B. XXVIII, Tabakgesetz, after
  5/ME, 22 % of whose wording it shares). Neither the title nor the wording
  gives a safe join for a draft rewritten before its Vorlage: of the 64 laws
  through an unlinked Vorlage in GP XXVII and XXVIII none carries a draft,
  three hold a part of one (04.12.2026).
- **Announced Begutachtungen („Upcoming")** have no verified source:
  Parliament's interface knows a consultation only once it has started.
