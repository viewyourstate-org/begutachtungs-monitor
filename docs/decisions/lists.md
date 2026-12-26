---
paths:
  - "app/pages/{index,suche}.vue"
  - "app/pages/bund/{index,anliegen,entwuerfe/index}.vue"
  - "app/pages/laender/{*,*/index}.vue"
  - "app/composables/{useDraftList,useDraftFilters,useFullTextSearch,useArrivalQuery,usePagedList}.ts"
  - "app/utils/{doors,home,siteNav,draftFilters,draftListCopy,landChoice,fetchKey,siteSearch,listState,entryView,pagedList,topics}.ts"
  - "app/components/{entry,search}/**"
  - "app/components/land/LandChoice.vue"
  - "app/components/ui/{SpanSelect,DateRangeButton}.vue"
  - "shared/utils/{searchHaystack,periodCalendar,draftOrder,queryParams,topics,levelPaths}.ts"
  - "shared/utils/draftList/**"
  - "server/utils/parliament/{topics,topicsService}.ts"
  - "server/api/suche.get.ts"
  - "server/utils/search/**"
  - "server/api/dashboard/**"
  - "server/api/dashboard.get.ts"
---

# The lists, the homepage and search

What a row of a list is, what filters and counts mean, and how the homepage
and the search answer. How a list loads and words its notes:
`docs/decisions/ui.md`; the feeds: `docs/decisions/foundations.md`.

## What a row is

- **With nothing chosen the Bund's list holds everything it can hold, and
  every control only narrows** (maintainer; `antragRowsOf`, `treatyRowsOf`).
  That is the drafts, the laws, the open Vorlagen, every Initiativantrag and
  Ausschussantrag in every state, and every Staatsvertrag. While some kinds
  stood only under an option of their own, a reader had to know the option to
  find the item. `tests/fullSet.test.ts` holds it, for the Länder too: every
  view is a subset of the default one, and no view shows two rows of one item.
- **One row per item.** An Antrag that became a law is the Antrag's row; it
  carries the law's class as its note and counts under that law's term, so
  that the count line agrees with `/zahlen` (`joinAntragLaws`). A draft whose
  text came as a motion is the draft's row in every view and names the motion
  and its movers; the motion is no row of its own (`carriedAntraege`), kept
  out by the period's drafts, never by the drafts a filter left in view.
- **On the Länder's lists the law's row stays and carries the motion**
  (`joinLandAntraege`), the mirror image of the Bund: a Land's law has a page
  with the Landtag's procedure, a motion's page is the smallest one. At both
  levels rows never wait for the second answer: until it comes, one stands
  under the other's key (`federalLawRowKey`, `landAntragRowKey`), so nothing
  jumps.
- **Every law gets a page; no row links out.** A Land's law without a joined
  draft is a row by default, its page built from RIS; a law with a joined
  draft leads to the draft's page (301). How far back the Land's register
  reaches decides the wording, never whether the law is a row: before it the
  row says a plain „Landesgesetz", counted under its own term and never as
  „ohne zugeordneten Entwurf" (`LandLaw.registerCovers`).
- **A federal law whose Begutachtung is in doubt is a row too, with its class
  in `/zahlen`'s words** (`FederalLawsOfPeriod.others`, `lawRowsOf`):
  „Budgetverfahren" and „Begutachtung nicht feststellbar", each counted in a
  term of its own and never under „Ohne Entwurf", whose claim they do not
  carry. The class stands even where the law's page shows an
  Ausschussbegutachtung: that word as a class counts only laws with no draft
  behind them. A law without a Gegenstand at Parliament has neither page nor
  row; the list's „Methode" says so.
- **A check that did not run makes no row.** „Nicht feststellbar" says that
  the sources cannot settle it; after a failed read that would be untrue, and
  a failed read of the drafts' list would turn every law into one „ohne
  Begutachtung". The answer is then incomplete and is asked again within
  minutes.
- **A committee's motion is a row in every state, as an Initiativantrag is**
  (maintainer; `/api/antraege`, `committeeMotionsOf`). While open it is the
  second round's row, which carries its count, and `/api/antraege` leaves it
  out. Its keys start with `ausschussantrag-`, so 745 d.B. and 745/A never
  meet. Once closed its Stellungnahmen are not counted on the row (`unasked`):
  one request per motion was not worth it.
