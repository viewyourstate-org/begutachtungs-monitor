/**
 * GET /api/suche?q=…&gp=… → BegutSearchResponse: which of the period's
 * Begutachtungen and Regierungsvorlagen carry this keyword in their documents
 * (`?gp=` `aktuell`, `vorperiode` or a period code, the running one by
 * default; 10.12.2026 — the running Begutachtungen only until then).
 *
 * Without `q` the answer is the empty search with `corpusSize` — the page
 * can say what is being searched before anyone has typed anything.
 *
 * The length is capped, because every request triggers a request to RIS and
 * the parameter goes there unfiltered. Too short is not a keyword, too long
 * is not a search.
 */
import type { BegutSearchResponse } from '#shared/types'
import { searchFullText } from '../utils/search/begutSearchService'
import { gpFromParam, readGpQuery, requirePlausibleGp } from '../utils/http/params'

const MAX_QUERY_LEN = 100

export default defineEventHandler(async (event): Promise<BegutSearchResponse> => {
  const raw = firstQueryValue(getQuery(event).q) ?? ''
  if (raw.length > MAX_QUERY_LEN) {
    throw createError({ statusCode: 400, statusMessage: 'Die Suche ist zu lang' })
  }
  // `aktuell` (the default), `vorperiode` or a period code, as every list's
  // endpoint reads it; an unknown period is a 404, not the running one's hits.
  const currentGp = await getCurrentGp()
  const gp = requirePlausibleGp(gpFromParam(readGpQuery(event), currentGp), currentGp)
  return searchFullText(raw, gp)
})
