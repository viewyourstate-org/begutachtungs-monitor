---
paths:
  - "nuxt.config.ts"
  - "server/utils/{upstream,cache,http}/**"
  - "server/utils/laender/session.ts"
  - "server/utils/feeds.ts"
  - "server/routes/**"
  - "deploy/**"
  - ".github/workflows/**"
  - "app/composables/{useDraftHalves,useLateFetch}.ts"
  - "app/utils/fetchKey.ts"
  - "server/middleware/**"
  - "server/plugins/**"
  - "server/utils/pool.ts"
  - "shared/utils/{formerPaths,pagePaths,closedSources}.ts"
---

# Foundations and operations

What the monitor runs on, which sources it may read and how it asks them,
its addresses, caches, feeds and alarms. The server itself (deploy, prewarm,
timers) stands in `deploy/README.md` and `deploy/infrastructure.md`, what
recurs in `docs/routines.md`. What an entry holds, and the other areas:
`docs/decisions.md`.

## What it runs on

- **A successor must be able to take over on one domain and one small
  server,** without the maintainer and without an organisation behind it.
  That is the reason for the ceiling of €100 a year: no recurring paid
  service beyond those two, and one domain for all countries (a country is a
  path segment). Anything that needs a bill of its own, as a synthesis of
  statement texts would, is a layer the core runs without; the ceiling binds
  the core.
- **Hosting only with EU-owned providers,** not in the EU regions of US
  hyperscalers (CLOUD Act). The npm registry at build time is the one
  documented compromise.

## Which source may be read

The licences and the open legal questions: `legal.md`. Which source each
Land is read from: `laender.md`.

- **A publisher is asked where its terms demand consent. What its terms
  allow, or say nothing about, is read with its source named, until the
  publisher says no** (maintainer). A consent that is demanded and a
  permission that is merely not stated are two things. For the second we
  found no provision that requires asking: a title, a day and a state are no
  works, official texts are free (§ 7 UrhG), and each of the nine Länder's
  acts on reuse bars a public body from using the database right (§ 76d UrhG)
  against it. Our reading, no legal advice; what it leaves open stands in
  `legal.md`, „Open questions".
- **What is not read stands in one list, `shared/utils/closedSources.ts`,**
  each entry with its reason. State of 26.12.2026:

  | Not read | Why | Until |
  |---|---|---|
  | Tirol's Landtagsevidenz (`lte.tirol.gv.at`) | the Landtag said no on 15.12.2026: no automated access, the petition overview included | the Landtag allows it |
  | Tirol's list of Gesetzesentwürfe (`www.tirol.gv.at`) | the Land's terms demand an application before any reuse | the Land agrees |
  | Kärnten's drafts, all on `www.ktn.gv.at` | `robots.txt` excludes programs, and the Impressum demands a written permission for every use | the Land allows it |
  | Niederösterreich's register of motions | the Landtag's Impressum demands a written permission | the permission is there |
  | Wien's register of motions (Infodat) | the city's Impressum demands consent; whether its exemption covers the Infodat is open | the consent is there |
  | Salzburg's register of motions (LPI) | not decided: its terms demand no consent and state that its pages are protected by copyright (`legal.md`) | the maintainer has decided |

  Tirol's Verordnungsentwürfe (data.gv.at, CC BY 4.0) and Kärnten's laws
  (RIS) go on.
- **One exception: the Land Niederösterreich's drafts on `www.noe.gv.at` are
  read, though its Impressum demands a written permission without exception**
  (maintainer). The Land has been asked since the beginning of December 2026
  and told that the monitor reads the page, and has not objected. `/quellen`
  says so. It is decided anew if no answer comes.
- **Two locks read that list, and switching a source on is removing its
  entry.** By address: the upstream client refuses it before anything is
  sent, under every policy and on every redirect hop (`fetchHopByHop`). By
  use: a reader is left out (`LAND_ANTRAG_READERS`, `readerOf`), because a
  register can share its address with drafts that are read. What the pages
  and filters say is read is derived from the list. The readers stay in the
  code with fixtures and tests, since their rules were measured. A link is
  no automated access, so the pages go on linking a closed source.
- **Rejected: asking every publisher first.** It turned a silent page into a
  closed one and kept from readers what the Landtage publish. Rejected too:
  a register of every source with its basis, a second place for what
  `/quellen` and `legal.md` say.