- **A Regierungsvorlage without a draft and a Gesetzesantrag des Bundesrates
  are rows while a Stellungnahme is possible and again once their law is
  kundgemacht, not in between:** no source gives them as rows there. Where a
  view would show this part as the whole, one „Nicht im Monitor" sentence
  names them (`withoutDraftGapDe`).

## Where a row stands, and in what order

- **An open Vorlage stands under the tab of its own station, a motion under
  „Parlament" from its Einlangen** (`openVorlageStationOf`,
  `antragStationOf`). The tab „Regierungsvorlage" holds the government's
  Vorlagen only: a motion's path has none, as `/wege` draws it.
- **A running Begutachtungsfrist keeps a draft under „Begutachtung"**
  (maintainer; `atStation` in `server/utils/parliament/draftList.ts`). The
  government can table the Regierungsvorlage before the Frist ends; the draft
  then stands under both stations, or the list counts fewer open drafts than
  `/bund` and the homepage. Dropping the station from their links does not
  help: `status=open` alone also holds every Vorlage and motion in Parliament.
- **The strip of stations selects one at most, and the address names one**
  (maintainer; `parseStations`). No control can produce two, so no link may.
  That is why „Stellung nehmen" on `/bund` has one list per Parliament tab
  (`parlamentTabPreview`), and the one for „Parlament" is narrowed to
  „Eingebracht von: Ministerien" (`PARLAMENT_TAB_VIEW`): without that its rows
  were the same Anträge as in „Offene Anträge" below it.
- **The list itself points to no other tab** (maintainer). A line „118 weitere
  unter „Parlament" →" was tried and removed: the strip names the other tab
  right above the rows, no other filter points past its own choice, and the
  count cost a second request.
- **A station's tab orders its closed rows by the day they reached it**
  (maintainer; `compareRowsAtStation`, `rowStationDay`), the day the „Neu"
  mark reads. A row its source does not date there keeps its place by the
  Frist. „Alle" and „Begutachtung" keep the order by Frist: by the furthest
  step, the drafts that went furthest would stand on top, an order by outcome
  (`framing.md`). The order is called „Nach Stand"; its value in the address
  stays `sort=frist`, so shared links keep their order.

## What a number counts

