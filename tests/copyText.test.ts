import { describe, expect, it } from 'vitest'
import { repeatable } from '../app/utils/copyText'

describe('what a copy button says again', () => {
  it('is an address or a citation, and never a text of several lines', () => {
    expect(repeatable('post@example.org')).toBe('post@example.org')
    expect(repeatable('Worum es geht: …\n\nWas dabei gilt: …')).toBeUndefined()
  })
})