- **A `robots.txt` that excludes everything is a question to the publisher;
  a reader already running keeps reading, unless the publisher requires a
  written permission as well** (maintainer). The file alone leaves room for
  the question; beside a site's own words that every use needs its written
  permission it leaves none.
  - A publisher that says no, or a block, ends the reading, and the page
    says why. Tirol's Landtagsevidenz ended that way on the day of the
    answer.
  - A new source whose `robots.txt` excludes programs is asked before it
    ships. Until the publisher says yes it counts as „für Programme
    gesperrt" (maintainer; `vision.md`).
  - The file is a convention, not a licence term. It carries legal weight as
    a reservation against text and data mining (§ 42h Abs. 6 UrhG), and that
    bites only for what is no free official work (§ 7 UrhG). Landtag
    material is taken to be free; whether a draft in Begutachtung is one is
    open (`legal.md`); statement texts, where it would bite, are never
    fetched. A fetch for a page view is arguably no robot; the prewarm and
    the scheduled list reads are.
  - A file that does not answer states no reservation. `service.salzburg.gv.at`
    answered 503 for it, last on 19.12.2026 (RFC 9309 § 2.3.1.4 would have a
    crawler assume complete disallow). It is asked again before the Land is;
    should it answer excluding programs, the open question in `legal.md`
    applies there too.
- **Vorarlberg's documents are fetched only from a URL that a public page of
  the Land links at that moment.** The `robots.txt` of `vorarlberg.at`
  excludes `/documents/` and sets `Crawl-delay: 1`. Asked, the Land said that
  the exclusion is meant for search engines and AI bots, and allowed the
  monitor to fetch the documents (auf Anfrage, 11.12.2026) on that one
  condition, which keeps a version it has replaced from spreading.
  - The reader takes the URL from the list as last read (`sources.ts`),
    never from a stored one, and a draft gone from the list is gone here
    too. The list is at most half an hour old, up to three and a half hours
    for a visitor served while it is renewed; within that window a URL the
    Land has just unlinked can still be fetched once. Readings are keyed by
    the documents (`landDraftCacheKey`), so none links an old version's URL.
  - It binds the scripts too (maintainer): `corpus:eu-laender` fetches a
    document only when the list fetched in the same run links it. So will a
    reader of the page per Gesetzesvorhaben.
  - Whether the content may be reused the answer leaves open.