- **What no row of a list can answer is said once, not in a column**
  (maintainer; `listSortKeys`, `LAENDER_COUNT_GAP_DE`,
  `LAENDER_RANKED_GAP_DE`). No Land publishes how many Stellungnahmen arrive,
  so the Länder's lists have no such column, no order by it and no ranking. A
  list that mixes Bund and Länder (an EU act's drafts) keeps the column, and a
  Land's row there says „nicht gezählt".
- **A level's tile states the number its page states, by the same function**
  (`homeEuStatus`, `homeBundStatus`, `homeLaenderStatus`; the rules in
  `app/utils/doors.ts`). A number stands only once its source answered; before
  that the loading words, after a failure a gap sentence, never a zero. „Keine
  offen" is not said while a part is missing. The numbers at the choice „Land"
  are the same set (`/api/laender` without parameters); a Land that was not
  read has none.
- **Rows are named by what they are** (`rowNounDe`): one kind by its own word,
  a mix as „Einträge". An Antrag is no Entwurf.

## How filters behave

- **Each level has its own list of drafts; no list mixes Bund and Länder**
  (maintainer; `DraftListView`, `shared/utils/levelPaths.ts`). On the mixed
  list half the controls and notes were untrue for half the rows. The page is
  the source: no source chips, no stored choice of sources. A list's head
  holds only what applies to all its rows, and the words follow the level
  („Parlament" or „Landtag", `draftStationLabel`; `GAZETTE_NAME`).
- **One control per question; the default is the full set; a row that lacks a
  property matches no chosen value of it.** One predicate per row kind on the
  three facets (`viewAdmits…`), no table of combined cells. Several ticks in
  one control mean either.
- **A filter a list does not have is dropped from a link, never applied
  hidden** (`dropBundOnly`). With a dropped value goes the kind it only
  implied (`kindsOnlyImplied`); a kind the address names itself stays.
- **A control that cannot apply to the view's rows is not drawn, and its value
  leaves the state and the address** (maintainer; `facetsStanding`,
  `coherentStanding`). No dashed control and no sentence about a missing one:
  the maintainer rejected dead controls a reader must read past. Disabled with
  a reason stays only a value the data, not the view, keeps from applying; the
  reason stands in the option's own text, because a disabled option gives a
  screen reader no tooltip.
- **A link that asks for a value that cannot apply gets the list without that
  one value, and a note says so** (`appliedViewOf`). Unknown is not
  unavailable: what only an answer can tell stays enabled until the answer is
  there. An answer still pending after the last retry reads „gerade nicht
  abrufbar", since nothing comes without a reload (`settledGap`).
- **An address reopens the list it was copied from, and an old one opens the
  view it meant** (`draftUrlQuery`, `viewOfOldAddress`, `listPathOfSources`,
  `homeTopicRedirect`). Several values repeat the parameter and are never
  joined, since topic labels carry commas. The kinds are `wer=`, because
  `von=` is the start of a span. `tests/draftFacetsOracle.test.ts` holds what
  the old addresses answered.
- **The page, not the endpoint, filters by topic and by „Setzt EU-Recht um"**
  (`topicMatches`, `implementsEuLaw`). An endpoint asked with the filter drops
  the drafts nobody knows it of together with those it does not apply to, and
  the list could not say how many are unknown (`euUnknownDe`; what counts as
  known: `eu.md`). The rows it carries for that are the accepted price.
- **The Land is a choice at the head of the Länder's lists, as links to a page
  per Land** (maintainer; `LandChoice`, `landChoiceLinks`), no select: only a
  one-Land list can offer that Land's Landtag periods, and an address per Land
  can be handed to someone there. The Länder's own page (`/laender`) shows the
  same chips in the same place. A link keeps the reader's filters and leaves
  the span behind, which belongs to the calendar it was chosen on
  (`SPAN_CLEARED`). The price: no choice of several Länder.

## „Art", „Entwurf" and „Eingebracht von"

- **Three questions, three controls** (maintainer;
  `shared/utils/draftList/view.ts`): „Art" (`norm=`) the kind of norm,
  „Entwurf" (`begutachtung=`) whether a draft went through a Begutachtung,
  „Eingebracht von" (`wer=`) who brought the text in. „Entwurf" and
  „Eingebracht von" ask only of laws and are not drawn under another norm.
- **„Ohne Entwurf" is one word on every list:** no Ministerialentwurf in the
  Bund, no draft in Salzburg's register. „Ohne Ministerialentwurf" is false
  for a Land, „Ohne Begutachtung" false for a law with an
  Ausschussbegutachtung; the precise claim stays on the row. A Land that
  cannot answer it is named above the rows. A Ministerium does not apply under
  it, since its rows carry none; a topic does (`coherentFilters`).
- **„Ohne zugeordneten Entwurf" claims nothing about a Begutachtung.** It
  takes the Länder's laws to which no draft of the register is joined, as far
  as the register reaches back (`viewAdmitsLandLaw`), and is therefore a value
  of its own.
- **Under „Ohne Entwurf" stands every Antrag no draft names, in every state**
  (maintainer; `antragStandsIn`): „Entwurf" asks of every row whether its text
  goes back to a draft in Begutachtung. One that became a law follows its
  law's class. Any other stands only where the drafts prove that none names it
  (the route table covers the period, the chains are there, the live match is
  finished); otherwise only the laws stand and a gap sentence says why
  (`antragOhneGapDe`).
- **„Eingebracht von": Ministerien, Klubs, Ausschüsse** (maintainer;
  `kindsAdmit`). „Ministerien" holds what comes from the government's side:
  every Ministerialentwurf and RIS draft, whatever became of it, a
  Regierungsvorlage without a draft, a law that came as one, a treaty. „Klubs"
  holds what is or came as an Initiativantrag, „Ausschüsse" what is or came as
  a committee's own motion. A draft whose text came as a motion stands under
  both kinds; a Gesetzesantrag des Bundesrates only with nothing ticked. For
  the Länder the first kind reads „Landesregierung"; the address keeps
  `wer=ministerien`.
