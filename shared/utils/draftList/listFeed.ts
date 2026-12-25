/**
 * The feed of a list of drafts (22.12.2026, maintainer's decision: „exactly
 * the list"): `/feed.xml?liste=bund|laender|<Land>&<the list's query>`.
 * Which lists have one, the address the list links (`listFeedQuery`), the
 * names its channel carries and its copy. Pure, so the route, the list's
 * link and the tests decide one address alike.
 *
 * A feed exists only for a list whose span runs to today (maintainer,
 * 22.12.2026): an old period never gets a new row, and every subscription
 * keeps its period's answers in the server's memory, a cold old period at
 * the cost of hundreds of upstream requests on its first read. „Today" is
 * decided from the list's own calendars: the running Bund period
 * (`getCurrentGp`, passed in), a Land's running Landtag period
 * (`runningLandPeriod`), or a span of the reader's own without an end.
 */
import type { LandCode } from '../../types'
import { draftStationLabel } from '../draftStations'
import { LAND_CODES } from '../laender'
import { BUND_DRAFTS_PATH, LAENDER_DRAFTS_PATH, LEVEL_PAGE_NAME_DE, landListNameDe, landListPath } from '../levelPaths'
import { type LandPeriodCalendars, LAND_PERIODS, landtagValue, periodViewFor, runningLandPeriod } from '../periodCalendar'
import { SITE_NAME_INTRODUCED_DE } from '../siteName'
import { TOPIC_NONE } from '../topics'
import { listLevelOf } from './facets'
import { activeFilterChips } from './filterChips'
import { type DraftFilterValues, draftUrlQuery } from './filters'
import type { ListSources } from './requests'
import { TOPIC_DE } from './topics'

/** The parameter that names the list: its presence makes `/feed.xml` a list's feed. */
export const LIST_FEED_PARAM = 'liste'

/** The lists with a feed: the Bund's, the Länder's together, and each Land's. Not the EU's and no Anliegen (maintainer, 22.12.2026). */
export type ListFeedListe = 'bund' | 'laender' | LandCode

/** `liste`'s value, or null for anything else (a 404). */
export function listFeedListeOf(value: unknown): ListFeedListe | null {
  if (value === 'bund' || value === 'laender') return value
  return typeof value === 'string' && (LAND_CODES as readonly string[]).includes(value) ? (value as LandCode) : null
}

/** The list's sources, as its page fixes them (`DraftListView`'s props). */
export function listFeedSourcesOf(liste: ListFeedListe): ListSources {
  if (liste === 'bund') return { bund: true, laender: [] }
  if (liste === 'laender') return { bund: false, laender: [...LAND_CODES] }
  return { bund: false, laender: [liste] }
}

/** The list's page. */
export function listFeedPathOf(liste: ListFeedListe): string {
  if (liste === 'bund') return BUND_DRAFTS_PATH
  if (liste === 'laender') return LAENDER_DRAFTS_PATH
  return landListPath(liste)
}

/** The list's name, as its page's title says it. */
export function listFeedNameDe(liste: ListFeedListe): string {
  if (liste === 'bund') return LEVEL_PAGE_NAME_DE[BUND_DRAFTS_PATH]
  if (liste === 'laender') return LEVEL_PAGE_NAME_DE[LAENDER_DRAFTS_PATH]
  return landListNameDe(liste)
}

/** The span filters of a list, as `listFiltersOfQuery` settled them. */
type SpanFilters = Pick<DraftFilterValues, 'gp' | 'landtag' | 'von' | 'bis'>

/**
 * Whether the span of a list runs to today: a span of the reader's own
 * without an end or with one not before today; else no period, or the
 * running one of the calendar in view. A Bund period offered on a Land's
 * own list lies before the Land's calendar, so it is old.
 */
export function listFeedRunsToday(
  liste: ListFeedListe,
  f: SpanFilters,
  currentGp: string,
  today: string,
  calendars: LandPeriodCalendars = LAND_PERIODS,
): boolean {
  if (f.von) return !f.bis || f.bis >= today
  const sources = listFeedSourcesOf(liste)
  const view = periodViewFor(sources.bund, sources.laender, calendars)
  if (view.mode === 'land') {
    if (f.gp) return false
    const running = runningLandPeriod(view.land, calendars)
    return !f.landtag || (!!running && f.landtag === landtagValue(view.land, running.id))
  }
  return !f.gp || f.gp === currentGp
}

/**
 * The filters with the running span written as no span: the running
 * period and an end not before today say what no span says, and a feed
 * that names them would end at the next Periodenwechsel or the next day.
 * The feed's address is written from this, and so is its title.
 */
