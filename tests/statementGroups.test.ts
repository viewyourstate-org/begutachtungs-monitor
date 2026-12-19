import { describe, expect, it } from 'vitest'
import type { DraftListRow } from '../shared/utils/draftOrder'
import { STATEMENT_GROUP_DE, withStatementGroups, type EntryView } from '../app/utils/entryView'

const me = (inr: number, statementCount: number) => ({ kind: 'me', key: `me-${inr}`, draft: { gp: 'XXVIII', inr, statementCount } }) as unknown as DraftListRow
const antrag = (inr: number, statementCount: number | null) => ({ kind: 'antrag', key: `antrag-${inr}`, antrag: { gp: 'XXVIII', inr, statementCount } }) as unknown as DraftListRow
const law = (n: string) => ({ kind: 'law', key: `law-${n}` }) as unknown as DraftListRow
const view = (r: DraftListRow) => ({ key: r.key }) as EntryView

describe('the groups of „Meiste Stellungnahmen" (19.12.2026)', () => {
  it('heads each group where it starts, and no other row', () => {
    const rows = [me(1, 19), me(2, 6), antrag(372, 466), antrag(5, 30), law('a'), antrag(9, null)]
    expect(withStatementGroups(rows, rows.map(view)).map((v) => v.groupStart ?? null)).toEqual([
      STATEMENT_GROUP_DE.begutachtung, null, STATEMENT_GROUP_DE.nationalrat, null, STATEMENT_GROUP_DE.ohne, null,
    ])
  })
  it('draws no heading over drafts alone, and one over rows nobody counts', () => {
    const drafts = [me(1, 3), me(2, 1)]
    expect(withStatementGroups(drafts, drafts.map(view)).some((v) => v.groupStart)).toBe(false)
    const none = [law('a'), law('b')]
    expect(withStatementGroups(none, none.map(view)).map((v) => v.groupStart ?? null)).toEqual([STATEMENT_GROUP_DE.ohne, null])
  })
  it('keeps every row and its key', () => {
    const rows = [me(1, 2), antrag(3, 4)]
    expect(withStatementGroups(rows, rows.map(view)).map((v) => v.key)).toEqual(['me-1', 'antrag-3'])
  })
})