- **The archive job obeys `robots.txt`, whatever a reader may do**
  (maintainer; `deploy/bin/laender-archive.mjs`). It is a robot beyond
  argument: scheduled, in bulk, storing copies. Vorarlberg's yes does not
  change this, since old versions are what its condition is about. A host
  that answers 403 or 429 is left alone for the run. What the store holds
  against a rule leaves it only by hand, after the maintainer has read the
  list (`deploy/README.md`, „The Länder archive is cleaned by hand"): among
  the unnamed files are drafts a Land has since taken offline.

## How a source is asked

- **Upstream blocks are respected, not circumvented.** Every request names
  the monitor and its address (`USER_AGENT`), and that is never changed to
  get past a block. A probe of a Land's site goes through the shared session
  and its pace too (`laender/session.ts`, `SitePacer`).
  - Steiermark: one request every ten seconds, and a pause of two hours
    after a 403 that outlives a restart (`pauseFile.ts`), because a deploy
    that forgot it asked into the block again. Its closed periods are on
    disk (`stmkPastStore.ts`), so a restart does not read their drafts anew.
    PALLAST's web pages answer 403 and are not asked; the REST interface is,
    the way the operator named (`laender.md`).
  - EUR-Lex: the bot check is not bypassed, only the Cellar is queried.
  - A local test does not show where a firewall draws its line: after a
    deploy that adds or changes a session reader, the journal is read for
    403s.
- **The sitemap names a Land's draft pages only where a crawler's page views
  do no harm** (`LAENDER_NOT_NAMED`). A search engine opens every page a
  sitemap names, and a cold Land draft page reads the Land's site. So
  Steiermark is left out: at its pace a crawler would stand in the queue
  before a reader. The other Länder bore it: in the 14 days before
  08.12.2026, with programs already at their draft pages, only Steiermark
  answered a list read with a 403. Decided anew when Steiermark is read
  without a pace, or when another Land starts to refuse.
- **Every upstream read ends at its deadline, the wait for a slot included**
  (`readDeadlineOf`; the header of `upstream/fetch.ts` has the rules). A
  stalled Parliament once held every slot while each retry queued again at
  the back; the lists waited minutes and the watchdog restarted a healthy
  app. A read that dies in our own queue says „Warteschlange", so the queue
  never makes a source look slow and never hides that it was.
- **Parliament's records hold at most 12 of its 16 slots**
  (`LANE_CONCURRENCY`), so four stay free for the lists every page waits on.
  The cap sits in the client: a pool in a caller does not hold these reads,
  because their refreshes run on behind the answer, outside it.
- **An error is logged as a kind, never in the runtime's or the source's own
  words,** because an answer can name a person and the runtime quotes a body
  that is no JSON (`UpstreamUnreachableError.reason`, `failureReason.ts`). A
  Land's list may print its message, which is the gate's own sentence.
- **Every whole-list read is checked against the `count` of the same
  response,** every row against the requested period, and positional headers
  before anything is cached. Parliament's API silently ignores an unknown
  filter key, and `showAll` silently stops at 100,000 rows.
- **Pages of a paged read are fetched four at a time once page 1 states the
  total** (`upstream/pages.ts`). RIS's time grows with the hits on a page, so
  searches ask for pages of 20. Sequential on purpose: the Begut corpus
  (paced) and a Bundesgesetzblatt year (pages too large for the heap side by
  side); `tests/pages.test.ts` names them.
- **Units and scripts say `aktuell` and `vorperiode`, never a roman
  numeral:** in a unit file it turns wrong on the day nobody is looking.

## Pages that wait on several sources

- **No page waits on hundreds of upstream fetches.** Station maps are cached,
  prewarmed and read under a time budget; when it runs out, the list stays
  unfiltered and says so.
- **A list waits only for the half that carries it** (`useDraftHalves`,
  `useLateFetch`). The other halves get 2 s in the server's render, since a
  cold Länder read can take half a minute. A half still loading is named in
  the count line, never counted as 0, and rows that arrive later keep the
  reader's cut (`cutKeeping`).
- **A fetch that can be switched off carries its on/off state in its key**
  (`fetchKey`). Nuxt gives a later registration under a key the first one's
  options, `enabled` included. On an in-app page change the old page is
  still mounted, so a list stayed empty that a direct load filled.

## Addresses and the name

- **An address that goes away keeps working, for good.** It answers 301 to
  its nearest successor, never to the homepage: links in mails, newsletters
  and podcast notes do not expire. Its line in `successorPath`
  (`shared/utils/formerPaths.ts`) is never removed and its slug never reused.
  - One function and not redirect rules in `nuxt.config.ts`: a rule per move
    sends an old link through every move since, the function leads it to
    today's address in one step. It answers only for an address that was
    one; anything else is a 404. An old address kept as data is read through
    it too.
  - The former domain changes in the same step (`formerHosts`,
    `server/utils/http/addresses.ts`). `/api/`, `/_nuxt/`, the files under
    `public/` and every method but GET and HEAD go on being served there,
    because a tab opened before the move asks its own origin. So the former
    domain must keep leading to this server for as long as its links should
    work.
  - Where the same page moves, its class in the page count moves with it and
    the series goes on. A class without a page stays for the days already
    counted (`zaehlung/klassen.ts`).
  - Old anchors are not mapped: the fragment never reaches the server.
  - One exception (maintainer): `/statistik` became `/zugriffe` without a
    301; the word is kept free for another page.
- **A single page's address is level / what it is, in the plural / number**
  (maintainer): `/bund/entwuerfe/XXVIII/88`,
  `/laender/salzburg/gesetze/2026/57`. One module knows the scheme,
  `shared/utils/pagePaths.ts`, and every link goes through a helper that asks
  it (`pnpm check:rules`, `page-address`).
  - The path word is not the kind: types and API addresses keep the
    singular.
  - An address whose end is cut off leads to the list of its kind
    (`listOfShortenedPath`) with a 302, since a list of its own may take that
    address one day.
  - `/eu-recht` („EU-Recht in Österreich") stays outside: it counts drafts of
    the Bund and of the Länder and belongs to no one level.
- **A section's anchor does not repeat its page** (maintainer): `/ueber#a11y`,
  not `/ueber#about-a11y`. An old anchor answers only where it is kept on
  purpose: `/impressum#imp-license`, known to be linked from outside, and
  `/rechtslage#laender` (`formerId` of `ProseSection`); `/eu-recht` itself
  sends `#eu-fenster` and `#eu-buergerinitiativen` on to their lists.
- **The site is called Gesetzgebungsmonitor** (maintainer; one word,
  `shared/utils/siteName.ts`), since 25.12.2026. The former name,
  Begutachtungs-Monitor, was that of one stage, while the site follows a law
  from the EU draft to the Gesetzblatt.
  - Header, homepage title and feed titles say „vormals …" beside it until
    the end of March 2027 (`SITE_NAME_SHOWS_FORMER`). In the header that
    takes the motto's line, since three names stood there with both; the
    motto comes back then.
  - For good: the line on `/ueber` and the homepage's `alternateName`.
  - Kept on purpose, because a change would break something no reader sees:
    the identifiers in feeds and calendars (`FEED_UID_DOMAIN`), the
    robots.txt token beside the new one, the server's units and folders, and
    the repository on GitHub.
- **The move to `viewyourstate.org/at` is set aside** (maintainer,
  09.12.2026). It was meant for one application serving several countries,
  and no second country is planned.

## Caches and memory

- **A cache that pays an upstream round trip or a fan-out is served stale
  while it refreshes, up to a limit of its own** (`cache/ttl.ts`,
  `staleWithin` in `cache/stale.ts`); past the limit the request waits.
  Without it a quiet site makes a visitor pay 4 to 13 s at almost every
  expiry.
  - Never Nitro's plain `swr`, which serves an entry of any age.
  - Never for the Stellungnahmen: their count is a claim the page makes about
    now.
  - Never on a layer that only recomputes cached inputs, because limits along
    a chain add up.
  - Requests that reach the server directly (prewarm, watchdog, archive)
    always wait for the fresh value, so the prewarm's builds run one after
    another and not all at once on one heap.
- **The Stellungnahmen keep their 30-minute cache, near a Frist too.** The
  Frist is a date the cache cannot age, and a shorter cache would buy only a
  count that is a few minutes younger; Parliament's rate limits are
  undocumented.
- **Published documents are kept on disk across restarts, for 30 days**
  (`cache/documentDriver.ts`): law texts, § versions, Erläuterungen, closed
  Bundesgesetzblatt years. Only what a source sent, never what our code made
  of it, never a list or search answer, never a Stellungnahme. The names are
  a hard-coded list in `tests/cacheLayers.test.ts`, so that a new cache has
  to be placed on purpose.
- **What fills the heap is copies of an entry, not the entries.** The app
  died at its heap limit five times in November and eight times in December
  2026. Three rules came out of it:
  - The RIS corpus is parsed once and shared, held weakly, and no reader
    changes it (`getRisBegutCorpus`).
  - A caller at an expired entry leaves no copy of it behind. Nitro keeps
    each caller's copy until the refresh ends, long after the page went out,
    so `staleWithin` takes the value out of the entry
    (`tests/staleRelease.test.ts`).
  - A fan-out over large pages runs in batches under one deadline
    (Oberösterreich's Landtag pages, 24 at a time), and what is kept for bad
    days lies on disk alone (the last good Stellungnahmen).
- **The heap limit is 384 MB and leaves no room for more:** V8 has to stop
  before the kernel does, and the box has 1 GB
  (`deploy/systemd/begutachtungs-monitor.service.d/memory.conf`). Swap is off
  for the app, so a leak ends in a restart and not in thrashing. Known limit
  (26.12.2026): twenty readers at the same moment, with every cache past its
  day limit, take 369 MB of it for half a second.
- **A memory measurement sends visitors at expired caches:** twenty at once,
  with `X-Forwarded-For`, at sources that answer in seconds, the Länder's
  lists among the pages (`pnpm harness:memory:visitors`; it asks no Land). The
  deploy sequence alone stays under 175 MB and never showed the crash. The
  process's total on a Mac is not production's: compare two revisions on the
  same machine.

## Feeds and calendars

- **An item's identifier never changes, whatever its address does**
  (`FEED_UID_DOMAIN`, `vorlageFeedUid`): a reader's marks and a calendar's
  events hang on it.
- **One source per subscription** (`?quelle=`): the Bund at the bare address,
  each Land, and `parlament`. A new kind gets a source of its own, so nothing
  arrives unasked in an existing subscription.
- **`?quelle=parlament` is RSS only** and carries what takes Stellungnahmen
  right now (`getOpenVorlagen`). These items publish no Frist, so no calendar
  holds them. Not in it: a Vorlage on a Staatsvertrag, which takes no
  Stellungnahme, and a law without a draft, which offers nothing to act on.
- **The cap of 50 items never cuts a running Frist** (`rssEntriesKept`). A
  draft without a start (Burgenland's) is ordered by `landDraftDate` and
  prints no `pubDate`: that day is not when it appeared.
- **A running Land Frist outlives the Bund's period** (`landDraftInWindow`):
  a Nationalrat election ends no Land's Begutachtung.
- **An unreadable Land: RSS may shrink, a calendar may not.** The RSS carries
  the running drafts and names the gap in the channel's description. The
  calendar answers 503, because the app would delete every event missing from
  a shorter answer. A Land whose drafts are not read is no such case: feed and
  calendar answer, hold no draft and say why. A 503 says „try again", and
  there is nothing to wait for.
- **A list of drafts has a feed of exactly its rows** (maintainer;
  `/feed.xml?liste=bund|laender|<Land>&<the list's query>`,
  `server/utils/lists/listFeed.ts`). An exception to „one source per
  subscription": the reader chose the filters. RSS only, and not for the EU's
  lists or the Anliegen. The address is the list's own query, read back the
  way the page reads it; `quelle`, `ressort` or `art` beside `liste` is a
  404, so one address is one feed.
  - **Only a list whose span runs to today has one** (maintainer), else 404:
    an old period gets no new row, and each subscription would keep its
    period's answers in memory. The address does not name the running period,
    so a subscription outlives a Periodenwechsel.
  - **One item, one identifier in every feed and at every stage:** a motion
    keeps its own from open to decided (`listRowUid`), so a reader shows it
    once.
  - **`pubDate` is the day the item appeared,** under a station tab the day it
    reached that station (`rowStationDay`). No day, no `pubDate`.
  - **An item's description states only what does not change,** since a reader
    keeps the first text it saw: not „Stellungnahme möglich", not the RIS
    filing note.
  - **What the list cannot show stands in the channel's description,** with
    the page's own gap sentences. The feed answers 503 where the half that
    carries the page failed, or where every source failed and there is no
    row. Every source answered and no row: a valid empty feed.
  - It is counted per list and per filter value, never per address or
    combination (`legal.md`).

## Language models

- **If summaries are ever built:** generated once into a data file keyed by a
  content hash, marked as machine-generated, above the legal text and never
  instead of it, and for drafts only, never for Stellungnahmen. No model is
  called while a request is served (CLAUDE.md).

## Operations

- **The Lesefassung and the comparisons are deliberately not prewarmed:**
  they load on the client near the viewport (`useNearViewportSection`), and
  warming them per open draft would make every deploy longer each month. One
  exception, without the deploy waiting: Steiermark's running drafts, whose
  site is read at a pace (`prewarm-pages.sh`).
- **Bundle size is measured after a clean install.** `node_modules` keeps
  orphaned packages and Nitro's trace picks them up: 13.8 MB against 5.26 MB
  for one commit.
- **An alarm's decision is code with tests; the workflow only calls `gh`**
  (`scripts/ci/vbAlarm.ts`). A fault in a workflow's shell shows only where
  GitHub runs it; three faults of one alarm in two days were found only in
  production. Three traps a test holds:
  - **A workflow's labels fit GitHub's limits:** GitHub refuses a description
    over 100 characters, and the step then fails on every run
    (`label-description-length`).
  - Bash reads a step's whole script before its first command, so one syntax
    error makes the whole step do nothing (`tests/workflowShell.test.ts`).
  - `curl --retry` without `--fail` writes a failed try's error page to
    stdout before the retry's answer (the same test).

## Rejected alternatives

- **A health endpoint, a dead man's switch, a status page.** Stale data is
  labelled on the page, and a failed prewarm costs seconds.
- **A faster alarm than GitHub's schedule gives.** GitHub starts most
  scheduled runs hours late or not at all (figures: `deploy/infrastructure.md`,
  „Uptime: current state"), so an alarm follows a failure by hours. Accepted:
  the app restarts itself, an unreadable source says so on its page, and only
  the server being gone would stay unseen. Not built: a timer on the server
  that triggers the workflow (a token that can expire unnoticed, and it dies
  with the server) and an outside monitoring service (one more account for a
  successor to take over). Reopen when the site was down for long without
  anyone noticing.
- **Cache values as Buffers beside the heap.** The heap at rest fell by half,
  but the crash stayed and the process grew past its ceiling on the measuring
  Mac. Only with a Linux measurement.
- **A priority queue in the upstream slots, with a priority each caller
  names.** A cap on one kind of read did the job without a flag at every call
  („Parliament's records hold at most 12 of its 16 slots"). Reopen if the
  lists ever queue behind each other.
- **Our own copy of the law in force.** RIS holds the text, and `FassungVom`
  serves every reference date; a copy would be a sync job without a gain.
- **`/verfahren` as the path word of every page:** a petition and an EU act
  are procedures too, so the word would tell nothing apart. `/gesetze` for the
  drafts: most never become one, and the word names the laws' pages.
