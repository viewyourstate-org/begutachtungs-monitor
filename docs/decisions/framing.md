---
paths:
  - "app/pages/**"
  - "app/components/{draft,entry,statements}/**"
  - "app/utils/{outcomes,deadlines,doors,entryView,statementRows,vorblattView}.ts"
  - "server/utils/wfa/**"
  - "shared/utils/{promulgation,draftStations,clubs,changeShare,rvLatency}.ts"
  - "shared/utils/{massstab,wegeNutzung,fristStart,bedingungen*}.ts"
---

# Framing and what the page may claim

What the page may claim, about whom, against which yardstick and in which
tone. The Nachverfolgung frame binds UI and copy everywhere. What an entry
holds, and the other areas: `docs/decisions.md`.

## The frame

- **Nachverfolgung, not pillory.** Changes made after the Begutachtung are
  wins and stand as prominently as standstill. No blame counter, no
  „ignored" rhetoric, no accusation badge, no section that opens with
  failures only. „X % ohne Begutachtung" or „X drafts changed" is no
  headline: a scoreboard without a win side.
- **The monitor shows where responsibility lies, for what is done well as for
  what is not, as far as the data carries it** (maintainer). It does so by its
  own counting and by quoting official bodies with their source. „Müsste" is
  theirs to say; the conclusion stays with the reader. Three bounds:
  - A fact is attributed to the body the source names as responsible for
    that step (the ministry that sent a draft, for its Frist and its
    Erläuterungen), and to nobody by guess.
  - The side that was kept stands as plainly as the side that was not.
  - Why something happened is not in the data and is not said.
- **A figure or a mark may be set against a yardstick only if an official body
  set it** (maintainer): a law or an ordinance, a Land's constitution, a
  resolution of a parliament, a circular of the administration, or a
  recommendation addressed to Austria by a body it belongs to. A yardstick of
  our own would be a verdict.
  - It stands at the figure with its source, read at the source and not
    taken from a memo (`shared/utils/massstab.ts`).
  - Both sides are counted, kept and not kept, with the denominator and the
    named remainder.
  - The wording states the fact in the yardstick's own terms („unter dem
    Regelfall von sechs Wochen"), never a verdict („zu kurz", „ignoriert"),
    and takes no colour or symbol of alarm.
