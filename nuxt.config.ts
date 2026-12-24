import siteFeedbackGroups from './shared/data/site-feedback-groups.json'

export default defineNuxtConfig({
  compatibilityDate: '2026-08-15',
  modules: ['@nuxt/ui', '@nuxt/eslint'],
  // One tool for lint and formatting, no Prettier.
  // The stylistic options are not a taste decision — each one was measured
  // against the existing code so the linter enforces what is already there:
  // 2-space indent, single quotes, no semicolons, trailing commas in
  // multiline literals, `} else {` on one line, parens around a single arrow
  // parameter, and a key quoted only where the key needs it. The rules that
  // this factory has no option for are in `eslint.config.mjs`, with the
  // count in the tree that argues for each of them.
  eslint: {
    config: {
      stylistic: {
        indent: 2,
        quotes: 'single',
        semi: false,
        commaDangle: 'always-multiline',
        braceStyle: '1tbs',
        arrowParens: true,
        quoteProps: 'as-needed',
        blockSpacing: true,
      },
    },
  },
  runtimeConfig: {
    public: {
      // Absolute base for links in RSS/ICS feeds; override via NUXT_PUBLIC_SITE_URL.
      siteUrl: 'https://begutachtungs-monitor.at',
      // The one address every „schreiben an …" on the site uses
      // (`useContact`); override via NUXT_PUBLIC_CONTACT_EMAIL. A copy run by
      // someone else sets its own; no page writes the address out.
      contactEmail: 'kontakt@begutachtungs-monitor.at',
      // „Feedback zum Monitor" (`shared/utils/siteFeedback.ts`): the button
      // on every page, the page `/feedback` and the endpoint behind them.
      // Off unless NUXT_PUBLIC_SITE_FEEDBACK=true: an inbox is a promise to
      // read it, and a copy run by someone else must not inherit one. Off,
      // no button renders, the endpoint and the page answer 404, and the
      // sentences about it on `/datenschutz` and `/ueber` are not shown.
      siteFeedback: false,
      // Whether `/feedback` has anything to show yet: what `siteFeedbackView`
      // calls not `empty`, which is once a round exists: the rounds check
      // lets no concern stand without one. Worked out at build time from the
      // page's own file, not set by anyone: the thanks link there only then,
      // and the form is on every page, where the file itself must not ship.
      siteFeedbackShows: siteFeedbackGroups.rounds.length > 0,
    },
  },
  // Nuxt 4.6.4 resolves an unset devServer.host to `{}` — an empty config
  // too — and `nuxt dev` dies on `options.hostname.toLowerCase` (05.11.2026).
  // A string skips the broken default; drop this once Nuxt fixes it.
  devServer: { host: 'localhost' },
  css: ['~/assets/css/main.css'],
  // Cached-function storage, split by provenance (server/utils/cache/base.ts):
  // the default `cache` mount keeps what we fetched and stays on disk in dev,
  // `derived` keeps what we computed and is memory, so a parser change shows
  // on the next request instead of in 24 hours.
  //
  // `documents` is the third, since 12.11.2026: the published documents that
  // never change (a law text, a § version, the Erläuterungen, a closed
  // Bundesgesetzblatt year) — on disk in production too, so a deploy no
  // longer empties them and the first reader after it does not fetch them
  // again. It saves requests, not the cold wait of a draft's comparisons:
  // that is RIS's query answers, which stay in memory (`cache/base.ts`). The
  // directory is the systemd StateDirectory, which the
  // server learns only when it starts — this file is evaluated at build time,
  // on another machine — so the driver resolves it at mount time
  // (`server/utils/cache/documentDriver.ts`, `stateDir.ts`); it is bundled by
  // path like the memory driver. Dev mounts unstorage's `fs-lite` there
  // instead, at the same `.data/documents` the driver would resolve in dev
  // and in the same layout (a file per key, `:` as directories, no watcher):
  // Nitro's builder process opens every mount of `storage` merged with
  // `devStorage` by a plain `import()`, where a `#server/…` specifier does
  // not resolve — dev answered 500 until 12.11.2026. `cache` and `derived`
  // never met this because dev replaces both. Which functions may sit
  // there is a hard-coded list in `tests/cacheLayers.test.ts`; never a
  // Stellungnahme, never a list, never a derived value.
  //
  // Production mounts `cache` and `derived` as bounded LRUs. Without a mount they fall to the
  // root memory driver, a plain Map that never evicts — `maxAge` only decides
  // whether an entry is fresh, not whether it is kept — so every document
  // ever fetched and every key a visitor can mint stayed resident until the
  // heap ran out. `devStorage` wins over `storage` in dev, so dev keeps the
  // disk cache and the memory `derived` mount above.
  //
  // The sizes, as constraints: Node runs with --max-old-space-size=384 under
  // MemoryMax=512M (deploy/bootstrap.sh). The driver is our own
  // (`server/utils/cache/memoryDriver.ts`): it keeps an entry as the UTF-8
  // bytes of its JSON and counts exactly those, so 64 + 48 MB is all the
  // memory the two layers can hold. Until 26.10.2026 unstorage's `lru-cache`
  // counted the same UTF-8 length while V8 held German text with „“ at two
  // bytes a character: measured, the budget stood for ~207 MB of heap, and
  // after the prewarm and every open draft the layers held 165 of 230 MB
  // live heap. `derived` gets its own budget so a run of
  // large PDFs cannot push out the RIS corpus and the station maps every
  // page reads (and LRU keeps those, being read on every request). `max`
  // lifts the driver's default of 1000 entries: `statement-document` alone
  // writes one tiny entry per Stellungnahme, hundreds per draft.
  //
  // `cache:nuxt:icon` is @nuxt/icon's, mounted apart so it cannot reach the
  // documents (22.10.2026). Its endpoint, /api/_nuxt_icon/:collection, is a
  // cached handler without a `base`, so its entries fell into `cache` — under
  // a key the request names, `<collection>_<first>_<count>_<hash>`. One
  // request of 12 KB asking for 968 lucide names stored 287 KB there, and
  // about 220 of them evicted every document fetched. The page itself asks
  // the endpoint for the four icons outside the client bundle, ~1 KB a
  // set; the longer mount point wins over `cache` (unstorage picks the
  // longest), so a flood of icon lists now evicts icon lists and nothing
  // else. Dev mounts it as well — `devStorage` is merged over `storage`
  // and names no such key — which only means icon lists stay in memory
  // there. Removing the endpoint instead (`icon.provider: 'none'`) was the
  // other way, and it fails silently: an icon added in dev stays blank
  // until a restart, because the bundle is scanned once at startup, and a
  // name assembled at runtime would be missing in production alone.
  //
  // `cache:nitro:functions:land-tgu-pdf` holds a Land's Textgegenüberstellung
  // as the Land served it, a day (`server/utils/laender/texts/tguBytesService.ts`,
  // 13.12.2026), so that a comparison not kept for want of RIS does not fetch
  // it again on every view. Apart from `cache` for the icons' reason: whole
  // PDFs, 250 kB at the median, which a run of opened comparisons would let
  // push out the RIS corpus. 8 MB holds some thirty, enough for the drafts
  // opened during an outage; a full mount costs a second fetch, never an answer.
  // Dev mounts plain memory there: Nitro's builder imports every mount
  // `devStorage` leaves to `storage`, and a `#server/…` driver does not
  // resolve in it (`documents` above).
  nitro: {
    storage: {
      cache: { driver: '#server/utils/cache/memoryDriver', maxSize: 64 * 1024 * 1024, max: 20_000 },
      derived: { driver: '#server/utils/cache/memoryDriver', maxSize: 48 * 1024 * 1024, max: 20_000 },
      documents: { driver: '#server/utils/cache/documentDriver' },
      'cache:nuxt:icon': { driver: 'lru-cache', maxSize: 1024 * 1024, max: 100 },
      'cache:nitro:functions:land-tgu-pdf': { driver: '#server/utils/cache/memoryDriver', maxSize: 8 * 1024 * 1024, max: 200 },
    },
    devStorage: {
      derived: { driver: 'memory' },
      'cache:nitro:functions:land-tgu-pdf': { driver: 'memory' },
      documents: { driver: 'fs-lite', base: '.data/documents' },
    },
  },
  // The object of a detail page is the Entwurf, not the Begutachtung, and
  // the URL now says so. Links from the first weeks are in circulation —
  // the RSS feed, the calendar, shared links — and they are the only thing
  // this project has that it cannot re-issue, so they keep working.
  // 301, because the move is permanent.
  routeRules: {
    // Security headers on every response, shipped with the app so they hold
    // whatever sits in front of it. The CSP here is the framing-only one for
    // responses that are not rendered pages (feeds, JSON, files); every
    // rendered HTML page replaces it with the full policy, which hashes that
    // page's inline scripts (server/plugins/csp.ts) and keeps
    // frame-ancestors 'none'. X-Frame-Options says the same as
    // frame-ancestors for browsers that predate it.
    '/**': {
      headers: {
        'strict-transport-security': 'max-age=31536000',
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'x-frame-options': 'DENY',
        'content-security-policy': 'frame-ancestors \'none\'',
      },
    },
    // „So funktioniert's" was dissolved on 14.11.2026: its method notes open
    // under the sections they describe, its definitions at the tags, and
    // what was left of it is the overview of the paths. The address stood in
    // the header, the sitemap and the README, so it lands there. The old
    // anchors (#vergleich, #lesefassung …) have no target any more.
    '/so-funktionierts': { redirect: { to: '/wege', statusCode: 301 } },
    // The answer of the Bund's laws without a draft row was renamed on
    // 10.12.2026, when it came to carry the budget procedure and „nicht
    // feststellbar" too (`FederalLawsOfPeriod`); its query (`?gp=`) goes along.
    '/api/ohne-begutachtung': { redirect: { to: '/api/bundesgesetze', statusCode: 301 } },
    // The drafts' list was /entwuerfe until 10.12.2026; this rule led there
    // until then and now leads to its successor, the Bund's list, so no
    // redirect leads to a redirect.
    '/begutachtungen': { redirect: { to: '/bund/entwuerfe', statusCode: 301 } },
    '/begutachtungen/**': { redirect: { to: '/entwuerfe/**', statusCode: 301 } },
    // The Begutachtungen without a Gegenstand had their own list for a few
    // hours on 17.09.2026 and their own detail path until 18.09.2026; the
    // list is a filter on /entwuerfe and the pages are `/entwuerfe/:id`.
    // They are still their own kind of
    // object with their own page anatomy — that difference belongs
    // in the page, not in a second URL prefix that calls two thirds of the
    // corpus „weitere". Both rules: the bare path lands on the filter, and
    // everything beneath it — detail pages and their `.ics` — keeps its
    // suffix. The bare path led to /entwuerfe?art=verordnung until
    // 10.12.2026; the filter now lives on the Bund's list.
    '/weitere-entwuerfe': { redirect: { to: '/bund/entwuerfe?norm=verordnung', statusCode: 301 } },
    '/weitere-entwuerfe/**': { redirect: { to: '/entwuerfe/**', statusCode: 301 } },
    // The header turned from kinds to levels on 10.12.2026 (EU · Bund ·
    // Länder), and two lists it named moved with it. /entwuerfe held
    // the Bund's and the Länder's drafts behind source chips; its successor
    // is the Bund's list, which sends an old link that still carries
    // ?quellen= on to the level it names (Nitro carries the query over).
    // /anliegen held the Anliegen an das Parlament, now on /bund/anliegen.
    // Exact paths only: the pages of one draft or Anliegen below them keep
    // their addresses. /eu-recht stays a page, „EU-Recht in Österreich";
    // the Commission's windows and the Citizens' Initiatives it held moved
    // to /eu/vorhaben and /eu/anliegen, and the page sends an old link with
    // one of their fragments on (a fragment never reaches the server).
    // /bund, /eu and /laender are the levels' own pages; as lists they
    // were never live, so nothing redirects from them.
    '/entwuerfe': { redirect: { to: '/bund/entwuerfe', statusCode: 301 } },
    '/anliegen': { redirect: { to: '/bund/anliegen', statusCode: 301 } },
    // The EU's „Wege der Gesetzgebung" stood here from 16.11.2026; since
    // 10.12.2026 one page holds the EU's, the Bund's and the Länder's ways
    // in the header's order. `?weg=` comes along (Nitro carries the query
    // over), and every row is on that page.
    '/eu-recht/wege': { redirect: { to: '/wege', statusCode: 301 } },
    // „Datenlage der Quellen" said per source what it publishes and what
    // the monitor reads of it. Since 23.12.2026 the vision holds the first
    // half, for the Bund and the nine Länder (its third part), and the
    // second is no page.
    // `?quelle=tirol` comes along (Nitro carries the query over) and chooses
    // the same Land's checklist there (`VISION_SOURCE_PARAM`); `#tirol` is
    // its anchor.
    '/datenlage': { redirect: { to: '/vision/aenderungen', statusCode: 301 } },
    // `/suche` redirected onto `/entwuerfe` from 22.09. to 17.11.2026 and
    // is the site search again since (`app/pages/suche.vue`): an old
    // `/suche?q=` link now lands on every list's answer.
    // `/live` was the address behind one Demokratiewoche event (21.10.2026)
    // and redirected into its video room. The event is over; the listing
    // that links it is not ours to change. It led to the start page until
    // 23.12.2026, when its successor came: the page of the next workshop.
    '/live': { redirect: { to: '/workshop', statusCode: 301 } },
    // The font carries no hash in its name, so Nitro sends it without a
    // Cache-Control and browsers guess a lifetime from Last-Modified — which
    // every deploy resets, so returning readers revalidated it over and over.
    // A year and immutable is safe because the face does not change, and a
    // different face would be a different file name.
    '/fonts/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
  },
  ui: {
    // Light-only prototype: Nuxt UI's color-mode integration would flip its
    // tokens dark on OS preference while our custom tokens stay light.
    colorMode: false,
    // Disables the @nuxt/fonts module, not web fonts: the one face, Source
    // Serif 4 SemiBold for headings, has been self-hosted from public/fonts
    // since 2026-08-27 (app/assets/css/main.css). Body text stays system
    // sans, and nothing is fetched from a third party at runtime.
    fonts: false,
    // Theme CSS only for the Nuxt UI components the app uses (five of
    // them), instead of all of Nuxt UI's. The one render-blocking
    // stylesheet goes from 208 to 85 KB, 28,7 to 14,4 KB gzipped (measured
    // 30.09.2026). Checked on production builds, 12 pages at 1280 and 390
    // px: no computed style and no box of any element changed, and every
    // class on the rendered pages still has its rule. What it does take
    // away: a utility our templates use only by accident of standing in a
    // Nuxt UI theme too. Such a class must be written out in full in our
    // own source, as Tailwind requires anyway; a class assembled from a
    // string is not found.
    experimental: { componentDetection: true },
  },
  // EU sovereignty: icons come exclusively from the locally installed
  // @iconify-json/lucide bundle — never at runtime from api.iconify.design.
  // The icons are Lucide's (ISC; those derived from Feather MIT), and both
  // licences ask that their notice travels with every copy. The package
  // ships none, so it is served beside the site as the font's is:
  // public/licenses/LICENSE-lucide.txt, the project's LICENSE file as read
  // on 05.12.2026. Take it again when the icon package is upgraded.
  icon: { fallbackToApi: false },
  // Dev watchers on polling: chokidar 5 uses fs.watch (no FSEvents anymore),
  // and this machine's watch capacity is exhausted by parallel dev servers
  // → EMFILE on startup. Only project files are polled (node_modules is
  // ignored), so the cost is negligible.
  vite: { server: { watch: { usePolling: true, interval: 300 } } },
  watchers: { chokidar: { usePolling: true, interval: 300 } },
  // Components register by plain file name (<SectionCredits>, not
  // <UiSectionCredits>) — keep file names globally unique across the
  // component subfolders.
  components: [{ path: '~/components', pathPrefix: false }],
  app: {
    head: {
      htmlAttrs: { lang: 'de-AT' },
      meta: [
        {
          name: 'description',
          content:
            'Laufende Begutachtungen des Bundes und der Länder: Fristen und Stellungnahmen – und was danach aus jedem Entwurf wurde: Regierungsvorlage, Beschluss, Gesetzblatt.',
        },
      ],
      link: [
        // § on the marker-yellow tile — the one identity mark (also the
        // header brand and the og:image). The § is the Source Serif 4
        // SemiBold glyph of the header, as a path: an SVG favicon that names
        // a font renders in whatever serif the visitor happens to have.
        // `favicon.svg` is the source; the .ico (16/32/48, the 16 with a
        // larger glyph so it stays legible) and the 180px touch icon (full
        // bleed — iOS rounds the corners itself) are renders of it. The
        // .ico is for everything that asks `/favicon.ico` without reading
        // the HTML: feed readers, bookmark lists, link-preview bots.
        { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        // The heading face, preloaded: the wordmark in the header uses it on
        // every page, above the fold, and the browser would otherwise find
        // the file only once the stylesheet is parsed — the wordmark and the
        // H1 then paint in Georgia first and swap. `crossorigin` is required
        // for a font preload even on the same origin, or the browser fetches
        // the file twice.
        {
          rel: 'preload',
          href: '/fonts/SourceSerif4-Semibold.woff2',
          as: 'font',
          type: 'font/woff2',
          crossorigin: '',
        },
        {
          rel: 'alternate',
          type: 'application/rss+xml',
          title: 'Begutachtungs-Monitor – RSS',
          href: '/feed.xml',
        },
      ],
    },
  },
  typescript: { strict: true },
})
