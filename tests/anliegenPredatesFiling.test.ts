import { describe, expect, it, vi } from 'vitest'
import { nitroCachedFunction } from './helpers/nitroCache'

/**
 * A Volksbegehren before 01.08.2021 (§ 23b GOG-NR, 13.12.2026): the server
 * marks the rows and the page whose 0 Stellungnahmen means „not possible"
 * (`predatesFilingOf`), by the Vorlagen' rule, and a row whose record did
 * not arrive in the period that straddles the day says „not read" rather
 * than a 0 its page would contradict (`countsWithoutRecord`).
 */

vi.stubGlobal('defineCachedFunction', nitroCachedFunction)
vi.stubGlobal('DERIVED_CACHE', '/derived')
const { countsWithoutRecord, predatesFilingOf } = await import('../server/utils/parliament/anliegenService')

const FLAG = { statementsstate: '9 Begutachtung erst ab 1.8.2021 bei dem Doktyp "VOLKBG" möglich' }
const vb = (gp: string, inr = 1) => ({ gp, kind: 'volksbegehren' as const, inr })

describe('predatesFilingOf', () => {
  it('marks a Volksbegehren of a period that ended before the day, with or without its record', () => {
    expect(predatesFilingOf(vb('XXVI', 433), null)).toEqual({ predatesFiling: true })
    expect(predatesFilingOf(vb('XXII', 206), {})).toEqual({ predatesFiling: true })
  })

  it('marks one of GP XXVII only by its record\'s flag', () => {
    expect(predatesFilingOf(vb('XXVII', 348), FLAG)).toEqual({ predatesFiling: true })
    expect(predatesFilingOf(vb('XXVII', 1797), { statementsstate: '0' })).toEqual({})
    expect(predatesFilingOf(vb('XXVII', 348), null)).toEqual({})
  })

  it('marks no other kind: § 23b Abs. 2 gives Petitionen and Bürgerinitiativen their own window', () => {
    expect(predatesFilingOf({ gp: 'XXVI', kind: 'petition', inr: 1 }, FLAG)).toEqual({})
    expect(predatesFilingOf({ gp: 'XXVI', kind: 'buergerinitiative', inr: 1 }, null)).toEqual({})
  })
})

describe('countsWithoutRecord', () => {
  const zero = { statements: 0, support: 0 }

  it('reads a 0 of a GP XXVII Volksbegehren as not read', () => {
    expect(countsWithoutRecord(vb('XXVII', 348), zero)).toEqual({ statements: null, support: 0 })
  })

  it('keeps every other count: above 0, a period on one side of the day, another kind', () => {
    expect(countsWithoutRecord(vb('XXVII', 773), { statements: 109, support: 0 })).toEqual({ statements: 109, support: 0 })
    expect(countsWithoutRecord(vb('XXVI', 433), zero)).toEqual(zero)
    expect(countsWithoutRecord(vb('XXVIII', 3), zero)).toEqual(zero)
    expect(countsWithoutRecord({ gp: 'XXVII', kind: 'petition', inr: 1 }, zero)).toEqual(zero)
  })
})
