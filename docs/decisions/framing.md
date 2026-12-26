---
paths:
  - "app/pages/**"
  - "app/components/{draft,entry,statements}/**"
  - "app/utils/{outcomes,deadlines,doors,entryView,statementRows,vorblattView}.ts"
  - "server/utils/wfa/**"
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
- **How often a way is taken is counted across periods, as use, never as
  success** (07.12.2026, maintainer: a section of `/zahlen`, by period;
  `shared/utils/wegeNutzung.ts`, record `shared/data/wege-nutzung.json`,
  `pnpm corpus:wege-nutzung`). What was brought in, per kind and period
  since XXII; never which way it then took, how it ended, or a share of
  Anliegen „that led to a law". A Bürgerinitiative or Volksbegehren carried
  into the next period (§ 21 Abs. 1a GOG-NR) counts only where it was
  brought in: Parliament files it there again as a new item, and the list
  counts alone held 33 of XXV's 121 Bürgerinitiativen, 37 of XXVI's 67, 17
  of XXVII's 74 and 18 of XXVIII's 36 twice (07.12.2026, maintainer; read
  off each record's „Neuverteilung", `carriedFromOf`). It is no ranking, so it may span periods,
  and it guards against reading as one: a column's height is the count per
  year (the periods ran two to five years), the figure under it the period's
  count, and each row has its own scale, so no row is compared with another
  by height. A period a source covers only in part is drawn dashed, and its
  key stands in that row under the name, swatch and „gezählt ab …" (the column beside it names the period)
  (maintainer, same day: a gap sentence in the row overexplained, a legend
  in the head did not read as the row's); a source starts with its earliest
  record of any kind; a 0 stands alone, the count of a list read whole, no
  gap („bisher keine" beside it was overexplaining, maintainer, same day).
  What the section leaves out by design (the Länder, whose Landtag periods
  do not match the Nationalrat's; the drafts only RIS holds; the ways not
  followed) stands in its Methode (`MethodZahlenWege`, 07.12.2026,
  maintainer: four lead lines under the chart read as warnings); the one
  gap sentence under the chart is „Nicht lesbar" for the RIS records whose
  title names neither Gesetz nor Verordnung.
- **Rankings order objects, never actors.** The framing rule binds tone,
  completeness and conclusion; it does not forbid saying who issued a draft.
  Ruled out are a figure that counts only failures, a ranking that invites
  „the worst", and a conclusion the data does not carry. A table may group
  counts by the body responsible (27.11.2026, „The monitor shows where
  responsibility lies", below): it is ordered by name and is no ranking.
  Visits to the monitor are no conduct of a body: on `/zugriffe` the views
  of the Länder's draft pages stand per Land, most first, as the page
  classes above them do (18.12.2026, maintainer).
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
  something happened is not in the data and is not said. The Klubs are the
  second axis, under the next rule.
- **A Klub is named where the source names it, for the act the source
  records it doing** (05.12.2026, maintainer's decision; the party axis
  stood under „Rejected alternatives" until then). Parliament's records name
  the Klub at each act of its own: the vote in the third reading and in
  the committee (26.12.2026), the Bundesrat's decision, the movers of an
  Antrag and of an Abänderungsantrag
  (`frak_code` in `names[]`), the members who hand in a Petition. A Landtag's
  record names them where it does: Salzburg's report gives the vote and the
  party of a motion, Oberösterreich's record the vote in its own words.
  Three things stay as they were. A Klub is never derived from a minister,
  a ministry or a coalition: a ministry is no party, the Begutachtung's
  sources name none, and in Oberösterreich and Niederösterreich every larger
  party sits in the Landesregierung (Proporz). No exception: from 17. to
  18.12.2026 `/bund`'s block of open motions collected the governing
  Klubs' Anträge from a hand-kept table of governments; the maintainer
  removed it on 18.12.2026, and the block „Offene Anträge" holds every open
  Antrag (`lists.md`, „Rejected alternatives"). Nothing on the site names
  or derives from the government. The Bund's list asks „Eingebracht von" with three kinds of who brought a text in, Ministerien, Klubs and Ausschüsse (maintainer, 18.12.2026: one control for one question, the kind filtering by itself; `lists.md`), each an act the source records, never a ranking. The list's Klub select knows no government:
  it offers every recorded set by name, none first (18.12.2026, maintainer's
  decision). Every row still names the Klubs Parliament records for its
  movers, so nothing is attributed by the coalition (`lists.md`,
  „Eingebracht von"). „Blocking" is still not
  observable, so nothing about a draft without a Vorlage is booked to a
  Klub. An act the source records as a group's stands by the Klub: the
  movers of a motion are „ÖVP, SPÖ und NEOS", not three people. An act it
  records as a member's own (a speech, a report, a Petition handed in)
  names the member, with the Klub, and nothing is counted per person
  (`legal.md`, „A holder of public office is named …", 08.12.2026; until
  then „never a deputy by theirs"). Per law, the facts
  stand wherever the source has them; a Land whose record shows the
  decision without the vote says so (`GapNote`). Across a period, a figure
  per Klub only against an official yardstick, as for the ministries
  (the laws on Antrag with and without a Begutachtung, by the movers' group,
  against GRECO's recommendation i, which names drafts „emanating … from
  parliament": „The Anträge in the Nationalrat by the Klubs that moved
  them", below); a tally of how often each Klub voted for or against has
  none and stays out. A list's own count line under one set of movers
  („12 Initiativanträge", „Eingebracht von") is no such figure and stays
  (18.12.2026, maintainer's decision): it counts the rows the reader
  chose, one set at a time, and no page sets one set's count beside
  another's or ranks them.
- **One place states a goal, and it is the vision** (maintainer, 23.12.2026;
  `/vision` and, since 24.12.2026, its parts `/luecken` and `/aenderungen`).
  Everywhere else the rules here hold unchanged: no demand of our own, no
  yardstick we made. The vision is a yardstick we made: seven questions
  every station of a law should answer, and who could change what. It may
  stand because a tool that has read all ten publishers knows what is
  missing, and saying so once and openly is more honest than letting it
  show through in gap sentences. Its edge:
  **it reads as a goal, not as a plan someone agreed on**: every part is
  headed „Vision für die österreichische Gesetzgebung", its lead says „sollte",
  and „Der Weg dorthin hat schon begonnen" says that nobody has agreed to
  it yet, with no date and no steps. The checklist of the third part says
  what is there and what is missing, never who must. Two sentences under the title that said
  whose vision it is and that it is no agreed plan went the same day
  (maintainer): the name says the one, that section the other. **It asks the
  Bund as it asks the Länder**, with who decides and who already does it, so
  every open box names who has done it. **It orders nothing by a figure**
  (maintainer, 24.12.2026): one list per publisher, always in the order of
  the Länder. How many boxes are ticked stands at each line and is summed up
  for nobody; for some hours of that day it stood at each name in the choice
  too. What brings the most is ordered by how many boxes it would fill
  (`vision.md`, „What brings the most"): that orders work and names no
  publisher's share. A reader may compare, and that is wanted: it shows an
  institution what others have done already. Until that day even the
  comparison was avoided („per gap how many of the ten,
  never per Land how many gaps"). No Land is the bad example.
  **It stays on its pages**: no draft, no list and no figure of `/zahlen` is
  held against it, and no mark on a draft names it. Until then the rule was
  „never in a goal for the Länder" (04.12.2026), written for a table that
  put a demand under every column without saying whose it was, or who could
  meet it. The page's own rules: `vision.md`.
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
  hand. **For a Gesetzgebungsperiode**, a figure with both sides and its
  yardstick, on the page of figures or anywhere else on the site, the
  homepage included (29.11.2026, maintainer's decision). The limit that
  stood here until then, „never a headline or a homepage tile", is removed.
  It came from the four counter tiles of the first release (17.09.2026),
  which repeated what stood right below them and answered no question a
  reader had asked; these figures are asked for, and they carry both sides.
  **By the body responsible**, one row per ministry in two table boxes,
  ordered by name, each row leading to that ministry's drafts. Under
  „Frist" a row holds the seven week classes and the median of its Fristen;
  under „Regierungsvorlage" the Vorlagen tabled after the Frist had ended
  and the Vorlagen that say what they took up. Each share stands in per
  cent with the count it is taken from in sight (29.11.2026, maintainer's
  decision; counts alone until then). Two boxes, each with a head of one
  tier, since 29.11.2026 (maintainer's decision on a mock): one box of five
  columns under a two-tier head was too dense to read and repeated every
  label in every row on a phone. The share at six weeks or more went the
  same day: it repeated the last of the seven week classes. It is a full count, so a share is exact; the count stays in
  sight because a share alone hides how few drafts a row may hold. No total
  across the columns, no points and no order by outcome: thresholds and
  weights would be a yardstick of our own, and an order would claim more
  than a handful of drafts per ministry carries.
  Every figure has a bar, and every bar grows towards the same side
  (29.11.2026, maintainer's decision): a full bar is every Vorlage after the
  end of the Frist, every Vorlage saying what it took up, and for the
  median the Regelfall. So the row counts „nach Fristende im Parlament", the other side of the
  nine the section above lists; with „vor Fristende" a longer bar meant the
  opposite of the bar beside it. The label stays a statement of time: no
  official body set a yardstick for it, and no word judges.
  The length of the Frist stands in whole weeks, every week a class and the
  Regelfall the last one (28.11.2026): a class „under three weeks" would be
  a threshold of our own. In a row the seven classes are small upright bars
  with their counts, always in sight, because the row is one link and can
  hold nothing to open; the head names each class once by the whole
  weeks reached („1", „6+"; 30.11.2026, maintainer's decision; the upper
  bound „<2" until then read as a running total), in figures because seven
  words do not fit, with the class in words („1 bis unter 2 Wochen") as its spoken
  text. One measure stands beside the shares (28.11.2026, maintainer's
  decision): the median of the ministry's Fristen, next to the number of
  drafts it is the median of, in weeks with one decimal, the unit of the
  yardstick (5,9 is 41 days, 6,0 the Regelfall's 42). Its bar is full at the
  Regelfall's six weeks, the one fixed length an official body set. It is a
  length, not a share and not a threshold, and the rows are never ordered
  by it.
  **A Vorlage whose drafts come from several ministries counts to none**
  (29.11.2026, checked at the source on the maintainer's question). Its
  drafts count to their own ministries; the Vorlage itself, and with it
  whether it says what it took up, stands in no row but in the list „Von
  mehreren Ministerien" under the boxes, with the reason in one sentence
  under that head. Parliament's detail record of a
  Vorlage names one „Mitglied der Bundesregierung" (`content.names[]`), but
  that is who submitted it, not who wrote its Erläuterungen. Measured on
  the 119 Vorlagen of GP XXVIII with a linked draft: for the 114 of one
  ministry the named member's ministry is the drafts' wherever both are
  known, apart from a renamed ministry and the Büro der Bundesministerin,
  which Parliament names as the Bundeskanzleramt it sits in. For the four
  of several ministries it names the Bundeskanzleramt for the
  Budgetbegleitgesetz 2025 (69 d.B.) and the
  Informationsfreiheits-Anpassungsgesetz (129 d.B.), whose WFA list the
  „Einbringende Stelle" of their parts as nine and eleven ministries
  (Finanzen ten parts of 69 d.B., the Bundeskanzleramt nine). Booking such a
  Vorlage to the named member would hold one ministry responsible for text
  several wrote; splitting it would need to know who wrote which sentence.
  Only 473 d.B. has one Einbringende Stelle (Justiz, the named member too);
  an exception for one Vorlage, read from WFA PDFs, was not worth a second
  rule. Nor does the named member replace the drafts' ministry for the
  rest: it would move the Büro's Vorlagen to the Bundeskanzleramt.
- **The conditions for taking part may be shown; what taking part achieved
  may not** (27.11.2026, maintainer's decision). A condition is a fact of
  the procedure: whether there was a Begutachtung („ohne Begutachtung",
  never „umgangen": there is no general duty), how long the Frist was, whether the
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
  **One exception, an Initiativantrag's row in the list** (maintainer,
  18.12.2026; `lists.md`, „Gesetzestext seit der Einbringung"): the counts of the
  whole way from the Antrag as moved to its latest text, in the legend's
  own words („neu", „geändert", „redaktionell", „entfallen"), because a
  list is where an Antrag filled after it was moved can be found at all.
  Counts, never a share, a bar, a colour or a mark, and no order by them
  („Lists sort by participation, never by outcome"). Every other row and
  frame keeps the rule.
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
  plenary still says „im Nationalrat geändert" („im Plenum geändert" until
  08.12.2026, `docs/decisions/ui.md`). Details: `amendedStations` in
  `app/utils/spine.ts`.
  Where an Antrag's or a Vorlage's own record lists no versions of its
  text at all (`textVersionsListed`; 408 of 903 GP-XXVII Anträge, every
  one up to 1614/A), „Im Parlament" says so once the Nationalrat decided,
  and the comparison answers the same for the committee's and the
  plenary's station, instead of „keine geänderte Fassung veröffentlicht":
  „Nicht veröffentlicht: Die Fassungen des Gesetzestexts nach Ausschuss
  und Nationalrat führt das Parlament zu diesem Antrag nicht. Ob der
  Ausschuss den Text geändert hat, steht in seinem Bericht."
  (`unlistedVersionsDe`, maintainer, 19.12.2026).
  A Ministerialentwurf's page says it „zur Regierungsvorlage" where its
  Vorlage's record lists none and the draft's own list names no
  committee or plenary text either (20.12.2026). The draft's record
  carries a list wherever its Vorlage's lacks one (111 of 111, GP XXVI
  and XXVII); in 41 that list names a later text, and the page shows it
  instead. Of the other 70 the sentence leaves out 21/ME XXVII, whose two
  Vorlagen the draft's one list cannot speak for, and 79 and 97/ME XXVI,
  Art.-15a-Vereinbarungen, whose text is not changed
  (`draftVersionsUnlisted`); 67 say it. The comparison of a draft keeps the plain
  sentence: it is offered only for the stations the draft's list names.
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
- **Club votes:** „alle Klubs dafür" where a per-Klub list has nobody
  against, never „einstimmig" read from such a list; no counts derived
  from seats, no per-party scorecard. The vote covers the whole law and never
  stands as a verdict on a § or a Stellungnahme (§12.34). The same phrase
  for every vote a record keeps by Klub: the third reading, the
  Bundesrat's decision (`voteLineDe`, 05.12.2026), the committee's vote and
  a treaty's Genehmigung (both 26.12.2026). Each stands at its own step,
  never one as the other, and no text says that a Klub changed its mind
  between two of them. Beside a refusal „dafür" names what it is for („Für
  den Antrag: …"): standing alone it turns a Klub's vote into its opposite.
  An adopted
  Abänderungsantrag names its movers' Klubs, not its vote: the third
  reading's row stands beside it. Where the record keeps no Klub list but
  its own word „Einstimmig", the row says „einstimmig": the record's word,
  not our reading of a per-Klub list. The Bundesrat wrote „Einhellig" in
  every sitting up to its 944th and „Einstimmig" from its 946th, never both
  in one: one word renamed, so „Einhellig" is rendered as „einstimmig" too
  (measured 05.12.2026). „mehrstimmig" and namentliche Abstimmungen
  stay without a phrase. The Bundesrat's „OF" is written „Mitglieder ohne
  Klub" on its side of the vote, never as a Klub (05.12.2026, maintainer's
  decision; „Bundesräte ohne Klub" for some hours that day, a masculine
  plural for a group that may hold women, and the row stands under „Im
  Bundesrat" already).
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
  One exception (18.12.2026, maintainer's decision): a list's count line says the rows it holds as one number, with the breakdown per kind one press away (`countLineSummary`); a count of rows in a list is no figure about the corpus.
- **The length of a federal draft's Frist is marked against the Regelfall
  in three levels** (29.11.2026, maintainer's decisions; `fristClassOf` in
  `app/utils/deadlines.ts`), counted from the Frist's start as the site
  counts it (`fristStartOf`). The fact comes first and the middle level
  carries no word of judgement: six weeks or more „Volle Frist: 6 Wochen",
  the Frist reaches the Regelfall; three weeks up to six „Frist 38 Tage";
  under three weeks „Kurze Frist: 19 Tage". The wording stands once, in
  `FRIST_CLASS_DE`. „· Regelfall 6 Wochen" stood beside every Frist below it
  in rail and list for an afternoon and went the same day: the draft's page
  sets the Frist against the Regelfall, and the list does not need to say
  it on every row. The short level is under the Regelfall too; its three
  weeks are a line of our own, kept because ten days and five weeks are
  different things for someone who wants to file, and the „Methode" says
  so. `/zahlen` keeps its whole weeks and draws no line at three (above).
  Where it stands: the rail's Begutachtung row on the draft's page and on a
  RIS record's page (Gesetz or Verordnung of the Bund, which § 9 Abs. 3
  covers as well), and the identity line of an open row in every list, as
  plain text; no pill, no colour and no symbol, which stay with the urgency
  of a running Frist. A closed row carries none; its page says it.
  **On the draft's page** the Frist is a check `/zahlen` counts
  (`DraftFristChart` in `CountedCheck`, 29.11.2026): `/zahlen`'s question
  „Wie lang war die Begutachtungsfrist?" as the name of a row in the grey
  frame of „Die Begutachtung" (04.12.2026, maintainer, `fristCheckFact`; a subsection's
  heading under the frame until then, the one check outside its frame),
  which takes the place of the row „Begutachtungsfrist" and carries the
  range beside the length („3 Wochen · 19.11.–10.12.2026"; the same day:
  as two rows the frame said one fact twice; the range's row stays where
  no bar can be drawn), „Wie lang ist die Begutachtungsfrist?" while
  it runs (01.12.2026, maintainer; „war" in both states until then, which
  said of an open Frist that it was over); the length; one bar, the same for every draft of every period — a track of
  seven weeks with the week numbers under it, the draft's Frist in
  `/zahlen`'s Frist tones (light grey under six weeks, ink from six weeks
  on; not the highlighter, which marks what is current or stands out among
  many), the Regelfall the ink tick at
  six weeks, the median of the period the Frist began in (`FRIST_PRACTICE`)
  the dashed rule; then the closed „Maßstab" fold with § 9 Abs. 3 in its
  own words (`BEDINGUNGEN_MASSSTAB.frist`, `shared/utils/massstab.ts`) and
  the link to `/zahlen#frist`. Rejected the same day: `/zahlen`'s column
  chart of the counted period with the draft's column marked (it explained
  more than the page asks, and existed for one period only), and the
  yardstick in an open frame. Never „zu kurz": the Verordnung allows less
  where a matter is urgent, so one short Frist is no breach. **A Land's
  Frist carries no level** (`landStations`, `viewOfLand`): it reads „Frist
  6 Wochen", whatever its length. The Verordnung binds „die Organe des
  Bundes", and a Land gets a mark only against a yardstick of its own, read
  at its source. The Land's page says nothing about it: it shows no bar and
  no Regelfall a reader could miss. Until 29.11.2026 only the two edges
  were marked, on the reasoning that a mark against six weeks alone would
  stand on three quarters of all pages and work as a blame counter; the
  rule on yardsticks above (27.11.2026) took that back. The Land rail
  printed „Volle Frist" until the same day, against the list, which never
  marked a Land's row.
- **A number on the homepage and the same number on the page it links to
  agree.** Every change to a filter is checked against it.
- **The row „Wesentliche Auswirkungen" says what the ministry's Vorblatt
  says, in its words and as its statement** (03.12.2026, maintainer's
  decisions; `app/utils/vorblattView.ts`, the reader
  `server/utils/wfa/wirkungsdimensionen.ts`). On a federal draft's page,
  before the EU row, titled with the Vorblatt's own heading. Where the
  ministry names Wirkungsdimensionen: „Das Ministerium nennt im Vorblatt:"
  and the names as the WFA tool prints them. Where it says none: „Das
  Ministerium schreibt im Vorblatt:" and its sentence whole, in quotation
  marks. The page says nothing about a draft's effects in its own voice, no
  sentence reads as „betrifft niemanden", and „wesentlich" is never
  dropped: „keine wesentlichen Auswirkungen" is the ministry's finding under
  the thresholds of Anlage 1 of the WFA-Grundsatz-Verordnung, and an effect
  below them is no effect the Vorblatt has to name. No colour, no icon, no
  badge. The negative sentence is shown, not only the names: without it a
  reader cannot tell „the ministry says none" from „not read".
  **The statement is the section, and only its fixed sentence decides**:
  a part is a line „Wesentliche Auswirkungen" directly followed by one of
  the two sentences. A sentence elsewhere is body text and is not read (two
  in one WFA's prose, one under „Sonstige wesentliche Auswirkungen"), and
  no heading is read: a Vorblatt that says none can carry a later section
  „Unternehmen" (113/ME XXVIII), and the line after a list of names is a
  body heading that may look like one („Finanzielle Auswirkungen pro
  Maßnahme"). A form the reader does not know (a heading followed by free
  text or „In den weiteren Wirkungsdimensionen …", the simplified WFA
  without the section) is said as such, „Nicht lesbar: Im Vorblatt dieses
  Entwurfs findet der Monitor keine Angabe zu wesentlichen Auswirkungen in
  der Form, die er liest.", and never guessed: the words „in der Form, die
  er liest" keep the sentence true of a Vorblatt that states something in
  free text. So is a missing Vorblatt, a scan without text, and a second
  Vorblatt or a second part beside the one read. The parts of a
  Sammelgesetz's WFA (the Budgetbegleitgesetz 2027-2028 has 33) and the
  Vorblätter of one draft are combined alike: the union of their names,
  and „none" only where all say none. **No list ranks, sorts or filters by cost or by the
  number of people affected**: the thresholds decide whether a ministry
  must assess an effect in depth (§ 5 Abs. 7 WFA-Grundsatz-Verordnung), not
  how much a draft matters, and an order by them would be a ranking of our
  own. Measured: `docs/api-exploration.md` §2d.

## Measured figures

### The procedure

| What | Value | Sample, date |
|---|---|---|
| ME→RV text changed | XXVII 98.9 %, XXVI 97.0 % | 274/277, 98/101 · 27.09.2026 (§12.38) |
| Change share of a draft's own provisions, p25 / median / p75 | XXVII 46 / 63 / 77 %, XXVI 35 / 50 / 73 % | 03.10.2026 (§12.38, §12.40) |
| Frist of a Ministerialentwurf from the ministry's start: median · six weeks or more · under three weeks | XXV 28 days · 18.2 % · 24.1 %, XXVI 28 · 21.5 % · 24.5 %, XXVII 28 · 27.1 % · 23.4 %, XXVIII 28 · 26.1 % · 37.0 % | 324, 163, 350, 165 drafts (XXVIII running); paired with a RIS record 81.8 / 92.6 / 96.6 / 99.4 %, the rest from Einlangen · `pnpm corpus:frist-praxis` · 28.11.2026 |
| Fristende → first RV | median 40 days, p90 189 | GP XXVII (§12.23) |
| Nationalrat decision → promulgation | median 20 days, p90 29, max 82 | 84 laws, GP XXVIII · 03.10.2026 (§12.21) |
| Drafts changed again in Parliament after the RV | 52 of 91 | GP XXVIII (§12.18) |
| Largest Begutachtung | XXVII 106,184 statements, XXVIII 846 | (§12.21) |
| Ordinance, Frist → BGBl II | median 57 days, p90 179, max 538 | 22.10.2026 (§12.32) |

### The conditions for taking part, GP XXVIII

Counted on 28.11.2026 for the running period, from sources read that day:
`pnpm corpus:bedingungen -- --gp XXVIII` (165 Ministerialentwürfe of list
81, 155 Regierungsvorlagen of list 101, the 4,627 records of RIS's
Begutachtungen) and `pnpm corpus:ohne-begutachtung -- XXVIII` (Parliament's
lists and RIS). Every row counts both sides and
names its remainder; each yardstick was read at its source that day.

| Condition | Yardstick, or plain fact | Value | Of what, and what is left out |
|---|---|---|---|
| The Vorlage says what it took up from the Begutachtung | Entschließung 200/E XXV. GP, 16.05.2017, Punkt 2e: „in der Regierungsvorlage kurz begründet darzustellen, welchen Anregungen, die im Begutachtungsverfahren ergingen, bei der Formulierung der Regierungsvorlage gefolgt wurde". The Verfassungsdienst's circular of 06.11.2017 (BKA-600.614/0005-V/2/2017) recommends the Allgemeiner Teil, or a pointer there to the Besonderer Teil | as a whole 0 · at single provisions 12 · mentions the Begutachtung without saying what was taken up 2 · nothing 105 · not readable 0 | 119 Vorlagen with a linked Ministerialentwurf, 4 of them from drafts of GP XXVII. The 36 Vorlagen without a linked draft are outside the request |
| The length of the Frist | § 9 Abs. 3 WFA-Grundsatz-Verordnung: „Im Regelfall soll den zur Begutachtung eingeladenen Stellen eine Begutachtungsfrist von mindestens sechs Wochen zur Verfügung stehen" | six weeks or more 43 · less 122 · median 28 days, from 3 to 62 | 165 drafts, none without a start or an end (`fristClassOf`). From the start the ministry recorded in RIS (164 drafts) or, where RIS has no record, from Parliament's Einlangen (1), to Parliament's Fristende |
| The Vorlage was tabled on or before the end of the Frist | plain fact, temporal | on or before 9 · after 118 | 127 drafts with a Vorlage; 38 have none so far (`tabledBeforeFristEnd`) |
| Begutachtung or none | plain fact, there is no general duty (`BUND_DUTY_DE`) | with a Begutachtung 96 · ohne Begutachtung 62 · Ausschussbegutachtung only 8 · budget procedure 7 · nicht feststellbar 32 | 205 Bundesgesetze of the period in BGBl. I; the production classification (`server/utils/ris/skippedLaws.ts`). 60 and 34 on 28.11.2026; 62 and 32 since 05.12.2026 on the same lists (below, „Condition 4 against the older figures") |
| Time in Parliament of the laws ohne Begutachtung | GRECO, Empfehlung i (2016): „angemessene Fristen", no length named, so no week is marked | median 23 days, from 2 to 127; in whole weeks 0: 4 · 1: 7 · 2: 4 · 3: 30 · 4: 3 · 5: 1 · 6: 3 · 7: 0 · 8: 2 · 9: 1 · 10: 3 · 11: 1 · 12: 0 · 13: 2 · 14–17: 0 · 18: 1 | the 62 laws ohne Begutachtung, all with both days; from the carrying item's Einlangen (list 101) to the Nationalrat's Beschluss (RIS `DatumNationalrat`; Parliament's record agrees on all 203 laws where both name one) |
| Anträge by the Klubs that moved them | GRECO, Empfehlung i (2016): drafts „emanating … from parliament" | NEOS, ÖVP und SPÖ 51 (with a Begutachtung 9: consulted 6, Ausschussbegutachtung 3 · ohne 31 · nicht feststellbar 11) · FPÖ, GRÜNE, NEOS, ÖVP und SPÖ 6 · GRÜNE und ÖVP 5 · GRÜNE, NEOS, ÖVP und SPÖ 2 · FPÖ, NEOS, ÖVP und SPÖ 1 · GRÜNE, ÖVP und SPÖ 1 · GRÜNE 1 | the 67 laws from an Initiativantrag; every movers' Klub nameable, 66 moved jointly. Besides them 15 laws from a committee's motion (no Klubs recorded) and none from a motion of the Bundesrat |
| What became of the drafts (counted 17.12.2026) | plain fact, no yardstick | Begutachtung läuft 9 · bisher keine Regierungsvorlage 20 (of them 12 with the Fristende in the last 180 days, the window of `RV_LATENCY_CONTEXT_DAYS`: 119, 120, 124, 128, 131, 132, 134, 140, 145, 149, 165, 166/ME) · in another draft's Regierungsvorlage genannt 1 (44/ME → 298 d.B.) · Regierungsvorlage 10 · im Nationalrat beschlossen 27 · Gesetz geworden 105 (of them 8 through an Antrag: 6 Initiativanträge, 1 committee's motion, and 2/ME, whose Vorlage 80 d.B. was decided and whose text an Antrag, 416/A, brought to the Bundesgesetzblatt) | 172 Ministerialentwürfe of the site's list (`/api/drafts`), each once at the furthest station; `pnpm corpus:bedingungen-stationen`, record `shared/data/bedingungen-stationen.json`, from the list's answer of the same day (saved before the answer said `namedInRvAvailable`, so with `--named-index-checked`: 44/ME carries its citation) |

- **Condition 1 is read, not matched.** The finder (`TAKEN_UP_NOUN` in
  `server/utils/parliament/takenUpFinder.ts`, run by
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
- **The Frist runs from the ministry's own start** (28.11.2026, maintainer's
  decision): `BeginnBegutachtungsfrist` of the RIS record the shipped join
  pairs with the draft, and Parliament's Einlangen only where RIS has no
  record (60/ME). The Verordnung speaks of the Frist the ministry sets and
  the invited bodies have at their disposal; they are invited when the
  ministry sends the draft out, and Parliament logs it when it arrives
  there. Of the 164 paired drafts
  141 start the same day in both sources, 21 earlier in RIS (15 by one day,
  the others by 2, 3, 3, 4, 13 and 18) and 2 one day later. The two largest
  were read in the ministries' cover letters: 12/ME is dated 11.04.2025, as
  in RIS, and reached Parliament on 29.04. (31 days, not 13); 98/ME is dated
  16.04.2026 and reached Parliament on 29.04. (36 days, not 23). Counted
  from Einlangen, 36 of the 165 reach six weeks; from the ministry's start,
  43: 30, 36, 37, 83, 86 and 138/ME ran exactly 42 days by it and 40 or 41
  by Parliament's date, 3/ME 42 and 38. None moves the other way.
- **The site's own Frist labels count the same way** (28.11.2026,
  maintainer's decision): the rail, the bar, the date range, the note on an
  open row of a list, the EU views. One rule in one function (`fristStartOf`,
  `shared/utils/fristStart.ts`); the server attaches RIS's start to a row as
  `fristStart`, an enrichment under a two-second budget like the station
  map, and the app counts from it where it is there (`draftFristStart`). A
  list never waits for RIS beyond the budget and never fails on it: where
  the RIS map is not at hand, in the first minute after a restart or while
  RIS is down past the cache's limits, that answer counts from Einlangen,
  and the bar's „Methode" says which start the page shows. `arrivedAt`
  keeps its meaning, the day Parliament logged the draft: the „Neu" mark,
  every order, the feeds and the joins stay on it. In GP XXVIII nine drafts
  read differently: 3, 30, 36, 37, 83, 86 and 138/ME gain „Volle Frist",
  12/ME (13 → 31 days) and 84/ME (20 → 21) lose „Kurze Frist". Rejected:
  RIS's start on the draft page only, which would let a list and the page
  it leads to disagree.
- **The end of the Frist stays Parliament's.** RIS names the same end for
  163 of the 164; for 56/ME it says 10.11.2025 where Parliament says
  10.10.2025, and the cover letter says „bis längstens 10. Oktober 2025".
- **Counted from Einlangen, condition 2 agrees with an outside count.** APA
  (ORF.at, 27.11.2026) counted the 158 drafts of the government in office
  since 03.03.2025: 21 % at six weeks, 22 % under two weeks, 28 % at two
  weeks or less, 46 % under four weeks. The same 158 rows here, from
  Einlangen: 33 (20.9 %), 34 (21.5 %), 44 (27.8 %), 73 (46.2 %). From the
  ministry's start: 39 (24.7 %), 33 (20.9 %), 43 (27.2 %), 68 (43.0 %).
- **Condition 3, the nine:** 33, 45, 46, 92, 115, 116, 117, 162 and
  164/ME. The date of each agrees between the draft's record, list 101 and
  the Vorlage's own record. Three of the Vorlagen were tabled before the
  Frist began (33, 92 and 116/ME, one or two days before, by Parliament's
  Einlangen and by RIS's start alike), three on its first day (115, 162 and
  164/ME) and three while it ran (45, 46 and 117/ME; 5, 5 and 16 days before
  its end). From 29.11. to 01.12.2026 the page's table showed each Frist as a
  span, so that a row did not read as a Begutachtung cut short where it ran
  in parallel; since then a row holds the two dates that prove it (tabled,
  „Frist bis") and the Stellungnahmen after it, without the Vorlage's number
  and the total, drawn as a row of the drafts list (`EntryList`; maintainer). The draft's page says it: „vor Beginn der
  Begutachtung" only before the Frist's start, „am Tag des Fristbeginns"
  and „am ersten Tag der Begutachtungsfrist" on it (29.11.2026; until then
  the first day read „vor Beginn", on the pages of 115, 162 and 164/ME).
- **The Stellungnahmen dated after an early Vorlage** (01.12.2026,
  maintainer's decision; `pnpm corpus:bedingungen-statements`, counts per day
  from list 142, each draft equal to list 81's counter, no name kept). To the
  nine drafts Parliament lists 202 Stellungnahmen up to `countedOn`: 177 dated
  after the Vorlage, 5 on its day, 20 before. The 177 is a tile under the bar
  (`StatTiles`): how many came after is the message, not their share. Its
  note names the nine drafts, or it would read as a figure about all 127; the
  fold's column gives it per draft and adds up to the 177; each draft's
  total stands on its page. Rejected: a quiet line
  under the early row (read as a footnote), a second stacked bar of the 202
  (its subject is the total, and „88 %“ under „93 %“ reads as a share of all
  Stellungnahmen) and the highlighter (an accusation). The 118 get none: 15 of their
  5,113 are dated after the Vorlage, all after the Frist. The wording is „mit
  einem Datum nach", since the list's date may lie after the day one was
  sent and a ministry may have received it directly. Rejected for the same
  reason: 164, those within the Frist. It is cut at `countedOn`, so the page
  has one Stand (maintainer). What that leaves out: the Frist of 162/ME ran to
  30.11.2026, two days longer, and 12 more are dated that last day (189 on
  01.12.2026). Rejected: a Stand of its own in the tile, and two dates in the
  credit line.
- **Five of the 105 that say nothing were tabled before Parliament listed a
  Stellungnahme** to any of their drafts (187, 446, 523, 525, 711 d.B.; none
  of the 119 has no Stellungnahme at all). Said as a note under the row; the
  classes and the 119 stay. The five stand in the record, not on the page
  (maintainer): a line naming their drafts under the bar was louder than the
  note it explained. Rejected: leaving them out, which would make
  the share depend on a reading of the cause and reward tabling early.
- **Condition 4 against the older figures.** 57 + 8 of 205 on 12.11.2026:
  since 14.11.2026 laws carried by an Ausschussantrag are classified too,
  three of them without (BGBl. I Nr. 156/2024, 40/2025, 70/2026). The memo's
  87 of 166 (16.09.2026; 80 after its text comparison) counted the 173 laws
  reachable from Parliament's items and knew no „nicht feststellbar": of its
  87, 25 are with a Begutachtung or nicht feststellbar here, and 6 of the 32
  laws only RIS lists are without, 87 − 25 + 6 = 68 = 60 + 8. The script
  prints every deviation. **62 since 05.12.2026, on the same lists of
  28.11.2026.** The motion match stopped counting the frame every Novelle
  shares (the title, „Der Nationalrat hat beschlossen", per Artikel the
  law's name with its BGBl. citation; commit 460d1695), and two Anträge
  left `ANTRAG_PARTIAL`: 628/A (BGBl. I Nr. 109/2025, Tabak- und
  Nichtraucherinnen- bzw. Nichtraucherschutzgesetz) and 667/A (BGBl. I Nr.
  14/2026, ASVG, B-KUVG and SVSG). Read on 05.12.2026, their Gesetzestexte
  against the drafts they had been matched to share nothing but that frame.
  628/A replaces one word in § 1 Z 1c TNRSG and adds its Inkrafttreten;
  5/ME is the new Tabak- und Nikotinsucht-Gesetz, which names the old law
  only to repeal it. 667/A changes § 7 Z 4 lit f ASVG (Landesverwaltungsgericht
  for the unabhängigen Verwaltungssenate), strikes § 1 Abs. 1 Z 16 B-KUVG and
  renames the minister in § 31 Abs. 6 SVSG; 20/ME, the Amtsgeheimnis's
  replacement in the same laws, holds none of the three. Neither has a draft
  by title, an Ausschussbegutachtung or a mention of a Begutachtung, so
  „ohne Begutachtung" is the class the evidence supports; „nicht
  feststellbar" 34 → 32. Two more moved within „nicht feststellbar" without
  changing a count: 413/A from partial-text to preceding-draft, 1020/A the
  other way. Against the memo the arithmetic becomes 87 − 23 + 6 = 70 = 62 +
  8. Only `laws` moved in the record; the Frist, the Vorlagen, the accounts
  and the ministries' rows are byte-identical to those of 28.11.2026.
- **The time in Parliament of the laws without a Begutachtung**
  (05.12.2026). For a law „ohne Begutachtung" Parliament was the only place
  to send a Stellungnahme before the Beschluss, so its time there is a
  condition for taking part; for the others it is not, and they are not
  counted. The time runs from the carrying item's Einlangen (list 101's
  date) to the Nationalrat's Beschluss: RIS's `DatumNationalrat` on the
  Kundmachung, Parliament's „Beschluss im Nationalrat"
  (`findHouseDecisionDate`) only where RIS has none. Where both name a day
  and the days differ, neither is picked: the law stands under „Nicht
  lesbar" with the count, never as a length. A missing day is said the
  same way. Every law of the 62 stands in the chart or in such a sentence
  (`rows` + `unread` = `laws.none`, asserted by `scripts/lib/lawFigures.ts`),
  and a length below 0 stops the count instead of being clamped (none on
  05.12.2026; the shortest is 2 days, 14 d.B. and 321/A). Stellungnahmen
  stay possible until the Bundesrat's Beschluss; the reading says so, and
  the figure ends at the Nationalrat's because that is the day the text is
  decided. Whole weeks, one column per week from 0 to the longest, none
  open (06.12.2026, decided in the build, for the maintainer's review; the histogram's own rule, every
  column one week wide): nineteen columns today, readable at 375 px with
  the even weeks named on the axis. Until then the last column was open
  from nine weeks (`PARLIAMENT_WEEKS_OPEN_FROM`, gone). All columns in one
  tone, the dark grey: ink and the light grey are the two sides of the
  Regelfall in the Frist's chart, and either would read as one side of a
  split this chart does not have. The dark grey is section 1's tone of the
  Ausschussbegutachtung; it stays because there it is one segment among
  five, named in its bar's legend, while here it fills every column under
  a caption of its own, so it marks no class, and no law of this chart has
  an Ausschussbegutachtung to be confused with it.
  No column is set apart by tone and no week is marked: GRECO asks
  for „angemessene Fristen" and names no length, and a week of our own
  would be a yardstick of our own. The yardstick frame quotes the
  recommendation and nothing is said to fall short of it.
- **The Anträge in the Nationalrat by the Klubs that moved them**
  (05.12.2026), the figure per Klub the rule „A Klub is named where the
  source names it" planned. One row per set of Klubs whose members moved
  the Antrag together, as Parliament records the movers (`frak_code`,
  `moverClubsOf`): a set, so „SPÖ, ÖVP, NEOS" and „ÖVP, SPÖ, NEOS" are one
  row („NEOS, ÖVP und SPÖ", German collation), and every Antrag law stands in
  exactly one row. Rows ordered by their name, never by size or by the
  share. Each shows how many of its laws had a Begutachtung (a draft's or
  the committee's) with the count, labelled „mit Begutachtung oder
  Ausschussbegutachtung" (06.12.2026, decided in the build, for the maintainer's review: in section 1
  „mit Begutachtung" names a draft's alone), its bar in section 1's tones,
  the rest by class in words; no total
  across the rows, no ranking. Laws from a committee's own motion stand in
  a row of their own without Klubs („Antrag eines Ausschusses"), since
  Parliament records none for it, as would a motion of the Bundesrat, one
  row per who moved it: the Bundesrat itself or a third of its members
  (06.12.2026; never the one named the other). In the fold of laws, a
  law's row names its Klubs by their act, „eingebracht von NEOS, ÖVP und
  SPÖ" (06.12.2026). An
  Antrag whose Klubs cannot all be named stands in no row and is said under
  „Nicht lesbar". The yardstick is GRECO's recommendation i, which names
  drafts „emanating … from parliament". It is the only part of `/zahlen`
  that names Klubs, so it is held back like the ministries' section
  (`KLUBS_SECTION_LIVE`, a switch set by hand) and each Klub gets a preview
  key of its own on the same parameter `vorschau`; the two sets of keys are
  disjoint (`tests/bedingungen.test.ts`). The days of the notice are the
  maintainer's to set (`KLUBS_HINTS_UNTIL`, `KLUBS_ANNOUNCED_FOR`); until
  then the preview note names none.
- **„Nach Ministerium" goes live after the ministries have had their rows
  for two weeks** (30.11.2026, maintainer's decision;
  `MINISTRIES_SECTION_LIVE` in `shared/utils/bedingungenSections.ts`). The
  page went live with its four sections on the period, which name no single
  body; the two tables by ministry name thirteen. Each ministry is sent its
  row, the day the section appears and one request, to report an error. The
  section appears that day whatever is answered, so the notice asks for no
  sign-off, and the page never says that the ministries were asked or that
  none objected: silence is not agreement. The switch is set by hand, never
  by a date: a reported error is checked at the document and may change the
  classes file, the record and the tests first, and a section that appeared
  by the calendar would appear unattended. With the switch go the section
  and the clause „auch je Ministerium" in the page's description and on
  `/daten`; `tests/bedingungen.test.ts` pins its state. Rejected the same
  day: the whole page at once with the notice on the same day (a row would
  be public while its ministry is still checking it), and the notice first
  for the whole page (weeks without the count of the period, which names
  nobody). The record keeps the rows, so they stand in the repository and in
  the page's script: the switch decides what a reader of the page sees. The
  nine Vorlagen tabled before the end of the Frist keep their ministry in
  the folded list, as every row of a draft on the site names its sender.
  The switch was set on 16.12.2026, the day the mails named, after the
  reports that came in had been checked at the document.
  **Until then a ministry sees its own row, and only that** (same day,
  maintainer's decision): `/zahlen?vorschau=<key>#ministerien`, the address
  in its mail, renders the section with that one row, the Vorlagen it
  shares with other ministries and a note that says what this is („Vorschau
  für das …, noch nicht veröffentlicht"). A row is checked more surely in
  the form it will appear in than from three lines of a mail, and no
  ministry sees another's row before that one has had its two weeks. The
  address is linked nowhere and asks search engines to leave it out. The
  keys stand in the open in `bedingungenSections.ts` and are no secret,
  since the record beside them holds every row: they keep one ministry's
  address from becoming another's by changing a word in it. Once the switch
  is set a key does nothing, and the address a ministry was sent opens the
  whole section. Rejected: one preview of all rows (each unchecked row
  before twelve other ministries), readable names as keys („bmf" invites
  „bmj"), and keys in the server's configuration (one more thing to operate
  that hides nothing the repository does not show).
- **By ministry, nothing is recorded here.** `pnpm
  corpus:bedingungen-ministerium -- --gp XXVIII --since 2025-03-03` prints
  the counts „n von N", the Frist in whole weeks and its median, ordered by
  name, for a cut the caller names.
- **The page `/zahlen`, „Begutachtung im Bund in Zahlen" (named
  „Begutachtung in Zahlen" until 11.12.2026; maintainer, decided
  05.12.2026: it counts the Bund alone, and mostly what happens before
  Parliament; done when the homepage linked it under the tiles of all
  three levels),
  shows one count of one
  day, not live figures** (28.11.2026). The page is named for what it
  holds: „Bedingungen" alone reads as terms and conditions, so the word
  stays in the running text and in the names of the count's files. The ministries are sent their figures before their section
  goes live (above), so the page must show the figures they were sent;
  and condition 1 is read by hand and dated anyway. The record is
  `shared/data/bedingungen.json`, written by `pnpm
  corpus:bedingungen-record` from the rows above and the classes read by
  hand (`data/bedingungen-gp28-klassen.json`); `tests/bedingungen.test.ts`
  fails when a regenerated record moves a number. Shares lead and the
  counts stand quietly beside them (29.11.2026, maintainer's decision), as
  on `/genauigkeit` („scanned, not read", `docs/decisions/measuring.md`):
  the whole stands once, in the line above a list, and parts of one whole
  are rounded by largest remainder, so they add up to 100. Where the
  classes of a section make one whole, they stand as one stacked bar
  (29.11.2026, `docs/decisions/ui.md`, „Parts of one whole"), ordered by
  how much input the way opened or how much the Vorlage says, the gap of
  the sources last: an order of ways and statements, never of actors.
  The legal position („Eine allgemeine Pflicht … steht weder in der
  Verfassung noch in einem Gesetz", `BUND_DUTY_DE`, the words of
  `/rechtslage`) opens the section on the Begutachtung, before the bar:
  it is what keeps „ohne" from reading as a breach. „Allgemein" is
  load-bearing (29.11.2026): § 7 Verhältnismäßigkeitsprüfungs-Gesetz
  prescribes a public Begutachtung for rules on regulated professions, and
  several laws give chambers and other bodies the right to one. Whether a
  law „ohne Begutachtung" is one of these cases is not checked and not
  said. A yardstick stands in
  the grey frame of facts to consult, named „Maßstab", its
  source a blue link at the right end of that line as on the state card
  (`ProcedureCard`; a text to read, not a credit), the quotation at body
  size in ink (maintainer, 29.11.2026,
  `YardstickFrame`): in the small muted line of a door card's fine print
  (`SourceQuote`) it read as a footnote, though the section is measured
  against it. Rejected: a large serif pull quote (decoration) and a rule on
  the left (that rule means help, `TermNote`). Where no text sets a
  general yardstick, the frame says „Kein allgemeiner", states what is
  ruled in part and links what was read: for when a Regierungsvorlage may
  be tabled, twelve texts read on 29.11.2026. Two rule a part
  (`VORLAGE_RULES_DE`): drafts go to the chambers and some other bodies
  „vor ihrer Einbringung" with a Frist that is ausreichend or angemessen
  (§ 93 Abs. 2 AKG, § 10 Abs. 1 WKG, § 3 Tierärztekammergesetz, § 4 Abs. 3
  HSG 2014), and the 1999 circular bars the Ministerratsvortrag while the
  Konsultationsgremium, once demanded, has made no recommendation (Pkt
  2.1.9). „Keiner" stood there for an afternoon; the second reading of the
  same circular took it back. Neither is applied to a draft: whether a
  chamber was given its Frist, or the Gremium was demanded, is not in the
  data, so no Vorlage is said to breach them. The 1971 circular's Pkt 3
  (late statements may be left aside only where evaluating them would delay
  the Vorlage) is no yardstick for it. The frame links „Rechtslage"
  (`/rechtslage#vorlage`, 29.11.2026), where these texts stand with their
  addresses, on `/zahlen` and in a draft's „Maßstab" fold alike. Where the
  basis is circulars and no single text (the Begutachtung itself), the
  frame holds our sentence unquoted and links „Rechtslage". The Frist's
  histogram splits its tones at the Regelfall, the columns under six
  weeks light grey and the weeks of the Regelfall in ink (29.11.2026,
  maintainer, `HistogramChart`): the tones carry the yardstick's own split,
  and grey is no colour of alarm. A line under it says how many drafts had
  exactly four and exactly six weeks (30.11.2026), since ministries set
  round lengths and a column hides it; it counts and judges nothing. The two sides stand under the chart as legend rows
  in the stacked bars' style (swatch, words, count, share), in place of the
  bracket that named them until then. Rejected the same day: three zones
  with the median as a boundary, whose strongest step fell on our own
  statistic while the Regelfall's was the faintest. The median stays a
  dashed rule. The ministries' small columns take the same split, the
  Regelfall in ink and the rest light grey (29.11.2026, maintainer:
  the yardstick holds for every row as for the whole). Their two shares are
  stacked bars too (`StackBar`, the same day): „nach Fristende im Parlament"
  in ink with the early ones light grey, as section 3; „nennt übernommene
  Anregungen" in ink with those that only mention the Begutachtung light grey and
  those that say nothing hollow, as section 4. The head's share is ink in
  both, and the record keeps „im Ganzen" and „bei einzelnen Bestimmungen"
  together per ministry. The median keeps its bar on a track: a length
  against the Regelfall, not parts. How to read a section's
  figure stands before it in every section. One sentence under the
  bar links the list that holds the laws „ohne Begutachtung" and those with
  „Ausschussbegutachtung", whose count line prints each apart under its total, one press away since 18.12.2026 (maintainer,
  29.11.2026). Rejected the same day: the two counts as links (a blue number
  did not say where it led), and a filter per class (the list's filters
  ask what a row is, whether a draft preceded it and its route, never its
  class at `/zahlen`; `docs/decisions/lists.md`).
  „Mit Begutachtung" stands in the list as drafts, not laws, and the budget
  laws and „nicht feststellbar" are rows under „Alle Arten" only (since
  10.12.2026, `lists.md`), mixed with every other row, so nothing links
  them.
  Rejected: figures computed
  per request, which would move under the letter a ministry answers; one
  dot per draft on a week scale, a chart that needs a text twin; hiding
  ministries with few drafts, which needs a threshold of our own.
- **What became of the drafts** (17.12.2026, maintainer's decision; section
  `#entwuerfe`, `shared/utils/bedingungenStationen.ts`). Where the
  period's Ministerialentwürfe stood on one day, each once at the furthest
  station its chain reached, as one stacked bar in the order of the
  procedure: „Begutachtung läuft", „Bisher keine Regierungsvorlage" (with
  a quiet line: how many of them had their Fristende within
  `RV_LATENCY_CONTEXT_DAYS` before the count, „davon 12 mit Fristende in
  den letzten 6 Monaten", the window the draft's page sets a fresh
  „bisher keine" against; context, no mark), „In der Regierungsvorlage
  eines anderen Entwurfs genannt", „Regierungsvorlage liegt vor", „Im
  Nationalrat beschlossen", „Gesetz geworden" (with „davon 8 über einen
  Antrag": those whose text reached the Bundesgesetzblatt through an
  Antrag, which includes 2/ME, whose Vorlage was decided first; „über
  einen Antrag statt einer Regierungsvorlage" until the branch review of
  17.12.2026, untrue for 2/ME). „genannt" is a class of its own
  (maintainer, 17.12.2026), between „Bisher keine" and the Vorlage, as the
  draft's page places the state („In 298 d.B. genannt", `parliament.md`);
  the label is that state without a citation, since a class has no single
  one. A plain fact, no yardstick. Counted from the
  site's own list (`/api/drafts`, the production station map), not from
  the sources a second time, by `pnpm corpus:bedingungen-stationen`, which
  stops rather than count a gap as a step (`stationenRecordOf`): the
  period's links not readable, the station map not read
  (`stationsAvailable`), the match of the Antrag routes not finished
  (`routesCheckedThrough` names a day), the „genannt" index not read
  (`namedInRvAvailable`, added to the list's answer for this on
  17.12.2026; a saved answer without it only with
  `--named-index-checked`), a row without a chain, a row at the Nationalrat
  without a Beschluss (a Vorlage sent back to committee), and a treaty at
  the Bundesgesetzblatt (the site says „Kundgemacht" there, never „Gesetz
  geworden"). Each would put a draft under words that are not true of it;
  above all, a list answered without the station map must never become
  „Bisher keine Regierungsvorlage". A record whose classes add up to more
  than its drafts throws (`assertStationenRecord`). A record of its own,
  `shared/data/bedingungen-stationen.json`, because the stations move
  every week and `bedingungen.json` is the count of 28.11.2026 the
  ministries were sent, which stays as it was sent. „Bisher keine" means
  none found: an Antrag is recognised only where it carries the draft's
  text (`MethodZahlenStationen`); the method says too that the linked
  lists show today's state while the count is of one day. Each class links the period's
  Gesetzesentwürfe at its station; the list holds the four that RIS alone
  publishes too. „Bisher keine Regierungsvorlage" has no link, by the
  filter's make-up and not by drift: its nearest filter holds the drafts
  only RIS publishes and the „genannt" ones as well, and led to 25 rows
  for 21 on the counting day itself. „genannt" has none either: no filter
  selects it. The tones are the rail's: the law in ink, Beschluss and
  Vorlage the two greys, „Bisher keine" hollow, the running Begutachtung
  dotted, a check that cannot run yet (decided in the build, for the
  maintainer's review). „genannt" in the Vorlage's grey (17.12.2026): its content stands in
  another draft's Regierungsvorlage, so the tone says the step reached and
  the label says how. Rejected: dashed, the one tone left, which on this
  page means „nicht feststellbar"; no mark carries two meanings. The section's credit line names Parliament's
  Gesetzesvorschläge (the Vorlagen and the Anträge), the Erläuterungen of
  the Vorlagen („genannt" is read from them) and the Bundesgesetzblatt,
  in the words of the page's other sections. The line under the page's
  lede says since 17.12.2026 „Gezählt ab dem 28.11.2026 aus den Listen des
  Parlaments und dem RIS; jeder Abschnitt nennt den Tag seiner Zählung."
  (maintainer): the sections are counted on different days. Rejected: a count of drafts „changed after the Begutachtung". 98.9 %
  of GP XXVII's drafts change between draft and Vorlage (27.09.2026, §12.38,
  above), so it separates nothing and reads as the statements' effect; the
  shares of change are base rates, deferred (CLAUDE.md).

## Rejected alternatives

- **How many speeches each Klub gave in a debate** (08.12.2026, maintainer's
  decision). In the Nationalrat the Klubs share the speaking time by their
  size and agree beforehand who speaks, so the count mirrors seat shares,
  not how much a Klub cared about a bill; beside the vote it would read as
  one Klub „fighting harder", and a split by „Pro" and „Contra" as a second
  vote. The table's Klub column shows who spoke.
- **„X % ohne Begutachtung" or „X drafts changed" as a headline.** A
  scoreboard without a win side (§12.20).
- **Measuring a weight or effect of statements on a Vorlage.** Committee
  changes are common with or without statements (§12.14).
- **A sum of points per ministry over several criteria** (27.11.2026). The
  thresholds that turn a share into points and the equal weight of the
  criteria are choices of the one who counts, and the sum is a ranking in
  all but its order. The table per ministry shows the counts and stops
  there.
- **A party axis derived from the government** (narrowed 05.12.2026; until
  then the whole party axis stood here). „Blocking" is not observable (a
  Begutachtung without a Vorlage covers coalition disputes, elections,
  changed EU law, merged drafts and rightly withdrawn ones), and before
  Parliament only governing parties would appear, through their ministers.
  The reason that fell: „the sources carry no party" — Parliament's records
  name the Klub at every act of its own (rule „A Klub is named where the
  source names it"). Since 17.12.2026 the government chooses which recorded
  set of movers `/bund`'s block of open motions collects and its link sets
  (the list's own option for it went on 18.12.2026; `lists.md`, „Eingebracht
  von"), the exception named in „A Klub is named where the source names it"; what stays rejected is attributing an
  act or a figure to a Klub because it governs.
- **A tally of each Klub's votes over a period.** No official body set a
  yardstick for it; opposition Klubs would read as obstructing and
  governing ones as agreeing, which says nothing about what became of a
  draft (05.12.2026).
- **One row per Klub for the laws on Antrag** (05.12.2026, measured on GP
  XXVIII before anything was built). 66 of the 67 laws were moved by
  several Klubs together, 51 of them by NEOS, ÖVP and SPÖ, so the rows of
  those three would be one row three times (66, 61 and 60 laws, shares
  within a point of each other), and a joint Antrag would count three
  times (149 bookings for 67 laws). What would set the rows apart is
  whether a Klub governs: a Klub in government can bring a law as a
  ministry's draft or as an Antrag, one in opposition has only the Antrag
  and passes almost nothing alone. Rows per Klub would compare Klubs that
  never had the same choice and read as a scorecard of the governing
  parties, which the rule „A Klub is named where the source names it"
  forbids as derived from a coalition. The group of movers is the act the
  record names; each law stands once.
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
