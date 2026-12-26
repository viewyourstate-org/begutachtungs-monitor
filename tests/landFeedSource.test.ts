import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { LandConsultation } from '../shared/types'
import type * as ClosedSources from '../shared/utils/closedSources'
import { withoutClosed } from './helpers/closedSources'

/**
 * A Land's RSS feed while its whole list cannot be read (23.11.2026): the
 * running drafts and a gap sentence, or an error, never an empty feed. The
 * calendar stays an error throughout.
 */
vi.stubGlobal('createError', (e: { statusCode: number; statusMessage: string }) => Object.assign(new Error(e.statusMessage), e))
/* An entry without its number is Tirol's, whose list is not read since 26.12.2026; here it is (what its feed says now: `closedSources.test.ts`). */
vi.mock('../shared/utils/closedSources', async (actual) => withoutClosed(await actual<typeof ClosedSources>(), 'gesetzentwuerfe-t'))
vi.mock('../server/utils/laender/sources', () => ({ readLaenderInWindow: vi.fn() }))

const { readLaenderInWindow } = vi.mocked(await import('../server/utils/laender/sources'))
const { LAND_FEED_RUNNING_ONLY_GAP, landFeedItems, landRssItems } = await import('../server/utils/laender/feedSource')
const { landsNotWhole } = await import('../shared/utils/landUnreadEntries')

const draft: LandConsultation = {
  id: 'stmk-1', land: 'stmk', kind: 'gesetz', title: 'Entwurf', startedAt: '2026-10-30', deadline: '2026-12-11',
  url: 'https://pallast2.stmk.gv.at/x', documents: [], active: true,
}
const read = (state: 'ok' | 'unavailable', items: LandConsultation[] = []) =>
  ({ items, undated: {}, verdicts: {}, sources: [{ land: 'stmk' as const, state, listUrl: 'https://pallast2.stmk.gv.at/' }] })

beforeEach(() => readLaenderInWindow.mockReset())

describe('a Land’s RSS feed', () => {
  it('carries the whole list, without a gap, when it can be read', async () => {
    readLaenderInWindow.mockResolvedValueOnce(read('ok', [draft]))
    expect(await landRssItems('stmk', 'XXVIII')).toEqual({ items: [draft], gap: null })
    expect(readLaenderInWindow).toHaveBeenCalledTimes(1)
  })

  it('falls back to the running drafts and says so', async () => {
    readLaenderInWindow.mockResolvedValueOnce(read('unavailable')).mockResolvedValueOnce(read('ok', [draft]))
    expect(await landRssItems('stmk', 'XXVIII')).toEqual({ items: [draft], gap: LAND_FEED_RUNNING_ONLY_GAP })
    expect(LAND_FEED_RUNNING_ONLY_GAP).toMatch(/^Gerade nicht abrufbar: /)
  })

  /* 23.12.2026: an entry the Land's list names without its number is no item; the feed's description names it. */
  it('names in its description an entry the Land\'s list gives without its number', async () => {
    const entry = { kind: 'gesetz' as const, title: 'Gesetz, mit dem das Tiroler Sozialbetreuungsberufegesetz geändert wird', startedAt: '2026-12-22', deadline: '2027-01-25', active: true }
    const withEntry = (state: 'ok' | 'unavailable', items: LandConsultation[] = [], e = entry) => {
      const r = read(state, items)
      return { ...r, sources: [{ ...r.sources[0]!, land: 't' as const, withoutNumber: [e] }] }
    }
    const sentence = 'Nicht im Monitor: „Gesetz, mit dem das Tiroler Sozialbetreuungsberufegesetz geändert wird“, Frist bis 25.01.2027. Die Liste des Landes Tirol nennt für diesen Entwurf noch keine Geschäftszahl des Landtags, und erst mit ihr nimmt ihn der Monitor auf.'
    readLaenderInWindow.mockResolvedValueOnce(withEntry('ok', [draft]))
    expect(await landRssItems('t', 'XXVIII')).toEqual({ items: [draft], gap: sentence })
    readLaenderInWindow.mockResolvedValueOnce(read('unavailable')).mockResolvedValueOnce(withEntry('ok', [draft]))
    expect(await landRssItems('t', 'XXVIII')).toEqual({ items: [draft], gap: `${LAND_FEED_RUNNING_ONLY_GAP} ${sentence}` })
    // Once its Frist has run out, it is worded as a row words it.
    readLaenderInWindow.mockResolvedValueOnce(withEntry('ok', [draft], { ...entry, active: false }))
    expect((await landRssItems('t', 'XXVIII')).gap).toContain('„Gesetz, mit dem das Tiroler Sozialbetreuungsberufegesetz geändert wird“, Frist endete am 25.01.2027. Die Liste')
  })

  /* 26.12.2026: a page of a Gesetzesvorhaben that did not read may hold a draft the feed then lacks. */
  it('names in its description an entry whose own page did not read, each under its lead word', async () => {
    const entry = (title: string, state: 'unreadable' | 'unavailable') => ({ title, url: 'https://vorarlberg.at/-/x', state })
    const withEntries = (...unreadEntries: ReturnType<typeof entry>[]) => {
      const r = read('ok', [draft])
      return { ...r, sources: [{ ...r.sources[0]!, land: 'vbg' as const, unreadEntries }] }
    }
    const gapOf = async (...entries: ReturnType<typeof entry>[]) => {
      readLaenderInWindow.mockResolvedValueOnce(withEntries(...entries))
      return (await landRssItems('vbg', 'XXVIII')).gap
    }
    expect(await gapOf(entry('Jagdgesetz', 'unreadable')))
      .toBe('Nicht lesbar: die Seite des Gesetzesvorhabens „Jagdgesetz“ in Vorarlberg, dessen Entwurf deshalb fehlen kann.')
    expect(await gapOf(entry('Jagdgesetz', 'unreadable'), entry('Baugesetz', 'unavailable'))).toBe(
      'Gerade nicht abrufbar: die Seite des Gesetzesvorhabens „Baugesetz“ in Vorarlberg, dessen Entwurf deshalb fehlen kann. ' +
      'Nicht lesbar: die Seite des Gesetzesvorhabens „Jagdgesetz“ in Vorarlberg, dessen Entwurf deshalb fehlen kann.')
    expect(await gapOf(entry('A', 'unavailable'), entry('B', 'unavailable'), entry('C', 'unavailable')))
      .toBe('Gerade nicht abrufbar: die Seiten der Gesetzesvorhaben „A“, „B“ und „C“ in Vorarlberg, deren Entwürfe deshalb fehlen können.')
    expect(await gapOf(...['A', 'B', 'C', 'D'].map((t) => entry(t, 'unavailable'))))
      .toBe('Gerade nicht abrufbar: die Seiten von 4 Gesetzesvorhaben in Vorarlberg, deren Entwürfe deshalb fehlen können.')
  })

  it('names an archive that did not read as what it is, beside its other drafts', async () => {
    const r = read('ok', [draft])
    const archive = { title: 'Archiv der Verordnungsentwürfe', url: 'https://www.land-oberoesterreich.gv.at/1', archiveOf: 'verordnung' as const }
    const gapOf = async (state: 'unreadable' | 'unavailable') => {
      readLaenderInWindow.mockResolvedValueOnce({ ...r, sources: [{ ...r.sources[0]!, land: 'ooe', unreadEntries: [{ ...archive, state }] }] })
      return landRssItems('ooe', 'XXVIII')
    }
    expect(await gapOf('unavailable')).toEqual({ items: [draft], gap: 'Gerade nicht abrufbar: das Archiv der Verordnungsentwürfe in Oberösterreich, dessen Entwürfe deshalb fehlen können.' })
    expect((await gapOf('unreadable')).gap).toBe('Nicht lesbar: das Archiv der Verordnungsentwürfe in Oberösterreich, dessen Entwürfe deshalb fehlen können.')
  })

  it('is an error, never an empty feed, with nothing running to show', async () => {
    readLaenderInWindow.mockResolvedValueOnce(read('unavailable')).mockResolvedValueOnce(read('ok', []))
    await expect(landRssItems('stmk', 'XXVIII')).rejects.toMatchObject({ statusCode: 503 })
  })

  it('is an error when the running drafts cannot be read either', async () => {
    readLaenderInWindow.mockResolvedValueOnce(read('unavailable')).mockResolvedValueOnce(read('unavailable'))
    await expect(landRssItems('stmk', 'XXVIII')).rejects.toMatchObject({ statusCode: 503 })
  })
})

