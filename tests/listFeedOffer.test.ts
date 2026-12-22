/**
 * What a list of drafts offers to follow it as it stands (`listFeedOfferOf`,
 * 22.12.2026): nothing while no filter is set, the filtered feed while its
 * span runs to today, a sentence instead where the span has ended.
 */
import { describe, expect, it } from 'vitest'
import { draftFiltersFromQuery } from '../shared/utils/draftList/filters'
import { feedFiltersBeyondCalendar, feedListeOf, listFeedOfferOf, ministryFeedPathOf, runningGpOf } from '../shared/utils/draftList/feedOffer'
import { listFiltersOfQuery } from '../shared/utils/draftList/pageFilters'
import { GP_STARTS, gpOfDay, intToRoman, romanToInt } from '../shared/utils/gp'
import { LAND_CODES } from '../shared/utils/laender'
import { landPeriodsOf, landtagValue } from '../shared/utils/periodCalendar'
import { listFeedUrlOf } from '../app/composables/useFeedUrls'

const TODAY = '2026-12-22'
const BUND = { bund: true, laender: [] }
const SBG = { bund: false, laender: ['sbg' as const] }
const ALLE = { bund: false, laender: LAND_CODES }

/* The calendar's own periods, never one written here. */
const gps = Object.keys(GP_STARTS).sort((a, b) => romanToInt(a)! - romanToInt(b)!)
const RUNNING_GP = gps.at(-1)!
const OLD_GP = gps.at(-2)!
const [runningSbg, oldSbg] = landPeriodsOf('sbg')

const offer = (query: Record<string, unknown>, sources: Parameters<typeof listFeedOfferOf>[1] = BUND) =>
  listFeedOfferOf(draftFiltersFromQuery(query), sources, TODAY)

describe('listFeedOfferOf', () => {
  it('offers nothing while no filter is set where a source line stands', () => {
    expect(offer({})).toEqual({ kind: 'none' })
    expect(offer({}, SBG)).toEqual({ kind: 'none' })
  })

  it('offers every Land\'s whole list without a filter: it has no source line', () => {
    expect(offer({}, ALLE)).toEqual({ kind: 'link', query: { liste: 'laender' }, whole: true })
    expect(offer({ status: 'open' }, ALLE)).toEqual({ kind: 'link', query: { liste: 'laender', status: 'open' } })
  })

  it('takes the order for no filter', () => {
    expect(offer({ sort: 'stellungnahmen', reverse: '1' })).toEqual({ kind: 'none' })
  })

  it('carries the filters and the list, without the order', () => {
    expect(offer({ thema: 'Bildung', status: 'open', sort: 'stellungnahmen' })).toEqual({
      kind: 'link',
      query: { liste: 'bund', status: 'open', thema: 'Bildung' },
    })
    expect(offer({ begutachtung: 'ohne' }, SBG)).toEqual({ kind: 'link', query: { liste: 'sbg', begutachtung: 'ohne' } })
    expect(offer({ status: 'open' }, ALLE)).toEqual({ kind: 'link', query: { liste: 'laender', status: 'open' } })
  })

  it('offers the running Bund period, and a sentence for one that has ended', () => {
    expect(offer({ gp: RUNNING_GP, thema: 'Bildung' }).kind).toBe('link')
    expect(offer({ gp: OLD_GP, thema: 'Bildung' })).toEqual({ kind: 'closed' })
    expect(offer({ gp: OLD_GP })).toEqual({ kind: 'closed' })
  })

  it('reads the running period from the list when the server names a newer one than the calendar', () => {
    const newer = intToRoman(romanToInt(RUNNING_GP)! + 1)
    const filters = draftFiltersFromQuery({ gp: RUNNING_GP, status: 'open' })
    expect(listFeedOfferOf(filters, { ...BUND, currentGp: newer }, TODAY)).toEqual({ kind: 'closed' })
    expect(listFeedOfferOf(filters, { ...BUND, currentGp: RUNNING_GP }, TODAY).kind).toBe('link')
  })

  it('offers a Land\'s running Landtag period, not an older one', () => {
    expect(offer({ landtag: landtagValue('sbg', runningSbg!.id), status: 'open' }, SBG).kind).toBe('link')
    expect(offer({ landtag: landtagValue('sbg', oldSbg!.id), status: 'open' }, SBG)).toEqual({ kind: 'closed' })
  })

  it('offers a span of the reader\'s own that runs to today, not one that ended', () => {
    expect(offer({ von: '2026-11-02' }).kind).toBe('link')
    expect(offer({ von: '2026-11-02', bis: TODAY }).kind).toBe('link')
    expect(offer({ von: '2026-11-02', bis: '2026-11-30' })).toEqual({ kind: 'closed' })
  })
})

