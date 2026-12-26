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
  - "shared/utils/{formerPaths,pagePaths}.ts"
---

# Foundations and operations

Rules that hold across the product and its operation: what it runs on, how it
reads upstream sources, addresses, caches, feeds and deploys. What an entry
holds, and the other areas: `docs/decisions.md`.

## Foundations

- **Anyone can run a copy for under €100 a year,** without the maintainer
  and without an organisation behind it: a successor must be able to take
  over on one domain and one small server. So no recurring paid service
  beyond those two, one domain for all countries (a country is a path
  segment), and the public address comes from configuration. Anything that
  needs a recurring bill is a layer the core runs without. A synthesis of
  statement texts is such a layer (27.11.2026): it may carry its own bill,
  and the ceiling binds the core, which a copy runs without it.
- **No third-party resources at runtime** (CLAUDE.md, „Legal"). Hosting only
  with EU-owned providers, not the EU regions of US hyperscalers (CLOUD
  Act). The build-time dependency on the npm registry is the documented
  compromise.
- **No Pinia or other state layer.** `useFetch` suffices; there is no shared
  client state.
- **No page may wait on hundreds of upstream fetches.** Station maps are
  cached, time-budgeted and prewarmed; when the budget runs out the list
  stays unfiltered and says so (§12.26).
- **The list waits only for the half that carries it** (12.11.2026). Rows
  that arrived render; a half still loading is named in the count line and
  never counted as 0. The server's render gives the other halves 2 s
  (`useDraftHalves.ts`); a cold Länder read was measured at up to 30 s.
  Rows that sort in later keep the reader's cut (`cutKeeping`), and the cut
  holds under a search query too.
- **A fetch that can be switched off carries its on/off state in its key**
  (10.12.2026, found in the build; `fetchKey`, `useLateFetch`). Nuxt keeps
  one entry per key and gives every later registration the first one's
  options, `enabled` included, until the last registration is disposed; on
  an in-app page change the new page registers while the old one is still
  mounted. So a registration that is switched off never shares a key with
  one that is switched on: `fetchKey` builds the key from a namespace for
  the call, the on/off state, the URL and the query (keys sorted,
  `undefined` dropped), and two instances with the same state and query
  still share one request. A flip of the state is a key change, which Nuxt
  answers by moving the registration and fetching once, so no separate
  watch on the flag. Measured in a browser before the fix: `/bund`, then an
  in-app move to `/laender`, left the Länder's list on „Entwürfe werden
  geladen …" with 0 rows after 9 s (a direct load showed 50), and the site
  search's Länder group never loaded; after it, 50 rows on every move.
- **Upstream calls identify themselves** with one `User-Agent`, retry twice
  on 5xx, and time out after 8 s per attempt, because timeout × 3 is how long
  an SSR render blocks before the error page.
- **Every upstream read ends at its deadline, the wait for a slot included**
  (04.12.2026, `readDeadlineOf` in `upstream/fetch.ts`): the worst case its
  policy names, timeout × attempts and the backoffs, and a second of grace.
  The attempt's own timeout still starts at its slot, capped by what remains
  of the deadline, and an attempt with less than a second left is not sent
  (`minAttemptOf`). A read whose deadline runs out in the queue leaves it;
  that read, and one whose cut-short attempt times out, fails as
  „Warteschlange" — unless an earlier attempt failed at the upstream, which
  stays the reason. So the queue never makes the upstream look slow, and
  never hides that it was. Before, nothing bounded the wait: on
  04.12.2026 a stalled Parliament held all 16 slots with attempts timing
  out, about 150 reads queued behind them, every retry queued again at the
  back, and list 81 waited minutes. `/api/drafts` hung for the watchdog's
  direct request, which cannot take a stale list, and the watchdog
  restarted the live app twice; replayed offline on that revision, its
  probes timed out the same way.
- **Parliament's records hold at most 12 of its 16 slots** (04.12.2026,
  `LANE_CONCURRENCY`, the lane `parlament-gegenstand` of `fetchGegenstand`),
  so four stay for the lists every page waits on (81, 101, 142, 143). The
  cap sits in the client, below the cache, because a pool in a caller does
  not hold these reads: the records are cached stale-while-revalidate, a
  pool over expired entries gets the old ones at once, and every refresh
  runs on behind it, outside the pool (65 Anliegen records and 59 Vorlagen
  at once in the replay). Twelve is the station map's own width, so its
  cold build on its own is not slowed; beside other record fan-outs it
  shares the twelve. Fan-outs over reads that are never served stale
  keep a pool of their own (`openVorlagen.ts`, eight: at four the list gained
  nothing more and the section took half as long again, measured offline).
- **The HTTP client says what an exhausted read died of, as a kind**
  (27.11.2026, `UpstreamUnreachableError.reason`, `attemptFailure` in
  `upstream/fetch.ts`): „HTTP 503", „Zeitüberschreitung", „Antwort ist kein
  JSON", and since 04.12.2026 „Warteschlange", this server's own queue. It
  stands in the error's message, so every log line that prints the message
  — a Land's `[laender] … nicht abrufbar:` — tells the four apart. Never in the failure's own words: the runtime quotes a body that
  is no JSON in its message, and an answer can name a person.
- **A failed read of the two EU lists the uptime check watches logs its
  reason without the error's message** (27.11.2026,
  `upstream/failureReason.ts`; `openWindows`, `eciList`): the status, that
  kind, or a reader's own fixed sentence, because the portal's and the
  register's answers name officials and organisers. So an `eu-quelle`
  alarm finds its reason in the journal. The portal's search (406 for one
  reference in ten) and the contributions stay silent.