describe('a Land’s calendar', () => {
  it('names a page that did not read, whose draft could have a Frist the calendar lacks', async () => {
    const r = read('ok', [draft])
    readLaenderInWindow.mockResolvedValueOnce({ ...r, sources: [{ ...r.sources[0]!, land: 'vbg', unreadEntries: [{ title: 'Jagdgesetz', url: 'https://vorarlberg.at/-/x', state: 'unavailable' }] }] })
    expect(await landFeedItems('vbg', 'XXVIII')).toEqual({ items: [draft], withoutNumber: [], gap: 'Gerade nicht abrufbar: die Seite des Gesetzesvorhabens „Jagdgesetz“ in Vorarlberg, dessen Entwurf deshalb fehlen kann.' })
  })

  it('stays an error rather than deleting events from a subscriber’s app', async () => {
    readLaenderInWindow.mockResolvedValueOnce(read('unavailable'))
    await expect(landFeedItems('stmk', 'XXVIII')).rejects.toMatchObject({ statusCode: 503 })
    expect(readLaenderInWindow).toHaveBeenCalledTimes(1)
  })

  it('keeps the Frist of an entry the Land\'s list names without its number, as an event of its own (23.12.2026)', async () => {
    const entry = { kind: 'gesetz' as const, title: 'Gesetz', startedAt: '2026-12-22', deadline: '2027-01-25', active: true }
    const r = read('ok', [draft])
    readLaenderInWindow.mockResolvedValueOnce({ ...r, sources: [{ ...r.sources[0]!, withoutNumber: [entry] }] })
    const { items, withoutNumber } = await landFeedItems('stmk', 'XXVIII')
    expect(items).toEqual([draft])
    expect(withoutNumber).toEqual([expect.objectContaining({ deadline: '2027-01-25', url: 'https://pallast2.stmk.gv.at/' })])
    readLaenderInWindow.mockResolvedValueOnce(read('ok', [draft]))
    expect((await landFeedItems('stmk', 'XXVIII')).withoutNumber).toEqual([])
  })
})

it('counts a Land with a page unread among those not whole, for every reader that says „none"', () => {
  const entry = { title: 'Jagdgesetz', url: 'https://vorarlberg.at/-/x', state: 'unreadable' as const }
  expect(landsNotWhole([{ land: 'sbg', state: 'ok' }, { land: 'vbg', state: 'ok', unreadEntries: [entry] }, { land: 'stmk', state: 'unavailable' }])).toEqual(['vbg', 'stmk'])
})
