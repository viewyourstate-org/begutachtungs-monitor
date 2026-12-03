import { describe, expect, it } from 'vitest'
import { landSummaryBlocks } from '../app/utils/landSummary'

describe('landSummaryBlocks', () => {
  it('makes one entry a paragraph, not a list of one bullet', () => {
    expect(landSummaryBlocks(['Die Bauordnung wird digitalisiert.'])).toEqual([{ kind: 'paragraph', text: 'Die Bauordnung wird digitalisiert.' }])
  })

  it('keeps two or more entries a list, in their order', () => {
    expect(landSummaryBlocks(['Erstens', 'Zweitens', 'Drittens'])).toEqual([{ kind: 'list', items: ['Erstens', 'Zweitens', 'Drittens'] }])
  })

  it('gives no blocks without a summary', () => {
    expect(landSummaryBlocks(null)).toEqual([])
    expect(landSummaryBlocks(undefined)).toEqual([])
    expect(landSummaryBlocks([])).toEqual([])
  })
})
