---
paths:
  - "app/pages/{index,suche}.vue"
  - "app/pages/entwuerfe/index.vue"
  - "app/pages/anliegen/index.vue"
  - "app/composables/{useDraftList,useDraftFilters,useFullTextSearch,useArrivalQuery,usePagedList}.ts"
  - "app/utils/{doors,draftFilters,siteSearch,listState,entryView,pagedList,topics}.ts"
  - "app/components/{entry,search}/**"
  - "app/components/ui/{SpanSelect,SpanCutNote,DateRangeButton}.vue"
  - "shared/utils/{searchHaystack,periodCalendar,draftOrder,queryParams,topics}.ts"
  - "server/utils/parliament/{topics,topicsService}.ts"
  - "server/api/suche.get.ts"
  - "server/utils/search/**"
  - "server/api/dashboard/**"
  - "server/api/dashboard.get.ts"
---

# The lists, the homepage and search

The lists (`/entwuerfe`, `/anliegen`), their filters and spans, the homepage
and the site search. What an entry holds, and the other areas:
`docs/decisions.md`. How a list loads and what its notes say:
`docs/decisions/ui.md`.

## The lists and the homepage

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
  page can produce two at once, so a link may not either. The homepage's
  door „Stellung nehmen im Parlament" opens „Parlament / Landtag". Under
  „Stellungnahme möglich" each of the two tabs alone points to the other
  with the rows it holds under the same filters („1 weitere unter
  „Parlament / Landtag“ →", `otherOpenStation`), counted by the same steps
  as the list's own rows and left out while a part of the count is loading
  or failed, never „0 weitere".
- **Between the open window and the law, rows without a draft are named,
  not dropped** (`withoutDraftGapDe`, 16.11.2026). A Regierungsvorlage
  without a draft, an Ausschussantrag and a Gesetzesantrag aus dem
  Bundesrat are no row of any source there (beschlossen, abgelehnt,
  verfallen); under „Regierungsvorlage" and „Parlament / Landtag" without
  „Stellungnahme möglich" one „Nicht im Monitor" sentence names them in one
  line. The states it means and where the Initiativanträge stand are the
  list's „Methode" (`MethodEntwurfsliste`).
- **The homepage: act first, then follow** (16.11.2026, `app/utils/doors.ts`).
  Four objects take part on their own rails (a draft, an Anliegen, an EU
  act, a Citizens' Initiative), so the page is not organised along one
  object's stations. „Jetzt mitreden" holds the doors, the ways of taking
  part open today (`/wege` made live): the first, „Stellung nehmen zu einem
  Entwurf", expanded into the open list; the others one row each, with what
  is open and a link to its list. A door's count stands only once its source
  answered: loading words while it is on its way, a gap sentence after a
  failure, „derzeit keine" in words for a true zero, and it is the number
  the linked list states, from the function that list counts with; where
  that list prints no single number for the set, the door says „Derzeit
  möglich" without a number (Stellung nehmen im Parlament: the list splits
  it by kind). The first door is a section head like the lists under
  „Was daraus wurde" (ink, „Alle N offenen Entwürfe →" its one way out);
  the other four are rows a step below it, the label blue and the whole row
  its target (one link stretched over the row, hover underlines the label),
  each ending in a blue „→" after its status, always shown. Each of the
  four rows is bounded by a hairline above and below, so each target shows
  where it begins and ends; no line above the first door (maintainer,
  16.11.2026). „Was daraus wurde" holds the newest laws, then the ranking:
  what changes after every plenary week above what spans the whole period
  (maintainer, 17.11.2026). „Beschlossen, noch nicht kundgemacht" is on
  `/entwuerfe` only. Doors are data tagged with their jurisdiction
  (`WEGE_STATE`, `'eu'`), so a country's segment (`/at`) and a second
  country are configuration.

## „Ohne Entwurf" and the select „Art"

- **Every law gets a page; no row links out.** A Land's law without a joined
  draft is a row of the Länder list by default, its page built from RIS; a
  law with a joined draft moves to the draft's page (301). The register's
  reach decides the wording, not whether a law is a row: before it a plain
  „Landesgesetz", counted under its own term and never added to „ohne
  zugeordneten Entwurf". The Bund's laws without a Ministerialentwurf stand
  in the default list too; „Ohne Entwurf" only narrows to them.
