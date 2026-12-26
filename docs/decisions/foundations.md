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
  service beyond those two. Anything that needs a bill of its own, as a
  synthesis of statement texts would, is a layer the core runs without; the
  ceiling binds the core.
- **Hosting only with EU-owned providers,** not in the EU regions of US
  hyperscalers (CLOUD Act). The npm registry at build time is the one
  documented compromise.

## Which source may be read

The licences and the open legal questions: `legal.md`. Which source each
Land is read from: the head of its file in `server/utils/laender/`.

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
  each entry with its reason. Read all the same, from elsewhere: Tirol's
  Verordnungsentwürfe (data.gv.at, CC BY 4.0) and Kärnten's laws (RIS).
- **One exception: the Land Niederösterreich's drafts on `www.noe.gv.at` are
  read, though its Impressum demands a written permission without exception**
  (maintainer). The Land has been asked since the beginning of December 2026
  and told that the monitor reads the page, and has not objected. `/quellen`
  says so. It is decided anew if no answer comes.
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
  - A draft's page takes its documents' URLs from the project's page, at
    most half an hour old and never served older (`fetchVbgProject`). Nothing
    fetches a document by a URL of the held list, which serves the project
    pages up to a day old.
  - For a draft that only the page of running Begutachtungen has, the URLs
    come from that list as last read (`sources.ts`), never from a stored one,
    and a draft gone from there without a project page is gone here too. That
    list is at most half an hour old, up to three and a half hours for a
    visitor served while it is renewed; within that window a URL the Land has
    just unlinked can still be fetched once.
  - It binds the scripts too (maintainer): `corpus:eu-laender` fetches a
    document only when the draft's own answer, fetched in the same run, links
    it, never from a list or from an earlier run's answer.
  - Whether the content may be reused the answer leaves open.
- **The server keeps a copy only of what its publisher takes offline again**
  (maintainer; `KEPT_LAENDER` in `deploy/bin/laender-archive.mjs`). A copy of
  what stays online is a second thing to maintain and to answer for, in data
  protection and in licences. So the archive job keeps the Länder whose drafts
  or Fristen leave their lists, with documents only where those go too and
  nothing the Land states stands against it, and no other list is copied by
  the day, not even to measure it.
  What the app holds to spare a source requests, or to answer while a source
  fails, is a cache, not such a copy.