- **Such a figure or mark has three places, each with its limit**
  (maintainer).
  - At a draft, a mark may stand on every draft it is true of. That it would
    stand on most is the finding, not a reason for silence. A mark that
    claims an absence („the Vorlage does not say what it took up") names what
    was searched and that nothing was found, unless the document was read by
    hand.
  - For a Gesetzgebungsperiode, a figure with both sides and its yardstick
    may stand anywhere on the site, the homepage included.
  - By the body responsible, only as the ministries' tables of `/zahlen` do
    it („By ministry", below).
- **The conditions for taking part may be shown; what taking part achieved may
  not** (maintainer). A condition is a fact of the procedure: whether there
  was a Begutachtung, how long the Frist was, whether the Vorlage was tabled
  before it ended, whether the Vorlage says what it took up. What a
  Stellungnahme achieved is not in the data. A draft that went on unchanged is
  an outcome, shown in its comparison, and is not counted among the
  conditions: beside a count of statements it would read as „nothing
  achieved". „The conditions fell short" asks for better rules; „taking part
  achieves nothing" tells people to stay away.
- **A Klub is named where the source names it, for the act the source
  records it doing** (maintainer): the vote in the third reading, in the
  committee and in the Bundesrat, the movers of an Antrag and of an
  Abänderungsantrag, the members who hand in a Petition; in a Landtag where
  its record names them.
  - A Klub is never derived from a minister, a ministry or a coalition, and
    none is picked or marked because it governs. A ministry is no party, and
    in Oberösterreich and Niederösterreich every larger party sits in the
    Landesregierung (Proporz). A block of the governing Klubs' Anträge was
    built and removed.
  - Nothing about a draft without a Vorlage is booked to a Klub: „blocking"
    is not observable. Coalition disputes, elections, changed EU law, merged
    and rightly withdrawn drafts all look the same.
  - An act recorded as a group's stands by the Klub, an act recorded as a
    member's own names the member with the Klub. Nothing is counted per person
    (`legal.md`, „A holder of public office is named …").
  - A Land whose record shows the decision without the vote says so
    (`GapNote`).
  - Across a period, a figure per Klub needs an official yardstick, as for
    the ministries. Today there is one („The Anträge in the Nationalrat by
    the Klubs that moved them", below). A tally of how often each Klub voted
    for or against has none and stays out: opposition Klubs would read as
    obstructing, governing ones as agreeing.
  - A list's own count line under one set of movers („12 Initiativanträge")
    is no such figure and stays: it counts the rows the reader chose. No page
    sets one set's count beside another's or ranks them.
- **One place states a goal, and it is the vision** (maintainer; `/vision`
  with its parts `luecken` and `aenderungen`). Everywhere else there is no
  demand of our own and no yardstick we made. The vision is one we made. It
  may stand because a tool that has read all ten publishers knows what is
  missing, and saying so once and openly is more honest than letting it show
  through in gap sentences. Its edge:
  - It reads as a goal, not as a plan someone agreed on: „sollte", no date,
    no steps, and it says that nobody has agreed to it yet. The checklist
    says what is there and what is missing, never who must.
  - It asks the Bund as it asks the Länder, and orders no publisher by a
    figure. A reader may compare; no Land is the bad example.
  - It stays on its pages: no draft, no list and no figure of `/zahlen` is
    held against it, and no mark on a draft names it.

  The pages' own rules: `vision.md`.
- **Lists sort by participation, never by outcome.** Success and shelving get
  one colour; colour marks the urgency of a deadline only. No column computes
  „X Monate ohne Vorlage".
- **Rankings order objects, never actors, and stay within one legislative
  period.** Ruled out are a figure that counts only failures, a ranking that
  invites „the worst", and a conclusion the data does not carry. A table of
  counts by the body responsible is ordered by name and is no ranking. Across
  periods the list of most Stellungnahmen is a COVID monument that never
  changes: the first five of GP XXVII hold 14,334 to 106,184. Visits to the
  monitor are no conduct of a body, so `/zugriffe` may list the Länder by
  views, most first (maintainer).
- **At a period change a ranking falls back to the previous period as a whole
  and names it; open Fristen of the previous period are always carried over**
  (`getRankedPeriod`, `getCarryOverDrafts`). No threshold on the new period's
  age decides the carrying over: every threshold would have been wrong at one
  of the last two changes.
- **How often a way is taken is counted across periods, as use, never as
  success** (maintainer; `/zahlen#wege`, `shared/utils/wegeNutzung.ts`). It
  counts what was brought in, per kind and period; never which way it then
  took, how it ended, or a share of Anliegen „that led to a law". It must not
  read as a ranking: a column is the count per year, since the periods ran two
  to five years, and each row has its own scale. An Anliegen carried into the
  next period (§ 21 Abs. 1a GOG-NR) counts only where it was brought in:
  Parliament files it again as a new item (`carriedFromOf`).
- **How much a station changed is counted once, in its comparison.** The
  legend counts the units per kind, at every station alike. No share of the
  draft at the station and no bar against the period's range, which is too
  wide to place a single draft. Before a station's frame gets a row, ask
  whether the comparison under it already answers the question. One exception
  (maintainer): the list's row of an Initiativantrag or a committee's motion
  shows the counts from the text as moved to its latest text, because only a
  list can find a motion filled after it was moved. Counts, never a share, a
  bar, a colour, a mark or an order by them (`lists.md`, „Gesetzestext seit
  der Einbringung").
- **No change figure is read as the effect of a Stellungnahme.** Nearly every
  draft changes between Begutachtung and Vorlage
  (`scripts/corpus/aenderungsrate.ts`), and committees change texts with or
  without statements, so a change rate separates nothing. No page measures a weight or effect of statements or
  counts the drafts „changed after the Begutachtung". Where the Vorlage was
  tabled on or before the end of the Frist, the page says so: temporal, not
  causal (`tabledBeforeFristEnd`).

## What may be said about a draft

- **„Bisher keine Regierungsvorlage" only when proven.** An unread chain, a
  missing `preconst` pointer or an exhausted fetch budget shows the weakest
  state the evidence supports: silence can be repaired, a false accusation
  cannot. In a closed period where no draft links beyond the Begutachtung,
  absence is an archive gap, not a finding (`chainCoverageOf`; the edge that
  is still open: „Open questions").
- **A failed source refutes nothing.** A failed fetch never counts as empty,
  and an empty answer names what was searched. „Nothing found" for something
  unchecked is the most expensive lie the product can tell.
- **„Text unverändert beschlossen" needs a text list that says so.** No list
  is unknown, never „unverändert": the page then says „beschlossen" and
  nothing about the text (`amendedStations`). Where the record lists no
  versions at all, „Im Parlament" says „Nicht veröffentlicht", never „keine
  geänderte Fassung" (maintainer). On a draft's page that sentence stands only
  where the draft's own list names no later text either, never for a draft
  with several Vorlagen or for a treaty (`draftVersionsUnlisted`).
- **„Noch nicht kundgemacht" needs one of two signals:** Parliament's own
  stage „Keine Kundmachung", or no promulgation within
  `PROMULGATION_WINDOW_DAYS` after the final decision. While an Einspruch is
  undecided nothing is counted (`promulgationState`, `finalDecisionOf`). A
  successor is named only through Parliament's own link, never by title:
  every similarity threshold added pairs from different laws. For an
  ordinance „bisher keine Kundmachung" is said as pending for the first 180
  days after the Frist (`BGBL_SILENCE_MEANS_SOMETHING_DAYS`): time can still
  explain it.
- **Where nobody publishes how many Stellungnahmen arrived, the count says
  „nicht gezählt", never 0:** at a Verordnungsentwurf and every other draft
  only RIS holds, whose page has no statement section, and at a Land's draft.
  Drafts with a Gegenstand and those only RIS holds are never pooled into one
  figure and never share a schema with invented empty fields. A list's count
  line may give its rows as one number with the breakdown one press away
  (maintainer; `countLineSummary`): that is no figure about the corpus.
- **Club votes: „alle Klubs dafür" where a per-Klub list has nobody against,
  never „einstimmig" read from such a list** (`voteLineDe`). Parliament
  records the show of hands per Klub, not per deputy. „Einstimmig" stands only
  where the record uses that word itself (the Bundesrat's older „Einhellig" is
  the same word). „Mehrstimmig" and namentliche Abstimmungen stay without a
  phrase.
  - No counts derived from seats, no scorecard per party.
  - A vote covers the whole law and is never a verdict on a § or a
    Stellungnahme. Each vote stands at its own step, and no text says that a
    Klub changed its mind between two of them.
  - Beside a refusal „dafür" names what it is for („Für den Antrag: …"):
    alone it turns a Klub's vote into its opposite.
  - An adopted Abänderungsantrag names its movers' Klubs, not its vote.
  - The Bundesrat's „OF" is written „Mitglieder ohne Klub", never as a Klub
    (maintainer).
- **The length of a Frist is marked against the Regelfall in three levels, for
  the Bund's drafts only** (maintainer; `fristClassOf`). Six weeks or more:
  „Volle Frist". Three weeks up to six: the length alone, no word of
  judgement. Under three weeks: „Kurze Frist", never „zu kurz": the Verordnung
  allows less where a matter is urgent, so one short Frist is no breach. No
  level takes a colour. The three weeks are a line of our own, kept because ten
  days and five weeks differ for someone who wants to file, and the „Methode"
  says so. A Land's Frist carries no level, because the Verordnung
  binds „die Organe des Bundes"; a Land gets a mark only against a yardstick
  of its own, read at its source.
- **The Frist runs from the ministry's own start to Parliament's Fristende**
  (maintainer; `fristStartOf`, `shared/utils/fristStart.ts`). The start is the
  RIS record's `BeginnBegutachtungsfrist`, and Parliament's Einlangen only
  where RIS has no record: the Verordnung speaks of the Frist the invited
  bodies have, and Parliament logs a draft up to 18 days after it was sent
  out. Every label, bar and list counts this way, so that a list and the page
  it leads to agree. A list never waits for RIS beyond its budget; it then
  counts from Einlangen. `arrivedAt` stays the day Parliament logged the
  draft, and orders, the „Neu" mark, feeds and joins keep to it.
- **Copy about statements on a Regierungsvorlage says where they go** (the
  Klubs) and never what they achieve. The ministry is not named („Open
  questions", below).
- **What a reader can expect from a Stellungnahme** stands on the door card,
  closed under Parliament's quote (`StatementExpectation`): it is no vote, who
  decides what is taken up, no answer is due, and a change can rarely be
  traced to one Stellungnahme. Procedure only, no promise of an effect and no
  denial of one. Closed, because open beside the buttons „keine Antwort" reads
  as „filing is pointless". It stands on every Austrian door whose procedure
  was read, the nine Länder included, and not on the EU's: the Commission's
  own quote says what follows and promises a report. Why:
  `docs/research/nebenwirkungen.md`.
- **Statements open newest first** (maintainer). A first row ranked by
  Zustimmungen puts the best-mobilised on top and reads as a vote. „Meiste
  Zustimmungen" stays one click away.
- **The row „Wesentliche Auswirkungen" says what the ministry's Vorblatt
  says, in its words and as its statement** (maintainer;
  `app/utils/vorblattView.ts`, `server/utils/wfa/wirkungsdimensionen.ts`).
  - The page says nothing about a draft's effects in its own voice, and
    „wesentlich" is never dropped: „keine wesentlichen Auswirkungen" is the
    ministry's finding under the thresholds of Anlage 1 of the
    WFA-Grundsatz-Verordnung, and no sentence may read as „betrifft
    niemanden". No colour, icon or badge.
  - The negative sentence is shown whole and quoted: without it a reader
    cannot tell „the ministry says none" from „not read". A Vorblatt in
    another form is a gap, never guessed, and of several parts „none" stands
    only where all say none.
  - No list ranks, sorts or filters by cost or by the number of people
    affected: the thresholds decide whether a ministry must assess an effect
    in depth (§ 5 Abs. 7 of the same Verordnung), not how much a draft
    matters.
- **A number on the homepage and the same number on the page it links to
  agree.** Every change to a filter is checked against it.

## `/zahlen`

- **The page `/zahlen` shows one count of one day, not live figures**
  (maintainer). The ministries are sent their figures, so the page must show
  the figures they were sent, and one condition is read by hand and dated
  anyway. The records are written by scripts, never typed: `pnpm
  corpus:bedingungen-record` writes `shared/data/bedingungen.json` and
  `bedingungen-gesetze.json`, and `tests/bedingungen.test.ts` fails when a new
  run moves a number. The page is named for what it holds; „Bedingungen"
  alone reads as terms and conditions and stays in running text.
- **A share always has its count in sight** (maintainer), because alone it
  hides how few drafts a row may hold. Classes run in the order of the
  procedure or of what a Vorlage says, never by size and never by actor.
- **Where no text sets a general yardstick, the frame says so and proves it**
  (`BUND_DUTY_DE`, `VORLAGE_RULES_DE` and the texts read, in
  `shared/utils/rechtslage.ts`).
  - Whether there was a Begutachtung: „Eine allgemeine Pflicht … steht weder
    in der Verfassung noch in einem Gesetz." „Allgemeine" is load-bearing:
    single laws prescribe one or give a body the right to one. Whether a law
    „ohne Begutachtung" is one of these cases is not checked and not said.
    „Ohne Begutachtung", never „umgangen".
  - When a Vorlage may be tabled: none of the texts read sets it in general,
    so „Kein allgemeiner", never „Keiner". What some of them rule for a part
    is stated and never applied to a draft: whether it was followed is not in
    the data, so no Vorlage is said to breach them. Pkt 3 of the 1971
    circular, on when late Stellungnahmen may be left aside, is no yardstick
    for it either.
- **By ministry, two tables of one row each, ordered by name, with no total
  and no points** (maintainer). Under „Frist" the seven week classes and the
  median; under „Regierungsvorlage" the Vorlagen tabled after the Frist had
  ended and those that say what they took up. They count the drafts since the
  government took office.
  - Every week is a class of its own up to the Regelfall: a class „under three
    weeks" would be a threshold of ours. Rows are never ordered by the median.
  - The row counts „nach Fristende im Parlament", so every bar grows towards
    the same side. The label stays a statement of time: no official body set a
    yardstick for it, and no word judges.
  - A sum of points was rejected: the thresholds and weights would be ours,
    and the sum is a ranking in all but its order. Hiding ministries with few
    drafts needs a threshold of ours too.
- **A Vorlage whose drafts come from several ministries counts to none**
  (maintainer). It stands in the list „Von mehreren Ministerien" with the
  reason. Parliament's record names one member of the government for every
  Vorlage, but that is who submitted it, not who wrote its Erläuterungen: for
  69 and 129 d.B. XXVIII it names the Bundeskanzleramt, where the WFA lists
  nine and eleven ministries. Booking the Vorlage to that member would hold
  one ministry responsible for text several wrote. Nor does the named member
  replace the drafts' ministry elsewhere.
- **A section of `/zahlen` that names bodies goes live only after each body
  has had its own row to check** (maintainer;
  `shared/utils/bedingungenSections.ts`). „Nach Ministerium" is live; the
  Klubs' figure still waits (`KLUBS_SECTION_LIVE`).
  - The body gets its own row, the day the section appears and one request,
    to report an error. The section appears that day whatever is answered, so
    the notice asks for no sign-off, and the page never says that the bodies
    were asked or that none objected: silence is not agreement.
  - The switch is set by hand, never by a date: a reported error is checked
    at the document first and may change the record.
  - When the Klubs' switch is set, the `/zahlen` entry in `legal.md` changes
    with it, by hand. The days of their notice are the maintainer's to set.
- **What became of the drafts is a plain fact, no yardstick** (maintainer;
  `#entwuerfe`, `shared/utils/bedingungenStationen.ts`). Each
  Ministerialentwurf of the period stands once, at the furthest station its
  chain reached. „In der Regierungsvorlage eines anderen Entwurfs genannt" is
  a class of its own. The script stops rather than count a gap as a step
  (`stationenRecordOf`): above all, a list answered without its station map
  must never become „Bisher keine Regierungsvorlage". It has a record of its
  own, because stations move every week, while the count the ministries were
  sent stays as sent. A class links the list only where a filter holds exactly
  its drafts.

## The conditions for taking part, GP XXVIII

What each figure on `/zahlen` counts, against which yardstick, and what it
leaves out. The figures themselves: `shared/data/bedingungen.json` and
`bedingungen-gesetze.json`, written by `pnpm corpus:bedingungen-record`.

- **Whether there was a Begutachtung**: the Bundesgesetze of the period in
  BGBl. I, by the production classification
  (`server/utils/ris/skippedLaws.ts`): with a Begutachtung,
  Ausschussbegutachtung only, budget procedure, ohne, nicht feststellbar. A
  plain fact. „Ohne" needs evidence; what the sources leave open stays „nicht
  feststellbar".
- **The Vorlage on or before the end of the Frist**: the drafts that have a
  Vorlage, by dates alone (`tabledBeforeFristEnd`). It may have been tabled
  before the Frist began, on its first day or while it ran, and only the
  draft's page says which. The Stellungnahmen after such a Vorlage are those
  „mit einem Datum nach" it (maintainer), never „danach eingebracht": the date
  is the list's, and a ministry may have had one earlier. No share of all
  Stellungnahmen, no highlighter: both read as an accusation.
- **What the Vorlage says it took up**: the Vorlagen with a linked
  Ministerialentwurf, against the Entschließung 200/E XXV. GP, Punkt 2e
  (quoted in `shared/utils/massstab.ts`). A Vorlage without a linked draft is
  outside the request.
  - It is read by hand, never matched: the finder only lists candidates. A
    passage counts only where it is new against the draft's own Erläuterungen,
    since a draft cannot report on its own Begutachtung (skill
    `taken-up-reading`; on a draft's page: `comparison.md`).
  - Vorlagen tabled before Parliament listed any Stellungnahme stay in the
    count, with a note. Leaving them out would make the share depend on a
    reading of the cause and reward tabling early.
- **The time in Parliament of the laws without a Begutachtung**: for them
  Parliament was the only place to send a Stellungnahme before the Beschluss,
  so the time there is a condition; for other laws it is not, and they are not
  counted. From the carrying item's Einlangen to the Nationalrat's Beschluss
  (`shared/utils/bedingungenGesetze.ts`); where a day is missing or the
  sources differ, the law stands under „Nicht lesbar", never as a length.
  GRECO's Empfehlung i (2016) asks for „angemessene Fristen" and names no
  length, so no week is marked and nothing is said to fall short.
- **The Anträge in the Nationalrat by the Klubs that moved them**: one row per
  set of Klubs whose members moved the Antrag together (`moverClubsOf`),
  ordered by name, no total, against GRECO's Empfehlung i, which names drafts
  „emanating … from parliament". One row per Klub was rejected: nearly every
  such law is moved by several, most by the same three, so three rows would
  say one thing and count each joint Antrag several times. What would set them
  apart is whether a Klub governs, a scorecard of the governing parties. A
  committee's motions and the Bundesrat's have rows without Klubs, because
  Parliament records none.

## Rejected alternatives

- **How many speeches each Klub gave in a debate** (maintainer). The Klubs
  share the speaking time by size and agree beforehand who speaks, so the
  count mirrors seat shares; beside the vote it would read as one Klub
  „fighting harder", and a split by „Pro" and „Contra" as a second vote.

## Open questions

- **Does a Stellungnahme on a Regierungsvorlage reach the ministry?**
  (15.11.2026, `docs/research/stellungnahme-was-danach-passiert.md`, „Who
  receives them") Parliament's general pages say released Stellungnahmen go to
  the Klubs and the responsible ministry, for every kind of item. Its form on
  a Regierungsvorlage, an Ausschussantrag, a Petition and a Bürgerinitiative
  names the Klubs only. Until the Parlamentsdirektion answers, the site names
  the Klubs alone after the Begutachtung.
- **Outcome claims in periods with partial linkage.** `chainCoverageOf`
  silences outcome claims only where no draft of a closed period links beyond
  the Begutachtung. Where only some do, a missing link cannot be told from a
  draft that stalled. Sampled at eight drafts per period, links first appear
  in GP XVIII (3 of 8) and are reliable from GP XX (7 of 8;
  `docs/api-exploration.md`, „Both corpora are well populated from GP XVI
  on"). In between, „keine Regierungsvorlage" may be an archive gap. The code
  has no period floor for it.