- **Every federal law with a page is a row under „Alle Arten"** (10.12.2026,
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
- **„Ohne Entwurf", whatever the sources (14.11.2026).** It holds at both
  levels (no Ministerialentwurf; no draft in Salzburg's register), and it
  never switches with the selection: „Ohne Ministerialentwurf" was false
  beside a Land, „Ohne Begutachtung" false for the Ausschussbegutachtung
  rows. The precise claim stays on the row. A chosen Land that cannot answer
  is named above the rows: under it its laws are not shown.
- **One select „Art", in the path graphic's words** (14.11.2026,
  `ART_CHOICES`): „Alle Arten"; „Mit Entwurf": Gesetzes-, Verordnungs-,
  Andere Entwürfe (the last only while the view holds one); „Ohne Entwurf":
  Alle ohne Entwurf, Regierungsvorlagen ohne Entwurf, Initiativanträge ohne
  Entwurf, Landesgesetze ohne zugeordneten Entwurf (the last only with a
  Land). „Gesetzesentwürfe" holds drafts only. URL: `art` +
  `begutachtung=ohne`, with `art=andere` and
  `begutachtung=ohne&art=landesgesetz`; a mismatched pair drops. „Alle ohne
  Entwurf" keeps the meaning of Bund and Salzburg's „ohne Begutachtung" and
  is therefore smaller than its group: the Landesgesetze option takes every
  Land's law the count line calls „ohne zugeordneten Entwurf", which claims
  nothing about a Begutachtung, and never a plain „Landesgesetz" before the
  register's reach (those are counted in a note).