- **A Ministerium and a set of Klubs are values of their kind.** Each narrows
  its own kind alone, and the list is the union of the ticked kinds.
  `ministry=` or `eingebracht=` without its kind ticks the kind
  (`withImpliedKinds`), so old links keep their rows. Beside „Klubs" or
  „Ausschüsse" the drafts are asked for without the Ministerium and narrowed
  on the page; the endpoint would lose a draft of another ministry whose text
  came as a motion (`listRequestsOf`).
- **A motion's row names who brought it in as Parliament records it**
  (maintainer; `shared/utils/draftList/movers.ts`): an Initiativantrag the
  Klubs list 101 appends to its Betreff, a committee's motion its committee
  and never a Klub, since Parliament records none for it. A law or draft that
  came as one says the same. Where the record names no committee the row says
  „einem Ausschuss" or nothing, never a guess.
- **The Klub select offers every recorded set of Klubs by name, never by size,
  and shows no counts** (maintainer; `moverSelectFor`). Counts side by side
  would be a figure per Klub without an official yardstick (`framing.md`). A
  set takes exactly the Anträge recorded with it, no part of it and none with
  further Klubs. Anträge whose Betreff names no Klub have an option of their
  own.
- **„Offene Anträge" on `/bund` names no government and selects by none**
  (maintainer; `openMotionsPreview`): it holds every open Initiativantrag and
  every open committee's motion (`framing.md`, „A Klub is named where the
  source names it").
- **A draft stands under „Klubs" by an inferred fact, the only one the list
  filters on** (`antragRouteCitation`, `motionPath.ts`), so its row states the
  route itself. The committee's route is matched for the running period only.
- **On the Länder's lists „Klubs" goes by the route RIS names or by the motion
  a law came as** (`LAND_ROUTE_IN_RIS`, `landLawFacetsOf`). Laws for which
  neither is known stand under no kind and are counted in one „Nicht im
  Monitor" sentence (`routeUnknownNoteDe`). Under „Mit Entwurf" „Klubs" is
  disabled: whether a Land draft's text came as an Antrag is not read.

## „Gesetzestext seit der Einbringung"

