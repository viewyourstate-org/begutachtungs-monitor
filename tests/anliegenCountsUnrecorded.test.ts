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
import { anliegenCountState } from '../shared/utils/anliegen'
import {
  anliegenCountColumns,
  anliegenCountsUnrecordedDe,
  anliegenSortIn,
  anliegenRowView,
  anliegenSortNotesDe,
  anliegenStatementsImpossibleDe,
  anliegenSupportCount,
  sortAnliegenRows,
} from '../app/utils/anliegenView'

function row(gp: string, kind: AnliegenKind, inr: number, counts: AnliegenRow['counts'], arrivedAt = '2001-01-01', predatesFiling = false): AnliegenRow {
  return {
    ...(predatesFiling ? { predatesFiling: true as const } : {}),
    root: { gp, kind, inr },
    title: `Titel ${inr}`,
    arrivedAt,
    lastStepAt: null,
    state: { kind: 'in-behandlung' },
    open: false,
    counts,
    carriedFrom: null,
  }
}

const item = (kind: AnliegenKind, gp: string, arrivedAt: string | null = null) => ({ root: { kind, gp }, arrivedAt })

describe('anliegenCountState', () => {
  it('takes a 0 before the first recorded period as no count', () => {
    expect(anliegenCountState('support', item('petition', 'XXIII'), 0)).toEqual({ kind: 'unrecorded' })
    expect(anliegenCountState('support', item('buergerinitiative', 'XX'), 0)).toEqual({ kind: 'unrecorded' })
    expect(anliegenCountState('statements', item('petition', 'XXI'), 0)).toEqual({ kind: 'unrecorded' })
  })

  it('keeps a 0 from the first recorded period on, any count above 0, and a count not read', () => {
    expect(anliegenCountState('support', item('petition', 'XXIV'), 0)).toEqual({ kind: 'count', count: 0 })
    expect(anliegenCountState('statements', item('petition', 'XXII'), 0)).toEqual({ kind: 'count', count: 0 })
    expect(anliegenCountState('support', item('petition', 'XX'), 3)).toEqual({ kind: 'count', count: 3 })
    expect(anliegenCountState('support', item('petition', 'XX'), null)).toEqual({ kind: 'unavailable' })
  })

  it('reads a Petition an den Bundesrat by the period it arrived in', () => {
    // 15/PET-BR arrived on 10.04.1997 (XX); 26/PET-BR, the first with support, on 17.06.2009 (XXIV).
    expect(anliegenCountState('support', item('petition-bundesrat', 'BR', '1997-04-10'), 0)).toEqual({ kind: 'unrecorded' })
    expect(anliegenCountState('statements', item('petition-bundesrat', 'BR', '1997-04-10'), 0)).toEqual({ kind: 'unrecorded' })
    expect(anliegenCountState('support', item('petition-bundesrat', 'BR', '2009-06-17'), 0)).toEqual({ kind: 'count', count: 0 })
    // Without a day of arrival no period can be told, and the 0 stands as read.
    expect(anliegenCountState('support', item('petition-bundesrat', 'BR', null), 0)).toEqual({ kind: 'count', count: 0 })
  })

  it('leaves a Volksbegehren as it is', () => {
    expect(anliegenCountState('statements', item('volksbegehren', 'XXII'), 0)).toEqual({ kind: 'count', count: 0 })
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

  it('orders a count not recorded last, like one not read, and says so', () => {
    const rows = [
      row('XXIII', 'petition', 1, { statements: 0, support: 0 }),
      row('XXIII', 'petition', 2, { statements: 0, support: 5 }),
    ]
    expect(sortAnliegenRows(rows, 'unterstuetzungen', true).map((r) => r.root.inr)).toEqual([2, 1])
    // One line with the reason, not a second one about the same row (13.12.2026).
    expect(anliegenSortNotesDe(rows.map(anliegenRowView), 'unterstuetzungen')).toEqual([])
    expect(anliegenCountsUnrecordedDe(rows, 'unterstuetzungen')).toEqual([
      'Nicht veröffentlicht: elektronische Unterstützungen verzeichnet das Parlament erst ab der XXIV. Gesetzgebungsperiode; 1 Anliegen ohne verzeichnete Unterstützungen steht am Ende.',
    ])
    expect(anliegenCountsUnrecordedDe(rows, 'stand')).toEqual([
      'Nicht veröffentlicht: elektronische Unterstützungen verzeichnet das Parlament erst ab der XXIV. Gesetzgebungsperiode.',
    ])
  })

  it('says why once in the head, in one sentence for both counts, only while such a row is in view', () => {
    const xx = [row('XX', 'petition', 1, { statements: 0, support: 0 }), row('XX', 'petition', 2, { statements: 0, support: 0 })]
    expect(anliegenCountsUnrecordedDe(xx)).toEqual([
      'Nicht veröffentlicht: Unterstützungen und Stellungnahmen; das Parlament verzeichnet Stellungnahmen erst ab der XXII., elektronische Unterstützungen erst ab der XXIV. Gesetzgebungsperiode.',
    ])
    expect(anliegenCountsUnrecordedDe([row('XXIII', 'petition', 1, { statements: 0, support: 0 })])).toEqual([
      'Nicht veröffentlicht: elektronische Unterstützungen verzeichnet das Parlament erst ab der XXIV. Gesetzgebungsperiode.',
    ])
    expect(anliegenCountsUnrecordedDe([row('XXIV', 'petition', 1, { statements: 0, support: 0 })])).toEqual([])
    expect(anliegenCountsUnrecordedDe([])).toEqual([])
  })

  it('draws no column where no row in view has a value for it, and orders by Stand then', () => {
    const xx = [row('XX', 'petition', 1, { statements: 0, support: 0 })]
    expect(anliegenCountColumns(xx)).toEqual({ support: false, statements: false })
    expect(anliegenSortIn('unterstuetzungen', anliegenCountColumns(xx))).toBe('stand')
    // XXIII records Stellungnahmen, not Unterstützungen; a Volksbegehren decides neither.
    const xxiii = [row('XXIII', 'petition', 1, { statements: 0, support: 0 }), row('XXIII', 'volksbegehren', 2, { statements: 0, support: null })]
    expect(anliegenCountColumns(xxiii)).toEqual({ support: false, statements: true })
    expect(anliegenSortIn('stellungnahmen', anliegenCountColumns(xxiii))).toBe('stellungnahmen')
    // A count above 0, or one not read, keeps the column, and the rows without one say „nicht verzeichnet".
    expect(anliegenCountColumns([...xx, row('XX', 'petition', 3, { statements: 0, support: 4 })]).support).toBe(true)
    expect(anliegenCountColumns([...xx, row('XX', 'petition', 3, { statements: null, support: null })])).toEqual({ support: true, statements: true })
    expect(anliegenCountColumns([])).toEqual({ support: true, statements: true })
  })
})

describe('a Volksbegehren before Stellungnahmen were possible (§ 23b GOG-NR, 01.08.2021)', () => {
  // 433 d.B. XXVI (Frauenvolksbegehren) and 348 d.B. XXVII (Klimavolksbegehren) hold 0 with the flag; 773 d.B. XXVII holds 109.
  const frauen = row('XXVI', 'volksbegehren', 433, { statements: 0, support: 0 }, '2018-11-30', true)
  const klima = row('XXVII', 'volksbegehren', 348, { statements: 0, support: 0 }, '2020-09-01', true)
  const impf = row('XXVII', 'volksbegehren', 773, { statements: 109, support: 0 }, '2021-03-29', true)
  const wohnen = row('XXVII', 'volksbegehren', 1797, { statements: 0, support: 0 }, '2022-11-22')

  it('reads a 0 as not possible, a count above 0 as a count, and a 0 without the mark as 0', () => {
    expect(anliegenCountState('statements', { ...item('volksbegehren', 'XXVI'), predatesFiling: true }, 0)).toEqual({ kind: 'impossible' })
    expect(anliegenCountState('statements', { ...item('volksbegehren', 'XXVII'), predatesFiling: true }, 109)).toEqual({ kind: 'count', count: 109 })
    expect(anliegenCountState('statements', item('volksbegehren', 'XXVII'), 0)).toEqual({ kind: 'count', count: 0 })
    expect(anliegenCountState('statements', { ...item('volksbegehren', 'XXVI'), predatesFiling: true }, null)).toEqual({ kind: 'unavailable' })
  })

  it('draws „nicht möglich" in the row and says why once in the head', () => {
    expect(anliegenRowView(frauen).participation).toEqual({ kind: 'impossible' })
    expect(anliegenRowView(impf).participation).toEqual({ kind: 'count', count: 109 })
    expect(anliegenRowView(wohnen).participation).toEqual({ kind: 'count', count: 0 })
    expect(anliegenStatementsImpossibleDe([frauen, wohnen])).toEqual(['Stellungnahmen an den Nationalrat waren erst ab 01.08.2021 möglich.'])
    expect(anliegenStatementsImpossibleDe([impf, wohnen])).toEqual([])
  })

  it('orders them last by Stellungnahmen and says so', () => {
    const rows = [klima, wohnen, impf]
    expect(sortAnliegenRows(rows, 'stellungnahmen').map((r) => r.root.inr)).toEqual([773, 1797, 348])
    expect(sortAnliegenRows(rows, 'stellungnahmen', true).map((r) => r.root.inr)).toEqual([1797, 773, 348])
    expect(anliegenSortNotesDe(rows.map(anliegenRowView), 'stellungnahmen')).toEqual([])
    expect(anliegenStatementsImpossibleDe(rows, 'stellungnahmen')).toEqual([
      'Stellungnahmen an den Nationalrat waren erst ab 01.08.2021 möglich; 1 Volksbegehren ohne Stellungnahme steht am Ende.',
    ])
    expect(anliegenStatementsImpossibleDe([frauen, klima], 'stellungnahmen')).toEqual([
      'Stellungnahmen an den Nationalrat waren erst ab 01.08.2021 möglich; 2 Volksbegehren ohne Stellungnahmen stehen am Ende.',
    ])
  })

  it('draws no Stellungnahmen column where no row in view has a value', () => {
    expect(anliegenCountColumns([frauen, klima]).statements).toBe(false)
    expect(anliegenCountColumns([frauen, wohnen]).statements).toBe(true)
  })
})