- **An option that cannot apply stands disabled and names its reason after
  its label in short words** („– gerade nicht abrufbar"), since a greyed
  option without a word reads as a broken menu and a disabled option gives
  a screen reader no tooltip; a link that asks for it gets „Alle Arten" and
  one note naming the long reason. An option's availability is known before
  it is chosen: what the sources alone rule out (no Bund and no Salzburg,
  no Land, no Bund for „Andere") is disabled on the first render,
  server-side too; what only an answer can tell (the Bund's laws, else
  Salzburg's) is asked for under every option, the four draft options
  included, and stays enabled until the answer says otherwise — unknown is
  not unavailable. An answer the page will ask again for (`pending`, or
  `unread` while its retries last; for Salzburg statements still being
  read) is unknown too: the options stay enabled and the list says „noch
  geladen" under them; only the answer after the last retry disables. A
  Land's law whose „ohne Begutachtung" could not be read (`unread`, or
  `pending` after the last retry) is not dropped from the group's options
  in silence: the list counts it per Land in one „Gerade nicht abrufbar"
  sentence (`ohneUnreadCounts`). Under a draft option those answers are
  never shown, counted or announced, and the open Vorlagen, which decide
  nothing, are not fetched (`withoutDraftRequests`).
- **„Alle mit Entwurf" is exactly its group's sum** (`begutachtung=mit`,
  first of „Mit Entwurf"): every draft, no row without one; beside a draft
  kind the parameter drops. „Gesetzesentwürfe, als Initiativantrag
  eingebracht" (`art=als-antrag`, after „Gesetzesentwürfe") is not part of
  that sum but a subset of both: the Bund's Ministerialentwürfe whose row
  says „als Initiativantrag …" (`antragRouteCitation`, the row's own
  condition). It is the list's one filter on an inferred fact (the wording
  match of `motionPath.ts`, plus the stated successor of a Beschluss not
  promulgated), and its rows state the route themselves; outside the
  periods the table covers, or without the chains, it stands disabled with
  its reason, never as an empty list. „Gesetzesentwürfe, als
  Ausschussantrag eingebracht" (`art=als-ausschussantrag`, 04.12.2026,
  maintainer's decision: a row and an option of its own) is its sibling for
  the committee's own motion (`committeeRouteCitation`), the same kind of
  subset; it is matched live for the running period only, so another period
  disables it („nur für die laufende GP erfasst"). The two never share a
  row, and „als Initiativantrag" stays true to its name. Where the rows'
  chains were built before the live match finished (`/api/drafts`'
  `routesCheckedThrough`, for up to ten minutes after a cold start), a row
  may still lack its route: both options then stand disabled as „wird
  gerade eingelesen" (`routeRowsReason`), never as „0 Gesetzesentwürfe".

## The span select

- **The list filters by a time span; the Bund's GP names it** (14.11.2026).
  The Länder have periods of their own, so a Land's draft falls into the
  span in which its Begutachtung began, both ends inclusive (`gpWindow`,
  `readLaenderInWindow`). The select „Zeitraum" states the dates („seit
  24.10.2024 (GP XXVIII)", `gpSpanLabelDe`) instead of a note explaining
  the rule; value and `?gp=` stay the GP code. Not per-Land period
  selectors: ten controls for one question, and spans that compare with
  nothing. A Land's own periods are offered where one Land is in view
  alone (next entry).
- **Which spans the select offers follows the sources; one control, one
  calendar** (14.11.2026, `shared/utils/periodCalendar.ts`). The Bund among
  the sources, alone or with Länder: the Bund's periods as above. Exactly one
  Land and no Bund: that Land's own Landtag periods, named as the Land names
  them („seit … (17. Gesetzgebungsperiode)"), each from the constituent
  sitting to the day before the next, the newest open-ended; then the Bund's
  spans its calendar does not reach back to. Several Länder and no Bund: the
  Bund's spans by their dates alone — no period name, since none is theirs.
  A Land whose calendar is empty, or does not reach back to the span, gets
  the third case: that is the permanent behaviour for an unverified Land, not
  a stub. A date enters the calendar only with two agreeing sources
  (`docs/research/landtagsperioden.md`); the server's window, the labels and
  the tests read the same rows, the tests on fixture calendars. URL: `?gp=`
  stays the value of every Bund span, dates-only included; a Land period is
  `?landtag=sbg-17` (Land code, ordinal), read in either case and checked
  against the calendar. Each applies only in its view; a value the sources do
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
  `SpanCutNote`): /entwuerfe and /anliegen. On /anliegen a row falls in by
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
  So a missing key reads as „not tagged yet". The topics ride in the
  station map's build, which holds every draft's record already: no
  request of their own.
- **Without the map the topic filter is not applied** (`topicsAvailable`,
  the rule of „Setzt EU-Recht um"): the Ministerialentwürfe stand
  unfiltered and one „Gerade nicht abrufbar" sentence says so. With it, a
  draft whose topics are unknown matches no topic and is counted in a
  sentence of its own, never dropped in silence.
- **A tick box per topic, and several mean OR** (03.12.2026,
  `TopicChips`). On `/entwuerfe` one button „Themen", the first control of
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
  count nor its chips: the button itself says it. Unavailable, dashed with
  the Ministerium's reasons, without the Bund and under „Ohne Entwurf".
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
- **Under a topic only Ministerialentwürfe stand.** Verordnungsentwürfe,
  the Länder's drafts, the Vorlagen, Anträge and treaties and the laws
  without a draft stand under none: Parliament assigns the topic, and in
  this list only to a Ministerialentwurf. One „Nicht im Monitor" sentence
  says so wherever the view would hold such rows, decided by what the view
  asks for, so it does not come and go while a half loads; the Länder chips
  name their reason, as under a Ministerium. Under „Ohne Entwurf" the
  topic is cleared, as the Ministerium is.
- **The page filters by topic itself, the endpoint can too** (`topicMatches`,
  one predicate): `/entwuerfe` cuts its Ministerialentwürfe as it searches
  them, so the sentences under a topic count what every other filter
  leaves, the search included, and a topic costs no request;
  `/api/drafts?thema=` filters the same way for every other caller. The
  menu is taken over the whole period before any filter, as the
  Ministerium's. One predicate everywhere, several topics included.
- **The homepage filters its open list in place, and its count is the
  list's** (03.12.2026). The first box's head carries the button „Themen"
  of `/entwuerfe`, its panel open from the start: each topic of the open
  drafts with the rows it holds and „Noch ohne Thema" while one is
  untagged. Open, because it holds only the open drafts' topics, a
  handful, and a reader should see what is there without a press; on
  `/entwuerfe` it holds the period's twenty and starts closed. One button
  in both, so the control reads as one and folds away; folded, it still
  names the choice. The start is not stored or written to the address.
  The other two boxes do not react to the choice and carry none. Ticked, the box shows the Ministerialentwürfe that
  carry a chosen topic; the Verordnungsentwürfe and the Länder's rows step
  back, the „Länder" button is dashed with its reason, the scope sentence
  stands under the chips, and the notes about halves the view does not hold
  (loading, failed) do not show — decided by the choice, not by the
  answers. The counts come from `topicCounts`, the menu's function, over
  the open drafts `/api/dashboard` holds, the carried-over ones included,
  as the list without a period gathers them; the heading's total is the
  filtered one, and its link opens the door's own list
  (`status=open&station=begutachtung`) with the same topics. `status=open`
  alone would add the drafts open in the Nationalrat, which these rows do
  not hold (`openDraftsUnder`, `openDoorHref`, asserted in
  `tests/doors.test.ts`). The choice is `/?thema=…`, server-rendered,
  never stored, and the canonical address (the path) does not carry it.
  Without the topics at hand the rows stand unfiltered and the sentence of
  the list says so; a choice no open draft carries keeps its chip at 0 and
  the box says „Derzeit trägt kein offener Ministerialentwurf dieses
  Thema." — only while the topics are at hand.
- **A row prints its topics, and the search reads them**: one token of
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
- **`/anliegen` filters by topic as `/entwuerfe` does** (08.12.2026,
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
  which `/entwuerfe` has; the chip „Noch ohne Thema" reaches them.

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
- **The list search on `/entwuerfe` is filtered on the page, with the same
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
- **The site search (`/suche`, 17.11.2026) answers per list, never pooled.**
  The homepage's field leads there. Groups: Entwürfe und Gesetze, Anliegen,
  and each of the EU page's five lists. Each group shows its list's own
  count and first rows and links into the list with the term set. No
  ranking across groups, no total. Rule and words: `app/utils/siteSearch.ts`.
  - **A group's rows come from its list's own code,** so the counts are the
    list's: the draft list through `useDraftList` (its filters read
    `/suche`'s address without writing it, `syncUrl: false`), the Anliegen
    through `anliegenSearchRows` (open and closed, the link carries
    `alle=1`), the EU lists through their view functions and `haystack`. A
    count here that differs from the list behind its link is a defect.
  - **The full text of the Bund's drafts and Vorlagen stays on `/entwuerfe`:**
    it costs a request to RIS. The drafts group says the list searches it.
  - **A list that could not be read or is still loading says so on its own
    line;** only lists that answered can stand in „Nichts gefunden in: …".
  - **`/eu-recht?q=` seeds every list's field on arrival** and is not
    written back (`useArrivalQuery`). A list with deadline tabs opens on
    „Abgelaufen" when only that tab holds a hit. The tab is derived from
    the answer, not set by a watcher, so the server render and hydration
    agree.
  - **The term is never stored:** the page-view count keeps the path alone
    (class `suche`). Result pages are `noindex`.
  - Rejected: a scope dropdown beside the field, because it asks for the
    site's object types before the reader knows them. A dropdown of grouped
    rows instead of a page, because without JavaScript, without an address
    and without room for gap lines the answer gets lost. A later dropdown
    may show the groups' counts as links, with Enter opening the page.

## Rejected alternatives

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
- **Moving the homepage's follow-up sections above „Jetzt im Parlament"**
  (27.11.2026). It would shorten the way to them from 2,221 px to about
  1,470 px, but the heading promises taking part first, and taking part is
  the half with a deadline.
- **For now: a page `/ressorts`, a view per organisation, citation aliases**
  (UI review, 27.08.2026). Filters by outcome or state, a share image per
  page and base rates wait on funding (CLAUDE.md, „Deferred on purpose").