- **A decided or promulgated motion's row says what became of its text after
  it was moved** (maintainer; `shared/utils/antragAfterMoving.ts`). The text
  as moved is held against the latest there is (Kundmachung, else
  Plenarfassung, else Ausschussfassung) by `getRootLawDiff`, the function
  behind the comparison on the motion's page, never a copy. An Antrag decided
  without a changed text and not yet promulgated says nothing about its text
  (`framing.md`, „Text unverändert beschlossen").
- **The row counts the new units apart and names an added law.** The arrow is
  a net: units in and out cancel (6 → 6 with 6 new and 4 dropped), and an
  added law's units are not compared, so a text that grew could read as
  shrinking. No mark and no colour, and nothing on who moved the new units:
  the committee's report names persons, not Klubs. „Trägerrakete" is never our
  label; the „Methode" quotes it as Parliament's word, with its source.
- **The select sets no threshold, and nothing is ordered by these counts**
  (maintainer; `shared/utils/draftList/afterMoving.ts`). „Mit neuen
  Bestimmungen" is one new unit or more: no official body set a yardstick, and
  the count cannot tell a rule from a technicality (figures below).
  „Unverändert" stands beside it, so that standstill is as findable as change.
  Motions no value can place are counted, each with its lead word. `/bund`
  links the one value „mit neuen Bestimmungen" (maintainer): the list behind
  it offers the others in the same select.
- **The past stands in a committed file, what was decided since is counted
  live** (maintainer; `pnpm corpus:antrag-fuellung -- --gp <GP> --write`,
  `shared/data/antrag-nach-einbringung.json`, `antragAfterMovingLive.ts`). A
  cold period is some 500 requests (GP XXVIII) to 2,935 (XXVII), too many for
  one view; both ways measure with `measureAfterMoving`. Only the server reads
  the file: imported by a page, its 130 KB went to every browser for one
  sentence (`AFTER_MOVING_PERIODS` is the browser's copy of its periods).
- **No count stands where a source failed or the Kundmachung is not linked
  yet** (`liveFactOf`). A count that stops at the Plenarfassung of a
  promulgated law is wrong, and „no later text" would be untrue of a law; both
  are gaps, asked again after five minutes.

## The Landtage's motions

- **A Landtag's Initiativantrag is a row of the Länder lists, in every state,
  where it carries a draft law; one that became a law is its law's row**
  (maintainer; `landAntragStandsIn`,
  `shared/utils/draftList/landAntraege.ts`). It stands under „Klubs" even
  where the register names only deputies, since the kind is the route, and
  names the Klubs the register names, never a deputy (`legal.md`). It carries
  no EU fact, so it steps back under „Setzt EU-Recht um".
- **No Landtag motion stands under „Stellungnahme möglich":** no Landtag takes
  Stellungnahmen on a motion as the Nationalrat does under § 23b GOG-NR. Where
  a committee may send one into Begutachtung (Burgenland, Kärnten,
  Oberösterreich, Steiermark), the Land's list then holds it as a draft.
- **Under „Ohne Entwurf" and „Ohne zugeordneten Entwurf" stand only the
  motions that became a law.** Whether a Land's draft stood behind any other
  is not read, and one sentence says so (`landAntragOhneGapDe`).
- **A motion is tied to its law by a number, never by title**
  (`server/utils/laender/antraege/join.ts`): the motion RIS's route names, the
  one motion carrying a key the route names (two carrying it tie neither), or
  the Landesgesetzblatt the register names, and only to a law RIS holds.
- **Each Land whose motions are missing is named once, with its reason**
  (`landAntraegeGapNotesDe`). Which registers are read is decided in
  `shared/utils/closedSources.ts`. A state word the reader does not know is
  shown verbatim, never interpreted. RIS's index of Landesgesetzblätter not
  read is a gap of its own, never a silent empty join.

## The span select

- **The list filters by a span of days; the Bund's Gesetzgebungsperiode only
  names it** (`gpWindow`). The Länder have periods of their own, so a Land's
  draft falls into the span in which its Begutachtung began, both ends
  inclusive.
- **Which spans are offered follows the page**
  (`shared/utils/periodCalendar.ts`): the Bund's periods on its list; a Land's
  own Landtag periods on that Land's, then the Bund's spans its calendar does
  not reach; on `/laender/alle` the Bund's spans by their dates alone. A
  period selector per Land there would be ten controls for one question. A
  value the page does not offer falls to the running span.
- **A date enters the Landtage's calendar only with two agreeing sources**
  (`docs/research/landtagsperioden.md`). For a Land without verified periods
  the dates alone are the permanent behaviour, no stub.
- **A span of the reader's own is one more value of the same select**
  („Eigener Zeitraum", `customSpanOf`, `von=`, `bis=`). While it is set no
  `gp` or `landtag` stands beside it: two controls on one axis would intersect
  into an empty list that reads as a finding. A row falls in by the day the
  order dates it by (`rowDay`); a row without a day falls in none. No day
  after today.
- **A span over a Periodenwechsel shows its later part and links the earlier
  one** („Nicht im Monitor", `spanCutParts`). Uniting periods would make every
  list endpoint answer for several at once.

## Topics

- **A Ministerialentwurf's topic is Parliament's tag, and it has three
  states** (`shared/utils/topics.ts`): unknown (no `topics` on the row), not
  tagged yet (`[]`), or the labels. Unknown is never shown or counted as „Noch
  ohne Thema" and matches no topic. The tag comes days after the draft (171/ME
  had none after 13 days, 23.12.2026), so the newest drafts are often
  untagged.
- **Under a topic stand the Ministerialentwürfe, the open Vorlagen and the
  Initiativanträge** (maintainer; `topicsOfListCell`, `TOPIC_SCOPE_DE`). The
  latter two carry their topics in list 101, which is read anyway.
  Verordnungsentwürfe, the Länder's drafts, treaties and laws without a draft
  have none here, and one „Nicht im Monitor" sentence says so wherever the
  view would hold them. An Antrag a draft's row names stays out under every
  topic.
- **Where the topics are not at hand the filter is not applied, and a sentence
  says so** (`topicsAvailable`). Single rows whose topic is unknown match none
  and are counted in a note, never dropped in silence.
- **An untagged draft stays reachable:** the menu ends with „Noch ohne Thema"
  (`thema=ohne`), and unless it is chosen a sentence counts the untagged rows
  and links them. There is no select-all: every topic ticked is not the same
  as none, it drops the untagged drafts.
- **The choice of topics is never stored,** in no cookie and no browser
  storage: by default it would hide the newest drafts and every
  Verordnungsentwurf.
- **Topics stand in the order of their labels, never by their numbers**
  (`TopicChoiceLinks`, `stellungTopicsOf`). An order by size is an editorial
  choice and hides the small topics a reader with a niche concern looks for.
  On `/bund` each number equals the list its chip opens, and none stands while
  a source is on its way.

## Search

- **The list search finds a row by what the row prints**
  (`shared/utils/searchHaystack.ts`), on the page and in the endpoints by one
  predicate per row kind, without a request per term. The ministry's code is
  searched, its name is not: the name carries the whole portfolio and matched
  rows that did not show why.
- **The full text searches the period in view: its Begutachtungen, open and
  closed, and its Regierungsvorlagen** (maintainer; `begutSearchService.ts`,
  `regvSearchService.ts`). RIS does the searching, so a law whose words stand
  only in its Erläuterungen is found. Initiativanträge and committees' motions
  are not in RIS; their Begründung stays unsearched. It does not run under a
  span of the reader's own, a set of Klubs, „Setzt EU-Recht um" or a view none
  of its hits can belong to; the page then says that only the titles were
  searched (`fullTextAppliesTo`).
- **Full-text hits are never pooled with the list's rows**
  (`useFullTextSearch`): another rule, another set, another price. A hit whose
  row the list shows lends that row its passage; the others stand in a box of
  their own, cut by the list's own predicates and never by a second set of
  rules (`app/utils/fullTextHits.ts`). A hit only in a ministry's name is
  labelled and sorted last, not deleted.
- **A Regierungsvorlage in RIS is joined to its page by exact long title
  only** (`regvJoin.ts`): RIS gives it no d.B. number, and its `Kurztitel` is
  only sometimes the short name. What joins to no page, could not be searched
  or was cut is said (`FullTextGapNotes`), and „kommt nicht vor" stands only
  where every part was searched (`fullTextComplete`).
- **RIS pages the Begutachtungen unstably within one Frist day:** a record
  sent twice marks a day on which another was skipped, and that day is asked
  again (`begutCollector`).
- **The site search answers per list, by level, with no total and no ranking
  across lists** (`SEARCH_GROUPS`). Each group's rows come from its list's own
  code; a count that differs from the list behind its link is a defect. A list
  that could not be read says so and never stands among „Nichts gefunden".
- **The search term is never stored,** and result pages are `noindex`. The
  page offers no example terms: choosing them is an editorial act, and a term
  that stops matching leads to an empty answer.

## The homepage, the previews and the subscriptions

- **The homepage is search first: the search, a tile per level, one quiet
  line** (maintainer; `app/utils/home.ts`). It holds no list and no topics;
  those stand on the levels' pages and lists. A tile keeps only its count in
  the payload (`useLateFetch` with `transform`).
- **The homepage's door to `/vision` is hidden for now** (maintainer;
  `HOME_VISION_SHOWN`): the page is public and is shown to people by its
  address first. Its entry under „Was sich geändert hat" comes with the door.
  The door carries no tally of how far the Länder are, which would rank them;
  a Land that has committed to the goal in public can be named there.
- **A preview shows the first rows of the list its link opens, by that list's
  own steps** (`app/utils/levelPages.ts`), and says „keine" only when no
  source is missing. „Zuletzt Gesetz geworden" on `/bund` is every new law,
  whichever way it came (maintainer; `bundEnactedPreview`), in the
  Bundesgesetzblatt's own order, so which law shows is never a judgement.
- **The feed follows a list's filters, the calendar does not** (maintainer;
  `SubscribeLinks`, `feedOffer.ts`). So the calendar's line opens with „Alle
  Fristen" as soon as a filter stands that the calendar does not follow. A
  closed span has no feed, which is no gap and gets no lead word.
- **`/abonnieren` offers the ministries that sent a draft within the last
  twelve months** (`subscribeMinistries.ts`): a period's list still names the
  ministries of the government before, whose feeds stay empty. A ministry has
  one feed, the Bund's list filtered to it; `/feed.xml?ressort=` goes on
  answering for its subscribers, and no page offers it.
- **Parliament's open items have two feeds, by what an item is, never by its
  station** (`VORLAGEN_FEED_PARTS`). Split by station, a Vorlage the plenary
  has debated would arrive in the other feed as new. They have no calendar,
  since no Frist is published.

## Measured figures

| What | Figure | Day and source |
|---|---|---|
| Klubs in list 101's Betreff against the records' „Eingebracht von" | same set on 183 of 183 Anträge (GP XXVIII), 895 of 895 (XXVII) | 17.12.2026, records cached 14.11.2026; `clubsOfBetreff`, `moverClubsOf` |
| Topics in list 101 against the items' own records | 574 of 577 the same, three with more labels in the list | 15.12.2026; `topicsOfListCell` |
| Regierungsvorlagen in RIS joined to a page, GP XXVIII | 186 of 198; six of the others are Verordnungen of the Bundesregierung, which have none | 10.12.2026; `regvJoin.ts` |
| New units read by hand, GP XXVIII | of 18 Anträge with five or more, about 15 are mostly new rules; of five with one or two, three insert a rule; 14/A's 188 are one pay rise | 18.12.2026; the counts per period are in the committed file |

## Rejected alternatives

- **One select for kind of norm, draft and route.** „Initiativantrag" stood in
  three options with three row sets, and the combinations without an option
  could not be chosen.
- **„Ministerium" and Klubs as two selects that narrow or block each other.**
  Together they were true of 7 of 675 rows, and dashed controls stood between
  two filters that each make sense alone. A single choice of kind cannot show
  Klubs and Ausschüsse together.
- **The route's words as tick boxes** („Regierungsvorlage",
  „Initiativantrag"). They repeat the station tab's name for another thing,
  and a draft in Begutachtung has not been brought in as anything yet.
- **Lists on the homepage,** as chapters by level, as one grid or as the first
  row per level. The chapters named each level twice on a page some 9,000 px
  tall on a phone, the grid read as a list of links, and the single row pulled
  the click to one draft instead of the level's lists.
- **Topics as an always-open line of chips.** On a phone 21 chips took
  fourteen lines above the first draft.
- **A table of the nine Länder at the top of `/laender`.** It showed them
  twice on one page and made one list read as nine.
- **An own full-text index, or the full text over all periods.** RIS indexes
  the texts, a copy means operating it, and its archive is linked. **Caching
  results by search term:** unbounded keys in a RAM cache; the documents are
  cached instead.
- **A choice of scope beside the search field, or results in a dropdown.** The
  first asks for the site's object types before the reader knows them; the
  second has no address, no room for gaps and nothing without JavaScript.
- **A list of its own for drafts without a Gegenstand, a list „Neu", or an
  order A–Z.** One list with separate counts; a third of the titles start with
  „Änderung" or „Verordnung"; the „Neu" mark and the feed cover it.
- **Truncating titles.** Official titles carry the distinguishing part at the
  end.
- **Paging a draft's Stellungnahmen out of the HTML.** Every organisation's
  name stays in it, so that an organisation can find itself
  (`StatementsPanel`). The lists of drafts are cut on purpose
  (`usePagedList`): in full one was 1.24 MB of HTML.
- **A fold with the subscriptions on every page, or a builder that asks for
  sources first.** The fold read as „Weiterlesen" and hides the filtered feed
  at the moment a reader has filtered; the list itself is the builder.
- **For now: a page `/ressorts` and a view per organisation.** Filters by
  outcome, a share image per page and base rates wait for funding.
