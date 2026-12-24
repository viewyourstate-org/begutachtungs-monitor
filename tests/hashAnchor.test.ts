import { describe, expect, it } from 'vitest'
import { hashAnchor } from '../app/utils/hashAnchor'

interface Fake { id: string }

const page = (...els: Fake[]) => (id: string) => els.find((el) => el.id === id) ?? null

describe('hashAnchor', () => {
  it('lands on the element with the hash as its id', () => {
    const tirol: Fake = { id: 'tirol' }
    expect(hashAnchor('#tirol', page(tirol))).toBe(tirol)
  })

  it('decodes the hash, and a malformed or empty one names nothing', () => {
    const el: Fake = { id: 'eu-bezug' }
    const umlaut: Fake = { id: 'änderung' }
    expect(hashAnchor('#eu-bezug', page(el))).toBe(el)
    expect(hashAnchor('#%C3%A4nderung', page(umlaut))).toBe(umlaut)
    expect(hashAnchor('#%E0%A4%A', page(el))).toBeNull()
    expect(hashAnchor('#', page(el))).toBeNull()
    expect(hashAnchor('#nirgends', page(el))).toBeNull()
  })
})
