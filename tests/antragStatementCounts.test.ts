import { describe, expect, it, vi } from 'vitest'
import { topicsOfListCell } from '../server/utils/parliament/topics'

/* The service's module builds its cached function at load: passed through. */
vi.stubGlobal('defineCachedFunction', <A extends unknown[], R>(fn: (...args: A) => R) => fn)
const { countByAntrag } = await import('../server/utils/parliament/antragStatementCounts')

/**
 * The count of Stellungnahmen per Initiativantrag (15.12.2026): one read of
 * list 142 per period, counted by the parent's number, refused where the
 * rows fall short of the answer's count or name another parent.
 */
const row = (inr: number, gp = 'XXVIII', ityp = 'A') => {
  const r: unknown[] = Array(20).fill(null)
  r[7] = gp
  r[8] = String(inr)
  r[9] = ityp
  return r
}

/** The reason a refusal gives (h3's `createError` keeps it in `statusMessage`). */
function refusal(fn: () => unknown): string {
  try {
    fn()
  } catch (e) {
    return String((e as { statusMessage?: string }).statusMessage)
  }
  return 'no refusal'
}

describe('countByAntrag', () => {
  it('counts each Antrag\'s rows', () => {
    expect(countByAntrag([row(1239), row(1239), row(466)], 'XXVIII', 3)).toEqual({ 1239: 2, 466: 1 })
  })
  it('refuses a list shorter than its count', () => {
    expect(refusal(() => countByAntrag([row(1)], 'XXVIII', 2))).toMatch(/unvollständig/)
  })
  it('refuses a row of another period or kind: the filter did not grip', () => {
    expect(refusal(() => countByAntrag([row(1, 'XXVII')], 'XXVIII', 1))).toMatch(/nicht gegriffen/)
    expect(refusal(() => countByAntrag([row(1, 'XXVIII', 'I')], 'XXVIII', 1))).toMatch(/nicht gegriffen/)
  })
})

describe('topicsOfListCell (list 101, THEMEN)', () => {
  it('reads the JSON string of labels', () => {
    expect(topicsOfListCell('["Bildung","Gesundheit und Ernährung"]')).toEqual(['Bildung', 'Gesundheit und Ernährung'])
  })
  it('reads null as not tagged yet, a missing cell or another shape as unknown', () => {
    expect(topicsOfListCell(null)).toEqual([])
    expect(topicsOfListCell(undefined)).toBeUndefined()
    expect(topicsOfListCell('kaputt')).toBeUndefined()
    expect(topicsOfListCell('[1]')).toBeUndefined()
  })
})
