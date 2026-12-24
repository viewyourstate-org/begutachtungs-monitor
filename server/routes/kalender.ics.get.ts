/**
 * GET /kalender.ics — Begutachtungsfristen of the current GP, plus the ones
 * still running from the period before, as an iCalendar
 * subscription (all-day events, stable UIDs). Reuses the cached
 * list-81 leaf; the route itself is uncached.
 * Calendar apps refresh on a schedule — ETag/304 keeps that cheap.
 *
 * Optional ?quelle=t (or any Land's code): that Land's Fristen instead
 * (`feedSourceOf`, 25.10.2026); without it, the Bund's.
 *
 * Optional ?ressort=BMJ (11.12.2026): one ministry's Fristen of the Bund's,
 * by the feed's rule (`scopeToRessort`), under the ministry's name. A
 * well-formed code with nothing in it is an empty calendar, not an error,
 * as in the feed: a quiet ministry is no broken subscription.
 */
import { LAND_NAME } from '#shared/utils/laender'
import { dedupeDraftList } from '../utils/parliament/draftList'
import { feedSourceOf, landFeedItems } from '../utils/laender/feedSource'
import { RESSORT_RE, scopeToRessort } from '../utils/ressortScope'
import { merkeAbo } from '../utils/zaehlung/abos'

export default defineEventHandler(async (event) => {
  const siteUrl = useRuntimeConfig(event).public.siteUrl
  const source = feedSourceOf(event)
  // Parliament's open items publish no Frist: nothing a calendar could hold.
  if (source === 'parlament') throw createError({ statusCode: 404, statusMessage: 'Keine Fristen in dieser Quelle' })
  const ressortParam = firstQueryValue(getQuery(event).ressort)
  if (ressortParam !== undefined && (source !== 'bund' || !RESSORT_RE.test(ressortParam))) {
    throw createError({ statusCode: 404, statusMessage: 'Unbekanntes Ministerium' })
  }
  const code = ressortParam?.toUpperCase()
  const gp = await getCurrentGp()
  if (source !== 'bund') {
    merkeAbo(event, 'kalender', { quelle: source })
    const { items, withoutNumber, gap } = await landFeedItems(source, gp)
    const body = buildIcsCalendar(siteUrl, [], [], items, `Begutachtungsfristen – Land ${LAND_NAME[source]}`, withoutNumber, gap)
    return respondWithEtag(event, body, 'text/calendar; charset=utf-8')
  }
  // Verordnungsfristen too — they are deadlines like any other, and this
  // calendar is the account-free substitute for the alerts that are not
  // built.
  const [{ items }, risOnly, carryOver, risCarryOver] = await Promise.all([
    getDraftsForGp(gp),
    getRisOnlyForGp(gp),
    /* The Fristen that outlive a Periodenwechsel. This is the
     * subscription that makes the case: a calendar app replaces the whole
     * event set on every refresh, so without this a Frist still 18 days away
     * would simply have fallen out of the subscriber's calendar on the day
     * the new period convened (352/ME, 24.10.2024). */
    getCarryOverDrafts(gp),
    // The same for the RIS half, and it is the bigger one: 20 records
    // carried a Frist over the 2019 boundary against 4 Ministerialentwürfe.
    getCarryOverRisConsultations(gp),
  ])
  // Both halves get their `active` at request time, never from a cache:
  // `reconcileActive` for list 81, `withRisActiveOn` for the RIS records.
  // Folded as `/api/drafts` folds: a draft two Ressorts sent stands in list
  // 81 twice, and two VEVENTs with one UID make the calendar invalid under
  // RFC 5545 — apps then keep one of them, or neither.
  const me = dedupeDraftList([...items.map(reconcileActive), ...carryOver])
  const ris = [...withRisActiveOn(risOnly.items), ...risCarryOver]
  const scope = code ? scopeToRessort(code, me, ris) : null
  merkeAbo(event, 'kalender', { quelle: 'bund', ressort: code ? { code, bekannt: scope?.name != null } : undefined })
  const body = scope
    ? buildIcsCalendar(siteUrl, scope.me, scope.ris, [], `Begutachtungsfristen – ${scope.name ?? code}`)
    : buildIcsCalendar(siteUrl, me, ris)

  return respondWithEtag(event, body, 'text/calendar; charset=utf-8')
})