- **Every whole-list read is checked against the `count` of the same
  response,** and every row against the requested period: the Parliament API
  silently ignores unknown filter keys and `showAll` silently stops at
  100,000 rows. Positional list headers are asserted before anything is
  cached (§12.14).
- **A paged upstream read fetches its remaining pages together once page 1
  states the total** (`upstream/pages.ts`): four at a time, inside a RIS
  host's 24 slots. The count check on every page, the breaks and the ceiling
  stay the loop's, and one failed page fails the read. Sequential on
  purpose, and named in `tests/pages.test.ts`: the Begut corpus (paced) and
  a Bundesgesetzblatt year (pages of up to 3.6 MB on a 320 MB heap).
  A read that ends where a page's content says, not its count, does the
  same through `readPagesUntil` (10.12.2026): the full text's
  Begutachtungen, newest Frist first until one ends before the period. No
  page after the ending one is started; up to three in flight are dropped.
  RIS's time grows with the hits a page holds (Begut „Datenschutz": 10 a
  page 0.4 s, 100 a page 3.5 s, five pages of 20 at once 1.7 s), so the
  searches ask pages of 20.
- **The current legislative period is never hardcoded without a fallback
  path.** Units and scripts say `aktuell` and `vorperiode`, because a roman
  numeral in a unit file turns wrong on the day nobody is looking.
- **An address that goes away keeps working, for good** (14.11.2026). It
  answers 301 to its nearest successor, never to the homepage; its line in
  `successorPath` (`shared/utils/formerPaths.ts`) carries the date and the
  reason, is never removed, and the slug is never reused. Links in mails,
  newsletters and podcast notes do not expire. One function since
  25.12.2026, not redirect rules in `nuxt.config.ts`: a rule per move would
  send a link through every move since it was written, the function leads it
  to today's address in one step, whatever was moved in between. It answers
  only for an address that was one; `/entwuerfe/quatsch/1` is a 404. An old
  address kept as data, the page of a feedback entry, is read through it
  too.
  **A former host changes in the same step** (25.12.2026;
  `server/utils/http/addresses.ts`, `formerHosts` in `nuxt.config.ts`): a
  request to `begutachtungs-monitor.at` gets one 301 to `siteUrl` with the
  present path and its own query. `/api/`, `/_nuxt/`, every method but GET
  and HEAD, and the files under `public/` go on being served there: a tab
  opened before the move asks its own origin. So the former domain has to go
  on leading to this server for as long as its links should work.
  **The page count.** An address's class (`zaehlung/klassen.ts`) stays,
  labelled „bis <date>" on `/zugriffe`, for the days already counted; the
  301 itself is not counted, the successor's page is. Where the same page
  moves, its class key moves with it and the series goes on: the list
  addresses of 10.12.2026 and the single pages of 25.12.2026 keep their
  keys, the Länder's lists, `/eu/vorhaben`, `/eu/anliegen` and the levels'
  own pages (`/eu`, `/bund`, `/laender`) got classes of their own, and
  until 10.12.2026 „Liste der Entwürfe" counted the one list of Bund and
  Länder. `/bund`, `/eu` and `/laender` were lists for some hours of that
  day, never live, so nothing redirects from them.
  **What the server does not map.** An old link that names sources
  (`?quellen=`) is sent on from `/bund/entwuerfe` to the level it names
  (`listPathOfSources`). Old anchors are not mapped: the fragment never
  reaches the server, and a section dissolved into the places it describes
  has no one target. A section that became a list of its own may be caught
  by its old page once mounted: `/eu-recht#eu-fenster` and
  `#eu-buergerinitiativen` go on to their lists (10.12.2026).
  The move to `viewyourstate.org/at` that was planned for March 2027 is set
  aside (maintainer, 09.12.2026): it was decided for one application
  serving several countries, and no second country is planned.
  **One exception** (maintainer, 30.11.2026): `/statistik`, the page of the
  page views, became `/zugriffe` without a 301. The word is kept free for
  another page, and hardly anyone links a page about the site's own use. The
  views counted before are read as `zugriffe`'s (`KLASSE_VORHER`).
- **The site is called Gesetzgebungsmonitor** (maintainer, 24.12.2026; one
  word, at `gesetzgebungsmonitor.at` since 25.12.2026). Until then it was the
  Begutachtungs-Monitor: the name of one stage, while the site follows a law
  from the EU draft to the Bundes- or Landesgesetzblatt and carries laws,
  motions and petitions that never were in Begutachtung. Labels and titles
  read the name from `shared/utils/siteName.ts`. The former name is
  shown beside it in the header, the homepage's title and the feeds' titles
  until the end of March 2027 (`SITE_NAME_SHOWS_FORMER`; `docs/routines.md`),
  so that whoever looks for it finds the site. In the header it takes the
  motto's line: with both, three names stood there, and the highlighted
  motto drew the eye before the new one. The motto comes back when the
  former name goes. The line on `/ueber` and the homepage's `alternateName`
  stay for good. What keeps the former name on
  purpose, because a change would break something and no reader sees it: the
  identifiers in the feeds and calendars (`FEED_UID_DOMAIN`), the robots.txt
  token beside the new one, the server's units and folders, and the
  repository on GitHub, which the site's links name.
