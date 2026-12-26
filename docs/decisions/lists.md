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

The levels' own pages (`/eu`, `/bund`, `/laender`), the lists
(`/bund/entwuerfe`, `/laender/alle` and a list per Land, `/bund/anliegen`), their
filters and spans, the homepage and the site search. What an entry holds, and the other areas:
`docs/decisions.md`. How a list loads and what its notes say:
`docs/decisions/ui.md`.

## The lists and the homepage

- **One list of drafts per level; the page is the source** (maintainer,
  10.12.2026; `DraftListView` with the props `bund` and `laender`, the
  addresses in `shared/utils/levelPaths.ts`): `/bund/entwuerfe` the
  Bund's drafts and laws, `/laender/alle` all the Länder's drafts,
  `/laender/<slug>` one Land's (`landListPath`; an unknown slug is a 404,
  and no Land's slug is `alle`). Each stands one step below its level's
  own page (next entry but one) and carries a back link to it. No source chips on any list, and no list reads the reader's
  choice of sources. Each list's head holds only what applies to all its
  rows: the Bund's has every control; a Länder list has no „Themen" and no
  „Ministerium" (not rendered; the mixed list drew them dashed with a
  reason), no full text (RIS's, the Bund's running Begutachtungen), and a
  typed term says that the Länder's documents are not searched. A list
  that holds only Länder draws no column „Stellungnahmen" and offers no
  order by it (`listSortKeys`, maintainer, 10.12.2026): no Land states
  how many arrive, so every row said „nicht gezählt" under a header that
  asked „wie viele", 494 times on the list of all nine, in a column that
  could be sorted. The fact is said once, as the page's closing line
  („Nicht veröffentlicht: wie viele Stellungnahmen zu einem Entwurf
  eingehen. Kein Land zählt sie öffentlich.", `LAENDER_COUNT_GAP_DE`; on
  `/laender` inside the sentence about the ranking it has not), and an old
  link with `?sort=stellungnahmen` opens by Frist. The same on the level
  page's two boxes and in a Bund draft's block „Ausführung durch die
  Länder"; a list that mixes Bund and Länder (an EU act's drafts) keeps
  the column, where a Land's row says „nicht gezählt". The Stellungnahmen
  a Land does publish stand on the draft's page. A filter
  that does not exist on a level's list is dropped from a link that carries
  it, never applied hidden (`dropBundOnly`). The parliament tab reads
  „Parlament" on the Bund's list and „Landtag" on the Länder's
  (`draftStationLabel`, `listLevelOf`); only a list that held both would
  keep „Parlament / Landtag". The last tab names the level's gazette the
  same way, „Bundesgesetzblatt" or „Landesgesetzblatt" (`GAZETTE_NAME`,
  maintainer, 10.12.2026), and so do a row's pill („Neu:
  Landesgesetzblatt", `stationNewLabel`) and the level pages' link to the
  tab („Alle Entwürfe im Bundesgesetzblatt →"); only a list of both levels
  would keep „Kundgemacht", the word the tab had while the one list held
  both. The names are the ones `/wege` heads its columns with, read from
  the same constants, so a tab, a pill and that table cannot name one
  station differently. A row's grey state stays „Kundgemacht" with its
  citation („Kundgemacht · LGBl. Nr. 103/2026"): there the word is the
  step that happened, and the number names the gazette. The Methode shows each sentence only on a
  list it is true of. Why: on the one list of Bund and Länder (`/entwuerfe`
  until 10.12.2026) „Ministerium", „Themen", the period names and most of
  „Art" were the Bund's, „Zeitraum" had three modes depending on the
  sources, eight of the roughly 27 sentences that can stand above the rows
  spoke only about Länder, and the Länder were off by default: on
  10.12.2026 it showed 14 open Bund drafts, and 25 open Länder drafts
  stood behind „Länder: keine", a default from before the Länder were
  read. An old link that names sources (`?quellen=`) is sent on from
  `/bund/entwuerfe`, where `/entwuerfe` answers 301, to the level it names (`listPathOfSources`: the Bund's list
  wherever the Bund is among them or the value names no source, one Land's
  list for exactly one Land, the Länder's for several); the lists' filter
  addresses neither write nor keep the parameter.
- **The Länder's drafts are one list; the Land is a choice at its head**
  (maintainer, 10.12.2026; `LandChoice`, `landChoiceLinks` in
  `app/utils/landChoice.ts`), as „Ministerium" is on the Bund's. On
  `/laender/alle` and on every Land's list it stands at the same place, under
  the page's header and directly above the list it changes: „Alle
  Länder" and the nine Länder in `LAND_CODES` order, as links in a
  labelled `nav`, the current one with `aria-current="page"`. Links, not
  a select or buttons, because each choice is a page: a Land keeps its
  list at `/laender/<slug>`, since only a one-Land list can offer the
  Land's own Landtag periods in „Zeitraum", and an address per Land can
  be handed to someone in that Land. They are drawn as chips, the look
  of the lists' other choices (`ToggleChip`): an outline, the current
  Land with the ticked chip's ink ring on its tinted ground and without
  the box, since one Land is chosen and not several (selection is ink).
  First built as an underlined row in the header's grammar and redrawn
  the same day: ten names do not fit one line at 1,280 px, a wrapped row
  of tabs reads as broken, and it stood as a third row of tabs between
  the header's and the list's stations. „Alle Länder" leads to
  `/laender/alle`; the back link above the title leads to the Länder's
  own page, as on every list of a level (10.12.2026). A link keeps what the
  reader narrowed (status,
  station, „Art", the search, the order) and leaves the span behind
  (`SPAN_CLEARED` patched into the filters' `urlQueryWith`, handed to the
  head slot as `carried`): a Bund period, a Land's Landtag period and a
  span of dates belong to the calendar of the list they were chosen on.
  Both pages show the list under the hidden „Ergebnisse", as `/bund/entwuerfe`.
  Each link shows how many of its Land's drafts are in Begutachtung now,
  „Alle Länder" their sum, from the homepage's request (`/api/laender`
  without parameters, late through `useLateFetch`), so the choice and
  the homepage count one set; one line under the choice says what the
  numbers count, and each link's name says it to a screen reader
  („Salzburg, 5 Entwürfe in Begutachtung"). Under that line, on every
  page, the Länder whose running drafts the monitor does not hold in
  full, as „Nicht vollständig gezählt: …" (`LandCoverageNote` with its
  own opening words): the note is about the numbers, and „in dieser
  Liste" would be read as the list right below. A number stands only once
  the request answered; while it is on its way, or where it failed as a
  whole, no link carries one and the line under the choice says what
  happened (`LaenderFailedNote`). A Land that was not read carries no
  number, never a zero: its link's name says its source's state with the
  lead word, and a gap sentence under the choice names it with the way to
  the Land's own list. „Alle Länder" then sums the Länder that answered,
  as the homepage's total does. Measured 10.12.2026, with the table that stood
  here before: the homepage's count (25), the sum of the nine Länder (25)
  and the rows of `/laender/alle?status=open&station=begutachtung` (25) agree.
- **Each level's address is its own page; the lists stand one step
  below** (maintainer, 10.12.2026; `BUND_PATH`, `EU_PATH`, `LAENDER_PATH`
  and the lists' constants in `shared/utils/levelPaths.ts`; the page's
  rule in `docs/decisions/ui.md`, „Each level has a page of its own").
  `/bund` names „Entwürfe" (with the door „Stellung nehmen im
  Parlament" under its box) and „Anliegen", then „Zuletzt
  Gesetz geworden" and „Wo am meisten mitgeredet wurde"; `/eu`
  „EU-Recht in Österreich", „Vorhaben" and „Anliegen";
  `/laender` the choice „Land" in its head, its drafts and „Zuletzt Gesetz geworden"; each
  with its three rows and the link to the list;
  every link to a list, with or without a filter, is built from the
  list's constant, and only the header leads to the level's page. A
  filter query on a level's page is ignored: `/bund`, `/eu` and
  `/laender` were lists for some hours of the same day and never live, so
  nothing redirects from them. The live addresses answer 301 to their lists in one hop
  (`successorPath`): `/entwuerfe`, `/begutachtungen` and `/weitere-entwuerfe` (with its
  `norm=verordnung`) to `/bund/entwuerfe`, `/anliegen` to `/bund/anliegen`,
  `/eu-recht/wege` to `/wege`. `/eu-recht#eu-fenster` and
  `#eu-buergerinitiativen`, the two lists „EU-Recht in Österreich" held
  until that day, are sent on by the page itself once mounted (a fragment
  never reaches the server). A list keeps its page-view class at its new
  address (`entwuerfe`, `entwuerfe-laender`, `eu-vorhaben`); the levels'
  pages have one each.
- **The Länder's own page: the choice „Land" in its head, then the open
  drafts of all nine and their newest laws** (maintainer, 10.12.2026;
  `app/pages/laender/index.vue`, `LandChoiceLinks`). The choice is the
  chips of the Länder's lists, at the place they have there, so a reader
  who chooses Salzburg lands on a page with the same chips in the same
  place; no chip is marked, since the page is none of the ten
  (`landChoiceLinks`, `overview`), and „Alle Länder" leads to the list of
  all nine. Under the chips, once: what the numbers count, the Länder not
  counted in full, each Land that could not be read with the way to
  its own list, and the running entries a Land's list names without the
  Landtag's number (`laender.md`, „An entry a Land's list names without
  the number …"). The preview does not repeat that at its box: the three
  open drafts that end next, the number in the heading's link only once
  the Länder answered (`laenderOpenCountOf`, `laenderOpenTotal`, the
  homepage's tile's number), and the box's own states. One request for
  both, `/api/laender` without parameters, under the page's key and with
  the choice's budget (`LAND_CHOICE_BUDGET_MS`), so the chips' numbers
  and the rows cannot disagree. For a few hours of the same day the
  choice stood here as „Nach Land", a row per Land (`DoorRow`) with „N
  offen", under the preview: the same choice in two shapes on
  neighbouring pages, and the table of nine Länder back in another form
  (under „Rejected alternatives"). The chips are not drawn inside each
  list's box, where the old homepage had them: there they narrowed the
  box in place, which needs a remembered choice (the cookie that went
  that day), and each Land has a page of its own now, which shows more
  than a narrowed preview could. What that gives up: several Länder
  chosen at once.
- **An open Vorlage or motion without a draft stands under the tab of its
  own station** (16.11.2026, `OpenVorlage.station`, `stationFor` on list
  101's status), as a draft's row does: „Regierungsvorlage" while the
  Nationalrat has it, „Parlament" once it is decided, at the Bundesrat or
  sent back to committee. A motion (Ausschussantrag, Gesetzesantrag des
  Bundesrates, Initiativantrag) stands under „Parlament" from its Einlangen,
  as `/wege` draws its path („entfällt" at the Regierungsvorlage): the tab
  „Regierungsvorlage" holds the government's Vorlagen only
  (`openVorlageStationOf` by the kind, `antragStationOf`).
- **The strip selects one station at most, and the address names one**
  (`parseStations`, 16.11.2026, maintainer's decision): no control of the
  page can produce two at once, so a link may not either. So the
  Parliament's stations of „Stellung nehmen" on `/bund` are two lists
  (11.12.2026, maintainer's decision), the first rows of „Regierungsvorlage" and of
  „Parlament" under „Stellungnahme möglich", each linking its tab alone
  (`parlamentTabPreview`, by the list's own steps). Since 18.12.2026
  (maintainer's decision) „Parlament" previews the Vorlagen the Nationalrat
  has already debated: the tab narrowed to „Eingebracht von: Ministerien"
  (`status=open&station=parlament&wer=ministerien`,
  `PARLAMENT_TAB_VIEW`, „Alle Vorlagen unter „Parlament“"), because its three
  rows were the same Anträge the block „Offene Anträge" below shows; the
  motions stand there. Measured that day: 26 Gesetzesentwürfe under the
  narrowed link, 1 Ausschussantrag and 103 Initiativanträge under „Offene
  Anträge", together the 130 open rows of the tab, none in neither. Until then one door row, „Derzeit möglich",
  opened „Parlament" alone (118 rows, 107 of them Initiativanträge), and
  the 34 under „Regierungsvorlage" stood behind the list's pointer to the
  other tab. Neither link carries a number: the
  list's count line splits the set by kind. **The list itself points to
  no other tab** (maintainer, 11.12.2026): from 16.11.2026 each of the two
  Parliament tabs under „Stellungnahme möglich" named the other with its
  rows („118 weitere unter „Parlament“ →", „Landtag" on a Länder list),
  a patch for the one door that opened a single tab. It went once
  `/bund` linked each tab and the tab „Alle" under the filter: the strip
  names the other tab right above the rows, no other filter points past
  its own choice, and its count cost a second request for the
  Ministerialentwürfe.
- **A row in a gazette names the Kundmachung's day under its citation**
  (maintainer, 18.12.2026; `promulgatedState`, `EntryState.day`):
  „Kundgemacht", „LGBl. Nr. 103/2026", „12.11.2026", the day always on a
  line of its own and without a dot, on every row that reached a gazette
  (a Land's draft keeps its source's label for the step). The newest laws
  are ordered by that day, and the row did not show it; every other closed
  state is dated by its own step. Without a day read the citation stands
  alone, and without a number the day does.
- **A station's tab orders its closed rows by the day they reached it**
  (maintainer, 18.12.2026; `compareRowsAtStation`, `rowStationDay` in
  `shared/utils/draftOrder.ts`): under „Bundesgesetzblatt" and
  „Landesgesetzblatt" the Kundmachung's issue day, under „Parlament" and
  „Landtag" the Beschluss, under „Regierungsvorlage" the Vorlage's day;
  an open Vorlage or Antrag by its Einlangen, the day its row shows
  („zur Vorlage seit …"), since list 101 carries no day of its Beschluss;
  a row its source does not date there (a Vorlage sent back to committee,
  a day not read) keeps its place by the Frist, and an open row stands
  first by its Frist, as everywhere. The day a draft reached its station
  is the one its „Neu" mark reads (`chainStationDate`), so mark and order
  agree. Until then the order, „Nach Frist", put a draft in the
  Bundesgesetzblatt by its Fristende beside a law by its Kundmachung: once
  the rows showed the day, 17.12. stood below 24.11. „Alle" and
  „Begutachtung" keep the Frist order: there the rows stand at different
  stations, and the day of the furthest step would lift the drafts that
  went furthest, an order by outcome (`framing.md`). The sort is named
  „Nach Stand" since (maintainer, the same day), the column's word: „Nach
  Frist" was untrue of a station's tab. Its value in the address stays
  `sort=frist`, so a shared link keeps its order.
- **A running Begutachtungsfrist keeps a draft under „Begutachtung"**
  (maintainer, 11.12.2026, `atStation` in
  `server/utils/parliament/draftList.ts`): a row stands at the furthest
  station its chain reached, and while its Frist runs at the Begutachtung
  as well. The government can table the Regierungsvorlage before the Frist
  ends (170/ME, 824 d.B. on 09.12.2026, Frist to 08.01.2027); the draft
  then left „in Begutachtung" while `/bund` and the homepage counted it
  open, 15 against the list's 14. Dropping the station from the count's
  link instead was measured and rejected: `status=open` alone holds 166
  rows, every Vorlage and motion in Parliament among them.
- **Between the open window and the law, rows without a draft are named,
  not dropped** (`withoutDraftGapDe`, 16.11.2026). A Regierungsvorlage
  without a draft and a Gesetzesantrag aus dem Bundesrat are no row of
  any source there (beschlossen, abgelehnt, verfallen); on the Bund's
  list, under „Regierungsvorlage" and „Parlament" without „Stellungnahme
  möglich" one „Nicht im Monitor" sentence names them in one line. The
  states it means and where the motions stand are the list's „Methode"
  (`MethodEntwurfsliste`). An Ausschussantrag was among them until
  22.12.2026 (next entry).
- **A committee's motion is a row in every state, as an Initiativantrag
  is** (maintainer's decision, 22.12.2026; `/api/antraege`,
  `committeeMotionsOf`, `AntragRow.kind`). Until that day it was a row
  only while a Stellungnahme was possible (the second round) and once its
  law was kundgemacht (as that law's row), and nowhere in between; the
  block „Im Nationalrat beschlossen, noch nicht kundgemacht" on `/bund`
  held Initiativanträge alone and did not say so, under a heading that
  read as every law in that state. Measured that day, GP XXVIII: 23
  committee's motions in list 101, 17 promulgated (RIS names each as the
  Ausschussbericht of its law, `pickBgblIForItem` with `committeeMotion`, `committeeMotionsOfRecord`), 5 decided
  and not yet kundgemacht (745, 755, 760, 817 and 822 d.B.), 1 sent back
  to its committee and open (365 d.B.); list 101's third-reading column
  (`ItemRow.voteCarried`) is filled for them as for an Antrag. The rows
  are the Initiativanträge' in shape: the state by `classifyAntrag`, the
  route „Ausschüsse" (`antragRowsOf(v, kind)`), the committee as mover
  („eingebracht vom …ausschuss", `antragMoversDe`), the law joined as an
  Antrag's (`joinAntragLaws`, keys `ausschussantrag-<GP>-<n>`, so 745 d.B.
  and 745/A never meet), the 17 promulgated ones as the motion's row
  with its law's class instead of a bare law row. An open one stays the
  second round's row, which carries its count and its Ausschussbegutachtung;
  the answer leaves it out, and the list drops one whose record was not
  read where the second round lists it (`antraegeAtStations`, `open`). Its
  Stellungnahmen are not counted on the row (`unasked`, as on the law row
  before): the period's read is `ITYP A`, and one per motion was not
  worth its requests yet. The alternative, only the decided ones as rows
  of their own and the laws left as law rows, was offered and not taken:
  two row shapes for one kind of motion, and the line „Gesetzestext seit
  der Einbringung" in two places.
- **The homepage is search first: a tile per level, the door to the vision
  and one quiet line** (maintainer, 11.12.2026, variant „H", the door since
  23.12.2026; `app/pages/index.vue`,
  `app/utils/home.ts`). Top down, in one centred column and nothing else:
  the h1 in two lines, one element („Wo Sie bei Gesetzen mitreden können",
  smaller under it „Und was daraus wird", no full stop), so a screen
  reader and a search engine read one sentence; one lede sentence on who
  may take part; the search, at the height and with the corners of every
  field of the site (below `sm` its button the search's sign alone, named
  „Suchen"; a pill was tried the same day and dropped),
  and under it, visible and centred, „Kalender und Feeds abonnieren"
  (`SubscribeLinks`, a link to `/abonnieren` since 11.12.2026, see
  below); a tile per level, EU,
  Bund, Länder in the header's order, three columns from `md`; under them
  what the monitor aims at, a door to `/vision` (next entry); under that
  one quiet line, „Wege der Gesetzgebung" (the name the levels' pages link
  `/wege` with) and „Begutachtung im Bund in Zahlen" (`/zahlen`; „Daten" the
  first hours: of the six pages behind the header's „Daten" it is the one
  about the subject, not the tool, and the header keeps „Daten" one
  click away). The search was 56 px tall on the first day
  and the subscription at the page's end (variant „J", maintainer,
  11.12.2026): the search page has fewer than one view per twelve of the
  homepage's since counting began, the feed and the calendar some 12,000
  fetches, so the tiles carry the page and the subscription stays in
  sight. The head stays centred, the one page that is: its job is a
  choice, not reading, and its centred text is two lines and a sentence. A
  tile is one link: its name, an `h2` in the heading serif and link blue
  with an arrow, stretched over the tile (`::after`), so the sentence and
  the count lie under it and the link's name stays the level's. Under the
  name a sentence on the level page's parts; Bund and Länder open it with
  whom their laws bind, „Gesetze für ganz Österreich" and „Gesetze für ein
  Land" (maintainer, 15.12.2026: „Bund" alone tells a reader new to it
  nothing, and the country is named where a reader chooses; the country
  from `EU_MEMBER_STATE_NAME_DE`), and then name only the drafts, since
  the page shows its other parts. The description for search engines
  names the country too. At the foot what is open
  there now, as the lists' chip. From `md` the tiles share their rows
  (`subgrid`), so the three counts stand on one line whatever the
  sentences' length; a note (a Land not read, the RIS half) stands under
  its count. Labels and addresses come from the header's registry
  (`SITE_NAV`), never typed twice. Topics are not on the homepage: they
  live on the Bund list's filter and, as links, on `/bund` (below,
  „`/bund` links the open drafts' topics").
- **What the monitor aims at has a door on the homepage** (maintainer,
  23.12.2026; `HOME_VISION`). One link stretched over a sheet as a tile's,
  under the three levels: the page's name, and a sentence that says the aim
  and what is behind it. Not a fourth tile: the tiles are the levels and say
  what is open there now, so the door is set apart by a gap and a smaller
  name, and it counts nothing. No tally of how far the Länder are, which
  would rank them (`vision.md`); a Land that has committed to the goal in
  public can be named here. Not in the quiet line, where the background
  pages stand: a goal for the whole country should be met, not looked for.
  **Hidden for now** (maintainer, 24.12.2026; `HOME_VISION_SHOWN`): the page
  is public and in the list of `/daten`, and is shown to people by its
  address first. Its entry under „Was sich geändert hat" comes with the door.
- **A list says itself what it lacks** (23.12.2026; `landListGapsDe`,
  `oneLandGapsDe`, `listCoverageParts`). The list of one Land carries the
  sentence with its lead word at the box's head, two where the gap has two
  owners (Vorarlberg, 26.12.2026); a list of several names the
  Länder it does not hold in full, each a link to its own list. Until then
  both linked the Land's row on `/datenlage` (`vision.md`, „What a reader
  needs of it stands where the gap is met").
- **Subscriptions have a page; a list carries its own source's line**
  (maintainer, 11.12.2026; `/abonnieren`, `SubscribeLinks`,
  `app/utils/subscribe.ts`). `/abonnieren` holds every source's calendar
  and feed, links first, one row per source in four groups top down as a
  law goes (Bund, Ministerien, Parlament, Länder), each row with its
  anchor and its links in three columns of fixed width at the row's right
  end (`SubscribeRow`), and says at its end what each kind of link does;
  `/ueber#subscribe` points there.
  The ministries are those that sent a draft within the last twelve months
  (`shared/utils/subscribeMinistries.ts`): the period's list still names
  the ministries of the government before, whose feeds stay empty, and no
  list of current ministries is kept. A ministry has a calendar
  (`?ressort=`, one rule in `server/utils/ressortScope.ts`) and a feed,
  which since 22.12.2026 is the Bund's list filtered to it
  (`ministryFeedPathOf`; maintainer: one ministry, one feed, exactly the
  list). The Bund's list, a ministry chosen, carries its calendar in the
  calendar's line and its feed as the selection's link, one RSS link.
  `/feed.xml?ressort=` answers as before for those
  subscribed to it; no page offers it any more.
  Parliament's open items have two feeds, by what an item is, never by
  where it stands (`?quelle=parlament&art=regierungsvorlagen|antraege`,
  `VORLAGEN_FEED_PARTS`): split by `/bund`'s tabs, a Vorlage the plenary
  has debated would leave one feed and arrive in the other as new while
  its window runs on. Without `art` both, for its subscribers; the page
  no longer offers it. No calendar: no Frist is published. Rejected: a
  builder that chooses sources before it shows links. Since 22.12.2026
  the maintainer has decided that a feed may follow a list's filters: the
  list itself is that builder, its feed is exactly its rows
  (`/feed.xml?liste=…`, `docs/decisions/foundations.md`, „A list of
  drafts has a feed of exactly its rows"), so no second place chooses
  sources. The Bund's list and a Land's list carry two lines, by kind
  and not by source, nothing to open (22.12.2026, maintainer: with a line
  per source plus a ministry's and a selection's line, the head had grown
  to seven links in three lines). The calendar's line: „Fristen des Bundes
  abonnieren", „Fristen des Landes Burgenland abonnieren" (the title's
  words; „Fristen abonnieren" alone, over the Land chooser, could read as
  every Land or the chosen one), „Fristen dieses Ministeriums abonnieren"
  while a ministry is chosen (its name would break the line on a phone;
  the filter names it), then the two calendar links. With a filter set
  the line opens with „Alle" („Alle Fristen des Landes Salzburg
  abonnieren"): the calendar does not follow the filters, the feed below
  does, and a plain „Fristen abonnieren" over „Diese gefilterte Liste
  abonnieren" would read as a filtered calendar (maintainer, 22.12.2026;
  asked whether both lines should simply read „Fristen abonnieren" and
  „Gefilterte Liste abonnieren"). Not for a ministry alone: its calendar
  holds the drafts its feed does, so the line stays „Fristen dieses
  Ministeriums abonnieren"; with a second kind beside „Ministerien" or any
  other filter it says „Alle" again (`feedFiltersBeyondCalendar`). The feed's line is
  built the same way, a label and one link „RSS-Feed" (maintainer,
  22.12.2026), and follows the list: „Diese gefilterte Liste abonnieren"
  with filters set (`/feed.xml?liste=`, `listFeedOfferOf`; not „Auswahl",
  read as a choice still to make, nor „Ansicht", which would take in the
  order the feed does not keep), else the source's own feed („Entwürfe des
  Bundes abonnieren": the feed brings entries, the calendar deadlines; not
  „Diese Liste": measured 22.12.2026, the source's feed holds other
  entries in another order, and its subscribers keep it). A third, quiet
  line „Weitere Kalender und Feeds →" leads to the source's anchor on
  `/abonnieren`, „Kalender und Feeds abonnieren" („Fristen abonnieren"
  until 22.12.2026; maintainer: the feeds bring entries, not deadlines
  alone); a line of its own, since it belongs to neither kind, and visible
  like the others (a fold weighed a third time that day and left: the
  filtered list's feed belongs in sight when a reader has just filtered). The selection's feed only while the list's span runs
  to today (no period chosen, the running one, or a span of the reader's
  own without an end before today), since a closed span gains nothing
  new. Where it has ended, one plain sentence in the link's place, no
  gap's lead word: „Diese gefilterte Liste gibt es nicht als Feed: In einem
  abgeschlossenen Zeitraum kommt nichts Neues hinzu." (maintainer,
  22.12.2026: „Für einen abgeschlossenen Zeitraum gibt es keinen Feed"
  stood under a working RSS link and read as if that link had none). The
  order alone is no filter. The home page and `/laender/alle`, which show
  several sources, carry one blue link to the page, `/laender/alle`'s to
  its Länder's section (`#laender`; maintainer, 22.12.2026: from the
  Länder a reader expects the Länder); `/laender/alle` has no source feed,
  so under that link its feed line reads „Diese Liste abonnieren:
  RSS-Feed" without a filter and the filtered list's with one
  (maintainer, 22.12.2026). In the head,
  not under the count line, where subscribing stood until 02.10.2026
  (`DraftListView`). `/suche` offers none; `/abonnieren` says it in
  „Eine gefilterte Liste als Feed". Rejected: the fold of all eleven sources on every page (until
  11.12.2026). Its summary was black text behind a chevron and read as
  „Weiterlesen", not as something to do, and it opened onto 33 links with
  the page's own source sorted first. Rejected again on 22.12.2026: a
  fold of only the page's own links. It hides the selection's feed in the
  moment a reader has just filtered, and the trouble was the number of
  links, not that they showed.
- **A level's tile states the number its page states, by the same
  function** (`homeEuStatus`, `homeBundStatus`, `homeLaenderStatus`). The
  EU's is `fensterPreview`'s total, which „Alle N offenen Fristen" on `/eu`
  states; the Bund's is `bundOpenTotal`, „Alle N offenen Entwürfe" on
  `/bund`; the Länder's is `laenderOpenCountOf` with `laenderOpenTotal`,
  the same on `/laender`. So the two cannot drift. The rules are a door's
  (`app/utils/doors.ts`): the number only once its source answered, the
  door's loading words while it is on its way, its gap sentence after a
  failure (`doorFailedDe`), none in the level page's words. A part missing
  beside a number that still stands is said in the tile's notes, in the
  words the level's page says it with in its box's head: the RIS half
  („Gerade nicht abrufbar: die Verordnungsentwürfe aus dem RIS.", and then
  no „keine offen"), each Land not read. The answers come late
  (`useLateFetch`, key `home`) and keep only the count and its notes
  (`transform`), so the page's payload carries no list.
- **What became of the drafts stands on the levels' pages** (10.12.2026;
  until then „Was daraus wurde" on the homepage). `/bund` ends with
  „Zuletzt Gesetz geworden" and „Wo am meisten mitgeredet wurde"
  (`docs/decisions/ui.md`). „Zuletzt Gesetz geworden" is every new Bund
  law, whichever way it came (19.12.2026, maintainer's decision): the
  first three rows the Bund's list holds under „Bundesgesetzblatt" and
  „Gesetze" with nothing else chosen (`?station=bgbl&norm=gesetz`), built
  by the list's own steps (`bundEnactedPreview`): the Ministerialentwürfe
  at the station, the laws no draft's row holds (`/api/bundesgesetze`), and
  a law that came as an Initiativantrag as its Antrag's row with the law's
  class (`joinAntragLaws`), one row per item. Until then it showed only
  the Ministerialentwürfe whose law was promulgated
  (`/api/dashboard/enacted`, which `/laender` still reads for its period),
  and so left out every law without a draft: from an Initiativantrag,
  from a Regierungsvorlage without a draft, from a committee's motion —
  and even a draft whose text came as an Initiativantrag (123/ME →
  1162/A). The order stays the Bundesgesetzblatt's number, the newest
  first (`bgblOrderKey`), not the list's „Nach Stand": the sequence the
  Bundesgesetzblatt publishes in, so which law shows is never a
  judgement. Its rows wait for the drafts and the laws; a law that came
  as an Antrag turns into the Antrag's row in place, under the same key,
  when the Anträge arrive; a source that failed is one gap sentence
  beside the others' rows. Under the rows „Im Nationalrat beschlossen,
  noch nicht kundgemacht": the decided motions of the period
  (Initiativanträge, and committee's motions since 22.12.2026),
  each with its line „Gesetzestext seit der Einbringung", ordered by its
  Einlangen, because the answer carries no day of the decision. The
  first three, as every preview (maintainer, 19.12.2026), and no
  sentence under the heading: its link „Alle Anträge unter „Parlament“"
  is the Parliament stations' idiom, with no number, since all stand
  there among the open, rejected and withdrawn and no view of the list
  holds this set alone. A sentence naming the total and the tab was
  over-explaining (maintainer, 19.12.2026). Under its rows one more
  link, „Anträge, deren Gesetzestext seit der Einbringung neue
  Bestimmungen bekam →" (maintainer, 20.12.2026;
  `BUND_BLOCKS_DE.enacted.decided.newProvisions`): the list under
  „Eingebracht von: Klubs" and „mit neuen Bestimmungen"
  (`wer=klubs&nachher=neu`), every Antrag of the period, decided or
  promulgated, whose text gained a unit after it was moved. A set
  wider than the block's, so a link of its own under the rows and not
  the heading's, without a number, in the select's words. Not under
  „Offene Anträge": an open Antrag carries no such line, and that block
  is about taking part now. One value alone, and still in the balance
  of „Nachverfolgung" (`framing.md`; maintainer, 20.12.2026, in the
  branch's review): the link names a fact of the procedure in the
  comparison's own words, the list behind it offers „nur geändert" and
  „unverändert" in the same select, the rows above it show unchanged
  Anträge too, and finding an Antrag filled after it was moved is why
  the row's line exists. Only where the period's count exists
  (`afterMovingMeasured`): before the script has run for a new period
  the list behind it holds no row. Measured that day: 31 Anträge, GP
  XXVIII. The block is left out where there is none. Until 22.12.2026 it
  held Initiativanträge only, since a committee's motion was a row only
  while open or once promulgated; since then the decided committee's
  motions stand in it too, and both links tick „Klubs" and „Ausschüsse"
  (`wer=klubs&wer=ausschuesse`). The committee's motions' line comes from
  the same script's `--ausschuss` run, a run of its own in the file (each
  period holds one run per kind of motion with its own day,
  `AfterMovingPeriod`; the list's credit names the earliest day,
  `afterMovingMeasuredOf`), and measures only the Nationalrat's and
  the Bundesgesetzblatt's steps: the motion is the committee's text.
  It is a section of its own, no longer under „Was aus den
  Entwürfen wurde", since most of its rows are no draft's; that section
  went the same day, and „Wo am meisten mitgeredet wurde" is a section
  of its own (`ui.md`), the period's drafts by Stellungnahmen, each
  with what became of it (ordered by participation, never by outcome; the
  outcomes come late and a row whose Gegenstand was not read carries no
  chip). What changes after every plenary week stands above what spans the
  whole period (maintainer, 17.11.2026). Each block carries its own period
  and falls back to the one before on its own condition, said in its own
  sentence and spelled into its link only then (`isFallbackGp`,
  `bundEnactedHref`, `rankedHref`). The newest laws' link has no number,
  the ranking's states the period's Ministerialentwürfe, and the ranking
  shows only where it has rows. `/laender` ends with the Länder's
  „Zuletzt Gesetz geworden" for every Land the monitor follows to the
  Landesgesetzblatt (`LAENDER_TO_BGBL`), read over the window of the
  Bund's newest laws' period (`/api/dashboard/laender?gp=`): the Länder it
  does not follow that far are named once, each with the lead word its own
  list carries (`LAENDER_NOT_TO_BGBL_DE`), a Land not read before them, both
  in the box's head, the link to `/laender/alle?station=bgbl` without a
  number (`laenderEnactedHref`). No ranking for the Länder, said once as the page's closing line
  (`LAENDER_RANKED_GAP_DE`): the monitor counts no Stellungnahmen for them. Three rows each, as the pages' other previews.
- **Old addresses of the homepage's state.** `/?thema=…`, the Bund's box
  under topics, answers 301 to the Bund's running Begutachtungen with the
  same topics (`homeTopicRedirect`). A `?quellen=` on the homepage is
  ignored: it narrowed the Länder's box, whose rows stand on `/laender`.

## „Ohne Entwurf", „Art" and the route

- **Every law gets a page; no row links out.** A Land's law without a joined
  draft is a row of the Länder list by default, its page built from RIS; a
  law with a joined draft moves to the draft's page (301). The register's
  reach decides the wording, not whether a law is a row: before it a plain
  „Landesgesetz", counted under its own term and never added to „ohne
  zugeordneten Entwurf". The Bund's laws without a Ministerialentwurf stand
  in the default list too; „Ohne Entwurf" only narrows to them.
- **Every federal law with a page is a row under „Alle Arten"** (one that
  came as an Initiativantrag as its Antrag's row since 18.12.2026; 10.12.2026,
  `FederalLawsOfPeriod.others`, `lawRowsOf`, `federalLawsOf`). A law in the budget
  procedure and one whose Begutachtung is „nicht feststellbar" stand there
  as law rows, their note the class in `/zahlen`'s words („Budgetverfahren",
  „Begutachtung nicht feststellbar"), counted each in a term of its own,
  and under no option of „Ohne Entwurf", whose claim they do not carry.
  Until then „doubt says nothing" kept them out of every list: a law had a
  page and no row, and a search for its title or Kundmachung found
  nothing (BGBl. I Nr. 22/2026, 405 d.B. XXVIII, „nicht feststellbar" by a
  similar draft's title). Only a doubt that holds is such a row, a motion
  whose text cannot be read for good among them. A check that did not run
  (a read that failed, a list that did not answer, a route not matched
  yet) makes no row under any option, as before: shown as „nicht
  feststellbar" it would claim the sources cannot settle what only did not
  answer just now, and a failed read of the drafts' list would turn every
  „ohne Begutachtung" law into one. The answer is then incomplete and asked
  again within minutes (branch review, 10.12.2026).
  The note says the class even where the law's page shows a positive fact
  (405 d.B.'s Ausschussbegutachtung): a row with „Ausschussbegutachtung"
  would read as that class, which counts only laws with no draft behind
  them, and the count line and `/zahlen` would disagree. Measured that day
  on GP XXVIII: 30 „nicht feststellbar" and 7 budget laws became rows; 2
  laws without a Gegenstand have no page and no row, which the list's
  „Methode" says. Rejected: the laws in `/suche` alone (a group without a
  list breaks „one answer per list"), and rows only for a „nicht
  feststellbar" law with an Ausschussbegutachtung (it fixed the one case
  and left the rest unfindable).
  A budget law's page says „Budgetverfahren" at its first station too,
  pale, with `/zahlen`'s definition under the rail (maintainer, 10.12.2026;
  `VorlageDetail.budgetProcedure`): it said „nicht feststellbar" while its
  row said „Budgetverfahren". Decided from the item alone by the
  classification's rule (`budgetExemptReason`: the curated table, the
  title), so it needs no request. The answer is `/api/bundesgesetze`
  (`FederalLawsOfPeriod`, `withoutDraft` and `others`; maintainer, the same
  day): `/api/ohne-begutachtung` until then, whose name no longer said
  what it held, keeps a 301.
- **„Ohne Entwurf", whatever the level (14.11.2026).** It holds at both
  levels (no Ministerialentwurf; no draft in Salzburg's register), and it
  is one word on every list: „Ohne Ministerialentwurf" was false beside a
  Land, „Ohne Begutachtung" false for the Ausschussbegutachtung rows. The
  precise claim stays on the row. A Land of the list that cannot answer is
  named above the rows: under it its laws are not shown.
- **Three questions, three controls: „Art", „Entwurf" and „Eingebracht
  von"** (the third the route „Eingebracht als" until 18.12.2026, next entry
  but one)
  (18.12.2026, maintainer's decision; `ArtView` in
  `shared/utils/draftList/view.ts`, `FACETS_DE` in
  `shared/utils/draftList/filters.ts`, `facetControlsFor` in
  `app/utils/draftFilters.ts`). „Art" (`?norm=`) is
  the kind of norm a row is about: „Alle Arten", „Gesetze", „Verordnungen",
  „Staatsverträge", „Andere" (the RIS kind `unbestimmt`, offered only while
  the view holds one or it is chosen). „Entwurf" (`?begutachtung=`) is
  whether a draft went through a Begutachtung: „Mit und ohne Entwurf",
  „Mit Entwurf", „Ohne Entwurf", and on a list with a Land „Ohne
  zugeordneten Entwurf" (`unzugeordnet`). „Eingebracht von" is who brought
  a text in (entry „„Eingebracht von": Ministerien, Klubs, Ausschüsse",
  below). Every value can be
  chosen in the list itself. A row
  stands where every chosen facet matches it, and a row that lacks a
  property matches no chosen value of it: a RIS record or a Land's draft
  carries no route, a treaty no Begutachtung. One predicate per row kind
  on the three facets (`viewAdmitsDraft`, `viewAdmitsMinisterialentwurf`,
  `viewAdmitsOpenVorlage`, `viewAdmitsBundLaw`, `viewAdmitsLandLaw`,
  `antragRowsOf`, `treatyRowsOf`), and no hidden table of combined cells.
  With nothing chosen the Bund's list holds the full set (next entry).
  „Ohne Entwurf" keeps the meaning of
  the Bund's and Salzburg's „ohne Begutachtung"; „Ohne zugeordneten
  Entwurf" takes every Land's law the count line calls so, which claims
  nothing about a Begutachtung, and never a plain „Landesgesetz" before the
  register's reach (those are counted in a note). „Gesetze" with „Mit
  Entwurf" holds drafts only; „Gesetze" alone every law row.
- **With nothing chosen the Bund's list holds everything it can hold,
  and every control only narrows** (18.12.2026, maintainer's decision;
  `antragRowsOf`, `treatyRowsOf`, `joinAntragLaws`, `antragStandsIn`,
  `bundLawStandsIn`). The default view holds, beside the drafts, the laws
  and the open Vorlagen, every Initiativantrag of the period in every state
  and every Staatsvertrag (measured that day: GP XXVIII 196 Anträge, 63
  promulgated, and 31 treaties; XXVII 871 and 105; XXVI 289 and 38). This
  reverses decision 1 of 14.11.2026 (the Anträge only under „Alle
  Initiativanträge"), decision 3 of the same day (the treaties only under
  „Staatsverträge") and the rule of 16.11.2026 (the Anträge in the default
  list only under „Stellungnahme möglich"): the reader had to know an
  option to find an item, and a view that should narrow added rows. The
  Anträge stand where a law norm and „Entwurf" all apply, with no route or
  „Initiativantrag" ticked, the status narrowing them as every row; the
  treaties with nothing chosen and under „Staatsverträge", never beside
  „Entwurf" or a route. **One row per item:** an Antrag that became a law
  is the Antrag's row („Initiativantrag 408/A", its movers, topics and
  Stellungnahmen, „Kundgemacht" with the Fundstelle), carrying the law's
  class as its note in the law row's words („ohne Begutachtung",
  „Ausschussbegutachtung", „Budgetverfahren", „Begutachtung nicht
  feststellbar") and counted under that law's term, so the count line's
  law terms keep their numbers and keep agreeing with `/zahlen`; an Antrag
  that is no classified law counts under „Initiativanträge". Rows never
  wait for the second answer: with the laws alone the law stands as its
  row, with the Anträge alone the Antrag without a class, under one key
  (`federalLawRowKey`), so nothing jumps. Under „Ohne Entwurf" the laws
  without a draft that came as an Antrag are the same rows. No treaty is
  an open Vorlage (those are RV, BUA, GABR) or a law row (RIS type
  „Bundesgesetz"); checked on GP XXVI to XXVIII, none was. Measured that
  day on GP XXVIII: 61 laws from an Antrag, each joined to its Antrag, one
  law per Antrag in all three periods; „134 Initiativanträge" in the
  default view are 196 less the 61 and less 416/A, which 2/ME's row names.
  **Under „Ohne Entwurf" every Initiativantrag no draft names, in every
  state** (maintainer, 18.12.2026; `antragStandsIn`, `antragDraftsKnownOf`,
  `antragOhneGapDe`). „Entwurf" asks of every row whether its text goes
  back to a draft in Begutachtung, not only of a law: until that day an
  open, rejected or withdrawn Initiativantrag stood under neither „Mit"
  nor „Ohne Entwurf", only under both, while an open Ausschussantrag and a
  Regierungsvorlage without a draft stood under „Ohne Entwurf". An Antrag
  that became a law keeps its law's class (not under „Ohne Entwurf" where
  that is „nicht feststellbar" or the budget's); one that is no law
  stands where the drafts prove that none names it: the period covered by
  the route table, the drafts there with their chains, the live match
  finished. Otherwise only the laws stand and one gap sentence says why
  („Nicht im Monitor" for a period the table does not reach, „Gerade nicht
  abrufbar" for drafts failed or still being matched). An Antrag that
  carries a draft's text is its draft's row under „Mit Entwurf". So „Mit"
  and „Ohne Entwurf" split the default view's Anträge, the doubtful laws
  in neither. Measured that day on GP XXVIII under „Eingebracht von:
  Klubs": 202 rows with „Entwurf" all, 7 under „Mit Entwurf", 184 under
  „Ohne Entwurf" (51 laws, 133 Anträge, the 103 open ones among them;
  until then 51), in neither the 10 laws „Begutachtung nicht feststellbar"
  and 72/A, promulgated with no law in the laws' answer. The count line
  under „Ohne Entwurf" names the Anträge too.
  `tests/fullSet.test.ts` holds the rule that every view's rows are a
  subset of the default view's, and that no view shows two rows of one
  item. Rejected: an Antrag view with rows of its own beside the laws (two
  rows for one item, leading to one page), and counting an Antrag-borne
  law under „Initiativanträge" (the count line would disagree with
  `/zahlen`).
- **A control that cannot apply to the view's rows is not drawn**
  (18.12.2026, maintainer: „each view draws the select that fits its rows;
  a select that does not stand drops its value"; `facetsStanding`,
  `coherentStanding`), as a list's head holds only what applies to all its
  rows. No dashed control and no sentence explains one that is missing;
  its value drops, from the state and the address. Under a norm that is
  no law neither „Entwurf" nor the route nor „Eingebracht von" is drawn.
  On a list of the Länder the route is drawn only where it can apply,
  today's reach: under „Ohne Entwurf" where Salzburg is among the list's
  Länder (decided by the page's Länder, not the station tab, so a tab
  never drops it), and then only „Regierungsvorlage" and
  „Initiativantrag", since RIS gives a Land's law no committee's motion
  (`routeOf`; the Methode says why the group is missing elsewhere).
  „Eingebracht von" is drawn only where rows carry Klubs: the Bund's list,
  a law norm, „Entwurf" all or, since 18.12.2026, „Ohne Entwurf", where the
  laws that came as an Antrag are their Anträge' rows. What stays dashed with its
  reason is a value that stands and cannot apply for a reason of the
  data (a period the route table does not cover, chains missing, routes
  not finished, „Ohne Entwurf" not answered; a route then stands disabled
  among the tick boxes and names its short reason after its label,
  „Initiativantrag – nur für die XXVI. bis XXVIII. GP erfasst", the rule
  for options). „Ministerium" is no longer dashed under „Ohne Entwurf":
  it is not drawn there (18.12.2026).
- **„Eingebracht von": Ministerien, Klubs, Ausschüsse** (maintainer,
  18.12.2026; `ROUTES`, `kindsAdmit`, `routeButtonLabelDe`). One control
  for one question, who brought a text in, and the kind filters by itself.
  One button in the grammar of „Themen" (`ChoiceChips`), its selection
  always written out („Eingebracht von: alle", „… Klubs", „… Klubs und
  Ausschüsse", „… Ministerien, Klubs und Ausschüsse", never „2 gewählt",
  the label wrapping inside the button rather than cut), the kinds as
  tick boxes below it; several mean either, none narrows nothing. Each
  tick box names its documents on a muted second line (maintainer,
  18.12.2026: a reader looks for Initiativanträge, not for Klubs;
  `FACETS_DE.weg.hints`): „Ministerialentwürfe, Regierungsvorlagen",
  „Initiativanträge", „Ausschussanträge", on a Land's list
  „Regierungsvorlagen" under „Landesregierung". Not the route words as
  labels: a draft in Begutachtung has not been brought in as anything yet.
  „Ministerien" holds what comes from the government's side: every
  Ministerialentwurf and RIS draft, whatever became of it, an open
  Regierungsvorlage without a draft, a law that came as one, a treaty.
  „Klubs" what is or came as an Initiativantrag (the Anträge with their
  laws, a law of kind `antrag` while the Anträge are not there, a draft
  whose row names an Antrag); „Ausschüsse" what is or came as a
  committee's own motion. A draft whose text came as a motion stands
  under two kinds. A Gesetzesantrag des Bundesrates stands only with
  nothing ticked. Beside the button a select per ticked kind that has
  values: „Alle Ministerien" and the ministries under „Ministerien",
  „Alle Klubs" and the recorded sets under „Klubs"; each narrows its own
  kind, and the list is the union of the ticked kinds, each narrowed by
  its value. Unticking a kind drops its value. The address: `?wer=`
  repeated (`ministerien`, `klubs`, `ausschuesse`, in that order); not
  `von=`, which is the start of a span of the reader's own. `ministry=`
  without its kind reads as „Ministerien" ticked and `eingebracht=` as
  „Klubs", and the address is rewritten with the kind
  (`withImpliedKinds`), so every existing `?ministry=` link keeps its
  rows. A list of the Länder drops the Ministerium and the Klub set
  (`dropBundOnly`), and with each the kind it only implied
  (`kindsWithoutBundValues`, 22.12.2026): `/laender/alle?ministry=BMF`
  is the whole list, as a filter the list cannot apply is dropped, never
  applied hidden. Until then the kind stayed ticked and in the rewritten
  address, „Landesregierung" without a word why, and the list lost its
  motions and the laws no Vorlage carried (8 of the oracle's 19 rows). A
  kind the address names itself, by `wer=` or an old `art=`, stays. The
  same where „Ohne Entwurf" drops the Ministerium on the Bund's list
  (`coherentFilters`, 22.12.2026): „Ministerien" goes with it where only
  the Ministerium ticked it, so `/bund/entwuerfe?begutachtung=ohne&ministry=BMF`
  holds the oracle's 13 rows under „Ohne Entwurf", not 2. That drop waits
  for the laws' answer, which comes after the write-back has named the
  kind in the address, so which kinds a value only implied is read from
  the address the list arrived with (`kindsOnlyImplied`, `impliedKinds`),
  and `listRequestsOf` takes it as an input. A Klub set ticks „Klubs"
  only where it can apply (`withImpliedKinds` by `moversApplyTo`,
  22.12.2026): on the Bund's list `begutachtung=unzugeordnet` drops the
  set as the address is read, and the kind it ticked stood alone, written
  back as `wer=klubs` (two of the oracle's cases: 1 row of „Ausschüsse"
  lost beside it in one, the list narrowed to „Klubs" in the other). The
  old `art=` links map to one kind each (`viewOfOldAddress`).
  The button stands where more than one kind can hold a row; under a norm
  that is no law none, and the ministries' select stands alone where its
  values apply (not among the treaties). No Ministerium under „Ohne
  Entwurf" (its rows carry none). The Klub sets stand wherever rows carry
  Klubs, under „Mit Entwurf" too. On every list of the Länder, under a law
  norm and every „Entwurf" (maintainer, 18.12.2026, decision 1A of
  `docs/research/landtag-initiativantraege.md`; until then only under
  „Ohne Entwurf" for Salzburg), the button holds „Landesregierung" (the
  Land's drafts and the laws that came as a Regierungsvorlage) and „Klubs"
  (the laws that came as an Antrag, and since 19.12.2026 the Landtag's
  Initiativanträge and the laws they became, entry „A Landtag's
  Initiativantrag …" below), by the route RIS names
  (`LAND_ROUTE_IN_RIS`) or the motion the law came as. „Klubs" stands disabled under „Mit Entwurf" („bei
  Entwürfen der Länder nicht erfasst") and where no chosen Land's RIS
  records name a route and none's motions are read
  (`LAND_ANTRAEGE_READ`; „im RIS nicht angegeben"; since 24.12.2026
  Niederösterreich's list too, `closedSources.ts`); the
  laws whose route neither RIS nor a motion names stand under neither kind and one
  „Nicht im Monitor" sentence counts them per Land (`routeUnknownNoteDe`).
  The two words (maintainer,
  18.12.2026: a Land has no Ministerien; `routeOptionsDe` by the list's
  level, in the tick box, the button, the closed panel's chip and a
  value's note). This revises „the same words on both levels" of the same
  day for the government's kind alone; a list of the Länder holds no Bund
  row, so each list keeps one word. The address keeps `wer=ministerien`
  on both levels. A kind the data keeps
  from applying stays pressable to untick and stands disabled with its
  reason once unticked. The closed panel shows a kind with a value by the
  value's chip, the kinds without one in one chip in the button's words,
  and „Filter N" counts the control once. A drafts' answer narrowed by a
  Ministerium upstream would lose a draft of another Ministerium whose
  text came as a motion, so beside „Klubs" or „Ausschüsse" the drafts
  are asked for without it and narrowed on the page.
- **The select „Entwurf" says its question in each option** (maintainer,
  18.12.2026; `FACETS_DE.begutachtung.select`): „Entwurf: mit und ohne",
  „Entwurf: mit", „Entwurf: ohne", „Entwurf: keiner zugeordnet", in the
  grammar of its neighbour „Eingebracht als: alle" (since then „Eingebracht
  von: alle"); „Mit und ohne
  Entwurf" beside it did not read as a question of its own. Only the
  select's own texts: named in running text or as a chip the value keeps
  its phrase („Ohne Entwurf", `FACETS_DE.begutachtung.options`).
- **The panel's order:** „Zeitraum", „Art" and „Entwurf" on the first
  line, the three that fix which rows exist; then „Eingebracht von: …"
  with the value selects of its ticked kinds beside it, its tick boxes
  opening under them (18.12.2026). Measured on 18.12.2026 at 1,280, 390
  and 320 px, without horizontal overflow.
- **The search field and the phone's folded count line name the rows by
  what they are, in one number and one word** (18.12.2026, `rowNounDe`,
  `rowTotal`): rows of one kind say its own word („In 222 Entwürfen suchen
  …", „In 9 Anträgen …", „In 51 Gesetzen …", „In 31 Staatsverträgen …"), a
  mix „Einträge", the word the topic sentences use („In 675 Einträgen suchen
  …"); no split into two nouns any more. „In 204 Entwürfen …" stood over
  195 Initiativanträge, and so it did under „Alle Initiativanträge" and
  „Stellungnahme möglich" before: an Antrag is no Entwurf.
- **Every old address is the view it meant** (`viewOfOldAddress`): `art`
  and the pair with `begutachtung=ohne` are translated when the page reads
  its query, and the address is rewritten to the new parameters. A
  mismatched pair reads as the old select read it (a draft kind beside
  `ohne` is „Ohne Entwurf", an Art of „Ohne Entwurf" alone nothing).
  `tests/draftFacetsOracle.test.ts` froze what each of the fifteen old
  addresses answered for every row kind before the select was split; the
  new predicates give the same answers on the translated view, apart from
  four differences listed there with their reasons (a Land's law under the
  Bund-only „Alle Initiativanträge"; the Vorlagen not asked for where „Ohne
  Entwurf" steps back and the route stays; the gap sentence under „Alle",
  next entry but one). Every link the site builds writes the new
  parameters and lands on the view it landed on.
- **A value that stands and cannot apply is disabled and names its reason
  after its label in short words** („– gerade nicht abrufbar"), since a
  greyed option without a word reads as a broken menu and a disabled
  option gives a screen reader no tooltip; a route among the tick boxes
  does the same. A link
  that asks for it gets the list unfiltered by that value alone and one
  note: „„Ohne Entwurf“: gerade nicht abrufbar; die Liste ist deshalb
  nicht danach gefiltert." (`appliedViewOf`; until 18.12.2026 the whole
  choice fell back to „Alle Arten"). Each value carries the reason it had
  as an option: „Ohne Entwurf" the Bund's laws' answer, else Salzburg's,
  and from the sources alone neither the Bund nor Salzburg; „Ohne
  zugeordneten Entwurf" no Land; „Andere" and „Staatsverträge" no Bund.
  The route's reasons follow the value of „Entwurf" that applies: under
  „Mit Entwurf" a chip filters Ministerialentwürfe by their route, so the
  Initiativantrag carries the route table's periods, the Ausschussantrag
  the running period, both the chains and the live match („gerade nicht
  abrufbar" while `routesCheckedThrough` names a day), and the
  Regierungsvorlage the chains alone. On a list of the Länder a Land's law
  carries its route only as RIS states it, which Salzburg and Oberösterreich
  (to 2024) link, Burgenland and Vorarlberg number, Wien gives for an
  Initiativantrag only, Steiermark writes into its Materialien and Kärnten
  gives for eight laws of 2023 (`routeOf`): hence the route only under
  „Ohne Entwurf" with Salzburg (previous entry but two), dashed („nur mit
  „Ohne Entwurf“") while that value waits for its answer or failed. An availability is
  known before the value is chosen: what the sources rule out is disabled
  on the first render, server-side too; what only an answer can tell is
  asked for under every view and stays enabled until the answer says
  otherwise — unknown is not unavailable, nor is an answer the page will
  ask again for. An answer still „wird gerade eingelesen" (`pending`)
  after the page's last retry is said as „gerade nicht abrufbar", in the
  note and in the option (`settledGap`, 22.12.2026): nothing comes without
  a reload, and the note promised „gleich verfügbar" beside a list that
  said the laws were not to be had. The same for the routes under „Mit
  Entwurf" while the live match runs (`routeRowsReason`, 22.12.2026): the
  list does not ask the drafts again for it, so „Klubs" and „Ausschüsse"
  say „gerade nicht abrufbar", and no longer „wird gerade eingelesen". A Land's law whose „ohne Begutachtung"
  could not be read is counted per Land in one „Gerade nicht abrufbar"
  sentence
  (`ohneUnreadCounts`). Under „Mit Entwurf" and the norms that are no law
  those answers are never shown, counted or announced, and the open
  Vorlagen, which decide nothing, are not fetched (`withoutDraftRequests`).
- **A ticked route that claims every Regierungsvorlage says what it lacks
  under „Alle" too** (18.12.2026; the Ausschussantrag too until 22.12.2026,
  when it became a row in every state,
  `withoutDraftGapDe`): those without a draft are rows only while a
  Stellungnahme is possible and once their law is kundgemacht, so where
  their chip is ticked outside „Mit Entwurf" and „Stellungnahme möglich"
  the „Nicht im Monitor" sentence stands under the tab „Alle" as under
  „Regierungsvorlage" and „Parlament"; else the view would show a part as
  the whole.
- **A draft's route is the row's own condition.** Under „Mit Entwurf" the
  chip „Initiativantrag" holds the Bund's Ministerialentwürfe whose row
  says „als Initiativantrag …" (`antragRouteCitation`), the list's one
  filter on an inferred fact (the wording match of `motionPath.ts`, plus
  the stated successor of a Beschluss not promulgated), whose rows state
  the route themselves; „Ausschussantrag" those whose row names the
  committee's own motion (`committeeRouteCitation`, 04.12.2026), matched
  live for the running period only; „Regierungsvorlage" those whose chain
  links one. A draft can carry two (2/ME: its Vorlage was decided, 416/A
  brought the text to the Bundesgesetzblatt; `routesOfMinisterialentwurf`).

## „Eingebracht von"

- **A motion's row names who brought it in, as Parliament records it; the
  Bund's list filters the Initiativanträge by it** (17.12.2026,
  maintainer's decision; Klubs only since 18.12.2026; `shared/utils/draftList/movers.ts`).
  - **What a row says.** An Initiativantrag names its movers by the set of
    Klubs list 101 appends to its Betreff („ORF-Gesetz, Änderung (ÖVP,
    SPÖ, NEOS)", `clubsOfBetreff`, `AntragRow.moverClubs`), as `/zahlen`'s
    fold of laws says it: „eingebracht von NEOS, ÖVP und SPÖ"
    (`moversNoteDe`, German collation). Measured 17.12.2026 against the
    records' „Eingebracht von" (`moverClubsOf`), over the caches of
    14.11.2026: the same set on 183 of 183 Anträge of GP XXVIII and 895 of
    895 of XXVII. An Antrag whose Betreff names no Klubs stands under its
    own value of the Klub select, „Kein Klub genannt" (`?eingebracht=ohne`,
    `MOVERS_NONE`; maintainer, 19.12.2026), the last option, offered while
    such an Antrag stands in the period (934/A XXVI); one „Nicht lesbar"
    sentence counts them where the Klub select stands, „Klubs" ticked, on
    the Bund's list only: „… Dieser Antrag steht unter „Kein Klub genannt“." Until
    then such an Antrag stood under no set and the sentence said „unter
    keiner Auswahl von „Eingebracht von“", untrue once „Klubs" ticked held
    every Initiativantrag (branch review, 19.12.2026). The select is named
    „Klubs" (its `<label>` and its chip, „Klubs: GRÜNE und ÖVP"), as the
    Ministerium's is „Ministerium": with „Eingebracht von" the tick boxes
    above it and the select were announced alike (maintainer,
    19.12.2026). A committee's motion names its committee as its
    record does, „eingebracht vom Verfassungsausschuss", else „eingebracht
    von einem Ausschuss", never a Klub: Parliament records none for it
    (755 d.B. wrote „des Ausschuss für Verkehr und Mobilität", read as
    meant). The words stand where a draft names its Ministerium
    (`EntryView.movers`).
  - **A committee's motion names its committee on every row that is or
    came as one** (maintainer, 18.12.2026; `committeeMovedByDe`): the open
    motion's row as before („eingebracht vom Budgetausschuss"), the law
    that came as one in the same words (`lawMoversDe`, from
    `FederalLaw.item.committee`, which the laws' build reads off the
    motion's record it reads already), and a draft whose text came as one
    in its token, „als Ausschussantrag 684 d.B., eingebracht vom
    Budgetausschuss" (`DraftChain.motionCommittee`, read by `/api/drafts`
    from the motion's cached record under the station map's brake). In
    Parliament's own name for it, from the record's „Bericht und Antrag
    des …ausschusses" (`committeeOfDescription`); where the record does
    not say or was not read in time, the row stands without it. The
    search reads it as printed. No filter and no count by committee.
  - **A Ministerialentwurf whose text came as an Initiativantrag is that
    Antrag's row in every view** (maintainer, 18.12.2026). The row adds
    who moved the Antrag to the token it prints: „als Initiativantrag
    1162/A, eingebracht von NEOS, ÖVP und SPÖ" (`motionRouteNoteDe`); the
    search reads the token as printed, citation and Klubs, on the page and
    in `/api/drafts?q=` (`draftHaystack`). Under a set the draft's row
    stands where the Klubs Parliament records for its Antrag's movers are
    that set (`viewAdmitsMinisterialentwurf`, `DraftChain.motionClubs`,
    which `/api/drafts` reads off list 101 under the station map's brake);
    where they are not known it stands under none, and the „Nicht lesbar"
    sentence counts it with the Anträge. The Antrag is never a row of its
    own: `/api/antraege` leaves out every Antrag a draft's chain names, by
    either route, the inferred one and the stated successor (2/ME →
    416/A, `carriedAntraege`), and the page keeps one out by the period's
    drafts, never by the drafts a search or a set left in view. Measured
    that day on GP XXVIII: seven drafts, 123/ME → 1162/A, 105/ME → 952/A,
    106/ME → 917/A, 91/ME → 763/A, 90/ME → 764/A, 42/ME → 460/A, 2/ME →
    416/A. Its sets are options of the select too.
  - **The Klub select holds Klubs only** (maintainer, 18.12.2026): „Alle
    Klubs" and every set of Klubs the period's Anträge record, by name
    in German collation, never by size, no count beside an option (a row
    of counts per Klub would be a figure per Klub without an official
    yardstick, `framing.md`). A set collects exactly its recorded Anträge,
    no part of it and no set with other Klubs beside it. It is the value of
    the kind „Klubs" (above): choosing a set ticks „Klubs", unticking it
    clears the set (`coherentMovers`). It narrows „Klubs" and nothing else:
    the rows of other ticked kinds stay, so
    `wer=klubs&wer=ausschuesse&eingebracht=NEOS,ÖVP,SPÖ` is the three
    Klubs' Initiativanträge and every committee's motion; a draft whose
    text came as an Antrag counts as that Antrag (above). It is not drawn
    under „Ohne zugeordneten Entwurf" or a norm that is no law. Beside
    „Setzt EU-Recht um" it applies too, and the two narrow together; an
    Antrag's own row carries no EU fact and steps back under it.
  - **Ministerium and Klub set are values of their kinds** (18.12.2026,
    above): each narrows its own kind, both may stand together, and the
    list is the union.    No other rule ties it to another control. The full text does not run
    under a set: most of its rows, the Anträge, are
    not in RIS, and a hit could not be told apart by its Klubs; the drafts
    that stand under a set by their Antrag (above) are in RIS, but are
    found through the list's own search.
  - **`/bund`'s block „Offene Anträge" names no government and selects by
    none** (maintainer's decision, 18.12.2026; `BUND_BLOCKS_DE.motions`,
    `openMotionsPreview`). It holds every open Initiativantrag and every
    open committee's motion, where a text can still be filed on in
    Parliament: the first rows of the list its link opens,
    `status=open&wer=klubs&wer=ausschuesse`, no set of
    „Eingebracht von", no number, the drafts a motion carries included as
    that motion's rows. Its note: „Initiativanträge und Anträge der
    Ausschüsse, zu denen jetzt eine Stellungnahme möglich ist. …". Measured
    that day: 1 Ausschussantrag and 103 Initiativanträge.
- **A Landtag's Initiativantrag that carries a draft law is a row of the
  Länder lists, in every state; one that became a law is its law's row**
  (19.12.2026, decisions 1A to 4A of 18.12.2026,
  `docs/research/umsetzungsplan-landtag-initiativantraege.md`;
  `/api/laender/antraege`, `joinLandAntraege`, `landAntragStandsIn`,
  `shared/utils/draftList/landAntraege.ts`). The readers, one per Land, are in
  `server/utils/laender/antraege/`; the list asks for the motions late, on
  the client, for the chosen Länder and the Länder half's span, cut by the
  day each was brought in.
  - **Where a motion stands.** Under a law norm, „Entwurf: mit und ohne"
    and „Eingebracht von" all or with „Klubs" ticked, never under
    „Landesregierung" alone: the kind is the route, so a motion whose
    register names persons only (Niederösterreich, Oberösterreich) or
    „Mehrere Abgeordnete" (Salzburg) stands under „Klubs" too and says
    nothing of Klubs. At the station „Landtag" until promulgated, then
    „Landesgesetzblatt" (`landAntragStationOf`). Under „Nicht möglich",
    never under „Stellungnahme möglich": no Landtag takes Stellungnahmen
    on a motion as the Nationalrat does under § 23b GOG-NR; in Burgenland,
    Kärnten, Oberösterreich and Steiermark a committee may send one into
    Begutachtung, which a Land's list then holds as a draft
    (`docs/research/wege-zu-einer-rechtsnorm.md`, „Begutachtung"; the
    Methode says it). Not under „Setzt EU-Recht um": it carries no EU
    fact. Under „Ohne Entwurf" and „Ohne zugeordneten Entwurf" a motion
    that is no law stands nowhere, since whether a Land's draft stood
    behind it is not read; one „Nicht im Monitor" sentence says so there
    (`landAntragOhneGapDe`). Not under „Mit Entwurf" either.
  - **One row per item.** A motion that became a law is the row of that
    law, which carries the motion's number as its note („Initiativantrag
    EZ 1409/1") and its Klubs („eingebracht von FPÖ und ÖVP"), and stands
    under „Klubs" by it where RIS names no route (`landLawFacetsOf`); the
    law is no row of its own beside it. One whose law is a draft's of the
    register is that draft's row. The tie is made on the server, where the
    readers run: the motion RIS's route names (`idOfRoute`, with the law's
    dates), the one motion that carries a key the route names
    (`routeKeys`, `joinKeys`; two carrying it tie neither), or the
    Landesgesetzblatt the register names, and only to a law RIS holds;
    never by title (`server/utils/laender/antraege/join.ts`). Rows never
    wait for the laws: while they are on their way a promulgated motion
    stands as its own row under its law's key (`landAntragRowKey`), so it
    becomes the law's row without a jump. The Bund's rule is the mirror
    image (`joinAntragLaws`: the Antrag's row carries the law): a Land's
    law has a page of its own with the Landtag's procedure, a motion's
    page is the smallest one, so the law's row is the one that stays.
  - **What a row says.** „Initiativantrag" and the Landtag's own number,
    „Landtag Steiermark" where a draft names its Land, the Klubs the
    register names, never a deputy (`legal.md`), and the state in the row
    grammar of the Bund's Anträge (`landAntragStateDe`): „Im Landtag in
    Behandlung", „Ausschussbericht vom 12.11.2026" (the state `committee`
    claims the report, never the plenary), „Im Landtag beschlossen",
    „Im Landtag abgelehnt", „Zurückgezogen", „Im Landtag erledigt",
    „Kundgemacht" with its LGBl., and where the reader does not know the
    register's word „Im Landtag eingebracht" with that word verbatim. It
    leads to its page (`landAntragPath`, „Every law gets a page").
  - **The count line** counts them as „Initiativanträge", the Bund's word
    and the hint under „Klubs" on a Land's list, in a term of their own;
    a motion that became a law is counted as its law. On their way they
    are never a zero: the stripe runs over the rows (20.12.2026), and a
    hidden line names the Länder they will bring for a screen reader.
  - **What is missing is said, each Land once** (`landAntraegeGapNotesDe`):
    Kärnten („Nicht im Monitor", its lists hold no motion with a draft
    law, read 18.12.2026) and Tirol (its Landtag lets no program read the
    Landtagsevidenz, 15.12.2026), each with its reason; the Länder whose
    register is not read (maintainer, 24.12.2026, `closedSources.ts`): „Ob
    der Monitor die Initiativanträge der Landtage Niederösterreich, Salzburg und Wien
    lesen darf, ist mit diesen Landtagen noch nicht geklärt." All of them are one enumeration
    with the reasons after it, each naming its Länder (25.12.2026; two
    sentences until then, so that no reason read as another Land's); a span before the
    first Landtag period a reader follows (its `floor`), and Burgenland's
    motions before the day its register shows them in the page form the
    reader reads, both „Nicht im Monitor" with the day; a register still
    being read past the list's eight seconds (state `pending`) gets no
    sentence, only the stripe; the list asks again as for the Länder's
    laws, and after the last try says it as a failure; one that did not answer
    („Gerade nicht abrufbar") or answered and could not be read („Nicht
    lesbar"); RIS's index of Landesgesetzblätter not read („Gerade nicht
    abrufbar: welche Initiativanträge … Gesetz wurden"), never a silent
    empty join (branch review, 19.12.2026). Only where motion rows can
    stand.
  - `tests/fullSet.test.ts` holds the Länder too: every view's rows are a
    subset of the default view's, and no item has two rows.

## „Gesetzestext seit der Einbringung"

- **An Initiativantrag's row says what became of its text after it was
  moved, and one select finds the rows by it** (maintainer, 18.12.2026;
  `shared/utils/antragAfterMoving.ts`, `shared/utils/draftList/afterMoving.ts`,
  `MethodEntwurfsliste`). A committee's motion's row too since 22.12.2026
  (`--ausschuss`): its text as moved is the committee's (the station `rv`
  of its record, „Ausschussantrag"), so only the Nationalrat's step and
  the Bundesgesetzblatt can add to it. GP XXVIII that day: 22 decided or
  promulgated, 19 compared, 3 decided without a changed text, 2 with new
  units, both in plenary (817 d.B.: 10 → 23, 16 neu); GP XXVII 84, all
  compared, 13 with new units; GP XXVI 14, all compared, 2 with new units.
  Four of them (644 and 676 d.B. XXVI, 368 and 441 d.B. XXVII) have a
  Kundmachung RIS names and their record at Parliament does not link; the
  comparison reads it through RIS's key since that day (`comparison.md`,
  „The station „Bundesgesetzblatt" falls back to RIS's key"), and their
  pages name it, by the one join (`pickBgblIForItem` with
  `committeeMotion`). Should a promulgated motion still come without a
  later text, the script writes a gap („Nicht lesbar"), never „no later
  text", which would be false of a law.
  - **The fact.** The Antrag's text as moved against the latest text there
    is — the Kundmachung, else the Plenarfassung, else the Ausschussfassung
    —, counted by `summarizeDiff` through `getRootLawDiff`, the function the
    comparison on the Antrag's page returns, never a copy: „neu", „geändert"
    (without the editorial ones, as the pills count), „redaktionell",
    „entfallen", the laws of the Antrag the later text no longer carries,
    and the laws only it carries. The new units per step: the committee's
    (Antragsfassung → Ausschussfassung) and the Nationalrat's
    (Ausschussfassung → Plenarfassung, or from the Antragsfassung where the
    committee published no changed text). The noun is the comparison's
    (`isNovelleUnits`: „Änderungsanweisungen", else „Paragraphen"). One
    function decides it from the comparisons (`afterMovingOf`), for the
    file and for the script's own summary.
  - **The row.** A line of its own under zone 2: the count before and
    after, then the select's class in its word: „Änderungsanweisungen
    seit der Einbringung: 3 → 123, 121 neu", „…: 28 → 28, geändert",
    „…: 4, unverändert"; „Paragraphen" where the comparison counts those
    (maintainer, 22.12.2026: the rows read easier). „geändert",
    „redaktionell", „entfallen" by number, the laws dropped and the step
    that inserted a unit are the comparison's on the Antrag's page. „neu"
    is counted because the arrow is the net: units in and out cancel, and
    in 96 of the 273 Anträge with new units the arrow shows fewer than
    came in (6 → 6 with 6 new and 4 dropped). „geändert" stands because
    277 of the 288 changed Anträge without a new unit keep their count,
    and a bare „28 → 28" read as standstill (branch review, 22.12.2026;
    both measured on `antrag-nach-einbringung.json` that day). A law
    only the later text carries is named, „1 Gesetz hinzugekommen": its
    units are not compared and so not in the second number, which alone
    read as a shrinking text (537/A XXVII: 10 → 4; 4 Anträge). The select
    keeps „Gesetzestext seit der Einbringung" as its question: the row
    names what it counts, the select what it asks. Only on a decided or promulgated Antrag. No mark,
    no colour, and never the word „Trägerrakete" as a label: the Methode
    quotes it as the Parliament's own (the RLW's Fachdossier on GP XXVII,
    `docs/research/begutachtung-uebersprungen.md`, 4b), with its source.
    Who moved the new units is not said: the committee's report names
    persons, not Klubs (`framing.md`, „A Klub is named where the source
    names it"). An Antrag decided without a changed text published and not
    yet promulgated says nothing about its text (`framing.md`, „Text
    unverändert beschlossen" needs a text list).
  - **The select** „Gesetzestext seit der Einbringung: alle · mit neuen
    Bestimmungen · nur geändert · unverändert" (maintainer, 19.12.2026:
    „Text nach der Einbringung" did not say which text, „ergänzt" read
    too close to „geändert", and „neu" is the comparison's own pill), its
    values in the row's words „neu", „geändert" and „unverändert" (`?nachher=neu`,
    `geaendert`, `unveraendert`), one control for one question. A value
    holds only motion rows, Initiativanträge and since 22.12.2026
    committee's motions (a law that came as one is its motion's row);
    every other row lacks the property. „Mit neuen
    Bestimmungen" is at least one new unit: no threshold of our own, since
    no official body set a yardstick for how much may be added (memo
    `abaenderungsantraege-ohne-begutachtung.md`, 5.9), and the numbers
    stand in every row. „Unverändert" stands beside „neu" so that
    standstill is as findable as change (`framing.md`, „Nachverfolgung").
    Under a value, the decided Anträge it cannot place are counted once,
    each in the lead word of whose gap it is (`afterMovingGapNotes`). No
    order by the counts (`framing.md`, „Lists sort by participation, never
    by outcome").
  - **Where it lives: a file per period, written by a script and
    committed** (maintainer, 18.12.2026): `pnpm corpus:antrag-fuellung --
    --gp <GP> --write` into `shared/data/antrag-nach-einbringung.json`,
    read by `/api/antraege` and by no page (`antragAfterMovingFile.ts`:
    imported by a page, its 130 KB went to every browser for one sentence;
    the periods it holds are listed in `AFTER_MOVING_PERIODS`, held equal
    by a test). Measured that day: one cold Antrag (372/A
    XXVIII) is 6 requests; a cold GP XXVIII some 500 (203 records, 225
    Parliament documents, 69 Kundmachungen, 25 MB); the comparisons
    themselves 3 s for all 202 Anträge with the documents on disk. A run
    whose source failed for an Antrag leaves it out and says so.
  - **The file for the past, live for the rest** (maintainer, 22.12.2026).
    Until then an Antrag decided after the file's day had no line until
    the next run and deploy, and the list said „gezählt ist bis zum …".
    Now `/api/antraege` counts a decided or promulgated Antrag of either
    kind the file holds nothing for, an Initiativantrag or a committee's
    motion, each against its own kind's run, with the script's own code (`measureAfterMoving`,
    `server/utils/parliament/antragAfterMovingLive.ts`; the outcome and the
    fact in `antragAfterMovingOutcome.ts`, one rule for both). The cold
    period stays in the file: its 500 requests are still too many for a
    request. What is counted live is the few Anträge since the file's day,
    a handful of requests each, most of whose documents the server already
    fetches for the Antrag's page. Only for a kind the period's file holds
    a run of (the file decides, not `AFTER_MOVING_PERIODS`, the browser's
    copy of its list). A committee's motion is moved as its own text, with
    no committee step after it, and a promulgated one whose record links no
    text of the law is a gap, as in the script (`measureAfterMoving`). Two at a time, waited for until 6 s after the records are in
    and never past 24 s since the request began (`LIVE_BUDGET_MS`,
    `LIVE_DEADLINE_MS`, inside the page's 30 s; branch review, 22.12.2026:
    a second 6 s after the records' 20 s could pass it); what does not come
    in time goes on into the cache (`antrag-after-moving-live`, derived, a
    day like `law-diff` beneath it, keyed by the Antrag and its
    Kundmachung so a later one is recounted). No count is shown where a
    source failed, nor where RIS names the Kundmachung and the comparison
    has none yet (Parliament's record not linked, or `law-diff` still
    holding the day before): that count would stop at the Plenarfassung of
    a promulgated law (`liveFactOf`); the „Nicht lesbar" gap the script
    writes there is shown as it writes it. None of these is kept longer
    than 5 minutes, so a failing source is not asked on every view and a
    lagging one is counted again soon (`keepIncompleteFor`). A row
    without its count this time stands under no value, and the list says
    „Gerade nicht abrufbar: bei N beschlossenen Anträgen, was seit
    der Einbringung am Gesetzestext geändert wurde." The „Beschlossen"
    block on `/bund` says it too, for its three rows, in its box's head
    (maintainer, 22.12.2026: its newest rows are the ones counted live,
    and a missing line is never silent). The row carries the
    live count's day (`afterMovingCountedOn`), and the credit's „Stand" is
    the newest count among the rows (`afterMovingAsOfDay`). A run of the
    script still keeps that share small.
  - **Measured 18.12.2026, GP XXVIII, through `/api/antraege`**: 195
    Antrag rows, 73 of them decided or promulgated (the file holds 80; the
    list leaves out the seven a draft's row names, 416/A among them). Of
    the 73: 31 with a new unit (18 with 5 or more, 17 of those at least
    doubled), 33 changed with nothing new, 5 unchanged, 4 decided without
    a changed text and not yet promulgated. Read by hand the same day, the
    18 with 5 or more and five with 1–2: about 15 of the 18 are mostly new
    rules, 13 of them on matters the text as moved did not carry (74/A
    moved a typo and came back with how the ORF's Stiftungsrat is
    appointed); one is mostly a clean-up of terms (667/A). Of the five
    with 1–2, three insert a rule (1199/A, the FLAF contribution rate;
    950/A, frozen Klub funding; 628/A probably), two are technical. Hence
    no threshold: a cut at 5 would have missed them, and 14/A's 188 new
    units are one pay rise.
    The same day through `/api/antraege`, the files written 19.12.2026 from
    the cold runs of 18.12. (XXVII 2,935 requests in 49 minutes, XXVI 816
    in 17): XXVII 459 decided or promulgated rows, 203 with a new unit (97
    with 5 or more, 74 of those at least doubled), 196 changed with
    nothing new, 56 unchanged, 4 gaps (402/A, 403/A, 404/A: „Nicht
    veröffentlicht", no Gesetzestext of the Antrag as a document of its
    own; 1698/A: „Nicht lesbar", the Artikel did not pair); XXVI 67 rows,
    23 with a new unit (15 with 5 or more, 11 doubled), 35 changed, 6
    unchanged, 3 „Nicht lesbar" (499/A, 850/A, 924/A). In XXVII 77 of the
    203 name no step: Parliament's record lists no committee's or plenary
    text for them, so even the page's comparison names no step
    (`insertedBy` 0 and 0). The largest there: 3002/A, the
    Wahlrechtsänderungsgesetz 2023 (132 → 307, 189 new), 3734/A, the
    Dienstrechts-Novelle 2023 (10 → 193), 1663/A, the
    Medizinproduktegesetz (2 → 96 Paragraphen).
  - **Rejected:** the comparison per request for a whole period (some 500
    upstream requests for the first view of one period, on a 320 MB heap;
    rows never wait; 22.12.2026 only the Anträge since the file's day are
    counted per request, above),
    a cached server answer warmed in the background (a job and a cold
    build to run, for freshness the Antrag's page already gives), an order
    by units inserted (a sort by outcome), a cut-off at 5 new units (a
    yardstick of our own; the count cannot tell a rule from a technicality,
    memo 5.8), and the word „Trägerrakete" as a label or badge.

## The span select

- **The list filters by a time span; the Bund's GP names it** (14.11.2026).
  The Länder have periods of their own, so a Land's draft falls into the
  span in which its Begutachtung began, both ends inclusive (`gpWindow`,
  `readLaenderInWindow`). The select „Zeitraum" states the dates („seit
  24.10.2024 (GP XXVIII)", `gpSpanLabelDe`) instead of a note explaining
  the rule; value and `?gp=` stay the GP code. Not per-Land period
  selectors on `/laender/alle`: ten controls for one question, and spans that
  compare with nothing. A Land's own periods are offered on its own list
  (next entry).
- **Which spans the select offers follows the page; one control, one
  calendar** (14.11.2026, `shared/utils/periodCalendar.ts`, `spanOptionsFor`;
  decided by the page and no longer by the reader's sources since
  10.12.2026). `/bund/entwuerfe`: the Bund's periods as above. A Land's list
  (`/laender/<slug>`): that Land's own Landtag periods, named as the Land
  names them („seit … (17. Gesetzgebungsperiode)"), each from the
  constituent sitting to the day before the next, the newest open-ended;
  then the Bund's spans its calendar does not reach back to. `/laender/alle`:
  the Bund's spans by their dates alone — no period name, since none is
  theirs.
  A Land whose calendar is empty, or does not reach back to the span, gets
  the dates alone on its own list too: that is the permanent behaviour for an unverified Land, not
  a stub. A date enters the calendar only with two agreeing sources
  (`docs/research/landtagsperioden.md`); the server's window, the labels and
  the tests read the same rows, the tests on fixture calendars. URL: `?gp=`
  stays the value of every Bund span, dates-only included; a Land period is
  `?landtag=sbg-17` (Land code, ordinal), read in either case and checked
  against the calendar. Each applies only in its view; a value the page does
  not offer is dropped — from the URL too — and the list falls to the running
  span of the calendar in view, never an error card and never a filter the
  control no longer shows. The Länder endpoints take `landtag` in place of
  `gp` (400 malformed or both, 404 not in the calendar); the Bund's are never
  asked with it. The chip: „GP XXVIII", „17. GP Salzburg", or the compact
  dates. The EU overview, the corpus measurements, the Bund's laws and open
  Vorlagen stay on the Bund's period.
- **A span of the reader's own is one more value of the same select**
  (18.11.2026, `customSpanOf`). „Eigener Zeitraum …" turns the select's own
  box into the span as text, the select folded to its chevron beside it; a
  press opens a calendar in the site's own face (`DateRangeButton`), since
  the browser's native date picker cannot be styled or localised by the
  page. An open end reads „heute" and stays open.
  `?von=2026-11-09&bis=2026-11-15`, `bis` optional (open-ended): a link a
  team shares so everybody reviews the same rows, week by week. While it is
  set it is the span: no `gp` or `landtag` in the link beside it, and
  choosing a period drops it; two controls on one axis would intersect into
  an empty list that reads as a finding. Every half is still fetched per
  Bund period — the one the span lies in — and the page cuts each row set
  where the search term cuts it, so counts and pointer count the list. A
  row falls in by the day the order dates it by (`rowDay`): a draft by the
  start of its Begutachtung (Einlangen, RIS's Beginn, a Land's
  `landDraftDate`), a law without a draft by its Kundmachung. A row without
  a day falls in no span. A span over a Periodenwechsel shows its part in
  the later period and names the earlier part with a link („Nicht im
  Monitor"): uniting several Bund periods would make every list endpoint
  answer for several at once, and a weekly review never crosses one. The
  full text does not run under it: its hits know no date. Ends written the
  wrong way round are turned round; a `bis` without `von` is dropped. It
  opens on the running calendar week, from Monday. No day after today:
  every day a list cuts by lies in the past, so the calendar ends with
  today, a link's later `bis` becomes the open end and a later `von` no
  span (`orderedRange`). Today itself stays a fixed end, so a shared link
  keeps its days. Every list with a „Zeitraum" offers it and draws it
  through one component (`SpanSelect`, the Periodenwechsel note
  `spanCutParts`): the lists of drafts and `/bund/anliegen`. There a row falls in by
  the day it arrived (`arrivedAt`) and the count line says „eingelangt";
  the calendar starts with `ANLIEGEN_FIRST_LIST_GP`, and a link's earlier
  start moves there. The tab „Petitionen an den Bundesrat" is clipped like
  every other tab (07.12.2026; unclipped until then, while it ignored the
  period).

## Topics

- **A Ministerialentwurf's topic is Parliament's tag, and it has three
  states** (03.12.2026, `server/utils/parliament/topics.ts`,
  `shared/utils/topics.ts`): unknown (no `topics` on the row — the record
  not read, the station map that carries the topics not at hand, or a
  `topics` key in a shape the reader does not know), not tagged yet (`[]`),
  or the labels in Parliament's order. Unknown is never shown or counted as
  „Noch ohne Thema" and matches no topic, „ohne" included. The tag comes
  days after the draft: 169/ME XXVIII, Einlangen 02.12.2026, was untagged
  on 03.12.2026; 134/ME, Einlangen 15.09.2026, was untagged on 17.09.2026.
  The gap differs per draft: on 23.12.2026, 175/ME was tagged within 5 days
  and 171/ME untagged after 13 (`docs/api-exploration.md`, „Topics").
  So a missing key reads as „not tagged yet". The topics ride in the
  station map's build, which holds every draft's record already: no
  request of their own.
- **Without the map the topic filter is not applied** (`topicsAvailable`,
  the rule of „Setzt EU-Recht um"): the Ministerialentwürfe stand
  unfiltered and one „Gerade nicht abrufbar" sentence says so. With it, a
  draft whose topics are unknown matches no topic and is counted in the same
  gap note, never dropped in silence.
- **A tick box per topic, and several mean OR** (03.12.2026,
  `TopicChips`). On `/bund/entwuerfe` one button „Themen", the first control of
  the row of „Stellungnahme möglich", saying what is chosen („Themen:
  alle", „Themen: Bildung", „Themen: 2 gewählt"), opens the period's topics
  in place below it, the Länder control's grammar. First, because its panel
  opens at the row's left edge and the button belongs directly above it,
  and because each panel then follows its own button for the keyboard; without counts, since the menu is the
  whole period's. A row stands if it carries any chosen topic; „Noch ohne
  Thema" is one possible member. None ticked narrows nothing, so there is no
  „Alle Themen" and no select-all: every topic ticked is not the same as
  none, it drops the untagged drafts and every row without a topic. A
  chosen value the menu lacks stays drawn, ticked. Not in the „Filter"
  count nor its chips: the button itself says it. Usable under „Ohne
  Entwurf" too (maintainer, 15.12.2026, in the branch's review; until then
  dashed with the Ministerium's reason): the open Vorlagen without a draft
  carry topics, and the laws without one step back with the scope
  sentence. A list of the Länder has
  no such button (10.12.2026; it stood there dashed, „without the Bund",
  while one list held both), and a link's `?thema=` is dropped there.
- **The address carries the choice, and nothing stores it.** The parameter
  repeats, `?thema=A&thema=B`, in the menu's order, repeats dropped, at most
  25 (`/api/drafts` answers 400 above); a single value is `?thema=Bildung`
  as before. Values are never joined: labels carry commas. Neither cookie
  nor browser storage keeps it, because a stored narrowing would by default
  hide the drafts Parliament has not tagged yet, which are the newest, and
  every Verordnungsentwurf.
- **An untagged draft stays reachable.** The menu ends with „Noch ohne
  Thema" (`?thema=ohne`) while a draft of the period is untagged, and
  unless it is among the chosen, one „Nicht veröffentlicht" sentence counts
  the untagged drafts the other filters leave and links to them alone.
- **Under a topic stand the Ministerialentwürfe, the open Vorlagen and the
  Initiativanträge** (maintainer, 15.12.2026; until then the
  Ministerialentwürfe alone). Parliament gives every item its topics, and
  list 101, which the server reads once per period for the Vorlagen and
  the Anträge anyway, carries them in its column `THEMEN`
  (`topicsOfListCell`, the same three states as a draft's). Measured that
  day against the topics of the items' own records: 574 of 577 the same,
  the other three with more labels in the list than in records cached
  weeks before. The menu adds the labels the Vorlagen and Anträge carry
  beyond the drafts' as their answers arrive („Budget und Finanzen", which
  no draft of the period may carry; `topicMenuOf`), from the rows that can
  stand (the open Vorlagen without a draft, the Anträge) of the period
  chosen, and „Noch ohne Thema" and the sentences on untagged and unknown
  topics count all three kinds, as „Einträge". An Antrag a draft's row
  names stays out under every topic, whatever topic that draft carries, as
  it is out of the list without one; so `/bund`'s chip, which leaves it out
  the same way, counts the rows its link opens (found in the branch's
  review: the list had checked only the drafts the topic left).
  Verordnungsentwürfe, the Länder's drafts, the treaties and the laws
  without a draft stand under none; one „Nicht im Monitor" sentence says
  so wherever the view would hold such rows (`TOPIC_SCOPE_DE`), decided by
  what the view asks for, so it does not come and go while a half loads.
  The treaties carry `THEMEN` too and are not read for it yet. Under „Ohne
  Entwurf" the topic is cleared, as the Ministerium is.
- **The page filters by topic itself, the endpoint can too** (`topicMatches`,
  one predicate): `/bund/entwuerfe` cuts its Ministerialentwürfe as it searches
  them, so the sentences under a topic count what every other filter
  leaves, the search included, and a topic costs no request;
  `/api/drafts?thema=` filters the same way for every other caller. The
  menu is taken over the whole period before any filter, as the
  Ministerium's. One predicate everywhere, several topics included.
- **The page filters „Setzt EU-Recht um" itself too** (23.12.2026;
  `implementsEuLaw`, the predicate of `?eu=`): asked with the filter, the
  Bund's endpoints dropped the drafts it is not known of with those that
  are no EU matter, and the list could not say so. It now says of how many
  of the drafts the other controls leave it is not known, Bund and Länder
  in one sentence (`euUnknown`, `euUnknownDe`; what counts as known:
  `docs/decisions/eu.md`, D1), once every half the view shows is there, so
  the number does not grow under the reader. Ticking the filter costs no
  request; an address opened with it carries the whole period's rows, as
  the list without it does (about 250 KB more JSON before compression,
  GP XXVIII). The filtered feed's rows come the same way. Every filter
  starts the list at its first 50 rows again (`usePagedList` on the
  filters' `values`); the topic had not since the page filters it.
- **The homepage filtered its open list in place, and its count was the
  list's** (03.12.2026 to 10.12.2026, when the box left the homepage; an old
  `/?thema=` link lands on the list with its topics). The Bund's open list carries the button „Themen"
  of `/bund/entwuerfe` in its head, its panel open from the start: each topic of the open
  drafts with the rows it holds and „Noch ohne Thema" while one is
  untagged. Open, because it holds only the open drafts' topics, a
  handful, and a reader should see what is there without a press; on
  `/bund/entwuerfe` it holds the period's twenty and starts closed. One button
  in both, so the control reads as one and folds away; folded, it still
  names the choice. The start is not stored or written to the address.
  The other boxes, the Länder's open list among them, do not react to the
  choice and carry none. Ticked, the box shows the Ministerialentwürfe that
  carry a chosen topic; the Verordnungsentwürfe step back (until
  10.12.2026 the Länder's rows too, which stood in the same box), the
  scope sentence stands under the chips, and the notes about halves the view does not hold
  (loading, failed) do not show — decided by the choice, not by the
  answers. The counts come from `topicCounts`, the menu's function, over
  the open drafts `/api/dashboard` holds, the carried-over ones included,
  as the list without a period gathers them; the heading's total is the
  filtered one, and its link opens the door's own list
  (`status=open&station=begutachtung`) with the same topics. `status=open`
  alone would add the drafts open in the Nationalrat, which these rows do
  not hold (`openDraftsUnder`, `openDoorHref`, asserted in
  `tests/doors.test.ts`; all three went with the box). The choice is `/?thema=…`, server-rendered,
  never stored, and the canonical address (the path) does not carry it.
  Without the topics at hand the rows stand unfiltered and the sentence of
  the list says so; a choice no open draft carries keeps its chip at 0 and
  the box says „Derzeit trägt kein offener Ministerialentwurf dieses
  Thema." — only while the topics are at hand.
- **`/bund` links the topics of everything open for a Stellungnahme**
  (maintainer, 15.12.2026; `TopicChoiceLinks`, `stellungTopicsOf`,
  `bundTopicLinks`). Directly under the sentence of „Stellung nehmen",
  above its three stations, behind one toggle „Themen anzeigen", closed at every
  width (maintainer, the same day; the house's quiet `Disclosure`, after an
  outlined button read as a form's dropdown): a chip per topic with how many rows carry it,
  „Noch ohne Thema" last while one is untagged, each a link to the list
  under „Stellungnahme möglich" and „Alle" with that topic
  (`/bund/entwuerfe?status=open&thema=…`, no period, as the block's
  heading links). The rows are the list's: the open Ministerialentwürfe at
  every station (the Begutachtung's from `/api/dashboard`, the Parliament
  stations' from `/api/drafts`, a draft open at two stations once), the
  open Vorlagen without a draft and the open Initiativanträge no draft's
  row names; each transform keeps a key and the topics per row, not the
  rows. Measured that day: 21 chips, each equal to the count line of the
  list its link opens. Drawn as the choice „Land" on `/laender`
  (`ChipLinks`, which both use), with nothing marked. It stood in the block
  „Begutachtung" for some hours of the same day, counting the
  Ministerialentwürfe in Begutachtung alone; once the Vorlagen and Anträge
  carried topics it moved up to the block whose stations it counts. One
  line under the chips says what the numbers count, that a row can carry
  several topics and that Verordnungsentwürfe carry none, so the chips are
  not read as adding up to the block's rows. Nothing while a source is on
  its way; a source that failed, or Ministerialentwürfe without their
  topics, and rows whose topics were not read are named in one „Gerade
  nicht abrufbar" note („das Thema von 3 Einträgen, die deshalb in den
  Zahlen fehlen").
  Links, not the list's tick boxes: the page filters nothing in place (the
  homepage did until 10.12.2026, which needed the choice in its address
  and a second set of box states), and a topic's list shows more than a
  narrowed preview of three rows could. Folded because open the 21 chips
  of that day took five lines on a laptop and fourteen on a 390 px phone
  above the first draft, the weight the homepage's always-open topics
  were rejected for (below); the button in the list's grammar
  (`TopicChips`), named by the action, not by a filter's state, and drawn
  from the first paint, its panel saying the topics are still loading, so
  it does not push the stations down when the late sources arrive. The
  chips stand in German order of their labels, never by their numbers.
  Rejected the same day: a row of chips per station (a topic up to three
  times, and a newcomer would have to tell the stations apart before
  choosing a topic), and the largest or smallest topics first or alone (an
  order by size is an editorial choice, and it hides or ranks the small
  topics a reader with a niche concern looks for).
- **A row prints its topics, and the search reads them** (an open
  Vorlage's and an Initiativantrag's row too since 15.12.2026,
  `openVorlageHaystack`, `antragHaystack`): one token of
  the identity line after the ministries, the labels in Parliament's order
  joined by „, " („BMASGPK · Gesundheit und Ernährung, Wirtschaft · Frist
  41 Tage"); a draft's page names them under the ministry, each a link,
  the commas outside the links. Commas only, also where a label has commas
  of its own („Klima, Umwelt und Energie"): Parliament's labels already
  list their parts with commas, so a comma list of labels loses nothing a
  reader needs, and where a label must stay whole it does — as a link on
  the draft's page, as a tick box in the filter. In a row one token keeps
  the topics together and apart from the facts beside them, which a dot
  between each did not.
- **`/bund/anliegen` filters by topic as `/bund/entwuerfe` does** (08.12.2026,
  maintainer; `anliegenTopicChips`, `filterAnliegenByTopic`). The same
  button „Themen" and its tick boxes, first in the row before „Nur
  offene"; several mean any of them; `?thema=` repeated, in the address
  only. Parliament's topics without „Parlament und Demokratie", which it
  gives every Anliegen (`anliegenOwnTopics`, `docs/decisions/anliegen.md`);
  „Noch ohne Thema" stands last while a row has no topic of its own. The
  menu is the rows of the chosen period and kind before „Nur offene" and
  the search; every Anliegen kind carries topics, so no scope sentence. A
  row whose record did not arrive has unknown topics: under a choice it
  matches none and one „Gerade nicht abrufbar" sentence counts it
  (`anliegenTopicUnknownDe`). The count line keeps the period's count and
  adds the topic's, as it adds the search's („· 21 zum Thema Bildung"). Not
  built: the „Nicht veröffentlicht" sentence that links the untagged rows,
  which `/bund/entwuerfe` has; the chip „Noch ohne Thema" reaches them.

## Search

- **Full-text search matches only what a result row shows.** A hit that sits
  only in a ministry's name is labelled and sorted last, not deleted
  (§12.31).
- **The full text searches the period in view: its Begutachtungen, open and
  closed, and its Regierungsvorlagen** (10.12.2026, maintainer;
  `begutSearchService.ts`, `regvSearchService.ts`, `regvJoin.ts`). Until
  then the running Begutachtungen only, and a law whose words stand only in
  its Erläuterungen was found nowhere: 405 d.B. had no Begutachtung, so „mittleres
  Management" had no record to stand in. RIS publishes the government's
  Vorlagen (`Applikation=RegV`, Gesetzestext, Erläuterungen,
  Textgegenüberstellung, Vorblatt) and searches them, filtered by the
  Ministerrat's day; the Begutachtungen have no period filter, so they come
  newest Frist first and are read until a page reaches before the period,
  500 at most, and a cut is said. Within a shared Frist day RIS pages
  unstably, so a record sent twice marks a day where another was skipped,
  and that day is asked again with the same words (`begutCollector`). A
  RegV record carries no d.B. number: a cached index per period joins it by exact long title (RIS's `Titel`; its
  `Kurztitel` is the short name in a third of the records) to the law it
  became, then to Parliament's record of the Vorlage. Measured that day:
  186 of the 198 Vorlagen of GP XXVIII joined; of the twelve left, six are
  Verordnungen of the Bundesregierung, which have no such page. A hit lands
  on the row the list shows for it: a Vorlage from a Ministerialentwurf on
  the draft's row, a law on its law row, else a row of the Vorlage itself
  (`viewOfSearchVorlage`); a hit and a row that lead to the same page are
  one (`splitByListed`). Status, station, Art and Ministerium cut a hit as
  they cut its row: a hit whose row the list shows is matched to it first
  and always kept, since the list's own predicates let the row through;
  only the rest are cut, by the list's rules for their kind, shared with
  the server where it filters (`fullTextHits.ts`, `canParticipate`,
  `draftMinistryCodes`). A draft hit carries its chain as the list's row
  does, and a Vorlage its station and whether its own record takes
  Stellungnahmen. Until the branch review (10.12.2026) a parallel rule set
  cut hits whose rows stood right above, and the page said the filters hid
  them. An earlier period's read starts at its own first page, found by
  halving: from page 1 a common word's later hits filled the 500. Two
  kinds of Vorlage without a row are said apart: one the complete join
  leaves without a page („Nicht im Monitor") and one whose page the reads
  of the moment cannot tell — the index, the station map or the laws not
  at hand, an index entry left undecided („Gerade nicht abrufbar",
  `placeVorlagen`). Hits past the cap of documents read get no place and
  no sentence about one (`located`). A span of the reader's own, a
  Land's own period, „Setzt EU-Recht um" and the options of laws that came
  as a motion or from a Land do not run it. Said, never silent: Vorlagen
  RIS found that join to no page („Nicht im Monitor"), Vorlagen that could
  not be searched („Gerade nicht abrufbar"), a cut Begutachtung read. An
  Initiativantrag and a committee's motion are not in RIS, so their
  Begründung stays unsearched. Rejected: an index of the texts of our own
  (below), and a join by similar title.
- **The list search on a list of drafts is filtered on the page, with the same
  per-row predicate the endpoints use** (`shared/utils/searchHaystack.ts`,
  12.11.2026): one search, one code path, no refetch per term. The
  endpoints still accept `q` and answer with the rows the page shows for
  it. The row prints every alias the search reads.
- **A row is found by the Kundmachung it prints** (10.12.2026,
  `printedBgbl` in `shared/utils/searchHaystack.ts`): „22/2026" or „BGBl. I
  Nr. 22/2026" finds every row whose state names that number — a draft at
  the station Bundesgesetzblatt, a promulgated RIS record, Antrag or
  treaty — in the short form the row prints, and under the row's own
  condition. The laws without a draft searched theirs already. A federal
  law without a Gegenstand at Parliament has neither page nor row and is
  not found (below, „Every federal law with a page is a row under „Alle
  Arten""). The haystacks of every row kind stand together in
  `searchHaystack.ts`, so the server's `?q=` reads them as the page does:
  the RIS endpoint attaches each record's outcome before it filters.
- **The site search (`/suche`, 17.11.2026) answers per list, never pooled,
  and by level** (10.12.2026, `SEARCH_GROUPS`, `SEARCH_LEVELS`). The
  homepage's field leads there. A heading per level, top down as the
  header (EU, Bund, Länder), and its lists under it, each under its own
  name: the Commission's windows on `/eu/vorhaben`, the three lists of
  `/eu-recht` and the Citizens' Initiatives on
  `/eu/anliegen`; the Bund's „Entwürfe, Anträge und Gesetze" and its
  Anliegen; the Länder's „Entwürfe, Anträge und Gesetze" (maintainer,
  19.12.2026: „Entwürfe und Gesetze" until then, while the groups held
  Initiativanträge, Staatsverträge and Vorlagen and counted „Einträge").
  Each group shows its list's own count and
  first rows and links into the list with the term set. No ranking across
  groups, no total. Rule and words: `app/utils/siteSearch.ts`.
  - **A group's rows come from its list's own code,** so the counts are the
    list's: the Bund's and the Länder's drafts are two answers, each through
    `useDraftList` with its page's fixed sources (`SEARCH_DRAFT_SOURCES`;
    its filters read `/suche`'s address without writing it, `syncUrl:
    false`), the Anliegen through `anliegenSearchRows` (open and closed,
    the link carries `alle=1`), the EU lists through their view functions
    and `haystack`, the acts with every source as `/eu-recht` shows them. A
    count here that differs from the list behind its link is a defect.
    Measured for „steuer", 10.12.2026: the Bund 7 Gesetzesentwürfe, 6
    Verordnungsentwürfe and 1 Gesetz mit Ausschussbegutachtung, the Länder
    2 Gesetzesentwürfe and 1 Landesgesetz, on `/suche` and on the list
    alike.
    Since 18.12.2026 a group of several terms states the total and its word instead („14 Einträge", `countSummary`), and the list behind its link opens the breakdown.
  - **The page reads no choice of sources:** `?quellen=` on `/suche` is
    ignored, and an old link that carries it shows every group. The
    Länder's notes (a Land not read, its laws without a draft, an entry a
    Land's list names without the Landtag's number) stand in the Länder's
    answer only.
  - **The Bund's answer carries the full text too** (11.12.2026), by the
    list's own `useFullTextSearch`: the Bund's period the list opens on,
    its Begutachtungen and Regierungsvorlagen, its debounce (700 ms), its
    three characters and its lazy request to RIS. A draft hit by title and
    text stands once, in the rows above with its passage; the rest stand in
    a box of their own, „Außerdem im Text der Entwürfe und
    Regierungsvorlagen", never pooled into the count, its first five rows
    and „Alle … in der Liste" onto the list's block (`#volltext`), as every
    answer. Its gaps are the list's, by the same component
    (`FullTextGapNotes`), and „kommt nicht vor" stands only where every
    part was searched (`fullTextComplete`); a failed request is a gap line.
    Until then the full text stayed on `/bund/entwuerfe` because it costs a
    request, and a sentence under the link said so; a reader who typed
    „Klimaschutz" saw no Bund draft while an open one carried the word in
    its text.
  - **The link under an answer leads on as every such link does:** quiet at
    rest, „→" after its words (11.12.2026; it was underlined, without the
    arrow). The door rows of the empty page keep no arrow, as rows.
  - **A list that could not be read or is still loading says so on its own
    line;** only lists that answered can stand in „Nichts gefunden in: …".
  - **`/eu?q=` and `/eu/anliegen?q=` seed every list's field on arrival** and are not
    written back (`useArrivalQuery`). A list with deadline tabs opens on
    „Abgelaufen" when only that tab holds a hit. The tab is derived from
    the answer, not set by a watcher, so the server render and hydration
    agree.
  - **Before a term the page lists where the answers come from** (11.12.2026):
    the answers' frame, a section per level under the same headings, and in
    it each list as a door (`DoorRow`, no status) to it without a term.
    Links only, no counts, so nothing loads and
    nothing can fail. Rejected: example terms as links, because choosing
    them is an editorial act and a term that stops matching leads to an
    empty answer.
  - **A row marks the term in its second line too** (11.12.2026): the EU's
    rows match in the subject printed there, and unmarked they did not say
    why they stood.
  - **The term is never stored:** the page-view count keeps the path alone
    (class `suche`). Result pages are `noindex`.
  - Rejected: a scope dropdown beside the field, because it asks for the
    site's object types before the reader knows them. A dropdown of grouped
    rows instead of a page, because without JavaScript, without an address
    and without room for gap lines the answer gets lost. A later dropdown
    may show the groups' counts as links, with Enter opening the page.

## Rejected alternatives

- **The route as tick boxes, „Eingebracht als", with a Klub select beside
  it** (18.12.2026, for some hours). It asked how a text came in, where the
  reader asks who brought it in, and needed the Ministerium as a second,
  separate select for the same question.
- **Chips „Ministerien" or „Klubs" that only switched the second select**
  (18.12.2026, for some hours, `RadioChips`). Switching the kind changed
  nothing in the list; the maintainer wants the kind to filter by itself.
- **Tick boxes for the kinds were chosen; a single choice was weighed and
  dropped the same day** (18.12.2026): a single choice could not show
  Klubs and Ausschüsse together, which the block „Offene Anträge" on
  `/bund` needs.

- **„Ministerium" and „Eingebracht von" as two selects that narrow
  together** (18.12.2026, for some hours). True for 7 of 675 rows, and two
  selects for one question. Weighed and dropped the same day with it: one
  select with two groups (on a phone the second group sits below the first
  screen of the list), two selects joined by „oder" (choosing in one resets
  the other behind the reader's back), and the two selects blocking each
  other (dashed controls, the form of 17.12.2026, next entry). Since the
  same evening a Ministerium and a Klub set stand together again, each the
  value of its kind of „Eingebracht von", and the list is their union,
  never their intersection.

- **`/bund`'s block of open motions by the governing Klubs** (17. to
  18.12.2026): „Offene Anträge von NEOS, ÖVP und SPÖ und der Ausschüsse",
  the Initiativanträge of exactly the governing Klubs' set, chosen from a
  hand-kept table of governments per period (`governingKlubs.ts`, from the
  Bundeskanzleramt's „Regierungen seit 1945"), with a sentence naming the
  source and, where the table held no Klubs, „Nicht im Monitor: welche
  Klubs in dieser Gesetzgebungsperiode die Bundesregierung bilden; …". The
  monitor picked parties by who governs, which `framing.md` rules out („A
  Klub is never derived from a minister, a ministry or a coalition"), and
  it needed a table someone had to keep. The block stays, for all open
  Anträge.

- **„Eingebracht von" and „Ministerium" or „Setzt EU-Recht um" blocking
  each other** (17. to 18.12.2026). Beside a Ministerium or the EU value
  the Klub select stood dashed („Anträge sind keinem Ministerium
  zugeordnet", „nicht mit „Setzt EU-Recht um“"), a set from a link
  filtered nothing and one line said so, and under a set „Ministerium"
  stood dashed. It held while no row carried both a Ministerium and
  Klubs, so both together were always empty. Since the drafts that came as
  an Antrag carry their Antrag's Klubs, the combination has a true answer,
  and the maintainer wants each filter usable alone and together, with no
  dashed control between the two.

- **Under a set of „Eingebracht von", the Antrag in place of the draft
  whose text it carried** (18.12.2026, morning, to the same evening): the
  draft's row stepped back and the Antrag was to stand itself, under its
  Klubs. Two faults. `/api/antraege` keeps such an Antrag out of its items,
  so six of the seven stood in neither place: under
  `weg=initiativantrag&eingebracht=NEOS,ÖVP,SPÖ` „1162/A" found „0
  Initiativanträge", and the Methode's sentence was untrue. And 416/A,
  which the answer kept as an item because it is a stated successor and
  no inferred route, was kept out only beside the drafts in view: under a
  set, or a search that left 2/ME out („416/A"), it stood as a row of its
  own, where the default list holds it as 2/ME's row — against „every
  control only narrows" and „one row per item". Before that, 416/A stood
  in neither under a set.

- **A control that cannot apply drawn disabled, with its reason in a
  line under the controls** (built 18.12.2026 and replaced the same day;
  the coordinator's first specification). Salzburg's list drew three dashed
  chips and „Regierungsvorlage und Initiativantrag: nur mit „Ohne
  Entwurf“. Ausschussantrag: nur für Gesetze des Bundes.", „Verordnungen"
  four dashed controls and „„Entwurf“ und „Im Nationalrat eingebracht als
  …“: nur für Gesetze.", and „Eingebracht von" stood dashed „nicht mit
  „Mit Entwurf“". It was what the maintainer had rejected that day („each
  view draws the select that fits its rows") and against a list's head
  holding only what applies to all its rows: dead controls that a reader
  must read past. The dashed state stays for a value the data, not the
  view, keeps from applying.
- **One select „Art" for kind, draft and route** (14.11. to 18.12.2026,
  replaced by three controls; maintainer). It held fourteen options in
  three groups: a table flattened into a list, crossing whether a draft
  went through a Begutachtung with how the text reached the Nationalrat and
  with the kind of norm. „Initiativantrag" stood in three options with
  three row sets („Gesetzesentwürfe, als Initiativantrag eingebracht",
  „Initiativanträge ohne Entwurf", „Alle Initiativanträge"); several
  options held seven rows or fewer; the group „Im Nationalrat" was the
  leftover of what fitted neither „Mit" nor „Ohne Entwurf"; and the
  combinations it had no option for (all Gesetze, every Regierungsvorlage,
  two routes) could not be chosen at all.
- **A select „Eingebracht von" of Klubs and „Ausschüsse" together**
  (17. to 18.12.2026, never shipped; maintainer). It mixed movers with a
  kind of motion, offered the governing Klubs first and „… und
  Ausschüsse" as a keyword, and needed cross-rules with „Art", the status
  and „Ministerium" (which select stood under which Art, which options
  stood only under „Stellungnahme möglich", which values dropped their
  committees). The committees' motions are the route „Ausschussantrag";
  the select holds Klubs only.
- **The route as a legend and three chips** (built 18.12.2026 and
  replaced the same day; maintainer): „Im Nationalrat eingebracht als"
  („Im Landtag …") before „Regierungsvorlage", „Initiativantrag",
  „Ausschussantrag". The maintainer did not want the label text on the
  page.
- **The route as bare chips, without a label** (considered the same day):
  a chip „Regierungsvorlage" would stand right under the station tab
  „Regierungsvorlage", one word for two things (the tab says where a
  draft stands now, the chip how a text came in). A button that names its
  own question, as every other control of the panel does, solves both.

- **A semicolon between a draft's topics wherever a label carries a comma**
  (built and dropped 03.12.2026): correct typography, but heavier than the
  ambiguity it removed.
- **The homepage's topics as an always-open line of chips without a
  button** (built and replaced 03.12.2026): it could not be folded, and on
  a phone it took five lines above the first draft. The button with its
  panel open from the start replaced it.
- **A select „Thema" in the „Filter" panel** (built 03.12.2026, replaced
  03.12.2026). A select takes one topic; a tick box per topic lets a reader
  with two concerns choose both, and the control stands at what it changes,
  in the row that narrows, not behind „Filter".

- **Our own full-text index.** RIS already indexes the full text; a copy
  means operating it (§12.31).
- **Full-text search over all periods.** A different question; the archive is
  linked at RIS (§12.31).
- **Caching search results by query.** Unbounded keys in a RAM cache; the
  documents are cached instead (§12.31).
- **A separate list or route for drafts without a Gegenstand.** One list with
  separate counts (§12.19).
- **A separate „Neu" list, or sorting by title.** A third of titles start
  with „Änderung" or „Verordnung"; the marker and the feed cover it (§12.22).
- **Pagination that takes rows out of the DOM.** Every organisation's name
  stays in the SSR HTML so the organisation can find itself (§12.15).
- **Truncating titles.** Official titles put the distinguishing part at the
  end (§12.28).
- **A table of the nine Länder at the top of `/laender`** (built and
  replaced 10.12.2026, `LaenderOverview`): a row per Land, its name the
  link to the Land's list, what is open there at the row's end, and all
  nine Länder's drafts under it. It showed the nine Länder twice on one
  page, and a page per Land with a back link read as nine separate lists
  of which `/laender` was the index. The choice „Land" at the list's head
  replaced it, with the same counts.
- **A level's row with the first row of its own list** (variant „D",
  11.12.2026, replaced the same day by the tiles; before it from
  10.12.2026 the same five rows without the box). Under each level's
  label and sentence the box its page draws, cut to one row, the Bund's
  with a line of Parliament's topics, and Wege and Daten as two rows
  under the levels. Three reasons it went: the single entry pulled the
  click and left readers on one draft instead of the level's lists; the
  level's name above a box no longer read as a door; and the line per
  level with its deadline read as an afterthought. The topics left with
  it: the earlier „topics as an always-open line" stays rejected (above),
  and the topics live on the Bund list's filter. `homeTopicRedirect`
  keeps the old `/?thema=` addresses.
- **The homepage as two chapters by level** (16.11.2026 to 10.12.2026,
  replaced by the five rows). „Jetzt mitreden" held the doors, the ways of
  taking part open today, grouped EU · Bund · Länder under the header's
  words: the Bund's and the Länder's open lists expanded, the others one
  row each with what is open; „Was daraus wurde" held the EU's row to the
  acts the period's drafts carry out, the Bund's newest laws and ranking,
  and the Länder's newest laws, for the Länder chosen in the boxes' chips
  (`SourceChips`, the site's one cookie `quellen`). Three reasons it went:
  EU, Bund and Länder repeated in each chapter; the page was 5,139 px tall
  at 1,280 px and 9,168 px on a 390 px phone, the Länder's newest laws
  past 6,900 px there; and the lists it showed now stand on the levels'
  pages, one click away, each in the words and rules it had. The door
  „Stellung nehmen im Parlament" moved under the Bund's drafts, the EU's
  acts row was not carried over (`/eu` names „EU-Recht in Österreich"),
  and the chips and the cookie went (`docs/decisions/legal.md`).
- **The homepage as one grid** (built and withdrawn 10.12.2026). The two
  chapters by level name each level twice, so the page was rebuilt with
  the levels as the rows of one grid and „Jetzt mitreden" and „Was daraus
  wurde" as its columns: every door and every item a link row with its
  status, the three lists of „Was daraus wurde" behind their rows, and
  under the grid only the two open lists. It named each level once and was
  shorter (3,025 px at 1,280 px and 5,363 px on a 390 px phone). Seen
  built, it did not hold: eleven bold link labels with a chip or a grey
  line under each stood in one block with no resting point, the cells were
  of unequal height, and the whole read as a list of links, not as a page.
  The five rows name each level once with one number each, and leave the
  lists to the levels' pages.
- **Moving the homepage's follow-up sections above „Jetzt im Parlament"**
  (27.11.2026). It would shorten the way to them from 2,221 px to about
  1,470 px, but the heading promises taking part first, and taking part is
  the half with a deadline.
- **For now: a page `/ressorts`, a view per organisation, citation aliases**
  (UI review, 27.08.2026). Filters by outcome or state, a share image per
  page and base rates wait on funding (CLAUDE.md, „Deferred on purpose").