describe('runningGpOf', () => {
  const calendarGp = gpOfDay(TODAY)!
  const ahead = intToRoman(romanToInt(calendarGp)! + 1)

  it('takes the period the answers name first', () => {
    expect(runningGpOf([calendarGp, OLD_GP], '', TODAY)).toBe(calendarGp)
    expect(runningGpOf([calendarGp, OLD_GP], OLD_GP, TODAY)).toBe(calendarGp)
    // The server knows a newer period than the calendar, and the reader did not ask for it.
    expect(runningGpOf([ahead, calendarGp], calendarGp, TODAY)).toBe(ahead)
    expect(runningGpOf([ahead, calendarGp], '', TODAY)).toBe(ahead)
  })

  it('never takes a requested period one ahead, which the answers only appended, for the running one', () => {
    // `/bund/entwuerfe?gp=<one ahead>`: the answers append it, sorted first.
    expect(runningGpOf([ahead, calendarGp, OLD_GP], ahead, TODAY)).toBe(calendarGp)
    expect(listFeedOfferOf(draftFiltersFromQuery({ gp: ahead, thema: 'Bildung' }), { ...BUND, currentGp: runningGpOf([ahead, calendarGp], ahead, TODAY) }, TODAY))
      .toEqual({ kind: 'closed' })
  })

  it('is undefined before the first answer, so the calendar stands in', () => {
    expect(runningGpOf([], RUNNING_GP, TODAY)).toBeUndefined()
  })
})

describe('ministryFeedPathOf', () => {
  it('is the link the Bund\'s list offers under the ministry', () => {
    const offer = listFeedOfferOf(listFiltersOfQuery({ ministry: 'BMJ' }, BUND), BUND, TODAY)
    expect(offer.kind).toBe('link')
    expect(ministryFeedPathOf('BMJ', TODAY)).toBe(listFeedUrlOf((offer as { query: Record<string, string | string[]> }).query))
  })
})

describe('feedListeOf', () => {
  it('names the Bund, one Land, or every Land', () => {
    expect(feedListeOf(BUND)).toBe('bund')
    expect(feedListeOf(SBG)).toBe('sbg')
    expect(feedListeOf(ALLE)).toBe('laender')
  })
})

describe('listFeedUrlOf', () => {
  it('repeats a parameter with several values and encodes each', () => {
    expect(listFeedUrlOf({ liste: 'bund', thema: ['Bildung', 'Arbeit & Soziales'], status: 'open' }))
      .toBe('/feed.xml?liste=bund&thema=Bildung&thema=Arbeit+%26+Soziales&status=open')
  })
})

describe('feedFiltersBeyondCalendar', () => {
  const listOffer = (query: Record<string, string>, sources: Parameters<typeof listFeedOfferOf>[1] = BUND) =>
    listFeedOfferOf(listFiltersOfQuery(query, sources), sources, TODAY)
  const listOfferOf = (query: Record<string, string | string[]>) => listFeedOfferOf(listFiltersOfQuery(query, BUND), BUND, TODAY)

  it('is false without a filter, and on every Land\'s whole list', () => {
    expect(feedFiltersBeyondCalendar(listOffer({}))).toBe(false)
    expect(feedFiltersBeyondCalendar(listOffer({}, SBG))).toBe(false)
    expect(feedFiltersBeyondCalendar(listOffer({}, ALLE))).toBe(false)
  })

  it('is true for a filter the calendar does not follow, and for a closed span', () => {
    expect(feedFiltersBeyondCalendar(listOffer({ status: 'open' }, SBG))).toBe(true)
    expect(feedFiltersBeyondCalendar(listOffer({ gp: OLD_GP }))).toBe(true)
  })

  it('is false for a ministry alone, whose calendar holds the same drafts, and true with a filter beside it', () => {
    expect(feedFiltersBeyondCalendar(listOffer({ ministry: 'BMJ' }), 'BMJ')).toBe(false)
    expect(feedFiltersBeyondCalendar(listOffer({ ministry: 'BMJ', thema: 'Bildung' }), 'BMJ')).toBe(true)
    // A second kind beside „Ministerien" brings rows the ministry's calendar does not hold.
    expect(feedFiltersBeyondCalendar(listOfferOf({ ministry: 'BMJ', wer: ['ministerien', 'klubs'] }), 'BMJ')).toBe(true)
    expect(feedFiltersBeyondCalendar(listOfferOf({ ministry: 'BMJ', wer: ['ministerien', 'ausschuesse'] }), 'BMJ')).toBe(true)
  })
})
