/**
 * A 0 from a period before Parliament recorded the count is no count
 * (12.12.2026, `ANLIEGEN_COUNT_FIRST_GP`): no electronic Unterstützung of a
 * Petition or Bürgerinitiative before GP XXIV, no Stellungnahme before
 * XXII. The row says „nicht verzeichnet", the list's head says why once,
 * and the item's page drops the count's row for a „Nicht veröffentlicht"
 * sentence in the section where the row stood.
 */
import { describe, expect, it } from 'vitest'
import type { AnliegenKind, AnliegenRow } from '../shared/types'
import { anliegenCountRecorded } from '../shared/utils/anliegen'
import {
  anliegenCountsUnrecordedDe,
  anliegenRowView,
  anliegenSupportCount,
  sortAnliegenRows,
} from '../app/utils/anliegenView'

function row(gp: string, kind: AnliegenKind, inr: number, counts: AnliegenRow['counts']): AnliegenRow {
  return {
    root: { gp, kind, inr },
    title: `Titel ${inr}`,
    arrivedAt: '2001-01-01',
    lastStepAt: null,
    state: { kind: 'in-behandlung' },
    open: false,
    counts,
    carriedFrom: null,
  }
}

describe('anliegenCountRecorded', () => {
  it('takes a 0 before the first recorded period as no count', () => {
    expect(anliegenCountRecorded('support', { kind: 'petition', gp: 'XXIII' }, 0)).toBe(false)
    expect(anliegenCountRecorded('support', { kind: 'buergerinitiative', gp: 'XX' }, 0)).toBe(false)
    expect(anliegenCountRecorded('statements', { kind: 'petition', gp: 'XXI' }, 0)).toBe(false)
  })

  it('keeps a 0 from the first recorded period on, and any count above 0', () => {
    expect(anliegenCountRecorded('support', { kind: 'petition', gp: 'XXIV' }, 0)).toBe(true)
    expect(anliegenCountRecorded('statements', { kind: 'petition', gp: 'XXII' }, 0)).toBe(true)
    expect(anliegenCountRecorded('support', { kind: 'petition', gp: 'XX' }, 3)).toBe(true)
  })

  it('leaves a Volksbegehren and a Petition an den Bundesrat as they are', () => {
    expect(anliegenCountRecorded('statements', { kind: 'volksbegehren', gp: 'XXII' }, 0)).toBe(true)
    expect(anliegenCountRecorded('statements', { kind: 'petition-bundesrat', gp: 'BR' }, 0)).toBe(true)
  })
})

describe('the list', () => {
  it('says „nicht verzeichnet" in a row, never 0', () => {
    const v = anliegenRowView(row('XX', 'petition', 1, { statements: 0, support: 0 }))
    expect(v.secondCount?.value).toEqual({ kind: 'unrecorded' })
    expect(v.participation).toEqual({ kind: 'unrecorded' })
    const xxiii = anliegenRowView(row('XXIII', 'buergerinitiative', 2, { statements: 0, support: 0 }))
    expect(xxiii.secondCount?.value).toEqual({ kind: 'unrecorded' })
    expect(xxiii.participation).toEqual({ kind: 'count', count: 0 })
  })

  it('keeps a count not read apart from one not recorded', () => {
    expect(anliegenSupportCount(row('XX', 'petition', 1, { statements: null, support: null })).value).toEqual({ kind: 'unavailable' })
  })

  it('orders a count not recorded last, like one not read', () => {
    const rows = [
      row('XXIII', 'petition', 1, { statements: 0, support: 0 }),
      row('XXIII', 'petition', 2, { statements: 0, support: 5 }),
    ]
    expect(sortAnliegenRows(rows, 'unterstuetzungen', true).map((r) => r.root.inr)).toEqual([2, 1])
  })

  it('says why once in the head, only where the period and tab hold such rows', () => {
    expect(anliegenCountsUnrecordedDe({ art: 'alle', gp: 'XX' })).toEqual([
      'Nicht veröffentlicht: elektronische Unterstützungen verzeichnet das Parlament erst ab der XXIV. Gesetzgebungsperiode.',
      'Nicht veröffentlicht: Stellungnahmen verzeichnet das Parlament erst ab der XXII. Gesetzgebungsperiode.',
    ])
    expect(anliegenCountsUnrecordedDe({ art: 'petition', gp: 'XXIII' })).toHaveLength(1)
    expect(anliegenCountsUnrecordedDe({ art: 'volksbegehren', gp: 'XX' })).toEqual([])
    expect(anliegenCountsUnrecordedDe({ art: 'alle', gp: 'XXIV' })).toEqual([])
    expect(anliegenCountsUnrecordedDe({ art: 'alle', gp: '' })).toEqual([])
  })
})