- **The archive job obeys `robots.txt`, whatever a reader may do**
  (maintainer; `deploy/bin/laender-archive.mjs`). It is a robot beyond
  argument: scheduled, in bulk, storing copies. Vorarlberg's yes does not
  change this, since old versions are what its condition is about: of its
  drafts only the rows are kept. A host that answers 403 or 429 is left alone
  for the run. What the store holds against a rule leaves it only by hand,
  after the maintainer has read the list (`deploy/README.md`, „The Länder
  archive is cleaned by hand"): among the unnamed files are drafts a Land has
  since taken offline.

## How a source is asked

- **Upstream blocks are respected, not circumvented.** Every request names
  the monitor and its address (`USER_AGENT`), and that is never changed to
  get past a block. A probe of a Land's site goes through the shared session
  and its pace too (`laender/session.ts`, `SitePacer`).
  - Steiermark: one request every ten seconds, and a pause of two hours
    after a 403 that outlives a restart (`pauseFile.ts`).
  - EUR-Lex: the bot check is not bypassed, only the Cellar is queried.
  - A local test does not show where a firewall draws its line: after a
    deploy that adds or changes a session reader, the journal is read for
    403s.
- **An error is logged as a kind, never in the runtime's or the source's own
  words,** because an answer can name a person and the runtime quotes a body
  that is no JSON (`UpstreamUnreachableError.reason`, `failureReason.ts`). A
  Land's list may print its message, which is the gate's own sentence.
- **Every whole-list read is checked against the `count` of the same
  response,** every row against the requested period, and positional headers
  before anything is cached. Parliament's API silently ignores an unknown
  filter key, and `showAll` silently stops at 100,000 rows.
- **No page waits on hundreds of upstream fetches.** Station maps are cached,
  prewarmed and read under a time budget; when it runs out, the list stays
  unfiltered and says so.

## Addresses and the name

- **An address that goes away keeps working, for good.** It answers 301 to
  its nearest successor, never to the homepage: links in mails, newsletters
  and podcast notes do not expire. Its line in `successorPath`
  (`shared/utils/formerPaths.ts`) is never removed and its slug never reused.
  - One function and not redirect rules in `nuxt.config.ts`, so that an old
    link reaches today's address in one step, however often it moved.
  - The former domain changes in the same step
    (`server/utils/http/addresses.ts`), so it must keep leading to this
    server for as long as its links should work.
  - Where the same page moves, its class in the page count moves with it and
    the series goes on (`zaehlung/klassen.ts`).
  - One exception (maintainer): `/statistik` became `/zugriffe` without a
    301; the word is kept free for another page.
- **A single page's address is level / what it is, in the plural / number**
  (maintainer): `/bund/entwuerfe/XXVIII/88`,
  `/laender/salzburg/gesetze/2026/57`. One module knows the scheme,
  `shared/utils/pagePaths.ts`, and every link goes through a helper that asks
  it (`pnpm check:rules`, `page-address`).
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
  - The address stays with the name: the move to `viewyourstate.org/at` does
    not take place (maintainer). It was meant for one application serving
    several countries, and no second one is planned.
  - Header, homepage title and feed titles say „vormals …" beside it until
    the end of March 2027 (`SITE_NAME_SHOWS_FORMER`).
  - For good: the line on `/ueber` and the homepage's `alternateName`.
  - Kept on purpose, because a change would break something no reader sees:
    the identifiers in feeds and calendars (`FEED_UID_DOMAIN`), the
    robots.txt token beside the new one, the server's units and folders, and
    the repository on GitHub.

## Caches and memory

- **A cache that pays an upstream round trip or a fan-out is served stale
  while it refreshes, up to a limit of its own** (`cache/ttl.ts`,
  `staleWithin` in `cache/stale.ts`); past the limit the request waits.
  - Never Nitro's plain `swr`, which serves an entry of any age.
  - Never for the Stellungnahmen: their count is a claim the page makes about
    now.
  - Never on a layer that only recomputes cached inputs, because limits along
    a chain add up.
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

## Feeds and calendars

- **An item's identifier never changes, whatever its address does**
  (`FEED_UID_DOMAIN`, `vorlageFeedUid`): a reader's marks and a calendar's
  events hang on it.
- **One source per subscription** (`?quelle=`): the Bund at the bare address,
  each Land, and `parlament`. A new kind gets a source of its own, so nothing
  arrives unasked in an existing subscription.
- **A list of drafts has a feed of exactly its rows** (maintainer;
  `/feed.xml?liste=bund|laender|<Land>&<the list's query>`,
  `server/utils/lists/listFeed.ts`). An exception to „one source per
  subscription": the reader chose the filters. RSS only, and not for the EU's
  lists or the Anliegen.
  - **Only a list whose span runs to today has one** (maintainer), else 404:
    an old period gets no new row, and each subscription would keep its
    period's answers in memory.
  - What the list cannot show stands in the channel's description, in the
    page's own gap sentences.

## Language models

- **If summaries are ever built:** generated once into a data file keyed by a
  content hash, marked as machine-generated, above the legal text and never
  instead of it, and for drafts only, never for Stellungnahmen.

## Operations

- **An alarm's decision is code with tests; the workflow only calls `gh`**
  (`scripts/ci/`). A fault in a workflow's shell shows only where GitHub runs
  it, often hours later. Three are caught before: a workflow's labels fit
  GitHub's limits (`label-description-length`), its scripts parse, and a
  `curl` that retries carries `--fail` (`tests/workflowShell.test.ts`).

## Rejected alternatives

- **A faster alarm than GitHub's schedule gives, a health endpoint, a dead
  man's switch, a status page.** GitHub starts most scheduled runs hours late
  or not at all (figures: `deploy/infrastructure.md`, „Uptime: current
  state"), so an alarm follows a failure by hours. Accepted: the app restarts
  itself, an unreadable source says so on its page, and only the server being
  gone would stay unseen. Not built: a timer on the server that triggers the
  workflow (a token that can expire unnoticed, and it dies with the server)
  and an outside monitoring service (one more account for a successor to take
  over). Reopen when a long outage went unnoticed.
