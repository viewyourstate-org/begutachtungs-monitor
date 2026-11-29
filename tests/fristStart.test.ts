/**
 * Where a federal draft's Frist is counted from (decided 28.11.2026): the
 * start the ministry recorded in RIS where the join pairs the draft with a
 * record, else Parliament's Einlangen — the rule (`shared/utils/fristStart.ts`)
 * and the server step that attaches the start to list rows
 * (`server/utils/ris/fristStart.ts`).
 */
import { describe, expect, it } from 'vitest'
import { draftFristStart, fristStartOf } from '../shared/utils/fristStart'
import { attachFristStart } from '../server/utils/ris/fristStart'
import { fristLevelDe } from '../app/utils/deadlines'
import { spanInDays } from '../shared/utils/format'
import { draftSummary } from './helpers/builders'

describe('fristStartOf — the one rule', () => {
  it('takes RIS\'s start where there is one, else Einlangen', () => {
    expect(fristStartOf('2025-06-20', '2025-06-18')).toBe('2025-06-18')
    expect(fristStartOf('2025-10-13', null)).toBe('2025-10-13')
    expect(fristStartOf('2025-10-13', undefined)).toBe('2025-10-13')
    expect(fristStartOf('2025-10-13', '')).toBe('2025-10-13')
  })

  it('also where RIS starts LATER than Einlangen: RIS is the ministry\'s record', () => {
    expect(fristStartOf('2025-06-20', '2025-06-21')).toBe('2025-06-21')
  })

  it('is null only where neither is known', () => {
    expect(fristStartOf(null, null)).toBeNull()
    expect(fristStartOf('', undefined)).toBeNull()
    expect(fristStartOf(undefined, '2025-06-18')).toBe('2025-06-18')
  })
})

describe('draftFristStart — for a draft object', () => {
  it('reads `fristStart` where the server attached it, else `arrivedAt`', () => {
    expect(draftFristStart({ arrivedAt: '2025-06-20', fristStart: '2025-06-18' })).toBe('2025-06-18')
    expect(draftFristStart({ arrivedAt: '2025-10-13' })).toBe('2025-10-13')
    expect(draftFristStart({ arrivedAt: '2025-10-13', fristStart: null })).toBe('2025-10-13')
  })

  /* The real cases of GP XXVIII the decision moves, end to end through the
     production class. */
  it('moves the drafts the decision names', () => {
    const line = (d: { arrivedAt: string; fristStart?: string }, deadline: string) => fristLevelDe(draftFristStart(d), deadline)
    // 30/ME: 40 → 42 days, gains „Volle Frist".
    expect(line({ arrivedAt: '2025-06-20' }, '2025-07-30')).toBe('Frist 40 Tage')
    expect(line({ arrivedAt: '2025-06-20', fristStart: '2025-06-18' }, '2025-07-30')).toBe('Volle Frist: 6 Wochen')
    // 12/ME: 13 → 31 days, from „Kurze Frist" to under the Regelfall.
    expect(line({ arrivedAt: '2025-04-29' }, '2025-05-12')).toBe('Kurze Frist: 13 Tage')
    expect(spanInDays(draftFristStart({ arrivedAt: '2025-04-29', fristStart: '2025-04-11' }), '2025-05-12')).toBe(31)
    expect(line({ arrivedAt: '2025-04-29', fristStart: '2025-04-11' }, '2025-05-12')).toBe('Frist 31 Tage')
    // 60/ME: no RIS record — 28 days from Einlangen.
    expect(spanInDays(draftFristStart({ arrivedAt: '2025-10-13' }), '2025-11-10')).toBe(28)
  })
})

describe('attachFristStart — the server step', () => {
  const row = (gp: string, inr: number, arrivedAt = '2025-06-20') => draftSummary({ gp, inr, citation: `${inr}/ME`, arrivedAt })
  const map = (gp: string, rows: { inr: number; risBeginn: string | null }[]) => ({ gp, rows })

  it('sets `fristStart` from the map row of the draft\'s own period', () => {
    const [d] = attachFristStart([row('XXVIII', 30)], [map('XXVIII', [{ inr: 30, risBeginn: '2025-06-18' }])])
    expect(d!.fristStart).toBe('2025-06-18')
    expect(d!.arrivedAt).toBe('2025-06-20')
  })

  /* `inr` restarts per period: 30/ME XXVII must not get 30/ME XXVIII's start. */
  it('matches only rows of the map\'s period', () => {
    const [carried, own] = attachFristStart(
      [row('XXVII', 30), row('XXVIII', 30)],
      [map('XXVIII', [{ inr: 30, risBeginn: '2025-06-18' }])],
    )
    expect('fristStart' in carried!).toBe(false)
    expect(own!.fristStart).toBe('2025-06-18')
  })

  it('takes each period from its own map', () => {
    const [carried, own] = attachFristStart(
      [row('XXVII', 30), row('XXVIII', 30)],
      [map('XXVIII', [{ inr: 30, risBeginn: '2025-06-18' }]), map('XXVII', [{ inr: 30, risBeginn: '2024-08-01' }])],
    )
    expect(carried!.fristStart).toBe('2024-08-01')
    expect(own!.fristStart).toBe('2025-06-18')
  })

  it('leaves the field absent without a map row or without `risBeginn`', () => {
    const out = attachFristStart([row('XXVIII', 60), row('XXVIII', 61)], [map('XXVIII', [{ inr: 61, risBeginn: null }])])
    expect(out.every((d) => !('fristStart' in d))).toBe(true)
  })

  it('changes nothing and never throws without a map (failed, or past its budget)', () => {
    const rows = [row('XXVIII', 30)]
    expect(attachFristStart(rows, [null])).toEqual(rows)
    expect(attachFristStart(rows, [])).toEqual(rows)
    expect(attachFristStart([], [null])).toEqual([])
  })
})