- **A single page's address is level / what it is, in the plural / number**
  (maintainer, 25.12.2026, on the day the site moved to its new domain, so
  that a link changes once): `/bund/entwuerfe/XXVIII/88`,
  `/bund/vorlagen/XXVIII/589`, `/laender/salzburg/gesetze/2026/57`,
  `/eu/richtlinien/2024/1069`. The lists had moved below their levels on
  10.12.2026; the pages had stayed under the path words of an older header,
  so `/entwuerfe` held laws, motions and nine Länder's drafts. One module
  knows the scheme, `shared/utils/pagePaths.ts`; every link goes through a
  helper that asks it (`pnpm check:rules`, `page-address`). The path word is
  not the kind: types and API addresses keep the singular
  (`/api/verfahren/<gp>/vorlage/<nr>`), and an entry in the feed or the
  calendar keeps its identifier, so no subscriber gets it twice. An address
  whose end is cut off leads to the list of its kind, with the list's own
  filter where one names exactly it (`listOfShortenedPath`); a 302, since a list of its
  own may take the address one day. „EU-Recht in
  Österreich" keeps `/eu-recht`: its lists count drafts of the Bund and of
  the Länder, so the page belongs to no one level.
  Rejected: `/verfahren` for all of them. A petition and an EU act are
  procedures too, so the word would tell nothing apart. `/gesetze` for the
  drafts: most never become one; the word names the laws' pages.
- **A section's anchor does not repeat its page** (maintainer, 24.11.2026).
  The path already names the page: `/ueber#a11y`, not `/ueber#about-a11y`.
  An id is a word or a short compound that reads on its own beside the
  path and is unique on its page (`about-status` for „Grenzen" is
  `limits`). Old anchors are not mapped, as with a moved address: an old
  one still opens the right page, at its top. The one exception is an
  anchor known to be linked from outside: `/impressum#imp-license` keeps
  answering as an empty target at the top of `#license` (`ProseSection`'s
  `formerId`).
