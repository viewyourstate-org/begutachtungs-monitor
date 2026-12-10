import { describe, expect, it } from 'vitest'
import type { LaenderResponse, LandCode, LandSourceState } from '../shared/types'
import { LAND_CODES } from '../shared/utils/laender'
import { LAENDER_OVERVIEW_DE, laenderOverviewRows, openDraftsDe } from '../app/utils/laenderOverview'

/** An answer of `/api/laender` without parameters: the running drafts by Land, every source as given or ok. */
function answer(open: Partial<Record<LandCode, number>>, states: Partial<Record<LandCode, LandSourceState['state']>> = {}): Pick<LaenderResponse, 'items' | 'sources'> {
  const items = LAND_CODES.flatMap((land) =>
    Array.from({ length: open[land] ?? 0 }, (_, i) => ({ land, id: `${land}-${i}` }))) as unknown as LaenderResponse['items']
  const sources = LAND_CODES.map((land) => ({ land, state: states[land] ?? 'ok', listUrl: `https://land.example/${land}` }))
  return { items, sources }
}

const statusOf = (rows: ReturnType<typeof laenderOverviewRows>, land: LandCode) => rows.find((r) => r.land === land)!.status

describe('laenderOverviewRows', () => {
  it('has the nine Länder in their order, each linked to its own list', () => {
    const rows = laenderOverviewRows('ready', answer({}))
    expect(rows.map((r) => r.land)).toEqual([...LAND_CODES])
    expect(rows.find((r) => r.land === 'sbg')).toMatchObject({ name: 'Salzburg', href: '/laender/salzburg' })
  })

  it('counts a Land\'s open drafts where its source answered', () => {
    const rows = laenderOverviewRows('ready', answer({ sbg: 3, t: 1 }))
    expect(statusOf(rows, 'sbg')).toEqual({ kind: 'open', n: 3, text: '3 Entwürfe in Begutachtung' })
    expect(statusOf(rows, 't')).toEqual({ kind: 'open', n: 1, text: '1 Entwurf in Begutachtung' })
  })

  it('says none in words where the source answered with no open draft', () => {
    expect(statusOf(laenderOverviewRows('ready', answer({ sbg: 2 })), 'w')).toEqual({ kind: 'none', text: 'derzeit kein Entwurf in Begutachtung' })
  })

  it('never counts a Land that was not read: its state and its own list instead', () => {
    const rows = laenderOverviewRows('ready', answer({ ktn: 4 }, { ktn: 'unavailable', noe: 'unreadable' }))
    expect(statusOf(rows, 'ktn')).toEqual({ kind: 'gap', gap: 'unavailable', listUrl: 'https://land.example/ktn' })
    expect(statusOf(rows, 'noe')).toEqual({ kind: 'gap', gap: 'unreadable', listUrl: 'https://land.example/noe' })
  })

  it('reads a Land the answer does not name as not read, without a link', () => {
    const a = answer({})
    const rows = laenderOverviewRows('ready', { ...a, sources: a.sources.filter((s) => s.land !== 'vbg') })
    expect(statusOf(rows, 'vbg')).toEqual({ kind: 'gap', gap: 'unavailable', listUrl: null })
  })

  it('says nothing of any Land while the request is on its way or failed as a whole', () => {
    for (const state of ['loading', 'failed'] as const) {
      expect(laenderOverviewRows(state, null).every((r) => r.status.kind === 'pending'), state).toBe(true)
    }
    // A stale answer beside a failure is not shown as the Länder's state.
    expect(laenderOverviewRows('failed', answer({ sbg: 1 })).every((r) => r.status.kind === 'pending')).toBe(true)
  })

  it('words the loading line and the count as the list does', () => {
    expect(LAENDER_OVERVIEW_DE.loading).toBe('Die Entwürfe in Begutachtung werden noch geladen.')
    expect(openDraftsDe(1200)).toBe('1.200 Entwürfe in Begutachtung')
  })
})
