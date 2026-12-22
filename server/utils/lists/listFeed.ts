/**
 * `/feed.xml?liste=…` (22.12.2026): the feed of a list of drafts, exactly
 * the list. The address is the list's own query (`listFeedQuery`); the
 * filters are read as the page reads them (`listFiltersOfQuery`), the rows
 * come from the same nine answers (`listDataFor`), and the channel carries
 * the page's gap sentences (`listNotesOf`).
 *
 * - 404: `liste` beside `quelle`, `ressort` or `art` (one feed, one
 *   address), an unknown list, or a span that does not run to today
 *   (`listFeedRunsToday`).
 * - 503: the half that carries the page failed (the page then shows its
 *   failure and no row), or every source the list asked failed and there
 *   is no row; the reader keeps what it has and asks again.
 * - Rows and a gap: 200, the gap in the channel's description. Every
 *   source answered and no row: a valid empty feed.
 */
import type { H3Event } from 'h3'
import { listFeedFilterLabelsDe, listFeedListPath, listFeedListeOf, listFeedNameDe, listFeedQuery, listFeedSourcesOf, queryStringOf, withOpenSpan, LIST_FEED_PARAM } from '#shared/utils/draftList/listFeed'
import { draftCountFailedDe } from '#shared/utils/draftList/countLine'
import { listNotesOf } from '#shared/utils/draftList/listNotes'
import { listFiltersOfQuery } from '#shared/utils/draftList/pageFilters'
import { listLevelOf } from '#shared/utils/draftList/facets'
import { todayIso } from '#shared/utils/format'
import { withinListSearchCaps } from '#shared/utils/searchHaystack'
import { buildListRssFeed } from '../listFeedRss'
import { merkeAbo } from '../zaehlung/abos'
import { filterVokabularOf, merkeFilter } from '../zaehlung/filter'
import { LIST_ANSWERS } from './answers'
import { listDataFor } from './listData'

/** A ministry's name as the list's answers give it, for the channel's title. */
function ministryNameOf(code: string, data: Awaited<ReturnType<typeof listDataFor>>['data']): string | undefined {
  if (!code) return undefined
  const ministries = [data.drafts, data.ris].flatMap((a) => (a?.state === 'ok' ? a.value.ministries : []))
  return ministries.find((m) => m.code.toUpperCase() === code.toUpperCase())?.name || undefined
}

/** The parameters of the source feeds, which a list's feed does not take. */
const SOURCE_FEED_PARAMS = ['quelle', 'ressort', 'art'] as const

export async function listFeedResponse(event: H3Event): Promise<string> {
  const query = getQuery(event)
  if (SOURCE_FEED_PARAMS.some((p) => query[p] !== undefined)) {
    throw createError({ statusCode: 404, statusMessage: 'Eine Liste oder eine Quelle, nicht beides' })
  }
  const liste = listFeedListeOf(firstQueryValue(query[LIST_FEED_PARAM]))
  if (!liste) throw createError({ statusCode: 404, statusMessage: 'Unbekannte Liste' })

  const sources = listFeedSourcesOf(liste)
  const { [LIST_FEED_PARAM]: _liste, ...listQuery } = query
  const filters = listFiltersOfQuery(listQuery, sources)
  // `/api/drafts`' caps on the search (`readListSearch`): every poll runs it over the period's rows.
  if (filters.q && !withinListSearchCaps(filters.q)) throw createError({ statusCode: 400, statusMessage: 'Die Suche ist zu lang' })
  const currentGp = await getCurrentGp()
  const today = todayIso()
  const feedQuery = listFeedQuery(liste, filters, currentGp, today)
  if (!feedQuery) throw createError({ statusCode: 404, statusMessage: 'Kein Feed für einen vergangenen Zeitraum' })
  merkeAbo(event, 'feed', { quelle: 'liste', liste })

  const { filters: settled, data, list } = await listDataFor(filters, sources, LIST_ANSWERS)
  /* The half that carries the page (`useDraftHalves`' gate): where it
   * failed the page shows no row, only its failure, and so does the feed. */
  const lead = list.requests.drafts.wanted ? data.drafts : list.requests.ris.wanted ? data.ris : list.requests.laender.wanted ? data.laender : null
  const asked = Object.values(data).filter((a) => a.state !== 'off')
  const allFailed = !list.rows.length && asked.length > 0 && asked.every((a) => a.state === 'failed')
  if (lead?.state === 'failed' || allFailed) {
    throw createError({ statusCode: 503, statusMessage: 'Die Quellen der Liste sind gerade nicht abrufbar' })
  }
  /* Each filter value once more (`filter.ts`), from the filters the list
   * settled on and named against what its answers hold. After the 503: a
   * failed answer has no vocabulary, and every topic would read „andere". */
  merkeFilter(event, liste, settled, filterVokabularOf(data))
  const { gaps } = listNotesOf(list, settled, sources, data)

  const siteUrl = useRuntimeConfig(event).public.siteUrl
  const body = buildListRssFeed({
    siteUrl,
    name: listFeedNameDe(liste),
    /* The filters the rows were read with (a write-back may have dropped
     * one the address named), the running span unnamed as the address
     * leaves it. */
    labels: listFeedFilterLabelsDe(liste, withOpenSpan(liste, settled, currentGp, today), undefined, ministryNameOf(settled.ministry, data)),
    selfPath: `/feed.xml${queryStringOf(feedQuery)}`,
    listPath: listFeedListPath(liste, feedQuery),
    gp: list.selectedGp || currentGp,
    station: settled.stations[0] ?? null,
    level: listLevelOf(sources.bund),
    rows: list.rows,
    gaps,
    countFailed: draftCountFailedDe(list.countInput),
  })
  return respondWithEtag(event, body, 'application/rss+xml; charset=utf-8')
}
