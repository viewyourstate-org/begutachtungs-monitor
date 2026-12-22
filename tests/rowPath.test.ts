/**
 * `rowPathOf` (22.12.2026): the page a row of a list of drafts leads to,
 * one function for the list's row (`entryView.ts`) and the filtered feed's
 * item link. Held here against the row views over every row kind of the
 * draft list's oracle data, so a feed link cannot drift from the row link.
 */
import { describe, expect, it } from 'vitest'
import type { LandCode } from '../shared/types'
import { LAND_CODES } from '../shared/utils/laender'
import { rowPathOf } from '../shared/utils/draftOrder'
import { listFiltersOfQuery } from '../shared/utils/draftList/pageFilters'
import { listDataFor } from '../server/utils/lists/listData'
import { viewOfRow } from '../app/utils/entryView'
import { oracleAnswers } from './helpers/draftListFixtures'

const LISTS: { bund: boolean; laender: LandCode[] }[] = [
  { bund: true, laender: [] },
  { bund: false, laender: [...LAND_CODES] },
]

describe('rowPathOf', () => {
  it('is the address every row view links, for every row kind', async () => {
    const kinds = new Set<string>()
    for (const sources of LISTS) {
      const { list } = await listDataFor(listFiltersOfQuery({}, sources), sources, oracleAnswers('ok'), { budgetMs: 1_000 })
      for (const row of list.rows) {
        kinds.add(row.kind)
        const view = viewOfRow(row)
        expect(rowPathOf(row), row.key).toBe(view.to)
      }
    }
    expect([...kinds].sort()).toEqual(['antrag', 'land', 'landAntrag', 'law', 'me', 'ris', 'treaty', 'vorlage'])
  })
})