export function withOpenSpan<F extends DraftFilterValues>(
  liste: ListFeedListe,
  f: F,
  currentGp: string,
  today: string,
  calendars: LandPeriodCalendars = LAND_PERIODS,
): F {
  if (f.von) return f.bis && f.bis >= today ? { ...f, bis: '' } : f
  return listFeedRunsToday(liste, f, currentGp, today, calendars) ? { ...f, gp: '', landtag: '' } : f
}

/**
 * The feed's query for a list's filters: `liste` and the list's own query
 * (`draftUrlQuery`) without its order, which a feed does not keep, and
 * without a span that only names today's (`withOpenSpan`). Null where the
 * span does not run to today: that list has no feed. The route reads
 * exactly this back (`tests/listFeed.test.ts`).
 */
export function listFeedQuery(
  liste: ListFeedListe,
  f: DraftFilterValues,
  currentGp: string,
  today: string,
  calendars: LandPeriodCalendars = LAND_PERIODS,
): Record<string, string | string[]> | null {
  if (!listFeedRunsToday(liste, f, currentGp, today, calendars)) return null
  const query = draftUrlQuery({ ...withOpenSpan(liste, f, currentGp, today, calendars), sort: 'frist', reversed: false })
  return { [LIST_FEED_PARAM]: liste, ...query }
}

/** A query as an address's search part, arrays repeated: `?liste=bund&thema=A&thema=B`. */
export function queryStringOf(query: Record<string, string | string[]>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    for (const v of Array.isArray(value) ? value : [value]) params.append(key, v)
  }
  const s = params.toString()
  return s ? `?${s}` : ''
}

/** The feed's address for a list's filters, or null where the list has none. */
export function listFeedPathFor(
  liste: ListFeedListe,
  f: DraftFilterValues,
  currentGp: string,
  today: string,
  calendars: LandPeriodCalendars = LAND_PERIODS,
): string | null {
  const query = listFeedQuery(liste, f, currentGp, today, calendars)
  return query ? `/feed.xml${queryStringOf(query)}` : null
}

/** The list's own address for the same filters: the channel's link, and where the cut note sends a reader. */
export function listFeedListPath(liste: ListFeedListe, query: Record<string, string | string[]>): string {
  const { [LIST_FEED_PARAM]: _liste, ...rest } = query
  return `${listFeedPathOf(liste)}${queryStringOf(rest)}`
}

/**
 * The list's filters by name, in the page's words: the wish „Stellungnahme
 * möglich", the station tab, the closed panel's chips (`activeFilterChips`),
 * the topics and the search term. A ministry stands by its name where the
 * answers know it (`ministryName`): the chip's code is enough beside the
 * select that names it, a feed's title stands alone in a reader.
 */
export function listFeedFilterLabelsDe(
  liste: ListFeedListe,
  f: DraftFilterValues,
  calendars: LandPeriodCalendars = LAND_PERIODS,
  ministryName?: string,
): string[] {
  const sources = listFeedSourcesOf(liste)
  const level = listLevelOf(sources.bund)
  const view = periodViewFor(sources.bund, sources.laender, calendars)
  const station = f.stations[0]
  return [
    ...(f.status === 'open' ? [LIST_FEED_DE.open] : []),
    ...(station ? [draftStationLabel(station, level)] : []),
    ...activeFilterChips({ ...f, level }, view, calendars).map((c) => (c.key === 'ministry' && ministryName ? ministryName : c.label)),
    ...f.thema.map((t) => (t === TOPIC_NONE ? TOPIC_DE.none : t)),
    ...(f.q ? [LIST_FEED_DE.search(f.q)] : []),
  ]
}

/** The feed's words. */
export const LIST_FEED_DE = {
  /** The channel's title: the site, the list, its filters. */
  title: (name: string, labels: readonly string[]) => `${SITE_NAME_INTRODUCED_DE} – ${name}${labels.length ? ` – ${labels.join(' · ')}` : ''}`,
  /** The channel's first sentence. */
  lead: (name: string, filtered: boolean) => `Die Einträge der Liste „${name}“${filtered ? ' mit den gewählten Filtern' : ''}, die zuletzt hinzugekommenen zuerst.`,
  /** The channel's last sentence: where the sources and their licences stand (maintainer, 22.12.2026). */
  credit: (siteUrl: string) => `Quellen und Lizenzen: ${siteUrl}/quellen`,
  /** „Stellungnahme möglich", the wish's chip. */
  open: 'Stellungnahme möglich',
  /** The search term, as a label. */
  search: (q: string) => `Suche „${q}“`,
  /**
   * The cap (`RSS_MAX_ITEMS`) cut the list: how many the feed holds of how
   * many, and where the rest stand. A running Frist is never cut, so the
   * feed can hold more than the newest.
   */
  cut: (newest: number, running: number, total: number, listUrl: string) =>
    `Der Feed enthält die ${newest} neuesten${running ? ` und ${running} weitere mit laufender Frist` : ''} von ${total} Einträgen; alle stehen in der Liste: ${listUrl}`,
} as const
