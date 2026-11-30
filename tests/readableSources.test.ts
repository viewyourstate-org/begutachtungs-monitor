import { describe, expect, it } from 'vitest'
import { noSourceReadable } from '../app/utils/readableSources'

describe('noSourceReadable', () => {
  it('is true only where every chosen Land failed and the Bund is not asked', () => {
    expect(noSourceReadable(false, ['stmk'], ['stmk'])).toBe(true)
    expect(noSourceReadable(false, ['stmk', 't'], ['stmk', 't'])).toBe(true)
    expect(noSourceReadable(false, ['stmk', 't'], ['stmk'])).toBe(false)
    expect(noSourceReadable(true, ['stmk'], ['stmk'])).toBe(false)
    expect(noSourceReadable(false, [], [])).toBe(false)
  })
})
