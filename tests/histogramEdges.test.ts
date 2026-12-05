import { describe, expect, it } from 'vitest'
import { edgeHiddenOnPhone } from '../app/utils/histogramEdges'

/* Which edge labels a phone names under a histogram (06.12.2026): the first and the last always. */
const shown = (columns: number) => Array.from({ length: columns + 1 }, (_, i) => i).filter((i) => !edgeHiddenOnPhone(i, columns))

describe('the edges a phone names under a histogram', () => {
  it('names every edge up to a dozen columns', () => {
    expect(shown(7)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    expect(shown(12)).toHaveLength(13)
  })

  it('keeps the last edge of an odd count, and drops the even one next to it', () => {
    // The time in Parliament: 19 columns. Every odd edge went until 06.12.2026, „19" with them.
    expect(shown(19)).toEqual([0, 2, 4, 6, 8, 10, 12, 14, 16, 19])
  })

  it('names the even edges of an even count, the last among them', () => {
    expect(shown(20)).toEqual([0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20])
    expect(shown(13)).toEqual([0, 2, 4, 6, 8, 10, 13])
  })
})
