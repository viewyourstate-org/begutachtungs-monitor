import { describe, expect, it, vi } from 'vitest'
import { topicsOfListCell } from '../server/utils/parliament/topics'

/* The module builds its cached function at load: passed through. */
vi.stubGlobal('defineCachedFunction', <A extends unknown[], R>(fn: (...args: A) => R) => fn)
// The whole-list read it shares lives beside the Stellungnahmen's, which use both.
vi.stubGlobal('DERIVED_CACHE', '/derived')
vi.mock('../server/utils/parliament/drafts', () => ({ getDraftsForGp: vi.fn(), getGegenstand: vi.fn() }))
const { assertAntragRows, countByAntrag } = await import('../server/utils/parliament/antragStatementCounts')

/**
 * The count of Stellungnahmen per Initiativantrag (15.12.2026): one read of
 * list 142 per period (`readWholeList142`, which holds the rows against
 * the answer's count), counted by the parent's number, refused where a
 * row names another parent.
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
    expect(countByAntrag([row(1239), row(1239), row(466)], 'XXVIII')).toEqual({ 1239: 2, 466: 1 })
  })
})

describe('assertAntragRows', () => {
  it('lets the period\'s Anträge through', () => {
    expect(refusal(() => assertAntragRows([row(1), row(2)], 'XXVIII'))).toBe('no refusal')
  })
  it('refuses a row of another period or kind, or without a number: the filter did not grip', () => {
    expect(refusal(() => assertAntragRows([row(1, 'XXVII')], 'XXVIII'))).toMatch(/nicht gegriffen/)
    expect(refusal(() => assertAntragRows([row(1, 'XXVIII', 'I')], 'XXVIII'))).toMatch(/nicht gegriffen/)
    expect(refusal(() => assertAntragRows([row(0)], 'XXVIII'))).toMatch(/nicht gegriffen/)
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