- **Upstream blocks are respected, not circumvented:** one request every ten
  seconds (03.12.2026) and a two-hour pause after a 403 at Steiermark's firewall; EUR-Lex's bot
  check is not bypassed, only the Cellar is queried (§12.64, §12.66). The
  `User-Agent` is never changed to get past a block, and a probe of a Land's
  site goes through the shared session and its pace too
  (`laender/session.ts`, `SitePacer`). The pause outlives a restart
  (30.11.2026, `pauseFile.ts`), because a deploy that forgot it asked into
  the block again. The drafts of its closed periods are on disk too
  (`stmkPastStore.ts`), so a restart reads their lists and not their 170
  drafts. Since 25.11.2026 PALLAST's web pages answer the monitor with 403;
  it reads the Landtag's REST interface instead, the way the operator
  named (`laender.md`, „Steiermark is read through PALLAST's REST
  interface"), and the web pages are not asked. A local test does not show where a
  firewall draws its line, so after a deploy that adds or changes a session
  reader the journal is read for 403s.
- **A publisher is asked where its terms demand consent. What its terms
  allow, or say nothing about, is read with its source named, until the
  publisher says no** (maintainer, 26.12.2026). From 24.12.2026 the rule was
  stricter: only what a licence, the terms or the publisher allowed was
  read, or what had been asked for. The publishers' own terms, read again on
  26.12.2026, separate two things that rule had put together, a consent that
  is demanded and a permission that is merely not stated. Where nothing is
  stated, we found no provision that requires asking: a title, a day and a
  state are no works, official texts are free (§ 7 UrhG), and each of the
  nine Länder's acts on reuse bars a public body from using the database
  right (§ 76d UrhG) against it. Our reading, no legal advice; what it
  leaves open stands in `legal.md`, „Open questions". So the registers of
  Landtag motions of Burgenland, whose Landtag says nothing of reuse, and
  of Oberösterreich, whose pages link the Land's terms that permit it, are
  read again since that day (`legal.md`, „A Landtag's register of motions
  …"). What is not read stands in one list, `shared/utils/closedSources.ts`
  (it took over `LINK_ONLY_HOSTS`): the registers of motions of
  Niederösterreich, whose Impressum demands a written permission, and of
  Wien, whose Impressum demands consent and exempts the city's official,
  free information, both until the consent is there; Salzburg's, whose terms
  demand none, until the maintainer has decided; Kärnten's
  drafts and Tirol's Landtagsevidenz (both next entry); and Tirol's list of
  Gesetzesentwürfe on `www.tirol.gv.at`, for whose reuse the Land's terms
  demand an application beforehand, until the Land agrees (maintainer,
  26.12.2026). That list had been left on two days earlier until the Land
  was asked, since switching it off empties Tirol of its running drafts.
  **One exception** (maintainer, 26.12.2026): the Land Niederösterreich's
  drafts on `www.noe.gv.at` go on being read, though its Impressum demands a
  written permission without exception. It has been asked since the beginning
  of December and told that the monitor reads the page, and has not
  objected; Tirol had not been asked when its list was closed. `/quellen`
  says so. It is decided anew if no answer comes. Tirol's Verordnungsentwürfe come from data.gv.at under CC BY 4.0
  and go on (`laender.md`, „A Land whose Gesetzesentwürfe alone are not
  read"). Oberösterreich's
  Landtagsinformationssystem and Salzburg's Landtag PDFs on
  `www.salzburg.gv.at`, which waited for a question under the stricter rule,
  need none under this one. The readers stay in the code with their
  fixtures and tests; switching a source on is removing its entry. Two locks
  read the list, so that no page, prewarm, harness or script asks by
  mistake. By address: the upstream client refuses it before anything is
  sent, under every policy and on every redirect hop, which it therefore
  follows by hand for all (`fetchHopByHop`); before that only the policies
  held to the upstream hosts had their hops checked, and the scripts'
  policy is none of them. By use: the motions' registry leaves the reader
  out (`LAND_ANTRAG_READERS`), because a register can stand at the address
  its Land's drafts are read from, as Oberösterreich's does (closed until
  26.12.2026), and a Land's drafts are not asked
  for (`readerOf`), so that a list says „Nicht im Monitor" and no outage
  (`laender.md`, „A Land whose drafts are not read …"). A path is closed,
  not its host,
  where the host also serves what is read: `/lpi/` beside Salzburg's
  `/pub/`, `/infodat` beside Wien's `/recht`. What the lists offer and the
  pages name as read is derived from the list (`LAND_ANTRAEGE_READ`,
  `LAND_DRAFTS_CLOSED`, `LAND_LAW_DRAFTS_CLOSED`).
  Rejected: going on to ask everybody first (the rule of 24.12.2026), which
  turned a silent page into a closed one and left readers without what the
  Landtage publish; deleting the readers, whose rules were measured and would have
  to be measured again; and a register of every source with its basis,
  which would be a second place for what `/quellen` and `legal.md` say.
- **A `robots.txt` that excludes everything is a question to the publisher;
  a reader already running keeps reading, unless the publisher requires a
  written permission as well** (15.11.2026; the exception: maintainer,
  24.12.2026). The file alone leaves room for the question; beside a site's
  own words that every use needs its written permission it leaves none, and
  the reader stops until the permission is there. Kärnten is that case
  (below). Tirol's Landtagsevidenz (`lte.tirol.gv.at`)
  answers `User-agent: *` / `Disallow: /`; the monitor kept reading it at
  its usual pace and asked the Landtag. The Landtag answered no on
  15.12.2026: it does not allow automated access to the Landtagsevidenz,
  the petition overview included. The reading ended the same day, as this rule says.
  From then until 26.12.2026 the monitor read Tirol's list on
  `www.tirol.gv.at` alone (now closed too, entry above) and found a
  draft's Landesgesetzblatt by its title (`matchLgbl`); it linked the
  draft's page in the Landtagsevidenz, and its pages said in the row that
  linked it that the Landtag does not let programs read it
  (`server/utils/laender/tirol.ts`, `tirolLandtagPage`). The host is
  linked and never fetched, refused in the upstream fetch itself
  (`closedSources.ts`, entry above). A link is no automated access;
  a request is. The record's parser and its fixtures stay, for the tests
  and for the day the Landtag allows it. The file is a convention, not a
  licence term. Where it carries legal weight is the reservation against
  text and data mining (§ 42h Abs. 6 UrhG), and what is read there is
  Landtag material, taken to be free official works (§ 7 UrhG); statement
  texts, where a reservation would bite, are linked and never fetched. The
  database right (§ 76c ff. UrhG) is no bar to reuse where the Land's act on
  it applies; whether it covers a Landtag is open (`legal.md`, „Open
  questions"). A fetch for a page view is
  arguably no robot, the prewarm and the scheduled list reads are. A
  publisher that says no, or a block, ends the reading, and the page then
  says „nicht abrufbar" with the reason. A new source whose `robots.txt`
  excludes programs is asked before it ships. An exception of 18.12.2026
  for Kärnten's Landtag items (its sittings' lists of motions,
  `docs/research/umsetzungsplan-landtag-initiativantraege.md`) was never
  used: no reader for them was built, since the list read that day held no
  motion with a draft law. It ends with the rule above (24.12.2026). Until the publisher says yes,
  such a source the monitor does not read yet counts as „für Programme
  gesperrt" (maintainer, 04.12.2026; the petition sources of Kärnten,
  Salzburg and Tirol). Two readers already running stood
  on such a host, found on 04.12.2026 (`docs/research/datenlage-pruefung.md`,
  „Nebenbefunde"), and went on at first (maintainer, 04.12.2026).
  Kärnten's (`kaernten.ts`, `sources.ts`) is off since 24.12.2026, until the
  Land allows it (maintainer): the `robots.txt` of
  `www.ktn.gv.at` reads `User-agent: *` / `Disallow: /` and allows only
  search engines and link previews, and the Land's Impressum asks for a
  written permission for every use (`docs/research/landtagsregister.md`,
  „Kärnten"). Everything the monitor read of Kärnten but its laws stood on
  that host, so its drafts are off as a whole; the laws come from RIS and
  stay. What was read there was not Landtag material alone: drafts in Begutachtung (the
  Verfassungsdienst's Landesgesetze, the departments' Verordnungen with
  their cover letters) beside Regierungsvorlagen, Gesetzesbeschlüsse and
  the pages that listed Stellungnahmen. Whether a draft in Begutachtung is
  an official work is open (`legal.md`, „Open questions"). Salzburg's
  (`salzburg.ts`): the `robots.txt` of `service.salzburg.gv.at` did not
  answer (503). RFC 9309 § 2.3.1.4 has a crawler assume complete disallow
  while it does not, and lets it treat the file as unavailable after a long
  time, for example 30 days. A file that does not answer states no
  reservation; should it answer excluding programs, the question in
  `legal.md` applies there too. It is asked again before the Land is.
  Asked again on 19.12.2026, before the Landtag's register of motions on
  the same host was read (the LPI, `laender/antraege/salzburg.ts`): 503
  still, once through `scripts/lib/http.ts`. The LPI falls under the same
  rule, and is not read since 24.12.2026 (entry above).
  A third reader, found on 05.12.2026: Vorarlberg's (`vorarlberg.ts`). The
  `robots.txt` of `vorarlberg.at` („version 3.4 29.09.2026") excludes
  `/documents/` for every program and sets `Crawl-delay: 1`; the page of
  running Begutachtungen is not excluded, the drafts' documents lie in
  that folder and are read for the Erläuterungen and the references to EU
  and federal law. It kept reading while the Land was asked, as the other
  two (maintainer, 05.12.2026). The Land said yes (auf Anfrage,
  11.12.2026): the exclusion is meant for search engines and AI bots, the
  path is not blocked, and the monitor may fetch the documents, on one
  condition. It fetches only a URL that a public page of the Land links
  at that moment. An outdated version is replaced by hand there and can
  stay reachable for a while after it is no longer linked; the condition
  keeps such a version from spreading. For a draft that only the page of
  running Begutachtungen has, the reader takes the documents from that list
  as last read (`sources.ts`), never from a stored URL, and a draft gone
  from there without a project page is gone in the monitor too.
  That list is at most half an hour old, and up to three and a half hours
  for a visitor served while it is renewed (`UPSTREAM_LIST_TTL_S`,
  `LIST_STALE_S`): a URL the Land stopped linking within that window can
  still be fetched once. A document's URL carries an id and a timestamp,
  so a new version is a new URL, and the stored pages of the old one are
  not read for it; the readings drawn from a draft are keyed by its
  documents too (`landDraftCacheKey`), so none links an old version's URL
  after the list has changed. The reader of the page per Gesetzesvorhaben
  (since 26.12.2026) keeps the condition more closely: a draft's page takes
  its documents' URLs from the project's page, at most half an hour old and
  never served older (`fetchVbgProject`), and nothing fetches a document by
  a URL of the held list. The condition
  binds the scripts as well: `corpus:eu-laender` fetches a Vorarlberg
  document only when a draft's own answer, fetched in the same run, links
  it, never from a stored answer of an earlier run (maintainer, 11.12.2026)
  and since 26.12.2026 not from the list either, which serves the project
  pages up to a day old. Whether
  the content may be reused the answer leaves open.
- **The archive job obeys `robots.txt`** (maintainer, 05.12.2026;
  `deploy/bin/laender-archive.mjs`). It is the one part that is a robot
  beyond argument: scheduled, in bulk, storing copies. It reads each
  host's file once a run and fetches nothing the file excludes: today
  Vorarlberg's `/documents/`, until 24.12.2026 also everything on Kärnten's
  host, whose drafts the lists no longer hold. Vorarlberg's
  yes to the reader (above) leaves this as it is: a job that stores copies
  is what its reason, versions that are no longer linked, speaks against
  (maintainer, 11.12.2026). Both Länder
  keep those documents online themselves, Kärnten in its archive,
  Vorarlberg on its page per Gesetzesvorhaben; the archive was built for
  the Länder that delete. A file that does not answer excludes nothing, as
  above; a host that answers 403 or 429 is left alone for the run. The
  rule is the job's, not the readers': what a reader fetches for a page is
  the paragraph above. What the job had taken from such paths before the
  rule, from 02.11. to 05.12.2026, does not stay: its prune takes out of
  the store what a host's file excludes on the day it runs, beside the
  letters, Stellungnahmen and unnamed files, and it deletes only after the
  maintainer has read the dry run (maintainer, 05.12.2026; done that day,
  301 of 895 files). Nothing is deleted by the daily run or by a deploy:
  among the unnamed files are drafts a Land has since taken offline, and a
  rule widened by mistake would cost what cannot be fetched again. What is
  deleted is what was read: `--prune` lists what would go and writes the
  list as a plan, and `--prune --apply <id>` with that plan's id removes
  exactly the plan, without asking a host again. As first built, the two
  each read the hosts' files on their own, and one that answered
  differently the second time would have removed documents nobody had
  looked at (Salzburg's answered 503 in the dry run of 05.12.2026, which
  excludes nothing; a `Disallow` a minute later would have taken its 285).
  The removal does not run beside the daily run: the two share the index,
  and a removal working from an older reading could delete a file that a
  document the run has just stored still needs. The run leaves a marker
  while it is at work, live as long as its process exists; the removal
  refuses while one is live and stops if one appears, and its plan stays
  to be applied again, which also finishes what the stop left. These are
  checks, not a lock, on purpose: the daily run never waits on anything,
  so a day's copy is not put at risk for a clean-up run by hand.
- **The sitemap names a Land's draft pages only where a crawler's page
  views do no harm** (08.12.2026; `server/routes/sitemap.xml.get.ts`,
  `LAENDER_NOT_NAMED`). A search engine opens every page a sitemap names,
  and a Land draft's page reads the Land's site when its cache is cold, so
  an entry in the sitemap is in the end a read at the Land. Measured on the
  server's daily counts from 30.10. to 08.12.2026: programs opened the
  Länder's draft pages 6,200 times (readers: 3,244) before any stood in
  the sitemap, found through the list's links. In the journal of the 14
  days before, the one Land that answered a list read with a 403 was
  Steiermark. So the sitemap names the period's drafts of every Land but
  Steiermark, whose site is read at one request every ten seconds: there a
  crawler's page views would stand in the queue before a reader's. To be
  reopened when Steiermark is read without a pace, and whenever another
  Land starts to refuse. Not measured: how many of the listed pages answer
  404 because the Land's page does not parse. The list links the same
  pages, and counting them would take a read per draft.

## Language models

- **No model call while serving a request.** If summaries are ever built:
  generated once into a data file keyed by a content hash, marked as
  machine-generated, above the legal text and never instead of it, and for
  drafts only, never for Stellungnahmen (§12.11).

## Feeds and calendars

- **One source per subscription** (`?quelle=`): the Bund at the bare address,
  each Land, and `parlament` (23.11.2026). New kinds get a source of their
  own, so nothing arrives unasked in an existing subscription.
- **`?quelle=parlament` is RSS only.** It carries what takes Stellungnahmen
  right now (`getOpenVorlagen`): Regierungsvorlagen, Ausschussanträge and
  motions of the Bundesrat, dated by Einlangen. They publish no Frist, so no
  calendar holds them. A Vorlage on a Staatsvertrag takes no Stellungnahme
  and is not in it; a law without a draft offers nothing to act on and is
  not either.
- **The 50-item cap never cuts a running Frist** (23.11.2026). Burgenland's
  drafts have no start date; a draft without a start is ordered by
  `landDraftDate` and prints no `pubDate`: that day is not when it appeared.
- **A running Land Frist outlives the Bund's period** (`landDraftInWindow`):
  a Nationalrat election ends no Land's Begutachtung.
- **An unreadable Land: RSS may shrink, a calendar may not.** While a Land's
  whole list cannot be read, its RSS carries the running drafts and names
  the gap in the channel description; a reader keeps what it has seen. Its
  calendar answers 503, because the app would delete every event missing
  from a shorter answer. A Land whose drafts are not read (24.12.2026) is no
  such case: its feed and its calendar answer, hold no draft and say why in
  their description. A 503 says „try again", and there is nothing to wait
  for.
- **A list of drafts has a feed of exactly its rows** (maintainer,
  22.12.2026; `/feed.xml?liste=bund|laender|<Land>&<the list's query>`,
  `shared/utils/draftList/listFeed.ts`, `server/utils/lists/listFeed.ts`,
  `server/utils/listFeedRss.ts`). The Bund's list, the Länder's and each
  Land's; not the EU's lists and no Anliegen, and RSS only: a calendar
  could only mark a Frist, which the sources' calendars already hold. The
  address is the list's own query as the page writes it (`draftUrlQuery`),
  without its order, which a feed does not keep; `listFeedQuery` writes it
  and the route reads exactly that back (`listFiltersOfQuery`, the page's
  reading). `quelle`, `ressort` or `art` beside `liste` is a 404, so one
  address is one feed. The rows are the page's: the same nine answers
  through the endpoints' own functions (`listDataFor`), the same write-back,
  the same search. An exception to „one source per subscription": the
  reader chose the filters, so what arrives is what the list would show.
  - **Only a list whose span runs to today has a feed** (maintainer,
    22.12.2026): no period chosen, the running Bund period
    (`getCurrentGp`), the running Landtag period of a Land's own list
    (`runningLandPeriod`), or a span of the reader's own without an end or
    ending today. Anything else is a 404. An old period never gets a new
    row, and every subscription keeps its period's answers in the server's
    memory; a cold old period costs some 650 upstream requests on its first
    read. A Länder list's feed keeps the running period's Landtag motions
    (`land-antraege-periode`) refreshed at their TTL (3 h) as long as a
    reader polls it: about eight register reads a day per Land, within the
    per-host pace. The address leaves the running span unnamed (no `gp`,
    `landtag` or `bis` that only names today's), so a subscription outlives
    a Periodenwechsel and the next day.
  - **guid** is the row's key (`me-…`, `ris-…`, `land-…`, `antrag-…`,
    `law-…`, `staatsvertrag-…`, `landantrag-…`), so a draft carries the guid
    of the source feeds. An open Vorlage keeps the Parliament feed's
    (`vorlage-<gp>-<inr>`), not its row key (`rv-<citation>`). A committee's
    motion keeps that guid once decided, as its own row and as its law's
    (row key `ausschussantrag-<GP>-<n>`; 22.12.2026, `listRowUid`), as an
    Initiativantrag keeps `antrag-…` from open to decided: a reader shows
    it once. The link is the page the row links (`rowPathOf`). A search
    beyond the endpoints' caps (`withinListSearchCaps`) is a 400, as at
    `/api/drafts`.
  - **pubDate** is the day the item appeared: a draft's Einlangen or
    Begutachtung start, a Vorlage's, Antrag's or treaty's Einlangen, a law's
    Kundmachung. Under a station tab it is the day the row reached that
    station (`rowStationDay`); „Begutachtung" dates no step, so there it
    stays the day it appeared. Never `landDraftDate`, and no day, no
    pubDate. Newest first, the cap of 50 as in every feed, a running Frist
    never cut; where the cap cuts, the channel says „die 50 neuesten von N"
    with the list's address.
  - **The description of an item states only what does not change**: who
    sent or moved it, its Frist, under a station tab the station and its
    day. Not the RIS filing note or „Stellungnahme möglich", which end with
    the window; a guid-keyed reader keeps the first text it saw.
  - **What the list cannot show stands in the channel's description**,
    every gap sentence of the page in its order and what the count line
    says failed (`draftCountFailedDe`), without the page's own buttons
    („erneut versuchen"). Where the half that carries the page failed (the
    page then shows its failure and no row) or every source failed with no
    row, the feed answers 503, and a reader keeps what it has. Every source
    answered and no row: a valid empty feed whose description says what it
    follows.
  - **Counted per list and per filter value, never per address or
    combination**: per list (`feed:liste/<list>`, `merkeAbo`), and each
    filter value on its own from a closed set (`filterZaehlSchluessel`;
    legal.md, „A filtered list's feed is counted per filter value too").
    The addresses would make the keys an open set, and a combination could
    single out one subscription. A feed service's subscriber count is not
    kept for these keys (`abonnentenGelten`): it states subscribers per
    address, and every filter is an address of its own.

## Operations

- **What has to be run again by hand stands in `docs/routines.md`**
  (maintainer, 22.12.2026). A committed data file, or a script that
  writes one, gets its row there in the same change. The files with no
  rhythm of their own are run together in a quarterly data round, at the
  end of March, June, September and December.
- **The deploy waits for the prewarm.** A restart empties every memory cache, so
  warming before it is pointless; `✔ deployed` means the next visitor finds a
  warm server. A failed prewarm does not fail the deploy.
- **The consolidated reading is deliberately not prewarmed:** it is fetched
  on the client, and warming it per open draft would make every deploy
  longer each month. The Textgegenüberstellung, the Land comparisons, „Im
  Bundesgesetzblatt" and the § names are fetched on the client too, when
  they come near the viewport (`useNearViewportSection`).
- **A cache that pays an upstream round trip or a fan-out is served stale
  while it refreshes, up to a limit named per cache** (`cache/ttl.ts`);
  past the limit a request waits for the fresh value. On a quiet site the
  request after an expiry was nearly always a visitor's: cold 4–13 s against
  0.1 s warm (12.11.2026). Never for the Stellungnahmen, whose count is a
  claim the page makes about now, and never on a layer that only recomputes
  cached inputs, because limits along a chain add up. Requests that reach
  the server directly — prewarm, watchdog, archive — always wait for the
  fresh value, so the prewarm's builds keep running one after another
  instead of all at once on one heap.
- **The Stellungnahmen keep their 30-minute cache, near a Frist too**
  (27.11.2026, `UPSTREAM_LIST_TTL_S`). Parliament's rate limits are
  undocumented, and load is not what decides here: since 12.11. the journal
  shows no 403 or 429 from Parliament, its failures are timeouts in bursts,
  and 48 requests with 16 in flight answered in 0.11 s on average with no
  rate-limit header. What decides is what a shorter cache would buy: the
  Frist is a date the cache cannot age, and the count is at most 30 minutes
  old.
- **Published documents are kept on disk across restarts, for 30 days** —
  law texts, § versions, Erläuterungen, closed Bundesgesetzblatt years, in
  the StateDirectory (`cache/documentDriver.ts`). Upstream payloads only,
  never a list or search answer, never a Stellungnahme; the names are a
  hard-coded list in `tests/cacheLayers.test.ts`, and the prewarm unit
  deletes files past 32 days. It saves the document fetches after a deploy,
  not the cold wait of a comparison: that wait is RIS's query answers, which
  stay in memory.
- **Memory:** `--max-old-space-size=384` (320 until 30.11.2026, reasons in
  `deploy/systemd/…/memory.conf`), `MemoryMax=704M`,
  `MemorySwapMax=0`, so a leak hits V8's clean limit and restarts instead of
  swapping. Through the deploy sequence and then every draft's comparison,
  the built server peaked at 288 MB of heap before a collection and 234 MB
  live after a full one (22./23.11.2026). The process's total on a Mac is
  not production's figure, so compare two revisions on the same machine
  rather than read one alone.
- **The RIS corpus is parsed once and shared while a reader holds it**
  (29.11.2026, `getRisBegutCorpus`). Five crashes in ten days
  (20.–29.11.2026, „Reached heap limit", 315 MB live): each reader parsed
  its own copy of the 10 MB, some 50 MB of objects; the join maps and the
  lists of drafts without a Gegenstand live 30 minutes and rebuild together,
  each holding its copy while it waits for the others, and five copies stood
  in the replayed crash. The copy answers by the cache's own rules
  (`isWaitingForFresh` included), is held weakly, and no reader changes it:
  the test runs them on a frozen one. Measured on the live revision with Node
  22.23.5 at production's limit, the caches full and then aged by seven hours
  at a time, one to eight visitors each: the old build died in the fifth
  round (315 MB live after a full collection), the new one lived through six
  rounds (process peak 672 MB against 682) and through 16 requests at once
  with sections among them, where 293 of 332 MB were live. Replayed on
  `main` on 30.11.2026 beside the live revision: it died in the fourth
  round, `main` with the shared copy kept to 268 MB.
- **A caller at an expired entry leaves no copy of it behind** (26.12.2026,
  `cache/stale.ts`, `tests/staleRelease.test.ts`). Eight crashes from 20. to
  26.12.2026 at the limit of 384 MB, 1.2 to 35 hours after a start. The fault
  behind the corpus above, in every cache that is served stale: Nitro parses
  an entry once per caller and keeps that copy until the refresh behind it
  ends, long after the page went out. The more readers in the seconds of a
  slow refresh, the more copies, and no count of open requests shows them.
  Twenty readers at the Länder's expired lists held 76 copies of Salzburg's
  register (1.5 MB each) and 855 Landtag pages: 106 to 506 MB of live heap in
  seconds. `staleWithin` now takes the value out of Nitro's entry as it hands
  it over, and empties an entry it refuses, too old or incomplete. Measured with `pnpm harness:memory:visitors`, Node 22.24.0: the
  live revision died at the expiry after 2.5 hours, 43 of 48 pages
  unanswered; with the change every page answered after 2.5 and 7 hours, live
  heap at most 275 MB. The same build with this one change taken out died as
  well. In a mixed run with 30 readers the live heap peaked at 319 MB: work
  under way, no copies. What is left is a burst: readers who ask in the same
  moment each unpack the entry for themselves. With every cache past its day
  limit at once (25 hours without a reader) that is 369 MB for half a second,
  Salzburg's register 74 times; `main` died there, the change lived. Right
  after a start, twenty readers at empty caches: 273 MB.
- **Two smaller holders went with it** (26.12.2026). Oberösterreich's list
  takes its 91 Landtag pages 24 at a time, not all at once (89 MB of HTML from
  eight readers in one snapshot), under one deadline for all of them
  (`tests/ooeReader.test.ts`). The last good Stellungnahmen lie on disk
  alone: a second copy in memory grew by one record per draft opened, 33 MB
  once a crawler had opened all 4,170.
- **A memory measurement sends visitors at expired caches**
  (`X-Forwarded-For`, so stale values are served and rebuilt behind the
  request), twenty at once, at sources that answer in seconds, with the
  Länder's lists among the pages: `pnpm harness:memory:visitors` (26.12.2026).
  It asks no Land. The deploy sequence alone, direct and one request at a
  time, stays under 175 MB and never showed the crash.
- **Measure bundle size only after a clean install.** `node_modules` keeps
  orphaned packages and Nitro's trace picks them up (13.8 MB against
  5.26 MB for one commit).

- **A workflow's labels fit GitHub's limits** (10.12.2026). The alarm
  workflows create their issue label on every run (`gh label create
  --force`), so a label GitHub refuses fails that step on every run: a
  107-character description held the Volksbegehren alarm red from 09. to
  10.12.2026 while the site was up. A description stays within 100
  characters, held by the house rule `label-description-length`.
- **An alarm's decision is code with tests, the workflow only calls `gh`**
  (10.12.2026, `scripts/ci/vbAlarm.ts`; the Länder's since 26.12.2026,
  `scripts/ci/landAlarm.ts`). The Volksbegehren alarm's issue
  logic was shell in YAML, and three of its faults in two days were found
  only in production. Its open issue's title is its whole memory, so the
  next title is computed from the old one and the run: one not answered
  this time stays named with its old reason, one read leaves. The Länder's
  alarm keeps the same rule with an issue per source: what a run did not
  ask, got no answer to or found still being read opens nothing and closes
  nothing.
- **Every workflow's run scripts parse as bash** (11.12.2026,
  `tests/workflowShell.test.ts`). Bash reads a step's whole script before
  its first command, so a syntax error anywhere makes the step do nothing,
  and it shows only where GitHub runs it: a stray `)` in the Volksbegehren
  issue's body kept that alarm from ever opening, updating or closing its
  issue, hidden until 11.12.2026 behind the label fault above. The test
  runs `bash -n` on every step whose shell is bash, with `${{ … }}` as a
  plain word; its header names what that cannot see.
- **A probe that reads an answer has curl fail on an HTTP error**
  (22.12.2026, the same test). With `--retry` and without `--fail`, curl
  writes a failed try's error page to stdout before the retry's answer,
  and the `jq` behind it reads two documents. On 22.12.2026 a retried 5xx gave the Volksbegehren probe „api" and
  „read" in one value; writing it broke the step's output file, and the
  run went red while the site was up. The EU probe reads such a pair as
  „api" whatever the error page, the Länder probe where the page is no
  JSON (jq 1.7.1, measured). A probe that writes to a file
  (`-o`) and reads the status code keeps it: curl empties the file before
  each try. Both measured on a local server that answers 503, then 200.

## Rejected alternatives

- **A health endpoint, a dead man's switch, a status page.** Stale data is
  labelled on the page, and a failed prewarm costs seconds (§12.7).
- **A faster alarm than GitHub's schedule gives** (01.12.2026). The uptime
  workflow asks for a run twice an hour. GitHub starts this repository's
  scheduled runs hours late and skips most of them: 397 runs from 08.09. to
  01.12.2026 where the schedule gives about 4,000, a gap between two runs of
  4.0 h at the median in September and 7.0 h in November, 14.8 h at the
  longest; the weekly drift run started 5.6 to 11.8 h after its time on
  eight Mondays, the nightly smoke test 8 to 17 h on eight days. So an
  alarm follows a failure by hours. Accepted: the app restarts itself, an
  unreadable source says so on its page, and what stays unseen for hours is
  only the server itself being gone, which has not happened. Not built: a
  timer on the server that triggers the workflow (a token on the server
  that can expire unnoticed, and the timer dies with the server), and an
  outside monitoring service (an account with a third party, one more
  thing a successor would have to take over). To be reopened when the site
  has been down for long without anyone noticing.
- **A language model for the Erläuterungen.** The typed RIS XML is parsed
  (§12.29).
- **Cache values as Buffers beside the heap** (29.11.2026). The heap at rest
  fell from 200 to 105 MB, but alone it did not stop the crash (309 MB live),
  and with the shared corpus the process peaked at 734 to 814 MB on the
  measuring Mac against 682 before (probably freed buffers the allocator kept),
  under a ceiling of 704 MB. To be tried again only with a Linux measurement.
- **A priority queue in the upstream slots, with a priority each caller
  names** (`upstream/fetch.ts`). Only several fan-outs at once add 0.5–2 s
  to a cold draft request (12.11.2026). When a stalled Parliament showed a
  queue in practice (04.12.2026), a cap on one kind of read did the job
  instead („Parliament's records hold at most 12 of its 16 slots", above),
  without a flag at every call. To be reopened if the lists ever queue
  behind each other.
- **Our own copy of the law in force** (for a page per law). RIS holds the
  text and `FassungVom` serves every reference date; a copy would be a sync
  job with no gain.
